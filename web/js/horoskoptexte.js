// Deutungen, die niemand ernst nehmen soll. Reihenfolge der Zeichen: Widder bis Fische.
import { ELEMENTE, elementzahl, ZEICHEN, zeichenVon } from "./horoskop.js";

const SONNE = [
  "Fängt alles sofort an. Das Zuendebringen übernimmt, wer gerade danebensteht.",
  "Unerschütterlich, solange der Kühlschrank voll ist. Wer drängelt, lernt das Trägheitsgesetz von der praktischen Seite kennen.",
  "Zwei Meinungen zu jedem Thema, beide gleichzeitig vorgetragen. Die dritte kommt per Nachricht hinterher.",
  "Außen Panzer, innen Sofa. Bewahrt alles auf, auch das Kabel, von dem keiner mehr weiß, wozu es gehört.",
  "Betritt keinen Raum, sondern eröffnet ihn. Applaus gilt als Grundnahrungsmittel.",
  "Findet den Tippfehler in der Speisekarte, bevor der Hunger kommt. Die Liste der Listen ist alphabetisch sortiert.",
  "Wägt ab, ob Abwägen hier das Richtige ist. Das Ergebnis ist ausgewogen und kommt morgen.",
  "Weiß längst Bescheid und sagt nichts. Das ist beunruhigender als alles, was sich sagen ließe.",
  "Optimismus mit Rucksack. Der Plan besteht aus einer Himmelsrichtung, und die stimmt sogar meistens.",
  "Hat den Feierabend als Projekt angelegt, mit Meilensteinen. Lacht auch, aber erst nach der Abnahme.",
  "Der Zeit voraus und deshalb zu spät zum Essen. Regeln sind Vorschläge mit Fußnote.",
  "Ist geistig gerade woanders, dort aber sehr nett. Findet den Schlüssel, sobald niemand mehr sucht.",
];
const MOND = [
  "Gefühle kommen ohne Voranmeldung und mit Türenknallen. Nach fünf Minuten ist alles vergessen, nur die Tür nicht.",
  "Braucht zum Glück eine Decke, etwas Warmes und keine Planänderung.",
  "Erklärt Gefühle so gründlich, dass zum Fühlen kaum Zeit bleibt.",
  "Merkt sich, wer 1998 nicht zum Geburtstag gratuliert hat. Kocht trotzdem für alle.",
  "Leidet und liebt in Großaufnahme. Publikum ist willkommen, Zwischenrufe weniger.",
  "Zeigt Zuneigung, indem das Regal gerade gerückt wird. Wer das versteht, wird sehr geliebt.",
  "Kann erst einschlafen, wenn sich alle vertragen haben, auch die Leute im Film.",
  "Stille Wasser mit Tiefenkarte, die aber niemand zu sehen bekommt.",
  "Schlechte Laune hält genau bis zur nächsten Idee, also höchstens zwanzig Minuten.",
  "Hat Gefühle ordnungsgemäß erfasst und abgeheftet. Einsicht nach Terminvereinbarung.",
  "Liebt die Menschheit. Bei einzelnen Exemplaren läuft die Prüfung noch.",
  "Weint bei der Werbung und tröstet danach den Fernseher.",
];
const AC = [
  "Der erste Eindruck: schon da, schon fertig, schon wieder weg.",
  "Der erste Eindruck: gelassen, gut gepolstert und nicht zu verrücken.",
  "Der erste Eindruck: redet noch, während die Tür schon zu ist.",
  "Der erste Eindruck: freundlich, aber seitwärts.",
  "Der erste Eindruck: Auftritt von links, Licht an, Musik.",
  "Der erste Eindruck: höflich, gebügelt und mit Taschentuch für alle.",
  "Der erste Eindruck: so charmant, dass erst später auffällt, dass nichts entschieden wurde.",
  "Der erste Eindruck: ein Blick wie eine Sicherheitskontrolle.",
  "Der erste Eindruck: laut, herzlich und mit Reiseprospekt.",
  "Der erste Eindruck: wirkt mit sieben wie vierzig und mit siebzig wie fünfzig.",
  "Der erste Eindruck: interessante Socken.",
  "Der erste Eindruck: Moment, war da eben jemand?",
];
// Drei Arten je Zeichen, damit sich zwei Planeten im selben Zeichen nicht wiederholen
const ART = [
  ["mit Anlauf, Bremsweg unbekannt", "erst springen, dann nach Wasser sehen", "in Großbuchstaben"],
  ["langsam, dafür endgültig", "nur mit anständiger Verpflegung", "wie ein Ackergaul: Er zieht, aber er diskutiert nicht"],
  ["in mindestens zwei Fenstern gleichzeitig", "sprunghaft, mit Untertiteln", "neugierig bis zur Türklinke des Nachbarn"],
  ["aus dem Bauch und mit Nachschlag", "vorsichtig vor, dann zwei Schritte zur Seite", "am liebsten von zu Hause aus"],
  ["mit Scheinwerfer", "großzügig, sofern es jemand sieht", "nicht ohne Zugabe"],
  ["mit Prüfprotokoll", "gründlich, trocken und in Klarsichthülle", "erst putzen, dann denken"],
  ["ausgewogen bis zur Bewegungslosigkeit", "geschmackvoll, mit passender Serviette", "nach Rücksprache mit allen Beteiligten"],
  ["mit Röntgenblick", "ganz oder gar nicht, meistens ganz", "verschlüsselt, der Schlüssel liegt beim Absender"],
  ["im großen Bogen und mit Fernweh", "reichlich, Kleingedrucktes überblättert", "mit der Zuversicht eines Navis ohne Empfang"],
  ["nach Dienstvorschrift", "zäh, zuverlässig und bergauf", "mit Zeitplan und Reservezeitplan"],
  ["anders als erwartet, und das absichtlich", "wie ein Prototyp: genial, Schrauben übrig", "per Du mit der Zukunft"],
  ["nach Gefühl und mit offenem Fenster", "verträumt, Haltestelle verpasst", "hilfsbereit, auch wo niemand gefragt hat"],
];
const THEMA = { merkur: "Denken und Reden", venus: "Geschmack und Zuneigung", mars: "Antrieb und Ärger", jupiter: "Glück und Übertreibung", saturn: "Pflicht und Steuererklärung" };
const HAUS = ["das eigene Spiegelbild", "Geld und andere bewegliche Dinge", "Nachbarn, Geschwister und Kurznachrichten", "Zuhause und Herkunft", "Spiel, Spaß und Kinder jeden Alters", "Alltag und Aufräumen",
  "Partnerschaft und die Frage, wer den Müll rausbringt", "alles, worüber man beim Essen nicht spricht", "Fernreisen und Weltbilder", "Beruf und Türschild", "Freunde, Vereine und Vorstandswahlen", "Geheimes und Verlegtes"];
