// Bio-QM (SAP QM): Reine Auswertungs- & Korrelationsschicht auf vorhandenen Amber-Daten
// Keine doppelte Datenerfassung; optional ein-/ausschaltbar über state.settings.modules.bioQm

let bioQmRangeDays = 30;
let bioQmExpandedId = null;

function bioQmEnabled() {
  if (typeof isModuleEnabled === 'function') return isModuleEnabled('bioQm');
  return !!(typeof state !== 'undefined' && state && state.settings && state.settings.modules && state.settings.modules.bioQm === true);
}

function bioQmEnsureState() {
  if (typeof state === 'undefined' || !state) return;
  if (!state.settings || typeof state.settings !== 'object') state.settings = {};
  if (!state.settings.modules || typeof state.settings.modules !== 'object' || Array.isArray(state.settings.modules)) {
    state.settings.modules = {};
  }
}

function bioQmToggleEnabled() {
  bioQmEnsureState();
  if (typeof setModuleEnabled === 'function') {
    setModuleEnabled('bioQm', !bioQmEnabled());
    return;
  }
  state.settings.modules.bioQm = !bioQmEnabled();
  if (typeof saveState === 'function') saveState();
  if (typeof render === 'function') render();
}

function bioQmSetRange(days) {
  bioQmRangeDays = days === 60 ? 60 : 30;
  bioQmExpandedId = null;
  if (typeof render === 'function') render();
}

function bioQmToggleDetails(id) {
  bioQmExpandedId = bioQmExpandedId === id ? null : id;
  if (typeof render === 'function') render();
}

function bioQmEsc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function bioQmAddDays(isoStr, delta) {
  const dt = new Date(isoStr + 'T12:00:00');
  dt.setDate(dt.getDate() + delta);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function bioQmDateList(days) {
  const today = typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10);
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    out.push(bioQmAddDays(today, -i));
  }
  return out;
}

