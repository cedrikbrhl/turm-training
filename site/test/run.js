// Ablauf einer Einheit Schritt für Schritt: Aufwärmen, dann Runden aus Übungen, zwischen den Runden Pause.
export const ROUNDS = 3; // beide Merkblätter: „3 Runden“

// „1 Minute: 10 Scapula-Pull-ups, 10× Armkreisen …“ → [{ n: '10', name: 'Scapula-Pull-ups' }, …]
export function warmupMoves(text) {
  return String(text).replace(/^\s*1 Minute:\s*/, '').replace(/\.\s*$/, '').split(/,\s*/).filter(Boolean).map((s) => {
    const m = s.match(/^(\d+)\s*×?\s*(.+)$/);
    return m ? { n: m[1], name: m[2] } : { n: '', name: s };
  });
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
