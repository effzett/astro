import test from "node:test";
import assert from "node:assert/strict";
import { liesAdresse, schreibeAdresse } from "../web/js/adresse.js";

test("Adresse mit Datum und Auswahl, hin und zurück", () => {
  const adresse = schreibeAdresse({ jahr: -1952, monat: 2, tag: 27 }, ["mond", "uranus"]);
  assert.equal(adresse, "#datum=-1952-2-27&ohne=mond,uranus");
  assert.deepEqual(liesAdresse(adresse), { datum: [-1952, 2, 27], ohne: ["mond", "uranus"] });
});
test("bisherige Adressen ohne Auswahl gelten weiter", () => {
  assert.equal(schreibeAdresse({ jahr: 2026, monat: 12, tag: 25 }, []), "#datum=2026-12-25");
  assert.deepEqual(liesAdresse("#datum=2026-12-25"), { datum: [2026, 12, 25], ohne: null });
});
test("Unsinn in der Adresse ergibt kein Datum", () => {
  for (const hash of ["", "#", "#datum=morgen", "#datum=2026-12"]) assert.equal(liesAdresse(hash).datum, null);
});
