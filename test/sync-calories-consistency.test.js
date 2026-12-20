const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const appCode = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

function extractFunction(name) {
  const start = appCode.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`Function not found: ${name}`);
  const brace = appCode.indexOf('{', start);
  let depth = 0;
  let inStr = null;
  let escaped = false;
  for (let i = brace; i < appCode.length; i++) {
    const ch = appCode[i];
    if (escaped) { escaped = false; continue; }
    if (inStr) {
      if (ch === '\\') { escaped = true; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { inStr = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return appCode.slice(start, i + 1);
    }
  }
  throw new Error(`Unclosed function: ${name}`);
}

const sandbox = {
  APP_TIMEZONE: 'Europe/Berlin',
  state: {
    selectedDate: '2026-12-17',
    calorieOffset: -300,
    logs: {},
    healthMetrics: {},
    weightHistory: [{ date: '2026-12-17', weight: 78 }],
    workouts: [],
    sportHabits: []
  },
  parseSyncTs: (ts) => {
    const ms = Date.parse(ts || '');
    return Number.isFinite(ms) ? ms : 0;
  },
  pruneDeletedIds: (m) => m || {},
  normalizeLoadedState: (s) => ({
    _updatedAt: '',
    _deletedIds: {},
    logs: {},
    healthMetrics: {},
    workouts: [],
    weightHistory: [],
    recipes: [],
    snacks: [],
    shoppingList: [],
    shoppingHistory: [],
    mealPlan: { days: {} },
    sportHabits: [],
    exerciseMeta: {},
    settings: { modules: {} },
    sportAssets: [],
    sportDocuments: [],
    sportRecords: [],
    purchases: [],
    householdLogs: [],
    wasteLogs: [],
    invWaste: [],
    invMoves: [],
    inventoryCounts: [],
    materialDocuments: [],
    inventory: {},
    materials: [],
    bomItems: [],
    ...s
  }),
  normalizeHabitConfig: (c) => c || { categories: {}, custom: [] },
  materialDocTombKey: (d) => d && d.docId,
  saRecalcAll: () => {},
  restoreMissingPhotoData: () => {},
  nextMonotonicIsoTs: () => new Date().toISOString(),
  Intl,
  Date,
  Math,
  Number,
  String,
  Boolean,
  Object,
  Array,
  Set,
  Map
};

vm.createContext(sandbox);
[
  'formatDateStr',
  'getTodayStr',
  'getPastDateStr',
  'getDayNutritionTotals',
  'mergeByKey',
  'hmPickCalories',
  'mergeHealthMetricsMaps',
  'mergeCloudStates'
].forEach(fn => vm.runInContext(extractFunction(fn), sandbox));

// 1. Europe/Berlin Tagesgrenze um 23:30 UTC (00:30 CET Folgetag)
const berlinAfterMidnight = new Date('2026-12-17T23:30:00Z');
assert.strictEqual(sandbox.getTodayStr(berlinAfterMidnight), '2026-12-18');
assert.strictEqual(sandbox.getPastDateStr(1, '2026-12-18'), '2026-12-17');

// 2. Einheitliche Kaloriensumme trotz null/undefined/String-Werten
sandbox.state.logs['2026-12-17'] = {
  entries: [
    null,
    { id: 'e1', name: 'Haferflocken', kcal: 380, p: 13.5, c: 60, f: 7 },
    { id: 'e2', name: 'Skyr', kcal: '180', p: null, c: undefined, f: 0.5 }
  ]
};
const tot = sandbox.getDayNutritionTotals('2026-12-17');
assert.strictEqual(tot.kcal, 560);
assert.strictEqual(tot.p, 13.5);
assert.strictEqual(tot.c, 60);
assert.strictEqual(tot.f, 7.5);

// 3. Health-Metrics-Merge bewahrt neuere Cloud-Werte und fehlende Teilfelder
const mergedHm = sandbox.mergeHealthMetricsMaps(
  {
    '2026-12-17': {
      date: '2026-12-17',
      active_calories: 420,
      total_calories: null,
      updated_at: '2026-12-17T10:00:00Z'
    }
  },
  {
    '2026-12-17': {
      date: '2026-12-17',
      active_calories: 510,
      total_calories: 2450,
      updated_at: '2026-12-17T14:00:00Z'
    }
  }
);
assert.strictEqual(mergedHm['2026-12-17'].active_calories, 510);
assert.strictEqual(mergedHm['2026-12-17'].total_calories, 2450);

// 4. Bearbeiteter Mahlzeiten-Eintrag (updatedAt) wird beim Cloud-Merge nicht vom anderen Gerät überschrieben
const phoneState = {
  _updatedAt: '2026-12-17T12:00:00Z',
  selectedDate: '2026-12-17',
  logs: {
    '2026-12-17': {
      entries: [
        { id: 'e1', name: 'Porridge', kcal: 520, p: 25, c: 70, f: 12, updatedAt: '2026-12-17T12:00:00Z' }
      ]
    }
  },
  healthMetrics: {}
};
const desktopState = {
  _updatedAt: '2026-12-17T12:05:00Z', // Desktop hat später z. B. Wasser/Habit geändert
  selectedDate: '2026-12-17',
  logs: {
    '2026-12-17': {
      entries: [
        { id: 'e1', name: 'Porridge', kcal: 380, p: 18, c: 55, f: 8 } // alter uneditierter Stand
      ],
      waterMl: 500
    }
  },
  healthMetrics: {}
};
const mergedState = sandbox.mergeCloudStates(desktopState, phoneState);
const mergedEntry = mergedState.logs['2026-12-17'].entries.find(e => e.id === 'e1');
assert.strictEqual(mergedEntry.kcal, 520);
assert.strictEqual(mergedState.logs['2026-12-17'].waterMl, 500);

console.log('sync-calories-consistency: alle Tests ok');
