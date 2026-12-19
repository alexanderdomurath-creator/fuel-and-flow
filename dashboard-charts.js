// ---------- DASHBOARD VISUALISIERUNGEN & CHARTS (ZERO-BUILD INLINE SVG) ----------
// Kompaktes Mobile-First-Layout ohne Scrollen auf dem Smartphone:
// Hero-Energie-&-Makro-Ring, farbige KPI-Karten (Aktivität, CO₂e, Habits)
// sowie umstellbare 7-Tage-Visualisierung (Kalorien, Gewicht, Aktivität, CO₂e, Habits-Matrix).

let dashTrendMetric = 'calories'; // 'calories' | 'weight' | 'activity' | 'co2' | 'habits'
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

// Kompakte Tooltip-Steuerung (Hover & Tap)
function dashShowChartTip(containerId, title, detailHtml, evt) {
  const box = document.getElementById(containerId);
  if (!box) return;
  box.innerHTML = `<div class="font-semibold text-white text-[11px] leading-tight">${title}</div><div class="text-[10px] text-zinc-300 mt-0.5 leading-snug">${detailHtml}</div>`;
  box.classList.remove('hidden');
  if (evt && box.parentElement) {
    const parentRect = box.parentElement.getBoundingClientRect();
    const clientX = evt.touches && evt.touches[0] ? evt.touches[0].clientX : evt.clientX;
    if (typeof clientX === 'number' && parentRect.width > 0) {
      const relX = clientX - parentRect.left;
      const pct = Math.max(15, Math.min(85, Math.round((relX / parentRect.width) * 100)));
      box.style.left = `${pct}%`;
      box.style.transform = 'translateX(-50%)';
    }
  }
}

function dashHideChartTip(containerId) {
  const box = document.getElementById(containerId);
  if (box) box.classList.add('hidden');
}

// Tageswechsel direkt aus der Energie-&-Makros-Karte (ohne Bilanz-Navigation auszulösen)
function dashStepCalorieCardDate(offsetDays, ev) {
  if (ev) {
    ev.preventDefault();
    ev.stopPropagation();
  }
  const current = (typeof state !== 'undefined' && state && state.selectedDate)
    ? state.selectedDate
    : (typeof getTodayStr === 'function' ? getTodayStr() : '');
  if (offsetDays > 0 && typeof getTodayStr === 'function' && current >= getTodayStr()) {
    return;
  }
  if (typeof changeSelectedDate === 'function') {
    changeSelectedDate(offsetDays);
  }
}

function dashFormatCardDateLabel(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return 'Heute';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const isEs = typeof appLang !== 'undefined' && appLang === 'es';
  const wd = (isEs ? ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] : ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'])[dt.getDay()];
  const shortDate = `${wd}, ${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.`;
  const baseLabel = typeof formatDisplayDate === 'function' ? formatDisplayDate(dateStr) : dateStr;
  const todayStr = typeof getTodayStr === 'function' ? getTodayStr() : '';
  const yestStr = typeof getPastDateStr === 'function' ? getPastDateStr(1) : '';
  if (dateStr === todayStr || dateStr === yestStr) {
    return `${baseLabel} · ${shortDate}`;
  }
  const curYear = new Date().getFullYear();
  return y !== curYear ? `${shortDate}${String(y).slice(-2)}` : shortDate;
}

// 1. Kompakte Energy & Macro Budget Rail (Bullet-/Ledger-Chart mit einheitlicher 0–100%-Achse)
function dashFormatHcSyncTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
}

