// @ts-nocheck

// ===== messages/cell.ts =====

import _i0 from '../intl/number/en_1ur2qpd.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_cell = (
	{ column: _v_column, row: _v_row }: { column: number; row: number },
	options?: MessageOptions
): string => {
	switch (Math.round(_v_row)) {
		case 1: {
			switch (Math.round(_v_column)) {
				case 1: {
					return "the origin";
				}
			}
			break;
		}
	}
	return `row ${_i0.value.format(_v_row)}, column ${_i0.value.format(_v_column)}`;
};
export { _m_cell as "cell" };

// ===== messages/tasks.ts =====

import _i0 from '../intl/plural/en_17x3ue6.ts';
import _i1 from '../intl/number/en_1ur2qpd.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const _m_tasks = (
	{ count: _v_count, role: _v_role }: {
		count: number;
		role: "admin" | (string & {})
	},
	options?: MessageOptions
): string => {
	switch (String(_v_role).normalize()) {
		case "admin": {
			switch (_i0.value.select(_v_count)) {
				case "one": {
					return `You have ${_i1.value.format(_v_count)} admin task.`;
				}
			}
			return `You have ${_i1.value.format(_v_count)} admin tasks.`;
		}
	}
	switch (_i0.value.select(_v_count)) {
		case "one": {
			return `You have ${_i1.value.format(_v_count)} task.`;
		}
	}
	return `You have ${_i1.value.format(_v_count)} tasks.`;
};
export { _m_tasks as "tasks" };

// ===== intl/number/en_1ur2qpd.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => numberFormat(
	"en",
	{ maximumFractionDigits: 0, roundingMode: "halfCeil", style: "decimal" }
));

// ===== intl/plural/en_17x3ue6.ts =====

import { lazy, pluralRules } from '@oomfware/polyglot/runtime';

export default /* @__PURE__ */ lazy(() => pluralRules(
	"en",
	{ maximumFractionDigits: 0, roundingMode: "halfCeil", type: "cardinal" }
));

// ===== _messages.ts =====

export { "cell" } from './messages/cell.ts';
export { "tasks" } from './messages/tasks.ts';

// ===== messages.ts =====

export * as m from './_messages.ts';

// ===== runtime.ts =====

export type Locale = "en";
/** the fallback locale, used when no available locale matches. */
export const baseLocale: Locale = "en";
/** locales provided by compiled resources. */
export const availableLocales: readonly Locale[] = ["en"];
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
