import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkFeature } from '../plugins/sdlc/scripts/check-spec.mjs';
import { checkFeatureEvidence, withoutBuildRecords, withoutStates } from '../plugins/sdlc/scripts/check-evidence.mjs';
import { checkFeatureStatus, designApproved, parseTasks, parseTickets } from '../plugins/sdlc/scripts/check-status.mjs';

const fixture = fileURLToPath(new URL('./fixtures/features/FEAT-001-password-reset', import.meta.url));
const REVIEW = readFileSync(join(fixture, 'reviews/FEAT-001-T01-1111111.md'), 'utf8').replace('**Item:** FEAT-001-T01', '**Item:** FEAT-001');

const DESIGN = '# Design: password reset\n\n**APPROVED 2026-12-04** (D1: option A) · review round 2\n\n## 1. Objective\n';
const tickets = (t1 = 'DONE', t2 = 'IN-PROGRESS', extra = '') => `# FEAT-001: Password reset — Tickets

> **Status:** Approved 2026-12-05 (owner)

## 1. Tickets

| Ticket | Title | ACs | Depends on | State |
|---|---|---|---|---|
| FEAT-001-T01 | Request a reset link | AC-001 | none | ${t1} |
| FEAT-001-T02 | Use the link once | AC-002 | FEAT-001-T01 | ${t2} |

## 2. Ticket details

### FEAT-001-T01: Request a reset link

- **Result:** a member receives one link
${extra}
### FEAT-001-T02: Use the link once

- **Result:** a used link is refused
`;
// A "ready for PR" review record of a ticket, listing the given rows.
const ticketReview = (item, sha, rows) =>
  REVIEW.replaceAll('1111111111111111111111111111111111111111', sha.repeat(40))
    .replace('1111111', sha.repeat(7))
    .replace('**Item:** FEAT-001', `**Item:** ${item}`)
    .replace(/(\|---\|---\|---\|---\|\n)[\s\S]*?\n\n## 2/, `$1${rows.map((id) => `| ${id} | Implemented | \`x.ts:1\` | \`x.test.ts\` "t" (unit) |`).join('\n')}\n\n## 2`);

// A copy of the feature fixture with design, tickets and reviews as given; acceptance only when asked.
function feature({ design = DESIGN, ticketsMd = tickets(), reviews = { 'FEAT-001-T01-aaaaaaa.md': ticketReview('FEAT-001-T01', 'a', ['AC-001']) }, acceptance = false, acceptanceEdit, env = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'check-status-'));
  const dir = join(root, 'FEAT-001-password-reset');
  cpSync(fixture, dir, { recursive: true });
  rmSync(join(dir, 'reviews'), { recursive: true });
  if (!acceptance) rmSync(join(dir, 'acceptance.md'));
  else if (acceptanceEdit) writeFileSync(join(dir, 'acceptance.md'), acceptanceEdit(readFileSync(join(dir, 'acceptance.md'), 'utf8')));
  if (design !== null) writeFileSync(join(dir, 'design.md'), design);
  else rmSync(join(dir, 'design.md'));
  if (ticketsMd !== null) writeFileSync(join(dir, 'tickets.md'), ticketsMd);
  else rmSync(join(dir, 'tickets.md'));
  const reviewDir = join(dir, 'reviews');
  cpSync(join(fixture, 'reviews'), reviewDir, { recursive: true });
  rmSync(join(reviewDir, 'FEAT-001-T01-1111111.md'));
  for (const [name, text] of Object.entries(reviews)) writeFileSync(join(reviewDir, name), text);
  try {
    const { model } = checkFeature(dir);
    const evidence = checkFeatureEvidence(dir, model);
    return { ...checkFeatureStatus(dir, model, evidence, { environmentPresent: env }), evidenceErrors: evidence.errors };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
const has = (r, re) => r.errors.some((e) => re.test(e));

test('a consistent ticket set passes and reports its stage', () => {
  const r = feature();
  assert.deepEqual(r.evidenceErrors, []);
  assert.deepEqual(r.errors, []);
  assert.equal(r.stage, 'building (1/2 tickets DONE)');
});

test('tickets and design headers are parsed', () => {
  assert.deepEqual(parseTickets(tickets()).map((t) => [t.id, t.acs, t.deps, t.state]), [
    ['FEAT-001-T01', ['AC-001'], [], 'DONE'],
    ['FEAT-001-T02', ['AC-002'], ['FEAT-001-T01'], 'IN-PROGRESS'],
  ]);
  assert.ok(designApproved(DESIGN));
  assert.ok(!designApproved('# Design\n\n**Proposed** · round 1\n\n## 1. Objective\nAPPROVED 2026-12-04 later'));
});

test('a started ticket needs DONE dependencies, an approved design, breakdown and environment', () => {
  assert.ok(has(feature({ ticketsMd: tickets('IN-PROGRESS', 'IN-PROGRESS') }), /FEAT-001-T02 is IN-PROGRESS but depends on FEAT-001-T01 \(IN-PROGRESS\)/));
  assert.ok(has(feature({ design: DESIGN.replace('**APPROVED 2026-12-04**', '**Proposed**') }), /T02 is IN-PROGRESS but design.md is not APPROVED/));
  assert.ok(has(feature({ ticketsMd: tickets().replace('Approved 2026-12-05 (owner)', 'Draft') }), /breakdown is not Approved/));
  assert.ok(has(feature({ env: false }), /there is no docs\/environment.md/));
});

test('states are read without regard to letter case, spaces or underscores', () => {
  assert.deepEqual(parseTickets(tickets('Done', 'in progress')).map((t) => t.state), ['DONE', 'IN-PROGRESS']);
});

test('READY and BLOCKED must match the dependencies', () => {
  assert.ok(has(feature({ ticketsMd: tickets('IN-PROGRESS', 'READY') }), /T02 is READY but depends on FEAT-001-T01/));
  const r = feature({ ticketsMd: tickets('DONE', 'BLOCKED') });
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => /T02 is BLOCKED but every dependency is DONE/.test(w)));
});

