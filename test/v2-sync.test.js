import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSync, encodeContent, decodeContent } from '../site/test/sync.js';

const tick = (id) => ({ id, person: 'laura', unit: 'B', mini: false, date: '2026-12-21', at: `2026-12-21T10:00:0${id}.000Z` });
const lv = (key, level, at) => ({ id: `laura:${key}`, person: 'laura', key, level, at });
const json = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

function fakeGitHub(data) {
  const calls = [];
  let current = data ? { data, sha: 's0' } : null;
  const fetch = async (url, opts = {}) => {
    calls.push(opts.method || 'GET');
    if ((opts.method || 'GET') === 'GET') {
      if (!current) return json(404, {});
      return json(200, { sha: current.sha, content: encodeContent(current.data) });
    }
    const body = JSON.parse(opts.body);
    current = { data: decodeContent(body.content), sha: `s${calls.length}` };
    return json(201, {});
  };
  return { fetch, calls, get data() { return current?.data; } };
}

test('v2: Stufen werden mitgeschrieben und gelesen', async () => {
  const gh = fakeGitHub(null);
  const sync = createSync({ token: 'x', fetch: gh.fetch });
  const out = await sync.push([tick('1')], [lv('A1', 1, '2026-12-21T10:00:00Z')]);
  assert.equal(out.ticks.length, 1);
  assert.equal(out.levels.length, 1);
  assert.equal(gh.data.version, 2);
  assert.equal(gh.data.levels[0].level, 1);
  const back = await sync.pull();
  assert.equal(back.levels[0].id, 'laura:A1');
});

test('v2: alte Datei ohne Stufen wird ergänzt, nichts geht verloren', async () => {
  const gh = fakeGitHub({ version: 1, ticks: [tick('1')] });
  const sync = createSync({ token: 'x', fetch: gh.fetch });
  const out = await sync.push([tick('2')], [lv('B1', -1, '2026-12-21T10:00:00Z')]);
  assert.equal(out.ticks.length, 2);
  assert.deepEqual(gh.data.levels.map((l) => l.level), [-1]);
});

test('v2: neuere Stufe aus der Ferne gewinnt; ohne Änderung kein Schreiben', async () => {
  const gh = fakeGitHub({ version: 2, ticks: [tick('1')], levels: [lv('A1', 1, '2026-12-22T10:00:00Z')] });
  const sync = createSync({ token: 'x', fetch: gh.fetch });
  const out = await sync.push([tick('1')], [lv('A1', -1, '2026-12-21T10:00:00Z')]);
  assert.equal(out.levels[0].level, 1);
  assert.deepEqual(gh.calls, ['GET']);
});
