// Auf- und Untergänge, Dämmerungen, Mondphasen und Kurven für einen Ort. Alle Zeiten sind Weltzeit als julianischer Tag.
import { KOERPER } from "./ephemeride.js";

export const AM_HIMMEL = KOERPER.filter((k) => k.id !== "erde");
// Lage der Sonne von dunkel nach hell; grenze ist die Höhe der Sonnenmitte, ab der die Stufe beginnt.
export const STUFEN = [
  { id: "nacht", name: "Nacht", grenze: -90 },
  { id: "astronomisch", name: "Astronomische Dämmerung", grenze: -18 },
  { id: "nautisch", name: "Nautische Dämmerung", grenze: -12 },
  { id: "buergerlich", name: "Bürgerliche Dämmerung", grenze: -6 },
  { id: "tag", name: "Tag", grenze: null }, // Oberrand der Sonne am Horizont, mit Lichtbrechung
];
const SONNE = 0, MOND = 1;
const GRAD = Math.PI / 180;
const voll = (x) => ((x % 360) + 360) % 360;

// ort: { breite, laenge, hoehe (m), druck (hPa), temperatur (°C) }
export function erstelleHimmel(eph, { breite, laenge, hoehe = 0, druck = 1013.25, temperatur = 10 }) {
  const { swe } = eph, geo = [laenge, breite, hoehe];

  // Nächstes Ereignis nach jd; null, wenn es keines gibt
  function naechstes(jd, nr, art) {
    const { retflag, tret, serr } = swe.rise_trans(jd, nr, "", swe.SEFLG_SWIEPH, art, geo, druck, temperatur);
    if (retflag === -2) return null;
    if (retflag < 0) throw new Error(serr);
    return tret;
  }
  function alle(von, bis, nr, art) {
    const liste = [];
    for (let t = von; ;) {
      const jd = naechstes(t, nr, art);
      if (jd === null || jd >= bis) return liste;
      if (jd >= von) liste.push(jd);
      t = Math.max(jd, t) + 0.01;
    }
  }

  // Höhe über dem Horizont, wie man sie sieht (mit Lichtbrechung), und Himmelsrichtung: 0° Nord, 90° Ost
  function stand(jd, nr) {
    swe.set_topo(...geo);
    const { retflag, xx, serr } = swe.calc_ut(jd, nr, swe.SEFLG_SWIEPH | swe.SEFLG_TOPOCTR | swe.SEFLG_EQUATORIAL);
    if (retflag < 0) throw new Error(serr);
    const { xaz } = swe.azalt(jd, swe.SE_EQU2HOR, geo, druck, temperatur, [xx[0], xx[1], xx[2]]);
    return { richtung: voll(xaz[0] + 180), hoehe: xaz[2], wahr: xaz[1] };
  }

  // Zeiten zwischen von und bis, in denen der Himmelskörper über dem Horizont steht: [[anfang, ende], …]
  function obenZeiten(von, bis, nr, auf = alle(von, bis, nr, swe.SE_CALC_RISE), unter = alle(von, bis, nr, swe.SE_CALC_SET)) {
    const wechsel = [...auf.map((jd) => ({ jd, oben: true })), ...unter.map((jd) => ({ jd, oben: false }))].sort((a, b) => a.jd - b.jd);
    if (!wechsel.length) return stand((von + bis) / 2, nr).hoehe > 0 ? [[von, bis]] : [];
    const zeiten = [];
    let oben = !wechsel[0].oben, zuletzt = von;
    for (const w of [...wechsel, { jd: bis }]) {
      if (oben && w.jd > zuletzt) zeiten.push([zuletzt, w.jd]);
      zuletzt = w.jd;
      oben = w.oben;
    }
    return zeiten;
  }

  return {
    stand,
    obenZeiten: (nr, von, bis) => obenZeiten(von, bis, nr),
    // Ein Himmelskörper an einem Tag. Mond und Planeten können an einem Kalendertag keinmal oder zweimal aufgehen.
    koerper(nr, von, bis) {
      const auf = alle(von, bis, nr, swe.SE_CALC_RISE), unter = alle(von, bis, nr, swe.SE_CALC_SET);
      const mitStand = (jd) => ({ jd, ...stand(jd, nr) });
      return { auf: auf.map(mitStand), oben: alle(von, bis, nr, swe.SE_CALC_MTRANSIT).map(mitStand), unter: unter.map(mitStand), dauer: obenZeiten(von, bis, nr, auf, unter).reduce((s, [a, b]) => s + b - a, 0) };
    },
    // Lückenlose Folge der Tagesabschnitte: [{ stufe: 0…4, von, bis }]
    abschnitte(von, bis) {
      const bits = [null, swe.SE_BIT_ASTRO_TWILIGHT, swe.SE_BIT_NAUTIC_TWILIGHT, swe.SE_BIT_CIVIL_TWILIGHT, 0];
      const wechsel = [];
      for (let i = 1; i < 5; i++) {
        for (const jd of alle(von, bis, SONNE, swe.SE_CALC_RISE | bits[i])) wechsel.push({ jd, vorher: i - 1, nachher: i });
        for (const jd of alle(von, bis, SONNE, swe.SE_CALC_SET | bits[i])) wechsel.push({ jd, vorher: i, nachher: i - 1 });
      }
      wechsel.sort((a, b) => a.jd - b.jd);
      let stufe = wechsel[0]?.vorher;
      if (stufe === undefined) {
        const s = stand((von + bis) / 2, SONNE);
        stufe = s.hoehe > 0 ? 4 : STUFEN.findLastIndex((x) => x.grenze !== null && s.wahr >= x.grenze);
      }
      const liste = [];
      let anfang = von;
      for (const w of [...wechsel, { jd: bis }]) {
        if (w.jd > anfang) liste.push({ stufe, von: anfang, bis: w.jd });
        anfang = w.jd;
        stufe = w.nachher;
      }
      return liste;
    },
    // Höhen und Richtungen in gleichmäßigen Schritten
    kurve(nr, von, bis, schritte) {
      return Array.from({ length: schritte + 1 }, (_, i) => {
        const jd = von + ((bis - von) * i) / schritte;
        return { jd, ...stand(jd, nr) };
      });
    },
    // Für die Jahresübersicht: Meridiandurchgang der Sonne und halbe Bögen über den vier Grenzen, ein Eintrag je Tag.
    // Rechnet mit Rektaszension, Deklination und Sternzeit statt über rise_trans und ist damit rund hundertmal so schnell.
    sonnentag(jdMittag) {
      const lage = (jd) => {
        const { retflag, xx, serr } = swe.calc_ut(jd, SONNE, swe.SEFLG_SWIEPH | swe.SEFLG_EQUATORIAL | swe.SEFLG_SPEED);
        if (retflag < 0) throw new Error(serr);
        return xx;
      };
      const x = lage(jdMittag);
      const winkel = ((swe.sidtime(jdMittag) * 15 + laenge - x[0] + 540) % 360 + 360) % 360 - 180;
      const mittag = jdMittag - winkel / (360.98565 - x[3]);
      const horizont = -(34 / 60) * (druck / 1010) * (283 / (273 + temperatur)) - 0.2667 / x[2];
      const bogen = (h, richtung) => {
        let halb = 0.25;
        for (let i = 0; i < 3; i++) {
          const dekl = x[1] + x[4] * (mittag + richtung * halb - jdMittag);
          const c = (Math.sin(h * GRAD) - Math.sin(breite * GRAD) * Math.sin(dekl * GRAD)) / (Math.cos(breite * GRAD) * Math.cos(dekl * GRAD));
          if (c <= -1) return Infinity; // bleibt den ganzen Tag darüber
          if (c >= 1) return null; // kommt nicht darüber
          halb = Math.acos(c) / GRAD / (360.98565 - x[3]);
        }
        return halb;
      };
      return { mittag, grenzen: [-18, -12, -6, horizont].map((h) => {
        const vor = bogen(h, -1), nach = bogen(h, 1);
        if (vor === null || nach === null) return null;
        return [mittag - Math.min(vor, 0.5), mittag + Math.min(nach, 0.5)];
      }) };
    },
  };
}

