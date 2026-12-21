// Turm-Training: freundliche Figuren, die jede Übung als Bewegung zeigen. Eigene Zeichnung, keine fremden Bilder.
// Gebaut wie eine Gliederpuppe: feste Längen für Rumpf, Arme und Beine, Gelenke über Winkel oder Zielpunkt
// (Hände an der Stange, Füße am Boden). So bleiben die Proportionen in jeder Phase der Bewegung gleich.
// Feld 100×100, Boden bei y=92. Winkel in Grad: 0 rechts, 90 unten, 180 links, -90 oben.

const G = 92;
const L = { T: 21, N: 10, UA: 12.5, FA: 11.5, TH: 16.5, SH: 16, R: 6.4 };

/* ---------- Geräte ---------- */
const ground = `<line class="fx-ground" x1="6" y1="${G + 2}" x2="94" y2="${G + 2}"/>`;
const bar = (y) => `<line class="fx-prop" x1="16" y1="${y}" x2="84" y2="${y}"/>`;
const barSide = (x, y) => `<line class="fx-prop thin" x1="${x}" y1="${y}" x2="${x}" y2="2"/><circle class="fx-propfill dark" cx="${x}" cy="${y}" r="2.6"/>`;
const dipBar = (x, y) => `<line class="fx-prop thin" x1="${x + 2}" y1="${y}" x2="${x + 2}" y2="${G + 2}"/><line class="fx-prop" x1="${x - 9}" y1="${y}" x2="${x + 9}" y2="${y}"/>`;
const bench = (x1, x2, y) => `<rect class="fx-propfill" x="${x1}" y="${y}" width="${x2 - x1}" height="5" rx="2.5"/><line class="fx-prop thin" x1="${x1 + 3}" y1="${y + 5}" x2="${x1 + 3}" y2="${G + 2}"/><line class="fx-prop thin" x1="${x2 - 3}" y1="${y + 5}" x2="${x2 - 3}" y2="${G + 2}"/>`;
const tower = `<line class="fx-prop" x1="70" y1="12" x2="70" y2="${G + 2}"/><rect class="fx-propfill" x="64" y="24" width="6" height="34" rx="3"/><rect class="fx-propfill" x="42" y="43.5" width="26" height="5" rx="2.5"/>`;

/* ---------- Rechnen ---------- */
const rad = (d) => (d * Math.PI) / 180;
const dir = (a, l) => [Math.cos(rad(a)) * l, Math.sin(rad(a)) * l];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const lerp = (a, b, t) => {
  if (typeof a === 'number') return a + (b - a) * t;
  if (Array.isArray(a)) return a.map((v, i) => lerp(v, b[i], t));
  if (a && typeof a === 'object') { const o = {}; for (const k of Object.keys(a)) o[k] = k === 'bend' ? a[k] : lerp(a[k], b[k] ?? a[k], t); return o; }
  return a;
};
// Zwei Glieder: entweder [Winkel oben, Winkel unten] oder { to: Zielpunkt, bend: ±1 } (Gelenk biegt zur einen oder anderen Seite).
function limb(root, spec, l1, l2) {
  if (Array.isArray(spec)) { const m = add(root, dir(spec[0], l1)); return [m, add(m, dir(spec[1], l2))]; }
  if (spec.via) return [spec.via, spec.to]; // verkürzt gesehen (Ellbogen zeigt nach vorn)
  const dx = spec.to[0] - root[0], dy = spec.to[1] - root[1];
  const base = Math.atan2(dy, dx);
  const d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(Math.hypot(dx, dy), (l1 + l2) * 0.999));
  const alpha = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  const a = base + (spec.bend || 1) * alpha;
  return [[root[0] + Math.cos(a) * l1, root[1] + Math.sin(a) * l1], [root[0] + Math.cos(base) * d, root[1] + Math.sin(base) * d]];
}

