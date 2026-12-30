// @ts-nocheck

// ===== messages/account/role.ts =====

import { getLocale, type MessageOptions } from '../../runtime.ts';

const _m_account_role = (
	{ kind: _v_kind }: { kind: "admin" | (string & {}) },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			const _s0 = String(_v_kind).normalize();
			if (_s0 === "admin") {
				return "Administrateur";
			}
			if (_s0 === "invité") {
				return "Invité";
			}
			return "Membre";
		}
	}
	const _s0 = String(_v_kind).normalize();
	if (_s0 === "admin") {
		return "Administrator";
	}
	return "Member";
};
export { _m_account_role as "account.role" };

// ===== messages/greeting.ts =====

import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_greeting = (options?: MessageOptions): string => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			return "Bonjour !";
		}
	}
	return "Hello!";
};
export { _m_greeting as "greeting" };

// ===== messages/price.ts =====

import _i0 from '../intl/number/fr_vedfxa.ts';
import _i1 from '../intl/number/en_1icb3w0.ts';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_price = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			return `Total : ${_i0.value.format(_v_amount)}`;
		}
	}
	return `Total: ${_i1.value.format(_v_amount)}`;
};
export { _m_price as "price" };

// ===== messages/unread.ts =====

import _i0 from '../intl/plural/fr_uwkorv.ts';
import _i1 from '../intl/number/fr_uwkorv.ts';
import _i2 from '../intl/plural/en_1aobjfs.ts';
import _i3 from '../intl/number/en_1aobjfs.ts';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_unread = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			const _p0 = _i0.value.select(Math.round(_v_count));
			if (_p0 === "one") {
				return `Vous avez ${_i1.value.format(Math.round(_v_count))} nouveau message.`;
			}
			return `Vous avez ${_i1.value.format(Math.round(_v_count))} nouveaux messages.`;
		}
	}
	const _s0 = Math.round(_v_count);
	const _p0 = _i2.value.select(_s0);
	if (_s0 === 0) {
		return "No new messages.";
	}
	if (_p0 === "one") {
		return `You have ${_i3.value.format(Math.round(_v_count))} new message.`;
	}
	return `You have ${_i3.value.format(Math.round(_v_count))} new messages.`;
};
export { _m_unread as "unread" };

// ===== messages/welcome.ts =====

import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_welcome = (
	{ name: _v_name }: { name: string },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			return `Bienvenue, ${_v_name} !`;
		}
	}
	return `Welcome, ${_v_name}!`;
};
export { _m_welcome as "welcome" };

// ===== intl/number/fr_vedfxa.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat(
	"fr",
	{ minimumFractionDigits: 2 }
));

// ===== intl/number/en_1icb3w0.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat(
	"en",
	{ minimumFractionDigits: 2 }
));

// ===== intl/plural/fr_uwkorv.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.PluralRules(
	"fr",
	{} as Intl.PluralRulesOptions
));

// ===== intl/number/fr_uwkorv.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat("fr", {}));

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

export { "account.role" } from './messages/account/role.ts';
export { "greeting" } from './messages/greeting.ts';
export { "price" } from './messages/price.ts';
export { "unread" } from './messages/unread.ts';
export { "welcome" } from './messages/welcome.ts';

// ===== messages.ts =====

export * as m from './_messages.ts';

// ===== runtime.ts =====

/** a locale provided by the compiled resources. */
export type Locale = "en" | "fr";

/** per-call options accepted by every message function. */
export interface MessageOptions {
	/** locale for this call instead of the active one. */
	locale?: Locale;
}
/** the locale whose messages the others fall back to. */
export const baseLocale: Locale = "en";
/** locales provided by the compiled resources. */
export const availableLocales: readonly Locale[] = ["en", "fr"];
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
