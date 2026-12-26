// Duo (früher Turm-Training, seit 22.12.2026 umbenannt; Adresse und Speichernamen bleiben): Oberfläche. Logik in logic.js, Abgleich in sync.js, Pläne in plans.js, Figuren in figures.js.
import { PLANS, PEOPLE } from './plans.js?v=2-24';
import { mergeTicks, liveTicks, byMonth, nextUnit, localDate, newTick, mergeLevels, levelOf, weekKey, weekCount, monthCount, streak, bestStreak, jokerUsed, nextLevel, longBreak, badges, restored } from './logic.js?v=2-24';
import { createSync, readLinkToken } from './sync.js?v=2-24';
import { figureSvg, figureTempo, drawFigures } from './figures.js?v=2-24';
import { vonUnten } from './blatt.js?v=2-24';
import { leisteWischen } from './leiste.js?v=2-24';
import { stepTarget, maxLevel, buildSteps, warmupSeconds, warmupMoves, warmFig, roundsDone, nextWork, ROUNDS } from './run.js?v=2-24';

const CODE = '0910'; // Sichtschutz, kein echter Schutz (Cedrik, 21.12.2026)
const KEY = { ok: 'tt-ok', me: 'tt-me', ticks: 'tt-ticks', levels: 'tt-levels', token: 'tt-token', dirty: 'tt-dirty', last: 'tt-last', run: 'tt-run', ask: 'tt-ask', brk: 'tt-break' };
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};
const readList = (k) => { try { const v = JSON.parse(store.get(k) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  view: 'heute',
  me: [store.get(KEY.me), store.get('tt-person')].find((p) => PEOPLE.includes(p)) || null,
  look: null, // wessen Plan oder Fortschritt gerade gezeigt wird
  ticks: readList(KEY.ticks),
  levels: readList(KEY.levels),
  unit: null,
  day: 'heute', // für welchen Tag „Ohne App trainiert?“ zählt: heute, gestern oder anders
  dayDate: null, // gewähltes Datum bei „anders“
  month: null, // Monat im Fortschritt (JJJJ-MM), null = laufender
  run: null, // laufende Einheit: { person, unit, date, step, end, total }
  open: new Set(), // aufgeklappte Übungen
  enter: false, // nächster Schritt gleitet herein
  fresh: null, // id des eben gesetzten Strichs (zeichnet sich ein)
  rev: 0,
  sync: { busy: false, error: null },
};
const root = document.getElementById('app');

const other = (p) => (p === 'cedrik' ? 'laura' : 'cedrik');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const monthLong = (d = new Date()) => d.toLocaleDateString('de-DE', { month: 'long' });
const dayBack = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return localDate(d); };
const dayShort = (date) => { const [, m, d] = date.split('-'); return `${Number(d)}.${Number(m)}.`; };
const badgeOpts = (p) => ({ goal: PLANS[p].goal, perWeek: PLANS[p].perWeek, other: other(p) });
function save() { store.set(KEY.ticks, JSON.stringify(state.ticks)); store.set(KEY.levels, JSON.stringify(state.levels)); }

/* ---------- Symbole ---------- */
const I = {
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5Z" fill="currentColor" stroke="none"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  warm: '<svg viewBox="0 0 24 24"><path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.6 1 2.5 2 3 0-3 0-6 1-8.5Z"/></svg>',
  swap: '<svg viewBox="0 0 24 24"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
};

// Leiste unten im Stil der iPhone-Apps: Umriss, gewählt gefüllt.
const TAB = {
  heute: ['<path d="M9.5 12h5M2.3 10.2v3.6M21.7 10.2v3.6"/><rect x="5" y="6" width="4.5" height="12" rx="1.6"/><rect x="14.5" y="6" width="4.5" height="12" rx="1.6"/>',
    '<path d="M9.5 12h5M2.3 10.2v3.6M21.7 10.2v3.6"/><rect class="f" x="5" y="6" width="4.5" height="12" rx="1.6"/><rect class="f" x="14.5" y="6" width="4.5" height="12" rx="1.6"/>'],
  plan: ['<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9.5 3h5v2.5h-5zM9 10h6M9 14h6M9 18h3"/>',
    '<rect class="f" x="5" y="4" width="14" height="17" rx="3"/><path class="cut" d="M9 10h6M9 14h6M9 18h3"/><path class="f" d="M9.5 2.5h5v3h-5z"/>'],
  fort: ['<rect x="4" y="12" width="4" height="8" rx="1.3"/><rect x="10" y="7" width="4" height="13" rx="1.3"/><rect x="16" y="3.5" width="4" height="16.5" rx="1.3"/>',
    '<rect class="f" x="4" y="12" width="3" height="8" rx="1"/><rect class="f" x="10.5" y="7" width="3" height="13" rx="1"/><rect class="f" x="17" y="3.5" width="3" height="16.5" rx="1"/>'],
  mehr: ['<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3.2"/><path d="M6.3 18.6c1.3-2.3 3.4-3.4 5.7-3.4s4.4 1.1 5.7 3.4"/>',
    '<circle class="f" cx="12" cy="12" r="9.6"/><circle class="cut-f" cx="12" cy="10" r="3.2"/><path class="cut-f" d="M6.6 19c1.3-2.4 3.2-3.6 5.4-3.6s4.1 1.2 5.4 3.6A9 9 0 0 1 12 21a9 9 0 0 1-5.4-2Z"/>'],
};

/* ---------- Bausteine ---------- */
// Strichliste wie auf Papier: vier Striche und ein Querstrich. Blasse Striche zeigen, was zum Ziel fehlt.
function tally(list, goal, cls = '') {
  const n = Math.max(list.length, goal);
  const groups = Math.max(1, Math.ceil(n / 5));
  const jit = (i, k) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1 - 0.5;
  let paths = '';
  for (let i = 0; i < n; i++) {
    const g = Math.floor(i / 5), j = i % 5, x0 = g * 42;
    const t = list[i];
    const short = !!t?.mini; // kurze Version = kürzerer Strich
    const d = j < 4
      ? `M${(x0 + 6 + j * 7.5 + jit(i, 1) * 2).toFixed(1)} ${((short ? 18 : 5) + jit(i, 2) * 3).toFixed(1)}L${(x0 + 6 + j * 7.5 + jit(i, 3) * 2.5).toFixed(1)} ${(35 + jit(i, 4) * 3).toFixed(1)}`
      : `M${(x0 + (short ? 8 : 0) + jit(i, 5) * 2).toFixed(1)} ${((short ? 26 : 30) + jit(i, 6) * 2).toFixed(1)}L${(x0 + (short ? 26 : 34) + jit(i, 7) * 2).toFixed(1)} ${((short ? 14 : 10) + jit(i, 8) * 2).toFixed(1)}`;
    const c = !t ? 'ghost' : t.mini ? 'mini' : '';
    paths += `<path class="st ${c}${t && t.id === state.fresh ? ' fresh' : ''}" d="${d}" pathLength="1"/>`;
  }
  return `<svg class="tally ${cls}" viewBox="-3 0 ${groups * 42 + 2} 40" aria-hidden="true">${paths}</svg>`;
}

function weekDots(p) {
  const goal = PLANS[p].perWeek;
  const n = weekCount(state.ticks, p);
  const dots = Array.from({ length: Math.max(goal, n) }, (_, i) => `<i class="${i < n ? 'on' : ''}${i >= goal ? ' extra' : ''}"></i>`).join('');
  return `<span class="dots" role="img" aria-label="${n} von ${goal} Einheiten diese Woche">${dots}</span>`;
}

function monthTicks(p) { const m = localDate(new Date()).slice(0, 7); return liveTicks(state.ticks, p).filter((t) => t.date.startsWith(m)); }

function coin(b, big = false) {
  return `<span class="coin${b.got ? ' got' : ''}${big ? ' big' : ''}" aria-hidden="true">${esc(b.glyph)}</span>`;
}

/* ---------- Ansichten ---------- */
function lockView(wrong = false) {
  return `<main class="lock"><form data-form="lock" class="${wrong ? 'shake' : ''}">
<img src="duo-180.png" alt="" width="88" height="88" class="lock-icon">
<h1>Duo</h1>
<input class="sr" type="text" name="user" value="Duo" autocomplete="username" tabindex="-1" aria-hidden="true" readonly>
<label for="code">Kennwort</label>
<input id="code" type="password" name="code" inputmode="numeric" pattern="[0-9]*" autocomplete="current-password" maxlength="${CODE.length}" autofocus>
${wrong ? '<p class="small lock-hint" role="alert">Das war nicht richtig. Noch mal?</p>' : ''}
</form></main>`;
}

function whoView() {
  return `<main class="who"><h1>Wer trainiert hier?</h1>
${PEOPLE.map((p) => `<button class="who-btn p-${p}" data-act="me" data-p="${p}"><span class="avatar">${PLANS[p].name[0]}</span>${PLANS[p].name}</button>`).join('')}</main>`;
}

function exerciseCard(p, u, e, i, { editable }) {
  const key = `${u}${i + 1}`;
  const lvl = levelOf(state.levels, p, key);
  const target = stepTarget(e, lvl);
  return `<li class="ex${lvl >= 1 ? ' up' : lvl === -1 ? ' down' : ''}">
<div class="ex-fig">${figureSvg(e.fig, { label: `Figur: ${e.name}` })}${helpBtn(p, u, i)}</div>
<div class="ex-body">
<h3><span class="n">${i + 1}</span>${esc(e.name)}</h3>
<p class="target">${esc(target)}${newLevel(p, u, key) ? '<span class="new-lv">Neue Stufe</span>' : ''}</p>
${stepper(key, e, lvl, editable)}
</div>
</li>`;
}

/** Fenster von unten zeigen: geht weich auf und zu, lässt sich überall herunterziehen (24.12.2026). `gewaehlt(wert)`: getippter Knopf (data-sheet) oder null. */
function zeigeFenster(el, gewaehlt = () => {}) {
  document.body.append(el);
  const blatt = el.querySelector('.sheet');
  let zu = false;
  const schliesse = (wert = null) => {
    if (zu) return;
    zu = true;
    el.inert = true; el.classList.add('geht'); // die Seite dahinter ist sofort bedienbar
    fenster.zu(() => { fenster.weg(); el.remove(); });
    gewaehlt(wert);
  };
  const fenster = vonUnten(blatt, { schliesse });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-sheet]'); if (e.target === el || b) schliesse(b?.dataset.sheet); });
  fenster.auf();
  el.querySelector('[data-sheet]').focus({ preventScroll: true });
}

