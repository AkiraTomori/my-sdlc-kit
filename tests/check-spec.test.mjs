import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkFeature, parseStatus } from '../plugins/sdlc/scripts/check-spec.mjs';

const fixture = fileURLToPath(new URL('./fixtures/features/FEAT-001-password-reset', import.meta.url));

// Copy the valid fixture, apply edits, check it, clean up.
function variant(edits, opts) {
  const root = mkdtempSync(join(tmpdir(), 'check-spec-'));
  const dir = join(root, 'FEAT-001-password-reset');
  cpSync(fixture, dir, { recursive: true });
  for (const [file, fn] of Object.entries(edits)) {
    const p = join(dir, file);
    if (fn === null) rmSync(p);
    else writeFileSync(p, fn(readFileSync(p, 'utf8')));
  }
  try {
    return checkFeature(dir, opts);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const hasError = (r, re) => r.errors.some((e) => re.test(e));

test('the valid fixture passes, including --complete', () => {
  assert.deepEqual(checkFeature(fixture).errors, []);
  assert.deepEqual(checkFeature(fixture, { complete: true }).errors, []);
});

test('status lines are parsed', () => {
  assert.equal(parseStatus('> **Status:** Draft').kind, 'draft');
  assert.deepEqual(parseStatus('> **Status:** Approved 2026-12-01 (Akira)'), { kind: 'approved', date: '2026-12-01', owner: 'Akira' });
  assert.equal(parseStatus('> **Status:** approved').kind, 'invalid', 'an approval needs its date');
  assert.equal(parseStatus('> **Status:** draft').kind, 'draft');
  assert.equal(parseStatus('> Status: approved 2026-12-01').date, '2026-12-01');
  assert.equal(parseStatus('> **Status:** Approved 2026-12-01 (Akira) except §3').kind, 'invalid');
});

test('an FR without an acceptance criterion is an error', () => {
  const r = variant({ 'spec.md': (t) => t.replace('@AC-002 @BR-001 @FR-003', '@AC-002 @BR-001') });
  assert.ok(hasError(r, /FR-003 is not covered/));
});

test('an FR without a source is an error', () => {
  const r = variant({ 'spec.md': (t) => t.replace(' _(Source: BR-001)_', '') });
  assert.ok(hasError(r, /FR-003 has no "Source:"/));
});

test('duplicate AC IDs and missing AC tags are errors', () => {
  assert.ok(hasError(variant({ 'spec.md': (t) => t.replace('@AC-002 @BR-001', '@AC-001 @BR-001') }), /duplicate AC-001/));
  assert.ok(hasError(variant({ 'spec.md': (t) => t.replace('@AC-002 @BR-001', '@BR-001') }), /exactly one @AC-NNN/));
});

test('citing an undefined requirement is an error', () => {
  const r = variant({ 'spec.md': (t) => t.replace('@AC-001 @FR-001', '@AC-001 @FR-009 @FR-001') });
  assert.ok(hasError(r, /cites FR-009, which is not defined/));
});

test('specification set must agree with layer tags', () => {
  const r = variant({
    'spec.md': (t) => t.replace('| data | Required |', '| data | Not applicable |'),
    'data-impact.md': null,
  });
  assert.ok(hasError(r, /marks data Not applicable but AC-002 are tagged @data/));
});

test('a tagged AC missing from a downstream coverage table is an error', () => {
  const r = variant({ 'api.md': (t) => t.replace(/\| AC-002 \| completePasswordReset.*\n/, '') });
  assert.ok(hasError(r, /api\.md: AC-002 is tagged @api but missing from Coverage/));
});

test('coverage citing an unknown AC is an error', () => {
  const r = variant({ 'ui.md': (t) => t.replace('| AC-001 | Forgot password', '| AC-009 | Forgot password') });
  assert.ok(hasError(r, /Coverage cites AC-009/));
});

test('downstream approval before upstream approval only warns', () => {
  const r = variant({ 'api.md': (t) => t.replace('Approved 2026-12-02', 'Approved 2026-11-30') });
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => /api\.md was approved \(2026-11-30\) before spec\.md/.test(w)));
  const r2 = variant({ 'spec.md': (t) => t.replace('Approved 2026-12-01 (owner)', 'Draft') });
  assert.ok(hasError(r2, /api\.md is Approved but spec\.md is not/));
});

test('a missing required artifact is info while drafting and an error with --complete', () => {
  const edits = { 'ui.md': null };
  const drafting = variant(edits);
  assert.deepEqual(drafting.errors, []);
  assert.ok(drafting.info.some((i) => /ui\.md not written yet/.test(i)));
  assert.ok(hasError(variant(edits, { complete: true }), /ui\.md not written yet/));
});

test('unknown lower-case tags are errors', () => {
  const r = variant({ 'spec.md': (t) => t.replace('@api @ui @acceptance\n  Scenario: Request', '@api @frontend @acceptance\n  Scenario: Request') });
  assert.ok(hasError(r, /unknown tag @frontend/));
});

test('an approved spec needs at least one @acceptance scenario', () => {
  const r = variant({ 'spec.md': (t) => t.replace(' @acceptance\n', '\n') });
  assert.ok(hasError(r, /no scenario is tagged @acceptance/));
  const d = variant({ 'spec.md': (t) => t.replace(' @acceptance\n', '\n').replace(/^> \*\*Status:.*$/m, '> **Status:** Draft') });
  assert.ok(!hasError(d, /@acceptance/) && d.info.some((i) => /@acceptance/.test(i)), 'a Draft spec is only told');
  assert.deepEqual([...variant({}).model.acceptanceAc], ['AC-001']);
});

test('a feature with a ui step must have a prototype viewed in a browser', () => {
  assert.ok(hasError(variant({ 'ui-prototype/index.html': null }), /ui-prototype\/index\.html does not exist/));
  assert.ok(hasError(variant({ 'ui.md': (t) => t.replace(/^> \*\*Prototype:.*\n/m, '> **Prototype:** none\n') }), /"Prototype:" must link ui-prototype\/README\.md/));
  assert.ok(hasError(variant({ 'ui-prototype/README.md': (t) => t.replace(/^\| 375×812 .*\n\| 1280×800 .*\n/m, '') }), /records no viewport viewed/));
  assert.ok(hasError(variant({ 'ui-prototype/README.md': (t) => t.replace('| 2026-12-04 |\n| 1280', '| yesterday |\n| 1280') }), /Viewed must be a date/));
  assert.ok(hasError(variant({ 'ui-prototype/README.md': (t) => t.replace('| 375×812 | all |', '| 375×812 | <states> |') }), /row "375×812" is incomplete/));
  const d = variant({ 'ui-prototype/index.html': null, 'ui.md': (t) => t.replace(/^> \*\*Status:.*$/m, '> **Status:** Draft') });
  assert.ok(!hasError(d, /ui-prototype/) && d.info.some((i) => /index\.html does not exist/.test(i)), 'a Draft ui.md is only told');
});
