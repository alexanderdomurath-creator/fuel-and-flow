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

console.log('unit-weights: alle Tests ok');
