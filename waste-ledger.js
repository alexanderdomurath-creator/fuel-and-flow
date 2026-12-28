// =====================================================================
// Müll- & Abfall-Tracking im Carbon Ledger (Scope 3.5: Amber -> Stash)
// Wird nach household.js geladen und nutzt flSession, flRest, flState,
// co2State, co2LoadMeta, co2FindFactor, co2FactorValue, co2EstimateGrams,
// state, saveState, invRound, invEsc, invEur, invFmtGrams, showToast.
//
// Funktionen:
//  - Müllbeutel-Quick-Log (Volumen-zu-Gewicht-Heuristik, 1-Tap-Log):
//    * residual  (Restmüll):   0,35 kg CO2e/kg -> Kto 4350, KST 1000
//    * worm      (Wurmkiste):  0,03 kg CO2e/kg -> Kto 4900/4350, KST 1100
//    * recycling (Wertstoff):  0,03 kg CO2e/kg -> Kto 4350, KST 1000
//    * bulky     (Sperrmüll):  0,50 kg CO2e/kg -> Kto 4350, KST 1000 (+ IA_*)
//  - Bewegungsart 551 (Entsorgung / Verderb):
//    * Automatischer Trigger bei Verderb-Ausbuchung in Amber:
//      1. Finanzbuchung in Stash auf Konto 4900 (Inventurdifferenzen & Verderb)
//      2. CO2e-Entsorgungsbeleg (category: 'waste_scope_3_5', fraction: 'worm' | 'residual')
//      3. Doppelte Transparenz: Einkaufs-CO2e + Entsorgungs-CO2e
// =====================================================================

const WL_FRACTIONS = {
  residual: {
    id: 'residual',
    label: 'Restmüll',
    short: 'Restmüll',
    icon: 'wasteResidual',
    iconColor: '#CBD5E1',
    activityType: 'waste_residual',
    defaultFactor: 0.35, // kg CO2e/kg (Müllverbrennung, ~1,2 kg pro 35L-Beutel)
    accountId: '4350',
    costCenter: '1000',
    presets: [
      { id: '35l',  label: '35L-Beutel',  short: '35L',  weightKg: 3.5,  liters: 35 },
      { id: '60l',  label: '60L-Beutel',  short: '60L',  weightKg: 6.0,  liters: 60 },
      { id: '120l', label: '120L-Tonne',  short: '120L', weightKg: 12.0, liters: 120 }
    ]
  },
  worm: {
    id: 'worm',
    label: 'Wurmkiste',
    short: 'Wurmkiste',
    icon: 'wasteWorm',
    iconColor: '#D98A8C',
    activityType: 'waste_worm',
    defaultFactor: 0.03, // kg CO2e/kg (aerobe Wurmkompostierung ohne Abtransport)
    accountId: '4900',
    costCenter: '1100',
    presets: [
      { id: 'bowl',   label: 'Küchenschale', short: '0,4 kg', weightKg: 0.4, liters: 1 },
      { id: 'small',  label: '2,5L-Eimer',   short: '1,0 kg', weightKg: 1.0, liters: 2.5 },
      { id: 'bucket', label: '5L-Eimer',     short: '2,0 kg', weightKg: 2.0, liters: 5 }
    ]
  },
  recycling: {
    id: 'recycling',
    label: 'Gelber Sack / Glas',
    short: 'Gelber/Glas',
    icon: 'wasteRecycling',
    iconColor: '#6BB896',
    activityType: 'waste_recycling',
    defaultFactor: 0.03, // kg CO2e/kg (Logistik/Sortierung, 0,02–0,05)
    accountId: '4350',
    costCenter: '1000',
    presets: [
      { id: 'yellow35', label: '35L Gelber Sack', short: '35L Gelb', weightKg: 1.1, liters: 35 },
      { id: 'yellow60', label: '60L Gelber Sack', short: '60L Gelb', weightKg: 1.8, liters: 60 },
      { id: 'glass',    label: 'Altglas',         short: 'Glas',     weightKg: 4.0, liters: 0 }
    ]
  },
  paper: {
    id: 'paper',
    label: 'Altpapier',
    short: 'Altpapier',
    icon: 'wastePaper',
    iconColor: '#CBD5E1',
    activityType: 'waste_paper',
    defaultFactor: 0.03, // kg CO2e/kg (Logistik/Sortierung)
    accountId: '4350',
    costCenter: '1000',
    presets: [
      { id: 'bundle', label: 'Altpapier-Bündel', short: '2 kg',  weightKg: 2.0,  liters: 0 },
      { id: 'box',    label: 'Papierkorb / Karton', short: '5 kg', weightKg: 5.0, liters: 0 },
      { id: 'large',  label: 'Große Ladung',     short: '10 kg', weightKg: 10.0, liters: 0 }
    ]
  },
  bulky: {
    id: 'bulky',
    label: 'Sperrmüll / E-Schrott',
    short: 'Sperrmüll',
    icon: 'sofa',
    iconColor: '#CBD5E1',
    activityType: 'waste_bulky',
    defaultFactor: 0.50, // kg CO2e/kg (Pauschale 0,35–0,80)
    accountId: '4350',
    costCenter: '1000',
    presets: [
      { id: 'small',  label: 'Kleinteil / E-Schrott', short: '5 kg',  weightKg: 5.0,  liters: 0 },
      { id: 'medium', label: 'Sperrmüll-Stück',       short: '15 kg', weightKg: 15.0, liters: 0 },
      { id: 'large',  label: 'Große Ladung',          short: '35 kg', weightKg: 35.0, liters: 0 }
    ]
  }
};

const WL_FRACTION_IDS = Object.keys(WL_FRACTIONS);
const WL_SUMMARY_ACCOUNTS = new Set(['1300', '1400', '4300']);

const WL_MIGRATION_SQL = `-- Scope 3.5 Abfall-Tracking: Spalten in public.carbon_ledger ergänzen
ALTER TABLE public.carbon_ledger
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS fraction text;

CREATE INDEX IF NOT EXISTS idx_carbon_ledger_category_fraction
  ON public.carbon_ledger (category, fraction);

-- Optionale Emissionsfaktoren für Abfall-Fraktionen (kg CO2e / kg)
-- INSERT INTO public.emission_factors (category, unit, factor_kg_co2e, valid_from, source_note) VALUES
--   ('waste_residual',  'kg', 0.35, '2026-01-01', 'Scope 3.5 Restmüll'),
--   ('waste_worm',      'kg', 0.03, '2026-01-01', 'Scope 3.5 Wurmkiste'),
--   ('waste_recycling', 'kg', 0.03, '2026-01-01', 'Scope 3.5 Wertstoff'),
--   ('waste_paper',     'kg', 0.03, '2026-01-01', 'Scope 3.5 Altpapier'),
--   ('waste_bulky',     'kg', 0.50, '2026-01-01', 'Scope 3.5 Sperrmüll');`;

const wlState = {
  syncBusy: false,
  schemaNeedsMigration: false,
  manualInputs: {}
};

function wlParseKg(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
  const s = String(raw == null ? '' : raw).trim().replace(/\s+/g, '');
  if (!s) return NaN;
  if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(s)) return NaN;
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
}

function wlManualEntryState(fractionId) {
  if (!wlState.manualInputs || typeof wlState.manualInputs !== 'object') wlState.manualInputs = {};
  if (!wlState.manualInputs[fractionId]) {
    wlState.manualInputs[fractionId] = { raw: '', error: '' };
  }
  return wlState.manualInputs[fractionId];
}

function wlEnsureState(targetState) {
  const st = targetState || (typeof state !== 'undefined' ? state : null);
  if (!st || typeof st !== 'object') return null;
  st.settings = (st.settings && typeof st.settings === 'object' && !Array.isArray(st.settings)) ? st.settings : {};
  const cur = (st.settings.wasteLedger && typeof st.settings.wasteLedger === 'object' && !Array.isArray(st.settings.wasteLedger))
    ? st.settings.wasteLedger : {};

  const factors = {};
  const selectedPreset = {};
  const customWeights = (cur.customWeights && typeof cur.customWeights === 'object') ? cur.customWeights : {};
  WL_FRACTION_IDS.forEach(fid => {
    const def = WL_FRACTIONS[fid];
    const savedF = cur.factors && Number(cur.factors[fid]);
    factors[fid] = (Number.isFinite(savedF) && savedF > 0) ? savedF : def.defaultFactor;
    const savedP = cur.selectedPreset && String(cur.selectedPreset[fid] || '');
    selectedPreset[fid] = def.presets.some(p => p.id === savedP) ? savedP : def.presets[0].id;
  });

  st.settings.wasteLedger = {
    factors,
    selectedPreset,
    customWeights,
    bulkyCostObjectId: String(cur.bulkyCostObjectId || ''),
    pendingFinReversals: Array.isArray(cur.pendingFinReversals) ? cur.pendingFinReversals : [],
    pendingCo2Deletes: Array.isArray(cur.pendingCo2Deletes) ? cur.pendingCo2Deletes : []
  };
  st.wasteLogs = Array.isArray(st.wasteLogs) ? st.wasteLogs.filter(l => l && l.id) : [];
  return st.settings.wasteLedger;
}

