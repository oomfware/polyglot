import { describe, expect, it } from 'vitest';

import type { Mf2 } from '../message/parse.ts';

import {
	checkOptions,
	familyOf,
	resolveFormatter,
	type ResolvedOptions,
	resolvePluralSelector,
	UnsupportedError,
} from './functions.ts';

const fn = (name: string, options?: Record<string, string>): Mf2.FunctionRef => ({
	type: 'function',
	name,
	options:
		options &&
		Object.fromEntries(
			Object.entries(options).map(([key, value]): [string, Mf2.Literal] => [key, { type: 'literal', value }]),
		),
});

const formatterOptions = (name: string, options?: Record<string, string>): ResolvedOptions => {
	const resolved = resolveFormatter(fn(name, options));
	if (resolved === 'string') {
		throw new Error('expected a formatter, got plain stringification');
	}
	return resolved.options;
};

describe('familyOf', () => {
	it('maps the date/time functions to the datetime family', () => {
		expect(familyOf('date')).toBe('datetime');
		expect(familyOf('datetime')).toBe('datetime');
		expect(familyOf('time')).toBe('datetime');
	});

	it('maps the numeric functions to the number family', () => {
		expect(familyOf('integer')).toBe('number');
		expect(familyOf('number')).toBe('number');
	});

	it('maps :string to plain stringification', () => {
		expect(familyOf('string')).toBe('string');
	});

	it('maps any other function to the custom family', () => {
		expect(familyOf('relativetime')).toBe('custom');
	});
});

describe('checkOptions', () => {
	it('accepts an option of a built-in function', () => {
		expect(() => checkOptions(fn('number', { minimumFractionDigits: '2' }))).not.toThrow();
	});

	it('rejects an option the function does not have', () => {
		expect(() => checkOptions(fn('number', { minimumFractionDigit: '2' }))).toThrow(
			':number has no option minimumFractionDigit',
		);
		expect(() => checkOptions(fn('integer', { minimumFractionDigits: '2' }))).toThrow(UnsupportedError);
		expect(() => checkOptions(fn('date', { dateLength: 'long' }))).toThrow(UnsupportedError);
	});

	it('leaves the options of custom functions alone', () => {
		expect(() => checkOptions(fn('custom', { anything: '1' }))).not.toThrow();
	});
});

