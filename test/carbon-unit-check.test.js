// Ausführen: node --test test/carbon-unit-check.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { createEmberContext } = require('./env');

const VALID_UNITS = new Set(['km', 'liter', 'kwh', 'eur', 'kg']);

function assertValidUnit(unit, label) {
  assert.ok(
    VALID_UNITS.has(unit),
    `${label}: unit "${unit}" verletzt carbon_ledger_unit_check (${[...VALID_UNITS].join(', ')})`
  );
}

test('co2NormalizeUnit & co2NormalizeQtyUnit: Kanonische Einheiten, Groß-/Kleinschreibung, Aliase & Wertskalierung', () => {
  const ctx = createEmberContext(['co2-ledger.js']);
  const norm = (u, fb, fuel) => ctx.co2NormalizeUnit(u, fb, fuel);
  const scale = (q, u, fb, fuel) => ctx.co2NormalizeQtyUnit(q, u, fb, fuel);

  // Kanonisch
  for (const u of VALID_UNITS) {
    assert.strictEqual(norm(u), u);
  }

  // Groß-/Kleinschreibung & Whitespace & Aliase
  assert.strictEqual(norm('L', 'liter', true), 'liter');
  assert.strictEqual(norm(' l ', 'liter', true), 'liter');
  assert.strictEqual(norm('Liter', 'liter', true), 'liter');
  assert.strictEqual(norm('LT', 'liter', true), 'liter');
  assert.strictEqual(norm('KG'), 'kg');
  assert.strictEqual(norm(' Kilogramm '), 'kg');
  assert.strictEqual(norm('kWh'), 'kwh');
  assert.strictEqual(norm('EUR'), 'eur');
  assert.strictEqual(norm('€'), 'eur');
  assert.strictEqual(norm('pkm'), 'km');
  assert.strictEqual(norm('KM'), 'km');

  // Wertskalierung (keine bloße String-Ersetzung!)
  assert.deepStrictEqual({ ...scale(500, 'g', 'kg', false) }, { quantity: 0.5, unit: 'kg', factorScale: 1000 });
  assert.deepStrictEqual({ ...scale(250, '100g', 'kg', false) }, { quantity: 25, unit: 'kg', factorScale: 10 });
  assert.deepStrictEqual({ ...scale(500, 'ml', 'liter', true) }, { quantity: 0.5, unit: 'liter', factorScale: 1000 });
  assert.deepStrictEqual({ ...scale(500, 'ml', 'kg', false) }, { quantity: 0.5, unit: 'kg', factorScale: 1000 });
  assert.deepStrictEqual({ ...scale(1500, 'm', 'km', false) }, { quantity: 1.5, unit: 'km', factorScale: 1000 });
  assert.deepStrictEqual({ ...scale(2, 't', 'kg', false) }, { quantity: 2000, unit: 'kg', factorScale: 0.001 });
  assert.deepStrictEqual({ ...scale(1.5, 'MWh', 'kwh', false) }, { quantity: 1500, unit: 'kwh', factorScale: 0.001 });

  // null / undefined / Leerstring / unbekannt -> Fallback ohne Korruptions-Skalierung
  assert.strictEqual(norm(null, 'kg', false), 'kg');
  assert.strictEqual(norm(undefined, 'liter', true), 'liter');
  assert.strictEqual(norm('', 'kwh', false), 'kwh');
  assert.strictEqual(norm('Vorgang', 'kwh', false), 'kwh');
  assert.deepStrictEqual({ ...scale(3, 'Vorgang', 'kwh', false) }, { quantity: 3, unit: 'kwh', factorScale: 1 });
});

