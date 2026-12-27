# Astro – Projektstand

Stand: 27.12.2026, Version 0.10.3 läuft unter <https://zenmeister.de/astro/>. Sie enthält den ganzen ersten Umfang und die Seiten „Himmel am Ort“, „Finsternisse“ und „Horoskop“, dazu das große Ortsverzeichnis und die zoombare Karte. Dort stehen auch Durchgänge und Bedeckungen. Alle Seiten haben Druckblätter. Damit ist auch der zweite Umfang gebaut. Diese Datei ist die Übergabe zwischen den Chats: zuerst lesen, bei jeder Entscheidung nachziehen.
Sie liegt später in einem öffentlichen Repository, deshalb stehen hier keine privaten Angaben und keine Zugangsdaten.

## Ziel

Eine Webseite für astronomische Berechnungen, die vollständig im Browser rechnet und unter zenmeister.de läuft.
Das Webhosting liefert nur Dateien aus und führt keine Programme aus.
Besonders interessant sind Planetenkonstellationen weit außerhalb der Jahre 1200–2400.

## Festgelegt

- Rechenkern: `swe3wasm`, die offizielle WebAssembly-Fassung von Swiss Ephemeris 3 (Astrodienst).
- Repository <https://github.com/effzett/astro>, öffentlich, Lizenz AGPL (bestätigt 24.12.2026)
- Pfad auf der Website: `zenmeister.de/astro/` (bestätigt 24.12.2026)
- Erster Umfang (bestätigt 24.12.2026):
  1. Sonnensystem zu einem beliebigen Datum als Bild: Darstellung der Planeten in der Ekliptik, dazu eine kleine Animation
  2. Suche nach engen Konstellationen, darunter Jupiter–Saturn
  3. Datum zu vorgegebenen Planetenständen finden
- Gearbeitet wird in diesem Ordner unter Git. Das lokale Repository ist die Quelle.
- Ablauf: lokal ändern → testen → committen → pushen → Actions-Logs lesen → von vorn.
- Veröffentlicht wird über GitHub-Releases. Auf zenmeister.de liegt eine lokale Kopie des Releases.
- Dieses Projekt arbeitet nur in diesem Ordner. Das Einspielen auf die Website geschieht getrennt davon.
- Abläufe werden über `make`-Ziele gesteuert.
- Die Seite lädt nichts von fremden Servern nach, auch keine Schriften. Ein Test prüft das.

## So umgesetzt, wie vorgeschlagen (noch änderbar)

- Release: Ein Tag wie `v0.1.0` startet die Tests; nur wenn sie bestehen, baut die Action das ZIP. `make release VERSION=0.1.0` setzt Version und Tag und pusht.
- Ephemeridendaten liegen nicht im Git. `make daten` holt sie mit Prüfsumme (`daten/ephe.sha256`), ausgeliefert werden sie getrennt vom Programm nach `astro/ephe/`.
- `make`-Ziele: `daten`, `daten-test`, `listen`, `serve`, `test`, `paket`, `release`, `aufraeumen`

## Stand der ersten Seite

- Draufsicht auf die Ekliptik mit Bahnen; der Teil südlich der Ekliptik ist gestrichelt. Abstände gestaucht (Wurzel), maßstäblich bis Neptun oder maßstäblich bis Mars.
- Band ±10° um die Ekliptik, von der Erde aus gesehen
- Datumswahl mit v. Chr./n. Chr., Schritte um Tag und Jahr, Abspielen mit acht Tempi ab 1 Tag je Sekunde, Datum in der Adresse (`#datum=-1952-2-27`, astronomische Jahre)
- Tabelle mit den Zahlen; Häkchen darin bestimmen, welche Himmelskörper in beiden Bildern erscheinen. Die Auswahl steht in der Adresse (`&ohne=mond,uranus`), im Browser wird nichts gespeichert.
- Version oben rechts: im Paket `Version 0.1.0 (Commit)`, in der Vorschau `Entwicklung (Commit)`, bei offenen Änderungen mit Hinweis
- Beim Start mit einem Datum in der Adresse erscheint gleich dieses Datum mit „Planetendatei wird geladen“, nicht erst der heutige Tag (ab 0.3.1). Fehlt die Datei, zeigt die Seite heute und eine Meldung.
- Die Bahnlinien sind momentane Keplerbahnen und dienen nur der Zeichnung. Die Orte kommen immer aus dem Rechenkern.

Geprüft: Tests in Node 22 und die Seite in Chromium. Die Tests laufen auch in den Actions. Nicht geprüft: Safari, Firefox.

Webhosting geprüft am 25.12.2026 mit der eingebauten Seite, Version 0.1.0 (25e0cc3), in einem Chromium-Browser:

- Der Rechenkern läuft. Die Längen von Sonne bis Saturn für den 27.2.1953 v. Chr. stimmen auf die angezeigten 0,01° mit den Referenzwerten unten überein. Keine Konsolenmeldungen.
- `.mjs` kommt als `text/javascript`, `.wasm` als `application/wasm`.
- Alle 49 Planetendateien sind unter `astro/ephe/` abrufbar, zusammen 119 MB. Geprüft sind Vorhandensein und Größe, nicht die Prüfsummen.

Version 0.3.1 (0e1950b) auf dem Webhosting geprüft am 25.12.2026, wieder in Chromium: Alle 20 Dateien aus `web/` außer `js/version.js` und `.htaccess` stimmen mit dem Release überein (SHA-256). Suche, Liste und Start mit fernem Datum laufen ohne Konsolenmeldungen.

Version 0.4.0 (44d1909) ebenso geprüft am 25.12.2026: Alle 28 Dateien stimmen überein. „Himmel am Ort“ läuft mit heutigem und mit fernem Datum und mit Weltkarte ohne Konsolenmeldungen.

Version 0.5.0 (9d75934) ebenso geprüft am 25.12.2026: Alle 33 Dateien stimmen überein. „Finsternisse“ läuft mit der Sonnenfinsternis vom 12.8.2026, der vom 28.5.585 v. Chr. und der Mondfinsternis vom 31.12.2028 ohne Konsolenmeldungen.

Version 0.6.0 (0384789) ebenso geprüft am 25.12.2026: Alle 34 Dateien stimmen überein. Venusdurchgang 2012, Jupiterbedeckung 2034, die Venusdurchgänge um 550 v. Chr. und die Sonnenfinsternis vom 12.8.2026 laufen. Nach einem Update den offenen Tab neu laden: Ein anderer Teil hinter dem `#` allein lädt die neue Version nicht.

