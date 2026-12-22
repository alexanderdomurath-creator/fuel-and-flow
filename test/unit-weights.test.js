const assert = require('assert');
const { createEmberContext } = require('./env');

// 1. Direkter Modultest für unit-weights.js
const uw = require('../unit-weights.js');

// Szenario 1: Gewicht -> Stückzahl bei Stück-Lebensmittel
{
  const res = uw.uwResolveUnitWeight({ name: 'Banane', unit: 'g' });
  assert.strictEqual(res.eligible, true);
  assert.strictEqual(res.unit_weight_g, 120);
  assert.strictEqual(res.source, 'catalog');

  const conv = uw.uwGramsToPieces(360, res.unit_weight_g, { mode: 'stock' });
  assert.ok(conv);
  assert.strictEqual(conv.pieces, 3);
  assert.strictEqual(conv.approx, false);
  assert.strictEqual(uw.uwFormatWithPieces(360, res, { mode: 'stock' }), '360 g (3 Stk)');

  // Rezept-Rundung: 40 g Zwiebel (80 g/Stk, round_step 0.5) -> 0,5 Stk
  const zwiebel = uw.uwResolveUnitWeight({ name: 'Zwiebeln', unit: 'g' });
  assert.strictEqual(zwiebel.unit_weight_g, 80);
  const zConv = uw.uwGramsToPieces(40, zwiebel.unit_weight_g, { mode: 'recipe', roundStep: zwiebel.round_step });
  assert.strictEqual(zConv.pieces, 0.5);

  // Spezifischer Alias vor allgemeinem Begriff: Cherrytomaten (15 g) vor Tomate (110 g)
  const cherry = uw.uwResolveUnitWeight({ name: 'Bio Cherrytomaten', unit: 'g' });
  assert.strictEqual(cherry.unit_weight_g, 15);
  assert.strictEqual(uw.uwGramsToPieces(150, cherry.unit_weight_g, { mode: 'stock' }).pieces, 10);
}

// Szenario 2: Stückzahl -> Gewicht (bidirektional)
{
  const ei = uw.uwResolveUnitWeight({ name: 'Eier', unit: 'Stk' });
  assert.strictEqual(ei.eligible, true);
  assert.strictEqual(ei.unit_weight_g, 58);
  assert.strictEqual(uw.uwPiecesToGrams(2, ei.unit_weight_g), 116);

  // Produktspezifisches Stückgewicht (z. B. 60 g) überschreibt Standardgewicht
  const customEi = uw.uwResolveUnitWeight({ item: { name: 'Eier', unit: 'Stk', unit_weight_g: 60 } });
  assert.strictEqual(customEi.unit_weight_g, 60);
  assert.strictEqual(customEi.source, 'item');
  assert.strictEqual(uw.uwPiecesToGrams(2, customEi.unit_weight_g), 120);
}

// Szenario 3: Reine Gramm-/Flüssig-Artikel -> keine Stückzahl-Berechnung
{
  for (const name of ['Haferflocken', 'Basmatireis', 'Magerquark', 'Apfelmus', 'Tomatenmark', 'Olivenöl']) {
    const res = uw.uwResolveUnitWeight({ name, unit: 'g' });
    assert.strictEqual(res.eligible, false, `${name} darf nicht stückbasiert sein`);
    assert.strictEqual(res.unit_weight_g, 0);
  }
  const milk = uw.uwResolveUnitWeight({ name: 'Milch', unit: 'ml' });
  assert.strictEqual(milk.eligible, false);
  const bananenMilch = uw.uwResolveUnitWeight({ name: 'Bananenmilch', unit: 'ml' });
  assert.strictEqual(bananenMilch.eligible, false);
}

// Szenario 4: Abwärtskompatibilität & Division-durch-0-Schutz
{
  assert.strictEqual(uw.uwGramsToPieces(100, 0), null);
  assert.strictEqual(uw.uwGramsToPieces(100, null), null);
  assert.strictEqual(uw.uwGramsToPieces(0, 120), null);
  assert.strictEqual(uw.uwGramsToPieces(-50, 120), null);
  assert.strictEqual(uw.uwPiecesToGrams(2, 0), 0);
  assert.strictEqual(uw.uwPiecesToGrams(0, 120), 0);

  // Explizite Deaktivierung am Artikel
  const disabled = uw.uwResolveUnitWeight({ item: { name: 'Banane', unit: 'g', isPieceFood: false } });
  assert.strictEqual(disabled.eligible, false);
}

