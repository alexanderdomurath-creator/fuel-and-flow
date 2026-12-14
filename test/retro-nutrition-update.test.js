// Ausführen: node test/retro-nutrition-update.test.js
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext(['inventory.js', 'materials.js']);

// 1. Rückwirkungsfenster-Validierung & Standardwert 7
assert.strictEqual(ctx.matGetNutritionLookbackDays(), 7);
assert.strictEqual(ctx.matNormalizeLookbackDays(''), 7);
assert.strictEqual(ctx.matNormalizeLookbackDays(null), 7);
assert.strictEqual(ctx.matNormalizeLookbackDays('abc'), 7);
assert.strictEqual(ctx.matNormalizeLookbackDays(0), 7);
assert.strictEqual(ctx.matNormalizeLookbackDays(-5), 7);
assert.strictEqual(ctx.matNormalizeLookbackDays(1), 1);
assert.strictEqual(ctx.matNormalizeLookbackDays('14'), 14);
assert.strictEqual(ctx.matNormalizeLookbackDays(9999), 365);

// 2. Rundung & Formatierung (kcal ganzzahlig, Makros 1 Nachkommastelle mit Komma, Vorzeichen, NaN-Schutz)
assert.strictEqual(ctx.matFmtKcalVal(284.6), '285 kcal');
assert.strictEqual(ctx.matFmtKcalVal(undefined), '0 kcal');
assert.strictEqual(ctx.matFmtKcalVal(NaN), '0 kcal');
assert.strictEqual(ctx.matFmtMacroVal(12.54), '12,5 g');
assert.strictEqual(ctx.matFmtMacroVal(15), '15,0 g');
assert.strictEqual(ctx.matFmtMacroVal(NaN), '0,0 g');
assert.strictEqual(ctx.matFmtKcalDelta(240, 285), '+45 kcal');
assert.strictEqual(ctx.matFmtKcalDelta(240, 220), '-20 kcal');
assert.strictEqual(ctx.matFmtKcalDelta(240, 240.4), '±0 kcal');
assert.strictEqual(ctx.matFmtMacroDelta(12.5, 15.0), '+2,5 g');
assert.strictEqual(ctx.matFmtMacroDelta(12.5, 11.5), '-1,0 g');
assert.strictEqual(ctx.matFmtMacroDelta(12.5, 12.54), '±0,0 g');

// 3. Stammdaten, direkte Rezepte, verschachtelte Rezepte & Verzehre im/außerhalb Fenster
const mOats = ctx.resolveOrCreateMaterial({
  name: 'Haferflocken',
  unit: 'g',
  per100: { kcal100: 350, p100: 12, c100: 60, f100: 6 }
});
const mMilk = ctx.resolveOrCreateMaterial({
  name: 'Milch',
  unit: 'ml',
  per100: { kcal100: 64, p100: 3.3, c100: 4.8, f100: 3.5 }
});
const mEgg = ctx.resolveOrCreateMaterial({
  name: 'Ei',
  unit: 'g',
  unitSize: 60,
  per100: { kcal100: 143, p100: 12.6, c100: 0.7, f100: 9.5 }
});

// Direktes Rezept r1 (Haferflocken + Milch)
ctx.state.recipes.push({
  id: 'r_porridge',
  name: 'Porridge',
  items: [
    { id: 'i1', name: 'Haferflocken', grams: 100, unit: 'g', kcal100: 350, p100: 12, c100: 60, f100: 6 },
    { id: 'i2', name: 'Milch', grams: 200, unit: 'ml', kcal100: 64, p100: 3.3, c100: 4.8, f100: 3.5 }
  ]
});
ctx.matSyncRecipes();
const recPorridgeMat = ctx.matRecipeMaterialOf({ id: 'r_porridge' });

