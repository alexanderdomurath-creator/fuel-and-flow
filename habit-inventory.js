// =====================================================================
// Generische Habit-zu-Lager-Verknüpfung (inkl. Audit-Log & Low-Stock-Warnung)
// Verbindet beliebige Habits (Built-in Routinen & eigene Habits) optional mit
// Lager- oder Hausapotheken-Artikeln über `inventoryLink`.
// - Idempotenter Abgang beim Check-in & saubere Rückbuchung (Storno) beim Uncheck
// - Unveränderliche Audit-Historie in state.habitInventoryAudit + Supabase-Sync
//   (Tabelle public.habit_inventory_audit, Offline-Queue, RLS per x-sync-key)
// - Initiales, konfigurierbares Default-Mapping für Sertralin -> Hausapotheke
// - Low-Stock-Warnung inkl. Rest-Reichweite in Tagen & Nachkauf-Integration
// =====================================================================

const HI_AUDIT_TABLE = 'habit_inventory_audit';
const HI_AUDIT_MAX_LOCAL = 600;
const HI_PHARMACY_DEFAULT_DAYS = 7;

let hiAuditSyncTimer = null;
let hiAuditSyncInFlight = false;
let hiAuditSyncState = {
  status: 'idle', // 'idle' | 'syncing' | 'ok' | 'offline' | 'missing_table' | 'error'
  lastSyncedAt: null,
  lastError: ''
};
let hiEditorLocFilter = 'all';

// ---------- Hilfsfunktionen & Normalisierung ----------
function hiEnsureState(targetState) {
  const st = targetState || (typeof state !== 'undefined' ? state : null);
  if (!st || typeof st !== 'object') return;
  if (!Array.isArray(st.habitInventoryAudit)) st.habitInventoryAudit = [];
  if (st.habitConfig && typeof st.habitConfig === 'object') {
    if (!st.habitConfig.routineLinks || typeof st.habitConfig.routineLinks !== 'object' || Array.isArray(st.habitConfig.routineLinks)) {
      st.habitConfig.routineLinks = {};
    }
  }
}

