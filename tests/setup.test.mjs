import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { featuresRoot, loadConfig, parseConfig } from '../plugins/sdlc/scripts/config.mjs';
import { initProject } from '../plugins/sdlc/scripts/init-project.mjs';
import { Blocked, checkLocal, checkRemote, main } from '../plugins/sdlc/scripts/check-setup.mjs';

const VALID = {
  version: 1, owner: 'Lan', defaultBranch: 'trunk', mergeMethod: 'merge',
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

// A project; the templates come from the plugin itself, as they do for an installed plugin.
function withProject(fn) {
  const root = mkdtempSync(join(tmpdir(), 'setup-'));
  const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q', '-b', 'trunk');
  git('config', 'user.email', 't@example.com');
  git('config', 'user.name', 't');
  git('config', 'commit.gpgsign', 'false');
  const edit = (p, f) => {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), f(existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : ''));
  };
  try {
    return fn({ root, git, edit });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
const fillIn = ({ edit }) => {
  edit('sdlc.config.json', () => JSON.stringify(VALID));
  edit('AGENTS.md', (t) => t.replace(/<(?!!--)[A-Za-z][^<>\n]*>/g, 'x'));
};

test('init copies the templates from the plugin, fills in the branch, and never overwrites', () => {
  withProject((p) => {
    p.edit('CLAUDE.md', () => 'ours\n');
    p.edit('.gitignore', () => 'dist');
    assert.ok(initProject(p.root, { dryRun: true }).files.length > 5);
    assert.ok(!existsSync(join(p.root, 'AGENTS.md')), 'a dry run writes nothing');
    const r = initProject(p.root);
    assert.equal(r.branch, 'trunk');
    const read = (f) => readFileSync(join(p.root, f), 'utf8');
    assert.equal(read('CLAUDE.md'), 'ours\n');
    assert.match(read('.gitignore'), /^dist\n\/\.sdlc\/\n\.env\n/);
    assert.match(read('.github/workflows/sdlc-artifacts.yml'), /branches: \["trunk"\]/);
    assert.match(read('AGENTS.md'), /\]\(https:\/\/github\.com\/AkiraTomori\/my-sdlc-kit\/blob\/main\/plugins\/sdlc\/references\/workflow-control\.md\)/);
    assert.doesNotMatch(read('AGENTS.md') + read('sdlc.config.json') + read('.github/workflows/sdlc-artifacts.yml'), /submodule|tools\/sdlc-kit/);
    assert.equal(JSON.parse(read('sdlc.config.json')).defaultBranch, 'trunk');
    assert.deepEqual(JSON.parse(read('.claude/settings.json')).extraKnownMarketplaces['sdlc-kit'].source, { source: 'github', repo: 'AkiraTomori/my-sdlc-kit', ref: 'main' });
    assert.ok(initProject(p.root).files.every((f) => f.action === 'kept'), 'a second run changes nothing');
  });
});

test('check-setup: placeholders fail, a filled-in project passes, drift is found', () => {
  withProject((p) => {
    assert.ok(has(checkLocal(p.root).errors, /sdlc\.config\.json is missing/));
    initProject(p.root);
    assert.ok(has(checkLocal(p.root).errors, /owner is empty, a placeholder/));
    p.edit('sdlc.config.json', () => JSON.stringify(VALID));
    assert.ok(has(checkLocal(p.root).errors, /AGENTS\.md still has placeholders/));
    fillIn(p);
    assert.deepEqual(checkLocal(p.root).errors, []);
    rmSync(join(p.root, '.github/workflows/sdlc-artifacts.yml'));
    assert.deepEqual(checkLocal(p.root).errors, [], 'the report is optional');
    assert.ok(has(checkLocal(p.root).warnings, /sdlc-artifacts\.yml is missing/));
    p.edit('AGENTS.md', (t) => t.replace('<!-- sdlc:begin -->', ''));
    assert.deepEqual(checkLocal(p.root).errors, [], 'missing sdlc markers only warn');
    assert.ok(has(checkLocal(p.root).warnings, /no sdlc:begin\/sdlc:end region/));
    p.edit('.claude/settings.json', (t) => t.replace('"sdlc-kit"', '"other"'));
    assert.ok(has(checkLocal(p.root).errors, /extraKnownMarketplaces\.sdlc-kit is missing/));
  });
});

test('check-setup: a tracked .env, a leftover submodule, a local marketplace and duplicated settings are reported', () => {
  withProject((p) => {
    initProject(p.root);
    fillIn(p);
    p.edit('.env', () => 'X=1\n');
    p.git('add', '-f', '.env');
    p.edit('AGENTS.md', (t) => t.replace('| Commits |', '| Lane B paths | `db/` |\n| Commits |'));
    p.edit('.gitmodules', () => '[submodule "tools/sdlc-kit"]\n\tpath = tools/sdlc-kit\n\turl = https://example.com/kit.git\n');
    p.edit('.claude/settings.json', (t) => JSON.stringify({ ...JSON.parse(t), extraKnownMarketplaces: { 'sdlc-kit': { source: { source: 'directory', path: './tools/sdlc-kit' } } } }));
    const { errors, warnings } = checkLocal(p.root);
    assert.ok(has(errors, /\.env is tracked/));
    assert.deepEqual(errors.filter((e) => /submodule|marketplace/.test(e)), [], 'the old submodule setup still works');
    assert.ok(has(warnings, /tools\/sdlc-kit is a git submodule/));
    assert.ok(has(warnings, /marketplace is the local folder \.\/tools\/sdlc-kit/));
    assert.ok(has(warnings, /still sets "Lane B paths"/));
  });
});

const REPO = {
  nameWithOwner: 'o/r', defaultBranchRef: { name: 'trunk' }, viewerPermission: 'WRITE', hasIssuesEnabled: true,
  mergeCommitAllowed: true, squashMergeAllowed: false, rebaseMergeAllowed: false,
};
const fakeGh = ({ repo = REPO, labels = [] } = {}) => (...a) => {
  if (a[0] === 'repo') return repo;
  if (a[0] === 'label') return labels.map((name) => ({ name }));
  throw new Blocked('404');
};

test('check-setup --remote compares GitHub with the config', () => {
  assert.deepEqual(checkRemote(VALID, fakeGh()).errors, []);
  assert.ok(has(checkRemote({ ...VALID, mergeMethod: 'squash' }, fakeGh()).errors, /does not allow the merge method "squash"/));
  assert.ok(has(checkRemote(VALID, fakeGh({ repo: { ...REPO, viewerPermission: 'READ' } })).errors, /needs WRITE/));
  assert.ok(has(checkRemote({ ...VALID, tracker: { type: 'github', repo: 'o/r' } }, fakeGh({ labels: ['status:ready'] })).errors, /labels missing.*status:blocked/));
});

test('check-setup: GitHub that cannot be read is blocked, not passed', () => {
  withProject((p) => {
    initProject(p.root);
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
