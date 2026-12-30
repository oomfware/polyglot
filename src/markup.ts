const EMPTY: Record<string, unknown> = {};

/** an unnamed span closer paired with its opener by nesting. */
export interface Close {
	type: 'close';
}

/** the start of a markup span. */
export interface Open {
	attributes: Record<string, unknown>;
	name: string;
	options: Record<string, unknown>;
	type: 'open';
}

/** a standalone `{#name/}` element. */
export interface Standalone {
	attributes: Record<string, unknown>;
	name: string;
	options: Record<string, unknown>;
	type: 'standalone';
}

/** literal or interpolated text. */
export interface Text {
	type: 'text';
	value: string;
}

/** a markup message part. */
export type Part = Close | Open | Standalone | Text;

/** renderers keyed by markup element name. */
export interface Renderers<T> {
	// infer `T` from return types, not `children`.
	[name: string]: (span: {
		attributes: Record<string, unknown>;
		children: NoInfer<T>[];
		options: Record<string, unknown>;
	}) => T;
}

/**
 * create a text part.
 *
 * @param value the text value
 * @returns the part
 */
export const text = (value: string): Text => ({ type: 'text', value });

/**
 * create a span opener.
 *
 * @param name the element name
 * @param options the element options
 * @param attributes the element attributes
 * @returns the part
 */
export const open = (
	name: string,
	options: Record<string, unknown> = EMPTY,
	attributes: Record<string, unknown> = EMPTY,
): Open => ({ attributes, name, options, type: 'open' });

/**
 * create a span closer.
 *
 * @returns the part
 */
export const close = (): Close => ({ type: 'close' });

/**
 * create a standalone markup element.
 *
 * @param name the element name
 * @param options the element options
 * @param attributes the element attributes
 * @returns the part
 */
export const standalone = (
	name: string,
	options: Record<string, unknown> = EMPTY,
	attributes: Record<string, unknown> = EMPTY,
): Standalone => ({ attributes, name, options, type: 'standalone' });
