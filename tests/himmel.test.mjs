import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ephemeride } from "./hilfe.mjs";
import { ortsteil } from "../web/js/adresse.js";
import { AM_HIMMEL, erstelleHimmel, mondphase, naechstePhasen, phasenname, richtungstext, STUFEN } from "../web/js/himmel.js";
import { deute, koordinaten, liesOrt, naechsteStadt, schreibeOrt, sucheOrt } from "../web/js/orte.js";
import { dauer, gueltigeZone, tagesgrenzen, uhrzeit, versatz } from "../web/js/ortszeit.js";

const lies = async (pfad) => JSON.parse(await readFile(new URL(pfad, import.meta.url), "utf8"));
const eph = await ephemeride();
const { orte, zoneBei } = deute(await lies("../web/karte/orte.json"));
const jd = (j, m, t) => Date.UTC(j, m - 1, t) / 864e5 + 2440587.5; // gregorianisch
const HANNOVER = { breite: 52.37, laenge: 9.72 };
const sekunden = (a, b) => Math.abs(a - b) * 86400;

// tests/skyfield.json stammt aus werkzeuge/skyfield_vergleich.py: Skyfield mit JPL DE421, also unabhängig vom Rechenkern.
const vergleich = await lies("skyfield.json");
test("Auf- und Untergänge, höchster Stand und Dämmerungen wie bei Skyfield", () => {
  assert.equal(vergleich.orte.length, 30);
  for (const o of vergleich.orte) {
    const himmel = erstelleHimmel(eph, o), wo = `${o.ort} ${o.von}`;
    for (const { id, nr } of AM_HIMMEL) {
      const soll = o.koerper[id];
      if (!soll) continue;
      const ist = himmel.koerper(nr, o.von, o.von + 1);
      for (const [art, grenze] of [["auf", 40], ["unter", 40], ["oben", 1]]) {
        assert.equal(ist[art].length, soll[art].length, `${wo} ${id} ${art}`);
        ist[art].forEach((x, i) => assert.ok(sekunden(x.jd, soll[art][i]) < grenze, `${wo} ${id} ${art}: ${sekunden(x.jd, soll[art][i])} s`));
      }
      ist.oben.forEach((x, i) => assert.ok(Math.abs(x.wahr - soll.hoehe[i]) < 0.002, `${wo} ${id} Höhe`));
    }
    const [erste, ...wechsel] = o.stufen, abschnitte = himmel.abschnitte(o.von, o.von + 1);
    assert.deepEqual(abschnitte.map((a) => a.stufe), [erste, ...wechsel.map((w) => w[1])], wo);
    wechsel.forEach(([t], i) => assert.ok(sekunden(abschnitte[i + 1].von, t) < 40, `${wo} Abschnitt ${i}`));
  }
});
test("Mondphasen wie bei Skyfield", () => {
  const phasen = naechstePhasen(eph.swe, 2461399.5);
  phasen.forEach((p, i) => {
    assert.equal(p.phase, vergleich.phasen[i][1]);
    assert.ok(sekunden(p.jd, vergleich.phasen[i][0]) < 5);
  });
  assert.equal(phasenname(mondphase(eph.swe, phasen[2].jd)), "Erstes Viertel");
  assert.equal(phasenname({ winkel: 359 }), "Neumond");
  assert.equal(phasenname({ winkel: 40 }), "Zunehmende Sichel");
});
test("die schnelle Rechnung der Jahresübersicht trifft die genaue", () => {
  for (const [ort, spiel] of [[HANNOVER, 60], [{ breite: -33.87, laenge: 151.21 }, 60], [{ breite: 0, laenge: -78.5 }, 60], [{ breite: 64.15, laenge: -21.95 }, 180]]) {
    const himmel = erstelleHimmel(eph, ort);
    for (let t = jd(2026, 1, 3); t < jd(2026, 12, 28); t += 23) {
      const von = t - ort.laenge / 360, { grenzen } = himmel.sonnentag(von + 0.5), abschnitte = himmel.abschnitte(von, von + 1);
      grenzen.forEach((g, i) => {
        const hell = abschnitte.filter((a) => a.stufe > i).reduce((s, a) => s + a.bis - a.von, 0);
        assert.ok(sekunden(g ? g[1] - g[0] : 0, hell) < spiel, `Breite ${ort.breite}, Tag ${t}, Stufe ${STUFEN[i + 1].id}: ${sekunden(g ? g[1] - g[0] : 0, hell)} s`);
      });
    }
  }
});
test("Polarnacht und Mitternachtssonne", () => {
  const himmel = erstelleHimmel(eph, { breite: 78.22, laenge: 15.65 });
  const winter = himmel.koerper(0, jd(2026, 12, 21), jd(2026, 12, 22)), sommer = himmel.koerper(0, jd(2026, 6, 21), jd(2026, 6, 22));
  assert.deepEqual([winter.auf.length, winter.unter.length, winter.dauer], [0, 0, 0]);
  assert.deepEqual([sommer.auf.length, sommer.unter.length, sommer.dauer], [0, 0, 1]);
  assert.deepEqual(himmel.abschnitte(jd(2026, 6, 21), jd(2026, 6, 22)).map((a) => a.stufe), [4]);
  assert.ok(himmel.abschnitte(jd(2026, 12, 21), jd(2026, 12, 22)).every((a) => a.stufe < 3));
});
test("Sonnenuntergang der Finsternis vom 12. August 2026 in Hannover: 20:52", () => {
  const [von, bis] = tagesgrenzen("Europe/Berlin", jd(2026, 8, 12), 9.72);
  assert.equal(uhrzeit("Europe/Berlin", erstelleHimmel(eph, HANNOVER).koerper(0, von, bis).unter[0].jd, 9.72, jd(2026, 8, 12)), "20:52");
});

