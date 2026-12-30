import { format } from '@oomfware/kempt';

import { CompileError, type Diagnostic, type SourceFile } from '../diagnostic.ts';
import { type Mf2, type Spanned, spanOf } from '../message/parse.ts';
import { mapSpan, type OffsetMap, type Span } from '../span.ts';

import {
	checkOptions,
	familyOf,
	type PluralSelector,
	resolveFormatter,
	resolvePluralSelector,
	UnsupportedError,
} from './functions.ts';
import { bindingName, dottedKey, localName, propertyKey, quote, rootPrefix } from './identifier.ts';
import type { IntlInstance, IntlRegistry } from './intl.ts';

// template literals normalize raw CR and CRLF to LF, so CR must be escaped.
const escapeTemplate = (text: string): string =>
	text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${').replace(/\r/g, '\\r');

const inputBinding = (name: string): string => bindingName('_v_', name);

const localBinding = (name: string): string => bindingName('_l_', name);

const tsType = (fn: Mf2.FunctionRef, imports: ModuleImports): string => {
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
		default: {
			return 'string';
		}
	}
};

// a number would print without locale formatting, so numbers need a function such as `:number`.
const UNANNOTATED_TYPE = 'string';

const openUnion = (keys: Iterable<string>): string =>
	Array.from(keys, (key) => JSON.stringify(key)).join(' | ') + ` | (string & {})`;

interface WarningInput {
	code: CompileWarning['code'];
	label: string;
	message: string;
	node: Spanned;
	notes: string[];
}

interface Context {
	bindings: Map<string, string>;
	declarations: Map<string, Mf2.Expression>;
	imports: ModuleImports;
	locale: string;
	parts: boolean;
	registry: IntlRegistry;
	warn: (warning: WarningInput) => void;
}

