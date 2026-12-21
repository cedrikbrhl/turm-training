import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSync, readLinkToken, encodeContent, decodeContent } from '../site/sync.js';

const tick = (id) => ({ id, person: 'cedrik', unit: 'A', mini: false, date: '2026-12-21', at: `2026-12-21T10:00:0${id}.000Z` });
const json = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

/** Schein-GitHub: hält eine Datei mit sha; optional erster PUT als Konflikt. */
function fakeGitHub({ file = null, conflictOnce = false, status = null } = {}) {
  const calls = [];
  let current = file; // {ticks, sha}
  let conflicted = false;
  const fetch = async (url, opts = {}) => {
    calls.push({ url, opts });
    if (status) return json(status, { message: 'nope' });
    const method = opts.method || 'GET';
    if (method === 'GET') {
      if (!current) return json(404, { message: 'Not Found' });
      return json(200, { sha: current.sha, content: encodeContent({ version: 1, ticks: current.ticks }) });
    }
    const body = JSON.parse(opts.body);
    if (conflictOnce && !conflicted) {
      conflicted = true;
      current = { ticks: [...(current?.ticks || []), tick('9')], sha: 'other' };
      return json(409, { message: 'conflict' });
    }
    if (current && body.sha !== current.sha) return json(409, { message: 'conflict' });
    current = { ticks: decodeContent(body.content).ticks, sha: `s${calls.length}` };
    return json(201, { content: { sha: current.sha } });
  };
  return { fetch, calls, get file() { return current; } };
}

test('404: Datei wird ohne sha angelegt', async () => {
  const gh = fakeGitHub();
  const sync = createSync({ token: 'x', fetch: gh.fetch });
  const out = await sync.push([tick('1')]);
  assert.equal(out.length, 1);
  const put = gh.calls.find((c) => c.opts.method === 'PUT');
  assert.equal(JSON.parse(put.opts.body).sha, undefined);
  assert.equal(gh.file.ticks.length, 1);
  assert.match(put.url, /repos\/cedrikbrhl\/turm-training-daten\/contents\/striche\.json/);
  assert.equal(put.opts.headers.Authorization, 'Bearer x');
});

test('Konflikt: zweiter Versuch enthält beide Striche', async () => {
  const gh = fakeGitHub({ file: { ticks: [tick('1')], sha: 'a' }, conflictOnce: true });
  const sync = createSync({ token: 'x', fetch: gh.fetch });
  const out = await sync.push([tick('2')]);
  assert.deepEqual(out.map((t) => t.id).sort(), ['1', '2', '9']);
  assert.deepEqual(gh.file.ticks.map((t) => t.id).sort(), ['1', '2', '9']);
});

test('nichts Neues: kein PUT', async () => {
  const gh = fakeGitHub({ file: { ticks: [tick('1')], sha: 'a' } });
  const sync = createSync({ token: 'x', fetch: gh.fetch });
  await sync.push([tick('1')]);
  assert.equal(gh.calls.filter((c) => c.opts.method === 'PUT').length, 0);
});

test('401 → auth', async () => {
  const sync = createSync({ token: 'x', fetch: fakeGitHub({ status: 401 }).fetch });
  await assert.rejects(sync.pull(), (e) => e.kind === 'auth');
});

test('fetch wirft → offline', async () => {
  const sync = createSync({ token: 'x', fetch: async () => { throw new TypeError('Failed to fetch'); } });
  await assert.rejects(sync.push([tick('1')]), (e) => e.kind === 'offline');
});

test('Umlaute überstehen base64', () => {
  const data = { version: 1, ticks: [{ id: 'ü', note: 'Kästchen' }] };
  assert.deepEqual(decodeContent(encodeContent(data)), data);
  assert.deepEqual(decodeContent(encodeContent(data).replace(/(.{10})/g, '$1\n')), data);
});

test('readLinkToken', () => {
  assert.equal(readLinkToken('#sync=abc_123'), 'abc_123');
  assert.equal(readLinkToken('#plan'), null);
  assert.equal(readLinkToken(''), null);
});
