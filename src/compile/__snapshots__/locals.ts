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

export const baseLocale = "en";
export const availableLocales: readonly string[] = ["en"];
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
