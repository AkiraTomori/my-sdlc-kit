#!/usr/bin/env node
// Check the declared state of every ticket (tickets.md) against the evidence on disk, and derive each
// feature's stage. A declared state is a claim: DONE needs a "ready for PR" review record, a started
// ticket needs an approved design, approved tickets and DONE dependencies, an accepted feature needs
// every ticket DONE or CANCELLED.
// Usage: node check-status.mjs <project-root> [features-root]
// Exit code 1 when any error is found. No dependencies; Node >= 18.

import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { featuresRoot } from './config.mjs';
import { checkFeature, featureDirs, parseStatus } from './check-spec.mjs';
import { checkFeatureEvidence, table, tableRows } from './check-evidence.mjs';

export const METHODS = ['test-first', 'test-after', 'manual'];

/**
 * design.md §10: each test row names its method. test-first is the default; test-after and manual carry the
 * approved reason, and manual also names its verifier ("verifier: <person>").
 */
export function checkTestMethods(design, approved) {
  const out = [];
  const { header, rows } = table(design, 'Test strategy and budget');
  if (!rows.length) return out;
  const m = header.findIndex((c) => c.startsWith('method'));
  const r = header.findIndex((c) => c.startsWith('why') || c.startsWith('reason'));
  if (m === -1) return ['design.md: §10 table has no Method column (test-first, test-after or manual per row)'];
  for (const row of rows) {
    const what = row[0] || '(row)';
    const method = row[m] ?? '';
    const reason = r === -1 ? '' : row[r] ?? '';
    if (!METHODS.includes(method)) out.push(`design.md: §10 "${what}" method "${method}" must be one of ${METHODS.join(', ')}`);
    else if (method !== 'test-first' && (!reason || reason === '—' || reason === '-' || reason.includes('<'))) out.push(`design.md: §10 "${what}" is ${method} without the approved reason`);
    else if (method === 'manual' && !/verifier:\s*\S/i.test(reason)) out.push(`design.md: §10 "${what}" is manual but names no "verifier:"`);
  }
  return out;
}

export const REUSE_DECISIONS = ['reuse', 'extend', 'new'];

/**
 * A reuse table: design.md §14 (decided before approval) or a ticket's "#### Reuse" (build prepare). Every need says
 * whether existing code is reused, extended or not enough. `where` prefixes the messages. "None: <reason>" replaces
 * the table when the change needs no code to build on. Paths are not resolved: later work may move them.
 */
