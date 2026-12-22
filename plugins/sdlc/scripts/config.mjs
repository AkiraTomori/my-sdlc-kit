// sdlc.config.json: the project's machine-readable settings, read by every script and by CI.
// The schema (../schemas/sdlc.config.schema.json) is the single definition of the fields; this file
// interprets the few JSON Schema keywords it uses. No dependencies; Node >= 18.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const CONFIG_FILE = 'sdlc.config.json';
export const DEFAULT_FEATURES_ROOT = 'docs/features';
const schema = JSON.parse(readFileSync(new URL('../schemas/sdlc.config.schema.json', import.meta.url), 'utf8'));

/** A change to one of these makes the security axis of a review mandatory. */
export const DEFAULT_SECURITY_PATHS = [
  // identity, permissions, secrets, untrusted input
  '**/auth/**', '**/security/**', '**/permissions/**', '**/policies/**', '**/crypto/**', '**/middleware/**',
  '**/webhooks/**', '**/uploads/**', '.env*', 'middleware.*',
  // the surface clients can reach
  '*.proto', 'openapi*.yaml', 'openapi*.yml', 'openapi*.json', '*.graphql', '*.graphqls',
  // dependencies
  'package.json', 'package-lock.json', 'npm-shrinkwrap.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lock', 'bun.lockb',
  'pyproject.toml', 'requirements*.txt', 'poetry.lock', 'uv.lock', 'Pipfile', 'Pipfile.lock', 'go.mod', 'go.sum',
  'Cargo.toml', 'Cargo.lock', 'Gemfile', 'Gemfile.lock', 'composer.json', 'composer.lock', 'pom.xml', 'build.gradle*', '*.csproj',
  // what runs with credentials
  '.github/workflows/**', 'Dockerfile*', 'docker-compose*', '*.tf',
];

/** A change to one of these (tests, stories and docs/ excepted) makes the ui axis and rendered evidence mandatory. */
export const DEFAULT_UI_PATHS = ['*.tsx', '*.jsx', '*.vue', '*.svelte', '*.css', '*.scss', '*.less', '*.html'];

function validate(value, rule, at, errors) {
  if ('const' in rule && value !== rule.const) return void errors.push(`${at} must be ${JSON.stringify(rule.const)}`);
  if (rule.enum && !rule.enum.includes(value)) return void errors.push(`${at} must be one of ${rule.enum.join(', ')}`);
  if (rule.type) {
    const type = Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value;
    if (type !== rule.type) return void errors.push(`${at} must be of type ${rule.type}`);
  }
  if (rule.pattern && !new RegExp(rule.pattern).test(value)) errors.push(`${at} is empty, a placeholder or not in the expected form (got "${value}")`);
  if (rule.items) value.forEach((v, i) => validate(v, rule.items, `${at}[${i}]`, errors));
  if (rule.properties) {
    for (const k of rule.required ?? []) if (!Object.hasOwn(value, k)) errors.push(`${at === '$' ? '' : `${at}.`}${k} is missing`);
    for (const [k, v] of Object.entries(value)) {
      const name = at === '$' ? k : `${at}.${k}`;
      if (Object.hasOwn(rule.properties, k)) validate(v, rule.properties[k], name, errors);
      else if (rule.additionalProperties === false) errors.push(`${name} is not a known setting`);
    }
  }
}

/** Parse and validate the file's text: { config, errors }. config is null when it is not a JSON object. */
export function parseConfig(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch (err) {
    return { config: null, errors: [`not valid JSON: ${err.message}`] };
  }
  const errors = [];
  validate(value, schema, '$', errors);
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return { config: null, errors };
  if (value.tracker?.type === 'github' && !value.tracker.repo) errors.push('tracker.repo is required when tracker.type is github');
  return { config: value, errors };
}

/** The project's config from the working tree: { found, config, errors }. */
export function loadConfig(root) {
  const path = join(root, CONFIG_FILE);
  if (!existsSync(path)) return { found: false, config: null, errors: [] };
  return { found: true, ...parseConfig(readFileSync(path, 'utf8')) };
}

/** Features root: $SDLC_FEATURES_ROOT, then the config, then docs/features. `explicit` when someone set it. */
export function featuresRoot(root, env = process.env) {
  if (env.SDLC_FEATURES_ROOT) return { path: env.SDLC_FEATURES_ROOT, explicit: true };
  const value = loadConfig(root).config?.featuresRoot;
  return { path: typeof value === 'string' && value ? value : DEFAULT_FEATURES_ROOT, explicit: false };
}

/** The config as committed at `rev`; null when absent or invalid there. */
export function configAt(git, rev) {
  try {
    const { config, errors } = parseConfig(git('show', `${rev}:${CONFIG_FILE}`));
    return errors.length ? null : config;
  } catch {
    return null;
  }
}
