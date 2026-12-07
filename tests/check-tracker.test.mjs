import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkTracker, compareIssue, expected, issueOf, main } from '../plugins/sdlc/scripts/check-tracker.mjs';

const TICKETS = (t1 = 'DONE', t2 = 'IN-PROGRESS', issues = ['- **Issue:** #41', '- **Issue:** #42'], status = 'Approved 2026-12-05 (owner)') => `# FEAT-001 — Tickets

> **Status:** ${status}

## 1. Tickets

| Ticket | Title | ACs | Depends on | State |
|---|---|---|---|---|
| FEAT-001-T01 | Request a reset link | AC-001 | none | ${t1} |
| FEAT-001-T02 | Use the link once | AC-002 | FEAT-001-T01 | ${t2} |

## 2. Ticket details

### FEAT-001-T01: Request a reset link

${issues[0]}

### FEAT-001-T02: Use the link once

${issues[1]}
`;
const issue = (number, id, state, labels, extra = {}) => ({
  number,
  title: `${id}: title`,
  state: state === 'open' ? 'OPEN' : 'CLOSED',
  stateReason: state === 'done' ? 'COMPLETED' : state === 'cancelled' ? 'NOT_PLANNED' : null,
  labels: labels.map((name) => ({ name })),
  ...extra,
});
const GOOD = {
  41: issue(41, 'FEAT-001-T01', 'done', ['status:done', 'feature:FEAT-001']),
  42: issue(42, 'FEAT-001-T02', 'open', ['status:in-progress', 'feature:FEAT-001']),
};

function run(ticketsMd, issues = GOOD) {
  const root = mkdtempSync(join(tmpdir(), 'check-tracker-'));
  const dir = join(root, 'docs/features/FEAT-001-password-reset');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'tickets.md'), ticketsMd);
  try {
    return checkTracker(join(root, 'docs/features'), (n) => issues[n] ?? null);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
const has = (r, re) => r.errors.some((e) => re.test(e));

test('issues that match tickets.md pass', () => {
  assert.deepEqual(run(TICKETS()), { errors: [], warnings: [] });
  assert.equal(issueOf(TICKETS(), 'FEAT-001-T02'), 42);
  assert.deepEqual(expected('IN-REVIEW'), { open: true, reason: null, label: 'status:in-review' });
});

test('the status label must be the single one matching the State', () => {
  assert.ok(has(run(TICKETS(), { ...GOOD, 42: issue(42, 'FEAT-001-T02', 'open', ['status:ready', 'feature:FEAT-001']) }), /label status:ready but the ticket is IN-PROGRESS/));
  assert.ok(has(run(TICKETS(), { ...GOOD, 42: issue(42, 'FEAT-001-T02', 'open', ['status:ready', 'status:in-progress', 'feature:FEAT-001']) }), /exactly one status: label/));
  assert.ok(has(run(TICKETS(), { ...GOOD, 42: issue(42, 'FEAT-001-T02', 'open', ['status:in-progress']) }), /missing label feature:FEAT-001/));
});

test('open and closed states follow the ticket; DONE before the issue closes only warns', () => {
  const r = run(TICKETS(), { ...GOOD, 41: issue(41, 'FEAT-001-T01', 'open', ['status:done', 'feature:FEAT-001']) });
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => /close it as completed once the post-merge checks pass/.test(w)));
  assert.ok(has(run(TICKETS(), { ...GOOD, 42: issue(42, 'FEAT-001-T02', 'done', ['status:in-progress', 'feature:FEAT-001']) }), /issue is closed but the ticket is IN-PROGRESS/));
  assert.ok(has(run(TICKETS('CANCELLED'), { ...GOOD, 41: issue(41, 'FEAT-001-T01', 'done', ['status:cancelled', 'feature:FEAT-001']) }), /closed as COMPLETED, expected NOT_PLANNED/));
  assert.ok(has(run(TICKETS('CANCELLED'), { ...GOOD, 41: issue(41, 'FEAT-001-T01', 'open', ['status:cancelled', 'feature:FEAT-001']) }), /CANCELLED but the issue is open/));
});