Version 0.7.0 (853d12b) ebenso geprüft am 25.12.2026: Alle 36 Dateien stimmen überein. Auf allen fünf Seiten öffnet „Drucken“ die Vorschau, je ein Bericht passt auf eine Seite, auch mit fernem Datum. Der Druckdialog selbst ist dabei nicht geprüft.

Version 0.8.0 (47e6300) ebenso geprüft am 26.12.2026: Alle 47 Dateien stimmen überein. Ab 0.8.1 für diesen Vergleich die Dateien aus dem ZIP nehmen, nicht die aus `web/`, weil das Paket die Version einträgt.

Version 0.8.1 (7e15d4f) ebenso geprüft am 26.12.2026, diesmal mit Rechenkern: Alle 56 Dateien stimmen überein. `Cache-Control: no-cache` kommt bei allen außer den beiden Lizenztexten an, der Server kennt also `mod_headers`.

Version 0.9.0 (8290498) ebenso geprüft am 26.12.2026: Alle 57 Dateien stimmen überein, das Horoskop zeigt beide Bücher.

Version 0.10.0 (ed76a94) ebenso geprüft am 26.12.2026: Alle 58 Dateien stimmen überein. Klick auf Himmelskörper, Abspielen und Drucken laufen (gemeldet vom Einbau).

Version 0.10.1 (a0752f3) ebenso geprüft am 26.12.2026: Alle 58 Dateien stimmen überein. Der Ring um Mars berührt am 26.12.2026 und am 24.11.2029 keinen Namen mehr, auch auf dem Handy (gemeldet vom Einbau).

Version 0.10.2 (1d20c4f) beim Einbau geprüft am 27.12.2026: Alle 59 Dateien gleich dem ZIP, alle sechs Seiten ohne Fehlermeldung.

Version 0.10.3 (67ef91f) beim Einbau geprüft am 27.12.2026: Alle 60 Dateien gleich dem ZIP, alle sechs Seiten ohne Fehlermeldung. Ohne `toSorted`, mit und ohne `Object.hasOwn`, bleibt der Hinweis auf allen sechs Seiten stehen.

## Steckbrief auf der ersten Seite (ab 0.10.0, 26.12.2026)

- In der Draufsicht einen Himmelskörper antippen oder anklicken, auf Scheibe oder Name: Er bekommt einen Ring, seine Daten stehen unter dem Bild. Dasselbe geht über ein Auswahlfeld, dort auch für den Mond, der in der Draufsicht fehlt. Ein Tipp auf eine leere Stelle hebt die Auswahl auf.
- Angaben: Abstand zu Sonne und Erde, Lichtlaufzeit, Tempo auf der Bahn, Umlaufzeit, Durchmesser, Sternbild (Grenzen der IAU), Winkel zur Sonne, recht- oder rückläufig, beleuchteter Teil, Helligkeit, scheinbare Größe. Beim Abspielen laufen sie mit.
- Der Steckbrief liest nur mit. Datum, Adresse, Trefferliste und Druckblätter ändert er nicht, und die Auswahl steht nicht in der Adresse. Ein Fehler darin hält die Seite nicht auf.
- Aufbau: `web/js/steckbrief.js` rechnet, `gemeint()` in `web/js/beschriftung.js` entscheidet, was angetippt wurde: Scheibe vor Name vor nächster Scheibe bis 24 Pixel.
- Geprüft gegen Skyfield mit DE421 (`tests/skyfield-steckbrief.json`, erzeugt von `werkzeuge/skyfield_steckbrief.py`): Abstände, Winkel, beleuchteter Teil und Sternbilder gleich, Helligkeit auf 0,12 mag. Umlaufzeiten gegen die Bewegung in den Daten geprüft.
- Bedienung geprüft in Chromium mit Maus und nachgestelltem Finger, auch beim Abspielen, schmal und dunkel. In WebKit nur mit Klicks aus einem Skript. Nicht geprüft: Finger auf einem echten Gerät, Firefox.
- Ab 0.10.1 halten die Namen Abstand vom Ring; in 0.10.0 berührte er fast immer den eigenen Namen. In sehr engen Gruppen bleibt es in unter 1 % der Fälle bei einer Berührung. Beim Auswählen können deshalb benachbarte Namen etwas verrutschen.
- Zurückgestellt (26.12.2026): Planeten ziehen und damit die Zeit verstellen, wegen des Risikos für die Stabilität. Die Vorprüfung ergab: Der Winkel legt das Datum bei allen acht Planeten eindeutig fest, unter 0,1 ms je Schritt. WebKit erlaubt aber nur rund 100 Änderungen der Adresse kurz hintereinander, danach kommt ein Fehler; die Adresse dürfte also erst beim Loslassen wechseln. Auf dem Handy ist 1 Pixel bei Merkur 1,2 Tage, bei Neptun 69 Tage, und meist liegen dort zwei Planeten näher als 22 Pixel beieinander.

## Navigation (angenommen 25.12.2026)

- Jede Funktion bekommt eine eigene Seite mit eigener Adresse; eine Leiste oben auf allen Seiten verbindet sie: „Planetenstand“, „Konstellationen“, „Datum finden“, „Himmel am Ort“, „Finsternisse“, „Horoskop“.
- Treffer einer Suche verlinken auf den Planetenstand mit passendem Datum und passender Auswahl.
- Die Leiste steht auf allen Seiten.

## Stand der zweiten Seite „Konstellationen“ (seit 0.2.0, 25.12.2026)

- Zwei fertige Listen über den ganzen Zeitraum: „Jupiter bei Saturn“ (Winkelabstand unter 3°) und „Merkur bis Saturn“ (Spanne in Länge unter 30°). Filter für Winkel und Zeitraum, Reihenfolge nach Enge oder Datum, je 50 Treffer.
- Die Listen sind vorausgerechnet (`make listen`, rund 2 Minuten) und liegen in `web/listen/`. Zeile: `[jahr, monat, tag, stunde, grad]`, Jahre astronomisch, Zeit TT. Ein Test rechnet 1201–2399 neu und vergleicht.
- Die Auswahl steht in der Adresse: `konstellationen.html#liste=fuenf-planeten&unter=10&von=-1999&bis=-999&sort=datum`. Vorgaben fehlen darin.
- Jeder Treffer führt auf den Planetenstand und nimmt diese Auswahl mit. Dort blättern „Vorige“ und „Nächste“ nach Datum durch die gefilterte Liste, „Zur Liste“ führt zurück.
- Die Suche steckt in `web/js/suche.js`, damit die eigene Suche im Browser sie später mitbenutzt.
- Geprüft in Chromium, auch schmal und dunkel. Nicht geprüft: Safari, Firefox.

