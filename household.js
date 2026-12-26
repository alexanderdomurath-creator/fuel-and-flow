// =====================================================================
// Haushalts-Verbrauchsaktionen (Vorgangs-Stücklisten / Backflushing)
// Wird nach co2-ledger.js geladen.
// Verbindet 1-Klick-Haushaltsaktionen (Wäsche, Spülmaschine/Handspülen) mit:
//  1. Materialbeleg (postMaterialDocument, GI_CONSUMPTION / Bewegungsart 261)
//  2. Finanzbuchung in Stash (fin_post_document: Soll 4200 / Haben 14xx, KST 1000/1100)
//  3. CO2e-Ledger in Stash (carbon_ledger, source_system='amber_inventory')
// =====================================================================

const HH_SUMMARY_ACCOUNTS = new Set(['1300', '1400', '4300']);

function hhDefaultActions() {
  return [
    {
      id: 'hh_laundry',
      name: 'Wäsche waschen',
      icon: 'box',
      kind: 'laundry',
      costCenter: '1000',
      expenseAccount: '4200',
      stockAccount: '1410',
      lowStockThreshold: 5,
      selectedVariant: '40',
      variants: [
        { id: '30', label: '30 °C', short: '30°', co2Kg: 0.35, kwh: 0.5 },
        { id: '40', label: '40 °C', short: '40°', co2Kg: 0.50, kwh: 0.8 },
        { id: '60', label: '60 °C', short: '60°', co2Kg: 0.85, kwh: 1.5 },
        { id: '90', label: '90 °C', short: '90°', co2Kg: 1.25, kwh: 2.2 }
      ],
      bom: [
        { id: 'main', role: 'main', label: 'Waschmittel', foodId: '', qty: 1 }
      ]
    },
    {
      id: 'hh_dishes',
      name: 'Spülmaschine',
      icon: 'utensils',
      kind: 'dishes',
      costCenter: '1000',
      expenseAccount: '4200',
      stockAccount: '1410',
      lowStockThreshold: 5,
      selectedVariant: 'machine',
      variants: [
        { id: 'machine', label: 'Spülmaschine', short: 'Normal', co2Kg: 0.55, kwh: 1.0 },
        { id: 'eco', label: 'Spülmaschine Eco', short: 'Eco', co2Kg: 0.45, kwh: 0.8 }
      ],
      bom: [
        { id: 'main', role: 'main', label: 'Spülmaschinentabs', foodId: '', qty: 1 }
      ]
    },
    {
      id: 'hh_handwash',
      name: 'Handspülgang',
      icon: 'sparkles',
      kind: 'handwash',
      costCenter: '1000',
      expenseAccount: '4200',
      stockAccount: '1410',
      lowStockThreshold: 50,
      selectedVariant: 'hand',
      variants: [
        { id: 'hand', label: 'Handspülgang', short: 'Hand', co2Kg: 0.25, kwh: 0.4 }
      ],
      bom: [
        { id: 'main', role: 'main', label: 'Spülmittel', foodId: '', qty: 5 }
      ]
    }
  ];
}

function hhEnsureState(targetState) {
  const st = targetState || (typeof state !== 'undefined' ? state : null);
  if (!st || typeof st !== 'object') return null;
  st.settings = (st.settings && typeof st.settings === 'object' && !Array.isArray(st.settings)) ? st.settings : {};
  const defaults = hhDefaultActions();
  const cur = (st.settings.household && typeof st.settings.household === 'object' && !Array.isArray(st.settings.household))
    ? st.settings.household : {};
  const existing = Array.isArray(cur.actions) ? cur.actions : [];
  const actions = defaults.map(def => {
    const saved = existing.find(a => a && a.id === def.id);
    if (!saved) return JSON.parse(JSON.stringify(def));
    const variants = def.variants.map(dv => {
      const sv = Array.isArray(saved.variants) ? saved.variants.find(v => v && v.id === dv.id) : null;
      return sv ? {
        ...dv,
        co2Kg: Math.max(0, Number(sv.co2Kg) || dv.co2Kg),
        kwh: Math.max(0, Number(sv.kwh) || dv.kwh),
        qtyOverride: sv.qtyOverride !== undefined ? sv.qtyOverride : dv.qtyOverride
      } : { ...dv };
    });
    const bom = Array.isArray(saved.bom) && saved.bom.length
      ? saved.bom.map((b, idx) => ({
          id: String(b.id || (idx === 0 ? 'main' : 'extra_' + idx)),
          role: b.role === 'extra' ? 'extra' : (idx === 0 ? 'main' : 'extra'),
          label: String(b.label || (idx === 0 ? def.bom[0].label : 'Zusatzmittel')),
          foodId: String(b.foodId || ''),
          qty: Math.max(0.1, Number(b.qty) || 1)
        }))
      : JSON.parse(JSON.stringify(def.bom));
    return {
      ...def,
      costCenter: saved.costCenter === '1100' ? '1100' : '1000',
      expenseAccount: hhValidAccount(saved.expenseAccount, def.expenseAccount),
      stockAccount: hhValidAccount(saved.stockAccount, def.stockAccount),
      lowStockThreshold: Math.max(0, Number.isFinite(Number(saved.lowStockThreshold)) ? Number(saved.lowStockThreshold) : def.lowStockThreshold),
      selectedVariant: variants.some(v => v.id === saved.selectedVariant) ? saved.selectedVariant : def.selectedVariant,
      variants,
      bom
    };
  });
  st.settings.household = {
    defaultCostCenter: cur.defaultCostCenter === '1100' ? '1100' : '1000',
    defaultStockAccount: hhValidAccount(cur.defaultStockAccount, '1410'),
    pendingFinReversals: Array.isArray(cur.pendingFinReversals) ? cur.pendingFinReversals : [],
    pendingCo2Deletes: Array.isArray(cur.pendingCo2Deletes) ? cur.pendingCo2Deletes : [],
    actions
  };
  st.householdLogs = Array.isArray(st.householdLogs) ? st.householdLogs.filter(l => l && l.id) : [];
  return st.settings.household;
}