class ModuleImports {
	readonly #prefix: string;
	readonly #functions: string | undefined;
	readonly #contexts = new Map<string, string>();
	readonly #functionNames = new Map<string, string>();
	readonly #names = new Map<string, string>();
	readonly #lines: string[] = [];
	readonly #types = new Set<string>();
	usesLocale = false;
	usesMarkup = false;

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
		const alias = `_f${this.#functionNames.size}`;
		this.#functionNames.set(fn.name, alias);
		return alias;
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
		const existing = this.#names.get(instance.path);
		if (existing !== undefined) {
			return existing;
		}
		const name = `_i${this.#names.size}`;
		this.#names.set(instance.path, name);
		this.#lines.push(`import ${name} from ${quote(this.#prefix + instance.path)};`);
		return name;
	}

	render(): string {
		const types = [
			...this.#types,
			...(this.#contexts.size > 0 ? ['FunctionContext'] : []),
			...(this.usesMarkup ? ['MarkupPart'] : []),
		].toSorted();
		const runtime = [...(this.usesLocale ? ['getLocale'] : []), 'type MessageOptions'];
		const lines = [
			`import { ${runtime.join(', ')} } from ${quote(`${this.#prefix}runtime.ts`)};`,
			...this.#lines,
		];
		if (types.length > 0) {
			lines.push(`import type { ${types.join(', ')} } from '@oomfware/polyglot';`);
		}
		if (this.usesMarkup) {
			lines.push(`import * as markup from '@oomfware/polyglot/runtime-markup';`);
		}
		if (this.#functionNames.size > 0) {
			// MF2 names like `ns:fn` need string export names.
			const specifiers = Array.from(
				this.#functionNames,
				([name, alias]) => `${propertyKey(name)} as ${alias}`,
			);
			lines.push(`import { ${specifiers.join(', ')} } from ${quote(this.#functions!)};`);
		}
		const contexts = Array.from(
			this.#contexts,
			([locale, name]) => `const ${name}: FunctionContext = { locale: ${JSON.stringify(locale)} };`,
		);
		return [...lines.toSorted(), ...contexts].join('\n');
	}
}

const buildDeclarations = (declarations: Mf2.Declaration[]): Map<string, Mf2.Expression> => {
	const map = new Map<string, Mf2.Expression>();
	for (const declaration of declarations) {
		map.set(declaration.name, declaration.value);
	}
	return map;
};

// #region expression resolution

interface Resolution {
	/** operand after resolving declarations. */
	arg: Mf2.Literal | Mf2.VariableRef | undefined;
	/** annotation with inherited options. */
	fn: Mf2.FunctionRef | undefined;
	/** annotated declaration whose formatted value an unannotated reference can reuse. */
	owner: string | undefined;
	/** whether `:integer` rounds the operand, here or in a declaration it re-annotates. */
	rounded: boolean;
}

const withOptions = (fn: Mf2.FunctionRef, inherited: Mf2.Options | undefined): Mf2.FunctionRef => ({
	...fn,
	options: { ...inherited, ...fn.options },
});

const compose = (inner: Resolution & { fn: Mf2.FunctionRef }, fn: Mf2.FunctionRef): Resolution => {
	const from = familyOf(inner.fn.name);
	const to = familyOf(fn.name);
	const base = { arg: inner.arg, owner: undefined };
	if (from === 'custom' && fn.name !== inner.fn.name) {
		// custom functions expose formatted strings, not values another function can re-annotate.
		throw new UnsupportedError(`a :${inner.fn.name} value cannot be re-annotated with :${fn.name}`, fn);
	}
	// custom, number, and date/time functions inherit the options of a value they re-annotate.
	if (fn.name === inner.fn.name || (from === to && to !== 'custom' && to !== 'string')) {
		const rounded = to === 'number' && (inner.rounded || fn.name === 'integer');
		return { ...base, fn: withOptions(fn, inner.fn.options), rounded };
	}
	return { ...base, fn, rounded: fn.name === 'integer' };
};

// an `.input` self-reference ends resolution at the caller's value.
const resolveExpression = (expr: Mf2.Expression, ctx: Context, seen = new Set<string>()): Resolution => {
	const { arg, functionRef: fn } = expr;
	const declaration =
		arg?.type === 'variable' && !seen.has(arg.name) ? ctx.declarations.get(arg.name) : undefined;
	if (arg?.type !== 'variable' || declaration === undefined) {
		return { arg, fn, owner: undefined, rounded: fn?.name === 'integer' };
	}
	seen.add(arg.name);
	const inner = resolveExpression(declaration, ctx, seen);
	if (fn === undefined) {
		return { ...inner, owner: declaration.functionRef === undefined ? inner.owner : arg.name };
	}
	if (inner.fn === undefined) {
		return { arg: inner.arg, fn, owner: undefined, rounded: fn.name === 'integer' };
	}
	return compose({ ...inner, fn: inner.fn }, fn);
};

const resolveVariable = (ref: Mf2.VariableRef, ctx: Context): Resolution =>
	resolveExpression({ type: 'expression', arg: ref }, ctx);

// option and markup values use a declaration's raw operand, not its formatted output.
const rawArg = (
	arg: Mf2.Literal | Mf2.VariableRef | undefined,
	ctx: Context,
): Mf2.Literal | Mf2.VariableRef | undefined => {
	const seen = new Set<string>();
	while (arg?.type === 'variable' && !seen.has(arg.name)) {
		const declaration = ctx.declarations.get(arg.name);
		if (declaration === undefined) {
			break;
		}
		seen.add(arg.name);
		arg = declaration.arg ?? arg;
	}
	return arg;
};

// #endregion

// #region code generation

const operand = (
	expr: Mf2.Literal | Mf2.VariableRef | undefined,
	family: 'datetime' | 'number' | 'string',
	ctx: Context,
): string => {
	const arg = rawArg(expr, ctx);
	if (arg?.type === 'variable') {
		return inputBinding(arg.name);
	}
	if (arg?.type === 'literal') {
		switch (family) {
			case 'datetime': {
				return `new Date(${JSON.stringify(arg.value)})`;
			}
			case 'number': {
				return /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/.test(arg.value)
					? arg.value
					: `Number(${JSON.stringify(arg.value)})`;
			}
			case 'string': {
				return JSON.stringify(arg.value);
			}
		}
	}
	throw new UnsupportedError('expression has neither an argument nor a function', undefined);
};

// `:integer` rounds through its formatter options; a re-annotation needs the operand pre-rounded.
const numericOperand = ({ arg, fn, rounded }: Resolution, ctx: Context): string => {
	const value = operand(arg, 'number', ctx);
	return rounded && fn?.name !== 'integer' ? `Math.round(${value})` : value;
};

// reuse a formatted declaration referenced more than once in a pattern.
const bindableDeclaration = (expr: Mf2.Expression, ctx: Context): string | undefined => {
	const { fn, owner } = resolveExpression(expr, ctx);
	if (owner === undefined || fn === undefined) {
		return undefined;
	}
	return familyOf(fn.name) === 'custom' || resolveFormatter(fn) !== 'string' ? owner : undefined;
};

const customOptions = (fn: Mf2.FunctionRef, ctx: Context): string => {
	const options = Object.entries(fn.options ?? {}).map(
		([name, option]) => `${propertyKey(name)}: ${operand(option, 'string', ctx)}`,
	);
	return `{ ${options.join(', ')} }`;
};

const customValue = (arg: Mf2.Literal | Mf2.VariableRef | undefined, ctx: Context): string =>
	arg === undefined ? 'undefined' : operand(arg, 'string', ctx);

const compileExpression = (expr: Mf2.Expression, ctx: Context): string => {
	const resolution = resolveExpression(expr, ctx);
	const { arg, fn, owner } = resolution;
	const binding = owner === undefined ? undefined : ctx.bindings.get(owner);
	if (binding !== undefined) {
		return binding;
	}
	if (fn === undefined) {
		return operand(arg, 'string', ctx);
	}
	if (familyOf(fn.name) === 'custom') {
		const alias = ctx.imports.useFunction(fn);
		return `${alias}.format(${customValue(arg, ctx)}, ${customOptions(fn, ctx)}, ${ctx.imports.useContext(ctx.locale)})`;
	}
	const resolved = resolveFormatter(fn);
	if (resolved === 'string') {
		return operand(arg, 'string', ctx);
	}
	const instance = ctx.registry.intern(resolved.family, ctx.locale, resolved.options, fn);
	const value =
		resolved.family === 'number' ? numericOperand(resolution, ctx) : operand(arg, 'datetime', ctx);
	return `${ctx.imports.useIntl(instance)}.value.format(${value})`;
};

const markupRecord = (
	record: Record<string, Mf2.Literal | Mf2.VariableRef | true> | undefined,
	ctx: Context,
): string => {
	if (record === undefined) {
		return '';
	}
	const entries = Object.entries(record);
	if (entries.length === 0) {
		return '';
	}
	const fields = entries.map(
		// markup values pass through without expression formatting.
		([name, value]) => `${propertyKey(name)}: ${value === true ? 'true' : operand(value, 'string', ctx)}`,
	);
	return `{ ${fields.join(', ')} }`;
};

// omit trailing empty arguments so constructors use their shared default.
const compileMarkup = (part: Mf2.Markup, ctx: Context): string => {
	if (part.kind === 'close') {
		return 'markup.close()';
	}
	const args = [JSON.stringify(part.name)];
	const options = markupRecord(part.options, ctx);
	const attributes = markupRecord(part.attributes, ctx);
	if (attributes !== '') {
		args.push(options === '' ? '{}' : options, attributes);
	} else if (options !== '') {
		args.push(options);
	}
	return `markup.${part.kind}(${args.join(', ')})`;
};

const compileParts = (pattern: Mf2.Pattern, ctx: Context): string => {
	const parts: string[] = [];
	let raw = '';
	let template = '';
	let run = false;
	let interpolated = false;
	const flush = (): void => {
		if (run) {
			parts.push(`markup.text(${interpolated ? `\`${template}\`` : JSON.stringify(raw)})`);
			raw = '';
			template = '';
			run = false;
			interpolated = false;
		}
	};
	for (const part of pattern) {
		if (typeof part === 'string') {
			raw += part;
			template += escapeTemplate(part);
			run = true;
		} else if (part.type === 'markup') {
			flush();
			parts.push(compileMarkup(part, ctx));
		} else {
			template += `\${${compileExpression(part, ctx)}}`;
			run = true;
			interpolated = true;
		}
	}
	flush();
	return `[${parts.join(', ')}]`;
};

const compilePattern = (pattern: Mf2.Pattern, ctx: Context): string => {
	if (ctx.parts) {
		return compileParts(pattern, ctx);
	}
	if (pattern.length === 1 && typeof pattern[0] === 'string') {
		return JSON.stringify(pattern[0]);
	}
	if (pattern.length === 0) {
		return '""';
	}
	let out = '`';
	for (const part of pattern) {
		if (typeof part === 'string') {
			out += escapeTemplate(part);
		} else if (part.type === 'markup') {
			throw new UnsupportedError('markup is not yet supported', part);
		} else {
			out += `\${${compileExpression(part, ctx)}}`;
		}
	}
	return `${out}\``;
};

// hoist per leaf to avoid work in unselected branches.
const compileLeaf = (pattern: Mf2.Pattern, ctx: Context): string => {
	const counts = new Map<string, number>();
	for (const part of pattern) {
		if (typeof part === 'object' && part.type === 'expression') {
			const name = bindableDeclaration(part, ctx);
			if (name !== undefined) {
				counts.set(name, (counts.get(name) ?? 0) + 1);
			}
		}
	}

	const bindings = new Map<string, string>();
	const setup: string[] = [];
	for (const [name, count] of counts) {
		if (count > 1) {
			const code = compileExpression(ctx.declarations.get(name)!, ctx);
			setup.push(`const ${localBinding(name)} = ${code};`);
			bindings.set(name, localBinding(name));
		}
	}

	const body = compilePattern(pattern, { ...ctx, bindings });
	return [...setup, `return ${body};`].join(' ');
};

// #endregion

// #region selection

const renderSwitch = (head: string, cases: string[]): string => `switch (${head}) { ${cases.join(' ')} }`;

// MF2 number syntax, including exponents.
const NUMBER_LITERAL = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][-+]?[0-9]+)?$/;