## Stand der dritten Seite „Datum finden“ (seit 0.3.0, 25.12.2026)

- Eigene Suche mit bis zu vier Bedingungen, die gleichzeitig gelten müssen. Arten: Winkel am Himmel, Gruppe am Himmel, Ort in der Ekliptik, Abstand von der Sonne am Himmel, Winkel um die Sonne, Entfernung im Raum. Jede hat einen Bereich von/bis.
- Damit ist der erste Umfang vollständig: Vorgegebene Planetenstände sind Bedingungen der Art „Ort in der Ekliptik“.
- Ein Treffer ist ein zusammenhängender Zeitraum. Sein Datum ist der Zeitpunkt, an dem die **erste** Bedingung am besten erfüllt ist: Bereich ab 0 → kleinster Wert, Bereich bis zum Höchstwert → größter, sonst nächster an der Mitte.
- Adresse: `datum-finden.html#b=himmel:jupiter,saturn:0:1&b=sonnenabstand:jupiter,saturn:20:180&von=1900&bis=2100`. Sie startet die Suche gleich, außer es wären mehr als 10 Planetendateien zu laden; dann wartet sie auf den Knopf.
- Die Karte bekommt die Bedingungen in der Adresse mit und sucht „Voriger Treffer“ und „Nächster Treffer“ selbst.
- Fortschritt, Abbruch und eine Grenze von 5000 Treffern, vor allem wegen des Mondes.

Verfahren (`web/js/finde.js`, `web/js/bedingungen.js`): Für jeden Himmelskörper ist die höchste Geschwindigkeit bekannt, gemessen über den ganzen Zeitraum der Daten, mit mindestens 5 % Aufschlag. Liegt ein Wert um d außerhalb, kann die Bedingung frühestens nach d geteilt durch diese Geschwindigkeit erfüllt sein; so weit springt die Suche. Übersehen werden kann nur, was kürzer als 0,005 Tage dauert. Ein Test vergleicht mit einer Vollsuche in kleinen Schritten, ein anderer prüft die Geschwindigkeiten in Stichproben.

Rechenzeiten über den ganzen Zeitraum in Node: Jupiter–Saturn unter 1° 9 s, Fünfergruppe unter 15° 13 s, Merkur–Venus unter 0,1° 63 s.

Die Adresse der Karte kennt nur ganze Tage. Uhrzeit und Werte stehen deshalb im Text neben der Karte. Angezeigt wird die angebrochene Stunde, nicht die gerundete, damit das Datum auch kurz vor Mitternacht stimmt.

## Stand der vierten Seite „Himmel am Ort“ (seit 0.4.0, 25.12.2026)

- `himmel.html`: Aufgang, Meridiandurchgang, Untergang und Zeit über dem Horizont für Sonne, Mond und Planeten an einem Kalendertag am Ort; lückenlose Folge von Tag, Dämmerungen und Nacht; Mondphase und die nächsten vier Hauptphasen
- Drei Bilder: Höhenkurven mit Dämmerung als Hintergrund, Horizontbogen mit Stundenpunkten, Jahresübersicht
- Ort über Suche, Karte oder Koordinaten, siehe „Orte und Karte“. Vorgabe Hannover. Uhrzeit, Luftdruck, Temperatur und Höhe einstellbar. Zeitraum 2000 v. Chr. bis 3000 n. Chr.
- Adresse: `himmel.html#datum=2026-12-25&ort=52.37,9.72`, dazu bei Bedarf `zeit=UT|ort|Europe/Berlin`, `hoehe`, `druck`, `temp`, `zeige=sonne,mond,venus`. Der Planetenstand reicht die Ortsangaben weiter.
- Zeit: Zonenzeit mit Sommerzeit aus der Datenbank des Browsers (`Intl`). Vor Einführung der Zonenzeit gilt die mittlere Ortszeit des Ortes selbst, nicht die der namensgebenden Stadt. Kalendertage sind am Umstellungstag 23 oder 25 Stunden lang.
- Zeitzone bei freien Koordinaten: die des nächsten von 7757 bekannten Punkten. Nahe an Grenzen kann sie falsch sein; die Seite nennt sie und lässt sie ändern.
- Natural Earth hat viele falsche Zeitzonen (Prag: America/Chicago). `werkzeuge/karte.mjs` prüft gegen `zone.tab` der IANA und gegen die Nachbarorte, dazu eine kurze Liste von Hand. Kleine Orte in Ländern mit mehreren Zonen können trotzdem falsch sein.
- Die Jahresübersicht rechnet mit Sternzeit und Deklination statt `rise_trans`, 8 ms statt 2,7 s; Abweichung der Tageslänge unter 1 Minute, in Reykjavík unter 3.

Gegenprobe mit Skyfield und JPL DE421 (`tests/skyfield.json`, sechs Orte, fünf Tage zwischen 1950 und 2040): Auf- und Untergänge weichen höchstens 28 s ab, wegen des anderen Modells der Lichtbrechung; Meridiandurchgänge 0,2 s, Höhen 0,0005°, Mondphasen unter 5 s. Geprüft in Chromium, auch schmal und dunkel. Nicht geprüft: Safari, Firefox.

## Stand der fünften Seite „Finsternisse“ (seit 0.5.0, 25.12.2026)

- `finsternisse.html`: Sonnen- oder Mondfinsternisse, am Ort sichtbar oder weltweit, mit Mindestbedeckung und Zeitraum (2000 v. Chr. bis 3000 n. Chr.). Vorgabe: Sonne, Hannover, 2000 bis 2100, gezeigt wird die nächste kommende.
- Zu jeder Finsternis: Ablauf mit Uhrzeit, Höhe, Richtung und Bedeckung; Dauer, Größe, sichtbarer Teil; Bild der Stadien, bei der Sonne so gedreht, wie sie am Ort am Himmel steht, beim Mond der Weg durch Halb- und Kernschatten; Weltkarte mit Bedeckung und Zentrallinie oder mit dem Gebiet, in dem der Mond zu sehen ist. Ein Klick auf die Karte wählt den Ort.
- Adresse: `finsternisse.html#art=mond&umfang=welt&mindest=101&von=2000&bis=2100&finsternis=2026-8-12&ort=52.37,9.72`; Vorgaben fehlen darin. `mindest=101` heißt bei der Sonne „total oder ringförmig“.
- Die Ortswahl steckt in `web/js/ortswahl.js` und wird von „Himmel am Ort“ mitbenutzt.
- Die Bibliothek liefert, wann es weltweit eine Finsternis gibt. Den Ablauf am Ort rechnet `web/js/finsternis.js` selbst aus Sonne und Mond, Auf- und Untergang kommen aus `himmel.js` und enthalten die Lichtbrechung.
- Für die Dauer der Totalität wird der Mond 0,084 % kleiner genommen (`TAL`), wegen der Täler am Mondrand. Sonst käme rund 4 s zu viel heraus.
- Bei sechs streifenden partiellen Finsternissen im ganzen Zeitraum liefert die Bibliothek 0 statt Anfang und Ende; dafür stehen Ersatzwerte.
- Vor 1600 und nach 2150 weist die Seite auf das geschätzte Delta T hin.
- Im Fuß steht der Hinweis auf den Augenschutz.

