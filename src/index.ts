import type { Open, Part, Renderers } from './markup.ts';

interface Frame<T> {
	children: T[];
	open: Open | undefined;
	parent: Frame<T> | undefined;
}

export type { Part as MarkupPart, Renderers as MarkupRenderers } from './markup.ts';

/** the call context passed to custom functions. */
export interface FunctionContext {
	/** the message branch's locale. */
	locale: string;
}

/** the placeholder half of a custom function. */
export interface CustomFormatter<V, O extends object> {
	/**
	 * format the operand.
	 *
	 * @param value the operand, or `undefined` when the expression has none
	 * @param options expression options except reserved `u:` options; literal values are strings
	 * @param context the call context
	 * @returns the formatted string
	 */
	format(value: V, options: O, context: FunctionContext): string;
}

/** the selector half of a custom function. */
export interface CustomSelector<V, O extends object, K extends string> {
	/**
	 * classify the operand into the variant keys it matches.
	 *
	 * @param value the operand, or `undefined` when the expression has none
	 * @param options expression options except reserved `u:` options; literal values are strings
	 * @param context the call context
	 * @returns the matching key, or several from most to least preferred. a variant key outside this type is a
	 *   type error in the generated module
	 */
	select(value: V, options: O, context: FunctionContext): K | readonly K[];
}

interface DefineFunction {
	/**
	 * declare a custom function usable in placeholders and as a selector.
	 *
	 * @param fn the function implementation
	 * @returns `fn` unchanged
	 */
	<V, O extends object, K extends string>(
		fn: CustomFormatter<V, O> & CustomSelector<V, O, K>,
	): CustomFormatter<V, O> & CustomSelector<V, O, K>;
	/**
	 * declare a custom function usable as a selector.
	 *
	 * @param fn the function implementation
	 * @returns `fn` unchanged
	 */
	<V, O extends object, K extends string>(fn: CustomSelector<V, O, K>): CustomSelector<V, O, K>;
	/**
	 * declare a custom function usable in placeholders.
	 *
	 * @param fn the function implementation
	 * @returns `fn` unchanged
	 */
	<V, O extends object>(fn: CustomFormatter<V, O>): CustomFormatter<V, O>;
}

/**
 * declare a custom MF2 function, exported by name from the functions module. implement `format` to use it in
 * a placeholder and `select` to use it as a selector; either may omit unused trailing parameters.
 *
 * re-annotation with the same function merges options, with new options overriding inherited ones.
 * re-annotation with a different function is a compile error.
 *
 * @param fn the function implementation
 * @returns `fn` unchanged
 */
export const defineFunction: DefineFunction = /* @__NO_SIDE_EFFECTS__ */ <F>(fn: F): F => fn;

type MethodParam<F, K extends 'format' | 'select', I extends number> =
	F extends Record<K, (...args: infer A) => unknown> ? A[I] : unknown;

/** operand type accepted by every implemented method of `F`. */
export type CustomValue<F> = MethodParam<F, 'format', 0> & MethodParam<F, 'select', 0>;

/** options type accepted by every implemented method of `F`. */
export type CustomOptions<F> = NonNullable<MethodParam<F, 'format', 1>> &
	NonNullable<MethodParam<F, 'select', 1>>;

/**
 * discard markup and concatenate the text.
 *
 * @param parts parts returned by a markup message
 * @returns the concatenated text of all text parts
 */
export const partsToString = (parts: readonly Part[]): string => {
	let out = '';
	for (const part of parts) {
		if (part.type === 'text') {
			out += part.value;
		}
	}
	return out;
};

/**
 * render a well-nested markup part list.
 *
 * @param parts parts returned by a markup message
 * @param renderers renderer for every element name the message uses
 * @param text lift a text run into the node type; identity by default
 * @returns the rendered top-level nodes
 * @throws TypeError when a part names an element missing from `renderers`
 */
export const render = <T = string>(
	parts: readonly Part[],
	renderers: Renderers<T>,
	// the default is valid when `T` includes `string`.
	// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- string inhabits any `T` the default serves
	text: (value: string) => T = (value) => value as unknown as T,
): T[] => {
	let frame: Frame<T> = { children: [], open: undefined, parent: undefined };
	for (const part of parts) {
		switch (part.type) {
			case 'close': {
				const { children, open, parent } = frame;
				frame = parent!;
				frame.children.push(
					renderers[open!.name]({ attributes: open!.attributes, children, options: open!.options }),
				);
				break;
			}
			case 'open': {
				frame = { children: [], open: part, parent: frame };
				break;
			}
			case 'standalone': {
				frame.children.push(
					renderers[part.name]({ attributes: part.attributes, children: [], options: part.options }),
				);
				break;
			}
			case 'text': {
				frame.children.push(text(part.value));
				break;
			}
		}
	}
	return frame.children;
};
