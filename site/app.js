// Turm-Training: Oberfläche. Logik in logic.js, Abgleich in sync.js, Pläne in plans.js.
import { PLANS, PEOPLE } from './plans.js';
import { mergeTicks, liveTicks, nextUnit, byMonth, localDate, newTick } from './logic.js';
import { createSync, readLinkToken } from './sync.js';

const CODE = '0910'; // Sichtschutz, kein echter Schutz (Cedrik, 21.12.2026)
const KEY = { ok: 'tt-ok', person: 'tt-person', ticks: 'tt-ticks', token: 'tt-token', dirty: 'tt-dirty', last: 'tt-last' };
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};

const state = {
  view: 'heute',
  person: PEOPLE.includes(store.get(KEY.person)) ? store.get(KEY.person) : 'cedrik',
  ticks: load(),
  unit: null, // gewählte Einheit, sonst die nächste
  rounds: new Set(),
  timer: null, // {left, id}
  sync: { busy: false, error: null },
};
const root = document.getElementById('app');

function load() {
  try { const t = JSON.parse(store.get(KEY.ticks) || '[]'); return Array.isArray(t) ? t : []; } catch { return []; }
}
function save() { store.set(KEY.ticks, JSON.stringify(state.ticks)); }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const plan = () => PLANS[state.person];
const monthName = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }); };

/* ---------- Symbole ---------- */
const I = {
  logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 3v18M18 3v18M6 5h12M6 13h4M14 13h4"/></svg>',
  heute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h2M19 12h2M5 8v8M19 8v8M8 6v12M16 6v12M8 12h8"/></svg>',
  plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
  liste: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="m15 17.5 2 2 3.5-4"/></svg>',
  sync: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 21v-5h-5"/></svg>',
  timer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M10 2h4"/></svg>',
};

/* ---------- Ansichten ---------- */
function lockView(wrong = false) {
  return `<main class="lock"><form data-form="lock" class="${wrong ? 'shake' : ''}">
<div class="mark">${I.logo}</div>
<h1>Turm-Training</h1>
<p>Bitte das Kennwort eingeben.</p>
<input type="password" name="code" inputmode="numeric" autocomplete="off" aria-label="Kennwort" autofocus>
<button class="primary" type="submit">Öffnen</button>
</form></main>`;
}

function header() {
  const btn = (p) => `<button type="button" data-act="person" data-p="${p}" aria-pressed="${state.person === p}">${PLANS[p].name}</button>`;
  return `<header class="top"><div class="brand"><span class="mark">${I.logo}</span>Turm-Training</div>
<div class="who" role="group" aria-label="Person">${PEOPLE.map(btn).join('')}</div></header>`;
}

function exerciseList(unit) {
  return `<ol class="ex">${unit.exercises.map((e, i) => `<li>
<div class="ex-head"><h3><span class="n">${i + 1}</span>${esc(e.name)}</h3><span class="reps">${esc(e.reps)}</span></div>
<p>${esc(e.how)}</p>
<details><summary>Leichter oder schwerer</summary>
<p class="var"><b>Leichter:</b> ${esc(e.easier)}</p><p class="var"><b>Schwerer:</b> ${esc(e.harder)}</p></details>
</li>`).join('')}</ol>`;
}

function monthStats() {
  const [current] = byMonth(state.ticks, state.person);
  return { count: current.ticks.length, month: current.month };
}

