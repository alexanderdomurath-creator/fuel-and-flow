// Ausführen: node test/timeline-mobility.test.js (synthetische Beispieldaten)
const assert = require('assert');
const { createEmberContext } = require('./env');
const ctx = createEmberContext(['timeline-mobility.js']);

const seg = (type, s, e, m) => ({ startTime: s, endTime: e, activity: { distanceMeters: m, topCandidate: { type } } });
const data = { semanticSegments: [
  seg('CYCLING', '2026-12-01T08:00:00.000+01:00', '2026-12-01T08:40:00.000+01:00', 10000),   // deckt Workout mit Startzeit
  seg('CYCLING', '2026-12-01T18:00:00.000+01:00', '2026-12-01T18:20:00.000+01:00', 5000),    // eigenständig
  seg('CYCLING', '2026-12-02T09:00:00.000+01:00', '2026-12-02T09:20:00.000+01:00', 6000),    // Workout ohne Startzeit: 6+6,2
  seg('CYCLING', '2026-12-02T09:25:00.000+01:00', '2026-12-02T09:50:00.000+01:00', 6200),
  seg('WALKING', '2026-12-01T12:00:00.000+01:00', '2026-12-01T12:30:00.000+01:00', 2000),
  seg('IN_PASSENGER_VEHICLE', '2026-12-01T13:00:00.000+01:00', '2026-12-01T14:00:00.000+01:00', 50000),
  seg('IN_TRAIN', '2026-12-03T08:00:00.000+01:00', '2026-12-03T10:00:00.000+01:00', 200000),
  seg('IN_TRAIN', '2026-12-03T18:00:00.000+01:00', '2026-12-03T18:30:00.000+01:00', 20000),
  seg('FLYING', '2026-12-04T08:00:00.000+01:00', '2026-12-04T09:00:00.000+01:00', 400000),
  seg('MOTORCYCLING', '2026-12-04T10:00:00.000+01:00', '2026-12-04T10:30:00.000+01:00', 10000)
] };
const workouts = [
  { id: 'w1', type: 'cardio', title: 'Radfahren', date: '2026-12-01', duration: 40, distance: 10.1, startTime: '2026-12-01T07:58:00+01:00' },
  { id: 'w2', type: 'cardio', title: 'Radfahren', date: '2026-12-02', duration: 50, distance: 12.0 },
  { id: 'w3', type: 'cardio', title: 'Joggen',    date: '2026-12-01', duration: 30, distance: 5 }
];

const r = ctx.tmAnalyzeTimeline(data, { workouts });
assert.strictEqual(r.dropped.length, 3);
assert.deepStrictEqual(Array.from(r.dropped.map(d => d.reason)).sort(), ['distance', 'distance', 'time']);
assert.strictEqual(r.kmByDate['2026-12-01'].cycling_km, 5);
assert.strictEqual(r.kmByDate['2026-12-02'], undefined);
assert.strictEqual(r.kmByDate['2026-12-01'].walking_km, 2);

// Emissionen (UBA): Pkw 50 km * 111, Rad 5 km * 3
const d1 = r.emissions['2026-12-01'];
assert.strictEqual(d1.modes.car.g, 5550);
assert.strictEqual(d1.modes.bike.g, 15);
assert.strictEqual(d1.totalG, 5565);
// Bahn: 200 km Fernverkehr 26, 20 km Nahverkehr 44
assert.strictEqual(r.emissions['2026-12-03'].modes.rail_long.g, 5200);
assert.strictEqual(r.emissions['2026-12-03'].modes.rail_local.g, 880);
assert.strictEqual(r.emissions['2026-12-04'].modes.flight.g, 116000);
assert.ok(r.skipped.MOTORCYCLING > 9.9);

// Ohne Dedup bleibt alles drin
const raw = ctx.tmAnalyzeTimeline(data, { workouts, dedupe: false });
assert.strictEqual(raw.dropped.length, 0);
assert.strictEqual(raw.kmByDate['2026-12-01'].cycling_km, 15);
assert.strictEqual(raw.kmByDate['2026-12-02'].cycling_km, 12.2);

assert.throws(() => ctx.tmAnalyzeTimeline({}));
console.log('timeline-mobility: OK');

// Stash-Zeilen (carbon_ledger)
const rows = ctx.tmLedgerRowsForDay('2026-12-03', r.emissions['2026-12-03'], { id: 'co1', default_sector: 'MOBILITY' });
assert.strictEqual(rows.length, 2);
const lg = rows.find(x => x.source_ref_id === 'amber:tl:2026-12-03:rail_long');
assert.strictEqual(lg.activity_type, 'train_long');
assert.strictEqual(lg.co2e_kg, 5.2);
assert.strictEqual(lg.unit, 'km');
assert.strictEqual(ctx.tmLedgerRowsForDay('2026-12-01', r.emissions['2026-12-01'], null).length, 1); // nur Pkw, Rad/Gehen nicht
console.log('timeline-mobility ledger: OK');

