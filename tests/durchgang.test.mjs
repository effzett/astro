import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ephemeride } from "./hilfe.mjs";
import { BEDECKBAR, durchgangsgitter, erstelleDurchgang, geozentrisch, mondlicht, sammleDurchgaenge } from "../web/js/durchgang.js";

const eph = await ephemeride(), { swe } = eph;
const jd = (j, m, t, h = 0) => Date.UTC(j, m - 1, t, h) / 864e5 + 2440587.5;
const sekunden = (a, b) => Math.abs(a - b) * 86400;
const ALLE = BEDECKBAR.map((k) => k.id);
// Aus werkzeuge/skyfield_durchgaenge.py: Skyfield mit JPL DE421, unabhängig vom Rechenkern
const vergleich = JSON.parse(await readFile(new URL("skyfield-durchgaenge.json", import.meta.url), "utf8"));
const [HANNOVER, SYDNEY, DALLAS] = ["Hannover", "Sydney", "Dallas"].map((n) => ({ breite: vergleich.orte[n][0], laenge: vergleich.orte[n][1] }));
const ORT = { Hannover: HANNOVER, Sydney: SYDNEY, Dallas: DALLAS };

test("Venusdurchgänge 1275 bis 2368 wie im Katalog der NASA", async () => {
  // Kleinster Abstand in Bogensekunden. Transit Predictions by Fred Espenak, NASA/GSFC
  const nasa = [[1275, 444.9], [1283, 733.6], [1396, 424.3], [1518, 505.3], [1526, 666.7], [1631, 939.3], [1639, 523.6], [1761, 570.4], [1769, 609.3], [1874, 829.9], [1882, 637.3],
    [2004, 626.9], [2012, 554.4], [2117, 723.6], [2125, 736.4], [2247, 691.3], [2255, 491.9], [2360, 625.7], [2368, 836.4]];
  const liste = await sammleDurchgaenge(eph, "venus", ["venus"], jd(1210, 1, 1), jd(2395, 1, 1));
  assert.deepEqual(liste.map((f) => new Date((f.jd - 2440587.5) * 864e5).getUTCFullYear()), nasa.map(([j]) => j));
  liste.forEach((f, i) => assert.ok(Math.abs(f.abstand * 3600 - nasa[i][1]) < 0.3, `${nasa[i][0]}: ${f.abstand * 3600}`));
  // 2012: 22:09:38, 22:27:34, 4:31:39, 4:49:35 UT
  geozentrisch(swe, liste[12]).kontakte.forEach((k, i) => assert.ok(sekunden(k, jd(2012, 6, 5) + [79778, 80854, 102699, 103775][i] / 86400) < 10));
});
test("Merkurdurchgänge 1601 bis 2300: 31 im Mai, 63 im November, wie bei der NASA", async () => {
  const monate = (await sammleDurchgaenge(eph, "merkur", ["merkur"], jd(1601, 1, 1), jd(2301, 1, 1))).map((f) => new Date((f.jd - 2440587.5) * 864e5).getUTCMonth());
  assert.deepEqual([monate.filter((m) => m < 7).length, monate.filter((m) => m > 7).length], [31, 63]);
});
test("Kontaktzeiten der Durchgänge an drei Orten wie bei Skyfield", async () => {
  for (const s of vergleich.durchgaenge) {
    const mitte = jd(...s.tag), [f] = await sammleDurchgaenge(eph, s.planet, [s.planet], mitte - 1, mitte + 2);
    const o = erstelleDurchgang(eph, ORT[s.ort]).ablauf(f), wo = `${s.planet} ${s.tag} ${s.ort}`;
    assert.equal(!!o, !!s.kontakte, wo);
    if (!o) continue;
    s.kontakte.forEach((k, i) => {
      assert.equal(!!k, !!o.kontakte[i], `${wo}, Kontakt ${i}`);
      // Bis heute unter 0,2 s; für die Zukunft schätzen beide Programme die Erddrehung verschieden.
      if (k) assert.ok(sekunden(k, o.kontakte[i]) < (s.tag[0] < 2025 ? 0.5 : 5), `${wo}, Kontakt ${i}: ${sekunden(k, o.kontakte[i])} s`);
    });
  }
});
test("Bedeckungen 2020 bis 2044 an drei Orten: dieselben wie bei Skyfield, mit denselben Zeiten", async () => {
  const liste = await sammleDurchgaenge(eph, "bedeckung", ALLE, jd(2020, 1, 1), jd(2045, 1, 1));
  for (const [name, ort] of Object.entries(ORT)) {
    const soll = vergleich.bedeckungen.filter((b) => b[1] === name).sort((a, b) => a[4] - b[4]), oertlich = erstelleDurchgang(eph, ort);
    const ist = liste.map((f) => ({ f, o: oertlich.ablauf(f) })).filter(({ o }) => o).sort((a, b) => a.o.kontakte[2] - b.o.kontakte[2]);
    assert.deepEqual(ist.map(({ f }) => f.planet), soll.map(([p]) => p), name);
    ist.forEach(({ o }, i) => o.kontakte.forEach((k, j) => {
      const s = soll[i][j + 2];
      assert.equal(!!k, !!s);
      if (k) assert.ok(sekunden(k, s) < 10, `${name} ${soll[i][0]} ${s}: ${sekunden(k, s)} s`);
    }));
  }
});
test("Karte und Rechnung am Ort sind sich einig", async () => {
  const [f] = (await sammleDurchgaenge(eph, "bedeckung", ["jupiter"], jd(2034, 11, 1), jd(2034, 12, 1))), { feld, grad, spalten } = durchgangsgitter(swe, f);
  assert.equal(f.typ, "voll");
  let gleich = 0, alle = 0;
  for (let breite = -79; breite < 90; breite += 14) for (let laenge = -179; laenge < 180; laenge += 20) {
    const wert = feld[((90 - breite - 1) / grad) * spalten + (laenge + 179) / grad], o = erstelleDurchgang(eph, { breite, laenge }).ablauf(f);
    alle++;
    if (!!wert === !!o?.best) gleich++;
  }
  assert.ok(gleich >= alle - 3, `${gleich} von ${alle}`); // am Rand des Gebiets dauert die Bedeckung kürzer als ein Rechenschritt
});
test("Lage im Bild: Eintritt im Osten, Venus 2012 nördlich der Sonnenmitte; Mondlicht zur Sonne hin", async () => {
  const [f] = await sammleDurchgaenge(eph, "venus", ["venus"], jd(2012, 6, 1), jd(2012, 6, 10)), d = erstelleDurchgang(eph, SYDNEY), { kontakte } = d.ablauf(f);
  const [a, , m, , b] = kontakte.map((k) => d.ansicht(f, k));
  assert.ok(a.x < -0.5 && b.x > 0.5 && m.y > 0.5);
  assert.ok(Math.abs(Math.hypot(a.x, a.y) - 1 - a.r) < 1e-4);
  // NASA: Positionswinkel 41° beim ersten, 290° beim letzten Kontakt, vom Erdmittelpunkt aus
  assert.ok(Math.abs(a.winkel - 41) < 2 && Math.abs(b.winkel - 290) < 2);
  const [j] = await sammleDurchgaenge(eph, "bedeckung", ["jupiter"], jd(2034, 11, 1), jd(2034, 12, 1)), licht = mondlicht(swe, j);
  assert.ok(licht.anteil > 0.5 && licht.winkel > 180); // zunehmender Mond: heller Rand im Westen
});
