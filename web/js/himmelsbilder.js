// Die drei Bilder der Seite „Himmel am Ort“ und die Mondscheibe, als SVG
// hoehe, hoechstens und feld begrenzen die Höhe der Bilder auf den Druckblättern.
import { platziere } from "./beschriftung.js";

const n = (x) => +x.toFixed(1);
const NAMEN = { 0: "N", 45: "NO", 90: "O", 135: "SO", 180: "S", 225: "SW", 270: "W", 315: "NW" };
const messen = document.createElement("canvas").getContext("2d");
const textbreite = (text, svg) => { messen.font = getComputedStyle(svg).font; return messen.measureText(text).width; };
const obergrenze = (kurven) => Math.min(90, Math.max(30, Math.ceil((Math.max(...kurven.flatMap((k) => k.punkte.map((p) => p.hoehe)), 0) + 8) / 10) * 10));
const linie = (punkte) => punkte.map((p, i) => `${i ? "L" : "M"}${n(p.x)} ${n(p.y)}`).join("");

// Namen neben die höchsten Punkte, ohne Überschneidung
function namen(svg, spitzen, breite) {
  const orte = platziere(spitzen.map((s) => ({ x: s.x - breite / 2, y: s.y, r: 6, breite: textbreite(s.k.name, svg) + 4 })), 15, breite / 2);
  return spitzen.map((s, i) => `<circle class="koerper ${s.k.id}" cx="${n(s.x)}" cy="${n(s.y)}" r="6"/><text class="name" x="${n(orte[i].x + breite / 2)}" y="${n(Math.max(8, orte[i].y))}">${s.k.name}</text>`).join("");
}

// kurven: [{ k, punkte: [{ jd, hoehe, richtung }] }], stunden: [{ jd, text }], jetzt: Weltzeit oder null
export function zeichneTag(svg, { von, bis, abschnitte, kurven, stunden, jetzt, hoehe }) {
  const breite = svg.clientWidth;
  if (!breite) return;
  const links = 40, rechts = 10, oben = 10;
  hoehe ??= breite < 600 ? 280 : 360;
  const unten = hoehe - 28;
  const top = obergrenze(kurven), tief = -20;
  const x = (jd) => links + ((jd - von) / (bis - von)) * (breite - links - rechts);
  const y = (h) => oben + ((top - h) / (top - tief)) * (unten - oben);
  svg.setAttribute("viewBox", `0 0 ${breite} ${hoehe}`);
  svg.style.height = `${hoehe}px`;
  let bild = `<clipPath id="${svg.id}-feld"><rect x="${links}" y="${oben}" width="${breite - links - rechts}" height="${unten - oben}"/></clipPath>`;
  for (const a of abschnitte) bild += `<rect class="stufe${a.stufe}" x="${n(x(a.von))}" y="${oben}" width="${n(x(a.bis) - x(a.von) + 0.3)}" height="${unten - oben}"/>`;
  for (let h = -10; h <= top; h += top > 50 && h > 0 ? 20 : 10)
    if (h) bild += `<path class="hilfslinie" d="M${links} ${n(y(h))}H${breite - rechts}"/><text class="grad" text-anchor="end" x="${links - 6}" y="${n(y(h))}">${h}°</text>`;
  const abstand = (breite - links - rechts) / 24;
  const jede = abstand >= 34 ? 1 : abstand >= 17 ? 2 : abstand >= 11 ? 3 : 6;
  stunden.forEach((s, i) => {
    if (i % jede) return;
    bild += `<path class="hilfslinie" d="M${n(x(s.jd))} ${oben}V${unten}"/><text class="grad" text-anchor="middle" x="${n(x(s.jd))}" y="${unten + 14}">${s.text}</text>`;
  });
  // Unter dem Horizont liegt ein Schleier, damit Sichtbares hervortritt.
  bild += `<g clip-path="url(#${svg.id}-feld)">`;
  const spitzen = [];
  for (const { k, punkte } of kurven) {
    const d = linie(punkte.map((p) => ({ x: x(p.jd), y: y(p.hoehe) })));
    bild += `<path class="kurvenrand" d="${d}"/><path class="kurve ${k.id}" d="${d}"/>`;
    const s = punkte.reduce((a, b) => (b.hoehe > a.hoehe ? b : a));
    if (s.hoehe > tief + 4) spitzen.push({ k, x: x(s.jd), y: y(s.hoehe) });
  }
  bild += `<rect class="boden" x="${links}" y="${n(y(0))}" width="${breite - links - rechts}" height="${n(unten - y(0))}"/></g>`;
  bild += `<path class="horizont" d="M${links} ${n(y(0))}H${breite - rechts}"/><text class="grad" text-anchor="end" x="${links - 6}" y="${n(y(0))}">0°</text>`;
  if (jetzt !== null) bild += `<path class="jetzt" d="M${n(x(jetzt))} ${oben}V${unten}"/><text class="name" x="${n(Math.min(x(jetzt) + 4, breite - rechts - 36))}" y="${unten - 10}">jetzt</text>`;
  svg.innerHTML = bild + namen(svg, spitzen, breite);
}

