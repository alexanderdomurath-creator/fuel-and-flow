// Ausführen: node test/materials.test.js (synthetische Beispieldaten)
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext(['materials.js']);

// 1. Deterministische UUIDv5 & Validierung
const idA = ctx.matUuid('material:haferflocken');
const idB = ctx.matUuid('material:haferflocken');
assert.strictEqual(idA, idB);
assert.ok(ctx.matIsUuid(idA));
assert.ok(!ctx.matIsUuid('MAT-123'));

// 2. resolveOrCreateMaterial: Slug-Match, Alias-Match, kein Überschreiben vorhandener Werte
const m1 = ctx.resolveOrCreateMaterial({
  name: 'Haferflocken',
  unit: 'g',
  per100: { kcal100: 370, p100: 13.5, c100: 58.7, f100: 7.0 }
});
assert.ok(m1 && ctx.matIsUuid(m1.id));
assert.strictEqual(m1.macrosPerYield.kcal, 370);

const m1Again = ctx.resolveOrCreateMaterial({
  name: 'haferflocken',
  unit: 'g',
  per100: { kcal100: 999, p100: 99 } // darf bestehende Nährwerte nicht überschreiben
});
assert.strictEqual(m1Again.id, m1.id);
assert.strictEqual(m1Again.macrosPerYield.kcal, 370);

// 3. Stücklisten-Sync & matCalc (echter Lagerpreis schlägt Näherungspreis)
const milch = ctx.resolveOrCreateMaterial({
  name: 'Hafermilch',
  unit: 'ml',
  per100: { kcal100: 45, p100: 0.5, c100: 6.5, f100: 1.5 }
});
m1.estPricePer100 = 0.50; // Näherung: 0,50 € / 100g
ctx.state.inventory['haferflocken'] = {
  foodId: 'haferflocken',
  name: 'Haferflocken',
  unit: 'g',
  currentGrams: 500,
  avgPricePer100g: 0.30 // echter Ø-Preis: 0,30 € / 100g muss Vorrang haben
};
ctx.state.inventory['hafermilch'] = {
  foodId: 'hafermilch',
  name: 'Hafermilch',
  unit: 'ml',
  currentGrams: 1000,
  avgPricePer100g: 0.20 // 0,20 € / 100ml
};

ctx.state.recipes.push({
  id: 'porridge',
  name: 'Porridge',
  items: [
    { id: 'i1', name: 'Haferflocken', grams: 100 },
    { id: 'i2', name: 'Hafermilch', grams: 200 }
  ]
});

ctx.matSyncRecipes();
const recMat = ctx.matRecipeMaterialOf({ id: 'porridge' });
assert.ok(recMat);
const calc = ctx.matCalc(recMat.id);
assert.strictEqual(calc.complete, true);
assert.strictEqual(calc.estimated.length, 0);
// Kosten: 100g * 0,30/100 + 200ml * 0,20/100 = 0,30 + 0,40 = 0,70 €
assert.ok(Math.abs(calc.cost - 0.70) < 1e-6);
// kcal: 370 + 2 * 45 = 460
assert.ok(Math.abs(calc.macros.kcal - 460) < 1e-6);

// 4. Näherungspreis entfällt bei echtem Preis und greift erst, wenn kein echter Preis vorliegt
assert.strictEqual(m1.estPricePer100, undefined); // durch matSyncStock gelöscht, da echter Preis vorlag
delete ctx.state.inventory['haferflocken'];
m1.movingAvgPrice = 0;
m1.invKey = null;
m1.estPricePer100 = 0.50;
const calcEst = ctx.matCalc(recMat.id);
assert.strictEqual(calcEst.complete, true);
assert.strictEqual(calcEst.estimated.length, 1);
assert.strictEqual(calcEst.estimated[0], 'Haferflocken');
assert.ok(Math.abs(calcEst.cost - (0.50 + 0.40)) < 1e-6);