// 2. Integrationstest mit materials.js + lager.js im Ember-VM-Kontext
{
  const ctx = createEmberContext(['unit-weights.js', 'materials.js', 'lager.js'], {
    inventory: {
      banane: { foodId: 'banane', name: 'Banane', unit: 'g', currentGrams: 360 },
      hafer: { foodId: 'hafer', name: 'Haferflocken', unit: 'g', currentGrams: 500 },
      unbekannt: { foodId: 'unbekannt', name: 'Spezialpulver', unit: 'g', currentGrams: 250 }
    }
  });
  ctx.invFmtGrams = (g, u) => `${Math.round(Number(g) || 0)} ${u || 'g'}`;

  // invFmtStock zeigt (~3 Stk) bei Banane, aber nichts bei Haferflocken oder Alt-Eintrag ohne unit_weight_g
  assert.strictEqual(ctx.invFmtStock(ctx.state.inventory.banane), '360 g (3 Stk)');
  assert.strictEqual(ctx.invFmtStock(ctx.state.inventory.hafer), '500 g');
  assert.strictEqual(ctx.invFmtStock(ctx.state.inventory.unbekannt), '250 g');

  // resolveOrCreateMaterial + matUnitSize + matConvertQty
  const matEi = ctx.resolveOrCreateMaterial({ name: 'Bio-Ei', unit: 'g', unit_weight_g: 60, per100: { kcal100: 155, p100: 13, c100: 1.1, f100: 11 } });
  assert.strictEqual(matEi.unit_weight_g, 60);
  assert.strictEqual(matEi.unitSize, 60);
  assert.strictEqual(ctx.matConvertQty(2, 'Stk', 'g', ctx.matUnitSize(matEi)), 120);

  // Rezept ohne explizites unit_weight_g nutzt Fallback aus unit-weights.js
  const matBanane = ctx.resolveOrCreateMaterial({ name: 'Banane', unit: 'g', per100: { kcal100: 89, p100: 1.1, c100: 22.8, f100: 0.3 } });
  assert.strictEqual(ctx.matUnitSize(matBanane), 120);
  assert.strictEqual(ctx.matConvertQty(360, 'g', 'Stk', ctx.matUnitSize(matBanane)), 3);
}

// 3. Stückware-Erkennung, Einheitensperre & strikte Auflösung
{
  assert.strictEqual(uw.uwIsPieceGood({ unit: 'Stk' }), true);
  assert.strictEqual(uw.uwIsPieceGood({ invItem: { unit: 'g', trackDiscreteUnits: true } }), true);
  assert.strictEqual(uw.uwIsPieceGood({ invItem: { unit: 'g' } }), false);
  assert.deepStrictEqual(uw.uwAllowedUnits({ invItem: { unit: 'g', trackDiscreteUnits: true } }), ['Stk', 'g', 'ml']);
  assert.deepStrictEqual(uw.uwAllowedUnits({ invItem: { unit: 'Blatt' } }), ['Blatt', 'g', 'ml', 'Stk']);
  assert.deepStrictEqual(uw.uwAllowedUnits({ invItem: { unit: 'g' } }), ['g', 'ml', 'Stk']);

  const missingW = uw.uwResolvePieceWeight({ invItem: { name: 'Spezial-Riegel', unit: 'Stk' } });
  assert.strictEqual(missingW.isPieceGood, true);
  assert.strictEqual(missingW.unitWeightG, 0);
  assert.strictEqual(missingW.hasValidWeight, false);
}

// 4. Integration: Bestandsabbuchung & Storno für Stückware (Stk-Bestand & g-Bestand mit Stückgewicht, inkl. 0.75 Stk)
{
  const ctx = createEmberContext(['unit-weights.js', 'materials.js', 'belege.js', 'inventory.js', 'lager.js'], {
    settings: { inventoryEnabled: true },
    inventory: {
      riegel: {
        foodId: 'riegel', name: 'Proteinriegel', unit: 'Stk',
        trackDiscreteUnits: true, unitSize: 50, unit_weight_g: 50,
        currentGrams: 5, totalValue: 10, avgPricePer100g: 200
      },
      apfel: {
        foodId: 'apfel', name: 'Elstar Apfel', unit: 'g',
        trackDiscreteUnits: true, unitSize: 150, unit_weight_g: 150,
        currentGrams: 600, totalValue: 2.4, avgPricePer100g: 0.4
      },
      ohne_gew: {
        foodId: 'ohne_gew', name: 'Unbekannt-Stück', unit: 'g',
        trackDiscreteUnits: true,
        currentGrams: 500, totalValue: 1, avgPricePer100g: 0.2
      }
    }
  });
  ctx.invConsumptionMode = () => 'HOME';
  ctx.invIsActiveItem = () => true;

  // 4a. Direkter Verzehr: 0.75 Stk vom Stk-Bestand + 0.5 Stk vom g-Bestand (über 0.5 * 150 = 75 g)
  const entry = { id: 'ent_test_1', name: 'Test-Bowl', date: '2026-12-15' };
  const res = ctx.invBookConsumption(entry, [
    { name: 'Proteinriegel', grams: 0.75, unit: 'Stk', unitSize: 50 },
    { name: 'Elstar Apfel', grams: 0.5, unit: 'Stk', unitSize: 150 }
  ], true, 'HOME');
  assert.strictEqual(res.ok, true);
  assert.strictEqual(ctx.state.inventory.riegel.currentGrams, 4.25);
  assert.strictEqual(ctx.state.inventory.apfel.currentGrams, 525);

  // Storno stellt exakte Mengen wieder her
  ctx.invRevertEntry(entry);
  assert.strictEqual(ctx.state.inventory.riegel.currentGrams, 5);
  assert.strictEqual(ctx.state.inventory.apfel.currentGrams, 600);

  // 4b. Rezeptvorschau bei fehlendem Stückgewicht: nicht still 1 Stk = 1 g rechnen, sondern als missing melden
  const preview = ctx.invPreviewRecipeDeduction({
    id: 'rec_missing',
    name: 'Testrezept',
    items: [{ name: 'Unbekannt-Stück', grams: 2, unit: 'Stk' }]
  }, 1);
  assert.strictEqual(preview.missing.length, 1);
  assert.ok(preview.missing[0].name.includes('Stückgewicht fehlt'));
}

console.log('unit-weights: alle Tests ok');
