import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkArtifacts, main } from '../plugins/sdlc/scripts/check-artifacts.mjs';

const project = fileURLToPath(new URL('./fixtures/project', import.meta.url));
const feature = fileURLToPath(new URL('./fixtures/features/FEAT-001-password-reset', import.meta.url));

// A project made of the valid foundation fixture plus the valid feature fixture under docs/features.
function withProject(fn, { foundation = true, features = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'check-artifacts-'));
  if (foundation) cpSync(project, root, { recursive: true });
  if (features) {
    const dir = join(root, 'docs/features/FEAT-001-password-reset');
    cpSync(feature, dir, { recursive: true });
    // The feature fixture claims REQ-004 of another product; point it at the project fixture's FEAT-001 requirement.
    const spec = join(dir, 'spec.md');
    if (foundation) writeFileSync(spec, readFileSync(spec, 'utf8').replace('**Claims:** REQ-004', '**Claims:** REQ-001, UJ-01\n> **Basis:** 706737e8c85d').replaceAll('REQ-004', 'REQ-001'));
  }
  try {
    return fn(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

// Run main() with console output captured.
function run(argv, env = {}) {
  const lines = [];
  const { log, error } = console;
  console.log = (...a) => lines.push(a.join(' '));
  console.error = (...a) => lines.push(a.join(' '));
  try {
    return { code: main(argv, env), out: lines.join('\n') };
  } finally {
    console.log = log;
    console.error = error;
  }
}

test('a valid project passes with the foundation and every feature checked', () => {
  withProject((root) => {
    const { units } = checkArtifacts(root);
    assert.deepEqual(units.map((u) => u.name), ['foundation', join('docs', 'features', 'FEAT-001-password-reset')]);
    assert.ok(units.every((u) => u.errors.length === 0));
    assert.equal(run([root]).code, 0);
  });
});

test('a new project without docs/ passes and says what was skipped', () => {
  withProject((root) => {
    const r = run([root]);
    assert.equal(r.code, 0);
    assert.match(r.out, /foundation check skipped/);
    assert.match(r.out, /specification check skipped/);
  }, { foundation: false, features: false });
});

test('a mistake in a feature document warns and does not fail the gate', () => {
  withProject((root) => {
    const spec = join(root, 'docs/features/FEAT-001-password-reset/spec.md');
    writeFileSync(spec, readFileSync(spec, 'utf8').replace('@AC-002 @BR-001 @FR-003', '@AC-002 @BR-001'));
    const r = run([root]);
    assert.equal(r.code, 0);
    assert.match(r.out, /WARN  docs.features.FEAT-001-password-reset: .*FR-003 is not covered/);
  });
});

test('a mistake in a foundation document warns and does not fail the gate', () => {
  withProject((root) => {
    const prd = join(root, 'docs/product/PRD.md');
    writeFileSync(prd, readFileSync(prd, 'utf8').replace(/^>\s*\*\*Status:\*\*.*$/m, '> **Status:** approved'));
    const r = run([root]);
    assert.equal(r.code, 0);
    assert.match(r.out, /WARN  foundation: docs\/product\/PRD\.md: Status line/);
  });
});

test('a broken configuration is reported, not a failure', () => {
  withProject((root) => {
    writeFileSync(join(root, 'sdlc.config.json'), '{');
    const r = run([root]);
    assert.equal(r.code, 0);
    assert.match(r.out, /^WARN  sdlc\.config\.json: .*not valid JSON/m);
  });
});

test('a feature folder without spec.md is reported instead of being skipped', () => {
  withProject((root) => {
    mkdirSync(join(root, 'docs/features/FEAT-002-empty'));
    const r = run([root]);
    assert.equal(r.code, 0);
    assert.match(r.out, /WARN .*FEAT-002-empty: spec.md is missing/);
  });
});

test('an explicit features root that does not exist is reported', () => {
  withProject((root) => {
    assert.match(run(['--features', 'specs', root]).out, /^WARN  specs: features root specs not found/m);
    assert.equal(run([root], { SDLC_FEATURES_ROOT: 'specs' }).code, 0);
    assert.equal(run([root], { SDLC_FEATURES_ROOT: 'docs/features' }).code, 0);
  });
});

test('bad usage and a missing root are reported', () => {
  assert.equal(run([]).code, 2);
  assert.equal(run(['--features']).code, 2);
  assert.equal(run(['a', 'b']).code, 2);
  assert.equal(run([join(tmpdir(), 'sdlc-no-such-project')]).code, 1);
});

test('in GitHub Actions, findings become annotations and a job summary is written', () => {
  withProject((root) => {
    const spec = join(root, 'docs/features/FEAT-001-password-reset/spec.md');
    writeFileSync(spec, readFileSync(spec, 'utf8').replace('@AC-002 @BR-001 @FR-003', '@AC-002 @BR-001'));
    const summary = join(root, 'summary.md');
    const r = run([root], { GITHUB_ACTIONS: 'true', GITHUB_STEP_SUMMARY: summary });
    assert.equal(r.code, 0);
    assert.match(r.out, /^::warning title=SDLC artifacts::.*FR-003/m);
    const text = readFileSync(summary, 'utf8');
    assert.match(text, /SDLC artifacts: passed/);
    assert.match(text, /\| `foundation` \| passed \|/);
  });
});

test('evidence records are checked, and --head turns on review binding', () => {
  withProject((root) => {
    const acc = join(root, 'docs/features/FEAT-001-password-reset/acceptance.md');
    writeFileSync(acc, readFileSync(acc, 'utf8').replace(/^\| AC-002 .*\n/m, ''));
    const r = run([root]);
    assert.equal(r.code, 0);
    assert.match(r.out, /WARN .*AC-002 is missing from the acceptance matrix/);
    assert.match(r.out, /review binding not checked/);
    // Not a git repository: binding cannot be established; it is reported, never passed silently.
    const b = run(['--head', 'HEAD', root]);
    assert.equal(b.code, 0);
    assert.match(b.out, /WARN  review binding: head HEAD is not a commit/);
    const ci = run(['--head', 'HEAD', root], { GITHUB_ACTIONS: 'true' });
    assert.equal(ci.code, 0, 'in CI it reports and never fails');
    assert.match(ci.out, /^::warning .*head HEAD is not a commit/m);
  });
});
