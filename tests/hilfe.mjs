import initSwe3 from "swe3wasm";
import { fileURLToPath } from "node:url";
import { erstelleEphemeride } from "../web/js/ephemeride.js";
export const ephemeride = () => erstelleEphemeride(initSwe3, fileURLToPath(new URL("../daten/ephe/", import.meta.url)));
export { winkelabstand } from "../web/js/suche.js";
