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

/**
 * a custom MF2 function, exported by name from the functions module. implement `format` to use it in a
 * placeholder and `select` to use it as a selector.
 *
 * re-annotation with the same function merges options; new options override inherited ones. re-annotation
 * with a different function is a compile error.
 */
export interface CustomFunction<V = unknown, O extends object = object> {
	/**
	 * format a value.
	 *
	 * @param value the operand, or `undefined` when the expression has none
	 * @param options expression options except reserved `u:` options; literals are strings
	 * @param context the call context
	 * @returns the formatted string
	 */
	format?(value: V, options: O, context: FunctionContext): string;
	/**
	 * rank variant keys against a value.
	 *
	 * @param value the operand, or `undefined` when the expression has none
	 * @param options expression options except reserved `u:` options; literals are strings
	 * @param keys the non-catch-all keys at this selector's position
	 * @param context the call context
	 * @returns unique matching entries from `keys`, most preferred first; empty if none match
	 */
	select?(value: V, options: O, keys: readonly string[], context: FunctionContext): readonly string[];
}

type CustomMethods<V, O extends object, K extends keyof CustomFunction> = {
	[P in K]: Required<CustomFunction<V, O>>[P];
};

/**
 * declare a custom function with full method signatures, even when its implementation omits unused trailing
 * parameters.
 *
 * @param fn the function's implementation
 * @returns `fn` unchanged
 */
export const defineFunction = <V, O extends object, K extends keyof CustomFunction>(
	fn: CustomMethods<V, O, K>,
): CustomMethods<V, O, K> => fn;

type MethodParam<F, K extends keyof CustomFunction, I extends number> =
	F extends Record<K, (...args: infer A) => unknown> ? A[I] : unknown;

/** operand type accepted by all implemented custom-function methods. */
export type CustomValue<F> = MethodParam<F, 'format', 0> & MethodParam<F, 'select', 0>;

/** options type accepted by all implemented custom-function methods. */
export type CustomOptions<F> = NonNullable<MethodParam<F, 'format', 1>> &
	NonNullable<MethodParam<F, 'select', 1>>;

/** per-call options accepted by every generated message function. */
export interface MessageOptions {
	/** format for this locale instead of the active one set by `setLocale`. */
	locale?: string;
}

/**
 * discard markup and concatenate its text.
 *
 * @param parts the parts a markup message returned
 * @returns the concatenated text of every text part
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
 * @param parts the parts a markup message returned
 * @param renderers a renderer keyed by every element name the message uses
 * @param text lift a text run into the node type; identity by default
 * @returns the rendered top-level nodes
 * @throws TypeError when a part names an element absent from `renderers`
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
