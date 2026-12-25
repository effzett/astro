// Bilder der Seite „Finsternisse“: Ablauf am Himmel, Weg des Mondes durch den Erdschatten, Weg eines Planeten vor der Sonne
// oder hinter dem Mond, Weltkarte
import { verteile } from "./beschriftung.js";

const n = (x) => +x.toFixed(1), RAD = Math.PI / 180;

// stadien: [{ x, y, r, zeit, text, unten }], Lage und Halbmesser des Mondes in Sonnenhalbmessern, oben ist der Zenit
export function zeichneAblauf(svg, stadien, total) {
  const breite = svg.clientWidth;
  if (!breite) return;
  const proZeile = breite < 600 ? 4 : stadien.length, zeilen = Math.ceil(stadien.length / proZeile);
  const feld = breite / proZeile, r = Math.min(46, feld * 0.29), hoch = 2 * r + 78, hoehe = zeilen * hoch + 8;
  svg.setAttribute("viewBox", `0 0 ${breite} ${n(hoehe)}`);
  svg.style.height = `${n(hoehe)}px`;
  let bild = `<rect class="stufe0" width="${breite}" height="${n(hoehe)}"/>`;
  stadien.forEach((s, i) => {
    const zeile = Math.floor(i / proZeile), inZeile = Math.min(proZeile, stadien.length - zeile * proZeile);
    const x = breite / 2 + (i - zeile * proZeile - (inZeile - 1) / 2) * feld, y = 20 + r + zeile * hoch;
    const mx = x + s.x * r, my = y - s.y * r, korona = total && Math.hypot(s.x, s.y) < s.r - 0.999;
    bild += `<g${s.unten ? ' class="unsichtbar"' : ""}><clipPath id="${svg.id}-stadium${i}"><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * (korona ? 1.35 : 1) + 0.5)}"/></clipPath>` +
      (korona ? `<circle class="korona" cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.3)}"/>` : "") +
      `<circle class="sonne" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/><circle class="mondvorne" clip-path="url(#${svg.id}-stadium${i})" cx="${n(mx)}" cy="${n(my)}" r="${n(s.r * r)}"/>` +
      `<text class="hell stark" text-anchor="middle" x="${n(x)}" y="${n(y + r + 22)}">${s.zeit}</text><text class="hell" text-anchor="middle" x="${n(x)}" y="${n(y + r + 39)}">${s.text}</text></g>`;
  });
  svg.innerHTML = bild;
}

// bahn aus finsternis.js, punkte: [{ x, y, rm, zeit, name }] in zeitlicher Folge, in Grad um die Schattenmitte
export function zeichneSchatten(svg, bahn, punkte, hoechstens = 400) {
  const breite = svg.clientWidth;
  if (!breite) return;
  const rm = punkte[0].rm, halbbreit = bahn.halb + 2.3 * rm;
  const proGrad = Math.min((breite - 20) / (2 * halbbreit), (breite < 600 ? 280 : hoechstens) / (2 * bahn.halb + 0.1));
  const hoch = 2 * bahn.halb * proGrad, oben = 12, my = oben + hoch / 2, hoehe = hoch + 78 + (zweizeilig(punkte, breite) ? 14 : 0), mx = breite / 2;
  const x = (g) => mx + g * proGrad, y = (g) => my - g * proGrad;
  svg.setAttribute("viewBox", `0 0 ${breite} ${n(hoehe)}`);
  svg.style.height = `${n(hoehe)}px`;
  // Die Namen der Schatten stehen auf der Seite, an der der Mond nicht vorbeizieht.
  const seite = punkte.reduce((s, p) => s + p.y, 0) >= 0 ? 1 : -1;
  let bild = `<rect class="stufe0" width="${breite}" height="${n(hoehe)}"/><circle class="halbschatten" cx="${mx}" cy="${n(my)}" r="${n(bahn.halb * proGrad)}"/><circle class="kernschatten" cx="${mx}" cy="${n(my)}" r="${n(bahn.kern * proGrad)}"/>` +
    `<text class="hell" text-anchor="middle" x="${mx}" y="${n(my + seite * (bahn.halb * proGrad - 14))}">Halbschatten</text><text class="hell" text-anchor="middle" x="${mx}" y="${n(my + seite * (bahn.kern * proGrad - 14))}">Kernschatten</text>`;
  const erster = punkte[0], letzter = punkte.at(-1);
  bild += `<path class="mondweg" d="M${n(x(erster.x))} ${n(y(erster.y))}L${n(x(letzter.x))} ${n(y(letzter.y))}"/>`;
  punkte.forEach((p, i) => {
    const cx = n(x(p.x)), cy = n(y(p.y)), r = n(p.rm * proGrad);
    bild += `<clipPath id="${svg.id}-vollmond${i}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><circle class="mondlicht" cx="${cx}" cy="${cy}" r="${r}"/>` +
      `<g clip-path="url(#${svg.id}-vollmond${i})"><circle class="aufmondhalb" cx="${mx}" cy="${n(my)}" r="${n(bahn.halb * proGrad)}"/><circle class="aufmondkern" cx="${mx}" cy="${n(my)}" r="${n(bahn.kern * proGrad)}"/></g><circle class="mondkante" cx="${cx}" cy="${cy}" r="${r}"/>`;
  });
  svg.innerHTML = bild + beschrifte(punkte.map((p) => ({ ...p, x: x(p.x), y: y(p.y) + p.rm * proGrad })), breite, oben + hoch + 16);
}