// Mond von der Erde aus: Abstand von der Sonne in Länge (0° Neumond, 180° Vollmond) und beleuchteter Anteil
export function mondphase(swe, jd) {
  const laenge = (nr) => { const { retflag, xx, serr } = swe.calc_ut(jd, nr, swe.SEFLG_SWIEPH); if (retflag < 0) throw new Error(serr); return xx[0]; };
  const { retflag, attr, serr } = swe.pheno_ut(jd, MOND, swe.SEFLG_SWIEPH);
  if (retflag < 0) throw new Error(serr);
  return { winkel: voll(laenge(MOND) - laenge(SONNE)), anteil: attr[1] };
}
export const PHASEN = ["Neumond", "Erstes Viertel", "Vollmond", "Letztes Viertel"];
export function phasenname({ winkel }) {
  const i = Math.round(winkel / 90) % 4;
  // Rund einen halben Tag um den genauen Zeitpunkt gilt der Name der Hauptphase.
  if (Math.abs(((winkel - i * 90 + 540) % 360) - 180) < 6) return PHASEN[i];
  return winkel < 90 ? "Zunehmende Sichel" : winkel < 180 ? "Zunehmender Mond" : winkel < 270 ? "Abnehmender Mond" : "Abnehmende Sichel";
}
// Die nächsten vier Hauptphasen nach jd: [{ phase: 0…3, jd }]
export function naechstePhasen(swe, jd) {
  const erste = Math.floor(mondphase(swe, jd).winkel / 90) + 1;
  let t = jd;
  return [0, 1, 2, 3].map((n) => {
    const phase = (erste + n) % 4;
    const rest = (z) => ((phase * 90 - mondphase(swe, z).winkel + 540) % 360) - 180;
    if (n) t += 7;
    else t += voll(rest(t)) / 12.19;
    for (let i = 0; i < 8; i++) t += rest(t) / 12.19;
    return { phase, jd: t };
  });
}

const ROSE = ["N", "NNO", "NO", "ONO", "O", "OSO", "SO", "SSO", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
export const richtungstext = (grad) => ROSE[Math.round(grad / 22.5) % 16];
