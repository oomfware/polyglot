// @ts-nocheck

// ===== messages/count.ts =====

import * as markup from '@oomfware/polyglot/runtime-markup';
import _i0 from '../intl/plural/fr_zr4rmf.ts';
import _i1 from '../intl/number/fr_h8q5va.ts';
import _i2 from '../intl/plural/en_17x3ue6.ts';
import _i3 from '../intl/number/en_1ur2qpd.ts';
import type { MarkupPart } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_count = ({ n: _v_n }: { n: number }, options?: MessageOptions): MarkupPart[] => {
	switch (options?.locale ?? getLocale()) {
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
import type { MarkupPart } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_cta = (_params?: Record<string, never>, options?: MessageOptions): MarkupPart[] => {
	switch (options?.locale ?? getLocale()) {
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
import type { MarkupPart } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_docs = ({ url: _v_url }: { url: string }, options?: MessageOptions): MarkupPart[] => {
	switch (options?.locale ?? getLocale()) {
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
import type { MarkupPart } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_notice = (_params?: Record<string, never>, options?: MessageOptions): MarkupPart[] => {
	switch (options?.locale ?? getLocale()) {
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
import type { MarkupPart } from '@oomfware/polyglot';
import { type MessageOptions } from '../runtime.ts';

const _m_profile = ({ url: _v_url }: { url: string }, options?: MessageOptions): MarkupPart[] => {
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
import type { MarkupPart } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_tour = (_params?: Record<string, never>, options?: MessageOptions): MarkupPart[] => {
	switch (options?.locale ?? getLocale()) {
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
import type { MarkupPart } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_update = ({ url: _v_url }: { url: string }, options?: MessageOptions): MarkupPart[] => {
	switch (options?.locale ?? getLocale()) {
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
