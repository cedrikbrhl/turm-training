// Turm-Training: kleine Figuren, die jede Übung als Bewegung zeigen (Start ↔ Ende).
// Eigene Zeichnung, keine fremden Bilder. Koordinaten in einem 100×100-Feld, Boden bei y=92.

const G = 92; // Boden
const ground = `<line class="fx-ground" x1="8" y1="${G + 2}" x2="92" y2="${G + 2}"/>`;
const bar = (y = 12) => `<line class="fx-prop" x1="18" y1="${y}" x2="82" y2="${y}"/>`;
const barSide = `<circle class="fx-propfill" cx="50" cy="12" r="3"/><line class="fx-prop thin" x1="50" y1="12" x2="50" y2="4"/>`;
const dipBars = `<line class="fx-prop" x1="38" y1="51" x2="62" y2="51"/><line class="fx-prop thin" x1="60" y1="51" x2="60" y2="${G + 2}"/>`;
const bench = (x1, x2, y) => `<rect class="fx-propfill" x="${x1}" y="${y}" width="${x2 - x1}" height="5" rx="2"/><line class="fx-prop thin" x1="${x1 + 3}" y1="${y + 5}" x2="${x1 + 3}" y2="${G + 2}"/><line class="fx-prop thin" x1="${x2 - 3}" y1="${y + 5}" x2="${x2 - 3}" y2="${G + 2}"/>`;
const tower = `<line class="fx-prop" x1="66" y1="14" x2="66" y2="${G + 2}"/><rect class="fx-propfill" x="44" y="44" width="22" height="5" rx="2"/><rect class="fx-propfill" x="63" y="26" width="5" height="34" rx="2"/>`;

// Glieder: vorne kräftig, hinten heller. Namen: h Kopf, n Hals, s Schulter, e Ellbogen, w Hand, p Hüfte, k Knie, f Fuß; 1/2 = Seiten.
const FRONT = { back: [], front: [['w1', 'e1', 's1', 's2', 'e2', 'w2'], ['n', 'p'], ['f1', 'k1', 'p', 'k2', 'f2']] };
const SIDE = { back: [['s', 'e2', 'w2'], ['p', 'k2', 'f2']], front: [['n', 'p'], ['p', 'k', 'f'], ['s', 'e', 'w']] };

const pullFront = (narrow) => {
  const hx = narrow ? 8 : 13; // halbe Griffbreite
  return {
    rig: FRONT, props: '', over: bar(), weights: [],
    a: { h: [50, 39], n: [50, 46], s1: [43, 47], s2: [57, 47], e1: [50 - hx - 1, 30], e2: [50 + hx + 1, 30], w1: [50 - hx, 13], w2: [50 + hx, 13], p: [50, 68], k1: [47, 80], k2: [53, 80], f1: [46, 91], f2: [54, 91] },
    b: { h: [50, 6], n: [50, 15], s1: [42, 21], s2: [58, 21], e1: narrow ? [37, 30] : [27, 26], e2: narrow ? [63, 30] : [73, 26], p: [50, 44], k1: [47, 57], k2: [53, 57], f1: [46, 68], f2: [54, 68] },
  };
};

const dips = (band) => ({
  rig: SIDE, props: dipBars, weights: [], band: band ? ['w', 'k'] : null,
  a: { h: [56, 18], n: [54, 25], s: [53, 27], e: [51, 39], w: [50, 50], e2: [53, 39], w2: [52, 50], p: [47, 50], k: [45, 64], f: [36, 68], k2: [47, 64], f2: [38, 69] },
  b: { h: [61, 33], n: [58, 39], s: [56, 41], e: [44, 40], e2: [46, 41], p: [50, 63], k: [47, 77], f: [38, 81], k2: [49, 77], f2: [40, 82] },
});

