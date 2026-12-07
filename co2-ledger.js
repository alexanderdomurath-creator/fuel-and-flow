// =====================================================================
// CO2 / Carbon-Ledger-Integration (Phase 3: Amber -> Stash Supabase)
// Wird nach finance-link.js geladen und nutzt dessen Auth-/REST-Helfer
// (flSession, flRest, flState) sowie state, saveState, invRound, invEsc,
// showToast, sfRenderExport.
//
// Funktionen:
//  - Klassifizierung von Kassenbon-Positionen auf gültige emission_factors:
//    food_beef, food_dairy, food_veg, food_drinks, car_petrol, car_diesel
//  - Zuordnung auf fin_cost_objects (Standard 1100-ALLTAG / KST Ernährung
//    oder aktiver Innenauftrag IA_*)
//  - Tankquittungen (Liter Benzin/Diesel -> car_petrol / car_diesel)
//    direkt mit status='verified' und eindeutiger source_ref_id
//  - Idempotenter Sync nach public.carbon_ledger (source_system='amber_inventory')
// =====================================================================

const CO2_ACTIVITIES = {
  food_beef:   { label: 'Fleisch & Fisch (Rind/Tierisch)', short: 'Fleisch',   sector: 'FOOD',     isFuel: false },
  food_dairy:  { label: 'Milchprodukte & Eier',            short: 'Milch',     sector: 'FOOD',     isFuel: false },
  food_veg:    { label: 'Obst, Gemüse & Pflanzlich',       short: 'Pflanzl.',  sector: 'FOOD',     isFuel: false },
  food_drinks: { label: 'Getränke',                        short: 'Getränke',  sector: 'FOOD',     isFuel: false },
  car_petrol:  { label: 'Benzin (PKW)',                    short: 'Benzin',    sector: 'MOBILITY', isFuel: true },
  car_diesel:  { label: 'Diesel (PKW)',                    short: 'Diesel',    sector: 'MOBILITY', isFuel: true }
};

const CO2_ACTIVITY_IDS = Object.keys(CO2_ACTIVITIES);
// Reine Richtwerte für die lokale Verbrauchs-/Rezept-Auswertung (offline/abgemeldet); Buchungen ins Ledger nutzen ausschließlich Supabase emission_factors.
const CO2_REPORT_FALLBACK = {
  food_beef: 13.3, food_dairy: 1.9, food_veg: 0.7, food_drinks: 0.5, car_petrol: 2.37, car_diesel: 2.65
};

function co2ReportFactorVal(actId, dateStr) {
  const f = co2FindFactor(actId, dateStr);
  if (f) return { val: co2FactorValue(f), unit: f.unit || (CO2_ACTIVITIES[actId]?.isFuel ? 'l' : 'kg'), fromDb: true };
  return { val: CO2_REPORT_FALLBACK[actId] || 0, unit: CO2_ACTIVITIES[actId]?.isFuel ? 'l' : 'kg', fromDb: false };
}

function co2EstimateGrams(name, category, unit, grams, dateStr, unitSize = 0) {
  const actId = co2ClassifyItem({ name, category, unit, consumptionType: 'STOCK' });
  if (!actId || !CO2_ACTIVITIES[actId] || CO2_ACTIVITIES[actId].isFuel) return null;
  let g = Math.abs(Number(grams) || 0);
  if (g <= 0) return null;
  const isDisc = typeof invIsDiscreteUnit === 'function' ? invIsDiscreteUnit(unit) : (unit === 'Stk' || unit === 'PIECE');
  if (isDisc) {
    let us = Number(unitSize) || 0;
    if (!(us > 0) && name && typeof invFindMatch === 'function') {
      try { const m = invFindMatch(name); if (m && Number(m.unitSize) > 0) us = Number(m.unitSize); } catch (e) {}
    }
    if (!(us > 0) && name && typeof state !== 'undefined' && Array.isArray(state.materials) && typeof matSlug === 'function') {
      const sl = matSlug(name);
      const rm = state.materials.find(x => x.materialType === 'RAW' && (matSlug(x.name) === sl || (x.aliases || []).includes(sl)));
      if (rm && Number(rm.unitSize) > 0) us = Number(rm.unitSize);
    }
    if (!(us > 0)) return null;
    g = g * us;
  }
  const { val, unit: fUnit, fromDb } = co2ReportFactorVal(actId, dateStr);
  const qty = (fUnit === 'kg' || fUnit === 'l' || fUnit === 'liter') ? g / 1000 : g;
  return { activityType: actId, kg: qty * val, fromDb };
}

