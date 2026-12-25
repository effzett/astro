// Findet alle zusammenhängenden Zeiträume, in denen sämtliche Bedingungen erfüllt sind.
// Sprungweiten kommen aus den höchsten Geschwindigkeiten; übersehen werden kann nur, was kürzer als KLEINST dauert.
import { erstelleMessung } from "./bedingungen.js";
import { JD_MAX, JD_MIN } from "./ephemeride.js";
import { jdAusDatum, tagesbeginn } from "./kalender.js";

export const KLEINST = 0.005; // Tage, rund 7 Minuten
const VORAUS = 36525; // so weit im Voraus werden Planetendateien geladen

// Von Anfang des ersten bis Ende des letzten Jahres, soweit die Daten reichen
export const zeitraum = (swe, von, bis) =>
  [Math.max(JD_MIN, jdAusDatum(swe, von, 1, 1)), Math.min(JD_MAX, jdAusDatum(swe, bis + 1, 1, 1))];

// treffer(t) liefert false, um aufzuhören. pause(jd) wird alle 40 ms aufgerufen und bricht mit false ab.
// t: { anfang, ende, best, guete, werte, offen }; offen: Der Treffer reicht über den Rand des Zeitraums hinaus.
export async function finde(eph, bedingungen, start, ziel, { treffer, pause }) {
  const r = ziel < start ? -1 : 1;
  const m = erstelleMessung(eph, bedingungen);
  let geladenBis = start, zuletzt = performance.now(), zaehler = 0;
  const vorZiel = (jd) => (ziel - jd) * r >= 0;

  // Hält Dateien bereit und gibt den Browser regelmäßig frei. false: abbrechen
  async function weiter(jd) {
    if ((jd - geladenBis) * r >= 0 && geladenBis !== ziel) {
      const bis = vorZiel(jd + r * VORAUS) ? jd + r * VORAUS : ziel;
      await eph.bereitstellen(Math.min(jd, bis), Math.max(jd, bis));
      geladenBis = bis;
    }
    if (++zaehler % 64 === 0 && performance.now() - zuletzt > 40) {
      const ja = await pause?.(jd);
      zuletzt = performance.now();
      return ja !== false;
    }
    return true;
  }

  let jd = start;
  while (vorZiel(jd)) {
    if (!(await weiter(jd))) return false;
    let s = m.schau(jd);
    if (!s.erfuellt) { jd += r * Math.max(KLEINST, s.sprung); continue; }

    const anfang = jd;
    let ende = jd, best = jd, guete = Infinity;
    while (vorZiel(jd) && s.erfuellt) {
      ende = jd;
      const g = m.guete(jd);
      if (g < guete) { guete = g; best = jd; }
      jd += r * Math.min(m.takt, Math.max(KLEINST, s.sprung));
      if (!vorZiel(jd)) break;
      if (!(await weiter(jd))) return false;
      s = m.schau(jd);
    }
    // Bestes Ergebnis zwischen den Nachbarproben auf rund eine Minute genau
    const [unten, oben] = anfang < ende ? [anfang, ende] : [ende, anfang];
    let a = Math.max(unten, best - m.takt), b = Math.min(oben, best + m.takt);
    while (b - a > 0.0005) {
      const p = a + (b - a) / 3, q = b - (b - a) / 3;
      if (m.guete(p) < m.guete(q)) b = q; else a = p;
    }
    if (m.guete((a + b) / 2) < guete) best = (a + b) / 2;
    const t = { anfang: unten, ende: oben, best, guete: m.guete(best), werte: m.werte(best), offen: anfang === start || !vorZiel(jd) };
    if (treffer(t) === false) return true;
  }
  return true;
}

// Der ganze Treffer, zu dem jd gehört; dort müssen die Bedingungen erfüllt sein.
async function ganzerTreffer(eph, bedingungen, jd, [von, bis], pause) {
  let anfang = jd, ganz;
  await finde(eph, bedingungen, jd, von, { treffer: (t) => { anfang = t.anfang; return false; }, pause });
  await finde(eph, bedingungen, anfang, bis, { treffer: (t) => { ganz = t; return false; }, pause });
  return ganz && { ...ganz, offen: anfang - von < KLEINST || bis - ganz.ende < KLEINST };
}

// Treffer, der den Tag ab jd berührt, sonst undefined
export async function trefferAmTag(eph, bedingungen, jd, zeitraum, pause) {
  const start = Math.max(zeitraum[0], jd), ziel = Math.min(zeitraum[1], jd + 1 - KLEINST / 5);
  let zeit;
  if (start < ziel) await finde(eph, bedingungen, start, ziel, { treffer: (t) => { zeit = t.best; return false; }, pause });
  return zeit === undefined ? undefined : ganzerTreffer(eph, bedingungen, zeit, zeitraum, pause);
}

// Nächster (richtung 1) oder voriger (-1) Treffer, dessen angezeigter Tag hinter dem Tag jd liegt; undefined: keiner
export async function nachbartreffer(eph, bedingungen, jd, richtung, zeitraum, pause) {
  const [von, bis] = zeitraum;
  const dahinter = (t) => t && (tagesbeginn(t.best) - jd) * richtung > 0;
  let start = Math.min(bis, Math.max(von, jd)), gefunden;
  await eph.bereitstellen(start);
  if (erstelleMessung(eph, bedingungen).schau(start).erfuellt) {
    // Mitten in einem Treffer: Er zählt als Ganzes, sonst hielte jeder seiner Ränder als eigener Treffer her.
    const t = await ganzerTreffer(eph, bedingungen, start, zeitraum, pause);
    if (!t || dahinter(t)) return t;
    start = richtung > 0 ? t.ende + KLEINST : t.anfang - KLEINST;
  }
  await finde(eph, bedingungen, start, richtung > 0 ? bis : von, {
    treffer: (t) => { if (dahinter(t)) gefunden = t; return !gefunden; }, pause,
  });
  return gefunden;
}

// Dauer in Worten; reicht der Treffer über den Zeitraum hinaus, ist sie nur eine Untergrenze.
export function dauertext({ anfang, ende, offen }) {
  const tage = ende - anfang;
  const [wert, einheit] = tage < 2 ? [Math.max(1, Math.round(tage * 24)), ["Stunde", "Stunden"]] : tage < 730 ? [Math.round(tage), ["Tag", "Tage"]] : [Math.round(tage / 365.25), ["Jahr", "Jahre"]];
  return `${offen ? "mindestens " : tage * 24 < 1 ? "unter " : ""}${wert} ${einheit[wert === 1 ? 0 : 1]}`;
}