function wlCfg() {
  return wlEnsureState(state);
}

function wlPresetWeight(fractionId, presetId) {
  const def = WL_FRACTIONS[fractionId];
  if (!def) return 0;
  const p = def.presets.find(x => x.id === presetId) || def.presets[0];
  const cfg = wlCfg();
  const key = `${fractionId}:${p.id}`;
  const ov = cfg && cfg.customWeights && Number(cfg.customWeights[key]);
  return (Number.isFinite(ov) && ov > 0) ? ov : p.weightKg;
}

function wlResolveFactor(fractionId, dateStr) {
  const def = WL_FRACTIONS[fractionId];
  if (!def) return { val: 0, fromDb: false };
  if (typeof co2FindFactor === 'function' && typeof co2FactorValue === 'function') {
    const f = co2FindFactor(def.activityType, dateStr);
    if (f) {
      const v = co2FactorValue(f);
      if (v > 0) return { val: v, fromDb: true };
    }
  }
  const cfg = wlCfg();
  const local = cfg && cfg.factors && Number(cfg.factors[fractionId]);
  return { val: (Number.isFinite(local) && local > 0) ? local : def.defaultFactor, fromDb: false };
}

function wlFindCostObject(costCenter, explicitId) {
  if (typeof co2State === 'undefined' || !Array.isArray(co2State.costObjects)) return null;
  const active = co2State.costObjects.filter(o => o && o.is_active !== false);
  if (!active.length) return null;
  if (explicitId) {
    const byId = active.find(o => String(o.id) === String(explicitId) || String(o.code) === String(explicitId));
    if (byId) return byId;
  }
  const cc = String(costCenter || '1000');
  const match = active.find(o => {
    const s = `${o.code || ''} ${o.id || ''} ${o.name || ''}`.toUpperCase();
    return s.includes(cc)
      || (cc === '1000' && /WOHNEN/.test(s))
      || (cc === '1100' && /ALLTAG/.test(s))
      || (cc === '4000' && /HOBBY|FREIZEIT/.test(s));
  });
  return match || (typeof co2DefaultCostObject === 'function' ? co2DefaultCostObject(false) : active[0]);
}

function wlStockAccountForItem(item) {
  if (item && item.inventoryAccount && !WL_SUMMARY_ACCOUNTS.has(String(item.inventoryAccount).trim())) {
    return String(item.inventoryAccount).trim();
  }
  if (typeof flState !== 'undefined' && Array.isArray(flState.accounts)) {
    const isNonFood = !!(item && item.nonFood);
    const isSupp = !!(item && /supplement|nahrungserg|kreatin|protein/i.test(String(item.category || '')));
    if (isSupp) {
      const s13 = flState.accounts.find(a => /^13\d{2}$/.test(String(a.id)) && !WL_SUMMARY_ACCOUNTS.has(String(a.id)));
      if (s13) return String(s13.id);
    }
    if (isNonFood) {
      const s141 = flState.accounts.find(a => String(a.id) === '1410');
      if (s141) return '1410';
    }
    const sub14 = flState.accounts.find(a => /^14\d{2}$/.test(String(a.id)) && !WL_SUMMARY_ACCOUNTS.has(String(a.id)));
    if (sub14) return String(sub14.id);
  }
  return '1410';
}

function wlSelectPreset(fractionId, presetId) {
  const cfg = wlCfg();
  if (!WL_FRACTIONS[fractionId]) return;
  const mState = wlManualEntryState(fractionId);
  mState.raw = '';
  mState.error = '';
  cfg.selectedPreset[fractionId] = presetId;
  saveState();
  render();
  wlRefreshQuickModalIfOpen();
}

function wlOnManualKgInput(fractionId, rawValue) {
  if (!WL_FRACTIONS[fractionId]) return;
  const mState = wlManualEntryState(fractionId);
  mState.raw = String(rawValue == null ? '' : rawValue);
  mState.error = '';
  wlUpdateCardDom(fractionId);
}

function wlUpdateCardDom(fractionId) {
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
  const def = WL_FRACTIONS[fractionId];
  if (!def) return;
  const cfg = wlCfg();
  const selId = cfg.selectedPreset[fractionId] || def.presets[0].id;
  const mState = wlManualEntryState(fractionId);
  const hasManual = mState.raw.trim() !== '';
  const parsed = hasManual ? wlParseKg(mState.raw) : NaN;
  const validManual = hasManual && Number.isFinite(parsed) && parsed > 0;
  const grossKg = hasManual ? (validManual ? invRound(parsed, 3) : null) : wlPresetWeight(fractionId, selId);

  def.presets.forEach(p => {
    const btn = document.getElementById(`wl-preset-${fractionId}-${p.id}`);
    if (!btn) return;
    const isActive = !hasManual && selId === p.id;
    btn.className = `px-2 py-1.5 rounded-lg text-[10px] font-semibold transition ${isActive ? 'bg-cyan-500 text-zinc-950' : 'text-zinc-400 hover:text-white'}`;
  });

  const inputEl = document.getElementById(`wl-manual-input-${fractionId}`);
  if (inputEl) {
    const borderCls = mState.error ? 'border-rose-500/70' : (hasManual ? 'border-cyan-500/50' : 'border-border');
    inputEl.className = `w-full pl-2.5 pr-8 py-1.5 rounded-xl bg-zinc-900 border ${borderCls} text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500/70 transition`;
  }

  const errEl = document.getElementById(`wl-manual-err-${fractionId}`);
  if (errEl) {
    errEl.textContent = mState.error || '';
    errEl.classList.toggle('hidden', !mState.error);
  }

  const today = typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10);
  const offsetKg = wlOpenRecipeWasteKg(fractionId);
  const badgeEl = document.getElementById(`wl-weight-badge-${fractionId}`);
  const submitEl = document.getElementById(`wl-submit-btn-${fractionId}`);

  if (grossKg === null) {
    if (badgeEl) {
      badgeEl.textContent = '— kg';
      badgeEl.title = typeof t === 'function' ? t('wl.invalidInput') : 'Ungültige oder fehlende Eingabe';
    }
    if (submitEl) submitEl.textContent = typeof t === 'function' ? t('wl.checkQty') : 'Menge prüfen';
    return;
  }

  const wKg = Math.max(0, invRound(grossKg - offsetKg, 3));
  const { val: fVal } = wlResolveFactor(fractionId, today);
  const co2 = invRound(wKg * fVal, 2);

  if (badgeEl) {
    const offHtml = offsetKg > 0 ? ` <span class="text-emerald-400">(−${offsetKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })})</span>` : '';
    const manTag = hasManual ? ' · Manuell' : '';
    badgeEl.innerHTML = `${wKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg${manTag}${offHtml}`;
    badgeEl.title = offsetKg > 0
      ? `Menge ${grossKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} kg − ${offsetKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg direkt gebucht`
      : '';
  }
  if (submitEl) {
    submitEl.textContent = `+${co2.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg CO₂e`;
  }
}

function wlRefreshQuickModalIfOpen() {
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
  if (document.getElementById('hhwl-quick-modal') && typeof hhWlRefreshQuickModalIfOpen === 'function') {
    hhWlRefreshQuickModalIfOpen();
    return;
  }
  if (document.getElementById('wl-quick-modal')) {
    wlOpenQuickModal();
  }
}

function wlOpenQuickModal() {
  if (typeof hhWlOpenQuickModal === 'function') {
    hhWlOpenQuickModal('waste');
    return;
  }
  if (typeof openModal !== 'function') return;
  const content = wlRenderQuickBar({ inModal: true });
  if (!content) return;
  openModal(`
    <div id="wl-quick-modal" class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="text-cyan-400">${uiIcon('trash', 'w-4 h-4')}</span>
          <h3 class="text-base font-bold text-white">${typeof t === 'function' ? t('wl.title') : 'Müll &amp; Abfall'}</h3>
        </div>
        <button type="button" onclick="closeModal()" class="w-8 h-8 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 hover:text-white flex items-center justify-center">✕</button>
      </div>
      ${content}
    </div>
  `);
}

