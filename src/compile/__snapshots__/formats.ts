// @ts-nocheck

// ===== messages/clock.ts =====

import _i0 from '../intl/datetime/en_565n87.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const clock = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { clock as "clock" };

// ===== messages/day.ts =====

import _i0 from '../intl/datetime/en_1ystg23.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const day = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { day as "day" };

// ===== messages/longdate.ts =====

import _i0 from '../intl/datetime/en_1fgsam7.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const longdate = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { longdate as "longdate" };

// ===== messages/plain.ts =====

import _i0 from '../intl/number/en_2dsdmx.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const plain = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_n)}`;
};
export { plain as "plain" };

// ===== messages/rank.ts =====

import _i0 from '../intl/plural/en_1o8i3gp.ts';
import _i1 from '../intl/number/en_1a0wu7q.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const rank = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	switch (_i0.value.select(_v_n)) {
		case "one": {
			return `${_i1.value.format(_v_n)}st`;
		}
		case "two": {
			return `${_i1.value.format(_v_n)}nd`;
		}
		case "few": {
			return `${_i1.value.format(_v_n)}rd`;
		}
	}
	return `${_i1.value.format(_v_n)}th`;
};
export { rank as "rank" };

// ===== messages/rounded.ts =====

import _i0 from '../intl/number/en_1vhykit.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const rounded = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_n)}`;
};
export { rounded as "rounded" };

// ===== messages/seconds.ts =====

import _i0 from '../intl/datetime/en_h2644f.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const seconds = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { seconds as "seconds" };

// ===== messages/signed.ts =====

import _i0 from '../intl/number/en_sae7o5.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const signed = ({ n: _v_n }: { n: number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_n)}`;
};
export { signed as "signed" };

// ===== messages/stamp.ts =====

import _i0 from '../intl/datetime/en_52stkh.ts';
import type { MessageOptions } from '@oomfware/polyglot';

const stamp = ({ d: _v_d }: { d: Date | number }, options?: MessageOptions): string => {
	return `${_i0.value.format(_v_d)}`;
};
export { stamp as "stamp" };

// ===== intl/datetime/en_565n87.ts =====

import { lazy, dateTimeFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => dateTimeFormat(
	"en",
	{ hour: "numeric", minute: "numeric" }
));

// ===== intl/datetime/en_1ystg23.ts =====

import { lazy, dateTimeFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => dateTimeFormat(
	"en",
	{ day: "numeric", month: "short", year: "numeric" }
));

// ===== intl/datetime/en_1fgsam7.ts =====

import { lazy, dateTimeFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => dateTimeFormat(
	"en",
	{ day: "numeric", month: "long", weekday: "long", year: "numeric" }
));

// ===== intl/number/en_2dsdmx.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => numberFormat(
	"en",
	{ style: "decimal", useGrouping: false }
));

// ===== intl/plural/en_1o8i3gp.ts =====

import { lazy, pluralRules } from '@oomfware/polyglot/runtime';

export default lazy(() => pluralRules("en", { type: "ordinal" }));

// ===== intl/number/en_1a0wu7q.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => numberFormat("en", { style: "decimal" }));

// ===== intl/number/en_1vhykit.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => numberFormat(
	"en",
	{ maximumFractionDigits: 0, style: "decimal" }
));

// ===== intl/datetime/en_h2644f.ts =====

import { lazy, dateTimeFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => dateTimeFormat(
	"en",
	{ hour: "numeric", minute: "numeric", second: "numeric" }
));

// ===== intl/number/en_sae7o5.ts =====

import { lazy, numberFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => numberFormat(
	"en",
	{ signDisplay: "always", style: "decimal" }
));

// ===== intl/datetime/en_52stkh.ts =====

import { lazy, dateTimeFormat } from '@oomfware/polyglot/runtime';

export default lazy(() => dateTimeFormat(
	"en",
	{
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
		month: "short",
		year: "numeric"
	}
));

// ===== messages/_index.ts =====

export { "clock" } from './clock.ts';
export { "day" } from './day.ts';
export { "longdate" } from './longdate.ts';
export { "plain" } from './plain.ts';
export { "rank" } from './rank.ts';
export { "rounded" } from './rounded.ts';
export { "seconds" } from './seconds.ts';
export { "signed" } from './signed.ts';
export { "stamp" } from './stamp.ts';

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
