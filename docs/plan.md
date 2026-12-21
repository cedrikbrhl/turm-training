# Turm-Training Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Statische Web-App (GitHub Pages) mit Cedriks und Lauras Turm-Plänen, Abhaken je Einheit und Abgleich über ein privates GitHub-Repository.

**Architecture:** Reines HTML/CSS/JS ohne Bauschritt (ES-Module). Reine Logik (`logic.js`) und Abgleich (`sync.js`) sind getrennt und mit `node --test` geprüft; `app.js` zeichnet die Ansichten. Daten liegen zuerst in `localStorage`, der Abgleich schreibt `striche.json` in `cedrikbrhl/turm-training-daten` über die GitHub-Contents-API.

**Tech Stack:** Vanilla JS (ES2022), Node 22 `node:test`, GitHub Pages über Actions.

**Spec:** `docs/design.md`

## Global Constraints

- Kennwort `0910`; einmal pro Gerät, danach gemerkt.
- Ziel pro Monat: Cedrik 12, Laura „8–12“ (12 Kästchen).
- Pausen: Cedrik 45–60 s, Laura 30–60 s (Uhr startet mit 60 s).
- Seite `noindex`, `robots.txt` sperrt alles.
- Schlüssel (Token) nie im Code, nie im Repository; nur in `localStorage` des Geräts. Link-Format `…/#sync=<token>`, sofort per `history.replaceState` aus der Adresse entfernen.
- Texte auf Deutsch, einfache Sprache.

## Review Focus

- Gleichzeitiges Abhaken auf zwei Geräten → beide Striche bleiben (Konflikt 409/422 → neu laden, zusammenführen, nochmal).
- Kein Netz / GitHub nicht erreichbar → Strich bleibt lokal, Hinweis „noch nicht abgeglichen“, später nachsenden.
- Schlüssel ungültig oder abgelaufen (401/403/404) → klare Meldung in Einstellungen, lokale Striche bleiben.
- Leere oder fehlende `striche.json` (404 beim ersten Mal) → Datei wird angelegt.
- Monatswechsel und Zeitzone: Datum ist das lokale Datum des Geräts (`YYYY-MM-DD`), nicht UTC.

---

### Task 1: Reine Logik

**Files:** Create `site/logic.js`, `test/logic.test.js`, `package.json`

**Interfaces – Produces:**
- `mergeTicks(a: Tick[], b: Tick[]): Tick[]` — Vereinigung nach `id`; ist einer `deleted`, gewinnt `deleted`; sortiert nach `at`.
- `liveTicks(ticks, person): Tick[]` — nicht gelöscht, nur diese Person.
- `nextUnit(ticks, person): 'A'|'B'` — Gegenteil der letzten lebenden Einheit, sonst `'A'`.
- `byMonth(ticks, person): {month:'YYYY-MM', ticks:Tick[]}[]` — neuester Monat zuerst, aktueller Monat immer dabei.
- `localDate(d: Date): 'YYYY-MM-DD'`, `newTick(person, unit, mini, now=new Date()): Tick`.

- [ ] Tests: Vereinigung zweier Listen mit gemeinsamer und je eigener id → 3 Striche; gelöscht gewinnt in beide Richtungen; `nextUnit` leer → A, nach A → B, gelöschter letzter Strich zählt nicht; `byMonth` mit Strichen im Nov und Dez → zwei Gruppen, Dez zuerst; `localDate(new Date(2026,11,31,23,30))` → `2026-12-31`.
- [ ] Rot, dann implementieren, dann grün (`npm test`).

### Task 2: Abgleich

**Files:** Create `site/sync.js`, `test/sync.test.js`

**Interfaces – Produces:**
- `createSync({token, repo='cedrikbrhl/turm-training-daten', path='striche.json', fetch})` → `{ pull(): Promise<{ticks, sha}>, push(localTicks): Promise<Tick[]> }`.
- `push` lädt, führt zusammen, schreibt mit `sha`; bei 409/422 bis zu 3 Versuche; 404 beim Laden → leere Liste, Schreiben ohne `sha`.
- Fehler als `SyncError` mit `kind: 'auth'|'offline'|'other'`.
- `readLinkToken(hash: string): string|null` liest `#sync=…`.
- Inhalt base64 mit UTF-8 (`TextEncoder`), JSON `{version:1, ticks:[…]}`.

- [ ] Tests mit Schein-`fetch`: 404 → anlegen ohne sha; Konflikt beim ersten PUT → zweiter Versuch enthält beide Striche; 401 → `kind:'auth'`; fetch wirft → `kind:'offline'`; `readLinkToken('#sync=abc')` → `abc`.
- [ ] Rot, implementieren, grün.

### Task 3: Pläne und Oberfläche

**Files:** Create `site/plans.js`, `site/app.js`, `site/index.html`, `site/app.css`, `site/manifest.webmanifest`, `site/sw.js`, `site/robots.txt`, `site/icon-180.png`, `site/favicon.png`

- `plans.js` exportiert `PLANS = { cedrik: {...}, laura: {...} }` mit Titel, Untertitel, Aufwärmen, Ablauf, `goal`, `goalText`, `pause:[min,max]`, `units:{A:{title, exercises:[{name, reps, how, easier, harder}]}, B:{…}}`, `short`, `progress` — wortgetreu aus den Merkblättern.
- `app.js`: Sperre, Personwahl, Leiste (Heute, Plan, Liste, Abgleich), Runden 1–3, Pausen-Uhr, „Einheit geschafft“, „Wenig Zeit“, Strich entfernen mit Rückfrage, Einstellungen (Schlüssel einfügen, Gerät verbinden per `navigator.share`/Kopieren, Status).
- Abgleich beim Start, nach Abhaken, bei `visibilitychange`→sichtbar und `online`.
- [ ] Im Browser prüfen: Handy 390 px und Desktop, hell/dunkel.

### Task 4: Veröffentlichen

**Files:** Create `.github/workflows/pages.yml`, `README.md`

- Öffentliches Repo `cedrikbrhl/turm-training`, Actions: `npm test`, dann `site/` auf Pages.
- Privates Repo `cedrikbrhl/turm-training-daten` mit leerer `striche.json` (`{"version":1,"ticks":[]}`).
- [ ] Live-Adresse im Browser öffnen, Kennwort, Abhaken ohne Schlüssel.
