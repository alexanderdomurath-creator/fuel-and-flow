// =====================================================================
// Hausapotheke & Medikamenten-Verwaltung (Erweiterung des Lager-/Vorratsmoduls)
// Wiederverwendet state.inventory, state.materials, postMaterialDocument,
// state.shoppingList und den IndexedDB-Foto-Speicher (collectPhotoLists).
// Alle neuen Felder auf Lagerartikeln sind optional/nullable (100 % abwärtskompatibel).
// =====================================================================

const PH_CATEGORY = 'Medikamente / Supplements';
const PH_LOCATIONS = ['Hausapotheke', 'Reiseapotheke'];
const PH_DOSAGE_FORMS = ['Tablette', 'Kapsel', 'Tropfen', 'Spray', 'Salbe', 'Pulver', 'Saft', 'Sonstiges'];
const PH_UNITS = ['Stk', 'ml', 'g', 'Tropfen', 'Hub', 'Tabs'];
const PH_EXPIRY_WARN_DAYS = 60;
const PH_EXPIRY_SOON_DAYS = 30;
const PH_MAX_PDF_BYTES = 1500000;

let phLocationFilter = 'all'; // 'all' | 'Hausapotheke' | 'Reiseapotheke'
let phDraftPhotos = [];

// ---------- Hilfsfunktionen & Klassifikation ----------
function phEnsureState(targetState) {
  const st = targetState || (typeof state !== 'undefined' ? state : null);
  if (!st || typeof st !== 'object') return;
  if (!Array.isArray(st.medLogs)) st.medLogs = [];
}

function phTodayStr() {
  if (typeof getTodayStr === 'function') return getTodayStr();
  return new Date().toISOString().slice(0, 10);
}

function phCleanStr(v, maxLen = 120) {
  const s = String(v == null ? '' : v).trim();
  return s ? s.slice(0, maxLen) : null;
}

