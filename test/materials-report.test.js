// Ausführen: node test/materials-report.test.js (synthetische Beispieldaten)
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext(['materials.js', 'co2-ledger.js', 'materials-report.js'], {
  inventory: {
    hafer: { foodId: 'hafer', name: 'Haferflocken', unit: 'g', currentGrams: 400, avgPricePer100g: 0.40, totalValue: 1.60, category: 'Getreide' },
    seife: { foodId: 'seife', name: 'Handseife', unit: 'ml', currentGrams: 250, avgPricePer100g: 1.00, totalValue: 2.50, nonFood: true },
    'rec-r1': { foodId: 'rec-r1', name: 'Porridge', unit: 'g', currentGrams: 300, avgPricePer100g: 0.30, totalValue: 0.90, recipeId: 'r1' }
  },
  materialDocuments: [
    // Regulärer Verbrauch
    {
      id: 'd1',
      movementType: 'GI_CONSUMPTION',
      postingDate: '2026-12-05',
      isReversed: false,
      snapshotMacros: { kcal: 370, protein: 13.5, carbs: 58.7, fat: 7 },
      items: [
        { foodId: 'hafer', foodName: 'Haferflocken', quantityGrams: -100, snapshotCost: 0.40 }
      ]
    },
    // Stornierter Beleg -> muss ignoriert werden
    {
      id: 'd2',
      movementType: 'GI_CONSUMPTION',
      postingDate: '2026-12-05',
      isReversed: true,
      snapshotMacros: { kcal: 740, protein: 27, carbs: 117.4, fat: 14 },
      items: [
        { foodId: 'hafer', foodName: 'Haferflocken', quantityGrams: -200, snapshotCost: 0.80 }
      ]
    },
    // Reiner Non-Food-Beleg -> darf nicht im Ernährungs-Verbrauch zählen
    {
      id: 'd3',
      movementType: 'GI_CONSUMPTION',
      postingDate: '2026-12-05',
      isReversed: false,
      items: [
        { foodId: 'seife', foodName: 'Handseife', quantityGrams: -50, snapshotCost: 0.50 }
      ]
    },
    // Einkauf & Vorkochen für Bilanz (Purchase vs Use)
    {
      id: 'd4',
      movementType: 'GR_PURCHASE',
      postingDate: '2026-12-01',
      isReversed: false,
      items: [
        { foodId: 'hafer', foodName: 'Haferflocken', quantityGrams: 500, snapshotCost: 2.00 }
      ]
    },
    {
      id: 'd5',
      movementType: 'PRODUCTION',
      postingDate: '2026-12-04',
      isReversed: false,
      items: [
        { foodId: 'hafer', foodName: 'Haferflocken', quantityGrams: -100, snapshotCost: 0.40 },
        { foodId: 'rec-r1', foodName: 'Porridge', quantityGrams: 300, snapshotCost: 0.90 }
      ]
    }
  ]
});

// 1. Verbrauchsbelege filtern (ohne Storno, ohne Non-Food, ohne PRODUCTION)
const cDocs = ctx.matRepConsumptionDocs('2026-12-01');
assert.strictEqual(cDocs.length, 1);
assert.strictEqual(cDocs[0].id, 'd1');

// 2. Tagesverbrauch
const daily = ctx.matRepDaily('2026-12-01');
assert.strictEqual(daily.rows.length, 1);
assert.strictEqual(daily.rows[0].kcal, 370);
assert.ok(Math.abs(daily.rows[0].cost - 0.40) < 1e-6);

// 3. Top-Zutaten
const top = ctx.matRepTopIngredients('2026-12-01');
assert.strictEqual(top.rows.length, 1);
assert.strictEqual(top.rows[0].name, 'Haferflocken');
assert.strictEqual(top.rows[0].qty, 100);

// 4. Lagerwert (alle positiven Lagerartikel: hafer 1.60 + seife 2.50 + rec-r1 0.90 = 5.00)
const stock = ctx.matRepStockValue();
assert.ok(Math.abs(stock.total - 5.00) < 1e-6);

// 5. Einkauf vs. Verbrauch Bilanz (Vorkochen-Zutat zählt als Verbrauch, rec-r1 selbst wird ausgeschlossen)
const bal = ctx.matRepPurchaseVsUse('2026-12-01');
const haferBal = bal.rows.find(r => r.name === 'Haferflocken');
assert.ok(haferBal);
assert.strictEqual(haferBal.buy, 500);
assert.strictEqual(haferBal.use, 200); // 100 aus GI_CONSUMPTION + 100 aus PRODUCTION
assert.strictEqual(bal.rows.find(r => r.key === 'rec-r1'), undefined);

// 6. CO2-Auswertung aus Verbrauch (offline Fallback)
const co2 = ctx.matRepConsumptionCo2('2026-12-01');
assert.ok(co2.totalKg > 0);
assert.strictEqual(co2.days, 1);

console.log('materials-report: alle Tests ok');
