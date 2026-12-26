# Aufgabe: Nachrichten nach POLICY.md labeln

Du bist zweiter Annotator für einen Golden-Set-Test. Deine Labels werden mit
denen eines menschlichen Annotators verglichen; jede Abweichung wird einzeln
geprüft. Arbeite deshalb unabhängig und sorgfältig.

## Grundlagen

- **POLICY.md** (beigefügt) legt fest, wie eine Nachricht fachlich zu bewerten
  ist. Nur dieses Dokument entscheidet, welcher Wert richtig ist.
- **LABELLING.md** (beigefügt) legt fest, wie ein Wert einzutragen ist:
  Codewerte, Mengen, Wortlaut, `null`.

Regeln für deine Arbeit:

- Entscheide ausschließlich anhand von POLICY.md. Ergänze keine eigenen
  Annahmen darüber, was ein Unternehmen üblicherweise will.
- Halte dich an die Reihenfolge und die Konventionen aus LABELLING.md.
- Entscheide jede Nachricht für sich.
- Entscheidet POLICY.md einen Punkt nicht eindeutig, trage trotzdem den Wert
  ein, den du für den zutreffendsten hältst, und begründe ihn im Feld
  `unsicher` in einem Satz.

## Ausgabeformat

Antworte ausschließlich mit einem JSON-Array in einem Codeblock, ohne Text
davor oder danach. Ein Objekt je Nachricht, in der Reihenfolge der Vorlage:

```json
[
  {
    "id": "E-01",
    "labels": {
      "intents": ["<Codewert>"],
      "requestedAction": "<kurz, deutsch, Verb im Infinitiv am Ende> oder null",
      "orderNumbers": ["<wie geschrieben>"],
      "customerNumbers": [],
      "escalationSignals": [],
      "deadlineStated": "<Zeitangabe im Wortlaut> oder null",
      "urgency": "low | medium | high"
    },
    "unsicher": "<ein Satz; nur wenn POLICY.md den Fall nicht eindeutig entscheidet, sonst weglassen>"
  }
]
```

## Die Nachrichten

### E-23

```text
Betreff: Offener Palettentausch – Anlieferung vom 07.10.2026

Hallo,

bei der Anlieferung Ihrer Lieferung am Mittwoch (07.10., Lieferschein 88469) wurden uns 2 Europaletten abgestellt. Der Fahrer hatte leider keinen Tauschschein dabei und hat auch keine Leerpaletten wieder mitgenommen.

Unser Palettenkonto quillt gerade ohnehin über – veranlassen Sie bei der nächsten Tour eine Rückholung oder sollen wir die 2 Stück auf Ihrem Palettenkonto stehen lassen und beim nächsten Fahrer mitgeben?

Bitte kurz vermerken, Palettenschein-Nr. bei uns ist PS-1042.

Gruß
Andreas Fricke
Logistik

Fricke Baustahl & Montage GmbH
44149 Dortmund
```

### E-24

```text
Betreff: Reklamation – Undichte Kreiselpumpe aus Auftrag A-71605

Sehr geehrte Damen und Herren,

wir müssen Ihnen leider einen Defekt an der Kreiselpumpe melden, die wir im Rahmen von Auftrag A-71605 (Kundennummer K-31204) Mitte August bezogen haben.

Die Pumpe wurde Anfang September ordnungsgemäß in eine unserer Kühlschmierstoff-Anlagen eingebaut und ging am 14.09. in Betrieb. Bereits gestern, also nach geschätzt rund 120 Betriebsstunden, stellte der Betreiber massiven Leckageaustritt an der Wellendurchführung fest. Unser Servicetechniker war heute früh vor Ort und geht nach erster Sichtprüfung ohne Demontage von einer defekten Gleitringdichtung aus. Fördermedium ist eine Standard-Emulsion (ca. 40 °C, kein Trockenlauf laut Anlagenprotokoll).

Da wir das Gehäuse wegen der Gewährleistung zunächst nicht öffnen wollten, bitte ich Sie um schnelle Rückmeldung zum weiteren Vorgehen:
1. Können wir die komplette Pumpe zur Überprüfung einsenden oder schicken Sie eine Ersatz-Gleitringdichtung vorab?
2. Steht kurzfristig eine baugleiche Austauschpumpe ab Lager zur Verfügung, falls die Anlage komplett ausfällt?

Unser Endkunde hat uns für die Behebung eine Frist bis Ende der nächsten Woche gesetzt. Ich wäre Ihnen daher sehr dankbar, wenn sich Ihr technischer Vertrieb noch heute dazu meldet.

Mit freundlichen Grüßen

Claudia Meissner
Einkauf & Materialwirtschaft

Bergmann Apparatebau GmbH
Lise-Meitner-Ring 22
90451 Nürnberg
Tel.: +49 911 6508-47
```

