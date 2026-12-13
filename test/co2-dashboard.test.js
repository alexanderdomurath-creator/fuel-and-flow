// Ausführen: node test/co2-dashboard.test.js (synthetische Beispieldaten)
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext(['co2-ledger.js', 'timeline-mobility.js']);

ctx.eval(`
  co2State.factors = [
    { id: 'f1', activity_type: 'food_beef',  factor_kg_co2e: 13.3, unit: 'kg', valid_from: '2026-01-01', valid_to: null, is_active: true },
    { id: 'f2', activity_type: 'food_veg',   factor_kg_co2e: 0.7,  unit: 'kg', valid_from: '2026-01-01', valid_to: null, is_active: true },
    { id: 'f3', activity_type: 'car_petrol', factor_kg_co2e: 2.37, unit: 'l',  valid_from: '2026-01-01', valid_to: null, is_active: true },
    { id: 'f4', activity_type: 'cycling',    factor_kg_co2e: 0,    unit: 'km', valid_from: '2026-01-01', valid_to: null, is_active: true }
  ];
  co2State.costObjects = [
    { id: 'uuid-kst-alltag', code: '1100-ALLTAG', name: 'Alltag', default_sector: 'FOOD', type: 'COST_CENTER', is_active: true },
    { id: 'uuid-kst-mobil',  code: '1200-MOBIL',  name: 'Mobilität', default_sector: 'MOBILITY', type: 'COST_CENTER', is_active: true },
    { id: 'uuid-ia-rom',     code: 'IA_2026_12_ROM', name: 'Rom-Reise Dez 2026', default_sector: 'MOBILITY', type: 'INTERNAL_ORDER', is_active: true }
  ];
`);

// 1. Monats-Navigation
assert.strictEqual(ctx.co2ShiftMonth('2026-12', -1), '2026-11');
assert.strictEqual(ctx.co2ShiftMonth('2026-01', -1), '2025-12');
assert.strictEqual(ctx.co2ShiftMonth('2026-12', 1), '2027-01');

// 2. Remote-führende Aggregation + Vormonatsvergleich + Zero-Emission + Innenaufträge + Deduplizierung
const remoteRows = [
  // Dezember 2026:
  // a) Google Timeline Pkw -> Mobilität, KST 1200-MOBIL, Innenauftrag Rom
  {
    booking_date: '2026-12-05',
    sector: 'MOBILITY',
    activity_type: 'car_trip',
    quantity: 100,
    unit: 'km',
    applied_factor_kg: 0.111,
    co2e_kg: 11.1,
    cost_object_id: 'uuid-kst-mobil',
    internal_order_id: 'uuid-ia-rom',
    source_system: 'google_timeline',
    source_ref_id: 'amber:tl:2026-12-05:car',
    metadata: { uba_mode: 'car', deduped_cycling_count: 1, deduped_cycling_km: 10.5 }
  },
  // b) Zero-Emission Radfahren (applied_factor_kg === 0 darf NICHT überschrieben werden!)
  {
    booking_date: '2026-12-05',
    sector: 'MOBILITY',
    activity_type: 'cycling',
    quantity: 15,
    unit: 'km',
    applied_factor_kg: 0,
    co2e_kg: 999, // Absichtlich falscher Rohwert: applied_factor_kg === 0 muss 0 erzwingen!
    cost_object_id: 'uuid-kst-mobil',
    source_system: 'health_connect',
    source_ref_id: 'hc:2026-12-05:cycling'
  },
  // c) Ernährung (Rind) -> KST 1100-ALLTAG, ohne Innenauftrag
  {
    booking_date: '2026-12-06',
    sector: 'FOOD',
    activity_type: 'food_beef',
    quantity: 1,
    unit: 'kg',
    co2e_kg: 13.3,
    cost_object_id: 'uuid-kst-alltag',
    source_system: 'amber_inventory',
    source_ref_id: 'amber:pur-100:food_beef'
  },
  // d) Konsum (Haushalt + Offset)
  {
    booking_date: '2026-12-07',
    sector: 'HOUSEHOLD',
    activity_type: 'household_laundry',
    quantity: 2,
    unit: 'loads',
    co2e_kg: 2.6,
    cost_object_id: 'uuid-kst-alltag',
    source_system: 'amber_inventory',
    source_ref_id: 'amber:hh:hh-1'
  },
  {
    booking_date: '2026-12-08',
    sector: 'HOUSEHOLD',
    activity_type: 'electricity_grid',
    quantity: 1,
    unit: 'kWh',
    co2e_kg: 0.5,
    is_offset_or_feedin: true,
    cost_object_id: 'uuid-kst-alltag',
    source_system: 'stash',
    source_ref_id: 'stash:offset:1'
  },
  // November 2026 (Vormonat): 10.0 kg
  {
    booking_date: '2026-11-15',
    sector: 'FOOD',
    activity_type: 'food_veg',
    quantity: 10,
    unit: 'kg',
    co2e_kg: 10.0,
    cost_object_id: 'uuid-kst-alltag',
    source_system: 'amber_inventory',
    source_ref_id: 'amber:pur-90:food_veg'
  }
];

