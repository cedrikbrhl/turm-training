// Turm-Training: reine Logik ohne Browser (getestet in test/logic.test.js).

/** @typedef {{id:string, person:'cedrik'|'laura', unit:'A'|'B', mini:boolean, date:string, at:string, deleted?:boolean}} Tick */

/** Zwei Strichlisten vereinigen. Gleiche id: gelöscht gewinnt, sonst bleibt der Strich. */
export function mergeTicks(a, b) {
  const map = new Map();
  for (const tick of [...a, ...b]) {
    const old = map.get(tick.id);
    // Löschen gewinnt; sonst gewinnt die Fassung mit nachgetragener Einschätzung (feel).
    if (!old || (tick.deleted && !old.deleted) || (!old.deleted && !tick.deleted && tick.feel != null && old.feel == null)) map.set(tick.id, tick);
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

/** Neuer Strich für eine Person; `day` (JJJJ-MM-TT) trägt einen vergangenen Tag nach, alles andere zählt für heute. */
export function newTick(person, unit, mini, now = new Date(), day = null) {
  const today = localDate(now);
  let when = now;
  if (/^\d{4}-\d{2}-\d{2}$/.test(day || '') && day < today) {
    const [y, m, d] = day.split('-').map(Number);
    when = new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds());
  }
  return { id: randomId(), person, unit, mini: Boolean(mini), date: localDate(when), at: when.toISOString() };
}

/* ---------- Version 2: Stufen, Wochen, Serie, Abzeichen ---------- */

/** @typedef {{id:string, person:string, key:string, level:-1|0|1, at:string}} Level */

/** Höchste je erreichte Stufe eines Eintrags; `peak` steht nur dabei, wenn sie über der jetzigen liegt. */
export const peakOf = (l) => Math.max(l.level, l.peak ?? l.level);

/** Stufen zusammenführen: je id gewinnt der neueste Eintrag, die höchste je erreichte Stufe (peak) bleibt gemerkt. */
export function mergeLevels(a, b) {
  const map = new Map();
  for (const l of [...a, ...b]) {
    const old = map.get(l.id);
    const { peak: _, ...rec } = !old || l.at > old.at ? l : old;
    const peak = old ? Math.max(peakOf(l), peakOf(old)) : peakOf(l);
    map.set(l.id, peak > rec.level ? { ...rec, peak } : rec);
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

const monthOf = (day) => day.slice(0, 7);

/**
 * Serie mit Joker: Wochen in Folge mit Wochenziel. Pro Kalendermonat darf eine Woche fehlen (Krankheit, Urlaub);
 * der Joker hält die Serie, zählt aber nicht mit. Die laufende Woche zählt mit, wenn sie schon geschafft ist; sonst bricht sie nichts ab.
 */
function chain(ticks, person, perWeek, now) {
  const live = liveTicks(ticks, person);
  if (!live.length) return { weeks: 0, jokers: [] };
  const counts = weekCounts(ticks, person);
  const first = monday(live.map((t) => t.date).sort()[0]);
  const ok = (day) => (counts.get(weekKey(day)) || 0) >= perWeek;
  let day = monday(localDate(now));
  let weeks = ok(day) ? 1 : 0;
  const jokers = [], used = new Set();
  let pending = null;
  for (day = minusWeek(day); day >= first; day = minusWeek(day)) {
    if (ok(day)) { weeks++; if (pending) { jokers.push(pending); pending = null; } continue; }
    if (pending || used.has(monthOf(day))) break;
    pending = day; used.add(monthOf(day));
  }
  return { weeks, jokers };
}

/** Wochen in Folge mit Wochenziel (Joker eingerechnet, siehe chain). */
export function streak(ticks, person, perWeek, now = new Date()) {
  return chain(ticks, person, perWeek, now).weeks;
}

/** Ist der Joker im laufenden Monat schon verbraucht? */
export function jokerUsed(ticks, person, perWeek, now = new Date()) {
  const m = monthOf(localDate(now));
  return chain(ticks, person, perWeek, now).jokers.some((d) => monthOf(d) === m);
}

/** Längste Serie seit dem ersten Strich (mit denselben Joker-Regeln, von alt nach neu gezählt). */
export function bestStreak(ticks, person, perWeek, now = new Date()) {
  const live = liveTicks(ticks, person);
  if (!live.length) return 0;
  const counts = weekCounts(ticks, person);
  const ok = (day) => (counts.get(weekKey(day)) || 0) >= perWeek;
  const weeks = [];
  for (let day = monday(localDate(now)), first = monday(live.map((t) => t.date).sort()[0]); day >= first; day = minusWeek(day)) weeks.unshift(day);
  let best = 0, run = 0, pending = false, used = new Set();
  for (const day of weeks) {
    if (ok(day)) { run++; pending = false; best = Math.max(best, run); continue; }
    if (run && !pending && !used.has(monthOf(day))) { pending = true; used.add(monthOf(day)); continue; }
    run = 0; pending = false; used = new Set();
  }
  return best;
}

/**
 * Automatische Stufe nach der Einschätzung je Übung (feel = { A1: 1, A2: 0, … }; 1 zu leicht, 0 passt, -1 zu schwer).
 * Einmal „zu schwer“ → sofort eine Stufe leichter. „Zu leicht“ → eine Stufe schwerer, wenn schon die letzte Einschätzung
 * dieser Übung seit der letzten Stufenänderung „zu leicht“ war (also zweimal hintereinander auf derselben Stufe).
 * `ticks` ohne die gerade bewertete Einheit übergeben.
 */
export function nextLevel(ticks, levels, person, unit, key, rating, max, min = -1) {
  const cur = levelOf(levels, person, key);
  if (rating === -1) return Math.max(min, cur - 1);
  if (rating !== 1) return cur;
  const rec = levels.find((l) => l.id === `${person}:${key}`);
  const since = rec?.at || '';
  const rated = liveTicks(ticks, person).filter((t) => t.unit === unit && !t.mini && t.feel && typeof t.feel === 'object' && t.feel[key] != null && t.at > since);
  // Nach einer langen Pause leichter gestellt: ein „zu leicht“ reicht, um zurückzugehen.
  if (rec?.ease && !rated.length) return Math.min(max, cur + 1);
  return rated.at(-1)?.feel[key] === 1 ? Math.min(max, cur + 1) : cur;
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
    { id: 'team', glyph: '♥', title: 'Team', hint: 'Beide trainieren in derselben Woche', got: team },
    { id: 'ten', glyph: '10', title: '10 Einheiten', hint: '10 Einheiten insgesamt', got: total >= 10 },
    { id: 'month', glyph: '★', title: 'Monatsziel', hint: `${goal} Einheiten in einem Monat`, got: [...months.values()].some((c) => c >= goal) },
    { id: 'harder', glyph: '▲', title: 'Eine Stufe höher', hint: 'Eine Übung über „Normal“ hinaus steigern', got: levels.some((l) => l.person === person && peakOf(l) >= 1) },
    { id: 'streak4', glyph: '4', title: '4 Wochen am Stück', hint: `4 Wochen in Folge je ${perWeek} Einheiten`, got: bestStreak(ticks, person, perWeek, now) >= 4 },
    { id: 'quarter', glyph: '25', title: '25 Einheiten', hint: '25 Einheiten insgesamt', got: total >= 25 },
    { id: 'fifty', glyph: '50', title: '50 Einheiten', hint: '50 Einheiten insgesamt', got: total >= 50 },
    { id: 'hundred', glyph: '100', title: '100 Einheiten', hint: '100 Einheiten insgesamt', got: total >= 100 },
  ];
}

// Tage seit dem letzten Training, wenn es länger als `days` her ist; sonst 0 (auch ohne jedes Training).
export function longBreak(ticks, person, today, days = 14) {
  const last = liveTicks(ticks, person).map((t) => t.date).sort().at(-1);
  if (!last) return 0;
  const gap = Math.round((Date.parse(today + 'T12:00:00Z') - Date.parse(last + 'T12:00:00Z')) / 86400000);
  return gap > days ? gap : 0;
}

/** Ein entfernter Strich, der zurückkommt: gleicher Tag, neue Kennung. Unter der alten bliebe er auf allen Geräten gelöscht. */
export const restored = (tick) => ({ ...tick, id: randomId(), deleted: undefined });
