import { describe, expect, it } from 'vitest';

import {
	checkOptions,
	familyOf,
	formatterOptions,
	type InputOperand,
	type Operand,
	type ResolvedFunction,
	resolveOffset,
	type ResolvedOptions,
	resolvePluralSelector,
	UnsupportedError,
} from './functions.ts';

const fn = (name: string, options: Record<string, string> = {}): ResolvedFunction => ({
	type: 'function',
	name,
	options: Object.fromEntries(
		Object.entries(options).map(([key, value]): [string, Operand] => [key, { type: 'literal', value }]),
	),
});

const optionsOf = (name: string, options?: Record<string, string>): ResolvedOptions =>
	formatterOptions(fn(name, options));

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

describe('formatterOptions', () => {
	describe(':number', () => {
		it('has no options by default', () => {
			expect(optionsOf('number')).toEqual({});
		});

		it('parses every digit option to a number', () => {
			expect(optionsOf('number', { minimumFractionDigits: '2' })).toEqual({
				minimumFractionDigits: 2,
			});
			expect(optionsOf('number', { maximumFractionDigits: '0' })).toEqual({
				maximumFractionDigits: 0,
			});
			expect(optionsOf('number', { maximumSignificantDigits: '3', minimumSignificantDigits: '2' })).toEqual({
				maximumSignificantDigits: 3,
				minimumSignificantDigits: 2,
			});
			expect(optionsOf('number', { minimumIntegerDigits: '4' })).toEqual({
				minimumIntegerDigits: 4,
			});
			expect(optionsOf('number', { roundingIncrement: '5' })).toEqual({
				roundingIncrement: 5,
			});
		});

		it('keeps the string-valued options as strings', () => {
			expect(
				optionsOf('number', {
					roundingMode: 'halfUp',
					roundingPriority: 'morePrecision',
					signDisplay: 'always',
					trailingZeroDisplay: 'stripIfInteger',
				}),
			).toEqual({
				roundingMode: 'halfUp',
				roundingPriority: 'morePrecision',
				signDisplay: 'always',
				trailingZeroDisplay: 'stripIfInteger',
			});
		});

		it('collapses useGrouping=never to false but passes other values through', () => {
			expect(optionsOf('number', { useGrouping: 'never' })).toEqual({
				useGrouping: false,
			});
			expect(optionsOf('number', { useGrouping: 'always' })).toEqual({
				useGrouping: 'always',
			});
		});

		it('drops select from the formatter options', () => {
			expect(optionsOf('number', { select: 'ordinal' })).toEqual({});
		});

		it('rejects a non-integer digit option', () => {
			expect(() => optionsOf('number', { minimumFractionDigits: '-1' })).toThrow(UnsupportedError);
			expect(() => optionsOf('number', { minimumFractionDigits: '1.5' })).toThrow(UnsupportedError);
			expect(() => optionsOf('number', { minimumFractionDigits: 'abc' })).toThrow(UnsupportedError);
		});

		it('rejects a non-literal option value', () => {
			expect(() =>
				formatterOptions({
					type: 'function',
					name: 'number',
					options: { minimumFractionDigits: { type: 'variable', name: 'x' } },
				}),
			).toThrow(UnsupportedError);
		});
	});

	describe(':integer', () => {
		it('has no options by default', () => {
			expect(optionsOf('integer')).toEqual({});
		});

		it('honours the integer-specific options', () => {
			expect(
				optionsOf('integer', {
					maximumSignificantDigits: '3',
					minimumIntegerDigits: '2',
					signDisplay: 'always',
				}),
			).toEqual({ maximumSignificantDigits: 3, minimumIntegerDigits: 2, signDisplay: 'always' });
		});

		it('collapses useGrouping=never to false', () => {
			expect(optionsOf('integer', { useGrouping: 'never' })).toEqual({
				useGrouping: false,
			});
		});

		it('ignores inherited options that do not apply to integers', () => {
			expect(
				optionsOf('integer', {
					maximumFractionDigits: '2',
					minimumFractionDigits: '2',
					roundingMode: 'halfUp',
				}),
			).toEqual({});
		});

		it('drops select from the formatter options', () => {
			expect(optionsOf('integer', { select: 'ordinal' })).toEqual({});
		});
	});

	describe(':currency', () => {
		it('sets both fraction digit limits from fractionDigits', () => {
			expect(optionsOf('currency', { currency: 'EUR', fractionDigits: '0' })).toEqual({
				currency: 'EUR',
				maximumFractionDigits: 0,
				minimumFractionDigits: 0,
				style: 'currency',
			});
			expect(optionsOf('currency', { currency: 'EUR', fractionDigits: 'auto' })).toEqual({
				currency: 'EUR',
				style: 'currency',
			});
		});

		it('requires a currency', () => {
			expect(() => optionsOf('currency')).toThrow(':currency requires the option currency');
		});

		it('keeps a variable currency', () => {
			const currency: InputOperand = { type: 'variable', name: 'c' };
			expect(formatterOptions({ type: 'function', name: 'currency', options: { currency } })).toEqual({
				currency,
				style: 'currency',
			});
		});
	});

	describe(':unit', () => {
		it('requires a unit', () => {
			expect(() => optionsOf('unit')).toThrow(':unit requires the option unit');
		});
	});

	describe(':date', () => {
		it('defaults to a numeric year-month-day', () => {
			expect(optionsOf('date')).toEqual({ day: 'numeric', month: 'short', year: 'numeric' });
		});

		it('resolves each fields value', () => {
			expect(optionsOf('date', { fields: 'weekday' })).toEqual({ weekday: 'short' });
			expect(optionsOf('date', { fields: 'day-weekday' })).toEqual({
				day: 'numeric',
				weekday: 'short',
			});
			expect(optionsOf('date', { fields: 'month-day' })).toEqual({
				day: 'numeric',
				month: 'short',
			});
			expect(optionsOf('date', { fields: 'month-day-weekday' })).toEqual({
				day: 'numeric',
				month: 'short',
				weekday: 'short',
			});
			expect(optionsOf('date', { fields: 'year-month-day-weekday' })).toEqual({
				day: 'numeric',
				month: 'short',
				weekday: 'short',
				year: 'numeric',
			});
		});

		it('widens month and weekday for a long length', () => {
			expect(optionsOf('date', { fields: 'year-month-day-weekday', length: 'long' })).toEqual({
				day: 'numeric',
				month: 'long',
				weekday: 'long',
				year: 'numeric',
			});
		});

		it('narrows month to numeric for a short length', () => {
			expect(optionsOf('date', { fields: 'month-day', length: 'short' })).toEqual({
				day: 'numeric',
				month: 'numeric',
			});
		});

		it('keeps month short for a medium length', () => {
			expect(optionsOf('date', { fields: 'month-day-weekday', length: 'medium' })).toEqual({
				day: 'numeric',
				month: 'short',
				weekday: 'short',
			});
		});

		it('carries a calendar option through', () => {
			expect(optionsOf('date', { calendar: 'buddhist' })).toEqual({
				calendar: 'buddhist',
				day: 'numeric',
				month: 'short',
				year: 'numeric',
			});
		});

		it('ignores hour12 for a date', () => {
			expect(optionsOf('date', { hour12: 'true' })).toEqual({
				day: 'numeric',
				month: 'short',
				year: 'numeric',
			});
		});

		it('rejects an invalid fields or length', () => {
			expect(() => optionsOf('date', { fields: 'bogus' })).toThrow(UnsupportedError);
			expect(() => optionsOf('date', { length: 'bogus' })).toThrow(UnsupportedError);
		});
	});

	describe(':time', () => {
		it('defaults to a numeric hour and minute', () => {
			expect(optionsOf('time')).toEqual({ hour: 'numeric', minute: 'numeric' });
		});

		it('resolves each precision value', () => {
			expect(optionsOf('time', { precision: 'hour' })).toEqual({ hour: 'numeric' });
			expect(optionsOf('time', { precision: 'minute' })).toEqual({
				hour: 'numeric',
				minute: 'numeric',
			});
			expect(optionsOf('time', { precision: 'second' })).toEqual({
				hour: 'numeric',
				minute: 'numeric',
				second: 'numeric',
			});
		});

		it('honours hour12', () => {
			expect(optionsOf('time', { hour12: 'true' })).toEqual({
				hour: 'numeric',
				hour12: true,
				minute: 'numeric',
			});
			expect(optionsOf('time', { hour12: 'false' })).toEqual({
				hour: 'numeric',
				hour12: false,
				minute: 'numeric',
			});
		});

		it('resolves timeZoneStyle to timeZoneName', () => {
			expect(optionsOf('time', { timeZoneStyle: 'long' })).toEqual({
				hour: 'numeric',
				minute: 'numeric',
				timeZoneName: 'long',
			});
			expect(optionsOf('time', { timeZoneStyle: 'short' })).toEqual({
				hour: 'numeric',
				minute: 'numeric',
				timeZoneName: 'short',
			});
		});

		it('carries a fixed timeZone through but rejects timeZone=input', () => {
			expect(optionsOf('time', { timeZone: 'UTC' })).toEqual({
				hour: 'numeric',
				minute: 'numeric',
				timeZone: 'UTC',
			});
			expect(() => optionsOf('time', { timeZone: 'input' })).toThrow(UnsupportedError);
		});

		it('rejects an invalid precision or timeZoneStyle', () => {
			expect(() => optionsOf('time', { precision: 'bogus' })).toThrow(UnsupportedError);
			expect(() => optionsOf('time', { timeZoneStyle: 'bogus' })).toThrow(UnsupportedError);
		});
	});

	describe(':datetime', () => {
		it('defaults to year-month-day plus hour and minute', () => {
			expect(optionsOf('datetime')).toEqual({
				day: 'numeric',
				hour: 'numeric',
				minute: 'numeric',
				month: 'short',
				year: 'numeric',
			});
		});

		it('reads the date part from dateFields and dateLength', () => {
			expect(optionsOf('datetime', { dateFields: 'weekday', dateLength: 'long' })).toEqual({
				hour: 'numeric',
				minute: 'numeric',
				weekday: 'long',
			});
		});

		it('reads the time part from timePrecision', () => {
			expect(optionsOf('datetime', { timePrecision: 'second' })).toEqual({
				day: 'numeric',
				hour: 'numeric',
				minute: 'numeric',
				month: 'short',
				second: 'numeric',
				year: 'numeric',
			});
		});

		it('honours hour12 for a datetime', () => {
			expect(optionsOf('datetime', { hour12: 'false' })).toEqual({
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
		expect(resolvePluralSelector(fn('number'))).toMatchObject({ exactOnly: false, options: {} });
	});

	it('reads ordinal selection from select', () => {
		expect(resolvePluralSelector(fn('number', { select: 'ordinal' }))).toMatchObject({
			exactOnly: false,
			options: { type: 'ordinal' },
		});
	});

	it('treats select=plural as cardinal selection', () => {
		expect(resolvePluralSelector(fn('number', { select: 'plural' }))).toMatchObject({
			exactOnly: false,
			options: {},
		});
	});

	it('marks select=exact as exact-only', () => {
		expect(resolvePluralSelector(fn('number', { select: 'exact' }))).toMatchObject({
			exactOnly: true,
			options: {},
		});
	});

	it('needs no rounding options for :integer', () => {
		expect(resolvePluralSelector(fn('integer'))).toMatchObject({
			exactOnly: false,
			options: {},
		});
	});

	it('shares rounding options with the formatter', () => {
		expect(
			resolvePluralSelector(fn('number', { maximumFractionDigits: '0', roundingMode: 'floor' })).options,
		).toMatchObject({ maximumFractionDigits: 0, roundingMode: 'floor' });
	});

	it('propagates the digit options that steer plural category selection', () => {
		expect(resolvePluralSelector(fn('number', { minimumFractionDigits: '2' }))).toMatchObject({
			exactOnly: false,
			options: { minimumFractionDigits: 2 },
		});
	});

	it('scales :percent, which matches the displayed number', () => {
		expect(resolvePluralSelector(fn('percent')).scale).toBe(100);
		expect(resolvePluralSelector(fn('number')).scale).toBe(1);
	});

	it('rejects a function that cannot select numerically', () => {
		expect(() => resolvePluralSelector(fn('currency', { currency: 'EUR' }))).toThrow(UnsupportedError);
		expect(() => resolvePluralSelector(fn('string'))).toThrow(UnsupportedError);
		expect(() => resolvePluralSelector(fn('date'))).toThrow(UnsupportedError);
	});
});

describe('resolveOffset', () => {
	it('adds or subtracts an integer', () => {
		expect(resolveOffset(fn('offset', { add: '2' }))).toBe(2);
		expect(resolveOffset(fn('offset', { subtract: '1' }))).toBe(-1);
	});

	it('requires exactly one option', () => {
		expect(() => resolveOffset(fn('offset'))).toThrow(UnsupportedError);
		expect(() => resolveOffset(fn('offset', { add: '1', subtract: '1' }))).toThrow(UnsupportedError);
	});
});