function joints(f, P) {
  const t = P.t ?? -90;
  const p = P.p, s = add(p, dir(t, L.T)), h = add(s, dir(t + (P.hd || 0), L.N));
  const J = { p, s, h };
  if (f.view === 'front') {
    const sh = P.sh || 0;
    J.s1 = [s[0] - 6.5, s[1] + 2.5 + sh]; J.s2 = [s[0] + 6.5, s[1] + 2.5 + sh];
    J.p1 = [p[0] - 3.6, p[1]]; J.p2 = [p[0] + 3.6, p[1]];
    [J.e1, J.w1] = limb(J.s1, P.a1, L.UA, L.FA); [J.e2, J.w2] = limb(J.s2, P.a2, L.UA, L.FA);
    [J.k1, J.f1] = limb(J.p1, P.l1, L.TH, L.SH); [J.k2, J.f2] = limb(J.p2, P.l2, L.TH, L.SH);
  } else {
    [J.e, J.w] = limb(s, P.a, L.UA, L.FA); [J.e2, J.w2] = limb(s, P.a2 || P.a, L.UA, L.FA);
    [J.k, J.f] = limb(p, P.l, L.TH, L.SH); [J.k2, J.f2] = limb(p, P.l2 || P.l, L.TH, L.SH);
  }
  return J;
}

const f1 = (n) => n.toFixed(1);
const line = (J, names) => 'M' + names.map((n) => `${f1(J[n][0])} ${f1(J[n][1])}`).join(' L');
const PARTS = {
  front: { back: [], torso: ['p', 's'], front: [['p1', 'k1', 'f1'], ['p2', 'k2', 'f2'], ['s1', 'e1', 'w1'], ['s2', 'e2', 'w2']] },
  side: { back: [['s', 'e2', 'w2'], ['p', 'k2', 'f2']], torso: ['p', 's'], front: [['p', 'k', 'f'], ['s', 'e', 'w']] },
};
const shapes = (f, J) => {
  const parts = PARTS[f.view];
  const out = {
    back: parts.back.map((l) => line(J, l)).join(' '),
    torso: line(J, parts.torso),
    front: parts.front.map((l) => line(J, l)).join(' '),
    hx: f1(J.h[0]), hy: f1(J.h[1]),
  };
  if (f.over) out.hands = [J.w1, J.w2];
  if (f.band) out.band = line(J, f.band);
  out.weights = (f.weights || []).map((n) => J[n]);
  return out;
};

/* ---------- Posen ---------- */
// Brett: Füße am Punkt foot, Körper im Winkel ang zum Boden (gerader Körper von den Füßen bis zum Kopf).
const plank = (foot, ang, extra = {}) => ({ p: add(foot, dir(ang, L.TH + L.SH)), t: ang, l: [ang + 180, ang + 180], ...extra });
const stand = (x, extra = {}) => ({ p: [x, G - L.TH - L.SH], t: -90, l: [90, 90], l2: [90, 90], ...extra });

const hang = (narrow) => {
  const hx = narrow ? 8 : 17, by = 17;
  return {
    view: 'front', props: '', over: bar(by),
    keys: [
      { p: [50, 60], sh: -2, a1: { to: [50 - hx, by], bend: -1 }, a2: { to: [50 + hx, by], bend: 1 }, l1: [93, 96], l2: [87, 84] },
      { p: [50, 41], sh: 0, a1: { to: [50 - hx, by], bend: -1 }, a2: { to: [50 + hx, by], bend: 1 }, l1: [96, 99], l2: [84, 81] },
    ],
  };
};

const dips = (band) => ({
  view: 'side', props: dipBar(52, 52), band: band ? ['w', 'k'] : null,
  keys: [
    { p: [49, 49], t: -92, hd: 6, a: { to: [52, 52], bend: -1 }, l: [100, 150], l2: [104, 156] },
    { p: [45, 60], t: -68, hd: -8, a: { to: [52, 52], bend: -1 }, l: [110, 160], l2: [114, 166] },
  ],
});

