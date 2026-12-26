// Steckbrief eines Himmelskörpers für einen Zeitpunkt. Liest nur aus dem Rechenkern und ändert nichts.
import { sternbild } from "./sternbilder.js";

const GRAD = Math.PI / 180, AE = 149597870.7, LICHT = 299792.458; // km und km/s
// Durchmesser am Äquator in km (IAU 2015); mittlere Umlaufzeit in Tagen gegenüber den Sternen
export const FEST = {
  sonne: { durchmesser: 1391400 }, mond: { durchmesser: 3475, umlauf: 27.32 },
  merkur: { durchmesser: 4881, umlauf: 87.97 }, venus: { durchmesser: 12104, umlauf: 224.7 }, erde: { durchmesser: 12756, umlauf: 365.26 }, mars: { durchmesser: 6792, umlauf: 686.98 },
  jupiter: { durchmesser: 142984, umlauf: 4332.6 }, saturn: { durchmesser: 120536, umlauf: 10759 }, uranus: { durchmesser: 51118, umlauf: 30687 }, neptun: { durchmesser: 49528, umlauf: 60190 },
};
const zahl = (x, stellen = 0) => new Intl.NumberFormat("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen, signDisplay: "negative" }).format(x).replace("-", "−");
const entfernung = (ae) => (ae < 0.01 ? `${zahl(Math.round((ae * AE) / 100) * 100)} km` : `${zahl(ae, 3)} AE, ${zahl((ae * AE) / 1e6, ae < 2 ? 1 : 0)} Mio. km`);
function lichtzeit(ae) {
  const s = (ae * AE) / LICHT, m = Math.round(s / 60);
  return s < 60 ? `${zahl(s, 1)} s` : s < 3600 ? `${zahl(s / 60, 1)} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}
const umlauftext = (t) => (t < 1000 ? `${zahl(t, 1)} Tage` : `${zahl(t / 365.25, 1)} Jahre`);
const winkelgroesse = (grad) => (grad > 1 / 60 ? `${zahl(grad * 60, 1)}′` : `${zahl(grad * 3600, 1)}″`);

// Rohwerte, damit die Tests sie prüfen können. sonne: Ort der Sonne von der Erde aus
export function werte(eph, jd, { k, helio, geo }, sonne) {
  const w = { ...FEST[k.id] };
  if (helio) {
    const { abstand: r, breite, vLaenge, vBreite, vAbstand } = eph.umDieSonne2000(jd, k.nr);
    w.sonnenabstand = helio.abstand;
    w.tempo = (Math.hypot(vAbstand, r * vBreite * GRAD, r * Math.cos(breite * GRAD) * vLaenge * GRAD) * AE) / 86400;
  }
  if (geo) {
    const a = eph.erscheinung(jd, k.nr);
    Object.assign(w, { erdabstand: geo.abstand, helligkeit: a.helligkeit, beleuchtet: a.beleuchtet, groesse: a.groesse, sternbild: sternbild(...eph.aequatorial2000(jd, k.nr)) });
    if (k.id !== "sonne") Object.assign(w, { winkel: a.winkel, oestlich: ((geo.laenge - sonne.laenge + 540) % 360) - 180 > 0 });
    if (k.bahn) w.rueck = geo.vLaenge < 0;
  }
  return w;
}

// [[Bezeichnung, Text], …]
export function steckbrief(eph, jd, stand, sonne) {
  const w = werte(eph, jd, stand, sonne), mond = stand.k.id === "mond";
  return [
    w.sonnenabstand && ["Abstand zur Sonne", entfernung(w.sonnenabstand)],
    w.erdabstand && ["Abstand zur Erde", entfernung(w.erdabstand)],
    w.erdabstand && ["Licht zur Erde", lichtzeit(w.erdabstand)],
    w.tempo && ["Tempo auf der Bahn", `${zahl(w.tempo, 1)} km/s`],
    w.umlauf && [mond ? "Umlauf um die Erde" : "Umlauf um die Sonne", umlauftext(w.umlauf)],
    ["Durchmesser", `${zahl(w.durchmesser)} km`],
    w.sternbild !== undefined && ["Steht im Sternbild", w.sternbild ?? "–"],
    w.winkel !== undefined && ["Winkel zur Sonne", `${zahl(w.winkel)}° ${w.oestlich ? "östlich" : "westlich"} (${w.winkel < 10 ? "sonnennah" : w.oestlich ? "abends" : "morgens"})`],
    w.rueck !== undefined && ["Lauf am Himmel", w.rueck ? "rückläufig" : "rechtläufig"],
    w.beleuchtet !== undefined && stand.k.id !== "sonne" && ["Beleuchtet", `${zahl(w.beleuchtet * 100)} %`],
    // Beim Mond schwankt die gerechnete Helligkeit nahe Neumond ins Sinnlose.
    w.helligkeit !== undefined && !mond && ["Helligkeit", `${zahl(w.helligkeit, 1)} mag`],
    w.groesse && ["Scheinbare Größe", winkelgroesse(w.groesse)],
  ].filter(Boolean);
}
