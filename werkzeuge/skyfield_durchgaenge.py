# Rechnet tests/skyfield-durchgaenge.json: unabhängige Vergleichswerte mit Skyfield und JPL DE421 für Durchgänge und Bedeckungen.
# Nötig: pip install skyfield skyfield-data; Aufruf: python3 werkzeuge/skyfield_durchgaenge.py > tests/skyfield-durchgaenge.json
# Die Bedeckungen sucht das Skript selbst: Alle Annäherungen des Mondes unter 2,5° werden am Ort nachgerechnet.
import json, sys, warnings
warnings.filterwarnings("ignore")
import numpy as np
from skyfield.api import Loader, wgs84
from skyfield_data import get_skyfield_data_path

load = Loader(get_skyfield_data_path(), verbose=False)
eph = load("de421.bsp")
ts = load.timescale(builtin=True)
erde = eph["earth"]
# Halbmesser in km wie in web/js/durchgang.js
KOERPER = {"sonne": ("sun", 696000.0), "mond": ("moon", 1738.15), "merkur": ("mercury", 2439.7), "venus": ("venus", 6051.8), "mars": ("mars", 3389.5), "jupiter": ("jupiter barycenter", 69911.0),
           "saturn": ("saturn barycenter", 58232.0), "uranus": ("uranus barycenter", 25362.0), "neptun": ("neptune barycenter", 24622.0)}
ORTE = {"Hannover": (52.37, 9.72), "Sydney": (-33.87, 151.21), "Dallas": (32.78, -96.8)}
DURCHGAENGE = [("venus", 2004, 6, 8), ("venus", 2012, 6, 6), ("merkur", 2003, 5, 7), ("merkur", 2006, 11, 8), ("merkur", 2016, 5, 9), ("merkur", 2019, 11, 11), ("merkur", 2032, 11, 13), ("merkur", 2049, 5, 7), ("merkur", 1999, 11, 15)]


def lage(ort, gross, klein, jd):
    o = (erde + wgs84.latlon(*ort)).at(ts.ut1_jd(jd))
    g, k = (o.observe(eph[KOERPER[n][0]]).apparent() for n in (gross, klein))
    r = [np.degrees(np.arcsin(KOERPER[n][1] / x.distance().km)) for n, x in ((gross, g), (klein, k))]
    return g.separation_from(k).degrees, r[0], r[1]


def nullstelle(f, a, b):
    fa = f(a)
    for _ in range(40):
        c = (a + b) / 2
        fc = f(c)
        if (fa < 0) == (fc < 0):
            a, fa = c, fc
        else:
            b = c
    return (a + b) / 2


def ablauf(ort, gross, klein, mitte, weit):
    jd = np.linspace(mitte - weit, mitte + weit, 240)
    d = lage(ort, gross, klein, jd)[0]
    i = int(np.argmin(d))
    a, b = jd[max(0, i - 1)], jd[min(len(jd) - 1, i + 1)]
    for _ in range(45):
        p, q = a + (b - a) / 3, b - (b - a) / 3
        if lage(ort, gross, klein, p)[0] < lage(ort, gross, klein, q)[0]:
            b = q
        else:
            a = p
    m = (a + b) / 2
    d0, rg, rk = lage(ort, gross, klein, m)
    if d0 >= rg + rk:
        return None, float(d0)
    aussen = lambda x: (lambda v: v[0] - v[1] - v[2])(lage(ort, gross, klein, x))
    innen = lambda x: (lambda v: v[0] - v[1] + v[2])(lage(ort, gross, klein, x))
    k = [nullstelle(aussen, m - weit, m), None, m, None, nullstelle(aussen, m, m + weit)]
    if innen(m) < 0:
        k[1], k[3] = nullstelle(innen, k[0], m), nullstelle(innen, m, k[4])
    return [x and round(float(x), 7) for x in k], float(d0)


durchgaenge = []
for klein, *tag in DURCHGAENGE:
    t0 = ts.ut1(*tag).ut1
    jd = t0 - 0.5 + np.arange(0, 2, 1 / 288)
    d = erde.at(ts.ut1_jd(jd))
    sep = d.observe(eph["sun"]).apparent().separation_from(d.observe(eph[KOERPER[klein][0]]).apparent()).degrees
    m = float(jd[int(np.argmin(sep))])
    for name, ort in ORTE.items():
        k, d0 = ablauf(ort, "sonne", klein, m, 0.25)
        durchgaenge.append({"planet": klein, "tag": tag, "ort": name, "kontakte": k, "abstand": round(d0, 6)})
bedeckungen = []
von, bis = ts.ut1(2020, 1, 1).ut1, ts.ut1(2045, 1, 1).ut1
stunden = np.arange(von, bis, 1 / 24)
mond = erde.at(ts.ut1_jd(stunden)).observe(eph["moon"]).apparent()
for klein in list(KOERPER)[2:]:
    sep = mond.separation_from(erde.at(ts.ut1_jd(stunden)).observe(eph[KOERPER[klein][0]]).apparent()).degrees
    for i in np.flatnonzero((sep[1:-1] < sep[:-2]) & (sep[1:-1] <= sep[2:]) & (sep[1:-1] < 2.5)) + 1:
        for name, ort in ORTE.items():
            k, d0 = ablauf(ort, "mond", klein, float(stunden[i]), 0.2)
            if k:
                bedeckungen.append([klein, name, *k])
json.dump({"orte": ORTE, "durchgaenge": durchgaenge, "bedeckungen": bedeckungen}, sys.stdout, separators=(",", ":"))
print()
