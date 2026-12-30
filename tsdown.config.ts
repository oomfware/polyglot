import { defineConfig } from 'tsdown';

export default defineConfig({
	entry: {
		cli: 'src/cli.ts',
		compiler: 'src/compiler.ts',
		index: 'src/index.ts',
		runtime: 'src/runtime.ts',
		'runtime-markup': 'src/markup.ts',
	},
	exports: { exclude: ['cli'] },
	dts: {
		generator: 'tsrs',
	},
	inputOptions: {
		experimental: {
			attachDebugInfo: 'none',
		},
	},
	outputOptions: {
		comments: { annotation: true, jsdoc: false, legal: false },
	},
});
