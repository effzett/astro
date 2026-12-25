// Bedingungen für die Suche: was gemessen wird, wie schnell es sich höchstens ändert, wie es in der Adresse steht.
// Eine Bedingung ist { art, koerper: [ids], von, bis }; erfüllt, wenn der Messwert zwischen von und bis liegt.
import { KOERPER } from "./ephemeride.js";
import { gradtext } from "./listen.js";
import { spanne, winkelabstand } from "./suche.js";

const NR = Object.fromEntries(KOERPER.map((k) => [k.id, k.nr]));
const NAME = Object.fromEntries(KOERPER.map((k) => [k.id, k.name]));
const HIMMEL = ["sonne", "mond", "merkur", "venus", "mars", "jupiter", "saturn", "uranus", "neptun"];

// Höchste Geschwindigkeiten je Tag, über den ganzen Zeitraum der Daten gemessen, mit mindestens 5 % Aufschlag.
// Darauf beruht, dass die Suche beim Springen nichts auslässt; ein Test prüft Stichproben.
export const TEMPO = {
  himmel: { sonne: 1.1, mond: 16.2, merkur: 2.4, venus: 1.35, mars: 0.86, jupiter: 0.265, saturn: 0.147, uranus: 0.073, neptun: 0.046 }, // Grad
  sonne: { merkur: 6.9, venus: 1.75, erde: 1.1, mars: 0.7, jupiter: 0.101, saturn: 0.043, uranus: 0.0142, neptun: 0.0068 }, // Grad
  raum: { sonne: 0, mond: 0.0195, merkur: 0.0365, venus: 0.022, erde: 0.0188, mars: 0.0166, jupiter: 0.0086, saturn: 0.0066, uranus: 0.0045, neptun: 0.0035 }, // AE
};
const summe = (tempo) => (ids) => ids.reduce((s, id) => s + tempo[id], 0);
const zweiSchnellste = (ids) => ids.map((id) => TEMPO.himmel[id]).toSorted((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b);

const GRAD = Math.PI / 180;
function entfernung(a, b) {
  const xyz = ({ laenge, breite, abstand }) => [Math.cos(breite * GRAD) * Math.cos(laenge * GRAD), Math.cos(breite * GRAD) * Math.sin(laenge * GRAD), Math.sin(breite * GRAD)].map((x) => x * abstand);
  const [p, q] = [xyz(a), xyz(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

const komma = (x, stellen) => new Intl.NumberFormat("de-DE", { maximumFractionDigits: stellen }).format(x);
const paarname = (ids) => ids.map((id) => NAME[id]).join("–");
const aufzaehlung = (ids) => ids.map((id) => NAME[id]).join(", ").replace(/, ([^,]*)$/, " und $1");
const KM = 149597870.7;
// Unter 0,01 AE (Mond) in Kilometern
const strecke = (ae) => (ae < 0.01 ? `${komma(Math.round((ae * KM) / 100) * 100, 0)} km` : `${ae.toFixed(ae < 1 ? 4 : 3).replace(".", ",")} AE (${komma((ae * KM) / 1e6, 1)} Mio. km)`);

// wahl: Zahl der Körper (1, 2) oder "mehrere"; messe(ort, ids) bekommt eine Funktion ort(bezug, id)
export const ARTEN = {
  himmel: {
    titel: "Winkel am Himmel", wahl: 2, koerper: HIMMEL, einheit: "°", max: 180, vorgabe: { koerper: ["jupiter", "saturn"], von: 0, bis: 1 },
    hilfe: "Winkel zwischen zwei Himmelskörpern, von der Erde aus gesehen: 0° beieinander, 180° einander gegenüber.",
    tempo: summe(TEMPO.himmel), messe: (ort, [a, b]) => winkelabstand(ort("himmel", a), ort("himmel", b)),
    name: (ids) => `${paarname(ids)} am Himmel`, text: gradtext,
  },
  gruppe: {
    titel: "Gruppe am Himmel", wahl: "mehrere", mindestens: 2, koerper: HIMMEL, einheit: "°", max: 360, vorgabe: { koerper: ["merkur", "venus", "mars", "jupiter", "saturn"], von: 0, bis: 15 },
    hilfe: "Kleinster Bogen der Ekliptik, der alle gewählten Himmelskörper enthält, von der Erde aus gesehen.",
    tempo: zweiSchnellste, messe: (ort, ids) => spanne(ids.map((id) => ort("himmel", id).laenge)),
    name: (ids) => `Spanne von ${aufzaehlung(ids)}`, text: gradtext,
  },
  laenge: {
    titel: "Ort in der Ekliptik", wahl: 1, koerper: HIMMEL, einheit: "°", max: 360, kreis: true, vorgabe: { koerper: ["jupiter"], von: 290, bis: 300 },
    hilfe: "Ekliptikale Länge von der Erde aus, gezählt vom Frühlingspunkt des jeweiligen Datums. Über 0° hinweg geht es auch, etwa von 350 bis 10.",
    tempo: summe(TEMPO.himmel), messe: (ort, [a]) => ort("himmel", a).laenge,
    name: (ids) => `Länge von ${NAME[ids[0]]}`, text: (x) => x.toFixed(2).replace(".", ",") + "°",
  },
  sonnenabstand: {
    titel: "Abstand von der Sonne am Himmel", wahl: "mehrere", mindestens: 1, koerper: HIMMEL.slice(1), einheit: "°", max: 180, vorgabe: { koerper: ["jupiter", "saturn"], von: 20, bis: 180 },
    hilfe: "Winkel zur Sonne; bei mehreren Himmelskörpern zählt der, der ihr am nächsten steht. Mit einem Mindestwert fallen Treffer weg, die im Sonnenlicht untergehen.",
    tempo: (ids) => Math.max(...ids.map((id) => TEMPO.himmel[id])) + TEMPO.himmel.sonne,
    messe: (ort, ids) => Math.min(...ids.map((id) => winkelabstand(ort("himmel", id), ort("himmel", "sonne")))),
    name: (ids) => `Sonnenabstand von ${aufzaehlung(ids)}`, text: gradtext,
  },
  sonne: {
    titel: "Winkel um die Sonne", wahl: 2, koerper: Object.keys(TEMPO.sonne), einheit: "°", max: 180, vorgabe: { koerper: ["erde", "mars"], von: 0, bis: 1 },
    hilfe: "Winkel zwischen zwei Planeten, von der Sonne aus gesehen: 0° in derselben Richtung, 180° einander gegenüber.",
    tempo: summe(TEMPO.sonne), messe: (ort, [a, b]) => winkelabstand(ort("sonne", a), ort("sonne", b)),
    name: (ids) => `${paarname(ids)} um die Sonne`, text: gradtext,
  },
  raum: {
    titel: "Entfernung im Raum", wahl: 2, koerper: KOERPER.map((k) => k.id), einheit: "AE", max: Infinity, vorgabe: { koerper: ["erde", "mars"], von: 0, bis: 0.38 },
    hilfe: "Entfernung in Astronomischen Einheiten; 1 AE sind rund 149,6 Millionen Kilometer.",
    tempo: (ids) => (ids.includes("erde") && ids.includes("mond") ? 0.0007 : summe(TEMPO.raum)(ids)),
    messe: (ort, ids) => {
      const ohneErde = ids.filter((id) => id !== "erde");
      return ohneErde.length === 1 ? ort("raum", ohneErde[0]).abstand : entfernung(ort("raum", ids[0]), ort("raum", ids[1]));
    },
    name: (ids) => `Entfernung ${paarname(ids)}`, text: strecke,
  },
};
export const HOECHSTENS = 4;

// Wirft bei einer unbrauchbaren Bedingung einen Fehler mit verständlichem Text.
export function pruefe({ art, koerper, von, bis }) {
  const a = ARTEN[art];
  if (!a || !koerper.every((id) => a.koerper.includes(id))) throw new RangeError("Diese Bedingung gibt es nicht.");
  if (new Set(koerper).size !== koerper.length) throw new RangeError(`${a.titel}: Bitte zwei verschiedene Himmelskörper wählen.`);
  if (a.wahl === "mehrere" ? koerper.length < a.mindestens : koerper.length !== a.wahl)
    throw new RangeError(`${a.titel}: Bitte mindestens ${a.mindestens === 2 || a.wahl === 2 ? "zwei Himmelskörper" : "einen Himmelskörper"} wählen.`);
  if (![von, bis].every((x) => typeof x === "number" && x >= 0) || (Number.isFinite(a.max) && Math.max(von, bis) > a.max))
    throw new RangeError(`${a.titel}: Bitte zwei Zahlen ${Number.isFinite(a.max) ? `von 0 bis ${a.max}` : "ab 0"} eingeben.`);
  if (a.kreis ? von % 360 === bis % 360 : von >= bis)
    throw new RangeError(a.kreis ? `${a.titel}: Anfang und Ende sind gleich.` : `${a.titel}: Der erste Wert muss kleiner sein als der zweite.`);
}

export const bedingungstext = ({ art, koerper, von, bis }) => {
  const a = ARTEN[art], e = a.einheit === "°" ? "°" : " " + a.einheit;
  const [v, b] = [von, bis].map((x) => komma(x, 6));
  const name = a.name(koerper);
  if (a.kreis) return `${name} von ${v}${e} bis ${b}${e}`;
  if (von <= 0) return `${name} bis ${b}${e}`;
  return bis >= a.max ? `${name} ab ${v}${e}` : `${name} von ${v}${e} bis ${b}${e}`;
};
export const kurzname = ({ art, koerper }) => ARTEN[art].name(koerper);
export const werttext = ({ art }, wert) => ARTEN[art].text(wert);

// Adresse: b=himmel:jupiter,saturn:0:1&b=…&von=1900&bis=2100, Jahre astronomisch
export const schreibeSuche = ({ bedingungen, von, bis }) =>
  [...bedingungen.map((b) => `b=${b.art}:${b.koerper.join(",")}:${b.von}:${b.bis}`), `von=${von}`, `bis=${bis}`].join("&");

export function liesSuche(hash) {
  const teile = new URLSearchParams(hash.replace(/^#/, ""));
  const bedingungen = teile.getAll("b").slice(0, HOECHSTENS).map((text) => {
    const [art, koerper = "", von = "", bis = ""] = text.split(":");
    return { art, koerper: koerper.split(",").filter(Boolean), von: von === "" ? NaN : Number(von), bis: bis === "" ? NaN : Number(bis) };
  });
  const [von, bis] = ["von", "bis"].map((n) => (/^-?\d{1,5}$/.test(teile.get(n) ?? "") ? Number(teile.get(n)) : null));
  if (!bedingungen.length || von === null || bis === null || von > bis) return null;
  try {
    bedingungen.forEach(pruefe);
  } catch {
    return null;
  }
  return { bedingungen, von, bis };
}

// Himmelskörper, die auf der Karte wegbleiben können. Sonne und Erde bleiben immer.
export const unbeteiligt = (bedingungen) =>
  KOERPER.map((k) => k.id).filter((id) => id !== "sonne" && id !== "erde" && !bedingungen.some((b) => b.koerper.includes(id)));

// Misst alle Bedingungen zu einem Zeitpunkt. sprung: So viele Tage lang ändert sich am Ergebnis sicher nichts.
export function erstelleMessung(eph, bedingungen) {
  let zeit = NaN, orte = {};
  const ort = (bezug, id) => (orte[bezug + id] ??= eph.ort[bezug](zeit, NR[id]));
  const stelle = (jd) => { if (jd !== zeit) { zeit = jd; orte = {}; } };
  const teile = bedingungen.map(({ art, koerper, von, bis }) => {
    const a = ARTEN[art];
    const breite = (((bis - von) % 360) + 360) % 360, mitte = von + breite / 2;
    // Wie weit der Wert außerhalb liegt; negativ: wie viel Platz bis zum Rand bleibt
    const aussen = a.kreis ? (w) => Math.abs(((((w - mitte) % 360) + 540) % 360) - 180) - breite / 2
      : (w) => Math.max(von > 0 ? von - w : -Infinity, bis < a.max ? w - bis : -Infinity);
    return { messe: () => a.messe(ort, koerper), aussen, tempo: a.tempo(koerper) };
  });
  // Langsame zuerst: Sie erlauben die weitesten Sprünge.
  const folge = teile.toSorted((a, b) => a.tempo - b.tempo);

  // Wie gut die erste Bedingung erfüllt ist, klein ist besser: Reicht der Bereich bis 0, zählt der kleinste Wert,
  // reicht er bis zum Höchstwert, der größte, sonst die Nähe zur Mitte.
  const [erste] = bedingungen, { kreis, max } = ARTEN[erste.art];
  const guete = kreis ? teile[0].aussen : erste.von <= 0 ? (w) => w : erste.bis >= max ? (w) => -w : (w) => Math.abs(w - (erste.von + erste.bis) / 2);

  return {
    schau(jd) {
      stelle(jd);
      let weg = 0, platz = Infinity;
      for (const t of folge) {
        const d = t.aussen(t.messe());
        if (d > 0) {
          weg = Math.max(weg, d / t.tempo);
          if (weg > 5) break; // weit genug, die schnelleren Bedingungen sparen
        } else platz = Math.min(platz, -d / t.tempo);
      }
      return weg > 0 ? { erfuellt: false, sprung: weg } : { erfuellt: true, sprung: platz };
    },
    guete(jd) { stelle(jd); return guete(teile[0].messe()); },
    werte(jd) { stelle(jd); return teile.map((t) => t.messe()); },
    // Abstand der Stichproben innerhalb eines Treffers
    takt: Math.min(4, Math.max(0.1, 2 / teile[0].tempo)),
  };
}
