// 22.12.2026: News Hub und Bücherregal liegen unter derselben Adresse (cedrikbrhl.github.io).
// Turm-Training räumt darum nur die eigenen Offline-Speicher auf.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (f) => readFileSync(new URL(`../site/${f}`, import.meta.url), 'utf8');

test('a new version removes only older Turm-Training caches', async () => {
  const names = ['turm-training-v2-1', 'news-hub-v1', 'regal-v9'], on = {};
  let done;
  vm.runInNewContext(read('sw.js'), {
    URL, setTimeout, Promise,
    self: { addEventListener: (t, f) => { on[t] = f; }, clients: { claim() {} }, location: { origin: 'https://x' } },
    caches: { keys: async () => [...names], delete: async (k) => { names.splice(names.indexOf(k), 1); } },
  });
  on.activate({ waitUntil: (p) => { done = p; } });
  await done;
  assert.deepEqual(names, ['news-hub-v1', 'regal-v9']);
});

test('„App neu laden“ leaves the other apps alone', () => {
  const js = read('app.js').match(/async function freshReload\(\)[\s\S]*?\n}/)[0];
  assert.ok(js.includes("k.startsWith('turm-training-')"));
  assert.ok(!js.includes('getRegistrations'));
});
