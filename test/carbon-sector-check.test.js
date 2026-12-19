// Ausführen: node --test test/carbon-sector-check.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { createEmberContext } = require('./env');

const VALID_SECTORS = new Set(['mobility', 'housing', 'nutrition', 'consumption']);

function assertValidSector(sector, label) {
  assert.ok(
    VALID_SECTORS.has(sector),
    `${label}: sector "${sector}" verletzt carbon_ledger_sector_check (${[...VALID_SECTORS].join(', ')})`
  );
}

test('co2NormalizeSector: Kanonische Werte, Groß-/Kleinschreibung, deutsche Labels, Leerwerte & Fallback', () => {
  const ctx = createEmberContext(['co2-ledger.js']);
  const norm = (raw, fb, act) => ctx.co2NormalizeSector(raw, fb, act);

  // Kanonisch
  assert.strictEqual(norm('mobility'), 'mobility');
  assert.strictEqual(norm('housing'), 'housing');
  assert.strictEqual(norm('nutrition'), 'nutrition');
  assert.strictEqual(norm('consumption'), 'consumption');

  // Legacy Uppercase / Mischschreibung
  assert.strictEqual(norm('FOOD'), 'nutrition');
  assert.strictEqual(norm(' Food '), 'nutrition');
  assert.strictEqual(norm('MOBILITY'), 'mobility');
  assert.strictEqual(norm('HOUSEHOLD'), 'housing');
  assert.strictEqual(norm('WASTE'), 'housing');
  assert.strictEqual(norm('OTHER'), 'consumption');
  assert.strictEqual(norm('SERVICES'), 'consumption');

  // Deutsche Labels
  assert.strictEqual(norm('Ernährung'), 'nutrition');
  assert.strictEqual(norm('Lebensmittel'), 'nutrition');
  assert.strictEqual(norm('Mobilität'), 'mobility');
  assert.strictEqual(norm('Verkehr'), 'mobility');
  assert.strictEqual(norm('Wohnen'), 'housing');
  assert.strictEqual(norm('Haushalt'), 'housing');
  assert.strictEqual(norm('Müll'), 'housing');
  assert.strictEqual(norm('Abfall'), 'housing');
  assert.strictEqual(norm('Konsum'), 'consumption');
  assert.strictEqual(norm('Sonstiges'), 'consumption');
  assert.strictEqual(norm('Dienstleistungen'), 'consumption');

  // null / undefined / Leerstring -> Aktivitäts-Fallback oder Standard
  assert.strictEqual(norm(null, 'consumption', 'food_beef'), 'nutrition');
  assert.strictEqual(norm(undefined, 'consumption', 'car_petrol'), 'mobility');
  assert.strictEqual(norm('', 'consumption', 'waste_residual'), 'housing');
  assert.strictEqual(norm('   ', 'housing', ''), 'housing');
  assert.strictEqual(norm('unbekannt_xyz', 'consumption', ''), 'consumption');
});

test('Einzelbeleg (gemischter Bon: Lebensmittel + Pfand/Non-Food + Diesel) erzeugt nur gültige Sektoren', () => {
  const ctx = createEmberContext(['co2-ledger.js']);
  ctx.eval(`
    co2State.factors = [
      { id: 'f1', activity_type: 'food_beef',  sector: 'FOOD',     factor_kg_co2e: 13.6, unit: 'kg',    valid_from: '2024-01-01', is_active: true },
      { id: 'f2', activity_type: 'food_veg',   sector: 'nutrition', factor_kg_co2e: 0.6,  unit: 'kg',    valid_from: '2024-01-01', is_active: true },
      { id: 'f3', activity_type: 'car_diesel', sector: 'MOBILITY', factor_kg_co2e: 2.65, unit: 'liter', valid_from: '2024-01-01', is_active: true }
    ];
    co2State.costObjects = [
      { id: 'co-alltag', code: '1100-ALLTAG', name: 'Alltag', default_sector: 'FOOD', type: 'COST_CENTER', is_active: true },
      { id: 'co-mobil',  code: '1200-MOBILITAET', name: 'Mobilität', default_sector: 'MOBILITY', type: 'COST_CENTER', is_active: true }
    ];
  `);

  const mixedPurchase = {
    id: 'pur-mixed-1',
    date: '2026-12-19',
    store: 'REWE + Tanke',
    items: [
      { name: 'Rinderhack', consumptionType: 'STOCK', accountTag: 'FOOD_STOCK', quantity: 1, packSizeGrams: 500, unit: 'g' },
      { name: 'Äpfel', consumptionType: 'STOCK', accountTag: 'FOOD_STOCK', quantity: 1, packSizeGrams: 1000, unit: 'g' },
      { name: 'Pfand 0,25€', consumptionType: 'NON_FOOD', accountTag: 'OTHER', quantity: 2, packSizeGrams: 0, unit: 'Stk' },
      { name: 'Spülmittel', consumptionType: 'NON_FOOD', accountTag: 'OTHER', quantity: 1, packSizeGrams: 500, unit: 'ml' },
      { name: 'Diesel', consumptionType: 'NON_FOOD', accountTag: 'FUEL', quantity: 40, packSizeGrams: 1, unit: 'l' }
    ]
  };

  const { rows } = ctx.co2BuildRowsForPurchase(mixedPurchase);
  assert.strictEqual(rows.length, 3, 'Pfand & Non-Food dürfen keine CO2-Zeilen erzeugen');
  rows.forEach(r => assertValidSector(r.sector, `purchase:${r.activity_type}`));
  assert.strictEqual(rows.find(r => r.activity_type === 'food_beef').sector, 'nutrition');
  assert.strictEqual(rows.find(r => r.activity_type === 'food_veg').sector, 'nutrition');
  assert.strictEqual(rows.find(r => r.activity_type === 'car_diesel').sector, 'mobility');
});

