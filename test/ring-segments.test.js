const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'dashboard-charts.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

function sandbox(date = '2026-12-19', today = '2026-12-20') {
  const state = { selectedDate: date, logs: {}, healthMetrics: {}, workouts: [], proteinGoal: 160, carbsGoal: 240, fatGoal: 70 };
  const sb = {
    state,
    getTodayStr: () => today,
    document: { getElementById: () => null, addEventListener: () => {} },
    getWorkouts: () => [],
    uiIcon: () => '',
    escapeHtmlAttr: s => String(s ?? ''),
    formatDisplayDate: d => d,
    getAppLocale: () => 'de-DE'
  };
  vm.runInNewContext(src, sb);
  return sb;
}

// dynTarget-Attrappe wie getDynamicCalorieTarget(): total/active → base = max(0, total − active)
function dyn(total, active) {
  const hasTotal = total != null, hasActive = active != null;
  const base = hasTotal && hasActive ? Math.max(0, total - active) : (hasTotal ? total : 0);
  return {
    hasHealthCalories: hasTotal || hasActive, hasTotal, hasActive,
    baseTdee: base, bmr: base, sportBonus: hasActive ? active : 0,
    totalBurned: hasTotal ? total : (hasActive ? active : 0), steps: null
  };
}

const sb = sandbox();
const model = (t, a, eaten = 0, d = '2026-12-19') => sb.dashComputeBalanceModel({ dateStr: d, eatenKcal: eaten, effectiveCalorieGoal: 0, dynTarget: dyn(t, a), todayWorkout: null });
const noNaN = (x, label) => assert(!/NaN|undefined|Infinity/.test(JSON.stringify(x)) && !/NaN|undefined|Infinity/.test(String(x)), 'kein NaN in ' + label);
const close = (a, b, label) => assert(Math.abs(a - b) < 1e-9, `${label}: ${a} ≠ ${b}`);

// 1) Vergangener Tag, active > 0: Base = Total − Active, Ring komplett ist, keine Lücke, kein Tick
{
  const bal = model(2100, 200);
  assert.strictEqual(bal.bmrKcal, 1900);
  assert.strictEqual(bal.activityKcal, 200);
  assert.strictEqual(bal.totalNeed, 2100);
  const seg = sb.dashComputeRingSegments(bal);
  close(seg.bmrBright.e, 1900 / 2100, 'bmr bright end');
  close(seg.actBright.s, 1900 / 2100, 'act start');
  close(seg.actBright.e, 1, 'act end');
  assert.strictEqual(seg.gapPieces.length, 0);
  assert.strictEqual(seg.ticks.length, 0);
}

// 2) active = 0 → nur blauer Ring, kein grünes Segment
{
  const bal = model(2100, 0);
  const seg = sb.dashComputeRingSegments(bal);
  assert.strictEqual(seg.actBright, null);
  assert.strictEqual(seg.actGap, null);
  close(seg.bmrBright.e, 1, 'bmr full');
  noNaN(seg, 'active=0');
}

// 3) total < active → Base klemmt auf 0, Ring = nur Aktivität, kein NaN
{
  const bal = model(100, 166);
  assert.strictEqual(bal.bmrKcal, 0);
  assert.strictEqual(bal.activityKcal, 166);
  const seg = sb.dashComputeRingSegments(bal);
  assert.strictEqual(seg.bmrBright, null);
  close(seg.actBright.e, 1, 'only activity');
  noNaN(seg, 'total<active');
}

// 4) Fehlende Health-Daten → Schätzung, Segmente gültig
{
  const bal = model(null, null);
  assert.strictEqual(bal.hasHealth, false);
  const seg = sb.dashComputeRingSegments(bal);
  noNaN(seg, 'no health');
  assert(seg.total > 0);
  // Leeres Modell bricht nicht
  const none = sb.dashComputeRingSegments({ bmrKcal: 0, activityKcal: 0 });
  assert.strictEqual(none.pieceCount, 0);
  const junk = sb.dashComputeRingSegments({ bmrKcal: NaN, activityKcal: undefined });
  assert.strictEqual(junk.pieceCount, 0);
}

// 5) Laufender Tag (Zielvorlage): erfasst < erwartet → blau erfasst | Delta | grün | Tick am Ende des erfassten Teils
{
  const bal = {
    bmrKcal: 1900, activityKcal: 200, showActual: true, actualBmrKcal: 1150, actualActKcal: 154
  };
  const seg = sb.dashComputeRingSegments(bal);
  close(seg.bmrBright.e, 1150 / 2100, 'blau erfasst');
  close(seg.bmrGap.s, 1150 / 2100, 'delta start');
  close(seg.bmrGap.e, 1900 / 2100, 'delta ende');
  close(seg.actBright.s, 1900 / 2100, 'grün start');
  close(seg.actBright.e, (1900 + 154) / 2100, 'grün erfasst');
  close(seg.actGap.s, (1900 + 154) / 2100, 'rest aktiv');
  assert.strictEqual(seg.gapPieces.length, 2);
  assert.strictEqual(seg.ticks.length, 2);
  close(seg.ticks[0].frac, 1150 / 2100, 'tick 1');
  assert.strictEqual(seg.ticks[0].kind, 'bmr');
  assert.strictEqual(seg.ticks[1].kind, 'act');
}

