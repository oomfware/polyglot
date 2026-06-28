import { type InferValue, message, object, option, optional, string, withDefault } from '@optique/core';

export const parser = object({
	baseLocale: option('-b', '--base', string({ metavar: 'LOCALE' }), {
		description: message`Base locale, used as the fallback branch in generated messages.`,
	}),

	functions: optional(
		option('-f', '--functions', string({ metavar: 'FILE' }), {
			description: message`Module that exports custom MF2 functions by name.`,
		}),
	),

	input: withDefault(
		option('-i', '--in', string({ metavar: 'DIR' }), {
			description: message`Directory searched recursively for .poly resource files (default: .).`,
		}),
		'.',
	),

	output: option('-o', '--out', string({ metavar: 'DIR' }), {
		description: message`Directory to write generated modules into.`,
	}),
});

export type Config = InferValue<typeof parser>;
