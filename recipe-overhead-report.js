// =====================================================================
// Monats-Gemeinkosten & Soll/Ist-Abgleich (schmales CO-Zusatzmodul)
//  - Aggregiert costSplitSnapshot & activitiesSnapshot aus state.logs[date].entries
//  - Zeigt monatlichen Verbrauch: Strom (kWh / €), Wasser (l / €), Verschleiß (€), Vollkosten & CO₂e
//  - Optionaler Soll/Ist-Abgleich gegen monatliche Abschläge (state.settings.overheadBudget)
//  - Rein lesend über Log-Snapshots; bucht nichts im Lager.
// =====================================================================

let rorMonth = null;

function rorCurrentMonthKey() {
  if (rorMonth && /^\d{4}-\d{2}$/.test(rorMonth)) return rorMonth;
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function rorShiftMonth(delta) {
  const cur = rorCurrentMonthKey();
  const [y, m] = cur.split('-').map(Number);
  const d = new Date(y, (m - 1) + Number(delta || 0), 1);
  rorMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  if (typeof render === 'function') render();
}

function rorMonthLabel(monthKey) {
  const [y, m] = String(monthKey || '').split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { month: 'short', year: 'numeric' });
}

function rorBudgetCfg() {
  const b = (typeof state !== 'undefined' && state.settings && state.settings.overheadBudget) || {};
  return {
    energyEur: Number(b.energyEur) > 0 ? Number(b.energyEur) : 0,
    waterEur: Number(b.waterEur) > 0 ? Number(b.waterEur) : 0
  };
}

function rorSetBudget(field, val) {
  if (typeof state === 'undefined') return;
  state.settings = state.settings || {};
  const b = state.settings.overheadBudget = (state.settings.overheadBudget && typeof state.settings.overheadBudget === 'object')
    ? state.settings.overheadBudget
    : {};
  const n = parseFloat(String(val == null ? '' : val).replace(',', '.'));
  if (Number.isFinite(n) && n > 0) {
    b[field] = Math.round(n * 100) / 100;
  } else {
    delete b[field];
  }
  if (!Object.keys(b).length) delete state.settings.overheadBudget;
  if (typeof saveState === 'function') saveState();
  if (typeof render === 'function') render();
}

function rorAggregateMonth(monthKey = rorCurrentMonthKey()) {
  const logs = (typeof state !== 'undefined' && state.logs && typeof state.logs === 'object') ? state.logs : {};
  const out = {
    monthKey,
    mealCount: 0,
    materialCostEur: 0,
    energyCostEur: 0,
    waterCostEur: 0,
    depreciationCostEur: 0,
    otherOverheadEur: 0,
    fullCostEur: 0,
    totalCo2g: 0,
    energyKwh: 0,
    waterLiters: 0
  };
  Object.keys(logs).forEach(dateKey => {
    if (!String(dateKey).startsWith(monthKey)) return;
    const log = logs[dateKey];
    const entries = log && Array.isArray(log.entries) ? log.entries : [];
    entries.forEach(entry => {
      if (!entry || typeof entry !== 'object') return;
      const snap = entry.costSplitSnapshot;
      const acts = Array.isArray(entry.activitiesSnapshot) ? entry.activitiesSnapshot : [];
      if (!snap && !acts.length && !(Number(entry.overheadCostEur) > 0)) return;

      out.mealCount++;
      if (snap && typeof snap === 'object') {
        out.materialCostEur += Number(snap.materialCostEur) || 0;
        out.energyCostEur += Number(snap.energyCostEur) || 0;
        out.waterCostEur += Number(snap.waterCostEur) || 0;
        out.depreciationCostEur += Number(snap.depreciationCostEur) || 0;
        out.otherOverheadEur += Number(snap.otherOverheadEur) || 0;
        out.fullCostEur += Number(snap.fullCostEur) || 0;
        out.totalCo2g += Number(snap.totalCo2g) || 0;
      } else {
        const ov = Number(entry.overheadCostEur) || 0;
        out.otherOverheadEur += ov;
        out.fullCostEur += Number(entry.totalCostEur) || ov;
        out.totalCo2g += Number(entry.overheadCo2g) || 0;
      }

      acts.forEach(a => {
        if (!a || typeof a !== 'object') return;
        const id = String(a.activityId || '');
        const u = String(a.unit || '').trim().toLowerCase();
        const q = Math.max(0, Number(a.qty) || 0);
        if (id.startsWith('act_pwr_') || u === 'kwh') {
          out.energyKwh += q;
        } else if (id.startsWith('act_wtr_')) {
          out.waterLiters += (u === 'ml' ? q / 1000 : q);
        }
      });
    });
    // Schnellerfassung Trinkwasser (Tagesbilanz) wirkt wie Leistungsart Leitungswasser
    const qMl = Math.min(Math.max(0, Number(log && log.waterMl) || 0), Math.max(0, Number(log && log.waterQuickMl) || 0));
    if (qMl > 0 && typeof waterQuickImpact === 'function') {
      const imp = waterQuickImpact(qMl);
      out.waterLiters += imp.liters;
      out.waterCostEur += imp.costEur;
      out.fullCostEur += imp.costEur;
      out.totalCo2g += imp.co2g;
    }
  });

  const round4 = (n) => Math.round(n * 10000) / 10000;
  out.materialCostEur = round4(out.materialCostEur);
  out.energyCostEur = round4(out.energyCostEur);
  out.waterCostEur = round4(out.waterCostEur);
  out.depreciationCostEur = round4(out.depreciationCostEur);
  out.otherOverheadEur = round4(out.otherOverheadEur);
  out.fullCostEur = round4(out.fullCostEur);
  out.energyKwh = round4(out.energyKwh);
  out.waterLiters = Math.round(out.waterLiters * 100) / 100;
  out.totalCo2g = Math.round(out.totalCo2g * 100) / 100;
  return out;
}

