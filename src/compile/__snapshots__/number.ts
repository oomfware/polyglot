// @ts-nocheck

// ===== messages/price.ts =====

import _i0 from '../intl/number/en_1icb3w0.ts';
import type { MessageOptions } from '../runtime.ts';

const _m_price = (
	{ amount: _v_amount }: { amount: number },
	options?: MessageOptions
): string => {
	return `Total: ${_i0.value.format(_v_amount)}`;
};
export { _m_price as "price" };

// ===== intl/number/en_1icb3w0.ts =====

import { lazy } from '../cache.ts';

export default /* @__PURE__ */ lazy(() => new Intl.NumberFormat(
	"en",
	{ minimumFractionDigits: 2 }
));

// ===== _messages.ts =====

export { "price" } from './messages/price.ts';
