// Lokale Vorschau unter http://localhost:PORT/astro/, gleicher Pfad wie auf der Website.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { stand, versionsdatei } from "./stand.mjs";

const port = Number(process.argv[2] ?? 8080);
const TYPEN = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript",
  ".mjs": "text/javascript", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".json": "application/json" };
const wurzel = new URL("../", import.meta.url);
const ORTE = [
  ["/astro/swe3wasm/", new URL("node_modules/swe3wasm/", wurzel)],
  ["/astro/ephe/", new URL("daten/ephe/", wurzel)],
  ["/astro/", new URL("web/", wurzel)],
];

createServer(async (anfrage, antwort) => {
  // new URL löst ".." bereits auf; kodierte Schrägstriche und Punkte werden nicht dekodiert.
  const { pathname } = new URL(anfrage.url, "http://localhost");
  if (pathname === "/" || pathname === "/astro") {
    antwort.writeHead(302, { Location: "/astro/" }).end();
    return;
  }
  if (pathname === "/astro/js/version.js") {
    antwort.writeHead(200, { "Content-Type": "text/javascript", "Cache-Control": "no-store" })
      .end(versionsdatei(`Entwicklung (${stand()})`));
    return;
  }
  const ort = ORTE.find(([praefix]) => pathname.startsWith(praefix));
  try {
    if (!ort) throw new Error("unbekannter Pfad");
    const datei = new URL("./" + (pathname.slice(ort[0].length) || "index.html"), ort[1]);
    if (!datei.href.startsWith(ort[1].href)) throw new Error("außerhalb");
    const inhalt = await readFile(datei);
    antwort.writeHead(200, { "Content-Type": TYPEN[extname(datei.pathname)] ?? "application/octet-stream",
      "Cache-Control": "no-store" }).end(inhalt);
  } catch {
    antwort.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Nicht gefunden");
  }
}).listen(port, "127.0.0.1", () => console.log(`Vorschau: http://localhost:${port}/astro/  (Ende mit Strg-C)`));
