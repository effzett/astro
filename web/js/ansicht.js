// Zeichnet die beiden Bilder als SVG: Draufsicht auf die Ekliptik und Tierkreisband.
import { bahnpunkte, kartesisch } from "./bahn.js";
import { platziere, verteile } from "./beschriftung.js";

const GRAD = Math.PI / 180;
const n = (x) => x.toFixed(1);
const RADIEN = { sonne: 8, mond: 5, merkur: 4, venus: 5.5, erde: 5.5, mars: 4.5, jupiter: 8.5, saturn: 7.5, uranus: 6.5, neptun: 6.5 };
const RING = 5; // Abstand zwischen Scheibe und Ring um den gewählten Körper
const MARKEN = { 0: "0° Frühlingspunkt", 90: "90°", 180: "180° Herbstpunkt", 270: "270°" };

const messen = document.createElement("canvas").getContext("2d");
const textbreite = (text, svg) => {
  messen.font = getComputedStyle(svg).font;
  return messen.measureText(text).width;
};
const scheibe = (k, x, y, r = RADIEN[k.id]) =>
  (k.id === "saturn" ? `<ellipse class="ring" cx="${n(x)}" cy="${n(y)}" rx="${n(r * 1.75)}" ry="${n(r * 0.55)}" transform="rotate(-20 ${n(x)} ${n(y)})"/>` : "") +
  `<circle class="koerper ${k.id}" cx="${n(x)}" cy="${n(y)}" r="${r}"/>`;

// Abstand in AE -> Anteil des Bildradius
export const MASSSTAEBE = {
  gestaucht: { f: (r) => Math.sqrt(r / 30.4), max: 30.4 },
  echt: { f: (r) => r / 30.4, max: 30.4 },
  innen: { f: (r) => r / 1.7, max: 1.7 },
};

// gewaehlt: Kennung des Körpers, der einen Ring bekommt. Zurück kommen die Stellen, an denen Scheiben und Namen stehen.
export function zeichneDraufsicht(svg, staende, massstab, gewaehlt = null) {
  const seite = svg.clientWidth, m = seite / 2;
  if (!seite) return []; // noch nicht im Bild
  const aussen = m - 30, feld = aussen - 14;
  const { f, max } = MASSSTAEBE[massstab];
  svg.setAttribute("viewBox", `${-m} ${-m} ${seite} ${seite}`);
  const ort = ([x, y]) => {
    const r = Math.hypot(x, y), s = r ? (f(r) * feld) / r : 0;
    return [x * s, -y * s];
  };

  let bild = `<circle class="skala" r="${n(aussen)}"/>`;
  let striche = "";
  for (let g = 0; g < 360; g += 5) {
    const c = Math.cos(g * GRAD), s = -Math.sin(g * GRAD), t = aussen - (g % 30 ? 4 : 10);
    striche += `M${n(c * aussen)} ${n(s * aussen)}L${n(c * t)} ${n(s * t)}`;
    if (g % 30 === 0)
      bild += `<text class="grad" x="${n(c * (aussen + 13))}" y="${n(s * (aussen + 13))}">${g}°</text>`;
  }
  bild += `<path class="skala" d="${striche}"/>`;

  const punkte = staende.filter(({ k }) => k.id === "sonne").map(({ k }) => ({ k, x: 0, y: 0 }));
  for (const { k, helio, bahn } of staende) {
    if (!k.bahn) continue;
    if (helio.abstand <= max) {
      let oben = "", unten = "", vorher = null, stift = null;
      for (const p of bahnpunkte(helio, bahn, k.schwerpunkt)) {
        const [x, y] = ort(p);
        // Die Erdbahn ist die Ekliptik; dort wäre das Vorzeichen nur Rauschen.
        const lage = k.id === "erde" || p[2] >= 0;
        if (vorher) {
          const stueck = (lage === stift ? "" : `M${vorher}`) + `L${n(x)} ${n(y)}`;
          if (lage) oben += stueck; else unten += stueck;
          stift = lage;
        }
        vorher = `${n(x)} ${n(y)}`;
      }
      bild += `<path class="bahn" d="${oben}"/><path class="bahn unten" d="${unten}"/>`;
      const [x, y] = ort(kartesisch(helio));
      punkte.push({ k, x, y });
    } else {
      // außerhalb des Ausschnitts: nur die Richtung am Rand
      punkte.push({ k, x: Math.cos(helio.laenge * GRAD) * feld, y: -Math.sin(helio.laenge * GRAD) * feld, rand: true });
    }
  }
  const masse = punkte.map((p) => ({ x: p.x, y: p.y, r: p.rand ? 3 : RADIEN[p.k.id], breite: textbreite(p.k.name, svg) }));
  // Die Namen halten auch vom Ring um den gewählten Körper Abstand.
  const markiert = punkte.findIndex((p) => p.k.id === gewaehlt);
  const namen = platziere(masse.map((p, i) => (i === markiert ? { ...p, r: p.r + RING + 1 } : p)), 15, m);
  for (const p of punkte)
    bild += p.rand ? `<circle class="richtung ${p.k.id}" cx="${n(p.x)}" cy="${n(p.y)}" r="3"/>` : scheibe(p.k, p.x, p.y);
  punkte.forEach((p, i) => { bild += `<text class="name" x="${n(namen[i].x)}" y="${n(namen[i].y)}">${p.k.name}</text>`; });
  if (markiert >= 0) bild += `<circle class="gewaehlt" cx="${n(masse[markiert].x)}" cy="${n(masse[markiert].y)}" r="${masse[markiert].r + RING}"/>`;
  svg.innerHTML = bild;
  return masse.map(({ x, y, r, breite }, i) => ({ id: punkte[i].k.id, x, y, r, name: { ...namen[i], b: breite, h: 15 } }));
}