const helpBtn = (p, u, i) => `<button class="help" data-act="help" data-p="${p}" data-u="${u}" data-i="${i}" aria-label="Hilfe: ${esc(PLANS[p].units[u].exercises[i].name)}">?</button>`;

function helpSheet(p, u, i) {
  const e = PLANS[p].units[u].exercises[i];
  const cur = levelOf(state.levels, p, `${u}${i + 1}`);
  const el = document.createElement('div');
  el.className = `sheet-bg p-${p}`;
  el.innerHTML = `<div class="sheet help-sheet" role="dialog" aria-modal="true" aria-labelledby="sh-t">
<div class="help-fig">${figureSvg(e.fig, { label: `Figur: ${e.name}` })}</div>
<h2 id="sh-t">${esc(e.name)}</h2><p class="help-how">${esc(e.how)}</p>
<dl>${Array.from({ length: maxLevel(e) + 2 }, (_, k) => k - 1).map((l) => `<div${l === cur ? ' class="cur"' : ''}><dt>Stufe ${l + 2}</dt><dd>${esc(stepTarget(e, l))}</dd></div>`).join('')}</dl>
<button class="go" data-sheet="ok">Alles klar</button></div>`;
  zeigeFenster(el);
}

// Mitmach-Karte: Ring ums Bild zeigt die Woche, darunter ein Satz, wie es gerade steht.
function buddyCard(o) {
  const op = PLANS[o], goal = op.perWeek, n = weekCount(state.ticks, o);
  const today = localDate(new Date());
  const mine = liveTicks(state.ticks, o).map((t) => t.date).sort();
  const last = mine[mine.length - 1];
  const days = last ? Math.round((new Date(`${today}T12:00`) - new Date(`${last}T12:00`)) / 864e5) : null;
  const when = days === null ? '' : days === 1 ? 'gestern' : days < 14 ? `vor ${days} Tagen` : `am ${dayShort(last)}`;
  const status = days === 0 ? 'Hat heute trainiert'
    : n >= goal ? 'Wochenziel geschafft'
    : `Noch ${goal - n} ${goal - n === 1 ? 'Einheit' : 'Einheiten'} diese Woche${when ? `, zuletzt ${when}` : ''}`;
  const frac = Math.min(1, n / goal);
  const team = monthCount(state.ticks, o) + monthCount(state.ticks, other(o));
  return `<button class="buddy p-${o}${n >= goal ? ' full' : ''}" data-act="look" data-p="${o}" aria-label="${op.name}: ${n} von ${goal} diese Woche. ${status}. ${monthCount(state.ticks, o)} im ${monthLong()}. Ihr zwei: ${team}">
<span class="buddy-ava"><svg viewBox="0 0 56 56" aria-hidden="true"><circle class="trk" cx="28" cy="28" r="25"/>${frac ? `<circle class="arc" cx="28" cy="28" r="25" pathLength="1" style="stroke-dashoffset:${(1 - frac).toFixed(3)}"/>` : ''}</svg><span class="avatar">${op.name[0]}</span></span>
<span class="buddy-text"><b>${op.name}</b><span>${status}</span></span>
<span class="buddy-week"><b>${monthCount(state.ticks, o)}</b>im ${monthLong()}</span>
<span class="buddy-team">Ihr zwei im ${monthLong()}: <b>${team} ${team === 1 ? 'Strich' : 'Striche'}</b></span>
</button>`;
}

