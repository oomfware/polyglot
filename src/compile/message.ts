import { format } from '@oomfware/kempt';

import { CompileError, type Diagnostic, type SourceFile } from '../diagnostic.ts';
import { type Mf2, spanOf } from '../message/parse.ts';
import { mapSpan, type OffsetMap, type Span } from '../span.ts';

import {
	type Family,
	familyOf,
	formatterOptions,
	type Operand,
	type ResolvedFunction,
	type ResolvedOptions,
	UnsupportedError,
} from './functions.ts';
import { bindingName, dottedKey, localName, propertyKey, quote, rootPrefix } from './identifier.ts';
import type { IntlInstance, IntlKind, IntlRegistry } from './intl.ts';
import {
	type AnnotatedValue,
	type Cell,
	type LoweredMessage,
	lowerMessage,
	type MessageWarning,
	type PatternNode,
	type Row,
	type Selector,
	type TagNode,
	type Value,
} from './lower.ts';

// #region module imports

class ModuleImports {
	readonly #prefix: string;
	readonly #functions: string | undefined;
	readonly #contexts = new Map<string, string>();
	readonly #functionNames = new Map<string, string>();
	readonly #intlNames = new Map<string, string>();
	readonly #types = new Set<string>();
	usesLocale = false;

	constructor({ functions, prefix }: { functions: string | undefined; prefix: string }) {
		this.#prefix = prefix;
		// relative specifiers name a path from the output root.
		this.#functions =
			functions !== undefined && /^\.\.?\//.test(functions)
				? prefix + functions.replace(/^\.\//, '')
				: functions;
	}

	useFunction(fn: Mf2.FunctionRef): string {
		const existing = this.#functionNames.get(fn.name);
		if (existing !== undefined) {
			return existing;
		}
		if (this.#functions === undefined) {
			throw new UnsupportedError(`unsupported function :${fn.name}: no functions module configured`, fn);
		}
		this.#types.add('CustomFunction');
		const alias = `_f${this.#functionNames.size}`;
		this.#functionNames.set(fn.name, alias);
		return alias;
	}

	useTagType(): string {
		this.#types.add('MarkupTag');
		return 'MarkupTag';
	}

	useCustomType(helper: 'CustomOptions' | 'CustomValue', fn: Mf2.FunctionRef): string {
		this.#types.add(helper);
		return `${helper}<typeof ${this.useFunction(fn)}>`;
	}

	// share one context object per locale instead of allocating it on every call.
	useContext(locale: string): string {
		let name = this.#contexts.get(locale);
		if (name === undefined) {
			name = `_c${this.#contexts.size}`;
			this.#contexts.set(locale, name);
		}
		return name;
	}

	useIntl(instance: IntlInstance): string {
		let name = this.#intlNames.get(instance.path);
		if (name === undefined) {
			name = `_i${this.#intlNames.size}`;
			this.#intlNames.set(instance.path, name);
		}
		return name;
	}

	render(): string {
		const types = [...this.#types, ...(this.#contexts.size > 0 ? ['FunctionContext'] : [])].toSorted();
		const clause = this.usesLocale ? '{ getLocale, type MessageOptions }' : 'type { MessageOptions }';
		const lines = [
			`import ${clause} from ${quote(`${this.#prefix}runtime.ts`)};`,
			...Array.from(this.#intlNames, ([path, name]) => `import ${name} from ${quote(this.#prefix + path)};`),
		];
		if (types.length > 0) {
			lines.push(`import type { ${types.join(', ')} } from '@oomfware/polyglot';`);
		}
		if (this.#functionNames.size > 0) {
			// MF2 names like `ns:fn` need string export names.
			const specifiers = Array.from(
				this.#functionNames,
				([name, alias]) => `${propertyKey(name)} as ${alias}_`,
			);
			lines.push(`import { ${specifiers.join(', ')} } from ${quote(this.#functions!)};`);
		}
		const contexts = Array.from(
			this.#contexts,
			([locale, name]) => `const ${name}: FunctionContext = { locale: ${JSON.stringify(locale)} };`,
		);
		const functions = Array.from(
			this.#functionNames.values(),
			(alias) => `const ${alias}: CustomFunction<typeof ${alias}_> = ${alias}_;`,
		);
		return [...lines.toSorted(), ...functions, ...contexts].join('\n');
	}
}

// #endregion

// #region values

interface Context {
	imports: ModuleImports;
	locale: string;
	/** whether the message returns a list of strings and rendered elements instead of a string */
	markup: boolean;
	registry: IntlRegistry;
}

const inputBinding = (name: string): string => bindingName('_v_', name);

const printArg = (arg: Operand | undefined, family: Family | 'string'): string => {
	if (arg === undefined) {
		return 'undefined';
	}
	if (arg.type === 'variable') {
		let code = inputBinding(arg.name);
		for (const step of arg.steps ?? []) {
			code = step === 'round' ? `Math.round(${code})` : `(${code} ${step < 0 ? '-' : '+'} ${Math.abs(step)})`;
		}
		return code;
	}
	switch (family) {
		case 'datetime': {
			return `new Date(${JSON.stringify(arg.value)})`;
		}
		case 'number': {
			return arg.value;
		}
		case 'string': {
			return JSON.stringify(arg.value);
		}
	}
};

const printOptions = (options: Iterable<[name: string, arg: Operand]>): string => {
	const entries = Array.from(options, ([name, arg]) => `${propertyKey(name)}: ${printArg(arg, 'string')}`);
	return `{ ${entries.join(', ')} }`;
};

const printCall = (
	method: 'format' | 'select',
	{ arg, fn }: AnnotatedValue,
	{ imports, locale }: Context,
): string => {
	const args = [
		printArg(arg, 'string'),
		printOptions(Object.entries(fn.options)),
		imports.useContext(locale),
	];
	return `${imports.useFunction(fn)}.${method}(${args.join(', ')})`;
};

const printIntl = (
	kind: IntlKind,
	{ fn, options }: { fn: ResolvedFunction; options: ResolvedOptions },
	{ imports, locale, registry }: Context,
): string => {
	const instance = registry.intern(kind, locale, options, fn);
	const name = imports.useIntl(instance);
	if (instance.params.length === 0) {
		return `${name}.value`;
	}
	const args = instance.params.map((param) => {
		const value = options[param];
		return typeof value === 'object' ? printArg(value, 'string') : JSON.stringify(value);
	});
	return `${name}(${args.join(', ')})`;
};

const printValue = ({ arg, fn }: Value, ctx: Context): string => {
	if (fn === undefined) {
		return printArg(arg, 'string');
	}
	const family = familyOf(fn.name);
	switch (family) {
		case 'custom': {
			return printCall('format', { arg, fn }, ctx);
		}
		case 'datetime':
		case 'number': {
			const formatter = printIntl(family, { fn, options: formatterOptions(fn) }, ctx);
			return `${formatter}.format(${printArg(arg, family)})`;
		}
		case 'string': {
			return printArg(arg, 'string');
		}
	}
};

// #endregion

// #region patterns

// template literals normalize raw CR and CRLF to LF, so CR must be escaped.
const escapeTemplate = (text: string): string =>
	text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${').replace(/\r/g, '\\r');

type StringNode = Exclude<PatternNode, TagNode>;

const printString = (nodes: StringNode[], ctx: Context): string => {
	if (nodes.every((node) => node.type === 'text')) {
		return JSON.stringify(nodes.map((node) => node.value).join(''));
	}
	const parts = nodes.map((node) =>
		node.type === 'text' ? escapeTemplate(node.value) : `\${${printValue(node.value, ctx)}}`,
	);
	return `\`${parts.join('')}\``;
};

/** print a pattern, joining the text and values between markup into one string each */
const printItems = (nodes: PatternNode[], ctx: Context): string[] => {
	const items: string[] = [];
	let run: StringNode[] = [];
	const flush = (): void => {
		if (run.length > 0) {
			items.push(printString(run, ctx));
			run = [];
		}
	};
	for (const node of nodes) {
		if (node.type === 'tag') {
			flush();
			items.push(printTag(node, ctx));
		} else {
			run.push(node);
		}
	}
	flush();
	return items;
};

const printTag = ({ children, options, part }: TagNode, ctx: Context): string => {
	const key = propertyKey(part.name);
	const callee = key === part.name ? `_t.${key}` : `_t[${key}]`;
	return `${callee}([${printItems(children, ctx).join(', ')}], ${printOptions(options)})`;
};

const printReturn = (nodes: PatternNode[], ctx: Context): string =>
	ctx.markup
		? `return [${printItems(nodes, ctx).join(', ')}];`
		: `return ${printString(
				nodes.filter((node) => node.type !== 'tag'),
				ctx,
			)};`;

// #endregion

// #region selection

const SUBJECTS = { candidate: '_k', category: '_p', exact: '_s' };

const when = (tests: string[], code: string): string =>
	tests.length === 0 ? code : `if (${tests.join(' && ')}) { ${code} }`;

// compute what the conditions on a selector compare with, skipping whatever no key needs.
const printSubjects = (
	selector: Selector,
	{ level, types }: { level: number; types: Set<Cell['type'] | undefined> },
	ctx: Context,
): string[] => {
	const { value } = selector;
	switch (selector.type) {
		case 'custom': {
			// a selector returns one key or a list of them. `as const` keeps literal key types, so comparing
			// them with a key the selector never returns is a type error.
			return types.has('candidate')
				? [`const _s${level} = ([${printCall('select', value, ctx)}] as const).flat();`]
				: [];
		}
		case 'number': {
			const { options, scale } = selector.plural;
			const operand = printArg(value.arg, 'number');
			const scaled = scale === 1 ? operand : `${operand} * ${scale}`;
			const setup: string[] = [];
			if (types.has('exact')) {
				setup.push(`const _s${level} = ${scaled};`);
			}
			if (types.has('category')) {
				const rules = printIntl('plural', { fn: value.fn, options }, ctx);
				setup.push(`const _p${level} = ${rules}.select(${types.has('exact') ? `_s${level}` : scaled});`);
			}
			return setup;
		}
		case 'string': {
			return types.has('exact')
				? [`const _s${level} = String(${printArg(value.arg, 'string')}).normalize();`]
				: [];
		}
	}
};

const printBody = ({ rows, selectors }: LoweredMessage, ctx: Context): string => {
	const setup = selectors.flatMap((selector, level) =>
		printSubjects(selector, { level, types: new Set(rows.map(({ cells }) => cells[level]?.type)) }, ctx),
	);

	const testAt = ({ cells }: Row, level: number): string[] => {
		const cell = cells[level];
		if (cell === undefined) {
			return [];
		}
		const numeric = cell.type === 'exact' && selectors[level].type === 'number';
		return [`${SUBJECTS[cell.type]}${level} === ${numeric ? cell.key : JSON.stringify(cell.key)}`];
	};
	const printRows = (group: Row[], from: number): string => {
		const levels = selectors.keys().drop(from).toArray();
		const level = levels.find((index) => group.some(({ cells }) => cells[index]?.type === 'candidate'));
		if (level === undefined) {
			return group
				.map((row) =>
					when(
						levels.flatMap((index) => testAt(row, index)),
						printReturn(row.pattern, ctx),
					),
				)
				.join(' ');
		}
		// a custom selector orders its keys at runtime, so try them in turn within each combination of
		// the keys before it. rows that later selectors rule out fall through to its next key.
		const prefixes = Map.groupBy(group, (row) =>
			levels
				.filter((index) => index < level)
				.flatMap((index) => testAt(row, index))
				.join(' && '),
		);
		return [...prefixes]
			.map(([prefix, matching]) => {
				const keys = Map.groupBy(matching, ({ cells }) => cells[level]?.key);
				const rest = keys.get(undefined) ?? [];
				keys.delete(undefined);
				const cases = [...keys.values()].map((own) => when(testAt(own[0], level), printRows(own, level + 1)));
				const loop = cases.length === 0 ? '' : `for (const _k${level} of _s${level}) { ${cases.join(' ')} }`;
				return when(prefix === '' ? [] : [prefix], `${loop} ${printRows(rest, level + 1)}`);
			})
			.join(' ');
	};
	return [...setup, printRows(rows, 0)].join(' ');
};

// #endregion

// #region inputs

// a number would print without locale formatting, so numbers need a function such as `:number`.
const UNANNOTATED_TYPE = 'string';

const operandType = (fn: Mf2.FunctionRef, imports: ModuleImports): string => {
	switch (familyOf(fn.name)) {
		case 'custom': {
			return imports.useCustomType('CustomValue', fn);
		}
		case 'datetime': {
			return 'Date | number';
		}
		case 'number': {
			return 'number';
		}
		case 'string': {
			return 'string';
		}
	}
};

// an input must satisfy every function applied to it directly. built-in options and markup have no type of
// their own.
const inputTypes = ({ inputs, stringKeys }: LoweredMessage, imports: ModuleImports): Map<string, string> => {
	const result = new Map<string, string>();
	for (const name of [...inputs.keys()].toSorted()) {
		const keys = stringKeys.get(name);
		if (keys !== undefined) {
			const known = Array.from(keys.keys(), (key) => JSON.stringify(key));
			result.set(name, `${known.join(' | ')} | (string & {})`);
			continue;
		}
		const types = new Set<string>();
		for (const { fn, option } of inputs.get(name)!) {
			if (fn !== undefined && option === undefined) {
				types.add(operandType(fn, imports));
			} else if (fn !== undefined && familyOf(fn.name) === 'custom') {
				types.add(`${imports.useCustomType('CustomOptions', fn)}[${JSON.stringify(option)}]`);
			}
		}
		result.set(
			name,
			types.size === 0
				? UNANNOTATED_TYPE
				: [...types].map((type) => (types.size > 1 && type.includes('|') ? `(${type})` : type)).join(' & '),
		);
	}
	return result;
};

// options missing from some uses of an element are optional.
const requiredOptions = (nodes: TagNode[]): Set<string> => {
	const names = nodes.map(({ options }) => new Set(options.keys()));
	return names.reduce((common, own) => common.intersection(own));
};

const tagTypes = (
	tags: LoweredMessage['tags'],
	inputs: Map<string, string>,
	imports: ModuleImports,
): string => {
	const entries = Array.from(tags, ([tag, nodes]) => {
		const required = requiredOptions(nodes);
		const options = new Map<string, Set<string>>();
		for (const [name, arg] of nodes.flatMap((node) => [...node.options])) {
			const types = options.get(name) ?? new Set<string>();
			options.set(name, types.add(arg.type === 'variable' ? inputs.get(arg.name)! : 'string'));
		}
		const fields = Array.from(
			options,
			([name, types]) => `${propertyKey(name)}${required.has(name) ? '' : '?'}: ${[...types].join(' | ')}`,
		);
		return `${propertyKey(tag)}: ${imports.useTagType()}<T, { ${fields.join('; ')} }>`;
	});
	return `{ ${entries.join('; ')} }`;
};

// #endregion

// #region base locale checks

// the base locale defines the public message type.
const checkAgainstBase = (
	message: LoweredMessage,
	{
		base,
		baseLocale,
		warn,
	}: { base: LoweredMessage; baseLocale: string; warn: (warning: MessageWarning) => void },
): void => {
	for (const [name, [{ ref }]] of message.inputs) {
		if (!base.inputs.has(name)) {
			throw new CompileError(`variable $${name} is absent from the base locale ${baseLocale}`, {
				label: 'not an input of the base message',
				notes: [`translations may only use the inputs of the ${baseLocale} message`],
				span: spanOf(ref),
			});
		}
	}
	const markupNote = `translations may only use the elements and options of the ${baseLocale} message`;
	for (const [name, nodes] of message.tags) {
		const known = base.tags.get(name);
		if (known === undefined) {
			throw new CompileError(`markup element {#${name}} is absent from the base locale ${baseLocale}`, {
				label: 'not an element of the base message',
				notes: [markupNote],
				span: spanOf(nodes[0].part),
			});
		}
		const allowed = new Set(known.flatMap(({ options }) => [...options.keys()]));
		const required = requiredOptions(known);
		for (const { options, part } of nodes) {
			const [extra] = new Set(options.keys()).difference(allowed);
			if (extra !== undefined) {
				throw new CompileError(`option ${extra} of {#${name}} is absent from the base locale ${baseLocale}`, {
					label: `has the option ${extra}`,
					notes: [markupNote],
					span: spanOf(part),
				});
			}
			const [missing] = required.difference(options);
			if (missing !== undefined) {
				throw new CompileError(
					`{#${name}} is missing the option ${missing} it has in the base locale ${baseLocale}`,
					{ label: `needs the option ${missing}`, notes: [markupNote], span: spanOf(part) },
				);
			}
		}
	}
	for (const [name, keys] of message.stringKeys) {
		for (const [value, node] of keys) {
			if (base.stringKeys.get(name)?.has(value) !== true) {
				warn({
					code: 'untyped-selector-key',
					label: `not in $${name}'s input type`,
					message: `selector key ${JSON.stringify(value)} is absent from the base locale ${baseLocale}`,
					node,
					notes: [],
				});
			}
		}
	}
};

// #endregion

/** a non-fatal compilation diagnostic */
export interface CompileWarning extends Diagnostic {
	/** stable identifier for the kind of warning */
	code: MessageWarning['code'];
	severity: 'warning';
}

/** a message's location in a resource */
export interface MessageOrigin {
	/** resource the message came from */
	file: SourceFile;
	/** entry identifier within `file` */
	id: Span;
	/** maps message offsets to `file` offsets */
	offsets: OffsetMap;
}

/** a parsed message in one locale */
export interface SourcedMessage {
	/** parsed message data model */
	message: Mf2.Message;
	/** location in its resource */
	origin: MessageOrigin;
}

/** source location and message identity for diagnostics */
export interface MessageScope {
	/** locale being compiled */
	locale: string;
	/** location in the resource */
	origin: MessageOrigin;
	/** message identifier segments */
	path: string[];
}

// highlight the entry identifier when no message span is available.
const located = ({ origin }: MessageScope, span: Span | undefined): { file: SourceFile; span: Span } => ({
	file: origin.file,
	span: span === undefined ? origin.id : mapSpan(origin.offsets, span),
});

const scopeNote = (scope: MessageScope): string => `in message ${dottedKey(scope.path)} (${scope.locale})`;

/**
 * run a step and attach message context to its compile errors
 *
 * @param scope message being processed
 * @param step step to run
 * @returns the step's result
 * @throws the original error; adds a file, mapped span, and message/locale note to {@link CompileError}
 *   instances without a file
 */
export const inMessage = <T>(scope: MessageScope, step: () => T): T => {
	try {
		return step();
	} catch (error) {
		if (error instanceof CompileError && error.file === undefined) {
			const { file, span } = located(scope, error.span);
			error.file = file;
			error.span = span;
			error.notes.push(scopeNote(scope));
		}
		throw error;
	}
};

// drop trailing subtags until a locale has the message, matching how `matchLocale` picks a locale.
const nearestLocale = (locale: string, messages: Map<string, SourcedMessage>): string | undefined => {
	let tag = locale;
	while (!messages.has(tag)) {
		const cut = tag.lastIndexOf('-');
		if (cut === -1) {
			return undefined;
		}
		tag = tag.slice(0, cut);
	}
	return tag;
};

/** input for compiling one message across its locales */
export interface CompileMessageInput {
	/** fallback locale; the message must be defined in it */
	baseLocale: string;
	/** module exporting custom functions by MF2 name, or `undefined` when none are used */
	functions: string | undefined;
	/** every available locale, including those without this message */
	locales: string[];
	/** messages keyed by locale */
	messages: Map<string, SourcedMessage>;
	/** message identifier segments */
	path: string[];
	/** shared Intl instance registry */
	registry: IntlRegistry;
}

/** compiled message module and diagnostics */
export interface CompileMessageResult {
	/** module source */
	content: string;
	/** non-fatal diagnostics */
	warnings: CompileWarning[];
}

/**
 * compile one message into a TypeScript module
 *
 * @param input compilation input
 * @returns module source and warnings
 * @throws CompileError when a locale fails to compile
 */
export const compileMessage = (input: CompileMessageInput): CompileMessageResult => {
	const { baseLocale, functions, locales, messages, path, registry } = input;
	const base = messages.get(baseLocale);
	if (base === undefined) {
		throw new CompileError(`message ${dottedKey(path)} is missing its base locale ${baseLocale}`);
	}

	const warnings: CompileWarning[] = [];
	const lowerIn = (locale: string, { message, origin }: SourcedMessage, against?: LoweredMessage) => {
		const scope: MessageScope = { locale, origin, path };
		const warn = ({ node, notes, ...warning }: MessageWarning): void => {
			warnings.push({
				...warning,
				notes: [...notes, scopeNote(scope)],
				severity: 'warning',
				...located(scope, spanOf(node)),
			});
		};
		const lowered = inMessage(scope, () => {
			const result = lowerMessage(message, warn);
			if (against !== undefined) {
				checkAgainstBase(result, { base: against, baseLocale, warn });
			}
			return result;
		});
		return { lowered, scope };
	};

	const loweredBase = lowerIn(baseLocale, base);
	const translations = [...messages]
		.filter(([locale]) => locale !== baseLocale)
		.map(([locale, sourced]) => lowerIn(locale, sourced, loweredBase.lowered));

	const imports = new ModuleImports({ functions, prefix: rootPrefix(path) });
	const { tags } = loweredBase.lowered;
	const markup = tags.size > 0;
	const bodyOf = ({ lowered, scope }: { lowered: LoweredMessage; scope: MessageScope }): string =>
		inMessage(scope, () => printBody(lowered, { imports, locale: scope.locale, markup, registry }));

	// a locale without its own translation shares the branch of the locale it falls back to.
	const covered = Map.groupBy(locales, (locale) => nearestLocale(locale, messages));
	const branches = translations.map((translation) => {
		const labels = covered.get(translation.scope.locale)!.map((locale) => `case ${JSON.stringify(locale)}:`);
		return `${labels.join(' ')} { ${bodyOf(translation)} }`;
	});
	let body = bodyOf(loweredBase);
	if (branches.length > 0) {
		imports.usesLocale = true;
		body = `switch (options?.locale ?? getLocale()) { ${branches.join(' ')} } ${body}`;
	}

	const inputs = inMessage(loweredBase.scope, () => inputTypes(loweredBase.lowered, imports));
	const params: string[] = [];
	if (inputs.size > 0) {
		// input aliases become bindings that minifiers can rename.
		const bindings = Array.from(inputs.keys(), (key) => `${propertyKey(key)}: ${inputBinding(key)}`);
		const types = Array.from(inputs, ([key, type]) => `${propertyKey(key)}: ${type}`);
		params.push(`{ ${bindings.join(', ')} }: { ${types.join('; ')} }`);
	}
	if (markup) {
		params.push(`_t: ${tagTypes(tags, inputs, imports)}`);
	}
	params.push('options?: MessageOptions');

	const name = localName(path);
	const signature = markup ? `<T>(${params.join(', ')}): (string | T)[]` : `(${params.join(', ')}): string`;
	const fn = `const ${name} = ${signature} => { ${body} };`;
	const exported = `export { ${name} as ${JSON.stringify(dottedKey(path))} };`;
	return { content: format(`${imports.render()} ${fn} ${exported}`), warnings };
};
