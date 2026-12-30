import { CompileError } from '../diagnostic.ts';
import { mapSpan, type OffsetMap, type OffsetRun, type Span } from '../span.ts';

import type { Comment, Entry, Metadata, Resource, Section } from './data-model.ts';

// draft W3C grammar: https://github.com/w3c/message-resources/blob/main/resource.abnf

/** thrown when source violates the message resource grammar */
export class ResourceParseError extends CompileError {
	/**
	 * creates a resource parse error
	 *
	 * @param message description of the violation
	 * @param span offending source range
	 */
	constructor(message: string, span: Span) {
		super(message, { span });
		this.name = 'ResourceParseError';
	}
}

// #region lines

interface Lines {
	lines: string[];
	/** source offset of each line */
	starts: number[];
}

const splitLines = (source: string): Lines => {
	const lines: string[] = [];
	const starts = [0];
	let last = 0;
	for (const match of source.matchAll(/\r\n|\n/g)) {
		lines.push(source.slice(last, match.index));
		last = match.index + match[0].length;
		starts.push(last);
	}
	lines.push(source.slice(last));
	return { lines, starts };
};

const columnSpan = (src: Lines, i: number, from: number, to: number): Span => ({
	end: src.starts[i] + to,
	start: src.starts[i] + from,
});

const lineSpan = (src: Lines, i: number): Span => columnSpan(src, i, 0, src.lines[i].length);

// #endregion

// #region line classification

const isBlank = (line: string): boolean => /^[ \t]*$/.test(line);

const skipWhitespace = (line: string, column: number): number => {
	let end = column;
	while (line[end] === ' ' || line[end] === '\t') {
		end++;
	}
	return end;
};

const isIndented = (line: string): boolean => /^[ \t]/.test(line);

const isFrontmatter = (line: string): boolean => /^---[ \t]*$/.test(line);

const isSectionHead = (line: string): boolean => line.startsWith('[');

const trimComment = (line: string): string =>
	line
		.slice(1)
		.replace(/^[ \t]/, '')
		.replace(/[ \t]+$/, '');

// an odd run of backslashes escapes the first trailing whitespace character, which is kept.
const trimValueEnd = (text: string): string => {
	const trimmed = text.replace(/[ \t]+$/, '');
	const backslashes = trimmed.length - trimmed.replace(/\\+$/, '').length;
	return backslashes % 2 === 1 ? text.slice(0, trimmed.length + 1) : trimmed;
};

// #endregion

// #region escapes

const HEX = /^[0-9a-fA-F]+$/;

const fromHex = (raw: string, at: number, length: number, span: Span): string => {
	const hex = raw.slice(at + 2, at + 2 + length);
	if (hex.length !== length || !HEX.test(hex)) {
		throw new ResourceParseError(`invalid \\${raw[at + 1]} escape`, span);
	}
	const code = parseInt(hex, 16);
	if (code > 0x10ffff) {
		throw new ResourceParseError(`escape \\${raw[at + 1]} is out of range`, span);
	}
	return String.fromCodePoint(code);
};

interface Escape {
	/** characters consumed after the backslash */
	length: number;
	text: string;
}

// decode an escape valid in both identifiers and values, or return `undefined` for any other.
const decodeEscape = (
	raw: string,
	at: number,
	spanOf: (from: number, to: number) => Span,
): Escape | undefined => {
	const hex = (length: number): Escape => ({
		length: length + 1,
		text: fromHex(raw, at, length, spanOf(at, at + length + 1)),
	});
	const next = raw[at + 1];
	switch (next) {
		case ' ':
		case '\t': {
			return { length: 1, text: next };
		}
		case 'n': {
			return { length: 1, text: '\n' };
		}
		case 'r': {
			return { length: 1, text: '\r' };
		}
		case 't': {
			return { length: 1, text: '\t' };
		}
		case 'u': {
			return hex(4);
		}
		case 'U': {
			return hex(6);
		}
		case 'x': {
			return hex(2);
		}
		default: {
			return undefined;
		}
	}
};

interface Decoded {
	offsets: OffsetMap;
	value: string;
}

// preserve MF2 escapes while decoding resource escapes.
// `at[i]` is raw[i]'s source offset; `end` is the source offset after the raw text.
const unescapeValue = (raw: string, at: readonly number[], end: number): Decoded => {
	let value = '';
	const runs: OffsetRun[] = [];
	const copy = (i: number): void => {
		const run = runs.at(-1);
		if (
			run === undefined ||
			run.escapeEnd !== undefined ||
			run.source + value.length - run.derived !== at[i]
		) {
			runs.push({ derived: value.length, source: at[i] });
		}
		value += raw[i];
	};
	const escapeSpan = (from: number, to: number): Span => ({
		end: at[Math.min(to, raw.length - 1)] + 1,
		start: at[from],
	});

	for (let i = 0; i < raw.length; i++) {
		if (raw[i] !== '\\') {
			copy(i);
			continue;
		}
		const next = raw[i + 1];
		switch (next) {
			case '\\':
			case '{':
			case '|':
			case '}': {
				copy(i);
				copy(i + 1);
				i++;
				break;
			}
			case '\n': {
				i++;
				break;
			}
			default: {
				const escape = decodeEscape(raw, i, escapeSpan);
				if (escape === undefined) {
					throw new ResourceParseError(`invalid escape \\${next ?? ''}`, escapeSpan(i, i + 1));
				}
				const { end: escapeEnd, start: source } = escapeSpan(i, i + escape.length);
				runs.push({ derived: value.length, escapeEnd, source });
				value += escape.text;
				i += escape.length;
			}
		}
	}
	return { offsets: { end, length: value.length, runs }, value };
};

