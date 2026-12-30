#!/usr/bin/env node
// Validate the product and architecture documents produced by /sdlc:product and /sdlc:architect.
// Usage: node check-foundation.mjs [--complete] <project-root>
// Findings are printed as warnings and never fail (exit 0); 1 only without a docs/ folder. No dependencies; Node >= 18.

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseStatus } from './check-spec.mjs';
import { table, tableRows } from './check-evidence.mjs';

const ID_RE = /\b(?:OPT|G|UJ|REQ|QR|CON|SC|A|DEP|FEAT|INV|DRV|QS|FF|ADR|STK|CHK)-\d+\b/g;
const RUNS = ['local', 'pr', 'post-merge', 'nightly', 'release', 'manual'];
const idsIn = (s) => [...(s ?? '').matchAll(ID_RE)].map((m) => m[0]);
const prefixOf = (id) => id.replace(/-\d+$/, '');

/** Parse "## … ### ID: title" entries and their "- **Field:** value" lines. */
export function parseEntries(text) {
  const entries = [];
  let cur = null;
  let fence = false;
  for (const line of text.split('\n')) {
    if (/^\s*```/.test(line)) fence = !fence;
    if (fence) continue;
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      if (cur && level <= cur.level) cur = null;
      const id = h[2].match(/^([A-Z]+-\d+):\s*(.*)$/);
      if (id && level >= 2) {
        cur = { id: id[1], title: id[2], level, fields: {}, body: '' };
        entries.push(cur);
      }
      continue;
    }
    if (!cur) continue;
    cur.body += `${line}\n`;
    const f = line.match(/^-\s+\*\*(.+?):\*\*\s*(.*)$/);
    if (f) cur.fields[f[1].toLowerCase()] = f[2];
  }
  return entries;
}

/**
 * docs/conventions/patterns.md: which existing code to imitate. Each CV-PAT rule names its example and, for an older
 * way to avoid, what to use instead. `exists` resolves a path from the project root. A path that is gone only warns:
 * the change that moved it is often right, and the rule is what needs the owner.
 */
export function checkPatterns(text, exists) {
  const errors = [];
  const warnings = [];
  const where = 'docs/conventions/patterns.md';
  const rules = text.replace(/<!--[\s\S]*?-->/g, '').split(/^### /m).slice(1).map((r) => r.split(/^#{1,2} /m)[0]);
  if (!rules.length) errors.push(`${where}: no CV-PAT-NN rule; delete the file if no pattern needs one`);
  const seen = new Set();
  // Paths are the backticked tokens with a slash; a glob is checked up to its first wildcard, `file:12` without the line.
  const paths = (s) => [...(s ?? '').matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter((p) => p.includes('/') && !/[\s<]/.test(p));
  const base = (p) => (/[*?{[]/.test(p) ? p.slice(0, p.search(/[*?{[]/)).replace(/[^/]*$/, '') : p.replace(/(?::\d+(?:-\d+)?|#.*)$/, ''));
  for (const rule of rules) {
    const id = rule.match(/^(CV-PAT-\d{2,}): *\S/)?.[1];
    if (!id) {
      errors.push(`${where}: "${rule.split('\n')[0]}" must be "CV-PAT-NN: <kind of work>"`);
      continue;
    }
    if (seen.has(id)) errors.push(`${where}: duplicate ${id}`);
    seen.add(id);
    const field = (name) => rule.match(new RegExp(`^- \\*\\*${name}:\\*\\* *(.*)$`, 'm'))?.[1].trim() ?? '';
    for (const name of ['Applies to', 'Why', 'Enforced by']) if (!field(name) || field(name).startsWith('<')) errors.push(`${where}: ${id} has no "${name}:"`);
    if (!paths(field('Follow')).length) errors.push(`${where}: ${id} "Follow:" names no example path in backticks`);
    const avoid = field('Avoid');
    if (avoid && !/^none\b/i.test(avoid) && !/→\s*[^\s<]/.test(avoid)) errors.push(`${where}: ${id} "Avoid:" does not say what to use instead (… → <instead>)`);
    const gone = (name) => paths(field(name)).filter((p) => base(p) && !exists(base(p)));
    for (const p of gone('Follow')) warnings.push(`${where}: ${id} follows \`${p}\`, which does not exist; choose a new example with the owner`);
    for (const p of gone('Avoid')) warnings.push(`${where}: ${id} avoids \`${p}\`, which does not exist; the rule may be obsolete`);
  }
  return { errors, warnings };
}

