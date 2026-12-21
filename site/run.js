// Ablauf einer Einheit Schritt für Schritt: Aufwärmen, dann Runden aus Übungen, zwischen den Runden Pause.
export const ROUNDS = 3; // beide Merkblätter: „3 Runden“

// „1 Minute: 10 Scapula-Pull-ups, 10× Armkreisen …“ → [{ n: '10', name: 'Scapula-Pull-ups' }, …]
/** Dauer des Aufwärmens in Sekunden, aus „2 Minuten: …“ (sonst 60). */
export function warmupSeconds(text) {
  const m = String(text).match(/^\s*(\d+)\s*Minuten?:/);
  return m ? Number(m[1]) * 60 : 60;
}

export function warmupMoves(text) {
  return String(text).replace(/^\s*\d+\s*Minuten?:\s*/, '').replace(/\.\s*$/, '').split(/,\s*/).filter(Boolean).map((s) => {
    const m = s.match(/^(\d+\s*s\b|\d+)\s*×?\s*(.+)$/);
    return m ? { n: m[1], name: m[2] } : { n: '', name: s };
  });
}

// Bild zur Aufwärmübung, nach Stichwort im Namen. Ohne Treffer kein Bild.
const WARM_FIGS = [[/scapula-pull|schulterbl.*hang|stange hängen/i, 'scappull'], [/scapula-push/i, 'scappush'], [/ausfallschritt/i, 'lunge'], [/armkreisen/i, 'armcircle'], [/band/i, 'pullapart']];
export function warmFig(name) {
  const hit = WARM_FIGS.find(([re]) => re.test(name));
  return hit ? hit[1] : null;
}

export function buildSteps(plan, unit, rounds = ROUNDS) {
  const count = plan.units[unit].exercises.length;
  const steps = [{ kind: 'warm' }];
  for (let r = 1; r <= rounds; r++) {
    for (let i = 0; i < count; i++) steps.push({ kind: 'ex', round: r, i });
    if (r < rounds) steps.push({ kind: 'pause', round: r });
  }
  return steps;
}

// Ganz geschaffte Runden, bevor Schritt `at` beginnt.
export function roundsDone(steps, at) {
  let done = 0;
  for (let k = 0; k < Math.min(at, steps.length); k++) {
    const s = steps[k], n = steps[k + 1];
    if (s.kind === 'ex' && (!n || n.kind !== 'ex' || n.round !== s.round)) done = s.round;
  }
  return done;
}

// Der nächste Schritt, der keine Pause ist (für die Vorschau „Danach …“).
export function nextWork(steps, at) {
  for (let k = at + 1; k < steps.length; k++) if (steps[k].kind !== 'pause') return steps[k];
  return null;
}

/* ---------- Stufen je Übung ---------- */
// Stufe als Zahl relativ zu Normal: -1 leichter, 0 normal, 1 schwerer, 2 und 3 aus `more`.
export const MIN_LEVEL = -1;
export const maxLevel = (e) => 1 + (e.more?.length || 0);
export function stepTarget(e, lvl) {
  const l = Math.max(MIN_LEVEL, Math.min(maxLevel(e), lvl));
  return l === -1 ? e.easier : l === 0 ? e.reps : l === 1 ? e.harder : e.more[l - 2];
}
