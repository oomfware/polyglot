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

/** options resolved for a built-in formatter or plural rules; variables are read on each call. */
export type ResolvedOptions = Record<string, boolean | number | string | Mf2.VariableRef>;

const DIGIT_OPTIONS = new Set([
	'maximumFractionDigits',
	'maximumSignificantDigits',
	'minimumFractionDigits',
	'minimumIntegerDigits',
	'minimumSignificantDigits',
	'roundingIncrement',
]);
const NUMBER_OPTIONS = [
	...DIGIT_OPTIONS,
	'roundingMode',
	'roundingPriority',
	'signDisplay',
	'trailingZeroDisplay',
	'useGrouping',
];
// plural selection must use the formatter's rounding rules.
const PLURAL_OPTIONS = [...DIGIT_OPTIONS, 'roundingMode', 'roundingPriority'];

/** options that can be variables, with a valid value to check the others against. */
const VARIABLE_OPTIONS = new Map([
	['calendar', 'gregory'],
	['currency', 'USD'],
	['timeZone', 'UTC'],
	['unit', 'meter'],
]);

interface NumericFunction {
	options: Set<string>;
	/** option without a default. */
	required?: string;
	selects: boolean;
	style?: string;
}

const NUMERIC_FUNCTIONS = new Map<string, NumericFunction>([
	[
		'currency',
		{
			options: new Set([
				'currency',
				'currencyDisplay',
				'currencySign',
				'fractionDigits',
				'maximumSignificantDigits',
				'minimumIntegerDigits',
				'minimumSignificantDigits',
				'roundingIncrement',
				'roundingMode',
				'roundingPriority',
				'trailingZeroDisplay',
				'useGrouping',
			]),
			required: 'currency',
			selects: false,
			style: 'currency',
		},
	],
	[
		// rounds its operand, so its formatter needs no rounding options.
		'integer',
		{
			options: new Set([
				'maximumSignificantDigits',
				'minimumIntegerDigits',
				'select',
				'signDisplay',
				'useGrouping',
			]),
			selects: true,
		},
	],
	['number', { options: new Set([...NUMBER_OPTIONS, 'select']), selects: true }],
	// adjusts its operand; formatting and selection are left to `:number`.
	['offset', { options: new Set(['add', 'subtract']), selects: true }],
	[
		'percent',
		{
			options: new Set([
				'maximumFractionDigits',
				'maximumSignificantDigits',
				'minimumFractionDigits',
				'minimumSignificantDigits',
				'roundingMode',
				'roundingPriority',
				'signDisplay',
				'trailingZeroDisplay',
				'useGrouping',
			]),
			selects: true,
			style: 'percent',
		},
	],
	[
		'unit',
		{
			options: new Set([...NUMBER_OPTIONS, 'unit', 'unitDisplay']),
			required: 'unit',
			selects: false,
			style: 'unit',
		},
	],
]);

