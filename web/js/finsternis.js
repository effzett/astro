// Sonnen- und Mondfinsternisse: weltweite Liste, Ablauf an einem Ort, Verlauf auf der Erde. Zeiten in Weltzeit.
import { erstelleHimmel } from "./himmel.js";

const SONNE = 0, MOND = 1;
export const GRAD = Math.PI / 180, KM = 149597870.7, RS = 696000 / KM, RM = 1738.15 / KM; // Halbmesser in AE wie in der Swiss Ephemeris
// Für Anfang und Ende der Totalität zählt ein etwas kleinerer Mond, weil Sonnenlicht durch die Täler am Mondrand scheint.
// Derselbe Faktor steht in der Swiss Ephemeris.
const TAL = 0.99916;
export const ERDE = 6378.137 / KM, ABPLATTUNG = 1 / 298.257;

// Bedeckter Teil der Sonnenfläche; rs, rm Halbmesser, d Abstand der Mittelpunkte, alles im selben Maß
export function flaeche(rs, rm, d) {
  if (d >= rs + rm) return 0;
  if (d <= Math.abs(rs - rm)) return rm >= rs ? 1 : (rm / rs) ** 2;
  const a = Math.acos((d * d + rs * rs - rm * rm) / (2 * d * rs)), b = Math.acos((d * d + rm * rm - rs * rs) / (2 * d * rm));
  return (rs * rs * (a - Math.sin(2 * a) / 2) + rm * rm * (b - Math.sin(2 * b) / 2)) / (Math.PI * rs * rs);
}

export const winkel = (a, b) => 2 * Math.asin(Math.min(1, Math.sqrt(Math.sin(((a[1] - b[1]) * GRAD) / 2) ** 2 +
  Math.cos(a[1] * GRAD) * Math.cos(b[1] * GRAD) * Math.sin(((a[0] - b[0]) * GRAD) / 2) ** 2))) / GRAD;

export function nullstelle(f, a, b) {
  const vorne = f(a) < 0;
  for (let i = 0; i < 34; i++) {
    const m = (a + b) / 2;
    if ((f(m) < 0) === vorne) a = m; else b = m;
  }
  return (a + b) / 2;
}

// Stelle des kleinsten Werts zwischen a und b, auf 0,2 s genau
export function kleinste(f, a, b) {
  while (b - a > 2e-6) {
    const p = a + (b - a) / 3, q = b - (b - a) / 3;
    if (f(p) < f(q)) b = q; else a = p;
  }
  return (a + b) / 2;
}

export const ergebnis = (r) => { if (r.retflag < 0) throw new Error(r.serr); return r; };

// Nächste Sonnenfinsternis irgendwo auf der Erde nach jd:
// { art, jd, typ, anfang, ende (Halbschatten auf der Erde), zentral: [anfang, ende] | null }
export function naechsteSonne(swe, jd) {
  const { retflag, tret } = ergebnis(swe.sol_eclipse_when_glob(jd, swe.SEFLG_SWIEPH, 0, false));
  const typ = retflag & swe.SE_ECL_ANNULAR_TOTAL ? "hybrid" : retflag & swe.SE_ECL_TOTAL ? "total" : retflag & swe.SE_ECL_ANNULAR ? "ringfoermig" : "partiell";
  // Streift der Halbschatten die Erde nur eben, liefert die Bibliothek manchmal 0 statt Anfang und Ende. Länger als 3,2 Stunden
  // vor und nach dem Höhepunkt dauert keine.
  return { art: "sonne", jd: tret[0], typ, anfang: tret[2] || tret[0] - 0.135, ende: tret[3] || tret[0] + 0.135, zentral: tret[6] && tret[7] ? [tret[6], tret[7]] : null };
}

// Nächste Mondfinsternis. kontakte: Halbschatten, Kernschatten, Totalität, je Anfang und Ende oder null
export function naechsterMond(swe, jd) {
  const { retflag, tret } = ergebnis(swe.lun_eclipse_when(jd, swe.SEFLG_SWIEPH, 0, false));
  const { attr } = ergebnis(swe.lun_eclipse_how(tret[0], swe.SEFLG_SWIEPH, [0, 0, 0]));
  const paar = (i) => (tret[i] ? [tret[i], tret[i + 1]] : null);
  const typ = retflag & swe.SE_ECL_TOTAL ? "total" : retflag & swe.SE_ECL_PARTIAL ? "partiell" : "halbschatten";
  return { art: "mond", jd: tret[0], typ, anfang: tret[6], ende: tret[7], kontakte: { halb: paar(6), kern: paar(2), total: paar(4) }, groesse: attr[0], halbgroesse: attr[1] };
}

