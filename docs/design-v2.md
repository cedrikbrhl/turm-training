# Turm-Training v2: Icon, Optik, Stufen, Figuren, Team, Gamification

Stand 21.12.2026. Freigabe: Cedrik „Klingt gut. Laura vielleicht pink statt Violette“ (raw/2026-12-21/training-app/v2-ja-laura-pink.txt). Wunsch: raw/2026-12-21/training-app/icon-optik-gamification.txt.

## Absicht
Weniger Text, mehr Bild und Farbe, Stufen direkt in der App, Übungen als Bild, den Fortschritt des anderen sehen (ohne ihn zu ändern), sanfte Belohnungen. Kein Druck: keine Erinnerungen, keine Bestenliste, kein Punkteabzug.

## Entscheidungen
- Farben: Cedrik Orange, Laura Pink; App-Icon Verlauf Orange→Pink mit weißem Turm.
- Schrift: `ui-rounded` (SF Pro Rounded), Fallback System; nichts nachladen.
- „Wer bist du?“ einmal pro Gerät (`tt-me`). Abhaken und Stufen nur für sich selbst; der andere nur ansehen.
- Ansichten: Heute · Plan · Fortschritt · Mehr (Abgleich, Person).
- Übungskarte: Figur (SMIL-Animation Start↔Ende), Name, Wiederholungen, Stufen-Schalter Leichter/Normal/Schwerer mit Text der Stufe; „Wie geht das?“ zum Aufklappen.
- Stufen werden gemerkt und abgeglichen: `levels` in `striche.json` (Version 2), je Eintrag `{id:"person:A1", person, key, level, at}`, neuester gewinnt. Die alte Hauptseite schreibt nur `ticks`; die Testseite ergänzt die Stufen beim nächsten Abgleich wieder aus dem Gerät.
- Gamification: Konfetti + Vibrieren beim Abhaken, Monats-Strichliste (zeichnet den neuen Strich ein; statt des zuerst genannten Rings, Claudes Entscheidung beim Bauen: passt zum Wort „Strichliste“), Wochen-Serie (Cedrik 3, Laura 2 pro Woche; laufende Woche bricht nichts ab), Abzeichen, gemeinsamer Monatsbalken.
- Abzeichen: Erste Einheit, 10/25/50/100 Einheiten, Monatsziel (Cedrik 12, Laura 8), 4 Wochen Serie, Erste schwerere Stufe, 3 kurze Einheiten, A und B in einer Woche, Turm-Team (beide in derselben Woche).
- Testseite `/turm-training/test/` (Ordner `site/test/`), gleiche Daten und gleicher Schlüssel wie die Hauptseite.

## Umsetzung (Reihenfolge)
1. `site/test/logic.js`: `mergeLevels`, `levelOf`, `weekKey`, `streak`, `badges` + Tests.
2. `site/test/sync.js`: Version 2 mit `levels` + Tests.
3. `site/test/figures.js`: 11 Bewegungen als SVG mit Start- und Endhaltung.
4. `site/test/app.js`, `app.css`, `index.html`: neue Oberfläche.
5. Icon (PIL) für Test und später Hauptseite.
6. Prüfen: Handy/Desktop, hell/dunkel, Cedrik/Laura, ohne Schlüssel.

## Stand 21.12.2026 (gebaut)
- Laura: Monatsziel in der App 8 (untere Grenze von „8–12 im Monat“), Wochenziel 2; Cedrik 12 und 3.
- Schrift: `ui-rounded` greift in Safari (iPhone, Mac). Chrome kennt sie nicht und zeigt die normale Systemschrift.
- Icon: `tools/make_icon.py` (Verlauf Orange→Pink, weißer Turm mit Strichliste).
- Geprüft im Browser: Handy hell/dunkel, Desktop, Cedrik/Laura, Abhaken mit Konfetti, Abzeichen-Fenster, Stufenwahl, Fortschritt des anderen nur lesbar. 25 Tests grün.