test('Batch-Upsert & Re-Sync ohne Fehler 23514 (Mock-Constraint-Prüfung)', async () => {
  const ctx = createEmberContext(['co2-ledger.js']);
  const inserted = [];
  ctx.flSession = () => ({ access_token: 'tok' });
  ctx.flRest = async (path, opts = {}) => {
    if (opts.method === 'POST' && path === 'carbon_ledger') {
      for (const row of opts.body || []) {
        if (!VALID_SECTORS.has(row.sector)) {
          const err = new Error(`new row for relation "carbon_ledger" violates check constraint "carbon_ledger_sector_check" (got "${row.sector}")`);
          err.code = '23514';
          throw err;
        }
        inserted.push(row);
      }
      return null;
    }
    if (String(path).startsWith('carbon_ledger?select=source_ref_id')) {
      return inserted.map(r => ({ source_ref_id: r.source_ref_id }));
    }
    return [];
  };
  ctx.eval(`
    co2State.factors = [
      { id: 'f1', activity_type: 'food_dairy', sector: 'FOOD', factor_kg_co2e: 3.5, unit: 'kg', valid_from: '2024-01-01', is_active: true },
      { id: 'f2', activity_type: 'car_petrol', sector: 'MOBILITY', factor_kg_co2e: 2.37, unit: 'liter', valid_from: '2024-01-01', is_active: true }
    ];
    co2State.costObjects = [
      { id: 'co-alltag', code: '1100-ALLTAG', name: 'Alltag', default_sector: 'FOOD', type: 'COST_CENTER', is_active: true },
      { id: 'co-mobil',  code: '1200-MOBILITAET', name: 'Mobilität', default_sector: 'MOBILITY', type: 'COST_CENTER', is_active: true }
    ];
  `);

  const batch = [
    { id: 'p1', date: '2026-12-18', store: 'Aldi', items: [{ name: 'Milch', consumptionType: 'STOCK', quantity: 2, packSizeGrams: 1000, unit: 'ml' }] },
    { id: 'p2', date: '2026-12-18', store: 'Aral', items: [{ name: 'Super E10', consumptionType: 'NON_FOOD', accountTag: 'FUEL', quantity: 30, packSizeGrams: 1, unit: 'l' }] }
  ];

  // 1. Lauf: Batch-Insert
  const r1 = await ctx.co2SyncPurchases(batch, { silent: true });
  assert.strictEqual(r1.ok, 2);
  assert.strictEqual(r1.dup, 0);
  assert.strictEqual(inserted.length, 2);
  inserted.forEach(r => assertValidSector(r.sector, `batch:${r.source_ref_id}`));

  // 2. Lauf: Idempotenter Re-Sync (keine Duplikate, kein 23514)
  const r2 = await ctx.co2SyncPurchases(batch, { silent: true });
  assert.strictEqual(r2.ok, 0);
  assert.strictEqual(r2.dup, 2);
  assert.strictEqual(inserted.length, 2);
});

test('Timeline-Mobilität, Haushalt & Waste erzeugen ausschließlich kanonische Sektoren', async () => {
  // Timeline-Mobilität
  const tmCtx = createEmberContext(['co2-ledger.js', 'timeline-mobility.js']);
  const tlRows = tmCtx.tmLedgerRowsForDay(
    '2026-12-19',
    { modes: { car: { km: 25, g: 2775 } } },
    { id: 'co-mob', default_sector: 'MOBILITY' }
  );
  assert.strictEqual(tlRows.length, 1);
  assert.strictEqual(tlRows[0].sector, 'mobility');

  // Waste-Ledger
  const wlCtx = createEmberContext(['co2-ledger.js', 'waste-ledger.js']);
  const wlPosted = [];
  wlCtx.flRest = async (path, opts = {}) => {
    if (opts.method === 'POST' && path === 'carbon_ledger') {
      wlPosted.push(...(opts.body || []));
      return null;
    }
    return [];
  };
  wlCtx.eval(`
    co2State.costObjects = [
      { id: 'co-wohnen', code: '1000-WOHNEN', name: 'Wohnen', default_sector: 'HOUSEHOLD', type: 'COST_CENTER', is_active: true }
    ];
  `);
  await wlCtx.wlPostCo2Log({
    id: 'wl-t1', date: '2026-12-19', fraction: 'residual', kind: 'bag',
    label: 'Restmüll (35L)', weightKg: 3.5, co2Kg: 1.225, costCenter: '1000', isReversed: false
  });
  assert.strictEqual(wlPosted.length, 1);
  assert.strictEqual(wlPosted[0].sector, 'housing');
});