export const FIGURES = {
  pullup: hang(false),
  chinup: {
    view: 'front', props: '', over: bar(17),
    keys: [
      { p: [50, 60], sh: -2, a1: { to: [42, 17], via: [42.7, 28.5] }, a2: { to: [58, 17], via: [57.3, 28.5] }, l1: [93, 96], l2: [87, 84] },
      { p: [50, 41], sh: 0, a1: { to: [42, 17], via: [39.5, 29.5] }, a2: { to: [58, 17], via: [60.5, 29.5] }, l1: [97, 102], l2: [83, 78] },
    ],
  },
  dips: dips(false),
  dipsband: dips(true),
  splitsquat: {
    view: 'side', props: bench(66, 88, 71) + ground, weights: ['w'],
    keys: [
      { p: [49, 59], t: -90, a: { to: [43, 43], bend: -1 }, l: { to: [37, G], bend: -1 }, l2: { to: [74, 70], bend: 1 } },
      { p: [53, 72], t: -86, a: { to: [46, 56], bend: -1 }, l: { to: [37, G], bend: -1 }, l2: { to: [74, 70], bend: 1 } },
    ],
  },
  legraise: {
    view: 'side', props: barSide(50, 15),
    keys: [
      { p: [49, 61], t: -91, a: { to: [50, 15], bend: 1 }, l: [91, 92], l2: [88, 90] },
      { p: [47, 59], t: -98, hd: 6, a: { to: [50, 15], bend: 1 }, l: [-28, 70], l2: [-32, 66] },
    ],
  },
  pike: {
    view: 'side', props: ground,
    keys: [
      { p: [59, 58], t: 133, hd: 14, a: { to: [33, G], bend: 1 }, l: { to: [78, G], bend: 1 } },
      { p: [58, 62], t: 120, hd: 24, a: { to: [33, G], bend: 1 }, l: { to: [78, G], bend: 1 } },
    ],
  },
  rdl: {
    view: 'side', props: ground, weights: ['w'],
    keys: [
      stand(50, { a: [92, 90], a2: [88, 88], l2: [92, 92] }),
      { p: [52, 61], t: 186, hd: -6, a: [90, 90], a2: [96, 96], l: { to: [50, G], bend: -1 }, l2: [-6, -4] },
    ],
  },
  hollow: {
    view: 'side', props: ground, tempo: 'hold',
    keys: [
      { p: [52, 88], t: 196, hd: -10, a: [-8, -6], a2: [-4, -2], l: [-12, -12], l2: [-10, -10] },
      { p: [52, 88], t: 200, hd: -12, a: [-12, -10], a2: [-8, -6], l: [-16, -16], l2: [-14, -14] },
    ],
  },
  inclinepush: {
    view: 'side', props: bench(18, 40, 78) + ground,
    keys: [
      plank([82, G], -139, { hd: 0, a: { to: [33, 77], bend: 1 } }),
      plank([82, G], -153, { hd: 0, a: { to: [33, 77], bend: 1 } }),
    ],
  },
  kneeraise: {
    view: 'side', props: tower,
    keys: [
      { p: [61, 51], t: -90, a: { to: [48, 42.5], bend: 1 }, l: [92, 90], l2: [88, 88] },
      { p: [60, 50], t: -96, hd: 6, a: { to: [48, 42.5], bend: 1 }, l: [-160, 92], l2: [-156, 96] },
    ],
  },
  row: {
    view: 'side', props: bench(12, 40, 68) + ground, weights: ['w'],
    keys: [
      { p: [62, 58], t: 192, hd: -14, a: { to: [46, 79], bend: -1 }, a2: { to: [30, 67], bend: 1 }, l: { to: [56, G], bend: -1 }, l2: { to: [73, G], bend: -1 } },
      { p: [62, 58], t: 192, hd: -14, a: { to: [50, 58], bend: 1 }, a2: { to: [30, 67], bend: 1 }, l: { to: [56, G], bend: -1 }, l2: { to: [73, G], bend: -1 } },
    ],
  },
  shouldertap: {
    view: 'side', props: ground,
    keys: [
      plank([86, G], -158, { a: { to: [37, G], bend: 1 }, a2: { to: [39, G], bend: 1 } }),
      plank([86, G], -158, { a: { to: [37, 69], bend: -1 }, a2: { to: [39, G], bend: 1 } }),
    ],
  },
  // Aufwärmen
  scappull: {
    view: 'front', props: '', over: bar(17),
    keys: [
      { p: [50, 63], sh: -4, hd: 0, a1: { to: [36, 17], bend: -1 }, a2: { to: [64, 17], bend: 1 }, l1: [93, 95], l2: [87, 85] },
      { p: [50, 58], sh: 1, a1: { to: [36, 17], bend: -1 }, a2: { to: [64, 17], bend: 1 }, l1: [93, 95], l2: [87, 85] },
    ],
  },
  scappush: {
    view: 'side', props: ground,
    keys: [
      plank([86, G], -153, { a: { to: [36, G], bend: 1 } }),
      plank([86, G], -158, { a: { to: [36, G], bend: 1 } }),
    ],
  },
  lunge: {
    view: 'side', props: ground,
    keys: [
      stand(54, { a: [96, 90], a2: [84, 88], l: { to: [52, G], bend: -1 }, l2: { to: [57, G], bend: -1 } }),
      { p: [54, 70], t: -90, a: [100, 92], a2: [80, 86], l: { to: [36, G], bend: -1 }, l2: { to: [73, G], bend: 1 } },
    ],
  },
  armcircle: {
    view: 'front', props: ground, cycle: true,
    // gestreckte Arme seitlich, die Hände ziehen kleine Kreise
    keys: [0, 90, 180, 270].map((deg) => {
      const up = 12 * Math.sin(rad(deg)), wr = 6 * Math.cos(rad(deg));
      return { p: [50, G - 32.5], a1: [180 + up, 180 + up + wr], a2: [-up, -up - wr], l1: { to: [44, G], bend: 1 }, l2: { to: [56, G], bend: -1 } };
    }),
  },
  pullapart: {
    view: 'front', props: ground, band: ['w1', 'w2'],
    keys: [
      { p: [50, G - 32.5], a1: { to: [45, 44], bend: -1 }, a2: { to: [55, 44], bend: 1 }, l1: { to: [44, G], bend: 1 }, l2: { to: [56, G], bend: -1 } },
      { p: [50, G - 32.5], a1: { to: [20, 41], bend: -1 }, a2: { to: [80, 41], bend: 1 }, l1: { to: [44, G], bend: 1 }, l2: { to: [56, G], bend: -1 } },
    ],
  },
};

