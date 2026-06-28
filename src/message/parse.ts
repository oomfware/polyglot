import type { Model } from 'messageformat';
import { MessageSyntaxError, parseMessage as parseMf2, validate } from 'messageformat';

export type { Model as Mf2 } from 'messageformat';

/** thrown for syntactically or structurally invalid MF2. */
export class MessageParseError extends Error {
	constructor(message: string, options?: { cause?: unknown }) {
		super(message, options);
		this.name = 'MessageParseError';
	}
}

// `messageformat` uses error codes as messages.
const DESCRIPTIONS: Record<MessageSyntaxError['type'], string> = {
	'bad-escape': 'invalid escape sequence',
	'bad-input-expression': '.input must declare a variable',
	'duplicate-attribute': 'markup attribute given more than once',
	'duplicate-declaration': 'variable declared more than once, or declared after its first use',
	'duplicate-option-name': 'option given more than once',
	'duplicate-variant': 'variant keys repeat an earlier variant',
	'empty-token': 'expected a token',
	'extra-content': 'unexpected content after the message',
	'key-mismatch': 'variant key count differs from the selector count',
	'missing-fallback': 'no catch-all variant with only * keys',
	'missing-selector-annotation': 'selector has no function annotation',
	'missing-syntax': 'missing required syntax',
	'parse-error': 'syntax error',
};

const describe = (error: MessageSyntaxError): string => {
	const description = DESCRIPTIONS[error.type];
	return error.start >= 0 ? `${description} at offset ${error.start}` : description;
};

export const parseMessage = (source: string): Model.Message => {
	try {
		const message = parseMf2(source);
		validate(message);
		return message;
	} catch (error) {
		if (error instanceof MessageSyntaxError) {
			throw new MessageParseError(describe(error), { cause: error });
		}
		throw error;
	}
};
