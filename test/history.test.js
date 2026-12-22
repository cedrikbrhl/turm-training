import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeLevels, badges, newTick, nextUnit, byMonth, localDate, weekKey } from '../site/logic.js';
import { createSync, encodeContent, decodeContent } from '../site/sync.js';

const lv = (level, at, extra = {}) => ({ id: 'cedrik:A1', person: 'cedrik', key: 'A1', level, at, ...extra });
const harder = (levels) => badges([], levels, 'cedrik', { goal: 12, perWeek: 3, other: 'laura' }).find((b) => b.id === 'harder').got;

test('Abzeichen „Eine Stufe höher“ bleibt nach dem Zurückstellen', () => {
  const up = mergeLevels([lv(0, '2026-12-01T10:00:00Z')], [lv(1, '2026-12-02T10:00:00Z')]);
  assert.equal(harder(up), true);
  const down = mergeLevels(up, [lv(0, '2026-12-03T10:00:00Z')]);
  assert.equal(down[0].level, 0);
  assert.equal(harder(down), true);
  assert.equal(harder(mergeLevels(down, [lv(-1, '2026-12-04T10:00:00Z')])), true);
});

test('höchste Stufe: Reihenfolge egal, mehrfaches Zusammenführen ändert nichts, ohne Steigerung kein Abzeichen', () => {
  const a = [lv(2, '2026-12-02T10:00:00Z')], b = [lv(0, '2026-12-03T10:00:00Z')];
  const m = mergeLevels(a, b);
  assert.deepEqual(mergeLevels(b, a), m);
  assert.deepEqual(mergeLevels(m, m), m);
  assert.deepEqual(mergeLevels(m, []), m);
  assert.equal(harder(mergeLevels([lv(-1, '2026-12-02T10:00:00Z')], [lv(0, '2026-12-03T10:00:00Z')])), false);
});

test('Abgleich schickt die gemerkte höchste Stufe nach', async () => {
  const at = '2026-12-03T10:00:00Z';
  let put = null;
  const fetch = async (url, opts = {}) => {
    if (opts.method === 'PUT') { put = decodeContent(JSON.parse(opts.body).content); return { ok: true, status: 200 }; }
    return { ok: true, status: 200, json: async () => ({ sha: 's', content: encodeContent({ version: 2, ticks: [], levels: [lv(0, at)] }) }) };
  };
  await createSync({ token: 'x', fetch }).push([], [lv(0, at, { peak: 1 })]);
  assert.equal(put?.levels[0].peak, 1);
});

test('Nachtragen: Strich bekommt den gewählten Tag und verdreht A und B nicht', () => {
  const now = new Date(2026, 11, 22, 20, 15);
  const today = newTick('cedrik', 'A', false, now);
  const past = newTick('cedrik', 'B', false, now, '2026-12-20');
  assert.equal(today.date, '2026-12-22');
  assert.equal(past.date, '2026-12-20');
  assert.equal(localDate(new Date(past.at)), '2026-12-20');
  assert.equal(weekKey(past.date), '2026-W51');
  assert.ok(past.at < today.at);
  assert.equal(nextUnit([past, today].sort((x, y) => (x.at < y.at ? -1 : 1)), 'cedrik'), 'B');
});

test('Nachtragen: Zukunft und Unsinn werden zu heute', () => {
  const now = new Date(2026, 11, 22, 20, 15);
  for (const day of ['2026-12-23', '', null, 'x']) assert.equal(newTick('cedrik', 'A', false, now, day).date, '2026-12-22');
});

test('byMonth: laufender Monat zuerst, ältere danach, auch wenn der laufende leer ist', () => {
  const mk = (id, date) => ({ id, person: 'cedrik', unit: 'A', mini: false, date, at: `${date}T10:00:00Z` });
  const m = byMonth([mk('a', '2026-10-05'), mk('b', '2026-12-21')], 'cedrik', new Date(2027, 0, 2));
  assert.deepEqual(m.map((x) => [x.month, x.ticks.length]), [['2027-01', 0], ['2026-12', 1], ['2026-10', 1]]);
});
