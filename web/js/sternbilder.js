// In welchem der 88 Sternbilder ein Punkt des Himmels liegt. Die Grenzen sind für das Äquinoktium B1875 festgelegt.
import daten from "./sternbilddaten.js";

const GRAD = Math.PI / 180;
// Alles, wohin Sonne, Mond und Planeten kommen
const NAMEN = { Ari: "Widder", Tau: "Stier", Gem: "Zwillinge", Cnc: "Krebs", Leo: "Löwe", Vir: "Jungfrau", Lib: "Waage", Sco: "Skorpion", Oph: "Schlangenträger", Sgr: "Schütze", Cap: "Steinbock",
  Aqr: "Wassermann", Psc: "Fische", Cet: "Walfisch", Ori: "Orion", Sex: "Sextant", Com: "Haar der Berenike", Crt: "Becher", Crv: "Rabe", Aur: "Fuhrmann", Ser: "Schlange", Sct: "Schild", Hya: "Wasserschlange",
  Boo: "Bärenhüter", Eri: "Fluss Eridanus", Peg: "Pegasus", Equ: "Füllen", Aql: "Adler", CMi: "Kleiner Hund", LMi: "Kleiner Löwe", CrA: "Südliche Krone", Mic: "Mikroskop", PsA: "Südlicher Fisch", Scl: "Bildhauer", Tri: "Dreieck", Mon: "Einhorn", Lyn: "Luchs", Lup: "Wolf" };

// Rektaszension und Deklination von J2000 nach B1875, Präzession nach IAU 1976
export function nachB1875(ra, dekl) {
  const t = (2405889.25855 - 2451545) / 36525, s = GRAD / 3600;
  const zeta = (2306.2181 * t + 0.30188 * t * t + 0.017998 * t ** 3) * s, z = (2306.2181 * t + 1.09468 * t * t + 0.018203 * t ** 3) * s, theta = (2004.3109 * t - 0.42665 * t * t - 0.041833 * t ** 3) * s;
  const a = ra * GRAD + zeta, d = dekl * GRAD;
  const x = Math.cos(theta) * Math.cos(d) * Math.cos(a) - Math.sin(theta) * Math.sin(d), y = Math.cos(d) * Math.sin(a), h = Math.sin(theta) * Math.cos(d) * Math.cos(a) + Math.cos(theta) * Math.sin(d);
  return [(((Math.atan2(y, x) + z) / GRAD) % 360 + 360) % 360, Math.asin(Math.max(-1, Math.min(1, h))) / GRAD];
}

// ra und dekl in Grad für J2000; deutscher Name, außerhalb von ±45° Deklination null
export function sternbild(ra, dekl) {
  const [a, d] = nachB1875(ra, dekl), { namen, ra: spalten, dekl: zeilen } = daten;
  if (Math.abs(d) > 44) return null;
  const i = spalten.filter((x) => x < a / 15).length, zeile = daten.zeilen[zeilen.filter((x) => x <= d).length];
  let nummer = 0;
  for (let k = 0; k < zeile.length && zeile[k] <= i; k += 2) nummer = zeile[k + 1];
  return NAMEN[namen[nummer]] ?? namen[nummer];
}
