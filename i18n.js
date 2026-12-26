/* Ember i18n — Central Multilingual System (de / en)
 * Vanilla JS, zero dependencies, offline-ready.
 * Loaded BEFORE app.js in index.html.
 */
(function (global) {
  'use strict';

  const SUPPORTED_LANGS = ['de', 'en'];
  const DEFAULT_LANG = 'de';
  let currentLang = DEFAULT_LANG;
  let isApplying = false;

  // ---------- STRUCTURED KEY DICTIONARIES (de / en) ----------
  const I18N_DICTS = {
    de: {
      // Meta & Shell
      'app.title': 'Ember — Kalorien, Rezepte & Habits',
      'app.brand': 'Ember',
      'app.brandTitle': 'Ember — Startseite',
      'app.brandAria': 'Ember Startseite',
      'common.back': 'Zurück',
      'common.close': 'Schließen',
      'common.cancel': 'Abbrechen',
      'common.save': 'Speichern',
      'common.done': 'Fertig',
      'common.delete': 'Löschen',
      'common.edit': 'Bearbeiten',
      'common.add': 'Hinzufügen',
      'common.search': 'Suchen',
      'common.confirm': 'Bestätigen',
      'common.yes': 'Ja',
      'common.no': 'Nein',
      'common.open': 'Offen',
      'common.all': 'Alle',
      'common.today': 'Heute',
      'common.yesterday': 'Gestern',
      'common.tomorrow': 'Morgen',
      'common.copy': 'Kopie',
      'common.version': 'Version',
      'common.loading': 'Lädt…',
      'common.offline': 'Offline',
      'common.error': 'Fehler',
      'common.scrollTop': 'Nach oben',
      'common.scrollTopAria': 'Nach oben scrollen',

      // Sync Banner & Header
      'sync.noKeyWarn': 'Kein Sync-Key hinterlegt – neue Daten werden nicht gesichert.',
      'sync.loginBtn': 'Mit Sync-Key anmelden',
      'sync.howToBackup': 'Wie sichere ich meine Daten?',
      'header.versionCheckTitle': 'Versionsstatus prüfen',
      'header.versionAria': 'Versionsstatus',
      'header.remindersTitle': 'Erinnerungen & Hinweise',
      'header.remindersAria': 'Erinnerungen öffnen',
      'header.modulesTitle': 'Module & Ansicht',
      'header.modulesAria': 'Module und Ansicht öffnen',
      'header.menu.profile': 'Mein Profil',
      'header.menu.backup': 'Backup & Sync',
      'header.menu.backupTitle': 'Daten sichern / wiederherstellen',
      'header.menu.syncInfo': 'Wie sichere ich meine Daten?',
      'header.menu.modules': 'Module & Ansicht',
      'header.menu.headerPins': 'Header-Schnellzugriffe',
      'header.menu.theme': 'Hell / Dunkel',
      'header.menu.themeTitle': 'Bright Mode / Dark Mode wechseln',
      'header.menu.language': 'Sprache / Language',
      'header.menu.languageTitle': 'Sprache wechseln / Switch language',
      'header.menu.version': 'Version',
      'demo.bannerAria': 'Demo-Modus',
      'anchor.aria': 'Abschnittsnavigation',

      // Rest Bar
      'rest.title': 'Pause',
      'rest.pip': 'PiP',
      'rest.pipAria': 'PiP-Timer öffnen',
      'rest.minus30Aria': '30 Sekunden weniger',
      'rest.plus30Aria': '30 Sekunden mehr',
      'rest.skip': 'Skip',
      'rest.skipAria': 'Pause überspringen',
      'rest.dismiss': 'Alarm aus',
      'rest.dismissAria': 'Alarm aus',

      // Barcode Modal
      'barcode.title': 'Barcode-Scanner',
      'barcode.rescan': 'Neu scannen',
      'barcode.torchTitle': 'Licht umschalten',
      'barcode.torchAria': 'Licht umschalten',
      'barcode.startingCam': 'Kamera wird gestartet…',
      'barcode.inputPlaceholder': 'EAN-Code manuell eingeben…',
      'barcode.searchBtn': 'Suchen',
      'barcode.amountInGrams': 'Menge in Gramm',
      'barcode.amountInMl': 'Menge in ml',
      'barcode.confirmTitle': 'Menge bestätigen',
      'barcode.confirmAria': 'Bestätigen',
      'barcode.saveFavoriteHtml': 'Als <strong class="text-white">Schnellzugriff-Favorit</strong> speichern (inkl. Portion &amp; Nutri-Score)',
      'barcode.addToRecipe': 'Ins Rezept übernehmen',
      'barcode.addToSnack': '+ Als Snack speichern',
      'barcode.addToDirect': 'Gegessen · loggen (Bon folgt)',
      'barcode.addToStock': 'Zum Lagerbestand',
      'barcode.addToLog': '+ Ins Tages-Log',

      // Language & Profile
      'lang.sectionTitle': 'Sprache / Language',
      'lang.label': 'App-Sprache',
      'lang.hint': 'Ändert sofort alle Texte, Menüs, Buttons sowie Datums- und Zahlenformate. Eigene Rezepte, Habits und Notizen bleiben unverändert.',
      'lang.de': 'Deutsch',
      'lang.en': 'English',
      'lang.switchedToDe': '🇩🇪 Sprache auf Deutsch gewechselt',
      'lang.switchedToEn': '🇬🇧 Language switched to English',
      'profile.title': 'Mein Profil',
      'profile.saveBtn': '✓ Profil speichern',
      'profile.goalsLink': 'Kalorien- & Makroziele anpassen →',
      'profile.invalidWeight': 'Bitte ein gültiges Gewicht eingeben',
      'profile.photoZoom': 'Vergrößern',
      'profile.photoRemove': 'Foto entfernen',
      'profile.photoZoomTitle': 'Profilfoto vergrößern',
      'profile.noPhotoTitle': 'Kein Profilfoto hinterlegt',
      'profile.choosePhoto': 'Foto wählen',
      'profile.customizeNav': 'Tabs & Navigation anpassen',
      'profile.customizeNavHint': 'Bottom-Bar-Tabs, Reihenfolge & Module verwalten',
      'profile.displayName': 'Anzeigename (Begrüßung)',
      'profile.displayNamePlaceholder': 'z. B. Lukas',
      'profile.bodyData': 'Körperdaten',
      'profile.sexMale': 'Männlich',
      'profile.sexFemale': 'Weiblich',
      'profile.age': 'Alter (Jahre)',
      'profile.height': 'Größe (cm)',
      'profile.weightCurrent': 'Gewicht aktuell (kg)',
      'profile.activityFactor': 'Alltagsfaktor',
      'profile.weightNote': 'Ein neues Gewicht wird als heutiger Eintrag gespeichert.',
      'profile.goal': 'Ziel',
      'profile.targetWeight': 'Zielgewicht (kg, optional)',
      'profile.targetWeightPlaceholder': 'z. B. 72',
      'profile.goalHint': 'Abnehmen −500 kcal, Aufbauen +300 kcal gegenüber dem Tagesbedarf. Feintuning bleibt unter „Kalorien- & Makroziele“.',
      'profile.jobTitle': 'Beruf & Alltag',
      'profile.jobPlaceholder': 'Beruf (optional), z. B. Softwareentwickler',
      'profile.jobHint': 'Wie aktiv ist dein Arbeitsalltag? Das bestimmt den Alltagsfaktor für den Kalorienbedarf.',

      // Theme & Version Toasts
      'theme.toLight': '☀️ Bright Mode aktiviert',
      'theme.toDark': '🌙 Dark Mode aktiviert',
      'theme.switchToDark': 'In den Dark Mode wechseln',
      'theme.switchToLight': 'In den Bright Mode wechseln',
      'version.checking': 'Prüfe Version ({version})…',
      'version.current': 'Aktuellste Version geladen ({version}) — Tippen zum Prüfen',
      'version.offline': 'Offline / nicht prüfbar ({version}) — Tippen zum Prüfen',
      'version.toastCurrent': '✓ Aktuellste Version ({version})',
      'version.updateMsg': 'Es ist eine neuere Version ({remote}) verfügbar. Aktuell geladen: {current}.',
      'storage.full': '⚠️ Lokaler Speicher (localStorage) ist voll – Änderungen konnten nicht dauerhaft gespeichert werden!',
      'storage.failed': '⚠️ Lokales Speichern fehlgeschlagen: {msg}',
      'storage.errorShort': 'Speicherfehler – lokal nicht gesichert',
      'sync.offlineSaved': 'Offline · lokal gespeichert ({count} offen)',
      'recipe.newName': 'Neues Rezept',
      'recipe.copySuffix': ' (Kopie)',
      'recipe.noIngredients': '⚠️ Keine Zutaten eingegeben',
      'api.keySaved': '✓ Gemini API Key gespeichert',
      'pastDay.title': 'Vergangener Tag ({day})',
      'pastDay.message': 'Aktuell ist {day} ausgewählt. Möchtest du trotzdem auf diesem Tag speichern oder auf {today} wechseln?',
      'pastDay.keep': 'Auf {day} belassen',
      'pastDay.switchToday': 'Auf Heute wechseln & speichern',
      'pastDay.confirm': 'Du änderst einen zurückliegenden Tag ({day}). Wirklich fortfahren?',

      // Navigation Tabs
      'nav.home': 'Heute',
      'nav.food': 'Essen',
      'nav.sport': 'Sport',
      'nav.habits': 'Habits',
      'nav.body': 'Körper',
      'nav.lager': 'Lager',
      'nav.more': 'Mehr',
      'nav.recipes': 'Rezepte',
      'nav.plan': 'Plan',
      'nav.shopping': 'Einkauf',
      'nav.settings': 'Einstellungen',

      // Dashboard & Telemetry Header
      'dash.greeting': 'Hallo, {name}!',
      'dash.profileTooltip': 'Profil & Tab-Anpassung',
      'dash.profileAria': 'Profil und Tab-Anpassung öffnen',
      'dash.calBalanceTitle': 'Kalorien-Bilanz',
      'dash.refreshHealth': 'Health aktualisieren',
      'dash.toDailyBalance': 'Zur Tagesbilanz',
      'dash.openDailyBalance': 'Tagesbilanz öffnen',
      'dash.ringAria': 'Interaktiver Doppelkreis Kalorien-Bilanz',
      'dash.sparklineAria': 'Tatsächlich vs. Erwartet Tagesverlauf',
      'dash.closeDetailsAria': 'Details schließen',
      'dash.bmr': 'Grundbedarf',
      'dash.bmrColon': 'Grundbedarf:',
      'dash.totalBurn': 'Gesamtverbrauch',
      'dash.totalNeed': 'Gesamtbedarf',
      'dash.expectedNeed': 'Erwarteter Bedarf',
      'dash.activity': 'Aktivität',
      'dash.activityColon': 'Aktivität:',
      'dash.intake': 'Aufnahme',
      'dash.intakeColon': 'Aufnahme:',
      'dash.caloriesConsumed': 'Aufgenommene Kalorien',
      'dash.currentInline': '(aktuell {val} kcal)',
      'dash.currentInlineColon': '(aktuell: {val} kcal)',
      'dash.currentInlinePlain': '(aktuell {val})',
      'dash.currentShort': 'aktuell {val} kcal',
      'dash.coveredPct': '{pct}% gedeckt · {src}',
      'dash.expectedColon': 'Erwartet',
      'dash.needColon': 'Bedarf',
      'dash.goalInline': '(Ziel: {val} kcal)',
      'dash.ringHint': 'Tippe oder fahre über Ringsegmente & Delta für Details',
      'dash.sourceHealth': 'Health',
      'dash.sourceEstimate': 'Schätzung',
      'dash.sourceEstimateProfile': 'Schätzung (Profil)',
      'dash.sourceProfileFactor': 'Profil & Aktivitätsfaktor',
      'dash.sourceHealthNoSplit': 'Health Connect (ohne Aktivitäts-Split)',
      'dash.sourceExpectedBaseHcAct': 'Erwartete Basis + Health Aktivität',
      'dash.sourceHealthExpected': '~ Health · erwartet',
      'dash.sourceExpectedPrefix': 'Erwartet · {src}',
      'dash.sourceEstimatePrefix': 'Schätzung · {src}',
      'dash.sourceAvgHcDays': 'Ø letzte {count} {unit} (Health)',
      'dash.sourceAvgIntakeDays': 'Ø Aufnahme letzte {count} {unit}',
      'dash.sourceBmrPlusAct': 'Grundbedarf + Aktivität',
      'dash.daySingular': 'Tag',
      'dash.dayPlural': 'Tage',
      'dash.deficit': 'Defizit',
      'dash.surplus': 'Überschuss',
      'dash.balanced': 'Ausgeglichen',
      'dash.calorieDeficit': 'Kaloriendefizit',
      'dash.calorieSurplus': 'Kalorienüberschuss',
      'dash.balancedBalance': 'Ausgeglichene Bilanz',
      'dash.openDelta': 'Offenes Delta',
      'dash.shareOfTotal': '{pct}% vom Gesamtbedarf',
      'dash.shareOfNeed': '{pct}% vom Bedarf',
      'dash.nothingLogged': 'Noch nichts erfasst',
      'dash.overNeed': '+{val} kcal über Bedarf',
      'dash.untilNeed': '{val} kcal bis Bedarf',
      'dash.stepsCount': '{val} Schritte',
      'dash.workoutMin': '{val} Min. Training',
      'dash.expectedTooltipHc': 'Erwartungswert ({src}) · Health bisher: {val} kcal',
      'dash.expectedTooltipEst': 'Geschätzt ({src})',
      'dash.measuredHcTooltip': 'Gemessener Health-Connect-Tagesbedarf',
      'dash.deltaGapAria': 'Delta {val} kcal bis zum erwarteten Bedarf',
      'dash.diffAria': 'Differenz {sign}{val} kcal {word}',
      'dash.bmrAria': 'Grundbedarf {val} kcal, {pct}% vom Gesamtbedarf',
      'dash.totalAria': 'Gesamtverbrauch {total} kcal (Grundbedarf {bmr} + Aktivität {act})',
      'dash.activityAria': 'Aktivität {val} kcal, {pct}% vom Gesamtbedarf',
      'dash.intakeAria': 'Aufnahme {val} kcal ({pct}% vom Gesamtbedarf)',

      // Macro Cards
      'dash.macrosConsumed': 'Aufgenommene Makros',
      'dash.logBtn': '+ Erfassen',
      'dash.carbs': 'Kohlenhydrate',
      'dash.carbsSub': 'Carbs',
      'dash.protein': 'Proteine',
      'dash.proteinSub': 'Protein',
      'dash.fats': 'Fette',
      'dash.fatsSub': 'Fats',
      'dash.pctOfGoal': '{pct}% vom Ziel',
      'dash.pctOver': '{pct}% · drüber',
      'dash.calorieIntakeColon': 'Kalorienaufnahme:',

      // Activity & Meals
      'dash.activityMealsTitle': 'Aktivität & Mahlzeiten',
      'dash.detailsLink': 'Details ›',
      'dash.stepsColon': 'Schritte:',
      'dash.activeTimeColon': 'Aktivzeit:',
      'dash.minShort': 'Min.',
      'dash.breakfastColon': 'Frühstück:',
      'dash.lunchColon': 'Mittagessen:',
      'dash.lunchShortColon': 'Mittag:',
      'dash.dinnerColon': 'Abendessen:',
      'dash.dinnerShortColon': 'Abend:',
      'dash.snacksColon': 'Snacks:',
      'dash.activeFallback': 'Aktiv',
      'dash.co2Balance': 'Verbrauchsbilanz',
      'dash.co2Today': 'Heute: {val} kg',
      'dash.daysShort': '{n}T',

      // 7-Day Trend & Habit Matrix
      'dash.trendTitle': '7-Tage-Verlauf',
      'dash.trendChartAria': '7-Tage-Verlaufsdiagramm',
      'dash.pillKcal': 'Kcal',
      'dash.pillWeight': 'Gewicht',
      'dash.pillActivity': 'Aktivität',
      'dash.pillCo2': 'CO₂e',
      'dash.pillHabits': 'Habits',
      'dash.emptyHabits': 'Keine aktiven Habits konfiguriert.',
      'dash.setupArrow': 'Einrichten →',
      'dash.habitsDoneToday': '{done}/{total} heute erledigt',
      'dash.allHabitsCount': 'Alle Habits ({count}) →',
      'dash.statusDone': 'Erledigt',
      'dash.statusMissed': 'Verpasst',
      'dash.statusOpen': 'Offen',
      'dash.emptyCalories': 'Keine Kalorien-Einträge in den letzten 7 Tagen',
      'dash.logMealBtn': '+ Mahlzeit erfassen',
      'dash.healthPending': 'Health ausstehend',
      'dash.curveLabel': 'Kurve',
      'dash.goalLabel': 'Ziel',
      'dash.emptyWeight': 'Keine Gewichtsmessungen in den letzten 7 Tagen',
      'dash.addWeightBtn': '+ Gewicht',
      'dash.noMeasurement': 'Keine Messung',
      'dash.oneMeasurement': '{count} Messung',
      'dash.emptyActivity': 'Keine Workouts oder Aktivitäts-kcal in den letzten 7 Tagen',
      'dash.startWorkoutBtn': 'Training starten',
      'dash.workoutCountTip': '{kcal} kcal · {count} Workout(s)',
      'dash.emptyCo2': 'Noch keine CO₂e-Verbrauchsdaten in den letzten 7 Tagen',
      'dash.co2DashboardBtn': 'CO₂e-Dashboard',
      'dash.habitAlcoholFree': 'Alkohol-frei',
      'dash.habitNicotineFree': 'Nikotin-frei',
      'dash.habitSertraline': 'Sertralin',
      'dash.habitCreatine': 'Kreatin',
      'dash.habitSkincare': 'Skincare',
      'dash.habitShower': 'Duschen',

      // Small modules (dashboard-charts, demo-storage, ui-select, timeline-mobility, materials-check, recipe-overhead-report)
      'dash.empty7d': 'Noch keine Daten in den letzten 7 Tagen',
      'demo.seedLoadErr': 'Demo-Seed konnte nicht geladen werden (HTTP {status})',
      'demo.seedInvalid': 'Ungültige Demo-Seed-Struktur.',
      'demo.resetToast': '🧪 Demodaten zurückgesetzt',
      'demo.consumptionBlocked': 'Verbrauchsbelege werden nicht nach Stash übergeleitet.',
      'demo.alreadyCleared': 'Beleg bereits mit Bank ausgeglichen (cleared)',
      'vh.titleDefault': 'Wertehilfe',
      'vh.closeAria': 'Schließen',
      'vh.searchPlaceholder': 'Suchen oder filtern …',
      'vh.recentTitle': 'Zuletzt verwendet',
      'vh.allTitle': 'Alle Einträge',
      'vh.customSub': 'Als Freitext übernehmen',
      'vh.customBadge': 'Neu',
      'vh.empty': 'Keine passenden Einträge gefunden.',
      'tm.invalidJson': 'Keine gültige Timeline.json (semanticSegments oder timelineObjects fehlt).',
      'tm.metaUnavailable': 'CO₂-Stammdaten nicht verfügbar.',
      'tm.noCostObjects': 'Keine aktiven Kostenträger in fin_cost_objects gefunden.',
      'tm.missingFactors': 'Fehlende Faktoren in Stash: {list}',
      'tm.sending': 'Sende Mobilitäts-CO₂ (Timeline) …',
      'tm.syncedSummary': 'Timeline: {days} Tag(e) / {rows} Buchung(en) im Ledger',
      'tm.missingFactorsSuffix': ' · Faktoren fehlen in Stash: {list}',
      'mc.defaultRecipe': 'Rezept',
      'mc.btnCheck': 'Rezepte auf fehlende Stammsätze prüfen',
      'mc.statusNoMat': 'Kein Stammsatz',
      'mc.statusNoItem': 'Stammsatz ohne Lagerartikel',
      'mc.noMacros': ' · keine Nährwerte im Rezept',
      'mc.createBtn': 'Anlegen',
      'mc.title': 'Rezepte prüfen',
      'mc.desc': 'Zutaten bestehender Rezepte, zu denen es keinen Stammsatz im Materialstamm gibt – bzw. bei aktiver Warenwirtschaft keinen Lagerartikel. Zuordnung über EAN, Name oder Alias. „Anlegen“ überschreibt nichts und verändert keinen Bestand.',
      'mc.countAffected': '{count} Zutat(en) betroffen ({noMat} ohne Stammsatz)',
      'mc.allOk': 'Alle Rezept-Zutaten haben einen Stammsatz.',
      'mc.createAllBtn': 'Alle {count} anlegen',
      'ror.title': 'Monats-Gemeinkosten',
      'ror.mealCountOne': '{count} geloggte Mahlzeit mit Kostensplit',
      'ror.mealCountMany': '{count} geloggte Mahlzeiten mit Kostensplit',
      'ror.prevMonthAria': 'Vorheriger Monat',
      'ror.nextMonthAria': 'Nächster Monat',
      'ror.emptyMonth': 'In {month} noch keine Rezepte mit Kostensplit geloggt.',
      'ror.energyLabel': 'Strom',
      'ror.waterLabel': 'Wasser',
      'ror.wearLabel': 'Verschleiß',
      'ror.wearSub': 'kalk. AfA',
      'ror.fullCost': 'Vollkosten (Mat. {mat} + GK {oh})',
      'ror.co2Total': 'CO₂e gesamt (inkl. Medien)',
      'ror.budgetSummary': 'Soll/Ist-Abgleich (Monats-Abschlag)',
      'ror.energyPerMonth': 'Strom €/Monat',
      'ror.waterPerMonth': 'Wasser €/Monat',
      'ror.energyBar': 'Strom-Abgleich',
      'ror.waterBar': 'Wasser-Abgleich',
      'ror.budgetHint': 'Trage deinen monatlichen Abschlag ein, um den Anteil deiner Mahlzeiten zu sehen.',

      // Batch 2a: recipe-costing, materials-sync, auth, nonfood
      'rc.chartAria': 'Verlauf der Portionskosten',
      'rc.savingsMat': 'Ersparnis vs. Fremdbezug (nur Zutaten)',
      'rc.savingsFull': 'Ersparnis inkl. Zeitkosten',
      'rc.hourlyRate': '„Stundenlohn“ der Eigenproduktion',
      'rc.mobBuy': 'Make-or-Buy: Dein Satz ({rate}/h) liegt über der Ersparnis – Fremdbezug ist hier günstiger, sofern die Zeit nicht anders genutzt wird.',
      'rc.mobMake': 'Make-or-Buy: Selbst kochen lohnt sich, auch bewertet mit deinem Zeitsatz.',
      'rc.histTitle': 'Portionskosten (letzte 6 Monate, aus Einkaufspreisen)',
      'rc.histSince': '{pct} % seit {label}',
      'rc.histEmpty': 'Preisverlauf erscheint, sobald für alle Zutaten Einkäufe aus mindestens zwei Monaten vorliegen.',
      'rc.cardTitle': 'Kalkulation je Portion',
      'rc.missingPriceWarn': 'Preis fehlt für: {list} – Summe unvollständig.',
      'rc.estimatedWarn': '≈ enthält Näherungspreise ({list}).',
      'rc.tileMat': 'Materialkosten',
      'rc.tileIng': 'Zutaten',
      'rc.tileOh': 'Leistungsarten',
      'rc.tileOhSub': 'Strom & Verschleiß',
      'rc.tileTime': 'Zeit',
      'rc.tileTimeNone': 'keine Zeitangabe',
      'rc.tileTimeMin': '{mins} Min.',
      'rc.tileTimeOn': '{mins} Min. auf {scale}',
      'rc.tileTotal': 'Gesamtkosten',
      'rc.tileFull': 'Vollkosten',
      'rc.perPortion': 'pro Portion',
      'rc.proteinPerEur': '{val} g Protein/€',
      'rc.byIngSummary': 'Kosten nach Zutat ({count})',
      'rc.noPrice': 'kein Preis',
      'rc.ohSummary': 'Leistungsarten / Gemeinkosten ({count})',
      'rc.rateLabel': 'Zeitsatz €/h',
      'rc.marketLabel': 'Fremdbezug €/Portion',
      'rc.footnote': 'Preise: gleitender Durchschnitt aus dem Lager (Wareneinsatz). Der Zeitsatz gilt für alle Rezepte; die Kochzeit fällt einmal je Zubereitung an.',
      'ms.idbUnavailable': 'IndexedDB nicht verfügbar',
      'ms.dbOpenErr': 'Spiegel-DB nicht öffnbar',
      'ms.offline': 'Offline – Abgleich folgt, sobald wieder Empfang da ist.',
      'ms.sentRows': '{count} Zeilen gesendet',
      'ms.allUpToDate': 'Alles aktuell',
      'ms.tablesMissing': 'Tabellen/Spalten fehlen – SQL im Supabase-SQL-Editor ausführen („Tabellen-SQL“), danach „Jetzt abgleichen“.',
      'ms.syncErr': 'Abgleich fehlgeschlagen: {msg} – wird später erneut versucht.',
      'ms.statusOff': 'Aus – lokale Daten werden nicht in Tabellen gespiegelt.',
      'ms.lastSync': ' · letzter Abgleich {when}',
      'ms.mirroredRows': ' · {total} Zeilen gespiegelt',
      'ms.ready': 'Bereit.',
      'ms.cardTitle': 'Relationaler Spiegel (Supabase)',
      'ms.on': 'An',
      'ms.off': 'Aus',
      'ms.cardDesc': 'Stammdaten, Stücklisten und Materialbelege zusätzlich in Tabellen (Auswertungen, Power BI). Die App arbeitet weiter lokal zuerst.',
      'ms.syncNow': 'Jetzt abgleichen',
      'ms.tableSql': 'Tabellen-SQL',
      'ms.sqlDesc': 'Einmalig im Supabase-SQL-Editor ausführen, danach „Jetzt abgleichen“.',
      'ms.copySql': 'SQL kopieren',
      'auth.errEmailPass': 'Bitte E-Mail und Passwort eingeben.',
      'auth.errPassLen': 'Passwort muss mindestens 6 Zeichen lang sein.',
      'auth.errEmail': 'Bitte eine E-Mail-Adresse eingeben.',
      'auth.titleLogin': 'Bei Ember anmelden',
      'auth.titleSignup': 'Neues Ember-Konto erstellen',
      'auth.titleMagic': 'Per Magic Link anmelden',
      'auth.titleReset': 'Passwort zurücksetzen',
      'auth.submitLogin': 'Anmelden',
      'auth.submitSignup': 'Registrieren',
      'auth.submitMagic': 'Anmelde-Link senden',
      'auth.submitReset': 'Reset-Link senden',
      'auth.emailPh': 'E-Mail-Adresse',
      'auth.passPh': 'Passwort',
      'auth.toLogin': 'Zur Anmeldung',
      'auth.toSignup': 'Konto erstellen',
      'auth.forgot': 'Passwort vergessen?',
      'auth.tryDemo': 'Ohne Login testen (Sandbox-Demo)',
      'auth.standaloneHint': '<strong class="text-zinc-400">ember</strong> funktioniert komplett standalone · <strong class="text-zinc-400">Stash</strong> ist optional mit demselben Konto nutzbar.',
      'auth.pleaseWait': 'Bitte warten…',
      'auth.signupSent': '✓ Bestätigungs-Mail gesendet. Bitte Postfach prüfen und danach anmelden. (Falls die E-Mail schon bei Stash existiert, direkt anmelden.)',
      'auth.magicSent': '✓ Magic Link gesendet. Bitte Postfach prüfen.',
      'auth.resetSent': '✓ Passwort-Reset-Link gesendet. Bitte Postfach prüfen.',
      'auth.cardTitle': 'Ember-Konto <span class="text-zinc-400 font-normal">(Stash optional)</span>',
      'auth.signedIn': '✓ Angemeldet',
      'auth.demo': 'Sandbox-Demo',
      'auth.signedOut': 'Nicht angemeldet',
      'auth.signedInUser': 'Angemeldeter Nutzer',
      'auth.signOut': 'Abmelden',
      'auth.cardHint': 'Nutze <strong class="text-zinc-200">ember</strong> komplett standalone mit deinem eigenen Konto. Falls du <strong class="text-zinc-200">Stash</strong> ebenfalls verwendest, gilt optional dasselbe Login.',
      'auth.signInUp': 'Anmelden / Registrieren',
      'nf.revLabel': 'Storno {docId}: {name} zurückgenommen',
      'nf.revToast': '{name}-Verbrauch storniert (+{qty} {unit} zurückgebucht)',
      'nf.emptyToast': '{name} ist leer (0 {unit}) – Verbrauch nicht gebucht',
      'nf.errBook': 'Verbrauch nicht gebucht: {err}',
      'nf.flagLabel': 'Non-Food-Artikel (Seife, Putzmittel …) – ohne Nährwerte, nicht im Ernährungs-Reporting',
      'nf.co2Reest': 'CO₂e neu schätzen',
      'nf.co2Auto': 'CO₂e automatisch schätzen',
      'nf.habitLabel': 'Habit (Auslöser)',
      'nf.noHabit': '– kein Habit –',
      'nf.usesHint': 'Bestand reicht für ca. <b class="text-white">{uses}×</b> {name}. Jedes Abhaken bucht {amount} ab, Zurücknehmen storniert den Beleg.',
      'nf.pickHint': 'Habit und Menge wählen – dann wird der Bestand beim Abhaken automatisch gebucht.',
      'nf.createShowerBtn': 'Habit „Duschen“ anlegen und verknüpfen',
      'nf.estimating': 'Schätze …',
      'nf.co2Heuristic': 'CO₂e-Heuristik übernommen: {val} kg / {unit}',
      'nf.co2Estimated': 'CO₂e geschätzt: {val} kg / {unit}{reason}',
      'nf.summaryAccountBlocked': 'Sammelkonto {acc} darf nicht direkt bebucht werden – bitte Unterkonto (z. B. 1410) wählen.',

      // Batch 2b: materials-report
      'mr.last31': 'Es werden die letzten 31 Tage mit Buchungen gezeigt.',
      'mr.avgOverDays': 'Ø über {n} Tage mit Buchungen{extra}.',
      'mr.noMacroSnap': ' · {count} Beleg(e) ohne Nährwert-Snapshot (nur in den Kosten)',
      'mr.noConsDocs': 'Im Zeitraum keine Verbrauchsbelege.',
      'mr.sumIng': 'Summe {sum} aus {count} Zutaten.',
      'mr.noCons': 'Im Zeitraum kein Verbrauch.',
      'mr.reachNone': 'kein Verbrauch (30 Tage)',
      'mr.reachDays': 'reicht ~{days} Tage',
      'mr.stockFoot': '{top}{unval}Reichweite = Bestand ÷ Ø-Verbrauch der letzten 30 Tage.',
      'mr.stockTop': 'Top 25 von {count} Artikeln. ',
      'mr.stockUnval': '{count} Artikel ohne Bewertung. ',
      'mr.noStock': 'Kein Bestand vorhanden.',
      'mr.noPrice': 'kein Preis',
      'mr.priceMissing': 'Preis fehlt für: {list}',
      'mr.priceEst': '≈ Näherungspreis für: {list} (wird bei Bon oder Zugang ersetzt)',
      'mr.per100': 'je 100 g: {kcal} kcal · E {p} g · {cost}{ppe}{co2}{cmp}',
      'mr.recFoot': 'Kosten je Rezept (1×, {count} Rezepte) zum aktuellen Ø-Preis der Zutaten, sortiert nach Preis je 100 g.{incomp}',
      'mr.recIncomp': ' „≥“ = mindestens eine Zutat ohne Preis, Kosten unvollständig.',
      'mr.noRecBom': 'Noch keine Rezepte mit Stückliste.',
      'mr.missingCount': '<b class="text-cyan-300">{n}</b> Zutat(en) in Rezepten ohne Preis',
      'mr.allPriced': 'Alle Zutaten haben einen Preis',
      'mr.estCount': ' · {n} mit Näherungspreis',
      'mr.fillRunning': 'Suche läuft …',
      'mr.fillBtn': 'Fehlende Preise ergänzen (Näherung)',
      'mr.fillHint': 'Näherung: Open Prices (bei Barcode), sonst typischer Supermarkt-Preis per KI. Echte Preise aus Bon, Zugang oder Bewertung ersetzen sie automatisch.',
      'mr.pvFoot': '{top}Saldo = Einkauf − Verbrauch ± Inventur, also die Bestandsänderung im Zeitraum. Verbrauch enthält Zutaten fürs Vorkochen.',
      'mr.pvTop': 'Top 20 von {count} Artikeln nach Einkaufswert. ',
      'mr.pvEmpty': 'Im Zeitraum keine Einkaufs- oder Verbrauchsbelege.',
      'mr.co2FromDb': 'Berechnet mit Stash-Emissionsfaktoren.',
      'mr.co2Fallback': 'Berechnet mit Richtwerten (bei Stash-Login automatisch mit emission_factors).',
      'mr.co2JournalBtn': 'CO₂-Belegjournal öffnen',
      'mr.co2CorrBtn': 'CO₂e-Korrekturlauf (Vorschau)',
      'mr.co2Empty': 'Im Zeitraum keine CO₂-relevanten Verbrauchsbelege.',
      'mr.cardDaily': 'Verbrauch je Tag',
      'mr.cardCo2': 'CO₂-Fußabdruck (Verbrauch)',
      'mr.cardTop': 'Top-Zutaten nach Kosten',
      'mr.cardStock': 'Lagerwert {val}',
      'mr.cardStockSub': 'aktuell',
      'mr.cardRec': 'Rezeptkosten',
      'mr.cardRecSub': 'aktueller Preis',
      'mr.cardBalance': 'Einkauf vs. Verbrauch je Artikel',

      // Batch 2c: household, habit-inventory
      'hh.enableInventory': 'Bitte zuerst das Lager-Modul aktivieren.',
      'hh.assignItem': 'Bitte zuerst einen Artikel für „{name}“ zuweisen.',
      'hh.stockZero': 'Bestand ist 0 – nur CO₂e protokolliert',
      'hh.syncToast': 'Haushalt-Sync: {count} CO₂-Buchung(en) nach Stash gesendet.',
      'hh.pickItemShort': 'Artikel wählen',
      'hh.bookBtn': 'Buchen (−{qty} {unit})',
      'hh.pickItemOpt': '– Artikel wählen –',
      'hh.noExtraOpt': '– kein Zusatz –',
      'hh.addExtraBtn': '+ Zusatzmittel (z. B. Weichspüler)',
      'hh.debitAccLabel': 'Soll-Konto',
      'hh.extraDefault': 'Weichspüler / Zusatz',
      'hh.summaryAccBlocked': 'Sammelkonto {acc} darf nicht direkt bebucht werden!',
      'hh.journalSubtitle': 'Letzte {count} Vorgänge inkl. Beleg-, Finanz- und CO₂e-Status.',
      'hh.docLabel': 'Beleg: <b class="text-zinc-200">{id}</b>',
      'hh.journalEmpty': 'Noch keine Haushalts-Aktionen gebucht.',
      'hh.handwashMeal': 'Handspülgang ({meal})',
      'hh.handwashDefault': 'Handspülgang',
      'hi.undoToast': '↺ {habit}: +{qty} {name} zurückgebucht',
      'hi.qtyPositiveErr': '⚠️ {habit}: Abgangsmenge muss > 0 sein – bitte Verknüpfung prüfen.',
      'hi.defaultLoc': 'Lager',
      'hi.itemNotFound': '⚠️ {habit}: Verknüpfter Artikel nicht in {loc} gefunden – kein Abgang gebucht.',
      'hi.itemEmpty': '⚠️ {name} ist leer (0 {unit}) in {loc} – kein Abgang gebucht{shop}',
      'hi.shortfallToast': '⚠️ {habit}: nur {deduct} statt {qty} von {name} verfügbar – Bestand jetzt leer{shop}',
      'hi.nowEmptyToast': '⚠️ {name} jetzt leer (0 {unit}) in {loc} – Nachkauf nötig{shop}',
      'hi.lowStockToast': '⚠️ {name} wird knapp: noch {stock}{days} in {loc}{shop}',
      'hi.addedShopSuffix': ' · 🛒 Auf Einkaufsliste',
      'hi.auditTableMissing': 'Tabelle habit_inventory_audit fehlt in Supabase (SQL-Migration ausführen)',
      'hi.auditSynced': '☁️ {count} Audit-Eintrag/-Einträge synchronisiert',
      'hi.noItemLinkOpt': '– keinen Artikel verknüpfen –',
      'hi.modalTitle': 'Lager-Verknüpfung: {name}',
      'hi.modalDesc': 'Beim Abhaken wird die konfigurierte Menge automatisch abgebucht und beim Zurücknehmen sauber storniert.',
      'hi.sertralineTitle': 'Noch kein „Sertralin“ in der Hausapotheke gefunden',
      'hi.sertralineDesc': 'Lege Sertralin direkt in der Hausapotheke an, um es mit diesem Habit zu koppeln.',
      'hi.allLocations': 'Alle Lagerorte & Kategorien',
      'hi.linkedItemLabel': 'Verknüpfter Artikel (per eindeutiger Artikel-ID)',
      'hi.missingLinkedWarn': '⚠️ Hinweis: Der zuvor verknüpfte Artikel (<code>{id}</code>) existiert nicht mehr im Bestand. Bitte neu zuordnen oder Verknüpfung entfernen.',
      'hi.btnBack': 'Zurück',
      'hi.btnSave': 'Speichern',
      'hi.linkRemoved': 'Verknüpfung entfernt',
      'hi.qtyRequired': 'Bitte eine Abgangsmenge > 0 angeben.',
      'hi.linkSaved': '✓ Verknüpfung gespeichert: −{qty} {name}',
      'hi.stockLinkRemoved': 'Lager-Verknüpfung entfernt',
      'hi.noStockLink': 'Keine Lager-Verknüpfung',
      'hi.btnEditStock': '✎ Lager',
      'hi.btnAddStock': '+ Lager',
      'hi.sectionTitle': 'Lager- & Hausapotheken-Kopplung',
      'hi.linkSummary': '🔗 Lager- / Hausapotheken-Artikel verknüpfen (optional)',
      'hi.allLocsShort': 'Alle Lagerorte',
      'hi.auditEmpty': 'Noch keine Lager-Abgänge aus Habits protokolliert.'
    },
    en: {
      // Meta & Shell
      'app.title': 'Ember — Calories, Recipes & Habits',
      'app.brand': 'Ember',
      'app.brandTitle': 'Ember — Home',
      'app.brandAria': 'Ember Home',
      'common.back': 'Back',
      'common.close': 'Close',
      'common.cancel': 'Cancel',
      'common.save': 'Save',
      'common.done': 'Done',
      'common.delete': 'Delete',
      'common.edit': 'Edit',
      'common.add': 'Add',
      'common.search': 'Search',
      'common.confirm': 'Confirm',
      'common.yes': 'Yes',
      'common.no': 'No',
      'common.open': 'Open',
      'common.all': 'All',
      'common.today': 'Today',
      'common.yesterday': 'Yesterday',
      'common.tomorrow': 'Tomorrow',
      'common.copy': 'Copy',
      'common.version': 'Version',
      'common.loading': 'Loading…',
      'common.offline': 'Offline',
      'common.error': 'Error',
      'common.scrollTop': 'Back to top',
      'common.scrollTopAria': 'Scroll to top',

      // Sync Banner & Header
      'sync.noKeyWarn': 'No Sync Key set — new data will not be backed up.',
      'sync.loginBtn': 'Sign in with Sync Key',
      'sync.howToBackup': 'How do I back up my data?',
      'header.versionCheckTitle': 'Check version status',
      'header.versionAria': 'Version status',
      'header.remindersTitle': 'Reminders & Notices',
      'header.remindersAria': 'Open reminders',
      'header.modulesTitle': 'Modules & View',
      'header.modulesAria': 'Open modules and view',
      'header.menu.profile': 'My Profile',
      'header.menu.backup': 'Backup & Sync',
      'header.menu.backupTitle': 'Back up / restore data',
      'header.menu.syncInfo': 'How do I back up my data?',
      'header.menu.modules': 'Modules & View',
      'header.menu.headerPins': 'Header Shortcuts',
      'header.menu.theme': 'Light / Dark',
      'header.menu.themeTitle': 'Switch Light / Dark Mode',
      'header.menu.language': 'Language / Sprache',
      'header.menu.languageTitle': 'Switch language / Sprache wechseln',
      'header.menu.version': 'Version',
      'demo.bannerAria': 'Demo Mode',
      'anchor.aria': 'Section navigation',

      // Rest Bar
      'rest.title': 'Rest',
      'rest.pip': 'PiP',
      'rest.pipAria': 'Open PiP timer',
      'rest.minus30Aria': '30 seconds less',
      'rest.plus30Aria': '30 seconds more',
      'rest.skip': 'Skip',
      'rest.skipAria': 'Skip rest',
      'rest.dismiss': 'Stop alarm',
      'rest.dismissAria': 'Stop alarm',

      // Barcode Modal
      'barcode.title': 'Barcode Scanner',
      'barcode.rescan': 'Scan again',
      'barcode.torchTitle': 'Toggle flashlight',
      'barcode.torchAria': 'Toggle flashlight',
      'barcode.startingCam': 'Starting camera…',
      'barcode.inputPlaceholder': 'Enter EAN code manually…',
      'barcode.searchBtn': 'Search',
      'barcode.amountInGrams': 'Amount in grams',
      'barcode.amountInMl': 'Amount in ml',
      'barcode.confirmTitle': 'Confirm amount',
      'barcode.confirmAria': 'Confirm',
      'barcode.saveFavoriteHtml': 'Save as <strong class="text-white">Quick Favorite</strong> (incl. serving &amp; Nutri-Score)',
      'barcode.addToRecipe': 'Add to recipe',
      'barcode.addToSnack': '+ Save as snack',
      'barcode.addToDirect': 'Eaten · log (receipt follows)',
      'barcode.addToStock': 'Add to pantry',
      'barcode.addToLog': '+ Add to daily log',

      // Language & Profile
      'lang.sectionTitle': 'Language / Sprache',
      'lang.label': 'App Language',
      'lang.hint': 'Immediately updates all labels, menus, buttons, date and number formats. Your own recipes, habits, and notes remain unchanged.',
      'lang.de': 'Deutsch',
      'lang.en': 'English',
      'lang.switchedToDe': '🇩🇪 Sprache auf Deutsch gewechselt',
      'lang.switchedToEn': '🇬🇧 Language switched to English',
      'profile.title': 'My Profile',
      'profile.saveBtn': '✓ Save Profile',
      'profile.goalsLink': 'Adjust calorie & macro goals →',
      'profile.invalidWeight': 'Please enter a valid weight',
      'profile.photoZoom': 'Enlarge',
      'profile.photoRemove': 'Remove photo',
      'profile.photoZoomTitle': 'Enlarge profile photo',
      'profile.noPhotoTitle': 'No profile photo set',
      'profile.choosePhoto': 'Choose photo',
      'profile.customizeNav': 'Customize Tabs & Navigation',
      'profile.customizeNavHint': 'Manage bottom bar tabs, order & modules',
      'profile.displayName': 'Display name (greeting)',
      'profile.displayNamePlaceholder': 'e.g. Alex',
      'profile.bodyData': 'Body Data',
      'profile.sexMale': 'Male',
      'profile.sexFemale': 'Female',
      'profile.age': 'Age (years)',
      'profile.height': 'Height (cm)',
      'profile.weightCurrent': 'Current weight (kg)',
      'profile.activityFactor': 'Activity factor',
      'profile.weightNote': 'A new weight is saved as today’s entry.',
      'profile.goal': 'Goal',
      'profile.targetWeight': 'Target weight (kg, optional)',
      'profile.targetWeightPlaceholder': 'e.g. 72',
      'profile.goalHint': 'Lose weight −500 kcal, build +300 kcal vs. daily needs. Fine-tuning is under “Calorie & Macro Goals”.',
      'profile.jobTitle': 'Work & Daily Life',
      'profile.jobPlaceholder': 'Job (optional), e.g. Software Developer',
      'profile.jobHint': 'How active is your workday? This sets the activity factor for your calorie needs.',

      // Theme & Version Toasts
      'theme.toLight': '☀️ Light Mode enabled',
      'theme.toDark': '🌙 Dark Mode enabled',
      'theme.switchToDark': 'Switch to Dark Mode',
      'theme.switchToLight': 'Switch to Light Mode',
      'version.checking': 'Checking version ({version})…',
      'version.current': 'Latest version loaded ({version}) — Tap to check',
      'version.offline': 'Offline / unable to check ({version}) — Tap to check',
      'version.toastCurrent': '✓ Latest version ({version})',
      'version.updateMsg': 'A newer version ({remote}) is available. Currently loaded: {current}.',
      'storage.full': '⚠️ Local storage is full — changes could not be saved permanently!',
      'storage.failed': '⚠️ Local save failed: {msg}',
      'storage.errorShort': 'Storage error — not saved locally',
      'sync.offlineSaved': 'Offline · saved locally ({count} pending)',
      'recipe.newName': 'New Recipe',
      'recipe.copySuffix': ' (Copy)',
      'recipe.noIngredients': '⚠️ No ingredients entered',
      'api.keySaved': '✓ Gemini API Key saved',
      'pastDay.title': 'Past Day ({day})',
      'pastDay.message': '{day} is currently selected. Do you still want to save on this day or switch to {today}?',
      'pastDay.keep': 'Keep on {day}',
      'pastDay.switchToday': 'Switch to Today & save',
      'pastDay.confirm': 'You are editing a past day ({day}). Really continue?',

      // Navigation Tabs
      'nav.home': 'Today',
      'nav.food': 'Food',
      'nav.sport': 'Sport',
      'nav.habits': 'Habits',
      'nav.body': 'Body',
      'nav.lager': 'Pantry',
      'nav.more': 'More',
      'nav.recipes': 'Recipes',
      'nav.plan': 'Plan',
      'nav.shopping': 'Shopping',
      'nav.settings': 'Settings',

      // Dashboard & Telemetry Header
      'dash.greeting': 'Hello, {name}!',
      'dash.profileTooltip': 'Profile & Tab Settings',
      'dash.profileAria': 'Open profile and tab settings',
      'dash.calBalanceTitle': 'Calorie Balance',
      'dash.refreshHealth': 'Refresh Health',
      'dash.toDailyBalance': 'Open daily balance',
      'dash.openDailyBalance': 'Open daily balance',
      'dash.ringAria': 'Interactive Calorie Balance double ring',
      'dash.sparklineAria': 'Actual vs. Expected daily trend',
      'dash.closeDetailsAria': 'Close details',
      'dash.bmr': 'BMR',
      'dash.bmrColon': 'BMR:',
      'dash.totalBurn': 'Total Burn',
      'dash.totalNeed': 'Total Need',
      'dash.expectedNeed': 'Expected Need',
      'dash.activity': 'Activity',
      'dash.activityColon': 'Activity:',
      'dash.intake': 'Intake',
      'dash.intakeColon': 'Intake:',
      'dash.caloriesConsumed': 'Calories consumed',
      'dash.currentInline': '(current {val} kcal)',
      'dash.currentInlineColon': '(current: {val} kcal)',
      'dash.currentInlinePlain': '(current {val})',
      'dash.currentShort': 'current {val} kcal',
      'dash.coveredPct': '{pct}% covered · {src}',
      'dash.expectedColon': 'Expected',
      'dash.needColon': 'Need',
      'dash.goalInline': '(Goal: {val} kcal)',
      'dash.ringHint': 'Tap or hover over ring segments & delta for details',
      'dash.sourceHealth': 'Health',
      'dash.sourceEstimate': 'Estimate',
      'dash.sourceEstimateProfile': 'Estimate (Profile)',
      'dash.sourceProfileFactor': 'Profile & activity factor',
      'dash.sourceHealthNoSplit': 'Health Connect (no activity split)',
      'dash.sourceExpectedBaseHcAct': 'Expected base + Health activity',
      'dash.sourceHealthExpected': '~ Health · expected',
      'dash.sourceExpectedPrefix': 'Expected · {src}',
      'dash.sourceEstimatePrefix': 'Estimate · {src}',
      'dash.sourceAvgHcDays': 'Avg last {count} {unit} (Health)',
      'dash.sourceAvgIntakeDays': 'Avg intake last {count} {unit}',
      'dash.sourceBmrPlusAct': 'BMR + Activity',
      'dash.daySingular': 'day',
      'dash.dayPlural': 'days',
      'dash.deficit': 'Deficit',
      'dash.surplus': 'Surplus',
      'dash.balanced': 'Balanced',
      'dash.calorieDeficit': 'Calorie Deficit',
      'dash.calorieSurplus': 'Calorie Surplus',
      'dash.balancedBalance': 'Balanced Calories',
      'dash.openDelta': 'Open Delta',
      'dash.shareOfTotal': '{pct}% of total need',
      'dash.shareOfNeed': '{pct}% of need',
      'dash.nothingLogged': 'Nothing logged yet',
      'dash.overNeed': '+{val} kcal over need',
      'dash.untilNeed': '{val} kcal left',
      'dash.stepsCount': '{val} steps',
      'dash.workoutMin': '{val} min workout',
      'dash.expectedTooltipHc': 'Expected ({src}) · Health so far: {val} kcal',
      'dash.expectedTooltipEst': 'Estimated ({src})',
      'dash.measuredHcTooltip': 'Measured Health Connect daily burn',
      'dash.deltaGapAria': 'Delta {val} kcal to expected need',
      'dash.diffAria': 'Difference {sign}{val} kcal {word}',
      'dash.bmrAria': 'BMR {val} kcal, {pct}% of total need',
      'dash.totalAria': 'Total burn {total} kcal (BMR {bmr} + Activity {act})',
      'dash.activityAria': 'Activity {val} kcal, {pct}% of total need',
      'dash.intakeAria': 'Intake {val} kcal ({pct}% of total need)',

      // Macro Cards
      'dash.macrosConsumed': 'Macros Consumed',
      'dash.logBtn': '+ Log',
      'dash.carbs': 'Carbs',
      'dash.carbsSub': '',
      'dash.protein': 'Protein',
      'dash.proteinSub': '',
      'dash.fats': 'Fats',
      'dash.fatsSub': '',
      'dash.pctOfGoal': '{pct}% of goal',
      'dash.pctOver': '{pct}% · over',
      'dash.calorieIntakeColon': 'Calorie intake:',

      // Activity & Meals
      'dash.activityMealsTitle': 'Activity & Meals',
      'dash.detailsLink': 'Details ›',
      'dash.stepsColon': 'Steps:',
      'dash.activeTimeColon': 'Active time:',
      'dash.minShort': 'min',
      'dash.breakfastColon': 'Breakfast:',
      'dash.lunchColon': 'Lunch:',
      'dash.lunchShortColon': 'Lunch:',
      'dash.dinnerColon': 'Dinner:',
      'dash.dinnerShortColon': 'Dinner:',
      'dash.snacksColon': 'Snacks:',
      'dash.activeFallback': 'Active',
      'dash.co2Balance': 'Consumption balance',
      'dash.co2Today': 'Today: {val} kg',
      'dash.daysShort': '{n}D',

      // 7-Day Trend & Habit Matrix
      'dash.trendTitle': '7-Day Trend',
      'dash.trendChartAria': '7-day trend chart',
      'dash.pillKcal': 'Kcal',
      'dash.pillWeight': 'Weight',
      'dash.pillActivity': 'Activity',
      'dash.pillCo2': 'CO₂e',
      'dash.pillHabits': 'Habits',
      'dash.emptyHabits': 'No active habits configured.',
      'dash.setupArrow': 'Set up →',
      'dash.habitsDoneToday': '{done}/{total} done today',
      'dash.allHabitsCount': 'All habits ({count}) →',
      'dash.statusDone': 'Done',
      'dash.statusMissed': 'Missed',
      'dash.statusOpen': 'Open',
      'dash.emptyCalories': 'No calorie entries in the last 7 days',
      'dash.logMealBtn': '+ Log meal',
      'dash.healthPending': 'Health pending',
      'dash.curveLabel': 'Curve',
      'dash.goalLabel': 'Goal',
      'dash.emptyWeight': 'No weight measurements in the last 7 days',
      'dash.addWeightBtn': '+ Weight',
      'dash.noMeasurement': 'No measurement',
      'dash.oneMeasurement': '{count} measurement',
      'dash.emptyActivity': 'No workouts or active kcal in the last 7 days',
      'dash.startWorkoutBtn': 'Start workout',
      'dash.workoutCountTip': '{kcal} kcal · {count} workout(s)',
      'dash.emptyCo2': 'No CO₂e consumption data in the last 7 days',
      'dash.co2DashboardBtn': 'CO₂e Dashboard',
      'dash.habitAlcoholFree': 'Alcohol-free',
      'dash.habitNicotineFree': 'Nicotine-free',
      'dash.habitSertraline': 'Sertraline',
      'dash.habitCreatine': 'Creatine',
      'dash.habitSkincare': 'Skincare',
      'dash.habitShower': 'Shower',

      // Small modules (dashboard-charts, demo-storage, ui-select, timeline-mobility, materials-check, recipe-overhead-report)
      'dash.empty7d': 'No data in the last 7 days yet',
      'demo.seedLoadErr': 'Could not load demo seed (HTTP {status})',
      'demo.seedInvalid': 'Invalid demo seed structure.',
      'demo.resetToast': '🧪 Demo data reset',
      'demo.consumptionBlocked': 'Consumption documents are not forwarded to Stash.',
      'demo.alreadyCleared': 'Document already cleared with bank (cleared)',
      'vh.titleDefault': 'Value help',
      'vh.closeAria': 'Close',
      'vh.searchPlaceholder': 'Search or filter …',
      'vh.recentTitle': 'Recently used',
      'vh.allTitle': 'All entries',
      'vh.customSub': 'Use custom text',
      'vh.customBadge': 'New',
      'vh.empty': 'No matching entries found.',
      'tm.invalidJson': 'Invalid Timeline.json (semanticSegments or timelineObjects missing).',
      'tm.metaUnavailable': 'CO₂ master data unavailable.',
      'tm.noCostObjects': 'No active cost objects found in fin_cost_objects.',
      'tm.missingFactors': 'Missing factors in Stash: {list}',
      'tm.sending': 'Sending mobility CO₂ (Timeline) …',
      'tm.syncedSummary': 'Timeline: {days} day(s) / {rows} ledger entry/entries',
      'tm.missingFactorsSuffix': ' · Missing factors in Stash: {list}',
      'mc.defaultRecipe': 'Recipe',
      'mc.btnCheck': 'Check recipes for missing materials',
      'mc.statusNoMat': 'No material master',
      'mc.statusNoItem': 'Material without pantry item',
      'mc.noMacros': ' · no nutrition data in recipe',
      'mc.createBtn': 'Create',
      'mc.title': 'Check recipes',
      'mc.desc': 'Ingredients in existing recipes without a material master record — or without a pantry item when inventory tracking is active. Matched by EAN, name, or alias. "Create" never overwrites data or changes stock.',
      'mc.countAffected': '{count} ingredient(s) affected ({noMat} without material master)',
      'mc.allOk': 'All recipe ingredients have a material master record.',
      'mc.createAllBtn': 'Create all {count}',
      'ror.title': 'Monthly Overhead',
      'ror.mealCountOne': '{count} logged meal with cost split',
      'ror.mealCountMany': '{count} logged meals with cost split',
      'ror.prevMonthAria': 'Previous month',
      'ror.nextMonthAria': 'Next month',
      'ror.emptyMonth': 'No recipes with cost split logged in {month} yet.',
      'ror.energyLabel': 'Electricity',
      'ror.waterLabel': 'Water',
      'ror.wearLabel': 'Wear',
      'ror.wearSub': 'calc. depr.',
      'ror.fullCost': 'Full cost (Mat. {mat} + OH {oh})',
      'ror.co2Total': 'Total CO₂e (incl. utilities)',
      'ror.budgetSummary': 'Budget vs. actual (monthly advance)',
      'ror.energyPerMonth': 'Electricity €/mo',
      'ror.waterPerMonth': 'Water €/mo',
      'ror.energyBar': 'Electricity comparison',
      'ror.waterBar': 'Water comparison',
      'ror.budgetHint': 'Enter your monthly utility advance to see your meal share.',

      // Batch 2a: recipe-costing, materials-sync, auth, nonfood
      'rc.chartAria': 'Cost per serving trend',
      'rc.savingsMat': 'Savings vs. buying out (ingredients only)',
      'rc.savingsFull': 'Savings incl. time cost',
      'rc.hourlyRate': 'Implied "hourly wage" of cooking',
      'rc.mobBuy': 'Make or buy: Your rate ({rate}/h) exceeds the savings — buying out is cheaper unless the time is used otherwise.',
      'rc.mobMake': 'Make or buy: Cooking at home pays off, even valued at your hourly rate.',
      'rc.histTitle': 'Cost per serving (last 6 months, purchase prices)',
      'rc.histSince': '{pct}% since {label}',
      'rc.histEmpty': 'Price trend appears once all ingredients have purchases from at least two months.',
      'rc.cardTitle': 'Costing per serving',
      'rc.missingPriceWarn': 'Missing price for: {list} — total incomplete.',
      'rc.estimatedWarn': '≈ includes estimated prices ({list}).',
      'rc.tileMat': 'Material cost',
      'rc.tileIng': 'Ingredients',
      'rc.tileOh': 'Utilities',
      'rc.tileOhSub': 'Electricity & wear',
      'rc.tileTime': 'Time',
      'rc.tileTimeNone': 'no time set',
      'rc.tileTimeMin': '{mins} min',
      'rc.tileTimeOn': '{mins} min for {scale}',
      'rc.tileTotal': 'Total cost',
      'rc.tileFull': 'Full cost',
      'rc.perPortion': 'per serving',
      'rc.proteinPerEur': '{val} g protein/€',
      'rc.byIngSummary': 'Cost by ingredient ({count})',
      'rc.noPrice': 'no price',
      'rc.ohSummary': 'Utilities / overhead ({count})',
      'rc.rateLabel': 'Time rate €/h',
      'rc.marketLabel': 'Buy-out €/serving',
      'rc.footnote': 'Prices: moving average from pantry (COGS). Time rate applies to all recipes; prep time is counted once per batch.',
      'ms.idbUnavailable': 'IndexedDB unavailable',
      'ms.dbOpenErr': 'Cannot open mirror DB',
      'ms.offline': 'Offline — sync will resume once back online.',
      'ms.sentRows': '{count} rows sent',
      'ms.allUpToDate': 'Up to date',
      'ms.tablesMissing': 'Tables/columns missing — run SQL in Supabase SQL Editor ("Table SQL"), then "Sync now".',
      'ms.syncErr': 'Sync failed: {msg} — will retry later.',
      'ms.statusOff': 'Off — local data is not mirrored to tables.',
      'ms.lastSync': ' · last sync {when}',
      'ms.mirroredRows': ' · {total} rows mirrored',
      'ms.ready': 'Ready.',
      'ms.cardTitle': 'Relational mirror (Supabase)',
      'ms.on': 'On',
      'ms.off': 'Off',
      'ms.cardDesc': 'Master data, BOMs, and material documents mirrored to tables (analytics, Power BI). App remains local-first.',
      'ms.syncNow': 'Sync now',
      'ms.tableSql': 'Table SQL',
      'ms.sqlDesc': 'Run once in the Supabase SQL Editor, then click "Sync now".',
      'ms.copySql': 'Copy SQL',
      'auth.errEmailPass': 'Please enter email and password.',
      'auth.errPassLen': 'Password must be at least 6 characters long.',
      'auth.errEmail': 'Please enter an email address.',
      'auth.titleLogin': 'Sign in to Ember',
      'auth.titleSignup': 'Create a new Ember account',
      'auth.titleMagic': 'Sign in with Magic Link',
      'auth.titleReset': 'Reset password',
      'auth.submitLogin': 'Sign in',
      'auth.submitSignup': 'Sign up',
      'auth.submitMagic': 'Send sign-in link',
      'auth.submitReset': 'Send reset link',
      'auth.emailPh': 'Email address',
      'auth.passPh': 'Password',
      'auth.toLogin': 'Back to sign in',
      'auth.toSignup': 'Create account',
      'auth.forgot': 'Forgot password?',
      'auth.tryDemo': 'Try without login (Sandbox demo)',
      'auth.standaloneHint': '<strong class="text-zinc-400">ember</strong> works completely standalone · <strong class="text-zinc-400">Stash</strong> can optionally use the same account.',
      'auth.pleaseWait': 'Please wait…',
      'auth.signupSent': '✓ Confirmation email sent. Check your inbox and then sign in. (If this email already exists in Stash, sign in directly.)',
      'auth.magicSent': '✓ Magic link sent. Check your inbox.',
      'auth.resetSent': '✓ Password reset link sent. Check your inbox.',
      'auth.cardTitle': 'Ember Account <span class="text-zinc-400 font-normal">(Stash optional)</span>',
      'auth.signedIn': '✓ Signed in',
      'auth.demo': 'Sandbox demo',
      'auth.signedOut': 'Not signed in',
      'auth.signedInUser': 'Signed-in user',
      'auth.signOut': 'Sign out',
      'auth.cardHint': 'Use <strong class="text-zinc-200">ember</strong> completely standalone with your own account. If you also use <strong class="text-zinc-200">Stash</strong>, the same login works optionally.',
      'auth.signInUp': 'Sign in / Sign up',
      'nf.revLabel': 'Reversal {docId}: {name} undone',
      'nf.revToast': '{name} usage reversed (+{qty} {unit} restored)',
      'nf.emptyToast': '{name} is empty (0 {unit}) — usage not posted',
      'nf.errBook': 'Usage not posted: {err}',
      'nf.flagLabel': 'Non-food item (soap, cleaner …) — no nutrition data, excluded from food reporting',
      'nf.co2Reest': 'Re-estimate CO₂e',
      'nf.co2Auto': 'Auto-estimate CO₂e',
      'nf.habitLabel': 'Habit (trigger)',
      'nf.noHabit': '– no habit –',
      'nf.usesHint': 'Stock lasts for approx. <b class="text-white">{uses}×</b> {name}. Each check-off posts {amount}, undoing reverses the document.',
      'nf.pickHint': 'Pick a habit and amount — stock will then be deducted automatically on check-off.',
      'nf.createShowerBtn': 'Create and link "Shower" habit',
      'nf.estimating': 'Estimating …',
      'nf.co2Heuristic': 'CO₂e heuristic applied: {val} kg / {unit}',
      'nf.co2Estimated': 'CO₂e estimated: {val} kg / {unit}{reason}',
      'nf.summaryAccountBlocked': 'Control account {acc} cannot be posted directly — please select a sub-account (e.g. 1410).',

      // Batch 2b: materials-report
      'mr.last31': 'Showing the last 31 days with entries.',
      'mr.avgOverDays': 'Avg over {n} days with entries{extra}.',
      'mr.noMacroSnap': ' · {count} doc(s) without macro snapshot (cost only)',
      'mr.noConsDocs': 'No consumption documents in this period.',
      'mr.sumIng': 'Total {sum} across {count} ingredients.',
      'mr.noCons': 'No consumption in this period.',
      'mr.reachNone': 'no usage (30 days)',
      'mr.reachDays': 'lasts ~{days} days',
      'mr.stockFoot': '{top}{unval}Days of supply = stock ÷ 30-day avg usage.',
      'mr.stockTop': 'Top 25 of {count} items. ',
      'mr.stockUnval': '{count} items without valuation. ',
      'mr.noStock': 'No stock available.',
      'mr.noPrice': 'no price',
      'mr.priceMissing': 'Missing price for: {list}',
      'mr.priceEst': '≈ Estimated price for: {list} (replaced by receipt or goods receipt)',
      'mr.per100': 'per 100 g: {kcal} kcal · P {p} g · {cost}{ppe}{co2}{cmp}',
      'mr.recFoot': 'Cost per recipe (1×, {count} recipes) at current avg ingredient price, sorted by cost per 100 g.{incomp}',
      'mr.recIncomp': ' "≥" = at least one ingredient without a price; cost incomplete.',
      'mr.noRecBom': 'No recipes with bill of materials yet.',
      'mr.missingCount': '<b class="text-cyan-300">{n}</b> recipe ingredient(s) without a price',
      'mr.allPriced': 'All ingredients have a price',
      'mr.estCount': ' · {n} with estimated price',
      'mr.fillRunning': 'Searching …',
      'mr.fillBtn': 'Fill missing prices (estimate)',
      'mr.fillHint': 'Estimate: Open Prices (by barcode), otherwise typical supermarket price via AI. Real prices from receipts or stock intake replace them automatically.',
      'mr.pvFoot': '{top}Balance = purchases − usage ± stocktake (net stock change in period). Usage includes meal-prep ingredients.',
      'mr.pvTop': 'Top 20 of {count} items by purchase value. ',
      'mr.pvEmpty': 'No purchase or consumption documents in this period.',
      'mr.co2FromDb': 'Calculated with Stash emission factors.',
      'mr.co2Fallback': 'Calculated with default factors (uses Stash emission_factors automatically when signed in).',
      'mr.co2JournalBtn': 'Open CO₂ document journal',
      'mr.co2CorrBtn': 'CO₂e correction run (preview)',
      'mr.co2Empty': 'No CO₂-relevant consumption documents in this period.',
      'mr.cardDaily': 'Usage per day',
      'mr.cardCo2': 'CO₂ footprint (usage)',
      'mr.cardTop': 'Top ingredients by cost',
      'mr.cardStock': 'Stock value {val}',
      'mr.cardStockSub': 'current',
      'mr.cardRec': 'Recipe costs',
      'mr.cardRecSub': 'current price',
      'mr.cardBalance': 'Purchases vs. usage by item',

      // Batch 2c: household, habit-inventory
      'hh.enableInventory': 'Please enable the pantry module first.',
      'hh.assignItem': 'Please assign an item for "{name}" first.',
      'hh.stockZero': 'Stock is 0 — CO₂e logged only',
      'hh.syncToast': 'Household sync: {count} CO₂ entry/entries sent to Stash.',
      'hh.pickItemShort': 'Pick item',
      'hh.bookBtn': 'Post (−{qty} {unit})',
      'hh.pickItemOpt': '– select item –',
      'hh.noExtraOpt': '– no additive –',
      'hh.addExtraBtn': '+ Additive (e.g. fabric softener)',
      'hh.debitAccLabel': 'Debit account',
      'hh.extraDefault': 'Fabric softener / additive',
      'hh.summaryAccBlocked': 'Control account {acc} cannot be posted directly!',
      'hh.journalSubtitle': 'Last {count} actions incl. document, finance, and CO₂e status.',
      'hh.docLabel': 'Doc: <b class="text-zinc-200">{id}</b>',
      'hh.journalEmpty': 'No household actions posted yet.',
      'hh.handwashMeal': 'Hand dishwash ({meal})',
      'hh.handwashDefault': 'Hand dishwash',
      'hi.undoToast': '↺ {habit}: +{qty} {name} restored',
      'hi.qtyPositiveErr': '⚠️ {habit}: Deduction quantity must be > 0 — please check the link.',
      'hi.defaultLoc': 'Pantry',
      'hi.itemNotFound': '⚠️ {habit}: Linked item not found in {loc} — no deduction posted.',
      'hi.itemEmpty': '⚠️ {name} is empty (0 {unit}) in {loc} — no deduction posted{shop}',
      'hi.shortfallToast': '⚠️ {habit}: only {deduct} instead of {qty} of {name} available — stock now empty{shop}',
      'hi.nowEmptyToast': '⚠️ {name} now empty (0 {unit}) in {loc} — restock needed{shop}',
      'hi.lowStockToast': '⚠️ {name} running low: {stock}{days} left in {loc}{shop}',
      'hi.addedShopSuffix': ' · 🛒 On shopping list',
      'hi.auditTableMissing': 'Table habit_inventory_audit missing in Supabase (run SQL migration)',
      'hi.auditSynced': '☁️ {count} audit entry/entries synced',
      'hi.noItemLinkOpt': '– do not link an item –',
      'hi.modalTitle': 'Stock link: {name}',
      'hi.modalDesc': 'When checked off, the configured quantity is deducted automatically and cleanly reversed if undone.',
      'hi.sertralineTitle': 'No "Sertraline" found in medicine cabinet yet',
      'hi.sertralineDesc': 'Add Sertraline to your medicine cabinet to link it to this habit.',
      'hi.allLocations': 'All locations & categories',
      'hi.linkedItemLabel': 'Linked item (by unique item ID)',
      'hi.missingLinkedWarn': '⚠️ Note: The previously linked item (<code>{id}</code>) no longer exists in stock. Please reassign or remove the link.',
      'hi.btnBack': 'Back',
      'hi.btnSave': 'Save',
      'hi.linkRemoved': 'Link removed',
      'hi.qtyRequired': 'Please enter a deduction quantity > 0.',
      'hi.linkSaved': '✓ Link saved: −{qty} {name}',
      'hi.stockLinkRemoved': 'Stock link removed',
      'hi.noStockLink': 'No stock link',
      'hi.btnEditStock': '✎ Stock',
      'hi.btnAddStock': '+ Stock',
      'hi.sectionTitle': 'Pantry & Medicine Cabinet Link',
      'hi.linkSummary': '🔗 Link pantry / medicine cabinet item (optional)',
      'hi.allLocsShort': 'All locations',
      'hi.auditEmpty': 'No habit stock deductions logged yet.'
    }
  };

  // ---------- DYNAMIC PHRASE DICTIONARY (DE -> EN) ----------
  const EN_EXACT = {
    // Common UI & Actions
    'Speichern': 'Save',
    'Abbrechen': 'Cancel',
    'Schließen': 'Close',
    'Zurück': 'Back',
    'Fertig': 'Done',
    'Löschen': 'Delete',
    'Entfernen': 'Remove',
    'Bearbeiten': 'Edit',
    'Hinzufügen': 'Add',
    'Anlegen': 'Create',
    'Erstellen': 'Create',
    'Aktualisieren': 'Update',
    'Suchen': 'Search',
    'Suche': 'Search',
    'Filter': 'Filter',
    'Alle': 'All',
    'Keine': 'None',
    'Keine Einträge': 'No entries',
    'Keine Daten': 'No data',
    'Heute': 'Today',
    'Gestern': 'Yesterday',
    'Morgen': 'Tomorrow',
    'Woche': 'Week',
    'Monat': 'Month',
    'Jahr': 'Year',
    'Gesamt': 'Total',
    'Summe': 'Total',
    'Ziel': 'Goal',
    'Offen': 'Open',
    'Erledigt': 'Done',
    'Aktiv': 'Active',
    'Inaktiv': 'Inactive',
    'Standard': 'Default',
    'Details': 'Details',
    'Anzeigen': 'Show',
    'Ausblenden': 'Hide',
    'Exportieren': 'Export',
    'Importieren': 'Import',
    'Wiederherstellen': 'Restore',
    'Zurücksetzen': 'Reset',
    'Bestätigen': 'Confirm',
    'Weiter': 'Continue',
    'Ja': 'Yes',
    'Nein': 'No',
    'Optional': 'Optional',
    'Pflichtfeld': 'Required',
    'Laden…': 'Loading…',
    'Lädt…': 'Loading…',
    'Nach oben': 'Back to top',
    'Offline': 'Offline',
    'Online': 'Online',
    'Synchronisieren': 'Sync',
    'Jetzt synchronisieren': 'Sync now',
    'Einstellungen': 'Settings',
    'Übersicht': 'Overview',
    'Verlauf': 'History',
    'Statistik': 'Statistics',
    'Auswertung': 'Analysis',
    'Trends': 'Trends',
    'Notiz': 'Note',
    'Notizen': 'Notes',
    'Name': 'Name',
    'Datum': 'Date',
    'Uhrzeit': 'Time',
    'Zeit': 'Time',
    'Dauer': 'Duration',
    'Menge': 'Amount',
    'Einheit': 'Unit',
    'Kategorie': 'Category',
    'Status': 'Status',
    'Typ': 'Type',
    'Preis': 'Price',
    'Kosten': 'Cost',
    'Wert': 'Value',
    'Portion': 'Serving',
    'Portionen': 'Servings',
    'Gramm': 'Grams',

    // Navigation & Tabs
    'Startseite': 'Home',
    'Dashboard': 'Dashboard',
    'Essen': 'Food',
    'Ernährung': 'Nutrition',
    'Sport': 'Sport',
    'Training': 'Training',
    'Workouts': 'Workouts',
    'Habits': 'Habits',
    'Routinen': 'Routines',
    'Körper': 'Body',
    'Körperdaten': 'Body Data',
    'Lager': 'Pantry',
    'Bestand': 'Stock',
    'Einkauf': 'Shopping',
    'Einkaufsliste': 'Shopping List',
    'Einkaufsarchiv': 'Purchase Archive',
    'Rezepte': 'Recipes',
    'Neues Rezept': 'New Recipe',
    'Rezept speichern': 'Save Recipe',
    'Rezept löschen': 'Delete Recipe',
    'Rezept bearbeiten': 'Edit Recipe',
    'Rezept duplizieren': 'Duplicate Recipe',
    'Wochenplan': 'Meal Plan',
    'Essensplan': 'Meal Plan',
    'Plan': 'Plan',
    'Snacks': 'Snacks',
    'Snack': 'Snack',
    'Schnellzugriff': 'Quick Access',
    'Direktverzehr': 'Direct Log',
    'Mehr': 'More',
    'Stamm': 'Master Data',
    'Belege': 'Receipts',
    'Reporting': 'Reports',
    'Verbrauch': 'Consumption',
    'Zu/Abgang': 'In / Out',
    'Finanz-Export': 'Finance Export',
    'Module & Ansicht': 'Modules & View',
    'Tabs & Navigation anpassen': 'Customize Tabs & Navigation',
    'Header-Schnellzugriffe': 'Header Shortcuts',
    'Mein Profil': 'My Profile',
    'Backup & Sync': 'Backup & Sync',
    'Hell / Dunkel': 'Light / Dark',
    'Erinnerungen': 'Reminders',
    'Erinnerungen & Hinweise': 'Reminders & Notices',
    'Keine Erinnerungen': 'No reminders',

    // Dashboard & Nutrition
    'Tagesbilanz': 'Daily Balance',
    'Tages-Log': 'Daily Log',
    'Tagesziel': 'Daily Goal',
    'Tagesbedarf': 'Daily Needs',
    'Verbleibend': 'Remaining',
    'Übrig': 'Remaining',
    'Verbraucht': 'Burned',
    'Aufgenommen': 'Consumed',
    'Gegessen': 'Eaten',
    'Gegessen · loggen (Bon folgt)': 'Eaten · log (receipt follows)',
    'Grundumsatz': 'BMR',
    'Gesamtumsatz': 'TDEE',
    'Aktivitätskalorien': 'Active calories',
    'Kalorien': 'Calories',
    'Kalorien & Makros': 'Calories & Macros',
    'Kalorien- & Makroziele': 'Calorie & Macro Goals',
    'Kalorien- & Makroziele anpassen →': 'Adjust calorie & macro goals →',
    'Protein': 'Protein',
    'Eiweiß': 'Protein',
    'Kohlenhydrate': 'Carbs',
    'Fett': 'Fat',
    'Ballaststoffe': 'Fiber',
    'Zucker': 'Sugar',
    'Salz': 'Salt',
    'Wasser': 'Water',
    'Wasserziel': 'Water Goal',
    'Flüssigkeit': 'Hydration',
    'Frühstück': 'Breakfast',
    'Mittagessen': 'Lunch',
    'Abendessen': 'Dinner',
    'Zwischenmahlzeit': 'Snack',
    'Mahlzeit': 'Meal',
    'Mahlzeiten': 'Meals',
    'Mahlzeit loggen': 'Log meal',
    'Mahlzeit hinzufügen': 'Add meal',
    'Zutaten': 'Ingredients',
    'Zutat': 'Ingredient',
    'Zutat hinzufügen': 'Add ingredient',
    'Zutatenliste': 'Ingredient list',
    'Zubereitung': 'Preparation',
    'Zubereitungszeit': 'Prep time',
    'Nährwerte': 'Nutrition Facts',
    'je 100 g': 'per 100 g',
    'je 100 ml': 'per 100 ml',
    'pro Portion': 'per serving',
    'Einkaufsliste leeren': 'Clear shopping list',
    'Auf die Einkaufsliste': 'Add to shopping list',
    'Barcode-Scanner': 'Barcode Scanner',
    'Barcode scannen': 'Scan barcode',
    'Bon scannen': 'Scan receipt',
    'Foto-Analyse': 'Photo Analysis',
    'KI-Import': 'AI Import',
    'Spracheingabe': 'Voice Input',
    'Neu scannen': 'Scan again',
    'Kamera wird gestartet…': 'Starting camera…',
    'Zum Lagerbestand': 'Add to pantry',
    'Ins Rezept übernehmen': 'Add to recipe',
    '+ Als Snack speichern': '+ Save as snack',
    '+ Ins Tages-Log': '+ Add to daily log',
    'Menge in Gramm': 'Amount in grams',
    'Menge in ml': 'Amount in ml',
    'Kein Eintrag vorhanden': 'No entry yet',
    'Noch keine Einträge für heute.': 'No entries for today yet.',
    'Noch keine Rezepte vorhanden.': 'No recipes yet.',

    // Profile & Body
    'Anzeigename (Begrüßung)': 'Display name (greeting)',
    'Männlich': 'Male',
    'Weiblich': 'Female',
    'Alter (Jahre)': 'Age (years)',
    'Größe (cm)': 'Height (cm)',
    'Gewicht': 'Weight',
    'Gewicht aktuell (kg)': 'Current weight (kg)',
    'Zielgewicht (kg, optional)': 'Target weight (kg, optional)',
    'Zielgewicht': 'Target weight',
    'Alltagsfaktor': 'Activity factor',
    'Beruf & Alltag': 'Work & Daily Life',
    'Abnehmen': 'Lose weight',
    'Halten': 'Maintain',
    'Aufbauen': 'Build muscle',
    'Zunehmen': 'Gain weight',
    '✓ Profil speichern': '✓ Save Profile',
    'Foto wählen': 'Choose photo',
    'Vergrößern': 'Enlarge',
    'Foto entfernen': 'Remove photo',
    'Körperfett': 'Body fat',
    'Muskelmasse': 'Muscle mass',
    'Bio-Alter': 'Bio age',
    'Gewichtsverlauf': 'Weight History',
    'Gewicht eintragen': 'Log weight',

    // Habits & Routines
    'Alkohol': 'Alcohol',
    'Zigaretten': 'Cigarettes',
    'Vape': 'Vape',
    'Nikotin': 'Nicotine',
    'Kreatin': 'Creatine',
    'Skincare': 'Skincare',
    'Sertralin': 'Sertraline',
    'Duschen': 'Shower',
    'Clean': 'Clean',
    'Konsum': 'Consumed',
    'Nikotinfrei': 'Nicotine-free',
    'Alkoholfrei': 'Alcohol-free',
    'Gewohnheiten': 'Habits',
    'Neue Gewohnheit': 'New habit',
    'Eigenes Habit': 'Custom habit',
    'Streak': 'Streak',
    'Serie': 'Streak',
    'Ruhetag': 'Rest day',
    'Ruhetage': 'Rest days',
    'Trainingstag': 'Training day',
    'Trainingstage': 'Training days',
    'Pause': 'Rest',
    'Alarm aus': 'Stop alarm',

    // Sport
    'Laufen': 'Running',
    'Joggen': 'Jogging',
    'Fußball': 'Soccer',
    'Krafttraining': 'Strength training',
    'Gym / Krafttraining': 'Gym / Strength',
    'Surfen / Mobility': 'Surfing / Mobility',
    'Radfahren': 'Cycling',
    'Schwimmen': 'Swimming',
    'Spazieren': 'Walking',
    'Distanz': 'Distance',
    'Pace': 'Pace',
    'Satz': 'Set',
    'Sätze': 'Sets',
    'Wiederholungen': 'Reps',
    'Übung': 'Exercise',
    'Übungen': 'Exercises',
    'Workout starten': 'Start workout',
    'Workout beenden': 'Finish workout',
    'Workout speichern': 'Save workout',
    'Workout löschen': 'Delete workout',
    'Wochenziel': 'Weekly goal',
    'Aktivitäten': 'Activities',

    // Backup & Sync
    'Sync-Key': 'Sync Key',
    'Mit Sync-Key anmelden': 'Sign in with Sync Key',
    'Wie sichere ich meine Daten?': 'How do I back up my data?',
    'Kein Sync-Key hinterlegt – neue Daten werden nicht gesichert.': 'No Sync Key set — new data will not be backed up.',
    'Backup exportieren': 'Export backup',
    'Backup importieren': 'Import backup',
    'JSON exportieren': 'Export JSON',
    'CSV exportieren': 'Export CSV',
    'Excel exportieren': 'Export Excel',
    'Alle Daten löschen': 'Delete all data',
    'Abmelden': 'Sign out',
    'Anmelden': 'Sign in',
    'Passwort': 'Password',
    'E-Mail': 'Email',

    // Weekdays & Months (short & full)
    'Montag': 'Monday',
    'Dienstag': 'Tuesday',
    'Mittwoch': 'Wednesday',
    'Donnerstag': 'Thursday',
    'Freitag': 'Friday',
    'Samstag': 'Saturday',
    'Sonntag': 'Sunday',
    'Januar': 'January',
    'Februar': 'February',
    'März': 'March',
    'Mai': 'May',
    'Juni': 'June',
    'Juli': 'July',
    'Oktober': 'October',
    'Dezember': 'December',

    // Additional Dashboard, Food, Pantry, Sport & Modules
    'KALORIEN-BILANZ': 'CALORIE BALANCE',
    'AUFGENOMMENE MAKROS': 'MACROS CONSUMED',
    'AKTIVITÄT & MAHLZEITEN': 'ACTIVITY & MEALS',
    'Grundbedarf': 'BMR',
    'Grundbedarf:': 'BMR:',
    'Gesamtverbrauch': 'Total Burn',
    'Gesamtbedarf': 'Total Need',
    'Erwarteter Bedarf': 'Expected Need',
    'Aktivität:': 'Activity:',
    'Aktivität': 'Activity',
    'Aufnahme': 'Intake',
    'Aufnahme:': 'Intake:',
    'Aufgenommene Kalorien': 'Calories consumed',
    'Kalorienaufnahme:': 'Calorie intake:',
    'Erwartet': 'Expected',
    'Erwartet:': 'Expected:',
    'Bedarf:': 'Need:',
    'Schätzung': 'Estimate',
    'Proteine': 'Protein',
    'Fette': 'Fats',
    '+ Erfassen': '+ Log',
    'Erfassen': 'Log',
    'Details ›': 'Details ›',
    'Schritte:': 'Steps:',
    'Aktivzeit:': 'Active time:',
    'Frühstück:': 'Breakfast:',
    'Mittagessen:': 'Lunch:',
    'Mittag:': 'Lunch:',
    'Abendessen:': 'Dinner:',
    'Abend:': 'Dinner:',
    'Snacks:': 'Snacks:',
    '7-Tage-Verlauf': '7-Day Trend',
    'Verbrauchsbilanz': 'Consumption balance',
    'Health ausstehend': 'Health pending',
    'Training starten': 'Start workout',
    'Tippe oder fahre über Ringsegmente & Delta für Details': 'Tap or hover over ring segments & delta for details',
    'Defizit': 'Deficit',
    'Überschuss': 'Surplus',
    'Ausgeglichen': 'Balanced',
    'drüber': 'over',
    'Eintrag': 'Entry',
    'Einträge': 'Entries',
    'Heute erledigt': 'Done today',
    'Alle anzeigen': 'Show all',
    'Weniger anzeigen': 'Show less',
    'Hinzugefügt': 'Added',
    'Noch keine Daten': 'No data yet',
    'Fehler': 'Error',
    'Hinweis': 'Note',
    'Warnung': 'Warning',
    'Erfolgreich': 'Success',
    'Bestätigt': 'Confirmed',
    'Storniert': 'Cancelled',
    'Gebucht': 'Posted',
    'Entwurf': 'Draft',
    'Archiv': 'Archive',
    'Einkäufe': 'Purchases',
    'Kassenbon': 'Receipt',
    'Kassenbons': 'Receipts',
    'Lieferant': 'Supplier',
    'Geschäft': 'Store',
    'Laden': 'Store',
    'Betrag': 'Amount',
    'MwSt': 'VAT',
    'Pfand': 'Deposit',
    'Rabatt': 'Discount',
    'Gesamtpreis': 'Total price',
    'Stück': 'pcs',
    'Packung': 'Pack',
    'Flasche': 'Bottle',
    'Dose': 'Can',
    'Becher': 'Cup',
    'Scheibe': 'Slice',
    'Mindesthaltbarkeitsdatum': 'Best before',
    'MHD': 'Best before',
    'Verderb': 'Spoilage',
    'Verschwendung': 'Waste',
    'Inventur': 'Stocktake',
    'Nachkaufen': 'Restock',
    'Kritisch': 'Critical',
    'Niedrig': 'Low',
    'Ausreichend': 'Sufficient',
    'Voll': 'Full',
    'Leer': 'Empty',
    'Vorkochen': 'Meal prep',
    'Gekocht': 'Cooked',
    'Roh': 'Raw',
    'Lagerwert': 'Stock value',
    'Reichweite': 'Days of supply',
    'Ladenhüter': 'Slow movers',
    'Zutaten prüfen': 'Check ingredients',
    'Dublettenprüfung': 'Duplicate check',
    'Materialstamm': 'Material master',
    'Stückliste': 'Bill of materials',
    'Kalkulation je Portion': 'Costing per serving',
    'Zeitaufwand': 'Prep time',
    'Verlauf laden': 'Load history',
    'Erinnerungen öffnen': 'Open reminders',
    'Noch kein Eintrag': 'No entry yet',
    'Neu': 'New',
    'Weiteres': 'More',
    'Übung hinzufügen': 'Add exercise',
    'Satz hinzufügen': 'Add set',
    'Letztes Training': 'Last workout',
    'Neues Training': 'New workout',
    'Trainingsplan': 'Training plan',
    'Trainingspläne': 'Training plans',
    'Verlauf & PRs': 'History & PRs',
    'Ausrüstung': 'Equipment',
    'Schuhe': 'Shoes',
    'Diagnostik': 'Diagnostics',
    'Dokumente': 'Documents',
    'Apotheke': 'Pharmacy',
    'Haushalt': 'Household',
    'Orte': 'Places',
    'Mobilität': 'Mobility',
    'Umwelt': 'Environment',
    'Bilanz': 'Balance',
    'Export': 'Export',
    'Import': 'Import',
    'Kopieren': 'Copy',
    'Einfügen': 'Paste',
    'Duplizieren': 'Duplicate',
    'Teilen': 'Share',
    'Drucken': 'Print',
    'Herunterladen': 'Download',
    'Hochladen': 'Upload',
    'Tage': 'Days',
    'Tag': 'Day',
    'Wochen': 'Weeks',
    'Monate': 'Months',
    'Jahre': 'Years',
    'Heute:': 'Today:',
    'Gestern:': 'Yesterday:'
  };

  const EN_PATTERNS = [
    [/^(\d+)\s*Eintr(?:äge|ag)$/, (_, n) => `${n} ${n === '1' ? 'entry' : 'entries'}`],
    [/^(\d+)\s*Tage$/, (_, n) => `${n} days`],
    [/^(\d+)\s*Tag$/, (_, n) => `${n} day`],
    [/^(\d+)\s*Std\.?$/, (_, n) => `${n} h`],
    [/^(\d+)\s*Min\.?$/, (_, n) => `${n} min`],
    [/^(\d+)\s*Sek\.?$/, (_, n) => `${n} sec`],
    [/^(\d+)\s*Rezept(?:e)?$/, (_, n) => `${n} ${n === '1' ? 'recipe' : 'recipes'}`],
    [/^(\d+)\s*Zutat(?:en)?$/, (_, n) => `${n} ${n === '1' ? 'ingredient' : 'ingredients'}`],
    [/^(\d+)\s*Artikel$/, (_, n) => `${n} ${n === '1' ? 'item' : 'items'}`],
    [/^(\d+)\s*Portion(?:en)?$/, (_, n) => `${n} ${n === '1' ? 'serving' : 'servings'}`],
    [/^(\d+)\s*Einheit(?:en)?$/, (_, n) => `${n} ${n === '1' ? 'unit' : 'units'}`],
    [/^noch\s+([\d.,]+)\s*kcal$/i, (_, n) => `${n} kcal left`],
    [/^([\d.,]+)\s*kcal\s+übrig$/i, (_, n) => `${n} kcal left`],
    [/^([\d.,]+)\s*kcal\s+darüber$/i, (_, n) => `${n} kcal over`],
    [/^Zuletzt aktualisiert:\s*(.+)$/, (_, ts) => `Last updated: ${ts}`],
    [/^Zuletzt synchronisiert:\s*(.+)$/, (_, ts) => `Last synced: ${ts}`],
    [/^Hallo(?:,\s*(.+))?!$/, (_, name) => name ? `Hello, ${name}!` : 'Hello!'],
    [/^Guten Morgen(?:,\s*(.+))?!$/, (_, name) => name ? `Good morning, ${name}!` : 'Good morning!'],
    [/^Guten Tag(?:,\s*(.+))?!$/, (_, name) => name ? `Good afternoon, ${name}!` : 'Good afternoon!'],
    [/^Guten Abend(?:,\s*(.+))?!$/, (_, name) => name ? `Good evening, ${name}!` : 'Good evening!'],
    [/^Aktuellste Version \((.+)\)$/, (_, v) => `Latest version (${v})`],
    [/^Offline · lokal gespeichert \((\d+) offen\)$/, (_, n) => `Offline · saved locally (${n} pending)`],
    [/^(\d+)\s*offen$/, (_, n) => `${n} pending`],
    [/^Vor\s+(\d+)\s*Min\.?$/, (_, n) => `${n} min ago`],
    [/^Vor\s+(\d+)\s*Std\.?$/, (_, n) => `${n} h ago`],
    [/^Vor\s+(\d+)\s*Tag(?:en)?$/, (_, n) => `${n} ${n === '1' ? 'day' : 'days'} ago`],
    [/^Vergangener Tag \((.+)\)$/, (_, d) => `Past Day (${d})`],
    [/^Auf (.+) belassen$/, (_, d) => `Keep on ${d}`],
    [/^je\s+([\d.,]+)\s*g$/, (_, n) => `per ${n} g`],
    [/^je\s+([\d.,]+)\s*ml$/, (_, n) => `per ${n} ml`],
    [/^(\d+)%\s*gedeckt\s*·\s*(.+)$/, (_, p, src) => `${p}% covered · ${src === 'Schätzung' ? 'Estimate' : src}`],
    [/^(\d+)%\s*vom Ziel$/, (_, p) => `${p}% of goal`],
    [/^(\d+)%\s*·\s*drüber$/, (_, p) => `${p}% · over`],
    [/^\(aktuell:?\s*(.+)\)$/, (_, v) => `(current ${v})`],
    [/^aktuell\s+(.+)$/, (_, v) => `current ${v}`],
    [/^(\d+)\/(\d+)\s+heute erledigt$/, (_, a, b) => `${a}/${b} done today`],
    [/^Alle Habits \((\d+)\)\s*→$/, (_, n) => `All habits (${n}) →`],
    [/^([\d.,]+)\s*Schritte$/, (_, n) => `${n} steps`],
    [/^([\d.,]+)\s*Min\.\s*Training$/, (_, n) => `${n} min workout`],
    [/^([\d.,]+)\s*Min\.$/, (_, n) => `${n} min`],
    [/^([\d.,]+)\s*kcal\s+Defizit$/, (_, n) => `${n} kcal deficit`],
    [/^([\d.,]+)\s*kcal\s+Überschuss$/, (_, n) => `${n} kcal surplus`],
    [/^[−-]([\d.,]+)\s*kcal\s+Defizit$/, (_, n) => `−${n} kcal deficit`],
    [/^\+([\d.,]+)\s*kcal\s+Überschuss$/, (_, n) => `+${n} kcal surplus`],
    [/^([\d.,]+)\s*kcal\s+Ausgeglichen$/, (_, n) => `${n} kcal balanced`],
    [/^Heute\s*·\s*(\d+)\.\s*(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)$/, (_, d, m) => {
      const mm = { Januar: 'January', Februar: 'February', März: 'March', April: 'April', Mai: 'May', Juni: 'June', Juli: 'July', August: 'August', September: 'September', Oktober: 'October', November: 'November', Dezember: 'December' };
      return `Today · ${mm[m] || m} ${d}`;
    }],
    [/^Gestern\s*·\s*(\d+)\.\s*(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)$/, (_, d, m) => {
      const mm = { Januar: 'January', Februar: 'February', März: 'March', April: 'April', Mai: 'May', Juni: 'June', Juli: 'July', August: 'August', September: 'September', Oktober: 'October', November: 'November', Dezember: 'December' };
      return `Yesterday · ${mm[m] || m} ${d}`;
    }]
  ];

  const EN_SUBPAIRS = [
    ['Kalorien- & Makroziele', 'Calorie & Macro Goals'],
    ['Tagesbilanz', 'Daily Balance'],
    ['Einkaufsliste', 'Shopping List'],
    ['Körperdaten', 'Body Data'],
    ['Lagerbestand', 'Pantry Stock'],
    ['Gewichtsverlauf', 'Weight History'],
    ['Keine Einträge', 'No entries'],
    ['Noch keine ', 'No '],
    [' erfolgreich gespeichert', ' saved successfully'],
    [' gespeichert', ' saved'],
    [' gelöscht', ' deleted'],
    [' aktualisiert', ' updated'],
    [' angelegt', ' created'],
    [' entfernt', ' removed'],
    [' konnte nicht ', ' could not '],
    [' Bitte ', ' Please '],
    [' kcal Defizit', ' kcal deficit'],
    [' kcal Überschuss', ' kcal surplus'],
    [' g Protein', ' g protein'],
    [' g Fett', ' g fat'],
    [' g Kohlenhydrate', ' g carbs'],
    ['(Ziel: ', '(Goal: '],
    ['Ziel: ', 'Goal: '],
    ['Trainingstage', 'training days'],
    ['Trainingstag', 'training day'],
    ['Ruhetage', 'rest days'],
    ['Ruhetag', 'rest day'],
    ['offen', 'open']
  ];

  // ---------- CORE HELPERS ----------
  function normalizeLang(val) {
    const s = String(val || '').trim().toLowerCase();
    if (s === 'en' || s.startsWith('en-') || s.startsWith('en_')) return 'en';
    if (s === 'de' || s.startsWith('de-') || s.startsWith('de_')) return 'de';
    return null;
  }

  function detectBrowserLanguage() {
    try {
      const list = [];
      if (typeof navigator !== 'undefined') {
        if (Array.isArray(navigator.languages) && navigator.languages.length) {
          list.push(...navigator.languages);
        }
        if (navigator.language) list.push(navigator.language);
      }
      if (list.length > 0) {
        const preferred = String(list[0] || '').trim().toLowerCase();
        if (preferred.startsWith('en')) return 'en';
      }
    } catch (e) {}
    return 'de';
  }

  /**
   * Initialization priority:
   * 1. Saved valid language ('de' | 'en') in fuel_and_flow_v4 -> use it
   * 2. Existing legacy fuel_and_flow_v4 WITHOUT language field -> silently 'de'
   * 3. Fresh start without existing profile -> detect browser language ('en*' -> 'en', else 'de')
   */
  function resolveInitialLanguage(rawStateObj, hasExistingProfile) {
    if (rawStateObj && typeof rawStateObj === 'object') {
      const explicit = normalizeLang(rawStateObj.language);
      if (explicit) return explicit;
    }
    if (hasExistingProfile) return 'de';
    return detectBrowserLanguage();
  }

  function getLanguage() {
    return currentLang;
  }

  function getLocale(lang) {
    const l = normalizeLang(lang) || currentLang;
    return l === 'en' ? 'en-US' : 'de-DE';
  }

  function formatNumber(value, opts) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '0';
    try {
      return new Intl.NumberFormat(getLocale(), opts || { maximumFractionDigits: 0 }).format(n);
    } catch (e) {
      return String(Math.round(n));
    }
  }

  function formatDate(dateInput, opts) {
    const d = dateInput instanceof Date ? dateInput : (() => {
      const parts = String(dateInput || '').split('-').map(Number);
      if (parts.length === 3 && !parts.some(isNaN)) {
        return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
      }
      return new Date(dateInput);
    })();
    if (!(d instanceof Date) || Number.isNaN(d.getTime())) return String(dateInput || '');
    try {
      return new Intl.DateTimeFormat(getLocale(), opts || { day: 'numeric', month: 'long' }).format(d);
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }

  function formatTime(dateInput, opts) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (!(d instanceof Date) || Number.isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat(getLocale(), opts || { hour: '2-digit', minute: '2-digit' }).format(d);
    } catch (e) {
      return '';
    }
  }

  function getShortWeekdays(lang) {
    const loc = getLocale(lang);
    const out = [];
    // 2024-01-07 is a Sunday (jsDay 0)
    for (let i = 0; i < 7; i++) {
      const d = new Date(2024, 0, 7 + i, 12, 0, 0);
      try {
        out.push(new Intl.DateTimeFormat(loc, { weekday: 'short' }).format(d).replace('.', ''));
      } catch (e) {
        out.push(loc.startsWith('en') ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i] : ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][i]);
      }
    }
    return out;
  }

  function setLanguage(lang) {
    const next = normalizeLang(lang) || DEFAULT_LANG;
    currentLang = next;
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = next;
    }
    return currentLang;
  }

  function t(key, params) {
    const dict = I18N_DICTS[currentLang] || I18N_DICTS[DEFAULT_LANG];
    const fallback = I18N_DICTS[DEFAULT_LANG] || {};
    let str = Object.prototype.hasOwnProperty.call(dict, key)
      ? dict[key]
      : (Object.prototype.hasOwnProperty.call(fallback, key) ? fallback[key] : key);
    if (params && typeof params === 'object') {
      Object.keys(params).forEach((k) => {
        str = String(str).split(`{${k}}`).join(String(params[k] ?? ''));
      });
    }
    return str;
  }

  function translateTextDeToEn(raw) {
    if (typeof raw !== 'string') return raw;
    const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!match) return raw;
    const [, lead, trimmed, trail] = match;
    if (!trimmed) return raw;

    if (Object.prototype.hasOwnProperty.call(EN_EXACT, trimmed)) {
      return lead + EN_EXACT[trimmed] + trail;
    }
    for (let i = 0; i < EN_PATTERNS.length; i++) {
      const [rx, rep] = EN_PATTERNS[i];
      if (rx.test(trimmed)) {
        return lead + trimmed.replace(rx, rep) + trail;
      }
    }
    let out = trimmed;
    let changed = false;
    for (let i = 0; i < EN_SUBPAIRS.length; i++) {
      const [deSub, enSub] = EN_SUBPAIRS[i];
      if (out.includes(deSub)) {
        out = out.split(deSub).join(enSub);
        changed = true;
      }
    }
    return changed ? (lead + out + trail) : raw;
  }

  function applyAttributeTranslations(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    const nodes = (sel) => {
      const out = [];
      if (root.matches && root.matches(sel)) out.push(root);
      const list = root.querySelectorAll(sel);
      for (let i = 0; i < list.length; i++) out.push(list[i]);
      return out;
    };

    nodes('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) {
        const next = t(key);
        if (el.textContent !== next) el.textContent = next;
      }
    });

    nodes('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (key) {
        const next = t(key);
        if (el.innerHTML !== next) el.innerHTML = next;
      }
    });

    nodes('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });

    nodes('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      if (key) el.setAttribute('title', t(key));
    });

    nodes('[data-i18n-aria-label]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria-label');
      if (key) el.setAttribute('aria-label', t(key));
    });
  }

  function applyFallbackPhraseTranslations(root, storeOriginals) {
    if (!root || typeof document === 'undefined' || typeof document.createTreeWalker !== 'function') return;
    const targetIsEn = currentLang === 'en';
    const attrs = ['placeholder', 'title', 'aria-label'];
    const els = root.querySelectorAll ? [root, ...root.querySelectorAll('*')] : [];

    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      if (!el || !el.getAttribute) continue;
      if (el.id === 'langToggleBtn' || el.closest?.('#langToggleBtn') || el.closest?.('[data-i18n-ignore]')) continue;
      for (let a = 0; a < attrs.length; a++) {
        const attr = attrs[a];
        if (el.hasAttribute(`data-i18n-${attr}`)) continue;
        const cur = el.getAttribute(attr);
        if (cur === null) continue;
        const origKey = `data-orig-${attr}`;
        if ((storeOriginals || targetIsEn) && !el.hasAttribute(origKey)) {
          el.setAttribute(origKey, cur);
        }
        const baseVal = el.hasAttribute(origKey) ? el.getAttribute(origKey) : cur;
        const nextVal = targetIsEn ? translateTextDeToEn(baseVal) : baseVal;
        if (cur !== nextVal) el.setAttribute(attr, nextVal);
      }
    }

    const walker = document.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent) continue;
      const tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'CODE' || tag === 'PRE') continue;
      if (parent.hasAttribute('data-i18n') || parent.hasAttribute('data-i18n-html')) continue;
      if (parent.id === 'langToggleBtn' || parent.closest?.('#langToggleBtn') || parent.closest?.('[data-i18n-ignore]')) continue;
      if (parent.closest?.('[data-i18n]') && parent.closest('[data-i18n]') === parent) continue;

      if ((storeOriginals || targetIsEn) && node._origDe === undefined) {
        node._origDe = node.nodeValue;
      }
      const baseText = node._origDe !== undefined ? node._origDe : node.nodeValue;
      const nextText = targetIsEn ? translateTextDeToEn(baseText) : baseText;
      if (node.nodeValue !== nextText) {
        node.nodeValue = nextText;
      }
    }
  }

  /**
   * Apply translations to a DOM root (default: document).
   * Handles data-i18n, data-i18n-html, data-i18n-placeholder,
   * data-i18n-title, data-i18n-aria-label, <html lang="...">,
   * and dynamic phrase translation for templates without explicit keys.
   */
  function applyTranslations(root, opts) {
    if (typeof document === 'undefined' || isApplying) return;
    const target = root || document;
    const storeOriginals = Boolean(opts && opts.storeOriginals);
    isApplying = true;
    try {
      if (document.documentElement && document.documentElement.lang !== currentLang) {
        document.documentElement.lang = currentLang;
      }
      if (target === document || target === document.documentElement) {
        document.title = t('app.title');
      }
      const attrRoot = target === document ? document.documentElement : target;
      applyAttributeTranslations(attrRoot);
      if (opts && opts.skipFallback) return;
      const textRoot = target === document ? document.body : target;
      if (textRoot) applyFallbackPhraseTranslations(textRoot, storeOriginals);
    } finally {
      isApplying = false;
    }
  }

  // Expose public API
  const EmberI18n = {
    SUPPORTED_LANGS,
    DEFAULT_LANG,
    DICTS: I18N_DICTS,
    EN_EXACT,
    EN_PATTERNS,
    normalizeLang,
    detectBrowserLanguage,
    resolveInitialLanguage,
    getLanguage,
    setLanguage,
    getLocale,
    formatNumber,
    formatDate,
    formatTime,
    getShortWeekdays,
    t,
    translateTextDeToEn,
    applyTranslations
  };

  global.EmberI18n = EmberI18n;
  global.t = t;
  global.applyTranslations = applyTranslations;
  global.formatNumber = formatNumber;
  global.formatDate = formatDate;
  global.formatTime = formatTime;
  global.detectBrowserLanguage = detectBrowserLanguage;
  global.resolveInitialLanguage = resolveInitialLanguage;
})(typeof window !== 'undefined' ? window : globalThis);
