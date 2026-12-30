// @ts-nocheck

// ===== messages/count.ts =====

import * as markup from '@oomfware/polyglot/runtime-markup';
import _i0 from '../intl/plural/fr_zr4rmf.ts';
import _i1 from '../intl/number/fr_h8q5va.ts';
import _i2 from '../intl/plural/en_17x3ue6.ts';
import _i3 from '../intl/number/en_1ur2qpd.ts';
import type { MarkupPart, MessageOptions } from '@oomfware/polyglot';
import { localeOf } from '../runtime.ts';

const _m_count = ({ n: _v_n }: { n: number }, options?: MessageOptions): MarkupPart[] => {
	switch (localeOf(options)) {
		case "fr": {
			switch (_i0.value.select(_v_n)) {
				case "one": {
					return [
						markup.open("b"),
						markup.text(`${_i1.value.format(_v_n)}`),
						markup.close(),
						markup.text(" nouvel élément")
					];
				}
			}
			return [
				markup.open("b"),
				markup.text(`${_i1.value.format(_v_n)}`),
				markup.close(),
				markup.text(" nouveaux éléments")
			];
		}
	}
	switch (_i2.value.select(_v_n)) {
		case "one": {
			return [
				markup.open("b"),
				markup.text(`${_i3.value.format(_v_n)}`),
				markup.close(),
				markup.text(" new item")
			];
		}
	}
	return [
		markup.open("b"),
		markup.text(`${_i3.value.format(_v_n)}`),
		markup.close(),
		markup.text(" new items")
	];
};
export { _m_count as "count" };

// ===== messages/cta.ts =====

import * as markup from '@oomfware/polyglot/runtime-markup';
import type { MarkupPart, MessageOptions } from '@oomfware/polyglot';
import { localeOf } from '../runtime.ts';

const _m_cta = (_params?: Record<string, never>, options?: MessageOptions): MarkupPart[] => {
	switch (localeOf(options)) {
		case "fr": {
			return [
				markup.text("Cliquez "),
				markup.open("link"),
				markup.text("ici"),
				markup.close(),
				markup.text(" pour continuer.")
			];
		}
	}
	return [
		markup.text("Click "),
		markup.open("link"),
		markup.text("here"),
		markup.close(),
		markup.text(" to continue.")
	];
};
export { _m_cta as "cta" };

// ===== messages/docs.ts =====

import * as markup from '@oomfware/polyglot/runtime-markup';
import type { MarkupPart, MessageOptions } from '@oomfware/polyglot';
import { localeOf } from '../runtime.ts';

const _m_docs = ({ url: _v_url }: { url: string }, options?: MessageOptions): MarkupPart[] => {
	switch (localeOf(options)) {
		case "fr": {
			return [
				markup.text("Lisez "),
				markup.open("link", { to: _v_url }, { track: true }),
				markup.open("strong"),
				markup.text("la doc"),
				markup.close(),
				markup.close(),
				markup.text(".")
			];
		}
	}
	return [
		markup.text("Read "),
		markup.open("link", { to: _v_url }, { track: true }),
		markup.open("strong"),
		markup.text("the docs"),
		markup.close(),
		markup.close(),
		markup.text(".")
	];
};
export { _m_docs as "docs" };

// ===== messages/notice.ts =====

import * as markup from '@oomfware/polyglot/runtime-markup';
import type { MarkupPart, MessageOptions } from '@oomfware/polyglot';
import { localeOf } from '../runtime.ts';

const _m_notice = (_params?: Record<string, never>, options?: MessageOptions): MarkupPart[] => {
	switch (localeOf(options)) {
		case "fr": {
			return [
				markup.text("Attention"),
				markup.standalone("br"),
				markup.text("à suivre.")
			];
		}
	}
	return [
		markup.text("Heads up"),
		markup.standalone("br"),
		markup.text("stay tuned.")
	];
};
export { _m_notice as "notice" };

// ===== messages/profile.ts =====

import * as markup from '@oomfware/polyglot/runtime-markup';
import type { MarkupPart, MessageOptions } from '@oomfware/polyglot';

const _m_profile = (
	{ url: _v_url }: { url: string | number },
	options?: MessageOptions
): MarkupPart[] => {
	return [
		markup.text("Visit "),
		markup.open("link", { to: _v_url }),
		markup.text("the profile"),
		markup.close(),
		markup.text(".")
	];
};
export { _m_profile as "profile" };

// ===== messages/tour.ts =====

import * as markup from '@oomfware/polyglot/runtime-markup';
import type { MarkupPart, MessageOptions } from '@oomfware/polyglot';
import { localeOf } from '../runtime.ts';

const _m_tour = (_params?: Record<string, never>, options?: MessageOptions): MarkupPart[] => {
	switch (localeOf(options)) {
		case "fr": {
			return [markup.text("Faites la visite guidée.")];
		}
	}
	return [
		markup.text("Take "),
		markup.open("link"),
		markup.text("the tour"),
		markup.close(),
		markup.text(".")
	];
};
export { _m_tour as "tour" };

// ===== messages/update.ts =====

import * as markup from '@oomfware/polyglot/runtime-markup';
import type { MarkupPart, MessageOptions } from '@oomfware/polyglot';
import { localeOf } from '../runtime.ts';

const _m_update = (
	{ url: _v_url }: { url: string | number },
	options?: MessageOptions
): MarkupPart[] => {
	switch (localeOf(options)) {
		case "fr": {
			return [
				markup.text("Voir "),
				markup.open("link", { to: _v_url }),
				markup.text("les nouveautés"),
				markup.close(),
				markup.text(".")
			];
		}
	}
	return [
		markup.text("See "),
		markup.open("link", { to: _v_url }),
		markup.text("what changed"),
		markup.close(),
		markup.text(".")
	];
};
export { _m_update as "update" };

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

export { "count" } from './messages/count.ts';
export { "cta" } from './messages/cta.ts';
export { "docs" } from './messages/docs.ts';
export { "notice" } from './messages/notice.ts';
export { "profile" } from './messages/profile.ts';
export { "tour" } from './messages/tour.ts';
export { "update" } from './messages/update.ts';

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
