# Prozessanleitung: Von der Bonerfassung in ember bis zur Überleitung nach Stash

Diese Anleitung beschreibt den End-to-End-Ablauf von der Erfassung eines Kassenbons oder digitalen Belegs in **ember** über die interne Material- und Bestandsverbuchung bis zur Überleitung, Verrechnung (`1900`) und dem Bankabgleich im Hauptbuch von **Stash** (doppelte Buchführung auf Supabase-Basis).

---

## 1. Überblick & End-to-End-Datenfluss

```mermaid
flowchart LR
    A["1. Bonerfassung in ember<br/>Foto / PDF / Auswärtsmodus"] --> B["2. Interne Belegbuchung<br/>postMaterialDocument()"]
    B --> B1["GR_PURCHASE<br/>Lagerbestand (STOCK)"]
    B --> B2["DIRECT_CONSUMPTION<br/>Direktverzehr (noStock)"]
    B --> C["3. Finance-Link<br/>rpc/fin_post_document"]
    C --> D["Stash Hauptbuch<br/>Soll Aufwand/1400/1320 · Haben 1900<br/>Status: open"]
    D --> E["4. Bank-Import / Ausgleich<br/>findMatchingEmberReceipt()"]
    E --> F["Ausgleichsbuchung<br/>Soll 1900 · Haben Bank<br/>Status: cleared"]
```

**Grundprinzip:**
- **ember** führt das operative Mengen- und Bestandsbuch (`state.inventory`, `state.materialDocuments`, `state.purchases`) sowie Nährwerte und Verbrauchsdaten.
- **Stash** führt das finanzielle Hauptbuch (`fin_documents`, `fin_document_items`) nach den Regeln der doppelten Buchführung (`Soll = Haben`).
- Das Verrechnungskonto **`1900` (Verrechnung Ember)** bildet die Brücke zwischen dem Zeitpunkt des Einkaufs (Bonerfassung) und der späteren Kontoabbuchung (Bank-CSV-Import).
- **Verbrauchsbelege (`GI_CONSUMPTION`, `DIRECT_CONSUMPTION`)** bleiben ausschließlich intern in ember (`finStatus = 'internal_only'`) und werden durch `flPostConsumptionDocs()` explizit **nicht** an Stash übertragen. In Stash gebucht werden ausschließlich Einkaufs-/Kassenbon-Belege (`state.purchases`).

---

## 2. Schritt-für-Schritt-Prozess

### Schritt 1: Bonerfassung in ember (`inventory.js`, `dms.js`)

1. **Beleg hochladen:** Im Warenwirtschafts-/Einkaufsbereich von ember wird ein Kassenbon per **Kamera-Foto**, **Galerie-Bild** oder als **PDF-Dokument** (`BL-10`, z. B. eBon, E-Rechnung, Lieferdienst) hochgeladen.
2. **KI-Erkennung & Klassifizierung:**
   - Die KI liest Händler, Datum, Gesamtbetrag und Einzelpositionen aus.
   - Bekannte Bon-Texte werden über `state.receiptAliases` automatisch wiedererkannt.
   - Jede Position erhält einen **`consumptionType`**:
     - `STOCK`: Vorratsware für das Lager zu Hause (z. B. Haferflocken, Öl).
     - `DIRECT_FOOD`: Sofortverzehr / Außer-Haus (z. B. Restaurant, Bäcker, Coffee to go). Bei aktivem **Auswärtsmodus (`awayMode=true`)** (`BL-12`) oder bei Gastro-/Bäckerei-Händlern werden Speisen und Getränke automatisch als `DIRECT_FOOD` klassifiziert.
     - `NON_FOOD`: Haushalt, Drogerie, Sonstiges oder Pfand.
   - **Kalorienschätzung (`BL-13`):** Für `DIRECT_FOOD`-Positionen ohne hinterlegte Stammdaten schätzt die KI `nutritionEstimate` (kcal, Protein, Kohlenhydrate, Fett) direkt aus den Bon-Angaben.
   - **Account-Tag (`accountTag`):** Jede Position erhält ein Kontierungs-Tag (z. B. `FOOD_STOCK`, `SUPPLEMENT_STOCK`, `DIRECT_FOOD`, `DEPOSIT` für Pfand/Leergut, `FUEL`, `SPORT_GEAR`, `SPORT_EVENT`, `MEDICAL_DIAGNOSTIC`, `OTHER`).
