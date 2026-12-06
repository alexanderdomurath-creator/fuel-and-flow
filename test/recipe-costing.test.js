// Ausführen: node test/recipe-costing.test.js (synthetische Beispieldaten)
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext(['materials.js', 'recipe-costing.js'], {
  settings: {
    recipeCosting: {
      timeRate: 20, // 20 €/h
      market: { r1: 8.50 }
    }
  },
  inventory: {
    linsen: { foodId: 'linsen', name: 'Linsen', unit: 'g', currentGrams: 1000, avgPricePer100g: 0.50 },
    tomaten: { foodId: 'tomaten', name: 'Tomaten', unit: 'g', currentGrams: 1000, avgPricePer100g: 0.40 }
  },
  recipes: [
    {
      id: 'r1',
      name: 'Linsensuppe',
      prepMinutes: 15, // 15 Min @ 20 €/h = 5,00 €
      items: [
        { id: '1', name: 'Linsen', grams: 200 },   // 1,00 €
        { id: '2', name: 'Tomaten', grams: 250 }   // 1,00 €
      ]
    }
  ],
  materialDocuments: [
    {
      id: 'gr1',
      movementType: 'GR_PURCHASE',
      postingDate: '2026-11-10',
      isReversed: false,
      items: [
        { foodId: 'linsen', foodName: 'Linsen', quantityGrams: 500, totalValue: 2.00 }, // 0,40 €/100g
        { foodId: 'tomaten', foodName: 'Tomaten', quantityGrams: 500, totalValue: 1.50 } // 0,30 €/100g
      ]
    }
  ]
});

ctx.matSyncRecipes();

// 1. Kalkulation je Portion (Zutatenkosten, Vollständigkeit, Makros)
const rec = ctx.state.recipes[0];
const calc = ctx.rcCalcRecipe(rec);
assert.ok(calc);
assert.strictEqual(calc.complete, true);
assert.strictEqual(calc.estimated.length, 0);
assert.ok(Math.abs(calc.cost - 2.00) < 1e-6);
assert.strictEqual(calc.lines.length, 2);
assert.strictEqual(calc.lines[0].name, 'Linsen');
assert.ok(Math.abs(calc.lines[0].cost - 1.00) < 1e-6);

// 2. Preisverlauf über Einkaufsbelege (GR_PURCHASE)
const hist = ctx.rcHistory(rec, 6);
assert.ok(hist && hist.series.length === 6);
const nov = hist.series.find(h => String(h.end).startsWith('2026-11'));
assert.ok(nov);
// Nov-Preise: 200g Linsen @ 0,40/100g (0,80) + 250g Tomaten @ 0,30/100g (0,75) = 1,55 €
assert.ok(Math.abs(nov.cost - 1.55) < 1e-6);

console.log('recipe-costing: alle Tests ok');
