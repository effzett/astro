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

test("ein zu alter Browser bekommt einen Hinweis statt einer Fehlermeldung", async () => {
  const quelle = await readFile(new URL("js/start.js", web), "utf8");
  const laufe = (alt) => {
    const meldung = { textContent: "" };
    let fehler;
    const document = { readyState: "complete", getElementById: (id) => (id === "meldung" ? meldung : { textContent: "" }) };
    const feld = alt ? { prototype: {} } : Array;
    new Function("document", "navigator", "addEventListener", "Array", quelle)(document, { userAgent: "Test" }, (_, f) => { fehler = f; }, feld);
    const vorher = meldung.textContent;
    fehler({ target: { src: "js/app.js" } });
    return [vorher, meldung.textContent];
  };
  const [vorher, nachher] = laufe(true);
  assert.match(vorher, /zu alt/);
  assert.equal(nachher, vorher);
  const [still, meldung] = laufe(false);
  assert.equal(still, "");
  assert.match(meldung, /app\.js/);
});
