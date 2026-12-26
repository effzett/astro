import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ephemeride } from "./hilfe.mjs";
import { gemeint } from "../web/js/beschriftung.js";
import { KOERPER } from "../web/js/ephemeride.js";
import { FEST, steckbrief, werte } from "../web/js/steckbrief.js";

const eph = await ephemeride();
// Aus werkzeuge/skyfield_steckbrief.py: Skyfield mit JPL DE421, unabhängig vom Rechenkern
const faelle = JSON.parse(await readFile(new URL("skyfield-steckbrief.json", import.meta.url), "utf8"));
const stand = (jd, k) => ({ k, helio: k.bahn && eph.heliozentrisch(jd, k.nr), geo: k.id !== "erde" && eph.geozentrisch(jd, k.nr) });
const sonne = (jd) => eph.geozentrisch(jd, 0);
const nah = (a, b, d, text) => assert.ok(Math.abs(a - b) <= d, `${text}: ${a} ${b}`);

test("Steckbrief: Abstände, Tempo, Winkel, Phase, Helligkeit und Sternbild wie bei Skyfield", () => {
  const KURZ = { Cap: "Steinbock", Vir: "Jungfrau", Leo: "Löwe", Gem: "Zwillinge", Cnc: "Krebs", Sgr: "Schütze", Aqr: "Wassermann", Sco: "Skorpion", Oph: "Schlangenträger", Lib: "Waage", Cet: "Walfisch", Tau: "Stier", Psc: "Fische", Ari: "Widder" };
  assert.equal(faelle.length, 28);
  for (const [jd, id, erde, sonnenabstand, tempo, winkel, beleuchtet, helligkeit, sternbild] of faelle) {
    const w = werte(eph, jd, stand(jd, KOERPER.find((k) => k.id === id)), sonne(jd)), wo = `${id} ${jd}`;
    nah(w.erdabstand, erde, 1e-4, wo);
    nah(w.sonnenabstand, sonnenabstand, 1e-4, wo);
    nah(w.tempo, tempo, 0.01, wo);
    nah(w.winkel, winkel, 0.02, wo);
    nah(w.beleuchtet, beleuchtet, 0.001, wo);
    nah(w.helligkeit, helligkeit, 0.12, wo);
    assert.equal(w.sternbild, KURZ[sternbild], wo);
  }
});

test("Steckbrief: Umlaufzeiten passen zur Bewegung in den Daten", () => {
  for (const k of KOERPER.filter((x) => x.bahn)) {
    const von = 2159715.5, schritt = 20;
    let summe = 0, vorher = eph.umDieSonne2000(von, k.nr).laenge, t = von;
    while (t < 2597400) {
      t += schritt;
      const { laenge } = eph.umDieSonne2000(t, k.nr);
      summe += (laenge - vorher + 720) % 360;
      vorher = laenge;
    }
    nah((360 * (t - von)) / summe / FEST[k.id].umlauf, 1, 0.003, k.id);
  }
});

test("Steckbrief: Texte für alle zehn Himmelskörper", () => {
  const jd = 2461400.5, text = (id) => Object.fromEntries(steckbrief(eph, jd, stand(jd, KOERPER.find((k) => k.id === id)), sonne(jd)));
  for (const k of KOERPER) for (const [name, wert] of steckbrief(eph, jd, stand(jd, k), sonne(jd))) assert.ok(name && wert && !/NaN|undefined|null/.test(wert), `${k.id} ${name}: ${wert}`);
  assert.deepEqual([text("jupiter")["Abstand zur Erde"], text("jupiter")["Licht zur Erde"], text("jupiter")["Helligkeit"], text("jupiter")["Umlauf um die Sonne"]], ["4,678 AE, 700 Mio. km", "38,9 min", "−2,4 mag", "11,9 Jahre"]);
  assert.equal(text("venus")["Winkel zur Sonne"], "47° westlich (morgens)");
  assert.equal(text("merkur")["Winkel zur Sonne"], "4° westlich (sonnennah)");
  assert.match(text("mond")["Abstand zur Erde"], /^3\d\d\.\d00 km$/);
  assert.equal(text("neptun")["Licht zur Erde"], "4 h 9 min");
  assert.equal(text("erde")["Abstand zur Erde"], undefined);
  assert.equal(text("sonne")["Winkel zur Sonne"], undefined);
});

test("Antippen: Scheibe vor Name vor nächster Scheibe", () => {
  const ziele = [{ id: "a", x: 0, y: 0, r: 5, name: { x: 10, y: 0, b: 40, h: 15 } }, { id: "b", x: 30, y: 2, r: 5, name: { x: 60, y: 30, b: 40, h: 15 } }];
  assert.deepEqual([[0, 3], [30, 2], [20, 0], [48, 5], [62, 28], [-20, 0], [-40, 0]].map(([x, y]) => gemeint(ziele, x, y)), ["a", "b", "a", "a", "b", "a", null]);
  assert.equal(gemeint([], 0, 0), null);
});
test("Ring um den gewählten Himmelskörper berührt keinen Namen", async () => {
  // ansicht.js misst Namen über die Zeichenfläche des Browsers; hier genügen 7,5 Bildpunkte je Buchstabe.
  globalThis.document = { createElement: () => ({ getContext: () => ({ measureText: (t) => ({ width: t.length * 7.5 }) }) }) };
  globalThis.getComputedStyle = () => ({ font: "" });
  const { zeichneDraufsicht } = await import("../web/js/ansicht.js");
  const eph = await ephemeride();
  for (const jd of [2461400.5, 2462464.5]) for (const clientWidth of [362, 640]) { // 26.12.2026 und 24.11.2029
    const staende = KOERPER.filter((k) => k.id !== "mond").map((k) => ({ k, helio: k.bahn && eph.heliozentrisch(jd, k.nr), bahn: k.bahn && eph.bahnstand(jd, k) }));
    for (const { k } of staende) {
      const stellen = zeichneDraufsicht({ clientWidth, setAttribute() {} }, staende, "gestaucht", k.id);
      const mitte = stellen.find((s) => s.id === k.id);
      for (const { id, name } of stellen) {
        const d = Math.hypot(Math.max(name.x - mitte.x, 0, mitte.x - name.x - name.b), Math.max(Math.abs(name.y - mitte.y) - 5.5, 0));
        assert.ok(d > mitte.r + 6.25, `${k.name}: Ring berührt „${id}“ bei ${clientWidth} Bildpunkten`);
      }
    }
  }
});