const OTHER_OPTIONS = new Map([
	['date', new Set(['calendar', 'fields', 'length', 'timeZone'])],
	[
		'datetime',
		new Set(['calendar', 'dateFields', 'dateLength', 'hour12', 'timePrecision', 'timeZone', 'timeZoneStyle']),
	],
	['string', new Set<string>()],
	['time', new Set(['calendar', 'hour12', 'precision', 'timeZone', 'timeZoneStyle'])],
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

const literalOrVariable = (name: string, value: Mf2.Literal | Mf2.VariableRef): string | Mf2.VariableRef =>
	value.type === 'variable' && VARIABLE_OPTIONS.has(name) ? value : literal(name, value);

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
	const { options: allowed, required, style } = NUMERIC_FUNCTIONS.get(fn.name)!;
	const options: ResolvedOptions = style === undefined ? {} : { style };
	for (const [name, value] of Object.entries(fn.options ?? {})) {
		// options inherited from another function may not apply.
		if (!allowed.has(name)) {
			continue;
		}
		if (name === 'fractionDigits') {
			if (literal(name, value) !== 'auto') {
				const digits = positiveInteger(name, value);
				options.maximumFractionDigits = digits;
				options.minimumFractionDigits = digits;
			}
		} else {
			options[name] = DIGIT_OPTIONS.has(name) ? positiveInteger(name, value) : literalOrVariable(name, value);
		}
	}
	if (required !== undefined && options[required] === undefined) {
		throw new UnsupportedError(`:${fn.name} requires the option ${required}`, fn);
	}
	if (options.useGrouping === 'never') {
		options.useGrouping = false;
	}
	return options;
};

const dateTimeOptions = (fn: Mf2.FunctionRef): ResolvedOptions => {
	const kind = fn.name;
	const options: ResolvedOptions = {};
	const opt = (name: string): string | Mf2.VariableRef | undefined => {
		const value = fn.options?.[name];
		return value === undefined ? undefined : literalOrVariable(name, value);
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
	if (NUMERIC_FUNCTIONS.has(name)) {
		return 'number';
	}
	switch (name) {
		case 'date':
		case 'datetime':
		case 'time': {
			return 'datetime';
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
	const allowed = NUMERIC_FUNCTIONS.get(fn.name)?.options ?? OTHER_OPTIONS.get(fn.name);
	for (const name of Object.keys(fn.options ?? {})) {
		if (allowed?.has(name) === false) {
			throw new UnsupportedError(`:${fn.name} has no option ${name}`, fn);
		}
	}
};

/**
 * resolve the adjustment `:offset` makes to its operand.
 *
 * @param fn `:offset` function reference
 * @returns integer to add
 * @throws UnsupportedError unless exactly one of `add` and `subtract` is a non-negative integer literal
 */
export const resolveOffset = (fn: Mf2.FunctionRef): number => {
	const { add, subtract } = fn.options ?? {};
	if ((add === undefined) === (subtract === undefined)) {
		throw new UnsupportedError(':offset requires either the option add or subtract', fn);
	}
	return add === undefined ? -positiveInteger('subtract', subtract) : positiveInteger('add', add);
};

/**
 * check formatter options by constructing the formatter.
 *
 * @param constructor `Intl` constructor name
 * @param options resolved options
 * @param node node to highlight when the options are invalid
 * @throws UnsupportedError when `Intl` rejects the options
 */
export const checkFormatter = (
	constructor: 'DateTimeFormat' | 'NumberFormat' | 'PluralRules',
	options: ResolvedOptions,
	node: Spanned | undefined,
): void => {
	const sample = Object.fromEntries(
		Object.entries(options).map(([name, value]) => [
			name,
			typeof value === 'object' ? VARIABLE_OPTIONS.get(name) : value,
		]),
	);
	try {
		Reflect.construct(Intl[constructor], ['en', sample]);
	} catch (error) {
		const reason = error instanceof Error ? error.message : String(error);
		throw new UnsupportedError(`invalid formatter options: ${reason}`, node);
	}
};

/**
 * resolve a built-in formatter and its options.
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
	/** factor applied to the operand before matching. */
	scale: number;
}

/**
 * resolve plural-selection options for a numeric selector.
 *
 * @param fn selector function reference
 * @returns exact-match flag and plural-rules options
 * @throws UnsupportedError when the function is not numeric or an option is unsupported
 */
export const resolvePluralSelector = (fn: Mf2.FunctionRef): PluralSelector => {
	if (NUMERIC_FUNCTIONS.get(fn.name)?.selects !== true) {
		throw new UnsupportedError(`:${fn.name} cannot be used as a selector`, fn);
	}
	const number = numberOptions(fn);
	// exact matching does not use plural rules but still needs valid options.
	const options: ResolvedOptions = number.select === 'ordinal' ? { type: 'ordinal' } : {};
	for (const name of PLURAL_OPTIONS) {
		const value = number[name];
		if (value !== undefined) {
			options[name] = value;
		}
	}
	return { exactOnly: number.select === 'exact', options, scale: fn.name === 'percent' ? 100 : 1 };
};