test('DONE needs a "ready for PR" review record of that ticket', () => {
  assert.ok(has(feature({ reviews: {} }), /T01 is DONE but has no review record/));
  const changes = ticketReview('FEAT-001-T01', 'a', ['AC-001']).replace('**Verdict:** ready for PR', '**Verdict:** changes required');
  assert.ok(has(feature({ reviews: { 'FEAT-001-T01-aaaaaaa.md': changes } }), /T01 is DONE but has no review record/));
});

test('every active AC is in exactly one live ticket; IDs and dependencies are valid', () => {
  assert.ok(has(feature({ ticketsMd: tickets().replace('| AC-002 |', '| AC-001 |') }), /AC-001 is in both FEAT-001-T01 and FEAT-001-T02/));
  assert.ok(has(feature({ ticketsMd: tickets().replace('| AC-002 |', '| AC-009 |') }), /cites AC-009, which is not in spec.md/));
  assert.ok(has(feature({ ticketsMd: tickets('DONE', 'CANCELLED') }), /AC-002 is in no ticket that is not CANCELLED/));
  assert.ok(has(feature({ ticketsMd: tickets().replace('| none |', '| FEAT-001-T02 |').replace('| DONE |', '| READY |') }), /dependency cycle/));
  assert.ok(has(feature({ ticketsMd: tickets().replace('| Use the link once | AC-002 | FEAT-001-T01', '| Use the link once | AC-002 | FEAT-001-T07') }), /depends on FEAT-001-T07, which is not a ticket/));
  assert.ok(has(feature({ ticketsMd: tickets('DONE', 'STARTED') }), /state "STARTED" must be one of/));
});