function phCleanDate(v) {
  const s = String(v == null ? '' : v).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

function phCleanPosNum(v, decimals = 2) {
  if (v === null || v === undefined || v === '') return null;
  const n = parseFloat(String(v).replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return null;
  const f = Math.pow(10, decimals);
  return Math.round(n * f) / f;
}

function phCleanIntDays(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Math.round(parseFloat(String(v).replace(',', '.')));
  return Number.isFinite(n) && n > 0 ? Math.min(3650, n) : null;
}

function phCleanUrl(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return s.slice(0, 500);
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(s)) return ('https://' + s).slice(0, 500);
  return null;
}

function phItemType(it, mat) {
  const t = (it && it.type) || (mat && mat.storageType) || '';
  if (t === 'medication') return 'medication';
  if (t === 'supplement') return 'supplement';
  if (it && (it.supplement === true || it.sportDose)) return 'supplement';
  if (it && (it.storage_location === 'Hausapotheke' || it.storage_location === 'Reiseapotheke')) return 'medication';
  if (mat && (mat.storage_location === 'Hausapotheke' || mat.storage_location === 'Reiseapotheke')) return 'medication';
  if ((it && it.nonFood) || (mat && mat.nonFood)) return 'nonfood';
  return 'food';
}

function phIsMedication(it, mat) {
  return phItemType(it, mat) === 'medication';
}

function phIsSupplement(it, mat) {
  return phItemType(it, mat) === 'supplement';
}

function phIsPharmacyItem(it, mat) {
  const t = phItemType(it, mat);
  return t === 'medication' || t === 'supplement';
}

function phStorageLocation(it, mat) {
  const loc = (it && it.storage_location) || (mat && mat.storage_location) || '';
  if (loc) return String(loc);
  return phIsMedication(it, mat) ? 'Hausapotheke' : '';
}

function phMinStock(it) {
  if (!it) return 0;
  const ms = Number(it.min_stock);
  if (Number.isFinite(ms) && ms > 0) return ms;
  const mt = Number(it.minThresholdGrams);
  return Number.isFinite(mt) && mt > 0 ? mt : 0;
}

function phNeedsReorder(it) {
  if (!it) return false;
  const stock = Number(it.currentGrams) || 0;
  const min = phMinStock(it);
  if (min > 0 && stock < min) return true;
  if (typeof hiEffectiveLowStockForItem === 'function') {
    const ev = hiEffectiveLowStockForItem(it);
    if (ev && ev.isLow) return true;
  }
  return false;
}

function phDefaultDose(it) {
  if (!it) return 1;
  if (Number(it.default_dose) > 0) return Number(it.default_dose);
  if (it.sportDose && Number(it.sportDose.grams) > 0) return Number(it.sportDose.grams);
  if (Number(it.defaultServingSize) > 0) return Number(it.defaultServingSize);
  return 1;
}

function phUnitLabel(u) {
  const norm = typeof invNormUnit === 'function' ? invNormUnit(u) : (u || 'Stk');
  if (norm === 'Stk') return 'Stk.';
  return norm;
}

function phFmtQty(amount, unit) {
  const n = typeof invRound === 'function' ? invRound(Number(amount) || 0, 2) : Math.round((Number(amount) || 0) * 100) / 100;
  const u = typeof invNormUnit === 'function' ? invNormUnit(unit) : (unit || 'Stk');
  if (u === 'Stk' || u === 'Tropfen' || u === 'Hub' || u === 'Tabs') {
    return `${n.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 1 })} ${phUnitLabel(u)}`;
  }
  return typeof invFmtGrams === 'function' ? invFmtGrams(n, u) : `${n} ${u}`;
}

function phFmtDateDe(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
}

// ---------- Haltbarkeits- & Anbruch-Logik ----------
function phAddDays(dateStr, days) {
  if (!phCleanDate(dateStr) || !Number.isFinite(Number(days))) return null;
  const dt = new Date(dateStr + 'T12:00:00Z');
  dt.setUTCDate(dt.getUTCDate() + Math.round(Number(days)));
  return dt.toISOString().slice(0, 10);
}

function phDaysBetween(fromDateStr, toDateStr) {
  if (!phCleanDate(fromDateStr) || !phCleanDate(toDateStr)) return null;
  const a = Date.parse(fromDateStr + 'T12:00:00Z');
  const b = Date.parse(toDateStr + 'T12:00:00Z');
  return Math.round((b - a) / 86400000);
}

/**
 * Berechnet den effektiven Ablaufstatus aus MHD (`expiry_date`) und Anbruchfrist
 * (`opened_at + shelf_life_after_opening_days`). Die strengere (frühere) Frist gewinnt.
 */
function phExpiryStatus(it, todayStr) {
  const empty = { status: 'none', daysLeft: null, effectiveDate: null, reason: null, label: '', shortLabel: '', expiryDate: null, openedUntil: null };
  if (!it) return empty;
  const today = phCleanDate(todayStr) || phTodayStr();
  const expDate = phCleanDate(it.expiry_date);
  const openedAt = phCleanDate(it.opened_at);
  const openDays = phCleanIntDays(it.shelf_life_after_opening_days);
  const openedUntil = (openedAt && openDays) ? phAddDays(openedAt, openDays) : null;

  const expDiff = expDate ? phDaysBetween(today, expDate) : null;
  const openDiff = openedUntil ? phDaysBetween(today, openedUntil) : null;

  if (expDiff === null && openDiff === null) return empty;

  let daysLeft = null;
  let effectiveDate = null;
  let reason = null;
  if (expDiff !== null && (openDiff === null || expDiff <= openDiff)) {
    daysLeft = expDiff;
    effectiveDate = expDate;
    reason = 'expiry';
  } else {
    daysLeft = openDiff;
    effectiveDate = openedUntil;
    reason = 'opened';
  }

  const reasonPrefix = reason === 'opened' ? 'Anbruch' : 'MHD';
  if (daysLeft < 0) {
    return {
      status: 'expired',
      daysLeft,
      effectiveDate,
      reason,
      label: `Abgelaufen (${reasonPrefix} ${phFmtDateDe(effectiveDate)})`,
      shortLabel: reason === 'opened' ? 'Anbruch abgelaufen' : 'Abgelaufen',
      expiryDate: expDate,
      openedUntil
    };
  }
  if (daysLeft === 0) {
    return {
      status: 'expired',
      daysLeft: 0,
      effectiveDate,
      reason,
      label: typeof t === 'function' ? t('ph.expToday', { prefix: reasonPrefix }) : `Läuft heute ab (${reasonPrefix})`,
      shortLabel: typeof t === 'function' ? t('ph.expTodayShort') : 'Läuft heute ab',
      expiryDate: expDate,
      openedUntil
    };
  }
  if (daysLeft <= PH_EXPIRY_SOON_DAYS) {
    return {
      status: 'soon',
      daysLeft,
      effectiveDate,
      reason,
      label: typeof t === 'function' ? t('ph.expSoon', { prefix: reasonPrefix, days: daysLeft, date: phFmtDateDe(effectiveDate) }) : `Läuft bald ab · ${reasonPrefix} in ${daysLeft} T. (${phFmtDateDe(effectiveDate)})`,
      shortLabel: typeof t === 'function' ? t('ph.expSoonShort', { days: daysLeft }) : `Läuft bald ab (${daysLeft} T.)`,
      expiryDate: expDate,
      openedUntil
    };
  }
  if (daysLeft <= PH_EXPIRY_WARN_DAYS) {
    return {
      status: 'warn',
      daysLeft,
      effectiveDate,
      reason,
      label: typeof t === 'function' ? t('ph.expSoon', { prefix: reasonPrefix, days: daysLeft, date: phFmtDateDe(effectiveDate) }) : `Läuft bald ab · ${reasonPrefix} in ${daysLeft} T. (${phFmtDateDe(effectiveDate)})`,
      shortLabel: typeof t === 'function' ? t('ph.expSoonShort', { days: daysLeft }) : `Läuft bald ab (${daysLeft} T.)`,
      expiryDate: expDate,
      openedUntil
    };
  }
  return {
    status: 'ok',
    daysLeft,
    effectiveDate,
    reason,
    label: `Haltbar bis ${phFmtDateDe(effectiveDate)} (${reasonPrefix})`,
    shortLabel: `${reasonPrefix} ${phFmtDateDe(effectiveDate)}`,
    expiryDate: expDate,
    openedUntil
  };
}

function phExpiryBadgeHtml(it, compact = false) {
  const st = phExpiryStatus(it);
  if (st.status === 'none') return '';
  if (st.status === 'expired') {
    return `<span class="px-1.5 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/45 text-rose-300 text-[10px] font-semibold whitespace-nowrap" title="${invEsc(st.label)}">${invEsc(compact ? st.shortLabel : st.label)}</span>`;
  }
  if (st.status === 'soon') {
    return `<span class="px-1.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/45 text-amber-300 text-[10px] font-semibold whitespace-nowrap" title="${invEsc(st.label)}">${invEsc(compact ? st.shortLabel : st.label)}</span>`;
  }
  if (st.status === 'warn') {
    return `<span class="px-1.5 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/35 text-amber-200 text-[10px] font-medium whitespace-nowrap" title="${invEsc(st.label)}">${invEsc(compact ? st.shortLabel : st.label)}</span>`;
  }
  if (compact) return '';
  return `<span class="px-1.5 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[10px] whitespace-nowrap">${invEsc(st.shortLabel)}</span>`;
}

// ---------- Wirkstoff-Doppelkauf-Erkennung ----------
function phIngredientTokens(raw) {
  const s = String(raw || '').trim();
  if (!s) return [];
  return s
    .split(/[/+,;&]+/)
    .map(part => typeof invNormalizeText === 'function' ? invNormalizeText(part) : part.toLowerCase().trim())
    .filter(tok => tok.length >= 3);
}

function phFindIngredientDuplicates(ingredient, excludeFoodId = '') {
  const targetTokens = phIngredientTokens(ingredient);
  if (!targetTokens.length) return [];
  const inv = (typeof state !== 'undefined' && state && state.inventory) || {};
  const hits = [];
  Object.values(inv).forEach(it => {
    if (!it || !it.foodId || it.foodId === excludeFoodId) return;
    if (typeof invIsActiveItem === 'function' && !invIsActiveItem(it)) return;
    const toks = phIngredientTokens(it.active_ingredient);
    if (!toks.length) return;
    const shared = targetTokens.filter(t => toks.some(x => x === t || (x.length >= 5 && t.length >= 5 && (x.includes(t) || t.includes(x)))));
    if (shared.length) hits.push({ item: it, shared });
  });
  return hits.sort((a, b) => (Number(b.item.currentGrams) || 0) - (Number(a.item.currentGrams) || 0));
}

function phAllDuplicateIngredientGroups() {
  const inv = (typeof state !== 'undefined' && state && state.inventory) || {};
  const byTok = new Map();
  Object.values(inv).forEach(it => {
    if (!it || !it.foodId || !phIsPharmacyItem(it)) return;
    if (typeof invIsActiveItem === 'function' && !invIsActiveItem(it)) return;
    if (!(Number(it.currentGrams) > 0)) return;
    phIngredientTokens(it.active_ingredient).forEach(tok => {
      if (!byTok.has(tok)) byTok.set(tok, { ingredient: it.active_ingredient, items: [] });
      const grp = byTok.get(tok);
      if (!grp.items.some(x => x.foodId === it.foodId)) grp.items.push(it);
    });
  });
  return [...byTok.values()].filter(g => g.items.length > 1);
}

// ---------- Materialstamm-Sync ----------
function phSyncMaterialFields(it) {
  if (!it || !it.foodId) return;
  const mat = typeof matForInvKey === 'function'
    ? matForInvKey(it.foodId, it.name, typeof invNormUnit === 'function' ? invNormUnit(it.unit) : it.unit)
    : ((state && Array.isArray(state.materials)) ? state.materials.find(m => m && (m.invKey === it.foodId || m.key === it.foodId)) : null);
  if (!mat) return;
  const setOrDel = (k, val) => {
    if (val === null || val === undefined || val === '' || val === false) delete mat[k];
    else mat[k] = val;
  };
  setOrDel('storageType', it.type || null);
  setOrDel('storage_location', it.storage_location || null);
  setOrDel('active_ingredient', it.active_ingredient || null);
  setOrDel('dosage_form', it.dosage_form || null);
  setOrDel('strength', it.strength || null);
  setOrDel('expiry_date', it.expiry_date || null);
  setOrDel('opened_at', it.opened_at || null);
  setOrDel('shelf_life_after_opening_days', it.shelf_life_after_opening_days || null);
  if (it.prescription_required === true) mat.prescription_required = true;
  else delete mat.prescription_required;
  setOrDel('pack_size', it.pack_size || null);
  setOrDel('min_stock', phMinStock(it) || null);
  setOrDel('default_dose', it.default_dose || null);
  setOrDel('leaflet_url', it.leaflet_url || null);
  mat.updatedAt = new Date().toISOString();
}

// ---------- Nachkauf-Flag & Einkaufsliste ----------
function phIsOnShoppingList(it) {
  if (!it || typeof state === 'undefined' || !Array.isArray(state.shoppingList)) return false;
  const norm = String(it.name || '').trim().toLowerCase();
  if (!norm) return false;
  return state.shoppingList.some(s => s && !s.checked && String(s.name || '').trim().toLowerCase() === norm);
}

function phAddToShoppingList(key, { silent = false } = {}) {
  const it = state && state.inventory && state.inventory[key];
  if (!it) return false;
  if (phIsOnShoppingList(it)) {
    if (!silent && typeof showToast === 'function') showToast(typeof t === 'function' ? t('ph.alreadyShop', { name: it.name }) : `🛒 ${it.name} steht bereits auf der Einkaufsliste`);
    return false;
  }
  const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit || 'Stk');
  const isDiscrete = (typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(u)) || u === 'Stk' || u === 'Tropfen' || u === 'Hub';
  const pack = Number(it.pack_size || it.defaultPackSize) || 0;
  const min = phMinStock(it);
  let qty;
  let shopUnit;
  if (isDiscrete || pack > 0) {
    // Bei Packungen / Stückartikeln 1 Packung bzw. benötigte Stückzahl auf die Einkaufsliste setzen
    shopUnit = 'Stk.';
    qty = pack > 0 ? 1 : Math.max(1, Math.round(min > 0 ? Math.max(1, min * 2 - Math.max(0, Number(it.currentGrams) || 0)) : 1));
  } else {
    shopUnit = 'g';
    qty = Math.max(1, Math.round(min > 0 ? Math.max(min, min * 2 - Math.max(0, Number(it.currentGrams) || 0)) : 100));
  }
  const label = phIsMedication(it) ? 'Hausapotheke: Nachkauf' : 'Supplements: Nachkauf';
  if (typeof mergeIngredientsIntoShoppingList === 'function') {
    mergeIngredientsIntoShoppingList([{ name: it.name, grams: qty, unit: shopUnit }], label);
  } else {
    if (!Array.isArray(state.shoppingList)) state.shoppingList = [];
    state.shoppingList.unshift({
      id: 'shop_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      name: it.name,
      grams: qty,
      unit: shopUnit,
      checked: false,
      source: label
    });
  }
  if (!silent && typeof showToast === 'function') showToast(typeof t === 'function' ? t('ph.addedShop', { name: it.name }) : `🛒 ${it.name} auf die Einkaufsliste gesetzt`);
  return true;
}

