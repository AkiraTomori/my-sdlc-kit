import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { featuresRoot, loadConfig, parseConfig } from '../plugins/sdlc/scripts/config.mjs';
import { initProject } from '../plugins/sdlc/scripts/init-project.mjs';
import { Blocked, checkLocal, checkRemote, GATE, main } from '../plugins/sdlc/scripts/check-setup.mjs';

const templates = fileURLToPath(new URL('../templates', import.meta.url));
const VALID = {
  version: 1, owner: 'Lan', defaultBranch: 'trunk', mergeMethod: 'merge', kitPath: 'vendor/kit',
  tracker: { type: 'local' }, codeFolders: ['src/'],
};
const has = (errors, re) => errors.some((e) => re.test(e));
const errorsOf = (change) => parseConfig(JSON.stringify({ ...VALID, ...change })).errors;

test('config: a valid file passes; unknown, missing, mistyped and placeholder values fail', () => {
  assert.deepEqual(errorsOf({}), []);
  assert.ok(has(errorsOf({ laneBPath: [] }), /laneBPath is not a known setting/));
  assert.ok(has(errorsOf({ owner: undefined }), /owner is missing/));
  assert.ok(has(errorsOf({ owner: '<person>' }), /owner is empty, a placeholder/));
  assert.ok(has(errorsOf({ version: 2 }), /version must be 1/));
  assert.ok(has(errorsOf({ mergeMethod: 'octopus' }), /mergeMethod must be one of/));
  assert.ok(has(errorsOf({ codeFolders: 'src' }), /codeFolders must be of type array/));
  assert.ok(has(errorsOf({ kitPath: '../kit' }), /kitPath/));
  assert.ok(has(errorsOf({ featuresRoot: '/abs' }), /featuresRoot/));
  assert.ok(has(errorsOf({ tracker: { type: 'github' } }), /tracker.repo is required/));
  assert.ok(has(parseConfig('{').errors, /not valid JSON/));
  assert.equal(parseConfig('[]').config, null);
});

// A project with the kit's templates in a (fake) submodule at vendor/kit.
function withProject(fn) {
  const root = mkdtempSync(join(tmpdir(), 'setup-'));
  const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const kit = join(root, 'vendor/kit');
  mkdirSync(join(kit, 'plugins'), { recursive: true });
  cpSync(templates, join(kit, 'templates'), { recursive: true });
  writeFileSync(join(kit, 'plugins/x'), '');
  for (const dir of [kit, root]) {
    const g = (...a) => execFileSync('git', ['-C', dir, ...a], { stdio: 'ignore' });
    g('init', '-q', '-b', 'trunk');
    g('config', 'user.email', 't@example.com');
    g('config', 'user.name', 't');
    g('config', 'commit.gpgsign', 'false');
  }
  execFileSync('git', ['-C', kit, 'add', '-A']);
  execFileSync('git', ['-C', kit, 'commit', '-q', '-m', 'kit']);
  git('-c', 'advice.addEmbeddedRepo=false', 'add', 'vendor/kit');
  const edit = (p, f) => {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), f(existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : ''));
  };
  try {
    return fn({ root, kit, git, edit });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
const fillIn = ({ edit }) => {
  edit('sdlc.config.json', () => JSON.stringify(VALID));
  edit('AGENTS.md', (t) => t.replace(/<(?!!--)[A-Za-z][^<>\n]*>/g, 'x'));
};

test('init copies the templates, fills in path and branch, and never overwrites', () => {
  withProject((p) => {
    p.edit('CLAUDE.md', () => 'ours\n');
    p.edit('.gitignore', () => 'dist');
    assert.ok(initProject(p.root, { kit: p.kit, dryRun: true }).files.length > 5);
    assert.ok(!existsSync(join(p.root, 'AGENTS.md')), 'a dry run writes nothing');
    const r = initProject(p.root, { kit: p.kit });
    assert.equal(r.kitPath, 'vendor/kit');
    const read = (f) => readFileSync(join(p.root, f), 'utf8');
    assert.equal(read('CLAUDE.md'), 'ours\n');
    assert.match(read('.gitignore'), /^dist\n\/\.sdlc\/\n\.env\n/);
    assert.match(read('.github/workflows/sdlc-artifacts.yml'), /branches: \["trunk"\]/);
    assert.match(read('AGENTS.md'), /\]\(vendor\/kit\/plugins\/sdlc\/references\/workflow-control\.md\)/);
    assert.equal(JSON.parse(read('sdlc.config.json')).defaultBranch, 'trunk');
    assert.equal(JSON.parse(read('.claude/settings.json')).extraKnownMarketplaces['sdlc-kit'].source.path, './vendor/kit');
    assert.ok(initProject(p.root, { kit: p.kit }).files.every((f) => f.action === 'kept'), 'a second run changes nothing');
  });
});

