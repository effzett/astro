// Merkur und Venus vor der Sonne, Planeten hinter dem Mond: weltweite Liste und Ablauf an einem Ort. Zeiten in Weltzeit.
import { KOERPER } from "./ephemeride.js";
import { ABPLATTUNG, ERDE, ergebnis, gitter, GRAD, kleinste, KM, nullstelle, RM, RS, sichtgitter, winkel } from "./finsternis.js";
import { erstelleHimmel, mondphase } from "./himmel.js";

const SONNE = 0, MOND = 1, ERDBAHN = 14;
// Mittlere Halbmesser in km (IAU 2015). Bei Saturn zählt die Kugel ohne die Ringe.
const HALBMESSER = { 2: 2439.7, 3: 6051.8, 4: 3389.5, 5: 69911, 6: 58232, 7: 25362, 8: 24622 };
export const BEDECKBAR = KOERPER.filter((k) => HALBMESSER[k.nr]);
const planet = (id) => BEDECKBAR.find((k) => k.id === id);
const voll = (x) => ((x % 360) + 360) % 360;

// Ein Vorgang hat eine große Scheibe (Sonne oder Mond) und eine kleine (Planet).
// Durchgang: der Planet zieht vor der Sonne vorbei. Bedeckung: er verschwindet hinter dem Mond.
const scheiben = (art) => (art === "bedeckung" ? { gross: MOND, halb: RM } : { gross: SONNE, halb: RS });

function rechner(swe, art, nr, flags = 0) {
  const { gross, halb } = scheiben(art), klein = HALBMESSER[nr] / KM, f = swe.SEFLG_SWIEPH | swe.SEFLG_EQUATORIAL | flags;
  return (jd) => {
    const g = ergebnis(swe.calc_ut(jd, gross, f)).xx, k = ergebnis(swe.calc_ut(jd, nr, f)).xx;
    return { g, k, d: winkel(g, k), rg: Math.asin(halb / g[2]) / GRAD, rk: Math.asin(klein / k[2]) / GRAD };
  };
}

// Wie weit sich die beiden Mittelpunkte gegeneinander verschieben können, wenn man vom Erdmittelpunkt an den Rand der Erde
// geht, in Grad. Gemessen in Richtung ihres Abstands, weil die Erde abgeplattet ist.
function spielraum({ g, k }) {
  const naeher = Math.abs(ERDE / g[2] - ERDE / k[2]) / GRAD, dekl = g[1] * GRAD;
  const o = (((g[0] - k[0] + 540) % 360) - 180) * Math.cos(dekl), n = g[1] - k[1], l = Math.hypot(o, n) || 1;
  const pol2 = ((1 - ABPLATTUNG) * Math.cos(dekl)) ** 2 + Math.sin(dekl) ** 2;
  return naeher * Math.sqrt((o / l) ** 2 + pol2 * (n / l) ** 2);
}

// Zeitpunkt nach jd, zu dem der schnellere Körper in Länge den langsameren einholt
function einholen(swe, jd, schnell, langsam, flags) {
  const f = swe.SEFLG_SWIEPH | swe.SEFLG_SPEED | flags;
  let t = jd;
  for (let i = 0; i < 12; i++) {
    const a = ergebnis(swe.calc_ut(t, schnell, f)).xx, b = ergebnis(swe.calc_ut(t, langsam, f)).xx;
    const rest = i ? ((b[0] - a[0] + 540) % 360 + 360) % 360 - 180 : voll(b[0] - a[0]);
    const schritt = rest / (a[3] - b[3]);
    t += schritt;
    if (i && Math.abs(schritt) < 1e-3) break;
  }
  return t;
}

// Alle Vorgänge eines Planeten, deren Mitte zwischen von und bis liegt. Bis zum nächsten Treffen vergehen höchstens
// 130 Tage (Merkur), 590 (Venus) und 31 (Mond).
function* treffen(swe, art, nr, von, bis) {
  const mond = art === "bedeckung", helio = swe.SEFLG_HELCTR, abstand = mond ? 20 : nr === 2 ? 60 : 400, breite = mond ? 1.45 : 0.4;
  const lage = rechner(swe, art, nr), fenster = mond ? 0.2 : 0.6;
  for (let t = von - 1; ;) {
    const k = mond ? einholen(swe, t, MOND, nr, 0) : einholen(swe, t, nr, ERDBAHN, helio);
    if (k > bis + 1) return;
    t = k + abstand;
    if (lage(k).d > breite) { yield { jd: k }; continue; }
    const jd = kleinste((x) => lage(x).d, k - fenster, k + fenster), m = lage(jd), spiel = spielraum(m);
    if (jd < von || jd >= bis || m.d >= m.rg + m.rk + spiel) { yield { jd: k }; continue; }
    // Zeitraum, in dem irgendwo auf der Erde etwas zu sehen ist
    const rand = (x) => { const l = lage(x); return l.d - l.rg - l.rk - spielraum(l); };
    const innen = m.rg - m.rk, weit = mond ? 0.25 : 0.4;
    yield { jd: k, f: { art, planet: BEDECKBAR.find((p) => p.nr === nr).id, jd, abstand: m.d, anfang: nullstelle(rand, jd - weit, jd), ende: nullstelle(rand, jd, jd + weit),
      typ: m.d - spiel >= innen ? "partiell" : !mond && m.d + spiel > innen ? "gemischt" : "voll" } };
  }
}

