// Turm-Training: reine Logik ohne Browser (getestet in test/logic.test.js).

/** @typedef {{id:string, person:'cedrik'|'laura', unit:'A'|'B', mini:boolean, date:string, at:string, deleted?:boolean}} Tick */

/** Zwei Strichlisten vereinigen. Gleiche id: gelöscht gewinnt, sonst bleibt der Strich. */
export function mergeTicks(a, b) {
  const map = new Map();
  for (const tick of [...a, ...b]) {
    const old = map.get(tick.id);
    if (!old || (tick.deleted && !old.deleted)) map.set(tick.id, tick);
  }
  return [...map.values()].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0));
}

/** Nicht gelöschte Striche einer Person, älteste zuerst. */
export function liveTicks(ticks, person) {
  return ticks.filter((t) => t.person === person && !t.deleted);
}

/** Welche Einheit ist dran? Das Gegenteil der letzten, am Anfang A. */
export function nextUnit(ticks, person) {
  const live = liveTicks(ticks, person);
  const last = live[live.length - 1];
  if (!last) return 'A';
  return last.unit === 'A' ? 'B' : 'A';
}

/** Striche nach Monat, neuester zuerst; der aktuelle Monat ist immer dabei. */
export function byMonth(ticks, person, now = new Date()) {
  const groups = new Map([[localDate(now).slice(0, 7), []]]);
  for (const t of liveTicks(ticks, person)) {
    const m = t.date.slice(0, 7);
    if (!groups.has(m)) groups.set(m, []);
    groups.get(m).push(t);
  }
  return [...groups.entries()]
    .sort(([x], [y]) => (x < y ? 1 : -1))
    .map(([month, list]) => ({ month, ticks: list }));
}

/** Datum des Geräts als JJJJ-MM-TT (nicht UTC). */
export function localDate(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function randomId() {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Neuer Strich für eine Person. */
export function newTick(person, unit, mini, now = new Date()) {
  return { id: randomId(), person, unit, mini: Boolean(mini), date: localDate(now), at: now.toISOString() };
}
