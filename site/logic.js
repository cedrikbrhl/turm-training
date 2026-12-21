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

/* ---------- Version 2: Stufen, Wochen, Serie, Abzeichen ---------- */

/** @typedef {{id:string, person:string, key:string, level:-1|0|1, at:string}} Level */

/** Stufen zusammenführen: je id gewinnt der neueste Eintrag. */
export function mergeLevels(a, b) {
  const map = new Map();
  for (const l of [...a, ...b]) {
    const old = map.get(l.id);
    if (!old || l.at > old.at) map.set(l.id, l);
  }
  return [...map.values()].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
}

/** Stufe einer Übung (-1 leichter, 0 normal, 1 schwerer). */
export function levelOf(levels, person, key) {
  return levels.find((l) => l.id === `${person}:${key}`)?.level ?? 0;
}

const DAY = 86400000;
const utc = (date) => { const [y, m, d] = date.split('-').map(Number); return Date.UTC(y, m - 1, d); };

/** ISO-Kalenderwoche als "JJJJ-Www". */
export function weekKey(date) {
  const d = new Date(utc(date));
  const wd = (d.getUTCDay() + 6) % 7; // Mo = 0
  d.setUTCDate(d.getUTCDate() - wd + 3); // Donnerstag derselben Woche
  const year = d.getUTCFullYear();
  const week = Math.ceil(((d - Date.UTC(year, 0, 1)) / DAY + 1) / 7);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

/** Montag der Woche als JJJJ-MM-TT. */
function monday(date) {
  const d = new Date(utc(date));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
const minusWeek = (date) => new Date(utc(date) - 7 * DAY).toISOString().slice(0, 10);

function weekCounts(ticks, person) {
  const counts = new Map();
  for (const t of liveTicks(ticks, person)) { const k = weekKey(t.date); counts.set(k, (counts.get(k) || 0) + 1); }
  return counts;
}

/** Einheiten in der laufenden Woche. */
export function weekCount(ticks, person, now = new Date()) {
  return weekCounts(ticks, person).get(weekKey(localDate(now))) || 0;
}

/** Einheiten im laufenden Monat. */
export function monthCount(ticks, person, now = new Date()) {
  const m = localDate(now).slice(0, 7);
  return liveTicks(ticks, person).filter((t) => t.date.startsWith(m)).length;
}

/** Wochen in Folge mit Wochenziel. Die laufende Woche zählt mit, wenn sie schon geschafft ist; sonst bricht sie nichts ab. */
export function streak(ticks, person, perWeek, now = new Date()) {
  const counts = weekCounts(ticks, person);
  let day = monday(localDate(now));
  let s = 0;
  if ((counts.get(weekKey(day)) || 0) >= perWeek) s = 1;
  day = minusWeek(day);
  while ((counts.get(weekKey(day)) || 0) >= perWeek) { s++; day = minusWeek(day); }
  return s;
}

/** Längste Serie seit dem ersten Strich. */
export function bestStreak(ticks, person, perWeek, now = new Date()) {
  const live = liveTicks(ticks, person);
  if (!live.length) return 0;
  const counts = weekCounts(ticks, person);
  const first = monday(live.map((t) => t.date).sort()[0]);
  let day = monday(localDate(now));
  let best = 0, run = 0;
  while (day >= first) {
    run = (counts.get(weekKey(day)) || 0) >= perWeek ? run + 1 : 0;
    best = Math.max(best, run);
    day = minusWeek(day);
  }
  return best;
}

/** Alle Abzeichen einer Person, mit got = erreicht. */
export function badges(ticks, levels, person, { goal, perWeek, other }, now = new Date()) {
  const live = liveTicks(ticks, person);
  const total = live.length;
  const months = new Map();
  for (const t of live) months.set(t.date.slice(0, 7), (months.get(t.date.slice(0, 7)) || 0) + 1);
  const units = new Map();
  for (const t of live) { const k = weekKey(t.date); if (!units.has(k)) units.set(k, new Set()); units.get(k).add(t.unit); }
  const mine = new Set(live.map((t) => weekKey(t.date)));
  const team = liveTicks(ticks, other).some((t) => mine.has(weekKey(t.date)));
  return [
    { id: 'first', glyph: '1', title: 'Erste Einheit', hint: 'Die erste Einheit abhaken', got: total >= 1 },
    { id: 'ab', glyph: 'AB', title: 'A und B', hint: 'A und B in derselben Woche', got: [...units.values()].some((s) => s.size === 2) },
    { id: 'short3', glyph: '½', title: 'Kurz zählt', hint: '3 kurze Einheiten', got: live.filter((t) => t.mini).length >= 3 },
    { id: 'team', glyph: '♥', title: 'Turm-Team', hint: 'Beide trainieren in derselben Woche', got: team },
    { id: 'ten', glyph: '10', title: '10 Einheiten', hint: '10 Einheiten insgesamt', got: total >= 10 },
    { id: 'month', glyph: '★', title: 'Monatsziel', hint: `${goal} Einheiten in einem Monat`, got: [...months.values()].some((c) => c >= goal) },
    { id: 'harder', glyph: '▲', title: 'Eine Stufe höher', hint: 'Bei einer Übung „Schwerer“ wählen', got: levels.some((l) => l.person === person && l.level === 1) },
    { id: 'streak4', glyph: '4', title: '4 Wochen am Stück', hint: `4 Wochen in Folge je ${perWeek} Einheiten`, got: bestStreak(ticks, person, perWeek, now) >= 4 },
    { id: 'quarter', glyph: '25', title: '25 Einheiten', hint: '25 Einheiten insgesamt', got: total >= 25 },
    { id: 'fifty', glyph: '50', title: '50 Einheiten', hint: '50 Einheiten insgesamt', got: total >= 50 },
    { id: 'hundred', glyph: '100', title: '100 Einheiten', hint: '100 Einheiten insgesamt', got: total >= 100 },
  ];
}
