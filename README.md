# Fuel & Flow — Kurz-Handbuch für Tester

**Fuel & Flow** ist eine schlanke, offline-fähige Web-App (PWA) für **Ernährung, Rezepte, Einkaufsliste, Kraft-/Ausdauertraining und Habits** – optimiert fürs Smartphone (inkl. Bright & Dark Mode, Deutsch/Spanisch).

---

## Überblick auf einen Blick

```mermaid
flowchart LR
    U["📱 Fuel & Flow (PWA)"]
    U --> H["📊 Heute\nKalorien · Makros · Wasser\nGewicht & Körperwerte"]
    U --> F["🍽️ Food\nRezepte · Snacks · KI-Plan\n🛒 Bring!-Einkaufsliste"]
    U --> S["🏋️ Sport\nLive-Training · Supersätze\nÜbungen & Muskelfokus"]
    U --> B["⚡ Habits\n30-Tage-Heatmap\nRoutinen & Insights"]
    U -.-> C["☁️ Optional:\nSupabase Cloud-Sync\n& Gemini KI (Sprache/Foto)"]
```

---

## Was alles funktioniert

| Bereich | Highlights zum Ausprobieren |
| :--- | :--- |
| **📊 Heute (Dashboard)** | Dynamischer Tagesbedarf (BMR + Sportbonus), Kalorien-/Makro-Bilanz, interaktives **💧 Wasser-Widget** (Gläser & Schnellbuttons), **Gewicht & Körperwerte** (inkl. FitDays CSV-Import & Verlaufsgrafik) und **Schnell-Check** für tägliche Habits. |
| **🎙️ Sprach-Quick-Log** | Schwebender **Mikrofon-Button unten rechts**: Mahlzeiten oder Habits einfach einsprechen (z. B. *„250g Skyr mit Banane gegessen“*) – wird automatisch strukturiert und geloggt. |
| **🍽️ Food & Rezepte** | **Schnelle Snacks** (inkl. Barcode-Scanner), **KI-Foto-Analyse** (Foto wird beim Speichern direkt ans Rezept gehängt), **KI-Tages-/Wochenplan** per Sprache/Text. Jedes Rezept hat eine eigene **Detailseite** mit **SAP-Fiori-Ankerleiste**, **Portions-Skalierer** (`0,5×`–`4×`), Bewertung (`★`), Tags, Gegessen-Zähler und bis zu **6 eigenen Fotos**. |
| **🛒 Einkaufsliste** | Vollbild im **Bring!-Stil** mit quadratischen Kacheln, automatischen **Lebensmittel-Icons**, **Supermarkt-Abteilungen**, **Mengen-Zwischenfenster** (`g` / `Stk.`) und **„Zuletzt gekauft“** zum 1-Klick-Wiederhinzufügen. |
| **🏋️ Sport & Training** | Live-Training mit Stoppuhr, **großer Fokus-Eingabe** für Gewicht & Wdh. (mit letzten Werten als Default), **Drag-&-Drop-Sortierung** (Griff oben rechts), **Übungs-Übersicht** im Trainingskopf, **Sprachdiktat** für Sätze/Übungen, **Auto-Pausen-Timer** (**Normal** & **Supersatz** mit `3:30` Standardpause) sowie **RepCount CSV-Import**. Jede Übung hat eine eigene **Detailseite** mit **Muskelfokus-Abbildung**, PRs, Notizen & Fotos. |
| **⚡ Habits** | 30-Tage-Heatmap (Antippen wechselt Grün / Rot / Gelb), anpassbare & eigene Habits (positiv oder Verzicht) und automatische Korrelations-Insights. |
| **⚙️ Komfort & Sync** | **☀️ Bright Mode / 🌙 Dark Mode** oben rechts, **DE/ES**-Umschalter, Smartphone-Zurück-Button auf allen Detailseiten & Einkaufsliste, Offline-Warteschlange und optionaler **Supabase Cloud-Sync** + JSON/Excel-Backup. |

---

## Gut zu wissen (Was optional ist / Grenzen)

- **Kein Account nötig:** Alle Daten liegen sofort lokal im Browser (`localStorage`). Für Geräte-Sync genügt ein eigener Sync-Key unter **Backup**.
- **KI-Funktionen optional:** Foto-Analyse, KI-Essensplan und komplexes Sprachdiktat nutzen deinen eigenen **Gemini API Key** (einmalig unter *Food → KI-Analyse* hinterlegen). Alles andere (inkl. Barcode-Scanner, Einkaufsliste, Trainings-Logger & Offline-Textparser) funktioniert komplett ohne Key.
- **Als App installieren:** Im Handy-Browser über *„Zum Startbildschirm hinzufügen“* installieren – danach startet Fuel & Flow im Vollbild wie eine native App.
- **Keine automatische Wearable-Anbindung:** Apple Health / Google Fit / Garmin werden nicht live ausgelesen; Körperwerte lassen sich per FitDays-CSV oder Schnellpflege importieren, Workouts per RepCount-CSV.
