import { AsyncLocalStorage } from 'node:async_hooks';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import type { SourceFile } from '../diagnostic.ts';

import { compile } from './emit.ts';

const fixture = (path: string): SourceFile => ({
	path,
	text: readFileSync(new URL(`../__fixtures__/${path}`, import.meta.url), 'utf8'),
});

interface Generated {
	m: Record<string, (...args: unknown[]) => string>;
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
		writeFileSync(target, file.content);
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
		expect(m['greeting']({ locale: 'en' })).toBe('Hello!');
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
		expect(m['markup']({ b: String })).toEqual(['bold']);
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
					'once = {$n :number minimumFractionDigits=7}',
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

	it('creates each formatter once', () => {
		const spy = vi.spyOn(Intl, 'NumberFormat');
		m['once']({ n: 1 });
		m['once']({ n: 2 });
		expect(spy).toHaveBeenCalledTimes(1);
		spy.mockRestore();
	});

	it('selects the plural category of the formatted value', () => {
		expect(m['floor']({ n: 1.9 })).toBe('1 one');
	});
});

describe('standard functions', () => {
	let m: Generated['m'];

	beforeAll(async () => {
		({ m } = await buildAndImport('.e2e-tmp-standard', [
			{
				path: 'en.poly',
				text: [
					'@locale en',
					'---',
					'price = {$n :currency currency=EUR}',
					'priced = {$n :currency currency=$code fractionDigits=0}',
					'share = {$n :percent}',
					'progress =',
					'  .input {$n :percent}',
					'  .match $n',
					'  100 {{done}}',
					'  * {{{$n} done}}',
					'distance = {$n :unit unit=kilometer unitDisplay=long}',
					'likes =',
					'  .input {$n :integer}',
					'  .local $others = {$n :offset subtract=1}',
					'  .match $n $others',
					'  0 * {{nobody}}',
					'  1 * {{you}}',
					'  * one {{you and {$others} other}}',
					'  * * {{you and {$others} others}}',
					'when = {$d :datetime timeZone=$zone calendar=$calendar}',
					'literal = {5 :offset add=2}',
					'',
				].join('\n'),
			},
		]));
	});

	afterAll(() => {
		cleanup('.e2e-tmp-standard');
	});

	it('formats currencies, with the currency fixed or supplied', () => {
		expect(m['price']({ n: 5 })).toBe('€5.00');
		expect(m['priced']({ code: 'EUR', n: 5 })).toBe('€5');
		expect(m['priced']({ code: 'USD', n: 5 })).toBe('$5');
	});

	it('reuses formatters for supplied currencies, up to a limit', () => {
		const spy = vi.spyOn(Intl, 'NumberFormat');
		const codes = Array.from(
			{ length: 65 },
			(_, i) => `X${String.fromCharCode(65 + (i % 26), 65 + Math.floor(i / 26))}`,
		);
		m['priced']({ code: codes[0], n: 1 });
		m['priced']({ code: codes[0], n: 2 });
		expect(spy).toHaveBeenCalledTimes(1);
		for (const code of codes) {
			m['priced']({ code, n: 1 });
		}
		expect(spy).toHaveBeenCalledTimes(65);
		m['priced']({ code: codes[64], n: 1 });
		expect(spy).toHaveBeenCalledTimes(65);
		m['priced']({ code: codes[0], n: 1 });
		expect(spy).toHaveBeenCalledTimes(66);
		spy.mockRestore();
	});

	it('formats percentages and selects on the displayed number', () => {
		expect(m['share']({ n: 0.25 })).toBe('25%');
		expect(m['progress']({ n: 1 })).toBe('done');
		expect(m['progress']({ n: 0.5 })).toBe('50% done');
	});

	it('formats units', () => {
		expect(m['distance']({ n: 3 })).toBe('3 kilometers');
	});

	it('formats and selects on an offset', () => {
		expect([0, 1, 2, 5].map((n) => m['likes']({ n }))).toEqual([
			'nobody',
			'you',
			'you and 1 other',
			'you and 4 others',
		]);
		expect(m['literal']()).toBe('7');
	});

	it('reads the time zone and calendar from variables', () => {
		const d = new Date(Date.UTC(2024, 0, 1, 12));
		const options = {
			day: 'numeric',
			hour: 'numeric',
			minute: 'numeric',
			month: 'short',
			year: 'numeric',
		} as const;
		for (const timeZone of ['UTC', 'Asia/Tokyo']) {
			const expected = new Intl.DateTimeFormat('en', { ...options, calendar: 'buddhist', timeZone }).format(
				d,
			);
			expect(m['when']({ calendar: 'buddhist', d, zone: timeZone })).toBe(expected);
		}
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

	beforeAll(async () => {
		({ m } = await buildAndImport('.e2e-tmp-markup', [fixture('markup/en.poly'), fixture('markup/fr.poly')]));
	});

	afterAll(() => {
		cleanup('.e2e-tmp-markup');
	});

	type Tag = (children: string[], options: Record<string, string>) => string;
	const wrap =
		(name: string): Tag =>
		(children) =>
			`<${name}>${children.join('')}</${name}>`;
	const link: Tag = (children, { to }) => `<a href="${to}">${children.join('')}</a>`;

	it('returns text and rendered elements in order', () => {
		expect(m['cta']({ link: wrap('a') })).toEqual(['Click ', '<a>here</a>', ' to continue.']);
	});

	it('renders standalone elements without children', () => {
		const br = (...args: unknown[]): unknown => args;
		expect(m['notice']({ br })).toEqual(['Heads up', [[], {}], 'stay tuned.']);
	});

	it('renders nested elements inside out and passes options', () => {
		expect(m['docs']({ url: '/docs' }, { link, strong: wrap('b') })).toEqual([
			'Read ',
			'<a href="/docs"><b>the docs</b></a>',
			'.',
		]);
	});

	it('passes a local markup option through as its input value', () => {
		expect(m['profile']({ url: '/profile' }, { link })).toEqual([
			'Visit ',
			'<a href="/profile">the profile</a>',
			'.',
		]);
	});

	it('switches markup locales and renders select leaves', () => {
		const tags = { b: wrap('b') };
		expect(m['count']({ n: 1 }, tags, { locale: 'fr' })).toEqual(['<b>1</b>', ' nouvel élément']);
		expect(m['count']({ n: 5 }, tags)).toEqual(['<b>5</b>', ' new items']);
	});
});
