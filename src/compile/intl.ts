import type { Spanned } from '../message/parse.ts';

import { type ResolvedOptions, UnsupportedError } from './functions.ts';
import { propertyKey } from './identifier.ts';

/** kind of shared Intl instance. */
export type IntlKind = 'datetime' | 'number' | 'plural';

/** a deduplicated Intl formatter module. */
export interface IntlInstance {
	kind: IntlKind;
	locale: string;
	options: ResolvedOptions;
	/** POSIX path of the generated module. */
	path: string;
}

const CONSTRUCTOR = {
	datetime: 'DateTimeFormat',
	number: 'NumberFormat',
	plural: 'PluralRules',
} as const;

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

/** deduplicates Intl formatter instances across compiled messages. */
export class IntlRegistry {
	readonly #instances = new Map<string, IntlInstance>();
	readonly #paths = new Set<string>();

	/**
	 * return the existing instance for these parameters, or register a new one.
	 *
	 * @param kind formatter kind
	 * @param locale BCP 47 locale tag
	 * @param options resolved formatter options
	 * @param node node to highlight when the options are invalid
	 * @returns the instance
	 * @throws UnsupportedError when `Intl` rejects the options
	 */
	intern(kind: IntlKind, locale: string, options: ResolvedOptions, node: Spanned | undefined): IntlInstance {
		const serialized = canonicalJson(options);
		const key = `${kind}|${locale}|${serialized}`;
		const existing = this.#instances.get(key);
		if (existing !== undefined) {
			return existing;
		}
		try {
			Reflect.construct(Intl[CONSTRUCTOR[kind]], [locale, options]);
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			throw new UnsupportedError(`invalid formatter options: ${reason}`, node);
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

	/**
	 * list all registered instances in registration order.
	 *
	 * @returns registered instances
	 */
	list(): IntlInstance[] {
		return [...this.#instances.values()];
	}
}

/**
 * emit an options object literal.
 *
 * @param options resolved options
 * @returns a JavaScript object literal
 */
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

/** module exporting the helper that formatter modules share. */
export const LAZY_MODULE = {
	content: `/**
 * defer creating a value until it is first read.
 *
 * @param create creates the value
 * @returns holder whose \`value\` calls \`create\` once
 */
export const lazy = <T>(create: () => T): { readonly value: T } => ({
	get value(): T {
		// make later reads plain property accesses.
		const value = create();
		Object.defineProperty(this, 'value', { value });
		return value;
	},
});
`,
	path: 'intl/lazy.ts',
};

/**
 * emit a module that lazily constructs an Intl formatter.
 *
 * @param instance instance to emit
 * @returns module source
 */
export const intlModule = ({ kind, locale, options }: IntlInstance): string => {
	const literal = optionsLiteral(options);
	// TypeScript's lib omits the ES2023 rounding options of plural rules.
	const typed = kind === 'plural' ? `${literal} as Intl.PluralRulesOptions` : literal;
	const create = `new Intl.${CONSTRUCTOR[kind]}(${JSON.stringify(locale)}, ${typed})`;
	// bundlers keep modules whose top-level calls may have side effects.
	return `import { lazy } from '../lazy.ts';

export default /* @__PURE__ */ lazy(() => ${create});
`;
};