// Liste über einen Zeitraum, nach Zeit geordnet. planeten: Kennungen. pause(jd) wie in finsternis.js
export async function sammleDurchgaenge(eph, art, planeten, von, bis, pause) {
  const liste = [];
  let zuletzt = performance.now();
  for (let a = von; a < bis; a += 36525) {
    const b = Math.min(bis, a + 36525);
    await eph.bereitstellen(a - 3, b + 800);
    for (const id of planeten) for (const { jd, f } of treffen(eph.swe, art, planet(id).nr, a, b)) {
      if (f) liste.push(f);
      if (performance.now() - zuletzt > 40) {
        if (await pause?.(jd) === false) return null;
        zuletzt = performance.now();
      }
    }
  }
  return liste.sort((x, y) => x.jd - y.jd);
}

// Winkel am Rand der großen Scheibe, von Norden über Osten gezählt
const positionswinkel = (g, k) => {
  const dr = (k[0] - g[0]) * GRAD, dg = g[1] * GRAD, dk = k[1] * GRAD;
  return voll(Math.atan2(Math.sin(dr) * Math.cos(dk), Math.sin(dk) * Math.cos(dg) - Math.cos(dk) * Math.sin(dg) * Math.cos(dr)) / GRAD);
};

export function erstelleDurchgang(eph, ort) {
  const { swe } = eph, himmel = erstelleHimmel(eph, ort), geo = [ort.laenge, ort.breite, ort.hoehe ?? 0];

  // Ablauf am Ort, null, wenn der Planet hier an der Scheibe vorbeizieht.
  // kontakte: erste Berührung, ganz vor oder hinter der Scheibe, Mitte, Ende davon, letzte Berührung
  function ablauf(f) {
    const { nr } = planet(f.planet), lage = rechner(swe, f.art, nr, swe.SEFLG_TOPOCTR), mond = f.art === "bedeckung";
    swe.set_topo(...geo);
    const schritte = 16, schritt = (f.ende - f.anfang) / schritte;
    let best = f.anfang, kleinst = Infinity;
    for (let i = 0; i <= schritte; i++) {
      const { d } = lage(f.anfang + i * schritt);
      if (d < kleinst) { kleinst = d; best = f.anfang + i * schritt; }
    }
    // Der Mond zieht höchstens 0,7° je Stunde weiter: Was hier noch weit weg ist, trifft nicht mehr.
    if (mond && kleinst > 0.3 + 0.7 * 12 * schritt) return null;
    const mitte = kleinste((x) => lage(x).d, best - schritt, best + schritt), m = lage(mitte);
    if (m.d >= m.rg + m.rk) return null;
    const aussen = (x) => { const l = lage(x); return l.d - l.rg - l.rk; }, innen = (x) => { const l = lage(x); return l.d - l.rg + l.rk; };
    const weit = mond ? 0.12 : 0.25, ganz = innen(mitte) < 0;
    const k = [nullstelle(aussen, mitte - weit, mitte), null, mitte, null, nullstelle(aussen, mitte, mitte + weit)];
    if (ganz) { k[1] = nullstelle(innen, k[0], mitte); k[3] = nullstelle(innen, mitte, k[4]); }
    const sichtbar = himmel.obenZeiten(mond ? nr : SONNE, k[0], k[4]);
    const zeiten = sichtbar.map(([a, b]) => Math.min(b, Math.max(a, mitte)));
    const hoehepunkt = zeiten.length ? zeiten.reduce((a, b) => (Math.abs(b - mitte) < Math.abs(a - mitte) ? b : a)) : null;
    return { typ: ganz ? "voll" : "partiell", kontakte: k, sichtbar, best: hoehepunkt === null ? null : { jd: hoehepunkt },
      sonne: mond && hoehepunkt !== null ? himmel.stand(hoehepunkt, SONNE).wahr : null,
      ganz: sichtbar.length === 1 && sichtbar[0][1] - sichtbar[0][0] > k[4] - k[0] - 1e-6 };
  }

  // Lage des Planeten zur Mitte der Scheibe: x nach rechts (Westen), y nach oben (Norden), in Halbmessern der Scheibe.
  // winkel ist der Positionswinkel, d der Abstand der Mittelpunkte in Grad.
  function ansicht(f, jd) {
    swe.set_topo(...geo);
    const { g, k, d, rg, rk } = rechner(swe, f.art, planet(f.planet).nr, swe.SEFLG_TOPOCTR)(jd), w = positionswinkel(g, k);
    return { jd, x: (-Math.sin(w * GRAD) * d) / rg, y: (Math.cos(w * GRAD) * d) / rg, r: rk / rg, d, rk, winkel: w };
  }

  // Richtung zum Zenit an der Scheibe, als Positionswinkel
  function zenit(f, jd) {
    swe.set_topo(...geo);
    const { gross } = scheiben(f.art), x = ergebnis(swe.calc_ut(jd, gross, swe.SEFLG_SWIEPH | swe.SEFLG_EQUATORIAL | swe.SEFLG_TOPOCTR)).xx;
    return positionswinkel(x, [swe.sidtime(jd) * 15 + ort.laenge, ort.breite]);
  }

  return { himmel, ablauf, ansicht, zenit };
}

