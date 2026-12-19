const test = require('node:test');
const assert = require('node:assert/strict');
const { createEmberContext } = require('./env');

function setupContext() {
  const ctx = createEmberContext([
    'lager.js',
    'inventory.js',
    'belege.js',
    'materials.js',
    'finance-link.js',
    'co2-ledger.js'
  ]);

  ctx.eval(`
    state.settings.inventoryEnabled = true;
    state.settings.modules = { finance: true, co2: true };
    state.logs = {};
    state.recipes = [];
    state.inventory = {
      'kaffeebohnen': {
        foodId: 'kaffeebohnen',
        name: 'Kaffeebohnen',
        unit: 'g',
        currentGrams: 500,
        totalValue: 10.00,
        avgPricePer100g: 2.00,
        nutr: { kcal100: 2, p100: 0.1, c100: 0, f100: 0, est: false }
      }
    };
    co2State.factors = [
      { id: 'f_drinks', activity_type: 'food_drinks', factor_kg_co2e: 0.5, unit: 'kg', valid_from: '2026-01-01', valid_to: null, is_active: true }
    ];
    co2State.costObjects = [
      { id: 'co-alltag', code: '1100-ALLTAG', name: 'Alltag', default_sector: 'FOOD', type: 'COST_CENTER', status: 'ACTIVE', is_active: true }
    ];
    flState.accounts = [
      { id: '1400', name: 'Lebensmittel-Vorrat', account_class: 'asset' },
      { id: '4510', name: 'Essen', account_class: 'expense' },
      { id: '1900', name: 'Verrechnung ember', account_class: 'clearing' }
    ];
    function getTodayStr() { return '2026-12-17'; }
    function ensureDayLog(d) {
      if (!state.logs[d]) state.logs[d] = { entries: [] };
      return state.logs[d];
    }
    function showToast() {}
    function render() {}
    function saveState() {
      if (typeof matSyncRecipes === 'function') matSyncRecipes();
      if (typeof matSyncStock === 'function') matSyncStock();
    }
    function alcAutoSync() {}
    function markDeletedId() {}
    function invIsActiveItem(it) { return !!(it && !it.deletedAt); }
    function flSession() { return { access_token: 'test-token', user: { id: 'u1', email: 'test@example.com' } }; }
    const postedStashDocs = [];
    const reversedStashDocs = [];
    const postedCarbonRows = [];
    async function flRest(path, opts = {}) {
      if (path === 'rpc/fin_post_document') {
        const id = '11111111-1111-4111-8111-' + String(postedStashDocs.length + 1).padStart(12, '0');
        postedStashDocs.push({ id, body: opts.body });
        return id;
      }
      if (path === 'rpc/fin_reverse_document') {
        reversedStashDocs.push(opts.body.p_doc_id);
        return true;
      }
      if (path.startsWith('fin_documents?')) {
        const m = /id=eq\.([^&]+)/.exec(path);
        const found = m ? postedStashDocs.find(x => x.id === decodeURIComponent(m[1])) : null;
        return found ? [{ id: found.id, status: 'open' }] : [];
      }
      if (path.startsWith('carbon_ledger?select=source_ref_id')) {
        return postedCarbonRows.map(r => ({ source_ref_id: r.source_ref_id }));
      }
      if (path === 'carbon_ledger' && opts.method === 'POST') {
        postedCarbonRows.push(...(Array.isArray(opts.body) ? opts.body : [opts.body]));
        return null;
      }
      return [];
    }
  `);
  return ctx;
}

