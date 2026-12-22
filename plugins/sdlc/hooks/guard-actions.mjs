#!/usr/bin/env node
// PreToolUse(Bash) guard shipped with the `sdlc` plugin.
//
// Best-effort backstop for *direct* shell calls, not a shell interpreter or a
// security boundary. It returns "deny" or "ask" for a short list of
// outward-facing / hard-to-undo actions and stays silent (normal permission
// flow) for everything else.
//
// How it decides: the command is split into real commands (quote-, heredoc-
// and operator-aware, including "$(...)"), wrappers like `npx` / `env X=1` /
// `sudo -u me` / `timeout 60` / `rtk` are skipped, and rules look at the program and its arguments, so a commit
// message or grep pattern that merely *mentions* `git push --force` is fine.
//
// Policy (see README for the table):
//   deny  force-push (--force, -f, +refspec); `gh pr merge` without
//         --match-head-commit <40-hex SHA>, or with --auto / --admin; merging
//         a PR through `gh api`
//   ask   push to a protected/unknown branch, --force-with-lease, deleting or
//         mass-pushing refs, PR merge of an exact head, deploy/publish, destructive SQL,
//         risky ORM/migration actions, anything aimed at prod/staging or a
//         non-local database, deleting docker volumes, terraform/kubectl/helm
//         changes, GitHub releases, workflow runs and repository settings,
//         `git reset --hard`, `git clean -f`.
//   allow everyday local work: feature-branch pushes, `prisma migrate dev`,
//         `npm run seed`, `docker system prune` (without volumes), ...
//
// Env: SDLC_PROTECTED_BRANCHES="main,release/*" overrides the protected list.

import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SEVERITY = { ask: 1, deny: 2 };

const DEFAULT_PROTECTED = [
  'main', 'master', 'develop', 'development', 'trunk',
  'production', 'prod', 'staging', 'release', 'release/*', 'releases/*',
];

// Programs that run the command that follows them -> their options that take a separate value.
const WRAPPERS = new Map(Object.entries({
  env: ['-u', '--unset', '-C', '--chdir'],
  sudo: ['-u', '--user', '-g', '--group', '-h', '--host', '-p', '--prompt', '-C', '-D', '--chdir', '-R', '-T', '-U', '-r', '-t'],
  doas: ['-u', '-C'],
  timeout: ['-s', '--signal', '-k', '--kill-after'],
  gtimeout: ['-s', '--signal', '-k', '--kill-after'],
  nice: ['-n', '--adjustment'],
  ionice: ['-c', '-n', '--class', '--classdata'],
  stdbuf: ['-i', '-o', '-e'],
  xargs: ['-n', '-I', '-P', '-L', '-s', '-d', '-E', '-a'],
  exec: ['-a'],
  time: ['-o', '-f'],
  caffeinate: ['-t', '-w'],
  npx: ['-p', '--package'],
  command: [], nohup: [], builtin: [], setsid: [], bunx: [], rtk: [],
}));
// Shell keywords that can stand in front of a command in the same segment.
const KEYWORDS = new Set(['if', 'then', 'else', 'elif', 'do', 'while', 'until', '!', '{']);
const PKG_MANAGERS = new Set(['npm', 'pnpm', 'yarn', 'bun']);
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash']);

const PRISMA_LIKE = new Set(['prisma']);
const ORM_TOOLS = new Set([
  'sequelize', 'sequelize-cli', 'typeorm', 'knex', 'drizzle-kit', 'alembic', 'manage.py',
]);
const SQL_CLIENTS = new Set(['psql', 'mysql', 'mariadb', 'sqlite3', 'mongosh', 'sqlcmd']);
const DEPLOY_CLIS = new Set([
  'vercel', 'wrangler', 'netlify', 'firebase', 'fly', 'flyctl', 'railway', 'render', 'heroku',
]);
const KNOWN_BINS = new Set([...PRISMA_LIKE, ...ORM_TOOLS, ...DEPLOY_CLIS, 'psql']);

