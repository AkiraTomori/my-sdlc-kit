#!/usr/bin/env node
// Entry checks against the merged baseline (the default branch on the remote), not the local files.
// An approved document counts for a later phase only once it is merged: this script refreshes the
// default branch, reads docs/ (and the features root) from that commit into a temporary directory and
// runs the existing validators there.
//
// Usage: node check-baseline.mjs [--product | --blueprint | --item <FEAT-NNN|FEAT-NNN-TNN>] [--ref <remote>/<branch>] [--no-fetch] <project-root>
//   --product     architect entry: the PRD and the feature catalog are Approved and valid on the baseline.
//   --blueprint   scaffold entry: the blueprint is complete (check-foundation --complete) on the baseline.
//   (default)     spec entry: the blueprint is complete and docs/environment.md is on the baseline (merging the scaffold
//                 PR is its approval; the Status line is not checked).
//   --item <ID>   build entry, for a ticket FEAT-NNN-TNN (every feature is built as tickets): the above, plus the
//                 feature's spec set is complete, design.md APPROVED, tickets.md Approved, the ticket READY (or
//                 already started) and its dependencies DONE.
// The ref defaults to the remote's default branch (origin/HEAD, else origin/main); $SDLC_BASE_REF overrides it.
// Exit codes: 0 checked (an unmet entry condition is a warning), 2 bad usage, 3 not checked (no remote, fetch failed, ref unknown).
// Only what the next phase needs blocks: the documents exist and are Approved, the ticket may start. Mistakes inside a
// merged document are warnings, so fixing one never needs its own pull request before work goes on.
// A blocked check never falls back to local files. No dependencies; Node >= 18 and git.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { featuresRoot } from './config.mjs';
import { checkFoundation } from './check-foundation.mjs';
import { checkFeature, featureDirs, parseStatus } from './check-spec.mjs';
import { checkFeatureEvidence, withoutBuildRecords } from './check-evidence.mjs';
import { checkFeatureStatus, designApproved, parseTickets, ticketOverrides } from './check-status.mjs';

const ITEM_RE = /^(FEAT-\d{3,})(-T\d{2,})?$/;

export class Blocked extends Error {}

function makeGit(root) {
  return (args, opts = {}) => execFileSync('git', ['-C', root, ...args], { stdio: ['ignore', 'pipe', 'pipe'], ...opts });
}

