// =====================================================================
// Relationaler Spiegel nach Supabase (Phase 3b)
// Wird nach materials.js geladen. Der lokale state bleibt führend und wird sofort geschrieben (offline-first); parallel dazu
// werden Stammdaten und Belege in normalisierte Tabellen gespiegelt – nach dem Vorbild von receipt_headers/receipt_splits
// (Mandant = sync_key, RLS über den Header x-sync-key, Upsert mit on_conflict=sync_key,id):
//   materials → bom_items → material_documents → material_document_items   (Reihenfolge = Fremdschlüssel)
// Einseitig (state → Postgres), es wird nie zurückgelesen; zwischen den Geräten synchronisiert weiter der JSON-Blob.
// Statt einer Warteschlange: aus dem state werden die Zeilen abgeleitet und nur die gepusht, deren Hash sich seit dem
// letzten erfolgreichen Push geändert hat (selbstheilend nach Funkloch, erfasst auch Änderungen per Cloud-Merge).
// Die Hashes liegen geräte-lokal in IndexedDB. Belege sind unveränderlich (Upsert; nur is_reversed ändert sich),
// Materialien werden per deleted_at weich gelöscht, Stücklistenpositionen hart.
// Ältere Belege ohne UUIDs bekommen deterministische (UUIDv5) – der state wird dafür nicht verändert.
// =====================================================================

const MIRROR_CFG_KEY = 'fuel_and_flow_mirror_cfg';
const MIRROR_DB = 'fuel_and_flow_mirror';
const MIRROR_STORE = 'kv';
const MIRROR_TABLES = ['materials', 'material_eans', 'bom_items', 'material_documents', 'material_document_items'];
const MIRROR_CHUNK = 200;
const MAT_OUTBOX_KEY = 'materials_pending_updates';
let matOutboxFlushing = false;

const MIRROR_SQL = `-- Relationaler Spiegel für Ember: Materialstamm, Stücklisten, Materialbelege
-- Einseitig: die App schreibt per Upsert und liest nie zurück. Mandant = sync_key (wie bei fuel_sync und receipt_headers).
create sequence if not exists public.materials_article_no_seq as bigint start with 10001 increment by 1 cache 1;
create table if not exists public.materials (
  sync_key text not null, id uuid not null,
  article_no bigint not null default nextval('public.materials_article_no_seq'),
  key text, name text not null,
  material_type text not null check (material_type in ('RAW','RECIPE')),
  base_unit text not null, yield_quantity numeric not null default 100,
  kcal_per_yield numeric, protein_per_yield numeric, carbs_per_yield numeric, fat_per_yield numeric,
  moving_avg_price numeric, stock_quantity numeric,
  unit_weight_g numeric, unit_volume_ml numeric, unit_label text,
  barcode text, recipe_id text, inv_key text, aliases jsonb,
  created_at timestamptz default now(), updated_at timestamptz default now(), deleted_at timestamptz,
  primary key (sync_key, id));
alter table public.materials add column if not exists unit_weight_g numeric;
alter table public.materials add column if not exists unit_volume_ml numeric;
alter table public.materials add column if not exists unit_label text;
alter table public.materials add column if not exists article_no bigint;
alter table public.materials alter column article_no set default nextval('public.materials_article_no_seq');
create unique index if not exists materials_article_no_unique_idx on public.materials (sync_key, article_no);
create index if not exists materials_barcode_idx on public.materials (sync_key, barcode);
create unique index if not exists materials_barcode_unique_idx on public.materials (sync_key, btrim(barcode)) where barcode is not null and btrim(barcode) <> '' and deleted_at is null;
create or replace function public.set_materials_updated_at() returns trigger language plpgsql as $ begin new.updated_at = now(); return new; end; $;
drop trigger if exists trg_materials_updated_at on public.materials;
create trigger trg_materials_updated_at before update on public.materials for each row execute function public.set_materials_updated_at();
-- Optionale Kategorie- & CO2e-Referenzfelder (idempotent, nullable)
alter table public.materials add column if not exists category text;
alter table public.materials add column if not exists co2_kg_per_unit numeric;
alter table public.materials add column if not exists co2_unit text;
alter table public.materials add column if not exists co2_source text;
alter table public.materials add column if not exists co2_year integer;
alter table public.materials add column if not exists co2_override boolean not null default false;
-- Optionale Hausapotheken-/Medikamenten-Felder (idempotent, nullable)
alter table public.materials add column if not exists storage_type text;
alter table public.materials add column if not exists storage_location text;
alter table public.materials add column if not exists active_ingredient text;
alter table public.materials add column if not exists dosage_form text;
alter table public.materials add column if not exists strength text;
alter table public.materials add column if not exists expiry_date date;
alter table public.materials add column if not exists opened_at date;
alter table public.materials add column if not exists shelf_life_after_opening_days integer;
alter table public.materials add column if not exists prescription_required boolean;
alter table public.materials add column if not exists pack_size numeric;
alter table public.materials add column if not exists min_stock numeric;
alter table public.materials add column if not exists default_dose numeric;
alter table public.materials add column if not exists leaflet_url text;

create table if not exists public.material_eans (
  sync_key text not null, id uuid not null,
  material_id uuid not null, ean text not null,
  created_at timestamptz, updated_at timestamptz,
  primary key (sync_key, id),
  foreign key (sync_key, material_id) references public.materials (sync_key, id) on delete cascade);
create unique index if not exists material_eans_ean_idx on public.material_eans (sync_key, ean);

create table if not exists public.bom_items (
  sync_key text not null, id uuid not null,
  parent_material_id uuid not null, component_material_id uuid not null,
  quantity numeric not null, unit text not null,
  item_category text default 'L',
  primary key (sync_key, id),
  foreign key (sync_key, parent_material_id) references public.materials (sync_key, id),
  foreign key (sync_key, component_material_id) references public.materials (sync_key, id));
alter table public.bom_items add column if not exists item_category text default 'L';

create table if not exists public.material_documents (
  sync_key text not null, id uuid not null,
  doc_number text, posted_at timestamptz, posting_date date,
  movement_type text not null, reference_id text, reference_label text, reversed_doc_number text,
  is_reversed boolean not null default false, is_opening boolean not null default false, valuation text, usage text,
  snapshot_kcal numeric, snapshot_protein numeric, snapshot_carbs numeric, snapshot_fat numeric, snapshot_cost numeric,
  primary key (sync_key, id));
-- Bestehende Installation: Spalte Bewegungsart/Verwendungszweck nachrüsten (z. B. DIRECT_CONSUMPTION am WA-Beleg)
alter table public.material_documents add column if not exists usage text;
create index if not exists material_documents_date_idx on public.material_documents (sync_key, posting_date);

create table if not exists public.material_document_items (
  sync_key text not null, id uuid not null, document_id uuid not null, line_no int,
  material_id uuid, food_id text, food_name text, unit text,
  quantity numeric, unit_price_per_100 numeric, total_value numeric, stock_after numeric,
  no_stock boolean not null default false, is_free boolean not null default false,
  snapshot_kcal numeric, snapshot_protein numeric, snapshot_carbs numeric, snapshot_fat numeric, snapshot_cost numeric,
  primary key (sync_key, id),
  foreign key (sync_key, document_id) references public.material_documents (sync_key, id) on delete cascade,
  foreign key (sync_key, material_id) references public.materials (sync_key, id));
create index if not exists material_document_items_mat_idx on public.material_document_items (sync_key, material_id);

grant select, insert, update, delete on public.materials, public.material_eans, public.bom_items, public.material_documents, public.material_document_items to anon, authenticated;
alter table public.materials enable row level security;
alter table public.material_eans enable row level security;
alter table public.bom_items enable row level security;
alter table public.material_documents enable row level security;
alter table public.material_document_items enable row level security;
drop policy if exists mat_sync on public.materials;
create policy mat_sync on public.materials
  using (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'))
  with check (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'));
drop policy if exists mean_sync on public.material_eans;
create policy mean_sync on public.material_eans
  using (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'))
  with check (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'));
drop policy if exists bom_sync on public.bom_items;
create policy bom_sync on public.bom_items
  using (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'))
  with check (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'));
drop policy if exists mdoc_sync on public.material_documents;
create policy mdoc_sync on public.material_documents
  using (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'))
  with check (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'));
drop policy if exists mdi_sync on public.material_document_items;
create policy mdi_sync on public.material_document_items
  using (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'))
  with check (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'));

-- Beispiel: Verbrauch je Tag (immer mit sync_key filtern; Views würden die Row-Level-Security umgehen)
-- select posting_date, sum(snapshot_kcal) kcal, sum(snapshot_cost) cost
--   from material_documents
--  where sync_key = :key and movement_type in ('GI_CONSUMPTION','DIRECT_CONSUMPTION') and not is_reversed
--  group by 1 order by 1;`;

