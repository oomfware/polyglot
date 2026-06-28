// @ts-nocheck

// ===== messages/price.ts =====

import _i0 from '../intl/number/en_1xkjpa5.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const price = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	return `Total: ${_i0.value.format(_v_amount)}`;
};
export { price as "price" };

// ===== intl/number/en_1xkjpa5.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => numberFormat(
	"en",
	{ minimumFractionDigits: 2, style: "decimal" }
));

// ===== messages/_index.ts =====

export { "price" } from './price.ts';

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
