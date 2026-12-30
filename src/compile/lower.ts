import type { Mf2, Spanned } from '../message/parse.ts';

import {
	checkOptions,
	familyOf,
	type Operand,
	type PluralSelector,
	type ResolvedFunction,
	resolveOffset,
	resolvePluralSelector,
	type Step,
	UnsupportedError,
} from './functions.ts';

/** a warning located by data model node */
export interface MessageWarning {
	code: 'unreachable-variant' | 'untyped-selector-key';
	/** short text shown beside the underlined span */
	label: string;
	/** one-line summary */
	message: string;
	/** node to highlight */
	node: Spanned;
	/** context lines appended to the diagnostic */
	notes: string[];
}

/** an expression with its declarations resolved */
export interface Value {
	/** `undefined` when the expression has no operand */
	arg: Operand | undefined;
	/** annotation with inherited options */
	fn: ResolvedFunction | undefined;
}

/** a value with an annotation */
export interface AnnotatedValue extends Value {
	fn: ResolvedFunction;
}

/** a selector and how it matches its keys */
export type Selector =
	| { type: 'custom'; value: AnnotatedValue }
	| { type: 'number'; plural: PluralSelector; value: AnnotatedValue }
	| { type: 'string'; value: AnnotatedValue };

/** a markup element and its content */
export interface TagNode {
	type: 'tag';
	/** nested content */
	children: PatternNode[];
	/** options as operands, without expression formatting */
	options: Map<string, Operand>;
	/** the markup node as authored */
	part: Mf2.Markup;
}

/** part of a pattern, with markup nested */
export type PatternNode = TagNode | { type: 'text'; value: string } | { type: 'value'; value: Value };

/**
 * how a variant key matches its selector: a number or string exactly, a plural category, or one of the keys a
 * custom selector returns
 */
export interface Cell {
	type: 'candidate' | 'category' | 'exact';
	/** variant key text */
	key: string;
}

/** a selectable pattern */
export interface Row {
	/** one per selector; `undefined` for `*` */
	cells: (Cell | undefined)[];
	/** variant content */
	pattern: PatternNode[];
}

/** a use of a caller-supplied variable */
export interface InputUse {
	/** function receiving the variable as an operand or option */
	fn: Mf2.FunctionRef | undefined;
	/** option name, when used as an option value */
	option: string | undefined;
	/** the variable reference */
	ref: Mf2.VariableRef;
}

/** a message with its declarations, selection order, and markup nesting resolved */
export interface LoweredMessage {
	/** uses of each caller-supplied variable, in source order */
	inputs: Map<string, InputUse[]>;
	/** patterns in the order to try them. the last has only `*` keys */
	rows: Row[];
	/** selectors in declaration order */
	selectors: Selector[];
	/** keys of each input selected on directly with `:string` */
	stringKeys: Map<string, Map<string, Mf2.Literal>>;
	/** every open or standalone element by name */
	tags: Map<string, TagNode[]>;
}

// MF2 number syntax, including exponents.
const NUMBER_LITERAL = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][-+]?[0-9]+)?$/;

const RANKS: Record<Cell['type'], number> = { candidate: 0, category: 1, exact: 0 };

const rankOf = (cell: Cell | undefined): number => (cell === undefined ? 2 : RANKS[cell.type]);

const checkNumeric = (arg: Operand, fn: ResolvedFunction): void => {
	if (arg.type === 'literal' && !NUMBER_LITERAL.test(arg.value)) {
		throw new UnsupportedError(`:${fn.name} requires a number, not ${JSON.stringify(arg.value)}`, fn);
	}
};

const applyStep = (arg: Operand, step: Step): Operand => {
	if (arg.type === 'variable') {
		// rounding again changes nothing, since every other step adds an integer.
		const steps = arg.steps ?? [];
		return step === 'round' && steps.includes('round') ? arg : { ...arg, steps: [...steps, step] };
	}
	const value = Number(arg.value);
	return { ...arg, value: String(step === 'round' ? Math.round(value) : value + step) };
};

const isWhole = (arg: Operand): boolean =>
	arg.type === 'variable' ? arg.steps?.includes('round') === true : Number.isInteger(Number(arg.value));

