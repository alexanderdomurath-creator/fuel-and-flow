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

// ---------- TELEMETRY HERO DASHBOARD (DARK SLATE, MATCHING REFERENCE) ----------
function dashGetWeekDates(anchorDateStr) {
  const safe = anchorDateStr && /^\d{4}-\d{2}-\d{2}$/.test(anchorDateStr)
    ? anchorDateStr
    : (typeof getTodayStr === 'function' ? getTodayStr() : (typeof formatDateStr === 'function' ? formatDateStr(new Date()) : ''));
  const [y, m, d] = safe.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  const jsDay = dt.getDay(); // 0=So..6=Sa
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const arr = [];
  for (let i = 0; i < 6; i++) {
    const cur = new Date(y, m - 1, d + mondayOffset + i, 12, 0, 0);
    const cy = cur.getFullYear();
    const cm = String(cur.getMonth() + 1).padStart(2, '0');
    const cd = String(cur.getDate()).padStart(2, '0');
    arr.push(`${cy}-${cm}-${cd}`);
  }
  // Falls Sonntag aktiv ist, zeige Di..So damit der aktive Tag sichtbar bleibt
  if (!arr.includes(safe)) {
    arr.shift();
    arr.push(safe);
  }
  return arr;
}

function dashFormatLongGreetingDate(dateStr) {
  const safe = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? dateStr
    : (typeof getTodayStr === 'function' ? getTodayStr() : '');
  const parts = safe.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return 'Heute';
  const dt = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  const months = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const todayStr = typeof getTodayStr === 'function' ? getTodayStr() : '';
  const yestStr = typeof getPastDateStr === 'function' ? getPastDateStr(1) : '';
  const prefix = safe === todayStr ? 'Heute' : (safe === yestStr ? 'Gestern' : ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][dt.getDay()]);
  return `${prefix} · ${parts[2]}. ${months[dt.getMonth()]}`;
}

function dashFormatCompactGreetingDate(dateStr) {
  const safe = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? dateStr
    : (typeof getTodayStr === 'function' ? getTodayStr() : '');
  const parts = safe.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return 'Heute';
  const dt = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  const wd = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][dt.getDay()];
  return `${wd}, ${String(parts[2]).padStart(2, '0')}.${String(parts[1]).padStart(2, '0')}.`;
}

function dashSelectWeekDate(dateStr) {
  if (!dateStr || typeof state === 'undefined') return;
  state.selectedDate = dateStr;
  if (typeof saveState === 'function') saveState();
  if (typeof render === 'function') render();
  if (typeof syncHealthMetricsFromCloud === 'function') {
    syncHealthMetricsFromCloud({ dateStr: state.selectedDate });
  }
}

