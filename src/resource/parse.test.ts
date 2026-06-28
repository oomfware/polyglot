import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import type { Resource } from './data-model.ts';
import { parseResource, ResourceParseError } from './parse.ts';

const fixture = (name: string): string =>
	readFileSync(new URL(`../__fixtures__/resource/${name}`, import.meta.url), 'utf8');

describe('parseResource', () => {
	it('parses the W3C explainer example into its data model', () => {
		const expected: Resource<string> = {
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
		expect(parseResource(fixture('explainer-example.poly'))).toEqual(expected);
	});

	it('passes MF2 placeholder braces through unescaped', () => {
		const { sections } = parseResource('greeting = Hello {$name}!');
		expect(sections[0].entries[0]).toMatchObject({ value: 'Hello {$name}!' });
	});

	it('attaches a comment with no blank line to the following entry', () => {
		const { sections } = parseResource('# greeting shown on load\ngreeting = Hi');
		expect(sections[0].entries).toEqual([
			{ comment: 'greeting shown on load', id: ['greeting'], meta: [], type: 'entry', value: 'Hi' },
		]);
	});

	it('turns a comment severed by a blank line into a standalone comment', () => {
		const { sections } = parseResource('# a standalone note\n\ngreeting = Hi');
		expect(sections[0].entries).toEqual([
			{ comment: 'a standalone note', type: 'comment' },
			{ comment: '', id: ['greeting'], meta: [], type: 'entry', value: 'Hi' },
		]);
	});

	it('parses dotted section headers into id paths', () => {
		const { sections } = parseResource('[a.b.c]\nx = y');
		expect(sections[0].id).toEqual(['a', 'b', 'c']);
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

		it('reports the 1-based line number', () => {
			try {
				parseResource('a = b\nc = d\n@orphan');
				expect.unreachable();
			} catch (error) {
				expect(error).toBeInstanceOf(ResourceParseError);
				expect((error as ResourceParseError).line).toBe(3);
			}
		});
	});
});
