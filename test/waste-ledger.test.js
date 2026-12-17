// Ausführen: node test/waste-ledger.test.js
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext(['co2-ledger.js', 'waste-ledger.js']);

ctx.eval(`
  co2State.factors = [
    { id: 'f1', activity_type: 'food_beef', factor_kg_co2e: 13.3, unit: 'kg', valid_from: '2026-01-01', valid_to: null, is_active: true }
  ];
  co2State.costObjects = [
    { id: 'co-wohnen', code: '1000-WOHNEN', name: 'Wohnen', default_sector: 'HOUSEHOLD', type: 'COST_CENTER', is_active: true },
    { id: 'co-alltag', code: '1100-ALLTAG', name: 'Alltag', default_sector: 'FOOD', type: 'COST_CENTER', is_active: true },
    { id: 'ia-umzug',  code: 'IA_UMZUG_HH', name: 'Umzug Hamburg', default_sector: 'HOUSEHOLD', type: 'INTERNAL_ORDER', is_active: true }
  ];
  function render() {}
  function showToast() {}
  function uiIcon(name) { return '<svg data-icon="' + name + '"></svg>'; }
`);

// 1. One-Tap-Log: Restmüll 35L (3,5 kg * 0,35 = 1,225 kg CO2e)
ctx.wlTriggerBag('residual', '35l');
assert.strictEqual(ctx.state.wasteLogs.length, 1);
const resBag = ctx.state.wasteLogs[0];
assert.strictEqual(resBag.kind, 'bag');
assert.strictEqual(resBag.fraction, 'residual');
assert.strictEqual(resBag.accountId, '4350');
assert.strictEqual(resBag.costCenter, '1000');
assert.ok(Math.abs(resBag.weightKg - 3.5) < 1e-6);
assert.ok(Math.abs(resBag.co2Kg - 1.225) < 1e-6);

// 2. Wurmkiste 2,5L-Eimer (1,0 kg * 0,03 = 0,03 kg CO2e), Gelber Sack 60L (1,8 kg * 0,03 = 0,054 kg CO2e) & Altpapier (5 kg * 0,03 = 0,15 kg CO2e)
ctx.wlTriggerBag('worm', 'small');
ctx.wlTriggerBag('recycling', 'yellow60');
ctx.wlTriggerBag('paper', 'box');
assert.ok(Math.abs(ctx.state.wasteLogs[2].co2Kg - 0.03) < 1e-6);
assert.ok(Math.abs(ctx.state.wasteLogs[1].co2Kg - 0.054) < 1e-6);
assert.ok(Math.abs(ctx.state.wasteLogs[0].co2Kg - 0.15) < 1e-6);

// 2b. Klassifizierung Wurmkiste vs. Restmüll (keine Zitrusfrüchte, kein Brot, keine tierischen Produkte)
assert.strictEqual(ctx.wlClassifySpoilageFraction({ name: 'Karotten', category: 'Gemüse' }), 'worm');
assert.strictEqual(ctx.wlClassifySpoilageFraction({ name: 'Äpfel Braeburn', category: 'Obst' }), 'worm');
assert.strictEqual(ctx.wlClassifySpoilageFraction({ name: 'Zitronen Bio', category: 'Obst' }), 'residual');
assert.strictEqual(ctx.wlClassifySpoilageFraction({ name: 'Vollkornbrot', category: 'Backwaren' }), 'residual');
assert.strictEqual(ctx.wlClassifySpoilageFraction({ name: 'Rinderhack', category: 'Fleisch & Fisch' }), 'residual');
assert.strictEqual(ctx.wlClassifySpoilageFraction({ name: 'Joghurt Natur', category: 'Milchprodukte' }), 'residual');
assert.strictEqual(ctx.wlClassifySpoilageFraction({ name: 'Spülmittel', nonFood: true }), 'residual');

// 3. Sperrmüll mit Innenauftrag
ctx.wlSetBulkyCostObj('ia-umzug');
ctx.wlTriggerBag('bulky', 'medium');
assert.strictEqual(ctx.state.wasteLogs[0].costObjectId, 'ia-umzug');
assert.ok(Math.abs(ctx.state.wasteLogs[0].co2Kg - 7.5) < 1e-6);

