import initSwe3 from "swe3wasm";
import { fileURLToPath } from "node:url";
import { erstelleEphemeride } from "../web/js/ephemeride.js";
export const ephemeride = () => erstelleEphemeride(initSwe3, fileURLToPath(new URL("../daten/ephe/", import.meta.url)));
export const winkelabstand = (a, b) => {
  const g = Math.PI / 180;
  const c = Math.sin(a.breite * g) * Math.sin(b.breite * g) + Math.cos(a.breite * g) * Math.cos(b.breite * g) * Math.cos((a.laenge - b.laenge) * g);
  return Math.acos(Math.min(1, c)) / g;
};