// ---------- 1-Tap „Eingenommen“ & Storno ----------
function phTakeDose(key, customAmount, opts = {}) {
  phEnsureState();
  const it = state && state.inventory && state.inventory[key];
  if (!it) return { ok: false, error: typeof t === 'function' ? t('ph.notFound') : 'Artikel nicht gefunden' };
  const dose = customAmount != null && Number(customAmount) > 0 ? Number(customAmount) : phDefaultDose(it);
  const avail = Math.max(0, Number(it.currentGrams) || 0);
  if (avail <= 0) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('ph.emptyFillFirst', { name: it.name }) : `${it.name} ist leer – Bestand zuerst auffüllen.`);
    return { ok: false, error: typeof t === 'function' ? t('ph.stockEmpty') : 'Bestand ist leer' };
  }

  const deduct = Math.min(dose, avail);
  const today = phCleanDate(opts.dateStr) || phTodayStr();
  const nowIso = new Date().toISOString();
  const logId = 'med_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit || 'Stk');
  const isMed = phIsMedication(it);
  // Standard-Logging-Modus ist immer 'HOME' (Privat), sofern Logging-Modi greifen
  const loggingMode = 'HOME';
  const modeLabel = typeof t === 'function' ? t('ph.modePrivate') : 'Privat';

  let docId = null;
  let bookedValue = 0;
  if (typeof postMaterialDocument === 'function') {
    const res = postMaterialDocument({
      movementType: 'GI_CONSUMPTION',
      postingDate: today,
      referenceId: logId,
      referenceLabel: `Eingenommen (${modeLabel}): ${it.name}`,
      usage: isMed ? 'MEDICATION_INTAKE' : 'SUPPLEMENT_INTAKE',
      items: [{ foodId: it.foodId, foodName: it.name, unit: u, quantityGrams: -deduct }],
      save: false
    });
    if (!res || !res.ok) {
      const msg = (res && res.errors && res.errors[0]) || 'Buchung fehlgeschlagen';
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('ph.notBooked', { err: msg }) : `Einnahme nicht gebucht: ${msg}`);
      return { ok: false, error: msg };
    }
    docId = res.doc ? res.doc.docId : null;
    const line = res.doc && Array.isArray(res.doc.items) ? res.doc.items[0] : null;
    bookedValue = line ? Math.abs(Number(line.totalValue) || 0) : 0;
  } else {
    it.currentGrams = Math.max(0, avail - deduct);
    it.lastUpdated = nowIso;
  }

  if (typeof invMove === 'function') {
    invMove('out_consume', it.foodId, -deduct, -bookedValue, `Eingenommen (${modeLabel})`);
  }

  let autoOpened = false;
  if (phCleanIntDays(it.shelf_life_after_opening_days) && !phCleanDate(it.opened_at)) {
    it.opened_at = today;
    autoOpened = true;
  }
  it.last_taken_at = nowIso;
  it.lastUpdated = nowIso;
  phSyncMaterialFields(it);

  const entry = {
    id: logId,
    foodId: it.foodId,
    name: it.name,
    type: phItemType(it),
    active_ingredient: it.active_ingredient || null,
    dosage_form: it.dosage_form || null,
    strength: it.strength || null,
    amount: deduct,
    unit: u,
    date: today,
    timestamp: nowIso,
    mode: loggingMode,
    modeLabel,
    docId,
    isReversed: false
  };
  state.medLogs.unshift(entry);
  if (state.medLogs.length > 500) state.medLogs.length = 500;

  let addedToShop = false;
  if (phNeedsReorder(it) && opts.autoShoppingList !== false) {
    addedToShop = phAddToShoppingList(it.foodId, { silent: true });
  }

  if (typeof saveState === 'function') saveState();
  if (typeof render === 'function') render();

  const rest = Math.max(0, Number(it.currentGrams) || 0);
  const parts = [`✓ ${phFmtQty(deduct, u)} ${it.name} eingenommen (${modeLabel})`];
  parts.push(rest <= 0 ? 'Bestand leer' : `Rest: ${phFmtQty(rest, u)}`);
  if (autoOpened) parts.push(typeof t === 'function' ? t('ph.openedTodayNote') : 'Anbruchdatum auf heute gesetzt');
  if (addedToShop) parts.push(typeof t === 'function' ? t('ph.addedShopNote') : '🛒 Auf Einkaufsliste (Nachkauf)');
  if (typeof showToast === 'function') showToast(parts.join(' · '));

  return { ok: true, entry, rest, addedToShop, autoOpened };
}

function phReverseIntake(logId) {
  phEnsureState();
  const entry = state.medLogs.find(l => l && l.id === logId);
  if (!entry || entry.isReversed) return { ok: false };
  if (entry.docId && typeof invReverseDocument === 'function') {
    const rev = invReverseDocument(entry.docId, { save: false, label: `Storno Einnahme: ${entry.name}` });
    if (!rev || !rev.ok) {
      if (typeof showToast === 'function') showToast(`Storno fehlgeschlagen: ${(rev && rev.errors && rev.errors[0]) || ''}`);
      return { ok: false };
    }
  } else {
    const it = state.inventory && state.inventory[entry.foodId];
    if (it) {
      it.currentGrams = (Number(it.currentGrams) || 0) + (Number(entry.amount) || 0);
      it.lastUpdated = new Date().toISOString();
    }
  }
  entry.isReversed = true;
  entry.reversedAt = new Date().toISOString();
  if (typeof saveState === 'function') saveState();
  if (typeof render === 'function') render();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('ph.revToast', { name: entry.name, qty: phFmtQty(entry.amount, entry.unit) }) : `↺ Einnahme von ${entry.name} storniert (+${phFmtQty(entry.amount, entry.unit)})`);
  return { ok: true };
}

// ---------- Stammdaten-Bearbeitung ----------
function phSetField(key, field, value) {
  const it = state && state.inventory && state.inventory[key];
  if (!it) return;
  const nowIso = new Date().toISOString();
  if (field === 'type') {
    if (value === 'medication') {
      it.type = 'medication';
      delete it.supplement;
      delete it.sportDose;
      if (!it.storage_location) it.storage_location = 'Hausapotheke';
      if (!it.category || it.category === 'Sonstiges' || it.category === 'Haushalt & Hygiene') it.category = PH_CATEGORY;
      if (it.nutr && (it.nutr.est || it.nutr.auto)) delete it.nutr;
    } else if (value === 'supplement') {
      it.type = 'supplement';
      it.supplement = true;
      if (!it.category || it.category === 'Sonstiges') it.category = PH_CATEGORY;
    } else {
      delete it.type;
      delete it.supplement;
      delete it.storage_location;
      if (it.category === PH_CATEGORY) delete it.category;
    }
  } else if (field === 'storage_location') {
    const loc = phCleanStr(value, 40);
    if (loc) it.storage_location = loc; else delete it.storage_location;
  } else if (field === 'active_ingredient') {
    const s = phCleanStr(value, 120);
    if (s) it.active_ingredient = s; else delete it.active_ingredient;
  } else if (field === 'dosage_form') {
    const s = phCleanStr(value, 40);
    if (s) it.dosage_form = s; else delete it.dosage_form;
  } else if (field === 'strength') {
    const s = phCleanStr(value, 50);
    if (s) it.strength = s; else delete it.strength;
  } else if (field === 'expiry_date') {
    const d = phCleanDate(value);
    if (d) it.expiry_date = d; else delete it.expiry_date;
  } else if (field === 'opened_at') {
    const d = phCleanDate(value);
    if (d) it.opened_at = d; else delete it.opened_at;
  } else if (field === 'shelf_life_after_opening_days') {
    const days = phCleanIntDays(value);
    if (days) it.shelf_life_after_opening_days = days; else delete it.shelf_life_after_opening_days;
  } else if (field === 'prescription_required') {
    if (value === true || value === 'true') it.prescription_required = true;
    else delete it.prescription_required;
  } else if (field === 'pack_size') {
    const n = phCleanPosNum(value, 2);
    if (n) { it.pack_size = n; it.defaultPackSize = n; }
    else { delete it.pack_size; }
  } else if (field === 'min_stock') {
    const n = phCleanPosNum(value, 2);
    if (n) { it.min_stock = n; it.minThresholdGrams = n; }
    else { delete it.min_stock; it.minThresholdGrams = 0; }
  } else if (field === 'default_dose') {
    const n = phCleanPosNum(value, 2);
    if (n) it.default_dose = n; else delete it.default_dose;
  } else if (field === 'leaflet_url') {
    const raw = String(value || '').trim();
    if (!raw) {
      delete it.leaflet_url;
    } else {
      const url = phCleanUrl(raw);
      if (url) it.leaflet_url = url;
      else if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('ph.invalidUrl') : 'Bitte gültige URL (https://…) angeben.');
    }
  }
  it.lastUpdated = nowIso;
  phSyncMaterialFields(it);
  if (typeof saveState === 'function') saveState();
  if (typeof render === 'function') render();
}

