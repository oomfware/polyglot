import { describe, expectTypeOf, it } from 'vitest';

import type { CustomFunction, CustomOptions, CustomValue, FunctionContext } from './index.ts';

describe('custom function types', () => {
	it('keeps the keys a selector can return', () => {
		const daypart = {
			select(hour: number) {
				return hour < 12 ? 'morning' : 'evening';
			},
		};
		expectTypeOf<ReturnType<CustomFunction<typeof daypart>['select']>>().toEqualTypeOf<
			'evening' | 'morning'
		>();
		expectTypeOf<CustomValue<typeof daypart>>().toEqualTypeOf<number>();
	});

	it('restores the parameters an implementation leaves out', () => {
		const fn = {
			format(value: number, options: { unit: string }, { locale }: FunctionContext) {
				return `${value}${options.unit}${locale}`;
			},
			select() {
				return ['a'];
			},
		};
		expectTypeOf(fn).toExtend<CustomFunction<typeof fn>>();
		expectTypeOf<Parameters<CustomFunction<typeof fn>['select']>>().toEqualTypeOf<
			[value: number, options: { unit: string }, context: FunctionContext]
		>();
		expectTypeOf<CustomOptions<typeof fn>['unit']>().toEqualTypeOf<string>();
	});

	it('accepts optional options', () => {
		const fn = { format: (value: string, options?: { upper?: string }) => options?.upper ?? value };
		expectTypeOf<CustomOptions<typeof fn>>().toEqualTypeOf<{ upper?: string }>();
	});
});
