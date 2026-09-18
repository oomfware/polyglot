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