type SelectorInfo =
	| { family: 'custom'; preferences: string; setup: string | undefined }
	| {
			family: 'number';
			/** keys that can never match. */
			dead: Set<string>;
			/** value matched against numeric keys. */
			exact: string;
			fn: Mf2.FunctionRef;
			spec: PluralSelector;
			/** value matched against plural categories. */
			value: string;
	  }
	| { family: 'string'; exact: string };

// keep the first occurrence of each key for diagnostics.
const selectorKeysAt = (message: Mf2.SelectMessage, level: number): Map<string, Mf2.Literal> => {
	const keys = new Map<string, Mf2.Literal>();
	for (const variant of message.variants) {
		const key = variant.keys[level];
		if (key.type !== '*' && !keys.has(key.value)) {
			keys.set(key.value, key);
		}
	}
	return keys;
};

// number selectors match keys against `String(value)`, then plural categories.
const unreachableReason = (key: string, spec: PluralSelector, round: boolean): string | undefined => {
	if (!NUMBER_LITERAL.test(key)) {
		return spec.exactOnly ? 'select=exact disables plural category keys' : undefined;
	}
	const value = Number(key);
	if (String(value) !== key) {
		return `numeric keys match the value's canonical form, ${String(value)}`;
	}
	if (round && !Number.isInteger(value)) {
		return ':integer rounds its operand to a whole number';
	}
	return undefined;
};

