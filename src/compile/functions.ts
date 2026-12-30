import { CompileError } from '../diagnostic.ts';
import { type Mf2, type Spanned, spanOf } from '../message/parse.ts';

// defaults mirror `messageformat`'s default function registry.

/** thrown for unsupported MF2 functions or options. */
export class UnsupportedError extends CompileError {
	/**
	 * @param message description of the problem
	 * @param node node to highlight, if known
	 */
	constructor(message: string, node: Spanned | undefined) {
		super(message, { span: node === undefined ? undefined : spanOf(node) });
		this.name = 'UnsupportedError';
	}
}

/** formatter family of a built-in MF2 function. */
export type Family = 'datetime' | 'number';

/** static options resolved for a built-in formatter or plural rules. */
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
// plural selection must use the formatter's rounding rules.
const PLURAL_OPTIONS = new Set([...NUMBER_DIGIT_OPTIONS, 'roundingMode', 'roundingPriority']);
const DATE_OPTIONS = ['calendar', 'fields', 'length', 'timeZone'];
const TIME_OPTIONS = ['calendar', 'hour12', 'precision', 'timeZone', 'timeZoneStyle'];
const DATETIME_OPTIONS = [
	'calendar',
	'dateFields',
	'dateLength',
	'hour12',
	'timePrecision',
	'timeZone',
	'timeZoneStyle',
];
const OPTIONS = new Map([
	['date', new Set(DATE_OPTIONS)],
	['datetime', new Set(DATETIME_OPTIONS)],
	['integer', new Set([...INTEGER_NUMERIC_OPTIONS, ...INTEGER_STRING_OPTIONS])],
	['number', new Set([...NUMBER_DIGIT_OPTIONS, ...NUMBER_STRING_OPTIONS])],
	['string', new Set<string>()],
	['time', new Set(TIME_OPTIONS)],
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
		throw new UnsupportedError(`option ${name} must be a literal value, not a variable`, value);
	}
	return value.value;
};

const positiveInteger = (name: string, value: Mf2.Literal | Mf2.VariableRef): number => {
	const raw = literal(name, value);
	if (!/^(?:0|[1-9][0-9]*)$/.test(raw)) {
		throw new UnsupportedError(`option ${name} must be a non-negative integer`, value);
	}
	return Number(raw);
};

const enumerated = (name: string, value: Mf2.Literal | Mf2.VariableRef, allowed: Set<string>): string => {
	const raw = literal(name, value);
	if (!allowed.has(raw)) {
		throw new UnsupportedError(`invalid value ${raw} for option ${name}`, value);
	}
	return raw;
};

const numberOptions = (fn: Mf2.FunctionRef): ResolvedOptions => {
	const isInteger = fn.name === 'integer';
	// match the `Math.round` used for exact-key selection, including negative ties.
	const options: ResolvedOptions = isInteger
		? { maximumFractionDigits: 0, roundingMode: 'halfCeil', style: 'decimal' }
		: { style: 'decimal' };
	const numeric = isInteger ? INTEGER_NUMERIC_OPTIONS : NUMBER_DIGIT_OPTIONS;
	const strings = isInteger ? INTEGER_STRING_OPTIONS : NUMBER_STRING_OPTIONS;
	for (const [name, value] of Object.entries(fn.options ?? {})) {
		if (numeric.has(name)) {
			options[name] = positiveInteger(name, value);
			continue;
		}
		// options inherited from another function may not apply, but must still be static.
		const raw = literal(name, value);
		if (strings.has(name)) {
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
	const choice = (name: string, allowed: Set<string>): string | undefined => {
		const value = fn.options?.[name];
		return value === undefined ? undefined : enumerated(name, value, allowed);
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
		throw new UnsupportedError(
			'timeZone=input is not supported (no operand metadata at compile time)',
			fn.options?.timeZone,
		);
	}
	if (timeZone !== undefined) {
		options.timeZone = timeZone;
	}

	if (kind !== 'time') {
		const fields = (choice(kind === 'date' ? 'fields' : 'dateFields', DATE_FIELDS) ?? 'year-month-day').split(
			'-',
		);
		const length = choice(kind === 'date' ? 'length' : 'dateLength', DATE_LENGTHS);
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
		switch (choice(kind === 'time' ? 'precision' : 'timePrecision', TIME_PRECISIONS)) {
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
		const zoneStyle = choice('timeZoneStyle', TIME_ZONE_STYLES);
		if (zoneStyle !== undefined) {
			options.timeZoneName = zoneStyle;
		}
	}

	return options;
};

/**
 * classify an MF2 function name into its formatter family.
 *
 * @param name function name
 * @returns built-in family, `'string'`, or `'custom'`
 */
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

/**
 * check that a built-in function accepts every option written on it.
 *
 * @param fn function reference as authored, without inherited options
 * @throws UnsupportedError when an option does not exist
 */
export const checkOptions = (fn: Mf2.FunctionRef): void => {
	const allowed = OPTIONS.get(fn.name);
	for (const name of Object.keys(fn.options ?? {})) {
		if (allowed?.has(name) === false) {
			throw new UnsupportedError(`:${fn.name} has no option ${name}`, fn);
		}
	}
};

/**
 * resolve a built-in formatter and its static options.
 *
 * @param fn function reference
 * @returns family and resolved options, or `'string'` for `:string`
 * @throws UnsupportedError when the function is unknown or an option is unsupported
 */
export const resolveFormatter = (
	fn: Mf2.FunctionRef,
): { family: Family; options: ResolvedOptions } | 'string' => {
	const family = familyOf(fn.name);
	if (family === 'custom') {
		throw new UnsupportedError(`:${fn.name} has no built-in formatter`, fn);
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

/** plural-selection configuration for a numeric selector. */
export interface PluralSelector {
	/** whether only exact numeric keys match. */
	exactOnly: boolean;
	/** options passed to `Intl.PluralRules`. */
	options: ResolvedOptions;
}

/**
 * resolve plural-selection options for a numeric selector.
 *
 * @param fn selector function reference
 * @returns exact-match flag and plural-rules options
 * @throws UnsupportedError when the function is not numeric or an option is unsupported
 */
export const resolvePluralSelector = (fn: Mf2.FunctionRef): PluralSelector => {
	if (fn.name !== 'integer' && fn.name !== 'number') {
		throw new UnsupportedError(`:${fn.name} cannot be used as a numeric selector`, fn);
	}
	const number = numberOptions(fn);
	// exact matching does not use plural rules but still needs valid options.
	const options: ResolvedOptions = { type: number.select === 'ordinal' ? 'ordinal' : 'cardinal' };
	for (const name of PLURAL_OPTIONS) {
		const value = number[name];
		if (value !== undefined) {
			options[name] = value;
		}
	}
	return { exactOnly: number.select === 'exact', options };
};
