// @ts-nocheck

// ===== messages/clock.ts =====

import _i0 from '../intl/datetime/en_565n87.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_clock = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_clock as "clock" };

// ===== messages/day.ts =====

import _i0 from '../intl/datetime/en_1ystg23.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_day = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_day as "day" };

// ===== messages/longdate.ts =====

import _i0 from '../intl/datetime/en_1fgsam7.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_longdate = (
	{ d: _v_d }: { d: Date | number },
	options?: MessageOptions
): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_longdate as "longdate" };

// ===== messages/plain.ts =====

import _i0 from '../intl/number/en_1altynl.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_plain = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_n)}`;
};
export { _m_plain as "plain" };

// ===== messages/rank.ts =====

import _i0 from '../intl/plural/en_1o8i3gp.ts';
import _i1 from '../intl/number/en_1aobjfs.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_rank = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	const _p0 = _i0.value.select(_v_n);
	if (_p0 === "one") {
		return `${_i1.value.format(_v_n)}st`;
	}
	if (_p0 === "two") {
		return `${_i1.value.format(_v_n)}nd`;
	}
	if (_p0 === "few") {
		return `${_i1.value.format(_v_n)}rd`;
	}
	return `${_i1.value.format(_v_n)}th`;
};
export { _m_rank as "rank" };

// ===== messages/rounded.ts =====

import _i0 from '../intl/number/en_3vgp0u.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_rounded = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_n)}`;
};
export { _m_rounded as "rounded" };

// ===== messages/seconds.ts =====

import _i0 from '../intl/datetime/en_h2644f.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_seconds = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_seconds as "seconds" };

// ===== messages/signed.ts =====

import _i0 from '../intl/number/en_b1jvlw.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_signed = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_n)}`;
};
export { _m_signed as "signed" };

// ===== messages/stamp.ts =====

import _i0 from '../intl/datetime/en_52stkh.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_stamp = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { _m_stamp as "stamp" };

// ===== intl/datetime/en_565n87.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.DateTimeFormat(
	"en",
	{ hour: "numeric", minute: "numeric" }
));

// ===== intl/datetime/en_1ystg23.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.DateTimeFormat(
	"en",
	{ day: "numeric", month: "short", year: "numeric" }
));

// ===== intl/datetime/en_1fgsam7.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.DateTimeFormat(
	"en",
	{ day: "numeric", month: "long", weekday: "long", year: "numeric" }
));

// ===== intl/number/en_1altynl.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat(
	"en",
	{ useGrouping: false }
));

// ===== intl/plural/en_1o8i3gp.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.PluralRules(
	"en",
	{ type: "ordinal" } as Intl.PluralRulesOptions
));

// ===== intl/number/en_1aobjfs.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat("en", {}));

// ===== intl/number/en_3vgp0u.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat(
	"en",
	{ maximumFractionDigits: 0 }
));

// ===== intl/datetime/en_h2644f.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.DateTimeFormat(
	"en",
	{ hour: "numeric", minute: "numeric", second: "numeric" }
));

// ===== intl/number/en_b1jvlw.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat(
	"en",
	{ signDisplay: "always" }
));

// ===== intl/datetime/en_52stkh.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.DateTimeFormat(
	"en",
	{
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
		month: "short",
		year: "numeric"
	}
));

// ===== _messages.ts =====

export { "clock" } from './messages/clock.ts';
export { "day" } from './messages/day.ts';
export { "longdate" } from './messages/longdate.ts';
export { "plain" } from './messages/plain.ts';
export { "rank" } from './messages/rank.ts';
export { "rounded" } from './messages/rounded.ts';
export { "seconds" } from './messages/seconds.ts';
export { "signed" } from './messages/signed.ts';
export { "stamp" } from './messages/stamp.ts';
