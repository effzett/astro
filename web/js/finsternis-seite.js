import initSwe3 from "../swe3wasm/swe3wasm.mjs";
import { erstelleEphemeride, JD_MAX } from "./ephemeride.js";
import { bedeckungsgitter, erstelleOertlich, groesste, mondbahn, mondgitter, sammle, TYPNAMEN, zentrallinie } from "./finsternis.js";
import { zeichneAblauf, zeichneSchatten, zeichneWelt } from "./finsternisbilder.js";
import { richtungstext } from "./himmel.js";
import { datumAusJd, datumstext, historischesJahr, jdAusDatum, tagesbeginn } from "./kalender.js";
import { koordinaten } from "./orte.js";
import { erstelleOrtswahl, ladeLand, ortAusKlick } from "./ortswahl.js";
import { dauer, lokal, uhrzeit } from "./ortszeit.js";
import { VERSION } from "./version.js";
import { liesZeitraum, zeigeZeitraum } from "./zeitfelder.js";

const $ = (id) => document.getElementById(id);
const SEITENLAENGE = 50, VORGABE = { art: "sonne", umfang: "ort", mindest: 0, von: 2000, bis: 2100 };
// Untergrenzen: Sonne nach bedeckter Fläche am Ort in Prozent, Mond nach Art. 101 steht für total oder ringförmig.
const MINDEST = {
  sonne: [[0, "jede"], [25, "25 % bedeckt"], [50, "50 % bedeckt"], [75, "75 % bedeckt"], [90, "90 % bedeckt"], [101, "total oder ringförmig"]],
  mond: [[0, "partiell"], [101, "total"], [-1, "auch nur Halbschatten"]],
};
const RANG = { halbschatten: -1, partiell: 0, total: 101, ringfoermig: 101, hybrid: 101 };

let eph, ortswahl, lauf = 0, land;
let zustand = { ...VORGABE, wahl: null }; // wahl: Tag der gewählten Finsternis in Weltzeit als [jahr, monat, tag]
let gesammelt = null; // { schluessel, liste }: hängt nicht vom Ort ab
let anOrt = null; // Rechnung für den gewählten Ort
let zeilen = [], gezeigt = SEITENLAENGE, bild = null;

