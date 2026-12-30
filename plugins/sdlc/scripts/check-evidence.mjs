#!/usr/bin/env node
// Validate the evidence records of features: review records (reviews/<ITEM>-<sha7>.md, written by
// /sdlc:review) and acceptance records (acceptance.md, written by /sdlc:ship accept), and bind the
// latest review of a branch's item to the branch head.
// Usage: node check-evidence.mjs [--base <rev>] [--head <rev>] [--branch <name>] <project-root> [features-root]
// Findings are printed as warnings and never fail (exit 0). No dependencies; Node >= 18 (git for --head).

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkFeature, featureDirs } from './check-spec.mjs';
import { configAt, DEFAULT_SECURITY_PATHS, DEFAULT_UI_PATHS, featuresRoot } from './config.mjs';
import { codeMatcher, globToRegExp } from './check-lane.mjs';

export const SHA_RE = /^[0-9a-f]{40}$/;
const CONFIRMED_RE = /^(\d{4}-\d{2}-\d{2}) \((.+)\)$/;
const ITEM_RE = /^(FEAT-\d{3,})(?:-T\d{2,})?$/;
export const KINDS = ['full', 'delta', 'waiver'];
export const VERDICTS = ['ready for PR', 'changes required'];
export const MATRIX_STATUS = ['Implemented', 'Partial', 'Missing', 'Incorrect', 'Not verifiable'];
export const RESULTS = ['passed', 'failed', 'not run'];

/**
 * Review axes, each listed once in "Review coverage". Records of Format 2 carry it; records without a Format line
 * were written before it, are never edited, and keep the older rules (but cannot bind a pull request).
 */
export const AXES = ['spec', 'correctness', 'security', 'data', 'tests', 'maintainability', 'compatibility', 'performance', 'ui'];
const ALWAYS = new Set(['spec', 'correctness', 'tests', 'maintainability']);
export const OUTCOMES = ['fixed', 'deferred', 'still open'];
const blank = (cell) => !cell || /^(?:[-—–]|n\/a|none\.?|not tested|no test|todo|tbd)$/i.test(cell) || /<[^>]*>/.test(cell.replace(/`[^`]*`/g, ''));

/** "> **Field:** value" lines → { field (lower case): value }. */
export function parseHeader(text) {
  const out = {};
  for (const m of text.matchAll(/^>\s*\*\*(.+?):\*\*\s*(.*?)\s*$/gm)) out[m[1].toLowerCase()] = m[2];
  // Letter case and a final full stop do not change what a record says.
  const known = (v, list) => list.find((x) => x.toLowerCase() === v?.replace(/\.$/, '').toLowerCase()) ?? v;
  if (out.verdict) out.verdict = known(out.verdict, VERDICTS);
  if (out.kind) out.kind = known(out.kind, KINDS);
  return out;
}

/**
 * The first Markdown table under the heading "<title>" (any level, optional "N. " prefix):
 * { header: lower-case header cells, rows: arrays of trimmed cells }.
 */
export function table(text, title) {
  const rows = [];
  let header = [];
  let level = 0;
  let state = 'seek'; // seek → header → body
  let fence = false;
  for (const line of text.split('\n')) {
    if (/^\s*```/.test(line)) fence = !fence;
    if (fence) continue;
    const h = line.match(/^(#{1,6})\s+(?:\d+\.\s+)?(.+?)\s*$/);
    if (h) {
      if (level && h[1].length <= level) break;
      if (!level && h[2].toLowerCase() === title.toLowerCase()) level = h[1].length;
      continue;
    }
    if (!level) continue;
    const isRow = line.trim().startsWith('|');
    if (state === 'body' && !isRow) break;
    if (!isRow) continue;
    const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    if (state === 'seek') {
      header = cells.map((c) => c.toLowerCase());
      state = 'header';
    } else if (state === 'header' && cells.every((c) => /^:?-+:?$/.test(c))) state = 'body';
    else if (state === 'body') rows.push(cells);
  }
  return { header, rows };
}

/** Rows of the first table under the heading "<title>", header and rule skipped. */
export const tableRows = (text, title) => table(text, title).rows;