function phMarkOpenedToday(key) {
  phSetField(key, 'opened_at', phTodayStr());
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('ph.openedToast') : '✓ Anbruchdatum auf heute gesetzt');
}

// ---------- Verpackungsfoto / Beipackzettel-Anhänge (IndexedDB via collectPhotoLists) ----------
function phReadFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(fr.error || new Error(typeof t === 'function' ? t('ph.fileUnreadable') : 'Datei nicht lesbar'));
    fr.readAsDataURL(file);
  });
}

async function phProcessAttachmentFile(file) {
  let dataUrl, mime;
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    if (file.size > PH_MAX_PDF_BYTES) {
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('ph.pdfTooBig', { name: file.name, max: Math.round(PH_MAX_PDF_BYTES / 1000) }) : `PDF „${file.name}“ ist zu groß (max. ${Math.round(PH_MAX_PDF_BYTES / 1000)} KB).`);
      return null;
    }
    dataUrl = await phReadFileAsDataUrl(file);
    mime = 'application/pdf';
  } else if (typeof invCompressReceipt === 'function') {
    const img = await invCompressReceipt(file);
    mime = img.mimeType;
    dataUrl = `data:${img.mimeType};base64,${img.base64}`;
  } else {
    dataUrl = await phReadFileAsDataUrl(file);
    mime = file.type || 'image/jpeg';
  }
  return {
    id: 'phm_' + Date.now() + '_' + Math.floor(Math.random() * 100000),
    name: file.name || 'Foto',
    mime,
    dataUrl
  };
}

async function phHandleItemPhotoUpload(key, ev) {
  const it = state && state.inventory && state.inventory[key];
  const files = [...((ev && ev.target && ev.target.files) || [])];
  if (ev && ev.target) ev.target.value = '';
  if (!it || !files.length) return;
  if (!Array.isArray(it.photos)) it.photos = [];
  let added = 0;
  for (const file of files) {
    try {
      const att = await phProcessAttachmentFile(file);
      if (att) { it.photos.push(att); added++; }
    } catch (e) {
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('ph.fileFailed', { name: file.name }) : `„${file.name}“ konnte nicht verarbeitet werden.`);
    }
  }
  if (added > 0) {
    it.lastUpdated = new Date().toISOString();
    if (typeof saveState === 'function') saveState();
    if (typeof render === 'function') render();
    if (typeof showToast === 'function') showToast(`✓ ${added} Anhang gespeichert`);
  }
}

function phOpenItemPhoto(key, photoId) {
  const it = state && state.inventory && state.inventory[key];
  const p = it && Array.isArray(it.photos) ? it.photos.find(x => x && x.id === photoId) : null;
  if (!p || !p.dataUrl) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('ph.attLoading') : 'Anhang wird noch geladen …');
    return;
  }
  try {
    const [head, b64] = p.dataUrl.split(',');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const mime = p.mime || head.slice(5, head.indexOf(';'));
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('ph.attOpenErr') : 'Anhang konnte nicht geöffnet werden.');
  }
}

function phDeleteItemPhoto(key, photoId) {
  const it = state && state.inventory && state.inventory[key];
  if (!it || !Array.isArray(it.photos)) return;
  it.photos = it.photos.filter(p => p && p.id !== photoId);
  if (!it.photos.length) delete it.photos;
  it.lastUpdated = new Date().toISOString();
  if (typeof saveState === 'function') saveState();
  if (typeof render === 'function') render();
}

// ---------- Medikament / Supplement anlegen (Modal + programmatische API) ----------
function phCreateItem(data) {
  if (typeof invEnsureState === 'function') invEnsureState();
  phEnsureState();
  const name = phCleanStr(data && data.name, 100);
  if (!name) return { ok: false, error: typeof t === 'function' ? t('ph.nameRequired') : 'Bitte einen Namen angeben.' };

  const type = data.type === 'supplement' ? 'supplement' : 'medication';
  const unit = typeof invNormUnit === 'function' ? invNormUnit(data.unit || 'Stk') : (data.unit || 'Stk');
  const stock = Math.max(0, parseFloat(String(data.stock ?? data.currentGrams ?? 0).replace(',', '.')) || 0);
  const price = phCleanPosNum(data.price, 2) || 0;
  const slug = typeof invSlug === 'function' ? invSlug(name) : name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const existing = state.inventory[slug];
  const key = existing && !phIsPharmacyItem(existing) ? `${slug}-${type === 'medication' ? 'med' : 'supp'}` : slug;

  if (stock > 0 && typeof postMaterialDocument === 'function') {
    const res = postMaterialDocument({
      movementType: 'INV_ADJUSTMENT',
      referenceId: key,
      referenceLabel: `${type === 'medication' ? 'Hausapotheke' : 'Supplement'}: ${name}`,
      items: [{ foodId: key, foodName: name, unit, quantityGrams: stock, totalValue: price }],
      save: false
    });
    if (!res || !res.ok) return { ok: false, error: (res && res.errors && res.errors[0]) || 'Bestandsbuchung fehlgeschlagen' };
    if (typeof invMove === 'function') invMove('in_manual', key, stock, price, type === 'medication' ? 'Hausapotheke' : 'Supplement');
  } else if (!state.inventory[key]) {
    state.inventory[key] = {
      foodId: key,
      name,
      unit,
      currentGrams: stock,
      avgPricePer100g: stock > 0 && price > 0 ? (price / stock) * 100 : 0,
      totalValue: price,
      minThresholdGrams: 0,
      lastUpdated: new Date().toISOString()
    };
  }

  const it = state.inventory[key];
  it.name = name;
  it.unit = unit;
  it.type = type;
  if (type === 'supplement') it.supplement = true;
  else delete it.supplement;
  it.category = PH_CATEGORY;
  const loc = phCleanStr(data.storage_location, 40) || (type === 'medication' ? 'Hausapotheke' : null);
  if (loc) it.storage_location = loc; else delete it.storage_location;

  const activeIng = phCleanStr(data.active_ingredient, 120);
  if (activeIng) it.active_ingredient = activeIng;
  const form = phCleanStr(data.dosage_form, 40);
  if (form) it.dosage_form = form;
  const strength = phCleanStr(data.strength, 50);
  if (strength) it.strength = strength;
  const exp = phCleanDate(data.expiry_date);
  if (exp) it.expiry_date = exp;
  const opened = phCleanDate(data.opened_at);
  if (opened) it.opened_at = opened;
  const shelfDays = phCleanIntDays(data.shelf_life_after_opening_days);
  if (shelfDays) it.shelf_life_after_opening_days = shelfDays;
  if (data.prescription_required === true) it.prescription_required = true;
  else delete it.prescription_required;
  const pack = phCleanPosNum(data.pack_size, 2);
  if (pack) { it.pack_size = pack; it.defaultPackSize = pack; }
  const minS = phCleanPosNum(data.min_stock, 2);
  if (minS) { it.min_stock = minS; it.minThresholdGrams = minS; }
  const defDose = phCleanPosNum(data.default_dose, 2);
  if (defDose) it.default_dose = defDose;
  const leaflet = phCleanUrl(data.leaflet_url);
  if (leaflet) it.leaflet_url = leaflet;
  if (Array.isArray(data.photos) && data.photos.length) {
    it.photos = [...(Array.isArray(it.photos) ? it.photos : []), ...data.photos];
  }
  it.lastUpdated = new Date().toISOString();

  if (typeof resolveOrCreateMaterial === 'function') {
    try { resolveOrCreateMaterial({ name: it.name, unit: it.unit, invKey: key }); } catch (e) {}
  }
  phSyncMaterialFields(it);
  if (typeof hiMigrateSertralineDefault === 'function') hiMigrateSertralineDefault();

  if (phNeedsReorder(it) && data.autoShoppingList !== false) {
    phAddToShoppingList(key, { silent: true });
  }
  if (typeof saveState === 'function') saveState();
  return { ok: true, key, item: it };
}