const co2State = {
  factors: null,
  costObjects: null,
  loading: false,
  loadFailed: false,
  busy: false,
  msg: '',
  msgErr: false
};

function co2Cfg() {
  state.settings = state.settings || {};
  if (!state.settings.co2Ledger || typeof state.settings.co2Ledger !== 'object') {
    state.settings.co2Ledger = {};
  }
  return state.settings.co2Ledger;
}

function co2FactorValue(row) {
  if (!row || typeof row !== 'object') return 0;
  const v = row.co2e_per_unit ?? row.kg_co2e_per_unit ?? row.factor_kg_co2e ?? row.co2e_kg ?? row.factor ?? row.emission_factor ?? 0;
  return Number.isFinite(Number(v)) ? Number(v) : 0;
}

function co2FactorActivity(row) {
  return String((row && (row.activity_type || row.code || row.id)) || '').trim();
}

// Gültigen Emissionsfaktor für activity_type und Datum aus Supabase-Stammdaten ermitteln
function co2FindFactor(activityType, bookingDate) {
  if (!Array.isArray(co2State.factors)) return null;
  const d = String(bookingDate || '').slice(0, 10);
  const cands = co2State.factors.filter(r => {
    if (!r || r.is_active === false) return false;
    if (co2FactorActivity(r) !== activityType) return false;
    if (d && r.valid_from && String(r.valid_from).slice(0, 10) > d) return false;
    if (d && r.valid_to && String(r.valid_to).slice(0, 10) < d) return false;
    return co2FactorValue(r) > 0;
  });
  if (!cands.length) return null;
  cands.sort((a, b) => String(b.valid_from || '').localeCompare(String(a.valid_from || '')));
  return cands[0];
}

function co2IsInternalOrder(o) {
  if (!o) return false;
  const code = String(o.code || o.id || '').toUpperCase();
  const type = String(o.object_type || o.type || '').toUpperCase();
  return code.startsWith('IA_') || type === 'INTERNAL_ORDER';
}

function co2CostObjectLabel(o) {
  if (!o) return '';
  const code = o.code || o.id || '';
  const name = o.name || '';
  if (code && name && code !== name) return `${code} · ${name}`;
  return code || name || String(o.id || '');
}

// Standard-Kostenträger: gewählter Kostenträger, sonst 1100-ALLTAG / KST Ernährung, sonst erster aktiver
function co2DefaultCostObject(isFuel = false) {
  const list = (co2State.costObjects || []).filter(o => o && o.is_active !== false);
  if (!list.length) return null;
  const savedId = co2Cfg().costObjectId;
  if (savedId) {
    const saved = list.find(o => String(o.id) === String(savedId));
    if (saved) return saved;
  }
  if (isFuel) {
    const mob = list.find(o => /mobility|auto|pkw|fahrt|sprit|tank/i.test(String(o.default_sector || '') + ' ' + String(o.name || '') + ' ' + String(o.code || '')));
    if (mob) return mob;
  }
  const std = list.find(o =>
    String(o.code || '').toUpperCase() === '1100-ALLTAG'
    || String(o.id || '').toUpperCase() === '1100-ALLTAG'
    || /1100-alltag|ernährung/i.test(String(o.name || '') + ' ' + String(o.code || ''))
  );
  if (std) return std;
  return list[0];
}

function co2SetCostObject(id) {
  const cfg = co2Cfg();
  if (id) cfg.costObjectId = id; else delete cfg.costObjectId;
  saveState();
  if (typeof sfRenderExport === 'function') sfRenderExport();
}

