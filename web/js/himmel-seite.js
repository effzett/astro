import {} from "./browser.js";
import initSwe3 from "../swe3wasm/swe3wasm.mjs";
import { schreibeAdresse, liesAdresse } from "./adresse.js";
import { element, nebeneinander, neuesSvg, richteDruckEin, tabelle } from "./druck.js";
import { erstelleEphemeride } from "./ephemeride.js";
import { AM_HIMMEL, erstelleHimmel, mondphase, naechstePhasen, PHASEN, phasenname, richtungstext, STUFEN } from "./himmel.js";
import { zeichneHorizont, zeichneJahr, zeichneMond, zeichneTag } from "./himmelsbilder.js";
import { astronomischesJahr, datumAusJd, datumstext, historischesJahr, jdAusDatum, MONATE, tagesbeginn } from "./kalender.js";
import { jahrestabelle, monatstabelle, monatstage, wochentag } from "./monat.js";
import { erstelleOrtswahl } from "./ortswahl.js";
import { dauer, lokal, tagesgrenzen, uhrzeit, weltzeit } from "./ortszeit.js";
import { VERSION } from "./version.js";

const $ = (id) => document.getElementById(id);
const ZWEI = ["sonne", "mond"]; // stehen ohne weitere Wahl in den Bildern

let eph, ortswahl, lauf = 0, bilder = null;
// tag: julianischer Tag des Kalendertags am Ort; dazu die Angaben aus ortswahl.js
let zustand = { tag: null, zeige: ZWEI };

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

function schreibe() {
  const { tag, zeige } = zustand, angaben = ortswahl.schreibe(zustand);
  const datum = datumAusJd(eph.swe, tag);
  const auswahl = zeige.join() === ZWEI.join() ? "" : `&zeige=${zeige.join(",")}`;
  history.replaceState(null, "", schreibeAdresse(datum, []) + angaben + auswahl);
  $("zurkarte").href = "./" + schreibeAdresse(datum, []) + angaben;
  $("zufinsternis").href = "finsternisse.html#" + angaben.slice(1);
  $("zumhoroskop").href = "horoskop.html" + schreibeAdresse(datum, []) + angaben;
}

