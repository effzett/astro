// Ort, Uhrzeit und Luft: Eingabefelder, Adresse und Beschriftung, gemeinsam für „Himmel am Ort“ und „Finsternisse“.
// Der Stand ist { ort: { breite, laenge }, zeit: null | Zone, hoehe, druck, temp }.
import { zeichneKarte } from "./himmelsbilder.js";
import { koordinaten, ladeOrte, liesOrt, naechsteStadt, schreibeOrt, sucheOrt, VORGABE } from "./orte.js";
import { gueltigeZone, versatz } from "./ortszeit.js";

const $ = (id) => document.getElementById(id);
const LUFT = { hoehe: 0, druck: 1013.25, temp: 10 };
const GRENZEN = { hoehe: [-430, 9000, "Höhe"], druck: [300, 1100, "Luftdruck"], temp: [-90, 60, "Temperatur"] };
const FELDER = `
  <form id="ortswahl">
    <label class="breit">Ort <input id="ort" type="text" list="orte" autocomplete="off" spellcheck="false" placeholder="Stadt eingeben"></label>
    <label>Breite (Nord +) <input id="breite" type="number" min="-90" max="90" step="any" required></label>
    <label>Länge (Ost +) <input id="laenge" type="number" min="-180" max="180" step="any" required></label>
    <button type="submit">Übernehmen</button>
  </form>
  <datalist id="orte"></datalist>
  <details id="kartenwahl">
    <summary>Auf der Weltkarte wählen</summary>
    <svg id="karte" class="weltkarte" role="img" aria-label="Weltkarte; ein Klick wählt den Ort. Ohne Karte geht es über Breite und Länge."></svg>
  </details>
  <details>
    <summary>Uhrzeit, Luft und Höhe</summary>
    <form id="umgebung">
      <label class="breit">Zeitangaben in <select id="zeit"></select></label>
      <label>Höhe (m) <input id="hoehe" type="number" min="-430" max="9000" step="any"></label>
      <label>Luftdruck (hPa) <input id="druck" type="number" min="300" max="1100" step="any"></label>
      <label>Temperatur (°C) <input id="temp" type="number" min="-90" max="60" step="any"></label>
      <button type="submit">Übernehmen</button>
    </form>
  </details>`;

let land;
export const ladeLand = async () => (land ??= await (await fetch(new URL("../karte/land.json", import.meta.url))).json());

// Klick auf eine Weltkarte in Plattkartenprojektion, auf Zehntelgrad
export function ortAusKlick(svg, e) {
  const r = svg.getBoundingClientRect(), rund = (x, grenze) => Math.max(-grenze, Math.min(grenze, Math.round(x * 10) / 10));
  return { laenge: rund(((e.clientX - r.left) / r.width) * 360 - 180, 180), breite: rund(90 - ((e.clientY - r.top) / r.height) * 180, 90) };
}

