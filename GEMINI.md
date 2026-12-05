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
- Bon-Position „Für Dritte / eingeladen“: nur bei `DIRECT_FOOD` ohne Verknüpfung, Feld `guestPct` (0–100). Nur der eigene Anteil geht ins Daily Log und in den Verbrauchsbeleg; `splitTotals.guestAmount` hält den Dritten-Anteil, `foodAmount` enthält ihn nicht. Im Finanz-Export (`receipt_splits`) erscheint er als eigener `accountTag` `GUEST` (nur abgeleitet, nicht als Chip wählbar).
- Workouts: `saSyncWorkout(w)` bucht Distanz/Session auf das primäre aktive Asset (idempotent); `saReverseWorkout(id)` beim Löschen.
- Supplements: `inventory[key].sportDose` {grams, trigger workout|creatine}; Auto-Verbrauch als `GI_CONSUMPTION` (Referenz `supw_<workoutId>` / `supr_<datum>`), Storno beim Löschen/Abwählen.
- Import-Belege: `sportDocuments` mit `docType: 'IMPORT_BATCH'` (`importBatchId`, `raw_hash`, `kind` workout|weight). Stornierte Batches werden per Tombstone (`markDeletedId(importBatchId)`) im Sync-Merge herausgefiltert (Workouts/weightHistory tragen `importBatchId`).
- Modul `sport-finance.js`: `state.sportRecords[]` (Diagnostik-Belege, Anhänge in `photos` → IndexedDB, PDFs erlaubt), Karte im Körperdaten-Bereich, Finanz-Export (JSON/CSV/Supabase `receipt_headers` + `receipt_splits`, SQL-Schema im Export-Dialog).
- Stand: Phase 1–3 umgesetzt. Das Toggle liegt im Sport-Tab.

