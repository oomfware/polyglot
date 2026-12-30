import { format } from '@oomfware/kempt';

import { CompileError, locationOf, type SourceFile } from '../diagnostic.ts';
import { parseMessage } from '../message/parse.ts';
import type { Resource } from '../resource/data-model.ts';
import { formatId, parseResource } from '../resource/parse.ts';

import { dottedKey, messagePath, messageSpecifier, quote } from './identifier.ts';
import { CACHE_MODULE, intlModule, IntlRegistry } from './intl.ts';
import {
	compileMessage,
	type CompileWarning,
	inMessage,
	type MessageOrigin,
	type SourcedMessage,
} from './message.ts';

/** options for a compilation run. */
export interface CompileOptions {
	/** fallback locale; a resource must provide it. */
	baseLocale: string;
	/**
	 * module exporting custom functions by MF2 name. relative specifiers (`./`, `../`) resolve against the
	 * output root.
	 */
	functions?: string;
	/** `.poly` resources, each declaring `@locale`; paths only label diagnostics. */
	resources: SourceFile[];
}

/** a file to write under the output root. */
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
	resource: Resource;
}

interface MessageGroup {
	// parse one group at a time to limit memory use.
	byLocale: Map<string, { origin: MessageOrigin; source: string }>;
	path: string[];
}

// resource parse errors carry spans relative to the resource text.
const parseFile = (file: SourceFile): Resource => {
	try {
		return parseResource(file.text);
	} catch (error) {
		if (error instanceof CompileError) {
			error.file ??= file;
		}
		throw error;
	}
};

// canonical tags make locale comparison exact and keep them safe in generated filenames.
const canonicalLocale = (tag: string): string | undefined => {
	try {
		return Intl.getCanonicalLocales(tag)[0];
	} catch {
		return undefined;
	}
};

const LOCALE_NOTE = 'use a BCP 47 language tag, e.g. `en` or `pt-BR`';

const localeOf = (file: SourceFile, resource: Resource): string => {
	const meta = resource.meta.find((entry) => entry.key === 'locale');
	if (meta === undefined || meta.value === '') {
		throw new CompileError('resource is missing its @locale', {
			file,
			notes: ['add a locale declaration, e.g. `@locale en`, before the `---` line'],
			span: meta?.span,
		});
	}
	const locale = canonicalLocale(meta.value);
	if (locale === undefined) {
		throw new CompileError(`invalid @locale ${JSON.stringify(meta.value)}`, {
			file,
			notes: [LOCALE_NOTE],
			span: meta.span,
		});
	}
	return locale;
};

