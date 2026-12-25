# Rechnet tests/skyfield-finsternisse.json: unabhängige Vergleichswerte mit Skyfield und JPL DE421.
# Nötig: pip install skyfield skyfield-data; Aufruf: python3 werkzeuge/skyfield_finsternisse.py > tests/skyfield-finsternisse.json
# Sonne: Kontakte dort, wo der Abstand der Mittelpunkte gleich der Summe oder Differenz der Halbmesser ist.
import json, sys, warnings
warnings.filterwarnings("ignore")
import numpy as np
from skyfield import eclipselib
from skyfield.api import Loader, wgs84
from skyfield_data import get_skyfield_data_path

load = Loader(get_skyfield_data_path(), verbose=False)
eph = load("de421.bsp")
ts = load.timescale(builtin=True)
sonne, mond, erde = eph["sun"], eph["moon"], eph["earth"]
RS, RM = 696000.0, 1738.15  # km, wie in der Swiss Ephemeris
TAL = 0.99916  # kleinerer Mondhalbmesser für den 2. und 3. Kontakt, wegen der Täler am Mondrand

ORTE = {"Hannover": (52.37, 9.72), "Stuttgart": (48.78, 9.18), "Kairo": (30.05, 31.25), "Sydney": (-33.87, 151.21), "Dallas": (32.78, -96.8), "Reykjavik": (64.15, -21.95)}
TAGE = [(1999, 8, 11), (2005, 10, 3), (2015, 3, 20), (2024, 4, 8), (2026, 8, 12), (2027, 8, 2), (2028, 7, 22), (2030, 6, 1), (2038, 1, 5)]


def lage(ort, jd):
    t = ts.ut1_jd(jd)
    o = (erde + wgs84.latlon(*ort)).at(t)
    s, m = o.observe(sonne).apparent(), o.observe(mond).apparent()
    rs, rm = np.degrees(np.arcsin(RS / s.distance().km)), np.degrees(np.arcsin(RM / m.distance().km))
    return s.separation_from(m).degrees, rs, rm, s.altaz()[0].degrees


def nullstelle(f, a, b):
    fa = f(a)
    for _ in range(50):
        c = (a + b) / 2
        fc = f(c)
        if (fa < 0) == (fc < 0):
            a, fa = c, fc
        else:
            b = c
    return (a + b) / 2


liste = []
for tag in TAGE:
    t0 = ts.ut1(*tag).ut1
    for name, ort in ORTE.items():
        jd = t0 - 0.3 + np.arange(0, 1.6, 1 / 1440)
        d, rs, rm, h = lage(ort, jd)
        i = int(np.argmin(d))
        a, b = jd[max(0, i - 2)], jd[min(len(jd) - 1, i + 2)]
        for _ in range(60):
            p, q = a + (b - a) / 3, b - (b - a) / 3
            if lage(ort, p)[0] < lage(ort, q)[0]:
                b = q
            else:
                a = p
        m = (a + b) / 2
        d0, rs0, rm0, h0 = lage(ort, m)
        if d0 >= rs0 + rm0:
            liste.append({"ort": name, "breite": ort[0], "laenge": ort[1], "tag": tag, "kontakte": None})
            continue
        aussen = lambda x: (lambda v: v[0] - v[1] - v[2])(lage(ort, x))
        innen = lambda x: (lambda v: v[0] - abs(v[1] - TAL * v[2]))(lage(ort, x))
        k = [nullstelle(aussen, m - 0.12, m), None, m, None, nullstelle(aussen, m, m + 0.12)]
        if innen(m) < 0:
            k[1], k[3] = nullstelle(innen, m - 0.02, m), nullstelle(innen, m, m + 0.02)
        liste.append({"ort": name, "breite": ort[0], "laenge": ort[1], "tag": tag, "kontakte": [x and round(float(x), 7) for x in k],
                      "groesse": round(float((rs0 + rm0 - d0) / (2 * rs0)), 5), "hoehe": round(float(h0), 3)})
t, y, details = eclipselib.lunar_eclipses(ts.ut1(2000, 1, 1), ts.ut1(2040, 1, 1), eph)
monde = [[round(float(a), 5), int(b), round(float(u), 4), round(float(p), 4)] for a, b, u, p in zip(t.ut1, y, details["umbral_magnitude"], details["penumbral_magnitude"])]
json.dump({"sonne": liste, "mond": monde}, sys.stdout, separators=(",", ":"))
print()