// 6) Nutzer-Screenshot: Erwartet 2264+166, aktuell 1210+113 → grünes Segment sichtbar (früher vom Delta verdeckt)
{
  const seg = sb.dashComputeRingSegments({ bmrKcal: 2264, activityKcal: 166, showActual: true, actualBmrKcal: 1210, actualActKcal: 113 });
  assert(seg.actBright && seg.actBright.e > seg.actBright.s, 'grünes Ist-Segment vorhanden');
  assert(seg.ticks.length >= 1);
}

// 7) Nur Total ohne Aktivität (HC): Aktivität-Erwartung komplett Delta, Tick an der Basisgrenze
{
  const seg = sb.dashComputeRingSegments({ bmrKcal: 1900, activityKcal: 200, showActual: true, actualBmrKcal: 1900, actualActKcal: 0 });
  assert.strictEqual(seg.actBright, null);
  assert.strictEqual(seg.gapPieces.length, 1);
  close(seg.ticks[0].frac, 1900 / 2100, 'tick an Basisgrenze');
}

// 8) Vollständiges Rendering: Tick + grünes Segment + keine NaN-Werte
{
  const s2 = sandbox('2026-12-20');
  s2.state.healthMetrics['2026-12-20'] = { total_calories: 1304, active_calories: 154 };
  const dynT = { hasHealthCalories: true, hasTotal: true, hasActive: true, baseTdee: 1150, bmr: 1150, sportBonus: 154, totalBurned: 1304, steps: 5000, weightKg: 75 };
  const html = s2.dashRenderCalorieMacroVisualCard({
    dateStr: '2026-12-20', eatenKcal: 2462, effectiveCalorieGoal: 2100, totals: { c: 204, p: 109, f: 87 }, dynTarget: dynT, todayWorkout: null
  });
  assert(html.includes('tel-ring-tick'), 'Trennstrich gerendert');
  assert(html.includes('data-seg-visual="activity"'), 'grünes Aktivitätssegment gerendert');
  assert(html.includes('#2ee6a8'), 'Mint-Gradient vorhanden');
  assert(!/NaN|undefined|Infinity/.test(html), 'kein NaN im SVG');
}

// 9) Normalizer in app.js (Alias-Spalten, ''/NaN → null, 0 bleibt 0)
{
  const m = appSrc.match(/function hmPickCalories[\s\S]*?\r?\n}\r?\n/);
  assert(m, 'hmPickCalories vorhanden');
  const ctx = {};
  vm.runInNewContext(m[0] + ';this.f=hmPickCalories;', ctx);
  assert.strictEqual(ctx.f({ active_kcal: '113' }, 'active'), 113);
  assert.strictEqual(ctx.f({ active_calories: 0, calories_burned: 50 }, 'active'), 0);
  assert.strictEqual(ctx.f({ active_calories: '' }, 'active'), null);
  assert.strictEqual(ctx.f({ total_calories_burned: 2430 }, 'total'), 2430);
  assert.strictEqual(ctx.f(null, 'total'), null);
  assert.strictEqual(ctx.f({ total_calories: 'abc' }, 'total'), null);
}

// 10) Kompakte, kontextbezogene Mini-Pop-ups (keine Fließtext-Blöcke, max. 3 Zeilen, XSS-sicher)
{
  const s3 = sandbox('2026-12-20');
  s3.state.healthMetrics['2026-12-20'] = { total_calories: 2139, active_calories: 231 };
  const bal = s3.dashComputeBalanceModel({
    dateStr: '2026-12-20',
    eatenKcal: 2949,
    effectiveCalorieGoal: 2495,
    dynTarget: { hasHealthCalories: true, hasTotal: true, hasActive: true, baseTdee: 1908, bmr: 1908, sportBonus: 231, totalBurned: 2139, steps: 4200, weightKg: 75 },
    todayWorkout: null
  });
  for (const key of ['bmr', 'activity', 'intake', 'gap', 'delta']) {
    const d = bal.details[key];
    assert(d, `detail ${key} vorhanden`);
    assert(!d.rows, `${key}: keine überladene rows-Tabelle mehr`);
    assert(!d.note, `${key}: kein Fließtext-note-Block mehr`);
    const html = s3.renderBalancePopover({ ...d, isPinned: true });
    assert(html.includes('aria-label="Details schließen"'), `${key}: Schließen-Button im pinned Pop-up`);
    assert(!/NaN|undefined|Infinity/.test(html), `${key}: kein NaN im Pop-up`);
  }
  const deltaHtml = s3.renderBalancePopover(bal.details.delta);
  assert(deltaHtml.includes('Kalorienüberschuss') && deltaHtml.includes('vs.'), 'delta zeigt Titel und kurze Gegenüberstellung');
  assert(!deltaHtml.includes('Verhältnis zum Grundbedarf'), 'delta ohne Nebenkennzahlen');
  assert(!deltaHtml.includes('Health Connect bisher'), 'delta ohne Health-Connect-Fließtext');
  const xssHtml = s3.renderBalancePopover({ title: '<script>alert(1)</script>', headline: '100 kcal', color: '#22d3ee' });
  assert(!xssHtml.includes('<script>'), 'XSS wird escaped');
}

console.log('ring-segments: alle Tests ok');
