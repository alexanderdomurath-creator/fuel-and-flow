// =====================================================================
// Sport-Beleg- & Asset-Addon (Phase 1: account_tag-Split, Equipment-Assets, GI_ASSET_USAGE)
// Wird nach belege.js geladen und nutzt deren/ app.js' globale Helfer (state, saveState, openModal,
// invEsc, invEur, invRound, invNum, getActivityName, ...).
// Nur aktiv, wenn state.settings.modules.sportReceipts === true. Bei "Aus" bleiben alle Daten erhalten.
//
// Datenmodell (State fuel_and_flow_v4, wird per Supabase mitsynchronisiert):
//   state.settings.modules.sportReceipts : boolean
//   state.sportAssets    : [{ id, name, category, purchaseDate, purchasePrice, receiptId, targetLifeUnits,
//                             initialUnits, currentUnits, unitType, status, isPrimary, updatedAt }]
//   state.sportDocuments : [{ docId, docType: 'GI_ASSET_USAGE' | 'REVERSAL', postingDate, assetId, assetName,
//                             units (signiert), unitType, workoutId, refDocId, label, timestamp, isReversed }]
//     currentUnits ist immer abgeleitet: initialUnits + Σ units aller Belege des Assets (auch nach Sync-Merge).
//   state.purchases[].header / .splits : Finanz-Header + Positions-Splits je Kassenbon (Quelle für receipt_headers/_splits)
// =====================================================================