Gegenprobe mit Skyfield und JPL DE421 (`tests/skyfield-finsternisse.json`): 54 Fälle von Sonnenfinsternissen an sechs Orten, Kontaktzeiten höchstens 3,3 s daneben, Größe höchstens 0,0001; 92 Mondfinsternisse 2000 bis 2039, Höhepunkt höchstens 2,1 s daneben. Die Mondfinsternis vom 4.4.2015 liegt genau auf der Grenze: Skyfield sagt partiell (0,9995), diese Seite total (1,0005). Die Karte weicht höchstens 0,07 Prozentpunkte von der genauen Rechnung ab.

Referenzwerte: Hannover 12.8.2026 MESZ 19:16 bis 20:52 (Sonnenuntergang), 86,2 %; Hannover 7.10.2135 total 2 min 49 s; größte Dauer am 2.8.2027 6 min 23 s; Hannover 2000 bis 2100 42 sichtbare Sonnenfinsternisse. Ganzer Zeitraum: 11.898 Sonnen- und 12.069 Mondfinsternisse, in Node 13 s und 8 s. Geprüft in Chromium, auch schmal und dunkel. Nicht geprüft: Safari, Firefox.

## Durchgänge und Bedeckungen auf derselben Seite (seit 0.6.0, 25.12.2026)

- Feld „Ereignis“: Sonnenfinsternisse, Mondfinsternisse, Merkur vor der Sonne, Venus vor der Sonne, Mond bedeckt Planeten. Bei Bedeckungen kommt die Wahl des Planeten dazu, Vorgabe Merkur bis Saturn.
- Übliche Zeiträume: Merkur 2000 bis 2100, Venus 1600 bis 2300, Bedeckungen 2000 bis 2050. Bedeckungen am Taghimmel sind anfangs ausgeblendet („Dämmerung oder Nacht“), weil man sie kaum beobachten kann.
- Durchgang: vier Kontakte am Ort mit Höhe, Richtung und Positionswinkel; Dauer, sichtbarer Teil, kleinster Abstand; „voll“, „partiell“ oder „voll oder partiell“, wenn es vom Ort abhängt. Bild der Bahn über die Sonne mit Norden oben und Richtung zum Zenit; Karte mit dem Sichtbarkeitsgebiet.
- Bedeckung: Verschwinden und Auftauchen, heller oder dunkler Mondrand, Tag, Dämmerung oder Nacht; Bild mit Mondphase; Karte nach Tageszeit.
- Adresse: `finsternisse.html#art=venus&ereignis=2012-6-6`, `#art=bedeckung&planet=saturn&mindest=2&ereignis=2036-12-9-saturn`. `mindest` bei Bedeckungen: 0 auch am Tag, 1 Dämmerung oder Nacht (Vorgabe), 2 Nacht; bei Durchgängen 101 = von Anfang bis Ende zu sehen.
- Liste (ab 0.7.0): Anfang und Ende gelten für den sichtbaren Teil. Mitte oder Höhepunkt und die Höhe sind „–“, wenn sie am Ort unter dem Horizont liegen; bis 0.6.0 stand dort der Auf- oder Untergang. Mondfinsternisse nennen die Uhrzeiten immer, weil sie überall gleich sind.
- Rechnung in `web/js/durchgang.js`: Newton-Schritte von einer Konjunktion zur nächsten, dann der kleinste Abstand am Himmel. Ob ein Ereignis irgendwo auf der Erde zu sehen ist, folgt aus der Parallaxe mit abgeplatteter Erde. `finde.js` war dafür nicht nötig.
- Halbmesser: Sonne 696.000 km, Mond 1738,15 km, Planeten im Mittel nach IAU 2015. Saturn zählt ohne Ringe. Mondberge gehen nicht ein, deshalb sind Sekunden bei Bedeckungen Näherungen.

Gegenprobe:

- Katalog der NASA (Espenak): alle 70 Venusdurchgänge von 1999 v. Chr. bis 2984 gefunden, kleinster Abstand auf 0,5″ gleich; 94 Merkurdurchgänge 1601 bis 2300, davon 31 im Mai und 63 im November wie dort. Uhrzeiten ferner Jahre weichen ab, weil Delta T anders geschätzt wird.
- Skyfield mit JPL DE421 (`tests/skyfield-durchgaenge.json`), drei Orte: neun Durchgänge, bis 2019 höchstens 0,2 s Abweichung, 2049 3,7 s wegen der geschätzten Erddrehung; Bedeckungen 2020 bis 2044: alle 253 gefunden, keine zu viel, höchstens 7,9 s.
- Bibliothek (`lun_occult_when_glob`, `lun_occult_when_loc`), 2000 bis 2099, alle sieben Planeten: 1502 Bedeckungen, alle gefunden; dazu drei streifende, die sie nicht nennt. In Hannover dieselben 163.

Rechenzeit in Node: Venus 5000 Jahre 0,4 s; alle Bedeckungen von 100 Jahren weltweit 2,5 s und am Ort 1,6 s. Sehr lange Zeiträume dauern bei Bedeckungen also Minuten; eine neue Suche bricht die laufende ab. Geprüft in Chromium, auch schmal und dunkel. Nicht geprüft: Safari, Firefox.

## Druckblätter (seit 0.7.0, 25.12.2026)