// ---------- Einstellung (geräte-lokal) ----------
function matMirrorEnabled() {
  try { return (JSON.parse(localStorage.getItem(MIRROR_CFG_KEY) || 'null') || {}).enabled === true; } catch (e) { return false; }
}
function matMirrorSetEnabled(on) {
  try { localStorage.setItem(MIRROR_CFG_KEY, JSON.stringify({ enabled: !!on })); } catch (e) {}
}

// ---------- Zeilen ableiten (rein, verändert den state nicht) ----------
const mirrorNum = v => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v))) ? null : Number(v);

function matFindByInvKey(key, name) {
  const raw = (state.materials || []).filter(x => x.materialType === 'RAW');
  return raw.find(x => x.invKey === key) || raw.find(x => x.key === key) || raw.find(x => matSlug(x.name) === key)
    || (name ? raw.find(x => matSlug(x.name) === matSlug(name)) : null) || null;
}

function matMirrorBuildRows() {
  matEnsureState();
  const mats = state.materials.filter(m => m && matIsUuid(m.id) && !m.deleted_at && !(typeof tierIsGlobalArticle === 'function' && tierIsGlobalArticle(m)));
  const matIds = new Set(mats.map(m => m.id));
  const rows = { materials: [], material_eans: [], bom_items: [], material_documents: [], material_document_items: [] };

  mats.forEach(m => {
    const x = m.macrosPerYield || {};
    const inv = m.invKey && state.inventory ? state.inventory[m.invKey] : null;
    const phType = m.storageType || (inv && inv.type) || null;
    const phLoc = m.storage_location || (inv && inv.storage_location) || null;
    const phIng = m.active_ingredient || (inv && inv.active_ingredient) || null;
    const phForm = m.dosage_form || (inv && inv.dosage_form) || null;
    const phStr = m.strength || (inv && inv.strength) || null;
    const phExp = m.expiry_date || (inv && inv.expiry_date) || null;
    const phOpen = m.opened_at || (inv && inv.opened_at) || null;
    const phShelf = mirrorNum(m.shelf_life_after_opening_days ?? (inv && inv.shelf_life_after_opening_days));
    const phRx = m.prescription_required === true || (inv && inv.prescription_required === true);
    const phPack = mirrorNum(m.pack_size ?? (inv && inv.pack_size));
    const phMin = mirrorNum(m.min_stock ?? (inv && inv.min_stock));
    const phDose = mirrorNum(m.default_dose ?? (inv && inv.default_dose));
    const phUrl = m.leaflet_url || (inv && inv.leaflet_url) || null;
    const catId = m.materialType === 'RECIPE'
      ? 'Rezepte / Gerichte'
      : (m.category && m.category !== 'Vorrat' && m.category !== 'Sonstiges'
        ? m.category
        : (typeof invItemCategory === 'function' ? invItemCategory(inv || m) : (m.category || null)));
    const co2Ref = (m.materialType === 'RECIPE')
      ? { val: null, unit: 'kg', source: 'Berechnet aus Zutaten (Stückliste)', year: 2026 }
      : (typeof co2LookupRefFactor === 'function'
        ? co2LookupRefFactor(m.name, catId, { co2Override: m.co2Override, co2KgPerUnit: m.co2KgPerUnit, co2Unit: m.co2Unit, co2Source: m.co2Source, co2Year: m.co2Year, nonFood: m.nonFood || (inv && inv.nonFood) })
        : null);
    rows.materials.push({
      id: m.id,
      ...(Number.isInteger(Number(m.articleNo)) && Number(m.articleNo) > 0 ? { article_no: Number(m.articleNo) } : {}),
      key: m.key || null, name: m.name, material_type: m.materialType === 'RECIPE' ? 'RECIPE' : 'RAW',
      base_unit: m.baseUnit || 'g', yield_quantity: mirrorNum(m.yieldQuantity) || 100,
      ...(catId ? { category: String(catId) } : {}),
      ...(co2Ref && co2Ref.val !== null && co2Ref.val !== undefined ? { co2_kg_per_unit: mirrorNum(co2Ref.val), co2_unit: String(co2Ref.unit || 'kg') } : {}),
      ...(co2Ref && co2Ref.source ? { co2_source: String(co2Ref.source) } : {}),
      ...(co2Ref && co2Ref.year ? { co2_year: Number(co2Ref.year) } : {}),
      ...(m.co2Override === true ? { co2_override: true } : {}),
      kcal_per_yield: mirrorNum(x.kcal), protein_per_yield: mirrorNum(x.protein), carbs_per_yield: mirrorNum(x.carbs), fat_per_yield: mirrorNum(x.fat),
      moving_avg_price: mirrorNum(m.movingAvgPrice), stock_quantity: mirrorNum(m.stockQuantity),
      ...(Number(m.unit_weight_g) > 0 ? { unit_weight_g: mirrorNum(m.unit_weight_g) } : {}),
      ...(Number(m.unit_volume_ml) > 0 ? { unit_volume_ml: mirrorNum(m.unit_volume_ml) } : {}),
      ...(m.unitLabel ? { unit_label: String(m.unitLabel) } : {}),
      barcode: mirrorCleanBarcode(m.barcode), recipe_id: m.recipeId || null, inv_key: m.invKey || null, aliases: Array.isArray(m.aliases) ? m.aliases : [],
      ...(phType ? { storage_type: phType } : {}),
      ...(phLoc ? { storage_location: phLoc } : {}),
      ...(phIng ? { active_ingredient: phIng } : {}),
      ...(phForm ? { dosage_form: phForm } : {}),
      ...(phStr ? { strength: phStr } : {}),
      ...(phExp ? { expiry_date: phExp } : {}),
      ...(phOpen ? { opened_at: phOpen } : {}),
      ...(phShelf !== null ? { shelf_life_after_opening_days: phShelf } : {}),
      ...(phRx ? { prescription_required: true } : {}),
      ...(phPack !== null ? { pack_size: phPack } : {}),
      ...(phMin !== null ? { min_stock: phMin } : {}),
      ...(phDose !== null ? { default_dose: phDose } : {}),
      ...(phUrl ? { leaflet_url: phUrl } : {}),
      created_at: m.createdAt || null, updated_at: m.updatedAt || null, deleted_at: null
    });
  });

  (state.materialEans || []).forEach(e => {
    if (!e || !e.ean || !matIds.has(e.materialId)) return;
    const eid = matIsUuid(e.id) ? e.id : matUuid('ean:' + e.ean);
    rows.material_eans.push({
      id: eid, material_id: e.materialId, ean: String(e.ean),
      created_at: e.createdAt || null, updated_at: e.updatedAt || null
    });
  });

  state.bomItems.forEach(b => {
    if (!b || !matIsUuid(b.id) || !matIds.has(b.parentMaterialId) || !matIds.has(b.componentMaterialId)) return;
    rows.bom_items.push({
      id: b.id, parent_material_id: b.parentMaterialId, component_material_id: b.componentMaterialId,
      quantity: mirrorNum(b.quantity) || 0, unit: b.unit || 'g',
      ...(b.posType && b.posType !== 'L' ? { item_category: b.posType } : {})
    });
  });

  const seenDocs = new Set(), seenItems = new Set();
  (state.materialDocuments || []).forEach(d => {
    if (!d || !d.docId) return;
    const docId = matIsUuid(d.id) ? d.id : matUuid(`doc:${d.docId}|${d.timestamp}`);
    if (seenDocs.has(docId)) return;
    seenDocs.add(docId);
    const sm = d.snapshotMacros || {};
    rows.material_documents.push({
      id: docId, doc_number: d.docId, posted_at: d.timestamp || null, posting_date: d.postingDate || null,
      movement_type: d.movementType, reference_id: d.referenceId || null, reference_label: d.referenceLabel || null, reversed_doc_number: d.reversedDocId || null,
      is_reversed: !!d.isReversed, is_opening: !!d.opening, valuation: d.valuation || null,
      ...(d.usage ? { usage: d.usage } : {}), // nur senden, wenn gesetzt: Belege ohne Bewegungsart brauchen die Spalte nicht
      snapshot_kcal: mirrorNum(sm.kcal), snapshot_protein: mirrorNum(sm.protein), snapshot_carbs: mirrorNum(sm.carbs), snapshot_fat: mirrorNum(sm.fat),
      snapshot_cost: mirrorNum(d.snapshotCost)
    });
    (d.items || []).forEach((l, idx) => {
      const lineNo = Number(l.line) || idx + 1;
      let id = matIsUuid(l.id) ? l.id : matUuid(`docline:${d.docId}|${d.timestamp}|${lineNo}`);
      if (seenItems.has(id)) id = matUuid(`docline:${d.docId}|${d.timestamp}|${lineNo}|${idx}`);
      seenItems.add(id);
      // Material: gespeicherte materialId, sonst (zusammengeführt/ältere Belege) über den Lagerschlüssel; sonst null
      const mid = matIds.has(l.materialId) ? l.materialId : ((matFindByInvKey(l.foodId, l.foodName) || {}).id || null);
      const sl = l.snapshotMacros || {};
      rows.material_document_items.push({
        id, document_id: docId, line_no: lineNo, material_id: mid && matIds.has(mid) ? mid : null,
        food_id: l.foodId || null, food_name: l.foodName || null, unit: l.unit || null,
        quantity: mirrorNum(l.quantityGrams), unit_price_per_100: mirrorNum(l.unitPricePer100g), total_value: mirrorNum(l.totalValue), stock_after: mirrorNum(l.stockAfterGrams),
        no_stock: !!l.noStock, is_free: !!l.free,
        snapshot_kcal: mirrorNum(sl.kcal), snapshot_protein: mirrorNum(sl.protein), snapshot_carbs: mirrorNum(sl.carbs), snapshot_fat: mirrorNum(sl.fat),
        snapshot_cost: mirrorNum(l.snapshotCost)
      });
    });
  });
  return rows;
}

