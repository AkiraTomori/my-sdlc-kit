#!/usr/bin/env node
// Validate every workflow document of a project in one run: the local check before a commit, a push or a PR, and the report in CI.
// Usage: node check-artifacts.mjs [--features <dir>] [--base <rev>] [--head <rev>] [--branch <name>] <project-root>
//   sdlc.config.json is validated against its schema when it exists.
//   Foundation documents (check-foundation.mjs) are checked once docs/ exists.
//   Every FEAT-NNN-* folder under the features root (sdlc.config.json, or $SDLC_FEATURES_ROOT)
//   is checked with check-spec.mjs, its review and acceptance records with check-evidence.mjs, and its
//   ticket states against that evidence with check-status.mjs.
//   Drafts are allowed; --complete gates stay with the workflow steps.
//   What those document checks find is a WARN here, never a failure, as it is in the single validators.
//   Code without a bound review, a lane B path on a lane A branch and a broken configuration are warnings too: nothing here blocks.
//   With --head (or $SDLC_HEAD_SHA), the latest review of each item the
//   branch carries must be "ready for PR" and bound to the head. --base / $SDLC_BASE_SHA is the PR base,
//   --branch / $SDLC_HEAD_REF the branch name. Needs git and full history. The same run checks the lane
//   (check-lane.mjs): a branch without an item is lane A and may not change lane B paths; with the PR body
//   ($SDLC_PR_BODY) it must declare the lane, answer the lane B triggers and, for code, name its review.
// Exit code 0 whatever it finds; 1 only when it cannot run (no project root), 2 on bad usage. CI builds and tests the
// software; it does not judge the process. In CI (templates/workflows/sdlc-artifacts.yml) every finding is also a warning annotation. No dependencies; Node >= 18.

import { appendFileSync, existsSync, statSync } from 'node:fs';
import { basename, isAbsolute, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkFoundation } from './check-foundation.mjs';
import { checkFeature, featureDirs } from './check-spec.mjs';
import { checkCommitSubjects, checkFeatureEvidence, checkReviewBinding } from './check-evidence.mjs';
import { checkFeatureStatus, environmentState } from './check-status.mjs';
import { checkLane } from './check-lane.mjs';
import { CONFIG_FILE, featuresRoot as configuredRoot, loadConfig } from './config.mjs';

const isDir = (p) => existsSync(p) && statSync(p).isDirectory();

/** Findings about documents inform; they do not block. */
const advisory = ({ errors, warnings, info }) => ({ errors: [], warnings: [...errors, ...warnings], info });

/** Run every validator and return one result per checked unit. */
export function checkArtifacts(root, { features, base, head, branch, body } = {}) {
  if (!isDir(root)) throw new Error(`${root}: project root not found`);
  const units = [];
  const notes = [];

  const cfg = loadConfig(root);
  if (cfg.found) units.push({ name: CONFIG_FILE, errors: cfg.errors, warnings: [], info: [] });
  else notes.push(`no ${CONFIG_FILE}: settings come from AGENTS.md and defaults (/sdlc:setup configure writes it)`);

  if (isDir(join(root, 'docs'))) {
    units.push({ name: 'foundation', ...advisory(checkFoundation(root)) });
  } else {
    notes.push('no docs/ folder yet: foundation check skipped');
  }

  const rel = features ?? configuredRoot(root, {}).path;
  const featuresRoot = isAbsolute(rel) ? rel : join(root, rel);
  if (isDir(featuresRoot)) {
    const dirs = featureDirs(featuresRoot);
    if (dirs.length === 0) notes.push(`${rel}: no feature folders yet`);
    const environmentPresent = environmentState(root);
    for (const dir of dirs) {
      const spec = checkFeature(dir);
      const unit = { name: relative(root, dir) || basename(dir), errors: [...spec.errors], warnings: [...spec.warnings], info: [...spec.info] };
      if (spec.model) {
        const evidence = checkFeatureEvidence(dir, spec.model);
        const status = checkFeatureStatus(dir, spec.model, evidence, { environmentPresent });
        unit.errors.push(...evidence.errors, ...status.errors);
        unit.warnings.push(...evidence.warnings, ...status.warnings);
        unit.info.push(...status.info);
      }
      units.push({ name: unit.name, ...advisory(unit) });
    }
  } else if (features) {
    // An explicitly configured root that does not exist is a misconfiguration, not an empty project.
    units.push({ name: rel, errors: [`features root ${rel} not found`], warnings: [], info: [] });
  } else {
    notes.push(`no ${rel} folder yet: specification check skipped`);
  }

  if (head) {
    const binding = checkReviewBinding({ root, featuresRel: relative(root, featuresRoot) || rel, base, head, branch });
    units.push({ name: 'review binding', errors: binding.errors, warnings: binding.warnings, info: binding.info });
    units.push({ name: 'commit subjects', errors: [], warnings: checkCommitSubjects({ root, base, head, branch }).warnings, info: [] });
    const lane = checkLane({ root, base, head, branch, body });
    units.push({ name: 'lane', errors: lane.errors, warnings: lane.warnings, info: lane.info });
  } else {
    notes.push('no head SHA given: review binding not checked (/sdlc:ship pr checks it before the PR)');
  }
  return { units, notes };
}

