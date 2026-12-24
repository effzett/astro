import test from "node:test";
import assert from "node:assert/strict";
import { ephemeride } from "./hilfe.mjs";
import { KOERPER } from "../web/js/ephemeride.js";
import { bahnpunkte, kartesisch } from "../web/js/bahn.js";
import { platziere, verteile } from "../web/js/beschriftung.js";

test("gezeichnete Bahn trifft den Planeten jetzt und nach einem Viertelumlauf", async () => {
  const eph = await ephemeride(), jd = 2461398.5;
  const umlauf = { merkur: 88, venus: 225, erde: 365, mars: 687, jupiter: 4333, saturn: 10759, uranus: 30687, neptun: 60190 };
  for (const k of KOERPER.filter((k) => k.bahn)) {
    const bahn = bahnpunkte(eph.heliozentrisch(jd, k.nr), eph.bahnstand(jd, k), k.schwerpunkt, 3600);
    for (const [t, grenze] of [[jd, 0.001], [jd + umlauf[k.id] / 4, 0.01]]) {
      const ort = kartesisch(eph.heliozentrisch(t, k.nr));
      const d = Math.min(...bahn.map((p) => Math.hypot(...p.map((x, i) => x - ort[i])))) / Math.hypot(...ort);
      assert.ok(d < grenze, `${k.name}: ${d}`);
    }
  }
});
test("Namen auf einer Zeile überdecken sich nicht und bleiben im Bild", () => {
  const b = Array(8).fill(50);
  for (const mitten of [[5, 6, 7, 8, 9, 10, 11, 12], [600, 599, 598, 1, 2, 300, 301, 302]]) {
    const x = verteile(mitten, b, 600).toSorted((p, q) => p - q);
    assert.ok(x[0] >= 25 && x.at(-1) <= 575);
    for (let i = 1; i < 8; i++) assert.ok(x[i] - x[i - 1] >= 50 - 1e-9);
  }
});
test("eine enge Gruppe wird um ihre Mitte verteilt", () => {
  assert.deepEqual(verteile([300, 300, 300], [50, 50, 50], 600), [250, 300, 350]);
});
test("Namen am Bildrand bleiben im Bild", () => {
  const [name] = platziere([{ x: 290, y: 0, r: 6, breite: 50 }], 15, 300);
  assert.ok(name.x + 50 <= 300);
});
test("Namen neben dicht stehenden Punkten überdecken sich nicht", () => {
  const p = [0, 1, 2, 3].map((i) => ({ x: i * 6, y: 0, r: 5, breite: 50 }));
  const n = platziere(p, 15);
  for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++)
    assert.ok(Math.abs(n[i].x - n[j].x) >= 50 || Math.abs(n[i].y - n[j].y) >= 15);
});