function hiParsePosNum(v, fallback = null) {
  if (v === null || v === undefined || v === '') return fallback;
  const n = parseFloat(String(v).replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.round(n * 1000) / 1000;
}

function hiNormalizeLink(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const disabledByUser = raw.disabledByUser === true;
  const itemId = String(raw.itemId || '').trim();
  if (!itemId && !disabledByUser) return null;
  const qty = hiParsePosNum(raw.quantityPerCheckin, 1);
  const thr = hiParsePosNum(raw.lowStockThreshold, null);
  const loc = String(raw.locationOrCategory || '').trim().slice(0, 60);
  return {
    itemId,
    locationOrCategory: loc,
    quantityPerCheckin: qty != null ? qty : 1,
    enabled: itemId ? raw.enabled !== false : false,
    lowStockThreshold: thr,
    ...(disabledByUser ? { disabledByUser: true } : {}),
    ...(raw.autoSeeded === true ? { autoSeeded: true } : {}),
    ...(raw.updatedAt ? { updatedAt: String(raw.updatedAt) } : {})
  };
}

function hiUnitLabel(unit) {
  if (typeof phUnitLabel === 'function') return phUnitLabel(unit);
  const u = typeof invNormUnit === 'function' ? invNormUnit(unit) : (unit || 'Stk');
  return u === 'Stk' ? 'Stk.' : u;
}

function hiFmtQty(amount, unit) {
  if (typeof phFmtQty === 'function') return phFmtQty(amount, unit);
  const n = Math.round((Number(amount) || 0) * 100) / 100;
  return `${n.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} ${hiUnitLabel(unit)}`;
}

function hiItemLocationOrCategory(it) {
  if (!it) return '';
  if (typeof phIsMedication === 'function' && phIsMedication(it)) {
    return (typeof phStorageLocation === 'function' ? phStorageLocation(it) : '') || 'Hausapotheke';
  }
  if (typeof phIsSupplement === 'function' && phIsSupplement(it)) {
    return it.storage_location || 'Supplements';
  }
  if (it.nonFood) return 'Haushalt & Non-Food';
  if (typeof invItemCategory === 'function') return invItemCategory(it) || 'Lebensmittel';
  return it.category || 'Lebensmittel';
}

function hiHabitMeta(habitId, targetState) {
  const st = targetState || (typeof state !== 'undefined' ? state : null);
  const builtins = typeof BUILTIN_ROUTINE_DEFS !== 'undefined'
    ? BUILTIN_ROUTINE_DEFS
    : [
        { id: 'creatine', name: 'Kreatin', icon: 'pill' },
        { id: 'skincare', name: 'Skincare', icon: 'droplet' },
        { id: 'sertraline', name: 'Sertralin', icon: 'pill' },
        { id: 'shower', name: 'Duschen', icon: 'shower' }
      ];
  const b = builtins.find(r => r.id === habitId);
  if (b) return { id: b.id, name: b.name, icon: b.icon, kind: 'builtin', type: 'positive' };
  const customList = (st && st.habitConfig && Array.isArray(st.habitConfig.customHabits))
    ? st.habitConfig.customHabits
    : (typeof getCustomHabits === 'function' ? getCustomHabits(false) : []);
  const c = customList.find(h => h && h.id === habitId);
  if (c) return { id: c.id, name: c.name, icon: c.icon || 'star', kind: 'custom', type: c.type === 'avoid' ? 'avoid' : 'positive', habit: c };
  return null;
}

function hiGetLink(habitId, targetState) {
  const st = targetState || (typeof state !== 'undefined' ? state : null);
  if (!st || !habitId) return null;
  const cfg = st.habitConfig;
  if (!cfg || typeof cfg !== 'object') return null;
  if (cfg.routineLinks && Object.prototype.hasOwnProperty.call(cfg.routineLinks, habitId)) {
    return hiNormalizeLink(cfg.routineLinks[habitId]);
  }
  const custom = Array.isArray(cfg.customHabits) ? cfg.customHabits.find(h => h && h.id === habitId) : null;
  if (custom && custom.inventoryLink) return hiNormalizeLink(custom.inventoryLink);
  return null;
}

function hiAllLinks(targetState) {
  const st = targetState || (typeof state !== 'undefined' ? state : null);
  const out = [];
  if (!st || !st.habitConfig) return out;
  const rl = st.habitConfig.routineLinks || {};
  Object.keys(rl).forEach(hid => {
    const link = hiNormalizeLink(rl[hid]);
    if (link && link.itemId) out.push({ habitId: hid, link, meta: hiHabitMeta(hid, st) });
  });
  (st.habitConfig.customHabits || []).forEach(h => {
    if (!h || !h.id || !h.inventoryLink) return;
    const link = hiNormalizeLink(h.inventoryLink);
    if (link && link.itemId) out.push({ habitId: h.id, link, meta: hiHabitMeta(h.id, st) });
  });
  return out;
}

function hiSetLink(habitId, rawLink, { save = true, renderUi = true } = {}) {
  const meta = hiHabitMeta(habitId);
  if (!meta) return null;
  const cfg = typeof getHabitConfig === 'function' ? getHabitConfig() : state.habitConfig;
  if (!cfg.routineLinks || typeof cfg.routineLinks !== 'object') cfg.routineLinks = {};
  const it = rawLink && rawLink.itemId && state.inventory ? state.inventory[rawLink.itemId] : null;
  const norm = hiNormalizeLink({
    ...(rawLink || {}),
    locationOrCategory: (rawLink && rawLink.locationOrCategory) || (it ? hiItemLocationOrCategory(it) : ''),
    disabledByUser: false,
    autoSeeded: false,
    updatedAt: new Date().toISOString()
  });
  if (meta.kind === 'builtin') {
    if (norm && norm.itemId) cfg.routineLinks[habitId] = norm;
    else cfg.routineLinks[habitId] = { itemId: '', locationOrCategory: '', quantityPerCheckin: 1, enabled: false, lowStockThreshold: null, disabledByUser: true, updatedAt: new Date().toISOString() };
  } else if (meta.habit) {
    if (norm && norm.itemId) meta.habit.inventoryLink = norm;
    else delete meta.habit.inventoryLink;
  }
  if (save && typeof saveState === 'function') saveState();
  if (renderUi && typeof render === 'function') render();
  return norm;
}

function hiRemoveLink(habitId, { save = true, renderUi = true } = {}) {
  const meta = hiHabitMeta(habitId);
  if (!meta) return;
  const cfg = typeof getHabitConfig === 'function' ? getHabitConfig() : state.habitConfig;
  if (!cfg.routineLinks || typeof cfg.routineLinks !== 'object') cfg.routineLinks = {};
  if (meta.kind === 'builtin') {
    // Marker bewahrt den Nutzerwunsch, damit die Sertralin-Migration nicht erneut automatisch verknüpft
    cfg.routineLinks[habitId] = {
      itemId: '',
      locationOrCategory: '',
      quantityPerCheckin: 1,
      enabled: false,
      lowStockThreshold: null,
      disabledByUser: true,
      updatedAt: new Date().toISOString()
    };
  } else if (meta.habit) {
    delete meta.habit.inventoryLink;
  }
  if (save && typeof saveState === 'function') saveState();
  if (renderUi && typeof render === 'function') render();
}

// ---------- Initiales Default-/Migrations-Mapping für Sertralin ----------
function hiFindSertralineItem(targetState) {
  const st = targetState || (typeof state !== 'undefined' ? state : null);
  const inv = (st && st.inventory) || {};
  const active = Object.values(inv).filter(it => it && it.foodId && (typeof invIsActiveItem !== 'function' || invIsActiveItem(it)));
  const matchesSertraline = it => {
    const name = String(it.name || '');
    const ing = String(it.active_ingredient || '');
    return /sertralin/i.test(name) || /sertralin/i.test(ing);
  };
  // 1. Priorität: explizit in Hausapotheke / Medikament
  const inHausapotheke = active.find(it =>
    matchesSertraline(it) && (
      it.storage_location === 'Hausapotheke' ||
      it.type === 'medication' ||
      (typeof phIsMedication === 'function' && phIsMedication(it))
    )
  );
  if (inHausapotheke) return inHausapotheke;
  // 2. Priorität: Kategorie Medikamente / Supplements (ohne Lebensmittel-Kollision)
  const inMedCat = active.find(it =>
    matchesSertraline(it) && (it.category === 'Medikamente / Supplements' || it.type === 'supplement')
  );
  return inMedCat || null;
}

/**
 * Konfigurierbares Initial-/Migrations-Mapping:
 * Verknüpft das Built-in-Habit „Sertralin“ einmalig mit dem gefundenen Sertralin-Artikel
 * in der Hausapotheke, sofern noch keine Verknüpfung gesetzt und nicht explizit deaktiviert.
 */
function hiMigrateSertralineDefault(targetState) {
  const st = targetState || (typeof state !== 'undefined' ? state : null);
  if (!st || typeof st !== 'object') return false;
  hiEnsureState(st);
  if (!st.habitConfig || typeof st.habitConfig !== 'object') return false;
  if (!st.habitConfig.routineLinks || typeof st.habitConfig.routineLinks !== 'object') {
    st.habitConfig.routineLinks = {};
  }
  const existing = hiNormalizeLink(st.habitConfig.routineLinks.sertraline);
  if (existing && (existing.itemId || existing.disabledByUser)) return false;
  const item = hiFindSertralineItem(st);
  if (!item) return false;
  const dose = typeof phDefaultDose === 'function' ? phDefaultDose(item) : 1;
  const itemMin = typeof phMinStock === 'function' ? phMinStock(item) : (Number(item.minThresholdGrams) || 0);
  st.habitConfig.routineLinks.sertraline = {
    itemId: item.foodId,
    locationOrCategory: (typeof phStorageLocation === 'function' ? phStorageLocation(item) : '') || item.storage_location || 'Hausapotheke',
    quantityPerCheckin: dose > 0 ? dose : 1,
    enabled: true,
    lowStockThreshold: itemMin > 0 ? itemMin : Math.max(HI_PHARMACY_DEFAULT_DAYS, Math.round((dose || 1) * HI_PHARMACY_DEFAULT_DAYS)),
    autoSeeded: true,
    updatedAt: new Date().toISOString()
  };
  return true;
}

// ---------- Low-Stock-Auswertung & Reichweite ----------
function hiEvaluateLowStock(it, link) {
  if (!it) return { isLow: true, isEmpty: true, threshold: 0, stock: 0, daysLeft: 0, qtyPerCheckin: 0, reason: 'missing' };
  const stock = Math.max(0, Number(it.currentGrams) || 0);
  const qty = link && Number(link.quantityPerCheckin) > 0
    ? Number(link.quantityPerCheckin)
    : (typeof phDefaultDose === 'function' ? phDefaultDose(it) : 1);
  const linkThr = link && Number(link.lowStockThreshold) > 0 ? Number(link.lowStockThreshold) : 0;
  const itemThr = typeof phMinStock === 'function' ? phMinStock(it) : (Number(it.minThresholdGrams) || 0);
  const isMed = typeof phIsMedication === 'function' ? phIsMedication(it) : (it.type === 'medication' || it.storage_location === 'Hausapotheke');
  // Priorität: Habit-Threshold -> Artikel-Threshold -> sinnvoller Hausapotheken-Default (7 Tage bei Medikation)
  let threshold = linkThr || itemThr;
  if (!(threshold > 0) && isMed && qty > 0) {
    threshold = Math.round(qty * HI_PHARMACY_DEFAULT_DAYS * 100) / 100;
  }
  const daysLeft = qty > 0 ? Math.floor(stock / qty) : null;
  const isEmpty = stock <= 0;
  const isLow = isEmpty || (threshold > 0 && stock <= threshold);
  return {
    isLow,
    isEmpty,
    threshold,
    stock,
    daysLeft,
    qtyPerCheckin: qty,
    unit: it.unit || 'Stk',
    location: hiItemLocationOrCategory(it)
  };
}

function hiEffectiveLowStockForItem(it, targetState) {
  if (!it || !it.foodId) return null;
  const links = hiAllLinks(targetState).filter(x => x.link.enabled && x.link.itemId === it.foodId);
  if (!links.length) return null;
  // Strengsten (höchsten) Schwellenwert bzw. kürzeste Reichweite über alle verknüpften Habits nehmen
  let worst = null;
  links.forEach(({ habitId, link, meta }) => {
    const ev = hiEvaluateLowStock(it, link);
    if (!worst || ev.isEmpty || (ev.isLow && !worst.isLow) || (ev.daysLeft !== null && (worst.daysLeft === null || ev.daysLeft < worst.daysLeft))) {
      worst = { ...ev, habitId, habitName: (meta && meta.name) || habitId, link };
    }
  });
  return worst;
}

// ---------- Audit-Log Abfragen & Idempotenz ----------
function hiActiveCheckinAudit(habitId, dateStr, targetState) {
  const st = targetState || (typeof state !== 'undefined' ? state : null);
  const list = (st && Array.isArray(st.habitInventoryAudit)) ? st.habitInventoryAudit : [];
  const reversedIds = new Set();
  const reversedKeys = new Set();
  list.forEach(a => {
    if (!a || a.reason !== 'uncheck') return;
    if (a.reversed_audit_id) reversedIds.add(a.reversed_audit_id);
    if (a.idempotency_key && a.idempotency_key.endsWith(':uncheck')) {
      reversedKeys.add(a.idempotency_key.slice(0, -8));
    }
  });
  return list.find(a =>
    a &&
    a.reason === 'checkin' &&
    a.habit_id === habitId &&
    a.entry_date === dateStr &&
    !reversedIds.has(a.id) &&
    !reversedKeys.has(a.idempotency_key)
  ) || null;
}

function hiNextCheckinIdempotencyKey(habitId, dateStr, itemId, targetState) {
  const st = targetState || (typeof state !== 'undefined' ? state : null);
  const list = (st && Array.isArray(st.habitInventoryAudit)) ? st.habitInventoryAudit : [];
  const base = `habit:${habitId}:${dateStr}:${itemId}:checkin`;
  const used = new Set(list.filter(a => a && a.idempotency_key).map(a => a.idempotency_key));
  if (!used.has(base)) return base;
  let seq = 2;
  while (used.has(`${base}:${seq}`)) seq++;
  return `${base}:${seq}`;
}

function hiAppendAudit(entry) {
  hiEnsureState();
  if (!entry || !entry.idempotency_key) return null;
  const dup = state.habitInventoryAudit.find(a => a && a.idempotency_key === entry.idempotency_key);
  if (dup) return dup;
  state.habitInventoryAudit.unshift(entry);
  if (state.habitInventoryAudit.length > HI_AUDIT_MAX_LOCAL) {
    state.habitInventoryAudit.length = HI_AUDIT_MAX_LOCAL;
  }
  return entry;
}

function hiHasLegacyHabitDoc(habitId, itemId, dateStr) {
  if (typeof invDocs !== 'function') return false;
  const docs = invDocs();
  return docs.some(d =>
    d &&
    d.movementType === 'GI_CONSUMPTION' &&
    !d.isReversed &&
    (
      d.referenceId === `habit_${habitId}_${itemId}_${dateStr}` ||
      (habitId === 'creatine' && d.referenceId === `supr_${dateStr}` && (d.items || []).some(l => l.foodId === itemId))
    )
  );
}

// ---------- Kern-Sync beim Abhaken / Uncheck ----------
function hiIsHabitChecked(habitId, dateStr) {
  const day = state && state.logs && state.logs[dateStr];
  if (!day) return false;
  const meta = hiHabitMeta(habitId);
  if (!meta) return false;
  if (meta.kind === 'builtin') {
    return !!(day.routines && day.routines[habitId] === true);
  }
  if (meta.type === 'avoid') return false;
  return !!(day.customHabits && day.customHabits[habitId] === true);
}

/**
 * Synchronisiert den Bestandsabgang bzw. die Rückbuchung für (habitId, dateStr).
 * Idempotent: Mehrfachaufrufe im selben Zustand sind strikte No-Ops.
 * Vor saveState() aufrufen (saveState() persistiert lokal und triggert Supabase-Audit-Sync).
 */
function hiSyncHabit(habitId, dateStr, opts = {}) {
  hiEnsureState();
  if (!habitId || !dateStr) return { ok: true, action: 'noop' };
  const done = typeof opts.done === 'boolean' ? opts.done : hiIsHabitChecked(habitId, dateStr);
  const meta = hiHabitMeta(habitId);
  const habitName = (meta && meta.name) || habitId;
  const activeAudit = hiActiveCheckinAudit(habitId, dateStr);

  // ---- Fall 1: Uncheck / Rücknahme ----
  if (!done) {
    if (!activeAudit) return { ok: true, action: 'noop' };
    const restoreQty = Math.abs(Number(activeAudit.delta_qty) || 0);
    const it = state.inventory && state.inventory[activeAudit.item_id];
    let revDocId = null;

    if (activeAudit.doc_id && typeof invReverseDocument === 'function') {
      const rev = invReverseDocument(activeAudit.doc_id, {
        save: false,
        label: `Storno Habit (${habitName}): ${activeAudit.item_name || activeAudit.item_id}`
      });
      if (rev && rev.ok) {
        revDocId = rev.doc ? rev.doc.docId : null;
      } else if (it && restoreQty > 0) {
        it.currentGrams = (Number(it.currentGrams) || 0) + restoreQty;
        it.lastUpdated = new Date().toISOString();
      }
    } else if (it && restoreQty > 0) {
      it.currentGrams = (Number(it.currentGrams) || 0) + restoreQty;
      it.lastUpdated = new Date().toISOString();
    }

    // Gekoppelten medLogs-Eintrag ebenfalls als storniert markieren
    if (Array.isArray(state.medLogs) && activeAudit.doc_id) {
      const ml = state.medLogs.find(l => l && l.docId === activeAudit.doc_id && !l.isReversed);
      if (ml) {
        ml.isReversed = true;
        ml.reversedAt = new Date().toISOString();
      }
    }
    if (it && typeof phSyncMaterialFields === 'function') phSyncMaterialFields(it);

    const stockAfter = it ? Math.max(0, Number(it.currentGrams) || 0) : null;
    const uncheckEntry = hiAppendAudit({
      id: 'hia_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      habit_id: habitId,
      habit_name: habitName,
      entry_date: dateStr,
      item_id: activeAudit.item_id,
      item_name: activeAudit.item_name || (it ? it.name : activeAudit.item_id),
      location_or_category: activeAudit.location_or_category || (it ? hiItemLocationOrCategory(it) : ''),
      delta_qty: restoreQty,
      requested_qty: restoreQty,
      stock_after: stockAfter,
      unit: activeAudit.unit || (it ? it.unit : 'Stk') || 'Stk',
      reason: 'uncheck',
      source: 'habit',
      doc_id: revDocId,
      reversed_audit_id: activeAudit.id,
      idempotency_key: `${activeAudit.idempotency_key}:uncheck`,
      created_at: new Date().toISOString(),
      synced_at: null
    });

    if (!opts.silent && typeof showToast === 'function') {
      showToast(typeof t === 'function' ? t('hi.undoToast', { habit: habitName, qty: `${hiFmtQty(restoreQty, uncheckEntry.unit)}`, name: uncheckEntry.item_name }) : `↺ ${habitName}: +${hiFmtQty(restoreQty, uncheckEntry.unit)} ${uncheckEntry.item_name} zurückgebucht`);
    }
    hiScheduleAuditSync(1500);
    return { ok: true, action: 'uncheck', audit: uncheckEntry, stockAfter };
  }

  // ---- Fall 2: Check-in ----
  const link = hiGetLink(habitId);
  if (!link || !link.enabled || !link.itemId) return { ok: true, action: 'noop' };

  // Idempotenz: bereits aktiv gebucht für dieses (habitId, dateStr) -> No-Op!
  if (activeAudit) return { ok: true, action: 'already_booked', audit: activeAudit };

  const qty = Number(link.quantityPerCheckin);
  if (!Number.isFinite(qty) || qty <= 0) {
    if (!opts.silent && typeof showToast === 'function') {
      showToast(typeof t === 'function' ? t('hi.qtyPositiveErr', { habit: habitName }) : `⚠️ ${habitName}: Abgangsmenge muss > 0 sein – bitte Verknüpfung prüfen.`);
    }
    return { ok: false, action: 'invalid_qty' };
  }

  const it = state && state.inventory ? state.inventory[link.itemId] : null;
  if (!it || (typeof invIsActiveItem === 'function' && !invIsActiveItem(it))) {
    const locTxt = link.locationOrCategory || (typeof t === 'function' ? t('hi.defaultLoc') : 'Lager');
    if (!opts.silent && typeof showToast === 'function') {
      showToast(typeof t === 'function' ? t('hi.itemNotFound', { habit: habitName, loc: locTxt }) : `⚠️ ${habitName}: Verknüpfter Artikel nicht in ${locTxt} gefunden – kein Abgang gebucht.`);
    }
    return { ok: false, action: 'missing_item' };
  }

  // Vermeide Doppelabzug, falls legacy nonfood.js / assets.js denselben Artikel für dieses Datum schon gebucht hat
  if (hiHasLegacyHabitDoc(habitId, it.foodId, dateStr)) {
    return { ok: true, action: 'legacy_already_booked' };
  }

  const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit || 'Stk');
  const locLabel = link.locationOrCategory || hiItemLocationOrCategory(it);
  const avail = Math.max(0, Number(it.currentGrams) || 0);

  if (avail <= 0) {
    const lowInfo = hiEvaluateLowStock(it, link);
    let addedShop = false;
    if (typeof phAddToShoppingList === 'function') {
      addedShop = phAddToShoppingList(it.foodId, { silent: true });
    }
    if (!opts.silent && typeof showToast === 'function') {
      showToast(typeof t === 'function' ? t('hi.itemEmpty', { name: it.name, unit: hiUnitLabel(u), loc: locLabel, shop: addedShop ? t('hi.addedShopSuffix') : '' }) : `⚠️ ${it.name} ist leer (0 ${hiUnitLabel(u)}) in ${locLabel} – kein Abgang gebucht${addedShop ? ' · 🛒 Auf Einkaufsliste' : ''}`);
    }
    return { ok: false, action: 'empty_stock', lowStock: lowInfo, addedShop };
  }

  const deduct = Math.round(Math.min(qty, avail) * 1000) / 1000;
  const shortfall = Math.round(Math.max(0, qty - deduct) * 1000) / 1000;
  const idempotencyKey = hiNextCheckinIdempotencyKey(habitId, dateStr, it.foodId);
  const isMed = typeof phIsMedication === 'function' && phIsMedication(it);
  const isPharm = typeof phIsPharmacyItem === 'function' && phIsPharmacyItem(it);
  const nowIso = new Date().toISOString();

  let docId = null;
  let bookedValue = 0;
  if (typeof postMaterialDocument === 'function') {
    const res = postMaterialDocument({
      movementType: 'GI_CONSUMPTION',
      postingDate: dateStr,
      referenceId: idempotencyKey,
      referenceLabel: `Habit (${habitName}): ${it.name}`,
      usage: isMed ? 'MEDICATION_INTAKE' : 'HABIT_CONSUMPTION',
      items: [{ foodId: it.foodId, foodName: it.name, unit: u, quantityGrams: -deduct }],
      save: false
    });
    if (!res || !res.ok) {
      const errMsg = (res && res.errors && res.errors[0]) || 'Buchung fehlgeschlagen';
      if (!opts.silent && typeof showToast === 'function') showToast(`⚠️ ${habitName}: ${errMsg}`);
      return { ok: false, action: 'doc_error', error: errMsg };
    }
    docId = res.doc ? res.doc.docId : null;
    const line = res.doc && Array.isArray(res.doc.items) ? res.doc.items[0] : null;
    bookedValue = line ? Math.abs(Number(line.totalValue) || 0) : 0;
  } else {
    it.currentGrams = Math.max(0, Math.round((avail - deduct) * 1000) / 1000);
    it.lastUpdated = nowIso;
  }

  if (typeof invMove === 'function') {
    invMove('out_consume', it.foodId, -deduct, -bookedValue, `Habit: ${habitName}`);
  }

  if (isPharm) {
    if (typeof phCleanIntDays === 'function' && phCleanIntDays(it.shelf_life_after_opening_days) && !it.opened_at) {
      it.opened_at = dateStr;
    }
    it.last_taken_at = nowIso;
    if (typeof phEnsureState === 'function') phEnsureState();
    if (Array.isArray(state.medLogs)) {
      state.medLogs.unshift({
        id: 'medh_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        foodId: it.foodId,
        name: it.name,
        type: typeof phItemType === 'function' ? phItemType(it) : 'medication',
        active_ingredient: it.active_ingredient || null,
        dosage_form: it.dosage_form || null,
        strength: it.strength || null,
        amount: deduct,
        unit: u,
        date: dateStr,
        timestamp: nowIso,
        mode: 'HOME',
        modeLabel: `Habit · ${habitName}`,
        docId,
        isReversed: false
      });
      if (state.medLogs.length > 500) state.medLogs.length = 500;
    }
  }
  it.lastUpdated = nowIso;
  if (typeof phSyncMaterialFields === 'function') phSyncMaterialFields(it);

  const stockAfter = Math.max(0, Number(it.currentGrams) || 0);
  const auditEntry = hiAppendAudit({
    id: 'hia_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    habit_id: habitId,
    habit_name: habitName,
    entry_date: dateStr,
    item_id: it.foodId,
    item_name: it.name,
    location_or_category: locLabel,
    delta_qty: -deduct,
    requested_qty: qty,
    stock_after: stockAfter,
    unit: u,
    reason: 'checkin',
    source: 'habit',
    doc_id: docId,
    reversed_audit_id: null,
    idempotency_key: idempotencyKey,
    created_at: nowIso,
    synced_at: null
  });

  const lowStock = hiEvaluateLowStock(it, link);
  let addedShop = false;
  if (lowStock.isLow && typeof phAddToShoppingList === 'function') {
    addedShop = phAddToShoppingList(it.foodId, { silent: true });
  }

  if (!opts.silent && typeof showToast === 'function') {
    if (shortfall > 0) {
      showToast(typeof t === 'function' ? t('hi.shortfallToast', { habit: habitName, deduct: hiFmtQty(deduct, u), qty: hiFmtQty(qty, u), name: it.name, shop: addedShop ? t('hi.addedShopSuffix') : '' }) : `⚠️ ${habitName}: nur ${hiFmtQty(deduct, u)} statt ${hiFmtQty(qty, u)} von ${it.name} verfügbar – Bestand jetzt leer${addedShop ? ' · 🛒 Auf Einkaufsliste' : ''}`);
    } else if (lowStock.isEmpty) {
      showToast(typeof t === 'function' ? t('hi.nowEmptyToast', { name: it.name, unit: hiUnitLabel(u), loc: locLabel, shop: addedShop ? t('hi.addedShopSuffix') : '' }) : `⚠️ ${it.name} jetzt leer (0 ${hiUnitLabel(u)}) in ${locLabel} – Nachkauf nötig${addedShop ? ' · 🛒 Auf Einkaufsliste' : ''}`);
    } else if (lowStock.isLow) {
      const daysTxt = lowStock.daysLeft !== null ? ` (~${lowStock.daysLeft} ${lowStock.daysLeft === 1 ? 'Tag' : 'Tage'})` : '';
      showToast(typeof t === 'function' ? t('hi.lowStockToast', { name: it.name, stock: hiFmtQty(stockAfter, u), days: daysTxt, loc: locLabel, shop: addedShop ? t('hi.addedShopSuffix') : '' }) : `⚠️ ${it.name} wird knapp: noch ${hiFmtQty(stockAfter, u)}${daysTxt} in ${locLabel}${addedShop ? ' · 🛒 Auf Einkaufsliste' : ''}`);
    } else {
      showToast(`✓ ${habitName}: −${hiFmtQty(deduct, u)} ${it.name} (Rest: ${hiFmtQty(stockAfter, u)})`);
    }
  }

  hiScheduleAuditSync(1500);
  return { ok: true, action: 'checkin', audit: auditEntry, stockAfter, shortfall, lowStock, addedShop };
}

