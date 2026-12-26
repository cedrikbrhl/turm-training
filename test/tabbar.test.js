// 26.12.2026: Leiste nur mit Symbolen in gleich breiten Feldern (Cedrik: „Icons reichen in der Leiste vermutlich oder?“).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../site/${f}`, import.meta.url), 'utf8');

test('tab bar shows icons only, the names stay readable for VoiceOver', () => {
  const css = read('app.css');
  assert.match(css, /\.tabbar \{[^}]*grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.tabbar span \{[^}]*clip-path: inset\(50%\)/);
  for (let n = 1; n <= 4; n++) assert.ok(css.includes(`.tabbar button:nth-of-type(${n}) { grid-column: ${n}; }`)); // sonst weichen sie der Fläche aus
  assert.match(read('app.js'), /<span>\$\{label\}<\/span>/);
});

test('all modules and the offline cache carry the same version', () => {
  const v = read('sw.js').match(/turm-training-v(2-\d+)/)[1];
  for (const f of ['app.js', 'index.html', 'sw.js']) for (const [, n] of read(f).matchAll(/\?v=(2-\d+)/g)) assert.equal(n, v, f);
});
