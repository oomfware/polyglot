import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		projects: [
			{
				test: {
					exclude: [...configDefaults.exclude, 'src/**/*.e2e.test.ts'],
					include: ['src/**/*.test.ts'],
					name: 'unit',
				},
			},
			{
				test: {
					// e2e tests share scratch directories.
					fileParallelism: false,
					include: ['src/**/*.e2e.test.ts'],
					name: 'e2e',
					// allow compile, write, and import round trips.
					testTimeout: 30_000,
				},
			},
		],
	},
});