const DEPLOY_SCRIPT = /(?:^|[:\-_])(?:deploy|release|publish)(?:$|[:\-_])/i;
const DB_SCRIPT = /(?:^|[:\-_])(?:migrate|migration|migrations|seed|db)(?:$|[:\-_])/i;
const DESTRUCTIVE_WORD = /\b(?:drop|reset|rollback|undo|flush|fresh|refresh|wipe|purge|truncate)\b/i;

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', 'host.docker.internal']);
const DB_URL = /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|sqlserver):\/\/(?:[^@/\s'"]*@)?([^/:\s'"?,\]]+)/gi;

// ---------------------------------------------------------------- parsing

/**
 * Split a shell command into simple commands, each an array of unquoted words.
 * A command may also carry `stdin` (its heredoc body) and `producer` (the
 * command piped into it).
 */
export function parse(command) {
  const segments = [];
  scan(command, 0, null, segments);
  return segments;
}

/** Scan from `start` until the unquoted `stop` character (or the end); returns the index where it stopped. */
function scan(command, start, stop, segments) {
  let words = [];
  let cur = '';
  let started = false;
  let quote = null;
  let producer = null;
  let depth = 0;
  const heredocs = [];
  const len = command.length;

  const endWord = () => {
    if (started) words.push(cur);
    cur = '';
    started = false;
  };
  const endSegment = () => {
    endWord();
    if (!words.length) return;
    if (producer) words.producer = producer;
    producer = null;
    segments.push(words);
    words = [];
  };

  let i = start;
  for (; i < len; i++) {
    const c = command[i];

    if (quote === "'") {
      if (c === "'") quote = null;
      else cur += c;
      continue;
    }
    if (quote === '"') {
      if (c === '\\' && i + 1 < len) { cur += command[++i]; continue; }
      if (c === '"') { quote = null; continue; }
      // "$(...)" and "`...`" run their content even inside double quotes; "$((...))" is arithmetic.
      const dollar = c === '$' && command[i + 1] === '(' && command[i + 2] !== '(';
      if (dollar || (c === '`' && stop !== '`')) {
        const from = i + (dollar ? 2 : 1);
        const end = scan(command, from, dollar ? ')' : '`', segments);
        cur += command.slice(i, end + 1);
        i = end;
        continue;
      }
      cur += c;
      continue;
    }

    if (c === stop && depth === 0) break;
    if (c === '\\') {
      if (command[i + 1] === '\n') { i++; continue; } // line continuation
      if (i + 1 < len) { cur += command[++i]; started = true; }
      continue;
    }
    if (c === "'" || c === '"') { quote = c; started = true; continue; }
    if (c === '#' && !started) {
      while (i + 1 < len && command[i + 1] !== '\n') i++;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r') { endWord(); continue; }
    if (c === '\n') {
      endSegment();
      for (const { term, owner } of heredocs.splice(0)) {
        // The heredoc body is data for its command, not commands of this shell.
        const body = [];
        let j = i + 1;
        while (j < len) {
          let eol = command.indexOf('\n', j);
          if (eol === -1) eol = len;
          const line = command.slice(j, eol);
          j = eol + 1;
          if (line.trim() === term) break;
          body.push(line);
        }
        owner.stdin = body.join('\n');
        i = j - 1;
      }
      continue;
    }
    if (command.startsWith('<<<', i)) { endWord(); words.push('<<<'); i += 2; continue; }
    if (c === '<' && command[i + 1] === '<') {
      let j = i + 2;
      if (command[j] === '-') j++;
      while (command[j] === ' ' || command[j] === '\t') j++;
      let term = '';
      let q = null;
      for (; j < len; j++) {
        const d = command[j];
        if (q) { if (d === q) q = null; else term += d; continue; }
        if (d === "'" || d === '"') { q = d; continue; }
        if (/[\s;&|()<>]/.test(d)) break;
        term += d;
      }
      endWord();
      if (term) heredocs.push({ term, owner: words });
      i = j - 1;
      continue;
    }
    if (c === '|') {
      const before = segments.length;
      endSegment();
      if (command[i + 1] === '|') i++;
      else if (segments.length > before) producer = segments[segments.length - 1];
      continue;
    }
    if (c === '(') { depth++; endSegment(); continue; }
    if (c === ')') { if (depth) depth--; endSegment(); continue; }
    if (c === ';' || c === '`') { endSegment(); continue; }
    if (c === '&') {
      // `2>&1` and `&>file` are redirections, not separators.
      if (command[i - 1] === '>' || command[i + 1] === '>') { cur += c; started = true; continue; }
      endSegment();
      continue;
    }
    cur += c;
    started = true;
  }
  endSegment();
  return i;
}

/** Text a command reads on stdin, when the command line itself shows it. */
function stdinText(words) {
  if (words.stdin !== undefined) return words.stdin;
  const from = words.producer;
  if (!from) return '';
  if (['echo', 'printf'].includes(base(from[0]))) return from.slice(1).filter((a) => !/^-[neE]+$/.test(a)).join(' ');
  return base(from[0]) === 'cat' ? from.stdin ?? '' : '';
}

// ---------------------------------------------------------------- helpers

const base = (word) => word.replace(/^.*[\\/]/, '').replace(/\.(?:cmd|exe|ps1)$/i, '');
const ask = (reason) => ({ decision: 'ask', reason });
const deny = (reason) => ({ decision: 'deny', reason });
const firstPositional = (args) => args.find((a) => !a.startsWith('-'));

/** Positional arguments, skipping the listed options together with their separate value. */
function positionals(args, valued = []) {
  const out = [];
  for (let i = 0; i < args.length; i++) {
    if (valued.includes(args[i])) i++;
    else if (!args[i].startsWith('-')) out.push(args[i]);
  }
  return out;
}

function protectedPatterns(env) {
  const raw = env.SDLC_PROTECTED_BRANCHES;
  if (raw && raw.trim()) return raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return DEFAULT_PROTECTED;
}

function isProtected(branch, patterns) {
  const b = branch.replace(/^refs\/heads\//, '').toLowerCase();
  return patterns.some((p) => (p.endsWith('*') ? b.startsWith(p.slice(0, -1)) : b === p));
}

function defaultCurrentBranch(dir) {
  try {
    return execFileSync('git', ['-C', dir || process.cwd(), 'symbolic-ref', '--short', '-q', 'HEAD'], {
      encoding: 'utf8', timeout: 2000, stdio: ['ignore', 'pipe', 'ignore'],
    }).trim() || null;
  } catch {
    return null;
  }
}

/** Reason string when the text points at production/staging or a non-local database. */
function remoteTargetHint(text) {
  if (/\b(?:prod|production|staging)\b/i.test(text)) return 'it mentions production/staging';
  for (const m of text.matchAll(DB_URL)) {
    const host = m[1].toLowerCase();
    if (!LOCAL_HOSTS.has(host) && !/^127\./.test(host)) return `database host "${host}" is not local`;
  }
  return null;
}

// ---------------------------------------------------------------- rules

function gitRule(args, ctx) {
  let i = 0;
  let dir = ctx.cwd;
  while (i < args.length && args[i].startsWith('-')) {
    const a = args[i];
    if (a === '-C') { dir = resolve(ctx.cwd || process.cwd(), args[i + 1] || '.'); i += 2; continue; }
    if (a === '-c' || a === '--git-dir' || a === '--work-tree' || a === '--namespace') { i += 2; continue; }
    i++;
  }
  const rest = args.slice(i + 1);
  if (args[i] === 'reset' && rest.includes('--hard')) {
    return ask('git reset --hard discards uncommitted work; confirm the target with the owner.');
  }
  if (args[i] === 'clean') {
    const has = (short, long) => rest.some((a) => a === long || new RegExp(`^-[A-Za-z]*${short}`).test(a));
    if (has('f', '--force') && !has('n', '--dry-run')) return ask('git clean deletes untracked files for good; confirm with the owner (preview with -n).');
  }
  if (args[i] !== 'push') return null;

  let force = false;
  let lease = false;
  let risky = null;
  const positional = [];
  for (const a of args.slice(i + 1)) {
    if (a.startsWith('--')) {
      const flag = a.split('=')[0];
      if (flag === '--force') force = true;
      else if (flag === '--force-with-lease' || flag === '--force-if-includes') lease = true;
      else if (['--delete', '--tags', '--mirror', '--prune', '--all'].includes(flag)) risky = flag;
    } else if (/^-[A-Za-z]+$/.test(a)) {
      if (a.includes('f')) force = true;
      if (a.includes('d')) risky = '--delete';
    } else {
      positional.push(a);
    }
  }

  const remote = positional[0];
  const refspecs = positional.slice(1);
  if (force || refspecs.some((r) => r.startsWith('+'))) {
    return deny('Force-push is disabled. Use a normal push; if history truly must be rewritten, ask the owner to run it.');
  }
  if (lease) return ask('--force-with-lease rewrites remote history; confirm the branch with the owner.');
  if (risky) return ask(`git push ${risky} affects many or remote refs; confirm with the owner.`);
  if (remote === 'heroku' || remote === 'dokku') return ask('Pushing to this remote deploys; confirm the target with the owner.');

  const patterns = protectedPatterns(ctx.env);
  const current = () => {
    try { return ctx.currentBranch(dir); } catch { return null; }
  };
  const targets = refspecs.length ? refspecs : ['HEAD'];
  for (const spec of targets) {
    if (spec.startsWith(':')) return ask('This deletes a remote branch; confirm with the owner.');
    let dst = spec.includes(':') ? spec.slice(spec.lastIndexOf(':') + 1) : spec;
    if (dst === 'HEAD') {
      const branch = current();
      if (!branch) return ask('Cannot tell which branch this push targets; confirm the remote and branch.');
      dst = branch;
    }
    if (dst.startsWith('refs/tags/')) return ask('Pushing a tag publishes a release marker; confirm with the owner.');
    if (isProtected(dst, patterns)) return ask(`"${dst.replace(/^refs\/heads\//, '')}" is a protected branch; confirm before pushing.`);
  }
  return null;
}

function deployRule(prog, args) {
  const first = firstPositional(args);
  const flags = args.filter((a) => a.startsWith('-'));
  const msg = 'Deployment needs explicit target-specific approval.';
  switch (prog) {
    case 'vercel':
      if (!first || ['deploy', 'promote', 'rollback', 'remove', 'rm'].includes(first)
        || flags.some((f) => /^--prod(?:uction)?$/.test(f))) return ask(msg);
      return null;
    case 'wrangler':
      if (['deploy', 'publish', 'delete', 'rollback'].includes(first)
        || (first === 'pages' && args.includes('deploy'))) return ask(msg);
      return null;
    case 'netlify':
    case 'firebase':
      return first === 'deploy' ? ask(msg) : null;
    case 'fly':
    case 'flyctl':
      return ['deploy', 'launch', 'destroy'].includes(first) || args.includes('destroy') ? ask(msg) : null;
    case 'railway':
      return ['up', 'deploy', 'redeploy', 'down'].includes(first) ? ask(msg) : null;
    case 'render':
      return args.some((a) => a === 'deploy' || a === 'deploys') ? ask(msg) : null;
    case 'heroku':
      return /^(?:container:release|releases:rollback|pipelines:promote|apps:destroy|pg:(?:reset|push|copy|promote))$/.test(first || '')
        ? ask(msg) : null;
    default:
      return null;
  }
}

const INFRA = {
  terraform: ['apply', 'destroy', 'import', 'taint'],
  tofu: ['apply', 'destroy', 'import', 'taint'],
  pulumi: ['up', 'update', 'destroy', 'import'],
  helm: ['install', 'upgrade', 'uninstall', 'delete', 'rollback'],
  kubectl: ['apply', 'create', 'replace', 'patch', 'edit', 'set', 'scale', 'delete', 'drain', 'cordon', 'taint'],
};
const INFRA_VALUED = ['-n', '--namespace', '--context', '--kube-context', '--kubeconfig', '--cluster', '--user', '-s', '--server', '-C', '--cwd', '--stack'];

function infraRule(prog, args) {
  if (args.some((a) => /^--dry-run(?:=(?!none)|$)/.test(a))) return null;
  const [verb, sub] = positionals(args, INFRA_VALUED);
  if (INFRA[prog].includes(verb)
    || (prog === 'kubectl' && verb === 'rollout' && ['undo', 'restart'].includes(sub))
    || (['terraform', 'tofu'].includes(prog) && verb === 'state' && ['rm', 'mv', 'push'].includes(sub))) {
    return ask(`${prog} ${verb} changes infrastructure; confirm the exact target with the owner.`);
  }
  return null;
}

function supabaseRule(args, hint) {
  const [a, b] = positionals(args, ['--workdir', '--project-ref', '--db-url', '--profile']);
  if (a === 'db' && b === 'reset') return ask('supabase db reset drops and rebuilds the database; confirm the target.');
  if (a === 'db' && b === 'push' && !args.includes('--local') && !args.includes('--dry-run')) return ask('supabase db push changes the linked remote database; confirm the target.');
  if (a === 'migration' && ['up', 'down', 'repair'].includes(b) && (args.includes('--linked') || hint)) return ask(`supabase migration ${b} targets a remote database; confirm it.`);
  if (['functions', 'projects', 'branches', 'secrets'].includes(a) && ['deploy', 'delete', 'unset'].includes(b)) return ask(`supabase ${a} ${b} changes the hosted project; confirm with the owner.`);
  return null;
}

function prismaRule(args, hint) {
  const [a, b] = args.filter((x) => !x.startsWith('-'));
  const flags = args.join(' ');
  if (a === 'migrate') {
    if (['reset', 'deploy', 'resolve'].includes(b)) return ask(`prisma migrate ${b} changes or rebuilds database state; confirm the target database.`);
    if (hint) return ask(`Prisma migration needs approval: ${hint}.`);
  } else if (a === 'db') {
    if (b === 'execute') return ask('prisma db execute runs raw SQL; confirm the target database.');
    if (b === 'push' && /--accept-data-loss|--force-reset/.test(flags)) return ask('This db push may drop data; confirm the target database.');
    if (hint) return ask(`Prisma database command needs approval: ${hint}.`);
  }
  return null;
}

function ormRule(args, hint) {
  const text = args.join(' ');
  if (DESTRUCTIVE_WORD.test(text)) return ask('This migration command can drop or reset data; confirm the target database.');
  if (hint) return ask(`Migration/seed command needs approval: ${hint}.`);
  return null;
}

function sqlRule(args, stdin) {
  const text = `${args.join(' ')} ${stdin}`;
  if (/\bdrop\s+(?:database|table|schema)\b|\btruncate\b/i.test(text)) return ask('Destructive SQL needs explicit approval and a target check.');
  if (/\bdelete\s+from\b/i.test(text) && !/\bwhere\b/i.test(text)) return ask('DELETE without WHERE removes every row; confirm the target.');
  return null;
}

function dockerRule(prog, args) {
  const sub = args.filter((a) => !a.startsWith('-'));
  if ((prog === 'docker-compose' || sub[0] === 'compose') && sub.includes('down')
    && args.slice(args.indexOf('down')).some((a) => a === '-v' || a === '--volumes')) {
    return ask('`compose down -v` permanently deletes the project volumes (including local databases).');
  }
  if (sub[0] === 'volume' && ['rm', 'remove'].includes(sub[1])) return ask('`docker volume rm` permanently deletes volumes (including local databases).');
  if (sub[0] === 'volume' && sub[1] === 'prune') return ask('`docker volume prune` permanently deletes volumes (including local databases).');
  if (sub[0] === 'system' && sub[1] === 'prune' && args.includes('--volumes')) return ask('`system prune --volumes` permanently deletes volumes (including local databases).');
  return null;
}

function pkgRule(prog, args, ctx, assigns, hint) {
  const first = firstPositional(args);
  if (first === 'publish') return ask('Publishing a package is outward-facing; confirm with the owner.');
  const script = first === 'run' || first === 'run-script'
    ? firstPositional(args.slice(args.indexOf(first) + 1))
    : first;
  if (!script) return null;
  if (prog !== 'npm' && KNOWN_BINS.has(script)) {
    return evalWords(args.slice(args.indexOf(script)), ctx, assigns);
  }
  if (DEPLOY_SCRIPT.test(script)) return ask('Deployment/release scripts need explicit target-specific approval.');
  if (DB_SCRIPT.test(script) && hint) return ask(`Database script needs approval: ${hint}.`);
  return null;
}

// ---------------------------------------------------------------- evaluation

function evalWords(input, ctx, assigns = []) {
  const w = [...input];
  const env = [...assigns];
  const stdin = stdinText(input);

  for (;;) {
    if (!w.length) return null;
    const name = base(w[0]);
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(w[0])) { env.push(w.shift()); continue; }
    if (KEYWORDS.has(w[0])) { w.shift(); continue; }
    if (WRAPPERS.has(name)) {
      const valued = WRAPPERS.get(name);
      w.shift();
      while (w.length && w[0].startsWith('-')) w.splice(0, valued.includes(w[0]) ? 2 : 1);
      if (name === 'timeout' || name === 'gtimeout') w.shift(); // the duration
      if (name === 'rtk' && w[0] === 'proxy') w.shift();
      continue;
    }
    if ((PKG_MANAGERS.has(name) && ['exec', 'dlx'].includes(w[1]))
      || (name === 'bundle' && w[1] === 'exec')
      || (['poetry', 'uv', 'pipenv'].includes(name) && w[1] === 'run')) {
      w.splice(0, 2);
      while (w.length && w[0].startsWith('-')) w.shift();
      continue;
    }
    break;
  }

  const prog = base(w[0]);
  const args = w.slice(1);

  if (SHELLS.has(prog)) {
    const k = args.findIndex((a) => /^-[a-z]*c$/.test(a));
    const script = k !== -1 ? args[k + 1] : (firstPositional(args) === undefined ? stdin : undefined);
    return script ? nested(script, ctx) : null;
  }
  if (prog === 'eval') return nested(args.join(' '), ctx);

  const hint = remoteTargetHint([...w, ...env].join(' '));

  if (prog === 'git') return gitRule(args, ctx);
  if (prog === 'gh') return ghRule(args);
  if (Object.hasOwn(INFRA, prog)) return infraRule(prog, args);
  if (prog === 'supabase') return supabaseRule(args, hint);
  if (DEPLOY_CLIS.has(prog)) return deployRule(prog, args);
  if (PKG_MANAGERS.has(prog)) return pkgRule(prog, args, ctx, env, hint);
  if (PRISMA_LIKE.has(prog)) return prismaRule(args, hint);
  if (ORM_TOOLS.has(prog)) return ormRule(args, hint);
  if (prog === 'flask' && args[0] === 'db') return ormRule(args.slice(1), hint);
  if (prog === 'php' && args[0] === 'artisan') return ormRule(args.slice(1), hint);
  if (/^python3?$/.test(prog) && base(args[0] || '') === 'manage.py') return ormRule(args.slice(1), hint);
  if ((prog === 'rails' || prog === 'rake') && args.some((a) => /^db:/.test(a))) return ormRule(args, hint);
  if (SQL_CLIENTS.has(prog)) return sqlRule(args, stdin);
  if (prog === 'dropdb' || prog === 'dropuser') return ask('Dropping a database/role is destructive; confirm the target.');
  if (prog === 'docker' || prog === 'docker-compose') return dockerRule(prog, args);
  return null;
}

const nested = (script, ctx) => (ctx.depth < 3 ? evaluateWith(script, { ...ctx, depth: ctx.depth + 1 }) : null);

const GH_ASK = {
  release: ['create', 'delete', 'edit', 'upload', 'delete-asset'],
  workflow: ['run', 'enable', 'disable'],
  repo: ['delete', 'archive', 'unarchive', 'rename', 'edit'],
};

function ghRule(input) {
  // -R/--repo may stand anywhere, also between `pr` and `merge`.
  const args = [];
  for (let i = 0; i < input.length; i++) {
    if (input[i] === '-R' || input[i] === '--repo') i++;
    else if (!/^(?:-R.|--repo=)/.test(input[i])) args.push(input[i]);
  }
  const [group, verb] = args;
  if (group === 'pr' && verb === 'merge') return ghMergeRule(args.slice(2));
  if (group === 'api') return ghApiRule(args.slice(1));
  if (Object.hasOwn(GH_ASK, group ?? '') && GH_ASK[group].includes(verb)) {
    return ask(`gh ${group} ${verb} is outward-facing or hard to undo; confirm with the owner.`);
  }
  return null;
}

// `gh api` reaches the same actions as the commands above; judge it by endpoint and method.
function ghApiRule(args) {
  const text = args.join(' ');
  const path = positionals(args, ['-X', '--method', '-f', '--raw-field', '-F', '--field', '-H', '--header', '-q', '--jq', '-t', '--template', '--input', '--hostname', '--cache', '-p', '--preview'])[0] ?? '';
  if (path === 'graphql') {
    if (/\b(?:mergePullRequest|enablePullRequestAutoMerge)\b/.test(text)) return deny('Merging through the GraphQL API skips the exact-head check; use gh pr merge --match-head-commit <SHA>.');
    if (/\b(?:enqueuePullRequest|mergeBranch|deleteRef|updateRefs?|deleteRepository)\b/.test(text)) return ask('This GraphQL mutation changes branches or merges; confirm with the owner.');
    return null;
  }
  const flag = args.findIndex((a) => a === '-X' || a === '--method');
  const inline = args.map((a) => a.match(/^(?:-X=?|--method=)([A-Za-z]+)$/)).find(Boolean);
  const sendsBody = args.some((a) => /^(?:-[fF]|--(?:raw-)?field\b|--input\b)/.test(a));
  const method = (flag !== -1 ? args[flag + 1] ?? '' : inline ? inline[1] : sendsBody ? 'POST' : 'GET').toUpperCase();
  if (method === 'GET') return null;
  if (/\/pulls\/[^/]+\/merge\b/.test(path)) return deny('Merging through gh api skips the exact-head check; use gh pr merge --match-head-commit <SHA>.');
  if (method === 'DELETE') return ask('gh api DELETE removes something on GitHub; confirm with the owner.');
  if (/\/(?:merges|git\/refs|releases|dispatches|rulesets|protection)(?:\/|$|\?)/.test(path) || /^\/?repos\/[^/]+\/[^/]+\/?$/.test(path)) {
    return ask(`gh api ${method} ${path} changes branches, releases, runs or repository settings; confirm with the owner.`);
  }
  return null;
}

// A merge must name the exact head that was reviewed and checked, and never bypass protections.
function ghMergeRule(args) {
  if (args.some((a) => a === '--auto' || a.startsWith('--auto='))) return deny('gh pr merge --auto merges a head nobody approved; merge the exact approved head instead.');
  if (args.some((a) => a === '--admin' || a.startsWith('--admin='))) return deny('gh pr merge --admin bypasses branch protection; that is never authorized.');
  const i = args.findIndex((a) => a === '--match-head-commit' || a.startsWith('--match-head-commit='));
  const sha = i === -1 ? null : args[i].includes('=') ? args[i].split('=')[1] : args[i + 1];
  if (!sha || !/^[0-9a-f]{40}$/.test(sha)) {
    return deny('gh pr merge needs --match-head-commit <full 40-character SHA> of the approved head (Git Publication §5).');
  }
  return ask(`Merging requires the owner's authorization for this PR at head ${sha.slice(0, 7)}; opening a PR does not authorize merging it.`);
}

function evaluateWith(command, ctx) {
  let worst = null;
  for (const words of parse(command)) {
    const verdict = evalWords(words, ctx);
    if (verdict && (!worst || SEVERITY[verdict.decision] > SEVERITY[worst.decision])) worst = verdict;
  }
  return worst;
}

/**
 * @param {string} command  Bash command line
 * @param {{cwd?: string, env?: object, currentBranch?: (dir?: string) => string|null}} [options]
 * @returns {{decision: 'ask'|'deny', reason: string} | null}  null = no opinion
 */
export function evaluate(command, options = {}) {
  const ctx = {
    cwd: options.cwd,
    env: options.env ?? process.env,
    currentBranch: options.currentBranch ?? defaultCurrentBranch,
    depth: 0,
  };
  try {
    return evaluateWith(command, ctx);
  } catch {
    return ask('The SDLC guard could not analyse this command; confirm it manually.');
  }
}

// ---------------------------------------------------------------- hook entry

function main() {
  let input = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => { input += chunk; });
  process.stdin.on('end', () => {
    let event;
    try {
      event = JSON.parse(input);
    } catch {
      process.stderr.write('SDLC guard: invalid hook input; blocking call.\n');
      process.exitCode = 2;
      return;
    }
    if (event.tool_name !== 'Bash') return;
    const command = event.tool_input && event.tool_input.command;
    if (typeof command !== 'string') {
      process.stderr.write('SDLC guard: missing Bash command; blocking call.\n');
      process.exitCode = 2;
      return;
    }
    const verdict = evaluate(command, { cwd: event.cwd });
    if (!verdict) return;
    process.stdout.write(`${JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: verdict.decision,
        permissionDecisionReason: verdict.reason,
      },
    })}\n`);
  });
}

const invokedDirectly = (() => {
  try {
    return Boolean(process.argv[1])
      && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (invokedDirectly) main();
