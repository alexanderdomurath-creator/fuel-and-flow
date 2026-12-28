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
  const wd = new Intl.DateTimeFormat(loc, { weekday: 'short' }).format(d).replace('.', '');
  const dm = loc.startsWith('en')
    ? `${parts[1]}/${parts[2]}`
    : `${String(parts[2]).padStart(2, '0')}.${String(parts[1]).padStart(2, '0')}.`;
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
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return t('common.today');
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
  const wd = new Intl.DateTimeFormat(loc, { weekday: 'short' }).format(dt).replace('.', '');
  const shortDate = loc.startsWith('en')
    ? `${wd}, ${m}/${d}`
    : `${wd}, ${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.`;
  const baseLabel = typeof formatDisplayDate === 'function' ? formatDisplayDate(dateStr) : dateStr;
  const todayStr = typeof getTodayStr === 'function' ? getTodayStr() : '';
  const yestStr = typeof getPastDateStr === 'function' ? getPastDateStr(1) : '';
  if (dateStr === todayStr || dateStr === yestStr) {
    return `${baseLabel} · ${shortDate}`;
  }
  const curYear = new Date().getFullYear();
  return y !== curYear ? `${shortDate}${loc.startsWith('en') ? '/' : ''}${String(y).slice(-2)}` : shortDate;
}

// 1. Kompakte Energy & Macro Budget Rail (Bullet-/Ledger-Chart mit einheitlicher 0–100%-Achse)
function dashFormatHcSyncTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
  const now = new Date();
  const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString(loc, { day: '2-digit', month: '2-digit' });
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
  for (let i = 0; i < 7; i++) {
    const cur = new Date(y, m - 1, d + mondayOffset + i, 12, 0, 0);
    const cy = cur.getFullYear();
    const cm = String(cur.getMonth() + 1).padStart(2, '0');
    const cd = String(cur.getDate()).padStart(2, '0');
    arr.push(`${cy}-${cm}-${cd}`);
  }
  return arr;
}