test('Kaffee-Verzehr aus Bestand: Materialbeleg, carbon_ledger, Stash, Mengenänderung und Storno/Reversal', async () => {
  const ctx = setupContext();

  // 1. Kaffee-Verzehr (15 g Kaffeebohnen) buchen
  ctx.eval(`(() => {
    const log = ensureDayLog('2026-12-17');
    const entry = { id: 'ent_coffee_1', name: 'Kaffeebohnen (15g)', kcal: 0, p: 0, c: 0, f: 0, grams: 15 };
    log.entries.push(entry);
    invBookConsumption(entry, [{ name: 'Kaffeebohnen', grams: 15, unit: 'g', kcal100: 0 }], true, 'HOME');
  })()`);

  const doc1 = ctx.eval('state.materialDocuments[0]');
  assert.ok(doc1, 'Materialbeleg muss erzeugt sein');
  assert.equal(doc1.movementType, 'GI_CONSUMPTION');
  assert.equal(doc1.items[0].quantityGrams, -15);
  assert.equal(ctx.eval('state.inventory.kaffeebohnen.currentGrams'), 485);

  // carbon_ledger Metadaten am Beleg prüfen
  assert.ok(doc1.co2Consumption, 'co2Consumption muss am Beleg hängen');
  assert.equal(doc1.co2Consumption.lines[0].activity_type, 'food_drinks');
  assert.equal(doc1.co2Consumption.lines[0].quantity, 0.015);
  assert.equal(doc1.co2Consumption.lines[0].co2e_kg, 0.0075);
  assert.equal(doc1.co2Consumption.lines[0].source_ref_id, `amber_cons:${doc1.docId}:food_drinks`);

  // Stash-Status am Beleg prüfen: Verbrauchsbelege bleiben intern in ember
  assert.equal(doc1.finStatus, 'internal_only');
  assert.equal(doc1.finPayload, undefined);

  // 2. Sync nach Stash & carbon_ledger ausführen -> nur carbon_ledger wird gebucht, kein Stash-Finanzbeleg
  await ctx.eval(`(async () => {
    await co2SyncConsumptionDocs([state.materialDocuments[0]]);
    await flPostConsumptionDocs([state.materialDocuments[0]]);
  })()`);

  assert.equal(ctx.eval('postedCarbonRows.length'), 1);
  assert.equal(ctx.eval('postedCarbonRows[0].source_ref_id'), `amber_cons:${doc1.docId}:food_drinks`);
  assert.equal(ctx.eval('postedStashDocs.length'), 0);
  assert.equal(ctx.eval('state.materialDocuments[0].finStatus'), 'internal_only');

  // Idempotenz: nochmaliges Syncen darf keine Duplikate erzeugen
  await ctx.eval(`(async () => {
    await co2SyncConsumptionDocs([state.materialDocuments[0]]);
    await flPostConsumptionDocs([state.materialDocuments[0]]);
  })()`);
  assert.equal(ctx.eval('postedCarbonRows.length'), 1);
  assert.equal(ctx.eval('postedStashDocs.length'), 0);

  // 3. Mengenänderung (15g -> 30g) per Variante A (Storno + Neubuchung)
  ctx.eval(`(() => {
    const log = ensureDayLog('2026-12-17');
    const entry = log.entries[0];
    invRevertEntry(entry);
    entry.name = 'Kaffeebohnen (30g)';
    entry.grams = 30;
    invBookConsumption(entry, [{ name: 'Kaffeebohnen', grams: 30, unit: 'g', kcal100: 0 }], true, 'HOME');
  })()`);

  const docsAfterEdit = ctx.eval('state.materialDocuments');
  assert.equal(docsAfterEdit.length, 3, 'Original (GI), Storno (REVERSAL), Neubuchung (GI)');
  const newDoc = docsAfterEdit[0];
  const revDoc = docsAfterEdit[1];
  assert.equal(revDoc.movementType, 'REVERSAL');
  assert.equal(revDoc.reversedDocId, doc1.docId);
  assert.equal(newDoc.movementType, 'GI_CONSUMPTION');
  assert.equal(newDoc.items[0].quantityGrams, -30);
  assert.equal(ctx.eval('state.inventory.kaffeebohnen.currentGrams'), 470); // 500 - 30 = 470

  // carbon_ledger Reversal-Gegenbuchung prüfen (keine Stash-Finanz-Queue für interne Verbräuche)
  assert.equal(ctx.eval('co2ConsumptionReversalQueue().length'), 1);
  assert.equal(ctx.eval('co2ConsumptionReversalQueue()[0].is_offset_or_feedin'), true);
  assert.equal(ctx.eval('flQueue().length'), 0);

  await ctx.eval(`(async () => {
    await co2ProcessConsumptionReversals();
    await flProcessReversals(true);
  })()`);

  assert.equal(ctx.eval('postedCarbonRows.length'), 2); // Original + Gegenbuchung
  assert.equal(ctx.eval('postedCarbonRows[1].is_offset_or_feedin'), true);
  assert.equal(ctx.eval('reversedStashDocs.length'), 0);
  assert.equal(ctx.eval('flQueue().length'), 0);

  // 4. Storno des neuen Belegs (vor Stash/CO2-Sync -> Status 'cancelled', keine unnötige Remote-Buchung)
  ctx.eval(`(() => {
    const log = ensureDayLog('2026-12-17');
    invRevertEntry(log.entries[0]);
  })()`);
  assert.equal(ctx.eval('state.inventory.kaffeebohnen.currentGrams'), 500);
  assert.equal(newDoc.co2Consumption.status, 'cancelled');
  assert.equal(newDoc.finStatus, 'cancelled');

  // Idempotenz: nochmaliges Stornieren des bereits stornierten Belegs tut nichts
  const revAgain = ctx.eval(`invReverseDocument('${newDoc.docId}')`);
  assert.equal(revAgain.ok, false);
  assert.equal(ctx.eval('state.inventory.kaffeebohnen.currentGrams'), 500);
});

