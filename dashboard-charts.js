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

// 1. Kompakte Hero Energie- & Makro-Karte (Google-Health-inspirierter SVG-Ring + Makro-Verteilung)
function dashRenderCalorieMacroVisualCard(ctx) {
  const { dateStr, eatenKcal, effectiveCalorieGoal, kcalDiff, isOverKcal, rawKcalPct, totals, dynTarget } = ctx;
  const activeDateStr = dateStr || (typeof state !== 'undefined' && state && state.selectedDate) || (typeof getTodayStr === 'function' ? getTodayStr() : '');
  const todayStr = typeof getTodayStr === 'function' ? getTodayStr() : '';
  const canGoNext = !todayStr || activeDateStr < todayStr;
  const dateLabel = dashFormatCardDateLabel(activeDateStr);
  const hasHealth = !!(dynTarget && (dynTarget.hasHealthCalories === true || (dynTarget.hasHealthCalories === undefined && effectiveCalorieGoal > 0)));
  const hitGoal = hasHealth && eatenKcal > 0 && !isOverKcal && rawKcalPct >= 90;
  const expectedBurn = (hasHealth && typeof getExpectedCalorieBurn === 'function')
    ? getExpectedCalorieBurn(dateStr, dynTarget)
    : null;

  const r = 68;
  const ringStroke = 22;
  const circ = 2 * Math.PI * r; // ~427.26
  const ringPct = (hasHealth && effectiveCalorieGoal > 0) ? Math.min(100, Math.max(0, rawKcalPct)) : 0;
  const dashOffset = circ * (1 - ringPct / 100);

  const baseTdee = dynTarget ? Math.round(dynTarget.baseTdee || 0) : 0;
  const sportBonus = dynTarget ? Math.round(dynTarget.sportBonus || 0) : 0;
  const totalBurned = dynTarget ? Math.round(dynTarget.totalBurned || (baseTdee + sportBonus)) : 0;
  const activeKcal = hasHealth ? Math.max(0, sportBonus) : 0;
  const activeDenom = effectiveCalorieGoal > 0 ? effectiveCalorieGoal : totalBurned;
  const activeSharePct = (hasHealth && activeKcal > 0 && activeDenom > 0)
    ? Math.min(100, Math.max(2, (activeKcal / activeDenom) * 100))
    : 0;
  const activeDashOffset = circ * (1 - activeSharePct / 100);
  const activeRotateDeg = ((100 - activeSharePct) / 100) * 360;
  const activeArcSvg = activeSharePct > 0
    ? `<circle cx="90" cy="90" r="${r}" fill="none" stroke="url(#emberActiveRingGrad)" stroke-width="${ringStroke}" stroke-linecap="round"
        stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${activeDashOffset.toFixed(2)}"
        transform="rotate(${activeRotateDeg.toFixed(2)} 90 90)" />`
    : '';

  let expectedMarkerSvg = '';
  if (hasHealth && expectedBurn && expectedBurn.hasHealthCalories && effectiveCalorieGoal > 0) {
    const expPct = Math.min(100, Math.max(0, (expectedBurn.expectedTotal / effectiveCalorieGoal) * 100));
    const angleRad = (expPct / 100) * 2 * Math.PI;
    const mx = 90 + r * Math.cos(angleRad);
    const my = 90 + r * Math.sin(angleRad);
    expectedMarkerSvg = `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="5.5" fill="#38bdf8" stroke="#09090b" stroke-width="2.5" />`;
  }

  const gradColors = isOverKcal
    ? ['#f97316', '#f43f5e']
    : (hitGoal ? ['#10b981', '#34d399'] : ['#f59e0b', '#fb923c']);
  const heroAccent = !hasHealth
    ? 'from-zinc-800/30 via-zinc-900/10 to-transparent border-border'
    : (isOverKcal
      ? 'from-rose-500/14 via-orange-500/6 to-transparent border-rose-500/35'
      : (hitGoal
        ? 'from-emerald-500/14 via-teal-500/6 to-transparent border-emerald-500/35'
        : 'from-amber-500/14 via-orange-500/6 to-transparent border-amber-500/30'));

  const pGoal = Number(state.proteinGoal) > 0 ? Number(state.proteinGoal) : 0;
  const cGoal = Number(state.carbsGoal) > 0 ? Number(state.carbsGoal) : 0;
  const fGoal = Number(state.fatGoal) > 0 ? Number(state.fatGoal) : 0;

  const pGrams = Math.max(0, Math.round(Number(totals.p) || 0));
  const cGrams = Math.max(0, Math.round(Number(totals.c) || 0));
  const fGrams = Math.max(0, Math.round(Number(totals.f) || 0));

  const pPctRaw = pGoal > 0 ? Math.round(((Number(totals.p) || 0) / pGoal) * 100) : 0;
  const cPctRaw = cGoal > 0 ? Math.round(((Number(totals.c) || 0) / cGoal) * 100) : 0;
  const fPctRaw = fGoal > 0 ? Math.round(((Number(totals.f) || 0) / fGoal) * 100) : 0;

  const pPctGoal = Math.min(100, Math.max(0, pPctRaw));
  const cPctGoal = Math.min(100, Math.max(0, cPctRaw));
  const fPctGoal = Math.min(100, Math.max(0, fPctRaw));

  const pKcal = pGrams * 4;
  const cKcal = cGrams * 4;
  const fKcal = fGrams * 9;
  const macroKcalSum = pKcal + cKcal + fKcal;
  const pShare = macroKcalSum > 0 ? Math.round((pKcal / macroKcalSum) * 100) : 0;
  const cShare = macroKcalSum > 0 ? Math.round((cKcal / macroKcalSum) * 100) : 0;
  const fShare = macroKcalSum > 0 ? Math.max(0, 100 - pShare - cShare) : 0;

  const ringCenterLabel = !hasHealth
    ? 'Aufgenommen'
    : (isOverKcal ? 'Überschuss' : (kcalDiff === 0 ? 'Ziel erreicht' : 'Übrig'));
  const ringCenterValue = !hasHealth
    ? eatenKcal.toLocaleString('de-DE')
    : (isOverKcal ? `+${kcalDiff.toLocaleString('de-DE')}` : Math.abs(kcalDiff).toLocaleString('de-DE'));
  const ringCenterSub = hasHealth && effectiveCalorieGoal > 0
    ? `${eatenKcal.toLocaleString('de-DE')} / ${effectiveCalorieGoal.toLocaleString('de-DE')}`
    : 'kcal · offen';
  const ringCenterPctText = hasHealth && effectiveCalorieGoal > 0
    ? `${rawKcalPct}% · kcal`
    : 'Health Sync';

  const macroRows = [
    {
      label: 'Protein',
      short: 'P',
      grams: pGrams,
      goal: pGoal,
      rawPct: pPctRaw,
      barPct: pPctGoal,
      share: pShare,
      kcal: pKcal,
      isOver: pGoal > 0 && pGrams > pGoal,
      dotCls: 'bg-sky-400',
      textCls: 'text-sky-400',
      barCls: pGoal > 0 && pGrams >= pGoal ? 'bg-emerald-400' : 'bg-sky-400',
      badgeCls: pGoal > 0 && pGrams >= pGoal ? 'bg-emerald-500/15 text-emerald-300' : 'bg-sky-500/15 text-sky-300'
    },
    {
      label: 'Kohlenhydrate',
      short: 'C',
      grams: cGrams,
      goal: cGoal,
      rawPct: cPctRaw,
      barPct: cPctGoal,
      share: cShare,
      kcal: cKcal,
      isOver: cGoal > 0 && cGrams > cGoal,
      dotCls: 'bg-amber-400',
      textCls: 'text-amber-400',
      barCls: cGoal > 0 && cGrams > cGoal ? 'bg-rose-400' : 'bg-amber-400',
      badgeCls: cGoal > 0 && cGrams > cGoal ? 'bg-rose-500/15 text-rose-300' : 'bg-amber-500/15 text-amber-300'
    },
    {
      label: 'Fett',
      short: 'F',
      grams: fGrams,
      goal: fGoal,
      rawPct: fPctRaw,
      barPct: fPctGoal,
      share: fShare,
      kcal: fKcal,
      isOver: fGoal > 0 && fGrams > fGoal,
      dotCls: 'bg-violet-400',
      textCls: 'text-violet-300',
      barCls: fGoal > 0 && fGrams > fGoal ? 'bg-rose-500' : 'bg-violet-400',
      badgeCls: fGoal > 0 && fGrams > fGoal ? 'bg-rose-500/15 text-rose-300' : 'bg-violet-500/15 text-violet-300'
    }
  ];

  const ringTipHtml = hasHealth
    ? `Aufgenommen: <b>${eatenKcal.toLocaleString('de-DE')} kcal</b> · Health: ${totalBurned.toLocaleString('de-DE')} (Grund ${baseTdee.toLocaleString('de-DE')} + Aktiv ${sportBonus.toLocaleString('de-DE')})${expectedBurn ? ` · Kurve: ${expectedBurn.expectedTotal.toLocaleString('de-DE')}` : ''}`
    : `Aufgenommen: <b>${eatenKcal.toLocaleString('de-DE')} kcal</b> · Health-Kalorien ausstehend`;
  const tipId = 'dashCalRingTip';
  const infoBtnHtml = `<button type="button" onclick="event.stopPropagation(); if(typeof openCalorieInfoModal==='function')openCalorieInfoModal();" onkeydown="event.stopPropagation()" title="Erläuterung zu Health-Verbrauch &amp; Tageskurve" aria-label="Erläuterung zu Health-Verbrauch &amp; Tageskurve" class="w-4 h-4 rounded-full bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 hover:text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0 transition">i</button>`;
  const statusBadgeHtml = !hasHealth
    ? `<span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-400">Health ausstehend</span>`
    : `<span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${isOverKcal ? 'bg-rose-500/15 text-rose-400' : (hitGoal ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400')}">
         ${isOverKcal ? `+${kcalDiff.toLocaleString('de-DE')} drüber` : `${Math.abs(kcalDiff).toLocaleString('de-DE')} übrig`}
       </span>`;
  const compareRowHtml = hasHealth && expectedBurn && expectedBurn.hasHealthCalories
    ? `<div class="pt-1.5 border-t border-zinc-800/70 flex items-center justify-between gap-2 flex-wrap text-[10px]">
         <span class="inline-flex items-center gap-1 text-zinc-400">
           <span class="w-2 h-2 rounded-full bg-sky-400 shrink-0" aria-hidden="true"></span>
           <span>${expectedBurn.isToday ? 'Angenommen bis jetzt' : 'Tageskurve'}:</span>
           <strong class="text-sky-300">${expectedBurn.expectedTotal.toLocaleString('de-DE')} kcal</strong>
         </span>
         <span class="text-zinc-400">
           Health: <strong class="text-zinc-200">${totalBurned.toLocaleString('de-DE')}</strong>
           <span class="text-zinc-500">(${baseTdee.toLocaleString('de-DE')} + ${sportBonus.toLocaleString('de-DE')})</span>
         </span>
       </div>`
    : (!hasHealth
      ? `<div class="pt-1.5 border-t border-zinc-800/70 flex items-center justify-between gap-2 text-[10px] text-zinc-400">
           <span>Keine Health-Kaloriendaten für diesen Tag</span>
           <button type="button" onclick="event.stopPropagation(); if(typeof syncHealthMetricsFromCloud==='function')syncHealthMetricsFromCloud({ dateStr: '${activeDateStr}', force: true });" onkeydown="event.stopPropagation()" class="px-2 py-0.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-amber-300 font-semibold transition">↻ Sync</button>
         </div>`
      : '');

  const dateNavHtml = `
    <div class="inline-flex items-center rounded-full bg-zinc-900/90 border border-zinc-800 p-0.5 shrink-0"
      onclick="event.stopPropagation()" onkeydown="event.stopPropagation()">
      <button type="button"
        onclick="dashStepCalorieCardDate(-1, event)"
        onkeydown="event.stopPropagation()"
        title="Vorheriger Tag"
        aria-label="Vorheriger Tag"
        class="w-6 h-6 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 active:scale-95 transition touch-manipulation">
        <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.5 5.5 8 10 12.5"/></svg>
      </button>
      <span class="px-1.5 text-[11px] font-semibold text-zinc-200 whitespace-nowrap select-none">${escapeHtmlAttr(dateLabel)}</span>
      <button type="button"
        ${canGoNext ? '' : 'disabled aria-disabled="true"'}
        onclick="dashStepCalorieCardDate(1, event)"
        onkeydown="event.stopPropagation()"
        title="${canGoNext ? 'Nächster Tag' : 'Zukunftstage deaktiviert'}"
        aria-label="Nächster Tag"
        class="w-6 h-6 rounded-full flex items-center justify-center transition touch-manipulation ${canGoNext ? 'text-zinc-400 hover:text-white hover:bg-zinc-800 active:scale-95' : 'text-zinc-600 opacity-40 cursor-not-allowed'}">
        <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>
      </button>
    </div>`;

  return `
    <section id="sec-dash-cal-ring" role="button" tabindex="0"
      onclick="openDashboardSection('bilanz')"
      onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openDashboardSection('bilanz');}"
      aria-label="Tagesbilanz öffnen"
      class="relative bg-card bg-gradient-to-br ${heroAccent} border rounded-2xl p-2.5 space-y-1.5 cursor-pointer hover:brightness-110 active:scale-[0.99] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="inline-flex items-center gap-1.5 text-left min-w-0 group flex-wrap">
          <span class="w-5 h-5 rounded-md ${isOverKcal ? 'bg-rose-500/20 text-rose-400' : (hitGoal ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400')} flex items-center justify-center shrink-0">${uiIcon('flame', 'w-3 h-3')}</span>
          <span class="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold group-hover:text-white transition">Energie &amp; Makros</span>
          ${infoBtnHtml}
          ${statusBadgeHtml}
        </div>
        <div class="flex items-center gap-1.5 shrink-0 ml-auto">
          ${dateNavHtml}
          ${eatenKcal === 0 ? `<button type="button" onclick="event.stopPropagation(); openQuickLogModal()" onkeydown="event.stopPropagation()" class="px-2 py-0.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[11px] font-semibold transition">+ Meal</button>` : ''}
          <span class="text-[11px] text-amber-400 font-semibold">Bilanz ›</span>
        </div>
      </div>

      <div id="${tipId}" class="hidden pointer-events-none absolute top-1 z-20 px-2.5 py-1.5 rounded-xl bg-zinc-950/95 border border-zinc-700 shadow-xl max-w-[240px] text-center"></div>

      <div class="flex flex-row items-center gap-3 sm:gap-4">
        <!-- Links: Dicker Kalorien-Fortschrittskreis + Health-Aktivkalorien-Badge -->
        <div class="flex flex-col items-center gap-1.5 shrink-0">
          ${(hasHealth && activeKcal > 0) ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-500/15 border border-teal-500/35 text-teal-300 text-[10px] font-semibold leading-none whitespace-nowrap" title="Aktiv verbrannte Kalorien (Google Health)"><span class="w-1.5 h-1.5 rounded-full bg-teal-400 shrink-0" aria-hidden="true"></span><span>+${activeKcal.toLocaleString('de-DE')} aktiv</span></span>` : ''}
          <div class="relative shrink-0 select-none w-[114px] h-[114px] sm:w-[138px] sm:h-[138px]"
            onmouseenter="dashShowChartTip('${tipId}', 'Kalorien-Bilanz', '${escapeHtmlAttr(ringTipHtml)}', event)"
            onmouseleave="dashHideChartTip('${tipId}')">
            <svg viewBox="0 0 180 180" class="w-full h-full -rotate-90 block" role="img" aria-label="Kalorienfortschritt ${rawKcalPct} Prozent">
              <defs>
                <linearGradient id="emberCalRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="${gradColors[0]}" />
                  <stop offset="100%" stop-color="${gradColors[1]}" />
                </linearGradient>
                <linearGradient id="emberActiveRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#2dd4bf" />
                  <stop offset="100%" stop-color="#38bdf8" />
                </linearGradient>
              </defs>
              <circle cx="90" cy="90" r="${r}" fill="none" stroke="currentColor" stroke-width="${ringStroke}" class="text-zinc-700/85 ember-ring-track" />
              ${activeArcSvg}
              ${ringPct > 0 ? `<circle cx="90" cy="90" r="${r}" fill="none" stroke="url(#emberCalRingGrad)" stroke-width="${ringStroke}" stroke-linecap="round"
                stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"
                class="ember-ring-arc transition-all duration-700 ease-out" />` : ''}
              ${expectedMarkerSvg}
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
              <span class="text-[9.5px] uppercase tracking-wider font-semibold ${hasHealth ? (isOverKcal ? 'text-rose-400' : (hitGoal ? 'text-emerald-400' : 'text-zinc-400')) : 'text-zinc-400'} leading-none">${ringCenterLabel}</span>
              <span class="text-xl sm:text-2xl font-extrabold tabular-nums ${isOverKcal ? 'text-rose-400' : 'text-white'} leading-tight tracking-tight mt-0.5">${ringCenterValue}</span>
              <span class="text-[10px] tabular-nums text-zinc-400 leading-none mt-0.5 truncate max-w-full">${ringCenterSub}</span>
              <span class="text-[9.5px] tabular-nums font-semibold mt-0.5 leading-none ${hasHealth ? (isOverKcal ? 'text-rose-400' : (hitGoal ? 'text-emerald-400' : 'text-amber-400')) : 'text-zinc-500'}">${ringCenterPctText}</span>
            </div>
          </div>
        </div>

        <!-- Rechts: Makrozusammensetzung als 3 übereinanderliegende horizontale Balken/Kacheln -->
        <div class="flex-1 w-full min-w-0 flex flex-col gap-2">
          ${macroRows.map(m => `
            <div class="rounded-xl bg-zinc-900/75 border border-border px-2.5 py-2 space-y-1.5 min-w-0"
              onmouseenter="dashShowChartTip('${tipId}', '${m.label}', '${m.grams} g · ${m.kcal} kcal (${m.share}% Mix${m.goal > 0 ? `, ${m.rawPct}% vom Ziel` : ''})', event)"
              onmouseleave="dashHideChartTip('${tipId}')">
              <div class="flex items-center justify-between gap-2 text-xs tabular-nums">
                <span class="inline-flex items-center gap-1.5 min-w-0">
                  <span class="w-2 h-2 rounded-full ${m.dotCls} shrink-0" aria-hidden="true"></span>
                  <span class="font-semibold ${m.textCls} truncate">${m.label}</span>
                </span>
                <span class="inline-flex items-baseline gap-1.5 shrink-0">
                  <span class="font-bold text-white">${m.grams}g<span class="text-[10px] font-normal text-zinc-500"> / ${m.goal > 0 ? `${m.goal}g` : '—'}</span></span>
                  <span class="px-1.5 py-0.5 rounded-md text-[10px] font-semibold leading-none ${m.badgeCls}">${m.goal > 0 ? `${m.rawPct}%` : `${m.share}%`}</span>
                </span>
              </div>
              <div class="w-full h-2 rounded-full bg-zinc-800/90 overflow-hidden">
                <div class="h-full rounded-full ${m.barCls} transition-all duration-500 ease-out" style="width:${m.barPct}%"></div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      ${compareRowHtml}
    </section>
  `;
}

// 2. Kompakte farbige KPI-Karten (Aktivität, CO₂e, Habits) in einer Reihe
function dashRenderHeroKpis(ctx) {
  const { dynTarget, ws, todayWorkout, co2WeekKg, co2TodayKg, dateStr } = ctx;
  const cards = [];

  if (isTileEnabled('sport')) {
    const sportBonus = dynTarget ? Math.round(dynTarget.sportBonus || 0) : 0;
    const weekPct = ws && ws.goal > 0 ? Math.min(100, Math.round((ws.doneThisWeek / ws.goal) * 100)) : 0;
    cards.push(`
      <button type="button" onclick="switchTab('sport')"
        class="ember-kpi-card text-left rounded-2xl bg-card bg-gradient-to-br from-teal-500/16 via-cyan-500/6 to-transparent border border-teal-500/30 p-2.5 space-y-1 hover:brightness-110 active:scale-[0.98] transition">
        <div class="flex items-center justify-between gap-1.5">
          <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-400 min-w-0">
            <span class="w-5 h-5 rounded-md bg-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">${uiIcon('activity', 'w-3 h-3')}</span>
            <span class="whitespace-nowrap">Aktivität</span>
          </span>
          <span class="text-[11px] font-semibold tabular-nums text-teal-400 shrink-0">${ws ? `${ws.doneThisWeek}/${ws.goal}` : '—'}</span>
        </div>
        <div class="text-base font-extrabold tabular-nums text-white leading-tight truncate">${sportBonus > 0 ? `+${sportBonus} kcal` : (todayWorkout ? `✓ ${escapeHtmlAttr(todayWorkout.title || 'Aktiv')}` : '0 kcal')}</div>
        <div class="w-full h-1.5 sm:h-1 bg-zinc-800/90 rounded-full overflow-hidden">
          <div class="h-full rounded-full bg-gradient-to-r from-teal-400 to-cyan-400" style="width:${weekPct}%"></div>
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
        class="ember-kpi-card text-left rounded-2xl bg-card bg-gradient-to-br from-emerald-500/16 via-teal-500/6 to-transparent border border-emerald-500/30 p-2.5 space-y-1 hover:brightness-110 active:scale-[0.98] transition">
        <div class="flex items-center justify-between gap-1.5">
          <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-400 min-w-0">
            <span class="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">${uiIcon('leaf', 'w-3 h-3')}</span>
            <span class="whitespace-nowrap">CO₂e</span>
          </span>
          <span class="text-[11px] font-semibold tabular-nums text-emerald-400 shrink-0">7T</span>
        </div>
        <div class="text-base font-extrabold tabular-nums text-white leading-tight truncate">${co2Str} <span class="text-xs font-medium text-zinc-400">kg</span></div>
        <div class="text-[11px] tabular-nums text-emerald-300/85 truncate">${co2TodayKg > 0 ? `Heute: ${co2TodayKg.toLocaleString('de-DE', { maximumFractionDigits: 1 })} kg` : 'Verbrauchsbilanz'}</div>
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
                ${pH > 0 ? `<rect x="${x}" y="${pY}" width="${barW}" height="${pH + 0.4}" fill="#38bdf8" />` : ''}
                ${cH > 0 ? `<rect x="${x}" y="${cY}" width="${barW}" height="${cH + 0.4}" fill="#fbbf24" />` : ''}
                ${fH > 0 ? `<rect x="${x}" y="${fY}" width="${barW}" height="${fH + 0.4}" fill="#a78bfa" />` : ''}
              </g>`;
          } else {
            barContent = `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="#f59e0b" opacity="${barOp}" />`;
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
        ? `<path fill="none" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.9" d="${expectedCurveParts.join(' ')}" />`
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
          ? `<circle cx="${cx}" cy="${yOf(s.weight)}" r="${isSel ? 4.5 : 3.5}" fill="#a855f7" stroke="#ffffff" stroke-width="${isSel ? 1.8 : 1}" />`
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

      svgInner = `<defs><linearGradient id="emberWeightArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#a855f7" stop-opacity="0.35" /><stop offset="100%" stop-color="#a855f7" stop-opacity="0.02" /></linearGradient></defs>${gridSvg}${areaPath ? `<path d="${areaPath}" fill="url(#emberWeightArea)" />` : ''}${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="#c084fc" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />` : ''}${dotsAndLabels}`;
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
            <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="${val > 0 ? '#14b8a6' : '#27272a'}" opacity="${isSel ? '1' : '0.82'}"
              ${isSel ? 'stroke="#ffffff" stroke-width="1.1"' : ''} />
            ${s.workoutCount > 0 ? `<circle cx="${cx}" cy="${Math.max(padT + 3, y - 5)}" r="2.5" fill="#2dd4bf" />` : ''}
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
            <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="${s.co2Kg > 0 ? '#10b981' : '#27272a'}" opacity="${isSel ? '1' : '0.82'}"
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
