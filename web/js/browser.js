// Erster Import jedes Seitenskripts: Hat start.js den Browser für zu alt befunden, bricht das Laden hier ab.
// Sonst liefe die Seite halb an und überschriebe den Hinweis.
if (globalThis.browserZuAlt) throw new Error("Browser zu alt, die Seite startet nicht.");
export {};
