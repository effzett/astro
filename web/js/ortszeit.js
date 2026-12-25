// Umrechnung zwischen Weltzeit und der Zeit an einem Ort. Alles in julianischen Tagen; "lokal" heißt: Tag und Uhrzeit,
// wie sie am Ort gelten, ebenfalls als julianischer Tag geschrieben.
// zone: "UT", "ort" (mittlere Ortszeit) oder ein Name wie "Europe/Berlin"
const formate = new Map();
function format(zone, art) {
  const schluessel = zone + art;
  if (!formate.has(schluessel)) formate.set(schluessel, new Intl.DateTimeFormat(art === "longOffset" ? "en" : "de-DE", { timeZone: zone, timeZoneName: art }));
  return formate.get(schluessel);
}
const datumAus = (jd) => new Date((jd - 2440587.5) * 864e5);
const zonenteil = (zone, art, jd) => format(zone, art).formatToParts(datumAus(jd)).find((t) => t.type === "timeZoneName").value;

// Abstand zur Weltzeit in Sekunden, wie ihn die Zeitzonendatenbank des Browsers kennt
function sekunden(zone, jd) {
  const m = /([+-])(\d+):?(\d+)?:?(\d+)?/.exec(zonenteil(zone, "longOffset", jd));
  return m ? (m[1] === "-" ? -1 : 1) * (m[2] * 3600 + (m[3] ?? 0) * 60 + Number(m[4] ?? 0)) : 0;
}

export const gueltigeZone = (zone) => {
  if (zone === "UT" || zone === "ort") return true;
  try { return !!zone && !!format(zone, "short"); } catch { return false; }
};

// { tage, name }: Abstand zur Weltzeit in Tagen und Name der Zeit
export function versatz(zone, jdUt, laenge) {
  const ortszeit = { tage: laenge / 360, name: "mittlere Ortszeit" };
  if (zone === "UT") return { tage: 0, name: "UT" };
  if (zone === "ort") return ortszeit;
  const s = sekunden(zone, jdUt);
  // Vor Einführung der Zonenzeit führt die Datenbank die Ortszeit der namensgebenden Stadt. Dann gilt hier die Zeit des Ortes selbst.
  if (jdUt < 2433282.5 && s % 900 !== 0 && s === sekunden(zone, 2341972.5)) return ortszeit;
  return { tage: s / 86400, name: zonenteil(zone, "short", jdUt) };
}

export const lokal = (zone, jdUt, laenge) => jdUt + versatz(zone, jdUt, laenge).tage;

// Weltzeit zu einer Zeit am Ort. Doppelte Stunden beim Ende der Sommerzeit: die erste gilt.
// Übersprungene beim Anfang: der Moment der Umstellung, also der Beginn der Zeit danach.
export function weltzeit(zone, jdLokal, laenge) {
  const davor = versatz(zone, jdLokal - 1.5, laenge).tage, danach = versatz(zone, jdLokal + 1.5, laenge).tage;
  const passt = [davor, danach].map((t) => jdLokal - t).filter((jd) => Math.abs(lokal(zone, jd + 1e-6, laenge) - 1e-6 - jdLokal) < 1e-5);
  return passt.length ? Math.min(...passt) : jdLokal - davor;
}

// Anfang und Ende des Kalendertags am Ort, in Weltzeit. Bei Zeitumstellung ist er 23 oder 25 Stunden lang.
export const tagesgrenzen = (zone, jdTag, laenge) => [weltzeit(zone, jdTag, laenge), weltzeit(zone, jdTag + 1, laenge)];

// Uhrzeit auf Minuten gerundet, bezogen auf den Tag jdTag: 23.59.40 wird 24:00 und nicht 00:00.
export function uhrzeit(zone, jdUt, laenge, jdTag) {
  const minuten = Math.round((lokal(zone, jdUt, laenge) - jdTag) * 1440);
  return `${String(Math.floor(minuten / 60)).padStart(2, "0")}:${String(((minuten % 60) + 60) % 60).padStart(2, "0")}`;
}

export function dauer(tage) {
  const minuten = Math.round(tage * 1440);
  return minuten < 60 ? `${minuten} min` : `${Math.floor(minuten / 60)} h ${String(minuten % 60).padStart(2, "0")} min`;
}
