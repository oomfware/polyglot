// @ts-nocheck

// ===== messages/clock.ts =====

import _i0 from '../intl/datetime/en_565n87.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_clock = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_clock as "clock" };

// ===== messages/day.ts =====

import _i0 from '../intl/datetime/en_1ystg23.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_day = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_day as "day" };

// ===== messages/longdate.ts =====

import _i0 from '../intl/datetime/en_1fgsam7.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_longdate = (
	{ d: _v_d }: { d: Date | number },
	options?: MessageOptions
): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_longdate as "longdate" };

// ===== messages/plain.ts =====

import _i0 from '../intl/number/en_2dsdmx.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_plain = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_n)}`;
};
export { _m_plain as "plain" };

// ===== messages/rank.ts =====

import _i0 from '../intl/plural/en_1o8i3gp.ts';
import _i1 from '../intl/number/en_1a0wu7q.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_rank = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	switch (_i0.value.select(_v_n)) {
		case "one": {
			return `${_i1.value.format(_v_n)}st`;
		}
		case "two": {
			return `${_i1.value.format(_v_n)}nd`;
		}
		case "few": {
			return `${_i1.value.format(_v_n)}rd`;
		}
	}
	return `${_i1.value.format(_v_n)}th`;
};
export { _m_rank as "rank" };

// ===== messages/rounded.ts =====

import _i0 from '../intl/number/en_1vhykit.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_rounded = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_n)}`;
};
export { _m_rounded as "rounded" };

// ===== messages/seconds.ts =====

import _i0 from '../intl/datetime/en_h2644f.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_seconds = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_seconds as "seconds" };

// ===== messages/signed.ts =====

import _i0 from '../intl/number/en_sae7o5.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_signed = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_n)}`;
};
export { _m_signed as "signed" };

// ===== messages/stamp.ts =====

import _i0 from '../intl/datetime/en_52stkh.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_stamp = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_stamp as "stamp" };

// ===== intl/datetime/en_565n87.ts =====

import { lazy, dateTimeFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => dateTimeFormat(
	"en",
	{ hour: "numeric", minute: "numeric" }
));

// ===== intl/datetime/en_1ystg23.ts =====

import { lazy, dateTimeFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => dateTimeFormat(
	"en",
	{ day: "numeric", month: "short", year: "numeric" }
));

// ===== intl/datetime/en_1fgsam7.ts =====

import { lazy, dateTimeFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => dateTimeFormat(
	"en",
	{ day: "numeric", month: "long", weekday: "long", year: "numeric" }
));

// ===== intl/number/en_2dsdmx.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"en",
	{ style: "decimal", useGrouping: false }
));

// ===== intl/plural/en_1o8i3gp.ts =====

import { lazy, pluralRules } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => pluralRules("en", { type: "ordinal" }));

// ===== intl/number/en_1a0wu7q.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"en",
	{ style: "decimal" }
));

// ===== intl/number/en_1vhykit.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"en",
	{ maximumFractionDigits: 0, style: "decimal" }
));

// ===== intl/datetime/en_h2644f.ts =====

import { lazy, dateTimeFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => dateTimeFormat(
	"en",
	{ hour: "numeric", minute: "numeric", second: "numeric" }
));

// ===== intl/number/en_sae7o5.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"en",
	{ signDisplay: "always", style: "decimal" }
));

// ===== intl/datetime/en_52stkh.ts =====

import { lazy, dateTimeFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => dateTimeFormat(
	"en",
	{
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
		month: "short",
		year: "numeric"
	}
));

// ===== _messages.ts =====

export { "clock" } from './messages/clock.ts';
export { "day" } from './messages/day.ts';
export { "longdate" } from './messages/longdate.ts';
export { "plain" } from './messages/plain.ts';
export { "rank" } from './messages/rank.ts';
export { "rounded" } from './messages/rounded.ts';
export { "seconds" } from './messages/seconds.ts';
export { "signed" } from './messages/signed.ts';
export { "stamp" } from './messages/stamp.ts';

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