function sectionBody(text, title) {
  const m = text.split(/^## /m).find((part) => part.replace(/^\d+\.\s+/, '').toLowerCase().startsWith(title.toLowerCase()));
  return m === undefined ? null : m.slice(m.indexOf('\n') + 1).replace(/<!--[\s\S]*?-->/g, '');
}

const isNone = (body) => body !== null && /^\s*None\.?\s*$/.test(body);

/** Browser checks of a review or acceptance record: { found, rows: [{ screen, acs, viewport, method, result, evidence }] }. */
function browserRows(text, title) {
  const { header, rows } = table(text, title);
  const at = (r, name) => r[header.findIndex((c) => c.startsWith(name))] ?? '';
  return {
    found: header.length > 0,
    rows: rows
      .filter((r) => !/^none\b/i.test(r[0] ?? ''))
      .map((r) => ({ screen: at(r, 'screen'), acs: at(r, 'ac').match(/\bAC-\d{3,}\b/g) ?? [], viewport: at(r, 'viewport'), method: at(r, 'method'), result: at(r, 'result'), evidence: at(r, 'evidence') })),
  };
}

function checkBrowserRows(rows, where, model) {
  const errors = [];
  for (const r of rows) {
    const name = `${where}: browser check "${r.screen}"`;
    if (!RESULTS.includes(r.result)) errors.push(`${name} result must be one of ${RESULTS.join(', ')}`);
    for (const [k, v] of [['viewport', r.viewport], ['method', r.method], ['evidence', r.evidence]]) if (blank(v)) errors.push(`${name} names no ${k}`);
    for (const ac of r.acs) if (model && !model.allAc.has(ac)) errors.push(`${name} cites ${ac}, which is not in spec.md`);
  }
  return errors;
}

/** The rules of a Format 2 record: every claim has evidence, every gap is named, every axis is accounted for. */
function checkStrict(text, h, matrix, where, model, rec) {
  const errors = [];
  const ready = h.verdict === 'ready for PR';
  const findings = sectionBody(text, 'Findings') ?? '';
  const deferred = sectionBody(text, 'Deferred and accepted risks') ?? '';
  const unverified = sectionBody(text, 'Not verified') ?? '';
  const cites = (body, id) => new RegExp(`\\b${id}\\b`).test(body);

  for (const [id, status, code, proof] of matrix) {
    if (status === 'Implemented') {
      if (blank(code)) errors.push(`${where}: ${id} is Implemented but names no code`);
      if (blank(proof)) errors.push(`${where}: ${id} is Implemented but names no test; without one it is Partial, with a finding`);
    } else if (status === 'Not verifiable') {
      if (!cites(unverified, id)) errors.push(`${where}: ${id} is Not verifiable but "Not verified" does not say what would verify it`);
    } else if (MATRIX_STATUS.includes(status) && !cites(findings, id)) errors.push(`${where}: ${id} is ${status} but no finding cites it`);
  }

  // What contradicts the record's own "ready for PR": checkReviewBinding blocks on it, unlike on form.
  const contradicts = (msg) => {
    errors.push(msg);
    rec.contradictions.push(msg);
  };
  rec.findings = [];
  for (const part of findings.split(/^### /m).slice(1)) {
    const id = part.match(/^([BSD]\d+)\b/)?.[1];
    if (!id) {
      errors.push(`${where}: finding "${part.split('\n')[0]}" must start with B<n>, S<n> or D<n>`);
      continue;
    }
    if (rec.findings.includes(id)) errors.push(`${where}: finding ${id} is listed twice`);
    rec.findings.push(id);
    for (const f of ['Source', 'Evidence', 'Verified']) {
      const v = part.match(new RegExp(`^- \\*\\*${f}:\\*\\*\\s*(.*)$`, 'm'))?.[1];
      if (blank(v)) errors.push(`${where}: finding ${id} has no "${f}:"${f === 'Verified' ? ' (how the second pass confirmed it)' : ''}`);
    }
    if (ready && id[0] === 'S' && !cites(deferred, id)) contradicts(`${where}: ${id} (Should fix) is open but the verdict is "ready for PR": fix it, or record the owner's deferral and reason in "Deferred and accepted risks"`);
  }

  rec.axes = new Map();
  for (const [rawAxis, rawResult, evidence] of tableRows(text, 'Review coverage')) {
    const [axis, result] = [rawAxis?.toLowerCase(), rawResult?.toLowerCase()];
    if (!AXES.includes(axis)) errors.push(`${where}: review coverage axis "${axis}" must be one of ${AXES.join(', ')}`);
    else if (rec.axes.has(axis)) errors.push(`${where}: review coverage lists "${axis}" twice`);
    else {
      rec.axes.set(axis, result);
      if (!['checked', 'not applicable'].includes(result)) errors.push(`${where}: review coverage "${axis}" must be "checked" or "not applicable"`);
      else if (result !== 'checked' && ALWAYS.has(axis)) errors.push(`${where}: review coverage "${axis}" always applies`);
      if (blank(evidence)) errors.push(`${where}: review coverage "${axis}" does not say ${result === 'checked' ? 'what was inspected' : 'why it does not apply'}`);
    }
  }
  for (const a of AXES) if (!rec.axes.has(a)) errors.push(`${where}: review coverage does not list "${a}"`);

  const browser = browserRows(text, 'Browser evidence').rows;
  errors.push(...checkBrowserRows(browser, where, model));
  if (rec.axes.get('ui') === 'checked' && ready) {
    if (!browser.length) errors.push(`${where}: the ui axis is checked but "Browser evidence" has no row: reading the code does not show what renders`);
    for (const r of browser) if (r.result !== 'passed') contradicts(`${where}: browser check "${r.screen}" is "${r.result}" but the verdict is "ready for PR"`);
  }
  if (ready) {
    const shown = new Set(browser.flatMap((r) => r.acs));
    for (const [id, status] of matrix) {
      if (status === 'Implemented' && model?.uiAc?.has(id) && !shown.has(id)) errors.push(`${where}: ${id} is an @ui criterion marked Implemented but no "Browser evidence" row covers it`);
    }
  }

  rec.previous = new Map();
  for (const [id, outcome, evidence] of tableRows(text, 'Previous findings')) {
    if (/^none\b/i.test(id ?? '')) continue;
    rec.previous.set(id, outcome);
    if (!OUTCOMES.includes(outcome)) errors.push(`${where}: previous finding ${id} outcome must be one of ${OUTCOMES.join(', ')}`);
    if (blank(evidence)) errors.push(`${where}: previous finding ${id} has no evidence of its outcome`);
    if (outcome === 'still open' && !cites(findings, id)) errors.push(`${where}: previous finding ${id} is still open but "Findings" does not carry it`);
    if (outcome === 'deferred' && !cites(deferred, id)) errors.push(`${where}: previous finding ${id} is deferred without the owner's reason in "Deferred and accepted risks"`);
    if (outcome === 'deferred' && id?.startsWith('B')) errors.push(`${where}: previous finding ${id} is a Blocker and cannot be deferred`);
    if (outcome === 'still open' && ready) contradicts(`${where}: previous finding ${id} is still open but the verdict is "ready for PR"`);
  }
  return errors;
}

/** Parse and check one review record. `model` is check-spec's ID model of the feature. */
export function checkReview(file, text, model) {
  const errors = [];
  const where = `reviews/${basename(file)}`;
  const h = parseHeader(text);
  const rec = { file: basename(file), item: h.item, kind: h.kind, reviewed: h.reviewed, base: h.base, verdict: h.verdict, format: h.format ?? '1', contradictions: [] };
  const contradicts = (msg) => {
    errors.push(msg);
    rec.contradictions.push(msg);
  };
  if (h.format !== undefined && h.format !== '2') errors.push(`${where}: Format must be 2`);

  const item = h.item?.match(ITEM_RE);
  if (!item) errors.push(`${where}: Item must be FEAT-NNN or FEAT-NNN-TNN`);
  else if (model?.featId && item[1] !== model.featId) errors.push(`${where}: Item ${h.item} is not in ${model.featId}`);
  if (!KINDS.includes(h.kind)) errors.push(`${where}: Kind must be one of ${KINDS.join(', ')}`);
  if (!SHA_RE.test(h.reviewed ?? '')) errors.push(`${where}: Reviewed must be a full 40-character commit SHA`);
  if (!SHA_RE.test(h.base ?? '')) errors.push(`${where}: Base must be a full 40-character commit SHA`);
  if (!VERDICTS.includes(h.verdict)) errors.push(`${where}: Verdict must be "ready for PR" or "changes required"`);
  const confirmed = h.confirmed?.match(CONFIRMED_RE);
  if (!confirmed) errors.push(`${where}: Confirmed must be "YYYY-MM-DD (owner)": the owner confirms the verdict before the record is written`);
  rec.confirmed = confirmed?.[1];
  if (item && SHA_RE.test(h.reviewed ?? '') && basename(file) !== `${h.item}-${h.reviewed.slice(0, 7)}.md`) {
    errors.push(`${where}: file name must be ${h.item}-${h.reviewed.slice(0, 7)}.md`);
  }

  if (h.kind === 'waiver') {
    if (!h.risk) errors.push(`${where}: a waiver needs a Risk line naming the unreviewed range's residual risk`);
    if (h.verdict !== 'ready for PR') errors.push(`${where}: a waiver can only record "ready for PR"`);
    return { errors, record: rec };
  }

  const rows = tableRows(text, 'Requirement matrix');
  if (rows.length === 0) errors.push(`${where}: "## 1. Requirement matrix" has no rows`);
  const listed = new Set();
  rec.listed = listed;
  for (const [id, status] of rows) {
    if (!/^(AC|FR|BR)-\d{3,}$/.test(id ?? '')) {
      errors.push(`${where}: matrix row "${id}" is not an AC, FR or BR ID`);
      continue;
    }
    listed.add(id);
    if (model && !model.allAc.has(id) && !model.allReq.has(id)) errors.push(`${where}: matrix cites ${id}, which is not in spec.md`);
    if (!MATRIX_STATUS.includes(status)) errors.push(`${where}: ${id} status must be one of ${MATRIX_STATUS.join(', ')}`);
    if (h.verdict === 'ready for PR' && (status === 'Missing' || status === 'Incorrect')) {
      contradicts(`${where}: ${id} is ${status} but the verdict is "ready for PR"`);
    }
  }
  if (h.kind === 'full' && item && h.item === model?.featId) {
    for (const ac of model.activeAc) if (!listed.has(ac)) errors.push(`${where}: full review of ${h.item} does not list ${ac}`);
  }
  if (h.format === '2') errors.push(...checkStrict(text, h, rows, where, model, rec));
  // Manual checks: a person, not the agent, confirms each one before "ready for PR".
  const manual = table(text, 'Manual checks');
  const col = (name) => manual.header.findIndex((c) => c.startsWith(name));
  for (const r of manual.rows) {
    const [check, result, verifier, when] = ['check', 'result', 'verifier', 'confirmed'].map((n) => r[col(n)] ?? '');
    if (/^none\.?$/i.test(check)) continue;
    if (h.verdict === 'ready for PR') {
      if (result !== 'passed') contradicts(`${where}: manual check "${check}" is "${result}" but the verdict is "ready for PR"`);
      if (!verifier || verifier.includes('<')) errors.push(`${where}: manual check "${check}" names no verifier`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(when)) errors.push(`${where}: manual check "${check}" has no confirmation date: a person must confirm it, not the agent`);
    }
  }
  const findings = sectionBody(text, 'Findings');
  if (findings === null) errors.push(`${where}: "## 2. Findings" is missing`);
  else if (h.verdict === 'ready for PR' && /^###\s+B\d+\b/m.test(findings)) {
    contradicts(`${where}: lists a Blocker but the verdict is "ready for PR"`);
  }
  return { errors, record: rec };
}

/** Check acceptance.md of one feature. `reviews` are the feature's parsed review records. */
export function checkAcceptance(text, model, reviews = []) {
  const errors = [];
  const warnings = [];
  const where = 'acceptance.md';
  const h = parseHeader(text);
  const status = h.status ?? '';
  const approved = status.match(/^Approved\s+(\d{4}-\d{2}-\d{2})(?:\s*\((.+)\))?\.?$/i);
  if (!/^draft\.?$/i.test(status) && !approved) errors.push(`${where}: Status must be "Draft" or "Approved YYYY-MM-DD (owner)"`);
  if (!SHA_RE.test(h['verified at'] ?? '')) errors.push(`${where}: Verified at must be the full SHA of the integrated main branch`);

  const rows = tableRows(text, 'Acceptance matrix');
  const seen = new Map();
  for (const [ac, merged, code, test, result] of rows) {
    if (!/^AC-\d{3,}$/.test(ac ?? '')) {
      errors.push(`${where}: matrix row "${ac}" is not an AC ID`);
      continue;
    }
    if (seen.has(ac)) errors.push(`${where}: ${ac} is listed twice`);
    seen.set(ac, result);
    if (model && !model.allAc.has(ac)) errors.push(`${where}: ${ac} is not in spec.md`);
    if (!merged || merged === '—' || merged === '-') errors.push(`${where}: ${ac} names no merged PR or commit`);
    if (!code || code === '—' || code === '-') errors.push(`${where}: ${ac} names no code`);
    if (!test || test === '—' || test === '-') errors.push(`${where}: ${ac} names no test`);
    if (!RESULTS.includes(result)) errors.push(`${where}: ${ac} result must be one of ${RESULTS.join(', ')}`);
  }
  for (const ac of model?.activeAc ?? []) if (!seen.has(ac)) errors.push(`${where}: ${ac} is missing from the acceptance matrix`);

  // OVERRIDE FEAT-NNN accept-incomplete: the owner accepts named gaps. It never replaces the review record.
  const override = h.override ?? '';
  const ov = override.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?Z)\s+accept-incomplete\s+\((.+?)\):\s*(.+)$/);
  if (override && !ov) errors.push(`${where}: Override must read "<UTC time>Z accept-incomplete (<owner>): <reason>; gaps: <AC and ticket IDs>"`);
  const waived = ov ? ov[3] : '';
  // Each @acceptance AC is proven by a feature-level check on the integrated main branch.
  const checks = table(text, 'Integration and acceptance checks');
  const acsCol = checks.header.indexOf('acs');
  const resultCol = checks.header.indexOf('result');
  const proofOf = new Map();
  if (acsCol >= 0) {
    for (const row of checks.rows) {
      for (const ac of (row[acsCol] ?? '').match(/\bAC-\d{3,}\b/g) ?? []) {
        if (model && !model.allAc.has(ac)) errors.push(`${where}: check ${row[0]} cites ${ac}, which is not in spec.md`);
        if (proofOf.get(ac) !== 'passed') proofOf.set(ac, row[resultCol]);
      }
    }
  }
  // An accepted record is never edited, so one written before the ACs column existed is only reported.
  const legacy = approved && acsCol < 0;
  for (const ac of model?.acceptanceAc ?? []) {
    if (!proofOf.has(ac) && legacy) warnings.push(`${where}: Approved before the ACs column existed; ${ac} (@acceptance) is not linked to a check`);
    else if (!proofOf.has(ac)) errors.push(`${where}: ${ac} is tagged @acceptance but no row of "## 2. Integration and acceptance checks" lists it under ACs`);
    else if (approved && proofOf.get(ac) !== 'passed' && !waived.includes(ac)) errors.push(`${where}: Approved but the acceptance check for ${ac} is "${proofOf.get(ac)}"`);
  }
  // Every active @ui AC is seen rendered on the integrated main branch.
  const browser = browserRows(text, 'Browser checks');
  errors.push(...checkBrowserRows(browser.rows, where, model));
  for (const ac of model?.uiAc ?? []) {
    const own = browser.rows.filter((r) => r.acs.includes(ac));
    if (!own.length && approved && !browser.found) warnings.push(`${where}: Approved before "Browser checks" existed; ${ac} (@ui) has no rendered evidence`);
    else if (!own.length) errors.push(`${where}: ${ac} is tagged @ui but no row of "## 4. Browser checks" covers it`);
    else if (approved && own.some((r) => r.result !== 'passed') && !waived.includes(ac)) errors.push(`${where}: Approved but a browser check of ${ac} did not pass`);
  }
  if (approved) {
    for (const [ac, result] of seen) if (result !== 'passed' && !waived.includes(ac)) errors.push(`${where}: Approved but ${ac} is "${result}"`);
    if (!isNone(sectionBody(text, 'Gaps')) && !ov) errors.push(`${where}: Approved but "## 3. Gaps" is not "None"`);
    if (model && model.specStatus?.kind !== 'approved') errors.push(`${where}: Approved but spec.md is not`);
    if (!reviews.some((r) => r.verdict === 'ready for PR')) errors.push(`${where}: Approved but the feature has no review record with "ready for PR"`);
  }
  return { errors, warnings, approved: Boolean(approved), override: waived };
}

