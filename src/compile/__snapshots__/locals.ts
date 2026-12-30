// @ts-nocheck

// ===== messages/balance.ts =====

import _i0 from '../intl/number/en_1icb3w0.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_balance = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	return `Balance: ${_i0.value.format(_v_amount)} (pending ${_i0.value.format(_v_amount)})`;
};
export { _m_balance as "balance" };

// ===== messages/greeting.ts =====

import type { MessageOptions } from '../runtime.ts';

const _m_greeting = (
	{ name: _v_name }: { name: string },
	options?: MessageOptions
): string => {
	return `Hi ${_v_name}, welcome back ${_v_name}!`;
};
export { _m_greeting as "greeting" };

// ===== messages/likes.ts =====

import _i0 from '../intl/plural/en_1aobjfs.ts';
import _i1 from '../intl/number/en_1aobjfs.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_likes = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	const _p0 = _i0.value.select(_v_count);
	if (_p0 === "one") {
		return `${_i1.value.format(Math.round(_v_count))} like`;
	}
	return `${_i1.value.format(Math.round(_v_count))} likes`;
};
export { _m_likes as "likes" };

// ===== messages/requests.ts =====

import _i0 from '../intl/plural/en_1aobjfs.ts';
import _i1 from '../intl/number/en_1aobjfs.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_requests = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	const _s0 = _v_count;
	const _p1 = _i0.value.select(_v_count);
	if (_s0 === 0) {
		return "No requests";
	}
	if (_p1 === "one") {
		return `${_i1.value.format(_v_count)} request`;
	}
	return `${_i1.value.format(_v_count)} requests`;
};
export { _m_requests as "requests" };

// ===== messages/rounded.ts =====

import _i0 from '../intl/number/en_1icb3w0.ts';
import _i1 from '../intl/number/en_1aobjfs.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_rounded = (
	{ value: _v_value }: { value: number },
	options?: MessageOptions
): string => {
	return `${_i0.value.format(_v_value)} is about ${_i1.value.format(Math.round(_v_value))}`;
};
export { _m_rounded as "rounded" };

// ===== intl/number/en_1icb3w0.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat(
	"en",
	{ minimumFractionDigits: 2 }
));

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

export { "balance" } from './messages/balance.ts';
export { "greeting" } from './messages/greeting.ts';
export { "likes" } from './messages/likes.ts';
export { "requests" } from './messages/requests.ts';
export { "rounded" } from './messages/rounded.ts';