// ---------- Klassifizierung: Artikel -> activity_type ----------
function co2ClassifyItem(it, store = '') {
  if (!it) return '';
  if (it.activityType && CO2_ACTIVITIES[it.activityType]) return it.activityType;

  const txt = `${it.name || ''} ${it.rawName || ''}`.toLowerCase();
  const st = String(store || '').toLowerCase();
  const cons = String(it.consumptionType || '').toUpperCase();
  const tag = String(it.accountTag || '').toUpperCase();

  // 1. Tankquittung / Kraftstoff (Benzin / Diesel)
  const isGasStation = /\b(aral|shell|esso|jet|total|star|hem|avia|orlen|agip|eni|omv|tankstelle|sb-tank|tankhof)\b/i.test(st);
  const hasFuelWord = /\b(diesel|benzin|super\s*e5|super\s*e10|super\s*plus|kraftstoff|e10|e5|v-power|ultimate\s*102|roz\s*9[58]|b7|hvo100)\b/i.test(txt);
  const isFuel = tag === 'FUEL'
    || it.unit === 'l'
    || (cons === 'NON_FOOD' && hasFuelWord)
    || (isGasStation && (hasFuelWord || /\bsuper\b/i.test(txt)) && cons !== 'STOCK' && cons !== 'DIRECT_FOOD');

  if (isFuel) {
    if (/\b(diesel|b7|hvo)\b/i.test(txt)) return 'car_diesel';
    return 'car_petrol';
  }

  // 2. Lebensmittel (nur STOCK oder DIRECT_FOOD; keine reinen Sport-/Haushaltsartikel)
  if (cons !== 'STOCK' && cons !== 'DIRECT_FOOD') return '';
  if (tag && tag !== 'FOOD_STOCK' && tag !== 'SUPPLEMENT_STOCK') return '';

  const cat = String(it.category || '');
  // Pflanzliche Alternativen vor Fleisch/Milch erkennen
  if (/\b(tofu|tempeh|seitan|vegan|veggie|fleischersatz)\b/i.test(txt)) return 'food_veg';
  if (/\b(haferdrink|hafermilch|sojadrink|sojamilch|mandeldrink|mandelmilch|kokosdrink|reisdrink|erbsendrink)\b/i.test(txt)) return 'food_drinks';

  if (cat === 'Fleisch & Fisch' || /\b(rind|beef|steak|rinderhack|hackfleisch|kalb|lamm|wurst|salami|schinken|speck|fleisch|hähnchen|haehnchen|huhn|pute|schwein|lachs|thunfisch|fisch|garnele|forelle|bratwurst)\b/i.test(txt)) {
    return 'food_beef';
  }
  if (cat === 'Milchprodukte' || /\b(milch|joghurt|quark|käse|kaese|butter|sahne|skyr|mozzarella|frischkäse|frischkaese|parmesan|feta|gouda|ei|eier|buttermilch|kefir|ayran|whey|proteinpulver)\b/i.test(txt)) {
    return 'food_dairy';
  }
  if (cat === 'Getränke' || /\b(wasser|mineralwasser|sprudel|saft|cola|limo|limonade|schorle|bier|wein|sekt|kaffee|espresso|tee|eistee|smoothie|energy|drink)\b/i.test(txt)) {
    return 'food_drinks';
  }
  return 'food_veg';
}

function co2ItemRawQty(it, actId) {
  const q = Number(it.quantity) || 0;
  let pack = Number(it.packSizeGrams) || 0;
  if (!(pack > 0) && (typeof invIsDiscreteUnit === 'function' ? invIsDiscreteUnit(it.unit) : it.unit === 'Stk')) {
    const inv = (it.invKey && typeof state !== 'undefined' && state.inventory?.[it.invKey])
      || (it.name && typeof invFindMatch === 'function' ? invFindMatch(it.name) : null);
    if (inv && Number(inv.unitSize) > 0) pack = Number(inv.unitSize);
  }
  if (actId === 'car_petrol' || actId === 'car_diesel') {
    if (it.unit === 'l') return q * (pack > 0 ? pack : 1);
    if (it.unit === 'ml') return (q * pack) / 1000;
    return q * pack;
  }
  return q * pack;
}

function co2ConvertQty(rawQty, itemUnit, targetUnit, isFuel) {
  const uSrc = String(itemUnit || (isFuel ? 'l' : 'g')).toLowerCase();
  const uDst = String(targetUnit || (isFuel ? 'l' : 'kg')).toLowerCase();
  if (isFuel) {
    if (uSrc === 'ml' && (uDst === 'l' || uDst === 'liter')) return rawQty / 1000;
    if ((uSrc === 'l' || uSrc === 'liter') && uDst === 'ml') return rawQty * 1000;
    return rawQty;
  }
  if (uDst === 'kg' || uDst === 'l' || uDst === 'liter') return rawQty / 1000;
  return rawQty;
}