// Beleuchtung des Mondes: Positionswinkel der Mitte des hellen Randes, beleuchteter Anteil und Abstand der Sonne vom Planeten
export function mondlicht(swe, f) {
  const lage = (nr) => ergebnis(swe.calc_ut(f.jd, nr, swe.SEFLG_SWIEPH | swe.SEFLG_EQUATORIAL)).xx, s = lage(SONNE);
  const { winkel: phase, anteil } = mondphase(swe, f.jd);
  return { winkel: positionswinkel(lage(MOND), s), anteil, phase, sonnenabstand: winkel(lage(planet(f.planet).nr), s) };
}

// Durchgang vom Erdmittelpunkt aus: die vier Kontakte (ohne Mitte) und der Planetendurchmesser in Grad
export function geozentrisch(swe, f) {
  const lage = rechner(swe, f.art, planet(f.planet).nr), m = lage(f.jd);
  const kontakt = (r) => (m.d < r(m) ? [nullstelle((x) => { const l = lage(x); return l.d - r(l); }, f.jd - 0.4, f.jd), nullstelle((x) => { const l = lage(x); return l.d - r(l); }, f.jd, f.jd + 0.4)] : [null, null]);
  const [a, d] = kontakt((l) => l.rg + l.rk), [b, c] = kontakt((l) => l.rg - l.rk);
  return { kontakte: [a, b, c, d], abstand: m.d, rg: m.rg, rk: m.rk };
}

// Karte: Durchgang wie sichtgitter für die Sonne. Bedeckung: 0 nicht, 1 am Taghimmel, 2 in der Dämmerung, 3 bei Nacht
export function durchgangsgitter(swe, f, grad = 2, schritte = 180) {
  if (f.art !== "bedeckung") {
    const k = geozentrisch(swe, f).kontakte;
    return sichtgitter(swe, SONNE, k[0] ?? f.anfang, k[3] ?? f.ende, grad);
  }
  const { nr } = planet(f.planet), klein = HALBMESSER[nr] / KM;
  const zeiten = Array.from({ length: schritte + 1 }, (_, i) => {
    const jd = f.anfang + ((f.ende - f.anfang) * i) / schritte;
    const xyz = (n) => ergebnis(swe.calc_ut(jd, n, swe.SEFLG_SWIEPH | swe.SEFLG_EQUATORIAL | swe.SEFLG_XYZ)).xx, s = xyz(SONNE), l = Math.hypot(s[0], s[1], s[2]);
    return { m: xyz(MOND), p: xyz(nr), s: s.map((x) => x / l), stern: swe.sidtime(jd) * 15 };
  });
  return gitter(grad, ({ laenge, cb, sb, quer, hoch }) => {
    let best = 0;
    for (const { m, p, s, stern } of zeiten) {
      const t = (stern + laenge) * GRAD, ct = Math.cos(t), st = Math.sin(t);
      const mx = m[0] - quer * ct, my = m[1] - quer * st, mz = m[2] - hoch, dm = Math.sqrt(mx * mx + my * my + mz * mz);
      if (mx * cb * ct + my * cb * st + mz * sb < -0.0099 * dm) continue; // Mond unter dem Horizont, 34' Lichtbrechung
      const px = p[0] - quer * ct, py = p[1] - quer * st, pz = p[2] - hoch, dp = Math.sqrt(px * px + py * py + pz * pz);
      const kx = my * pz - mz * py, ky = mz * px - mx * pz, kz = mx * py - my * px;
      if (Math.sqrt(kx * kx + ky * ky + kz * kz) / (dm * dp) >= RM / dm + klein / dp) continue;
      const sonne = s[0] * cb * ct + s[1] * cb * st + s[2] * sb;
      best = Math.max(best, sonne > -0.0145 ? 1 : sonne > -0.1045 ? 2 : 3);
    }
    return best;
  });
}