### E-25

```text
Betreff: Ältere Kreiselpumpe – Ersatzlager und Wedi gesucht

Hallo ans Team,

wir überholen gerade eine ältere Beregnungspumpe (ca. 15 Jahre alt, Herstelleraufkleber leider komplett unleserlich). Die bisher verbaute Lager-Nummer kann ich im Netz nirgends mehr finden, scheint ein alter Sondertyp zu sein.

Hab mal mit dem Messschieber nachgemessen:
- Kugellager: Innen 35 mm, Außen 80 mm, Breite 21 mm (war ein offenes Lager, aber geschlossen mit 2RS wär mir eigentlich lieber)
- Wellendichtring direkt davor: Welle 35 mm, Sitz 52 mm, Dicke 7 mm, hatte eine Staublippe und Feder

Habt ihr das als normale Standardware am Lager? Falls es da bei der Pumpe auf Lagerluft (C3?) oder ein bestimmtes Material beim Wedi ankommt – die läuft nur mit normalem Brunnenwasser, maximal 25 Grad.

Schickt mir gern kurz Preis und Lieferzeit, ich würd jeweils 2 Stück nehmen, falls mal wieder eine reinkommt.

Danke und Gruß aus der Werkstatt
Jürgen Habermann

Habermann Agrar- & Kommunaltechnik GmbH
Gewerbering 1
96103 Hallstadt
```

### E-26

```text
Betreff: Rechnungskopie aus Juli

Hallo,

mein Steuerberater nervt mich gerade weil ihm für die Buchhaltung noch eine Rechnung von euch fehlt. Müsste irgendwann Mitte oder Ende Juli gewesen sein, so um die 600 oder 700 Euro brutto, für Gewindestangen M16 und paar Packungen Muttern. War irgendwas mit 2026-06... aber den Rest find ich in meinem Ordner grad nicht mehr.

Könntet ihr mir die einfach nochmal als PDF rübermailen? Vielen dank schonmal!

Mfg
Holger Zech
Zech Metallbau e.K.
Bahnhofstr. 3
97616 Bad Neustadt
```

### E-27

```text
Betreff: Price difference on invoice 2026-0856 vs. quotation

Hello,

we checked your invoice no. 2026-0856 (order A-72017) against the quotation we received on 21 September and noticed two discrepancies:

- Shaft seal BA 45x65x8 NBR: quoted at 4.80 EUR/pc, invoiced at 5.35 EUR/pc (qty 50)
- Flexible coupling size 24: quoted at 31.20 EUR/pc, invoiced at 34.90 EUR/pc (qty 4)

Is there a reason why the prices changed? The quotation clearly stated validity until 15 October.

Please review this and let us know if you will issue a credit note or a revised invoice before we release the payment.

Best regards,

Janek Dvořák
Production Manager
Morava Strojírny s.r.o.
Brněnská 214
674 01 Třebíč, Czech Republic
Phone: +420 568 421 097
```

### E-28