function hhValidAccount(acc, fallback) {
  const s = String(acc || '').trim();
  if (!s || HH_SUMMARY_ACCOUNTS.has(s)) return fallback;
  return s;
}

function hhCfg() {
  return hhEnsureState(state);
}

function hhActions() {
  return hhCfg().actions;
}

function hhAction(id) {
  return hhActions().find(a => a.id === id) || null;
}

function hhNonFoodItems() {
  const inv = (state && state.inventory) || {};
  return Object.values(inv)
    .filter(it => it && it.foodId && (it.nonFood || /haushalt|hygiene|wasch|spül|putz|reinig/i.test(String(it.category || '') + ' ' + String(it.name || ''))))
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'de'));
}

function hhAllInventoryItems() {
  const inv = (state && state.inventory) || {};
  return Object.values(inv).filter(it => it && it.foodId).sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'de'));
}

function hhStockAccountFor(action, item) {
  if (item && item.inventoryAccount && !HH_SUMMARY_ACCOUNTS.has(String(item.inventoryAccount).trim())) {
    return String(item.inventoryAccount).trim();
  }
  if (action && action.stockAccount && !HH_SUMMARY_ACCOUNTS.has(String(action.stockAccount).trim())) {
    return String(action.stockAccount).trim();
  }
  const cfg = hhCfg();
  if (cfg.defaultStockAccount && !HH_SUMMARY_ACCOUNTS.has(String(cfg.defaultStockAccount).trim())) {
    return String(cfg.defaultStockAccount).trim();
  }
  if (typeof flState !== 'undefined' && Array.isArray(flState.accounts)) {
    const sub14 = flState.accounts.find(a => /^14\d{2}$/.test(String(a.id)) && String(a.id) !== '1400');
    if (sub14) return String(sub14.id);
  }
  return '1410';
}

function hhResolveVariant(action, variantId) {
  const vId = variantId || action.selectedVariant;
  return action.variants.find(v => v.id === vId) || action.variants[0];
}

function hhSlotQty(slot, variant) {
  if (slot.role === 'main' && variant && Number(variant.qtyOverride) > 0) {
    return Number(variant.qtyOverride);
  }
  return Math.max(0.1, Number(slot.qty) || 1);
}

// ---------- 1-Klick-Ausführung (Materialbeleg + Stash-Finanzbuchung + CO2e) ----------
let hhSyncBusy = false;

