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

// ===== _messages.ts =====

export { "count" } from './messages/count.ts';
export { "cta" } from './messages/cta.ts';
export { "docs" } from './messages/docs.ts';
export { "notice" } from './messages/notice.ts';
export { "profile" } from './messages/profile.ts';
export { "tour" } from './messages/tour.ts';
