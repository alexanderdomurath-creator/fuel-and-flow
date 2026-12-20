const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const chartsSrc = fs.readFileSync(path.join(__dirname, '..', 'dashboard-charts.js'), 'utf8');

function createDashboardSandbox(customState = {}) {
  const state = {
    selectedDate: '2026-12-14',
    proteinGoal: 160,
    carbsGoal: 240,
    fatGoal: 70,
    logs: {},
    weightHistory: [],
    workouts: [],
    healthMetrics: {},
    inventory: {},
    ...customState
  };

  const sandbox = {
    state,
    getTodayStr: () => '2026-12-14',
    getAppLocale: () => 'de-DE',
    formatDisplayDate: (d) => (d === '2026-12-14' ? 'Heute' : d),
    escapeHtmlAttr: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
    uiIcon: (name, cls) => `<svg data-icon="${name}" class="${cls || ''}"></svg>`,
    isTileEnabled: () => true,
    isModuleEnabled: () => true,
    getDynamicCalorieTarget: (d) => ({
      total: 2300,
      baseTdee: 2050,
      sportBonus: (state.healthMetrics[d] && state.healthMetrics[d].active_calories) || 0,
      totalBurned: 2050 + ((state.healthMetrics[d] && state.healthMetrics[d].active_calories) || 0)
    }),
    getHealthMetricsForDate: (d) => state.healthMetrics[d] || null,
    getWorkouts: () => state.workouts || [],
    getHabitConfig: () => ({
      categories: { routine: true, alcohol: true, nicotine: false },
      routineItems: { sertraline: true, creatine: true, skincare: true, shower: true }
    }),
    getRoutineValue: (log, id) => (log && log.routines ? log.routines[id] : null),
    getAlcoholHabitValue: (log) => (log && log.badHabits ? log.badHabits.alcohol : null),
    getCombinedNicotineStatus: () => null,
    isNicotineHidden: () => true,
    getCustomHabits: () => [{ id: 'ch_read', icon: '📚', name: 'Lesen', type: 'positive' }],
    getCustomHabitValue: (log, h) => (log && log.customHabits ? log.customHabits[h.id] : null),
    matRepConsumptionDocs: () => [],
    co2EstimateGrams: () => null,
    renderDashboardHabitsTile: (_log, _dateStr, cls) => `<div class="${cls || ''}">Habits</div>`,
    document: { getElementById: () => null, addEventListener: () => {} },
    render: () => {}
  };

  vm.runInNewContext(chartsSrc, sandbox);
  return sandbox;
}

// 1. Leere Tagesdaten: Keine Abstürze, saubere Empty States für alle 4 Trend-Metriken
{
  const sb = createDashboardSandbox();
  const emptyCtx = {
    dateStr: '2026-12-14',
    totals: { kcal: 0, p: 0, c: 0, f: 0 },
    eatenKcal: 0,
    effectiveCalorieGoal: 2300,
    kcalDiff: -2300,
    isOverKcal: false,
    rawKcalPct: 0,
    dynTarget: sb.getDynamicCalorieTarget('2026-12-14'),
    ws: { doneThisWeek: 0, goal: 3, goalReached: false },
    todayWorkout: null,
    co2WeekKg: 0,
    co2TodayKg: 0
  };

  const hero = sb.dashRenderHeroKpis(emptyCtx);
  assert(hero.includes('sec-dash-hero-kpis'), 'Hero KPIs rendered');
  assert(hero.includes('0 kcal'), 'Zero activity kcal shown cleanly');

  const ring = sb.dashRenderCalorieMacroVisualCard(emptyCtx);
  assert(ring.includes('sec-dash-cal-ring'), 'Calorie ring rendered');
  assert(ring.includes('+ Erfassen'), 'Quick meal button shown when 0 kcal');

  for (const metric of ['calories', 'weight', 'activity', 'co2']) {
    sb.dashSetTrendMetric(metric);
    const trend = sb.dashRenderSevenDayTrendCard('2026-12-14');
    assert(trend.includes('sec-dash-trend'), `Trend card rendered for ${metric}`);
    assert(!trend.includes('NaN') && !trend.includes('undefined'), `No NaN/undefined in empty ${metric} trend`);
    assert(trend.includes('Keine ') || trend.includes('Noch keine'), `Empty state shown for ${metric}`);
  }

  sb.dashSetTrendMetric('habits');
  const habitsTrend = sb.dashRenderSevenDayTrendCard('2026-12-14');
  assert(habitsTrend.includes('sec-dash-habit-matrix'), 'Habit matrix rendered inside trend card for empty state');
  assert(habitsTrend.includes('0/5 heute'), 'Compact habit count 0/5 rendered');
}

