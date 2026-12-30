import { AsyncLocalStorage } from 'node:async_hooks';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { SourceFile } from '../diagnostic.ts';
import { type MarkupPart, partsToString, render } from '../index.ts';

import { compile } from './emit.ts';

const fixture = (path: string): SourceFile => ({
	path,
	text: readFileSync(new URL(`../__fixtures__/${path}`, import.meta.url), 'utf8'),
});

const runtimePath = fileURLToPath(new URL('../runtime.ts', import.meta.url));
const markupPath = fileURLToPath(new URL('../markup.ts', import.meta.url));

interface Generated {
	m: Record<string, (inputs?: unknown, options?: unknown) => string>;
	getLocale: () => string;
	matchLocale: (requested: readonly string[]) => string | undefined;
	setLocale: (locale: string | (() => string)) => void;
}

const buildAndImport = async (
	dir: string,
	resources: SourceFile[],
	functions?: string,
): Promise<Generated> => {
	const outDir = fileURLToPath(new URL(`../../${dir}/`, import.meta.url));
	rmSync(outDir, { force: true, recursive: true });
	for (const file of compile({ baseLocale: 'en', functions, resources }).files) {
		const target = join(outDir, file.path);
		mkdirSync(dirname(target), { recursive: true });
		// replace the longer specifier first because the shorter one is its prefix.
		writeFileSync(
			target,
			file.content
				.replaceAll('@oomfware/polyglot/runtime-markup', markupPath)
				.replaceAll('@oomfware/polyglot/runtime', runtimePath),
		);
	}
	return await import(pathToFileURL(join(outDir, 'index.ts')).href);
};

const cleanup = (dir: string): void =>
	rmSync(fileURLToPath(new URL(`../../${dir}/`, import.meta.url)), { force: true, recursive: true });

describe('locale switching', () => {
	let generated: Generated;

	beforeAll(async () => {
		generated = await buildAndImport('.e2e-tmp', [
			fixture('locale-switch/en.poly'),
			fixture('locale-switch/fr.poly'),
		]);
	});

	afterAll(() => {
		cleanup('.e2e-tmp');
	});

	it('formats every message shape in the base locale', () => {
		const { m, setLocale } = generated;
		setLocale('en');
		expect(m['greeting']()).toBe('Hello!');
		expect(m['welcome']({ name: 'Mary' })).toBe('Welcome, Mary!');
		expect(m['price']({ amount: 1234.5 })).toBe('Total: 1,234.50');
		expect(m['unread']({ count: 0 })).toBe('No new messages.');
		expect(m['unread']({ count: 1 })).toBe('You have 1 new message.');
		expect(m['unread']({ count: 5 })).toBe('You have 5 new messages.');
		expect(m['account.role']({ kind: 'admin' })).toBe('Administrator');
		expect(m['account.role']({ kind: 'guest' })).toBe('Member');
	});

	it('switches locale at runtime via setLocale', () => {
		const { m, setLocale } = generated;
		setLocale('fr');
		expect(m['greeting']()).toBe('Bonjour !');
		expect(m['welcome']({ name: 'Mary' })).toBe('Bienvenue, Mary !');
		expect(m['unread']({ count: 1 })).toBe('Vous avez 1 nouveau message.');
		expect(m['unread']({ count: 2 })).toBe('Vous avez 2 nouveaux messages.');
		expect(m['account.role']({ kind: 'admin' })).toBe('Administrateur');
		const total = new Intl.NumberFormat('fr', { minimumFractionDigits: 2, style: 'decimal' }).format(1234.5);
		expect(m['price']({ amount: 1234.5 })).toBe(`Total : ${total}`);
	});

	it('honours a per-call locale override', () => {
		const { m, setLocale } = generated;
		setLocale('fr');
		expect(m['greeting'](undefined, { locale: 'en' })).toBe('Hello!');
		expect(m['unread']({ count: 1 }, { locale: 'en' })).toBe('You have 1 new message.');
	});
});

