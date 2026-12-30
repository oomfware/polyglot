import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { mapSpan } from '../span.ts';

import { formatId, parseResource, ResourceParseError } from './parse.ts';

const fixture = (name: string): string =>
	readFileSync(new URL(`../__fixtures__/resource/${name}`, import.meta.url), 'utf8');

describe('parseResource', () => {
	it('parses the W3C explainer example into its data model', () => {
		// source positions are covered separately.
		const expected = {
			comment: 'The resource-level locale is the only required property.',
			meta: [{ key: 'locale', value: 'en-US' }],
			sections: [
				{
					comment: '',
					entries: [
						{
							comment: '',
							id: ['one'],
							meta: [],
							type: 'entry',
							value: 'A plain, simple message.',
						},
						{
							comment: '',
							id: ['two'],
							meta: [{ key: 'param', value: '$placeholder - A comment on the placeholder value.' }],
							type: 'entry',
							value: 'Another message with a {$placeholder}.',
						},
						{
							comment: '',
							id: ['three'],
							meta: [{ key: 'param', value: '$foobar - An input parameter\nwith a multiline description' }],
							type: 'entry',
							value:
								'Some {$foobar} message\nwith a multiline value\n  and a third line that starts with two spaces.',
						},
					],
					id: [],
					meta: [],
				},
				{
					comment: '',
					entries: [
						{
							comment: '',
							id: ['four'],
							meta: [],
							type: 'entry',
							value:
								'.input {$count :integer}\n.match $count\n0   {{You have no messages.}}\none {{You have {$count} message.}}\n*   {{You have {$count} messages.}}',
						},
					],
					id: ['section'],
					meta: [],
				},
				{
					comment: '',
					entries: [
						{
							comment: 'This message (section.more.five) should not be modified from the original.',
							id: ['five'],
							meta: [],
							type: 'entry',
							value: 'Foo',
						},
					],
					id: ['section', 'more'],
					meta: [{ key: 'do-not-translate', value: '' }],
				},
			],
		};
		expect(parseResource(fixture('explainer-example.poly'))).toMatchObject(expected);
	});

	it('passes MF2 placeholder braces through unescaped', () => {
		const { sections } = parseResource('greeting = Hello {$name}!');
		expect(sections[0].entries[0]).toMatchObject({ value: 'Hello {$name}!' });
	});

	it('attaches a comment with no blank line to the following entry', () => {
		const { sections } = parseResource('# greeting shown on load\ngreeting = Hi');
		expect(sections[0].entries).toMatchObject([
			{ comment: 'greeting shown on load', id: ['greeting'], meta: [], type: 'entry', value: 'Hi' },
		]);
	});

	it('turns a comment severed by a blank line into a standalone comment', () => {
		const { sections } = parseResource('# a standalone note\n\ngreeting = Hi');
		expect(sections[0].entries).toMatchObject([
			{ comment: 'a standalone note', type: 'comment' },
			{ comment: '', id: ['greeting'], meta: [], type: 'entry', value: 'Hi' },
		]);
	});

	it('parses dotted section headers into id paths', () => {
		const { sections } = parseResource('[a.b.c]\nx = y');
		expect(sections[0].id).toEqual(['a', 'b', 'c']);
	});

	it('keeps blank lines inside a value but not around it', () => {
		const { sections } = parseResource('m =\n\n  a\n\n  \n  b\n\nn = c');
		expect(sections[0].entries).toMatchObject([
			{ id: ['m'], value: 'a\n\n\nb' },
			{ id: ['n'], value: 'c' },
		]);
	});

	it('trims unescaped trailing whitespace from each line', () => {
		const { sections } = parseResource('a = x  \n  y\t\nb = x\\  \nc = x\\\\  ');
		expect(sections[0].entries).toMatchObject([{ value: 'x\ny' }, { value: 'x ' }, { value: 'x\\\\' }]);
	});

	it('allows whitespace around the dots of an identifier', () => {
		const { sections } = parseResource('[ a . b ]\nc . d = x');
		expect(sections[0]).toMatchObject({ entries: [{ id: ['c', 'd'] }], id: ['a', 'b'] });
	});

	it('keeps an escaped space at the end of an identifier', () => {
		const { sections } = parseResource('[ a\\  ]\nb\\  = x');
		expect(sections[0]).toMatchObject({ entries: [{ id: ['b '] }], id: ['a '] });
	});

	it('formats control characters of an identifier on one line', () => {
		expect(formatId(['a\nb'])).toBe(String.raw`a\U00000ab`);
		expect(parseResource(`${formatId(['a\nb'])} = x`).sections[0].entries[0]).toMatchObject({ id: ['a\nb'] });
	});

	it('decodes escapes in an identifier', () => {
		const { sections } = parseResource(String.raw`a\.b\ c\x41\/ = x`);
		expect(sections[0].entries[0]).toMatchObject({ id: ['a.b cA/'] });
		expect(formatId(['a.b cA/', 'd'])).toBe(String.raw`a\.b\ cA\/.d`);
	});

	it('decodes escapes in a metadata key', () => {
		const { meta } = parseResource('@lo\\x63ale en\n@a\\ b\n@note x\n  y\n---');
		expect(meta).toMatchObject([
			{ key: 'locale', value: 'en' },
			{ key: 'a b', value: '' },
			{ key: 'note', value: 'x\ny' },
		]);
	});

	describe('escapes', () => {
		it('processes \\n, \\t, \\xHH and \\uHHHH', () => {
			const { sections } = parseResource(String.raw`m = a\nb\tc\x41B`);
			expect(sections[0].entries[0]).toMatchObject({ value: 'a\nb\tcAB' });
		});

		it('preserves MF2 escapes \\{ and \\\\ verbatim', () => {
			const { sections } = parseResource(String.raw`m = \{ \\ \}`);
			expect(sections[0].entries[0]).toMatchObject({ value: String.raw`\{ \\ \}` });
		});

		it('collapses a backslash before a line break', () => {
			const { sections } = parseResource('m = foo\\\n  bar');
			expect(sections[0].entries[0]).toMatchObject({ value: 'foobar' });
		});
	});

	describe('errors', () => {
		it('rejects metadata that attaches to nothing', () => {
			expect(() => parseResource('@orphan value\n')).toThrow(ResourceParseError);
		});

		it('rejects an entry line with no `=`', () => {
			expect(() => parseResource('not an entry')).toThrow(/expected `=`/);
		});

		it('rejects an invalid escape', () => {
			expect(() => parseResource(String.raw`m = \q`)).toThrow(/invalid escape/);
		});

		it.each([
			['a symbol', 'a/b = x', '`/` in an identifier must be escaped'],
			['whitespace', 'a b = x', 'whitespace in an identifier must be escaped'],
			['an unknown escape', 'a\\q = x', 'invalid escape \\q in identifier'],
			['an empty segment', 'a..b = x', 'empty identifier segment'],
		])('rejects %s in an identifier', (_name, source, message) => {
			expect(() => parseResource(source)).toThrow(message);
		});

		it.each([
			['a missing', '@ en\n---', 'empty identifier segment'],
			['an unescaped symbol in a', '@lo/cale en\n---', '`/` in an identifier must be escaped'],
			['a dotted', '@a.b en\n---', '`.` in a metadata key must be escaped'],
		])('rejects %s metadata key', (_name, source, message) => {
			expect(() => parseResource(source)).toThrow(message);
		});

		it('rejects an indented line after a bare metadata key', () => {
			expect(() => parseResource('@flag\n  text\na = b')).toThrow('unexpected indentation');
		});

		it('rejects an indented item', () => {
			expect(() => parseResource('# note\n  a = b')).toThrow('unexpected indentation');
		});

		it('spans the orphaned metadata line', () => {
			const source = 'a = b\n@orphan\n\nc = d';
			expect(() => parseResource(source)).toThrow(expect.objectContaining({ span: { end: 13, start: 6 } }));
		});

		it('spans an invalid escape', () => {
			const source = 'm = ok\n  bad \\q';
			expect(() => parseResource(source)).toThrow(expect.objectContaining({ span: { end: 15, start: 13 } }));
		});
	});

	describe('source positions', () => {
		const entry = (source: string) => {
			const found = parseResource(source).sections[0].entries[0];
			if (found.type !== 'entry') {
				throw new Error('expected an entry');
			}
			return found;
		};
		// the source text each value code unit came from.
		const origins = (source: string): string[] => {
			const { value, valueOffsets } = entry(source);
			return Array.from(value, (_, i) => {
				const { end, start } = mapSpan(valueOffsets, { end: i + 1, start: i });
				return source.slice(start, end);
			});
		};

		it('spans the identifier without surrounding whitespace', () => {
			const source = 'a.b  = x';
			const { idSpan } = entry(source);
			expect(source.slice(idSpan.start, idSpan.end)).toBe('a.b');
		});

		it('maps decoded escapes to the escape sequence', () => {
			expect(origins(String.raw`m = a\x41\{`)).toEqual(['a', String.raw`\x41`, '\\', '{']);
		});

		it('maps continuation lines past their indentation, and joins to the line break', () => {
			const source = 'm =\n  ab\r\n    c';
			const { valueOffsets } = entry(source);
			expect(origins(source)).toEqual(['a', 'b', '\r', 'c']);
			expect(valueOffsets.end).toBe(source.length);
		});
	});
});
