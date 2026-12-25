import test from "node:test";
import assert from "node:assert/strict";
import { ephemeride } from "./hilfe.mjs";
import { datumAusJd } from "../web/js/kalender.js";
import { jahrestabelle, monatstabelle, monatstage, wochentag } from "../web/js/monat.js";

const eph = await ephemeride(), { swe } = eph;
const HANNOVER = { breite: 52.37, laenge: 9.72 }, BERLIN = "Europe/Berlin";
const tag = (t) => `${wochentag(t)} ${datumAusJd(swe, t).tag}.`;
const tabelle = (...x) => monatstabelle(eph, HANNOVER, BERLIN, ...x, tag);

test("Wochentage und Monatslängen, auch bei der Kalenderreform", () => {
  assert.deepEqual([[2027, 2], [2028, 2], [2026, 12], [1582, 10]].map((m) => monatstage(swe, ...m).length), [28, 29, 31, 21]);
  // Auf Donnerstag, den 4. Oktober 1582, folgte Freitag, der 15.
  assert.deepEqual(monatstage(swe, 1582, 10).slice(3, 5).map(tag), ["Do 4.", "Fr 15."]);
  assert.equal(tag(monatstage(swe, 2026, 12)[24]), "Fr 25.");
});
test("Sonne und Mond im Dezember 2026 in Hannover", () => {
  const { kopf, zeilen } = tabelle(2026, 12, "sonnemond", false);
  assert.equal(zeilen.length, 31);
  assert.ok(zeilen.every((z) => z.length === kopf.length));
  // Sonne am 25.: 8:30 und 16:12; Dämmerung ab 6:23, Nacht ab 18:19 wie in PROJEKT.md
  assert.deepEqual(zeilen[24].slice(0, 6), ["Fr 25.", "06:23", "08:30", "16:12", "18:19", "7 h 42 min"]);
  // Letztes Viertel am 1. und 30., Neumond am 9., Erstes Viertel am 17., Vollmond am 24.
  assert.deepEqual(zeilen.map((z, i) => [i + 1, z.at(-1).phase]).filter(([, p]) => p !== null), [[1, 3], [9, 0], [17, 1], [24, 2], [30, 3]]);
  assert.deepEqual(zeilen.filter((z) => z.klasse === "sonntag").map((z) => z[0]), ["So 6.", "So 13.", "So 20.", "So 27."]);
});
test("alle Inhalte haben in beiden Breiten so viele Felder wie Überschriften", () => {
  for (const inhalt of ["sonnemond", "sonne", "mond", "venus", "neptun"]) for (const schmal of [true, false]) {
    const { kopf, zeilen } = tabelle(2027, 3, inhalt, schmal);
    assert.ok(zeilen.length === 31 && zeilen.every((z) => z.length === kopf.length), `${inhalt} ${schmal}`);
  }
});
test("Mitternachtssonne und Polarnacht in Tromsø", () => {
  const ort = { breite: 69.65, laenge: 18.96 }, spalten = (m) => monatstabelle(eph, ort, "Europe/Oslo", 2026, m, "sonnemond", false, tag).zeilen[20].slice(2, 6);
  assert.deepEqual(spalten(6), ["immer", "immer", "–", "ganzer Tag"]);
  assert.deepEqual(spalten(12).toSpliced(2, 1), ["–", "–", "–"]);
});
test("Jahrestabelle: 36 Tage, Sommerzeit und längster Tag", () => {
  const z = jahrestabelle(eph, HANNOVER, BERLIN, 2027, tag);
  assert.equal(z.length, 36);
  assert.deepEqual(z[17], ["Mo 21.", "04:59", "21:47", "16 h 48 min", "61,1°"]);
  assert.equal(jahrestabelle(eph, HANNOVER, "ort", 1582, tag).length, 36);
});