function lies(hash) {
  const teile = new URLSearchParams(hash.replace(/^#/, ""));
  const zeige = teile.get("zeige")?.split(",").filter((id) => AM_HIMMEL.some((k) => k.id === id));
  return { ...ortswahl.lies(hash), zeige: zeige ?? ZWEI, datum: liesAdresse(hash).datum };
}

function zeigeFelder() {
  const { jahr, monat, tag } = datumAusJd(eph.swe, zustand.tag), h = historischesJahr(jahr);
  $("tag").value = tag; $("monat").value = monat; $("jahr").value = h.jahr; $("aera").value = h.vChr ? "v" : "n";
  ortswahl.zeige(zustand);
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
    await Promise.all([eph.bereitstellen(...spanne), ortswahl.bereit(neu)]);
    if (meiner !== lauf) return;
    const { zone } = ortswahl.angaben(neu), { laenge, breite } = neu.ort;
    const himmel = erstelleHimmel(eph, ortswahl.beobachter(neu));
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
    $("datum").textContent = datumstext(eph.swe, neu.tag);
    $("angaben").textContent = ortswahl.beschreibung(neu, [von, bis - 1e-4]);
    zeigeFelder();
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
      daten: { koerper, abschnitte, phase, phasen, uhr, ganz: bis - von },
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
}

const legende = () => { const l = element("ul", { className: "legende" }); l.innerHTML = $("legende").innerHTML; return l; };
const gewaehlteKurven = () => AM_HIMMEL.filter((k) => zustand.zeige.includes(k.id)).map((k) => bilder.kurven.get(k.id));

// Kleiner Mond für die vier Hauptphasen, Norden oben
function phasenbild(phase) {
  const e = element("span", { className: "phasenbild" });
  e.innerHTML = `<svg viewBox="-6 -6 12 12" aria-hidden="true"><circle class="mondlicht" r="5"/>${phase === 2 ? "" : `<path class="mondschatten" d="${phase === 0 ? "M0 -5A5 5 0 0 1 0 5A5 5 0 0 1 0 -5z" : `M0 -5A5 5 0 0 ${phase === 1 ? 0 : 1} 0 5z`}"/>`}<circle class="mondrand" r="5"/></svg>`;
  return e;
}

// Druckblätter

function berichte() {
  if (!bilder) throw new Error("Noch gibt es keinen Tag zum Drucken.");
  const { swe } = eph, { jahr, monat } = datumAusJd(swe, zustand.tag), h = historischesJahr(jahr), jahrtext = `${h.jahr}${h.vChr ? " v. Chr." : ""}`;
  const { titel, zone } = ortswahl.angaben(zustand), beobachter = ortswahl.beobachter(zustand);
  const zeitangabe = (jds) => ortswahl.beschreibung(zustand, jds).slice(titel.length + 2), hinweis = $("hinweis").textContent;
  const kurz = (t) => `${wochentag(t)} ${datumAusJd(swe, t).tag}.`;
  return [{
    id: "tag", titel: "Tagesblatt",
    felder: () => [{ id: "welche", titel: "Tabelle", werte: [["alle", "alle Himmelskörper"], ["angehakt", "nur angehakte"]], vorgabe: "alle" },
      { id: "bild", titel: "Zweites Bild", werte: [["horizont", "Weg über den Horizont"], ["jahr", "Tag und Nacht im Jahr"], ["ohne", "keines"]], vorgabe: "horizont" }],
    baue(b, w) {
      const { koerper, abschnitte, phase, phasen, uhr, ganz } = bilder.daten, kurven = gewaehlteKurven(), { laenge } = zustand.ort;
      b.kopf(`${wochentag(zustand.tag)}, ${datumstext(swe, zustand.tag)}`, `Himmel über ${titel}. ${zeitangabe([bilder.tag.von, bilder.tag.bis - 1e-4])}`);
      b.bild("Hoehenkurven", (svg) => zeichneTag(svg, { ...bilder.tag, kurven, hoehe: 270, jetzt: null }), { legende: legende() });
      const mitWinkel = (liste, winkel) => (liste.length ? liste.map((e) => `${uhr(e.jd)}, ${winkel(e)}`).join(" / ") : "–"), richtung = (e) => `${zahl(e.richtung, 0)}°`;
      const links = tabelle(["", "Aufgang, Richtung", "Höchster Stand", "Untergang, Richtung", "Dauer"], koerper.filter(({ k }) => w.welche === "alle" || zustand.zeige.includes(k.id)).map((x) => [x.k.name,
        mitWinkel(x.auf, richtung), mitWinkel(x.oben, (e) => `${zahl(e.hoehe)}°`), mitWinkel(x.unter, richtung), x.dauer >= ganz - 1e-6 ? "ganzer Tag" : x.dauer ? dauer(x.dauer) : "–"]), "fett");
      const rechts = element("div", {}, tabelle(["Tag und Nacht", "von", "bis"], abschnitte.map((a) => [STUFEN[a.stufe].name.replace("Dämmerung", "Dämm."), uhr(a.von), uhr(a.bis)])));
      b.fuege(nebeneinander("max-content minmax(0, 1fr)", links, rechts));
      const mond = element("div", { className: "mond" }), text = element("div", {}, element("p", {}, `${phasenname(phase)}, ${zahl(phase.anteil * 100, 0)} % beleuchtet`),
        element("ul", {}, ...phasen.slice(0, 2).map((p) => { const t = tagesbeginn(lokal(zone, p.jd, laenge) + 0.5 / 1440); return element("li", {}, `${PHASEN[p.phase]}: ${datumstext(swe, t)}`); })));
      rechts.append(mond);
      const scheibe = neuesSvg();
      scheibe.setAttribute("class", "mondbild");
      mond.append(scheibe, text);
      zeichneMond(scheibe, bilder.mond, zustand.ort.breite < 0);
      if (w.bild === "horizont" && kurven.length) b.bild("Horizont", (svg) => zeichneHorizont(svg, { ...bilder.horizont, kurven, hoechstens: 185 }), { text: "Weg über den Horizont. Die Punkte liegen eine Stunde auseinander, die Zahlen nennen die Uhrzeit." });
      if (w.bild === "jahr") b.bild("Jahr", (svg) => zeichneJahr(svg, { ...bilder.jahr, feld: 185 }), { text: `Tag, Dämmerung und Nacht im Jahr ${jahrtext}. Die Linie markiert den ${datumstext(swe, zustand.tag)}.` });
      if (hinweis) b.text(hinweis, "klein");
    },
  }, {
    id: "monat", titel: "Monatstabelle",
    felder: () => [{ id: "inhalt", titel: "Inhalt", werte: [["sonnemond", "Sonne und Mond"], ...AM_HIMMEL.map((k) => [k.id, k.name])], vorgabe: "sonnemond" },
      { id: "monat", titel: "Monat", werte: MONATE.map((name, i) => [i + 1, `${name} ${jahrtext}`]), vorgabe: monat },
      { id: "anzahl", titel: "Umfang", werte: [[1, "1 Monat"], [2, "2 Monate"]], vorgabe: 1 }],
    async baue(b, w) {
      const zwei = w.anzahl === 2, monate = [[jahr, w.monat], ...(zwei ? [w.monat === 12 ? [jahr + 1, 1] : [jahr, w.monat + 1]] : [])];
      const tage = monate.map(([j, m]) => monatstage(swe, j, m)), name = ([j, m]) => { const x = historischesJahr(j); return `${MONATE[m - 1]} ${x.jahr}${x.vChr ? " v. Chr." : ""}`; };
      await eph.bereitstellen(tage[0][0] - 3, tage.at(-1).at(-1) + 40);
      const wer = w.inhalt === "sonnemond" ? "Sonne und Mond" : AM_HIMMEL.find((k) => k.id === w.inhalt).name;
      b.kopf(`${wer}, ${monate.map(name).join(" und ")}`, `${titel}. ${zeitangabe([tage[0][0], ...tage.map((t) => t.at(-1) + 0.9)])}`);
      const teile = monate.map(([j, m], i) => { const t = monatstabelle(eph, beobachter, zone, j, m, w.inhalt, zwei, kurz); return element("div", {}, ...(zwei ? [element("h2", {}, name(monate[i]))] : []), tabelle(t.kopf, t.zeilen.map((z) => Object.assign(z.map((x) => (x.text ? [...(x.phase === null ? [] : [phasenbild(x.phase)]), x.text] : x)), { klasse: z.klasse })))); });
      b.fuege(nebeneinander(`repeat(${teile.length}, minmax(0, 1fr))`, ...teile));
      const mond = w.inhalt === "sonnemond" || w.inhalt === "mond";
      b.text(`„–“: kein Auf- oder Untergang an diesem Tag; „immer“: den ganzen Tag über dem Horizont.${w.inhalt === "sonnemond" && !zwei ? " Nacht heißt: Sonne tiefer als 18° unter dem Horizont." : ""}` +
        `${w.inhalt === "sonne" && !zwei ? " Bürgerliche Dämmerung: Sonne bis 6°, Nacht: tiefer als 18° unter dem Horizont." : ""}`, "klein");
      if (mond) b.fuege(element("p", { className: "klein phasenliste" }, ...PHASEN.map((p, i) => element("span", {}, phasenbild(i), p))));
      const himmel = erstelleHimmel(eph, beobachter), alle = tage.flat(), feld = Math.min(170, b.rest - 80);
      if (feld > 60) b.bild("Tag und Nacht", (svg) => zeichneJahr(svg, { feld,
        tage: alle.map((t) => ({ grenzen: himmel.sonnentag(t + 0.5 - beobachter.laenge / 360).grenzen.map((g) => g && g.map((x) => (lokal(zone, x, beobachter.laenge) - t) * 24)) })),
        monate: alle.map((t, i) => ({ tag: i, text: String(datumAusJd(swe, t).tag) })).filter((_, i) => !zwei || i % 2 === 0) }), { legende: legende() });
    },
  }, {
    id: "jahr", titel: "Sonne im Jahr",
    baue(b) {
      b.kopf(`Die Sonne im Jahr ${jahrtext}`, `${titel}. ${zeitangabe([jdAusDatum(swe, jahr, 1, 15), jdAusDatum(swe, jahr, 7, 15)])}`);
      b.bild("Tag und Nacht", (svg) => zeichneJahr(svg, { ...bilder.jahr, gewaehlt: null, feld: 330 }), { legende: legende(), text: "Uhrzeit von oben nach unten." });
      b.tabelle(["Tag", "Aufgang", "Untergang", "Länge", "Höhe"], jahrestabelle(eph, beobachter, zone, jahr, (t) => { const d = datumAusJd(swe, t); return `${d.tag}. ${MONATE[d.monat - 1]}`; }), { spalten: 2 });
      b.text("Länge: Zeit zwischen Auf- und Untergang. Höhe: höchster Stand der Sonne über dem Horizont.", "klein");
      if (hinweis) b.text(hinweis, "klein");
    },
  }];
}

// Heutiger Kalendertag am Ort
const heute = (z) => tagesbeginn(lokal(ortswahl.angaben(z).zone, jdJetzt(), z.ort.laenge));

async function ausAdresse() {
  const { datum, ...rest } = lies(location.hash);
  await ortswahl.bereit(rest); // „heute“ hängt an der Zeitzone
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

function verdrahte() {
  richteDruckEin(berichte);
  bei("tagwahl", "submit", () => {
    const jahr = Number($("jahr").value);
    if (!(jahr >= 1)) throw new RangeError("Ein Jahr 0 gibt es in dieser Zählung nicht: Auf 1 v. Chr. folgt 1 n. Chr.");
    zeige({ ...zustand, tag: jdAusDatum(eph.swe, astronomischesJahr(jahr, $("aera").value === "v"), Number($("monat").value), Number($("tag").value)) });
  });
  $("heute").addEventListener("click", () => zeige({ ...zustand, tag: heute(zustand) }));
  for (const knopf of document.querySelectorAll("[data-tage]")) knopf.addEventListener("click", () => zeige({ ...zustand, tag: zustand.tag + Number(knopf.dataset.tage) }));
  $("koerper").addEventListener("change", () => {
    zustand = { ...zustand, zeige: haken.filter((x) => x.checked).map((x) => x.value) };
    schreibe();
    zeichne();
  });
  addEventListener("hashchange", ausAdresse);
  new ResizeObserver(zeichne).observe($("ergebnis"));
}

try {
  [eph, ortswahl] = await Promise.all([erstelleEphemeride(initSwe3, new URL("../ephe/", import.meta.url).href),
    erstelleOrtswahl($("ortsfelder"), { hole: () => zustand, aendere: (teil) => zeige({ ...zustand, ...teil }), melde })]);
  await ausAdresse();
  verdrahte();
  $("bedienung").disabled = false;
} catch (fehler) {
  melde("Die Seite konnte nicht starten: " + fehler.message);
}
