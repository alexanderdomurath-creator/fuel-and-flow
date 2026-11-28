# Fuel & Flow — Kurz-Handbuch für Tester

**Fuel & Flow** ist eine schlanke, offline-fähige Web-App (PWA) für **Ernährung, Rezepte, Einkaufsliste, Training und Habits** – konzipiert fürs Smartphone (Dark & Bright Mode, Deutsch/Spanisch, aufgeräumtes Design mit kompakten `i`-Info-Buttons).

![Fuel & Flow App-Übersicht](docs/app-overview.svg)

---

## Auf einen Blick: Was alles geht

| Bereich | Kurz erklärt |
| :--- | :--- |
| **Heute (Dashboard)** | Dynamischer Tagesbedarf (Grundumsatz + Sportbonus, Berechnung hinter dem `i`-Button), Kalorien-/Makro-Bilanz, **Wasser-Widget** (`+250/+500/+750 ml` + Gläser-Übersicht hinter `i`), **Gewicht & Körperwerte** (inkl. FitDays CSV-Import) und **Schnell-Check** für tägliche Habits. |
| **Sprach-Quick-Log** | Schwebender **Mikrofon-Button unten rechts**: Mahlzeiten oder Habits frei einsprechen (z. B. *„250g Skyr mit Banane gegessen“*) – wird automatisch strukturiert geloggt. |
| **Food & Rezepte** | **KI-Foto-Analyse** (Foto hängt automatisch am gespeicherten Rezept), **Schnelle Snacks** mit modernem **Barcode-Scanner** (großes Suchfeld, Taschenlampe & automatische **Liter-Presets** wie `0,33 L` / `0,5 L` bei Getränken) und optionaler **Ernährungsplan** (über das Zahnrad oben rechts einblendbar). |
| **Rezept-Detailseite** | Eigene Detailansicht mit **Ankerleiste** (Übersicht · Fotos · Zutaten · Zubereitung), **Portions-Skalierer** (`0,5×`–`4×`), Bewertung, Tags, eigenen Fotos und dem **KI-Rezept-Assistenten per Sprache** (fragen z. B. *„Passt Avocado dazu?“*, Vorschläge auswählen & direkt inkl. angepasster Zubereitung übernehmen). |
| **Einkaufsliste** | Vollbild im **Bring!-Stil** mit quadratischen Kacheln, **Supermarkt-Abteilungen**, **Mengen-Zwischenfenster** (`g` / `Stk.`) und **„Zuletzt gekauft“** zum 1-Klick-Nachlegen. |
| **Sport & Training** | Live-Training mit **großer Fokus-Eingabe** (letzte Werte als Standard, keine störende `0`), **Supersatz-Pausentimer** (`3:30` nach 2 Übungen, umschaltbar auf Einzelmodus), **Drag-&-Drop-Sortierung**, **Sprachdiktat**, **RepCount CSV-Import** sowie eigenen **Übungs-Detailseiten** mit **Muskelfokus-Grafik**, PRs, Notizen & Fotos. |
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
- **KI-Features optional:** Foto-Scan, KI-Rezept-Assistent und KI-Wochenplan nutzen deinen eigenen **Gemini API Key** (einmalig im jeweiligen KI-Dialog hinterlegen). Alles andere (Tracking, Rezepte, Barcode-Scanner, Einkaufsliste, Sport-Logger inkl. Offline-Diktat-Parser & Habits) funktioniert komplett ohne Key.
- **Was bewusst nicht enthalten ist:** Kein direkter Live-Sync mit Apple Health / Google Fit / Garmin (Körperwerte per FitDays-CSV, Workouts per RepCount-CSV importierbar) und kein zentrales Benutzerkonto.
