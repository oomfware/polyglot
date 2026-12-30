// @ts-nocheck

// ===== messages/account/role.ts =====

import type { MessageOptions } from '@oomfware/polyglot';
import { localeOf } from '../../runtime.ts';

const _m_account_role = (
	{ kind: _v_kind }: { kind: "admin" | (string & {}) },
	options?: MessageOptions
): string => {
	switch (localeOf(options)) {
		case "fr": {
			switch (String(_v_kind).normalize()) {
				case "admin": {
					return "Administrateur";
				}
				case "invité": {
					return "Invité";
				}
			}
			return "Membre";
		}
	}
	switch (String(_v_kind).normalize()) {
		case "admin": {
			return "Administrator";
		}
	}
	return "Member";
};
export { _m_account_role as "account.role" };

// ===== messages/greeting.ts =====

import type { MessageOptions } from '@oomfware/polyglot';
import { localeOf } from '../runtime.ts';

const _m_greeting = (_params?: Record<string, never>, options?: MessageOptions): string => {
	switch (localeOf(options)) {
		case "fr": {
			return "Bonjour !";
		}
	}
	return "Hello!";
};
export { _m_greeting as "greeting" };

// ===== messages/price.ts =====

import _i0 from '../intl/number/fr_bsx7v9.ts';
import _i1 from '../intl/number/en_1xkjpa5.ts';
import type { MessageOptions } from '@oomfware/polyglot';
import { localeOf } from '../runtime.ts';

const _m_price = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	switch (localeOf(options)) {
		case "fr": {
			return `Total : ${_i0.value.format(_v_amount)}`;
		}
	}
	return `Total: ${_i1.value.format(_v_amount)}`;
};
export { _m_price as "price" };

// ===== messages/unread.ts =====

import _i0 from '../intl/plural/fr_zr4rmf.ts';
import _i1 from '../intl/number/fr_h8q5va.ts';
import _i2 from '../intl/plural/en_17x3ue6.ts';
import _i3 from '../intl/number/en_1ur2qpd.ts';
import type { MessageOptions } from '@oomfware/polyglot';
import { localeOf } from '../runtime.ts';

const _m_unread = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	switch (localeOf(options)) {
		case "fr": {
			switch (_i0.value.select(_v_count)) {
				case "one": {
					return `Vous avez ${_i1.value.format(_v_count)} nouveau message.`;
				}
			}
			return `Vous avez ${_i1.value.format(_v_count)} nouveaux messages.`;
		}
	}
	switch (Math.round(_v_count)) {
		case 0: {
			return "No new messages.";
		}
	}
	switch (_i2.value.select(_v_count)) {
		case "one": {
			return `You have ${_i3.value.format(_v_count)} new message.`;
		}
	}
	return `You have ${_i3.value.format(_v_count)} new messages.`;
};
export { _m_unread as "unread" };

// ===== messages/welcome.ts =====

import type { MessageOptions } from '@oomfware/polyglot';
import { localeOf } from '../runtime.ts';

const _m_welcome = (
	{ name: _v_name }: { name: string | number },
	options?: MessageOptions
): string => {
	switch (localeOf(options)) {
		case "fr": {
			return `Bienvenue, ${_v_name} !`;
		}
	}
	return `Welcome, ${_v_name}!`;
};
export { _m_welcome as "welcome" };

// ===== intl/number/fr_bsx7v9.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"fr",
	{ minimumFractionDigits: 2, style: "decimal" }
));

// ===== intl/number/en_1xkjpa5.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"en",
	{ minimumFractionDigits: 2, style: "decimal" }
));

// ===== intl/plural/fr_zr4rmf.ts =====

import { lazy, pluralRules } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => pluralRules(
	"fr",
	{ maximumFractionDigits: 0, roundingMode: "halfCeil", type: "cardinal" }
));

// ===== intl/number/fr_h8q5va.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"fr",
	{ maximumFractionDigits: 0, roundingMode: "halfCeil", style: "decimal" }
));

// ===== intl/plural/en_17x3ue6.ts =====

import { lazy, pluralRules } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => pluralRules(
	"en",
	{ maximumFractionDigits: 0, roundingMode: "halfCeil", type: "cardinal" }
));

// ===== intl/number/en_1ur2qpd.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"en",
	{ maximumFractionDigits: 0, roundingMode: "halfCeil", style: "decimal" }
));

// ===== _messages.ts =====

export { "account.role" } from './messages/account/role.ts';
export { "greeting" } from './messages/greeting.ts';
export { "price" } from './messages/price.ts';
export { "unread" } from './messages/unread.ts';
export { "welcome" } from './messages/welcome.ts';

// ===== messages.ts =====

export * as m from './_messages.ts';

// ===== runtime.ts =====

export type Locale = "en" | "fr";
/** the fallback locale, used when no available locale matches. */
export const baseLocale: Locale = "en";
/** locales provided by compiled resources. */
export const availableLocales: readonly Locale[] = ["en", "fr"];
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