// Band ±10° um die Ekliptik, wie am Nordhimmel gesehen: Länge wächst nach links.
export function zeichneBand(svg, staende) {
  if (!svg.clientWidth) return;
  const breite = svg.clientWidth, proGrad = breite / 360, halb = 10 * proGrad;
  const koerper = staende.filter((s) => s.geo);
  const breiten = koerper.map((s) => textbreite(s.k.name, svg) + 8);
  const zweizeilig = breiten.reduce((a, b) => a + b, 0) > breite;
  const oben = 44, mitte = oben + halb, unten = mitte + halb;
  const hoehe = unten + (zweizeilig ? 66 : 24);
  svg.setAttribute("viewBox", `0 0 ${breite} ${n(hoehe)}`);
  svg.style.height = `${n(hoehe)}px`;

  let bild = `<rect class="feld" y="${n(oben)}" width="${breite}" height="${n(2 * halb)}"/>`;
  let striche = "";
  for (let g = 30; g < 360; g += 30) striche += `M${n(breite - g * proGrad)} ${n(oben)}v${n(2 * halb)}`;
  bild += `<path class="skala" d="${striche}"/><path class="ekliptik" d="M0 ${n(mitte)}H${breite}"/>`;
  for (const [g, text] of Object.entries(MARKEN)) {
    const x = breite - g * proGrad;
    bild += `<text class="grad" x="${n(x)}" y="${n(hoehe - 8)}" text-anchor="${g === "0" ? "end" : "middle"}">${breite < 600 ? g + "°" : text}</text>`;
  }

  const orte = koerper.map((s) => ({ s, x: breite - s.geo.laenge * proGrad, y: mitte - s.geo.breite * proGrad }));
  const folge = orte.map((_, i) => i).sort((a, b) => orte[a].x - orte[b].x);
  const zeilen = zweizeilig ? [folge.filter((_, i) => i % 2 === 0), folge.filter((_, i) => i % 2)] : [folge];
  zeilen.forEach((zeile, z) => {
    const xs = verteile(zeile.map((i) => orte[i].x), zeile.map((i) => breiten[i]), breite);
    zeile.forEach((i, j) => {
      const { x, y, s } = orte[i];
      const [ende, text] = z ? [unten + 18, unten + 26] : [oben - 18, oben - 27];
      bild += `<path class="faden" d="M${n(x)} ${n(y)}L${n(x)} ${n(z ? unten + 3 : oben - 3)}L${n(xs[j])} ${n(ende)}"/>` +
        `<text class="name" text-anchor="middle" x="${n(xs[j])}" y="${n(text)}">${s.k.name}</text>`;
    });
  });
  const mass = Math.min(1, Math.max(0.6, breite / 900));
  for (const { s, x, y } of orte) bild += scheibe(s.k, x, y, +(RADIEN[s.k.id] * mass).toFixed(1));
  svg.innerHTML = bild;
}
