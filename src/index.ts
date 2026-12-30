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

// infer `T` from return types, not `children`.
/**
 * renders a markup element.
 *
 * @param children rendered content; empty for a standalone element
 * @param options the element's options, with literal values as strings
 * @returns the rendered element
 */
export type MarkupTag<T, O extends object> = (children: (string | NoInfer<T>)[], options: O) => T;
