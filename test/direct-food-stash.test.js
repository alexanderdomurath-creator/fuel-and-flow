// Ausführen: node test/direct-food-stash.test.js (synthetische Beispieldaten)
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext([
  'inventory.js',
  'belege.js',
  'assets.js',
  'finance-export.js',
  'finance-link.js',
  'waste-ledger.js'
]);

ctx.eval(`
  state.settings.inventoryEnabled = true;
  state.settings.modules = { sportReceipts: true, finance: true };
  state.logs = {};
  state.inventory = {
    'espresso_stamm': {
      foodId: 'espresso_stamm',
      name: 'Espresso',
      unit: 'ml',
      unitSize: 30,
      currentGrams: 0,
      totalValue: 0,
      avgPricePer100g: 0,
      nutr: { kcal100: 10, p100: 0.5, c100: 1.5, f100: 0, est: false }
    }
  };
  state.receiptAliases = {
    'cappuccino': { foodId: '', packSizeGrams: 250, consType: 'STOCK' }
  };
  flState.accounts = [
    { id: '1400', name: 'Lebensmittel-Vorrat', account_class: 'asset' },
    { id: '4500', name: 'Freizeit, Sport & Gastronomie', account_class: 'expense' },
    { id: '4510', name: 'Essen', account_class: 'expense' },
    { id: '1320', name: 'Pfandguthaben', account_class: 'asset' },
    { id: '1900', name: 'Verrechnung ember', account_class: 'clearing' }
  ];
  flState.costObjects = [
    { id: 'co-alltag', code: '1100-ALLTAG', name: 'Alltag', type: 'COST_CENTER', is_active: true }
  ];
  function getTodayStr() { return '2026-12-13'; }
  function ensureDayLog(d) {
    if (!state.logs[d]) state.logs[d] = { entries: [] };
    return state.logs[d];
  }
  function closeModal() {}
  function openModal() {}
  function showToast() {}
  function render() {}
  function invDocGoto() {}
`);

// 1. BL-12: Auswärtsmodus + Gastro-Händler erzwingen DIRECT_FOOD und logToDaily: true (auch bei Alias STOCK)
ctx.eval(`localStorage.setItem(INV_OUTSIDE_KEY, String(Date.now() + 3600000));`);
ctx.invBuildDraft({
  store: 'Bäckerei Junge',
  date: '2026-12-13',
  totalAmount: 7.45,
  items: [
    {
      rawName: 'CAPPUCCINO',
      normalizedName: 'Cappuccino',
      consumptionType: 'STOCK',
      quantity: 1,
      unit: 'ml',
      packSizeGrams: 250,
      totalPrice: 3.60,
      category: 'Getränke',
      nutritionEstimate: { estimatedGrams: 250, kcal: 120, protein: 6, carbs: 10, fat: 6, confidence: 'high' }
    },
    {
      rawName: 'BELEGTES BROETCHEN',
      normalizedName: 'Belegtes Brötchen',
      consumptionType: 'STOCK',
      quantity: 1,
      unit: 'g',
      packSizeGrams: 180,
      totalPrice: 3.60,
      category: 'Backwaren',
      nutritionEstimate: { estimatedGrams: 180, kcal: 420, protein: 16, carbs: 45, fat: 18, confidence: 'medium' }
    },
    {
      rawName: 'PFAND BECHER',
      normalizedName: 'Pfand',
      consumptionType: 'NON_FOOD',
      accountTag: 'DEPOSIT',
      quantity: 1,
      unit: 'g',
      packSizeGrams: 0,
      totalPrice: 0.25,
      category: 'Sonstiges'
    }
  ]
});

let draft = ctx.eval('invDraft');
assert.strictEqual(draft.items[0].consumptionType, 'DIRECT_FOOD', 'BL-12: Cappuccino muss auf DIRECT_FOOD stehen');
assert.strictEqual(draft.items[0].logToDaily, true, 'BL-12: Daily-Log-Checkbox muss voraktiviert sein');
assert.strictEqual(draft.items[1].consumptionType, 'DIRECT_FOOD', 'BL-12: Brötchen muss auf DIRECT_FOOD stehen');
assert.strictEqual(draft.items[1].logToDaily, true, 'BL-12: Daily-Log-Checkbox muss voraktiviert sein');
assert.strictEqual(draft.items[2].consumptionType, 'NON_FOOD', 'Pfand bleibt NON_FOOD');
assert.strictEqual(draft.items[0].nutritionSource, 'ai_receipt_estimate', 'BL-13: KI-Schätzung markiert');
assert.strictEqual(draft.items[0].estKcal, 120);

