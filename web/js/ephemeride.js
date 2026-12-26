// Zugang zum Rechenkern: Planetendateien laden, Stände rechnen, Fehler melden.
export const KOERPER = [
  { id: "sonne", name: "Sonne", nr: 0 },
  { id: "mond", name: "Mond", nr: 1 },
  { id: "merkur", name: "Merkur", nr: 2, bahn: true },
  { id: "venus", name: "Venus", nr: 3, bahn: true },
  { id: "erde", name: "Erde", nr: 14, bahn: true },
  { id: "mars", name: "Mars", nr: 4, bahn: true },
  { id: "jupiter", name: "Jupiter", nr: 5, bahn: true },
  { id: "saturn", name: "Saturn", nr: 6, bahn: true, schwerpunkt: true },
  { id: "uranus", name: "Uranus", nr: 7, bahn: true, schwerpunkt: true },
  { id: "neptun", name: "Neptun", nr: 8, bahn: true, schwerpunkt: true },
];

// Grenzen der Planetendateien, abgelesen aus den Fehlermeldungen des Rechenkerns:
// 10.8.13000 v. Chr. (julianisch) bis 16.2.16997, je mit etwas Abstand
export const JD_MIN = -3026603.5;
export const JD_MAX = 7929131.5;

export async function erstelleEphemeride(initSwe3, quelle) {
  if (typeof WebAssembly === "undefined")
    throw new Error("Dieser Browser hat WebAssembly abgeschaltet, damit rechnet die Seite. Auf dem iPhone kann der Blockierungsmodus der Grund sein; für einzelne Websites lässt er sich ausschalten.");
  const swe = await initSwe3();
  const geladen = new Set();

  // Am Rand eines 600-Jahre-Blocks braucht der Kern auch die Nachbardatei, daher ein Tag Vorlauf.
  async function bereitstellen(jd, bis = jd) {
    if (!(jd >= JD_MIN && bis <= JD_MAX && jd <= bis))
      throw new RangeError("Die Daten reichen vom 12. August 13000 v. Chr. bis zum 14. Februar 16997.");
    const namen = swe.ephe_file_names(jd - 1, bis + 1).filter((n) => !geladen.has(n));
    if (!namen.length) return;
    const { failed } = await swe.load_ephe_files(namen, quelle);
    if (failed.length)
      throw new Error(`Für dieses Datum fehlt die Planetendatei ${failed.map((f) => f.name).join(", ")}. ` +
        "Ohne solche Dateien reicht die Rechnung von 1200 bis 2400.");
    namen.forEach((n) => geladen.add(n));
  }

  function kern(jd, nr, flags) {
    const { retflag, xx, serr } = swe.calc(jd, nr, swe.SEFLG_SWIEPH | flags);
    if (retflag < 0) throw new Error(serr);
    return xx;
  }
  function rechne(jd, nr, flags) {
    const xx = kern(jd, nr, swe.SEFLG_SPEED | flags);
    return { laenge: xx[0], breite: xx[1], abstand: xx[2], vLaenge: xx[3], vBreite: xx[4], vAbstand: xx[5] };
  }

  // Orte ohne Geschwindigkeit, für die Suche: doppelt so schnell
  const nurOrt = (flags) => (jd, nr) => {
    const [laenge, breite, abstand] = kern(jd, nr, flags);
    return { laenge, breite, abstand };
  };

  return {
    swe,
    bereitstellen,
    // Zahl der Planetendateien, die für einen Zeitraum noch zu laden sind
    fehlend: (jd, bis) => swe.ephe_file_names(jd - 1, bis + 1).filter((n) => !geladen.has(n)).length,
    ort: {
      himmel: nurOrt(0), // scheinbar, von der Erde aus
      raum: nurOrt(swe.SEFLG_TRUEPOS), // geometrisch, von der Erde aus
      sonne: nurOrt(swe.SEFLG_HELCTR | swe.SEFLG_TRUEPOS), // geometrisch, von der Sonne aus
    },
    // scheinbarer Ort von der Erde aus, Ekliptik und Äquinoktium des Datums
    geozentrisch: (jd, nr) => rechne(jd, nr, 0),
    // Ort und Geschwindigkeit für die Bahnlinien, ohne Nutation, die sonst die Geschwindigkeit stört;
    // bei den fernen Planeten um den Schwerpunkt des Sonnensystems
    bahnstand: (jd, k) => rechne(jd, k.nr, swe.SEFLG_TRUEPOS | swe.SEFLG_NONUT | (k.schwerpunkt ? swe.SEFLG_BARYCTR : swe.SEFLG_HELCTR)),
    // Ort und Geschwindigkeit um die Sonne gegen den festen Sternenhimmel, ohne die Wanderung des Frühlingspunkts
    umDieSonne2000: (jd, nr) => rechne(jd, nr, swe.SEFLG_HELCTR | swe.SEFLG_TRUEPOS | swe.SEFLG_J2000 | swe.SEFLG_NONUT),
    // Rektaszension und Deklination für J2000 in Grad, zum Nachschlagen des Sternbilds
    aequatorial2000: (jd, nr) => [...kern(jd, nr, swe.SEFLG_EQUATORIAL | swe.SEFLG_J2000 | swe.SEFLG_NONUT)].slice(0, 2),
    // Anblick von der Erde aus: beleuchteter Anteil, Winkel zur Sonne und scheinbare Größe in Grad, Helligkeit in mag
    erscheinung(jd, nr) {
      const { retflag, attr, serr } = swe.pheno(jd, nr, swe.SEFLG_SWIEPH);
      if (retflag < 0) throw new Error(serr);
      return { beleuchtet: attr[1], winkel: attr[2], groesse: attr[3], helligkeit: attr[4] };
    },
    // geometrischer Ort von der Sonne aus, gleiches Bezugssystem
    heliozentrisch: (jd, nr) => rechne(jd, nr, swe.SEFLG_HELCTR | swe.SEFLG_TRUEPOS),
  };
}
