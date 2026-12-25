// Datum und Auswahl stehen in der Adresse: #datum=-1952-2-27&ohne=mond,uranus
// Jahre zählen astronomisch. Fehlt "ohne", macht die Adresse keine Aussage zur Auswahl.
export function liesAdresse(hash) {
  const teile = new URLSearchParams(hash.replace(/^#/, ""));
  const t = /^(-?\d{1,5})-(\d{1,2})-(\d{1,2})$/.exec(teile.get("datum") ?? "");
  return { datum: t && t.slice(1).map(Number), ohne: teile.get("ohne")?.split(",").filter(Boolean) ?? null };
}

export const schreibeAdresse = ({ jahr, monat, tag }, ohne) =>
  `#datum=${jahr}-${monat}-${tag}` + (ohne.length ? `&ohne=${ohne.join(",")}` : "");

// Angaben zum Ort wandern unverändert von Seite zu Seite mit.
export const ortsteil = (hash) => {
  const teile = new URLSearchParams(hash.replace(/^#/, ""));
  return ["ort", "zeit", "hoehe", "druck", "temp"].filter((n) => /^[\w/+.,-]+$/.test(teile.get(n) ?? ""))
    .map((n) => `&${n}=${teile.get(n).replaceAll("+", "%2B")}`).join("");
};
