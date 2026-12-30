// @ts-nocheck

// ===== messages/account/role.ts =====

import { getLocale, type MessageOptions } from '../../runtime.ts';

const _m_account_role = (
	{ kind: _v_kind }: { kind: "admin" | (string & {}) },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			const _s0 = String(_v_kind).normalize();
			if (_s0 === "admin") {
				return "Administrateur";
			}
			if (_s0 === "invité") {
				return "Invité";
			}
			return "Membre";
		}
	}
	const _s0 = String(_v_kind).normalize();
	if (_s0 === "admin") {
		return "Administrator";
	}
	return "Member";
};
export { _m_account_role as "account.role" };

// ===== messages/greeting.ts =====

import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_greeting = (options?: MessageOptions): string => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			return "Bonjour !";
		}
	}
	return "Hello!";
};
export { _m_greeting as "greeting" };

// ===== messages/price.ts =====

import _i0 from '../intl/number/fr_vedfxa.ts';
import _i1 from '../intl/number/en_1icb3w0.ts';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_price = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			return `Total : ${_i0.value.format(_v_amount)}`;
		}
	}
	return `Total: ${_i1.value.format(_v_amount)}`;
};
export { _m_price as "price" };

// ===== messages/unread.ts =====

import _i0 from '../intl/plural/fr_uwkorv.ts';
import _i1 from '../intl/number/fr_uwkorv.ts';
import _i2 from '../intl/plural/en_1aobjfs.ts';
import _i3 from '../intl/number/en_1aobjfs.ts';
import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_unread = (
	{ count: _v_count }: { count: number },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			const _p0 = _i0.value.select(Math.round(_v_count));
			if (_p0 === "one") {
				return `Vous avez ${_i1.value.format(Math.round(_v_count))} nouveau message.`;
			}
			return `Vous avez ${_i1.value.format(Math.round(_v_count))} nouveaux messages.`;
		}
	}
	const _s0 = Math.round(_v_count);
	const _p0 = _i2.value.select(_s0);
	if (_s0 === 0) {
		return "No new messages.";
	}
	if (_p0 === "one") {
		return `You have ${_i3.value.format(Math.round(_v_count))} new message.`;
	}
	return `You have ${_i3.value.format(Math.round(_v_count))} new messages.`;
};
export { _m_unread as "unread" };

// ===== messages/welcome.ts =====

import { getLocale, type MessageOptions } from '../runtime.ts';

const _m_welcome = (
	{ name: _v_name }: { name: string },
	options?: MessageOptions
): string => {
	switch (options?.locale ?? getLocale()) {
		case "fr": {
			return `Bienvenue, ${_v_name} !`;
		}
	}
	return `Welcome, ${_v_name}!`;
};
export { _m_welcome as "welcome" };

// ===== intl/number/fr_vedfxa.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat(
	"fr",
	{ minimumFractionDigits: 2 }
));

// ===== intl/number/en_1icb3w0.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat(
	"en",
	{ minimumFractionDigits: 2 }
));

// ===== intl/plural/fr_uwkorv.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.PluralRules(
	"fr",
	{} as Intl.PluralRulesOptions
));

// ===== intl/number/fr_uwkorv.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat("fr", {}));

// ===== intl/plural/en_1aobjfs.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.PluralRules(
	"en",
	{} as Intl.PluralRulesOptions
));

// ===== intl/number/en_1aobjfs.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat("en", {}));

// ===== _messages.ts =====

export { "account.role" } from './messages/account/role.ts';
export { "greeting" } from './messages/greeting.ts';
export { "price" } from './messages/price.ts';
export { "unread" } from './messages/unread.ts';
export { "welcome" } from './messages/welcome.ts';