function wlDashboardTileSummary() {
  const co2On = typeof isModuleEnabled === 'function' ? isModuleEnabled('co2') : true;
  const invOn = typeof invEnabled === 'function' ? invEnabled() : false;
  if (!co2On && !invOn) return null;
  wlEnsureState();
  const activeLogs = (state.wasteLogs || []).filter(l => l && !l.isReversed);
  const lastBag = activeLogs.find(l => l.kind === 'bag') || activeLogs[0] || null;
  const mStats = wlMonthStats();
  return { count: mStats.count, weightKg: mStats.weightKg, co2Kg: mStats.co2Kg, lastLabel: lastBag ? lastBag.label : '' };
}

function wlOpenRecipeWasteKg(fractionId) {
  if (typeof state === 'undefined' || !Array.isArray(state.wasteLogs)) return 0;
  let sum = 0;
  state.wasteLogs.forEach(l => {
    if (!l || l.isReversed || l.kind !== 'recipe_waste' || l.fraction !== fractionId || l.settledByBagId) return;
    sum += Number(l.weightKg) || 0;
  });
  return invRound(sum, 4);
}

function wlResolveItemMeta(it) {
  if (!it) return null;
  const inv = typeof invFindMatch === 'function' ? invFindMatch(it.name) : null;
  if (inv && (Number(inv.packWasteGrams) > 0 || Number(inv.prepWastePct) > 0)) return inv;
  if (typeof state !== 'undefined' && Array.isArray(state.materials)) {
    let mat = it.materialId ? state.materials.find(m => m && m.id === it.materialId) : null;
    if (!mat && it.name && typeof matSlug === 'function') {
      const sl = matSlug(it.name);
      mat = state.materials.find(m => m && m.materialType === 'RAW' && (matSlug(m.name) === sl || (Array.isArray(m.aliases) && m.aliases.includes(sl))));
    }
    if (mat && (Number(mat.packWasteGrams) > 0 || Number(mat.prepWastePct) > 0)) return mat;
  }
  return inv || null;
}

function wlCalcItemWaste(itemOrMat, qty, srcUnit = 'g') {
  const out = { residual: 0, worm: 0, recycling: 0, paper: 0 };
  const q = Math.max(0, Number(qty) || 0);
  if (!itemOrMat || !(q > 0)) return out;
  const targetUnit = itemOrMat.unit || 'g';
  const us = Number(itemOrMat.unitSize) || 0;
  const isDisc = typeof invIsDiscreteUnit === 'function' ? invIsDiscreteUnit(srcUnit) : (srcUnit === 'Stk' || srcUnit === 'PIECE');
  let convQty = q;
  if (typeof matConvertQty === 'function') {
    const c = matConvertQty(q, srcUnit, targetUnit, us);
    if (c !== null && c > 0) convQty = c;
    else if (isDisc && us > 0 && (targetUnit === 'g' || targetUnit === 'ml')) convQty = q * us;
  } else if (isDisc && us > 0 && (targetUnit === 'g' || targetUnit === 'ml')) {
    convQty = q * us;
  }

  const packG = Math.max(0, Number(itemOrMat.packWasteGrams) || 0);
  if (packG > 0) {
    const packFrac = WL_FRACTIONS[itemOrMat.packWasteFraction] ? itemOrMat.packWasteFraction : 'recycling';
    const refG = Math.max(0, Number(itemOrMat.defaultPackSize) || Number(itemOrMat.unitSize) || Number(itemOrMat.drainedWeight) || 0);
    const packRef = refG > 0 ? refG : ((targetUnit === 'g' || targetUnit === 'ml') ? 100 : 1);
    if (out[packFrac] !== undefined) out[packFrac] += (convQty / packRef) * packG;
  }

  const prepPct = Math.max(0, Number(itemOrMat.prepWastePct) || 0);
  if (prepPct > 0) {
    const prepFrac = WL_FRACTIONS[itemOrMat.prepWasteFraction] ? itemOrMat.prepWasteFraction : 'residual';
    let effGrams = convQty;
    if ((targetUnit !== 'g' && targetUnit !== 'ml') && us > 0) effGrams = convQty * us;
    if (out[prepFrac] !== undefined) out[prepFrac] += effGrams * (prepPct / 100);
  }
  return out;
}

function wlCalcRecipeWaste(rec, mult = 1, selectedOptions = null, dateStr = undefined) {
  const byFraction = { residual: 0, worm: 0, recycling: 0, paper: 0 };
  const details = [];
  if (!rec) return { byFraction, totalGrams: 0, totalKg: 0, co2Kg: 0, details };
  const m = Math.max(0, Number(mult) || 1);
  const items = typeof resolveRecipeItems === 'function' ? resolveRecipeItems(rec, selectedOptions) : (Array.isArray(rec.items) ? rec.items : []);
  items.forEach(it => {
    if (!it || (typeof recipePosType === 'function' && recipePosType(it) === 'E')) return;
    const qty = Math.max(0, Number(it.grams ?? it.amount) || 0) * m;
    if (!(qty > 0)) return;
    const meta = wlResolveItemMeta(it);
    if (!meta) return;
    const w = wlCalcItemWaste(meta, qty, it.unit || 'g');
    let itemSum = 0;
    Object.keys(byFraction).forEach(f => {
      if (w[f] > 0) {
        byFraction[f] += w[f];
        itemSum += w[f];
      }
    });
    if (itemSum > 0 && it.name) details.push(`${it.name}: ${Math.round(itemSum * 10) / 10} g`);
  });

  const recWasteG = Math.max(0, Number(rec.wasteGrams) || 0) * m;
  if (recWasteG > 0) {
    const rf = WL_FRACTIONS[rec.wasteFraction] && rec.wasteFraction !== 'bulky' ? rec.wasteFraction : 'residual';
    byFraction[rf] += recWasteG;
    details.push(`Zubereitung: ${Math.round(recWasteG * 10) / 10} g`);
  }

  let totalGrams = 0;
  let co2Kg = 0;
  Object.keys(byFraction).forEach(f => {
    byFraction[f] = Math.round(byFraction[f] * 10) / 10;
    totalGrams += byFraction[f];
    if (byFraction[f] > 0) {
      const { val } = wlResolveFactor(f, dateStr);
      co2Kg += (byFraction[f] / 1000) * val;
    }
  });
  totalGrams = Math.round(totalGrams * 10) / 10;
  return {
    byFraction,
    totalGrams,
    totalKg: invRound(totalGrams / 1000, 4),
    co2Kg: invRound(co2Kg, 4),
    details
  };
}

function wlRecordRecipeWaste({ recipe, mult = 1, selectedOptions = null, dayEntryId = '', date = '', skipHouseholdWaste = false, isToGo = false, outside = false }) {
  if (!recipe || skipHouseholdWaste || isToGo || outside) return [];
  if (dayEntryId && typeof state !== 'undefined' && state && state.logs) {
    const log = state.logs[date || (typeof getTodayStr === 'function' ? getTodayStr() : '')];
    const ent = log && Array.isArray(log.entries) ? log.entries.find(e => e && e.id === dayEntryId) : null;
    if (ent && (ent.skipHouseholdWaste || ent.isToGo || ent.outside)) return [];
  }
  wlEnsureState();
  const calc = wlCalcRecipeWaste(recipe, mult, selectedOptions, date);
  if (!(calc.totalGrams > 0)) return [];

  const logDate = date || (typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10));
  const created = [];
  Object.keys(calc.byFraction).forEach(fid => {
    const g = calc.byFraction[fid];
    if (!(g > 0)) return;
    const def = WL_FRACTIONS[fid] || WL_FRACTIONS.residual;
    const weightKg = invRound(g / 1000, 4);
    const { val: factorVal } = wlResolveFactor(fid, logDate);
    const co2Kg = invRound(weightKg * factorVal, 4);
    const id = 'wl_rec_' + Date.now() + '_' + fid + '_' + Math.random().toString(36).slice(2, 5);
    const entry = {
      id,
      kind: 'recipe_waste',
      fraction: fid,
      presetId: '',
      label: `${recipe.name || 'Rezept'} (${def.short})`,
      date: logDate,
      timestamp: new Date().toISOString(),
      weightKg,
      factorKgPerKg: factorVal,
      co2Kg,
      purchaseCo2Kg: 0,
      valueEur: 0,
      accountId: def.accountId,
      costCenter: def.costCenter,
      costObjectId: '',
      foodId: '',
      wasteId: '',
      matDocId: '',
      movementCode: '',
      recipeId: recipe.id || '',
      recipeName: recipe.name || '',
      dayEntryId: dayEntryId || '',
      settledByBagId: '',
      details: calc.details.slice(0, 5),
      finDocId: null,
      finStatus: 'skipped',
      co2SyncedAt: null,
      isReversed: false
    };
    state.wasteLogs.unshift(entry);
    created.push(entry);
  });
  if (state.wasteLogs.length > 500) state.wasteLogs.length = 500;
  if (created.length && typeof flSession === 'function' && flSession()) {
    created.forEach(e => {
      wlSyncLog(e).then(() => { saveState(); }).catch(() => {});
    });
  }
  return created;
}

