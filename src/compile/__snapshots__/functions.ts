// @ts-nocheck

// ===== messages/ago.ts =====

import type { CustomFunction, CustomValue, FunctionContext } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';
import { relativetime as _f0_ } from '../functions.ts';

const _f0: CustomFunction<typeof _f0_> = _f0_;
const _c0: FunctionContext = { locale: "fr" };
const _c1: FunctionContext = { locale: "en" };
const _m_ago = (
	{ days: _v_days }: { days: CustomValue<typeof _f0> },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			return `Publié ${_f0.format(_v_days, { unit: "day" }, _c0)}`;
		}
	}
	return `Posted ${_f0.format(_v_days, { unit: "day" }, _c1)}`;
};
export { _m_ago as "ago" };

// ===== messages/greeting.ts =====

import type { CustomFunction, CustomValue, FunctionContext } from '@oomfware/polyglot';
import type { MessageOptions } from '../runtime.ts';
import { daypart as _f0_ } from '../functions.ts';

const _f0: CustomFunction<typeof _f0_> = _f0_;
const _c0: FunctionContext = { locale: "en" };
const _m_greeting = (
	{ hour: _v_hour }: { hour: CustomValue<typeof _f0> },
	options?: MessageOptions
): string => {
	const _s0 = ([_f0.select(_v_hour, {}, _c0)] as const).flat();
	for (const _k0 of _s0) {
		if (_k0 === "morning") {
			return "Good morning";
		}
	}
	return "Good evening";
};
export { _m_greeting as "greeting" };

// ===== messages/joined.ts =====

import type { CustomFunction, CustomOptions, CustomValue, FunctionContext } from '@oomfware/polyglot';
import type { MessageOptions } from '../runtime.ts';
import { relativetime as _f0_ } from '../functions.ts';

const _f0: CustomFunction<typeof _f0_> = _f0_;
const _c0: FunctionContext = { locale: "en" };
const _m_joined = (
	{ name: _v_name, unit: _v_unit, value: _v_value }: {
		name: string;
		unit: CustomOptions<typeof _f0>["unit"];
		value: CustomValue<typeof _f0>
	},
	options?: MessageOptions
): string => {
	return `${_v_name} joined ${_f0.format(
		_v_value,
		{ unit: _v_unit, numeric: "auto" },
		_c0
	)}, ${_f0.format(_v_value, { unit: _v_unit, numeric: "auto" }, _c0)} to be exact`;
};
export { _m_joined as "joined" };

// ===== messages/reminder.ts =====

import _i0 from '../intl/plural/fr_uwkorv.ts';
import _i1 from '../intl/plural/en_1aobjfs.ts';
import type { CustomFunction, CustomValue, FunctionContext } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';
import { relativetime as _f0_ } from '../functions.ts';

const _f0: CustomFunction<typeof _f0_> = _f0_;
const _c0: FunctionContext = { locale: "fr" };
const _c1: FunctionContext = { locale: "en" };
const _m_reminder = (
	{ days: _v_days, n: _v_n }: { days: CustomValue<typeof _f0>; n: number },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			const _p0 = _i0.value.select(Math.round(_v_n));
			if (_p0 === "one") {
				return `Un rappel ${_f0.format(_v_days, { unit: "day" }, _c0)}`;
			}
			return `Rappels ${_f0.format(_v_days, { unit: "day" }, _c0)}`;
		}
	}
	const _p0 = _i1.value.select(Math.round(_v_n));
	if (_p0 === "one") {
		return `One reminder ${_f0.format(_v_days, { unit: "day" }, _c1)}`;
	}
	return `Reminders ${_f0.format(_v_days, { unit: "day" }, _c1)}`;
};
export { _m_reminder as "reminder" };

// ===== messages/shouted.ts =====

import type { CustomFunction, CustomValue, FunctionContext } from '@oomfware/polyglot';
import type { MessageOptions } from '../runtime.ts';
import { "text:shout" as _f0_ } from '../functions.ts';

const _f0: CustomFunction<typeof _f0_> = _f0_;
const _c0: FunctionContext = { locale: "en" };
const _m_shouted = (
	{ word: _v_word }: { word: CustomValue<typeof _f0> },
	options?: MessageOptions
): string => {
	return `${_f0.format(_v_word, {}, _c0)}!`;
};
export { _m_shouted as "shouted" };

// ===== messages/spelling.ts =====

import _i0 from '../intl/plural/en_1aobjfs.ts';
import _i1 from '../intl/number/en_1aobjfs.ts';
import type { CustomFunction, CustomValue, FunctionContext } from '@oomfware/polyglot';
import type { MessageOptions } from '../runtime.ts';
import { dialect as _f0_ } from '../functions.ts';

const _f0: CustomFunction<typeof _f0_> = _f0_;
const _c0: FunctionContext = { locale: "en" };
const _m_spelling = (
	{ lang: _v_lang, n: _v_n }: { lang: CustomValue<typeof _f0>; n: number },
	options?: MessageOptions
): string => {
	const _s0 = ([_f0.select(_v_lang, {}, _c0)] as const).flat();
	const _p1 = _i0.value.select(Math.round(_v_n));
	for (const _k0 of _s0) {
		if (_k0 === "en-GB") {
			if (_p1 === "one") {
				return `one colour in ${_f0.format(_v_lang, {}, _c0)}`;
			}
		}
		if (_k0 === "en") {
			return `${_i1.value.format(Math.round(_v_n))} colors`;
		}
	}
	return `${_i1.value.format(Math.round(_v_n))} things`;
};
export { _m_spelling as "spelling" };

// ===== intl/plural/fr_uwkorv.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.PluralRules(
	"fr",
	{} as Intl.PluralRulesOptions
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

export { "ago" } from './messages/ago.ts';
export { "greeting" } from './messages/greeting.ts';
export { "joined" } from './messages/joined.ts';
export { "reminder" } from './messages/reminder.ts';
export { "shouted" } from './messages/shouted.ts';
export { "spelling" } from './messages/spelling.ts';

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
