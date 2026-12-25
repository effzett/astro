import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ephemeride } from "./hilfe.mjs";
import { datumAusJd, jdAusDatum } from "../web/js/kalender.js";
import { filtere, gradtext, LISTEN, liesWahl, nachbarn, schreibeWahl } from "../web/js/listen.js";
import { alsZeile, fuenfPlaneten, jupiterSaturn, spanne } from "../web/js/suche.js";

const lies = async (name) => JSON.parse(await readFile(new URL(`../web/listen/${name}.json`, import.meta.url), "utf8"));
const js = await lies("jupiter-saturn"), fuenf = await lies("fuenf-planeten");
const ohneEnden = { von: null, bis: null };
const tag = ([jahr, monat, tag]) => [jahr, monat, tag];

test("beide Listen sind nach Datum sortiert, jeder Tag kommt einmal vor", () => {
  for (const liste of [js, fuenf]) for (let i = 1; i < liste.length; i++) {
    const [a, b] = [liste[i - 1], liste[i]].map(([j, m, t]) => j * 10000 + m * 100 + t);
    assert.ok(a < b, `${liste[i]}`);
  }
});
test("Referenzwerte aus PROJEKT.md stehen in den Listen", () => {
  assert.deepEqual(filtere(js, { unter: 3, von: -6, bis: -6 }).map((z) => [...tag(z), (z[4] * 60).toFixed(1)]),
    [[-6, 5, 29, "59.1"], [-6, 9, 30, "58.5"], [-6, 12, 5, "63.2"]]);
  assert.deepEqual(filtere(js, { unter: 0.5, von: 2080, bis: 2080 }).map((z) => [...tag(z), (z[4] * 60).toFixed(1)]), [[2080, 3, 15, "6.0"]]);
  assert.deepEqual(filtere(fuenf, { unter: 5, von: -2399, bis: -1799 }).map(tag), [[-1952, 2, 27]]);
  assert.equal(filtere(js, { unter: 1, ...ohneEnden }).length, 1221);
});
test("frisch gerechnet kommt für 1200 bis 2400 dasselbe heraus", async () => {
  const eph = await ephemeride();
  // Einen Tag später bräuchte die Rechnung schon sepl_24.se3, die in den Actions fehlt.
  const von = jdAusDatum(eph.swe, 1201, 1, 1), bis = jdAusDatum(eph.swe, 2399, 12, 30);
  await eph.bereitstellen(von, bis);
  const stunden = ([j, m, t, h]) => jdAusDatum(eph.swe, j, m, t) * 24 + h;
  for (const [suche, liste] of [[jupiterSaturn, js], [fuenfPlaneten, fuenf]]) {
    const neu = suche(eph, von, bis).map((t) => alsZeile((jd) => datumAusJd(eph.swe, jd), t));
    const alt = filtere(liste, { unter: 90, von: 1201, bis: 2399 });
    assert.ok(neu.length > 20);
    assert.equal(neu.length, alt.length);
    neu.forEach((z, i) => {
      assert.ok(Math.abs(stunden(z) - stunden(alt[i])) <= 1, `${z} statt ${alt[i]}`);
      assert.ok(Math.abs(z[4] - alt[i][4]) < 1e-3, `${z} statt ${alt[i]}`);
    });
  }
});
test("angezeigt wird die angebrochene Stunde, 23.59 Uhr bleibt am selben Tag", async () => {
  const { swe } = await ephemeride();
  const zeile = (jd) => alsZeile((t) => datumAusJd(swe, t), { jd, wert: 1 });
  assert.deepEqual(zeile(2461399.499), [2026, 12, 24, 23, 1]);
  assert.deepEqual(zeile(2461398.5 + 13.6 / 24), [2026, 12, 24, 13, 1]);
});
test("Spanne über den Frühlingspunkt hinweg", () => {
  assert.equal(spanne([350, 10, 355]), 20);
  assert.equal(spanne([100, 104, 102]), 4);
});
test("Auswahl in der Adresse, hin und zurück", () => {
  const wahl = { liste: "fuenf-planeten", unter: 10, von: -6999, bis: 2400, sort: "datum", zeige: 100 };
  assert.equal(schreibeWahl(wahl), "liste=fuenf-planeten&unter=10&von=-6999&bis=2400&sort=datum&zeige=100");
  assert.deepEqual(liesWahl("#datum=2080-3-15&ohne=mond&" + schreibeWahl(wahl)), wahl);
  assert.equal(schreibeWahl(liesWahl("#liste=jupiter-saturn")), "liste=jupiter-saturn");
});
test("Unsinn in der Adresse fällt auf die Vorgabe zurück", () => {
  for (const hash of ["", "#liste=pluto", "#liste=toString", "#datum=2080-3-15"]) assert.equal(liesWahl(hash), null);
  assert.deepEqual(liesWahl("#liste=jupiter-saturn&unter=7&von=x&sort=y&zeige=-3"),
    { liste: "jupiter-saturn", unter: LISTEN["jupiter-saturn"].vorgabe, von: null, bis: null, sort: "enge", zeige: 50 });
});
test("Blättern an, zwischen und außerhalb der Treffer", () => {
  const z = [[-7, 5, 1, 0, 1], [-7, 12, 31, 0, 1], [3, 1, 1, 0, 1]];
  assert.deepEqual(nachbarn(z, { jahr: -7, monat: 12, tag: 31 }), { vorige: z[0], genau: z[1], naechste: z[2], platz: 2 });
  assert.deepEqual(nachbarn(z, { jahr: -7, monat: 6, tag: 1 }), { vorige: z[0], genau: undefined, naechste: z[1], platz: 2 });
  assert.equal(nachbarn(z, { jahr: -8, monat: 1, tag: 1 }).vorige, undefined);
  assert.equal(nachbarn(z, { jahr: 4, monat: 1, tag: 1 }).naechste, undefined);
  assert.equal(nachbarn([], { jahr: 4, monat: 1, tag: 1 }).vorige, undefined);
});
test("Winkel als Text", () => {
  assert.equal(gradtext(0.10027), "6,0′");
  assert.equal(gradtext(0.0002), "unter 0,1′");
  assert.equal(gradtext(4.31373), "4,31°");
  assert.equal(gradtext(1.05415), "1,05°");
});