```text
Betreff: Rechnung 2026-0843 – Bitte um Ergänzung unserer Bestellnummer

Sehr geehrte Damen und Herren,

wir haben Ihre Rechnung Nr. 2026-0843 vom 06.10.2026 über 1.482,74 EUR (netto) erhalten. Leider ist darauf unsere Bestellnummer nicht angegeben.

Aus revisionsrechtlichen Gründen und aufgrund unseres automatisierten Rechnungseingangs können wir Belege ohne gültige KWS-Bestellnummer nicht zur Zahlung freigeben. Die zugehörige Bestellung müsste aus Anfang September stammen, die genaue Nummer entnehmen Sie bitte Ihrem Vorgang A-71206.

Bitte senden Sie uns eine entsprechend korrigierte Rechnungskopie als PDF. Die Zahlungsfrist beginnt ab Eingang des vollständigen Belegs neu zu laufen.

Mit freundlichen Grüßen

Petra Halbig
Kreditorenbuchhaltung

Kraftwerk & Wärme Service AG
Am Heizwerk 5
45141 Essen
Tel.: 0201 3891-144
```

### E-29

```text
Betreff: Rückstand A-71482 / Kugellager 6205-2RS

Guten Tag,

in unserer Auftragsbestätigung zu A-71482 (Kundennummer K-32045) waren die 40 Stück Kugellager 6205-2RS für die 41. KW angekündigt. Bisher ist nur die erste Teillieferung mit den Wellendichtringen eingetroffen.

Können Sie uns bitte kurz mitteilen, wann die Lager voraussichtlich bei uns ankommen? Unsere Montage plant die Baugruppen für Ende nächster Woche ein.

Vielen Dank vorab und freundliche Grüße

Sabine Körner
Zentraleinkauf

Breitenbach Maschinenbau GmbH
Industriestraße 18
73230 Kirchheim unter Teck
Tel.: +49 7021 9482-31
```

### E-30

```text
Betreff: Rückmeldung zu Ihrem Angebot vom 02.10.2026 – Gewindestangen / Muttern

Guten Tag,

vielen Dank für die schnelle Ausarbeitung Ihres Angebots für unseren Jahresbedarf an Gewindestangen DIN 975 und Sechskantmuttern DIN 934 in Edelstahl A2.

Grundsätzlich würden wir diesen Bedarf gern weiter über Sie abdecken, da die Liefertreue bei Ihnen bisher gepasst hat. Allerdings liegt uns von einem Wettbewerber ein Preis vor, der bei den Positionen M12 und M16 rund 8 bis 10 Prozent unter Ihrem Angebot liegt.

Besteht bei Ihnen preislich noch etwas Spielraum, wenn wir uns auf eine Abnahmegarantie über 12 Monate mit quartalsweisen Abrufen einigen?

Über ein kurzes Update würde ich mich freuen, da wir die Vergabe noch im Oktober abschließen möchten.

Beste Grüße

Katrin Seidel
Leitung Einkauf

Werder Industrietechnik GmbH
Havelstraße 11
14542 Werder (Havel)
Tel.: 03327 7290-12
```

### E-31

```text
Betreff: Rückgabeanfrage (Fehlbestellung unsererseits) – O-Ringe FKM

Guten Tag,

leider muss ich heute mit einer Bitte auf Kulanz an Sie herantreten: Bei unserer letzten Bestellung (Auftrag A-72441, K-33156) habe ich mich in der Schnurstärke vertan und 300 Stück O-Ringe FKM 75 Shore 32 x 3,5 mm bestellt, statt wie benötigt 32 x 2,5 mm.

Alle Beutel sind absolut ungeöffnet und unbeschädigt. Wäre es möglich, die Ware gegen eine entsprechende Gutschrift (gern abzüglich Ihrer üblichen Wiedereinlagerungspauschale) zurückzugeben? Die richtigen 32 x 2,5 mm würden wir im gleichen Zug neu bestellen.

Vielen Dank für die Prüfung und eine kurze Rückmeldung.

Freundliche Grüße

Christiane Berger
Einkauf

Westfalen Wassertechnik GmbH
Hammer Straße 180
48153 Münster
Tel.: 0251 3948-22
```