// custom, number, and date/time functions inherit the options of a value they re-annotate.
const annotate = ({ arg, fn: inner }: Value, fn: ResolvedFunction): Value => {
	const from = inner && familyOf(inner.name);
	const to = familyOf(fn.name);
	if (inner !== undefined && from === 'custom' && fn.name !== inner.name) {
		// custom functions expose formatted strings, not values another function can re-annotate.
		throw new UnsupportedError(`a :${inner.name} value cannot be re-annotated with :${fn.name}`, fn);
	}
	const inherited = from === to ? inner?.options : undefined;
	const merged: ResolvedFunction = { ...fn, options: { ...inherited, ...fn.options } };
	if (to === 'custom') {
		return { arg, fn: merged };
	}
	if (arg === undefined) {
		throw new UnsupportedError(`:${fn.name} requires an operand`, fn);
	}
	if (to === 'number') {
		checkNumeric(arg, fn);
	}
	switch (fn.name) {
		case 'integer': {
			return { arg: applyStep(arg, 'round'), fn: merged };
		}
		case 'offset': {
			// the result formats and selects like `:number`.
			return {
				arg: applyStep(arg, resolveOffset(fn)),
				fn: { ...fn, name: 'number', options: { ...inherited } },
			};
		}
		default: {
			return { arg, fn: merged };
		}
	}
};

// number selectors match keys against `String(value)`, then plural categories.
const unreachableReason = (
	key: string,
	{ exactOnly, whole }: { exactOnly: boolean; whole: boolean },
): string | undefined => {
	if (!NUMBER_LITERAL.test(key)) {
		return exactOnly ? 'select=exact disables plural category keys' : undefined;
	}
	const value = Number(key);
	if (String(value) !== key) {
		return `numeric keys match the value's canonical form, ${String(value)}`;
	}
	if (whole && !Number.isInteger(value)) {
		return 'the operand is always a whole number';
	}
	return undefined;
};

/**
 * resolve a message's declarations, selection order, and markup nesting
 *
 * @param message message to lower
 * @param warn receives warnings
 * @returns the lowered message
 * @throws UnsupportedError when the message uses something polyglot does not support
 */
