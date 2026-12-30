import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

function markdown(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) {
      // Templates in assets/ and templates/ link to files of the future project, not to the plugin.
      // Imported skills (with UPSTREAM.md) keep their upstream text; only UPSTREAM.md itself is checked.
      if (entry === 'assets' || entry === 'templates') continue;
      if (existsSync(join(p, 'UPSTREAM.md'))) out.push(join(p, 'UPSTREAM.md'));
      else out.push(...markdown(p));
    } else if (entry.endsWith('.md')) out.push(p);
  }
  return out;
}

// GitHub heading anchors: lower case, inline code marks dropped, punctuation removed, spaces become "-".
export function slug(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

const anchorsCache = new Map();
function anchors(file) {
  if (!anchorsCache.has(file)) {
    const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
    anchorsCache.set(file, new Set([...text.matchAll(/^#{1,6}\s+(.+?)\s*$/gm)].map((m) => slug(m[1]))));
  }
  return anchorsCache.get(file);
}

function brokenLinks(files) {
  const broken = [];
  for (const file of files) {
    const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1];
      if (/^(https?:|mailto:)/.test(target) || target.includes('<')) continue;
      const [pathPart, anchor] = target.split('#');
      const path = pathPart ? join(dirname(file), pathPart) : file;
      if (!existsSync(path)) broken.push(`${relative(root, file)} → ${target}`);
      else if (anchor && path.endsWith('.md') && !anchors(path).has(anchor)) broken.push(`${relative(root, file)} → ${target} (no such heading)`);
    }
  }
  return broken;
}

test('relative links and their #anchors in the plugin resolve', () => {
  assert.deepEqual(brokenLinks(markdown(join(root, 'plugins/sdlc'))), []);
});

test('relative links and their #anchors in the README resolve', () => {
  assert.deepEqual(brokenLinks([join(root, 'README.md')]), []);
});
