import { defineFunction } from '../../index.ts';

export const relativetime = defineFunction({
	format(
		value: number,
		options: { numeric?: 'always' | 'auto'; unit: Intl.RelativeTimeFormatUnit },
		{ locale },
	) {
		return new Intl.RelativeTimeFormat(locale, { numeric: options.numeric }).format(value, options.unit);
	},
});

// prefers the exact language tag, then its bare language.
export const dialect = defineFunction({
	format(value: string) {
		return value;
	},
	select(value: string) {
		return [value, value.split('-')[0]];
	},
});

export const daypart = defineFunction({
	select(hour: number) {
		return hour < 12 ? 'morning' : 'evening';
	},
});

const shout = defineFunction({
	format(value: string, _options, { locale }) {
		return value.toLocaleUpperCase(locale);
	},
});

export { shout as 'text:shout' };
