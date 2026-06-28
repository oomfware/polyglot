import { format } from '@oomfware/kempt';

import { type Mf2, parseMessage } from '../message/parse.ts';
import type { Resource } from '../resource/data-model.ts';
import { parseResource } from '../resource/parse.ts';

import { dottedKey, messagePath, messageSpecifier } from './identifier.ts';
import { intlModule, IntlRegistry } from './intl.ts';
import { compileMessage, type CompileWarning, inMessage } from './message.ts';

/** options for a compilation run. */
export interface CompileOptions {
	/** the fallback locale; a resource must provide it. */
	baseLocale: string;
	/**
	 * module exporting `CustomFunction` objects by MF2 name.
	 * relative specifiers (`./`, `../`) resolve against the output root.
	 */
	functions?: string;
	/** `.poly` resource sources, each with `@locale`. */
	resources: string[];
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
	locale: string;
	resource: Resource<string>;
}

interface MessageGroup {
	byLocale: Map<string, Mf2.Message>;
	path: string[];
}

const localeOf = (resource: Resource<string>): string => {
	const meta = resource.meta.find((entry) => entry.key === 'locale');
	if (meta === undefined || meta.value === '') {
		throw new Error('resource is missing its @locale');
	}
	return meta.value;
};

const group = (resources: ParsedResource[]): Map<string, MessageGroup> => {
	const messages = new Map<string, MessageGroup>();
	for (const { locale, resource } of resources) {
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
				existing.byLocale.set(
					locale,
					inMessage(path, locale, () => parseMessage(entry.value)),
				);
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
 * @throws Error when a resource lacks `@locale` or a base-locale entry is missing
 */
export const compile = (options: CompileOptions): CompileResult => {
	const { baseLocale, functions } = options;
	const parsed = options.resources.map((source) => {
		const resource = parseResource(source);
		return { locale: localeOf(resource), resource };
	});
	const locales = [...new Set(parsed.map((resource) => resource.locale))].toSorted();
	if (!locales.includes(baseLocale)) {
		throw new Error(`no resource provides the base locale ${baseLocale}`);
	}

	const messages = group(parsed);
	const groups = [...messages.entries()]
		.toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
		.map(([, value]) => value);
	for (const { byLocale, path } of groups) {
		if (!byLocale.has(baseLocale)) {
			throw new Error(`message ${dottedKey(path)} has no entry for the base locale ${baseLocale}`);
		}
	}

	const registry = new IntlRegistry();
	const warnings: CompileWarning[] = [];
	const files: GeneratedFile[] = groups.map((messageGroup) => {
		const compiled = compileMessage({
			baseLocale,
			functions,
			messages: messageGroup.byLocale,
			path: messageGroup.path,
			registry,
		});
		warnings.push(...compiled.warnings);
		return { content: compiled.content, path: messagePath(messageGroup.path) };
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
