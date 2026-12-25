import { schreibeAdresse } from "./adresse.js";
import { tagtext } from "./kalender.js";
import { filtere, gradtext, ladeListe, LISTEN, liesWahl, schreibeWahl, schwelle, SEITENLAENGE } from "./listen.js";
import { liesZeitraum, zeigeZeitraum } from "./zeitfelder.js";
import { VERSION } from "./version.js";

const $ = (id) => document.getElementById(id);
const geladen = new Map();
let wahl;

const wahlAusAdresse = () => liesWahl(location.hash) ?? liesWahl("#liste=jupiter-saturn");

function zeigeWahl() {
  const { titel, mass, schwellen, erklaerung } = LISTEN[wahl.liste];
  $("titel").textContent = titel;
  $("erklaerung").textContent = erklaerung;
  $("mass").textContent = $("spalte").textContent = mass;
  $("liste").value = wahl.liste;
  $("unter").replaceChildren(...schwellen.map((s) => new Option(`unter ${schwelle(s)}`, s)));
  $("unter").value = wahl.unter;
  zeigeZeitraum(wahl.von, wahl.bis);
  $("sort").value = wahl.sort;
}

async function zeige() {
  const meine = wahl;
  try {
    if (!geladen.has(meine.liste)) geladen.set(meine.liste, await ladeListe(meine.liste));
    if (meine !== wahl) return; // inzwischen wurde etwas anderes gewählt
    const treffer = filtere(geladen.get(meine.liste), meine);
    if (meine.sort === "enge") treffer.sort((a, b) => a[4] - b[4]);
    const teil = treffer.slice(0, meine.zeige);
    const zurKarte = "&" + schreibeWahl(meine);
    $("treffer").replaceChildren(...teil.map(([jahr, monat, tag, stunde, grad]) => {
      const zeile = document.createElement("tr"), kopf = document.createElement("th"), link = document.createElement("a");
      kopf.scope = "row";
      link.href = "./" + schreibeAdresse({ jahr, monat, tag }, LISTEN[meine.liste].ohne) + zurKarte;
      link.textContent = tagtext({ jahr, monat, tag });
      kopf.append(link);
      zeile.append(kopf);
      for (const text of [stunde, gradtext(grad)]) zeile.insertCell().textContent = text;
      return zeile;
    }));
    const gefunden = treffer.length === 1 ? "1 Treffer" : `${treffer.length} Treffer`;
    $("anzahl").textContent = !treffer.length ? "Keine Treffer. Mit einem größeren Wert oder Zeitraum kommen mehr."
      : gefunden + (teil.length < treffer.length ? `, ${teil.length} davon gezeigt` : "");
    $("mehr").hidden = teil.length === treffer.length;
    $("mehr").textContent = `${Math.min(SEITENLAENGE, treffer.length - teil.length)} weitere zeigen`;
  } catch (fehler) {
    if (meine === wahl) $("meldung").textContent = fehler.message;
  }
}

function setze(neu) {
  wahl = { ...wahl, ...neu };
  $("meldung").textContent = "";
  history.replaceState(null, "", "#" + schreibeWahl(wahl));
  zeige();
}

function ausFormular(e) {
  if (e.target.id === "liste") {
    wahl = { ...wahl, liste: $("liste").value, unter: LISTEN[$("liste").value].vorgabe, zeige: SEITENLAENGE };
    zeigeWahl();
  }
  try {
    const [von, bis] = liesZeitraum();
    setze({ unter: Number($("unter").value), von, bis, sort: $("sort").value, zeige: SEITENLAENGE });
  } catch (fehler) {
    $("meldung").textContent = fehler.message;
  }
}

function ausAdresse() {
  wahl = wahlAusAdresse();
  $("meldung").textContent = "";
  zeigeWahl();
  zeige();
}

$("version").textContent = VERSION;
$("liste").replaceChildren(...Object.entries(LISTEN).map(([id, l]) => new Option(l.titel, id)));
// "input" statt "change": Sonst baut sich die Liste erst beim Klick auf einen Treffer neu auf und verschluckt ihn.
$("wahl").addEventListener("input", ausFormular);
$("wahl").addEventListener("submit", (e) => e.preventDefault());
$("mehr").addEventListener("click", () => setze({ zeige: wahl.zeige + SEITENLAENGE }));
addEventListener("hashchange", ausAdresse);
ausAdresse();
