import {} from "./browser.js";
import initSwe3 from "../swe3wasm/swe3wasm.mjs";
import { schreibeAdresse } from "./adresse.js";
import { ARTEN, bedingungstext, HOECHSTENS, kurzname, liesSuche, pruefe, schreibeSuche, unbeteiligt, werttext } from "./bedingungen.js";
import { erstelleEphemeride, KOERPER } from "./ephemeride.js";
import { element, richteDruckEin, SEITEN, zeichneZeitstrahl } from "./druck.js";
import { dauertext, finde, zeitraum } from "./finde.js";
import { datumAusJd, datumstext, historischesJahr, tagesbeginn } from "./kalender.js";
import { anzeigestunde } from "./suche.js";
import { VERSION } from "./version.js";
import { liesZeitraum, zeigeZeitraum } from "./zeitfelder.js";

const $ = (id) => document.getElementById(id);
const SEITENLAENGE = 50, GRENZE = 5000, MB_JE_DATEI = 2.5;
const NAME = Object.fromEntries(KOERPER.map((k) => [k.id, k.name]));
const VORGABE = { bedingungen: [neueBedingung("himmel")], von: 1900, bis: 2100 };

let eph, lauf = 0, naechsteNr = 0;
let gesucht = null, treffer = [], gezeigt = SEITENLAENGE;

function neueBedingung(art) {
  const { koerper, von, bis } = ARTEN[art].vorgabe;
  return { art, koerper: [...koerper], von, bis };
}
const jahrtext = (jahr) => { const h = historischesJahr(jahr); return h.jahr + (h.vChr ? " v. Chr." : ""); };
const melde = (text = "") => { $("meldung").textContent = text; };

// Formular

function baueZeile(b) {
  const a = ARTEN[b.art], nr = ++naechsteNr;
  const art = element("select", { className: "art" }, ...Object.entries(ARTEN).map(([id, x]) => new Option(x.titel, id, false, id === b.art)));
  const koerper = a.wahl === "mehrere"
    ? [element("div", { className: "auswahl", role: "group", ariaLabel: "Himmelskörper" }, ...a.koerper.map((id) =>
      element("label", {}, element("input", { type: "checkbox", className: "koerper", value: id, checked: b.koerper.includes(id) }), NAME[id])))]
    : b.koerper.map((gewaehlt, i) => element("label", {}, a.wahl === 1 ? "Himmelskörper" : `${i + 1}. Himmelskörper`,
      element("select", { className: "koerper" }, ...a.koerper.map((id) => new Option(NAME[id], id, false, id === gewaehlt)))));
  const zahl = (klasse, wert) => element("input", { type: "number", className: klasse, min: 0, step: "any", required: true, value: String(wert), ...(Number.isFinite(a.max) ? { max: a.max } : {}) });
  const weg = element("button", { type: "button", className: "weg" }, "Entfernen");
  weg.addEventListener("click", () => { zeile.remove(); nachAenderung(); });
  const zeile = element("div", { className: "bedingung", role: "group" });
  zeile.setAttribute("aria-label", a.titel);
  const hilfe = element("p", { className: "hilfe", id: `hilfe${nr}` }, a.hilfe);
  art.setAttribute("aria-describedby", hilfe.id);
  art.addEventListener("change", () => {
    const neu = baueZeile(neueBedingung(art.value));
    zeile.replaceWith(neu);
    neu.querySelector(".art").focus();
    nachAenderung();
  });
  zeile.append(element("div", { className: "reihe" }, element("label", {}, "Bedingung", art), ...koerper,
    element("div", { className: "paar" }, element("label", {}, "von", zahl("von", b.von)), element("label", {}, "bis", zahl("bis", b.bis)), element("span", { className: "einheit" }, a.einheit)),
    weg), hilfe);
  return zeile;
}

function zeigeFormular({ bedingungen, von, bis }) {
  $("bedingungen").replaceChildren(...bedingungen.map(baueZeile));
  zeigeZeitraum(von, bis);
  nachAenderung();
}

function liesFormular() {
  const bedingungen = [...$("bedingungen").children].map((zeile) => {
    const art = zeile.querySelector(".art").value;
    const felder = [...zeile.querySelectorAll(".koerper")];
    const zahl = (klasse) => { const text = zeile.querySelector(klasse).value; return text === "" ? NaN : Number(text); };
    const b = { art, koerper: felder.filter((f) => f.type !== "checkbox" || f.checked).map((f) => f.value), von: zahl("input.von"), bis: zahl("input.bis") };
    pruefe(b);
    return b;
  });
  const [von, bis] = liesZeitraum();
  if (von < -12999 || bis > 16997) throw new RangeError("Die Daten reichen von 13000 v. Chr. bis 16997.");
  return { bedingungen, von, bis };
}