const numberSelector = (
	message: Mf2.SelectMessage,
	level: number,
	resolution: Resolution & { fn: Mf2.FunctionRef },
	ctx: Context,
): SelectorInfo => {
	const spec = resolvePluralSelector(resolution.fn);
	const dead = new Set<string>();
	for (const [key, literal] of selectorKeysAt(message, level)) {
		const reason = unreachableReason(key, spec, resolution.rounded);
		if (reason !== undefined) {
			dead.add(key);
			ctx.warn({
				code: 'unreachable-variant',
				label: 'never matches',
				message: `selector key ${JSON.stringify(key)} can never match`,
				node: literal,
				notes: [reason],
			});
		}
	}
	const raw = operand(resolution.arg, 'number', ctx);
	return {
		family: 'number',
		dead,
		exact: resolution.rounded ? `Math.round(${raw})` : raw,
		fn: resolution.fn,
		spec,
		value: numericOperand(resolution, ctx),
	};
};

const resolveSelectors = (message: Mf2.SelectMessage, ctx: Context): SelectorInfo[] =>
	message.selectors.map((ref, level): SelectorInfo => {
		const resolution = resolveVariable(ref, ctx);
		const { arg, fn } = resolution;
		if (fn === undefined) {
			throw new UnsupportedError(`selector $${ref.name} has no function annotation`, ref);
		}
		switch (familyOf(fn.name)) {
			case 'custom': {
				// MF2 ranks all keys per selector, independently of earlier selector matches.
				const keys = selectorKeysAt(message, level);
				const preferences = `_s${level}`;
				// no ranking is needed when every key is *.
				if (keys.size === 0) {
					return { family: 'custom', preferences, setup: undefined };
				}
				const alias = ctx.imports.useFunction(fn);
				const call = `${alias}.select(${customValue(arg, ctx)}, ${customOptions(fn, ctx)}, ${JSON.stringify([...keys.keys()])}, ${ctx.imports.useContext(ctx.locale)})`;
				return { family: 'custom', preferences, setup: `const ${preferences} = ${call};` };
			}
			case 'datetime': {
				break;
			}
			case 'number': {
				return numberSelector(message, level, { ...resolution, fn }, ctx);
			}
			case 'string': {
				return { family: 'string', exact: `String(${operand(arg, 'string', ctx)}).normalize()` };
			}
		}
		throw new UnsupportedError(`:${fn.name} cannot be used as a selector`, fn);
	});

