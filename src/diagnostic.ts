import { styleText } from 'node:util';

import type { Span } from './span.ts';

/** source text paired with the path shown in diagnostics */
export interface SourceFile {
	/** path shown in diagnostics */
	path: string;
	/** file contents */
	text: string;
}

/** a problem found during compilation */
export interface Diagnostic {
	/** whether the problem prevents compilation */
	severity: 'error' | 'warning';
	/** stable identifier for the kind of problem */
	code?: string;
	/** the file `span` points into */
	file?: SourceFile;
	/** short text shown beside the underlined span */
	label?: string;
	/** one-line summary */
	message: string;
	/** context lines appended to the diagnostic */
	notes: string[];
	/** the offending range within `file` */
	span?: Span;
}

/** a compilation failure. `span` refers to `file.text`, or to the parser input when `file` is absent */
export class CompileError extends Error implements Diagnostic {
	readonly severity = 'error';
	/** the file `span` points into */
	file: SourceFile | undefined;
	/** short text shown beside the underlined span */
	label: string | undefined;
	/** context lines appended to the diagnostic */
	readonly notes: string[];
	/** the offending range within `file` */
	span: Span | undefined;

	/**
	 * creates a compilation error
	 *
	 * @param message one-line summary
	 * @param options error cause and diagnostic location details
	 */
	constructor(
		message: string,
		options?: { cause?: unknown; file?: SourceFile; label?: string; notes?: string[]; span?: Span },
	) {
		super(message, { cause: options?.cause });
		this.file = options?.file;
		this.label = options?.label;
		this.name = 'CompileError';
		this.notes = [...(options?.notes ?? [])];
		this.span = options?.span;
	}
}

type Style = Parameters<typeof styleText>[0];

const TAB = '    ';

// expand tabs equally in the source line and underline.
const displayWidth = (text: string): number => Array.from(text.replaceAll('\t', TAB)).length;

interface Position {
	column: number;
	line: number;
	lineEnd: number;
	lineStart: number;
}

const positionOf = (text: string, offset: number): Position => {
	const lineStart = text.lastIndexOf('\n', offset - 1) + 1;
	let lineEnd = text.indexOf('\n', offset);
	if (lineEnd === -1) {
		lineEnd = text.length;
	}
	if (text[lineEnd - 1] === '\r') {
		lineEnd--;
	}
	let line = 1;
	for (let i = text.indexOf('\n'); i !== -1 && i < lineStart; i = text.indexOf('\n', i + 1)) {
		line++;
	}
	const column = Array.from(text.slice(lineStart, offset)).length + 1;
	return { column, line, lineEnd, lineStart };
};

/**
 * format a span's start location
 *
 * @param file file `span` points into
 * @param span range to describe
 * @returns `path:line:column`
 */
export const locationOf = (file: SourceFile, span: Span): string => {
	const { column, line } = positionOf(file.text, Math.min(span.start, file.text.length));
	return `${file.path}:${line}:${column}`;
};

/**
 * render a diagnostic with its source location, underline, and notes when available
 *
 * @param diagnostic diagnostic to render
 * @param options color support is detected from `stream`, honoring `NO_COLOR` and `FORCE_COLOR`; output is
 *   plain when omitted
 * @returns rendered text, without a trailing newline
 */
export const formatDiagnostic = (
	diagnostic: Diagnostic,
	options?: { stream?: NodeJS.WritableStream },
): string => {
	const stream = options?.stream;
	const paint = (style: Style, text: string): string =>
		stream === undefined ? text : styleText(style, text, { stream });
	const accent: Style = ['bold', diagnostic.severity === 'error' ? 'red' : 'yellow'];
	const frame: Style = ['bold', 'blue'];
	const { file, span } = diagnostic;

	const head =
		diagnostic.code === undefined ? diagnostic.severity : `${diagnostic.severity}[${diagnostic.code}]`;
	const lines = [`${paint(accent, head)}${paint('bold', `: ${diagnostic.message}`)}`];

	let gutter = '';
	if (file !== undefined && span !== undefined) {
		const start = Math.min(span.start, file.text.length);
		const position = positionOf(file.text, start);
		gutter = ' '.repeat(String(position.line).length);
		const source = file.text.slice(position.lineStart, position.lineEnd);
		const before = file.text.slice(position.lineStart, start);
		// only the first line of a multi-line span is underlined.
		const underlined = file.text.slice(start, Math.min(span.end, position.lineEnd));
		const carets = '^'.repeat(Math.max(displayWidth(underlined), 1));
		const label = diagnostic.label === undefined ? '' : ` ${diagnostic.label}`;
		lines.push(
			`${gutter}${paint(frame, '-->')} ${file.path}:${position.line}:${position.column}`,
			`${gutter} ${paint(frame, '|')}`,
			`${paint(frame, `${position.line} |`)} ${source.replaceAll('\t', TAB)}`,
			`${gutter} ${paint(frame, '|')} ${' '.repeat(displayWidth(before))}${paint(accent, carets + label)}`,
		);
		if (diagnostic.notes.length > 0) {
			lines.push(`${gutter} ${paint(frame, '|')}`);
		}
	} else if (file !== undefined) {
		gutter = ' ';
		lines.push(`${gutter}${paint(frame, '-->')} ${file.path}`);
	}

	for (const note of diagnostic.notes) {
		lines.push(`${gutter} ${paint(frame, '=')} ${paint('bold', 'note')}: ${note}`);
	}
	return lines.join('\n');
};