// ---------- KI-Vorschlag: Zubereitungsabfall je Portion ----------
let wlAiBusy = false;

async function wlAiSuggestRecipeWaste() {
  if (wlAiBusy || typeof editingRecipe === 'undefined' || !editingRecipe) return;
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey || typeof invCallGemini !== 'function') {
    if (typeof showToast === 'function') showToast('Gemini API-Key fehlt (Einstellungen).');
    return;
  }
  const items = (typeof resolveRecipeItems === 'function' ? resolveRecipeItems(editingRecipe) : (editingRecipe.items || []))
    .filter(it => it && it.name && !(typeof recipePosType === 'function' && recipePosType(it) === 'E'))
    .filter(it => {
      // Zutaten mit eigenem Abfallwert am Artikel nicht doppelt zählen
      const meta = wlResolveItemMeta(it);
      return !(meta && Number(meta.prepWastePct) > 0);
    })
    .map(it => ({
      name: String(it.name),
      amount: Number(it.grams ?? it.amount) || 0,
      unit: it.unit || 'g',
      type: typeof recipePosType === 'function' ? recipePosType(it) : 'L'
    }));
  if (!items.length) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('wl.noIngForEst') : 'Keine Zutaten für eine Schätzung vorhanden.');
    return;
  }
  wlAiBusy = true;
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('wl.estimating') : 'Abfall wird geschätzt …');
  try {
    const schema = {
      type: 'object',
      properties: {
        items: { type: 'array', items: { type: 'object', properties: {
          name: { type: 'string' },
          wasteGrams: { type: 'number' },
          fraction: { type: 'string', enum: ['residual', 'worm'] },
          reason: { type: 'string' }
        }, required: ['name', 'wasteGrams', 'fraction'] } }
      },
      required: ['items']
    };
    const prompt = `Du schätzt Zubereitungsabfall für ein Rezept mit dem Namen "${editingRecipe.name || 'Rezept'}" (1 Portion). `
      + `Gib je Zutat die typische Menge an Küchenabfall in Gramm an, der bei der Zubereitung dieser Menge anfällt `
      + `(z. B. feuchter Kaffeesatz ca. 2× Pulvergewicht, Teebeutel, Schalen, Kerne, Knochen, Strunk). `
      + `Verpackungen NICHT mitzählen. Zutaten ohne Abfall: wasteGrams 0. `
      + `fraction: "worm" nur für kompostierbare pflanzliche Reste (Kaffeesatz, Gemüse-/Obstschalen außer Zitrus), sonst "residual". `
      + `Namen exakt wie übergeben zurückgeben. Zutaten:\n${JSON.stringify(items)}`;
    const res = await invCallGemini(apiKey, [{ text: prompt }], schema, null);
    const rows = (res && res.items) || [];
    let total = 0;
    const wormG = {};
    let wormTotal = 0;
    const parts = [];
    rows.forEach(r => {
      const g = Math.max(0, Number(r.wasteGrams) || 0);
      if (!(g > 0) || g > 5000) return;
      total += g;
      if (r.fraction === 'worm') wormTotal += g;
      parts.push(`${r.name}: ${Math.round(g)} g`);
    });
    total = Math.round(total);
    if (!(total > 0)) {
      delete editingRecipe.wasteGrams;
      delete editingRecipe.wasteFraction;
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('wl.aiNoWaste') : 'KI: kein relevanter Zubereitungsabfall.');
    } else {
      editingRecipe.wasteGrams = total;
      editingRecipe.wasteFraction = wormTotal > total / 2 ? 'worm' : 'residual';
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('wl.aiSuggestion', { total, parts: parts.slice(0, 3).join(', ') }) : `KI-Vorschlag: ${total} g (${parts.slice(0, 3).join(', ')}) \u2013 bitte pr\u00fcfen.`);
    }
  } catch (e) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('wl.aiFailed', { err: e && e.message ? e.message : t('common.error') }) : ('KI-Schätzung fehlgeschlagen: ' + (e && e.message ? e.message : 'Fehler')));
  } finally {
    wlAiBusy = false;
    if (typeof render === 'function') render();
  }
}

function wlRevertDayEntry(dayEntryId) {
  if (!dayEntryId || typeof state === 'undefined' || !Array.isArray(state.wasteLogs)) return;
  const matches = state.wasteLogs.filter(l => l && !l.isReversed && l.dayEntryId === dayEntryId);
  matches.forEach(l => wlReverseLog(l.id));
}

// ---------- 1-Tap-Log für Müllbeutel & manuelle kg-Eingabe ----------
async function wlTriggerBag(fractionId, presetId, opts = {}) {
  const def = WL_FRACTIONS[fractionId];
  if (!def) return null;
  const cfg = wlCfg();
  const mState = wlManualEntryState(fractionId);
  const explicitManual = opts && opts.manualKg !== undefined;
  const hasManualInput = !presetId && mState.raw.trim() !== '';
  const useManual = explicitManual || hasManualInput;

  let preset = null;
  let grossWeightKg = 0;

  if (useManual) {
    const rawVal = explicitManual ? opts.manualKg : mState.raw;
    const parsedKg = wlParseKg(rawVal);
    if (!Number.isFinite(parsedKg) || parsedKg <= 0) {
      mState.error = typeof t === 'function' ? t('wl.enterValidKg') : 'Bitte gültige Menge > 0 kg eingeben (z. B. 1,25).';
      wlUpdateCardDom(fractionId);
      if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
        const inp = document.getElementById(`wl-manual-input-${fractionId}`);
        if (inp && typeof inp.focus === 'function') inp.focus();
      }
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('wl.enterValidWaste') : 'Bitte gültige Müllmenge > 0 kg eingeben.');
      return null;
    }
    grossWeightKg = invRound(parsedKg, 3);
    mState.raw = '';
    mState.error = '';
  } else {
    const pId = presetId || cfg.selectedPreset[fractionId];
    preset = pId ? def.presets.find(p => p.id === pId) : null;
    if (!preset) {
      mState.error = typeof t === 'function' ? t('wl.pickBagOrKg') : 'Bitte Beutelgröße wählen oder Menge in kg eingeben.';
      wlUpdateCardDom(fractionId);
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('wl.pickBagOrKg') : 'Bitte Beutelgröße wählen oder Menge in kg eingeben.');
      return null;
    }
    cfg.selectedPreset[fractionId] = preset.id;
    grossWeightKg = invRound(wlPresetWeight(fractionId, preset.id), 3);
  }

  const today = typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10);
  const offsetKg = wlOpenRecipeWasteKg(fractionId);
  const weightKg = Math.max(0, invRound(grossWeightKg - offsetKg, 3));
  const { val: factorVal } = wlResolveFactor(fractionId, today);
  const co2Kg = invRound(weightKg * factorVal, 3);
  const id = 'wl_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  const entryLabel = useManual
    ? `${def.label} (Manuell · ${grossWeightKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 3 })} kg)`
    : `${def.label} (${preset.label})`;

  const entry = {
    id,
    kind: 'bag',
    isManual: useManual,
    fraction: fractionId,
    presetId: useManual ? '' : preset.id,
    label: entryLabel,
    date: today,
    timestamp: new Date().toISOString(),
    grossWeightKg,
    offsetKg,
    weightKg,
    factorKgPerKg: factorVal,
    co2Kg,
    purchaseCo2Kg: 0,
    valueEur: 0,
    accountId: def.accountId,
    costCenter: def.costCenter,
    costObjectId: fractionId === 'bulky' ? (cfg.bulkyCostObjectId || '') : '',
    foodId: '',
    wasteId: '',
    matDocId: '',
    movementCode: '',
    finDocId: null,
    finStatus: 'skipped',
    co2SyncedAt: null,
    isReversed: false
  };

  if (offsetKg > 0) {
    state.wasteLogs.forEach(l => {
      if (l && !l.isReversed && l.kind === 'recipe_waste' && l.fraction === fractionId && !l.settledByBagId) {
        l.settledByBagId = id;
      }
    });
  }

  state.wasteLogs.unshift(entry);
  if (state.wasteLogs.length > 500) state.wasteLogs.length = 500;
  saveState();
  render();
  wlRefreshQuickModalIfOpen();

  if (typeof showToast === 'function') {
    const offHint = offsetKg > 0 ? ` (−${offsetKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg direkt)` : '';
    showToast(`✓ ${entry.label} · ${weightKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg${offHint} · ${co2Kg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg CO₂e`);
  }

  if (typeof flSession === 'function' && flSession()) {
    wlSyncLog(entry).then(() => {
      saveState();
      render();
      wlRefreshQuickModalIfOpen();
    }).catch(() => {});
  }
  return entry;
}

