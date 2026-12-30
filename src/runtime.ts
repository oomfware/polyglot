/** a lazily computed value. */
export interface Lazy<T> {
	readonly value: T;
}

/**
 * compute a value on first access and cache it.
 *
 * @param fn computation to run on first access
 * @returns holder whose `value` invokes `fn` once
 */
export const lazy = <T>(fn: () => T): Lazy<T> => ({
	get value(): T {
		// make cached reads plain property accesses.
		const value = fn();
		Object.defineProperty(this, 'value', { value });
		return value;
	},
});

/**
 * create an `Intl.DateTimeFormat`.
 *
 * @param locale BCP 47 locale tag
 * @param options formatter options
 * @returns the date-time formatter
 */
export const dateTimeFormat = (locale: string, options?: Intl.DateTimeFormatOptions): Intl.DateTimeFormat =>
	new Intl.DateTimeFormat(locale, options);

/**
 * create an `Intl.NumberFormat`.
 *
 * @param locale BCP 47 locale tag
 * @param options formatter options
 * @returns the number formatter
 */
export const numberFormat = (locale: string, options?: Intl.NumberFormatOptions): Intl.NumberFormat =>
	new Intl.NumberFormat(locale, options);

/** plural-rules options, including the ES2023 rounding options omitted from TypeScript's lib. */
export type PluralRulesOptions = Intl.PluralRulesOptions &
	Pick<Intl.NumberFormatOptions, 'roundingIncrement' | 'roundingMode' | 'roundingPriority'>;

/**
 * create an `Intl.PluralRules`.
 *
 * @param locale BCP 47 locale tag
 * @param options plural-rules options
 * @returns the plural rules
 */
export const pluralRules = (locale: string, options?: PluralRulesOptions): Intl.PluralRules =>
	new Intl.PluralRules(locale, options);