- Knopf „Drucken“ in der Leiste jeder Seite. Er öffnet eine Vorschau mit A4-Blättern, Auswahl des Berichts und seiner Angaben; „Drucken oder als PDF sichern“ ruft den Druckdialog. Escape schließt. Die Blätter sind immer hell und tragen Adresse, Version, Druckdatum und Seitenzahl.
- Berichte:
  - Planetenstand: „Planetenstand“ (Draufsicht, Tabelle und Himmelsband der angehakten Himmelskörper) und „Längen im Monat“ (täglich, von Erde oder Sonne aus, r = rückläufig)
  - Konstellationen und Datum finden: Auswahl oder Bedingungen, Zeitstrahl, Liste in bis zu 3 oder 2 Spalten, höchstens 1, 2 oder 5 Seiten oder alles
  - Himmel am Ort: „Tagesblatt“, „Monatstabelle“ (Sonne und Mond oder ein Himmelskörper, 1 oder 2 Monate auf einer Seite, mit Bild von Tag und Nacht) und „Sonne im Jahr“
  - Finsternisse, Durchgänge, Bedeckungen: Blatt zum Ereignis mit Bild, Tabelle, Angaben und Karte; dazu die Liste
- Unter jedem Bild der Vorschau erscheinen beim Darüberfahren „Bild als SVG“ und „Bild als PNG“ (dreifache Auflösung).
- Aufbau: `web/js/druck.js` enthält Vorschau, Blätter und die Aufteilung langer Tabellen; jede Seite liefert ihre Berichte über `richteDruckEin(berichte)`. Die Zeichnungen sind dieselben wie auf dem Bildschirm. Weil sie dann zweimal in der Seite stehen, enthalten Kennungen für Ausschnitte die `id` ihres Bildes. `web/js/monat.js` rechnet die Monats- und Jahrestabellen.
- Passen die gewünschten Spalten nicht, werden es weniger, und die Leiste sagt es.
- Geprüft: 22 Berichte als PDF aus Chromium, Seitenzahl wie in der Vorschau, nichts läuft über den Rand; heller und dunkler Modus, schmaler Schirm. Nicht geprüft: Safari, Firefox, Ausdruck auf Papier. Firefox und WebKit lassen sich in der Cloud-Umgebung nicht laden.

## Stand der sechsten Seite „Horoskop“ (ab 0.8.0, 26.12.2026)

Gedacht als Seite zum Spaß. Die Stände sind gerechnet; dass sie etwas über Menschen sagen, ist nicht belegt, und das steht auch darauf.

- Eingabe: Geburtstag, Uhrzeit am Ort oder „Uhrzeit unbekannt“, Ort, Häusersystem (Placidus, Koch, Regiomontanus, Porphyrius, gleiche Häuser, ganze Zeichen), auf Wunsch ein Name für das Blatt. Ohne Angaben erscheint das Horoskop des Augenblicks. Zeitraum 2000 v. Chr. bis 3000 n. Chr.
- Adresse: `horoskop.html#datum=1879-3-14&um=11:30&ort=48.4,9.99&haus=K`. Ohne `um` gilt die Uhrzeit als unbekannt: gerechnet wird für 12 Uhr, ohne Aszendent und Häuser. Der Name steht nicht in der Adresse und wird nirgends gespeichert.
- Anzeige: Kreis mit Aszendent links, Tabelle der Stände, eigene Texte, Aspekte, dazu das Sternbild nach den Grenzen der IAU. Dort steht die Sonne auch einmal im Schlangenträger.
- Jenseits der Polarkreise gibt es Placidus und Koch nicht immer; dann rechnet die Seite mit ganzen Zeichen und sagt es.
- Druckblätter: „Horoskop mit Deutung“ (zum Spaß zwei Seiten, klassisch drei bis vier) und „Nur der Kreis, groß“.
- Aufbau: `web/js/horoskop.js` rechnet, `horoskopbild.js` zeichnet (Zeichen als eigene Linien, damit sie auf jedem Gerät gleich aussehen), `horoskoptexte.js` deutet, `sternbilder.js` mit `sternbilddaten.js` findet das Sternbild.
- Deutung (ab 0.9.0): Umschalter „Klassisch, zwei Bücher“ (Vorgabe) und „Zum Spaß“ (`&deutung=spass`). Klassisch stellt zwei gemeinfreie Lehrbücher nebeneinander, immer beide und ohne Auswahl, damit sichtbar wird, wo sie vage bleiben oder sich widersprechen.
  - Alan Leo (gestorben 1917), The Key to Your Own Nativity, Ausgabe 1920, Internet Archive `dli.ernet.128062`. Max Heindel (gestorben 1919) und Augusta Foss Heindel (gestorben 1949), The Message of the Stars, 1918, Internet Archive `messageofstarses00heiniala`.
  - `web/js/horoskopklassisch.js`: 164 Einträge von Leo, 317 von Heindel, stark gekürzt und übersetzt. Weggelassen sind Krankheit, Tod, Straftaten und Sexualleben. Heindels Bedingung „gut gestellt“ ist nicht geprüft.
  - Leo deutet nur Sonne, Mond und Merkur in den Zeichen und Mond, Merkur, Uranus und Neptun in den Häusern einzeln, dazu die Aspekte. Einige Seiten fehlen in der Abschrift. Leere Einträge zeigen „–“, dazu ist nichts erfunden.
  - Verworfen: Blindtest mit fremden Horoskopen; Sepharial (nur Stichworte); Ebertin (bis Ende 2058 geschützt).
- Geprüft gegen Skyfield mit DE421 in acht Fällen (`tests/skyfield-horoskop.json`, erzeugt von `werkzeuge/skyfield_horoskop.py`): Aszendent und Himmelsmitte auf 0,003°, Längen auf 0,002°, alle Sternbilder gleich. Beispiel Einstein, 14.3.1879, 11:30 Ortszeit in Ulm: Sonne Fische, Mond Schütze, Aszendent 11° 38′ Krebs.
- Geprüft in Chromium, auch schmal und dunkel und als PDF. Nicht geprüft: Safari, Firefox.

## Orte und Karte (erneuert ab 0.8.0, 26.12.2026)

Anlass: Die Ortswahl war zu grob. Die Koordinaten von Natural Earth weichen bei 29 der 1614 Städte um 10 bis 29 km von GeoNames ab, bei Frauenfeld um 16 km, und kleinere Orte fehlten.