### E-32

```text
Betreff: Transportschaden Lieferung heute Vormittag – Lieferschein 88504

Hallo,

die Spedition hat uns heute früh eine Palette von euch abgestellt (Lieferschein 88504). Der äußere Karton war komplett durchgeweicht und an der Stirnseite aufgerissen, ich hab beim Fahrer noch "mit Vorbehalt wegen Nässe/Beschädigung" auf dem Scanner unterschrieben – warten wollte er natürlich nicht, bis wir alles auspacken.

Beim Öffnen eben haben wir gesehen, dass 4 der Gewindestangen M24 deutlich krumm sind und die losen C-Stahl-Flansche schon ordentlich Flugrost angesetzt haben. Das können wir so in der Mühle nicht verbauen.

Fotos lade ich euch im Anhang hoch. Sagt mir bitte kurz, wie es weitergeht (Schadensmeldung bei der Spedition / Ersatzlieferung). Die beschädigten Teile hab ich erstmal separat auf dem Hof abgestellt.

Gruß
Peter Kowalski
Instandhaltung

Mühle & Silotechnik Oberschwaben GmbH
88400 Biberach an der Riß
```

### E-33

```text
Betreff: Kurze Frage zu Skonto – Rechnung 2026-0815

Guten Tag,

ich bereite gerade unseren Zahllauf für morgen (Freitag, 16.10.) vor und habe dabei gesehen, dass unsere Zahlung für Ihre Rechnung 2026-0815 eigentlich am 14.10. mit 2 % Skonto fällig gewesen wäre. Durch den Krankheitsausfall in unserer Prüfung hat sich die Freigabe leider um zwei Tage verzögert.

Wäre es für Sie in Ordnung, wenn wir morgen trotzdem mit 2 % Skonto überweisen? Falls nicht, überweise ich natürlich ganz regulär den vollen Betrag.

Eine kurze Rückmeldung bis heute Nachmittag wäre sehr nett.

Viele Grüße

Beate Zoller
Buchhaltung

Zoller Heizungs- und Lüftungstechnik GmbH
86156 Augsburg
Tel.: 0821 44091-17
```

### E-34

```text
Betreff: Anfrage zur möglichen Zusammenarbeit / Neukundenanlage

Sehr geehrte Damen und Herren,

über eine Empfehlung aus unserem Ingenieurnetzwerk sind wir auf Ihr Sortiment aufmerksam geworden. Wir planen und bauen kompakte Dosier- und Filtrationsanlagen für die chemische sowie die Lebensmittelindustrie und suchen für das kommende Geschäftsjahr einen verlässlichen Zweitlieferanten für Dichtungstechnik, Kugelhähne, Flansche in 1.4404 sowie Norm- und Sonderbefestigungselemente.

Bevor wir Ihnen erste konkrete Anfragen zukommen lassen, würden wir vorab gern einige Eckdaten klären:

- Führen Sie Dichtungsmaterialien mit FDA- bzw. EG 1935/2004-Konformität ab Lager?
- Sind Werkstoffprüfzeugnisse nach EN 10204 3.1 kurzfristig und ohne lange Wartezeiten lieferbar?
- Wie sind Ihre üblichen Zahlungsbedingungen für Neukunden sowie etwaige Mindestbestellwerte oder Frachtfreigrenzen?
- Gibt es die Möglichkeit, für wiederkehrende Teile Rahmenverträge mit Abrufaufträgen abzuschließen?

Gern können wir bei Interesse auch Anfang November ein kurzes Telefonat mit unserem technischen Einkauf vereinbaren.

Über eine Rückmeldung würden wir uns sehr freuen.

Mit freundlichen Grüßen

Dr. Birgit Schäfer
Geschäftsführerin

Schäfer Verfahrenstechnik GmbH
Karl-Benz-Straße 7
68167 Mannheim
Tel.: +49 621 40291-0
```

### E-35

