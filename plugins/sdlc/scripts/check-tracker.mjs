#!/usr/bin/env node
// Compare the GitHub issues that mirror tickets with tickets.md, which stays the source of truth.
// Only for projects whose tracker is "github" (see references/trackers/github.md); a local tracker has
// nothing to compare. Reads issues with `gh` (authenticated); never writes.
//
// Usage: node check-tracker.mjs [--repo <owner/name>] <project-root> [features-root]
// For every ticket with an "- **Issue:** #N" line: the issue exists, its title starts with "<ID>: ", it has
// the label feature:<FEAT-NNN> and exactly one status:<state> label matching the ticket's State, and it is
// open while the ticket is open, closed as completed once DONE, closed as not planned once CANCELLED.
// Tickets of an approved breakdown without an Issue line are errors.
// Tasks (the ticket's "#### Tasks" table) are sub-issues of the ticket's issue: each task names its issue in the
// table's Issue column; that issue is a sub-issue of the ticket's, titled "<TASK-ID>: ", labelled feature:<FEAT-NNN>
// and status:todo|done|cancelled, open while TODO, closed as completed once DONE, as not planned once CANCELLED.
// A sub-issue titled "<TICKET-ID>-K…" that no task names is an error.
// Exit codes: 0 checked (differences are printed as warnings), 2 bad usage, 3 not checked (gh missing, unauthenticated, no access).

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { featuresRoot } from './config.mjs';
import { featureDirs, parseStatus } from './check-spec.mjs';
import { parseTasks, parseTickets, ticketDetails } from './check-status.mjs';

export class Blocked extends Error {}

