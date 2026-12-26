// Ortsverzeichnis: kennt sofort die Auswahl aus orte.json (1614 Städte) und holt bei Bedarf alle-orte.bin
// mit rund 174.000 Orten von GeoNames (1,5 MB) nach.
import { kilometer, landname } from "./orte.js";

// Gepacktes JSON; hat der Webserver oder Browser es schon ausgepackt, geht es ohne Entpacken weiter.
export async function entpacke(daten) {
  const [a, b] = new Uint8Array(daten, 0, 2), strom = new Blob([daten]).stream();
  return new Response(a === 0x1f && b === 0x8b ? strom.pipeThrough(new DecompressionStream("gzip")) : strom).json();
}
export async function ladeGepackt(name) {
  const antwort = await fetch(new URL(`../karte/${name}.bin`, import.meta.url));
  if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
  return entpacke(await antwort.arrayBuffer());
}

// Für den Vergleich: klein, ohne Akzente, ohne Satzzeichen
export const falte = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’ʼ‘]/g, "").replaceAll("ß", "ss").replaceAll("ø", "o").replaceAll("ł", "l").replaceAll("ı", "i").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const ohneUmschrift = (t) => t.replace(/([aou])e/g, "$1"); // Muenchen wie München
const GRAD = Math.PI / 180;