const ASPEKT = {
  konjunktion: "teilen sich ein Mikrofon", sextil: "helfen einander, wenn man sie nett fragt", quadrat: "streiten um die Fernbedienung", trigon: "verstehen sich ohne Worte und tun deshalb nichts",
  opposition: "sitzen sich gegenüber und warten, wer zuerst blinzelt",
};
const ELEMENTTEXT = ["Viel Feuer: Feuerlöscher griffbereit halten.", "Viel Erde: steht fest, auch im Weg.", "Viel Luft: Fenster zu, sonst zieht es.", "Viel Wasser: Taschentücher und Gummistiefel einpacken."];

// [{ titel, text, planet?, zeichen? }] in der Reihenfolge, in der sie auf der Seite stehen
export function deutung(h) {
  const [sonne, mond, ...rest] = h.planeten, liste = [];
  const benutzt = Array(12).fill(0), genannt = new Map();
  // Ein Haus wird nur beim ersten Mal erklärt.
  const hausText = (p) => {
    if (!p.haus) return "";
    const oft = (genannt.get(p.haus) ?? 0) + 1;
    genannt.set(p.haus, oft);
    if (oft > 1) return ` Auch im ${p.haus}. Haus${["", ", dort wird es langsam voll", ", bitte durchrücken"][Math.min(oft - 2, 2)]}.`;
    return ` Spielfeld ist das ${p.haus}. Haus: ${HAUS[p.haus - 1]}.`;
  };
  liste.push({ titel: `Sonne ${imZeichen(sonne.zeichen)}`, planet: "sonne", zeichen: sonne.zeichen, text: SONNE[sonne.zeichen] + hausText(sonne) });
  liste.push({ titel: `Mond ${imZeichen(mond.zeichen)}`, planet: "mond", zeichen: mond.zeichen, text: MOND[mond.zeichen] + hausText(mond) });
  if (h.ac !== null) { const z = zeichenVon(h.ac); liste.push({ titel: `Aszendent ${ZEICHEN[z]}`, zeichen: z, text: AC[z] }); }
  for (const p of rest) if (THEMA[p.id])
    liste.push({ titel: `${p.name} ${imZeichen(p.zeichen)}`, planet: p.id, zeichen: p.zeichen, text: `${THEMA[p.id]}: ${ART[p.zeichen][benutzt[p.zeichen]++ % 3]}.${p.rueck ? " Rückläufig, also bitte alles noch einmal." : ""}${hausText(p)}` });
  liste.push({ titel: "Uranus, Neptun und Pluto", planet: "uranus", text: "Ziehen so langsam, dass die ganze Schulklasse fast dieselben Stände hat. Wer trotzdem anders ist als die anderen, hat das ganz allein geschafft." });
  return liste;
}
export const imZeichen = (z) => (["in den Zwillingen", "in der Jungfrau", "in der Waage", "in den Fischen"][[2, 5, 6, 11].indexOf(z)] ?? `im ${["Widder", "Stier", "", "Krebs", "Löwen", "", "", "Skorpion", "Schützen", "Steinbock", "Wassermann"][z]}`);
export const aspekttext = ({ a, b, art }) => `${a.name} und ${b.name} ${ASPEKT[art.id]}.`;
export function elementtext(planeten) {
  const zahl = elementzahl(planeten), meist = Math.max(...zahl), fehlt = ELEMENTE.filter((_, i) => !zahl[i]);
  const spitze = zahl.filter((x) => x === meist).length === 1 ? ELEMENTTEXT[zahl.indexOf(meist)] : "Ausgeglichene Mischung, der Sicherungskasten bleibt ruhig.";
  return `${ELEMENTE.map((e, i) => `${e} ${zahl[i]}`).join(", ")}. ${spitze}${fehlt.length ? ` ${fehlt.join(" und ")} fehlt ganz, bitte beim nächsten Einkauf mitbringen.` : ""}`;
}
// Die Tierkreiszeichen zählen vom Frühlingspunkt und wandern deshalb gegen die Sternbilder, die ihnen den Namen gaben.
export function himmelstext({ planeten: [sonne] }) {
  if (sonne.sternbild === ZEICHEN[sonne.zeichen]) return `Am wirklichen Himmel stand die Sonne ebenfalls im Sternbild ${sonne.sternbild}. Das kommt vor, sollte aber niemanden beunruhigen.`;
  return `Am wirklichen Himmel stand die Sonne gar nicht im Sternbild ${ZEICHEN[sonne.zeichen]}, sondern im Sternbild ${sonne.sternbild}. Die Erdachse taumelt in rund 26.000 Jahren einmal herum, und mit ihr wandern die Tierkreiszeichen an den Sternen vorbei.${sonne.sternbild === "Schlangenträger" ? " Für den Schlangenträger gibt es nicht einmal ein Zeichen." : ""}`;
}