function todayView() {
  if (state.run) return runView();
  const me = state.me, p = PLANS[me];
  const next = nextUnit(state.ticks, me);
  const u = state.unit || next;
  const unit = p.units[u];
  const sub = unit.title.split(' · ')[1];
  const month = monthTicks(me);
  const today = liveTicks(state.ticks, me).filter((x) => x.date === localDate(new Date()));
  const o = other(me);
  return `${rateCard(me)}${breakCard(me)}<section class="hero">
<div class="hero-letter" aria-hidden="true">${u}</div>
<div class="hero-top"><span class="tag">${u === next ? 'Heute dran' : 'Selbst gewählt'}</span>
<button class="swap" data-act="swap">${I.swap}Lieber ${u === 'A' ? 'B' : 'A'}</button></div>
<h1>Einheit ${u}${sub ? `<span>${esc(sub)}</span>` : ''}</h1>
<p class="hero-meta">${unit.exercises.length} Übungen, ${p.minutes} Minuten</p>
<div class="hero-tally">${tally(month, p.goal)}<p><b>${month.length}</b> von ${p.goal}<br>im ${monthLong()}</p></div>
<div class="hero-week">Diese Woche ${weekDots(me)}</div>
</section>
${today.length ? `<p class="done-today">Heute schon geschafft: ${today.map((x) => `Einheit ${x.unit}${x.mini ? ' kurz' : ''}`).join(' und ')}</p>` : ''}
<button class="go big start" data-act="start">${I.play}Training starten</button>
<ol class="preview">${unit.exercises.map((e) => `<li><span class="pv-fig">${figureSvg(e.fig, { still: true, label: `Figur: ${e.name}` })}</span><span>${esc(e.name)}</span></li>`).join('')}</ol>
<section class="finish card">
<h2>Ohne App trainiert?</h2>
${dayPick()}
<div class="row two"><button class="quiet" data-act="done" data-mini="0">Einheit ${u} abhaken</button><button class="quiet" data-act="done" data-mini="1">Kurze Version</button></div>
</section>
${buddyCard(o)}`;
}

// Für welchen Tag der Strich zählt.
function pickedDay() { return state.day === 'gestern' ? dayBack(1) : state.day === 'anders' ? state.dayDate || dayBack(2) : localDate(new Date()); }
function dayPick() {
  const chip = (id, label) => `<button type="button" data-act="day" data-v="${id}" aria-pressed="${state.day === id}">${label}</button>`;
  return `<div class="seg day-pick" role="group" aria-label="Tag">${chip('heute', 'Heute')}${chip('gestern', 'Gestern')}${chip('anders', 'Anderer Tag')}</div>
${state.day === 'anders' ? `<input class="day-date" type="date" name="day" aria-label="Datum" max="${localDate(new Date())}" value="${pickedDay()}">` : ''}`;
}

/* ---------- Stufen: Regler, „Neue Stufe“, Einschätzung nach der Einheit ---------- */
function stepper(key, e, lvl, editable) {
  const max = maxLevel(e);
  const dots = Array.from({ length: max + 2 }, (_, k) => `<i class="${k <= lvl + 1 ? 'on' : ''}"></i>`).join('');
  const btn = (v, label, sign, off) => `<button type="button" data-act="level" data-key="${key}" data-v="${v}" aria-label="${label}" ${off ? 'disabled' : ''}>${sign}</button>`;
  return `<div class="stepper${editable ? '' : ' ro'}" role="group" aria-label="Stufe für ${esc(e.name)}">${editable ? btn(lvl - 1, 'Leichter', '−', lvl <= -1) : ''}
<span class="lv"><b>Stufe ${lvl + 2} von ${max + 2}</b><span class="lv-dots" aria-hidden="true">${dots}</span></span>${editable ? btn(lvl + 1, 'Schwerer', '+', lvl >= max) : ''}</div>`;
}
// Von der App umgestellt und seitdem noch nicht trainiert.
function newLevel(person, unit, key) {
  const rec = state.levels.find((l) => l.id === `${person}:${key}`);
  return !!rec?.auto && !liveTicks(state.ticks, person).some((t) => t.unit === unit && t.at > rec.at);
}
// Länger als zwei Wochen nicht trainiert: einmal fragen, ob alles eine Stufe leichter soll.
function breakInfo(me) {
  const days = longBreak(state.ticks, me, localDate(new Date()));
  const last = liveTicks(state.ticks, me).map((t) => t.date).sort().at(-1);
  return days && store.get(KEY.brk) !== last ? { days, last } : null;
}
function breakCard(me) {
  const b = breakInfo(me);
  if (!b || rateTick(me)) return '';
  return `<section class="card brk p-${me}"><h2>${b.days} Tage Pause</h2><p>Heute alles eine Stufe leichter?</p>
<div class="row two"><button class="quiet" data-act="brkno">Nein</button><button class="go" data-act="brkyes">Ja, leichter</button></div></section>`;
}
function breakDone(ease) {
  const me = state.me, b = breakInfo(me);
  if (!b) return;
  store.set(KEY.brk, b.last);
  if (ease) {
    const at = new Date().toISOString();
    const recs = [];
    for (const [u, unit] of Object.entries(PLANS[me].units)) unit.exercises.forEach((e, i) => {
      const key = `${u}${i + 1}`, cur = levelOf(state.levels, me, key);
      if (cur > -1) recs.push({ id: `${me}:${key}`, person: me, key, level: cur - 1, at, auto: true, ease: true });
    });
    if (recs.length) { state.levels = mergeLevels(state.levels, recs); changed(); }
    toast(recs.length ? 'Alles eine Stufe leichter' : 'Schon auf der leichtesten Stufe');
  }
  render();
}
const RATE = [[1, 'Zu leicht'], [0, 'Passt'], [-1, 'Zu schwer']];
function rateTick(me) {
  const id = store.get(KEY.ask);
  return id ? liveTicks(state.ticks, me).find((x) => x.id === id && x.feel == null) : null;
}
function rateCard(me) {
  const t = rateTick(me);
  if (!t) return '';
  const pick = state.rate || {};
  const rows = PLANS[me].units[t.unit].exercises.map((e, i) => {
    const key = `${t.unit}${i + 1}`, cur = pick[key] ?? 0;
    return `<li><span>${esc(e.name)}</span><div class="seg" role="group" aria-label="${esc(e.name)}">${RATE.map(([v, label]) => `<button type="button" data-act="rate" data-key="${key}" data-v="${v}" aria-pressed="${cur === v}">${label}</button>`).join('')}</div></li>`;
  }).join('');
  return `<section class="card rate p-${me}"><h2>Wie war Einheit ${t.unit}?</h2><ul class="rate-list">${rows}</ul>
<button class="go" data-act="ratedone">Fertig</button></section>`;
}
function rateDone() {
  const me = state.me, t = rateTick(me);
  store.set(KEY.ask, null);
  const pick = state.rate || {};
  state.rate = null;
  if (!t) { render(); return; }
  const ex = PLANS[me].units[t.unit].exercises;
  const feel = Object.fromEntries(ex.map((e, i) => [`${t.unit}${i + 1}`, pick[`${t.unit}${i + 1}`] ?? 0]));
  const at = new Date().toISOString();
  const moves = ex.map((e, i) => {
    const key = `${t.unit}${i + 1}`, from = levelOf(state.levels, me, key);
    const to = nextLevel(state.ticks, state.levels, me, t.unit, key, feel[key], maxLevel(e));
    return { e, key, from, to };
  }).filter((m) => m.to !== m.from);
  const before = badges(state.ticks, state.levels, me, badgeOpts(me));
  state.ticks = mergeTicks(state.ticks, [{ ...t, feel }]);
  if (moves.length) state.levels = mergeLevels(state.levels, moves.map((m) => ({ id: `${me}:${m.key}`, person: me, key: m.key, level: m.to, at, auto: true })));
  changed();
  toast(!moves.length ? 'Gemerkt' : moves.length === 1 ? `${moves[0].e.name}: jetzt ${moves[0].to > moves[0].from ? 'schwerer' : 'leichter'}` : `${moves.length} Übungen angepasst`);
  const fresh = badges(state.ticks, state.levels, me, badgeOpts(me)).filter((b, i) => b.got && !before[i].got);
  if (fresh.length) { confetti(); celebrate(fresh); }
}