function todayView() {
  const p = plan();
  const next = nextUnit(state.ticks, state.person);
  const u = state.unit || next;
  const unit = p.units[u];
  const [title, sub] = unit.title.split(' · ');
  const today = liveTicks(state.ticks, state.person).filter((t) => t.date === localDate(new Date()));
  const { count } = monthStats();
  const t = state.timer;
  const timerLabel = t ? (t.left > 0 ? `Pause läuft · ${t.left} s` : 'Weiter geht’s!') : `Pause ${p.pause[0]}–${p.pause[1]} s starten`;
  return `${header()}
<p class="kicker">${u === next ? 'Heute dran' : 'Gewählt'}</p>
<h1 class="big">${esc(title)}${sub ? `<br><span class="sub">${esc(sub)}</span>` : ''}</h1>
<p class="meta">${count} von ${p.goal} in diesem Monat · <button class="linkbtn" data-act="swap">Lieber Einheit ${u === 'A' ? 'B' : 'A'}</button></p>
${today.length ? `<p class="note ok">Heute schon abgehakt: ${today.map((x) => `Einheit ${x.unit}${x.mini ? ' (kurz)' : ''}`).join(', ')} ✓</p>` : ''}
<h2>So läuft es</h2>
<div class="flow"><p><span class="lbl">Aufwärmen:</span> ${esc(p.warmup)}</p><p><span class="lbl">Dann:</span> ${esc(p.flow)}</p></div>
<div class="rounds" role="group" aria-label="Runden">${[1, 2, 3].map((r) => `<button class="round" data-act="round" data-r="${r}" aria-pressed="${state.rounds.has(r)}">Runde ${r}${state.rounds.has(r) ? ' ✓' : ''}</button>`).join('')}</div>
<button class="pause ${t ? (t.left > 0 ? 'running' : 'done') : ''}" data-act="timer" aria-live="polite">${I.timer}<span>${timerLabel}</span></button>
<h2>Übungen</h2>
${exerciseList(unit)}
<div class="actions">
<button class="primary" data-act="done" data-mini="0">Einheit ${u} geschafft</button>
<button class="secondary" data-act="done" data-mini="1">Wenig Zeit – kurze Version geschafft</button>
</div>
<p class="small">Kurze Version: ${esc(p.short)}</p>`;
}

function planView() {
  const p = plan();
  return `${header()}
<p class="kicker">Plan</p>
<h1 class="big">${esc(p.title).replace('-', '\u2011')}</h1>
<p class="meta">${esc(p.subtitle)}</p>
<p class="note"><b>Aufwärmen:</b> ${esc(p.warmup)}<br><b>Dann:</b> ${esc(p.flow)}</p>
<div style="height:1.2rem"></div>
${['A', 'B'].map((u) => `<section class="unit"><h2><span class="badge">${u}</span>${esc(p.units[u].title)}</h2>${exerciseList(p.units[u])}</section>`).join('')}
<p class="note"><b>Wenig Zeit?</b> ${esc(p.short)}</p>
<p class="note"><b>Steigern:</b> ${esc(p.progress)}</p>`;
}

function listView() {
  const p = plan();
  const months = byMonth(state.ticks, state.person);
  return `${header()}
<p class="kicker">Strichliste</p>
<h1 class="big">${esc(p.name)}</h1>
<p class="meta">Ein Kästchen pro Einheit · abwechselnd A und B · ${esc(p.goalText)}</p>
${months.map(({ month, ticks }) => {
    const n = Math.max(p.goal, ticks.length);
    const boxes = Array.from({ length: n }, (_, i) => {
      const t = ticks[i];
      if (!t) return `<span class="box" aria-hidden="true">${i % 2 ? 'B' : 'A'}</span>`;
      const day = Number(t.date.slice(8, 10));
      return `<button class="box on${t.mini ? ' mini' : ''}" data-act="untick" data-id="${esc(t.id)}" aria-label="Einheit ${t.unit} am ${day}.${t.mini ? ', kurz' : ''} – antippen zum Entfernen">${t.unit}<small>${day}.${t.mini ? ' kurz' : ''}</small></button>`;
    }).join('');
    const pct = Math.min(100, Math.round((ticks.length / p.goal) * 100));
    return `<section class="month"><div class="month-head"><h3>${esc(monthName(month))}</h3><span class="count"><b>${ticks.length}</b> von ${p.goal}</span></div>
<div class="bar"><i style="width:${pct}%"></i></div><div class="boxes">${boxes}</div></section>`;
  }).join('')}
<p class="legend">Helle Kästchen sind kurze Einheiten. Strich antippen, um ihn zu entfernen.</p>`;
}