function parseArgs(argv, env) {
  const out = {
    features: env.SDLC_FEATURES_ROOT || undefined,
    base: env.SDLC_BASE_SHA || undefined,
    head: env.SDLC_HEAD_SHA || undefined,
    branch: env.SDLC_HEAD_REF || undefined,
    body: env.SDLC_PR_BODY,
    root: undefined,
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i].match(/^--(features|base|head|branch)$/);
    if (flag) {
      out[flag[1]] = argv[++i];
      if (!out[flag[1]]) return null;
    } else if (argv[i].startsWith('-')) return null;
    else if (out.root === undefined) out.root = argv[i];
    else return null;
  }
  return out.root === undefined ? null : out;
}

// GitHub workflow commands need %, CR and LF escaped in the message.
const escape = (s) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');

export function main(argv, env = process.env) {
  const args = parseArgs(argv, env);
  if (!args) {
    console.error('usage: check-artifacts.mjs [--features <dir>] [--base <rev>] [--head <rev>] [--branch <name>] <project-root>');
    return 2;
  }
  let result;
  try {
    result = checkArtifacts(args.root, args);
  } catch (err) {
    console.error(`ERROR ${err.message}`);
    return 1;
  }
  const gha = env.GITHUB_ACTIONS === 'true';
  // Every finding is a warning, locally and in CI: the checks inform, the owner decides.
  result.units = result.units.map((u) => ({ name: u.name, ...advisory(u) }));
  let errors = 0;
  let warnings = 0;
  for (const note of result.notes) console.log(`INFO  ${note}`);
  for (const u of result.units) {
    for (const e of u.errors) {
      console.log(`ERROR ${u.name}: ${e}`);
    }
    for (const w of u.warnings) {
      console.log(`WARN  ${u.name}: ${w}`);
      if (gha) console.log(`::warning title=SDLC artifacts::${escape(`${u.name}: ${w}`)}`);
    }
    for (const i of u.info) console.log(`INFO  ${u.name}: ${i}`);
    if (u.errors.length === 0) console.log(`OK    ${u.name}`);
    errors += u.errors.length;
    warnings += u.warnings.length;
  }
  const verdict = errors ? 'failed' : 'passed';
  console.log(`\n${result.units.length} checked, ${errors} error(s), ${warnings} warning(s): ${verdict}`);

  if (gha && env.GITHUB_STEP_SUMMARY) {
    const rows = result.units.map((u) => `| \`${u.name}\` | ${u.errors.length ? 'failed' : 'passed'} | ${u.errors.length} | ${u.warnings.length} |`);
    const summary = [
      `### SDLC artifacts: ${verdict}`,
      '',
      ...result.notes.map((n) => `- ${n}`),
      '',
      rows.length ? '| Unit | Result | Errors | Warnings |\n|---|---|---|---|\n' + rows.join('\n') : '_Nothing to check yet._',
      '',
    ].join('\n');
    appendFileSync(env.GITHUB_STEP_SUMMARY, summary);
  }
  return errors ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = main(process.argv.slice(2));
}
