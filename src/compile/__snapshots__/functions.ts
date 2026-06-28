// @ts-nocheck

// ===== messages/ago.ts =====

import type { CustomValue, MessageOptions } from '@oomfware/polyglot';
import { LOCALE } from '../runtime.ts';
import { relativetime as _f0 } from '../functions.ts';

const ago = (
	{ days: _v_days }: { days: CustomValue<typeof _f0> },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? LOCALE) {
		case "fr": {
			return `Publié ${_f0.format(_v_days, { unit: "day" }, "fr")}`;
		}
	}
	return `Posted ${_f0.format(_v_days, { unit: "day" }, "en")}`;
};
export { ago as "ago" };

// ===== messages/joined.ts =====

import type { CustomOptions, CustomValue, MessageOptions } from '@oomfware/polyglot';
import { relativetime as _f0 } from '../functions.ts';

const joined = (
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
		"en"
	);
	return `${_v_name} joined ${_l_relative}, ${_l_relative} to be exact`;
};
export { joined as "joined" };

// ===== messages/shouted.ts =====

import type { CustomValue, MessageOptions } from '@oomfware/polyglot';
import { "text:shout" as _f0 } from '../functions.ts';

const shouted = (
	{ word: _v_word }: { word: CustomValue<typeof _f0> },
	options?: MessageOptions
): string => {
	return `${_f0.format(_v_word, {}, "en")}!`;
};
export { shouted as "shouted" };

// ===== messages/spelling.ts =====

import _i0 from '../intl/plural/en_1ms1xky.ts';
import _i1 from '../intl/number/en_1vhykit.ts';
import type { CustomValue, MessageOptions } from '@oomfware/polyglot';
import { dialect as _f0 } from '../functions.ts';

const spelling = (
	{ lang: _v_lang, n: _v_n }: { lang: CustomValue<typeof _f0>; n: number },
	options?: MessageOptions
): string => {
	const _s0 = _f0.select(_v_lang, {}, "en", ["en-GB", "en"]);
	for (const _k0 of _s0) {
		switch (_k0) {
			case "en-GB": {
				switch (_i0.value.select(_v_n)) {
					case "one": {
						return `one colour in ${_f0.format(_v_lang, {}, "en")}`;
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
export { spelling as "spelling" };

// ===== intl/plural/en_1ms1xky.ts =====

import { lazy, pluralRules } from '@oomfware/polyglot/runtime';

export default lazy(() => pluralRules(
	"en",
	{ maximumFractionDigits: 0, type: "cardinal" }
));

// ===== intl/number/en_1vhykit.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => numberFormat(
	"en",
	{ maximumFractionDigits: 0, style: "decimal" }
));

// ===== messages/_index.ts =====

export { "ago" } from './ago.ts';
export { "joined" } from './joined.ts';
export { "shouted" } from './shouted.ts';
export { "spelling" } from './spelling.ts';

// ===== messages.ts =====

export * as m from './messages/_index.ts';

// ===== runtime.ts =====

export const baseLocale = "en";
export const availableLocales: readonly string[] = ["en", "fr"];
export let LOCALE: string = baseLocale;
/** set the active locale, falling back to the base locale when the requested one is unavailable. */
export const setLocale = (locale: string): void => {
	if (availableLocales.includes(locale)) {
		LOCALE = locale;
		return;
	}
	const language = locale.split('-')[0];
	if (availableLocales.includes(language)) {
		LOCALE = language;
		return;
	}
	LOCALE = baseLocale;
};

// ===== index.ts =====

export * as m from './messages/_index.ts';
export * from './runtime.ts';
