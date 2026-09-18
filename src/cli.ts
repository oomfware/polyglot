#!/usr/bin/env node
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

import { run } from '@optique/run';

import { compile, CompileError, formatDiagnostic } from './compiler.ts';
import { parser } from './config.ts';

const polyFiles = (dir: string): string[] =>
	readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile() && entry.name.endsWith('.poly'))
		.map((entry) => join(entry.parentPath, entry.name));

// generated modules import the functions module relative to the output root.
const functionsSpecifier = ({ file, output }: { file: string; output: string }): string => {
	const path = relative(resolve(output), resolve(file)).split(sep).join('/');
	return path.startsWith('../') ? path : `./${path}`;
};

// Optique handles help and argument errors by exiting.
const config = run(parser, { help: 'option', programName: 'polyglot' });

try {
	const files = polyFiles(config.input);
	if (files.length === 0) {
		throw new Error(`no .poly files found in ${config.input}`);
	}
	// preserve existing output if compilation fails.
	const generated = compile({
		baseLocale: config.baseLocale,
		functions:
			config.functions === undefined
				? undefined
				: functionsSpecifier({ file: config.functions, output: config.output }),
		resources: files.map((file) => ({ path: file, text: readFileSync(file, 'utf8') })),
	});
	// this directory is owned output; clear stale modules from previous runs.
	rmSync(config.output, { force: true, recursive: true });
	for (const file of generated.files) {
		const target = join(config.output, file.path);
		mkdirSync(dirname(target), { recursive: true });
		writeFileSync(target, file.content);
	}
	for (const warning of generated.warnings) {
		process.stderr.write(`${formatDiagnostic(warning, { stream: process.stderr })}\n\n`);
	}
	process.stdout.write(
		`polyglot: generated ${generated.files.length} files from ${files.length} resources into ${config.output}\n`,
	);
} catch (error) {
	if (error instanceof CompileError) {
		process.stderr.write(`${formatDiagnostic(error, { stream: process.stderr })}\n`);
	} else {
		process.stderr.write(`polyglot: ${error instanceof Error ? error.message : String(error)}\n`);
	}
	process.exitCode = 1;
}