// 5. Rekursives Backflushing (matFlatten) inkl. verschachteltem Rezept
const sub = ctx.matCreate({
  id: ctx.matUuid('material:R-sub'),
  key: 'R-sub',
  name: 'Sub-Mix',
  materialType: 'RECIPE',
  baseUnit: 'PORTION',
  yieldQuantity: 1
});
ctx.state.bomItems.push(
  { id: 'b-sub-1', parentMaterialId: sub.id, componentMaterialId: m1.id, quantity: 50, unit: 'g' },
  { id: 'b-rec-sub', parentMaterialId: recMat.id, componentMaterialId: sub.id, quantity: 2, unit: 'PORTION' }
);
const flat = ctx.matFlatten(recMat.id, 1);
const haferTotal = flat.filter(x => x.materialId === m1.id).reduce((s, x) => s + x.quantity, 0);
// 100g direkt + 2 * 50g aus Sub-Mix = 200g
assert.strictEqual(haferTotal, 200);

// 6. Zykluserkennung
assert.strictEqual(ctx.matWouldCycle(recMat.id, recMat.id), true);
assert.strictEqual(ctx.matWouldCycle(sub.id, recMat.id), true); // recMat -> sub existiert bereits
ctx.state.bomItems.push({ id: 'b-cyc', parentMaterialId: sub.id, componentMaterialId: recMat.id, quantity: 1, unit: 'PORTION' });
assert.throws(() => ctx.matCalc(recMat.id), /Zyklus/);
ctx.state.bomItems = ctx.state.bomItems.filter(b => b.id !== 'b-cyc' && b.id !== 'b-rec-sub');

// 7. Modus B / Modus A Mischung in matExpandForBooking
const recStockKey = 'rec-porridge';
ctx.state.inventory[recStockKey] = {
  foodId: recStockKey,
  name: 'Porridge',
  unit: 'g',
  currentGrams: 300, // 1 Portion (100g + 200ml = 300g) auf Vorrat
  avgPricePer100g: 0.25
};
recMat.invKey = recStockKey;
// 2 Portionen buchen mit useStock=true -> 1 Portion (300g) aus Vorrat, 1 Portion über Stückliste
const expanded = ctx.matExpandForBooking([{ materialId: recMat.id, portions: 2 }], true);
const stockLine = expanded.find(x => x.materialId === recMat.id);
assert.ok(stockLine);
assert.strictEqual(stockLine.grams, 300);
const haferBackflush = expanded.find(x => x.name === 'Haferflocken');
assert.ok(haferBackflush);
assert.strictEqual(haferBackflush.grams, 100);

// Hilfsstoff (CONSUMABLE): 0 kcal/Makros, Kosten fließen in Stückliste ein
{
  ctx.state.materials.push(
    { id: 'mat-paper', materialType: 'RAW', itemType: 'CONSUMABLE', name: 'Küchenpapier', baseUnit: 'Blatt', yieldQuantity: 100, movingAvgPrice: 2.0, macrosPerYield: { kcal: 0, protein: 0, carbs: 0, fat: 0 }, updatedAt: new Date().toISOString() },
    { id: 'mat-rec-cons', materialType: 'RECIPE', name: 'Testgericht', baseUnit: 'g', yieldQuantity: 100, macrosPerYield: { kcal: 0, protein: 0, carbs: 0, fat: 0 }, updatedAt: new Date().toISOString() }
  );
  ctx.state.bomItems.push({ id: 'bom-cons-1', parentMaterialId: 'mat-rec-cons', componentMaterialId: 'mat-paper', quantity: 10, unit: 'Blatt', isConsumable: true });
  const c = ctx.matCalc('mat-rec-cons');
  assert.strictEqual(c.macros.kcal, 0);
  assert.ok(Math.abs(c.cost - 0.2) < 0.001);
}

console.log('materials: alle Tests ok');