/**
 * Manueller Ausgleichseintrag im Audit-Log (reason: 'adjust')
 */
function hiRecordAdjustAudit(habitId, itemId, deltaQty, note = '') {
  hiEnsureState();
  const delta = Number(deltaQty);
  if (!habitId || !itemId || !Number.isFinite(delta) || delta === 0) return null;
  const it = state.inventory && state.inventory[itemId];
  const meta = hiHabitMeta(habitId);
  const nowIso = new Date().toISOString();
  const entry = hiAppendAudit({
    id: 'hia_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    habit_id: habitId,
    habit_name: (meta && meta.name) || habitId,
    entry_date: typeof getTodayStr === 'function' ? getTodayStr() : nowIso.slice(0, 10),
    item_id: itemId,
    item_name: it ? it.name : itemId,
    location_or_category: it ? hiItemLocationOrCategory(it) : '',
    delta_qty: Math.round(delta * 1000) / 1000,
    requested_qty: Math.abs(Math.round(delta * 1000) / 1000),
    stock_after: it ? Math.max(0, Number(it.currentGrams) || 0) : null,
    unit: it ? (it.unit || 'Stk') : 'Stk',
    reason: 'adjust',
    source: 'habit',
    doc_id: null,
    reversed_audit_id: null,
    note: String(note || '').trim().slice(0, 120) || undefined,
    idempotency_key: `habit:${habitId}:${itemId}:adjust:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`,
    created_at: nowIso,
    synced_at: null
  });
  hiScheduleAuditSync(1500);
  return entry;
}