// the first definition in any locale, for diagnostics.
const firstOrigin = (group: MessageGroup): MessageOrigin => group.byLocale.values().next().value!.origin;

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
				} else if (existing.path.some((segment, index) => segment !== path[index])) {
					const other = firstOrigin(existing);
					throw new CompileError(
						`messages ${formatId(existing.path)} and ${formatId(path)} both have the key ${key}`,
						{
							file,
							label: 'conflicting identifier',
							notes: [`the other is defined at ${locationOf(other.file, other.id)}`],
							span: entry.idSpan,
						},
					);
				}
				const prior = existing.byLocale.get(locale);
				if (prior !== undefined) {
					throw new CompileError(`message ${key} is defined more than once for ${locale}`, {
						file,
						label: 'redefined here',
						notes: [`first defined at ${locationOf(prior.origin.file, prior.origin.id)}`],
						span: entry.idSpan,
					});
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

// keys that differ only in case would share a file on case-insensitive file systems.
const checkFileCollisions = (groups: MessageGroup[]): void => {
	const files = new Map<string, MessageGroup>();
	for (const current of groups) {
		const file = messagePath(current.path).toLowerCase();
		const other = files.get(file);
		if (other !== undefined) {
			const origin = firstOrigin(current);
			const otherOrigin = firstOrigin(other);
			throw new CompileError(
				`messages ${formatId(other.path)} and ${formatId(current.path)} differ only in case`,
				{
					file: origin.file,
					label: 'conflicting identifier',
					notes: [
						`the other is defined at ${locationOf(otherOrigin.file, otherOrigin.id)}`,
						'generated filenames collide on case-insensitive file systems',
					],
					span: origin.id,
				},
			);
		}
		files.set(file, current);
	}
};

const runtimeModule = (baseLocale: string, locales: string[]): string =>
	`/** a locale provided by the compiled resources. */
export type Locale = ${locales.map((locale) => JSON.stringify(locale)).join(' | ')};

/** per-call options accepted by every message function. */
export interface MessageOptions {
	/** locale for this call instead of the active one. */
	locale?: Locale;
}

/** the locale whose messages the others fall back to. */
export const baseLocale: Locale = ${JSON.stringify(baseLocale)};

/** locales provided by the compiled resources. */
export const availableLocales: readonly Locale[] = ${JSON.stringify(locales)};

let lookup = (): Locale => baseLocale;

/**
 * get the active locale.
 *
 * @returns the locale messages format in; \`baseLocale\` until \`setLocale\` is called
 */
export const getLocale = (): Locale => lookup();

/**
 * set the active locale.
 *
 * @param locale the locale, or a function called for the locale of every message, e.g. to read it from an
 *   \`AsyncLocalStorage\` when requests are handled concurrently
 */
export const setLocale = (locale: Locale | (() => Locale)): void => {
	lookup = typeof locale === 'function' ? locale : () => locale;
};

/**
 * find the first requested locale that is available, dropping trailing subtags of each until one matches.
 *
 * @param requested BCP 47 tags in order of preference, e.g. \`navigator.languages\`; invalid tags are skipped
 * @returns the matching available locale, or \`undefined\` when there is none
 */
export const matchLocale = (requested: readonly string[]): Locale | undefined => {
	for (const request of requested) {
		let tag: string | undefined;
		try {
			tag = Intl.getCanonicalLocales(request)[0];
		} catch {
			continue;
		}
		while (tag) {
			const match = availableLocales.find((available) => available === tag);
			if (match !== undefined) {
				return match;
			}
			tag = tag.slice(0, Math.max(tag.lastIndexOf('-'), 0));
		}
	}
	return undefined;
};
`;

const indexModule = (groups: MessageGroup[]): string =>
	`${groups
		.map(({ path }) => `export { ${JSON.stringify(dottedKey(path))} } from ${quote(messageSpecifier(path))};`)
		.join('\n')}\n`;

/**
 * compile resources into TypeScript modules.
 *
 * @param options compilation options
 * @returns generated files and warnings
 * @throws CompileError when a resource or message is invalid or unsupported, a resource lacks `@locale`, or a
 *   message lacks a base-locale entry
 */
export const compile = (options: CompileOptions): CompileResult => {
	const { functions } = options;
	const baseLocale = canonicalLocale(options.baseLocale);
	if (baseLocale === undefined) {
		throw new CompileError(`invalid base locale ${JSON.stringify(options.baseLocale)}`, {
			notes: [LOCALE_NOTE],
		});
	}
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

	const messagesByKey = group(parsed);
	const groups = [...messagesByKey.keys()].toSorted().map((key) => messagesByKey.get(key)!);
	checkFileCollisions(groups);
	for (const current of groups) {
		if (!current.byLocale.has(baseLocale)) {
			const key = dottedKey(current.path);
			const origin = firstOrigin(current);
			throw new CompileError(`message ${key} has no entry for the base locale ${baseLocale}`, {
				file: origin.file,
				label: 'translated here',
				notes: [`add ${key} to the ${baseLocale} resource`],
				span: origin.id,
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
		const compiled = compileMessage({ baseLocale, functions, locales, messages, path, registry });
		warnings.push(...compiled.warnings);
		return { content: compiled.content, path: messagePath(path) };
	});

	const instances = registry.list();
	for (const instance of instances) {
		files.push({ content: format(intlModule(instance)), path: instance.path });
	}
	if (instances.length > 0) {
		files.push({ content: format(CACHE_MODULE.content), path: CACHE_MODULE.path });
	}

	// keep support modules outside messages/ to avoid filename collisions.
	files.push(
		{ content: format(indexModule(groups)), path: '_messages.ts' },
		{ content: format(`export * as m from './_messages.ts';`), path: 'messages.ts' },
		{ content: format(runtimeModule(baseLocale, locales)), path: 'runtime.ts' },
		{
			content: format(`export * as m from './_messages.ts'; export * from './runtime.ts';`),
			path: 'index.ts',
		},
	);
	return { files, warnings };
};
