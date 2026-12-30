import { CompileError } from '../diagnostic.ts';
import { type Mf2, type Spanned, spanOf } from '../message/parse.ts';

// defaults mirror `messageformat`'s default function registry.

/** thrown for valid MF2 that polyglot does not support */
export class UnsupportedError extends CompileError {
	/**
	 * creates an unsupported-feature error
	 *
	 * @param message description of the problem
	 * @param node node to highlight, if known
	 */
	constructor(message: string, node: Spanned | undefined) {
		super(message, { span: node === undefined ? undefined : spanOf(node) });
		this.name = 'UnsupportedError';
	}
}

/** formatter family of a built-in MF2 function */
export type Family = 'datetime' | 'number';

/** a change made to a numeric operand: rounding, or adding an integer */
export type Step = number | 'round';

/** a caller-supplied variable with the changes its declarations make to it */
export type InputOperand = Mf2.VariableRef & { steps?: Step[] };

/** a literal or caller-supplied variable */
export type Operand = InputOperand | Mf2.Literal;

/** a function reference with declarations in its options resolved */
export interface ResolvedFunction extends Omit<Mf2.FunctionRef, 'options'> {
	/** options by name, including inherited ones */
	options: Record<string, Operand>;
}

/** options resolved for a built-in formatter or plural rules; variables are read on each call */
export type ResolvedOptions = Record<string, InputOperand | boolean | number | string>;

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

/** options that can be variables, with a valid value to check the others against */
const VARIABLE_OPTIONS = new Map([
	['calendar', 'gregory'],
	['currency', 'USD'],
	['timeZone', 'UTC'],
	['unit', 'meter'],
]);

interface NumericFunction {
	family: 'number';
	options: Set<string>;
	/** option without a default */
	required?: string;
	/** factor applied to the operand before matching variant keys */
	scale?: number;
	selects: boolean;
	style?: string;
}

interface OtherFunction {
	family: 'datetime' | 'string';
	options: Set<string>;
}

