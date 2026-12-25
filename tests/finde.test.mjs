import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ephemeride } from "./hilfe.mjs";
import { KOERPER } from "../web/js/ephemeride.js";
import { datumAusJd, jdAusDatum, tagesbeginn } from "../web/js/kalender.js";
import { ARTEN, bedingungstext, erstelleMessung, liesSuche, pruefe, schreibeSuche, TEMPO, unbeteiligt } from "../web/js/bedingungen.js";
import { dauertext, finde, KLEINST, nachbartreffer, trefferAmTag, zeitraum } from "../web/js/finde.js";

const eph = await ephemeride();
const jd = (j, m, t) => jdAusDatum(eph.swe, j, m, t);
const datum = (t) => { const { jahr, monat, tag } = datumAusJd(eph.swe, tagesbeginn(t.best)); return [jahr, monat, tag]; };
const b = (art, koerper, von, bis) => ({ art, koerper: koerper.split(","), von, bis });
async function alle(bedingungen, von, bis) {
  const liste = [];
  assert.equal(await finde(eph, bedingungen, von, bis, { treffer: (t) => { liste.push(t); } }), true);
  return liste;
}

test("Höchstgeschwindigkeiten werden nirgends überschritten", async () => {
  for (const [start, tage] of [[jd(-9999, 1, 2), 3000], [jd(-2999, 3, 1), 3000], [jd(1201, 1, 1), 437000], [jd(9000, 1, 1), 3000]]) {
    await eph.bereitstellen(start, start + tage + 1);
    for (const { id, nr } of KOERPER) {
      for (let t = start; t < start + tage; t += tage / 1500) {
        const G = Math.PI / 180, { swe } = eph;
        const tempo = (flags) => {
          const { xx, retflag } = swe.calc(t, nr, swe.SEFLG_SWIEPH | swe.SEFLG_SPEED | flags);
          assert.ok(retflag >= 0);
          const winkel = Math.hypot(xx[3] * Math.cos(xx[1] * G), xx[4]);
          return { grad: Math.max(Math.abs(xx[3]), winkel), ae: Math.hypot(xx[5], xx[2] * winkel * G) };
        };
        if (id in TEMPO.himmel) assert.ok(tempo(0).grad < TEMPO.himmel[id], `${id} am Himmel`);
        if (id in TEMPO.sonne) {
          const v = tempo(swe.SEFLG_HELCTR | swe.SEFLG_TRUEPOS);
          assert.ok(v.grad < TEMPO.sonne[id] && v.ae < TEMPO.raum[id], `${id} um die Sonne`);
        }
      }
    }
  }
});

test("Vollsuche in kleinen Schritten findet dieselben Zeiträume", async () => {
  const faelle = [
    [[b("himmel", "merkur,venus", 0, 2)], [2000, 2006]],
    [[b("himmel", "mond,mars", 0, 3), b("sonnenabstand", "mars", 30, 180)], [2020, 2021]],
    [[b("himmel", "sonne,mars", 170, 180)], [2000, 2008]],
    [[b("himmel", "jupiter,saturn", 89, 91)], [2004, 2010]],
    [[b("laenge", "sonne", 355, 5)], [2000, 2005]],
    [[b("gruppe", "merkur,venus,mars", 0, 12)], [2000, 2008]],
    [[b("sonne", "erde,mars", 179, 180)], [2000, 2008]],
    [[b("raum", "erde,mond", 0, 0.0024)], [2020, 2021]],
    [[b("raum", "venus,mars", 0, 1.2), b("laenge", "jupiter", 0, 180)], [2000, 2004]],
  ];
  for (const [bedingungen, [j1, j2]] of faelle) {
    const [von, bis] = zeitraum(eph.swe, j1, j2), schritt = 0.05;
    const m = erstelleMessung(eph, bedingungen), stur = [];
    for (let t = von, an = false; t <= bis; t += schritt) {
      const ja = m.schau(t).erfuellt;
      if (ja && !an) stur.push({ anfang: t });
      if (ja) stur.at(-1).ende = t;
      an = ja;
    }
    const klug = (await alle(bedingungen, von, bis)).filter((t) => t.ende - t.anfang > 1.1 * schritt);
    const text = bedingungen.map(bedingungstext).join("; ");
    const sicher = stur.filter((t) => t.ende > t.anfang);
    assert.ok(sicher.length > 1, text);
    for (const s of sicher) assert.ok(klug.some((k) => Math.abs(k.anfang - s.anfang) < schritt + KLEINST && Math.abs(k.ende - s.ende) < schritt + KLEINST), `${text}: fehlt ${s.anfang}`);
    for (const k of klug) assert.ok(stur.some((s) => s.anfang <= k.ende && s.ende >= k.anfang), `${text}: zu viel ${k.anfang}`);
  }
});