// 2. BL-13: Stammdaten-Treffer hat Vorrang vor nutritionEstimate
ctx.invBuildDraft({
  store: 'Café Central',
  date: '2026-12-13',
  totalAmount: 2.50,
  items: [
    {
      rawName: 'ESPRESSO',
      normalizedName: 'Espresso',
      consumptionType: 'DIRECT_FOOD',
      quantity: 1,
      unit: 'ml',
      packSizeGrams: 30,
      totalPrice: 2.50,
      category: 'Getränke',
      nutritionEstimate: { estimatedGrams: 30, kcal: 99, protein: 5, carbs: 5, fat: 5, confidence: 'low' }
    }
  ]
});
draft = ctx.eval('invDraft');
assert.strictEqual(draft.items[0].nutritionSource, 'master', 'BL-13: Exakter Stammdaten-Treffer hat Vorrang');
assert.strictEqual(draft.items[0].estKcal, 3, 'BL-13: 30ml * 10 kcal/100ml = 3 kcal');

// 3. BL-08, BL-11, BL-13: Speichern eines reinen Direktverzehr-Bons (mit Pfand)
ctx.invBuildDraft({
  store: 'Bistro Sonnenschein',
  date: '2026-12-13',
  totalAmount: 8.75,
  items: [
    {
      rawName: 'BOWL LACHS',
      normalizedName: 'Lachs Bowl',
      consumptionType: 'DIRECT_FOOD',
      quantity: 1,
      unit: 'g',
      packSizeGrams: 400,
      totalPrice: 8.50,
      category: 'Obst & Gemüse',
      nutritionEstimate: { estimatedGrams: 400, kcal: 610, protein: 32, carbs: 58, fat: 26, confidence: 'high' }
    },
    {
      rawName: 'PFAND',
      normalizedName: 'Pfand',
      consumptionType: 'NON_FOOD',
      accountTag: 'DEPOSIT',
      quantity: 1,
      unit: 'g',
      packSizeGrams: 0,
      totalPrice: 0.25,
      category: 'Sonstiges'
    }
  ]
});
ctx.invSaveDraft(true);

const logsToday = ctx.eval(`state.logs['2026-12-13'].entries`);
assert.strictEqual(logsToday.length, 1, 'BL-08: 1 Eintrag im Daily Log');
assert.strictEqual(logsToday[0].source, 'ai_receipt_estimate', 'BL-13: ~ KI (Bon) Kennzeichnung im Daily Log');
assert.strictEqual(logsToday[0].kcal, 610);
assert.strictEqual(logsToday[0].skipHouseholdWaste, true, 'BL-11: skipHouseholdWaste im Daily Log');

const matDocs = ctx.eval(`state.materialDocuments`);
const dcDoc = matDocs.find(d => d.movementType === 'DIRECT_CONSUMPTION');
assert.ok(dcDoc, 'BL-08: DIRECT_CONSUMPTION Beleg erzeugt');
assert.strictEqual(dcDoc.items[0].skipHouseholdWaste, true, 'BL-11: skipHouseholdWaste am Materialbeleg');
assert.strictEqual(dcDoc.items[0].stockAfterGrams, null, 'DIRECT_CONSUMPTION hat stockAfterGrams: null');
assert.strictEqual(ctx.eval(`(state.inventory['${dcDoc.items[0].foodId}'] && state.inventory['${dcDoc.items[0].foodId}'].currentGrams) || 0`), 0, 'Kein physischer Lagerzugang bei DIRECT_FOOD');

// BL-11: wlRecordRecipeWaste überspringt To-Go / skipHouseholdWaste
const skippedWaste = ctx.wlRecordRecipeWaste({
  recipe: { id: 'r1', name: 'Test', wasteGrams: 50, wasteFraction: 'residual' },
  skipHouseholdWaste: true
});
assert.strictEqual(skippedWaste.length, 0, 'BL-11: Kein Hausmüll-Abzug bei skipHouseholdWaste');

// 4. BL-06: Finance-Link Kontierung (4510 Essen, 1320 Pfand, 1900 Verrechnung, KEIN cost_object_id für DIRECT_FOOD)
const ex = ctx.sfBuildExport('', true);
const pending = ctx.flPending(ex);
assert.strictEqual(pending.length, 1, 'BL-06: Reiner Direktverzehr-Bon wird in flPending erkannt');

const splitsForBon = ex.splits.filter(s => s.receiptId === pending[0].id);
const flItems = ctx.flBuildItems(pending[0], splitsForBon);
const item4510 = flItems.find(i => i.account_id === '4510');
const item1320 = flItems.find(i => i.account_id === '1320');
const item1900 = flItems.find(i => i.account_id === '1900');

