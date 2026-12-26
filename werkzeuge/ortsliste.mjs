// Nach karte.mjs aufrufen. Erzeugt aus GeoNames (CC BY 4.0, https://www.geonames.org) und Natural Earth (gemeinfrei):
//   web/karte/alle-orte.bin  Orte ab 1000 Einwohnern, in Deutschland, Österreich, der Schweiz, Liechtenstein und Luxemburg ab 500
//   web/karte/feinkarte.bin  Küsten, Grenzen, Seen und Flüsse für die vergrößerte Karte
// und setzt in web/karte/orte.json die genaueren Koordinaten und die Größe nach GeoNames ein.
// Beide .bin-Dateien sind mit gzip gepacktes JSON. Die Endung verhindert, dass ein Webserver sie selbst auspackt.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { gzipSync, inflateRawSync } from "node:zlib";

const NATURAL_EARTH = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/";
// GeoNames erneuert seine Dateien täglich. Dieses Paket enthält einen festen Stand, geprüft über die Prüfsumme.
const GEONAMES = "https://files.pythonhosted.org/packages/48/c2/52f1b29de8839b4b55cd2641dfd722a6a94953d74fa82514e26084a92318/geonamescache-3.0.2-py3-none-any.whl";
const PRUEFSUMME = "b830e8942f2d58c7e68782dcf4dff2ffe8c4104a35ee881ed1ad4023cefcdba4";
const DICHT = ["DE", "AT", "CH", "LI", "LU"];
const ZIEL = new URL("../web/karte/", import.meta.url);

const hole = async (adresse) => {
  const antwort = await fetch(adresse);
  if (!antwort.ok) throw new Error(`${adresse}: HTTP ${antwort.status}`);
  return Buffer.from(await antwort.arrayBuffer());
};
const natural = async (name) => JSON.parse(await hole(`${NATURAL_EARTH}${name}.geojson`)).features.filter((f) => f.geometry);
const packe = (name, inhalt) => {
  const daten = gzipSync(JSON.stringify(inhalt), { level: 9 });
  console.log(`${name}: ${Math.round(daten.length / 1000)} KB`);
  return writeFile(new URL(name, ZIEL), daten);
};

// Eine Datei aus einem ZIP-Archiv
function ausZip(zip, name) {
  const ende = zip.lastIndexOf(Buffer.from("PK\x05\x06"));
  for (let i = 0, p = zip.readUInt32LE(ende + 16); i < zip.readUInt16LE(ende + 10); i++) {
    const laenge = zip.readUInt16LE(p + 28), start = zip.readUInt32LE(p + 42);
    if (zip.toString("utf8", p + 46, p + 46 + laenge) === name) {
      const daten = start + 30 + zip.readUInt16LE(start + 26) + zip.readUInt16LE(start + 28);
      return inflateRawSync(zip.subarray(daten, daten + zip.readUInt32LE(p + 20)));
    }
    p += 46 + laenge + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32);
  }
  throw new Error(`${name} fehlt im Paket`);
}

const paket = await hole(GEONAMES);
if (createHash("sha256").update(paket).digest("hex") !== PRUEFSUMME) throw new Error("Die Prüfsumme des GeoNames-Pakets stimmt nicht.");
const liste = (stufe) => Object.values(JSON.parse(ausZip(paket, `geonamescache/data/cities${stufe}.json`)));
const alle = [...new Map([...liste(500).filter((o) => DICHT.includes(o.countrycode)), ...liste(1000)].map((o) => [o.geonameid, o])).values()]
  .map((o) => ({ name: o.name, land: o.countrycode, region: `${o.countrycode}.${o.admin1code}`, breite: o.latitude, laenge: o.longitude, zone: o.countrycode === "CN" ? "Asia/Shanghai" : o.timezone, einwohner: o.population, namen: new Set([o.name, ...o.alternatenames]) }));

const GRAD = Math.PI / 180;
const kilometer = (a, b) => Math.hypot((((a.laenge - b.laenge + 540) % 360) - 180) * Math.cos(a.breite * GRAD), a.breite - b.breite) * 111.2;
const jeLand = Map.groupBy(alle, (o) => o.land);
// Größter Ort in der Nähe, auf den die Bedingung zutrifft
const groesster = (land, ort, km, passt) => (jeLand.get(land) ?? []).filter((o) => Math.abs(o.breite - ort.breite) < 1 && kilometer(o, ort) < km && passt(o))
  .sort((a, b) => b.einwohner - a.einwohner)[0];
const finde = (namen, land, ort, km) => groesster(land, ort, km, (o) => namen.some((n) => o.namen.has(n)));

const groesse = (o) => Math.round(4 * Math.log2(o.einwohner + 1)); // reicht zum Ordnen und packt gut

