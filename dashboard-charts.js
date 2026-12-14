// ---------- DASHBOARD VISUALISIERUNGEN & CHARTS (ZERO-BUILD INLINE SVG) ----------
// Modulares Dashboard-Layer für Ember: Hero-KPIs, Kalorien-Ring, Makro-Verteilung,
// interaktive 7-Tage-Trends (Kalorien, Gewicht, Aktivität, CO₂e) & Habit-Wochenmatrix.

let dashTrendMetric = 'calories'; // 'calories' | 'weight' | 'activity' | 'co2'
let dashSelectedTrendIdx = 6; // Standard: aktueller/gewählter Tag (Index 0..6)

function dashShiftDateStr(baseDateStr, deltaDays) {
  const parts = String(baseDateStr || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return getTodayStr();
  const d = new Date(parts[0], parts[1] - 1, parts[2] + deltaDays, 12, 0, 0);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function dashShortDayInfo(dateStr) {
  const parts = String(dateStr || '').split('-').map(Number);
  const d = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
  const wd = d.toLocaleDateString(loc, { weekday: 'short' }).replace('.', '');
  const dm = `${String(parts[2]).padStart(2, '0')}.${String(parts[1]).padStart(2, '0')}.`;
  return { wd, dm };
}

function dashGet7DayDates(endDateStr) {
  const arr = [];
  for (let i = 6; i >= 0; i--) {
    arr.push(dashShiftDateStr(endDateStr || getTodayStr(), -i));
  }
  return arr;
}

// Kompakte CO₂e-Tagesdaten für 7 Tage (aus Verbrauchsbelegen, offline-fähig)
function dashGet7DayCo2Map(dates) {
  const map = {};
  dates.forEach(d => { map[d] = 0; });
  if (typeof matRepConsumptionDocs !== 'function' || typeof co2EstimateGrams !== 'function') {
    return map;
  }
  try {
    const sinceStr = dates[0];
    const docs = matRepConsumptionDocs(sinceStr) || [];
    docs.forEach(doc => {
      if (!doc || !doc.postingDate || map[doc.postingDate] === undefined) return;
      (doc.items || []).forEach(l => {
        const inv = l.foodId && state.inventory ? state.inventory[l.foodId] : null;
        const est = co2EstimateGrams(
          l.foodName || '',
          (inv && inv.category) || '',
          l.unit || 'g',
          l.quantityGrams,
          doc.postingDate,
          inv && inv.unitSize
        );
        if (est && est.kg > 0) map[doc.postingDate] += est.kg;
      });
    });
  } catch (e) {}
  return map;
}

// Kompakte Tooltip-Steuerung (funktioniert per Hover und Tap)
function dashShowChartTip(containerId, title, detailHtml, evt) {
  const box = document.getElementById(containerId);
  if (!box) return;
  box.innerHTML = `<div class="font-semibold text-white text-[11px] leading-tight">${title}</div><div class="text-[11px] text-zinc-300 mt-0.5 leading-snug">${detailHtml}</div>`;
  box.classList.remove('hidden');
  if (evt && box.parentElement) {
    const parentRect = box.parentElement.getBoundingClientRect();
    const clientX = evt.touches && evt.touches[0] ? evt.touches[0].clientX : evt.clientX;
    if (typeof clientX === 'number' && parentRect.width > 0) {
      const relX = clientX - parentRect.left;
      const pct = Math.max(12, Math.min(88, Math.round((relX / parentRect.width) * 100)));
      box.style.left = `${pct}%`;
      box.style.transform = 'translateX(-50%)';
    }
  }
}

function dashHideChartTip(containerId) {
  const box = document.getElementById(containerId);
  if (box) box.classList.add('hidden');
}

// 1. Farbige Hero-KPI-Karten
function dashRenderHeroKpis(ctx) {
  const {
    dateStr, totals, eatenKcal, effectiveCalorieGoal, kcalDiff, isOverKcal, rawKcalPct,
    dynTarget, ws, todayWorkout, co2WeekKg, co2TodayKg
  } = ctx;

  const cards = [];

  // KPI 1: Kalorienbilanz (Amber / Orange / Rose / Emerald)
  if (isTileEnabled('calories')) {
    const hitGoal = eatenKcal > 0 && !isOverKcal && rawKcalPct >= 90;
    const kpiAccent = isOverKcal
      ? 'from-rose-500/18 via-orange-500/8 to-transparent border-rose-500/35'
      : (hitGoal
        ? 'from-emerald-500/18 via-teal-500/8 to-transparent border-emerald-500/35'
        : 'from-amber-500/18 via-orange-500/10 to-transparent border-amber-500/35');
    const badgeCls = isOverKcal
      ? 'bg-rose-500/20 text-rose-400'
      : (hitGoal ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400');
    const statusText = isOverKcal
      ? `+${kcalDiff.toLocaleString('de-DE')} drüber`
      : (kcalDiff === 0 ? '✓ Ziel erreicht' : `${Math.abs(kcalDiff).toLocaleString('de-DE')} übrig`);
    const barCls = isOverKcal
      ? 'bg-gradient-to-r from-orange-500 to-rose-500'
      : (hitGoal ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : 'bg-gradient-to-r from-amber-500 to-orange-400');

    cards.push(`
      <button type="button" onclick="openDashboardSection('bilanz')"
        class="ember-kpi-card text-left rounded-2xl bg-card bg-gradient-to-br ${kpiAccent} border p-3 space-y-2 hover:brightness-110 active:scale-[0.98] transition">
        <div class="flex items-center justify-between gap-1.5">
          <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <span class="w-6 h-6 rounded-lg ${badgeCls} flex items-center justify-center shrink-0">${uiIcon('flame', 'w-3.5 h-3.5')}</span>
            <span class="truncate">Kalorien</span>
          </span>
          <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${badgeCls} shrink-0">${rawKcalPct}%</span>
        </div>
        <div>
          <div class="text-xl font-extrabold text-white leading-tight">${eatenKcal.toLocaleString('de-DE')} <span class="text-xs font-medium text-zinc-400">kcal</span></div>
          <div class="text-[11px] ${isOverKcal ? 'text-rose-400' : (hitGoal ? 'text-emerald-400' : 'text-amber-300')} font-medium truncate mt-0.5">${statusText}</div>
        </div>
        <div class="w-full h-1.5 bg-zinc-800/90 rounded-full overflow-hidden">
          <div class="h-full rounded-full ${barCls} transition-all duration-500" style="width:${Math.min(100, rawKcalPct)}%"></div>
        </div>
      </button>
    `);

    // KPI 2: Protein & Makros (Sky / Indigo / Violet)
    const pGoal = Math.max(1, state.proteinGoal || 150);
    const pPct = Math.min(100, Math.round((totals.p / pGoal) * 100));
    const pKcal = totals.p * 4;
    const cKcal = totals.c * 4;
    const fKcal = totals.f * 9;
    const mTotal = Math.max(1, pKcal + cKcal + fKcal);
    const pShare = Math.round((pKcal / mTotal) * 100);
    const cShare = Math.round((cKcal / mTotal) * 100);
    const fShare = Math.max(0, 100 - pShare - cShare);

    cards.push(`
      <button type="button" onclick="openDashboardSection('bilanz')"
        class="ember-kpi-card text-left rounded-2xl bg-card bg-gradient-to-br from-sky-500/18 via-indigo-500/8 to-transparent border border-sky-500/30 p-3 space-y-2 hover:brightness-110 active:scale-[0.98] transition">
        <div class="flex items-center justify-between gap-1.5">
          <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <span class="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">${uiIcon('layers', 'w-3.5 h-3.5')}</span>
            <span class="truncate">Protein &amp; Makros</span>
          </span>
          <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-sky-500/20 text-sky-400 shrink-0">${pPct}%</span>
        </div>
        <div>
          <div class="text-xl font-extrabold text-white leading-tight">${Math.round(totals.p)} <span class="text-xs font-medium text-zinc-400">/ ${pGoal}g P</span></div>
          <div class="text-[11px] text-zinc-400 truncate mt-0.5">
            <span class="text-amber-400 font-medium">C ${Math.round(totals.c)}g</span> · <span class="text-violet-300 font-medium">F ${Math.round(totals.f)}g</span>
          </div>
        </div>
        <div class="w-full h-1.5 bg-zinc-800/90 rounded-full overflow-hidden flex">
          ${(pKcal + cKcal + fKcal) > 0 ? `
            <div class="h-full bg-sky-400 transition-all duration-500" style="width:${pShare}%"></div>
            <div class="h-full bg-amber-400 transition-all duration-500" style="width:${cShare}%"></div>
            <div class="h-full bg-violet-400 transition-all duration-500" style="width:${fShare}%"></div>
          ` : ''}
        </div>
      </button>
    `);
  }

  // KPI 3: Aktivität & Training (Teal / Cyan)
  if (isTileEnabled('sport')) {
    const sportBonus = dynTarget ? Math.round(dynTarget.sportBonus || 0) : 0;
    const weekPct = ws && ws.goal > 0 ? Math.min(100, Math.round((ws.doneThisWeek / ws.goal) * 100)) : 0;
    cards.push(`
      <button type="button" onclick="switchTab('sport')"
        class="ember-kpi-card text-left rounded-2xl bg-card bg-gradient-to-br from-teal-500/18 via-cyan-500/8 to-transparent border border-teal-500/30 p-3 space-y-2 hover:brightness-110 active:scale-[0.98] transition">
        <div class="flex items-center justify-between gap-1.5">
          <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <span class="w-6 h-6 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">${uiIcon('activity', 'w-3.5 h-3.5')}</span>
            <span class="truncate">Aktivität</span>
          </span>
          <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-teal-500/20 text-teal-400 shrink-0">${ws ? `${ws.doneThisWeek}/${ws.goal}` : '—'}</span>
        </div>
        <div>
          <div class="text-xl font-extrabold text-white leading-tight">${sportBonus > 0 ? `+${sportBonus}` : (todayWorkout ? '✓ Aktiv' : '0')} <span class="text-xs font-medium text-zinc-400">${sportBonus > 0 || !todayWorkout ? 'kcal' : ''}</span></div>
          <div class="text-[11px] ${todayWorkout ? 'text-teal-300 font-medium' : 'text-zinc-400'} truncate mt-0.5">
            ${todayWorkout ? `✓ ${escapeHtmlAttr(todayWorkout.title || 'Workout erledigt')}` : (ws && ws.goalReached ? '✓ Wochenziel erreicht' : 'Kein Workout heute')}
          </div>
        </div>
        <div class="w-full h-1.5 bg-zinc-800/90 rounded-full overflow-hidden">
          <div class="h-full rounded-full bg-gradient-to-r from-teal-400 to-cyan-400 transition-all duration-500" style="width:${weekPct}%"></div>
        </div>
      </button>
    `);
  }

  // KPI 4: CO₂e-Bilanz (Emerald / Mint)
  if (isModuleEnabled('co2') || co2WeekKg > 0) {
    const co2Click = typeof co2OpenDashboardModal === 'function'
      ? 'co2OpenDashboardModal()'
      : "dashSetTrendMetric('co2')";
    const co2Str = co2WeekKg > 0
      ? co2WeekKg.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
      : '0,0';
    const todayStr = co2TodayKg > 0
      ? `Heute: ${co2TodayKg.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg`
      : '7-Tage-Verbrauch';

    cards.push(`
      <button type="button" onclick="${co2Click}"
        class="ember-kpi-card text-left rounded-2xl bg-card bg-gradient-to-br from-emerald-500/18 via-teal-500/8 to-transparent border border-emerald-500/30 p-3 space-y-2 hover:brightness-110 active:scale-[0.98] transition">
        <div class="flex items-center justify-between gap-1.5">
          <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <span class="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">${uiIcon('leaf', 'w-3.5 h-3.5')}</span>
            <span class="truncate">CO₂e (7T)</span>
          </span>
          <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 shrink-0">Bilanz</span>
        </div>
        <div>
          <div class="text-xl font-extrabold text-white leading-tight">${co2Str} <span class="text-xs font-medium text-zinc-400">kg</span></div>
          <div class="text-[11px] text-emerald-300/90 font-medium truncate mt-0.5">${todayStr}</div>
        </div>
        <div class="w-full h-1.5 bg-zinc-800/90 rounded-full overflow-hidden">
          <div class="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-all duration-500" style="width:${co2WeekKg > 0 ? Math.min(100, Math.round((co2WeekKg / 35) * 100)) : 0}%"></div>
        </div>
      </button>
    `);
  }

  if (cards.length === 0) return '';
  const gridCols = cards.length >= 4 ? 'grid-cols-2 sm:grid-cols-4' : (cards.length === 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2');
  return `<section id="sec-dash-hero-kpis" class="grid ${gridCols} gap-2.5">${cards.join('')}</section>`;
}

// 2. Animierter Kalorien-Ring + Makro-Verteilung
function dashRenderCalorieMacroVisualCard(ctx) {
  const { eatenKcal, effectiveCalorieGoal, kcalDiff, isOverKcal, rawKcalPct, totals, dynTarget, dateStr } = ctx;
  const hitGoal = eatenKcal > 0 && !isOverKcal && rawKcalPct >= 90;

  const r = 54;
  const circ = 2 * Math.PI * r; // ~339.29
  const ringPct = Math.min(100, Math.max(0, rawKcalPct));
  const dashOffset = circ * (1 - ringPct / 100);

  const gradColors = isOverKcal
    ? ['#f97316', '#f43f5e']
    : (hitGoal ? ['#10b981', '#34d399'] : ['#f59e0b', '#fb923c']);

  const pGoal = Math.max(1, state.proteinGoal || 150);
  const cGoal = Math.max(1, state.carbsGoal || 250);
  const fGoal = Math.max(1, state.fatGoal || 70);

  const pGrams = Math.round(totals.p);
  const cGrams = Math.round(totals.c);
  const fGrams = Math.round(totals.f);

  const pPctGoal = Math.min(100, Math.round((totals.p / pGoal) * 100));
  const cPctGoal = Math.min(100, Math.round((totals.c / cGoal) * 100));
  const fPctGoal = Math.min(100, Math.round((totals.f / fGoal) * 100));

  const pKcal = pGrams * 4;
  const cKcal = cGrams * 4;
  const fKcal = fGrams * 9;
  const macroKcalSum = pKcal + cKcal + fKcal;
  const pShare = macroKcalSum > 0 ? Math.round((pKcal / macroKcalSum) * 100) : 0;
  const cShare = macroKcalSum > 0 ? Math.round((cKcal / macroKcalSum) * 100) : 0;
  const fShare = macroKcalSum > 0 ? Math.max(0, 100 - pShare - cShare) : 0;

  const burnedKcal = dynTarget ? Math.round(dynTarget.totalBurned || effectiveCalorieGoal) : effectiveCalorieGoal;
  const baseTdee = dynTarget ? Math.round(dynTarget.baseTdee || 0) : 0;
  const sportBonus = dynTarget ? Math.round(dynTarget.sportBonus || 0) : 0;

  const ringTipHtml = `Aufgenommen: <b>${eatenKcal.toLocaleString('de-DE')} kcal</b> · Grundbedarf: ${baseTdee.toLocaleString('de-DE')} · Sport: +${sportBonus.toLocaleString('de-DE')}`;
  const tipId = 'dashCalRingTip';

  return `
    <section id="sec-dash-cal-ring" class="relative bg-card border ${isOverKcal ? 'border-rose-500/35' : 'border-border'} rounded-3xl p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <h2 class="text-xs uppercase tracking-wider text-zinc-400 font-semibold">Energie &amp; Makros</h2>
          <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full ${isOverKcal ? 'bg-rose-500/15 text-rose-400' : (hitGoal ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400')}">
            ${isOverKcal ? `+${kcalDiff.toLocaleString('de-DE')} kcal` : `${Math.abs(kcalDiff).toLocaleString('de-DE')} kcal übrig`}
          </span>
        </div>
        <button type="button" onclick="openDashboardSection('bilanz')" class="text-xs text-amber-400 hover:text-amber-300 font-semibold transition">
          Tagesbilanz →
        </button>
      </div>

      <div id="${tipId}" class="hidden pointer-events-none absolute top-2 z-20 px-2.5 py-1.5 rounded-xl bg-zinc-950/95 border border-zinc-700 shadow-xl max-w-[240px] text-center"></div>

      <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
        <!-- SVG Radial Gauge -->
        <div class="sm:col-span-5 flex flex-col items-center">
          <div class="relative w-36 h-36 cursor-pointer select-none"
            onmouseenter="dashShowChartTip('${tipId}', 'Kalorien-Bilanz', '${escapeHtmlAttr(ringTipHtml)}', event)"
            onmouseleave="dashHideChartTip('${tipId}')"
            onclick="dashShowChartTip('${tipId}', 'Kalorien-Bilanz', '${escapeHtmlAttr(ringTipHtml)}', event)">
            <svg viewBox="0 0 140 140" class="w-full h-full -rotate-90" role="img" aria-label="Kalorienfortschritt ${rawKcalPct} Prozent">
              <defs>
                <linearGradient id="emberCalRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="${gradColors[0]}" />
                  <stop offset="100%" stop-color="${gradColors[1]}" />
                </linearGradient>
              </defs>
              <circle cx="70" cy="70" r="${r}" fill="none" stroke="currentColor" stroke-width="12" class="text-zinc-800/80 ember-ring-track" />
              <circle cx="70" cy="70" r="${r}" fill="none" stroke="url(#emberCalRingGrad)" stroke-width="12" stroke-linecap="round"
                stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"
                class="ember-ring-arc transition-all duration-700 ease-out" />
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
              <span class="text-2xl font-extrabold ${isOverKcal ? 'text-rose-400' : 'text-white'} leading-none">${eatenKcal.toLocaleString('de-DE')}</span>
              <span class="text-[11px] text-zinc-400 mt-1">/ ${effectiveCalorieGoal.toLocaleString('de-DE')}</span>
              <span class="text-[10px] font-semibold ${isOverKcal ? 'text-rose-400' : (hitGoal ? 'text-emerald-400' : 'text-amber-400')} mt-0.5">${rawKcalPct}% Ziel</span>
            </div>
          </div>
          <div class="flex items-center justify-center gap-3 text-[11px] text-zinc-400 mt-1.5">
            <span>🔥 Verbrauch: <strong class="text-zinc-200">${burnedKcal.toLocaleString('de-DE')}</strong></span>
            ${sportBonus > 0 ? `<span class="text-teal-400 font-medium">+${sportBonus} Sport</span>` : ''}
          </div>
        </div>

        <!-- Makro-Verteilung -->
        <div class="sm:col-span-7 space-y-3">
          ${macroKcalSum > 0 ? `
            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Makro-Mix (% der Kalorien)</span>
                <span class="text-zinc-300 font-medium">${macroKcalSum.toLocaleString('de-DE')} kcal</span>
              </div>
              <div class="w-full h-3 rounded-full bg-zinc-800/90 overflow-hidden flex">
                <div style="width:${pShare}%" class="h-full bg-sky-400 hover:brightness-110 transition-all cursor-pointer"
                  onmouseenter="dashShowChartTip('${tipId}', 'Protein', '${pGrams} g · ${pKcal} kcal (${pShare}% Mix · ${pPctGoal}% Ziel)', event)"
                  onmouseleave="dashHideChartTip('${tipId}')"
                  onclick="dashShowChartTip('${tipId}', 'Protein', '${pGrams} g · ${pKcal} kcal (${pShare}% Mix · ${pPctGoal}% Ziel)', event)"></div>
                <div style="width:${cShare}%" class="h-full bg-amber-400 hover:brightness-110 transition-all cursor-pointer"
                  onmouseenter="dashShowChartTip('${tipId}', 'Kohlenhydrate', '${cGrams} g · ${cKcal} kcal (${cShare}% Mix · ${cPctGoal}% Ziel)', event)"
                  onmouseleave="dashHideChartTip('${tipId}')"
                  onclick="dashShowChartTip('${tipId}', 'Kohlenhydrate', '${cGrams} g · ${cKcal} kcal (${cShare}% Mix · ${cPctGoal}% Ziel)', event)"></div>
                <div style="width:${fShare}%" class="h-full bg-violet-400 hover:brightness-110 transition-all cursor-pointer"
                  onmouseenter="dashShowChartTip('${tipId}', 'Fette', '${fGrams} g · ${fKcal} kcal (${fShare}% Mix · ${fPctGoal}% Ziel)', event)"
                  onmouseleave="dashHideChartTip('${tipId}')"
                  onclick="dashShowChartTip('${tipId}', 'Fette', '${fGrams} g · ${fKcal} kcal (${fShare}% Mix · ${fPctGoal}% Ziel)', event)"></div>
              </div>
            </div>
          ` : `
            <div class="rounded-2xl bg-zinc-900/60 border border-border px-3 py-2.5 flex items-center justify-between gap-2">
              <span class="text-xs text-zinc-400">Noch keine Mahlzeiten am ${formatDisplayDate(dateStr)}</span>
              <button type="button" onclick="openQuickLogModal()" class="px-2.5 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold shrink-0 transition">+ Erfassen</button>
            </div>
          `}

          <div class="space-y-2">
            ${[
              { label: 'Protein', grams: pGrams, goal: pGoal, pct: pPctGoal, share: pShare, textCls: 'text-sky-400', barCls: 'bg-sky-400' },
              { label: 'Carbs', grams: cGrams, goal: cGoal, pct: cPctGoal, share: cShare, textCls: 'text-amber-400', barCls: 'bg-amber-400' },
              { label: 'Fette', grams: fGrams, goal: fGoal, pct: fPctGoal, share: fShare, textCls: 'text-violet-300', barCls: 'bg-violet-400' }
            ].map(m => `
              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-medium ${m.textCls}">${m.label} <span class="text-[10px] text-zinc-500">${macroKcalSum > 0 ? `(${m.share}%)` : ''}</span></span>
                  <span class="text-zinc-200 font-semibold">${m.grams}g <span class="text-zinc-500 font-normal">/ ${m.goal}g · ${m.pct}%</span></span>
                </div>
                <div class="w-full h-1.5 bg-zinc-800/90 rounded-full overflow-hidden">
                  <div class="h-full rounded-full ${m.barCls} transition-all duration-500" style="width:${m.pct}%"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </section>
  `;
}

// 3. 7-Tage-Trenddiagramm (Kalorien, Gewicht, Aktivität, CO₂e)
function dashSetTrendMetric(metric) {
  if (!['calories', 'weight', 'activity', 'co2'].includes(metric)) return;
  dashTrendMetric = metric;
  const host = document.getElementById('sec-dash-trend');
  if (host) {
    host.outerHTML = dashRenderSevenDayTrendCard(state.selectedDate);
  } else {
    render();
  }
}

function dashSelectTrendDay(idx) {
  dashSelectedTrendIdx = idx;
  const host = document.getElementById('sec-dash-trend');
  if (host) {
    host.outerHTML = dashRenderSevenDayTrendCard(state.selectedDate);
  }
}

function dashRenderSevenDayTrendCard(endDateStr) {
  const dates = dashGet7DayDates(endDateStr || state.selectedDate);
  const pills = [
    { id: 'calories', label: 'Kalorien', activeCls: 'bg-amber-500/20 border-amber-500/50 text-amber-300' },
    { id: 'weight', label: 'Gewicht', activeCls: 'bg-violet-500/20 border-violet-500/50 text-violet-300' },
    { id: 'activity', label: 'Aktivität', activeCls: 'bg-teal-500/20 border-teal-500/50 text-teal-300' },
    { id: 'co2', label: 'CO₂e', activeCls: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' }
  ];

  const pillHtml = pills.map(p => {
    const active = dashTrendMetric === p.id;
    const cls = active
      ? p.activeCls
      : 'bg-zinc-900/80 border-border text-zinc-400 hover:text-zinc-200';
    return `<button type="button" onclick="dashSetTrendMetric('${p.id}')" class="px-2.5 py-1 rounded-full border text-[11px] font-semibold transition ${cls}">${p.label}</button>`;
  }).join('');

  const W = 360, H = 148;
  const padL = 36, padR = 12, padT = 16, padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const slotW = plotW / 7;

  let hasData = false;
  let emptyIcon = 'flame';
  let emptyTitle = 'Noch keine Daten in den letzten 7 Tagen';
  let emptyBtn = '';
  let svgInner = '';
  let readoutHtml = '';

  const activeIdx = Math.max(0, Math.min(6, dashSelectedTrendIdx));
  const co2Map = dashTrendMetric === 'co2' ? dashGet7DayCo2Map(dates) : null;

  const series = dates.map((d, idx) => {
    const info = dashShortDayInfo(d);
    const dayLog = state.logs ? state.logs[d] : null;
    const entries = Array.isArray(dayLog?.entries) ? dayLog.entries : [];
    const kcal = Math.round(entries.reduce((s, e) => s + (Number(e.kcal) || 0), 0));
    const dyn = typeof getDynamicCalorieTarget === 'function' ? getDynamicCalorieTarget(d) : { total: 2200, sportBonus: 0 };
    const hm = typeof getHealthMetricsForDate === 'function' ? getHealthMetricsForDate(d) : null;
    const wEntry = Array.isArray(state.weightHistory) ? state.weightHistory.find(w => w && w.date === d) : null;
    const weight = wEntry && wEntry.weight != null ? Number(wEntry.weight) : (hm && hm.weight_kg != null ? Number(hm.weight_kg) : null);
    const workoutsDay = (typeof getWorkouts === 'function' ? getWorkouts() : (state.workouts || [])).filter(w => w && w.date === d);
    const activityKcal = Math.round(dyn.sportBonus || 0);
    const co2Kg = co2Map ? Math.round((co2Map[d] || 0) * 100) / 100 : 0;
    return { dateStr: d, idx, wd: info.wd, dm: info.dm, kcal, goal: dyn.total, weight, activityKcal, workoutCount: workoutsDay.length, co2Kg };
  });

  if (dashTrendMetric === 'calories') {
    hasData = series.some(s => s.kcal > 0);
    emptyIcon = 'flame';
    emptyTitle = 'Keine Kalorien-Einträge in den letzten 7 Tagen';
    emptyBtn = `<button type="button" onclick="openQuickLogModal()" class="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold transition">+ Mahlzeit erfassen</button>`;

    if (hasData) {
      const maxY = Math.ceil(Math.max(2400, ...series.map(s => Math.max(s.kcal, s.goal))) / 400) * 400;
      const yOf = v => padT + plotH - (Math.max(0, v) / maxY) * plotH;
      const avgGoal = Math.round(series.reduce((s, x) => s + x.goal, 0) / 7);
      const goalY = yOf(avgGoal);
      const barW = Math.min(26, slotW * 0.56);

      const gridTicks = [0, Math.round(maxY / 2), maxY];
      const gridSvg = gridTicks.map(v => {
        const y = yOf(v);
        return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" class="text-zinc-800/80" stroke-width="1" />
                <text x="${padL - 5}" y="${y + 3}" text-anchor="end" font-size="9" fill="currentColor" class="text-zinc-500">${v}</text>`;
      }).join('');

      const barsSvg = series.map((s, i) => {
        const cx = padL + slotW * (i + 0.5);
        const x = cx - barW / 2;
        const y = yOf(s.kcal);
        const h = Math.max(s.kcal > 0 ? 3 : 0, padT + plotH - y);
        const isSel = i === activeIdx;
        const over = s.kcal > s.goal;
        const near = s.kcal > 0 && !over && s.kcal >= s.goal * 0.9;
        const fill = s.kcal === 0 ? '#27272a' : (over ? '#f43f5e' : (near ? '#10b981' : '#f59e0b'));
        const tip = `${s.kcal.toLocaleString('de-DE')} / ${s.goal.toLocaleString('de-DE')} kcal`;
        return `
          <g class="cursor-pointer"
            onmouseenter="dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)"
            onmouseleave="dashHideChartTip('dashTrendTip')"
            onclick="dashSelectTrendDay(${i}); dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)">
            <rect x="${cx - slotW / 2}" y="${padT}" width="${slotW}" height="${plotH + padB}" fill="transparent" />
            <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="5" fill="${fill}" opacity="${isSel ? '1' : '0.82'}"
              ${isSel ? 'stroke="#ffffff" stroke-width="1.2"' : ''} />
            <text x="${cx}" y="${H - 7}" text-anchor="middle" font-size="9.5" font-weight="${isSel ? '700' : '500'}" fill="currentColor"
              class="${isSel ? 'text-white' : 'text-zinc-400'}">${s.wd}</text>
          </g>`;
      }).join('');

      const goalLineSvg = `<line x1="${padL}" y1="${goalY}" x2="${W - padR}" y2="${goalY}" stroke="#fbbf24" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.85" />`;
      svgInner = `${gridSvg}${goalLineSvg}${barsSvg}`;

      const sel = series[activeIdx];
      const diff = sel.kcal - sel.goal;
      readoutHtml = `<span><strong class="text-white">${sel.wd} ${sel.dm}:</strong> ${sel.kcal > 0 ? `${sel.kcal.toLocaleString('de-DE')} kcal` : 'Keine Einträge'}</span>
        <span class="${diff > 0 ? 'text-rose-400' : 'text-amber-300'} font-semibold">Ziel: ${sel.goal.toLocaleString('de-DE')} kcal</span>`;
    }
  } else if (dashTrendMetric === 'weight') {
    const valid = series.filter(s => s.weight !== null);
    hasData = valid.length > 0;
    emptyIcon = 'scale';
    emptyTitle = 'Keine Gewichtsmessungen in den letzten 7 Tagen';
    emptyBtn = `<button type="button" onclick="openWeightModal()" class="px-3 py-1.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 text-xs font-semibold transition">+ Gewicht eintragen</button>`;

    if (hasData) {
      const weights = valid.map(s => s.weight);
      const minW = Math.floor((Math.min(...weights) - 0.8) * 2) / 2;
      const maxW = Math.ceil((Math.max(...weights) + 0.8) * 2) / 2;
      const span = Math.max(1, maxW - minW);
      const yOf = v => padT + plotH - ((v - minW) / span) * plotH;

      const gridSvg = [minW, (minW + maxW) / 2, maxW].map(v => {
        const y = yOf(v);
        return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" class="text-zinc-800/80" stroke-width="1" />
                <text x="${padL - 5}" y="${y + 3}" text-anchor="end" font-size="9" fill="currentColor" class="text-zinc-500">${v.toFixed(1)}</text>`;
      }).join('');

      const pts = [];
      series.forEach((s, i) => {
        if (s.weight !== null) {
          pts.push({ x: padL + slotW * (i + 0.5), y: yOf(s.weight), s });
        }
      });

      const linePath = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      const areaPath = pts.length > 1
        ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
        : '';

      const dotsAndLabels = series.map((s, i) => {
        const cx = padL + slotW * (i + 0.5);
        const isSel = i === activeIdx;
        const tip = s.weight !== null ? `${s.weight.toFixed(1)} kg` : 'Keine Messung';
        const dot = s.weight !== null
          ? `<circle cx="${cx}" cy="${yOf(s.weight)}" r="${isSel ? 5 : 3.8}" fill="#a855f7" stroke="#ffffff" stroke-width="${isSel ? 2 : 1.2}" />`
          : '';
        return `
          <g class="cursor-pointer"
            onmouseenter="dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)"
            onmouseleave="dashHideChartTip('dashTrendTip')"
            onclick="dashSelectTrendDay(${i}); dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)">
            <rect x="${cx - slotW / 2}" y="${padT}" width="${slotW}" height="${plotH + padB}" fill="transparent" />
            ${dot}
            <text x="${cx}" y="${H - 7}" text-anchor="middle" font-size="9.5" font-weight="${isSel ? '700' : '500'}" fill="currentColor"
              class="${isSel ? 'text-white' : 'text-zinc-400'}">${s.wd}</text>
          </g>`;
      }).join('');

      svgInner = `
        <defs>
          <linearGradient id="emberWeightArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#a855f7" stop-opacity="0.35" />
            <stop offset="100%" stop-color="#a855f7" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${gridSvg}
        ${areaPath ? `<path d="${areaPath}" fill="url(#emberWeightArea)" />` : ''}
        ${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="#c084fc" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />` : ''}
        ${dotsAndLabels}`;

      const sel = series[activeIdx];
      const delta = valid.length >= 2 ? (valid[valid.length - 1].weight - valid[0].weight) : 0;
      readoutHtml = `<span><strong class="text-white">${sel.wd} ${sel.dm}:</strong> ${sel.weight !== null ? `${sel.weight.toFixed(1)} kg` : 'Keine Messung'}</span>
        <span class="text-violet-300 font-semibold">${valid.length >= 2 ? `7T-Trend: ${delta > 0 ? '+' : ''}${delta.toFixed(1)} kg` : `${valid.length} Messung`}</span>`;
    }
  } else if (dashTrendMetric === 'activity') {
    hasData = series.some(s => s.activityKcal > 0 || s.workoutCount > 0);
    emptyIcon = 'activity';
    emptyTitle = 'Keine Workouts oder Aktivitäts-Kalorien in den letzten 7 Tagen';
    emptyBtn = `<button type="button" onclick="switchTab('sport')" class="px-3 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 text-xs font-semibold transition">Training starten</button>`;

    if (hasData) {
      const maxY = Math.max(400, Math.ceil(Math.max(...series.map(s => s.activityKcal)) / 100) * 100);
      const yOf = v => padT + plotH - (Math.max(0, v) / maxY) * plotH;
      const barW = Math.min(26, slotW * 0.56);

      const gridSvg = [0, Math.round(maxY / 2), maxY].map(v => {
        const y = yOf(v);
        return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" class="text-zinc-800/80" stroke-width="1" />
                <text x="${padL - 5}" y="${y + 3}" text-anchor="end" font-size="9" fill="currentColor" class="text-zinc-500">${v}</text>`;
      }).join('');

      const barsSvg = series.map((s, i) => {
        const cx = padL + slotW * (i + 0.5);
        const x = cx - barW / 2;
        const val = s.activityKcal > 0 ? s.activityKcal : (s.workoutCount > 0 ? 180 : 0);
        const y = yOf(val);
        const h = Math.max(val > 0 ? 3 : 0, padT + plotH - y);
        const isSel = i === activeIdx;
        const tip = `${s.activityKcal} kcal Aktivität · ${s.workoutCount} Workout(s)`;
        return `
          <g class="cursor-pointer"
            onmouseenter="dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)"
            onmouseleave="dashHideChartTip('dashTrendTip')"
            onclick="dashSelectTrendDay(${i}); dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)">
            <rect x="${cx - slotW / 2}" y="${padT}" width="${slotW}" height="${plotH + padB}" fill="transparent" />
            <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="5" fill="${val > 0 ? '#14b8a6' : '#27272a'}" opacity="${isSel ? '1' : '0.82'}"
              ${isSel ? 'stroke="#ffffff" stroke-width="1.2"' : ''} />
            ${s.workoutCount > 0 ? `<circle cx="${cx}" cy="${Math.max(padT + 4, y - 6)}" r="2.8" fill="#2dd4bf" />` : ''}
            <text x="${cx}" y="${H - 7}" text-anchor="middle" font-size="9.5" font-weight="${isSel ? '700' : '500'}" fill="currentColor"
              class="${isSel ? 'text-white' : 'text-zinc-400'}">${s.wd}</text>
          </g>`;
      }).join('');

      svgInner = `${gridSvg}${barsSvg}`;
      const sel = series[activeIdx];
      const weekSum = series.reduce((sum, x) => sum + x.activityKcal, 0);
      readoutHtml = `<span><strong class="text-white">${sel.wd} ${sel.dm}:</strong> +${sel.activityKcal} kcal (${sel.workoutCount}× Sport)</span>
        <span class="text-teal-300 font-semibold">7T: +${weekSum.toLocaleString('de-DE')} kcal</span>`;
    }
  } else if (dashTrendMetric === 'co2') {
    hasData = series.some(s => s.co2Kg > 0);
    emptyIcon = 'leaf';
    emptyTitle = 'Noch keine CO₂e-Verbrauchsdaten in den letzten 7 Tagen';
    emptyBtn = typeof co2OpenDashboardModal === 'function'
      ? `<button type="button" onclick="co2OpenDashboardModal()" class="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold transition">CO₂e-Dashboard öffnen</button>`
      : '';

    if (hasData) {
      const maxY = Math.max(4, Math.ceil(Math.max(...series.map(s => s.co2Kg)) * 1.2));
      const yOf = v => padT + plotH - (Math.max(0, v) / maxY) * plotH;
      const barW = Math.min(26, slotW * 0.56);

      const gridSvg = [0, maxY / 2, maxY].map(v => {
        const y = yOf(v);
        return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" class="text-zinc-800/80" stroke-width="1" />
                <text x="${padL - 5}" y="${y + 3}" text-anchor="end" font-size="9" fill="currentColor" class="text-zinc-500">${v.toFixed(1)}</text>`;
      }).join('');

      const barsSvg = series.map((s, i) => {
        const cx = padL + slotW * (i + 0.5);
        const x = cx - barW / 2;
        const y = yOf(s.co2Kg);
        const h = Math.max(s.co2Kg > 0 ? 3 : 0, padT + plotH - y);
        const isSel = i === activeIdx;
        const tip = `${s.co2Kg.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg CO₂e`;
        return `
          <g class="cursor-pointer"
            onmouseenter="dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)"
            onmouseleave="dashHideChartTip('dashTrendTip')"
            onclick="dashSelectTrendDay(${i}); dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)">
            <rect x="${cx - slotW / 2}" y="${padT}" width="${slotW}" height="${plotH + padB}" fill="transparent" />
            <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="5" fill="${s.co2Kg > 0 ? '#10b981' : '#27272a'}" opacity="${isSel ? '1' : '0.82'}"
              ${isSel ? 'stroke="#ffffff" stroke-width="1.2"' : ''} />
            <text x="${cx}" y="${H - 7}" text-anchor="middle" font-size="9.5" font-weight="${isSel ? '700' : '500'}" fill="currentColor"
              class="${isSel ? 'text-white' : 'text-zinc-400'}">${s.wd}</text>
          </g>`;
      }).join('');

      svgInner = `${gridSvg}${barsSvg}`;
      const sel = series[activeIdx];
      const weekSum = series.reduce((sum, x) => sum + x.co2Kg, 0);
      readoutHtml = `<span><strong class="text-white">${sel.wd} ${sel.dm}:</strong> ${sel.co2Kg.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg CO₂e</span>
        <span class="text-emerald-300 font-semibold">7T: ${weekSum.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg</span>`;
    }
  }

  return `
    <section id="sec-dash-trend" class="relative bg-card border border-border rounded-3xl p-4 space-y-3">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <h2 class="text-xs uppercase tracking-wider text-zinc-400 font-semibold">7-Tage-Verlauf</h2>
        <div class="flex items-center gap-1 flex-wrap">${pillHtml}</div>
      </div>

      <div id="dashTrendTip" class="hidden pointer-events-none absolute top-11 z-20 px-2.5 py-1.5 rounded-xl bg-zinc-950/95 border border-zinc-700 shadow-xl max-w-[220px] text-center"></div>

      ${hasData ? `
        <div class="w-full overflow-hidden">
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto select-none overflow-visible" role="img" aria-label="7-Tage-Verlaufsdiagramm">
            ${svgInner}
          </svg>
        </div>
        <div class="flex items-center justify-between gap-2 text-[11px] text-zinc-400 bg-zinc-900/60 border border-border rounded-xl px-3 py-1.5 flex-wrap">
          ${readoutHtml}
        </div>
      ` : `
        <div class="rounded-2xl bg-zinc-900/50 border border-border px-4 py-6 text-center space-y-2.5">
          <div class="w-10 h-10 rounded-2xl bg-zinc-800/80 text-zinc-400 flex items-center justify-center mx-auto">
            ${uiIcon(emptyIcon, 'w-5 h-5')}
          </div>
          <p class="text-xs text-zinc-400">${emptyTitle}</p>
          ${emptyBtn ? `<div>${emptyBtn}</div>` : ''}
        </div>
      `}
    </section>
  `;
}

// 4. Habit- & Routine-Wochenmatrix (7 Tage Heatmap)
function dashRenderHabitMatrixCard(endDateStr) {
  if (!isModuleEnabled('habits') || !isTileEnabled('habits')) return '';
  const dates = dashGet7DayDates(endDateStr || state.selectedDate);
  const cfg = typeof getHabitConfig === 'function' ? getHabitConfig() : { categories: {}, routineItems: {} };

  const rows = [];
  if (cfg.categories && cfg.categories.routine !== false) {
    [
      { id: 'sertraline', icon: '💊', label: 'Sertralin', kind: 'routine' },
      { id: 'creatine', icon: '💊', label: 'Kreatin', kind: 'routine' },
      { id: 'skincare', icon: '🧴', label: 'Skincare', kind: 'routine' },
      { id: 'shower', icon: '🚿', label: 'Duschen', kind: 'routine' }
    ].forEach(r => {
      if (cfg.routineItems && cfg.routineItems[r.id] !== false) rows.push(r);
    });
  }
  if (cfg.categories && cfg.categories.alcohol !== false) {
    rows.push({ id: 'alcohol', icon: '🍷', label: 'Alkohol-frei', kind: 'alcohol' });
  }
  if (cfg.categories && cfg.categories.nicotine !== false && typeof isNicotineHidden === 'function' && !isNicotineHidden()) {
    rows.push({ id: 'nicotine', icon: '🚭', label: 'Nikotin-frei', kind: 'nicotine' });
  }
  if (typeof getCustomHabits === 'function') {
    getCustomHabits(true).forEach(h => {
      rows.push({ id: h.id, icon: h.icon || '✓', label: h.name, kind: 'custom', habit: h });
    });
  }

  if (rows.length === 0) {
    return `
      <section id="sec-dash-habit-matrix" class="bg-card border border-border rounded-3xl p-4 space-y-2.5">
        <div class="flex items-center justify-between">
          <h2 class="text-xs uppercase tracking-wider text-zinc-400 font-semibold">Routinen &amp; Habits</h2>
          <button type="button" onclick="switchTab('habits')" class="text-xs text-amber-400 hover:text-amber-300 font-semibold">Einrichten →</button>
        </div>
        <p class="text-xs text-zinc-400">Keine aktiven Routinen oder Habits konfiguriert.</p>
      </section>
    `;
  }

  const evalCell = (row, dStr) => {
    const dayLog = state.logs ? state.logs[dStr] : null;
    if (row.kind === 'routine') {
      const v = typeof getRoutineValue === 'function' ? getRoutineValue(dayLog, row.id, dStr) : null;
      return v === true ? 'ok' : (v === false ? 'bad' : 'none');
    }
    if (row.kind === 'alcohol') {
      const v = typeof getAlcoholHabitValue === 'function' ? getAlcoholHabitValue(dayLog, dStr) : null;
      return v === 'clean' ? 'ok' : (v === 'consumed' ? 'bad' : 'none');
    }
    if (row.kind === 'nicotine') {
      const v = typeof getCombinedNicotineStatus === 'function' ? getCombinedNicotineStatus(dayLog) : null;
      return v === 'clean' ? 'ok' : (v === 'consumed' ? 'bad' : 'none');
    }
    if (row.kind === 'custom' && row.habit) {
      const v = typeof getCustomHabitValue === 'function' ? getCustomHabitValue(dayLog, row.habit, dStr) : null;
      if (row.habit.type === 'avoid') return v === 'clean' ? 'ok' : (v === 'consumed' ? 'bad' : 'none');
      return v === true ? 'ok' : (v === false ? 'bad' : 'none');
    }
    return 'none';
  };

  const dayHeaders = dates.map(d => {
    const { wd } = dashShortDayInfo(d);
    const isSel = d === (endDateStr || state.selectedDate);
    return `<div class="w-6 sm:w-7 text-center text-[10px] font-semibold ${isSel ? 'text-amber-400' : 'text-zinc-500'}">${wd}</div>`;
  }).join('');

  let todayOk = 0;
  const rowsHtml = rows.slice(0, 8).map(row => {
    const statuses = dates.map(d => evalCell(row, d));
    if (statuses[statuses.length - 1] === 'ok') todayOk++;
    let streak = 0;
    for (let i = statuses.length - 1; i >= 0; i--) {
      if (statuses[i] === 'ok') streak++;
      else break;
    }

    const cellsHtml = statuses.map((st, idx) => {
      const dStr = dates[idx];
      const { wd, dm } = dashShortDayInfo(dStr);
      const cls = st === 'ok'
        ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-400'
        : (st === 'bad'
          ? 'bg-rose-500/20 border-rose-500/45 text-rose-400'
          : 'bg-zinc-900/80 border-border text-zinc-600');
      const sym = st === 'ok' ? '✓' : (st === 'bad' ? '✕' : '·');
      const stLabel = st === 'ok' ? 'Erledigt' : (st === 'bad' ? 'Verpasst / Konsumiert' : 'Offen');
      const toggleCall = row.kind === 'routine'
        ? `toggleRoutine('${row.id}')`
        : (row.kind === 'alcohol' ? `cycleBadHabitDay('alcohol', '${dStr}')`
          : (row.kind === 'custom' ? `cycleCustomHabitDay('${row.id}', '${dStr}')` : `switchTab('habits')`));
      const onTap = idx === 6 && row.kind !== 'nicotine' ? toggleCall : `switchTab('habits')`;

      return `<button type="button" onclick="${onTap}"
        onmouseenter="dashShowChartTip('dashHabitTip', '${escapeHtmlAttr(row.label)} · ${wd} ${dm}', '${stLabel}', event)"
        onmouseleave="dashHideChartTip('dashHabitTip')"
        aria-label="${escapeHtmlAttr(row.label)} ${dm}: ${stLabel}"
        class="w-6 h-6 sm:w-7 sm:h-7 rounded-lg border text-[11px] font-bold flex items-center justify-center transition hover:brightness-125 ${cls}">${sym}</button>`;
    }).join('');

    return `
      <div class="flex items-center justify-between gap-2 py-1">
        <div class="flex items-center gap-1.5 min-w-0 flex-1">
          <span class="text-sm leading-none shrink-0">${row.icon}</span>
          <span class="text-xs font-medium text-zinc-200 truncate">${escapeHtmlAttr(row.label)}</span>
          ${streak >= 2 ? `<span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 shrink-0">🔥${streak}</span>` : ''}
        </div>
        <div class="flex items-center gap-1 shrink-0">${cellsHtml}</div>
      </div>
    `;
  }).join('');

  const todayPct = Math.round((todayOk / Math.max(1, Math.min(8, rows.length))) * 100);

  return `
    <section id="sec-dash-habit-matrix" class="relative bg-card border border-border rounded-3xl p-4 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <h2 class="text-xs uppercase tracking-wider text-zinc-400 font-semibold">Routinen &amp; Habits (7T)</h2>
          <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full ${todayPct >= 75 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-300'}">${todayOk}/${Math.min(8, rows.length)} heute</span>
        </div>
        <button type="button" onclick="switchTab('habits')" class="text-xs text-amber-400 hover:text-amber-300 font-semibold transition">Wochenmatrix →</button>
      </div>

      <div id="dashHabitTip" class="hidden pointer-events-none absolute top-10 z-20 px-2.5 py-1.5 rounded-xl bg-zinc-950/95 border border-zinc-700 shadow-xl max-w-[220px] text-center"></div>

      <div class="flex items-center justify-end gap-1 pr-0.5">${dayHeaders}</div>
      <div class="divide-y divide-border/60">${rowsHtml}</div>
    </section>
  `;
}
