import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeTicks, mergeLevels, levelOf, weekKey, weekCount, streak, bestStreak, jokerUsed, feelHint, badges, monthCount } from '../site/logic.js';

let n = 0;
const t = (person, date, extra = {}) => ({ id: `t${++n}`, person, unit: 'A', mini: false, date, at: `${date}T10:00:00.000Z`, ...extra });
const lv = (person, key, level, at) => ({ id: `${person}:${key}`, person, key, level, at });

test('mergeLevels: neuester Eintrag gewinnt', () => {
  const a = [lv('cedrik', 'A1', 1, '2026-12-20T10:00:00Z')];
  const b = [lv('cedrik', 'A1', -1, '2026-12-21T10:00:00Z'), lv('laura', 'B2', 1, '2026-12-01T10:00:00Z')];
  const m = mergeLevels(a, b);
  assert.equal(m.length, 2);
  assert.equal(levelOf(m, 'cedrik', 'A1'), -1);
  assert.equal(levelOf(m, 'laura', 'B2'), 1);
  assert.equal(levelOf(m, 'laura', 'A1'), 0);
  assert.deepEqual(mergeLevels(b, a), m);
});

test('weekKey: ISO-Woche, Montag beginnt', () => {
  assert.equal(weekKey('2026-12-21'), '2026-W52'); // Montag
  assert.equal(weekKey('2026-12-27'), '2026-W52'); // Sonntag
  assert.equal(weekKey('2026-12-28'), '2026-W53');
  assert.equal(weekKey('2027-01-04'), '2027-W01');
});

test('weekCount zählt kurze mit, gelöschte nicht', () => {
  const ticks = [t('laura', '2026-12-21'), t('laura', '2026-12-22', { mini: true }), t('laura', '2026-12-23', { deleted: true }), t('laura', '2026-12-14')];
  assert.equal(weekCount(ticks, 'laura', new Date(2026, 11, 23)), 2);
});

test('streak: laufende Woche bricht nichts ab', () => {
  const now = new Date(2026, 11, 22); // Di, KW 52
  const ticks = [
    ...['2026-12-01', '2026-12-02', '2026-12-04'].map((d) => t('cedrik', d)), // KW 49: 3
    ...['2026-12-08', '2026-12-09', '2026-12-11'].map((d) => t('cedrik', d)), // KW 50: 3
    ...['2026-12-14', '2026-12-16', '2026-12-18'].map((d) => t('cedrik', d)), // KW 51: 3
    t('cedrik', '2026-12-21'), // KW 52: erst 1
  ];
  assert.equal(streak(ticks, 'cedrik', 3, now), 3);
  ticks.push(t('cedrik', '2026-12-22'), t('cedrik', '2026-12-22'));
  assert.equal(streak(ticks, 'cedrik', 3, now), 4);
});

test('streak: Joker hält eine fehlende Woche pro Monat, zählt aber nicht mit', () => {
  const now = new Date(2026, 11, 22);
  const ticks = [t('laura', '2026-12-01'), t('laura', '2026-12-03'), t('laura', '2026-12-15'), t('laura', '2026-12-17')]; // KW 50 fehlt
  assert.equal(streak(ticks, 'laura', 2, now), 2);
  assert.equal(bestStreak(ticks, 'laura', 2, now), 2);
  assert.equal(jokerUsed(ticks, 'laura', 2, now), true);
  assert.equal(streak([], 'laura', 2, now), 0);
});

test('streak: zwei fehlende Wochen im selben Monat fangen neu an', () => {
  const now = new Date(2026, 11, 22);
  const ticks = [t('laura', '2026-12-01'), t('laura', '2026-12-03'), t('laura', '2026-12-21'), t('laura', '2026-12-22')]; // KW 50 und 51 fehlen
  assert.equal(streak(ticks, 'laura', 2, now), 1);
  assert.equal(bestStreak(ticks, 'laura', 2, now), 1);
  assert.equal(jokerUsed(ticks, 'laura', 2, now), false);
});

