#!/usr/bin/env node
// Verify that a project is set up for sdlc-kit: the check behind /sdlc:setup verify. Read-only.
// Usage: node check-setup.mjs [--remote] <project-root>
//   Local: sdlc.config.json is valid; AGENTS.md, CLAUDE.md, the Claude settings (the sdlc-kit marketplace and the
//   enabled plugin) and the PR template exist and agree with the config; a leftover sdlc-kit submodule warns; private files are ignored
//   and untracked.
//   --remote also reads GitHub with `gh`: the default branch, the merge method, your permission
//   and, with the github tracker, issues and status labels.
// Exit codes: 0 checked (problems are printed as warnings), 2 bad usage, 3 GitHub could not be read (not checked).
// No dependencies; Node >= 18 and git.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CONFIG_FILE, loadConfig } from './config.mjs';

export class Blocked extends Error {}
const STATUS_LABELS = ['ready', 'blocked', 'in-progress', 'in-review', 'done', 'cancelled', 'todo'].map((s) => `status:${s}`);
const uncomment = (text) => text.replace(/<!--[\s\S]*?-->/g, '');

export function checkLocal(root) {
  const errors = [];
  const warnings = [];
  const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null);
  const git = (...a) => {
    try {
      return execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      return null;
    }
  };
  if (git('rev-parse', '--git-dir') === null) return { errors: ['the project is not a git repository'], warnings, config: null };

  const { found, config, errors: bad } = loadConfig(root);
  if (!found) return { errors: [`${CONFIG_FILE} is missing: run /sdlc:setup configure`], warnings, config: null };
  errors.push(...bad.map((e) => `${CONFIG_FILE}: ${e}`));
  if (bad.length) return { errors, warnings, config: null };

  // The kit is a plugin, not part of the project. A submodule left from an older setup still works but drifts.
  const gitmodules = read('.gitmodules') ?? '';
  const vendored = [...gitmodules.matchAll(/^\s*path\s*=\s*(\S+)/gm)].map((m) => m[1]).filter((p) => /sdlc-kit/.test(p) || p === config.kitPath);
  for (const p of vendored) warnings.push(`${p} is a git submodule: sdlc-kit is installed as a plugin now; remove it (git rm ${p}) and point .claude/settings.json at the GitHub marketplace`);

  const agents = read('AGENTS.md');
  if (agents === null) errors.push('AGENTS.md is missing');
  else {
    if (!agents.includes('<!-- sdlc:begin -->') || !agents.includes('<!-- sdlc:end -->')) warnings.push('AGENTS.md has no sdlc:begin/sdlc:end region (templates/AGENTS.md): upgrades cannot tell the managed part apart');
    const left = [...uncomment(agents).matchAll(/<[A-Za-z][^<>\n]*>/g)].map((m) => m[0]);
    if (left.length) errors.push(`AGENTS.md still has placeholders: ${left.slice(0, 4).join(', ')}${left.length > 4 ? `, … (${left.length})` : ''}`);
    for (const row of ['Code folders', 'Lane B paths', 'Features root', 'Tracker', 'Merge method']) {
      if (new RegExp(`^\\|\\s*${row}`, 'mi').test(agents)) warnings.push(`AGENTS.md still sets "${row}": ${CONFIG_FILE} is what scripts and CI read; remove the row`);
    }
  }
  if (!/^@AGENTS\.md\s*$/m.test(read('CLAUDE.md') ?? '')) errors.push('CLAUDE.md does not import @AGENTS.md');

  let settings = null;
  try {
    settings = JSON.parse(read('.claude/settings.json') ?? 'null');
  } catch {
    errors.push('.claude/settings.json is not valid JSON');
  }
  if (!settings) errors.push('.claude/settings.json is missing or empty');
  else {
    const source = settings.extraKnownMarketplaces?.['sdlc-kit']?.source;
    if (!source?.source) errors.push('.claude/settings.json: extraKnownMarketplaces.sdlc-kit is missing (templates/settings.json)');
    else if (source.source === 'directory') warnings.push(`.claude/settings.json: the sdlc-kit marketplace is the local folder ${source.path}; a fresh clone does not have it, use the GitHub source (templates/settings.json)`);
    if (settings.enabledPlugins?.['sdlc@sdlc-kit'] !== true) errors.push('.claude/settings.json does not enable sdlc@sdlc-kit');
  }
  if (read('.github/pull_request_template.md') === null) errors.push('.github/pull_request_template.md is missing');

  // The report never blocks a PR, so its absence does not block setup either.
  if (read('.github/workflows/sdlc-artifacts.yml') === null) warnings.push('.github/workflows/sdlc-artifacts.yml is missing: pull requests get no report on the workflow documents');

  for (const p of ['.sdlc/HANDOFF.md', '.env']) {
    if (git('ls-files', '--', p)) errors.push(`${p} is tracked by git: remove it from the index (its content stays in history; rotate any secret)`);
    else if (git('check-ignore', '-q', '--no-index', '--', p) === null) errors.push(`${p} is not ignored by .gitignore`);
  }
  return { errors, warnings, config };
}

