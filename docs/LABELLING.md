# Auftragsklärung — Leitfaden für das Labelling

**Bezieht sich auf:** `docs/POLICY.md` v1.13
**Stand:** 24.12.2026

> **Note for English-speaking readers.** This is the annotation guide for the
> golden set used to evaluate the Auftragsklärung system. `docs/POLICY.md`
> states what the business wants; this guide states how an annotator turns
> those decisions into labels, so that two annotators applying the same policy
> produce the same labels. It contains no business rules and no answers for
> individual test cases.

---

## Zweck

POLICY.md legt fest, wie eine Nachricht fachlich zu bewerten ist. Dieser
Leitfaden legt fest, wie das Ergebnis dieser Bewertung als Label in das
Golden Set eingetragen wird — so, dass zwei Annotatoren, die dieselbe
Nachricht nach POLICY.md bewerten, auch dasselbe eintragen.

Wohin eine Frage gehört, hängt davon ab, was ihre Antwort ändert:

| Die Antwort ändert … | Ort |
|---|---|
| … was das Unternehmen will | `docs/POLICY.md`, mit Versionssprung |
| … nur, wie eine bereits getroffene Bewertung eingetragen wird | dieser Leitfaden |
| … Prompt, Schema oder Code | `docs/decisions/`, die Datei des Bereichs |

Welche Regeln in POLICY.md über ein Feld entscheiden, zeigt die Spalte
„Maßgeblich“ unter „Zuordnung“. Eine Lösung für einen einzelnen Testfall steht
hier nicht: der Leitfaden wird auch dem zweiten Annotator vorgelegt und würde
dessen Urteil vorwegnehmen.

---

## Zuordnung

Das Golden Set verwendet die Feldnamen und Codewerte des Systems, damit
Label und Systemausgabe direkt verglichen werden können.

Codewerte sind Namen, keine Definitionen. Was eine Kategorie umfasst, steht
allein in POLICY.md, gleich was das englische Wort nahelegt.

### Begriffe und Felder

R-01 gilt für jedes Feld.

| Begriff in POLICY.md | Feld | Maßgeblich |
|---|---|---|
| Kategorien der Anliegen | `intents` | Begriffe, Kategorien, R-03, R-04, R-05, R-11 |
| Gewünschte Maßnahme | `requestedAction` | Begriffe, R-02, R-06, R-07 |
| Auftragsnummern | `orderNumbers` | R-02, R-08, R-09 |
| Kundennummern | `customerNumbers` | R-02, R-09 |
| Eskalationsmerkmale | `escalationSignals` | R-10, R-11 |
| Frist | `deadlineStated` | R-02, R-12 |
| Dringlichkeit | `urgency` | R-13 |

### Kategorien

| POLICY.md | Codewert |
|---|---|
| Auftragsstatus | `order_status` |
| Reklamation | `complaint` |
| Kaufanfrage | `purchase_inquiry` |
| Rechnungsfrage | `invoice_question` |
| Stornierung | `cancellation` |
| Dokumentenanforderung | `document_request` |
| Werbung | `spam` |
| Sonstiges | `other` |

### Eskalationsmerkmale

| POLICY.md | Codewert |
|---|---|
| Wiederholte Kontaktaufnahme | `repeat_contact` |
| Angedrohte Stornierung | `threat_to_cancel` |
| Produktionsstillstand | `production_halt` |
| Angekündigte rechtliche Schritte | `legal_threat` |

### Dringlichkeit

| POLICY.md | Codewert |
|---|---|
| Hoch | `high` |
| Mittel | `medium` |
| Niedrig | `low` |

---

## Reihenfolge

Gelabelt wird in der Reihenfolge der Abschnitte von POLICY.md:

1. Einordnung → `intents`
2. Gewünschte Maßnahme → `requestedAction`
3. Auftrags- und Kundenbezug → `orderNumbers`, `customerNumbers`
4. Dringlichkeit → `escalationSignals`, `deadlineStated`, zuletzt `urgency`

Spätere Schritte hängen von früheren ab: die gewünschte Maßnahme von der
Kategorie (R-07), die Dringlichkeit von Eskalationsmerkmalen und Frist (R-13).

---