function syncView() {
  const token = store.get(KEY.token);
  const last = store.get(KEY.last);
  const dirty = store.get(KEY.dirty) === '1';
  const err = state.sync.error;
  let status;
  if (!token) status = '<p class="note warn"><b>Noch nicht eingerichtet.</b> Die Striche liegen bisher nur auf diesem Gerät.</p>';
  else if (state.sync.busy) status = '<p class="note">Gleicht gerade ab …</p>';
  else if (err) status = `<p class="note warn"><b>${err.kind === 'offline' ? 'Gerade keine Verbindung.' : err.kind === 'auth' ? 'Der Schlüssel klappt nicht.' : 'Abgleich hat nicht geklappt.'}</b> ${err.kind === 'auth' ? 'Vielleicht abgelaufen oder ohne Schreibrecht. Bitte einen neuen einfügen.' : 'Die Striche bleiben auf dem Gerät und werden später nachgeschickt.'}</p>`;
  else status = `<p class="note ok"><b>Abgleich aktiv.</b> ${last ? `Zuletzt: ${new Date(last).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })} Uhr.` : ''}${dirty ? ' Es wartet noch etwas.' : ''}</p>`;
  return `${header()}
<p class="kicker">Abgleich</p>
<h1 class="big">Geräte verbinden</h1>
<p class="meta">Die Striche landen in einem privaten GitHub-Repository. So sehen alle verbundenen Geräte dasselbe.</p>
${status}
${token ? `<div class="row"><button class="secondary" data-act="syncnow">Jetzt abgleichen</button><button class="secondary" data-act="share">Anderes Gerät verbinden</button><button class="secondary" data-act="copykey">Schlüssel kopieren</button></div>
<p class="small">„Anderes Gerät verbinden“ teilt einen Link mit dem Schlüssel. Nur an eigene Geräte oder an Laura schicken. In der App auf dem Home-Bildschirm geht auch: Schlüssel kopieren und dort einfügen.</p>` : ''}
<form data-form="token" class="field"><label for="tok">${token ? 'Neuen Schlüssel einfügen' : 'Schlüssel einfügen'}</label>
<input id="tok" type="password" name="token" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…">
<button class="primary" type="submit">Speichern und abgleichen</button></form>
${token ? '<div class="row"><button class="secondary danger" data-act="forget">Schlüssel von diesem Gerät entfernen</button></div>' : ''}
<h2>Schlüssel anlegen (einmal)</h2>
<ol class="steps">
<li>Auf GitHub <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">einen neuen fein abgestuften Token anlegen</a>.</li>
<li>Name: „Turm-Training“. Ablauf: so lang wie möglich.</li>
<li>Repository access: <b>Only select repositories</b> → <b>turm-training-daten</b>.</li>
<li>Permissions → Repository → <b>Contents: Read and write</b>. Sonst nichts.</li>
<li>Token kopieren und hier einfügen. Auf weiteren Geräten dann „Anderes Gerät verbinden“ nutzen.</li>
</ol>`;
}

function tabbar() {
  const tabs = [['heute', 'Heute'], ['plan', 'Plan'], ['liste', 'Strichliste'], ['sync', 'Abgleich']];
  const warn = !store.get(KEY.token) || state.sync.error?.kind === 'auth';
  return `<nav class="tabbar" aria-label="Bereiche">${tabs.map(([id, label]) => `<button class="tab" data-act="view" data-v="${id}" ${state.view === id ? 'aria-current="page"' : ''}>${I[id]}<span>${label}</span>${id === 'sync' && warn ? '<span class="dot" aria-hidden="true"></span>' : ''}</button>`).join('')}</nav>`;
}

function render() {
  document.documentElement.dataset.person = state.person;
  if (store.get(KEY.ok) !== '1') { root.innerHTML = lockView(); return; }
  const views = { heute: todayView, plan: planView, liste: listView, sync: syncView };
  const keepTok = root.querySelector('#tok')?.value;
  root.innerHTML = `<div class="wrap">${views[state.view]()}</div>${tabbar()}`;
  if (keepTok) root.querySelector('#tok').value = keepTok;
}