/* ---------- Zwischenbilder ---------- */
// Winkel auf dem kürzesten Weg überblenden (nie einmal rundherum).
const lerpAng = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
const ang = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const LIMBS = { front: [['a1', 's1', 'e1', 'w1'], ['a2', 's2', 'e2', 'w2'], ['l1', 'p1', 'k1', 'f1'], ['l2', 'p2', 'k2', 'f2']],
  side: [['a', 's', 'e', 'w'], ['a2', 's', 'e2', 'w2'], ['l', 'p', 'k', 'f'], ['l2', 'p', 'k2', 'f2']] };
const pinned = (x, y) => x && y && !Array.isArray(x) && !Array.isArray(y) && (x.bend || 1) === (y.bend || 1) && !x.via === !y.via;

// Pose zwischen A und B. Hände oder Füße, die an einem Punkt bleiben, bleiben dort;
// alles andere bewegt sich über die Gelenkwinkel, so kippt kein Ellbogen und kein Knie.
function between(f, A, B, t) {
  const JA = joints(f, A), JB = joints(f, B);
  const P = { p: lerp(A.p, B.p, t), t: lerpAng(A.t ?? -90, B.t ?? -90, t), hd: lerp(A.hd || 0, B.hd || 0, t), sh: lerp(A.sh || 0, B.sh || 0, t) };
  for (const [k, r, m, e] of LIMBS[f.view]) {
    const a = A[k] ?? (k === 'a2' ? A.a : A.l), b = B[k] ?? (k === 'a2' ? B.a : B.l);
    if (a === undefined) continue;
    if (pinned(a, b)) { P[k] = { to: lerp(a.to, b.to, t), bend: a.bend || 1, ...(a.via ? { via: lerp(a.via, b.via, t) } : {}) }; continue; }
    P[k] = [lerpAng(ang(JA[r], JA[m]), ang(JB[r], JB[m]), t), lerpAng(ang(JA[m], JA[e]), ang(JB[m], JB[e]), t)];
  }
  return P;
}

