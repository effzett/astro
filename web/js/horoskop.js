// Horoskop: Stände im Tierkreis, Aszendent, Häuser und Aspekte. Die Rechnung ist Astronomie, die Deutung stammt aus alten Büchern (horoskopklassisch.js) oder ist Spaß (horoskoptexte.js).
import { sternbild } from "./sternbilder.js";

export const ZEICHEN = ["Widder", "Stier", "Zwillinge", "Krebs", "Löwe", "Jungfrau", "Waage", "Skorpion", "Schütze", "Steinbock", "Wassermann", "Fische"];
export const ELEMENTE = ["Feuer", "Erde", "Luft", "Wasser"]; // Zeichen i gehört zu i % 4
export const PLANETEN = [
  { id: "sonne", name: "Sonne", nr: 0 }, { id: "mond", name: "Mond", nr: 1 }, { id: "merkur", name: "Merkur", nr: 2 }, { id: "venus", name: "Venus", nr: 3 },
  { id: "mars", name: "Mars", nr: 4 }, { id: "jupiter", name: "Jupiter", nr: 5 }, { id: "saturn", name: "Saturn", nr: 6 }, { id: "uranus", name: "Uranus", nr: 7 },
  { id: "neptun", name: "Neptun", nr: 8 }, { id: "pluto", name: "Pluto", nr: 9 }, { id: "knoten", name: "Mondknoten", nr: 11 },
];
export const HAEUSER = { P: "Placidus", K: "Koch", R: "Regiomontanus", O: "Porphyrius", A: "Gleiche Häuser", W: "Ganze Zeichen" };
// orb: erlaubte Abweichung in Grad; mit Sonne oder Mond 2° mehr
export const ASPEKTE = [
  { id: "konjunktion", name: "Konjunktion", winkel: 0, orb: 7 }, { id: "sextil", name: "Sextil", winkel: 60, orb: 4 }, { id: "quadrat", name: "Quadrat", winkel: 90, orb: 6 },
  { id: "trigon", name: "Trigon", winkel: 120, orb: 6 }, { id: "opposition", name: "Opposition", winkel: 180, orb: 7 },
];
const voll = (x) => ((x % 360) + 360) % 360;
export const zeichenVon = (laenge) => Math.floor(voll(laenge) / 30);
// 23° 45′ im Zeichen, abgeschnitten und nicht gerundet, damit 29° 59,9′ nicht ins nächste Zeichen rutscht
export function gradImZeichen(laenge) {
  const minuten = Math.floor((voll(laenge) % 30) * 60 + 1e-7);
  return `${Math.floor(minuten / 60)}° ${String(minuten % 60).padStart(2, "0")}′`;
}

// Haus 1 bis 12 zu einer Länge; spitzen[0] ist die Spitze des ersten Hauses
export const hausVon = (laenge, spitzen) => spitzen.findIndex((s, i) => voll(laenge - s) < voll(spitzen[(i + 1) % 12] - s)) + 1;

// jd in Weltzeit. haus: Kennung aus HAEUSER oder null, wenn die Uhrzeit unbekannt ist.
// { planeten: [{ id, name, laenge, rueck, zeichen, haus, sternbild }], ac, mc, spitzen, haus, ersatz, aspekte }
export function horoskop(swe, jd, { breite, laenge }, haus) {
  const pruefe = (r) => { if (r.retflag < 0) throw new Error(r.serr); return r.xx; };
  let ac = null, mc = null, spitzen = null, ersatz = false;
  if (haus) {
    let h = swe.houses(jd, breite, laenge, haus);
    // Jenseits der Polarkreise geht mancher Grad der Ekliptik nie auf; Placidus und Koch sind dort nicht festgelegt.
    if (h.retflag < 0) { h = swe.houses(jd, breite, laenge, "W"); ersatz = true; haus = "W"; }
    [ac, mc] = h.ascmc;
    spitzen = h.cusps.slice(1, 13);
  }
  const planeten = PLANETEN.map((p) => {
    const x = pruefe(swe.calc_ut(jd, p.nr, swe.SEFLG_SWIEPH | swe.SEFLG_SPEED));
    const j2000 = pruefe(swe.calc_ut(jd, p.nr, swe.SEFLG_SWIEPH | swe.SEFLG_EQUATORIAL | swe.SEFLG_J2000 | swe.SEFLG_NONUT));
    return { ...p, laenge: x[0], rueck: x[3] < 0, zeichen: zeichenVon(x[0]), haus: spitzen && hausVon(x[0], spitzen), sternbild: p.id === "knoten" ? null : sternbild(j2000[0], j2000[1]) };
  });
  return { planeten, ac, mc, spitzen, haus, ersatz, aspekte: aspekte(planeten) };
}

// Winkel zwischen je zwei Planeten, die nahe genug an einem Aspekt liegen, genaueste zuerst
export function aspekte(planeten) {
  const liste = [];
  planeten.forEach((a, i) => planeten.slice(i + 1).forEach((b) => {
    if (a.id === "knoten" || b.id === "knoten") return;
    const d = Math.abs(((a.laenge - b.laenge + 540) % 360) - 180), licht = a.id === "sonne" || a.id === "mond" ? 2 : 0;
    const art = ASPEKTE.find((x) => Math.abs(d - x.winkel) <= x.orb + licht);
    if (art) liste.push({ a, b, art, abweichung: Math.abs(d - art.winkel) });
  }));
  return liste.sort((x, y) => x.abweichung - y.abweichung);
}

// Wie viele der zehn Planeten in Feuer, Erde, Luft und Wasser stehen
export const elementzahl = (planeten) => ELEMENTE.map((_, e) => planeten.filter((p) => p.id !== "knoten" && p.zeichen % 4 === e).length);
