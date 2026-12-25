// Druckansicht: Berichte auf A4-Blättern mit Vorschau, für alle Seiten gleich. „Als PDF sichern“ erledigt der Druckdialog.
// Ein Bericht ist { id, titel, quer, felder(werte), baue(blaetter, werte) }. Felder sind { id, titel, werte: [[wert, text], …], vorgabe }.
import { VERSION } from "./version.js";

export function element(name, eigenschaften = {}, ...kinder) {
  const e = Object.assign(document.createElement(name), eigenschaften);
  e.append(...kinder);
  return e;
}
const knopf = (text, tun, klasse = "") => {
  const k = element("button", { type: "button", className: klasse }, text);
  k.addEventListener("click", tun);
  return k;
};

export const neuesSvg = () => { const e = element("div"); e.innerHTML = "<svg></svg>"; return e.firstChild; };

// Bilder speichern

// Was die Stilvorlage bestimmt, muss in die Datei hinein: Eine einzelne SVG-Datei kennt sie nicht.
const STILE = ["fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-linejoin", "opacity", "paint-order", "filter", "font-family", "font-size", "font-weight", "text-anchor", "dominant-baseline"];
export function alsDatei(svg) {
  const kopie = svg.cloneNode(true), vorlage = svg.querySelectorAll("*"), [x, y, b, h] = svg.getAttribute("viewBox").split(" ").map(Number);
  kopie.querySelectorAll("*").forEach((e, i) => {
    const stil = getComputedStyle(vorlage[i]);
    e.setAttribute("style", STILE.map((s) => `${s}:${stil.getPropertyValue(s)}`).join(";"));
    e.removeAttribute("class");
  });
  const { width, height } = svg.getBoundingClientRect();
  kopie.removeAttribute("style");
  kopie.removeAttribute("class");
  kopie.setAttribute("width", Math.round(width));
  kopie.setAttribute("height", Math.round(height));
  kopie.insertAdjacentHTML("afterbegin", `<rect x="${x}" y="${y}" width="${b}" height="${h}" fill="#fff"/>`);
  return { text: new XMLSerializer().serializeToString(kopie), breite: width, hoehe: height };
}

