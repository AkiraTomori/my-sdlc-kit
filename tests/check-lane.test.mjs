import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkLane, globToRegExp, settingPaths, TRIGGERS } from '../plugins/sdlc/scripts/check-lane.mjs';

const AGENTS = (lanes = '`db/schema/`', code = '`src/`') => `# Project

## Project settings

| Setting | Value |
|---|---|
| Code folders (lane B default deny) | ${code} |
| Lane B paths | ${lanes} |
`;

// A repository on main with docs and code, then a lane A branch.
function withRepo(fn, { agents = AGENTS(), env = 'Draft' } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'check-lane-'));
  const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const write = (p, s) => {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), s);
  };
  const commit = (msg) => {
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', msg);
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 't@example.com');
  git('config', 'user.name', 't');
  git('config', 'commit.gpgsign', 'false');
  write('AGENTS.md', agents);
  write('docs/environment.md', `# Env\n\n> **Status:** ${env}\n`);
  write('src/app.js', 'export const a = 1;\n');
  write('README.md', '# x\n');
  const base = commit('base');
  git('checkout', '-q', '-b', 'fix/typo');
  try {
    return fn({ root, git, write, commit, base, run: (head, body, branch = 'fix/typo') => checkLane({ root, base, head, branch, body }) });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const BODY = ({ lane = 'A — fixes a typo in the README', answers = 'no', extra = '' } = {}) =>
  [`**Lane:** ${lane}`, ...TRIGGERS.map(([label]) => `- ${label}: ${answers}`), extra].join('\n');
const has = (r, re) => r.errors.some((e) => re.test(e));
const onlyWarns = (r, re) => r.errors.length === 0 && r.warnings.some((w) => re.test(w));

test('globs: ** crosses folders, a bare name matches anywhere, a trailing slash means below', () => {
  assert.ok(globToRegExp('**/migrations/**').test('apps/api/migrations/001.sql'));
  assert.ok(globToRegExp('**/migrations/**').test('migrations/001.sql'));
  assert.ok(globToRegExp('yarn.lock').test('apps/web/yarn.lock'));
  assert.ok(!globToRegExp('yarn.lock').test('yarn.lock.bak'));
  assert.ok(globToRegExp('openapi*.yaml').test('api/openapi.v2.yaml'));
  assert.ok(globToRegExp('db/schema/').test('db/schema/users.sql'));
  assert.ok(!globToRegExp('db/schema/').test('src/db/schema/users.sql'));
  assert.ok(!globToRegExp('*.proto').test('protos/x.proto.md'));
});

test('settings: backticked values, placeholders ignored', () => {
  assert.deepEqual(settingPaths(AGENTS('`db/`, `infra/**`'), 'Lane B paths'), ['db/', 'infra/**']);
  assert.equal(settingPaths(AGENTS('`<paths>`'), 'Lane B paths'), null);
  assert.equal(settingPaths('# none', 'Lane B paths'), null);
});

test('a lane A docs change with a full declaration passes', () => {
  withRepo(({ write, commit, run }) => {
    write('README.md', '# fixed\n');
    const head = commit('docs: typo');
    assert.deepEqual(run(head, BODY()).errors, []);
    assert.deepEqual(run(head, undefined).errors, [], 'without a body only the paths are checked');
  });
});

test('lane A may not change a lane B path, built in or from AGENTS.md', () => {
  withRepo(({ write, commit, run }) => {
    write('package-lock.json', '{}\n');
    write('db/schema/users.sql', 'create table u();\n');
    write('api/migrations/002.sql', 'alter table u;\n');
    const head = commit('sneaky');
    const r = run(head, BODY());
    assert.ok(has(r, /names no item \(lane A\) but changes lane B paths: .*api\/migrations\/002\.sql.*db\/schema\/users\.sql.*package-lock\.json/));
    const ok = run(head, BODY({ extra: '**Override:** 2026-12-08T09:00Z lane-a (owner): security bump of a transitive dependency' }));
    assert.ok(!has(ok, /lane B paths/), "the owner's lane-a override allows it");
    assert.ok(!has(run(head, BODY(), 'feat/FEAT-001-T01-x'), /./), 'an item branch is lane B');
    assert.ok(onlyWarns(run(head, BODY(), 'feat/FEAT-001-x'), /names a feature but no ticket/), 'code is built per ticket');
  });
});

test('a PR cannot loosen its own lane settings: AGENTS.md is read at the merge base', () => {
  withRepo(({ write, commit, run }) => {
    write('AGENTS.md', AGENTS('`docs/never/`', '`nothing/`'));
    write('db/schema/users.sql', 'create table u();\n');
    write('src/app.js', 'export const a = 9;\n');
    const head = commit('loosen and sneak');
    const r = run(head, BODY());
    assert.ok(has(r, /changes lane B paths: db\/schema\/users\.sql/));
    assert.ok(has(r, /lane A changes code \(.*src\/app\.js/));
  });
});

test('a rename out of a lane B path counts by its old name', () => {
  withRepo(({ root, git, write, commit }) => {
    write('db/schema/users.sql', 'create table u();\n');
    write('notes/README.md', '# notes\n');
    const base = commit('schema on main');
    git('checkout', '-q', '-b', 'chore/tidy');
    git('mv', 'db/schema/users.sql', 'notes/users.sql');
    const head = commit('move');
    assert.ok(has(checkLane({ root, base, head, branch: 'chore/tidy' }), /db\/schema\/users\.sql/));
  });
});

test('the PR body: lane B or a "yes" fails, a missing or unfilled line only warns', () => {
  withRepo(({ write, commit, run }) => {
    write('README.md', '# fixed\n');
    const head = commit('docs');
    assert.ok(onlyWarns(run(head, ''), /no "Lane: A — <reason>" line/));
    assert.ok(has(run(head, BODY({ lane: 'B — feature' })), /declares lane B but branch fix\/typo names no item/));
    assert.ok(onlyWarns(run(head, BODY({ lane: 'A' })), /must read "A — <why it is lane A>"/));
    assert.ok(onlyWarns(run(head, BODY({ answers: '<no | yes>' })), /does not answer the lane B trigger "API or contract"/));
    assert.ok(has(run(head, BODY({ answers: 'yes' })), /answers "API or contract" with "yes"/));
    assert.ok(onlyWarns(run(head, BODY().replace(/- Concurrency.*\n/, '')), /does not answer the lane B trigger "Concurrency, locking or versioning"/));
    assert.ok(onlyWarns(run(head, BODY().replace(/- Concurrency.*\n/, 'There is no concurrency, locking or versioning change: no\n')), /does not answer the lane B trigger "Concurrency/), 'prose is not an answer');
    assert.ok(onlyWarns(run(head, `<!-- **Lane:** A — x -->\n${BODY().split('\n').slice(1).join('\n')}`), /no "Lane: A/), 'comments do not count');
  });
});

test('lane A code needs a ready review bound to head', () => {
  withRepo(({ write, commit, run }) => {
    write('src/app.js', 'export const a = 2;\n');
    const reviewed = commit('fix: constant');
    const review = (sha, verdict = 'ready for PR') => `**Reviewed:** ${sha}\n**Verdict:** ${verdict}`;
    assert.ok(has(run(reviewed, BODY()), /needs "Reviewed: <full SHA>"/));
    assert.ok(has(run(reviewed, BODY()), /needs "Verdict: ready for PR"/));
    assert.deepEqual(run(reviewed, BODY({ extra: review(reviewed) })).errors, []);
    assert.ok(has(run(reviewed, BODY({ extra: review(reviewed, 'changes required') })), /Verdict: ready for PR/));
    write('src/app.js', 'export const a = 3;\n');
    const later = commit('fix: again');
    assert.ok(has(run(later, BODY({ extra: review(reviewed) })), /code changed after the lane A review/));
    write('README.md', '# notes\n');
    const docsOnly = commit('docs');
    assert.deepEqual(run(docsOnly, BODY({ extra: review(later) })).errors, [], 'docs after the review are fine');
  });
});

test('without a Code folders setting, any non-Markdown file outside docs/ is code', () => {
  withRepo(
    ({ write, commit, run }) => {
      write('scripts/build.sh', 'echo\n');
      const head = commit('script');
      assert.ok(has(run(head, BODY()), /lane A changes code \(scripts\/build\.sh\)/));
    },
    { agents: AGENTS('`db/`', '`<apps/>`') },
  );
});

test('chore/scaffold is free before approval; after it, leaving docs/environment.md untouched only warns', () => {
  withRepo(({ write, commit, run }) => {
    write('package-lock.json', '{}\n');
    const head = commit('scaffold');
    assert.deepEqual(run(head, undefined, 'chore/scaffold').errors, []);
  });
  withRepo(
    ({ write, commit, run }) => {
      write('package-lock.json', '{}\n');
      const head = commit('scaffold change');
      const r = run(head, undefined, 'chore/scaffold');
      assert.deepEqual(r.errors, []);
      assert.ok(r.warnings.some((w) => /update docs\/environment\.md/.test(w)));
      write('docs/environment.md', '# Env\n\n> **Status:** Draft\n');
      assert.deepEqual(run(commit('amend env'), undefined, 'chore/scaffold').errors, []);
    },
    { env: 'Approved 2026-12-01 (owner)' },
  );
});

test('docs branches are left to the review binding check', () => {
  withRepo(({ write, commit, run }) => {
    write('docs/x.md', 'x\n');
    assert.deepEqual(run(commit('docs'), '', 'docs/FEAT-001-x').errors, []);
  });
});

test('settings come from sdlc.config.json when the base has one', () => {
  withRepo(({ git, root, write, commit }) => {
    git('checkout', '-q', 'main');
    write('sdlc.config.json', JSON.stringify({ version: 1, owner: 'o', defaultBranch: 'main', mergeMethod: 'merge', kitPath: 'k', tracker: { type: 'local' }, codeFolders: ['lib/'], laneBPaths: ['money/'] }));
    const base = commit('config');
    git('checkout', '-q', '-b', 'fix/x');
    write('money/a.ts', '1\n');
    write('src/app.js', 'export const a = 5;\n');
    const head = commit('x');
    const r = checkLane({ root, base, head, branch: 'fix/x', body: BODY() });
    assert.ok(has(r, /changes lane B paths: money\/a\.ts/));
    assert.ok(!has(r, /lane A changes code/), 'src/ is code only in the old AGENTS.md table');
  });
});

test('lane A code in a security-relevant file needs a security line', () => {
  withRepo(({ write, commit, run }) => {
    write('src/middleware/log.js', '1\n');
    const head = commit('log');
    const extra = `**Reviewed:** ${head}\n**Verdict:** ready for PR`;
    assert.ok(has(run(head, BODY({ extra })), /security-relevant files \(src\/middleware\/log\.js\)/));
    assert.deepEqual(run(head, BODY({ extra: `${extra}\n**Security:** checked — logs no header or body` })).errors, []);
  });
});

test('chore/setup may change no code beyond setup files; other files only warn', () => {
  withRepo(({ write, commit, run }) => {
    write('sdlc.config.json', '{}\n');
    write('.github/workflows/sdlc-artifacts.yml', 'name: x\n');
    assert.deepEqual(run(commit('setup'), undefined, 'chore/setup').errors, []);
    write('docs/notes.md', '# Notes\n');
    const doc = run(commit('a note'), undefined, 'chore/setup');
    assert.deepEqual(doc.errors, []);
    assert.ok(doc.warnings.some((w) => /also changes docs\/notes\.md/.test(w)));
    write('src/app.js', 'export const a = 7;\n');
    assert.ok(has(run(commit('ride along'), undefined, 'chore/setup'), /setup does not own: src\/app\.js/));
  });
});