```text
Betreff: Adressänderung & neuer Ansprechpartner ab 01.11.2026 (K-32710)

Sehr geehrte Damen und Herren,

wir ziehen zum Monatsende an unseren neuen Standort um und bitten Sie, unsere Stammdaten (Kundennummer K-32710) ab dem 01.11.2026 entsprechend anzupassen.

Neue Liefer- und Rechnungsanschrift:
Eifel Präzisionsmechanik GmbH
Am Gewerbepark 14
54550 Daun

(Unsere bisherige Adresse in Gerolstein entfällt ab dem 02.11.2026 vollständig.)

Bitte beachten Sie außerdem:
- Eingangsrechnungen senden Sie künftig ausschließlich als PDF oder XRechnung an unsere neue Sammeladresse in der Buchhaltung.
- Herr Markus Degen hat unser Unternehmen verlassen. Neuer Ansprechpartner für alle Bestellungen und Anfragen ist ab sofort Herr Lukas Weber.

Die USt-IdNr. und die Bankverbindung bleiben unverändert. Bitte senden Sie uns eine kurze Bestätigung über die Anpassung in Ihrem System.

Mit freundlichen Grüßen

Susanne Falk
Verwaltung / Stammdaten

Eifel Präzisionsmechanik GmbH
54568 Gerolstein (ab 01.11.: 54550 Daun)
```

### E-36

```text
Betreff: Bestellung 450019284 – fehlende AB & 3.1-Zeugnis

Guten Tag,

am Dienstag (06.10.) haben wir Ihnen unsere Bestellung 450019284 über 30 Stück Gewindestangen M20 x 2000 mm in 1.4571 geschickt. Bis heute haben wir leider noch keine Auftragsbestätigung erhalten.

Außerdem wollte ich vorsorglich noch einmal darauf hinweisen, dass wir für diese Position zwingend das Abnahmeprüfzeugnis 3.1 nach EN 10204 benötigen, am besten vorab per Mail an diese Adresse, damit unsere QS es vor dem Wareneingang prüfen kann.

Bitte um kurze Rückmeldung zum Stand und Liefertermin.

Viele Grüße

Jonas Kempf
Technischer Einkauf
Kahl & Söhne Vorrichtungsbau GmbH
Tel.: 0561 7742-19
```

### E-37

```text
Betreff: Technical question – EPDM vs FKM seal material at 130 °C

Dear Sir or Madam,

we are selecting replacement shaft seals and flange gaskets for a closed heating loop using a mixture of 60% water and 40% ethylene glycol. Operating temperature is between 115 °C and 130 °C continuous, with pressure up to 8 bar.

In your catalog we saw both EPDM and FKM options for the same dimensions. Could your technical team confirm which elastomer you recommend for this medium and temperature range? Especially regarding long-term hardening and swelling with glycol.

If possible, please also send the technical datasheet and current unit prices for 20 pieces of flange gasket DN40 PN16 in the recommended material.

Thank you very much for your technical support.

Best regards,

Riccardo Moretti
Technical Buyer
Officine Val Brembana S.r.l.
Via Industriale 15
24018 Villa d'Almè (BG), Italy
Tel. +39 035 541 290
```

### E-38

```text
Betreff: RFQ – Stainless Steel Flanges & Ball Valves (Ref. NFS-26-419)

Dear Sales Team,

We are preparing our procurement for a skid assembly scheduled for mid-November and would like to request your best quotation (price and lead time) for the following items:

- 12 pcs Welding neck flange EN 1092-1, Type 11, Form B1, DN50 PN16, 1.4404
- 12 pcs Welding neck flange EN 1092-1, Type 11, Form B1, DN80 PN16, 1.4404
- 6 pcs Full bore ball valve, 3-piece, flanged DN50 PN16, body 1.4408, PTFE seats
- 24 pcs Flange gasket DN50 PN16, graphite/stainless steel insert (suitable up to 180 °C)

Please include 3.1 inspection certificates according to EN 10204 for the flanges and quote DAP 2952 AB Alblasserdam, Netherlands.

Could you send us your offer by Friday, 16 October?

Best regards,

Mark de Vries
Purchasing Manager

Noordzee Flow Systems B.V.
Vondellaan 14
2952 AB Alblasserdam
The Netherlands
Phone: +31 78 692 44 10
```

