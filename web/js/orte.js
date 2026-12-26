// Orte auf der Erde: mitgelieferte Städte und Schreibweise in der Adresse. Suche und nächster Ort: ortsverzeichnis.js
export const VORGABE = { breite: 52.371, laenge: 9.733 }; // Hannover

export const landname = (() => {
  const namen = new Intl.DisplayNames(["de"], { type: "region" });
  return (land) => (land ? namen.of(land) : "");
})();

// orte: Städte zur Auswahl, nach Größe sortiert. zoneBei(ort): Zeitzone des nächsten von rund 7000 bekannten Orten;
// nahe an Grenzen kann das die des Nachbarlands sein.
export function deute({ zonen, punkte, orte }) {
  return {
    orte: orte.map(([name, land, breite, laenge, zone, groesse = 60]) => ({ name, groesse, breite, laenge, zone: zonen[zone], titel: land ? `${name}, ${landname(land)}` : name })),
    zoneBei(ort) {
      let zone = 0, km = Infinity;
      for (let i = 0; i < punkte.length; i += 3) {
        const d = kilometer(ort, { breite: punkte[i] / 10, laenge: punkte[i + 1] / 10 });
        if (d < km) { km = d; zone = punkte[i + 2]; }
      }
      return zonen[zone];
    },
  };
}

export async function ladeOrte() {
  const antwort = await fetch(new URL("../karte/orte.json", import.meta.url));
  if (!antwort.ok) throw new Error(`Die Liste der Orte ließ sich nicht laden (HTTP ${antwort.status}).`);
  return deute(await antwort.json());
}

const GRAD = Math.PI / 180;
export function kilometer(a, b) {
  const s = Math.sin(((a.breite - b.breite) * GRAD) / 2) ** 2 + Math.cos(a.breite * GRAD) * Math.cos(b.breite * GRAD) * Math.sin(((a.laenge - b.laenge) * GRAD) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(s)));
}

const zahl = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });
export const koordinaten = ({ breite, laenge }) =>
  `${zahl.format(Math.abs(breite))}° ${breite < 0 ? "S" : "N"}, ${zahl.format(Math.abs(laenge))}° ${laenge < 0 ? "W" : "O"}`;

export function liesOrt(text) {
  const m = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(text ?? "");
  const ort = m && { breite: Number(m[1]), laenge: Number(m[2]) };
  return ort && Math.abs(ort.breite) <= 90 && Math.abs(ort.laenge) <= 180 ? ort : null;
}
export const schreibeOrt = ({ breite, laenge }) => `${+breite.toFixed(3)},${+laenge.toFixed(3)}`;