3. **Originalbeleg archivieren (DMS, `dms.js`, `BL-49`):**
   - Bei aktiviertem `autoArchive` wird der Originalbeleg (Foto/PDF) in Supabase Storage (Bucket `dms-receipts`) oder an einen externen DMS-Endpunkt hochgeladen.
   - Im `state` wird nur eine kompakte `dmsRef` gespeichert (offline gepuffert in IndexedDB `fuel_and_flow_dms_queue`).

---

### Schritt 2: Interne Verbuchung in ember (`inventory.js`, `belege.js`)

Beim Bestätigen des Bon-Entwurfs greift das **Belegprinzip** über die zentrale Buchungs-Engine `postMaterialDocument()` (zweistufiges Alles-oder-Nichts-Verfahren):

1. **Vorratsware (`STOCK`) → `GR_PURCHASE`:**
   - Alle `STOCK`-Positionen werden in **einem** Wareneingangsbeleg (`GR_PURCHASE`) mit der gemeinsamen `referenceId` (`pur_<timestamp>_<rand>`) gebucht.
   - Der Bestand in `state.inventory` erhöht sich, und der gleitende Durchschnittspreis (`avgPricePer100g`) wird neu berechnet.
2. **Direktverzehr (`DIRECT_FOOD`) → `DIRECT_CONSUMPTION`:**
   - Alle `DIRECT_FOOD`-Positionen (abzüglich eines eventuellen Gästeanteils `guestPct`) werden in einem zweiten Beleg (`DIRECT_CONSUMPTION`) mit derselben `referenceId` gebucht.
   - Diese Buchung ist **bestandsneutral** (`noStock: true`, `stockAfterGrams: null`) und erzeugt keinen Vorrat in `1400`.
   - Optional wandern die Nährwerte ins heutige Daily Log (`isToGo: true`, `skipHouseholdWaste: true` gemäß `BL-11`, damit kein Haushaltsmüll-Abzug erfolgt).
3. **Einkaufsarchiv:** Der vollständige Bon wird inklusive `header`, `splits` und Positionen in `state.purchases[]` gespeichert.

---

### Schritt 3: Überleitung nach Stash (`finance-link.js`, `finance-export.js`)

Im Dialog **Finanz-Export (Bons & Konto-Splits)** wird die Verbindung zu Stash hergestellt:

1. **Anmeldung:** Authentifizierung am selben Supabase-Konto wie Stash (`flLogin()`). Das Token wird ausschließlich geräte-lokal in `localStorage` (`fuel_flow_fin_session`) gespeichert – niemals im synchronisierten `state`.
2. **Konten- & Kontierungs-Mapping (`flSection`):**
   - ember lädt aktive Sachkonten (`fin_accounts`) und Kontierungsobjekte (`fin_cost_objects`) aus Stash.
   - Jedem `accountTag` wird ein Zielkonto zugeordnet (Vorschläge aus `FL_DEFAULT_MAP`):
     - `FOOD_STOCK` → `1400` (Vorräte / Amber Lagerbestand)
     - `DIRECT_FOOD` → `4510` (Essen)
     - `DEPOSIT` → `1320` (Pfandguthaben)
     - `OTHER` / sonstige Tags → frei wählbares Aufwandskonto (kein Sammelkonto)
   - Optional wird ein Standard-Kontierungsobjekt (Kostenstelle oder Innenauftrag `IA_*`) zugewiesen.
3. **Belegaufbau (`sfBuildExport` & `flBuildItems`):**
   - `sfBuildExport()` erzeugt je Bon einen `header` und `splits`.
   - `flBuildItems()` fasst die Splits nach `(account_id, cost_object_id, description)` zusammen, gleicht eventuelle Rundungsdifferenzen auf die größte Position aus und ergänzt die Gegenzeile auf **`1900`** (`amount: -total`). Die Summe aller Positionen eines Belegs ist damit immer exakt **`0,00 €`**.
4. **Buchung in Stash (`flPostAll()`):**
   - Je offenem Bon ruft ember die Supabase-RPC **`rpc/fin_post_document`** auf:
     - `p_source`: `'ember_receipt'`
     - `p_status`: `'open'`
     - `p_raw_hash`: `'ember:' + h.id` (Unique-Duplikatsperre in Stash; Fehlercode `23505` verknüpft bestehende Belege idempotent)
     - `p_items`: Soll-Positionen + Haben-Gegenzeile `1900`
   - Nach erfolgreicher Belegbuchung überträgt ember gebündelt:
     - Einzelpositionen (`flPostLinesBatch` → `fin_receipt_lines`),
     - DMS-Referenzen (`flSyncDmsBatch` → `fin_documents.dms_ref`),
     - CO₂-Emissionen (`co2SyncPurchases` → `carbon_ledger`, siehe Abschnitt 5).
   - Lokal am Einkauf speichert ember `finDocId`, `finPostedAt` und `finStatus = 'open'`.