// Zwei 32-Bit-Hashes + Länge: reicht, um Änderungen einer Zeile zu erkennen
function mirrorHash(obj) {
  const s = JSON.stringify(obj);
  let h1 = 0x811c9dc5, h2 = 5381;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = (Math.imul(h2, 33) + c) >>> 0;
  }
  return h1.toString(36) + h2.toString(36) + '.' + s.length;
}

// ---------- Hash-Speicher (IndexedDB, Rückfall: Arbeitsspeicher) ----------
const mirrorMemStore = new Map();
function mirrorOpenDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error(typeof t === 'function' ? t('ms.idbUnavailable') : 'IndexedDB nicht verfügbar')); return; }
    const req = indexedDB.open(MIRROR_DB, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(MIRROR_STORE)) req.result.createObjectStore(MIRROR_STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error(typeof t === 'function' ? t('ms.dbOpenErr') : 'Spiegel-DB nicht öffnbar'));
  });
}
async function mirrorKvGet(key) {
  try {
    const db = await mirrorOpenDb();
    try { return await new Promise((res, rej) => { const r = db.transaction(MIRROR_STORE).objectStore(MIRROR_STORE).get(key); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
    finally { db.close(); }
  } catch (e) { return mirrorMemStore.get(key); }
}
async function mirrorKvPut(key, val) {
  try {
    const db = await mirrorOpenDb();
    try { await new Promise((res, rej) => { const tx = db.transaction(MIRROR_STORE, 'readwrite'); tx.objectStore(MIRROR_STORE).put(val, key); tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); }
    finally { db.close(); }
  } catch (e) { mirrorMemStore.set(key, val); }
}
const mirrorStoreKey = cfg => 'state:' + mirrorHash(`${cfg.url}|${cfg.syncKey}`);

// ---------- HTTP ----------
function mirrorBase(cfg) { return cfg.url.replace(/\/$/, '') + '/rest/v1/'; }

const mirrorCleanBarcode = v => {
  const s = String(v ?? '').trim();
  return s ? s : null;
};

function matMirrorFormat23505Message(err, m) {
  const msg = String((err && err.message) || '');
  const details = String((err && err.details) || '');
  const hint = String((err && err.hint) || '');
  const hay = `${msg} ${details} ${hint}`.toLowerCase();
  if (hay.includes('materials_barcode_unique_idx') || hay.includes('barcode')) {
    const bc = m && m.barcode ? String(m.barcode).trim() : '';
    return bc
      ? `Barcode/EAN „${bc}“ ist bereits vergeben (Constraint materials_barcode_unique_idx).`
      : 'Barcode/EAN ist bereits bei einem anderen Artikel vergeben (Constraint materials_barcode_unique_idx).';
  }
  if (hay.includes('materials_article_no_unique_idx') || hay.includes('article_no')) {
    const no = m && m.articleNo ? String(m.articleNo) : '';
    return no
      ? `Artikelnummer „${no}“ ist bereits vergeben (Constraint materials_article_no_unique_idx).`
      : 'Artikelnummer ist bereits vergeben (Constraint materials_article_no_unique_idx).';
  }
  if (hay.includes('materials_user_id_id_uidx')) {
    return 'Eintrag konnte wegen Konflikt auf (user_id, id) nicht gespeichert werden (Constraint materials_user_id_id_uidx).';
  }
  if (hay.includes('materials_pkey')) {
    return 'Eintrag konnte wegen Konflikt auf (sync_key, id) nicht gespeichert werden (Constraint materials_pkey).';
  }
  const extra = details || msg || 'Eindeutigkeitsverletzung';
  return `Speichern in Supabase blockiert (Constraint 23505): ${extra}`;
}

async function mirrorRequest(cfg, method, path, body, extraHeaders = {}) {
  const res = await fetchSyncWithTimeout(mirrorBase(cfg) + path, {
    method,
    headers: buildSyncHeaders(cfg, { 'Content-Type': 'application/json', ...extraHeaders }),
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  }, 30000);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const e = new Error(err.message || `HTTP ${res.status}`);
    e.status = res.status; e.code = err.code || '';
    e.details = err.details || ''; e.hint = err.hint || ''; e.rawError = err;
    e.missing = res.status === 404 || e.code === 'PGRST205' || e.code === '42P01' || e.code === 'PGRST204' || e.code === '42703'; // Tabelle oder Spalte fehlt
    e.isUniqueViolation = e.code === '23505';
    throw e;
  }
  const prefer = String(extraHeaders.Prefer || '');
  if (prefer.includes('return=representation')) {
    return res.json().catch(() => null);
  }
  return null;
}

// ---------- Offline-Outbox (public.materials: insert, update, delete) ----------
const MAT_OUTBOX_HARD_CODES = new Set(['23505', '23503', '42501', '23502', '23514', '22P02']);

function matOutboxLoad() {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(MAT_OUTBOX_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter(x => x && x.id && x.sync_key && x.op) : [];
  } catch (e) {
    return [];
  }
}

function matOutboxSave(queue) {
  try {
    if (typeof localStorage === 'undefined') return;
    if (!queue || !queue.length) localStorage.removeItem(MAT_OUTBOX_KEY);
    else localStorage.setItem(MAT_OUTBOX_KEY, JSON.stringify(queue));
  } catch (e) {
    console.warn('matOutboxSave fehlgeschlagen:', e);
  }
}

function matOutboxCount() {
  return matOutboxLoad().length;
}

function matOutboxPendingIds(syncKey) {
  const q = matOutboxLoad();
  return new Set(q.filter(e => !syncKey || e.sync_key === syncKey).map(e => e.id));
}

function matOutboxIsHardError(err) {
  if (!err) return false;
  const code = String(err.code || '').trim();
  if (code && MAT_OUTBOX_HARD_CODES.has(code)) return true;
  const status = Number(err.status || 0);
  if (status >= 400 && status < 500 && status !== 429 && status !== 408) return true;
  return false;
}

function matOutboxIsRetryableError(err) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  if (typeof isAppOffline === 'function' && isAppOffline()) return true;
  if (!err) return false;
  if (matOutboxIsHardError(err)) return false;
  const status = Number(err.status || 0);
  if (status >= 500 || status === 429 || status === 408 || status === 0) return true;
  const name = String(err.name || '').toLowerCase();
  const msg = String(err.message || '').toLowerCase();
  if (name === 'aborterror' || name === 'typeerror') return true;
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('load failed') || msg.includes('timeout') || msg.includes('timed out') || msg.includes('aborted')) {
    return true;
  }
  return false;
}

function matOutboxCleanPayload(op, raw) {
  if (op === 'delete') {
    return { deleted_at: (raw && raw.deleted_at) ? String(raw.deleted_at) : new Date().toISOString() };
  }
  const p = raw && typeof raw === 'object' ? { ...raw } : {};
  delete p.id;
  delete p.sync_key;
  delete p.user_id;
  delete p.article_no;
  if (Object.prototype.hasOwnProperty.call(p, 'barcode')) {
    p.barcode = mirrorCleanBarcode(p.barcode);
  }
  return p;
}

function matOutboxFormatErrorMessage(err, m) {
  if (err && (err.isUniqueViolation || err.code === '23505')) {
    return matMirrorFormat23505Message(err, m);
  }
  const code = err && err.code ? String(err.code) : '';
  const details = err && err.details ? String(err.details) : '';
  const msg = err && err.message ? String(err.message) : 'Fehler beim Speichern in Supabase';
  if (details && !msg.includes(details)) return code ? `${msg} (${code}): ${details}` : `${msg}: ${details}`;
  return code && !msg.includes(code) ? `${msg} (${code})` : msg;
}

function matOutboxRemove(syncKey, id) {
  const q = matOutboxLoad();
  const next = q.filter(e => !(e.sync_key === syncKey && e.id === id));
  if (next.length !== q.length) matOutboxSave(next);
}

// Deduplizierung / Merge für (sync_key, id):
// - update auf update -> payload zusammenführen (ein update)
// - update auf insert -> Änderungen in bestehenden insert mergen (ein insert)
// - delete auf insert -> beide ersatzlos entfernen (Artikel war nie auf dem Server)
// - delete auf update -> update durch delete ersetzen
function matOutboxEnqueue({ op, sync_key, id, payload, client_updated_at }) {
  const ts = client_updated_at || new Date().toISOString();
  const clean = matOutboxCleanPayload(op, payload);
  const queue = matOutboxLoad();
  const idx = queue.findIndex(e => e.sync_key === sync_key && e.id === id);

  if (idx === -1) {
    const entry = { op, sync_key, id, payload: clean, client_updated_at: ts };
    queue.push(entry);
    matOutboxSave(queue);
    return { queued: true, droppedInsert: false, entry };
  }

  const cur = queue[idx];
  if (op === 'update' && cur.op === 'update') {
    cur.payload = matOutboxCleanPayload('update', { ...(cur.payload || {}), ...clean });
    cur.client_updated_at = ts;
    matOutboxSave(queue);
    return { queued: true, droppedInsert: false, entry: cur };
  }
  if (op === 'update' && cur.op === 'insert') {
    cur.payload = matOutboxCleanPayload('insert', { ...(cur.payload || {}), ...clean });
    cur.client_updated_at = ts;
    matOutboxSave(queue);
    return { queued: true, droppedInsert: false, entry: cur };
  }
  if (op === 'delete' && cur.op === 'insert') {
    queue.splice(idx, 1);
    matOutboxSave(queue);
    return { queued: false, droppedInsert: true, entry: null };
  }
  if (op === 'delete' && (cur.op === 'update' || cur.op === 'delete')) {
    const entry = { op: 'delete', sync_key, id, payload: clean, client_updated_at: ts };
    queue[idx] = entry;
    matOutboxSave(queue);
    return { queued: true, droppedInsert: false, entry };
  }
  const entry = { op, sync_key, id, payload: clean, client_updated_at: ts };
  queue[idx] = entry;
  matOutboxSave(queue);
  return { queued: true, droppedInsert: false, entry };
}

function matOutboxApplyServerRow(m, row) {
  if (!m) return;
  if (row) {
    if (row.article_no !== undefined && row.article_no !== null && Number(row.article_no) > 0) {
      m.articleNo = Number(row.article_no);
    }
    if (row.updated_at) {
      m.updatedAt = String(row.updated_at);
      const inv = m.invKey && state.inventory ? state.inventory[m.invKey] : null;
      if (inv) inv.lastUpdated = m.updatedAt;
    }
    if (row.barcode !== undefined) {
      m.barcode = mirrorCleanBarcode(row.barcode);
    }
  }
  delete m._syncStatus;
  delete m._syncError;
  delete m._awaitingServerArticleNo;
}

function matOutboxNewUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  if (typeof matUuid4 === 'function') return matUuid4();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function matOutboxFinalizeLocalDelete(id) {
  (state.materialEans || []).filter(e => e && e.materialId === id).forEach(e => {
    if (e.id && typeof markDeletedId === 'function') markDeletedId(e.id);
  });
  state.materialEans = (state.materialEans || []).filter(e => !(e && e.materialId === id));
  state.materials = (state.materials || []).filter(x => !(x && x.id === id));
  if (typeof markDeletedId === 'function') markDeletedId(id);
}

// Einzelnen Stammsatz sauber per .update() (PATCH) bzw. bei Neuanlage per .insert() (POST) speichern
// und serverseitiges article_no / updated_at übernehmen (.select().single()-Äquivalent).
// Bei Offline / temporärem Fehler wird der Vorgang dedupliziert in materials_pending_updates eingereiht.
// Harte Fehler (z. B. 23505, 23503, 42501) werden NICHT gequeuet und sofort gemeldet.
async function matMirrorSaveSingle(m, opts = {}) {
  if (!m || !matIsUuid(m.id)) return { ok: false, skipped: true };
  // 3-Ebenen-Schutz: globale Artikel (user_id IS NULL / is_global = true) niemals direkt mutieren
  if (typeof tierIsGlobalArticle === 'function' && tierIsGlobalArticle(m)) {
    if (typeof tierSaveArticleOverride === 'function') {
      const ovRes = await tierSaveArticleOverride(m.globalArticleId || m.id, {
        aliasName: opts.aliasName !== undefined ? opts.aliasName : (m.globalName && m.name !== m.globalName ? m.name : undefined),
        personalCategory: opts.personalCategory !== undefined ? opts.personalCategory : m.category,
        minStock: opts.minStock !== undefined ? opts.minStock : m.min_stock
      });
      return { ok: ovRes.ok !== false, mode: 'user_article_settings', override: ovRes.override };
    }
    return { ok: false, hardError: true, code: '42501', userMessage: 'Globale Stammdaten sind schreibgeschützt. Änderungen werden als persönliches Override gespeichert.' };
  }
  if (typeof matMirrorEnabled !== 'function' || !matMirrorEnabled()) return { ok: false, skipped: true };
  const cfg = typeof getSyncConfig === 'function' ? getSyncConfig() : {};
  if (!cfg || !cfg.syncKey) return { ok: false, skipped: true };

  const mode = opts.mode === 'insert' ? 'insert' : 'update';
  const built = matMirrorBuildRows().materials.find(r => r.id === m.id);
  if (!built) return { ok: false, skipped: true };
  const cleanPayload = matOutboxCleanPayload(mode, built);
  const nowIso = new Date().toISOString();

  // Offline: direkt in Outbox einreihen
  if ((typeof navigator !== 'undefined' && navigator.onLine === false) || (typeof isAppOffline === 'function' && isAppOffline())) {
    if (mode === 'insert') {
      m.articleNo = null;
      m._awaitingServerArticleNo = true;
    }
    m._syncStatus = 'pending';
    delete m._syncError;
    matOutboxEnqueue({ op: mode, sync_key: cfg.syncKey, id: m.id, payload: cleanPayload, client_updated_at: nowIso });
    if (typeof saveState === 'function') saveState();
    matMirrorUpdateStatusUi();
    return { ok: true, queued: true, offline: true, mode };
  }

  // Wenn für diesen Artikel bereits ein lokaler insert in der Queue liegt, Update dort einmergen und direkt flushen
  const existing = matOutboxLoad().find(e => e.sync_key === cfg.syncKey && e.id === m.id);
  if (mode === 'update' && existing && existing.op === 'insert') {
    m._syncStatus = 'pending';
    delete m._syncError;
    matOutboxEnqueue({ op: 'update', sync_key: cfg.syncKey, id: m.id, payload: cleanPayload, client_updated_at: nowIso });
    if (typeof saveState === 'function') saveState();
    await flushMaterialsOutbox();
    const after = typeof matById === 'function' ? matById(m.id) : null;
    if (after && after._syncStatus === 'error') {
      return { ok: false, hardError: true, userMessage: after._syncError || 'Fehler beim Synchronisieren' };
    }
    return { ok: true, queued: !!(after && after._syncStatus === 'pending'), mode: 'insert' };
  }

  try {
    const doInsert = async () => {
      const insertPayload = { ...cleanPayload, id: m.id, sync_key: cfg.syncKey };
      delete insertPayload.user_id;
      delete insertPayload.article_no; // DB-Sequence vergibt article_no automatisch
      const insData = await mirrorRequest(cfg, 'POST', 'materials', insertPayload, {
        'Prefer': 'return=representation'
      });
      const insRow = Array.isArray(insData) ? insData[0] : insData;
      matOutboxApplyServerRow(m, insRow);
      matOutboxRemove(cfg.syncKey, m.id);
      if (typeof saveState === 'function') saveState();
      matMirrorUpdateStatusUi();
      return { ok: true, mode: 'insert', row: insRow };
    };
    if (mode === 'insert') {
      return await doInsert();
    }
    const path = `materials?sync_key=eq.${encodeURIComponent(cfg.syncKey)}&id=eq.${encodeURIComponent(m.id)}`;
    const data = await mirrorRequest(cfg, 'PATCH', path, cleanPayload, {
      'Prefer': 'return=representation'
    });
    const rows = Array.isArray(data) ? data : (data ? [data] : []);
    if (!rows.length) {
      return await doInsert();
    }
    const row = rows[0];
    matOutboxApplyServerRow(m, row);
    matOutboxRemove(cfg.syncKey, m.id);
    if (typeof saveState === 'function') saveState();
    matMirrorUpdateStatusUi();
    return { ok: true, mode: 'update', row };
  } catch (e) {
    console.error('matMirrorSaveSingle Supabase-Fehler:', e && e.rawError ? e.rawError : e);
    if (matOutboxIsHardError(e)) {
      const isUnique = !!(e && (e.isUniqueViolation || e.code === '23505'));
      return {
        ok: false,
        hardError: true,
        error: e && e.message ? e.message : 'Fehler',
        details: (e && e.details) || '',
        hint: (e && e.hint) || '',
        code: (e && e.code) || '',
        isUniqueViolation: isUnique,
        userMessage: matOutboxFormatErrorMessage(e, m)
      };
    }
    if (matOutboxIsRetryableError(e)) {
      if (mode === 'insert') {
        m.articleNo = null;
        m._awaitingServerArticleNo = true;
      }
      m._syncStatus = 'pending';
      delete m._syncError;
      matOutboxEnqueue({ op: mode, sync_key: cfg.syncKey, id: m.id, payload: cleanPayload, client_updated_at: nowIso });
      if (typeof saveState === 'function') saveState();
      matMirrorUpdateStatusUi();
      return {
        ok: true,
        queued: true,
        mode,
        userMessage: 'Offline/temporärer Fehler – Änderung für späteren Sync vorgemerkt.'
      };
    }
    return {
      ok: false,
      error: e && e.message ? e.message : 'Fehler',
      details: (e && e.details) || '',
      hint: (e && e.hint) || '',
      code: (e && e.code) || '',
      isUniqueViolation: !!(e && e.isUniqueViolation),
      userMessage: matOutboxFormatErrorMessage(e, m)
    };
  }
}

// Soft-Delete (deleted_at) eines Stammsatzes mit Offline-Outbox:
// - Löschen eines noch nicht gesyncten insert -> ersatzlos aus Queue entfernen (kein Request!)
// - Offline/temporärer Fehler -> deleted_at optimistisch setzen & delete in Queue
// - Harter Fehler -> NICHT queuen, Aufrufer rollt lokal zurück
async function matMirrorDeleteSingle(m) {
  if (!m || !matIsUuid(m.id)) return { ok: true, skipped: true };
  if (typeof tierIsGlobalArticle === 'function' && tierIsGlobalArticle(m)) {
    return { ok: false, hardError: true, code: '42501', userMessage: 'Globale Stammdaten können nicht gelöscht werden.' };
  }
  if (typeof matMirrorEnabled !== 'function' || !matMirrorEnabled()) return { ok: true, skipped: true };
  const cfg = typeof getSyncConfig === 'function' ? getSyncConfig() : {};
  if (!cfg || !cfg.syncKey) return { ok: true, skipped: true };

  const deletedAt = new Date().toISOString();
  const existing = matOutboxLoad().find(e => e.sync_key === cfg.syncKey && e.id === m.id);
  if (existing && existing.op === 'insert') {
    matOutboxEnqueue({ op: 'delete', sync_key: cfg.syncKey, id: m.id, payload: { deleted_at: deletedAt }, client_updated_at: deletedAt });
    matMirrorUpdateStatusUi();
    return { ok: true, droppedInsert: true, deletedAt };
  }

  if ((typeof navigator !== 'undefined' && navigator.onLine === false) || (typeof isAppOffline === 'function' && isAppOffline())) {
    m.deleted_at = deletedAt;
    m._syncStatus = 'pending';
    delete m._syncError;
    matOutboxEnqueue({ op: 'delete', sync_key: cfg.syncKey, id: m.id, payload: { deleted_at: deletedAt }, client_updated_at: deletedAt });
    if (typeof saveState === 'function') saveState();
    matMirrorUpdateStatusUi();
    return { ok: true, queued: true, offline: true, deletedAt };
  }

  try {
    const path = `materials?sync_key=eq.${encodeURIComponent(cfg.syncKey)}&id=eq.${encodeURIComponent(m.id)}`;
    const data = await mirrorRequest(cfg, 'PATCH', path, { deleted_at: deletedAt }, {
      'Prefer': 'return=representation'
    });
    matOutboxRemove(cfg.syncKey, m.id);
    matMirrorUpdateStatusUi();
    const row = Array.isArray(data) ? data[0] : data;
    return { ok: true, deletedAt, row };
  } catch (e) {
    console.error('matMirrorDeleteSingle Supabase-Fehler:', e && e.rawError ? e.rawError : e);
    if (matOutboxIsHardError(e)) {
      return {
        ok: false,
        hardError: true,
        error: e && e.message ? e.message : 'Fehler',
        details: (e && e.details) || '',
        hint: (e && e.hint) || '',
        code: (e && e.code) || '',
        isUniqueViolation: !!(e && e.isUniqueViolation),
        userMessage: matOutboxFormatErrorMessage(e, m)
      };
    }
    if (matOutboxIsRetryableError(e)) {
      m.deleted_at = deletedAt;
      m._syncStatus = 'pending';
      delete m._syncError;
      matOutboxEnqueue({ op: 'delete', sync_key: cfg.syncKey, id: m.id, payload: { deleted_at: deletedAt }, client_updated_at: deletedAt });
      if (typeof saveState === 'function') saveState();
      matMirrorUpdateStatusUi();
      return { ok: true, queued: true, deletedAt };
    }
    return {
      ok: false,
      error: e && e.message ? e.message : 'Fehler',
      details: (e && e.details) || '',
      hint: (e && e.hint) || '',
      code: (e && e.code) || '',
      userMessage: matOutboxFormatErrorMessage(e, m)
    };
  }
}

// FIFO-Abarbeitung der Offline-Outbox mit isFlushing-Lock
async function flushMaterialsOutbox() {
  if (matOutboxFlushing) return { ok: false, skipped: true, reason: 'busy' };
  const initialQueue = matOutboxLoad();
  if (!initialQueue.length) return { ok: true, flushed: 0, remaining: 0, failed: 0 };
  if ((typeof navigator !== 'undefined' && navigator.onLine === false) || (typeof isAppOffline === 'function' && isAppOffline())) {
    return { ok: false, skipped: true, reason: 'offline', remaining: initialQueue.length };
  }
  const cfg = typeof getSyncConfig === 'function' ? getSyncConfig() : {};
  if (!cfg || !cfg.syncKey) {
    return { ok: false, skipped: true, reason: 'no_config', remaining: initialQueue.length };
  }

  matOutboxFlushing = true;
  let flushed = 0;
  let failed = 0;
  let stateChanged = false;
  try {
    while (true) {
      const queue = matOutboxLoad();
      if (!queue.length) break;
      const entry = queue[0];
      const localMat = Array.isArray(state.materials) ? state.materials.find(x => x && x.id === entry.id) : null;
      try {
        let resData = null;
        if (entry.op === 'insert') {
          const insertPayload = {
            ...matOutboxCleanPayload('insert', entry.payload),
            id: entry.id,
            sync_key: entry.sync_key
          };
          delete insertPayload.user_id;
          delete insertPayload.article_no;
          resData = await mirrorRequest(cfg, 'POST', 'materials', insertPayload, {
            'Prefer': 'return=representation'
          });
          const row = Array.isArray(resData) ? resData[0] : resData;
          if (localMat) {
            matOutboxApplyServerRow(localMat, row);
            stateChanged = true;
          }
        } else if (entry.op === 'update') {
          const updatePayload = matOutboxCleanPayload('update', entry.payload);
          const path = `materials?sync_key=eq.${encodeURIComponent(entry.sync_key)}&id=eq.${encodeURIComponent(entry.id)}`;
          resData = await mirrorRequest(cfg, 'PATCH', path, updatePayload, {
            'Prefer': 'return=representation'
          });
          const row = Array.isArray(resData) ? resData[0] : resData;
          if (localMat) {
            matOutboxApplyServerRow(localMat, row);
            stateChanged = true;
          }
        } else if (entry.op === 'delete') {
          const delAt = (entry.payload && entry.payload.deleted_at) ? String(entry.payload.deleted_at) : new Date().toISOString();
          const path = `materials?sync_key=eq.${encodeURIComponent(entry.sync_key)}&id=eq.${encodeURIComponent(entry.id)}`;
          await mirrorRequest(cfg, 'PATCH', path, { deleted_at: delAt }, {
            'Prefer': 'return=representation'
          });
          matOutboxFinalizeLocalDelete(entry.id);
          stateChanged = true;
        }
        // Erfolg: Eintrag entfernen (Queue frisch laden, falls während Request gemerged wurde)
        const curQueue = matOutboxLoad();
        const curIdx = curQueue.findIndex(e => e.sync_key === entry.sync_key && e.id === entry.id && e.op === entry.op && e.client_updated_at === entry.client_updated_at);
        if (curIdx !== -1) curQueue.splice(curIdx, 1);
        else {
          const fallbackIdx = curQueue.findIndex(e => e.sync_key === entry.sync_key && e.id === entry.id);
          if (fallbackIdx !== -1 && curQueue[fallbackIdx].op === entry.op) curQueue.splice(fallbackIdx, 1);
        }
        matOutboxSave(curQueue);
        flushed++;
      } catch (e) {
        if (matOutboxIsHardError(e)) {
          // Harter Fehler (z. B. 23505): nicht endlos neu versuchen, sondern auf _syncStatus='error' setzen
          const errMsg = matOutboxFormatErrorMessage(e, localMat);
          const curQueue = matOutboxLoad();
          const errIdx = curQueue.findIndex(x => x.sync_key === entry.sync_key && x.id === entry.id);
          if (errIdx !== -1) curQueue.splice(errIdx, 1);
          matOutboxSave(curQueue);
          if (localMat) {
            if (entry.op === 'delete') delete localMat.deleted_at;
            localMat._syncStatus = 'error';
            localMat._syncError = errMsg;
            stateChanged = true;
          }
          failed++;
          if (typeof showToast === 'function') showToast(`⚠ Sync-Fehler (${localMat ? localMat.name : entry.id}): ${errMsg}`);
          continue;
        }
        // Temporärer / Netzwerkfehler: Queue-Reihenfolge beibehalten und abbrechen
        break;
      }
    }
    if (stateChanged) {
      if (typeof saveState === 'function') saveState();
      if (typeof render === 'function') render();
    }
    matMirrorUpdateStatusUi();
    return { ok: failed === 0, flushed, failed, remaining: matOutboxCount() };
  } finally {
    matOutboxFlushing = false;
  }
}

// ---------- Abgleich ----------
const matMirrorStatus = { state: 'off', message: '', pushed: 0, total: 0, at: null };
let matMirrorBusy = false, matMirrorDirty = false, matMirrorTimer = null;

function matMirrorSetStatus(st, message, extra = {}) {
  Object.assign(matMirrorStatus, { state: st, message }, extra);
  matMirrorUpdateStatusUi();
}

function matMirrorSchedule(delay = 5000) {
  if (!matMirrorEnabled()) return;
  clearTimeout(matMirrorTimer);
  matMirrorTimer = setTimeout(() => { matMirrorRun(); }, delay);
}

async function matMirrorRun({ force = false } = {}) {
  if (matMirrorBusy) { matMirrorDirty = true; return; }
  if (!force && !matMirrorEnabled()) return;
  const cfg = getSyncConfig();
  if (!cfg.syncKey) { matMirrorSetStatus('error', 'Sync-Key fehlt (Cloud-Sync einrichten).'); return; }
  if (isAppOffline()) { matMirrorSetStatus('offline', typeof t === 'function' ? t('ms.offline') : 'Offline – Abgleich folgt, sobald wieder Empfang da ist.'); return; }
  matMirrorBusy = true;
  matMirrorSetStatus('running', 'Gleiche ab …');
  let pushed = 0, total = 0;
  try {
    if (typeof flushMaterialsOutbox === 'function' && matOutboxCount() > 0) {
      await flushMaterialsOutbox();
    }
    const pendingMatIds = matOutboxPendingIds(cfg.syncKey);
    const rows = matMirrorBuildRows();
    if (pendingMatIds.size) {
      rows.materials = rows.materials.filter(r => !pendingMatIds.has(r.id));
    }
    const skey = mirrorStoreKey(cfg);
    const store = (await mirrorKvGet(skey)) || { hashes: {}, lastOk: null };
    const pendingDocDeletes = [];
    for (const table of MIRROR_TABLES) {
      const map = store.hashes[table] || (store.hashes[table] = {});
      const changed = [];
      rows[table].forEach(r => { const h = mirrorHash(r); if (map[r.id] !== h) changed.push([r, h]); });
      total += rows[table].length;
      for (let i = 0; i < changed.length; i += MIRROR_CHUNK) {
        const chunk = changed.slice(i, i + MIRROR_CHUNK);
        await mirrorRequest(cfg, 'POST', `${table}?on_conflict=sync_key,id`, chunk.map(([r]) => ({ sync_key: cfg.syncKey, ...r })),
          { 'Prefer': 'resolution=merge-duplicates,return=minimal' });
        chunk.forEach(([r, h]) => { map[r.id] = h; });
        pushed += chunk.length;
        await mirrorKvPut(skey, store); // Fortschritt sichern (Abbruch bei langem Erst-Abgleich verliert nichts)
        matMirrorSetStatus('running', `Gleiche ab … ${pushed} Zeilen gesendet`, { pushed, total });
      }
      // Entfernte Zeilen: Materialien weich löschen, Stücklistenpositionen löschen (Belege sind unveränderlich)
      const live = new Set(rows[table].map(r => r.id));
      const gone = Object.keys(map).filter(id => !live.has(id));
      if (gone.length && table === 'materials') {
        for (const id of gone) {
          await mirrorRequest(cfg, 'PATCH', `materials?sync_key=eq.${encodeURIComponent(cfg.syncKey)}&id=eq.${id}`, { deleted_at: new Date().toISOString() }, { 'Prefer': 'return=minimal' });
          delete map[id];
        }
      } else if (gone.length && table === 'material_documents') {
        // Entfernt durch die Belegbereinigung (0-€-Direktverzehr in WA-Beleg zusammengeführt). Löschen erst NACH dem Upsert der
        // Positionen (die umgehängten Zeilen hängen dann schon am WA-Beleg), Rest löscht der Cascade.
        pendingDocDeletes.push(...gone);
      } else if (gone.length && table === 'bom_items') {
        for (let i = 0; i < gone.length; i += MIRROR_CHUNK) {
          const ids = gone.slice(i, i + MIRROR_CHUNK);
          await mirrorRequest(cfg, 'DELETE', `bom_items?sync_key=eq.${encodeURIComponent(cfg.syncKey)}&id=in.(${ids.join(',')})`, undefined, { 'Prefer': 'return=minimal' });
          ids.forEach(id => { delete map[id]; });
        }
      }
    }
    const docMap = store.hashes.material_documents || {};
    for (let i = 0; i < pendingDocDeletes.length; i += MIRROR_CHUNK) {
      const ids = pendingDocDeletes.slice(i, i + MIRROR_CHUNK);
      await mirrorRequest(cfg, 'DELETE', `material_documents?sync_key=eq.${encodeURIComponent(cfg.syncKey)}&id=in.(${ids.join(',')})`, undefined, { 'Prefer': 'return=minimal' });
      ids.forEach(id => { delete docMap[id]; });
    }
    store.lastOk = new Date().toISOString();
    await mirrorKvPut(skey, store);
    matMirrorSetStatus('ok', pushed ? (typeof t === 'function' ? t('ms.sentRows', { count: pushed }) : `${pushed} Zeilen gesendet`) : (typeof t === 'function' ? t('ms.allUpToDate') : 'Alles aktuell'), { pushed, total, at: store.lastOk });
  } catch (e) {
    if (e && e.missing) matMirrorSetStatus('missing', typeof t === 'function' ? t('ms.tablesMissing') : 'Tabellen/Spalten fehlen – SQL im Supabase-SQL-Editor ausführen („Tabellen-SQL“), danach „Jetzt abgleichen“.', { pushed, total });
    else matMirrorSetStatus('error', typeof t === 'function' ? t('ms.syncErr', { msg: e && e.message ? e.message : t('common.error') }) : `Abgleich fehlgeschlagen: ${e && e.message ? e.message : 'Fehler'} – wird später erneut versucht.`, { pushed, total });
  } finally {
    matMirrorBusy = false;
    if (matMirrorDirty) { matMirrorDirty = false; matMirrorSchedule(3000); }
  }
}

// ---------- Oberfläche (Karte im Food-Zahnrad) ----------
function matMirrorStatusText() {
  const s = matMirrorStatus;
  if (!matMirrorEnabled()) return typeof t === 'function' ? t('ms.statusOff') : 'Aus – lokale Daten werden nicht in Tabellen gespiegelt.';
  const when = s.at ? (typeof t === 'function' ? t('ms.lastSync', { when: new Date(s.at).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) }) : ` · letzter Abgleich ${new Date(s.at).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`) : '';
  const pendCnt = typeof matOutboxCount === 'function' ? matOutboxCount() : 0;
  const pendTxt = pendCnt ? ` · ${pendCnt} ausstehend` : '';
  if (s.state === 'ok') return `${s.message}${s.total ? (typeof t === 'function' ? t('ms.mirroredRows', { total: s.total }) : ` · ${s.total} Zeilen gespiegelt`) : ''}${pendTxt}${when}`;
  return (s.message || (typeof t === 'function' ? t('ms.ready') : 'Bereit.')) + when;
}

