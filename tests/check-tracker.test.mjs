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
