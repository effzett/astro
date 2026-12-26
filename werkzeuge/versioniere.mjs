// Hängt im Paket an jede eigene Datei die Version an („js/orte.js?v=0.8.1“).
// Ohne das mischen Browser nach einem Update Dateien aus ihrem Zwischenspeicher mit neuen, und die Seite startet nicht.
export const versioniere = (text, version) => text
  .replace(/(from ")(\.\/[^"?]+\.js)"/g, `$1$2?v=${version}"`)
  .replace(/(new URL\((["`])\.\.\/(?:karte|listen)\/[^"`?]+)\2/g, `$1?v=${version}$2`)
  .replace(/((?:src|href)=")(js\/[^"?]+\.js|stil\.css)"/g, `$1$2?v=${version}"`);