## Konventionen je Feld

Alle Beispiele sind erfunden und stammen nicht aus dem Golden Set.

### `intents`

Die Codewerte der Kategorien aller Anliegen, als Menge: Reihenfolge ohne
Bedeutung, jeder Codewert höchstens einmal, mindestens einer. Enthält eine
Nachricht zwei Anliegen derselben Kategorie, steht deren Codewert trotzdem
nur einmal.

Keine Konfidenzwerte: sie sind die Selbsteinschätzung des Modells, und einen
richtigen Wert dafür gibt es nicht.

Beispiel: Eine Nachricht fragt nach dem Stand eines Auftrags und bittet
außerdem um ein Datenblatt → `["order_status", "document_request"]`.

### `requestedAction`

Knapp, auf Deutsch (R-02) und in eigenen Worten, mit dem Verb im Infinitiv am
Ende: „Liefertermin mitteilen“, „Datenblatt zusenden“. Mehrere Maßnahmen
stehen in einem Eintrag, durch Semikolon getrennt. Keine Maßnahme → `null`.

Eine Bestätigung ist eine eigene Maßnahme (R-06), wenn der Kunde ausdrücklich
darum bittet, dass wir eine Maßnahme bestätigen. Es zählt allein, ob die
Bitte im Text steht, nicht ob wir ohnehin bestätigen würden:

- „Bitte ändern Sie die Liefermenge auf 40 Stück und bestätigen Sie uns die
  Änderung.“ → „Liefermenge auf 40 Stück ändern; Änderung bestätigen“
- „Bitte ändern Sie die Liefermenge auf 40 Stück.“ → „Liefermenge auf 40
  Stück ändern“. Der Kunde erwartet sicher eine Antwort; um eine Bestätigung
  gebeten hat er aber nicht.

Was sich einzeln erledigen lässt, ist eine eigene Maßnahme und wird nicht mit
„und“ zusammengefasst, auch wenn das Verb dasselbe ist. Dieselbe Bitte zu
mehreren Aufträgen, Rechnungen oder Artikeln bleibt dagegen eine Maßnahme,
nicht eine je Nummer:

- „Bitte senden Sie uns die Preisliste und das Maßblatt der Kupplung.“ →
  „Preisliste zusenden; Maßblatt der Kupplung zusenden“
- „Bitte stornieren Sie die Aufträge A-70214 und A-70388.“ → „Aufträge
  A-70214 und A-70388 stornieren“

Eine Bitte, die dem schon Verlangten nichts hinzufügt, etwa um Erledigung oder
um Rückmeldung, ist keine eigene Maßnahme. Verlangt der Kunde sonst nichts, ist
sie die Maßnahme:

- „Bitte senden Sie uns die Preisliste und geben Sie uns bis Dienstag
  Rückmeldung.“ → „Preisliste zusenden“
- „Die Kupplung passt nicht. Wir bitten um Rückmeldung.“ → „Rückmeldung geben“

Verglichen werden die Zahl der Maßnahmen und ob überhaupt ein Eintrag
vorhanden ist, nicht der Wortlaut. Der Eintrag zwingt dazu, die Stelle zu
finden, an der der Kunde etwas verlangt.

### `orderNumbers`, `customerNumbers`

Eingetragen wird die Nummer selbst, genau wie geschrieben, ohne umgebende
Wörter: `"A-70315"`, nicht `"Auftrag A-70315"`. Ein fehlendes Präfix wird
nicht ergänzt (R-09, Stufe 2): „Kundennr. 55120“ → `"55120"`.

Reihenfolge ohne Bedeutung; jede Nummer höchstens einmal, auch wenn sie in
der Nachricht mehrfach vorkommt. Keine Nummer → `[]`.

### `escalationSignals`

Die Codewerte der Merkmale, als Menge: Reihenfolge ohne Bedeutung, jeder
Codewert höchstens einmal. Kein Merkmal → `[]`.

Eine Frist ist kein Eskalationsmerkmal; sie wird unter `deadlineStated`
eingetragen. Warum es keinen Codewert für Fristen gibt: docs/EXPLANATIONS.md.

### `deadlineStated`