/** The issue mapped to a ticket, from "- **Issue:** #N" in its details (null when none). */
export function issueOf(ticketsText, id) {
  const m = ticketDetails(ticketsText, id).match(/^- \*\*Issue:\*\*\s*#(\d+)\b/m);
  return m ? Number(m[1]) : null;
}

/** Expected GitHub state for a ticket State (or a task State: TODO, DONE, CANCELLED). */
export function expected(state) {
  if (state === 'DONE') return { open: false, reason: 'COMPLETED', label: 'status:done' };
  if (state === 'CANCELLED') return { open: false, reason: 'NOT_PLANNED', label: 'status:cancelled' };
  return { open: true, reason: null, label: `status:${String(state).toLowerCase()}` };
}

/** Compare one ticket with its issue ({ number, title, state, stateReason, labels: [{name}] }). */
export function compareIssue(ticket, featId, issue) {
  const errors = [];
  const warnings = [];
  const where = `${ticket.id} ↔ #${issue.number}`;
  if (!issue.title?.startsWith(`${ticket.id}: `)) errors.push(`${where}: title must start with "${ticket.id}: " (is "${issue.title}")`);
  const labels = (issue.labels ?? []).map((l) => l.name);
  const statusLabels = labels.filter((l) => l.startsWith('status:'));
  const want = expected(ticket.state);
  if (statusLabels.length !== 1) errors.push(`${where}: needs exactly one status: label (has ${statusLabels.join(', ') || 'none'})`);
  else if (statusLabels[0] !== want.label) errors.push(`${where}: label ${statusLabels[0]} but the ticket is ${ticket.state} (${want.label})`);
  if (!labels.includes(`feature:${featId}`)) errors.push(`${where}: missing label feature:${featId}`);
  const open = issue.state === 'OPEN';
  if (want.open && !open) errors.push(`${where}: issue is closed but the ticket is ${ticket.state}`);
  if (!want.open && open) {
    // DONE reaches the default branch at merge; the issue closes after the post-merge checks pass.
    if (ticket.state === 'DONE') warnings.push(`${where}: ticket is DONE but the issue is open; close it as completed once the post-merge checks pass`);
    else errors.push(`${where}: ticket is CANCELLED but the issue is open; close it as not planned`);
  }
  if (!want.open && !open && issue.stateReason !== want.reason) errors.push(`${where}: closed as ${issue.stateReason}, expected ${want.reason}`);
  return { errors, warnings };
}

/** Compare one task with its sub-issue. A DONE task closes with its last commit; there is no post-merge wait. */
export function compareTask(task, featId, issue) {
  const r = compareIssue(task, featId, issue);
  const where = `${task.id} ↔ #${issue.number}`;
  if (task.state === 'DONE' && issue.state === 'OPEN') {
    r.warnings = r.warnings.filter((w) => !w.startsWith(where));
    r.errors.push(`${where}: task is DONE but its sub-issue is open; close it as completed`);
  }
  return r;
}

/** REST sub-issue → the shape gh issue view --json returns. */
const normalize = (i) => ({ number: i.number, title: i.title, state: String(i.state).toUpperCase(), stateReason: i.state_reason ? String(i.state_reason).toUpperCase() : null, labels: i.labels ?? [] });

function makeSubIssues(root, repo) {
  return (number) => {
    try {
      const out = execFileSync('gh', ['api', '--paginate', `repos/${repo ?? '{owner}/{repo}'}/issues/${number}/sub_issues`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      return JSON.parse(out.replace(/\]\s*\[/g, ',')).map(normalize);
    } catch (err) {
      if (err.code === 'ENOENT') throw new Blocked('gh is not installed');
      throw new Blocked(`gh cannot read sub-issues of #${number} (${String(err.stderr ?? err.message).trim().split('\n')[0]})`);
    }
  };
}

function makeGh(root, repo) {
  return (number) => {
    try {
      const out = execFileSync('gh', ['issue', 'view', String(number), ...(repo ? ['--repo', repo] : []), '--json', 'number,title,state,stateReason,labels'], {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      return JSON.parse(out);
    } catch (err) {
      const msg = String(err.stderr ?? err.message);
      if (err.code === 'ENOENT') throw new Blocked('gh is not installed');
      if (/not found|Could not resolve to an issue/i.test(msg)) return null;
      throw new Blocked(`gh cannot read issues (${msg.trim().split('\n')[0]}); authenticate with gh auth login or pass --repo`);
    }
  };
}

/**
 * Check every feature's tickets against their issues. `view(number)` returns the issue or null;
 * `subIssues(number)` returns the sub-issues of an issue (needed only when a ticket has tasks).
 */
export function checkTracker(featuresAbs, view, subIssues) {
  const errors = [];
  const warnings = [];
  for (const dir of existsSync(featuresAbs) ? featureDirs(featuresAbs) : []) {
    const path = join(dir, 'tickets.md');
    if (!existsSync(path)) continue;
    const text = readFileSync(path, 'utf8');
    const featId = basename(dir).match(/^FEAT-\d{3,}/)?.[0];
    const approved = parseStatus(text).kind === 'approved';
    const seen = new Map();
    for (const t of parseTickets(text)) {
      const n = issueOf(text, t.id);
      if (n === null) {
        if (approved) errors.push(`${t.id}: approved ticket has no "- **Issue:** #N" line (publish it with /sdlc:plan ${featId} tickets)`);
        continue;
      }
      if (seen.has(n)) errors.push(`${t.id}: issue #${n} is already mapped to ${seen.get(n)}`);
      seen.set(n, t.id);
      const issue = view(n);
      if (!issue) {
        errors.push(`${t.id}: issue #${n} does not exist`);
        continue;
      }
      const r = compareIssue(t, featId, issue);
      errors.push(...r.errors);
      warnings.push(...r.warnings);

      const { tasks } = parseTasks(text, t.id);
      if (!tasks.length) continue;
      const children = new Map((subIssues ? subIssues(n) : []).map((c) => [c.number, c]));
      const named = new Set();
      for (const k of tasks) {
        const num = /^#\d+$/.test(k.issue ?? '') ? Number(k.issue.slice(1)) : null;
        if (num === null) {
          errors.push(`${k.id}: task has no Issue (#N) in the Tasks table; create it as a sub-issue of #${n}`);
          continue;
        }
        named.add(num);
        const child = children.get(num);
        if (!child) {
          errors.push(`${k.id}: #${num} is not a sub-issue of the ticket's issue #${n}`);
          continue;
        }
        const c = compareTask(k, featId, child);
        errors.push(...c.errors);
        warnings.push(...c.warnings);
      }
      for (const c of children.values()) {
        if (!named.has(c.number) && c.title?.startsWith(`${t.id}-K`)) errors.push(`${t.id}: sub-issue #${c.number} "${c.title}" is not a task in tickets.md`);
      }
    }
  }
  return { errors, warnings };
}

export function main(argv, { view, subIssues } = {}) {
  let repo;
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--repo') {
      repo = argv[++i];
      if (!repo) return usage();
    } else if (argv[i].startsWith('-')) return usage();
    else pos.push(argv[i]);
  }
  if (pos.length < 1 || pos.length > 2) return usage();
  const [root, featuresRel = featuresRoot(root).path] = pos;
  try {
    const { errors, warnings } = checkTracker(join(root, featuresRel), view ?? makeGh(root, repo), subIssues ?? makeSubIssues(root, repo));
    for (const e of errors) console.log(`WARN  ${e}`);
    for (const w of warnings) console.log(`WARN  ${w}`);
    if (!errors.length) console.log('OK    tracker matches tickets.md');
    return 0;
  } catch (err) {
    if (err instanceof Blocked) {
      console.log(`BLOCKED ${err.message}`);
      return 3;
    }
    throw err;
  }
}

function usage() {
  console.error('usage: check-tracker.mjs [--repo <owner/name>] <project-root> [features-root]');
  return 2;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = main(process.argv.slice(2));
}
