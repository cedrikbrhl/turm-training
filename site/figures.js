// Turm-Training: Figuren mit echtem Skelett (seit Fassung 2-18, Cedrik am 22.12.2026: „Ja, einbauen“). Jede Übung ist eine Haltung in 3D (feste Knochenlängen,
// Ellbogen und Knie beugen nur in ihre Richtung), die für jedes Bild neu berechnet und flach gezeichnet wird.
// Eigene Zeichnung, keine fremden Bilder.
//
// Körperkoordinaten [f, u, l]: f = nach vorn, u = nach oben (Boden = 0), l = nach links (Sicht der Figur).
// Maße: Figur steht rund 73 hoch, Kopf etwa 1/6,5 davon.

export const LEN = { thigh: 17.5, shin: 16, upper: 12, fore: 11.5, waist: 9, chest: 11.5 };
const HIP = 3.7, SHOULDER = 9, ANKLE = 3.4;

const D = Math.PI / 180;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => add(a, b, -1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(...a);
const unit = (a) => { const n = len(a) || 1; return a.map((x) => x / n); };
const mix = (a, b, t) => (Array.isArray(a) ? a.map((x, i) => mix(x, b[i], t)) : a + (b - a) * t);
const upDir = (deg) => [Math.sin(deg * D), Math.cos(deg * D), 0];       // Rumpf: 0 = aufrecht, + = nach vorn geneigt
const fwDir = (deg) => [Math.cos(deg * D), -Math.sin(deg * D), 0];
const legDir = (deg) => [Math.sin(deg * D), -Math.cos(deg * D), 0];     // Bein: 0 = nach unten, + = nach vorn

/** Mittleres Gelenk zwischen a und c; pole zeigt, wohin Ellbogen oder Knie zeigen. */
function joint(a, c, l1, l2, pole) {
  let v = sub(c, a);
  const max = (l1 + l2) * 0.9995, min = Math.abs(l1 - l2) + 0.5;
  const d = Math.min(max, Math.max(min, len(v)));
  v = unit(v);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const side = unit(sub(pole, v.map((n) => n * dot(pole, v))));
  return [add(add(a, v, x), side, Math.sqrt(Math.max(0, l1 * l1 - x * x))), add(a, v, d)];
}

/**
 * Haltung → Gelenke. hip oder shoulder legt den Körper fest.
 * arms/legs: { near, far } oder { both }; Arm = { hand, pole } oder { dir }, Bein = { ankle, pole } oder { thigh, knee }.
 */
function build(p, near) {
  const lean = p.lean || 0, top = lean + (p.flex || 0), nod = top + (p.nod || 0);
  const parts = (hip) => {
    const waist = add(hip, upDir(lean), LEN.waist);
    const neck = add(waist, upDir(top), LEN.chest);
    const mid = add(add(neck, upDir(top), (p.shrug || 0) - 1.5), fwDir(top), p.reach || 0);
    return { hip, waist, neck, mid };
  };
  let t = parts(p.hip || [0, 0, 0]);
  if (p.shoulder) t = parts(sub(p.shoulder, t.mid));
  const J = { ...t, head: add(add(t.neck, upDir(nod), 8.6), fwDir(nod), 1.2), top, near };
  for (const side of ['near', 'far']) {
    const l = side === 'near' ? near : -near;
    const at = (v) => [v[0], v[1], v[2] * l];
    const a = p.arms[side] || p.arms.both, g = p.legs[side] || p.legs.both;
    const s = add(t.mid, [0, 0, SHOULDER * l]), h = add(t.hip, [0, 0, HIP * l]);
    let e, w;
    if (a.dir) { e = add(s, unit(at(a.dir)), LEN.upper); w = add(e, unit(at(a.fore || a.dir)), LEN.fore); }
    else [e, w] = joint(s, a.abs ? a.hand : at(a.hand), LEN.upper, LEN.fore, at(a.pole));
    let k, f, shin;
    if (g.ankle) { [k, f] = joint(h, at(g.ankle), LEN.thigh, LEN.shin, at(g.pole || [1, 0, 0.12])); }
    else {
      const sp = Math.sin((g.out || 0) * D) * l;
      const turn = (deg) => { const v = legDir(deg); return unit([v[0], v[1], sp]); };
      k = add(h, turn(g.thigh), LEN.thigh); f = add(k, turn(g.thigh - g.knee), LEN.shin);
    }
    shin = unit(sub(f, k));
    // Fuß: flach/vorgegeben (toe = Winkel über der Waagerechten) oder gestreckt am Schienbein (point: 90 = rechtwinklig)
    let foot;
    if (g.toe !== undefined) { const o = (g.splay || 0) * D; foot = [Math.cos(g.toe * D) * Math.cos(o), Math.sin(g.toe * D), Math.sin(o) * l]; }
    else { const q = Math.atan2(shin[0], -shin[1]) / D + (g.point ?? 40); foot = legDir(q); }
    const heel = add(f, foot, -1.6);
    J[side] = { s, e, w, h, k, f, shin, heel: add(heel, unit(sub(shin, foot.map((n) => n * dot(shin, foot)))), 1.5), toe: add(add(f, foot, 7), unit(sub(shin, foot.map((n) => n * dot(shin, foot)))), 1.9) };
  }
  return J;
}

/* ---------- Geräte ---------- */
const rail = (P, a, b, cls = '') => { const [x1, y1] = P(a), [x2, y2] = P(b); return `<line class="fx-prop ${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; };
const floor = (P) => `<line class="fx-ground" x1="6" y1="${P([0, 0, 0])[1] + 1}" x2="94" y2="${P([0, 0, 0])[1] + 1}"/>`;
const pad = (P, pts, r, l = 0) => `<path class="fx-propfill" d="${blob(pts.map(([f, u]) => [...P([f, u, l]), r]))}"/>`;
const bench = (P, f1, f2, u) => {
  const a = P([f1, u, 0]), b = P([f2, u, 0]), g = P([0, 0, 0])[1] + 1, x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]);
  return `<line class="fx-prop thin" x1="${x1 + 3}" y1="${a[1] + 4}" x2="${x1 + 3}" y2="${g}"/><line class="fx-prop thin" x1="${x2 - 3}" y1="${a[1] + 4}" x2="${x2 - 3}" y2="${g}"/><rect class="fx-propfill" x="${x1}" y="${a[1]}" width="${x2 - x1}" height="5" rx="2.2"/>`;
};
const LOADS = {
  dumbbell: ([x, y]) => `<g class="fx-weight" transform="translate(${x} ${y})"><rect x="-4" y="-1.1" width="8" height="2.2"/><rect x="-7" y="-3.4" width="4" height="6.8" rx="1.4"/><rect x="3" y="-3.4" width="4" height="6.8" rx="1.4"/></g>`,
  kettlebell: ([x, y]) => `<g class="fx-weight" transform="translate(${x} ${y})"><path d="M-2.9 4 L-2.4 -.2 Q0 -2 2.4 -.2 L2.9 4" fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/><circle cy="6.6" r="4.3"/></g>`,
};

/* ---------- Übungen ---------- */
const HANG = (LEN.upper + LEN.fore) * 0.999;
const both = (x) => ({ both: x });
// Schultermitte im Hang: Arme gestreckt, Hände bei [0, bar, grip]
const hangShoulder = (bar, grip, f = -1) => [f, bar - Math.sqrt(HANG ** 2 - (grip - SHOULDER) ** 2 - f * f), 0];
const hangLegs = both({ thigh: 4, knee: 14, point: 35, out: 1 });

const pull = ({ grip, yaw, pole, topF }) => ({
  yaw, scale: 0.91, base: 96, front: !yaw, armsFront: !!yaw, grip: true,
  pose: (t) => {
    const a = hangShoulder(84, grip), b = [topF, 80.5, 0];
    // Schultern ziehen auf leichtem Bogen hinter der Stange hoch
    const s = mix(a, b, t); s[0] -= Math.sin(t * Math.PI) * 2.5;
    return { shoulder: s, lean: mix(0, -9, t), flex: mix(0, -5, t), nod: mix(0, 10, t), shrug: mix(2.5, -0.8, Math.min(1, t * 2)),
      arms: both({ hand: [0, 84, grip], pole }), legs: both({ thigh: mix(4, 10, t), knee: mix(14, 24, t), point: 35, out: 1 }) };
  },
  over: (P) => rail(P, [0, 84, -24], [0, 84, 24]),
});

const dip = (band) => ({
  yaw: 72, scale: 0.92, base: 95,
  pose: (t) => ({
    shoulder: mix([3, 50 + 22.8, 0], [10.5, 50 + 11.5, 0], t), lean: mix(8, 27, t), flex: mix(0, 6, t), nod: mix(-6, -22, t), shrug: mix(-1, 1, t),
    arms: both({ hand: [0, 50, 9.6], pole: [-1, 0.25, 0.25] }),
    legs: both({ thigh: mix(6, 14, t), knee: mix(82, 88, t), point: 30, out: -2 }),
  }),
  under: (P) => [1, -1].map((l) => rail(P, [0, 50, 9.6 * l], [0, 0, 9.6 * l], 'thin')).join('') + rail(P, [-9, 50, 9.6], [15, 50, 9.6]) + floor(P),
  over: (P, J) => (band ? `<path class="fx-band" d="M${P([1, 49, -9.6])} L${P(add(J.near.k, [0, -3, 0]))} L${P(add(J.far.k, [0, -3, 0]))} L${P([1, 49, 9.6])}"/>` : '') + rail(P, [-9, 50, -9.6], [15, 50, -9.6]),
  overBeforeArm: true,
});

/** Gestreckter Körper als Brett: Knöchel fest, Schulterhöhe gegeben. */
function plank(ankle, shoulderU, sag = 0) {
  const L = LEN.thigh + LEN.shin - 0.1 + LEN.waist + LEN.chest - 1.5;
  const rise = Math.asin((shoulderU - ankle[1]) / L);
  const legs = LEN.thigh + LEN.shin - 0.1;
  return { lean: 90 - rise / D, hip: [ankle[0] + Math.cos(rise) * legs, ankle[1] + Math.sin(rise) * legs + sag, 0], shoulderF: ankle[0] + Math.cos(rise) * L };
}

export const FIGURES = {
  pullup: pull({ grip: 15, yaw: 0, pole: [0.25, -1, 0.9], topF: -4 }),
  chinup: pull({ grip: 8, yaw: 32, pole: [1, -0.75, 0.12], topF: -5.5 }),
  dips: dip(false),
  dipsband: dip(true),

  splitsquat: {
    yaw: -76, scale: 0.98, base: 93, at: -4,
    pose: (t) => ({
      hip: mix([1.5, 35.4, 0], [-5.5, 21, 0], t), lean: mix(5, 14, t), flex: mix(2, 4, t), nod: mix(-4, -14, t),
      arms: both({ hand: null, pole: [-0.2, -1, 0.5], chest: [6.6, -6, 1.6] }),
      legs: { near: { ankle: [9, ANKLE, 1], toe: 0 }, far: { ankle: [-21.5, 19.6, 1], pole: [1, -0.6, 0.05], toe: 188 } },
    }),
    under: (P) => floor(P) + bench(P, -35, -18, 18.6),
    load: 'dumbbell',
  },

  legraise: {
    yaw: 76, scale: 0.91, base: 96, at: 6, grip: true,
    pose: (t) => ({
      shoulder: mix(hangShoulder(84, 9), hangShoulder(84, 9, -3.5), t), lean: mix(0, -20, t), flex: mix(0, 26, t), nod: mix(0, 6, t), shrug: mix(2, 0.5, t),
      arms: both({ hand: [0, 84, 9], pole: [0.4, -1, 0.8] }),
      legs: { near: { thigh: mix(3, 112, t), knee: mix(8, 96, t), point: mix(35, 60, t) }, far: { thigh: mix(1, 108, t), knee: mix(8, 96, t), point: mix(35, 60, t) } },
    }),
    over: (P) => rail(P, [0, 84, -26], [0, 84, 26]),
  },

  pike: {
    yaw: -76, scale: 1, base: 91, at: -3,
    pose: (t) => {
      const ankle = [-21, 6, 0], r = 33.2, hip = mix([-10.4, 0, 0], [-4, 0, 0], t);
      hip[1] = 6 + Math.sqrt(r * r - (hip[0] - ankle[0]) ** 2);
      return { hip, lean: mix(139, 150, t), flex: mix(0, 0, t), nod: mix(2, -8, t),
        arms: both({ hand: [12.4, 1.6, 9.5], pole: [-1, 0.35, 0.5] }), legs: both({ ankle: [-21, 6, 1], toe: -40, pole: [1, 0, 0.05] }) };
    },
    under: floor,
  },

  rdl: {
    yaw: -78, scale: 0.98, base: 93, at: -2,
    pose: (t) => {
      const hip = mix([0, 36.4, 0], [-5.5, 35.2, 0], t);
      return { hip, lean: mix(0, 78, t), flex: mix(0, 3, t), nod: mix(0, -16, t), shrug: mix(0, -0.5, t),
        arms: { near: { dir: mix([0.12, -1, 0.02], [0.02, -1, -0.05], t) }, far: { dir: mix([0.1, -1, 0.05], [0.12, -1, 0.1], t) } },
        legs: { far: { ankle: [0, ANKLE, 1], toe: 0 }, near: { thigh: mix(8, -80, t), knee: mix(44, 8, t), point: mix(72, 62, t) } } };
    },
    under: floor, load: 'dumbbell', hold: 'near',
  },

  hollow: {
    yaw: 80, scale: 1, base: 88, at: 6, tempo: 'hold',
    pose: (t) => ({
      hip: [0, 5.6, 0], lean: mix(-88, -86, t), flex: mix(14, 30, t), nod: mix(6, 14, t),
      arms: both({ dir: mix([1, 0.18, 0.12], [1, 0.42, 0.08], t) }),
      legs: { near: { thigh: mix(96, 109, t), knee: 3, point: 30 }, far: { thigh: mix(97, 111, t), knee: 3, point: 30 } },
    }),
    under: floor,
  },

  inclinepush: {
    yaw: -76, scale: 0.98, base: 91, at: -3,
    pose: (t) => {
      const b = plank([-32, 6.4, 0], mix(38.5, 23.5, t));
      return { hip: b.hip, lean: b.lean, nod: -6, arms: both({ hand: [18.8, 17, 9.5], pole: [-1, 0.5, 0.55] }), legs: both({ ankle: [-32, 6.4, 1], toe: -58, pole: [0.2, -1, 0] }) };
    },
    under: (P) => floor(P) + bench(P, 13, 31, 15.4),
  },

  kneeraise: {
    yaw: -74, scale: 0.92, base: 97, at: 3,
    pose: (t) => ({
      shoulder: [0, 66.6, 0], lean: mix(0, -9, t), flex: mix(0, 13, t), nod: mix(0, 4, t), shrug: -0.6,
      arms: both({ dir: [0.02, -1, 0.06], fore: [1, 0.06, 0] }),
      legs: { near: { thigh: mix(3, 106, t), knee: mix(8, 98, t), point: mix(35, 60, t) }, far: { thigh: mix(1, 102, t), knee: mix(8, 98, t), point: mix(35, 60, t) } },
    }),
    under: (P) => rail(P, [-9, 88, 0], [-9, 0, 0]) + pad(P, [[-6.2, 70], [-6.2, 40]], 2.4) + pad(P, [[-3, 50.6], [13, 50.6]], 1.8, -9.5),
    over: (P) => pad(P, [[-3, 50.6], [13, 50.6]], 1.8, 9.5), overBeforeArm: true,
  },

  row: {
    yaw: -76, scale: 0.98, base: 93, at: 1,
    pose: (t) => ({
      hip: [-13, 33.5, 0], lean: 71, flex: 4, nod: -16, shrug: 0,
      arms: { far: { hand: [15, 20.4, 9], pole: [-1, 0, 0.4] }, near: { hand: mix([7.5, 18.6, 8.6], [-3, 32, 9.6], t), pole: mix([-1, 0.2, 0.1], [-0.6, 1, 0.12], t) } },
      legs: { near: { ankle: [-15, ANKLE, 1.1], toe: 0 }, far: { ankle: [-3, ANKLE, 1], toe: 0 } },
    }),
    under: (P) => floor(P) + bench(P, 8, 30, 18.8), load: 'kettlebell', hold: 'near',
  },

  shouldertap: {
    yaw: -62, scale: 1, base: 88, at: -2,
    pose: (t) => {
      const b = plank([-33, 6.4, 0], 24.4);
      return { hip: b.hip, lean: b.lean, nod: -6,
        arms: { far: { hand: [b.shoulderF, 1.6, 0.75 * SHOULDER], pole: [-1, 0, 0.4] }, near: { hand: add(mix([b.shoulderF, 1.6, SHOULDER], [b.shoulderF + 4.5, 21.5, -4.5], t), [Math.sin(t * Math.PI) * 6, 0, 0]), pole: [0.1, -1, 0.8] } },
        legs: both({ ankle: [-33, 6.4, 1.3 * HIP], toe: -58, pole: [0.2, -1, 0] }) };
    },
    under: floor,
  },

  // Aufwärmen
  scappull: {
    yaw: 0, scale: 0.91, base: 96, front: true, grip: true,
    pose: (t) => ({ shoulder: hangShoulder(84, 14), shrug: mix(3.6, -2.4, t), nod: mix(4, -4, t), lean: mix(0, -5, t),
      arms: both({ hand: [0, 84, 14], pole: [0.25, -1, 0.9] }), legs: hangLegs }),
    over: (P) => rail(P, [0, 84, -24], [0, 84, 24]),
  },
  scappush: {
    yaw: -76, scale: 1, base: 88, at: -2,
    pose: (t) => {
      const r = mix(-3, 3.2, t), b = plank([-33, 6.4, 0], 24.6 + r * 0.95);
      return { hip: b.hip, lean: b.lean, flex: mix(-5, 5, t), nod: -6, reach: r,
        arms: both({ hand: [16.2, 1.6, SHOULDER], pole: [-1, 0, 0.4] }), legs: both({ ankle: [-33, 6.4, 1], toe: -58, pole: [0.2, -1, 0] }) };
    },
    under: floor,
  },
  goblet: {
    yaw: 70, scale: 0.98, base: 93, at: -1,
    pose: (t) => ({
      hip: mix([0, 36.5, 0], [-11, 17, 0], t), lean: mix(0, 27, t), flex: mix(0, 4, t), nod: mix(0, -20, t),
      arms: both({ hand: null, pole: [0, -1, 0.35], chest: [7.6, -6.5, 1.9] }),
      legs: both({ ankle: [0, ANKLE, 1.6], pole: [1, 0, 0.42], toe: 0, splay: 18 }),
    }),
    under: floor, load: 'kettlebell',
  },
  lunge: {
    yaw: 74, scale: 0.98, base: 93, at: -3,
    pose: (t) => ({
      hip: mix([7, 36.6, 0], [-7.5, 20.6, 0], t), lean: mix(0, 5, t), nod: mix(0, -4, t),
      arms: { near: { dir: mix([0.05, -1, 0.1], [-0.3, -1, 0.1], t), fore: mix([0.2, -1, 0.05], [0.35, -1, 0.05], t) }, far: { dir: mix([0.05, -1, 0.1], [0.3, -1, 0.1], t), fore: mix([0.2, -1, 0.05], [1, -0.4, 0.05], t) } },
      legs: { near: { ankle: [7, ANKLE, 1], toe: 0 },
        far: { ankle: [mix(7, -26, t), mix(ANKLE, 7.4, t) + Math.sin(t * Math.PI) * 3, 1], toe: mix(0, -62, Math.min(1, t * 1.6)), pole: [1, -0.5, 0.05] } },
    }),
    under: floor,
  },
  armcircle: {
    yaw: 18, tilt: 14, scale: 0.98, base: 93, armsFront: true,
    pose: (t, q) => {
      const a = q * 2 * Math.PI, r = 0.62;
      return { hip: [0, 36.4, 0], shrug: Math.cos(a) * 0.8, arms: both({ dir: [Math.sin(a) * r, Math.cos(a) * r + 0.1, 0.95] }), legs: both({ ankle: [0, ANKLE, 2], toe: 0, splay: 14 }) };
    },
    under: floor,
  },
  pullapart: {
    yaw: 24, tilt: 16, scale: 0.98, base: 93, armsFront: true,
    pose: (t) => {
      const a = mix(8, 84, t) * D, c = Math.sin(a), v = [Math.cos(a), 0, c];
      return { hip: [0, 36.4, 0], lean: mix(0, -2, t), reach: mix(1.6, -1.6, t), arms: both({ dir: v, fore: [Math.cos(a) * 1, 0.02, c] }), legs: both({ ankle: [0, ANKLE, 2], toe: 0, splay: 14 }) };
    },
    under: floor,
    over: (P, J) => `<path class="fx-band" d="M${P(J.far.w)} L${P(J.near.w)}"/>`,
  },
};

/* ---------- Zeichnen ---------- */
const r1 = (n) => Math.round(n * 100) / 100;
const N = 30, RING = Array.from({ length: N }, (_, i) => [Math.cos((i / N) * 2 * Math.PI), Math.sin((i / N) * 2 * Math.PI)]);
/** Weiche Hülle um Kreise [x, y, r]: ergibt Muskelform statt gleich dicker Striche. */
function blob(circles) {
  const pts = [];
  for (const [x, y, r] of circles) for (const [c, s] of RING) pts.push([x + c * r, y + s * r]);
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return 'M' + [...half(pts), ...half(pts.reverse())].map((p) => `${r1(p[0])} ${r1(p[1])}`).join('L') + 'Z';
}

export function skeleton(key, t, q = t) {
  const f = FIGURES[key], near = f.yaw >= 0 ? -1 : 1, p = f.pose(t, q);
  for (const a of Object.values(p.arms)) if (a.chest) { // Hände vor der Brust: Punkt wandert mit dem Rumpf
    const top = (p.lean || 0) + (p.flex || 0);
    const neck = add(add(p.hip, upDir(p.lean || 0), LEN.waist), upDir(top), LEN.chest);
    a.hand = add(add(add(neck, fwDir(top), a.chest[0]), upDir(top), a.chest[1]), [0, 0, a.chest[2]]);
  }
  return build(p, near);
}

function draw(key, t, q) {
  const f = FIGURES[key], J = skeleton(key, t, q), S = f.scale || 1;
  const sy = Math.sin(f.yaw * D), cy = Math.cos(f.yaw * D), tilt = Math.sin((f.tilt || 0) * D);
  const P = ([a, u, l]) => [r1(50 + S * ((a - (f.at || 0)) * sy + l * cy)), r1((f.base || 92) - S * (u - tilt * ((a - (f.at || 0)) * cy - l * sy)))];
  const c = (v, r) => [...P(v), r * S];
  const shape = (list, cls = '') => `<path class="fx-body ${cls}" d="${blob(list)}"/>`;
  const arm = (g, cls) => `<g class="fx-part ${cls}">${shape([c(g.s, 3.3), c(g.e, 2.3)])}${shape([c(g.e, 2.3), c(mix(g.e, g.w, 0.3), 2.5), c(g.w, 1.7)])}${shape([c(g.w, 2.2), c(add(g.w, unit(sub(g.w, g.e)), 1.4), 1.9)])}</g>`;
  const leg = (g, cls) => {
    const calf = add(mix(g.k, g.f, 0.3), unit(sub(g.f, g.toe)), 0.7);
    return `<g class="fx-part ${cls}">${shape([c(g.h, 4.1), c(mix(g.h, g.k, 0.3), 3.9), c(g.k, 2.7)])}${shape([c(g.k, 2.7), c(calf, 2.9), c(g.f, 1.8)])}${shape([c(g.heel, 1.8), c(g.f, 1.9), c(g.toe, 1.3)])}</g>`;
  };
  const lat = (v, l) => add(v, [0, 0, l]);
  const upper = upDir(J.top), fwd = fwDir(J.top);
  const ribs = add(add(J.neck, upper, -6), fwd, 0.6);
  const torso = `<g class="fx-part">${shape([c(J.near.s, 3.2), c(J.far.s, 3.2), c(lat(ribs, 3.8), 4.7), c(lat(ribs, -3.8), 4.7), c(lat(J.waist, 2.8), 3.9), c(lat(J.waist, -2.8), 3.9)])}${shape([c(lat(J.waist, 2.8), 3.9), c(lat(J.waist, -2.8), 3.9), c(J.near.h, 4.2), c(J.far.h, 4.2)])}${shape([c(add(J.near.s, upper, 0.4), 2.4), c(add(J.far.s, upper, 0.4), 2.4), c(add(J.neck, upper, 1.6), 2.5)])}${shape([c(add(J.neck, upper, -2), 3.2), c(mix(J.neck, J.head, 0.6), 2.4)])}</g>`;
  const [hx, hy] = P(J.head);
  const head = `<circle class="fx-head" cx="${hx}" cy="${hy}" r="${r1(5.7 * S)}"/>`;
  const farCls = f.front || Math.abs(f.yaw) < 50 ? '' : 'back';
  const hold = f.load ? LOADS[f.load](f.hold ? P(J[f.hold].w) : P(mix(J.near.w, J.far.w, 0.5))) : '';
  const over = f.over ? f.over(P, J) : '';
  const fist = f.grip ? ['near', 'far'].map((n) => shape([c(add(J[n].w, [0, 0.5, -0.9]), 1.9), c(add(J[n].w, [0, 0.5, 0.9]), 1.9)], f.armsFront ? 'near' : '')).join('') : '';
  return (f.under ? f.under(P, J) : '') + (f.armsFront ? '' : arm(J.far, farCls)) + leg(J.far, farCls) + torso + head + (f.armsFront ? arm(J.far, 'edge') : '') + leg(J.near, '') + (f.overBeforeArm ? over : '') + hold + arm(J.near, f.front ? '' : 'edge') + (f.overBeforeArm ? '' : over) + fist;
}

/* ---------- Takt ---------- */
export const figureTempo = (key) => (FIGURES[key]?.tempo === 'hold' ? 'hold' : 'rep');
const ease = (x) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;
/** Stellung 0..1 zur Sekunde s: schnell hoch, oben kurz halten, langsam zurück. */
export function phase(key, s) {
  const q = (s / (FIGURES[key].tempo === 'hold' ? 3.2 : 2.6)) % 1;
  if (FIGURES[key].tempo === 'hold') return [ease(q < 0.5 ? q * 2 : 2 - q * 2), q];
  return [q < 0.42 ? ease(q / 0.35) : 1 - ease((q - 0.42) / 0.54), q];
}

export function figureSvg(key, { still = false, label = '' } = {}) {
  if (!FIGURES[key]) return '';
  const inner = still ? `<g class="fx-ghost">${draw(key, 0, 0)}</g>${draw(key, 1, 0.25)}` : draw(key, 0, 0);
  return `<svg class="fx" viewBox="0 0 100 100" role="img" aria-label="${label}"${still ? '' : ` data-fig="${key}"`}>${inner}</svg>`;
}
/** Zeichnet alle sichtbaren Figuren zur Sekunde s. */
export function drawFigures(s, root = document) {
  for (const el of root.querySelectorAll('svg.fx[data-fig]')) {
    const b = el.getBoundingClientRect();
    if (b.bottom < 0 || b.top > innerHeight) continue;
    el.innerHTML = draw(el.dataset.fig, ...phase(el.dataset.fig, s));
  }
}
export const frame = draw;