// ---------- Supabase Audit-Log Sync & Offline-Queue ----------
function hiUnsyncedAuditEntries() {
  hiEnsureState();
  return (state.habitInventoryAudit || []).filter(a => a && a.id && a.idempotency_key && !a.synced_at);
}

function hiScheduleAuditSync(delay = 2500) {
  if (typeof window === 'undefined') return;
  clearTimeout(hiAuditSyncTimer);
  hiAuditSyncTimer = setTimeout(() => { hiSyncAuditToSupabase({ silent: true }); }, delay);
}

async function hiSyncAuditToSupabase({ silent = false } = {}) {
  hiEnsureState();
  const pending = hiUnsyncedAuditEntries();
  if (!pending.length) {
    hiAuditSyncState = { ...hiAuditSyncState, status: 'ok', lastError: '' };
    return { ok: true, pushed: 0 };
  }
  if (typeof DemoStorage !== 'undefined' && DemoStorage.isActive()) {
    hiAuditSyncState = { status: 'idle', lastSyncedAt: hiAuditSyncState.lastSyncedAt, lastError: '' };
    return { ok: true, pushed: 0, demo: true };
  }
  if (typeof isAppOffline === 'function' && isAppOffline()) {
    hiAuditSyncState = { ...hiAuditSyncState, status: 'offline', lastError: '' };
    return { ok: false, reason: 'offline', pending: pending.length };
  }
  const cfg = typeof getSyncConfig === 'function' ? getSyncConfig() : null;
  if (!cfg || !cfg.url || !cfg.anonKey || !cfg.syncKey) {
    return { ok: false, reason: 'no_config', pending: pending.length };
  }
  if (hiAuditSyncInFlight) return { ok: false, reason: 'busy' };

  hiAuditSyncInFlight = true;
  hiAuditSyncState = { ...hiAuditSyncState, status: 'syncing', lastError: '' };
  try {
    const base = cfg.url.replace(/\/$/, '') + '/rest/v1/';
    const headers = typeof buildSyncHeaders === 'function'
      ? buildSyncHeaders(cfg, { 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' })
      : {
          apikey: cfg.anonKey,
          Authorization: `Bearer ${cfg.anonKey}`,
          'x-sync-key': cfg.syncKey,
          'Content-Type': 'application/json',
          Prefer: 'resolution=ignore-duplicates,return=minimal'
        };
    const fetchFn = typeof fetchSyncWithTimeout === 'function' ? fetchSyncWithTimeout : fetch;
    const rows = pending.map(a => ({
      sync_key: cfg.syncKey,
      id: a.id,
      habit_id: a.habit_id,
      habit_name: a.habit_name || null,
      entry_date: a.entry_date,
      item_id: a.item_id,
      item_name: a.item_name || null,
      location_or_category: a.location_or_category || null,
      delta_qty: Number(a.delta_qty) || 0,
      requested_qty: a.requested_qty != null ? Number(a.requested_qty) : null,
      stock_after: a.stock_after != null ? Number(a.stock_after) : null,
      unit: a.unit || 'Stk',
      reason: ['checkin', 'uncheck', 'adjust'].includes(a.reason) ? a.reason : 'checkin',
      source: a.source || 'habit',
      doc_id: a.doc_id || null,
      reversed_audit_id: a.reversed_audit_id || null,
      idempotency_key: a.idempotency_key,
      created_at: a.created_at || new Date().toISOString()
    }));

    const res = await fetchFn(`${base}${HI_AUDIT_TABLE}?on_conflict=sync_key,idempotency_key`, {
      method: 'POST',
      headers,
      body: JSON.stringify(rows)
    }, 20000);

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const code = String(errBody.code || '');
      const missing = res.status === 404 || code === 'PGRST205' || code === '42P01' || code === 'PGRST204' || code === '42703';
      hiAuditSyncState = {
        status: missing ? 'missing_table' : 'error',
        lastSyncedAt: hiAuditSyncState.lastSyncedAt,
        lastError: missing
          ? (typeof t === 'function' ? t('hi.auditTableMissing') : 'Tabelle habit_inventory_audit fehlt in Supabase (SQL-Migration ausführen)')
          : (errBody.message || `HTTP ${res.status}`)
      };
      if (!silent && typeof showToast === 'function') showToast(`Audit-Sync: ${hiAuditSyncState.lastError}`);
      return { ok: false, reason: missing ? 'missing_table' : 'http_error', error: hiAuditSyncState.lastError };
    }

    const syncedAt = new Date().toISOString();
    const syncedKeys = new Set(pending.map(a => a.idempotency_key));
    state.habitInventoryAudit.forEach(a => {
      if (a && syncedKeys.has(a.idempotency_key)) a.synced_at = syncedAt;
    });
    hiAuditSyncState = { status: 'ok', lastSyncedAt: syncedAt, lastError: '' };
    if (typeof persistStateLocal === 'function') { try { persistStateLocal(); } catch (e) {} }
    if (!silent && typeof showToast === 'function') showToast(typeof t === 'function' ? t('hi.auditSynced', { count: pending.length }) : `☁️ ${pending.length} Audit-Eintrag/-Einträge synchronisiert`);
    if (typeof render === 'function') render();
    return { ok: true, pushed: pending.length };
  } catch (err) {
    hiAuditSyncState = {
      status: 'offline',
      lastSyncedAt: hiAuditSyncState.lastSyncedAt,
      lastError: (err && err.message) || 'Netzwerkfehler'
    };
    return { ok: false, reason: 'network_error', error: hiAuditSyncState.lastError };
  } finally {
    hiAuditSyncInFlight = false;
  }
}

if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('online', () => hiScheduleAuditSync(2000));
}

