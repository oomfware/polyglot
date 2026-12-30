// @ts-nocheck

// ===== messages/ago.ts =====

import type { CustomValue, FunctionContext, MessageOptions } from '@oomfware/polyglot';
import { localeOf } from '../runtime.ts';
import { relativetime as _f0 } from '../functions.ts';

const _c0: FunctionContext = { locale: "fr" };
const _c1: FunctionContext = { locale: "en" };
const _m_ago = (
	{ days: _v_days }: { days: CustomValue<typeof _f0> },
	options?: MessageOptions
): string => {
	switch (localeOf(options)) {
		case "fr": {
			return `Publié ${_f0.format(_v_days, { unit: "day" }, _c0)}`;
		}
	}
	return `Posted ${_f0.format(_v_days, { unit: "day" }, _c1)}`;
};
export { _m_ago as "ago" };

// ===== messages/joined.ts =====

import type { CustomOptions, CustomValue, FunctionContext, MessageOptions } from '@oomfware/polyglot';
import { relativetime as _f0 } from '../functions.ts';

const _c0: FunctionContext = { locale: "en" };
const _m_joined = (
	{ name: _v_name, unit: _v_unit, value: _v_value }: {
		name: string | number;
		unit: CustomOptions<typeof _f0>["unit"];
		value: CustomValue<typeof _f0>
	},
	options?: MessageOptions
): string => {
	const _l_relative = _f0.format(
		_v_value,
		{ unit: _v_unit, numeric: "auto" },
		_c0
	);
	return `${_v_name} joined ${_l_relative}, ${_l_relative} to be exact`;
};
export { _m_joined as "joined" };

// ===== messages/shouted.ts =====

import type { CustomValue, FunctionContext, MessageOptions } from '@oomfware/polyglot';
import { "text:shout" as _f0 } from '../functions.ts';

const _c0: FunctionContext = { locale: "en" };
const _m_shouted = (
	{ word: _v_word }: { word: CustomValue<typeof _f0> },
	options?: MessageOptions
): string => {
	return `${_f0.format(_v_word, {}, _c0)}!`;
};
export { _m_shouted as "shouted" };

// ===== messages/spelling.ts =====

import _i0 from '../intl/plural/en_17x3ue6.ts';
import _i1 from '../intl/number/en_1ur2qpd.ts';
import type { CustomValue, FunctionContext, MessageOptions } from '@oomfware/polyglot';
import { dialect as _f0 } from '../functions.ts';

const _c0: FunctionContext = { locale: "en" };
const _m_spelling = (
	{ lang: _v_lang, n: _v_n }: { lang: CustomValue<typeof _f0>; n: number },
	options?: MessageOptions
): string => {
	const _s0 = _f0.select(_v_lang, {}, ["en-GB", "en"], _c0);
	for (const _k0 of _s0) {
		switch (_k0) {
			case "en-GB": {
				switch (_i0.value.select(_v_n)) {
					case "one": {
						return `one colour in ${_f0.format(_v_lang, {}, _c0)}`;
					}
				}
				break;
			}
			case "en": {
				return `${_i1.value.format(_v_n)} colors`;
			}
		}
	}
	return `${_i1.value.format(_v_n)} things`;
};
export { _m_spelling as "spelling" };

// ===== intl/plural/en_17x3ue6.ts =====

import { lazy, pluralRules } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => pluralRules(
	"en",
	{ maximumFractionDigits: 0, roundingMode: "halfCeil", type: "cardinal" }
));

// ===== intl/number/en_1ur2qpd.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"en",
	{ maximumFractionDigits: 0, roundingMode: "halfCeil", style: "decimal" }
));

// ===== _messages.ts =====

export { "ago" } from './messages/ago.ts';
export { "joined" } from './messages/joined.ts';
export { "shouted" } from './messages/shouted.ts';
export { "spelling" } from './messages/spelling.ts';

// ===== messages.ts =====

export * as m from './_messages.ts';

// ===== runtime.ts =====

export type Locale = "en" | "fr";
/** the fallback locale, used when no available locale matches. */
export const baseLocale: Locale = "en";
/** locales provided by compiled resources. */
export const availableLocales: readonly Locale[] = ["en", "fr"];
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
