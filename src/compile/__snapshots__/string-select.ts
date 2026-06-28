// @ts-nocheck

// ===== messages/role.ts =====

import type { MessageOptions } from '@oomfware/polyglot';

const role = (
	{ kind: _v_kind }: { kind: "admin" | "guest" | (string & {}) },
	options?: MessageOptions
): string => {
	switch (String(_v_kind).normalize()) {
		case "admin": {
			return "Administrator";
		}
		case "guest": {
			return "Guest";
		}
	}
	return "Member";
};
export { role as "role" };

// ===== messages/_index.ts =====

export { "role" } from './role.ts';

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
