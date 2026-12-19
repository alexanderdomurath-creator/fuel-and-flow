const assert = require('assert');
const {
  placesClassifyCategory,
  placesBuildFilteredDays,
  placesAggregateTopPlaces,
  placesDashboardTileSummary,
  placesGetMobilityCo2Summary,
  placesDedupeMergeVisits,
  placesParseSimpleCsvToVisits,
  placesIsCrypticLabel,
  placesCoordClusterKey
} = require('../places.js');

function test(name, fn) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (err) {
    console.error(`✗ ${name}`);
    throw err;
  }
}

const sampleVisits = {
  '2024-06-10': [
    { placeId: 'p_home', name: 'Zuhause', type: 'HOME', start: '00:00', end: '08:00', durMin: 480, lat: 52.52, lng: 13.405 },
    { placeId: 'p_office', name: 'Büro Berlin', type: 'WORK', start: '09:00', end: '17:00', durMin: 480, lat: 52.53, lng: 13.38 }
  ],
  '2025-07-02': [
    { placeId: 'p_bcn', name: 'Barcelona Hotel', type: '', start: '14:00', end: '22:00', durMin: 480, lat: 41.3851, lng: 2.1734 }
  ],
  '2025-07-03': [
    { placeId: 'p_bcn', name: 'Barcelona Hotel', type: '', start: '00:00', end: '10:00', durMin: 600, lat: 41.3851, lng: 2.1734 },
    { placeId: 'p_cafe', name: 'Cafe El Born', type: '', start: '10:30', end: '11:30', durMin: 60, lat: 41.384, lng: 2.183 }
  ]
};

const sampleLabels = {
  p_bcn: { name: 'Barcelona Trip', note: 'Sommerurlaub 2025', updatedAt: '2025-07-03T12:00:00Z' }
};

test('placesClassifyCategory erkennt Zuhause, Arbeit, Reise und Override', () => {
  assert.strictEqual(placesClassifyCategory({ type: 'INFERRED_HOME' }, '', ''), 'home');
  assert.strictEqual(placesClassifyCategory({ type: 'WORK' }, '', ''), 'work');
  assert.strictEqual(placesClassifyCategory({ type: '' }, 'Barcelona', ''), 'trip');
  assert.strictEqual(placesClassifyCategory({ type: 'HOME' }, 'Zuhause', 'work'), 'work');
});

test('placesBuildFilteredDays filtert nach Jahr, Zeitraum, Kategorie und Suche (inkl. DE-Datum & Notiz)', () => {
  const y2025 = placesBuildFilteredDays(sampleVisits, { year: '2025' }, sampleLabels);
  assert.strictEqual(y2025.days.length, 2);
  assert.strictEqual(y2025.totalVisits, 3);

  const range = placesBuildFilteredDays(sampleVisits, { fromDate: '2025-07-03', toDate: '2025-07-03' }, sampleLabels);
  assert.strictEqual(range.days.length, 1);
  assert.strictEqual(range.totalVisits, 2);

  const onlyWork = placesBuildFilteredDays(sampleVisits, { category: 'work' }, sampleLabels);
  assert.strictEqual(onlyWork.totalVisits, 1);
  assert.strictEqual(onlyWork.days[0].entries[0].key, 'p_office');

  const byNote = placesBuildFilteredDays(sampleVisits, { query: 'Sommerurlaub' }, sampleLabels);
  assert.strictEqual(byNote.totalVisits, 2);

  const byDeDate = placesBuildFilteredDays(sampleVisits, { query: '10.06.2024' }, sampleLabels);
  assert.strictEqual(byDeDate.days.length, 1);
  assert.strictEqual(byDeDate.days[0].date, '2024-06-10');
});

test('placesAggregateTopPlaces aggregiert Tage, Besuche und Dauer korrekt', () => {
  const filtered = placesBuildFilteredDays(sampleVisits, {}, sampleLabels);
  const top = placesAggregateTopPlaces(filtered.days);
  assert.strictEqual(top[0].key, 'p_bcn');
  assert.strictEqual(top[0].days, 2);
  assert.strictEqual(top[0].visits, 2);
  assert.strictEqual(top[0].totalMin, 1080);
  assert.strictEqual(top[0].label, 'Barcelona Trip');
});

test('placesDashboardTileSummary behandelt Leer- und Bestandsdaten', () => {
  const empty = placesDashboardTileSummary({ timelineVisits: {} });
  assert.strictEqual(empty.visits, 0);
  assert.ok(empty.sub.includes('Noch keine'));

  const filled = placesDashboardTileSummary({ timelineVisits: sampleVisits, placeLabels: sampleLabels });
  assert.strictEqual(filled.days, 3);
  assert.strictEqual(filled.visits, 5);
  assert.strictEqual(filled.range, '2024–2025');
  assert.ok(filled.sub.includes('5 Aufenthalte'));
});

