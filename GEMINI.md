# Projektregeln: Fuel & Flow

## Architektur & Stack
- **Statische Vanilla-JS-PWA ohne Build-Tool** (kein Bundler, kein Transpiler, kein Modulsystem).
- **Service Worker** `sw.js` (Network-First mit Offline-Fallback für App-Shell und CDN-Bibliotheken). Bei Änderungen an `app.js`/`sport.js` die `?v=`-Parameter in `index.html` und `SHELL_CACHE` in `sw.js` hochzählen.
- Dateien im Projekt-Root:
  - `index.html` (mit Tailwind CSS via CDN und SheetJS via CDN)
  - `app.js` (Hauptlogik, State, Rendering, Sync, globale Funktionen)
  - `sport.js` (Sport-Tab-Logik, wird direkt nach `app.js` geladen und nutzt deren globale Helfer)
- Kein `npm`/Build-Schritt erforderlich; Änderungen müssen direkt im Browser lauffähig sein (Syntaxprüfung z. B. per `node --check app.js; node --check sport.js`).
- UI-Texte sind auf **Deutsch**, Styling nutzt das Tailwind-Farbschema (`bg`, `card`, `cardHover`, `border`, `zinc`, `emerald`).

## Hosting & Git
- **GitHub-Repository:** `alexanderdomurath-creator/fuel-and-flow`, Branch `main`
- **Hosting / Deployment:** GitHub Pages (automatisches Deployment über GitHub `main`)

## Shell & Umgebung
- **Betriebssystem / Shell:** Windows PowerShell 5.1
- **Befehlsketten:** Befehle immer mit `;` verketten, **niemals** `&&` verwenden (PowerShell 5.1 unterstützt `&&` nicht).

## Datenmodell, Persistenz & Sync
- **`localStorage`-Schema:** Key `fuel_and_flow_v4`
  - **Zwingend abwärtskompatibel halten:** Bestehende Datenstrukturen nicht brechen; neue Felder immer defensiv initialisieren bzw. migrieren (sowohl beim Laden aus `localStorage` als auch nach Backup-Import oder Cloud-Sync).
- **Supabase-Sync:** Tabelle `public.fuel_sync`
  - Backup und Cloud-Sync serialisieren den gesamten `state`; neue State-Felder müssen sauber JSON-serialisierbar und bei älteren Remote-Ständen fehlertolerant abgesichert sein.

## Modul: Warenwirtschaft & Einkaufsarchiv (`inventory.js`)
- Optional, Toggle `state.settings.inventoryEnabled` (Food-Tab → Zahnrad „Food-Ansicht anpassen“). Ist es aus, sind UI und Bestandsbuchungen komplett inaktiv.
- State-Felder (alle defensiv über `normalizeInventoryState` in `app.js` initialisiert, Sync-Merge in `mergeCloudStates`): `purchases[]`, `inventory{}` (Key = foodId), `receiptAliases{}`, `logs[date].entries[].inv` (Verbrauchsbuchungen `{k,g,v,sv}`).
- Kassenbon-Bild wird nur im Browser komprimiert und an Gemini gesendet, nie im State gespeichert.
- Neue Log-Stellen für Lebensmittel müssen nach dem `log.entries.push(...)` `invHook(log, [{ name, grams }])` bzw. `invHook(log, invRecipeItems(rec, mult))` aufrufen; Löschen/Duplizieren läuft über `deleteDayEntry`/`duplicateDayEntry`.