// Verschachteltes Rezept r_nested (enthält Porridge-RECIPE als Komponente)
ctx.state.recipes.push({
  id: 'r_nested',
  name: 'Frühstücks-Bowl',
  items: [
    { id: 'i3', name: 'Porridge', grams: 1, unit: 'PORTION', materialId: recPorridgeMat.id, kcal100: 478, p100: 18.6, c100: 69.6, f100: 13 }
  ]
});
ctx.matSyncRecipes();

const analysis = ctx.matAnalyzeAffectedRecipes(mOats);
assert.strictEqual(analysis.directRecipes.length, 1);
assert.strictEqual(analysis.directRecipes[0].id, 'r_porridge');
assert.strictEqual(analysis.nestedSkippedRecipes.length, 1);
assert.strictEqual(analysis.nestedSkippedRecipes[0].id, 'r_nested');

// Logs über verschiedene Tage anlegen (fixiertes Heute: 2026-12-14)
const dToday = '2026-12-14';
const d3 = '2026-12-11';   // Tag 4 (innerhalb 7 Tage)
const d10 = '2026-12-04';  // Tag 11 (außerhalb 7 Tage, innerhalb 14 Tage)
const d40 = '2026-11-04';  // Tag 41 (außerhalb 30 Tage)

ctx.state.logs = {
  [dToday]: {
    entries: [
      { id: 'e_direct_today', name: 'Haferflocken (50 g)', kcal: 175, p: 6, c: 30, f: 3, invItems: [{ name: 'Haferflocken', grams: 50, unit: 'g', materialId: mOats.id }] },
      { id: 'e_recipe_today', recipeId: 'r_porridge', mult: 1.5, name: 'Porridge (1.5x)', kcal: 717, p: 27.9, c: 104.4, f: 19.5 },
      { id: 'e_nested_today', recipeId: 'r_nested', mult: 1, name: 'Frühstücks-Bowl', kcal: 478, p: 18.6, c: 69.6, f: 13 }
    ]
  },
  [d3]: {
    entries: [
      { id: 'e_direct_d3', name: 'Haferflocken (100 g)', kcal: 350, p: 12, c: 60, f: 6 } // ohne invItems (z. B. Lager aus)
    ]
  },
  [d10]: {
    entries: [
      { id: 'e_direct_d10', name: 'Haferflocken (80 g)', kcal: 280, p: 9.6, c: 48, f: 4.8 }
    ]
  },
  [d40]: {
    entries: [
      { id: 'e_direct_d40', name: 'Haferflocken (100 g)', kcal: 350, p: 12, c: 60, f: 6 }
    ]
  }
};

const oldPer100 = ctx.matGetPer100(mOats);
const newPer100 = { kcal100: 400, p100: 14.5, c100: 62.3, f100: 8.1 };

// 7-Tage-Fenster: sollte e_direct_today, e_recipe_today, e_direct_d3 finden (NICHT e_nested_today, NICHT d10, NICHT d40)
const hits7 = ctx.matFindRetroLogHits(mOats, oldPer100, newPer100, analysis, 7, dToday);
assert.deepStrictEqual(JSON.parse(JSON.stringify(hits7.map(h => h.entryId).sort())), ['e_direct_d3', 'e_direct_today', 'e_recipe_today']);

// 1-Tage-Fenster (nur heute): nur e_direct_today und e_recipe_today
const hits1 = ctx.matFindRetroLogHits(mOats, oldPer100, newPer100, analysis, 1, dToday);
assert.deepStrictEqual(JSON.parse(JSON.stringify(hits1.map(h => h.entryId).sort())), ['e_direct_today', 'e_recipe_today']);

// 14-Tage-Fenster: zusätzlich e_direct_d10
const hits14 = ctx.matFindRetroLogHits(mOats, oldPer100, newPer100, analysis, 14, dToday);
assert.deepStrictEqual(JSON.parse(JSON.stringify(hits14.map(h => h.entryId).sort())), ['e_direct_d10', 'e_direct_d3', 'e_direct_today', 'e_recipe_today']);

