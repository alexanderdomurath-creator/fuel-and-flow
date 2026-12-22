const test = require('node:test');
const assert = require('node:assert/strict');
const { createEmberContext } = require('./env');

test('E2E Erdnussmus: 1 Glas = 500 g im Lager, 30 g im Rezept -> 0,06 Glas Abgang, 0,94 Glas (470 g) Anzeige, proportionale Kosten & Storno', () => {
  const ctx = createEmberContext(
    ['unit-weights.js', 'materials.js', 'materials-sync.js', 'belege.js', 'inventory.js', 'lager.js', 'recipe-import.js'],
    {
      settings: { inventoryEnabled: true },
      inventory: {
        erdnussmus: {
          foodId: 'erdnussmus',
          name: 'Erdnussmus',
          unit: 'Stk',
          unitLabel: 'Glas',
          trackDiscreteUnits: true,
          unit_weight_g: 500,
          unitSize: 500,
          currentGrams: 1,
          totalValue: 4.5,
          avgPricePer100g: 450,
          nutr: { kcal100: 600, p100: 27, c100: 13, f100: 50 }
        }
      },
      recipes: [
        {
          id: 'rec_porridge',
          name: 'Porridge mit Erdnussmus',
          items: [
            {
              id: 'it_em',
              name: 'Erdnussmus',
              invKey: 'erdnussmus',
              grams: 30,
              unit: 'g',
              kcal100: 600,
              p100: 27,
              c100: 13,
              f100: 50
            }
          ]
        }
      ]
    }
  );
  ctx.invConsumptionMode = () => 'HOME';
  ctx.invIsActiveItem = () => true;

  const em = ctx.state.inventory.erdnussmus;

  // 1. Lageranzeige vor Verbrauch: Stückzahl-Führung + Gramm-Inhalt
  assert.equal(ctx.invFmtStock(em), '1 Glas (500 g)');

  // 2. Duale Einheiten-Auswahl: sowohl Stk als auch g und ml erlaubt
  assert.deepEqual(Array.from(ctx.uwAllowedUnits({ invItem: em })), ['Stk', 'g', 'ml']);

  // 3. Materialstamm & Stückliste synchronisieren und Kosten/Makros berechnen
  ctx.matFromInventoryItem(em);
  ctx.matSyncRecipes();
  const recMat = ctx.state.materials.find(m => m.recipeId === 'rec_porridge');
  assert.ok(recMat, 'Rezept-Material muss existieren');
  const calc = ctx.matCalc(recMat.id);
  assert.equal(calc.complete, true);
  assert.equal(Math.round(calc.macros.kcal), 180);
  assert.equal(Math.round(calc.cost * 100) / 100, 0.27);

  // 4. Vorschau vor dem Buchen: 30 g -> 0,06 Glas (Rest 0,94 Glas)
  const preview = ctx.invPreviewRecipeDeduction(ctx.state.recipes[0], 1);
  assert.equal(preview.rows.length, 1);
  assert.equal(preview.rows[0].status, 'ok');
  assert.equal(preview.rows[0].required, 0.06);
  assert.equal(preview.rows[0].booked, 0.06);
  assert.equal(preview.rows[0].rest, 0.94);
  assert.equal(preview.rows[0].unitLabel, 'Glas');
  assert.equal(preview.rows[0].origQty, 30);
  assert.equal(preview.rows[0].origUnit, 'g');

  // 5. Rezeptverarbeitung / Lagerabgang
  const entry = { id: 'ent_porridge_1', name: 'Porridge mit Erdnussmus', date: '2026-12-22' };
  const items = ctx.invItemsForRecipe(ctx.state.recipes[0], 1);
  const res = ctx.invBookConsumption(entry, items, true, 'HOME');
  assert.equal(res.ok, true);
  assert.equal(em.unit, 'Stk', 'Lagereinheit bleibt Stückzahl-geführt');
  assert.equal(em.unitLabel, 'Glas');
  assert.equal(em.currentGrams, 0.94);
  assert.equal(em.totalValue, 4.23);
  assert.equal(em.avgPricePer100g, 450);

  // 6. Belegwerte & Makro-Snapshot prüfen
  const doc = res.doc;
  assert.ok(doc);
  assert.equal(doc.items[0].quantityGrams, -0.06);
  assert.equal(doc.items[0].stockAfterGrams, 0.94);
  assert.equal(doc.items[0].totalValue, -0.27);
  assert.equal(doc.items[0].snapshotCost, 0.27);
  assert.equal(doc.items[0].snapshotMacros.kcal, 180);

  // 7. Lageranzeige nach anteiligem Abgang: gebrochener Bestand + Rest-Grammwert
  assert.equal(ctx.invFmtStock(em), '0,94 Glas (470 g)');

  // 8. Relationaler Spiegel (Supabase-Mirror) enthält Umrechnungsfelder
  ctx.matSyncStock();
  const mirror = ctx.matMirrorBuildRows();
  const emRow = mirror.materials.find(r => r.inv_key === 'erdnussmus');
  assert.ok(emRow);
  assert.equal(emRow.unit_weight_g, 500);
  assert.equal(emRow.unit_label, 'Glas');
  assert.equal(emRow.stock_quantity, 0.94);

  // 9. Storno stellt exakt 1 Glas (500 g) und 4,50 € wieder her
  ctx.invRevertEntry(entry);
  assert.equal(em.currentGrams, 1);
  assert.equal(em.totalValue, 4.5);
  assert.equal(ctx.invFmtStock(em), '1 Glas (500 g)');
});