// ---------- Bewegungsart 551: Automatischer Trigger bei Verderb-Ausbuchung ----------
function wlItemWeightKg(item, grams) {
  const g = Math.max(0, Number(grams) || 0);
  if (g <= 0) return 0;
  const isDisc = typeof invIsDiscreteUnit === 'function'
    ? invIsDiscreteUnit(item && item.unit)
    : (item && (item.unit === 'Stk' || item.unit === 'PIECE'));
  if (isDisc) {
    const us = Number(item && item.unitSize) > 0 ? Number(item.unitSize) : 100;
    return invRound((g * us) / 1000, 3);
  }
  return invRound(g / 1000, 3);
}

function wlClassifySpoilageFraction(item) {
  if (!item || item.nonFood) return 'residual';
  const cat = String(item.category || '').toLowerCase();
  const name = String(item.name || '').toLowerCase();
  const hay = `${cat} ${name}`;
  // Nicht in die Wurmkiste: Zitrusfrüchte, Brot/Backwaren, Fleisch/Fisch/tierische Produkte
  if (/zitron|limett|orang|mandarin|clementin|grapefruit|pomelo|pampelmus/.test(hay)) return 'residual';
  if (/brot|brötchen|broetchen|toast|baguette|croissant|gebäck|gebaeck|kuchen|torte|semmel|knäckebrot|knaeckebrot|zwieback|brezel|laugen|backware/.test(hay)) return 'residual';
  if (/fleisch|rind|schwein|huhn|hähnchen|haehnchen|pute|geflügel|gefluegel|lamm|kalb|wurst|schinken|salami|speck|bacon|hack|fisch|lachs|thunfisch|forelle|garnele|shrimp|meeresfrüchte|meeresfruechte|milch|käse|kaese|joghurt|quark|butter|sahne|schmand|frischkäse|frischkaese|mozzarella|parmesan|feta|eier|eigelb|eiklar|honig|tierisch/.test(hay) || /\bei\b/.test(name)) {
    return 'residual';
  }
  return 'worm';
}

function wlRecordSpoilage551({ item, grams, value = 0, reason = 'Verdorben', fraction: explicitFraction = '', wasteEntry = null, matDoc = null }) {
  if (!item || !(Number(grams) > 0)) return null;
  wlEnsureState();
  const today = (wasteEntry && wasteEntry.date) || (typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10));
  const isShrink = reason === 'Schwund';
  const fraction = (explicitFraction === 'worm' || explicitFraction === 'residual')
    ? explicitFraction
    : wlClassifySpoilageFraction(item);
  const weightKg = isShrink ? 0 : wlItemWeightKg(item, grams);
  const { val: factorVal } = wlResolveFactor(fraction, today);
  const co2Kg = isShrink ? 0 : invRound(weightKg * factorVal, 3);

  let purchaseCo2Kg = 0;
  if (!item.nonFood && typeof co2EstimateGrams === 'function') {
    const est = co2EstimateGrams(item.name, item.category, item.unit, grams, today, item.unitSize || 0);
    if (est && Number(est.kg) > 0) purchaseCo2Kg = invRound(est.kg, 3);
  }

  const valEur = invRound(Math.max(0, Number(value) || 0), 2);
  const stockAcc = wlStockAccountForItem(item);
  const id = 'wl551_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);

  const entry = {
    id,
    kind: 'spoilage_551',
    fraction,
    presetId: '',
    label: isShrink ? `Schwund: ${item.name}` : `Verderb (551): ${item.name}`,
    reason,
    date: today,
    timestamp: new Date().toISOString(),
    weightKg,
    factorKgPerKg: isShrink ? 0 : factorVal,
    co2Kg,
    purchaseCo2Kg,
    valueEur: valEur,
    accountId: '4900',
    stockAccount: stockAcc,
    costCenter: '1100',
    costObjectId: '',
    foodId: String(item.foodId || ''),
    wasteId: wasteEntry && wasteEntry.id ? String(wasteEntry.id) : '',
    matDocId: matDoc && matDoc.docId ? String(matDoc.docId) : '',
    movementCode: '551',
    finDocId: null,
    finStatus: 'internal_only',
    co2SyncedAt: null,
    isReversed: false
  };

  if (wasteEntry) {
    wasteEntry.wasteLogId = id;
    wasteEntry.movementCode = '551';
    wasteEntry.co2DisposalKg = co2Kg;
    wasteEntry.co2PurchaseKg = purchaseCo2Kg;
  }

  state.wasteLogs.unshift(entry);
  if (state.wasteLogs.length > 500) state.wasteLogs.length = 500;

  if (typeof flSession === 'function' && flSession()) {
    wlSyncLog(entry).then(() => {
      saveState();
      render();
    }).catch(() => {});
  }
  return entry;
}

// ---------- CO2e-Ledger Sync (Verbrauchs-/Verderbsbelege bleiben finanziell intern in ember) ----------
async function wlPostFinanceLog(log) {
  if (log && !log.finDocId) log.finStatus = 'internal_only';
  return false;
}

async function wlPostCo2Log(log) {
  if (!log || log.isReversed || log.co2SyncedAt || !(Number(log.co2Kg) > 0)) return false;
  if (typeof co2LoadMeta === 'function' && (!co2State.costObjects || !co2State.costObjects.length)) {
    await co2LoadMeta(true);
  }
  const costObj = wlFindCostObject(log.costCenter, log.costObjectId);
  if (!costObj) return false;

  const def = WL_FRACTIONS[log.fraction] || WL_FRACTIONS.residual;
  const refId = 'amber_waste:' + log.id;
  const existing = await flRest(`carbon_ledger?select=source_ref_id&source_system=eq.amber_inventory&source_ref_id=eq.${encodeURIComponent(refId)}&limit=1`).catch(() => []);
  if (!existing || !existing.length) {
    const extraInfo = log.kind === 'spoilage_551'
      ? ` · Kto 4900 · 551${log.purchaseCo2Kg > 0 ? ' · Einkauf ' + log.purchaseCo2Kg.toFixed(2) + ' kg' : ''}`
      : ` · Kto ${log.accountId || def.accountId}`;
    const baseRow = {
      booking_date: log.date,
      sector: typeof co2NormalizeSector === 'function'
        ? co2NormalizeSector(costObj.default_sector, 'housing', def.activityType)
        : (['mobility', 'housing', 'nutrition', 'consumption'].includes(String(costObj.default_sector || '').trim().toLowerCase())
          ? String(costObj.default_sector).trim().toLowerCase()
          : 'housing'),
      cost_object_id: costObj.id,
      activity_type: def.activityType,
      category: 'waste_scope_3_5',
      fraction: log.fraction,
      quantity: invRound(Number(log.weightKg), 3),
      unit: 'kg',
      co2e_kg: invRound(Number(log.co2Kg), 3),
      is_offset_or_feedin: false,
      status: 'estimated',
      source_system: 'amber_inventory',
      source_ref_id: refId,
      notes: `${log.label} (Scope 3.5 · KST ${log.costCenter || def.costCenter}${extraInfo})`
    };

    try {
      await flRest('carbon_ledger', {
        method: 'POST',
        body: [baseRow],
        prefer: 'return=minimal'
      });
      wlState.schemaNeedsMigration = false;
    } catch (e) {
      const msg = String(e && e.message || '');
      const code = String(e && e.code || '');
      if (code === 'PGRST204' || code === '42703' || /category|fraction/i.test(msg)) {
        wlState.schemaNeedsMigration = true;
        const { category, fraction, ...fallbackRow } = baseRow;
        await flRest('carbon_ledger', {
          method: 'POST',
          body: [fallbackRow],
          prefer: 'return=minimal'
        });
      } else {
        throw e;
      }
    }
  }
  log.co2SyncedAt = new Date().toISOString();
  return true;
}

async function wlSyncLog(log) {
  if (typeof flSession !== 'function' || !flSession()) return;
  if (log && !log.finDocId) log.finStatus = 'internal_only';
  try { await wlPostCo2Log(log); } catch (e) {}
}

