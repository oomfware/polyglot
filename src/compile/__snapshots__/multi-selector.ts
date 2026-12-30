// @ts-nocheck

// ===== messages/cell.ts =====

import _i0 from '../intl/number/en_1aobjfs.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_cell = (
	{ column: _v_column, row: _v_row }: { column: number; row: number },
	options?: MessageOptions
): string => {
	const _s0 = Math.round(_v_row);
	const _s1 = Math.round(_v_column);
	if (_s0 === 1 && _s1 === 1) {
		return "the origin";
	}
	return `row ${_i0.value.format(Math.round(_v_row))}, column ${_i0.value.format(Math.round(_v_column))}`;
};
export { _m_cell as "cell" };

// ===== messages/tasks.ts =====

import _i0 from '../intl/plural/en_1aobjfs.ts';
import _i1 from '../intl/number/en_1aobjfs.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_tasks = (
	{ count: _v_count, role: _v_role }: {
		count: number;
		role: "admin" | (string & {})
	},
	options?: MessageOptions
): string => {
	const _s0 = String(_v_role).normalize();
	const _p1 = _i0.value.select(Math.round(_v_count));
	if (_s0 === "admin" && _p1 === "one") {
		return `You have ${_i1.value.format(Math.round(_v_count))} admin task.`;
	}
	if (_s0 === "admin") {
		return `You have ${_i1.value.format(Math.round(_v_count))} admin tasks.`;
	}
	if (_p1 === "one") {
		return `You have ${_i1.value.format(Math.round(_v_count))} task.`;
	}
	return `You have ${_i1.value.format(Math.round(_v_count))} tasks.`;
};
export { _m_tasks as "tasks" };

// ===== intl/number/en_1aobjfs.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat("en", {}));

// ===== intl/plural/en_1aobjfs.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.PluralRules(
	"en",
	{} as Intl.PluralRulesOptions
));

// ===== intl/cache.ts =====

/**
 * defer creating a value until it is first read.
 *
 * @param create creates the value
 * @returns holder whose `value` calls `create` once
 */
export const lazy = <T>(create: () => T): { readonly value: T } => (
	{
		get value(): T {
			// make later reads plain property accesses.
			const value = create();
			Object.defineProperty(this, 'value', { value });
			return value;
		},
	}
);
/**
 * cache the values a function most recently created.
 *
 * @param create creates a value from string arguments
 * @returns function that calls `create` for each distinct list of arguments not among the last 64 created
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

// ===== _messages.ts =====

export { "cell" } from './messages/cell.ts';
export { "tasks" } from './messages/tasks.ts';

// ===== messages.ts =====

export * as m from './_messages.ts';

// ===== runtime.ts =====

/** a locale provided by the compiled resources. */
export type Locale = "en";

/** per-call options accepted by every message function. */
export interface MessageOptions {
	/** locale for this call instead of the active one. */
	locale?: Locale;
}
/** the locale whose messages the others fall back to. */
export const baseLocale: Locale = "en";
/** locales provided by the compiled resources. */
export const availableLocales: readonly Locale[] = ["en"];
let lookup = (): Locale => baseLocale;
/**
 * get the active locale.
 *
 * @returns the locale messages format in; `baseLocale` until `setLocale` is called
 */
export const getLocale = (): Locale => lookup();
/**
 * set the active locale.
 *
 * @param locale the locale, or a function called for the locale of every message, e.g. to read it from an
 *   `AsyncLocalStorage` when requests are handled concurrently
 */
export const setLocale = (locale: Locale | (() => Locale)): void => {
	lookup = typeof locale === 'function' ? locale : () => locale;
};
/**
 * find the first requested locale that is available, dropping trailing subtags of each until one matches.
 *
 * @param requested BCP 47 tags in order of preference, e.g. `navigator.languages`; invalid tags are skipped
 * @returns the matching available locale, or `undefined` when there is none
 */
export const matchLocale = (requested: readonly string[]): Locale | undefined => {
	for (const request of requested) {
		let tag: string | undefined;
		try {
			tag = Intl.getCanonicalLocales(request)[0];
		} catch {
			continue;
		} while (tag) {
			const match = availableLocales.find((available) => available === tag);
			if (match !== undefined) {
				return match;
			}
			tag = tag.slice(0, Math.max(tag.lastIndexOf('-'), 0));
		}
	}
	return undefined;
};

// ===== index.ts =====

export * as m from './_messages.ts';
export * from './runtime.ts';
