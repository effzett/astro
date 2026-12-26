import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";

const web = new URL("../web/", import.meta.url);
const dateien = (await readdir(web, { recursive: true })).filter((d) => /\.(html|css|js|mjs)$/.test(d));

test("die Seite lädt nichts von fremden Servern", async () => {
  assert.ok(dateien.length > 5);
  for (const d of dateien) {
    // Einziger erlaubter Fremdverweis: anklickbare Links
    const text = (await readFile(new URL(d, web), "utf8")).replace(/<a href="https:[^"]*">/g, "");
    assert.doesNotMatch(text, /https?:\/\/|["'(]\/\//, d);
  }
});
test("jede Seite verlinkt Quelltext, Lizenzen und die anderen Seiten", async () => {
  for (const seite of dateien.filter((d) => d.endsWith(".html"))) {
    const html = await readFile(new URL(seite, web), "utf8");
    for (const ziel of ["https://github.com/effzett/astro", "LICENSE", "swe3wasm/LICENSE", "./", "konstellationen.html", "datum-finden.html", "himmel.html", "finsternisse.html", "horoskop.html"])
      assert.ok(html.includes(`href="${ziel}"`), `${seite}: ${ziel}`);
  }
});