export const FIGURES = {
  pullup: pullFront(false),
  chinup: pullFront(true),
  dips: dips(false),
  dipsband: dips(true),
  splitsquat: {
    rig: { back: [['p', 'k2', 'f2']], front: [['n', 'p'], ['p', 'k', 'f'], ['s', 'e', 'w']] }, props: bench(64, 84, 72) + ground, weights: ['w'],
    a: { h: [47, 32], n: [47, 39], s: [47, 41], e: [52, 50], w: [51, 44], p: [47, 62], k: [41, 77], f: [38, G], k2: [57, 76], f2: [69, 72] },
    b: { h: [51, 47], n: [51, 54], s: [51, 56], e: [56, 65], w: [55, 59], p: [52, 77], k: [37, 77], k2: [58, 90] },
  },
  legraise: {
    rig: SIDE, props: barSide, weights: [],
    a: { h: [55, 31], n: [52, 36], s: [50, 37], e: [50, 25], w: [50, 13], e2: [51, 25], w2: [51, 13], p: [50, 61], k: [50, 76], f: [50, 91], k2: [51, 76], f2: [51, 91] },
    b: { p: [50, 60], k: [64, 49], f: [65, 66], k2: [65, 50], f2: [66, 67] },
  },
  pike: {
    rig: SIDE, props: ground, weights: [],
    a: { h: [36, 64], n: [39, 68], s: [40, 69], e: [37, 80], w: [34, G], e2: [38, 80], w2: [35, G], p: [57, 51], k: [66, 71], f: [75, G], k2: [67, 71], f2: [76, G] },
    b: { h: [31, 84], n: [36, 79], s: [38, 79], e: [45, 86], e2: [46, 86], p: [57, 55], k: [66, 73], k2: [67, 73] },
  },
  rdl: {
    rig: SIDE, props: ground, weights: ['w'],
    a: { h: [48, 30], n: [48, 37], s: [48, 39], e: [47, 50], w: [46, 61], e2: [49, 50], w2: [50, 60], p: [48, 61], k: [48, 76], f: [48, G], k2: [50, 76], f2: [51, G] },
    b: { h: [21, 52], n: [27, 55], s: [29, 56], e: [29, 67], w: [29, 78], e2: [31, 67], w2: [31, 77], p: [50, 60], k: [47, 76], k2: [66, 58], f2: [82, 55] },
  },
  hollow: {
    rig: { back: [['p', 'k2', 'f2'], ['s', 'e2', 'w2']], front: [['n', 'p'], ['p', 'k', 'f'], ['s', 'e', 'w']] }, props: ground, weights: [], tempo: 'hold',
    a: { h: [22, 76], n: [28, 80], s: [30, 81], e: [41, 76], w: [52, 72], e2: [42, 77], w2: [53, 73], p: [50, 89], k: [64, 84], f: [79, 78], k2: [65, 85], f2: [80, 79] },
    b: { h: [21, 73], n: [27, 78], s: [29, 79], e: [40, 73], w: [51, 68], e2: [41, 74], w2: [52, 69], k: [64, 82], f: [79, 74], k2: [65, 83], f2: [80, 75] },
  },
  inclinepush: {
    rig: SIDE, props: bench(18, 36, 70) + ground, weights: [],
    a: { h: [27, 48], n: [32, 52], s: [33, 54], e: [31, 62], w: [29, 70], e2: [33, 62], w2: [31, 70], p: [59, 73], k: [71, 82], f: [84, G], k2: [72, 83], f2: [85, G] },
    b: { h: [27, 61], n: [33, 64], s: [35, 66], e: [44, 61], e2: [45, 62], p: [60, 79], k: [72, 85] },
  },
  kneeraise: {
    rig: SIDE, props: tower, weights: [],
    a: { h: [59, 18], n: [60, 24], s: [60, 26], e: [60, 42], w: [47, 42], e2: [61, 42], w2: [48, 42], p: [60, 60], k: [60, 75], f: [59, 90], k2: [61, 75], f2: [60, 90] },
    b: { p: [60, 58], k: [46, 54], f: [45, 70], k2: [47, 55], f2: [46, 71] },
  },
  row: {
    rig: { back: [['s', 'e2', 'w2'], ['p', 'k2', 'f2']], front: [['n', 'p'], ['p', 'k', 'f'], ['s', 'e', 'w']] }, props: bench(14, 40, 66) + ground, weights: ['w'],
    a: { h: [26, 46], n: [31, 49], s: [33, 50], e: [36, 62], w: [37, 74], e2: [32, 58], w2: [30, 66], p: [61, 54], k: [64, 72], f: [66, G], k2: [58, 73], f2: [56, G] },
    b: { e: [45, 41], w: [46, 55] },
  },
  shouldertap: {
    rig: { back: [['p', 'k2', 'f2'], ['s', 'e2', 'w2']], front: [['n', 'p'], ['p', 'k', 'f'], ['s', 'e', 'w']] }, props: ground, weights: [],
    a: { h: [28, 66], n: [33, 70], s: [34, 72], e: [34, 82], w: [34, G], e2: [36, 82], w2: [36, G], p: [58, 80], k: [70, 86], f: [83, G], k2: [71, 86], f2: [84, G] },
    b: { e: [42, 80], w: [37, 71] },
  },

  // Aufwärmen
  scappull: {
    rig: FRONT, props: '', over: bar(), weights: [],
    a: { h: [50, 39], n: [50, 46], s1: [43, 47], s2: [57, 47], e1: [40, 30], e2: [60, 30], w1: [37, 13], w2: [63, 13], p: [50, 68], k1: [47, 80], k2: [53, 80], f1: [46, 91], f2: [54, 91] },
    b: { h: [50, 35], n: [50, 42], s1: [43, 43], s2: [57, 43], e1: [39, 28], e2: [61, 28], p: [50, 64], k1: [47, 76], k2: [53, 76], f1: [46, 87], f2: [54, 87] },
  },
  scappush: {
    rig: { back: [['p', 'k2', 'f2'], ['s', 'e2', 'w2']], front: [['n', 'p'], ['p', 'k', 'f'], ['s', 'e', 'w']] }, props: ground, weights: [],
    a: { h: [28, 64], n: [33, 68], s: [34, 70], e: [34, 81], w: [34, G], e2: [36, 81], w2: [36, G], p: [58, 79], k: [70, 86], f: [83, G], k2: [71, 86], f2: [84, G] },
    b: { h: [28, 68], n: [33, 72], s: [34, 74], e: [34, 83], e2: [36, 83], p: [58, 80] },
  },
  goblet: {
    rig: SIDE, props: ground, weights: ['w'],
    a: { h: [50, 30], n: [50, 37], s: [50, 39], e: [55, 50], w: [56, 44], e2: [53, 51], w2: [54, 44], p: [50, 62], k: [51, 77], f: [51, G], k2: [49, 77], f2: [50, G] },
    b: { h: [54, 49], n: [52, 56], s: [52, 58], e: [58, 68], w: [58, 62], e2: [56, 68], w2: [56, 62], p: [45, 80], k: [60, 79], k2: [58, 80] },
  },
  lunge: {
    rig: { back: [['p', 'k2', 'f2'], ['s', 'e2', 'w2']], front: [['n', 'p'], ['p', 'k', 'f'], ['s', 'e', 'w']] }, props: ground, weights: [],
    a: { h: [50, 30], n: [50, 37], s: [50, 39], e: [49, 51], w: [49, 62], e2: [51, 51], w2: [51, 62], p: [50, 62], k: [51, 77], f: [51, G], k2: [50, 77], f2: [50, G] },
    b: { h: [48, 42], n: [48, 49], s: [48, 51], e: [47, 63], w: [47, 74], e2: [49, 63], w2: [49, 74], p: [48, 74], k: [63, 75], f: [64, G], k2: [42, 89], f2: [28, 91] },
  },
  armcircle: {
    rig: FRONT, props: ground, weights: [],
    a: { h: [50, 24], n: [50, 31], s1: [43, 32], s2: [57, 32], e1: [33, 35], w1: [23, 38], e2: [67, 35], w2: [77, 38], p: [50, 58], k1: [47, 75], k2: [53, 75], f1: [46, G], f2: [54, G] },
    b: { e1: [35, 24], w1: [28, 16], e2: [65, 24], w2: [72, 16] },
  },
  pullapart: {
    rig: FRONT, props: ground, weights: [], band: ['w1', 'w2'],
    a: { h: [50, 24], n: [50, 31], s1: [43, 32], s2: [57, 32], e1: [43, 37], w1: [46, 35], e2: [57, 37], w2: [54, 35], p: [50, 58], k1: [47, 75], k2: [53, 75], f1: [46, G], f2: [54, G] },
    b: { e1: [33, 33], w1: [23, 33], e2: [67, 33], w2: [77, 33] },
  },
};

