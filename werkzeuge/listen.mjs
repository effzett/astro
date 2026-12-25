// Rechnet die fertigen Listen in web/listen/ über den ganzen Zeitraum der Daten. Braucht alle Planetendateien (make daten).
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import initSwe3 from "swe3wasm";
import { erstelleEphemeride, JD_MAX, JD_MIN } from "../web/js/ephemeride.js";
import { datumAusJd } from "../web/js/kalender.js";
import { alsZeile, fuenfPlaneten, jupiterSaturn } from "../web/js/suche.js";

const ZIEL = new URL("../web/listen/", import.meta.url);
const eph = await erstelleEphemeride(initSwe3, fileURLToPath(new URL("../daten/ephe/", import.meta.url)));
await eph.bereitstellen(JD_MIN, JD_MAX);
await mkdir(ZIEL, { recursive: true });
for (const [name, suche] of [["jupiter-saturn", jupiterSaturn], ["fuenf-planeten", fuenfPlaneten]]) {
  const start = performance.now();
  const zeilen = suche(eph, JD_MIN + 1, JD_MAX - 1).map((t) => alsZeile((jd) => datumAusJd(eph.swe, jd), t));
  await writeFile(new URL(name + ".json", ZIEL), "[\n" + zeilen.map((z) => JSON.stringify(z)).join(",\n") + "\n]\n");
  console.log(`${name}: ${zeilen.length} Zeilen, ${((performance.now() - start) / 1000).toFixed(0)} s`);
}
