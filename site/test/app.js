// Turm-Training v2 (Testseite): Oberfläche. Logik in logic.js, Abgleich in sync.js, Pläne in plans.js, Figuren in figures.js.
import { PLANS, PEOPLE } from './plans.js';
import { mergeTicks, liveTicks, nextUnit, localDate, newTick, mergeLevels, levelOf, weekKey, weekCount, monthCount, streak, bestStreak, badges } from './logic.js';
import { createSync, readLinkToken } from './sync.js';
import { figureSvg } from './figures.js';

const CODE = '0910'; // Sichtschutz, kein echter Schutz (Cedrik, 21.12.2026)
const KEY = { ok: 'tt-ok', me: 'tt-me', ticks: 'tt-ticks', levels: 'tt-levels', token: 'tt-token', dirty: 'tt-dirty', last: 'tt-last' };
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};
const readList = (k) => { try { const v = JSON.parse(store.get(k) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  view: 'heute',
  me: PEOPLE.includes(store.get(KEY.me)) ? store.get(KEY.me) : null,
  look: null, // wessen Plan oder Fortschritt gerade gezeigt wird
  ticks: readList(KEY.ticks),
  levels: readList(KEY.levels),
  unit: null,
  rounds: new Set(),
  open: new Set(), // aufgeklappte Übungen
  timer: null,
  fresh: null, // id des eben gesetzten Strichs (zeichnet sich ein)
  rev: 0,
  sync: { busy: false, error: null },
};
const root = document.getElementById('app');

const other = (p) => (p === 'cedrik' ? 'laura' : 'cedrik');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const monthLong = (d = new Date()) => d.toLocaleDateString('de-DE', { month: 'long' });
const dayShort = (date) => { const [, m, d] = date.split('-'); return `${Number(d)}.${Number(m)}.`; };
const badgeOpts = (p) => ({ goal: PLANS[p].goal, perWeek: PLANS[p].perWeek, other: other(p) });
function save() { store.set(KEY.ticks, JSON.stringify(state.ticks)); store.set(KEY.levels, JSON.stringify(state.levels)); }

/* ---------- Symbole ---------- */
const I = {
  heute: '<svg viewBox="0 0 24 24"><path d="M6 4v16M18 4v16M6 6h12M6 14h5M13 14h5"/></svg>',
  plan: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
  fort: '<svg viewBox="0 0 24 24"><path d="M5 4v16M9 4v16M13 4v16M17 4v16M3 17 20 7"/></svg>',
  mehr: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  timer: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M10 2h4"/></svg>',
  warm: '<svg viewBox="0 0 24 24"><path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.6 1 2.5 2 3 0-3 0-6 1-8.5Z"/></svg>',
  swap: '<svg viewBox="0 0 24 24"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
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
    const d = j < 4
      ? `M${(x0 + 6 + j * 7.5 + jit(i, 1) * 2).toFixed(1)} ${(5 + jit(i, 2) * 3).toFixed(1)}L${(x0 + 6 + j * 7.5 + jit(i, 3) * 2.5).toFixed(1)} ${(35 + jit(i, 4) * 3).toFixed(1)}`
      : `M${(x0 + jit(i, 5) * 2).toFixed(1)} ${(30 + jit(i, 6) * 2).toFixed(1)}L${(x0 + 34 + jit(i, 7) * 2).toFixed(1)} ${(10 + jit(i, 8) * 2).toFixed(1)}`;
    const t = list[i];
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
<img src="icon-180.png" alt="" width="88" height="88" class="lock-icon">
<h1>Turm-Training</h1>
<label for="code">Kennwort</label>
<input id="code" type="password" name="code" inputmode="numeric" autocomplete="off" maxlength="8" autofocus>
<button class="go" type="submit">Öffnen</button>
</form></main>`;
}

function whoView() {
  return `<main class="who"><h1>Wer trainiert hier?</h1><p>Abhaken geht nur für dich. Den Fortschritt des anderen siehst du trotzdem.</p>
${PEOPLE.map((p) => `<button class="who-btn p-${p}" data-act="me" data-p="${p}"><span class="avatar">${PLANS[p].name[0]}</span>${PLANS[p].name}</button>`).join('')}
<p class="small">Das lässt sich später unter „Mehr“ ändern.</p></main>`;
}

function exerciseCard(p, u, e, i, { editable }) {
  const key = `${u}${i + 1}`;
  const lvl = levelOf(state.levels, p, key);
  const target = lvl === -1 ? e.easier : lvl === 1 ? e.harder : e.reps;
  const id = `${p}-${key}`;
  const open = state.open.has(id);
  const seg = ['Leichter', 'Normal', 'Schwerer'].map((label, k) => {
    const v = k - 1;
    return `<button type="button" data-act="level" data-key="${key}" data-v="${v}" aria-pressed="${lvl === v}" ${editable ? '' : 'disabled'}>${label}</button>`;
  }).join('');
  return `<li class="ex${lvl === 1 ? ' up' : lvl === -1 ? ' down' : ''}">
<div class="ex-fig">${figureSvg(e.fig, { still: reduced, label: `Figur: ${e.name}` })}</div>
<div class="ex-body">
<h3><span class="n">${i + 1}</span>${esc(e.name)}</h3>
<p class="target">${esc(target)}</p>
<div class="seg" role="group" aria-label="Stufe für ${esc(e.name)}">${seg}</div>
</div>
<button class="how-btn" data-act="how" data-id="${id}" aria-expanded="${open}">Wie geht das?${I.chev}</button>
${open ? `<div class="how"><p>${esc(e.how)}</p><dl><dt>Leichter</dt><dd>${esc(e.easier)}</dd><dt>Normal</dt><dd>${esc(e.reps)}</dd><dt>Schwerer</dt><dd>${esc(e.harder)}</dd></dl></div>` : ''}
</li>`;
}

function todayView() {
  const me = state.me, p = PLANS[me];
  const next = nextUnit(state.ticks, me);
  const u = state.unit || next;
  const unit = p.units[u];
  const sub = unit.title.split(' · ')[1];
  const month = monthTicks(me);
  const t = state.timer;
  const timerLabel = t ? (t.left > 0 ? `${t.left} s` : 'Weiter!') : `${p.pause[1]} s Pause`;
  const today = liveTicks(state.ticks, me).filter((x) => x.date === localDate(new Date()));
  const o = other(me), op = PLANS[o];
  return `<section class="hero">
<div class="hero-letter" aria-hidden="true">${u}</div>
<div class="hero-top"><span class="tag">${u === next ? 'Heute dran' : 'Selbst gewählt'}</span>
<button class="swap" data-act="swap">${I.swap}Lieber ${u === 'A' ? 'B' : 'A'}</button></div>
<h1>Einheit ${u}${sub ? `<span>${esc(sub)}</span>` : ''}</h1>
<p class="hero-meta">${unit.exercises.length} Übungen, ${p.minutes} Minuten</p>
<div class="hero-tally">${tally(month, p.goal)}<p><b>${month.length}</b> von ${p.goal}<br>im ${monthLong()}</p></div>
<div class="hero-week">Diese Woche ${weekDots(me)}</div>
</section>
${today.length ? `<p class="done-today">Heute schon geschafft: ${today.map((x) => `Einheit ${x.unit}${x.mini ? ' kurz' : ''}`).join(' und ')}</p>` : ''}
<details class="warm"><summary>${I.warm}<span>Erst 1 Minute aufwärmen</span>${I.chev}</summary>
<p>${esc(p.warmup.replace(/^1 Minute: /, ''))}</p><p>${esc(p.flow)}</p></details>
<div class="tools">
<div class="rounds" role="group" aria-label="Runden">${[1, 2, 3].map((r) => `<button data-act="round" data-r="${r}" aria-pressed="${state.rounds.has(r)}" aria-label="Runde ${r}">${state.rounds.has(r) ? '✓' : r}</button>`).join('')}</div>
<button class="timer ${t ? (t.left > 0 ? 'running' : 'over') : ''}" data-act="timer" aria-live="polite">${I.timer}<span>${timerLabel}</span></button>
</div>
<ol class="exs">${unit.exercises.map((e, i) => exerciseCard(me, u, e, i, { editable: true })).join('')}</ol>
<div class="finish">
<button class="go big" data-act="done" data-mini="0">Einheit ${u} geschafft</button>
<button class="quiet" data-act="done" data-mini="1">Nur die kurze Version geschafft</button>
<p class="small">${esc(p.short)}</p>
</div>
<button class="buddy p-${o}" data-act="look" data-p="${o}">
<span class="avatar">${op.name[0]}</span>
<span class="buddy-text"><b>${op.name}</b><span>diese Woche</span></span>
${weekDots(o)}
<span class="buddy-month"><b>${monthCount(state.ticks, o)}</b> im ${monthLong()}</span>
</button>`;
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
${mine ? '' : `<p class="small center">Stufen kann nur ${p.name} selbst ändern.</p>`}`;
}

function weeksStrip(p) {
  const now = new Date();
  const goal = PLANS[p].perWeek;
  const cols = [];
  for (let i = 7; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i * 7, 12);
    const key = weekKey(localDate(d));
    const n = liveTicks(state.ticks, p).filter((t) => weekKey(t.date) === key).length;
    const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const blocks = Array.from({ length: Math.min(n, 5) }, () => '<i></i>').join('');
    cols.push(`<div class="wk${n >= goal ? ' full' : ''}${i === 0 ? ' now' : ''}"><div class="stack" style="--goal:${goal}">${blocks}</div><span>${i === 0 ? 'jetzt' : `${mon.getDate()}.${mon.getMonth() + 1}.`}</span></div>`);
  }
  return `<div class="weeks" role="img" aria-label="Einheiten pro Woche, letzte 8 Wochen">${cols.join('')}</div>`;
}

function progressView() {
  const who = state.look, p = PLANS[who];
  const mine = who === state.me;
  const month = monthTicks(who);
  const s = streak(state.ticks, who, p.perWeek);
  const best = bestStreak(state.ticks, who, p.perWeek);
  const left = Math.max(0, p.perWeek - weekCount(state.ticks, who));
  const list = badges(state.ticks, state.levels, who, badgeOpts(who));
  const got = list.filter((b) => b.got).length;
  const together = monthCount(state.ticks, 'cedrik') + monthCount(state.ticks, 'laura');
  const cm = monthCount(state.ticks, 'cedrik');
  return `${chooser('fort')}
<section class="card p-${who}">
<h2>${mine ? 'Dein' : `${p.name}s`} ${monthLong()}</h2>
<div class="big-tally">${tally(month, p.goal, 'large')}</div>
<p class="count"><b>${month.length}</b> von ${p.goal}${month.length >= p.goal ? ' – Ziel geschafft!' : ''}</p>
${month.length ? `<div class="entries">${month.slice().reverse().map((t) => mine
    ? `<button class="entry${t.mini ? ' mini' : ''}" data-act="untick" data-id="${esc(t.id)}" aria-label="Einheit ${t.unit} am ${dayShort(t.date)} entfernen">${t.unit}<small>${dayShort(t.date)}</small></button>`
    : `<span class="entry${t.mini ? ' mini' : ''}">${t.unit}<small>${dayShort(t.date)}</small></span>`).join('')}</div>${mine ? '<p class="small">Zum Entfernen einen Eintrag antippen.</p>' : ''}` : ''}
</section>
<section class="card p-${who}">
<h2>Serie</h2>
<p class="streak"><b>${s}</b> ${s === 1 ? 'Woche' : 'Wochen'} am Stück mit ${p.perWeek} Einheiten</p>
<p class="small">${left > 0 ? `Diese Woche ${left === 1 ? 'fehlt noch 1 Einheit' : `fehlen noch ${left} Einheiten`}.` : 'Wochenziel geschafft.'}${best > s ? ` Bisher am längsten: ${best} Wochen.` : ''}</p>
${weeksStrip(who)}
</section>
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
${token ? `<div class="row"><button class="quiet" data-act="syncnow">Jetzt abgleichen</button><button class="quiet" data-act="share">Gerät verbinden</button><button class="quiet" data-act="copykey">Schlüssel kopieren</button></div>
<p class="small">„Gerät verbinden“ schickt einen Link mit dem Schlüssel. Nur an eigene Geräte oder an ${PLANS[other(state.me)].name}.</p>` : ''}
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
<p class="small center">Testseite der neuen Fassung. Gleiche Striche wie die Hauptseite.</p>`;
}

function tabbar() {
  const tabs = [['heute', 'Heute'], ['plan', 'Plan'], ['fort', 'Fortschritt'], ['mehr', 'Mehr']];
  const warn = !store.get(KEY.token) || state.sync.error?.kind === 'auth';
  return `<nav class="tabbar" aria-label="Bereiche">${tabs.map(([id, label]) => `<button data-act="view" data-v="${id}" ${state.view === id ? 'aria-current="page"' : ''}>${I[id]}<span>${label}</span>${id === 'mehr' && warn ? '<i class="dot" aria-label="Abgleich prüfen"></i>' : ''}</button>`).join('')}</nav>`;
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
  root.innerHTML = `<div class="wrap view-${state.view}">${views[state.view]()}</div>${tabbar()}`;
  if (keepTok) root.querySelector('#tok').value = keepTok;
  root.querySelectorAll('details.warm').forEach((d, i) => { if (warmOpen[i]) d.open = true; });
  state.fresh = null;
}

/* ---------- Belohnung ---------- */
let toastId;
function toast(text) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = text;
  document.body.append(el);
  clearTimeout(toastId); toastId = setTimeout(() => el.remove(), 3000);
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
<button class="go" data-close>Weiter</button></div>`;
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-close]')) el.remove(); });
  document.body.append(el);
  el.querySelector('[data-close]').focus();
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
    if (!document.querySelector('.sheet-bg')) render();
  }
}

function changed() { state.rev++; save(); store.set(KEY.dirty, '1'); render(); syncNow(); }

/* ---------- Pause-Uhr ---------- */
function toggleTimer() {
  if (state.timer) { clearInterval(state.timer.id); state.timer = null; render(); return; }
  const secs = PLANS[state.me].pause[1];
  const timer = { left: secs, end: Date.now() + secs * 1000 };
  timer.id = setInterval(() => {
    timer.left = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000));
    if (timer.left === 0) {
      clearInterval(timer.id);
      navigator.vibrate?.([200, 100, 200]);
      setTimeout(() => { if (state.timer === timer) { state.timer = null; render(); } }, 4000);
    }
    const btn = root.querySelector('.timer');
    if (btn) { btn.querySelector('span').textContent = timer.left > 0 ? `${timer.left} s` : 'Weiter!'; btn.className = `timer ${timer.left > 0 ? 'running' : 'over'}`; }
  }, 250);
  state.timer = timer;
  render();
}

/* ---------- Eingaben ---------- */
root.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;
  if (form.dataset.form === 'lock') {
    if (form.code.value.trim() === CODE) { store.set(KEY.ok, '1'); render(); syncNow(); }
    else { root.innerHTML = lockView(true); }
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
  if (act === 'view') { state.view = el.dataset.v; if (el.dataset.v !== 'heute') state.look = state.look || state.me; render(); window.scrollTo(0, 0); }
  if (act === 'me') { state.me = el.dataset.p; state.look = state.me; store.set(KEY.me, state.me); state.unit = null; state.rounds.clear(); render(); }
  if (act === 'look') { state.look = el.dataset.p; if (!el.dataset.stay) { state.view = 'fort'; window.scrollTo(0, 0); } render(); }
  if (act === 'swap') { const cur = state.unit || nextUnit(state.ticks, state.me); state.unit = cur === 'A' ? 'B' : 'A'; render(); }
  if (act === 'round') { const r = Number(el.dataset.r); state.rounds.has(r) ? state.rounds.delete(r) : state.rounds.add(r); if (state.rounds.has(r)) navigator.vibrate?.(15); render(); }
  if (act === 'timer') toggleTimer();
  if (act === 'how') { const id = el.dataset.id; state.open.has(id) ? state.open.delete(id) : state.open.add(id); render(); }
  if (act === 'level') {
    const level = Number(el.dataset.v);
    const before = badges(state.ticks, state.levels, state.me, badgeOpts(state.me));
    state.levels = mergeLevels(state.levels, [{ id: `${state.me}:${el.dataset.key}`, person: state.me, key: el.dataset.key, level, at: new Date().toISOString() }]);
    changed();
    const fresh = badges(state.ticks, state.levels, state.me, badgeOpts(state.me)).filter((b, i) => b.got && !before[i].got);
    if (fresh.length) { confetti(); celebrate(fresh); }
  }
  if (act === 'done') {
    const me = state.me, p = PLANS[me];
    const unit = state.unit || nextUnit(state.ticks, me);
    const mini = el.dataset.mini === '1';
    const before = badges(state.ticks, state.levels, me, badgeOpts(me));
    const weekBefore = weekCount(state.ticks, me);
    const tick = newTick(me, unit, mini);
    state.ticks = mergeTicks(state.ticks, [tick]);
    state.fresh = tick.id;
    state.unit = null; state.rounds.clear(); state.open.clear();
    if (state.timer) { clearInterval(state.timer.id); state.timer = null; }
    window.scrollTo(0, 0);
    changed();
    navigator.vibrate?.([30, 40, 60]);
    confetti();
    const n = monthCount(state.ticks, me);
    const week = weekBefore < p.perWeek && weekBefore + 1 >= p.perWeek;
    toast(week ? 'Wochenziel geschafft!' : n === p.goal ? 'Monatsziel geschafft!' : `Strich Nummer ${n} im ${monthLong()}`);
    const fresh = badges(state.ticks, state.levels, me, badgeOpts(me)).filter((b, i) => b.got && !before[i].got);
    if (fresh.length) setTimeout(() => celebrate(fresh), reduced ? 0 : 900);
  }
  if (act === 'untick') {
    const t = state.ticks.find((x) => x.id === el.dataset.id);
    if (!t || t.person !== state.me) return;
    const day = new Date(t.date + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
    if (!confirm(`Einheit ${t.unit} vom ${day} entfernen?`)) return;
    state.ticks = mergeTicks(state.ticks, [{ ...t, deleted: true }]);
    changed();
  }
  if (act === 'syncnow') syncNow({ quiet: false });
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
      if (navigator.share) await navigator.share({ title: 'Turm-Training verbinden', url });
      else { await navigator.clipboard.writeText(url); toast('Link kopiert'); }
    } catch { /* abgebrochen */ }
  }
});

/* ---------- Start ---------- */
function takeLinkToken() {
  const linkToken = readLinkToken(location.hash);
  if (!linkToken) return false;
  store.set(KEY.token, linkToken);
  state.sync.error = null;
  history.replaceState(null, '', location.pathname + location.search); // Schlüssel sofort aus der Adresse
  setTimeout(() => toast('Gerät verbunden'), 300);
  return true;
}
takeLinkToken();
window.addEventListener('hashchange', () => { if (takeLinkToken()) { render(); syncNow(); } });
render();
if (store.get(KEY.ok) === '1') syncNow();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
window.addEventListener('online', () => syncNow());
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
