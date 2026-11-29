# Hinweise für Claude Code

Die Projektregeln stehen in `GEMINI.md` (Stack, Datenmodell, Shell). Bitte dort nachlesen.

**Wichtig bei jeder Änderung an `app.js`, `sport.js` oder `index.html`:** Damit die Änderung auf den Geräten ankommt, müssen vor dem Commit beide Versionsstände hochgezählt werden:

1. In `index.html` die `?v=`-Parameter von `app.js` und `sport.js`.
2. In `sw.js` die Konstante `SHELL_CACHE`.

Ohne dieses Hochzählen liefert der Browser die alte Datei weiter aus.
