// Auf- und Untergänge für jeden Tag eines Monats, als Texte für die Druckblätter
import { AM_HIMMEL, erstelleHimmel, mondphase, naechstePhasen, richtungstext } from "./himmel.js";
import { jdAusDatum, tagesbeginn } from "./kalender.js";
import { dauer, lokal, tagesgrenzen, uhrzeit } from "./ortszeit.js";

const TAGE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const SONNE = AM_HIMMEL.find((k) => k.id === "sonne"), MOND = AM_HIMMEL.find((k) => k.id === "mond");
export const wochentag = (jd) => TAGE[(((Math.floor(jd + 1.5) % 7) + 7) % 7)];

// Alle Kalendertage eines Monats, jahr astronomisch. Der Oktober 1582 hat nur 21.
export function monatstage(swe, jahr, monat) {
  const anfang = jdAusDatum(swe, jahr, monat, 1), ende = monat === 12 ? jdAusDatum(swe, jahr + 1, 1, 1) : jdAusDatum(swe, jahr, monat + 1, 1);
  return Array.from({ length: Math.round(ende - anfang) }, (_, i) => anfang + i);
}

// inhalt: "sonnemond" oder die Kennung eines Himmelskörpers; schmal: weniger Spalten, für zwei Monate nebeneinander.
// tag(jd) beschriftet die Zeile. Ergebnis: { kopf, zeilen }; die Beleuchtung des Mondes steht als { phase, text } darin,
// phase 0 bis 3 nur an Tagen einer Hauptphase.
export function monatstabelle(eph, beobachter, zone, jahr, monat, inhalt, schmal, tag) {
  const { swe } = eph, himmel = erstelleHimmel(eph, beobachter), { laenge } = beobachter, tage = monatstage(swe, jahr, monat);
  const zahl = (x, stellen = 0) => x.toFixed(stellen).replace(".", ",");
  const phasen = new Map();
  if (inhalt === "sonnemond" || inhalt === "mond") {
    for (let t = tagesgrenzen(zone, tage[0], laenge)[0]; t < tage.at(-1) + 2;) {
      const p = naechstePhasen(swe, t)[0];
      phasen.set(tagesbeginn(lokal(zone, p.jd, laenge)), p.phase);
      t = p.jd + 1;
    }
  }
  const zeilen = tage.map((t) => {
    const [von, bis] = tagesgrenzen(zone, t, laenge), uhr = (jd) => uhrzeit(zone, jd, laenge, t);
    const immer = (x) => x.dauer >= bis - von - 1e-6;
    const alle = (liste, text = (e) => uhr(e.jd)) => liste.map(text).join(" / ") || "–";
    // Auf- oder Untergang; „immer“ heißt, der Himmelskörper bleibt den ganzen Tag über dem Horizont.
    const wechsel = (x, art, text) => (immer(x) ? "immer" : alle(x[art], text));
    const lang = (x) => (immer(x) ? "ganzer Tag" : x.dauer ? dauer(x.dauer) : "–");
    const licht = () => { const p = mondphase(swe, (von + bis) / 2); return { phase: phasen.get(t) ?? null, text: `${zahl(p.anteil * 100)} %` }; };
    // Beginn und Ende der hellen Zeit ab einer Dämmerungsstufe: 1 astronomisch, 3 bürgerlich
    const daemmerung = (stufe) => {
      const a = himmel.abschnitte(von, bis), i = a.findIndex((x) => x.stufe >= stufe), j = a.findLastIndex((x) => x.stufe >= stufe);
      return [i > 0 ? uhr(a[i].von) : "–", j >= 0 && j < a.length - 1 ? uhr(a[j].bis) : "–"];
    };
    const zeile = [tag(t)];
    if (inhalt === "sonnemond") {
      const s = himmel.koerper(SONNE.nr, von, bis), m = himmel.koerper(MOND.nr, von, bis);
      const b = schmal ? null : daemmerung(1);
      zeile.push(...(schmal ? [] : [b[0]]), wechsel(s, "auf"), wechsel(s, "unter"), ...(schmal ? [] : [b[1], lang(s)]), wechsel(m, "auf"), wechsel(m, "unter"), licht());
    } else {
      const k = AM_HIMMEL.find((x) => x.id === inhalt), x = himmel.koerper(k.nr, von, bis);
      const richtung = (e) => `${zahl(e.richtung)}° ${richtungstext(e.richtung)}`;
      zeile.push(wechsel(x, "auf"), ...(schmal ? [] : [alle(x.auf, richtung)]), alle(x.oben), alle(x.oben, (e) => `${zahl(e.hoehe, schmal ? 0 : 1)}°`), wechsel(x, "unter"), ...(schmal ? [] : [alle(x.unter, richtung), lang(x)]));
      if (inhalt === "mond") zeile.push(licht());
      if (inhalt === "sonne" && !schmal) zeile.push(daemmerung(3).join(" / "), daemmerung(1).join(" / "));
    }
    if (wochentag(t) === "So") zeile.klasse = "sonntag";
    return zeile;
  });
  const kopf = inhalt === "sonnemond"
    ? (schmal ? ["Tag", "Sonne auf", "unter", "Mond auf", "unter", "hell"] : ["Tag", "Nacht endet", "Sonne auf", "unter", "Nacht beginnt", "Tageslänge", "Mond auf", "unter", "beleuchtet"])
    : ["Tag", "Aufgang", ...(schmal ? [] : ["Richtung"]), schmal ? "höchster" : "Höchster Stand", "Höhe", schmal ? "Unterg." : "Untergang", ...(schmal ? [] : ["Richtung", "über Horizont"]),
      ...(inhalt === "mond" ? [schmal ? "hell" : "beleuchtet"] : []), ...(inhalt === "sonne" && !schmal ? ["bürgerl. Dämm.", "Nacht bis / ab"] : [])];
  return { kopf, zeilen };
}

// Sonne an drei Tagen je Monat, für das Jahresblatt
export function jahrestabelle(eph, beobachter, zone, jahr, tag) {
  const himmel = erstelleHimmel(eph, beobachter), { laenge } = beobachter;
  return Array.from({ length: 12 }, (_, i) => i + 1).flatMap((m) => [1, 11, 21].map((d) => {
    const t = jdAusDatum(eph.swe, jahr, m, jahr === 1582 && m === 10 && d === 11 ? 15 : d), [von, bis] = tagesgrenzen(zone, t, laenge), s = himmel.koerper(SONNE.nr, von, bis);
    const uhr = (liste) => liste.map((e) => uhrzeit(zone, e.jd, laenge, t)).join(" / ") || "–";
    return [tag(t), uhr(s.auf), uhr(s.unter), s.dauer >= bis - von - 1e-6 ? "ganzer Tag" : dauer(s.dauer), s.oben.length ? `${s.oben[0].hoehe.toFixed(1).replace(".", ",")}°` : "–"];
  }));
}
