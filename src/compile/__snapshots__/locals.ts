// @ts-nocheck

// ===== messages/balance.ts =====

import _i0 from '../intl/number/en_1xkjpa5.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const balance = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	const _l_money = _i0.value.format(_v_amount);
	return `Balance: ${_l_money} (pending ${_l_money})`;
};
export { balance as "balance" };

// ===== messages/basket.ts =====

import _i0 from '../intl/plural/en_1ms1xky.ts';
import _i1 from '../intl/number/en_1a0wu7q.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const basket = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	switch (_i0.value.select(_v_count)) {
		case "one": {
			const _l_n = _i1.value.format(_v_count);
			return `${_l_n} item, ${_l_n} remaining`;
		}
	}
	const _l_n = _i1.value.format(_v_count);
	return `${_l_n} items, ${_l_n} remaining`;
};
export { basket as "basket" };

// ===== messages/greeting.ts =====

import type { MessageOptions } from '@oomfware/polyglot';

const greeting = (
	{ name: _v_name }: { name: string | number },
	options?: MessageOptions
): string => {
	return `Hi ${_v_name}, welcome back ${_v_name}!`;
};
export { greeting as "greeting" };

// ===== messages/likes.ts =====

import _i0 from '../intl/plural/en_1c6491l.ts';
import _i1 from '../intl/number/en_1vhykit.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const likes = ({ count: _v_count }: { count: number }, options?: MessageOptions): string => {
	switch (_i0.value.select(_v_count)) {
		case "one": {
			return `${_i1.value.format(_v_count)} like`;
		}
	}
	return `${_i1.value.format(_v_count)} likes`;
};
export { likes as "likes" };

// ===== messages/pending.ts =====

import _i0 from '../intl/number/en_1xkjpa5.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const pending = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	return `Pending: ${_i0.value.format(_v_amount)}`;
};
export { pending as "pending" };

// ===== messages/requests.ts =====

import _i0 from '../intl/plural/en_1c6491l.ts';
import _i1 from '../intl/number/en_1a0wu7q.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const requests = (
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
export { requests as "requests" };

// ===== messages/rounded.ts =====

import _i0 from '../intl/number/en_1xkjpa5.ts';
import _i1 from '../intl/number/en_1vhykit.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const rounded = (
	{ value: _v_value }: { value: number },
	options?: MessageOptions
): string => {
	return `${_i0.value.format(_v_value)} is about ${_i1.value.format(_v_value)}`;
};
export { rounded as "rounded" };

// ===== messages/welcome.ts =====

import type { MessageOptions } from '@oomfware/polyglot';

const welcome = ({ name: _v_name }: { name: string }, options?: MessageOptions): string => {
	return `Hi ${_v_name}, welcome back ${_v_name}!`;
};
export { welcome as "welcome" };

// ===== intl/number/en_1xkjpa5.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => numberFormat(
	"en",
	{ minimumFractionDigits: 2, style: "decimal" }
));

// ===== intl/plural/en_1ms1xky.ts =====

import { lazy, pluralRules } from '@oomfware/polyglot/runtime';

export default lazy(() => pluralRules(
	"en",
	{ maximumFractionDigits: 0, type: "cardinal" }
));

// ===== intl/number/en_1a0wu7q.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => numberFormat("en", { style: "decimal" }));

// ===== intl/plural/en_1c6491l.ts =====

import { lazy, pluralRules } from '@oomfware/polyglot/runtime';

export default lazy(() => pluralRules("en", { type: "cardinal" }));

// ===== intl/number/en_1vhykit.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => numberFormat(
	"en",
	{ maximumFractionDigits: 0, style: "decimal" }
));

// ===== messages/_index.ts =====

export { "balance" } from './balance.ts';
export { "basket" } from './basket.ts';
export { "greeting" } from './greeting.ts';
export { "likes" } from './likes.ts';
export { "pending" } from './pending.ts';
export { "requests" } from './requests.ts';
export { "rounded" } from './rounded.ts';
export { "welcome" } from './welcome.ts';

// ===== messages.ts =====

export * as m from './messages/_index.ts';

// ===== runtime.ts =====

export type Locale = "en";
export const baseLocale: Locale = "en";
export const availableLocales: readonly Locale[] = ["en"];
export let LOCALE: Locale = baseLocale;
/**
 * match a requested locale to an available one, dropping trailing subtags until one matches.
 * falls back to the base locale when none does, or when the tag is invalid.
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
/** set the active locale, resolved with `resolveLocale`. */
export const setLocale = (locale: string): void => {
	LOCALE = resolveLocale(locale);
};
/** the locale a message call formats in: the per-call override, or the active locale. */
export const localeOf = (options: { locale?: string } | undefined): Locale => options?.locale === undefined ? LOCALE : resolveLocale(options.locale);

// ===== index.ts =====

export * as m from './messages/_index.ts';
export * from './runtime.ts';