export const TYPNAMEN = { total: "total", ringfoermig: "ringförmig", hybrid: "hybrid", partiell: "partiell", halbschatten: "nur Halbschatten" };

// Liste über einen Zeitraum. pause(jd) wie in finde.js: alle 40 ms, false bricht ab
export async function sammle(eph, art, von, bis, pause) {
  const liste = [], naechste = art === "sonne" ? naechsteSonne : naechsterMond;
  let bereit = von, zuletzt = performance.now();
  for (let t = von; t < bis;) {
    if (t + 400 > bereit) {
      bereit = Math.min(bis + 400, t + 36525);
      await eph.bereitstellen(t - 2, bereit);
    }
    const f = naechste(eph.swe, t);
    if (f.jd >= bis) break;
    liste.push(f);
    t = f.jd + 20;
    if (performance.now() - zuletzt > 40) {
      if (await pause?.(t) === false) return null;
      zuletzt = performance.now();
    }
  }
  return liste;
}

export function erstelleOertlich(eph, ort) {
  const { swe } = eph, himmel = erstelleHimmel(eph, ort), geo = [ort.laenge, ort.breite, ort.hoehe ?? 0];
  const lage = (jd) => {
    const f = swe.SEFLG_SWIEPH | swe.SEFLG_TOPOCTR | swe.SEFLG_EQUATORIAL;
    const s = ergebnis(swe.calc_ut(jd, SONNE, f)).xx, m = ergebnis(swe.calc_ut(jd, MOND, f)).xx;
    return { d: winkel(s, m), rs: Math.asin(RS / s[2]) / GRAD, rm: Math.asin(RM / m[2]) / GRAD };
  };
  const groesse = ({ d, rs, rm }) => (rs + rm - d) / (2 * rs);

  // Ablauf einer Sonnenfinsternis am Ort, null, wenn der Halbschatten ihn nicht trifft
  function sonne(f) {
    swe.set_topo(...geo);
    const schritt = (f.ende - f.anfang) / 16;
    let best = f.anfang, kleinst = Infinity;
    for (let i = 0; i <= 16; i++) {
      const { d } = lage(f.anfang + i * schritt);
      if (d < kleinst) { kleinst = d; best = f.anfang + i * schritt; }
    }
    const mitte = kleinste((jd) => lage(jd).d, best - schritt, best + schritt), l = lage(mitte);
    if (l.d >= l.rs + l.rm) return null;
    const aussen = (jd) => { const x = lage(jd); return x.d - x.rs - x.rm; }, innen = (jd) => { const x = lage(jd); return x.d - Math.abs(x.rs - TAL * x.rm); };
    const voll = innen(mitte) < 0;
    const kontakte = [nullstelle(aussen, mitte - 0.12, mitte), voll ? nullstelle(innen, mitte - 0.02, mitte) : null, mitte, voll ? nullstelle(innen, mitte, mitte + 0.02) : null, nullstelle(aussen, mitte, mitte + 0.12)];
    const sichtbar = himmel.obenZeiten(SONNE, kontakte[0], kontakte[4]);
    swe.set_topo(...geo);
    // Höhepunkt über dem Horizont: die Mitte selbst oder der Auf- oder Untergang, der ihr am nächsten liegt
    const zeiten = sichtbar.flatMap(([x, y]) => [Math.min(y, Math.max(x, mitte))]);
    const hoehepunkt = zeiten.length ? zeiten.reduce((x, y) => (Math.abs(y - mitte) < Math.abs(x - mitte) ? y : x)) : null;
    const bei = (jd) => { const x = lage(jd); return { jd, groesse: groesse(x), bedeckung: flaeche(x.rs, x.rm, x.d) }; };
    return { typ: voll ? (TAL * l.rm > l.rs ? "total" : "ringfoermig") : "partiell", kontakte, sichtbar, mitte: bei(mitte), best: hoehepunkt === null ? null : bei(hoehepunkt),
      vollSichtbar: voll && sichtbar.some(([x, y]) => x < kontakte[3] && y > kontakte[1]) };
  }

  // Sichtbarkeit einer Mondfinsternis am Ort. typ und best gelten für den sichtbaren Teil; null: Mond die ganze Zeit unter dem Horizont
  function mond(f) {
    const sichtbar = himmel.obenZeiten(MOND, f.anfang, f.ende);
    if (!sichtbar.length) return null;
    const trifft = (paar) => paar && sichtbar.some(([x, y]) => x < paar[1] && y > paar[0]);
    const typ = trifft(f.kontakte.total) ? "total" : trifft(f.kontakte.kern) ? "partiell" : "halbschatten";
    const best = sichtbar.map(([x, y]) => Math.min(y, Math.max(x, f.jd))).reduce((x, y) => (Math.abs(y - f.jd) < Math.abs(x - f.jd) ? y : x));
    return { typ, sichtbar, best, ganz: sichtbar.length === 1 && sichtbar[0][1] - sichtbar[0][0] > f.ende - f.anfang - 1e-6 };
  }

  return {
    himmel, sonne, mond,
    bedeckung: (jd) => { swe.set_topo(...geo); const x = lage(jd); return { ...x, bedeckung: flaeche(x.rs, x.rm, x.d), groesse: groesse(x) }; },
    // Lage der Mondmitte zur Sonnenmitte, wie man sie sieht: x nach rechts, y nach oben, in Sonnenhalbmessern
    ansicht(jd) {
      const s = himmel.stand(jd, SONNE), m = himmel.stand(jd, MOND), { rs, rm } = lage(jd);
      const dr = ((m.richtung - s.richtung + 540) % 360) - 180;
      return { x: (dr * Math.cos(s.wahr * GRAD)) / rs, y: (m.wahr - s.wahr) / rs, r: rm / rs };
    },
  };
}

