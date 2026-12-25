// Sucht in einem Zeitraum nach engen Begegnungen. Läuft im Werkzeug für die Listen, in den Tests und im Browser.
import { tagesbeginn } from "./kalender.js";

const GRAD = Math.PI / 180;
export const winkelabstand = (a, b) => {
  const s = Math.sin(((a.breite - b.breite) * GRAD) / 2) ** 2 +
    Math.cos(a.breite * GRAD) * Math.cos(b.breite * GRAD) * Math.sin(((a.laenge - b.laenge) * GRAD) / 2) ** 2;
  return (2 * Math.asin(Math.min(1, Math.sqrt(s)))) / GRAD;
};

// Kleinster Bogen, der alle Längen enthält: 360° minus die größte Lücke
export function spanne(laengen) {
  const l = laengen.toSorted((a, b) => a - b);
  let luecke = l[0] + 360 - l.at(-1);
  for (let i = 1; i < l.length; i++) luecke = Math.max(luecke, l[i] - l[i - 1]);
  return 360 - luecke;
}

// Alle Minima von f unter der Grenze, auf rund eine Minute genau. Zwei Minima müssen weiter
// auseinanderliegen als zwei Schritte.
export function minima(f, von, bis, schritt, grenze) {
  const treffer = [];
  let a = f(von), b = f(von + schritt);
  for (let jd = von + 2 * schritt; jd <= bis; jd += schritt) {
    const c = f(jd);
    if (b <= a && b < c) {
      let l = jd - 2 * schritt, r = jd;
      while (r - l > 0.001) {
        const m = l + (r - l) / 3, n = r - (r - l) / 3;
        if (f(m) < f(n)) r = n; else l = m;
      }
      const jdMin = (l + r) / 2, wert = f(jdMin);
      if (wert < grenze) treffer.push({ jd: jdMin, wert });
    }
    a = b;
    b = c;
  }
  return treffer;
}

export const jupiterSaturn = (eph, von, bis, grenze = 3) =>
  minima((jd) => winkelabstand(eph.ort.himmel(jd, 5), eph.ort.himmel(jd, 6)), von, bis, 4, grenze);

// Merkur bis Saturn: je Gruppe der engste Zeitpunkt. Lücken bis 60 Tage gehören zur selben Gruppe.
export function fuenfPlaneten(eph, von, bis, grenze = 30) {
  const laenge = (jd, nr) => eph.ort.himmel(jd, nr).laenge;
  const f = (jd) => spanne([2, 3, 4, 5, 6].map((nr) => laenge(jd, nr)));
  const gruppen = [];
  for (let jd = von; jd <= bis; jd++) {
    // Stehen Jupiter und Saturn weit auseinander, ändert sich das in 20 Tagen um weniger als 5°.
    if (spanne([laenge(jd, 5), laenge(jd, 6)]) > grenze + 5) { jd += 19; continue; }
    const wert = f(jd);
    if (wert >= grenze) continue;
    const letzte = gruppen.at(-1);
    if (!letzte || jd - letzte.ende > 60) gruppen.push({ jd, wert, ende: jd });
    else {
      letzte.ende = jd;
      if (wert < letzte.wert) Object.assign(letzte, { jd, wert });
    }
  }
  return gruppen.map((g) => {
    // Die Spanne hat am Minimum einen Knick, deshalb zwei Raster statt einer Kurvenanpassung.
    let best = g;
    for (const schritt of [0.01, 0.0002]) {
      const mitte = best.jd;
      for (let i = -100; i <= 100; i++) {
        const jd = mitte + i * schritt;
        if (jd < von || jd > bis) continue;
        const wert = f(jd);
        if (wert < best.wert) best = { jd, wert };
      }
    }
    return { jd: best.jd, wert: best.wert };
  });
}

// Angezeigt wird die angebrochene Stunde. Runden würde 23.50 Uhr dem falschen Tag zuschlagen.
export const anzeigestunde = (jd) => Math.floor((jd - tagesbeginn(jd)) * 24);

// Zeile einer Liste: [jahr, monat, tag, stunde, grad]
export function alsZeile(datumAusJd, { jd, wert }) {
  const d = datumAusJd(tagesbeginn(jd));
  return [d.jahr, d.monat, d.tag, anzeigestunde(jd), +wert.toFixed(5)];
}
