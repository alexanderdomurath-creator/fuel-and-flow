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
      'nav.settings': 'Einstellungen'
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
      'nav.settings': 'Settings'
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
    'Dezember': 'December'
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
    [/^je\s+([\d.,]+)\s*ml$/, (_, n) => `per ${n} ml`]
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
    t,
    translateTextDeToEn,
    applyTranslations
  };

  global.EmberI18n = EmberI18n;
  global.t = t;
  global.applyTranslations = applyTranslations;
  global.detectBrowserLanguage = detectBrowserLanguage;
  global.resolveInitialLanguage = resolveInitialLanguage;
})(typeof window !== 'undefined' ? window : globalThis);