---

### Schritt 4: Verrechnung (`1900`) & Bank-Abgleich in Stash (`importer.js`, `ledger.js`)

1. **Offener Zustand (`open`):**
   - Solange die Bankabbuchung noch nicht importiert wurde, steht der Bon in Stash auf `status = 'open'`.
   - Das Verrechnungskonto `1900` weist einen Haben-Saldo (negativen Betrag) in Höhe der noch nicht abgebuchten Bons aus.
   - In Stash ist dieser Posten in der **Offenen Postenliste** (`journalOpenItemsModal.js`, Kategorie `Ember 1900`) sichtbar; in ember erscheint das Badge **`Offen (1900)`** (nach > 14 Tagen als Warnung **`⚠ …T offen (1900)`**).
2. **Automatischer Abgleich beim Bank-CSV-Import (`importer.js`):**
   - Beim Import von Bankumsätzen lädt Stash alle offenen `ember_receipt`-Belege.
   - `findMatchingEmberReceipt(tx, candidates)` sucht zu jeder Abbuchung (`tx.amount < 0`) einen offenen Bon mit:
     - **Betragsdifferenz ≤ 0,05 €** (`Math.abs(doc.total_amount - absBank) <= 0.05`)
     - **Datumsdifferenz ≤ 4 Tage** (`Math.abs(txTime - docTime) <= 4 Tage`)
3. **Ausgleichsbuchung (`ledger.clearEmberReceiptWithBank`):**
   - Bei Treffer bucht Stash ein separates Clearing-Dokument (`source: 'bank_import'`, `status: 'cleared'`):
     - **Soll:** `1900` (Verrechnung Ember) `+Betrag`
     - **Haben:** Bankkonto (z. B. `1200`) `-Betrag`
   - Gleichzeitig wird der ursprüngliche Ember-Beleg auf **`status = 'cleared'`** gesetzt.
   - Das Aufwandskonto bzw. Bestandskonto (`1400`/`4510`/`1320`) wird **nicht** erneut bebucht – eine Doppelzählung in der GuV ist ausgeschlossen.
4. **Status-Rückmeldung in ember (`flSyncStatus`):**
   - Über **„↻ Stash“** im Einkaufsarchiv oder **„Status abgleichen“** im Finanz-Export holt ember den aktuellen Status aus `fin_documents` und aktualisiert das Badge auf **`✓ Ausgeglichen (Stash)`**.

---

## 3. Buchungs- & Kontierungslogik im Detail

### 3.1 Kontenrahmen & Sammelkonten-Regel

In Stash (`accountsView.js`, `invoices.js`, `finance-link.js`) gilt das Prinzip: **Sammelkonten dürfen nicht direkt bebucht werden.** Sammelkonten sind Konten, auf die mindestens ein Unterkonto per `parent_id` verweist (insbesondere `1000`, `1100`, `1300`, `1500`, `2000`, `2100`, `4300`, `4400`, `4500`, `4600`, `4700`).

| `accountTag` in ember | Zielkonto in Stash | Kontoklasse / Bedeutung | Hinweis |
| :--- | :--- | :--- | :--- |
| `FOOD_STOCK` | `1400` *(Vorschlag)* | Aktivkonto: *Vorräte (Amber Lagerbestand)* | In `accountsView.js` ohne Unterkonten angelegt; `flAccountsForTag('FOOD_STOCK')` lässt `1400` direkt zu. (Für Eingangsrechnungen in Stash ist `1400` hingegen gesperrt.) |
| `DIRECT_FOOD` | `4510` *(Vorschlag)* | Aufwandskonto: *Essen* (unter Sammelkonto `4500`) | Sofortiger Aufwand ohne Lagerzugang. |
| `DEPOSIT` | `1320` *(Vorschlag)* | Aktivkonto: *Pfandguthaben* (unter Sammelkonto `1300`) | `flAccountsForTag('DEPOSIT')` sperrt `1300` explizit; Buchung nur auf Unterkonto `1320` (oder Aufwand). |
| `OTHER` / weitere | z. B. `4610`–`4690`, `4410`, `4540`, `4630` | Aufwandskonten (`4xxx`, nicht `4500`) | Je nach Kategorie frei zuordenbar. |
| *(Gegenbuchung)* | `1900` | Verrechnung: *Verrechnung Ember* | Automatisch durch `flBuildItems()` im Haben (`-total`). |

### 3.2 Beispiel-Buchungssätze (Soll = Haben)

