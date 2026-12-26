// Ort, Uhrzeit und Luft: Eingabefelder, Adresse und Beschriftung, gemeinsam für „Himmel am Ort“ und „Finsternisse“.
// Der Stand ist { ort: { breite, laenge }, zeit: null | Zone, hoehe, druck, temp }.
import { koordinaten, ladeOrte, liesOrt, schreibeOrt, VORGABE } from "./orte.js";
import { erstelleVerzeichnis } from "./ortsverzeichnis.js";
import { gueltigeZone, versatz } from "./ortszeit.js";
import { erstelleZoomkarte } from "./zoomkarte.js";

const $ = (id) => document.getElementById(id);
const LUFT = { hoehe: 0, druck: 1013.25, temp: 10 };
const GRENZEN = { hoehe: [-430, 9000, "Höhe"], druck: [300, 1100, "Luftdruck"], temp: [-90, 60, "Temperatur"] };
const FELDER = `
  <form id="ortswahl">
    <div class="ortsfeld">
      <label class="breit">Ort <input id="ort" type="text" role="combobox" aria-expanded="false" aria-controls="orte" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="Stadt oder Dorf eingeben"></label>
      <ul id="orte" role="listbox" aria-label="Vorschläge" hidden></ul>
    </div>
    <label>Breite (Nord +) <input id="breite" type="number" min="-90" max="90" step="any" required></label>
    <label>Länge (Ost +) <input id="laenge" type="number" min="-180" max="180" step="any" required></label>
    <button type="submit">Übernehmen</button>
  </form>
  <details id="kartenwahl">
    <summary>Auf der Karte wählen</summary>
    <div class="zoomkarte">
      <canvas id="karte" tabindex="0" role="img" aria-label="Karte; ein Klick wählt den Ort. Pfeiltasten verschieben, Plus und Minus ändern den Maßstab. Ohne Karte geht es über die Suche."></canvas>
      <div class="kartenknoepfe"><button type="button" id="naeher" aria-label="Vergrößern">+</button><button type="button" id="weiter" aria-label="Verkleinern">−</button></div>
    </div>
    <p class="kartenfuss"><button type="button" id="zumort">Zum gewählten Ort</button> <button type="button" id="zurwelt">Ganze Welt</button> <span id="kartenstand" role="status"></span></p>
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
  const verzeichnis = erstelleVerzeichnis(await ladeOrte());
  behaelter.innerHTML = FELDER;
  if (!luft) {
    for (const n of Object.keys(LUFT)) $(n).closest("label").hidden = true;
    $("umgebung").previousElementSibling.textContent = "Zeitzone";
  }
  const zonen = Intl.supportedValuesOf?.("timeZone") ?? [];
  $("zeit").replaceChildren(new Option("", ""), new Option("Mittlere Ortszeit", "ort"), new Option("Weltzeit (UT)", "UT"), ...zonen.map((z) => new Option(z, z)));

  // Was sich aus dem Ort ergibt: Name, nächste Stadt, Zeitzone
  function angaben({ ort, zeit }) {
    const { stadt, km } = verzeichnis.naechste(ort), inDerStadt = km < 3;
    const ortszone = inDerStadt ? stadt.zone : verzeichnis.zoneBei(ort);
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
    (async () => tun())().catch((fehler) => melde(fehler.message));
  });
  let karte;
  async function zeigeKarte() {
    try {
      const land = await ladeLand();
      karte ??= erstelleZoomkarte($("karte"), { land, verzeichnis, hole: () => hole().ort, waehle: (ort) => aendere({ ort }), melde: (text) => { $("kartenstand").textContent = text; } });
      karte.zeichne();
    } catch {
      melde("Die Karte ließ sich nicht laden. Die Suche sowie Breite und Länge gehen weiterhin.");
    }
  }

  // Vorschläge: erst aus der Auswahl, nach dem Laden aus der ganzen Liste. Ein Klick oder die Eingabetaste gilt sofort.
  let vorschlaege = [], markiert = -1;
  const nimm = (o) => { zeigeVorschlaege([]); aendere({ ort: { breite: o.breite, laenge: o.laenge } }); };
  function zeigeVorschlaege(liste, zeile = -1) {
    [vorschlaege, markiert] = [liste, zeile];
    $("orte").replaceChildren(...liste.map((o, i) => {
      const li = document.createElement("li");
      li.id = `vorschlag${i}`;
      li.role = "option";
      li.ariaSelected = String(i === zeile);
      li.textContent = o.titel;
      li.addEventListener("pointerdown", (e) => e.preventDefault()); // sonst schließt das Feld die Liste vor dem Klick
      li.addEventListener("click", () => nimm(o));
      return li;
    }));
    $("orte").hidden = !liste.length;
    $("ort").setAttribute("aria-expanded", String(liste.length > 0));
    if (zeile >= 0) { $("ort").setAttribute("aria-activedescendant", `vorschlag${zeile}`); $("orte").children[zeile].scrollIntoView({ block: "nearest" }); } else $("ort").removeAttribute("aria-activedescendant");
  }
  const schlageVor = () => zeigeVorschlaege(document.activeElement === $("ort") && $("ort").value.trim().length > 1 ? verzeichnis.suche($("ort").value) : []);
  $("ort").addEventListener("input", () => {
    schlageVor();
    if (!verzeichnis.vollstaendig && $("ort").value.trim().length > 1) verzeichnis.laden().then(schlageVor, () => {});
  });
  // Steht noch der gewählte Ort im Feld, soll das Tippen ihn ersetzen.
  const waehleText = () => { if ($("ort").value && $("ort").value === angaben(hole()).titel) $("ort").select(); };
  for (const e of ["focus", "click"]) $("ort").addEventListener(e, () => setTimeout(waehleText)); // erst nachdem der Browser den Cursor gesetzt hat
  $("ort").addEventListener("blur", () => zeigeVorschlaege([]));
  $("ort").addEventListener("keydown", (e) => {
    if (!vorschlaege.length) return;
    const n = vorschlaege.length;
    if (e.key === "ArrowDown") zeigeVorschlaege(vorschlaege, (markiert + 1) % n);
    else if (e.key === "ArrowUp") zeigeVorschlaege(vorschlaege, (Math.max(markiert, 0) - 1 + n) % n);
    else if (e.key === "Escape") zeigeVorschlaege([]);
    else if (e.key === "Enter" && markiert >= 0) nimm(vorschlaege[markiert]);
    else return;
    e.preventDefault();
  });
  // Wer Koordinaten ändert, meint nicht mehr die Stadt im Feld darüber.
  for (const id of ["breite", "laenge"]) $(id).addEventListener("input", () => { $("ort").value = ""; });
  bei("ortswahl", async () => {
    const text = $("ort").value.trim();
    if (!text) return aendere({ ort: { breite: zahl("breite"), laenge: zahl("laenge") } });
    await verzeichnis.laden().catch(() => {});
    const [o] = verzeichnis.suche(text, 1);
    if (!o) {
      $("ort").select();
      throw new RangeError(`„${text}“ steht nicht in der Liste. Bitte Breite und Länge eingeben oder die Karte benutzen.`);
    }
    nimm(o);
  });
  bei("umgebung", () => aendere({ zeit: $("zeit").value || null, hoehe: zahl("hoehe"), druck: zahl("druck"), temp: zahl("temp") }));
  $("kartenwahl").addEventListener("toggle", () => { if ($("kartenwahl").open) zeigeKarte(); });
  for (const [id, tun] of [["naeher", () => karte?.stufe(2)], ["weiter", () => karte?.stufe(0.5)], ["zumort", () => karte?.zeigeOrt()], ["zurwelt", () => karte?.zeigeWelt()]]) $(id).addEventListener("click", tun);

  return {
    angaben,
    // Vor dem Rechnen aufrufen: Steht der Ort nicht in der kleinen Auswahl, kommen Name und Zeitzone aus der großen Liste.
    // Lässt die sich nicht laden, geht es mit der kleinen weiter.
    bereit: async ({ ort }) => { if (!verzeichnis.genuegt(ort)) await verzeichnis.laden().catch(() => {}); },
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
      if (document.activeElement === $("ort")) $("ort").select();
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