assert.ok(item4510, 'BL-06: Soll-Buchung auf 4510 Essen (nicht 4500)');
assert.strictEqual(item4510.amount, 8.50);
assert.strictEqual(item4510.cost_object_id, undefined, 'BL-06: DIRECT_FOOD ohne vorzeitige CO-Kontierung (cost_object_id null/omitted)');
assert.ok(item1320 && item1320.amount === 0.25, 'BL-06: Pfand auf 1320');
assert.ok(item1900 && item1900.amount === -8.75, 'BL-06: Gegenbuchung auf 1900 Verrechnung');

const sumZero = flItems.reduce((s, i) => s + i.amount, 0);
assert.ok(Math.abs(sumZero) < 0.001, 'BL-06: Belegsumme exakt 0');

// 5. Gemischter Bon (STOCK -> 1400 + 1100-ALLTAG, DIRECT_FOOD -> 4510 + ohne CO-Kontierung, 1900)
const mixedHeader = { id: 'pur_mix', merchant: 'REWE', date: '2026-12-13', totalAmount: 15.00 };
const mixedSplits = [
  { accountTag: 'FOOD_STOCK', grossAmount: 10.00 },
  { accountTag: 'DIRECT_FOOD', grossAmount: 5.00, costObjectId: null, needsCostAssignment: true }
];
const mixedItems = ctx.flBuildItems(mixedHeader, mixedSplits);
const mixStock = mixedItems.find(i => i.account_id === '1400');
const mixDirect = mixedItems.find(i => i.account_id === '4510');
assert.ok(mixStock && mixStock.cost_object_id === 'co-alltag', 'STOCK behält Standard-KST 1100-ALLTAG');
assert.ok(mixDirect && mixDirect.cost_object_id === undefined, 'DIRECT_FOOD im Mischbon bleibt ohne CO-Kontierung');

// 6. BL-11 Ergänzung: Barcode-Direktverzehr & nachträgliches Umstellen auf OUTSIDE storniert Hausmüll
const barcodeEntry = ctx.invLogDirectFromBarcode(
  { name: 'Protein-Riegel', ean: '4001234567890', kcal100: 380, p100: 30, c100: 35, f100: 12 },
  50,
  'g',
  '2026-12-13'
);
assert.strictEqual(barcodeEntry.skipHouseholdWaste, true, 'BL-11: Barcode-Direktverzehr setzt skipHouseholdWaste');
assert.strictEqual(barcodeEntry.isToGo, true, 'BL-11: Barcode-Direktverzehr setzt isToGo');
const barcodeDoc = ctx.invDocFind(barcodeEntry.dcDocId);
assert.ok(barcodeDoc && barcodeDoc.items[0].skipHouseholdWaste === true, 'BL-11: Barcode DIRECT_CONSUMPTION-Beleg trägt skipHouseholdWaste');

ctx.eval(`
  state.recipes = [{ id: 'rec_waste_1', name: 'Salat-Box', wasteGrams: 40, wasteFraction: 'residual', items: [] }];
  state.logs['2026-12-13'].entries.push({
    id: 'ent_home_to_out',
    recipeId: 'rec_waste_1',
    name: 'Salat-Box',
    kcal: 350,
    invItems: [{ name: 'Salat', grams: 200 }]
  });
  wlRecordRecipeWaste({ recipe: state.recipes[0], mult: 1, dayEntryId: 'ent_home_to_out', date: '2026-12-13' });
`);
assert.strictEqual(
  ctx.eval(`state.wasteLogs.filter(l => l.dayEntryId === 'ent_home_to_out' && !l.isReversed).length`),
  1,
  'Vor Umschalten auf OUTSIDE existiert 1 aktiver recipe_waste-Eintrag'
);
ctx.invSetEntryMode('ent_home_to_out', 'OUTSIDE');
assert.strictEqual(
  ctx.eval(`state.wasteLogs.filter(l => l.dayEntryId === 'ent_home_to_out' && !l.isReversed).length`),
  0,
  'BL-11: Nach Umschalten auf OUTSIDE ist der Hausmüll-Eintrag storniert'
);
assert.strictEqual(
  ctx.eval(`state.logs['2026-12-13'].entries.find(e => e.id === 'ent_home_to_out').skipHouseholdWaste`),
  true,
  'BL-11: Eintrag trägt nach OUTSIDE-Wechsel skipHouseholdWaste: true'
);

console.log('direct-food-stash: alle Tests ok');
