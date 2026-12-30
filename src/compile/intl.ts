import type { Spanned } from '../message/parse.ts';

import { checkFormatter, type ResolvedOptions } from './functions.ts';
import { propertyKey } from './identifier.ts';

/** kind of shared Intl instance. */
export type IntlKind = 'datetime' | 'number' | 'plural';

/** a deduplicated Intl formatter module. */
export interface IntlInstance {
	kind: IntlKind;
	locale: string;
	/** options, with variables replaced by the parameter that supplies them. */
	options: ResolvedOptions;
	/** options supplied by the caller, in parameter order. */
	params: string[];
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
		const params = Object.keys(options)
			.filter((name) => typeof options[name] === 'object')
			.toSorted();
		// callers pass variables as arguments, so their names don't distinguish instances.
		const parameterized: ResolvedOptions = { ...options };
		for (const name of params) {
			parameterized[name] = { type: 'variable', name };
		}
		const serialized = canonicalJson(parameterized);
		const key = `${kind}|${locale}|${serialized}`;
		const existing = this.#instances.get(key);
		if (existing !== undefined) {
			return existing;
		}
		checkFormatter(CONSTRUCTOR[kind], options, node);
		// locales are canonical BCP 47 tags, so they are safe in filenames.
		const stem = `intl/${kind}/${locale}_${hash(`${locale}|${serialized}`)}`;
		// distinct instances can share a hash.
		let path = `${stem}.ts`;
		for (let n = 2; this.#paths.has(path); n++) {
			path = `${stem}_${n}.ts`;
		}
		this.#paths.add(path);
		const instance: IntlInstance = { kind, locale, options: parameterized, params, path };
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
		if (typeof value === 'object') {
			return name;
		}
		return `${name}: ${typeof value === 'string' ? JSON.stringify(value) : String(value)}`;
	});
	return `{ ${entries.join(', ')} }`;
};

/** module exporting the helpers that formatter modules share. */
export const CACHE_MODULE = {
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

/**
 * cache the values a function most recently created.
 *
 * @param create creates a value from string arguments
 * @returns function that calls \`create\` for each distinct list of arguments not among the last 64 created
 */
export const memo = <A extends string[], T>(create: (...args: A) => T): ((...args: A) => T) => {
	const cache = new Map<string, T>();
	return (...args) => {
		const key = args.join('|');
		let value = cache.get(key);
		if (value === undefined) {
			value = create(...args);
			// Intl accepts made-up currencies and calendars, so untrusted arguments could grow this forever.
			if (cache.size === 64) {
				cache.delete(cache.keys().next().value!);
			}
			cache.set(key, value);
		}
		return value;
	};
};
`,
	path: 'intl/cache.ts',
};

/**
 * emit a module that creates an Intl formatter on first use.
 *
 * @param instance instance to emit
 * @returns module source; its default export is a holder of the formatter, or a function that takes the
 *   values of `params` and returns the formatter for them
 */
export const intlModule = ({ kind, locale, options, params }: IntlInstance): string => {
	const literal = optionsLiteral(options);
	// TypeScript's lib omits the ES2023 rounding options of plural rules.
	const typed = kind === 'plural' ? `${literal} as Intl.PluralRulesOptions` : literal;
	const create = `new Intl.${CONSTRUCTOR[kind]}(${JSON.stringify(locale)}, ${typed})`;
	const helper = params.length === 0 ? 'lazy' : 'memo';
	const signature = params.map((name) => `${name}: string`).join(', ');
	// bundlers keep modules whose top-level calls may have side effects.
	return `import { ${helper} } from '../cache.ts';

export default /* @__PURE__ */ ${helper}((${signature}) => ${create});
`;
};