// match exact keys, plural categories, then catch-alls at each selector level.
// non-terminal branches fall through to preserve MF2 backtracking.
const compileSelect = (message: Mf2.SelectMessage, ctx: Context): string => {
	const selectors = resolveSelectors(message, ctx);

	const select = (level: number, variants: Mf2.Variant[]): { code: string; terminal: boolean } => {
		if (level === selectors.length) {
			return { code: compileLeaf(variants[0].value, ctx), terminal: true };
		}
		const selector = selectors[level];
		const groups = new Map<string, Mf2.Variant[]>();
		const catchall: Mf2.Variant[] = [];
		for (const variant of variants) {
			const key = variant.keys[level];
			if (key.type === '*') {
				catchall.push(variant);
			} else if (selector.family !== 'number' || !selector.dead.has(key.value)) {
				const group = groups.get(key.value);
				if (group === undefined) {
					groups.set(key.value, [variant]);
				} else {
					group.push(variant);
				}
			}
		}

		const renderCase = (label: string, group: Mf2.Variant[]): string => {
			const sub = select(level + 1, group);
			return `case ${label}: { ${sub.code}${sub.terminal ? '' : ' break;'} }`;
		};

		const blocks: string[] = [];

		switch (selector.family) {
			case 'custom': {
				// if later selectors find no match, break out of the switch and try the next key.
				if (groups.size > 0) {
					const key = `_k${level}`;
					const cases = [...groups].map(([value, group]) => renderCase(JSON.stringify(value), group));
					blocks.push(`for (const ${key} of ${selector.preferences}) { ${renderSwitch(key, cases)} }`);
				}
				break;
			}
			case 'number': {
				const exact = [...groups].filter(([key]) => NUMBER_LITERAL.test(key));
				if (exact.length > 0) {
					blocks.push(
						renderSwitch(
							selector.exact,
							exact.map(([key, group]) => renderCase(key, group)),
						),
					);
				}
				const category = [...groups].filter(([key]) => !NUMBER_LITERAL.test(key));
				if (category.length > 0) {
					const plural = ctx.imports.useIntl(
						ctx.registry.intern('plural', ctx.locale, selector.spec.options, selector.fn),
					);
					blocks.push(
						renderSwitch(
							`${plural}.value.select(${selector.value})`,
							category.map(([key, group]) => renderCase(JSON.stringify(key), group)),
						),
					);
				}
				break;
			}
			case 'string': {
				if (groups.size > 0) {
					const cases = [...groups].map(([key, group]) => renderCase(JSON.stringify(key), group));
					blocks.push(renderSwitch(selector.exact, cases));
				}
				break;
			}
		}

		let terminal = false;
		if (catchall.length > 0) {
			const sub = select(level + 1, catchall);
			blocks.push(sub.code);
			terminal = sub.terminal;
		}

		return { code: blocks.join(' '), terminal };
	};

	const setup = selectors.flatMap((selector) =>
		selector.family === 'custom' && selector.setup !== undefined ? [selector.setup] : [],
	);
	return [...setup, select(0, message.variants).code].join(' ');
};

// #endregion

// #region message analysis

const compileBody = (message: Mf2.Message, ctx: Context): string => {
	eachExpression(message, ({ functionRef }) => {
		if (functionRef !== undefined) {
			checkOptions(functionRef);
		}
	});
	if (message.type === 'select') {
		return compileSelect(message, ctx);
	}
	return compileLeaf(message.pattern, ctx);
};

const patternsOf = (message: Mf2.Message): Mf2.Pattern[] =>
	message.type === 'select' ? message.variants.map((variant) => variant.value) : [message.pattern];