/* ---------- Meldung ---------- */
let toastId;
function toast(text) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = text;
  document.body.append(el);
  clearTimeout(toastId); toastId = setTimeout(() => el.remove(), 2800);
}

/* ---------- Abgleich ---------- */
async function syncNow({ quiet = true } = {}) {
  const token = store.get(KEY.token);
  if (!token || state.sync.busy) return;
  state.sync.busy = true; if (state.view === 'sync') render();
  try {
    const merged = await createSync({ token }).push(state.ticks);
    state.ticks = mergeTicks(state.ticks, merged); // Striche, die während des Abgleichs dazukamen, bleiben
    save();
    const stillNew = state.ticks.length !== merged.length;
    store.set(KEY.dirty, stillNew ? '1' : null);
    store.set(KEY.last, new Date().toISOString());
    state.sync.error = null;
    if (!quiet) toast('Abgeglichen ✓');
    if (stillNew) setTimeout(() => syncNow(), 500);
  } catch (err) {
    state.sync.error = { kind: err.kind || 'other', message: err.message };
    if (!quiet) toast(err.kind === 'offline' ? 'Gerade keine Verbindung' : 'Abgleich hat nicht geklappt');
  } finally {
    state.sync.busy = false;
    render();
  }
}

function changed() {
  save();
  store.set(KEY.dirty, '1');
  render();
  syncNow();
}

/* ---------- Pause-Uhr ---------- */
function toggleTimer() {
  if (state.timer) { clearInterval(state.timer.id); state.timer = null; render(); return; }
  const timer = { left: plan().pause[1], end: Date.now() + plan().pause[1] * 1000 };
  timer.id = setInterval(() => {
    timer.left = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000));
    if (timer.left === 0) {
      clearInterval(timer.id);
      navigator.vibrate?.([200, 100, 200]);
      setTimeout(() => { if (state.timer === timer) { state.timer = null; render(); } }, 4000);
    }
    const label = root.querySelector('.pause span');
    if (label) { // nur die Uhr neu zeichnen, damit nichts springt
      label.textContent = timer.left > 0 ? `Pause läuft · ${timer.left} s` : 'Weiter geht’s!';
      root.querySelector('.pause').className = `pause ${timer.left > 0 ? 'running' : 'done'}`;
    }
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
  if (!el) return;
  const act = el.dataset.act;
  if (act === 'view') { state.view = el.dataset.v; render(); window.scrollTo(0, 0); }
  if (act === 'person') { state.person = el.dataset.p; store.set(KEY.person, state.person); state.unit = null; state.rounds.clear(); render(); }
  if (act === 'swap') { const cur = state.unit || nextUnit(state.ticks, state.person); state.unit = cur === 'A' ? 'B' : 'A'; render(); }
  if (act === 'round') { const r = Number(el.dataset.r); state.rounds.has(r) ? state.rounds.delete(r) : state.rounds.add(r); render(); }
  if (act === 'timer') toggleTimer();
  if (act === 'done') {
    const unit = state.unit || nextUnit(state.ticks, state.person);
    const mini = el.dataset.mini === '1';
    state.ticks = mergeTicks(state.ticks, [newTick(state.person, unit, mini)]);
    state.unit = null; state.rounds.clear();
    if (state.timer) { clearInterval(state.timer.id); state.timer = null; }
    changed();
    window.scrollTo(0, 0);
    const { count } = monthStats();
    toast(`Einheit ${unit}${mini ? ' (kurz)' : ''} abgehakt · ${count} von ${plan().goal} im Monat`);
  }
  if (act === 'untick') {
    const t = state.ticks.find((x) => x.id === el.dataset.id);
    if (!t) return;
    const day = new Date(t.date + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
    if (!confirm(`Strich für Einheit ${t.unit} vom ${day} entfernen?`)) return;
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
  setTimeout(() => toast('Gerät verbunden ✓'), 300);
  return true;
}
takeLinkToken();
window.addEventListener('hashchange', () => { if (takeLinkToken()) { render(); syncNow(); } });
render();
if (store.get(KEY.ok) === '1') syncNow();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
window.addEventListener('online', () => syncNow());
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