// Mond und Erdschatten in Grad um die Schattenmitte, Norden oben, Osten links wie am Himmel der Nordhalbkugel
export function mondbahn(swe, f) {
  const lage = (jd) => {
    const [s, m] = [SONNE, MOND].map((nr) => ergebnis(swe.calc_ut(jd, nr, swe.SEFLG_SWIEPH | swe.SEFLG_EQUATORIAL)).xx);
    const dr = ((m[0] - s[0] - 180 + 540) % 360) - 180;
    return { x: -dr * Math.cos(s[1] * GRAD), y: m[1] + s[1], rm: Math.asin(RM / m[2]) / GRAD, rs: Math.asin(RS / s[2]) / GRAD };
  };
  const p = lage(f.anfang), halb = Math.hypot(p.x, p.y) - p.rm;
  const k = f.kontakte.kern && lage(f.kontakte.kern[0]);
  // Ohne Berührung des Kernschattens folgt dessen Halbmesser aus dem des Halbschattens.
  return { lage, halb, kern: k ? Math.hypot(k.x, k.y) - k.rm : halb - 2 * p.rs * 1.02 };
}

// Zentrallinie als Punkte { jd, laenge, breite }
export function zentrallinie(swe, f, punkte = 80) {
  if (!f.zentral) return [];
  const [a, b] = f.zentral;
  return Array.from({ length: punkte + 1 }, (_, i) => {
    const jd = a + ((b - a) * (i + 0.02 * (punkte / 2 - i) / punkte)) / punkte;
    const { retflag, geopos } = ergebnis(swe.sol_eclipse_where(jd, swe.SEFLG_SWIEPH));
    return retflag > 0 ? { jd, laenge: geopos[0], breite: geopos[1] } : null;
  }).filter(Boolean);
}

// Größte Finsternis: Ort, Dauer der Totalität oder Ringform dort und Breite des Streifens in km
export function groesste(eph, f) {
  const { swe } = eph, { geopos, attr } = ergebnis(swe.sol_eclipse_where(f.jd, swe.SEFLG_SWIEPH));
  const ort = { laenge: geopos[0], breite: geopos[1] };
  const k = f.typ === "partiell" ? null : erstelleOertlich(eph, ort).sonne(f)?.kontakte;
  return { ...ort, dauer: k?.[1] ? k[3] - k[1] : null, streifen: f.zentral ? Math.abs(attr[3]) : null };
}