// ---------- UI: Artikel-Auswahl & Filter ----------
function hiInventoryCandidates(locFilter = 'all') {
  const inv = (typeof state !== 'undefined' && state && state.inventory) || {};
  const list = Object.values(inv).filter(it => it && it.foodId && (typeof invIsActiveItem !== 'function' || invIsActiveItem(it)));
  const filtered = list.filter(it => {
    if (!locFilter || locFilter === 'all') return true;
    const type = typeof phItemType === 'function' ? phItemType(it) : (it.nonFood ? 'nonfood' : 'food');
    const loc = typeof phStorageLocation === 'function' ? phStorageLocation(it) : (it.storage_location || '');
    if (locFilter === 'Hausapotheke') return type === 'medication' && loc === 'Hausapotheke';
    if (locFilter === 'Reiseapotheke') return type === 'medication' && loc === 'Reiseapotheke';
    if (locFilter === 'Supplements') return type === 'supplement';
    if (locFilter === 'Non-Food') return type === 'nonfood';
    if (locFilter === 'Lebensmittel') return type === 'food';
    return true;
  });
  return filtered.sort((a, b) => {
    const rank = it => {
      const t = typeof phItemType === 'function' ? phItemType(it) : 'food';
      return t === 'medication' ? 0 : (t === 'supplement' ? 1 : (t === 'nonfood' ? 2 : 3));
    };
    return rank(a) - rank(b) || String(a.name || '').localeCompare(String(b.name || ''), 'de');
  });
}