// #endregion

// #region identifiers

const ID_CHAR =
	/^[\w\-\u00a1-\u1fff\u{200c}-\u{200d}\u2030-\u205e\u2070-\u2fef\u3001-\ud7ff\uf900-\ufdcf\ufdf0-\ufffd\u{10000}-\u{effff}]$/u;

const ID_SYMBOL = /^[!-/:-@[-`{-~\u00a1-\u00bf\u00d7\u00f7\u2010-\u2027\u2030-\u205e\u2190-\u2bff]$/;

// split an identifier into its segments. whitespace may surround the dots between them.
const parseId = (raw: string, span: Span): string[] => {
	const segments: string[] = [];
	let current = '';
	let ended = false;
	const finish = (): void => {
		if (current === '') {
			throw new ResourceParseError('empty identifier segment', span);
		}
		// canonically equivalent spellings name the same message.
		segments.push(current.normalize('NFC'));
		current = '';
		ended = false;
	};
	for (let i = 0; i < raw.length; i++) {
		if (raw[i] === '.') {
			finish();
			continue;
		}
		if (raw[i] === ' ' || raw[i] === '\t') {
			ended = current !== '';
			continue;
		}
		if (ended) {
			throw new ResourceParseError('whitespace in an identifier must be escaped with `\\`', span);
		}
		if (raw[i] === '\\') {
			const next = raw[i + 1];
			if (next === undefined) {
				throw new ResourceParseError('trailing backslash in identifier', span);
			}
			const escape = ID_SYMBOL.test(next) ? { length: 1, text: next } : decodeEscape(raw, i, () => span);
			if (escape === undefined) {
				throw new ResourceParseError(`invalid escape \\${next} in identifier`, span);
			}
			current += escape.text;
			i += escape.length;
			continue;
		}
		const char = String.fromCodePoint(raw.codePointAt(i)!);
		if (!ID_CHAR.test(char)) {
			throw new ResourceParseError(`\`${char}\` in an identifier must be escaped with \`\\\``, span);
		}
		current += char;
		i += char.length - 1;
	}
	finish();
	return segments;
};

const escapeIdChar = (char: string): string => {
	if (ID_CHAR.test(char)) {
		return char;
	}
	if (ID_SYMBOL.test(char) || char === ' ') {
		return `\\${char}`;
	}
	return `\\U${char.codePointAt(0)!.toString(16).padStart(6, '0')}`;
};

/**
 * format a resource identifier, escaping delimiters, symbols, and whitespace
 *
 * @param path identifier segments
 * @returns the dotted identifier
 */
export const formatId = (path: string[]): string =>
	path.map((segment) => Array.from(segment, escapeIdChar).join('')).join('.');

// #endregion

// #region values

interface ParsedValue extends Decoded {
	next: number;
}

// join indented continuation lines before unescaping.
const parseValue = (src: Lines, start: number, column: number): ParsedValue => {
	const segment = (i: number, from: number): { lineEnd: number; offset: number; text: string } => ({
		lineEnd: src.starts[i] + src.lines[i].length,
		offset: src.starts[i] + from,
		text: trimValueEnd(src.lines[i].slice(from)),
	});
	const segments = [segment(start, column)];
	let next = start + 1;
	for (let i = next; i < src.lines.length; i++) {
		const line = src.lines[i];
		if (isBlank(line)) {
			continue;
		}
		if (!isIndented(line)) {
			break;
		}
		// blank lines belong to the value only when it continues after them.
		for (; next < i; next++) {
			segments.push(segment(next, src.lines[next].length));
		}
		segments.push(segment(i, skipWhitespace(line, 0)));
		next = i + 1;
	}
	while (segments.length > 1 && segments[0].text === '') {
		segments.shift();
	}

	let raw = '';
	const at: number[] = [];
	for (const [index, { offset, text }] of segments.entries()) {
		if (index > 0) {
			// a join maps to the line break it replaces.
			raw += '\n';
			at.push(segments[index - 1].lineEnd);
		}
		raw += text;
		for (let k = 0; k < text.length; k++) {
			at.push(offset + k);
		}
	}
	const last = segments[segments.length - 1];
	return { next, ...unescapeValue(raw, at, last.offset + last.text.length) };
};

// #endregion

// #region metadata

interface ParsedMetadata {
	meta: Metadata;
	next: number;
}

