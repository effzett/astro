# Rechnet web/js/sternbilddaten.js und tests/skyfield-horoskop.json mit Skyfield und JPL DE421.
# Nötig: pip install skyfield skyfield-data; Aufruf: python3 werkzeuge/skyfield_horoskop.py ZIELORDNER
# sternbilddaten.js: die Grenzen der 88 Sternbilder nach N. G. Roman (1987, CDS VI/42), wie Skyfield sie mitbringt, als Raster:
# für jedes Feld aus Rektaszension und Deklination (B1875) das Sternbild.
# skyfield-horoskop.json: Aszendent, Himmelsmitte, Längen und Sternbilder für einige Geburtszeiten, unabhängig vom Rechenkern.
import json, sys, warnings
warnings.filterwarnings("ignore")
import numpy as np
from skyfield.api import Loader, load_constellation_map
from skyfield.functions import load_bundled_npy
from skyfield.nutationlib import mean_obliquity
from skyfield_data import get_skyfield_data_path

load = Loader(get_skyfield_data_path(), verbose=False)
eph = load("de421.bsp")
ts = load.timescale(builtin=True)
bild = load_constellation_map()
KOERPER = {"sonne": "sun", "mond": "moon", "merkur": "mercury", "venus": "venus", "mars": "mars", "jupiter": "jupiter barycenter", "saturn": "saturn barycenter", "uranus": "uranus barycenter", "neptun": "neptune barycenter", "pluto": "pluto barycenter"}
FAELLE = [((1961, 3, 21, 5, 30), 52.37, 9.73), ((1927, 11, 5, 22, 5), 48.14, 11.58), ((1984, 7, 1, 12, 0), -33.87, 151.21), ((2000, 1, 1, 0, 0), 40.71, -74.01), ((2026, 12, 26, 13, 24), 52.37, 9.97), ((2011, 6, 21, 17, 16), 64.15, -21.95), ((1969, 7, 20, 20, 17), -0.18, -78.47), ((2040, 9, 8, 3, 45), 35.68, 139.69)]
aus = []
for zeit, breite, laenge in FAELLE:
    t = ts.ut1(*zeit)
    ramc = np.radians((t.gast * 15 + laenge) % 360)
    d_psi, d_eps = t._nutation_angles_radians
    eps = np.radians(mean_obliquity(t.tdb) / 3600) + d_eps
    phi = np.radians(breite)
    mc = np.degrees(np.arctan2(np.sin(ramc), np.cos(ramc) * np.cos(eps))) % 360
    ac = np.degrees(np.arctan2(np.cos(ramc), -(np.sin(ramc) * np.cos(eps) + np.tan(phi) * np.sin(eps)))) % 360
    ort = {}
    for name, ziel in KOERPER.items():
        p = eph["earth"].at(t).observe(eph[ziel]).apparent()
        ort[name] = [round(float(p.ecliptic_latlon(epoch="date")[1].degrees), 5), str(bild(p))]
    aus.append({"jd": float(t.ut1), "breite": breite, "laenge": laenge, "ac": round(float(ac), 5), "mc": round(float(mc), 5), "planeten": ort})
json.dump(aus, open(sys.argv[1] + "/skyfield-horoskop.json", "w"), separators=(",", ":"))

# Raster der Sternbilder, nur bis 45° Deklination: Weiter kommt kein Planet.
k = load_bundled_npy("constellations.npz")
ra, dekl, raster, namen = k["sorted_ra"], k["sorted_dec"], k["radec_to_index"], [str(n) for n in k["indexed_abbreviations"]]
unten, oben = int(np.searchsorted(dekl, -45)), int(np.searchsorted(dekl, 45))
gebraucht = sorted({int(x) for x in raster[:, unten:oben + 1].ravel()})
zeilen = []
for j in range(unten, oben + 1):
    zeile, vor = [], None  # abwechselnd: Nummer der Rektaszensionsgrenze, ab der das Sternbild gilt, und seine Nummer
    for i, wert in enumerate(raster[:, j]):
        if wert != vor:
            zeile += [i, gebraucht.index(int(wert))]
            vor = wert
    zeilen.append(zeile)
daten = json.dumps({"namen": [namen[x] for x in gebraucht], "ra": [round(float(x), 5) for x in ra], "dekl": [round(float(x), 5) for x in dekl[unten:oben]], "zeilen": zeilen}, separators=(",", ":"))
open(sys.argv[1] + "/sternbilddaten.js", "w").write("// Erzeugt von werkzeuge/skyfield_horoskop.py aus den Sternbildgrenzen nach N. G. Roman (1987, CDS VI/42)\nexport default " + daten + ";\n")