## Modul: Materialstamm & Stücklisten (`materials.js`)
- Immer aktiv (unabhängig von `inventoryEnabled`); verändert keinen Bestand. State-Felder (in `normalizeInventoryState` initialisiert, Merge in `mergeCloudStates`): `materials[]`, `bomItems[]`, `schemaVersion`.
- `materials`: `materialType` `RAW` | `RECIPE`, Nährwerte/Preis je `yieldQuantity`. IDs sind echte UUIDs: Stammdaten UUIDv5 (`matUuid('material:<barcode|slug>')`, RECIPE `material:R-<rec.id>`, Schlüssel zusätzlich im Feld `key`/`recipeId`) – so ergeben zwei Geräte beim Merge dieselben Materialien und Postgres-Fremdschlüssel passen; Ereignisse (Belege) UUIDv4 (`matUuid4`). `matUpgradeIds` stellt alte `MAT-…`-IDs idempotent um (Start, Migration, nach Cloud-Merge).
- Der normalisierte Name ist die Identität einer Rohware: keine zwei RAW-Materialien mit gleichem Namen (Marken im Namen führen, z. B. „Haferflocken Kölln“). Umbenennen (`matRename`) behält den alten Namen als Alias; `matDedupeNames` führt Dubletten zusammen bzw. unterscheidet verschiedene EANs per „(…1234)“.
- `resolveOrCreateMaterial` ordnet per Barcode, Namens-Slug oder Alias zu (kein Fuzzy-Match), reichert fehlende Werte an und überschreibt nie. Aufgerufen aus `invHook`, `snackEnsureMasterItem`, `invSsSave`, `invLogDirectFromBarcode`.
- Migration `matMigrateIfNeeded` (Start): Backup in IndexedDB `fuel_and_flow_backups` (Rückweg `matRestoreBackup(key)`), Flag `schemaVersion` zuletzt. Statuszeile im Food-Zahnrad.
- Stücklisten: `matSyncRecipes()` (läuft in `saveState` und beim Start) leitet RECIPE-Stammsatz + `bomItems` aus `rec.items` ab. Nährwerte/Preis werden rekursiv mit `matCalc` berechnet (Zyklenschutz `matWouldCycle`, Auflösung bis RAW `matFlatten`).
- Buchungen (Phase 3): `state.inventory` bleibt das Lagerbuch, verändert nur über `postMaterialDocument`; `stockQuantity`/`movingAvgPrice` der RAW-Materialien spiegeln es (`matSyncStock`, läuft mit jedem `saveState`). Jede Belegposition trägt `materialId`, eigene `id` (UUIDv4) und feste Ist-Werte `snapshotMacros`/`snapshotCost` (Beträge ohne Vorzeichen), der Beleg die Summen (+ eigene `id`) – spätere Rezept-/Preisänderungen verfälschen keine Historie.
- Rezept-Verzehr (Modus A, Backflushing): `invItemsForRecipe` löst die Stückliste über `matRecipeLines`/`matFlatten` rekursiv bis RAW auf; `invBookConsumption` ordnet über `materialId` (dann Name/Fuzzy als Rückfall) dem Lagerartikel zu. Modus B (Vorkochen, `PRODUCTION`) folgt in Phase 4.
- Vorkochen (Phase 4, Modus B): Der Rezept-Vorrat ist ein Lagerartikel (`rec-<rec.id>`, Gramm, Portion als Gebinde via `unitSize`/`trackDiscreteUnits`). `matProduce` bucht einen `PRODUCTION`-Beleg (Zutaten raus zum Ø-Preis, Rezeptartikel rein; `valueFromConsumed` = Summe der abgebuchten Zutatenwerte). Beim Verzehr löst `matExpandForBooking` Rezeptpositionen auf: zuerst Vorrat (Modus B), Rest bzw. ohne Vorrat/außer Haus per Stückliste (Modus A). Storno eines Vorkochens ist nur möglich, solange die Portionen noch da sind.
- Verzeichnis: Lager-Tab → „Stamm“.
- Dublettenprüfung (`materials-dupes.js`, Button im Verzeichnis, rein lokal ohne KI): `mdProfile` zerlegt den Namen in Kernwörter (Umlaute, Singular/Plural, DE/EN-Wörterbuch `MD_SYN`), Marken (`MD_BRANDS_DEFAULT` + `state.settings.matBrands`) und Merkmale (Fettstufe, gekocht/getrocknet, light …). Kandidat = gleicher Kern + gleiche Merkmale; verschiedene Marken oder EANs sind nie Dubletten. „Kein Duplikat“ liegt in `state.settings.matDupeIgnore` (Paar-Schlüssel aus beiden IDs). `mdMerge(keepId, dropId)`: Backup `pre-merge`, Name des Verlierers wird Alias, `materialId`-Verweise (Stückliste, Belege, Log) werden umgehängt, Tombstone per `markDeletedId`; haben beide Lagerartikel Bestand, bucht `mdMerge` ihn per `INV_ADJUSTMENT`-Beleg (Abgang alt, Zugang neu zum übertragenen Wert → neuer Ø-Preis) um; der alte Lagerartikel bleibt ohne Bestand liegen (Verlauf). Abgelehnt nur bei verschiedener Einheit (g/ml) oder EAN.
- Rezept-Prüfung (`materials-check.js`, Button im Verzeichnis neben der Dublettenprüfung, lokal ohne KI): `mcFindGaps` listet Zutaten bestehender Rezepte ohne RAW-Stammsatz bzw. (bei aktiver Warenwirtschaft) ohne Lagerartikel – Zuordnung wie `resolveOrCreateMaterial` (EAN → Name → Alias, kein Fuzzy). `mcCreate` legt per `resolveOrCreateMaterial`/`invEnsureDirectItem` an (je Zutat oder „Alle anlegen“), überschreibt nichts und bucht keinen Bestand.
- Relationaler Spiegel (Phase 3b, `materials-sync.js`): einseitig State → Supabase (`materials`, `bom_items`, `material_documents`, `material_document_items`), nie zurückgelesen; Geräte-Sync läuft weiter über den JSON-Blob. Tenant = Spalte `sync_key` (RLS per Header `x-sync-key`), Upsert `on_conflict=sync_key,id`. Zeilen werden aus dem State abgeleitet (`matMirrorBuildRows`, alte Belege mit deterministischen v5-IDs), per Hash-Diff (geräte-lokal in IndexedDB `fuel_and_flow_mirror`) nur bei Änderung gesendet; Reihenfolge Eltern vor Kindern, entfernte Materialien per Soft-Delete (`deleted_at`). Schalter geräte-lokal, Standard aus; Tabellen-SQL (`MIRROR_SQL`) einmalig im Supabase-SQL-Editor ausführen (Karte im Food-Zahnrad).
- Reporting (Lager-Tab → „Reporting“, `invRenderReport` in `lager.js`): eine Seite mit vier Ansichten (`invRepView`): **Verbrauch** (je Tag mit kcal/Makros/Kosten, Top-Zutaten), **Bestand** (Lagerwert je Artikel mit Reichweite, kritische Bestände, Ladenhüter, Lagerwert im Verlauf), **Zu/Abgang** (Wochen/Monate, Wert/Menge, Einkauf-vs.-Verbrauch-Bilanz je Artikel, Verderb), **Rezepte** (Kosten je Rezept/100 g aus der Stückliste via `matCalc`, Vergleich mit dem letzten Vorkochen). Die Karten kommen aus `materials-report.js` (`matRepSections`, reine Funktionen `matRep*` über `materialDocuments`/`inventory`, offline): Verbrauch = `GI_CONSUMPTION` + `DIRECT_CONSUMPTION` ohne stornierte Belege, `PRODUCTION` zählt nicht; in der Bilanz (`matRepPurchaseVsUse`) zählen Vorkoch-Zutaten als Verbrauch, Rezeptvorräte (`rec-…`) und Anfangsbestand nicht. Ältere Belege ohne Snapshot: Kosten über `totalValue`, Nährwerte fehlen.
- Näherungspreise (`materials-prices.js`): `matPriceFillRun()` (Button in Reporting → Rezepte) sucht für RAW-Zutaten aus Stücklisten ohne Preis (`matPriceMissing`) einen Preis: Open Prices per Barcode, sonst typischer Supermarkt-Preis per KI (`invTypicalPricesBatch`, braucht Gemini-Key; keine Live-Websuche) und speichert ihn am Material (`estPricePer100`, `estPriceSrc`, `estPriceAt`, je 100 g/ml). `matCalc` nutzt ihn nur als letzte Stufe (Ø-Preis → `movingAvgPrice` → eigener Bon → Näherung) und meldet `estimated[]`; `matSyncStock` löscht ihn, sobald ein echter Preis existiert (Bon, Zugang mit Preis, Bewertung). Bestände, Belege und Verbrauchskosten ändern sich nie dadurch; nur Rezeptkosten und Stamm-Anzeige („≈“).

