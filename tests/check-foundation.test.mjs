import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkFoundation, parseEntries } from '../plugins/sdlc/scripts/check-foundation.mjs';

const fixture = fileURLToPath(new URL('./fixtures/project', import.meta.url));
const ADR = 'docs/architecture/decisions/ADR-001-full-text-search-in-postgres.md';

// Copy the valid fixture, apply edits (fn → rewrite, null → delete, string → create), check, clean up.
function variant(edits, opts) {
  const root = mkdtempSync(join(tmpdir(), 'check-foundation-'));
  cpSync(fixture, root, { recursive: true });
  for (const [file, fn] of Object.entries(edits)) {
    const p = join(root, file);
    if (fn === null) rmSync(p, { recursive: true });
    else if (typeof fn === 'string') {
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, fn);
    } else writeFileSync(p, fn(readFileSync(p, 'utf8')));
  }
  try {
    return checkFoundation(root, opts);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
const hasError = (r, re) => r.errors.some((e) => re.test(e));
const onlyWarns = (r, re) => {
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => re.test(w)), r.warnings.join('\n'));
};

test('the example project passes, including --complete', () => {
  assert.deepEqual(checkFoundation(fixture).errors, []);
  assert.deepEqual(checkFoundation(fixture, { complete: true }).errors, []);
});

test('entries and fields are parsed at any heading level', () => {
  const e = parseEntries('## 7. X\n\n### Area\n\n#### REQ-001: A\n\n- **Supports:** UJ-01\n\n### QR-01: B\n');
  assert.deepEqual(e.map((x) => x.id), ['REQ-001', 'QR-01']);
  assert.equal(e[0].fields.supports, 'UJ-01');
});