// ---------- Laden von emission_factors & fin_cost_objects ----------
async function co2LoadMeta(silent = false) {
  if (typeof flSession !== 'function' || !flSession()) return false;
  co2State.loading = true; co2State.loadFailed = false;
  try {
    const [factors, costObjects] = await Promise.all([
      flRest('emission_factors?select=*'),
      flRest('fin_cost_objects?select=*&order=id')
    ]);
    co2State.factors = Array.isArray(factors) ? factors : [];
    co2State.costObjects = Array.isArray(costObjects) ? costObjects : [];
    co2State.msg = '';
    return true;
  } catch (e) {
    co2State.loadFailed = true;
    co2State.msg = 'CO₂-Stammdaten laden fehlgeschlagen: ' + (e.message || e);
    co2State.msgErr = true;
    if (!silent && typeof sfRenderExport === 'function') sfRenderExport();
    return false;
  } finally {
    co2State.loading = false;
    if (!silent && typeof sfRenderExport === 'function') sfRenderExport();
  }
}

// ---------- Zeilen für carbon_ledger aus einem Einkauf/Tankbeleg ableiten ----------
function co2BuildRowsForPurchase(p) {
  if (!p || !Array.isArray(p.items) || !p.items.length) return { rows: [], missingFactors: [] };
  const date = String(p.date || '').slice(0, 10) || (typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10));
  const grouped = new Map();

  p.items.forEach(it => {
    const actId = co2ClassifyItem(it, p.store);
    if (!actId || !CO2_ACTIVITIES[actId]) return;
    const act = CO2_ACTIVITIES[actId];
    const rawQty = co2ItemRawQty(it, actId);
    if (rawQty <= 0) return;
    const ownShare = act.isFuel ? 1 : (1 - (typeof invGuestPct === 'function' ? invGuestPct(it) : 0) / 100);
    if (ownShare <= 0) return;

    const factor = co2FindFactor(actId, date);
    if (!factor) {
      grouped.set(actId + ':missing', { missing: actId });
      return;
    }
    const targetUnit = factor.unit || (act.isFuel ? 'l' : 'kg');
    const qty = co2ConvertQty(rawQty * ownShare, it.unit, targetUnit, act.isFuel);
    if (qty <= 0) return;

    const prev = grouped.get(actId) || { actId, act, factor, targetUnit, qty: 0, names: [] };
    prev.qty += qty;
    if (it.name) prev.names.push(String(it.name));
    grouped.set(actId, prev);
  });

  const rows = [];
  const missingFactors = [];
  grouped.forEach(g => {
    if (g.missing) { missingFactors.push(g.missing); return; }
    const fVal = co2FactorValue(g.factor);
    const qty = invRound(g.qty, 3);
    const co2e = invRound(qty * fVal, 3);
    if (qty <= 0 || co2e <= 0) return;

    const costObj = (p.co2CostObjectId && (co2State.costObjects || []).find(o => String(o.id) === String(p.co2CostObjectId) && o.is_active !== false))
      || co2DefaultCostObject(g.act.isFuel);
    if (!costObj) return;

    const uniqNames = [...new Set(g.names)];
    const notesPrefix = p.store || (g.act.isFuel ? 'Tankstelle' : 'Kassenbon');
    const noteBody = uniqNames.slice(0, 4).join(', ') + (uniqNames.length > 4 ? ' …' : '');
    rows.push({
      booking_date: date,
      sector: String(g.factor.sector || costObj.default_sector || g.act.sector),
      cost_object_id: costObj.id,
      activity_type: g.actId,
      quantity: qty,
      unit: g.targetUnit,
      co2e_kg: co2e,
      is_offset_or_feedin: false,
      status: g.act.isFuel ? 'verified' : 'estimated',
      source_system: 'amber_inventory',
      source_ref_id: `amber:${p.id}:${g.actId}`,
      notes: noteBody ? `${notesPrefix}: ${noteBody}` : notesPrefix
    });
  });

  return { rows, missingFactors };
}

function co2PurchaseHasRelevantItems(p) {
  return !!(p && Array.isArray(p.items) && p.items.some(it => {
    const actId = co2ClassifyItem(it, p.store);
    return !!(actId && co2ItemRawQty(it, actId) > 0);
  }));
}

function co2PendingPurchases(purchases) {
  return (purchases || []).filter(p => !p.co2SyncedAt && co2PurchaseHasRelevantItems(p));
}

