// Turm-Training: die beiden Merkblätter vom 06.12.2026 (Cedriks und Lauras Turm-Training), wortgetreu übernommen.
// Stufen je Übung: easier (Stufe 1), reps (2, Normal), harder (3), more[…] (4, 5) – more seit 21.12.2026 (Claudes Vorschlag, Cedrik: „Ja, bau es“).
// Seit 21.12.2026 nennt jede Stufe ihre Wiederholungen; „später mit Gewicht“ u. ä. gestrichen (Cedrik). Kein Zusatzgewicht für Laura (nur eine Kettlebell), Cedrik hat einen Rucksack.
// Abweichung seit 21.12.2026 (Cedriks Wunsch „Training auch bitte entsprechend anpassen“): Laura hat je eine Beinübung mehr,
// die Einheiten heißen nur noch A und B. Aufwärmen seit 21.12.2026 zwei Minuten mit lockerem Hängen (Cedrik: „Aufwärmen zwei Minuten ist gut.“). Die Beinübungen stehen hinten, damit gespeicherte Stufen (A1, A2 …) gültig bleiben.

export const PEOPLE = ['cedrik', 'laura'];

export const PLANS = {
  cedrik: {
    name: 'Cedrik',
    title: 'Cedriks Turm-Training',
    subtitle: 'Ganzkörper · 3× pro Woche · je 10–12 Minuten · Einheit A und B im Wechsel',
    warmup: '2 Minuten: 10 Scapula-Pull-ups, 10 Scapula-Push-ups, 10 Ausfallschritte, 20 s locker an der Stange hängen.',
    flow: '3 Runden 1 → 2 → 3 → 4, danach 45–60 s Pause. Jeder Satz endet mit 1–2 Wdh. Reserve.',
    pause: [45, 60],
    goal: 12,
    goalText: 'Ziel: 12 im Monat',
    perWeek: 3,
    minutes: '10–12',
    short: '1 Runde der nächsten Einheit und 30 s an der Stange hängen – zählt auch.',
    progress: 'Zweimal hintereinander alle Runden sauber geschafft? Dann die schwerere Variante.',
    units: {
      A: {
        title: 'Einheit A',
        exercises: [
          { name: 'Klimmzüge', fig: 'pullup', reps: '5–6', how: 'Obergriff, etwas breiter als schulterbreit. Aus dem vollen Hang, Kinn über die Stange.', easier: '4 Stück + 1 langsame Negative', harder: '5–6, oben 1 s halten', more: ['7–8, oben 1 s halten', '5–6 mit Rucksack (5 kg)'] },
          { name: 'Pause-Dips', fig: 'dips', reps: '6–8', how: 'Oberarme bis waagerecht, unten 2 s halten, kräftig hoch. Schultern weg von den Ohren.', easier: '8–10 ohne Pause', harder: '6–8, unten 3 s halten', more: ['8–10, unten 3 s halten', '6–8 mit Rucksack (5 kg)'] },
          { name: 'Split-Kniebeuge', fig: 'splitsquat', reps: '8/Seite', how: 'Hinterer Fuß auf Bank oder Stuhl, nicht am Turm. Kurzhantel vor der Brust halten.', easier: '8/Seite ohne Gewicht', harder: '8/Seite, schwerere Kurzhantel', more: ['10–12/Seite, schwerere Kurzhantel', '8/Seite, schwerere Kurzhantel, 3 s ablassen'] },
          { name: 'Hängendes Beinheben', fig: 'legraise', reps: '8–10', how: 'An der Stange hängen, Knie zur Brust, Becken einrollen, ohne Schwung absenken.', easier: '8–10 im Turm, Unterarme auf den Polstern', harder: '20–30 s L-Sit im Hang halten', more: ['30–40 s L-Sit im Hang halten', '5–8 Zehen zur Stange'] },
        ],
      },
      B: {
        title: 'Einheit B',
        exercises: [
          { name: 'Chin-ups, langsam', fig: 'chinup', reps: '5–6', how: 'Untergriff, schulterbreit. Zügig hoch, oben 1 s halten, 3 s ablassen.', easier: '5–6 in normalem Tempo', harder: '5–6, danach 20 s Halbhang halten', more: ['7–8, oben 1 s halten, 3 s ablassen', '5–6 mit Rucksack (5 kg)'] },
          { name: 'Pike-Liegestütze', fig: 'pike', reps: '8–10', how: 'Hüfte hoch wie ein umgedrehtes V, Kopf zwischen die Hände senken. Für die Schultern.', easier: '10–12 normale Liegestütze', harder: '8–10, Füße auf einer Bank', more: ['10–12, Füße auf der Bank', '8–10, Füße auf der Bank, 3 s ablassen'] },
          { name: 'Einbein-Kreuzheben', fig: 'rdl', reps: '8/Seite', how: 'Kurzhantel in der Gegenhand. Mit geradem Rücken kippen, hinteres Bein streckt mit.', easier: '8/Seite, hintere Fußspitze am Boden', harder: '8/Seite, schwerere Kurzhantel', more: ['10–12/Seite, schwerere Kurzhantel', '8/Seite, schwerere Kurzhantel, 3 s ablassen'] },
          { name: 'Hollow Hold', fig: 'hollow', reps: '20–30 s', how: 'Unterer Rücken fest am Boden, Arme und gestreckte Beine knapp über dem Boden.', easier: '20–30 s, Knie angewinkelt', harder: '20–30 s, Arme über dem Kopf', more: ['30–40 s, Arme über dem Kopf', '40–60 s, Arme über dem Kopf'] },
        ],
      },
    },
  },
  laura: {
    name: 'Laura',
    title: 'Lauras Turm-Training',
    subtitle: '2–3× pro Woche · je 10–12 Minuten · Einheit A und B im Wechsel',
    warmup: '2 Minuten: 10× Armkreisen, 10× Band vor der Brust auseinanderziehen, 5× Schulterblätter im Hang nach unten ziehen, 20 s locker an der Stange hängen.',
    flow: '3 Runden: Übung 1 → 2 → 3 → 4, danach 30–60 s durchatmen. Jeden Satz beenden, wenn noch 1–2 saubere Wiederholungen gehen. Technik vor Tiefe.',
    pause: [30, 60],
    goal: 8, // untere Grenze von „8–12 im Monat“
    goalText: 'Ziel: 8–12 im Monat',
    perWeek: 2,
    minutes: '10–12',
    short: '1 Runde der nächsten Einheit und 20–30 s an der Stange hängen – zählt auch.',
    progress: 'Zweimal hintereinander alle Runden sauber geschafft? Dann die schwerere Stufe.',
    units: {
      A: {
        title: 'Einheit A',
        exercises: [
          { name: 'Chin-ups', fig: 'chinup', reps: '1 + 2 Negative', how: 'Untergriff, schulterbreit. Hochziehen, bis das Kinn über der Stange ist. Negative: hochspringen oder hochsteigen, dann 3–5 s langsam bis zu gestreckten Armen ablassen.', easier: '4–6 Chin-ups mit Band (Knie oder Fuß im Loop)', harder: '2 saubere Chin-ups + 1 Negative', more: ['3 saubere Chin-ups', '4–5 saubere Chin-ups'] },
          { name: 'Erhöhte Liegestütze', fig: 'inclinepush', reps: '6–10', how: 'Hände auf Bank, Treppenstufe oder Fensterbank, nicht am Turm. So hoch, dass die Brust bis knapp an die Kante kommt. Der Körper bleibt ein gerades Brett.', easier: '6–10, höhere Auflage', harder: '6–10, niedrigere Auflage', more: ['5–8 am Boden', '8–12 am Boden'] },
          { name: 'Knieheben im Turm', fig: 'kneeraise', reps: '6–10', how: 'Unterarme auf die Polster, Rücken an die Lehne. Knie zur Brust ziehen, Becken dabei leicht einrollen. Langsam absenken, nicht schwingen.', easier: '6–10, Knie nur bis zur Hüfte', harder: '6–10, Beine fast gestreckt', more: ['8–10, Beine gestreckt', '6–8 an der Stange hängend, Knie zur Brust'] },
          { name: 'Goblet-Kniebeuge', fig: 'goblet', reps: '8–12', how: 'Kettlebell mit beiden Händen vor der Brust halten, Füße etwas breiter als hüftbreit. Hüfte nach hinten und unten, Knie zeigen in Richtung Zehen, Fersen bleiben am Boden. Nur so tief, wie der Rücken gerade bleibt.', easier: '8–12 ohne Gewicht, bis auf eine Bank setzen', harder: '8–12, 3 s ablassen', more: ['12–15, 3 s ablassen', '10–12, 3 s ablassen, unten 2 s halten'] },
        ],
      },
      B: {
        title: 'Einheit B',
        exercises: [
          { name: 'Dips mit Band', fig: 'dipsband', reps: '5–8', how: 'Loop über beide Griffe spannen, Knie hineinlegen. Mit geraden Armen starten, Schultern weg von den Ohren. Langsam absenken, hochdrücken. Nur so tief, wie es in der Schulter gut ist; Ziel 90°.', easier: '5–8 mit stärkerem Band', harder: '5–8 mit dünnerem Band', more: ['8–10 mit dünnerem Band', '3–5 ohne Band'] },
          { name: 'Kettlebell-Rudern', fig: 'row', reps: '8–12/Seite', how: 'Eine Hand auf Bank oder Stuhlkante, Rücken gerade. Kettlebell zur Hüfte ziehen, Ellbogen nah am Körper, langsam ablassen.', easier: '5–8/Seite', harder: '8–12/Seite, 3 s ablassen', more: ['12–15/Seite, 3 s ablassen', '10–12/Seite, 3 s ablassen, oben 1 s halten'] },
          { name: 'Schulter-Tippen', fig: 'shouldertap', reps: '6–10/Seite', how: 'Liegestützposition am Boden, Füße hüftbreit. Abwechselnd mit einer Hand die Gegenschulter antippen. Die Hüfte bleibt ruhig und kippt nicht zur Seite.', easier: '6–10/Seite, Knie am Boden', harder: '6–10/Seite, Füße enger, langsam tippen', more: ['10–12/Seite, Füße zusammen', '8–10/Seite, Füße auf einer Bank'] },
          { name: 'Ausfallschritte rückwärts', fig: 'lunge', reps: '6–8/Seite', how: 'Aufrecht stehen, mit einem Bein einen großen Schritt nach hinten. Beide Knie beugen, bis das hintere Knie knapp über dem Boden ist. Über die vordere Ferse zurück in den Stand.', easier: '6–8/Seite, am Turm festhalten, weniger tief', harder: '6–8/Seite, Kettlebell vor der Brust', more: ['10–12/Seite, Kettlebell vor der Brust', '8/Seite, Kettlebell vor der Brust, 3 s ablassen'] },
        ],
      },
    },
  },
};