describe('locale resolution', () => {
	let generated: Generated;

	beforeAll(async () => {
		generated = await buildAndImport('.e2e-tmp-resolve', [
			{ path: 'en.poly', text: '@locale en\n---\nm = hello\n' },
			{ path: 'fr.poly', text: '@locale fr\n---\nm = bonjour\n' },
			{ path: 'zh.poly', text: '@locale zh-Hant\n---\nm = 你好\n' },
		]);
	});

	afterAll(() => {
		cleanup('.e2e-tmp-resolve');
	});

	it('drops trailing subtags until a locale matches', () => {
		const { matchLocale } = generated;
		expect(matchLocale(['fr-CA'])).toBe('fr');
		expect(matchLocale(['FR-ca'])).toBe('fr');
		expect(matchLocale(['zh-Hant-TW'])).toBe('zh-Hant');
	});

	it('tries requested locales in order, skipping invalid tags', () => {
		const { matchLocale } = generated;
		expect(matchLocale(['*', 'de', 'fr-CA', 'en'])).toBe('fr');
		expect(matchLocale(['zh', 'not a tag'])).toBeUndefined();
		expect(matchLocale([])).toBeUndefined();
	});

	it('looks up the locale of each message through a function', async () => {
		const { getLocale, m, setLocale } = generated;
		const storage = new AsyncLocalStorage<string>();
		setLocale(() => storage.getStore() ?? 'en');
		const request = (locale: string): Promise<string> =>
			storage.run(locale, async () => {
				await Promise.resolve();
				return m['m']();
			});
		expect(await Promise.all([request('fr'), request('zh-Hant')])).toEqual(['bonjour', '你好']);
		expect(getLocale()).toBe('en');
	});

	it('falls back to a parent locale before the base locale', async () => {
		const { m, setLocale } = await buildAndImport('.e2e-tmp-fallback', [
			{ path: 'en.poly', text: '@locale en\n---\na = hello\nb = bye\nc = yes\n' },
			{ path: 'pt.poly', text: '@locale pt\n---\na = olá\nb = tchau\n' },
			{ path: 'pt-BR.poly', text: '@locale pt-BR\n---\nb = falou\n' },
		]);
		cleanup('.e2e-tmp-fallback');
		setLocale('pt-BR');
		expect([m['a'](), m['b'](), m['c']()]).toEqual(['olá', 'falou', 'yes']);
		setLocale('pt');
		expect([m['a'](), m['b'](), m['c']()]).toEqual(['olá', 'tchau', 'yes']);
	});
});

describe('hostile names', () => {
	let m: Generated['m'];

	beforeAll(async () => {
		({ m } = await buildAndImport('.e2e-tmp-names', [
			{
				path: 'en.poly',
				text: [
					'@locale en',
					'---',
					'default = {$first-name} {$first_name} {$user.name}',
					'LOCALE = locale',
					'markup = {#b}bold{/b}',
					"it\\'s = quoted",
					'con = device',
					'crlf = a\\r\\nb {$x}',
					'',
				].join('\n'),
			},
			{ path: 'fr.poly', text: '@locale fr\n---\nLOCALE = langue\n' },
		]));
	});

	afterAll(() => {
		cleanup('.e2e-tmp-names');
	});

	it('generates valid modules for reserved words, clashing names, and non-identifier variables', () => {
		expect(m['default']({ 'first-name': 'a', first_name: 'b', 'user.name': 'c' })).toBe('a b c');
		expect(m['LOCALE']()).toBe('locale');
		expect(partsToString(m['markup']() as unknown as MarkupPart[])).toBe('bold');
		expect(m["it's"]()).toBe('quoted');
		expect(m['con']()).toBe('device');
	});

	it('preserves carriage returns in interpolated text', () => {
		expect(m['crlf']({ x: 'c' })).toBe('a\r\nb c');
	});
});

describe('number semantics', () => {
	let m: Generated['m'];

	beforeAll(async () => {
		({ m } = await buildAndImport('.e2e-tmp-numbers', [
			{
				path: 'en.poly',
				text: [
					'@locale en',
					'---',
					'whole = {$n :integer}',
					'exact =',
					'  .input {$n :integer}',
					'  .match $n',
					'  2 {{two}}',
					'  * {{other}}',
					'inherited =',
					'  .local $a = {$n :number minimumFractionDigits=2}',
					'  {{{$a :number}}}',
					'fraction =',
					'  .local $a = {$n :integer}',
					'  {{{$a :number minimumFractionDigits=2}}}',
					'floor =',
					'  .input {$n :number maximumFractionDigits=0 roundingMode=floor}',
					'  .match $n',
					'  one {{{$n} one}}',
					'  * {{{$n} other}}',
					'',
				].join('\n'),
			},
		]));
	});

	afterAll(() => {
		cleanup('.e2e-tmp-numbers');
	});

	it('rounds :integer half up, like the reference implementation', () => {
		expect(m['whole']({ n: 2.5 })).toBe('3');
		expect(m['whole']({ n: -1.5 })).toBe('-1');
	});

	it('matches exact keys against the rounded :integer value', () => {
		expect(m['exact']({ n: 1.6 })).toBe('two');
		expect(m['exact']({ n: 2.4 })).toBe('two');
		expect(m['exact']({ n: 2.5 })).toBe('other');
	});

	it('inherits options through a re-annotated local', () => {
		expect(m['inherited']({ n: 1 })).toBe('1.00');
		expect(m['fraction']({ n: 2.5 })).toBe('3.00');
	});

	it('selects the plural category of the formatted value', () => {
		expect(m['floor']({ n: 1.9 })).toBe('1 one');
	});
});