- Ortsfeld mit eigener Vorschlagsliste. Es kennt rund 176.000 Orte: weltweit ab 1000 Einwohnern, in Deutschland, Österreich, der Schweiz, Liechtenstein und Luxemburg ab 500. Gefunden wird auch ohne Akzente, mit Umschrift („Muenchen“) und mit Teilen („Lehrte, Nied“). Gemeinden ohne gleichnamigen Ort fehlen, etwa die Wedemark; ihre Ortsteile sind da, soweit GeoNames sie führt.
- Karte zum Hineinzoomen: Rad, Ziehen, zwei Finger, Knöpfe, Pfeiltasten. Größter Maßstab rund 20 km Kartenbreite. Ein Klick auf einen Ort nimmt dessen Koordinaten, sonst die Stelle selbst, je nach Maßstab auf ein bis drei Nachkommastellen.
- Dateien: `orte.json` (168 KB, 1614 Städte) lädt immer. `alle-orte.bin` (1,5 MB) kommt erst beim Tippen, beim Vergrößern der Karte oder wenn der Ort in der Adresse nicht genau einer der 1614 Städte ist. `feinkarte.bin` (1,1 MB) kommt erst beim Vergrößern. Lassen sie sich nicht laden, geht es mit der Auswahl weiter.
- Die `.bin`-Dateien sind mit gzip gepacktes JSON. Die Endung verhindert, dass ein Webserver sie selbst auspackt; der Leser käme aber auch damit zurecht.
- Quelle der Orte: GeoNames, CC BY 4.0. Die Nennung in der Fußzeile von „Himmel am Ort“, „Finsternisse“ und „Horoskop“ muss bleiben. Benutzt wird der feste Stand aus dem PyPI-Paket `geonamescache` 3.0.2, geprüft über die Prüfsumme.
- Regionsnamen kommen daher, in welcher Fläche von Natural Earth die Orte liegen. Wo das nicht eindeutig ist, steht nur das Land; das betrifft vor allem die Philippinen und die Elfenbeinküste.
- Zeitzone freier Koordinaten: die des nächsten Ortes. Mit der großen Liste ist das an Grenzen deutlich genauer als vorher. China bleibt einheitlich bei der Pekinger Zeit.
- Aufbau: `web/js/ortsverzeichnis.js` sucht und findet den nächsten Ort, `web/js/zoomkarte.js` zeichnet, `web/js/ortswahl.js` verbindet beides mit den Feldern. Seiten rufen vor dem Rechnen `ortswahl.bereit(stand)` auf.
- Verworfen: Kacheln von OpenStreetMap-Servern (fremder Server) und selbst gelagerte Straßenkarten (PMTiles). Brauchbare Zoomstufen wären weltweit viele Gigabyte groß, und für die Rechnung bringt eine Straße nichts.
- Geprüft in Chromium: Suche mit Tastatur und Maus, Karte an der Datumsgrenze, schmal, dunkel, ohne die großen Dateien. Nicht geprüft: Safari, Firefox, zwei Finger auf einem echten Gerät.

## Fehler nach Updates (behoben ab 0.8.1, 26.12.2026)

Gemeldet: Auf einem iPhone mit Safari (iOS 27.2.1) lief 0.8.0 nicht. Mit 0.8.1 läuft es dort (gemeldet am 26.12.2026). Das passt zur Ursache unten, beweist sie für dieses Gerät aber nicht.

- Nachgestellt in WebKitGTK 2.52.6: Das Webhosting schickt keine Regeln fürs Zwischenspeichern. WebKit mischte deshalb nach dem Wechsel von 0.7.0 auf 0.8.0 alte und neue Skripte, und „Horoskop“ startete nicht. Mit leerem Zwischenspeicher laufen dort alle sechs Seiten.
- Abhilfe: Im Paket hängt an jedem eigenen Skript, Stil und Datensatz die Version (`js/orte.js?v=0.8.1`, erzeugt von `werkzeuge/versioniere.mjs`). Die `.htaccess` verlangt mit `Cache-Control: no-cache`, dass der Browser jedes Mal nachfragt; ohne `mod_headers` auf dem Server fällt das weg. Eine schon gespeicherte alte HTML-Seite kann einmalig noch erscheinen, dann mit ihren alten Skripten.
- `web/js/start.js` läuft vor den Modulen und schreibt den Grund auf die Seite, wenn schon deren Laden scheitert. Vorher stand dort nur „Rechenkern wird geladen“. Fehlt WebAssembly, sagt die Seite das auch.
- Dazu berichtigt: „+“ und „−“ gehen auf den gewählten Ort zu, bis man die Karte selbst verschiebt. Wer keinen Ort genau trifft, aber keine 3 km neben einer der 1614 Städte liegt, bekommt deren Namen statt den eines Stadtteils (52,37, 9,72 ist wieder Hannover). Die Horoskoptabelle wird nicht mehr abgeschnitten; unter 1080 Pixel steht sie unter dem Kreis.
- WebKit lässt sich in der Cloud-Umgebung doch testen: Ubuntu-Paket `webkit2gtk-driver` mit `Xvfb`. Das ist dieselbe Engine wie in Safari, aber nicht Safari auf dem iPhone; Speichergrenzen und Fingerbedienung zeigt es nicht.

## Alte Browser (27.12.2026)

- Safari vor Version 16 ist ausgeschlossen. Anlass: MacBook von 2013 mit macOS 10.14.6 und Safari 14.1.2. Dort fehlen `await` auf oberster Ebene (5 Skripte), `toSorted`, `findLast`, `at`, `Object.hasOwn` und `DecompressionStream`; der Rechenkern braucht außerdem WebAssembly-Befehle (Bulk Memory, Umwandlung ohne Ausnahme), laut Anleitung ab Safari 15.4.
- `web/js/start.js` erkennt das und nennt den Ausweg: Auf macOS 10.12 bis 10.14 geht Firefox ESR 115, der alle genannten Funktionen kennt. Dort nicht selbst geprüft.
- In 0.10.2 überschrieben vier der sechs Seiten den Hinweis wieder (gemeldet vom Einbau), weil ihre Skripte trotzdem starteten. Ab 0.10.3 ist `web/js/browser.js` der erste Import jedes Seitenskripts und bricht bei zu altem Browser das Laden ab. Die Überschrift heißt dann „Browser zu alt“, die Felder sind gesperrt. Neue Seiten brauchen denselben ersten Import; ein Test prüft das.
- Nachgestellt in Chromium ohne `toSorted`, ohne `Object.hasOwn` und ohne WebAssembly. Nicht geprüft in einem wirklich alten Browser.

## Offen

- Git im verbundenen Ordner braucht in jedem Chat einmal die Löscherlaubnis, weil Git eigene Sperrdateien löscht.
- Test in Safari und Firefox

## GitHub-Zugang (getestet am 24.12.2026)