/* ---------- Training Schritt für Schritt ---------- */
function ring(r, label) {
  const left = r.end ? Math.max(0, Math.ceil((r.end - Date.now()) / 1000)) : r.total;
  const frac = r.end ? left / r.total : 1;
  return `<div class="ring${r.end ? ' on' : ''}" role="timer" aria-live="off" aria-label="${label}">
<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="trk" cx="60" cy="60" r="52"/><circle class="arc" cx="60" cy="60" r="52" pathLength="1" style="stroke-dashoffset:${(1 - frac).toFixed(4)}"/></svg>
<b class="ring-num">${left}</b><span>${label}</span></div>`;
}

function runView() {
  const r = state.run, p = PLANS[r.person], ex = p.units[r.unit].exercises;
  const steps = buildSteps(p, r.unit);
  const st = steps[r.step];
  const segs = steps.map((x, k) => (x.kind === 'pause' ? '' : `<i class="${k < r.step ? 'done' : k === r.step ? 'now' : ''}"></i>`)).join('');
  const nw = nextWork(steps, r.step);
  const teaser = (label) => {
    if (!nw) return `<div class="run-next"><span class="nx-label">${label}</span><b>Einheit ${r.unit} geschafft</b></div>`;
    if (nw.kind !== 'ex') return '';
    const e = ex[nw.i];
    return `<div class="run-next"><span class="nx-label">${label}</span><span class="nx-fig">${figureSvg(e.fig, { still: true, label: '' })}</span><b>${esc(e.name)}</b>${nw.round !== st.round && st.kind !== 'warm' ? `<small>Runde ${nw.round}</small>` : ''}</div>`;
  };
  const enter = state.enter ? (state.enter === 'back' ? ' enter back' : ' enter') : '';
  state.enter = false;
  const top = `<div class="run-top"><div class="segs" aria-hidden="true">${segs}</div><button class="run-x" data-act="runmenu" aria-label="Training beenden">${I.x}</button></div>`;

  if (st.kind === 'warm') {
    const moves = warmupMoves(p.warmup);
    return `<section class="run run-warm${enter}">${top}
<p class="run-where"><b>Aufwärmen</b><span>Einheit ${r.unit}</span></p>
<ul class="moves">${moves.map((m) => { const f = warmFig(m.name); return `<li>${f ? `<span class="mv-fig">${figureSvg(f, { label: `Figur: ${m.name}` })}</span>` : ''}<b>${m.n}</b><span>${esc(m.name)}</span></li>`; }).join('')}</ul>
${r.end ? ring(r, 'Sekunden') : `<button class="quiet ring-start" data-act="warmgo">${warmupSeconds(p.warmup) / 60 === 1 ? '1 Minute' : `${warmupSeconds(p.warmup) / 60} Minuten`} starten</button>`}
<button class="go glow big" data-act="next">${I.check}Aufgewärmt${GLOW}</button>
${teaser('Danach')}
</section>`;
  }
  if (st.kind === 'pause') {
    return `<section class="run run-pause${enter}">${top}
<p class="run-where"><b>Runde ${st.round} geschafft</b><span>noch ${ROUNDS - st.round}</span></p>
${ring(r, 'Pause')}
<div class="row two"><button class="quiet" data-act="plus">+15 s</button><button class="go glow" data-act="next">Weiter${GLOW}</button></div>
${teaser('Als Nächstes')}
</section>`;
  }
  const e = ex[st.i];
  const key = `${r.unit}${st.i + 1}`;
  const lvl = levelOf(state.levels, r.person, key);
  const target = stepTarget(e, lvl);
  const last = !nw;
  const beforePause = steps[r.step + 1]?.kind === 'pause';
  return `<section class="run run-ex${lvl >= 1 ? ' up' : ''}${enter}">${top}
<p class="run-where"><b>Runde ${st.round} von ${ROUNDS}</b><span>Übung ${st.i + 1} von ${ex.length}</span></p>
<div class="run-fig">${figureSvg(e.fig, { label: `Figur: ${e.name}` })}${helpBtn(r.person, r.unit, st.i)}</div>
<h1 class="run-name">${esc(e.name)}</h1>
<p class="run-target">${esc(target)}${newLevel(r.person, r.unit, key) ? '<span class="new-lv">Neue Stufe</span>' : ''}</p>
${e.fig === 'shouldertap' ? '<p class="run-side">Abwechselnd links und rechts</p>' : /\/Seite/.test(e.reps) ? '<p class="run-side">Erst links, dann rechts</p>' : ''}
${stepper(key, e, lvl, true)}
<button class="go glow${figureTempo(e.fig) === 'hold' ? ' glow-hold' : ''} big" data-act="next">${I.check}${last ? `Einheit ${r.unit} geschafft` : 'Geschafft'}${GLOW}</button>
${last ? '' : beforePause ? `<div class="run-next"><span class="nx-label">Danach</span><b>${p.pause[1]} s Pause</b></div>` : teaser('Danach')}
${r.step > 1 ? '<button class="back" data-act="back">Zurück</button>' : ''}
</section>`;
}

function chooser(view) {
  return `<div class="chooser" role="group" aria-label="Person">${[state.me, other(state.me)].map((p) => `<button class="p-${p}" data-act="look" data-p="${p}" data-stay="${view}" aria-pressed="${state.look === p}">${p === state.me ? 'Ich' : PLANS[p].name}</button>`).join('')}</div>`;
}

function planView() {
  const who = state.look, p = PLANS[who];
  const mine = who === state.me;
  return `${chooser('plan')}
<h1 class="title">${esc(p.title).replace('-', '\u2011')}</h1>
<ul class="facts"><li><b>${p.perWeek === 3 ? '3×' : '2–3×'}</b> pro Woche</li><li><b>${p.minutes}</b> Minuten</li><li><b>A und B</b> im Wechsel</li></ul>
<details class="warm"><summary>${I.warm}<span>So läuft eine Einheit</span>${I.chev}</summary><p><b>Aufwärmen</b> ${esc(p.warmup)}</p><p><b>Dann</b> ${esc(p.flow)}</p><p><b>Wenig Zeit?</b> ${esc(p.short)}</p><p><b>Steigern</b> ${esc(p.progress)}</p></details>
${['A', 'B'].map((u) => `<section class="unit"><h2><span class="letter">${u}</span>${esc(p.units[u].title.replace(/^Einheit [AB]( · )?/, '') || 'Einheit ' + u)}</h2>
<ol class="exs">${p.units[u].exercises.map((e, i) => exerciseCard(who, u, e, i, { editable: mine })).join('')}</ol></section>`).join('')}
`;
}

function weeksStrip(p) {
  const now = new Date();
  const goal = PLANS[p].perWeek;
  const cols = [];
  for (let i = 7; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i * 7, 12);
    const key = weekKey(localDate(d));
    const n = liveTicks(state.ticks, p).filter((t) => weekKey(t.date) === key).length;
    const blocks = Array.from({ length: Math.min(n, 5) }, () => '<i></i>').join('');
    cols.push(`<div class="wk${n >= goal ? ' full' : ''}${i === 0 ? ' now' : ''}"><div class="stack" style="--goal:${goal}">${blocks}</div><span>${i === 0 ? 'jetzt' : `${i === 7 ? 'KW ' : ''}${Number(key.slice(-2))}`}</span></div>`);
  }
  return `<div class="weeks" role="img" aria-label="Einheiten pro Woche, letzte 8 Wochen">${cols.join('')}</div>`;
}

