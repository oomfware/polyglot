// @ts-nocheck

// ===== messages/balance.ts =====

import _i0 from '../intl/number/en_1icb3w0.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_balance = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	return `Balance: ${_i0.value.format(_v_amount)} (pending ${_i0.value.format(_v_amount)})`;
};
export { _m_balance as "balance" };

// ===== messages/basket.ts =====

import _i0 from '../intl/plural/en_1aobjfs.ts';
import _i1 from '../intl/number/en_1aobjfs.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_basket = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	const _p0 = _i0.value.select(Math.round(_v_count));
	if (_p0 === "one") {
		return `${_i1.value.format(Math.round(_v_count))} item, ${_i1.value.format(Math.round(_v_count))} remaining`;
	}
	return `${_i1.value.format(Math.round(_v_count))} items, ${_i1.value.format(Math.round(_v_count))} remaining`;
};
export { _m_basket as "basket" };

// ===== messages/greeting.ts =====

import type { MessageOptions } from '../runtime.ts';

const _m_greeting = (
	{ name: _v_name }: { name: string },
	options?: MessageOptions
): string => {
	return `Hi ${_v_name}, welcome back ${_v_name}!`;
};
export { _m_greeting as "greeting" };

// ===== messages/likes.ts =====

import _i0 from '../intl/plural/en_1aobjfs.ts';
import _i1 from '../intl/number/en_1aobjfs.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_likes = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	const _p0 = _i0.value.select(_v_count);
	if (_p0 === "one") {
		return `${_i1.value.format(Math.round(_v_count))} like`;
	}
	return `${_i1.value.format(Math.round(_v_count))} likes`;
};
export { _m_likes as "likes" };

// ===== messages/pending.ts =====

import _i0 from '../intl/number/en_1icb3w0.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_pending = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	return `Pending: ${_i0.value.format(_v_amount)}`;
};
export { _m_pending as "pending" };

// ===== messages/requests.ts =====

import _i0 from '../intl/plural/en_1aobjfs.ts';
import _i1 from '../intl/number/en_1aobjfs.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_requests = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	const _s0 = _v_count;
	const _p1 = _i0.value.select(_v_count);
	if (_s0 === 0) {
		return "No requests";
	}
	if (_p1 === "one") {
		return `${_i1.value.format(_v_count)} request`;
	}
	return `${_i1.value.format(_v_count)} requests`;
};
export { _m_requests as "requests" };

// ===== messages/rounded.ts =====

import _i0 from '../intl/number/en_1icb3w0.ts';
import _i1 from '../intl/number/en_1aobjfs.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_rounded = (
	{ value: _v_value }: { value: number },
	options?: MessageOptions
): string => {
	return `${_i0.value.format(_v_value)} is about ${_i1.value.format(Math.round(_v_value))}`;
};
export { _m_rounded as "rounded" };

// ===== messages/welcome.ts =====

import type { MessageOptions } from '../runtime.ts';

const _m_welcome = (
	{ name: _v_name }: { name: string },
	options?: MessageOptions
): string => {
	return `Hi ${_v_name}, welcome back ${_v_name}!`;
};
export { _m_welcome as "welcome" };

// ===== intl/number/en_1icb3w0.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat(
	"en",
	{ minimumFractionDigits: 2 }
));

// ===== intl/plural/en_1aobjfs.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.PluralRules(
	"en",
	{} as Intl.PluralRulesOptions
));

// ===== intl/number/en_1aobjfs.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat("en", {}));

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

export { "balance" } from './messages/balance.ts';
export { "basket" } from './messages/basket.ts';
export { "greeting" } from './messages/greeting.ts';
export { "likes" } from './messages/likes.ts';
export { "pending" } from './messages/pending.ts';
export { "requests" } from './messages/requests.ts';
export { "rounded" } from './messages/rounded.ts';
export { "welcome" } from './messages/welcome.ts';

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