test("Tageslängen bei Zeitumstellung, auch wenn sie um Mitternacht liegt", () => {
  const laenge = (zone, j, m, t) => { const [a, b] = tagesgrenzen(zone, jd(j, m, t), 0); return Math.round((b - a) * 2400) / 100; };
  assert.deepEqual([[3, 28], [3, 29], [10, 25]].map(([m, t]) => laenge("Europe/Berlin", 2026, m, t)), [24, 23, 25]);
  assert.deepEqual([laenge("Australia/Lord_Howe", 2026, 10, 4), laenge("America/Santiago", 2026, 9, 6)], [23.5, 23]);
});
test("Zonenzeit, Ortszeit und Weltzeit", () => {
  const berlin = (t) => versatz("Europe/Berlin", t, 9.72);
  assert.equal(berlin(jd(2026, 12, 25)).tage * 24, 1);
  assert.equal(berlin(jd(2026, 7, 1)).tage * 24, 2);
  assert.deepEqual(berlin(jd(1850, 1, 1)), { tage: 9.72 / 360, name: "mittlere Ortszeit" });
  assert.equal(versatz("Asia/Kathmandu", jd(2026, 1, 1), 85).tage * 24, 5.75);
  assert.equal(versatz("UT", jd(2026, 1, 1), 85).tage, 0);
  assert.deepEqual(["Europe/Berlin", "ort", "UT", "Mars/Olympus", "", null].map(gueltigeZone), [true, true, true, false, false, false]);
  const tag = jd(2026, 1, 1);
  assert.equal(uhrzeit("UT", tag + 0.99999, 0, tag), "24:00");
  assert.equal(uhrzeit("UT", tag + 0.5, 0, tag), "12:00");
  assert.equal(dauer(0.75), "18 h 00 min");
  assert.equal(dauer(1 / 48), "30 min");
});
test("Orte: suchen, erkennen, schreiben", () => {
  assert.equal(sucheOrt(orte, "hannover").titel, "Hannover, Deutschland");
  assert.equal(sucheOrt(orte, "Paris, Frankreich").zone, "Europe/Paris");
  assert.equal(sucheOrt(orte, "münch").name, "München");
  assert.equal(sucheOrt(orte, "Entenhausen"), undefined);
  assert.equal(sucheOrt(orte, "Prag").zone, "Europe/Prague");
  assert.equal(naechsteStadt(orte, HANNOVER).stadt.name, "Hannover");
  assert.deepEqual(liesOrt("-33.9,151.2"), { breite: -33.9, laenge: 151.2 });
  for (const text of ["", "91,0", "1,181", "a,b", null]) assert.equal(liesOrt(text), null);
  assert.equal(schreibeOrt({ breite: 52.37, laenge: -9.7204 }), "52.37,-9.72");
  assert.equal(koordinaten({ breite: -33.9, laenge: 151.2 }), "33,9° S, 151,2° O");
  assert.equal(new Set(orte.map((o) => o.titel)).size, orte.length);
  assert.ok(orte.every((o) => gueltigeZone(o.zone)));
});
test("Zeitzone für freie Koordinaten", () => {
  for (const [breite, laenge, zone] of [[69.65, 18.96, "Europe/Oslo"], [52.37, 9.98, "Europe/Berlin"], [37.7, -25.7, "Atlantic/Azores"], [36.15, -95.99, "America/Chicago"], [-27.1, -109.4, "Pacific/Easter"], [-23.7, 133.9, "Australia/Darwin"]])
    assert.equal(zoneBei({ breite, laenge }), zone);
});
test("Himmelsrichtungen", () => assert.deepEqual([0, 11, 12, 90, 231, 359].map(richtungstext), ["N", "N", "NNO", "O", "SW", "N"]));
test("Angaben zum Ort wandern in der Adresse mit", () => {
  assert.equal(ortsteil("#datum=2026-12-25&ort=52.37,9.72&zeit=Etc/GMT%2B1&hoehe=55"), "&ort=52.37,9.72&zeit=Etc/GMT%2B1&hoehe=55");
  assert.equal(ortsteil('#ort="><script>'), "");
});