async function wlProcessDeletes() {
  if (typeof flSession !== 'function' || !flSession()) return;
  const cfg = wlCfg();
  if (cfg.pendingFinReversals.length) {
    const keepFin = [];
    for (const id of cfg.pendingFinReversals) {
      try {
        await flRest('rpc/fin_reverse_document', { method: 'POST', body: { p_doc_id: id } });
      } catch (e) {
        keepFin.push(id);
      }
    }
    cfg.pendingFinReversals = keepFin;
  }
  if (cfg.pendingCo2Deletes.length) {
    const keepCo2 = [];
    for (const logId of cfg.pendingCo2Deletes) {
      try {
        await flRest(`carbon_ledger?source_system=eq.amber_inventory&source_ref_id=eq.${encodeURIComponent('amber_waste:' + logId)}`, {
          method: 'DELETE',
          prefer: 'return=minimal'
        });
      } catch (e) {
        keepCo2.push(logId);
      }
    }
    cfg.pendingCo2Deletes = keepCo2;
  }
  saveState();
}

async function wlSyncPending(silent = true) {
  if (wlState.syncBusy || typeof flSession !== 'function' || !flSession()) return { fin: 0, co2: 0 };
  wlEnsureState();
  wlState.syncBusy = true;
  let co2 = 0;
  try {
    await wlProcessDeletes();
    const pending = (state.wasteLogs || []).filter(l => l && !l.isReversed && !l.co2SyncedAt && Number(l.co2Kg) > 0);
    for (const log of pending) {
      try { if (await wlPostCo2Log(log)) co2++; } catch (e) {}
    }
    if (co2) {
      saveState();
      if (!silent && typeof showToast === 'function') {
        showToast(typeof t === 'function' ? t('wl.syncToast', { count: co2 }) : `Abfall-Sync: ${co2} CO₂-Buchung(en) nach Stash gesendet.`);
      }
    }
  } finally {
    wlState.syncBusy = false;
  }
  return { fin: 0, co2 };
}

// ---------- Storno / Undo ----------
function wlReverseLog(logId, opts = {}) {
  wlEnsureState();
  const log = (state.wasteLogs || []).find(l => l && l.id === logId);
  if (!log || log.isReversed) return false;

  const cfg = wlCfg();
  if (log.finDocId && log.finDocId !== 'vorhanden') {
    if (!cfg.pendingFinReversals.includes(log.finDocId)) cfg.pendingFinReversals.push(log.finDocId);
  }
  if (log.co2SyncedAt) {
    if (!cfg.pendingCo2Deletes.includes(log.id)) cfg.pendingCo2Deletes.push(log.id);
  }

  log.isReversed = true;
  log.reversedAt = new Date().toISOString();
  if (log.kind === 'bag') {
    (state.wasteLogs || []).forEach(l => {
      if (l && l.settledByBagId === log.id) l.settledByBagId = '';
    });
  }
  if (!opts.skipSave) saveState();
  if (!opts.skipRender) {
    render();
    wlRefreshQuickModalIfOpen();
  }
  if (!opts.silent && typeof showToast === 'function') showToast(`↺ Storniert: ${log.label}`);

  if (typeof flSession === 'function' && flSession()) {
    wlProcessDeletes().catch(() => {});
  }
  if (!opts.skipRender && typeof document !== 'undefined' && typeof document.querySelector === 'function' && document.querySelector('#modalContent .wl-history')) {
    wlOpenHistoryModal();
  }
  return true;
}

// ---------- Auswertungen ----------
function wlMonthStats(monthKey) {
  wlEnsureState();
  const mk = monthKey || (typeof getTodayStr === 'function' ? getTodayStr().slice(0, 7) : new Date().toISOString().slice(0, 7));
  const logs = (state.wasteLogs || []).filter(l => l && !l.isReversed && String(l.date || '').slice(0, 7) === mk);
  const bags = logs.filter(l => l.kind === 'bag');
  const spoilage = logs.filter(l => l.kind === 'spoilage_551');
  const recipeLogs = logs.filter(l => l.kind === 'recipe_waste');
  const byRecipe = {};
  recipeLogs.forEach(l => {
    const key = l.recipeName || l.label || 'Rezept';
    if (!byRecipe[key]) byRecipe[key] = { name: key, weightKg: 0, co2Kg: 0 };
    byRecipe[key].weightKg += Number(l.weightKg) || 0;
    byRecipe[key].co2Kg += Number(l.co2Kg) || 0;
  });
  return {
    count: logs.length,
    bagCount: bags.length,
    spoilageCount: spoilage.length,
    recipeWasteCount: recipeLogs.length,
    recipeWasteWeightKg: invRound(recipeLogs.reduce((s, l) => s + (Number(l.weightKg) || 0), 0), 3),
    recipeWasteByName: Object.values(byRecipe).sort((a, b) => b.weightKg - a.weightKg),
    weightKg: invRound(logs.reduce((s, l) => s + (Number(l.weightKg) || 0), 0), 2),
    co2Kg: invRound(logs.reduce((s, l) => s + (Number(l.co2Kg) || 0), 0), 2),
    avoidablePurchaseCo2Kg: invRound(spoilage.reduce((s, l) => s + (Number(l.purchaseCo2Kg) || 0), 0), 2),
    avoidableDisposalCo2Kg: invRound(spoilage.reduce((s, l) => s + (Number(l.co2Kg) || 0), 0), 2),
    avoidableEur: invRound(spoilage.reduce((s, l) => s + (Number(l.valueEur) || 0), 0), 2)
  };
}