### E-39

```text
Betreff: CAD-Daten / Maßblatt Kugelhahn DN50 PN16 angefragt

Hallo,

wir planen gerade eine neue Rohrleitungsgruppe und möchten dort Ihren dreiteiligen Flansch-Kugelhahn DN50 PN16 in 1.4408 (Baulänge nach DIN EN 558 Reihe 27) einsetzen.

Hätten Sie dazu ein aktuelles Maßblatt als PDF sowie eine 3D-STEP-Datei für unser CAD-System? Ein grobes Hüllmodell mit den korrekten Anschlussmaßen und dem Schwenkradius des Handhebels würde uns schon völlig reichen.

Vielen Dank vorab!

Mit freundlichen Grüßen

Franziska Ott
Konstruktion

Oberpfalz Filtertechnik GmbH
Amberger Straße 42
92421 Schwandorf
Tel.: 09431 7590-44
```

### E-40

```text
Betreff: Fehlmenge Lieferung A-71893

Guten Tag,

ich hab heute den Karton zu Auftrag A-71893 nachgezählt. Bei zwei Positionen stimmt die Menge nicht mit dem Lieferschein überein:

- Sechskantschraube DIN 933 M8x25 8.8 verzinkt: bestellt 200 Stk., drin waren 145 Stk. (fehlen 55 Stk.)
- Karosseriescheibe M8 verzinkt: bestellt 200 Stk., drin waren 150 Stk. (fehlen 50 Stk.)

Die Tüten waren noch original zu, scheint also schon beim Abpacken passiert zu sein. Bitte die Fehlmenge einfach zeitnah nachschicken.

Gruß
Martin Köhler
Lager / Wareneingang
Köhler & Rupp Metallverarbeitung GmbH
```

### E-41

```text
Betreff: Erste Bestellung – Edelstahlschrauben A4

Guten Tag,

ein befreundeter Metallbauer hat mir ihre Firma empfohlen. Ich würde gerne folgende Schrauben für einen Außengeländer-Auftrag bestellen:

- 200 Stk. Sechskantschraube DIN 933 M10 x 40, Edelstahl A4-70
- 200 Stk. Unterlegscheibe DIN 125 M10, A4
- 200 Stk. Stoppmutter DIN 985 M10, A4
- 100 Stk. Senkkopfschraube DIN 7991 M8 x 30, A4

Meine Firmendaten:
Gärtner Schlosserei & Torbau
Inh. Ralf Gärtner
Talweg 12
36041 Fulda
USt-IdNr.: DE298441720

Können Sie mir das auf Rechnung schicken oder geht die erste Bestellung nur per Vorkasse? Falls Vorkasse, bitte einfach direkt die Rechnung mit Bankdaten schicken, ich überweis das dann gleich.

Schöne Grüße
Ralf Gärtner
```

### E-42

```text
Betreff: Falschlieferung Lieferschein 88412 / Auftrag A-71758

Guten Tag,

gerade die Palette von euch ausgepackt. Laut Bestellung und Lieferschein hätten 8x Kugelhahn DN50 PN16 mit Handhebel dabei sein sollen. Im Karton liegen aber 8 Stück DN32 mit Flanschanschluss.

Die Kartonetiketten kleben mit der richtigen Nummer drauf, drinnen ist aber falsche Ware. Ein Foto hab ich mit angehängt (hoffe es kommt durch, ist recht groß).

Bitte sagt Bescheid wie wir die falschen Teile zurückschicken sollen und schickt uns schnellstens die DN50er raus, die Schlosser warten drauf.

Gruß
M. Gröber
Wareneingang

Hessische Fördertechnik GmbH
35394 Gießen
```
