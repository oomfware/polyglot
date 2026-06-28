import type { Comment, Entry, Metadata, Resource, Section } from './data-model.ts';

// draft W3C grammar: https://github.com/w3c/i18n-discuss/blob/gh-pages/explainers/message-resource.abnf

/** thrown when source violates the message resource grammar. */
export class ResourceParseError extends Error {
	/** the 1-based source line. */
	readonly line: number;

	constructor(message: string, line: number) {
		super(`${message} (line ${line})`);
		this.line = line;
		this.name = 'ResourceParseError';
	}
}

// #region line classification

const isBlank = (line: string): boolean => /^[ \t]*$/.test(line);

const isFrontmatter = (line: string): boolean => /^---[ \t]*$/.test(line);

const isSectionHead = (line: string): boolean => line.startsWith('[');

const trimComment = (line: string): string =>
	line
		.slice(1)
		.replace(/^[ \t]/, '')
		.replace(/[ \t]+$/, '');

// #endregion

// #region escapes

const HEX = /^[0-9a-fA-F]+$/;

const fromHex = (raw: string, at: number, length: number, lineNo: number): string => {
	const hex = raw.slice(at + 2, at + 2 + length);
	if (hex.length !== length || !HEX.test(hex)) {
		throw new ResourceParseError(`invalid \\${raw[at + 1]} escape`, lineNo);
	}
	const code = parseInt(hex, 16);
	if (code > 0x10ffff) {
		throw new ResourceParseError(`escape \\${raw[at + 1]} is out of range`, lineNo);
	}
	return String.fromCodePoint(code);
};

// preserve MF2 escapes while decoding resource escapes.
const unescapeValue = (raw: string, lineNo: number): string => {
	let out = '';
	for (let i = 0; i < raw.length; i++) {
		const c = raw[i];
		if (c !== '\\') {
			out += c;
			continue;
		}
		const next = raw[i + 1];
		switch (next) {
			case '\\':
			case '{':
			case '|':
			case '}': {
				out += '\\' + next;
				i++;
				break;
			}
			case '\n': {
				i++;
				break;
			}
			case ' ': {
				out += ' ';
				i++;
				break;
			}
			case 'n': {
				out += '\n';
				i++;
				break;
			}
			case 'r': {
				out += '\r';
				i++;
				break;
			}
			case 't': {
				out += '\t';
				i++;
				break;
			}
			case 'x': {
				out += fromHex(raw, i, 2, lineNo);
				i += 3;
				break;
			}
			case 'u': {
				out += fromHex(raw, i, 4, lineNo);
				i += 5;
				break;
			}
			case 'U': {
				out += fromHex(raw, i, 6, lineNo);
				i += 7;
				break;
			}
			default: {
				throw new ResourceParseError(`invalid escape \\${next ?? ''}`, lineNo);
			}
		}
	}
	return out;
};

// #endregion

// #region identifiers

// split an identifier without treating escaped dots as separators.
const parseId = (raw: string, lineNo: number): string[] => {
	const segments: string[] = [];
	let current = '';
	for (let i = 0; i < raw.length; i++) {
		const c = raw[i];
		if (c === '\\') {
			const next = raw[i + 1];
			if (next === undefined) {
				throw new ResourceParseError('trailing backslash in identifier', lineNo);
			}
			current += next;
			i++;
			continue;
		}
		if (c === '.') {
			segments.push(current.trim());
			current = '';
			continue;
		}
		current += c;
	}
	segments.push(current.trim());
	return segments.map((segment) => {
		if (segment === '') {
			throw new ResourceParseError('empty identifier segment', lineNo);
		}
		return segment;
	});
};

// #endregion

// #region values

interface ParsedValue {
	next: number;
	value: string;
}

// join indented continuation lines before unescaping.
const parseValue = (lines: string[], start: number, column: number, lineNo: number): ParsedValue => {
	const parts = [lines[start].slice(column)];
	let next = start + 1;
	for (; next < lines.length; next++) {
		const line = lines[next];
		if (!/^[ \t]/.test(line) || isBlank(line)) {
			break;
		}
		parts.push(line.replace(/^[ \t]+/, ''));
	}
	// omit the empty segment before a value that starts on the next line.
	const segments = parts.length > 1 && parts[0] === '' ? parts.slice(1) : parts;
	return { next, value: unescapeValue(segments.join('\n'), lineNo) };
};

// #endregion

// #region metadata

interface ParsedMetadata {
	meta: Metadata;
	next: number;
}

