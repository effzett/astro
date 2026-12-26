# Vergleichswerte für den Steckbrief aus Skyfield mit JPL DE421, unabhängig vom Rechenkern.
# Aufruf: pip install skyfield skyfield-data; python3 werkzeuge/skyfield_steckbrief.py > tests/skyfield-steckbrief.json
# Zeile: [JD (TT), Körper, Abstand zur Erde, zur Sonne (AE), Tempo (km/s), Winkel zur Sonne (Grad), beleuchteter Anteil, Helligkeit, Sternbild]
import json
import math

import skyfield_data
from skyfield.api import Loader, load_constellation_map
from skyfield.magnitudelib import planetary_magnitude

lade = Loader(skyfield_data.get_skyfield_data_path())
ts, e, sternbild = lade.timescale(builtin=True), lade("de421.bsp"), load_constellation_map()
NAMEN = {"merkur": "mercury", "venus": "venus", "mars": "mars", "jupiter": "jupiter barycenter", "saturn": "saturn barycenter", "uranus": "uranus barycenter", "neptun": "neptune barycenter"}
zeilen = []
for datum in [(1950, 3, 1), (1986, 7, 10), (2026, 12, 26), (2041, 5, 5)]:
    t = ts.tt(*datum)
    sonne = e["earth"].at(t).observe(e["sun"]).apparent()
    for name, ziel in NAMEN.items():
        gesehen = e["earth"].at(t).observe(e[ziel])
        ort, bahn = gesehen.apparent(), (e[ziel] - e["sun"]).at(t)
        zeilen.append([float(t.tt), name, round(float(ort.distance().au), 5), round(float(bahn.distance().au), 5), round(math.hypot(*bahn.velocity.km_per_s), 3),
                       round(float(ort.separation_from(sonne).degrees), 3), round(float(ort.fraction_illuminated(e["sun"])), 4), round(float(planetary_magnitude(gesehen)), 2), sternbild(ort)])
print("[\n" + ",\n".join(json.dumps(z) for z in zeilen) + "\n]")