/** Check every evidence record of one feature folder. */
export function checkFeatureEvidence(dir, model) {
  const errors = [];
  const warnings = [];
  const reviews = [];
  const reviewDir = join(dir, 'reviews');
  const ticketsPath = join(dir, 'tickets.md');
  const ticketAcs = new Map(!existsSync(ticketsPath) ? [] : tableRows(readFileSync(ticketsPath, 'utf8'), 'Tickets').map(([id, , acs]) => [id, acs?.match(/\bAC-\d{3,}\b/g) ?? []]));
  if (existsSync(reviewDir)) {
    for (const name of readdirSync(reviewDir).filter((n) => n.endsWith('.md')).sort()) {
      const r = checkReview(name, readFileSync(join(reviewDir, name), 'utf8'), model);
      errors.push(...r.errors);
      if (r.record.format === '2' && r.record.kind === 'full') {
        for (const ac of ticketAcs.get(r.record.item) ?? []) if (!r.record.listed.has(ac)) errors.push(`reviews/${name}: full review of ${r.record.item} does not list its ${ac}`);
      }
      reviews.push(r.record);
    }
  }
  let accepted = false;
  let acceptanceDraft = false;
  let acceptanceOverride = '';
  const acc = join(dir, 'acceptance.md');
  if (existsSync(acc)) {
    const r = checkAcceptance(readFileSync(acc, 'utf8'), model, reviews);
    errors.push(...r.errors);
    warnings.push(...r.warnings);
    accepted = r.approved;
    acceptanceDraft = !r.approved;
    acceptanceOverride = r.override;
  }
  return { errors, warnings, reviews, accepted, acceptanceDraft, acceptanceOverride };
}