const parseMetadata = (src: Lines, start: number): ParsedMetadata => {
	const line = src.lines[start];
	let end = 1;
	while (end < line.length && line[end] !== ' ' && line[end] !== '\t') {
		// an escape can hide whitespace.
		end += line[end] === '\\' ? 2 : 1;
	}
	const keySpan = columnSpan(src, start, 0, Math.min(end, line.length));
	const [key, ...rest] = parseId(line.slice(1, end), keySpan);
	if (rest.length > 0) {
		throw new ResourceParseError('`.` in a metadata key must be escaped with `\\`', keySpan);
	}
	if (end >= line.length) {
		return { meta: { key, span: keySpan, value: '' }, next: start + 1 };
	}
	const { next, offsets, value } = parseValue(src, start, skipWhitespace(line, end));
	const span = value === '' ? keySpan : mapSpan(offsets, { end: value.length, start: 0 });
	return { meta: { key, span, value }, next };
};

// #endregion

// #region sections and entries

const parseSectionHead = (src: Lines, i: number): string[] => {
	const match = /^(\[[ \t]*)(.*)\][ \t]*$/.exec(src.lines[i]);
	if (match === null) {
		throw new ResourceParseError('invalid section header', lineSpan(src, i));
	}
	const from = match[1].length;
	const id = trimValueEnd(match[2]);
	return parseId(id, columnSpan(src, i, from, from + id.length));
};

interface EntryHead {
	id: string[];
	idSpan: Span;
	valueColumn: number;
}

const parseEntryHead = (src: Lines, i: number): EntryHead => {
	const line = src.lines[i];
	let equals = 0;
	for (; equals < line.length; equals++) {
		const c = line[equals];
		if (c === '\\') {
			equals++;
			continue;
		}
		if (c === '=') {
			break;
		}
	}
	if (equals >= line.length) {
		throw new ResourceParseError('expected `=` in entry', lineSpan(src, i));
	}
	const id = trimValueEnd(line.slice(0, equals));
	const idSpan = columnSpan(src, i, 0, id.length);
	return { id: parseId(id, idSpan), idSpan, valueColumn: skipWhitespace(line, equals + 1) };
};

// #endregion

// #region driver

const emptySection = (): Section => ({ comment: '', entries: [], id: [], meta: [] });

const isMeaningful = (section: Section): boolean =>
	section.id.length > 0 || section.entries.length > 0 || section.comment !== '' || section.meta.length > 0;

/**
 * parse a message resource
 *
 * @param source resource source
 * @returns parsed resource with resource escapes decoded and MF2 escapes preserved
 * @throws ResourceParseError when the source violates the grammar, with a span relative to `source`
 */
export const parseResource = (source: string): Resource => {
	const src = splitLines(source);
	const { lines } = src;
	const resource: Resource = { comment: '', meta: [], sections: [] };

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
				const parsed = parseMetadata(src, i);
				resource.meta.push(parsed.meta);
				i = parsed.next;
			} else {
				throw new ResourceParseError('unexpected content before frontmatter separator', lineSpan(src, i));
			}
		}
		resource.comment = comment.join('\n');
		start = frontmatter + 1;
	}

	let section = emptySection();
	let pendingComment: string[] = [];
	// retain line numbers to locate orphaned metadata.
	let pendingMeta: { line: number; meta: Metadata }[] = [];

	const flushPending = (): void => {
		if (pendingMeta.length > 0) {
			throw new ResourceParseError(
				'metadata must attach to an entry or section',
				lineSpan(src, pendingMeta[0].line),
			);
		}
		if (pendingComment.length > 0) {
			const comment: Comment = { comment: pendingComment.join('\n'), type: 'comment' };
			section.entries.push(comment);
			pendingComment = [];
		}
	};

	for (let i = start; i < lines.length; i++) {
		const line = lines[i];
		if (isBlank(line)) {
			flushPending();
			continue;
		}
		if (line.startsWith('#')) {
			pendingComment.push(trimComment(line));
			continue;
		}
		if (line.startsWith('@')) {
			const parsed = parseMetadata(src, i);
			pendingMeta.push({ line: i, meta: parsed.meta });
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
				id: parseSectionHead(src, i),
				meta: pendingMeta.map(({ meta }) => meta),
			};
			pendingComment = [];
			pendingMeta = [];
			continue;
		}
		if (isIndented(line)) {
			throw new ResourceParseError('unexpected indentation', lineSpan(src, i));
		}
		const head = parseEntryHead(src, i);
		const parsed = parseValue(src, i, head.valueColumn);
		const entry: Entry = {
			comment: pendingComment.join('\n'),
			id: head.id,
			idSpan: head.idSpan,
			meta: pendingMeta.map(({ meta }) => meta),
			type: 'entry',
			value: parsed.value,
			valueOffsets: parsed.offsets,
		};
		section.entries.push(entry);
		pendingComment = [];
		pendingMeta = [];
		i = parsed.next - 1;
	}

	flushPending();
	if (isMeaningful(section)) {
		resource.sections.push(section);
	}
	return resource;
};

// #endregion
