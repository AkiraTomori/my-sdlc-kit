import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkFeature } from '../plugins/sdlc/scripts/check-spec.mjs';
import {
  checkAcceptance,
  checkFeatureEvidence,
  checkReview,
  checkCommitSubjects,
  checkReviewBinding,
  isEvidencePath,
  itemsInBranch,
} from '../plugins/sdlc/scripts/check-evidence.mjs';

const fixture = fileURLToPath(new URL('./fixtures/features/FEAT-001-password-reset', import.meta.url));
const REVIEW = 'reviews/FEAT-001-T01-1111111.md';
const read = (f) => readFileSync(join(fixture, f), 'utf8');
const { model } = checkFeature(fixture);
const reviewErrors = (text, name = 'FEAT-001-T01-1111111.md') => checkReview(name, text, model).errors;
const has = (errors, re) => errors.some((e) => re.test(e));

test('the fixture review and acceptance records pass', () => {
  assert.deepEqual(checkFeatureEvidence(fixture, model).errors, []);
});

test('review header fields are required and well formed', () => {
  const r = read(REVIEW);
  assert.ok(has(reviewErrors(r.replace(/^> \*\*Confirmed:.*$/m, '')), /Confirmed must be/));
  assert.ok(has(reviewErrors(r.replace('1111111111111111111111111111111111111111', '1111111')), /Reviewed must be a full/));
  assert.ok(has(reviewErrors(r.replace('**Verdict:** ready for PR', '**Verdict:** looks good')), /Verdict must be/));
  assert.ok(has(reviewErrors(r.replace('**Kind:** full', '**Kind:** quick')), /Kind must be/));
  assert.ok(has(reviewErrors(r.replace('**Item:** FEAT-001', '**Item:** FEAT-002')), /not in FEAT-001/));
  assert.ok(has(reviewErrors(r, 'FEAT-001-2222222.md'), /file name must be FEAT-001-T01-1111111\.md/));
});

test('"ready for PR" allows no Missing or Incorrect row and no Blocker', () => {
  const r = read(REVIEW);
  assert.ok(has(reviewErrors(r.replace('| AC-002 | Implemented', '| AC-002 | Missing')), /AC-002 is Missing but the verdict/));
  assert.ok(has(reviewErrors(r.replace('### S1 — Should fix', '### B1 — Blocker')), /lists a Blocker/));
  const changes = r.replace('**Verdict:** ready for PR', '**Verdict:** changes required');
  assert.deepEqual(reviewErrors(changes.replace('| AC-002 | Implemented', '| AC-002 | Missing').replace('### S1 — Should fix', '### B1 — Blocker: AC-002,')), []);
});

test('a full feature review lists every active AC and cites only spec IDs', () => {
  const r = read(REVIEW);
  const whole = r.replace('**Item:** FEAT-001-T01', '**Item:** FEAT-001');
  assert.ok(has(reviewErrors(whole.replace(/^\| AC-002 .*\n/m, ''), 'FEAT-001-1111111.md'), /does not list AC-002/));
  assert.ok(has(reviewErrors(r.replace('| FR-002 |', '| FR-009 |')), /FR-009, which is not in spec.md/));
  assert.ok(has(reviewErrors(r.replace('| BR-001 | Partial', '| BR-001 | Done')), /status must be one of/));
});

test('a waiver needs a Risk line and records only "ready for PR"', () => {
  const waiver = [
    '# Review: FEAT-001-T01 at 1111111',
    '> **Item:** FEAT-001-T01',
    '> **Kind:** waiver',
    '> **Reviewed:** 1111111111111111111111111111111111111111',
    '> **Base:** 0000000000000000000000000000000000000000',
    '> **Verdict:** ready for PR',
    '> **Confirmed:** 2026-12-07 (owner)',
  ].join('\n');
  assert.ok(has(reviewErrors(waiver), /needs a Risk line/));
  assert.deepEqual(reviewErrors(`${waiver}\n> **Risk:** README wording only; no code`), []);
});