export const lowerMessage = (
	message: Mf2.Message,
	warn: (warning: MessageWarning) => void,
): LoweredMessage => {
	const inputs: LoweredMessage['inputs'] = new Map();
	const stringKeys: LoweredMessage['stringKeys'] = new Map();
	const tags: LoweredMessage['tags'] = new Map();
	const scope = new Map<string, Value>();

	const use = (
		value: Mf2.Literal | Mf2.VariableRef | undefined,
		fn: Mf2.FunctionRef | undefined,
		option: string | undefined,
	): void => {
		if (value?.type === 'variable') {
			const uses = inputs.get(value.name);
			if (uses === undefined) {
				inputs.set(value.name, [{ fn, option, ref: value }]);
			} else {
				uses.push({ fn, option, ref: value });
			}
		}
	};

	const lookup = (arg: Mf2.Literal | Mf2.VariableRef | undefined): Value =>
		(arg?.type === 'variable' ? scope.get(arg.name) : undefined) ?? { arg, fn: undefined };

	// options use a declaration's operand, not its formatted output.
	const resolveOptions = (
		options: Mf2.Options | undefined,
		fn: Mf2.FunctionRef | undefined,
	): [name: string, arg: Operand][] =>
		Object.entries(options ?? {}).map(([name, value]) => {
			const arg = lookup(value).arg ?? value;
			use(arg, fn, name);
			return [name, arg];
		});

	const resolve = ({ arg, functionRef }: Mf2.Expression): Value => {
		const inner = lookup(arg);
		if (functionRef === undefined) {
			use(inner.arg, undefined, undefined);
			return inner;
		}
		checkOptions(functionRef);
		const options = Object.fromEntries(resolveOptions(functionRef.options, functionRef));
		// an annotated operand already has a type, which the new function must work with.
		use(inner.arg, inner.fn === undefined ? functionRef : undefined, undefined);
		return annotate(inner, { ...functionRef, options });
	};

	// renderers build a tree, so spans must nest; MF2 itself permits unbalanced markup.
	const lowerPattern = (pattern: Mf2.Pattern): PatternNode[] => {
		const root: PatternNode[] = [];
		const open: TagNode[] = [];
		for (const part of pattern) {
			const siblings = open.at(-1)?.children ?? root;
			if (typeof part === 'string') {
				siblings.push({ type: 'text', value: part });
				continue;
			}
			if (part.type === 'expression') {
				siblings.push({ type: 'value', value: resolve(part) });
				continue;
			}
			if (part.kind === 'close') {
				if (Object.keys(part.options ?? {}).length > 0) {
					throw new UnsupportedError(`closing markup {/${part.name}} cannot have options`, part);
				}
				const top = open.pop();
				if (top === undefined) {
					throw new UnsupportedError(`{/${part.name}} has no matching {#${part.name}}`, part);
				}
				if (top.part.name !== part.name) {
					throw new UnsupportedError(`{/${part.name}} cannot close {#${top.part.name}}`, part);
				}
				continue;
			}
			const node: TagNode = {
				type: 'tag',
				children: [],
				options: new Map(resolveOptions(part.options, undefined)),
				part,
			};
			siblings.push(node);
			tags.set(part.name, [...(tags.get(part.name) ?? []), node]);
			if (part.kind === 'open') {
				open.push(node);
			}
		}
		const unclosed = open.pop();
		if (unclosed !== undefined) {
			throw new UnsupportedError(`{#${unclosed.part.name}} is never closed`, unclosed.part);
		}
		return root;
	};

	// declarations only refer to earlier ones, so one pass resolves them.
	for (const { name, value } of message.declarations) {
		scope.set(name, resolve(value));
	}

	if (message.type === 'message') {
		const rows = [{ cells: [], pattern: lowerPattern(message.pattern) }];
		return { inputs, rows, selectors: [], stringKeys, tags };
	}

	const selectors = message.selectors.map((ref): Selector => {
		const { arg, fn } = lookup(ref);
		if (fn === undefined) {
			throw new UnsupportedError(`selector $${ref.name} has no function annotation`, ref);
		}
		const value = { arg, fn };
		const family = familyOf(fn.name);
		return family === 'custom' || family === 'string'
			? { type: family, value }
			: { type: 'number', plural: resolvePluralSelector(fn), value };
	});

	const matchers = selectors.map((selector, level): ((key: Mf2.Literal) => Cell | undefined) => {
		switch (selector.type) {
			case 'custom': {
				return ({ value: key }) => ({ type: 'candidate', key });
			}
			case 'number': {
				const { exactOnly, scale } = selector.plural;
				const whole = scale === 1 && isWhole(selector.value.arg!);
				const warned = new Set<string>();
				return (node) => {
					const key = node.value;
					const reason = unreachableReason(key, { exactOnly, whole });
					if (reason === undefined) {
						return { type: NUMBER_LITERAL.test(key) ? 'exact' : 'category', key };
					}
					if (!warned.has(key)) {
						warned.add(key);
						warn({
							code: 'unreachable-variant',
							label: 'never matches',
							message: `selector key ${JSON.stringify(key)} can never match`,
							node,
							notes: [reason],
						});
					}
					return undefined;
				};
			}
			case 'string': {
				// only direct input selectors can narrow public input types.
				const { name } = message.selectors[level];
				const narrows = message.declarations.some(
					(declaration) => declaration.type === 'input' && declaration.name === name,
				);
				return (node) => {
					if (narrows) {
						const keys = stringKeys.get(name) ?? new Map<string, Mf2.Literal>();
						stringKeys.set(name, keys);
						if (!keys.has(node.value)) {
							keys.set(node.value, node);
						}
					}
					return { type: 'exact', key: node.value };
				};
			}
		}
	});

	const rows = message.variants.flatMap(({ keys, value }): Row[] => {
		const cells = keys.map((key, level) => (key.type === '*' ? undefined : matchers[level](key)));
		const pattern = lowerPattern(value);
		const unreachable = keys.some((key, level) => key.type !== '*' && cells[level] === undefined);
		return unreachable ? [] : [{ cells, pattern }];
	});
	// MF2 prefers exact keys, then plural categories, then `*`, comparing selectors left to right. none of
	// that depends on the runtime value, and at most one key of a kind matches, so the order is static.
	// candidates are the exception; their order within a selector is left to the printer.
	rows.sort((a, b) => {
		const level = a.cells.findIndex((cell, index) => rankOf(cell) !== rankOf(b.cells[index]));
		return level === -1 ? 0 : rankOf(a.cells[level]) - rankOf(b.cells[level]);
	});
	return { inputs, rows, selectors, stringKeys, tags };
};
