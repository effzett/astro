# Astro

Astronomische Berechnungen, die vollständig im Browser laufen. Die erste Seite zeigt die Planeten in der Ekliptik zu einem beliebigen Datum zwischen 13000 v. Chr. und 16997 n. Chr.: von oben auf das Sonnensystem gesehen und als Band am Himmel.

## Loslegen

Nötig sind Node.js ab Version 22, `make` und `zip`.

```sh
make serve    # Vorschau unter http://localhost:8080/astro/
make daten    # Planetendateien für Jahre außerhalb von 1200 bis 2400 (114 MB)
make test
```

`make` ohne Ziel zeigt alle Abläufe.

## Auf die Website bringen

1. `make release VERSION=0.1.0` testet lokal, setzt die Version und schiebt den Tag zu GitHub. Dort laufen die Tests noch einmal, danach entsteht das Release mit `astro-0.1.0.zip`.
2. Den Ordner `astro/` aus dem ZIP auf den Webserver legen.
3. Einmalig die Dateien aus `daten/ephe/` nach `astro/ephe/` legen. Sie gehören nicht zum ZIP und bleiben bei neuen Versionen liegen. Ohne sie funktionieren die Jahre 1200 bis 2400.

## Aufbau

| Ort | Inhalt |
|---|---|
| `web/` | die Seite, ohne Buildschritt |
| `werkzeuge/` | Skripte hinter den `make`-Zielen |
| `daten/ephe.sha256` | Prüfsummen der Planetendateien |
| `tests/` | Tests für Rechnung, Kalender und Zeichnung |
| `PROJEKT.md` | Stand, Entscheidungen und Referenzwerte |

## Lizenz

AGPL 3.0, siehe `LICENSE`. Der Rechenkern ist `swe3wasm` mit der Swiss Ephemeris; dessen Copyright- und Lizenzhinweis liegt jedem Paket bei.
