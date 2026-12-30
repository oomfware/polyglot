// @ts-nocheck

// ===== messages/clock.ts =====

import _i0 from '../intl/datetime/en_565n87.ts';
import { type MessageOptions } from '../runtime.ts';

const _m_clock = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_clock as "clock" };

// ===== messages/day.ts =====

import _i0 from '../intl/datetime/en_1ystg23.ts';
import { type MessageOptions } from '../runtime.ts';

const _m_day = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_day as "day" };

// ===== messages/longdate.ts =====

import _i0 from '../intl/datetime/en_1fgsam7.ts';
import { type MessageOptions } from '../runtime.ts';

const _m_longdate = (
	{ d: _v_d }: { d: Date | number },
	options?: MessageOptions
): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_longdate as "longdate" };

// ===== messages/plain.ts =====

import _i0 from '../intl/number/en_2dsdmx.ts';
import { type MessageOptions } from '../runtime.ts';

const _m_plain = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_n)}`;
};
export { _m_plain as "plain" };

// ===== messages/rank.ts =====

import _i0 from '../intl/plural/en_1o8i3gp.ts';
import _i1 from '../intl/number/en_1a0wu7q.ts';
import { type MessageOptions } from '../runtime.ts';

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
import { type MessageOptions } from '../runtime.ts';

const _m_rounded = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_n)}`;
};
export { _m_rounded as "rounded" };

// ===== messages/seconds.ts =====

import _i0 from '../intl/datetime/en_h2644f.ts';
import { type MessageOptions } from '../runtime.ts';

const _m_seconds = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_seconds as "seconds" };

// ===== messages/signed.ts =====

import _i0 from '../intl/number/en_sae7o5.ts';
import { type MessageOptions } from '../runtime.ts';

const _m_signed = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_n)}`;
};
export { _m_signed as "signed" };

// ===== messages/stamp.ts =====

import _i0 from '../intl/datetime/en_52stkh.ts';
import { type MessageOptions } from '../runtime.ts';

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
