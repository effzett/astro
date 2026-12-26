import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { versioniere } from "../werkzeuge/versioniere.mjs";

const web = new URL("../web/", import.meta.url);

test("im Paket trägt jeder Verweis auf eigene Skripte, Stile und Daten die Version", async () => {
  let anzahl = 0;
  for (const name of (await readdir(web, { recursive: true })).filter((n) => /\.(html|js)$/.test(n))) {
    const text = versioniere(await readFile(new URL(name, web), "utf8"), "1.2.3");
    anzahl += text.split("?v=1.2.3").length - 1;
    for (const [verweis] of text.matchAll(/(?:from|import) ?\(?["'`]\.[^"'`]*["'`]|new URL\(["'`][^"'`]*["'`]|(?:src|href)="(?:js\/|stil)[^"]*"/g))
      assert.ok(verweis.includes("?v=1.2.3") || /swe3wasm|\.\.\/ephe\/"/.test(verweis), `${name}: ${verweis}`);
    if (name.endsWith(".html")) assert.ok(text.indexOf("js/start.js") > 0 && text.indexOf("js/start.js") < text.indexOf('type="module"'), name);
  }
  assert.ok(anzahl > 60, String(anzahl));
});
