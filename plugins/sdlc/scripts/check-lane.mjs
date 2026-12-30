#!/usr/bin/env node
// Stage 0 (Classify) checked before a pull request is opened: a lane A change is what it says it is.
// Usage: node check-lane.mjs --base <rev> --head <rev> --branch <name> [--body-file <path>] <project-root>
//   (check-artifacts.mjs runs the same check as its "lane" unit when it is given a head SHA.)
//
// A branch naming a ticket (FEAT-NNN-TNN) is lane B; one naming only a feature warns (builds are per ticket) and is
// bound to its review like a ticket branch.
// A branch that names no item and is neither a docs/ branch nor chore/scaffold is lane A.
//   1. Lane A may not change a lane B path: lockfiles, migrations, contract and schema files, auth code
//      (built-in defaults) and the project's own laneBPaths in sdlc.config.json (or, without that file, AGENTS.md
//      "Lane B paths"), read at the merge base. Renames count by both
//      names. Such a change needs a FEAT item, its spec and design, on <type>/<ITEM-ID>-<slug>, unless the
//      PR body carries the owner's "Override: <UTC>Z lane-a (<owner>): <reason>".
//   2. With the PR body ($SDLC_PR_BODY or --body-file): it declares "Lane: A — <reason>" and answers every
//      lane B trigger with "no" (a missing or unfilled line only warns; a "yes" fails); a lane A change to a code folder (codeFolders, else any
//      non-Markdown file outside docs/) names "Reviewed: <full SHA>", an ancestor of head with no code
//      change after it, and "Verdict: ready for PR"; one that touches a security path also names
//      "Security: checked — <what was checked>".
// chore/setup may change no code beyond the files /sdlc:setup owns; other non-code files only warn.
// chore/scaffold may change anything; after docs/environment.md is Approved on the base, a scaffold amendment that
// leaves docs/environment.md untouched warns.
// Findings are printed as warnings and never fail (exit 0); 2 on bad usage. No dependencies; Node >= 18 and git.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { configAt, DEFAULT_SECURITY_PATHS } from './config.mjs';

export const DEFAULT_LANE_B_PATHS = [
  // dependencies
  'package-lock.json', 'npm-shrinkwrap.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lock', 'bun.lockb', 'go.sum',
  'Cargo.lock', 'poetry.lock', 'uv.lock', 'Pipfile.lock', 'Gemfile.lock', 'composer.lock', 'gradle.lockfile',
  'packages.lock.json',
  // persisted data
  '**/migrations/**', '*.prisma',
  // contracts
  '*.proto', 'openapi*.yaml', 'openapi*.yml', 'openapi*.json', 'swagger*.yaml', 'swagger*.json', '*.graphql',
  '*.graphqls', '*.avsc',
  // security
  '**/auth/**',
];