describe('multiple selectors', () => {
	let m: Generated['m'];

	beforeAll(async () => {
		({ m } = await buildAndImport('.e2e-tmp-multi', [fixture('multi-selector/en.poly')]));
	});

	afterAll(() => {
		cleanup('.e2e-tmp-multi');
	});

	it('selects across multiple selectors, most-significant first', () => {
		expect(m['tasks']({ role: 'admin', count: 1 })).toBe('You have 1 admin task.');
		expect(m['tasks']({ role: 'admin', count: 3 })).toBe('You have 3 admin tasks.');
		expect(m['tasks']({ role: 'guest', count: 1 })).toBe('You have 1 task.');
		expect(m['tasks']({ role: 'guest', count: 7 })).toBe('You have 7 tasks.');
	});
});

describe('local bindings', () => {
	let m: Generated['m'];

	beforeAll(async () => {
		({ m } = await buildAndImport('.e2e-tmp-locals', [fixture('locals/en.poly')]));
	});

	afterAll(() => {
		cleanup('.e2e-tmp-locals');
	});

	it('formats a local reused within one pattern identically at each use', () => {
		const money = new Intl.NumberFormat('en', { minimumFractionDigits: 2, style: 'decimal' }).format(1234.5);
		expect(m['balance']({ amount: 1234.5 })).toBe(`Balance: ${money} (pending ${money})`);
	});

	it('selects on a local through the input it annotates', () => {
		expect(m['likes']({ count: 1 })).toBe('1 like');
		expect(m['likes']({ count: 1200 })).toBe('1,200 likes');
		expect(m['requests']({ count: 0 })).toBe('No requests');
		expect(m['requests']({ count: 1 })).toBe('1 request');
		expect(m['requests']({ count: 3 })).toBe('3 requests');
	});

	it('formats a local declared from another annotated local', () => {
		expect(m['rounded']({ value: 2.5 })).toBe('2.50 is about 3');
	});
});

describe('custom functions', () => {
	let m: Generated['m'];
	let setLocale: Generated['setLocale'];

	beforeAll(async () => {
		({ m, setLocale } = await buildAndImport(
			'.e2e-tmp-functions',
			[fixture('functions/en.poly'), fixture('functions/fr.poly')],
			'../src/__fixtures__/functions/functions.ts',
		));
		setLocale('en');
	});

	afterAll(() => {
		cleanup('.e2e-tmp-functions');
	});

	it('calls a custom function with literal options', () => {
		expect(m['ago']({ days: -1 })).toBe('Posted 1 day ago');
	});

	it('resolves variable options from inputs', () => {
		expect(m['joined']({ name: 'Mary', unit: 'day', value: -1 })).toBe(
			'Mary joined yesterday, yesterday to be exact',
		);
		expect(m['joined']({ name: 'Mary', unit: 'week', value: -2 })).toBe(
			'Mary joined 2 weeks ago, 2 weeks ago to be exact',
		);
	});

	it('imports a namespaced function by its string export name', () => {
		expect(m['shouted']({ word: 'hey' })).toBe('HEY!');
	});

	it('selects with a custom function, backtracking through its preferences', () => {
		expect(m['spelling']({ lang: 'en-GB', n: 1 })).toBe('one colour in en-GB');
		expect(m['spelling']({ lang: 'en-GB', n: 5 })).toBe('5 colors');
		expect(m['spelling']({ lang: 'en-US', n: 1 })).toBe('1 colors');
		expect(m['spelling']({ lang: 'fr', n: 5 })).toBe('5 things');
	});

	it('selects with a custom function that returns a single key', () => {
		expect(m['greeting']({ hour: 9 })).toBe('Good morning');
		expect(m['greeting']({ hour: 20 })).toBe('Good evening');
	});

	it('passes the branch locale from inside a plural variant', () => {
		expect(m['reminder']({ days: 1, n: 1 }, { locale: 'en' })).toBe('One reminder in 1 day');
		expect(m['reminder']({ days: 1, n: 1 }, { locale: 'fr' })).toBe('Un rappel dans 1 jour');
	});

	it('passes the branch locale', () => {
		setLocale('fr');
		expect(m['ago']({ days: -1 })).toBe('Publié il y a 1 jour');
		setLocale('en');
	});
});