// ---------- BL-02: Takeout-Format, Haversine-Fallback, Zeitzone, Zero-Emission, Schema ----------
const ctx2 = createEmberContext(['co2-ledger.js', 'timeline-mobility.js']);
ctx2.eval(`
  co2State.factors = [
    { id: 'ef-car', activity_type: 'car_trip', factor_kg_co2e: 0.12, unit: 'km', valid_from: '2026-01-01', is_active: true },
    { id: 'ef-cyc', activity_type: 'cycling',  factor_kg_co2e: 0,    unit: 'km', valid_from: '2026-01-01', is_active: true },
    { id: 'ef-run', activity_type: 'running',  factor_kg_co2e: 0,    unit: 'km', valid_from: '2026-01-01', is_active: true }
  ];
  state.settings.co2Ledger = { timelineInternalOrderId: 'ia-pendel' };
`);

// 1) Legacy Takeout timelineObjects + Haversine-Fallback + fehlerhafte Segmente
const mixedTimeline = {
  semanticSegments: [
    null,
    { startTime: '2026-12-05T08:00:00+01:00', endTime: '2026-12-05T08:30:00+01:00', activity: { topCandidate: { type: 'CYCLING' } }, timelinePath: [
      { point: '52.5200° N, 13.4050° E' },
      { point: '52.5300° N, 13.4050° E' }
    ] }, // ~1.11 km per Haversine
    { startTime: 'bad-date', activity: { distanceMeters: 500, topCandidate: { type: 'WALKING' } } }, // übersprungen
    { startTime: '2026-12-05T10:00:00+01:00', endTime: '2026-12-05T10:20:00+01:00', activity: { distanceMeters: NaN, topCandidate: { type: 'IN_BUS' } } } // ohne Pfad übersprungen
  ],
  timelineObjects: [
    {
      activitySegment: {
        duration: { startTimestamp: '2026-12-05T12:00:00.000+01:00', endTimestamp: '2026-12-05T12:20:00.000+01:00' },
        activityType: 'IN_PASSENGER_VEHICLE',
        distance: 10000
      }
    },
    {
      activitySegment: {
        duration: { startTimestamp: '2026-12-05T15:00:00.000+01:00', endTimestamp: '2026-12-05T15:15:00.000+01:00' },
        activityType: 'CYCLING',
        startLocation: { latitudeE7: 525200000, longitudeE7: 134050000 },
        endLocation: { latitudeE7: 525400000, longitudeE7: 134050000 }
      } // ~2.22 km per Haversine, wird gegen Workout mit 3-Min-Drift dedupliziert
    }
  ]
};

const blWorkouts = [
  { id: 'w-hc', type: 'cardio', title: 'Radfahren', source: 'health_connect', date: '2026-12-05',
    startTime: '2026-12-05T15:03:00+01:00', endTime: '2026-12-05T15:17:00+01:00', distance: 2.2 }
];

const res2 = ctx2.tmAnalyzeTimeline(mixedTimeline, { workouts: blWorkouts });
assert.strictEqual(res2.dropped.length, 1);
assert.strictEqual(res2.dropped[0].workoutId, 'w-hc');
assert.strictEqual(res2.dropped[0].reason, 'time');
assert.ok(res2.kmByDate['2026-12-05'].cycling_km > 1.0 && res2.kmByDate['2026-12-05'].cycling_km < 1.3);

// 2) emission_factors (inkl. Zero-Emission cycling), applied_factor_kg, source_system, internal_order_id, metadata
const dayObj = {
  ...res2.emissions['2026-12-05'],
  meta: res2.metaByDate['2026-12-05'],
  importHash: 'test-hash-1'
};
const blRows = ctx2.tmLedgerRowsForDay('2026-12-05', dayObj, { id: 'co-mob', default_sector: 'MOBILITY' });
assert.strictEqual(blRows.length, 2); // car_trip + cycling (Zero-Emission)
const carRow = blRows.find(x => x.activity_type === 'car_trip');
const cycRow = blRows.find(x => x.activity_type === 'cycling');
assert.ok(carRow && cycRow);
assert.strictEqual(carRow.source_system, 'google_timeline');
assert.strictEqual(carRow.applied_factor_kg, 0.12);
assert.strictEqual(carRow.co2e_kg, 1.2); // 10 km * 0.12
assert.strictEqual(carRow.internal_order_id, 'ia-pendel');
assert.strictEqual(carRow.metadata.factor_source, 'emission_factors');
assert.strictEqual(carRow.metadata.deduped_cycling_count, 1);
assert.strictEqual(carRow.metadata.import_hash, 'test-hash-1');

assert.strictEqual(cycRow.source_system, 'google_timeline');
assert.strictEqual(cycRow.applied_factor_kg, 0);
assert.strictEqual(cycRow.co2e_kg, 0);

// 3) Idempotenz-Hash
assert.strictEqual(ctx2.tmDayHash(blRows), ctx2.tmDayHash(blRows));

// 4) Zeitzonen-Test: expliziter Offset vs. UTC 'Z'
assert.strictEqual(ctx2.tmLocalDate('2026-12-01T23:30:00+01:00'), '2026-12-01');
assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(ctx2.tmLocalDate('2026-12-01T23:30:00Z')));

console.log('timeline-mobility BL-02: OK');
