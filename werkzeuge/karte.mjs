// Erzeugt web/karte/land.json und web/karte/orte.json aus Natural Earth (gemeinfrei, https://www.naturalearthdata.com)
// und der Zeitzonendatenbank der IANA (gemeinfrei).
import { mkdir, writeFile } from "node:fs/promises";

const QUELLE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/";
const ZIEL = new URL("../web/karte/", import.meta.url);
const hole = async (name) => {
  const antwort = await fetch(`${QUELLE}${name}.geojson`);
  if (!antwort.ok) throw new Error(`${name}: HTTP ${antwort.status}`);
  return (await antwort.json()).features;
};
await mkdir(ZIEL, { recursive: true });

// Umrisse als flache Listen [Länge, Breite, …] in Zehntelgrad
const land = (await hole("ne_110m_land")).flatMap(({ geometry: g }) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).flat())
  .map((ring) => ring.flatMap(([x, y]) => [Math.round(x * 10), Math.round(y * 10)]));
await writeFile(new URL("land.json", ZIEL), JSON.stringify(land) + "\n");

const alle = (await hole("ne_10m_populated_places")).map(({ properties: p }) => ({
  name: p.NAME_DE || p.NAME, original: p.NAME, region: p.ADM1NAME, land: p.ISO_A2, staat: p.ADM0_A3, breite: p.LATITUDE, laenge: p.LONGITUDE, zone: p.TIMEZONE, einwohner: p.POP_MAX, hauptstadt: p.ADM0CAP === 1,
}));

// Die Zeitzonen in Natural Earth sind teils falsch (Prag: America/Chicago) oder fehlen. Deshalb gilt eine Zone nur,
// wenn es sie laut IANA-Zeitzonendatenbank in diesem Land gibt; sonst zählt die nächstgelegene Zone des Landes.
const zonentabelle = (await (await fetch("https://raw.githubusercontent.com/eggert/tz/2025b/zone.tab")).text())
  .split("\n").filter((z) => z && !z.startsWith("#")).map((z) => {
    const [land, ort, zone] = z.split("\t");
    const [, bv, b, lv, l] = /^([+-])(\d+)([+-])(\d+)$/.exec(ort);
    const grad = (vz, t, stellen) => (vz === "-" ? -1 : 1) * (Number(t.slice(0, stellen)) + Number(t.slice(stellen, stellen + 2)) / 60);
    return { land, zone, breite: grad(bv, b, 2), laenge: grad(lv, l, 3) };
  });
