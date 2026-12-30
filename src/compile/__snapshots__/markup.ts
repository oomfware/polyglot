// @ts-nocheck

// ===== messages/count.ts =====

import _i0 from '../intl/plural/fr_uwkorv.ts';
import _i1 from '../intl/number/fr_uwkorv.ts';
import _i2 from '../intl/plural/en_1aobjfs.ts';
import _i3 from '../intl/number/en_1aobjfs.ts';
import type { MarkupTag } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_count = <T>(
	{ n: _v_n }: { n: number },
	_t: { b: MarkupTag<T, {}> },
	options?: MessageOptions
): (string | T)[] => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			const _p0 = _i0.value.select(Math.round(_v_n));
			if (_p0 === "one") {
				return [
					_t.b([`${_i1.value.format(Math.round(_v_n))}`], {}),
					" nouvel élément"
				];
			}
			return [
				_t.b([`${_i1.value.format(Math.round(_v_n))}`], {}),
				" nouveaux éléments"
			];
		}
	}
	const _p0 = _i2.value.select(Math.round(_v_n));
	if (_p0 === "one") {
		return [_t.b([`${_i3.value.format(Math.round(_v_n))}`], {}), " new item"];
	}
	return [_t.b([`${_i3.value.format(Math.round(_v_n))}`], {}), " new items"];
};
export { _m_count as "count" };

// ===== messages/cta.ts =====

import type { MarkupTag } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_cta = <T>(_t: { link: MarkupTag<T, {}> }, options?: MessageOptions): (string | T)[] => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			return ["Cliquez ", _t.link(["ici"], {}), " pour continuer."];
		}
	}
	return ["Click ", _t.link(["here"], {}), " to continue."];
};
export { _m_cta as "cta" };

// ===== messages/docs.ts =====

import type { MarkupTag } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_docs = <T>(
	{ url: _v_url }: { url: string },
	_t: { link: MarkupTag<T, { to: string }>; strong: MarkupTag<T, {}> },
	options?: MessageOptions
): (string | T)[] => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			return [
				"Lisez ",
				_t.link([_t.strong(["la doc"], {})], { to: _v_url }),
				"."
			];
		}
	}
	return ["Read ", _t.link([_t.strong(["the docs"], {})], { to: _v_url }), "."];
};
export { _m_docs as "docs" };

// ===== messages/notice.ts =====

import type { MarkupTag } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_notice = <T>(_t: { br: MarkupTag<T, {}> }, options?: MessageOptions): (string | T)[] => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			return ["Attention", _t.br([], {}), "à suivre."];
		}
	}
	return ["Heads up", _t.br([], {}), "stay tuned."];
};
export { _m_notice as "notice" };

// ===== messages/profile.ts =====

import type { MarkupTag } from '@oomfware/polyglot';
import type { MessageOptions } from '../runtime.ts';

const _m_profile = <T>(
	{ url: _v_url }: { url: string },
	_t: { link: MarkupTag<T, { to: string }> },
	options?: MessageOptions
): (string | T)[] => {
	return ["Visit ", _t.link(["the profile"], { to: _v_url }), "."];
};
export { _m_profile as "profile" };

// ===== messages/tour.ts =====

import type { MarkupTag } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_tour = <T>(_t: { link: MarkupTag<T, {}> }, options?: MessageOptions): (string | T)[] => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			return ["Faites la visite guidée."];
		}
	}
	return ["Take ", _t.link(["the tour"], {}), "."];
};
export { _m_tour as "tour" };

// ===== messages/update.ts =====

import type { MarkupTag } from '@oomfware/polyglot';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_update = <T>(
	{ url: _v_url }: { url: string },
	_t: { link: MarkupTag<T, { to: string }> },
	options?: MessageOptions
): (string | T)[] => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			return ["Voir ", _t.link(["les nouveautés"], { to: _v_url }), "."];
		}
	}
	return ["See ", _t.link(["what changed"], { to: _v_url }), "."];
};
export { _m_update as "update" };

// ===== intl/plural/fr_uwkorv.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.PluralRules(
	"fr",
	{} as Intl.PluralRulesOptions
));

// ===== intl/number/fr_uwkorv.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat("fr", {}));

// ===== intl/plural/en_1aobjfs.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.PluralRules(
	"en",
	{} as Intl.PluralRulesOptions
));

// ===== intl/number/en_1aobjfs.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat("en", {}));

// ===== intl/cache.ts =====

/**
 * defer creating a value until it is first read.
 *
 * @param create creates the value
 * @returns holder whose `value` calls `create` once
 */
export const lazy = <T>(create: () => T): { readonly value: T } => (
	{
		get value(): T {
			// make later reads plain property accesses.
			const value = create();
			Object.defineProperty(this, 'value', { value });
			return value;
		},
	}
);
/**
 * cache the values a function most recently created.
 *
 * @param create creates a value from string arguments
 * @returns function that calls `create` for each distinct list of arguments not among the last 64 created
 */
export const memo = <A extends string[], T>(create: (...args: A) => T): ((...args: A) => T) => {
	const cache = new Map<string, T>();
	return (...args) => {
		const key = args.join('|');
		let value = cache.get(key);
		if (value === undefined) {
			value = create(...args);
			// Intl accepts made-up currencies and calendars, so untrusted arguments could grow this forever.
			if (cache.size === 64) {
				cache.delete(cache.keys().next().value!);
			}
			cache.set(key, value);
		}
		return value;
	};
};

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
