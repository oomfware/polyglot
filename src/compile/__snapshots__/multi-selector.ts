// @ts-nocheck

// ===== messages/cell.ts =====

import _i0 from '../intl/number/en_1vhykit.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const cell = (
	{ column: _v_column, row: _v_row }: { column: number; row: number },
	options?: MessageOptions
): string => {
	switch (_v_row) {
		case 1: {
			switch (_v_column) {
				case 1: {
					return "the origin";
				}
			}
			break;
		}
	}
	return `row ${_i0.value.format(_v_row)}, column ${_i0.value.format(_v_column)}`;
};
export { cell as "cell" };

// ===== messages/tasks.ts =====

import _i0 from '../intl/plural/en_1ms1xky.ts';
import _i1 from '../intl/number/en_1vhykit.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const tasks = (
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
export { tasks as "tasks" };

// ===== intl/number/en_1vhykit.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => numberFormat(
	"en",
	{ maximumFractionDigits: 0, style: "decimal" }
));

// ===== intl/plural/en_1ms1xky.ts =====

import { lazy, pluralRules } from '@oomfware/polyglot/runtime';

export default lazy(() => pluralRules(
	"en",
	{ maximumFractionDigits: 0, type: "cardinal" }
));

// ===== messages/_index.ts =====

export { "cell" } from './cell.ts';
export { "tasks" } from './tasks.ts';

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
