import initSwe3 from "../swe3wasm/swe3wasm.mjs";
import { schreibeAdresse, liesAdresse } from "./adresse.js";
import { erstelleEphemeride } from "./ephemeride.js";
import { AM_HIMMEL, erstelleHimmel, mondphase, naechstePhasen, PHASEN, phasenname, richtungstext, STUFEN } from "./himmel.js";
import { zeichneHorizont, zeichneJahr, zeichneKarte, zeichneMond, zeichneTag } from "./himmelsbilder.js";
import { astronomischesJahr, datumAusJd, datumstext, historischesJahr, jdAusDatum, MONATE, tagesbeginn } from "./kalender.js";
import { koordinaten, ladeOrte, liesOrt, naechsteStadt, schreibeOrt, sucheOrt, VORGABE } from "./orte.js";
import { dauer, gueltigeZone, lokal, tagesgrenzen, uhrzeit, versatz, weltzeit } from "./ortszeit.js";
import { VERSION } from "./version.js";

const $ = (id) => document.getElementById(id);
const LUFT = { hoehe: 0, druck: 1013.25, temp: 10 };
const ZWEI = ["sonne", "mond"]; // stehen ohne weitere Wahl in den Bildern

let eph, orte, zoneBei, land, lauf = 0, bilder = null;
// tag: julianischer Tag des Kalendertags am Ort. zeit: null (Zone des Ortes) oder ausdrücklich gewählt
let zustand = { tag: null, ort: VORGABE, zeit: null, ...LUFT, zeige: ZWEI };

