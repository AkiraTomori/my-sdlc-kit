#!/usr/bin/env node
// Validate a feature specification set produced by /sdlc:spec.
// Usage: node check-spec.mjs [--complete] <feature-folder | features-root> [...]
// Exit code 1 when any error is found. No dependencies; Node >= 18.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const LAYERS = ['api', 'data', 'ui'];
const ARTIFACT = { api: 'api.md', data: 'data-impact.md', ui: 'ui.md' };
// Read leniently: letter case, bold and the owner's name may be missing; the date may not.
const STATUS_RE = /^>\s*(?:\*\*)?Status:(?:\*\*)?\s*(.+?)\s*$/im;
const APPROVED_RE = /^Approved\s+(\d{4}-\d{2}-\d{2})(?:\s*\((.+)\))?\.?$/i;

export function parseStatus(text) {
  const m = text.match(STATUS_RE);
  if (!m) return { kind: 'missing' };
  const value = m[1];
  if (/^draft\.?$/i.test(value)) return { kind: 'draft' };
  const a = value.match(APPROVED_RE);
  if (a) return { kind: 'approved', date: a[1], owner: a[2] };
  return { kind: 'invalid', value };
}

function sections(text) {
  // Map "N" -> body for headings "## N. Title" outside code fences.
  const out = new Map();
  let current = null;
  let fence = false;
  for (const line of text.split('\n')) {
    if (/^\s*```/.test(line)) fence = !fence;
    const h = !fence && line.match(/^## (\d+)\.\s+(.+?)\s*$/);
    if (h) {
      current = { num: h[1], title: h[2], lines: [] };
      out.set(h[1], current);
      continue;
    }
    if (current) current.lines.push(line);
  }
  return out;
}

function sectionByTitle(text, title) {
  for (const s of sections(text).values()) {
    if (s.title.toLowerCase() === title.toLowerCase()) return s.lines.join('\n');
  }
  return null;
}

function definitions(text, prefix) {
  const re = new RegExp(`^\\s*-\\s+\\*\\*(${prefix}-\\d{3,}):\\*\\*(.*)$`, 'gm');
  const out = [];
  for (const m of text.matchAll(re)) out.push({ id: m[1], line: m[2] });
  return out;
}

export function parseScenarios(text) {
  const sec = sections(text).get('9');
  if (!sec) return { scenarios: [], found: false };
  const body = sec.lines.join('\n');
  const block = body.match(/```gherkin\n([\s\S]*?)```/);
  if (!block) return { scenarios: [], found: false };
  const lines = block[1].split('\n');
  const scenarios = [];
  let pendingTags = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('@')) {
      pendingTags.push(...line.split(/\s+/).filter(Boolean));
      continue;
    }
    const s = line.match(/^Scenario(?: Outline)?:\s*(.*)$/);
    if (s) {
      scenarios.push({ title: s[1], tags: pendingTags });
      pendingTags = [];
      continue;
    }
    if (line && !line.startsWith('#')) pendingTags = [];
  }
  return { scenarios, found: true };
}

function parseSpecSet(text) {
  const sec = sections(text).get('11');
  const result = {};
  if (!sec) return null;
  for (const line of sec.lines) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 4) continue;
    const step = cells[1]?.toLowerCase();
    if (!LAYERS.includes(step)) continue;
    const app = cells[2]?.toLowerCase();
    result[step] = app === 'required' ? 'required' : app === 'not applicable' ? 'na' : 'invalid';
  }
  return result;
}

/**
 * Every feature with a ui step has a prototype: ui-prototype/index.html and a README whose "Browser check"
 * table records each viewport viewed (states, keyboard, date). Gaps are errors once ui.md is Approved.
 */
function checkPrototype(dir, uiText, strict, info) {
  const errors = [];
  const gap = (msg) => (strict ? errors : info).push(`ui-prototype: ${msg}`);
  const header = uiText.match(/^>\s*\*\*Prototype:\*\*\s*(.*)$/m)?.[1] ?? '';
  if (!/ui-prototype\/README\.md/.test(header)) gap('ui.md "Prototype:" must link ui-prototype/README.md (a prototype is required whenever ui applies)');
  if (!existsSync(join(dir, 'ui-prototype', 'index.html'))) gap('ui-prototype/index.html does not exist');
  const readme = join(dir, 'ui-prototype', 'README.md');
  if (!existsSync(readme)) {
    gap('ui-prototype/README.md does not exist');
    return errors;
  }
  const rows = tableRowsBy(readFileSync(readme, 'utf8'), 'Browser check');
  if (rows.length === 0) gap('README.md "Browser check" records no viewport viewed in a real browser');
  for (const r of rows) {
    const [viewport, states, keyboard, viewed] = r;
    if ([viewport, states, keyboard, viewed].some((c) => !c || c.includes('<'))) gap(`README.md "Browser check" row "${viewport}" is incomplete`);
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(viewed)) gap(`README.md "Browser check" row "${viewport}": Viewed must be a date (YYYY-MM-DD)`);
  }
  return errors;
}

/** Body rows of the first table under "## N. <title>". */
function tableRowsBy(text, title) {
  const body = sectionByTitle(text, title);
  if (body === null) return [];
  return body
    .split('\n')
    .filter((l) => /^\s*\|/.test(l))
    .slice(2)
    .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
}

function coverageIds(text) {
  const body = sectionByTitle(text, 'Coverage');
  if (body === null) return null;
  return new Set([...body.matchAll(/\bAC-\d{3,}\b/g)].map((m) => m[0]));
}

export function checkFeature(dir, { complete = false } = {}) {
  const errors = [];
  const warnings = [];
  const info = [];
  const folder = basename(dir);
  const idMatch = folder.match(/^(FEAT-\d{3,})(-[a-z0-9]+(?:-[a-z0-9]+)*)?$/);
  if (!idMatch) errors.push(`folder name "${folder}" does not match FEAT-NNN-<kebab-slug>`);
  const featId = idMatch?.[1];

  const specPath = join(dir, 'spec.md');
  if (!existsSync(specPath)) {
    errors.push('spec.md is missing');
    return { errors, warnings, info };
  }
  const spec = readFileSync(specPath, 'utf8');

  const title = spec.match(/^# (FEAT-\d{3,}):/m);
  if (!title) errors.push('spec.md: title must start with "# FEAT-NNN:"');
  else if (featId && title[1] !== featId) errors.push(`spec.md: title ID ${title[1]} differs from folder ID ${featId}`);

  const specStatus = parseStatus(spec);
  if (specStatus.kind === 'missing' || specStatus.kind === 'invalid') {
    errors.push(`spec.md: Status line must be "Draft" or "Approved YYYY-MM-DD (owner)"`);
  }

  const secs = sections(spec);
  for (let n = 1; n <= 11; n++) {
    if (!secs.has(String(n))) errors.push(`spec.md: section "## ${n}." is missing`);
  }

  // Definitions and duplicates
  const brs = definitions(spec, 'BR');
  const frs = definitions(spec, 'FR');
  const nfrs = [...spec.matchAll(/^### (NFR-\d{3,})\b/gm)].map((m) => m[1]);
  for (const [name, ids] of [['BR', brs.map((d) => d.id)], ['FR', frs.map((d) => d.id)], ['NFR', nfrs]]) {
    const seen = new Set();
    for (const id of ids) {
      if (seen.has(id)) errors.push(`spec.md: duplicate ${name} ID ${id}`);
      seen.add(id);
    }
  }
  for (const fr of frs) {
    if (!/Withdrawn/.test(fr.line) && !/Source:/.test(fr.line)) errors.push(`spec.md: ${fr.id} has no "Source:"`);
  }
  const active = (defs) => new Set(defs.filter((d) => !/Withdrawn/.test(d.line)).map((d) => d.id));
  const allReq = new Set([...brs, ...frs].map((d) => d.id));
  const activeReq = new Set([...active(brs), ...active(frs)]);

  // Scenarios
  const { scenarios, found } = parseScenarios(spec);
  if (!found) errors.push('spec.md: §9 must contain one ```gherkin block');
  const acSeen = new Set();
  const acLayers = new Map();
  const covered = new Set();
  const acceptanceAc = new Set();
  for (const sc of scenarios) {
    const acs = sc.tags.filter((t) => /^@AC-\d{3,}$/.test(t)).map((t) => t.slice(1));
    const where = `scenario "${sc.title}"`;
    if (acs.length !== 1) {
      errors.push(`spec.md: ${where} must have exactly one @AC-NNN tag (found ${acs.length})`);
      continue;
    }
    const ac = acs[0];
    if (acSeen.has(ac)) errors.push(`spec.md: duplicate ${ac}`);
    acSeen.add(ac);
    const withdrawn = sc.tags.includes('@withdrawn');
    const reqs = sc.tags.filter((t) => /^@(FR|BR)-\d{3,}$/.test(t)).map((t) => t.slice(1));
    if (!withdrawn && reqs.length === 0) errors.push(`spec.md: ${ac} cites no @FR- or @BR- tag`);
    for (const r of reqs) {
      if (!allReq.has(r)) errors.push(`spec.md: ${ac} cites ${r}, which is not defined`);
      else if (!withdrawn) covered.add(r);
    }
    for (const t of sc.tags) {
      if (/^@[a-z]/.test(t) && !['@api', '@data', '@ui', '@acceptance', '@withdrawn'].includes(t)) {
        errors.push(`spec.md: ${ac} has unknown tag ${t}`);
      }
    }
    if (!withdrawn) acLayers.set(ac, new Set(LAYERS.filter((l) => sc.tags.includes(`@${l}`))));
    if (!withdrawn && sc.tags.includes('@acceptance')) acceptanceAc.add(ac);
  }
  // Whole-feature acceptance: the catalog's demonstration, run end to end through the real entry point.
  if (scenarios.length && acceptanceAc.size === 0) {
    (specStatus.kind === 'approved' ? errors : info).push('spec.md: no scenario is tagged @acceptance (the catalog demonstration, end to end through the real entry point)');
  }
  for (const r of activeReq) {
    if (!covered.has(r)) errors.push(`spec.md: ${r} is not covered by any acceptance criterion`);
  }
  // What evidence records (reviews, acceptance) are checked against.
  const model = { featId, specStatus, allAc: acSeen, activeAc: new Set(acLayers.keys()), uiAc: new Set([...acLayers].filter(([, s]) => s.has('ui')).map(([ac]) => ac)), acceptanceAc, allReq, activeReq };

  // Specification set
  const set = parseSpecSet(spec);
  if (!set) {
    errors.push('spec.md: §11 Specification set table is missing');
    return { errors, warnings, info, model };
  }
  const tagged = Object.fromEntries(LAYERS.map((l) => [l, [...acLayers].filter(([, s]) => s.has(l)).map(([ac]) => ac)]));
  for (const layer of LAYERS) {
    const decl = set[layer];
    if (!decl) {
      errors.push(`spec.md: §11 has no row for "${layer}"`);
      continue;
    }
    if (decl === 'invalid') {
      errors.push(`spec.md: §11 "${layer}" must be "Required" or "Not applicable"`);
      continue;
    }
    if (decl === 'required' && tagged[layer].length === 0) {
      errors.push(`spec.md: §11 marks ${layer} Required but no AC is tagged @${layer}`);
    }
    if (decl === 'na' && tagged[layer].length > 0) {
      errors.push(`spec.md: §11 marks ${layer} Not applicable but ${tagged[layer].join(', ')} are tagged @${layer}`);
    }
  }

  // Downstream artifacts
  const statusOf = { spec: specStatus };
  for (const layer of LAYERS) {
    const path = join(dir, ARTIFACT[layer]);
    const exists = existsSync(path);
    if (set[layer] === 'na') {
      if (exists) errors.push(`${ARTIFACT[layer]} exists but §11 marks ${layer} Not applicable`);
      continue;
    }
    if (set[layer] !== 'required') continue;
    if (!exists) {
      (complete ? errors : info).push(`${ARTIFACT[layer]} not written yet (${layer} is Required)`);
      continue;
    }
    const text = readFileSync(path, 'utf8');
    const st = parseStatus(text);
    statusOf[layer] = st;
    if (st.kind === 'missing' || st.kind === 'invalid') errors.push(`${ARTIFACT[layer]}: invalid or missing Status line`);
    const cov = coverageIds(text);
    if (cov === null) {
      errors.push(`${ARTIFACT[layer]}: no "## N. Coverage" section`);
      continue;
    }
    for (const ac of cov) {
      if (!acSeen.has(ac)) errors.push(`${ARTIFACT[layer]}: Coverage cites ${ac}, which is not in spec.md`);
    }
    for (const ac of tagged[layer]) {
      if (!cov.has(ac)) errors.push(`${ARTIFACT[layer]}: ${ac} is tagged @${layer} but missing from Coverage`);
    }
    if (layer === 'ui') errors.push(...checkPrototype(dir, text, complete || st.kind === 'approved', info));
  }

  // Approval order: spec -> api -> data -> ui. An upstream artifact approved again later only warns.
  const order = ['spec', ...LAYERS.filter((l) => set[l] === 'required')];
  for (let i = 1; i < order.length; i++) {
    const cur = statusOf[order[i]];
    if (!cur || cur.kind !== 'approved') continue;
    for (let j = 0; j < i; j++) {
      const up = statusOf[order[j]];
      const upName = order[j] === 'spec' ? 'spec.md' : ARTIFACT[order[j]];
      const curName = ARTIFACT[order[i]];
      if (!up || up.kind !== 'approved') errors.push(`${curName} is Approved but ${upName} is not`);
      else if (cur.date < up.date) warnings.push(`${curName} was approved (${cur.date}) before ${upName} (${up.date}); check that it still holds`);
    }
  }

  if (complete) {
    for (const [name, st] of Object.entries(statusOf)) {
      if (st.kind !== 'approved') errors.push(`${name === 'spec' ? 'spec.md' : ARTIFACT[name]} is not Approved`);
    }
    const files = ['spec.md', ...LAYERS.filter((l) => set[l] === 'required').map((l) => ARTIFACT[l])];
    for (const f of files) {
      const p = join(dir, f);
      if (!existsSync(p)) continue;
      const od = sectionByTitle(readFileSync(p, 'utf8'), 'Open decisions');
      if (od !== null && !/^\s*None\.?\s*$/m.test(od.replace(/<!--[\s\S]*?-->/g, ''))) {
        warnings.push(`${f}: Open decisions is not "None"; confirm none is blocking`);
      }
    }
  }

  return { errors, warnings, info, model };
}

export function featureDirs(target) {
  if (existsSync(join(target, 'spec.md'))) return [target];
  return readdirSync(target)
    .filter((n) => /^FEAT-\d{3,}/.test(n) && statSync(join(target, n)).isDirectory())
    .sort()
    .map((n) => join(target, n));
}

function main(argv) {
  const complete = argv.includes('--complete');
  const targets = argv.filter((a) => a !== '--complete');
  if (targets.length === 0) {
    console.error('usage: check-spec.mjs [--complete] <feature-folder | features-root> [...]');
    return 2;
  }
  let failed = false;
  for (const target of targets) {
    if (!existsSync(target)) {
      console.error(`ERROR ${target}: not found`);
      failed = true;
      continue;
    }
    const dirs = featureDirs(target);
    if (dirs.length === 0) console.log(`INFO  ${target}: no feature folders`);
    for (const dir of dirs) {
      const { errors, warnings, info } = checkFeature(dir, { complete });
      const name = basename(dir);
      for (const e of errors) console.log(`ERROR ${name}: ${e}`);
      for (const w of warnings) console.log(`WARN  ${name}: ${w}`);
      for (const i of info) console.log(`INFO  ${name}: ${i}`);
      if (errors.length === 0) console.log(`OK    ${name}`);
      else failed = true;
    }
  }
  return failed ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = main(process.argv.slice(2));
}
