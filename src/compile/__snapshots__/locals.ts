// @ts-nocheck

// ===== messages/balance.ts =====

import _i0 from '../intl/number/en_1xkjpa5.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_balance = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	const _l_money = _i0.value.format(_v_amount);
	return `Balance: ${_l_money} (pending ${_l_money})`;
};
export { _m_balance as "balance" };

// ===== messages/basket.ts =====

import _i0 from '../intl/plural/en_17x3ue6.ts';
import _i1 from '../intl/number/en_1a0wu7q.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_basket = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	switch (_i0.value.select(_v_count)) {
		case "one": {
			const _l_n = _i1.value.format(Math.round(_v_count));
			return `${_l_n} item, ${_l_n} remaining`;
		}
	}
	const _l_n = _i1.value.format(Math.round(_v_count));
	return `${_l_n} items, ${_l_n} remaining`;
};
export { _m_basket as "basket" };

// ===== messages/greeting.ts =====

import type { MessageOptions } from '@oomfware/polyglot';

const _m_greeting = (
	{ name: _v_name }: { name: string | number },
	options?: MessageOptions
): string => {
	return `Hi ${_v_name}, welcome back ${_v_name}!`;
};
export { _m_greeting as "greeting" };

// ===== messages/likes.ts =====

import _i0 from '../intl/plural/en_1c6491l.ts';
import _i1 from '../intl/number/en_1ur2qpd.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_likes = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	switch (_i0.value.select(_v_count)) {
		case "one": {
			return `${_i1.value.format(_v_count)} like`;
		}
	}
	return `${_i1.value.format(_v_count)} likes`;
};
export { _m_likes as "likes" };

// ===== messages/pending.ts =====

import _i0 from '../intl/number/en_1xkjpa5.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_pending = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	return `Pending: ${_i0.value.format(_v_amount)}`;
};
export { _m_pending as "pending" };

// ===== messages/requests.ts =====

import _i0 from '../intl/plural/en_1c6491l.ts';
import _i1 from '../intl/number/en_1a0wu7q.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_requests = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	switch (_v_count) {
		case 0: {
			return "No requests";
		}
	}
	switch (_i0.value.select(_v_count)) {
		case "one": {
			return `${_i1.value.format(_v_count)} request`;
		}
	}
	return `${_i1.value.format(_v_count)} requests`;
};
export { _m_requests as "requests" };

// ===== messages/rounded.ts =====

import _i0 from '../intl/number/en_1xkjpa5.ts';
import _i1 from '../intl/number/en_1ur2qpd.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_rounded = (
	{ value: _v_value }: { value: number },
	options?: MessageOptions
): string => {
	return `${_i0.value.format(_v_value)} is about ${_i1.value.format(_v_value)}`;
};
export { _m_rounded as "rounded" };

// ===== messages/welcome.ts =====

import type { MessageOptions } from '@oomfware/polyglot';

const _m_welcome = (
	{ name: _v_name }: { name: string },
	options?: MessageOptions
): string => {
	return `Hi ${_v_name}, welcome back ${_v_name}!`;
};
export { _m_welcome as "welcome" };

// ===== intl/number/en_1xkjpa5.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"en",
	{ minimumFractionDigits: 2, style: "decimal" }
));

// ===== intl/plural/en_17x3ue6.ts =====

import { lazy, pluralRules } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => pluralRules(
	"en",
	{ maximumFractionDigits: 0, roundingMode: "halfCeil", type: "cardinal" }
));

// ===== intl/number/en_1a0wu7q.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"en",
	{ style: "decimal" }
));

// ===== intl/plural/en_1c6491l.ts =====

import { lazy, pluralRules } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => pluralRules(
	"en",
	{ type: "cardinal" }
));

// ===== intl/number/en_1ur2qpd.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"en",
	{ maximumFractionDigits: 0, roundingMode: "halfCeil", style: "decimal" }
));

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
