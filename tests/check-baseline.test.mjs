import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { main } from '../plugins/sdlc/scripts/check-baseline.mjs';

const project = fileURLToPath(new URL('./fixtures/project', import.meta.url));
const feature = fileURLToPath(new URL('./fixtures/features/FEAT-001-password-reset', import.meta.url));
const FEAT = 'docs/features/FEAT-001-password-reset';
const REVIEW = readFileSync(join(feature, 'reviews/FEAT-001-T01-1111111.md'), 'utf8').replace('**Item:** FEAT-001-T01', '**Item:** FEAT-001');
const DESIGN = '# Design: password reset\n\n**APPROVED 2026-12-04** · review round 2\n\n## 1. Objective\n';
const tickets = (t1, t2) => `# FEAT-001: Password reset — Tickets

> **Status:** Approved 2026-12-05 (owner)

## 1. Tickets

| Ticket | Title | ACs | Depends on | State |
|---|---|---|---|---|
| FEAT-001-T01 | Request a reset link | AC-001 | none | ${t1} |
| FEAT-001-T02 | Use the link once | AC-002 | FEAT-001-T01 | ${t2} |
`;
const t01Review = REVIEW.replaceAll('1111111111111111111111111111111111111111', 'a'.repeat(40))
  .replace('1111111', 'aaaaaaa')
  .replace('**Item:** FEAT-001', '**Item:** FEAT-001-T01')
  .replace(/^\| (AC-002|FR-002|BR-001) .*\n/gm, '');

