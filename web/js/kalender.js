// Kalenderrechnung. Intern zählt alles astronomisch: Jahr 0 ist 1 v. Chr.
// Bis 4.10.1582 gilt der julianische, ab 15.10.1582 der gregorianische Kalender.
export const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August",
  "September", "Oktober", "November", "Dezember"];
const JD_GREGORIANISCH = 2299160.5; // 15.10.1582, 0 h

// jahr zählt ab 1, so wie man es schreibt; vChr wählt die Ära
export const astronomischesJahr = (jahr, vChr) => (vChr ? 1 - jahr : jahr);
export const historischesJahr = (jahr) => (jahr > 0 ? { jahr, vChr: false } : { jahr: 1 - jahr, vChr: true });

export function jdAusDatum(swe, jahr, monat, tag) {
  if (![jahr, monat, tag].every(Number.isInteger)) throw new RangeError("Tag, Monat und Jahr müssen ganze Zahlen sein.");
  const gregorianisch = jahr * 10000 + monat * 100 + tag >= 15821015;
  const jd = swe.julday(jahr, monat, tag, 0, gregorianisch ? swe.SE_GREG_CAL : swe.SE_JUL_CAL);
  const zurueck = datumAusJd(swe, jd);
  if (zurueck.jahr !== jahr || zurueck.monat !== monat || zurueck.tag !== tag) {
    if (jahr === 1582 && monat === 10 && tag > 4 && tag < 15)
      throw new RangeError("Der 5. bis 14. Oktober 1582 fiel bei der Kalenderreform aus.");
    throw new RangeError("Diesen Tag gibt es im Kalender nicht.");
  }
  return jd;
}

export function datumAusJd(swe, jd) {
  const gregorianisch = jd >= JD_GREGORIANISCH;
  const { jyear, jmon, jday } = swe.revjul(jd, gregorianisch ? swe.SE_GREG_CAL : swe.SE_JUL_CAL);
  return { jahr: jyear, monat: jmon, tag: jday, gregorianisch };
}

export const tagesbeginn = (jd) => Math.floor(jd - 0.5) + 0.5;

// Gleicher Kalendertag n Jahre später; gibt es ihn nicht (29. Februar), der Tag davor
export function plusJahre(swe, jd, n) {
  const { jahr, monat, tag } = datumAusJd(swe, jd);
  try {
    return jdAusDatum(swe, jahr + n, monat, tag);
  } catch {
    return jdAusDatum(swe, jahr + n, monat, monat === 2 ? 28 : 4);
  }
}

export const datumstext = (swe, jd) => tagtext(datumAusJd(swe, jd));
export function tagtext({ jahr, monat, tag }) {
  const h = historischesJahr(jahr);
  return `${tag}. ${MONATE[monat - 1]} ${h.jahr}${h.vChr ? " v. Chr." : ""}`;
}
