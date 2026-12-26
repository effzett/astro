# Astro

Astronomische Berechnungen, die vollständig im Browser laufen. Die Seite „Planetenstand“ zeigt die Planeten in der Ekliptik zu einem beliebigen Datum zwischen 13000 v. Chr. und 16997 n. Chr.: von oben auf das Sonnensystem gesehen und als Band am Himmel. Ein Himmelskörper im Bild lässt sich antippen, dann stehen seine Daten darunter. „Konstellationen“ listet enge Begegnungen von Jupiter und Saturn und enge Gruppen der fünf hellen Planeten; jeder Treffer führt auf den Planetenstand dieses Tages. „Datum finden“ sucht mit bis zu vier eigenen Bedingungen, etwa Winkel, Entfernung oder Ort in der Ekliptik. „Himmel am Ort“ zeigt Auf- und Untergänge, Dämmerung und Mondphase für einen Ort auf der Erde. „Finsternisse“ zeigt Sonnen- und Mondfinsternisse mit Ablauf am Ort und Weltkarte, dazu Merkur und Venus vor der Sonne und Planeten hinter dem Mond. „Horoskop“ zeigt den klassischen Horoskopkreis: richtig gerechnet, gedeutet nach zwei gemeinfreien Lehrbüchern von 1918 und 1920 im Vergleich oder wahlweise zum Spaß, und mit dem Sternbild daneben, in dem Sonne, Mond und Planeten wirklich stehen. Jede Seite hat Druckblätter in A4, die sich auch als PDF sichern lassen.

## Loslegen

Nötig sind Node.js ab Version 22, `make` und `zip`.

```sh
make serve    # Vorschau unter http://localhost:8080/astro/
make daten    # Planetendateien für Jahre außerhalb von 1200 bis 2400 (114 MB)
make test
```

`make` ohne Ziel zeigt alle Abläufe.

Die Listen in `web/listen/` sind vorausgerechnet und liegen im Git. Nach Änderungen an der Suche rechnet `make listen` sie neu; das dauert rund zwei Minuten und braucht alle Planetendateien.

Karte, Städte und Zeitzonen in `web/karte/` stammen von Natural Earth und aus der Zeitzonendatenbank der IANA, beide gemeinfrei, die rund 174.000 weiteren Orte von [GeoNames](https://www.geonames.org/) unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de), ausgewählt und teils deutsch benannt. Neu erzeugt werden sie mit `node werkzeuge/karte.mjs` und danach `node werkzeuge/ortsliste.mjs`; beide melden, was sie dabei berichtigt haben.

## Auf die Website bringen

1. `make release VERSION=0.1.0` testet lokal, setzt die Version und schiebt den Tag zu GitHub. Dort laufen die Tests noch einmal, danach entsteht das Release mit `astro-0.1.0.zip`.
2. ZIP und `SHA256SUMS` aus dem Release laden und die Prüfsumme vergleichen.
3. Den Inhalt des Ordners `astro/` aus dem ZIP nach `/astro/` auf den Webserver legen, auch die versteckte Datei `.htaccess`. Der Ordner `/astro/ephe/` bleibt dabei erhalten.
4. Einmalig die 49 Dateien aus `daten/ephe/` nach `/astro/ephe/` legen. Sie gehören nicht zum ZIP. Ohne sie funktionieren nur die Jahre 1200 bis 2400.
5. Prüfen: `horoskop.html` kommt mit `Cache-Control: no-cache` (aus der `.htaccess`); `.mjs` kommt als `text/javascript`, `.wasm` als `application/wasm`; oben rechts steht die neue Version; `/astro/#datum=-1952-2-27` zeigt den 27. Februar 1953 v. Chr.

## Aufbau

| Ort | Inhalt |
|---|---|
| `web/` | die Seiten, ohne Buildschritt |
| `web/listen/` | vorausgerechnete Begegnungen, erzeugt von `werkzeuge/listen.mjs` |
| `web/karte/` | Landumrisse, Städte und Zeitzonen, erzeugt von `werkzeuge/karte.mjs`; feine Karte und Ortsverzeichnis, erzeugt von `werkzeuge/ortsliste.mjs` |
| `werkzeuge/` | Skripte hinter den `make`-Zielen |
| `daten/ephe.sha256` | Prüfsummen der Planetendateien |
| `tests/` | Tests für Rechnung, Kalender, Listen, Suche, Orte und Karte, Ortszeit, Himmel, Finsternisse, Durchgänge, Monatstabellen, Horoskop, Steckbrief und Zeichnung; `skyfield.json`, `skyfield-finsternisse.json`, `skyfield-durchgaenge.json`, `skyfield-horoskop.json` und `skyfield-steckbrief.json` enthalten unabhängige Vergleichswerte |
| `PROJEKT.md` | Stand, Entscheidungen und Referenzwerte |

## Lizenz

AGPL 3.0, siehe `LICENSE`. Der Rechenkern ist `swe3wasm` mit der Swiss Ephemeris; dessen Copyright- und Lizenzhinweis liegt jedem Paket bei.