const SA_TAGS = {
  FOOD_STOCK: { label: 'Food', cons: 'STOCK', cls: 'bg-cyan-500 text-zinc-950' },
  DIRECT_FOOD: { label: 'Direktverzehr', cons: 'DIRECT_FOOD', cls: 'bg-sky-400 text-zinc-950', derived: true },
  SUPPLEMENT_STOCK: { label: 'Supplement', cons: 'STOCK', cls: 'bg-lime-400 text-zinc-950' },
  SPORT_GEAR: { label: 'Gear', cons: 'NON_FOOD', cls: 'bg-sky-400 text-zinc-950' },
  SPORT_EVENT: { label: 'Event', cons: 'NON_FOOD', cls: 'bg-sky-400 text-zinc-950' },
  MEDICAL_DIAGNOSTIC: { label: 'Medizin', cons: 'NON_FOOD', cls: 'bg-rose-400 text-zinc-950' },
  FUEL: { label: 'Kraftstoff', cons: 'NON_FOOD', cls: 'bg-cyan-400 text-zinc-950' },
  DEPOSIT: { label: 'Pfand', cons: 'NON_FOOD', cls: 'bg-cyan-400 text-zinc-950' },
  OTHER: { label: 'Sonstiges', cons: 'NON_FOOD', cls: 'bg-zinc-500 text-white' },
  // Nur im Split/Export: Dritten-Anteil („Für Dritte / eingeladen“), nicht als Chip wählbar
  GUEST: { label: 'Dritte', cons: 'NON_FOOD', cls: 'bg-sky-300 text-zinc-950', derived: true }
};
const SA_TAG_IDS = Object.keys(SA_TAGS).filter(t => !SA_TAGS[t].derived);
const SA_CATEGORIES = ['Running', 'Surf', 'Gym', 'Bike', 'Tech', 'Home', 'Furniture', 'Other'];
const SA_DEFAULT_TARGET = { Running: 800, Surf: 150, Gym: 500, Bike: 5000, Tech: 0, Home: 0, Furniture: 0, Other: 0 };
const SA_UNIT_LABELS = { km: 'km', sessions: 'Sessions', uses: 'Bezüge', hours: 'Std.' };
const SA_ASSET_ACCOUNTS = [
  { id: '1410', label: '1410 Fahrräder & Fahrzeuge' },
  { id: '1510', label: '1510 Fahrräder & Fahrzeuge (alt)' },
  { id: '1520', label: '1520 Elektronik & Geräte' },
  { id: '1530', label: '1530 Möbel & Einrichtung' },
  { id: '1590', label: '1590 Sonstige Sachanlagen' }
];
const SA_OWNERSHIP_TYPES = [
  { id: 'owned', label: 'Eigentum / AfA', badge: 'Eigentum / AfA', cls: 'bg-sky-500/20 text-sky-200 border border-sky-500/35' },
  { id: 'shared', label: 'Geteilt / Nutzung', badge: 'Geteilt / Pauschale', cls: 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/35' },
  { id: 'leased', label: 'Geleast', badge: 'Geleast / Pauschale', cls: 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/35' },
  { id: 'rental', label: 'Mietfahrzeug', badge: 'Mietfahrzeug', cls: 'bg-zinc-700/60 text-zinc-200 border border-zinc-600/60' }
];
const SA_OWNERSHIP_IDS = SA_OWNERSHIP_TYPES.map(o => o.id);
const SA_DEFAULT_COST_CENTERS = [
  { id: '1200', label: '1200 Mobilität' }
];
const SA_EXPENSE_ACCOUNTS = [
  { id: '4410', label: '4410 Auto' },
  { id: '4800', label: '4800 Abschreibungen' }
];
const SA_FORBIDDEN_EXPENSE_SUMMARIES = new Set(['4300', '4400', '4500', '4600', '4700']);

let saStashMasterSync = { busy: false, failed: false };

let saView = { mode: 'list', id: null };
let saTab = 'assets'; // 'assets' | 'supp' | 'imports'
let saFocusId = '';
let saDirectModal = false;
let saTcoCache = { loaded: false, busy: false, byId: {}, source: 'none' };
let saCatSync = { loaded: false, busy: false, source: 'local' };
let saCatReturn = null;
let saFormDraft = null;
let saCatEditingId = '';

// ---------- Grundlagen ----------
function saEquipmentEnabled() {
  return typeof isModuleEnabled === 'function' ? isModuleEnabled('sportEquipment') : false;
}

function saEnabled() {
  return typeof isModuleEnabled === 'function' ? (isModuleEnabled('sportEquipment') || isModuleEnabled('sportDiagnostics')) : false;
}

function saEnsureState() {
  if (!state.settings || typeof state.settings !== 'object') state.settings = {};
  if (!state.settings.modules || typeof state.settings.modules !== 'object' || Array.isArray(state.settings.modules)) state.settings.modules = {};
  if (!Array.isArray(state.sportAssets)) state.sportAssets = [];
  if (!Array.isArray(state.sportDocuments)) state.sportDocuments = [];
  saEnsureCategories();
}

// ---------- Dynamische Equipment-Kategorien ----------
function saSlugifyCategory(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'other';
}

function saDefaultCategoryObjects() {
  const now = new Date().toISOString();
  return SA_CATEGORIES.map((name, idx) => ({
    id: 'cat_default_' + saSlugifyCategory(name),
    name,
    slug: saSlugifyCategory(name),
    sortOrder: (idx + 1) * 10,
    isActive: true,
    createdAt: now,
    updatedAt: now
  }));
}

function saEnsureCategories() {
  if (!Array.isArray(state.equipmentCategories)) state.equipmentCategories = [];
  if (!state.equipmentCategories.length) {
    state.equipmentCategories = saDefaultCategoryObjects();
  } else {
    state.equipmentCategories = state.equipmentCategories
      .filter(c => c && typeof c.name === 'string' && c.name.trim())
      .map((c, idx) => ({
        id: String(c.id || ('cat_' + saSlugifyCategory(c.name))),
        name: c.name.trim(),
        slug: String(c.slug || saSlugifyCategory(c.name)).trim(),
        sortOrder: Number.isFinite(Number(c.sortOrder ?? c.sort_order)) ? Number(c.sortOrder ?? c.sort_order) : (idx + 1) * 10,
        isActive: typeof c.isActive === 'boolean' ? c.isActive : (typeof c.is_active === 'boolean' ? c.is_active : true),
        createdAt: c.createdAt || c.created_at || '',
        updatedAt: c.updatedAt || c.updated_at || ''
      }));
  }
  // Bestehende Asset-Kategorien absichern, damit sie nie verloren gehen
  const known = new Set(state.equipmentCategories.map(c => c.name.trim().toLowerCase()));
  (state.sportAssets || []).forEach(a => {
    const raw = String(a && a.category || '').trim();
    if (!raw) return;
    const key = raw.toLowerCase();
    if (!known.has(key)) {
      known.add(key);
      state.equipmentCategories.push({
        id: 'cat_legacy_' + saSlugifyCategory(raw),
        name: raw,
        slug: saSlugifyCategory(raw),
        sortOrder: (state.equipmentCategories.length + 1) * 10,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
  });
  return state.equipmentCategories;
}

function saAllCategories() {
  saEnsureCategories();
  return [...state.equipmentCategories].sort((a, b) =>
    (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0) ||
    String(a.name).localeCompare(String(b.name), 'de', { sensitivity: 'base' })
  );
}

function saActiveCategories() {
  return saAllCategories().filter(c => c.isActive !== false);
}

function saFindCategoryById(id) {
  return saAllCategories().find(c => String(c.id) === String(id)) || null;
}

function saFindCategoryByName(name) {
  const key = String(name || '').trim().toLowerCase();
  if (!key) return null;
  return saAllCategories().find(c => c.name.trim().toLowerCase() === key) || null;
}

function saCategoryExists(name, excludeId = '') {
  const key = String(name || '').trim().toLowerCase();
  if (!key) return false;
  return saAllCategories().some(c => String(c.id) !== String(excludeId) && c.name.trim().toLowerCase() === key);
}

function saCategoryUsageCount(name) {
  const key = String(name || '').trim().toLowerCase();
  if (!key) return 0;
  return (state.sportAssets || []).filter(a => a && String(a.category || '').trim().toLowerCase() === key).length;
}

function saResolveCategoryName(raw) {
  const name = String(raw || '').trim();
  if (!name) return 'Other';
  const match = saFindCategoryByName(name);
  return match ? match.name : (saFindCategoryByName('Other')?.name || 'Other');
}

function saCategoryOptionsHtml(selectedName = '') {
  const active = saActiveCategories();
  const sel = String(selectedName || '').trim();
  const selKey = sel.toLowerCase();
  const opts = active.map(c => {
    const isSel = selKey && c.name.trim().toLowerCase() === selKey;
    return `<option value="${invEsc(c.name)}" ${isSel ? 'selected' : ''}>${invEsc(c.name)}</option>`;
  });
  // Falls das bestehende Asset eine deaktivierte / fehlende Kategorie trägt, muss sie erhaltbar bleiben
  if (sel && !active.some(c => c.name.trim().toLowerCase() === selKey)) {
    const existing = saFindCategoryByName(sel);
    const label = existing && existing.isActive === false ? `${existing.name} (inaktiv)` : `${sel} (inaktiv)`;
    opts.push(`<option value="${invEsc(existing ? existing.name : sel)}" selected>${invEsc(label)}</option>`);
  }
  return opts.join('');
}

function saGetCostCenterOptions() {
  const fromFl = typeof flState !== 'undefined' && Array.isArray(flState.costObjects) ? flState.costObjects : [];
  const fromCo2 = typeof co2State !== 'undefined' && Array.isArray(co2State.costObjects) ? co2State.costObjects : [];
  const raw = fromFl.length ? fromFl : fromCo2;
  const seen = new Set();
  const list = [];
  raw.forEach(o => {
    if (!o || o.is_active === false || String(o.status || '').toUpperCase() === 'CLOSED') return;
    const type = String(o.type || o.object_type || '').toUpperCase();
    const code = String(o.code || o.id || '').trim();
    if (!code) return;
    if (type === 'INTERNAL_ORDER' || code.toUpperCase().startsWith('IA_')) return;
    if (type && type !== 'COST_CENTER') return;
    if (!/^[1-9]\d{3}(?:\b|-|$)/.test(code)) return;
    if (seen.has(code)) return;
    seen.add(code);
    const name = String(o.name || '').trim();
    const label = name && name !== code ? `${code} ${name}` : code;
    list.push({ id: code, label });
  });
  if (!list.length) {
    SA_DEFAULT_COST_CENTERS.forEach(c => {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        list.push({ id: c.id, label: c.label });
      }
    });
  }
  return list.sort((a, b) => a.id.localeCompare(b.id, 'de', { numeric: true }));
}

function saIsPostableExpenseAccount(a, parentIds) {
  if (!a || a.is_active === false) return false;
  const id = String(a.id || '').trim();
  if (!/^4\d{3}$/.test(id)) return false;
  if (SA_FORBIDDEN_EXPENSE_SUMMARIES.has(id)) return false;
  if (a.is_summary === true || a.allow_direct_posting === false || a.is_group === true || a.is_header === true) return false;
  if (parentIds && parentIds.has(id)) return false;
  if (typeof flIsSummaryAccount === 'function' && flIsSummaryAccount(a)) return false;
  return true;
}

function saGetExpenseAccountOptions() {
  const raw = typeof flState !== 'undefined' && Array.isArray(flState.accounts) ? flState.accounts : [];
  const parentIds = new Set();
  raw.forEach(a => {
    if (a && a.parent_id != null && String(a.parent_id).trim()) parentIds.add(String(a.parent_id).trim());
  });
  const seen = new Set();
  const list = [];
  raw.forEach(a => {
    if (!saIsPostableExpenseAccount(a, parentIds)) return;
    const id = String(a.id).trim();
    if (seen.has(id)) return;
    seen.add(id);
    const name = String(a.name || '').trim();
    const label = name && name !== id ? `${id} ${name}` : id;
    list.push({ id, label });
  });
  if (!list.length) {
    SA_EXPENSE_ACCOUNTS.forEach(ac => {
      if (!SA_FORBIDDEN_EXPENSE_SUMMARIES.has(ac.id) && !seen.has(ac.id)) {
        seen.add(ac.id);
        list.push({ id: ac.id, label: ac.label });
      }
    });
  }
  return list.sort((a, b) => a.id.localeCompare(b.id, 'de', { numeric: true }));
}

function saCostCenterOptionsHtml(selectedCode) {
  const sel = String(selectedCode || '').trim();
  const list = saGetCostCenterOptions();
  const opts = [`<option value="">${typeof t === 'function' ? t('sa.noCostCenterOpt') : '– keine Kostenstelle –'}</option>`];
  list.forEach(c => {
    opts.push(`<option value="${invEsc(c.id)}" ${sel === c.id ? 'selected' : ''}>${invEsc(c.label)}</option>`);
  });
  if (sel && !list.some(c => c.id === sel)) {
    opts.push(`<option value="${invEsc(sel)}" selected>${invEsc(sel)} (inaktiv / benutzerdefiniert)</option>`);
  }
  return opts.join('');
}

function saExpenseAccountOptionsHtml(selectedCode) {
  const sel = String(selectedCode || '').trim();
  const list = saGetExpenseAccountOptions();
  const opts = [`<option value="">${typeof t === 'function' ? t('sa.noExpenseAccOpt') : '– kein Aufwandskonto –'}</option>`];
  list.forEach(ac => {
    opts.push(`<option value="${invEsc(ac.id)}" ${sel === ac.id ? 'selected' : ''}>${invEsc(ac.label)}</option>`);
  });
  if (sel && !list.some(ac => ac.id === sel)) {
    opts.push(`<option value="${invEsc(sel)}" selected>${invEsc(sel)} (inaktiv / benutzerdefiniert)</option>`);
  }
  return opts.join('');
}

function saRefreshStashSelects() {
  if (typeof document === 'undefined' || saView.mode !== 'form') return;
  const ccEl = document.getElementById('saFCostCenter');
  const expEl = document.getElementById('saFExpenseAcc');
  if (ccEl) {
    const cur = ccEl.value;
    ccEl.innerHTML = saCostCenterOptionsHtml(cur);
    ccEl.value = cur;
  }
  if (expEl) {
    const cur = expEl.value;
    expEl.innerHTML = saExpenseAccountOptionsHtml(cur);
    expEl.value = cur;
  }
}

function saEnsureStashMasterLoaded() {
  if (saStashMasterSync.busy) return;
  if (typeof flLoadAccounts !== 'function' || typeof flSession !== 'function' || !flSession()) return;
  const hasAcc = typeof flState !== 'undefined' && Array.isArray(flState.accounts) && flState.accounts.length > 0;
  const hasCo = typeof flState !== 'undefined' && Array.isArray(flState.costObjects) && flState.costObjects.length > 0;
  if (hasAcc && hasCo) return;
  if (typeof flState !== 'undefined' && flState.loading) return;
  saStashMasterSync.busy = true;
  flLoadAccounts(true)
    .then(() => {
      saStashMasterSync.failed = false;
      saRefreshStashSelects();
    })
    .catch(() => {
      saStashMasterSync.failed = true;
    })
    .finally(() => {
      saStashMasterSync.busy = false;
    });
}

function saEnsureCategoriesLoaded(rerender = false) {
  if (saCatSync.loaded || saCatSync.busy) return;
  if (typeof flFetchEquipmentCategories !== 'function' || typeof flSession !== 'function' || !flSession()) return;
  saCatSync.busy = true;
  flFetchEquipmentCategories()
    .then(rows => {
      if (Array.isArray(rows) && rows.length) {
        saEnsureCategories();
        const byKey = new Map();
        // Remote-Kategorien übernehmen (Ebene 1 Global + Ebene 2 User; User-Eintrag gewinnt bei gleichem Namen)
        rows.forEach((r, idx) => {
          const name = String(r && r.name || '').trim();
          if (!name) return;
          const key = name.toLowerCase();
          const isGlobal = r.is_global === true;
          const existing = byKey.get(key);
          if (existing && !existing.isGlobal && isGlobal) return;
          byKey.set(key, {
            id: String(r.id),
            name,
            slug: String(r.slug || saSlugifyCategory(name)),
            sortOrder: Number.isFinite(Number(r.sort_order)) ? Number(r.sort_order) : (idx + 1) * 10,
            isActive: r.is_active !== false,
            isGlobal,
            createdAt: r.created_at || '',
            updatedAt: r.created_at || ''
          });
        });
        // Lokale Kategorien erhalten, die remote noch nicht existieren
        state.equipmentCategories.forEach(c => {
          const k = c.name.trim().toLowerCase();
          if (!byKey.has(k)) byKey.set(k, c);
        });
        state.equipmentCategories = [...byKey.values()];
        saCatSync = { loaded: true, busy: false, source: 'supabase' };
        if (typeof saveState === 'function') saveState();
      } else {
        saCatSync = { loaded: true, busy: false, source: 'local' };
      }
      if (rerender && typeof document !== 'undefined') {
        const open = document.getElementById('modalBackdrop');
        if (open && !open.classList.contains('hidden') && (saView.mode === 'form' || saView.mode === 'categories')) {
          if (saView.mode === 'form') {
            const sel = document.getElementById('saFCat');
            if (sel) sel.innerHTML = saCategoryOptionsHtml(sel.value);
          } else {
            saRender();
          }
        }
      }
    })
    .catch(() => {
      saCatSync = { loaded: true, busy: false, source: 'offline' };
    });
}

function saAddCategory(rawName) {
  saEnsureCategories();
  const name = String(rawName || '').trim();
  if (!name) return { ok: false, error: typeof t === 'function' ? t('sa.catNameRequired') : 'Bitte einen Kategorienamen eingeben.' };
  if (saCategoryExists(name)) return { ok: false, error: `Kategorie „${name}“ existiert bereits.` };
  const maxSort = state.equipmentCategories.reduce((m, c) => Math.max(m, Number(c.sortOrder) || 0), 0);
  const now = new Date().toISOString();
  const cat = {
    id: saNewId('cat'),
    name,
    slug: saSlugifyCategory(name),
    sortOrder: maxSort + 10,
    isActive: true,
    createdAt: now,
    updatedAt: now
  };
  state.equipmentCategories.push(cat);
  if (typeof saveState === 'function') saveState();
  if (typeof flUpsertEquipmentCategory === 'function' && typeof flSession === 'function' && flSession()) {
    flUpsertEquipmentCategory(cat).then(remote => {
      if (remote && remote.id) {
        cat.id = String(remote.id);
        if (typeof saveState === 'function') saveState();
      }
    }).catch(() => {});
  }
  return { ok: true, category: cat };
}

function saRenameCategory(id, rawNewName) {
  saEnsureCategories();
  const cat = saFindCategoryById(id);
  if (!cat) return { ok: false, error: typeof t === 'function' ? t('sa.catNotFound') : 'Kategorie nicht gefunden.' };
  if (cat.isGlobal === true) return { ok: false, error: 'Globale Standardkategorien können nicht umbenannt werden.' };
  const nextName = String(rawNewName || '').trim();
  if (!nextName) return { ok: false, error: typeof t === 'function' ? t('sa.catNameRequired') : 'Bitte einen Kategorienamen eingeben.' };
  if (saCategoryExists(nextName, cat.id)) return { ok: false, error: `Kategorie „${nextName}“ existiert bereits.` };
  const oldName = cat.name;
  const oldKey = oldName.trim().toLowerCase();
  const now = new Date().toISOString();
  cat.name = nextName;
  cat.slug = saSlugifyCategory(nextName);
  cat.updatedAt = now;
  let updatedAssets = 0;
  (state.sportAssets || []).forEach(a => {
    if (a && String(a.category || '').trim().toLowerCase() === oldKey) {
      a.category = nextName;
      a.updatedAt = now;
      updatedAssets++;
    }
  });
  if (saFormDraft && String(saFormDraft.category || '').trim().toLowerCase() === oldKey) {
    saFormDraft.category = nextName;
  }
  if (typeof saveState === 'function') saveState();
  if (typeof flUpsertEquipmentCategory === 'function' && typeof flSession === 'function' && flSession()) {
    flUpsertEquipmentCategory(cat).catch(() => {});
  }
  return { ok: true, category: cat, updatedAssets };
}

function saToggleCategoryActive(id) {
  saEnsureCategories();
  const cat = saFindCategoryById(id);
  if (!cat) return { ok: false, error: typeof t === 'function' ? t('sa.catNotFound') : 'Kategorie nicht gefunden.' };
  if (cat.isGlobal === true) return { ok: false, error: 'Globale Standardkategorien können nicht deaktiviert werden.' };
  cat.isActive = cat.isActive === false;
  cat.updatedAt = new Date().toISOString();
  if (typeof saveState === 'function') saveState();
  if (typeof flUpsertEquipmentCategory === 'function' && typeof flSession === 'function' && flSession()) {
    flUpsertEquipmentCategory(cat).catch(() => {});
  }
  return { ok: true, category: cat };
}

function saDeleteCategory(id) {
  saEnsureCategories();
  const cat = saFindCategoryById(id);
  if (!cat) return { ok: false, error: typeof t === 'function' ? t('sa.catNotFound') : 'Kategorie nicht gefunden.' };
  if (cat.isGlobal === true) return { ok: false, error: 'Globale Standardkategorien können nicht gelöscht werden.' };
  const used = saCategoryUsageCount(cat.name);
  if (used > 0) return { ok: false, error: typeof t === 'function' ? t('sa.catInUse', { name: cat.name, used }) : `„${cat.name}“ wird von ${used} Asset${used === 1 ? '' : 's'} genutzt – bitte stattdessen deaktivieren.` };
  state.equipmentCategories = state.equipmentCategories.filter(c => String(c.id) !== String(cat.id));
  if (typeof markDeletedId === 'function') markDeletedId(cat.id);
  if (typeof saveState === 'function') saveState();
  if (typeof flDeleteEquipmentCategory === 'function' && typeof flSession === 'function' && flSession()) {
    flDeleteEquipmentCategory(cat.id).catch(() => {});
  }
  return { ok: true };
}

function saToggleEnabled() {
  saEnsureState();
  if (typeof setModuleEnabled === 'function') {
    setModuleEnabled('sportEquipment', !saEquipmentEnabled());
  }
  saView = { mode: 'list', id: null };
}

// ---------- Sport-Tab: Modul-Schalter & Equipment-Abschnitt ----------
function saRenderSportSection() {
  if (!saEnabled()) {
    return `
    <section id="sec-sport-assets" class="bg-card border border-border rounded-3xl p-4">
      <button type="button" onclick="saToggleEnabled()" class="w-full flex items-center justify-between gap-3 text-left">
        <div class="min-w-0">
          <div class="text-sm font-semibold text-white inline-flex items-center gap-1.5">${uiIcon('shirt', 'w-4 h-4 text-sky-400')}<span>Sport-Belege &amp; Equipment</span></div>
          <div class="text-[11px] text-zinc-400 mt-0.5">${typeof t === 'function' ? t('sa.moduleSub') : 'Equipment mit Laufleistung, Konto-Tags je Bon-Position, Supplement-Verbrauch, Import-Storno'}</div>
        </div>
        <span class="px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 bg-zinc-800 text-zinc-400">${typeof t === 'function' ? t('sa.off') : 'Aus'}</span>
      </button>
    </section>`;
  }
  saEnsureState();
  const active = state.sportAssets.filter(a => a.status === 'ACTIVE' && ['Running', 'Surf', 'Gym'].includes(a.category))
    .sort((x, y) => (y.isPrimary === true) - (x.isPrimary === true) || String(y.purchaseDate).localeCompare(String(x.purchaseDate)));
  const canScan = typeof invEnabled === 'function' && invEnabled() && typeof openReceiptScanModal === 'function';
  const rows = active.slice(0, 3).map(a => {
    const pct = a.targetLifeUnits > 0 ? Math.min(100, Math.round(a.currentUnits / a.targetLifeUnits * 100)) : 0;
    const warn = a.targetLifeUnits > 0 && a.currentUnits >= a.targetLifeUnits * 0.9;
    const cpu = saCostPerUnit(a);
    const u = saUnitLabel(a.unitType, true);
    const maint = saMaintenanceStatus(a);
    return `
      <button type="button" onclick="saOpenAsset('${invEsc(a.id)}')" class="w-full text-left rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 border ${maint.due ? 'border-cyan-500/50' : 'border-border'} p-3 space-y-1.5 transition">
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0 text-sm font-semibold text-white truncate inline-flex items-center gap-1.5"><span class="truncate">${invEsc(a.name)}</span>${a.isPrimary ? ' <span class="text-[10px] text-sky-300 shrink-0">★</span>' : ''}${a.receiptId ? ` <span class="text-zinc-500 shrink-0">${uiIcon('receipt', 'w-3 h-3')}</span>` : ''}${maint.due ? ` <span class="text-cyan-300 shrink-0">${uiIcon('wrench', 'w-3 h-3')}</span>` : ''}</div>
          <div class="text-xs font-bold text-white shrink-0">${saFmtUnits(a, a.currentUnits)}</div>
        </div>
        ${a.targetLifeUnits > 0 ? `<div class="h-1.5 rounded-full bg-zinc-800 overflow-hidden"><div class="h-full ${warn ? 'bg-cyan-400' : 'bg-sky-400'}" style="width:${pct}%"></div></div>` : ''}
        <div class="flex justify-between text-[10px] ${maint.due || warn ? 'text-cyan-300' : 'text-zinc-500'}"><span>${maint.due ? maint.reason : (a.targetLifeUnits > 0 ? pct + '% von ' + saFmtUnits(a, a.targetLifeUnits) : invEsc(a.category))}</span><span class="${cpu === null ? '' : 'text-cyan-300'}">${cpu === null ? '–' : (typeof t === 'function' ? t('sa.perUnit', { price: invEur(cpu), unit: u }) : (invEur(cpu) + ' je ' + u))}</span></div>
      </button>`;
  }).join('');
  return `
    <section id="sec-sport-assets" class="bg-card border border-sky-500/30 rounded-3xl p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-sm font-semibold text-white whitespace-nowrap inline-flex items-center gap-1.5">${uiIcon('shirt', 'w-4 h-4 text-sky-400')}<span>Sport-Equipment</span></h2>
        <button type="button" onclick="saOpenModal()" class="px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 text-xs font-semibold transition shrink-0">${typeof t === 'function' ? t('sa.manageAll', { count: state.sportAssets.length ? ' (' + state.sportAssets.length + ')' : '' }) : ('Alle verwalten' + (state.sportAssets.length ? ' (' + state.sportAssets.length + ')' : ''))}</button>
      </div>
      ${rows ? `<div class="space-y-2">${rows}</div>` : `<p class="text-xs text-zinc-500">${typeof t === 'function' ? t('sa.emptyEquip') : 'Noch kein Equipment. Scanne einen Bon mit Gear-Positionen oder lege es manuell an.'}</p>`}
      <div class="grid ${canScan ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
        ${canScan ? `<button type="button" onclick="openReceiptScanModal()" class="py-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5">${uiIcon('receipt')}<span>${typeof t === 'function' ? t('sa.scanReceipt') : 'Bon scannen'}</span></button>` : ''}
        <button type="button" onclick="saView = { mode: 'form', id: null }; saTab = 'assets'; saRender()" class="py-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-white">+ Equipment</button>
      </div>
      <button type="button" onclick="saToggleEnabled()" class="text-[10px] text-zinc-500 hover:text-zinc-300">Modul deaktivieren (Daten bleiben erhalten)</button>
    </section>`;
}

function saNewId(prefix) { return prefix + '_' + Date.now() + '_' + Math.floor(Math.random() * 1000); }
function saNum(v) { return Number(String(v == null ? '' : v).replace(',', '.')) || 0; }

// ---------- Konto-Tags (Bon-Scanner) ----------
function saNormalizeTag(rawTag, consumptionType) {
  const t = String(rawTag || '').toUpperCase();
  if (SA_TAGS[t]) return t;
  return consumptionType === 'NON_FOOD' ? 'OTHER' : 'FOOD_STOCK';
}

// Buchungsart (STOCK/DIRECT_FOOD/NON_FOOD) passend zum Tag; Direktverzehr bleibt unter FOOD_STOCK erhalten
function saTagToConsumption(tag, current) {
  if (tag === 'FOOD_STOCK') return current === 'DIRECT_FOOD' ? 'DIRECT_FOOD' : 'STOCK';
  return (SA_TAGS[tag] || SA_TAGS.OTHER).cons;
}

// Tag nach Änderung der Buchungsart konsistent halten
function saTagForConsumption(cons, currentTag) {
  if (cons === 'STOCK') return currentTag === 'SUPPLEMENT_STOCK' ? 'SUPPLEMENT_STOCK' : 'FOOD_STOCK';
  if (cons === 'DIRECT_FOOD') return 'FOOD_STOCK';
  return ['SPORT_GEAR', 'SPORT_EVENT', 'MEDICAL_DIAGNOSTIC', 'FUEL', 'DEPOSIT', 'OTHER'].includes(currentTag) ? currentTag : 'OTHER';
}

function saSyncTag(it) {
  if (saEnabled() && it) it.accountTag = saTagForConsumption(it.consumptionType, it.accountTag);
}

function saReceiptPromptAddendum() {
  return `

ZUSÄTZLICH (Sport-Modul): Vergib je Position ein Feld accountTag:
  - "FOOD_STOCK": Lebensmittel (Vorrat oder Direktverzehr).
  - "SUPPLEMENT_STOCK": Nahrungsergänzung/Sporternährung (Protein, Kreatin, Elektrolyte, Riegel-Boxen, Gels). consumptionType dann "STOCK".
  - "SPORT_GEAR": langlebige Sportausrüstung (Laufschuhe, Surf-/Gym-Equipment, Zubehör). consumptionType dann "NON_FOOD".
  - "SPORT_EVENT": Wettkämpfe, Kurse, Tagespässe, Startgebühren. consumptionType dann "NON_FOOD".
  - "MEDICAL_DIAGNOSTIC": Leistungsdiagnostik, Physio, Check-ups. consumptionType dann "NON_FOOD".
  - "FUEL": Kraftstoff / Tankquittung (Benzin, Super E5/E10, Diesel). consumptionType dann "NON_FOOD", unit "l".
  - "DEPOSIT": Pfand-Auslage (z. B. +0,25 € Einweg-/Mehrwegpfand) und Leergut-/Pfand-Rückgabe (negativer Betrag, z. B. -3,50 €). consumptionType dann "NON_FOOD".
  - "OTHER": alles andere (Haushalt, Drogerie, Tüten) – wichtig bei Mischbons wie dm oder Decathlon.
  - taxRate: Mehrwertsteuersatz der Position in Prozent (7 oder 19; 0 wenn steuerfrei; weglassen, falls nicht erkennbar).`;
}

function saRenderTagChips(i, it) {
  if (!saEnabled()) return '';
  const cur = it.accountTag || saNormalizeTag('', it.consumptionType);
  return `<div class="flex flex-wrap gap-1" role="group" aria-label="Konto-Tag">${SA_TAG_IDS.map(t => `
      <button type="button" onclick="invDraftSet(${i}, 'accountTag', '${t}')" aria-pressed="${cur === t}"
        class="px-1.5 py-0.5 rounded-md text-[10px] font-semibold transition ${cur === t ? SA_TAGS[t].cls : 'bg-zinc-950 text-zinc-500 hover:text-white border border-zinc-800'}">${SA_TAGS[t].label}</button>`).join('')}</div>`;
}

// ---------- Finanz-Header & Splits ----------
function saBuildReceiptMeta(d, items, purId) {
  const buckets = new Map();
  let sum = 0;
  items.forEach(it => {
    const gross = invRound(Number(it.totalPrice) || 0, 2);
    const rate = it.taxRate === undefined || it.taxRate === null || it.taxRate === '' ? null : Number(it.taxRate);
    const guest = typeof invGuestPct === 'function' ? invRound(gross * invGuestPct(it) / 100, 2) : 0; // Dritten-Anteil → eigene Kategorie
    const rawTag = (it.consumptionType === 'DIRECT_FOOD' && (!it.accountTag || it.accountTag === 'FOOD_STOCK'))
      ? 'DIRECT_FOOD'
      : (it.accountTag || 'OTHER');
    [[rawTag, invRound(gross - guest, 2)], ['GUEST', guest]].forEach(([tag, amount]) => {
      if (!amount) return;
      const key = tag + '|' + (rate === null ? '' : rate);
      const b = buckets.get(key) || { accountTag: tag, taxRate: rate, grossAmount: 0 };
      b.grossAmount = invRound(b.grossAmount + amount, 2);
      buckets.set(key, b);
    });
    sum = invRound(sum + gross, 2);
  });
  const baseTotal = invRound(Number(d.totalAmount) || 0, 2) || sum;
  const tip = Math.max(0, invRound(Number(d.tip_amount ?? d.tipAmount) || 0, 2));
  const rest = invRound(baseTotal - sum, 2);
  if (Math.abs(rest) >= 0.005) { // Rundung/nicht erkannte Zeilen → OTHER, damit Σ Artikel-Splits = Artikelsumme
    const k = 'OTHER|';
    const b = buckets.get(k) || { accountTag: 'OTHER', taxRate: null, grossAmount: 0 };
    b.grossAmount = invRound(b.grossAmount + rest, 2);
    buckets.set(k, b);
  }
  const splits = [...buckets.values()].filter(b => Math.abs(b.grossAmount) >= 0.005).map(b => ({
    accountTag: b.accountTag,
    grossAmount: b.grossAmount,
    netAmount: b.taxRate === null ? b.grossAmount : invRound(b.grossAmount / (1 + b.taxRate / 100), 2),
    taxRate: b.taxRate,
    ...(b.accountTag === 'DIRECT_FOOD' ? { costObjectId: null, needsCostAssignment: true } : {})
  }));
  if (tip > 0) {
    splits.push({
      accountTag: 'DIRECT_FOOD',
      accountId: '4510',
      description: 'Trinkgeld',
      grossAmount: tip,
      netAmount: tip,
      taxRate: null,
      isTip: true,
      costObjectId: null,
      needsCostAssignment: true
    });
  }
  const total = invRound(baseTotal + tip, 2);
  return {
    header: { id: purId, merchant: d.store, date: d.date, totalAmount: total, ...(tip > 0 ? { tip_amount: tip } : {}), currency: 'EUR', imageRef: '' },
    splits
  };
}

// ---------- Equipment-Assets ----------
function saGuessCategory(name, billCategory) {
  const s = String(name || '').toLowerCase();
  if (/laufschuh|running|trail|joggen|schuh|asics|hoka|brooks|saucony|laufuhr|pulsuhr/.test(s)) return 'Running';
  if (/surf|wing|kite|neopren|wetsuit|segel|finne|leash|\bsup\b|board|trapez/.test(s)) return 'Surf';
  if (/hantel|kettlebell|yoga|matte|widerstandsband|gurt|bank|scheibe|gym/.test(s)) return 'Gym';
  return 'Other';
}

function saUnitLabel(unitType, singular = false) {
  if (unitType === 'sessions' && singular) return 'Session';
  if (unitType === 'uses' && singular) return 'Bezug';
  return SA_UNIT_LABELS[unitType] || 'Sessions';
}

function saUnitTypeFor(category) {
  if (category === 'Running' || category === 'Bike' || category === 'Car') return 'km';
  if (category === 'Home') return 'uses';
  if (category === 'Tech') return 'hours';
  return 'sessions';
}

function saOwnershipType(a) {
  const t = String(a && (a.ownershipType || a.ownership_type) || 'owned').toLowerCase();
  return SA_OWNERSHIP_IDS.includes(t) ? t : 'owned';
}

function saOwnershipMeta(type) {
  return SA_OWNERSHIP_TYPES.find(o => o.id === type) || SA_OWNERSHIP_TYPES[0];
}

function saIsActiveAsset(a) {
  if (!a) return false;
  if (typeof a.isActive === 'boolean') return a.isActive && a.status !== 'RETIRED';
  if (typeof a.is_active === 'boolean') return a.is_active && a.status !== 'RETIRED';
  return a.status !== 'RETIRED';
}

function saMonthlyDepreciation(a) {
  if (!a || saOwnershipType(a) !== 'owned') return 0;
  const explicit = Number(a.monthlyDepreciation ?? a.monthly_depreciation);
  if (explicit > 0) return invRound(explicit, 2);
  if (!(Number(a.usefulLifeMonths) > 0)) return 0;
  const base = Math.max(0, (Number(a.purchasePrice) || 0) - Math.max(0, Number(a.residualValue) || 0));
  return base > 0 ? invRound(base / Number(a.usefulLifeMonths), 2) : 0;
}

function saMonthlyFlatFee(a) {
  if (!a) return 0;
  const type = saOwnershipType(a);
  if (type !== 'shared' && type !== 'leased') return 0;
  const fee = Number(a.monthlyFlatFee ?? a.monthly_flat_fee);
  return fee > 0 ? invRound(fee, 2) : 0;
}

function saOptMoney(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return null;
  const n = saNum(s);
  return n >= 0 ? invRound(n, 2) : null;
}

function saNormalizeAssetFields(raw) {
  const ownershipType = saOwnershipType(raw);
  const isOwned = ownershipType === 'owned';
  const hasFlatFee = ownershipType === 'shared' || ownershipType === 'leased';
  const isActive = typeof raw.isActive === 'boolean'
    ? raw.isActive
    : (typeof raw.is_active === 'boolean' ? raw.is_active : raw.status !== 'RETIRED');
  const defaultCostCenter = String(raw.defaultCostCenter ?? raw.default_cost_center ?? '').trim();
  const defaultExpenseAccount = String(raw.defaultExpenseAccount ?? raw.default_expense_account ?? '').trim();
  const assetAccount = isOwned ? String(raw.assetAccount ?? raw.asset_account ?? '').trim() : '';
  const monthlyDepreciation = isOwned && saNum(raw.monthlyDepreciation ?? raw.monthly_depreciation) > 0
    ? invRound(saNum(raw.monthlyDepreciation ?? raw.monthly_depreciation), 2)
    : null;
  const monthlyFlatFee = hasFlatFee && saNum(raw.monthlyFlatFee ?? raw.monthly_flat_fee) > 0
    ? invRound(saNum(raw.monthlyFlatFee ?? raw.monthly_flat_fee), 2)
    : null;
  return { ownershipType, isOwned, hasFlatFee, isActive, defaultCostCenter, defaultExpenseAccount, assetAccount, monthlyDepreciation, monthlyFlatFee };
}

function saTcoBadgeHtml(a) {
  const meta = saOwnershipMeta(saOwnershipType(a));
  return `<span class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-semibold leading-none ${meta.cls}">${invEsc(meta.badge)}</span>`;
}

function saEnsureTcoLoaded(rerender = false) {
  if (saTcoCache.loaded || saTcoCache.busy) return;
  if (typeof flFetchEquipmentTco !== 'function' || typeof flSession !== 'function' || !flSession()) return;
  saTcoCache.busy = true;
  flFetchEquipmentTco()
    .then(rows => {
      const byId = {};
      (Array.isArray(rows) ? rows : []).forEach(r => {
        const key = String(r && (r.id || r.asset_id || r.equipment_id) || '');
        if (key) byId[key] = r;
      });
      saTcoCache = { loaded: true, busy: false, byId, source: Object.keys(byId).length ? 'view' : 'fallback' };
      if (rerender && typeof document !== 'undefined') {
        const open = document.getElementById('modalBackdrop');
        if (open && !open.classList.contains('hidden') && saView.mode === 'list') saRender();
        else if (typeof render === 'function') render();
      }
    })
    .catch(() => {
      saTcoCache = { loaded: true, busy: false, byId: {}, source: 'fallback' };
    });
}

function saTcoCardHtml(a) {
  const type = saOwnershipType(a);
  const meta = saOwnershipMeta(type);
  const afa = saMonthlyDepreciation(a);
  const flat = saMonthlyFlatFee(a);
  const syncId = typeof flAssetSyncId === 'function' ? flAssetSyncId(a.id) : String(a.id);
  const row = saTcoCache.byId
    ? (saTcoCache.byId[String(a.id)] || saTcoCache.byId[syncId] || null)
    : null;
  const totalTco = row && row.total_tco != null && !isNaN(Number(row.total_tco)) ? Number(row.total_tco) : null;
  const avgMonth = row
    ? (() => {
      const rawAvg = row.avg_monthly_tco ?? row.monthly_avg_tco ?? row.avg_per_month ?? row.tco_per_month;
      if (rawAvg != null && !isNaN(Number(rawAvg))) return Number(rawAvg);
      const months = Number(row.months_active ?? row.active_months);
      if (totalTco !== null && months > 0) return totalTco / months;
      return null;
    })()
    : null;
  const baseLabel = type === 'owned' ? 'AfA / Monat' : (type === 'rental' ? 'Basis / Monat' : 'Pauschale / Monat');
  const baseVal = type === 'owned'
    ? (afa > 0 ? invEur(afa) : '–')
    : (flat > 0 ? invEur(flat) : '–');
  const hasAnyMeta = afa > 0 || flat > 0 || totalTco !== null || a.defaultCostCenter || a.defaultExpenseAccount || a.assetAccount || type !== 'owned';
  if (!hasAnyMeta) return '';
  const srcNote = row ? 'v_equipment_tco' : 'Stammwerte (Fallback)';
  const acctParts = [];
  if (a.assetAccount && type === 'owned') acctParts.push(`Anlage ${invEsc(a.assetAccount)}`);
  if (a.defaultExpenseAccount) acctParts.push(`Aufwand ${invEsc(a.defaultExpenseAccount)}`);
  if (a.defaultCostCenter) acctParts.push(`KSt ${invEsc(a.defaultCostCenter)}`);
  return `
    <div class="rounded-xl bg-zinc-950/70 border border-border/80 px-2.5 py-2 space-y-1.5">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">
          ${saTcoBadgeHtml(a)}
          <span class="text-[9px] text-zinc-500 truncate">${invEsc(srcNote)}</span>
        </div>
        ${acctParts.length ? `<span class="text-[9px] text-zinc-400 shrink-0">${acctParts.join(' · ')}</span>` : ''}
      </div>
      <div class="grid grid-cols-3 gap-2 text-[10px]">
        <div>
          <div class="text-zinc-500">Gesamt-TCO</div>
          <div class="font-semibold text-white">${totalTco !== null ? invEur(totalTco) : '–'}</div>
        </div>
        <div>
          <div class="text-zinc-500">Ø / Monat</div>
          <div class="font-semibold text-white">${avgMonth !== null ? invEur(avgMonth) : baseVal}</div>
        </div>
        <div>
          <div class="text-zinc-500">${baseLabel}</div>
          <div class="font-semibold ${type === 'owned' ? 'text-sky-300' : 'text-emerald-300'}">${baseVal}</div>
        </div>
      </div>
    </div>`;
}

function saOnOwnershipChange() {
  if (typeof document === 'undefined') return;
  const sel = document.getElementById('saFOwnership');
  const type = sel ? sel.value : 'owned';
  const ownedBox = document.getElementById('saFOwnedFields');
  const flatBox = document.getElementById('saFFlatFeeFields');
  const hint = document.getElementById('saFOwnershipHint');
  if (ownedBox) ownedBox.classList.toggle('hidden', type !== 'owned');
  if (flatBox) flatBox.classList.toggle('hidden', type !== 'shared' && type !== 'leased');
  if (hint) {
    if (type === 'owned') hint.textContent = typeof t === 'function' ? t('sa.ownHintOwned') : 'Eigenes Anlagevermögen mit Anlagenkonto & monatlicher AfA.';
    else if (type === 'shared') hint.textContent = typeof t === 'function' ? t('sa.ownHintShared') : 'Geteiltes/genutztes Fahrzeug mit Monatspauschale – ohne Anlagenkonto oder AfA.';
    else if (type === 'leased') hint.textContent = typeof t === 'function' ? t('sa.ownHintLeased') : 'Geleastes Fahrzeug/Gerät mit monatlicher Leasingrate – ohne Anlagenkonto oder AfA.';
    else hint.textContent = typeof t === 'function' ? t('sa.ownHintRental') : 'Kurzzeit-/Mietfahrzeug – ohne Anlagenkonto, AfA oder Monatspauschale.';
  }
}

function saMaintenanceStatus(a) {
  if (!a || a.status === 'RETIRED') return { configured: false, due: false, reason: '' };
  const daysInt = Math.max(0, Number(a.maintIntervalDays) || 0);
  const unitsInt = Math.max(0, Number(a.maintIntervalUnits) || 0);
  if (!daysInt && !unitsInt) return { configured: false, due: false, reason: '' };
  const task = String(a.maintNote || '').trim() || 'Wartung';
  const refDate = a.lastMaintDate || a.purchaseDate || getTodayStr();
  const daysSince = Math.max(0, Math.floor((Date.parse(getTodayStr()) - Date.parse(refDate)) / 86400000) || 0);
  const unitsSince = invRound((Number(a.currentUnits) || 0) - Math.max(0, Number(a.lastMaintUnits) || 0), 1);
  if (daysInt > 0 && daysSince >= daysInt) return { configured: true, due: true, reason: typeof t === 'function' ? t('sa.maintDueDays', { task, cur: daysSince, int: daysInt }) : `${task} fällig (${daysSince}/${daysInt} T)` };
  if (unitsInt > 0 && unitsSince >= unitsInt) return { configured: true, due: true, reason: typeof t === 'function' ? t('sa.maintDueUnits', { task, cur: unitsSince, int: unitsInt, unit: saUnitLabel(a.unitType) }) : `${task} fällig (${unitsSince}/${unitsInt} ${saUnitLabel(a.unitType)})` };
  return { configured: true, due: false, reason: `${task} OK` };
}

function saLogMaintenance(id, inline = false) {
  const a = saAssetFind(id);
  if (!a) return;
  a.lastMaintDate = getTodayStr();
  a.lastMaintUnits = Number(a.currentUnits) || 0;
  a.updatedAt = new Date().toISOString();
  saveState();
  render();
  if (!inline) saRender();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sa.maintLogged', { name: a.name }) : `✓ Wartung für ${a.name} protokolliert`);
}

function saAssetCreate(fields) {
  saEnsureState();
  const category = saResolveCategoryName(fields.category);
  const unitType = SA_UNIT_LABELS[fields.unitType] ? fields.unitType : saUnitTypeFor(category);
  const norm = saNormalizeAssetFields(fields);
  const a = {
    id: saNewId('ast'),
    name: String(fields.name || 'Asset').trim() || 'Asset',
    category,
    ownershipType: norm.ownershipType,
    isActive: norm.isActive,
    ...(norm.defaultCostCenter ? { defaultCostCenter: norm.defaultCostCenter } : {}),
    ...(norm.defaultExpenseAccount ? { defaultExpenseAccount: norm.defaultExpenseAccount } : {}),
    purchaseDate: fields.purchaseDate || getTodayStr(),
    purchasePrice: Math.max(0, invRound(Number(fields.purchasePrice) || 0, 2)),
    receiptId: fields.receiptId || '',
    targetLifeUnits: Math.max(0, Number(fields.targetLifeUnits) || 0),
    initialUnits: Math.max(0, Number(fields.initialUnits) || 0),
    currentUnits: Math.max(0, Number(fields.initialUnits) || 0),
    unitType,
    ...(norm.isOwned && norm.assetAccount ? { assetAccount: norm.assetAccount } : {}),
    ...(norm.isOwned && norm.monthlyDepreciation !== null ? { monthlyDepreciation: norm.monthlyDepreciation } : {}),
    ...(norm.hasFlatFee && norm.monthlyFlatFee !== null ? { monthlyFlatFee: norm.monthlyFlatFee } : {}),
    ...(norm.isOwned && Number(fields.usefulLifeMonths) > 0 ? { usefulLifeMonths: Math.round(Number(fields.usefulLifeMonths)), residualValue: Math.max(0, invRound(Number(fields.residualValue) || 0, 2)) } : {}),
    ...(Number(fields.maintIntervalDays) > 0 || Number(fields.maintIntervalUnits) > 0 || fields.maintNote ? {
      maintNote: String(fields.maintNote || '').trim(),
      maintIntervalDays: Math.max(0, Math.round(Number(fields.maintIntervalDays) || 0)),
      maintIntervalUnits: Math.max(0, Number(fields.maintIntervalUnits) || 0),
      lastMaintDate: fields.lastMaintDate || fields.purchaseDate || getTodayStr(),
      lastMaintUnits: Math.max(0, Number(fields.lastMaintUnits ?? fields.initialUnits) || 0)
    } : {}),
    status: norm.isActive ? 'ACTIVE' : 'RETIRED',
    isPrimary: false,
    updatedAt: new Date().toISOString()
  };
  const hasPrimary = state.sportAssets.some(x => x.status === 'ACTIVE' && x.category === a.category && x.unitType === a.unitType && x.isPrimary);
  a.isPrimary = norm.isActive && !hasPrimary;
  state.sportAssets.push(a);
  return a;
}

function saCreateAssetsFromReceipt(items, purId, date) {
  saEnsureState();
  let n = 0;
  items.forEach(it => {
    if (it.accountTag !== 'SPORT_GEAR') return;
    const qty = Math.max(1, Math.min(5, Math.round(Number(it.quantity) || 1)));
    const unitPrice = (Number(it.totalPrice) || 0) / qty;
    const category = saGuessCategory(it.name, it.category);
    for (let k = 0; k < qty; k++) {
      saAssetCreate({ name: it.name, category, purchaseDate: date, purchasePrice: unitPrice, receiptId: purId, targetLifeUnits: SA_DEFAULT_TARGET[category] });
      n++;
    }
  });
  return n;
}

function saRecalc(asset, docs = state.sportDocuments) {
  const sum = (docs || []).reduce((s, d) => s + (d.assetId === asset.id ? Number(d.units) || 0 : 0), 0);
  asset.currentUnits = Math.max(0, invRound((Number(asset.initialUnits) || 0) + sum, 2));
}

// Für den Sync-Merge (arbeitet auf dem übergebenen Stand, nicht auf dem globalen state)
function saRecalcAll(st) {
  (st.sportAssets || []).forEach(a => saRecalc(a, st.sportDocuments));
}

function saAssetFind(id) { return (state.sportAssets || []).find(a => a.id === id) || null; }

// Kosten je Einheit (km / Session): purchasePrice / currentUnits
function saCostPerUnit(a) {
  return a.currentUnits > 0 && a.purchasePrice > 0 ? a.purchasePrice / a.currentUnits : null;
}

function saPrimaryAsset(category, unitType) {
  const pool = (state.sportAssets || []).filter(a => a.status === 'ACTIVE' && a.category === category && a.unitType === unitType);
  return pool.find(a => a.isPrimary) || pool.sort((x, y) => String(y.purchaseDate).localeCompare(String(x.purchaseDate)))[0] || null;
}

// ---------- Buchungen (GI_ASSET_USAGE / REVERSAL) ----------
function saNextDocId(dateStr) {
  const prefix = 'SD-' + String(dateStr || getTodayStr()).replace(/-/g, '') + '-';
  let max = 0;
  (state.sportDocuments || []).forEach(d => {
    const id = String(d.docId || '');
    if (id.startsWith(prefix)) max = Math.max(max, parseInt(id.slice(prefix.length), 10) || 0);
  });
  return prefix + String(max + 1).padStart(4, '0');
}

function saPostUsage(asset, units, { date, workoutId = '', label = '' } = {}) {
  saEnsureState();
  const u = invRound(Number(units) || 0, 2);
  if (!asset || !(u > 0)) return null;
  const doc = {
    docId: saNextDocId(date),
    docType: 'GI_ASSET_USAGE',
    postingDate: date || getTodayStr(),
    assetId: asset.id,
    assetName: asset.name,
    units: u,
    unitType: asset.unitType,
    workoutId,
    label,
    timestamp: new Date().toISOString(),
    isReversed: false
  };
  state.sportDocuments.unshift(doc);
  saRecalc(asset);
  asset.updatedAt = doc.timestamp;
  return doc;
}

function saReverseDoc(docId, label = '') {
  const orig = (state.sportDocuments || []).find(d => d.docId === docId);
  if (!orig || orig.isReversed || orig.docType !== 'GI_ASSET_USAGE') return null;
  const rev = {
    ...orig,
    docId: saNextDocId(getTodayStr()),
    docType: 'REVERSAL',
    units: -orig.units,
    refDocId: orig.docId,
    label: label || `Storno ${orig.docId}`,
    timestamp: new Date(Math.max(Date.now(), Date.parse(orig.timestamp) + 1)).toISOString(),
    isReversed: false
  };
  orig.isReversed = true;
  state.sportDocuments.unshift(rev);
  const a = saAssetFind(orig.assetId);
  if (a) { saRecalc(a); a.updatedAt = rev.timestamp; }
  return rev;
}

// Workout → Asset-Kategorie & Menge
function saWorkoutUsage(w) {
  const name = `${w.title || ''} ${typeof getActivityName === 'function' ? getActivityName(w.activityId) : ''}`;
  if (w.type === 'cardio' && /lauf|jogg|run|trail/i.test(name) && Number(w.distance) > 0) return { category: 'Running', unitType: 'km', units: Number(w.distance) };
  if (/surf|wing|kite|\bsup\b|wind/i.test(name)) return { category: 'Surf', unitType: 'sessions', units: 1 };
  if (w.type === 'strength') return { category: 'Gym', unitType: 'sessions', units: 1 };
  return null;
}

function saActiveUsageDocs(workoutId) {
  return (state.sportDocuments || []).filter(d => d.workoutId === workoutId && d.docType === 'GI_ASSET_USAGE' && !d.isReversed);
}

// Nach Speichern/Ändern eines Workouts: Verbrauch auf das primäre Asset buchen (idempotent)
function saSyncWorkout(w) {
  if (!saEnabled() || !w || !w.id) return;
  saEnsureState();
  saSyncWorkoutAsset(w);
  saSyncSupplements('supw_' + w.id, w.date, `Workout ${w.title || ''} ${w.date}`.replace(/\s+/g, ' '), 'workout', true);
}

function saSyncWorkoutAsset(w) {
  const want = saWorkoutUsage(w);
  const asset = want ? saPrimaryAsset(want.category, want.unitType) : null;
  const units = want ? invRound(want.units, 2) : 0;
  const existing = saActiveUsageDocs(w.id);
  if (asset && existing.length === 1 && existing[0].assetId === asset.id && existing[0].units === units && existing[0].postingDate === w.date) return;
  existing.forEach(d => saReverseDoc(d.docId, typeof t === 'function' ? t('sa.revWorkoutChanged', { docId: d.docId }) : `Storno ${d.docId}: Workout geändert`));
  if (asset) saPostUsage(asset, units, { date: w.date, workoutId: w.id, label: `${w.title || 'Workout'} ${w.date}` });
}

// Beim Löschen eines Workouts immer zurückbuchen (auch bei deaktiviertem Modul – Datenkonsistenz)
function saReverseWorkout(workoutId) {
  if (!workoutId) return;
  if (Array.isArray(state.sportDocuments)) saActiveUsageDocs(workoutId).forEach(d => saReverseDoc(d.docId, typeof t === 'function' ? t('sa.revWorkoutDeleted', { docId: d.docId }) : `Storno ${d.docId}: Workout gelöscht`));
  saSyncSupplements('supw_' + workoutId, '', '', 'workout', false);
}

// Rad-Kilometer aus Google Timeline / HealthMetrics (state.healthMetrics[date].cycling_km) idempotent aufs primäre Bike-Asset buchen
function saSyncCyclingFromHealthMetrics({ save = true } = {}) {
  saEnsureState();
  const bike = saPrimaryAsset('Bike', 'km');
  if (!bike) return { ok: false, days: 0, km: 0 };
  const hm = (state.healthMetrics && typeof state.healthMetrics === 'object') ? state.healthMetrics : {};
  const since = String(bike.purchaseDate || '');
  let changed = 0, totalKm = 0;
  Object.keys(hm).sort().forEach(date => {
    if (since && date < since) return;
    const km = invRound(Math.max(0, Number(hm[date] && hm[date].cycling_km) || 0), 2);
    const ref = 'hm_cycle_' + date;
    const existing = saActiveUsageDocs(ref);
    if (km <= 0) {
      if (existing.length) { existing.forEach(d => saReverseDoc(d.docId, `Storno ${d.docId}: Rad-km 0`)); changed++; }
      return;
    }
    totalKm = invRound(totalKm + km, 2);
    if (existing.length === 1 && existing[0].assetId === bike.id && existing[0].units === km) return;
    existing.forEach(d => saReverseDoc(d.docId, `Storno ${d.docId}: Rad-km aktualisiert`));
    saPostUsage(bike, km, { date, workoutId: ref, label: `Timeline / Mobilität ${date}` });
    changed++;
  });
  if (changed && save) { saveState(); render(); }
  return { ok: true, bike, changed, totalKm };
}

function saSyncCyclingNow() {
  const res = saSyncCyclingFromHealthMetrics({ save: true });
  if (!res.ok) { if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sa.noBikeAsset') : 'Kein aktives Bike-Asset (km) vorhanden.'); return; }
  if (typeof showToast === 'function') {
    showToast(res.changed ? (typeof t === 'function' ? t('sa.bikeSynced', { km: invRound(res.totalKm, 1), name: res.bike.name }) : `✓ ${invRound(res.totalKm, 1)} Rad-km auf ${res.bike.name} synchronisiert`) : (typeof t === 'function' ? t('sa.bikeUpToDate', { name: res.bike.name, km: invRound(res.totalKm, 1) }) : `${res.bike.name}: bereits aktuell (${invRound(res.totalKm, 1)} km)`));
  }
}

// ---------- Supplements (SUPPLEMENT_STOCK): Auto-Verbrauch über die Food-Bestandslogik ----------
// Dosis je Artikel: state.inventory[key].sportDose = { grams, trigger: 'workout' | 'creatine' }
function saSupplementItems() {
  return Object.values(state.inventory || {}).filter(it => it && (typeof invIsActiveItem !== 'function' || invIsActiveItem(it)) && (it.supplement === true || it.sportDose));
}

function saSupplementLow(it) {
  const g = Number(it.currentGrams) || 0;
  const dose = it.sportDose && Number(it.sportDose.grams) || 0;
  return (Number(it.minThresholdGrams) > 0 && g <= it.minThresholdGrams) || (dose > 0 && g < dose * 3);
}

function saFindConsumptionDoc(refId) {
  return (typeof invDocs === 'function' ? invDocs() : []).find(d => d.movementType === 'GI_CONSUMPTION' && d.referenceId === refId && !d.isReversed) || null;
}

// active=true: Dosen buchen (idempotent je refId); active=false: bestehenden Beleg stornieren
function saSyncSupplements(refId, date, label, trigger, active) {
  if (typeof invEnabled !== 'function' || !invEnabled()) return;
  const existing = saFindConsumptionDoc(refId);
  if (!active) { if (existing) invReverseDocument(existing.docId, { save: false, label: typeof t === 'function' ? t('sa.revSupp', { docId: existing.docId, label: label || t('sa.revSuppDefault') }) : `Storno ${existing.docId}: ${label || 'Supplement-Verbrauch zurückgenommen'}` }); return; }
  if (existing) return;
  const items = saSupplementItems()
    .filter(it => it.sportDose && it.sportDose.trigger === trigger && Number(it.sportDose.grams) > 0 && Number(it.currentGrams) > 0)
    .map(it => ({ foodId: it.foodId, foodName: it.name, unit: it.unit, quantityGrams: -Math.min(Number(it.sportDose.grams), Number(it.currentGrams)) }));
  if (!items.length) return;
  const res = invPostDoc({ movementType: 'GI_CONSUMPTION', postingDate: date || getTodayStr(), referenceId: refId, referenceLabel: `Supplements: ${label}`, items, save: false });
  if (!res.ok && typeof showToast === 'function') showToast(typeof t === 'function' ? t('sa.suppBookErr', { err: res.errors[0] }) : `Supplement-Verbrauch nicht gebucht: ${res.errors[0]}`);
}

// Routine-Check (Kreatin): nach toggleRoutine/toggleHeatmapRoutineDay aufrufen
function saSyncRoutine(dateStr) {
  if (!saEnabled() || !dateStr) return;
  const done = !!(state.logs && state.logs[dateStr] && state.logs[dateStr].routines && state.logs[dateStr].routines.creatine === true);
  saSyncSupplements('supr_' + dateStr, dateStr, `Kreatin-Routine ${dateStr}`, 'creatine', done);
}

// Beim Löschen eines Bons: Assets ohne Nutzung entfernen, genutzte behalten (Beleg-Bezug lösen)
function saOnPurchaseDeleted(purId) {
  if (typeof sfOnPurchaseDeleted === 'function') sfOnPurchaseDeleted(purId);
  if (!Array.isArray(state.sportAssets)) return;
  state.sportAssets = state.sportAssets.filter(a => {
    if (a.receiptId !== purId) return true;
    const used = (state.sportDocuments || []).some(d => d.assetId === a.id);
    if (used || a.initialUnits > 0) { a.receiptId = ''; a.updatedAt = new Date().toISOString(); return true; }
    if (typeof markDeletedId === 'function') markDeletedId(a.id);
    return false;
  });
}

// ---------- Assets-Modal & Lager-Subtab ----------
function saOpenModal() {
  saEnsureState();
  saDirectModal = false;
  saView = { mode: 'list', id: null };
  saRender();
}

function saOpenDirect(mode, id = null) {
  saEnsureState();
  saDirectModal = true;
  saView = { mode, id };
  saRender();
}

function saRenderAssetsTab() {
  saEnsureState();
  saEnsureTcoLoaded(true);
  const sorted = [...state.sportAssets].sort((x, y) => (!saIsActiveAsset(x)) - (!saIsActiveAsset(y)) || String(y.purchaseDate).localeCompare(String(x.purchaseDate)));
  const afaSum = state.sportAssets.filter(a => saIsActiveAsset(a) && saOwnershipType(a) === 'owned').reduce((s, a) => s + saMonthlyDepreciation(a), 0);
  const flatSum = state.sportAssets.filter(a => saIsActiveAsset(a)).reduce((s, a) => s + saMonthlyFlatFee(a), 0);
  const dueCount = state.sportAssets.filter(a => saMaintenanceStatus(a).due).length;
  const hasBike = !!saPrimaryAsset('Bike', 'km');
  const hasStashSync = typeof flDepreciableAssets === 'function' && flDepreciableAssets().length > 0;
  const finLoggedIn = typeof flSession === 'function' && !!flSession();
  const sumParts = [];
  if (afaSum > 0) sumParts.push(`AfA: ${invEur(afaSum)}/M`);
  if (flatSum > 0) sumParts.push(`Pauschalen: ${invEur(flatSum)}/M`);
  return `
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-xs font-semibold text-white">Sachwerte &amp; Equipment (${state.sportAssets.length})</h3>
          <p class="text-[11px] text-zinc-400">${sumParts.length ? sumParts.join(' · ') : (typeof t === 'function' ? t('sa.listSubDefault') : 'Nutzung, Wartung (PM) &amp; AfA / Pauschalen')}${dueCount ? ` · <span class="text-cyan-300 font-semibold">${typeof t === 'function' ? t('sa.maintDueCount', { n: dueCount }) : `${dueCount} Wartung${dueCount === 1 ? '' : 'en'} fällig`}</span>` : ''}</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          ${hasBike ? `<button type="button" onclick="saSyncCyclingNow()" title="${typeof t === 'function' ? t('sa.bikeKmTitle') : 'Rad-km aus Google Timeline / Mobilität seit Kaufdatum übernehmen'}" class="px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-semibold inline-flex items-center gap-1 transition">${uiIcon('refresh')}<span>${typeof t === 'function' ? t('sa.bikeKmLabel') : 'Rad-km'}</span></button>` : ''}
          ${hasStashSync ? `<button type="button" onclick="${finLoggedIn ? 'flSyncAssets(true)' : 'sfOpenExportModal()'}" title="${finLoggedIn ? (typeof t === 'function' ? t('sa.stashSyncTitleOn') : 'Equipment & Anlagen (FI-AA) nach Stash syncen') : (typeof t === 'function' ? t('sa.stashSyncTitleOff') : 'Im Finanz-Export anmelden, um Equipment nach Stash zu syncen')}" class="px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-sky-500/40 text-sky-200 text-xs font-semibold inline-flex items-center gap-1 transition">${uiIcon('cloud')}<span>Stash</span></button>` : ''}
          <button type="button" onclick="saOpenCategories(false)" title="Equipment-Kategorien verwalten" class="px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-semibold transition">Kategorien</button>
          <button type="button" onclick="saOpenDirect('form')" class="px-3 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold transition">+ Asset</button>
        </div>
      </div>
      <div class="space-y-2">${sorted.map(a => saAssetCardHtml(a, true)).join('') || `<p class="text-xs text-zinc-500 text-center py-6">${typeof t === 'function' ? t('sa.emptyAssets') : 'Noch keine Assets vorhanden. Lege dein Fahrrad, VW Up, Kaffeemaschine oder Equipment über „+ Asset“ an.'}</p>`}</div>
    </div>`;
}

function saFmtUnits(a, v) { return `${invRound(v, 1)} ${saUnitLabel(a.unitType)}`; }

function saAssetCardHtml(a, inline = false) {
  const cpu = saCostPerUnit(a);
  const pct = a.targetLifeUnits > 0 ? Math.min(100, Math.round(a.currentUnits / a.targetLifeUnits * 100)) : 0;
  const warn = a.targetLifeUnits > 0 && a.currentUnits >= a.targetLifeUnits * 0.9;
  const retired = !saIsActiveAsset(a);
  const maint = saMaintenanceStatus(a);
  const uSing = saUnitLabel(a.unitType, true);
  const id = invEsc(a.id);
  const openFn = inline ? 'saOpenDirect' : 'saShow';
  return `
    <div id="saAsset_${id}" class="rounded-2xl border ${retired ? 'border-zinc-800 bg-zinc-950/60 opacity-75' : maint.due ? 'border-cyan-500/50 bg-zinc-900/90' : a.id === saFocusId ? 'border-sky-400/70 bg-zinc-900/90' : 'border-border bg-zinc-900/90'} p-3 space-y-2">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="text-sm font-semibold text-white truncate">${invEsc(a.name)}${a.isPrimary && !retired ? ` <span class="text-[10px] text-sky-300 font-bold">${typeof t === 'function' ? t('sa.primaryBadge') : '★ primär'}</span>` : ''}</div>
          <div class="text-[10px] text-zinc-500">${invEsc(a.category)} · ${saOwnershipType(a) === 'owned' ? 'gekauft ' + invEsc(a.purchaseDate) + ' · ' + invEur(a.purchasePrice) : 'seit ' + invEsc(a.purchaseDate)}${retired ? ' · inaktiv' : ''}</div>
        </div>
        <div class="text-right shrink-0">
          <div class="text-xs font-bold text-white">${saFmtUnits(a, a.currentUnits)}</div>
          <div class="text-[10px] ${cpu === null ? 'text-zinc-600' : 'text-cyan-300'}">${cpu === null ? '– € je ' + uSing : invEur(cpu) + ' je ' + uSing}</div>
        </div>
      </div>
      ${saTcoCardHtml(a)}
      ${saReceiptLinkHtml(a)}
      ${maint.configured ? `<div class="flex items-center justify-between gap-2 text-[10px] ${maint.due ? 'text-cyan-300 font-semibold' : 'text-zinc-400'}"><span class="inline-flex items-center gap-1">${uiIcon('wrench', 'w-3 h-3 shrink-0')}<span>${invEsc(maint.reason)}${a.lastMaintDate ? ' · zuletzt ' + invEsc(a.lastMaintDate) : ''}</span></span>${!retired ? `<button type="button" onclick="saLogMaintenance('${id}', ${inline})" class="px-2 py-0.5 rounded-lg ${maint.due ? 'bg-cyan-400 text-zinc-950' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'} font-semibold shrink-0">Wartung erledigt</button>` : ''}</div>` : ''}
      ${a.targetLifeUnits > 0 ? `
        <div>
          <div class="h-1.5 rounded-full bg-zinc-800 overflow-hidden"><div class="h-full ${warn ? 'bg-cyan-400' : 'bg-sky-400'}" style="width:${pct}%"></div></div>
          <div class="mt-0.5 text-[10px] ${warn ? 'text-cyan-300' : 'text-zinc-500'}">${pct}% von ${saFmtUnits(a, a.targetLifeUnits)}${warn ? (typeof t === 'function' ? t('sa.replaceSoon') : ' – bald ersetzen') : ''}</div>
        </div>` : ''}
      <div class="flex flex-wrap gap-1.5">
        ${retired ? '' : `<button type="button" onclick="${openFn}('usage','${id}')" class="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 text-[11px] font-semibold">+ ${uSing}</button>`}
        ${retired ? '' : `<button type="button" onclick="saSetPrimary('${id}', ${inline})" class="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px]">${typeof t === 'function' ? t('sa.btnPrimary') : 'Primär'}</button>`}
        <button type="button" onclick="${openFn}('form','${id}')" class="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px]">${typeof t === 'function' ? t('sa.btnEdit') : 'Bearbeiten'}</button>
        <button type="button" onclick="saToggleRetire('${id}', ${inline})" class="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px]">${retired ? 'Reaktivieren' : 'Ausmustern'}</button>
        <button type="button" onclick="saDeleteAsset('${id}')" class="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-rose-500/30 text-rose-300 text-[11px]">${typeof t === 'function' ? t('sa.btnDelete') : 'Löschen'}</button>
      </div>
    </div>`;
}

function saInputCls() { return 'mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-sky-400'; }

function saRender() {
  saEnsureState();
  const head = (title, sub) => `
      <div class="flex items-start justify-between gap-2">
        <div><h3 class="text-base font-semibold text-white">${title}</h3><p class="text-[11px] text-zinc-400">${sub}</p></div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>`;
  let body = '';
  if (saView.mode === 'usage') {
    const a = saAssetFind(saView.id);
    if (!a) { saView = { mode: 'list', id: null }; return saRender(); }
    body = `${head(typeof t === 'function' ? t('sa.postUsageTitle') : 'Nutzung buchen', invEsc(a.name))}
      <div class="grid grid-cols-2 gap-1.5">
        <label class="text-[10px] text-zinc-500">${saUnitLabel(a.unitType)}
          <input id="saUsageUnits" type="text" inputmode="decimal" value="${a.unitType === 'sessions' || a.unitType === 'uses' ? '1' : ''}" class="${saInputCls()}"></label>
        <label class="text-[10px] text-zinc-500">Datum
          <input id="saUsageDate" type="date" value="${getTodayStr()}" class="${saInputCls()}"></label>
      </div>
      <div class="flex gap-2">
        <button type="button" onclick="${saDirectModal ? 'closeModal()' : "saShow('list')"}" class="flex-1 py-2 rounded-2xl bg-zinc-900 border border-border text-zinc-300 text-xs font-semibold">${typeof t === 'function' ? t('sa.btnCancel') : 'Abbrechen'}</button>
        <button type="button" onclick="saSaveUsage('${invEsc(a.id)}')" class="flex-1 py-2 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold">${typeof t === 'function' ? t('sa.btnBook') : 'Buchen'}</button>
      </div>`;
  } else if (saView.mode === 'categories') {
    saEnsureCategoriesLoaded(true);
    const cats = saAllCategories();
    const backLabel = saCatReturn && saCatReturn.mode === 'form' ? (typeof t === 'function' ? t('sa.backToAsset') : 'Zurück zum Asset') : (saDirectModal ? (typeof t === 'function' ? t('sa.btnClose') : 'Schließen') : (typeof t === 'function' ? t('sa.btnBack') : 'Zurück'));
    const sourceBadge = saCatSync.source === 'supabase'
      ? '<span class="text-[9px] text-emerald-300">Supabase</span>'
      : (saCatSync.source === 'offline' ? '<span class="text-[9px] text-cyan-300">Offline-Cache</span>' : '<span class="text-[9px] text-zinc-500">Lokal</span>');
    const rows = cats.map(c => {
      const cid = invEsc(c.id);
      const used = saCategoryUsageCount(c.name);
      const isEditing = saCatEditingId === c.id;
      return `
        <div class="rounded-xl border ${c.isActive ? 'border-border bg-zinc-900/90' : 'border-zinc-800 bg-zinc-950/60 opacity-75'} px-2.5 py-2 space-y-1.5">
          ${isEditing ? `
            <div class="flex items-center gap-1.5">
              <input id="saCatRename_${cid}" type="text" value="${invEsc(c.name)}" onkeydown="if(event.key==='Enter'){saSubmitRenameCategory('${cid}');}" class="${saInputCls()} mt-0 flex-1 min-w-0">
              <button type="button" onclick="saSubmitRenameCategory('${cid}')" class="px-2 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-zinc-950 text-[11px] font-semibold shrink-0">OK</button>
              <button type="button" onclick="saCancelRenameCategory()" class="px-2 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] shrink-0">✕</button>
            </div>` : `
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0 flex items-center gap-1.5 flex-wrap">
                <span class="text-xs font-semibold ${c.isActive ? 'text-white' : 'text-zinc-400 line-through'} truncate">${invEsc(c.name)}</span>
                <span class="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">${used} Asset${used === 1 ? '' : 's'}</span>
                ${c.isActive ? '' : '<span class="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500">inaktiv</span>'}
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" onclick="saStartRenameCategory('${cid}')" class="px-1.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px]">Umbenennen</button>
                <button type="button" onclick="saUiToggleCategory('${cid}')" class="px-1.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px]">${c.isActive ? 'Deaktivieren' : 'Aktivieren'}</button>
                ${used === 0 ? `<button type="button" onclick="saUiDeleteCategory('${cid}')" title="${typeof t === 'function' ? t('sa.deleteUnusedCatTitle') : 'Ungenutzte Kategorie löschen'}" class="px-1.5 py-1 rounded-lg bg-zinc-800 hover:bg-rose-500/30 text-rose-300 text-[10px]">${typeof t === 'function' ? t('sa.btnDelete') : 'Löschen'}</button>` : ''}
              </div>
            </div>`}
        </div>`;
    }).join('');
    body = `${head(typeof t === 'function' ? t('sa.catsTitle') : 'Equipment-Kategorien', typeof t === 'function' ? t('sa.catsSub', { src: sourceBadge }) : `Selbst pflegbar für Dropdown &amp; Assets · ${sourceBadge}`)}
      <div class="flex items-center gap-1.5">
        <input id="saNewCatName" type="text" placeholder="Neue Kategorie (z. B. Car)" onkeydown="if(event.key==='Enter'){saUiAddCategory();}" class="${saInputCls()} mt-0 flex-1 min-w-0">
        <button type="button" onclick="saUiAddCategory()" class="px-3 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold shrink-0">+ Anlegen</button>
      </div>
      <div class="space-y-1.5 max-h-[50vh] overflow-y-auto pr-0.5">${rows || `<p class="text-xs text-zinc-500">${typeof t === 'function' ? t('sa.catsEmpty') : 'Noch keine Kategorien.'}</p>`}</div>
      <p class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('sa.catsHint') : 'Kategorien mit verknüpften Assets können deaktiviert oder umbenannt werden (Assets werden automatisch aktualisiert).'}</p>
      <button type="button" onclick="saCloseCategories()" class="w-full py-2 rounded-2xl bg-zinc-900 border border-border text-zinc-200 text-xs font-semibold">${backLabel}</button>`;
  } else if (saView.mode === 'form') {
    saEnsureCategoriesLoaded(true);
    saEnsureStashMasterLoaded();
    const a = saView.id ? saAssetFind(saView.id) : null;
    const base = a || {
      name: '', category: 'Running', ownershipType: 'owned', isActive: true,
      defaultCostCenter: '', defaultExpenseAccount: '',
      purchaseDate: getTodayStr(), purchasePrice: '', targetLifeUnits: SA_DEFAULT_TARGET.Running,
      currentUnits: 0, unitType: 'km', assetAccount: '', monthlyDepreciation: '', monthlyFlatFee: '',
      usefulLifeMonths: '', residualValue: '', maintNote: '', maintIntervalDays: '', maintIntervalUnits: ''
    };
    const v = saFormDraft ? { ...base, ...saFormDraft } : base;
    saFormDraft = null;
    const oType = saOwnershipType(v);
    const isAct = saIsActiveAsset(v);
    const hintText = oType === 'owned'
      ? 'Eigenes Anlagevermögen mit Anlagenkonto & monatlicher AfA.'
      : oType === 'shared'
        ? 'Geteiltes/genutztes Fahrzeug mit Monatspauschale – ohne Anlagenkonto oder AfA.'
        : oType === 'leased'
          ? 'Geleastes Fahrzeug/Gerät mit monatlicher Leasingrate – ohne Anlagenkonto oder AfA.'
          : 'Kurzzeit-/Mietfahrzeug – ohne Anlagenkonto, AfA oder Monatspauschale.';
    body = `${head(a ? (typeof t === 'function' ? t('sa.editAsset') : 'Asset bearbeiten') : (typeof t === 'function' ? t('sa.newAsset') : 'Neues Asset'), typeof t === 'function' ? t('sa.assetFormSub') : 'Nutzung, Eigentumstyp, Wartung (PM) &amp; Finanz-Stammdaten.')}
      <div class="space-y-2 max-h-[60vh] overflow-y-auto pr-0.5">
        <label class="block text-[10px] text-zinc-500">Name<input id="saFName" type="text" value="${invEsc(v.name)}" class="${saInputCls()}"></label>
        <div class="grid grid-cols-2 gap-1.5">
          <div class="text-[10px] text-zinc-500">
            <div class="flex items-center justify-between gap-1">
              <label for="saFCat">Kategorie</label>
              <button type="button" onclick="saOpenCategories(true)" class="text-[10px] font-semibold text-sky-300 hover:text-sky-200 transition">+ / Verwalten</button>
            </div>
            <select id="saFCat" class="${saInputCls()}">${saCategoryOptionsHtml(v.category)}</select></div>
          <label class="text-[10px] text-zinc-500">Einheit
            <select id="saFUnit" class="${saInputCls()}">${Object.keys(SA_UNIT_LABELS).map(u => `<option value="${u}" ${v.unitType === u ? 'selected' : ''}>${SA_UNIT_LABELS[u]}</option>`).join('')}</select></label>
          <label class="text-[10px] text-zinc-500">Kauf- / Startdatum<input id="saFDate" type="date" value="${invEsc(v.purchaseDate)}" class="${saInputCls()}"></label>
          <label class="text-[10px] text-zinc-500">Preis (€)<input id="saFPrice" type="text" inputmode="decimal" value="${v.purchasePrice}" class="${saInputCls()}"></label>
          <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('sa.targetLifeLabel') : 'Ziel-Lebensdauer (0 = ohne)'}<input id="saFTarget" type="text" inputmode="decimal" value="${v.targetLifeUnits}" class="${saInputCls()}"></label>
          <label class="text-[10px] text-zinc-500">Aktueller Stand<input id="saFCur" type="text" inputmode="decimal" value="${v.currentUnits}" class="${saInputCls()}"></label>
        </div>
        <div class="space-y-1">
          <label for="saFReceipt" class="block text-[10px] text-zinc-500">${typeof t === 'function' ? t('sa.linkedReceiptLabel') : 'Verknüpfter Bon'}</label>
          <div class="flex items-center gap-1.5">
            <select id="saFReceipt" class="${saInputCls()} mt-0 flex-1 min-w-0"><option value="">${typeof t === 'function' ? t('sa.noReceiptOpt') : '– kein Bon –'}</option>${saReceiptOptionsHtml(v.receiptId)}</select>
            <input id="saFReceiptUploadInput" type="file" accept="image/*,application/pdf" class="hidden" onchange="saUploadAssetReceipt(this)">
            <button type="button" id="saFReceiptUploadBtn" onclick="saTriggerReceiptUpload()" ${saReceiptUploading ? 'disabled' : ''} class="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-60 disabled:cursor-wait border border-border text-[11px] font-semibold text-sky-300 transition whitespace-nowrap">
              ${saReceiptUploading
                ? `<span class="inline-block w-3.5 h-3.5 rounded-full border-2 border-sky-300/30 border-t-sky-300 animate-spin" aria-hidden="true"></span><span>${typeof t === 'function' ? t('sa.uploadingReceipt') : 'Lädt…'}</span>`
                : `${typeof uiIcon === 'function' ? uiIcon('paperclip', 'w-3.5 h-3.5 shrink-0') : '📎'}<span>${typeof t === 'function' ? t('sa.uploadReceiptBtn') : 'Beleg hochladen'}</span>`}
            </button>
          </div>
          <div id="saFReceiptUploadMsg" class="${saReceiptUploadError ? 'text-[10px] text-rose-400' : 'hidden text-[10px]'}">${saReceiptUploadError ? invEsc(saReceiptUploadError) : ''}</div>
        </div>
        <div class="pt-1 border-t border-zinc-800 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <div class="text-[10px] font-semibold text-zinc-400">Eigentums- / Nutzungstyp &amp; Stash-Kontierung</div>
            <label class="inline-flex items-center gap-1.5 text-[10px] text-zinc-300 cursor-pointer select-none">
              <input id="saFActive" type="checkbox" ${isAct ? 'checked' : ''} class="accent-sky-400 rounded">
              <span>Aktiv</span>
            </label>
          </div>
          <label class="block text-[10px] text-zinc-500">Eigentums- / Nutzungstyp
            <select id="saFOwnership" onchange="saOnOwnershipChange()" class="${saInputCls()}">${SA_OWNERSHIP_TYPES.map(o => `<option value="${o.id}" ${oType === o.id ? 'selected' : ''}>${o.label}</option>`).join('')}</select></label>
          <div id="saFOwnershipHint" class="text-[10px] text-zinc-500">${hintText}</div>
          <div class="grid grid-cols-2 gap-1.5">
            <label class="text-[10px] text-zinc-500">Standard-Kostenstelle
              <select id="saFCostCenter" class="${saInputCls()}">${saCostCenterOptionsHtml(v.defaultCostCenter)}</select></label>
            <label class="text-[10px] text-zinc-500">Standard-Aufwandskonto
              <select id="saFExpenseAcc" class="${saInputCls()}">${saExpenseAccountOptionsHtml(v.defaultExpenseAccount)}</select></label>
          </div>
          <div id="saFOwnedFields" class="space-y-1.5 ${oType === 'owned' ? '' : 'hidden'}">
            <div class="grid grid-cols-2 gap-1.5">
              <label class="text-[10px] text-zinc-500">Anlagenkonto (Stash)
                <select id="saFAcc" class="${saInputCls()}"><option value="">${typeof t === 'function' ? t('sa.noAssetAccOpt') : '– kein Anlagenkonto –'}</option>${SA_ASSET_ACCOUNTS.map(ac => `<option value="${ac.id}" ${v.assetAccount === ac.id ? 'selected' : ''}>${ac.label}</option>`).join('')}</select></label>
              <label class="text-[10px] text-zinc-500">Monatliche AfA (€)
                <input id="saFMonthlyDep" type="text" inputmode="decimal" placeholder="z. B. 24,00" value="${v.monthlyDepreciation ?? ''}" class="${saInputCls()}"></label>
            </div>
            <div class="grid grid-cols-2 gap-1.5">
              <label class="text-[10px] text-zinc-500">Nutzungsdauer (Monate)<input id="saFLifeM" type="text" inputmode="numeric" value="${v.usefulLifeMonths || ''}" class="${saInputCls()}"></label>
              <label class="text-[10px] text-zinc-500">Restwert (€)<input id="saFResVal" type="text" inputmode="decimal" value="${v.residualValue || ''}" class="${saInputCls()}"></label>
            </div>
          </div>
          <div id="saFFlatFeeFields" class="space-y-1.5 ${oType === 'shared' || oType === 'leased' ? '' : 'hidden'}">
            <label class="block text-[10px] text-zinc-500">Monatspauschale / Rate (€)
              <input id="saFFlatFee" type="text" inputmode="decimal" placeholder="z. B. 45,00" value="${v.monthlyFlatFee ?? ''}" class="${saInputCls()}"></label>
          </div>
        </div>
        <div class="pt-1 border-t border-zinc-800 space-y-1.5">
          <div class="text-[10px] font-semibold text-zinc-400">Wartungsplan (PM, optional)</div>
          <label class="block text-[10px] text-zinc-500">Wartungsaufgabe (z. B. Entkalken, Kette wachsen)<input id="saFMaintNote" type="text" value="${invEsc(v.maintNote || '')}" class="${saInputCls()}"></label>
          <div class="grid grid-cols-2 gap-1.5">
            <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('sa.everyXDays') : 'Alle X Tage (0 = aus)'}<input id="saFMaintDays" type="text" inputmode="numeric" value="${v.maintIntervalDays || ''}" class="${saInputCls()}"></label>
            <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('sa.everyXUnits') : 'Alle X Einheiten (0 = aus)'}<input id="saFMaintUnits" type="text" inputmode="decimal" value="${v.maintIntervalUnits || ''}" class="${saInputCls()}"></label>
          </div>
        </div>
      </div>
      <div class="flex gap-2">
        <button type="button" onclick="${saDirectModal ? 'closeModal()' : "saShow('list')"}" class="flex-1 py-2 rounded-2xl bg-zinc-900 border border-border text-zinc-300 text-xs font-semibold">${typeof t === 'function' ? t('sa.btnCancel') : 'Abbrechen'}</button>
        <button type="button" onclick="saSaveForm('${a ? invEsc(a.id) : ''}')" class="flex-1 py-2 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold">${typeof t === 'function' ? t('sa.btnSave') : 'Speichern'}</button>
      </div>`;
  } else {
    saEnsureTcoLoaded(true);
    const sorted = [...state.sportAssets].sort((x, y) => (!saIsActiveAsset(x)) - (!saIsActiveAsset(y)) || String(y.purchaseDate).localeCompare(String(x.purchaseDate)));
    body = `${head('Equipment', 'Laufleistung, Nutzung &amp; TCO / AfA / Pauschalen')}
    <div class="space-y-2 max-h-[52vh] overflow-y-auto pr-0.5">${sorted.map(saAssetCardHtml).join('') || `<p class="text-xs text-zinc-500">${typeof t === 'function' ? t('sa.emptyEquipTag') : 'Noch kein Equipment. Scanne einen Bon mit Tag „Gear“ oder lege es manuell an.'}</p>`}</div>
    <button type="button" onclick="saShow('form')" class="w-full py-2.5 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 font-semibold text-xs transition">+ Equipment anlegen</button>`;
  }
  openModal(`<div class="space-y-3">${body}</div>`);
}

let saReceiptUploading = false;
let saReceiptUploadError = '';

function saShow(mode, id = null) {
  saReceiptUploadError = '';
  saView = { mode, id };
  saRender();
}

function saTriggerReceiptUpload() {
  if (saReceiptUploading) return;
  const inp = document.getElementById('saFReceiptUploadInput');
  if (inp) inp.click();
}

function saSetReceiptUploadUi({ uploading = false, error = '', success = '' } = {}) {
  saReceiptUploading = !!uploading;
  saReceiptUploadError = error || '';
  const btn = document.getElementById('saFReceiptUploadBtn');
  if (btn) {
    btn.disabled = saReceiptUploading;
    btn.innerHTML = saReceiptUploading
      ? `<span class="inline-block w-3.5 h-3.5 rounded-full border-2 border-sky-300/30 border-t-sky-300 animate-spin" aria-hidden="true"></span><span>${typeof t === 'function' ? t('sa.uploadingReceipt') : 'Lädt…'}</span>`
      : `${typeof uiIcon === 'function' ? uiIcon('paperclip', 'w-3.5 h-3.5 shrink-0') : '📎'}<span>${typeof t === 'function' ? t('sa.uploadReceiptBtn') : 'Beleg hochladen'}</span>`;
  }
  const msgEl = document.getElementById('saFReceiptUploadMsg');
  if (msgEl) {
    if (error) {
      msgEl.className = 'text-[10px] text-rose-400';
      msgEl.textContent = error;
    } else if (success) {
      msgEl.className = 'text-[10px] text-emerald-400';
      msgEl.textContent = success;
    } else {
      msgEl.className = 'hidden text-[10px]';
      msgEl.textContent = '';
    }
  }
}

async function saUploadAssetReceipt(inputEl) {
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file || saReceiptUploading) return;
  if (inputEl) inputEl.value = '';

  if (typeof invPrepareReceiptFile !== 'function' || typeof dmsUploadDocument !== 'function') {
    const err = typeof t === 'function' ? t('sa.receiptUploadUnavailable') : 'Beleg-Upload ist aktuell nicht verfügbar.';
    saSetReceiptUploadUi({ uploading: false, error: err });
    if (typeof showToast === 'function') showToast(err);
    return;
  }

  const hasCustomDms = typeof dmsConfig === 'function' && dmsConfig().provider === 'custom' && Boolean(dmsConfig().endpoint);
  if (!hasCustomDms && typeof flSession === 'function' && !flSession()) {
    const err = typeof t === 'function' ? t('sa.receiptUploadNeedLogin') : 'Bitte zuerst in Stash / Finance-Link anmelden, um Belege hochzuladen.';
    saSetReceiptUploadUi({ uploading: false, error: err });
    if (typeof showToast === 'function') showToast(err);
    return;
  }

  saSetReceiptUploadUi({ uploading: true, error: '', success: '' });
  try {
    const prepared = await invPrepareReceiptFile(file);
    if (!prepared || !prepared.base64) {
      throw new Error(typeof t === 'function' ? t('sa.receiptUploadErr', { msg: 'Keine Datei-Daten' }) : 'Beleg-Upload fehlgeschlagen: Keine Datei-Daten');
    }

    const purId = 'pur_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    const dateStr = (saVal('saFDate') || '').trim() || getTodayStr();
    const assetName = (saVal('saFName') || '').trim();
    const fallbackStore = String(file.name || '').replace(/\.[^.]+$/, '').trim() || 'Beleg-Upload';
    const storeName = assetName || fallbackStore;
    const totalAmount = Math.max(0, invRound(saNum(saVal('saFPrice')), 2));

    const dmsRef = await dmsUploadDocument({
      base64: prepared.base64,
      mimeType: prepared.mimeType || file.type || (prepared.isPdf ? 'application/pdf' : 'image/jpeg'),
      fileName: prepared.fileName || file.name || (prepared.isPdf ? 'beleg.pdf' : 'beleg.jpg'),
      size: prepared.fileSize || file.size || Math.round((prepared.base64.length * 3) / 4),
      docKey: purId,
      dateStr
    });

    const splitItems = totalAmount > 0 ? [{ totalPrice: totalAmount, accountTag: 'SPORT_GEAR', taxRate: null }] : [];
    const saMeta = (typeof saEnabled === 'function' && saEnabled())
      ? saBuildReceiptMeta({ store: storeName, date: dateStr, totalAmount }, splitItems, purId)
      : null;
    const splitTotals = typeof invSplitTotals === 'function'
      ? invSplitTotals([], totalAmount)
      : { totalAmount, stockFood: 0, directFood: 0, other: totalAmount };

    const purchaseRecord = {
      id: purId,
      ...(saMeta ? { header: saMeta.header, splits: saMeta.splits } : {}),
      date: dateStr,
      store: storeName,
      totalAmount: splitTotals.totalAmount,
      foodAmount: 0,
      splitTotals,
      items: [],
      dmsRef,
      createdAt: new Date().toISOString()
    };

    if (!Array.isArray(state.purchases)) state.purchases = [];
    state.purchases.push(purchaseRecord);
    if (typeof saveState === 'function') saveState();

    // Dropdown sofort aktualisieren & neuen Beleg auswählen – ohne andere Formularfelder zu berühren
    const sel = document.getElementById('saFReceipt');
    if (sel) {
      const noOptLabel = typeof t === 'function' ? t('sa.noReceiptOpt') : '– kein Bon –';
      sel.innerHTML = `<option value="">${noOptLabel}</option>${saReceiptOptionsHtml(purId)}`;
      sel.value = purId;
    }

    const okMsg = typeof t === 'function' ? t('sa.receiptUploaded') : '✓ Beleg hochgeladen & ausgewählt';
    saSetReceiptUploadUi({ uploading: false, success: okMsg });
    if (typeof showToast === 'function') showToast(okMsg);
  } catch (e) {
    const rawMsg = typeof emberCaptureNormalizeError === 'function'
      ? emberCaptureNormalizeError(e)
      : (e && e.message ? e.message : String(e));
    const err = typeof t === 'function' ? t('sa.receiptUploadErr', { msg: rawMsg }) : `Beleg-Upload fehlgeschlagen: ${rawMsg}`;
    saSetReceiptUploadUi({ uploading: false, error: err });
    if (typeof showToast === 'function') showToast(err);
  }
}

function saCaptureFormDraft() {
  if (typeof document === 'undefined' || !document.getElementById('saFName')) return null;
  return {
    name: saVal('saFName'),
    category: saVal('saFCat'),
    unitType: saVal('saFUnit'),
    purchaseDate: saVal('saFDate'),
    purchasePrice: saVal('saFPrice'),
    targetLifeUnits: saVal('saFTarget'),
    currentUnits: saVal('saFCur'),
    receiptId: saVal('saFReceipt'),
    ownershipType: saVal('saFOwnership') || 'owned',
    isActive: saChecked('saFActive', true),
    defaultCostCenter: saVal('saFCostCenter'),
    defaultExpenseAccount: saVal('saFExpenseAcc'),
    assetAccount: saVal('saFAcc'),
    monthlyDepreciation: saVal('saFMonthlyDep'),
    monthlyFlatFee: saVal('saFFlatFee'),
    usefulLifeMonths: saVal('saFLifeM'),
    residualValue: saVal('saFResVal'),
    maintNote: saVal('saFMaintNote'),
    maintIntervalDays: saVal('saFMaintDays'),
    maintIntervalUnits: saVal('saFMaintUnits')
  };
}

function saOpenCategories(fromForm = false) {
  saEnsureState();
  saCatEditingId = '';
  if (fromForm) {
    saCatReturn = { mode: 'form', id: saView.id };
    saFormDraft = saCaptureFormDraft();
  } else {
    saCatReturn = null;
    saFormDraft = null;
    saDirectModal = true;
  }
  saView = { mode: 'categories', id: null };
  saRender();
}

function saCloseCategories() {
  saCatEditingId = '';
  if (saCatReturn && saCatReturn.mode === 'form') {
    const ret = saCatReturn;
    saCatReturn = null;
    saView = ret;
    saRender();
  } else if (saDirectModal) {
    saDirectModal = false;
    closeModal();
  } else {
    saShow('list');
  }
}

function saUiAddCategory() {
  const res = saAddCategory(saVal('saNewCatName'));
  if (!res.ok) { if (typeof showToast === 'function') showToast(res.error); return; }
  if (saFormDraft) saFormDraft.category = res.category.name;
  if (typeof showToast === 'function') showToast(`✓ Kategorie „${res.category.name}“ angelegt`);
  saRender();
}

function saStartRenameCategory(id) { saCatEditingId = id; saRender(); }
function saCancelRenameCategory() { saCatEditingId = ''; saRender(); }

function saSubmitRenameCategory(id) {
  const res = saRenameCategory(id, saVal('saCatRename_' + id));
  if (!res.ok) { if (typeof showToast === 'function') showToast(res.error); return; }
  saCatEditingId = '';
  if (typeof showToast === 'function') {
    showToast(`✓ Umbenannt in „${res.category.name}“${res.updatedAssets ? ` (${res.updatedAssets} Asset${res.updatedAssets === 1 ? '' : 's'} aktualisiert)` : ''}`);
  }
  render();
  saRender();
}

function saUiToggleCategory(id) {
  const res = saToggleCategoryActive(id);
  if (!res.ok) { if (typeof showToast === 'function') showToast(res.error); return; }
  if (typeof showToast === 'function') showToast(res.category.isActive ? `✓ „${res.category.name}“ aktiviert` : `„${res.category.name}“ deaktiviert`);
  saRender();
}

function saUiDeleteCategory(id) {
  const res = saDeleteCategory(id);
  if (!res.ok) { if (typeof showToast === 'function') showToast(res.error); return; }
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sa.catDeleted') : '✓ Kategorie gelöscht');
  saRender();
}

function saVal(id) { const el = document.getElementById(id); return el ? el.value : ''; }

function saSaveUsage(id) {
  const a = saAssetFind(id);
  if (!a) return;
  const units = saNum(saVal('saUsageUnits'));
  if (!(units > 0)) { showToast(typeof t === 'function' ? t('sa.valPositive') : 'Bitte einen Wert > 0 eingeben.'); return; }
  saPostUsage(a, units, { date: saVal('saUsageDate') || getTodayStr(), label: 'Manuelle Buchung' });
  saveState();
  render();
  showToast(typeof t === 'function' ? t('sa.usageBooked', { units: saFmtUnits(a, units), name: a.name }) : `✓ ${saFmtUnits(a, units)} auf ${a.name} gebucht`);
  if (saDirectModal) { saDirectModal = false; closeModal(); } else saShow('list');
}

function saChecked(id, fallback = true) { const el = document.getElementById(id); return el ? !!el.checked : fallback; }

function saSaveForm(id) {
  const name = saVal('saFName').trim();
  if (!name) { showToast(typeof t === 'function' ? t('sa.nameRequired') : 'Bitte einen Namen eingeben.'); return; }
  const ownershipType = SA_OWNERSHIP_IDS.includes(saVal('saFOwnership')) ? saVal('saFOwnership') : 'owned';
  const isOwned = ownershipType === 'owned';
  const hasFlatFee = ownershipType === 'shared' || ownershipType === 'leased';
  const isActive = saChecked('saFActive', true);
  const f = {
    name, category: saVal('saFCat'), unitType: saVal('saFUnit'), purchaseDate: saVal('saFDate') || getTodayStr(),
    ownershipType,
    isActive,
    defaultCostCenter: saVal('saFCostCenter').trim(),
    defaultExpenseAccount: saVal('saFExpenseAcc').trim(),
    purchasePrice: saNum(saVal('saFPrice')), targetLifeUnits: saNum(saVal('saFTarget')), receiptId: saVal('saFReceipt'),
    assetAccount: isOwned ? saVal('saFAcc') : '',
    monthlyDepreciation: isOwned ? saOptMoney(saVal('saFMonthlyDep')) : null,
    monthlyFlatFee: hasFlatFee ? saOptMoney(saVal('saFFlatFee')) : null,
    usefulLifeMonths: isOwned ? Math.max(0, Math.round(saNum(saVal('saFLifeM')))) : 0,
    residualValue: isOwned ? Math.max(0, invRound(saNum(saVal('saFResVal')), 2)) : 0,
    maintNote: saVal('saFMaintNote').trim(), maintIntervalDays: Math.max(0, Math.round(saNum(saVal('saFMaintDays')))), maintIntervalUnits: Math.max(0, saNum(saVal('saFMaintUnits')))
  };
  const cur = Math.max(0, saNum(saVal('saFCur')));
  const a = id ? saAssetFind(id) : null;
  if (a) {
    Object.assign(a, {
      ...f,
      purchasePrice: Math.max(0, invRound(f.purchasePrice, 2)),
      targetLifeUnits: Math.max(0, f.targetLifeUnits),
      status: isActive ? 'ACTIVE' : 'RETIRED',
      ...(isActive ? {} : { isPrimary: false }),
      updatedAt: new Date().toISOString()
    });
    if (!a.defaultCostCenter) delete a.defaultCostCenter;
    if (!a.defaultExpenseAccount) delete a.defaultExpenseAccount;
    if (!isOwned || !a.assetAccount) delete a.assetAccount;
    if (!isOwned || !(Number(a.monthlyDepreciation) > 0)) delete a.monthlyDepreciation;
    if (!hasFlatFee || !(Number(a.monthlyFlatFee) > 0)) delete a.monthlyFlatFee;
    if (!isOwned || !(a.usefulLifeMonths > 0)) { delete a.usefulLifeMonths; delete a.residualValue; }
    if (!a.maintNote && !(a.maintIntervalDays > 0) && !(a.maintIntervalUnits > 0)) {
      delete a.maintNote; delete a.maintIntervalDays; delete a.maintIntervalUnits;
    }
    // Stand manuell korrigiert → Anfangsbestand so anpassen, dass initialUnits + Σ Belege = Eingabe
    const docSum = (state.sportDocuments || []).reduce((s, d) => s + (d.assetId === a.id ? Number(d.units) || 0 : 0), 0);
    a.initialUnits = invRound(cur - docSum, 2);
    saRecalc(a);
  } else {
    saAssetCreate({ ...f, initialUnits: cur });
  }
  saveState();
  render();
  if (saDirectModal) { saDirectModal = false; closeModal(); } else saShow('list');
}

function saSetPrimary(id, inline = false) {
  const a = saAssetFind(id);
  if (!a) return;
  const now = new Date().toISOString();
  state.sportAssets.forEach(x => {
    if (x.category === a.category && x.unitType === a.unitType && x.isPrimary) { x.isPrimary = false; x.updatedAt = now; }
  });
  a.isPrimary = true; a.updatedAt = now;
  saveState();
  render();
  if (!inline) saRender();
}

function saToggleRetire(id, inline = false) {
  const a = saAssetFind(id);
  if (!a) return;
  a.status = a.status === 'RETIRED' ? 'ACTIVE' : 'RETIRED';
  a.isActive = a.status === 'ACTIVE';
  if (a.status === 'RETIRED') a.isPrimary = false;
  a.updatedAt = new Date().toISOString();
  saveState();
  render();
  if (!inline) saRender();
}

function saDeleteAsset(id) {
  const a = saAssetFind(id);
  if (!a) return;
  showConfirmDialog({
    title: typeof t === 'function' ? t('sa.delEquipTitle') : 'Equipment löschen?',
    message: a.name,
    detail: typeof t === 'function' ? t('sa.delEquipDetail') : 'Das Asset und seine Nutzungsbuchungen werden entfernt. Zum Behalten lieber „Ausmustern“ verwenden.',
    confirmLabel: typeof t === 'function' ? t('sa.btnDelete') : 'Löschen', danger: true,
    onConfirm: () => {
      state.sportAssets = state.sportAssets.filter(x => x.id !== id);
      state.sportDocuments = (state.sportDocuments || []).filter(d => d.assetId !== id);
      if (typeof markDeletedId === 'function') markDeletedId(id);
      saveState();
      render();
      saShow('list');
    }
  });
}

function saSetTab(t) { saTab = t; saView = { mode: 'list', id: null }; saRender(); }

// ---------- Supplements-Tab ----------
function saSuppHtml() {
  if (typeof invEnabled !== 'function' || !invEnabled()) return `<p class="text-xs text-cyan-300">${typeof t === 'function' ? t('sa.suppNeedInv') : 'Supplements nutzen die Food-Bestandslogik – bitte zuerst die Warenwirtschaft aktivieren.'}</p>`;
  const items = saSupplementItems().sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const others = Object.values(state.inventory || {}).filter(it => it && !(it.supplement === true || it.sportDose)).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const rows = items.map(it => {
    const k = invEsc(it.foodId);
    const u = it.unit === 'ml' ? 'ml' : 'g';
    const dose = it.sportDose || { grams: 0, trigger: 'workout' };
    const per100 = Number(it.avgPricePer100g) || 0;
    const low = saSupplementLow(it);
    return `
      <div class="rounded-2xl border ${low ? 'border-cyan-500/50' : 'border-border'} bg-zinc-900/90 p-3 space-y-2">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0"><div class="text-sm font-semibold text-white truncate">${invEsc(it.name)}</div>
            <div class="text-[10px] text-zinc-500">Ø ${invEur(per100)} / 100 ${u}${dose.grams > 0 ? ' · ' + invEur(per100 * dose.grams / 100) + ' je Portion' : ''}</div></div>
          <div class="text-right shrink-0"><div class="text-xs font-bold ${low ? 'text-cyan-300' : 'text-white'}">${invRound(it.currentGrams, 0)} ${u}</div>${low ? `<div class="text-[10px] text-cyan-400">${typeof t === 'function' ? t('sa.lowWarn') : '⚠ wird knapp'}</div>` : ''}</div>
        </div>
        <div class="grid grid-cols-3 gap-1.5">
          <label class="text-[10px] text-zinc-500">Dosis (${u})<input type="text" inputmode="decimal" value="${dose.grams || ''}" onchange="saSetDose('${k}', 'grams', this.value)" class="${saInputCls()}"></label>
          <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('sa.triggerLabel') : 'Auslöser'}<select onchange="saSetDose('${k}', 'trigger', this.value)" class="${saInputCls()}"><option value="workout" ${dose.trigger === 'workout' ? 'selected' : ''}>${typeof t === 'function' ? t('sa.triggerWorkout') : 'Workout'}</option><option value="creatine" ${dose.trigger === 'creatine' ? 'selected' : ''}>${typeof t === 'function' ? t('sa.triggerCreatine') : 'Kreatin-Routine'}</option></select></label>
          <label class="text-[10px] text-zinc-500">Warnung ab (${u})<input type="text" inputmode="decimal" value="${it.minThresholdGrams || ''}" onchange="saSetMin('${k}', this.value)" class="${saInputCls()}"></label>
        </div>
        <button type="button" onclick="saUnflagSupp('${k}')" class="text-[10px] text-zinc-500 hover:text-rose-300">${typeof t === 'function' ? t('sa.unflagSupp') : 'Nicht mehr als Supplement führen'}</button>
      </div>`;
  }).join('');
  return `
    <div class="space-y-2 max-h-[46vh] overflow-y-auto pr-0.5">${rows || `<p class="text-xs text-zinc-500">${typeof t === 'function' ? t('sa.emptySupps') : 'Noch keine Supplements. Bon-Positionen mit Tag „Supplement“ erscheinen hier automatisch – oder füge einen Lagerartikel hinzu.'}</p>`}</div>
    ${others.length ? `<div class="flex gap-1.5"><select id="saSuppAdd" class="${saInputCls()} flex-1 min-w-0">${others.map(it => `<option value="${invEsc(it.foodId)}">${invEsc(it.name)}</option>`).join('')}</select>
      <button type="button" onclick="saFlagSupp()" class="px-3 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold shrink-0">${typeof t === 'function' ? t('sa.btnAdd') : '+ Hinzufügen'}</button></div>` : ''}`;
}

function saSetDose(key, field, value) {
  const it = state.inventory[key];
  if (!it) return;
  const d = it.sportDose || { grams: 0, trigger: 'workout' };
  if (field === 'grams') d.grams = Math.max(0, saNum(value)); else d.trigger = value === 'creatine' ? 'creatine' : 'workout';
  it.sportDose = d; it.lastUpdated = new Date().toISOString();
  saveState(); saRender();
}
function saSetMin(key, value) {
  const it = state.inventory[key];
  if (!it) return;
  it.minThresholdGrams = Math.max(0, saNum(value)); it.lastUpdated = new Date().toISOString();
  saveState(); saRender();
}
function saFlagSupp() {
  const it = state.inventory[saVal('saSuppAdd')];
  if (!it) return;
  it.supplement = true; it.lastUpdated = new Date().toISOString();
  saveState(); saRender();
}
function saUnflagSupp(key) {
  const it = state.inventory[key];
  if (!it) return;
  delete it.supplement; delete it.sportDose; it.lastUpdated = new Date().toISOString();
  saveState(); saRender();
}

// ---------- Import-Belege (importBatchId, raw_hash, REVERSAL) ----------
async function saHashText(text) {
  try {
    const data = text instanceof ArrayBuffer ? text : new TextEncoder().encode(String(text || ''));
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    let h = 5381; const s = String(text || '');
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'djb2-' + (h >>> 0).toString(16);
  }
}

function saImportBatches() {
  return (state.sportDocuments || []).filter(d => d.docType === 'IMPORT_BATCH');
}

// Vor dem Import: Hash bilden, Duplikat erkennen. Rückgabe { hash, batchId, duplicate } oder null (Modul aus)
async function saBeginImport(source, fileName, text, kind = 'workout') {
  if (!saEnabled()) return null;
  saEnsureState();
  const hash = await saHashText(text);
  const dup = saImportBatches().find(b => b.raw_hash === hash && !b.isReversed);
  return { hash, source, fileName, kind, batchId: 'ib_' + Date.now() + '_' + Math.floor(Math.random() * 1000), duplicate: dup || null };
}

// Nach dem Import: Beleg schreiben, Asset-/Supplement-Buchungen je neuem/aktualisiertem Workout
function saFinishImport(ctx, addedIds, updatedPrev, workouts) {
  if (!ctx || !saEnabled()) return null;
  saEnsureState();
  workouts.forEach(w => saSyncWorkout(w));
  const doc = {
    docId: saNextDocId(getTodayStr()),
    docType: 'IMPORT_BATCH',
    importBatchId: ctx.batchId,
    kind: ctx.kind || 'workout',
    source: ctx.source,
    fileName: ctx.fileName || '',
    raw_hash: ctx.hash,
    postingDate: getTodayStr(),
    addedIds,
    updatedPrev,
    label: `${ctx.source}-Import ${ctx.fileName || ''}`.trim(),
    timestamp: new Date().toISOString(),
    isReversed: false
  };
  state.sportDocuments.unshift(doc);
  return doc;
}

function saReverseImport(docId) {
  const b = (state.sportDocuments || []).find(d => d.docId === docId && d.docType === 'IMPORT_BATCH');
  if (!b || b.isReversed) return;
  showConfirmDialog({
    title: 'Import stornieren?',
    message: `${b.label} · ${b.addedIds.length} neu, ${b.updatedPrev.length} aktualisiert`,
    detail: b.kind === 'weight'
      ? (typeof t === 'function' ? t('sa.revImportWeight') : 'Neu angelegte Körperdaten-Einträge werden entfernt, überschriebene Tage auf den alten Stand gesetzt. Nachträgliche Änderungen an diesen Tagen gehen verloren.')
      : (typeof t === 'function' ? t('sa.revImportWorkout') : 'Neu angelegte Einheiten werden gelöscht, überschriebene Einheiten auf den alten Stand gesetzt. Asset-Kilometer und Supplement-Verbrauch werden zurückgebucht. Nachträgliche Änderungen an diesen Einheiten gehen verloren.'),
    confirmLabel: 'Stornieren', danger: true,
    onConfirm: () => {
      if (b.kind === 'weight') {
        // FitDays: neue Tage entfernen, überschriebene Tage auf den alten Stand setzen; Batch-Tombstone verhindert die Rückkehr per Sync
        state.weightHistory = (state.weightHistory || []).filter(w => w.importBatchId !== b.importBatchId);
        b.updatedPrev.forEach(prev => { if (prev && prev.date) state.weightHistory.push(prev); });
        state.weightHistory.sort((x, y) => x.date.localeCompare(y.date));
        if (typeof markDeletedId === 'function') markDeletedId(b.importBatchId);
      }
      b.addedIds.forEach(id => {
        if (b.kind === 'weight') return;
        const w = getWorkouts().find(x => x.id === id);
        saReverseWorkout(id);
        if (!w) return;
        state.workouts = getWorkouts().filter(x => x.id !== id);
        if (typeof markDeletedId === 'function') markDeletedId(id);
      });
      (b.kind === 'weight' ? [] : b.updatedPrev).forEach(prev => {
        if (!prev || !prev.id) return;
        const cur = getWorkouts();
        const i = cur.findIndex(x => x.id === prev.id);
        if (i >= 0) cur[i] = prev; else cur.push(prev);
        saSyncWorkout(prev);
      });
      b.isReversed = true;
      state.sportDocuments.unshift({
        docId: saNextDocId(getTodayStr()), docType: 'REVERSAL', importBatchId: b.importBatchId, refDocId: b.docId,
        postingDate: getTodayStr(), label: `Storno ${b.docId}: ${b.label}`,
        timestamp: new Date(Math.max(Date.now(), Date.parse(b.timestamp) + 1)).toISOString(), isReversed: false
      });
      saveState();
      render();
      showToast('✓ Import storniert');
    }
  });
}

function saImportsHtml() {
  const rows = saImportBatches().map(b => `
    <div class="rounded-2xl border border-border bg-zinc-900/90 p-3 flex items-start justify-between gap-2 ${b.isReversed ? 'opacity-60' : ''}">
      <div class="min-w-0">
        <div class="text-xs font-semibold text-white truncate ${b.isReversed ? 'line-through' : ''}">${invEsc(b.label)}</div>
        <div class="text-[10px] text-zinc-500">${invEsc(b.postingDate)} · ${b.addedIds.length} neu · ${b.updatedPrev.length} aktualisiert · #${invEsc(String(b.raw_hash).slice(0, 8))}${b.isReversed ? ' · storniert' : ''}</div>
      </div>
      ${b.isReversed ? '' : `<button type="button" onclick="saReverseImport('${invEsc(b.docId)}')" class="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 text-[11px] font-semibold shrink-0">↺ Storno</button>`}
    </div>`).join('');
  return `<div class="space-y-2 max-h-[52vh] overflow-y-auto pr-0.5">${rows || `<p class="text-xs text-zinc-500">${typeof t === 'function' ? t('sa.emptyImports') : 'Noch keine Importe seit Aktivierung des Moduls.'}</p>`}</div>`;
}

// ---------- Verknüpfung Equipment ↔ Bon ↔ Finanz-Beleg ----------
function saPurchase(id) { return id ? (state.purchases || []).find(p => p.id === id) || null : null; }

function saGearAmount(p) {
  const sp = (p.splits || []).find(x => x.accountTag === 'SPORT_GEAR');
  return sp ? sp.grossAmount : null;
}

function saReceiptOptionsHtml(selectedId) {
  const all = [...(state.purchases || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const list = all.slice(0, 40);
  if (selectedId && !list.some(p => p.id === selectedId)) {
    const sel = all.find(p => p.id === selectedId);
    if (sel) list.unshift(sel);
  }
  return list.map(p => `<option value="${invEsc(p.id)}" ${p.id === selectedId ? 'selected' : ''}>${invEsc(p.date)} · ${invEsc(p.store)} · ${invEur(p.totalAmount)}</option>`).join('');
}

function saReceiptLinkHtml(a) {
  if (!a.receiptId) return `<div class="text-[10px] text-zinc-600">${typeof t === 'function' ? t('sa.noReceiptLinked') : 'Kein Bon verknüpft'}</div>`;
  const p = saPurchase(a.receiptId);
  if (!p) return `<div class="text-[10px] text-zinc-600">${typeof t === 'function' ? t('sa.receiptMissing') : 'Bon nicht mehr vorhanden'}</div>`;
  const gear = saGearAmount(p);
  return `<button type="button" onclick="saOpenReceipt('${invEsc(p.id)}')" class="text-left text-[11px] text-sky-300 underline inline-flex items-center gap-1">${uiIcon('receipt', 'w-3 h-3 shrink-0')}<span>${invEsc(p.store)} · ${invEsc(p.date)} · ${invEur(p.totalAmount)}${gear !== null ? ' (Gear ' + invEur(gear) + ')' : ''}</span></button>`;
}

// Bon im Einkaufsarchiv öffnen (aufgeklappt)
function saOpenReceipt(purId) {
  if (typeof invEnabled !== 'function' || !invEnabled() || typeof openInventoryModal !== 'function') { showToast(typeof t === 'function' ? t('sa.archiveNeedInv') : 'Bon-Archiv benötigt die aktive Warenwirtschaft.'); return; }
  invArchiveQ = ''; invArchiveMonth = ''; invArchiveOpenId = purId; invTab = 'archive';
  openInventoryModal('archive', { captureBack: true });
}

// Equipment-Modal mit hervorgehobenem Asset öffnen
function saOpenAsset(id) {
  saFocusId = id; saTab = 'assets'; saOpenModal();
  setTimeout(() => { const el = document.getElementById('saAsset_' + id); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); }, 50);
}

// Finanz-Header, Splits und verknüpftes Equipment im Bon-Archiv
function saPurchaseFinanceHtml(p) {
  const assets = (state.sportAssets || []).filter(a => a.receiptId === p.id);
  const recs = typeof sfRecordsFor === 'function' ? sfRecordsFor(p.id) : [];
  if (!p.splits && !assets.length && !recs.length) return '';
  const split = (p.splits || []).map(s => `
    <div class="flex items-center justify-between gap-2 text-[10px] py-0.5">
      <span class="text-sky-300 font-semibold">${s.description ? invEsc(s.description) : (SA_TAGS[s.accountTag] || SA_TAGS.OTHER).label}</span>
      <span class="text-zinc-400">netto ${invEur(s.netAmount)}${s.taxRate === null || s.taxRate === undefined ? '' : ' · ' + s.taxRate + '% MwSt'}</span>
      <span class="text-white font-semibold">${invEur(s.grossAmount)}</span>
    </div>`).join('');
  return `
    <div class="mt-2 rounded-xl bg-zinc-950/70 border border-sky-500/20 p-2 space-y-1">
      ${p.splits ? `<div class="text-[9px] uppercase tracking-wide text-zinc-500">${typeof t === 'function' ? t('sa.finDocHeader', { cur: invEsc(p.header ? p.header.currency : 'EUR') }) : `Finanz-Beleg ${invEsc(p.header ? p.header.currency : 'EUR')} · Konto-Split`}</div>${split}` : ''}
      ${assets.length || recs.length ? `<div class="flex flex-wrap items-center gap-1 pt-1">${assets.map(a => `<button type="button" onclick="saOpenAsset('${invEsc(a.id)}')" class="px-2 py-0.5 rounded-lg bg-sky-500/15 text-sky-200 text-[10px] font-semibold inline-flex items-center gap-1">${uiIcon('shirt', 'w-3 h-3')}<span>${invEsc(a.name)}</span></button>`).join('')}${recs.map(r => `<button type="button" onclick="sfOpenModal('${invEsc(r.id)}')" class="px-2 py-0.5 rounded-lg bg-sky-500/15 text-sky-200 text-[10px] font-semibold inline-flex items-center gap-1">${uiIcon('stethoscope', 'w-3 h-3')}<span>${invEsc(r.title)}</span></button>`).join('')}</div>` : ''}
    </div>`;
}

// Hinweiszeile „Letzter Import → Rückgängig“ (z. B. bei den FitDays-Buttons im Körperdaten-Bereich)
function saRenderImportHint(source) {
  if (!saEnabled()) return '';
  const b = saImportBatches().find(x => x.source === source && !x.isReversed);
  if (!b) return '';
  const [y, m, d] = String(b.postingDate).split('-');
  return `
      <div class="flex items-center justify-between gap-2 text-[11px] text-zinc-400 bg-zinc-900/70 border border-border rounded-xl px-3 py-2">
        <span class="min-w-0 truncate">Letzter ${invEsc(source)}-Import: ${d}.${m}.${y} · ${b.addedIds.length} neu · ${b.updatedPrev.length} aktualisiert</span>
        <button type="button" onclick="saReverseImport('${invEsc(b.docId)}')" class="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 font-semibold shrink-0">${typeof t === 'function' ? t('sa.btnUndo') : '↺ Rückgängig'}</button>
      </div>`;
}
