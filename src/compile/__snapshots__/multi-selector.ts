// @ts-nocheck

// ===== messages/cell.ts =====

import _i0 from '../intl/number/en_1aobjfs.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_cell = (
	{ column: _v_column, row: _v_row }: { column: number; row: number },
	options?: MessageOptions
): string => {
	const _s0 = Math.round(_v_row);
	const _s1 = Math.round(_v_column);
	if (_s0 === 1 && _s1 === 1) {
		return "the origin";
	}
	return `row ${_i0.value.format(Math.round(_v_row))}, column ${_i0.value.format(Math.round(_v_column))}`;
};
export { _m_cell as "cell" };

// ===== messages/tasks.ts =====

import _i0 from '../intl/plural/en_1aobjfs.ts';
import _i1 from '../intl/number/en_1aobjfs.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_tasks = (
	{ count: _v_count, role: _v_role }: {
		count: number;
		role: "admin" | (string & {})
	},
	options?: MessageOptions
): string => {
	const _s0 = String(_v_role).normalize();
	const _p1 = _i0.value.select(Math.round(_v_count));
	if (_s0 === "admin" && _p1 === "one") {
		return `You have ${_i1.value.format(Math.round(_v_count))} admin task.`;
	}
	if (_s0 === "admin") {
		return `You have ${_i1.value.format(Math.round(_v_count))} admin tasks.`;
	}
	if (_p1 === "one") {
		return `You have ${_i1.value.format(Math.round(_v_count))} task.`;
	}
	return `You have ${_i1.value.format(Math.round(_v_count))} tasks.`;
};
export { _m_tasks as "tasks" };

// ===== intl/number/en_1aobjfs.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat("en", {}));

// ===== intl/plural/en_1aobjfs.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.PluralRules(
	"en",
	{} as Intl.PluralRulesOptions
));

// ===== _messages.ts =====

export { "cell" } from './messages/cell.ts';
export { "tasks" } from './messages/tasks.ts';
