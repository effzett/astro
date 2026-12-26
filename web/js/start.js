// Klassisches Skript vor den Modulen: Scheitert schon deren Laden, steht der Grund auf der Seite statt nirgends.
(function () {
  function laeuft() { var v = document.getElementById("version"); return !!v && v.textContent !== ""; }
  function zeige(text) {
    if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", function () { zeige(text); }); return; }
    var m = document.getElementById("meldung");
    if (m && !laeuft()) m.textContent = "Die Seite konnte nicht starten: " + text + " Bitte einmal neu laden. Hilft das nicht, bitte diese Meldung weitergeben: " + navigator.userAgent;
  }
  addEventListener("error", function (e) {
    if (e.message) zeige(e.message + ".");
    else if (e.target && e.target.src) zeige("Eine Datei ließ sich nicht laden (" + e.target.src.split("/").pop() + ").");
  }, true);
})();