export function checkReuse(text, title, where) {
  const { header, rows } = table(text, title);
  if (!rows.length) {
    const body = text.split(new RegExp(`^#{2,4} (?:\\d+\\. )?${title}\\s*$`, 'm'))[1]?.split(/^#{1,4} /m)[0] ?? '';
    return /^None: *[^\s<]/m.test(body) ? [] : [`${where} has no rows; list each need, or write "None: <reason>"`];
  }
  const col = (name) => header.findIndex((c) => c.startsWith(name));
  const [d, e, w] = [col('decision'), col('existing'), col('why')];
  if (d === -1 || e === -1 || w === -1) return [`${where} needs the columns Need, Decision, Existing code, Why`];
  const out = [];
  const empty = (c) => !c || c === '—' || c === '-' || c.includes('<');
  for (const row of rows) {
    const need = row[0] || '(row)';
    if (!REUSE_DECISIONS.includes(row[d])) out.push(`${where} "${need}" decision "${row[d] ?? ''}" must be one of ${REUSE_DECISIONS.join(', ')}`);
    else if (row[d] === 'new' && empty(row[w])) out.push(`${where} "${need}" is new without a reason (what was searched, and why the closest existing code does not fit)`);
    else if (row[d] !== 'new' && !/`[^`<]+`/.test(row[e] ?? '')) out.push(`${where} "${need}" is ${row[d]} but names no existing code in backticks`);
  }
  return out;
}

export const STATES = ['READY', 'BLOCKED', 'IN-PROGRESS', 'IN-REVIEW', 'DONE', 'CANCELLED'];
export const TASK_STATES = ['TODO', 'IN-REVIEW', 'DONE', 'CANCELLED'];

/**
 * The tasks of one ticket: the "#### Tasks" table build prepare writes into its details. Columns by header:
 * Task, Covers, Test first, State, and (github tracker) Issue.
 * Returns { found, tasks: [{ id, acs, covers, test, state, issue }] }; issue is the number or null.
 */
export function parseTasks(ticketsText, id) {
  const details = ticketDetails(ticketsText, id).replace(/<!--[\s\S]*?-->/g, '');
  if (!/^#### Tasks\s*$/m.test(details)) return { found: false, tasks: [] };
  const { header, rows } = table(details, 'Tasks');
  const at = (row, name, fallback) => {
    const i = header.findIndex((h) => h.startsWith(name));
    return row[i >= 0 ? i : fallback];
  };
  return {
    found: true,
    tasks: rows.map((row) => {
      const covers = at(row, 'covers', 1);
      const issue = header.some((h) => h.startsWith('issue')) ? at(row, 'issue', -1) : undefined;
      return { id: at(row, 'task', 0), acs: ids(covers, /\bAC-\d{3,}\b/g), covers, test: at(row, 'test', 2), state: canonicalState(at(row, 'state', 3)), issue: issue === undefined ? null : issue };
    }),
  };
}

/** Task rules for one ticket: IDs, states, coverage of the ticket's ACs, and a test (or method) per task. */
function checkTasks(ticketsText, t, reopened, reviewedReady) {
  const errors = [];
  const warnings = [];
  const { found, tasks } = parseTasks(ticketsText, t.id);
  const where = `tickets.md: ${t.id}`;
  if (found && tasks.length === 0) errors.push(`${where} has a Tasks section with no rows`);
  const seen = new Set();
  for (const k of tasks) {
    if (!new RegExp(`^${t.id}-K\\d{2,}$`).test(k.id ?? '')) errors.push(`${where}: task "${k.id}" must be ${t.id}-KNN`);
    if (seen.has(k.id)) errors.push(`${where}: duplicate task ${k.id}`);
    seen.add(k.id);
    if (!TASK_STATES.includes(k.state)) errors.push(`${where}: task ${k.id} state "${k.state}" must be one of ${TASK_STATES.join(', ')}`);
    for (const ac of k.acs) if (!t.acs.includes(ac)) errors.push(`${where}: task ${k.id} covers ${ac}, which is not an AC of the ticket`);
    if (k.issue && !/^#\d+$/.test(k.issue)) errors.push(`${where}: task ${k.id} Issue must be "#N" (got "${k.issue}")`);
    // A task is built to IN-REVIEW; only the ticket's "ready for PR" review makes it DONE.
    if (k.state === 'DONE' && !reviewedReady) errors.push(`${where}: task ${k.id} is DONE but the ticket has no review record with "ready for PR"; a built task is IN-REVIEW until the ticket's review passes`);
    if (!k.test || k.test === '—' || k.test === '-' || k.test.includes('<')) errors.push(`${where}: task ${k.id} names no test (the failing test it starts from, or "manual: <verifier>" / "test-after: <reason>" as design §10 allows)`);
  }
  const live = tasks.filter((k) => k.state !== 'CANCELLED');
  if (tasks.length) for (const ac of t.acs) if (!live.some((k) => k.acs.includes(ac))) errors.push(`${where}: ${ac} is covered by no task that is not CANCELLED`);
  if (t.state === 'IN-REVIEW' || t.state === 'DONE') {
    // Under review a fix may be an open task (changes required → build run); it must be DONE before the ticket is.
    const open = t.state === 'DONE' ? live.filter((k) => k.state !== 'DONE') : [];
    if (open.length) errors.push(`${where} is ${t.state} but task${open.length > 1 ? 's' : ''} ${open.map((k) => `${k.id} (${k.state})`).join(', ')} not DONE`);
    if (!tasks.length && !t.repairs && !reopened) (t.state === 'DONE' ? warnings : errors).push(`${where} is ${t.state} without a "#### Tasks" table (build prepare writes the ticket's tasks)`);
  }
  const details = ticketDetails(ticketsText, t.id).replace(/<!--[\s\S]*?-->/g, '');
  if (/^#### Reuse\s*$/m.test(details)) errors.push(...checkReuse(details, 'Reuse', `${where} Reuse`));
  else if (tasks.length && (t.state === 'IN-PROGRESS' || t.state === 'IN-REVIEW')) warnings.push(`${where} is ${t.state} without a "#### Reuse" table (build prepare writes it; the review checks the diff against it)`);
  if (tasks.length && (t.state === 'READY' || t.state === 'BLOCKED')) warnings.push(`${where} has tasks but is ${t.state}; build prepare sets it IN-PROGRESS with them`);
  return { errors, warnings };
}
const STARTED = new Set(['IN-PROGRESS', 'IN-REVIEW', 'DONE']);
const TICKET_RE = /^(FEAT-\d{3,})-T\d{2,}$/;
/** A State as people type it ("Done", "in progress") in its canonical form. */
const canonicalState = (s) => s?.replace(/[`*]/g, '').trim().toUpperCase().replace(/[\s_]+/g, '-');
const ids = (cell, re) => [...(cell ?? '').matchAll(re)].map((m) => m[0]);

/** Rows of the tickets table: { id, title, acs, deps, state }. */
export function parseTickets(text) {
  return tableRows(text, 'Tickets').map(([id, title, acs, deps, state]) => ({
    id,
    title,
    acs: ids(acs, /\bAC-\d{3,}\b/g),
    deps: ids(deps, /\bFEAT-\d{3,}-T\d{2,}\b/g),
    state: canonicalState(state),
  }));
}

/** "APPROVED YYYY-MM-DD" in the design header (first lines before the first section). */
export function designApproved(text) {
  return designApprovalDate(text) !== null;
}

export function designApprovalDate(text) {
  const header = text.split(/^## /m)[0];
  return header.match(/\bAPPROVED\s+(\d{4}-\d{2}-\d{2})\b/i)?.[1] ?? null;
}

function cycles(tickets) {
  const deps = new Map(tickets.map((t) => [t.id, t.deps]));
  const state = new Map();
  const found = [];
  const visit = (id, path) => {
    if (state.get(id) === 'done') return;
    if (state.get(id) === 'open') {
      found.push([...path.slice(path.indexOf(id)), id].join(' → '));
      return;
    }
    state.set(id, 'open');
    for (const d of deps.get(id) ?? []) if (deps.has(d)) visit(d, [...path, id]);
    state.set(id, 'done');
  };
  for (const t of tickets) visit(t.id, []);
  return found;
}

/**
 * Check one feature's tickets against its evidence. `model` is check-spec's ID model; `evidence` is
 * check-evidence's result for the folder. Also returns the feature's derived stage.
 */
export function checkFeatureStatus(dir, model, evidence, { environmentPresent } = {}) {
  const errors = [];
  const warnings = [];
  const info = [];
  const read = (f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : null);
  const design = read('design.md');
  const approvedDesign = design !== null && designApproved(design);
  if (design !== null) (approvedDesign ? errors : warnings).push(...checkTestMethods(design, approvedDesign));
  // §13 Exposure boundary (added after earlier designs were frozen, so a missing section only warns).
  if (design !== null && !/^## 13\. Exposure boundary/m.test(design)) warnings.push('design.md: no "## 13. Exposure boundary": say how merged work stays away from users until release, or why it needs nothing');
  // §14 Existing code (also added later: a missing section only warns, a written one must be complete once approved).
  if (design !== null) {
    if (!/^## 14\. Existing code\s*$/m.test(design)) warnings.push('design.md: no "## 14. Existing code": say what the slice reuses, extends or writes new, and why');
    else (approvedDesign ? errors : warnings).push(...checkReuse(design.replace(/<!--[\s\S]*?-->/g, ''), 'Existing code', 'design.md: §14'));
  }
  const ticketsText = read('tickets.md');
  const reviews = evidence?.reviews ?? [];
  // Freshness inside the feature: a layer approved before what it builds on was last approved only warns; the owner
  // decides whether it needs another look.
  const designDate = design !== null ? designApprovalDate(design) : null;
  if (designDate) {
    for (const f of ['spec.md', 'api.md', 'data-impact.md', 'ui.md']) {
      const t = read(f);
      const st = t !== null ? parseStatus(t) : null;
      if (st?.kind === 'approved' && st.date > designDate) warnings.push(`design.md: APPROVED ${designDate}, before ${f} was approved (${st.date}); check that the design still holds`);
    }
  }
  const ticketsStatus = ticketsText !== null ? parseStatus(ticketsText) : null;
  if (designDate && ticketsStatus?.kind === 'approved' && ticketsStatus.date < designDate) warnings.push(`tickets.md: approved ${ticketsStatus.date}, before design.md was APPROVED (${designDate}); check that the breakdown still holds`);
  const readyReview = (item) => reviews.some((r) => r.item === item && r.verdict === 'ready for PR');

  let tickets = [];
  if (ticketsText !== null) {
    const st = parseStatus(ticketsText);
    if (st.kind === 'missing' || st.kind === 'invalid') errors.push('tickets.md: Status must be "Draft" or "Approved YYYY-MM-DD (owner)"');
    tickets = parseTickets(ticketsText);
    if (tickets.length === 0) errors.push('tickets.md: "## 1. Tickets" table has no rows');
    const byId = new Map();
    for (const t of tickets) {
      const m = t.id?.match(TICKET_RE);
      if (!m) errors.push(`tickets.md: "${t.id}" is not a FEAT-NNN-TNN ticket ID`);
      else if (model?.featId && m[1] !== model.featId) errors.push(`tickets.md: ${t.id} is not in ${model.featId}`);
      if (byId.has(t.id)) errors.push(`tickets.md: duplicate ticket ${t.id}`);
      byId.set(t.id, t);
      if (!STATES.includes(t.state)) errors.push(`tickets.md: ${t.id} state "${t.state}" must be one of ${STATES.join(', ')}`);
    }
    for (const c of cycles(tickets)) errors.push(`tickets.md: dependency cycle ${c}`);

    // Details lines: Added (a ticket approved after the breakdown), Repairs (fixes a failed post-merge check).
    for (const t of tickets) {
      const details = ticketDetails(ticketsText, t.id);
      t.added = /^- \*\*Added:\*\*\s*\d{4}-\d{2}-\d{2} \(.+?\)/m.test(details);
      t.overrides = ticketOverrides(ticketsText, t.id);
      for (const bad of malformedOverrides(ticketsText, t.id)) errors.push(`tickets.md: ${t.id} override must read "- **Override:** <UTC time>Z allow-work (<owner>): <reason>; conditions: <IDs>" (got: ${bad.slice(0, 80)})`);
      t.cancelled = details.match(/^- \*\*Cancelled:\*\*\s*\d{4}-\d{2}-\d{2} \(.+?\):.*?(?:replaced by (FEAT-\d{3,}-T\d{2,}))?\s*$/m);
      t.repairs = details.match(/^- \*\*Repairs:\*\*\s*(FEAT-\d{3,}(?:-T\d{2,})?)\b/m)?.[1];
    }
    for (const t of tickets.filter((x) => x.repairs)) {
      if (!t.added) errors.push(`tickets.md: repair ${t.id} needs an "- **Added:** YYYY-MM-DD (owner): reason" line (repairs are added after approval)`);
      const target = byId.get(t.repairs);
      if (t.repairs !== model?.featId && !target) errors.push(`tickets.md: ${t.id} repairs ${t.repairs}, which is not this feature or one of its tickets`);
      const open = t.state !== 'DONE' && t.state !== 'CANCELLED';
      if (open && target?.state === 'DONE') errors.push(`tickets.md: ${t.repairs} is DONE while its repair ${t.id} is ${t.state}; set it to IN-REVIEW until the repair is DONE`);
    }

    // AC ownership: every active AC in exactly one live delivery ticket. Repair tickets re-verify ACs and own none.
    const delivery = tickets.filter((t) => !t.repairs);
    const owner = new Map();
    for (const t of tickets) {
      for (const ac of t.acs) {
        if (model && !model.allAc.has(ac)) errors.push(`tickets.md: ${t.id} cites ${ac}, which is not in spec.md`);
        if (t.state === 'CANCELLED' || t.repairs) continue;
        if (owner.has(ac)) errors.push(`tickets.md: ${ac} is in both ${owner.get(ac)} and ${t.id}`);
        owner.set(ac, t.id);
      }
    }
    if (delivery.length) for (const ac of model?.activeAc ?? []) if (!owner.has(ac)) errors.push(`tickets.md: ${ac} is in no ticket that is not CANCELLED`);

    // Declared state against evidence.
    const approvedTickets = st.kind === 'approved';
    // A ticket reopened for a repair does not invalidate work that started while it was DONE.
    const underRepair = new Set(tickets.filter((x) => x.repairs && x.state !== 'DONE' && x.state !== 'CANCELLED').map((x) => x.repairs));
    for (const t of tickets) {
      const tk = checkTasks(ticketsText, t, underRepair.has(t.id), readyReview(t.id));
      errors.push(...tk.errors);
      warnings.push(...tk.warnings);
      const missing = [];
      for (const d of t.deps) {
        if (d === t.id) errors.push(`tickets.md: ${t.id} depends on itself`);
        else if (!byId.has(d)) errors.push(`tickets.md: ${t.id} depends on ${d}, which is not a ticket of this feature`);
        else if (byId.get(d).state !== 'DONE' && !(STARTED.has(t.state) && underRepair.has(d))) missing.push(`${d} (${byId.get(d).state})`);
      }
      // OVERRIDE <ID> allow-work: the owner let this ticket start although the named dependencies are not DONE.
      const allowed = t.overrides.filter((o) => o.action === 'allow-work').map((o) => o.text).join(' ');
      const unwaived = missing.filter((m) => !allowed.includes(m.split(' ')[0]));
      if (unwaived.length < missing.length) info.push(`${t.id} proceeds under allow-work override despite ${missing.filter((m) => !unwaived.includes(m)).join(', ')}`);
      missing.splice(0, missing.length, ...unwaived);
      if (t.state === 'READY' && missing.length) errors.push(`tickets.md: ${t.id} is READY but depends on ${missing.join(', ')}; it is BLOCKED`);
      if (t.state === 'BLOCKED' && t.deps.length && !missing.length) warnings.push(`tickets.md: ${t.id} is BLOCKED but every dependency is DONE; it is READY`);
      if (STARTED.has(t.state)) {
        if (missing.length) errors.push(`tickets.md: ${t.id} is ${t.state} but depends on ${missing.join(', ')}`);
        if (!approvedTickets) errors.push(`tickets.md: ${t.id} is ${t.state} but the ticket breakdown is not Approved`);
        if (!approvedDesign) errors.push(`tickets.md: ${t.id} is ${t.state} but design.md is not APPROVED`);
        if (environmentPresent === false) errors.push(`tickets.md: ${t.id} is ${t.state} but there is no docs/environment.md (scaffold)`);
      }
      if (t.state === 'DONE' && !readyReview(t.id)) errors.push(`tickets.md: ${t.id} is DONE but has no review record with "ready for PR"`);
      if (t.state === 'CANCELLED' && !t.cancelled) {
        errors.push(`tickets.md: ${t.id} is CANCELLED without a "- **Cancelled:** YYYY-MM-DD (owner): reason" line in its details`);
      }
      if (t.cancelled && t.state !== 'CANCELLED') errors.push(`tickets.md: ${t.id} has a Cancelled line but its State is ${t.state}`);
      const replacement = t.cancelled?.[1];
      if (replacement && !byId.has(replacement)) errors.push(`tickets.md: ${t.id} is replaced by ${replacement}, which is not a ticket of this feature`);
    }
  }

  // Every feature is built as tickets. A feature-level review or acceptance without tickets.md is only
  // tolerated on a feature accepted before this rule (it is never edited afterwards).
  const legacy = Boolean(evidence?.accepted);
  for (const r of reviews) {
    if (r.item && model?.featId && r.item === model.featId) (legacy ? warnings : errors).push(`reviews/${r.file}: reviews are per ticket (${model.featId}-TNN); a feature-level review is kept only on a feature accepted before tickets were required`);
  }
  if (ticketsText === null && legacy) warnings.push('accepted without tickets.md (a single-slice feature from before tickets were required)');
  if (ticketsText === null && evidence?.acceptanceDraft) errors.push('acceptance.md is written but there is no tickets.md: every feature is built as tickets');

  // Review records name real tickets, and a full ticket review lists the ticket's ACs.
  const ticketIds = new Map(tickets.map((t) => [t.id, t]));
  for (const r of reviews) {
    if (!r.item || !TICKET_RE.test(r.item)) continue;
    const t = ticketIds.get(r.item);
    if (!t) {
      errors.push(`reviews/${r.file}: ${r.item} is not a ticket in tickets.md`);
      continue;
    }
    if (r.kind === 'full' && r.listed) {
      for (const ac of t.acs) if (!r.listed.has(ac)) errors.push(`reviews/${r.file}: full review of ${r.item} does not list ${ac}`);
    }
  }

  if (evidence?.accepted) {
    // OVERRIDE FEAT-NNN accept-incomplete may name tickets accepted as unfinished.
    const waived = evidence.acceptanceOverride ?? '';
    // A repair opened after acceptance (a failed post-merge check or release) and the ticket it reopened do not
    // un-accept the feature; the repair still has to reach DONE, and its target with it.
    const openRepairs = tickets.filter((t) => t.repairs && t.state !== 'DONE' && t.state !== 'CANCELLED');
    const repairing = new Set(openRepairs.flatMap((t) => [t.id, t.repairs]));
    const open = tickets.filter((t) => t.state !== 'DONE' && t.state !== 'CANCELLED' && !waived.includes(t.id) && !repairing.has(t.id));
    if (openRepairs.length) info.push(`accepted feature has open repairs: ${openRepairs.map((t) => `${t.id} → ${t.repairs}`).join(', ')}`);
    if (open.length) errors.push(`acceptance.md: Approved but ${open.map((t) => `${t.id} (${t.state})`).join(', ')} not DONE or CANCELLED`);
  }

  // Derived stage: what the evidence says, independent of any declaration.
  let stage;
  if (evidence?.accepted) stage = 'accepted';
  else if (evidence?.acceptanceDraft) stage = 'accepting';
  else if (tickets.length && tickets.every((t) => t.state === 'DONE' || t.state === 'CANCELLED')) stage = 'built (ready to accept)';
  else if (approvedDesign && tickets.length && ticketsStatus?.kind === 'approved') stage = `building (${tickets.filter((t) => t.state === 'DONE').length}/${tickets.filter((t) => t.state !== 'CANCELLED').length} tickets DONE)`;
  else if (approvedDesign) stage = 'ticketing';
  else if (design !== null) stage = 'planning';
  else if (model?.specStatus?.kind === 'approved') stage = 'specified';
  else stage = 'specifying';
  info.push(`stage: ${stage}`);
  return { errors, warnings, info, stage, tickets };
}

const OVERRIDE_RE = /^- \*\*Override:\*\*\s*(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?Z)\s+(allow-work|accept-incomplete)\s+\((.+?)\):\s*(.+)$/;

/** Override lines of one ticket: "- **Override:** <UTC>Z allow-work (<owner>): <reason>; conditions: …". */
export function ticketOverrides(text, id) {
  return ticketDetails(text, id)
    .split('\n')
    .map((l) => l.match(OVERRIDE_RE))
    .filter(Boolean)
    .map((m) => ({ time: m[1], action: m[2], owner: m[3], text: m[4] }));
}

/** Override lines that do not match the required form, so a typo never silently fails to apply. */
function malformedOverrides(text, id) {
  return ticketDetails(text, id).split('\n').filter((l) => /^- \*\*Override:\*\*/.test(l) && !OVERRIDE_RE.test(l));
}

export function ticketDetails(text, id) {
  const parts = text.split(/^### /m);
  const part = parts.find((p) => p.startsWith(`${id}:`) || p.startsWith(`${id} `));
  return part ?? '';
}

/**
 * Whether docs/environment.md exists (undefined when there is no docs/ at all). Its Status line does not matter here:
 * merging the scaffold PR is the owner's approval.
 */
export function environmentState(root) {
  const p = join(root, 'docs/environment.md');
  if (!existsSync(join(root, 'docs'))) return undefined;
  return existsSync(p);
}

export function main(argv, env = process.env) {
  if (argv.length < 1 || argv.length > 2 || argv.some((a) => a.startsWith('-'))) {
    console.error('usage: check-status.mjs <project-root> [features-root]');
    return 2;
  }
  const [root, featuresRel = featuresRoot(root, env).path] = argv;
  const featuresAbs = join(root, featuresRel);
  const environmentPresent = environmentState(root);
  let failed = false;
  for (const dir of existsSync(featuresAbs) ? featureDirs(featuresAbs) : []) {
    const { model } = checkFeature(dir);
    const evidence = model ? checkFeatureEvidence(dir, model) : undefined;
    const r = checkFeatureStatus(dir, model, evidence, { environmentPresent });
    const name = basename(dir);
    for (const e of r.errors) console.log(`ERROR ${name}: ${e}`);
    for (const w of r.warnings) console.log(`WARN  ${name}: ${w}`);
    console.log(`INFO  ${name}: stage ${r.stage}${r.tickets.length ? ` · ${r.tickets.map((t) => `${t.id} ${t.state}`).join(', ')}` : ''}`);
    failed ||= r.errors.length > 0;
  }
  return failed ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = main(process.argv.slice(2));
}