// 4. Bewegungsart 551 (Verderb): Doppelte Transparenz (Einkauf + Entsorgung) & Konto 4900
// Rinderhack -> automatisch Restmüll (0,35 kg CO2e/kg)
const wasteEntry = { id: 'w-1', date: '2026-12-06' };
const w551 = ctx.wlRecordSpoilage551({
  item: { foodId: 'beef', name: 'Rinderhack', category: 'Fleisch & Fisch', unit: 'g', nonFood: false },
  grams: 500,
  value: 5.5,
  reason: 'Verdorben',
  wasteEntry,
  matDoc: { docId: 'MAT-551' }
});
assert.ok(w551);
assert.strictEqual(w551.kind, 'spoilage_551');
assert.strictEqual(w551.fraction, 'residual');
assert.strictEqual(w551.movementCode, '551');
assert.strictEqual(w551.accountId, '4900');
assert.strictEqual(w551.costCenter, '1100');
assert.strictEqual(w551.finStatus, 'internal_only');
assert.ok(Math.abs(w551.weightKg - 0.5) < 1e-6);
assert.ok(Math.abs(w551.co2Kg - 0.175) < 1e-6); // 0.5 kg * 0.35 (Restmüll)
assert.ok(Math.abs(w551.purchaseCo2Kg - 6.65) < 1e-4); // 0.5 kg * 13.3
assert.strictEqual(wasteEntry.movementCode, '551');
assert.ok(Math.abs(wasteEntry.co2DisposalKg - 0.175) < 1e-6);
assert.ok(Math.abs(wasteEntry.co2PurchaseKg - 6.65) < 1e-4);

// 4b. Gemüsereste -> automatisch Wurmkiste (0,03 kg CO2e/kg)
const wWorm = ctx.wlRecordSpoilage551({
  item: { foodId: 'carrot', name: 'Karotten', category: 'Gemüse', unit: 'g', nonFood: false },
  grams: 1000,
  value: 1.5,
  reason: 'Verdorben'
});
assert.strictEqual(wWorm.fraction, 'worm');
assert.ok(Math.abs(wWorm.co2Kg - 0.03) < 1e-6);

// 5. Schwund: nur 4900 finanziell, 0 Entsorgungs-CO2e
const wShrink = ctx.wlRecordSpoilage551({
  item: { foodId: 'beef', name: 'Rinderhack', category: 'Fleisch & Fisch', unit: 'g', nonFood: false },
  grams: 200,
  value: 2.2,
  reason: 'Schwund'
});
assert.strictEqual(wShrink.co2Kg, 0);
assert.strictEqual(wShrink.accountId, '4900');

// 6. Storno markiert isReversed und stellt Lösch-Queues ein
w551.finDocId = 'fin-99';
w551.co2SyncedAt = '2026-12-06T12:00:00Z';
ctx.wlReverseLog(w551.id);
assert.strictEqual(w551.isReversed, true);
assert.ok(ctx.state.settings.wasteLedger.pendingFinReversals.includes('fin-99'));
assert.ok(ctx.state.settings.wasteLedger.pendingCo2Deletes.includes(w551.id));

// 7. Journal-Integration
const jEntries = ctx.co2JournalBuildLocalEntries();
assert.ok(jEntries.some(e => e.kind === 'waste' && e.fraction === 'residual'));