const FUNCTIONS = new Map<string, NumericFunction | OtherFunction>([
	[
		'currency',
		{
			family: 'number',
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
			family: 'number',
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
	['number', { family: 'number', options: new Set([...NUMBER_OPTIONS, 'select']), selects: true }],
	// adjusts its operand; formatting and selection are left to `:number`.
	['offset', { family: 'number', options: new Set(['add', 'subtract']), selects: true }],
	[
		'percent',
		{
			family: 'number',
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
			scale: 100,
			selects: true,
			style: 'percent',
		},
	],
	[
		'unit',
		{
			family: 'number',
			options: new Set([...NUMBER_OPTIONS, 'unit', 'unitDisplay']),
			required: 'unit',
			selects: false,
			style: 'unit',
		},
	],
	['date', { family: 'datetime', options: new Set(['calendar', 'fields', 'length', 'timeZone']) }],
	[
		'datetime',
		{
			family: 'datetime',
			options: new Set([
				'calendar',
				'dateFields',
				'dateLength',
				'hour12',
				'timePrecision',
				'timeZone',
				'timeZoneStyle',
			]),
		},
	],
	['string', { family: 'string', options: new Set() }],
	[
		'time',
		{
			family: 'datetime',
			options: new Set(['calendar', 'hour12', 'precision', 'timeZone', 'timeZoneStyle']),
		},
	],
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
const literal = (name: string, value: Operand): string => {
	if (value.type !== 'literal') {
		throw new UnsupportedError(`option ${name} must be a literal value, not a variable`, value);
	}
	return value.value;
};

const literalOrVariable = (name: string, value: Operand): InputOperand | string =>
	value.type === 'variable' && VARIABLE_OPTIONS.has(name) ? value : literal(name, value);

const positiveInteger = (name: string, value: Operand): number => {
	const raw = literal(name, value);
	if (!/^(?:0|[1-9][0-9]*)$/.test(raw)) {
		throw new UnsupportedError(`option ${name} must be a non-negative integer`, value);
	}
	return Number(raw);
};

const enumerated = (name: string, value: Operand, allowed: Set<string>): string => {
	const raw = literal(name, value);
	if (!allowed.has(raw)) {
		throw new UnsupportedError(`invalid value ${raw} for option ${name}`, value);
	}
	return raw;
};

const numberOptions = (
	fn: ResolvedFunction,
	{ options: allowed, required, style }: NumericFunction,
): ResolvedOptions => {
	const options: ResolvedOptions = style === undefined ? {} : { style };
	for (const [name, value] of Object.entries(fn.options)) {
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

const dateTimeOptions = (fn: ResolvedFunction): ResolvedOptions => {
	const kind = fn.name;
	const options: ResolvedOptions = {};
	const opt = (name: string): InputOperand | string | undefined => {
		const value: Operand | undefined = fn.options[name];
		return value === undefined ? undefined : literalOrVariable(name, value);
	};
	const choice = (name: string, allowed: Set<string>): string | undefined => {
		const value: Operand | undefined = fn.options[name];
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
			fn.options.timeZone,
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
 * classify an MF2 function name into its formatter family
 *
 * @param name function name
 * @returns built-in family, `'string'`, or `'custom'`
 */
export const familyOf = (name: string): Family | 'custom' | 'string' =>
	FUNCTIONS.get(name)?.family ?? 'custom';

/**
 * check that a built-in function accepts every option written on it
 *
 * @param fn function reference as authored, without inherited options
 * @throws UnsupportedError when an option does not exist
 */
export const checkOptions = (fn: Mf2.FunctionRef): void => {
	const allowed = FUNCTIONS.get(fn.name)?.options;
	for (const name of Object.keys(fn.options ?? {})) {
		if (allowed?.has(name) === false) {
			throw new UnsupportedError(`:${fn.name} has no option ${name}`, fn);
		}
	}
};

/**
 * resolve the adjustment `:offset` makes to its operand
 *
 * @param fn `:offset` function reference
 * @returns integer to add
 * @throws UnsupportedError unless exactly one of `add` and `subtract` is a non-negative integer literal
 */
export const resolveOffset = (fn: ResolvedFunction): number => {
	const { add, subtract }: Partial<Record<string, Operand>> = fn.options;
	if ((add === undefined) === (subtract === undefined)) {
		throw new UnsupportedError(':offset requires either the option add or subtract', fn);
	}
	return add === undefined ? -positiveInteger('subtract', subtract) : positiveInteger('add', add);
};

/**
 * check formatter options by constructing the formatter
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
 * resolve the `Intl` options of a date/time or number function
 *
 * @param fn function reference
 * @returns resolved options
 * @throws UnsupportedError when an option is missing or unsupported
 */
export const formatterOptions = (fn: ResolvedFunction): ResolvedOptions => {
	const definition = FUNCTIONS.get(fn.name);
	if (definition?.family !== 'number') {
		return dateTimeOptions(fn);
	}
	const options = numberOptions(fn, definition);
	// `select` affects plural matching, not number formatting.
	delete options.select;
	return options;
};

/** plural-selection configuration for a numeric selector */
export interface PluralSelector {
	/** whether only exact numeric keys match */
	exactOnly: boolean;
	/** options passed to `Intl.PluralRules` */
	options: ResolvedOptions;
	/** factor applied to the operand before matching */
	scale: number;
}

/**
 * resolve how a numeric selector matches its keys
 *
 * @param fn selector function reference
 * @returns the plural-selection configuration
 * @throws UnsupportedError when the function is not numeric or an option is unsupported
 */
export const resolvePluralSelector = (fn: ResolvedFunction): PluralSelector => {
	const definition = FUNCTIONS.get(fn.name);
	if (definition?.family !== 'number' || !definition.selects) {
		throw new UnsupportedError(`:${fn.name} cannot be used as a selector`, fn);
	}
	const number = numberOptions(fn, definition);
	// exact matching does not use plural rules but still needs valid options.
	const options: ResolvedOptions = number.select === 'ordinal' ? { type: 'ordinal' } : {};
	for (const name of PLURAL_OPTIONS) {
		const value = number[name];
		if (value !== undefined) {
			options[name] = value;
		}
	}
	return { exactOnly: number.select === 'exact', options, scale: definition.scale ?? 1 };
};
