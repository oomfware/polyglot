import type { FunctionContext } from '../../index.ts';

export const relativetime = {
	format(
		value: number,
		options: { numeric?: 'always' | 'auto'; unit: Intl.RelativeTimeFormatUnit },
		{ locale }: FunctionContext,
	) {
		return new Intl.RelativeTimeFormat(locale, { numeric: options.numeric }).format(value, options.unit);
	},
};

// prefers the exact language tag, then its bare language.
export const dialect = {
	format(value: string) {
		return value;
	},
	select(value: string) {
		return [value, value.split('-')[0]];
	},
};

export const daypart = {
	select(hour: number) {
		return hour < 12 ? 'morning' : 'evening';
	},
};

const shout = {
	format(value: string, _options: object, { locale }: FunctionContext) {
		return value.toLocaleUpperCase(locale);
	},
};

export { shout as 'text:shout' };