test('acceptance lists every active AC with merged PR, code, test and a passed result', () => {
  const a = read('acceptance.md');
  const reviews = checkFeatureEvidence(fixture, model).reviews;
  const errs = (text, revs = reviews) => checkAcceptance(text, model, revs).errors;
  assert.ok(has(errs(a.replace(/^\| AC-002 .*\n/m, '')), /AC-002 is missing from the acceptance matrix/));
  assert.ok(has(errs(a.replace('| AC-002 | #12 |', '| AC-002 | — |')), /names no merged PR/));
  assert.ok(has(errs(a.replace(/passed \|\n\| AC-002/, 'failed |\n| AC-002')), /Approved but AC-001 is "failed"/));
  assert.ok(has(errs(a.replace('## 3. Gaps\n\nNone.', '## 3. Gaps\n\n- AC-002 has no E2E')), /Gaps" is not "None"/));
  assert.ok(has(errs(a, []), /no review record with "ready for PR"/));
  assert.ok(has(errs(a.replace(/^> \*\*Verified at:.*$/m, '> **Verified at:** main')), /Verified at must be/));
  const draft = a.replace(/^> \*\*Status:.*$/m, '> **Status:** Draft');
  assert.deepEqual(errs(draft.replace(/passed \|\n\| AC-002/, 'not run |\n| AC-002'), []), []);
});

test('every @acceptance AC is proven by a feature-level check', () => {
  const a = read('acceptance.md');
  const reviews = checkFeatureEvidence(fixture, model).reviews;
  const errs = (text) => checkAcceptance(text, model, reviews).errors;
  assert.ok(has(errs(a.replace('| CHK-001 | AC-001 |', '| CHK-001 | none |')), /AC-001 is tagged @acceptance but no row/));
  assert.ok(has(errs(a.replace('| `npm run test:e2e -- reset` | passed |', '| `npm run test:e2e -- reset` | not run |')), /acceptance check for AC-001 is "not run"/));
  assert.ok(has(errs(a.replace('| CHK-001 | AC-001 |', '| CHK-001 | AC-001, AC-009 |')), /check CHK-001 cites AC-009, which is not in spec.md/));
  const old = a.replace('| Check | ACs | Command | Result |\n|---|---|---|---|\n| CHK-001 | AC-001 |', '| Check | Command | Result |\n|---|---|---|\n| CHK-001 |');
  assert.ok(has(errs(old.replace(/^> \*\*Status:.*$/m, '> **Status:** Draft')), /AC-001 is tagged @acceptance but no row/), 'a new record needs the ACs column');
  const legacy = checkAcceptance(old, model, reviews);
  assert.ok(!has(legacy.errors, /@acceptance/) && legacy.warnings.some((w) => /Approved before the ACs column existed; AC-001/.test(w)), 'an accepted record is never edited, so it only warns');
});

test('evidence paths and branch items', () => {
  assert.ok(isEvidencePath('docs/features/FEAT-001-x/reviews/FEAT-001-1234567.md', 'docs/features'));
  assert.ok(isEvidencePath('docs/features/FEAT-001-x/acceptance.md', 'docs/features'));
  assert.ok(!isEvidencePath('docs/features/FEAT-001-x/spec.md', 'docs/features'));
  assert.ok(!isEvidencePath('src/reviews/x.md', 'docs/features'));
  assert.deepEqual(itemsInBranch('feat/FEAT-003-T02-reset'), ['FEAT-003-T02']);
  assert.deepEqual(itemsInBranch('fix/readme'), []);
});

// ---- binding, on a real temporary repository

function repo({ code = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'check-evidence-'));
  const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 't@example.com');
  git('config', 'user.name', 't');
  git('config', 'commit.gpgsign', 'false');
  const write = (path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  const commit = (msg) => {
    git('add', '-A');
    git('commit', '-q', '-m', msg);
    return git('rev-parse', 'HEAD');
  };
  const feature = 'docs/features/FEAT-001-password-reset';
  cpSync(fixture, join(root, feature), { recursive: true });
  rmSync(join(root, feature, 'reviews'), { recursive: true });
  rmSync(join(root, feature, 'acceptance.md'));
  const base = commit('spec');
  git('checkout', '-q', '-b', 'feat/FEAT-001-reset');
  let built = base;
  if (code) {
    write('src/reset.ts', 'export const reset = 1;\n');
    built = commit('build');
  }
  // Write a review record of `sha` with `verdict`, as the review step does after the owner confirms.
  const review = (sha, verdict = 'ready for PR', kind = 'full', extra = '', from = base, previous = '| None. | | |') => {
    // Binding is the same for any item; these tests bind a record of the item named FEAT-001.
    const text = read(REVIEW)
      .replace('**Item:** FEAT-001-T01', '**Item:** FEAT-001')
      .replaceAll('1111111111111111111111111111111111111111', sha)
      .replace('1111111', sha.slice(0, 7))
      .replace('0000000000000000000000000000000000000000', from)
      .replace('**Verdict:** ready for PR', `**Verdict:** ${verdict}`)
      .replace('| None. | | |', previous)
      .replace('**Kind:** full', `**Kind:** ${kind}`) + extra;
    write(`${feature}/reviews/FEAT-001-${sha.slice(0, 7)}.md`, text);
  };
  const check = (branch = 'feat/FEAT-001-reset') =>
    checkReviewBinding({ root, featuresRel: 'docs/features', head: 'HEAD', base, branch });
  const subjects = (branch = 'feat/FEAT-001-reset') => checkCommitSubjects({ root, head: 'HEAD', base, branch });
  return { root, write, commit, review, check, subjects, built, base, done: () => rmSync(root, { recursive: true, force: true }) };
}

test('binding: a branch for an item without a review record fails', () => {
  const r = repo();
  try {
    assert.ok(has(r.check().errors, /FEAT-001: no review record/));
    assert.deepEqual(r.check('fix/typo').errors, [], 'lane A branches need no record');
  } finally {
    r.done();
  }
});

test('binding: a ready review followed only by its own record commit passes', () => {
  const r = repo();
  try {
    r.review(r.built);
    r.commit('review record');
    const { errors, info } = r.check();
    assert.deepEqual(errors, []);
    assert.ok(info.some((i) => /bound to head/.test(i)));
  } finally {
    r.done();
  }
});

test('binding: code committed after the review needs a delta review', () => {
  const r = repo();
  try {
    r.review(r.built);
    r.commit('review record');
    r.write('src/reset.ts', 'export const reset = 2;\n');
    const fixed = r.commit('more code');
    assert.ok(has(r.check().errors, /commits after the reviewed SHA .* change code: src\/reset\.ts/));
    r.review(fixed, 'ready for PR', 'delta');
    assert.ok(has(r.check().errors, /which no earlier review record covers/), 'a delta starts where the last review ended');
    r.review(fixed, 'ready for PR', 'delta', '', r.built);
    assert.ok(has(r.check().errors, /"Previous findings" does not say what became of S1/));
    r.review(fixed, 'ready for PR', 'delta', '', r.built, '| S1 | deferred | unchanged, still covered by CHK-004 |');
    r.commit('delta review');
    assert.deepEqual(r.check().errors, []);
  } finally {
    r.done();
  }
});

test('binding: the latest review must say "ready for PR"', () => {
  const r = repo();
  try {
    r.review(r.built, 'changes required');
    r.commit('review record');
    assert.ok(has(r.check().errors, /says "changes required"/));
  } finally {
    r.done();
  }
});

test('binding: letter case is forgiven; a record that contradicts its own verdict is not', () => {
  const r = repo();
  const f = `docs/features/FEAT-001-password-reset/reviews/FEAT-001-${r.built.slice(0, 7)}.md`;
  const edit = (...a) => {
    r.review(r.built);
    const before = readFileSync(join(r.root, f), 'utf8');
    const after = before.replace(...a);
    assert.notEqual(after, before);
    r.write(f, after);
    r.commit('record');
    return r.check().errors;
  };
  try {
    assert.deepEqual(edit('**Verdict:** ready for PR', '**Verdict:** Ready for pr.'), []);
    assert.deepEqual(edit(/^\| security \| checked/m, '| Security | Checked'), []);
    assert.ok(has(edit('### S1 — Should fix', '### B1 — Blocker'), /lists a Blocker but the verdict/));
    assert.ok(has(edit('| AC-002 | Implemented', '| AC-002 | Missing'), /AC-002 is Missing but the verdict/));
  } finally {
    r.done();
  }
});

test('binding: a branch that names only the feature is bound through its ticket record', () => {
  const r = repo();
  try {
    r.review(r.built);
    const f = `docs/features/FEAT-001-password-reset/reviews/FEAT-001-${r.built.slice(0, 7)}.md`;
    r.write(f.replace('/FEAT-001-' + r.built.slice(0, 7), '/FEAT-001-T01-' + r.built.slice(0, 7)), readFileSync(join(r.root, f), 'utf8').replace('**Item:** FEAT-001', '**Item:** FEAT-001-T01'));
    rmSync(join(r.root, f));
    r.commit('ticket record');
    assert.deepEqual(r.check().errors, []);
    r.write('src/reset.ts', 'export const reset = 4;\n');
    r.commit('unreviewed');
    assert.ok(has(r.check().errors, /FEAT-001-T01: commits after the reviewed SHA/));
  } finally {
    r.done();
  }
});

test('binding: a review record added on a branch without the item name is still bound', () => {
  const r = repo();
  try {
    r.review(r.built);
    r.commit('review record');
    r.write('src/reset.ts', 'export const reset = 3;\n');
    r.commit('unreviewed');
    assert.ok(has(r.check('wip').errors, /FEAT-001: commits after the reviewed SHA/));
  } finally {
    r.done();
  }
});

test('binding: a reviewed SHA that is not an ancestor of head (rebased) does not count', () => {
  const r = repo();
  try {
    r.review('3333333333333333333333333333333333333333');
    r.commit('record of a commit that is not in history');
    assert.ok(has(r.check().errors, /no review record whose Reviewed SHA is an ancestor/));
  } finally {
    r.done();
  }
});

test('binding: a commit after the review that changes only ticket states is allowed', () => {
  const r = repo();
  try {
    const tickets = (state) => `# FEAT-001 — Tickets\n\n> **Status:** Approved 2026-12-05 (owner)\n\n## 1. Tickets\n\n| Ticket | Title | ACs | Depends on | State |\n|---|---|---|---|---|\n| FEAT-001-T01 | Reset | AC-001, AC-002 | none | ${state} |\n`;
    r.write('docs/features/FEAT-001-password-reset/tickets.md', tickets('IN-PROGRESS'));
    const built = r.commit('tickets in progress');
    r.review(built);
    r.write('docs/features/FEAT-001-password-reset/tickets.md', tickets('DONE'));
    r.commit('review record; T01 DONE');
    assert.deepEqual(r.check().errors, []);
    r.write('docs/features/FEAT-001-password-reset/tickets.md', tickets('DONE').replace('| Reset |', '| Reset and more |'));
    r.commit('edit the ticket definition');
    const { errors, warnings } = r.check();
    assert.deepEqual(errors, [], 'a document change after the review does not block');
    assert.ok(has(warnings, /changed after the reviewed SHA .*tickets\.md/));
    r.write('src/reset.ts', 'export const reset = 9;\n');
    r.commit('code with it');
    assert.ok(has(r.check().errors, /change code: src\/reset\.ts/), 'code still does');
  } finally {
    r.done();
  }
});

test('binding: docs branches (spec/plan, acceptance) need no review record and may change no code', () => {
  const r = repo();
  try {
    // repo() commits src/reset.ts on the branch; a docs branch carries documents only.
    assert.ok(has(r.check('docs/FEAT-001-password-reset').errors, /docs branch .* changes code: src\/reset\.ts/));
  } finally {
    r.done();
  }
  const d = repo({ code: false });
  try {
    d.write('docs/features/FEAT-001-password-reset/design.md', '# Design\n');
    d.commit('design');
    assert.deepEqual(d.check('docs/FEAT-001-password-reset').errors, []);
    d.write('docs/features/FEAT-001-password-reset/acceptance.md', '# Acceptance\n');
    d.commit('acceptance');
    assert.deepEqual(d.check('docs/accept-FEAT-001').errors, []);
    d.write('AGENTS.md', '# Agents\n');
    d.commit('instructions');
    const { errors, warnings } = d.check('docs/accept-FEAT-001');
    assert.deepEqual(errors, [], 'a document outside docs/ does not block a docs branch');
    assert.ok(has(warnings, /also changes AGENTS\.md outside docs\//));
  } finally {
    d.done();
  }
});

test('commit subjects on an item branch that miss the item ID only warn', () => {
  const r = repo();
  try {
    assert.ok(has(r.subjects().warnings, /should end with \[FEAT-001\].*build/));
    assert.deepEqual(r.subjects('fix/typo').warnings, [], 'a branch without an item has no convention to check');
  } finally {
    r.done();
  }
  const ok = repo({ code: false });
  try {
    ok.write('src/reset.ts', 'export const reset = 1;\n');
    ok.commit('feat(reset): send one link [FEAT-001]');
    assert.deepEqual(ok.subjects().warnings, []);
    assert.ok(has(ok.subjects('feat/FEAT-001-T01-reset').warnings, /should end with \[FEAT-001-T01\]/));
  } finally {
    ok.done();
  }
});

test('manual checks need a passed result, a verifier and a confirmation date before "ready for PR"', () => {
  const manual = (row) => `${read(REVIEW)}\n## 5. Manual checks\n\n| Check | Procedure | Expected | Result | Verifier | Confirmed |\n|---|---|---|---|---|---|\n${row}\n`;
  assert.deepEqual(reviewErrors(manual('| email layout | open mail catcher | matches ui.md §6 | passed | Lan | 2026-12-07 |')), []);
  assert.deepEqual(reviewErrors(manual('| None. | | | | | |')), []);
  assert.ok(has(reviewErrors(manual('| email layout | open | matches | not run | Lan | 2026-12-07 |')), /"email layout" is "not run"/));
  assert.ok(has(reviewErrors(manual('| email layout | open | matches | passed | | 2026-12-07 |')), /names no verifier/));
  assert.ok(has(reviewErrors(manual('| email layout | open | matches | passed | Lan | |')), /no confirmation date/));
  const changes = manual('| email layout | open | matches | not run | | |').replace('**Verdict:** ready for PR', '**Verdict:** changes required');
  assert.deepEqual(reviewErrors(changes), []);
});

// ---- Format 2: claims need evidence

test('Format 2: Implemented needs code and a test; other rows need a finding or a "Not verified" entry', () => {
  const r = read(REVIEW);
  assert.ok(has(reviewErrors(r.replace('`password-reset.spec.ts` "refuses a used link" (API)', '—')), /AC-002 is Implemented but names no test/));
  assert.ok(has(reviewErrors(r.replace('| AC-002 | Implemented |', '| AC-002 | Partial |')), /AC-002 is Partial but no finding cites it/));
  assert.ok(has(reviewErrors(r.replace('| AC-002 | Implemented |', '| AC-002 | Not verifiable |')), /AC-002 is Not verifiable/));
  assert.deepEqual(reviewErrors(r.replace('| AC-002 | Implemented |', '| AC-002 | Not verifiable |').replace('## 4. Not verified\n\nNone.', '## 4. Not verified\n\n- AC-002: needs the mail provider sandbox')), []);
});

test('Format 2: "ready for PR" needs every Should fix deferred by the owner, and findings verified', () => {
  const r = read(REVIEW);
  const open = r.replace(/^- S1 deferred.*$/m, 'None.');
  assert.ok(has(reviewErrors(open), /S1 \(Should fix\) is open but the verdict is "ready for PR"/));
  assert.ok(!has(reviewErrors(open.replace('**Verdict:** ready for PR', '**Verdict:** changes required')), /S1/));
  assert.ok(has(reviewErrors(r.replace(/^- \*\*Verified:.*\n/m, '')), /finding S1 has no "Verified:"/));
});

test('Format 2: every axis is accounted for', () => {
  const r = read(REVIEW);
  assert.ok(has(reviewErrors(r.replace(/^\| data \| checked.*\n/m, '')), /does not list "data"/));
  assert.ok(has(reviewErrors(r.replace(/^\| tests \| checked/m, '| tests | not applicable')), /"tests" always applies/));
  assert.ok(has(reviewErrors(r.replace(/^(\| performance \| not applicable \|).*$/m, '$1 — |')), /"performance" does not say why/));
});

test('Format 2: UI claims need rendered evidence', () => {
  const r = read(REVIEW);
  assert.ok(has(reviewErrors(r.replace(/^\| Set new password.*\n/m, '')), /AC-002 is an @ui criterion marked Implemented but no "Browser evidence"/));
  assert.ok(has(reviewErrors(r.replace(/(\| Set new password.*)\| passed \|/, '$1| failed |')), /"Set new password: link used" is "failed"/));
});

test('records written before Format 2 keep the older rules', () => {
  const old = read(REVIEW).replace('> **Format:** 2\n', '').split('## 6.')[0].replace(/^- \*\*Verified:.*\n/m, '');
  assert.deepEqual(reviewErrors(old), []);
  assert.ok(has(reviewErrors(read(REVIEW).replace('**Format:** 2', '**Format:** 3')), /Format must be 2/));
});

test('a full ticket review lists every AC of the ticket', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ticket-acs-'));
  try {
    cpSync(fixture, dir, { recursive: true });
    writeFileSync(join(dir, REVIEW), read(REVIEW).replace(/^\| AC-002 .*\n/m, ''));
    assert.ok(has(checkFeatureEvidence(dir, model).errors, /full review of FEAT-001-T01 does not list its AC-002/));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('acceptance: every @ui AC is seen in a browser; a record accepted earlier only warns', () => {
  const a = read('acceptance.md');
  const reviews = checkFeatureEvidence(fixture, model).reviews;
  const run = (text) => checkAcceptance(text, model, reviews);
  assert.ok(has(run(a.replace(/^\| Set new password.*\n/m, '')).errors, /AC-002 is tagged @ui but no row/));
  assert.ok(has(run(a.replace(/(\| Set new password.*)\| passed \|/, '$1| not run |')).errors, /browser check of AC-002 did not pass/));
  const legacy = run(a.split('## 4.')[0]);
  assert.deepEqual(legacy.errors, []);
  assert.ok(has(legacy.warnings, /AC-002 \(@ui\) has no rendered evidence/));
});

const NA = (axis) => [new RegExp(`^\\| ${axis} \\| checked \\|.*$`, 'm'), `| ${axis} | not applicable | nothing relevant |`];

test('binding: a range touching security or UI files needs that axis checked', () => {
  const r = repo();
  const path = 'docs/features/FEAT-001-password-reset/reviews';
  const skip = (sha, axis) => {
    r.review(sha);
    const f = `${path}/FEAT-001-${sha.slice(0, 7)}.md`;
    r.write(f, readFileSync(join(r.root, f), 'utf8').replace(...NA(axis)));
    r.commit(`record without ${axis}`);
  };
  try {
    r.write('package.json', '{}\n');
    r.write('src/Reset.tsx', 'export {};\n');
    r.write('src/Reset.test.tsx', 'export {};\n');
    const sha = r.commit('dependency and screen');
    skip(sha, 'security');
    assert.ok(has(r.check().errors, /changes package\.json, so the security axis must be "checked"/));
    skip(sha, 'ui');
    assert.ok(has(r.check().errors, /changes src\/Reset\.tsx, so the ui axis must be "checked"/));
    r.review(sha);
    r.commit('complete record');
    assert.deepEqual(r.check().errors, []);
  } finally {
    r.done();
  }
});

test('binding: paths come from the config at the merge base, so a PR cannot loosen them', () => {
  const r = repo({ code: false });
  try {
    const config = (extra) => JSON.stringify({ version: 1, owner: 'o', defaultBranch: 'main', mergeMethod: 'merge', kitPath: 'k', tracker: { type: 'local' }, codeFolders: [], ...extra });
    r.write('sdlc.config.json', config({ securityPaths: ['billing/'] }));
    const base = r.commit('config on main');
    r.write('sdlc.config.json', config({}));
    r.write('billing/pay.ts', 'export {};\n');
    const sha = r.commit('loosen');
    r.review(sha, 'ready for PR', 'full', '', base);
    const f = `docs/features/FEAT-001-password-reset/reviews/FEAT-001-${sha.slice(0, 7)}.md`;
    r.write(f, readFileSync(join(r.root, f), 'utf8').replace(...NA('security')));
    r.commit('record');
    const { errors } = checkReviewBinding({ root: r.root, featuresRel: 'docs/features', head: 'HEAD', base, branch: 'feat/FEAT-001-reset' });
    assert.ok(has(errors, /changes billing\/pay\.ts, so the security axis/));
  } finally {
    r.done();
  }
});

test('binding: an old-format record, a full review that skips commits and a waiver after "changes required" fail', () => {
  const r = repo();
  try {
    r.write('src/more.ts', 'export {};\n');
    const later = r.commit('second commit');
    r.review(later, 'ready for PR', 'full', '', r.built);
    r.commit('record');
    assert.ok(has(r.check().errors, /leaves commits unreviewed/));
    const f = `docs/features/FEAT-001-password-reset/reviews/FEAT-001-${later.slice(0, 7)}.md`;
    r.review(later);
    r.write(f, readFileSync(join(r.root, f), 'utf8').replace('> **Format:** 2\n', ''));
    r.commit('old format');
    assert.ok(has(r.check().errors, /predates the stricter record/));
    r.review(later, 'changes required');
    r.commit('changes required');
    r.write('src/more.ts', 'export const a = 1;\n');
    const fixed = r.commit('fix');
    r.review(fixed, 'ready for PR', 'waiver', '', later);
    r.commit('waiver');
    assert.ok(has(r.check().errors, /a waiver cannot follow "changes required"/));
  } finally {
    r.done();
  }
});