async function hhTriggerAction(actionId, variantId, opts = {}) {
  const allowWithoutStock = !!(opts && opts.allowWithoutStock);
  if (!allowWithoutStock && typeof invEnabled === 'function' && !invEnabled()) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('hh.enableInventory') : 'Bitte zuerst das Lager-Modul aktivieren.');
    return;
  }
  const cfg = hhCfg();
  const action = hhAction(actionId);
  if (!action) return;
  const variant = hhResolveVariant(action, variantId);
  if (variant && action.selectedVariant !== variant.id) {
    action.selectedVariant = variant.id;
  }

  const assigned = (action.bom || []).filter(b => b.foodId && state.inventory && state.inventory[b.foodId]);
  if (!assigned.length && !allowWithoutStock) {
    saveState();
    render();
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('hh.assignItem', { name: action.name }) : `Bitte zuerst einen Artikel für „${action.name}“ zuweisen.`);
    hhOpenConfigModal(actionId);
    return;
  }

  const today = (opts && opts.dateStr) || (typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10));
  const logId = 'hh_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  const fullLabel = (opts && opts.label) || (action.kind === 'laundry' ? `Wäsche ${variant.label}` : variant.label);

  // 1. Materialbeleg (GI_CONSUMPTION, Bewegungsart 261)
  const docItems = [];
  const logItems = [];
  let primaryItem = null;
  let extraCo2Kg = 0;
  assigned.forEach(slot => {
    const it = state.inventory[slot.foodId];
    if (!it) return;
    if (!primaryItem) primaryItem = it;
    const qty = hhSlotQty(slot, variant);
    const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g');
    const avail = Math.max(0, Number(it.currentGrams) || 0);
    if (Number(it.co2PerUnitKg) > 0) extraCo2Kg += qty * Number(it.co2PerUnitKg);
    else if (it.nonFood && typeof co2NonfoodEstimate === 'function') extraCo2Kg += co2NonfoodEstimate(it.name, u, qty, it);
    if (avail > 0) {
      docItems.push({
        foodId: it.foodId,
        foodName: it.name,
        unit: u,
        quantityGrams: -Math.min(qty, avail)
      });
    }
    logItems.push({ foodId: it.foodId, foodName: it.name, unit: u, qtyRequested: qty, qtyBooked: Math.min(qty, avail), value: 0 });
  });

  let matDocId = null;
  let totalValue = 0;
  let warnMsg = '';
  if (docItems.length && typeof invEnabled === 'function' && invEnabled() && typeof postMaterialDocument === 'function') {
    const res = postMaterialDocument({
      movementType: 'GI_CONSUMPTION',
      postingDate: today,
      referenceId: logId,
      referenceLabel: `Haushalt (261): ${fullLabel}`,
      usage: 'HOUSEHOLD_261',
      items: docItems,
      save: false
    });
    if (!res.ok) {
      if (typeof showToast === 'function') showToast(`Buchung fehlgeschlagen: ${res.errors[0]}`);
      return;
    }
    if (res.doc) {
      matDocId = res.doc.docId;
      totalValue = invRound(Math.abs((res.doc.items || []).reduce((s, l) => s + (Number(l.totalValue) || 0), 0)), 4);
      (res.doc.items || []).forEach(line => {
        const li = logItems.find(x => x.foodId === line.foodId);
        if (li) li.value = invRound(Math.abs(Number(line.totalValue) || 0), 4);
      });
    }
    if (res.warnings && res.warnings.length) warnMsg = res.warnings[0];
  } else {
    warnMsg = typeof t === 'function' ? t('hh.stockZero') : 'Bestand ist 0 – nur CO₂e protokolliert';
  }

  const stockAccount = hhStockAccountFor(action, primaryItem);
  const expenseAccount = hhValidAccount(action.expenseAccount, '4200');
  const costCenter = action.costCenter === '1100' ? '1100' : '1000';

  const logEntry = {
    id: logId,
    actionId: action.id,
    variantId: variant.id,
    label: fullLabel,
    date: today,
    timestamp: new Date().toISOString(),
    matDocId,
    totalValue: invRound(totalValue, 2),
    kwh: invRound(Number(variant.kwh) || 0, 3),
    co2Kg: invRound((Number(variant.co2Kg) || 0) + extraCo2Kg, 3),
    costCenter,
    expenseAccount,
    stockAccount,
    items: logItems,
    finDocId: null,
    finStatus: 'internal_only',
    co2SyncedAt: null,
    isReversed: false
  };

  state.householdLogs.unshift(logEntry);
  if (state.householdLogs.length > 300) state.householdLogs.length = 300;
  saveState();
  render();
  hhRefreshQuickModalIfOpen();

  const mainItem = primaryItem;
  const remTxt = mainItem ? ` · Rest: ${invFmtGrams(mainItem.currentGrams, mainItem.unit)}` : '';
  const valTxt = totalValue >= 0.01 ? ` · ${invEur(totalValue)}` : '';
  const co2Txt = ` · ${logEntry.co2Kg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg CO₂e`;
  if (typeof showToast === 'function') {
    showToast(`✓ ${fullLabel} gebucht${valTxt}${co2Txt}${remTxt}${warnMsg ? ' (' + warnMsg + ')' : ''}`);
  }

  // 2 & 3: Stash-Finanzbuchung & CO2e-Ledger (asynchron, blockiert UI nicht)
  if (typeof flSession === 'function' && flSession()) {
    hhSyncLog(logEntry).then(() => {
      saveState();
      render();
      hhRefreshQuickModalIfOpen();
    }).catch(() => {});
  }
}

// ---------- Stash Finanzbuchung & CO2e-Ledger für einen Log-Eintrag ----------
function hhFindCostObject(costCenter) {
  if (typeof co2State === 'undefined' || !Array.isArray(co2State.costObjects)) return null;
  const active = co2State.costObjects.filter(o => o && o.is_active !== false);
  if (!active.length) return null;
  const cc = String(costCenter || '1000');
  const match = active.find(o => {
    const s = `${o.code || ''} ${o.id || ''} ${o.name || ''}`.toUpperCase();
    return s.includes(cc) || (cc === '1000' && /WOHNEN/.test(s)) || (cc === '1100' && /ALLTAG/.test(s));
  });
  return match || (typeof co2DefaultCostObject === 'function' ? co2DefaultCostObject(false) : active[0]);
}

async function hhPostFinanceLog(log) {
  // Haushalts-Verbrauchsbelege bleiben ausschließlich intern in ember (kein Stash-Finanztransfer).
  if (log && !log.finDocId) log.finStatus = 'internal_only';
  return false;
}