function hiItemOptionsHtml(locFilter, selectedItemId = '') {
  const items = hiInventoryCandidates(locFilter);
  const esc = typeof escapeHtmlAttr === 'function' ? escapeHtmlAttr : (s => String(s == null ? '' : s));
  const opts = [`<option value="">${typeof t === 'function' ? t('hi.noItemLinkOpt') : '– keinen Artikel verknüpfen –'}</option>`];
  items.forEach(it => {
    const loc = hiItemLocationOrCategory(it);
    const stockTxt = hiFmtQty(it.currentGrams || 0, it.unit);
    opts.push(`<option value="${esc(it.foodId)}" ${it.foodId === selectedItemId ? 'selected' : ''}>${esc(it.name)} [${esc(loc)} · ${esc(stockTxt)}]</option>`);
  });
  return opts.join('');
}

// ---------- UI: Habit-Verknüpfung bearbeiten (Modal) ----------
function hiOpenLinkEditorModal(habitId) {
  if (typeof openModal !== 'function') return;
  const meta = hiHabitMeta(habitId);
  if (!meta) return;
  const esc = typeof escapeHtmlAttr === 'function' ? escapeHtmlAttr : (s => String(s == null ? '' : s));
  const cur = hiGetLink(habitId);
  const linkedItem = cur && cur.itemId && state.inventory ? state.inventory[cur.itemId] : null;
  hiEditorLocFilter = cur && cur.locationOrCategory && ['Hausapotheke', 'Reiseapotheke', 'Supplements'].includes(cur.locationOrCategory)
    ? cur.locationOrCategory
    : (habitId === 'sertraline' ? 'Hausapotheke' : 'all');
  const inp = 'mt-0.5 w-full px-2.5 py-2 rounded-xl bg-zinc-950 border border-border text-xs text-white focus:outline-none focus:border-violet-400';
  const showSertralineQuickAdd = habitId === 'sertraline' && !hiFindSertralineItem();

  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white inline-flex items-center gap-2">
            ${typeof uiIcon === 'function' ? uiIcon('link', 'w-4 h-4 text-violet-400') : '🔗'}
            <span>${typeof t === 'function' ? t('hi.modalTitle', { name: esc(meta.name) }) : `Lager-Verknüpfung: ${esc(meta.name)}`}</span>
          </h3>
          <p class="text-[11px] text-zinc-400 mt-0.5">${typeof t === 'function' ? t('hi.modalDesc') : 'Beim Abhaken wird die konfigurierte Menge automatisch abgebucht und beim Zurücknehmen sauber storniert.'}</p>
        </div>
        <button type="button" onclick="openHabitCustomizerModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      ${showSertralineQuickAdd ? `
        <div class="rounded-2xl bg-violet-500/10 border border-violet-500/35 p-3 space-y-2">
          <div class="text-xs font-semibold text-violet-200">${typeof t === 'function' ? t('hi.sertralineTitle') : 'Noch kein „Sertralin“ in der Hausapotheke gefunden'}</div>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('hi.sertralineDesc') : 'Lege Sertralin direkt in der Hausapotheke an, um es mit diesem Habit zu koppeln.'}</p>
          <button type="button" onclick="hiQuickCreateSertralineAndLink()" class="px-3 py-1.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-zinc-950 text-xs font-bold transition">+ Sertralin in Hausapotheke anlegen</button>
        </div>
      ` : ''}

      <div class="space-y-2.5">
        <label class="block text-[10px] text-zinc-400">Standort- / Kategorie-Filter
          <select id="hiEditLocFilter" onchange="hiRefreshEditorItems('${esc(habitId)}')" class="${inp}">
            <option value="all" ${hiEditorLocFilter === 'all' ? 'selected' : ''}>${typeof t === 'function' ? t('hi.allLocations') : 'Alle Lagerorte &amp; Kategorien'}</option>
            <option value="Hausapotheke" ${hiEditorLocFilter === 'Hausapotheke' ? 'selected' : ''}>Hausapotheke (Medikamente)</option>
            <option value="Reiseapotheke" ${hiEditorLocFilter === 'Reiseapotheke' ? 'selected' : ''}>Reiseapotheke</option>
            <option value="Supplements" ${hiEditorLocFilter === 'Supplements' ? 'selected' : ''}>Supplements</option>
            <option value="Non-Food" ${hiEditorLocFilter === 'Non-Food' ? 'selected' : ''}>Haushalt &amp; Non-Food</option>
            <option value="Lebensmittel" ${hiEditorLocFilter === 'Lebensmittel' ? 'selected' : ''}>Lebensmittel</option>
          </select>
        </label>

        <label class="block text-[10px] text-zinc-400">${typeof t === 'function' ? t('hi.linkedItemLabel') : 'Verknüpfter Artikel (per eindeutiger Artikel-ID)'}
          <select id="hiEditItemId" class="${inp}">
            ${hiItemOptionsHtml(hiEditorLocFilter, cur && cur.itemId ? cur.itemId : '')}
          </select>
        </label>

        <div class="grid grid-cols-2 gap-2">
          <label class="text-[10px] text-zinc-400">Abgangsmenge pro Check-in
            <input id="hiEditQty" type="text" inputmode="decimal" value="${cur && cur.quantityPerCheckin ? String(cur.quantityPerCheckin).replace('.', ',') : '1'}" placeholder="1" class="${inp}" />
          </label>
          <label class="text-[10px] text-zinc-400">Low-Stock-Schwelle (optional)
            <input id="hiEditThreshold" type="text" inputmode="decimal" value="${cur && cur.lowStockThreshold ? String(cur.lowStockThreshold).replace('.', ',') : ''}" placeholder="${linkedItem && typeof phMinStock === 'function' && phMinStock(linkedItem) > 0 ? `Artikel: ${phMinStock(linkedItem)}` : 'z. B. 7'}" class="${inp}" />
          </label>
        </div>

        <label class="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
          <input id="hiEditEnabled" type="checkbox" ${!cur || cur.enabled !== false ? 'checked' : ''} class="accent-violet-400" />
          <span>Automatischen Abgang beim Abhaken aktivieren</span>
        </label>
      </div>

      ${cur && cur.itemId && !linkedItem ? `
        <div class="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3 py-2 text-[11px] text-rose-200">
          ${typeof t === 'function' ? t('hi.missingLinkedWarn', { id: esc(cur.itemId) }) : `⚠️ Hinweis: Der zuvor verknüpfte Artikel (<code>${esc(cur.itemId)}</code>) existiert nicht mehr im Bestand. Bitte neu zuordnen oder Verknüpfung entfernen.`}
        </div>
      ` : ''}

      <div class="flex gap-2 pt-1">
        ${cur && cur.itemId ? `<button type="button" onclick="hiRemoveLinkFromModal('${esc(habitId)}')" class="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-semibold transition">Entfernen</button>` : ''}
        <button type="button" onclick="openHabitCustomizerModal()" class="flex-1 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-300 transition">${typeof t === 'function' ? t('hi.btnBack') : 'Zurück'}</button>
        <button type="button" onclick="hiSaveLinkFromModal('${esc(habitId)}')" class="flex-1 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-zinc-950 text-xs font-bold transition">${typeof t === 'function' ? t('hi.btnSave') : 'Speichern'}</button>
      </div>
    </div>
  `);
}