// Wo jede Übung gerade steht und seit wann.
function levelsCard(who) {
  const units = Object.entries(PLANS[who].units);
  return `<section class="card lv-card p-${who}"><h2>Stufen</h2>${units.map(([u, unit]) => `<h3>Einheit ${u}</h3><ul class="lv-list">${unit.exercises.map((e, i) => {
    const key = `${u}${i + 1}`, lvl = levelOf(state.levels, who, key), max = maxLevel(e);
    const rec = state.levels.find((l) => l.id === `${who}:${key}`);
    const dots = Array.from({ length: max + 2 }, (_, k) => `<i class="${k <= lvl + 1 ? 'on' : ''}"></i>`).join('');
    return `<li><span class="lv-name">${esc(e.name)}<small>${esc(stepTarget(e, lvl))}</small></span><span class="lv-at"><b>Stufe ${lvl + 2}</b><span class="lv-dots" aria-hidden="true">${dots}</span>${rec ? `<small>seit ${dayShort(localDate(new Date(rec.at)))}</small>` : ''}</span></li>`;
  }).join('')}</ul>`).join('')}</section>`;
}

function progressView() {
  const who = state.look, p = PLANS[who];
  const mine = who === state.me;
  const months = byMonth(state.ticks, who).filter((m) => m.month <= localDate(new Date()).slice(0, 7)); // neuester zuerst
  const at = Math.max(0, months.findIndex((m) => m.month === state.month));
  const month = months[at].ticks;
  const [my, mm] = months[at].month.split('-').map(Number);
  const mName = `${monthLong(new Date(my, mm - 1, 1))}${my === new Date().getFullYear() ? '' : ` ${my}`}`;
  const go = (k, label, cls) => `<button type="button" class="${cls}" data-act="month" data-v="${months[k]?.month || ''}" aria-label="${label}" ${months[k] ? '' : 'disabled'}>${I.chev}</button>`;
  const s = streak(state.ticks, who, p.perWeek);
  const best = bestStreak(state.ticks, who, p.perWeek);
  const left = Math.max(0, p.perWeek - weekCount(state.ticks, who));
  const list = badges(state.ticks, state.levels, who, badgeOpts(who));
  const got = list.filter((b) => b.got).length;
  const together = monthCount(state.ticks, 'cedrik') + monthCount(state.ticks, 'laura');
  const cm = monthCount(state.ticks, 'cedrik');
  return `${chooser('fort')}
<section class="card p-${who}">
<h2>${mine ? 'Dein' : `${p.name}s`} ${mName}${months.length > 1 ? `<span class="month-nav">${go(at + 1, 'Früherer Monat', 'prev')}${go(at - 1, 'Späterer Monat', 'next')}</span>` : ''}</h2>
<div class="big-tally">${tally(month, p.goal, 'large')}</div>
<p class="count"><b>${month.length}</b> von ${p.goal}${month.length >= p.goal ? ' – Ziel geschafft!' : ''}</p>
${month.length ? `<div class="entries">${month.slice().reverse().map((t) => mine
    ? `<button class="entry${t.mini ? ' mini' : ''}" data-act="untick" data-id="${esc(t.id)}" aria-label="Einheit ${t.unit} am ${dayShort(t.date)} entfernen">${t.unit}<small>${dayShort(t.date)}</small></button>`
    : `<span class="entry${t.mini ? ' mini' : ''}">${t.unit}<small>${dayShort(t.date)}</small></span>`).join('')}</div>` : ''}
</section>
<section class="card p-${who}">
<h2>Serie<span class="joker${jokerUsed(state.ticks, who, p.perWeek) ? ' used' : ''}">Joker ${jokerUsed(state.ticks, who, p.perWeek) ? 'genutzt' : 'frei'}</span></h2>
<p class="streak"><b>${s}</b> ${s === 1 ? 'Woche' : 'Wochen'} am Stück mit ${p.perWeek} Einheiten</p>
<p class="small">${left > 0 ? `Diese Woche ${left === 1 ? 'fehlt noch 1 Einheit' : `fehlen noch ${left} Einheiten`}.` : 'Wochenziel geschafft.'}${best > s ? ` Bisher am längsten: ${best} Wochen.` : ''}</p>
${weeksStrip(who)}
</section>
${levelsCard(who)}
<section class="card p-${who}">
<h2>Abzeichen <span class="muted">${got} von ${list.length}</span></h2>
<ul class="badges">${list.map((b) => `<li class="${b.got ? 'got' : ''}">${coin(b)}<b>${esc(b.title)}</b><small>${esc(b.hint)}</small></li>`).join('')}</ul>
</section>
<section class="card team">
<h2>Zusammen im ${monthLong()}</h2>
<p class="count"><b>${together}</b> Einheiten</p>
<div class="split" role="img" aria-label="Cedrik ${cm}, Laura ${together - cm}"><i class="p-cedrik" style="flex:${cm || 0.0001}"></i><i class="p-laura" style="flex:${together - cm || 0.0001}"></i></div>
<p class="legend"><span class="p-cedrik">Cedrik ${cm}</span><span class="p-laura">Laura ${together - cm}</span></p>
</section>`;
}

function moreView() {
  const token = store.get(KEY.token);
  const last = store.get(KEY.last);
  const err = state.sync.error;
  let status;
  if (!token) status = '<p class="status warn"><b>Abgleich fehlt.</b> Die Striche liegen nur auf diesem Gerät.</p>';
  else if (state.sync.busy) status = '<p class="status">Gleicht gerade ab …</p>';
  else if (err) status = `<p class="status warn"><b>${err.kind === 'offline' ? 'Gerade kein Netz.' : err.kind === 'auth' ? 'Der Schlüssel klappt nicht.' : 'Abgleich hat nicht geklappt.'}</b> ${err.kind === 'auth' ? 'Bitte einen neuen einfügen.' : 'Es wird später nachgeschickt.'}</p>`;
  else status = `<p class="status ok"><b>Abgleich läuft.</b>${last ? ` Zuletzt ${new Date(last).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })} Uhr.` : ''}</p>`;
  return `<h1 class="title">Mehr</h1>
<section class="card"><h2>Du bist</h2>
<div class="chooser" role="group" aria-label="Du bist">${PEOPLE.map((p) => `<button class="p-${p}" data-act="me" data-p="${p}" aria-pressed="${state.me === p}">${PLANS[p].name}</button>`).join('')}</div></section>
<section class="card"><h2>Abgleich</h2>${status}
${token ? `<div class="row"><button class="quiet" data-act="syncnow">Jetzt abgleichen</button><button class="quiet" data-act="share">Gerät verbinden</button><button class="quiet" data-act="copykey">Schlüssel kopieren</button></div>` : ''}
<form data-form="token" class="field"><label for="tok">${token ? 'Neuen Schlüssel einfügen' : 'Schlüssel einfügen'}</label>
<input id="tok" type="password" name="token" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…">
<button class="go" type="submit">Speichern und abgleichen</button></form>
${token ? '<button class="quiet danger" data-act="forget">Schlüssel von diesem Gerät entfernen</button>' : ''}
<details class="warm"><summary><span>Schlüssel neu anlegen</span>${I.chev}</summary><ol class="steps">
<li>Auf GitHub <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">einen fein abgestuften Token anlegen</a>.</li>
<li>Repository access: <b>Only select repositories</b> → <b>turm-training-daten</b>.</li>
<li>Repository permissions: <b>Contents: Read and write</b>.</li>
<li>Token kopieren und hier einfügen.</li></ol></details>
</section>
<section class="card"><h2>App</h2><button class="quiet" data-act="reload">App neu laden</button></section>`;
}

