const assert = require('assert');
const { createEmberContext } = require('./env');

function makeCtx(extraState = {}) {
  const ctx = createEmberContext(
    ['inventory.js', 'lager.js', 'nonfood.js', 'pharmacy.js', 'belege.js', 'materials.js', 'materials-sync.js', 'materials-report.js'],
    {
      settings: { inventoryEnabled: true },
      shoppingList: [],
      shoppingHistory: [],
      ...extraState
    }
  );
  ctx.escapeHtmlAttr = s => String(s == null ? '' : s);
  ctx.showToast = msg => { ctx._toasts = ctx._toasts || []; ctx._toasts.push(msg); };
  ctx.render = () => {};
  ctx.getTodayStr = () => '2026-12-22';
  return ctx;
}

// 1. Anlegen eines Medikaments mit Wirkstoff, MHD, Anbruchdatum, min_stock & Doppelkauf-Check
{
  const ctx = makeCtx({
    inventory: {
      haferflocken: { foodId: 'haferflocken', name: 'Haferflocken', unit: 'g', currentGrams: 500, avgPricePer100g: 0.3, totalValue: 1.5, minThresholdGrams: 200, lastUpdated: '2026-12-01T10:00:00Z' }
    }
  });
  ctx.eval(`
    const r = phCreateItem({
      type: 'medication',
      storage_location: 'Hausapotheke',
      name: 'Ibuprofen akut 400',
      active_ingredient: 'Ibuprofen',
      dosage_form: 'Tablette',
      strength: '400 mg',
      stock: 6,
      pack_size: 20,
      unit: 'Stk',
      default_dose: 1,
      min_stock: 5,
      expiry_date: '2027-01-15',
      opened_at: '2026-12-01',
      shelf_life_after_opening_days: 90,
      prescription_required: false,
      leaflet_url: 'https://example.org/ibu400.pdf'
    });
    globalThis._r1 = r;
  `);
  const r = ctx._r1;
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.item.type, 'medication');
  assert.strictEqual(r.item.storage_location, 'Hausapotheke');
  assert.strictEqual(r.item.active_ingredient, 'Ibuprofen');
  assert.strictEqual(r.item.dosage_form, 'Tablette');
  assert.strictEqual(r.item.strength, '400 mg');
  assert.strictEqual(r.item.expiry_date, '2027-01-15');
  assert.strictEqual(r.item.opened_at, '2026-12-01');
  assert.strictEqual(r.item.shelf_life_after_opening_days, 90);
  assert.strictEqual(r.item.min_stock, 5);
  assert.strictEqual(r.item.minThresholdGrams, 5);
  assert.strictEqual(r.item.currentGrams, 6);
  assert.strictEqual(r.item.category, 'Medikamente / Supplements');

  // Doppelkauf-Erkennung für denselben Wirkstoff
  const dupes = ctx.eval(`phFindIngredientDuplicates('ibuprofen')`);
  assert.strictEqual(dupes.length, 1);
  assert.strictEqual(dupes[0].item.name, 'Ibuprofen akut 400');

  // Bestehendes Lebensmittel bleibt unverändert und abwärtskompatibel
  assert.strictEqual(ctx.eval(`phItemType(state.inventory.haferflocken)`), 'food');
  assert.strictEqual(ctx.eval(`phExpiryStatus(state.inventory.haferflocken).status`), 'none');
}