const melde = (text = "") => { $("meldung").textContent = text; };
const jdJetzt = () => Date.now() / 864e5 + 2440587.5;
const zahl = (x, stellen = 1) => new Intl.NumberFormat("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen, signDisplay: "negative" }).format(x);

$("version").textContent = VERSION;
MONATE.forEach((name, i) => $("monat").add(new Option(name, i + 1)));
// Zeilen und Häkchen entstehen einmal, danach ändern sich nur die Texte. So geht beim Neurechnen kein Klick verloren.
$("koerper").innerHTML = AM_HIMMEL.map((k) => `<tr><th scope="row"><label><input type="checkbox" value="${k.id}">${k.name}</label></th>${"<td></td>".repeat(4)}</tr>`).join("");
const zeilen = [...$("koerper").rows], haken = zeilen.map((z) => z.querySelector("input"));
const farbfeld = (stufe) => `<svg class="farbe" viewBox="0 0 1 1" aria-hidden="true"><rect class="stufe${stufe}" width="1" height="1"/></svg>`;
$("legende").innerHTML = STUFEN.map((s, i) => `<li>${farbfeld(i)}${s.name}</li>`).join("");

// Was sich aus dem Ort ergibt: Name, nächste Stadt, Zeitzone
function ortsangaben({ ort, zeit }) {
  const { stadt, km } = naechsteStadt(orte, ort);
  const inDerStadt = km < 3;
  return { titel: inDerStadt ? stadt.titel : koordinaten(ort), inDerStadt, stadt, ortszone: inDerStadt ? stadt.zone : zoneBei(ort), zone: zeit ?? (inDerStadt ? stadt.zone : zoneBei(ort)) };
}

function schreibe() {
  const { ort, zeit, tag, zeige } = zustand;
  let angaben = `&ort=${schreibeOrt(ort)}` + (zeit ? `&zeit=${zeit.replaceAll("+", "%2B")}` : "");
  for (const [n, vorgabe] of Object.entries(LUFT)) if (zustand[n] !== vorgabe) angaben += `&${n}=${zustand[n]}`;
  const datum = datumAusJd(eph.swe, tag);
  const auswahl = zeige.join() === ZWEI.join() ? "" : `&zeige=${zeige.join(",")}`;
  history.replaceState(null, "", schreibeAdresse(datum, []) + angaben + auswahl);
  $("zurkarte").href = "./" + schreibeAdresse(datum, []) + angaben;
}

function lies(hash) {
  const teile = new URLSearchParams(hash.replace(/^#/, ""));
  const wert = (n, von, bis) => { const x = teile.get(n); return x !== null && x !== "" && Number(x) >= von && Number(x) <= bis ? Number(x) : LUFT[n]; };
  const zeige = teile.get("zeige")?.split(",").filter((id) => AM_HIMMEL.some((k) => k.id === id));
  return {
    ort: liesOrt(teile.get("ort")) ?? VORGABE, zeit: gueltigeZone(teile.get("zeit")) ? teile.get("zeit") : null,
    hoehe: wert("hoehe", -430, 9000), druck: wert("druck", 300, 1100), temp: wert("temp", -90, 60), zeige: zeige ?? ZWEI,
    datum: liesAdresse(hash).datum,
  };
}

function zeigeFelder({ stadt, inDerStadt, ortszone }) {
  const { jahr, monat, tag } = datumAusJd(eph.swe, zustand.tag), h = historischesJahr(jahr);
  $("tag").value = tag; $("monat").value = monat; $("jahr").value = h.jahr; $("aera").value = h.vChr ? "v" : "n";
  $("ort").value = inDerStadt ? stadt.titel : "";
  $("breite").value = zustand.ort.breite; $("laenge").value = zustand.ort.laenge;
  for (const n of Object.keys(LUFT)) $(n).value = zustand[n];
  $("zeit").options[0].text = `Zeitzone des Ortes (${ortszone})`;
  const gewaehlt = zustand.zeit ?? "";
  if (![...$("zeit").options].some((o) => o.value === gewaehlt)) $("zeit").add(new Option(gewaehlt, gewaehlt));
  $("zeit").value = gewaehlt;
  haken.forEach((x) => { x.checked = zustand.zeige.includes(x.value); });
}

// Zeiten untereinander, falls etwas zweimal am Tag geschieht
function setze(zelle, eintraege, text, zusatz) {
  zelle.replaceChildren(...(eintraege.length ? eintraege.flatMap((e) => {
    const klein = document.createElement("small");
    klein.textContent = zusatz(e);
    return [document.createTextNode(text(e)), klein];
  }) : [document.createTextNode("–")]));
}

// ersatz: Nach einem Fehler zeigt die Seite wieder einen Stand, der geht; scheitert auch der, bleibt es bei der Meldung.
async function zeige(neu, ersatz = false) {
  const meiner = ++lauf;
  melde();
  try {
    const { jahr } = datumAusJd(eph.swe, neu.tag);
    if (jahr < -1999 || jahr > 3000) throw new RangeError("Diese Seite rechnet von 2000 v. Chr. bis 3000 n. Chr.");
    const jahresanfang = jdAusDatum(eph.swe, jahr, 1, 1), jahresende = jdAusDatum(eph.swe, jahr + 1, 1, 1);
    // Der Mond braucht nach Jahresende noch Luft für die nächsten Phasen.
    const spanne = [jahresanfang - 3, jahresende + 40];
    if (eph.fehlend(...spanne)) {
      if ($("ergebnis").hidden) $("datum").textContent = datumstext(eph.swe, neu.tag);
      $("angaben").textContent = "Planetendatei wird geladen";
    }
    await eph.bereitstellen(...spanne);
    if (meiner !== lauf) return;
    const angaben = ortsangaben(neu), { zone } = angaben, { laenge, breite } = neu.ort;
    const himmel = erstelleHimmel(eph, { breite, laenge, hoehe: neu.hoehe, druck: neu.druck, temperatur: neu.temp });
    const [von, bis] = tagesgrenzen(zone, neu.tag, laenge);
    const uhr = (jd) => uhrzeit(zone, jd, laenge, neu.tag);
    const koerper = AM_HIMMEL.map((k) => ({ k, ...himmel.koerper(k.nr, von, bis) }));
    const abschnitte = himmel.abschnitte(von, bis);
    const phase = mondphase(eph.swe, (von + bis) / 2), phasen = naechstePhasen(eph.swe, von);
    const jahrestage = [];
    for (let t = jahresanfang; t < jahresende; t++) {
      const { grenzen } = himmel.sonnentag(t + 0.5 - laenge / 360);
      jahrestage.push({ grenzen: grenzen.map((g) => g && g.map((jd) => (lokal(zone, jd, laenge) - t) * 24)) });
    }

    zustand = neu;
    const namen = [...new Set([von, bis - 1e-4].map((jd) => versatz(zone, jd, laenge).name))];
    $("ueberschrift").textContent = "Himmel am Ort";
    $("datum").textContent = datumstext(eph.swe, neu.tag);
    $("angaben").textContent = `${angaben.titel}. Zeiten in ${namen.join(" und ").replace("mittlere Ortszeit", "mittlerer Ortszeit")}` +
      (zone.includes("/") && namen[0] !== "mittlere Ortszeit" ? ` (${zone}${neu.zeit || angaben.inDerStadt ? "" : ", nach dem nächsten bekannten Ort"})` : "") + ".";
    zeigeFelder(angaben);
    schreibe();
    koerper.forEach((x, i) => {
      const [, auf, oben, unter, lang] = zeilen[i].cells;
      const immer = x.dauer >= bis - von - 1e-6, nie = x.dauer === 0;
      setze(auf, x.auf, (e) => uhr(e.jd), (e) => `${zahl(e.richtung, 0)}° ${richtungstext(e.richtung)}`);
      setze(unter, x.unter, (e) => uhr(e.jd), (e) => `${zahl(e.richtung, 0)}° ${richtungstext(e.richtung)}`);
      setze(oben, x.oben, (e) => uhr(e.jd), (e) => `${zahl(e.hoehe)}° hoch`);
      lang.textContent = immer ? "geht nicht unter" : nie ? "geht nicht auf" : dauer(x.dauer);
    });
    $("abschnitte").innerHTML = abschnitte.map((a) => `<tr><th scope="row">${farbfeld(a.stufe)}${STUFEN[a.stufe].name}</th><td>${uhr(a.von)}</td><td>${uhr(a.bis)}</td><td>${dauer(a.bis - a.von)}</td></tr>`).join("");
    $("mondtext").textContent = `${phasenname(phase)}, ${zahl(phase.anteil * 100, 0)} % beleuchtet`;
    $("phasen").innerHTML = phasen.map((p) => {
      const t = lokal(zone, p.jd, laenge), tag = tagesbeginn(t + 0.5 / 1440);
      return `<li>${PHASEN[p.phase]}: ${datumstext(eph.swe, tag)}, ${uhrzeit(zone, p.jd, laenge, tag)}</li>`;
    }).join("");
    const nacht = abschnitte.filter((a) => a.stufe === 0).reduce((s, a) => s + a.bis - a.von, 0);
    $("jahrestext").textContent = `Tag, Dämmerung und Nacht im Jahr ${datumstext(eph.swe, jahresanfang).replace(/^1\. Januar /, "")}, Uhrzeit von oben nach unten. ` +
      `Die Linie markiert den gewählten Tag. ${nacht ? `Ganz dunkel ist es dann ${dauer(nacht)} lang.` : "Ganz dunkel wird es dann nicht."}`;
    $("hinweis").textContent = jahr < 1600 || jahr > 2100
      ? "Für diese Zeit ist die Drehung der Erde nur geschätzt. Bei der Sonne macht das fast nichts aus, beim Mond können es Minuten sein." +
        (jahr > 2100 ? " Zeitzone und Sommerzeit folgen den heutigen Regeln." : "") : "";

    const stunden = Array.from({ length: 25 }, (_, h) => ({ jd: h === 24 ? bis : Math.max(von, weltzeit(zone, neu.tag + h / 24, laenge)), text: String(h) }));
    const jetzt = jdJetzt();
    const monate = MONATE.map((name, i) => ({ tag: jdAusDatum(eph.swe, jahr, i + 1, 1) - jahresanfang, text: name.slice(0, 3) }));
    bilder = {
      tag: { von, bis, abschnitte, stunden, jetzt: jetzt >= von && jetzt < bis ? jetzt : null },
      horizont: { breitengrad: breite, stunden: stunden.slice(0, 24) },
      jahr: { tage: jahrestage, monate, gewaehlt: neu.tag - jahresanfang },
      mond: phase.winkel, kurven: new Map(), kurve: (k) => himmel.kurve(k.nr, von, bis, 288),
    };
    $("ergebnis").hidden = false;
    zeichne();
  } catch (fehler) {
    if (meiner !== lauf) return;
    if (!ersatz) await zeige(zustand.tag === null ? { ...neu, tag: heute(neu) } : zustand, true);
    melde(fehler.message);
  }
}

function zeichne() {
  if (!bilder) return;
  const kurven = AM_HIMMEL.filter((k) => zustand.zeige.includes(k.id)).map((k) => {
    if (!bilder.kurven.has(k.id)) bilder.kurven.set(k.id, { k, punkte: bilder.kurve(k) });
    return bilder.kurven.get(k.id);
  });
  zeichneTag($("tagesbild"), { ...bilder.tag, kurven });
  zeichneHorizont($("horizontbild"), { ...bilder.horizont, kurven });
  zeichneJahr($("jahresbild"), bilder.jahr);
  zeichneMond($("mondbild"), bilder.mond, zustand.ort.breite < 0);
  if ($("kartenwahl").open) zeigeKarte();
}

async function zeigeKarte() {
  try {
    land ??= await (await fetch(new URL("../karte/land.json", import.meta.url))).json();
    zeichneKarte($("karte"), land, zustand.ort);
  } catch {
    melde("Die Weltkarte ließ sich nicht laden. Breite und Länge gehen weiterhin.");
  }
}

// Heutiger Kalendertag am Ort
const heute = (z) => tagesbeginn(lokal(ortsangaben(z).zone, jdJetzt(), z.ort.laenge));

function ausAdresse() {
  const { datum, ...rest } = lies(location.hash);
  try {
    return zeige({ ...rest, tag: datum ? jdAusDatum(eph.swe, ...datum) : heute(rest) });
  } catch (fehler) {
    return zeige({ ...rest, tag: heute(rest) }).then(() => melde(fehler.message));
  }
}

function bei(id, ereignis, tun) {
  $(id).addEventListener(ereignis, (e) => {
    e.preventDefault();
    try { tun(e); } catch (fehler) { melde(fehler.message); }
  });
}

const feldzahl = (id, name, von, bis) => {
  const text = $(id).value, x = Number(text);
  if (text === "" || !(x >= von && x <= bis)) throw new RangeError(`${name}: Bitte eine Zahl von ${von} bis ${bis} eingeben.`);
  return x;
};

function verdrahte() {
  bei("tagwahl", "submit", () => {
    const jahr = Number($("jahr").value);
    if (!(jahr >= 1)) throw new RangeError("Ein Jahr 0 gibt es in dieser Zählung nicht: Auf 1 v. Chr. folgt 1 n. Chr.");
    zeige({ ...zustand, tag: jdAusDatum(eph.swe, astronomischesJahr(jahr, $("aera").value === "v"), Number($("monat").value), Number($("tag").value)) });
  });
  $("heute").addEventListener("click", () => zeige({ ...zustand, tag: heute(zustand) }));
  for (const knopf of document.querySelectorAll("[data-tage]")) knopf.addEventListener("click", () => zeige({ ...zustand, tag: zustand.tag + Number(knopf.dataset.tage) }));
  // Eine Auswahl aus der Liste gilt sofort. Wer Koordinaten ändert, meint nicht mehr die Stadt im Feld darüber.
  $("ort").addEventListener("input", () => {
    const o = orte.find((x) => x.titel === $("ort").value);
    if (o) zeige({ ...zustand, ort: { breite: o.breite, laenge: o.laenge } });
  });
  for (const id of ["breite", "laenge"]) $(id).addEventListener("input", () => { $("ort").value = ""; });
  bei("ortswahl", "submit", () => {
    const text = $("ort").value.trim();
    if (text) {
      const o = sucheOrt(orte, text);
      if (!o) throw new RangeError(`„${text}“ steht nicht in der Liste. Bitte Breite und Länge eingeben oder die Karte benutzen.`);
      zeige({ ...zustand, ort: { breite: o.breite, laenge: o.laenge } });
    } else zeige({ ...zustand, ort: { breite: feldzahl("breite", "Breite", -90, 90), laenge: feldzahl("laenge", "Länge", -180, 180) } });
  });
  $("kartenwahl").addEventListener("toggle", () => { if ($("kartenwahl").open) zeigeKarte(); });
  $("karte").addEventListener("click", (e) => {
    const r = $("karte").getBoundingClientRect();
    const rund = (x, grenze) => Math.max(-grenze, Math.min(grenze, Math.round(x * 10) / 10));
    zeige({ ...zustand, ort: { laenge: rund(((e.clientX - r.left) / r.width) * 360 - 180, 180), breite: rund(90 - ((e.clientY - r.top) / r.height) * 180, 90) } });
  });
  bei("umgebung", "submit", () => zeige({ ...zustand, zeit: $("zeit").value || null,
    hoehe: feldzahl("hoehe", "Höhe", -430, 9000), druck: feldzahl("druck", "Luftdruck", 300, 1100), temp: feldzahl("temp", "Temperatur", -90, 60) }));
  $("koerper").addEventListener("change", () => {
    zustand = { ...zustand, zeige: haken.filter((x) => x.checked).map((x) => x.value) };
    schreibe();
    zeichne();
  });
  addEventListener("hashchange", ausAdresse);
  new ResizeObserver(zeichne).observe($("ergebnis"));
}

try {
  [eph, { orte, zoneBei }] = await Promise.all([erstelleEphemeride(initSwe3, new URL("../ephe/", import.meta.url).href), ladeOrte()]);
  $("orte").replaceChildren(...orte.map((o) => new Option(o.titel, o.titel)));
  const zonen = Intl.supportedValuesOf?.("timeZone") ?? [];
  $("zeit").replaceChildren(new Option("", ""), new Option("Mittlere Ortszeit", "ort"), new Option("Weltzeit (UT)", "UT"), ...zonen.map((z) => new Option(z, z)));
  await ausAdresse();
  verdrahte();
  $("bedienung").disabled = false;
} catch (fehler) {
  melde("Die Seite konnte nicht starten: " + fehler.message);
}