const TABS = [['heute', 'Heute'], ['plan', 'Plan'], ['fort', 'Fortschritt'], ['mehr', 'Mehr']];
let tabAt = -1; // wo die Fläche der Leiste zuletzt stand
/** Die Leiste entsteht bei jedem Zeichnen neu: von der alten Stelle aus gleiten lassen. */
function slideTab() {
  const bar = root.querySelector('.tabbar'), i = TABS.findIndex(([id]) => id === state.view);
  if (!bar || i < 0) return;
  if (tabAt >= 0 && tabAt !== i) { bar.style.setProperty('--i', tabAt); void getComputedStyle(bar, '::before').transform; }
  bar.style.setProperty('--i', i); tabAt = i;
}
/** Beim Durchwischen (leiste.js) Feld i zeigen, als wäre es gewählt; die Fläche gleitet danach von `stelle` aus weiter. */
function markTab(bar, i, stelle) {
  tabAt = stelle;
  bar.querySelectorAll('button').forEach((b, n) => {
    if ((n === i) === b.hasAttribute('aria-current')) return;
    b.toggleAttribute('aria-current', n === i);
    if (n === i) b.setAttribute('aria-current', 'page');
    b.querySelector('svg').innerHTML = TAB[b.dataset.v][n === i ? 1 : 0];
  });
}
leisteWischen(document, '.tabbar', 'button', { zeige: markTab });
function tabbar() {
  const warn = !store.get(KEY.token) || state.sync.error?.kind === 'auth';
  return `<nav class="tabbar" aria-label="Bereiche">${TABS.map(([id, label]) => `<button data-act="view" data-v="${id}" ${state.view === id ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${TAB[id][state.view === id ? 1 : 0]}</svg><span>${label}</span>${id === 'mehr' && warn ? '<i class="dot" aria-label="Abgleich prüfen"></i>' : ''}</button>`).join('')}</nav>`;
}

function render() {
  const me = state.me || 'cedrik';
  document.body.className = `p-${me}`;
  if (store.get(KEY.ok) !== '1') { root.innerHTML = lockView(); return; }
  if (!state.me) { root.innerHTML = whoView(); return; }
  if (!state.look) state.look = state.me;
  const views = { heute: todayView, plan: planView, fort: progressView, mehr: moreView };
  const keepTok = root.querySelector('#tok')?.value;
  const warmOpen = [...root.querySelectorAll('details.warm')].map((d) => d.open);
  const inRun = state.view === 'heute' && !!state.run;
  root.innerHTML = `<div class="wrap view-${state.view}${inRun ? ' in-run' : ''}">${views[state.view]()}</div>${inRun ? '' : `<div class="fade-bottom" aria-hidden="true"></div>${tabbar()}`}`;
  if (keepTok) root.querySelector('#tok').value = keepTok;
  root.querySelectorAll('details.warm').forEach((d, i) => { if (warmOpen[i]) d.open = true; });
  state.fresh = null;
  slideTab();
  runClock();
  requestAnimationFrame(syncGlow);
}

/** Lichtbogen auf die Uhr der Figur setzen, damit beide genau im gleichen Takt laufen. */
function syncGlow() {
  const btn = root.querySelector('.go.glow');
  if (!btn || !btn.getAnimations) return;
  if (!root.querySelector('.run-fig svg, .mv-fig svg')) return;
  const t = performance.now() - FIG_T0;
  btn.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = t; });
}

/* Alle Figuren laufen auf einer gemeinsamen Uhr und werden vom Skript gezeichnet. Die eingebaute
   SVG-Uhr steht auf manchen iPhones still (Cedriks Prüfseite am 21.12.2026: „SVG-Uhr läuft: nein“). */
const FIG_T0 = performance.now();
function runFigures(now) {
  drawFigures(Math.max(0, now - FIG_T0) / 1000);
  requestAnimationFrame(runFigures);
}

/* ---------- Belohnung ---------- */
let toastId;
function toast(text, zurueck = null) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = text;
  if (zurueck) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = 'Rückgängig';
    b.addEventListener('click', () => { el.remove(); zurueck(); }, { once: true });
    el.classList.add('with-undo'); el.append(b);
  }
  document.body.append(el);
  clearTimeout(toastId); toastId = setTimeout(() => el.remove(), zurueck ? 6000 : 3000);
}

function confetti() {
  if (reduced) return;
  const box = document.createElement('div');
  box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  const colors = ['var(--c)', 'var(--c2)', '#FFC53D', '#FFFFFF', 'var(--ink)'];
  for (let i = 0; i < 70; i++) {
    const s = document.createElement('i');
    const x = (Math.random() - 0.5) * 2;
    s.style.cssText = `--x:${(x * 46).toFixed(1)}vw;--y:${(-8 - Math.random() * 22).toFixed(1)}vh;--r:${Math.round(Math.random() * 720 - 360)}deg;--d:${(1.2 + Math.random() * 0.8).toFixed(2)}s;background:${colors[i % colors.length]};left:${50 + x * 8}%;${i % 3 ? '' : 'border-radius:50%;'}`;
    box.append(s);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 2200);
}