// 8. Fallback bei fehlenden category/fraction-Spalten in carbon_ledger (PGRST204)
(async () => {
  const calls = [];
  ctx.flRest = async (path, opts) => {
    calls.push({ path, opts });
    if (opts && opts.method === 'POST' && Array.isArray(opts.body) && opts.body[0].category) {
      const err = new Error("Could not find the 'category' column of 'carbon_ledger'");
      err.code = 'PGRST204';
      throw err;
    }
    return [];
  };
  const ok = await ctx.wlPostCo2Log(resBag);
  assert.strictEqual(ok, true);
  assert.strictEqual(ctx.eval('wlState.schemaNeedsMigration'), true);
  assert.ok(resBag.co2SyncedAt);
  const postCalls = calls.filter(c => c.opts && c.opts.method === 'POST');
  assert.strictEqual(postCalls.length, 2);
  assert.strictEqual(postCalls[0].opts.body[0].category, 'waste_scope_3_5');
  assert.strictEqual(postCalls[0].opts.body[0].fraction, 'residual');
  assert.strictEqual(postCalls[1].opts.body[0].category, undefined);

  // 9. Manuelle kg-Eingabe: Dezimal-Parsing (Punkt & Komma), Validierung, Preset-Interaktion & carbon_ledger
  assert.ok(Math.abs(ctx.wlParseKg('1,25') - 1.25) < 1e-9);
  assert.ok(Math.abs(ctx.wlParseKg('0.45') - 0.45) < 1e-9);
  assert.ok(Math.abs(ctx.wlParseKg(' ,5 ') - 0.5) < 1e-9);
  assert.strictEqual(ctx.wlParseKg('0'), 0);
  assert.strictEqual(ctx.wlParseKg('-1,5'), -1.5);
  assert.ok(Number.isNaN(ctx.wlParseKg('abc')));
  assert.ok(Number.isNaN(ctx.wlParseKg('1.2.3')));
  assert.ok(Number.isNaN(ctx.wlParseKg('')));

  // Ungültige Eingaben werden blockiert und setzen Fehlermeldung
  const countBeforeInvalid = ctx.state.wasteLogs.length;
  ctx.wlOnManualKgInput('residual', '0');
  await ctx.wlTriggerBag('residual');
  assert.strictEqual(ctx.state.wasteLogs.length, countBeforeInvalid);
  assert.ok(ctx.eval("wlState.manualInputs.residual.error").length > 0);

  ctx.wlOnManualKgInput('residual', '1,2abc');
  await ctx.wlTriggerBag('residual');
  assert.strictEqual(ctx.state.wasteLogs.length, countBeforeInvalid);
  assert.ok(ctx.eval("wlState.manualInputs.residual.error").length > 0);

  // Preset-Auswahl setzt manuelle Eingabe zurück
  ctx.wlSelectPreset('residual', '60l');
  assert.strictEqual(ctx.eval("wlState.manualInputs.residual.raw"), '');
  assert.strictEqual(ctx.eval("wlState.manualInputs.residual.error"), '');

  // Gültige manuelle Eingabe (1,25 kg Restmüll -> 1.25 * 0.35 = 0.4375 -> 0.438 kg CO2e)
  ctx.wlOnManualKgInput('residual', '1,25');
  const manualRes = await ctx.wlTriggerBag('residual');
  assert.ok(manualRes);
  assert.strictEqual(manualRes.kind, 'bag');
  assert.strictEqual(manualRes.isManual, true);
  assert.strictEqual(manualRes.presetId, '');
  assert.ok(/Manuell/i.test(manualRes.label));
  assert.ok(Math.abs(manualRes.weightKg - 1.25) < 1e-6);
  assert.ok(Math.abs(manualRes.co2Kg - 0.438) < 1e-6);
  assert.strictEqual(ctx.eval("wlState.manualInputs.residual.raw"), '');

  // Manuelle Eingabe mit Punkt (0.45 kg Gelber Sack -> 0.45 * 0.03 = 0.0135 -> 0.014 kg CO2e)
  ctx.wlOnManualKgInput('recycling', '0.45');
  const manualRec = await ctx.wlTriggerBag('recycling');
  assert.ok(manualRec);
  assert.strictEqual(manualRec.isManual, true);
  assert.ok(Math.abs(manualRec.weightKg - 0.45) < 1e-6);
  assert.ok(Math.abs(manualRec.co2Kg - 0.014) < 1e-6);

  // carbon_ledger Sync prüft unit='kg', quantity, co2e_kg und Manuell-Hinweis
  const manualCalls = [];
  ctx.flRest = async (path, opts) => {
    manualCalls.push({ path, opts });
    return [];
  };
  const syncedManual = await ctx.wlPostCo2Log(manualRes);
  assert.strictEqual(syncedManual, true);
  const manualPost = manualCalls.find(c => c.opts && c.opts.method === 'POST');
  assert.ok(manualPost);
  assert.strictEqual(manualPost.opts.body[0].unit, 'kg');
  assert.ok(Math.abs(manualPost.opts.body[0].quantity - 1.25) < 1e-6);
  assert.ok(Math.abs(manualPost.opts.body[0].co2e_kg - 0.438) < 1e-6);
  assert.strictEqual(manualPost.opts.body[0].category, 'waste_scope_3_5');
  assert.strictEqual(manualPost.opts.body[0].fraction, 'residual');
  assert.ok(/Manuell/i.test(manualPost.opts.body[0].notes));

  // UI-Rendering enthält manuelles kg-Eingabefeld
  const html = ctx.wlRenderQuickBar({ inModal: true });
  assert.ok(html.includes('wl-manual-input-residual'));
  assert.ok(html.includes('wlOnManualKgInput'));
  assert.ok(html.includes('>kg<'));

  console.log('waste-ledger: alle Tests ok');
})().catch(e => {
  console.error(e);
  process.exit(1);
});