// Deutsche Namen aus Natural Earth, der bisherige Name bleibt für die Suche
let umbenannt = 0;
for (const { properties: p } of await natural("ne_10m_populated_places")) {
  const deutsch = p.NAME_DE?.replace(/ \(.*\)$/, "");
  const o = deutsch && finde([p.NAME, p.NAMEASCII, deutsch].filter(Boolean), p.ISO_A2, { breite: p.LATITUDE, laenge: p.LONGITUDE }, 30);
  if (!o || o.name === deutsch || o.auch || !o.namen.has(deutsch)) continue;
  o.auch = o.name;
  o.name = deutsch;
  umbenannt++;
}

// Die Auswahl in orte.json bekommt die Koordinaten von GeoNames und fällt dafür aus der großen Liste heraus.
const kurz = JSON.parse(await readFile(new URL("orte.json", ZIEL)));
const vergeben = new Set(), offen = [], weit = [], andereZone = [];
const versatz = (zone) => ["2026-01-01", "2026-07-01"].map((t) => new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "longOffset" }).format(new Date(t)).split("GMT")[1]).join();
for (const eintrag of kurz.orte) {
  const [name, land, breite, laenge, zone] = eintrag, ort = { breite, laenge };
  // Ohne Treffer beim Namen gilt eine größere Stadt an derselben Stelle.
  const o = finde([name.replace(/ \(.*\)$/, "")], land || "UA", ort, 40) ?? groesster(land || "UA", ort, 12, (x) => x.einwohner >= 5e4);
  if (!o || vergeben.has(o)) { offen.push(name); continue; }
  vergeben.add(o);
  const km = kilometer(o, { breite, laenge });
  if (km > 10) weit.push(`${name} ${km.toFixed(0)} km`);
  if (versatz(o.zone) !== versatz(kurz.zonen[zone])) andereZone.push(`${name}: ${kurz.zonen[zone]}, GeoNames ${o.zone}`);
  eintrag[2] = +o.breite.toFixed(3);
  eintrag[3] = +o.laenge.toFixed(3);
  eintrag[5] = groesse(o);
}
await writeFile(new URL("orte.json", ZIEL), JSON.stringify(kurz).replaceAll("],[", "],\n[") + "\n");
console.log(`${umbenannt} deutsche Namen; ${vergeben.size} Orte der Auswahl gefunden\n  ohne Gegenstück: ${offen.join(", ")}\n  mehr als 10 km verschoben: ${weit.join(", ")}\n  andere Zeitzone: ${andereZone.join("; ")}`);

