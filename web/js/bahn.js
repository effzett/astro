// Momentane Keplerbahn aus Ort und Geschwindigkeit. Sie dient nur zum Zeichnen der Bahnlinie;
// die Planetenorte selbst kommen immer aus dem Rechenkern.
const GRAD = Math.PI / 180;
const MU = 0.01720209895 ** 2; // Gaußsche Konstante, AE³/Tag²
const PRAEZESSION = 50.29 / 3600 / 365.25; // Grad/Tag, steckt in der Längengeschwindigkeit

const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const betrag = (a) => Math.hypot(...a);
const mal = (a, f) => a.map((x) => x * f);

export function kartesisch({ laenge, breite, abstand }) {
  const l = laenge * GRAD, b = breite * GRAD;
  return [abstand * Math.cos(b) * Math.cos(l), abstand * Math.cos(b) * Math.sin(l), abstand * Math.sin(b)];
}

// ort: Planet von der Sonne aus, durch ihn läuft die Linie.
// stand: Ort und Geschwindigkeit; bei Saturn, Uranus und Neptun um den Schwerpunkt des Sonnensystems,
// weil Jupiter die Sonne bewegt und diese Bahnlinien sonst sichtbar zittern.
export function bahnpunkte(ort, stand, schwerpunkt = false, anzahl = 180) {
  const mu = schwerpunkt ? MU * 1.00134 : MU;
  const ortHelio = kartesisch(ort);
  const l = stand.laenge * GRAD, b = stand.breite * GRAD;
  const vl = (stand.vLaenge - PRAEZESSION) * GRAD, vb = stand.vBreite * GRAD;
  const r = kartesisch(stand), R = stand.abstand;
  const er = mal(r, 1 / R);
  const el = [-Math.sin(l), Math.cos(l), 0];
  const eb = [-Math.sin(b) * Math.cos(l), -Math.sin(b) * Math.sin(l), Math.cos(b)];
  const v = er.map((x, i) => x * stand.vAbstand + el[i] * R * Math.cos(b) * vl + eb[i] * R * vb);
  const h = kreuz(r, v);
  const evek = kreuz(v, h).map((x, i) => x / mu - er[i]);
  const e = betrag(evek);
  const parameter = betrag(h) ** 2 / mu;
  const P = e > 1e-9 ? mal(evek, 1 / e) : er;
  const Q = kreuz(mal(h, 1 / betrag(h)), P);
  return Array.from({ length: anzahl + 1 }, (_, i) => {
    const w = (i / anzahl) * 2 * Math.PI;
    const d = parameter / (1 + e * Math.cos(w));
    return P.map((x, k) => ortHelio[k] - r[k] + d * (Math.cos(w) * x + Math.sin(w) * Q[k]));
  });
}
