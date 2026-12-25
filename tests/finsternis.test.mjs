import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ephemeride } from "./hilfe.mjs";
import { bedeckungsgitter, erstelleOertlich, flaeche, groesste, mondbahn, mondgitter, naechsterMond, naechsteSonne, sammle, zentrallinie } from "../web/js/finsternis.js";

const eph = await ephemeride(), { swe } = eph;
const jd = (j, m, t) => Date.UTC(j, m - 1, t) / 864e5 + 2440587.5;
const HANNOVER = { breite: 52.37, laenge: 9.72 };
const sekunden = (a, b) => Math.abs(a - b) * 86400;
// Aus werkzeuge/skyfield_finsternisse.py: Skyfield mit JPL DE421, unabhängig vom Rechenkern
const vergleich = JSON.parse(await readFile(new URL("skyfield-finsternisse.json", import.meta.url), "utf8"));

test("Kontaktzeiten von Sonnenfinsternissen an sechs Orten wie bei Skyfield", () => {
  assert.equal(vergleich.sonne.length, 54);
  for (const s of vergleich.sonne) {
    const o = erstelleOertlich(eph, s).sonne(naechsteSonne(swe, jd(...s.tag) - 1)), wo = `${s.ort} ${s.tag}`;
    assert.equal(!!o, !!s.kontakte, wo);
    if (!o) continue;
    s.kontakte.forEach((k, i) => {
      assert.equal(!!k, !!o.kontakte[i], `${wo}, Kontakt ${i}`);
      if (k) assert.ok(sekunden(k, o.kontakte[i]) < 5, `${wo}, Kontakt ${i}: ${sekunden(k, o.kontakte[i])} s`);
    });
    assert.ok(Math.abs(o.mitte.groesse - s.groesse) < 2e-4, wo);
  }
});
test("alle Mondfinsternisse 2000 bis 2039 wie bei Skyfield", async () => {
  const liste = await sammle(eph, "mond", jd(2000, 1, 1), jd(2040, 1, 1));
  assert.equal(liste.length, vergleich.mond.length);
  vergleich.mond.forEach(([zeit, art, groesse], i) => {
    assert.ok(sekunden(liste[i].jd, zeit) < 5);
    if (groesse < 0.99 || groesse > 1.01) assert.equal(liste[i].typ, ["halbschatten", "partiell", "total"][art]); // 2015 genau an der Grenze
  });
});
test("die Bedeckung stimmt mit der Bibliothek überein, und keine sichtbare Finsternis fehlt", async () => {
  const oertlich = erstelleOertlich(eph, HANNOVER), geo = [HANNOVER.laenge, HANNOVER.breite, 0];
  const liste = (await sammle(eph, "sonne", jd(1900, 1, 1), jd(2100, 1, 1))).map(oertlich.sonne).filter((o) => o?.best);
  let anzahl = 0;
  for (let t = jd(1900, 1, 1); ;) {
    const { tret, attr } = swe.sol_eclipse_when_loc(t, swe.SEFLG_SWIEPH, geo, false);
    if (tret[0] > jd(2100, 1, 1)) break;
    const o = liste.find((x) => Math.abs(x.mitte.jd - tret[0]) < 0.2);
    assert.ok(o, `fehlt ${tret[0]}`);
    if (sekunden(o.mitte.jd, tret[0]) < 30) assert.ok(Math.abs(o.mitte.bedeckung - attr[2]) < 1e-5);
    anzahl++;
    t = tret[0] + 10;
  }
  assert.ok(anzahl > 70 && liste.length - anzahl <= 2); // allenfalls Fälle, die erst die Lichtbrechung sichtbar macht
});
test("12. August 2026 in Hannover: 86,2 %, bei Sonnenuntergang noch verfinstert", () => {
  const o = erstelleOertlich(eph, HANNOVER).sonne(naechsteSonne(swe, jd(2026, 8, 1)));
  assert.equal(o.typ, "partiell");
  assert.ok(Math.abs(o.best.bedeckung - 0.862) < 5e-4);
  assert.ok(o.sichtbar[0][1] < o.kontakte[4]);
});
test("7. Oktober 2135 in Hannover: 2 min 49 s total; 2. August 2027: 6 min 23 s", () => {
  const { kontakte: k, vollSichtbar } = erstelleOertlich(eph, HANNOVER).sonne(naechsteSonne(swe, jd(2135, 10, 1)));
  assert.ok(vollSichtbar && Math.abs((k[3] - k[1]) * 86400 - 169) < 1);
  const f = naechsteSonne(swe, jd(2027, 8, 1)), g = groesste(eph, f);
  assert.ok(Math.abs(g.dauer * 86400 - 383) < 1);
  const linie = zentrallinie(swe, f);
  assert.ok(linie.length > 75 && linie.some((p) => Math.abs(p.laenge - g.laenge) < 3 && Math.abs(p.breite - g.breite) < 2));
});
test("streifende Finsternis ohne Zeitangaben der Bibliothek", () => {
  const f = naechsteSonne(swe, 2427807.7 - 2);
  assert.equal(swe.sol_eclipse_when_glob(2427805.7, swe.SEFLG_SWIEPH, 0, false).tret[2], 0);
  assert.ok(f.jd - f.anfang < 0.2 && f.ende - f.jd < 0.2);
  erstelleOertlich(eph, HANNOVER).sonne(f);
});
test("das Kartengitter zeigt dieselbe Bedeckung wie die genaue Rechnung", () => {
  const f = naechsteSonne(swe, jd(2027, 8, 1)), { feld, grad, spalten } = bedeckungsgitter(swe, f);
  for (const [breite, laenge] of [[31, 31], [51, 9], [25, 33], [1, 41], [37, -5], [-9, 21], [61, 31], [-61, 31]]) {
    const o = erstelleOertlich(eph, { breite, laenge }).sonne(f), wert = feld[((90 - breite - 1) / grad) * spalten + (laenge + 179) / grad];
    assert.ok(Math.abs(wert - (o?.best?.bedeckung ?? 0)) < 0.005, `${breite}, ${laenge}`);
  }
});
test("Mondfinsternis vom 31. Dezember 2028: am Ort, im Schatten, auf der Karte", () => {
  const f = naechsterMond(swe, jd(2028, 12, 20)), o = erstelleOertlich(eph, HANNOVER).mond(f);
  assert.equal(f.typ, "total");
  assert.deepEqual([o.typ, o.ganz], ["total", false]);
  const b = mondbahn(swe, f);
  // Zweiter Kontakt: Der Mond ist gerade ganz im Kernschatten.
  const { x, y, rm } = b.lage(f.kontakte.total[0]);
  assert.ok(Math.abs(Math.hypot(x, y) + rm - b.kern) < 0.005);
  const { feld, spalten } = mondgitter(swe, f), wert = (breite, laenge) => feld[((89 - breite) / 2) * spalten + (laenge + 179) / 2];
  assert.deepEqual([wert(35, 105), wert(-15, -47)], [2, 0]);
});
test("bedeckte Fläche", () => {
  assert.equal(flaeche(1, 1, 2), 0);
  assert.equal(flaeche(1, 1.05, 0), 1);
  assert.ok(Math.abs(flaeche(1, 0.9, 0) - 0.81) < 1e-12);
  assert.ok(Math.abs(flaeche(1, 1, 1) - (2 / 3 - Math.sqrt(3) / (2 * Math.PI))) < 1e-12);
});
