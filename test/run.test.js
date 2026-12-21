import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANS } from '../site/plans.js';
import { stepTarget, maxLevel, warmupSeconds, warmupMoves, warmFig, buildSteps, roundsDone, nextWork } from '../site/run.js';

test('Aufwärmen wird in Übungen zerlegt', () => {
  assert.deepEqual(warmupMoves(PLANS.cedrik.warmup), [
    { n: '10', name: 'Scapula-Pull-ups' }, { n: '10', name: 'Scapula-Push-ups' }, { n: '10', name: 'Ausfallschritte' }, { n: '20 s', name: 'locker an der Stange hängen' }]);
  assert.deepEqual(warmupMoves(PLANS.laura.warmup).map((m) => m.n), ['10', '10', '5', '20 s']);
  assert.equal(warmupMoves(PLANS.cedrik.warmup)[3].name, 'locker an der Stange hängen');
  assert.equal(warmupSeconds(PLANS.cedrik.warmup), 120);
  assert.equal(warmupSeconds('1 Minute: x'), 60);
  assert.equal(warmupMoves(PLANS.laura.warmup)[0].name, 'Armkreisen');
});

test('Ablauf: Aufwärmen, 3 Runden, Pause nur zwischen den Runden', () => {
  const s = buildSteps(PLANS.cedrik, 'A');
  assert.equal(s.length, 1 + 3 * 4 + 2);
  assert.equal(s[0].kind, 'warm');
  assert.deepEqual(s[5], { kind: 'pause', round: 1 });
  assert.equal(s.at(-1).kind, 'ex');
  assert.equal(buildSteps(PLANS.laura, 'B').length, 1 + 3 * 4 + 2);
});

test('Geschaffte Runden und nächste Übung', () => {
  const s = buildSteps(PLANS.laura, 'A'); // warm, ex×4, pause, ex×4, pause, ex×4
  assert.equal(roundsDone(s, 4), 0);
  assert.equal(roundsDone(s, 5), 1);
  assert.equal(roundsDone(s, s.length), 3);
  assert.deepEqual(nextWork(s, 4), { kind: 'ex', round: 2, i: 0 });
  assert.equal(nextWork(s, s.length - 1), null);
});

test('jede Aufwärmübung bekommt ein Bild', async () => {
  const { FIGURES } = await import('../site/figures.js');
  const figs = (p) => warmupMoves(PLANS[p].warmup).map((m) => warmFig(m.name));
  assert.deepEqual(figs('cedrik'), ['scappull', 'scappush', 'lunge', 'scappull']);
  assert.deepEqual(figs('laura'), ['armcircle', 'pullapart', 'scappull', 'scappull']);
  for (const p of ['cedrik', 'laura']) for (const f of figs(p)) assert.ok(FIGURES[f], f);
  assert.equal(warmFig('Hampelmann'), null);
});

test('Stufenleiter: jede Übung hat 5 Stufen, Zielangabe je Stufe', () => {
  for (const p of Object.values(PLANS)) for (const u of Object.values(p.units)) for (const e of u.exercises) {
    assert.equal(maxLevel(e), 3, e.name);
    for (let l = -1; l <= 3; l++) assert.match(stepTarget(e, l), /\d/, `${e.name} Stufe ${l + 2} nennt keine Wiederholungen`);
    assert.doesNotMatch([e.harder, ...e.more].join(' '), /später|schwerere Kettlebell/, e.name);
  }
  const e = PLANS.cedrik.units.A.exercises[0];
  assert.equal(stepTarget(e, 0), '5–6');
  assert.equal(stepTarget(e, 3), '5–6 mit Rucksack (5 kg)');
  assert.equal(stepTarget(e, 9), stepTarget(e, 3));
});