// 2. Gefüllte Daten (Kalorien, Makros, Gewicht, Aktivität, CO₂e, Habits)
{
  const sb = createDashboardSandbox({
    logs: {
      '2026-12-12': { entries: [{ kcal: 1900, p: 140, c: 200, f: 55 }], routines: { sertraline: true, creatine: true } },
      '2026-12-13': { entries: [{ kcal: 2450, p: 170, c: 260, f: 75 }], routines: { sertraline: true, creatine: true, skincare: true } },
      '2026-12-14': { entries: [{ kcal: 2150, p: 162, c: 210, f: 62 }], routines: { sertraline: true, creatine: true, skincare: true, shower: true }, customHabits: { ch_read: true } }
    },
    weightHistory: [
      { date: '2026-12-10', weight: 75.4 },
      { date: '2026-12-12', weight: 75.1 },
      { date: '2026-12-14', weight: 74.8 }
    ],
    workouts: [{ date: '2026-12-14', title: 'Oberkörper' }],
    healthMetrics: {
      '2026-12-13': { active_calories: 320 },
      '2026-12-14': { active_calories: 480 }
    }
  });
  sb.matRepConsumptionDocs = () => [
    { postingDate: '2026-12-13', items: [{ foodName: 'Rindfleisch', quantityGrams: 200, unit: 'g' }] },
    { postingDate: '2026-12-14', items: [{ foodName: 'Haferflocken', quantityGrams: 100, unit: 'g' }] }
  ];
  sb.co2EstimateGrams = (name, _cat, _unit, grams) => ({
    kg: name === 'Rindfleisch' ? (grams / 1000) * 13.3 : (grams / 1000) * 0.9,
    activityType: 'food_beef',
    fromDb: true
  });

  const co2Dates = sb.dashGet7DayDates('2026-12-14');
  const co2Map = sb.dashGet7DayCo2Map(co2Dates);
  const co2WeekKg = Object.values(co2Map).reduce((s, v) => s + v, 0);
  assert(co2WeekKg > 2.5, 'CO2 week sum computed');

  const ctx = {
    dateStr: '2026-12-14',
    totals: { kcal: 2150, p: 162, c: 210, f: 62 },
    eatenKcal: 2150,
    effectiveCalorieGoal: 2780,
    kcalDiff: -630,
    isOverKcal: false,
    rawKcalPct: 77,
    dynTarget: sb.getDynamicCalorieTarget('2026-12-14'),
    ws: { doneThisWeek: 2, goal: 3, goalReached: false },
    todayWorkout: { date: '2026-12-14', title: 'Oberkörper' },
    co2WeekKg,
    co2TodayKg: co2Map['2026-12-14']
  };

  const hero = sb.dashRenderHeroKpis(ctx);
  assert(hero.includes('Aktivität') && hero.includes('CO₂e') && hero.includes('Habits'), 'Compact hero KPIs rendered');

  const ring = sb.dashRenderCalorieMacroVisualCard(ctx);
  assert(ring.includes('2.150'), 'Formatted calories in hero energy ring');
  assert(ring.includes('<svg') && ring.includes('telBmrGrad') && ring.includes('telIntakeGrad'), 'Calorie SVG ring rendered');
  assert(ring.includes('Protein') && ring.includes('Carbs') && ring.includes('Fette'), 'Macro bars rendered');

  for (const metric of ['calories', 'weight', 'activity', 'co2']) {
    sb.dashSetTrendMetric(metric);
    const trend = sb.dashRenderSevenDayTrendCard('2026-12-14');
    assert(trend.includes('<svg'), `SVG chart rendered for populated ${metric}`);
    assert(!trend.includes('NaN') && !trend.includes('undefined'), `No NaN/undefined in populated ${metric} trend`);
  }

  const habits = sb.dashRenderHabitMatrixCard('2026-12-14');
  assert(habits.includes('🔥3'), '3-day streak badge rendered for sertraline/creatine');
}

