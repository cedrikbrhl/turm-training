import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANS } from '../site/test/plans.js';
import { warmupMoves, warmFig, buildSteps, roundsDone, nextWork } from '../site/test/run.js';

test('Aufwärmen wird in Übungen zerlegt', () => {
  assert.deepEqual(warmupMoves(PLANS.cedrik.warmup), [
    { n: '10', name: 'Scapula-Pull-ups' }, { n: '10', name: 'Scapula-Push-ups' }, { n: '10', name: 'Ausfallschritte' }]);
  assert.deepEqual(warmupMoves(PLANS.laura.warmup).map((m) => m.n), ['10', '10', '5']);
  assert.equal(warmupMoves(PLANS.laura.warmup)[0].name, 'Armkreisen');
});

test('Ablauf: Aufwärmen, 3 Runden, Pause nur zwischen den Runden', () => {
  const s = buildSteps(PLANS.cedrik, 'A');
  assert.equal(s.length, 1 + 3 * 4 + 2);
  assert.equal(s[0].kind, 'warm');
  assert.deepEqual(s[5], { kind: 'pause', round: 1 });
  assert.equal(s.at(-1).kind, 'ex');
  assert.equal(buildSteps(PLANS.laura, 'B').length, 1 + 3 * 3 + 2);
});

test('Geschaffte Runden und nächste Übung', () => {
  const s = buildSteps(PLANS.laura, 'A'); // warm, ex×3, pause, ex×3, pause, ex×3
  assert.equal(roundsDone(s, 3), 0);
  assert.equal(roundsDone(s, 4), 1);
  assert.equal(roundsDone(s, s.length), 3);
  assert.deepEqual(nextWork(s, 3), { kind: 'ex', round: 2, i: 0 });
  assert.equal(nextWork(s, s.length - 1), null);
});

test('jede Aufwärmübung bekommt ein Bild', async () => {
  const { FIGURES } = await import('../site/test/figures.js');
  const figs = (p) => warmupMoves(PLANS[p].warmup).map((m) => warmFig(m.name));
  assert.deepEqual(figs('cedrik'), ['scappull', 'scappush', 'lunge']);
  assert.deepEqual(figs('laura'), ['armcircle', 'pullapart', 'scappull']);
  for (const p of ['cedrik', 'laura']) for (const f of figs(p)) assert.ok(FIGURES[f], f);
  assert.equal(warmFig('Hampelmann'), null);
});
