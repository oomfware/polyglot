import { describe, expect, expectTypeOf, it } from 'vitest';

import { type CustomOptions, type CustomValue, defineFunction } from './index.ts';

describe('defineFunction', () => {
	it('returns the implementation unchanged', () => {
		const fn = { format: (value: string) => value };
		expect(defineFunction(fn)).toBe(fn);
	});

	it('keeps the keys a selector can return', () => {
		const daypart = defineFunction({
			select(hour: number) {
				return hour < 12 ? 'morning' : 'evening';
			},
		});
		expectTypeOf<ReturnType<typeof daypart.select>>().toEqualTypeOf<
			'evening' | 'morning' | readonly ('evening' | 'morning')[]
		>();
		expectTypeOf<CustomValue<typeof daypart>>().toEqualTypeOf<number>();
	});

	it('types parameters the implementation leaves out', () => {
		const fn = defineFunction({
			format(value: number, options: { unit: string }, { locale }) {
				return `${value}${options.unit}${locale}`;
			},
			select() {
				return 'a';
			},
		});
		expectTypeOf<Parameters<typeof fn.select>>().toEqualTypeOf<
			[value: number, options: { unit: string }, context: { locale: string }]
		>();
		expectTypeOf<CustomOptions<typeof fn>['unit']>().toEqualTypeOf<string>();
	});
});