test('a cancelled ticket needs a Cancelled line', () => {
  const t = tickets('DONE', 'CANCELLED').replace('| AC-001 |', '| AC-001, AC-002 |');
  assert.ok(has(feature({ ticketsMd: t }), /T02 is CANCELLED without a "- \*\*Cancelled:\*\*/));
  const ok = t.replace('- **Result:** a used link is refused', '- **Result:** a used link is refused\n- **Cancelled:** 2026-12-06 (owner): merged into T01');
  const reviews = { 'FEAT-001-T01-aaaaaaa.md': ticketReview('FEAT-001-T01', 'a', ['AC-001', 'AC-002']) };
  assert.deepEqual(feature({ ticketsMd: ok, reviews }).errors, []);
});

test('review records name real tickets, and a full ticket review lists its ACs', () => {
  const ghost = ticketReview('FEAT-001-T09', 'b', ['AC-001']);
  assert.ok(has(feature({ reviews: { 'FEAT-001-T01-aaaaaaa.md': ticketReview('FEAT-001-T01', 'a', ['AC-001']), 'FEAT-001-T09-bbbbbbb.md': ghost } }), /FEAT-001-T09 is not a ticket/));
  assert.ok(has(feature({ reviews: { 'FEAT-001-T01-aaaaaaa.md': ticketReview('FEAT-001-T01', 'a', ['FR-001']) } }), /full review of FEAT-001-T01 does not list AC-001/));
});

test('an accepted feature needs every ticket DONE or CANCELLED', () => {
  const reviews = { 'FEAT-001-T01-aaaaaaa.md': ticketReview('FEAT-001-T01', 'a', ['AC-001']) };
  assert.ok(has(feature({ acceptance: true, reviews }), /acceptance.md: Approved but FEAT-001-T02 \(IN-PROGRESS\) not DONE/));
  reviews['FEAT-001-T02-ccccccc.md'] = ticketReview('FEAT-001-T02', 'c', ['AC-002']);
  const r = feature({ acceptance: true, reviews, ticketsMd: tickets('DONE', 'DONE') });
  assert.deepEqual(r.errors, []);
  assert.equal(r.stage, 'accepted');
});

test('every feature is built as tickets; feature-level reviews survive only on accepted legacy features', () => {
  assert.equal(feature({ ticketsMd: null, reviews: {} }).stage, 'ticketing');
  const whole = { 'FEAT-001-bbbbbbb.md': ticketReview('FEAT-001', 'b', ['AC-001', 'AC-002']) };
  assert.ok(has(feature({ ticketsMd: null, reviews: whole }), /reviews are per ticket \(FEAT-001-TNN\)/));
  const legacy = feature({ ticketsMd: null, reviews: whole, acceptance: true });
  assert.ok(!has(legacy, /per ticket/) && legacy.warnings.some((w) => /per ticket/.test(w)) && legacy.warnings.some((w) => /accepted without tickets\.md/.test(w)));
  assert.ok(has(feature({ ticketsMd: null, reviews: whole, acceptance: true, acceptanceEdit: (t) => t.replace(/^> \*\*Status:.*$/m, '> **Status:** Draft') }), /acceptance\.md is written but there is no tickets\.md/));
  assert.equal(feature({ ticketsMd: null, design: null, reviews: {} }).stage, 'specified');
  assert.equal(feature({ ticketsMd: null, design: '# Design\n\n**Proposed**\n\n## 1. Objective\n', reviews: {} }).stage, 'planning');
});

test('state-only edits of tickets.md compare equal; other edits do not', () => {
  assert.equal(withoutStates(tickets('DONE', 'IN-PROGRESS')), withoutStates(tickets('DONE', 'DONE')));
  assert.notEqual(withoutStates(tickets()), withoutStates(tickets().replace('| AC-002 |', '| AC-001, AC-002 |')));
});

// A post-merge check failed after T01 merged: T03 repairs it.
const withRepair = (t1, t3, added = true) =>
  tickets(t1, 'DONE')
    .replace('| FEAT-001-T02 | Use the link once | AC-002 | FEAT-001-T01 | DONE |', `| FEAT-001-T02 | Use the link once | AC-002 | FEAT-001-T01 | DONE |\n| FEAT-001-T03 | Repair reset email retry | AC-001 | none | ${t3} |`)
    .concat(`\n### FEAT-001-T03: Repair reset email retry\n\n- **Repairs:** FEAT-001-T01 — CHK-001 failed on main at 1234567\n${added ? '- **Added:** 2026-12-08 (owner): post-merge failure\n' : ''}`);
const bothDone = {
  'FEAT-001-T01-aaaaaaa.md': ticketReview('FEAT-001-T01', 'a', ['AC-001']),
  'FEAT-001-T02-ccccccc.md': ticketReview('FEAT-001-T02', 'c', ['AC-002']),
};

test('a repair ticket keeps its target out of DONE until the repair is DONE', () => {
  assert.deepEqual(feature({ ticketsMd: withRepair('IN-REVIEW', 'READY'), reviews: bothDone }).errors, []);
  assert.ok(has(feature({ ticketsMd: withRepair('DONE', 'IN-PROGRESS'), reviews: bothDone }), /FEAT-001-T01 is DONE while its repair FEAT-001-T03 is IN-PROGRESS/));
  const repaired = { ...bothDone, 'FEAT-001-T03-ddddddd.md': ticketReview('FEAT-001-T03', 'd', ['AC-001']) };
  assert.deepEqual(feature({ ticketsMd: withRepair('DONE', 'DONE'), reviews: repaired }).errors, []);
});

test('a repair is added with the owner\'s approval, names a real target and owns no AC', () => {
  assert.ok(has(feature({ ticketsMd: withRepair('IN-REVIEW', 'READY', false), reviews: bothDone }), /repair FEAT-001-T03 needs an "- \*\*Added:\*\*/));
  const ghost = withRepair('IN-REVIEW', 'READY').replace('**Repairs:** FEAT-001-T01', '**Repairs:** FEAT-001-T09');
  assert.ok(has(feature({ ticketsMd: ghost, reviews: bothDone }), /repairs FEAT-001-T09, which is not/));
  // T03 lists AC-001 too, but repairs do not count as owners: no "in both" error.
  assert.ok(!has(feature({ ticketsMd: withRepair('IN-REVIEW', 'READY'), reviews: bothDone }), /in both/));
});

test('a single-slice feature can be repaired with a ticket that repairs the feature', () => {
  const only = `# FEAT-001 — Tickets\n\n> **Status:** Approved 2026-12-08 (owner)\n\n## 1. Tickets\n\n| Ticket | Title | ACs | Depends on | State |\n|---|---|---|---|---|\n| FEAT-001-T01 | Repair | AC-001 | none | READY |\n\n## 2. Ticket details\n\n### FEAT-001-T01: Repair\n\n- **Repairs:** FEAT-001 — CHK-001 failed on main\n- **Added:** 2026-12-08 (owner): post-merge failure\n`;
  assert.deepEqual(feature({ ticketsMd: only, reviews: {} }).errors, []);
});

// ---- overrides and cancellation
const T2_DETAILS = '- **Result:** a used link is refused';
const withT2 = (line, t1 = 'IN-PROGRESS', t2 = 'IN-PROGRESS') => tickets(t1, t2).replace(T2_DETAILS, `${T2_DETAILS}\n${line}`);
const ALLOW = '- **Override:** 2026-12-08T09:30:00Z allow-work (owner): demo needs both; conditions: FEAT-001-T01 not DONE';

test('OVERRIDE allow-work lets a ticket start before the named dependency is DONE', () => {
  assert.ok(has(feature({ ticketsMd: tickets('IN-PROGRESS', 'IN-PROGRESS'), reviews: {} }), /T02 is IN-PROGRESS but depends on FEAT-001-T01/));
  const r = feature({ ticketsMd: withT2(ALLOW), reviews: {} });
  assert.deepEqual(r.errors, []);
  assert.ok(r.info.some((i) => /T02 proceeds under allow-work override/.test(i)));
  assert.ok(has(feature({ ticketsMd: withT2(ALLOW.replace('FEAT-001-T01 not DONE', 'none')), reviews: {} }), /depends on FEAT-001-T01/), 'the override must name the dependency');
});

test('a malformed override is an error, not silently ignored', () => {
  assert.ok(has(feature({ ticketsMd: withT2('- **Override:** yesterday allow-work: please'), reviews: {} }), /override must read/));
});

test('cancellation keeps its line consistent with the State and names a real replacement', () => {
  const both = tickets('DONE', 'CANCELLED').replace('| AC-001 |', '| AC-001, AC-002 |');
  const reviews = { 'FEAT-001-T01-aaaaaaa.md': ticketReview('FEAT-001-T01', 'a', ['AC-001', 'AC-002']) };
  const line = (rest) => both.replace(T2_DETAILS, `${T2_DETAILS}\n- **Cancelled:** 2026-12-06 (owner): ${rest}`);
  assert.deepEqual(feature({ ticketsMd: line('merged into T01; replaced by FEAT-001-T01'), reviews }).errors, []);
  assert.ok(has(feature({ ticketsMd: line('split; replaced by FEAT-001-T07'), reviews }), /replaced by FEAT-001-T07, which is not a ticket/));
  const live = withT2('- **Cancelled:** 2026-12-06 (owner): dropped', 'DONE', 'READY');
  assert.ok(has(feature({ ticketsMd: live }), /T02 has a Cancelled line but its State is READY/));
});

test('OVERRIDE accept-incomplete lets acceptance name gaps and unfinished tickets', () => {
  const reviews = { 'FEAT-001-T01-aaaaaaa.md': ticketReview('FEAT-001-T01', 'a', ['AC-001']) };
  assert.ok(has(feature({ acceptance: true, reviews }), /FEAT-001-T02 \(IN-PROGRESS\) not DONE/));
  const r = feature({ acceptance: true, reviews, acceptanceEdit: (t) => t.replace('> **Verified at:**', '> **Override:** 2026-12-08T10:00:00Z accept-incomplete (owner): ship the request flow; gaps: FEAT-001-T02\n> **Verified at:**') });
  assert.deepEqual(r.errors, []);
  const bad = feature({ acceptance: true, reviews, acceptanceEdit: (t) => t.replace('> **Verified at:**', '> **Override:** accept it\n> **Verified at:**') });
  assert.ok(bad.evidenceErrors.some((e) => /Override must read/.test(e)));
});

// ---- test methods (design §10)
import { checkTestMethods } from '../plugins/sdlc/scripts/check-status.mjs';
const S10 = (rows) => `# Design\n\n**APPROVED 2026-12-04**\n\n## 10. Test strategy and budget\n\n| Behavior | IDs | Layer | Test (extend / new) | Method | Why not test-first |\n|---|---|---|---|---|---|\n${rows.join('\n')}\n\n## 11. Order of work\n`;

test('design §10 rows name a method; exceptions carry a reason and manual a verifier', () => {
  assert.deepEqual(checkTestMethods(S10([
    '| send link | AC-001 | API | new `reset.spec.ts` | test-first | — |',
    '| race | AC-002 | API | `reset.spec.ts` | test-after | lock must exist first |',
    '| email layout | AC-001 | manual | — | manual | no oracle; verifier: owner; procedure: open mail catcher |',
  ])), []);
  assert.match(checkTestMethods(S10(['| x | AC-001 | API | t | tdd | — |']))[0], /method "tdd" must be one of/);
  assert.match(checkTestMethods(S10(['| x | AC-001 | API | t | test-after | — |']))[0], /test-after without the approved reason/);
  assert.match(checkTestMethods(S10(['| x | AC-001 | manual | — | manual | looks fine |']))[0], /manual but names no "verifier:"/);
  assert.match(checkTestMethods('# D\n\n## 10. Test strategy and budget\n\n| Behavior | Layer |\n|---|---|\n| x | API |\n')[0], /no Method column/);
});

test('an approved design with a bad method fails; a draft only warns', () => {
  const bad = S10(['| x | AC-001 | API | t | test-after | — |']);
  assert.ok(has(feature({ design: bad }), /test-after without the approved reason/));
  const draft = feature({ design: bad.replace('**APPROVED 2026-12-04**', '**Proposed**'), ticketsMd: null, reviews: {} });
  assert.ok(!has(draft, /test-after/) && draft.warnings.some((w) => /test-after/.test(w)));
});

test('a design without an exposure boundary (§13) is flagged', () => {
  assert.ok(feature().warnings.some((w) => /13\. Exposure boundary/.test(w)));
  const withExposure = `${DESIGN}\n## 13. Exposure boundary\n\nFlag reset-v2, default off.\n`;
  assert.ok(!feature({ design: withExposure }).warnings.some((w) => /Exposure/.test(w)));
});

test('a repair after acceptance (e.g. a failed release) does not fail the accepted feature', () => {
  const r = feature({ acceptance: true, ticketsMd: withRepair('IN-REVIEW', 'READY'), reviews: bothDone });
  assert.deepEqual(r.errors, []);
  assert.ok(has(feature({ acceptance: true, ticketsMd: withRepair('IN-REVIEW', 'DONE'), reviews: bothDone }), /FEAT-001-T01 \(IN-REVIEW\) not DONE/), 'once the repair is DONE its target must be DONE again');
});

test('freshness: a design or breakdown approved before what it builds on only warns', () => {
  const stale = feature({ design: DESIGN.replace('2026-12-04', '2026-12-01') });
  assert.ok(stale.warnings.some((w) => /design\.md: APPROVED 2026-12-01, before ui\.md was approved \(2026-12-04\)/.test(w)));
  const early = feature({ ticketsMd: tickets().replace('Approved 2026-12-05', 'Approved 2026-12-03') });
  assert.ok(early.warnings.some((w) => /tickets\.md: approved 2026-12-03, before design\.md was APPROVED \(2026-12-04\)/.test(w)));
  assert.deepEqual([...stale.errors, ...early.errors], []);
});

// ---- tasks inside a ticket
const TASKS = (rows) => `\n#### Tasks\n\n| Task | Covers | Test first | State |\n|---|---|---|---|\n${rows.join('\n')}\n`;
const K = (n, covers, state = 'DONE', test = '`reset.spec.ts` "case"') => `| FEAT-001-T01-K0${n} | ${covers} | ${test} | ${state} |`;
const withTasks = (rows, t1 = 'DONE', t2 = 'IN-PROGRESS') => tickets(t1, t2, TASKS(rows));

test('tasks of a ticket are parsed from its details', () => {
  const { found, tasks } = parseTasks(withTasks([K(1, 'AC-001; design §11 step 1')]), 'FEAT-001-T01');
  assert.equal(found, true);
  assert.deepEqual(tasks.map((k) => [k.id, k.acs, k.state]), [['FEAT-001-T01-K01', ['AC-001'], 'DONE']]);
  assert.equal(parseTasks(tickets(), 'FEAT-001-T02').found, false);
});

test('a ticket under review has every task DONE and every AC covered by a task', () => {
  assert.deepEqual(feature({ ticketsMd: withTasks([K(1, 'AC-001')]) }).errors, []);
  assert.ok(has(feature({ ticketsMd: withTasks([K(1, 'AC-001', 'TODO')]) }), /FEAT-001-T01 is DONE but task FEAT-001-T01-K01 \(TODO\) not DONE/));
  assert.ok(has(feature({ ticketsMd: withTasks([K(1, 'AC-001', 'CANCELLED'), K(2, 'none')]) }), /AC-001 is covered by no task that is not CANCELLED/));
  assert.ok(has(feature({ ticketsMd: withTasks([K(1, 'AC-001, AC-002')]) }), /task FEAT-001-T01-K01 covers AC-002, which is not an AC of the ticket/));
});

test('task IDs, states and tests are well formed', () => {
  assert.ok(has(feature({ ticketsMd: withTasks([K(1, 'AC-001'), K(1, 'AC-001')]) }), /duplicate task FEAT-001-T01-K01/));
  assert.ok(has(feature({ ticketsMd: withTasks([K(1, 'AC-001').replace('FEAT-001-T01-K01', 'FEAT-001-T02-K01')]) }), /task "FEAT-001-T02-K01" must be FEAT-001-T01-KNN/));
  assert.ok(has(feature({ ticketsMd: withTasks([K(1, 'AC-001', 'WIP')]) }), /state "WIP" must be one of TODO, IN-REVIEW, DONE, CANCELLED/));
  assert.ok(has(feature({ ticketsMd: withTasks([K(1, 'AC-001', 'DONE', '—')]) }), /task FEAT-001-T01-K01 names no test/));
  assert.ok(has(feature({ ticketsMd: tickets('DONE', 'IN-PROGRESS', '\n#### Tasks\n\n| Task | Covers | Test first | State |\n|---|---|---|---|\n') }), /has a Tasks section with no rows/));
});

test('a fix task during review keeps the ticket IN-REVIEW, and blocks DONE', () => {
  const fixing = feature({ ticketsMd: withTasks([K(1, 'AC-001'), K(2, 'AC-001', 'TODO')], 'IN-REVIEW', 'BLOCKED') });
  assert.ok(!has(fixing, /not DONE/), 'changes required → build run: an open fix task is allowed while IN-REVIEW');
  assert.ok(has(feature({ ticketsMd: withTasks([K(1, 'AC-001'), K(2, 'AC-001', 'TODO')]) }), /FEAT-001-T01 is DONE but task FEAT-001-T01-K02 \(TODO\) not DONE/));
});

test('the template comment with an example Tasks table is not a Tasks table', () => {
  const example = '\n<!-- Written by build prepare.\n#### Tasks\n\n| Task | Covers | Test first | State |\n|---|---|---|---|\n| FEAT-NNN-T01-K01 | AC-001 | `<file>` "<test>" | TODO |\n-->\n';
  const md = tickets('READY', 'BLOCKED', example);
  assert.equal(parseTasks(md, 'FEAT-001-T01').found, false);
  assert.ok(!has(feature({ ticketsMd: md, reviews: {} }), /task/));
  const built = tickets('IN-PROGRESS', 'BLOCKED', `${example}${TASKS([K(1, 'AC-001', 'TODO')])}`);
  assert.equal(withoutBuildRecords(md), withoutBuildRecords(built), 'the comment stays; the real Tasks table is a build record');
});

test('IN-REVIEW needs tasks; a DONE ticket from before tasks only warns', () => {
  const inReview = feature({ ticketsMd: tickets('IN-REVIEW', 'BLOCKED') });
  assert.ok(has(inReview, /FEAT-001-T01 is IN-REVIEW without a "#### Tasks" table/));
  const legacy = feature({ ticketsMd: tickets('DONE', 'IN-PROGRESS') });
  assert.ok(!has(legacy, /Tasks/) && legacy.warnings.some((w) => /FEAT-001-T01 is DONE without a "#### Tasks" table/.test(w)));
});

test('tasks are build records: the baseline comparison ignores them, review binding does not', () => {
  const before = tickets('READY', 'BLOCKED');
  const during = withTasks([K(1, 'AC-001', 'TODO')], 'IN-PROGRESS', 'BLOCKED');
  assert.equal(withoutBuildRecords(before), withoutBuildRecords(during));
  assert.notEqual(withoutStates(before), withoutStates(during));
});

test('with the github tracker a task row carries its sub-issue as #N', () => {
  const md = tickets('DONE', 'IN-PROGRESS', '\n#### Tasks\n\n| Task | Covers | Test first | State | Issue |\n|---|---|---|---|---|\n| FEAT-001-T01-K01 | AC-001 | `a.test.ts` "x" | DONE | 51 |\n');
  assert.ok(has(feature({ ticketsMd: md }), /task FEAT-001-T01-K01 Issue must be "#N" \(got "51"\)/));
  assert.equal(parseTasks(md.replace('| 51 |', '| #51 |'), 'FEAT-001-T01').tasks[0].issue, '#51');
});

test('a built task is IN-REVIEW; only the ticket review makes it DONE', () => {
  const building = withTasks([K(1, 'AC-001', 'IN-REVIEW')], 'IN-PROGRESS', 'BLOCKED');
  assert.deepEqual(feature({ ticketsMd: building, reviews: {} }).errors, []);
  assert.ok(has(feature({ ticketsMd: withTasks([K(1, 'AC-001', 'DONE')], 'IN-PROGRESS', 'BLOCKED'), reviews: {} }), /task FEAT-001-T01-K01 is DONE but the ticket has no review record with "ready for PR"/));
  assert.ok(has(feature({ ticketsMd: withTasks([K(1, 'AC-001', 'IN-REVIEW')]) }), /FEAT-001-T01 is DONE but task FEAT-001-T01-K01 \(IN-REVIEW\) not DONE/));
  // The review record commit turns IN-REVIEW tasks DONE: a state-only change review binding allows.
  assert.equal(withoutStates(withTasks([K(1, 'AC-001', 'IN-REVIEW')], 'IN-PROGRESS')), withoutStates(withTasks([K(1, 'AC-001', 'DONE')], 'IN-REVIEW')));
  assert.notEqual(withoutStates(withTasks([K(1, 'AC-001')])), withoutStates(withTasks([K(1, 'AC-001'), K(2, 'AC-001', 'TODO')])), 'a new task is not a state change');
});

// ---- reuse decisions: design §14 and a ticket's "#### Reuse"
const REUSE = (rows) => `| Need | Decision | Existing code | Why |\n|---|---|---|---|\n${rows.join('\n')}\n`;
const withExisting = (body) => `${DESIGN}\n## 14. Existing code\n\n${body}`;
const GOOD = ['| validate email | reuse | `src/validation.ts` `isEmail` | same rule |', '| send email | extend | `src/mail.ts` | new template |', '| token store | new | — | searched `token`: only sessions |'];

test('design §14 states reuse, extend or new for every need', () => {
  assert.ok(feature().warnings.some((w) => /14\. Existing code/.test(w)), 'a design frozen before §14 existed only warns');
  assert.ok(!has(feature(), /§14/));
  const good = feature({ design: withExisting(REUSE(GOOD)) });
  assert.ok(!has(good, /§14/) && !good.warnings.some((w) => /Existing code/.test(w)));
  assert.ok(!has(feature({ design: withExisting('None: first slice of the product.\n') }), /§14/));
  const errorsOf = (body) => feature({ design: withExisting(body) });
  assert.ok(has(errorsOf('To do.\n'), /§14 has no rows/));
  assert.ok(has(errorsOf('None:\n'), /§14 has no rows/));
  assert.ok(has(errorsOf(REUSE(['| x | maybe | `a.ts` | y |'])), /"x" decision "maybe" must be one of reuse, extend, new/));
  assert.ok(has(errorsOf(REUSE(['| x | new | — | — |'])), /"x" is new without a reason/));
  assert.ok(has(errorsOf(REUSE(['| x | reuse | the mail service | fits |'])), /"x" is reuse but names no existing code/));
  assert.ok(has(errorsOf('| Need | Existing code |\n|---|---|\n| x | `a.ts` |\n'), /§14 needs the columns/));
  const draft = feature({ design: withExisting('To do.\n').replace('**APPROVED 2026-12-04**', '**Proposed**'), ticketsMd: null, reviews: {} });
  assert.ok(!has(draft, /§14/) && draft.warnings.some((w) => /§14 has no rows/.test(w)), 'a proposed design warns');
});

test('a ticket records its reuse inventory where the review can read it', () => {
  const t = (extra, state = 'IN-PROGRESS') => tickets(state, 'BLOCKED', `${TASKS([K(1, 'AC-001', 'TODO')])}${extra}`);
  const missing = feature({ ticketsMd: t(''), reviews: {} });
  assert.ok(!has(missing, /Reuse/) && missing.warnings.some((w) => /FEAT-001-T01 is IN-PROGRESS without a "#### Reuse" table/.test(w)));
  for (const body of [REUSE(GOOD), 'None: covered by design §14.\n']) {
    const r = feature({ ticketsMd: t(`\n#### Reuse\n\n${body}`), reviews: {} });
    assert.ok(!has(r, /Reuse/) && !r.warnings.some((w) => /Reuse/.test(w)));
  }
  assert.ok(has(feature({ ticketsMd: t(`\n#### Reuse\n\n${REUSE(['| x | new | — | — |'])}`), reviews: {} }), /FEAT-001-T01 Reuse "x" is new without a reason/));
  assert.ok(has(feature({ ticketsMd: t('\n#### Reuse\n\n'), reviews: {} }), /FEAT-001-T01 Reuse has no rows/));
  assert.equal(parseTasks(t(`\n#### Reuse\n\n${REUSE(GOOD)}`), 'FEAT-001-T01').tasks.length, 1, 'Reuse rows are not tasks');
  assert.ok(!feature().warnings.some((w) => /is DONE without a "#### Reuse"/.test(w)), 'finished tickets are left alone');
});

test('the Reuse table is a build record, not a change to the approved breakdown, but not a state change either', () => {
  const before = tickets('READY', 'BLOCKED');
  const after = tickets('IN-PROGRESS', 'BLOCKED', `${TASKS([K(1, 'AC-001', 'TODO')])}\n#### Reuse\n\n${REUSE(GOOD)}`);
  const trim = (s) => s.replace(/\n{2,}/g, '\n');
  assert.equal(trim(withoutBuildRecords(after)), trim(withoutBuildRecords(before)));
  assert.notEqual(withoutStates(after), withoutStates(after.replace('| extend |', '| reuse |')));
});