test('Unbewerteter 0-kcal-Kaffee (DIRECT_CONSUMPTION, ml-Einheit) & Altbestand ohne Beleg', async () => {
  const ctx = setupContext();

  // 1. 0-kcal Kaffee 200ml (nicht im Bestand) -> DIRECT_CONSUMPTION mit Einheit ml
  ctx.eval(`(() => {
    const log = ensureDayLog('2026-12-17');
    const entry = { id: 'ent_coffee_direct', name: 'Filterkaffee (200ml)', kcal: 0, p: 0, c: 0, f: 0 };
    log.entries.push(entry);
    invBookConsumption(entry, [{ name: 'Filterkaffee', grams: 200, unit: 'ml', kcal100: 0 }], true, 'HOME');
  })()`);

  const doc = ctx.eval('state.materialDocuments[0]');
  assert.ok(doc);
  assert.equal(doc.movementType, 'DIRECT_CONSUMPTION');
  assert.equal(doc.items[0].unit, 'ml');
  assert.equal(doc.items[0].quantityGrams, 200);
  assert.equal(doc.finStatus, 'internal_only'); // Verbrauchsbelege bleiben intern in ember
  assert.ok(doc.co2Consumption);
  assert.equal(doc.co2Consumption.lines[0].activity_type, 'food_drinks');
  assert.equal(doc.co2Consumption.lines[0].quantity, 0.2);

  // 2. Abwärtskompatibilität: bestehender Kaffee-Eintrag ohne docId/dcDocId/inv wirft beim Löschen keinen Fehler
  ctx.eval(`(() => {
    const log = ensureDayLog('2026-12-17');
    const legacy = { id: 'ent_legacy_coffee', name: 'Kaffee (alt)', kcal: 0, p: 0, c: 0, f: 0 };
    log.entries.push(legacy);
  })()`);
  assert.equal(ctx.eval(`co2RenderDayEntryCard(state.logs['2026-12-17'].entries[1])`), '');
  ctx.eval(`invRevertEntry(state.logs['2026-12-17'].entries[1])`);
  assert.ok(true);
});