const melde = (text = "") => { $("meldung").textContent = text; };
const zahl = (x, stellen = 1) => new Intl.NumberFormat("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen, signDisplay: "negative" }).format(x);
const prozent = (x) => (x >= 0.99995 ? "100 %" : `${zahl(Math.min(99.9, x * 100))} %`);
const jahrtext = (jahr) => { const h = historischesJahr(jahr); return h.jahr + (h.vChr ? " v. Chr." : ""); };
const kennung = (f) => { const { jahr, monat, tag } = datumAusJd(eph.swe, tagesbeginn(f.jd)); return [jahr, monat, tag]; };
const gleich = (a, b) => a && b && a.join() === b.join();
function kurzdauer(tage) {
  const s = Math.round(tage * 86400);
  return s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s` : dauer(tage);
}
function element(name, eigenschaften = {}, ...kinder) {
  const e = Object.assign(document.createElement(name), eigenschaften);
  e.append(...kinder);
  return e;
}

// Uhrzeit am Ort; liegt sie an einem anderen Tag als dem genannten, steht der Tag dabei.
const tagAm = (jd) => tagesbeginn(lokal(zustand.zone, jd, zustand.ort.laenge));
function uhr(jd, tag) {
  const eigener = tagAm(jd), text = uhrzeit(zustand.zone, jd, zustand.ort.laenge, eigener);
  if (eigener === tag) return text;
  const { tag: t, monat } = datumAusJd(eph.swe, eigener);
  return `${text} (${t}.${monat}.)`;
}

// Adresse

function lies(hash) {
  const teile = new URLSearchParams(hash.replace(/^#/, ""));
  const jahr = (n) => (/^-?\d{1,4}$/.test(teile.get(n) ?? "") ? Math.max(-1999, Math.min(3000, Number(teile.get(n)))) : VORGABE[n]);
  const art = teile.get("art") === "mond" ? "mond" : "sonne", mindest = Number(teile.get("mindest") ?? 0);
  const wahl = /^(-?\d{1,4})-(\d{1,2})-(\d{1,2})$/.exec(teile.get("finsternis") ?? "")?.slice(1).map(Number) ?? null;
  let von = jahr("von"), bis = jahr("bis");
  if (von > bis) ({ von, bis } = VORGABE);
  // Eine genannte Finsternis gehört immer in den Zeitraum.
  if (wahl) { von = Math.min(von, wahl[0]); bis = Math.max(bis, wahl[0]); }
  return { ...ortswahl.lies(hash), art, umfang: teile.get("umfang") === "welt" ? "welt" : "ort", mindest: MINDEST[art].some(([w]) => w === mindest) ? mindest : 0, von, bis, wahl };
}

function schreibe() {
  const angaben = ortswahl.schreibe(zustand);
  let text = "";
  for (const n of ["art", "umfang", "mindest", "von", "bis"]) if (zustand[n] !== VORGABE[n]) text += `&${n}=${zustand[n]}`;
  if (zustand.wahl) text += `&finsternis=${zustand.wahl.join("-")}`;
  history.replaceState(null, "", "#" + (text + angaben).slice(1));
  const f = zeilen[platz()]?.f, tag = f && datumAusJd(eph.swe, tagAm(f.jd));
  const datum = tag ? `#datum=${tag.jahr}-${tag.monat}-${tag.tag}${angaben}` : "#" + angaben.slice(1);
  $("zurkarte").href = "./" + datum;
  $("zumhimmel").href = "himmel.html" + datum;
}

function zeigeFelder() {
  $("art").value = zustand.art;
  $("gebiet").value = zustand.umfang;
  $("mindest").replaceChildren(...MINDEST[zustand.art].map(([wert, text]) => new Option(text, wert)));
  $("mindest").value = zustand.mindest;
  zeigeZeitraum(zustand.von, zustand.bis);
  ortswahl.zeige(zustand);
}

// Liste

const platz = () => zeilen.findIndex(({ f }) => gleich(kennung(f), zustand.wahl));

function passt({ f, o }) {
  if (zustand.umfang === "ort") {
    if (f.art === "sonne") return !!o?.best && o.best.bedeckung > 0 && (zustand.mindest === 101 ? o.vollSichtbar : o.best.bedeckung * 100 >= zustand.mindest);
    return !!o && RANG[o.typ] >= zustand.mindest;
  }
  // Weltweit zählt die größte Finsternis auf der Erde. Prozentangaben gelten nur am Ort, deshalb filtert hier allein „total“.
  return RANG[f.typ] >= (zustand.mindest === 101 ? 101 : f.art === "mond" ? zustand.mindest : 0);
}

// halten: Die gewählte Finsternis bleibt stehen, auch wenn der Filter sie ausschließt, etwa nach einem Ortswechsel.
async function rechne(neu, halten = true) {
  const meiner = ++lauf;
  melde();
  try {
    neu.zone = ortswahl.angaben(neu).zone;
    const schluessel = [neu.art, neu.von, neu.bis].join();
    if (gesammelt?.schluessel !== schluessel) {
      $("angaben").textContent = "Finsternisse werden gesucht";
      const von = jdAusDatum(eph.swe, neu.von, 1, 1), bis = Math.min(JD_MAX, jdAusDatum(eph.swe, neu.bis + 1, 1, 1));
      const liste = await sammle(eph, neu.art, von, bis, async (jd) => {
        $("angaben").textContent = `Finsternisse werden gesucht, bis ${jahrtext(datumAusJd(eph.swe, jd).jahr)}`;
        await new Promise((weiter) => setTimeout(weiter));
        return meiner === lauf;
      });
      if (meiner !== lauf || !liste) return;
      gesammelt = { schluessel, liste };
    }
    const oertlich = erstelleOertlich(eph, ortswahl.beobachter(neu)), alle = [];
    let zuletzt = performance.now();
    for (const f of gesammelt.liste) {
      alle.push({ f, o: f.art === "sonne" ? oertlich.sonne(f) : oertlich.mond(f) });
      if (performance.now() - zuletzt > 40) {
        $("angaben").textContent = `Ablauf am Ort wird gerechnet, ${alle.length} von ${gesammelt.liste.length}`;
        await new Promise((weiter) => setTimeout(weiter));
        if (meiner !== lauf) return;
        zuletzt = performance.now();
      }
    }
    zustand = neu;
    zeilen = alle.filter((z) => passt(z) || (halten && gleich(kennung(z.f), neu.wahl)));
    anOrt = oertlich;
    gezeigt = SEITENLAENGE;
    if (platz() < 0) {
      const jetzt = Date.now() / 864e5 + 2440587.5;
      const naechste = zeilen.find(({ f }) => f.jd > jetzt) ?? zeilen.at(-1);
      zustand.wahl = naechste ? kennung(naechste.f) : null;
    }
    zeigeFelder();
    zeigeListe();
    zeigeEinzeln();
    schreibe();
  } catch (fehler) {
    if (meiner === lauf) melde(fehler.message);
  }
}

const artAmOrt = (o, f) => (f.art === "sonne"
  ? !o?.best ? "nicht sichtbar" : o.vollSichtbar ? `${TYPNAMEN[o.typ]}, ${kurzdauer(o.kontakte[3] - o.kontakte[1])}` : `${prozent(o.best.bedeckung)} bedeckt`
  : !o ? "nicht sichtbar" : TYPNAMEN[o.typ] + (o.ganz ? "" : ", zum Teil"));

function zeigeListe() {
  const sonne = zustand.art === "sonne";
  $("liste").hidden = false;
  $("listentitel").textContent = `${sonne ? "Sonnen" : "Mond"}finsternisse ${jahrtext(zustand.von)} bis ${jahrtext(zustand.bis)}, ` +
    (zustand.umfang === "ort" ? `sichtbar in ${ortswahl.angaben(zustand).kurz}` : "weltweit");
  const i = platz();
  while (i >= gezeigt) gezeigt += SEITENLAENGE;
  $("treffer").replaceChildren(...zeilen.slice(0, gezeigt).map(({ f, o }) => {
    const tag = tagAm(o?.best?.jd ?? o?.best ?? f.jd), knopf = element("a", { href: `#finsternis=${kennung(f).join("-")}` }, datumstext(eph.swe, tag));
    knopf.addEventListener("click", (e) => { e.preventDefault(); waehle(f); });
    const zeile = element("tr", {}, element("th", { scope: "row" }, knopf), element("td", {}, TYPNAMEN[f.typ]), element("td", {}, artAmOrt(o, f)));
    const felder = !o || (sonne && !o.best) ? ["–", "–", "–", "–"]
      : sonne ? [uhr(o.sichtbar[0][0], tag), uhr(o.best.jd, tag), uhr(o.sichtbar.at(-1)[1], tag), null]
      : (() => { const k = f.kontakte.kern ?? f.kontakte.halb; return [uhr(k[0], tag), uhr(f.jd, tag), uhr(k[1], tag), null]; })();
    if (felder[3] === null) felder[3] = `${zahl(Math.max(0, anOrt.himmel.stand(sonne ? o.best.jd : o.best, sonne ? 0 : 1).hoehe), 0)}°`;
    zeile.append(...felder.map((x) => element("td", {}, x)));
    if (gleich(kennung(f), zustand.wahl)) zeile.setAttribute("aria-current", "true");
    return zeile;
  }));
  const anzahl = zeilen.filter(passt).length;
  $("anzahl").textContent = anzahl ? `${anzahl} ${anzahl === 1 ? "Finsternis" : "Finsternisse"}${zeilen.length > gezeigt ? `, ${gezeigt} davon gezeigt` : ""}. Ein Klick auf das Datum zeigt sie oben.${sonne ? "" : " Anfang und Ende gelten für den Kernschatten, wenn es einen gibt, auch unter dem Horizont."}`
    : "Keine Treffer. Ein längerer Zeitraum oder eine kleinere Untergrenze hilft.";
  $("mehr").hidden = zeilen.length <= gezeigt;
  $("mehr").textContent = `${Math.min(SEITENLAENGE, zeilen.length - gezeigt)} weitere zeigen`;
}

function waehle(f) {
  zustand = { ...zustand, wahl: kennung(f) };
  zeigeListe();
  zeigeEinzeln();
  schreibe();
  $("datum").scrollIntoView({ block: "nearest" });
}

// Einzelne Finsternis

function zeigeEinzeln() {
  const i = platz();
  $("einzeln").hidden = i < 0;
  bild = null;
  if (i < 0) {
    $("datum").textContent = "Keine Finsternis gefunden";
    $("angaben").textContent = ortswahl.beschreibung(zustand, [jdAusDatum(eph.swe, zustand.von, 1, 1)]);
    return;
  }
  const { f, o } = zeilen[i], tag = tagAm(o?.best?.jd ?? o?.best ?? f.jd), sonne = f.art === "sonne";
  for (const [id, z, text] of [["vorige", zeilen[i - 1], "Vorige"], ["naechste", zeilen[i + 1], "Nächste"]]) {
    $(id).disabled = !z;
    $(id).textContent = z ? `${text}: ${datumstext(eph.swe, tagAm(z.f.jd))}` : `${text}: keine`;
    $(id).onclick = z ? () => waehle(z.f) : null;
  }
  $("datum").textContent = datumstext(eph.swe, tag);
  const amOrt = sonne
    ? !o ? "hier nicht zu sehen" : !o.best ? "hier unter dem Horizont" : o.vollSichtbar ? `hier ${TYPNAMEN[o.typ]}` : `hier zu ${prozent(o.best.bedeckung)} bedeckt`
    : !o ? "hier unter dem Horizont" : o.ganz ? "hier ganz zu sehen" : "hier zum Teil zu sehen";
  const weltweit = { total: "Totale ", ringfoermig: "Ringförmige ", hybrid: "Hybride ", partiell: "Partielle ", halbschatten: "Halbschatten-" }[f.typ];
  $("ueberschrift").textContent = `${weltweit}${f.typ === "halbschatten" ? "Mondfinsternis" : sonne ? "Sonnenfinsternis" : "Mondfinsternis"}, ${amOrt}`;
  $("angaben").textContent = ortswahl.beschreibung(zustand, [f.jd]);
  const { jahr } = datumAusJd(eph.swe, f.jd), delta = eph.swe.deltat(f.jd);
  $("warnung").textContent = jahr < 1600 || jahr > 2150
    ? `Achtung: Die Drehung der Erde ist für diese Zeit nur geschätzt (Delta T hier ${delta * 24 >= 2 ? `${zahl(delta * 24)} Stunden` : `${zahl(delta * 1440, 0)} Minuten`}). Je 4 Minuten Fehler verschieben sich Streifen und Uhrzeiten um 1° in der Länge, ` +
      "in alter Zeit können es viele Grad sein." : "";
  if (sonne) zeigeSonne(f, o, tag, anOrt); else zeigeMond(f, o, tag, anOrt);
  zeichne();
}

function fuelle(titel, spalte, reihen, daten) {
  $("kontakttitel").textContent = titel;
  $("wertspalte").textContent = spalte;
  $("kontakte").replaceChildren(...reihen.sort((a, b) => a.jd - b.jd).map((r) => {
    const zeile = element("tr", r.unten ? { className: "aus" } : {}, element("th", { scope: "row" }, r.name));
    zeile.append(...[r.uhr, r.unten ? "unter dem Horizont" : `${zahl(Math.max(0, r.hoehe))}°`, r.unten ? "" : `${zahl(r.richtung, 0)}° ${richtungstext(r.richtung)}`, r.wert].map((x) => element("td", {}, x)));
    return zeile;
  }));
  $("daten").replaceChildren(...daten.filter(Boolean).flatMap(([a, b]) => [element("dt", {}, a), element("dd", {}, b)]));
}

// Auf- und Untergänge während der Finsternis als eigene Zeilen
const horizont = (sichtbar, von, bis, was) => sichtbar.flatMap(([a, b]) => [
  ...(a > von + 1e-6 ? [{ jd: a, name: `${was}aufgang` }] : []), ...(b < bis - 1e-6 ? [{ jd: b, name: `${was}untergang` }] : [])]);

function zeigeSonne(f, o, tag, oertlich) {
  const { swe } = eph, g = groesste(eph, f);
  const daten = [["Weltweit", `${TYPNAMEN[f.typ]}, Höhepunkt ${uhrzeit("UT", f.jd, 0, tagesbeginn(f.jd))} UT bei ${koordinaten({ breite: +g.breite.toFixed(1), laenge: +g.laenge.toFixed(1) })}`],
    g.dauer && [f.typ === "ringfoermig" ? "Dauer der Ringform dort" : "Dauer der Totalität dort", kurzdauer(g.dauer)],
    g.streifen && ["Breite des Streifens", `${zahl(g.streifen, 0)} km`]];
  let stadien = null;
  if (o) {
    const [c1, c2, m, c3, c4] = o.kontakte, wort = o.typ === "total" ? "Totalität" : "Ringform";
    const oben = (jd) => o.sichtbar.some(([a, b]) => jd >= a - 1e-6 && jd <= b + 1e-6);
    const reihe = (jd, name) => ({ jd, name, uhr: uhr(jd, tag), unten: !oben(jd), ...oertlich.himmel.stand(jd, 0), wert: prozent(oertlich.bedeckung(jd).bedeckung) });
    const punkte = [[c1, "Anfang"], [c2, `Anfang der ${wort}`], [m, "Höhepunkt"], [c3, `Ende der ${wort}`], [c4, "Ende"]].filter(([jd]) => jd);
    fuelle("Ablauf am Ort", "Bedeckt", [...punkte, ...horizont(o.sichtbar, c1, c4, "Sonnen").map((x) => [x.jd, x.name])].map(([jd, name]) => reihe(jd, name)), [
      ["Am Ort", o.best ? (o.vollSichtbar ? TYPNAMEN[o.typ] : "partiell") : "Sonne unter dem Horizont"],
      o.vollSichtbar && [`Dauer der ${wort}`, kurzdauer(c3 - c2)],
      o.best && ["Größte Bedeckung", `${prozent(o.best.bedeckung)}, Größe ${zahl(o.best.groesse, 3)}`],
      o.best && ["Zu sehen", `${dauer(o.sichtbar.reduce((s, [a, b]) => s + b - a, 0))}${o.sichtbar[0][1] - o.sichtbar[0][0] < c4 - c1 - 1e-6 ? ` von ${dauer(c4 - c1)}` : ""}`],
      ...daten]);
    const zeiten = [c1, c1 + (m - c1) / 3, c1 + ((m - c1) * 2) / 3, m, m + (c4 - m) / 3, m + ((c4 - m) * 2) / 3, c4];
    stadien = zeiten.map((jd) => ({ ...oertlich.ansicht(jd), zeit: uhrzeit(zustand.zone, jd, zustand.ort.laenge, tagAm(jd)), text: oben(jd) ? prozent(oertlich.bedeckung(jd).bedeckung) : "unter dem Horizont", unten: !oben(jd) }));
  } else fuelle("Der Schatten des Mondes trifft diesen Ort nicht.", "Bedeckt", [], daten);
  $("ablauftext").textContent = stadien ? "Die Sonne, wie sie am Ort am Himmel steht, der Zenit ist oben. Stadien unter dem Horizont sind blass." : "";
  $("welttext").textContent = "Farbe: größte Bedeckung, die dort bei Sonne über dem Horizont zu sehen ist." +
    (f.zentral ? ` Die Linie ist die Mitte des Streifens, in dem die Finsternis ${f.typ === "hybrid" ? "total oder ringförmig" : TYPNAMEN[f.typ]} ist, der Punkt ihr Höhepunkt.` : "") + " Ein Klick auf die Karte wählt den Ort.";
  $("legende").innerHTML = ["unter 25 %", "ab 25 %", "ab 50 %", "ab 75 %", "ab 90 %"].map((t, i) => `<li><svg class="farbe" viewBox="0 0 1 1" aria-hidden="true"><rect class="sicht${i}" width="1" height="1"/></svg>${t}</li>`).join("");
  bild = { ablauf: (svg) => (stadien ? zeichneAblauf(svg, stadien, o.typ === "total") : leere(svg)),
    welt: { gitter: bedeckungsgitter(swe, f), schwellen: [1e-6, 0.25, 0.5, 0.75, 0.9], art: "sicht", linie: zentrallinie(swe, f), groesste: g, ort: zustand.ort } };
}

function zeigeMond(f, o, tag, oertlich) {
  const { swe } = eph, { halb, kern, total } = f.kontakte, bahn = mondbahn(swe, f);
  const oben = (jd) => !!o && o.sichtbar.some(([a, b]) => jd >= a - 1e-6 && jd <= b + 1e-6);
  const punkte = [[halb[0], "Eintritt Halbschatten"], kern && [kern[0], "Eintritt Kernschatten"], total && [total[0], "Anfang der Totalität"], [f.jd, "Höhepunkt"],
    total && [total[1], "Ende der Totalität"], kern && [kern[1], "Austritt Kernschatten"], [halb[1], "Austritt Halbschatten"]].filter(Boolean);
  // Anteil des Monddurchmessers im Kernschatten
  const tiefe = (jd) => { const { x, y, rm } = bahn.lage(jd); return Math.max(0, (bahn.kern + rm - Math.hypot(x, y)) / (2 * rm)); };
  const alle = [...punkte, ...(o ? horizont(o.sichtbar, halb[0], halb[1], "Mond").map((x) => [x.jd, x.name]) : [])];
  fuelle("Ablauf, überall auf der Erde zur selben Zeit", "Im Kernschatten", alle.map(([jd, name]) => ({ jd, name, uhr: uhr(jd, tag), unten: !oben(jd), ...oertlich.himmel.stand(jd, 1), wert: `${zahl(Math.min(100, tiefe(jd) * 100), 0)} %` })), [
    ["Am Ort", !o ? "Mond unter dem Horizont" : o.ganz ? "von Anfang bis Ende zu sehen" : `zum Teil zu sehen, dabei ${TYPNAMEN[o.typ]}`],
    total && ["Dauer der Totalität", dauer(total[1] - total[0])], kern && ["Im Kernschatten", dauer(kern[1] - kern[0])], ["Mit Halbschatten", dauer(halb[1] - halb[0])],
    ["Größe", f.typ === "halbschatten" ? `${zahl(f.halbgroesse, 3)} im Halbschatten` : zahl(f.groesse, 3)], ["Höhepunkt", `${uhrzeit("UT", f.jd, 0, tagesbeginn(f.jd))} UT`]]);
  $("ablauftext").textContent = "Weg des Mondes durch den Schatten der Erde, Norden ist oben. Der Mond zieht von rechts nach links." + (f.typ === "halbschatten" ? " Eine Finsternis nur im Halbschatten fällt mit bloßem Auge kaum auf." : "");
  $("welttext").textContent = `Wo der Mond ${kern ? "im Kernschatten" : "im Halbschatten"} zu sehen ist. Ein Klick auf die Karte wählt den Ort.`;
  $("legende").innerHTML = ["zum Teil", "von Anfang bis Ende"].map((t, i) => `<li><svg class="farbe" viewBox="0 0 1 1" aria-hidden="true"><rect class="mondsicht${i}" width="1" height="1"/></svg>${t}</li>`).join("");
  const stationen = punkte.map(([jd, name]) => ({ ...bahn.lage(jd), name, zeit: uhrzeit(zustand.zone, jd, zustand.ort.laenge, tagAm(jd)) }));
  bild = { ablauf: (svg) => zeichneSchatten(svg, bahn, stationen), welt: { gitter: mondgitter(swe, f), schwellen: [1, 2], art: "mondsicht", ort: zustand.ort } };
}

const leere = (svg) => { svg.innerHTML = ""; svg.style.height = "0"; };
function zeichne() {
  if (!bild) return;
  bild.ablauf($("ablauf"));
  if (land) zeichneWelt($("welt"), land, bild.welt);
}

function ausAdresse() {
  const neu = lies(location.hash);
  // Anklicken eines Datums in der Liste ändert die Adresse selbst; hier kommen nur fremde Änderungen an.
  return rechne(neu);
}

function verdrahte() {
  $("filter").addEventListener("submit", (e) => {
    e.preventDefault();
    try {
      const [von, bis] = liesZeitraum();
      if (von < -1999 || bis > 3000) throw new RangeError("Diese Seite rechnet von 2000 v. Chr. bis 3000 n. Chr.");
      rechne({ ...zustand, art: $("art").value, umfang: $("gebiet").value, mindest: Number($("mindest").value), von, bis, wahl: zustand.art === $("art").value && zustand.wahl && zustand.wahl[0] >= von && zustand.wahl[0] <= bis ? zustand.wahl : null }, false);
    } catch (fehler) {
      melde(fehler.message);
    }
  });
  $("filter").noValidate = true;
  $("art").addEventListener("change", () => $("mindest").replaceChildren(...MINDEST[$("art").value].map(([wert, text]) => new Option(text, wert))));
  $("mehr").addEventListener("click", () => { gezeigt += SEITENLAENGE; zeigeListe(); });
  $("welt").addEventListener("click", (e) => rechne({ ...zustand, ort: ortAusKlick($("welt"), e) }));
  addEventListener("hashchange", ausAdresse);
  new ResizeObserver(() => bild?.ablauf($("ablauf"))).observe($("einzeln"));
}

$("version").textContent = VERSION;
try {
  [eph, ortswahl] = await Promise.all([erstelleEphemeride(initSwe3, new URL("../ephe/", import.meta.url).href),
    erstelleOrtswahl($("ortsfelder"), { hole: () => zustand, aendere: (teil) => rechne({ ...zustand, ...teil }), melde })]);
  ladeLand().then((l) => { land = l; zeichne(); }, () => melde("Die Weltkarte ließ sich nicht laden."));
  await ausAdresse();
  verdrahte();
  $("bedienung").disabled = false;
} catch (fehler) {
  melde("Die Seite konnte nicht starten: " + fehler.message);
}
