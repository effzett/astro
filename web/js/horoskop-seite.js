import initSwe3 from "../swe3wasm/swe3wasm.mjs";
import { liesAdresse, schreibeAdresse } from "./adresse.js";
import { element, richteDruckEin, tabelle } from "./druck.js";
import { erstelleEphemeride } from "./ephemeride.js";
import { gradImZeichen, HAEUSER, horoskop, ZEICHEN, zeichenVon } from "./horoskop.js";
import { PLANETENZEICHEN, symbol, TIERKREIS, zeichneHoroskop } from "./horoskopbild.js";
import { aspekttext, deutung, elementtext, himmelstext } from "./horoskoptexte.js";
import { astronomischesJahr, datumAusJd, datumstext, historischesJahr, jdAusDatum, MONATE, tagesbeginn } from "./kalender.js";
import { erstelleOrtswahl } from "./ortswahl.js";
import { lokal, weltzeit } from "./ortszeit.js";
import { VERSION } from "./version.js";

const $ = (id) => document.getElementById(id);
let eph, ortswahl, lauf = 0, h = null;
// tag: Kalendertag am Ort als julianischer Tag, um: Minuten seit Mitternacht oder null, wenn unbekannt
let zustand = { tag: null, um: null, haus: "P" };

const melde = (text = "") => { $("meldung").textContent = text; };
const uhr = (um) => `${String(Math.floor(um / 60)).padStart(2, "0")}:${String(um % 60).padStart(2, "0")}`;
const grad = (x) => `${x.toFixed(1).replace(".", ",")}°`;

$("version").textContent = VERSION;
MONATE.forEach((name, i) => $("monat").add(new Option(name, i + 1)));
for (const [id, name] of Object.entries(HAEUSER)) $("haus").add(new Option(name, id));

function jetzt(z) {
  const t = lokal(ortswahl.angaben(z).zone, Date.now() / 864e5 + 2440587.5, z.ort.laenge), tag = tagesbeginn(t);
  return { ...z, tag, um: Math.min(1439, Math.floor((t - tag) * 1440 + 1e-6)) };
}