Eingetragen wird nur die Zeitangabe samt dem Wort, das sie einleitet (etwa
„bis“, „spätestens“, „innerhalb“), ohne Verb und ohne den Rest des Satzes. Der
Wortlaut bleibt unverändert, einschließlich Groß- und Kleinschreibung, und
wird nicht übersetzt (R-02). Ein Satzzeichen am Satzende gehört nicht dazu,
der Punkt eines Datums wie „12.06.“ schon.

- „Wir erwarten Ihre Rückmeldung spätestens am 12.06., da unsere Planung
  davon abhängt.“ → `"spätestens am 12.06."`
- „Bitte klären Sie das innerhalb von drei Werktagen.“ →
  `"innerhalb von drei Werktagen"`
- „Please confirm by end of next week.“ → `"by end of next week"`

Keine Frist → `null`.

### `urgency`

Nach R-13, von Hand, und nur aus den bereits eingetragenen Werten von
`escalationSignals` und `deadlineStated`, nicht aus dem Gesamteindruck der
Nachricht. Das Modell liefert dieses Feld nicht; das System berechnet es im
Code, und das Label prüft diese Berechnung. Deshalb nicht mit dem Code
berechnen: er würde sonst mit sich selbst verglichen.

Beispiel: `escalationSignals: ["repeat_contact"]` und
`deadlineStated: "spätestens am 12.06."` → `"medium"`. Beide gehören zur
mittleren Stufe, und Merkmale addieren sich nicht (R-13).

### `policyVersion`

Die Version von POLICY.md, gegen die der Fall zuletzt geprüft wurde, etwa
`"v1.2"`. Wird ein Fall nach einer Änderung von POLICY.md erneut geprüft,
wird die Version angehoben, auch wenn sich kein Label ändert.

### `notes`

Optional. Je Feld ein kurzer Regelverweis, wo das Feld nicht offensichtlich
war (siehe Zweifelsfälle), etwa `deadlineStated: "R-12: …"`. Die meisten
Fälle brauchen keinen.

---

## Zweifelsfälle

Wer bei einem Feld länger als etwa 30 Sekunden zögert, klärt vor dem
Weiterlabeln, wo die Antwort steht. Davon hängt ab, was zu tun ist.

**Die Antwort steht in POLICY.md, sie war nur schwer zu finden.** Der Wert
wird eingetragen; optional wird unter `notes` vermerkt, wo die Antwort
steht. Sonst ist nichts zu tun: auch der zweite Annotator hat POLICY.md.

> Beispiel: „Bitte grüßen Sie Herrn Schmidt.“ klingt wie eine Bitte. Dass es
> kein Anliegen ist, steht nicht in den Regeln, sondern unter Begriffe
> (Grußformeln).

**Die Antwort steht nirgends und betrifft nur die Schreibweise.** Die
Antwort wird als Konvention unter „Konventionen je Feld“ eingetragen, damit
auch der zweite Annotator sie kennt — `notes` bekommt er nicht zu sehen.
Die Konvention gilt für alle Fälle; bereits gelabelte Fälle werden daraufhin
nachgesehen.

> Beispiel: „bis spätestens Freitag, 12 Uhr“ ist nach R-12 eine Frist. Offen
> ist nur, ob „12 Uhr“ zum Eintrag gehört.

**Die Antwort steht nirgends und betrifft den Wert selbst**, oder zwei
Regeln widersprechen sich. Das ist eine Lücke in POLICY.md. Das Labeln
stoppt. POLICY.md wird ergänzt und die Version erhöht; die bereits
gelabelten Fälle, die die betroffene Regel berühren, werden erneut geprüft.
Erst dann geht es weiter.

> Beispiel: „Wir überlegen, den Auftrag A-12345 zu stornieren.“ ist keine
> erklärte Stornierung und nach R-11 auch keine Drohung, weil die Bedingung
> fehlt.

Unterscheidung der letzten beiden Fälle: Würden zwei Annotatoren, die sich
fachlich einig sind, trotzdem Verschiedenes eintragen? Dann betrifft die
Frage die Schreibweise. Könnten sie fachlich verschiedener Meinung sein?
Dann ist es eine Lücke in POLICY.md.

Konventionen sind allgemein formuliert und nennen keinen Testfall.
