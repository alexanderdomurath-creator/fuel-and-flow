# Projektregeln: Ember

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

## Modul: Sport-Belege & Equipment (`sport-assets.js`)
- Optional, Toggle `state.settings.modules.sportReceipts` (Food-Tab → Zahnrad). Aus = UI ausgeblendet, Daten bleiben erhalten.
- State-Felder (in `normalizeInventoryState` initialisiert, Sync-Merge in `mergeCloudStates`): `sportAssets[]`, `sportDocuments[]` (`GI_ASSET_USAGE` / `REVERSAL`), `purchases[].header` + `.splits` (Finanz-Export).
- `currentUnits` eines Assets ist abgeleitet: `initialUnits` + Σ `units` aller Belege (wird nach Merge neu berechnet).
- Bon-Scanner (`inventory.js`) vergibt je Position `accountTag` (FOOD_STOCK, SUPPLEMENT_STOCK, SPORT_GEAR, SPORT_EVENT, MEDICAL_DIAGNOSTIC, OTHER); `SPORT_GEAR` legt Assets an.
- Workouts: `saSyncWorkout(w)` bucht Distanz/Session auf das primäre aktive Asset (idempotent); `saReverseWorkout(id)` beim Löschen.
- Supplements: `inventory[key].sportDose` {grams, trigger workout|creatine}; Auto-Verbrauch als `GI_CONSUMPTION` (Referenz `supw_<workoutId>` / `supr_<datum>`), Storno beim Löschen/Abwählen.
- Import-Belege: `sportDocuments` mit `docType: 'IMPORT_BATCH'` (`importBatchId`, `raw_hash`, `kind` workout|weight). Stornierte Batches werden per Tombstone (`markDeletedId(importBatchId)`) im Sync-Merge herausgefiltert (Workouts/weightHistory tragen `importBatchId`).
- Modul `sport-finance.js`: `state.sportRecords[]` (Diagnostik-Belege, Anhänge in `photos` → IndexedDB, PDFs erlaubt), Karte im Körperdaten-Bereich, Finanz-Export (JSON/CSV/Supabase `receipt_headers` + `receipt_splits`, SQL-Schema im Export-Dialog).
- Stand: Phase 1–3 umgesetzt. Das Toggle liegt im Sport-Tab.