// ---------- UI: Dashboard Quick-Bar (Müllbeutel One-Tap-Log) ----------
function wlRenderQuickBar(opts = {}) {
  const co2On = typeof isModuleEnabled === 'function' ? isModuleEnabled('co2') : true;
  const invOn = typeof invEnabled === 'function' ? invEnabled() : false;
  if (!co2On && !invOn) return '';
  wlEnsureState();

  const cfg = wlCfg();
  const today = typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10);
  const activeLogs = (state.wasteLogs || []).filter(l => l && !l.isReversed);
  const lastBag = activeLogs.find(l => l.kind === 'bag') || activeLogs[0] || null;
  const pendingCount = activeLogs.filter(l => !l.co2SyncedAt && Number(l.co2Kg) > 0).length;
  const mStats = wlMonthStats();

  const renderCard = (fid) => {
    const def = WL_FRACTIONS[fid];
    const selId = cfg.selectedPreset[fid] || def.presets[0].id;
    const preset = def.presets.find(p => p.id === selId) || def.presets[0];
    const mState = wlManualEntryState(fid);
    const hasManual = mState.raw.trim() !== '';
    const parsed = hasManual ? wlParseKg(mState.raw) : NaN;
    const validManual = hasManual && Number.isFinite(parsed) && parsed > 0;
    const grossKg = hasManual ? (validManual ? invRound(parsed, 3) : null) : wlPresetWeight(fid, preset.id);
    const offsetKg = wlOpenRecipeWasteKg(fid);
    const wKg = grossKg !== null ? Math.max(0, invRound(grossKg - offsetKg, 3)) : null;
    const { val: fVal } = wlResolveFactor(fid, today);
    const co2 = wKg !== null ? invRound(wKg * fVal, 2) : null;
    const badgeText = wKg !== null
      ? `${wKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg${hasManual ? ' · Manuell' : ''}${offsetKg > 0 ? ` <span class="text-emerald-400">(−${offsetKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })})</span>` : ''}`
      : '— kg';
    const submitLabel = co2 !== null
      ? `+${co2.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg CO₂e`
      : (typeof t === 'function' ? t('wl.checkQty') : 'Menge prüfen');
    const inputBorder = mState.error ? 'border-rose-500/70' : (hasManual ? 'border-cyan-500/50' : 'border-border');

    return `
      <div class="rounded-2xl bg-zinc-950/70 border border-border p-2.5 space-y-2 ${fid === 'bulky' ? 'sm:col-span-2' : ''}">
        <div class="flex items-center justify-between gap-1.5">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="text-xs font-semibold text-white truncate inline-flex items-center gap-1.5"><span class="inline-flex shrink-0" style="color:${def.iconColor || 'currentColor'}">${uiIcon(def.icon, 'w-[18px] h-[18px] shrink-0')}</span><span class="truncate">${invEsc(def.label)}</span></span>
            ${fid === 'paper' ? `<button type="button" onclick="wlOpenPaperHintModal()" title="${typeof t === 'function' ? t('wl.estWeightTitle') : 'Gewicht ohne Waage schätzen'}" aria-label="${typeof t === 'function' ? t('wl.estWeightAria') : 'Gewicht schätzen'}" class="w-4 h-4 rounded-full border border-zinc-700 text-[9px] font-semibold text-zinc-400 hover:text-white hover:border-zinc-500 flex items-center justify-center shrink-0 transition">i</button>` : ''}
          </div>
          <span id="wl-weight-badge-${fid}" class="px-1.5 py-0.5 rounded-md border border-border bg-zinc-900 text-[10px] text-zinc-300 font-semibold shrink-0" title="${grossKg !== null && offsetKg > 0 ? `Menge ${grossKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} kg − ${offsetKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg direkt gebucht` : ''}">${badgeText}</span>
        </div>
        <div class="flex items-center gap-1.5">
          <div class="flex bg-zinc-900 border border-border rounded-xl p-0.5 shrink-0">
            ${def.presets.map(p => `
              <button id="wl-preset-${fid}-${p.id}" type="button" onclick="wlSelectPreset('${fid}', '${p.id}')" title="${invEsc(p.label)} (${wlPresetWeight(fid, p.id).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} kg)"
                class="px-2 py-1.5 rounded-lg text-[10px] font-semibold transition ${!hasManual && selId === p.id ? 'bg-cyan-500 text-zinc-950' : 'text-zinc-400 hover:text-white'}">${invEsc(p.short)}</button>`).join('')}
          </div>
          <button id="wl-submit-btn-${fid}" type="button" onclick="wlTriggerBag('${fid}')"
            class="flex-1 py-2 px-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/45 text-cyan-300 text-xs font-semibold transition truncate">
            ${submitLabel}
          </button>
        </div>
        <div class="space-y-1">
          <div class="relative flex items-center">
            <input id="wl-manual-input-${fid}" type="text" inputmode="decimal"
              value="${invEsc(mState.raw)}"
              placeholder="Manuell (z. B. 1,25)"
              aria-label="${invEsc(def.label)} manuell in kg"
              oninput="wlOnManualKgInput('${fid}', this.value)"
              onkeydown="if(event.key==='Enter'){event.preventDefault();wlTriggerBag('${fid}');}"
              class="w-full pl-2.5 pr-8 py-1.5 rounded-xl bg-zinc-900 border ${inputBorder} text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500/70 transition" />
            <span class="pointer-events-none absolute right-2.5 text-[11px] font-semibold text-zinc-400">kg</span>
          </div>
          <div id="wl-manual-err-${fid}" class="text-[10px] text-rose-400 ${mState.error ? '' : 'hidden'}">${invEsc(mState.error || '')}</div>
        </div>
      </div>`;
  };

  const inner = `
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          ${opts.inModal ? '' : `<span class="text-xs uppercase tracking-wider text-zinc-400 font-semibold">${typeof t === 'function' ? t('wl.title') : 'Müll &amp; Abfall'}</span>`}
          ${mStats.count > 0 ? `<span class="text-[11px] text-zinc-400 truncate">${mStats.weightKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 1 })} kg · ${mStats.co2Kg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg CO₂e diesen Monat</span>` : ''}
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          ${pendingCount > 0 && typeof flSession === 'function' && flSession()
            ? `<button type="button" onclick="wlSyncPending(false).then(()=>{render();wlRefreshQuickModalIfOpen();})" class="px-2 py-1 rounded-lg bg-sky-500/15 border border-sky-500/35 text-sky-300 text-[10px] font-semibold">↻ ${pendingCount} Sync</button>`
            : (pendingCount > 0 && typeof flOpenAuthModal === 'function' ? `<button type="button" onclick="flOpenAuthModal()" class="px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[10px] font-semibold">Anmelden &amp; Sync (${pendingCount})</button>` : '')}
          <button type="button" onclick="wlOpenHistoryModal()" class="px-2 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-[10px] text-zinc-300">Verlauf</button>
          <button type="button" onclick="wlOpenConfigModal()" title="Dichten &amp; Emissionsfaktoren anpassen" class="w-7 h-7 flex items-center justify-center rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 hover:text-white">${typeof uiIcon === 'function' ? uiIcon('sliders', 'w-3.5 h-3.5') : '⚙'}</button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        ${WL_FRACTION_IDS.map(renderCard).join('')}
      </div>

      ${wlState.schemaNeedsMigration ? `
        <div class="flex items-center justify-between gap-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-3 py-1.5 text-[10px] text-cyan-200">
          <span>${typeof t === 'function' ? t('wl.colsMissing') : 'Stash-Spalten <code>category</code>/<code>fraction</code> fehlen noch in <code>carbon_ledger</code>.'}</span>
          <button type="button" onclick="wlOpenConfigModal()" class="underline font-semibold shrink-0">SQL anzeigen</button>
        </div>` : ''}

      ${lastBag ? `
        <div class="flex items-center justify-between gap-2 text-[10px] text-zinc-400 pt-0.5 border-t border-zinc-800/80">
          <span class="truncate">Zuletzt: <b class="text-zinc-200">${invEsc(lastBag.label)}</b> (${lastBag.date.slice(5)} · ${Number(lastBag.weightKg).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 1 })} kg · ${Number(lastBag.co2Kg).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg CO₂e)</span>
          ${lastBag.kind === 'bag' ? `<button type="button" onclick="wlReverseLog('${invEsc(lastBag.id)}')" class="text-sky-300 hover:text-sky-200 underline shrink-0">↺ Storno</button>` : ''}
        </div>` : ''}`;

  if (opts.inModal) return inner;
  return `<section id="sec-dash-waste" class="bg-card border border-border rounded-3xl px-4 py-3.5 space-y-2.5">${inner}</section>`;
}

