import {} from "./browser.js";
import initSwe3 from "../swe3wasm/swe3wasm.mjs";
import { bedingungstext, kurzname, liesSuche, schreibeSuche, werttext } from "./bedingungen.js";
import { erstelleEphemeride, JD_MAX, JD_MIN, KOERPER } from "./ephemeride.js";
import { dauertext, nachbartreffer, trefferAmTag, zeitraum } from "./finde.js";
import { astronomischesJahr, datumAusJd, datumstext, historischesJahr, jdAusDatum, MONATE, plusJahre, tagesbeginn, tagtext } from "./kalender.js";
import { element, richteDruckEin, tabelle as drucktabelle } from "./druck.js";
import { liesAdresse, ortsteil, schreibeAdresse } from "./adresse.js";
import { filtere, gradtext, ladeListe, LISTEN, liesWahl, nachbarn, schreibeWahl, schwelle } from "./listen.js";
import { zeichneBand, zeichneDraufsicht } from "./ansicht.js";
import { gemeint } from "./beschriftung.js";
import { monatstage, wochentag } from "./monat.js";
import { steckbrief } from "./steckbrief.js";
import { anzeigestunde } from "./suche.js";
import { VERSION } from "./version.js";

const $ = (id) => document.getElementById(id);
const zahl = (stellen) => new Intl.NumberFormat("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen, signDisplay: "negative" });
const grad = zahl(2), ae = zahl(3), tage = zahl(1);

$("version").textContent = VERSION;
MONATE.forEach((name, i) => $("monat").add(new Option(name, i + 1)));
for (const k of KOERPER) $("koerper").add(new Option(k.name, k.id));
// Die Zeilen entstehen einmal; beim Abspielen ändern sich nur die Zahlen, damit die Häkchen klickbar bleiben.
$("tabelle").innerHTML = KOERPER.map((k) => `<tr><th scope="row"><label><input type="checkbox" value="${k.id}" checked>${k.name}</label></th>` +
  "<td></td>".repeat(4) + "</tr>").join("");
const zeilen = [...$("tabelle").rows];
const haken = zeilen.map((zeile) => zeile.querySelector("input"));
const ausgeblendet = new Set();

let eph, jd, staende, laeuft = false, lauf = 0;
let wahl = null, treffer = null; // Liste, aus der die Karte aufgerufen wurde
let ort = ""; // Angaben zum Ort aus der Adresse, nur zum Weiterreichen
let gewaehlt = "", ziele = []; // Himmelskörper des Steckbriefs; Stellen im Bild, die man antippen kann
let suche = null, beschrieben = NaN; // Suche, aus der sie aufgerufen wurde, und der Tag, zu dem ihr Text gehört

const melde = (text = "") => { $("meldung").textContent = text; };

function zeichne() {
  if (!staende) return;
  const sichtbar = staende.filter(({ k }) => !ausgeblendet.has(k.id));
  ziele = zeichneDraufsicht($("draufsicht"), sichtbar, $("massstab").value, gewaehlt);
  zeichneBand($("band"), sichtbar);
}

// Der Steckbrief liest nur mit. Geht dabei etwas schief, bleibt er leer und die Seite läuft weiter.
function zeigeSteckbrief() {
  const stand = staende?.find(({ k }) => k.id === gewaehlt);
  $("steckbrief").hidden = !stand;
  if (!stand) return;
  let paare;
  try {
    paare = steckbrief(eph, jd, stand, staende[0].geo);
  } catch {
    paare = [["Steckbrief", "für dieses Datum nicht verfügbar"]];
  }
  $("steckbrief").replaceChildren(...paare.map(([name, wert]) => element("div", {}, element("dt", {}, name), element("dd", {}, wert))));
}
function waehleKoerper(id) {
  gewaehlt = $("koerper").value = id;
  zeichne();
  zeigeSteckbrief();
}

function blendeAus(ids) {
  ausgeblendet.clear();
  for (const k of KOERPER) if (ids.includes(k.id)) ausgeblendet.add(k.id);
  haken.forEach((h, i) => {
    h.checked = !ausgeblendet.has(h.value);
    zeilen[i].classList.toggle("aus", !h.checked);
  });
  $("alle").checked = !ausgeblendet.size;
  $("alle").indeterminate = ausgeblendet.size > 0 && ausgeblendet.size < KOERPER.length;
  zeichne();
}

function zeigeAngaben() {
  const { gregorianisch } = datumAusJd(eph.swe, jd);
  $("angaben").textContent = `${gregorianisch ? "Gregorianischer" : "Julianischer"} Kalender, julianisches Datum ${tage.format(jd)}`;
}

async function zeige(neu) {
  await eph.bereitstellen(neu);
  const gerechnet = KOERPER.map((k) => ({
    k,
    helio: k.bahn && eph.heliozentrisch(neu, k.nr),
    bahn: k.bahn && eph.bahnstand(neu, k),
    geo: k.id !== "erde" && eph.geozentrisch(neu, k.nr),
  }));
  jd = neu;
  staende = gerechnet;
  const { jahr, monat, tag } = datumAusJd(eph.swe, jd);
  const h = historischesJahr(jahr);
  $("datum").textContent = datumstext(eph.swe, jd);
  zeigeAngaben();
  $("bedienung").disabled = false;
  $("zumhimmel").href = "himmel.html" + schreibeAdresse({ jahr, monat, tag }, []) + ort;
  if (ort) for (const [id, seite] of [["zufinsternis", "finsternisse"], ["zumhoroskop", "horoskop"]]) $(id).href = `${seite}.html#${ort.slice(1)}`;
  $("tag").value = tag;
  $("monat").value = monat;
  $("jahr").value = h.jahr;
  $("aera").value = h.vChr ? "v" : "n";
  staende.forEach(({ helio, geo }, i) => {
    const werte = [geo && grad.format(geo.laenge) + "°", geo && grad.format(geo.breite) + "°",
      helio && grad.format(helio.laenge) + "°", helio && ae.format(helio.abstand)];
    werte.forEach((wert, j) => { zeilen[i].cells[j + 1].textContent = wert || ""; });
  });
  zeichne();
  zeigeSteckbrief();
  zeigeBegegnung();
}

function merkeAdresse() {
  if (jd === undefined) return; // Häkchen während des Ladens; die Adresse folgt mit dem ersten Stand
  history.replaceState(null, "", schreibeAdresse(datumAusJd(eph.swe, jd), [...ausgeblendet]) + (wahl ? "&" + schreibeWahl(wahl) : suche ? "&" + schreibeSuche(suche) : "") + ort);
}

function zeigeBegegnung() {
  if (jd === undefined) return; // beim Start, bevor der erste Stand gerechnet ist
  $("begegnung").hidden = !(wahl && treffer) && !suche;
  if (suche) return beschreibeTreffer();
  if ($("begegnung").hidden) return;
  const { titel, mass } = LISTEN[wahl.liste];
  const { vorige, genau, naechste, platz } = nachbarn(treffer, datumAusJd(eph.swe, jd));
  $("begegnungstext").textContent = genau
    ? `${titel}: ${mass} ${gradtext(genau[4])} um ${genau[3]} h TT. Nr. ${platz} von ${treffer.length} unter ${schwelle(wahl.unter)}, nach Datum.`
    : `${titel}: An diesem Tag steht nichts in der Liste.`;
  for (const [id, zeile, text] of [["vorige", vorige, "Vorige"], ["naechste", naechste, "Nächste"]]) {
    $(id).disabled = !zeile;
    $(id).textContent = zeile ? `${text}: ${tagtext({ jahr: zeile[0], monat: zeile[1], tag: zeile[2] })}` : `${text}: keine`;
  }
  $("zurliste").href = "konstellationen.html#" + schreibeWahl(wahl);
}

const sucheZeitraum = () => zeitraum(eph.swe, suche.von, suche.bis);
// Rechnet weiter, solange nichts anderes gewählt wird, und lässt dem Browser dabei Luft.
const solange = (gilt) => async () => { await new Promise((weiter) => setTimeout(weiter)); return gilt(); };

function richteSucheEin() {
  beschrieben = NaN;
  if (!suche) return;
  $("vorige").textContent = "Voriger Treffer";
  $("naechste").textContent = "Nächster Treffer";
  $("vorige").disabled = $("naechste").disabled = false;
  $("zurliste").href = "datum-finden.html#" + schreibeSuche(suche);
}

async function beschreibeTreffer() {
  if (laeuft) {
    beschrieben = NaN;
    $("begegnungstext").textContent = "Gesucht: " + suche.bedingungen.map(bedingungstext).join("; ") + ".";
    return;
  }
  const tag = tagesbeginn(jd), s = suche;
  if (tag === beschrieben) return;
  beschrieben = tag;
  const gilt = () => beschrieben === tag && suche === s;
  $("begegnungstext").textContent = "Treffer wird gesucht";
  try {
    const t = await trefferAmTag(eph, s.bedingungen, tag, sucheZeitraum(), solange(gilt));
    if (!gilt()) return;
    const bester = t && tagesbeginn(t.best);
    $("begegnungstext").textContent = !t ? "An diesem Tag sind nicht alle Bedingungen erfüllt."
      : bester !== tag ? `Teil eines Treffers, der am ${datumstext(eph.swe, bester)} am besten ist. Dauer: ${dauertext(t)}.`
      : `Treffer um ${anzeigestunde(t.best)} h TT: ${s.bedingungen.map((b, i) => `${kurzname(b)} ${werttext(b, t.werte[i])}`).join("; ")}. Dauer: ${dauertext(t)}.`;
  } catch (fehler) {
    if (gilt()) $("begegnungstext").textContent = fehler.message;
  }
}

function blaettereSuche(richtung) {
  springe(async (gilt) => {
    const vorwaerts = richtung === "naechste", s = suche;
    $("begegnungstext").textContent = "Suche läuft";
    beschrieben = NaN;
    const t = await nachbartreffer(eph, s.bedingungen, tagesbeginn(jd), vorwaerts ? 1 : -1, sucheZeitraum(), solange(gilt));
    if (!gilt()) return;
    if (t) return tagesbeginn(t.best);
    beschreibeTreffer();
    throw new RangeError(`${vorwaerts ? "Danach" : "Davor"} kommt im gesuchten Zeitraum kein Treffer mehr.`);
  });
}

function blaettere(richtung) {
  if (suche) return blaettereSuche(richtung);
  springe(() => jdAusDatum(eph.swe, ...nachbarn(treffer, datumAusJd(eph.swe, jd))[richtung].slice(0, 3)));
}

async function nimmListe() {
  const neu = wahl = liesWahl(location.hash);
  suche = neu ? null : liesSuche(location.hash);
  treffer = null;
  richteSucheEin();
  if (!suche) zeigeBegegnung();
  if (!neu) return;
  try {
    const zeilen = filtere(await ladeListe(neu.liste), neu);
    if (wahl !== neu) return; // inzwischen gilt eine andere Liste
    treffer = zeilen;
    zeigeBegegnung();
  } catch (fehler) {
    if (wahl === neu) melde(fehler.message);
  }
}

function halte() {
  laeuft = false;
  lauf++;
  $("abspielen").textContent = "Abspielen";
}

async function springe(ziel) {
  halte();
  const meiner = lauf;
  try {
    melde();
    const neu = await ziel(() => meiner === lauf);
    if (meiner !== lauf) return;
    if (neu >= JD_MIN && neu <= JD_MAX && eph.fehlend(neu, neu)) {
      if (jd === undefined) $("datum").textContent = datumstext(eph.swe, neu);
      $("angaben").textContent = "Planetendatei wird geladen";
    }
    await eph.bereitstellen(neu);
    if (meiner !== lauf) return; // inzwischen wurde etwas anderes gewählt
    await zeige(neu);
    merkeAdresse();
  } catch (fehler) {
    if (meiner !== lauf) return;
    // Beim Start gibt es noch keinen Stand, auf dem die Seite stehen bleiben könnte.
    if (jd === undefined) await zeige(heute()); else zeigeAngaben();
    melde(fehler.message);
  }
}

async function spiele() {
  if (laeuft) {
    springe(() => tagesbeginn(jd));
    return;
  }
  laeuft = true;
  const meiner = ++lauf;
  $("abspielen").textContent = "Anhalten";
  melde();
  let zuletzt = performance.now();
  try {
    while (meiner === lauf) {
      const jetzt = await new Promise(requestAnimationFrame);
      if (meiner !== lauf) return;
      const neu = jd + Number($("tempo").value) * Math.min(0.1, Math.max(0, jetzt - zuletzt) / 1000);
      zuletzt = jetzt;
      await eph.bereitstellen(neu);
      if (meiner !== lauf) return;
      await zeige(neu);
    }
  } catch (fehler) {
    if (meiner !== lauf) return;
    halte();
    melde(fehler.message);
  }
}

function heute() {
  const d = new Date();
  return jdAusDatum(eph.swe, d.getFullYear(), d.getMonth() + 1, d.getDate());
}

function ausAdresse() {
  const { datum, ohne } = liesAdresse(location.hash);
  ort = ortsteil(location.hash);
  if (ohne) blendeAus(ohne);
  nimmListe();
  return datum ? jdAusDatum(eph.swe, ...datum) : heute();
}

// Druckblätter

const KOPF = ["", "Länge", "Breite", "Länge", "Abstand (AE)"];
function berichte() {
  halte();
  if (!staende) throw new Error("Noch gibt es keinen Stand zum Drucken.");
  const sichtbar = staende.filter(({ k }) => !ausgeblendet.has(k.id));
  if (!sichtbar.length) throw new Error("Es ist kein Himmelskörper angehakt.");
  const tag = tagesbeginn(jd), { jahr, monat, gregorianisch } = datumAusJd(eph.swe, tag), kalender = gregorianisch ? "Gregorianischer Kalender" : "Julianischer Kalender";
  return [{
    id: "stand", titel: "Planetenstand",
    felder: () => [{ id: "massstab", titel: "Abstände", werte: [...$("massstab").options].map((o) => [o.value, o.text]), vorgabe: $("massstab").value }],
    baue(b, w) {
      b.kopf(datumstext(eph.swe, tag), `Planeten in der Ekliptik. 0 Uhr Terrestrische Zeit, ${kalender}, julianisches Datum ${tage.format(tag)}`);
      if (!$("begegnung").hidden && $("begegnungstext").textContent) b.text($("begegnungstext").textContent);
      b.bild("Draufsicht", (svg) => zeichneDraufsicht(svg, sichtbar, w.massstab), { klasse: "draufsicht", breite: "455px", text: "Blick von Norden. Gestrichelt liegt die Bahn südlich der Ekliptik." }).classList.add("mittig");
      const zeilen = sichtbar.map(({ k, helio, geo }) => [k.name, geo ? `${grad.format(geo.laenge)}°` : "", geo ? `${grad.format(geo.breite)}°` : "", helio ? `${grad.format(helio.laenge)}°` : "", helio ? ae.format(helio.abstand) : ""]);
      const t = drucktabelle(KOPF, zeilen, "fett");
      t.tHead.prepend(element("tr", {}, element("th"), element("th", { colSpan: 2 }, "von der Erde aus"), element("th", { colSpan: 2 }, "von der Sonne aus")));
      b.fuege(t);
      b.bild("Himmelsband", (svg) => zeichneBand(svg, sichtbar), { text: "Von der Erde aus gesehen, 10° nördlich und südlich der Ekliptik. Osten liegt links." });
    },
  }, {
    id: "monat", titel: "Längen im Monat",
    felder: () => [{ id: "von", titel: "Gesehen", werte: [["geo", "von der Erde aus"], ["helio", "von der Sonne aus"]], vorgabe: "geo" }],
    async baue(b, w) {
      const liste = sichtbar.filter((s) => s[w.von]).map((s) => s.k), alle = monatstage(eph.swe, jahr, monat), h = historischesJahr(jahr);
      if (!liste.length) throw new Error("Für die angehakten Himmelskörper gibt es diese Längen nicht.");
      await eph.bereitstellen(alle[0], alle.at(-1));
      b.kopf(`${MONATE[monat - 1]} ${h.jahr}${h.vChr ? " v. Chr." : ""}`, `Ekliptikale Länge ${w.von === "geo" ? "von der Erde" : "von der Sonne"} aus, täglich 0 Uhr Terrestrische Zeit, ${kalender}`);
      const rechne = w.von === "geo" ? eph.geozentrisch : eph.heliozentrisch;
      b.tabelle(["Tag", ...liste.map((k) => k.name)], alle.map((t) => {
        const zeile = [`${wochentag(t)} ${datumAusJd(eph.swe, t).tag}.`, ...liste.map((k) => { const x = rechne(t, k.nr); return `${grad.format(x.laenge)}°${x.vLaenge < 0 ? " r" : ""}`; })];
        if (wochentag(t) === "So") zeile.klasse = "sonntag";
        return zeile;
      }));
      b.text(`Längen zählen vom Frühlingspunkt des Tages.${w.von === "geo" ? " r: rückläufig, die Länge nimmt ab." : ""}`, "klein");
    },
  }];
}

function verdrahte() {
  richteDruckEin(berichte);
  $("wahl").addEventListener("submit", (e) => {
    e.preventDefault();
    springe(() => {
      const jahr = Number($("jahr").value);
      if (!(jahr >= 1)) throw new RangeError("Ein Jahr 0 gibt es in dieser Zählung nicht: Auf 1 v. Chr. folgt 1 n. Chr.");
      return jdAusDatum(eph.swe, astronomischesJahr(jahr, $("aera").value === "v"), Number($("monat").value), Number($("tag").value));
    });
  });
  $("heute").addEventListener("click", () => springe(heute));
  $("abspielen").addEventListener("click", spiele);
  for (const knopf of document.querySelectorAll("[data-tage]"))
    knopf.addEventListener("click", () => springe(() => tagesbeginn(jd) + Number(knopf.dataset.tage)));
  for (const knopf of document.querySelectorAll("[data-jahre]"))
    knopf.addEventListener("click", () => springe(() => plusJahre(eph.swe, tagesbeginn(jd), Number(knopf.dataset.jahre))));
  for (const richtung of ["vorige", "naechste"]) $(richtung).addEventListener("click", () => blaettere(richtung));
  $("massstab").addEventListener("change", zeichne);
  $("koerper").addEventListener("change", () => waehleKoerper($("koerper").value));
  const unter = (e) => { const r = $("draufsicht").getBoundingClientRect(); return gemeint(ziele, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); };
  $("draufsicht").addEventListener("click", (e) => { const id = unter(e); if (id) waehleKoerper(id); });
  $("draufsicht").addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") $("draufsicht").classList.toggle("treffer", !!unter(e)); });
  const auswahl = (ids) => { blendeAus(ids); merkeAdresse(); };
  $("tabelle").addEventListener("change", () => auswahl(haken.filter((h) => !h.checked).map((h) => h.value)));
  $("alle").addEventListener("change", () => auswahl($("alle").checked ? [] : KOERPER.map((k) => k.id)));
  addEventListener("hashchange", () => springe(ausAdresse));
  new ResizeObserver(zeichne).observe($("draufsicht"));
}

try {
  eph = await erstelleEphemeride(initSwe3, new URL("../ephe/", import.meta.url).href);
  verdrahte();
  if (location.hash) await springe(ausAdresse);
  else await zeige(heute());
} catch (fehler) {
  melde("Der Rechenkern konnte nicht starten: " + fehler.message);
}