Angenommen ein Supermarkt-Bon über **25,25 €** enthält **20,00 €** Vorratsware, **5,00 €** To-Go-Snack (Direktverzehr) und **0,25 €** Pfand:

1. **Bei Überleitung aus ember nach Stash (`fin_post_document`, Status `open`):**
   - **Soll** `1400` (Vorräte): `+20,00 €`
   - **Soll** `4510` (Essen): `+5,00 €`
   - **Soll** `1320` (Pfandguthaben): `+0,25 €`
   - **Haben** `1900` (Verrechnung Ember): `-25,25 €` *(Summe = 0,00 €)*

2. **Beim Bank-CSV-Import in Stash (`clearEmberReceiptWithBank`, Status `cleared`):**
   - **Soll** `1900` (Verrechnung Ember): `+25,25 €`
   - **Haben** `1200` (Bank): `-25,25 €` *(Summe = 0,00 €)*

Damit ist Konto `1900` ausgeglichen (`0,00 €`), der Vorrat liegt auf `1400`, der Sofortverzehr ist Aufwand auf `4510`, und das Pfand steht als Forderung auf `1320`.

### 3.3 Kostenstellen & statistische Innenaufträge (`costObjects.js`, `flCostObjectFor`)

- **Standard-Zuordnung (`flCostObjectFor`):**
  - `DEPOSIT` und `DIRECT_FOOD` erhalten standardmäßig **kein** automatisches Kontierungsobjekt (bei `DIRECT_FOOD` wird `needsCostAssignment: true` gesetzt, sodass in Stash eine gezielte Nachkontierung – z. B. auf ein Event- oder Urlaubs-`IA_*` – angestoßen wird).
  - `FUEL` sucht automatisch nach einem aktiven Mobilitäts-/Auto-Kostenträger.
  - Übrige Tags (z. B. `FOOD_STOCK`) greifen auf den Standard-Kostenträger `1100-ALLTAG` zurück, sofern aktiv.
- **Hinweis im Bank-Import:** Wenn ein abgeglichener Ember-Bon Aufwandskonten ohne `cost_object_id` enthält, meldet der Stash-Importer dies über `stats.clearedEmberCoOpen` zur Nachkontierung.

---

## 4. Praxis-Sonderfälle & Troubleshooting

### Direktverzehr ohne Lageraufbau (`DIRECT_FOOD` / Auswärtsmodus)
- Im Restaurant, beim Bäcker oder im aktiven Auswärtsmodus (`BL-12`) werden Speisen/Getränke als `DIRECT_FOOD` gebucht.
- **Effekt in ember:** Es wird **kein** `GR_PURCHASE` erzeugt, sondern ein `DIRECT_CONSUMPTION`-Beleg (`noStock: true`). Das Lager (`1400`) bleibt unberührt.
- **Effekt in Stash:** Der Split `DIRECT_FOOD` bucht direkt auf das Aufwandskonto (z. B. `4510 Essen`), nicht auf `1400`.

### Eingeladene / Anteil für Dritte (`guestPct`)
- Bei `DIRECT_FOOD`-Positionen ohne Verknüpfung zu einem bestehenden Log-Eintrag kann ein Gästeanteil `guestPct` (0–100 %) gepflegt werden.
- **Effekt in ember:** Nur der eigene Anteil (`1 - guestPct/100`) geht ins Daily Log und in den internen Verbrauchsbeleg `DIRECT_CONSUMPTION`.
- **Effekt für Stash:** `sfDerive()` trennt den Gästeanteil automatisch in einen eigenen Split mit dem abgeleiteten `accountTag` **`GUEST`**, der im Finanz-Export z. B. auf ein Auslagen-/Forderungskonto (`1310`) oder Bewirtungskonto gemappt werden kann.

### Pfand & Leergut (`1320 Pfandguthaben`)
- Pfand-Auslagen (`+0,25 €`) und Leergut-Rückgaben (negative Beträge auf dem Bon) erhalten den Tag `DEPOSIT` und buchen in Stash auf **`1320`** (unter `1300`).
- **Wichtig:** Auf Konto `1300` selbst darf niemals direkt gebucht werden (`flAccountsForTag('DEPOSIT')` filtert `1300` heraus).
- Durch Rückgabe-Bons sinkt der Saldo auf `1320` wieder.

### Barzahlung statt Kartenzahlung (`1900` bleibt offen)
- Wurde ein Bon bar bezahlt, existiert keine Bankabbuchung im CSV-Import. Der Beleg bleibt in ember auf **`Offen (1900)`** (nach 14 Tagen Warnung).
- **Lösung:** In Stash über die Offene-Posten-Liste / manuelle Buchung einen Ausgleich **Soll `1900` / Haben Kasse (`1000` bzw. Unterkonto)** buchen und den Ember-Beleg als ausgeglichen markieren.

