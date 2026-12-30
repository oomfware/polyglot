// @ts-nocheck

// ===== messages/unread.ts =====

import _i0 from '../intl/plural/en_1aobjfs.ts';
import _i1 from '../intl/number/en_1aobjfs.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_unread = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	const _s0 = Math.round(_v_count);
	const _p0 = _i0.value.select(_s0);
	if (_s0 === 0) {
		return "No new messages.";
	}
	if (_p0 === "one") {
		return `You have ${_i1.value.format(Math.round(_v_count))} new message.`;
	}
	return `You have ${_i1.value.format(Math.round(_v_count))} new messages.`;
};
export { _m_unread as "unread" };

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

export { "unread" } from './messages/unread.ts';
