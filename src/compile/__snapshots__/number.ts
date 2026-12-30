// @ts-nocheck

// ===== messages/price.ts =====

import _i0 from '../intl/number/en_1xkjpa5.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_price = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	return `Total: ${_i0.value.format(_v_amount)}`;
};
export { _m_price as "price" };

// ===== intl/number/en_1xkjpa5.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"en",
	{ minimumFractionDigits: 2, style: "decimal" }
));

// ===== _messages.ts =====

export { "price" } from './messages/price.ts';

// ===== messages.ts =====

export * as m from './_messages.ts';

// ===== runtime.ts =====

export type Locale = "en";
/** the fallback locale, used when no available locale matches. */
export const baseLocale: Locale = "en";
/** locales provided by compiled resources. */
export const availableLocales: readonly Locale[] = ["en"];
/** the active locale; set with `setLocale`. */
export let LOCALE: Locale = baseLocale;
/**
 * match a requested locale to an available one, dropping trailing subtags until one matches.
 * falls back to the base locale when none matches or the tag is invalid.
 *
 * @param locale requested BCP 47 locale tag
 * @returns the matching available locale, or `baseLocale`
 */
export const resolveLocale = (locale: string): Locale => {
	const exact = availableLocales.find((available) => available === locale);
	if (exact !== undefined) {
		return exact;
	}
	let tag: string;
	try {
		tag = Intl.getCanonicalLocales(locale)[0] ?? baseLocale;
	} catch {
		return baseLocale;
	}
	for (;;) {
		const match = availableLocales.find((available) => available === tag);
		if (match !== undefined) {
			return match;
		}
		const cut = tag.lastIndexOf('-');
		if (cut === -1) {
			return baseLocale;
		}
		tag = tag.slice(0, cut);
	}
};
/**
 * set the active locale, resolved with `resolveLocale`.
 *
 * @param locale requested BCP 47 locale tag
 */
export const setLocale = (locale: string): void => {
	LOCALE = resolveLocale(locale);
};
/**
 * resolve the locale a message call formats in: the per-call override, or the active locale.
 *
 * @param options per-call options
 * @returns the resolved locale
 */
export const localeOf = (options: { locale?: string } | undefined): Locale => options?.locale === undefined ? LOCALE : resolveLocale(options.locale);

// ===== index.ts =====

export * as m from './_messages.ts';
export * from './runtime.ts';
