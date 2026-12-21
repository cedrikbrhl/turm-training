import test from 'node:test';
import assert from 'node:assert/strict';
import { FIGURES, figureSvg } from '../site/test/figures.js';

// Safari bricht eine Animation ab, wenn ein Wert fehlt; große Sprünge sehen aus wie umklappende Gelenke.
test('jede Figur bewegt sich ohne kaputte Werte und ohne Sprünge', () => {
  for (const key of Object.keys(FIGURES)) {
    for (const still of [false, true]) assert.doesNotMatch(figureSvg(key, { still }), /NaN|undefined|Infinity/, key);
    const svg = figureSvg(key);
    for (const m of svg.matchAll(/attributeName="(\w+)" values="([^"]+)" keyTimes="([^"]+)"/g)) {
      const vals = m[2].split(';').map((v) => (v.match(/-?[\d.]+/g) || []).map(Number));
      assert.equal(vals.length, m[3].split(';').length, `${key} ${m[1]}: Werte und Zeiten`);
      assert.equal(new Set(vals.map((v) => v.length)).size, 1, `${key} ${m[1]}: gleich viele Zahlen`);
      for (let i = 1; i < vals.length; i++) {
        const jump = Math.max(...vals[i].map((v, j) => Math.abs(v - vals[i - 1][j])));
        assert.ok(jump < 12, `${key} ${m[1]}: Sprung ${jump.toFixed(1)} bei Bild ${i}`);
      }
    }
  }
});
