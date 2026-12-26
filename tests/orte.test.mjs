import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { deute, kilometer } from "../web/js/orte.js";
import { entpacke, erstelleVerzeichnis, falte } from "../web/js/ortsverzeichnis.js";
import { gueltigeZone } from "../web/js/ortszeit.js";
import { deuteLinien, stellen } from "../web/js/zoomkarte.js";

const lies = (name) => readFile(new URL(`../web/karte/${name}`, import.meta.url));
const puffer = async (name) => { const d = await lies(name); return d.buffer.slice(d.byteOffset, d.byteOffset + d.length); };
const kurz = deute(JSON.parse(await lies("orte.json"))), roh = await entpacke(await puffer("alle-orte.bin"));
const klein = erstelleVerzeichnis(kurz, () => Promise.reject(new Error("offline"))), gross = erstelleVerzeichnis(kurz, async () => roh);
await gross.laden();
const erster = (v, text) => v.suche(text)[0]?.titel;

test("Auswahl allein: suchen und nächste Stadt", async () => {
  assert.equal(erster(klein, "hannover"), "Hannover, Deutschland");
  assert.equal(erster(klein, "Paris, Frankreich"), "Paris, Frankreich");
  assert.equal(erster(klein, "münch"), "München, Deutschland");
  assert.equal(erster(klein, "Entenhausen"), undefined);
  assert.equal(klein.suche("Prag")[0].zone, "Europe/Prague");
  assert.equal(klein.naechste({ breite: 52.37, laenge: 9.72 }).stadt.name, "Hannover");
  assert.equal(klein.genuegt({ breite: 52.371, laenge: 9.733 }), true);
  assert.equal(klein.genuegt({ breite: 52.372, laenge: 9.979 }), false);
  await assert.rejects(klein.laden(), /offline/);
  assert.equal(new Set(kurz.orte.map((o) => o.titel)).size, kurz.orte.length);
  assert.ok(kurz.orte.every((o) => gueltigeZone(o.zone)));
});

test("ganze Liste: suchen", () => {
  assert.equal(erster(gross, "lehrte"), "Lehrte, Niedersachsen, Deutschland");
  assert.equal(erster(gross, "Lehrte, Nied"), "Lehrte, Niedersachsen, Deutschland");
  assert.equal(erster(gross, "Neustadt Rüb"), "Neustadt am Rübenberge, Niedersachsen, Deutschland");
  assert.equal(erster(gross, "Muenchen"), "München, Deutschland");
  assert.equal(erster(gross, "Springfield, Oregon, Vereinigte Staaten"), "Springfield, Oregon, Vereinigte Staaten");
  assert.equal(erster(gross, "Vologda"), "Wologda, Russland"); // unter dem Namen von GeoNames gesucht
  assert.equal(gross.suche("neu").length, 12);
  assert.equal(erster(gross, "Entenhausen"), undefined);
  for (const text of ["", "  ", "–"]) assert.deepEqual(gross.suche(text), []);
  assert.equal(falte("Saint-Étienne-du-Rouvray"), "saint etienne du rouvray");
});

test("ganze Liste: nächster Ort und Zeitzone wie beim Durchrechnen aller Abstände", () => {
  const { stadt, km } = gross.naechste({ breite: 52.38, laenge: 9.98 });
  assert.equal(stadt.name, "Lehrte");
  assert.ok(Math.abs(km - kilometer(stadt, { breite: 52.38, laenge: 9.98 })) < 1e-3);
  // Jeder Ort findet sich selbst wieder, auch aus der Auswahl und nahe der Datumsgrenze.
  for (const text of ["Suva", "Anadyr", "Longyearbyen", "Ushuaia", "Sehnde", "Bissendorf", "Kiel"]) {
    const o = gross.suche(text)[0], n = gross.naechste(o);
    assert.equal(n.stadt.titel, o.titel);
    assert.ok(n.km < 0.001);
  }
  for (const [breite, laenge, zone] of [[47.7, 8.69, "Europe/Busingen"], [47.7, 8.63, "Europe/Zurich"], [-31.95, 141.45, "Australia/Broken_Hill"], [43.8, 87.6, "Asia/Shanghai"], [37.7, -25.7, "Atlantic/Azores"]])
    assert.equal(gross.zoneBei({ breite, laenge }), zone);
  assert.ok(roh.zonen.every(gueltigeZone));
});

test("Neben einer Stadt der Auswahl zählt die Stadt, nicht ihr Stadtteil", () => {
  assert.equal(gross.naechste({ breite: 52.37, laenge: 9.72 }).stadt.titel, "Hannover, Deutschland"); // Vorgabe bis 0.7.0
  const teil = gross.suche("Calenberger Neustadt")[0]; // ausdrücklich gewählt bleibt gewählt
  assert.equal(gross.naechste(teil).stadt.name, "Calenberger Neustadt");
  assert.equal(gross.naechste({ breite: 47.64, laenge: 9.17 }).stadt.zone, "Europe/Zurich"); // Kreuzlingen neben Konstanz
});

test("Ausschnitt für die Karte, auch über die Datumsgrenze", () => {
  const namen = gross.imAusschnitt(52.2, 52.6, 9.5, 10.2, 40).map((o) => o.name);
  assert.equal(namen[0], "Hannover");
  assert.ok(namen.includes("Lehrte") && namen.includes("Langenhagen"));
  assert.ok(gross.imAusschnitt(-20, -15, 177, 183, 40).some((o) => o.laenge < 0));
});

test("feine Karte: Land und Wasser", async () => {
  const karte = await entpacke(await puffer("feinkarte.bin")), land = deuteLinien(karte.land);
  const aufLand = (x, y) => land.reduce((innen, { p, k }) => {
    if (x < k[0] || x > k[2] || y < k[1] || y > k[3]) return innen;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > y !== p[j + 1] > y && x < ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) innen = !innen;
    return innen;
  }, false);
  assert.deepEqual([[9.98, 52.37], [7.9, 54.8], [8.3, 54.9], [-30, 40], [18.7, -33.9], [175.2, -41.1]].map(([x, y]) => aufLand(x, y)), [true, false, true, false, true, true]);
  for (const teil of ["seen", "fluesse", "grenzen", "laender"]) assert.ok(karte[teil].length > 500, teil);
  assert.deepEqual([1.5, 40, 400, 3000].map(stellen), [1, 2, 3, 3]);
});