// Uhrzeit und Name unter dem Bild, mit einer Linie zum Punkt. Auf schmalen Schirmen nur die Uhrzeit, bei engen Spalten der Name
// auf zwei Zeilen.
const zweizeilig = (punkte, breite) => breite >= 600 && breite / punkte.length < 130;
function beschrifte(punkte, breite, unten) {
  const spalte = Math.min(136, (breite - 8) / punkte.length), xs = verteile(punkte.map((p) => p.x), punkte.map(() => spalte), breite);
  return punkte.map((p, i) => `<path class="zeiger" d="M${n(p.x)} ${n(p.y)}V${n(unten)}L${n(xs[i])} ${n(unten + 10)}"/><text class="hell stark" text-anchor="middle" x="${n(xs[i])}" y="${n(unten + 21)}">${p.zeit}</text>` +
    (breite < 600 ? [] : zweizeilig(punkte, breite) ? p.name.split(/ (?=\S+$)/) : [p.name]).map((t, z) => `<text class="hell" text-anchor="middle" x="${n(xs[i])}" y="${n(unten + 37 + 14 * z)}">${t}</text>`).join("")).join("");
}

// weg und stationen: [{ x, y, r }] in Halbmessern der großen Scheibe um deren Mitte, Norden oben, Osten links; zenit: Positionswinkel.
// licht: { winkel, anteil } der Beleuchtung, wenn die Scheibe der Mond ist; sonst ist es die Sonne.
export function zeichneBahn(svg, { weg, stationen, zenit, licht }, hoechstens = 190) {
  const breite = svg.clientWidth;
  if (!breite) return;
  const r = Math.min(hoechstens, (breite - 24) / 2.5), mx = breite / 2, my = 30 + r, hoehe = 2 * r + 124;
  const x = (p) => n(mx + p.x * r), y = (p) => n(my - p.y * r), linie = (teil) => teil.map((p, i) => `${i ? "L" : "M"}${x(p)} ${y(p)}`).join("");
  svg.setAttribute("viewBox", `0 0 ${breite} ${n(hoehe)}`);
  svg.style.height = `${n(hoehe)}px`;
  let bild = `<rect class="stufe0" width="${breite}" height="${n(hoehe)}"/>`;
  if (licht) {
    // Heller Rand nach rechts gezeichnet und dann gedreht; b ist die halbe Breite der Lichtgrenze.
    const b = n(r * Math.abs(1 - 2 * licht.anteil)), w = licht.winkel * RAD, dreh = Math.atan2(-Math.cos(w), -Math.sin(w)) / RAD, R = n(r);
    bild += `<g transform="translate(${n(mx)} ${n(my)}) rotate(${n(dreh)})"><circle class="mondschatten" r="${R}"/><path class="mondlicht" d="M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${b} ${R} 0 0 ${licht.anteil > 0.5 ? 1 : 0} 0 ${-R}z"/><circle class="mondkante" r="${R}"/></g>`;
  } else bild += `<path class="planetenweg draussen" d="${linie(weg)}"/><circle class="sonne" cx="${n(mx)}" cy="${n(my)}" r="${n(r)}"/>`;
  const z = { x: -Math.sin(zenit * RAD), y: Math.cos(zenit * RAD) }, bei = (t) => ({ x: z.x * t, y: z.y * t }), schrift = bei(1 + 24 / r);
  bild += `<path class="zenit" d="${linie([bei(1 + 3 / r), bei(1 + 13 / r)])}"/><text class="hell" text-anchor="${z.x > 0.5 ? "start" : z.x < -0.5 ? "end" : "middle"}" x="${x(schrift)}" y="${n(my - schrift.y * r + 4)}">Zenit</text>`;
  bild += `<path class="planetenweg${licht ? " vormond" : ""}" d="${linie(licht ? weg : weg.filter((p) => Math.hypot(p.x, p.y) < 1))}"/>`;
  // Ein Merkur in wahrer Größe wäre nur rund zwei Bildpunkte breit.
  for (const p of stationen) bild += `<circle class="${licht ? (Math.hypot(p.x, p.y) < 1 - p.r + 1e-6 ? "verdeckt" : "planetenpunkt") : "vorsonne"}" cx="${x(p)}" cy="${y(p)}" r="${n(Math.max(licht ? 3 : 2.5, p.r * r))}"/>`;
  svg.innerHTML = bild + beschrifte(stationen.map((p) => ({ ...p, x: mx + p.x * r, y: my - p.y * r + Math.max(3, p.r * r) })), breite, 2 * r + 66);
}