- Die Claude-App ist für `effzett` installiert, das Repository `astro` ist freigegeben.
- Aus der Shell im verbundenen Ordner gehen `clone` und `fetch`, aber **kein `push`** (403, gesperrt).
- Aus der Cloud-Umgebung von Claude geht `push`, und die Actions-Logs sind lesbar. **Tags** sind von dort gesperrt (403). Den Tag schiebt deshalb der Betreiber selbst hoch: `git push origin v0.1.0`. Erst danach entsteht das Release. Das Repository dort vorher mit Schreibzugriff anhängen.
- Weg, bei dem der lokale Ordner die Quelle bleibt: lokal committen, die Commits mit `git bundle` in die Cloud-Umgebung holen und von dort unverändert pushen, danach lokal `git fetch`. Die Commit-Hashes bleiben dabei gleich. In der Cloud wird nichts bearbeitet.
- Alternative: selbst im Terminal pushen.
- `Makefile` und `.github/workflows/*` sind für Claude im verbundenen Ordner geschützt und lassen sich dort nicht schreiben. Änderungen daran spielt der Betreiber selbst ein.

## Quellen und Versionen

| Was | Wo | Geprüfter Stand |
|---|---|---|
| swe3wasm | `npm install swe3wasm`, <https://github.com/aloistr/swe3wasm> | 3.2.0 (enthält Swiss Ephemeris 3.02.00) |
| Swiss Ephemeris 3 | <https://github.com/aloistr/swisseph3> | Commit `ee7102acb163dde158dbeac7f12ad1db24400b38` |
| Planetendateien `.se3` | Ordner `ephe` im selben Repository | 51 Dateien, zusammen 119 MB; gebraucht werden 49, zwei sind im Kern eingebaut |
| Dokumentation | <https://www.astro.com/swisseph/bindings/wasm/> | |

Größen: `swe3.wasm` rund 5,4 MB, jede Planetendatei rund 2,5 MB für 600 Jahre.
Für 1200–2400 sind keine Dateien nötig. Mit allen Dateien reicht der Zeitraum genau vom 10. August 13000 v. Chr. (julianisch, JD −3026605,47) bis zum 16. Februar 16997 (JD 7929133,5).

## Lizenz

Swiss Ephemeris gibt es wahlweise unter der AGPL oder als Professional License (CHF 700 für 6 Jahre, Stand Dezember 2026).
Eine Website, die `swe3wasm` im Browser ausführt, verbreitet es laut Anbieter. Gewählt ist die AGPL.

Das heißt: Quelltext des ganzen Projekts offenlegen, auf der Seite gut sichtbar darauf verlinken, Copyright- und Lizenzhinweise beibehalten.
Mit den Namen der Autoren oder von Astrodienst darf nicht geworben werden.
Das ist eine Einschätzung und keine Rechtsauskunft.

Das Repository muss also öffentlich gefüllt sein, bevor die Seite online geht.

## Stolperstellen

1. **Jahreszählung:** Die Bibliothek zählt astronomisch. Jahr 0 ist 1 v. Chr., −1952 ist 1953 v. Chr.
2. **Kalender:** Vor dem 15.10.1582 julianisch rechnen (`SE_JUL_CAL` = 0), danach gregorianisch (`SE_GREG_CAL` = 1).
3. **Dateigrenzen:** Genau am Rand eines 600-Jahre-Blocks wird auch die Nachbardatei gebraucht, sonst kommt „file not found“. Abhilfe, getestet: die Dateinamen mit einem Tag Vorlauf abfragen, also `ephe_file_names(jd - 1, jd_ende + 1)`. Ohne Dateien reicht das bis zum 30. Dezember 2399. Die Actions haben nur acht Testdateien: Tests über andere Zeiträume laufen lokal durch und scheitern dort.
4. **Delta T:** Ferne Epochen in Terrestrischer Zeit rechnen (`calc`, nicht `calc_ut`). Delta T beträgt um 3000 v. Chr. rund 20 Stunden, um 10000 v. Chr. rund 5 Tage, und ist nur extrapoliert. Mondstand zu einer Ortszeit und Sichtbarkeit von Finsternissen sind dort spekulativ.
5. **Fehler:** Die Funktionen werfen bei Rechenfehlern keine Ausnahme. Immer `retflag < 0` prüfen und `serr` anzeigen.
6. **Lokale Vorschau:** WebAssembly lädt nicht über `file://`. Es braucht einen kleinen Webserver (`make serve`).
7. **Alte Dateien:** `sepl_*.se1` und `semo_*.se1` aus Version 2 funktionieren nicht mit Version 3.
8. **Bahnlinien:** Geschwindigkeiten für Bahnellipsen ohne Nutation rechnen (`SEFLG_NONUT`), bei Saturn, Uranus und Neptun um den Schwerpunkt des Sonnensystems (`SEFLG_BARYCTR`). Sonst schwankt die gezeichnete Neptunbahn um rund 3 %.

## Minimalbeispiel

```js
import initSwe3 from "./swe3wasm/swe3wasm.mjs";
const swe = await initSwe3();

const jd = swe.julday(-1952, 2, 27, 0, swe.SE_JUL_CAL);   // 27. Februar 1953 v. Chr., 0 h TT
const namen = swe.ephe_file_names(jd - 1, jd + 1);
const { failed } = await swe.load_ephe_files(namen, "/astro/ephe/");
if (failed.length) throw new Error("Datei fehlt");

const { retflag, xx, serr } = swe.calc(jd, swe.SE_JUPITER, swe.SEFLG_SWIEPH);
if (retflag < 0) throw new Error(serr);
console.log(xx[0]);   // ekliptikale Länge in Grad: 289.82632
```

## Referenzwerte für Tests

Scheinbare geozentrische ekliptikale Länge in Grad, Äquinoktium des Datums, 0 h TT.
Gerechnet mit `swe3wasm` 3.2.0 und verglichen mit dem nativen `swetest` 3.02.00; größte Abweichung unter 0,0000001°.
Beide benutzen dieselbe Bibliothek, das ist also kein unabhängiger Beleg.
Alle sechs Zeilen und die Begegnung vom 29. Mai 7 v. Chr. stehen als Test in `tests/ephemeride.test.mjs`.

| Datum (astronomische Jahre) | JD (TT) | Sonne | Mond | Merkur | Venus | Mars | Jupiter | Saturn |
|---|---|---|---|---|---|---|---|---|
| 1.1.−9999 jul. | −1931076.5 | 206.19892 | 272.77989 | 180.33906 | 237.70845 | 307.47451 | 31.95786 | 125.58890 |
| 1.3.−2999 jul. | 625732.5 | 315.79608 | 299.77160 | 303.03526 | 301.81011 | 0.99259 | 180.12328 | 93.83462 |
| 27.2.−1952 jul. | 1008146.5 | 321.01698 | 229.59823 | 293.44746 | 293.67979 | 293.67982 | 289.82632 | 294.18857 |
| 29.5.−6 jul. | 1719014.5 | 63.98810 | 61.32918 | 89.10349 | 96.17874 | 166.00259 | 350.86397 | 350.90037 |
| 24.12.2026 greg. | 2461398.5 | 272.16960 | 91.28174 | 267.22441 | 225.75595 | 158.61802 | 146.82840 | 8.08588 |
| 1.1.9000 greg. | 5008242.5 | 282.65319 | 198.51539 | 265.07506 | 315.49276 | 306.58292 | 188.22351 | 12.99430 |