// Die Kennungen der Regionen passen nicht überall zu Natural Earth. Deshalb zählt, in welcher Fläche die Orte liegen:
// Steht eine Stichprobe zu vier Fünfteln in derselben, heißt die Region so. Wo Natural Earth feiner teilt, gilt der Oberbegriff.
const flaechen = Map.groupBy((await natural("ne_10m_admin_1_states_provinces")).map(({ geometry: g, properties: p }) => {
  const ringe = g.coordinates.flat(g.type === "Polygon" ? 0 : 1), kasten = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of ringe.flat()) { kasten[0] = Math.min(kasten[0], x); kasten[1] = Math.min(kasten[1], y); kasten[2] = Math.max(kasten[2], x); kasten[3] = Math.max(kasten[3], y); }
  return { ringe, kasten, land: p.iso_a2, name: p.name_de || p.name, region: p.region, landesteil: p.geonunit };
}), (f) => f.land);
const enthaelt = ({ ringe, kasten: [x0, y0, x1, y1] }, x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && ringe.reduce((innen, ring) => {
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > y !== ring[j][1] > y && x < ((ring[j][0] - ring[i][0]) * (y - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) innen = !innen;
  return innen;
}, false);
const OBERBEGRIFF = { GB: (f) => ({ England: "England", Scotland: "Schottland", Wales: "Wales", "Northern Ireland": "Nordirland" })[f.landesteil], BE: (f) => ({ "Flemish Region": "Flandern", "Walloon Region": "Wallonien" })[f.landesteil],
  IT: (f) => f.region, ES: (f) => f.region, FR: (f) => f.region };
function regionsname(orte) {
  const probe = orte.filter((_, i) => i % Math.ceil(orte.length / 40) === 0).map((o) => (flaechen.get(o.land) ?? []).find((f) => enthaelt(f, o.laenge, o.breite))).filter(Boolean);
  const haeufig = (namen) => [...Map.groupBy(namen, (n) => n)].filter(([n, g]) => n && g.length >= 0.8 * probe.length).map(([n]) => n)[0];
  return (probe.length && (haeufig(probe.map((f) => f.name)) ?? haeufig(probe.map((f) => OBERBEGRIFF[f.land]?.(f))))) || "";
}
const DEUTSCH = { "Canary Is.": "Kanarische Inseln", "Andalucía": "Andalusien", "Cataluña": "Katalonien", "País Vasco": "Baskenland", Sicily: "Sizilien", Sardegna: "Sardinien", Toscana: "Toskana", "Trentino-Alto Adige": "Trentino-Südtirol", Corse: "Korsika" };
const kuerze = (name) => DEUTSCH[name] ?? name.replace(/^(Freie Hansestadt|Kanton|Département|Provinz|Autonome Gemeinschaft) /, "").replace(/ \(.*\)$/, "");

// Spaltenweise, nach Region und darin nach Breite geordnet: So packt gzip am besten.
const rest = alle.filter((o) => !vergeben.has(o)), zonen = [...new Set(rest.map((o) => o.zone))].sort();
for (const o of rest) if (o.zone === "Europe/Simferopol") { o.land = ""; o.region = ".Krim"; } // Zuordnung umstritten, deshalb ohne Landesangabe
const gruppen = [...Map.groupBy(rest, (o) => o.region)].sort(([a], [b]) => (a < b ? -1 : 1));
const aus = { zonen, regionen: [], namen: [], breite: [], laenge: [], zone: [], groesse: [], auch: {} };
let nr = 0;
for (const [kennung, orte] of gruppen) {
  aus.regionen.push([orte[0].land, kennung === ".Krim" ? "Krim" : kuerze(regionsname(orte)), orte.length]);
  let b = 0, l = 0;
  for (const o of orte.sort((x, y) => x.breite - y.breite || x.laenge - y.laenge)) {
    const breite = Math.round(o.breite * 1000), laenge = Math.round(o.laenge * 1000);
    aus.namen.push(o.name);
    aus.breite.push(breite - b);
    aus.laenge.push(laenge - l);
    aus.zone.push(zonen.indexOf(o.zone));
    aus.groesse.push(groesse(o));
    if (o.auch) aus.auch[nr] = o.auch;
    [b, l] = [breite, laenge];
    nr++;
  }
}
aus.namen = aus.namen.join("\n");
await packe("alle-orte.bin", aus);
console.log(`${nr} Orte, ${aus.regionen.filter((r) => r[1]).length} von ${aus.regionen.length} Regionen mit Namen`);

// Linien vereinfachen (Douglas-Peucker, 0,004° = rund 400 m) und als Differenzen in 0,002° ablegen
function vereinfache(p) {
  const n = p.length, behalte = new Uint8Array(n), stapel = [];
  behalte[0] = behalte[n - 1] = 1;
  if (p[0][0] === p[n - 1][0] && p[0][1] === p[n - 1][1]) { // Ring: erst am entferntesten Punkt teilen
    let weit = 0, bei = 0;
    for (let i = 1; i < n - 1; i++) { const d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (d > weit) { weit = d; bei = i; } }
    behalte[bei] = 1;
    stapel.push([0, bei], [bei, n - 1]);
  } else stapel.push([0, n - 1]);
  while (stapel.length) {
    const [a, b] = stapel.pop(), c = Math.cos(p[a][1] * GRAD), dx = (p[b][0] - p[a][0]) * c, dy = p[b][1] - p[a][1], q = dx * dx + dy * dy;
    let weit = 0, bei = 0;
    for (let i = a + 1; i < b; i++) {
      const x = (p[i][0] - p[a][0]) * c, y = p[i][1] - p[a][1], t = q ? Math.max(0, Math.min(1, (x * dx + y * dy) / q)) : 0, d = Math.hypot(x - t * dx, y - t * dy);
      if (d > weit) { weit = d; bei = i; }
    }
    if (weit > 0.004) { behalte[bei] = 1; stapel.push([a, bei], [bei, b]); }
  }
  return p.filter((_, i) => behalte[i]);
}
async function linien(name, filter = () => true) {
  const TEILE = { LineString: (k) => [k], Polygon: (k) => k, MultiLineString: (k) => k, MultiPolygon: (k) => k.flat() };
  return (await natural(name)).filter((f) => filter(f.properties)).flatMap(({ geometry: g }) => TEILE[g.type](g.coordinates)).flatMap((linie) => {
    let x = 0, y = 0;
    const p = vereinfache(linie);
    return p.length < 2 ? [] : [p.flatMap(([l, b]) => { const X = Math.round(l * 500), Y = Math.round(b * 500), d = [X - x, Y - y]; [x, y] = [X, Y]; return d; })];
  });
}
await packe("feinkarte.bin", {
  land: await linien("ne_10m_land"),
  seen: await linien("ne_10m_lakes"),
  fluesse: await linien("ne_10m_rivers_lake_centerlines"),
  grenzen: await linien("ne_10m_admin_0_boundary_lines_land"),
  laender: await linien("ne_10m_admin_1_states_provinces_lines", (p) => ["DEU", "AUT", "CHE"].includes((p.ADM0_A3 ?? p.adm0_a3))),
});