function matMirrorUpdateStatusUi() {
  const el = typeof document !== 'undefined' ? document.getElementById('mat-mirror-status') : null;
  if (!el) return;
  el.textContent = matMirrorStatusText();
  el.className = 'text-[11px] ' + (matMirrorStatus.state === 'error' || matMirrorStatus.state === 'missing' ? 'text-cyan-300' : 'text-zinc-300');
}

function matMirrorRenderCard() {
  const on = matMirrorEnabled();
  return `
    <div class="p-3.5 rounded-2xl border bg-zinc-900/90 border-border space-y-2">
      <div class="flex items-center justify-between gap-2">
        <div class="text-xs font-semibold text-white">${typeof t === 'function' ? t('ms.cardTitle') : 'Relationaler Spiegel (Supabase)'}</div>
        <button type="button" onclick="matMirrorToggle()" class="px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 ${on ? 'bg-cyan-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400'}">${on ? (typeof t === 'function' ? t('ms.on') : 'An') : (typeof t === 'function' ? t('ms.off') : 'Aus')}</button>
      </div>
      <div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('ms.cardDesc') : 'Stammdaten, Stücklisten und Materialbelege zusätzlich in Tabellen (Auswertungen, Power BI). Die App arbeitet weiter lokal zuerst.'}</div>
      <div id="mat-mirror-status" class="text-[11px] text-zinc-300">${matMirrorStatusText()}</div>
      <div class="flex gap-2">
        ${on ? `<button type="button" onclick="matMirrorNow()" class="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold">${typeof t === 'function' ? t('ms.syncNow') : 'Jetzt abgleichen'}</button>` : ''}
        <button type="button" onclick="matMirrorShowSql()" class="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold">${typeof t === 'function' ? t('ms.tableSql') : 'Tabellen-SQL'}</button>
      </div>
    </div>`;
}