// gitter: { grad, spalten, zeilen, feld }, schwellen: aufsteigende Werte, je eine Farbe; linie: [{ laenge, breite }]
export function zeichneWelt(svg, land, { gitter, schwellen, art, linie = [], groesste, ort }) {
  const { grad, spalten, zeilen, feld } = gitter;
  const felder = schwellen.map((s, i) => {
    let d = "";
    for (let z = 0; z < zeilen; z++) for (let a = 0; a < spalten;) {
      const passt = (w) => w >= s && w < (schwellen[i + 1] ?? Infinity) && w > 0;
      if (!passt(feld[z * spalten + a])) { a++; continue; }
      let b = a;
      while (b < spalten && passt(feld[z * spalten + b])) b++;
      d += `M${a * grad - 180} ${z * grad - 90}h${(b - a) * grad}v${grad}h${-(b - a) * grad}z`;
      a = b;
    }
    return `<path class="${art}${i}" d="${d}"/>`;
  }).join("");
  const umriss = land.map((ring) => {
    let d = "";
    for (let i = 0; i < ring.length; i += 2) d += `${i ? "L" : "M"}${ring[i] / 10} ${-ring[i + 1] / 10}`;
    return d + "z";
  }).join("");
  let netz = "", weg = "", vor = null;
  for (let l = -150; l < 180; l += 30) netz += `M${l} -90V90`;
  for (let b = -60; b < 90; b += 30) netz += `M-180 ${b}H180`;
  for (const p of linie) {
    weg += `${!vor || Math.abs(p.laenge - vor.laenge) > 180 ? "M" : "L"}${n(p.laenge)} ${n(-p.breite)}`;
    vor = p;
  }
  svg.setAttribute("viewBox", "-180 -90 360 180");
  svg.innerHTML = `<rect class="meer" x="-180" y="-90" width="360" height="180"/><path class="landflaeche" d="${umriss}"/><path class="netz" d="${netz}"/>${felder}` +
    (weg ? `<path class="wegrand" d="${weg}"/><path class="weg" d="${weg}"/>` : "") +
    (groesste ? `<circle class="hoehepunkt" cx="${n(groesste.laenge)}" cy="${n(-groesste.breite)}" r="1.8"/>` : "") +
    `<g class="marke" transform="translate(${ort.laenge} ${-ort.breite})"><circle r="2.2"/><path d="M-6 0h3M3 0h3M0 -6v3M0 3v3"/></g>`;
}