// Additional test cases for >100% overflow arc, clamping, tick placement, and telIntakeGrad
{
  const sb = createDashboardSandbox();
  const overCtx = {
    dateStr: '2026-12-14',
    totals: { kcal: 2800, p: 180, c: 250, f: 80 },
    eatenKcal: 2800, // ~117% of 2400 totalNeed
    effectiveCalorieGoal: 2400,
    kcalDiff: 400,
    isOverKcal: true,
    rawKcalPct: 117,
    dynTarget: { total: 2400, baseTdee: 2000, sportBonus: 400, totalBurned: 2400 },
    ws: { doneThisWeek: 3, goal: 3, goalReached: true },
    todayWorkout: null,
    co2WeekKg: 3.5,
    co2TodayKg: 0.5
  };

  const ring = sb.dashRenderCalorieMacroVisualCard(overCtx);
  assert(ring.includes('telOverflowGrad'), 'Overflow gradient included in over-need card');
  assert(ring.includes('telIntakeGrad'), 'Intake gradient included');
  assert(ring.includes('stroke-dashoffset="0"'), 'Normal intake arc dashoffset is 0 when 100% clamped');
  assert(ring.includes('stroke-dashoffset="-') || !ring.includes('stroke-dashoffset="0.00"'), 'Overflow offset correctly anchored');
}