const eachExpression = (message: Mf2.Message, visit: (expr: Mf2.Expression) => void): void => {
	for (const declaration of message.declarations) {
		visit(declaration.value);
	}
	for (const pattern of patternsOf(message)) {
		for (const part of pattern) {
			if (typeof part === 'object' && part.type === 'expression') {
				visit(part);
			}
		}
	}
};

const eachMarkup = (message: Mf2.Message, visit: (part: Mf2.Markup) => void): void => {
	for (const pattern of patternsOf(message)) {
		for (const part of pattern) {
			if (typeof part === 'object' && part.type === 'markup') {
				visit(part);
			}
		}
	}
};

/** a reference to a caller-supplied variable. */
interface InputUse {
	ref: Mf2.VariableRef;
	/** function receiving this reference as an operand or option. */
	fn: Mf2.FunctionRef | undefined;
	/** option name, when used as an option value. */
	option: string | undefined;
}

// exclude locals from caller-supplied inputs.
const inputUses = (message: Mf2.Message): InputUse[] => {
	const locals = new Set(
		message.declarations.flatMap((declaration) => (declaration.type === 'local' ? [declaration.name] : [])),
	);
	const uses: InputUse[] = [];
	const add = (
		value: Mf2.Literal | Mf2.VariableRef | undefined,
		fn: Mf2.FunctionRef | undefined,
		option: string | undefined,
	): void => {
		if (value?.type === 'variable' && !locals.has(value.name)) {
			uses.push({ ref: value, fn, option });
		}
	};
	eachExpression(message, (expr) => {
		add(expr.arg, expr.functionRef, undefined);
		for (const [name, value] of Object.entries(expr.functionRef?.options ?? {})) {
			add(value, expr.functionRef, name);
		}
	});
	eachMarkup(message, (part) => {
		for (const [name, value] of Object.entries(part.options ?? {})) {
			add(value, undefined, name);
		}
	});
	return uses;
};

interface MarkupUse {
	first: Mf2.Markup | undefined;
	/** first open or standalone part of each element. */
	names: Map<string, Mf2.Markup>;
}

const collectMarkup = (message: Mf2.Message): MarkupUse => {
	const names = new Map<string, Mf2.Markup>();
	let first: Mf2.Markup | undefined;
	eachMarkup(message, (part) => {
		first ??= part;
		if (part.kind !== 'close' && !names.has(part.name)) {
			names.set(part.name, part);
		}
	});
	return { first, names };
};

// renderers build a tree, so spans must nest; MF2 itself permits unbalanced markup.
const checkNesting = (message: Mf2.Message): void => {
	for (const pattern of patternsOf(message)) {
		const open: Mf2.Markup[] = [];
		for (const part of pattern) {
			if (typeof part !== 'object' || part.type !== 'markup') {
				continue;
			}
			switch (part.kind) {
				case 'close': {
					if (Object.keys(part.options ?? {}).length > 0 || Object.keys(part.attributes ?? {}).length > 0) {
						throw new UnsupportedError(
							`closing markup {/${part.name}} cannot have options or attributes`,
							part,
						);
					}
					const top = open.pop();
					if (top === undefined) {
						throw new UnsupportedError(`{/${part.name}} has no matching {#${part.name}}`, part);
					}
					if (top.name !== part.name) {
						throw new UnsupportedError(`{/${part.name}} cannot close {#${top.name}}`, part);
					}
					break;
				}
				case 'open': {
					open.push(part);
					break;
				}
				case 'standalone': {
					break;
				}
			}
		}
		const unclosed = open.pop();
		if (unclosed !== undefined) {
			throw new UnsupportedError(`{#${unclosed.name}} is never closed`, unclosed);
		}
	}
};

// only direct input selectors can narrow public input types.
const selectorKeys = (message: Mf2.Message): Map<string, Map<string, Mf2.Literal>> => {
	const keys = new Map<string, Map<string, Mf2.Literal>>();
	if (message.type !== 'select') {
		return keys;
	}
	const inputs = new Map<string, Mf2.Expression>();
	for (const declaration of message.declarations) {
		if (declaration.type === 'input') {
			inputs.set(declaration.name, declaration.value);
		}
	}
	for (const [level, ref] of message.selectors.entries()) {
		const fn = inputs.get(ref.name)?.functionRef;
		if (fn === undefined || familyOf(fn.name) !== 'string') {
			continue;
		}
		let seen = keys.get(ref.name);
		if (seen === undefined) {
			seen = new Map();
			keys.set(ref.name, seen);
		}
		for (const [value, key] of selectorKeysAt(message, level)) {
			if (!seen.has(value)) {
				seen.set(value, key);
			}
		}
	}
	return keys;
};

