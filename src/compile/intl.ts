import type { ResolvedOptions } from './functions.ts';
import { propertyKey } from './identifier.ts';

export type IntlKind = 'datetime' | 'number' | 'plural';

export interface IntlInstance {
	kind: IntlKind;
	locale: string;
	options: ResolvedOptions;
	path: string;
}

const sortKeys = (_key: string, value: unknown) => {
	if (value === null || typeof value !== 'object' || Array.isArray(value)) {
		return value;
	}

	return Object.fromEntries(
		// oxlint-disable-next-line unicorn/no-array-sort
		Object.entries(value).sort(([a], [b]) => {
			if (a < b) {
				return -1;
			}
			if (a > b) {
				return 1;
			}

			return 0;
		}),
	);
};

// use one stable representation for deduplication and filenames.
const canonicalJson = (options: ResolvedOptions): string => {
	return JSON.stringify(options, sortKeys);
};

const hash = (text: string): string => {
	let h = 9;

	for (let i = 0, il = text.length; i < il; i++) {
		const ch = text.charCodeAt(i);
		h = Math.imul(h ^ ch, 9 ** 9);
	}

	return ((h ^ (h >>> 9)) >>> 0).toString(36);
};

export class IntlRegistry {
	readonly #instances = new Map<string, IntlInstance>();
	readonly #paths = new Set<string>();

	intern(kind: IntlKind, locale: string, options: ResolvedOptions): IntlInstance {
		const serialized = canonicalJson(options);
		const key = `${kind}|${locale}|${serialized}`;
		const existing = this.#instances.get(key);
		if (existing !== undefined) {
			return existing;
		}
		// locales are canonical BCP 47 tags, so they are safe in filenames.
		const stem = `intl/${kind}/${locale}_${hash(`${locale}|${serialized}`)}`;
		// distinct instances can share a hash.
		let path = `${stem}.ts`;
		for (let n = 2; this.#paths.has(path); n++) {
			path = `${stem}_${n}.ts`;
		}
		this.#paths.add(path);
		const instance: IntlInstance = { kind, locale, options, path };
		this.#instances.set(key, instance);
		return instance;
	}

	list(): IntlInstance[] {
		return [...this.#instances.values()];
	}
}

const CONSTRUCTOR: Record<IntlKind, string> = {
	datetime: 'dateTimeFormat',
	number: 'numberFormat',
	plural: 'pluralRules',
};

export const optionsLiteral = (options: ResolvedOptions): string => {
	const keys = Object.keys(options).toSorted();
	if (keys.length === 0) {
		return '{}';
	}
	const entries = keys.map((key) => {
		const name = propertyKey(key);
		const value = options[key];
		return `${name}: ${typeof value === 'string' ? JSON.stringify(value) : String(value)}`;
	});
	return `{ ${entries.join(', ')} }`;
};

export const intlModule = (instance: IntlInstance): string => {
	const ctor = CONSTRUCTOR[instance.kind];
	return `import { lazy, ${ctor} } from '@oomfware/polyglot/runtime';

export default lazy(() => ${ctor}(${JSON.stringify(instance.locale)}, ${optionsLiteral(instance.options)}));
`;
};
