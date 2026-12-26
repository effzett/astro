import { HEINDEL, klassischerAspekt, klassischerStand, LEO } from "../web/js/horoskopklassisch.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ephemeride } from "./hilfe.mjs";
import { aspekte, elementzahl, gradImZeichen, HAEUSER, hausVon, horoskop, ZEICHEN } from "../web/js/horoskop.js";
import { weltzeit } from "../web/js/ortszeit.js";

const { swe } = await ephemeride();
// Aus werkzeuge/skyfield_horoskop.py: Skyfield mit JPL DE421, unabhängig vom Rechenkern
const faelle = JSON.parse(await readFile(new URL("skyfield-horoskop.json", import.meta.url), "utf8"));
const abstand = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const GRAD = Math.PI / 180;

test("Aszendent, Himmelsmitte, Längen und Sternbilder wie bei Skyfield", () => {
  const KURZ = { Psc: "Fische", Leo: "Löwe", Lib: "Waage", Gem: "Zwillinge", Vir: "Jungfrau", Sgr: "Schütze", Oph: "Schlangenträger", Cap: "Steinbock", Tau: "Stier", Cnc: "Krebs", Com: "Haar der Berenike", Aqr: "Wassermann", Ari: "Widder", Sco: "Skorpion", Cet: "Walfisch", Ori: "Orion", Sex: "Sextant" };
  for (const f of faelle) {
    const h = horoskop(swe, f.jd, f, "P");
    assert.ok(abstand(h.ac, f.ac) < 0.003 && abstand(h.mc, f.mc) < 0.003, `${f.jd}: ${h.ac} ${f.ac}, ${h.mc} ${f.mc}`);
    for (const p of h.planeten) if (f.planeten[p.id]) {
      assert.ok(abstand(p.laenge, f.planeten[p.id][0]) < 0.002, `${p.id} ${p.laenge} ${f.planeten[p.id][0]}`);
      assert.equal(p.sternbild, KURZ[f.planeten[p.id][1]] ?? f.planeten[p.id][1], `${f.jd} ${p.id}`);
    }
  }
});
test("Häuser nach Placidus teilen die Tagbögen in gleiche Teile", () => {
  const { jd, breite, laenge } = faelle[0], { spitzen, mc } = horoskop(swe, jd, faelle[0], "P"), eps = 23.4458 * GRAD, phi = breite * GRAD;
  const ramc = ((swe.sidtime(jd) * 15 + laenge) % 360 + 360) % 360;
  // Spitze 11 hat ein Drittel, Spitze 12 zwei Drittel des Wegs vom Meridian zum Aufgang vor sich.
  for (const [haus, teil] of [[11, 1 / 3], [12, 2 / 3]]) {
    const l = spitzen[haus - 1] * GRAD, dekl = Math.asin(Math.sin(l) * Math.sin(eps)), ra = Math.atan2(Math.sin(l) * Math.cos(eps), Math.cos(l)) / GRAD;
    const bogen = 90 + Math.asin(Math.tan(dekl) * Math.tan(phi)) / GRAD;
    assert.ok(abstand(ra - ramc, bogen * teil) < 0.01, `Haus ${haus}`);
  }
  assert.ok(abstand(spitzen[9], mc) < 1e-6);
});
test("jeder Planet steht in genau einem Haus, in jedem Häusersystem", () => {
  for (const haus of Object.keys(HAEUSER)) {
    const h = horoskop(swe, faelle[4].jd, faelle[4], haus);
    assert.ok(h.planeten.every((p) => p.haus >= 1 && p.haus <= 12), haus);
    h.spitzen.forEach((s, i) => assert.equal(hausVon(s + 1e-6, h.spitzen), i + 1));
  }
});
test("jenseits des Polarkreises gelten ganze Zeichen, ohne Uhrzeit gibt es keine Häuser", () => {
  const h = horoskop(swe, faelle[0].jd, { breite: 75, laenge: 10 }, "P");
  assert.deepEqual([h.ersatz, h.haus, h.spitzen[0] % 30], [true, "W", 0]);
  const ohne = horoskop(swe, faelle[0].jd, faelle[0], null);
  assert.deepEqual([ohne.ac, ohne.spitzen, ohne.planeten[0].haus], [null, null, null]);
});
test("Aspekte, Grad im Zeichen, Elemente", () => {
  const p = (id, laenge) => ({ id, laenge, zeichen: Math.floor(laenge / 30) });
  const liste = aspekte([p("sonne", 5), p("mond", 188.5), p("mars", 97), p("venus", 354), p("knoten", 5)]);
  assert.deepEqual(liste.map(({ a, b, art }) => `${a.id} ${art.id} ${b.id}`), ["mond quadrat mars", "sonne quadrat mars", "sonne opposition mond"]);
  assert.deepEqual([gradImZeichen(59.99999), gradImZeichen(0), gradImZeichen(274.7758)], ["29° 59′", "0° 00′", "4° 46′"]);
  assert.deepEqual(elementzahl([p("sonne", 5), p("mond", 35), p("mars", 125), p("knoten", 5)]), [2, 1, 0, 0]);
});
test("Einstein: 14. März 1879, 11:30 Uhr Ortszeit in Ulm", () => {
  const laenge = 9.99, jd = weltzeit("Europe/Berlin", swe.julday(1879, 3, 14, 11.5, swe.SE_GREG_CAL), laenge), h = horoskop(swe, jd, { breite: 48.4, laenge }, "P");
  assert.ok(Math.abs(jd - swe.julday(1879, 3, 14, 11.5 - laenge / 15, swe.SE_GREG_CAL)) < 1e-6); // vor 1893 gilt die Zeit des Ortes
  assert.deepEqual([ZEICHEN[h.planeten[0].zeichen], ZEICHEN[h.planeten[1].zeichen], ZEICHEN[Math.floor(h.ac / 30)], h.planeten[0].sternbild], ["Fische", "Schütze", "Krebs", "Fische"]);
});
test("klassische Deutungen: vollständig aufgebaut, keine Aussagen über Krankheit und Tod", () => {
  const paare = Object.keys(HEINDEL.aspekte);
  assert.equal(paare.length, 36);
  assert.deepEqual(Object.keys(LEO.aspekte).toSorted(), paare.toSorted());
  for (const buch of [LEO, HEINDEL]) {
    const texte = [buch.zeichen, buch.haus].flatMap((t) => Object.values(t)).flatMap((z) => { assert.equal(z.length, 12); return z; }).concat(Object.values(buch.aspekte).flatMap((a) => { assert.equal(a.length, 3); return a; }));
    for (const t of texte) assert.ok(t === "" || (/[.!?]$/.test(t) && t.length > 15 && !/krank(?!en|enh)|tödlich|stirbt|sterben|selbstmord|gefängnis|irrsinn|epilep/i.test(t)), t);
  }
  assert.ok(HEINDEL.zeichen.sonne.every(Boolean) && HEINDEL.zeichen.neptun.every(Boolean));
  const p = { id: "saturn", zeichen: 0, haus: 10 };
  assert.match(klassischerStand(HEINDEL, p).haus, /Selfmademan/);
  assert.deepEqual(klassischerStand(LEO, p), { zeichen: "", haus: "" });
  assert.equal(klassischerStand(HEINDEL, { ...p, haus: null }).haus, "");
  const quadrat = { a: { id: "sonne" }, b: { id: "saturn" }, art: { id: "quadrat" } };
  assert.match(klassischerAspekt(HEINDEL, quadrat), /Schlecht|schlecht/);
  assert.equal(klassischerAspekt(LEO, { ...quadrat, b: { id: "pluto" } }), "");
});
