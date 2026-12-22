import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANS } from '../site/plans.js';
import { FIGURES, LEN, skeleton, phase, frame, figureSvg, figureTempo } from '../site/figures.js';

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('jede Übung im Plan hat eine Figur; nur der Hollow Hold läuft im Haltetakt', () => {
  for (const p of Object.values(PLANS)) for (const u of Object.values(p.units)) for (const e of u.exercises) assert.ok(FIGURES[e.fig], e.name);
  assert.deepEqual(Object.keys(FIGURES).filter((k) => figureTempo(k) === 'hold'), ['hollow']);
});

test('Knochen bleiben gleich lang, nichts springt, kein kaputter Wert', () => {
  for (const key of Object.keys(FIGURES)) {
    const per = figureTempo(key) === 'hold' ? 3.2 : 2.6;
    let prev;
    for (let i = 0; i <= 156; i++) { // ein Durchgang mit 60 Bildern pro Sekunde
      const [t, q] = phase(key, (i / 156) * per);
      const J = skeleton(key, t, q);
      assert.doesNotMatch(frame(key, t, q), /NaN|undefined|Infinity/, key);
      const pts = [J.head, J.neck, J.waist, J.hip];
      for (const g of [J.near, J.far]) {
        pts.push(g.s, g.e, g.w, g.h, g.k, g.f, g.toe);
        for (const [a, b, l] of [[g.s, g.e, LEN.upper], [g.e, g.w, LEN.fore], [g.h, g.k, LEN.thigh], [g.k, g.f, LEN.shin]]) assert.ok(Math.abs(dist(a, b) - l) < 0.01, `${key}: Länge`);
      }
      if (prev) pts.forEach((p, j) => assert.ok(dist(p, prev[j]) < 2, `${key}: Sprung bei Bild ${i}`));
      prev = pts;
    }
    for (const still of [false, true]) assert.doesNotMatch(figureSvg(key, { still }), /NaN|undefined|Infinity/, key);
  }
});