/* ---------- Zeichnen ---------- */
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// Zwischenbilder: Gelenkwinkel werden überblendet, nicht die Linien. So bewegen sich Arme im Bogen.
function frames(f) {
  const n = 8, k = f.keys, out = [], times = [];
  if (f.cycle) {
    for (let i = 0; i < k.length; i++) for (let j = 0; j < n; j++) { out.push(between(f, k[i], k[(i + 1) % k.length], j / n)); times.push((i * n + j) / (k.length * n)); }
    out.push(k[0]); times.push(1);
    return { poses: out, times, dur: '2.4s' };
  }
  const up = f.tempo === 'hold' ? 0.5 : 0.38; // schnell hin, langsam zurück
  for (let j = 0; j <= n; j++) { out.push(between(f, k[0], k[1], ease(j / n))); times.push(up * (j / n)); }
  for (let j = 1; j <= n; j++) { out.push(between(f, k[1], k[0], ease(j / n))); times.push(up + (1 - up) * (j / n)); }
  return { poses: out, times, dur: f.tempo === 'hold' ? '3.4s' : '2.8s' };
}

/** SVG für eine Übung oder Aufwärmübung. still = keine Bewegung (Start blass, Ende kräftig). */
export function figureSvg(key, { still = false, label = '' } = {}) {
  const f = FIGURES[key];
  if (!f) return '';
  const role = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  let S, anim = () => '';
  if (still) {
    S = shapes(f, joints(f, f.keys[1]));
  } else {
    const fr = frames(f);
    const all = fr.poses.map((P) => shapes(f, joints(f, P)));
    S = all[0];
    const kt = fr.times.map((t) => t.toFixed(3)).join(';');
    anim = (attr, pick) => `<animate attributeName="${attr}" values="${all.map(pick).join(';')}" keyTimes="${kt}" dur="${fr.dur}" repeatCount="indefinite"/>`;
  }
  const ghost = still ? (() => { const g = shapes(f, joints(f, f.keys[0])); return `<g class="fx-ghost"><path d="${g.back} ${g.front}"/><path class="t" d="${g.torso}"/><circle cx="${g.hx}" cy="${g.hy}" r="${L.R}"/></g>`; })() : '';
  const path = (cls, k) => (S[k] ? `<path class="${cls}" d="${S[k]}">${anim('d', (s) => s[k])}</path>` : '');
  const head = `<circle class="fx-head" cx="${S.hx}" cy="${S.hy}" r="${L.R}">${anim('cx', (s) => s.hx)}${anim('cy', (s) => s.hy)}</circle>`;
  const weights = S.weights.map((w, i) => `<rect class="fx-weight" x="${f1(w[0] - 4.5)}" y="${f1(w[1] - 2)}" width="9" height="6" rx="2">${anim('x', (s) => f1(s.weights[i][0] - 4.5))}${anim('y', (s) => f1(s.weights[i][1] - 2))}</rect>`).join('');
  // Stange vor dem Körper (Hang von vorn), die Hände liegen sichtbar darüber
  const hands = f.over ? S.hands.map((w, i) => `<circle class="fx-hand" cx="${f1(w[0])}" cy="${f1(w[1])}" r="3.6">${anim('cx', (s) => f1(s.hands[i][0]))}${anim('cy', (s) => f1(s.hands[i][1]))}</circle>`).join('') : '';
  return `<svg class="fx" viewBox="0 0 100 100" ${role}>${f.props}${ghost}${path('fx-limb back', 'back')}${path('fx-band', 'band')}${path('fx-torso', 'torso')}${path('fx-limb', 'front')}${head}${f.over || ''}${hands}${weights}</svg>`;
}
