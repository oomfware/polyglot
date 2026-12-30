# @oomfware/polyglot

yet another localization library.

polyglot takes [MessageFormat 2.0][mf2] message resources and turns them into tree-shakeable
TypeScript modules.

[mf2]: https://messageformat.unicode.org

```sh
npm install --save-dev @oomfware/polyglot
```

## quick start

resources are `.poly` files written in the draft [message-resources][message-resources] format:

[message-resources]: https://github.com/w3c/message-resources

```
@locale en
---

greeting = Hello!

welcome = Welcome, {$name}!

unread =
  .input {$count :integer}
  .match $count
  0   {{No new messages.}}
  one {{You have {$count} new message.}}
  *   {{You have {$count} new messages.}}

[account]
role =
  .input {$kind :string}
  .match $kind
  admin {{Administrator}}
  *     {{Member}}

[account.billing]
status = Your plan renews on {$date :date}.
```

compile them:

```sh
pnpm exec polyglot --base en --in locales --out src/polyglot
```

each entry becomes one message keyed by its full dotted identifier:

```ts
import { m } from './polyglot/messages.ts';

m['greeting']();
m['account.role']({ kind: 'admin' });
// -> "Administrator"
m['account.billing.status']({ date: new Date() });
```

placeholders without a function only accept strings. annotate other values, e.g. `{$count :number}`,
so they are formatted for the locale.

the generated modules import the package for types only, so it can stay a development dependency.

## built-in functions

| function    | description                                       |
| ----------- | ------------------------------------------------- |
| `:string`   | formats any value as a string                     |
| `:number`   | formats a number                                  |
| `:integer`  | rounds to an integer, then formats it as a number |
| `:percent`  | formats a fraction as a percentage                |
| `:currency` | formats an amount as currency                     |
| `:unit`     | formats a value with a measurement unit           |
| `:offset`   | adds or subtracts an integer before formatting    |
| `:date`     | formats a date                                    |
| `:time`     | formats a time                                    |
| `:datetime` | formats a date and time                           |

options must be literals, except `currency`, `unit`, `timeZone`, and `calendar`, which can also be
variables:

```
total = {$amount :currency currency=$currency}
```

## locales

messages format in the active locale, which starts as the base locale. a message missing from a
locale falls back to its parent locale (`pt-BR` to `pt`), then to the base locale.

```ts
import { baseLocale, matchLocale, setLocale } from './polyglot/runtime.ts';

setLocale(matchLocale(navigator.languages) ?? baseLocale);

m['greeting']({ locale: 'fr' }); // override it for one call
m['welcome']({ name: 'Mary' }, { locale: 'fr' });
```

`setLocale` changes the locale for the whole process. on a server, pass a function that looks up the
locale of the current request instead:

```ts
import { AsyncLocalStorage } from 'node:async_hooks';

import { baseLocale, type Locale, setLocale } from './polyglot/runtime.ts';

const storage = new AsyncLocalStorage<Locale>();
setLocale(() => storage.getStore() ?? baseLocale);

storage.run('fr', () => render(request));
```

## markup

elements in a message become renderers the call must provide, typed by the element's name and
options. they receive their rendered children, and the message returns a list of strings and
rendered elements.

```
docs = Read {#link to=$url}the {#strong}docs{/strong}{/link}.
```

```tsx
m['docs'](
	{ url: '/docs' },
	{
		link: (children, { to }) => <a href={to}>{children}</a>,
		strong: (children) => <strong>{children}</strong>,
	},
);
```

translations may leave out elements, but can't add elements or change their options. attributes such
as `@track` are comments and aren't passed to renderers.

## CLI

```
polyglot --base <locale> --out <dir> [--in <dir>] [--functions <file>]
```

| flag                | description                                                     |
| ------------------- | --------------------------------------------------------------- |
| `-b`, `--base`      | base locale, used as the fallback branch in generated messages  |
| `-f`, `--functions` | module exporting custom functions (see below)                   |
| `-i`, `--in`        | directory searched recursively for `.poly` files (default: `.`) |
| `-o`, `--out`       | directory to write generated modules into                       |

polyglot replaces its output directory on each run to remove stale modules. it rejects non-empty
directories without a `.polyglot` marker and directories containing its inputs. compilation and
staging writes finish before existing output is moved or removed.

## custom functions

custom functions are objects exported by name from the module passed to `--functions`. implement
`format` for placeholders and `select` for selectors; both receive the operand, the options, and a
context with the message's locale.

literal options are strings; variable options retain their input values. generated message input
types are inferred from the custom function's parameter types. the operand is `undefined` when the
expression has none, and reserved `u:` options are withheld.

annotating a value again with the same function merges the options, with new ones taking priority.
annotating it with a different function is an error, since custom functions produce formatted
strings.

```ts
// src/l10n/functions.ts
import type { FunctionContext } from '@oomfware/polyglot';

export const relativetime = {
	format(
		value: number,
		options: { numeric?: 'always' | 'auto'; unit: Intl.RelativeTimeFormatUnit },
		{ locale }: FunctionContext,
	) {
		return new Intl.RelativeTimeFormat(locale, { numeric: options.numeric }).format(
			value,
			options.unit,
		);
	},
};

export const dialect = {
	format(value: string) {
		return value;
	},
	// return the matching variant key, or several from most to least preferred.
	select(value: string) {
		return [value, value.split('-')[0]];
	},
};

export const daypart = {
	select(hour: number) {
		return hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
	},
};
```

```
joined = {$name} joined {$value :relativetime unit=$unit numeric=auto}

spelling =
  .input {$lang :dialect}
  .match $lang
  en-GB {{colour}}
  en    {{color}}
  *     {{colour}}
```

if later selectors rule out all variants for a preferred key, selection tries the next key, then
`*`. when `select` returns string literals, a variant key it can never return is a type error in the
generated module. a namespaced function such as `:ns:fn` uses a string-named export:
`export { fn as 'ns:fn' }`.

## programmatic API

to drive compilation from your own build, import from `@oomfware/polyglot/compiler`:

```ts
import { compile, CompileError, formatDiagnostic } from '@oomfware/polyglot/compiler';

try {
	const { files, warnings } = compile({
		baseLocale: 'en',
		resources: [
			{ path: 'locales/en.poly', text: enSource },
			{ path: 'locales/fr.poly', text: frSource },
		],
	});

	for (const { path, content } of files) {
		// ...
	}

	for (const warning of warnings) {
		console.warn(formatDiagnostic(warning));
	}
} catch (error) {
	if (!(error instanceof CompileError)) {
		throw error;
	}
	console.error(formatDiagnostic(error));
	process.exitCode = 1;
}
```