test('Tankquittung & Kassenbon mit Non-Canonical factor.unit (' + "'l', 'g', 'KG', '100g'" + ') liefern kanonische Einheiten & korrekte CO2e-Werte', () => {
  const ctx = createEmberContext(['co2-ledger.js']);
  ctx.eval(`
    co2State.factors = [
      { id: 'f1', activity_type: 'car_petrol', sector: 'mobility',  factor_kg_co2e: 2.37,   unit: 'l',    valid_from: '2024-01-01', is_active: true },
      { id: 'f2', activity_type: 'food_beef',  sector: 'nutrition', factor_kg_co2e: 0.0136, unit: 'g',    valid_from: '2024-01-01', is_active: true },
      { id: 'f3', activity_type: 'food_dairy', sector: 'nutrition', factor_kg_co2e: 0.35,   unit: '100g', valid_from: '2024-01-01', is_active: true },
      { id: 'f4', activity_type: 'food_veg',   sector: 'nutrition', factor_kg_co2e: 0.6,    unit: 'KG',   valid_from: '2024-01-01', is_active: true }
    ];
    co2State.costObjects = [
      { id: 'co-alltag', code: '1100-ALLTAG',     name: 'Alltag',    default_sector: 'nutrition', type: 'COST_CENTER', is_active: true },
      { id: 'co-mobil',  code: '1200-MOBILITAET', name: 'Mobilität', default_sector: 'mobility',  type: 'COST_CENTER', is_active: true }
    ];
  `);

  const pur = {
    id: 'pur-unit-1',
    date: '2026-12-19',
    store: 'Test',
    items: [
      { name: 'Super E10',  consumptionType: 'NON_FOOD', accountTag: 'FUEL',       quantity: 20, packSizeGrams: 1,    unit: 'l' },
      { name: 'Rinderhack', consumptionType: 'STOCK',    accountTag: 'FOOD_STOCK', quantity: 1,  packSizeGrams: 500,  unit: 'g' },
      { name: 'Joghurt',    consumptionType: 'STOCK',    accountTag: 'FOOD_STOCK', quantity: 1,  packSizeGrams: 500,  unit: 'g' },
      { name: 'Äpfel',      consumptionType: 'STOCK',    accountTag: 'FOOD_STOCK', quantity: 1,  packSizeGrams: 1000, unit: 'g' }
    ]
  };

  const { rows } = ctx.co2BuildRowsForPurchase(pur);
  assert.strictEqual(rows.length, 4);
  rows.forEach(r => assertValidUnit(r.unit, `purchase:${r.activity_type}`));

  const fuel = rows.find(r => r.activity_type === 'car_petrol');
  assert.strictEqual(fuel.unit, 'liter');
  assert.strictEqual(fuel.quantity, 20);
  assert.strictEqual(fuel.co2e_kg, 47.4);

  const beef = rows.find(r => r.activity_type === 'food_beef');
  assert.strictEqual(beef.unit, 'kg');
  assert.strictEqual(beef.quantity, 0.5);
  assert.strictEqual(beef.co2e_kg, 6.8);

  const dairy = rows.find(r => r.activity_type === 'food_dairy');
  assert.strictEqual(dairy.unit, 'kg');
  assert.strictEqual(dairy.quantity, 0.5);
  assert.strictEqual(dairy.co2e_kg, 1.75);

  const veg = rows.find(r => r.activity_type === 'food_veg');
  assert.strictEqual(veg.unit, 'kg');
  assert.strictEqual(veg.quantity, 1);
  assert.strictEqual(veg.co2e_kg, 0.6);
});

test('Haushaltslog sendet gültige Einheit kwh statt Vorgang & Reversal normalisiert Legacy-Einheit', async () => {
  const ctx = createEmberContext(['co2-ledger.js', 'household.js']);
  const posted = [];
  ctx.flSession = () => ({ access_token: 'tok' });
  ctx.flRest = async (path, opts = {}) => {
    if (opts.method === 'POST' && path === 'carbon_ledger') {
      for (const row of opts.body || []) {
        if (!VALID_UNITS.has(row.unit)) {
          const err = new Error(`new row for relation "carbon_ledger" violates check constraint "carbon_ledger_unit_check" (got "${row.unit}")`);
          err.code = '23514';
          throw err;
        }
        posted.push(row);
      }
      return null;
    }
    return [];
  };
  ctx.eval(`
    co2State.costObjects = [
      { id: 'co-wohnen', code: '1000-WOHNEN', name: 'Wohnen', default_sector: 'housing', type: 'COST_CENTER', is_active: true }
    ];
  `);

  // Legacy-Eintrag ohne kwh-Feld -> schlägt Variante aus hhDefaultActions nach (40 °C -> 0.8 kWh)
  await ctx.hhPostCo2Log({
    id: 'hh-1',
    actionId: 'hh_laundry',
    variantId: '40',
    label: 'Wäsche waschen (40 °C)',
    date: '2026-12-19',
    co2Kg: 0.5,
    costCenter: '1000',
    isReversed: false
  });
  assert.strictEqual(posted.length, 1);
  assert.strictEqual(posted[0].unit, 'kwh');
  assert.strictEqual(posted[0].quantity, 0.8);
  assert.strictEqual(posted[0].co2e_kg, 0.5);

  // Legacy-Reversal mit unit 'g' -> wird vor POST auf kg skaliert
  ctx.eval(`
    state.settings.co2Ledger = {
      pendingConsumptionReversals: [{
        booking_date: '2026-12-19',
        sector: 'nutrition',
        cost_object_id: 'co-wohnen',
        activity_type: 'food_beef',
        quantity: 250,
        unit: 'g',
        co2e_kg: 3.4,
        is_offset_or_feedin: true,
        status: 'estimated',
        source_system: 'amber_inventory',
        source_ref_id: 'amber_cons_rev:REV-1:food_beef',
        notes: 'Storno'
      }]
    };
  `);
  await ctx.co2ProcessConsumptionReversals();
  assert.strictEqual(posted.length, 2);
  assert.strictEqual(posted[1].unit, 'kg');
  assert.strictEqual(posted[1].quantity, 0.25);
});