const dateien = (s) => eph.fehlend(...zeitraum(eph.swe, s.von, s.bis));

function nachAenderung() {
  const zeilen = [...$("bedingungen").children];
  $("mehrbedingung").disabled = zeilen.length >= HOECHSTENS;
  zeilen.forEach((z) => { z.querySelector(".weg").hidden = zeilen.length === 1; });
  let text = "";
  try {
    const anzahl = eph && dateien(liesFormular());
    if (anzahl) text = `Für diesen Zeitraum lädt der Browser bis zu ${Math.round(anzahl * MB_JE_DATEI)} MB Planetendaten.`;
  } catch { /* unfertige Eingabe, gemeldet wird erst beim Suchen */ }
  $("umfang").textContent = text;
}

// Suche

function zeigeLauf(an) {
  $("los").hidden = an;
  $("abbrechen").hidden = $("fortschritt").hidden = !an;
  $("liste").hidden = an || !treffer.length;
}

async function starte(s) {
  const meiner = ++lauf;
  gesucht = s;
  treffer = [];
  gezeigt = SEITENLAENGE;
  melde();
  history.replaceState({ gesucht: true }, "", "#" + schreibeSuche(s));
  $("ergebnis").hidden = false;
  $("gesucht").textContent = `${s.bedingungen.map(bedingungstext).join("; ")}, ${jahrtext(s.von)} bis ${jahrtext(s.bis)}`;
  $("anzahl").textContent = "Suche läuft";
  $("fortschritt").value = 0;
  zeigeLauf(true);
  const [von, bis] = zeitraum(eph.swe, s.von, s.bis);
  let stelle = von, voll = false;
  try {
    const fertig = await finde(eph, s.bedingungen, von, bis, {
      treffer: (t) => { treffer.push(t); voll = treffer.length >= GRENZE; return !voll; },
      pause: async (jd) => {
        stelle = jd;
        $("fortschritt").value = (jd - von) / (bis - von);
        $("anzahl").textContent = `Durchsucht bis ${jahrtext(datumAusJd(eph.swe, jd).jahr)}, bisher ${anzahltext(treffer.length)}`;
        await new Promise((weiter) => setTimeout(weiter));
        return meiner === lauf;
      },
    });
    if (meiner !== lauf) return;
    const bisher = voll ? ` Bei ${GRENZE} ist Schluss, durchsucht bis ${datumstext(eph.swe, tagesbeginn(treffer.at(-1).ende))}. Ein kürzerer Zeitraum oder engere Bedingungen helfen.` : "";
    if (fertig) zeigeErgebnis(bisher);
  } catch (fehler) {
    if (meiner !== lauf) return;
    zeigeErgebnis(` Die Suche brach bei ${datumstext(eph.swe, tagesbeginn(stelle))} ab.`);
    melde(fehler.message);
  }
}

function brichAb() {
  lauf++;
  zeigeErgebnis(" Abgebrochen, das Ergebnis ist unvollständig.");
}

const anzahltext = (n) => (n === 1 ? "1 Treffer" : `${n || "keine"} Treffer`);

let zusatz = "";
function zeigeErgebnis(text = zusatz) {
  zusatz = text;
  zeigeLauf(false);
  const s = gesucht, swe = eph.swe;
  const folge = $("sort").value === "beste" ? treffer.toSorted((a, b) => a.guete - b.guete) : treffer;
  const teil = folge.slice(0, gezeigt);
  const spalte = (text) => element("th", { scope: "col" }, text);
  $("kopf").replaceChildren(spalte("Datum"), spalte("Stunde (TT)"), ...s.bedingungen.map((b) => spalte(kurzname(b))), spalte("Dauer"));
  const ohne = unbeteiligt(s.bedingungen);
  $("treffer").replaceChildren(...teil.map((t) => {
    const tag = tagesbeginn(t.best);
    const link = element("a", { href: "./" + schreibeAdresse(datumAusJd(swe, tag), ohne) + "&" + schreibeSuche(s) }, datumstext(swe, tag));
    return element("tr", {}, element("th", { scope: "row" }, link), element("td", {}, String(anzeigestunde(t.best))),
      ...s.bedingungen.map((b, i) => element("td", {}, werttext(b, t.werte[i]))), element("td", {}, dauertext(t)));
  }));
  const n = anzahltext(treffer.length);
  $("anzahl").textContent = n[0].toUpperCase() + n.slice(1) + (teil.length < treffer.length ? `, ${teil.length} davon gezeigt.` : ".") + text;
  $("mehr").hidden = teil.length === treffer.length;
  $("mehr").textContent = `${Math.min(SEITENLAENGE, treffer.length - teil.length)} weitere zeigen`;
}

