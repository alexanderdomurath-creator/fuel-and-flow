const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const appCode = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

function extractFunction(name) {
  const start = appCode.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`Function not found: ${name}`);
  let brace = appCode.indexOf('{', start);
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
  state: {
    selectedDate: '2026-12-15',
    calorieOffset: -200,
    healthMetrics: {},
    weightHistory: [{ date: '2026-12-15', weight: 78 }],
    workouts: [{ id: 'w1', date: '2026-12-15', activityId: 'sport_run' }],
    sportHabits: [{ id: 'sport_run', name: 'Joggen' }]
  },
  getTodayStr: () => '2026-12-15',
  getLatestWeightKg: () => 78,
  getUserProfile: () => ({ heightCm: 180, age: 30, sex: 'male', activityFactor: 1.4 }),
  getHealthMetricsForDate: (d) => (sandbox.state.healthMetrics && sandbox.state.healthMetrics[d]) || null,
  Intl,
  Math,
  Number,
  String,
  Date
};

const scriptCode = [
  extractFunction('getHcActiveFactor'),
  extractFunction('getDailyCalorieCurveProgress'),
  extractFunction('getExpectedCalorieBurn'),
  extractFunction('getDynamicCalorieTarget')
].join('\n\n');

vm.createContext(sandbox);
vm.runInContext(scriptCode, sandbox);

// 1. Ohne Health-Kalorien: kein Ersatzwert, kein 1200-Sockel, kein Workout-Bonus
{
  sandbox.state.healthMetrics = {};
  const t = sandbox.getDynamicCalorieTarget('2026-12-15');
  assert.strictEqual(t.hasHealthCalories, false);
  assert.strictEqual(t.total, 0);
  assert.strictEqual(t.baseTdee, 0);
  assert.strictEqual(t.sportBonus, 0);
  assert.strictEqual(t.totalBurned, 0);
  const exp = sandbox.getExpectedCalorieBurn('2026-12-15', t, new Date('2026-12-15T15:00:00+01:00'));
  assert.strictEqual(exp.hasHealthCalories, false);
  assert.strictEqual(exp.expectedTotal, 0);
}

// 2. Mit total_calories + active_calories: saubere Differenz in Grundumsatz & Aktivität
{
  sandbox.state.healthMetrics = {
    '2026-12-15': { date: '2026-12-15', total_calories: 2400, active_calories: 600 }
  };
  sandbox.state.calorieOffset = -200;
  const t = sandbox.getDynamicCalorieTarget('2026-12-15');
  assert.strictEqual(t.hasHealthCalories, true);
  assert.strictEqual(t.totalBurned, 2400);
  assert.strictEqual(t.sportBonus, 600);
  assert.strictEqual(t.baseTdee, 1800);
  assert.strictEqual(t.total, 2200);
}

// 3. Nur total_calories vorhanden (active_calories null)
{
  sandbox.state.healthMetrics = {
    '2026-12-14': { date: '2026-12-14', total_calories: 1950, active_calories: null }
  };
  sandbox.state.calorieOffset = 0;
  const t = sandbox.getDynamicCalorieTarget('2026-12-14');
  assert.strictEqual(t.hasHealthCalories, true);
  assert.strictEqual(t.totalBurned, 1950);
  assert.strictEqual(t.baseTdee, 1950);
  assert.strictEqual(t.sportBonus, 0);
  assert.strictEqual(t.total, 1950);
}

// 4. Tageskurve: Nacht (03:00), Nachmittag (15:00), Vergangenheit, Zukunft
{
  sandbox.state.healthMetrics = {
    '2026-12-15': { date: '2026-12-15', total_calories: 2400, active_calories: 800 }, // Grund 1600, Aktiv 800
    '2026-12-14': { date: '2026-12-14', total_calories: 2400, active_calories: 800 },
    '2026-12-16': { date: '2026-12-16', total_calories: 2400, active_calories: 800 }
  };
  const night = sandbox.getExpectedCalorieBurn('2026-12-15', null, new Date('2026-12-15T03:00:00+01:00'));
  assert.strictEqual(night.expectedBmr, 200); // 3/24 * 1600
  assert.strictEqual(night.expectedActivity, 0); // vor 07:00
  assert.strictEqual(night.expectedTotal, 200);

  const afternoon = sandbox.getExpectedCalorieBurn('2026-12-15', null, new Date('2026-12-15T15:00:00+01:00'));
  assert.strictEqual(afternoon.expectedBmr, 1000); // 15/24 * 1600
  assert.strictEqual(afternoon.expectedActivity, 400); // (15-7)/(23-7) = 0.5 * 800
  assert.strictEqual(afternoon.expectedTotal, 1400);

  const past = sandbox.getExpectedCalorieBurn('2026-12-14', null, new Date('2026-12-15T15:00:00+01:00'));
  assert.strictEqual(past.expectedTotal, 2400);

  const future = sandbox.getExpectedCalorieBurn('2026-12-16', null, new Date('2026-12-15T15:00:00+01:00'));
  assert.strictEqual(future.expectedTotal, 0);
}

// 5. getHcActiveFactor Edge Cases (fehlend, 0, Teilfaktor, ungültig)
{
  delete sandbox.state.settings;
  assert.strictEqual(sandbox.getHcActiveFactor(), 1);
  sandbox.state.settings = { hcActiveFactor: 0 };
  assert.strictEqual(sandbox.getHcActiveFactor(), 0);
  sandbox.state.healthMetrics = {
    '2026-12-15': { date: '2026-12-15', total_calories: 2400, active_calories: 600 }
  };
  sandbox.state.calorieOffset = 0;
  const zeroFactor = sandbox.getDynamicCalorieTarget('2026-12-15');
  assert.strictEqual(zeroFactor.baseTdee, 1800);
  assert.strictEqual(zeroFactor.effectiveActiveKcal, 0);
  assert.strictEqual(zeroFactor.total, 1800);
  sandbox.state.settings = { hcActiveFactor: 0.5 };
  assert.strictEqual(sandbox.getHcActiveFactor(), 0.5);
  assert.strictEqual(sandbox.getDynamicCalorieTarget('2026-12-15').effectiveActiveKcal, 300);
  sandbox.state.settings = { hcActiveFactor: NaN };
  assert.strictEqual(sandbox.getHcActiveFactor(), 1);
  sandbox.state.settings = { hcActiveFactor: 1.5 };
  assert.strictEqual(sandbox.getHcActiveFactor(), 1);
  sandbox.state.settings = {};
}

// 6. getSportActivityKcal entfernt
assert.strictEqual(appCode.includes('function getSportActivityKcal('), false);

console.log('health-calories-curve: alle Tests ok');
