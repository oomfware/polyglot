import { format } from '@oomfware/kempt';

import { CompileError, type SourceFile } from '../diagnostic.ts';
import { parseMessage } from '../message/parse.ts';
import type { Resource } from '../resource/data-model.ts';
import { parseResource } from '../resource/parse.ts';

import { dottedKey, messagePath, messageSpecifier } from './identifier.ts';
import { intlModule, IntlRegistry } from './intl.ts';
import {
	compileMessage,
	type CompileWarning,
	inMessage,
	type MessageOrigin,
	type SourcedMessage,
} from './message.ts';

/** options for a compilation run. */
export interface CompileOptions {
	/** the fallback locale; a resource must provide it. */
	baseLocale: string;
	/**
	 * module exporting `CustomFunction` objects by MF2 name.
	 * relative specifiers (`./`, `../`) resolve against the output root.
	 */
	functions?: string;
	/** `.poly` resources, each with `@locale`. paths only label diagnostics. */
	resources: SourceFile[];
}

/** a generated file to write under the output root. */
export interface GeneratedFile {
	/** file contents. */
	content: string;
	/** POSIX path relative to the output root. */
	path: string;
}

/** compilation output. */
export interface CompileResult {
	/** generated files. */
	files: GeneratedFile[];
	/** non-fatal diagnostics. */
	warnings: CompileWarning[];
}

interface ParsedResource {
	file: SourceFile;
	locale: string;
	resource: Resource<string>;
}

interface MessageGroup {
	// parse one group at a time to limit memory use.
	byLocale: Map<string, { origin: MessageOrigin; source: string }>;
	path: string[];
}

// resource parse errors carry spans relative to the resource text.
const parseFile = (file: SourceFile): Resource<string> => {
	try {
		return parseResource(file.text);
	} catch (error) {
		if (error instanceof CompileError) {
			error.file ??= file;
		}
		throw error;
	}
};

const localeOf = (file: SourceFile, resource: Resource<string>): string => {
	const meta = resource.meta.find((entry) => entry.key === 'locale');
	if (meta === undefined || meta.value === '') {
		throw new CompileError('resource is missing its @locale', {
			file,
			notes: ['add a locale declaration, e.g. `@locale en`, before the `---` line'],
		});
	}
	return meta.value;
};

const group = (resources: ParsedResource[]): Map<string, MessageGroup> => {
	const messages = new Map<string, MessageGroup>();
	for (const { file, locale, resource } of resources) {
		for (const section of resource.sections) {
			for (const entry of section.entries) {
				if (entry.type !== 'entry') {
					continue;
				}
				const path = [...section.id, ...entry.id];
				const key = dottedKey(path);
				let existing = messages.get(key);
				if (existing === undefined) {
					existing = { byLocale: new Map(), path };
					messages.set(key, existing);
				}
				existing.byLocale.set(locale, {
					origin: { file, id: entry.idSpan, offsets: entry.valueOffsets },
					source: entry.value,
				});
			}
		}
	}
	return messages;
};

const runtimeModule = (baseLocale: string, locales: string[]): string =>
	`export const baseLocale = ${JSON.stringify(baseLocale)};

export const availableLocales: readonly string[] = ${JSON.stringify(locales)};

export let LOCALE: string = baseLocale;

/** set the active locale, falling back to the base locale when the requested one is unavailable. */
export const setLocale = (locale: string): void => {
	if (availableLocales.includes(locale)) {
		LOCALE = locale;
		return;
	}
	const language = locale.split('-')[0];
	if (availableLocales.includes(language)) {
		LOCALE = language;
		return;
	}
	LOCALE = baseLocale;
};
`;

const indexModule = (groups: MessageGroup[]): string =>
	`${groups
		.map(({ path }) => `export { ${JSON.stringify(dottedKey(path))} } from '${messageSpecifier(path)}';`)
		.join('\n')}\n`;

/**
 * compile resources into TypeScript modules.
 * @param options the compilation options
 * @returns generated files and warnings
 * @throws CompileError when a resource or message is invalid or unsupported, a resource lacks
 *   `@locale`, or a message lacks a base-locale entry
 */
export const compile = (options: CompileOptions): CompileResult => {
	const { baseLocale, functions } = options;
	const parsed = options.resources.map((file): ParsedResource => {
		const resource = parseFile(file);
		return { file, locale: localeOf(file, resource), resource };
	});
	const locales = [...new Set(parsed.map((resource) => resource.locale))].toSorted();
	if (!locales.includes(baseLocale)) {
		throw new CompileError(`no resource provides the base locale ${baseLocale}`, {
			notes: [locales.length === 0 ? 'no resources were given' : `resources provide ${locales.join(', ')}`],
		});
	}

	const groups = [...group(parsed).entries()]
		.toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
		.map(([, value]) => value);
	for (const { byLocale, path } of groups) {
		if (!byLocale.has(baseLocale)) {
			const [[, first]] = byLocale;
			throw new CompileError(`message ${dottedKey(path)} has no entry for the base locale ${baseLocale}`, {
				file: first.origin.file,
				label: 'translated here',
				notes: [`add ${dottedKey(path)} to the ${baseLocale} resource`],
				span: first.origin.id,
			});
		}
	}

	const registry = new IntlRegistry();
	const warnings: CompileWarning[] = [];
	const files: GeneratedFile[] = groups.map(({ byLocale, path }) => {
		const messages = new Map<string, SourcedMessage>();
		for (const [locale, { origin, source }] of byLocale) {
			messages.set(locale, {
				message: inMessage({ locale, origin, path }, () => parseMessage(source)),
				origin,
			});
		}
		const compiled = compileMessage({ baseLocale, functions, messages, path, registry });
		warnings.push(...compiled.warnings);
		return { content: compiled.content, path: messagePath(path) };
	});

	for (const instance of registry.list()) {
		files.push({ content: format(intlModule(instance)), path: instance.path });
	}

	files.push(
		{ content: format(indexModule(groups)), path: 'messages/_index.ts' },
		{ content: format(`export * as m from './messages/_index.ts';`), path: 'messages.ts' },
		{ content: format(runtimeModule(baseLocale, locales)), path: 'runtime.ts' },
		{
			content: format(`export * as m from './messages/_index.ts'; export * from './runtime.ts';`),
			path: 'index.ts',
		},
	);
	return { files, warnings };
};
