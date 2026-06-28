import { describe, expect, it } from 'vitest';

import { type Mf2, MessageParseError, parseMessage } from './parse.ts';

describe('parseMessage', () => {
	it('parses a pattern message with an interpolation', () => {
		const message = parseMessage('Hello {$name}!');
		expect(message.type).toBe('message');
		expect((message as Mf2.PatternMessage).pattern).toMatchObject([
			'Hello ',
			{ arg: { name: 'name', type: 'variable' }, type: 'expression' },
			'!',
		]);
	});

	it('parses a select message with declarations and variants', () => {
		const message = parseMessage('.input {$count :integer}\n.match $count\none {{One}}\n* {{{$count}}}');
		expect(message.type).toBe('select');
		const select = message as Mf2.SelectMessage;
		expect(select.declarations).toMatchObject([{ name: 'count', type: 'input' }]);
		expect(select.selectors).toMatchObject([{ name: 'count', type: 'variable' }]);
		expect(select.variants).toHaveLength(2);
	});

	it('throws MessageParseError on a syntax error', () => {
		expect(() => parseMessage('Hello {$')).toThrow(MessageParseError);
	});

	it('throws MessageParseError when a select has no catch-all fallback', () => {
		expect(() => parseMessage('.input {$count :integer}\n.match $count\none {{One}}')).toThrow(
			MessageParseError,
		);
	});

	it('throws MessageParseError when a selector lacks a function annotation', () => {
		expect(() => parseMessage('.match $count\none {{One}}\n* {{Many}}')).toThrow(MessageParseError);
	});
});
