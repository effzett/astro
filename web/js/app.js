import initSwe3 from "../swe3wasm/swe3wasm.mjs";
import { erstelleEphemeride, KOERPER } from "./ephemeride.js";
import { astronomischesJahr, datumAusJd, datumstext, historischesJahr, jdAusDatum, MONATE, plusJahre, tagesbeginn } from "./kalender.js";
import { liesAdresse, schreibeAdresse } from "./adresse.js";
import { zeichneBand, zeichneDraufsicht } from "./ansicht.js";
import { VERSION } from "./version.js";

const $ = (id) => document.getElementById(id);
const zahl = (stellen) => new Intl.NumberFormat("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen, signDisplay: "negative" });
const grad = zahl(2), ae = zahl(3), tage = zahl(1);

$("version").textContent = VERSION;
MONATE.forEach((name, i) => $("monat").add(new Option(name, i + 1)));
// Die Zeilen entstehen einmal; beim Abspielen ändern sich nur die Zahlen, damit die Häkchen klickbar bleiben.
$("tabelle").innerHTML = KOERPER.map((k) => `<tr><th scope="row"><label><input type="checkbox" value="${k.id}" checked>${k.name}</label></th>` +
  "<td></td>".repeat(4) + "</tr>").join("");
const zeilen = [...$("tabelle").rows];
const haken = zeilen.map((zeile) => zeile.querySelector("input"));
const ausgeblendet = new Set();

let eph, jd, staende, laeuft = false, lauf = 0;

const melde = (text = "") => { $("meldung").textContent = text; };

function zeichne() {
  if (!staende) return;
  const sichtbar = staende.filter(({ k }) => !ausgeblendet.has(k.id));
  zeichneDraufsicht($("draufsicht"), sichtbar, $("massstab").value);
  zeichneBand($("band"), sichtbar);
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
  const { jahr, monat, tag, gregorianisch } = datumAusJd(eph.swe, jd);
  const h = historischesJahr(jahr);
  $("datum").textContent = datumstext(eph.swe, jd);
  $("angaben").textContent = `${gregorianisch ? "Gregorianischer" : "Julianischer"} Kalender, julianisches Datum ${tage.format(jd)}`;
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
}

function merkeAdresse() {
  history.replaceState(null, "", schreibeAdresse(datumAusJd(eph.swe, jd), [...ausgeblendet]));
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
    const neu = ziel();
    melde();
    await eph.bereitstellen(neu);
    if (meiner !== lauf) return; // inzwischen wurde etwas anderes gewählt
    await zeige(neu);
    merkeAdresse();
  } catch (fehler) {
    if (meiner === lauf) melde(fehler.message);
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
  if (ohne) blendeAus(ohne);
  return datum ? jdAusDatum(eph.swe, ...datum) : heute();
}

function verdrahte() {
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
  $("massstab").addEventListener("change", zeichne);
  const auswahl = (ids) => { blendeAus(ids); merkeAdresse(); };
  $("tabelle").addEventListener("change", () => auswahl(haken.filter((h) => !h.checked).map((h) => h.value)));
  $("alle").addEventListener("change", () => auswahl($("alle").checked ? [] : KOERPER.map((k) => k.id)));
  addEventListener("hashchange", () => springe(ausAdresse));
  new ResizeObserver(zeichne).observe($("draufsicht"));
  $("bedienung").disabled = false;
}

try {
  eph = await erstelleEphemeride(initSwe3, new URL("../ephe/", import.meta.url).href);
  await zeige(heute());
  verdrahte();
  if (location.hash) await springe(ausAdresse);
} catch (fehler) {
  melde("Der Rechenkern konnte nicht starten: " + fehler.message);
}