// Höhe über der Himmelsrichtung. Auf der Nordhalbkugel steht Süden in der Mitte, auf der Südhalbkugel Norden.
export function zeichneHorizont(svg, { kurven, breitengrad, stunden, hoechstens = 340 }) {
  const breite = svg.clientWidth;
  if (!breite) return;
  const mitte = breitengrad >= 0 ? 180 : 0, rand = 14;
  const top = obergrenze(kurven), jeGrad = Math.min(breite < 600 ? 4 : 5, hoechstens / top);
  const oben = 14, boden = oben + top * jeGrad, hoehe = boden + 34;
  const x = (r) => breite / 2 + ((((r - mitte + 540) % 360) - 180) / 360) * (breite - 2 * rand);
  const y = (h) => boden - h * jeGrad;
  svg.setAttribute("viewBox", `0 0 ${breite} ${n(hoehe)}`);
  svg.style.height = `${n(hoehe)}px`;
  let bild = `<rect class="feld" width="${breite}" height="${n(boden)}"/><rect class="erdboden" y="${n(boden)}" width="${breite}" height="${n(hoehe - boden)}"/>`;
  for (let h = top > 50 ? 20 : 10; h < top; h += top > 50 ? 20 : 10) bild += `<path class="skala" d="M0 ${n(y(h))}H${breite}"/><text class="grad" x="4" y="${n(y(h) - 8)}">${h}°</text>`;
  for (const [r, text] of Object.entries(NAMEN)) {
    const px = x(Number(r));
    bild += `<path class="skala" d="M${n(px)} ${n(boden)}v6"/><text class="name" text-anchor="middle" x="${n(px)}" y="${n(boden + 19)}">${text}</text>`;
    // Die Gegenrichtung steht an beiden Rändern.
    if (Number(r) === (mitte + 180) % 360) bild += `<text class="name" text-anchor="middle" x="${n(breite - px)}" y="${n(boden + 19)}">${text}</text>`;
  }
  let zahlen = "";
  const spitzen = [], belegt = [];
  for (const { k, punkte } of kurven) {
    let d = "", vor = null;
    for (const p of punkte) {
      if (p.hoehe < 0) { vor = null; continue; }
      const px = x(p.richtung);
      d += `${vor === null || Math.abs(px - vor) > breite / 2 ? "M" : "L"}${n(px)} ${n(y(p.hoehe))}`;
      vor = px;
    }
    if (!d) continue;
    bild += `<path class="kurvenrand" d="${d}"/><path class="kurve ${k.id}" d="${d}"/>`;
    const s = punkte.reduce((a, b) => (b.hoehe > a.hoehe ? b : a));
    spitzen.push({ k, x: x(s.richtung), y: y(s.hoehe) });
    belegt.push({ x: x(s.richtung), y: y(s.hoehe) - 4 }, { x: x(s.richtung) + 40, y: y(s.hoehe) });
    for (const { jd, text } of stunden) {
      const i = punkte.findIndex((p) => p.jd >= jd - 1e-6);
      if (i < 0 || punkte[i].hoehe < 0) continue;
      const px = x(punkte[i].richtung), py = y(punkte[i].hoehe);
      bild += `<circle class="stundenpunkt" cx="${n(px)}" cy="${n(py)}" r="2.5"/>`;
      if (k.id !== "sonne" && k.id !== "mond") continue;
      // Sonne außen, Mond innen, damit die Zahlen auch bei ähnlichen Bahnen auseinanderliegen
      const ty = k.id === "sonne" || py + 14 > boden - 4 ? py - 13 : py + 14;
      if (px < 12 || px > breite - 12 || belegt.some((b) => Math.abs(b.x - px) < 24 && Math.abs(b.y - ty) < 14)) continue;
      belegt.push({ x: px, y: ty });
      zahlen += `<text class="stunde" text-anchor="middle" x="${n(px)}" y="${n(ty)}">${text}</text>`;
    }
  }
  svg.innerHTML = bild + zahlen + namen(svg, spitzen, breite);
}

