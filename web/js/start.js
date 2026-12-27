// Klassisches Skript vor den Modulen: Scheitert schon deren Laden, steht der Grund auf der Seite statt nirgends.
(function () {
  var zuAlt = false;
  function laeuft() { var v = document.getElementById("version"); return !!v && v.textContent !== ""; }
  function zeige(text) {
    if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", function () { zeige(text); }); return; }
    var m = document.getElementById("meldung");
    if (m && zuAlt) {
      // Die Seitenskripte brechen über browser.js ab, also wird nichts mehr geladen und kein Feld tut etwas.
      var d = document.querySelector("p.datum"), felder = document.querySelectorAll("input, select, button");
      if (d) d.textContent = "Browser zu alt";
      for (var i = 0; i < felder.length; i++) felder[i].disabled = true;
      m.textContent = "Dieser Browser ist zu alt für diese Seite. Nötig ist Safari ab Version 16 oder ein aktueller Firefox, Chrome oder Edge. Auf Macs mit macOS 10.12 bis 10.14 geht Firefox ESR 115.";
    } else if (m && !laeuft()) m.textContent = "Die Seite konnte nicht starten: " + text + " Bitte einmal neu laden. Hilft das nicht, bitte diese Meldung weitergeben: " + navigator.userAgent;
  }
  // Diese Funktionen fehlen Safari vor Version 16. In noch älteren Fassungen lädt auch der Rechenkern nicht.
  if (!Array.prototype.toSorted || !Object.hasOwn || typeof WebAssembly === "undefined") {
    zuAlt = window.browserZuAlt = true;
    zeige("");
  }
  addEventListener("error", function (e) {
    if (zuAlt) return;
    if (e.message) zeige(e.message + ".");
    else if (e.target && e.target.src) zeige("Eine Datei ließ sich nicht laden (" + e.target.src.split("/").pop() + ").");
  }, true);
})();
