// draft W3C model: https://github.com/w3c/message-resources/blob/main/resource.d.ts

import type { OffsetMap, Span } from '../span.ts';

/** a resource metadata declaration */
export interface Metadata {
	/** metadata key, without its leading `@` */
	key: string;
	/** source range of the value, or of the `@key` when the value is empty */
	span: Span;
	/** unescaped value, or empty for a bare keyword */
	value: string;
}

/** a standalone comment */
export interface Comment {
	type: 'comment';
	/** comment text joined with `\n` */
	comment: string;
}

/** a message entry */
export interface Entry {
	type: 'entry';
	/** leading comment, or empty when absent */
	comment: string;
	/** identifier segments, non-empty and relative to the section */
	id: string[];
	/** source range of the identifier */
	idSpan: Span;
	/** entry metadata */
	meta: Metadata[];
	/** message source with resource escapes decoded */
	value: string;
	/** maps offsets in `value` back to the resource source */
	valueOffsets: OffsetMap;
}

/** a named or top-level section */
export interface Section {
	/** section comment, or empty when absent */
	comment: string;
	/** entries and comments in source order */
	entries: (Comment | Entry)[];
	/** identifier segments, or empty for the top-level section */
	id: string[];
	/** section metadata */
	meta: Metadata[];
}

/** a parsed message resource */
export interface Resource {
	/** resource comment, or empty when absent */
	comment: string;
	/** resource metadata */
	meta: Metadata[];
	/** sections in source order */
	sections: Section[];
}