describe('resolveFormatter', () => {
	it('resolves :string to plain stringification', () => {
		expect(resolveFormatter(fn('string'))).toBe('string');
	});

	describe(':number', () => {
		it('defaults to a decimal style with no other options', () => {
			expect(formatterOptions('number')).toEqual({ style: 'decimal' });
		});

		it('parses every digit option to a number', () => {
			expect(formatterOptions('number', { minimumFractionDigits: '2' })).toEqual({
				minimumFractionDigits: 2,
				style: 'decimal',
			});
			expect(formatterOptions('number', { maximumFractionDigits: '0' })).toEqual({
				maximumFractionDigits: 0,
				style: 'decimal',
			});
			expect(
				formatterOptions('number', { maximumSignificantDigits: '3', minimumSignificantDigits: '2' }),
			).toEqual({ maximumSignificantDigits: 3, minimumSignificantDigits: 2, style: 'decimal' });
			expect(formatterOptions('number', { minimumIntegerDigits: '4' })).toEqual({
				minimumIntegerDigits: 4,
				style: 'decimal',
			});
			expect(formatterOptions('number', { roundingIncrement: '5' })).toEqual({
				roundingIncrement: 5,
				style: 'decimal',
			});
		});

		it('keeps the string-valued options as strings', () => {
			expect(
				formatterOptions('number', {
					roundingMode: 'halfUp',
					roundingPriority: 'morePrecision',
					signDisplay: 'always',
					trailingZeroDisplay: 'stripIfInteger',
				}),
			).toEqual({
				roundingMode: 'halfUp',
				roundingPriority: 'morePrecision',
				signDisplay: 'always',
				style: 'decimal',
				trailingZeroDisplay: 'stripIfInteger',
			});
		});

		it('collapses useGrouping=never to false but passes other values through', () => {
			expect(formatterOptions('number', { useGrouping: 'never' })).toEqual({
				style: 'decimal',
				useGrouping: false,
			});
			expect(formatterOptions('number', { useGrouping: 'always' })).toEqual({
				style: 'decimal',
				useGrouping: 'always',
			});
		});

		it('drops select from the formatter options', () => {
			expect(formatterOptions('number', { select: 'ordinal' })).toEqual({ style: 'decimal' });
		});

		it('rejects a non-integer digit option', () => {
			expect(() => formatterOptions('number', { minimumFractionDigits: '-1' })).toThrow(UnsupportedError);
			expect(() => formatterOptions('number', { minimumFractionDigits: '1.5' })).toThrow(UnsupportedError);
			expect(() => formatterOptions('number', { minimumFractionDigits: 'abc' })).toThrow(UnsupportedError);
		});

		it('rejects a non-literal option value', () => {
			expect(() =>
				resolveFormatter({
					type: 'function',
					name: 'number',
					options: { minimumFractionDigits: { type: 'variable', name: 'x' } },
				}),
			).toThrow(UnsupportedError);
		});
	});

	describe(':integer', () => {
		const INTEGER = { maximumFractionDigits: 0, roundingMode: 'halfCeil', style: 'decimal' };

		it('defaults to a zero-fraction decimal style rounding half up', () => {
			expect(formatterOptions('integer')).toEqual(INTEGER);
		});

		it('honours the integer-specific options', () => {
			expect(
				formatterOptions('integer', {
					maximumSignificantDigits: '3',
					minimumIntegerDigits: '2',
					signDisplay: 'always',
				}),
			).toEqual({ ...INTEGER, maximumSignificantDigits: 3, minimumIntegerDigits: 2, signDisplay: 'always' });
		});

		it('collapses useGrouping=never to false', () => {
			expect(formatterOptions('integer', { useGrouping: 'never' })).toEqual({
				...INTEGER,
				useGrouping: false,
			});
		});

		it('ignores options that do not apply to integers', () => {
			expect(
				formatterOptions('integer', {
					maximumFractionDigits: '2',
					minimumFractionDigits: '2',
					roundingMode: 'halfUp',
				}),
			).toEqual(INTEGER);
		});

		it('drops select from the formatter options', () => {
			expect(formatterOptions('integer', { select: 'ordinal' })).toEqual(INTEGER);
		});
	});

	describe(':date', () => {
		it('defaults to a numeric year-month-day', () => {
			expect(formatterOptions('date')).toEqual({ day: 'numeric', month: 'short', year: 'numeric' });
		});

		it('resolves each fields value', () => {
			expect(formatterOptions('date', { fields: 'weekday' })).toEqual({ weekday: 'short' });
			expect(formatterOptions('date', { fields: 'day-weekday' })).toEqual({
				day: 'numeric',
				weekday: 'short',
			});
			expect(formatterOptions('date', { fields: 'month-day' })).toEqual({
				day: 'numeric',
				month: 'short',
			});
			expect(formatterOptions('date', { fields: 'month-day-weekday' })).toEqual({
				day: 'numeric',
				month: 'short',
				weekday: 'short',
			});
			expect(formatterOptions('date', { fields: 'year-month-day-weekday' })).toEqual({
				day: 'numeric',
				month: 'short',
				weekday: 'short',
				year: 'numeric',
			});
		});

		it('widens month and weekday for a long length', () => {
			expect(formatterOptions('date', { fields: 'year-month-day-weekday', length: 'long' })).toEqual({
				day: 'numeric',
				month: 'long',
				weekday: 'long',
				year: 'numeric',
			});
		});

		it('narrows month to numeric for a short length', () => {
			expect(formatterOptions('date', { fields: 'month-day', length: 'short' })).toEqual({
				day: 'numeric',
				month: 'numeric',
			});
		});

		it('keeps month short for a medium length', () => {
			expect(formatterOptions('date', { fields: 'month-day-weekday', length: 'medium' })).toEqual({
				day: 'numeric',
				month: 'short',
				weekday: 'short',
			});
		});

		it('carries a calendar option through', () => {
			expect(formatterOptions('date', { calendar: 'buddhist' })).toEqual({
				calendar: 'buddhist',
				day: 'numeric',
				month: 'short',
				year: 'numeric',
			});
		});

		it('ignores hour12 for a date', () => {
			expect(formatterOptions('date', { hour12: 'true' })).toEqual({
				day: 'numeric',
				month: 'short',
				year: 'numeric',
			});
		});

		it('rejects an invalid fields or length', () => {
			expect(() => formatterOptions('date', { fields: 'bogus' })).toThrow(UnsupportedError);
			expect(() => formatterOptions('date', { length: 'bogus' })).toThrow(UnsupportedError);
		});
	});

	describe(':time', () => {
		it('defaults to a numeric hour and minute', () => {
			expect(formatterOptions('time')).toEqual({ hour: 'numeric', minute: 'numeric' });
		});

		it('resolves each precision value', () => {
			expect(formatterOptions('time', { precision: 'hour' })).toEqual({ hour: 'numeric' });
			expect(formatterOptions('time', { precision: 'minute' })).toEqual({
				hour: 'numeric',
				minute: 'numeric',
			});
			expect(formatterOptions('time', { precision: 'second' })).toEqual({
				hour: 'numeric',
				minute: 'numeric',
				second: 'numeric',
			});
		});

		it('honours hour12', () => {
			expect(formatterOptions('time', { hour12: 'true' })).toEqual({
				hour: 'numeric',
				hour12: true,
				minute: 'numeric',
			});
			expect(formatterOptions('time', { hour12: 'false' })).toEqual({
				hour: 'numeric',
				hour12: false,
				minute: 'numeric',
			});
		});

		it('resolves timeZoneStyle to timeZoneName', () => {
			expect(formatterOptions('time', { timeZoneStyle: 'long' })).toEqual({
				hour: 'numeric',
				minute: 'numeric',
				timeZoneName: 'long',
			});
			expect(formatterOptions('time', { timeZoneStyle: 'short' })).toEqual({
				hour: 'numeric',
				minute: 'numeric',
				timeZoneName: 'short',
			});
		});

		it('carries a fixed timeZone through but rejects timeZone=input', () => {
			expect(formatterOptions('time', { timeZone: 'UTC' })).toEqual({
				hour: 'numeric',
				minute: 'numeric',
				timeZone: 'UTC',
			});
			expect(() => formatterOptions('time', { timeZone: 'input' })).toThrow(UnsupportedError);
		});

		it('rejects an invalid precision or timeZoneStyle', () => {
			expect(() => formatterOptions('time', { precision: 'bogus' })).toThrow(UnsupportedError);
			expect(() => formatterOptions('time', { timeZoneStyle: 'bogus' })).toThrow(UnsupportedError);
		});
	});

	describe(':datetime', () => {
		it('defaults to year-month-day plus hour and minute', () => {
			expect(formatterOptions('datetime')).toEqual({
				day: 'numeric',
				hour: 'numeric',
				minute: 'numeric',
				month: 'short',
				year: 'numeric',
			});
		});

		it('reads the date part from dateFields and dateLength', () => {
			expect(formatterOptions('datetime', { dateFields: 'weekday', dateLength: 'long' })).toEqual({
				hour: 'numeric',
				minute: 'numeric',
				weekday: 'long',
			});
		});

		it('reads the time part from timePrecision', () => {
			expect(formatterOptions('datetime', { timePrecision: 'second' })).toEqual({
				day: 'numeric',
				hour: 'numeric',
				minute: 'numeric',
				month: 'short',
				second: 'numeric',
				year: 'numeric',
			});
		});

		it('honours hour12 for a datetime', () => {
			expect(formatterOptions('datetime', { hour12: 'false' })).toEqual({
				day: 'numeric',
				hour: 'numeric',
				hour12: false,
				minute: 'numeric',
				month: 'short',
				year: 'numeric',
			});
		});
	});
});