test('proposal needs two options and a chosen, non-eliminated option', () => {
  const p = 'docs/product/proposal.md';
  assert.ok(hasError(variant({ [p]: (t) => t.replace(/### OPT-02[\s\S]*?## 6/, '## 6') }), /at least two OPT- options/));
  assert.ok(hasError(variant({ [p]: (t) => t.replace('**Chosen:** OPT-01', '**Chosen:** OPT-02') }), /OPT-02 was eliminated/));
  assert.ok(hasError(variant({ [p]: (t) => t.replace('- **Chosen:** OPT-01\n', '') }), /no "Chosen: OPT-NN"/));
});

test('PRD traceability: goal without metric, journey without requirement, bad Supports', () => {
  const p = 'docs/product/PRD.md';
  assert.ok(hasError(variant({ [p]: (t) => t.replace('- **Measures:** G-01', '- **Measures:** none') }), /G-01 has no success metric/));
  assert.ok(hasError(variant({ [p]: (t) => t.replaceAll('- **Supports:** UJ-01', '- **Supports:** G-01') }), /UJ-01 is not covered by any REQ-/));
  assert.ok(hasError(variant({ [p]: (t) => t.replace('- **Supports:** UJ-01\n- **Verification basis:** a created', '- **Supports:** UJ-09\n- **Verification basis:** a created') }), /REQ-001 supports UJ-09, which is not defined/));
  assert.ok(hasError(variant({ [p]: (t) => t.replace('- **Target:** median under 20 s\n', '') }), /SC-01 has no "Target:"/));
  assert.ok(hasError(variant({ [p]: (t) => t.replace('- **Authority:** owner\n', '') }), /CON-01 has no "Authority:"/));
});

test('catalog: uncovered requirement, unknown cover, dependency cycle and order', () => {
  const c = 'docs/features/catalog.md';
  assert.ok(hasError(variant({ [c]: (t) => t.replace('REQ-002, UJ-01', 'UJ-01') }), /REQ-002 is not covered by any feature/));
  assert.ok(hasError(variant({ [c]: (t) => t.replace('REQ-001, UJ-01', 'REQ-001, REQ-009, UJ-01') }), /covers REQ-009, which is not in the PRD/));
  assert.ok(hasError(variant({ [c]: (t) => t.replace('- **Depends on:** none', '- **Depends on:** FEAT-002') }), /dependency cycle/));
  assert.ok(hasError(variant({ [c]: (t) => t.replace('- **Depends on:** none', '- **Depends on:** FEAT-001') }), /FEAT-001 depends on itself/));
});

test('catalog: beneficiary, exclusions, demonstration and quality are required once approved', () => {
  const c = 'docs/features/catalog.md';
  assert.ok(hasError(variant({ [c]: (t) => t.replace(/- \*\*Demonstration:\*\* a signed-in.*\n/, '') }), /FEAT-001 has no "demonstration:"/));
  const d = variant({ [c]: (t) => t.replace('Approved 2026-11-22 (owner)', 'Draft').replace(/- \*\*Excludes:\*\* sharing.*\n/, '') });
  assert.ok(!hasError(d, /has no "excludes:"/) && d.warnings.some((w) => /FEAT-001 has no "excludes:"/.test(w)), 'a Draft catalog only warns');
  assert.ok(hasError(variant({ [c]: (t) => t.replace('- **Quality:** none', '- **Quality:** fast') }), /"Quality:" must be "none" or name QR- IDs/));
  assert.ok(hasError(variant({ [c]: (t) => t.replace('- **Quality:** QR-01', '- **Quality:** QR-07') }), /quality cites QR-07, which is not in the PRD/));
  assert.ok(hasError(variant({ [c]: (t) => t.replace('- **Beneficiary:** student', '- **Beneficiary:** <role>') }), /"beneficiary" still has a placeholder/));
});

test('feature folders must be in the catalog and claims must exist in the PRD', () => {
  assert.ok(hasError(variant({ 'docs/features/FEAT-009-x/spec.md': '# FEAT-009: X\n' }), /FEAT-009 is not in the catalog/));
  const r = variant({ 'docs/features/FEAT-001-write/spec.md': '# FEAT-001: Write\n\n> **Claims:** REQ-001, REQ-007\n' });
  assert.ok(hasError(r, /claims REQ-007, which is not in the PRD/));
});

const SPEC = (status, claims, nfr = '', basis = 'ff31c1e88918') => `# FEAT-002: Search\n\n> **Status:** ${status}\n> **Claims:** ${claims}\n> **Basis:** ${basis}\n\n## 7. Quality requirements\n\n${nfr}`;
const NFR = '### NFR-001: Search latency\n\nThe search MUST answer in time.\n\n- **Source:** QR-01\n- **Assessed by:** load test\n';
const specAt = (s) => ({ 'docs/features/FEAT-002-search/spec.md': s });

test('spec claims must equal the catalog covers, both ways', () => {
  assert.deepEqual(variant(specAt(SPEC('Approved 2026-12-01 (owner)', 'REQ-002, UJ-01', NFR))).errors, []);
  assert.ok(hasError(variant(specAt(SPEC('Approved 2026-12-01 (owner)', 'REQ-002', NFR))), /does not claim UJ-01, which the catalog lists/));
  assert.ok(hasError(variant(specAt(SPEC('Approved 2026-12-01 (owner)', 'REQ-001, REQ-002, UJ-01', NFR))), /claims REQ-001, which the catalog does not list under FEAT-002/));
  assert.ok(hasError(variant(specAt('# FEAT-002: Search\n\n> **Status:** Approved 2026-12-01 (owner)\n')), /no "Claims:" line/));
  const d = variant(specAt(SPEC('Draft', 'REQ-002', NFR)));
  assert.ok(!hasError(d, /does not claim/) && d.warnings.some((w) => /does not claim UJ-01/.test(w)), 'a Draft spec only warns');
});

test('freshness: an approved spec whose upstream basis changed or is missing only warns', () => {
  const ok = SPEC('Approved 2026-12-01 (owner)', 'REQ-002, UJ-01', NFR);
  assert.deepEqual(variant(specAt(ok)).errors, []);
  onlyWarns(variant(specAt(ok.replace(/^> \*\*Basis:.*\n/m, ''))), /Approved without "> \*\*Basis:\*\* ff31c1e88918"/);
  const prd = 'docs/product/PRD.md';
  const changed = variant({ ...specAt(ok), [prd]: (t) => t.replace(/(#### REQ-002: [^\n]*\n\n)([^\n]+)/, '$1$2 Also by tag.') });
  onlyWarns(changed, /FEAT-002 or the PRD entries it claims \(REQ-002, UJ-01\) changed since the spec was approved/);
  const c = 'docs/features/catalog.md';
  onlyWarns(variant({ ...specAt(ok), [c]: (t) => t.replace("searching other students' notes", 'searching shared notes') }), /changed since the spec was approved/);
  const reprioritized = (t) => {
    const out = t.replace(/(Quality:\*\* QR-01[^\n]*\n(?:.*\n)*?- \*\*Priority:\*\*) P1: G-01/, '$1 P2: later');
    assert.notEqual(out, t);
    return out;
  };
  assert.deepEqual(variant({ ...specAt(ok), [c]: reprioritized }).warnings.filter((w) => /changed since/.test(w)), [], 'priority is not part of the basis');
  assert.deepEqual(variant({ ...specAt(ok), [c]: (t) => t + '\n### FEAT-003: Export\n\n- **Outcome:** x\n' }).warnings.filter((e) => /changed since/.test(e)), [], 'another feature added to the catalog does not stale this spec');
  const d = variant(specAt(SPEC('Draft', 'REQ-002, UJ-01', NFR, 'none')));
  assert.ok(d.info.some((i) => /on approval record "> \*\*Basis:\*\* ff31c1e88918"/.test(i)));
});

test('a quality share in the catalog needs an NFR with that source', () => {
  assert.ok(hasError(variant(specAt(SPEC('Approved 2026-12-01 (owner)', 'REQ-002, UJ-01'))), /share of QR-01 but no NFR- in §7 has "Source: QR-01"/));
  assert.ok(hasError(variant(specAt(SPEC('Approved 2026-12-01 (owner)', 'REQ-002, UJ-01', NFR.replace('QR-01', 'CON-01')))), /share of QR-01/));
});

test('system design: every QR appears, drivers cite real IDs and ADRs', () => {
  const s = 'docs/architecture/system-design.md';
  assert.ok(hasError(variant({ [s]: (t) => t.replace('- **Source:** QR-01', '- **Source:** REQ-002') }), /QR-01 from the PRD appears nowhere/));
  assert.ok(hasError(variant({ [s]: (t) => t.replace('- **Addressed by:** ADR-001', '- **Addressed by:** ADR-007') }), /addressed by ADR-007, which does not exist/));
  assert.ok(hasError(variant({ [s]: (t) => t.replace('- **Source:** CON-01', '- **Source:** CON-05') }), /cites CON-05, which is not in the PRD/));
});

test('ADRs need two options, drivers and a matching title', () => {
  assert.ok(hasError(variant({ [ADR]: (t) => t.replace(/### Dedicated search engine[\s\S]*?## Decision/, '## Decision') }), /at least two options/));
  assert.ok(hasError(variant({ [ADR]: (t) => t.replace('# ADR-001:', '# ADR-002:') }), /title must start with "# ADR-001:"/));
  assert.ok(hasError(variant({ [ADR]: (t) => t.replace('- DRV-01\n', '- DRV-09\n') }), /cites DRV-09, which is not in the system design/));
});

test('stack choices need two candidates or a reason', () => {
  const r = variant({ 'docs/architecture/tech-stack.md': (t) => t.replace('Node.js + Fastify, Node.js + Express', 'Node.js + Fastify') });
  assert.ok(hasError(r, /STK-01 needs at least two candidates/));
});

test('stack choices carry version, pin, placement and dated facts', () => {
  const s = 'docs/architecture/tech-stack.md';
  assert.ok(hasError(variant({ [s]: (t) => t.replace(/- \*\*Pinned by:\*\* `engines`.*\n/, '') }), /STK-01 has no "pinned by:"/));
  assert.ok(hasError(variant({ [s]: (t) => t.replace('- **Version:** 17.x', '- **Version:** latest') }), /STK-02 "Version:" must name a version/));
  assert.ok(hasError(variant({ [s]: (t) => t.replace('(postgresql.org versioning policy, checked 2026-11-24)', '(postgresql.org)').replace('until 2029-11-08 ', '') }), /STK-02 "Facts checked:" needs a source with the date/));
  const u = variant({ [s]: (t) => t.replace(/- \*\*Facts checked:\*\* PostgreSQL.*$/m, '- **Facts checked:** unverified') });
  assert.ok(!hasError(u, /Facts checked/) && u.warnings.some((w) => /STK-02 has unverified facts/.test(w)));
  const d = variant({ [s]: (t) => t.replace('Approved 2026-11-25 (owner)', 'Draft').replace(/- \*\*Runs on:\*\* managed.*\n/, '') });
  assert.ok(!hasError(d, /has no "runs on:"/) && d.warnings.some((w) => /STK-02 has no "runs on:"/.test(w)), 'a Draft stack only warns');
});

test('test strategy must check every quality scenario and fitness function', () => {
  const r = variant({ 'docs/conventions/test-strategy.md': (t) => t.replace(/\| CHK-002.*\n/, '') });
  assert.ok(hasError(r, /FF-01 from the system design has no check/));
});

test('test strategy: runs, sources, locations, verifiers, obligations and isolation', () => {
  const s = 'docs/conventions/test-strategy.md';
  const row2 = (fn) => variant({ [s]: (t) => t.replace(/^\| CHK-002 .*$/m, fn) });
  assert.ok(hasError(row2((l) => l.replace('| PR |', '| sometimes |')), /CHK-002 Runs must be one or more of local, pr/));
  assert.ok(hasError(row2((l) => l.replace('module boundaries, FF-01', 'module boundaries')), /CHK-002 risk cites no source ID/));
  assert.ok(hasError(row2((l) => l.replace('| `eslint.config.js` boundary rule |', '|  |')), /CHK-002 has no Location/));
  assert.ok(hasError(row2((l) => l.replace('| static |', '| integration |')), /CHK-002 runs on PR at layer "integration", which has no row in Scaffold obligations/));
  assert.ok(hasError(row2((l) => l.replace('| static |', '| manual |')), /CHK-002 is manual but names no verifier role/));
  assert.ok(!hasError(row2((l) => l.replace('| static |', '| manual |').replace('boundary rule', 'procedure; verifier: tech lead')), /CHK-002/));
  assert.ok(hasError(variant({ [s]: (t) => t.replace(/^\| static \| none .*\n/m, '') }), /scaffold obligation "static" has no row in "Test data and isolation"/));
  assert.ok(hasError(variant({ [s]: (t) => t.replace(' Location |', '').replace(/\| `perf\/search\.k6\.js` \|/, '').replace(/ `eslint\.config\.js` boundary rule \|/, '').replace('|---|---|---|---|---|---|---|---|', '|---|---|---|---|---|---|---|') }), /has no "Location" column/));
  const d = variant({ [s]: (t) => t.replace('Approved 2026-11-28 (owner)', 'Draft').replace('module boundaries, FF-01', 'module boundaries, FF-01').replace(/^\| static \| none .*\n/m, '') }, {});
  assert.ok(!hasError(d, /Test data and isolation/) && d.warnings.some((w) => /Test data and isolation/.test(w)), 'a Draft strategy only warns');
});

test('blueprint set governs which documents may exist and are required', () => {
  assert.ok(hasError(variant({ 'docs/ui/README.md': '# UI\n\n> **Status:** Draft\n' }), /docs\/ui\/README\.md exists but the Blueprint set marks ui Not applicable/));
  const r = variant({ 'docs/architecture/README.md': (t) => t.replace('| ui | Not applicable | example fixture keeps UI out |', '| ui | Required | web client |') }, { complete: true });
  assert.ok(hasError(r, /docs\/ui\/README\.md is missing/));
});

test('UI foundations need their tokens and prototype', () => {
  const edits = {
    'docs/architecture/README.md': (t) => t.replace('| ui | Not applicable | example fixture keeps UI out |', '| ui | Required | web client |'),
    'docs/ui/README.md': '# UI\n\n> **Status:** Draft\n> **Tokens:** [tokens.css](tokens.css)\n',
  };
  const r = variant(edits);
  assert.ok(hasError(r, /tokens file tokens\.css does not exist/));
  assert.ok(hasError(r, /prototype\/index\.html does not exist/));
});

test('approval order: upstream must be Approved; an upstream approved again later only warns', () => {
  assert.ok(hasError(variant({ 'docs/product/PRD.md': (t) => t.replace('Approved 2026-11-21 (owner)', 'Draft') }), /catalog\.md is Approved but docs\/product\/PRD\.md is not/));
  onlyWarns(variant({ 'docs/architecture/tech-stack.md': (t) => t.replace('Approved 2026-11-25', 'Approved 2026-11-23') }), /tech-stack\.md was approved \(2026-11-23\) before docs\/architecture\/system-design\.md/);
  onlyWarns(variant({ 'docs/product/PRD.md': (t) => t.replace('Approved 2026-11-21', 'Approved 2026-12-23') }, { complete: true }), /catalog\.md was approved .* before docs\/product\/PRD\.md \(2026-12-23\)/);
});

// ---- environment.md (scaffold)
const ENV = 'docs/environment.md';
const draft = (t) => t.replace(/^> \*\*Status:.*$/m, '> **Status:** Draft');

test('the blueprint is complete without environment.md; scaffold comes after it', () => {
  assert.deepEqual(variant({ [ENV]: null }, { complete: true }).errors, []);
});

test('every scaffold obligation needs a harness row', () => {
  const r = variant({ [ENV]: (t) => t.replace(/^\| static \| eslint .*\n/m, '') });
  assert.ok(hasError(r, /scaffold obligation "static" .* no row in §4/));
  const d = variant({ [ENV]: (t) => draft(t).replace(/^\| static \| eslint .*\n/m, '') });
  assert.ok(!hasError(d, /scaffold obligation/), 'a Draft environment reports gaps as info');
  assert.ok(d.info.some((i) => /scaffold obligation "static"/.test(i)));
});

test('a CHK that runs on PR must be wired into a harness or CI job', () => {
  const r = variant({ [ENV]: (t) => t.replace(/CHK-002/g, 'none') });
  assert.ok(hasError(r, /CHK-002 runs on PR but no §4 harness or §5 CI job runs it/));
});

test('the enforcement proof needs a failed and a passed run', () => {
  const r = variant({ [ENV]: (t) => t.replace(/^\| deliberate failure .*\n/m, '') });
  assert.ok(hasError(r, /Enforcement proof needs/));
  const h = variant({ [ENV]: (t) => t.replace('deliberate failure failed; restored passed', 'discovered; passes') });
  assert.ok(hasError(h, /Proof does not show a deliberate failure/));
});

test('commands must have passed, a verify command must exist, and no placeholder may remain', () => {
  assert.ok(hasError(variant({ [ENV]: (t) => t.replace('| `npm ci` | 5555555 | passed |', '| `npm ci` | 5555555 | failed |') }), /command "setup" is not verified/));
  assert.ok(hasError(variant({ [ENV]: (t) => t.replace('| verify |', '| gate |') }), /no "verify"/));
  assert.ok(hasError(variant({ [ENV]: (t) => t.replace('| web |', '| <unit> |') }), /still has <placeholders>/));
});

test('environment.md approved before the test strategy warns; its sections are required', () => {
  const r = variant({ [ENV]: (t) => t.replace('Approved 2026-11-30', 'Approved 2026-11-01') });
  onlyWarns(r, /environment.md was approved .* before docs\/conventions\/test-strategy.md/);
  assert.ok(hasError(variant({ [ENV]: (t) => t.replace('## 5. CI', '## 5. Pipelines') }), /section "## N. CI" is missing/));
});

// ---- docs/conventions/patterns.md
const PAT = 'docs/conventions/patterns.md';
const patterns = ({ status = 'Approved 2027-01-15 (owner)', follow = '`src/orders/orders.controller.ts`', avoid = '`src/legacy/**` → the shared error types', id = 'CV-PAT-01' } = {}) =>
  `# Conventions: patterns\n\n> **Status:** ${status}\n> **Owner:** owner\n\n## 1. Rules\n\n### ${id}: new endpoint\n\n- **Applies to:** \`src/**\`\n- **Follow:** ${follow}\n- **Avoid:** ${avoid}\n- **Why:** review of FEAT-001-T01\n- **Enforced by:** review\n`;
const CODE = { 'src/orders/orders.controller.ts': 'export {};\n', 'src/legacy/old.ts': 'export {};\n' };

test('patterns.md may be approved long after the blueprint without reopening it', () => {
  const r = variant({ ...CODE, [PAT]: patterns() }, { complete: true });
  assert.deepEqual(r.errors, []);
  assert.ok(!r.warnings.some((w) => /patterns\.md/.test(w)));
  const other = variant({ 'docs/conventions/late.md': patterns() });
  onlyWarns(other, /test-strategy\.md was approved .* before/); // any other convention file stays in the approval order
  assert.ok(hasError(variant({ ...CODE, [PAT]: patterns(), 'docs/conventions/backend.md': null }, { complete: true }), /docs\/conventions\/\*\.md is missing/), 'patterns alone are not the conventions');
});

test('patterns.md warns when an example or the code to avoid is gone', () => {
  const r = variant({ [PAT]: patterns() });
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => /CV-PAT-01 follows `src\/orders\/orders\.controller\.ts`, which does not exist/.test(w)));
  assert.ok(r.warnings.some((w) => /CV-PAT-01 avoids `src\/legacy\/\*\*`, which does not exist/.test(w)));
  const line = variant({ ...CODE, [PAT]: patterns({ follow: '`src/orders/orders.controller.ts:12-40` `OrdersController`' }) });
  assert.ok(!line.warnings.some((w) => /patterns\.md/.test(w)), 'line numbers and symbols are not part of the path');
});

test('patterns.md rules are complete once approved', () => {
  const bad = (o) => variant({ ...CODE, [PAT]: patterns(o) });
  assert.ok(hasError(bad({ follow: 'the orders controller' }), /"Follow:" names no example path/));
  assert.ok(hasError(bad({ avoid: '`src/legacy/**`' }), /"Avoid:" does not say what to use instead/));
  assert.ok(!hasError(bad({ avoid: 'none' }), /Avoid/));
  assert.ok(hasError(bad({ id: 'CV-BE-01' }), /must be "CV-PAT-NN/));
  assert.ok(hasError(variant({ [PAT]: patterns().replace(/^- \*\*Why.*\n/m, '') }), /CV-PAT-01 has no "Why:"/));
  assert.ok(hasError(variant({ [PAT]: patterns().split('### ')[0] }), /no CV-PAT-NN rule/));
  assert.ok(hasError(bad({ status: 'soon' }), /patterns\.md: invalid or missing Status/));
  const draft = bad({ status: 'Draft', follow: 'x' });
  assert.ok(!hasError(draft, /patterns/) && draft.warnings.some((w) => /Follow/.test(w)));
});