function matMirrorToggle() {
  const on = !matMirrorEnabled();
  matMirrorSetEnabled(on);
  if (on) matMirrorRun({ force: true }); else matMirrorSetStatus('off', '');
  if (typeof openFoodTabSettingsModal === 'function') openFoodTabSettingsModal();
}

function matMirrorNow() { matMirrorRun({ force: true }); }

function matMirrorShowSql() {
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${typeof t === 'function' ? t('ms.tableSql') : 'Tabellen-SQL'}</h3>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('ms.sqlDesc') : 'Einmalig im Supabase-SQL-Editor ausführen, danach „Jetzt abgleichen“.'}</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <pre class="max-h-72 overflow-auto rounded-xl bg-zinc-950 border border-border p-3 text-[10px] leading-snug text-zinc-300 whitespace-pre">${invEsc(MIRROR_SQL)}</pre>
      <button type="button" onclick="matMirrorCopySql()" class="w-full py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs">${typeof t === 'function' ? t('ms.copySql') : 'SQL kopieren'}</button>
    </div>`);
}

function matMirrorCopySql() {
  const done = () => { if (typeof showToast === 'function') showToast('SQL kopiert'); };
  const fallback = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([MIRROR_SQL], { type: 'text/plain' }));
    a.download = 'ember-material-schema.sql';
    document.body.appendChild(a); a.click(); a.remove();
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(MIRROR_SQL).then(done, fallback);
  else fallback();
}

// Supabase-Fallback für Barcode-Direktsprung: sucht zuerst in public.material_eans, dann in public.materials.
// Übernimmt einen Treffer direkt in den lokalen Cache (state.materials / state.materialEans).
async function matMirrorLookupByEan(rawEan) {
  const clean = typeof matEanClean === 'function' ? matEanClean(rawEan) : String(rawEan || '').replace(/\D/g, '');
  if (!clean) return null;
  if (typeof isAppOffline === 'function' && isAppOffline()) return null;
  const cfg = typeof getSyncConfig === 'function' ? getSyncConfig() : null;
  if (!cfg || !cfg.syncKey) return null;
  const vars = typeof matEanVariants === 'function' ? matEanVariants(clean) : [clean];
  if (!vars.length) return null;
  const inList = `(${vars.map(v => encodeURIComponent(v)).join(',')})`;
  const sk = encodeURIComponent(cfg.syncKey);
  const headers = { Prefer: 'return=representation' };
  let row = null;
  try {
    const eanRows = await mirrorRequest(cfg, 'GET', `material_eans?sync_key=eq.${sk}&ean=in.${inList}&select=material_id,ean&limit=1`, undefined, headers);
    if (Array.isArray(eanRows) && eanRows[0] && eanRows[0].material_id) {
      const mRows = await mirrorRequest(cfg, 'GET', `materials?sync_key=eq.${sk}&id=eq.${encodeURIComponent(eanRows[0].material_id)}&deleted_at=is.null&limit=1`, undefined, headers);
      if (Array.isArray(mRows) && mRows[0]) row = mRows[0];
    }
  } catch (_) {}
  if (!row) {
    try {
      const mRows = await mirrorRequest(cfg, 'GET', `materials?sync_key=eq.${sk}&barcode=in.${inList}&deleted_at=is.null&limit=1`, undefined, headers);
      if (Array.isArray(mRows) && mRows[0]) row = mRows[0];
    } catch (_) {}
  }
  // 3-Ebenen-Fallback: globalen Katalog (user_id IS NULL, is_global = true) lesen und mit Overrides mergen
  if (!row && typeof tierLookupGlobalByBarcode === 'function') {
    const globalMerged = await tierLookupGlobalByBarcode(clean);
    if (globalMerged && globalMerged.id) return globalMerged;
  }
  if (!row || !row.id) return null;
  if (typeof matEnsureState === 'function') matEnsureState();
  let local = (state.materials || []).find(x => x && x.id === row.id) || null;
  if (!local) {
    const unit = row.base_unit === 'ml' ? 'ml' : (row.base_unit || 'g');
    const rec = {
      id: row.id,
      ...(row.article_no != null ? { articleNo: Number(row.article_no) } : {}),
      key: row.key || (typeof matSlug === 'function' ? matSlug(row.name || clean) : clean),
      name: String(row.name || 'Artikel'),
      materialType: row.material_type === 'RECIPE' ? 'RECIPE' : 'RAW',
      baseUnit: unit,
      yieldQuantity: Number(row.yield_quantity) || 100,
      macrosPerYield: {
        kcal: Number(row.kcal_per_yield) || 0,
        protein: Number(row.protein_per_yield) || 0,
        carbs: Number(row.carbs_per_yield) || 0,
        fat: Number(row.fat_per_yield) || 0
      },
      movingAvgPrice: Number(row.moving_avg_price) || 0,
      stockQuantity: Number(row.stock_quantity) || 0,
      ...(Number(row.unit_weight_g) > 0 ? { unit_weight_g: Number(row.unit_weight_g) } : {}),
      ...(Number(row.unit_volume_ml) > 0 ? { unit_volume_ml: Number(row.unit_volume_ml) } : {}),
      ...(row.unit_label ? { unitLabel: String(row.unit_label) } : {}),
      barcode: row.barcode || clean,
      recipeId: row.recipe_id || null,
      invKey: row.inv_key || null,
      aliases: Array.isArray(row.aliases) ? row.aliases : [],
      createdAt: row.created_at || new Date().toISOString(),
      updatedAt: row.updated_at || new Date().toISOString()
    };
    state.materials.push(rec);
    local = rec;
  } else if (!local.barcode && (row.barcode || clean)) {
    local.barcode = row.barcode || clean;
  }
  if (typeof matAddEan === 'function' && (!local.barcode || !vars.includes(matEanClean(local.barcode)))) {
    matAddEan(local.id, clean);
  }
  if (typeof saveState === 'function') saveState();
  return local;
}

// Start: letzten Stand anzeigen und (falls aktiv) abgleichen; bei wiederkehrendem Empfang erneut
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const cfg = getSyncConfig();
    const store = cfg.syncKey ? await mirrorKvGet(mirrorStoreKey(cfg)) : null;
    if (store && store.lastOk) matMirrorStatus.at = store.lastOk;
  } catch (e) {}
  if (typeof flushMaterialsOutbox === 'function' && matOutboxCount() > 0) {
    flushMaterialsOutbox();
  }
  matMirrorSchedule(8000);
});
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('online', () => {
  if (typeof flushMaterialsOutbox === 'function') flushMaterialsOutbox();
  matMirrorSchedule(2000);
});