describe('resolvePluralSelector', () => {
	it('defaults :number to cardinal selection across categories', () => {
		expect(resolvePluralSelector(fn('number'))).toEqual({ exactOnly: false, options: { type: 'cardinal' } });
	});

	it('reads ordinal selection from select', () => {
		expect(resolvePluralSelector(fn('number', { select: 'ordinal' }))).toEqual({
			exactOnly: false,
			options: { type: 'ordinal' },
		});
	});

	it('treats select=plural as cardinal selection', () => {
		expect(resolvePluralSelector(fn('number', { select: 'plural' }))).toEqual({
			exactOnly: false,
			options: { type: 'cardinal' },
		});
	});

	it('marks select=exact as exact-only with a valid fallback type', () => {
		expect(resolvePluralSelector(fn('number', { select: 'exact' }))).toEqual({
			exactOnly: true,
			options: { type: 'cardinal' },
		});
	});

	it('forces a zero-fraction cardinal selector for :integer', () => {
		expect(resolvePluralSelector(fn('integer'))).toEqual({
			exactOnly: false,
			options: { maximumFractionDigits: 0, roundingMode: 'halfCeil', type: 'cardinal' },
		});
	});

	it('shares rounding options with the formatter', () => {
		expect(
			resolvePluralSelector(fn('number', { maximumFractionDigits: '0', roundingMode: 'floor' })).options,
		).toEqual({ maximumFractionDigits: 0, roundingMode: 'floor', type: 'cardinal' });
	});

	it('propagates the digit options that steer plural category selection', () => {
		expect(resolvePluralSelector(fn('number', { minimumFractionDigits: '2' }))).toEqual({
			exactOnly: false,
			options: { minimumFractionDigits: 2, type: 'cardinal' },
		});
	});

	it('rejects a function that cannot select numerically', () => {
		expect(() => resolvePluralSelector(fn('string'))).toThrow(UnsupportedError);
		expect(() => resolvePluralSelector(fn('date'))).toThrow(UnsupportedError);
	});
});