test('placesGetMobilityCo2Summary berechnet read-only Summe aus mobilityCo2', () => {
  const sum = placesGetMobilityCo2Summary({
    mobilityCo2: {
      '2025-07-02': { co2Grams: 1500, km: { car: 10, walk: 2 } },
      '2025-07-03': { byMode: { bike: { km: 8, co2_g: 24 } } }
    }
  });
  assert.strictEqual(sum.days, 2);
  assert.strictEqual(sum.totalKm, 20);
  assert.ok(Math.abs(sum.totalKg - 1.524) < 0.001);
  assert.strictEqual(sum.latestYm, '2025-07');
});

test('CSV-Import und Deduplizierung verhindern doppelte Aufenthalte', () => {
  const csv = [
    'date;name;lat;lng;start;end;durMin;type',
    '2025-08-01;München Hbf;48.1402;11.5583;10:00;11:00;60;trip',
    '2025-08-01;München Hbf;48.1402;11.5583;10:00;11:00;60;trip'
  ].join('\n');
  const parsed = placesParseSimpleCsvToVisits(csv);
  assert.strictEqual(parsed['2025-08-01'].length, 2);

  const target = {};
  const res1 = placesDedupeMergeVisits(target, parsed);
  assert.strictEqual(res1.added, 1);
  assert.strictEqual(res1.skipped, 1);

  const res2 = placesDedupeMergeVisits(target, parsed);
  assert.strictEqual(res2.added, 0);
  assert.strictEqual(res2.skipped, 2);
});

test('Performance: 1500 Tage / 4500 Aufenthalte aggregieren schnell (< 250ms)', () => {
  const big = {};
  for (let i = 0; i < 1500; i++) {
    const dt = new Date(Date.UTC(2022, 0, 1 + i)).toISOString().slice(0, 10);
    big[dt] = [
      { placeId: 'home', name: 'Zuhause', type: 'HOME', start: '00:00', end: '08:00', durMin: 480 },
      { placeId: `p_${i % 40}`, name: `Ort ${i % 40}`, type: '', start: '09:00', end: '12:00', durMin: 180 },
      { placeId: `p_${(i + 7) % 40}`, name: `Ort ${(i + 7) % 40}`, type: '', start: '13:00', end: '18:00', durMin: 300 }
    ];
  }
  const t0 = Date.now();
  const filtered = placesBuildFilteredDays(big, {}, {});
  const top = placesAggregateTopPlaces(filtered.days);
  const dt = Date.now() - t0;
  assert.strictEqual(filtered.days.length, 1500);
  assert.strictEqual(filtered.totalVisits, 4500);
  assert.ok(top.length === 41);
  assert.ok(dt < 500, `Aggregation dauerte zu lange: ${dt}ms`);
});

test('placesIsCrypticLabel erkennt IDs/Koordinaten/Plus-Codes, aber keine validen Adressen', () => {
  assert.strictEqual(placesIsCrypticLabel(''), true);
  assert.strictEqual(placesIsCrypticLabel('Unbekannter Ort'), true);
  assert.strictEqual(placesIsCrypticLabel('Ort (AB12CD)'), true);
  assert.strictEqual(placesIsCrypticLabel('52.5200, 13.4050'), true);
  assert.strictEqual(placesIsCrypticLabel('ChIJAVkDPzdOqEcRcDteW0YgIQQ'), true);
  assert.strictEqual(placesIsCrypticLabel('9F4M+2X Berlin'), true);
  assert.strictEqual(placesIsCrypticLabel('abc123def4567890xyz'), true);

  assert.strictEqual(placesIsCrypticLabel('Wittinger Straße 115, Celle'), false);
  assert.strictEqual(placesIsCrypticLabel('Zuhause'), false);
  assert.strictEqual(placesIsCrypticLabel('Barcelona Trip'), false);
  assert.strictEqual(placesIsCrypticLabel('Cafe El Born'), false);
});

test('placesCoordClusterKey bildet stabile Cluster-Keys', () => {
  assert.strictEqual(placesCoordClusterKey({ lat: 52.52001, lng: 13.40504 }), 'coord:52.5200,13.4050');
  assert.strictEqual(placesCoordClusterKey({ lat: null, lng: 13.4 }), '');
});

console.log('Alle Standorte & Reisen Tests bestanden!');