// ---------- UI: Konfiguration (Dichten, Faktoren, Innenauftrag, SQL) ----------
function wlOpenConfigModal() {
  wlEnsureState();
  const cfg = wlCfg();
  const iaObjs = (typeof flActiveCostObjects === 'function' ? flActiveCostObjects() : [])
    .filter(o => o && (String(o.code || '').toUpperCase().startsWith('IA_') || String(o.object_type || o.type || '').toUpperCase() === 'INTERNAL_ORDER'));

  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white inline-flex items-center gap-2">${uiIcon('trash', 'w-4 h-4 text-cyan-400')}<span>${typeof t === 'function' ? t('wl.configTitle') : 'Müll &amp; Abfall · Konfiguration'}</span></h3>
          <p class="text-[11px] text-zinc-400">Volumen-zu-Gewicht-Heuristik, Faktoren (Scope 3.5) &amp; Stash-Kontierung</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <div class="space-y-2 max-h-[54vh] overflow-y-auto pr-0.5">
        ${WL_FRACTION_IDS.map(fid => {
          const def = WL_FRACTIONS[fid];
          const fVal = cfg.factors[fid];
          return `
            <div class="rounded-2xl bg-zinc-900/85 border border-border p-3 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-white inline-flex items-center gap-1.5"><span class="inline-flex shrink-0" style="color:${def.iconColor || 'currentColor'}">${uiIcon(def.icon, 'w-[18px] h-[18px] shrink-0')}</span><span>${invEsc(def.label)}</span></span>
                <span class="text-[10px] text-zinc-400">Kto ${def.accountId} · KST ${def.costCenter}</span>
              </div>
              <div class="grid grid-cols-2 gap-2 text-[11px]">
                <label class="text-zinc-400">Faktor (kg CO₂e / kg)
                  <input type="number" step="0.01" min="0" value="${fVal}" onchange="wlSetFactor('${fid}', this.value)"
                    class="mt-0.5 w-full px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-border text-xs text-white" />
                </label>
                ${fid === 'bulky' ? `
                <label class="text-zinc-400">Innenauftrag (optional)
                  <select onchange="wlSetBulkyCostObj(this.value)" class="mt-0.5 w-full px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-border text-xs text-white">
                    <option value="">Standard (KST 1000)</option>
                    ${iaObjs.map(o => `<option value="${invEsc(o.id)}" ${String(cfg.bulkyCostObjectId) === String(o.id) ? 'selected' : ''}>${invEsc(typeof flCostObjectLabel === 'function' ? flCostObjectLabel(o) : (o.code || o.name))}</option>`).join('')}
                  </select>
                </label>` : '<div></div>'}
              </div>
              <div class="grid grid-cols-3 gap-1.5">
                ${def.presets.map(p => `
                  <label class="text-[10px] text-zinc-500">${invEsc(p.short)} (kg)
                    <input type="number" step="0.1" min="0.1" value="${wlPresetWeight(fid, p.id)}" onchange="wlSetPresetWeight('${fid}', '${p.id}', this.value)"
                      class="mt-0.5 w-full px-2 py-1 rounded-lg bg-zinc-950 border border-border text-xs text-white" />
                  </label>`).join('')}
              </div>
            </div>`;
        }).join('')}

        <details class="rounded-2xl bg-zinc-900/70 border border-border p-3">
          <summary class="text-xs font-semibold text-zinc-200 cursor-pointer">Supabase-Migration (carbon_ledger Scope 3.5)</summary>
          <p class="text-[11px] text-zinc-400 mt-1.5">${typeof t === 'function' ? t('wl.sqlHint') : 'Einmalig im Stash Supabase SQL-Editor ausführen, damit <code>category</code> und <code>fraction</code> gespeichert werden:'}</p>
          <pre class="mt-2 p-2.5 rounded-xl bg-zinc-950 border border-border text-[10px] text-zinc-300 overflow-x-auto">${invEsc(WL_MIGRATION_SQL)}</pre>
          <button type="button" onclick="wlCopySql()" class="mt-2 px-3 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-[11px] font-semibold">SQL kopieren</button>
        </details>
      </div>
    </div>
  `);
}

function wlSetFactor(fid, val) {
  const cfg = wlCfg();
  const n = Number(val);
  if (WL_FRACTIONS[fid] && Number.isFinite(n) && n > 0) {
    cfg.factors[fid] = invRound(n, 3);
    saveState();
    render();
  }
}

function wlSetPresetWeight(fid, pid, val) {
  const cfg = wlCfg();
  const n = Number(val);
  if (WL_FRACTIONS[fid] && Number.isFinite(n) && n > 0) {
    cfg.customWeights[`${fid}:${pid}`] = invRound(n, 2);
    saveState();
    render();
  }
}

function wlSetBulkyCostObj(id) {
  const cfg = wlCfg();
  cfg.bulkyCostObjectId = String(id || '');
  saveState();
}

function wlCopySql() {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(WL_MIGRATION_SQL).then(() => {
      if (typeof showToast === 'function') showToast('SQL-Migration in Zwischenablage kopiert');
    }).catch(() => {});
  }
}

function wlOpenPaperHintModal() {
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white inline-flex items-center gap-2">${uiIcon('file', 'w-4 h-4 text-cyan-400')}<span>${typeof t === 'function' ? t('wl.paperTitle') : 'Altpapier-Gewicht schätzen'}</span></h3>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('wl.paperSub') : 'Faustregeln ohne Waage (Faktor 0,03 kg CO₂e/kg)'}</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="space-y-2 text-xs text-zinc-300">
        <div class="rounded-2xl bg-zinc-900/85 border border-border p-3 space-y-1">
          <div class="font-semibold text-white">${typeof t === 'function' ? t('wl.paperContainers') : 'Behälter &amp; Gebinde'}</div>
          <div class="text-[11px] text-zinc-400 space-y-0.5">
            <div>${typeof t === 'function' ? t('wl.paperBag') : '• <b>2 kg</b>: 1 volle Papiertüte (15–20L)'}</div>
            <div>${typeof t === 'function' ? t('wl.paperBin') : '• <b>5 kg</b>: 1 voller Papierkorb / mittelgroßer Karton'}</div>
            <div>${typeof t === 'function' ? t('wl.paperBox') : '• <b>10 kg</b>: 1 großer Umzugskarton / 60L-Sack voll'}</div>
            <div>• <b>12–18 kg</b>: 120L-Papiertonne voll</div>
          </div>
        </div>
        <div class="rounded-2xl bg-zinc-900/85 border border-border p-3 space-y-1">
          <div class="font-semibold text-white">${typeof t === 'function' ? t('wl.paperStacks') : 'Stapel &amp; Einzelstücke'}</div>
          <div class="text-[11px] text-zinc-400 space-y-0.5">
            <div>• 10 cm Stapel Papier/Zeitungen ≈ <b>3–4 kg</b></div>
            <div>• 10 cm Stapel gefaltete Kartons ≈ <b>2–2,5 kg</b></div>
            <div>${typeof t === 'function' ? t('wl.paperParcel') : '• Kleiner / großer Paketkarton ≈ <b>0,2 / 0,6 kg</b>'}</div>
            <div>• 100 Blatt A4 (80 g/m²) = <b>0,5 kg</b></div>
          </div>
        </div>
      </div>
    </div>
  `);
}

// ---------- UI: Verlauf ----------
function wlOpenHistoryModal() {
  wlEnsureState();
  const logs = (state.wasteLogs || []).slice(0, 60);
  const mStats = wlMonthStats();

  openModal(`
    <div class="space-y-3 wl-history">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white inline-flex items-center gap-2">${uiIcon('trash', 'w-4 h-4 text-cyan-400')}<span>Abfall- &amp; Entsorgungs-Verlauf</span></h3>
          <p class="text-[11px] text-zinc-400">Monat: ${mStats.weightKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 1 })} kg · ${mStats.co2Kg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg CO₂e (Scope 3.5)</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      ${mStats.spoilageCount > 0 ? `
        <div class="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-2.5 text-[11px] text-rose-200 space-y-0.5">
          <div class="font-semibold">Vermeidbare Verluste (4900 · Monat)</div>
          <div>Warenwert: <b>${invEur(mStats.avoidableEur)}</b> · Einkauf: <b>${mStats.avoidablePurchaseCo2Kg.toFixed(2)} kg</b> + Entsorgung: <b>${mStats.avoidableDisposalCo2Kg.toFixed(2)} kg CO₂e</b></div>
        </div>` : ''}

      ${mStats.recipeWasteCount > 0 ? `
        <div class="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-2.5 text-[11px] text-emerald-200 space-y-1">
          <div class="font-semibold">Direkt zugeordneter Abfall (Monat · ${mStats.recipeWasteWeightKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg)</div>
          <div class="flex flex-wrap gap-1.5 text-[10px]">
            ${mStats.recipeWasteByName.slice(0, 6).map(r => `<span class="px-2 py-0.5 rounded-full bg-zinc-950/60 border border-emerald-500/30">${invEsc(r.name)}: <b>${(r.weightKg * 1000).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 0 })} g</b></span>`).join('')}
          </div>
        </div>` : ''}

      <div class="space-y-1.5 max-h-[50vh] overflow-y-auto pr-0.5">
        ${logs.length ? logs.map(l => {
          const def = WL_FRACTIONS[l.fraction] || WL_FRACTIONS.residual;
          const syncBadge = l.isReversed
            ? '<span class="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500 text-[9px]">Storniert</span>'
            : (l.co2SyncedAt
              ? '<span class="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[9px]">✓ Ledger</span>'
              : `<span class="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[9px] inline-flex items-center gap-1">${uiIcon('hourglass', 'w-2.5 h-2.5')}<span>Offen</span></span>`);
          const b551 = l.kind === 'spoilage_551'
            ? '<span class="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 text-[9px]">551 · 4900</span>'
            : (l.kind === 'recipe_waste'
              ? `<span class="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[9px]">${typeof t === 'function' ? t('wl.recipeBadge') : 'Rezept'}</span>`
              : '');
          const offText = l.kind === 'bag' && Number(l.offsetKg) > 0
            ? ` (${Number(l.grossWeightKg).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} − ${Number(l.offsetKg).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} direkt)`
            : '';
          return `
            <div class="rounded-xl bg-zinc-900/75 border border-border p-2.5 text-xs space-y-1 ${l.isReversed ? 'opacity-50' : ''}">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5 min-w-0">
                  <span class="inline-flex shrink-0" style="color:${def.iconColor || 'currentColor'}">${uiIcon(def.icon, 'w-[18px] h-[18px] shrink-0')}</span>
                  <span class="font-semibold text-white truncate">${invEsc(l.label)}</span>
                  ${b551}${syncBadge}
                </div>
                <span class="font-bold text-cyan-300 shrink-0">${Number(l.co2Kg).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 3 })} kg CO₂e</span>
              </div>
              <div class="flex items-center justify-between gap-2 text-[10px] text-zinc-400">
                <span>${invEsc(l.date)} · ${Number(l.weightKg).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 3 })} kg${offText} · Kto ${invEsc(l.accountId)} · KST ${invEsc(l.costCenter)}${l.purchaseCo2Kg > 0 ? ` · Einkauf ${Number(l.purchaseCo2Kg).toFixed(2)} kg` : ''}</span>
                ${!l.isReversed ? `<button type="button" onclick="wlReverseLog('${invEsc(l.id)}')" class="text-rose-300 hover:text-rose-200 underline shrink-0">Storno</button>` : ''}
              </div>
            </div>`;
        }).join('') : `<p class="text-xs text-zinc-500 text-center py-6">${typeof t === 'function' ? t('wl.journalEmpty') : 'Noch keine Abfall-Buchungen erfasst.'}</p>`}
      </div>
    </div>
  `);
}