// ---------- Sync nach Supabase (carbon_ledger) ----------
async function co2SyncPurchases(purchases, { silent = false } = {}) {
  const list = (purchases || []).filter(co2PurchaseHasRelevantItems);
  if (!list.length) return { ok: 0, dup: 0, fail: 0, co2Total: 0 };
  if (typeof flSession !== 'function' || !flSession()) return { ok: 0, dup: 0, fail: 0, co2Total: 0 };

  if (!co2State.factors || !co2State.costObjects) {
    const loaded = await co2LoadMeta(true);
    if (!loaded) throw new Error(co2State.msg || 'CO₂-Stammdaten nicht verfügbar.');
  }
  if (!(co2State.costObjects || []).some(o => o && o.is_active !== false)) {
    throw new Error('Keine aktiven Kostenträger in fin_cost_objects gefunden.');
  }

  const allRows = [];
  const missingSet = new Set();
  const byPur = new Map();
  list.forEach(p => {
    const { rows, missingFactors } = co2BuildRowsForPurchase(p);
    missingFactors.forEach(m => missingSet.add(m));
    if (rows.length) {
      allRows.push(...rows);
      byPur.set(p.id, rows);
    }
  });

  if (!allRows.length) {
    if (missingSet.size && !silent) {
      throw new Error('Fehlende emission_factors in Stash: ' + [...missingSet].join(', '));
    }
    return { ok: 0, dup: 0, fail: 0, co2Total: 0 };
  }

  // Idempotenz: bereits vorhandene source_ref_id in carbon_ledger ermitteln
  const existingRefs = new Set();
  const refs = allRows.map(r => r.source_ref_id);
  for (let i = 0; i < refs.length; i += 40) {
    const chunk = refs.slice(i, i + 40);
    const inList = chunk.map(r => `"${String(r).replace(/"/g, '')}"`).join(',');
    const found = await flRest(`carbon_ledger?select=source_ref_id&source_system=eq.amber_inventory&source_ref_id=in.(${encodeURIComponent(inList)})`).catch(() => []);
    (found || []).forEach(x => { if (x && x.source_ref_id) existingRefs.add(x.source_ref_id); });
  }

  const toInsert = allRows.filter(r => !existingRefs.has(r.source_ref_id));
  if (toInsert.length) {
    for (let i = 0; i < toInsert.length; i += 50) {
      await flRest('carbon_ledger', {
        method: 'POST',
        body: toInsert.slice(i, i + 50),
        prefer: 'return=minimal'
      });
    }
  }

  let ok = 0, dup = 0, co2Total = 0;
  const nowIso = new Date().toISOString();
  list.forEach(p => {
    const rows = byPur.get(p.id);
    if (!rows || !rows.length) return;
    const hadNew = rows.some(r => !existingRefs.has(r.source_ref_id));
    if (hadNew) ok++; else dup++;
    const sum = invRound(rows.reduce((s, r) => s + (Number(r.co2e_kg) || 0), 0), 3);
    co2Total = invRound(co2Total + sum, 3);
    p.co2SyncedAt = nowIso;
    p.co2Kg = sum;
  });
  saveState();

  if (missingSet.size && !silent && typeof showToast === 'function') {
    showToast('Hinweis: Fehlende Faktoren in Stash: ' + [...missingSet].join(', '));
  }
  return { ok, dup, fail: 0, co2Total };
}

async function co2SyncAllPending() {
  if (co2State.busy) return;
  const pending = co2PendingPurchases(state.purchases || []);
  if (!pending.length) return;
  co2State.busy = true;
  co2State.msg = `Sende CO₂-Buchungen (0/${pending.length}) …`;
  co2State.msgErr = false;
  if (typeof sfRenderExport === 'function') sfRenderExport();
  try {
    const res = await co2SyncPurchases(pending);
    const parts = [];
    if (res.ok) parts.push(`${res.ok} Beleg(e) gebucht (${res.co2Total.toLocaleString('de-DE', { maximumFractionDigits: 2 })} kg CO₂e)`);
    if (res.dup) parts.push(`${res.dup} bereits im Ledger`);
    co2State.msg = parts.join(' · ') || 'Alles aktuell.';
    co2State.msgErr = false;
    if (typeof showToast === 'function' && parts.length) showToast('CO₂-Ledger: ' + parts.join(' · '));
  } catch (e) {
    co2State.msg = e.message || String(e);
    co2State.msgErr = true;
  } finally {
    co2State.busy = false;
    if (typeof sfRenderExport === 'function') sfRenderExport();
  }
}

// ---------- Lösch-Queue für carbon_ledger ----------
function co2DeleteQueue() {
  const q = co2Cfg().pendingDeletes;
  return Array.isArray(q) ? q : [];
}

function co2DeleteQueueSet(list) {
  const cfg = co2Cfg();
  if (list.length) cfg.pendingDeletes = list; else delete cfg.pendingDeletes;
}