test("die Suche findet die Einträge der fertigen Listen, 1201 bis 2399", async () => {
  const [von, bis] = [jd(1201, 1, 1), jd(2399, 12, 30)];
  const lies = async (name, grenze) => JSON.parse(await readFile(new URL(`../web/listen/${name}.json`, import.meta.url), "utf8")).filter((z) => z[0] > 1200 && z[0] < 2400 && z[4] < grenze);
  const js = await alle([b("himmel", "jupiter,saturn", 0, 1)], von, bis);
  for (const [j, m, t, h] of await lies("jupiter-saturn", 1)) assert.ok(js.some((x) => x.anfang < jd(j, m, t) + h / 24 + 0.05 && x.ende > jd(j, m, t) + h / 24 - 0.05), `${j}-${m}-${t}`);
  const fuenf = await alle([b("gruppe", "merkur,venus,mars,jupiter,saturn", 0, 15)], von, bis);
  for (const z of await lies("fuenf-planeten", 15)) assert.ok(fuenf.some((x) => datum(x).join() === z.slice(0, 3).join() && Math.abs(x.werte[0] - z[4]) < 1e-3), `${z}`);
});

test("bekannte Ereignisse", async () => {
  const mars = await alle([b("raum", "erde,mars", 0, 0.3729)], ...zeitraum(eph.swe, 1900, 2299));
  assert.deepEqual(mars.map(datum), [[1924, 8, 22], [2003, 8, 27], [2208, 8, 24], [2287, 8, 28]]);
  const venus = await alle([b("himmel", "venus,jupiter", 0, 0.01)], ...zeitraum(eph.swe, 2060, 2070));
  assert.deepEqual(venus.map(datum), [[2065, 11, 22]]);
  assert.ok(Math.abs(venus[0].werte[0] * 60 - 0.24) < 0.01);
});

test("mitten im Bereich zählt die Mitte, am Höchstwert der größte Wert", async () => {
  const [mitte] = await alle([b("laenge", "sonne", 350, 10)], ...zeitraum(eph.swe, 2026, 2026));
  assert.deepEqual(datum(mitte), [2026, 3, 20]);
  const voll = await alle([b("himmel", "sonne,mond", 170, 180)], ...zeitraum(eph.swe, 2026, 2026));
  assert.equal(voll.length, 13);
  for (const t of voll) assert.ok(t.werte[0] > 174.5);
});

test("Blättern vorwärts und rückwärts trifft dieselben Tage wie die Suche", async () => {
  for (const bedingungen of [[b("himmel", "jupiter,saturn", 0, 1.2)], [b("himmel", "mond,venus", 0, 1)]]) {
    const raum = zeitraum(eph.swe, 1980, 1982), tage = (await alle(bedingungen, ...raum)).map((t) => tagesbeginn(t.best));
    assert.ok(tage.length > 1);
    const vor = [], zurueck = [];
    for (let t, tag = raum[0]; (t = await nachbartreffer(eph, bedingungen, tag, 1, raum)); vor.push(tag)) tag = tagesbeginn(t.best);
    for (let t, tag = raum[1]; (t = await nachbartreffer(eph, bedingungen, tag, -1, raum)); zurueck.unshift(tag)) tag = tagesbeginn(t.best);
    assert.deepEqual(vor, tage);
    assert.deepEqual(zurueck, tage);
    for (const tag of tage) assert.equal(tagesbeginn((await trefferAmTag(eph, bedingungen, tag, raum)).best), tag);
  }
});

