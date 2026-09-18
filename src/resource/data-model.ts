// draft W3C model: https://github.com/w3c/i18n-discuss/blob/gh-pages/explainers/message-resources.md

import type { OffsetMap, Span } from '../span.ts';

export interface Metadata {
	key: string;
	/** unescaped value, or empty for a bare keyword. */
	value: string;
}

export interface Comment {
	/** text joined with `\n`. */
	comment: string;
	type: 'comment';
}

export interface Entry<Message> {
	/** comment text, or empty when absent. */
	comment: string;
	/** non-empty identifier relative to the section. */
	id: string[];
	/** source range of the identifier. */
	idSpan: Span;
	meta: Metadata[];
	type: 'entry';
	value: Message;
	/** maps offsets in `value` back to the resource source. */
	valueOffsets: OffsetMap;
}

export interface Section<Message> {
	/** section comment, or empty when absent. */
	comment: string;
	/** entries and comments in source order. */
	entries: (Comment | Entry<Message>)[];
	/** identifier, or empty for the top-level section. */
	id: string[];
	meta: Metadata[];
}

export interface Resource<Message> {
	/** resource comment, or empty when absent. */
	comment: string;
	meta: Metadata[];
	sections: Section<Message>[];
}