function celebrate(newBadges) {
  if (!newBadges.length) return;
  const b = newBadges[0];
  const el = document.createElement('div');
  el.className = 'sheet-bg';
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-t">${coin({ ...b, got: true }, true)}
<p class="sheet-kicker">Neues Abzeichen</p><h2 id="sh-t">${esc(b.title)}</h2><p>${esc(b.hint)}</p>
<button class="go" data-sheet="ok">Weiter</button></div>`;
  zeigeFenster(el);
}

/* ---------- Abgleich ---------- */
async function syncNow({ quiet = true } = {}) {
  const token = store.get(KEY.token);
  if (!token || state.sync.busy) return;
  state.sync.busy = true; if (state.view === 'mehr') render();
  const rev = state.rev;
  try {
    const res = await createSync({ token }).push(state.ticks, state.levels);
    state.ticks = mergeTicks(state.ticks, res.ticks); // was während des Abgleichs dazukam, bleibt
    state.levels = mergeLevels(state.levels, res.levels);
    save();
    const again = state.rev !== rev;
    store.set(KEY.dirty, again ? '1' : null);
    store.set(KEY.last, new Date().toISOString());
    state.sync.error = null;
    if (!quiet) toast('Abgeglichen');
    if (again) setTimeout(() => syncNow(), 400);
  } catch (err) {
    state.sync.error = { kind: err.kind || 'other', message: err.message };
    if (!quiet) toast(err.kind === 'offline' ? 'Gerade kein Netz' : 'Abgleich hat nicht geklappt');
  } finally {
    state.sync.busy = false;
    if (!document.querySelector('.sheet-bg:not(.geht)')) render();
  }
}

function changed() { state.rev++; save(); store.set(KEY.dirty, '1'); render(); syncNow(); }

/* ---------- Ablauf, Pause-Uhr, Ton ---------- */
function saveRun() { store.set(KEY.run, state.run ? JSON.stringify(state.run) : null); }
function loadRun() {
  try {
    const r = JSON.parse(store.get(KEY.run) || 'null');
    if (!r || r.person !== state.me || r.date !== localDate(new Date()) || !PLANS[r.person].units[r.unit]) return null;
    return r.step < buildSteps(PLANS[r.person], r.unit).length ? r : null;
  } catch { return null; }
}

let audio = null;
function beep() { // kurzer Doppelton, denn am iPhone vibriert eine Website nicht
  try {
    if (!audio) return;
    const t0 = audio.currentTime;
    [0, 0.22].forEach((d, k) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = k ? 1046 : 784; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.35, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.18);
      o.connect(g).connect(audio.destination); o.start(t0 + d); o.stop(t0 + d + 0.2);
    });
  } catch {}
}
function unlockAudio() {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch {}
}
let wake = null;
let wakeAsk = false;
async function keepAwake(on) {
  try {
    if (on && !wake && !wakeAsk && navigator.wakeLock && document.visibilityState === 'visible') {
      wakeAsk = true;
      const lock = await navigator.wakeLock.request('screen').finally(() => { wakeAsk = false; });
      if (!state.run) { await lock.release(); return; } // inzwischen beendet
      wake = lock;
      lock.addEventListener('release', () => { if (wake === lock) wake = null; });
    }
    if (!on && wake) { const lock = wake; wake = null; await lock.release(); }
  } catch { wake = null; }
}
// Nach einem Neuladen mitten im Training: der nächste Tipp schaltet Ton und Wachhalten wieder ein (iPhones erlauben Ton nur nach einem Tipp).
document.addEventListener('click', () => {
  if (!state.run) return;
  if (audio?.state !== 'running') unlockAudio();
  keepAwake(true);
}, true);

const GLOW = '<span class="glow-ring" aria-hidden="true"><i></i></span><span class="glow-ring soft" aria-hidden="true"><i></i></span>';

let lastNext = 0; // zweiter Tipp kurz nach „Geschafft“ zählt nicht (kein versehentliches Überspringen)
let clockId = null;
function runClock() {
  clearInterval(clockId); clockId = null;
  const r = state.run;
  if (!r || !r.end) return;
  const step = () => {
    const left = Math.max(0, Math.ceil((r.end - Date.now()) / 1000));
    const el = root.querySelector('.ring');
    if (el) {
      const num = el.querySelector('.ring-num');
      if (num.textContent !== String(left)) {
        num.textContent = left;
        if (left > 0 && left <= 3) { el.classList.add('final'); num.classList.remove('tick'); void num.offsetWidth; num.classList.add('tick'); }
      }
      el.querySelector('.arc').style.strokeDashoffset = (1 - Math.max(0, r.end - Date.now()) / (r.total * 1000)).toFixed(4);
    }
    if (left === 0 && state.run === r) { clearInterval(clockId); clockId = null; navigator.vibrate?.([200, 100, 200]); beep(); flash(r.person); advance(); }
  };
  clockId = setInterval(step, 200);
  step();
}

// Am Ende eines Countdowns leuchtet der Bildschirm kurz auf (für stumme iPhones).
function flash(person) {
  const f = document.createElement('div');
  f.className = `flash p-${person}`;
  f.addEventListener('animationend', () => f.remove());
  document.body.append(f);
}

function startRun() {
  unlockAudio(); keepAwake(true);
  const me = state.me;
  state.run = { person: me, unit: state.unit || nextUnit(state.ticks, me), date: localDate(new Date()), step: 0, end: null, total: 60 };
  state.open.clear(); saveRun(); render(); window.scrollTo(0, 0);
}

function goStep(k) {
  const r = state.run, steps = buildSteps(PLANS[r.person], r.unit);
  if (k >= steps.length) { finishRun(); return; }
  r.step = Math.max(0, k);
  const st = steps[r.step];
  if (st.kind === 'pause') { r.total = PLANS[r.person].pause[1]; r.end = Date.now() + r.total * 1000; } else { r.end = null; r.total = 60; }
  state.open.clear(); saveRun(); render(); window.scrollTo(0, 0);
}
// Schritt wechseln: der alte gleitet hinaus, der neue herein (zurück: in die andere Richtung).
function slideTo(k, back = false) {
  const sec = root.querySelector('.run');
  const go = () => { if (state.run) { state.enter = back ? 'back' : true; goStep(k); } };
  if (!sec) { go(); return; }
  if (sec.classList.contains('leave')) return;
  sec.classList.remove('enter', 'back');
  sec.classList.add('leave');
  if (back) sec.classList.add('back');
  setTimeout(go, 260);
}
function advance() { if (state.run) { navigator.vibrate?.(20); slideTo(state.run.step + 1); } }
// „Geschafft“: Haken hüpft kurz, der Schritt gleitet nach links weg, der nächste kommt von rechts.
function doneTap(btn) {
  const sec = root.querySelector('.run');
  if (sec?.classList.contains('leave')) return;
  if (!sec) { advance(); return; }
  btn.classList.add('tapped');
  setTimeout(advance, 160);
}

function finishRun(mini = false) {
  const unit = state.run.unit;
  state.run = null; saveRun(); keepAwake(false);
  tickUnit(unit, mini, !mini);
}
function endRun() { state.run = null; saveRun(); keepAwake(false); render(); window.scrollTo(0, 0); }

function runMenu() {
  const r = state.run, done = roundsDone(buildSteps(PLANS[r.person], r.unit), r.step);
  const el = document.createElement('div');
  el.className = 'sheet-bg';
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-t"><h2 id="sh-t">Training beenden?</h2>
<p>${done ? `${done} ${done === 1 ? 'Runde' : 'Runden'} geschafft.` : 'Noch keine Runde geschafft.'}</p>
${done ? '<button class="go" data-sheet="short">Als kurze Version abhaken</button>' : ''}
<button class="quiet wide" data-sheet="quit">Ohne Strich beenden</button>
<button class="quiet wide plain" data-sheet="stay">Weitermachen</button></div>`;
  zeigeFenster(el, (wert) => {
    if (wert === 'short') finishRun(true);
    if (wert === 'quit') endRun();
  });
}

function tickUnit(unit, mini, ask = false, day = null) {
  const me = state.me, p = PLANS[me];
  const before = badges(state.ticks, state.levels, me, badgeOpts(me));
  const weekBefore = weekCount(state.ticks, me);
  const tick = newTick(me, unit, mini, new Date(), day);
  const past = tick.date !== localDate(new Date());
  state.ticks = mergeTicks(state.ticks, [tick]);
  state.fresh = tick.id;
  store.set(KEY.ask, ask ? tick.id : null);
  state.unit = null; state.open.clear();
  state.day = 'heute'; state.dayDate = null;
  window.scrollTo(0, 0);
  changed();
  navigator.vibrate?.([30, 40, 60]);
  confetti();
  const n = monthCount(state.ticks, me);
  const week = weekBefore < p.perWeek && weekCount(state.ticks, me) >= p.perWeek;
  toast(past && !week ? `Nachgetragen: Einheit ${unit} am ${dayShort(tick.date)}` : week ? 'Wochenziel geschafft!' : n === p.goal ? 'Monatsziel geschafft!' : `Strich Nummer ${n} im ${monthLong()}`);
  const fresh = badges(state.ticks, state.levels, me, badgeOpts(me)).filter((b, i) => b.got && !before[i].got);
  if (fresh.length) setTimeout(() => celebrate(fresh), reduced ? 0 : 900);
}