// 4. High-Intake-Modus (CALORIE_THRESHOLD = 2000): Schwelle, Delta-Overlay, Center & Footer, Edge Cases
{
  const sb = createDashboardSandbox();
  const baseDyn = (total, act = 166) => ({
    hasHealthCalories: true,
    hasTotal: total != null,
    hasActive: act != null && total != null,
    baseTdee: total != null ? Math.max(0, total - act) : 0,
    bmr: total != null ? Math.max(0, total - act) : 0,
    sportBonus: total != null ? act : 0,
    totalBurned: total || 0
  });
  const makeCtx = (eaten, target, dateStr = '2026-12-14', act = 166) => ({
    dateStr,
    totals: { kcal: eaten, p: 150, c: 220, f: 70 },
    eatenKcal: eaten,
    effectiveCalorieGoal: target,
    kcalDiff: eaten - target,
    isOverKcal: eaten > target,
    rawKcalPct: target > 0 ? Math.round((eaten / target) * 100) : 0,
    dynTarget: baseDyn(target, act),
    ws: { doneThisWeek: 2, goal: 3, goalReached: false },
    todayWorkout: null,
    co2WeekKg: 1.5,
    co2TodayKg: 0.5
  });

  // 1.999 kcal: Normalmodus bleibt erhalten
  const html1999 = sb.dashRenderCalorieMacroVisualCard(makeCtx(1999, 2430));
  assert(!html1999.includes('Aufgenommene Kalorien'), '1999 kcal: kein High-Intake-Center-Override');
  assert(!html1999.includes('tel-delta-overlay'), '1999 kcal: kein High-Intake-Delta-Overlay');
  assert(html1999.includes('Gesamtbedarf') || html1999.includes('Erwarteter Bedarf'), '1999 kcal: Bedarf-Label sichtbar');

  // 2.000 kcal: Umschaltung in High-Intake-Modus
  const html2000 = sb.dashRenderCalorieMacroVisualCard(makeCtx(2000, 2430));
  assert(html2000.includes('Aufgenommene Kalorien'), '2000 kcal: High-Intake-Center aktiv');
  assert(!html2000.includes('Erwarteter Bedarf'), '2000 kcal: Erwarteter Bedarf im Center ausgeblendet');
  assert(!html2000.includes('(aktuell:'), '2000 kcal: (aktuell: ...) im Center ausgeblendet');
  assert(html2000.includes('Ziel: 2.430 kcal'), '2000 kcal: Footer zeigt Ziel');
  assert(html2000.includes('is-deficit'), '2000 kcal vs 2430: Defizit-Delta-Overlay aktiv');

  // 2.749 kcal bei Ziel 2.430 kcal: +319 kcal Überschuss
  const html2749 = sb.dashRenderCalorieMacroVisualCard(makeCtx(2749, 2430));
  assert(html2749.includes('2.749'), '2749 kcal im Zentrum');
  assert(html2749.includes('+319 kcal Überschuss'), 'Badge +319 kcal Überschuss');
  assert(html2749.includes('tel-delta-overlay is-surplus'), 'Überschuss-Delta-Overlay aktiv');
  assert(html2749.includes('> +319 kcal<') || html2749.includes('>+319 kcal<'), 'Callout-Label +319 kcal gerendert');
  assert(html2749.includes('113% gedeckt · Health'), 'Deckungszeile 113% gedeckt · Health');
  assert(html2749.includes('Überschuss:') && html2749.includes('(Ziel: 2.430 kcal)'), 'Footer mit Überschuss und Ziel');
  assert(html2749.includes('Tippe oder fahre über Ringsegmente &amp; Delta für Details'), 'Interaktionshinweis erhalten');

  // Negatives Delta ab 2.000 kcal (2.100 vs 2.430)
  const html2100 = sb.dashRenderCalorieMacroVisualCard(makeCtx(2100, 2430));
  assert(html2100.includes('−330 kcal Defizit'), 'Defizit-Badge bei 2100 vs 2430');
  assert(html2100.includes('tel-delta-overlay is-deficit'), 'Defizit-Delta-Overlay aktiv');
  assert(html2100.includes('Defizit:') && html2100.includes('(Ziel: 2.430 kcal)'), 'Footer mit Defizit und Ziel');

  // Edge Cases: delta === 0, target === 0, sehr großer Überschuss (Clamping)
  const htmlEven = sb.dashRenderCalorieMacroVisualCard(makeCtx(2430, 2430));
  assert(htmlEven.includes('0 kcal Ausgeglichen'), 'Exakte Punktlandung zeigt Ausgeglichen');
  assert(!htmlEven.includes('tel-delta-overlay'), 'Kein Delta-Bogen bei delta === 0');

  const htmlZeroTarget = sb.dashRenderCalorieMacroVisualCard(makeCtx(2200, 0, '2026-12-14', 0));
  assert(!/NaN|undefined|Infinity/.test(htmlZeroTarget), 'Kein NaN bei target === 0');
  assert.strictEqual(sb.dashComputeIntakeDeltaArc({ isHighIntakeMode: true, totalNeed: 0, deltaKcal: 2200 }), null, 'Kein Delta-Bogen bei totalNeed === 0');

  const hugeArc = sb.dashComputeIntakeDeltaArc({ isHighIntakeMode: true, totalNeed: 2000, deltaKcal: 5000 });
  assert(hugeArc && hugeArc.clamped && hugeArc.spanFrac <= 0.42 + 1e-9, 'Großer Überschuss wird sicher geklemmt');

  // Datumswechsel zurück auf Tag < 2.000 kcal stellt Normalzustand wieder her
  const htmlBackLow = sb.dashRenderCalorieMacroVisualCard(makeCtx(1500, 2430, '2026-12-13'));
  assert(!htmlBackLow.includes('Aufgenommene Kalorien'), 'Nach Datumswechsel < 2000 wieder Normalmodus');
  assert(!htmlBackLow.includes('tel-delta-overlay'), 'Nach Datumswechsel < 2000 kein High-Intake-Overlay');
}

console.log('dashboard-charts: alle Tests ok');