function phOpenAddModal(prefill = {}) {
  if (typeof openModal !== 'function') return;
  const type = prefill.type === 'supplement' ? 'supplement' : 'medication';
  const loc = prefill.storage_location || (type === 'medication' ? 'Hausapotheke' : '');
  phDraftPhotos = [];
  const inp = 'mt-0.5 w-full px-2.5 py-2 rounded-xl bg-zinc-950 border border-border text-xs text-white focus:outline-none focus:border-violet-400';
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white inline-flex items-center gap-2">${typeof uiIcon === 'function' ? uiIcon('pill', 'w-4 h-4 text-violet-400') : ''}<span>${type === 'medication' ? 'Medikament anlegen' : 'Supplement anlegen'}</span></h3>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('ph.addSub') : 'Nutzt die bestehende Bestands-, Haltbarkeits- &amp; Einkaufslisten-Logik.'}</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <label class="text-[10px] text-zinc-400">Typ
          <select id="phAddType" onchange="phOnAddTypeChange()" class="${inp}">
            <option value="medication" ${type === 'medication' ? 'selected' : ''}>Medikament (Hausapotheke)</option>
            <option value="supplement" ${type === 'supplement' ? 'selected' : ''}>Supplement (Daily/Routine)</option>
          </select>
        </label>
        <label class="text-[10px] text-zinc-400">Lagerort
          <select id="phAddLoc" class="${inp}">
            <option value="Hausapotheke" ${loc === 'Hausapotheke' ? 'selected' : ''}>Hausapotheke</option>
            <option value="Reiseapotheke" ${loc === 'Reiseapotheke' ? 'selected' : ''}>Reiseapotheke</option>
            <option value="" ${!loc ? 'selected' : ''}>${typeof t === 'function' ? t('ph.locDefault') : 'Standard / Küche'}</option>
          </select>
        </label>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label class="text-[10px] text-zinc-400">Produktname *
          <input id="phAddName" type="text" value="${invEsc(prefill.name || '')}" placeholder="z. B. Ibuprofen akut 400" class="${inp}" />
        </label>
        <label class="text-[10px] text-zinc-400">Wirkstoff (Doppelkauf-Check)
          <input id="phAddIngredient" type="text" value="${invEsc(prefill.active_ingredient || '')}" placeholder="z. B. Ibuprofen, Paracetamol" oninput="phCheckAddDuplicate()" class="${inp}" />
        </label>
      </div>
      <div id="phAddDupWarn" class="hidden rounded-xl bg-amber-500/15 border border-amber-500/40 px-3 py-2 text-[11px] text-amber-200"></div>

      <div class="grid grid-cols-2 gap-2">
        <label class="text-[10px] text-zinc-400">Darreichungsform
          <select id="phAddForm" onchange="phOnAddFormChange()" class="${inp}">
            <option value="">– optional –</option>
            ${PH_DOSAGE_FORMS.map(f => `<option value="${f}" ${prefill.dosage_form === f ? 'selected' : ''}>${f}</option>`).join('')}
          </select>
        </label>
        <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('ph.strengthLabel') : 'Stärke / Dosierung'}
          <input id="phAddStrength" type="text" value="${invEsc(prefill.strength || '')}" placeholder="z. B. 400 mg, 1000 IE" class="${inp}" />
        </label>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <label class="text-[10px] text-zinc-400">Aktueller Bestand
          <input id="phAddStock" type="text" inputmode="decimal" value="${prefill.stock != null ? prefill.stock : '20'}" placeholder="20" class="${inp}" />
        </label>
        <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('ph.packSizeLabel') : 'Packungsgröße'}
          <input id="phAddPack" type="text" inputmode="decimal" value="${prefill.pack_size || ''}" placeholder="z. B. 20" class="${inp}" />
        </label>
        <label class="text-[10px] text-zinc-400">Einheit
          <select id="phAddUnit" class="${inp}">
            ${PH_UNITS.map(u => `<option value="${u}" ${(prefill.unit || 'Stk') === u ? 'selected' : ''}>${phUnitLabel(u)}</option>`).join('')}
          </select>
        </label>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <label class="text-[10px] text-zinc-400">Standarddosis
          <input id="phAddDose" type="text" inputmode="decimal" value="${prefill.default_dose || '1'}" placeholder="1" class="${inp}" />
        </label>
        <label class="text-[10px] text-zinc-400">Mindestbestand (Nachkauf)
          <input id="phAddMin" type="text" inputmode="decimal" value="${prefill.min_stock || ''}" placeholder="z. B. 5" class="${inp}" />
        </label>
        <label class="text-[10px] text-zinc-400">Preis (€, opt.)
          <input id="phAddPrice" type="text" inputmode="decimal" value="${prefill.price || ''}" placeholder="z. B. 6,50" class="${inp}" />
        </label>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <label class="text-[10px] text-zinc-400">MHD (Ablaufdatum)
          <input id="phAddExpiry" type="date" value="${invEsc(prefill.expiry_date || '')}" class="${inp}" />
        </label>
        <label class="text-[10px] text-zinc-400">Anbruchdatum
          <input id="phAddOpened" type="date" value="${invEsc(prefill.opened_at || '')}" class="${inp}" />
        </label>
        <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('ph.shelfAfterOpen') : 'Haltbar nach Anbruch (T.)'}
          <input id="phAddShelfDays" type="text" inputmode="numeric" value="${prefill.shelf_life_after_opening_days || ''}" placeholder="z. B. 30" class="${inp}" />
        </label>
      </div>

      <label class="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
        <input id="phAddRx" type="checkbox" ${prefill.prescription_required ? 'checked' : ''} class="accent-violet-400">
        <span>Verschreibungspflichtig (Rx)</span>
      </label>

      <details class="rounded-2xl bg-zinc-900/70 border border-border p-2.5">
        <summary class="text-[11px] text-zinc-300 cursor-pointer select-none">Beipackzettel / Verpackungsfoto (optional)</summary>
        <div class="mt-2 space-y-2">
          <label class="block text-[10px] text-zinc-400">${typeof t === 'function' ? t('ph.leafletLink') : 'Link zum Beipackzettel / Fachinfo'}
            <input id="phAddLeaflet" type="url" value="${invEsc(prefill.leaflet_url || '')}" placeholder="https://..." class="${inp}" />
          </label>
          <div class="space-y-1.5">
            ${typeof emberCaptureRenderBar === 'function' ? emberCaptureRenderBar({
              key: 'ph_draft_files',
              allowPdf: true,
              multiple: true,
              compact: true,
              ariaLabel: typeof t === 'function' ? t('ph.attachAria') : 'Foto oder PDF für Medikament anhängen',
              onFiles: (files, ev) => phHandleDraftFiles(ev)
            }) : `<label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] text-zinc-200 cursor-pointer transition">
              ${typeof uiIcon === 'function' ? uiIcon('camera', 'w-3.5 h-3.5') : ''}<span>${typeof t === 'function' ? t('ph.attachBtn') : 'Foto / PDF anhängen'}</span>
              <input type="file" accept="image/*,application/pdf,.pdf" multiple class="hidden" onchange="phHandleDraftFiles(event)" />
            </label>`}
            <span id="phDraftPhotoCount" class="block text-[11px] text-zinc-400"></span>
          </div>
        </div>
      </details>

      <div class="flex gap-2 pt-1">
        <button type="button" onclick="closeModal()" class="flex-1 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-300 transition">${typeof t === 'function' ? t('ph.cancel') : 'Abbrechen'}</button>
        <button type="button" onclick="phSubmitAddModal()" class="flex-1 py-2.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-zinc-950 text-xs font-bold transition">${typeof t === 'function' ? t('ph.save') : 'Speichern'}</button>
      </div>
    </div>`);
  phCheckAddDuplicate();
}

function phOnAddTypeChange() {
  const t = document.getElementById('phAddType')?.value;
  const loc = document.getElementById('phAddLoc');
  if (loc) loc.value = t === 'medication' ? 'Hausapotheke' : '';
}

function phOnAddFormChange() {
  const f = document.getElementById('phAddForm')?.value;
  const u = document.getElementById('phAddUnit');
  if (!u) return;
  if (f === 'Tablette' || f === 'Kapsel') u.value = 'Stk';
  else if (f === 'Tropfen') u.value = 'Tropfen';
  else if (f === 'Spray') u.value = 'ml';
  else if (f === 'Salbe') u.value = 'g';
  else if (f === 'Saft') u.value = 'ml';
}

function phCheckAddDuplicate() {
  const val = document.getElementById('phAddIngredient')?.value || '';
  const box = document.getElementById('phAddDupWarn');
  if (!box) return;
  const hits = phFindIngredientDuplicates(val);
  if (!hits.length) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  const summary = hits.slice(0, 3).map(h => {
    const loc = phStorageLocation(h.item);
    return `<b>${invEsc(h.item.name)}</b> (${phFmtQty(h.item.currentGrams, h.item.unit)}${loc ? `, ${invEsc(loc)}` : ''})`;
  }).join(', ');
  box.innerHTML = typeof t === 'function' ? t('ph.dupWarn', { summary }) : `⚠ Doppelkauf-Hinweis: Wirkstoff bereits im Bestand – ${summary}`;
  box.classList.remove('hidden');
}

async function phHandleDraftFiles(ev) {
  const files = [...((ev && ev.target && ev.target.files) || [])];
  if (ev && ev.target) ev.target.value = '';
  for (const file of files) {
    try {
      const att = await phProcessAttachmentFile(file);
      if (att) phDraftPhotos.push(att);
    } catch (e) {}
  }
  const el = document.getElementById('phDraftPhotoCount');
  if (el) el.textContent = phDraftPhotos.length ? `${phDraftPhotos.length} Datei(en) bereit` : '';
}

function phSubmitAddModal() {
  const v = id => document.getElementById(id)?.value || '';
  const res = phCreateItem({
    type: v('phAddType'),
    storage_location: v('phAddLoc'),
    name: v('phAddName'),
    active_ingredient: v('phAddIngredient'),
    dosage_form: v('phAddForm'),
    strength: v('phAddStrength'),
    stock: v('phAddStock'),
    pack_size: v('phAddPack'),
    unit: v('phAddUnit'),
    default_dose: v('phAddDose'),
    min_stock: v('phAddMin'),
    price: v('phAddPrice'),
    expiry_date: v('phAddExpiry'),
    opened_at: v('phAddOpened'),
    shelf_life_after_opening_days: v('phAddShelfDays'),
    prescription_required: document.getElementById('phAddRx')?.checked === true,
    leaflet_url: v('phAddLeaflet'),
    photos: phDraftPhotos
  });
  if (!res.ok) {
    if (typeof showToast === 'function') showToast(res.error);
    return;
  }
  phDraftPhotos = [];
  if (typeof closeModal === 'function') closeModal();
  if (typeof matDirFilter !== 'undefined') {
    matDirFilter = res.item.type === 'medication' ? 'pharmacy' : 'supplement';
  }
  if (typeof render === 'function') render();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('ph.createdToast', { name: res.item.name, loc: res.item.storage_location || t('hi.defaultLoc') }) : `✓ ${res.item.name} in ${res.item.storage_location || 'Lager'} angelegt`);
}

// ---------- Directory Header (Hausapotheke / Supplements) ----------
function phPharmacyStats() {
  const inv = Object.values((typeof state !== 'undefined' && state && state.inventory) || {})
    .filter(it => it && (typeof invIsActiveItem !== 'function' || invIsActiveItem(it)));
  const meds = inv.filter(it => phIsMedication(it));
  const supps = inv.filter(it => phIsSupplement(it));
  let expired = 0, soon = 0, reorder = 0;
  meds.forEach(it => {
    const st = phExpiryStatus(it);
    if (st.status === 'expired') expired++;
    else if (st.status === 'soon' || st.status === 'warn') soon++;
    if (phNeedsReorder(it)) reorder++;
  });
  return { meds: meds.length, supps: supps.length, expired, soon, reorder, alerts: expired + soon + reorder };
}

function phSetLocationFilter(loc) {
  phLocationFilter = loc || 'all';
  if (typeof render === 'function') render();
}

function phDirectoryHeaderHtml(filterMode) {
  phEnsureState();
  const isMedView = filterMode === 'pharmacy';
  const isSuppView = filterMode === 'supplement';
  if (!isMedView && !isSuppView) return '';

  const stats = phPharmacyStats();
  const dupes = isMedView ? phAllDuplicateIngredientGroups() : [];
  const recentLogs = (state.medLogs || [])
    .filter(l => l && !l.isReversed && (isMedView ? l.type === 'medication' : l.type === 'supplement'))
    .slice(0, 6);

  const locChip = (id, label) => `<button type="button" onclick="phSetLocationFilter('${id}')" class="px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${phLocationFilter === id ? 'bg-violet-500 text-zinc-950 border-violet-500' : 'bg-zinc-950 text-zinc-300 border-border hover:text-white'}">${label}</button>`;

  const warnPills = [
    stats.expired ? `<span class="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-semibold">${stats.expired} abgelaufen</span>` : '',
    stats.soon ? `<span class="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-semibold">${stats.soon} laufen bald ab</span>` : '',
    stats.reorder ? `<span class="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 text-[10px] font-semibold">${stats.reorder} Nachkauf</span>` : ''
  ].filter(Boolean).join('');

  const dupeHtml = dupes.length
    ? `<div class="rounded-xl bg-amber-500/10 border border-amber-500/35 px-3 py-2 text-[11px] text-amber-200">
        <b>Doppelbestand-Hinweis:</b> ${dupes.map(g => `${invEsc(g.ingredient)} (${g.items.map(x => invEsc(x.name)).join(' + ')})`).join(' · ')}
      </div>`
    : '';

  const logsHtml = recentLogs.length ? `
    <details class="rounded-xl bg-zinc-950/70 border border-border/80 px-3 py-2">
      <summary class="text-[11px] font-semibold text-zinc-300 cursor-pointer select-none">Letzte Einnahmen (${recentLogs.length})</summary>
      <div class="mt-2 space-y-1.5">
        ${recentLogs.map(l => {
          const dt = l.timestamp ? new Date(l.timestamp) : null;
          const timeStr = dt && !isNaN(dt) ? `${phFmtDateDe(l.date)} · ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}` : phFmtDateDe(l.date);
          return `
          <div class="flex items-center justify-between gap-2 text-[11px] border-t border-zinc-800/80 pt-1.5">
            <div class="min-w-0">
              <span class="font-semibold text-white">${invEsc(l.name)}</span>
              <span class="text-zinc-400"> · −${phFmtQty(l.amount, l.unit)} · ${invEsc(timeStr)}</span>
              <span class="ml-1 px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[9px]">${invEsc(l.modeLabel || (typeof t === 'function' ? t('ph.modePrivate') : 'Privat'))}</span>
            </div>
            <button type="button" onclick="phReverseIntake('${invEsc(l.id)}')" class="text-[10px] text-rose-300 hover:text-rose-200 underline shrink-0">↺ Storno</button>
          </div>`;
        }).join('')}
      </div>
    </details>` : '';

  return `
    <div class="rounded-2xl bg-card border border-violet-500/30 p-3 space-y-2.5">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="min-w-0">
          <div class="text-xs font-bold text-white inline-flex items-center gap-1.5">${typeof uiIcon === 'function' ? uiIcon('pill', 'w-4 h-4 text-violet-400') : ''}<span>${isMedView ? 'Hausapotheke &amp; Reiseapotheke' : 'Supplements &amp; Routine'}</span></div>
          <div class="text-[11px] text-zinc-400">${isMedView ? (typeof t === 'function' ? t('ph.subMedView') : 'Getrennt von Lebensmitteln · 1-Tap „Eingenommen“ bucht im Modus Privat') : (typeof t === 'function' ? t('ph.subSuppView') : 'Weiterhin nutzbar für Daily-Tracking &amp; Routine')}</div>
        </div>
        <button type="button" onclick="phOpenAddModal({ type: '${isMedView ? 'medication' : 'supplement'}' })"
          class="px-3 py-1.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-zinc-950 text-xs font-bold shrink-0 transition">+ ${isMedView ? 'Medikament' : 'Supplement'}</button>
      </div>
      ${isMedView ? `
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-1.5">
          ${locChip('all', typeof t === 'function' ? t('ph.all') : 'Alle')}${locChip('Hausapotheke', 'Hausapotheke')}${locChip('Reiseapotheke', 'Reiseapotheke')}
        </div>
        ${warnPills ? `<div class="flex items-center gap-1.5 flex-wrap">${warnPills}</div>` : ''}
      </div>` : ''}
      ${dupeHtml}
      ${logsHtml}
      ${isMedView && typeof hiAuditCardHtml === 'function' ? hiAuditCardHtml({ title: 'Habit-Abgangs-Historie (Audit-Log)', limit: 6 }) : ''}
    </div>`;
}

// ---------- Zeilen-Badges & 1-Tap-Button im Verzeichnis ----------
function phRowSublineHtml(it) {
  if (!it || !phIsPharmacyItem(it)) return '';
  const parts = [];
  if (it.active_ingredient) parts.push(invEsc(it.active_ingredient));
  if (it.strength) parts.push(invEsc(it.strength));
  if (it.dosage_form) parts.push(invEsc(it.dosage_form));
  const loc = phStorageLocation(it);
  if (loc === 'Reiseapotheke') parts.push('Reiseapotheke');
  return parts.join(' · ');
}

function phRowBadgesHtml(it) {
  if (!it) return '';
  const badges = [];
  if (phIsMedication(it)) {
    const loc = phStorageLocation(it);
    if (loc) badges.push(`<span class="px-1.5 py-0.5 rounded-md bg-violet-500/15 border border-violet-500/35 text-violet-300 text-[10px] font-semibold whitespace-nowrap">${invEsc(loc)}</span>`);
  } else if (phIsSupplement(it)) {
    badges.push('<span class="px-1.5 py-0.5 rounded-md bg-lime-500/15 border border-lime-500/35 text-lime-300 text-[10px] font-semibold whitespace-nowrap">Supplement</span>');
  }
  if (it.prescription_required) {
    badges.push('<span class="px-1.5 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/35 text-rose-300 text-[10px] font-semibold whitespace-nowrap">Rx</span>');
  }
  const expBadge = phExpiryBadgeHtml(it, true);
  if (expBadge) badges.push(expBadge);
  const hiLow = typeof hiEffectiveLowStockForItem === 'function' ? hiEffectiveLowStockForItem(it) : null;
  if (hiLow && hiLow.isEmpty) {
    badges.push('<span class="px-1.5 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/45 text-rose-200 text-[10px] font-semibold whitespace-nowrap">⚠ Leer (0)</span>');
  } else if (phNeedsReorder(it)) {
    const onList = phIsOnShoppingList(it);
    const daysHint = hiLow && hiLow.daysLeft !== null ? ` · ~${hiLow.daysLeft} T.` : '';
    badges.push(`<span class="px-1.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/45 text-amber-200 text-[10px] font-semibold whitespace-nowrap">${onList ? '🛒 Nachkauf' : 'Low-Stock'}${daysHint}</span>`);
  } else if (hiLow && hiLow.daysLeft !== null) {
    badges.push(`<span class="px-1.5 py-0.5 rounded-md bg-zinc-900 border border-border text-zinc-300 text-[10px] whitespace-nowrap">~${hiLow.daysLeft} T. (${invEsc(hiLow.habitName)})</span>`);
  }
  return badges.join('');
}

function phRowQuickTakeBtnHtml(it) {
  if (!it || !phIsPharmacyItem(it)) return '';
  const stock = Number(it.currentGrams) || 0;
  const dose = phDefaultDose(it);
  const key = typeof invEscJsArg === 'function' ? invEscJsArg(it.foodId) : invEsc(it.foodId);
  if (stock <= 0) {
    return `<button type="button" onclick="event.stopPropagation(); event.preventDefault(); phAddToShoppingList('${key}')"
      class="shrink-0 px-2 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-[11px] font-semibold text-cyan-300 transition">🛒 Nachkauf</button>`;
  }
  return `<button type="button" onclick="event.stopPropagation(); event.preventDefault(); phTakeDose('${key}')"
    title="${typeof t === 'function' ? t('ph.takeTitle', { dose: phFmtQty(dose, it.unit) }) : `1-Tap Einnahme (−${phFmtQty(dose, it.unit)}, Privat)`}"
    class="shrink-0 px-2.5 py-1 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/45 text-violet-200 text-[11px] font-semibold whitespace-nowrap transition">✓ Eingenommen</button>`;
}

// ---------- Artikelseite: Schnell-Leiste & Hausapotheken-Karte ----------
function phItemQuickBarHtml(it) {
  if (!it || !phIsPharmacyItem(it)) return '';
  const key = typeof invEscJsArg === 'function' ? invEscJsArg(it.foodId) : invEsc(it.foodId);
  const stock = Number(it.currentGrams) || 0;
  const dose = phDefaultDose(it);
  const exp = phExpiryStatus(it);
  const dupes = phFindIngredientDuplicates(it.active_ingredient, it.foodId);
  const hiLow = typeof hiEffectiveLowStockForItem === 'function' ? hiEffectiveLowStockForItem(it) : null;
  const reorder = phNeedsReorder(it);
  const onList = phIsOnShoppingList(it);

  const alerts = [];
  if (exp.status === 'expired' || exp.status === 'soon' || exp.status === 'warn') {
    const cls = exp.status === 'expired'
      ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
      : 'bg-amber-500/15 border-amber-500/40 text-amber-200';
    alerts.push(`<div class="rounded-xl border px-3 py-2 text-xs font-medium ${cls}">⚠ ${invEsc(exp.label)}</div>`);
  }
  if (dupes.length) {
    alerts.push(`<div class="rounded-xl bg-amber-500/10 border border-amber-500/35 px-3 py-2 text-[11px] text-amber-200">
      ⚠ Doppelkauf-Hinweis: Wirkstoff <b>${invEsc(it.active_ingredient)}</b> auch vorhanden in ${dupes.map(d => `${invEsc(d.item.name)} (${phFmtQty(d.item.currentGrams, d.item.unit)})`).join(', ')}
    </div>`);
  }
  if (reorder) {
    const effMin = (hiLow && hiLow.threshold > 0) ? hiLow.threshold : phMinStock(it);
    const daysHint = hiLow && hiLow.daysLeft !== null ? ` · Reichweite ca. <b>${hiLow.daysLeft} ${hiLow.daysLeft === 1 ? 'Tag' : 'Tage'}</b> (Habit: ${invEsc(hiLow.habitName)})` : '';
    const isZero = stock <= 0;
    const bannerCls = isZero ? 'bg-rose-500/15 border-rose-500/45 text-rose-200' : 'bg-amber-500/15 border-amber-500/40 text-amber-200';
    alerts.push(`<div class="rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs ${bannerCls}">
      <span>${isZero ? `⚠ Bestand leer (0 ${phUnitLabel(it.unit)})` : `⚠ Low-Stock: Bestand (${phFmtQty(stock, it.unit)}) ≤ Schwelle (${phFmtQty(effMin, it.unit)})`}${daysHint}</span>
      ${onList
        ? `<span class="shrink-0 text-[11px] font-semibold text-emerald-300">${typeof t === 'function' ? t('ph.onShopList') : '✓ Auf Einkaufsliste'}</span>`
        : `<button type="button" onclick="phAddToShoppingList('${key}')" class="shrink-0 px-2.5 py-1 rounded-lg bg-cyan-500 text-zinc-950 font-semibold text-[11px]">+ Einkaufsliste</button>`}
    </div>`);
  }

  return `
    <div class="space-y-2">
      ${alerts.join('')}
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" ${stock > 0 ? '' : 'disabled'} onclick="phTakeDose('${key}')"
          class="flex-1 min-w-[11rem] py-2.5 px-3.5 rounded-2xl bg-violet-500 hover:bg-violet-400 disabled:opacity-40 text-zinc-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition">
          ${typeof uiIcon === 'function' ? uiIcon('check', 'w-4 h-4') : '✓'}
          <span>${typeof t === 'function' ? t('ph.takenBtn', { dose: phFmtQty(dose, it.unit) }) : `Eingenommen (−${phFmtQty(dose, it.unit)} · Privat)`}</span>
        </button>
        ${!it.opened_at ? `<button type="button" onclick="phMarkOpenedToday('${key}')" class="py-2.5 px-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 transition">${typeof t === 'function' ? t('ph.openedTodayBtn') : 'Heute angebrochen'}</button>` : ''}
      </div>
    </div>`;
}

function phItemDetailCardHtml(it, card) {
  if (!it) return '';
  const key = typeof invEscJsArg === 'function' ? invEscJsArg(it.foodId) : invEsc(it.foodId);
  const type = phItemType(it);
  const inp = 'mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-violet-400';

  if (!phIsPharmacyItem(it)) {
    return card('Hausapotheke / Supplement', `
      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
        <span>${typeof t === 'function' ? t('ph.asMedToggle') : 'Diesen Artikel als Medikament (Hausapotheke) oder Supplement führen?'}</span>
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="phSetField('${key}', 'type', 'medication')" class="px-2.5 py-1 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-violet-300 font-semibold text-[11px] transition">Als Medikament</button>
          <button type="button" onclick="phSetField('${key}', 'type', 'supplement')" class="px-2.5 py-1 rounded-lg bg-lime-500/15 hover:bg-lime-500/25 border border-lime-500/35 text-lime-300 font-semibold text-[11px] transition">Als Supplement</button>
        </div>
      </div>`);
  }

  phEnsureState();
  const exp = phExpiryStatus(it);
  const photos = Array.isArray(it.photos) ? it.photos : [];
  const itemLogs = (state.medLogs || []).filter(l => l && l.foodId === it.foodId).slice(0, 8);

  const photosHtml = photos.length
    ? `<div class="flex flex-wrap gap-2">${photos.map(p => {
        const isPdf = p.mime === 'application/pdf';
        return `
        <div class="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px]">
          <button type="button" onclick="phOpenItemPhoto('${key}', '${invEsc(p.id)}')" class="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 max-w-[11rem] truncate">
            ${isPdf ? (typeof uiIcon === 'function' ? uiIcon('file', 'w-3.5 h-3.5') : '📄') : (p.dataUrl ? `<img src="${invEsc(p.dataUrl)}" alt="" class="w-5 h-5 rounded object-cover" />` : (typeof uiIcon === 'function' ? uiIcon('image', 'w-3.5 h-3.5') : '🖼'))}
            <span class="truncate">${invEsc(p.name || 'Anhang')}</span>
          </button>
          <button type="button" onclick="phDeleteItemPhoto('${key}', '${invEsc(p.id)}')" class="text-zinc-500 hover:text-rose-400 px-1" aria-label="Entfernen">✕</button>
        </div>`;
      }).join('')}</div>`
    : `<div class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('ph.noAttachments') : 'Noch kein Verpackungsfoto oder Beipackzettel hinterlegt.'}</div>`;

  const logsHtml = itemLogs.length ? `
    <div class="pt-2 border-t border-zinc-800/80 space-y-1.5">
      <div class="text-[10px] uppercase tracking-wide text-zinc-400 font-semibold">Einnahme-Protokoll (${itemLogs.length})</div>
      ${itemLogs.map(l => {
        const dt = l.timestamp ? new Date(l.timestamp) : null;
        const timeStr = dt && !isNaN(dt) ? `${phFmtDateDe(l.date)} · ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}` : phFmtDateDe(l.date);
        return `
        <div class="flex items-center justify-between gap-2 text-[11px] rounded-xl bg-zinc-950/70 border border-zinc-800/90 px-2.5 py-1.5 ${l.isReversed ? 'opacity-55' : ''}">
          <div class="min-w-0 truncate">
            <span class="text-zinc-200 font-medium">${invEsc(timeStr)}</span>
            <span class="text-zinc-400"> · −${phFmtQty(l.amount, l.unit)} · ${invEsc(l.modeLabel || (typeof t === 'function' ? t('ph.modePrivate') : 'Privat'))}</span>
            ${l.isReversed ? '<span class="ml-1 px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 text-[9px]">Storniert</span>' : ''}
          </div>
          ${!l.isReversed ? `<button type="button" onclick="phReverseIntake('${invEsc(l.id)}')" class="text-[10px] text-rose-300 hover:text-rose-200 underline shrink-0">↺ Storno</button>` : '<span class="text-[10px] text-zinc-500">—</span>'}
        </div>`;
      }).join('')}
    </div>` : '';

  const hiAuditHtml = typeof hiAuditCardHtml === 'function'
    ? hiAuditCardHtml({ itemId: it.foodId, title: typeof t === 'function' ? t('ph.auditTitle') : 'Habit-Abgänge dieses Artikels (Audit-Log)', limit: 10 })
    : '';

  return card(type === 'medication' ? 'Hausapotheke &amp; Medikation' : 'Supplement &amp; Haltbarkeit', `
    <div class="grid grid-cols-2 gap-1.5">
      <label class="text-[10px] text-zinc-500">Einordnung
        <select onchange="phSetField('${key}', 'type', this.value)" class="${inp}">
          <option value="medication" ${type === 'medication' ? 'selected' : ''}>Medikament</option>
          <option value="supplement" ${type === 'supplement' ? 'selected' : ''}>Supplement</option>
          <option value="food">${typeof t === 'function' ? t('ph.typeFood') : 'Reguläres Lebensmittel'}</option>
        </select>
      </label>
      <label class="text-[10px] text-zinc-500">Lagerort
        <select onchange="phSetField('${key}', 'storage_location', this.value)" class="${inp}">
          <option value="Hausapotheke" ${it.storage_location === 'Hausapotheke' ? 'selected' : ''}>Hausapotheke</option>
          <option value="Reiseapotheke" ${it.storage_location === 'Reiseapotheke' ? 'selected' : ''}>Reiseapotheke</option>
          <option value="" ${!it.storage_location ? 'selected' : ''}>${typeof t === 'function' ? t('ph.locDefault') : 'Standard / Küche'}</option>
        </select>
      </label>
    </div>

    <div class="grid grid-cols-2 gap-1.5">
      <label class="text-[10px] text-zinc-500">Wirkstoff (Doppelkauf-Schutz)
        <input type="text" value="${invEsc(it.active_ingredient || '')}" placeholder="z. B. Ibuprofen" onchange="phSetField('${key}', 'active_ingredient', this.value)" class="${inp}" />
      </label>
      <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('ph.strengthShort') : 'Stärke'}
        <input type="text" value="${invEsc(it.strength || '')}" placeholder="z. B. 400 mg, 1000 IE" onchange="phSetField('${key}', 'strength', this.value)" class="${inp}" />
      </label>
    </div>

    <div class="grid grid-cols-3 gap-1.5">
      <label class="text-[10px] text-zinc-500">Darreichungsform
        <select onchange="phSetField('${key}', 'dosage_form', this.value)" class="${inp}">
          <option value="">–</option>
          ${PH_DOSAGE_FORMS.map(f => `<option value="${f}" ${it.dosage_form === f ? 'selected' : ''}>${f}</option>`).join('')}
        </select>
      </label>
      <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('ph.packSizeUnit', { unit: phUnitLabel(it.unit) }) : `Packungsgröße (${phUnitLabel(it.unit)})`}
        <input type="text" inputmode="decimal" value="${it.pack_size || ''}" placeholder="z. B. 20" onchange="phSetField('${key}', 'pack_size', this.value)" class="${inp}" />
      </label>
      <label class="text-[10px] text-zinc-500">Standarddosis
        <input type="text" inputmode="decimal" value="${it.default_dose || ''}" placeholder="1" onchange="phSetField('${key}', 'default_dose', this.value)" class="${inp}" />
      </label>
    </div>

    <div class="grid grid-cols-3 gap-1.5">
      <label class="text-[10px] text-zinc-500">MHD (Ablaufdatum)
        <input type="date" value="${invEsc(it.expiry_date || '')}" onchange="phSetField('${key}', 'expiry_date', this.value)" class="${inp}" />
      </label>
      <label class="text-[10px] text-zinc-500">Anbruchdatum
        <input type="date" value="${invEsc(it.opened_at || '')}" onchange="phSetField('${key}', 'opened_at', this.value)" class="${inp}" />
      </label>
      <label class="text-[10px] text-zinc-500">Haltbar n. Anbruch (T.)
        <input type="text" inputmode="numeric" value="${it.shelf_life_after_opening_days || ''}" placeholder="z. B. 30" onchange="phSetField('${key}', 'shelf_life_after_opening_days', this.value)" class="${inp}" />
      </label>
    </div>
    ${exp.status !== 'none' ? `<div class="text-[11px] text-zinc-400">Status: ${phExpiryBadgeHtml(it, false)}${exp.openedUntil && exp.expiryDate ? ` · MHD ${phFmtDateDe(exp.expiryDate)} / Anbruch bis ${phFmtDateDe(exp.openedUntil)}` : ''}</div>` : ''}

    <div class="grid grid-cols-2 gap-1.5 items-end">
      <label class="text-[10px] text-zinc-500">Mindestbestand (${phUnitLabel(it.unit)}) · Nachkauf
        <input type="text" inputmode="decimal" value="${phMinStock(it) || ''}" placeholder="z. B. 5" onchange="phSetField('${key}', 'min_stock', this.value)" class="${inp}" />
      </label>
      <label class="flex items-center gap-2 py-2 text-xs text-zinc-300 cursor-pointer">
        <input type="checkbox" ${it.prescription_required ? 'checked' : ''} onchange="phSetField('${key}', 'prescription_required', this.checked)" class="accent-violet-400" />
        <span>Verschreibungspflichtig (Rx)</span>
      </label>
    </div>

    <div class="pt-2 border-t border-zinc-800/80 space-y-2">
      <div class="text-[10px] uppercase tracking-wide text-zinc-400 font-semibold">Beipackzettel &amp; Verpackungsfoto</div>
      <div class="flex items-center gap-1.5">
        <input type="url" value="${invEsc(it.leaflet_url || '')}" placeholder="https://… (Link zum Beipackzettel)" onchange="phSetField('${key}', 'leaflet_url', this.value)" class="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-violet-400" />
        ${it.leaflet_url ? `<a href="${invEsc(it.leaflet_url)}" target="_blank" rel="noopener noreferrer" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 text-xs font-semibold">${typeof t === 'function' ? t('ph.openBtn') : 'Öffnen ↗'}</a>` : ''}
      </div>
      ${photosHtml}
      ${typeof emberCaptureRenderBar === 'function' ? emberCaptureRenderBar({
        key: `ph_item_files_${key}`,
        allowPdf: true,
        multiple: true,
        compact: true,
        ariaLabel: typeof t === 'function' ? t('ph.addPhotoAria') : 'Verpackungsfoto oder PDF hinzufügen',
        onFiles: (files, ev) => phHandleItemPhotoUpload(key, ev)
      }) : `<label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-semibold text-zinc-200 cursor-pointer transition">
        ${typeof uiIcon === 'function' ? uiIcon('camera', 'w-3.5 h-3.5') : ''}<span>${typeof t === 'function' ? t('ph.addPhotoBtn') : 'Verpackungsfoto / PDF hinzufügen'}</span>
        <input type="file" accept="image/*,application/pdf,.pdf" multiple class="hidden" onchange="phHandleItemPhotoUpload('${key}', event)" />
      </label>`}
    </div>
    ${logsHtml}
    ${hiAuditHtml ? `<div class="pt-2 border-t border-zinc-800/80">${hiAuditHtml}</div>` : ''}
  `);
}