const ghJson = (...args) => {
  try {
    return JSON.parse(execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));
  } catch (err) {
    throw new Blocked(`gh ${args.slice(0, 3).join(' ')}: ${(err.stderr || err.message).toString().trim().split('\n')[0]}`);
  }
};

/** Compare the repository on GitHub with the config. `gh` is injected in tests. */
export function checkRemote(config, gh = ghJson) {
  const errors = [];
  const warnings = [];
  const fields = 'nameWithOwner,defaultBranchRef,viewerPermission,hasIssuesEnabled,mergeCommitAllowed,squashMergeAllowed,rebaseMergeAllowed';
  const repo = gh('repo', 'view', ...(config.tracker.repo ? [config.tracker.repo] : []), '--json', fields);
  const name = repo.nameWithOwner;
  if (repo.defaultBranchRef?.name !== config.defaultBranch) errors.push(`${name}: default branch is ${repo.defaultBranchRef?.name}, the config says ${config.defaultBranch}`);
  if (!{ merge: repo.mergeCommitAllowed, squash: repo.squashMergeAllowed, rebase: repo.rebaseMergeAllowed }[config.mergeMethod]) errors.push(`${name} does not allow the merge method "${config.mergeMethod}"`);
  if (!['WRITE', 'MAINTAIN', 'ADMIN'].includes(repo.viewerPermission)) errors.push(`you have ${repo.viewerPermission} permission on ${name}; pushing branches needs WRITE`);

  if (config.tracker.type === 'github') {
    if (!repo.hasIssuesEnabled) errors.push(`${name}: issues are disabled but the tracker is github`);
    else {
      const labels = new Set(gh('label', 'list', '--repo', name, '--limit', '500', '--json', 'name').map((l) => l.name));
      const missing = STATUS_LABELS.filter((l) => !labels.has(l));
      if (missing.length) errors.push(`${name}: labels missing for the github tracker: ${missing.join(', ')}`);
    }
  }
  return { errors, warnings };
}

export function main(argv, gh = ghJson) {
  const remote = argv.includes('--remote');
  const pos = argv.filter((a) => a !== '--remote');
  if (pos.length !== 1 || pos[0].startsWith('-')) {
    console.error('usage: check-setup.mjs [--remote] <project-root>');
    return 2;
  }
  const { errors, warnings, config } = checkLocal(pos[0]);
  let blocked = null;
  if (remote && config) {
    try {
      const r = checkRemote(config, gh);
      errors.push(...r.errors);
      warnings.push(...r.warnings);
    } catch (err) {
      if (!(err instanceof Blocked)) throw err;
      blocked = err.message;
    }
  }
  for (const e of errors) console.log(`WARN  ${e}`);
  for (const w of warnings) console.log(`WARN  ${w}`);
  if (blocked) console.log(`BLOCKED GitHub could not be checked: ${blocked}`);
  if (!remote) console.log('INFO  GitHub not checked (use --remote)');
  if (errors.length) {
    console.log(`INFO  ${errors.length} setup problem(s) above: fix them when convenient; nothing is blocked`);
    return 0;
  }
  if (blocked) return 3;
  console.log('OK    setup');
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = main(process.argv.slice(2));
