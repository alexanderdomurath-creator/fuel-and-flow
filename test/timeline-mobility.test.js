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
