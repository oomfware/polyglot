import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { CompileError, formatDiagnostic, type SourceFile } from '../diagnostic.ts';
import { MessageParseError } from '../message/parse.ts';

import { compile, type GeneratedFile } from './emit.ts';
import { UnsupportedError } from './functions.ts';

const fixture = (path: string): SourceFile => ({
	path,
	text: readFileSync(new URL(`../__fixtures__/${path}`, import.meta.url), 'utf8'),
});

const byPath = (files: GeneratedFile[]): Record<string, string> =>
	Object.fromEntries(files.map((file) => [file.path, file.content]));

const sources = (resources: (SourceFile | string)[]): SourceFile[] =>
	resources.map((resource, index) =>
		typeof resource === 'string' ? { path: `${index}.poly`, text: resource } : resource,
	);

const build = (resources: (SourceFile | string)[], functions?: string): Record<string, string> =>
	byPath(compile({ baseLocale: 'en', functions, resources: sources(resources) }).files);

const failure = (resources: string[]): string => {
	try {
		build(resources);
	} catch (error) {
		if (error instanceof CompileError) {
			return formatDiagnostic(error);
		}
		throw error;
	}
	throw new Error('expected compilation to fail');
};

const compileOne = (source: string): string => compileLocales({ en: source });

const compileLocales = (byLocale: Record<string, string>): string =>
	build(Object.entries(byLocale).map(([locale, source]) => `@locale ${locale}\n---\nm = ${source}\n`))[
		'messages/m.ts'
	];

const snapPath = (scenario: string): string =>
	fileURLToPath(new URL(`./__snapshots__/${scenario}.ts`, import.meta.url));

// concatenating modules creates duplicate declarations and unresolved package imports.
const header = '// @ts-nocheck\n\n';

// the same for every scenario but the locales, so they have a snapshot of their own.
const SUPPORT_MODULES = new Set(['index.ts', 'intl/cache.ts', 'messages.ts', 'runtime.ts']);

const serialize = (files: Record<string, string>, include: (path: string) => boolean): string =>
	header +
	Object.entries(files)
		.filter(([path]) => include(path))
		.map(([path, content]) => `// ===== ${path} =====\n\n${content}`)
		.join('\n');

// snapshot generated output; assert directly only when compilation produces none.
const scenarios: Record<string, string[]> = {
	formats: ['formats/en.poly'],
	functions: ['functions/en.poly', 'functions/fr.poly'],
	interpolation: ['interpolation/en.poly'],
	'locale-switch': ['locale-switch/en.poly', 'locale-switch/fr.poly'],
	locals: ['locals/en.poly'],
	markup: ['markup/en.poly', 'markup/fr.poly'],
	'multi-selector': ['multi-selector/en.poly'],
	number: ['number/en.poly'],
	plural: ['plural/en.poly'],
	'string-select': ['string-select/en.poly'],
};

// module paths are relative to the output root.
const scenarioFunctions: Record<string, string> = {
	functions: './functions.ts',
};

describe('compile', () => {
	it.each(Object.entries(scenarios))('matches the %s snapshot', async (scenario, paths) => {
		const files = build(paths.map(fixture), scenarioFunctions[scenario]);
		await expect(serialize(files, (path) => !SUPPORT_MODULES.has(path))).toMatchFileSnapshot(
			snapPath(scenario),
		);
	});

	it('matches the support module snapshot', async () => {
		const files = build(scenarios['locale-switch'].map(fixture));
		await expect(serialize(files, (path) => SUPPORT_MODULES.has(path))).toMatchFileSnapshot(
			snapPath('support-modules'),
		);
	});
});