// A bare "origin" and a clone of it; `merge` commits on main and pushes, like merging a PR.
function setup({ remote = true } = {}) {
  const top = mkdtempSync(join(tmpdir(), 'check-baseline-'));
  const root = join(top, 'work');
  const run = (cwd, ...a) => execFileSync('git', ['-C', cwd, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  mkdirSync(root);
  run(root, 'init', '-q', '-b', 'main');
  for (const [k, v] of [['user.email', 't@example.com'], ['user.name', 't'], ['commit.gpgsign', 'false']]) run(root, 'config', k, v);
  if (remote) {
    run(top, 'init', '-q', '--bare', '-b', 'main', 'origin.git');
    run(root, 'remote', 'add', 'origin', join(top, 'origin.git'));
  }
  const write = (path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  const commit = (msg) => {
    run(root, 'add', '-A');
    run(root, 'commit', '-q', '--allow-empty', '-m', msg);
  };
  const merge = (msg) => {
    commit(msg);
    if (remote) run(root, 'push', '-q', 'origin', 'main');
  };
  // The foundation without environment.md, and the feature with its claims pointed at this PRD.
  cpSync(project, root, { recursive: true });
  rmSync(join(root, 'docs/environment.md'));
  const out = (argv) => {
    const lines = [];
    const { log, error } = console;
    console.log = (...a) => lines.push(a.join(' '));
    console.error = (...a) => lines.push(a.join(' '));
    try {
      return { code: main([...argv, root], {}), out: lines.join('\n') };
    } finally {
      console.log = log;
      console.error = error;
    }
  };
  const addFeature = () => {
    cpSync(feature, join(root, FEAT), { recursive: true });
    rmSync(join(root, FEAT, 'reviews'), { recursive: true });
    rmSync(join(root, FEAT, 'acceptance.md'));
    write(`${FEAT}/spec.md`, readFileSync(join(feature, 'spec.md'), 'utf8').replace('**Claims:** REQ-004', '**Claims:** REQ-001, UJ-01\n> **Basis:** 706737e8c85d').replaceAll('REQ-004', 'REQ-001'));
    write(`${FEAT}/design.md`, DESIGN);
  };
  return { root, write, commit, merge, out, addFeature, envText: readFileSync(join(project, 'docs/environment.md'), 'utf8'), done: () => rmSync(top, { recursive: true, force: true }) };
}

test('no remote: the check is blocked and does not read local files', () => {
  const s = setup({ remote: false });
  try {
    s.commit('foundation');
    const r = s.out([]);
    assert.equal(r.code, 3);
    assert.match(r.out, /^BLOCKED cannot refresh origin\/main/m);
  } finally {
    s.done();
  }
});

test('an approved document counts only once it is merged', () => {
  const s = setup();
  try {
    s.merge('foundation');
    assert.equal(s.out(['--blueprint']).code, 0, 'the blueprint is merged: scaffold may start');
    s.write('docs/environment.md', s.envText);
    s.commit('environment approved, on a branch only');
    const r = s.out([]);
    assert.equal(r.code, 0);
    assert.match(r.out, /environment.md is not on the baseline: merge the scaffold PR first/);
    s.merge('scaffold PR merged');
    assert.equal(s.out([]).code, 0);
  } finally {
    s.done();
  }
});

test('a merged environment.md counts although its Status line is still Draft; its gaps are shown', () => {
  const s = setup();
  try {
    const draft = s.envText.replace(/^> \*\*Status:.*$/m, '> **Status:** Draft');
    s.write('docs/environment.md', draft.replace(/^\| deliberate failure .*\n/m, ''));
    s.addFeature();
    s.write(`${FEAT}/tickets.md`, tickets('READY', 'BLOCKED'));
    s.merge('scaffold PR merged with a Draft status line');
    const r = s.out([]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^WARN {2}docs\/environment\.md: .*Enforcement proof needs/m);
    assert.equal(s.out(['--item', 'FEAT-001-T01']).code, 0);
  } finally {
    s.done();
  }
});

test('a PRD approved again after everything else does not block the next phase', () => {
  const s = setup();
  try {
    const prd = readFileSync(join(s.root, 'docs/product/PRD.md'), 'utf8');
    s.write('docs/environment.md', s.envText);
    s.write('docs/product/PRD.md', prd.replace('Approved 2026-11-21', 'Approved 2026-12-23'));
    s.merge('PRD amended');
    const r = s.out([]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^WARN .*catalog\.md was approved .* before docs\/product\/PRD\.md/m);
  } finally {
    s.done();
  }
});

test('architect starts only from a merged, approved product phase', () => {
  const s = setup();
  try {
    // Only the product documents exist on main.
    for (const d of ['docs/architecture', 'docs/conventions']) rmSync(join(s.root, d), { recursive: true });
    const catalog = readFileSync(join(s.root, 'docs/features/catalog.md'), 'utf8');
    s.write('docs/features/catalog.md', catalog.replace(/^> \*\*Status:.*$/m, '> **Status:** Draft'));
    s.merge('product with a draft catalog');
    let r = s.out(['--product']);
    assert.equal(r.code, 0);
    assert.match(r.out, /docs\/features\/catalog\.md \(feature catalog\) is not Approved on the baseline/);
    assert.match(r.out, /^WARN  architect: 1 entry condition\(s\) not met/m);
    s.write('docs/features/catalog.md', catalog);
    s.commit('catalog approved on the branch only');
    assert.equal(s.out(['--product']).code, 0, 'an approval on a branch does not count');
    s.merge('product PR merged');
    r = s.out(['--product']);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^OK {4}architect may start/m);
  } finally {
    s.done();
  }
});

test('build needs the spec set, design and tickets merged, and always takes a ticket', () => {
  const s = setup();
  try {
    s.write('docs/environment.md', s.envText);
    s.merge('foundation and scaffold');
    s.addFeature();
    s.write(`${FEAT}/tickets.md`, tickets('READY', 'BLOCKED'));
    s.commit('spec, design and tickets, not merged');
    const r = s.out(['--item', 'FEAT-001-T01']);
    assert.equal(r.code, 0);
    assert.match(r.out, /FEAT-001: no feature folder on the baseline/);
    s.merge('spec and plan PR merged');
    assert.equal(s.out(['--item', 'FEAT-001-T01']).code, 0);
    const whole = s.out(['--item', 'FEAT-001']);
    assert.equal(whole.code, 0);
    assert.match(whole.out, /build takes a ticket \(FEAT-NNN-TNN\), never the whole feature; pick one from tickets\.md/);
  } finally {
    s.done();
  }
});

test('build of a ticket needs it READY and its dependencies DONE on the baseline', () => {
  const s = setup();
  try {
    s.write('docs/environment.md', s.envText);
    s.addFeature();
    s.write(`${FEAT}/tickets.md`, tickets('READY', 'BLOCKED'));
    s.merge('spec, plan and tickets merged');
    assert.equal(s.out(['--item', 'FEAT-001-T01']).code, 0);
    const r = s.out(['--item', 'FEAT-001-T02']);
    assert.equal(r.code, 0);
    assert.match(r.out, /State on the baseline is BLOCKED/);
    assert.match(r.out, /dependency FEAT-001-T01 is READY on the baseline, not DONE/);
    assert.match(s.out(['--item', 'FEAT-001']).out, /build takes a ticket/);
    // T01's PR merges: its review record and DONE land on main together.
    s.write(`${FEAT}/reviews/FEAT-001-T01-aaaaaaa.md`, t01Review);
    s.write(`${FEAT}/tickets.md`, tickets('DONE', 'READY'));
    s.merge('T01 merged');
    assert.equal(s.out(['--item', 'FEAT-001-T02']).code, 0);
  } finally {
    s.done();
  }
});

test('a local spec that differs from the merged one is reported; ticket states are not', () => {
  const s = setup();
  try {
    s.write('docs/environment.md', s.envText);
    s.addFeature();
    s.write(`${FEAT}/tickets.md`, tickets('READY', 'BLOCKED'));
    s.merge('merged');
    s.write(`${FEAT}/tickets.md`, tickets('IN-PROGRESS', 'BLOCKED'));
    assert.doesNotMatch(s.out(['--item', 'FEAT-001-T01']).out, /differs from the baseline/);
    s.write(`${FEAT}/spec.md`, readFileSync(join(s.root, FEAT, 'spec.md'), 'utf8') + '\nLocal edit.\n');
    const r = s.out(['--item', 'FEAT-001-T01']);
    assert.equal(r.code, 0);
    assert.match(r.out, /WARN  spec.md in the working tree differs from the baseline/);
  } finally {
    s.done();
  }
});

test('a mistake in a merged document warns; a missing or unapproved one blocks', () => {
  const s = setup();
  const edit = (path, ...a) => {
    const before = readFileSync(join(s.root, path), 'utf8');
    const after = before.replace(...a);
    assert.notEqual(after, before);
    s.write(path, after);
    return () => s.write(path, before);
  };
  try {
    s.write('docs/environment.md', s.envText);
    s.addFeature();
    s.write(`${FEAT}/tickets.md`, tickets('Ready', 'BLOCKED'));
    edit('docs/product/PRD.md', '- **Authority:** owner\n', '');
    edit(`${FEAT}/spec.md`, '@AC-002 @BR-001 @FR-003', '@AC-002 @BR-001');
    s.merge('merged with mistakes');
    let r = s.out(['--item', 'FEAT-001-T01']);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^WARN .*CON-01 has no "Authority:"/m);
    assert.match(r.out, /^WARN .*FR-003 is not covered/m);
    for (const [path, re] of [[`${FEAT}/spec.md`, /spec\.md is not Approved/], [`${FEAT}/api.md`, /api\.md is not Approved/], ['docs/architecture/tech-stack.md', /tech-stack\.md is not Approved/]]) {
      const undo = edit(path, /^> \*\*Status:.*$/m, '> **Status:** Draft');
      s.merge('back to draft');
      r = s.out(['--item', 'FEAT-001-T01']);
      assert.equal(r.code, 0, path);
      assert.match(r.out, re);
      undo();
    }
    edit(`${FEAT}/spec.md`, /^## 11\..*$/m, 'Specification set');
    edit(`${FEAT}/spec.md`, /^> \*\*Status:.*$/m, '> **Status:** Draft');
    s.merge('no specification set and a draft');
    assert.match(s.out(['--item', 'FEAT-001-T01']).out, /^WARN .*spec\.md is not Approved/m);
  } finally {
    s.done();
  }
});

test('bad usage and an unknown ref', () => {
  const s = setup();
  try {
    s.merge('foundation');
    assert.equal(s.out(['--item']).code, 2);
    assert.equal(s.out(['--blueprint', '--item', 'FEAT-001']).code, 2);
    assert.equal(s.out(['--product', '--blueprint']).code, 2);
    assert.equal(s.out(['--ref', 'origin/nope', '--no-fetch']).code, 3);
    assert.equal(s.out(['--item', 'FEAT-1']).code, 0);
  } finally {
    s.done();
  }
});

test('a merged allow-work override lets a BLOCKED ticket start', () => {
  const s = setup();
  try {
    s.write('docs/environment.md', s.envText);
    s.addFeature();
    s.write(`${FEAT}/tickets.md`, `${tickets('READY', 'BLOCKED')}\n## 2. Ticket details\n\n### FEAT-001-T02: Use the link once\n\n- **Override:** 2026-12-08T09:30:00Z allow-work (owner): parallel demo; conditions: FEAT-001-T01 not DONE\n`);
    s.merge('override merged');
    const r = s.out(['--item', 'FEAT-001-T02']);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /allowed by the owner's allow-work override/);
  } finally {
    s.done();
  }
});
