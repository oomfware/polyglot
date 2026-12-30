// @ts-nocheck

// ===== messages/welcome.ts =====

import type { MessageOptions } from '../runtime.ts';

const _m_welcome = (
	{ name: _v_name }: { name: string },
	options?: MessageOptions
): string => {
	return `Welcome, ${_v_name}!`;
};
export { _m_welcome as "welcome" };

// ===== _messages.ts =====

export { "welcome" } from './messages/welcome.ts';
