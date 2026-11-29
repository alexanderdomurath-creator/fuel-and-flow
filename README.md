# Fuel & Flow — Kurz-Handbuch für Tester

**Fuel & Flow** ist eine schlanke, offline-fähige Web-App (PWA) für **Ernährung, Rezepte, Einkaufsliste, Training und Habits** – konzipiert fürs Smartphone (Dark & Bright Mode, Deutsch/Spanisch, aufgeräumtes Design mit kompakten `i`-Info-Buttons).

![Fuel & Flow App-Übersicht](docs/app-overview.svg)

---

## Auf einen Blick: Was alles geht

| Bereich | Kurz erklärt |
| :--- | :--- |
| **Heute (Dashboard)** | Dynamischer Tagesbedarf (Grundumsatz + Sportbonus, Berechnung hinter dem `i`-Button), Kalorien-/Makro-Bilanz (Mahlzeiten antippen für Details), **Restbudget-Matcher**, **Wochen-Rückblick**, **Wasser-Widget** (`+250/+500/+750 ml` + Gläser-Übersicht hinter `i`), **Gewicht & Körperwerte** (inkl. FitDays CSV-Import) und **Schnell-Check** für tägliche Habits. |
| **+ Mahlzeit (Schnell-Tab)** | Der Dialog öffnet direkt im Tab **Schnell**: **„Gestern übernehmen“** (einzelne Einträge von gestern per `+ Loggen` oder **alle auf einmal**), **Top-Mahlzeiten** (deine häufigsten Einträge der letzten 60 Tage mit `3×`-Zähler) und **Schnellerfassung** – ideal für wiederkehrende Routinen wie Frühstück oder Post-Workout-Shake. Daneben die Tabs **Rezepte** (inkl. `½×`-Portion) und **Manuell**, plus **Barcode-Scan** und **KI-Analyse** direkt im Dialog-Kopf. |
| **Restbudget-Matcher** | Offline-Vorschläge, welche Rezepte oder Snacks (mit Portionsfaktor und Kombi-Tipp) in dein **noch offenes Kalorien-/Protein-Budget** passen – filterbar nach *Alle / Rezepte / Snacks*, 1-Tap-Loggen. |
| **Wochen-Rückblick** | Karte auf dem Dashboard mit den **letzten 7 Tagen**: Ø Kalorien vs. Ziel, Wasser, Gewichtstrend und Routinen-Quote; **Details** öffnet den vollen Rückblick. |
| **Profil & Ziele** | Eigene Kalorien- und Makro-Ziele mit **Live-Vorschau nach Mifflin-St-Jeor**. |
| **Sprach-Quick-Log** | Schwebender **Mikrofon-Button unten rechts**: Mahlzeiten oder Habits frei einsprechen (z. B. *„250g Skyr mit Banane gegessen“*) – wird automatisch strukturiert geloggt. |
| **Food & Rezepte** | **KI-Foto-Analyse** (Foto hängt automatisch am gespeicherten Rezept), **Schnellerfassung** mit modernem **Barcode-Scanner** (großes Suchfeld, Taschenlampe & automatische **Liter-Presets** wie `0,33 L` / `0,5 L` bei Getränken) und optionaler **Ernährungsplan** (über das Zahnrad oben rechts einblendbar). |
| **Rezept-Detailseite** | Eigene Detailansicht mit **Ankerleiste** (Übersicht · Fotos · Zutaten · Zubereitung), **Portions-Skalierer** (`0,5×`–`4×`), Bewertung, Tags, eigenen Fotos und dem **KI-Rezept-Assistenten per Sprache** (fragen z. B. *„Passt Avocado dazu?“*, Vorschläge auswählen & direkt inkl. angepasster Zubereitung übernehmen). |
| **Einkaufsliste** | Vollbild im **Bring!-Stil** mit quadratischen Kacheln, **Supermarkt-Abteilungen**, **Mengen-Zwischenfenster** (`g` / `Stk.`) und **„Zuletzt gekauft“** zum 1-Klick-Nachlegen. |
| **Sport & Training** | **Training starten** als 3-Kachel-Raster, **Trainings-Wochenziel (1–7×) mit Streak**, Aktivitäten **Joggen & Fußball** (Distanz/Pace/Dauer; **adidas-Running-Import** per `.gpx`/`.json`, auch mehrere Dateien gleichzeitig), **Live-PRs** („Neuer PR bei …“ direkt nach dem Satz), **Muskel-Regeneration** (Recovery-Ansicht der Muskelfokus-Grafik), **Abschluss-Karte** nach dem Workout, Live-Training mit **großer Fokus-Eingabe** (letzte Werte als Standard, keine störende `0`), **Supersatz-Pausentimer** (`3:30` nach 2 Übungen, umschaltbar auf Einzelmodus), **Drag-&-Drop-Sortierung**, **Sprachdiktat**, **RepCount CSV-Import** sowie eigenen **Übungs-Detailseiten** mit **Muskelfokus-Grafik**, PRs, Notizen & Fotos. |
| **Ankerleiste (SAP-Fiori-Stil)** | Mitlaufende Sprungleiste (z. B. Sport: *Start · Wochenziel · Leistungen · Übungen · Muskel-Fokus · Fortschritt · Verlauf*; Dashboard und Rezept-Detail analog) – Antippen scrollt zum Abschnitt, der aktive Bereich wird beim Scrollen hervorgehoben. |
| **Habits** | **30-Tage-Heatmap** (Antippen schaltet Grün / Rot / Gelb), anpassbare & eigene Habits und automatische Korrelations-Insights. |

---

## Architektur im Schnelldurchlauf

```mermaid
flowchart LR
    U["📱 Browser / PWA (Handy)"] --> L["💾 Lokal (localStorage)\nSofort & offline nutzbar"]
    U -.->|optional| S["☁️ Supabase Cloud-Sync\nSync-Key unter Backup"]
    U -.->|optional| G["✨ Gemini KI\nFoto · Sprache · Rezept-Assistent"]
    U -.-> B["📷 Open Food Facts\nBarcode- & Produktsuche"]
```

---

## Gut zu wissen (Was optional ist / Grenzen)

- **Sofort startklar ohne Login:** Alle Daten bleiben lokal im Browser. Für Geräte-Sync genügt ein eigener Sync-Key unter **Backup** (oben rechts).
- **Als App auf dem Homescreen:** Im Handy-Browser *„Zum Startbildschirm hinzufügen“* wählen – startet danach im Vollbild wie eine native App.
- **KI-Features optional:** Foto-Scan, KI-Rezept-Assistent und KI-Wochenplan nutzen deinen eigenen **Gemini API Key** (einmalig im jeweiligen KI-Dialog hinterlegen; dort erklärt die aufklappbare **Anleitung „Wie bekomme ich einen kostenlosen Gemini API-Key?“** den Weg über Google AI Studio). Alles andere (Tracking, Rezepte, Barcode-Scanner, Einkaufsliste, Sport-Logger inkl. Offline-Diktat-Parser & Habits) funktioniert komplett ohne Key.
- **Was bewusst nicht enthalten ist:** Kein direkter Live-Sync mit Apple Health / Google Fit / Garmin (Körperwerte per FitDays-CSV, Workouts per RepCount-CSV, Läufe per adidas-Running-GPX/JSON importierbar) und kein zentrales Benutzerkonto.
