// @ts-nocheck

// ===== messages/unread.ts =====

import _i0 from '../intl/plural/en_1ms1xky.ts';
import _i1 from '../intl/number/en_1vhykit.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const unread = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	switch (_v_count) {
		case 0: {
			return "No new messages.";
		}
	}
	switch (_i0.value.select(_v_count)) {
		case "one": {
			return `You have ${_i1.value.format(_v_count)} new message.`;
		}
	}
	return `You have ${_i1.value.format(_v_count)} new messages.`;
};
export { unread as "unread" };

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

export { "unread" } from './unread.ts';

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
