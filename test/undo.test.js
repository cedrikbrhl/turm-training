// 24.12.2026: Strich entfernen mit „Rückgängig“ statt Rückfrage; Fenster zum Herunterziehen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { liveTicks, mergeTicks, newTick, restored } from '../site/logic.js';
import { gehtZu, tempo } from '../site/blatt.js';

test('a removed tick comes back after undo, even when the removal was already synced', () => {
  const tick = { ...newTick('laura', 'B', true, new Date(2026, 11, 22, 9)), feel: 2 };
  const github = mergeTicks([tick], [{ ...tick, deleted: true }]);
  const back = liveTicks(mergeTicks(github, [restored(tick)]), 'laura');
  assert.equal(back.length, 1);
  assert.notEqual(back[0].id, tick.id);
  assert.deepEqual([back[0].date, back[0].unit, back[0].mini, back[0].feel, back[0].at], [tick.date, 'B', true, 2, tick.at]);
});
test('a sheet closes after a long pull or a flick, not after a short pull', () => {
  assert.equal(gehtZu(120, 0), true); assert.equal(gehtZu(40, tempo([[0, 0], [20, 30], [40, 60]], 45)), true);
  assert.equal(gehtZu(70, 0), false); assert.equal(gehtZu(200, -0.6), false);
});
test('every module the app loads is available offline', () => {
  const read = (f) => readFileSync(new URL(`../site/${f}`, import.meta.url), 'utf8');
  for (const [, m] of read('app.js').matchAll(/from '\.\/([\w.]+)\?/g)) assert.ok(read('sw.js').includes(`'${m}'`), m);
});