function dashGetIsoWeek(dateStr) {
  const parts = String(dateStr || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return 1;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

function dashFormatWeekRange(weekDates) {
  if (!Array.isArray(weekDates) || weekDates.length === 0) return '';
  const monthsShort = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const [sy, sm, sd] = weekDates[0].split('-').map(Number);
  const [ey, em, ed] = weekDates[weekDates.length - 1].split('-').map(Number);
  if (sm === em && sy === ey) {
    return `${sd}. – ${ed}. ${monthsShort[em - 1]}`;
  }
  if (sy !== ey) {
    return `${sd}. ${monthsShort[sm - 1]} ${String(sy).slice(-2)} – ${ed}. ${monthsShort[em - 1]} ${String(ey).slice(-2)}`;
  }
  return `${sd}. ${monthsShort[sm - 1]} – ${ed}. ${monthsShort[em - 1]}`;
}

function dashShiftWeek(deltaWeeks) {
  const todayStr = typeof getTodayStr === 'function' ? getTodayStr() : '';
  const current = (typeof state !== 'undefined' && state && state.selectedDate) || todayStr;
  const currentWeek = dashGetWeekDates(todayStr);
  const shownWeek = dashGetWeekDates(current);
  if (deltaWeeks > 0 && shownWeek[0] >= currentWeek[0]) {
    return;
  }
  let target = dashShiftDateStr(current, deltaWeeks * 7);
  if (todayStr && target > todayStr) target = todayStr;
  dashSelectWeekDate(target);
}

function dashFormatLongGreetingDate(dateStr) {
  const safe = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? dateStr
    : (typeof getTodayStr === 'function' ? getTodayStr() : '');
  const parts = safe.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return t('common.today');
  const dt = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
  const todayStr = typeof getTodayStr === 'function' ? getTodayStr() : '';
  const yestStr = typeof getPastDateStr === 'function' ? getPastDateStr(1) : '';
  const wdShort = new Intl.DateTimeFormat(loc, { weekday: 'short' }).format(dt).replace('.', '');
  const prefix = safe === todayStr ? t('common.today') : (safe === yestStr ? t('common.yesterday') : wdShort);
  const dayMonth = new Intl.DateTimeFormat(loc, { month: 'long', day: 'numeric' }).format(dt);
  return `${prefix} · ${dayMonth}`;
}

function dashFormatCompactGreetingDate(dateStr) {
  const safe = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? dateStr
    : (typeof getTodayStr === 'function' ? getTodayStr() : '');
  const parts = safe.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return t('common.today');
  const dt = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
  const wd = new Intl.DateTimeFormat(loc, { weekday: 'short' }).format(dt).replace('.', '');
  if (loc.startsWith('en')) {
    return `${wd}, ${parts[1]}/${parts[2]}`;
  }
  return `${wd}, ${String(parts[2]).padStart(2, '0')}.${String(parts[1]).padStart(2, '0')}.`;
}

function dashSelectWeekDate(dateStr) {
  if (!dateStr || typeof state === 'undefined') return;
  if (typeof setSelectedDate === 'function') {
    setSelectedDate(dateStr);
    return;
  }
  const todayStr = typeof getTodayStr === 'function' ? getTodayStr() : '';
  state.selectedDate = (todayStr && dateStr > todayStr) ? todayStr : dateStr;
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

  return `<svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="${escapeHtmlAttr(t('dash.sparklineAria'))}">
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
  const todayStr = typeof getTodayStr === 'function' ? getTodayStr() : '';
  const yestStr = typeof getPastDateStr === 'function' ? getPastDateStr(1) : dashShiftDateStr(todayStr, -1);
  const safeDate = dateStr || (typeof state !== 'undefined' && state.selectedDate) || todayStr;
  const prof = typeof getUserProfile === 'function' ? getUserProfile() : {};
  const userName = String(prof.name || '').trim() || 'Alex';
  const photoUrl = typeof getProfilePhotoUrl === 'function' ? getProfilePhotoUrl() : '';
  const streakDays = typeof getAppStreakDays === 'function' ? getAppStreakDays() : 0;
  const weekDates = dashGetWeekDates(safeDate);
  const currentWeekMonday = dashGetWeekDates(todayStr)[0];
  const isCurrentWeek = weekDates[0] >= currentWeekMonday;
  const isTodaySelected = safeDate === todayStr;
  const isYestSelected = safeDate === yestStr;
  const isoWeek = dashGetIsoWeek(weekDates[3] || safeDate);
  const weekRangeLabel = dashFormatWeekRange(weekDates);
  const wdShort = (typeof EmberI18n !== 'undefined' && typeof EmberI18n.getShortWeekdays === 'function')
    ? EmberI18n.getShortWeekdays()
    : ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const longDate = dashFormatLongGreetingDate(safeDate);
  const shortDate = dashFormatCompactGreetingDate(safeDate);

  const avatarInner = photoUrl
    ? `<img src="${photoUrl}" alt="${escapeHtmlAttr(userName)}" class="w-full h-full object-cover" />`
    : `<span class="text-sm font-bold text-cyan-200">${escapeHtmlAttr(userName.charAt(0).toUpperCase())}</span>`;

  const dayPills = weekDates.map(d => {
    const [y, m, day] = d.split('-').map(Number);
    const wd = wdShort[new Date(y, m - 1, day, 12, 0, 0).getDay()];
    const active = d === safeDate;
    const isFuture = todayStr && d > todayStr;
    return `<button type="button" onclick="dashSelectWeekDate('${d}')" aria-pressed="${active ? 'true' : 'false'}" ${isFuture ? 'disabled' : ''}
      class="telemetry-day-pill flex flex-col items-center justify-center py-1.5 sm:py-2 px-0.5 sm:px-1 rounded-xl min-w-0 ${active ? 'is-active text-white' : (isFuture ? 'text-zinc-700 opacity-40 cursor-not-allowed' : 'text-zinc-400 hover:text-zinc-200')}">
      <span class="text-[10px] sm:text-[11px] font-medium leading-none ${active ? 'text-zinc-200' : (isFuture ? 'text-zinc-700' : 'text-zinc-400')}">${wd}</span>
      <span class="text-[13px] sm:text-[15px] font-bold leading-none mt-1 sm:mt-1.5 tabular-nums ${active ? 'text-white' : (isFuture ? 'text-zinc-600' : 'text-zinc-200')}">${day}</span>
    </button>`;
  }).join('');

  return `
    <div id="sec-dash-telemetry-top" class="space-y-3 pt-0.5">
      <div class="flex items-center justify-between gap-2 min-w-0">
        <div class="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 text-left">
          <button type="button" onclick="openProfileModal()" class="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full overflow-hidden bg-gradient-to-br from-slate-600 to-slate-800 border border-white/15 flex items-center justify-center shadow-lg hover:border-cyan-400/40 transition" title="${escapeHtmlAttr(t('dash.profileTooltip'))}" aria-label="${escapeHtmlAttr(t('dash.profileAria'))}">
            ${avatarInner}
          </button>
          <div class="min-w-0 flex-1">
            <button type="button" onclick="openProfileModal()" class="block max-w-full text-left text-[clamp(1.02rem,4.4vw,1.35rem)] font-bold text-white leading-tight truncate hover:text-cyan-200 transition">${escapeHtmlAttr(t('dash.greeting', { name: userName }))}</button>
            <div class="flex items-center gap-1.5 mt-0.5 min-w-0">
              <button type="button" onclick="openProfileModal()" class="text-[11.5px] sm:text-xs text-zinc-400 hover:text-zinc-200 whitespace-nowrap transition">
                <span class="tel-date-long">${escapeHtmlAttr(longDate)}</span>
                <span class="tel-date-short">${escapeHtmlAttr(shortDate)}</span>
              </button>
              <span class="text-zinc-600 text-[10px] leading-none shrink-0" aria-hidden="true">·</span>
              <button type="button" id="telemetryVersionBtn" onclick="onHeaderVersionClick()" title="${escapeHtmlAttr(t('header.versionCheckTitle'))}" aria-label="${escapeHtmlAttr(t('header.versionAria'))}"
                class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums text-zinc-500 hover:text-zinc-300 hover:bg-card/80 transition shrink-0">
                <span id="telemetryVersionDot" class="w-1.5 h-1.5 rounded-full bg-zinc-500"></span>
                <span id="telemetryVersionLabel"></span>
              </button>
            </div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button type="button" onclick="switchTab('habits')" class="telemetry-streak-pill inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold text-zinc-100 whitespace-nowrap shrink-0 hover:border-cyan-400/40 transition">
            <svg class="w-3.5 h-3.5 text-sky-400 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.4 2.5c.7 3.8 5.4 5.4 5.4 11.2 0 3.9-2.4 7-5.8 7s-5.8-3.1-5.8-7c0-2.6 1.4-4.4 2.8-5.8.1 1.9 1 3 2 3.4-.5-3.4 0-6.1 1.4-8.8z"/></svg>
            <span class="tabular-nums">${streakDays} ${streakDays === 1 ? 'Tag' : 'Tage'}<span class="hidden sm:inline"> Streak</span></span>
          </button>
          <button type="button" onclick="openReminderSettingsModal('inbox')" aria-label="${escapeHtmlAttr(t('header.remindersAria'))}" title="${escapeHtmlAttr(t('header.remindersTitle'))}"
            class="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-zinc-200 hover:text-cyan-300 hover:bg-white/5 transition shrink-0">
            <svg class="w-[18px] h-[18px] sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="space-y-2 border-b border-white/[0.08] pb-3">
        <div class="flex items-center justify-between gap-2 min-w-0">
          <span class="text-[11px] font-medium text-zinc-400 truncate tabular-nums">KW ${isoWeek} · ${escapeHtmlAttr(weekRangeLabel)}</span>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="dashSelectWeekDate('${yestStr}')" aria-pressed="${isYestSelected ? 'true' : 'false'}" ${isYestSelected ? 'disabled' : ''}
              class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition ${isYestSelected ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-200 cursor-default' : 'bg-card border-border text-zinc-300 hover:text-white hover:bg-cardHover'}">Gestern</button>
            <button type="button" onclick="dashSelectWeekDate('${todayStr}')" aria-pressed="${isTodaySelected ? 'true' : 'false'}" ${isTodaySelected ? 'disabled' : ''}
              class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition ${isTodaySelected ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-200 cursor-default' : 'bg-card border-border text-zinc-300 hover:text-white hover:bg-cardHover'}">Heute</button>
          </div>
        </div>
        <div class="flex items-center gap-1">
          <button type="button" onclick="dashShiftWeek(-1)" aria-label="Vorherige Woche" title="Vorherige Woche (−7 Tage)"
            class="w-7 h-10 shrink-0 rounded-xl flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/5 transition text-base leading-none">‹</button>
          <div class="flex-1 grid grid-cols-7 gap-0.5 sm:gap-1 min-w-0">
            ${dayPills}
          </div>
          <button type="button" onclick="dashShiftWeek(1)" aria-label="Nächste Woche" title="Nächste Woche (+7 Tage)" ${isCurrentWeek ? 'disabled' : ''}
            class="w-7 h-10 shrink-0 rounded-xl flex items-center justify-center text-base leading-none transition ${isCurrentWeek ? 'text-zinc-700 opacity-35 cursor-not-allowed' : 'text-zinc-400 hover:text-white hover:bg-white/5'}">›</button>
        </div>
      </div>
    </div>`;
}

let _dashRingState = { active: null, hovered: null, hideTimer: null, anchorEl: null, pointer: null };
let _dashRingDetails = {};
let _dashRingAbort = null;

function dashEscapeRingHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function dashCleanupRingListeners() {
  dashCancelHideRingDetail();
  if (_dashRingAbort) {
    try { _dashRingAbort.abort(); } catch (e) {}
    _dashRingAbort = null;
  }
}

function dashEnsureRingListeners() {
  if (typeof document === 'undefined') return;
  if (_dashRingAbort) return;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  _dashRingAbort = controller || { abort() {} };
  const opts = controller ? { signal: controller.signal } : undefined;
  const passiveOpts = controller ? { signal: controller.signal, passive: true } : { passive: true };

  document.addEventListener('click', (ev) => {
    if (!_dashRingState.active) return;
    const target = ev && ev.target;
    if (target && typeof target.closest === 'function') {
      if (target.closest('[data-ring-key]') || target.closest('#dashRingTooltip')) return;
    }
    dashCloseRingDetail();
  }, opts);

  document.addEventListener('keydown', (ev) => {
    if (ev && ev.key === 'Escape' && (_dashRingState.active || _dashRingState.hovered)) {
      dashCloseRingDetail();
    }
  }, opts);

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('scroll', () => {
      if (_dashRingState.active || _dashRingState.hovered) dashCloseRingDetail();
    }, passiveOpts);
    window.addEventListener('resize', () => {
      if (_dashRingState.active || _dashRingState.hovered) dashCloseRingDetail();
    }, passiveOpts);
  }
}

/**
 * Zentraler Renderer für die kompakten, kontextbezogenen Mini-Pop-ups
 * der Kalorien-Bilanz (max. 1–3 Zeilen, ohne Fließtext-Block).
 */
function renderBalancePopover(payload) {
  if (!payload) return '';
  const color = dashEscapeRingHtml(payload.color || '#22d3ee');
  const title = dashEscapeRingHtml(payload.title || '');
  const headline = dashEscapeRingHtml(payload.headline || '');
  const subtitle = payload.subtitle ? dashEscapeRingHtml(payload.subtitle) : '';
  const detailLine = payload.detail ? dashEscapeRingHtml(payload.detail) : '';
  const isPinned = !!payload.isPinned;

  return `
    <div class="flex items-center justify-between gap-2.5">
      <div class="flex items-center gap-1.5 min-w-0">
        <span class="w-2 h-2 rounded-full shrink-0" style="background:${color};box-shadow:0 0 6px ${color}" aria-hidden="true"></span>
        <span class="text-[11.5px] font-semibold text-white leading-tight truncate">${title}</span>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <span class="text-[12px] font-extrabold tabular-nums leading-tight whitespace-nowrap" style="color:${color}">${headline}</span>
        ${isPinned ? `<button type="button" onclick="dashCloseRingDetail()" aria-label="${escapeHtmlAttr(t('dash.closeDetailsAria'))}" class="w-4 h-4 rounded-full bg-white/10 hover:bg-white/20 text-zinc-200 text-[10px] leading-none flex items-center justify-center transition">×</button>` : ''}
      </div>
    </div>
    ${subtitle ? `<div class="mt-0.5 pl-3.5 text-[10.5px] text-zinc-300/90 tabular-nums leading-snug truncate">${subtitle}</div>` : ''}
    ${detailLine ? `<div class="mt-0.5 pl-3.5 text-[10px] text-zinc-400 tabular-nums leading-snug truncate">${detailLine}</div>` : ''}`;
}

function dashRenderRingTooltipContent(key) {
  const d = _dashRingDetails && _dashRingDetails[key];
  if (!d) return '';
  return renderBalancePopover({
    color: d.color,
    title: d.title,
    headline: d.headline,
    subtitle: d.subtitle || '',
    detail: d.detail || '',
    isPinned: _dashRingState.active === key
  });
}

function dashFindRingAnchor(key) {
  if (typeof document === 'undefined' || !key) return null;
  if (_dashRingState.anchorEl && document.contains(_dashRingState.anchorEl) && _dashRingState.anchorEl.getAttribute('data-ring-key') === key) {
    return _dashRingState.anchorEl;
  }
  return document.querySelector(`#sec-dash-cal-ring [data-ring-key="${key}"]`);
}

function dashPositionBalancePopover(tip, anchorEl, pointer) {
  if (!tip || typeof window === 'undefined') return;
  const vw = window.innerWidth || 0;
  const vh = window.innerHeight || 0;
  if (!vw || !vh) return;

  const rect = tip.getBoundingClientRect();
  const tw = rect.width || 190;
  const th = rect.height || 48;
  const margin = 10;
  const offset = 12;

  let ax = vw / 2;
  let ay = vh / 2;
  let anchorRect = null;

  if (pointer && Number.isFinite(pointer.x) && Number.isFinite(pointer.y)) {
    ax = pointer.x;
    ay = pointer.y;
  } else if (anchorEl && typeof anchorEl.getBoundingClientRect === 'function') {
    anchorRect = anchorEl.getBoundingClientRect();
    ax = anchorRect.left + anchorRect.width / 2;
    ay = anchorRect.top + anchorRect.height / 2;
  }

  let left = ax - tw / 2;
  let top;

  if (anchorRect && !pointer) {
    // Bei Klick/Tastatur bevorzugt unterhalb des Ziels (oder oberhalb, falls unten zu wenig Platz)
    const spaceAbove = anchorRect.top - margin;
    const spaceBelow = vh - anchorRect.bottom - margin;
    if (anchorRect.top < vh * 0.45 && spaceBelow >= th + offset) {
      top = anchorRect.bottom + 8;
    } else if (spaceAbove >= th + offset) {
      top = anchorRect.top - th - 8;
    } else {
      top = anchorRect.bottom + 8;
    }
  } else {
    // Bei Maus-Hover bevorzugt knapp oberhalb des Zeigers
    top = ay - th - offset;
    if (top < margin) top = ay + offset + 4;
  }

  // Viewport-Clamping (nie abschneiden)
  left = Math.max(margin, Math.min(vw - tw - margin, left));
  top = Math.max(margin, Math.min(vh - th - margin, top));

  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
}

function dashApplyRingVisualState() {
  if (typeof document === 'undefined') return;
  const activeKey = _dashRingState.active || _dashRingState.hovered || null;
  const svg = document.getElementById('dashRingSvg');
  if (svg) svg.classList.toggle('has-active', !!activeKey);

  document.querySelectorAll('#sec-dash-cal-ring .tel-seg-visual').forEach(el => {
    const segKey = el.getAttribute('data-seg-visual');
    const isSegActive = !!activeKey && (segKey === activeKey || (activeKey === 'total' && (segKey === 'bmr' || segKey === 'activity')));
    el.classList.toggle('is-active', isSegActive);
  });
  document.querySelectorAll('#sec-dash-cal-ring [data-ring-key]').forEach(el => {
    const k = el.getAttribute('data-ring-key');
    const isSelected = !!activeKey && k === activeKey;
    el.classList.toggle('is-active', isSelected);
    if (el.getAttribute('role') === 'button' || el.tagName === 'BUTTON') {
      el.setAttribute('aria-pressed', _dashRingState.active === k ? 'true' : 'false');
    }
  });

  const tip = document.getElementById('dashRingTooltip');
  if (!tip) return;
  if (activeKey && _dashRingDetails[activeKey]) {
    tip.innerHTML = dashRenderRingTooltipContent(activeKey);
    tip.classList.add('is-visible');
    tip.setAttribute('aria-hidden', 'false');
    const anchorEl = dashFindRingAnchor(activeKey);
    const pointer = _dashRingState.active === activeKey ? null : _dashRingState.pointer;
    dashPositionBalancePopover(tip, anchorEl, pointer);
  } else {
    tip.classList.remove('is-visible');
    tip.setAttribute('aria-hidden', 'true');
  }
}

function dashCancelHideRingDetail() {
  if (_dashRingState.hideTimer) {
    clearTimeout(_dashRingState.hideTimer);
    _dashRingState.hideTimer = null;
  }
}

function dashHoverRingDetail(key, ev) {
  dashCancelHideRingDetail();
  if (!_dashRingDetails[key]) return;
  _dashRingState.hovered = key;
  if (ev && ev.currentTarget) _dashRingState.anchorEl = ev.currentTarget;
  if (ev && Number.isFinite(ev.clientX) && Number.isFinite(ev.clientY) && (ev.clientX || ev.clientY)) {
    _dashRingState.pointer = { x: ev.clientX, y: ev.clientY };
  } else {
    _dashRingState.pointer = null;
  }
  dashApplyRingVisualState();
}

function dashMoveRingDetail(key, ev) {
  if (!_dashRingState.hovered || _dashRingState.hovered !== key || _dashRingState.active === key) return;
  if (ev && Number.isFinite(ev.clientX) && Number.isFinite(ev.clientY)) {
    _dashRingState.pointer = { x: ev.clientX, y: ev.clientY };
    const tip = typeof document !== 'undefined' ? document.getElementById('dashRingTooltip') : null;
    if (tip && tip.classList.contains('is-visible')) {
      dashPositionBalancePopover(tip, _dashRingState.anchorEl, _dashRingState.pointer);
    }
  }
}

function dashScheduleHideRingDetail() {
  dashCancelHideRingDetail();
  _dashRingState.hideTimer = setTimeout(() => {
    _dashRingState.hovered = null;
    _dashRingState.pointer = null;
    dashApplyRingVisualState();
  }, 140);
}

function dashToggleRingDetail(key, ev) {
  dashCancelHideRingDetail();
  if (!_dashRingDetails[key]) return;
  if (_dashRingState.active === key) {
    _dashRingState.active = null;
    _dashRingState.hovered = null;
    _dashRingState.anchorEl = null;
    _dashRingState.pointer = null;
  } else {
    _dashRingState.active = key;
    _dashRingState.anchorEl = (ev && ev.currentTarget) ? ev.currentTarget : dashFindRingAnchor(key);
    _dashRingState.pointer = null;
  }
  dashApplyRingVisualState();
}

function dashCloseRingDetail() {
  dashCancelHideRingDetail();
  _dashRingState.active = null;
  _dashRingState.hovered = null;
  _dashRingState.anchorEl = null;
  _dashRingState.pointer = null;
  dashApplyRingVisualState();
}

function dashRingKeydown(ev, key) {
  if (!ev) return;
  if (ev.key === 'Enter' || ev.key === ' ') {
    ev.preventDefault();
    dashToggleRingDetail(key);
  }
}

/**
 * Ermittelt einen realistischen erwarteten Tages-Gesamtbedarf (aufgeteilt in
 * Grundbedarf und Aktivität) mit mehrstufiger Fallback-Hierarchie:
 * 1. Primär: Gleitender Durchschnitt der letzten bis zu 7 abgeschlossenen Tage
 *    aus `state.healthMetrics` (nur plausible Tageswerte >= 1.200 kcal).
 * 2. Sekundär (History-Fallback): Durchschnittliche Tages-Kalorienaufnahme
 *    der letzten bis zu 7 Tage aus `state.logs` (falls >= 1.200 kcal).
 * 3. Tertiär (Profil-Fallback): Profil-Grundbedarf (Mifflin-St Jeor) +
 *    typischer Aktivitätsanteil aus `fallbackBaseTdee` bzw. `state.calorieGoal`.
 *
 * Alle Ausgabewerte sind ganzzahlig, >= 0 und frei von NaN/Infinity.
 */
function dashEstimateExpectedDailyNeed(dateStr, dynTarget, now = new Date()) {
  const safeNum = (v, fb = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fb;
  };
  const activeDate = dateStr || (typeof state !== 'undefined' && state && state.selectedDate) || (typeof getTodayStr === 'function' ? getTodayStr() : '');
  const todayStr = typeof getTodayStr === 'function' ? getTodayStr(now) : activeDate;
  const isToday = activeDate === todayStr;
  const isPast = activeDate < todayStr;
  const isFuture = activeDate > todayStr;

  // Profil-Basiswerte (sicher ohne NaN)
  const weightKg = Math.max(30, safeNum(dynTarget && dynTarget.weightKg, 74));
  const heightCm = Math.max(120, safeNum(dynTarget && dynTarget.heightCm, 175));
  const age = Math.max(12, Math.min(110, safeNum(dynTarget && dynTarget.age, 35)));
  const sex = (dynTarget && dynTarget.sex === 'female') ? 'female' : ((dynTarget && dynTarget.sex === 'diverse') ? 'diverse' : 'male');
  const sexOffset = sex === 'female' ? -161 : (sex === 'diverse' ? -78 : 5);
  const rawProfileBmr = 10 * weightKg + 6.25 * heightCm - 5 * age + sexOffset;
  const profileBmr = Math.max(1000, Math.round(safeNum(rawProfileBmr, 1650)));

  const fbCalc = dynTarget && dynTarget.fallbackCalc;
  const hasExplicitFallback = !!(fbCalc && Number.isFinite(Number(fbCalc.baseTdee)) && Number(fbCalc.baseTdee) > 0);
  const fallbackWorkout = hasExplicitFallback ? Math.max(0, Math.round(safeNum(fbCalc.workoutKcal, 0))) : 0;
  const profileTotal = Math.max(
    1200,
    Math.round(safeNum(hasExplicitFallback ? fbCalc.baseTdee : (dynTarget && dynTarget.fallbackBaseTdee), safeNum(typeof state !== 'undefined' && state && state.calorieGoal, 2000)))
  );
  const profileActive = Math.max(0, profileTotal - profileBmr) + fallbackWorkout;

  // 1) Primär: Plausible Health-Connect-Tageswerte der letzten 7 Tage vor activeDate
  const hmMap = (typeof state !== 'undefined' && state && state.healthMetrics && typeof state.healthMetrics === 'object')
    ? state.healthMetrics
    : {};
  const hcTotals = [];
  const hcSplits = [];
  for (let i = 1; i <= 7; i++) {
    const d = dashShiftDateStr(activeDate, -i);
    const rec = hmMap[d];
    if (!rec) continue;
    const tRaw = safeNum(rec.total_calories, NaN);
    if (!Number.isFinite(tRaw) || tRaw < 1200) continue;
    const t = Math.round(tRaw);
    hcTotals.push(t);
    const aRaw = safeNum(rec.active_calories, NaN);
    if (Number.isFinite(aRaw) && aRaw >= 0 && aRaw < t) {
      const a = Math.round(aRaw);
      hcSplits.push({ bmr: Math.max(0, t - a), act: a });
    }
  }

  let expectedBmrKcal = Math.min(profileBmr, profileTotal);
  let expectedActiveKcal = profileTotal > expectedBmrKcal ? (profileTotal - expectedBmrKcal) : profileActive;
  let expectedTotalKcal = expectedBmrKcal + expectedActiveKcal;
  let expectedSource = 'profile';
  let expectedSourceLabel = t('dash.sourceProfileFactor');
  let historyDaysUsed = 0;

  if (hcTotals.length > 0) {
    const avgTotal = Math.round(hcTotals.reduce((s, v) => s + v, 0) / hcTotals.length);
    if (hcSplits.length > 0) {
      const avgAct = Math.round(hcSplits.reduce((s, x) => s + x.act, 0) / hcSplits.length);
      const safeAct = Math.max(0, Math.min(avgTotal, avgAct));
      expectedBmrKcal = Math.max(0, avgTotal - safeAct);
      expectedActiveKcal = safeAct;
    } else {
      expectedBmrKcal = Math.min(avgTotal, profileBmr);
      expectedActiveKcal = Math.max(0, avgTotal - expectedBmrKcal);
    }
    expectedTotalKcal = expectedBmrKcal + expectedActiveKcal;
    expectedSource = 'history_hc_avg';
    historyDaysUsed = hcTotals.length;
    expectedSourceLabel = t('dash.sourceAvgHcDays', { count: historyDaysUsed, unit: historyDaysUsed === 1 ? t('dash.daySingular') : t('dash.dayPlural') });
  } else {
    // 2) Fallback: Vortages-/7-Tage-Aufnahme aus state.logs
    const logsMap = (typeof state !== 'undefined' && state && state.logs && typeof state.logs === 'object')
      ? state.logs
      : {};
    const intakeTotals = [];
    for (let i = 1; i <= 7; i++) {
      const d = dashShiftDateStr(activeDate, -i);
      const dayLog = logsMap[d];
      if (!dayLog || !Array.isArray(dayLog.entries) || dayLog.entries.length === 0) continue;
      const sum = dayLog.entries.reduce((s, e) => s + Math.max(0, safeNum(e && e.kcal, 0)), 0);
      if (sum >= 1200) intakeTotals.push(Math.round(sum));
    }
    if (intakeTotals.length > 0) {
      const avgIntake = Math.round(intakeTotals.reduce((s, v) => s + v, 0) / intakeTotals.length);
      expectedBmrKcal = Math.min(avgIntake, profileBmr);
      expectedActiveKcal = Math.max(0, avgIntake - expectedBmrKcal);
      expectedTotalKcal = expectedBmrKcal + expectedActiveKcal;
      expectedSource = 'history_intake';
      historyDaysUsed = intakeTotals.length;
      expectedSourceLabel = t('dash.sourceAvgIntakeDays', { count: historyDaysUsed, unit: historyDaysUsed === 1 ? t('dash.daySingular') : t('dash.dayPlural') });
    }
  }

  // Tagesfortschritt (für transparente Tooltip-Info & Tagesende-Übergabe)
  let dayFraction = isPast ? 1 : 0;
  if (isToday) {
    if (typeof getDailyCalorieCurveProgress === 'function') {
      const prog = getDailyCalorieCurveProgress(activeDate, now);
      dayFraction = Math.max(0, Math.min(1, safeNum(prog && prog.dayFraction, 0.5)));
    } else {
      const mins = now.getHours() * 60 + now.getMinutes();
      dayFraction = Math.max(0, Math.min(1, mins / 1440));
    }
  }

  return {
    activeDate,
    isToday,
    isPast,
    isFuture,
    dayFraction,
    expectedBmrKcal: Math.max(0, Math.round(expectedBmrKcal)),
    expectedActiveKcal: Math.max(0, Math.round(expectedActiveKcal)),
    expectedTotalKcal: Math.max(0, Math.round(expectedTotalKcal)),
    expectedSource,
    expectedSourceLabel,
    historyDaysUsed
  };
}

const CALORIE_THRESHOLD = 2000;

function dashComputeBalanceModel(ctx) {
  const { dateStr, eatenKcal, effectiveCalorieGoal, dynTarget, todayWorkout } = ctx;
  const activeDateStr = dateStr || (typeof state !== 'undefined' && state && state.selectedDate) || (typeof getTodayStr === 'function' ? getTodayStr() : '');
  const hasHealth = !!(dynTarget && dynTarget.hasHealthCalories);

  const rawBmr = hasHealth ? Math.max(0, Math.round(Number(dynTarget.baseTdee != null ? dynTarget.baseTdee : dynTarget.bmr) || 0)) : 0;
  const rawActivity = hasHealth ? Math.max(0, Math.round(Number(dynTarget.sportBonus) || 0)) : 0;
  const rawTotal = hasHealth ? Math.max(0, Math.round(Number(dynTarget.totalBurned) || (rawBmr + rawActivity))) : 0;

  const est = dashEstimateExpectedDailyNeed(activeDateStr, dynTarget);

  let bmrKcal = 0;
  let activityKcal = 0;
  let isExpected = false;
  let sourceLabel = t('dash.sourceEstimateProfile');
  let statusBadge = t('dash.sourceEstimate');
  let convergenceMode = 'none';
  // Aktueller Health-Connect-Stand je Komponente (Basis für Delta-Bogen & „(aktuell …)“-Anzeigen)
  let actualBmrKcal = 0;
  let actualActKcal = 0;

  // Konvergenzlogik:
  // - Vergangene Tage mit Health-Daten behalten unverändert den gemessenen Wert.
  // - Laufende Tage (heute) nutzen erwarteten Grundbedarf/Aktivität, bis der
  //   tatsächliche Health-Connect-Wert sie erreicht bzw. übersteigt (Math.max je
  //   Komponente) oder der Tag kurz vor Abschluss steht (>= 23:00 Uhr bei plausiblem Wert).
  if (hasHealth) {
    let hcBmr = 0;
    let hcAct = 0;
    let hcLabel = 'Health Connect';
    if (dynTarget.hasTotal && dynTarget.hasActive) {
      hcBmr = rawBmr;
      hcAct = rawActivity;
      hcLabel = 'Health Connect';
    } else if (dynTarget.hasTotal) {
      hcBmr = rawTotal;
      hcAct = 0;
      hcLabel = t('dash.sourceHealthNoSplit');
    } else if (dynTarget.hasActive) {
      hcBmr = est.expectedBmrKcal;
      hcAct = rawActivity;
      hcLabel = t('dash.sourceExpectedBaseHcAct');
    }

    const hcCombined = hcBmr + hcAct;
    actualBmrKcal = hcBmr;
    actualActKcal = hcAct;
    const isDayNearlyDone = est.isToday && est.dayFraction >= 0.96 && hcCombined >= Math.round(est.expectedBmrKcal * 0.8);

    if (est.isPast) {
      // Abgeschlossene Tage nie künstlich verfälschen
      bmrKcal = hcBmr;
      activityKcal = hcAct;
      isExpected = !dynTarget.hasTotal && dynTarget.hasActive;
      sourceLabel = hcLabel;
      statusBadge = isExpected ? t('dash.sourceHealthExpected') : t('dash.sourceHealth');
      convergenceMode = 'past_actual';
    } else if (hcCombined >= est.expectedTotalKcal || isDayNearlyDone) {
      // Tatsächlicher Health-Wert hat den Erwartungswert erreicht/übertroffen
      bmrKcal = hcBmr;
      activityKcal = hcAct;
      isExpected = false;
      sourceLabel = hcLabel;
      statusBadge = t('dash.sourceHealth');
      convergenceMode = isDayNearlyDone ? 'actual_day_end' : 'actual_reached';
    } else {
      // Laufender Tag mit noch unvollständigem Health-Sync:
      // Komponentenweise Annäherung per Math.max -> wächst bei steigender Aktivität sofort mit.
      bmrKcal = Math.max(hcBmr, est.expectedBmrKcal);
      activityKcal = Math.max(hcAct, est.expectedActiveKcal);
      isExpected = true;
      sourceLabel = t('dash.sourceExpectedPrefix', { src: est.expectedSourceLabel });
      statusBadge = t('dash.sourceHealthExpected');
      convergenceMode = 'converging';
    }
  } else {
    const fbCalc = dynTarget && dynTarget.fallbackCalc;
    if (fbCalc && fbCalc.isComplete && Number.isFinite(Number(fbCalc.baseTdee)) && Number(fbCalc.baseTdee) > 0) {
      const fbBmr = Math.max(0, Math.round(Number(fbCalc.bmr) || 0));
      const fbBase = Math.max(fbBmr, Math.round(Number(fbCalc.baseTdee) || 0));
      const fbWorkout = Math.max(0, Math.round(Number(fbCalc.workoutKcal) || 0));
      bmrKcal = fbBmr;
      activityKcal = Math.max(0, fbBase - fbBmr) + fbWorkout;
      isExpected = false;
      sourceLabel = fbWorkout > 0 ? 'Berechnet (Profil + Workout)' : 'Berechnet (Profil)';
      statusBadge = 'Berechnet';
      convergenceMode = 'calculated_fallback';
    } else {
      bmrKcal = est.expectedBmrKcal;
      activityKcal = est.expectedActiveKcal;
      isExpected = true;
      sourceLabel = (fbCalc && !fbCalc.isComplete)
        ? `Standardwert (Profil unvollständig: ${(fbCalc.missingFields || []).join(', ')})`
        : t('dash.sourceEstimatePrefix', { src: est.expectedSourceLabel });
      statusBadge = (fbCalc && !fbCalc.isComplete) ? 'Standardwert' : 'Berechnet';
      convergenceMode = 'no_health';
    }
  }

  const baseNeed = Number.isFinite(Number(bmrKcal)) ? Math.max(0, Math.round(Number(bmrKcal))) : 0;
  const activityNeed = Number.isFinite(Number(activityKcal)) ? Math.max(0, Math.round(Number(activityKcal))) : 0;
  bmrKcal = baseNeed;
  activityKcal = activityNeed;
  const totalExpenditure = baseNeed + activityNeed;
  const totalNeed = totalExpenditure;

  // Delta-Bogen: Differenz zwischen erwartetem Bedarf und aktuellem Health-Stand.
  // Nur bei laufendem Tag mit aktivem Erwartungswert UND vorhandenen HC-Daten; löst sich bei actual >= expected auf (0).
  const actualKcal = Math.max(0, actualBmrKcal + actualActKcal);
  const expectedKcal = totalNeed;
  const showActual = hasHealth && isExpected && actualKcal > 0;
  const gapKcal = showActual ? Math.max(0, expectedKcal - actualKcal) : 0;
  const actualFrac = totalNeed > 0 ? (showActual ? Math.min(1, actualKcal / totalNeed) : 1) : 1;
  const safeEaten = Math.max(0, Math.round(Number(eatenKcal) || 0));
  const isHighIntakeMode = safeEaten >= CALORIE_THRESHOLD;
  const intakeGoal = (hasHealth && !isExpected && effectiveCalorieGoal > 0)
    ? Math.round(effectiveCalorieGoal)
    : totalNeed;

  const deltaKcal = safeEaten - totalNeed;
  const isDeficit = deltaKcal < 0;
  const isSurplus = deltaKcal > 0;
  const isEven = deltaKcal === 0;
  const deltaSign = isSurplus ? '+' : (isDeficit ? '−' : '');
  const deltaAbs = Math.abs(deltaKcal);
  const deltaWord = isSurplus ? t('dash.surplus') : (isDeficit ? t('dash.deficit') : t('dash.balanced'));

  const bmrSharePct = totalNeed > 0 ? Math.round((bmrKcal / totalNeed) * 100) : 0;
  const activitySharePct = totalNeed > 0 ? Math.max(0, 100 - bmrSharePct) : 0;
  const intakePct = totalNeed > 0 ? Math.round((safeEaten / totalNeed) * 100) : (safeEaten > 0 ? 100 : 0);
  const intakeArcRatio = totalNeed > 0 ? Math.min(1, safeEaten / totalNeed) : (safeEaten > 0 ? 1 : 0);
  const isOverNeed = totalNeed > 0 && safeEaten > totalNeed;
  const overflowRatio = isOverNeed ? Math.min(1, (safeEaten - totalNeed) / totalNeed) : 0;

  const stepsVal = dynTarget && dynTarget.steps != null && Number.isFinite(Number(dynTarget.steps))
    ? Math.max(0, Math.round(Number(dynTarget.steps)))
    : 0;
  const workoutMinutes = (() => {
    const list = (typeof getWorkouts === 'function' ? getWorkouts() : ((typeof state !== 'undefined' && state && state.workouts) || [])).filter(w => w && w.date === activeDateStr);
    const sum = list.reduce((s, w) => s + (Number(w.durationMin) || Number(w.duration) || 0), 0);
    if (sum > 0) return Math.round(sum);
    if (todayWorkout) return 45;
    return 0;
  })();

  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
  const fmt = n => Math.round(Number(n) || 0).toLocaleString(loc);
  const deltaVsBmr = bmrKcal > 0 ? Math.round((deltaAbs / bmrKcal) * 100) : 0;
  const deltaVsAct = activityKcal > 0 ? Math.round((deltaAbs / activityKcal) * 100) : null;
  const goalDiff = intakeGoal > 0 ? safeEaten - intakeGoal : 0;
  const hcRawTotalDisplay = hasHealth ? (rawTotal > 0 ? rawTotal : rawBmr + rawActivity) : 0;

  const actParts = [];
  if (stepsVal > 0) actParts.push(t('dash.stepsCount', { val: fmt(stepsVal) }));
  if (workoutMinutes > 0) actParts.push(t('dash.workoutMin', { val: workoutMinutes }));
  const actSourceShort = (hasHealth && isExpected && rawActivity !== activityKcal)
    ? t('dash.currentShort', { val: fmt(rawActivity) })
    : (actParts.length > 0 ? actParts.join(' · ') : (isExpected ? est.expectedSourceLabel : t('dash.shareOfNeed', { pct: activitySharePct })));

  const intakeDetailShort = safeEaten === 0
    ? t('dash.nothingLogged')
    : (isOverNeed
      ? t('dash.overNeed', { val: fmt(safeEaten - totalNeed) })
      : t('dash.untilNeed', { val: fmt(Math.max(0, totalNeed - safeEaten)) }));

  const details = {
    bmr: {
      title: t('dash.bmr'),
      headline: `${isExpected ? '~' : ''}${fmt(bmrKcal)} kcal`,
      subtitle: hasHealth && isExpected
        ? t('dash.currentShort', { val: fmt(rawBmr) })
        : t('dash.shareOfTotal', { pct: bmrSharePct }),
      detail: hasHealth && isExpected ? t('dash.shareOfNeed', { pct: bmrSharePct }) : '',
      color: '#22d3ee'
    },
    activity: {
      title: t('dash.activity'),
      headline: `${isExpected && activityKcal > 0 ? '~' : ''}${fmt(activityKcal)} kcal`,
      subtitle: actSourceShort,
      detail: (hasHealth && isExpected && rawActivity !== activityKcal && actParts.length > 0) ? actParts.join(' · ') : '',
      color: '#34e3b0'
    },
    total: {
      title: t('dash.totalBurn'),
      headline: `${isExpected && totalExpenditure > 0 ? '~' : ''}${fmt(totalExpenditure)} kcal`,
      subtitle: `${fmt(baseNeed)} + ${fmt(activityNeed)} kcal`,
      detail: hasHealth && isExpected
        ? t('dash.currentShort', { val: fmt(actualKcal) })
        : (isExpected ? est.expectedSourceLabel : t('dash.sourceBmrPlusAct')),
      color: '#7dd3fc'
    },
    intake: {
      title: t('dash.intake'),
      headline: `${fmt(safeEaten)} kcal`,
      subtitle: safeEaten === 0 ? t('dash.nothingLogged') : t('dash.shareOfNeed', { pct: intakePct }),
      detail: safeEaten === 0 ? '' : intakeDetailShort,
      color: isOverNeed ? '#fb7185' : '#f46b7a'
    },
    gap: {
      title: t('dash.openDelta'),
      headline: `${fmt(gapKcal)} kcal`,
      subtitle: `${fmt(actualKcal)} vs. ~${fmt(expectedKcal)} kcal`,
      detail: '',
      color: '#67b7d1'
    },
    delta: {
      title: isEven ? t('dash.balancedBalance') : (isDeficit ? t('dash.calorieDeficit') : t('dash.calorieSurplus')),
      headline: `${deltaSign}${fmt(deltaAbs)} kcal`,
      subtitle: `${fmt(safeEaten)} vs. ${isExpected ? '~' : ''}${fmt(totalNeed)} kcal`,
      detail: '',
      color: isSurplus ? '#f46b7a' : (isDeficit ? '#22d3ee' : '#94a3b8')
    }
  };

  return {
    activeDateStr,
    hasHealth,
    isExpected,
    sourceLabel,
    statusBadge,
    convergenceMode,
    expectedSource: est.expectedSource,
    expectedSourceLabel: est.expectedSourceLabel,
    expectedTotalKcal: est.expectedTotalKcal,
    expectedBmrKcal: est.expectedBmrKcal,
    expectedActiveKcal: est.expectedActiveKcal,
    rawHcTotal: hcRawTotalDisplay,
    rawHcBmr: rawBmr,
    rawHcActivity: rawActivity,
    historyDaysUsed: est.historyDaysUsed,
    dayFraction: est.dayFraction,
    bmrKcal,
    activityKcal,
    totalExpenditure,
    totalNeed,
    actualKcal,
    expectedKcal,
    showActual,
    gapKcal,
    actualFrac,
    actualBmrKcal,
    actualActKcal,
    safeEaten,
    isHighIntakeMode,
    calorieThreshold: CALORIE_THRESHOLD,
    intakeGoal,
    deltaKcal,
    deltaSign,
    deltaAbs,
    deltaWord,
    isDeficit,
    isSurplus,
    isEven,
    isOverNeed,
    bmrSharePct,
    activitySharePct,
    intakePct,
    intakeArcRatio,
    overflowRatio,
    stepsVal,
    workoutMinutes,
    details
  };
}

/**
 * Zerlegt den äußeren Ring in Ist-/Rest-Teile (Brüche 0..1 vom Gesamtbedarf):
 *   Grundbedarf-Ist | Grundbedarf-Rest | Aktivität-Ist | Aktivität-Rest
 * Der Rest (noch nicht von Health erfasst) wird gestrichelt als Delta gezeichnet;
 * an jeder Ist→Rest-Grenze sitzt ein Trennstrich (Tick). Rein, ohne DOM, NaN-sicher.
 */
function dashComputeRingSegments(bal) {
  const n = v => { const x = Number(v); return Number.isFinite(x) && x > 0 ? x : 0; };
  const empty = { total: 0, bmrFrac: 0, actFrac: 0, bmrBright: null, bmrGap: null, actBright: null, actGap: null, gapPieces: [], ticks: [], pieceCount: 0 };
  const bmr = n(bal && bal.bmrKcal);
  const act = n(bal && bal.activityKcal);
  const total = bmr + act;
  if (total <= 0) return empty;
  // Make sure we form a continuous full circle (sum of fractions = 1.0)
  const showActual = !!(bal && bal.showActual);
  const aBmr = showActual ? Math.min(bmr, n(bal.actualBmrKcal)) : bmr;
  const aAct = showActual ? Math.min(act, n(bal.actualActKcal)) : act;
  const f = v => Math.min(1, Math.max(0, v / total));
  const bmrFrac = f(bmr);
  const actFrac = f(act);
  const r = (s, e) => ((e - s) > 1e-6 ? { s, e } : null);
  const bmrBright = r(0, f(aBmr));
  const bmrGap = r(f(aBmr), bmrFrac);
  const actBright = r(bmrFrac, f(bmr + aAct));
  const actGap = r(f(bmr + aAct), 1);
  let gapPieces = [bmrGap, actGap].filter(Boolean);
  if (!actBright && bmrGap && actGap) gapPieces = [{ s: bmrGap.s, e: actGap.e }];
  const ticks = gapPieces
    .filter(g => g.s > 1e-6)
    .map(g => ({ frac: g.s, kind: g.s <= bmrFrac + 1e-6 ? 'bmr' : 'act' }));
  const pieceCount = [bmrBright, actBright].filter(Boolean).length + gapPieces.length;
  return { total, bmrFrac, actFrac, bmrBright, bmrGap, actBright, actGap, gapPieces, ticks, pieceCount };
}

/**
 * Berechnet den äußeren Delta-Bogen (Überschuss / Defizit) für den High-Intake-Modus
 * (>= CALORIE_THRESHOLD) als gestrichelte Maßlinie mit End-Ticks und Callout-Label
 * am unteren linken Ringbogen (~7:30 Uhr im -rotate-90 SVG-Koordinatensystem).
 * Rein, ohne DOM, NaN-sicher.
 */
function dashComputeIntakeDeltaArc(bal) {
  if (!bal || !bal.isHighIntakeMode) return null;
  const totalNeed = Number(bal.totalNeed);
  const deltaKcal = Math.round(Number(bal.deltaKcal) || 0);
  if (!Number.isFinite(totalNeed) || totalNeed <= 0 || deltaKcal === 0) return null;

  const isSurplus = deltaKcal > 0;
  const absDelta = Math.abs(deltaKcal);
  // Bogenanteil klemmen, damit Ticks und Callout-Label weder verschwinden noch überlappen
  const rawFrac = absDelta / totalNeed;
  const spanFrac = Math.min(0.42, Math.max(0.08, rawFrac));
  const spanRad = spanFrac * 2 * Math.PI;
  const centerAngle = 1.24 * Math.PI; // ~7:30 Uhr bei -rotate-90 SVG
  const a1 = centerAngle - spanRad / 2;
  const a2 = centerAngle + spanRad / 2;

  return {
    isSurplus,
    deltaKcal,
    absDelta,
    spanFrac,
    spanRad,
    centerAngle,
    a1,
    a2,
    clamped: rawFrac > 0.42
  };
}

function dashRenderCalorieMacroVisualCard(ctx) {
  const { dateStr, eatenKcal, effectiveCalorieGoal, totals, dynTarget, todayWorkout } = ctx;
  dashEnsureRingListeners();

  const bal = dashComputeBalanceModel({ dateStr, eatenKcal, effectiveCalorieGoal, dynTarget, todayWorkout });
  const activeDateStr = bal.activeDateStr;
  const hasHealth = bal.hasHealth;
  _dashRingDetails = bal.details;

  // Konzentrischer Doppelring (SVG 220x220):
  // Äußerer Ring (r=94) = Gesamtbedarf aufgeteilt in Grundbedarf (BMR) + Aktivität
  // Innerer Ring (r=77) = Aufnahme im Verhältnis zum Gesamtbedarf (inkl. Überlauf-Highlight bei >100%)
  const cx = 110;
  const cy = 110;
  const outerR = 99; // größerer Radius => mehr lichter Innenraum für die Textgruppe
  const innerR = 83;
  const outerCirc = 2 * Math.PI * outerR;
  const innerCirc = 2 * Math.PI * innerR;

  const seg = dashComputeRingSegments(bal);
  const hasBothOuter = bal.bmrKcal > 0 && bal.activityKcal > 0;
  const segGapPx = hasBothOuter ? 11 : 0; // Hit-Areas: enger Spalt zwischen BMR und Aktivität bei round caps
  const visGapPx = seg.pieceCount > 1 ? 11 : 0; // sichtbare Bögen: schmale Trennung (~2.5 px bei 8.5 px round caps)
  const bmrFrac = seg.bmrFrac;
  const actFrac = seg.actFrac;

  const bmrLen = bal.bmrKcal > 0 ? Math.max(2, outerCirc * bmrFrac - segGapPx) : 0;
  const actLen = bal.activityKcal > 0 ? Math.max(2, outerCirc * actFrac - segGapPx) : 0;
  const bmrOffset = -(hasBothOuter ? segGapPx / 2 : 0);
  const actOffset = -(outerCirc * bmrFrac + (hasBothOuter ? segGapPx / 2 : 0));

  // Ist-Anteile (kräftig): Grundbedarf blau, Aktivität grün/mint. Rest = gestrichelter Delta-Bogen.
  const arcOf = (piece, g) => {
    if (!piece) return { len: 0, off: 0 };
    const span = (piece.e - piece.s) * outerCirc;
    return { len: Math.max(2, span - g), off: -(piece.s * outerCirc + g / 2) };
  };
  const brightBmr = arcOf(seg.bmrBright, visGapPx);
  const brightAct = arcOf(seg.actBright, visGapPx);

  // Delta-Teile als geschlossene Ringsektoren (Füllung) + gestrichelter Außenrahmen.
  // Round-Caps der hellen Segmente ragen 4,25 px über; mit visGapPx/2 = 5,5 px und
  // GAP_START/END = 2,0 px ergibt sich eine schmale, gleichmäßige Trennung (~3,25 px).
  const GAP_START_PX = 2.0;
  const GAP_END_PX = 2.0;
  const GAP_FILL_HW = 3.6;
  const GAP_BORDER_HW = 4.8;
  const ptAt = (r, a) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  const gapSector = (hw, a1, a2) => {
    const ro = outerR + hw, ri = outerR - hw;
    const large = (a2 - a1) > Math.PI ? 1 : 0;
    return `M ${ptAt(ro, a1)} A ${ro} ${ro} 0 ${large} 1 ${ptAt(ro, a2)} L ${ptAt(ri, a2)} A ${ri} ${ri} 0 ${large} 0 ${ptAt(ri, a1)} Z`;
  };
  const gapShapes = seg.gapPieces.map(g => {
    const a1 = (g.s * outerCirc + GAP_START_PX) / outerR;
    const a2 = (g.e * outerCirc - GAP_END_PX) / outerR;
    if (!(a2 > a1 + 0.05)) return null;
    return {
      fill: gapSector(GAP_FILL_HW, a1, a2),
      border: gapSector(GAP_BORDER_HW, a1, a2),
      hit: `M ${ptAt(outerR, a1)} A ${outerR} ${outerR} 0 ${(a2 - a1) > Math.PI ? 1 : 0} 1 ${ptAt(outerR, a2)}`
    };
  }).filter(Boolean);
  // Trennstrich (radialer Tick-Marker) symmetrisch über die gesamte Breite des äußeren Rings
  const tickLines = seg.ticks.map(t => {
    const a = t.frac * 2 * Math.PI;
    const col = t.kind === 'act' ? '#6ee7b7' : '#7dd3fc';
    const [x1, y1] = ptAt(outerR - 7.5, a).split(' ');
    const [x2, y2] = ptAt(outerR + 7.5, a).split(' ');
    return `<line class="tel-ring-tick" data-seg-visual="tick" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="2.8" stroke-opacity="0.98" stroke-linecap="round" filter="url(#telOuterGlow)" pointer-events="none" />`;
  }).join('');

  const intakeLen = bal.intakeArcRatio > 0 ? Math.max(2, innerCirc * Math.min(1, bal.intakeArcRatio)) : 0;
  const overflowLen = bal.isOverNeed && bal.overflowRatio > 0 ? Math.max(3, innerCirc * Math.min(1, bal.overflowRatio)) : 0;
  const overflowOffset = bal.isOverNeed ? -(innerCirc * Math.min(1, bal.intakeArcRatio)) : 0;

  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
  const fmt = n => Math.round(Number(n) || 0).toLocaleString(loc);
  const isHighIntakeMode = !!bal.isHighIntakeMode;
  const deltaArc = dashComputeIntakeDeltaArc(bal);
  const deltaAccent = deltaArc
    ? (deltaArc.isSurplus
      ? { stroke: '#fb7185', fill: '#fb7185', tick: '#fda4af', text: '#fda4af', filter: 'url(#telDeltaGlow)' }
      : { stroke: '#22d3ee', fill: '#38bdf8', tick: '#7dd3fc', text: '#67e8f9', filter: 'url(#telOuterGlow)' })
    : null;
  const deltaLabelText = deltaArc ? `${bal.deltaSign}${fmt(deltaArc.absDelta)} kcal` : '';
  const deltaArcSvg = deltaArc ? (() => {
    const dFill = gapSector(GAP_FILL_HW, deltaArc.a1, deltaArc.a2);
    const dBorder = gapSector(GAP_BORDER_HW, deltaArc.a1, deltaArc.a2);
    const bracketR = outerR + 8.5;
    const large = deltaArc.spanRad > Math.PI ? 1 : 0;
    const tIn = outerR - 5.5;
    const tOut = outerR + 11.5;
    const [t1x1, t1y1] = ptAt(tIn, deltaArc.a1).split(' ');
    const [t1x2, t1y2] = ptAt(tOut, deltaArc.a1).split(' ');
    const [t2x1, t2y1] = ptAt(tIn, deltaArc.a2).split(' ');
    const [t2x2, t2y2] = ptAt(tOut, deltaArc.a2).split(' ');
    const [lx1, ly1] = ptAt(outerR + GAP_BORDER_HW, deltaArc.centerAngle).split(' ');
    const [lx2, ly2] = ptAt(bracketR + 7.5, deltaArc.centerAngle).split(' ');
    const [tx, ty] = ptAt(bracketR + 11, deltaArc.centerAngle).split(' ');
    const dHit = `M ${ptAt(outerR + 2, deltaArc.a1)} A ${outerR + 2} ${outerR + 2} 0 ${large} 1 ${ptAt(outerR + 2, deltaArc.a2)}`;
    return { dFill, dBorder, t1x1, t1y1, t1x2, t1y2, t2x1, t2y1, t2x2, t2y2, lx1, ly1, lx2, ly2, tx, ty, dHit };
  })() : null;

  const totalExpenditure = Number.isFinite(Number(bal.totalExpenditure)) ? Math.max(0, Math.round(Number(bal.totalExpenditure))) : Math.max(0, Math.round(Number(bal.totalNeed) || 0));
  const totalNeedFmt = fmt(totalExpenditure);
  const bmrFmt = fmt(bal.bmrKcal);
  const actFmt = fmt(bal.activityKcal);
  const eatenFmt = fmt(bal.safeEaten);
  const tilde = bal.isExpected ? '~' : '';
  const showActual = bal.showActual;
  const actualFmt = fmt(bal.actualKcal);
  const actualBmrFmt = fmt(bal.actualBmrKcal);
  const actualActFmt = fmt(bal.actualActKcal);
  const bmrTilde = bal.isExpected && bal.bmrKcal > 0 ? '~' : '';
  const actTilde = bal.isExpected && bal.activityKcal > 0 ? '~' : '';
  const isLongNeed = (isHighIntakeMode ? eatenFmt : totalNeedFmt).length >= 6;
  const deltaClass = bal.isDeficit ? 'is-under' : (bal.isEven ? 'is-even' : '');
  const activeKey = _dashRingState.active || _dashRingState.hovered || null;

  // Makros: Single Source of Truth über CSS-Tokens (--macro-carbs, --macro-protein, --macro-fat, --danger, --positive)
  const cGoal = Number(state.carbsGoal) > 0 ? Math.round(Number(state.carbsGoal)) : 0;
  const pGoal = Number(state.proteinGoal) > 0 ? Math.round(Number(state.proteinGoal)) : 0;
  const fGoal = Number(state.fatGoal) > 0 ? Math.round(Number(state.fatGoal)) : 0;

  const cGrams = Math.max(0, Math.round(Number(totals && totals.c) || 0));
  const pGrams = Math.max(0, Math.round(Number(totals && totals.p) || 0));
  const fGrams = Math.max(0, Math.round(Number(totals && totals.f) || 0));

  const cIsOver = cGoal > 0 && cGrams > cGoal;
  const pIsHit = pGoal > 0 && pGrams >= pGoal;
  const fIsOver = fGoal > 0 && fGrams > fGoal;

  const cKcal = cGrams * 4;
  const pKcal = pGrams * 4;
  const fKcal = fGrams * 9;
  const totalMacroKcal = cKcal + pKcal + fKcal;

  const segC = totalMacroKcal > 0 ? (cKcal / totalMacroKcal) * 100 : 33.33;
  const segP = totalMacroKcal > 0 ? (pKcal / totalMacroKcal) * 100 : 33.33;
  const segF = totalMacroKcal > 0 ? Math.max(0, 100 - segC - segP) : 33.34;
  const hasMacroSum = totalMacroKcal > 0;

  const rawPctC = cGoal > 0 ? Math.round((cGrams / cGoal) * 100) : 0;
  const rawPctP = pGoal > 0 ? Math.round((pGrams / pGoal) * 100) : 0;
  const rawPctF = fGoal > 0 ? Math.round((fGrams / fGoal) * 100) : 0;

  const pctC = Math.min(100, Math.max(0, rawPctC));
  const pctP = Math.min(100, Math.max(0, rawPctP));
  const pctF = Math.min(100, Math.max(0, rawPctF));

  const shareC = hasMacroSum ? Math.round((cKcal / totalMacroKcal) * 100) : 0;
  const shareP = hasMacroSum ? Math.round((pKcal / totalMacroKcal) * 100) : 0;
  const shareF = hasMacroSum ? Math.max(0, 100 - shareC - shareP) : 0;

  const intakeGoal = bal.intakeGoal || (hasHealth && effectiveCalorieGoal > 0 ? Math.round(effectiveCalorieGoal) : 2200);
  const safeEaten = bal.safeEaten;

  // Aktivität & Mahlzeiten Zusammenfassung
  const stepsVal = bal.stepsVal;
  const stepsGoal = 10000;
  const stepsReached = stepsVal >= stepsGoal;
  const workoutMinutes = bal.workoutMinutes;

  const dayLog = (state.logs && state.logs[activeDateStr]) || { entries: [] };
  const mealKcal = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
  (Array.isArray(dayLog.entries) ? dayLog.entries : []).forEach(e => {
    if (!e) return;
    const g = typeof getEntryMealGroup === 'function' ? getEntryMealGroup(e) : 'snack';
    const k = Math.max(0, Number(e.kcal) || 0);
    if (mealKcal[g] !== undefined) mealKcal[g] += k;
    else mealKcal.snack += k;
  });

  const wheatIcon = `<svg class="w-4 h-4 macro-text-carbs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 22 16 8"/><path d="M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/><path d="M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/><path d="M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/></svg>`;
  const meatIcon = `<svg class="w-4 h-4 ${pIsHit ? 'macro-text-hit' : 'macro-text-protein'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 12.5c0-4.5-4-8.5-9-8.5-3.2 0-5.5 2.2-5.5 5.2 0 1.4.4 2.5.4 3.8 0 3.8 2.9 7 6.8 7 4.2 0 7.3-3.1 7.3-7.5Z"/><circle cx="11.5" cy="12" r="2.2"/></svg>`;
  const avoIcon = `<svg class="w-4 h-4 macro-text-fat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5C8 7 5.5 11.2 5.5 14.8A6.5 6.5 0 0 0 18.5 14.8C18.5 11.2 16 7 12 2.5Z"/><circle cx="12" cy="14.8" r="2.5"/></svg>`;

  return `
    <div id="sec-dash-telemetry" class="space-y-3.5">
      ${dashRenderTelemetryHeaderAndWeek(activeDateStr)}

      <!-- Section 1: KALORIEN-BILANZ (Interaktiver Doppelkreis: Bedarf vs. Aufnahme) -->
      <section id="sec-dash-cal-ring" class="telemetry-card telemetry-ring-card rounded-3xl p-3.5 sm:p-5 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-[11.5px] sm:text-[13px] font-bold uppercase tracking-[0.06em] text-zinc-100">${escapeHtmlAttr(t('dash.calBalanceTitle'))}</h2>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="syncHealthMetricsFromCloud({ dateStr: '${activeDateStr}', force: true })" title="${escapeHtmlAttr(t('dash.refreshHealth'))}" aria-label="${escapeHtmlAttr(t('dash.refreshHealth'))}"
              class="w-7 h-7 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-cyan-300 text-xs flex items-center justify-center transition">↻</button>
            <button type="button" onclick="openDashboardSection('bilanz')" title="${escapeHtmlAttr(t('dash.toDailyBalance'))}" aria-label="${escapeHtmlAttr(t('dash.openDailyBalance'))}"
              class="w-7 h-7 rounded-full border border-white/15 bg-white/[0.03] hover:bg-white/10 text-zinc-300 hover:text-cyan-300 text-xs font-serif font-semibold flex items-center justify-center transition">i</button>
          </div>
        </div>

        <!-- Corner Callouts (klick- & hoverbar für schnellen Zugriff, auch bei 0 kcal Aktivität) -->
        <div class="grid grid-cols-3 items-start gap-1 sm:gap-2 -mb-1">
          <button type="button" data-ring-key="bmr"
            onmouseenter="dashHoverRingDetail('bmr', event)" onmousemove="dashMoveRingDetail('bmr', event)" onmouseleave="dashScheduleHideRingDetail()"
            onclick="dashToggleRingDetail('bmr', event)" onkeydown="dashRingKeydown(event,'bmr')"
            aria-label="${escapeHtmlAttr(t('dash.bmrAria', { val: bmrFmt, pct: bal.bmrSharePct }))}"
            aria-pressed="${_dashRingState.active === 'bmr' ? 'true' : 'false'}"
            class="tel-callout-btn text-left min-w-0 ${activeKey === 'bmr' ? 'is-active' : ''}">
            <div class="text-[9.5px] sm:text-[11px] text-zinc-400 leading-tight flex items-center gap-1 whitespace-nowrap">
              <span class="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#22d3ee] shrink-0" aria-hidden="true"></span>
              <span>${escapeHtmlAttr(t('dash.bmrColon'))}</span>
            </div>
            <div class="text-[11.5px] sm:text-[13px] font-bold text-cyan-300 tabular-nums leading-snug pl-3 whitespace-nowrap">${bmrTilde}${bmrFmt} kcal</div>
            ${showActual ? `<div class="tel-callout-sub tabular-nums pl-3 whitespace-nowrap">${escapeHtmlAttr(t('dash.currentInline', { val: actualBmrFmt }))}</div>` : ''}
          </button>

          <button type="button" data-ring-key="total"
            onmouseenter="dashHoverRingDetail('total', event)" onmousemove="dashMoveRingDetail('total', event)" onmouseleave="dashScheduleHideRingDetail()"
            onclick="dashToggleRingDetail('total', event)" onkeydown="dashRingKeydown(event,'total')"
            aria-label="${escapeHtmlAttr(t('dash.totalAria', { total: totalNeedFmt, bmr: bmrFmt, act: actFmt }))}"
            aria-pressed="${_dashRingState.active === 'total' ? 'true' : 'false'}"
            class="tel-callout-btn text-center justify-self-center min-w-0 ${activeKey === 'total' ? 'is-active' : ''}">
            <div class="text-[9.5px] sm:text-[11px] text-zinc-400 leading-tight whitespace-nowrap">${escapeHtmlAttr(t('dash.totalBurn'))}</div>
            <div class="text-[11.5px] sm:text-[13px] font-bold text-zinc-100 tabular-nums leading-snug whitespace-nowrap">${tilde}${totalNeedFmt} kcal</div>
            ${showActual ? `<div class="tel-callout-sub tabular-nums whitespace-nowrap">${escapeHtmlAttr(t('dash.currentInline', { val: actualFmt }))}</div>` : ''}
          </button>

          <button type="button" data-ring-key="activity"
            onmouseenter="dashHoverRingDetail('activity', event)" onmousemove="dashMoveRingDetail('activity', event)" onmouseleave="dashScheduleHideRingDetail()"
            onclick="dashToggleRingDetail('activity', event)" onkeydown="dashRingKeydown(event,'activity')"
            aria-label="${escapeHtmlAttr(t('dash.activityAria', { val: actFmt, pct: bal.activitySharePct }))}"
            aria-pressed="${_dashRingState.active === 'activity' ? 'true' : 'false'}"
            class="tel-callout-btn text-right justify-self-end min-w-0 ${activeKey === 'activity' ? 'is-active' : ''}">
            <div class="text-[9.5px] sm:text-[11px] text-zinc-400 leading-tight flex items-center justify-end gap-1 whitespace-nowrap">
              <span>${escapeHtmlAttr(t('dash.activityColon'))}</span>
              <span class="w-2 h-2 rounded-full tel-activity-dot shrink-0" aria-hidden="true"></span>
            </div>
            <div class="text-[11.5px] sm:text-[13px] font-bold tel-activity-value tabular-nums leading-snug pr-3 whitespace-nowrap">${actTilde}${actFmt} kcal</div>
            ${showActual ? `<div class="tel-callout-sub tabular-nums pr-3 whitespace-nowrap">${escapeHtmlAttr(t('dash.currentInline', { val: actualActFmt }))}</div>` : ''}
          </button>
        </div>

        <!-- Centered Interactive Double Ring -->
        <div class="relative flex flex-col items-center justify-center pt-0.5 pb-1">
          <div class="telemetry-ring-stage relative flex items-center justify-center">
            <svg id="dashRingSvg" viewBox="0 0 220 220" class="w-full h-full telemetry-ring-svg -rotate-90 block ${activeKey ? 'has-active' : ''}" role="group" aria-label="${escapeHtmlAttr(t('dash.ringAria'))}">
              <defs>
                <linearGradient id="telBmrGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#0ea5e9" />
                  <stop offset="100%" stop-color="#22d3ee" />
                </linearGradient>
                <linearGradient id="telActGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="var(--tel-act-start, #2ee6a8)" />
                  <stop offset="100%" stop-color="var(--tel-act-end, #7af5cf)" />
                </linearGradient>
                <linearGradient id="telIntakeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#38bdf8" />
                  <stop offset="40%" stop-color="#fb923c" />
                  <stop offset="80%" stop-color="#f43f5e" />
                  <stop offset="100%" stop-color="#fb7185" />
                </linearGradient>
                <linearGradient id="telOverflowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#fb7185" />
                  <stop offset="100%" stop-color="#e11d48" />
                </linearGradient>
                <filter id="telOuterGlow" filterUnits="userSpaceOnUse" x="-20" y="-20" width="260" height="260">
                  <feGaussianBlur stdDeviation="2.8" result="blur" />
                  <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
                <filter id="telInnerGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="2.2" result="blur" />
                  <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
                <filter id="telDeltaGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="2.4" result="blur" />
                  <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
              </defs>

              <!-- Outer Track -->
              <circle cx="${cx}" cy="${cy}" r="${outerR}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="8" />

              <!-- Outer Visual Segments: Grundbedarf (BMR) & Aktivität -->
              ${brightBmr.len > 0 ? `<circle class="tel-seg-visual ${activeKey === 'bmr' || activeKey === 'total' ? 'is-active' : ''}" data-seg-visual="bmr"
                cx="${cx}" cy="${cy}" r="${outerR}" fill="none" stroke="url(#telBmrGrad)" stroke-width="8.5" stroke-linecap="round"
                stroke-dasharray="${brightBmr.len.toFixed(2)} ${outerCirc.toFixed(2)}" stroke-dashoffset="${brightBmr.off.toFixed(2)}" filter="url(#telOuterGlow)" />` : ''}

              ${brightAct.len > 0 ? `<circle class="tel-seg-visual ${activeKey === 'activity' || activeKey === 'total' ? 'is-active' : ''}" data-seg-visual="activity"
                cx="${cx}" cy="${cy}" r="${outerR}" fill="none" stroke="url(#telActGrad)" stroke-width="8.5" stroke-linecap="round"
                stroke-dasharray="${brightAct.len.toFixed(2)} ${outerCirc.toFixed(2)}" stroke-dashoffset="${brightAct.off.toFixed(2)}" filter="url(#telOuterGlow)" />` : ''}

              <!-- Delta-Bögen: erwarteter Bedarf minus aktueller Health-Stand (gedämpft, fein gestrichelt) -->
              ${gapShapes.map(g => `<path class="tel-seg-visual tel-gap-arc ${activeKey === 'gap' ? 'is-active' : ''}" data-seg-visual="gap"
                d="${g.fill}" fill="#38bdf8" fill-opacity="0.16" stroke="none" />
                <path class="tel-seg-visual tel-gap-arc ${activeKey === 'gap' ? 'is-active' : ''}" data-seg-visual="gap"
                d="${g.border}" fill="none" stroke="#7dd3fc" stroke-opacity="0.7" stroke-width="1" stroke-linejoin="round" stroke-dasharray="3 2.6" />`).join('')}

              <!-- Trennstrich zwischen erfasstem und noch offenem Teil -->
              ${tickLines}

              <!-- High-Intake Delta-Overlay (gestrichelter Sektor, End-Ticks & Callout-Label) -->
              ${deltaArcSvg ? `<g class="tel-seg-visual tel-delta-overlay ${deltaArc.isSurplus ? 'is-surplus' : 'is-deficit'} ${activeKey === 'delta' ? 'is-active' : ''}" data-seg-visual="delta" pointer-events="none">
                <path d="${deltaArcSvg.dFill}" fill="${deltaAccent.fill}" fill-opacity="0.18" stroke="none" />
                <path d="${deltaArcSvg.dBorder}" fill="none" stroke="${deltaAccent.stroke}" stroke-opacity="0.88" stroke-width="1.2" stroke-linejoin="round" stroke-dasharray="3.2 2.4" filter="${deltaAccent.filter}" />
                <line x1="${deltaArcSvg.t1x1}" y1="${deltaArcSvg.t1y1}" x2="${deltaArcSvg.t1x2}" y2="${deltaArcSvg.t1y2}" stroke="${deltaAccent.tick}" stroke-width="1.6" stroke-linecap="round" stroke-opacity="0.92" />
                <line x1="${deltaArcSvg.t2x1}" y1="${deltaArcSvg.t2y1}" x2="${deltaArcSvg.t2x2}" y2="${deltaArcSvg.t2y2}" stroke="${deltaAccent.tick}" stroke-width="1.6" stroke-linecap="round" stroke-opacity="0.92" />
                <line x1="${deltaArcSvg.lx1}" y1="${deltaArcSvg.ly1}" x2="${deltaArcSvg.lx2}" y2="${deltaArcSvg.ly2}" stroke="${deltaAccent.stroke}" stroke-width="0.9" stroke-opacity="0.72" />
                <text class="tel-delta-callout-text" x="${deltaArcSvg.tx}" y="${deltaArcSvg.ty}" transform="rotate(90 ${deltaArcSvg.tx} ${deltaArcSvg.ty})" text-anchor="end" dominant-baseline="middle" fill="${deltaAccent.text}">${deltaLabelText}</text>
              </g>` : ''}

              <!-- Inner Continuous Track & Aufnahme Arc -->
              <circle cx="${cx}" cy="${cy}" r="${innerR}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="3.5" />
              ${intakeLen > 0 ? `<circle class="tel-seg-visual ${activeKey === 'intake' ? 'is-active' : ''}" data-seg-visual="intake"
                cx="${cx}" cy="${cy}" r="${innerR}" fill="none" stroke="url(#telIntakeGrad)" stroke-width="7" stroke-linecap="round"
                stroke-dasharray="${intakeLen.toFixed(2)} ${innerCirc.toFixed(2)}" stroke-dashoffset="0" filter="url(#telInnerGlow)" />` : ''}
              ${overflowLen > 0 ? `<circle class="tel-seg-visual ${activeKey === 'intake' ? 'is-active' : ''}" data-seg-visual="intake"
                cx="${cx}" cy="${cy}" r="${innerR}" fill="none" stroke="url(#telOverflowGrad)" stroke-width="7.5" stroke-linecap="round"
                stroke-dasharray="${overflowLen.toFixed(2)} ${innerCirc.toFixed(2)}" stroke-dashoffset="${overflowOffset.toFixed(2)}" opacity="0.92" />` : ''}

              <!-- Transparent Interactive Hit-Areas (Desktop Hover, Mobile Tap & Keyboard) -->
              ${bmrLen > 0 ? `<circle class="tel-seg-hit ${activeKey === 'bmr' ? 'is-active' : ''}" data-ring-key="bmr"
                cx="${cx}" cy="${cy}" r="${outerR}" fill="none" stroke="transparent" stroke-width="18" stroke-linecap="round"
                stroke-dasharray="${bmrLen.toFixed(2)} ${outerCirc.toFixed(2)}" stroke-dashoffset="${bmrOffset.toFixed(2)}"
                role="button" tabindex="0" aria-label="${escapeHtmlAttr(t('dash.bmrAria', { val: bmrFmt, pct: bal.bmrSharePct }))}"
                aria-pressed="${_dashRingState.active === 'bmr' ? 'true' : 'false'}"
                onmouseenter="dashHoverRingDetail('bmr', event)" onmousemove="dashMoveRingDetail('bmr', event)" onmouseleave="dashScheduleHideRingDetail()"
                onfocus="dashHoverRingDetail('bmr', event)" onblur="dashScheduleHideRingDetail()"
                onclick="dashToggleRingDetail('bmr', event)" onkeydown="dashRingKeydown(event,'bmr')" />` : ''}

              ${actLen > 0 ? `<circle class="tel-seg-hit ${activeKey === 'activity' ? 'is-active' : ''}" data-ring-key="activity"
                cx="${cx}" cy="${cy}" r="${outerR}" fill="none" stroke="transparent" stroke-width="18" stroke-linecap="round"
                stroke-dasharray="${actLen.toFixed(2)} ${outerCirc.toFixed(2)}" stroke-dashoffset="${actOffset.toFixed(2)}"
                role="button" tabindex="0" aria-label="${escapeHtmlAttr(t('dash.activityAria', { val: actFmt, pct: bal.activitySharePct }))}"
                aria-pressed="${_dashRingState.active === 'activity' ? 'true' : 'false'}"
                onmouseenter="dashHoverRingDetail('activity', event)" onmousemove="dashMoveRingDetail('activity', event)" onmouseleave="dashScheduleHideRingDetail()"
                onfocus="dashHoverRingDetail('activity', event)" onblur="dashScheduleHideRingDetail()"
                onclick="dashToggleRingDetail('activity', event)" onkeydown="dashRingKeydown(event,'activity')" />` : ''}

              ${gapShapes.map(g => `<path class="tel-seg-hit ${activeKey === 'gap' ? 'is-active' : ''}" data-ring-key="gap"
                d="${g.hit}" fill="none" stroke="transparent" stroke-width="18"
                role="button" tabindex="0" aria-label="${escapeHtmlAttr(t('dash.deltaGapAria', { val: fmt(bal.gapKcal) }))}"
                aria-pressed="${_dashRingState.active === 'gap' ? 'true' : 'false'}"
                onmouseenter="dashHoverRingDetail('gap', event)" onmousemove="dashMoveRingDetail('gap', event)" onmouseleave="dashScheduleHideRingDetail()"
                onfocus="dashHoverRingDetail('gap', event)" onblur="dashScheduleHideRingDetail()"
                onclick="dashToggleRingDetail('gap', event)" onkeydown="dashRingKeydown(event,'gap')" />`).join('')}

              ${deltaArcSvg ? `<path class="tel-seg-hit ${activeKey === 'delta' ? 'is-active' : ''}" data-ring-key="delta"
                d="${deltaArcSvg.dHit}" fill="none" stroke="transparent" stroke-width="20"
                role="button" tabindex="0" aria-label="${escapeHtmlAttr(t('dash.diffAria', { sign: bal.deltaSign, val: fmt(bal.deltaAbs), word: bal.deltaWord }))}"
                aria-pressed="${_dashRingState.active === 'delta' ? 'true' : 'false'}"
                onmouseenter="dashHoverRingDetail('delta', event)" onmousemove="dashMoveRingDetail('delta', event)" onmouseleave="dashScheduleHideRingDetail()"
                onfocus="dashHoverRingDetail('delta', event)" onblur="dashScheduleHideRingDetail()"
                onclick="dashToggleRingDetail('delta', event)" onkeydown="dashRingKeydown(event,'delta')" />` : ''}

              <circle class="tel-seg-hit ${activeKey === 'intake' ? 'is-active' : ''}" data-ring-key="intake"
                cx="${cx}" cy="${cy}" r="${innerR}" fill="none" stroke="transparent" stroke-width="18"
                role="button" tabindex="0" aria-label="${escapeHtmlAttr(t('dash.intakeAria', { val: eatenFmt, pct: bal.intakePct }))}"
                aria-pressed="${_dashRingState.active === 'intake' ? 'true' : 'false'}"
                onmouseenter="dashHoverRingDetail('intake', event)" onmousemove="dashMoveRingDetail('intake', event)" onmouseleave="dashScheduleHideRingDetail()"
                onfocus="dashHoverRingDetail('intake', event)" onblur="dashScheduleHideRingDetail()"
                onclick="dashToggleRingDetail('intake', event)" onkeydown="dashRingKeydown(event,'intake')" />
            </svg>

            <!-- Center Content: High-Intake (Aufnahme) oder Bedarf im Fokus -->
            <div class="telemetry-ring-center">
              ${isHighIntakeMode ? `
                <div class="flex items-baseline justify-center gap-0.5 tabular-nums leading-none max-w-full">
                  <span class="telemetry-ring-value ${isLongNeed ? 'is-long' : ''} text-white">${eatenFmt}</span>
                  <span class="telemetry-ring-unit text-zinc-300 shrink-0">kcal</span>
                </div>
                <span class="telemetry-ring-label font-semibold text-zinc-100 truncate max-w-full">${escapeHtmlAttr(t('dash.intake'))}</span>
                <span class="telemetry-ring-actual text-zinc-400 whitespace-nowrap">${escapeHtmlAttr(t('dash.caloriesConsumed'))}</span>
              ` : `
                <div class="flex items-baseline justify-center gap-0.5 tabular-nums leading-none max-w-full">
                  <span class="telemetry-ring-value ${isLongNeed ? 'is-long' : ''} text-white">${tilde}${totalNeedFmt}</span>
                  <span class="telemetry-ring-unit text-zinc-300 shrink-0">kcal</span>
                </div>
                <span class="telemetry-ring-label font-semibold text-cyan-300/95 truncate max-w-full">${escapeHtmlAttr(bal.isExpected ? t('dash.expectedNeed') : t('dash.totalNeed'))}</span>
                ${showActual ? `<span class="telemetry-ring-actual text-zinc-400 tabular-nums whitespace-nowrap">${escapeHtmlAttr(t('dash.currentInlineColon', { val: actualFmt }))}</span>` : ''}
                <span class="telemetry-ring-intake text-zinc-300 tabular-nums whitespace-nowrap">
                  <span class="font-bold text-rose-300">${eatenFmt} kcal</span> ${escapeHtmlAttr(t('dash.intake'))}
                </span>
              `}
              <button type="button" data-ring-key="delta"
                onmouseenter="dashHoverRingDetail('delta', event)" onmousemove="dashMoveRingDetail('delta', event)" onmouseleave="dashScheduleHideRingDetail()"
                onfocus="dashHoverRingDetail('delta', event)" onblur="dashScheduleHideRingDetail()"
                onclick="dashToggleRingDetail('delta', event)" onkeydown="dashRingKeydown(event,'delta')"
                aria-label="${escapeHtmlAttr(t('dash.diffAria', { sign: bal.deltaSign, val: fmt(bal.deltaAbs), word: bal.deltaWord }))}"
                aria-pressed="${_dashRingState.active === 'delta' ? 'true' : 'false'}"
                class="telemetry-delta-badge telemetry-delta-btn telemetry-ring-pill ${deltaClass} ${activeKey === 'delta' ? 'is-active' : ''} rounded-full font-bold tabular-nums whitespace-nowrap max-w-full">
                ${bal.deltaSign}${fmt(bal.deltaAbs)} kcal ${bal.deltaWord}
              </button>
              <div class="telemetry-ring-sub text-zinc-400 tabular-nums whitespace-nowrap" title="${dashEscapeRingHtml(bal.sourceLabel)}">
                ${escapeHtmlAttr(t('dash.coveredPct', { pct: bal.intakePct, src: hasHealth ? t('dash.sourceHealth') : (bal.statusBadge || 'Berechnet') }))}
              </div>
            </div>
          </div>

          <div class="mt-2 flex items-center justify-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-zinc-400 tabular-nums">
            ${isHighIntakeMode ? `
              <span>${escapeHtmlAttr(t('dash.intakeColon'))} <strong class="text-zinc-100">${eatenFmt} kcal</strong></span>
              <span class="opacity-40">·</span>
              <span>${bal.deltaWord}: <strong class="${bal.isSurplus ? 'text-rose-300' : (bal.isDeficit ? 'text-cyan-300' : 'text-zinc-100')}">${bal.deltaSign}${fmt(bal.deltaAbs)} kcal</strong> <span class="text-zinc-500">${escapeHtmlAttr(t('dash.goalInline', { val: totalNeedFmt }))}</span></span>
            ` : `
              <span>${escapeHtmlAttr(t('dash.intakeColon'))} <strong class="text-zinc-100">${eatenFmt} kcal</strong></span>
              <span class="opacity-40">·</span>
              <span>${escapeHtmlAttr(bal.isExpected ? t('dash.expectedColon') : t('dash.needColon'))}: <strong class="text-zinc-100">${tilde}${totalNeedFmt} kcal</strong>${showActual ? ` <span class="text-zinc-500">${escapeHtmlAttr(t('dash.currentInlinePlain', { val: actualFmt }))}</span>` : ''}</span>
            `}
          </div>
          <div class="mt-1 text-[10px] text-zinc-500 text-center">
            ${escapeHtmlAttr(t('dash.ringHint'))}
          </div>
        </div>

        <!-- Floating Contextual Tooltip / Detail Overlay (no layout shift, no clipping on narrow screens) -->
        <div id="dashRingTooltip" role="status" aria-live="polite" aria-hidden="${activeKey ? 'false' : 'true'}"
          onmouseenter="dashCancelHideRingDetail()" onmouseleave="dashScheduleHideRingDetail()"
          class="tel-ring-tooltip ${activeKey ? 'is-visible' : ''}">
          ${activeKey ? dashRenderRingTooltipContent(activeKey) : ''}
        </div>
      </section>

      <!-- Section 2: AUFGENOMMENE MAKROS -->
      <section id="sec-dash-macros" class="telemetry-card rounded-3xl p-3 sm:p-5 space-y-3.5">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-xs sm:text-[13px] font-bold uppercase tracking-[0.06em] text-zinc-100">${escapeHtmlAttr(t('dash.macrosConsumed'))}</h2>
          <button type="button" onclick="openCaptureDirectHub()" class="text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap transition">${escapeHtmlAttr(t('dash.logBtn'))}</button>
        </div>

        <!-- Stacked Macro Distribution Bar: Makro-Identität bleibt stets eindeutig (Cyan / Koralle / Blau) -->
        <div class="h-3.5 w-full rounded-full bg-white/[0.06] overflow-hidden flex gap-0.5 p-0.5">
          <div class="h-full rounded-l-full ${hasMacroSum ? 'macro-bg-carbs' : 'macro-bg-carbs opacity-25'} transition-all duration-500" style="width:${segC.toFixed(1)}%"></div>
          <div class="h-full ${hasMacroSum ? (pIsHit ? 'macro-bg-hit' : 'macro-bg-protein') : 'macro-bg-protein opacity-25'} transition-all duration-500" style="width:${segP.toFixed(1)}%"></div>
          <div class="h-full rounded-r-full ${hasMacroSum ? 'macro-bg-fat' : 'macro-bg-fat opacity-25'} transition-all duration-500" style="width:${segF.toFixed(1)}%"></div>
        </div>

        <!-- 3 Macro Cards (Makro-Identität bleibt bei Überziehung erhalten; Überziehung als separates Pill-Badge) -->
        <div class="grid grid-cols-3 gap-1.5 sm:gap-2 min-w-0">
          <button type="button" onclick="openDashboardSection('bilanz')" class="telemetry-macro-carbs ${cIsOver ? 'is-over' : ''} rounded-2xl p-2 sm:p-2.5 text-left space-y-1.5 hover:brightness-110 transition min-w-0 overflow-hidden">
            <div class="flex flex-col items-start sm:flex-row sm:items-center gap-1 sm:gap-1.5 min-w-0">
              <span class="w-6 h-6 sm:w-7 sm:h-7 rounded-full macro-badge-carbs flex items-center justify-center shrink-0">${wheatIcon}</span>
              <div class="min-w-0 leading-tight max-w-full">
                <div class="text-[clamp(0.58rem,2.55vw,0.69rem)] font-semibold text-white tracking-[-0.015em] leading-tight">${escapeHtmlAttr(t('dash.carbs'))}</div>
                ${t('dash.carbsSub') ? `<div class="text-[9px] sm:text-[9.5px] macro-text-carbs opacity-80">${escapeHtmlAttr(t('dash.carbsSub'))}</div>` : ''}
              </div>
            </div>
            <div class="flex flex-wrap items-baseline gap-x-0.5 text-[11px] sm:text-[12px] font-bold text-white tabular-nums leading-tight"><span>${cGrams} g</span><span class="font-normal text-zinc-400 text-[9px] sm:text-[10px]">/ ${cGoal > 0 ? `${cGoal} g` : '—'}</span></div>
            <div class="ember-macro-bar-track">
              <div class="ember-macro-bar-fill ember-macro-bar-carbs" style="width:${pctC}%"></div>
            </div>
            <div class="flex flex-wrap items-center gap-1 text-[8.5px] sm:text-[9.5px] text-zinc-300 tabular-nums leading-tight">
              <span>${escapeHtmlAttr(t('dash.pctOfGoal', { pct: hasMacroSum ? shareC : pctC }))}</span>
              ${cIsOver ? `<span class="macro-over-pill">${escapeHtmlAttr(t('dash.pctOver', { pct: rawPctC }))}</span>` : ''}
            </div>
          </button>

          <button type="button" onclick="openDashboardSection('bilanz')" class="telemetry-macro-protein ${pIsHit ? 'is-hit' : ''} rounded-2xl p-2 sm:p-2.5 text-left space-y-1.5 hover:brightness-110 transition min-w-0 overflow-hidden">
            <div class="flex flex-col items-start sm:flex-row sm:items-center gap-1 sm:gap-1.5 min-w-0">
              <span class="w-6 h-6 sm:w-7 sm:h-7 rounded-full ${pIsHit ? 'macro-badge-hit' : 'macro-badge-protein'} flex items-center justify-center shrink-0">${meatIcon}</span>
              <div class="min-w-0 leading-tight max-w-full">
                <div class="text-[clamp(0.58rem,2.55vw,0.69rem)] font-semibold text-white tracking-[-0.015em] leading-tight">${escapeHtmlAttr(t('dash.protein'))}</div>
                ${t('dash.proteinSub') ? `<div class="text-[9px] sm:text-[9.5px] ${pIsHit ? 'macro-text-hit' : 'macro-text-protein'} opacity-80">${escapeHtmlAttr(t('dash.proteinSub'))}</div>` : ''}
              </div>
            </div>
            <div class="flex flex-wrap items-baseline gap-x-0.5 text-[11px] sm:text-[12px] font-bold text-white tabular-nums leading-tight"><span>${pGrams} g</span><span class="font-normal text-zinc-400 text-[9px] sm:text-[10px]">/ ${pGoal > 0 ? `${pGoal} g` : '—'}</span></div>
            <div class="ember-macro-bar-track">
              <div class="ember-macro-bar-fill ${pIsHit ? 'ember-macro-bar-protein-hit' : 'ember-macro-bar-protein'}" style="width:${pctP}%"></div>
            </div>
            <div class="text-[8.5px] sm:text-[9.5px] ${pIsHit ? 'macro-text-hit font-semibold' : 'text-zinc-300'} tabular-nums leading-tight">${escapeHtmlAttr(t('dash.pctOfGoal', { pct: hasMacroSum ? shareP : pctP }))}</div>
          </button>

          <button type="button" onclick="openDashboardSection('bilanz')" class="telemetry-macro-fat ${fIsOver ? 'is-over' : ''} rounded-2xl p-2 sm:p-2.5 text-left space-y-1.5 hover:brightness-110 transition min-w-0 overflow-hidden">
            <div class="flex flex-col items-start sm:flex-row sm:items-center gap-1 sm:gap-1.5 min-w-0">
              <span class="w-6 h-6 sm:w-7 sm:h-7 rounded-full macro-badge-fat flex items-center justify-center shrink-0">${avoIcon}</span>
              <div class="min-w-0 leading-tight max-w-full">
                <div class="text-[clamp(0.58rem,2.55vw,0.69rem)] font-semibold text-white tracking-[-0.015em] leading-tight">${escapeHtmlAttr(t('dash.fats'))}</div>
                ${t('dash.fatsSub') ? `<div class="text-[9px] sm:text-[9.5px] macro-text-fat opacity-80">${escapeHtmlAttr(t('dash.fatsSub'))}</div>` : ''}
              </div>
            </div>
            <div class="flex flex-wrap items-baseline gap-x-0.5 text-[11px] sm:text-[12px] font-bold text-white tabular-nums leading-tight"><span>${fGrams} g</span><span class="font-normal text-zinc-400 text-[9px] sm:text-[10px]">/ ${fGoal > 0 ? `${fGoal} g` : '—'}</span></div>
            <div class="ember-macro-bar-track">
              <div class="ember-macro-bar-fill ember-macro-bar-fat" style="width:${pctF}%"></div>
            </div>
            <div class="flex flex-wrap items-center gap-1 text-[8.5px] sm:text-[9.5px] text-zinc-300 tabular-nums leading-tight">
              <span>${escapeHtmlAttr(t('dash.pctOfGoal', { pct: hasMacroSum ? shareF : pctF }))}</span>
              ${fIsOver ? `<span class="macro-over-pill">${escapeHtmlAttr(t('dash.pctOver', { pct: rawPctF }))}</span>` : ''}
            </div>
          </button>
        </div>

        <div class="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 pt-2.5 border-t border-white/[0.08] text-[12.5px] sm:text-sm tabular-nums">
          <span class="text-zinc-300 font-medium">${escapeHtmlAttr(t('dash.calorieIntakeColon'))}</span>
          <span class="whitespace-nowrap"><strong class="text-white font-bold">${fmt(safeEaten)}</strong> <span class="text-zinc-400">/ ${fmt(intakeGoal)} kcal</span></span>
        </div>
      </section>

      <!-- Section 3: AKTIVITÄT & MAHLZEITEN -->
      <section id="sec-dash-activity-meals" class="telemetry-card rounded-3xl p-3 sm:p-5 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-xs sm:text-[13px] font-bold uppercase tracking-[0.06em] text-zinc-100">${escapeHtmlAttr(t('dash.activityMealsTitle'))}</h2>
          <button type="button" onclick="openDashboardSection('bilanz')" class="text-[11px] font-semibold text-zinc-400 hover:text-cyan-300 whitespace-nowrap transition">${escapeHtmlAttr(t('dash.detailsLink'))}</button>
        </div>
        <div class="grid grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] gap-2 sm:gap-3 text-[11.5px] sm:text-xs tabular-nums min-w-0">
          <div class="space-y-2.5 min-w-0 pr-2 border-r border-white/[0.08]">
            <div class="pl-2.5 border-l-2 border-cyan-400 space-y-0.5 min-w-0">
              <div class="text-zinc-400 text-[10.5px] sm:text-[11px]">${escapeHtmlAttr(t('dash.stepsColon'))}</div>
              <div class="text-[11.5px] sm:text-[12.5px] text-white font-semibold leading-snug">${fmt(stepsVal)} <span class="font-normal text-zinc-400 text-[10.5px] sm:text-[11px]">/ ${fmt(stepsGoal)}${stepsReached ? ' ✓' : ''}</span></div>
            </div>
            <div class="pl-2.5 border-l-2 border-rose-400 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
              <span class="text-zinc-400 text-[10.5px] sm:text-[11px]">${escapeHtmlAttr(t('dash.activeTimeColon'))}</span>
              <span class="text-[11.5px] sm:text-[12.5px] text-white font-semibold whitespace-nowrap">${workoutMinutes} ${escapeHtmlAttr(t('dash.minShort'))}</span>
            </div>
          </div>
          <div class="space-y-1.5 min-w-0">
            <div class="flex items-center justify-between gap-2 min-w-0">
              <span class="text-zinc-400 whitespace-nowrap">${escapeHtmlAttr(t('dash.breakfastColon'))}</span>
              <strong class="text-white shrink-0 whitespace-nowrap">${Math.round(mealKcal.breakfast)} kcal</strong>
            </div>
            <div class="flex items-center justify-between gap-2 min-w-0">
              <span class="text-zinc-400 whitespace-nowrap"><span class="tel-meal-long">${escapeHtmlAttr(t('dash.lunchColon'))}</span><span class="tel-meal-short">${escapeHtmlAttr(t('dash.lunchShortColon'))}</span></span>
              <strong class="text-white shrink-0 whitespace-nowrap">${Math.round(mealKcal.lunch)} kcal</strong>
            </div>
            <div class="flex items-center justify-between gap-2 min-w-0">
              <span class="text-zinc-400 whitespace-nowrap"><span class="tel-meal-long">${escapeHtmlAttr(t('dash.dinnerColon'))}</span><span class="tel-meal-short">${escapeHtmlAttr(t('dash.dinnerShortColon'))}</span></span>
              <strong class="text-white shrink-0 whitespace-nowrap">${Math.round(mealKcal.dinner)} kcal</strong>
            </div>
            ${mealKcal.snack > 0 ? `<div class="flex items-center justify-between gap-2 min-w-0">
              <span class="text-zinc-400 whitespace-nowrap">${escapeHtmlAttr(t('dash.snacksColon'))}</span>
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
            <span class="whitespace-nowrap">${escapeHtmlAttr(t('dash.activity'))}</span>
          </span>
          <span class="text-[11px] font-semibold tabular-nums text-teal-400 shrink-0">${ws ? `${ws.doneThisWeek}/${ws.goal}` : '—'}</span>
        </div>
        <div class="text-base font-bold tabular-nums text-white leading-tight truncate">${sportBonus > 0 ? `+${sportBonus} kcal` : (todayWorkout ? `✓ ${escapeHtmlAttr(todayWorkout.title || t('dash.activeFallback'))}` : '0 kcal')}</div>
        <div class="w-full h-1 bg-zinc-800/80 rounded-full overflow-hidden">
          <div class="h-full rounded-full bg-teal-400" style="width:${weekPct}%"></div>
        </div>
      </button>
    `);
  }

  if (isModuleEnabled('co2') || co2WeekKg > 0) {
    const co2Click = typeof co2OpenDashboardModal === 'function' ? 'co2OpenDashboardModal()' : "dashSetTrendMetric('co2')";
    const co2Loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
    const co2Str = co2WeekKg.toLocaleString(co2Loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    cards.push(`
      <button type="button" onclick="${co2Click}"
        class="ember-kpi-card telemetry-card text-left rounded-2xl hover:brightness-110 p-3.5 space-y-1.5 active:scale-[0.98] transition min-w-0">
        <div class="flex items-center justify-between gap-1.5">
          <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-400 min-w-0">
            ${uiIcon('leaf', 'w-3.5 h-3.5 text-emerald-400 shrink-0')}
            <span class="whitespace-nowrap">CO₂e</span>
          </span>
          <span class="text-[11px] font-semibold tabular-nums text-zinc-500 shrink-0">${escapeHtmlAttr(t('dash.daysShort', { n: 7 }))}</span>
        </div>
        <div class="text-base font-bold tabular-nums text-white leading-tight truncate">${co2Str} <span class="text-xs font-normal text-zinc-400">kg</span></div>
        <div class="text-[11px] tabular-nums text-zinc-400 truncate">${co2TodayKg > 0 ? escapeHtmlAttr(t('dash.co2Today', { val: co2TodayKg.toLocaleString(co2Loc, { maximumFractionDigits: 1 }) })) : escapeHtmlAttr(t('dash.co2Balance'))}</div>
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
      { id: 'sertraline', icon: '💊', label: t('dash.habitSertraline'), kind: 'routine' },
      { id: 'creatine', icon: '💊', label: t('dash.habitCreatine'), kind: 'routine' },
      { id: 'skincare', icon: '🧴', label: t('dash.habitSkincare'), kind: 'routine' },
      { id: 'shower', icon: '🚿', label: t('dash.habitShower'), kind: 'routine' }
    ].forEach(r => {
      if (cfg.routineItems && cfg.routineItems[r.id] !== false) rows.push(r);
    });
  }
  if (cfg.categories && cfg.categories.alcohol !== false) {
    rows.push({ id: 'alcohol', icon: '🍷', label: t('dash.habitAlcoholFree'), kind: 'alcohol' });
  }
  if (cfg.categories && cfg.categories.nicotine !== false && typeof isNicotineHidden === 'function' && !isNicotineHidden()) {
    rows.push({ id: 'nicotine', icon: '🚭', label: t('dash.habitNicotineFree'), kind: 'nicotine' });
  }
  if (typeof getCustomHabits === 'function') {
    getCustomHabits(true).forEach(h => {
      rows.push({ id: h.id, icon: h.icon || '✓', label: h.name, kind: 'custom', habit: h });
    });
  }

  if (rows.length === 0) {
    return `<div class="py-3 text-center text-xs text-zinc-400">${escapeHtmlAttr(t('dash.emptyHabits'))} <button type="button" onclick="switchTab('habits')" class="text-cyan-400 font-semibold ml-1">${escapeHtmlAttr(t('dash.setupArrow'))}</button></div>`;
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
    return `<div class="w-5 sm:w-6 text-center text-[9px] font-semibold ${isSel ? 'text-cyan-400' : 'text-zinc-500'}">${wd}</div>`;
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
      const stLabel = st === 'ok' ? t('dash.statusDone') : (st === 'bad' ? t('dash.statusMissed') : t('dash.statusOpen'));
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
          ${streak >= 2 ? `<span class="text-[9px] font-semibold px-1 rounded-full bg-cyan-500/15 text-cyan-300 shrink-0">🔥${streak}</span>` : ''}
        </div>
        <div class="flex items-center gap-1 shrink-0">${cellsHtml}</div>
      </div>`;
  }).join('');

  return `
    <div id="sec-dash-habit-matrix" class="space-y-1">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[10px] text-zinc-400">${escapeHtmlAttr(t('dash.habitsDoneToday', { done: todayOk, total: visibleRows.length }))}</span>
        <div class="flex items-center gap-1">${dayHeaders}</div>
      </div>
      <div class="divide-y divide-border/50">${rowsHtml}</div>
      <div class="flex justify-end pt-0.5">
        <button type="button" onclick="switchTab('habits')" class="text-[10px] text-cyan-400 hover:text-cyan-300 font-semibold">${escapeHtmlAttr(t('dash.allHabitsCount', { count: rows.length }))}</button>
      </div>
    </div>
  `;
}

function dashRenderHabitMatrixCard(endDateStr) {
  return `<section id="sec-dash-habit-matrix-wrap" class="bg-card border border-border rounded-2xl p-3">${dashRenderHabitMatrixInner(endDateStr)}</section>`;
}

function dashRenderSevenDayTrendCard(endDateStr) {
  const dates = dashGet7DayDates(endDateStr || state.selectedDate);
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
  const daysShort7 = t('dash.daysShort', { n: 7 });
  const pills = [
    { id: 'calories', label: t('dash.pillKcal'), activeCls: 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300' },
    { id: 'weight', label: t('dash.pillWeight'), activeCls: 'bg-sky-500/20 border-sky-500/50 text-sky-300' },
    { id: 'activity', label: t('dash.pillActivity'), activeCls: 'bg-teal-500/20 border-teal-500/50 text-teal-300' },
    { id: 'co2', label: t('dash.pillCo2'), activeCls: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' },
    ...(isModuleEnabled('habits') ? [{ id: 'habits', label: t('dash.pillHabits'), activeCls: 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300' }] : [])
  ];

  const pillHtml = pills.map(p => {
    const active = dashTrendMetric === p.id;
    const cls = active ? p.activeCls : 'bg-zinc-900/80 border-border text-zinc-400 hover:text-zinc-200';
    return `<button type="button" onclick="dashSetTrendMetric('${p.id}')" class="px-2 py-0.5 rounded-full border text-[10px] font-semibold transition ${cls}">${escapeHtmlAttr(p.label)}</button>`;
  }).join('');

  if (dashTrendMetric === 'habits') {
    return `
      <section id="sec-dash-trend" class="relative bg-card border border-border rounded-2xl p-3 space-y-2">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <h2 class="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">${escapeHtmlAttr(t('dash.trendTitle'))}</h2>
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
  let emptyTitle = (typeof t === 'function' ? t('dash.empty7d') : 'Noch keine Daten in den letzten 7 Tagen');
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
    emptyTitle = t('dash.emptyCalories');
    emptyBtn = `<button type="button" onclick="openCaptureDirectHub()" class="px-2.5 py-1 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-[11px] font-semibold transition">${escapeHtmlAttr(t('dash.logMealBtn'))}</button>`;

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
                ${fH > 0 ? `<rect x="${x}" y="${fY}" width="${barW}" height="${fH + 0.4}" fill="#60A5FA" />` : ''}
              </g>`;
          } else {
            barContent = `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="#60A5FA" opacity="${barOp}" />`;
          }
        }

        const goalTxt = s.hasHealth && s.goal > 0 ? `${s.goal.toLocaleString(loc)} kcal` : t('dash.healthPending');
        const curveTxt = s.hasHealth && s.expectedKcal > 0 ? ` · ${t('dash.curveLabel')}: ${s.expectedKcal.toLocaleString(loc)}` : '';
        const tip = `${s.kcal.toLocaleString(loc)} / ${goalTxt}${curveTxt} · P ${s.p}g · C ${s.c}g · F ${s.f}g`;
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
        ? `<span class="inline-flex items-center gap-1.5 font-medium"><span class="macro-text-carbs">C ${sel.c}g</span><span class="text-zinc-600">·</span><span class="macro-text-protein">P ${sel.p}g</span><span class="text-zinc-600">·</span><span class="macro-text-fat">F ${sel.f}g</span></span>`
        : '';
      readoutHtml = `<span><strong class="text-white">${sel.wd} ${sel.dm}:</strong> ${sel.kcal > 0 ? `${sel.kcal.toLocaleString(loc)} kcal` : '—'}</span>
        ${macroReadout}
        ${sel.hasHealth && sel.goal > 0
          ? `<span class="inline-flex items-center gap-1.5 font-semibold"><span class="${diff > 0 ? 'text-rose-400' : 'text-cyan-300'}">${escapeHtmlAttr(t('dash.goalLabel'))}: ${sel.goal.toLocaleString(loc)}</span>${sel.expectedKcal > 0 ? `<span class="text-sky-300">· ${escapeHtmlAttr(t('dash.curveLabel'))}: ${sel.expectedKcal.toLocaleString(loc)}</span>` : ''}</span>`
          : `<span class="text-zinc-500">${escapeHtmlAttr(t('dash.healthPending'))}</span>`}`;
    }
  } else if (dashTrendMetric === 'weight') {
    const valid = series.filter(s => s.weight !== null);
    hasData = valid.length > 0;
    emptyIcon = 'scale';
    emptyTitle = t('dash.emptyWeight');
    emptyBtn = `<button type="button" onclick="openWeightModal()" class="px-2.5 py-1 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[11px] font-semibold transition">${escapeHtmlAttr(t('dash.addWeightBtn'))}</button>`;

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
        const tip = s.weight !== null ? `${s.weight.toFixed(1)} kg` : t('dash.noMeasurement');
        const dot = s.weight !== null
          ? `<circle cx="${cx}" cy="${yOf(s.weight)}" r="${isSel ? 4.5 : 3.5}" fill="#38bdf8" stroke="#f8fafc" stroke-width="${isSel ? 1.8 : 1}" />`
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

      svgInner = `<defs><linearGradient id="emberWeightArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.35" /><stop offset="100%" stop-color="#38bdf8" stop-opacity="0.02" /></linearGradient></defs>${gridSvg}${areaPath ? `<path d="${areaPath}" fill="url(#emberWeightArea)" />` : ''}${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />` : ''}${dotsAndLabels}`;
      const sel = series[activeIdx];
      const delta = valid.length >= 2 ? (valid[valid.length - 1].weight - valid[0].weight) : 0;
      readoutHtml = `<span><strong class="text-white">${sel.wd} ${sel.dm}:</strong> ${sel.weight !== null ? `${sel.weight.toFixed(1)} kg` : '—'}</span>
        <span class="text-sky-300 font-semibold">${valid.length >= 2 ? `${daysShort7}: ${delta > 0 ? '+' : ''}${delta.toFixed(1)} kg` : escapeHtmlAttr(t('dash.oneMeasurement', { count: valid.length }))}</span>`;
    }
  } else if (dashTrendMetric === 'activity') {
    hasData = series.some(s => s.activityKcal > 0 || s.workoutCount > 0);
    emptyIcon = 'activity';
    emptyTitle = t('dash.emptyActivity');
    emptyBtn = `<button type="button" onclick="switchTab('sport')" class="px-2.5 py-1 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 text-[11px] font-semibold transition">${escapeHtmlAttr(t('dash.startWorkoutBtn'))}</button>`;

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
        const tip = t('dash.workoutCountTip', { kcal: s.activityKcal, count: s.workoutCount });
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
        <span class="text-teal-300 font-semibold">${daysShort7}: +${weekSum.toLocaleString(loc)} kcal</span>`;
    }
  } else if (dashTrendMetric === 'co2') {
    hasData = series.some(s => s.co2Kg > 0);
    emptyIcon = 'leaf';
    emptyTitle = t('dash.emptyCo2');
    emptyBtn = typeof co2OpenDashboardModal === 'function'
      ? `<button type="button" onclick="co2OpenDashboardModal()" class="px-2.5 py-1 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-[11px] font-semibold transition">${escapeHtmlAttr(t('dash.co2DashboardBtn'))}</button>`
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
        const tip = `${s.co2Kg.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg CO₂e`;
        return `
          <g class="cursor-pointer"
            onmouseenter="dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)"
            onmouseleave="dashHideChartTip('dashTrendTip')"
            onclick="dashSelectTrendDay(${i}); dashShowChartTip('dashTrendTip', '${s.wd} ${s.dm}', '${tip}', event)">
            <rect x="${cx - slotW / 2}" y="${padT}" width="${slotW}" height="${plotH + padB}" fill="transparent" />
            <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="${s.co2Kg > 0 ? '#34C786' : '#151c24'}" opacity="${isSel ? '1' : '0.82'}"
              ${isSel ? 'stroke="#ffffff" stroke-width="1.1"' : ''} />
            <text x="${cx}" y="${H - 4}" text-anchor="middle" font-size="9" font-weight="${isSel ? '700' : '500'}" fill="currentColor"
              class="${isSel ? 'text-white' : 'text-zinc-400'}">${s.wd}</text>
          </g>`;
      }).join('');

      svgInner = `${gridSvg}${barsSvg}`;
      const sel = series[activeIdx];
      const weekSum = series.reduce((sum, x) => sum + x.co2Kg, 0);
      readoutHtml = `<span><strong class="text-white">${sel.wd} ${sel.dm}:</strong> ${sel.co2Kg.toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg</span>
        <span class="text-emerald-300 font-semibold">${daysShort7}: ${weekSum.toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg</span>`;
    }
  }

  return `
    <section id="sec-dash-trend" class="relative bg-card border border-border rounded-2xl p-3 space-y-2">
      <div class="flex items-center justify-between gap-1.5 flex-wrap">
        <h2 class="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">${escapeHtmlAttr(t('dash.trendTitle'))}</h2>
        <div class="flex items-center gap-1 flex-wrap">${pillHtml}</div>
      </div>

      <div id="dashTrendTip" class="hidden pointer-events-none absolute top-9 z-20 px-2.5 py-1.5 rounded-xl bg-zinc-950/95 border border-zinc-700 shadow-xl max-w-[220px] text-center"></div>

      ${hasData ? `
        <div class="w-full overflow-hidden">
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto select-none overflow-visible" role="img" aria-label="${escapeHtmlAttr(t('dash.trendChartAria'))}">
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