// Neueste Fassung frisch vom Server holen (Striche, Schlüssel und Kennwort bleiben auf dem Gerät).
async function freshReload() {
  try {
    const own = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin));
    // nur Eigenes: News Hub und Bücherregal liegen unter derselben Adresse
    await (await navigator.serviceWorker?.getRegistration?.())?.update().catch(() => {});
    for (const k of await caches.keys()) if (k.startsWith('turm-training-')) await caches.delete(k);
    await Promise.all([location.href.split('#')[0], 'index.html', 'sw.js', ...own].map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
  } catch {}
  location.reload();
}

/* ---------- Eingaben ---------- */
// Kennwort: nach der letzten Ziffer geht die Seite von selbst auf (als echtes Absenden, damit das iPhone es sichern kann).
root.addEventListener('input', (e) => {
  const f = e.target.form;
  if (f?.dataset.form === 'lock' && e.target.name === 'code' && e.target.value.trim().length >= CODE.length) f.requestSubmit();
});

// Datum nur merken, nicht neu zeichnen: sonst schließt sich die Datumsauswahl des iPhones.
root.addEventListener('change', (e) => {
  if (e.target.name !== 'day') return;
  const today = localDate(new Date()), v = e.target.value;
  if (v > today) toast('Nur bis heute möglich');
  state.dayDate = v ? (v > today ? today : v) : null;
});
// iPhones beachten `max` nicht und können das Feld leeren: beim Schließen zeigt es wieder den Tag, der wirklich zählt.
root.addEventListener('focusout', (e) => { if (e.target.name === 'day') e.target.value = pickedDay(); });

root.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;
  if (form.dataset.form === 'lock') {
    if (form.code.value.trim() === CODE) { store.set(KEY.ok, '1'); navigator.storage?.persist?.().catch(() => {}); render(); syncNow(); }
    else { root.innerHTML = lockView(true); root.querySelector('#code')?.focus(); }
  }
  if (form.dataset.form === 'token') {
    const token = form.token.value.trim();
    if (!/^[A-Za-z0-9_]{20,}$/.test(token)) { toast('Das sieht nicht nach einem Schlüssel aus'); return; }
    store.set(KEY.token, token);
    form.token.value = '';
    state.sync.error = null;
    syncNow({ quiet: false });
  }
});

root.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;
  if (act === 'view') { state.view = el.dataset.v; state.month = null; if (el.dataset.v !== 'heute') state.look = state.look || state.me; render(); window.scrollTo(0, 0); }
  if (act === 'me') { state.me = el.dataset.p; state.look = state.me; store.set(KEY.me, state.me); state.unit = null; state.month = null; state.run = loadRun(); render(); if (state.run) keepAwake(true); }
  if (act === 'look') { state.look = el.dataset.p; state.month = null; if (!el.dataset.stay) { state.view = 'fort'; window.scrollTo(0, 0); } render(); }
  if (act === 'swap') { const cur = state.unit || nextUnit(state.ticks, state.me); state.unit = cur === 'A' ? 'B' : 'A'; render(); }
  if (act === 'help') helpSheet(el.dataset.p, el.dataset.u, Number(el.dataset.i));
  if (act === 'level') {
    const level = Number(el.dataset.v);
    const before = badges(state.ticks, state.levels, state.me, badgeOpts(state.me));
    state.levels = mergeLevels(state.levels, [{ id: `${state.me}:${el.dataset.key}`, person: state.me, key: el.dataset.key, level, at: new Date().toISOString() }]);
    changed();
    const fresh = badges(state.ticks, state.levels, state.me, badgeOpts(state.me)).filter((b, i) => b.got && !before[i].got);
    if (fresh.length) { confetti(); celebrate(fresh); }
  }
  if (act === 'rate') { state.rate = { ...(state.rate || {}), [el.dataset.key]: Number(el.dataset.v) }; render(); }
  if (act === 'ratedone') rateDone();
  if (act === 'brkyes') breakDone(true);
  if (act === 'brkno') breakDone(false);
  if (act === 'done') tickUnit(state.unit || nextUnit(state.ticks, state.me), el.dataset.mini === '1', false, pickedDay());
  if (act === 'day') { state.day = el.dataset.v; state.dayDate = null; render(); }
  if (act === 'month') { state.month = el.dataset.v; render(); }
  if (act === 'start') startRun();
  if (act === 'next') { if (Date.now() - lastNext < 800) return; lastNext = Date.now(); doneTap(el); }
  if (act === 'back' && state.run) slideTo(state.run.step - 1, true);
  if (act === 'warmgo' && state.run) { unlockAudio(); const sec = warmupSeconds(PLANS[state.run.person].warmup); state.run.total = sec; state.run.end = Date.now() + sec * 1000; saveRun(); render(); }
  if (act === 'plus' && state.run?.end) { state.run.end += 15000; state.run.total += 15; saveRun(); runClock(); }
  if (act === 'runmenu') runMenu();
  if (act === 'untick') {
    const t = state.ticks.find((x) => x.id === el.dataset.id);
    if (!t || t.person !== state.me) return;
    state.ticks = mergeTicks(state.ticks, [{ ...t, deleted: true }]);
    changed();
    // Statt einer Rückfrage (24.12.2026). Entfernt bleibt beim Abgleich entfernt, darum kommt derselbe Strich mit neuer Kennung zurück.
    toast(`Einheit ${t.unit} vom ${dayShort(t.date)} entfernt`, () => { state.ticks = mergeTicks(state.ticks, [restored(t)]); changed(); });
  }
  if (act === 'syncnow') syncNow({ quiet: false });
  if (act === 'reload') { el.disabled = true; el.textContent = 'Lädt neu …'; freshReload(); }
  if (act === 'forget') {
    if (!confirm('Schlüssel von diesem Gerät entfernen? Die Striche bleiben hier und auf GitHub.')) return;
    store.set(KEY.token, null); state.sync.error = null; render();
  }
  if (act === 'copykey') {
    try { await navigator.clipboard.writeText(store.get(KEY.token)); toast('Schlüssel kopiert'); } catch { toast('Kopieren ging nicht'); }
  }
  if (act === 'share') {
    const url = `${location.origin}${location.pathname}#sync=${store.get(KEY.token)}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Duo verbinden', url });
      else { await navigator.clipboard.writeText(url); toast('Link kopiert'); }
    } catch { /* abgebrochen */ }
  }
});

/* ---------- Start ---------- */
function takeLinkToken() {
  const linkToken = readLinkToken(location.hash);
  if (!linkToken) return false;
  store.set(KEY.token, linkToken);
  store.set(KEY.ok, '1'); // wer den Verbinden-Link hat, braucht das Kennwort nicht mehr
  state.sync.error = null;
  history.replaceState(null, '', location.pathname + location.search); // Schlüssel sofort aus der Adresse
  setTimeout(() => toast('Gerät verbunden'), 300);
  return true;
}
takeLinkToken();
state.run = state.me ? loadRun() : null;
if (store.get(KEY.ok) === '1') navigator.storage?.persist?.().catch(() => {});
window.addEventListener('hashchange', () => { if (takeLinkToken()) { render(); syncNow(); } });
render();
if (store.get(KEY.ok) === '1') syncNow();
if (state.run) keepAwake(true);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  syncNow();
  if (state.run) { keepAwake(true); runClock(); }
});
window.addEventListener('online', () => syncNow());
requestAnimationFrame(runFigures);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
