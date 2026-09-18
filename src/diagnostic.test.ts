import { PassThrough } from 'node:stream';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type Diagnostic, formatDiagnostic } from './diagnostic.ts';
import { mapSpan, type Span } from './span.ts';

const at = (text: string, span: Span): Diagnostic => ({
	file: { path: 'x.poly', text },
	message: 'oops',
	notes: [],
	severity: 'error',
	span,
});

describe('formatDiagnostic', () => {
	it('renders only the headline and notes without a file', () => {
		expect(formatDiagnostic({ message: 'oops', notes: ['a note'], severity: 'error' }))
			.toMatchInlineSnapshot(`
			"error: oops
			 = note: a note"
		`);
	});

	it('widens the gutter to the line number', () => {
		const text = `${'\n'.repeat(11)}bad line`;
		expect(formatDiagnostic(at(text, { end: text.length, start: text.length - 4 }))).toMatchInlineSnapshot(`
			"error: oops
			  --> x.poly:12:5
			   |
			12 | bad line
			   |     ^^^^"
		`);
	});

	it('underlines only the first line of a multi-line span', () => {
		expect(formatDiagnostic(at('ab\ncd', { end: 5, start: 1 }))).toMatchInlineSnapshot(`
			"error: oops
			 --> x.poly:1:2
			  |
			1 | ab
			  |  ^"
		`);
	});

	it('marks an empty span at the end of a CRLF line with one caret', () => {
		expect(formatDiagnostic(at('ab\r\ncd', { end: 2, start: 2 }))).toMatchInlineSnapshot(`
			"error: oops
			 --> x.poly:1:3
			  |
			1 | ab
			  |   ^"
		`);
	});

	it('aligns carets under tab-indented text', () => {
		expect(formatDiagnostic(at('\tkey = x', { end: 4, start: 1 }))).toMatchInlineSnapshot(`
			"error: oops
			 --> x.poly:1:2
			  |
			1 |     key = x
			  |     ^^^"
		`);
	});

	describe('styling', () => {
		const diagnostic: Diagnostic = { code: 'c', message: 'm', notes: [], severity: 'warning' };
		const stream = (colors: boolean) =>
			Object.assign(new PassThrough(), { getColorDepth: () => (colors ? 8 : 1), isTTY: true });

		beforeEach(() => {
			vi.stubEnv('FORCE_COLOR', undefined);
		});

		afterEach(() => {
			vi.unstubAllEnvs();
		});

		it('leaves the output plain without a stream', () => {
			expect(formatDiagnostic(diagnostic)).toBe('warning[c]: m');
		});

		it('styles the output for a stream that supports colour', () => {
			const rendered = formatDiagnostic(diagnostic, { stream: stream(true) });
			// spell out escapes so the snapshot stays readable.
			expect(rendered.replaceAll('\x1b', '\\e')).toMatchInlineSnapshot(
				`"\\e[1m\\e[33mwarning[c]\\e[39m\\e[22m\\e[1m: m\\e[22m"`,
			);
		});

		it('leaves the output plain for a stream that does not', () => {
			expect(formatDiagnostic(diagnostic, { stream: stream(false) })).toBe('warning[c]: m');
		});
	});
});

describe('mapSpan', () => {
	// `\x41` decoded to `A`, followed by `b`.
	const map = {
		end: 5,
		length: 2,
		runs: [
			{ derived: 0, escapeEnd: 4, source: 0 },
			{ derived: 1, source: 4 },
		],
	};

	it('widens a span to the source of its code units', () => {
		expect(mapSpan(map, { end: 1, start: 0 })).toEqual({ end: 4, start: 0 });
		expect(mapSpan(map, { end: 2, start: 0 })).toEqual({ end: 5, start: 0 });
	});

	it('clamps spans past the end of the derived text', () => {
		expect(mapSpan(map, { end: 4, start: 2 })).toEqual({ end: 5, start: 5 });
	});
});
