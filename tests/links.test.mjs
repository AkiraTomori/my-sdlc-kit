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
      // Templates in assets/ link to files of the future feature folder, not to the plugin.
      if (entry !== 'assets') out.push(...markdown(p));
    } else if (entry.endsWith('.md')) out.push(p);
  }
  return out;
}

test('relative links in the plugin resolve', () => {
  const broken = [];
  for (const file of markdown(join(root, 'plugins/sdlc'))) {
    const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1];
      if (/^(https?:|mailto:|#)/.test(target) || target.includes('<')) continue;
      const path = join(dirname(file), target.split('#')[0]);
      if (!existsSync(path)) broken.push(`${relative(root, file)} → ${target}`);
    }
  }
  assert.deepEqual(broken, []);
});
