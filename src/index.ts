/** the call context passed to custom functions. */
export interface FunctionContext {
	/** the message branch's locale. */
	locale: string;
}

// parameters an implementation leaves out infer as `unknown`.
type Parameter<F, K extends 'format' | 'select', P extends 'options' | 'value'> =
	F extends Record<K, (value: infer V, options: infer O, context: FunctionContext) => unknown>
		? { options: O; value: V }[P]
		: unknown;

/** operand type accepted by every implemented method of `F`. */
export type CustomValue<F> = Parameter<F, 'format', 'value'> & Parameter<F, 'select', 'value'>;

/** options type accepted by every implemented method of `F`. */
export type CustomOptions<F> = NonNullable<
	Parameter<F, 'format', 'options'> & Parameter<F, 'select', 'options'>
>;

/** an implementation as generated modules call it, with the parameters it leaves out restored. */
export type CustomFunction<F> = {
	[K in keyof F]: F[K] extends (...args: never) => infer R
		? (value: CustomValue<F>, options: CustomOptions<F>, context: FunctionContext) => R
		: F[K];
};

// infer `T` from return types, not `children`.
/**
 * renders a markup element.
 *
 * @param children rendered content; empty for a standalone element
 * @param options the element's options, with literal values as strings
 * @returns the rendered element
 */
export type MarkupTag<T, O extends object> = (children: (string | NoInfer<T>)[], options: O) => T;
