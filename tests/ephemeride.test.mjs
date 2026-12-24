import test from "node:test";
import assert from "node:assert/strict";
import initSwe3 from "swe3wasm";
import { ephemeride, winkelabstand } from "./hilfe.mjs";
import { erstelleEphemeride, JD_MAX, JD_MIN, KOERPER } from "../web/js/ephemeride.js";

const eph = await ephemeride();
// Referenzwerte aus PROJEKT.md: Sonne, Mond, Merkur, Venus, Mars, Jupiter, Saturn
const REFERENZ = [
  [-1931076.5, 206.19892, 272.77989, 180.33906, 237.70845, 307.47451, 31.95786, 125.58890],
  [625732.5, 315.79608, 299.77160, 303.03526, 301.81011, 0.99259, 180.12328, 93.83462],
  [1008146.5, 321.01698, 229.59823, 293.44746, 293.67979, 293.67982, 289.82632, 294.18857],
  [1719014.5, 63.98810, 61.32918, 89.10349, 96.17874, 166.00259, 350.86397, 350.90037],
  [2461398.5, 272.16960, 91.28174, 267.22441, 225.75595, 158.61802, 146.82840, 8.08588],
  [5008242.5, 282.65319, 198.51539, 265.07506, 315.49276, 306.58292, 188.22351, 12.99430],
];
for (const [jd, ...laengen] of REFERENZ)
  test(`Referenzwerte JD ${jd}`, async () => {
    await eph.bereitstellen(jd);
    laengen.forEach((soll, nr) => {
      const ist = eph.geozentrisch(jd, nr).laenge;
      assert.ok(Math.abs(ist - soll) < 1e-5, `Körper ${nr}: ${ist} statt ${soll}`);
    });
  });

test("Jupiter und Saturn, 7 v. Chr.: 59,1 Bogenminuten am 29. Mai", async () => {
  await eph.bereitstellen(1719014.5);
  let min = 9;
  for (let t = 1719013.5; t < 1719016.5; t += 0.05) min = Math.min(min, winkelabstand(eph.geozentrisch(t, 5), eph.geozentrisch(t, 6)));
  assert.ok(Math.abs(min * 60 - 59.1) < 0.06, `${min * 60}`);
});
test("alle Körper rechnen an beiden Enden der Daten", async () => {
  for (const jd of [JD_MIN, JD_MAX]) {
    await eph.bereitstellen(jd);
    for (const k of KOERPER) {
      if (k.id !== "erde") eph.geozentrisch(jd, k.nr);
      if (k.bahn) eph.heliozentrisch(jd, k.nr);
    }
  }
});
test("außerhalb der Daten kommt eine verständliche Meldung", async () => {
  await assert.rejects(eph.bereitstellen(JD_MIN - 1), /Die Daten reichen/);
  await assert.rejects(eph.bereitstellen(NaN), /Die Daten reichen/);
});
test("fehlende Datei wird beim Namen genannt, und ohne Datei rechnet nichts falsch weiter", async () => {
  const leer = await erstelleEphemeride(initSwe3, "/gibt/es/nicht/");
  await assert.rejects(leer.bereitstellen(1008146.5), /seplm24\.se3/);
  assert.throws(() => leer.geozentrisch(1008146.5, 5), /not found/);
  await leer.bereitstellen(2461398.5);
});