/** Resolve and (unless noFetch) refresh the baseline ref. Returns { ref, sha }. Throws Blocked. */
export function refreshBaseline(git, { ref, noFetch = false } = {}) {
  let target = ref;
  if (!target) {
    try {
      target = git(['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], { encoding: 'utf8' }).trim();
    } catch {
      target = 'origin/main';
    }
  }
  const slash = target.indexOf('/');
  if (slash < 1) throw new Blocked(`baseline ref "${target}" must be <remote>/<branch>`);
  const remote = target.slice(0, slash);
  const branch = target.slice(slash + 1);
  if (!noFetch) {
    try {
      git(['fetch', '--quiet', remote, `+refs/heads/${branch}:refs/remotes/${remote}/${branch}`]);
    } catch (err) {
      const msg = String(err.stderr ?? err.message).trim().split('\n')[0];
      throw new Blocked(`cannot refresh ${target} (${msg}); the entry check is blocked, not run against local files`);
    }
  }
  let sha;
  try {
    sha = git(['rev-parse', '--verify', `${target}^{commit}`], { encoding: 'utf8' }).trim();
  } catch {
    throw new Blocked(`baseline ref ${target} does not exist; push the default branch or pass --ref`);
  }
  return { ref: target, sha };
}

/** Write the files under `paths` at `sha` into a new temporary directory. */
export function materialize(git, sha, paths) {
  const dir = mkdtempSync(join(tmpdir(), 'sdlc-baseline-'));
  const listed = git(['ls-tree', '-r', '-z', '--name-only', sha, '--', ...paths], { encoding: 'utf8' });
  for (const path of listed.split('\0').filter(Boolean)) {
    const out = join(dir, path);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, git(['show', `${sha}:${path}`], { maxBuffer: 64 * 1024 * 1024 }));
  }
  return dir;
}

/** Only docs/ is materialized, so patterns.md would warn about every code path it names. */
const foundationWarnings = (r) => [...r.errors, ...r.warnings].filter((w) => !w.startsWith('docs/conventions/patterns.md:'));

/** What only --complete reports: a document that is missing or not Approved. The rest is about content. */
const incomplete = (full, plain) => full.errors.filter((e) => !plain.errors.includes(e));

/**
 * Run the entry checks of a stage on a materialized baseline `base` (a directory shaped like the project).
 * stage: 'product' | 'blueprint' | 'spec' | 'build'. Returns { errors, warnings, info }.
 */
export function checkBaselineTree(base, { stage = 'spec', item, featuresRel = 'docs/features', local } = {}) {
  const errors = [];
  const warnings = [];
  const info = [];
  if (!existsSync(join(base, 'docs'))) {
    errors.push('the baseline has no docs/: nothing is merged yet');
    return { errors, warnings, info };
  }
  if (stage === 'product') {
    // The product phase (docs/product, merged) is what the architecture phase starts from.
    warnings.push(...foundationWarnings(checkFoundation(base)));
    for (const [path, what] of [['docs/product/PRD.md', 'PRD'], ['docs/features/catalog.md', 'feature catalog']]) {
      const p = join(base, path);
      if (!existsSync(p)) errors.push(`${path} is not on the baseline: merge the product PR (docs/product) first`);
      else if (parseStatus(readFileSync(p, 'utf8')).kind !== 'approved') errors.push(`${path} (${what}) is not Approved on the baseline`);
    }
    return { errors, warnings, info };
  }
  const foundation = checkFoundation(base);
  for (const e of incomplete(checkFoundation(base, { complete: true }), foundation)) errors.push(`blueprint: ${e}`);
  warnings.push(...foundationWarnings(foundation));
  if (stage === 'blueprint') return { errors, warnings, info };

  // Merging the scaffold PR is the owner's approval, so a Status line left at Draft does not block. What a Draft
  // still lacks is INFO in check-foundation; here it is a warning, because the scaffold counts as finished.
  const envPresent = existsSync(join(base, 'docs/environment.md'));
  if (!envPresent) errors.push('docs/environment.md is not on the baseline: merge the scaffold PR first');
  warnings.push(...foundation.info.filter((i) => i.startsWith('docs/environment.md:')));
  if (stage === 'spec') return { errors, warnings, info };

  const m = item?.match(ITEM_RE);
  if (!m) {
    errors.push(`"${item}" is not a FEAT-NNN or FEAT-NNN-TNN item`);
    return { errors, warnings, info };
  }
  const feat = m[1];
  const featuresAbs = join(base, featuresRel);
  const dir = (existsSync(featuresAbs) ? featureDirs(featuresAbs) : []).find((d) => basename(d).startsWith(`${feat}-`) || basename(d) === feat);
  if (!dir) {
    errors.push(`${feat}: no feature folder on the baseline: merge its spec and plan PR first`);
    return { errors, warnings, info };
  }
  const spec = checkFeature(dir);
  const full = checkFeature(dir, { complete: true });
  // Without a readable spec.md or Specification set, --complete stops before it looks at approvals.
  if (spec.model?.specStatus.kind !== 'approved') errors.push(`${feat} spec set: spec.md is not Approved on the baseline`);
  for (const e of incomplete(full, spec)) errors.push(`${feat} spec set: ${e}`);
  for (const w of new Set([...spec.errors, ...full.warnings])) warnings.push(`${feat} spec set: ${w}`);
  const design = existsSync(join(dir, 'design.md')) ? readFileSync(join(dir, 'design.md'), 'utf8') : null;
  if (design === null || !designApproved(design)) errors.push(`${feat}: design.md is not APPROVED on the baseline`);

  const ticketsPath = join(dir, 'tickets.md');
  if (m[2]) {
    if (!existsSync(ticketsPath)) errors.push(`${item}: ${feat} has no tickets.md on the baseline`);
    else {
      const text = readFileSync(ticketsPath, 'utf8');
      if (parseStatus(text).kind !== 'approved') errors.push(`${item}: tickets.md is not Approved on the baseline`);
      const tickets = parseTickets(text);
      const t = tickets.find((x) => x.id === item);
      if (!t) errors.push(`${item}: not in tickets.md on the baseline`);
      else {
        const allowed = ticketOverrides(text, item).filter((o) => o.action === 'allow-work').map((o) => o.text).join(' ');
        if (t.state === 'CANCELLED' || t.state === 'DONE' || (t.state === 'BLOCKED' && !allowed)) errors.push(`${item}: State on the baseline is ${t.state}`);
        for (const d of t.deps) {
          const dep = tickets.find((x) => x.id === d);
          if (dep?.state === 'DONE') continue;
          if (allowed.includes(d)) info.push(`${item}: dependency ${d} is ${dep?.state ?? 'missing'}; allowed by the owner's allow-work override`);
          else errors.push(`${item}: dependency ${d} is ${dep?.state ?? 'missing'} on the baseline, not DONE (merged)`);
        }
      }
    }
  } else {
    errors.push(`${feat}: build takes a ticket (FEAT-NNN-TNN), never the whole feature; ${existsSync(ticketsPath) ? 'pick one from tickets.md' : 'plan them with /sdlc:plan ' + feat + ' tickets'}`);
  }
  if (spec.model) {
    const status = checkFeatureStatus(dir, spec.model, checkFeatureEvidence(dir, spec.model), { environmentPresent: envPresent });
    for (const w of [...status.errors, ...status.warnings]) warnings.push(`${feat} state: ${w}`);
  }

  // Local copies that differ from the merged ones: the build must follow the merged version.
  if (local) {
    const localDir = join(local, featuresRel, basename(dir));
    for (const f of ['spec.md', 'api.md', 'data-impact.md', 'ui.md', 'design.md', 'tickets.md']) {
      const a = join(dir, f);
      const b = join(localDir, f);
      if (!existsSync(a) && !existsSync(b)) continue;
      const norm = (p) => (existsSync(p) ? (f === 'tickets.md' ? withoutBuildRecords(readFileSync(p, 'utf8')) : readFileSync(p, 'utf8')) : null);
      if (norm(a) !== norm(b)) warnings.push(`${f} in the working tree differs from the baseline; if the change is meant, it is an amendment on this branch: name it at the gate`);
    }
  }
  return { errors, warnings, info };
}

export function main(argv, env = process.env) {
  const opts = { stage: 'spec', ref: env.SDLC_BASE_REF || undefined, noFetch: false, item: undefined };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--blueprint') opts.stage = 'blueprint';
    else if (a === '--product') opts.stage = 'product';
    else if (a === '--no-fetch') opts.noFetch = true;
    else if (a === '--item' || a === '--ref') {
      const v = argv[++i];
      if (!v) return usage();
      if (a === '--item') {
        opts.item = v;
        opts.stage = 'build';
      } else opts.ref = v;
    } else if (a.startsWith('-')) return usage();
    else pos.push(a);
  }
  if (pos.length !== 1 || ['--product', '--blueprint', '--item'].filter((f) => argv.includes(f)).length > 1) return usage();
  const [root] = pos;
  const featuresRel = featuresRoot(root, env).path;
  const git = makeGit(root);
  let base;
  try {
    const { ref, sha } = refreshBaseline(git, opts);
    console.log(`INFO  baseline ${ref} at ${sha}`);
    base = materialize(git, sha, featuresRel.startsWith('docs/') ? ['docs'] : ['docs', featuresRel]);
    const { errors, warnings, info } = checkBaselineTree(base, { ...opts, featuresRel, local: root });
    for (const e of errors) console.log(`WARN  ${e}`);
    for (const w of warnings) console.log(`WARN  ${w}`);
    for (const i of info) console.log(`INFO  ${i}`);
    const what = { build: `build ${opts.item}`, blueprint: 'scaffold', product: 'architect', spec: 'spec' }[opts.stage];
    console.log(errors.length ? `WARN  ${what}: ${errors.length} entry condition(s) not met on the baseline; it may go on, say so in the exit report` : `OK    ${what} may start from ${sha.slice(0, 7)}`);
    return 0;
  } catch (err) {
    if (err instanceof Blocked) {
      console.log(`BLOCKED ${err.message}`);
      return 3;
    }
    throw err;
  } finally {
    if (base) rmSync(base, { recursive: true, force: true });
  }
}

function usage() {
  console.error('usage: check-baseline.mjs [--product | --blueprint | --item <FEAT-NNN|FEAT-NNN-TNN>] [--ref <remote>/<branch>] [--no-fetch] <project-root>');
  return 2;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = main(process.argv.slice(2));
}