test('Sichtbarkeit am Log-Eintrag & Materialbeleg, Einheitenumrechnung & Auto-Sync ohne vorab geladene Faktoren', async () => {
  const ctx = setupContext();

  // Zusätzliche Getränke-Varianten & Stück-Artikel prüfen
  assert.equal(ctx.eval(`co2ClassifyItem({ name: 'Röstkaffee', unit: 'g', consumptionType: 'STOCK' })`), 'food_drinks');
  assert.equal(ctx.eval(`co2ClassifyItem({ name: 'Bohnenkaffee', unit: 'g', consumptionType: 'STOCK' })`), 'food_drinks');

  // UI-Rendering-Stubs für invDocRowsHtml
  ctx.eval(`
    function escapeHtmlAttr(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function uiIcon() { return ''; }
    function invDocGoto() {}
    co2State.factors = null;
    co2State.costObjects = null;
    const remoteFactors = [
      { id: 'ef_food_drinks', activity_type: 'food_drinks', factor_kg_co2e: 0.6, unit: 'l', valid_from: '2026-01-01', valid_to: null, is_active: true }
    ];
    const remoteCostObjects = [
      { id: 'co-alltag', code: '1100-ALLTAG', name: 'Alltag', default_sector: 'FOOD', type: 'COST_CENTER', status: 'ACTIVE', is_active: true }
    ];
    const origFlRest = flRest;
    flRest = async function(path, opts = {}) {
      if (path.startsWith('emission_factors')) return remoteFactors;
      if (path.startsWith('fin_cost_objects')) return remoteCostObjects;
      return origFlRest(path, opts);
    };
  `);

  // 1. Kaffeebohnen (15 g) aus Bestand loggen -> co2OnConsumptionDocPosted triggert Auto-Sync auch bei factors=null
  ctx.eval(`(() => {
    const log = ensureDayLog('2026-12-17');
    const entry = { id: 'ent_beans_vis', name: 'Kaffeebohnen (15g)', kcal: 0, p: 0, c: 0, f: 0, grams: 15 };
    log.entries.push(entry);
    invBookConsumption(entry, [{ name: 'Kaffeebohnen', grams: 15, unit: 'g', kcal100: 0 }], true, 'HOME');
  })()`);

  // setTimeout(0) aus co2OnConsumptionDocPosted abwarten
  await new Promise(r => setTimeout(r, 40));

  const doc = ctx.eval('state.materialDocuments[0]');
  assert.equal(doc.co2Consumption.status, 'synced');
  assert.equal(doc.co2Consumption.lines[0].unit, 'liter');
  assert.equal(doc.co2Consumption.lines[0].emission_factor, 0.6);
  assert.equal(doc.co2Consumption.lines[0].quantity, 0.015);
  assert.equal(doc.co2Consumption.lines[0].co2e_kg, 0.009);
  assert.equal(ctx.eval('postedCarbonRows.length'), 1);

  // Sichtbarkeit am Log-Eintrag prüfen
  const entryHtml = ctx.eval(`co2RenderDayEntryCard(state.logs['2026-12-17'].entries[0])`);
  assert.ok(entryHtml.includes(doc.docId), 'Log-Detail muss Materialbeleg-ID zeigen');
  assert.ok(entryHtml.includes(doc.co2Consumption.lines[0].source_ref_id), 'Log-Detail muss source_ref_id zeigen');
  assert.ok(entryHtml.includes('0,009'), 'Log-Detail muss CO2e-Wert zeigen');
  assert.ok(entryHtml.includes('0,6'), 'Log-Detail muss Faktor zeigen');
  assert.ok(entryHtml.includes('an Stash übertragen'), 'Log-Detail muss Stash-Status zeigen');

  // Sichtbarkeit am Materialbeleg prüfen
  const docsHtml = ctx.eval(`invDocRowsHtml()`);
  assert.ok(docsHtml.includes('CO₂-Beleg'), 'Materialbeleg muss CO2-Beleg-Sektion zeigen');
  assert.ok(docsHtml.includes(doc.co2Consumption.lines[0].source_ref_id), 'Materialbeleg muss source_ref_id zeigen');
  assert.ok(docsHtml.includes('0,009'), 'Materialbeleg muss CO2e-Wert zeigen');

  // 2. Direktverzehr 250 ml Filterkaffee (dcDocId) -> Link & CO2-Beleg am Log-Eintrag sichtbar
  ctx.eval(`(() => {
    const log = ensureDayLog('2026-12-17');
    const entry = { id: 'ent_drink_vis', name: 'Filterkaffee (250ml)', kcal: 0, p: 0, c: 0, f: 0 };
    log.entries.push(entry);
    invBookConsumption(entry, [{ name: 'Filterkaffee', grams: 250, unit: 'ml', kcal100: 0 }], true, 'HOME');
  })()`);
  const drinkEntry = ctx.eval(`state.logs['2026-12-17'].entries[1]`);
  const drinkDoc = ctx.eval('state.materialDocuments[0]');
  assert.ok(drinkEntry.dcDocId, 'dcDocId muss gesetzt sein');
  const outsideBtnHtml = ctx.eval(`invRenderEntryOutsideBtn(state.logs['2026-12-17'].entries[1], 'ent_drink_vis')`);
  assert.ok(outsideBtnHtml.includes(drinkDoc.docId), 'dcDocId-Materialbeleg-Link muss im Log-Detail erscheinen');
  const drinkCardHtml = ctx.eval(`co2RenderDayEntryCard(state.logs['2026-12-17'].entries[1])`);
  assert.ok(drinkCardHtml.includes(drinkDoc.docId) && drinkCardHtml.includes('0,15'), 'CO2-Beleg für 250ml Filterkaffee (0,15 kg) muss sichtbar sein');

  // 3. Stück-Artikel (1 Stk Kaffeekapsel à 7 g) -> unitSize-Auflösung in co2BuildRowsForConsumptionDoc
  const stkRes = ctx.eval(`co2BuildRowsForConsumptionDoc({
    docId: 'MB-TEST-STK',
    postingDate: '2026-12-17',
    movementType: 'DIRECT_CONSUMPTION',
    items: [{ foodId: 'kaffeekapsel', foodName: 'Kaffeekapsel', unit: 'Stk', unitSize: 7, quantityGrams: 2 }]
  })`);
  assert.equal(stkRes.rows.length, 1);
  assert.equal(stkRes.rows[0].quantity, 0.014);
  assert.equal(stkRes.rows[0].co2e_kg, 0.0084);
});