// ---------------------------------------------------------------- binding to the branch head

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

/** Paths a commit after the reviewed SHA may touch without invalidating the review. */
export function isEvidencePath(path, featuresRel) {
  const p = path.split(sep).join('/');
  const root = featuresRel.split(sep).join('/').replace(/\/$/, '');
  if (!p.startsWith(`${root}/`)) return false;
  return /^FEAT-\d{3,}[^/]*\/(reviews\/[^/]+\.md|acceptance\.md)$/.test(p.slice(root.length + 1));
}

/** tickets.md with the State cell of every ticket row blanked: two versions that differ only in states compare equal. */
export function withoutStates(text) {
  return text
    .split('\n')
    .map((line) => {
      // A ticket row's State is its last cell; a task row's State is its fourth (Task | Covers | Test first | State | Issue).
      if (/^\|\s*FEAT-\d{3,}-T\d{2,}\s*\|/.test(line)) return line.replace(/\|[^|]*\|\s*$/, '| |');
      if (/^\|\s*FEAT-\d{3,}-T\d{2,}-K\d{2,}\s*\|/.test(line)) {
        const cells = line.split('|');
        if (cells.length > 5) cells[4] = ' ';
        return cells.join('|');
      }
      return line;
    })
    .join('\n');
}

/** tickets.md without the build-time records: ticket States and the "#### Tasks" and "#### Reuse" sections build writes. */
export function withoutBuildRecords(text) {
  const out = [];
  let skipping = false;
  for (const line of withoutStates(text.replace(/<!--[\s\S]*?-->/g, '')).split('\n')) {
    if (/^#### (?:Tasks|Reuse)\s*$/.test(line)) skipping = true;
    else if (skipping && /^#{1,4} /.test(line)) skipping = false;
    if (!skipping) out.push(line);
  }
  return out.join('\n');
}

/** Item IDs a branch name declares, e.g. feat/FEAT-003-T02-reset → FEAT-003-T02. */
export function itemsInBranch(branch) {
  return [...new Set([...(branch ?? '').matchAll(/FEAT-\d{3,}(?:-T\d{2,})?/g)].map((m) => m[0]))];
}

/**
 * Walk from the latest record back to a full review. Every commit of the branch must lie in some reviewed range, every
 * delta must answer its predecessor's findings, and a range touching security or UI files must have checked that axis.
 */
function checkChain({ item, latest, records, git, mergeBase, config }) {
  const errors = [];
  const matcher = (globs) => {
    const res = globs.map(globToRegExp);
    return (p) => res.some((re) => re.test(p));
  };
  const isSecurity = matcher([...DEFAULT_SECURITY_PATHS, ...(config?.securityPaths ?? [])]);
  const uiGlob = matcher(config?.uiPaths ?? DEFAULT_UI_PATHS);
  const isUi = (p) => uiGlob(p) && !p.startsWith('docs/') && !/\.(?:test|spec|stories)\.[^/]+$|(?:^|\/)(?:__tests__|tests?)\//.test(p);
  const show = (list) => list.slice(0, 3).join(', ') + (list.length > 3 ? `, … (${list.length})` : '');
  const seen = new Set();
  for (let cur = latest; ; ) {
    seen.add(cur.name);
    const at = `${item}: ${cur.name}`;
    if (cur.rec.kind !== 'waiver') {
      if (cur.rec.format !== '2') {
        errors.push(`${at} has no "Format: 2": it predates the stricter record; run /sdlc:review ${item} assess again`);
        return errors;
      }
      const range = tryGit(git, 'diff', '--name-only', cur.rec.base, cur.rec.reviewed);
      if (range === null) {
        errors.push(`${at}: Base ${cur.rec.base?.slice(0, 7)} is not a commit in this repository`);
        return errors;
      }
      const files = range.split('\n').filter(Boolean);
      for (const [axis, hit, how] of [['security', files.filter(isSecurity), '/sdlc:security-review'], ['ui', files.filter(isUi), '/sdlc:browser-check']]) {
        if (hit.length && cur.rec.axes?.get(axis) !== 'checked') errors.push(`${at}: the reviewed range changes ${show(hit)}, so the ${axis} axis must be "checked" (${how})`);
      }
    }
    if (cur.rec.kind === 'full') {
      if (mergeBase && tryGit(git, 'merge-base', '--is-ancestor', cur.rec.base, mergeBase) === null) errors.push(`${at}: a full review starts at the merge base ${mergeBase.slice(0, 7)} or earlier; Base ${cur.rec.base.slice(0, 7)} leaves commits unreviewed`);
      return errors;
    }
    const prev = records.find((r) => r.rec.reviewed === cur.rec.base && !seen.has(r.name));
    if (!prev) {
      errors.push(`${at} is a ${cur.rec.kind} from ${cur.rec.base?.slice(0, 7)}, which no earlier review record covers; its Base must be the SHA the previous record reviewed`);
      return errors;
    }
    if (cur.rec.kind === 'delta') {
      const missing = (prev.rec.findings ?? []).filter((f) => !f.startsWith('D') && !cur.rec.previous?.has(f));
      if (missing.length) errors.push(`${at}: "Previous findings" does not say what became of ${missing.join(', ')} from ${prev.name}`);
    } else if (prev.rec.verdict !== 'ready for PR') errors.push(`${at}: a waiver cannot follow "changes required" (${prev.name}); run a delta review of the fixes`);
    cur = prev;
  }
}

/**
 * The latest review of every item the branch carries must say "ready for PR" and be bound to the head:
 * its Reviewed SHA is an ancestor of head, nothing in it contradicts that verdict, and commits since then change no
 * code (codeFolders). Anything else changed after the review (a typo, a document fix, a setting) only warns.
 * Items come from the branch name and from review records the branch adds or changes.
 */
export function checkReviewBinding({ root, featuresRel, head, base, branch, git = makeGit(root) }) {
  const errors = [];
  const warnings = [];
  const info = [];
  const headSha = tryGit(git, 'rev-parse', '--verify', `${head}^{commit}`);
  if (!headSha) return { errors: [`head ${head} is not a commit in this repository`], warnings, info };

  const featuresAbs = join(root, featuresRel);
  const folders = existsSync(featuresAbs) ? featureDirs(featuresAbs) : [];
  const folderOf = new Map(folders.map((d) => [basename(d).match(/^FEAT-\d{3,}/)?.[0], d]));

  // Documentation branches (docs/product, docs/architecture, docs/FEAT-NNN-<slug>, docs/accept-FEAT-NNN) carry no built
  // item, so their names select no review; in exchange they may change no code. Other files outside docs/ only warn.
  const docsBranch = /^docs\//.test(branch ?? '');
  const items = new Set(docsBranch ? [] : itemsInBranch(branch));
  const mergeBase = base ? tryGit(git, 'merge-base', base, headSha) : null;
  // Read at the merge base: a PR cannot loosen the rules it is checked against.
  const config = configAt(git, mergeBase ?? headSha);
  const isCode = codeMatcher(config, tryGit(git, 'show', `${mergeBase ?? headSha}:AGENTS.md`) ?? '');
  const list = (files) => files.slice(0, 5).join(', ') + (files.length > 5 ? `, … (${files.length})` : '');
  if (base) {
    const mb = mergeBase;
    if (!mb) errors.push(`cannot find a merge base of ${base} and head; fetch full history (fetch-depth: 0)`);
    else {
      if (docsBranch) {
        const outside = git('diff', '--name-only', mb, headSha).split('\n').filter((p) => p && !p.startsWith('docs/') && !p.startsWith(`${featuresRel.replace(/\/$/, '')}/`));
        const code = outside.filter(isCode);
        if (code.length) errors.push(`docs branch ${branch} changes code: ${list(code)}; code goes on an item branch <type>/<ITEM-ID>-<slug> with a review`);
        if (outside.length > code.length) warnings.push(`docs branch ${branch} also changes ${list(outside.filter((p) => !isCode(p)))} outside docs/`);
      }
      const changed = git('diff', '--name-only', mb, headSha, '--', featuresRel).split('\n').filter(Boolean);
      for (const path of changed) {
        if (!/\/reviews\/[^/]+\.md$/.test(path) || !existsSync(join(root, path))) continue;
        const item = parseHeader(readFileSync(join(root, path), 'utf8')).item;
        if (item && ITEM_RE.test(item)) items.add(item);
      }
    }
  }
  // A branch that names only the feature carries the tickets its review records name.
  for (const item of [...items]) if (!item.includes('-T') && [...items].some((i) => i.startsWith(`${item}-T`))) items.delete(item);
  if (items.size === 0) {
    info.push(docsBranch ? `docs branch ${branch}: review binding not required` : 'no FEAT item in the branch name or its review records: review binding not required (lane A)');
    return { errors, warnings, info };
  }

  for (const item of [...items].sort()) {
    const feat = item.match(ITEM_RE)[1];
    const dir = folderOf.get(feat);
    if (!dir) {
      errors.push(`${item}: branch names the item but ${featuresRel}/${feat}-*/ does not exist`);
      continue;
    }
    const reviewDir = join(dir, 'reviews');
    const candidates = [];
    if (existsSync(reviewDir)) {
      for (const name of readdirSync(reviewDir).filter((n) => n.endsWith('.md'))) {
        const text = readFileSync(join(reviewDir, name), 'utf8');
        const h = parseHeader(text);
        if (h.item !== item || !SHA_RE.test(h.reviewed ?? '')) continue;
        if (tryGit(git, 'merge-base', '--is-ancestor', h.reviewed, headSha) === null) continue;
        const distance = Number(git('rev-list', '--count', `${h.reviewed}..${headSha}`));
        candidates.push({ name, h, distance, rec: checkReview(name, text, null).record });
      }
    }
    if (candidates.length === 0) {
      errors.push(`${item}: no review record whose Reviewed SHA is an ancestor of head; run /sdlc:review ${item} assess (a rebase after review needs a new review)`);
      continue;
    }
    // Closest to head wins; on the same SHA, the later confirmation, then the later file name.
    candidates.sort((a, b) => a.distance - b.distance || (b.h.confirmed ?? '').localeCompare(a.h.confirmed ?? '') || b.name.localeCompare(a.name));
    const latest = candidates[0];
    const rel = relative(root, join(reviewDir, latest.name));
    if (latest.h.verdict !== 'ready for PR') {
      errors.push(`${item}: latest review ${rel} says "${latest.h.verdict}"; fix and review again`);
      continue;
    }
    const after = git('diff', '--name-only', latest.h.reviewed, headSha).split('\n').filter(Boolean);
    // A ticket's State may change after review (review → IN-REVIEW, ship pr → DONE); nothing else in tickets.md.
    const stateOnly = (p) => {
      if (!/\/FEAT-\d{3,}[^/]*\/tickets\.md$/.test(p)) return false;
      const before = tryGit(git, 'show', `${latest.h.reviewed}:${p}`);
      const now = tryGit(git, 'show', `${headSha}:${p}`);
      return before !== null && now !== null && withoutStates(before) === withoutStates(now);
    };
    const unreviewed = after.filter((p) => !isEvidencePath(p, featuresRel) && !stateOnly(p));
    const code = unreviewed.filter(isCode);
    if (unreviewed.length > code.length) {
      warnings.push(`${item}: changed after the reviewed SHA ${latest.h.reviewed.slice(0, 7)}: ${list(unreviewed.filter((p) => !isCode(p)))}; review it again if it changes what was agreed`);
    }
    if (code.length) {
      errors.push(`${item}: commits after the reviewed SHA ${latest.h.reviewed.slice(0, 7)} change code: ${list(code)}; run a delta review or record an owner waiver`);
      continue;
    }
    const chain = [...latest.rec.contradictions, ...checkChain({ item, latest, records: candidates, git, mergeBase, config })];
    if (chain.length) {
      errors.push(...chain);
      continue;
    }
    info.push(`${item}: ${rel} (${latest.h.kind}, ready for PR) is bound to head ${headSha.slice(0, 7)}`);
  }
  return { errors, warnings, info };
}

/**
 * On a branch named after an item (feat/FEAT-003-T02-…, docs/FEAT-003-…, docs/accept-FEAT-003), every commit
 * the branch adds (merge commits excepted) ends its subject with "[<item>]", so history maps to work items.
 * Only a warning: a pushed subject cannot be corrected without rewriting history.
 */
export function checkCommitSubjects({ root, head, base, branch, git = makeGit(root) }) {
  const warnings = [];
  const items = itemsInBranch(branch);
  if (items.length !== 1 || !base) return { warnings };
  const item = items[0];
  const headSha = tryGit(git, 'rev-parse', '--verify', `${head}^{commit}`);
  const mb = headSha && tryGit(git, 'merge-base', base, headSha);
  if (!mb) return { warnings };
  const log = git('log', '--no-merges', '--format=%h %s', `${mb}..${headSha}`).split('\n').filter(Boolean);
  const bad = log.filter((l) => !l.trimEnd().endsWith(`[${item}]`));
  if (bad.length) {
    const shown = bad.slice(0, 5).join('; ') + (bad.length > 5 ? `; … (${bad.length})` : '');
    warnings.push(`commit subjects on ${branch} should end with [${item}] (Git Publication §2): ${shown}`);
  }
  return { warnings };
}

// ---------------------------------------------------------------- CLI

export function main(argv, env = process.env) {
  const opts = { base: env.SDLC_BASE_SHA || undefined, head: env.SDLC_HEAD_SHA || undefined, branch: env.SDLC_HEAD_REF || undefined };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i].match(/^--(base|head|branch)$/);
    if (flag) {
      opts[flag[1]] = argv[++i];
      if (!opts[flag[1]]) return usage();
    } else if (argv[i].startsWith('-')) return usage();
    else pos.push(argv[i]);
  }
  if (pos.length < 1 || pos.length > 2) return usage();
  const [root, featuresRel = featuresRoot(root, env).path] = pos;
  const featuresAbs = join(root, featuresRel);
  for (const dir of existsSync(featuresAbs) ? featureDirs(featuresAbs) : []) {
    const { model } = checkFeature(dir);
    const { errors, warnings } = checkFeatureEvidence(dir, model);
    for (const e of errors) console.log(`WARN  ${basename(dir)}: ${e}`);
    for (const w of warnings) console.log(`WARN  ${basename(dir)}: ${w}`);
  }
  if (opts.head) {
    const { errors, warnings, info } = checkReviewBinding({ root, featuresRel, ...opts });
    for (const e of errors) console.log(`WARN  review binding: ${e}`);
    for (const w of warnings) console.log(`WARN  review binding: ${w}`);
    for (const i of info) console.log(`INFO  review binding: ${i}`);
  }
  console.log('OK    evidence checked');
  return 0;
}

function usage() {
  console.error('usage: check-evidence.mjs [--base <rev>] [--head <rev>] [--branch <name>] <project-root> [features-root]');
  return 2;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = main(process.argv.slice(2));
}
