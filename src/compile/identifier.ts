export const dottedKey = (path: string[]): string => path.join('.');

export const messagePath = (path: string[]): string => `messages/${path.join('/')}.ts`;

export const messageSpecifier = (path: string[]): string => `./${path.join('/')}.ts`;

const depth = (path: string[]): number => path.length;

export const rootPrefix = (path: string[]): string => '../'.repeat(depth(path));

export const localName = (path: string[]): string => {
	const joined = path.join('_').replace(/[^\p{ID_Continue}]/gu, '_');
	return /^[\p{ID_Start}_]/u.test(joined) ? joined : `_${joined}`;
};

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/**
 * emit an object key or import name.
 * @param name the property or export name
 * @returns a bare identifier or quoted string
 */
export const propertyKey = (name: string): string => (IDENTIFIER.test(name) ? name : JSON.stringify(name));
