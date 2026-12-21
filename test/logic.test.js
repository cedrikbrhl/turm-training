import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeTicks, liveTicks, nextUnit, byMonth, localDate, newTick } from '../site/logic.js';

const t = (id, person, unit, date, extra = {}) => ({ id, person, unit, mini: false, date, at: `${date}T10:00:00.000Z`, ...extra });

test('mergeTicks vereinigt nach id', () => {
  const a = [t('1', 'cedrik', 'A', '2026-12-01'), t('2', 'cedrik', 'B', '2026-12-03')];
  const b = [t('2', 'cedrik', 'B', '2026-12-03'), t('3', 'laura', 'A', '2026-12-02')];
  const m = mergeTicks(a, b);
  assert.equal(m.length, 3);
  assert.deepEqual(m.map((x) => x.id), ['1', '3', '2']);
});

test('mergeTicks: gelöscht gewinnt in beide Richtungen', () => {
  const live = t('1', 'cedrik', 'A', '2026-12-01');
  const dead = { ...live, deleted: true };
  assert.equal(mergeTicks([live], [dead])[0].deleted, true);
  assert.equal(mergeTicks([dead], [live])[0].deleted, true);
});

test('nextUnit', () => {
  assert.equal(nextUnit([], 'cedrik'), 'A');
  const ticks = [t('1', 'cedrik', 'A', '2026-12-01'), t('2', 'laura', 'A', '2026-12-02')];
  assert.equal(nextUnit(ticks, 'cedrik'), 'B');
  const withDeleted = [...ticks, t('3', 'cedrik', 'B', '2026-12-04', { deleted: true })];
  assert.equal(nextUnit(withDeleted, 'cedrik'), 'B');
  assert.equal(nextUnit([...ticks, t('4', 'cedrik', 'B', '2026-12-05')], 'cedrik'), 'A');
});

test('liveTicks filtert Person und Gelöschte', () => {
  const ticks = [t('1', 'cedrik', 'A', '2026-12-01'), t('2', 'laura', 'A', '2026-12-02'), t('3', 'cedrik', 'B', '2026-12-03', { deleted: true })];
  assert.deepEqual(liveTicks(ticks, 'cedrik').map((x) => x.id), ['1']);
});

test('byMonth: neuester Monat zuerst, aktueller Monat immer dabei', () => {
  const ticks = [t('1', 'cedrik', 'A', '2026-11-20'), t('2', 'cedrik', 'B', '2026-12-03')];
  const g = byMonth(ticks, 'cedrik', new Date(2026, 11, 21));
  assert.deepEqual(g.map((x) => x.month), ['2026-12', '2026-11']);
  assert.equal(g[0].ticks.length, 1);
  const empty = byMonth([], 'laura', new Date(2026, 11, 21));
  assert.deepEqual(empty, [{ month: '2026-12', ticks: [] }]);
});

test('localDate nutzt lokales Datum', () => {
  assert.equal(localDate(new Date(2026, 11, 31, 23, 30)), '2026-12-31');
  assert.equal(localDate(new Date(2027, 0, 1, 0, 5)), '2027-01-01');
});

test('newTick', () => {
  const x = newTick('laura', 'B', true, new Date(2026, 11, 21, 18, 0));
  assert.equal(x.person, 'laura');
  assert.equal(x.unit, 'B');
  assert.equal(x.mini, true);
  assert.equal(x.date, '2026-12-21');
  assert.ok(x.id.length >= 8);
});
