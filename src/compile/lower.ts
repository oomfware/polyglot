import type { Mf2, Spanned } from '../message/parse.ts';

import { checkOptions, familyOf, resolvePluralSelector, UnsupportedError } from './functions.ts';

/** a warning found while lowering, located by data model node. */
export interface LowerWarning {
	code: 'unreachable-variant' | 'untyped-selector-key';
	label: string;
	message: string;
	node: Spanned;
	notes: string[];
}

/** an expression with its declarations resolved. */
export interface Value {
	/** a literal, a caller-supplied variable, or `undefined` when the expression has no operand. */
	arg: Mf2.Literal | Mf2.VariableRef | undefined;
	/** annotation with inherited options. */
	fn: Mf2.FunctionRef | undefined;
	/** whether `:integer` rounds the operand, here or in a declaration it re-annotates. */
	rounded: boolean;
}

/** a markup element and its content. */
export interface TagNode {
	type: 'tag';
	children: PatternNode[];
	/** options as operands, without expression formatting. */
	options: [name: string, arg: Mf2.Literal | Mf2.VariableRef][];
	part: Mf2.Markup;
}

/** part of a pattern, with markup nested. */
export type PatternNode = TagNode | { type: 'text'; value: string } | { type: 'value'; value: Value };

/**
 * how a variant key matches its selector: a number or string exactly, a plural category, or one of the keys a
 * custom selector returns.
 */
export interface Cell {
	type: 'candidate' | 'category' | 'exact';
	key: string;
}

/** a selectable pattern. */
export interface Row {
	/** one per selector; `undefined` for `*`. */
	cells: (Cell | undefined)[];
	pattern: PatternNode[];
}

/** a use of a caller-supplied variable. */
export interface InputUse {
	/** function receiving the variable as an operand or option. */
	fn: Mf2.FunctionRef | undefined;
	/** option name, when used as an option value. */
	option: string | undefined;
	ref: Mf2.VariableRef;
}

/** a message with its declarations, selection order, and markup nesting resolved. */
export interface LoweredMessage {
	/** uses of each caller-supplied variable, in source order. */
	inputs: Map<string, InputUse[]>;
	/** patterns in the order to try them. the last has only `*` keys. */
	rows: Row[];
	selectors: (Value & { fn: Mf2.FunctionRef })[];
	/** keys of each input selected on directly with `:string`. */
	stringKeys: Map<string, Map<string, Mf2.Literal>>;
	/** every open or standalone element by name. */
	tags: Map<string, TagNode[]>;
}

// MF2 number syntax, including exponents.
const NUMBER_LITERAL = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][-+]?[0-9]+)?$/;

const RANKS: Record<Cell['type'], number> = { candidate: 0, category: 1, exact: 0 };

const rankOf = (cell: Cell | undefined): number => (cell === undefined ? 2 : RANKS[cell.type]);

const withOptions = (fn: Mf2.FunctionRef, inherited: Mf2.Options | undefined): Mf2.FunctionRef => ({
	...fn,
	options: { ...inherited, ...fn.options },
});

// custom, number, and date/time functions inherit the options of a value they re-annotate.
const annotate = ({ arg, fn: inner, rounded }: Value, fn: Mf2.FunctionRef): Value => {
	const to = familyOf(fn.name);
	const from = inner && familyOf(inner.name);
	const plain = { arg, fn, rounded: fn.name === 'integer' };
	if (inner === undefined || from === undefined) {
		return plain;
	}
	if (from === 'custom' && fn.name !== inner.name) {
		// custom functions expose formatted strings, not values another function can re-annotate.
		throw new UnsupportedError(`a :${inner.name} value cannot be re-annotated with :${fn.name}`, fn);
	}
	if (from !== to || to === 'string') {
		return plain;
	}
	return {
		arg,
		fn: withOptions(fn, inner.options),
		rounded: to === 'number' && (rounded || fn.name === 'integer'),
	};
};

// number selectors match keys against `String(value)`, then plural categories.
const unreachableReason = (
	key: string,
	{ exactOnly, rounded }: { exactOnly: boolean; rounded: boolean },
): string | undefined => {
	if (!NUMBER_LITERAL.test(key)) {
		return exactOnly ? 'select=exact disables plural category keys' : undefined;
	}
	const value = Number(key);
	if (String(value) !== key) {
		return `numeric keys match the value's canonical form, ${String(value)}`;
	}
	if (rounded && !Number.isInteger(value)) {
		return ':integer rounds its operand to a whole number';
	}
	return undefined;
};

/**
 * resolve a message into a form that can be printed without looking anything up.
 *
 * @param message message to lower
 * @param warn receives warnings
 * @returns the lowered message
 * @throws UnsupportedError when the message uses something polyglot does not support
 */
export const lowerMessage = (message: Mf2.Message, warn: (warning: LowerWarning) => void): LoweredMessage => {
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
		(arg?.type === 'variable' ? scope.get(arg.name) : undefined) ?? { arg, fn: undefined, rounded: false };

	// options and markup use a declaration's operand, not its formatted output.
	const optionArg = (
		value: Mf2.Literal | Mf2.VariableRef,
		fn: Mf2.FunctionRef | undefined,
		name: string,
	): Mf2.Literal | Mf2.VariableRef => {
		const arg = lookup(value).arg ?? value;
		use(arg, fn, name);
		return arg;
	};

	const resolve = ({ arg, functionRef }: Mf2.Expression): Value => {
		const inner = lookup(arg);
		if (functionRef === undefined) {
			use(inner.arg, undefined, undefined);
			return inner;
		}
		checkOptions(functionRef);
		const fn: Mf2.FunctionRef = {
			...functionRef,
			options: Object.fromEntries(
				Object.entries(functionRef.options ?? {}).map(([name, value]) => [
					name,
					optionArg(value, functionRef, name),
				]),
			),
		};
		// an annotated operand already has a type, which the new function must work with.
		use(inner.arg, inner.fn === undefined ? functionRef : undefined, undefined);
		return annotate(inner, fn);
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
				if (top.part.name !== part.name) {
					throw new UnsupportedError(`{/${part.name}} cannot close {#${top.part.name}}`, part);
				}
				continue;
			}
			const node: TagNode = {
				type: 'tag',
				children: [],
				options: Object.entries(part.options ?? {}).map(([name, value]) => [
					name,
					optionArg(value, undefined, name),
				]),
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

	const selectors = message.selectors.map((ref) => {
		const value = lookup(ref);
		if (value.fn === undefined) {
			throw new UnsupportedError(`selector $${ref.name} has no function annotation`, ref);
		}
		return { ...value, fn: value.fn };
	});

	const matchers = selectors.map(({ fn, rounded }, level): ((key: Mf2.Literal) => Cell | undefined) => {
		switch (familyOf(fn.name)) {
			case 'custom': {
				return ({ value: key }) => ({ type: 'candidate', key });
			}
			case 'datetime': {
				throw new UnsupportedError(`:${fn.name} cannot be used as a selector`, fn);
			}
			case 'number': {
				const { exactOnly } = resolvePluralSelector(fn);
				const warned = new Set<string>();
				return (node) => {
					const key = node.value;
					const reason = unreachableReason(key, { exactOnly, rounded });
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