function rorRenderCard() {
  const mKey = rorCurrentMonthKey();
  const agg = rorAggregateMonth(mKey);
  const cfg = rorBudgetCfg();
  const fmtEur = (v) => (typeof invEur === 'function' ? invEur(v) : (Number(v) || 0).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { style: 'currency', currency: 'EUR' }));
  const fmtN = (v, d = 2) => (typeof fmtNum === 'function' ? fmtNum(v, d) : (Number(v) || 0).toFixed(d).replace('.', ','));
  const overheadTotal = Math.round((agg.energyCostEur + agg.waterCostEur + agg.depreciationCostEur + agg.otherOverheadEur) * 10000) / 10000;

  const tile = (title, val, sub, cls = 'text-white') => `
    <div class="rounded-xl bg-zinc-950/70 border border-border py-2 px-1.5 text-center">
      <div class="text-[10px] text-zinc-500">${title}</div>
      <div class="text-xs font-bold ${cls} tabular-nums">${val}</div>
      <div class="text-[9px] text-zinc-500 tabular-nums">${sub}</div>
    </div>`;

  const barRow = (label, actual, target) => {
    if (!(target > 0)) return '';
    const pct = Math.min(100, Math.round((actual / target) * 1000) / 10);
    const rawPct = Math.round((actual / target) * 1000) / 10;
    const over = actual > target;
    return `
      <div class="space-y-1">
        <div class="flex justify-between gap-2 text-[10px]">
          <span class="text-zinc-400">${label}</span>
          <span class="tabular-nums ${over ? 'text-rose-300 font-semibold' : 'text-zinc-300'}">${fmtEur(actual)} / ${fmtEur(target)} (${fmtN(rawPct, 1)} %)</span>
        </div>
        <div class="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
          <div class="h-full rounded-full ${over ? 'bg-rose-400' : 'bg-cyan-400'}" style="width:${pct}%"></div>
        </div>
      </div>`;
  };

  const inputCls = 'w-20 bg-zinc-950 border border-border rounded-lg px-2 py-1 text-xs text-right text-white tabular-nums focus:outline-none focus:border-cyan-500/60';
  return `
    <div class="rounded-2xl bg-card border border-border p-3.5 space-y-2.5">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <div class="text-xs font-semibold text-white inline-flex items-center gap-1.5">${uiIcon('zap', 'w-3.5 h-3.5 text-cyan-400')}${uiIcon('droplet', 'w-3.5 h-3.5 text-sky-400')}<span>${typeof t === 'function' ? t('ror.title') : 'Monats-Gemeinkosten'}</span></div>
          <div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t(agg.mealCount === 1 ? 'ror.mealCountOne' : 'ror.mealCountMany', { count: agg.mealCount }) : `${agg.mealCount} ${agg.mealCount === 1 ? 'geloggte Mahlzeit' : 'geloggte Mahlzeiten'} mit Kostensplit`}</div>
        </div>
        <div class="inline-flex items-center gap-1 bg-zinc-950 border border-border rounded-xl p-0.5">
          <button type="button" onclick="rorShiftMonth(-1)" class="px-2 py-1 text-xs text-zinc-400 hover:text-white" aria-label="${typeof t === 'function' ? t('ror.prevMonthAria') : 'Vorheriger Monat'}">‹</button>
          <span class="text-[11px] font-semibold text-zinc-200 px-1.5 tabular-nums">${rorMonthLabel(mKey)}</span>
          <button type="button" onclick="rorShiftMonth(1)" class="px-2 py-1 text-xs text-zinc-400 hover:text-white" aria-label="${typeof t === 'function' ? t('ror.nextMonthAria') : 'Nächster Monat'}">›</button>
        </div>
      </div>

      ${agg.mealCount === 0 ? `
        <p class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('ror.emptyMonth', { month: rorMonthLabel(mKey) }) : `In ${rorMonthLabel(mKey)} noch keine Rezepte mit Kostensplit geloggt.`}</p>
      ` : `
        <div class="grid grid-cols-3 gap-1.5">
          ${tile(typeof t === 'function' ? t('ror.energyLabel') : 'Strom', fmtEur(agg.energyCostEur), `${fmtN(agg.energyKwh, 2)} kWh`, 'text-sky-300')}
          ${tile(typeof t === 'function' ? t('ror.waterLabel') : 'Wasser', fmtEur(agg.waterCostEur), `${fmtN(agg.waterLiters, 1)} l`, 'text-sky-200')}
          ${tile(typeof t === 'function' ? t('ror.wearLabel') : 'Verschleiß', fmtEur(agg.depreciationCostEur), typeof t === 'function' ? t('ror.wearSub') : 'kalk. AfA', 'text-cyan-300')}
        </div>
        <div class="rounded-xl bg-zinc-950/70 border border-border px-2.5 py-2 flex items-center justify-between gap-2 text-[11px]">
          <span class="text-zinc-400">${typeof t === 'function' ? t('ror.fullCost', { mat: fmtEur(agg.materialCostEur), oh: fmtEur(overheadTotal) }) : `Vollkosten (Mat. ${fmtEur(agg.materialCostEur)} + GK ${fmtEur(overheadTotal)})`}</span>
          <span class="font-bold text-cyan-300 tabular-nums shrink-0">${fmtEur(agg.fullCostEur)}</span>
        </div>
        ${agg.totalCo2g > 0 ? `<div class="text-[10px] text-zinc-500 flex justify-between px-0.5"><span>${typeof t === 'function' ? t('ror.co2Total') : 'CO₂e gesamt (inkl. Medien)'}</span><span class="tabular-nums">${fmtN(agg.totalCo2g / 1000, 2)} kg</span></div>` : ''}
      `}

      <details class="pt-1 border-t border-zinc-800/80">
        <summary class="text-[11px] text-zinc-400 cursor-pointer hover:text-zinc-200">${typeof t === 'function' ? t('ror.budgetSummary') : 'Soll/Ist-Abgleich (Monats-Abschlag)'}</summary>
        <div class="mt-2 space-y-2">
          <div class="grid grid-cols-2 gap-2">
            <label class="text-[10px] text-zinc-500 flex items-center justify-between gap-1.5">${typeof t === 'function' ? t('ror.energyPerMonth') : 'Strom €/Monat'}
              <input type="text" inputmode="decimal" value="${cfg.energyEur > 0 ? String(cfg.energyEur).replace('.', ',') : ''}" placeholder="25"
                onchange="rorSetBudget('energyEur', this.value)" class="${inputCls}">
            </label>
            <label class="text-[10px] text-zinc-500 flex items-center justify-between gap-1.5">${typeof t === 'function' ? t('ror.waterPerMonth') : 'Wasser €/Monat'}
              <input type="text" inputmode="decimal" value="${cfg.waterEur > 0 ? String(cfg.waterEur).replace('.', ',') : ''}" placeholder="10"
                onchange="rorSetBudget('waterEur', this.value)" class="${inputCls}">
            </label>
          </div>
          ${barRow(typeof t === 'function' ? t('ror.energyBar') : 'Strom-Abgleich', agg.energyCostEur, cfg.energyEur)}
          ${barRow(typeof t === 'function' ? t('ror.waterBar') : 'Wasser-Abgleich', agg.waterCostEur, cfg.waterEur)}
          ${!(cfg.energyEur > 0) && !(cfg.waterEur > 0) ? `<p class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('ror.budgetHint') : 'Trage deinen monatlichen Abschlag ein, um den Anteil deiner Mahlzeiten zu sehen.'}</p>` : ''}
        </div>
      </details>
    </div>`;
}