// 2. Ablauf- & Anbruch-Warnstufen (MHD vs. opened_at + shelf_life_after_opening_days)
{
  const ctx = makeCtx();
  // MHD in 24 Tagen (2027-01-15 vs 2026-12-22) -> 'soon' (<= 30 Tage)
  const stSoon = ctx.eval(`phExpiryStatus({ expiry_date: '2027-01-15' }, '2026-12-22')`);
  assert.strictEqual(stSoon.status, 'soon');
  assert.strictEqual(stSoon.daysLeft, 24);
  assert.ok(stSoon.shortLabel.includes('Läuft bald ab'));

  // MHD in 45 Tagen -> 'warn' (31-60 Tage)
  const stWarn = ctx.eval(`phExpiryStatus({ expiry_date: '2027-02-05' }, '2026-12-22')`);
  assert.strictEqual(stWarn.status, 'warn');
  assert.strictEqual(stWarn.daysLeft, 45);

  // MHD weit in der Zukunft, aber Anbruchfrist abgelaufen (2026-11-01 + 30 Tage = 2026-12-01 < 2026-12-22)
  const stOpenExp = ctx.eval(`phExpiryStatus({ expiry_date: '2028-12-31', opened_at: '2026-11-01', shelf_life_after_opening_days: 30 }, '2026-12-22')`);
  assert.strictEqual(stOpenExp.status, 'expired');
  assert.strictEqual(stOpenExp.reason, 'opened');
  assert.strictEqual(stOpenExp.effectiveDate, '2026-12-01');
  assert.ok(stOpenExp.shortLabel.includes('abgelaufen'));

  // MHD > 60 Tage ohne knappe Anbruchfrist -> 'ok'
  const stOk = ctx.eval(`phExpiryStatus({ expiry_date: '2027-06-01' }, '2026-12-22')`);
  assert.strictEqual(stOk.status, 'ok');
}

// 3. Korrekte Filterung zwischen Lebensmitteln, Supplements, Hausapotheke & Reiseapotheke
{
  const ctx = makeCtx({
    inventory: {
      hafer: { foodId: 'hafer', name: 'Haferflocken', unit: 'g', currentGrams: 500, minThresholdGrams: 0, lastUpdated: '2026-12-01T10:00:00Z' }
    }
  });
  ctx.eval(`
    phCreateItem({ type: 'medication', storage_location: 'Hausapotheke', name: 'Ibuprofen 400', active_ingredient: 'Ibuprofen', stock: 10, unit: 'Stk' });
    phCreateItem({ type: 'medication', storage_location: 'Reiseapotheke', name: 'Vomex A', active_ingredient: 'Dimenhydrinat', stock: 10, unit: 'Stk' });
    phCreateItem({ type: 'supplement', name: 'Vitamin D3', active_ingredient: 'Cholecalciferol', strength: '1000 IE', stock: 60, unit: 'Stk' });
  `);

  // Standard-Filter 'all' (Vorrat) blendet Medikamente aus, zeigt aber Lebensmittel & Supplements
  const allNames = ctx.eval(`matDirFilter = 'all'; matDirQ = ''; matDirRows().map(r => r.m.name)`);
  assert.ok(allNames.includes('Haferflocken'));
  assert.ok(allNames.includes('Vitamin D3'));
  assert.ok(!allNames.includes('Ibuprofen 400'));
  assert.ok(!allNames.includes('Vomex A'));

  // Filter 'food' zeigt nur Lebensmittel
  const foodNames = ctx.eval(`matDirFilter = 'food'; matDirRows().map(r => r.m.name)`);
  assert.deepStrictEqual(foodNames, ['Haferflocken']);

  // Filter 'supplement' zeigt nur Supplements (und Flag supplement === true bleibt gesetzt)
  const suppNames = ctx.eval(`matDirFilter = 'supplement'; matDirRows().map(r => r.m.name)`);
  assert.deepStrictEqual(suppNames, ['Vitamin D3']);
  assert.strictEqual(ctx.state.inventory['vitamin-d3'].supplement, true);

  // Filter 'pharmacy' zeigt Hausapotheke + Reiseapotheke und unterstützt Orts-Unterfilter
  const phAll = ctx.eval(`matDirFilter = 'pharmacy'; phLocationFilter = 'all'; matDirRows().map(r => r.m.name)`);
  assert.deepStrictEqual(phAll, ['Ibuprofen 400', 'Vomex A']);
  const phTravel = ctx.eval(`phLocationFilter = 'Reiseapotheke'; matDirRows().map(r => r.m.name)`);
  assert.deepStrictEqual(phTravel, ['Vomex A']);

  // Suche nach Wirkstoff findet Medikament auch aus 'all'
  const searchByIng = ctx.eval(`matDirFilter = 'all'; matDirQ = 'dimenhydrinat'; matDirRows().map(r => r.m.name)`);
  assert.deepStrictEqual(searchByIng, ['Vomex A']);
}