async function hhPostCo2Log(log) {
  if (!log || log.isReversed || log.co2SyncedAt || !(Number(log.co2Kg) > 0)) return false;
  if (typeof co2LoadMeta === 'function' && (!co2State.costObjects || !co2State.costObjects.length)) {
    await co2LoadMeta(true);
  }
  const costObj = hhFindCostObject(log.costCenter);
  if (!costObj) return false;

  const refId = 'amber_hh:' + log.id;
  const existing = await flRest(`carbon_ledger?select=source_ref_id&source_system=eq.amber_inventory&source_ref_id=eq.${encodeURIComponent(refId)}&limit=1`).catch(() => []);
  if (!existing || !existing.length) {
    let kwh = Number(log.kwh);
    if (!(kwh > 0)) {
      const actions = (typeof hhCfg === 'function' ? hhCfg()?.actions : null) || (typeof hhDefaultActions === 'function' ? hhDefaultActions() : []);
      const act = actions.find(a => a && a.id === log.actionId);
      const vr = act && Array.isArray(act.variants) ? act.variants.find(v => v && v.id === log.variantId) : null;
      if (vr && Number(vr.kwh) > 0) kwh = Number(vr.kwh);
    }
    const useKwh = Number.isFinite(kwh) && kwh > 0;
    const rawQty = useKwh ? invRound(kwh, 3) : invRound(Number(log.co2Kg), 3);
    const rawUnit = useKwh ? 'kwh' : 'kg';
    await flRest('carbon_ledger', {
      method: 'POST',
      body: [{
        booking_date: log.date,
        sector: typeof co2NormalizeSector === 'function'
          ? co2NormalizeSector(costObj.default_sector, 'housing', 'household_')
          : (['mobility', 'housing', 'nutrition', 'consumption'].includes(String(costObj.default_sector || '').trim().toLowerCase())
            ? String(costObj.default_sector).trim().toLowerCase()
            : 'housing'),
        cost_object_id: costObj.id,
        activity_type: `household_${log.actionId === 'hh_laundry' ? 'laundry' : (log.actionId === 'hh_handwash' ? 'handwash' : 'dishes')}_${log.variantId}`,
        quantity: rawQty,
        unit: typeof co2NormalizeUnit === 'function' ? co2NormalizeUnit(rawUnit, 'kwh', false) : rawUnit,
        co2e_kg: invRound(Number(log.co2Kg), 3),
        is_offset_or_feedin: false,
        status: 'estimated',
        source_system: 'amber_inventory',
        source_ref_id: refId,
        notes: `${log.label} (KST ${log.costCenter}${log.matDocId ? ' · ' + log.matDocId : ''})`
      }],
      prefer: 'return=minimal'
    });
  }
  log.co2SyncedAt = new Date().toISOString();
  return true;
}

async function hhSyncLog(log) {
  if (typeof flSession !== 'function' || !flSession()) return;
  if (log && !log.finDocId) log.finStatus = 'internal_only';
  try { await hhPostCo2Log(log); } catch (e) { /* bleibt un-synced für späteren Sync */ }
}

async function hhSyncPending(silent = true) {
  if (hhSyncBusy || typeof flSession !== 'function' || !flSession()) return { fin: 0, co2: 0 };
  hhEnsureState();
  hhSyncBusy = true;
  let co2 = 0;
  try {
    await hhProcessDeletes();
    const pending = (state.householdLogs || []).filter(l => l && !l.isReversed && !l.co2SyncedAt && Number(l.co2Kg) > 0);
    for (const log of pending) {
      try { if (await hhPostCo2Log(log)) co2++; } catch (e) {}
    }
    if (co2) {
      saveState();
      if (!silent && typeof showToast === 'function') showToast(typeof t === 'function' ? t('hh.syncToast', { count: co2 }) : `Haushalt-Sync: ${co2} CO₂-Buchung(en) nach Stash gesendet.`);
    }
  } finally {
    hhSyncBusy = false;
  }
  return { fin: 0, co2 };
}