/** The lane B triggers of lanes-and-stages §1; a lane A PR body answers each with "no". */
export const TRIGGERS = [
  ['API or contract', /API or contract/i],
  ['Database, migration or persisted data', /Database, migration/i],
  ['Security, authentication or authorization', /Security, authentication/i],
  ['Ownership or persistence semantics', /Ownership or persistence/i],
  ['Concurrency, locking or versioning', /Concurrency, locking/i],
  ['Architecture (new module, dependency or infrastructure)', /Architecture \(new module/i],
  ['New or changed product behavior', /New or changed product behavior/i],
];

/** Files /sdlc:setup owns; chore/setup may change nothing else. */
const SETUP_FILES = [
  /^sdlc\.config\.json$/, /^(?:.+\/)?(?:AGENTS|CLAUDE)\.md$/, /^\.claude\/settings\.json$/, /^\.gitignore$/, /^\.gitmodules$/,
  /^\.github\/pull_request_template\.md$/, /^\.github\/workflows\/sdlc-artifacts\.yml$/, /^docs\/conventions\/test-strategy\.md$/,
];

/** Glob → RegExp. "**" crosses folders, "*" and "?" do not; a pattern without "/" matches a file name anywhere; a trailing "/" means everything below. */
export function globToRegExp(glob) {
  let g = glob.trim().replace(/^\.\//, '');
  if (g.endsWith('/')) g += '**';
  const anywhere = !g.includes('/');
  let re = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*' && g[i + 1] === '*') {
      if (g[i + 2] === '/') {
        re += '(?:.*/)?';
        i += 2;
      } else {
        re += '.*';
        i += 1;
      }
    } else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${anywhere ? '(?:.*/)?' : ''}${re}$`);
}

/** Backticked values of an AGENTS.md "Project settings" row whose first cell starts with `name`; null when unset. */
export function settingPaths(agentsText, name) {
  const row = (agentsText ?? '').split('\n').find((l) => l.startsWith('|') && l.split('|')[1]?.trim().toLowerCase().startsWith(name.toLowerCase()));
  if (!row) return null;
  const values = [...row.split('|').slice(2).join('|').matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()).filter((v) => v && !v.includes('<'));
  return values.length ? values : null;
}

/**
 * Whether a path is code: a codeFolders entry of sdlc.config.json (else the AGENTS.md "Code folders" row), else any
 * non-Markdown file outside docs/. Everything else (documents, instructions, editor and agent settings) only informs.
 */
export function codeMatcher(config, agentsText = '') {
  const folders = config ? (config.codeFolders.length ? config.codeFolders : null) : settingPaths(agentsText, 'Code folders');
  if (!folders) return (p) => !p.startsWith('docs/') && !/\.md$/i.test(p);
  const res = folders.map((f) => globToRegExp(f.endsWith('/') || f.includes('*') ? f : `${f}/`));
  return (p) => res.some((re) => re.test(p));
}

function makeGit(root) {
  return (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}
const tryGit = (git, ...args) => {
  try {
    return git(...args);
  } catch {
    return null;
  }
};

/** Every path a diff touches, renames by both names. */
function changedPaths(git, from, to) {
  const out = new Set();
  for (const line of git('diff', '--name-status', '-M', from, to).split('\n').filter(Boolean)) {
    for (const p of line.split('\t').slice(1)) out.add(p);
  }
  return [...out];
}

const show = (files) => files.slice(0, 5).join(', ') + (files.length > 5 ? `, … (${files.length})` : '');
const field = (body, name) => body.match(new RegExp(`^\\s*(?:[-*]\\s+)?(?:\\*\\*)?${name}:(?:\\*\\*)?\\s*(.*)$`, 'mi'))?.[1]?.trim();

export function checkLane({ root, base, head, branch, body, git = makeGit(root) }) {
  const errors = [];
  const warnings = [];
  const info = [];
  const name = branch ?? '';
  if (/^docs\//.test(name)) return { errors, warnings, info: [`docs branch ${name}: may change no code (checked by review binding)`] };
  if (/FEAT-\d{3,}-T\d{2,}/.test(name)) return { errors, warnings, info: [`ticket branch ${name}: lane B`] };
  if (/FEAT-\d{3,}/.test(name)) return { errors, warnings: [`branch ${name} names a feature but no ticket: every feature is built as tickets, on <type>/FEAT-NNN-TNN-<slug>`], info };
  if (!base) return { errors, warnings, info: ['no base SHA: lane not checked'] };
  const headSha = tryGit(git, 'rev-parse', '--verify', `${head}^{commit}`);
  const mb = headSha && tryGit(git, 'merge-base', base, headSha);
  if (!mb) return { errors: [`cannot find a merge base of ${base} and ${head}; fetch full history (fetch-depth: 0)`], warnings, info };
  const changed = changedPaths(git, mb, headSha);

  if (name === 'chore/scaffold') {
    const env = tryGit(git, 'show', `${mb}:docs/environment.md`);
    const approved = env !== null && /^>\s*\*\*Status:\*\*\s*Approved /m.test(env);
    if (approved && !changed.includes('docs/environment.md')) warnings.push('chore/scaffold after the scaffold was approved is an amendment: update docs/environment.md if a command, service or check changed');
    else info.push('chore/scaffold: the scaffold phase may change any path');
    return { errors, warnings, info };
  }

  if (name === 'chore/setup') {
    const config = configAt(git, headSha);
    const kit = config?.kitPath;
    const other = changed.filter((p) => !SETUP_FILES.some((re) => re.test(p)) && p !== kit);
    const isCode = codeMatcher(config, tryGit(git, 'show', `${headSha}:AGENTS.md`) ?? '');
    const code = other.filter(isCode);
    if (code.length) errors.push(`chore/setup changes code setup does not own: ${show(code)}; put it on another branch`);
    if (other.length > code.length) warnings.push(`chore/setup also changes ${show(other.filter((p) => !isCode(p)))}; fine for a small fix, otherwise use another branch`);
    if (!other.length) info.push('chore/setup: only setup files changed');
    return { errors, warnings, info };
  }

  // Settings come from the merge base: a PR cannot loosen the rules it is checked against.
  const agents = tryGit(git, 'show', `${mb}:AGENTS.md`) ?? '';
  const config = configAt(git, mb);
  const own = config ? config.laneBPaths ?? [] : settingPaths(agents, 'Lane B paths') ?? [];
  if (own.length === 0) info.push('the project sets no lane B paths (sdlc.config.json laneBPaths): only the built-in defaults apply');
  const patterns = [...DEFAULT_LANE_B_PATHS, ...own].map(globToRegExp);
  const laneB = changed.filter((p) => patterns.some((re) => re.test(p)));
  const text = (body ?? '').replace(/<!--[\s\S]*?-->/g, '');
  const override = field(text, 'Override') ?? '';
  const overridden = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?Z\s+lane-a\s+\(.+?\):\s*\S/.test(override);
  if (laneB.length) {
    if (overridden) info.push(`lane B paths changed under the owner's lane-a override: ${show(laneB)}`);
    else errors.push(`branch ${name} names no item (lane A) but changes lane B paths: ${show(laneB)}. This is lane B: specify and design it under a FEAT item and build it on <type>/<ITEM-ID>-<slug>`);
  }

  if (body === undefined) {
    info.push('no PR body given: the lane declaration was not checked (pass it with --body-file or $SDLC_PR_BODY)');
    return { errors, warnings, info };
  }
  const lane = field(text, 'Lane');
  if (!lane) warnings.push('PR body has no "Lane: A — <reason>" line (stage 0: the lane is declared before any edit)');
  else if (/^B\b/i.test(lane)) errors.push(`PR body declares lane B but branch ${name} names no item; lane B work lives on <type>/<ITEM-ID>-<slug>`);
  else if (!/^A\s*[—–:-]+\s*\S/.test(lane) || lane.includes('<')) warnings.push('PR body "Lane:" must read "A — <why it is lane A>"');
  for (const [label, re] of TRIGGERS) {
    const line = text.split('\n').find((l) => /^\s*[-*]\s+/.test(l) && re.test(l.replace(/^\s*[-*]\s+/, '').split(':')[0]));
    const answer = line?.split(':').slice(1).join(':').trim().toLowerCase();
    if (!line || !answer || answer.includes('<')) warnings.push(`PR body does not answer the lane B trigger "${label}" (lane A needs "no" for every trigger)`);
    else if (!/^no\b/.test(answer ?? '')) errors.push(`PR body answers "${label}" with "${answer}": any trigger other than "no" makes the change lane B`);
  }

  const isCode = codeMatcher(config, agents);
  const code = changed.filter(isCode);
  if (code.length) {
    const reviewed = field(text, 'Reviewed') ?? '';
    const verdict = field(text, 'Verdict') ?? '';
    if (!/^[0-9a-f]{40}$/.test(reviewed)) errors.push(`lane A changes code (${show(code)}): the PR body needs "Reviewed: <full SHA>" from /sdlc:review ${name} assess`);
    else if (tryGit(git, 'merge-base', '--is-ancestor', reviewed, headSha) === null) errors.push(`PR body Reviewed ${reviewed.slice(0, 7)} is not an ancestor of head; review again`);
    else {
      const after = changedPaths(git, reviewed, headSha).filter(isCode);
      if (after.length) errors.push(`code changed after the lane A review at ${reviewed.slice(0, 7)}: ${show(after)}; review again`);
    }
    const securityRe = [...DEFAULT_SECURITY_PATHS, ...(config?.securityPaths ?? [])].map(globToRegExp);
    const sensitive = code.filter((p) => securityRe.some((re) => re.test(p)));
    if (sensitive.length && !/^checked\s*[—–:-]+\s*[^\s<]/i.test(field(text, 'Security') ?? '')) {
      errors.push(`lane A changes security-relevant files (${show(sensitive)}): the PR body needs "Security: checked — <what was checked>" from /sdlc:security-review`);
    }
    if (!/^ready for PR\b/i.test(verdict)) errors.push('lane A changes code: the PR body needs "Verdict: ready for PR" from the review');
  }
  return { errors, warnings, info };
}

function main(argv, env = process.env) {
  const opts = { base: env.SDLC_BASE_SHA, head: env.SDLC_HEAD_SHA, branch: env.SDLC_HEAD_REF, body: env.SDLC_PR_BODY };
  let root;
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i].match(/^--(base|head|branch|body-file)$/);
    if (flag) {
      const v = argv[++i];
      if (!v) return usage();
      if (flag[1] === 'body-file') opts.body = readFileSync(v, 'utf8');
      else opts[flag[1]] = v;
    } else if (argv[i].startsWith('-') || root) return usage();
    else root = argv[i];
  }
  if (!root || !opts.head) return usage();
  const { errors, warnings, info } = checkLane({ root, ...opts });
  for (const e of errors) console.log(`WARN  ${e}`);
  for (const w of warnings) console.log(`WARN  ${w}`);
  for (const i of info) console.log(`INFO  ${i}`);
  if (!errors.length) console.log('OK    lane');
  return 0;
}

function usage() {
  console.error('usage: check-lane.mjs --base <rev> --head <rev> --branch <name> [--body-file <path>] <project-root>');
  return 2;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = main(process.argv.slice(2));
}