## Barcode-Scanner & Non-Food (`app.js` Scanner-Abschnitt, `nonfood.js`)
- Scanner: nativer `BarcodeDetector` (Chrome/Android), sonst ZXing (`@zxing/library@0.21.3` per jsDelivr, erst bei Bedarf nachgeladen, im Service Worker als CDN-Asset). Ein Code zählt nur mit gültiger Prüfziffer (`eanIsValid`) und zwei gleichen Lesungen in Folge.
- Lookup `lookupBarcodeProduct`: eigener Materialstamm (EAN, vollständige Einträge gelten sofort/offline) → Open Food Facts → Open Beauty Facts → Open Products Facts (parallel, je EAN-Variante `eanVariants`: UPC-A ↔ EAN-13 mit führender Null). Nicht-Lebensmittel stehen in OFF nur mit `status 0` („different product type“) und kommen aus Beauty/Products Facts. kJ-only-Nährwerte werden zu kcal umgerechnet; „unvollständig“ = kein Name bzw. (bei Food) gar keine `*_100g`-Nährwerte.
- Nicht gefunden / unvollständig → Karte `#scannerManualCard` (`scannerManualOpen/Apply`): Name, Art (Lebensmittel/Non-Food), Einheit, Inhalt, Nährwerte. Das Ergebnis wird beim Bestätigen per `scannedRememberLocal` im Materialstamm gemerkt (EAN → nächster Scan trifft lokal).
- Non-Food: `inventory[key].nonFood = true` (+ `materials[].nonFood`), Kategorie „Haushalt & Hygiene“, keine Nährwerte-Schätzung/-Suche, nur Lagerbuchung (kein Daily Log), Belege nur aus Non-Food-Artikeln zählen nicht im Ernährungs-Reporting (`nfIsNonFoodDoc` in `matRepConsumptionDocs`). Beim Zugang nie auf ein Lebensmittel mit ähnlichem Namen buchen.
- Auto-Verbrauch: `inventory[key].habitUse = { habitId, amount }` (g/ml je Abhaken eines positiven eigenen Habits). `nfSyncHabit(habitId, datum)` wird aus `cycleCustomHabitDay`, dem KI-Tagesimport und dem Coach-Tool `set_routine` aufgerufen und bucht/storniert idempotent `GI_CONSUMPTION` (Referenz `habit_<habitId>_<foodId>_<datum>`). Habit „Duschen“ (`ch_shower`) legt `nfCreateShowerHabit` auf der Artikelseite an.