test('E2E Volumen: 1 Flasche = 750 ml Olivenöl im Lager, 15 ml im Rezept -> 0,02 Flasche Abgang, 0,98 Flasche (735 ml)', () => {
  const ctx = createEmberContext(
    ['unit-weights.js', 'materials.js', 'belege.js', 'inventory.js', 'lager.js'],
    {
      settings: { inventoryEnabled: true },
      inventory: {
        olivenoel: {
          foodId: 'olivenoel',
          name: 'Olivenöl',
          unit: 'Stk',
          unitLabel: 'Flasche',
          trackDiscreteUnits: true,
          unit_volume_ml: 750,
          unitSize: 750,
          currentGrams: 1,
          totalValue: 7.5,
          avgPricePer100g: 750,
          nutr: { kcal100: 884, p100: 0, c100: 0, f100: 100 }
        }
      }
    }
  );
  ctx.invConsumptionMode = () => 'HOME';
  ctx.invIsActiveItem = () => true;

  const oil = ctx.state.inventory.olivenoel;
  assert.equal(ctx.invFmtStock(oil), '1 Flasche (750 ml)');

  const entry = { id: 'ent_salat_1', name: 'Salat', date: '2026-12-22' };
  const res = ctx.invBookConsumption(entry, [{ name: 'Olivenöl', invKey: 'olivenoel', grams: 15, unit: 'ml' }], true, 'HOME');
  assert.equal(res.ok, true);
  assert.equal(oil.currentGrams, 0.98);
  assert.equal(oil.totalValue, 7.35);
  assert.equal(ctx.invFmtStock(oil), '0,98 Flaschen (735 ml)');
});