const gemerkt = (f) => { const m = new Map(); return (x) => (m.has(x) || m.set(x, f(x)), m.get(x)); };
const einheitlich = gemerkt((zone) => { try { return new Intl.DateTimeFormat("de", { timeZone: zone }).resolvedOptions().timeZone; } catch { return null; } });
const abstand2 = (a, b) => {
  const dl = ((a.laenge - b.laenge + 540) % 360) - 180;
  return (dl * Math.cos((a.breite * Math.PI) / 180)) ** 2 + (a.breite - b.breite) ** 2;
};
// Von Hand berichtigt, wo auch die Länderprüfung nicht hilft. Für China gilt landesweit die Pekinger Zeit.
const BERICHTIGT = {
  US: { "America/Chicago": ["Tulsa", "Houston"], "America/New_York": ["Pittsburgh", "Charlotte", "Jacksonville"] },
  RU: { "Asia/Barnaul": ["Barnaul"], "Europe/Saratov": ["Saratow"], "Europe/Ulyanovsk": ["Uljanowsk"], "Europe/Astrakhan": ["Astrachan"], "Europe/Kirov": ["Kirow"],
    "Europe/Moscow": ["Nabereschnyje Tschelny"], "Asia/Tomsk": ["Tomsk"], "Asia/Novokuznetsk": ["Nowokusnezk", "Kemerowo"], "Asia/Chita": ["Tschita"], "Asia/Krasnoyarsk": ["Kodinsk"] },
  CA: { "America/Edmonton": ["Yellowknife"] },
  CL: { "America/Coyhaique": ["Coyhaique", "Puerto Aisén", "Cochrane", "Chile Chico"] },
  MX: { "America/Ciudad_Juarez": ["Ciudad Juárez"], "America/Matamoros": ["Heroica Matamoros", "Reynosa", "Nuevo Laredo"] },
};
const ersetzt = [];
for (const o of alle) {
  if (o.name === "Nur-Sultan") o.name = "Astana"; // seit 2022 wieder
  const hand = Object.entries(BERICHTIGT[o.land] ?? {}).find(([, namen]) => namen.includes(o.name));
  if (hand) { o.zone = hand[0]; o.fest = true; continue; }
  if (o.land === "CN") { o.zone = "Asia/Shanghai"; continue; }
  // Krim: Zuordnung umstritten, deshalb ohne Landesangabe; die Zone heißt in jedem Fall so.
  if (["Simferopol", "Sewastopol"].includes(o.name)) { o.land = ""; o.zone = "Europe/Simferopol"; continue; }
  if (o.land === "UA" && o.zone === "Europe/Simferopol") o.zone = "Europe/Kiev";
  const erlaubt = zonentabelle.filter((z) => z.land === o.land && z.zone !== "America/Coyhaique"); // die gilt nur für wenige Orte, siehe oben
  if (!erlaubt.length || (o.zone && erlaubt.some((z) => einheitlich(z.zone) === einheitlich(o.zone)))) continue;
  const neu = erlaubt.toSorted((a, b) => abstand2(o, a) - abstand2(o, b))[0].zone;
  if (o.zone) ersetzt.push(`${o.name}: ${o.zone} → ${neu}`);
  o.zone = neu;
}
// Weicht eine Zone von denen aller fünf nächsten Orte im Land ab, die sich untereinander einig sind, gilt sie als falsch,
// außer der Ort liegt nahe bei der Stadt, nach der sie heißt.
const nameNah = (o) => zonentabelle.some((z) => einheitlich(z.zone) === einheitlich(o.zone) && abstand2(o, z) < 16);
const versatz = gemerkt((zone) => ["2026-01-01", "2026-07-01"].map((t) => new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "longOffset" }).format(new Date(t)).split("GMT")[1]).join());
for (const [, gruppe] of Map.groupBy(alle.filter((o) => einheitlich(o.zone)), (o) => o.staat)) for (const o of gruppe) {
  if (o.fest || gruppe.length < 6 || o.land === "GL" || nameNah(o)) continue;
  const nah = gruppe.filter((x) => x !== o).toSorted((a, b) => abstand2(o, a) - abstand2(o, b)).slice(0, 5);
  if (nah.every((x) => versatz(x.zone) === versatz(nah[0].zone)) && versatz(nah[0].zone) !== versatz(o.zone)) o.neu = nah[0].zone;
}
for (const o of alle) if (o.neu) { ersetzt.push(`${o.name} (${o.land}): ${o.zone} → ${o.neu}, wie die Nachbarn`); o.zone = o.neu; }

// Zur Auswahl: ab 300.000 Einwohner, Hauptstädte und alles in Deutschland, Österreich und der Schweiz
const auswahl = alle.filter((o) => o.einwohner >= 3e5 || o.hauptstadt || ["DE", "AT", "CH"].includes(o.land));
const orte = auswahl.filter((o, i) => einheitlich(o.zone) && !auswahl.some((p, j) => j < i && p.name === o.name && p.region === o.region && p.land === o.land))
  .toSorted((a, b) => b.einwohner - a.einwohner);
// Gleiche Namen im selben Land bekommen die Region dazu.
const schluessel = (o) => `${o.name}|${o.land}`, anzahl = Map.groupBy(orte, schluessel);
for (const gleiche of anzahl.values()) if (gleiche.length > 1) for (const o of gleiche) o.name = `${o.original} (${o.region})`;
// Alle Orte zusammen dienen dazu, für beliebige Koordinaten die Zeitzone zu finden.
const punkte = [...alle, ...zonentabelle].filter((o) => einheitlich(o.zone));
const zonen = [...new Set(punkte.map((o) => o.zone))].sort();
const rund = (x) => +x.toFixed(2);
await writeFile(new URL("orte.json", ZIEL), JSON.stringify({ zonen, punkte: punkte.flatMap((o) => [Math.round(o.breite * 10), Math.round(o.laenge * 10), zonen.indexOf(o.zone)]), orte: orte.map((o) => [o.name, /^[A-Z]{2}$/.test(o.land) ? o.land : "", rund(o.breite), rund(o.laenge), zonen.indexOf(o.zone)]) }).replaceAll("],[", "],\n[") + "\n");
console.log(`${land.length} Umrisse, ${orte.length} Orte in ${zonen.length} Zeitzonen, ${punkte.length} Punkte für die Zeitzone, ${auswahl.length - orte.length} doppelte oder ohne Zone weggelassen`);
console.log(`Falsche Zeitzonen ersetzt:\n  ${ersetzt.join("\n  ")}`);