function dashBuildSparklineSvg(actualTotal, expectedTotal) {
  const safeActual = Number.isFinite(actualTotal) && actualTotal > 0 ? actualTotal : 0;
  const safeExpected = Number.isFinite(expectedTotal) && expectedTotal > 0 ? expectedTotal : 0;
  const W = 172;
  const H = 62;
  const padL = 22;
  const padR = 4;
  const padT = 6;
  const padB = 14;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const baseY = padT + plotH;

  // 7 Tageszeitpunkte: 0:00, 4:00, 8:00, 12:00, 15:00, 18:00, 22:00
  const expCurve = [0.16, 0.14, 0.42, 0.36, 0.45, 0.68, 0.48];
  const actCurve = [0.14, 0.10, 0.56, 0.40, 0.52, 0.88, 0.58];
  const maxVal = Math.max(safeActual, safeExpected, 1);

  const scaleVal = (norm, total) => {
    if (total <= 0) return 0;
    return Math.max(0, total * norm);
  };
  const yScaleMax = Math.max(scaleVal(0.95, maxVal), 1);

  const toPoints = (weights, total) => weights.map((w, i) => {
    const x = padL + (i / (weights.length - 1)) * plotW;
    const val = scaleVal(w, total);
    const y = baseY - Math.min(1, Math.max(0, val / yScaleMax)) * plotH;
    return { x, y };
  });

  const smoothPath = (pts) => {
    if (!pts.length) return '';
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const cx = ((p0.x + p1.x) / 2).toFixed(1);
      d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
  };

  const actPts = toPoints(actCurve, safeActual);
  const expPts = toPoints(expCurve, safeExpected);
  const actPath = smoothPath(actPts);
  const expPath = smoothPath(expPts);
  const actArea = `${actPath} L ${actPts[actPts.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${actPts[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`;

  const gridLines = [0, 0.5, 1].map((frac, idx) => {
    const y = baseY - frac * plotH;
    const lbl = idx === 0 ? '0' : (maxVal >= 1000 ? `${Math.round((yScaleMax * frac) / 1000)}k` : `${Math.round(yScaleMax * frac)}`);
    return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.06)" stroke-width="0.7" />
      <text x="${padL - 4}" y="${(y + 2.5).toFixed(1)}" text-anchor="end" font-size="6.5" fill="#6b7e96">${lbl}</text>`;
  }).join('');

  const xLabels = [
    { x: padL, t: '0:00' },
    { x: padL + plotW * 0.33, t: '8:00' },
    { x: padL + plotW * 0.55, t: '12:00' },
    { x: padL + plotW * 0.78, t: '18:00' },
    { x: W - padR, t: '22:00', anchor: 'end' }
  ].map(l => `<text x="${l.x.toFixed(1)}" y="${H - 2}" text-anchor="${l.anchor || 'middle'}" font-size="6.2" fill="#6b7e96">${l.t}</text>`).join('');

  return `<svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="Tatsächlich vs. Erwartet Tagesverlauf">
    <defs>
      <linearGradient id="telSparkCyanFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.34" />
        <stop offset="100%" stop-color="#22d3ee" stop-opacity="0.02" />
      </linearGradient>
    </defs>
    ${gridLines}
    ${safeActual > 0 ? `<path d="${actArea}" fill="url(#telSparkCyanFill)" />` : ''}
    ${safeExpected > 0 ? `<path d="${expPath}" fill="none" stroke="#F46B7A" stroke-width="1.25" stroke-dasharray="2.4 2.2" opacity="0.88" />` : `<line x1="${padL}" y1="${baseY}" x2="${W - padR}" y2="${baseY}" stroke="#F46B7A" stroke-width="1" stroke-dasharray="2.4 2.2" opacity="0.35" />`}
    ${safeActual > 0 ? `<path d="${actPath}" fill="none" stroke="#22d3ee" stroke-width="1.75" stroke-linecap="round" />` : `<line x1="${padL}" y1="${baseY}" x2="${W - padR}" y2="${baseY}" stroke="#22d3ee" stroke-width="1.2" opacity="0.35" />`}
    ${xLabels}
  </svg>`;
}

function dashRenderTelemetryHeaderAndWeek(dateStr) {
  const safeDate = dateStr || (typeof state !== 'undefined' && state.selectedDate) || (typeof getTodayStr === 'function' ? getTodayStr() : '');
  const prof = typeof getUserProfile === 'function' ? getUserProfile() : {};
  const userName = String(prof.name || '').trim() || 'Alex';
  const photoUrl = typeof getProfilePhotoUrl === 'function' ? getProfilePhotoUrl() : '';
  const streakDays = typeof getAppStreakDays === 'function' ? getAppStreakDays() : 0;
  const weekDates = dashGetWeekDates(safeDate);
  const wdShort = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const longDate = dashFormatLongGreetingDate(safeDate);
  const shortDate = dashFormatCompactGreetingDate(safeDate);

  const avatarInner = photoUrl
    ? `<img src="${photoUrl}" alt="${escapeHtmlAttr(userName)}" class="w-full h-full object-cover" />`
    : `<span class="text-sm font-bold text-cyan-200">${escapeHtmlAttr(userName.charAt(0).toUpperCase())}</span>`;

  const dayPills = weekDates.map(d => {
    const [y, m, day] = d.split('-').map(Number);
    const wd = wdShort[new Date(y, m - 1, day, 12, 0, 0).getDay()];
    const active = d === safeDate;
    return `<button type="button" onclick="dashSelectWeekDate('${d}')" aria-pressed="${active ? 'true' : 'false'}"
      class="telemetry-day-pill flex flex-col items-center justify-center py-2 px-1 rounded-xl ${active ? 'is-active text-white' : 'text-zinc-400 hover:text-zinc-200'}">
      <span class="text-[11px] font-medium leading-none ${active ? 'text-zinc-200' : 'text-zinc-400'}">${wd}</span>
      <span class="text-[15px] font-bold leading-none mt-1.5 tabular-nums ${active ? 'text-white' : 'text-zinc-200'}">${day}</span>
    </button>`;
  }).join('');

  return `
    <div id="sec-dash-telemetry-top" class="space-y-3 pt-0.5">
      <div class="flex items-center justify-between gap-2 min-w-0">
        <button type="button" onclick="openProfileModal()" class="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 text-left group">
          <div class="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full overflow-hidden bg-gradient-to-br from-slate-600 to-slate-800 border border-white/15 flex items-center justify-center shadow-lg">
            ${avatarInner}
          </div>
          <div class="min-w-0 flex-1">
            <div class="text-[clamp(1.02rem,4.4vw,1.35rem)] font-bold text-white leading-tight truncate group-hover:text-cyan-200 transition">Hallo, ${escapeHtmlAttr(userName)}!</div>
            <div class="text-[11.5px] sm:text-xs text-zinc-400 mt-0.5 whitespace-nowrap">
              <span class="tel-date-long">${escapeHtmlAttr(longDate)}</span>
              <span class="tel-date-short">${escapeHtmlAttr(shortDate)}</span>
            </div>
          </div>
        </button>
        <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button type="button" onclick="switchTab('habits')" class="telemetry-streak-pill inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold text-zinc-100 whitespace-nowrap shrink-0 hover:border-cyan-400/40 transition">
            <svg class="w-3.5 h-3.5 text-orange-400 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.4 2.5c.7 3.8 5.4 5.4 5.4 11.2 0 3.9-2.4 7-5.8 7s-5.8-3.1-5.8-7c0-2.6 1.4-4.4 2.8-5.8.1 1.9 1 3 2 3.4-.5-3.4 0-6.1 1.4-8.8z"/></svg>
            <span class="tabular-nums">${streakDays} ${streakDays === 1 ? 'Tag' : 'Tage'}<span class="hidden sm:inline"> Streak</span></span>
          </button>
          <button type="button" onclick="openReminderSettingsModal('inbox')" aria-label="Erinnerungen öffnen" title="Erinnerungen &amp; Hinweise"
            class="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-zinc-200 hover:text-cyan-300 hover:bg-white/5 transition shrink-0">
            <svg class="w-[18px] h-[18px] sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="grid grid-cols-6 gap-1.5 border-b border-white/[0.08] pb-3">
        ${dayPills}
      </div>
    </div>`;
}

function dashRenderCalorieMacroVisualCard(ctx) {
  const { dateStr, eatenKcal, effectiveCalorieGoal, totals, dynTarget, todayWorkout } = ctx;
  const activeDateStr = dateStr || (typeof state !== 'undefined' && state && state.selectedDate) || (typeof getTodayStr === 'function' ? getTodayStr() : '');
  const hasHealth = !!(dynTarget && dynTarget.hasHealthCalories);

  // Verbrauch: Tatsächlich (Health totalBurned oder Fallback baseGoal/eaten) & Erwartet (Prognose/Tageskurve)
  const expectedBurnObj = (typeof getExpectedCalorieBurn === 'function') ? getExpectedCalorieBurn(activeDateStr, dynTarget) : null;
  const actualBurn = hasHealth
    ? Math.max(0, Math.round(Number(dynTarget.totalBurned) || 0))
    : Math.max(0, Math.round(Number(dynTarget && dynTarget.total) || Number(effectiveCalorieGoal) || 0));
  const expectedBurn = hasHealth && expectedBurnObj && expectedBurnObj.hasHealthCalories
    ? Math.max(0, Math.round(Number(expectedBurnObj.expectedTotal) || 0))
    : (hasHealth ? Math.max(0, Math.round(Number(dynTarget.baseGoal) || 0)) : 0);

  const deltaBurn = actualBurn - expectedBurn;
  const ratioPct = expectedBurn > 0 ? Math.round((actualBurn / expectedBurn) * 100) : (actualBurn > 0 ? 100 : 0);
  const deltaSign = deltaBurn > 0 ? '+' : (deltaBurn < 0 ? '−' : '');
  const deltaAbs = Math.abs(deltaBurn);
  const isPositiveDelta = deltaBurn >= 0;

  // Doppelter Glow-Ring (SVG 200x200): größerer Innenradius (71.25% lichter Ø) für überlappungsfreien Text
  const outerR = 88;
  const innerR = 74;
  const outerCirc = 2 * Math.PI * outerR;
  const innerCirc = 2 * Math.PI * innerR;
  const ringMax = Math.max(actualBurn, expectedBurn, 1);
  const outerFillPct = actualBurn > 0 ? Math.min(1, Math.max(0.08, actualBurn / (ringMax * 1.15))) : 0;
  const innerFillPct = expectedBurn > 0 ? Math.min(1, Math.max(0.08, expectedBurn / (ringMax * 1.15))) : 0;
  const outerOffset = outerCirc * (1 - outerFillPct);
  const innerOffset = innerCirc * (1 - innerFillPct);
  const actualBarPct = expectedBurn > 0 ? Math.min(100, Math.max(0, Math.round((actualBurn / expectedBurn) * 100))) : (actualBurn > 0 ? 100 : 0);
  const actualFmt = actualBurn.toLocaleString('de-DE');
  const expectedFmt = expectedBurn.toLocaleString('de-DE');
  const isLongActual = actualFmt.length >= 6;
  const ringTicks = Array.from({ length: 24 }, (_, i) => {
    const angle = (i * 15 * Math.PI) / 180;
    const isMajor = i % 6 === 0;
    const r1 = isMajor ? 79.2 : 79.8;
    const r2 = isMajor ? 82.0 : 81.4;
    const x1 = (100 + r1 * Math.cos(angle)).toFixed(1);
    const y1 = (100 + r1 * Math.sin(angle)).toFixed(1);
    const x2 = (100 + r2 * Math.cos(angle)).toFixed(1);
    const y2 = (100 + r2 * Math.sin(angle)).toFixed(1);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(148,163,184,${isMajor ? '0.42' : '0.2'})" stroke-width="${isMajor ? '1.1' : '0.75'}" stroke-linecap="round" />`;
  }).join('');

  const sparkSvg = dashBuildSparklineSvg(actualBurn, expectedBurn);

  // Makros: Kohlenhydrate (Cyan), Proteine (Coral), Fette (Amber)
  const cGoal = Number(state.carbsGoal) > 0 ? Math.round(Number(state.carbsGoal)) : 0;
  const pGoal = Number(state.proteinGoal) > 0 ? Math.round(Number(state.proteinGoal)) : 0;
  const fGoal = Number(state.fatGoal) > 0 ? Math.round(Number(state.fatGoal)) : 0;

  const cGrams = Math.max(0, Math.round(Number(totals && totals.c) || 0));
  const pGrams = Math.max(0, Math.round(Number(totals && totals.p) || 0));
  const fGrams = Math.max(0, Math.round(Number(totals && totals.f) || 0));

  const cKcal = cGrams * 4;
  const pKcal = pGrams * 4;
  const fKcal = fGrams * 9;
  const totalMacroKcal = cKcal + pKcal + fKcal;

  const segC = totalMacroKcal > 0 ? (cKcal / totalMacroKcal) * 100 : 33.33;
  const segP = totalMacroKcal > 0 ? (pKcal / totalMacroKcal) * 100 : 33.33;
  const segF = totalMacroKcal > 0 ? Math.max(0, 100 - segC - segP) : 33.34;
  const hasMacroSum = totalMacroKcal > 0;

  const pctC = cGoal > 0 ? Math.min(100, Math.round((cGrams / cGoal) * 100)) : 0;
  const pctP = pGoal > 0 ? Math.min(100, Math.round((pGrams / pGoal) * 100)) : 0;
  const pctF = fGoal > 0 ? Math.min(100, Math.round((fGrams / fGoal) * 100)) : 0;

  const shareC = hasMacroSum ? Math.round((cKcal / totalMacroKcal) * 100) : 0;
  const shareP = hasMacroSum ? Math.round((pKcal / totalMacroKcal) * 100) : 0;
  const shareF = hasMacroSum ? Math.max(0, 100 - shareC - shareP) : 0;

  const intakeGoal = (hasHealth && effectiveCalorieGoal > 0)
    ? Math.round(effectiveCalorieGoal)
    : (Number(state.calorieGoal) > 0 ? Math.round(Number(state.calorieGoal)) : (dynTarget && dynTarget.baseGoal > 0 ? Math.round(dynTarget.baseGoal) : 2200));
  const safeEaten = Math.max(0, Math.round(Number(eatenKcal) || 0));

  // Aktivität & Mahlzeiten Zusammenfassung
  const stepsVal = dynTarget && dynTarget.steps != null && Number.isFinite(Number(dynTarget.steps))
    ? Math.max(0, Math.round(Number(dynTarget.steps)))
    : 0;
  const stepsGoal = 10000;
  const stepsReached = stepsVal >= stepsGoal;
  const workoutMinutes = (() => {
    const list = (typeof getWorkouts === 'function' ? getWorkouts() : (state.workouts || [])).filter(w => w && w.date === activeDateStr);
    const sum = list.reduce((s, w) => s + (Number(w.durationMin) || Number(w.duration) || 0), 0);
    if (sum > 0) return Math.round(sum);
    if (todayWorkout) return 45;
    if (dynTarget && dynTarget.sportBonus > 0) return Math.min(180, Math.round(dynTarget.sportBonus / 7));
    return 0;
  })();

  const dayLog = (state.logs && state.logs[activeDateStr]) || { entries: [] };
  const mealKcal = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
  (Array.isArray(dayLog.entries) ? dayLog.entries : []).forEach(e => {
    if (!e) return;
    const g = typeof getEntryMealGroup === 'function' ? getEntryMealGroup(e) : 'snack';
    const k = Math.max(0, Number(e.kcal) || 0);
    if (mealKcal[g] !== undefined) mealKcal[g] += k;
    else mealKcal.snack += k;
  });

  const wheatIcon = `<svg class="w-4 h-4 text-cyan-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 22 16 8"/><path d="M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/><path d="M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/><path d="M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/></svg>`;
  const meatIcon = `<svg class="w-4 h-4 text-rose-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 12.5c0-4.5-4-8.5-9-8.5-3.2 0-5.5 2.2-5.5 5.2 0 1.4.4 2.5.4 3.8 0 3.8 2.9 7 6.8 7 4.2 0 7.3-3.1 7.3-7.5Z"/><circle cx="11.5" cy="12" r="2.2"/></svg>`;
  const avoIcon = `<svg class="w-4 h-4 text-amber-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5C8 7 5.5 11.2 5.5 14.8A6.5 6.5 0 0 0 18.5 14.8C18.5 11.2 16 7 12 2.5Z"/><circle cx="12" cy="14.8" r="2.5"/></svg>`;

  return `
    <div id="sec-dash-telemetry" class="space-y-3.5">
      ${dashRenderTelemetryHeaderAndWeek(activeDateStr)}

      <!-- Section 1: KALORIENVERBRAUCH -->
      <section id="sec-dash-cal-ring" class="telemetry-card telemetry-ring-card rounded-3xl p-3 sm:p-5 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-[11.5px] sm:text-[13px] font-bold uppercase tracking-[0.06em] text-zinc-100">Kalorienverbrauch</h2>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="syncHealthMetricsFromCloud({ dateStr: '${activeDateStr}', force: true })" title="Health aktualisieren" aria-label="Health aktualisieren"
              class="w-7 h-7 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-cyan-300 text-xs flex items-center justify-center transition">↻</button>
            <button type="button" onclick="openDashboardSection('bilanz')" class="text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 px-1.5 py-0.5 whitespace-nowrap transition">Bilanz ›</button>
          </div>
        </div>

        <div class="grid grid-cols-[minmax(0,1.06fr)_minmax(0,1fr)] gap-2 sm:gap-4 items-center">
          <!-- Left: Double Glow Ring (container-scaled, strict inner text bounds) -->
          <div class="relative flex items-center justify-center p-0.5 sm:p-1.5 min-w-0">
            <button type="button" onclick="openDashboardSection('bilanz')" aria-label="Tagesbilanz öffnen"
              class="telemetry-ring-btn relative w-full max-w-[196px] sm:max-w-[216px] aspect-square focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 rounded-full active:scale-[0.985] transition">
              <svg viewBox="0 0 200 200" class="w-full h-full telemetry-ring-svg -rotate-90 block" role="img" aria-label="Kalorienverbrauch Ring">
                <defs>
                  <linearGradient id="telCyanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#22d3ee" />
                    <stop offset="100%" stop-color="#38bdf8" />
                  </linearGradient>
                  <linearGradient id="telCoralGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#F46B7A" />
                    <stop offset="100%" stop-color="#F46B7A" />
                  </linearGradient>
                  <filter id="telCyanGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="2.8" result="blur" />
                    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                  </filter>
                  <filter id="telCoralGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="2.1" result="blur" />
                    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                  </filter>
                </defs>
                <!-- Outer Track & Cyan Glow Arc -->
                <circle cx="100" cy="100" r="${outerR}" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="7" />
                ${outerFillPct > 0 ? `<circle cx="100" cy="100" r="${outerR}" fill="none" stroke="url(#telCyanGrad)" stroke-width="7.5" stroke-linecap="round"
                  stroke-dasharray="${outerCirc.toFixed(2)}" stroke-dashoffset="${outerOffset.toFixed(2)}" filter="url(#telCyanGlow)" />` : ''}
                <!-- Subtle Telemetry Ticks between Rings -->
                ${ringTicks}
                <!-- Inner Dashed Track & Coral Glow Arc -->
                <circle cx="100" cy="100" r="${innerR}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="4" stroke-dasharray="2.5 3.5" />
                ${innerFillPct > 0 ? `<circle cx="100" cy="100" r="${innerR}" fill="none" stroke="url(#telCoralGrad)" stroke-width="5.5" stroke-linecap="round"
                  stroke-dasharray="${innerCirc.toFixed(2)}" stroke-dashoffset="${innerOffset.toFixed(2)}" filter="url(#telCoralGlow)" />` : ''}
              </svg>
              <div class="telemetry-ring-center">
                <div class="flex items-baseline justify-center gap-0.5 tabular-nums leading-none max-w-full">
                  <span class="telemetry-ring-value ${isLongActual ? 'is-long' : ''} text-white">${actualFmt}</span>
                  <span class="telemetry-ring-unit text-zinc-300 shrink-0">kcal</span>
                </div>
                <span class="telemetry-ring-label text-zinc-300 truncate max-w-full">Tatsächlich</span>
                <span class="telemetry-delta-badge telemetry-ring-pill ${isPositiveDelta ? '' : 'is-under'} rounded-full font-bold tabular-nums whitespace-nowrap max-w-full">
                  ${deltaSign}${deltaAbs.toLocaleString('de-DE')} kcal
                </span>
                <span class="telemetry-ring-sub text-zinc-400 tabular-nums whitespace-nowrap">vs. Erwartung (${ratioPct}%)</span>
              </div>
            </button>
          </div>

          <!-- Right: Legend Callouts + 2 KPI Mini-Cards + Sparkline -->
          <div class="space-y-2 min-w-0">
            <!-- Legend Callouts (clean alignment & spacing) -->
            <div class="space-y-1.5 min-w-0 pb-1.5 border-b border-white/[0.06]">
              <div class="flex items-start gap-1.5 min-w-0">
                <span class="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee] mt-1 shrink-0" aria-hidden="true"></span>
                <div class="min-w-0 leading-tight">
                  <div class="text-[11px] sm:text-xs font-bold text-cyan-300 tabular-nums leading-tight">${actualFmt} kcal</div>
                  <div class="text-[9px] sm:text-[10px] text-zinc-400 leading-tight">Tatsächlicher Verbrauch</div>
                </div>
              </div>
              <div class="flex items-start gap-1.5 min-w-0">
                <span class="w-2 h-2 rounded-full bg-rose-400 shadow-[0_0_8px_#F46B7A] mt-1 shrink-0" aria-hidden="true"></span>
                <div class="min-w-0 leading-tight">
                  <div class="text-[11px] sm:text-xs font-bold text-rose-400 tabular-nums leading-tight">${expectedFmt} kcal</div>
                  <div class="text-[9px] sm:text-[10px] text-zinc-400 leading-tight">Erwarteter Verbrauch</div>
                </div>
              </div>
            </div>

            <!-- 2 KPI Mini-Cards -->
            <div class="grid grid-cols-2 gap-1.5 min-w-0">
              <div class="telemetry-subcard rounded-2xl p-1.5 sm:p-2 space-y-1 min-w-0 overflow-hidden">
                <div class="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-orange-500/15 text-orange-400 flex items-center justify-center">
                  <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.4 2.5c.7 3.8 5.4 5.4 5.4 11.2 0 3.9-2.4 7-5.8 7s-5.8-3.1-5.8-7c0-2.6 1.4-4.4 2.8-5.8.1 1.9 1 3 2 3.4-.5-3.4 0-6.1 1.4-8.8z"/></svg>
                </div>
                <div class="text-[9px] sm:text-[9.5px] text-zinc-400 leading-tight truncate">Tatsächlich</div>
                <div class="flex flex-wrap items-baseline gap-x-0.5 text-[10.5px] sm:text-[12px] font-bold text-white tabular-nums leading-tight"><span>${actualFmt}</span><span class="text-[8.5px] sm:text-[9px] font-normal text-zinc-400">kcal</span></div>
                <div class="flex items-center gap-1 pt-0.5">
                  <div class="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden min-w-0">
                    <div class="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-400" style="width:${actualBarPct}%"></div>
                  </div>
                  <span class="text-[8.5px] sm:text-[9px] text-zinc-400 tabular-nums shrink-0">${actualBarPct}%</span>
                </div>
              </div>
              <div class="telemetry-subcard rounded-2xl p-1.5 sm:p-2 space-y-1 min-w-0 overflow-hidden">
                <div class="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-rose-500/15 text-rose-400 flex items-center justify-center">
                  <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 14 3-3 2 2 3-3"/></svg>
                </div>
                <div class="text-[9px] sm:text-[9.5px] text-zinc-400 leading-tight truncate">Erwartet</div>
                <div class="flex flex-wrap items-baseline gap-x-0.5 text-[10.5px] sm:text-[12px] font-bold text-white tabular-nums leading-tight"><span>${expectedFmt}</span><span class="text-[8.5px] sm:text-[9px] font-normal text-zinc-400">kcal</span></div>
                <div class="text-[8.5px] sm:text-[9px] text-zinc-400 pt-0.5 leading-tight truncate">Prognose</div>
              </div>
            </div>

            <!-- Sparkline -->
            <div class="telemetry-subcard rounded-2xl p-1.5 sm:p-2 space-y-1 min-w-0 overflow-hidden">
              <div class="flex items-center gap-1.5 text-[9px] sm:text-[9.5px] text-zinc-300 font-medium min-w-0">
                <span class="w-2.5 h-0.5 rounded-full bg-cyan-400 shrink-0"></span>
                <span class="leading-tight truncate">Tatsächlich vs. Erwartet</span>
              </div>
              ${sparkSvg}
            </div>
          </div>
        </div>
      </section>

      <!-- Section 2: AUFGENOMMENE MAKROS -->
      <section id="sec-dash-macros" class="telemetry-card rounded-3xl p-3 sm:p-5 space-y-3.5">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-xs sm:text-[13px] font-bold uppercase tracking-[0.06em] text-zinc-100">Aufgenommene Makros</h2>
          <button type="button" onclick="openQuickLogModal()" class="text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap transition">+ Erfassen</button>
        </div>

        <!-- Stacked Macro Distribution Bar -->
        <div class="h-3.5 w-full rounded-full bg-white/[0.06] overflow-hidden flex gap-0.5 p-0.5">
          <div class="h-full rounded-l-full ${hasMacroSum ? 'bg-cyan-400' : 'bg-cyan-400/25'} transition-all duration-500" style="width:${segC.toFixed(1)}%"></div>
          <div class="h-full ${hasMacroSum ? 'bg-rose-400' : 'bg-rose-400/25'} transition-all duration-500" style="width:${segP.toFixed(1)}%"></div>
          <div class="h-full rounded-r-full ${hasMacroSum ? 'bg-amber-400' : 'bg-amber-400/25'} transition-all duration-500" style="width:${segF.toFixed(1)}%"></div>
        </div>

        <!-- 3 Macro Cards (zero truncation on 360-430px) -->
        <div class="grid grid-cols-3 gap-1.5 sm:gap-2 min-w-0">
          <button type="button" onclick="openDashboardSection('bilanz')" class="telemetry-macro-carbs rounded-2xl p-2 sm:p-2.5 text-left space-y-1.5 hover:brightness-110 transition min-w-0 overflow-hidden">
            <div class="flex flex-col items-start sm:flex-row sm:items-center gap-1 sm:gap-1.5 min-w-0">
              <span class="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-cyan-400/20 flex items-center justify-center shrink-0">${wheatIcon}</span>
              <div class="min-w-0 leading-tight max-w-full">
                <div class="text-[clamp(0.58rem,2.55vw,0.69rem)] font-semibold text-white tracking-[-0.015em] leading-tight">Kohlenhydrate</div>
                <div class="text-[9px] sm:text-[9.5px] text-cyan-200/80">Carbs</div>
              </div>
            </div>
            <div class="flex flex-wrap items-baseline gap-x-0.5 text-[11px] sm:text-[12px] font-bold text-white tabular-nums leading-tight"><span>${cGrams} g</span><span class="font-normal text-zinc-400 text-[9px] sm:text-[10px]">/ ${cGoal > 0 ? `${cGoal} g` : '—'}</span></div>
            <div class="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div class="h-full rounded-full bg-cyan-400 transition-all duration-500" style="width:${pctC}%"></div>
            </div>
            <div class="text-[8.5px] sm:text-[9.5px] text-zinc-300 tabular-nums leading-tight">${hasMacroSum ? `${shareC}% vom Ziel` : `${pctC}% vom Ziel`}</div>
          </button>

          <button type="button" onclick="openDashboardSection('bilanz')" class="telemetry-macro-protein rounded-2xl p-2 sm:p-2.5 text-left space-y-1.5 hover:brightness-110 transition min-w-0 overflow-hidden">
            <div class="flex flex-col items-start sm:flex-row sm:items-center gap-1 sm:gap-1.5 min-w-0">
              <span class="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-rose-400/20 flex items-center justify-center shrink-0">${meatIcon}</span>
              <div class="min-w-0 leading-tight max-w-full">
                <div class="text-[clamp(0.58rem,2.55vw,0.69rem)] font-semibold text-white tracking-[-0.015em] leading-tight">Proteine</div>
                <div class="text-[9px] sm:text-[9.5px] text-rose-200/80">Protein</div>
              </div>
            </div>
            <div class="flex flex-wrap items-baseline gap-x-0.5 text-[11px] sm:text-[12px] font-bold text-white tabular-nums leading-tight"><span>${pGrams} g</span><span class="font-normal text-zinc-400 text-[9px] sm:text-[10px]">/ ${pGoal > 0 ? `${pGoal} g` : '—'}</span></div>
            <div class="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div class="h-full rounded-full bg-rose-400 transition-all duration-500" style="width:${pctP}%"></div>
            </div>
            <div class="text-[8.5px] sm:text-[9.5px] text-zinc-300 tabular-nums leading-tight">${hasMacroSum ? `${shareP}% vom Ziel` : `${pctP}% vom Ziel`}</div>
          </button>

          <button type="button" onclick="openDashboardSection('bilanz')" class="telemetry-macro-fat rounded-2xl p-2 sm:p-2.5 text-left space-y-1.5 hover:brightness-110 transition min-w-0 overflow-hidden">
            <div class="flex flex-col items-start sm:flex-row sm:items-center gap-1 sm:gap-1.5 min-w-0">
              <span class="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-amber-400/20 flex items-center justify-center shrink-0">${avoIcon}</span>
              <div class="min-w-0 leading-tight max-w-full">
                <div class="text-[clamp(0.58rem,2.55vw,0.69rem)] font-semibold text-white tracking-[-0.015em] leading-tight">Fette</div>
                <div class="text-[9px] sm:text-[9.5px] text-amber-200/80">Fats</div>
              </div>
            </div>
            <div class="flex flex-wrap items-baseline gap-x-0.5 text-[11px] sm:text-[12px] font-bold text-white tabular-nums leading-tight"><span>${fGrams} g</span><span class="font-normal text-zinc-400 text-[9px] sm:text-[10px]">/ ${fGoal > 0 ? `${fGoal} g` : '—'}</span></div>
            <div class="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div class="h-full rounded-full bg-amber-400 transition-all duration-500" style="width:${pctF}%"></div>
            </div>
            <div class="text-[8.5px] sm:text-[9.5px] text-zinc-300 tabular-nums leading-tight">${hasMacroSum ? `${shareF}% vom Ziel` : `${pctF}% vom Ziel`}</div>
          </button>
        </div>

        <div class="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 pt-2.5 border-t border-white/[0.08] text-[12.5px] sm:text-sm tabular-nums">
          <span class="text-zinc-300 font-medium">Kalorienaufnahme:</span>
          <span class="whitespace-nowrap"><strong class="text-white font-bold">${safeEaten.toLocaleString('de-DE')}</strong> <span class="text-zinc-400">/ ${intakeGoal.toLocaleString('de-DE')} kcal</span></span>
        </div>
      </section>

      <!-- Section 3: AKTIVITÄT & MAHLZEITEN -->
      <section id="sec-dash-activity-meals" class="telemetry-card rounded-3xl p-3 sm:p-5 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-xs sm:text-[13px] font-bold uppercase tracking-[0.06em] text-zinc-100">Aktivität &amp; Mahlzeiten</h2>
          <button type="button" onclick="openDashboardSection('bilanz')" class="text-[11px] font-semibold text-zinc-400 hover:text-cyan-300 whitespace-nowrap transition">Details ›</button>
        </div>
        <div class="grid grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] gap-2 sm:gap-3 text-[11.5px] sm:text-xs tabular-nums min-w-0">
          <div class="space-y-2.5 min-w-0 pr-2 border-r border-white/[0.08]">
            <div class="pl-2.5 border-l-2 border-cyan-400 space-y-0.5 min-w-0">
              <div class="text-zinc-400 text-[10.5px] sm:text-[11px]">Schritte:</div>
              <div class="text-[11.5px] sm:text-[12.5px] text-white font-semibold leading-snug">${stepsVal.toLocaleString('de-DE')} <span class="font-normal text-zinc-400 text-[10.5px] sm:text-[11px]">/ ${stepsGoal.toLocaleString('de-DE')}${stepsReached ? ' ✓' : ''}</span></div>
            </div>
            <div class="pl-2.5 border-l-2 border-rose-400 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
              <span class="text-zinc-400 text-[10.5px] sm:text-[11px]">Aktivzeit:</span>
              <span class="text-[11.5px] sm:text-[12.5px] text-white font-semibold whitespace-nowrap">${workoutMinutes} Min.</span>
            </div>
          </div>
          <div class="space-y-1.5 min-w-0">
            <div class="flex items-center justify-between gap-2 min-w-0">
              <span class="text-zinc-400 whitespace-nowrap">Frühstück:</span>
              <strong class="text-white shrink-0 whitespace-nowrap">${Math.round(mealKcal.breakfast)} kcal</strong>
            </div>
            <div class="flex items-center justify-between gap-2 min-w-0">
              <span class="text-zinc-400 whitespace-nowrap"><span class="tel-meal-long">Mittagessen:</span><span class="tel-meal-short">Mittag:</span></span>
              <strong class="text-white shrink-0 whitespace-nowrap">${Math.round(mealKcal.lunch)} kcal</strong>
            </div>
            <div class="flex items-center justify-between gap-2 min-w-0">
              <span class="text-zinc-400 whitespace-nowrap"><span class="tel-meal-long">Abendessen:</span><span class="tel-meal-short">Abend:</span></span>
              <strong class="text-white shrink-0 whitespace-nowrap">${Math.round(mealKcal.dinner)} kcal</strong>
            </div>
            ${mealKcal.snack > 0 ? `<div class="flex items-center justify-between gap-2 min-w-0">
              <span class="text-zinc-400 whitespace-nowrap">Snacks:</span>
              <strong class="text-white shrink-0 whitespace-nowrap">${Math.round(mealKcal.snack)} kcal</strong>
            </div>` : ''}
          </div>
        </div>
      </section>
    </div>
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
        class="ember-kpi-card telemetry-card text-left rounded-2xl hover:brightness-110 p-3.5 space-y-1.5 active:scale-[0.98] transition min-w-0">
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
        class="ember-kpi-card telemetry-card text-left rounded-2xl hover:brightness-110 p-3.5 space-y-1.5 active:scale-[0.98] transition min-w-0">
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
                ${pH > 0 ? `<rect x="${x}" y="${pY}" width="${barW}" height="${pH + 0.4}" fill="#F46B7A" />` : ''}
                ${cH > 0 ? `<rect x="${x}" y="${cY}" width="${barW}" height="${cH + 0.4}" fill="#22D3EE" />` : ''}
                ${fH > 0 ? `<rect x="${x}" y="${fY}" width="${barW}" height="${fH + 0.4}" fill="#F5B700" />` : ''}
              </g>`;
          } else {
            barContent = `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="#F5B700" opacity="${barOp}" />`;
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
        ? `<path fill="none" stroke="#F46B7A" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.9" d="${expectedCurveParts.join(' ')}" />`
        : '';

      svgInner = `${clipDefs.length ? `<defs>${clipDefs.join('')}</defs>` : ''}${gridSvg}${avgGoal > 0 ? `<line x1="${padL}" y1="${goalY}" x2="${W - padR}" y2="${goalY}" stroke="#22d3ee" stroke-width="1.3" stroke-dasharray="4 3" opacity="0.85" />` : ''}${barsSvg}${expectedLineSvg}`;
      const sel = series[activeIdx];
      const diff = sel.hasHealth && sel.goal > 0 ? (sel.kcal - sel.goal) : null;
      const macroReadout = sel.kcal > 0
        ? `<span class="inline-flex items-center gap-1.5 font-medium"><span class="text-cyan-300">C ${sel.c}g</span><span class="text-zinc-600">·</span><span class="text-rose-400">P ${sel.p}g</span><span class="text-zinc-600">·</span><span class="text-amber-300">F ${sel.f}g</span></span>`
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
            <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="${val > 0 ? '#22d3ee' : '#1f2937'}" opacity="${isSel ? '1' : '0.82'}"
              ${isSel ? 'stroke="#ffffff" stroke-width="1.1"' : ''} />
            ${s.workoutCount > 0 ? `<circle cx="${cx}" cy="${Math.max(padT + 3, y - 5)}" r="2.5" fill="#67e8f9" />` : ''}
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