function hiRefreshEditorItems(habitId) {
  const locEl = document.getElementById('hiEditLocFilter');
  const selEl = document.getElementById('hiEditItemId');
  if (!locEl || !selEl) return;
  hiEditorLocFilter = locEl.value || 'all';
  const prevVal = selEl.value;
  selEl.innerHTML = hiItemOptionsHtml(hiEditorLocFilter, prevVal);
}

function hiQuickCreateSertralineAndLink() {
  if (typeof phOpenAddModal !== 'function') return;
  phOpenAddModal({
    type: 'medication',
    storage_location: 'Hausapotheke',
    name: 'Sertralin',
    active_ingredient: 'Sertralin',
    dosage_form: 'Tablette',
    strength: '50 mg',
    stock: 30,
    pack_size: 100,
    unit: 'Stk',
    default_dose: 1,
    min_stock: 7
  });
}

function hiSaveLinkFromModal(habitId) {
  const itemId = String(document.getElementById('hiEditItemId')?.value || '').trim();
  const qty = hiParsePosNum(document.getElementById('hiEditQty')?.value, null);
  const thr = hiParsePosNum(document.getElementById('hiEditThreshold')?.value, null);
  const enabled = document.getElementById('hiEditEnabled')?.checked !== false;
  if (!itemId) {
    hiRemoveLink(habitId, { save: true, renderUi: true });
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('hi.linkRemoved') : 'Verknüpfung entfernt');
    if (typeof openHabitCustomizerModal === 'function') openHabitCustomizerModal();
    return;
  }
  if (!qty || qty <= 0) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('hi.qtyRequired') : 'Bitte eine Abgangsmenge > 0 angeben.');
    return;
  }
  const it = state.inventory && state.inventory[itemId];
  hiSetLink(habitId, {
    itemId,
    locationOrCategory: it ? hiItemLocationOrCategory(it) : '',
    quantityPerCheckin: qty,
    enabled,
    lowStockThreshold: thr
  });
  if (typeof showToast === 'function') {
    showToast(typeof t === 'function' ? t('hi.linkSaved', { qty: hiFmtQty(qty, it ? it.unit : 'Stk'), name: it ? it.name : itemId }) : `✓ Verknüpfung gespeichert: −${hiFmtQty(qty, it ? it.unit : 'Stk')} ${it ? it.name : itemId}`);
  }
  if (typeof openHabitCustomizerModal === 'function') openHabitCustomizerModal();
}

function hiRemoveLinkFromModal(habitId) {
  hiRemoveLink(habitId);
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('hi.stockLinkRemoved') : 'Lager-Verknüpfung entfernt');
  if (typeof openHabitCustomizerModal === 'function') openHabitCustomizerModal();
}

// ---------- UI: Einbettung in openHabitCustomizerModal ----------
function hiLinkSummaryLine(habitId) {
  const esc = typeof escapeHtmlAttr === 'function' ? escapeHtmlAttr : (s => String(s == null ? '' : s));
  const link = hiGetLink(habitId);
  if (!link || !link.itemId) return '';
  const it = state.inventory && state.inventory[link.itemId];
  if (!it) {
    return `<span class="text-rose-300">⚠️ Artikel fehlt (${esc(link.itemId)})</span>`;
  }
  const loc = link.locationOrCategory || hiItemLocationOrCategory(it);
  const low = hiEvaluateLowStock(it, link);
  const paused = !link.enabled ? ' · pausiert' : '';
  const lowTxt = low.isEmpty ? ' · <span class="text-rose-300 font-semibold">Leer</span>' : (low.isLow ? ` · <span class="text-amber-300 font-semibold">Low (${hiFmtQty(low.stock, it.unit)})</span>` : '');
  return `<span class="text-violet-300">${esc(it.name)}</span> (−${esc(hiFmtQty(link.quantityPerCheckin, it.unit))} · ${esc(loc)}${paused})${lowTxt}`;
}

function hiCustomizerRoutineLinksHtml() {
  const esc = typeof escapeHtmlAttr === 'function' ? escapeHtmlAttr : (s => String(s == null ? '' : s));
  const builtins = typeof BUILTIN_ROUTINE_DEFS !== 'undefined' ? BUILTIN_ROUTINE_DEFS : [];
  const cfg = typeof getHabitConfig === 'function' ? getHabitConfig() : state.habitConfig;
  const rows = builtins.filter(r => cfg.routineItems[r.id] !== false).map(r => {
    const link = hiGetLink(r.id);
    const hasLink = !!(link && link.itemId);
    const summary = hiLinkSummaryLine(r.id);
    return `
      <div class="flex items-center justify-between gap-2 text-[11px] bg-zinc-950/70 border border-zinc-800/80 rounded-xl px-2.5 py-1.5">
        <div class="min-w-0">
          <div class="font-semibold text-zinc-200 truncate">${esc(r.name)}</div>
          <div class="text-[10px] text-zinc-400 truncate">${summary || (typeof t === 'function' ? t('hi.noStockLink') : 'Keine Lager-Verknüpfung')}</div>
        </div>
        <button type="button" onclick="hiOpenLinkEditorModal('${esc(r.id)}')"
          class="shrink-0 px-2.5 py-1 rounded-lg border text-[10px] font-semibold transition ${hasLink ? 'bg-violet-500/15 border-violet-500/40 text-violet-200 hover:bg-violet-500/25' : 'bg-zinc-900 border-border text-zinc-300 hover:text-white'}">
          ${hasLink ? (typeof t === 'function' ? t('hi.btnEditStock') : '✎ Lager') : (typeof t === 'function' ? t('hi.btnAddStock') : '+ Lager')}
        </button>
      </div>`;
  }).join('');
  if (!rows) return '';
  return `
    <div class="pt-2 border-t border-zinc-800 space-y-1.5">
      <div class="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">${typeof t === 'function' ? t('hi.sectionTitle') : 'Lager- &amp; Hausapotheken-Kopplung'}</div>
      ${rows}
    </div>`;
}

function hiNewHabitLinkFieldsHtml() {
  const inp = 'mt-0.5 w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-violet-400';
  return `
    <details class="rounded-xl bg-zinc-900/70 border border-border p-2.5">
      <summary class="text-[11px] font-medium text-zinc-300 cursor-pointer select-none">${typeof t === 'function' ? t('hi.linkSummary') : '🔗 Lager- / Hausapotheken-Artikel verknüpfen (optional)'}</summary>
      <div class="mt-2 space-y-2">
        <label class="block text-[10px] text-zinc-400">Standort-Filter
          <select id="custom-habit-inv-loc" onchange="hiRefreshNewHabitItems()" class="${inp}">
            <option value="all">${typeof t === 'function' ? t('hi.allLocsShort') : 'Alle Lagerorte'}</option>
            <option value="Hausapotheke">Hausapotheke (Medikamente)</option>
            <option value="Reiseapotheke">Reiseapotheke</option>
            <option value="Supplements">Supplements</option>
            <option value="Non-Food">Haushalt &amp; Non-Food</option>
            <option value="Lebensmittel">Lebensmittel</option>
          </select>
        </label>
        <label class="block text-[10px] text-zinc-400">Artikel
          <select id="custom-habit-inv-item" class="${inp}">
            ${hiItemOptionsHtml('all', '')}
          </select>
        </label>
        <div class="grid grid-cols-2 gap-2">
          <label class="text-[10px] text-zinc-400">Menge je Check-in
            <input id="custom-habit-inv-qty" type="text" inputmode="decimal" value="1" placeholder="1" class="${inp}" />
          </label>
          <label class="text-[10px] text-zinc-400">Low-Stock-Schwelle (opt.)
            <input id="custom-habit-inv-thr" type="text" inputmode="decimal" value="" placeholder="z. B. 7" class="${inp}" />
          </label>
        </div>
      </div>
    </details>`;
}

