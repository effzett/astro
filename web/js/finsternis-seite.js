// Seite „Finsternisse“: Finsternisse von Sonne und Mond, Durchgänge vor der Sonne, Bedeckungen durch den Mond
import {} from "./browser.js";
import initSwe3 from "../swe3wasm/swe3wasm.mjs";
import { datenliste, element, richteDruckEin, SEITEN, tabelle } from "./druck.js";
import { BEDECKBAR, durchgangsgitter, erstelleDurchgang, geozentrisch, mondlicht, sammleDurchgaenge } from "./durchgang.js";
import { erstelleEphemeride, JD_MAX } from "./ephemeride.js";
import { bedeckungsgitter, erstelleOertlich, groesste, mondbahn, mondgitter, sammle, TYPNAMEN, zentrallinie } from "./finsternis.js";
import { zeichneAblauf, zeichneBahn, zeichneSchatten, zeichneWelt } from "./finsternisbilder.js";
import { richtungstext } from "./himmel.js";
import { datumAusJd, datumstext, historischesJahr, jdAusDatum, tagesbeginn } from "./kalender.js";
import { koordinaten } from "./orte.js";
import { erstelleOrtswahl, ladeLand, ortAusKlick } from "./ortswahl.js";
import { dauer, lokal, uhrzeit } from "./ortszeit.js";
import { VERSION } from "./version.js";
import { liesZeitraum, zeigeZeitraum } from "./zeitfelder.js";

const $ = (id) => document.getElementById(id);
const SEITENLAENGE = 50, VORGABE = { art: "sonne", umfang: "ort", planet: "hell" };
// mindest ist die übliche Untergrenze: Bedeckungen am hellen Tag sind kaum zu beobachten.
const ARTEN = {
  sonne: { mehrzahl: "Sonnenfinsternisse", zeitraum: [2000, 2100], mitte: "Höhepunkt", zeige: zeigeSonne },
  mond: { mehrzahl: "Mondfinsternisse", zeitraum: [2000, 2100], mitte: "Höhepunkt", zeige: zeigeMond },
  merkur: { mehrzahl: "Merkurdurchgänge", zeitraum: [2000, 2100], mitte: "Mitte", zeige: zeigeDurchgang },
  venus: { mehrzahl: "Venusdurchgänge", zeitraum: [1600, 2300], mitte: "Mitte", zeige: zeigeDurchgang },
  bedeckung: { mehrzahl: "Bedeckungen durch den Mond", zeitraum: [2000, 2050], mindest: 1, mitte: "Mitte", zeige: zeigeBedeckung },
};
const PLANETEN = { hell: ["merkur", "venus", "mars", "jupiter", "saturn"], alle: BEDECKBAR.map((k) => k.id), ...Object.fromEntries(BEDECKBAR.map((k) => [k.id, [k.id]])) };
const NAME = Object.fromEntries(BEDECKBAR.map((k) => [k.id, k.name]));
const istFinsternis = (art) => art === "sonne" || art === "mond";
// Untergrenzen: Sonne nach bedeckter Fläche am Ort in Prozent, Mond nach Art. 101 steht für total oder ringförmig,
// bei Durchgängen für die ganze Dauer. Bedeckungen nach Dunkelheit am Ort.
const MINDEST = {
  sonne: [[0, "jede"], [25, "25 % bedeckt"], [50, "50 % bedeckt"], [75, "75 % bedeckt"], [90, "90 % bedeckt"], [101, "total oder ringförmig"]],
  mond: [[0, "partiell"], [101, "total"], [-1, "auch nur Halbschatten"]],
  merkur: [[0, "ein Teil zu sehen"], [101, "ganz zu sehen"]],
  venus: [[0, "ein Teil zu sehen"], [101, "ganz zu sehen"]],
  bedeckung: [[0, "auch am Taghimmel"], [1, "Dämmerung oder Nacht"], [2, "bei Nacht"]],
};
const RANG = { halbschatten: -1, partiell: 0, total: 101, ringfoermig: 101, hybrid: 101 };

let eph, ortswahl, lauf = 0, land;
let zustand = { ...VORGABE, mindest: 0, wahl: null }; // wahl: Tag des gewählten Ereignisses in Weltzeit als [jahr, monat, tag], bei Bedeckungen dazu der Planet
let gesammelt = null; // { schluessel, liste }: hängt nicht vom Ort ab
let anOrt = null; // Rechnung für den gewählten Ort
let zeilen = [], gezeigt = SEITENLAENGE, bild = null;

