// Fertige Listen von Begegnungen: welche es gibt, wie die Auswahl in der Adresse steht, filtern und blättern.
// Zeile einer Datei in listen/: [jahr, monat, tag, stunde, grad], Jahre astronomisch, Zeit in TT, nach Datum sortiert.
export const LISTEN = {
  "jupiter-saturn": {
    titel: "Jupiter bei Saturn", mass: "Abstand", schwellen: [3, 1, 0.5, 0.1], vorgabe: 1,
    ohne: ["mond", "merkur", "venus", "mars", "uranus", "neptun"],
    erklaerung: "Zeitpunkte, zu denen der Winkel zwischen Jupiter und Saturn am Himmel am kleinsten ist. Werden die Planeten dabei rückläufig, begegnen sie sich bis zu dreimal kurz nacheinander.",
  },
  "fuenf-planeten": {
    titel: "Merkur bis Saturn", mass: "Spanne", schwellen: [30, 20, 15, 10, 5], vorgabe: 15,
    ohne: ["mond", "uranus", "neptun"],
    erklaerung: "Zeitpunkte, zu denen Merkur, Venus, Mars, Jupiter und Saturn am engsten beisammenstehen. Die Spanne ist der kleinste Bogen der Ekliptik, der alle fünf enthält.",
  },
};
export const SEITENLAENGE = 50;

const ganz = (text) => (/^-?\d{1,5}$/.test(text ?? "") ? Number(text) : null);

// Auswahl aus der Adresse, null ohne gültige Liste. Unbekannte Werte fallen auf die Vorgabe zurück.
export function liesWahl(hash) {
  const teile = new URLSearchParams(hash.replace(/^#/, ""));
  const liste = teile.get("liste");
  if (!Object.hasOwn(LISTEN, liste)) return null;
  const { schwellen, vorgabe } = LISTEN[liste];
  const unter = Number(teile.get("unter"));
  return {
    liste,
    unter: schwellen.includes(unter) ? unter : vorgabe,
    von: ganz(teile.get("von")),
    bis: ganz(teile.get("bis")),
    sort: teile.get("sort") === "datum" ? "datum" : "enge",
    zeige: Math.max(SEITENLAENGE, ganz(teile.get("zeige")) ?? 0),
  };
}

export const schreibeWahl = ({ liste, unter, von, bis, sort, zeige }) => `liste=${liste}` +
  (unter === LISTEN[liste].vorgabe ? "" : `&unter=${unter}`) +
  (von === null ? "" : `&von=${von}`) + (bis === null ? "" : `&bis=${bis}`) +
  (sort === "datum" ? "&sort=datum" : "") + (zeige > SEITENLAENGE ? `&zeige=${zeige}` : "");

export async function ladeListe(liste) {
  const antwort = await fetch(new URL(`../listen/${liste}.json`, import.meta.url));
  if (!antwort.ok) throw new Error(`Die Liste „${LISTEN[liste].titel}“ ließ sich nicht laden (HTTP ${antwort.status}).`);
  return antwort.json();
}

export const filtere = (zeilen, { unter, von, bis }) =>
  zeilen.filter(([jahr, , , , grad]) => grad < unter && (von === null || jahr >= von) && (bis === null || jahr <= bis));

// Reihenfolge der Tage als Zahl, auch für negative Jahre
const tagzahl = (jahr, monat, tag) => jahr * 10000 + monat * 100 + tag;

// Zeilen vor, an und nach einem Tag; platz zählt ab 1 und gilt für "genau"
export function nachbarn(zeilen, { jahr, monat, tag }) {
  const heute = tagzahl(jahr, monat, tag);
  let i = zeilen.findIndex((z) => tagzahl(...z) >= heute);
  if (i < 0) i = zeilen.length;
  const trifft = i < zeilen.length && tagzahl(...zeilen[i]) === heute;
  return { vorige: zeilen[i - 1], genau: trifft ? zeilen[i] : undefined, naechste: zeilen[trifft ? i + 1 : i], platz: i + 1 };
}

const zahl = (stellen) => new Intl.NumberFormat("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
const zwei = zahl(2), eine = zahl(1);
// Unter 1° in Bogenminuten, sonst in Grad
export const gradtext = (grad) => (grad >= 1 ? zwei.format(grad) + "°" : grad * 60 < 0.1 ? "unter 0,1′" : eine.format(grad * 60) + "′");
export const schwelle = (grad) => `${String(grad).replace(".", ",")}°`;
