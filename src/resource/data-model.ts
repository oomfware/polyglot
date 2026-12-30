// draft W3C model: https://github.com/w3c/i18n-discuss/blob/gh-pages/explainers/message-resources.md

import type { OffsetMap, Span } from '../span.ts';

/** a resource metadata declaration. */
export interface Metadata {
	key: string;
	/** unescaped value, or empty for a bare keyword. */
	value: string;
}

/** a standalone comment. */
export interface Comment {
	/** comment text joined with `\n`. */
	comment: string;
	type: 'comment';
}

/** a message entry. */
export interface Entry<Message> {
	/** leading comment, or empty when absent. */
	comment: string;
	/** identifier segments, non-empty and relative to the section. */
	id: string[];
	/** source range of the identifier. */
	idSpan: Span;
	/** entry metadata. */
	meta: Metadata[];
	type: 'entry';
	/** message source with resource escapes decoded. */
	value: Message;
	/** maps offsets in `value` back to the resource source. */
	valueOffsets: OffsetMap;
}

/** a named or top-level section. */
export interface Section<Message> {
	/** section comment, or empty when absent. */
	comment: string;
	/** entries and comments in source order. */
	entries: (Comment | Entry<Message>)[];
	/** identifier segments, or empty for the top-level section. */
	id: string[];
	/** section metadata. */
	meta: Metadata[];
}

/** a parsed message resource. */
export interface Resource<Message> {
	/** resource comment, or empty when absent. */
	comment: string;
	/** resource metadata. */
	meta: Metadata[];
	/** sections in source order. */
	sections: Section<Message>[];
}
