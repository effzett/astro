import test from "node:test";
import assert from "node:assert/strict";
import { ephemeride } from "./hilfe.mjs";
import { astronomischesJahr, datumAusJd, datumstext, historischesJahr, jdAusDatum, plusJahre, tagesbeginn } from "../web/js/kalender.js";

const { swe } = await ephemeride();

test("Jahreszählung ohne Jahr 0", () => {
  assert.equal(astronomischesJahr(1, true), 0);
  assert.equal(astronomischesJahr(1953, true), -1952);
  assert.deepEqual(historischesJahr(0), { jahr: 1, vChr: true });
  assert.deepEqual(historischesJahr(1), { jahr: 1, vChr: false });
});
test("bekannte julianische Daten", () => {
  assert.equal(jdAusDatum(swe, -1952, 2, 27), 1008146.5);
  assert.equal(jdAusDatum(swe, 2026, 12, 24), 2461398.5);
  assert.equal(datumstext(swe, 1008146.5), "27. Februar 1953 v. Chr.");
});
test("Kalenderreform: auf den 4. folgt der 15. Oktober 1582", () => {
  assert.equal(jdAusDatum(swe, 1582, 10, 15) - jdAusDatum(swe, 1582, 10, 4), 1);
  assert.throws(() => jdAusDatum(swe, 1582, 10, 10), /Kalenderreform/);
});
test("unmögliche Tage werden abgelehnt", () => {
  assert.throws(() => jdAusDatum(swe, 2026, 2, 29), RangeError);
  assert.throws(() => jdAusDatum(swe, 2026, 4, 31), RangeError);
  assert.throws(() => jdAusDatum(swe, 2026, 1.5, 1), RangeError);
  assert.doesNotThrow(() => jdAusDatum(swe, 1500, 2, 29)); // julianisches Schaltjahr
});
test("Jahresschritte", () => {
  assert.deepEqual(datumAusJd(swe, plusJahre(swe, jdAusDatum(swe, 2028, 2, 29), 1)), { jahr: 2029, monat: 2, tag: 28, gregorianisch: true });
  assert.equal(datumstext(swe, plusJahre(swe, jdAusDatum(swe, 0, 6, 1), 1)), "1. Juni 1");
  assert.equal(datumstext(swe, plusJahre(swe, jdAusDatum(swe, 1581, 10, 10), 1)), "4. Oktober 1582");
});
test("Tagesbeginn, auch bei negativem julianischem Datum", () => {
  assert.equal(tagesbeginn(2461398.9), 2461398.5);
  assert.equal(tagesbeginn(-1931076.1), -1931076.5);
});