function lies(hash) {
  const teile = new URLSearchParams(hash.replace(/^#/, "")), zeit = /^(\d{1,2}):(\d{2})$/.exec(teile.get("um") ?? "");
  const um = zeit && Number(zeit[1]) < 24 && Number(zeit[2]) < 60 ? Number(zeit[1]) * 60 + Number(zeit[2]) : null;
  return { ...ortswahl.lies(hash), datum: liesAdresse(hash).datum, um, haus: Object.hasOwn(HAEUSER, teile.get("haus") ?? "") ? teile.get("haus") : "P" };
}

function schreibe() {
  const datum = schreibeAdresse(datumAusJd(eph.swe, zustand.tag), []), angaben = ortswahl.schreibe(zustand);
  history.replaceState(null, "", datum + (zustand.um === null ? "" : `&um=${uhr(zustand.um)}`) + angaben + (zustand.haus === "P" ? "" : `&haus=${zustand.haus}`));
  $("zurkarte").href = "./" + datum + angaben;
  $("zumhimmel").href = "himmel.html" + datum + angaben;
  $("zufinsternis").href = "finsternisse.html#" + angaben.slice(1);
}

function zeigeFelder() {
  const { jahr, monat, tag } = datumAusJd(eph.swe, zustand.tag), j = historischesJahr(jahr);
  $("tag").value = tag; $("monat").value = monat; $("jahr").value = j.jahr; $("aera").value = j.vChr ? "v" : "n";
  $("ohnezeit").checked = $("um").disabled = zustand.um === null;
  if (zustand.um !== null) $("um").value = uhr(zustand.um);
  $("haus").value = zustand.haus;
  $("haus").disabled = zustand.um === null;
  ortswahl.zeige(zustand);
}

// Texte und Zeilen, die Seite und Druckblatt gemeinsam haben
const ueberschrift = () => `Sonne ${ZEICHEN[h.planeten[0].zeichen]}, Mond ${ZEICHEN[h.planeten[1].zeichen]}${h.ac === null ? "" : `, Aszendent ${ZEICHEN[zeichenVon(h.ac)]}`}`;
const mitZeichen = (id, name) => [symbol(PLANETENZEICHEN[id]), name];
function standzeilen() {
  const ort = (laenge) => [symbol(TIERKREIS[zeichenVon(laenge)]), `${gradImZeichen(laenge)} ${ZEICHEN[zeichenVon(laenge)]}`];
  const zeilen = h.planeten.map((p) => [mitZeichen(p.id, p.name + (p.rueck && p.id !== "knoten" ? " (rückläufig)" : "")), ort(p.laenge), p.haus ? String(p.haus) : "–", p.sternbild?.replace("trä", "\u00adträ") ?? "–"]);
  if (h.ac !== null) zeilen.push(["Aszendent (AC)", ort(h.ac), "1", "–"], ["Himmelsmitte (MC)", ort(h.mc), "–", "–"]);
  return zeilen;
}
const zeile = (z) => element("tr", {}, ...z.map((x, i) => element(i ? "td" : "th", i ? {} : { scope: "row" }, ...[x].flat())));
const deutungen = () => [...deutung(h).map((d) => element("div", {}, element("h3", {}, ...(d.planet ? [symbol(PLANETENZEICHEN[d.planet])] : []), ...(d.zeichen === undefined ? [] : [symbol(TIERKREIS[d.zeichen])]), d.titel), element("p", {}, d.text))),
  element("div", {}, element("h3", {}, "Vier Elemente"), element("p", {}, elementtext(h.planeten)))];
const aspektzeilen = () => h.aspekte.map((a) => [aspekttext(a), a.art.name, grad(a.abweichung)]);
const radtext = () => (h.ac === null
  ? "Ohne Uhrzeit gibt es keinen Aszendenten und keine Häuser; gerechnet ist 12 Uhr mittags. Der Mond kann bis zu 7° danebenliegen, 0° Widder liegt links."
  : `Links geht der Tierkreis auf, das ist der Aszendent (AC); oben steht die Himmelsmitte (MC). Häusersystem: ${HAEUSER[h.haus]}.${h.ersatz ? ` ${HAEUSER[zustand.haus]} gibt es so nah am Pol nicht.` : ""}`) +
  " Blau: Trigon und Sextil, rot: Quadrat und Opposition.";
const zeitangabe = () => `${datumstext(eph.swe, zustand.tag)}${zustand.um === null ? ", Uhrzeit unbekannt" : `, ${uhr(zustand.um)} Uhr`}`;

async function zeige(neu, ersatz = false) {
  const meiner = ++lauf;
  melde();
  try {
    const { jahr } = datumAusJd(eph.swe, neu.tag);
    if (jahr < -1999 || jahr > 3000) throw new RangeError("Diese Seite rechnet von 2000 v. Chr. bis 3000 n. Chr.");
    if (eph.fehlend(neu.tag - 2, neu.tag + 3)) $("angaben").textContent = "Planetendatei wird geladen";
    await Promise.all([eph.bereitstellen(neu.tag - 2, neu.tag + 3), ortswahl.bereit(neu)]);
    if (meiner !== lauf) return;
    const jd = weltzeit(ortswahl.angaben(neu).zone, neu.tag + (neu.um ?? 720) / 1440, neu.ort.laenge);
    h = horoskop(eph.swe, jd, neu.ort, neu.um === null ? null : neu.haus);
    zustand = neu;
    zeigeFelder();
    schreibe();
    $("titel").textContent = ueberschrift();
    $("angaben").textContent = `${zeitangabe()}. ${ortswahl.beschreibung(neu, [jd])}`;
    $("radtext").textContent = radtext();
    $("staende").replaceChildren(...standzeilen().map(zeile));
    $("deutung").replaceChildren(...deutungen());
    $("aspekte").replaceChildren(...aspektzeilen().map(zeile));
    $("himmelstext").textContent = himmelstext(h);
    $("hinweis").textContent = jahr < 1600 || jahr > 2150 ? "Für diese Zeit ist die Drehung der Erde nur geschätzt. Aszendent und Häuser können deshalb deutlich danebenliegen." : "";
    $("ergebnis").hidden = false;
    zeichneHoroskop($("rad"), h);
  } catch (fehler) {
    if (meiner !== lauf) return;
    if (!ersatz) await zeige(zustand.tag === null ? jetzt(neu) : zustand, true);
    melde(fehler.message);
  }
}

// Druckblätter

function berichte() {
  if (!h) throw new Error("Noch gibt es kein Horoskop zum Drucken.");
  const name = $("name").value.trim(), titel = name ? `Horoskop für ${name}` : "Horoskop";
  const unter = `${ueberschrift()}. ${$("angaben").textContent}`;
  const rad = (b, breite) => b.bild("Horoskopkreis", (svg) => zeichneHoroskop(svg, h), { klasse: "horoskoprad", breite, text: radtext() }).classList.add("mittig");
  const spass = "Nur zum Spaß: Die Stände sind gerechnet, die Deutung ist frei erfunden.";
  return [{
    id: "ganz", titel: "Horoskop mit Deutung",
    baue(b) {
      b.kopf(titel, unter);
      rad(b, "500px");
      b.fuege(tabelle(["", "Zeichen", "Haus", "Sternbild am Himmel"], standzeilen(), "fett"));
      if ($("hinweis").textContent) b.text($("hinweis").textContent, "klein");
      b.neu();
      b.fuege(element("h2", {}, "Was die Sterne dazu sagen würden, wenn sie könnten"), element("div", { className: "deutung" }, ...deutungen()));
      const zeilen = aspektzeilen();
      if (zeilen.length) b.fuege(element("h2", {}, "Wer mit wem"), tabelle(["", "Aspekt", "Abweichung"], zeilen.slice(0, Math.max(3, Math.floor((b.rest - 190) / 21)))));
      b.fuege(element("h2", {}, "Und der wirkliche Himmel?"));
      b.text(himmelstext(h));
      b.text(spass, "klein");
    },
  }, {
    id: "bild", titel: "Nur der Kreis, groß",
    baue(b) {
      b.kopf(titel, unter);
      rad(b, "690px");
      b.text(spass, "klein");
    },
  }];
}

async function ausAdresse() {
  const { datum, ...rest } = lies(location.hash);
  await ortswahl.bereit(rest); // „jetzt“ hängt an der Zeitzone
  try {
    return zeige(datum ? { ...rest, tag: jdAusDatum(eph.swe, ...datum) } : jetzt(rest));
  } catch (fehler) {
    return zeige(jetzt(rest)).then(() => melde(fehler.message));
  }
}

function verdrahte() {
  richteDruckEin(berichte);
  $("geburt").noValidate = true;
  $("geburt").addEventListener("submit", (e) => {
    e.preventDefault();
    try {
      const jahr = Number($("jahr").value), zeit = /^(\d\d):(\d\d)/.exec($("um").value);
      if (!(jahr >= 1)) throw new RangeError("Ein Jahr 0 gibt es in dieser Zählung nicht: Auf 1 v. Chr. folgt 1 n. Chr.");
      if (!zeit && !$("ohnezeit").checked) throw new RangeError("Bitte eine Uhrzeit eingeben oder „Uhrzeit unbekannt“ anhaken.");
      zeige({ ...zustand, haus: $("haus").value, um: $("ohnezeit").checked ? null : Number(zeit[1]) * 60 + Number(zeit[2]),
        tag: jdAusDatum(eph.swe, astronomischesJahr(jahr, $("aera").value === "v"), Number($("monat").value), Number($("tag").value)) });
    } catch (fehler) {
      melde(fehler.message);
    }
  });
  $("ohnezeit").addEventListener("change", () => { $("um").disabled = $("haus").disabled = $("ohnezeit").checked; });
  $("jetzt").addEventListener("click", () => zeige(jetzt(zustand)));
  addEventListener("hashchange", ausAdresse);
  new ResizeObserver(() => h && zeichneHoroskop($("rad"), h)).observe($("rad"));
}

try {
  [eph, ortswahl] = await Promise.all([erstelleEphemeride(initSwe3, new URL("../ephe/", import.meta.url).href),
    erstelleOrtswahl($("ortsfelder"), { hole: () => zustand, aendere: (teil) => zeige({ ...zustand, ...teil }), melde, luft: false })]);
  await ausAdresse();
  verdrahte();
  $("bedienung").disabled = false;
} catch (fehler) {
  melde("Die Seite konnte nicht starten: " + fehler.message);
}
