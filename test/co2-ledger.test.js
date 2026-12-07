// Ausführen: node test/co2-ledger.test.js (synthetische Beispieldaten)
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext(['co2-ledger.js']);

// Aktive Emissionsfaktoren & Kostenträger in co2State setzen
ctx.eval(`
  co2State.factors = [
    { id: 'f1', activity_type: 'food_beef',  factor_kg_co2e: 13.3, unit: 'kg', valid_from: '2026-01-01', valid_to: null, is_active: true },
    { id: 'f2', activity_type: 'food_veg',   factor_kg_co2e: 0.7,  unit: 'kg', valid_from: '2026-01-01', valid_to: null, is_active: true },
    { id: 'f3', activity_type: 'car_petrol', factor_kg_co2e: 2.37, unit: 'l',  valid_from: '2026-01-01', valid_to: null, is_active: true }
  ];
  co2State.costObjects = [
    { id: 'co-alltag', code: '1100-ALLTAG', name: 'Alltag', default_sector: 'FOOD', type: 'COST_CENTER', status: 'ACTIVE', is_active: true },
    { id: 'co-mobil',  code: '1200-MOBIL',  name: 'Mobilität', default_sector: 'MOBILITY', type: 'COST_CENTER', status: 'ACTIVE', is_active: true }
  ];
`);

// 1. Klassifizierung
assert.strictEqual(ctx.co2ClassifyItem({ name: 'Rinderhackfleisch', category: 'Fleisch & Fisch', consumptionType: 'STOCK' }), 'food_beef');
assert.strictEqual(ctx.co2ClassifyItem({ name: 'Äpfel Braeburn', category: 'Obst', consumptionType: 'STOCK' }), 'food_veg');
assert.strictEqual(ctx.co2ClassifyItem({ name: 'Super E10', accountTag: 'FUEL' }, 'Aral'), 'car_petrol');
assert.strictEqual(ctx.co2ClassifyItem({ name: 'Spülmittel', accountTag: 'OTHER', consumptionType: 'NON_FOOD', isFood: false }), '');

// 2. Mengenkonvertierung
assert.ok(Math.abs(ctx.co2ConvertQty(500, 'g', 'kg', false) - 0.5) < 1e-6);
assert.ok(Math.abs(ctx.co2ConvertQty(40, 'l', 'l', true) - 40) < 1e-6);

// 3. Zeilenbau für Kassenbon inkl. Gäste-Anteil (guestPct)
const foodPurchase = {
  id: 'pur-1',
  date: '2026-12-01',
  store: 'REWE',
  items: [
    { name: 'Rinderhackfleisch', category: 'Fleisch & Fisch', consumptionType: 'STOCK', isFood: true, quantity: 1, packSizeGrams: 1000, unit: 'g', guestPct: 50 }, // 1 kg, 50% für Dritte -> 0,5 kg * 13,3 = 6,65 kg CO2e
    { name: 'Äpfel', category: 'Obst', consumptionType: 'STOCK', isFood: true, quantity: 2, packSizeGrams: 500, unit: 'g', guestPct: 0 }                  // 1 kg * 0,7 = 0,7 kg CO2e
  ]
};
const foodRes = ctx.co2BuildRowsForPurchase(foodPurchase);
assert.strictEqual(foodRes.missingFactors.length, 0);
const foodRows = foodRes.rows;
assert.strictEqual(foodRows.length, 2);
const beefRow = foodRows.find(r => r.activity_type === 'food_beef');
assert.ok(beefRow);
assert.strictEqual(beefRow.status, 'estimated');
assert.strictEqual(beefRow.source_ref_id, 'amber:pur-1:food_beef');
assert.strictEqual(beefRow.cost_object_id, 'co-alltag');
assert.ok(Math.abs(beefRow.quantity - 0.5) < 1e-6);
assert.ok(Math.abs(beefRow.co2e_kg - 6.65) < 1e-4);