function co2OnPurchaseDeleted(p) {
  try {
    if (!p || !p.co2SyncedAt) return;
    const q = co2DeleteQueue().filter(id => id !== p.id);
    q.push(p.id);
    co2DeleteQueueSet(q);
    if (typeof flSession === 'function' && flSession()) {
      setTimeout(() => co2ProcessDeletes().catch(() => {}), 0);
    }
  } catch (e) { /* Löschen in Amber darf nie an CO2 scheitern */ }
}

async function co2ProcessDeletes() {
  const q = co2DeleteQueue();
  if (!q.length || typeof flSession !== 'function' || !flSession()) return;
  const keep = [];
  for (const pid of q) {
    try {
      await flRest(`carbon_ledger?source_system=eq.amber_inventory&source_ref_id=like.${encodeURIComponent('amber:' + pid + ':%')}`, {
        method: 'DELETE',
        prefer: 'return=minimal'
      });
    } catch (e) {
      keep.push(pid);
    }
  }
  co2DeleteQueueSet(keep);
  saveState();
}

// ---------- UI-Abschnitt im Finanz-Export-Dialog ----------
function co2Section(ex) {
  if (typeof isModuleEnabled === 'function' && !isModuleEnabled('co2')) return '';
  if (typeof flSession !== 'function' || !flSession()) return '';
  if (!co2State.factors && !co2State.loading && !co2State.loadFailed) {
    co2State.loading = true;
    setTimeout(() => co2LoadMeta(), 0);
  }

  const allPurchases = state.purchases || [];
  const exIds = new Set((ex && ex.headers ? ex.headers : []).map(h => h.id));
  const scoped = exIds.size ? allPurchases.filter(p => exIds.has(p.id)) : allPurchases;
  const pending = co2PendingPurchases(scoped);
  const syncedCount = scoped.filter(p => p.co2SyncedAt).length;

  const activeObjs = (co2State.costObjects || []).filter(o => o && o.is_active !== false);
  const curObj = co2DefaultCostObject(false);
  const curId = curObj ? String(curObj.id) : '';
  const inp = 'w-full bg-zinc-950 border border-border rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-400/60';

  let metaHtml = '';
  if (co2State.loadFailed) {
    metaHtml = '<button type="button" onclick="co2State.loadFailed = false; sfRenderExport()" class="text-[11px] text-sky-300 underline text-left">CO₂-Stammdaten erneut laden</button>';
  } else if (!co2State.costObjects) {
    metaHtml = '<div class="text-[11px] text-zinc-500">Lade Kostenträger &amp; Emissionsfaktoren …</div>';
  } else {
    const fCount = CO2_ACTIVITY_IDS.filter(id => co2FindFactor(id)).length;
    metaHtml = `
      <label class="flex items-center justify-between gap-2 text-[11px]">
        <span class="text-emerald-300 shrink-0">Kostenträger</span>
        <select onchange="co2SetCostObject(this.value)" class="${inp} !w-auto flex-1 min-w-0">
          ${activeObjs.map(o => `<option value="${invEsc(o.id)}" ${String(o.id) === curId ? 'selected' : ''}>${invEsc(co2CostObjectLabel(o))}${co2IsInternalOrder(o) ? ' (IA)' : ''}</option>`).join('')}
        </select>
      </label>
      <div class="text-[10px] text-zinc-500">${fCount}/${CO2_ACTIVITY_IDS.length} Emissionsfaktoren in Stash aktiv · Standard: ${invEsc(curObj ? co2CostObjectLabel(curObj) : '–')}</div>`;
  }

  const msg = co2State.msg ? `<div class="text-[11px] ${co2State.msgErr ? 'text-amber-300' : 'text-emerald-300'}">${invEsc(co2State.msg)}</div>` : '';

  return `<div class="rounded-2xl bg-zinc-900/90 border border-emerald-500/30 p-3 space-y-2">
    <div class="flex items-center justify-between gap-2">
      <div class="text-xs font-semibold text-white">🌱 CO₂-Ledger (Stash)</div>
      <span class="text-[10px] text-zinc-400">${pending.length} offen · ${syncedCount} gebucht</span>
    </div>
    ${metaHtml}
    <button type="button" onclick="co2SyncAllPending()" ${co2State.busy || !co2State.costObjects || !pending.length ? 'disabled' : ''}
      class="w-full py-2 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-xs font-semibold disabled:opacity-40">
      ${pending.length ? `${pending.length} Beleg(e) ins CO₂-Ledger senden` : 'CO₂-Ledger aktuell'}
    </button>
    ${msg}
  </div>`;
}