// Raster über die ganze Erde: ein Wert je Zelle, zeilenweise ab 90° N, 180° W. wert(ort) bekommt Breite und Länge in Grad und
// den Ort im Erdkörper in AE: quer zur Achse und längs der Achse.
export function gitter(grad, wert) {
  const spalten = 360 / grad, zeilen = 180 / grad, feld = new Float32Array(spalten * zeilen), e2 = ABPLATTUNG * (2 - ABPLATTUNG);
  for (let z = 0; z < zeilen; z++) {
    const breite = 90 - (z + 0.5) * grad, cb = Math.cos(breite * GRAD), sb = Math.sin(breite * GRAD), n = ERDE / Math.sqrt(1 - e2 * sb * sb);
    for (let sp = 0; sp < spalten; sp++) feld[z * spalten + sp] = wert({ breite, laenge: -180 + (sp + 0.5) * grad, cb, sb, quer: n * cb, hoch: n * (1 - e2) * sb });
  }
  return { grad, spalten, zeilen, feld };
}

// Größte sichtbare Bedeckung für ein Gitter über die ganze Erde: Feld mit einem Wert je Zelle, zeilenweise ab 90° N, 180° W.
// Rechnet mit Vektoren vom Beobachter zu Sonne und Mond statt für jeden Ort über den Rechenkern.
export function bedeckungsgitter(swe, f, grad = 2, schritte = 72) {
  const zeiten = Array.from({ length: schritte + 1 }, (_, i) => {
    const jd = f.anfang + ((f.ende - f.anfang) * i) / schritte;
    const xyz = (nr) => ergebnis(swe.calc_ut(jd, nr, swe.SEFLG_SWIEPH | swe.SEFLG_EQUATORIAL | swe.SEFLG_XYZ)).xx;
    return { s: xyz(SONNE), m: xyz(MOND), stern: swe.sidtime(jd) * 15 };
  });
  return gitter(grad, ({ laenge, cb, sb, quer, hoch }) => {
    let best = 0;
    for (const { s, m, stern } of zeiten) {
      const t = (stern + laenge) * GRAD, ct = Math.cos(t), st = Math.sin(t);
      const sx = s[0] - quer * ct, sy = s[1] - quer * st, sz = s[2] - hoch, ds = Math.sqrt(sx * sx + sy * sy + sz * sz);
      if (sx * cb * ct + sy * cb * st + sz * sb < -0.0145 * ds) continue; // Sonne unter dem Horizont
      const mx = m[0] - quer * ct, my = m[1] - quer * st, mz = m[2] - hoch, dm = Math.sqrt(mx * mx + my * my + mz * mz);
      const kx = sy * mz - sz * my, ky = sz * mx - sx * mz, kz = sx * my - sy * mx;
      const d = Math.sqrt(kx * kx + ky * ky + kz * kz) / (ds * dm), rs = RS / ds, rm = RM / dm;
      if (d < rs + rm) best = Math.max(best, flaeche(rs, rm, d));
    }
    return best;
  });
}

// Wo ein Himmelskörper zwischen a und b über dem Horizont steht: 0 nie, 1 zum Teil, 2 die ganze Zeit
export function sichtgitter(swe, nr, a, b, grad = 2) {
  const orte = Array.from({ length: 9 }, (_, i) => {
    const jd = a + ((b - a) * i) / 8, x = ergebnis(swe.calc_ut(jd, nr, swe.SEFLG_SWIEPH | swe.SEFLG_EQUATORIAL)).xx;
    return { sd: Math.sin(x[1] * GRAD), cd: Math.cos(x[1] * GRAD), laenge: x[0] - swe.sidtime(jd) * 15, grenze: ERDE / x[2] - 0.0145 };
  });
  return gitter(grad, ({ laenge, cb, sb }) => {
    const oben = orte.filter((o) => sb * o.sd + cb * o.cd * Math.cos((laenge - o.laenge) * GRAD) > o.grenze).length;
    return oben === orte.length ? 2 : oben ? 1 : 0;
  });
}

// Wo eine Mondfinsternis zu sehen ist, wie sichtgitter. Gezählt wird der Kernschatten, wenn es einen gibt.
export const mondgitter = (swe, f, grad) => sichtgitter(swe, MOND, ...(f.kontakte.kern ?? f.kontakte.halb), grad);