const intersect = (types: Set<string>): string => {
	if (types.size === 0) {
		return UNANNOTATED_TYPE;
	}
	if (types.size === 1) {
		return [...types][0];
	}
	return [...types].map((type) => (type.includes('|') ? `(${type})` : type)).join(' & ');
};

const collectInputs = (
	message: Mf2.Message,
	keys: Map<string, Map<string, Mf2.Literal>>,
	imports: ModuleImports,
): Map<string, string> => {
	const declared = new Map<string, string>();
	for (const declaration of message.declarations) {
		if (declaration.type === 'input') {
			const fn = declaration.value.functionRef;
			declared.set(declaration.name, fn === undefined ? UNANNOTATED_TYPE : tsType(fn, imports));
		}
	}
	// an undeclared input must satisfy every annotation applied to it directly. built-in options and
	// markup values have no formatter to supply a narrower type.
	const uses = new Map<string, Set<string>>();
	for (const { fn, option, ref } of inputUses(message)) {
		if (declared.has(ref.name)) {
			continue;
		}
		let types = uses.get(ref.name);
		if (types === undefined) {
			types = new Set();
			uses.set(ref.name, types);
		}
		if (fn === undefined) {
			continue;
		}
		if (option === undefined) {
			types.add(tsType(fn, imports));
		} else if (familyOf(fn.name) === 'custom') {
			types.add(`${imports.useCustomType('CustomOptions', fn)}[${JSON.stringify(option)}]`);
		}
	}

	const inputs = new Map(declared);
	for (const [name, types] of uses) {
		inputs.set(name, intersect(types));
	}
	for (const [name, selected] of keys) {
		if (selected.size > 0) {
			inputs.set(name, openUnion(selected.keys()));
		}
	}
	return inputs;
};

// #endregion

/** a non-fatal compilation diagnostic. */
export interface CompileWarning extends Diagnostic {
	code: 'unreachable-variant' | 'untyped-selector-key';
	severity: 'warning';
}

/** a message's location in a resource. */
export interface MessageOrigin {
	file: SourceFile;
	/** entry identifier within `file`. */
	id: Span;
	/** maps message offsets to `file` offsets. */
	offsets: OffsetMap;
}

/** a parsed message in one locale. */
export interface SourcedMessage {
	message: Mf2.Message;
	origin: MessageOrigin;
}

/** source location and message identity for diagnostics. */
export interface MessageScope {
	locale: string;
	origin: MessageOrigin;
	path: string[];
}

// highlight the entry identifier when no message span is available.
const located = ({ origin }: MessageScope, span: Span | undefined): { file: SourceFile; span: Span } => ({
	file: origin.file,
	span: span === undefined ? origin.id : mapSpan(origin.offsets, span),
});

const scopeNote = (scope: MessageScope): string => `in message ${dottedKey(scope.path)} (${scope.locale})`;

/**
 * run a step and attach message context to its compile errors.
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

/** input for compiling one message across its locales. */
export interface CompileMessageInput {
	/** fallback locale; the message must be defined in it. */
	baseLocale: string;
	/** module exporting custom functions by MF2 name, or `undefined` when none are used. */
	functions: string | undefined;
	/** every available locale, including those without this message. */
	locales: string[];
	/** messages keyed by locale. */
	messages: Map<string, SourcedMessage>;
	/** message identifier segments. */
	path: string[];
	/** shared Intl instance registry. */
	registry: IntlRegistry;
}

/** compiled message module and diagnostics. */
export interface CompileMessageResult {
	/** module source. */
	content: string;
	/** non-fatal diagnostics. */
	warnings: CompileWarning[];
}

