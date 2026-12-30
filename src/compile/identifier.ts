/**
 * join identifier segments into a dotted key.
 *
 * @param path identifier segments
 * @returns the dotted key
 */
export const dottedKey = (path: string[]): string => path.join('.');

// Windows reserves device names regardless of extension.
const WINDOWS_DEVICE = /^(?:aux|con|nul|prn|com[0-9]|lpt[0-9])$/i;

// escaping `~` keeps `~hex~` escapes distinct from literal names and reserves a trailing `~`
// for device names.
const fileSegment = (segment: string): string => {
	const encoded = segment.replace(
		/[^\p{L}\p{M}\p{N}_-]/gu,
		(char) => `~${char.codePointAt(0)!.toString(16)}~`,
	);
	return WINDOWS_DEVICE.test(encoded) ? `${encoded}~` : encoded;
};

/**
 * path of a message module relative to the output root.
 *
 * @param path identifier segments
 * @returns POSIX module path
 */
export const messagePath = (path: string[]): string => `messages/${path.map(fileSegment).join('/')}.ts`;

/**
 * module specifier for a message module.
 *
 * @param path identifier segments
 * @returns relative import specifier
 */
export const messageSpecifier = (path: string[]): string => `./${messagePath(path)}`;

/**
 * `../` prefix reaching the output root from a message module.
 *
 * @param path identifier segments
 * @returns the prefix
 */
export const rootPrefix = (path: string[]): string => '../'.repeat(path.length);

/**
 * unique local variable name for a message.
 *
 * @param path identifier segments
 * @returns a JavaScript identifier
 */
export const localName = (path: string[]): string =>
	`_m_${path.join('_').replace(/[^\p{ID_Continue}]/gu, '_')}`;

// MF2 names cannot contain `$`, so `$hex$` escapes cannot collide with literal names.
/**
 * escape an MF2 name into a JavaScript binding name.
 *
 * @param prefix prefix for the binding
 * @param name MF2 name
 * @returns a JavaScript identifier
 */
export const bindingName = (prefix: string, name: string): string =>
	prefix + name.replace(/[^\p{ID_Continue}]/gu, (char) => `$${char.codePointAt(0)!.toString(16)}$`);

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/**
 * emit an object key or import name.
 *
 * @param name property or export name
 * @returns a bare identifier or quoted string
 */
export const propertyKey = (name: string): string => (IDENTIFIER.test(name) ? name : JSON.stringify(name));

/**
 * emit a single-quoted JavaScript string literal.
 *
 * @param value string to quote
 * @returns the escaped literal
 */
export const quote = (value: string): string =>
	`'${JSON.stringify(value).slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'")}'`;
