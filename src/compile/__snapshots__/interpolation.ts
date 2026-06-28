// @ts-nocheck

// ===== messages/welcome.ts =====

import type { MessageOptions } from '@oomfware/polyglot';

const welcome = (
	{ name: _v_name }: { name: string | number },
	options?: MessageOptions
): string => {
	return `Welcome, ${_v_name}!`;
};
export { welcome as "welcome" };

// ===== messages/_index.ts =====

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
