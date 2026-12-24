# Astro – Projektstand

Stand: 24.12.2026, Version 0.1.0 ist die erste Veröffentlichung. Der Einbau in die Website steht noch aus. Diese Datei ist die Übergabe zwischen den Chats: zuerst lesen, bei jeder Entscheidung nachziehen.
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
- `make`-Ziele: `daten`, `daten-test`, `serve`, `test`, `paket`, `release`, `aufraeumen`

## Stand der ersten Seite

- Draufsicht auf die Ekliptik mit Bahnen; der Teil südlich der Ekliptik ist gestrichelt. Abstände gestaucht (Wurzel), maßstäblich bis Neptun oder maßstäblich bis Mars.
- Band ±10° um die Ekliptik, von der Erde aus gesehen
- Datumswahl mit v. Chr./n. Chr., Schritte um Tag und Jahr, Abspielen mit acht Tempi ab 1 Tag je Sekunde, Datum in der Adresse (`#datum=-1952-2-27`, astronomische Jahre)
- Tabelle mit den Zahlen; Häkchen darin bestimmen, welche Himmelskörper in beiden Bildern erscheinen. Die Auswahl steht in der Adresse (`&ohne=mond,uranus`), im Browser wird nichts gespeichert.
- Version oben rechts: im Paket `Version 0.1.0 (Commit)`, in der Vorschau `Entwicklung (Commit)`, bei offenen Änderungen mit Hinweis
- Die Bahnlinien sind momentane Keplerbahnen und dienen nur der Zeichnung. Die Orte kommen immer aus dem Rechenkern.

Geprüft: Tests in Node 22 und die Seite in Chromium. Die Tests laufen auch in den Actions. Nicht geprüft: Safari, Firefox, Webhosting.

## Navigation (angenommen 25.12.2026)

- Jede Funktion bekommt eine eigene Seite mit eigener Adresse; eine Leiste oben auf allen Seiten verbindet sie: „Planetenstand“, „Konstellationen“, „Datum finden“.
- Treffer einer Suche verlinken auf den Planetenstand mit passendem Datum und passender Auswahl.
- Die Leiste kommt zusammen mit der zweiten Funktion.

## Offen

- Einbau unter `zenmeister.de/astro/` nach der Anleitung in `README.md`
- Git im verbundenen Ordner braucht in jedem Chat einmal die Löscherlaubnis, weil Git eigene Sperrdateien löscht.
- Prüfen, ob das Webhosting `.mjs` als `text/javascript` und `.wasm` als `application/wasm` ausliefert. Die passende `.htaccess` liegt schon in `web/`.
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
3. **Dateigrenzen:** Genau am Rand eines 600-Jahre-Blocks wird auch die Nachbardatei gebraucht, sonst kommt „file not found“. Abhilfe, getestet: die Dateinamen mit einem Tag Vorlauf abfragen, also `ephe_file_names(jd - 1, jd_ende + 1)`.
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
- **Jupiter–Saturn dreifach** 7 v. Chr. (kleinster Winkelabstand): 29. Mai 59,1′; 30. September 58,5′; 5. Dezember 63,3′
- **Nächste sehr enge Jupiter–Saturn-Begegnung:** 15. März 2080, 6,0′
- **Venus zieht vor Jupiter vorbei:** 22. November 2065, kleinster Abstand der Mittelpunkte 0,24′
- **Transite vor der Sonne:** Merkur 13. November 2032, Venus 11. Dezember 2117
- **Totale Sonnenfinsternis in Hannover** (52,37° N, 9,73° O): 7. Oktober 2135, davor zuletzt 1433
- **Polnächster Stand:** Thuban um 2800 v. Chr., Polaris um 2100

## Ideen für später

- Finsternisse für einen Ort, auch historische
- Transite von Merkur und Venus, gegenseitige Planetenbedeckungen
- Wandernder Polarstern
- Länge der Jahreszeiten über Jahrtausende
- Erster Morgenaufgang des Sirius und ägyptischer Kalender
- Marsschleifen, geozentrisch und heliozentrisch nebeneinander
- Himmel heute: Auf- und Untergänge, Dämmerung, Mondphase

## Nächster Schritt

Eingebaute Seite live ansehen, auch in Safari und Firefox. Danach Punkt 2 des ersten Umfangs: die Suche nach engen Konstellationen.
