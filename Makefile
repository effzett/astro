# Alle Abläufe des Projekts. "make" allein zeigt die Übersicht.
PORT ?= 8080
.DEFAULT_GOAL := hilfe
.PHONY: hilfe daten daten-test serve test paket release aufraeumen

hilfe: ## Diese Übersicht
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "  make %-12s %s\n", $$1, $$2}'

node_modules/.fertig: package.json package-lock.json
	npm ci
	@touch $@

daten: ## Alle Planetendateien holen und prüfen (49 Dateien, 114 MB)
	node werkzeuge/daten.mjs

daten-test: ## Nur die Planetendateien holen, die die Tests brauchen
	node werkzeuge/daten.mjs --test

serve: node_modules/.fertig ## Lokale Vorschau, z. B. make serve PORT=9000
	node werkzeuge/serve.mjs $(PORT)

test: node_modules/.fertig daten-test ## Tests ausführen
	node --test tests/*.test.mjs

paket: node_modules/.fertig ## ZIP für die Website bauen, ohne Planetendateien
	node werkzeuge/paket.mjs

release: test ## Version setzen, taggen, pushen: make release VERSION=0.1.0
	@test -n "$(VERSION)" || { echo "Aufruf: make release VERSION=0.1.0"; exit 1; }
	@test "$$(git branch --show-current)" = main || { echo "Releases nur vom Zweig main."; exit 1; }
	npm version $(VERSION) -m "Version %s"
	git push --atomic origin main v$(VERSION)

aufraeumen: ## Gebautes und installierte Pakete löschen, Planetendateien behalten
	rm -rf dist node_modules

.PHONY: listen
listen: node_modules/.fertig daten ## Listen der Konstellationen neu rechnen (rund 2 Minuten)
	node werkzeuge/listen.mjs