// 4. 1-Tap „Eingenommen“: Bestandsreduktion, Materialbeleg, Privat-Log, Auto-Anbruch, min_stock Nachkauf & Storno
{
  const ctx = makeCtx();
  ctx.eval(`
    const c = phCreateItem({
      type: 'medication',
      storage_location: 'Hausapotheke',
      name: 'Nasenspray',
      active_ingredient: 'Xylometazolin',
      dosage_form: 'Spray',
      strength: '0,1 %',
      stock: 5,
      pack_size: 10,
      unit: 'ml',
      default_dose: 1,
      min_stock: 5,
      shelf_life_after_opening_days: 30
    });
    globalThis._k = c.key;
  `);
  const key = ctx._k;
  // Noch bei 5 (nicht < 5): noch nicht auf Einkaufsliste
  assert.strictEqual(ctx.eval(`phNeedsReorder(state.inventory['${key}'])`), false);
  assert.strictEqual(ctx.state.shoppingList.length, 0);

  // 1-Tap „Eingenommen“ -> Bestand fällt auf 4 (< min_stock 5)
  const res = ctx.eval(`phTakeDose('${key}')`);
  assert.strictEqual(res.ok, true);
  assert.strictEqual(ctx.state.inventory[key].currentGrams, 4);
  assert.strictEqual(ctx.state.inventory[key].opened_at, '2026-12-22'); // Auto-Anbruch!
  assert.strictEqual(res.entry.mode, 'HOME');
  assert.strictEqual(res.entry.modeLabel, 'Privat');
  assert.ok(res.entry.timestamp);
  assert.ok(res.entry.docId);

  // Nachkauf-Flag & automatische Übernahme auf Einkaufsliste (ohne Duplikat bei weiterer Einnahme)
  assert.strictEqual(ctx.eval(`phNeedsReorder(state.inventory['${key}'])`), true);
  assert.strictEqual(res.addedToShop, true);
  assert.strictEqual(ctx.state.shoppingList.length, 1);
  assert.strictEqual(ctx.state.shoppingList[0].name, 'Nasenspray');

  // Zweite Einnahme -> Bestand auf 3, aber KEIN Duplikat auf Einkaufsliste
  const res2 = ctx.eval(`phTakeDose('${key}')`);
  assert.strictEqual(ctx.state.inventory[key].currentGrams, 3);
  assert.strictEqual(res2.addedToShop, false);
  assert.strictEqual(ctx.state.shoppingList.length, 1);

  // Medikamenten-Belege tauchen nicht im Ernährungs-Reporting auf
  const repDocs = ctx.eval(`matRepConsumptionDocs('2026-12-01')`);
  assert.strictEqual(repDocs.length, 0);

  // Storno bucht Bestand sauber zurück
  const rev = ctx.eval(`phReverseIntake('${res2.entry.id}')`);
  assert.strictEqual(rev.ok, true);
  assert.strictEqual(ctx.state.inventory[key].currentGrams, 4);
  assert.strictEqual(ctx.state.medLogs.find(l => l.id === res2.entry.id).isReversed, true);

  // Supabase-Mirror enthält optionale Felder für Medikamente, ohne normale Lebensmittel zu belasten
  const mirrorRows = ctx.eval(`matMirrorBuildRows()`);
  const medRow = mirrorRows.materials.find(r => r.inv_key === key);
  assert.ok(medRow);
  assert.strictEqual(medRow.storage_type, 'medication');
  assert.strictEqual(medRow.active_ingredient, 'Xylometazolin');
  assert.strictEqual(medRow.shelf_life_after_opening_days, 30);
  assert.strictEqual(medRow.min_stock, 5);
}

console.log('pharmacy: alle Tests ok');