describe('default function formatting', () => {
	let m: Generated['m'];

	beforeAll(async () => {
		({ m } = await buildAndImport('.e2e-tmp-formats', [fixture('formats/en.poly')]));
	});

	afterAll(() => {
		cleanup('.e2e-tmp-formats');
	});

	// compare against the host's `Intl` output for a fixed instant.
	const instant = new Date(Date.UTC(2024, 0, 6, 9, 5, 30));
	const date = (options: Intl.DateTimeFormatOptions): string =>
		new Intl.DateTimeFormat('en', options).format(instant);
	const number = (value: number, options: Intl.NumberFormatOptions): string =>
		new Intl.NumberFormat('en', options).format(value);

	it('applies the :date / :time / :datetime defaults', () => {
		expect(m['day']({ d: instant })).toBe(date({ day: 'numeric', month: 'short', year: 'numeric' }));
		expect(m['clock']({ d: instant })).toBe(date({ hour: 'numeric', minute: 'numeric' }));
		expect(m['stamp']({ d: instant })).toBe(
			date({ day: 'numeric', hour: 'numeric', minute: 'numeric', month: 'short', year: 'numeric' }),
		);
	});

	it('applies date/time option overrides', () => {
		expect(m['longdate']({ d: instant })).toBe(
			date({ day: 'numeric', month: 'long', weekday: 'long', year: 'numeric' }),
		);
		expect(m['seconds']({ d: instant })).toBe(
			date({ hour: 'numeric', minute: 'numeric', second: 'numeric' }),
		);
	});

	it('applies :number option overrides', () => {
		expect(m['rounded']({ n: 1234.56 })).toBe(
			number(1234.56, { maximumFractionDigits: 0, style: 'decimal' }),
		);
		expect(m['plain']({ n: 1234.5 })).toBe(number(1234.5, { style: 'decimal', useGrouping: false }));
		expect(m['signed']({ n: 42 })).toBe(number(42, { signDisplay: 'always', style: 'decimal' }));
	});

	it('selects ordinal plural categories', () => {
		expect(m['rank']({ n: 1 })).toBe('1st');
		expect(m['rank']({ n: 2 })).toBe('2nd');
		expect(m['rank']({ n: 3 })).toBe('3rd');
		expect(m['rank']({ n: 4 })).toBe('4th');
		expect(m['rank']({ n: 11 })).toBe('11th');
		expect(m['rank']({ n: 21 })).toBe('21st');
		expect(m['rank']({ n: 22 })).toBe('22nd');
		expect(m['rank']({ n: 23 })).toBe('23rd');
	});
});

describe('markup output', () => {
	let m: Generated['m'];
	let setLocale: Generated['setLocale'];

	beforeAll(async () => {
		({ m, setLocale } = await buildAndImport('.e2e-tmp-markup', [
			fixture('markup/en.poly'),
			fixture('markup/fr.poly'),
		]));
		setLocale('en');
	});

	afterAll(() => {
		cleanup('.e2e-tmp-markup');
	});

	const parts = (key: string, inputs?: unknown): MarkupPart[] => m[key](inputs) as unknown as MarkupPart[];
	const concat = (children: string[]): string => children.join('');

	it('projects to plain text via partsToString, dropping wrappers', () => {
		expect(partsToString(parts('cta'))).toBe('Click here to continue.');
		expect(partsToString(parts('notice'))).toBe('Heads upstay tuned.');
	});

	it('folds parts into a string target via render', () => {
		const html = render(parts('cta'), { link: ({ children }) => `<a>${concat(children)}</a>` });
		expect(concat(html)).toBe('Click <a>here</a> to continue.');
	});

	it('reconstructs nested markup and hands options/attributes to renderers', () => {
		const html = render(parts('docs', { url: '/docs' }), {
			link: ({ attributes, children, options }) =>
				`<a href="${String(options.to)}" data-track="${attributes.track === true}">${concat(children)}</a>`,
			strong: ({ children }) => `<strong>${concat(children)}</strong>`,
		});
		expect(concat(html)).toBe('Read <a href="/docs" data-track="true"><strong>the docs</strong></a>.');
	});

	it('passes a local markup option through as its input value', () => {
		const html = render(parts('profile', { url: '/profile' }), {
			link: ({ children, options }) => `<a href="${String(options.to)}">${concat(children)}</a>`,
		});
		expect(concat(html)).toBe('Visit <a href="/profile">the profile</a>.');
	});

	it('switches markup locales and renders select leaves', () => {
		setLocale('fr');
		expect(partsToString(parts('cta'))).toBe('Cliquez ici pour continuer.');
		const one = render(parts('count', { n: 1 }), { b: ({ children }) => `*${concat(children)}*` });
		expect(concat(one)).toBe('*1* nouvel élément');
		setLocale('en');
		const many = render(parts('count', { n: 5 }), { b: ({ children }) => `*${concat(children)}*` });
		expect(concat(many)).toBe('*5* new items');
	});
});