async function hhProcessDeletes() {
  if (typeof flSession !== 'function' || !flSession()) return;
  const cfg = hhCfg();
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
        await flRest(`carbon_ledger?source_system=eq.amber_inventory&source_ref_id=eq.${encodeURIComponent('amber_hh:' + logId)}`, {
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

// ---------- Storno / Undo ----------
function hhReverseLog(logId) {
  hhEnsureState();
  const log = (state.householdLogs || []).find(l => l && l.id === logId);
  if (!log || log.isReversed) return;

  if (log.matDocId && typeof invReverseDocument === 'function') {
    const rev = invReverseDocument(log.matDocId, { save: false, label: `Storno Haushalt: ${log.label}` });
    if (!rev.ok && typeof showToast === 'function') {
      showToast(`Material-Storno Hinweis: ${rev.errors[0]}`);
    }
  }
  log.isReversed = true;
  log.reversedAt = new Date().toISOString();

  const cfg = hhCfg();
  if (log.finDocId && /^[0-9a-f-]{36}$/i.test(String(log.finDocId))) {
    cfg.pendingFinReversals = [...new Set([...cfg.pendingFinReversals, String(log.finDocId)])];
  }
  if (log.co2SyncedAt) {
    cfg.pendingCo2Deletes = [...new Set([...cfg.pendingCo2Deletes, log.id])];
  }
  saveState();
  render();
  hhRefreshQuickModalIfOpen();
  if (typeof showToast === 'function') showToast(`↺ „${log.label}“ storniert`);
  if (typeof flSession === 'function' && flSession()) {
    hhProcessDeletes().catch(() => {});
  }
}

// ---------- UI: Quick-Action-Leiste ----------
function hhSelectVariant(actionId, variantId) {
  const a = hhAction(actionId);
  if (!a) return;
  a.selectedVariant = variantId;
  saveState();
  render();
  hhRefreshQuickModalIfOpen();
}

function hhRefreshQuickModalIfOpen() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('hhwl-quick-modal') && typeof hhWlRefreshQuickModalIfOpen === 'function') {
    hhWlRefreshQuickModalIfOpen();
    return;
  }
  if (document.getElementById('hh-quick-modal')) {
    hhOpenQuickModal();
  }
}

function hhOpenQuickModal() {
  if (typeof hhWlOpenQuickModal === 'function') {
    hhWlOpenQuickModal('household');
    return;
  }
  if (typeof openModal !== 'function') return;
  const content = hhRenderQuickBar({ inModal: true });
  if (!content) return;
  openModal(`
    <div id="hh-quick-modal" class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="text-cyan-400">${uiIcon('home', 'w-4 h-4')}</span>
          <h3 class="text-base font-bold text-white">Haushalt · Quick-Actions</h3>
        </div>
        <button type="button" onclick="closeModal()" class="w-8 h-8 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 hover:text-white flex items-center justify-center">✕</button>
      </div>
      ${content}
    </div>
  `);
}

function hhDashboardTileSummary() {
  if (typeof invEnabled === 'function' && !invEnabled()) return null;
  hhEnsureState();
  const actions = [hhAction('hh_laundry'), hhAction('hh_dishes'), hhAction('hh_handwash')];
  let lowCount = 0;
  actions.forEach(action => {
    const main = (action.bom || []).find(b => b.foodId && state.inventory && state.inventory[b.foodId]);
    if (!main) return;
    const it = state.inventory[main.foodId];
    const cur = Math.max(0, Number(it.currentGrams) || 0);
    const thr = Math.max(Number(action.lowStockThreshold) || 0, Number(it.minThresholdGrams) || 0);
    if (thr > 0 ? (cur <= thr) : (cur <= 0)) lowCount++;
  });
  const activeLogs = (state.householdLogs || []).filter(l => l && !l.isReversed);
  const lastLog = activeLogs[0] || null;
  const mStats = hhMonthStats();
  return { count: mStats.count, co2Kg: mStats.co2Kg, lowCount, lastLabel: lastLog ? lastLog.label : '' };
}

function hhMonthStats() {
  const month = (typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10)).slice(0, 7);
  const logs = (state.householdLogs || []).filter(l => l && !l.isReversed && String(l.date || '').startsWith(month));
  return {
    count: logs.length,
    co2Kg: invRound(logs.reduce((s, l) => s + (Number(l.co2Kg) || 0), 0), 2),
    cost: invRound(logs.reduce((s, l) => s + (Number(l.totalValue) || 0), 0), 2)
  };
}

