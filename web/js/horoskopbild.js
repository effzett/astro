// Horoskopkreis als SVG. Der Aszendent liegt links, der Tierkreis läuft gegen den Uhrzeigersinn.
import { verteile } from "./beschriftung.js";

// Zeichen als Striche in einem Feld von −10 bis 10, damit sie auf jedem Gerät und im Druck gleich aussehen
const kreis = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
export const TIERKREIS = [
  "M0 8V-2C0 -8 -3 -9 -5 -9C-8 -9 -9 -6 -7 -4M0 -2C0 -8 3 -9 5 -9C8 -9 9 -6 7 -4",
  `${kreis(0, 3, 5)}M-7 -8C-5 -3 -3 -2 0 -2C3 -2 5 -3 7 -8`,
  "M-7 -8C-3 -6 3 -6 7 -8M-7 8C-3 6 3 6 7 8M-3 -6.6V6.6M3 -6.6V6.6",
  `${kreis(-5, -2, 2.6)}${kreis(5, 2, 2.6)}M-7.4 -3C-6 -8 3 -8 8 -4M7.4 3C6 8 -3 8 -8 4`,
  `${kreis(-4.5, 3, 2.8)}M-2.2 1.4C-6 -5 -3 -9 1 -9C6 -9 6 -4 4 0C2 4 2 8 5 8C7 8 8 7 8 5`,
  "M-9 -6C-7 -8 -6 -6 -6 -4V6M-6 -4C-5 -8 -2 -8 -2 -4V6M-2 -4C-1 -8 2 -8 2 -4V4C2 7 4 8 6 9M2 -2C5 -6 9 -3 7 1C6 4 2 6 -1 8.5",
  "M-8 7H8M-8 3H-3C-6 0 -6 -7 0 -7C6 -7 6 0 3 3H8",
  "M-9 -6C-7 -8 -6 -6 -6 -4V6M-6 -4C-5 -8 -2 -8 -2 -4V6M-2 -4C-1 -8 2 -8 2 -4V5C2 8 5 8 8.5 5M5 4.6L8.8 4.6L8.8 8.4",
  "M-7 7L7 -7M1 -7H7V-1M-5 -1L1 5",
  "M-8 -7C-5 -7 -4 -4 -4 0V5M-4 -1C-3 -7 2 -8 2 -2V4C2 8 -1 9 -2 8M2 3C2 0 8 0 8 3.5C8 7 3 7 2 3",
  "M-9 -1L-5 -5L-2 -1L2 -5L5 -1L9 -5M-9 6L-5 2L-2 6L2 2L5 6L9 2",
  "M-6 -8C-2 -4 -2 4 -6 8M6 -8C2 -4 2 4 6 8M-7 0H7",
];
export const PLANETENZEICHEN = {
  sonne: `${kreis(0, 0, 7)}${kreis(0, 0, 0.8)}`, mond: "M3 -8A8 8 0 1 0 3 8A10 10 0 0 1 3 -8z", merkur: `${kreis(0, -1, 4)}M-4 -9C-3 -5 3 -5 4 -9M0 3V10M-3.5 6.5H3.5`,
  venus: `${kreis(0, -4, 5)}M0 1V10M-4 5.5H4`, mars: `${kreis(-2, 2, 5.5)}M2 -2L8 -8M3 -8H8V-3`, jupiter: "M-7 -5C-6 -10 1 -9 0 -3C-1 1 -5 3 -7 4H7M4 -8V9",
  saturn: "M-3 -9V5M-6 -6H1M-3 -1C0 -5 6 -3 5 1C4 4 2 5 3 8C4 9 6 9 6 7", uranus: `${kreis(0, 7, 2.5)}M-6 -9V1M6 -9V1M-6 -4H6M0 -9V4.5`,
  neptun: "M-6 -8V-5C-6 3 6 3 6 -5V-8M0 -9V9M-4 5H4", pluto: "M-4 9V-9H1C7 -9 7 0 1 0H-4M-4 9H5", knoten: "M-6 8C-3 8 -3 3 -5 0C-8 -6 -4 -9 0 -9C4 -9 8 -6 5 0C3 3 3 8 6 8",
};
const zeichen = (d, x, y, groesse, klasse) => `<path class="glyphe ${klasse}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(groesse / 20).toFixed(3)})" d="${d}"/>`;
// Kleines Zeichen für Tabellen und Texte
export function symbol(d, klasse = "") {
  const e = document.createElement("span");
  e.className = "symbol";
  e.innerHTML = `<svg viewBox="-11 -11 22 22" aria-hidden="true"><path class="glyphe ${klasse}" d="${d}"/></svg>`;
  return e;
}