const melde = (text = "") => { $("meldung").textContent = text; };
const zahl = (x, stellen = 1) => new Intl.NumberFormat("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen, signDisplay: "negative" }).format(x);
const prozent = (x) => (x >= 0.99995 ? "100 %" : `${zahl(Math.min(99.9, x * 100))} %`);
const jahrtext = (jahr) => { const h = historischesJahr(jahr); return h.jahr + (h.vChr ? " v. Chr." : ""); };
const kennung = (f) => { const { jahr, monat, tag } = datumAusJd(eph.swe, tagesbeginn(f.jd)); return f.art === "bedeckung" ? [jahr, monat, tag, f.planet] : [jahr, monat, tag]; };
// 0 Tag, 1 Dämmerung, 2 Nacht, nach der Höhe der Sonnenmitte ohne Lichtbrechung
const dunkelheit = (h) => (h > -0.83 ? 0 : h > -6 ? 1 : 2);
const gleich = (a, b) => a && b && a.join() === b.join();
function kurzdauer(tage) {
  const s = Math.round(tage * 86400);
  return s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s` : dauer(tage);
}

// Uhrzeit am Ort; liegt sie an einem anderen Tag als dem genannten, steht der Tag dabei.
const tagAm = (jd) => tagesbeginn(lokal(zustand.zone, jd, zustand.ort.laenge));
// Tag eines Ereignisses am Ort, bezogen auf den besten sichtbaren Zeitpunkt
const tagVon = ({ f, o }) => tagAm(o?.best?.jd ?? o?.best ?? f.jd);
function uhr(jd, tag) {
  const eigener = tagAm(jd), text = uhrzeit(zustand.zone, jd, zustand.ort.laenge, eigener);
  if (eigener === tag) return text;
  const { tag: t, monat } = datumAusJd(eph.swe, eigener);
  return `${text} (${t}.${monat}.)`;
}

// Adresse

function lies(hash) {
  const teile = new URLSearchParams(hash.replace(/^#/, ""));
  const art = Object.hasOwn(ARTEN, teile.get("art") ?? "") ? teile.get("art") : VORGABE.art, { zeitraum, mindest: ueblich = 0 } = ARTEN[art], mindest = Number(teile.get("mindest") ?? ueblich);
  const jahr = (n, vorgabe) => (/^-?\d{1,4}$/.test(teile.get(n) ?? "") ? Math.max(-1999, Math.min(3000, Number(teile.get(n)))) : vorgabe);
  const treffer = /^(-?\d{1,4})-(\d{1,2})-(\d{1,2})(?:-([a-z]+))?$/.exec(teile.get(istFinsternis(art) ? "finsternis" : "ereignis") ?? "");
  let wahl = treffer && treffer.slice(1, 4).map(Number), planet = Object.hasOwn(PLANETEN, teile.get("planet") ?? "") ? teile.get("planet") : VORGABE.planet;
  if (wahl && art === "bedeckung") wahl = NAME[treffer[4]] ? [...wahl, treffer[4]] : null;
  let von = jahr("von", zeitraum[0]), bis = jahr("bis", zeitraum[1]);
  if (von > bis) [von, bis] = zeitraum;
  // Ein genanntes Ereignis gehört immer in den Zeitraum und in die Auswahl.
  if (wahl) { von = Math.min(von, wahl[0]); bis = Math.max(bis, wahl[0]); }
  if (wahl?.[3] && !PLANETEN[planet].includes(wahl[3])) planet = "alle";
  return { ...ortswahl.lies(hash), art, planet: art === "bedeckung" ? planet : VORGABE.planet, umfang: teile.get("umfang") === "welt" ? "welt" : "ort", mindest: MINDEST[art].some(([w]) => w === mindest) ? mindest : ueblich, von, bis, wahl };
}

const adresseFuer = (wahl) => `&${istFinsternis(zustand.art) ? "finsternis" : "ereignis"}=${wahl.join("-")}`;
function schreibe() {
  const angaben = ortswahl.schreibe(zustand), { zeitraum: [von, bis], mindest = 0 } = ARTEN[zustand.art], vorgabe = { ...VORGABE, mindest, von, bis };
  let text = "";
  for (const n of ["art", "planet", "umfang", "mindest", "von", "bis"]) if (zustand[n] !== vorgabe[n]) text += `&${n}=${zustand[n]}`;
  if (zustand.wahl) text += adresseFuer(zustand.wahl);
  history.replaceState(null, "", "#" + (text + angaben).slice(1));
  const f = zeilen[platz()]?.f, tag = f && datumAusJd(eph.swe, tagAm(f.jd));
  const datum = tag ? `#datum=${tag.jahr}-${tag.monat}-${tag.tag}${angaben}` : "#" + angaben.slice(1);
  $("zurkarte").href = "./" + datum;
  $("zumhimmel").href = "himmel.html" + datum;
  $("zumhoroskop").href = "horoskop.html" + datum;
}

// Felder, die von der Art abhängen
function passeAn(art) {
  $("mindest").replaceChildren(...MINDEST[art].map(([wert, text]) => new Option(text, wert)));
  $("mindest").value = ARTEN[art].mindest ?? 0;
  $("planetenfeld").hidden = art !== "bedeckung";
}
// Weltweit gibt es bei Durchgängen und Bedeckungen keine Untergrenze.
const sperre = () => { $("mindest").disabled = $("gebiet").value === "welt" && !istFinsternis($("art").value); };

function zeigeFelder() {
  $("art").value = zustand.art;
  $("gebiet").value = zustand.umfang;
  $("planet").value = zustand.planet;
  passeAn(zustand.art);
  $("mindest").value = zustand.mindest;
  sperre();
  zeigeZeitraum(zustand.von, zustand.bis);
  ortswahl.zeige(zustand);
}

// Liste

const platz = () => zeilen.findIndex(({ f }) => gleich(kennung(f), zustand.wahl));

function passt({ f, o }) {
  if (!istFinsternis(f.art)) return zustand.umfang === "welt" || (!!o?.best && (f.art === "bedeckung" ? dunkelheit(o.sonne) >= zustand.mindest : !zustand.mindest || o.ganz));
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
    await ortswahl.bereit(neu);
    if (meiner !== lauf) return;
    neu.zone = ortswahl.angaben(neu).zone;
    const schluessel = [neu.art, neu.planet, neu.von, neu.bis].join();
    if (gesammelt?.schluessel !== schluessel) {
      $("angaben").textContent = "Suche läuft";
      const von = jdAusDatum(eph.swe, neu.von, 1, 1), bis = Math.min(JD_MAX, jdAusDatum(eph.swe, neu.bis + 1, 1, 1));
      const pause = async (jd) => {
        $("angaben").textContent = `Suche läuft, bis ${jahrtext(datumAusJd(eph.swe, jd).jahr)}`;
        await new Promise((weiter) => setTimeout(weiter));
        return meiner === lauf;
      };
      const liste = istFinsternis(neu.art) ? await sammle(eph, neu.art, von, bis, pause)
        : await sammleDurchgaenge(eph, neu.art, neu.art === "bedeckung" ? PLANETEN[neu.planet] : [neu.art], von, bis, pause);
      if (meiner !== lauf || !liste) return;
      gesammelt = { schluessel, liste };
    }
    const oertlich = (istFinsternis(neu.art) ? erstelleOertlich : erstelleDurchgang)(eph, ortswahl.beobachter(neu)), alle = [];
    const amOrt = oertlich.ablauf ?? oertlich[neu.art];
    let zuletzt = performance.now();
    for (const f of gesammelt.liste) {
      alle.push({ f, o: amOrt(f) });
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

const artWeltweit = (f) => (f.art === "bedeckung" ? NAME[f.planet] : istFinsternis(f.art) ? TYPNAMEN[f.typ] : WELTWEIT[f.typ]);
const TAGESZEIT = ["am Tag", "in der Dämmerung", "bei Nacht"];
const WELTWEIT = { voll: "voll", partiell: "partiell", gemischt: "voll oder partiell" };
const artAmOrt = (o, f) => (!istFinsternis(f.art)
  ? !o ? "nicht zu sehen" : !o.best ? "unter dem Horizont"
    : f.art === "bedeckung" ? `${o.typ === "voll" ? dauer(o.kontakte[4] - o.kontakte[0]) : "streifend"}, ${TAGESZEIT[dunkelheit(o.sonne)]}`
    : (o.ganz ? "ganz zu sehen" : "zum Teil zu sehen") + (o.typ === "voll" ? "" : ", partiell")
  : f.art === "sonne"
  ? !o?.best ? "nicht sichtbar" : o.vollSichtbar ? `${TYPNAMEN[o.typ]}, ${kurzdauer(o.kontakte[3] - o.kontakte[1])}` : `${prozent(o.best.bedeckung)} bedeckt`
  : !o ? "nicht sichtbar" : TYPNAMEN[o.typ] + (o.ganz ? "" : ", zum Teil"));

const nummer = (planet) => BEDECKBAR.find((k) => k.id === planet).nr;

// Anfang, Mitte, Ende und Höhe zur Mitte. Mondfinsternisse haben überall dieselben Zeiten; bei allem anderen zählt,
// was am Ort zu sehen ist. Liegt die Mitte unter dem Horizont, steht dort keine Zeit.
function listenzeiten(f, o, tag) {
  const mond = f.art === "mond";
  if (!o || (!mond && !o.best)) return ["–", "–", "–", "–"];
  const mitte = mond ? f.jd : o.kontakte[2], zuSehen = Math.abs((mond ? o.best : o.best.jd) - mitte) < 1e-6;
  const hoehe = () => `${zahl(Math.max(0, anOrt.himmel.stand(mitte, mond ? 1 : f.art === "bedeckung" ? nummer(f.planet) : 0).hoehe), 0)}°`;
  const [a, b] = mond ? f.kontakte.kern ?? f.kontakte.halb : [o.sichtbar[0][0], o.sichtbar.at(-1)[1]];
  return [uhr(a, tag), mond || zuSehen ? uhr(mitte, tag) : "–", uhr(b, tag), zuSehen ? hoehe() : "–"];
}

const listenhinweis = (mond, art) => (mond
  ? "Anfang und Ende gelten für den Kernschatten, wenn es einen gibt. Alle Uhrzeiten stehen auch dann da, wenn der Mond unter dem Horizont ist; die Höhe fehlt dann."
  : `Anfang und Ende gelten für den sichtbaren Teil; „–“ bei ${art.mitte} heißt: am Ort nicht zu sehen.`);

function zeigeListe() {
  const mond = zustand.art === "mond", bedeckung = zustand.art === "bedeckung", art = ARTEN[zustand.art];
  $("liste").hidden = false;
  $("kopfwelt").textContent = bedeckung ? "Planet" : "Weltweit";
  $("kopfmitte").textContent = art.mitte;
  $("listentitel").textContent = `${art.mehrzahl} ${jahrtext(zustand.von)} bis ${jahrtext(zustand.bis)}, ` +
    (zustand.umfang === "ort" ? `sichtbar in ${ortswahl.angaben(zustand).kurz}` : "weltweit");
  const i = platz();
  while (i >= gezeigt) gezeigt += SEITENLAENGE;
  $("treffer").replaceChildren(...zeilen.slice(0, gezeigt).map(({ f, o }) => {
    const tag = tagVon({ f, o }), knopf = element("a", { href: "#" + (zustand.art === "sonne" ? "" : `art=${zustand.art}`) + adresseFuer(kennung(f)) }, datumstext(eph.swe, tag));
    knopf.addEventListener("click", (e) => { e.preventDefault(); waehle(f); });
    const zeile = element("tr", {}, element("th", { scope: "row" }, knopf), element("td", {}, artWeltweit(f)), element("td", {}, artAmOrt(o, f)));
    zeile.append(...listenzeiten(f, o, tag).map((x) => element("td", {}, x)));
    if (gleich(kennung(f), zustand.wahl)) zeile.setAttribute("aria-current", "true");
    return zeile;
  }));
  const anzahl = zeilen.filter(passt).length;
  $("anzahl").textContent = anzahl ? `${anzahl} Treffer${zeilen.length > gezeigt ? `, ${gezeigt} davon gezeigt` : ""}. Ein Klick auf das Datum zeigt mehr dazu oben. ${listenhinweis(mond, art)}`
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

function ueberschrift(f, o) {
  if (f.art === "bedeckung") return `Der Mond ${o?.typ === "partiell" ? "streift" : "bedeckt"} ${f.planet === "venus" ? "die Venus" : `den ${NAME[f.planet]}`}, hier ${!o ? "nicht zu sehen" : o.best ? TAGESZEIT[dunkelheit(o.sonne)] : "unter dem Horizont"}`;
  if (!istFinsternis(f.art)) return `${NAME[f.planet]}durchgang vor der Sonne, hier ${artAmOrt(o, f)}`;
  const weltweit = { total: "Totale ", ringfoermig: "Ringförmige ", hybrid: "Hybride ", partiell: "Partielle ", halbschatten: "Halbschatten-" }[f.typ];
  if (f.art === "mond") return `${weltweit}Mondfinsternis, hier ${!o ? "unter dem Horizont" : o.ganz ? "ganz zu sehen" : "zum Teil zu sehen"}`;
  return `${weltweit}Sonnenfinsternis, hier ${!o ? "nicht zu sehen" : !o.best ? "unter dem Horizont" : o.vollSichtbar ? TYPNAMEN[o.typ] : `zu ${prozent(o.best.bedeckung)} bedeckt`}`;
}

function zeigeEinzeln() {
  const i = platz();
  $("einzeln").hidden = i < 0;
  bild = null;
  if (i < 0) {
    $("datum").textContent = "Nichts gefunden";
    $("angaben").textContent = ortswahl.beschreibung(zustand, [jdAusDatum(eph.swe, zustand.von, 1, 1)]);
    return;
  }
  const { f, o } = zeilen[i], tag = tagVon({ f, o });
  for (const [id, z, text] of [["vorige", zeilen[i - 1], "Vorige"], ["naechste", zeilen[i + 1], "Nächste"]]) {
    $(id).disabled = !z;
    $(id).textContent = z ? `${text}: ${datumstext(eph.swe, tagVon(z))}` : `${text}: keine`;
    $(id).onclick = z ? () => waehle(z.f) : null;
  }
  $("datum").textContent = datumstext(eph.swe, tag);
  $("ueberschrift").textContent = ueberschrift(f, o);
  $("angaben").textContent = ortswahl.beschreibung(zustand, [f.jd]);
  const { jahr } = datumAusJd(eph.swe, f.jd), delta = eph.swe.deltat(f.jd);
  $("warnung").textContent = jahr < 1600 || jahr > 2150
    ? `Achtung: Die Drehung der Erde ist für diese Zeit nur geschätzt (Delta T hier ${delta * 24 >= 2 ? `${zahl(delta * 24)} Stunden` : `${zahl(delta * 1440, 0)} Minuten`}). Je 4 Minuten Fehler verschieben sich Streifen und Uhrzeiten um 1° in der Länge, ` +
      "in alter Zeit können es viele Grad sein." : "";
  ARTEN[f.art].zeige(f, o, tag, anOrt);
  zeichne();
}

let blatt = null; // Tabelle und Angaben des gezeigten Ereignisses, für den Druck
const kontaktzeile = (r) => [r.name, r.uhr, r.unten ? "unter dem Horizont" : `${zahl(Math.max(0, r.hoehe))}°`, r.unten ? "" : `${zahl(r.richtung, 0)}° ${richtungstext(r.richtung)}`, r.wert];

function fuelle(titel, spalte, reihen, daten) {
  blatt = { titel, spalte, daten, reihen };
  $("kontakttitel").textContent = titel;
  $("wertspalte").textContent = spalte;
  $("kontakte").replaceChildren(...reihen.sort((a, b) => a.jd - b.jd).map((r) => {
    const [name, ...rest] = kontaktzeile(r), zeile = element("tr", r.unten ? { className: "aus" } : {}, element("th", { scope: "row" }, name));
    zeile.append(...rest.map((x) => element("td", {}, x)));
    return zeile;
  }));
  $("daten").replaceChildren(...daten.filter(Boolean).flatMap(([a, b]) => [element("dt", {}, a), element("dd", {}, b)]));
}

const legende = (klasse, texte) => {
  $("legende").innerHTML = texte.map((t, i) => `<li><svg class="farbe" viewBox="0 0 1 1" aria-hidden="true"><rect class="${klasse}${i}" width="1" height="1"/></svg>${t}</li>`).join("");
};
// Auf- und Untergänge während des Ereignisses als eigene Zeilen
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
    stadien = zeiten.map((jd) => ({ ...oertlich.ansicht(jd), zeit: uhrzeit(zustand.zone, jd, zustand.ort.laenge, tagAm(jd)), text: oben(jd) ? prozent(oertlich.bedeckung(jd).bedeckung) : "nicht zu sehen", unten: !oben(jd) }));
  } else fuelle("Der Schatten des Mondes trifft diesen Ort nicht.", "Bedeckt", [], daten);
  $("ablauftext").textContent = stadien ? "Die Sonne, wie sie am Ort am Himmel steht, der Zenit ist oben. Stadien unter dem Horizont sind blass." : "";
  $("welttext").textContent = "Farbe: größte Bedeckung, die dort bei Sonne über dem Horizont zu sehen ist." +
    (f.zentral ? ` Die Linie ist die Mitte des Streifens, in dem die Finsternis ${f.typ === "hybrid" ? "total oder ringförmig" : TYPNAMEN[f.typ]} ist, der Punkt ihr Höhepunkt.` : "") + " Ein Klick auf die Karte wählt den Ort.";
  legende("sicht", ["unter 25 %", "ab 25 %", "ab 50 %", "ab 75 %", "ab 90 %"]);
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
  legende("mondsicht", ["zum Teil", "von Anfang bis Ende"]);
  const stationen = punkte.map(([jd, name]) => ({ ...bahn.lage(jd), name, zeit: uhrzeit(zustand.zone, jd, zustand.ort.laenge, tagAm(jd)) }));
  bild = { ablauf: (svg, druck) => zeichneSchatten(svg, bahn, stationen, druck ? 225 : undefined), welt: { gitter: mondgitter(swe, f), schwellen: [1, 2], art: "mondsicht", ort: zustand.ort } };
}

const bogen = (grad) => { const s = Math.round(grad * 3600); return s < 60 ? `${s}″` : `${Math.floor(s / 60)}′ ${String(s % 60).padStart(2, "0")}″`; };
const ut = (jd) => uhrzeit("UT", jd, 0, tagesbeginn(jd));

// Durchgänge und Bedeckungen haben denselben Ablauf: Tabelle und Bild. wert(ansicht, i) füllt die letzte Spalte.
function zeigeKontakte(f, o, tag, oertlich, { namen, spalte, was, nr, wert, daten }) {
  const oben = (jd) => o.sichtbar.some(([a, b]) => jd >= a - 1e-6 && jd <= b + 1e-6), [a, , m, , b] = o.kontakte;
  const punkte = o.kontakte.map((jd, i) => jd && { ...oertlich.ansicht(f, jd), name: namen[i], i }).filter(Boolean);
  fuelle("Ablauf am Ort", spalte, [...punkte.map((p) => ({ ...p, wert: wert(p, p.i) })), ...horizont(o.sichtbar, a, b, was).map((x) => ({ ...x, wert: "" }))]
    .map((p) => ({ ...p, uhr: uhr(p.jd, tag), unten: !oben(p.jd), ...oertlich.himmel.stand(p.jd, nr) })), daten);
  return {
    weg: Array.from({ length: 41 }, (_, i) => oertlich.ansicht(f, a + (b - a) * (-0.09 + (1.18 * i) / 40))), zenit: oertlich.zenit(f, m),
    stationen: punkte.map((p) => ({ ...p, zeit: uhrzeit(zustand.zone, p.jd, zustand.ort.laenge, tagAm(p.jd)) })),
  };
}
const gesehen = (o) => { const [a, , , , b] = o.kontakte; return `${dauer(o.sichtbar.reduce((s, [x, y]) => s + y - x, 0))}${o.ganz ? "" : ` von ${dauer(b - a)}`}`; };

function zeigeDurchgang(f, o, tag, oertlich) {
  const { swe } = eph, g = geozentrisch(swe, f), name = NAME[f.planet];
  const daten = [["Weltweit", { voll: "voll, überall ganz vor der Sonne", partiell: "partiell, überall nur am Sonnenrand", gemischt: "je nach Ort voll oder partiell" }[f.typ]],
    ["Vom Erdmittelpunkt", g.kontakte[0] ? `${ut(g.kontakte[0])} bis ${ut(g.kontakte[3])} UT, Mitte ${ut(f.jd)}` : `Mitte ${ut(f.jd)} UT`],
    [`Größe ${name === "Venus" ? "der Venus" : "des Merkur"}`, `${bogen(2 * g.rk)}, 1/${zahl(g.rg / g.rk, 0)} der Sonne`]];
  let teile = null;
  if (o) {
    const [a, b, m, c, d] = o.kontakte, mitte = oertlich.ansicht(f, m);
    teile = zeigeKontakte(f, o, tag, oertlich, { namen: ["Eintritt beginnt", "Eintritt beendet", "Mitte", "Austritt beginnt", "Austritt beendet"], spalte: "Positionswinkel", was: "Sonnen", nr: 0,
      wert: (p) => `${zahl(p.winkel, 0)}°`, daten: [
        ["Am Ort", !o.best ? "Sonne unter dem Horizont" : (o.typ === "voll" ? "voll, ganz vor der Sonne" : "partiell, nur am Sonnenrand") + (o.ganz ? "" : ", zum Teil zu sehen")],
        ["Dauer", dauer(d - a)], o.best && !o.ganz && ["Zu sehen", gesehen(o)], b && ["Eintritt dauert", kurzdauer(b - a)], b && ["Austritt dauert", kurzdauer(d - c)],
        ["Kleinster Abstand", `${bogen(mitte.d)} von der Sonnenmitte (${zahl(Math.hypot(mitte.x, mitte.y), 2)} Sonnenhalbmesser)`], ...daten] });
  } else fuelle("Der Planet zieht für diesen Ort knapp an der Sonne vorbei.", "Positionswinkel", [], daten);
  $("ablauftext").textContent = teile ? `Weg ${name === "Venus" ? "der Venus" : "des Merkur"} vor der Sonne, Himmelsnorden ist oben, Osten links. Der Strich am Rand zeigt zur Mitte des Durchgangs nach oben zum Zenit. Positionswinkel zählen am Sonnenrand von Norden über Osten.${name === "Merkur" ? " Merkur ist der Deutlichkeit halber zu groß gezeichnet." : ""}` : "";
  $("welttext").textContent = "Wo die Sonne während des Durchgangs über dem Horizont steht. Ein Klick auf die Karte wählt den Ort.";
  legende("mondsicht", ["zum Teil", "von Anfang bis Ende"]);
  bild = { ablauf: (svg, druck) => (teile ? zeichneBahn(svg, teile, druck ? 98 : undefined) : leere(svg)), welt: { gitter: durchgangsgitter(swe, f), schwellen: [1, 2], art: "mondsicht", ort: zustand.ort } };
}

function zeigeBedeckung(f, o, tag, oertlich) {
  const { swe } = eph, licht = mondlicht(swe, f), name = NAME[f.planet];
  const daten = [["Weltweit", `irgendwo zu sehen von ${ut(f.anfang)} bis ${ut(f.ende)} UT`], ["Mond", `${zahl(licht.anteil * 100, 0)} % beleuchtet, ${licht.phase < 180 ? "zunehmend" : "abnehmend"}`],
    ["Abstand von der Sonne", `${zahl(licht.sonnenabstand, 0)}°`]];
  let teile = null;
  if (o) {
    const [a, b, , c, d] = o.kontakte;
    const rand = (w) => (Math.abs(((w - licht.winkel + 540) % 360) - 180) < 90 ? "heller Rand" : "dunkler Rand");
    teile = zeigeKontakte(f, o, tag, oertlich, { namen: ["Verschwinden beginnt", "Ganz verschwunden", "Mitte", "Auftauchen beginnt", "Ganz aufgetaucht"], spalte: "Am Mondrand", was: "Planeten", nr: nummer(f.planet),
      wert: (p, i) => (i === 2 && b ? "" : `${zahl(p.winkel, 0)}°, ${rand(p.winkel)}`), daten: [
        ["Am Ort", !o.best ? "Mond unter dem Horizont" : (b ? `${name} verschwindet ganz` : `der Mondrand streift ${name === "Venus" ? "die Venus" : `den ${name}`}`) + (o.ganz ? "" : ", zum Teil zu sehen")],
        o.best && ["Himmel", ["hell, meist nur im Fernrohr zu sehen", "Dämmerung", "dunkel"][dunkelheit(o.sonne)]],
        ["Dauer", kurzdauer(d - a)], o.best && !o.ganz && ["Zu sehen", gesehen(o)], b && ["Verschwinden dauert", kurzdauer(b - a)], b && ["Auftauchen dauert", kurzdauer(d - c)], ...daten] });
  } else fuelle("Von diesem Ort aus zieht der Mond am Planeten vorbei.", "Am Mondrand", [], daten);
  $("ablauftext").textContent = teile ? `Weg ${name === "Venus" ? "der Venus" : `des ${name}`} hinter dem Mond, Himmelsnorden ist oben, Osten links. Der Strich am Rand zeigt nach oben zum Zenit. Die Winkel zählen am Mondrand von Norden über Osten.` : "";
  $("welttext").textContent = "Wo die Bedeckung über dem Horizont zu sehen ist und wie dunkel der Himmel dort ist. Ein Klick auf die Karte wählt den Ort.";
  legende("bedeckt", ["am Tag", "in der Dämmerung", "bei Nacht"]);
  bild = { ablauf: (svg, druck) => (teile ? zeichneBahn(svg, { ...teile, licht }, druck ? 98 : undefined) : leere(svg)), welt: { gitter: durchgangsgitter(swe, f), schwellen: [1, 2, 3], art: "bedeckt", ort: zustand.ort } };
}

const leere = (svg) => { svg.innerHTML = ""; svg.style.height = "0"; };
function zeichne() {
  if (!bild) return;
  bild.ablauf($("ablauf"));
  if (land) zeichneWelt($("welt"), land, bild.welt);
}

// Druckblätter

function berichte() {
  if (!anOrt || !zeilen.length) throw new Error("Es gibt noch kein Ergebnis zum Drucken.");
  const i = platz(), art = ARTEN[zustand.art], mond = zustand.art === "mond", bedeckung = zustand.art === "bedeckung";
  const legendenkopie = () => { const l = element("ul", { className: "legende" }); l.innerHTML = $("legende").innerHTML; return l; };
  const liste = {
    id: "liste", titel: "Liste", felder: () => [{ ...SEITEN, vorgabe: 2 }],
    baue(b, w) {
      b.kopf(`${art.mehrzahl} ${jahrtext(zustand.von)} bis ${jahrtext(zustand.bis)}`, `${zustand.umfang === "ort" ? "Sichtbar in" : "Weltweit, Angaben für"} ${ortswahl.beschreibung(zustand, [zeilen[0].f.jd, zeilen.at(-1).f.jd])}` +
        (zustand.mindest && !$("mindest").disabled ? ` Mindestens: ${MINDEST[zustand.art].find(([x]) => x === zustand.mindest)[1]}.` : ""));
      b.tabelle(["Datum", bedeckung ? "Planet" : "Weltweit", "Am Ort", "Anfang", art.mitte, "Ende", "Höhe"], zeilen.filter(passt).map(({ f, o }) => { const tag = tagVon({ f, o }); return [datumstext(eph.swe, tag), artWeltweit(f), artAmOrt(o, f), ...listenzeiten(f, o, tag)]; }), { seiten: w.seiten, was: "Treffern" });
      b.text(listenhinweis(mond, art), "klein");
    },
  };
  if (i < 0 || !bild) return [liste];
  const { f, o } = zeilen[i];
  return [{
    id: "ereignis", titel: istFinsternis(zustand.art) ? "Blatt zur Finsternis" : bedeckung ? "Blatt zur Bedeckung" : "Blatt zum Durchgang",
    felder: () => [{ id: "karte", titel: "Weltkarte", werte: [[true, "mit"], [false, "ohne"]], vorgabe: true }],
    baue(b, w) {
      b.kopf(datumstext(eph.swe, tagVon({ f, o })), ueberschrift(f, o));
      b.text(ortswahl.beschreibung(zustand, [f.jd]));
      if ($("warnung").textContent) b.text($("warnung").textContent);
      if ($("ablauftext").textContent) b.bild("Ablauf", (svg) => bild.ablauf(svg, true), { text: $("ablauftext").textContent });
      if (blatt.reihen.length) b.fuege(tabelle(["", "Uhrzeit", "Höhe", "Richtung", blatt.spalte], blatt.reihen.map((r) => kontaktzeile(r)), "fett"));
      else b.text(blatt.titel);
      b.fuege(datenliste(blatt.daten));
      // Die Karte füllt den Rest des Blatts; sie ist doppelt so breit wie hoch.
      if (w.karte && land) b.bild("Weltkarte", (svg) => zeichneWelt(svg, land, bild.welt), { klasse: "weltkarte", breite: `${Math.floor(Math.min(695, (b.rest - 95) * 2))}px`, text: $("welttext").textContent.replace(" Ein Klick auf die Karte wählt den Ort.", ""), legende: legendenkopie() }).classList.add("mittig");
      if (f.art !== "mond" && !bedeckung) b.text("Nie ohne geeigneten Augenschutz in die Sonne sehen.", "klein");
    },
  }, liste];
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
      const art = $("art").value, planet = art === "bedeckung" ? $("planet").value : VORGABE.planet, { wahl } = zustand;
      const bleibt = zustand.art === art && wahl && wahl[0] >= von && wahl[0] <= bis && (!wahl[3] || PLANETEN[planet].includes(wahl[3]));
      rechne({ ...zustand, art, planet, umfang: $("gebiet").value, mindest: Number($("mindest").value), von, bis, wahl: bleibt ? wahl : null }, false);
    } catch (fehler) {
      melde(fehler.message);
    }
  });
  $("filter").noValidate = true;
  richteDruckEin(berichte);
  // Wer den Zeitraum nicht geändert hat, bekommt den üblichen der neuen Art.
  let vorher = $("art").value;
  $("art").addEventListener("focus", () => { vorher = $("art").value; });
  $("art").addEventListener("change", () => {
    const art = $("art").value;
    passeAn(art);
    sperre();
    try { if (liesZeitraum().join() === ARTEN[vorher].zeitraum.join()) zeigeZeitraum(...ARTEN[art].zeitraum); } catch { /* unfertige Eingabe bleibt stehen */ }
    vorher = art;
  });
  $("gebiet").addEventListener("change", sperre);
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