const parseMetadata = (lines: string[], start: number, lineNo: number): ParsedMetadata => {
	const line = lines[start];
	const body = line.slice(1);
	const space = body.search(/[ \t]/);
	if (space === -1) {
		return { meta: { key: body, value: '' }, next: start + 1 };
	}
	let column = 1 + space;
	while (column < line.length && (line[column] === ' ' || line[column] === '\t')) {
		column++;
	}
	const parsed = parseValue(lines, start, column, lineNo);
	return { meta: { key: body.slice(0, space), value: parsed.value }, next: parsed.next };
};

// #endregion

// #region sections and entries

const parseSectionHead = (line: string, lineNo: number): string[] => {
	const match = /^\[[ \t]*(.*?)[ \t]*\][ \t]*$/.exec(line);
	if (match === null) {
		throw new ResourceParseError('invalid section header', lineNo);
	}
	return parseId(match[1], lineNo);
};

interface EntryHead {
	id: string[];
	valueColumn: number;
}

const parseEntryHead = (line: string, lineNo: number): EntryHead => {
	let raw = '';
	let i = 0;
	for (; i < line.length; i++) {
		const c = line[i];
		if (c === '\\') {
			raw += c + (line[i + 1] ?? '');
			i++;
			continue;
		}
		if (c === '=') {
			break;
		}
		raw += c;
	}
	if (i >= line.length) {
		throw new ResourceParseError('expected `=` in entry', lineNo);
	}
	let valueColumn = i + 1;
	while (valueColumn < line.length && (line[valueColumn] === ' ' || line[valueColumn] === '\t')) {
		valueColumn++;
	}
	return { id: parseId(raw.trim(), lineNo), valueColumn };
};

// #endregion

// #region driver

const emptySection = (): Section<string> => ({ comment: '', entries: [], id: [], meta: [] });

const isMeaningful = (section: Section<string>): boolean =>
	section.id.length > 0 || section.entries.length > 0 || section.comment !== '' || section.meta.length > 0;

/**
 * parse a message resource.
 * @param source the resource source
 * @returns the parsed resource with resource escapes decoded and MF2 escapes preserved
 * @throws ResourceParseError when the source violates the grammar
 */
export const parseResource = (source: string): Resource<string> => {
	const lines = source.split(/\r\n|\n/);
	const resource: Resource<string> = { comment: '', meta: [], sections: [] };

	let start = 0;
	const frontmatter = lines.findIndex(isFrontmatter);
	if (frontmatter !== -1) {
		const comment: string[] = [];
		let i = 0;
		while (i < frontmatter) {
			const line = lines[i];
			if (isBlank(line)) {
				i++;
			} else if (line.startsWith('#')) {
				comment.push(trimComment(line));
				i++;
			} else if (line.startsWith('@')) {
				const parsed = parseMetadata(lines, i, i + 1);
				resource.meta.push(parsed.meta);
				i = parsed.next;
			} else {
				throw new ResourceParseError('unexpected content before frontmatter separator', i + 1);
			}
		}
		resource.comment = comment.join('\n');
		start = frontmatter + 1;
	}

	let section = emptySection();
	let pendingComment: string[] = [];
	let pendingMeta: Metadata[] = [];

	const flushPending = (lineNo: number): void => {
		if (pendingMeta.length > 0) {
			throw new ResourceParseError('metadata must attach to an entry or section', lineNo);
		}
		if (pendingComment.length > 0) {
			const comment: Comment = { comment: pendingComment.join('\n'), type: 'comment' };
			section.entries.push(comment);
			pendingComment = [];
		}
	};

	for (let i = start; i < lines.length; i++) {
		const lineNo = i + 1;
		const line = lines[i];
		if (isBlank(line)) {
			flushPending(lineNo);
			continue;
		}
		if (line.startsWith('#')) {
			pendingComment.push(trimComment(line));
			continue;
		}
		if (line.startsWith('@')) {
			const parsed = parseMetadata(lines, i, lineNo);
			pendingMeta.push(parsed.meta);
			i = parsed.next - 1;
			continue;
		}
		if (isSectionHead(line)) {
			if (isMeaningful(section)) {
				resource.sections.push(section);
			}
			section = {
				comment: pendingComment.join('\n'),
				entries: [],
				id: parseSectionHead(line, lineNo),
				meta: pendingMeta,
			};
			pendingComment = [];
			pendingMeta = [];
			continue;
		}
		const head = parseEntryHead(line, lineNo);
		const parsed = parseValue(lines, i, head.valueColumn, lineNo);
		const entry: Entry<string> = {
			comment: pendingComment.join('\n'),
			id: head.id,
			meta: pendingMeta,
			type: 'entry',
			value: parsed.value,
		};
		section.entries.push(entry);
		pendingComment = [];
		pendingMeta = [];
		i = parsed.next - 1;
	}

	flushPending(lines.length);
	if (isMeaningful(section)) {
		resource.sections.push(section);
	}
	return resource;
};

// #endregion