test('Fehlender Umrechnungsfaktor: keine Sperre, Hinweis in Vorschau & Buchung, Quick-Ergänzung aktiviert automatischen Abzug', () => {
  const ctx = createEmberContext(
    ['unit-weights.js', 'materials.js', 'belege.js', 'inventory.js', 'lager.js', 'recipe-import.js'],
    {
      settings: { inventoryEnabled: true },
      inventory: {
        mandelmus: {
          foodId: 'mandelmus',
          name: 'Mandelmus',
          unit: 'Stk',
          unitLabel: 'Glas',
          trackDiscreteUnits: true,
          currentGrams: 1,
          totalValue: 6.0,
          avgPricePer100g: 600,
          nutr: { kcal100: 620, p100: 22, c100: 10, f100: 54 }
        }
      },
      recipes: [
        {
          id: 'rec_bowl',
          name: 'Mandelmus-Bowl',
          items: [{ id: 'it_mm', name: 'Mandelmus', invKey: 'mandelmus', grams: 25, unit: 'g', kcal100: 620, p100: 22, c100: 10, f100: 54 }]
        }
      ]
    }
  );
  ctx.invConsumptionMode = () => 'HOME';
  ctx.invIsActiveItem = () => true;
  ctx.render = () => {};

  // 1. Vorschau meldet fehlendes Gewicht ohne Sperre
  const prevMissing = ctx.invPreviewRecipeDeduction(ctx.state.recipes[0], 1);
  assert.equal(prevMissing.missingWeight.length, 1);
  assert.equal(prevMissing.missingWeight[0].foodId, 'mandelmus');
  assert.equal(prevMissing.missingWeight[0].missingWeight, true);
  assert.equal(prevMissing.missingWeight[0].invUnitLabel, 'Glas');

  // 2. Buchung ohne Faktor wirft nicht und lässt Bestand unberührt
  const entry1 = { id: 'ent_mm_1', name: 'Mandelmus-Bowl', date: '2026-12-22' };
  const res1 = ctx.invBookConsumption(entry1, ctx.invItemsForRecipe(ctx.state.recipes[0], 1), true, 'HOME');
  assert.equal(res1.ok, true);
  assert.equal(res1.missingWeight.length, 1);
  assert.equal(ctx.state.inventory.mandelmus.currentGrams, 1);

  // 3. Nach Ergänzung des Gebindegewichts (250 g / Glas) greift der anteilige Abzug sofort (25 / 250 = 0,1 Glas)
  ctx.invSetMaster('mandelmus', 'unit_weight_g', '250');
  const prevOk = ctx.invPreviewRecipeDeduction(ctx.state.recipes[0], 1);
  assert.equal(prevOk.missingWeight.length, 0);
  assert.equal(prevOk.rows[0].status, 'ok');
  assert.equal(prevOk.rows[0].booked, 0.1);

  const entry2 = { id: 'ent_mm_2', name: 'Mandelmus-Bowl', date: '2026-12-22' };
  ctx.invBookConsumption(entry2, ctx.invItemsForRecipe(ctx.state.recipes[0], 1), true, 'HOME');
  assert.equal(ctx.state.inventory.mandelmus.currentGrams, 0.9);
  assert.equal(ctx.invFmtStock(ctx.state.inventory.mandelmus), '0,9 Glas (225 g)');
});

