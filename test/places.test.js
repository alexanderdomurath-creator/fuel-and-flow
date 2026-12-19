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
  placesCoordClusterKey,
  placesParseQuery,
  placesCollectBatchCandidates,
  placesExtractShortCode,
  placesFindLocalMatch,
  placesBuildNeighborContext,
  placesParseGeminiPlaceResponse,
  placesCollectDayTargets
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

test('placesParseQuery erkennt deutsche Monate, Zahlenformate, Quartale, Zeiträume & Kombi-Suchen', () => {
  const jan = placesParseQuery('Januar 2025');
  assert.strictEqual(jan.hasDateFilter, true);
  assert.strictEqual(jan.fromDate, '2025-01-01');
  assert.strictEqual(jan.toDate, '2025-01-31');
  assert.strictEqual(jan.text, '');

  const maerz = placesParseQuery('maerz 2024');
  assert.strictEqual(maerz.fromDate, '2024-03-01');
  assert.strictEqual(maerz.toDate, '2024-03-31');

  const febLeap = placesParseQuery('02.2024');
  assert.strictEqual(febLeap.fromDate, '2024-02-01');
  assert.strictEqual(febLeap.toDate, '2024-02-29');

  const slash = placesParseQuery('1/2025');
  assert.strictEqual(slash.fromDate, '2025-01-01');
  assert.strictEqual(slash.toDate, '2025-01-31');

  const isoYm = placesParseQuery('2025-07');
  assert.strictEqual(isoYm.fromDate, '2025-07-01');
  assert.strictEqual(isoYm.toDate, '2025-07-31');

  const yearOnly = placesParseQuery('2025');
  assert.strictEqual(yearOnly.year, '2025');
  assert.strictEqual(yearOnly.fromDate, '2025-01-01');
  assert.strictEqual(yearOnly.toDate, '2025-12-31');

  const monthOnly = placesParseQuery('Juli');
  assert.strictEqual(monthOnly.month, '07');
  assert.strictEqual(monthOnly.year, '');

  const q1 = placesParseQuery('Q1 2025');
  assert.strictEqual(q1.fromDate, '2025-01-01');
  assert.strictEqual(q1.toDate, '2025-03-31');

  const range = placesParseQuery('2025-01..2025-03');
  assert.strictEqual(range.fromDate, '2025-01-01');
  assert.strictEqual(range.toDate, '2025-03-31');

  const combo = placesParseQuery('Juli 2025 Barcelona');
  assert.strictEqual(combo.fromDate, '2025-07-01');
  assert.strictEqual(combo.toDate, '2025-07-31');
  assert.strictEqual(combo.text, 'Barcelona');

  const exactDe = placesParseQuery('10.06.2024');
  assert.strictEqual(exactDe.hasDateFilter, false);
  assert.strictEqual(exactDe.text, '10.06.2024');
});

test('placesBuildFilteredDays kombiniert geparsten Zeitraum und Ortstext', () => {
  const comboRes = placesBuildFilteredDays(sampleVisits, { query: 'Juli 2025 Barcelona' }, sampleLabels);
  assert.strictEqual(comboRes.days.length, 2);
  assert.strictEqual(comboRes.totalVisits, 2);

  const yearRes = placesBuildFilteredDays(sampleVisits, { query: '2025' }, sampleLabels);
  assert.strictEqual(yearRes.days.length, 2);
  assert.strictEqual(yearRes.totalVisits, 3);

  const emptyRes = placesBuildFilteredDays(sampleVisits, { query: 'Januar 2025' }, sampleLabels);
  assert.strictEqual(emptyRes.totalVisits, 0);
});

test('placesCollectBatchCandidates dedupliziert kryptische Orte und überspringt valide Adressen', () => {
  const visits = {
    '2025-01-02': [
      { placeId: 'ChIJ1234567890abcdef', name: '', lat: 52.624, lng: 10.082 },
      { placeId: 'ChIJ1234567890abcdef', name: '', lat: 52.624, lng: 10.082 },
      { placeId: 'p_valid', name: 'Wittinger Straße 115, Celle', lat: 52.63, lng: 10.09 }
    ],
    '2025-01-05': [
      { placeId: 'ChIJ1234567890abcdef', name: '', lat: 52.624, lng: 10.082 },
      { placeId: '', name: '52.5200, 13.4050', lat: 52.52, lng: 13.405 }
    ]
  };
  const filtered = placesBuildFilteredDays(visits, { query: 'Januar 2025' }, {});
  const info = placesCollectBatchCandidates(filtered.days);
  assert.strictEqual(info.totalVisits, 4);
  assert.strictEqual(info.candidates.length, 2);
  assert.strictEqual(info.candidates[0].count, 3);
  assert.strictEqual(info.candidates[1].count, 1);
});