// Eine Adresse mit Bedingungen sucht gleich los. Große Datenmengen lädt sie erst auf Knopfdruck,
// außer die Suche lief in diesem Verlaufseintrag schon, etwa nach „Zurück“ von der Karte.
function ausAdresse() {
  const s = liesSuche(location.hash);
  lauf++;
  melde(location.hash.length > 1 && !s ? "Die Bedingungen in der Adresse sind nicht lesbar." : "");
  zeigeFormular(s ?? VORGABE);
  $("ergebnis").hidden = true;
  zeigeLauf(false);
  if (s && (history.state?.gesucht || dateien(s) <= 10)) starte(s);
}

// Druckblatt

function berichte() {
  if (!gesucht || $("abbrechen").hidden === false) throw new Error("Erst suchen, dann drucken.");
  if (!treffer.length) throw new Error("Keine Treffer, also nichts zu drucken.");
  const s = gesucht, swe = eph.swe, viele = s.bedingungen.length > 1, beste = $("sort").value === "beste";
  return [{
    id: "liste", titel: "Liste der Treffer",
    felder: () => [{ id: "spalten", titel: "Spalten", werte: [[1, "1"], [2, "2"]], vorgabe: s.bedingungen.length > 2 ? 1 : 2 }, SEITEN, { id: "strahl", titel: "Zeitstrahl", werte: [[true, "mit"], [false, "ohne"]], vorgabe: true }],
    baue(b, w) {
      b.kopf("Datum finden", `${jahrtext(s.von)} bis ${jahrtext(s.bis)}, ${anzahltext(treffer.length)}, ${beste ? "beste zuerst" : "nach Datum"}`);
      b.fuege(element("h2", {}, viele ? "Bedingungen, alle gleichzeitig erfüllt" : "Bedingung"), element(viele ? "ol" : "p", { className: viele ? "bedingungsliste" : "" }, ...(viele ? s.bedingungen.map((x) => element("li", {}, bedingungstext(x))) : [bedingungstext(s.bedingungen[0])])));
      if (zusatz) b.text(zusatz.trim());
      const jahr = (jd) => { const d = datumAusJd(swe, jd); return d.jahr + (d.monat - 0.5) / 12; };
      if (w.strahl) b.bild("Zeitstrahl", (svg) => zeichneZeitstrahl(svg, treffer.map((t) => ({ jahr: jahr(t.best), wert: t.guete })), { von: s.von, bis: s.bis + 1, text: () => "", jahrtext }), { text: `Jeder Punkt ist ein Treffer; je höher, desto besser ist die ${viele ? "erste " : ""}Bedingung erfüllt.` });
      b.tabelle(["Datum", "Std.", ...s.bedingungen.map((x, i) => (viele ? `${i + 1}.` : "Wert")), "Dauer"],
        (beste ? treffer.toSorted((x, y) => x.guete - y.guete) : treffer).map((t) => [datumstext(swe, tagesbeginn(t.best)), String(anzeigestunde(t.best)), ...s.bedingungen.map((x, i) => werttext(x, t.werte[i])), dauertext(t).replace(/ Stunden?/, " h")]),
        { spalten: w.spalten, seiten: w.seiten, was: "Treffern" });
      b.text(`${viele ? "Die nummerierten Spalten gehören zu den Bedingungen oben. " : ""}Datum und Stunde (Std.) in Terrestrischer Zeit nennen den Zeitpunkt, an dem die ${viele ? "erste " : ""}Bedingung am besten erfüllt ist.`, "klein");
    },
  }];
}

$("version").textContent = VERSION;
richteDruckEin(berichte);
$("suche").addEventListener("input", nachAenderung);
$("suche").addEventListener("submit", (e) => {
  e.preventDefault();
  try {
    starte(liesFormular());
  } catch (fehler) {
    melde(fehler.message);
  }
});
$("suche").noValidate = true; // eigene Meldungen
$("mehrbedingung").addEventListener("click", () => {
  const zeile = baueZeile(neueBedingung("sonnenabstand"));
  $("bedingungen").append(zeile);
  nachAenderung();
  zeile.querySelector(".art").focus();
});
$("abbrechen").addEventListener("click", brichAb);
$("sort").addEventListener("change", () => zeigeErgebnis());
$("mehr").addEventListener("click", () => { gezeigt += SEITENLAENGE; zeigeErgebnis(); });
zeigeFormular(liesSuche(location.hash) ?? VORGABE);
try {
  eph = await erstelleEphemeride(initSwe3, new URL("../ephe/", import.meta.url).href);
  $("felder").disabled = $("los").disabled = false;
  addEventListener("hashchange", ausAdresse);
  ausAdresse();
} catch (fehler) {
  melde("Der Rechenkern konnte nicht starten: " + fehler.message);
}