function section(text, title) {
  const lines = text.split('\n');
  let out = null;
  let fence = false;
  for (const line of lines) {
    if (/^\s*```/.test(line)) fence = !fence;
    const h = !fence && line.match(/^## (?:\d+\.\s+)?(.+?)\s*$/);
    if (h) {
      if (out !== null) break;
      if (h[1].toLowerCase() === title.toLowerCase()) out = '';
      continue;
    }
    if (out !== null) out += `${line}\n`;
  }
  return out;
}

const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null);
const BASIS_FIELDS = ['outcome', 'beneficiary', 'excludes', 'demonstration', 'covers', 'quality', 'depends on'];

/**
 * The upstream content one feature's spec was approved against: its catalog entry (without priority and folder)
 * and the PRD entries it claims or shares quality of. A spec records this as "Basis:" when approved; a different
 * value later means the PRD or catalog changed underneath it. That only warns: a wording edit changes it too, so the
 * owner decides whether the spec needs another look.
 */
export function specBasis(featEntry, prdEntries) {
  const norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
  const ids = [...new Set([...idsIn(featEntry.fields.covers), ...idsIn(featEntry.fields.quality).filter((i) => i.startsWith('QR-'))])].sort();
  const parts = [`${featEntry.id}: ${norm(featEntry.title)}`, ...BASIS_FIELDS.map((f) => `${f}: ${norm(featEntry.fields[f])}`)];
  for (const id of ids) parts.push(`${id}: ${norm(prdEntries.get(id)?.title)} ${norm(prdEntries.get(id)?.body)}`);
  return createHash('sha256').update(parts.join('\n')).digest('hex').slice(0, 12);
}
const withdrawn = (e) => /Withdrawn/.test(e.title) || /Withdrawn/.test(e.body);

export function checkFoundation(root, { complete = false } = {}) {
  const errors = [];
  const warnings = [];
  const info = [];
  const P = {
    proposal: 'docs/product/proposal.md',
    prd: 'docs/product/PRD.md',
    catalog: 'docs/features/catalog.md',
    archReadme: 'docs/architecture/README.md',
    domain: 'docs/architecture/domain-model.md',
    system: 'docs/architecture/system-design.md',
    stack: 'docs/architecture/tech-stack.md',
    data: 'docs/architecture/database-design.md',
    ui: 'docs/ui/README.md',
    tests: 'docs/conventions/test-strategy.md',
    environment: 'docs/environment.md',
  };
  const text = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, read(join(root, p))]));
  const status = {};
  for (const [k, t] of Object.entries(text)) {
    if (t === null) continue;
    status[k] = parseStatus(t);
    if (status[k].kind === 'missing' || status[k].kind === 'invalid') {
      errors.push(`${P[k]}: Status line must be "Draft" or "Approved YYYY-MM-DD (owner)"`);
    }
  }
  const placeholder = (k, e, field) => {
    const v = e.fields[field];
    if (v && v.includes('<')) (status[k]?.kind === 'approved' ? errors : warnings).push(`${P[k]}: ${e.id} "${field}" still has a placeholder`);
  };

  // --- Proposal
  if (text.proposal !== null) {
    const opts = parseEntries(text.proposal).filter((e) => e.id.startsWith('OPT-'));
    if (opts.length < 2) errors.push(`${P.proposal}: needs at least two OPT- options (found ${opts.length})`);
    for (const o of opts) if (!o.fields.screening) errors.push(`${P.proposal}: ${o.id} has no "Screening:"`);
    const chosen = text.proposal.match(/^-\s+\*\*Chosen:\*\*\s*(OPT-\d+)/m)?.[1];
    if (!chosen) {
      (status.proposal?.kind === 'approved' ? errors : info).push(`${P.proposal}: no "Chosen: OPT-NN" in the decision`);
    } else {
      const o = opts.find((x) => x.id === chosen);
      if (!o) errors.push(`${P.proposal}: chosen ${chosen} is not an option`);
      else if (/^Eliminated/i.test(o.fields.screening ?? '')) errors.push(`${P.proposal}: chosen ${chosen} was eliminated in screening`);
    }
  }

  // --- PRD
  const prd = new Map();
  if (text.prd !== null) {
    const entries = parseEntries(text.prd);
    for (const e of entries) {
      if (prd.has(e.id)) errors.push(`${P.prd}: duplicate ID ${e.id}`);
      prd.set(e.id, e);
    }
    const of = (pfx) => [...prd.values()].filter((e) => prefixOf(e.id) === pfx && !withdrawn(e));
    const exists = (id) => prd.has(id);
    for (const g of of('G')) {
      if (!of('SC').some((sc) => idsIn(sc.fields.measures).includes(g.id))) errors.push(`${P.prd}: ${g.id} has no success metric (SC- "Measures:")`);
    }
    for (const sc of of('SC')) {
      for (const f of ['measures', 'baseline', 'target', 'population', 'method', 'window']) {
        if (!sc.fields[f]) errors.push(`${P.prd}: ${sc.id} has no "${f[0].toUpperCase()}${f.slice(1)}:"`);
        else placeholder('prd', sc, f);
      }
      for (const id of idsIn(sc.fields.measures)) if (!exists(id)) errors.push(`${P.prd}: ${sc.id} measures ${id}, which is not defined`);
    }
    for (const uj of of('UJ')) {
      const sup = idsIn(uj.fields.supports).filter((i) => i.startsWith('G-'));
      if (sup.length === 0) errors.push(`${P.prd}: ${uj.id} supports no goal`);
      for (const id of sup) if (!exists(id)) errors.push(`${P.prd}: ${uj.id} supports ${id}, which is not defined`);
      if (!of('REQ').some((r) => idsIn(r.fields.supports).includes(uj.id))) errors.push(`${P.prd}: ${uj.id} is not covered by any REQ-`);
    }
    for (const r of [...of('REQ'), ...of('QR')]) {
      const sup = idsIn(r.fields.supports);
      if (sup.length === 0) errors.push(`${P.prd}: ${r.id} has no "Supports:"`);
      for (const id of sup) if (!exists(id)) errors.push(`${P.prd}: ${r.id} supports ${id}, which is not defined`);
      if (!r.fields['verification basis']) errors.push(`${P.prd}: ${r.id} has no "Verification basis:"`);
    }
    for (const c of of('CON')) if (!c.fields.authority) errors.push(`${P.prd}: ${c.id} has no "Authority:"`);
    for (const a of of('A')) {
      if (!a.fields['if false']) errors.push(`${P.prd}: ${a.id} has no "If false:"`);
      if (!a.fields['validate by']) errors.push(`${P.prd}: ${a.id} has no "Validate by:"`);
    }
  }
  const activePrd = (pfx) => [...prd.values()].filter((e) => prefixOf(e.id) === pfx && !withdrawn(e)).map((e) => e.id);

  // --- Catalog
  const feats = new Map();
  if (text.catalog !== null) {
    for (const e of parseEntries(text.catalog).filter((x) => x.id.startsWith('FEAT-'))) {
      if (feats.has(e.id)) errors.push(`${P.catalog}: duplicate ${e.id}`);
      feats.set(e.id, e);
    }
    const covered = new Set();
    for (const f of feats.values()) {
      if (withdrawn(f)) continue;
      for (const field of ['outcome', 'covers', 'depends on', 'priority']) {
        if (!f.fields[field]) errors.push(`${P.catalog}: ${f.id} has no "${field}:"`);
      }
      // What spec, acceptance and quality checks build on: required once the catalog is approved.
      const catalogGap = status.catalog?.kind === 'approved' ? errors : warnings;
      for (const field of ['beneficiary', 'excludes', 'demonstration', 'quality']) {
        if (!f.fields[field]) catalogGap.push(`${P.catalog}: ${f.id} has no "${field}:"`);
        else placeholder('catalog', f, field);
      }
      const quality = f.fields.quality ?? '';
      if (quality && !/^none\b/i.test(quality)) {
        const qrs = idsIn(quality).filter((id) => id.startsWith('QR-'));
        if (qrs.length === 0 && !quality.includes('<')) errors.push(`${P.catalog}: ${f.id} "Quality:" must be "none" or name QR- IDs from the PRD`);
        for (const id of qrs) if (prd.size && !prd.has(id)) errors.push(`${P.catalog}: ${f.id} quality cites ${id}, which is not in the PRD`);
      }
      for (const id of idsIn(f.fields.covers)) {
        if (prd.size && !prd.has(id)) errors.push(`${P.catalog}: ${f.id} covers ${id}, which is not in the PRD`);
        covered.add(id);
      }
      for (const d of idsIn(f.fields['depends on'])) {
        if (d === f.id) errors.push(`${P.catalog}: ${f.id} depends on itself`);
        else if (!feats.has(d) && !parseEntries(text.catalog).some((x) => x.id === d)) errors.push(`${P.catalog}: ${f.id} depends on ${d}, which is not in the catalog`);
      }
    }
    for (const id of [...activePrd('REQ'), ...activePrd('UJ')]) {
      if (!covered.has(id)) errors.push(`${P.catalog}: ${id} is not covered by any feature`);
    }
    // cycle detection
    const state = new Map();
    const visit = (id, path) => {
      if (state.get(id) === 2) return;
      if (state.get(id) === 1) {
        errors.push(`${P.catalog}: dependency cycle ${[...path, id].join(' → ')}`);
        return;
      }
      state.set(id, 1);
      for (const d of idsIn(feats.get(id)?.fields['depends on'])) if (feats.has(d) && d !== id) visit(d, [...path, id]);
      state.set(id, 2);
    };
    for (const id of feats.keys()) visit(id, []);
    // order: a dependency must appear before its dependent
    const pos = new Map([...feats.keys()].map((id, i) => [id, i]));
    for (const f of feats.values()) {
      for (const d of idsIn(f.fields['depends on'])) {
        if (pos.has(d) && pos.get(d) > pos.get(f.id)) errors.push(`${P.catalog}: ${f.id} is listed before its dependency ${d}`);
      }
    }
  }

  // --- Feature folders and spec claims
  const featRoot = join(root, 'docs/features');
  if (existsSync(featRoot)) {
    for (const name of readdirSync(featRoot)) {
      const m = name.match(/^(FEAT-\d+)-/);
      if (!m || !statSync(join(featRoot, name)).isDirectory()) continue;
      if (text.catalog !== null && !feats.has(m[1])) errors.push(`docs/features/${name}: ${m[1]} is not in the catalog`);
      const spec = read(join(featRoot, name, 'spec.md'));
      if (!spec || !prd.size) continue;
      const where = `docs/features/${name}/spec.md`;
      // What the catalog promises is what the spec owes: an approved spec that drifts is an error.
      const gap = parseStatus(spec).kind === 'approved' ? errors : warnings;
      const claims = spec.match(/^>\s*\*\*Claims:\*\*\s*(.*)$/m)?.[1];
      if (!claims) {
        gap.push(`${where}: no "Claims:" line (the REQ-/UJ- IDs the catalog lists under ${m[1]} "Covers:")`);
        continue;
      }
      const claimed = new Set(idsIn(claims));
      for (const id of claimed) if (!prd.has(id)) errors.push(`${where}: claims ${id}, which is not in the PRD`);
      const feat = feats.get(m[1]);
      if (!feat || withdrawn(feat)) continue;
      const covers = new Set(idsIn(feat.fields.covers));
      for (const id of claimed) {
        if (prd.has(id) && !covers.has(id)) gap.push(`${where}: claims ${id}, which the catalog does not list under ${m[1]} "Covers:" (amend the catalog first)`);
      }
      for (const id of covers) {
        if (!claimed.has(id)) gap.push(`${where}: does not claim ${id}, which the catalog lists under ${m[1]} "Covers:" (claim it, or amend the catalog)`);
      }
      // Freshness: an approved spec names the upstream it was approved against.
      const basis = specBasis(feat, prd);
      const recorded = spec.match(/^>\s*\*\*Basis:\*\*\s*(\S+)/m)?.[1];
      if (parseStatus(spec).kind === 'approved') {
        if (!recorded) warnings.push(`${where}: Approved without "> **Basis:** ${basis}" (the PRD and catalog entries it was approved against)`);
        else if (recorded !== basis) warnings.push(`${where}: the catalog entry of ${m[1]} or the PRD entries it claims (${[...covers].join(', ')}) changed since the spec was approved (Basis ${recorded}, now ${basis}); if the spec still holds, set Basis to ${basis}, else amend it through /sdlc:spec ${m[1]} behavior`);
      } else if (recorded !== basis) info.push(`${where}: on approval record "> **Basis:** ${basis}"`);
      const nfrs = parseEntries(spec).filter((e) => e.id.startsWith('NFR-') && !withdrawn(e));
      for (const qr of idsIn(feat.fields.quality).filter((id) => id.startsWith('QR-'))) {
        if (!nfrs.some((n) => idsIn(n.fields.source).includes(qr))) gap.push(`${where}: the catalog gives ${m[1]} a share of ${qr} but no NFR- in §7 has "Source: ${qr}"`);
      }
    }
  }

  // --- Blueprint set
  const blueprint = {};
  if (text.archReadme !== null) {
    const sec = section(text.archReadme, 'Blueprint set') ?? '';
    for (const line of sec.split('\n')) {
      const c = line.split('|').map((x) => x.trim());
      const step = c[1]?.toLowerCase();
      if (!['system', 'data', 'ui'].includes(step)) continue;
      const a = c[2]?.toLowerCase();
      blueprint[step] = a === 'required' ? 'required' : a === 'not applicable' ? 'na' : 'invalid';
      if (blueprint[step] === 'invalid') errors.push(`${P.archReadme}: Blueprint set "${step}" must be "Required" or "Not applicable"`);
      if (!c[3] || c[3].includes('<')) (status.archReadme?.kind === 'approved' ? errors : warnings).push(`${P.archReadme}: Blueprint set "${step}" has no basis`);
    }
    for (const s of ['system', 'data', 'ui']) if (!blueprint[s]) errors.push(`${P.archReadme}: Blueprint set has no row for "${s}"`);
    for (const s of ['system', 'data', 'ui']) {
      if (blueprint[s] === 'na' && text[s] !== null) errors.push(`${P[s]} exists but the Blueprint set marks ${s} Not applicable`);
    }
  }

  // --- ADRs
  const adrs = new Map();
  const adrDir = join(root, 'docs/architecture/decisions');
  if (existsSync(adrDir)) {
    for (const name of readdirSync(adrDir).filter((n) => n.endsWith('.md') && n !== 'README.md')) {
      const m = name.match(/^(ADR-\d{3,})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/);
      const where = `docs/architecture/decisions/${name}`;
      if (!m) {
        errors.push(`${where}: file name must be ADR-NNN-<kebab-slug>.md`);
        continue;
      }
      if (adrs.has(m[1])) errors.push(`${where}: duplicate ${m[1]}`);
      const t = readFileSync(join(adrDir, name), 'utf8');
      adrs.set(m[1], { where, text: t, status: parseStatus(t) });
      const title = t.match(/^# (ADR-\d+):/m)?.[1];
      if (title !== m[1]) errors.push(`${where}: title must start with "# ${m[1]}:"`);
      const st = parseStatus(t);
      if (st.kind === 'missing' || st.kind === 'invalid') errors.push(`${where}: invalid or missing Status line`);
      const opts = (section(t, 'Considered options') ?? '').split('\n').filter((l) => /^### /.test(l));
      if (opts.length < 2) errors.push(`${where}: "Considered options" needs at least two options (found ${opts.length})`);
      const drivers = idsIn(section(t, 'Drivers'));
      if (drivers.length === 0) errors.push(`${where}: "Drivers" cites no DRV-, QR- or CON- ID`);
    }
  }

  // --- System design
  const sysIds = new Set();
  if (text.system !== null) {
    const entries = parseEntries(text.system);
    for (const e of entries) sysIds.add(e.id);
    const drvs = entries.filter((e) => e.id.startsWith('DRV-'));
    if (drvs.length === 0) errors.push(`${P.system}: no DRV- drivers`);
    for (const d of drvs) {
      const src = idsIn(d.fields.source);
      if (src.length === 0) errors.push(`${P.system}: ${d.id} has no "Source:"`);
      for (const id of src) if (prd.size && ['G', 'UJ', 'REQ', 'QR', 'CON'].includes(prefixOf(id)) && !prd.has(id)) errors.push(`${P.system}: ${d.id} cites ${id}, which is not in the PRD`);
      if (!d.fields['addressed by']) errors.push(`${P.system}: ${d.id} has no "Addressed by:"`);
      for (const id of idsIn(d.fields['addressed by'])) if (id.startsWith('ADR-') && !adrs.has(id)) errors.push(`${P.system}: ${d.id} is addressed by ${id}, which does not exist`);
      if (!d.fields['verified by']) errors.push(`${P.system}: ${d.id} has no "Verified by:"`);
    }
    const mentioned = new Set(idsIn(text.system));
    for (const qr of activePrd('QR')) if (!mentioned.has(qr)) errors.push(`${P.system}: ${qr} from the PRD appears nowhere (cite it in a driver or list it in §1.2)`);
  }
  // ADR driver references resolve
  for (const { where, text: t } of adrs.values()) {
    for (const id of idsIn(section(t, 'Drivers'))) {
      if (id.startsWith('DRV-') && text.system !== null && !sysIds.has(id)) errors.push(`${where}: cites ${id}, which is not in the system design`);
      if (['QR', 'CON', 'REQ'].includes(prefixOf(id)) && prd.size && !prd.has(id)) errors.push(`${where}: cites ${id}, which is not in the PRD`);
    }
  }

  // --- Tech stack
  if (text.stack !== null) {
    const stks = parseEntries(text.stack).filter((e) => e.id.startsWith('STK-'));
    if (stks.length === 0) errors.push(`${P.stack}: no STK- choices`);
    for (const s of stks) {
      if (!s.fields.choice) errors.push(`${P.stack}: ${s.id} has no "Choice:"`);
      const cand = s.fields.candidates ?? '';
      if (!/^Only:/i.test(cand) && cand.split(',').map((x) => x.trim()).filter(Boolean).length < 2) {
        errors.push(`${P.stack}: ${s.id} needs at least two candidates, or "Only: <reason>"`);
      }
      for (const id of idsIn(s.fields['decided by'])) if (id.startsWith('ADR-') && !adrs.has(id)) errors.push(`${P.stack}: ${s.id} is decided by ${id}, which does not exist`);
      // What scaffold installs and pins comes from here, so it must be exact before approval.
      const stackGap = status.stack?.kind === 'approved' ? errors : warnings;
      for (const field of ['version', 'pinned by', 'runs on', 'facts checked']) {
        if (!s.fields[field]) stackGap.push(`${P.stack}: ${s.id} has no "${field}:"`);
        else placeholder('stack', s, field);
      }
      const version = s.fields.version ?? '';
      if (version && !version.includes('<') && !/\d/.test(version)) errors.push(`${P.stack}: ${s.id} "Version:" must name a version or range (found "${version}")`);
      const facts = s.fields['facts checked'] ?? '';
      if (facts && !facts.includes('<') && !/\d{4}-\d{2}-\d{2}/.test(facts) && !/unverified/i.test(facts)) errors.push(`${P.stack}: ${s.id} "Facts checked:" needs a source with the date checked (YYYY-MM-DD), or "unverified"`);
      else if (/unverified/i.test(facts)) warnings.push(`${P.stack}: ${s.id} has unverified facts; they cannot decide the choice alone`);
    }
  }

  // --- UI foundations
  if (text.ui !== null) {
    const tokens = text.ui.match(/^>\s*\*\*Tokens:\*\*\s*\[[^\]]*\]\(([^)]+)\)/m)?.[1];
    if (!tokens) errors.push(`${P.ui}: no "Tokens:" link`);
    else if (!existsSync(join(root, 'docs/ui', tokens))) errors.push(`${P.ui}: tokens file ${tokens} does not exist`);
    if (!existsSync(join(root, 'docs/ui/prototype/index.html'))) errors.push(`${P.ui}: docs/ui/prototype/index.html does not exist`);
  }

  // --- Test strategy
  if (text.tests !== null && text.system !== null) {
    const ts = new Set(idsIn(text.tests));
    for (const id of sysIds) {
      if ((id.startsWith('QS-') || id.startsWith('FF-')) && !ts.has(id)) errors.push(`${P.tests}: ${id} from the system design has no check`);
    }
  }
  if (text.tests !== null) {
    // Scaffold builds from this table: each check says where it lives, when it runs and what sets it up.
    const testGap = status.tests?.kind === 'approved' ? errors : warnings;
    const catalogue = table(text.tests, 'Risk and check catalogue');
    const col = (name) => catalogue.header.indexOf(name);
    const [cLayer, cRuns, cLocation] = [col('layer'), col('runs'), col('location')];
    if (catalogue.rows.length && cLocation < 0) testGap.push(`${P.tests}: §8 Risk and check catalogue has no "Location" column (where each check's tests or procedure live)`);
    const obligations = new Set(tableRows(text.tests, 'Scaffold obligations').map((r) => (r[0] ?? '').toLowerCase()).filter((l) => l && !l.includes('<')));
    const isolated = new Set(tableRows(text.tests, 'Test data and isolation').map((r) => (r[0] ?? '').toLowerCase()).filter((l) => l && !l.includes('<')));
    for (const row of catalogue.rows) {
      const [chk, risk] = row;
      if (!/^CHK-\d+$/.test(chk ?? '')) continue;
      const layer = (row[cLayer] ?? '').trim();
      const runs = (row[cRuns] ?? '').split(/[,;]/).map((x) => x.trim()).filter(Boolean);
      const bad = runs.filter((r) => !RUNS.includes(r.toLowerCase()));
      if (runs.length === 0 || bad.length) errors.push(`${P.tests}: ${chk} Runs must be one or more of ${RUNS.join(', ')} (found "${row[cRuns] ?? ''}")`);
      if (idsIn(risk).length === 0) testGap.push(`${P.tests}: ${chk} risk cites no source ID (UJ-, REQ-, QR-, INV-, DRV-, QS-, FF-)`);
      if (cLocation >= 0 && !(row[cLocation] ?? '').trim()) testGap.push(`${P.tests}: ${chk} has no Location`);
      const manual = /^manual$/i.test(layer) || runs.some((r) => /^manual$/i.test(r));
      if (manual && !/verifier/i.test(row.join(' '))) testGap.push(`${P.tests}: ${chk} is manual but names no verifier role ("verifier: <role>" in Location)`);
      if (!manual && runs.some((r) => /^(pr|post-merge)$/i.test(r)) && layer && !obligations.has(layer.toLowerCase())) {
        testGap.push(`${P.tests}: ${chk} runs on ${runs.join(', ')} at layer "${layer}", which has no row in Scaffold obligations`);
      }
    }
    for (const layer of obligations) {
      if (!isolated.has(layer)) testGap.push(`${P.tests}: scaffold obligation "${layer}" has no row in "Test data and isolation" (fixtures, real or substituted dependencies, isolation and reset)`);
    }
  }

  // --- Environment (scaffold)
  if (text.environment !== null) {
    const env = text.environment;
    const approved = status.environment?.kind === 'approved';
    const gap = (msg) => (approved ? errors : info).push(`${P.environment}: ${msg}`);
    for (const title of ['Layout', 'Commands', 'Services', 'Test harness', 'CI', 'Enforcement proof']) {
      if (section(env, title) === null) errors.push(`${P.environment}: section "## N. ${title}" is missing`);
    }
    if (approved && /<[^>\n]+>/.test(env.replace(/<!--[\s\S]*?-->/g, '').replace(/`[^`\n]*`/g, ''))) errors.push(`${P.environment}: Approved but still has <placeholders>`);
    const commands = tableRows(env, 'Commands');
    if (!commands.some((r) => /verify/i.test(r[0] ?? ''))) gap('§2 Commands has no "verify" (final gate) row');
    for (const r of commands) if (approved && r[3] !== 'passed') errors.push(`${P.environment}: command "${r[0]}" is not verified as passed`);

    const harness = tableRows(env, 'Test harness');
    const layers = new Set(harness.map((r) => (r[0] ?? '').toLowerCase()));
    const obligations = text.tests !== null ? tableRows(text.tests, 'Scaffold obligations') : [];
    for (const [layer] of obligations) {
      if (layer && !layer.includes('<') && !layers.has(layer.toLowerCase())) gap(`scaffold obligation "${layer}" from the test strategy has no row in §4 Test harness`);
    }
    for (const r of harness) {
      if (approved && !/fail/i.test(r[4] ?? '')) errors.push(`${P.environment}: harness "${r[0]}" Proof does not show a deliberate failure failing`);
    }

    const ci = tableRows(env, 'CI');
    for (const scan of ['secret scan', 'dependency scan']) {
      if (!ci.some((r) => new RegExp(scan, 'i').test(`${r[1]} ${r[3]}`) && /^yes$/i.test(r[4] ?? ''))) {
        (approved ? warnings : info).push(`${P.environment}: §5 CI has no required "${scan}" (templates/workflows/security.yml)`);
      }
    }
    const wired = new Set(idsIn([...harness.map((r) => r[5]), ...ci.map((r) => r[3])].join(' ')).filter((i) => i.startsWith('CHK-')));
    if (text.tests !== null) {
      for (const [chk, , , , , runs] of tableRows(text.tests, 'Risk and check catalogue')) {
        if (/^CHK-\d+$/.test(chk ?? '') && /\bPR\b/.test(runs ?? '') && !wired.has(chk)) gap(`${chk} runs on PR but no §4 harness or §5 CI job runs it`);
      }
    }

    const proof = tableRows(env, 'Enforcement proof');
    const proved = (result) => proof.some((r) => r[4] === result && r[1] && r[3] && !r[3].includes('<'));
    if (!proved('failed') || !proved('passed')) gap('§6 Enforcement proof needs a deliberate-failure run that failed and a restored run that passed, each with commit and run link');
  }

  // --- Convention files
  const convs = [];
  const convDir = join(root, 'docs/conventions');
  if (existsSync(convDir)) {
    for (const name of readdirSync(convDir).filter((n) => n.endsWith('.md') && n !== 'test-strategy.md' && n !== 'README.md')) {
      const t = readFileSync(join(convDir, name), 'utf8');
      const st = parseStatus(t);
      if (st.kind === 'missing' || st.kind === 'invalid') errors.push(`docs/conventions/${name}: invalid or missing Status line`);
      // patterns.md points at code that exists only later, so it stays out of the blueprint's approval order.
      if (name === 'patterns.md') {
        const r = checkPatterns(t, (p) => existsSync(join(root, p)));
        (st.kind === 'approved' ? errors : warnings).push(...r.errors);
        warnings.push(...r.warnings);
        continue;
      }
      convs.push({ name: `docs/conventions/${name}`, status: st });
    }
  }

  // --- Approval order: what is upstream must be Approved; an upstream approved again later only warns.
  const required = (k) => (['system', 'data', 'ui'].includes(k) ? blueprint[k] !== 'na' : true);
  const chain = ['proposal', 'prd', 'catalog', 'archReadme', 'domain', 'system', 'stack', 'data', 'ui', 'conventions', 'tests', 'environment'];
  const st = (k) => (k === 'conventions' ? null : status[k]);
  const name = (k) => P[k] ?? 'docs/conventions/*.md';
  const approvedIn = (k) => {
    if (k !== 'conventions') return st(k);
    if (convs.length === 0) return undefined;
    if (convs.some((c) => c.status.kind !== 'approved')) return { kind: 'draft' };
    return { kind: 'approved', date: convs.map((c) => c.status.date).sort().at(-1) };
  };
  for (let i = 1; i < chain.length; i++) {
    const cur = approvedIn(chain[i]);
    if (!cur || cur.kind !== 'approved') continue;
    const minUp = chain[i] === 'conventions' ? convs.map((c) => c.status.date).sort()[0] : cur.date;
    for (let j = 0; j < i; j++) {
      const k = chain[j];
      if (!required(k)) continue;
      const up = approvedIn(k);
      if (up === undefined && k === 'proposal') continue; // projects may begin with an existing PRD
      if (!up || up.kind !== 'approved') errors.push(`${name(chain[i])} is Approved but ${name(k)} is not`);
      else if (minUp < up.date) warnings.push(`${name(chain[i])} was approved (${minUp}) before ${name(k)} (${up.date}); check that it still holds`);
    }
  }

  if (complete) {
    // --complete is the blueprint gate (/sdlc:architect tests); the environment comes after it (/sdlc:scaffold).
    for (const k of chain) {
      if (!required(k) || k === 'environment') continue;
      const s = approvedIn(k);
      if (s === undefined) errors.push(`${name(k)} is missing`);
      else if (s.kind !== 'approved') errors.push(`${name(k)} is not Approved`);
    }
    for (const [id, a] of adrs) {
      if (a.status.kind !== 'approved' && !/^>\s*\*\*Superseded by:\*\*/m.test(a.text)) errors.push(`${a.where}: ${id} is not Approved`);
    }
  }
  return { errors, warnings, info };
}

function main(argv) {
  const complete = argv.includes('--complete');
  const [root] = argv.filter((a) => a !== '--complete');
  if (!root) {
    console.error('usage: check-foundation.mjs [--complete] <project-root>');
    return 2;
  }
  if (!existsSync(join(root, 'docs'))) {
    console.error(`ERROR ${root}: no docs/ folder`);
    return 1;
  }
  const { errors, warnings, info } = checkFoundation(root, { complete });
  for (const e of errors) console.log(`WARN  ${e}`);
  for (const w of warnings) console.log(`WARN  ${w}`);
  for (const i of info) console.log(`INFO  ${i}`);
  if (errors.length === 0) console.log('OK    foundation');
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = main(process.argv.slice(2));
}
