// Ausführen: node test/materials-nutr-update.test.js (synthetische Beispieldaten)
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext(['inventory.js', 'materials.js']);

// 1. Defensive Eingabebereinigung (Komma, Punkt, NaN, negative Werte, kcal-Fallback)
const san1 = ctx.matSanitizePer100({ kcal100: '372', p100: '13,5', c100: '58.7', f100: -2 });
assert.deepStrictEqual(JSON.parse(JSON.stringify(san1)), { kcal100: 372, p100: 13.5, c100: 58.7, f100: 0 });

const san2 = ctx.matSanitizePer100({ kcal100: 'abc', p100: '10', c100: '20', f100: '5' });
assert.deepStrictEqual(JSON.parse(JSON.stringify(san2)), { kcal100: 165, p100: 10, c100: 20, f100: 5 });

// 2. Gemini-Nährwerttabellen-Parser (100g, Portions-Umrechnung, Fehlerfälle)
const gOk = ctx.invParseNutritionResponse({
  found: true,
  productName: 'Bio Haferflocken',
  unit: 'g',
  kcal100: 370,
  protein100: 13.5,
  carbs100: 58.7,
  fat100: 7,
  packSize: 500,
  convertedFromPortion: false,
  portionNote: ''
});
assert.strictEqual(gOk.ok, true);
assert.strictEqual(gOk.kcal100, 370);
assert.strictEqual(gOk.convertedFromPortion, false);

const gPortion = ctx.invParseNutritionResponse({
  found: true,
  productName: 'Protein-Riegel',
  unit: 'g',
  kcal100: 400,
  protein100: 32,
  carbs100: 35,
  fat100: 12,
  packSize: 45,
  convertedFromPortion: true,
  portionNote: 'umgerechnet aus Portion 45 g'
});
assert.strictEqual(gPortion.ok, true);
assert.strictEqual(gPortion.convertedFromPortion, true);
assert.strictEqual(gPortion.portionNote, 'umgerechnet aus Portion 45 g');

assert.strictEqual(ctx.invParseNutritionResponse({ found: false, kcal100: 100 }).ok, false);
assert.strictEqual(ctx.invParseNutritionResponse({ found: true, kcal100: 0, protein100: 0, carbs100: 0, fat100: 0 }).ok, false);
assert.strictEqual(ctx.invParseNutritionResponse(null).ok, false);

// 3. Barcode-Lookup-Mapping (OFF-Treffer, unvollständig, nicht gefunden, offline, ungültige EAN)
(async () => {
  ctx.eanClean = v => String(v || '').replace(/\D/g, '');
  ctx.eanVariants = e => [e];

  // Ungültige EAN
  const invRes = await ctx.matLookupNutritionByBarcode('12345');
  assert.strictEqual(invRes.status, 'invalid_ean');

  // Offline / Netzwerkfehler
  ctx.lookupBarcodeOnline = async () => ({ hits: [], networkOk: false });
  ctx.buildScannedFoodFromHit = h => h.food;
  const offRes = await ctx.matLookupNutritionByBarcode('4008400404127');
  assert.strictEqual(offRes.status, 'offline');

  // Nicht gefunden (Netz ok)
  ctx.lookupBarcodeOnline = async () => ({ hits: [], networkOk: true });
  const nfRes = await ctx.matLookupNutritionByBarcode('4008400404127');
  assert.strictEqual(nfRes.status, 'not_found');

  // Unvollständig (ohne Nährwerte)
  ctx.lookupBarcodeOnline = async () => ({
    networkOk: true,
    hits: [{ food: { name: 'Testprodukt', unit: 'g', kcal100: 0, p100: 0, c100: 0, f100: 0, nonFood: false, incomplete: true, source: 'Open Food Facts' } }]
  });
  const incRes = await ctx.matLookupNutritionByBarcode('4008400404127');
  assert.strictEqual(incRes.status, 'incomplete');

  // Gültiger OFF-Treffer
  ctx.lookupBarcodeOnline = async () => ({
    networkOk: true,
    hits: [{ food: { name: 'Haferdrink Barista', unit: 'ml', kcal100: 59, p100: 1.0, c100: 6.5, f100: 3.0, nonFood: false, incomplete: false, source: 'Open Food Facts' } }]
  });
  const okRes = await ctx.matLookupNutritionByBarcode('4008400404127');
  assert.strictEqual(okRes.status, 'ok');
  assert.strictEqual(okRes.unit, 'ml');
  assert.strictEqual(okRes.kcal100, 59);
  assert.strictEqual(okRes.f100, 3);

  // 4. Persistenz im Materialstamm, Inventory-Sync & Rezept-Neuberechnung
  const m = ctx.resolveOrCreateMaterial({
    name: 'Haferflocken',
    unit: 'g',
    per100: { kcal100: 350, p100: 12, c100: 60, f100: 6 }
  });
  m.macrosEst = true;
  ctx.state.inventory['haferflocken'] = {
    foodId: 'haferflocken',
    name: 'Haferflocken',
    unit: 'g',
    currentGrams: 500,
    nutr: { kcal100: 350, p100: 12, c100: 60, f100: 6, est: true, estScore: 0.45 }
  };
  ctx.state.recipes.push({
    id: 'r1',
    name: 'Porridge',
    items: [{ name: 'Haferflocken', grams: 100 }]
  });

  const applied = ctx.matApplyNutrition(m, { kcal100: 375, p100: 13.8, c100: 58.2, f100: 7.4 }, 'Open Food Facts: Haferflocken');
  assert.strictEqual(applied, true);
  assert.strictEqual(m.macrosPerYield.kcal, 375);
  assert.strictEqual(m.macrosPerYield.protein, 13.8);
  assert.strictEqual(m.macrosEst, undefined);
  assert.strictEqual(m.nutrSrc, 'Open Food Facts: Haferflocken');
  assert.strictEqual(ctx.state.inventory['haferflocken'].nutr.kcal100, 375);
  assert.strictEqual(ctx.state.inventory['haferflocken'].nutr.est, undefined);

  const recMat = ctx.matRecipeMaterialOf({ id: 'r1' });
  assert.ok(recMat);
  assert.strictEqual(recMat.macrosPerYield.kcal, 375);

  console.log('materials-nutr-update: alle Tests ok');
})();