/**
 * compile one message into a TypeScript module.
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
	const scopeOf = (locale: string, sourced: SourcedMessage): MessageScope => ({
		locale,
		origin: sourced.origin,
		path,
	});

	const warnings: CompileWarning[] = [];
	const warnIn =
		(scope: MessageScope) =>
		({ code, label, message, node, notes }: WarningInput): void => {
			warnings.push({
				code,
				label,
				message,
				notes: [...notes, scopeNote(scope)],
				severity: 'warning',
				...located(scope, spanOf(node)),
			});
		};

	// the base locale defines the public message type.
	inMessage(scopeOf(baseLocale, base), () => checkNesting(base.message));
	const baseMarkup = collectMarkup(base.message);
	const baseKeys = selectorKeys(base.message);
	const baseInputs = new Set(inputUses(base.message).map(({ ref }) => ref.name));
	for (const [locale, sourced] of messages) {
		if (locale === baseLocale) {
			continue;
		}
		const scope = scopeOf(locale, sourced);
		const warn = warnIn(scope);
		for (const [name, keys] of selectorKeys(sourced.message)) {
			for (const [value, key] of keys) {
				if (baseKeys.get(name)?.has(value) !== true) {
					warn({
						code: 'untyped-selector-key',
						label: `not in $${name}'s input type`,
						message: `selector key ${JSON.stringify(value)} is absent from the base locale ${baseLocale}`,
						node: key,
						notes: [],
					});
				}
			}
		}
		inMessage(scope, () => {
			checkNesting(sourced.message);
			for (const { ref } of inputUses(sourced.message)) {
				if (!baseInputs.has(ref.name)) {
					throw new CompileError(`variable $${ref.name} is absent from the base locale ${baseLocale}`, {
						label: 'not an input of the base message',
						notes: [`translations may only use the inputs of the ${baseLocale} message`],
						span: spanOf(ref),
					});
				}
			}
			const localeMarkup = collectMarkup(sourced.message);
			if (localeMarkup.first !== undefined && baseMarkup.first === undefined) {
				throw new UnsupportedError(`markup is absent from the base locale ${baseLocale}`, localeMarkup.first);
			}
			for (const [name, part] of localeMarkup.names) {
				if (!baseMarkup.names.has(name)) {
					throw new UnsupportedError(
						`markup element {#${name}} is absent from the base locale ${baseLocale}`,
						part,
					);
				}
			}
		});
	}

	const hasMarkup = baseMarkup.first !== undefined;
	const imports = new ModuleImports({ functions, prefix: rootPrefix(path) });
	imports.usesMarkup = hasMarkup;
	const bodyFor = (locale: string, sourced: SourcedMessage): string => {
		const scope = scopeOf(locale, sourced);
		return inMessage(scope, () =>
			compileBody(sourced.message, {
				bindings: new Map(),
				declarations: buildDeclarations(sourced.message.declarations),
				imports,
				locale,
				parts: hasMarkup,
				registry,
				warn: warnIn(scope),
			}),
		);
	};

	// a locale without its own translation shares the branch of the locale it falls back to.
	const covered = new Map<string, string[]>();
	for (const locale of locales) {
		const source = nearestLocale(locale, messages);
		if (source !== undefined) {
			covered.set(source, [...(covered.get(source) ?? []), locale]);
		}
	}
	const branches: string[] = [];
	for (const [locale, sourced] of messages) {
		if (locale !== baseLocale) {
			const labels = covered.get(locale)!.map((label) => `case ${JSON.stringify(label)}:`);
			branches.push(`${labels.join(' ')} { ${bodyFor(locale, sourced)} }`);
		}
	}
	const baseBody = bodyFor(baseLocale, base);

	let body: string;
	if (branches.length === 0) {
		body = baseBody;
	} else {
		imports.usesLocale = true;
		body = `switch (options?.locale ?? getLocale()) { ${branches.join(' ')} } ${baseBody}`;
	}

	const inputs = [
		...inMessage(scopeOf(baseLocale, base), () => collectInputs(base.message, baseKeys, imports)),
	].toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
	// keep options in the second slot even when the message has no inputs.
	// input aliases become bindings that minifiers can rename.
	const params =
		inputs.length > 0
			? `{ ${inputs.map(([key]) => `${propertyKey(key)}: ${inputBinding(key)}`).join(', ')} }: { ${inputs.map(([key, type]) => `${propertyKey(key)}: ${type}`).join('; ')} }`
			: '_params?: Record<string, never>';
	const signature = `${params}, options?: MessageOptions`;

	const name = localName(path);
	const returnType = hasMarkup ? 'MarkupPart[]' : 'string';
	const fn = `const ${name} = (${signature}): ${returnType} => { ${body} };`;
	const exported = `export { ${name} as ${JSON.stringify(dottedKey(path))} };`;
	return { content: format(`${imports.render()} ${fn} ${exported}`), warnings };
};