function bioQmAvg(arr) {
  if (!arr || !arr.length) return null;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function bioQmWorkoutVolume(w) {
  if (!w || w.type !== 'strength') return 0;
  if (w.summary && Number(w.summary.volKg) > 0) return Number(w.summary.volKg);
  let vol = 0;
  (w.exercises || []).forEach(ex => {
    (ex.sets || []).forEach(s => {
      if (s && s.done !== false) {
        const kg = Number(s.weight) || 0;
        const reps = Number(s.reps) || 0;
        if (kg > 0 && reps > 0) vol += kg * reps;
      }
    });
  });
  return Math.round(vol);
}

function bioQmWorkoutSets(w) {
  if (!w) return 0;
  if (w.summary && Number(w.summary.sets) > 0) return Number(w.summary.sets);
  let sets = 0;
  (w.exercises || []).forEach(ex => {
    (ex.sets || []).forEach(s => {
      if (s && s.done !== false) sets += 1;
    });
  });
  return sets;
}

function bioQmBuildDataset(days) {
  const dates = bioQmDateList(days);
  const dateSet = new Set(dates);
  const logs = (state && state.logs && typeof state.logs === 'object') ? state.logs : {};
  const workouts = Array.isArray(state?.workouts) ? state.workouts : [];
  const hmMap = (state && state.healthMetrics && typeof state.healthMetrics === 'object') ? state.healthMetrics : {};
  const inv = (state && state.inventory && typeof state.inventory === 'object') ? state.inventory : {};

  // Gewicht nach Datum
  const weightByDate = {};
  (Array.isArray(state?.weightHistory) ? state.weightHistory : []).forEach(w => {
    if (w && w.date && Number(w.weight) > 0) weightByDate[w.date] = w;
  });

  // Workouts nach Datum
  const workoutsByDate = {};
  workouts.forEach(w => {
    if (!w || !w.date) return;
    if (!workoutsByDate[w.date]) workoutsByDate[w.date] = [];
    workoutsByDate[w.date].push(w);
  });

  // Supplement-Tage aus GI_CONSUMPTION-Belegen + Kreatin-Routine
  const suppDates = new Set();
  const docs = typeof invDocs === 'function' ? invDocs() : (Array.isArray(state?.materialDocuments) ? state.materialDocuments : []);
  docs.forEach(doc => {
    if (!doc || doc.isReversed || doc.movementType !== 'GI_CONSUMPTION' || !doc.postingDate) return;
    const ref = String(doc.referenceId || '');
    const isSuppRef = ref.startsWith('supw_') || ref.startsWith('supr_');
    const hasSuppItem = Array.isArray(doc.items) && doc.items.some(it => {
      const item = it && it.foodId ? inv[it.foodId] : null;
      return !!(item && (item.supplement === true || item.sportDose));
    });
    if (isSuppRef || hasSuppItem) suppDates.add(doc.postingDate);
  });

  Object.keys(logs).forEach(d => {
    if (logs[d] && logs[d].routines && logs[d].routines.creatine === true) {
      suppDates.add(d);
    }
  });

  const rows = dates.map(date => {
    const log = logs[date] || null;
    const entries = log && Array.isArray(log.entries) ? log.entries : [];
    const dayKcal = entries.reduce((s, e) => s + (Number(e.kcal) || 0), 0);
    const dayProtein = entries.reduce((s, e) => s + (Number(e.p) || 0), 0);
    const dayWorkouts = workoutsByDate[date] || [];
    const hm = hmMap[date] || null;
    const steps = hm && hm.steps != null && Number.isFinite(Number(hm.steps)) ? Math.max(0, Math.round(Number(hm.steps))) : null;
    const wEntry = weightByDate[date] || null;
    const nextW = weightByDate[bioQmAddDays(date, 1)] || null;
    const nextWeightDelta = (wEntry && nextW) ? (Number(nextW.weight) - Number(wEntry.weight)) : null;

    let kcalBalance = null;
    if (dayKcal > 200 && typeof getDynamicCalorieTarget === 'function') {
      const target = getDynamicCalorieTarget(date);
      const tdee = target && target.hasHealthCalories ? (Number(target.totalBurned) || 0) : 0;
      if (tdee > 0) kcalBalance = dayKcal - tdee;
    }

    const strengthVol = dayWorkouts.reduce((s, w) => s + bioQmWorkoutVolume(w), 0);
    const totalSets = dayWorkouts.reduce((s, w) => s + bioQmWorkoutSets(w), 0);
    const cardioMin = dayWorkouts
      .filter(w => w.type !== 'strength')
      .reduce((s, w) => s + (Number(w.duration) || 0), 0);

    const hasSleep = hm && (hm.sleep_hours != null || hm.sleep_minutes != null || hm.sleepScore != null);
    const hasHrv = hm && (hm.hrv_ms != null || hm.hrv != null);
    const hasRhr = hm && (hm.resting_hr != null || hm.restingHr != null);

    return {
      date,
      inRange: dateSet.has(date),
      hasWorkout: dayWorkouts.length > 0,
      hasStrength: dayWorkouts.some(w => w.type === 'strength'),
      strengthVol,
      totalSets,
      cardioMin,
      hasSupplement: suppDates.has(date),
      dayKcal,
      dayProtein,
      kcalBalance,
      steps,
      isActive: dayWorkouts.length > 0 || (steps !== null && steps >= 8000),
      weight: wEntry ? Number(wEntry.weight) : null,
      bodyWater: wEntry && wEntry.bodyWater != null ? Number(wEntry.bodyWater) : null,
      muscle: wEntry && wEntry.muscle != null ? Number(wEntry.muscle) : null,
      nextWeightDelta,
      sleepHours: hasSleep ? (hm.sleep_hours != null ? Number(hm.sleep_hours) : Number(hm.sleep_minutes) / 60) : null,
      hrvMs: hasHrv ? Number(hm.hrv_ms ?? hm.hrv) : null,
      restingHr: hasRhr ? Number(hm.resting_hr ?? hm.restingHr) : null
    };
  });

  return { rows, dates };
}

function bioQmEvaluate(days = 30) {
  const { rows } = bioQmBuildDataset(days);
  const checks = [];
  const MIN_GROUP = 5;
  const MIN_WORKOUT_GROUP = 4;

  // 1. QM-SUP-01: Supplement-Adhärenz -> Trainingsvolumen / Körperwasser
  const strengthWithSupp = rows.filter(r => r.hasStrength && r.strengthVol > 0 && r.hasSupplement).map(r => r.strengthVol);
  const strengthNoSupp = rows.filter(r => r.hasStrength && r.strengthVol > 0 && !r.hasSupplement).map(r => r.strengthVol);
  if (strengthWithSupp.length >= MIN_WORKOUT_GROUP && strengthNoSupp.length >= MIN_WORKOUT_GROUP) {
    const avgWith = bioQmAvg(strengthWithSupp);
    const avgNo = bioQmAvg(strengthNoSupp);
    const pct = avgNo > 0 ? Math.round(((avgWith - avgNo) / avgNo) * 100) : 0;
    const ok = pct >= -5;
    checks.push({
      id: 'QM-SUP-01',
      title: 'Supplement-Wirkung (Kraftvolumen)',
      status: ok ? 'ok' : 'warn',
      badge: ok ? (typeof t === 'function' ? t('bio.badgeOk') : 'OK') : (typeof t === 'function' ? t('bio.badgeWarn') : 'Auffällig'),
      summary: typeof t === 'function' ? t('bio.suppVolSummary', { with: Math.round(avgWith).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE')), nWith: strengthWithSupp.length, no: Math.round(avgNo).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE')), nNo: strengthNoSupp.length }) : `Mit: Ø ${Math.round(avgWith).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} kg (n=${strengthWithSupp.length}) · Ohne: Ø ${Math.round(avgNo).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} kg (n=${strengthNoSupp.length})`,
      deltaLabel: `${pct >= 0 ? '+' : ''}${pct} %`,
      detail: typeof t === 'function' ? t('bio.suppVolDetail') : `Vergleicht das bewegte Kraft-Trainingsvolumen an Tagen mit gebuchtem Supplement (GI_CONSUMPTION oder Kreatin-Routine) gegen Tage ohne Einnahme.`
    });
  } else {
    const waterWith = rows.filter(r => r.bodyWater != null && r.hasSupplement).map(r => r.bodyWater);
    const waterNo = rows.filter(r => r.bodyWater != null && !r.hasSupplement).map(r => r.bodyWater);
    if (waterWith.length >= MIN_GROUP && waterNo.length >= MIN_GROUP) {
      const avgWith = bioQmAvg(waterWith);
      const avgNo = bioQmAvg(waterNo);
      const diff = Math.round((avgWith - avgNo) * 10) / 10;
      checks.push({
        id: 'QM-SUP-01',
        title: typeof t === 'function' ? t('bio.suppWaterTitle') : 'Supplement-Wirkung (Körperwasser)',
        status: diff >= -0.3 ? 'ok' : 'warn',
        badge: diff >= -0.3 ? (typeof t === 'function' ? t('bio.badgeOk') : 'OK') : (typeof t === 'function' ? t('bio.badgeWarn') : 'Auffällig'),
        summary: typeof t === 'function' ? t('bio.suppWaterSummary', { with: avgWith.toFixed(1), nWith: waterWith.length, no: avgNo.toFixed(1), nNo: waterNo.length }) : `Mit: Ø ${avgWith.toFixed(1)} % (n=${waterWith.length}) · Ohne: Ø ${avgNo.toFixed(1)} % (n=${waterNo.length})`,
        deltaLabel: `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} %`,
        detail: typeof t === 'function' ? t('bio.suppWaterDetail') : `Vergleicht den FitDays-Körperwasseranteil an Tagen mit vs. ohne Supplement-Buchung.`
      });
    } else {
      checks.push({
        id: 'QM-SUP-01',
        title: 'Supplement-Wirkung',
        status: 'pending',
        badge: `Daten < ${MIN_WORKOUT_GROUP}`,
        summary: typeof t === 'function' ? t('bio.suppPendSummary', { nWith: strengthWithSupp.length, min: MIN_WORKOUT_GROUP, nNo: strengthNoSupp.length }) : `Mit Supplement: ${strengthWithSupp.length}/${MIN_WORKOUT_GROUP} · Ohne: ${strengthNoSupp.length}/${MIN_WORKOUT_GROUP} Kraft-Einheiten`,
        deltaLabel: '—',
        detail: typeof t === 'function' ? t('bio.suppPendDetail', { min: MIN_WORKOUT_GROUP, days }) : `Benötigt mindestens ${MIN_WORKOUT_GROUP} Kraft-Workouts je Gruppe (mit vs. ohne Supplement-Einnahme) im ${days}T-Fenster, um Scheinkorrelationen zu vermeiden.`
      });
    }
  }

  // 2. QM-CAL-02: Starkes Kaloriendefizit (< -500 kcal) vs. moderat -> Folgetags-Gewicht / Volumen
  const steepDefRows = rows.filter(r => r.kcalBalance !== null && r.kcalBalance < -500);
  const modRows = rows.filter(r => r.kcalBalance !== null && r.kcalBalance >= -500 && r.kcalBalance <= 300);
  const steepW = steepDefRows.filter(r => r.nextWeightDelta !== null).map(r => r.nextWeightDelta);
  const modW = modRows.filter(r => r.nextWeightDelta !== null).map(r => r.nextWeightDelta);
  if (steepW.length >= MIN_GROUP && modW.length >= MIN_GROUP) {
    const avgSteep = bioQmAvg(steepW);
    const avgMod = bioQmAvg(modW);
    const ok = avgSteep >= -0.35;
    checks.push({
      id: 'QM-CAL-02',
      title: 'Kaloriendefizit & Substanz',
      status: ok ? 'ok' : 'warn',
      badge: ok ? (typeof t === 'function' ? t('bio.badgeOk') : 'OK') : (typeof t === 'function' ? t('bio.badgeWarn') : 'Auffällig'),
      summary: `Defizit >500: ${avgSteep >= 0 ? '+' : ''}${avgSteep.toFixed(2)} kg/T (n=${steepW.length}) · Moderat: ${avgMod >= 0 ? '+' : ''}${avgMod.toFixed(2)} kg/T (n=${modW.length})`,
      deltaLabel: `${(avgSteep - avgMod) >= 0 ? '+' : ''}${(avgSteep - avgMod).toFixed(2)} kg`,
      detail: typeof t === 'function' ? t('bio.defDetail') : `Prüft, ob Tage mit starkem Kaloriendefizit (> 500 kcal unter TDEE) zu übermäßigem Gewichtsabfall am Folgetag führen.`
    });
  } else {
    checks.push({
      id: 'QM-CAL-02',
      title: 'Kaloriendefizit & Substanz',
      status: 'pending',
      badge: `Daten < ${MIN_GROUP}`,
      summary: typeof t === 'function' ? t('bio.defPendSummary', { nSteep: steepW.length, min: MIN_GROUP, nMod: modW.length }) : `Starkes Defizit: ${steepW.length}/${MIN_GROUP} · Moderat: ${modW.length}/${MIN_GROUP} Tage mit Folgetags-Gewicht`,
      deltaLabel: '—',
      detail: typeof t === 'function' ? t('bio.defPendDetail', { min: MIN_GROUP }) : `Benötigt mindestens ${MIN_GROUP} geloggte Ernährungstage mit Folgetags-Waage je Gruppe (Defizit > 500 kcal vs. moderat).`
    });
  }

  // 3. QM-LOAD-03: Trainingslast & Regeneration (7T vs. 30T-Wochenschnitt)
  const last7 = rows.slice(-7);
  const workoutDaysCount = rows.filter(r => r.hasWorkout).length;
  if (rows.length >= 14 && workoutDaysCount >= 3) {
    // Lastindex = Kraftsätze + (Cardio-Minuten / 10)
    const dayLoad = (r) => r.totalSets + (r.cardioMin / 10);
    const last7Load = last7.reduce((s, r) => s + dayLoad(r), 0);
    const totalLoad = rows.reduce((s, r) => s + dayLoad(r), 0);
    const avgWeekLoad = totalLoad / (rows.length / 7);
    const spikePct = avgWeekLoad > 0 ? Math.round(((last7Load - avgWeekLoad) / avgWeekLoad) * 100) : 0;
    const restDays7 = last7.filter(r => !r.hasWorkout).length;
    const warn = spikePct > 30 || restDays7 === 0;
    checks.push({
      id: 'QM-LOAD-03',
      title: 'Trainingslast & Ruhetage (7T)',
      status: warn ? 'warn' : 'ok',
      badge: warn ? (typeof t === 'function' ? t('bio.badgeWarn') : 'Auffällig') : (typeof t === 'function' ? t('bio.badgeOk') : 'OK'),
      summary: `7T-Last: ${Math.round(last7Load)} Pkt. vs. Ø ${Math.round(avgWeekLoad)} Pkt./Woche · ${restDays7} Ruhetag${restDays7 === 1 ? '' : 'e'}`,
      deltaLabel: `${spikePct >= 0 ? '+' : ''}${spikePct} %`,
      detail: typeof t === 'function' ? t('bio.loadDetail', { days }) : `Lastindex kombiniert Kraft-Sätze und Cardio-Dauer (10 Min. = 1 Pkt.). Warnt bei Lastsprung > +30 % zum ${days}T-Wochenschnitt oder 0 Ruhetagen in 7 Tagen.`
    });
  } else {
    checks.push({
      id: 'QM-LOAD-03',
      title: 'Trainingslast & Ruhetage (7T)',
      status: 'pending',
      badge: typeof t === 'function' ? t('bio.badgeLowData') : 'Daten < 3 Wo.',
      summary: typeof t === 'function' ? t('bio.loadPendSummary', { count: workoutDaysCount, days }) : `${workoutDaysCount}/3 Trainingstage im ${days}T-Fenster erfasst`,
      deltaLabel: '—',
      detail: typeof t === 'function' ? t('bio.loadPendDetail') : `Sobald mindestens 3 Trainingstage im Zeitraum vorliegen, prüft Bio-QM Lastsprünge (> +30 %) und Ruhetage.`
    });
  }

  // 4. QM-ACT-04: Aktivität (Workout oder >=8.000 Schritte) -> Protein-Zielerreichung
  const goalP = Number(state?.proteinGoal) || 160;
  const activeProt = rows.filter(r => r.isActive && r.dayKcal > 200).map(r => r.dayProtein);
  const restProt = rows.filter(r => !r.isActive && r.dayKcal > 200).map(r => r.dayProtein);
  if (activeProt.length >= MIN_GROUP && restProt.length >= MIN_GROUP) {
    const avgAct = bioQmAvg(activeProt);
    const avgRest = bioQmAvg(restProt);
    const hitPct = Math.round((avgAct / goalP) * 100);
    const ok = hitPct >= 80 && avgAct >= avgRest - 10;
    checks.push({
      id: 'QM-ACT-04',
      title: typeof t === 'function' ? t('bio.protTitle') : 'Aktivität & Protein-Versorgung',
      status: ok ? 'ok' : 'warn',
      badge: ok ? (typeof t === 'function' ? t('bio.badgeOk') : 'OK') : (typeof t === 'function' ? t('bio.badgeWarn') : 'Auffällig'),
      summary: typeof t === 'function' ? t('bio.protSummary', { act: Math.round(avgAct), hit: hitPct, nAct: activeProt.length, rest: Math.round(avgRest), nRest: restProt.length }) : `Aktiv: Ø ${Math.round(avgAct)} g (${hitPct} % Ziel, n=${activeProt.length}) · Ruhe: Ø ${Math.round(avgRest)} g (n=${restProt.length})`,
      deltaLabel: `${Math.round(avgAct - avgRest) >= 0 ? '+' : ''}${Math.round(avgAct - avgRest)} g`,
      detail: typeof t === 'function' ? t('bio.protDetail', { goal: goalP }) : `Aktive Tage = Workout geloggt oder ≥ 8.000 Schritte. Prüft, ob deine Proteinzufuhr an Belastungstagen mindestens 80 % des Ziels (${goalP} g) erreicht.`
    });
  } else {
    checks.push({
      id: 'QM-ACT-04',
      title: typeof t === 'function' ? t('bio.protTitle') : 'Aktivität & Protein-Versorgung',
      status: 'pending',
      badge: `Daten < ${MIN_GROUP}`,
      summary: typeof t === 'function' ? t('bio.protPendSummary', { nAct: activeProt.length, min: MIN_GROUP, nRest: restProt.length }) : `Aktive Tage: ${activeProt.length}/${MIN_GROUP} · Ruhetage: ${restProt.length}/${MIN_GROUP} mit Food-Log`,
      deltaLabel: '—',
      detail: typeof t === 'function' ? t('bio.protPendDetail', { min: MIN_GROUP }) : `Benötigt mindestens ${MIN_GROUP} aktive Tage (Workout oder ≥ 8.000 Schritte) und ${MIN_GROUP} Ruhetage mit Mahlzeiten-Log.`
    });
  }

  // 5. QM-REC-05: Wearable-Slot (Schlaf / HRV / Ruhepuls) – nur aktiv, wenn Daten vorhanden
  const sleepWithSupp = rows.filter(r => r.sleepHours != null && r.hasSupplement).map(r => r.sleepHours);
  const sleepNoSupp = rows.filter(r => r.sleepHours != null && !r.hasSupplement).map(r => r.sleepHours);
  const hasAnyWearable = rows.some(r => r.sleepHours != null || r.hrvMs != null || r.restingHr != null);
  if (hasAnyWearable && sleepWithSupp.length >= MIN_GROUP && sleepNoSupp.length >= MIN_GROUP) {
    const avgWith = bioQmAvg(sleepWithSupp);
    const avgNo = bioQmAvg(sleepNoSupp);
    const diff = Math.round((avgWith - avgNo) * 10) / 10;
    checks.push({
      id: 'QM-REC-05',
      title: 'Schlaf & Erholung (Wearable)',
      status: avgWith >= 6.5 ? 'ok' : 'warn',
      badge: avgWith >= 6.5 ? (typeof t === 'function' ? t('bio.badgeOk') : 'OK') : (typeof t === 'function' ? t('bio.badgeWarn') : 'Auffällig'),
      summary: typeof t === 'function' ? t('bio.sleepSummary', { with: avgWith.toFixed(1), nWith: sleepWithSupp.length, no: avgNo.toFixed(1), nNo: sleepNoSupp.length }) : `Mit Supp.: Ø ${avgWith.toFixed(1)} h (n=${sleepWithSupp.length}) · Ohne: Ø ${avgNo.toFixed(1)} h (n=${sleepNoSupp.length})`,
      deltaLabel: `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} h`,
      detail: typeof t === 'function' ? t('bio.sleepDetail') : `Automatisch aktivierte Wearable-Auswertung auf Basis von Schlaf-/HRV-/Ruhepuls-Daten.`
    });
  }

  return { checks, hasAnyWearable, days };
}