test('check-setup: placeholders fail, a filled-in project passes, drift is found', () => {
  withProject((p) => {
    assert.ok(has(checkLocal(p.root).errors, /sdlc\.config\.json is missing/));
    initProject(p.root, { kit: p.kit });
    assert.ok(has(checkLocal(p.root).errors, /owner is empty, a placeholder/));
    p.edit('sdlc.config.json', () => JSON.stringify(VALID));
    assert.ok(has(checkLocal(p.root).errors, /AGENTS\.md still has placeholders/));
    fillIn(p);
    assert.deepEqual(checkLocal(p.root).errors, []);
    p.edit('sdlc.config.json', () => JSON.stringify({ ...VALID, defaultBranch: 'main', kitPath: 'tools/kit' }));
    const { errors } = checkLocal(p.root);
    for (const re of [/tools\/kit is not a submodule/, /does not run on pushes to main/, /must point at \.\/tools\/kit/]) assert.ok(has(errors, re), String(re));
  });
});

test('check-setup: a tracked .env, a moved submodule and duplicated settings are reported', () => {
  withProject((p) => {
    initProject(p.root, { kit: p.kit });
    fillIn(p);
    p.edit('.env', () => 'X=1\n');
    p.git('add', '-f', '.env');
    p.edit('AGENTS.md', (t) => t.replace('| Commits |', '| Lane B paths | `db/` |\n| Commits |'));
    execFileSync('git', ['-C', p.kit, 'commit', '-q', '--allow-empty', '-m', 'newer']);
    const { errors, warnings } = checkLocal(p.root);
    assert.ok(has(errors, /\.env is tracked/));
    assert.ok(has(errors, /but the project pins/));
    assert.ok(has(warnings, /still sets "Lane B paths"/));
  });
});

const REPO = {
  nameWithOwner: 'o/r', defaultBranchRef: { name: 'trunk' }, viewerPermission: 'WRITE', hasIssuesEnabled: true,
  mergeCommitAllowed: true, squashMergeAllowed: false, rebaseMergeAllowed: false,
};
const fakeGh = ({ repo = REPO, rules = [{ type: 'required_status_checks', parameters: { required_status_checks: [{ context: GATE }] } }], labels = [] } = {}) => (...a) => {
  if (a[0] === 'repo') return repo;
  if (a[0] === 'label') return labels.map((name) => ({ name }));
  if (a[1].includes('/rules/')) return rules;
  throw new Blocked('404');
};

test('check-setup --remote compares GitHub with the config', () => {
  assert.deepEqual(checkRemote(VALID, fakeGh()).errors, []);
  assert.ok(has(checkRemote(VALID, fakeGh({ rules: [] })).errors, /is not a required check/));
  assert.ok(has(checkRemote({ ...VALID, mergeMethod: 'squash' }, fakeGh()).errors, /does not allow the merge method "squash"/));
  assert.ok(has(checkRemote(VALID, fakeGh({ repo: { ...REPO, viewerPermission: 'READ' } })).errors, /needs WRITE/));
  assert.ok(has(checkRemote({ ...VALID, tracker: { type: 'github', repo: 'o/r' } }, fakeGh({ labels: ['status:ready'] })).errors, /labels missing.*status:blocked/));
});

test('check-setup: GitHub that cannot be read is blocked, not passed', () => {
  withProject((p) => {
    initProject(p.root, { kit: p.kit });
    fillIn(p);
    const { log } = console;
    console.log = () => {};
    try {
      assert.equal(main(['--remote', p.root], () => { throw new Blocked('not logged in'); }), 3);
      assert.equal(main(['--remote', p.root], fakeGh()), 0);
    } finally {
      console.log = log;
    }
  });
});

test('features root: environment, then config, then the default', () => {
  withProject((p) => {
    assert.equal(featuresRoot(p.root, {}).path, 'docs/features');
    p.edit('sdlc.config.json', () => JSON.stringify({ ...VALID, featuresRoot: 'specs' }));
    assert.equal(featuresRoot(p.root, {}).path, 'specs');
    assert.equal(featuresRoot(p.root, { SDLC_FEATURES_ROOT: 'x' }).path, 'x');
    assert.ok(loadConfig(p.root).found);
  });
});