// Exakte Zwischenberechnung vor Rundung prüfen:
// e_direct_today (50g): 400*0.5=200 kcal, P 7.25 -> 7.3, C 31.15 -> 31.2, F 4.05 -> 4.1
// e_recipe_today (1.5x): Porridge neu = (400 + 128) = 528 kcal * 1.5 = 792 kcal; P (14.5 + 6.6)*1.5 = 31.65 -> 31.7
const selectedKeys = new Set([`${dToday}|e_direct_today`, `${dToday}|e_recipe_today`]); // e_direct_d3 abgewählt!
const updatedCount = ctx.matApplyRetroLogUpdates(hits7, selectedKeys);
assert.strictEqual(updatedCount, 2);

const eDirectToday = ctx.state.logs[dToday].entries.find(e => e.id === 'e_direct_today');
assert.strictEqual(eDirectToday.kcal, 200);
assert.strictEqual(eDirectToday.p, 7.3);
assert.strictEqual(eDirectToday.c, 31.2);
assert.strictEqual(eDirectToday.f, 4.1);

const eRecipeToday = ctx.state.logs[dToday].entries.find(e => e.id === 'e_recipe_today');
assert.strictEqual(eRecipeToday.kcal, 792);
assert.strictEqual(eRecipeToday.p, 31.7);

// Abgewählter Eintrag e_direct_d3 und Eintrag außerhalb Fenster d10/d40 und verschachteltes Rezept unverändert
assert.strictEqual(ctx.state.logs[d3].entries[0].kcal, 350);
assert.strictEqual(ctx.state.logs[d10].entries[0].kcal, 280);
assert.strictEqual(ctx.state.logs[d40].entries[0].kcal, 350);
assert.strictEqual(ctx.state.logs[dToday].entries.find(e => e.id === 'e_nested_today').kcal, 478);

// Direkte Rezepte aktualisieren & verschachteltes Rezept ausklammern
const recUpdCount = ctx.matApplyNutritionToDirectRecipes(analysis.directRecipes, mOats, newPer100);
assert.strictEqual(recUpdCount, 1);
assert.strictEqual(ctx.state.recipes.find(r => r.id === 'r_porridge').items[0].kcal100, 400);
assert.strictEqual(ctx.state.recipes.find(r => r.id === 'r_nested').items[0].kcal100, 478);

// 4. Diskrete Stück-Einheit (Stk mit unitSize 60g) bei Direktverzehr
ctx.state.logs[dToday].entries.push({
  id: 'e_egg_stk',
  name: 'Ei (2 Stk)',
  kcal: 172,
  p: 15.1,
  c: 0.8,
  f: 11.4
});
const eggHits = ctx.matFindRetroLogHits(mEgg, ctx.matGetPer100(mEgg), { kcal100: 155, p100: 13, c100: 1, f100: 11 }, { directRecipes: [], nestedSkippedRecipes: [] }, 7, dToday);
assert.strictEqual(eggHits.length, 1);
// 2 Stk * 60g = 120g -> 1.2 * 155 = 186 kcal
assert.strictEqual(Math.round(eggHits[0].after.kcal), 186);

// 5. Ohne Treffer im Fenster: matPrepareNutritionUpdate speichert direkt ohne Modal
const mNoLogs = ctx.resolveOrCreateMaterial({ name: 'Chiasamen', unit: 'g', per100: { kcal100: 486, p100: 17, c100: 42, f100: 31 } });
const directRes = ctx.matPrepareNutritionUpdate(mNoLogs, ctx.matGetPer100(mNoLogs), { kcal100: 490, p100: 18, c100: 40, f100: 32 }, 'manuell');
assert.strictEqual(directRes.openedModal, false);
assert.strictEqual(mNoLogs.macrosPerYield.kcal, 490);

console.log('retro-nutrition-update: alle Tests ok');