describe('rejections', () => {
	it('rejects a custom function', () => {
		expect(() => compileOne('{$x :custom}')).toThrow(UnsupportedError);
	});

	it('locates an unsupported function in its resource', () => {
		const resources = ['@locale en\n---\n[a]\nb = {$x :custom}\n'];
		expect(() => build(resources)).toThrow(UnsupportedError);
		expect(failure(resources)).toMatchInlineSnapshot(`
			"error: unsupported function :custom: no functions module configured
			 --> 0.poly:4:9
			  |
			4 | b = {$x :custom}
			  |         ^^^^^^^
			  |
			  = note: in message a.b (en)"
		`);
	});

	it('locates an unsupported function only its input type uses', () => {
		expect(failure(['@locale en\n---\na =\n  .input {$x :custom}\n  {{hi}}\n'])).toMatchInlineSnapshot(`
			"error: unsupported function :custom: no functions module configured
			 --> 0.poly:4:14
			  |
			4 |   .input {$x :custom}
			  |              ^^^^^^^
			  |
			  = note: in message a (en)"
		`);
	});

	it('locates an invalid message in the translation that has it', () => {
		const resources = [
			'@locale en\n---\nok = fine\n',
			'@locale fr\n---\nok =\n  .input {$n :number}\n  .match $n\n  one {{un}}\n',
		];
		expect(() => build(resources)).toThrow(MessageParseError);
		expect(failure(resources)).toMatchInlineSnapshot(`
			"error: no catch-all variant with only * keys
			 --> 1.poly:6:3
			  |
			6 |   one {{un}}
			  |   ^^^^^^^^^^
			  |
			  = note: in message ok (fr)"
		`);
	});

	it('maps errors through resource escapes', () => {
		expect(failure(['@locale en\n---\nm = \\u00e9t\\u00e9 {$x :date fields=bogus}\n']))
			.toMatchInlineSnapshot(`
			"error: invalid value bogus for option fields
			 --> 0.poly:3:36
			  |
			3 | m = \\u00e9t\\u00e9 {$x :date fields=bogus}
			  |                                    ^^^^^
			  |
			  = note: in message m (en)"
		`);
	});

	it('locates an option that does not exist', () => {
		expect(failure(['@locale en\n---\nm = {$x :number minimumFractionDigit=2}\n'])).toMatchInlineSnapshot(`
			"error: :number has no option minimumFractionDigit
			 --> 0.poly:3:9
			  |
			3 | m = {$x :number minimumFractionDigit=2}
			  |         ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
			  |
			  = note: in message m (en)"
		`);
	});

	it('locates options that Intl rejects', () => {
		expect(failure(['@locale en\n---\nm = {$x :number signDisplay=bogus}\n'])).toMatchInlineSnapshot(`
			"error: invalid formatter options: Value bogus out of range for Intl.NumberFormat options property signDisplay
			 --> 0.poly:3:9
			  |
			3 | m = {$x :number signDisplay=bogus}
			  |         ^^^^^^^^^^^^^^^^^^^^^^^^^
			  |
			  = note: in message m (en)"
		`);
	});

	it('rejects a built-in function without an operand', () => {
		expect(() => compileOne('{:number}')).toThrow(':number requires an operand');
	});

	it('rejects a literal operand that is not a number', () => {
		expect(() => compileOne('{abc :integer}')).toThrow(':integer requires a number, not "abc"');
		expect(() => compileOne('{abc :number}')).toThrow(':number requires a number, not "abc"');
	});

	it('locates a resource syntax error', () => {
		expect(failure(['@locale en\n---\nm = a \\q\n'])).toMatchInlineSnapshot(`
			"error: invalid escape \\q
			 --> 0.poly:3:7
			  |
			3 | m = a \\q
			  |       ^^"
		`);
	});

	it('points a message missing from the base locale at its translation', () => {
		expect(failure(['@locale en\n---\nm = hi\n', '@locale fr\n---\nm = salut\nn = extra\n']))
			.toMatchInlineSnapshot(`
			"error: message n has no entry for the base locale en
			 --> 1.poly:4:1
			  |
			4 | n = extra
			  | ^ translated here
			  |
			  = note: add n to the en resource"
		`);
	});

	it('names the resource missing its @locale', () => {
		expect(failure(['m = hi\n'])).toMatchInlineSnapshot(`
			"error: resource is missing its @locale
			 --> 0.poly
			  = note: add a locale declaration, e.g. \`@locale en\`, before the \`---\` line"
		`);
	});

	it('rejects markup in a translation when the base locale has none', () => {
		expect(() => compileLocales({ en: 'Click here', fr: 'Cliquez {#link}ici{/link}' })).toThrow(
			'markup element {#link} is absent from the base locale en',
		);
	});

	it('rejects a translation element absent from the base locale', () => {
		expect(() => compileLocales({ en: 'Read {#link}docs{/link}', fr: 'Lisez {#bold}la doc{/bold}' })).toThrow(
			/\{#bold\}/,
		);
	});

	it('rejects a translation element whose options differ from the base locale', () => {
		const en = '{#link to=a}x{/link}';
		expect(() => compileLocales({ en, fr: '{#link}x{/link}' })).toThrow(
			'{#link} is missing the option to it has in the base locale en',
		);
		expect(() => compileLocales({ en, fr: '{#link to=a rel=b}x{/link}' })).toThrow(
			'option rel of {#link} is absent from the base locale en',
		);
		expect(() => compileLocales({ en: `${en}{#link}y{/link}`, fr: '{#link}x{/link}' })).not.toThrow();
	});

	it('locates and explains a mismatched element option', () => {
		const en = '@locale en\n---\nm = {#link to=a}x{/link}\n';
		expect(failure([en, '@locale fr\n---\nm = {#link}x{/link}\n'])).toMatchInlineSnapshot(`
			"error: {#link} is missing the option to it has in the base locale en
			 --> 1.poly:3:5
			  |
			3 | m = {#link}x{/link}
			  |     ^^^^^^^ needs the option to
			  |
			  = note: translations may only use the elements and options of the en message
			  = note: in message m (fr)"
		`);
	});

	it('rejects a translation variable absent from the base locale', () => {
		expect(failure(['@locale en\n---\nm = Hello\n', '@locale fr\n---\nm = Salut {$name}\n']))
			.toMatchInlineSnapshot(`
			"error: variable $name is absent from the base locale en
			 --> 1.poly:3:12
			  |
			3 | m = Salut {$name}
			  |            ^^^^^ not an input of the base message
			  |
			  = note: translations may only use the inputs of the en message
			  = note: in message m (fr)"
		`);
	});

	it('allows a translation to use a subset of the base inputs', () => {
		expect(() => build(['@locale en\n---\nm = {$a} {$b}\n', '@locale fr\n---\nm = {$b}\n'])).not.toThrow();
	});

	it.each([
		['an unmatched closer', 'x{/b}', '{/b} has no matching {#b}'],
		['a mismatched closer', '{#b}x{/i}', '{/i} cannot close {#b}'],
		['an unclosed opener', '{#b}x', '{#b} is never closed'],
		['closer options', '{#b}x{/b foo=bar}', 'closing markup {/b} cannot have options'],
	])('rejects %s', (_name, source, message) => {
		expect(() => compileOne(source)).toThrow(message);
	});

	it('rejects unbalanced markup in a translation', () => {
		expect(() => compileLocales({ en: '{#b}x{/b}', fr: '{#b}x' })).toThrow('{#b} is never closed');
	});

	it('rejects a key defined twice in one locale', () => {
		expect(failure(['@locale en\n---\nm = one\n', '@locale en\n---\n\nm = two\n'])).toMatchInlineSnapshot(`
			"error: message m is defined more than once for en
			 --> 1.poly:4:1
			  |
			4 | m = two
			  | ^ redefined here
			  |
			  = note: first defined at 0.poly:3:1"
		`);
	});

	it('rejects identifiers that produce the same key', () => {
		expect(failure(['@locale en\n---\na.b = one\na\\.b = two\n'])).toMatchInlineSnapshot(`
			"error: messages a.b and a\\.b both have the key a.b
			 --> 0.poly:4:1
			  |
			4 | a\\.b = two
			  | ^^^^ conflicting identifier
			  |
			  = note: the other is defined at 0.poly:3:1"
		`);
	});

	it('rejects keys that differ only in case', () => {
		expect(() => build(['@locale en\n---\nfoo = one\nFoo = two\n'])).toThrow(
			'messages Foo and foo differ only in case',
		);
	});

	it('treats canonically equivalent identifiers as one key', () => {
		expect(() => build(['@locale en\n---\ncafé = one\n', '@locale fr\n---\ncafé = un\n'])).not.toThrow();
		expect(() => build(['@locale en\n---\ncafé = one\ncafé = two\n'])).toThrow(
			'message café is defined more than once for en',
		);
	});

	it('locates an @locale that is empty or invalid', () => {
		expect(failure(['# note\n@locale\n---\nm = hi\n'])).toMatchInlineSnapshot(`
			"error: resource is missing its @locale
			 --> 0.poly:2:1
			  |
			2 | @locale
			  | ^^^^^^^
			  |
			  = note: add a locale declaration, e.g. \`@locale en\`, before the \`---\` line"
		`);
		expect(failure(['# note\n@locale en_US\n---\nm = hi\n'])).toMatchInlineSnapshot(`
			"error: invalid @locale "en_US"
			 --> 0.poly:2:9
			  |
			2 | @locale en_US
			  |         ^^^^^
			  |
			  = note: use a BCP 47 language tag, e.g. \`en\` or \`pt-BR\`"
		`);
	});

	it('rejects an invalid locale tag', () => {
		expect(() => build(['@locale en_US\n---\nm = hi\n'])).toThrow('invalid @locale "en_US"');
		expect(() => compile({ baseLocale: 'not a tag', resources: [] })).toThrow('invalid base locale');
	});

	it('rejects re-annotating a custom function value with another function', () => {
		const resource = '@locale en\n---\nm =\n  .local $a = {$x :fn}\n  {{{$a :string}}}\n';
		expect(() => build([resource], './f.ts')).toThrow('a :fn value cannot be re-annotated with :string');
	});
});

describe('generated paths and names', () => {
	it('keeps message files inside the messages directory', () => {
		const files = Object.keys(build(['@locale en\n---\na\\/b = c\n[\\.\\.]\nx = a\n[con]\ny = b\n']));
		expect(files.filter((path) => path.startsWith('messages/')).toSorted()).toEqual([
			'messages/a~2f~b.ts',
			'messages/con~/y.ts',
			'messages/~2e~~2e~/x.ts',
		]);
	});

	it('shares one module between variable names that supply the same option', () => {
		const files = build([
			'@locale en\n---\na = {$x :currency currency=$a}\nb = {$x :currency currency=$b}\n',
		]);
		expect(Object.keys(files).filter((path) => path.startsWith('intl/number/'))).toHaveLength(1);
	});

	it('imports the package for types only', () => {
		const files = Object.values(build([fixture('functions/en.poly')], './f.ts'));
		const imports = files.flatMap((content) => content.match(/^import .*@oomfware.*$/gm) ?? []);
		expect(imports.filter((line) => !line.startsWith('import type'))).toEqual([]);
	});

	it('does not collide with support modules', () => {
		const files = build(['@locale en\n---\n_index = a\nmessages = b\nruntime = c\n']);
		expect(files['messages/_index.ts']).toContain('"_index"');
		expect(files['_messages.ts']).toContain(`from './messages/_index.ts'`);
	});

	it('encodes quotes in message filenames', () => {
		expect(build(["@locale en\n---\nit\\'s = a\n"])['_messages.ts']).toContain(
			`from './messages/it~27~s.ts'`,
		);
	});

	it('quotes the functions module specifier', () => {
		const files = build(['@locale en\n---\nm = {$x :fn}\n'], "./it's.ts");
		expect(files['messages/m.ts']).toContain(`from '../it\\'s.ts'`);
	});

	it('canonicalizes locale tags', () => {
		const files = build(['@locale en\n---\nm = hi\n', '@locale PT-br\n---\nm = oi\n']);
		expect(files['runtime.ts']).toContain(`export type Locale = "en" | "pt-BR";`);
		expect(files['messages/m.ts']).toContain(`case "pt-BR"`);
	});
});

describe('expression resolution', () => {
	it('does not call a custom selector whose keys are all catch-alls', () => {
		const file = build(
			[
				'@locale en\n---\nm =\n  .input {$a :fn}\n  .input {$b :integer}\n  .match $a $b\n  * 1 {{one}}\n  * * {{many}}\n',
			],
			'./f.ts',
		)['messages/m.ts'];
		expect(file).not.toContain('.select(');
	});

	it('merges options when a custom function re-annotates its own value', () => {
		const file = build(['@locale en\n---\nm =\n  .local $a = {$x :fn a=1}\n  {{{$a :fn b=2}}}\n'], './f.ts')[
			'messages/m.ts'
		];
		expect(file).toContain('_f0.format(_v_x, { a: "1", b: "2" }, _c0)');
	});

	it('withholds reserved u: options from custom functions', () => {
		const file = build(['@locale en\n---\nm = {$x :fn u:dir=rtl a=1}\n'], './f.ts')['messages/m.ts'];
		expect(file).toContain('_f0.format(_v_x, { a: "1" }, _c0)');
	});

	it('passes the operand of a declaration as an option, with its rounding and offset', () => {
		const file = build(
			[
				'@locale en\n---\nm =\n  .input {$n :integer}\n  .local $rest = {$n :offset subtract=1}\n  {{{$x :fn of=$rest}}}\n',
			],
			'./f.ts',
		)['messages/m.ts'];
		expect(file).toContain('{ of: (Math.round(_v_n) - 1) }');
	});

	it('types an input by every annotation applied to it', () => {
		expect(compileOne('{$x} {$x :number}')).toContain('{ x: number }');
		expect(compileOne('{$x :date} {$x :number}')).toContain('{ x: (Date | number) & number }');
	});
});

describe('warnings', () => {
	it('warns about a translation selector key absent from the base locale', () => {
		const select = (key: string) =>
			`m =\n  .input {$t :string}\n  .match $t\n  ${key} {{${key}}}\n  * {{other}}\n`;
		const { warnings } = compile({
			baseLocale: 'en',
			resources: sources([`@locale en\n---\n${select('a')}`, `@locale fr\n---\n${select('b')}`]),
		});
		expect(warnings.map((warning) => formatDiagnostic(warning))).toMatchInlineSnapshot(`
			[
			  "warning[untyped-selector-key]: selector key "b" is absent from the base locale en
			 --> 1.poly:6:3
			  |
			6 |   b {{b}}
			  |   ^ not in $t's input type
			  |
			  = note: in message m (fr)",
			]
		`);
	});

	it('warns about numeric keys that can never match', () => {
		const { warnings } = compile({
			baseLocale: 'en',
			resources: sources([
				'@locale en\n---\nm =\n  .input {$n :integer}\n  .match $n\n  1.0 {{a}}\n  1.5 {{b}}\n  1 {{c}}\n  * {{d}}\n',
			]),
		});
		expect(warnings.map((warning) => `${warning.message}: ${warning.notes[0]}`)).toEqual([
			`selector key "1.0" can never match: numeric keys match the value's canonical form, 1`,
			'selector key "1.5" can never match: the operand is always a whole number',
		]);
	});

	it('warns about plural categories under select=exact', () => {
		const { warnings } = compile({
			baseLocale: 'en',
			resources: sources([
				'@locale en\n---\nm =\n  .input {$n :number select=exact}\n  .match $n\n  one {{a}}\n  * {{b}}\n',
			]),
		});
		expect(warnings.map((warning) => warning.code)).toEqual(['unreachable-variant']);
	});
});