function hhRenderQuickBar(opts = {}) {
  if (typeof invEnabled === 'function' && !invEnabled()) return '';
  hhEnsureState();
  const laundry = hhAction('hh_laundry');
  const dishes = hhAction('hh_dishes');
  const handwash = hhAction('hh_handwash');
  const activeLogs = (state.householdLogs || []).filter(l => l && !l.isReversed);
  const lastLog = activeLogs[0] || null;
  const pendingCount = activeLogs.filter(l => !l.co2SyncedAt && Number(l.co2Kg) > 0).length;
  const mStats = hhMonthStats();

  const stockBadge = (action, variant) => {
    const main = (action.bom || []).find(b => b.foodId && state.inventory && state.inventory[b.foodId]);
    if (!main) return { html: `<span class="text-[10px] text-cyan-300">${typeof t === 'function' ? t('hh.pickItemShort') : 'Artikel wählen'}</span>`, low: false, item: null };
    const it = state.inventory[main.foodId];
    const cur = Math.max(0, Number(it.currentGrams) || 0);
    const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : it.unit;
    const thr = Math.max(Number(action.lowStockThreshold) || 0, Number(it.minThresholdGrams) || 0);
    const isLow = thr > 0 ? (cur <= thr) : (cur <= 0);
    const cls = cur <= 0 ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
      : (isLow ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300' : 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300');
    return {
      html: `<span class="px-1.5 py-0.5 rounded-md border text-[10px] font-semibold ${cls}">${invEsc(invFmtGrams(cur, u))}</span>`,
      low: isLow,
      item: it
    };
  };

  const lVar = hhResolveVariant(laundry);
  const lStock = stockBadge(laundry, lVar);
  const dVar = hhResolveVariant(dishes);
  const dStock = stockBadge(dishes, dVar);
  const hVar = hhResolveVariant(handwash);
  const hStock = stockBadge(handwash, hVar);
  const lowItems = [lStock, dStock, hStock].filter(s => s.low && s.item).map(s => s.item);

  const renderActionCard = (action, v, st, fallbackUnit, extraCls = '') => `
        <div class="rounded-2xl bg-zinc-950/70 border border-border p-2.5 space-y-2 ${extraCls}">
          <div class="flex items-center justify-between gap-1.5">
            <span class="text-xs font-semibold text-white truncate inline-flex items-center gap-1.5">${uiIconToken(action.icon, 'w-3.5 h-3.5 shrink-0 text-cyan-400')}<span class="truncate">${invEsc(v.label)}</span></span>
            ${st.html}
          </div>
          <div class="flex items-center gap-1.5">
            ${action.variants.length > 1 ? `
            <div class="flex bg-zinc-900 border border-border rounded-xl p-0.5 shrink-0">
              ${action.variants.map(x => `
                <button type="button" onclick="hhSelectVariant('${action.id}', '${x.id}')" title="${invEsc(x.label)} (${Number(x.co2Kg).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg CO₂e)"
                  class="px-2 py-1.5 rounded-lg text-[10px] font-semibold transition ${action.selectedVariant === x.id ? 'bg-cyan-500 text-zinc-950' : 'text-zinc-400 hover:text-white'}">${invEsc(x.short)}</button>`).join('')}
            </div>` : ''}
            <button type="button" onclick="hhTriggerAction('${action.id}', '${invEsc(v.id)}')"
              class="flex-1 py-2 px-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/45 text-cyan-300 text-xs font-semibold transition truncate">
              ${typeof t === 'function' ? t('hh.bookBtn', { qty: hhSlotQty(action.bom[0], v), unit: st.item ? invEsc(typeof invNormUnit === 'function' ? invNormUnit(st.item.unit) : st.item.unit) : fallbackUnit }) : `Buchen (−${hhSlotQty(action.bom[0], v)} ${st.item ? invEsc(typeof invNormUnit === 'function' ? invNormUnit(st.item.unit) : st.item.unit) : fallbackUnit})`}
            </button>
          </div>
        </div>`;

  const inner = `
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          ${opts.inModal ? '' : '<span class="text-xs uppercase tracking-wider text-zinc-400 font-semibold">Haushalt · Quick-Actions</span>'}
          ${mStats.count > 0 ? `<span class="text-[11px] text-zinc-400 truncate">${mStats.count}× · ${mStats.co2Kg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg CO₂e diesen Monat</span>` : ''}
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          ${pendingCount > 0 && typeof flSession === 'function' && flSession()
            ? `<button type="button" onclick="hhSyncPending(false).then(()=>{render();hhRefreshQuickModalIfOpen();})" class="px-2 py-1 rounded-lg bg-sky-500/15 border border-sky-500/35 text-sky-300 text-[10px] font-semibold">↻ ${pendingCount} Sync</button>`
            : (pendingCount > 0 && typeof flOpenAuthModal === 'function' ? `<button type="button" onclick="flOpenAuthModal()" class="px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[10px] font-semibold">Anmelden &amp; Sync (${pendingCount})</button>` : '')}
          <button type="button" onclick="hhOpenHistoryModal()" class="px-2 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-[10px] text-zinc-300">Verlauf</button>
          <button type="button" onclick="hhOpenConfigModal()" title="Haushalts-Aktionen konfigurieren" class="w-7 h-7 flex items-center justify-center rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 hover:text-white">${typeof uiIcon === 'function' ? uiIcon('sliders', 'w-3.5 h-3.5') : '⚙'}</button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        ${renderActionCard(laundry, lVar, lStock, 'WL', 'sm:col-span-2')}
        ${renderActionCard(dishes, dVar, dStock, 'Tabs')}
        ${renderActionCard(handwash, hVar, hStock, 'ml')}
      </div>

      ${lowItems.length ? `
        <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-3 py-2 text-[11px] text-cyan-200">
          <span class="inline-flex items-center gap-1">${uiIcon('alert', 'w-3.5 h-3.5 shrink-0')}<span>Niedriger Bestand: <b>${lowItems.map(i => invEsc(i.name)).join(', ')}</b></span></span>
          <div class="flex gap-1.5">
            ${lowItems.map(i => `<button type="button" onclick="invItemToShoppingList('${invEsc(i.foodId)}')" class="px-2 py-1 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-zinc-950 text-[10px] font-semibold">+ Einkaufsliste</button>`).join('')}
          </div>
        </div>` : ''}

      ${lastLog ? `
        <div class="flex items-center justify-between gap-2 text-[10px] text-zinc-400 pt-0.5 border-t border-zinc-800/80">
          <span class="truncate">Zuletzt: <b class="text-zinc-200">${invEsc(lastLog.label)}</b> (${lastLog.date.slice(5)}${lastLog.totalValue >= 0.01 ? ' · ' + invEur(lastLog.totalValue) : ''} · ${Number(lastLog.co2Kg).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg CO₂e)</span>
          <button type="button" onclick="hhReverseLog('${invEsc(lastLog.id)}')" class="text-sky-300 hover:text-sky-200 underline shrink-0">↺ Storno</button>
        </div>` : ''}`;

  if (opts.inModal) return inner;
  return `<section id="sec-dash-household" class="bg-card border border-border rounded-3xl px-4 py-3.5 space-y-2.5">${inner}</section>`;
}

// ---------- UI: Konfiguration ----------
function hhOpenConfigModal(focusActionId = '') {
  hhEnsureState();
  const actions = hhActions();
  const items = hhNonFoodItems();
  const allItems = items.length ? items : hhAllInventoryItems();
  const inp = 'mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500';

  const actionHtml = a => {
    const mainSlot = a.bom[0] || { id: 'main', label: 'Artikel', foodId: '', qty: 1 };
    const mainIt = mainSlot.foodId && state.inventory ? state.inventory[mainSlot.foodId] : null;
    const mainUnit = mainIt ? (typeof invNormUnit === 'function' ? invNormUnit(mainIt.unit) : mainIt.unit) : 'Einheit';
    const extraSlots = a.bom.slice(1);
    return `
      <div class="rounded-2xl bg-zinc-900/70 border ${focusActionId === a.id ? 'border-cyan-500/50' : 'border-border'} p-3 space-y-2.5">
        <div class="flex items-center justify-between">
          <div class="text-sm font-semibold text-white inline-flex items-center gap-1.5">${uiIconToken(a.icon, 'w-4 h-4 text-cyan-400')}<span>${invEsc(a.name)}</span></div>
          <span class="text-[10px] text-zinc-500">KST ${invEsc(a.costCenter)} · ${invEsc(a.expenseAccount)}/${invEsc(a.stockAccount)}</span>
        </div>

        <div class="grid grid-cols-3 gap-1.5">
          <label class="col-span-2 text-[10px] text-zinc-400">${invEsc(mainSlot.label)} (aktiver Artikel)
            <select onchange="hhUpdateBom('${a.id}', 0, 'foodId', this.value)" class="${inp}">
              <option value="">${typeof t === 'function' ? t('hh.pickItemOpt') : '– Artikel wählen –'}</option>
              ${allItems.map(it => `<option value="${invEsc(it.foodId)}" ${mainSlot.foodId === it.foodId ? 'selected' : ''}>${invEsc(it.name)} (${invFmtGrams(it.currentGrams, it.unit)})</option>`).join('')}
            </select>
          </label>
          <label class="text-[10px] text-zinc-400">Menge (${invEsc(mainUnit)})
            <input type="text" inputmode="decimal" value="${String(mainSlot.qty).replace('.', ',')}" onchange="hhUpdateBom('${a.id}', 0, 'qty', this.value)" class="${inp}" />
          </label>
        </div>

        ${extraSlots.map((ex, i) => `
          <div class="grid grid-cols-3 gap-1.5 items-end">
            <label class="col-span-2 text-[10px] text-zinc-400">Zusatz (${invEsc(ex.label)})
              <select onchange="hhUpdateBom('${a.id}', ${i + 1}, 'foodId', this.value)" class="${inp}">
                <option value="">${typeof t === 'function' ? t('hh.noExtraOpt') : '– kein Zusatz –'}</option>
                ${allItems.map(it => `<option value="${invEsc(it.foodId)}" ${ex.foodId === it.foodId ? 'selected' : ''}>${invEsc(it.name)} (${invFmtGrams(it.currentGrams, it.unit)})</option>`).join('')}
              </select>
            </label>
            <div class="flex gap-1 items-end">
              <label class="flex-1 text-[10px] text-zinc-400">Menge
                <input type="text" inputmode="decimal" value="${String(ex.qty).replace('.', ',')}" onchange="hhUpdateBom('${a.id}', ${i + 1}, 'qty', this.value)" class="${inp}" />
              </label>
              <button type="button" onclick="hhRemoveBom('${a.id}', ${i + 1})" class="px-2 py-1.5 rounded-lg bg-zinc-800 text-zinc-400 hover:text-rose-300 text-xs">✕</button>
            </div>
          </div>`).join('')}
        <button type="button" onclick="hhAddExtraBom('${a.id}')" class="text-[11px] text-sky-300 underline">${typeof t === 'function' ? t('hh.addExtraBtn') : '+ Zusatzmittel (z. B. Weichspüler)'}</button>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1 border-t border-zinc-800">
          <label class="text-[10px] text-zinc-400">Meldebestand (${invEsc(mainUnit)})
            <input type="text" inputmode="decimal" value="${a.lowStockThreshold}" onchange="hhUpdateAction('${a.id}', 'lowStockThreshold', this.value)" class="${inp}" />
          </label>
          <label class="text-[10px] text-zinc-400">Kostenstelle
            <select onchange="hhUpdateAction('${a.id}', 'costCenter', this.value)" class="${inp}">
              <option value="1000" ${a.costCenter === '1000' ? 'selected' : ''}>1000 Wohnen</option>
              <option value="1100" ${a.costCenter === '1100' ? 'selected' : ''}>1100 Alltag</option>
            </select>
          </label>
          <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('hh.debitAccLabel') : 'Soll-Konto'}
            <input type="text" value="${invEsc(a.expenseAccount)}" maxlength="10" onchange="hhUpdateAction('${a.id}', 'expenseAccount', this.value)" class="${inp}" />
          </label>
          <label class="text-[10px] text-zinc-400">Haben-Konto (14xx)
            <input type="text" value="${invEsc(a.stockAccount)}" maxlength="10" onchange="hhUpdateAction('${a.id}', 'stockAccount', this.value)" class="${inp}" />
          </label>
        </div>

        <div class="space-y-1 pt-1 border-t border-zinc-800">
          <div class="text-[10px] text-zinc-400">CO₂e-Richtwerte (kg CO₂e je Vorgang)</div>
          <div class="grid grid-cols-2 sm:grid-cols-${Math.min(4, a.variants.length)} gap-1.5">
            ${a.variants.map(v => `
              <label class="text-[10px] text-zinc-500">${invEsc(v.label)}
                <input type="text" inputmode="decimal" value="${String(v.co2Kg).replace('.', ',')}" onchange="hhUpdateVariantCo2('${a.id}', '${v.id}', this.value)" class="${inp}" />
              </label>`).join('')}
          </div>
        </div>
      </div>`;
  };

  openModal(`
    <div class="space-y-3 max-h-[82vh] overflow-y-auto pr-0.5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Haushalts-Aktionen konfigurieren</h3>
          <p class="text-[11px] text-zinc-400">Aktive Bestandsartikel, Konten (4200 / 14xx, nie Sammelkonto 1400) &amp; CO₂e-Pauschalen festlegen.</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${actions.map(actionHtml).join('')}
      <button type="button" onclick="closeModal(); render();" class="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-semibold">Fertig</button>
    </div>`);
}

function hhUpdateBom(actionId, idx, field, val) {
  const a = hhAction(actionId);
  if (!a || !a.bom[idx]) return;
  if (field === 'foodId') a.bom[idx].foodId = String(val || '');
  else a.bom[idx].qty = Math.max(0.1, parseFloat(String(val || '').replace(',', '.')) || 1);
  saveState();
  hhOpenConfigModal(actionId);
}

function hhAddExtraBom(actionId) {
  const a = hhAction(actionId);
  if (!a) return;
  a.bom.push({ id: 'extra_' + Date.now(), role: 'extra', label: typeof t === 'function' ? t('hh.extraDefault') : 'Weichspüler / Zusatz', foodId: '', qty: 1 });
  saveState();
  hhOpenConfigModal(actionId);
}

function hhRemoveBom(actionId, idx) {
  const a = hhAction(actionId);
  if (!a || idx <= 0) return;
  a.bom.splice(idx, 1);
  saveState();
  hhOpenConfigModal(actionId);
}

function hhUpdateAction(actionId, field, val) {
  const a = hhAction(actionId);
  if (!a) return;
  if (field === 'lowStockThreshold') {
    a.lowStockThreshold = Math.max(0, parseFloat(String(val || '').replace(',', '.')) || 0);
  } else if (field === 'costCenter') {
    a.costCenter = val === '1100' ? '1100' : '1000';
  } else if (field === 'expenseAccount' || field === 'stockAccount') {
    const clean = String(val || '').trim();
    if (HH_SUMMARY_ACCOUNTS.has(clean)) {
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('hh.summaryAccBlocked', { acc: clean }) : `Sammelkonto ${clean} darf nicht direkt bebucht werden!`);
      hhOpenConfigModal(actionId);
      return;
    }
    if (clean) a[field] = clean;
  }
  saveState();
}

function hhUpdateVariantCo2(actionId, variantId, val) {
  const a = hhAction(actionId);
  const v = a && a.variants.find(x => x.id === variantId);
  if (!v) return;
  v.co2Kg = Math.max(0, parseFloat(String(val || '').replace(',', '.')) || 0);
  saveState();
}

// ---------- UI: Verlauf & Journal ----------
function hhOpenHistoryModal() {
  hhEnsureState();
  const logs = (state.householdLogs || []).slice(0, 40);
  openModal(`
    <div class="space-y-3 max-h-[82vh] overflow-y-auto pr-0.5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Haushalts-Journal (Material, Stash &amp; CO₂e)</h3>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('hh.journalSubtitle', { count: logs.length }) : `Letzte ${logs.length} Vorgänge inkl. Beleg-, Finanz- und CO₂e-Status.`}</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${logs.length ? logs.map(l => `
        <div class="rounded-xl bg-zinc-900/70 border border-border p-2.5 text-xs space-y-1 ${l.isReversed ? 'opacity-50' : ''}">
          <div class="flex items-center justify-between gap-2">
            <span class="font-semibold text-white">${invEsc(l.label)} ${l.isReversed ? '<span class="text-sky-300">(Storniert)</span>' : ''}</span>
            <span class="text-[10px] text-zinc-400">${invEsc(l.date)} · KST ${invEsc(l.costCenter)}</span>
          </div>
          <div class="flex flex-wrap gap-2 text-[10px] text-zinc-400">
            ${l.matDocId ? `<span>${typeof t === 'function' ? t('hh.docLabel', { id: invEsc(l.matDocId) }) : `Beleg: <b class="text-zinc-200">${invEsc(l.matDocId)}</b>`}</span>` : ''}
            <span>Wert: <b class="text-zinc-200">${invEur(l.totalValue)}</b> (${invEsc(l.expenseAccount)}/${invEsc(l.stockAccount)})</span>
            <span>CO₂e: <b class="text-cyan-300">${Number(l.co2Kg).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg</b></span>
          </div>
          <div class="flex items-center justify-between text-[10px]">
            <span class="text-zinc-500">Stash: ${l.finDocId ? '✓ gebucht (Altbestand)' : 'Nur intern in ember'} · CO₂: ${l.co2SyncedAt ? '✓ synced' : 'lokal'}</span>
            ${!l.isReversed ? `<button type="button" onclick="hhReverseLog('${invEsc(l.id)}'); hhOpenHistoryModal();" class="text-sky-300 underline">↺ Stornieren</button>` : ''}
          </div>
        </div>`).join('') : `<p class="text-xs text-zinc-500 text-center py-6">${typeof t === 'function' ? t('hh.journalEmpty') : 'Noch keine Haushalts-Aktionen gebucht.'}</p>`}
    </div>`);
}

function hhLogHandwashForMeal(dateStr, mealLabel) {
  return hhTriggerAction('hh_handwash', 'hand', {
    dateStr: dateStr || (typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10)),
    label: mealLabel ? (typeof t === 'function' ? t('hh.handwashMeal', { meal: mealLabel }) : `Handspülgang (${mealLabel})`) : (typeof t === 'function' ? t('hh.handwashDefault') : 'Handspülgang'),
    allowWithoutStock: true
  });
}