function lade(blob, name) {
  const link = element("a", { href: URL.createObjectURL(blob), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

async function speichere(svg, name, art) {
  const { text, breite, hoehe } = alsDatei(svg), datei = new Blob([text], { type: "image/svg+xml" });
  if (art === "svg") return lade(datei, `${name}.svg`);
  const bild = new Image(), quelle = URL.createObjectURL(datei);
  bild.src = quelle;
  await bild.decode();
  const flaeche = element("canvas", { width: Math.round(breite * 3), height: Math.round(hoehe * 3) });
  flaeche.getContext("2d").drawImage(bild, 0, 0, flaeche.width, flaeche.height);
  URL.revokeObjectURL(quelle);
  lade(await new Promise((fertig) => flaeche.toBlob(fertig, "image/png")), `${name}.png`);
}

const dateiname = (text) => text.toLowerCase().replaceAll("ä", "ae").replaceAll("ö", "oe").replaceAll("ü", "ue").replaceAll("ß", "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Blätter

export class Blaetter {
  constructor(behaelter, quer) {
    Object.assign(this, { behaelter, quer, liste: [], bilder: 0, titel: "", unter: "", hinweis: "" });
  }

  // Überschrift aller Blätter; muss vor dem ersten Inhalt kommen
  kopf(titel, unter) {
    Object.assign(this, { titel, unter });
    this.neu();
  }

  neu() {
    const erstes = !this.liste.length, kopf = element("header", {}, element(erstes ? "h1" : "p", { className: "blatttitel" }, this.titel));
    if (this.unter) kopf.append(element("p", { className: "blattunter" }, this.unter));
    this.inhalt = element("div", { className: "inhalt" });
    const fuss = element("footer", {}, element("p", { className: "blattadresse" }, location.href), element("p", {}, `${VERSION}, gedruckt am ${new Date().toLocaleDateString("de-DE")}. Gerechnet mit der Swiss Ephemeris, ohne Gewähr.`), element("p", { className: "seitenzahl" }));
    const blatt = element("section", { className: `blatt${this.quer ? " quer" : ""}${erstes ? "" : " folgeblatt"}` }, kopf, this.inhalt, fuss);
    this.behaelter.append(blatt);
    this.liste.push(blatt);
  }

  fuege(...teile) { this.inhalt.append(...teile); }
  text(text, klasse = "") { this.fuege(element("p", { className: klasse }, text)); }

  // Freie Höhe auf dem laufenden Blatt in Bildpunkten
  get rest() {
    const letztes = this.inhalt.lastElementChild, ende = this.inhalt.getBoundingClientRect().bottom;
    return ende - (letztes ? letztes.getBoundingClientRect().bottom + parseFloat(getComputedStyle(letztes).marginBottom) : this.inhalt.getBoundingClientRect().top);
  }

  // zeichne(svg) läuft, sobald das Bild auf dem Blatt steht und seine Breite hat. ziel: anderer Behälter auf dem Blatt
  bild(name, zeichne, { text, klasse = "", breite, ziel = this.inhalt, legende } = {}) {
    const svg = neuesSvg();
    svg.id = `druckbild${++this.bilder}`;
    svg.setAttribute("class", klasse);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", name);
    const datei = `${dateiname(this.titel)}-${dateiname(name)}`;
    const figur = element("figure", {}, svg);
    if (breite) svg.style.width = breite;
    if (legende) figur.append(legende);
    if (text) figur.append(element("figcaption", {}, text));
    figur.append(element("div", { className: "nur-schirm" }, knopf("Bild als SVG", () => speichere(svg, datei, "svg")), knopf("Bild als PNG", () => speichere(svg, datei, "png"))));
    ziel.append(figur);
    zeichne(svg);
    return figur;
  }

  // Verteilt Zeilen auf Spalten und Blätter, erst nach unten, dann nach rechts. Alle Zeilen sind gleich hoch.
  // Passen die gewünschten Spalten nicht nebeneinander, werden es weniger. seiten: Höchstzahl der Blätter, was: Wort für die Zeilen
  tabelle(kopf, zeilen, { spalten = 1, seiten = Infinity, was = "Zeilen" } = {}) {
    const wunsch = spalten, baue = (teil) => tabelle(kopf, teil, spalten > 2 ? "eng" : "");
    for (; spalten > 1; spalten--) {
      const probe = baue(zeilen);
      probe.style.width = "auto";
      this.fuege(probe);
      const { width } = probe.getBoundingClientRect();
      probe.remove();
      if (width * spalten + 26 * (spalten - 1) <= this.inhalt.clientWidth) break;
    }
    if (spalten < wunsch) this.hinweis = `Für ${wunsch} Spalten sind die Zeilen zu breit.`;
    const raster = () => { const r = element("div", { className: "spalten" }); r.style.gridTemplateColumns = `repeat(${spalten}, minmax(0, 1fr))`; this.fuege(r); return r; };
    let i = 0;
    for (let seite = 1; i < zeilen.length && seite <= seiten; seite++) {
      if (seite > 1) this.neu();
      const frei = this.rest, r = raster(), probe = baue(zeilen.slice(i, i + 2));
      r.append(probe);
      const hoehe = probe.tBodies[0].rows[0].getBoundingClientRect().height, kopfhoehe = probe.tHead.getBoundingClientRect().height;
      const jeSpalte = Math.max(1, Math.floor((frei - kopfhoehe - 48) / hoehe)), uebrig = zeilen.length - i;
      // Auf dem letzten Blatt werden die Spalten gleich lang.
      const laenge = uebrig <= jeSpalte * spalten ? Math.ceil(uebrig / spalten) : jeSpalte;
      r.replaceChildren(...Array.from({ length: spalten }, (_, s) => zeilen.slice(i + s * laenge, i + (s + 1) * laenge)).filter((t) => t.length).map(baue));
      i += Math.min(uebrig, laenge * spalten);
    }
    if (i < zeilen.length) this.text(`Gezeigt sind die ersten ${i} von ${zeilen.length} ${was}.`, "klein");
  }

  fertig() {
    this.liste.forEach((b, i) => { b.querySelector(".seitenzahl").textContent = `Seite ${i + 1} von ${this.liste.length}`; });
  }
}

// kopf: Texte der Spalten; eine Zeile ist eine Liste von Texten oder Knoten
export function tabelle(kopf, zeilen, klasse = "") {
  const zelle = (art, inhalt, extra = {}) => element(art, extra, ...[inhalt].flat());
  return element("table", { className: klasse }, element("thead", {}, element("tr", {}, ...kopf.map((k) => zelle("th", k, { scope: "col" })))),
    element("tbody", {}, ...zeilen.map((z) => {
      const zeile = element("tr", {}, ...z.map((x, i) => zelle(i ? "td" : "th", x, i ? {} : { scope: "row" })));
      if (z.klasse) zeile.className = z.klasse;
      return zeile;
    })));
}
export const datenliste = (paare) => element("dl", { className: "daten" }, ...paare.filter(Boolean).flatMap(([a, b]) => [element("dt", {}, a), element("dd", {}, b)]));
export const nebeneinander = (spalten, ...teile) => { const e = element("div", { className: "nebeneinander" }, ...teile); e.style.gridTemplateColumns = spalten; return e; };

export const SEITEN = { id: "seiten", titel: "Umfang", werte: [[1, "höchstens 1 Seite"], [2, "höchstens 2 Seiten"], [5, "höchstens 5 Seiten"], [Infinity, "alles"]], vorgabe: 1 };

// Treffer über der Zeit: jeder Punkt ein Treffer, oben die besten; bei vielen ohne die Linien nach unten. punkte: [{ jahr, wert }], jahr mit Nachkommastellen
export function zeichneZeitstrahl(svg, punkte, { von, bis, text, jahrtext }) {
  const breite = svg.clientWidth, links = 66, rechts = 12, oben = 8, unten = 88, n = (x) => +x.toFixed(1);
  const werte = punkte.map((p) => p.wert), min = Math.min(...werte), max = Math.max(...werte), spanne = max - min || 1;
  const x = (j) => links + ((j - von) / (bis - von || 1)) * (breite - links - rechts), y = (w) => oben + 4 + ((w - min) / spanne) * (unten - oben - 12);
  svg.setAttribute("viewBox", `0 0 ${breite} 112`);
  svg.style.height = "112px";
  const schritt = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].find((s) => (bis - von) / s <= 8) ?? 10000;
  let bild = `<rect class="feld" x="${links}" y="${oben}" width="${n(breite - links - rechts)}" height="${unten - oben}"/>`, striche = "", linien = "";
  for (let r = Math.floor(von / schritt) * schritt; r <= bis; r += schritt) {
    // Runde Jahre, so wie man sie schreibt: 5000 v. Chr. ist astronomisch −4999. Zwischen 1 v. Chr. und 1 n. Chr. gibt es kein Jahr 0.
    const j = r > 0 ? r : r + 1;
    if (j < von || j > bis) continue;
    striche += `M${n(x(j))} ${oben}V${unten}`;
    bild += `<text class="grad" text-anchor="middle" x="${n(Math.min(breite - 24, x(j)))}" y="${unten + 13}">${jahrtext(j)}</text>`;
  }
  const viele = punkte.length > 250;
  if (!viele) for (const p of punkte) linien += `M${n(x(p.jahr))} ${n(y(p.wert))}V${unten}`;
  bild += `<path class="skala" d="${striche}"/><path class="treffer" d="${linien}"/>`;
  bild += `<text class="grad" text-anchor="end" x="${links - 6}" y="${n(y(min))}">${text(min)}</text>`;
  if (max > min) bild += `<text class="grad" text-anchor="end" x="${links - 6}" y="${n(y(max))}">${text(max)}</text>`;
  svg.innerHTML = bild + punkte.map((p) => `<circle class="trefferpunkt" cx="${n(x(p.jahr))}" cy="${n(y(p.wert))}" r="${viele ? 1.3 : 2.5}"/>`).join("");
}

// Ansicht mit Leiste und Vorschau. berichte() liefert die Berichte zum aktuellen Stand der Seite oder wirft, wenn es nichts zu drucken gibt.
export function richteDruckEin(berichte) {
  const gewaehlt = {}; // je Bericht die Werte der Felder
  let ansicht = null, lauf = 0, kennung = null, titelVorher = "";
  const auf = knopf("Drucken", oeffne, "drucken");
  document.querySelector("nav").append(auf);

  function schliesse() {
    lauf++;
    ansicht.remove();
    ansicht = null;
    document.body.classList.remove("druckt");
    document.title = titelVorher;
    auf.focus();
  }

  function oeffne() {
    titelVorher = document.title;
    const auswahl = element("select"), felder = element("div", { className: "druckfelder" }), stand = element("p", { className: "druckstand", role: "status" }), blaetter = element("div", { className: "blaetter" }), format = element("style");
    const los = knopf("Drucken oder als PDF sichern", () => print(), "hauptknopf");
    ansicht = element("div", { id: "druckansicht" }, format, element("div", { className: "druckleiste" }, element("label", {}, "Bericht", auswahl), felder, los, knopf("Schließen", schliesse), stand), blaetter);
    ansicht.addEventListener("keydown", (e) => { if (e.key === "Escape") schliesse(); });
    document.body.append(ansicht);
    document.body.classList.add("druckt");
    scrollTo(0, 0);

    let liste = [];
    try { liste = berichte(); } catch (fehler) { stand.textContent = fehler.message; }
    los.disabled = !liste.length;
    auswahl.replaceChildren(...liste.map((b) => new Option(b.titel, b.id)));
    if (liste.some((b) => b.id === kennung)) auswahl.value = kennung;
    const bericht = () => liste.find((b) => b.id === auswahl.value);

    function werte(b) {
      const w = (gewaehlt[b.id] ??= {}), alle = b.felder?.(w) ?? [];
      return { alle, w: Object.fromEntries(alle.map((f) => [f.id, f.werte.some(([x]) => x === w[f.id]) ? w[f.id] : f.vorgabe])) };
    }
    async function zeige() {
      const b = bericht(), meiner = ++lauf;
      if (!b) return;
      kennung = b.id;
      const { alle, w } = werte(b);
      felder.replaceChildren(...alle.map((f) => {
        const s = element("select", {}, ...f.werte.map(([, text], i) => new Option(text, i)));
        s.selectedIndex = f.werte.findIndex(([x]) => x === w[f.id]);
        s.addEventListener("change", () => {
          gewaehlt[b.id][f.id] = f.werte[s.selectedIndex][0];
          zeige().then(() => felder.querySelector(`[data-feld="${f.id}"]`)?.focus());
        });
        s.dataset.feld = f.id;
        return element("label", {}, f.titel, s);
      }));
      format.textContent = `@page { size: A4 ${b.quer ? "landscape" : "portrait"}; margin: 0; }`;
      stand.textContent = "Blatt wird vorbereitet";
      await new Promise((weiter) => setTimeout(weiter));
      if (meiner !== lauf) return;
      blaetter.replaceChildren();
      const bogen = new Blaetter(blaetter, b.quer);
      try {
        await b.baue(bogen, w);
        if (meiner !== lauf) return;
        bogen.fertig();
        document.title = `${bogen.titel}, ${b.titel}`; // wird der Name der PDF-Datei
        stand.textContent = `${bogen.liste.length === 1 ? "1 Seite" : `${bogen.liste.length} Seiten`}${bogen.hinweis ? `. ${bogen.hinweis}` : ""}`;
      } catch (fehler) {
        if (meiner === lauf) stand.textContent = fehler.message;
      }
    }
    auswahl.addEventListener("change", zeige);
    auswahl.focus();
    zeige();
  }
}
