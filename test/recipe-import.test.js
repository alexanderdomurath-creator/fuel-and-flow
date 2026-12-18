const test = require('node:test');
const assert = require('node:assert/strict');
const { createEmberContext } = require('./env');

test('recipe-import: priorisiertes Matching (Lager > Artikelstamm > Unmapped)', () => {
  const ctx = createEmberContext(['materials.js', 'recipe-import.js'], {
    materials: [
      {
        id: 'mat-rosenkohl-stamm',
        name: 'Rosenkohl (Stamm)',
        materialType: 'RAW',
        baseUnit: 'g',
        yieldQuantity: 100,
        macrosPerYield: { kcal: 43, protein: 3.4, carbs: 8.9, fat: 0.3 }
      },
      {
        id: 'mat-rosenkohl-lager',
        name: 'Bio Rosenkohl TK',
        materialType: 'RAW',
        baseUnit: 'g',
        invKey: 'bio-rosenkohl-tk',
        yieldQuantity: 100,
        macrosPerYield: { kcal: 45, protein: 3.5, carbs: 9.0, fat: 0.4 }
      },
      {
        id: 'mat-parmesan-stamm',
        name: 'Parmesan',
        materialType: 'RAW',
        baseUnit: 'g',
        yieldQuantity: 100,
        macrosPerYield: { kcal: 392, protein: 35.8, carbs: 3.2, fat: 25.8 }
      }
    ],
    inventory: {
      'bio-rosenkohl-tk': {
        foodId: 'bio-rosenkohl-tk',
        name: 'Bio Rosenkohl TK',
        currentGrams: 500,
        unit: 'g',
        nutr: { kcal100: 45, p100: 3.5, c100: 9.0, f100: 0.4 }
      }
    }
  });

  const cands = ctx.riGetCatalogCandidates();
  const m1 = ctx.riMatchIngredient('Rosenkohl', cands);
  assert.equal(m1.status, 'stock');
  assert.equal(m1.candidate.materialId, 'mat-rosenkohl-lager');

  const m2 = ctx.riMatchIngredient('Parmesan', cands);
  assert.equal(m2.status, 'master');
  assert.equal(m2.candidate.materialId, 'mat-parmesan-stamm');

  const m3 = ctx.riMatchIngredient('Drachenfruchtpulver', cands);
  assert.equal(m3.status, 'unmapped');
  assert.equal(m3.candidate, null);
});

test('recipe-import: Validierung meldet kaputtes JSON und fehlende Pflichtfelder', () => {
  const ctx = createEmberContext(['recipe-import.js']);

  const emptyRes = ctx.riParseAndValidateJson('   ');
  assert.equal(emptyRes.ok, false);

  const badJson = ctx.riParseAndValidateJson('{name: kaputt');
  assert.equal(badJson.ok, false);
  assert.match(badJson.error, /Ungültiges JSON/);

  const missingFields = ctx.riParseAndValidateJson(JSON.stringify({ name: '', servings: 0, ingredients: [] }));
  assert.equal(missingFields.ok, false);
  assert.match(missingFields.error, /name/);
  assert.match(missingFields.error, /servings/);
  assert.match(missingFields.error, /ingredients/);

  const validEx = ctx.riParseAndValidateJson(JSON.stringify(ctx.RECIPE_IMPORT_EXAMPLE));
  assert.equal(validEx.ok, true);
  assert.equal(validEx.recipe.name, 'One-Pan-Rosenkohl-Pfanne');
  assert.equal(validEx.recipe.servings, 2);
  assert.equal(validEx.recipe.ingredients.length, 5);
  assert.equal(validEx.recipe.steps.length, 3);
});

test('recipe-import: Einheiten-Abweichung, manuelles Übersteuern & XSS-Schutz', () => {
  const ctx = createEmberContext(['materials.js', 'recipe-import.js'], {
    materials: [
      {
        id: 'mat-knoblauch',
        name: 'Knoblauch',
        materialType: 'RAW',
        baseUnit: 'Stk.',
        invKey: 'knoblauch',
        yieldQuantity: 100
      }
    ],
    inventory: {
      knoblauch: { foodId: 'knoblauch', name: 'Knoblauch', currentGrams: 3, unit: 'Stk.' }
    }
  });

  const parsed = ctx.riParseAndValidateJson(JSON.stringify({
    name: '<img src=x onerror=alert(1)>',
    servings: 1,
    ingredients: [{ item: 'Knoblauch', amount: 15, unit: 'g' }]
  }));
  assert.equal(parsed.ok, true);

  const preview = ctx.riBuildPreviewFromParsed(parsed.recipe);
  const cands = ctx.riGetCatalogCandidates();
  const row = preview.ingredients[0];
  const cand = ctx.riResolveRowCandidate(row, cands);
  assert.equal(cand.materialId, 'mat-knoblauch');

  const mismatch = ctx.riCheckUnitMismatch(row.unit, cand);
  assert.ok(mismatch && mismatch.includes('Einheit weicht ab'));

  // Manuelles Übersteuern auf Unmapped
  row.selectedCandidateId = '';
  const rec = ctx.riBuildRecipeObject(preview, cands);
  assert.equal(rec.items[0].materialId, undefined);
  assert.equal(ctx.riEsc(rec.name), '&lt;img src=x onerror=alert(1)&gt;');
});

test('recipe-import: Reload-Persistenz unter fuel_and_flow_v4 & Portionsskalierung beim Loggen', () => {
  const logCalls = [];
  const ctx = createEmberContext(['materials.js', 'recipe-import.js'], {
    materials: [
      {
        id: 'mat-huhn',
        name: 'Hähnchenbrustfilet',
        materialType: 'RAW',
        baseUnit: 'g',
        invKey: 'huhn',
        yieldQuantity: 100,
        macrosPerYield: { kcal: 110, protein: 23, carbs: 0, fat: 1.5 }
      }
    ],
    inventory: {
      huhn: {
        foodId: 'huhn',
        name: 'Hähnchenbrustfilet',
        currentGrams: 600,
        unit: 'g',
        nutr: { kcal100: 110, p100: 23, c100: 0, f100: 1.5 }
      }
    }
  });

  ctx.saveState = () => {
    ctx.localStorage.setItem('fuel_and_flow_v4', JSON.stringify(ctx.state));
  };
  ctx.logRecipeToDay = (recipeId, mult, opts) => {
    logCalls.push({ recipeId, mult, opts });
  };

  const parsed = ctx.riParseAndValidateJson(JSON.stringify(ctx.RECIPE_IMPORT_EXAMPLE));
  const preview = ctx.riBuildPreviewFromParsed(parsed.recipe);

  // 1 Portion bei servings = 2 -> mult = 0.5, explizit ohne Bestandsabbuchung
  const saved = ctx.riSaveImportedRecipe(preview, { logToMeal: true, portions: 1, deductInventory: false });
  assert.ok(saved && saved.id);
  assert.equal(logCalls.length, 1);
  assert.equal(logCalls[0].mult, 0.5);
  assert.equal(logCalls[0].opts.skipInventory, true);
  assert.equal(logCalls[0].opts.forceInventory, false);

  // Reload aus localStorage prüfen
  const reloaded = JSON.parse(ctx.localStorage.getItem('fuel_and_flow_v4'));
  assert.equal(reloaded.recipes.length, 1);
  assert.equal(reloaded.recipes[0].name, 'One-Pan-Rosenkohl-Pfanne');
  const huhnItem = reloaded.recipes[0].items.find(i => i.name === 'Hähnchenbrustfilet');
  assert.equal(huhnItem.materialId, 'mat-huhn');
});