const pt = (pose, base, name) => pose[name] || base[name];
const path = (lines, pose, base) => lines.map((l) => 'M' + l.map((n) => pt(pose, base, n).join(' ')).join(' L')).join(' ');

/** Takt der Figur: 'hold' (3,2 s, halb-halb) oder normal (2,6 s, schnell hoch). */
export const figureTempo = (key) => (FIGURES[key]?.tempo === 'hold' ? 'hold' : 'rep');

/** SVG für eine Übung. still = keine Bewegung (Start blass, Ende kräftig). */
export function figureSvg(key, { still = false, label = '' } = {}) {
  const f = FIGURES[key];
  if (!f) return '';
  const A = f.a, B = { ...f.a, ...f.b };
  const dur = f.tempo === 'hold' ? '3.2s' : '2.6s';
  const kt = f.tempo === 'hold' ? '0;0.5;1' : '0;0.35;1'; // schnell hoch, langsam zurück
  const spline = '0.45 0 0.55 1;0.45 0 0.55 1';
  const anim = (attr, a, b) => (still ? '' : `<animate attributeName="${attr}" values="${a};${b};${a}" keyTimes="${kt}" dur="${dur}" repeatCount="indefinite" calcMode="spline" keySplines="${spline}"/>`);
  const layer = (lines, cls) => (lines.length ? `<path class="${cls}" d="${still ? path(lines, B, A) : path(lines, A, A)}">${anim('d', path(lines, A, A), path(lines, B, A))}</path>` : '');
  const ghost = still ? `<g class="fx-ghost"><path d="${path([...f.rig.back, ...f.rig.front], A, A)}"/><circle cx="${A.h[0]}" cy="${A.h[1]}" r="6"/></g>` : '';
  const band = f.band ? layer([f.band], 'fx-band') : '';
  const head = `<circle class="fx-head" cx="${(still ? B : A).h[0]}" cy="${(still ? B : A).h[1]}" r="6">${anim('cx', A.h[0], B.h[0])}${anim('cy', A.h[1], B.h[1])}</circle>`;
  const weights = f.weights.map((n) => { const a = A[n], b = B[n]; const s = still ? b : a; return `<rect class="fx-weight" x="${s[0] - 5}" y="${s[1] - 3}" width="10" height="6" rx="2">${anim('x', a[0] - 5, b[0] - 5)}${anim('y', a[1] - 3, b[1] - 3)}</rect>`; }).join('');
  return `<svg class="fx" viewBox="0 0 100 100" role="img" aria-label="${label}">${f.props}${ghost}${layer(f.rig.back, 'fx-limb back')}${band}${layer(f.rig.front, 'fx-limb')}${head}${weights}${f.over || ''}</svg>`;
}
