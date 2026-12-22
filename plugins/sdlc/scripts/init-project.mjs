#!/usr/bin/env node
// Copy the project templates of sdlc-kit into a project: the mechanical part of /sdlc:setup configure.
// Usage: node init-project.mjs [--dry-run] <project-root>     (run it from the submodule: <kit>/plugins/sdlc/scripts/)
// It never overwrites: an existing file is reported as "kept" and merged by hand. .gitignore only gains missing lines.
// The submodule path and the default branch are filled in; every other <...> is a decision left to the owner.
// Exit code 1 on error, 2 on bad usage. No dependencies; Node >= 18.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KIT = fileURLToPath(new URL('../../../', import.meta.url));

/** Template → destination. */
export const FILES = [
  ['sdlc.config.json', 'sdlc.config.json'],
  ['AGENTS.md', 'AGENTS.md'],
  ['CLAUDE.md', 'CLAUDE.md'],
  ['settings.json', '.claude/settings.json'],
  ['pull_request_template.md', '.github/pull_request_template.md'],
  ['workflows/sdlc-artifacts.yml', '.github/workflows/sdlc-artifacts.yml'],
  ['test-strategy.md', 'docs/conventions/test-strategy.md'],
];
export const IGNORES = ['/.sdlc/', '.env', '.env.*', '!.env.example'];

function defaultBranch(root) {
  for (const args of [['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], ['symbolic-ref', '--short', 'HEAD']]) {
    try {
      const ref = execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      const name = ref.replace(/^origin\//, '');
      // Without a remote HEAD the current branch is only a guess worth making when it looks like a default branch.
      if (args[2].includes('remotes') || /^(?:main|master|trunk|develop)$/.test(name)) return name;
    } catch {
      // try the next source
    }
  }
  return 'main';
}

export function initProject(root, { kit = KIT, dryRun = false } = {}) {
  const templates = join(kit, 'templates');
  if (!existsSync(templates)) throw new Error('templates/ not found: run this script from the sdlc-kit submodule, not from the installed plugin');
  const kitPath = relative(realpathSync(root), realpathSync(kit)).split(sep).join('/');
  if (!kitPath || kitPath.startsWith('..')) throw new Error('sdlc-kit is not inside the project: add it as a submodule first (git submodule add <url> tools/sdlc-kit)');
  const branch = defaultBranch(root);
  const fill = (text) =>
    text
      .replaceAll('<tools/sdlc-kit>', kitPath)
      .replaceAll('tools/sdlc-kit', kitPath)
      .replaceAll('<default-branch>', branch)
      .replace(/^( {4}branches: )\[main\]$/m, `$1[${JSON.stringify(branch)}]`);
  const out = [];
  for (const [from, to] of FILES) {
    const dest = join(root, to);
    if (existsSync(dest)) {
      out.push({ path: to, action: 'kept' });
      continue;
    }
    if (!dryRun) {
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, fill(readFileSync(join(templates, from), 'utf8')));
    }
    out.push({ path: to, action: 'created' });
  }
  const ignorePath = join(root, '.gitignore');
  const current = existsSync(ignorePath) ? readFileSync(ignorePath, 'utf8') : '';
  const lines = new Set(current.split(/\r?\n/).map((l) => l.trim()));
  const missing = IGNORES.filter((l) => !lines.has(l));
  if (missing.length && !dryRun) writeFileSync(ignorePath, `${current}${current && !current.endsWith('\n') ? '\n' : ''}${missing.join('\n')}\n`);
  out.push({ path: '.gitignore', action: missing.length ? `added ${missing.join(' ')}` : 'kept' });
  return { kitPath, branch, files: out };
}

function main(argv) {
  const dryRun = argv.includes('--dry-run');
  const pos = argv.filter((a) => a !== '--dry-run');
  if (pos.length !== 1 || pos[0].startsWith('-')) {
    console.error('usage: init-project.mjs [--dry-run] <project-root>');
    return 2;
  }
  try {
    const { kitPath, branch, files } = initProject(pos[0], { dryRun });
    console.log(`INFO  sdlc-kit at ${kitPath}, default branch ${branch}${dryRun ? ' (dry run: nothing written)' : ''}`);
    for (const f of files) console.log(`${f.action === 'kept' ? 'KEPT ' : 'WRITE'} ${f.path}${f.action.startsWith('added') ? ` (${f.action})` : ''}`);
    if (files.some((f) => f.action === 'kept')) console.log('INFO  kept files were not changed: compare them with the templates and merge by hand');
    return 0;
  } catch (err) {
    console.error(`ERROR ${err.message}`);
    return 1;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = main(process.argv.slice(2));
