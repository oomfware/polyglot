import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { MessageParseError, parseMessage } from '../message/parse.ts';

import { compile, type GeneratedFile } from './emit.ts';
import { UnsupportedError } from './functions.ts';
import { IntlRegistry } from './intl.ts';
import { compileMessage } from './message.ts';

const fixture = (path: string): string =>
	readFileSync(new URL(`../__fixtures__/${path}`, import.meta.url), 'utf8');

const byPath = (files: GeneratedFile[]): Record<string, string> =>
	Object.fromEntries(files.map((file) => [file.path, file.content]));

const build = (resources: string[], functions?: string): Record<string, string> =>
	byPath(compile({ baseLocale: 'en', functions, resources }).files);

const compileOne = (source: string): string =>
	compileMessage({
		baseLocale: 'en',
		functions: undefined,
		messages: new Map([['en', parseMessage(source)]]),
		path: ['m'],
		registry: new IntlRegistry(),
	}).content;

const compileLocales = (sources: Record<string, string>): string =>
	compileMessage({
		baseLocale: 'en',
		functions: undefined,
		messages: new Map(Object.entries(sources).map(([locale, source]) => [locale, parseMessage(source)])),
		path: ['m'],
		registry: new IntlRegistry(),
	}).content;

const snapPath = (scenario: string): string =>
	fileURLToPath(new URL(`./__snapshots__/${scenario}.ts`, import.meta.url));

// concatenating modules creates duplicate declarations and unresolved package imports.
const header = '// @ts-nocheck\n\n';

const serialize = (files: Record<string, string>): string =>
	header +
	Object.entries(files)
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
		await expect(serialize(build(paths.map(fixture), scenarioFunctions[scenario]))).toMatchFileSnapshot(
			snapPath(scenario),
		);
	});
});

describe('rejections', () => {
	it('rejects a custom function', () => {
		expect(() => compileOne('{$x :custom}')).toThrow(UnsupportedError);
	});

	it('names the message and locale of an unsupported function', () => {
		const run = () => build(['@locale en\n---\n[a]\nb = {$x :custom}\n']);
		expect(run).toThrow(UnsupportedError);
		expect(run).toThrow('message a.b (en): unsupported function :custom');
	});

	it('names the message of an unsupported function only its input type uses', () => {
		expect(() => build(['@locale en\n---\na =\n  .input {$x :custom}\n  {{hi}}\n'])).toThrow(
			'message a (en): unsupported function :custom',
		);
	});

	it('names the message and locale of an invalid message', () => {
		const run = () =>
			build([
				'@locale en\n---\nok = fine\n',
				'@locale fr\n---\nok =\n  .input {$n :number}\n  .match $n\n  one {{un}}\n',
			]);
		expect(run).toThrow(MessageParseError);
		expect(run).toThrow('message ok (fr): no catch-all variant with only * keys');
	});

	it('rejects markup in a translation when the base locale has none', () => {
		expect(() => compileLocales({ en: 'Click here', fr: 'Cliquez {#link}ici{/link}' })).toThrow(
			'message m (fr): has markup, but its base locale en has none',
		);
	});

	it('rejects a translation element absent from the base locale', () => {
		expect(() => compileLocales({ en: 'Read {#link}docs{/link}', fr: 'Lisez {#bold}la doc{/bold}' })).toThrow(
			/\{#bold\}/,
		);
	});
});
