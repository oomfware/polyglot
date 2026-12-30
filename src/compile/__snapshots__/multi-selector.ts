// @ts-nocheck

// ===== messages/cell.ts =====

import _i0 from '../intl/number/en_1ur2qpd.ts';
import { type MessageOptions } from '../runtime.ts';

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
import { type MessageOptions } from '../runtime.ts';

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

/** a locale provided by the compiled resources. */
export type Locale = "en";

/** per-call options accepted by every message function. */
export interface MessageOptions {
	/** locale for this call instead of the active one. */
	locale?: Locale;
}
/** the locale whose messages the others fall back to. */
export const baseLocale: Locale = "en";
/** locales provided by the compiled resources. */
export const availableLocales: readonly Locale[] = ["en"];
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
