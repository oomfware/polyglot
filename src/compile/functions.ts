import type { Mf2 } from '../message/parse.ts';

// defaults mirror `messageformat`'s default function registry.

/** thrown for unsupported MF2 functions or options. */
export class UnsupportedError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'UnsupportedError';
	}
}

export type Family = 'datetime' | 'number';

export type ResolvedOptions = Record<string, boolean | number | string>;

const INTEGER_NUMERIC_OPTIONS = new Set(['maximumSignificantDigits', 'minimumIntegerDigits']);
const INTEGER_STRING_OPTIONS = new Set(['select', 'signDisplay', 'useGrouping']);
const NUMBER_DIGIT_OPTIONS = new Set([
	'maximumFractionDigits',
	'maximumSignificantDigits',
	'minimumFractionDigits',
	'minimumIntegerDigits',
	'minimumSignificantDigits',
	'roundingIncrement',
]);
const NUMBER_STRING_OPTIONS = new Set([
	'roundingMode',
	'roundingPriority',
	'select',
	'signDisplay',
	'trailingZeroDisplay',
	'useGrouping',
]);
const DATE_FIELDS = new Set([
	'day-weekday',
	'month-day',
	'month-day-weekday',
	'weekday',
	'year-month-day',
	'year-month-day-weekday',
]);
const DATE_LENGTHS = new Set(['long', 'medium', 'short']);
const TIME_PRECISIONS = new Set(['hour', 'minute', 'second']);
const TIME_ZONE_STYLES = new Set(['long', 'short']);

// shared formatters require static options.
const literal = (name: string, value: Mf2.Literal | Mf2.VariableRef): string => {
	if (value.type !== 'literal') {
		throw new UnsupportedError(`option ${name} must be a literal value, not a variable`);
	}
	return value.value;
};

const positiveInteger = (name: string, raw: string): number => {
	if (!/^(?:0|[1-9][0-9]*)$/.test(raw)) {
		throw new UnsupportedError(`option ${name} must be a non-negative integer`);
	}
	return Number(raw);
};

const enumerated = (name: string, raw: string, allowed: Set<string>): string => {
	if (!allowed.has(raw)) {
		throw new UnsupportedError(`invalid value ${raw} for option ${name}`);
	}
	return raw;
};

const numberOptions = (fn: Mf2.FunctionRef): ResolvedOptions => {
	const isInteger = fn.name === 'integer';
	const options: ResolvedOptions = isInteger
		? { maximumFractionDigits: 0, style: 'decimal' }
		: { style: 'decimal' };
	const numeric = isInteger ? INTEGER_NUMERIC_OPTIONS : NUMBER_DIGIT_OPTIONS;
	const strings = isInteger ? INTEGER_STRING_OPTIONS : NUMBER_STRING_OPTIONS;
	for (const [name, value] of Object.entries(fn.options ?? {})) {
		const raw = literal(name, value);
		if (numeric.has(name)) {
			options[name] = positiveInteger(name, raw);
		} else if (strings.has(name)) {
			options[name] = raw;
		}
	}
	if (options.useGrouping === 'never') {
		options.useGrouping = false;
	}
	return options;
};

const dateTimeOptions = (fn: Mf2.FunctionRef): ResolvedOptions => {
	const kind = fn.name;
	const options: ResolvedOptions = {};
	const opt = (name: string): string | undefined => {
		const value = fn.options?.[name];
		return value === undefined ? undefined : literal(name, value);
	};

	const calendar = opt('calendar');
	if (calendar !== undefined) {
		options.calendar = calendar;
	}
	const hour12 = opt('hour12');
	if (hour12 !== undefined && kind !== 'date') {
		options.hour12 = hour12 === 'true';
	}
	const timeZone = opt('timeZone');
	if (timeZone === 'input') {
		throw new UnsupportedError('timeZone=input is not supported (no operand metadata at compile time)');
	}
	if (timeZone !== undefined) {
		options.timeZone = timeZone;
	}

	if (kind !== 'time') {
		const fields = enumerated(
			'fields',
			opt(kind === 'date' ? 'fields' : 'dateFields') ?? 'year-month-day',
			DATE_FIELDS,
		).split('-');
		const length = opt(kind === 'date' ? 'length' : 'dateLength');
		if (length !== undefined) {
			enumerated('length', length, DATE_LENGTHS);
		}
		if (fields.includes('year')) {
			options.year = 'numeric';
		}
		if (fields.includes('month')) {
			options.month = length === 'long' ? 'long' : length === 'short' ? 'numeric' : 'short';
		}
		if (fields.includes('day')) {
			options.day = 'numeric';
		}
		if (fields.includes('weekday')) {
			options.weekday = length === 'long' ? 'long' : 'short';
		}
	}

	if (kind !== 'date') {
		const precision = opt(kind === 'time' ? 'precision' : 'timePrecision');
		switch (precision === undefined ? undefined : enumerated('precision', precision, TIME_PRECISIONS)) {
			case 'hour': {
				options.hour = 'numeric';
				break;
			}
			case 'second': {
				options.hour = 'numeric';
				options.minute = 'numeric';
				options.second = 'numeric';
				break;
			}
			default: {
				options.hour = 'numeric';
				options.minute = 'numeric';
			}
		}
		const zoneStyle = opt('timeZoneStyle');
		if (zoneStyle !== undefined) {
			options.timeZoneName = enumerated('timeZoneStyle', zoneStyle, TIME_ZONE_STYLES);
		}
	}

	return options;
};

export const familyOf = (name: string): Family | 'custom' | 'string' => {
	switch (name) {
		case 'date':
		case 'datetime':
		case 'time': {
			return 'datetime';
		}
		case 'integer':
		case 'number': {
			return 'number';
		}
		case 'string': {
			return 'string';
		}
		default: {
			return 'custom';
		}
	}
};

export const resolveFormatter = (
	fn: Mf2.FunctionRef,
): { family: Family; options: ResolvedOptions } | 'string' => {
	const family = familyOf(fn.name);
	if (family === 'custom') {
		throw new UnsupportedError(`:${fn.name} has no built-in formatter`);
	}
	if (family === 'string') {
		return 'string';
	}
	if (family === 'datetime') {
		return { family, options: dateTimeOptions(fn) };
	}
	const options = numberOptions(fn);
	// `select` affects plural matching, not number formatting.
	delete options.select;
	return { family, options };
};

export interface PluralSelector {
	exactOnly: boolean;
	options: ResolvedOptions;
}

export const resolvePluralSelector = (fn: Mf2.FunctionRef): PluralSelector => {
	if (fn.name !== 'integer' && fn.name !== 'number') {
		throw new UnsupportedError(`:${fn.name} cannot be used as a numeric selector`);
	}
	const number = numberOptions(fn);
	// exact matching does not use plural rules but still needs valid options.
	const options: ResolvedOptions = { type: number.select === 'ordinal' ? 'ordinal' : 'cardinal' };
	for (const name of NUMBER_DIGIT_OPTIONS) {
		const value = number[name];
		if (value !== undefined) {
			options[name] = value;
		}
	}
	if (fn.name === 'integer') {
		options.maximumFractionDigits = 0;
	}
	return { exactOnly: number.select === 'exact', options };
};
