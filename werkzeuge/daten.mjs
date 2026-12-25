// Holt die Planetendateien und prüft sie gegen daten/ephe.sha256.
// Vorhandene Dateien mit richtiger Prüfsumme werden nicht noch einmal geladen.
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";

const COMMIT = "ee7102acb163dde158dbeac7f12ad1db24400b38";
const QUELLE = `https://raw.githubusercontent.com/aloistr/swisseph3/${COMMIT}/ephe/`;
const ZIEL = new URL("../daten/ephe/", import.meta.url);
const FUER_TESTS = ["sepl_84.se3", "seplm132.se3", "seplm102.se3", "seplm30.se3", "seplm24.se3", "seplm06.se3",
  "sepl_90.se3", "sepl_168.se3"];

const liste = (await readFile(new URL("../daten/ephe.sha256", import.meta.url), "utf8"))
  .trim().split("\n").map((z) => z.split(/\s+/));
const nurTests = process.argv.includes("--test");
const offen = liste.filter(([, name]) => !nurTests || FUER_TESTS.includes(name));
const gesamt = offen.length;
const summe = (daten) => createHash("sha256").update(daten).digest("hex");
let geladen = 0;

// Aussetzer des Servers (Netzfehler, HTTP 429 und 5xx) werden bis zu viermal mit wachsender Pause wiederholt.
async function lade(name) {
  for (let versuch = 1; ; versuch++) {
    let grund;
    try {
      const antwort = await fetch(QUELLE + name);
      if (antwort.ok) return Buffer.from(await antwort.arrayBuffer());
      grund = new Error(`${name}: HTTP ${antwort.status}`);
      if (antwort.status !== 429 && antwort.status < 500) versuch = Infinity;
    } catch (fehler) {
      grund = fehler;
    }
    if (versuch > 4) throw grund;
    console.log(`${grund.message}, neuer Versuch in ${2 ** versuch} s`);
    await new Promise((weiter) => setTimeout(weiter, 1000 * 2 ** versuch));
  }
}

async function hole([soll, name]) {
  const datei = new URL(name, ZIEL);
  const alt = await readFile(datei).catch(() => null);
  if (alt && summe(alt) === soll) return;
  const daten = await lade(name);
  if (summe(daten) !== soll) throw new Error(`${name}: Prüfsumme stimmt nicht, Datei verworfen`);
  const teil = new URL(name + ".teil", ZIEL);
  await writeFile(teil, daten);
  await rename(teil, datei);
  geladen++;
  console.log("geladen:", name);
}

await mkdir(ZIEL, { recursive: true });
try {
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (offen.length) await hole(offen.shift());
  }));
  console.log(`Planetendateien: ${gesamt} geprüft, davon ${geladen} neu geladen.`);
} catch (fehler) {
  console.error("Abbruch:", fehler.message, fehler.cause?.message ?? "");
  process.exit(1);
}
