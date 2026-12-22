#!/usr/bin/env node
// Verify that a project is set up for sdlc-kit: the check behind /sdlc:setup verify. Read-only.
// Usage: node check-setup.mjs [--remote] <project-root>
//   Local: sdlc.config.json is valid; the kit is a checked-out submodule at kitPath; AGENTS.md, CLAUDE.md, the
//   Claude settings, the PR template and the CI gate exist and agree with the config; private files are ignored
//   and untracked.
//   --remote also reads GitHub with `gh`: the default branch, the merge method, your permission, the required
//   checks and, with the github tracker, issues and status labels.
// Exit codes: 0 ready, 1 not ready, 2 bad usage, 3 blocked (GitHub could not be read; never a pass).
// No dependencies; Node >= 18 and git.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CONFIG_FILE, loadConfig } from './config.mjs';

export class Blocked extends Error {}
export const GATE = 'SDLC Artifacts Gate';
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

  // The kit: a submodule, checked out at the commit the project pins.
  const link = git('ls-files', '-s', '--', config.kitPath);
  if (!link?.startsWith('160000 ')) errors.push(`${config.kitPath} is not a submodule in the index (git submodule add <url> ${config.kitPath})`);
  else {
    const head = existsSync(join(root, config.kitPath, 'plugins')) ? git('-C', config.kitPath, 'rev-parse', 'HEAD') : null;
    if (!head) errors.push(`${config.kitPath} is not checked out: git submodule update --init -- ${config.kitPath}`);
    else if (head !== link.split(/\s+/)[1]) errors.push(`${config.kitPath} is at ${head.slice(0, 7)} but the project pins ${link.split(/\s+/)[1].slice(0, 7)}: git submodule update -- ${config.kitPath}, or commit the new pin`);
  }

  const agents = read('AGENTS.md');
  if (agents === null) errors.push('AGENTS.md is missing');
  else {
    if (!agents.includes('<!-- sdlc:begin -->') || !agents.includes('<!-- sdlc:end -->')) errors.push('AGENTS.md has no sdlc:begin/sdlc:end region (templates/AGENTS.md)');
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
    const path = settings.extraKnownMarketplaces?.['sdlc-kit']?.source?.path;
    if (!path || posix.normalize(path) !== posix.normalize(config.kitPath)) errors.push(`.claude/settings.json: extraKnownMarketplaces.sdlc-kit must point at ./${config.kitPath}`);
    if (settings.enabledPlugins?.['sdlc@sdlc-kit'] !== true) errors.push('.claude/settings.json does not enable sdlc@sdlc-kit');
  }
  if (read('.github/pull_request_template.md') === null) errors.push('.github/pull_request_template.md is missing');

  const gate = read('.github/workflows/sdlc-artifacts.yml');
  if (gate === null) errors.push('.github/workflows/sdlc-artifacts.yml is missing: nothing enforces the gates');
  else {
    if (!gate.includes(`name: ${GATE}`) || !gate.includes('check-artifacts.mjs')) errors.push(`sdlc-artifacts.yml has no "${GATE}" job running check-artifacts.mjs`);
    const push = gate.match(/^ {2}push:\n {4}branches:\s*\[(.*)\]/m)?.[1].split(',').map((b) => b.trim().replace(/^["']|["']$/g, '')) ?? [];
    if (!push.includes(config.defaultBranch)) errors.push(`sdlc-artifacts.yml does not run on pushes to ${config.defaultBranch}`);
    const env = gate.match(/^\s*SDLC_KIT_PATH:\s*(\S+)/m)?.[1];
    if (env && env !== config.kitPath) errors.push(`sdlc-artifacts.yml sets SDLC_KIT_PATH ${env} but ${CONFIG_FILE} says ${config.kitPath}`);
  }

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

  const rules = gh('api', `repos/${name}/rules/branches/${encodeURIComponent(config.defaultBranch)}`);
  const required = new Set(rules.filter((r) => r.type === 'required_status_checks').flatMap((r) => r.parameters.required_status_checks.map((c) => c.context)));
  if (!required.has(GATE)) {
    // Classic branch protection is readable only by admins; its absence and a refusal look alike.
    let classic = null;
    try {
      classic = gh('api', `repos/${name}/branches/${encodeURIComponent(config.defaultBranch)}/protection/required_status_checks`);
    } catch (err) {
      if (!(err instanceof Blocked)) throw err;
    }
    for (const c of classic?.contexts ?? []) required.add(c);
  }
  if (!required.has(GATE)) errors.push(`"${GATE}" is not a required check on ${config.defaultBranch} (as far as your access shows): a red gate would not stop a merge`);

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
  for (const e of errors) console.log(`ERROR ${e}`);
  for (const w of warnings) console.log(`WARN  ${w}`);
  if (blocked) console.log(`BLOCKED GitHub could not be checked: ${blocked}`);
  if (!remote) console.log('INFO  GitHub not checked (use --remote)');
  if (errors.length) return 1;
  if (blocked) return 3;
  console.log('OK    setup');
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = main(process.argv.slice(2));
