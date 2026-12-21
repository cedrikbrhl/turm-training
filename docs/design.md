# Turm-Training: Web-App für Cedriks und Lauras Trainingspläne

Stand 21.12.2026. Freigabe: Cedrik „Klingt gut, starte damit mal“ (raw/2026-12-21/training-app/kennwort-und-start.txt).

## Absicht

Die beiden A4-Merkblätter (Cedriks und Lauras Turm-Training) als Handy-App wie der News Hub: Plan schnell sehen, Einheit abhaken statt Strichliste auf Papier, Abgleich zwischen Geräten. Mobile first, am Mac im Browser auch gut.

## Ziele

- Beim Öffnen sofort sehen: wer, welche Einheit ist dran, welche Übungen.
- Mit einem Tipp „Einheit geschafft“ (oder „Wenig Zeit“, zählt auch) abhaken.
- Strichliste pro Monat mit Ziel (Cedrik 12, Laura 8–12), auch die Vormonate.
- Abgleich zwischen Cedriks iPhone, Mac und Lauras Handy; ohne Netz abhaken, später nachsenden.

## Nicht-Ziele

- Kein Bearbeiten der Pläne in der App (Änderungen macht Claude im Code).
- Keine Statistik, keine Gewichte/Wiederholungen protokollieren, keine Erinnerungen.
- Kein echter Zugriffsschutz: Die Kennwortsperre ist ein Sichtschutz.

## Anti-Ziele

- Darf nicht mehr Aufwand machen als der Zettel am Turm.
- Kein Strich darf beim Abgleich verloren gehen.

## Rahmen

- Kennwort „0910“ (Cedrik). Öffentlich auf GitHub Pages, für Suchmaschinen gesperrt.
- Kein neues Konto, kein Server; GitHub-Konto `cedrikbrhl` ist vorhanden.

## Wege (betrachtet)

1. Nur auf dem Gerät speichern: einfach, aber kein Abgleich. Verworfen.
2. **Private Ablage bei GitHub (gewählt):** privates Repository `turm-training-daten` mit `striche.json`; die App liest und schreibt über die GitHub-Schnittstelle mit einem Schlüssel (fein abgestufter Token, nur dieses Repository, nur Inhalte).
3. Abgleich-Dienst (Supabase o. ä.): eleganter, aber neues Konto. Verworfen.
4. Eigener Server: gibt es noch nicht.

**Änderung gegenüber dem Chat-Vorschlag (Claudes Entscheidung):** Geplant war, den Schlüssel mit dem Kennwort zu verschlüsseln. Mit „0910“ (10.000 Möglichkeiten) wäre das in Sekunden geknackt, der Schlüssel wäre praktisch öffentlich. Deshalb kommt der Schlüssel nicht in die Seite. Cedrik fügt ihn einmal pro Gerät ein; für weitere Geräte gibt es „Gerät verbinden“: ein Link mit dem Schlüssel hinter `#`, der per AirDrop oder Nachricht geteilt wird. Der Teil hinter `#` geht nie an einen Server; die App entfernt ihn sofort aus der Adresse.

## Aufbau

- **Sperre:** Kennwort einmal eingeben, das Gerät merkt es sich.
- **Person:** „Cedrik“ oder „Laura“ oben umschaltbar (gemerkt). Beide sehen damit auch die Striche des anderen (Claudes Entscheidung, die Frage blieb offen).
- **Leiste unten:** Heute · Plan · Strichliste · Einstellungen (Abgleich).
- **Heute:** „Heute dran: Einheit B“ (Gegenteil der letzten abgehakten Einheit, Start mit A). Aufwärmen, Übungskarten mit Wiederholungen, „Leichter/Schwerer“ zum Aufklappen. Runden 1–3 zum Antippen, Pausen-Uhr (Cedrik 45–60 s, Laura 30–60 s). Unten „Einheit geschafft“ und „Wenig Zeit – Mini zählt auch“. Andere Einheit wählbar.
- **Plan:** beide Einheiten vollständig, wie das Merkblatt, mit „So läuft es“, „Wenig Zeit?“, „Steigern“.
- **Strichliste:** Monat mit Kästchen A/B, Fortschritt zum Ziel, Vormonate. Strich antippen → entfernen (mit Rückfrage).
- **Ohne Netz:** Service Worker wie beim News Hub; Striche liegen zuerst auf dem Gerät.

## Daten und Abgleich

- Strich: `{id, person, unit: "A"|"B", mini: bool, date: "YYYY-MM-DD", at: ISO-Zeit, deleted?: true}`.
- Zusammenführen: nach `id` vereinigen; gelöscht gewinnt. Dadurch gehen gleichzeitige Striche nie verloren.
- Schreiben: Datei laden (mit `sha`), zusammenführen, mit `sha` schreiben; bei Konflikt (409/422) neu laden und wiederholen.
- Abgleich beim Öffnen, nach jedem Abhaken und beim Zurückkehren in die App.

## Dem Bauenden überlassen

Gestaltung im Stil des News Hub (System-Schrift, fett, hell/dunkel, Leiste unten), Symbol, Texte, Tests für Logik (Zusammenführen, nächste Einheit, Monate).
