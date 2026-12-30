// @ts-nocheck

// ===== messages/role.ts =====

import type { MessageOptions } from '../runtime.ts';

const _m_role = (
	{ kind: _v_kind }: { kind: "admin" | "guest" | (string & {}) },
	options?: MessageOptions
): string => {
	const _s0 = String(_v_kind).normalize();
	if (_s0 === "admin") {
		return "Administrator";
	}
	if (_s0 === "guest") {
		return "Guest";
	}
	return "Member";
};
export { _m_role as "role" };

// ===== _messages.ts =====

export { "role" } from './messages/role.ts';
