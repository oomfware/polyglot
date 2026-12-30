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

export const messagePath = (path: string[]): string => `messages/${path.map(fileSegment).join('/')}.ts`;

export const messageSpecifier = (path: string[]): string => `./${messagePath(path)}`;

export const rootPrefix = (path: string[]): string => '../'.repeat(path.length);

export const localName = (path: string[]): string =>
	`_m_${path.join('_').replace(/[^\p{ID_Continue}]/gu, '_')}`;

// MF2 names cannot contain `$`, so `$hex$` escapes cannot collide with literal names.
export const bindingName = (prefix: string, name: string): string =>
	prefix + name.replace(/[^\p{ID_Continue}]/gu, (char) => `$${char.codePointAt(0)!.toString(16)}$`);

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/**
 * emit an object key or import name.
 *
 * @param name the property or export name
 * @returns a bare identifier or quoted string
 */
export const propertyKey = (name: string): string => (IDENTIFIER.test(name) ? name : JSON.stringify(name));

/**
 * emit a single-quoted JavaScript string literal.
 *
 * @param value the string
 * @returns the escaped literal
 */
export const quote = (value: string): string =>
	`'${JSON.stringify(value).slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'")}'`;