function bioQmRenderCard() {
  bioQmEnsureState();
  if (!bioQmEnabled()) {
    return `
      <section id="sec-dash-bioqm" class="bg-card border border-border rounded-3xl p-4">
        <button type="button" onclick="bioQmToggleEnabled()" class="w-full flex items-center justify-between gap-3 text-left">
          <div class="min-w-0">
            <div class="text-sm font-semibold text-white inline-flex items-center gap-1.5">${uiIcon('flask', 'w-4 h-4 text-cyan-400')}<span>${typeof t === 'function' ? t('bio.title') : 'Bio-QM · Prüfpunkte'}</span></div>
            <div class="text-[11px] text-zinc-400 mt-0.5">${typeof t === 'function' ? t('bio.settingsSub') : 'SAP-QM-Auswertung: Supplements, Defizit, Trainingslast &amp; Aktivität (mit Mindest-N)'}</div>
          </div>
          <span class="px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 bg-zinc-800 text-zinc-400">${typeof t === 'function' ? t('bio.off') : 'Aus'}</span>
        </button>
      </section>`;
  }

  const { checks, hasAnyWearable, days } = bioQmEvaluate(bioQmRangeDays);
  const okCount = checks.filter(c => c.status === 'ok').length;
  const warnCount = checks.filter(c => c.status === 'warn').length;
  const pendCount = checks.filter(c => c.status === 'pending').length;

  const badgeStyle = (status) => {
    if (status === 'ok') return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35';
    if (status === 'warn') return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35';
    return 'bg-zinc-800 text-zinc-400 border-border';
  };

  return `
    <section id="sec-dash-bioqm" class="bg-card border border-cyan-500/25 rounded-3xl p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <h2 class="text-sm font-semibold text-white inline-flex items-center gap-1.5">${uiIcon('flask', 'w-4 h-4 text-cyan-400')}<span>${typeof t === 'function' ? t('bio.title') : 'Bio-QM · Prüfpunkte'}</span></h2>
            <span class="text-[10px] px-2 py-0.5 rounded-full border ${warnCount > 0 ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35' : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'}">
              ${typeof t === 'function' ? t('bio.counts', { ok: okCount, warn: warnCount ? t('bio.warnSuffix', { n: warnCount }) : '', pend: pendCount ? t('bio.pendSuffix', { n: pendCount }) : '' }) : `${okCount} OK${warnCount ? ` · ${warnCount} Auffällig` : ''}${pendCount ? ` · ${pendCount} offen` : ''}`}
            </span>
          </div>
          <p class="text-[11px] text-zinc-400 mt-0.5">${typeof t === 'function' ? t('bio.panelSub') : 'Reine Auswertung auf vorhandenen Logs (ohne Zusatzerfassung)'}</p>
        </div>
        <div class="flex gap-1 bg-zinc-900 border border-border rounded-xl p-0.5 shrink-0">
          <button type="button" onclick="bioQmSetRange(30)"
            class="px-2 py-1 rounded-lg text-[11px] font-semibold transition ${days === 30 ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-zinc-400 hover:text-zinc-200 border border-transparent'}">30T</button>
          <button type="button" onclick="bioQmSetRange(60)"
            class="px-2 py-1 rounded-lg text-[11px] font-semibold transition ${days === 60 ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-zinc-400 hover:text-zinc-200 border border-transparent'}">60T</button>
        </div>
      </div>

      <div class="space-y-2">
        ${checks.map(c => {
          const isOpen = bioQmExpandedId === c.id;
          return `
            <div class="rounded-2xl bg-zinc-900/85 border border-border p-3 space-y-1.5">
              <button type="button" onclick="bioQmToggleDetails('${bioQmEsc(c.id)}')" class="w-full text-left flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="text-[10px] font-mono text-zinc-500">${bioQmEsc(c.id)}</span>
                    <span class="text-xs font-semibold text-white truncate">${bioQmEsc(c.title)}</span>
                  </div>
                  <div class="text-[11px] text-zinc-400 mt-0.5 truncate">${bioQmEsc(c.summary)}</div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  ${c.deltaLabel !== '—' ? `<span class="text-[11px] font-semibold text-zinc-200">${bioQmEsc(c.deltaLabel)}</span>` : ''}
                  <span class="px-2 py-0.5 rounded-lg border text-[10px] font-bold ${badgeStyle(c.status)}">${bioQmEsc(c.badge)}</span>
                </div>
              </button>
              ${isOpen ? `<p class="text-[11px] text-zinc-300 pt-1 border-t border-border/70 leading-snug">${bioQmEsc(c.detail)}</p>` : ''}
            </div>
          `;
        }).join('')}
      </div>

      <div class="flex items-center justify-between gap-2 pt-0.5">
        <span class="text-[10px] text-zinc-500">${hasAnyWearable ? (typeof t === 'function' ? t('bio.wearableOn') : 'Wearable-Metriken aktiv') : (typeof t === 'function' ? t('bio.wearableOff') : 'Wearable-Slot (Schlaf/HRV/Puls) bereit für späteren Sync')}</span>
        <button type="button" onclick="bioQmToggleEnabled()" class="text-[10px] text-zinc-500 hover:text-zinc-300 transition">Modul deaktivieren</button>
      </div>
    </section>
  `;
}