Unabhängig geprüft (Skyfield mit JPL DE440) sind bisher nur Sonne, Mond und Mars am 24.12.2026, 21 Uhr UT: Abweichung höchstens 0,1″.

Ergebnisse, die eine Suche wiederfinden muss:

- **Engste Gruppe Merkur bis Saturn** (fünf Planeten ohne Sonne und Mond), 2400–1800 v. Chr., tageweise: 27. Februar 1953 v. Chr., Spanne 4,36° in Länge. Rechenzeit im Browser 4,4 s für 218.419 Tage.
- **Jupiter–Saturn dreifach** 7 v. Chr. (kleinster Winkelabstand): 29. Mai 59,1′; 30. September 58,5′; 5. Dezember 63,2′
- **Nächste sehr enge Jupiter–Saturn-Begegnung:** 15. März 2080, 6,0′
- **Jupiter–Saturn im ganzen Zeitraum der Daten** (gezählt 25.12.2026, Minima des Winkelabstands): 1511 Begegnungen mit zusammen 2368 Minima unter 3°; davon 1221 unter 1°, 518 unter 0,5°, 100 unter 0,1°. Rechenzeit in Node 29 s bei 4 Tagen Schrittweite.
- **Gruppen Merkur bis Saturn im ganzen Zeitraum** (gezählt 25.12.2026, stundengenau, Spanne in Länge): 851 unter 30°, 108 unter 15°, 39 unter 10°, 5 unter 5°. Die engsten: 5. Januar 6728, 8 h TT (2,95°), 24. Januar 5874, 6 h TT (2,95°), 27. Februar 1953 v. Chr., 11 h TT (4,31°). Nur um 0 h gerechnet sind die Werte größer, 1953 v. Chr. 4,36°.
- **Mars am nächsten**, 1900–2299, unter 0,3729 AE: 22. August 1924, 27. August 2003, 24. August 2208, 28. August 2287 (0,37225 AE)
- **Venus zieht vor Jupiter vorbei:** 22. November 2065, kleinster Abstand der Mittelpunkte 0,24′
- **Transite vor der Sonne:** Merkur 13. November 2032, Venus 11. Dezember 2117
- **Totale Sonnenfinsternis in Hannover** (52,37° N, 9,73° O): 7. Oktober 2135, davor zuletzt 1433
- **Polnächster Stand:** Thuban um 2800 v. Chr., Polaris um 2100

## Zweiter Umfang (A bis E bestätigt und gebaut am 25.12.2026)

Zwei neue Seiten, „Himmel am Ort“ und „Finsternisse“, dazu Druckblätter für alle Seiten. Beide neuen Seiten brauchen einen Ort und eine Ortszeit, deshalb kommt das zuerst.

**A. Ort und Zeit, B. Seite „Himmel am Ort“:** gebaut, siehe eigener Abschnitt oben

**C. Seite „Finsternisse“:** gebaut, siehe eigener Abschnitt oben

**D. Durchgänge und Bedeckungen:** gebaut, siehe eigener Abschnitt oben

**E. Druckblätter für alle Seiten:** gebaut, siehe eigener Abschnitt oben

**Reihenfolge:** 0.4.0 = A und B (gebaut), 0.5.0 = C (gebaut), 0.6.0 = D (gebaut), 0.7.0 = E (gebaut). Die Bilder in B bis D werden gleich so gezeichnet, dass sie sich drucken lassen.

**Probe am 25.12.2026 mit swe3wasm 3.2.0, Ort 52,37° N, 9,73° O, 55 m:**

- Vorhanden und gelaufen: `sol_eclipse_when_loc`, `lun_eclipse_when_loc`, `sol_eclipse_where`, `lun_occult_when_loc`, `rise_trans`, `azalt`, `deltat`
- Sonnenfinsternis 12.8.2026, MESZ: Anfang 19:16, Höhepunkt 20:09, Bedeckung 86,2 %, Größe 0,885, Sonnenhöhe 5,2°, Sonnenuntergang 20:52. Deckt sich mit den Angaben auf eclipseando.com für Hannover.
- Sonnenfinsternis 7.10.2135: total, 7:31:50 bis 7:34:39 UT
- Sonne am 25.12.2026, MEZ: Aufgang 8:30, höchster Stand 12:21, Untergang 16:12, astronomische Dämmerung 6:23 bis 18:19
- Rechenzeit in Node: alle 79 Sonnenfinsternisse 1900–2100 am Ort 0,5 s; Tageskurven von Sonne und Mond 13 ms; ein Jahr mit neun Sonnenzeiten je Tag 2,7 s, dafür Stützstellen und Interpolation nehmen
- Venusdurchgänge 2004, 2012 und 2117 findet eine eigene Rechnung.

**Achtung:**

- Die Finsternisfunktionen rechnen Auf- und Untergang ohne Lichtbrechung (12.8.2026: 20:48:40 statt 20:52:15). Zeiten am Horizont immer aus `rise_trans` nehmen.
- `rise_trans` meldet mit −2, dass es keinen Auf- oder Untergang gibt.
- Alles, was am Ort hängt, hängt an Delta T. 1 Stunde Fehler verschiebt eine Finsternis um 15 Längengrade. Vorschlag: Seiten für 2000 v. Chr. bis 3000 n. Chr. öffnen und außerhalb der Neuzeit deutlich warnen.
- Auf- und Untergang sind auch heute nicht sekundengenau: Zwischen 1040 hPa bei −20 °C und 980 hPa bei 30 °C liegen in Hannover am 25.12.2026 knapp zwei Minuten. Deshalb Anzeige auf Minuten.

## Ideen für später

- Gegenseitige Planetenbedeckungen
- Wandernder Polarstern
- Länge der Jahreszeiten über Jahrtausende
- Erster Morgenaufgang des Sirius und ägyptischer Kalender
- Marsschleifen, geozentrisch und heliozentrisch nebeneinander
- Planeten ziehen und damit die Zeit verstellen (zurückgestellt, siehe „Steckbrief“)

## Nächster Schritt

Firefox, Safari auf dem Mac und der Ausdruck auf Papier sind weiter ungeprüft. Danach die Ideen für später.
