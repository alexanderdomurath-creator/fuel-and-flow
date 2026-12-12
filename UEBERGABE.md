# Übergabe: Fuel & Flow (Stand 2026-11-29)

Projektregeln: `GEMINI.md` und `CLAUDE.md`. Wichtig: Bei jeder Änderung an `app.js`, `sport.js` oder `index.html` die `?v=`-Parameter in `index.html` und `SHELL_CACHE` in `sw.js` hochzählen (aktuell `20261129-79`). Syntaxprüfung: `node --check app.js; node --check sport.js`. Shell ist PowerShell 5.1, Befehle mit `;` verketten.

## Bereits erledigt und gepusht (`main`, letzter Commit `cee9f45`)
- **Timer-Alarm:** `AudioContext` wird im Tap freigeschaltet, Alarm erst nach `resume()` eingeplant, HTML-Audio-Fallback (WAV). Globaler Tap-Listener und Keep-alive-Ton wurden wieder entfernt, weil sie den Audio-Fokus stören (Spotify).
- **Satz-Delta:** Vergleich mit dem gleichen Satz (Index) des letzten Trainings, nicht mit dem Bestwert (`getLiveSetDeltaLabel`).
- **Pausenbalken** unter dem Header (`#restBar` in `index.html`, Logik in `sport.js`: `updateRestBar`, `shiftRunningRest`).
- **Sperrbildschirm:** stille, dauerhafte Benachrichtigung über den Service Worker (`showRestOngoingNotification`, Aktion „Überspringen“ via `notificationclick` in `sw.js`). Media Session wurde bewusst entfernt (stoppte Spotify). Ein Live-Countdown ist im Web nicht möglich, deshalb steht das Pausenende als Uhrzeit drin.
- **Inline-Bearbeitung** in der Satz-Zeile: Eingabefelder plus gestapelte +/−-Tasten (kg ±2,5, Wdh. ±1, Sekunden ±5), Funktionen `sportInlineSetField` und `sportStepSet`. Beim Abhaken werden leere Felder mit den grauen Vorschlagswerten gefüllt. Fokus-Design mit grünem Ring.
- **Einklappbarer Progressions-Vorschlag** (💡-Button) und **Legende zu W/D** hinter einem „i“-Button.

## Nicht auf echtem Gerät getestet
Alarm bei ausgeschaltetem Display, Spotify-Verhalten, die Benachrichtigung, Tastatur und Fokus bei den Inline-Feldern. Alles wurde nur per Syntaxprüfung und jsdom-Test (Harness im Scratchpad) geprüft. Falls das Tippen in den Satz-Feldern auf dem Handy noch hakt, Symptom genau erfragen (keine Tastatur, Wert springt zurück, Feld nicht antippbar).

## Offen: Punkt 4 (Daten-Import & Lokalisierung)
1. **Täglicher FitDays-Import aus Google Drive**
   - Bestehende Import-Logik: `importFitdaysCsv` in `app.js` (ca. Zeile 12157), arbeitet mit SheetJS, `FITDAYS_METRICS`, `parseFitdaysNum`, `parseFitdaysDateTime`. Sie überschreibt Einträge desselben Datums (`source: 'fitdays'`).
   - Geplanter Ansatz: Google Identity Services (Token-Flow, Scope `drive.readonly`), Ordner-/Dateiauswahl, neueste CSV/XLS laden und durch dieselbe Parsing- und Merge-Logik schicken. Die Logik sollte dafür aus dem Datei-Event herausgelöst werden.
   - **Offene Entscheidung des Nutzers:** Dafür ist eine eigene Google-OAuth-Client-ID nötig (Google Cloud Console, Origin der GitHub-Pages-Seite eintragen). Client-ID und Ordner in den Einstellungen hinterlegen, nichts davon ins Repo schreiben. Ohne Client-ID bleibt nur der vorhandene Datei-Import.
   - Neue State-Felder defensiv initialisieren (siehe `GEMINI.md`, Backup und Sync müssen abwärtskompatibel bleiben).
2. **Spanische Übersetzungen (es)**
   - Mechanismus existiert: `appLang` (`app.js` ca. Zeile 2614), Wörterbuch mit ca. 1000 Einträgen ab ca. Zeile 16500, `translateTextDeToEs` und `applyI18nToSubtree` (ca. Zeile 17374 bzw. 17466), ein MutationObserver übersetzt dynamisch.
   - Aufgabe: fehlende deutsche UI-Texte finden (Navigation, Workout-Begriffe, Hinweise, die neuen Texte von heute wie Pausenbalken, Legende, Benachrichtigung) und ergänzen. Sinnvoll: per Skript die deutschen Literale aus `app.js` und `sport.js` extrahieren und mit den Wörterbuch-Schlüsseln abgleichen.

## Hinweise
- `UEBERGABE.md` ist nicht committet. Bei Bedarf löschen oder committen.
- Für jsdom-Tests lag ein Harness im Scratchpad. Scripts müssen per `<script>`-Element injiziert werden, damit `let`-Variablen global sind.