test('JSON-Rezept-Import: g-Zutat gegen Glas-Lagerartikel mit Umrechnungsfaktor zeigt Umrechnung statt Mismatch', () => {
  const ctx = createEmberContext(['unit-weights.js', 'materials.js', 'recipe-import.js'], {
    materials: [
      {
        id: 'mat-em',
        name: 'Erdnussmus',
        materialType: 'RAW',
        baseUnit: 'Stk',
        invKey: 'erdnussmus',
        unitLabel: 'Glas',
        unit_weight_g: 500,
        unitSize: 500,
        yieldQuantity: 100,
        macrosPerYield: { kcal: 600, protein: 27, carbs: 13, fat: 50 }
      }
    ],
    inventory: {
      erdnussmus: {
        foodId: 'erdnussmus',
        name: 'Erdnussmus',
        currentGrams: 1,
        unit: 'Stk',
        unitLabel: 'Glas',
        unit_weight_g: 500,
        unitSize: 500,
        nutr: { kcal100: 600, p100: 27, c100: 13, f100: 50 }
      }
    }
  });

  const parsed = ctx.riParseAndValidateJson(JSON.stringify({
    name: 'Erdnuss-Shake',
    servings: 1,
    ingredients: [{ item: 'Erdnussmus', amount: 30, unit: 'g' }]
  }));
  assert.equal(parsed.ok, true);

  const preview = ctx.riBuildPreviewFromParsed(parsed.recipe);
  const cands = ctx.riGetCatalogCandidates();
  const row = preview.ingredients[0];
  const cand = ctx.riResolveRowCandidate(row, cands);
  assert.equal(cand.materialId, 'mat-em');

  // Kein Mismatch, stattdessen Umrechnungs-Hinweis
  assert.equal(ctx.riCheckUnitMismatch(row.unit, cand), null);
  const hint = ctx.riConversionHint(row, cand);
  assert.ok(hint && hint.includes('0,06 Glas') && hint.includes('500 g'));

  // Makros korrekt aus 30 g berechnet
  const macros = ctx.riCalcPreviewMacros(preview, cands);
  assert.equal(macros.kcal, 180);

  // Rezept-Objekt behält 30 g + Verknüpfung + unit_weight_g
  const rec = ctx.riBuildRecipeObject(preview, cands);
  assert.equal(rec.items[0].grams, 30);
  assert.equal(rec.items[0].unit, 'g');
  assert.equal(rec.items[0].unit_weight_g, 500);
  assert.equal(rec.items[0].invKey, 'erdnussmus');
});

test('Edge Cases: kein Div-by-Zero bei 0/negativ/NaN & volle Abwärtskompatibilität für Altartikel ohne Umrechnungsfaktor', () => {
  const ctx = createEmberContext(['unit-weights.js', 'materials.js', 'belege.js', 'inventory.js', 'lager.js'], {
    settings: { inventoryEnabled: true },
    inventory: {
      hafer: { foodId: 'hafer', name: 'Haferflocken', unit: 'g', currentGrams: 500, totalValue: 1.5, avgPricePer100g: 0.3 },
      kaputt: { foodId: 'kaputt', name: 'Kaputt-Glas', unit: 'Stk', unitLabel: 'Glas', unit_weight_g: -10, unitSize: 0, currentGrams: 2 }
    }
  });
  ctx.invConsumptionMode = () => 'HOME';
  ctx.invIsActiveItem = () => true;
  ctx.render = () => {};

  // Div-by-Zero & ungültige Faktoren abgefangen
  assert.equal(ctx.matConvertQty(30, 'g', 'Stk', 0), null);
  assert.equal(ctx.matConvertQty(30, 'g', 'Stk', -500), null);
  assert.equal(ctx.matConvertQty(30, 'g', 'Stk', NaN), null);
  assert.equal(ctx.matConvertQty(30, 'g', 'Stk', ''), null);
  assert.equal(ctx.matUnitSize(null, ctx.state.inventory.kaputt), 0);
  assert.equal(ctx.invFmtStock(ctx.state.inventory.kaputt), '2 Glas');

  // invSetMaster ignoriert 0 / negative Werte sauber
  ctx.invSetMaster('kaputt', 'unit_weight_g', '0');
  assert.equal(ctx.state.inventory.kaputt.unit_weight_g, undefined);
  ctx.invSetMaster('kaputt', 'unit_weight_g', '-50');
  assert.equal(ctx.state.inventory.kaputt.unit_weight_g, undefined);

  // Altartikel ohne Umrechnungsfaktor funktioniert unverändert
  const entry = { id: 'ent_hafer_1', name: 'Haferbrei', date: '2026-12-22' };
  const res = ctx.invBookConsumption(entry, [{ name: 'Haferflocken', grams: 60, unit: 'g' }], true, 'HOME');
  assert.equal(res.ok, true);
  assert.equal(ctx.state.inventory.hafer.currentGrams, 440);
  assert.equal(ctx.invFmtStock(ctx.state.inventory.hafer), '440 g');
});