test("Abbrechen beendet die Suche", async () => {
  let pausen = 0;
  const fertig = await finde(eph, [b("himmel", "mond,merkur", 0, 0.01)], ...zeitraum(eph.swe, 1201, 2399), { treffer: () => true, pause: async () => ++pausen < 3 });
  assert.equal(fertig, false);
  assert.equal(pausen, 3);
});

test("Suche in der Adresse, hin und zurück", () => {
  const s = { bedingungen: [b("himmel", "jupiter,saturn", 0, 0.5), b("laenge", "mars", 350, 10)], von: -1952, bis: 2100 };
  assert.equal(schreibeSuche(s), "b=himmel:jupiter,saturn:0:0.5&b=laenge:mars:350:10&von=-1952&bis=2100");
  assert.deepEqual(liesSuche("#datum=2080-3-15&ohne=mond&" + schreibeSuche(s)), s);
  for (const hash of ["", "#b=himmel:jupiter,saturn:0:1", "#b=himmel:jupiter,jupiter:0:1&von=1&bis=2", "#b=toString:mars:0:1&von=1&bis=2", "#b=himmel:erde,mars:0:1&von=1&bis=2",
    "#b=himmel:jupiter,saturn::1&von=1&bis=2", "#b=himmel:jupiter,saturn:0:1&von=3&bis=2"]) assert.equal(liesSuche(hash), null, hash);
});

test("unbrauchbare Bedingungen werden erklärt, Vorgaben sind brauchbar", () => {
  assert.throws(() => pruefe(b("himmel", "mars,mars", 0, 1)), /zwei verschiedene/);
  assert.throws(() => pruefe({ art: "gruppe", koerper: [], von: 0, bis: 1 }), /mindestens zwei/);
  assert.throws(() => pruefe({ art: "sonnenabstand", koerper: [], von: 0, bis: 1 }), /mindestens einen/);
  assert.throws(() => pruefe(b("himmel", "mars,venus", 5, 1)), /kleiner/);
  assert.throws(() => pruefe(b("himmel", "mars,venus", 0, 200)), /von 0 bis 180/);
  assert.throws(() => pruefe(b("raum", "mars,venus", NaN, 1)), /ab 0/);
  for (const [art, a] of Object.entries(ARTEN)) pruefe({ art, ...a.vorgabe });
});

test("Texte und Auswahl für die Karte", () => {
  assert.equal(bedingungstext(b("himmel", "jupiter,saturn", 0, 0.5)), "Jupiter–Saturn am Himmel bis 0,5°");
  assert.equal(bedingungstext(b("sonnenabstand", "mars,jupiter,saturn", 20, 180)), "Sonnenabstand von Mars, Jupiter und Saturn ab 20°");
  assert.equal(bedingungstext(b("raum", "erde,mars", 0, 0.373)), "Entfernung Erde–Mars bis 0,373 AE");
  assert.equal(bedingungstext(b("laenge", "sonne", 350, 10)), "Länge von Sonne von 350° bis 10°");
  assert.deepEqual(unbeteiligt([b("himmel", "jupiter,saturn", 0, 1)]), ["mond", "merkur", "venus", "mars", "uranus", "neptun"]);
  assert.equal(dauertext({ anfang: 0, ende: 1 / 24 }), "1 Stunde");
  assert.equal(dauertext({ anfang: 0, ende: 0.01 }), "unter 1 Stunde");
  assert.equal(dauertext({ anfang: 0, ende: 12, offen: true }), "mindestens 12 Tage");
});