export function erstelleVerzeichnis({ orte, zoneBei }, hole = () => ladeGepackt("alle-orte")) {
  const auswahl = orte.map((o) => ({ ...o, gefaltet: falte(o.name), umfeld: falte(o.titel) }));
  let alle = null, versuch = null, zuletzt = null;

  function deute(roh) {
    const n = roh.breite.length, breite = new Float64Array(n), laenge = new Float64Array(n), region = new Uint16Array(n);
    let i = 0;
    roh.regionen.forEach(([, , anzahl], r) => {
      for (let k = 0, b = 0, l = 0; k < anzahl; k++, i++) {
        breite[i] = (b += roh.breite[i]) / 1000;
        laenge[i] = (l += roh.laenge[i]) / 1000;
        region[i] = r;
      }
    });
    const namen = roh.namen.split("\n"), nachGroesse = Uint32Array.from({ length: n }, (_, k) => k).sort((x, y) => roh.groesse[y] - roh.groesse[x]);
    return { ...roh, n, breite, laenge, region, namen, nachGroesse, gefaltet: null, umfeld: roh.regionen.map(([land, name]) => falte(`${name} ${landname(land)}`)) };
  }
  function ort(i) {
    const [land, region] = alle.regionen[alle.region[i]];
    return { name: alle.namen[i], breite: alle.breite[i], laenge: alle.laenge[i], zone: alle.zonen[alle.zone[i]], titel: [alle.namen[i], region === alle.namen[i] ? "" : region, landname(land)].filter(Boolean).join(", ") };
  }

  // Der ganze Name zählt vor dem Anfang des Namens, der vor Wörtern irgendwo im Titel („Neustadt Rüb“, „Lehrte Nieders“).
  function suche(text, hoechstens = 12) {
    const t = falte(text), worte = t.split(" "), wert = (name, umfeld) => {
      if (name === t) return 0;
      if (name.startsWith(t)) return 1;
      if (worte.length < 2 || !name.startsWith(worte[0])) return 3;
      const teile = `${name} ${umfeld}`.split(" ");
      return worte.every((w) => teile.some((x) => x.startsWith(w))) ? 2 : 3;
    };
    if (!t) return [];
    const faecher = [[], [], []];
    auswahl.forEach((o) => { const w = Math.min(wert(o.gefaltet, o.umfeld), falte(o.titel) === t ? 0 : 3); if (w < 3) faecher[w].push([o.groesse, o]); });
    if (alle) {
      alle.gefaltet ??= alle.namen.map(falte);
      for (const i of alle.nachGroesse) {
        const umfeld = alle.umfeld[alle.region[i]], auch = alle.auch[i];
        let w = wert(alle.gefaltet[i], umfeld);
        if (w === 3 && auch) w = wert(falte(auch), umfeld);
        if (w === 2 && `${alle.gefaltet[i]} ${umfeld}` === t) w = 0;
        if (w < 3 && faecher[w].length < hoechstens + auswahl.length) faecher[w].push([alle.groesse[i], i]);
      }
    }
    const treffer = faecher.flatMap((f) => f.sort((a, b) => b[0] - a[0])).slice(0, hoechstens).map(([, o]) => (typeof o === "number" ? ort(o) : o));
    return treffer.length || ohneUmschrift(t) === t ? treffer : suche(ohneUmschrift(t), hoechstens);
  }

  // { stadt, km }: nächster bekannter Ort. Wer nicht genau einen Ort trifft, aber keine 3 km neben einer Stadt der Auswahl liegt,
  // ist in dieser Stadt und nicht in einem ihrer Stadtteile. In einer anderen Zeitzone gilt das nicht (Grenzstädte).
  function naechste({ breite, laenge }) {
    if (zuletzt && zuletzt.breite === breite && zuletzt.laenge === laenge && zuletzt.alle === alle) return zuletzt.ergebnis;
    let stadt = auswahl[0], km = Infinity;
    for (const o of auswahl) { const d = kilometer(o, { breite, laenge }); if (d < km) { km = d; stadt = o; } }
    const grosse = { stadt, km };
    if (alle) {
      // Sehne statt Bogen genügt zum Vergleichen.
      const c = Math.cos(breite * GRAD);
      let bester = -1, s = Math.sin(km / 12742) ** 2;
      for (let i = 0; i < alle.n; i++) {
        const db = Math.sin((alle.breite[i] - breite) * GRAD / 2) ** 2;
        if (db >= s) continue;
        const d = db + c * Math.cos(alle.breite[i] * GRAD) * Math.sin((alle.laenge[i] - laenge) * GRAD / 2) ** 2;
        if (d < s) { s = d; bester = i; }
      }
      if (bester >= 0) { stadt = ort(bester); km = 12742 * Math.asin(Math.sqrt(s)); }
    }
    if (km >= 0.2 && grosse.km < 3 && grosse.stadt.zone === stadt.zone) ({ stadt, km } = grosse);
    zuletzt = { breite, laenge, alle, ergebnis: { stadt, km } };
    return zuletzt.ergebnis;
  }

  return {
    suche, naechste,
    zoneBei: (o) => (alle ? naechste(o).stadt.zone : zoneBei(o)),
    // Kennt schon die Auswahl den Ort genau, braucht es die große Liste nicht.
    genuegt: (o) => alle !== null || naechste(o).km < 0.2,
    get vollstaendig() { return alle !== null; },
    laden: () => (versuch ??= hole().then((roh) => { alle = deute(roh); }, (fehler) => { versuch = null; throw fehler; })),
    // Orte in einem Ausschnitt für die Karte, die größten zuerst: [name, breite, laenge, groesse, titel()]
    imAusschnitt(b0, b1, l0, l1, hoechstens) {
      const aus = [], drin = (b, l) => b >= b0 && b <= b1 && ((l >= l0 && l <= l1) || (l + 360 >= l0 && l + 360 <= l1) || (l - 360 >= l0 && l - 360 <= l1));
      for (const o of auswahl) { if (aus.length >= hoechstens) break; if (drin(o.breite, o.laenge)) aus.push(o); }
      if (alle) {
        const kleine = [];
        for (const i of alle.nachGroesse) { if (kleine.length >= hoechstens) break; if (drin(alle.breite[i], alle.laenge[i])) kleine.push({ name: alle.namen[i], breite: alle.breite[i], laenge: alle.laenge[i], groesse: alle.groesse[i] }); }
        aus.push(...kleine);
      }
      return aus.sort((a, b) => b.groesse - a.groesse).slice(0, hoechstens);
    },
  };
}