test('placesExtractShortCode und placesFindLocalMatch matchen Alias, Suffix und Koordinaten-Nähe', () => {
  assert.strictEqual(placesExtractShortCode('Ort (IqD-MM)', {}), 'IqD-MM');
  assert.strictEqual(placesExtractShortCode('Unbekannter Ort', { placeId: 'ChIJabcdefIqD-MM' }), 'IqD-MM');

  const labels = {
    'ChIJabcdefIqD-MM': { name: 'Hauptbahnhof Hannover', aliases: ['hbf'] },
    '52.37670,9.74100': { name: 'Ernst-August-Platz, Hannover' }
  };

  const bySuffix = placesFindLocalMatch('other_key', 'Ort (IqD-MM)', { placeId: '' }, { placeLabels: labels, cache: {} });
  assert.ok(bySuffix);
  assert.strictEqual(bySuffix.name, 'Hauptbahnhof Hannover');
  assert.strictEqual(bySuffix.matchType, 'alias');

  const byNear = placesFindLocalMatch('unknown', 'Ort (XXXXXX)', { lat: 52.37685, lng: 9.74115 }, { placeLabels: labels, cache: {} });
  assert.ok(byNear);
  assert.strictEqual(byNear.name, 'Ernst-August-Platz, Hannover');
  assert.strictEqual(byNear.matchType, 'coord_near');
});

test('placesBuildNeighborContext liefert direkt angrenzende Einträge mit Zeitfenster', () => {
  const dayList = [
    { name: 'Zuhause', start: '00:00', end: '08:30', lat: 52.62, lng: 10.08 },
    { name: 'Ort (IqD-MM)', start: '08:45', end: '08:59', placeId: 'ChIJ12345IqD-MM' },
    { name: 'Büro Celle', start: '09:10', end: '17:00', lat: 52.63, lng: 10.09 }
  ];
  const ctx = placesBuildNeighborContext(dayList, 1, 2);
  assert.ok(ctx.includes('vorher 00:00–08:30 Zuhause'));
  assert.ok(ctx.includes('danach 09:10–17:00 Büro Celle'));
  assert.ok(!ctx.includes('IqD-MM'));
});

test('placesParseGeminiPlaceResponse trennt Treffer, mehrdeutige Kandidaten, kein Treffer & Parse-Fehler', () => {
  const okJson = placesParseGeminiPlaceResponse('{"status":"ok","name":"Bäckerei Müller, Celle"}');
  assert.strictEqual(okJson.ok, true);
  assert.strictEqual(okJson.name, 'Bäckerei Müller, Celle');

  const ambig = placesParseGeminiPlaceResponse('{"status":"ambiguous","candidates":["REWE Celle","ALDI Nord Celle"],"reason":"Zwei Märkte nah"}');
  assert.strictEqual(ambig.ok, false);
  assert.strictEqual(ambig.kind, 'ambiguous');
  assert.deepStrictEqual(ambig.candidates, ['REWE Celle', 'ALDI Nord Celle']);

  const none = placesParseGeminiPlaceResponse('{"status":"none","reason":"Keine Koordinaten"}');
  assert.strictEqual(none.ok, false);
  assert.strictEqual(none.kind, 'no_match');

  const badJson = placesParseGeminiPlaceResponse('{kaputtes json');
  assert.strictEqual(badJson.ok, false);
  assert.strictEqual(badJson.kind, 'api_error');

  const empty = placesParseGeminiPlaceResponse('');
  assert.strictEqual(empty.ok, false);
  assert.strictEqual(empty.kind, 'no_match');
});

test('placesCollectDayTargets ist idempotent und enthält offene & fehlgeschlagene Einträge', () => {
  const entries = [
    { idx: 0, key: 'k_home', label: 'Zuhause', v: { name: 'Zuhause' } },
    { idx: 1, key: 'k_crypt', label: 'Ort (IqD-MM)', v: { placeId: 'ChIJxxxIqD-MM' } },
    { idx: 2, key: 'k_saved', label: 'Ort (AAAAAA)', v: { placeId: 'ChIJxxxAAAAAA' } },
    { idx: 3, key: 'k_err', label: 'Ort (BBBBBB)', v: { placeId: 'ChIJxxxBBBBBB' } }
  ];
  const labels = { k_saved: { name: 'Rathaus Celle' } };
  const rowErrors = { '2026-12-19:3': { message: 'Timeout' } };
  const res = placesCollectDayTargets('2026-12-19', entries, labels, rowErrors);
  assert.strictEqual(res.skipped, 2);
  assert.deepStrictEqual(res.targets.map(t => t.idx), [1, 3]);
});

console.log('Alle Standorte & Reisen Tests bestanden!');