function dashRenderCalorieMacroVisualCard(ctx) {
  const { dateStr, eatenKcal, effectiveCalorieGoal, totals, dynTarget } = ctx;
  const activeDateStr = dateStr || (typeof state !== 'undefined' && state && state.selectedDate) || (typeof getTodayStr === 'function' ? getTodayStr() : '');
  const todayStr = typeof getTodayStr === 'function' ? getTodayStr() : '';
  const canGoNext = !todayStr || activeDateStr < todayStr;
  const dateLabel = dashFormatCardDateLabel(activeDateStr);

  const hasHealth = !!(dynTarget && (dynTarget.hasHealthCalories === true || (dynTarget.hasHealthCalories === undefined && effectiveCalorieGoal > 0)));
  const baseGoal = (dynTarget && dynTarget.baseGoal > 0)
    ? Math.round(dynTarget.baseGoal)
    : (effectiveCalorieGoal > 0 ? Math.round(effectiveCalorieGoal) : 2000);
  const extendedGoal = (hasHealth && dynTarget && dynTarget.extendedGoal > 0)
    ? Math.round(dynTarget.extendedGoal)
    : (effectiveCalorieGoal > 0 ? Math.round(effectiveCalorieGoal) : baseGoal);
  const targetGoal = hasHealth ? extendedGoal : baseGoal;

  const rawActiveKcal = dynTarget ? Math.round(dynTarget.sportBonus || 0) : 0;
  const activeFactor = dynTarget && typeof dynTarget.activeFactor === 'number' ? dynTarget.activeFactor : 1;
  const effectiveActiveKcal = dynTarget && dynTarget.effectiveActiveKcal != null
    ? Math.round(dynTarget.effectiveActiveKcal)
    : Math.round(rawActiveKcal * activeFactor);

  const kcalDiff = eatenKcal - targetGoal;
  const isOverKcal = targetGoal > 0 && kcalDiff > 0;
  const remainingKcal = targetGoal - eatenKcal;
  const rawKcalPct = targetGoal > 0 ? Math.round((eatenKcal / targetGoal) * 100) : 0;
  const hitGoal = eatenKcal > 0 && !isOverKcal && rawKcalPct >= 90;

  const expectedBurn = (hasHealth && typeof getExpectedCalorieBurn === 'function')
    ? getExpectedCalorieBurn(dateStr, dynTarget)
    : null;

  // Gemeinsame horizontale Achse: 100%-Ziel-Tick liegt fix bei 88% (12% Überlaufzone rechts)
  const TICK_POS = 88;
  const energyFillRaw = targetGoal > 0 ? (eatenKcal / targetGoal) * TICK_POS : 0;
  const energyFillNormal = Math.min(TICK_POS, Math.max(0, energyFillRaw));
  const energyFillOver = isOverKcal ? Math.min(100 - TICK_POS, Math.max(1.5, energyFillRaw - TICK_POS)) : 0;

  const hasExtendedBuffer = hasHealth && effectiveActiveKcal > 0 && baseGoal > 0 && extendedGoal > baseGoal;
  const baseTickPct = hasExtendedBuffer
    ? Math.max(12, Math.min(TICK_POS - 3, Math.round((baseGoal / extendedGoal) * TICK_POS * 10) / 10))
    : TICK_POS;
  const activeBufferWidth = hasExtendedBuffer ? Math.max(0, TICK_POS - baseTickPct) : 0;

  const expectedDotPct = (hasHealth && expectedBurn && expectedBurn.hasHealthCalories && targetGoal > 0)
    ? Math.max(2, Math.min(98, Math.round((expectedBurn.expectedTotal / targetGoal) * TICK_POS * 10) / 10))
    : null;

  const energyFillCls = isOverKcal
    ? 'bg-amber-400'
    : (hitGoal ? 'bg-emerald-400' : 'bg-amber-400');
  const cardBorderCls = isOverKcal ? 'border-rose-500/35' : 'border-border';

  const heroDeltaHtml = isOverKcal
    ? `<span class="text-2xl sm:text-[26px] font-extrabold tabular-nums text-rose-400 leading-none tracking-tight">−${Math.abs(remainingKcal).toLocaleString('de-DE')}</span><span class="text-xs font-semibold text-rose-400 ml-1">kcal drüber</span>`
    : (remainingKcal === 0
      ? `<span class="text-2xl sm:text-[26px] font-extrabold tabular-nums text-emerald-400 leading-none tracking-tight">0</span><span class="text-xs font-semibold text-emerald-400 ml-1">kcal · Ziel erreicht</span>`
      : `<span class="text-2xl sm:text-[26px] font-extrabold tabular-nums text-white leading-none tracking-tight">${remainingKcal.toLocaleString('de-DE')}</span><span class="text-xs font-medium text-zinc-400 ml-1">kcal übrig</span>`);

  // Makros auf derselben 0–100%-Achse (100%-Tick bei TICK_POS = 88%)
  const pGoal = Number(state.proteinGoal) > 0 ? Number(state.proteinGoal) : 0;
  const cGoal = Number(state.carbsGoal) > 0 ? Number(state.carbsGoal) : 0;
  const fGoal = Number(state.fatGoal) > 0 ? Number(state.fatGoal) : 0;

  const pGrams = Math.max(0, Math.round(Number(totals.p) || 0));
  const cGrams = Math.max(0, Math.round(Number(totals.c) || 0));
  const fGrams = Math.max(0, Math.round(Number(totals.f) || 0));

  const buildMacroRow = (label, grams, goal, normalBarCls, overBarCls, hitBarCls, dotCls, isProtein) => {
    const isHit = isProtein && goal > 0 && grams >= goal;
    const isOver = !isProtein && goal > 0 && grams > goal;
    const rawPos = goal > 0 ? (grams / goal) * TICK_POS : 0;
    const normalW = Math.min(TICK_POS, Math.max(0, rawPos));
    const overW = isOver ? Math.min(100 - TICK_POS, Math.max(1.5, rawPos - TICK_POS)) : 0;
    const diff = goal > 0 ? goal - grams : 0;
    const restText = goal <= 0
      ? '—'
      : (diff < 0
        ? `<span class="${isProtein ? 'text-emerald-400' : 'text-rose-400'} font-semibold">+${Math.abs(diff)}</span>`
        : (diff === 0
          ? `<span class="text-emerald-400 font-semibold">✓</span>`
          : `<span class="text-zinc-400">${diff} offen</span>`));

    return {
      label,
      grams,
      goal,
      normalW: normalW.toFixed(1),
      overW: overW.toFixed(1),
      barCls: isHit ? hitBarCls : normalBarCls,
      overBarCls,
      dotCls,
      restText
    };
  };

  const macroRows = [
    buildMacroRow('Protein', pGrams, pGoal, 'ember-macro-bar-protein', 'ember-macro-bar-over', 'ember-macro-bar-protein-hit', 'bg-sky-400', true),
    buildMacroRow('Kohlenhydrate', cGrams, cGoal, 'ember-macro-bar-carbs', 'ember-macro-bar-over', 'ember-macro-bar-carbs', 'bg-amber-400', false),
    buildMacroRow('Fett', fGrams, fGoal, 'ember-macro-bar-fat', 'ember-macro-bar-over', 'ember-macro-bar-fat', 'bg-violet-400', false)
  ];

  // Genau eine kompakte Health-Connect-Referenz-Spur / Pill
  const stepsVal = dynTarget && dynTarget.steps != null ? Number(dynTarget.steps) : null;
  const weightVal = dynTarget && dynTarget.weightKg > 0 ? Number(dynTarget.weightKg) : null;
  const lastSyncIso = (dynTarget && dynTarget.hcUpdatedAt) || (typeof _hcLastSuccessAt !== 'undefined' ? _hcLastSuccessAt : null);
  const syncTimeStr = dashFormatHcSyncTime(lastSyncIso);
  const isStale = !!(dynTarget && dynTarget.isStaleHc);

  const hcParts = [];
  if (hasHealth) {
    if (rawActiveKcal > 0) {
      hcParts.push(activeFactor < 1
        ? `Aktiv +${effectiveActiveKcal.toLocaleString('de-DE')} <span class="text-zinc-500">(${Math.round(activeFactor * 100)}%)</span>`
        : `Aktiv +${rawActiveKcal.toLocaleString('de-DE')} kcal`);
    } else {
      hcParts.push(`Basis ${baseGoal.toLocaleString('de-DE')} kcal`);
    }
    if (stepsVal != null && stepsVal > 0) hcParts.push(`${stepsVal.toLocaleString('de-DE')} Schr.`);
    if (weightVal != null) hcParts.push(`${weightVal.toFixed(1).replace('.', ',')} kg`);
    if (syncTimeStr) hcParts.push(isStale ? `Sync ${syncTimeStr} (alt)` : `Sync ${syncTimeStr}`);
  } else {
    hcParts.push('HC ausstehend · Basis-Ziel');
    if (weightVal != null) hcParts.push(`${weightVal.toFixed(1).replace('.', ',')} kg`);
    if (syncTimeStr) hcParts.push(`Letzter Sync ${syncTimeStr}`);
  }

  const hcDotCls = hasHealth ? (isStale ? 'bg-amber-400' : 'bg-emerald-400') : 'bg-zinc-500';
  const hcPillHtml = `
    <div class="flex items-center justify-between gap-2 rounded-xl bg-zinc-900/70 border border-border/80 px-2.5 py-1.5 text-[11px] tabular-nums"
      onclick="event.stopPropagation()" onkeydown="event.stopPropagation()">
      <button type="button"
        onclick="event.stopPropagation(); if(typeof openCalorieInfoModal==='function')openCalorieInfoModal();"
        title="Health-Connect-Breakdown &amp; Aktivitätsfaktor anpassen"
        class="flex items-center gap-1.5 min-w-0 flex-1 text-left text-zinc-300 hover:text-white transition leading-snug">
        <span class="w-1.5 h-1.5 rounded-full ${hcDotCls} shrink-0" aria-hidden="true"></span>
        <span class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">${hcParts.map((p, idx) => idx === 0 ? `<span>${p}</span>` : `<span class="text-zinc-600">·</span><span>${p}</span>`).join('')}</span>
        <span class="text-zinc-500 shrink-0 text-[10px]">▾</span>
      </button>
      <button type="button"
        onclick="event.stopPropagation(); if(typeof syncHealthMetricsFromCloud==='function')syncHealthMetricsFromCloud({ dateStr: '${activeDateStr}', force: true });"
        title="Google Health aktualisieren"
        aria-label="Google Health aktualisieren"
        class="shrink-0 px-1.5 py-0.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-amber-300 text-[11px] font-semibold transition">
        ↻
      </button>
    </div>`;

  const dateNavHtml = `
    <div class="inline-flex items-center rounded-full bg-zinc-900/80 border border-border p-0.5 min-w-0 max-w-full"
      onclick="event.stopPropagation()" onkeydown="event.stopPropagation()">
      <button type="button"
        onclick="dashStepCalorieCardDate(-1, event)"
        onkeydown="event.stopPropagation()"
        title="Vorheriger Tag"
        aria-label="Vorheriger Tag"
        class="w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 active:scale-95 transition touch-manipulation">
        <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.5 5.5 8 10 12.5"/></svg>
      </button>
      <span class="px-1 text-[11px] font-semibold text-zinc-200 whitespace-nowrap truncate select-none">${escapeHtmlAttr(dateLabel)}</span>
      <button type="button"
        ${canGoNext ? '' : 'disabled aria-disabled="true"'}
        onclick="dashStepCalorieCardDate(1, event)"
        onkeydown="event.stopPropagation()"
        title="${canGoNext ? 'Nächster Tag' : 'Zukunftstage deaktiviert'}"
        aria-label="Nächster Tag"
        class="w-6 h-6 shrink-0 rounded-full flex items-center justify-center transition touch-manipulation ${canGoNext ? 'text-zinc-400 hover:text-white hover:bg-zinc-800 active:scale-95' : 'text-zinc-600 opacity-40 cursor-not-allowed'}">
        <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>
      </button>
    </div>`;

  return `
    <section id="sec-dash-cal-ring" role="button" tabindex="0"
      onclick="openDashboardSection('bilanz')"
      onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openDashboardSection('bilanz');}"
      aria-label="Energie &amp; Makros · Tagesbilanz öffnen"
      class="relative bg-card border ${cardBorderCls} rounded-2xl p-3 sm:p-3.5 space-y-3 cursor-pointer hover:bg-cardHover active:scale-[0.99] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60 overflow-hidden">
      <div class="flex items-center justify-between gap-1.5 min-w-0">
        ${dateNavHtml}
        <div class="flex items-center gap-1.5 shrink-0">
          ${eatenKcal === 0 ? `<button type="button" onclick="event.stopPropagation(); openQuickLogModal()" onkeydown="event.stopPropagation()" class="px-2 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-[11px] font-semibold whitespace-nowrap transition">+ Meal</button>` : ''}
          <span class="text-[11px] text-amber-400 font-semibold whitespace-nowrap">Bilanz ›</span>
        </div>
      </div>

      <!-- Hero Energie-Schiene (Budget Rail) -->
      <div class="space-y-1.5">
        <div class="flex items-baseline justify-between gap-2 flex-wrap">
          <div class="flex items-baseline flex-wrap min-w-0">${heroDeltaHtml}</div>
          <div class="text-xs font-semibold tabular-nums text-zinc-300 whitespace-nowrap">
            ${eatenKcal.toLocaleString('de-DE')} <span class="font-normal text-zinc-500">/ ${targetGoal.toLocaleString('de-DE')} kcal</span>
          </div>
        </div>

        <div class="ember-rail-track h-3" role="img" aria-label="Energie ${rawKcalPct} Prozent des Tagesrahmens">
          ${hasExtendedBuffer ? `<div class="absolute top-0 bottom-0 bg-teal-400/20 rounded-r-full pointer-events-none" style="left:${baseTickPct}%;width:${activeBufferWidth.toFixed(1)}%"></div>` : ''}
          <div class="absolute top-0 bottom-0 left-0 rounded-l-full ${energyFillCls} transition-all duration-500 ease-out ${energyFillOver <= 0 ? 'rounded-r-full' : ''}" style="width:${energyFillNormal.toFixed(1)}%"></div>
          ${energyFillOver > 0 ? `<div class="absolute top-0 bottom-0 bg-rose-500 rounded-r-full transition-all duration-500 ease-out" style="left:${TICK_POS}%;width:${energyFillOver.toFixed(1)}%"></div>` : ''}
          ${hasExtendedBuffer ? `<div class="ember-rail-tick ember-rail-tick-base" style="left:${baseTickPct}%" title="Basis ${baseGoal.toLocaleString('de-DE')} kcal"></div>` : ''}
          <div class="ember-rail-tick" style="left:${TICK_POS}%" title="Tagesrahmen ${targetGoal.toLocaleString('de-DE')} kcal"></div>
          ${expectedDotPct != null ? `<div class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-sky-400 ring-2 ring-zinc-950 pointer-events-none z-10" style="left:${expectedDotPct}%" title="Tageskurve ${expectedBurn.expectedTotal.toLocaleString('de-DE')} kcal"></div>` : ''}
        </div>

        <div class="flex items-center justify-between text-[10px] text-zinc-500 tabular-nums">
          <span>${rawKcalPct}%</span>
          <span>${hasExtendedBuffer ? `Basis ${baseGoal.toLocaleString('de-DE')} + Aktiv ${effectiveActiveKcal.toLocaleString('de-DE')}` : `Ziel ${targetGoal.toLocaleString('de-DE')} kcal`}</span>
        </div>
      </div>

      <!-- Makro-Schienen auf derselben 0–100%-Achse -->
      <div class="space-y-2 pt-2 border-t border-border/70">
        ${macroRows.map(m => `
          <div class="space-y-1">
            <div class="flex items-baseline justify-between gap-2 text-xs tabular-nums">
              <span class="inline-flex items-center gap-1.5 font-medium text-zinc-200 whitespace-nowrap shrink-0">
                <span class="w-1.5 h-1.5 rounded-full ${m.dotCls} shrink-0" aria-hidden="true"></span>
                <span>${m.label}</span>
              </span>
              <span class="inline-flex items-baseline gap-1.5 whitespace-nowrap">
                <span class="font-semibold text-white">${m.grams}<span class="font-normal text-zinc-500">/${m.goal > 0 ? `${m.goal}g` : '—'}</span></span>
                <span class="text-[11px]">${m.restText}</span>
              </span>
            </div>
            <div class="ember-rail-track h-[7px]">
              <div class="absolute top-0 bottom-0 left-0 rounded-l-full ${m.barCls} transition-all duration-500 ease-out ${Number(m.overW) <= 0 ? 'rounded-r-full' : ''}" style="width:${m.normalW}%"></div>
              ${Number(m.overW) > 0 ? `<div class="absolute top-0 bottom-0 ${m.overBarCls} rounded-r-full transition-all duration-500 ease-out" style="left:${TICK_POS}%;width:${m.overW}%"></div>` : ''}
              <div class="ember-rail-tick" style="left:${TICK_POS}%"></div>
            </div>
          </div>
        `).join('')}
      </div>

      ${hcPillHtml}
    </section>
  `;
}

// 2. Kompakte ruhige KPI-Karten (Aktivität, CO₂e, Habits) mit einheitlichen Borders
function dashRenderHeroKpis(ctx) {
  const { dynTarget, ws, todayWorkout, co2WeekKg, co2TodayKg, dateStr } = ctx;
  const cards = [];

  if (isTileEnabled('sport')) {
    const sportBonus = dynTarget ? Math.round(dynTarget.sportBonus || 0) : 0;
    const weekPct = ws && ws.goal > 0 ? Math.min(100, Math.round((ws.doneThisWeek / ws.goal) * 100)) : 0;
    cards.push(`
      <button type="button" onclick="switchTab('sport')"
        class="ember-kpi-card text-left rounded-2xl bg-card hover:bg-cardHover border border-border p-3 space-y-1.5 active:scale-[0.98] transition">
        <div class="flex items-center justify-between gap-1.5">
          <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-400 min-w-0">
            ${uiIcon('activity', 'w-3.5 h-3.5 text-teal-400 shrink-0')}
            <span class="whitespace-nowrap">Aktivität</span>
          </span>
          <span class="text-[11px] font-semibold tabular-nums text-teal-400 shrink-0">${ws ? `${ws.doneThisWeek}/${ws.goal}` : '—'}</span>
        </div>
        <div class="text-base font-bold tabular-nums text-white leading-tight truncate">${sportBonus > 0 ? `+${sportBonus} kcal` : (todayWorkout ? `✓ ${escapeHtmlAttr(todayWorkout.title || 'Aktiv')}` : '0 kcal')}</div>
        <div class="w-full h-1 bg-zinc-800/80 rounded-full overflow-hidden">
          <div class="h-full rounded-full bg-teal-400" style="width:${weekPct}%"></div>
        </div>
      </button>
    `);
  }

  if (isModuleEnabled('co2') || co2WeekKg > 0) {
    const co2Click = typeof co2OpenDashboardModal === 'function' ? 'co2OpenDashboardModal()' : "dashSetTrendMetric('co2')";
    const co2Str = co2WeekKg > 0
      ? co2WeekKg.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
      : '0,0';
    cards.push(`
      <button type="button" onclick="${co2Click}"
        class="ember-kpi-card text-left rounded-2xl bg-card hover:bg-cardHover border border-border p-3 space-y-1.5 active:scale-[0.98] transition">
        <div class="flex items-center justify-between gap-1.5">
          <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-400 min-w-0">
            ${uiIcon('leaf', 'w-3.5 h-3.5 text-emerald-400 shrink-0')}
            <span class="whitespace-nowrap">CO₂e</span>
          </span>
          <span class="text-[11px] font-semibold tabular-nums text-zinc-500 shrink-0">7T</span>
        </div>
        <div class="text-base font-bold tabular-nums text-white leading-tight truncate">${co2Str} <span class="text-xs font-normal text-zinc-400">kg</span></div>
        <div class="text-[11px] tabular-nums text-zinc-400 truncate">${co2TodayKg > 0 ? `Heute: ${co2TodayKg.toLocaleString('de-DE', { maximumFractionDigits: 1 })} kg` : 'Verbrauchsbilanz'}</div>
      </button>
    `);
  }

  let habitsTileHtml = '';
  if (isModuleEnabled('habits') && isTileEnabled('habits')) {
    const log = typeof ensureDayLog === 'function' ? ensureDayLog(dateStr) : (state.logs[dateStr] || {});
    if (typeof renderDashboardHabitsTile === 'function') {
      habitsTileHtml = renderDashboardHabitsTile(log, dateStr, 'col-span-full');
    }
  }

  if (cards.length === 0 && !habitsTileHtml) return '';
  const cols = cards.length >= 2 ? 'grid-cols-2' : 'grid-cols-1';
  return `<section id="sec-dash-hero-kpis" class="grid ${cols} gap-2">${cards.join('')}${habitsTileHtml}</section>`;
}

// 3. Kompakte 7-Tage-Visualisierung (Kalorien, Gewicht, Aktivität, CO₂e, Habits-Matrix)
function dashSetTrendMetric(metric) {
  if (!['calories', 'weight', 'activity', 'co2', 'habits'].includes(metric)) return;
  dashTrendMetric = metric;
  const host = document.getElementById('sec-dash-trend');
  if (host) {
    host.outerHTML = dashRenderSevenDayTrendCard(state.selectedDate);
  } else if (typeof openDashboardSection === 'function') {
    openDashboardSection('bilanz', 'sec-dash-trend');
  } else if (typeof render === 'function') {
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

function dashRenderHabitMatrixInner(endDateStr) {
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
    return `<div class="py-3 text-center text-xs text-zinc-400">Keine aktiven Habits konfiguriert. <button type="button" onclick="switchTab('habits')" class="text-amber-400 font-semibold ml-1">Einrichten →</button></div>`;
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
    return `<div class="w-5 sm:w-6 text-center text-[9px] font-semibold ${isSel ? 'text-amber-400' : 'text-zinc-500'}">${wd}</div>`;
  }).join('');

  let todayOk = 0;
  const visibleRows = rows.slice(0, 5);
  const rowsHtml = visibleRows.map(row => {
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
      const stLabel = st === 'ok' ? 'Erledigt' : (st === 'bad' ? 'Verpasst' : 'Offen');
      const toggleCall = row.kind === 'routine'
        ? `toggleRoutine('${row.id}')`
        : (row.kind === 'alcohol' ? `cycleBadHabitDay('alcohol', '${dStr}')`
          : (row.kind === 'custom' ? `cycleCustomHabitDay('${row.id}', '${dStr}')` : `switchTab('habits')`));
      const onTap = idx === 6 && row.kind !== 'nicotine' ? toggleCall : `switchTab('habits')`;
      return `<button type="button" onclick="${onTap}"
        onmouseenter="dashShowChartTip('dashTrendTip', '${escapeHtmlAttr(row.label)} · ${wd} ${dm}', '${stLabel}', event)"
        onmouseleave="dashHideChartTip('dashTrendTip')"
        class="w-5 h-5 sm:w-6 sm:h-6 rounded-md border text-[10px] font-bold flex items-center justify-center transition ${cls}">${sym}</button>`;
    }).join('');

    return `
      <div class="flex items-center justify-between gap-2 py-0.5">
        <div class="flex items-center gap-1 min-w-0 flex-1">
          <span class="text-xs leading-none shrink-0">${row.icon}</span>
          <span class="text-[11px] font-medium text-zinc-200 truncate">${escapeHtmlAttr(row.label)}</span>
          ${streak >= 2 ? `<span class="text-[9px] font-semibold px-1 rounded-full bg-amber-500/15 text-amber-300 shrink-0">🔥${streak}</span>` : ''}
        </div>
        <div class="flex items-center gap-1 shrink-0">${cellsHtml}</div>
      </div>`;
  }).join('');

  return `
    <div id="sec-dash-habit-matrix" class="space-y-1">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[10px] text-zinc-400">${todayOk}/${visibleRows.length} heute erledigt</span>
        <div class="flex items-center gap-1">${dayHeaders}</div>
      </div>
      <div class="divide-y divide-border/50">${rowsHtml}</div>
      <div class="flex justify-end pt-0.5">
        <button type="button" onclick="switchTab('habits')" class="text-[10px] text-amber-400 hover:text-amber-300 font-semibold">Alle Habits (${rows.length}) →</button>
      </div>
    </div>
  `;
}

function dashRenderHabitMatrixCard(endDateStr) {
  return `<section id="sec-dash-habit-matrix-wrap" class="bg-card border border-border rounded-2xl p-3">${dashRenderHabitMatrixInner(endDateStr)}</section>`;
}

function dashRenderSevenDayTrendCard(endDateStr) {
  const dates = dashGet7DayDates(endDateStr || state.selectedDate);
  const pills = [
    { id: 'calories', label: 'Kcal', activeCls: 'bg-amber-500/20 border-amber-500/50 text-amber-300' },
    { id: 'weight', label: 'Gewicht', activeCls: 'bg-violet-500/20 border-violet-500/50 text-violet-300' },
    { id: 'activity', label: 'Aktivität', activeCls: 'bg-teal-500/20 border-teal-500/50 text-teal-300' },
    { id: 'co2', label: 'CO₂e', activeCls: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' },
    ...(isModuleEnabled('habits') ? [{ id: 'habits', label: 'Habits', activeCls: 'bg-amber-500/20 border-amber-500/50 text-amber-300' }] : [])
  ];

  const pillHtml = pills.map(p => {
    const active = dashTrendMetric === p.id;
    const cls = active ? p.activeCls : 'bg-zinc-900/80 border-border text-zinc-400 hover:text-zinc-200';
    return `<button type="button" onclick="dashSetTrendMetric('${p.id}')" class="px-2 py-0.5 rounded-full border text-[10px] font-semibold transition ${cls}">${p.label}</button>`;
  }).join('');

  if (dashTrendMetric === 'habits') {
    return `
      <section id="sec-dash-trend" class="relative bg-card border border-border rounded-2xl p-3 space-y-2">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <h2 class="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">7-Tage-Verlauf</h2>
          <div class="flex items-center gap-1 flex-wrap">${pillHtml}</div>
        </div>
        <div id="dashTrendTip" class="hidden pointer-events-none absolute top-9 z-20 px-2.5 py-1.5 rounded-xl bg-zinc-950/95 border border-zinc-700 shadow-xl max-w-[220px] text-center"></div>
        ${dashRenderHabitMatrixInner(endDateStr)}
      </section>
    `;
  }

  const W = 360, H = 104;
  const padL = 34, padR = 10, padT = 10, padB = 18;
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
    const p = Math.round(entries.reduce((s, e) => s + (Number(e.p) || 0), 0));
    const c = Math.round(entries.reduce((s, e) => s + (Number(e.c) || 0), 0));
    const f = Math.round(entries.reduce((s, e) => s + (Number(e.f) || 0), 0));
    const dyn = typeof getDynamicCalorieTarget === 'function' ? getDynamicCalorieTarget(d) : { hasHealthCalories: false, total: 0, sportBonus: 0 };
    const hm = typeof getHealthMetricsForDate === 'function' ? getHealthMetricsForDate(d) : null;
    const wEntry = Array.isArray(state.weightHistory) ? state.weightHistory.find(w => w && w.date === d) : null;
    const weight = wEntry && wEntry.weight != null ? Number(wEntry.weight) : (hm && hm.weight_kg != null ? Number(hm.weight_kg) : null);
    const workoutsDay = (typeof getWorkouts === 'function' ? getWorkouts() : (state.workouts || [])).filter(w => w && w.date === d);
    const hasHealth = !!(dyn && (dyn.hasHealthCalories === true || (dyn.hasHealthCalories === undefined && Number(dyn.total) > 0)));
    const activityKcal = hasHealth ? Math.round(dyn.sportBonus || 0) : 0;
    const expectedBurnDay = (hasHealth && typeof getExpectedCalorieBurn === 'function')
      ? getExpectedCalorieBurn(d, dyn)
      : null;
    const expectedKcal = expectedBurnDay && expectedBurnDay.hasHealthCalories ? expectedBurnDay.expectedTotal : 0;
    const co2Kg = co2Map ? Math.round((co2Map[d] || 0) * 100) / 100 : 0;
    return { dateStr: d, idx, wd: info.wd, dm: info.dm, kcal, p, c, f, hasHealth, goal: hasHealth ? dyn.total : 0, expectedKcal, weight, activityKcal, workoutCount: workoutsDay.length, co2Kg };
  });

  if (dashTrendMetric === 'calories') {
    hasData = series.some(s => s.kcal > 0);
    emptyIcon = 'flame';
    emptyTitle = 'Keine Kalorien-Einträge in den letzten 7 Tagen';
    emptyBtn = `<button type="button" onclick="openQuickLogModal()" class="px-2.5 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[11px] font-semibold transition">+ Mahlzeit erfassen</button>`;

    if (hasData) {
      const maxY = Math.ceil(Math.max(2400, ...series.map(s => Math.max(s.kcal, s.goal, s.expectedKcal || 0))) / 400) * 400;
      const yOf = v => padT + plotH - (Math.max(0, v) / maxY) * plotH;
      const healthGoals = series.filter(x => x.hasHealth && x.goal > 0);
      const avgGoal = healthGoals.length ? Math.round(healthGoals.reduce((s, x) => s + x.goal, 0) / healthGoals.length) : 0;
      const goalY = yOf(avgGoal);
      const barW = Math.min(24, slotW * 0.54);

      const gridSvg = [0, Math.round(maxY / 2), maxY].map(v => {
        const y = yOf(v);
        return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" class="text-zinc-800/80" stroke-width="1" />
                <text x="${padL - 5}" y="${y + 3}" text-anchor="end" font-size="8.5" fill="currentColor" class="text-zinc-500">${v}</text>`;
      }).join('');

      const clipDefs = [];
      const barsSvg = series.map((s, i) => {
        const cx = padL + slotW * (i + 0.5);
        const x = cx - barW / 2;
        const y = yOf(s.kcal);
        const baseY = padT + plotH;
        const h = Math.max(s.kcal > 0 ? 3 : 0, baseY - y);
        const isSel = i === activeIdx;
        const barOp = isSel ? '1' : '0.84';

        const pKcal = s.p * 4;
        const cKcal = s.c * 4;
        const fKcal = s.f * 9;
        const macroKcalSum = pKcal + cKcal + fKcal;

        let barContent = '';
        if (s.kcal > 0) {
          if (macroKcalSum > 0) {
            const clipId = `dashTrendCalClip-${i}`;
            clipDefs.push(`<clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" /></clipPath>`);
            const pH = h * (pKcal / macroKcalSum);
            const cH = h * (cKcal / macroKcalSum);
            const fH = Math.max(0, h - pH - cH);
            const pY = baseY - pH;
            const cY = pY - cH;
            const fY = y;
            barContent = `
              <g clip-path="url(#${clipId})" opacity="${barOp}">
                ${pH > 0 ? `<rect x="${x}" y="${pY}" width="${barW}" height="${pH + 0.4}" fill="#34C786" />` : ''}
                ${cH > 0 ? `<rect x="${x}" y="${cY}" width="${barW}" height="${cH + 0.4}" fill="#FBBF24" />` : ''}
                ${fH > 0 ? `<rect x="${x}" y="${fY}" width="${barW}" height="${fH + 0.4}" fill="#D08A54" />` : ''}
              </g>`;
          } else {
            barContent = `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="#F59E0B" opacity="${barOp}" />`;
          }
        }

        const goalTxt = s.hasHealth && s.goal > 0 ? `${s.goal.toLocaleString('de-DE')} kcal` : 'Health ausstehend';
        const curveTxt = s.hasHealth && s.expectedKcal > 0 ? ` · Kurve: ${s.expectedKcal.toLocaleString('de-DE')}` : '';
        const tip = `${s.kcal.toLocaleString('de-DE')} / ${goalTxt}${curveTxt} · P ${s.p}g · C ${s.c}g · F ${s.f}g`;
        return `
          <g class="cursor-pointer"
            onmouseenter="dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)"
            onmouseleave="dashHideChartTip('dashTrendTip')"
            onclick="dashSelectTrendDay(${i}); dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)">
            <rect x="${cx - slotW / 2}" y="${padT}" width="${slotW}" height="${plotH + padB}" fill="transparent" />
            ${barContent}
            ${isSel && s.kcal > 0 ? `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="none" stroke="#ffffff" stroke-width="1.2" />` : ''}
            <text x="${cx}" y="${H - 4}" text-anchor="middle" font-size="9" font-weight="${isSel ? '700' : '500'}" fill="currentColor"
              class="${isSel ? 'text-white' : 'text-zinc-400'}">${s.wd}</text>
          </g>`;
      }).join('');

      const expectedCurveParts = [];
      let expectedOpen = false;
      series.forEach((s, i) => {
        if (s.hasHealth && s.expectedKcal > 0) {
          const cx = padL + slotW * (i + 0.5);
          const ey = yOf(s.expectedKcal);
          expectedCurveParts.push(`${expectedOpen ? 'L' : 'M'}${cx.toFixed(1)},${ey.toFixed(1)}`);
          expectedOpen = true;
        } else {
          expectedOpen = false;
        }
      });
      const expectedLineSvg = expectedCurveParts.length
        ? `<path fill="none" stroke="#E8E1D5" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.9" d="${expectedCurveParts.join(' ')}" />`
        : '';

      svgInner = `${clipDefs.length ? `<defs>${clipDefs.join('')}</defs>` : ''}${gridSvg}${avgGoal > 0 ? `<line x1="${padL}" y1="${goalY}" x2="${W - padR}" y2="${goalY}" stroke="#fbbf24" stroke-width="1.3" stroke-dasharray="4 3" opacity="0.85" />` : ''}${barsSvg}${expectedLineSvg}`;
      const sel = series[activeIdx];
      const diff = sel.hasHealth && sel.goal > 0 ? (sel.kcal - sel.goal) : null;
      const macroReadout = sel.kcal > 0
        ? `<span class="inline-flex items-center gap-1.5 font-medium"><span class="text-sky-400">P ${sel.p}g</span><span class="text-zinc-600">·</span><span class="text-amber-400">C ${sel.c}g</span><span class="text-zinc-600">·</span><span class="text-violet-300">F ${sel.f}g</span></span>`
        : '';
      readoutHtml = `<span><strong class="text-white">${sel.wd} ${sel.dm}:</strong> ${sel.kcal > 0 ? `${sel.kcal.toLocaleString('de-DE')} kcal` : '—'}</span>
        ${macroReadout}
        ${sel.hasHealth && sel.goal > 0
          ? `<span class="inline-flex items-center gap-1.5 font-semibold"><span class="${diff > 0 ? 'text-rose-400' : 'text-amber-300'}">Ziel: ${sel.goal.toLocaleString('de-DE')}</span>${sel.expectedKcal > 0 ? `<span class="text-sky-300">· Kurve: ${sel.expectedKcal.toLocaleString('de-DE')}</span>` : ''}</span>`
          : `<span class="text-zinc-500">Health ausstehend</span>`}`;
    }
  } else if (dashTrendMetric === 'weight') {
    const valid = series.filter(s => s.weight !== null);
    hasData = valid.length > 0;
    emptyIcon = 'scale';
    emptyTitle = 'Keine Gewichtsmessungen in den letzten 7 Tagen';
    emptyBtn = `<button type="button" onclick="openWeightModal()" class="px-2.5 py-1 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 text-[11px] font-semibold transition">+ Gewicht</button>`;

    if (hasData) {
      const weights = valid.map(s => s.weight);
      const minW = Math.floor((Math.min(...weights) - 0.8) * 2) / 2;
      const maxW = Math.ceil((Math.max(...weights) + 0.8) * 2) / 2;
      const span = Math.max(1, maxW - minW);
      const yOf = v => padT + plotH - ((v - minW) / span) * plotH;

      const gridSvg = [minW, (minW + maxW) / 2, maxW].map(v => {
        const y = yOf(v);
        return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" class="text-zinc-800/80" stroke-width="1" />
                <text x="${padL - 5}" y="${y + 3}" text-anchor="end" font-size="8.5" fill="currentColor" class="text-zinc-500">${v.toFixed(1)}</text>`;
      }).join('');

      const pts = [];
      series.forEach((s, i) => {
        if (s.weight !== null) pts.push({ x: padL + slotW * (i + 0.5), y: yOf(s.weight), s });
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
          ? `<circle cx="${cx}" cy="${yOf(s.weight)}" r="${isSel ? 4.5 : 3.5}" fill="#D08A54" stroke="#F5F2EC" stroke-width="${isSel ? 1.8 : 1}" />`
          : '';
        return `
          <g class="cursor-pointer"
            onmouseenter="dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)"
            onmouseleave="dashHideChartTip('dashTrendTip')"
            onclick="dashSelectTrendDay(${i}); dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)">
            <rect x="${cx - slotW / 2}" y="${padT}" width="${slotW}" height="${plotH + padB}" fill="transparent" />
            ${dot}
            <text x="${cx}" y="${H - 4}" text-anchor="middle" font-size="9" font-weight="${isSel ? '700' : '500'}" fill="currentColor"
              class="${isSel ? 'text-white' : 'text-zinc-400'}">${s.wd}</text>
          </g>`;
      }).join('');

      svgInner = `<defs><linearGradient id="emberWeightArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#D08A54" stop-opacity="0.35" /><stop offset="100%" stop-color="#D08A54" stop-opacity="0.02" /></linearGradient></defs>${gridSvg}${areaPath ? `<path d="${areaPath}" fill="url(#emberWeightArea)" />` : ''}${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="#DFA678" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />` : ''}${dotsAndLabels}`;
      const sel = series[activeIdx];
      const delta = valid.length >= 2 ? (valid[valid.length - 1].weight - valid[0].weight) : 0;
      readoutHtml = `<span><strong class="text-white">${sel.wd} ${sel.dm}:</strong> ${sel.weight !== null ? `${sel.weight.toFixed(1)} kg` : '—'}</span>
        <span class="text-violet-300 font-semibold">${valid.length >= 2 ? `7T: ${delta > 0 ? '+' : ''}${delta.toFixed(1)} kg` : `${valid.length} Messung`}</span>`;
    }
  } else if (dashTrendMetric === 'activity') {
    hasData = series.some(s => s.activityKcal > 0 || s.workoutCount > 0);
    emptyIcon = 'activity';
    emptyTitle = 'Keine Workouts oder Aktivitäts-kcal in den letzten 7 Tagen';
    emptyBtn = `<button type="button" onclick="switchTab('sport')" class="px-2.5 py-1 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 text-[11px] font-semibold transition">Training starten</button>`;

    if (hasData) {
      const maxY = Math.max(400, Math.ceil(Math.max(...series.map(s => s.activityKcal)) / 100) * 100);
      const yOf = v => padT + plotH - (Math.max(0, v) / maxY) * plotH;
      const barW = Math.min(24, slotW * 0.54);

      const gridSvg = [0, Math.round(maxY / 2), maxY].map(v => {
        const y = yOf(v);
        return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" class="text-zinc-800/80" stroke-width="1" />
                <text x="${padL - 5}" y="${y + 3}" text-anchor="end" font-size="8.5" fill="currentColor" class="text-zinc-500">${v}</text>`;
      }).join('');

      const barsSvg = series.map((s, i) => {
        const cx = padL + slotW * (i + 0.5);
        const x = cx - barW / 2;
        const val = s.activityKcal > 0 ? s.activityKcal : (s.workoutCount > 0 ? 180 : 0);
        const y = yOf(val);
        const h = Math.max(val > 0 ? 3 : 0, padT + plotH - y);
        const isSel = i === activeIdx;
        const tip = `${s.activityKcal} kcal · ${s.workoutCount} Workout(s)`;
        return `
          <g class="cursor-pointer"
            onmouseenter="dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)"
            onmouseleave="dashHideChartTip('dashTrendTip')"
            onclick="dashSelectTrendDay(${i}); dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)">
            <rect x="${cx - slotW / 2}" y="${padT}" width="${slotW}" height="${plotH + padB}" fill="transparent" />
            <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="${val > 0 ? '#34C786' : '#26211C'}" opacity="${isSel ? '1' : '0.82'}"
              ${isSel ? 'stroke="#ffffff" stroke-width="1.1"' : ''} />
            ${s.workoutCount > 0 ? `<circle cx="${cx}" cy="${Math.max(padT + 3, y - 5)}" r="2.5" fill="#6EE7B0" />` : ''}
            <text x="${cx}" y="${H - 4}" text-anchor="middle" font-size="9" font-weight="${isSel ? '700' : '500'}" fill="currentColor"
              class="${isSel ? 'text-white' : 'text-zinc-400'}">${s.wd}</text>
          </g>`;
      }).join('');

      svgInner = `${gridSvg}${barsSvg}`;
      const sel = series[activeIdx];
      const weekSum = series.reduce((sum, x) => sum + x.activityKcal, 0);
      readoutHtml = `<span><strong class="text-white">${sel.wd} ${sel.dm}:</strong> +${sel.activityKcal} kcal</span>
        <span class="text-teal-300 font-semibold">7T: +${weekSum.toLocaleString('de-DE')} kcal</span>`;
    }
  } else if (dashTrendMetric === 'co2') {
    hasData = series.some(s => s.co2Kg > 0);
    emptyIcon = 'leaf';
    emptyTitle = 'Noch keine CO₂e-Verbrauchsdaten in den letzten 7 Tagen';
    emptyBtn = typeof co2OpenDashboardModal === 'function'
      ? `<button type="button" onclick="co2OpenDashboardModal()" class="px-2.5 py-1 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-[11px] font-semibold transition">CO₂e-Dashboard</button>`
      : '';

    if (hasData) {
      const maxY = Math.max(4, Math.ceil(Math.max(...series.map(s => s.co2Kg)) * 1.2));
      const yOf = v => padT + plotH - (Math.max(0, v) / maxY) * plotH;
      const barW = Math.min(24, slotW * 0.54);

      const gridSvg = [0, maxY / 2, maxY].map(v => {
        const y = yOf(v);
        return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" class="text-zinc-800/80" stroke-width="1" />
                <text x="${padL - 5}" y="${y + 3}" text-anchor="end" font-size="8.5" fill="currentColor" class="text-zinc-500">${v.toFixed(1)}</text>`;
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
            <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="${s.co2Kg > 0 ? '#34C786' : '#26211C'}" opacity="${isSel ? '1' : '0.82'}"
              ${isSel ? 'stroke="#ffffff" stroke-width="1.1"' : ''} />
            <text x="${cx}" y="${H - 4}" text-anchor="middle" font-size="9" font-weight="${isSel ? '700' : '500'}" fill="currentColor"
              class="${isSel ? 'text-white' : 'text-zinc-400'}">${s.wd}</text>
          </g>`;
      }).join('');

      svgInner = `${gridSvg}${barsSvg}`;
      const sel = series[activeIdx];
      const weekSum = series.reduce((sum, x) => sum + x.co2Kg, 0);
      readoutHtml = `<span><strong class="text-white">${sel.wd} ${sel.dm}:</strong> ${sel.co2Kg.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg</span>
        <span class="text-emerald-300 font-semibold">7T: ${weekSum.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg</span>`;
    }
  }

  return `
    <section id="sec-dash-trend" class="relative bg-card border border-border rounded-2xl p-3 space-y-2">
      <div class="flex items-center justify-between gap-1.5 flex-wrap">
        <h2 class="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">7-Tage-Verlauf</h2>
        <div class="flex items-center gap-1 flex-wrap">${pillHtml}</div>
      </div>

      <div id="dashTrendTip" class="hidden pointer-events-none absolute top-9 z-20 px-2.5 py-1.5 rounded-xl bg-zinc-950/95 border border-zinc-700 shadow-xl max-w-[220px] text-center"></div>

      ${hasData ? `
        <div class="w-full overflow-hidden">
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto select-none overflow-visible" role="img" aria-label="7-Tage-Verlaufsdiagramm">
            ${svgInner}
          </svg>
        </div>
        <div class="flex items-center justify-between gap-2 text-[10px] text-zinc-400 bg-zinc-900/50 border border-border rounded-xl px-2.5 py-1 flex-wrap">
          ${readoutHtml}
        </div>
      ` : `
        <div class="rounded-xl bg-zinc-900/50 border border-border px-3 py-3 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-7 h-7 rounded-lg bg-zinc-800/80 text-zinc-400 flex items-center justify-center shrink-0">${uiIcon(emptyIcon, 'w-3.5 h-3.5')}</span>
            <span class="text-[11px] text-zinc-400 truncate">${emptyTitle}</span>
          </div>
          ${emptyBtn ? `<div class="shrink-0">${emptyBtn}</div>` : ''}
        </div>
      `}
    </section>
  `;
}