// tage: je Kalendertag { grenzen: [[anfang, ende] | null, …] } in Stunden am Ort; monate: [{ tag, text }]
export function zeichneJahr(svg, { tage, monate, gewaehlt = null, feld }) {
  const breite = svg.clientWidth;
  if (!breite) return;
  const links = 40, rechts = 10, oben = 8, unten = oben + (feld ?? (breite < 600 ? 220 : 300)), hoehe = unten + 26;
  const je = (breite - links - rechts) / tage.length;
  const x = (i) => links + i * je, y = (h) => oben + (h / 24) * (unten - oben);
  svg.setAttribute("viewBox", `0 0 ${breite} ${hoehe}`);
  svg.style.height = `${hoehe}px`;
  let bild = `<rect class="stufe0" x="${links}" y="${oben}" width="${breite - links - rechts}" height="${unten - oben}"/>`;
  for (let stufe = 1; stufe < 5; stufe++) {
    let d = "";
    tage.forEach(({ grenzen }, i) => {
      const g = grenzen[stufe - 1];
      if (!g) return;
      const stueck = (a, b) => { if (b > a) d += `M${(x(i)).toFixed(2)} ${y(a).toFixed(1)}h${(je + 0.4).toFixed(2)}V${y(b).toFixed(1)}h${(-je - 0.4).toFixed(2)}z`; };
      if (g[1] - g[0] >= 23.99) stueck(0, 24);
      else {
        // Was über Mitternacht reicht, gehört fast genau so auch zum Nachbartag.
        stueck(Math.max(0, g[0]), Math.min(24, g[1]));
        if (g[0] < 0) stueck(24 + g[0], 24);
        if (g[1] > 24) stueck(0, g[1] - 24);
      }
    });
    bild += `<path class="stufe${stufe}" d="${d}"/>`;
  }
  for (const h of [0, 6, 12, 18, 24]) bild += `<path class="hilfslinie" d="M${links} ${n(y(h))}H${breite - rechts}"/><text class="grad" text-anchor="end" x="${links - 6}" y="${n(Math.min(unten - 4, Math.max(oben + 4, y(h))))}">${h} h</text>`;
  monate.forEach(({ tag, text }, i) => {
    const ende = monate[i + 1]?.tag ?? tage.length;
    if (i) bild += `<path class="hilfslinie" d="M${n(x(tag))} ${oben}V${unten}"/>`;
    bild += `<text class="grad" text-anchor="middle" x="${n(x((tag + ende) / 2))}" y="${unten + 14}">${je * 30 < 34 ? text[0] : text}</text>`;
  });
  if (gewaehlt !== null) bild += `<path class="jetzt" d="M${n(x(gewaehlt + 0.5))} ${oben}V${unten}"/>`;
  svg.innerHTML = bild;
}

// Beleuchteter Teil, Norden oben; auf der Südhalbkugel steht der Mond kopf.
export function zeichneMond(svg, winkel, suedhalbkugel) {
  const r = 40, w = (winkel * Math.PI) / 180, b = Math.abs(Math.cos(w)) * r;
  const zunehmend = winkel < 180;
  // heller Rand rechts (zunehmend) oder links, dazu die Licht-Schatten-Grenze als halbe Ellipse
  const rand = zunehmend ? 1 : 0, grenze = Math.cos(w) > 0 ? 1 - rand : rand;
  svg.setAttribute("viewBox", "-44 -44 88 88");
  svg.innerHTML = `<g${suedhalbkugel ? ' transform="rotate(180)"' : ""}><circle class="mondschatten" r="${r}"/><path class="mondlicht" d="M0 ${-r}A${r} ${r} 0 0 ${rand} 0 ${r}A${n(b)} ${r} 0 0 ${grenze} 0 ${-r}z"/><circle class="mondrand" r="${r}"/></g>`;
}

export function zeichneKarte(svg, land, { breite, laenge }) {
  if (!svg.dataset.fertig) {
    svg.setAttribute("viewBox", "-180 -90 360 180");
    let netz = "";
    for (let l = -150; l < 180; l += 30) netz += `M${l} -90V90`;
    for (let b = -60; b < 90; b += 30) netz += `M-180 ${b}H180`;
    svg.innerHTML = `<rect class="meer" x="-180" y="-90" width="360" height="180"/><path class="landflaeche" d="${land.map((ring) => {
      let d = "";
      for (let i = 0; i < ring.length; i += 2) d += `${i ? "L" : "M"}${ring[i] / 10} ${-ring[i + 1] / 10}`;
      return d + "z";
    }).join("")}"/><path class="netz" d="${netz}"/><g class="marke"><circle r="3"/><path d="M-8 0h4M4 0h4M0 -8v4M0 4v4"/></g>`;
    svg.dataset.fertig = "ja";
  }
  svg.querySelector(".marke").setAttribute("transform", `translate(${laenge} ${-breite})`);
}
