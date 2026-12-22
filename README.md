# Duo

Früher „Turm-Training“. Adresse, Repository und Speichernamen heißen weiter so.

Web-App mit Cedriks und Lauras Trainingsplänen für den Fitnessturm: Plan ansehen, Einheiten abhaken, Strichliste pro Monat. Fürs Handy gebaut, läuft auch im Browser.

- Adresse: https://cedrikbrhl.github.io/turm-training/
- Kennwort: ein einfacher Sichtschutz, kein echter Schutz. Die Pläne stehen öffentlich in diesem Repository.
- Striche liegen zuerst auf dem Gerät. Mit Schlüssel werden sie mit `striche.json` im privaten Repository `cedrikbrhl/turm-training-daten` abgeglichen.

## Abgleich einrichten (einmal)

1. Auf GitHub einen fein abgestuften Token anlegen: https://github.com/settings/personal-access-tokens/new
   - Repository access: Only select repositories → `turm-training-daten`
   - Permissions → Repository → Contents: Read and write
2. In der App unter „Abgleich“ einfügen.
3. Weitere Geräte: „Anderes Gerät verbinden“ (Link per AirDrop oder Nachricht) oder „Schlüssel kopieren“ und dort einfügen.

iPhone: Die App auf dem Home-Bildschirm hat einen eigenen Speicher. Kennwort und Schlüssel dort einmal eingeben.

## Aufbau

- `site/plans.js`: die beiden Pläne (Text der Merkblätter vom 06.12.2026)
- `site/logic.js`: Striche zusammenführen, nächste Einheit, Monate
- `site/sync.js`: Abgleich über die GitHub-Schnittstelle (lädt, führt zusammen, schreibt; bei Konflikt nochmal)
- `site/app.js`: Oberfläche
- Tests: `npm test`
- Veröffentlichung: GitHub Actions bei jedem Push auf `main`

Plan ändern: Text in `site/plans.js` anpassen, testen, pushen. Bei Änderungen an Dateien die Zahl in `CACHE` in `site/sw.js` erhöhen.
