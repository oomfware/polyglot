// @ts-nocheck

// ===== messages/role.ts =====

import type { MessageOptions } from '../runtime.ts';

const _m_role = (
	{ kind: _v_kind }: { kind: "admin" | "guest" | (string & {}) },
	options?: MessageOptions
): string => {
	const _s0 = String(_v_kind).normalize();
	if (_s0 === "admin") {
		return "Administrator";
	}
	if (_s0 === "guest") {
		return "Guest";
	}
	return "Member";
};
export { _m_role as "role" };

// ===== _messages.ts =====

export { "role" } from './messages/role.ts';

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