// h aus horoskop.js; ohne Aszendent liegt 0° Widder links
export function zeichneHoroskop(svg, h) {
  const seite = svg.clientWidth, m = seite / 2;
  if (!seite) return;
  svg.setAttribute("viewBox", `${-m} ${-m} ${seite} ${seite}`);
  const klein = seite < 480, aussen = m - 24, ring = aussen * 0.86, innen = aussen * 0.52, hausring = aussen * 0.6, start = h.ac ?? 0, n = (x) => x.toFixed(1);
  const ort = (laenge, r) => { const w = ((180 + laenge - start) * Math.PI) / 180; return [r * Math.cos(w), -r * Math.sin(w)]; };
  const strich = (laenge, a, b) => { const p = ort(laenge, a), q = ort(laenge, b); return `M${n(p[0])} ${n(p[1])}L${n(q[0])} ${n(q[1])}`; };
  let bild = "";
  for (let i = 0; i < 12; i++) {
    const a = ort(i * 30, aussen), b = ort(i * 30 + 30, aussen), c = ort(i * 30 + 30, ring), d = ort(i * 30, ring), g = ort(i * 30 + 15, (aussen + ring) / 2);
    bild += `<path class="element${i % 4}" d="M${n(a[0])} ${n(a[1])}A${n(aussen)} ${n(aussen)} 0 0 0 ${n(b[0])} ${n(b[1])}L${n(c[0])} ${n(c[1])}A${n(ring)} ${n(ring)} 0 0 1 ${n(d[0])} ${n(d[1])}z"/>` + zeichen(TIERKREIS[i], g[0], g[1], aussen * 0.085, "tierkreis");
  }
  let striche = "";
  for (let g = 0; g < 360; g += 5) striche += strich(g, ring, ring - (g % 10 ? 3 : 6));
  bild += `<circle class="radfeld" r="${n(ring)}"/><path class="skala" d="${striche}"/>`;
  if (h.spitzen) {
    bild += `<path class="skala" d="${h.spitzen.map((s) => strich(s, ring, innen)).join("")}"/><circle class="skala" r="${n(hausring)}"/>`;
    h.spitzen.forEach((s, i) => {
      const breit = (h.spitzen[(i + 1) % 12] - s + 360) % 360, [x, y] = ort(s + breit / 2, (innen + hausring) / 2);
      bild += `<text class="grad" text-anchor="middle" x="${n(x)}" y="${n(y)}">${i + 1}</text>`;
    });
    for (const [wert, name] of [[h.ac, "AC"], [h.mc, "MC"], [h.ac + 180, "DC"], [h.mc + 180, "IC"]]) {
      const [x, y] = ort(wert, aussen + 14);
      bild += `<path class="achse" d="${strich(wert, aussen + 4, aussen)}${strich(wert, ring, innen)}"/><text class="name" text-anchor="middle" x="${n(x)}" y="${n(y)}">${name}</text>`;
    }
  }
  bild += `<circle class="radmitte" r="${n(innen)}"/>`;
  for (const { a, b, art } of h.aspekte) {
    if (art.id === "konjunktion") continue;
    const p = ort(a.laenge, innen), q = ort(b.laenge, innen);
    bild += `<path class="aspekt ${art.id}" d="M${n(p[0])} ${n(p[1])}L${n(q[0])} ${n(q[1])}"/>`;
  }
  // Enge Gruppen rücken auseinander; ein Strich am Ring zeigt den wahren Ort. Geschnitten wird der Kreis in der größten Lücke.
  const folge = h.planeten.toSorted((x, y) => x.laenge - y.laenge), luecken = folge.map((p, i) => (folge[(i + 1) % folge.length].laenge - p.laenge + 360) % 360);
  const erster = (luecken.indexOf(Math.max(...luecken)) + 1) % folge.length, schnitt = folge[erster].laenge - Math.max(...luecken) / 2;
  const breite = klein ? 13 : 10.5, xs = verteile(folge.map((p) => (p.laenge - schnitt + 360) % 360), folge.map(() => breite), 360);
  const mitte = (ring + hausring) / 2, gross = aussen * (klein ? 0.1 : 0.085);
  folge.forEach((p, i) => {
    const l = xs[i] + schnitt, [x, y] = ort(l, mitte + gross * 0.32), [tx, ty] = ort(l, mitte - gross * 0.75), a = ort(p.laenge, ring - 7), b = ort(l, mitte + gross * 0.95);
    bild += `<path class="faden" d="${strich(p.laenge, ring, ring - 7)}M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}"/><circle class="aspektpunkt" cx="${n(ort(p.laenge, innen)[0])}" cy="${n(ort(p.laenge, innen)[1])}" r="2"/>` + zeichen(PLANETENZEICHEN[p.id], x, y, gross, "planet");
    if (!klein) bild += `<text class="grad" text-anchor="middle" x="${n(tx)}" y="${n(ty)}">${Math.floor(((p.laenge % 30) + 30) % 30)}°${p.rueck && p.id !== "knoten" ? "r" : ""}</text>`;
  });
  svg.innerHTML = bild;
}