test('feelHint: zweimal zu leicht schlägt schwerer vor', () => {
  const a = t('cedrik', '2026-12-01', { feel: 1 }), b = t('cedrik', '2026-12-03', { feel: 1 });
  assert.equal(feelHint([a, b], 'cedrik', 'A'), 'up');
  assert.equal(feelHint([a, b], 'cedrik', 'A', b.at), null); // nach dem Annehmen erst wieder zwei neue
  assert.equal(feelHint([a, t('cedrik', '2026-12-03', { feel: 0 })], 'cedrik', 'A'), null);
  assert.equal(feelHint([t('cedrik', '2026-12-01', { feel: -1 }), t('cedrik', '2026-12-05', { feel: -1 })], 'cedrik', 'A'), 'down');
  assert.equal(feelHint([a, t('cedrik', '2026-12-03', { feel: 1, mini: true })], 'cedrik', 'A'), null);
});

test('mergeTicks: nachgetragene Einschätzung setzt sich durch, Löschen bleibt', () => {
  const x = t('laura', '2026-12-10');
  assert.equal(mergeTicks([x], [{ ...x, feel: 1 }])[0].feel, 1);
  assert.equal(mergeTicks([{ ...x, feel: 1 }], [x])[0].feel, 1);
  assert.equal(mergeTicks([{ ...x, deleted: true }], [{ ...x, feel: 1 }])[0].deleted, true);
});

test('monthCount: nur aktueller Monat', () => {
  const ticks = [t('cedrik', '2026-12-01'), t('cedrik', '2026-11-30'), t('laura', '2026-12-02')];
  assert.equal(monthCount(ticks, 'cedrik', new Date(2026, 11, 21)), 1);
});

test('badges: Grundzustand und erste Abzeichen', () => {
  const now = new Date(2026, 11, 22);
  const opts = { goal: 12, perWeek: 3, other: 'laura', otherPerWeek: 2 };
  const none = badges([], [], 'cedrik', opts, now);
  assert.ok(none.length >= 10);
  assert.ok(none.every((b) => !b.got && b.title && b.hint && b.id && b.glyph));

  const ticks = [
    t('cedrik', '2026-12-21'), t('cedrik', '2026-12-22', { unit: 'B' }),
    t('cedrik', '2026-12-22', { mini: true }), t('cedrik', '2026-12-22', { mini: true }), t('cedrik', '2026-12-22', { mini: true }),
    t('laura', '2026-12-21'),
  ];
  const levels = [lv('cedrik', 'A1', 1, '2026-12-21T10:00:00Z')];
  const got = Object.fromEntries(badges(ticks, levels, 'cedrik', opts, now).map((b) => [b.id, b.got]));
  assert.equal(got.first, true);
  assert.equal(got.ab, true);
  assert.equal(got.short3, true);
  assert.equal(got.harder, true);
  assert.equal(got.team, true);
  assert.equal(got.ten, false);
  assert.equal(got.month, false);
  // Laura hat keine schwerere Stufe
  const laura = Object.fromEntries(badges(ticks, levels, 'laura', { goal: 8, perWeek: 2, other: 'cedrik', otherPerWeek: 3 }, now).map((b) => [b.id, b.got]));
  assert.equal(laura.harder, false);
  assert.equal(laura.team, true);
});

test('badges: Monatsziel und 4 Wochen Serie', () => {
  const now = new Date(2026, 11, 28);
  const days = ['2026-11-30', '2026-12-01', '2026-12-07', '2026-12-08', '2026-12-14', '2026-12-15', '2026-12-21', '2026-12-22'];
  const ticks = days.map((d) => t('laura', d));
  const got = Object.fromEntries(badges(ticks, [], 'laura', { goal: 8, perWeek: 2, other: 'cedrik', otherPerWeek: 3 }, now).map((b) => [b.id, b.got]));
  assert.equal(got.streak4, true);
  assert.equal(got.month, false); // Dezember hat 7
  ticks.push(t('laura', '2026-12-28'));
  const got2 = Object.fromEntries(badges(ticks, [], 'laura', { goal: 8, perWeek: 2, other: 'cedrik', otherPerWeek: 3 }, now).map((b) => [b.id, b.got]));
  assert.equal(got2.month, true);
});
