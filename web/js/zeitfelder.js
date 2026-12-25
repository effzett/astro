// Jahresfelder von/bis mit Zählung v. Chr./n. Chr., gemeinsam für Konstellationen und Datum finden
import { astronomischesJahr, historischesJahr } from "./kalender.js";

const $ = (id) => document.getElementById(id);

// Leere Felder ergeben null, außer sie sind Pflicht.
function jahrAus(ende) {
  const feld = $(ende), text = feld.value.trim();
  if (!text && !feld.validity.badInput && !feld.required) return null;
  const jahr = Number(text);
  if (!text || !Number.isInteger(jahr) || jahr < 1 || jahr > 17000)
    throw new RangeError("Als Jahr gilt eine ganze Zahl von 1 bis 17000." + (feld.required ? "" : " Ein leeres Feld lässt das Ende offen."));
  return astronomischesJahr(jahr, $(ende + "aera").value === "v");
}

export function liesZeitraum() {
  const von = jahrAus("von"), bis = jahrAus("bis");
  if (von !== null && bis !== null && von > bis) throw new RangeError("Der Zeitraum endet vor seinem Anfang.");
  return [von, bis];
}

export function zeigeZeitraum(von, bis) {
  for (const [ende, wert] of [["von", von], ["bis", bis]]) {
    if (wert === null) { $(ende).value = ""; continue; }
    const h = historischesJahr(wert);
    $(ende).value = h.jahr;
    $(ende + "aera").value = h.vChr ? "v" : "n";
  }
}