function hiRefreshNewHabitItems() {
  const locEl = document.getElementById('custom-habit-inv-loc');
  const selEl = document.getElementById('custom-habit-inv-item');
  if (!locEl || !selEl) return;
  selEl.innerHTML = hiItemOptionsHtml(locEl.value || 'all', selEl.value);
}

function hiReadNewHabitLinkFromForm() {
  const itemId = String(document.getElementById('custom-habit-inv-item')?.value || '').trim();
  if (!itemId) return null;
  const qty = hiParsePosNum(document.getElementById('custom-habit-inv-qty')?.value, 1);
  const thr = hiParsePosNum(document.getElementById('custom-habit-inv-thr')?.value, null);
  const it = state.inventory && state.inventory[itemId];
  return hiNormalizeLink({
    itemId,
    locationOrCategory: it ? hiItemLocationOrCategory(it) : '',
    quantityPerCheckin: qty,
    enabled: true,
    lowStockThreshold: thr,
    updatedAt: new Date().toISOString()
  });
}

// ---------- UI: Habit-Card Low-Stock-Badge ----------
function hiHabitCardBadgeHtml(habitId) {
  const link = hiGetLink(habitId);
  if (!link || !link.enabled || !link.itemId) return '';
  const esc = typeof escapeHtmlAttr === 'function' ? escapeHtmlAttr : (s => String(s == null ? '' : s));
  const it = state.inventory && state.inventory[link.itemId];
  if (!it || (typeof invIsActiveItem === 'function' && !invIsActiveItem(it))) {
    return '<div class="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[9px] font-semibold">⚠ Artikel fehlt</div>';
  }
  const ev = hiEvaluateLowStock(it, link);
  const daysTxt = ev.daysLeft !== null ? ` · ~${ev.daysLeft} T.` : '';
  if (ev.isEmpty) {
    return `<div class="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/45 text-rose-300 text-[9px] font-semibold">⚠ Leer (0 ${esc(hiUnitLabel(it.unit))})</div>`;
  }
  if (ev.isLow) {
    return `<div class="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/45 text-amber-200 text-[9px] font-semibold">⚠ ${esc(hiFmtQty(ev.stock, it.unit))}${esc(daysTxt)}</div>`;
  }
  return `<div class="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-zinc-950/70 border border-zinc-800 text-zinc-400 text-[9px]">${esc(hiFmtQty(ev.stock, it.unit))}${esc(daysTxt)}</div>`;
}

// ---------- UI: Kompakte Abgangs-Historie (Audit-Log) ----------
function hiAuditCardHtml({ itemId = '', habitId = '', limit = 8, title = 'Habit-Abgangs-Historie (Audit-Log)' } = {}) {
  hiEnsureState();
  const esc = typeof escapeHtmlAttr === 'function' ? escapeHtmlAttr : (s => String(s == null ? '' : s));
  let list = (state.habitInventoryAudit || []).filter(Boolean);
  if (itemId) list = list.filter(a => a.item_id === itemId);
  if (habitId) list = list.filter(a => a.habit_id === habitId);
  const linkedCount = hiAllLinks().filter(x => x.link.enabled).length;
  if (!list.length && !linkedCount && !itemId) return '';

  const shown = list.slice(0, limit);
  const unsynced = list.filter(a => !a.synced_at).length;
  const syncPill = unsynced > 0
    ? `<button type="button" onclick="event.stopPropagation(); hiSyncAuditToSupabase({ silent: false })" class="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-200 text-[10px] font-semibold hover:bg-amber-500/25 transition">${unsynced} lokal · Sync ↻</button>`
    : (list.length ? '<span class="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px]">☁️ Sync</span>' : '');

  const rowsHtml = shown.length ? shown.map(a => {
    const dt = a.created_at ? new Date(a.created_at) : null;
    const hm = dt && !isNaN(dt) ? `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}` : '';
    const dateLabel = typeof phFmtDateDe === 'function' ? phFmtDateDe(a.entry_date) : a.entry_date;
    const isUncheck = a.reason === 'uncheck';
    const isAdjust = a.reason === 'adjust';
    const badgeCls = isUncheck
      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
      : (isAdjust ? 'bg-sky-500/15 border-sky-500/35 text-sky-300' : 'bg-violet-500/15 border-violet-500/35 text-violet-300');
    const reasonLabel = isUncheck ? 'Storno' : (isAdjust ? 'Ausgleich' : 'Check-in');
    const sign = Number(a.delta_qty) > 0 ? '+' : '−';
    const qtyStr = `${sign}${hiFmtQty(Math.abs(Number(a.delta_qty) || 0), a.unit)}`;
    const restStr = a.stock_after != null ? `Rest: ${hiFmtQty(a.stock_after, a.unit)}` : '';
    return `
      <div class="flex items-center justify-between gap-2 text-[11px] rounded-xl bg-zinc-950/75 border border-zinc-800/80 px-2.5 py-1.5">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="px-1.5 py-0.5 rounded border text-[9px] font-semibold ${badgeCls}">${reasonLabel}</span>
            <span class="font-semibold text-white truncate">${esc(a.habit_name || a.habit_id)}</span>
            <span class="text-zinc-400 truncate">→ ${esc(a.item_name || a.item_id)}</span>
          </div>
          <div class="text-[10px] text-zinc-500 truncate mt-0.5">${esc(dateLabel)}${hm ? ` · ${hm}` : ''}${a.location_or_category ? ` · ${esc(a.location_or_category)}` : ''}${restStr ? ` · ${esc(restStr)}` : ''}</div>
        </div>
        <div class="text-right shrink-0">
          <div class="font-semibold ${isUncheck ? 'text-emerald-300' : 'text-zinc-100'}">${esc(qtyStr)}</div>
          <div class="text-[9px] ${a.synced_at ? 'text-emerald-400/80' : 'text-amber-300/90'}">${a.synced_at ? '☁️' : 'lokal'}</div>
        </div>
      </div>`;
  }).join('') : `<p class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('hi.auditEmpty') : 'Noch keine Lager-Abgänge aus Habits protokolliert.'}</p>`;

  return `
    <details class="group rounded-2xl bg-card border border-border overflow-hidden">
      <summary class="flex items-center justify-between gap-2 px-3.5 py-2.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden select-none">
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-xs font-semibold text-white truncate">${esc(title)} (${list.length})</span>
          ${syncPill}
        </div>
        <span class="text-zinc-500 transition-transform group-open:rotate-90">${typeof uiIcon === 'function' ? uiIcon('chevron', 'w-3.5 h-3.5') : '›'}</span>
      </summary>
      <div class="px-3 pb-3 pt-1.5 border-t border-border/60 space-y-1.5">
        ${hiAuditSyncState.status === 'missing_table' ? `<div class="rounded-xl bg-amber-500/10 border border-amber-500/35 px-2.5 py-1.5 text-[10px] text-amber-200">${esc(hiAuditSyncState.lastError)}</div>` : ''}
        ${rowsHtml}
      </div>
    </details>`;
}

// Initiale Migration beim App-Start (nach app.js & pharmacy.js geladen) + ausstehende Audit-Queue anstoßen
if (typeof state !== 'undefined' && state && typeof state === 'object') {
  try {
    hiEnsureState(state);
    if (hiMigrateSertralineDefault(state) && typeof persistStateLocal === 'function') {
      persistStateLocal();
    }
    if (hiUnsyncedAuditEntries().length) hiScheduleAuditSync(3000);
  } catch (e) {}
}