// 4. Tankquittung -> status 'verified' und Mobilitäts-Kostenträger
const fuelPurchase = {
  id: 'pur-2',
  date: '2026-12-02',
  store: 'Shell',
  items: [
    { name: 'Super E10', accountTag: 'FUEL', quantity: 40, unit: 'l' }
  ]
};
const fuelRes = ctx.co2BuildRowsForPurchase(fuelPurchase);
assert.strictEqual(fuelRes.missingFactors.length, 0);
const fuelRows = fuelRes.rows;
assert.strictEqual(fuelRows.length, 1);
assert.strictEqual(fuelRows[0].status, 'verified');
assert.strictEqual(fuelRows[0].cost_object_id, 'co-mobil');
assert.ok(Math.abs(fuelRows[0].co2e_kg - 94.8) < 1e-4);

// 5. Lokale Schätzung (co2EstimateGrams)
const est = ctx.co2EstimateGrams('Rinderhack', 'Fleisch & Fisch', 'g', 200, '2026-12-02');
assert.ok(est && Math.abs(est.kg - 2.66) < 1e-4);

// Google Timeline Parser & Deduplizierung
{
  const timeline = {
    semanticSegments: [
      { startTime: '2026-11-10T08:00:00Z', activity: { topCandidate: { type: 'IN_PASSENGER_VEHICLE' }, distanceMeters: 10000 } },
      { startTime: '2026-11-11T09:00:00Z', activity: { topCandidate: { type: 'IN_PASSENGER_VEHICLE' }, distanceMeters: 20000 } },
      { startTime: '2026-11-11T12:00:00Z', activity: { topCandidate: { type: 'CYCLING' }, distanceMeters: 5000 } }
    ]
  };
  const purchases = [
    { id: 'p1', date: '2026-11-10', store: 'Aral', items: [{ name: 'Super E10', co2Activity: 'car_petrol', quantity: 1, totalPrice: 50 }] }
  ];
  const parsed = ctx.co2ParseGoogleTimeline(timeline, purchases, []);
  assert.strictEqual(parsed.summary.count, 3);
  assert.strictEqual(parsed.summary.coveredCount, 1);
  assert.strictEqual(parsed.summary.openCount, 1);
  assert.strictEqual(parsed.summary.openKm, 20);
  assert.strictEqual(parsed.summary.openCo2Kg, 3.24);
  assert.strictEqual(parsed.summary.zeroKm, 5);
}

// Stash-Schema mit Spalte `category` und mehreren Einheiten je Aktivität (liter vor km)
{
  ctx.eval(`
    co2State.factors = [
      { id: 'u1', category: 'car_petrol', unit: 'km',    factor_kg_co2e: 0.166, valid_from: '2024-01-01', valid_to: null },
      { id: 'u2', category: 'car_petrol', unit: 'liter', factor_kg_co2e: 2.37,  valid_from: '2024-01-01', valid_to: null },
      { id: 'u3', category: 'food_veg',   unit: 'kg',    factor_kg_co2e: 0.6,   valid_from: '2024-01-01', valid_to: null },
      { id: 'u4', category: 'food_dairy', unit: 'kg',    factor_kg_co2e: 3.5,   valid_from: '2024-01-01', valid_to: null }
    ];
  `);
  const fFuel = ctx.co2FindFactor('car_petrol', '2026-12-07');
  assert.strictEqual(fFuel && fFuel.unit, 'liter');
  assert.strictEqual(ctx.co2FactorValue(fFuel), 2.37);
  const fVeg = ctx.co2FindFactor('food_veg', '2026-12-07');
  assert.strictEqual(ctx.co2FactorValue(fVeg), 0.6);
  const res = ctx.co2BuildRowsForPurchase({
    id: 'pur-stash',
    date: '2026-12-07',
    store: 'REWE',
    items: [{ name: 'Milch', category: 'Milchprodukte', consumptionType: 'STOCK', isFood: true, quantity: 1, packSizeGrams: 1000, unit: 'g' }]
  });
  assert.strictEqual(res.missingFactors.length, 0);
  assert.strictEqual(res.rows.length, 1);
  assert.strictEqual(res.rows[0].co2e_kg, 3.5);
}

console.log('co2-ledger: alle Tests ok');
