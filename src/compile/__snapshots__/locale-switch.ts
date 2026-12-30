// @ts-nocheck

// ===== messages/account/role.ts =====

import { getLocale, type MessageOptions } from '../../runtime.ts';

const _m_account_role = (
	{ kind: _v_kind }: { kind: "admin" | (string & {}) },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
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

import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_greeting = (_params?: Record<string, never>, options?: MessageOptions): string => {
	switch (options?.locale ?? getLocale()) {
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
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_price = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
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
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_unread = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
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

import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_welcome = (
	{ name: _v_name }: { name: string },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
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

/** a locale provided by the compiled resources. */
export type Locale = "en" | "fr";

/** per-call options accepted by every message function. */
export interface MessageOptions {
	/** locale for this call instead of the active one. */
	locale?: Locale;
}
/** the locale whose messages the others fall back to. */
export const baseLocale: Locale = "en";
/** locales provided by the compiled resources. */
export const availableLocales: readonly Locale[] = ["en", "fr"];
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