### Korrekturen & Storno statt Überschreiben
- **Grundsatz:** Gebuchte Belege werden weder in ember noch in Stash überschrieben oder hart gelöscht.
- **In ember:** Eine Korrektur eines Materialbelegs erfolgt über `invReverseDocument()` (`REVERSAL`-Beleg) oder `INV_ADJUSTMENT` (Inventur).
- **Löschen eines in Stash gebuchten Einkaufs:**
  1. `flOnPurchaseDeleted(p)` stellt den Beleg in die Warteschlange `state.settings.financeLink.pendingReversals`.
  2. Ist der Beleg in Stash noch **`open`**, storniert `flProcessReversals()` ihn automatisch via `rpc/fin_reverse_document` (Status wird `reversed`).
  3. Ist der Beleg in Stash bereits **`cleared`** (mit einem Bankumsatz ausgeglichen), **blockiert** ember das automatische Storno (`status: 'blocked'`), damit die Ausgleichsbuchung (`Soll 1900 / Haben Bank`) nicht verwaist. Die Bereinigung muss in diesem Fall direkt in Stash erfolgen (z. B. Umbuchung/Reclassifizierung über `reclassifyOrSplitDocument` oder Storno beider Belege).

---

## 5. Abgrenzung & aktueller Backlog-Stand

### Bereits umgesetzt (`DONE`)
- **`BL-41`:** Warenwirtschaft, Einkaufsarchiv, Bonscan, Materialbelege (`postMaterialDocument`) & Lager-Reporting.
- **`BL-10`:** PDF-Upload im Bonscan (eBons, E-Rechnungen, Lieferdienste).
- **`BL-08`, `BL-12`, `BL-13`, `BL-11`:** Bonscan für Direktverzehr, automatischer Auswärtsmodus in der Belegvorschau, KI-Kalorienschätzung aus Bon-Infos sowie Ausschluss von Hausmüll-/Verpackungsabzug bei To-Go/Direktverzehr.
- **`BL-06` & `BL-45`:** Direktverzehr- und Einkaufs-Überleitung nach Stash inkl. Finance-Link (`finance-link.js`) und Equipment-Assets (`FI-AA`).
- **`BL-04`:** Pfand-Unterkonto (`1320` unter Sammelkonto `1300`) statt Direktbuchung auf das Sammelkonto.
- **`BL-55`:** Ember-Verrechnung (`1900`), Offene-Posten-Liste und automatischer Abgleich im Bank-Import (`findMatchingEmberReceipt`).
- **`BL-49`:** DMS-Anbindung für Originalbelege (`dms.js` → Bucket `dms-receipts` + `dms_ref` an `fin_documents`).

### Noch offen / in Arbeit (`IN_PROGRESS`)
- **`BL-07`:** *DMS-Anbindung für Originalbelege* (in `forge-backlog-cleaned.json` als Dublette von `BL-49` markiert und archiviert; technischer Kern über `dms.js` bereits produktiv).
- **`BL-46`:** *CO₂-Ledger-Sync für Kassenbons & Tankquittungen, Kontierung & Korrekturvorschau* — `co2-ledger.js` und `co2SyncPurchases()` sind bereits in `flPostAll()` integriert (Voraussetzung: aktiver Finance-Link-Login, aktive `emission_factors` und `fin_cost_objects` in Stash), Feinschliff/Korrekturvorschau befindet sich noch in Arbeit.
- **`BL-61`:** *KI-gestützte Pfanderfassung per Foto (Soll `1320` / Haben `2000`)* — In Stash (`deposit.js`, `depositModal.js`) bereits angelegt, um einzelne Pfandflaschen ohne Kassenbon direkt per Foto auf `1320` zu erfassen; Gesamtticket noch `IN_PROGRESS`.
- **`BL-70`:** *Rückgängig-Funktion für offene Belege („Offene Snacks“)* — Betrifft die Verknüpfung/Rückgängigmachung von per Barcode-Scan vorerfassten Snacks im Dialog „Bon nacherfassen“ (`IN_PROGRESS`).

### Weitere Abgrenzung: Monatsabschluss `1400` in Stash
- Im Stash-Abschlussassistenten (`closingSteps/stepInventory1400.js`) wird beim Periodenabschluss der Buchbestand auf Konto **`1400`** gegen den Materialspiegel aus ember (`materials`) per Stichprobe abgeglichen. Voraussetzung dafür ist der aktivierte relationale Material-Spiegel (`materials-sync.js`).