// Lokaler State enthält sowohl bereits synchronisierte (Doppelzählungs-Test!) als auch 1 offenen Bon
const localState = {
  purchases: [
    // Bereits in remoteRows (pur-100) + co2SyncedAt -> DARF NICHT doppelt gezählt werden
    {
      id: 'pur-100',
      date: '2026-12-06',
      store: 'REWE',
      co2SyncedAt: '2026-12-06T12:00:00Z',
      co2Kg: 13.3,
      items: [{ name: 'Rinderhack', category: 'Fleisch & Fisch', consumptionType: 'STOCK', quantity: 1, packSizeGrams: 1000, unit: 'g' }]
    },
    // Offener Bon (noch nicht gesendet) -> MUSS mitgezählt werden (2 kg Äpfel * 0.7 = 1.4 kg)
    {
      id: 'pur-101',
      date: '2026-12-10',
      store: 'Alnatura',
      items: [{ name: 'Äpfel', category: 'Obst', consumptionType: 'STOCK', quantity: 2, packSizeGrams: 1000, unit: 'g' }]
    }
  ],
  mobilityCo2: {
    // 2026-12-05 ist bereits über google_timeline/health_connect in remoteRows -> DARF NICHT doppelt gezählt werden!
    '2026-12-05': {
      modes: { car: { km: 100, g: 11100 }, bike: { km: 15, g: 0, appliedFactorKg: 0 } },
      totalG: 11100,
      syncedAt: '2026-12-05T20:00:00Z',
      meta: { dedupedCyclingCount: 1, dedupedCyclingKm: 10.5 }
    },
    // 2026-12-11 ist nur lokal (noch nicht synchronisiert) -> MUSS mitgezählt werden (Bus 20 km * 90g = 1.8 kg, Rad 8 km * 0 = 0 kg)
    '2026-12-11': {
      modes: {
        bus: { km: 20, g: 1800, appliedFactorKg: 0.09 },
        bike: { km: 8, g: 40, appliedFactorKg: 0 } // Zero-Emission appliedFactorKg === 0 -> bleibt 0!
      },
      totalG: 1800,
      meta: { dedupedCyclingCount: 1, dedupedCyclingKm: 5.2 }
    }
  },
  householdLogs: [
    // Bereits in remoteRows / co2SyncedAt -> DARF NICHT doppelt gezählt werden
    { id: 'hh-1', date: '2026-12-07', label: 'Waschen', co2Kg: 2.6, co2SyncedAt: '2026-12-07T10:00:00Z' }
  ],
  wasteLogs: []
};

const rep = ctx.co2BuildDashboardReport('2026-12', { remoteRows, localState });

// Erwartet Dez:
// Mobilität: 11.1 (remote car) + 0 (remote cycling) + 1.8 (local unsynced bus) + 0 (local bike) = 12.9 kg
// Ernährung: 13.3 (remote beef) + 1.4 (local unsynced apples) = 14.7 kg
// Konsum: 2.6 (remote hh) - 0.5 (remote offset) = 2.1 kg
// Gesamt: 12.9 + 14.7 + 2.1 = 29.7 kg
assert.strictEqual(rep.sources.mode, 'remote');
assert.strictEqual(rep.totalKg, 29.7);
assert.strictEqual(rep.prevTotalKg, 10.0);
assert.strictEqual(rep.deltaKg, 19.7);
assert.strictEqual(rep.deltaPct, 197.0);

const catMob = rep.categories.find(c => c.id === 'MOBILITY');
const catFood = rep.categories.find(c => c.id === 'FOOD');
const catCons = rep.categories.find(c => c.id === 'CONSUMPTION');
assert.strictEqual(catMob.kg, 12.9);
assert.strictEqual(catFood.kg, 14.7);
assert.strictEqual(catCons.kg, 2.1);

// Kostenstellen-Auflösung (keine rohen UUIDs!)
const kstMobil = rep.costCenters.find(k => k.id === 'uuid-kst-mobil');
const kstAlltag = rep.costCenters.find(k => k.id === 'uuid-kst-alltag');
assert.ok(kstMobil && kstMobil.label.includes('1200-MOBIL'));
assert.strictEqual(kstMobil.kg, 12.9);
assert.ok(kstAlltag && kstAlltag.label.includes('1100-ALLTAG'));
assert.strictEqual(kstAlltag.kg, 16.8); // 14.7 Food + 2.1 Konsum

// Reise-Innenaufträge vs. "Ohne Innenauftrag / Alltag"
const ioRom = rep.internalOrders.find(i => i.id === 'uuid-ia-rom');
const ioNone = rep.internalOrders.find(i => i.id === '__none__');
assert.ok(ioRom && ioRom.label.includes('IA_2026_12_ROM') && !ioRom.isNone);
assert.strictEqual(ioRom.kg, 11.1);
assert.ok(ioNone && ioNone.isNone && ioNone.label === 'Ohne Innenauftrag / Alltag');
assert.strictEqual(ioNone.kg, 18.6); // 29.7 - 11.1

// Deduplizierungs-Metadaten (10.5 km aus remote + 5.2 km aus local 12-11, NICHT aus 12-05!)
assert.strictEqual(rep.sources.dedupedCyclingKm, 15.7);

// 3. Offline-Fallback (remoteRows: null) -> alle lokalen Daten inkl. syncedAt werden genutzt
const offlineRep = ctx.co2BuildDashboardReport('2026-12', { remoteRows: null, localState });
assert.strictEqual(offlineRep.sources.mode, 'offline');
// Lokal Dez: pur-100 (13.3) + pur-101 (1.4) + mob 12-05 (11.1) + mob 12-11 (1.8) + hh-1 (2.6) = 30.2 kg
assert.strictEqual(offlineRep.totalKg, 30.2);

console.log('co2-dashboard: alle Tests ok');