test('titles, mappings and existence', () => {
  assert.ok(has(run(TICKETS(), { ...GOOD, 41: { ...GOOD[41], title: 'Request a reset link' } }), /title must start with "FEAT-001-T01: "/));
  assert.ok(has(run(TICKETS('DONE', 'IN-PROGRESS', ['- **Issue:** #41', '- **Issue:** #41'])), /#41 is already mapped to FEAT-001-T01/));
  assert.ok(has(run(TICKETS(), { 41: GOOD[41] }), /issue #42 does not exist/));
  assert.ok(has(run(TICKETS('DONE', 'IN-PROGRESS', ['- **Issue:** #41', ''])), /FEAT-001-T02: approved ticket has no "- \*\*Issue:\*\* #N"/));
  assert.deepEqual(run(TICKETS('READY', 'BLOCKED', ['', ''], 'Draft')).errors, [], 'a draft breakdown is not published yet');
});

test('the CLI is blocked, not failed, when gh cannot read issues', async () => {
  const { Blocked } = await import('../plugins/sdlc/scripts/check-tracker.mjs');
  const root = mkdtempSync(join(tmpdir(), 'check-tracker-cli-'));
  const dir = join(root, 'docs/features/FEAT-001-x');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'tickets.md'), TICKETS());
  const log = console.log;
  console.log = () => {};
  try {
    assert.equal(main([root], { view: () => { throw new Blocked('gh is not installed'); } }), 3);
    assert.equal(main([root], { view: (n) => GOOD[n] }), 0);
    assert.equal(main([]), 2);
  } finally {
    console.log = log;
    rmSync(root, { recursive: true, force: true });
  }
});

test('compareIssue reports each mismatch on its own', () => {
  const r = compareIssue({ id: 'FEAT-001-T02', state: 'IN-REVIEW' }, 'FEAT-001', issue(42, 'FEAT-001-T02', 'open', ['status:in-review', 'feature:FEAT-001']));
  assert.deepEqual(r, { errors: [], warnings: [] });
});

// ---- tasks as sub-issues of the ticket's issue
const TASKS = (rows) => `\n#### Tasks\n\n| Task | Covers | Test first | State | Issue |\n|---|---|---|---|---|\n${rows.join('\n')}\n`;
const withTasks = (rows) => TICKETS('DONE', 'IN-PROGRESS', ['- **Issue:** #41', `- **Issue:** #42\n${TASKS(rows)}`]);
const sub = (number, id, state, label) => issue(number, id, state, [label, 'feature:FEAT-001']);
function runTasks(md, children) {
  const root = mkdtempSync(join(tmpdir(), 'check-tracker-tasks-'));
  const dir = join(root, 'docs/features/FEAT-001-password-reset');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'tickets.md'), md);
  try {
    return checkTracker(join(root, 'docs/features'), (n) => GOOD[n] ?? null, (n) => (n === 42 ? children : []));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
const ROWS = ['| FEAT-001-T02-K01 | AC-002 | `a.test.ts` "x" | DONE | #51 |', '| FEAT-001-T02-K02 | AC-002 | `a.test.ts` "y" | TODO | #52 |'];
const KIDS = [sub(51, 'FEAT-001-T02-K01', 'done', 'status:done'), sub(52, 'FEAT-001-T02-K02', 'open', 'status:todo')];

test('tasks match their sub-issues of the ticket issue', () => {
  assert.deepEqual(runTasks(withTasks(ROWS), KIDS), { errors: [], warnings: [] });
});

test('a task needs an Issue that is a sub-issue of its ticket, in the same state', () => {
  assert.ok(has(runTasks(withTasks([ROWS[0].replace('| #51 |', '|  |'), ROWS[1]]), KIDS), /FEAT-001-T02-K01: task has no Issue \(#N\)/));
  assert.ok(has(runTasks(withTasks(ROWS), [KIDS[1]]), /#51 is not a sub-issue of the ticket's issue #42/));
  assert.ok(has(runTasks(withTasks(ROWS), [sub(51, 'FEAT-001-T02-K01', 'open', 'status:done'), KIDS[1]]), /task is DONE but its sub-issue is open/));
  assert.ok(has(runTasks(withTasks(ROWS), [KIDS[0], sub(52, 'FEAT-001-T02-K02', 'open', 'status:done')]), /label status:done but the ticket is TODO/));
  assert.ok(has(runTasks(withTasks(ROWS.slice(0, 1)), KIDS), /sub-issue #52 "FEAT-001-T02-K02: title" is not a task in tickets\.md/));
  assert.deepEqual(expected('CANCELLED'), { open: false, reason: 'NOT_PLANNED', label: 'status:cancelled' });
  const built = withTasks([ROWS[0], ROWS[1].replace('| TODO |', '| IN-REVIEW |')]);
  assert.deepEqual(runTasks(built, [KIDS[0], sub(52, 'FEAT-001-T02-K02', 'open', 'status:in-review')]).errors, [], 'a built task waits open, labelled status:in-review');
  assert.ok(has(runTasks(built, [KIDS[0], sub(52, 'FEAT-001-T02-K02', 'done', 'status:in-review')]), /issue is closed but the ticket is IN-REVIEW/));
});