// aendere(teil) bekommt die geänderten Angaben, melde(text) Fehlermeldungen. hole() liefert den aktuellen Stand.
// luft: false blendet Höhe, Luftdruck und Temperatur aus.
export async function erstelleOrtswahl(behaelter, { hole, aendere, melde, luft = true }) {
  const { orte, zoneBei } = await ladeOrte();
  behaelter.innerHTML = FELDER;
  if (!luft) {
    for (const n of Object.keys(LUFT)) $(n).closest("label").hidden = true;
    $("umgebung").previousElementSibling.textContent = "Zeitzone";
  }
  $("orte").replaceChildren(...orte.map((o) => new Option(o.titel, o.titel)));
  const zonen = Intl.supportedValuesOf?.("timeZone") ?? [];
  $("zeit").replaceChildren(new Option("", ""), new Option("Mittlere Ortszeit", "ort"), new Option("Weltzeit (UT)", "UT"), ...zonen.map((z) => new Option(z, z)));

  // Was sich aus dem Ort ergibt: Name, nächste Stadt, Zeitzone
  function angaben({ ort, zeit }) {
    const { stadt, km } = naechsteStadt(orte, ort), inDerStadt = km < 3;
    const ortszone = inDerStadt ? stadt.zone : zoneBei(ort);
    return { titel: inDerStadt ? stadt.titel : koordinaten(ort), kurz: inDerStadt ? stadt.name : koordinaten(ort), inDerStadt, ortszone, zone: zeit ?? ortszone };
  }
  const zahl = (id) => {
    const [von, bis, name] = GRENZEN[id] ?? (id === "breite" ? [-90, 90, "Breite"] : [-180, 180, "Länge"]);
    const text = $(id).value, x = Number(text);
    if (text === "" || !(x >= von && x <= bis)) throw new RangeError(`${name}: Bitte eine Zahl von ${von} bis ${bis} eingeben.`);
    return x;
  };
  const bei = (id, tun) => $(id).addEventListener("submit", (e) => {
    e.preventDefault();
    try { tun(); } catch (fehler) { melde(fehler.message); }
  });
  async function zeigeKarte() {
    try {
      zeichneKarte($("karte"), await ladeLand(), hole().ort);
    } catch {
      melde("Die Weltkarte ließ sich nicht laden. Breite und Länge gehen weiterhin.");
    }
  }

  // Eine Auswahl aus der Liste gilt sofort. Wer Koordinaten ändert, meint nicht mehr die Stadt im Feld darüber.
  $("ort").addEventListener("input", () => {
    const o = orte.find((x) => x.titel === $("ort").value);
    if (o) aendere({ ort: { breite: o.breite, laenge: o.laenge } });
  });
  for (const id of ["breite", "laenge"]) $(id).addEventListener("input", () => { $("ort").value = ""; });
  bei("ortswahl", () => {
    const text = $("ort").value.trim();
    if (!text) return aendere({ ort: { breite: zahl("breite"), laenge: zahl("laenge") } });
    const o = sucheOrt(orte, text);
    if (!o) throw new RangeError(`„${text}“ steht nicht in der Liste. Bitte Breite und Länge eingeben oder die Karte benutzen.`);
    aendere({ ort: { breite: o.breite, laenge: o.laenge } });
  });
  bei("umgebung", () => aendere({ zeit: $("zeit").value || null, hoehe: zahl("hoehe"), druck: zahl("druck"), temp: zahl("temp") }));
  $("kartenwahl").addEventListener("toggle", () => { if ($("kartenwahl").open) zeigeKarte(); });
  $("karte").addEventListener("click", (e) => aendere({ ort: ortAusKlick($("karte"), e) }));

  return {
    angaben,
    // Satz über Ort und Uhrzeit; jds: Zeitpunkte, an denen die Zeit verschieden heißen kann
    beschreibung(stand, jds) {
      const a = angaben(stand), namen = [...new Set(jds.map((jd) => versatz(a.zone, jd, stand.ort.laenge).name))];
      return `${a.titel}. Zeiten in ${namen.join(" und ").replace("mittlere Ortszeit", "mittlerer Ortszeit")}` +
        (a.zone.includes("/") && namen[0] !== "mittlere Ortszeit" ? ` (${a.zone}${stand.zeit || a.inDerStadt ? "" : ", nach dem nächsten bekannten Ort"})` : "") + ".";
    },
    lies(hash) {
      const teile = new URLSearchParams(hash.replace(/^#/, ""));
      const wert = (n) => { const x = teile.get(n), [von, bis] = GRENZEN[n]; return x !== null && x !== "" && Number(x) >= von && Number(x) <= bis ? Number(x) : LUFT[n]; };
      return { ort: liesOrt(teile.get("ort")) ?? VORGABE, zeit: gueltigeZone(teile.get("zeit")) ? teile.get("zeit") : null, hoehe: wert("hoehe"), druck: wert("druck"), temp: wert("temp") };
    },
    schreibe: (stand) => `&ort=${schreibeOrt(stand.ort)}` + (stand.zeit ? `&zeit=${stand.zeit.replaceAll("+", "%2B")}` : "") +
      Object.entries(LUFT).filter(([n, vorgabe]) => stand[n] !== vorgabe).map(([n]) => `&${n}=${stand[n]}`).join(""),
    // Angaben für erstelleHimmel und erstelleOertlich
    beobachter: ({ ort, hoehe, druck, temp }) => ({ ...ort, hoehe, druck, temperatur: temp }),
    zeige(stand) {
      const { titel, inDerStadt, ortszone } = angaben(stand), gewaehlt = stand.zeit ?? "";
      $("ort").value = inDerStadt ? titel : "";
      $("breite").value = stand.ort.breite;
      $("laenge").value = stand.ort.laenge;
      for (const n of Object.keys(LUFT)) $(n).value = stand[n];
      $("zeit").options[0].text = `Zeitzone des Ortes (${ortszone})`;
      if (![...$("zeit").options].some((o) => o.value === gewaehlt)) $("zeit").add(new Option(gewaehlt, gewaehlt));
      $("zeit").value = gewaehlt;
      if ($("kartenwahl").open) zeigeKarte();
    },
  };
}
