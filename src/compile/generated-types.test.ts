import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createFileSystemLayer } from 'tsrs/fs';
import { API, formatDiagnostics } from 'tsrs/sync';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { compile } from './emit.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));

// files are only held in memory, layered over the package directory so imports of `src/` resolve.
const project = join(root, 'generated-types');
const functions = '../../src/__fixtures__/functions/functions.ts';

const config = {
	compilerOptions: { paths: { '@oomfware/polyglot': ['../src/index.ts'] }, types: [] },
	extends: '../tsconfig.json',
	exclude: [],
	include: ['.'],
};

const fixture = (path: string): string => {
	return readFileSync(new URL(`../__fixtures__/${path}`, import.meta.url), 'utf8');
};

/** compile resources into a directory of the project. */
const generate = (directory: string, sources: string[]): [path: string, content: string][] => {
	const result = compile({
		baseLocale: 'en',
		functions,
		resources: sources.map((text, index) => ({ path: `${index}.poly`, text })),
	});

	return result.files.map(({ content, path }) => [`${directory}/${path}`, content]);
};

describe('generated types', () => {
	let api: API;

	beforeAll(() => {
		api = new API({ cwd: root });
	});

	afterAll(() => {
		api.close();
	});

	const typecheck = (files: [path: string, content: string][]): string => {
		const configPath = join(project, 'tsconfig.json');
		using snapshot = api.createSnapshot({
			fileSystem: createFileSystemLayer([
				[configPath, JSON.stringify(config)],
				...files.map(([path, content]): [string, string] => [join(project, path), content]),
			]),
			openProjects: [configPath],
		});
		const { program } = snapshot.getConfiguredProject(configPath)!;
		const diagnostics = [
			...program.getConfigFileParsingDiagnostics(),
			...program.getProgramDiagnostics(),
			...program.getSyntacticDiagnostics(),
			...program.getSemanticDiagnostics(),
		];
		return formatDiagnostics(diagnostics, program);
	};

	it('typechecks every fixture', () => {
		const names = ['formats', 'locals', 'multi-selector', 'number', 'plural', 'string-select'];
		const translated = ['functions', 'locale-switch', 'markup'];
		const files = [
			...names.flatMap((name) => generate(name, [fixture(`${name}/en.poly`)])),
			...translated.flatMap((name) =>
				generate(name, [fixture(`${name}/en.poly`), fixture(`${name}/fr.poly`)]),
			),
		];
		expect(typecheck(files)).toBe('');
	});

	it('typechecks variable options and plural rounding options', () => {
		const source = `@locale en
---
price = {$n :currency currency=$code}
when = {$d :datetime timeZone=$zone calendar=$calendar}
floor =
  .input {$n :number roundingMode=floor}
  .match $n
  one {{one}}
  *   {{other}}
`;
		const usage = `import { m } from './m/index.ts';

m['price']({ code: 'EUR', n: 1 });
m['when']({ calendar: 'gregory', d: new Date(), zone: 'UTC' });
// @ts-expect-error the currency is required
m['price']({ n: 1 });
`;
		expect(typecheck([...generate('m', [source]), ['usage.ts', usage]])).toBe('');
	});

	it('types inputs and locales', () => {
		const usage = `import { m, setLocale } from './m/index.ts';

setLocale('fr');
setLocale(() => 'en');
m['greeting']();
m['greeting']({ locale: 'fr' });
m['account.role']({ kind: 'anything' });
// @ts-expect-error numbers need a function
m['welcome']({ name: 5 });
// @ts-expect-error not an available locale
m['greeting']({ locale: 'xx' });
// @ts-expect-error not an available locale
setLocale('xx');
`;
		const sources = [fixture('locale-switch/en.poly'), fixture('locale-switch/fr.poly')];
		expect(typecheck([...generate('m', sources), ['usage.ts', usage]])).toBe('');
	});

	it('types markup renderers', () => {
		const usage = `import { m } from './m/index.ts';

const join = (children: string[]): string => children.join('');

export const text: string[] = m['docs'](
	{ url: '/' },
	{ link: (children, { to }) => to + join(children), strong: join },
);
export const nodes: (string | { to: string })[] = m['profile'](
	{ url: '/' },
	{ link: (_children, { to }) => ({ to }) },
);
// @ts-expect-error missing renderer
m['docs']({ url: '/' }, { link: join });
// @ts-expect-error unknown option
m['cta']({ link: (_children, { to }) => to });
`;
		expect(typecheck([...generate('m', [fixture('markup/en.poly')]), ['usage.ts', usage]])).toBe('');
	});

	it('types inputs by the parameters of custom functions', () => {
		const usage = `import { m } from './m/index.ts';

m['joined']({ name: 'x', unit: 'day', value: 1 });
m['spelling']({ lang: 'en', n: 1 });
// @ts-expect-error wrong operand type
m['greeting']({ hour: 'x' });
// @ts-expect-error wrong option type
m['joined']({ name: 'x', unit: 'nope', value: 1 });
`;
		expect(typecheck([...generate('m', [fixture('functions/en.poly')]), ['usage.ts', usage]])).toBe('');
	});

	it('rejects a variant key that a custom selector never returns', () => {
		const source = `@locale en
---
m =
  .input {$hour :daypart}
  .match $hour
  mornin {{a}}
  *      {{b}}
`;
		expect(typecheck(generate('m', [source]))).toMatch(/m\/messages\/m\.ts.*'"mornin"' have no overlap/);
	});
});
