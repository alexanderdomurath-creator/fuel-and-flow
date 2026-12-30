// =====================================================================
// Materialstamm (Phase 0/1 der Materialstamm- & Stücklisten-Architektur)
// Wird nach belege.js geladen und nutzt deren Helfer (invSlug, invRound …).
//
// State-Felder (defensiv über normalizeInventoryState initialisiert, Merge in mergeCloudStates):
//   materials[]  – Stammsätze, materialType 'RAW' | 'RECIPE'; Nährwerte/Preis je yieldQuantity
//   bomItems[]   – Stücklistenpositionen (ab Phase 2 befüllt)
//   schemaVersion – Migrationsstand (MAT_SCHEMA_VERSION)
//
// Phase 1: Der Stamm wird ohne Zutun angelegt (auch bei deaktiviertem Inventar-Modul), verändert aber
// KEINEN Bestand. Quelle der Wahrheit für Bestand/Ø-Preis bleibt bis Phase 3 state.inventory;
// stockQuantity/movingAvgPrice am Material sind bis dahin nur eine Momentaufnahme der Migration.
// IDs sind UUIDv5 aus einem stabilen Schlüssel (material:<barcode|slug>, material:R-<rec.id>), damit zwei Geräte beim Merge
// dieselben Materialien ergeben; der Schlüssel steht zusätzlich im Feld key.
// =====================================================================

const MAT_SCHEMA_VERSION = 3; // 2 = Materialstamm, 3 = UUID-IDs
const MAT_BACKUP_DB = 'fuel_and_flow_backups';
const MAT_BACKUP_STORE = 'backups';
const MAT_ARTICLE_NO_START = 10001;

function matNormalizeArticleNo(v) {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function matFormatArticleNo(mOrNo) {
  const raw = (mOrNo && typeof mOrNo === 'object') ? (mOrNo.articleNo ?? mOrNo.article_no) : mOrNo;
  const n = matNormalizeArticleNo(raw);
  return n !== null ? String(n) : '–';
}

function matSyncBadgeHtml(m) {
  if (!m || !m._syncStatus) return '';
  if (m._syncStatus === 'pending') {
    return `<span class="shrink-0 px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-semibold" title="Änderung wird synchronisiert, sobald wieder Verbindung besteht">Ausstehend</span>`;
  }
  if (m._syncStatus === 'error') {
    const msg = m._syncError ? String(m._syncError) : 'Synchronisierung fehlgeschlagen';
    return `<span class="shrink-0 px-1.5 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/40 text-rose-300 text-[10px] font-semibold" title="${typeof invEsc === 'function' ? invEsc(msg) : msg}">Sync-Fehler</span>`;
  }
  return '';
}

function matFormatUpdatedAt(iso) {
  if (!iso) return '–';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '–';
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
  return d.toLocaleString(loc, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function matNextArticleNo(st = state) {
  let max = MAT_ARTICLE_NO_START - 1;
  ((st && st.materials) || []).forEach(m => {
    const n = m ? matNormalizeArticleNo(m.articleNo ?? m.article_no) : null;
    if (n !== null && n > max) max = n;
  });
  return max + 1;
}

// Weist fehlende rein numerische articleNo deterministisch zu und löst seltene Merge-Kollisionen auf.
function matEnsureArticleNos(st = state) {
  if (!st || !Array.isArray(st.materials)) return false;
  let changed = false;
  const used = new Set();
  let max = MAT_ARTICLE_NO_START - 1;
  st.materials.forEach(m => {
    if (!m) return;
    const n = matNormalizeArticleNo(m.articleNo ?? m.article_no);
    if (n !== null) {
      if (m.articleNo !== n) { m.articleNo = n; changed = true; }
      if (n > max) max = n;
    }
  });
  const ordered = [...st.materials].filter(Boolean).sort((a, b) => {
    const ta = String(a.createdAt || '');
    const tb = String(b.createdAt || '');
    return ta.localeCompare(tb) || String(a.id || '').localeCompare(String(b.id || ''));
  });
  ordered.forEach(m => {
    if (m._awaitingServerArticleNo || (m._syncStatus === 'pending' && m.articleNo === null)) return;
    const n = matNormalizeArticleNo(m.articleNo);
    if (n !== null && !used.has(n)) {
      used.add(n);
      return;
    }
    max = Math.max(max + 1, MAT_ARTICLE_NO_START);
    while (used.has(max)) max++;
    m.articleNo = max;
    used.add(max);
    changed = true;
  });
  return changed;
}

function matCopyArticleNo(no) {
  const txt = matFormatArticleNo(no);
  if (!txt || txt === '–') return;
  if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => {
      if (typeof showToast === 'function') showToast(`Artikelnummer ${txt} kopiert`);
    }).catch(() => {});
  } else if (typeof showToast === "function") {
    showToast(`Artikelnummer: ${txt}`);
  }
}

// Case-insensitive getrimmte Duplikat-Suche für Artikelnamen (Warnung, ohne exceptId)
function matFindNameDuplicates(name, exceptId = null, st = state) {
  const clean = String(name || '').trim().toLowerCase();
  if (!clean) return [];
  return ((st && st.materials) || []).filter(x => x && x.id !== exceptId && String(x.name || "").trim().toLowerCase() === clean);
}

// Harte Duplikat-Suche für Barcode/EAN (normalisiert inkl. UPC-A/EAN-13-Varianten, ohne exceptId)
function matFindBarcodeOwner(rawEan, exceptId = null, st = state) {
  const clean = matEanClean(rawEan);
  if (!clean) return null;
  const owner = matByBarcode(clean, st);
  return (owner && owner.id !== exceptId) ? owner : null;
}

function matEnsureState(st = state) {
  if (!Array.isArray(st.materials)) st.materials = [];
  if (!Array.isArray(st.bomItems)) st.bomItems = [];
  if (!Array.isArray(st.materialEans)) st.materialEans = [];
  const seen = new Set(st.materialEans.map(e => e && e.ean).filter(Boolean));
  const nowIso = new Date().toISOString();
  st.materials.forEach(m => {
    if (!m || !m.id || !m.barcode) return;
    const ean = String(m.barcode).replace(/\D/g, '');
    if (!ean || seen.has(ean)) return;
    seen.add(ean);
    st.materialEans.push({
      id: typeof matUuid === 'function' ? matUuid('ean:' + ean) : 'ean-' + ean,
      materialId: m.id,
      ean,
      createdAt: m.createdAt || nowIso,
      updatedAt: m.updatedAt || nowIso
    });
  });
  matEnsureArticleNos(st);
  return st;
}

function matEanClean(raw) { return String(raw || '').replace(/\D/g, ''); }

function matEanVariants(raw) {
  if (typeof eanVariants === 'function') return eanVariants(raw);
  const s = matEanClean(raw);
  const out = [];
  const add = v => { if (v && !out.includes(v)) out.push(v); };
  add(s);
  if (s.length === 12) add('0' + s);
  if (s.length === 13 && s[0] === '0') add(s.slice(1));
  if (s.length === 14 && s[0] === '0') { add(s.slice(1)); if (s[1] === '0') add(s.slice(2)); }
  return out;
}

// Liefert alle EAN-Codes eines Artikels (1:n aus materialEans + ggf. m.barcode)
function matEansOf(materialId, st = state) {
  matEnsureState(st);
  const out = [];
  const add = c => {
    const clean = matEanClean(c);
    if (clean && !out.includes(clean)) out.push(clean);
  };
  const m = (st.materials || []).find(x => x && x.id === materialId);
  if (m && m.barcode) add(m.barcode);
  (st.materialEans || []).forEach(e => {
    if (e && e.materialId === materialId && e.ean) add(e.ean);
  });
  return out;
}

// Löst eine EAN (inkl. UPC-A/EAN-13-Varianten) eindeutig über materialEans (1:n) und m.barcode auf
function matByBarcode(rawEan, st = state) {
  matEnsureState(st);
  const vars = matEanVariants(rawEan);
  if (!vars.length) return null;
  const link = (st.materialEans || []).find(e => e && e.ean && vars.includes(matEanClean(e.ean)));
  if (link) {
    const found = (st.materials || []).find(x => x && x.id === link.materialId);
    if (found) return found;
  }
  return (st.materials || []).find(x => x && x.materialType === 'RAW' && x.barcode && vars.includes(matEanClean(x.barcode))) || null;
}

// Ordnet einem Material eine weitere EAN zu (1:n). Gibt { ok, ean, reason? } zurück.
function matAddEan(materialId, rawEan, st = state) {
  matEnsureState(st);
  const m = (st.materials || []).find(x => x && x.id === materialId);
  if (!m) return { ok: false, reason: typeof t === 'function' ? t('mat.errNotFound') : 'Artikel nicht gefunden.' };
  const ean = matEanClean(rawEan);
  if (!ean || !matEanValid(ean)) return { ok: false, reason: typeof t === 'function' ? t('mat.errInvalidEan') : 'Ungültige EAN (Länge oder Prüfziffer stimmt nicht).' };
  const existing = matByBarcode(ean, st);
  if (existing && existing.id !== m.id) {
    const existingNo = matFormatArticleNo(existing); return { ok: false, reason: `Diese EAN gehört schon zu „${existing.name}“ (${existingNo}).`, existing };
  }
  const already = (st.materialEans || []).find(e => e && e.materialId === m.id && matEanClean(e.ean) === ean);
  const nowIso = new Date().toISOString();
  if (!already) {
    const id = matUuid('ean:' + ean);
    st.materialEans.push({ id, materialId: m.id, ean, createdAt: nowIso, updatedAt: nowIso });
    if (st._deletedIds) delete st._deletedIds[id];
  }
  if (!m.barcode) m.barcode = ean;
  m.updatedAt = nowIso;
  return { ok: true, ean };
}

function matRemoveEan(materialId, rawEan, st = state) {
  matEnsureState(st);
  const m = (st.materials || []).find(x => x && x.id === materialId);
  const ean = matEanClean(rawEan);
  if (!m || !ean) return false;
  const removed = (st.materialEans || []).filter(e => e && e.materialId === m.id && matEanClean(e.ean) === ean);
  st.materialEans = (st.materialEans || []).filter(e => !(e && e.materialId === m.id && matEanClean(e.ean) === ean));
  removed.forEach(e => { if (e.id && typeof markDeletedId === 'function') markDeletedId(e.id); });
  if (matEanClean(m.barcode) === ean) m.barcode = null;
  const rest = matEansOf(m.id, st);
  m.barcode = rest.length ? rest[0] : null;
  m.updatedAt = new Date().toISOString();
  return true;
}

// ---------- UUIDs ----------
// Stammdaten (Material, Stücklistenposition): UUIDv5 aus einem stabilen Schlüssel → auf jedem Gerät identisch, damit zwei Geräte
// beim Merge dasselbe Material ergeben und Postgres-Fremdschlüssel (später material_*-Tabellen) exakt passen.
// Ereignisse (Belege): UUIDv4 (matUuid4), sie sind einmalig.
const MAT_RECIPE_PREFIX = 'MAT-R-'; // nur noch zur Erkennung alter IDs
const MAT_UUID_NS = '7b1f3c52-8d4e-4a6b-9c0d-2e5f1a8b3c47';

function matSha1(bytes) {
  const h = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0];
  const ml = bytes.length;
  const padLen = ((ml + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(padLen);
  buf.set(bytes);
  buf[ml] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(padLen - 8, Math.floor((ml * 8) / 0x100000000));
  dv.setUint32(padLen - 4, (ml * 8) >>> 0);
  const w = new Uint32Array(80);
  for (let off = 0; off < padLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 80; i++) { const x = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]; w[i] = (x << 1) | (x >>> 31); }
    let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4];
    for (let i = 0; i < 80; i++) {
      let f, k;
      if (i < 20) { f = (b & c) | (~b & d); k = 0x5A827999; }
      else if (i < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1; }
      else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC; }
      else { f = b ^ c ^ d; k = 0xCA62C1D6; }
      const t = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) >>> 0;
      e = d; d = c; c = (b << 30) | (b >>> 2); b = a; a = t;
    }
    h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0; h[4] = (h[4] + e) >>> 0;
  }
  const out = new Uint8Array(20);
  const odv = new DataView(out.buffer);
  h.forEach((v, i) => odv.setUint32(i * 4, v));
  return out;
}

function matUuid(name, ns = MAT_UUID_NS) {
  const nsBytes = new Uint8Array(ns.replace(/-/g, '').match(/../g).map(x => parseInt(x, 16)));
  const nameBytes = new TextEncoder().encode(String(name));
  const data = new Uint8Array(nsBytes.length + nameBytes.length);
  data.set(nsBytes); data.set(nameBytes, nsBytes.length);
  const b = matSha1(data).slice(0, 16);
  b[6] = (b[6] & 0x0f) | 0x50;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function matUuid4() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = new Uint8Array(16);
  (typeof crypto !== 'undefined' && crypto.getRandomValues) ? crypto.getRandomValues(b) : b.forEach((_, i) => { b[i] = Math.floor(Math.random() * 256); });
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function matIsUuid(s) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(s || '')); }

// Stellt alte Kennungen (MAT-<key>, MAT-R-<rec.id>) auf UUIDv5 um. Idempotent und rein umbenennend; wird beim Start, in der
// Migration, in matSyncRecipes und nach jedem Cloud-Merge aufgerufen (ein noch nicht aktualisiertes Gerät kann alte IDs zurückspielen).
// Gleicher Schlüssel → gleiche UUID; entstehen dadurch doppelte Materialien, gewinnt das jüngere (Barcode wird übernommen).
// Alte Stücklistenpositionen werden verworfen – matSyncRecipes leitet sie mit UUIDs neu aus den Rezepten ab.
function matUpgradeIds(st = state) {
  matEnsureState(st);
  const map = {};
  let changed = false;
  st.materials.forEach(m => {
    if (!m || matIsUuid(m.id)) return;
    let key = m.key, recipeId = m.recipeId;
    if (String(m.id).startsWith(MAT_RECIPE_PREFIX)) { recipeId = recipeId || String(m.id).slice(MAT_RECIPE_PREFIX.length); key = 'R-' + recipeId; }
    else key = key || String(m.id).replace(/^MAT-/, '');
    const nid = matUuid('material:' + key);
    map[m.id] = nid;
    m.id = nid; m.key = key;
    if (recipeId) m.recipeId = recipeId;
    changed = true;
  });
  if (!changed) return false;
  const byId = new Map();
  st.materials.forEach(m => {
    const prev = byId.get(m.id);
    if (!prev) { byId.set(m.id, m); return; }
    const keep = parseSyncTs(prev.updatedAt) >= parseSyncTs(m.updatedAt) ? prev : m;
    const other = keep === prev ? m : prev;
    if (!keep.barcode && other.barcode) keep.barcode = other.barcode;
    if (!keep.invKey && other.invKey) keep.invKey = other.invKey;
    byId.set(m.id, keep);
  });
  st.materials = [...byId.values()];
  st.bomItems = st.bomItems.filter(b => matIsUuid(b.id)).map(b => ({
    ...b, parentMaterialId: map[b.parentMaterialId] || b.parentMaterialId, componentMaterialId: map[b.componentMaterialId] || b.componentMaterialId
  }));
  return true;
}

// ---------- Namen: eindeutig je Rohware ----------
// Der normalisierte Name (Slug) ist die Identität einer Rohware; zwei Rohwaren mit gleichem Namen darf es nicht geben.
// Verschiedene Marken sind erlaubt, dann muss der Name die Marke enthalten ("Haferflocken Kölln", "Haferflocken ja!").
const matSlugCache = new Map();
function matSlug(name) {
  const k = String(name || '');
  let v = matSlugCache.get(k);
  if (v === undefined) { v = invSlug(k); if (matSlugCache.size > 5000) matSlugCache.clear(); matSlugCache.set(k, v); }
  return v;
}

// Ist der Name (als Rohware) noch frei? exceptId: das Material selbst ausnehmen
function matNameClash(name, exceptId = null) {
  const slug = matSlug(name);
  return (state.materials || []).find(x => x.id !== exceptId && x.materialType === 'RAW' && (matSlug(x.name) === slug || (x.aliases || []).includes(slug))) || null;
}

function matUniqueName(...candidates) {
  for (const c of candidates) if (!matNameClash(c)) return c;
  return `${candidates[candidates.length - 1]} ${Date.now().toString(36).slice(-3)}`;
}

// Benennt um. Der alte Name bleibt als Alias erhalten, damit Loggen, Rezepte und Bon-Namen weiter auf denselben Stammsatz zeigen.
// Rückgabe: Fehlertext oder null.
function matRename(m, newName, opts = {}) {
  const clean = String(newName || '').trim();
  if (!clean) return typeof t === 'function' ? t('mat.errNameEmpty') : 'Bitte einen Namen eingeben.';
  if (clean === m.name) return null;
  // 3-Ebenen-Schutz: globale Stammdaten werden nie überschrieben – Alias in user_article_settings speichern
  if (typeof tierIsGlobalArticle === 'function' && tierIsGlobalArticle(m)) {
    if (typeof tierSaveArticleOverride === 'function') {
      tierSaveArticleOverride(m.globalArticleId || m.id, { aliasName: clean });
    }
    return null;
  }
  if (!opts.allowDuplicate) {
    const clash = matNameClash(clean, m.id);
    if (clash) {
      const no = matFormatArticleNo(clash);
      return `Den Namen gibt es schon: „${clash.name}“ (${no}). Bitte die Marke oder Sorte ergänzen.`;
    }
  }
  if (!m.invKey) { const it = matInvItem(m); if (it) m.invKey = it.foodId; } // Lagerverknüpfung vor dem Umbenennen sichern
  const slug = matSlug(clean);
  m.aliases = [...new Set([...(m.aliases || []), matSlug(m.name)])].filter(a => a !== slug);
  m.name = clean;
  const nowIso = new Date().toISOString();
  m.updatedAt = nowIso;
  // Verknüpften Lagerartikel sofort mit umbenennen (Referenz foodId/invKey bleibt unverändert!)
  const linkedIt = m.invKey && state.inventory ? state.inventory[m.invKey] : null;
  if (linkedIt) {
    linkedIt.name = clean;
    linkedIt.lastUpdated = nowIso;
  }
  return null;
}

let matLastMergeCount = 0;
// Bereinigt Rohwaren mit identischem Namen (entstanden z. B. durch frühere nach EAN benannte Schlüssel oder zwei Geräte):
//  - höchstens eine EAN im Spiel → zusammenführen (EAN, Lagerverknüpfung, Nährwerte, Aliase wandern zum behaltenen Satz)
//  - zwei verschiedene EANs → verschiedene Produkte: der zweite bekommt „(…1234)“ im Namen
// Deterministisch (behalten wird der Satz, dessen key dem Namens-Slug entspricht, sonst die kleinste ID) – beide Geräte kommen zum selben Ergebnis.
function matDedupeNames(st = state) {
  matEnsureState(st);
  const groups = new Map();
  st.materials.forEach(m => {
    if (!m || m.materialType !== 'RAW') return;
    const s = matSlug(m.name);
    if (!groups.has(s)) groups.set(s, []);
    groups.get(s).push(m);
  });
  const nowIso = new Date().toISOString();
  const map = {};
  let merged = 0, renamed = 0;
  groups.forEach((list, s) => {
    if (list.length < 2) return;
    list.sort((a, b) => ((b.key === s) - (a.key === s)) || String(a.id).localeCompare(String(b.id)));
    const keep = list[0];
    list.slice(1).forEach(o => {
      if (o.barcode && keep.barcode && o.barcode !== keep.barcode) {
        o.name = `${o.name} (…${o.barcode.slice(-4)})`;
        o.updatedAt = nowIso; renamed++;
        return;
      }
      if (!keep.barcode && o.barcode) keep.barcode = o.barcode;
      if (!keep.brand && o.brand) keep.brand = o.brand;
      if (!keep.baseName && o.baseName) keep.baseName = o.baseName;
      if (!keep.invKey && o.invKey) keep.invKey = o.invKey;
      if (!matHasMacros(keep) && matHasMacros(o)) keep.macrosPerYield = o.macrosPerYield;
      keep.aliases = [...new Set([...(keep.aliases || []), ...(o.aliases || [])])].filter(a => a !== s);
      keep.updatedAt = nowIso;
      map[o.id] = keep.id;
      merged++;
    });
  });
  if (merged) {
    st.materials = st.materials.filter(m => !map[m.id]);
    st.bomItems = st.bomItems.map(b => ({ ...b, componentMaterialId: map[b.componentMaterialId] || b.componentMaterialId, parentMaterialId: map[b.parentMaterialId] || b.parentMaterialId }));
    st._deletedIds = (st._deletedIds && typeof st._deletedIds === 'object') ? st._deletedIds : {};
    Object.keys(map).forEach(id => { st._deletedIds[id] = new Date().toISOString(); });
  }
  matLastMergeCount += merged;
  return merged + renamed;
}

// ID-Umstellung + Dubletten-Bereinigung (Start, Migration, saveState, nach Cloud-Merge)
function matCleanupOrphanInv(st = state) {
  const inv = st && st.inventory;
  if (!inv || typeof inv !== 'object') return false;
  const usedKeys = new Set();
  const mergedSlugs = new Set();
  (st.materials || []).forEach(m => {
    if (!m) return;
    if (m.invKey) usedKeys.add(m.invKey);
    if (m.materialType === 'RAW' && m.name) {
      usedKeys.add(matSlug(m.name));
      (m.aliases || []).forEach(a => { if (a) mergedSlugs.add(a); });
    }
  });
  let changed = false;
  const nowIso = new Date().toISOString();
  Object.keys(inv).forEach(k => {
    if (usedKeys.has(k)) return;
    const it = inv[k];
    if (!it || Number(it.currentGrams) > 0) return;
    if (!mergedSlugs.has(matSlug(it.name || k))) return;
    delete inv[k];
    st._deletedIds = st._deletedIds || {};
    st._deletedIds['inv:' + k] = nowIso;
    changed = true;
  });
  return changed;
}

function matNormalizeMaterials(st = state) {
  const a = matUpgradeIds(st);
  const b = matDedupeNames(st);
  const c = matCleanupOrphanInv(st);
  return a || b > 0 || c;
}

function matById(id) {
  matEnsureState();
  return state.materials.find(m => m.id === id) || null;
}

// { kcal100, p100, c100, f100 } → Nährwerte je 100 (RAW-Bezugsmenge)
function matMacros(per100) {
  const p = per100 || {};
  const r1 = v => Math.round((Number(v) || 0) * 10) / 10;
  return { kcal: Math.round(Number(p.kcal100) || 0), protein: r1(p.p100), carbs: r1(p.c100), fat: r1(p.f100) };
}

function matHasMacros(m) {
  const x = (m && m.macrosPerYield) || {};
  return (Number(x.kcal) || 0) > 0 || (Number(x.protein) || 0) > 0 || (Number(x.carbs) || 0) > 0 || (Number(x.fat) || 0) > 0;
}

function _matPosNum(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function matCreate(fields) {
  matEnsureState();
  const nowIso = new Date().toISOString();
  const wG = _matPosNum(fields.unit_weight_g) || _matPosNum(fields.grams_per_unit);
  const vMl = _matPosNum(fields.unit_volume_ml) || _matPosNum(fields.ml_per_unit);
  const uSz = wG || vMl || _matPosNum(fields.unitSize);
  const m = {
    id: fields.id,
    articleNo: fields.articleNo === null ? null : (matNormalizeArticleNo(fields.articleNo ?? fields.article_no) || matNextArticleNo(state)),
    ...(fields._awaitingServerArticleNo ? { _awaitingServerArticleNo: true } : {}),
    key: fields.key || '',
    ...(fields.recipeId ? { recipeId: fields.recipeId } : {}),
    name: String(fields.name || '').trim(),
    materialType: fields.materialType === 'RECIPE' ? 'RECIPE' : 'RAW',
    baseUnit: ['g', 'ml', 'PIECE', 'PORTION', 'Stk', 'Blatt', 'WL', 'Tabs', 'Gänge'].includes(fields.baseUnit)
      ? fields.baseUnit
      : (typeof invNormUnit === 'function' && fields.baseUnit ? invNormUnit(fields.baseUnit) : 'g'),
    yieldQuantity: Number(fields.yieldQuantity) > 0 ? Number(fields.yieldQuantity) : 100,
    macrosPerYield: fields.macrosPerYield || { kcal: 0, protein: 0, carbs: 0, fat: 0 },
    movingAvgPrice: Number(fields.movingAvgPrice) || 0,
    stockQuantity: Number(fields.stockQuantity) || 0,
    barcode: fields.barcode ? String(fields.barcode) : null,
    brand: fields.brand ? String(fields.brand).trim() : null,
    baseName: fields.baseName ? String(fields.baseName).trim() : null,
    ...(fields.nonFood ? { nonFood: true } : {}),
    ...(fields.isPieceFood === false ? { isPieceFood: false } : (fields.isPieceFood === true ? { isPieceFood: true } : {})),
    ...(uSz > 0 ? { unitSize: uSz } : {}),
    ...(wG > 0 ? { unit_weight_g: wG } : (uSz > 0 && !vMl ? { unit_weight_g: uSz } : {})),
    ...(vMl > 0 ? { unit_volume_ml: vMl } : {}),
    ...(fields.unitLabel ? { unitLabel: String(fields.unitLabel).trim().slice(0, 30) } : {}),
    ...(fields.invKey ? { invKey: fields.invKey } : {}),
    createdAt: nowIso,
    updatedAt: nowIso
  };
  state.materials.push(m);
  if (state._deletedIds) delete state._deletedIds[m.id];
  if (m.barcode && matEanValid(m.barcode)) {
    matAddEan(m.id, m.barcode, state);
  }
  return m;
}

// Findet das RAW-Material zu Barcode oder normalisiertem Namen (exakt, kein Fuzzy-Match) oder legt es an.
// Bestehende Werte werden nur angereichert (fehlender Barcode, fehlende Nährwerte), nie überschrieben.
// args: { name, barcode?, unit?, per100?: { kcal100, p100, c100, f100 }, invKey?, brand?, baseName? } → Material | null
function resolveOrCreateMaterial({ name, barcode, unit, per100, invKey, brand, baseName, unitSize, unit_weight_g, grams_per_unit, unit_volume_ml, ml_per_unit, unitLabel, isPieceFood } = {}) {
  const cleanName = String(name || '').trim();
  if (!cleanName) return null;
  matEnsureState();
  const slug = matSlug(cleanName);
  const ean = barcode ? String(barcode).trim() : '';
  const raw = state.materials.filter(x => x.materialType === 'RAW');
  // Reihenfolge: Barcode (1:n) → Name (normalisiert) → Alias (früherer Name) → alte, nach EAN benannte Schlüssel
  let m = (ean && matByBarcode(ean))
    || raw.find(x => matSlug(x.name) === slug)
    || raw.find(x => (x.aliases || []).includes(slug))
    || (ean ? raw.find(x => x.key === ean) : null);
  // Gleicher Name, aber andere EAN → anderes Produkt (z. B. andere Marke ohne Markenname): Name eindeutig machen, nicht zusammenlegen
  let createName = cleanName;
  if (m && ean && m.barcode && m.barcode !== ean) {
    createName = matUniqueName(`${cleanName} (…${ean.slice(-4)})`, `${cleanName} (EAN ${ean})`);
    m = null;
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('mat.toastEanOtherProduct', { name: cleanName, created: createName }) : `„${cleanName}“ gibt es schon mit anderer EAN – angelegt als „${createName}“. Bitte im Verzeichnis umbenennen (z. B. Marke ergänzen).`);
  }
  const effW = _matPosNum(unit_weight_g) || _matPosNum(grams_per_unit);
  const effV = _matPosNum(unit_volume_ml) || _matPosNum(ml_per_unit);
  const effSz = effW || effV || _matPosNum(unitSize);
  if (!m) {
    const key = matSlug(createName);
    m = matCreate({
      id: matUuid('material:' + key), key, name: createName, materialType: 'RAW',
      baseUnit: typeof invNormUnit === 'function' ? invNormUnit(unit) : (unit === 'ml' ? 'ml' : 'g'), yieldQuantity: 100,
      macrosPerYield: matMacros(per100), barcode: ean || null, invKey: invKey || null,
      brand: brand || null, baseName: baseName || null,
      ...(isPieceFood === false ? { isPieceFood: false } : (isPieceFood === true ? { isPieceFood: true } : {})),
      ...(effSz > 0 ? { unitSize: effSz } : {}),
      ...(effW > 0 ? { unit_weight_g: effW } : {}),
      ...(effV > 0 ? { unit_volume_ml: effV } : {}),
      ...(unitLabel ? { unitLabel } : {})
    });
    return m;
  }
  let touched = false;
  if (ean && !matEansOf(m.id).includes(ean)) { matAddEan(m.id, ean); touched = true; }
  if (invKey && !m.invKey) { m.invKey = invKey; touched = true; }
  if (brand && !m.brand) { m.brand = String(brand).trim(); touched = true; }
  if (baseName && !m.baseName) { m.baseName = String(baseName).trim(); touched = true; }
  if (effW > 0 && !(_matPosNum(m.unit_weight_g) > 0)) {
    m.unit_weight_g = effW;
    if (!(_matPosNum(m.unitSize) > 0)) m.unitSize = effW;
    touched = true;
  }
  if (effV > 0 && !(_matPosNum(m.unit_volume_ml) > 0)) {
    m.unit_volume_ml = effV;
    if (!(_matPosNum(m.unitSize) > 0)) m.unitSize = effV;
    touched = true;
  }
  if (effSz > 0 && !(_matPosNum(m.unitSize) > 0)) {
    m.unitSize = effSz;
    if (!effV && !(_matPosNum(m.unit_weight_g) > 0)) m.unit_weight_g = effSz;
    touched = true;
  }
  if (unitLabel && !m.unitLabel) { m.unitLabel = String(unitLabel).trim().slice(0, 30); touched = true; }
  if (typeof isPieceFood === 'boolean' && m.isPieceFood === undefined) { m.isPieceFood = isPieceFood; touched = true; }
  if (!matHasMacros(m) && per100 && Number(per100.kcal100) > 0) { m.macrosPerYield = matMacros(per100); touched = true; }
  if (touched) m.updatedAt = new Date().toISOString();
  return m;
}

// Hook für invHook(): items = [{ name, grams, kcal100?, p100?, c100?, f100?, ean? }]. Darf das Loggen nie stören.
function matResolveForItems(items) {
  if (!Array.isArray(items)) return;
  items.forEach(s => {
    try {
      if (!s || !s.name || s.materialId || s.skipMaterialCreate) return;
      const m = resolveOrCreateMaterial({
        name: s.name, barcode: s.ean,
        per100: Number(s.kcal100) > 0 ? s : null
      });
      if (m && !s.materialId) s.materialId = m.id;
    } catch (e) { console.warn('Materialstamm: Zuordnung fehlgeschlagen', e); }
  });
}

function matFromInventoryItem(it) {
  if (!it || !it.name) return null;
  const n = it.nutr || null;
  const m = resolveOrCreateMaterial({
    name: it.name, unit: it.unit, invKey: it.foodId,
    unitSize: it.unitSize,
    unit_weight_g: it.unit_weight_g || it.grams_per_unit,
    unit_volume_ml: it.unit_volume_ml || it.ml_per_unit,
    unitLabel: it.unitLabel,
    per100: n ? { kcal100: n.kcal100, p100: n.p100, c100: n.c100, f100: n.f100 } : null
  });
  if (m) {
    m.stockQuantity = Number(it.currentGrams) || 0;       // Momentaufnahme, bis Phase 3 nicht maßgeblich
    m.movingAvgPrice = Number(it.avgPricePer100g) > 0 ? Math.round((Number(it.avgPricePer100g) / 100) * (m.yieldQuantity || 100) * 10000) / 10000 : 0;
  }
  return m;
}

// Holt vorhandene EANs nach (alte Direktverzehr-Einträge tragen entry.ean + directKey). Idempotent, läuft bei jedem Start.
function matBackfillBarcodes() {
  matEnsureState();
  let n = 0;
  Object.values(state.logs || {}).forEach(log => ((log && log.entries) || []).forEach(e => {
    if (!e || !e.ean || !e.directKey) return;
    const m = state.materials.find(x => !x.barcode && (x.invKey === e.directKey || x.key === e.directKey));
    if (m) { m.barcode = String(e.ean); m.updatedAt = new Date().toISOString(); n++; }
  }));
  if (n) saveState();
  return n;
}

// ---------- Backup vor der Migration (IndexedDB, nicht localStorage: 5-MB-Limit) ----------
function matOpenBackupDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error(typeof t === 'function' ? t('mat.errNoIdb') : 'IndexedDB nicht verfügbar')); return; }
    const req = indexedDB.open(MAT_BACKUP_DB, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(MAT_BACKUP_STORE)) req.result.createObjectStore(MAT_BACKUP_STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error(typeof t === 'function' ? t('mat.errBackupOpen') : 'Backup-DB nicht öffnbar'));
  });
}

// Schreibt den kompletten State und liest ihn zur Kontrolle zurück. Rückgabe: Backup-Schlüssel; wirft bei Fehler.
async function matBackupState(label = 'manual') {
  const key = `${label}-${new Date().toISOString()}`;
  const json = serializeStateForLocal(state);
  const db = await matOpenBackupDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(MAT_BACKUP_STORE, 'readwrite');
      tx.objectStore(MAT_BACKUP_STORE).put({ key, createdAt: Date.now(), label, json }, key);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error || new Error(typeof t === 'function' ? t('mat.errBackupWrite') : 'Backup nicht geschrieben'));
      tx.onabort = () => reject(tx.error || new Error(typeof t === 'function' ? t('mat.errBackupAbort') : 'Backup abgebrochen'));
    });
    const back = await new Promise((resolve, reject) => {
      const r = db.transaction(MAT_BACKUP_STORE).objectStore(MAT_BACKUP_STORE).get(key);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    if (!back || back.json !== json) throw new Error(typeof t === 'function' ? t('mat.errBackupVerify') : 'Backup-Prüfung fehlgeschlagen');
  } finally { db.close(); }
  return key;
}

async function matListBackups() {
  const db = await matOpenBackupDb();
  try {
    return await new Promise((resolve, reject) => {
      const r = db.transaction(MAT_BACKUP_STORE).objectStore(MAT_BACKUP_STORE).getAll();
      r.onsuccess = () => resolve((r.result || []).map(b => ({ key: b.key, label: b.label, createdAt: b.createdAt, bytes: (b.json || '').length })));
      r.onerror = () => reject(r.error);
    });
  } finally { db.close(); }
}

// Notfall: Stand aus dem Backup zurückschreiben (Konsole: matRestoreBackup('<key>')); lädt die Seite neu.
async function matRestoreBackup(key) {
  const db = await matOpenBackupDb();
  const rec = await new Promise((resolve, reject) => {
    const r = db.transaction(MAT_BACKUP_STORE).objectStore(MAT_BACKUP_STORE).get(key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  db.close();
  if (!rec || !rec.json) throw new Error(typeof t === 'function' ? t('mat.errBackupMissing') : 'Backup nicht gefunden');
  const parsed = JSON.parse(rec.json);
  parsed._updatedAt = new Date().toISOString(); // jünger als der Cloud-Stand, damit der Merge das Backup bevorzugt
  const jsonOut = (typeof serializeStateForLocal === 'function') ? serializeStateForLocal(parsed) : JSON.stringify(parsed);
  if (typeof safeLocalStorageSet === 'function') safeLocalStorageSet(STORAGE_KEY, jsonOut);
  else localStorage.setItem(STORAGE_KEY, jsonOut);
  location.reload();
}

// ---------- Migration (idempotent, Flag zuletzt) ----------
let matMigrationRunning = false;
async function matMigrateIfNeeded() {
  if (matMigrationRunning || (Number(state.schemaVersion) || 1) >= MAT_SCHEMA_VERSION) return;
  matMigrationRunning = true;
  try {
    try {
      await matBackupState('pre-bom');
    } catch (e) {
      console.warn('Materialstamm-Migration abgebrochen (kein Backup möglich):', e);
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('mat.toastMigSkipped') : '⚠️ Materialstamm-Migration übersprungen: Backup nicht möglich');
      return;
    }
    matEnsureState();
    matNormalizeMaterials(state);
    const before = state.materials.length;
    Object.values(state.inventory || {}).forEach(matFromInventoryItem);
    (state.snacks || []).forEach(s => resolveOrCreateMaterial({
      name: s.name, unit: s.unit, per100: { kcal100: s.kcal100, p100: s.p100, c100: s.c100, f100: s.f100 }
    }));
    (state.recipes || []).forEach(r => (r.items || []).forEach(i => resolveOrCreateMaterial({
      name: i.name, per100: Number(i.kcal100) > 0 ? i : null
    })));
    state.schemaVersion = MAT_SCHEMA_VERSION;
    saveState();
    const created = state.materials.length - before;
    if (created > 0 && typeof showToast === 'function') showToast(typeof t === 'function' ? t('mat.toastMigDone', { n: created }) : `📦 ${created} Materialstammsätze angelegt`);
  } finally { matMigrationRunning = false; }
}

// =====================================================================
// Stücklisten (Phase 2)
// Jedes Rezept ist ein eigener Stammsatz (materialType 'RECIPE', key R-<rec.id>, Feld recipeId, Bezugsmenge 1 PORTION = ganzes Rezept).
// bomItems verknüpfen ihn mit den Komponenten (RAW oder weitere RECIPE → mehrstufig).
// Quelle bleibt vorerst rec.items: matSyncRecipes() leitet Stammsatz + Stückliste daraus ab (idempotent, läuft bei jedem
// saveState und beim Start) – dadurch greift es auch nach Cloud-Merge, KI-Vorschlägen und Rezept-Import.
// Nährwerte und Preis werden nicht eigenständig gepflegt, sondern rekursiv berechnet (matCalc).
// =====================================================================


function matUnitLabel(u) {
  if (u === 'ml') return 'ml';
  if (u === 'PORTION') return typeof t === 'function' ? t('mat.unitPortion') : 'Portion';
  if (u === 'PIECE' || u === 'Stk') return typeof t === 'function' ? t('mat.unitPiece') : 'Stk.';
  if (u === 'WL' || u === 'Tabs' || u === 'Gänge') return u;
  return 'g';
}
function matUnitClass(u) { return (u === 'g' || u === 'ml') ? 'MASS' : ((u === 'Stk' || u === 'PIECE') ? 'PIECE' : u); } // g und ml gelten als gleichwertig (wie im Rest der App)
function matIsDiscrete(u) { return matUnitClass(u) !== 'MASS' && u !== 'PORTION'; }
const MAT_SPECIFIC_DISCRETE_UNITS = new Set(['Blatt', 'Tabs', 'WL', 'Gänge', 'Tropfen', 'Hub']);
function matUnitSize(m, invItem, targetUnit = '') {
  if (typeof uwGetConversionFactor === 'function') {
    const conv = uwGetConversionFactor({ material: m, invItem, unit: targetUnit });
    if (conv && conv.factor > 0) return conv.factor;
  }
  const wantMl = String(targetUnit || '').trim().toLowerCase() === 'ml' || String(targetUnit || '').trim().toLowerCase() === 'l';
  const direct = wantMl
    ? (_matPosNum(invItem && (invItem.unit_volume_ml || invItem.ml_per_unit)) ||
       _matPosNum(m && (m.unit_volume_ml || m.ml_per_unit)) ||
       _matPosNum(invItem && (invItem.unit_weight_g || invItem.grams_per_unit || invItem.unitSize)) ||
       _matPosNum(m && (m.unit_weight_g || m.grams_per_unit || m.unitSize)))
    : (_matPosNum(invItem && (invItem.unit_weight_g || invItem.grams_per_unit)) ||
       _matPosNum(m && (m.unit_weight_g || m.grams_per_unit)) ||
       _matPosNum(invItem && (invItem.unit_volume_ml || invItem.ml_per_unit)) ||
       _matPosNum(m && (m.unit_volume_ml || m.ml_per_unit)) ||
       _matPosNum(invItem && invItem.unitSize) ||
       _matPosNum(m && m.unitSize));
  if (direct > 0) return direct;
  if (typeof uwResolveUnitWeight === 'function') {
    const res = uwResolveUnitWeight({ material: m, invItem });
    if (res && res.eligible && res.unit_weight_g > 0) return res.unit_weight_g;
  }
  return 0;
}
function matConvertQty(qty, fromUnit, toUnit, unitSize = 0) {
  const q = Number(qty);
  if (!Number.isFinite(q) || q < 0) return null;
  const normU = (u) => {
    const s = String(u || 'g').trim().toLowerCase().replace(/\.$/, '');
    if (s === 'kg' || s === 'kilogramm') return { u: 'g', scale: 1000 };
    if (s === 'l' || s === 'liter') return { u: 'ml', scale: 1000 };
    if (s === 'g' || s === 'gr' || s === 'gramm') return { u: 'g', scale: 1 };
    if (s === 'ml' || s === 'milliliter') return { u: 'ml', scale: 1 };
    if (s === 'blatt' || s === 'blätter' || s === 'blaetter' || s === 'sheet' || s === 'sheets') return { u: 'Blatt', scale: 1 };
    if (s === 'tab' || s === 'tabs') return { u: 'Tabs', scale: 1 };
    if (s === 'wl' || s === 'waschladung' || s === 'waschladungen') return { u: 'WL', scale: 1 };
    if (s === 'gang' || s === 'gänge' || s === 'gaenge') return { u: 'Gänge', scale: 1 };
    if (s === 'tropfen' || s === 'tr') return { u: 'Tropfen', scale: 1 };
    if (s === 'hub' || s === 'hübe' || s === 'huebe' || s === 'spritzer' || s === 'sprühstoß' || s === 'sprühstöße' || s === 'spruehstoss' || s === 'spruehstoesse') return { u: 'Hub', scale: 1 };
    if (s === 'stk' || s === 'st' || s === 'piece' || s === 'pieces' || s === 'pc' || s === 'pcs' || s === 'stück' || s === 'stueck' || s === 'x' || s === '×' || s === 'tablette' || s === 'tabletten' || s === 'kapsel' || s === 'kapseln') return { u: 'Stk', scale: 1 };
    return { u: String(u || 'g').trim() || 'g', scale: 1 };
  };
  const fn = normU(fromUnit || 'g');
  const tn = normU(toUnit || 'g');
  const qNorm = q * fn.scale;
  if (matUnitClass(fn.u) === matUnitClass(tn.u)) return qNorm / tn.scale;
  // Generische Zähleinheit (Stk / PIECE) ↔ spezifische diskrete Lager-/Basis-ME (z. B. Blatt, Tabs, WL) = 1:1
  if ((matUnitClass(fn.u) === 'PIECE' && MAT_SPECIFIC_DISCRETE_UNITS.has(tn.u))
    || (matUnitClass(tn.u) === 'PIECE' && MAT_SPECIFIC_DISCRETE_UNITS.has(fn.u))) {
    return qNorm / tn.scale;
  }
  const us = Number(unitSize);
  if (!Number.isFinite(us) || !(us > 0)) return null;
  if (matIsDiscrete(fn.u) && matUnitClass(tn.u) === 'MASS') return (qNorm * us) / tn.scale;
  if (matUnitClass(fn.u) === 'MASS' && matIsDiscrete(tn.u)) return (qNorm / us) / tn.scale;
  return null;
}

function matBomOf(parentId) {
  matEnsureState();
  return state.bomItems.filter(b => b.parentMaterialId === parentId);
}

// Würde die Position parent → component einen Zyklus erzeugen? (component erreicht parent bereits)
function matWouldCycle(parentId, componentId) {
  if (parentId === componentId) return true;
  const seen = new Set();
  const stack = [componentId];
  while (stack.length) {
    const cur = stack.pop();
    if (cur === parentId) return true;
    if (seen.has(cur)) continue;
    seen.add(cur);
    matBomOf(cur).forEach(b => stack.push(b.componentMaterialId));
  }
  return false;
}

// Nährwerte und Preis je Bezugsmenge (yieldQuantity) des Materials, rekursiv.
// Rückgabe: { macros: {kcal, protein, carbs, fat}, cost, complete } – complete=false, wenn mindestens eine Zutat keinen Preis hat.
function matCalc(id, trail = []) {
  const m = matById(id);
  if (!m) throw new Error('Material nicht gefunden: ' + id);
  if (m.materialType !== 'RECIPE') {
    const it = matInvItem(m);
    const avg100 = it && Number(it.avgPricePer100g) > 0 ? Number(it.avgPricePer100g) : 0;
    let price = avg100 > 0 ? (avg100 / 100) * m.yieldQuantity : (Number(m.movingAvgPrice) || 0);
    // Rückfall: Preis aus einem eigenen Bon, auch wenn (noch) kein Lagerartikel mit Bewertung existiert
    if (!(price > 0) && typeof invOwnPricePer100 === 'function') {
      try { const o = invOwnPricePer100(m.name); if (o && o.per100 > 0) price = (o.per100 / 100) * m.yieldQuantity; } catch (e) { /* ohne Rückfall weiter */ }
    }
    // letzte Stufe: Näherungspreis (materials-prices.js); ein echter Preis hat immer Vorrang
    if (!(price > 0) && Number(m.estPricePer100) > 0) {
      return { macros: { ...m.macrosPerYield }, cost: (Number(m.estPricePer100) / 100) * m.yieldQuantity, complete: true, missing: [], estimated: [m.name] };
    }
    return { macros: { ...m.macrosPerYield }, cost: price, complete: price > 0, missing: price > 0 ? [] : [m.name], estimated: [] };
  }
  if (trail.includes(id)) throw new Error('Zyklus in der Stückliste: ' + trail.concat(id).map(x => (matById(x) || {}).name || x).join(' → '));
  const sum = { macros: { kcal: 0, protein: 0, carbs: 0, fat: 0 }, cost: 0, complete: true, missing: [], estimated: [] };
  matBomOf(id).forEach(b => {
    const c = matById(b.componentMaterialId);
    if (!c) throw new Error('Komponente fehlt: ' + b.componentMaterialId);
    const invItem = matInvItem(c);
    const bUnit = b.unit || c.baseUnit || 'g';
    const us = matUnitSize(c, invItem, bUnit);
    const conv = matConvertQty(b.quantity, bUnit, c.baseUnit, us);
    const r = matCalc(c.id, trail.concat(id));
    const costFactor = conv !== null ? conv / (c.yieldQuantity || 1) : 0;
    const isNonfood = b.posType === 'N' || c.nonFood || c.itemType === 'CONSUMABLE' || (invItem && (invItem.nonFood || invItem.itemType === 'CONSUMABLE'));
    const macroFactor = isNonfood ? 0 : (c.materialType === 'RECIPE'
      ? costFactor
      : (!matIsDiscrete(bUnit) ? (Number(b.quantity) || 0) / 100 : (us > 0 ? ((Number(b.quantity) || 0) * us) / 100 : 0)));
    Object.keys(sum.macros).forEach(k => { sum.macros[k] += (Number(r.macros[k]) || 0) * macroFactor; });
    sum.cost += r.cost * costFactor;
    (r.estimated || []).forEach(n => { if (!sum.estimated.includes(n)) sum.estimated.push(n); });
    if (!isNonfood) {
      if (conv === null) { sum.complete = false; const lbl = `${c.name} (${typeof t === 'function' ? t('mat.pieceWeightMissing') : 'Stückgewicht fehlt'})`; if (!sum.missing.includes(lbl)) sum.missing.push(lbl); }
      if (!r.complete) { sum.complete = false; (r.missing || []).forEach(n => { if (!sum.missing.includes(n)) sum.missing.push(n); }); }
    }
  });
  return sum;
}

// Löst eine Menge (in baseUnit des Materials) rekursiv bis auf RAW-Ebene auf → [{ materialId, quantity }]
// (Grundlage für Backflushing in Phase 3)
function matFlatten(id, qty, trail = [], out = [], unit = null, posType = null) {
  const m = matById(id);
  if (!m) throw new Error('Material nicht gefunden: ' + id);
  if (m.materialType !== 'RECIPE') {
    out.push({
      materialId: id,
      quantity: qty,
      unit: unit || m.baseUnit || 'g',
      ...(posType && posType !== 'L' ? { posType } : {})
    });
    return out;
  }
  if (trail.includes(id)) throw new Error('Zyklus in der Stückliste: ' + (m.name || id));
  const f = qty / (m.yieldQuantity || 1);
  matBomOf(id).forEach(b => matFlatten(b.componentMaterialId, (Number(b.quantity) || 0) * f, trail.concat(id), out, b.unit || null, b.posType || posType || null));
  return out;
}

// Leitet RECIPE-Stammsätze und Stücklisten aus state.recipes ab. Ändert nur, was abweicht (kein Updated-Churn).
function matSyncRecipes() {
  matEnsureState();
  matNormalizeMaterials(state);
  const live = new Set();
  const r1 = v => Math.round((Number(v) || 0) * 10) / 10;
  (state.recipes || []).forEach(rec => {
    if (!rec || !rec.id) return;
    const pid = matUuid('material:R-' + rec.id);
    live.add(pid);
    let parent = state.materials.find(m => m.id === pid);
    let touched = false;
    if (!parent) {
      parent = matCreate({ id: pid, key: 'R-' + rec.id, recipeId: rec.id, name: rec.name || 'Rezept', materialType: 'RECIPE', baseUnit: 'PORTION', yieldQuantity: 1 });
    }
    const name = String(rec.name || 'Rezept').trim();
    if (parent.name !== name) { parent.name = name; touched = true; }

    const used = new Set();
    const expected = [];
    let recipeKwh = 0;
    const resolved = typeof resolveRecipeItems === 'function' ? resolveRecipeItems(rec) : (rec.items || []);
    resolved.forEach((it, idx) => {
      if (!it) return;
      const posType = typeof recipePosType === 'function' ? recipePosType(it) : (it.posType || (it.itemType === 'CONSUMABLE' ? 'N' : 'L'));
      if (posType === 'E') {
        const kwh = typeof recipeEnergyKwh === 'function' ? recipeEnergyKwh(it) : (Number(it.kwh) || ((Number(it.powerKw) || 0) * (Number(it.durationMin) || 0) / 60));
        if (kwh > 0) recipeKwh += kwh;
        return;
      }
      if (!it.name || !(Number(it.grams) > 0)) return;
      const itUnit = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit || 'g');
      const comp = (it.materialId && matById(it.materialId)) || resolveOrCreateMaterial({
        name: it.name,
        unit: itUnit,
        unitSize: _matPosNum(it.unitSize),
        unit_weight_g: _matPosNum(it.unit_weight_g) || _matPosNum(it.grams_per_unit),
        unit_volume_ml: _matPosNum(it.unit_volume_ml) || _matPosNum(it.ml_per_unit),
        per100: posType === 'L' && Number(it.kcal100) > 0 ? it : null
      });
      if (!comp) return;
      if (posType === 'N' && !comp.nonFood) { comp.nonFood = true; comp.itemType = 'CONSUMABLE'; comp.updatedAt = new Date().toISOString(); touched = true; }
      let bid = matUuid(`bom:R-${rec.id}|${it.id || 'p' + idx}`);
      if (used.has(bid)) bid = matUuid(`bom:R-${rec.id}|${it.id || 'p' + idx}|${idx}`);
      used.add(bid);
      expected.push({ id: bid, parentMaterialId: pid, componentMaterialId: comp.id, quantity: Number(it.grams), unit: itUnit, ...(posType !== 'L' ? { posType } : {}) });
    });
    const roundKwh = Math.round(recipeKwh * 10000) / 10000;
    if ((Number(parent.energyKwh) || 0) !== roundKwh) {
      if (roundKwh > 0) parent.energyKwh = roundKwh; else delete parent.energyKwh;
      touched = true;
    }
    const key = l => `${l.id}|${l.componentMaterialId}|${l.quantity}|${l.unit}|${l.posType || 'L'}`;
    const existing = state.bomItems.filter(b => b.parentMaterialId === pid);
    if (existing.map(key).sort().join('\n') !== expected.map(key).sort().join('\n')) {
      state.bomItems = state.bomItems.filter(b => b.parentMaterialId !== pid).concat(expected);
      touched = true;
    }
    try {
      const c = matCalc(pid);
      const macros = { kcal: r1(c.macros.kcal), protein: r1(c.macros.protein), carbs: r1(c.macros.carbs), fat: r1(c.macros.fat) };
      const price = Math.round(c.cost * 10000) / 10000;
      if (JSON.stringify(parent.macrosPerYield) !== JSON.stringify(macros)) { parent.macrosPerYield = macros; touched = true; }
      if (parent.movingAvgPrice !== price) { parent.movingAvgPrice = price; touched = true; }
    } catch (e) { console.warn('Stückliste nicht berechenbar:', e.message); }
    if (touched) parent.updatedAt = new Date().toISOString();
  });
  // gelöschte Rezepte: Stammsatz samt Stückliste entfernen (außer, es liegt Bestand darauf – ab Phase 4)
  state.materials = state.materials.filter(m => {
    const orphan = m.materialType === 'RECIPE' && m.recipeId && !live.has(m.id) && !(Number(m.stockQuantity) > 0);
    if (orphan && typeof markDeletedId === 'function') markDeletedId(m.id);
    return !orphan;
  });
  const ids = new Set(state.materials.map(m => m.id));
  state.bomItems = state.bomItems.filter(b => ids.has(b.parentMaterialId));
  matSyncStock();
}

// Für den Start: synchronisieren und nur speichern, wenn sich etwas geändert hat
function matSyncRecipesAndSave() {
  matEnsureState();
  const before = JSON.stringify([state.materials, state.bomItems]);
  matLastMergeCount = 0;
  matSyncRecipes();
  if (JSON.stringify([state.materials, state.bomItems]) !== before) saveState();
  if (matLastMergeCount > 0 && typeof showToast === 'function') showToast(typeof t === 'function' ? t('mat.toastMergedDupes', { n: matLastMergeCount }) : `📦 ${matLastMergeCount} doppelte Stammsätze zusammengeführt`);
}

// Diagnose: Abweichung zwischen Stücklisten-Berechnung und den im Rezept gespeicherten Nährwerten
function matCompareRecipes() {
  return (state.recipes || []).map(rec => {
    const m = matById(matUuid('material:R-' + rec.id));
    if (!m) return null;
    const t = calcRecipeTotals(rec);
    return { name: rec.name, kcalRezept: Math.round(t.kcal), kcalStueckliste: Math.round(m.macrosPerYield.kcal), diff: Math.round(m.macrosPerYield.kcal - t.kcal) };
  }).filter(Boolean);
}

// =====================================================================
// Buchungs-Anbindung (Phase 3)
// Das Lagerbuch bleibt state.inventory (nur postMaterialDocument verändert es). Hier hängen die Materialbezüge dran:
//  - jede Belegposition trägt materialId (UUID), eine eigene id (UUIDv4) und feste Ist-Werte (snapshotMacros, snapshotCost),
//    der Beleg die Summen davon → spätere Rezept-/Preisänderungen verfälschen keine Historie
//  - Rezept-Verzehr (Modus A, Backflushing): die Stückliste wird rekursiv bis auf RAW aufgelöst (matRecipeLines)
//  - stockQuantity/movingAvgPrice der Materialien spiegeln das Lagerbuch (matSyncStock, läuft mit jedem saveState)
// =====================================================================

// Material zu einem Lagerschlüssel (state.inventory-Key); legt es bei Bedarf an
function matForInvKey(key, name, unit) {
  matEnsureState();
  const raw = state.materials.filter(x => x.materialType === 'RAW');
  const nameSlug = name ? matSlug(name) : '';
  let m = (nameSlug && raw.find(x => x.invKey === key && matSlug(x.name) === nameSlug))
    || (nameSlug && raw.find(x => matSlug(x.name) === nameSlug));
  if (!m) {
    const byKey = raw.find(x => x.invKey === key) || raw.find(x => x.key === key) || raw.find(x => matSlug(x.name) === key);
    if (byKey) {
      const mSlug = matSlug(byKey.name);
      const invOther = nameSlug && mSlug !== nameSlug && state.inventory
        ? Object.values(state.inventory).some(x => x && x.foodId !== key && matSlug(x.name) === mSlug)
        : false;
      if (!invOther) m = byKey;
    }
  }
  if (!m && name) {
    const invItem = state.inventory && state.inventory[key];
    const cleanName = String(name).trim();
    const mSlug = matSlug(cleanName);
    m = raw.find(x => matSlug(x.name) === mSlug);
    if (!m && invItem) {
      m = matCreate({
        id: matUuid('material:' + (mSlug || key)),
        key: mSlug || key,
        name: cleanName,
        materialType: 'RAW',
        baseUnit: typeof invNormUnit === 'function' ? invNormUnit(unit) : (unit === 'ml' ? 'ml' : 'g'),
        yieldQuantity: 100,
        macrosPerYield: invItem.nutr ? matMacros(invItem.nutr) : { kcal: 0, protein: 0, carbs: 0, fat: 0 },
        invKey: key
      });
    } else if (!m) {
      m = resolveOrCreateMaterial({ name, unit, invKey: key });
    }
  }
  if (m && !m.invKey && key) { m.invKey = key; m.updatedAt = new Date().toISOString(); }
  return m || null;
}

function matInvItemById(materialId) {
  const m = matById(materialId);
  return m ? matInvItem(m) : null;
}

// Zusatzfelder einer Belegposition: Materialbezug + feste Ist-Werte (Beträge, ohne Vorzeichen – die Richtung steht in Menge/Belegart)
function matLineExtras(foodId, foodName, unit, qty, value, srcKcal) {
  try {
    const m = matForInvKey(foodId, foodName, unit);
    if (!m) return {};
    const r1 = v => Math.round((Number(v) || 0) * 10) / 10;
    const invItem = (typeof state !== 'undefined' && state.inventory && state.inventory[foodId]) || matInvItem(m);
    const effUnit = unit || (invItem && invItem.unit) || m.baseUnit || 'g';
    let absQty = Math.abs(Number(qty) || 0);
    let f = absQty / (m.yieldQuantity || 100);
    if (m.materialType !== 'RECIPE' && matIsDiscrete(effUnit)) {
      const us = matUnitSize(m, invItem);
      f = us > 0 ? (absQty * us) / 100 : 0;
    }
    const x = m.macrosPerYield || {};
    let macros = null;
    if (matHasMacros(m) && f > 0) macros = { kcal: r1(x.kcal * f), protein: r1(x.protein * f), carbs: r1(x.carbs * f), fat: r1(x.fat * f) };
    else if (Number(srcKcal) > 0) macros = { kcal: r1(srcKcal), protein: 0, carbs: 0, fat: 0 };
    return { id: matUuid4(), materialId: m.id, snapshotMacros: macros, snapshotCost: Math.round(Math.abs(Number(value) || 0) * 10000) / 10000 };
  } catch (e) { return {}; }
}

function matDocSnapshot(lines) {
  const r1 = v => Math.round(v * 10) / 10;
  const sum = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  let cost = 0, any = false;
  (lines || []).forEach(l => {
    cost += Number(l.snapshotCost) || 0;
    if (l.snapshotMacros) { any = true; Object.keys(sum).forEach(k => { sum[k] += Number(l.snapshotMacros[k]) || 0; }); }
  });
  return { snapshotMacros: any ? { kcal: r1(sum.kcal), protein: r1(sum.protein), carbs: r1(sum.carbs), fat: r1(sum.fat) } : null, snapshotCost: Math.round(cost * 10000) / 10000 };
}

// Modus A: Rezept (× Faktor) → Einzelzutaten auf RAW-Ebene, mehrstufig. null = keine Stückliste vorhanden (Aufrufer nutzt dann rec.items).
function matRecipeLines(rec, mult) {
  if (!rec || !rec.id) return null;
  matEnsureState();
  const pid = matUuid('material:R-' + rec.id);
  if (!matById(pid) || !matBomOf(pid).length) return null;
  let flat;
  try { flat = matFlatten(pid, Number(mult) || 1); } catch (e) { console.warn('Stückliste nicht auflösbar:', e.message); return null; }
  const acc = new Map();
  flat.forEach(l => {
    const m = matById(l.materialId);
    const invItem = m ? matInvItem(m) : null;
    const srcUnit = l.unit || (m && m.baseUnit) || 'g';
    const targetUnit = (invItem && invItem.unit) || (m && m.baseUnit) || srcUnit || 'g';
    const us = m ? matUnitSize(m, invItem, srcUnit) : 0;
    const conv = matConvertQty(l.quantity, srcUnit, targetUnit, us);
    const useUnit = conv !== null ? targetUnit : srcUnit;
    const useQty = conv !== null ? conv : (Number(l.quantity) || 0);
    const converted = conv !== null && matUnitClass(srcUnit) !== matUnitClass(targetUnit);
    const k = `${l.materialId}|${useUnit}`;
    const prev = acc.get(k);
    const pt = l.posType || (prev && prev.posType) || '';
    acc.set(k, {
      materialId: l.materialId,
      unit: useUnit,
      ...(pt && pt !== 'L' ? { posType: pt } : {}),
      qty: (prev ? prev.qty : 0) + useQty,
      origQty: converted ? ((prev && prev.origUnit === srcUnit ? prev.origQty : 0) + (Number(l.quantity) || 0)) : (prev ? prev.origQty : 0),
      origUnit: converted ? srcUnit : (prev ? prev.origUnit : '')
    });
  });
  const out = [];
  acc.forEach(v => {
    const m = matById(v.materialId);
    if (!m || !(v.qty > 0)) return;
    const invItem = matInvItem(m);
    const us = matUnitSize(m, invItem, v.origUnit || v.unit);
    const y = m.yieldQuantity || 100, x = m.macrosPerYield || {};
    out.push({
      name: m.name, grams: v.qty, unit: v.unit,
      ...(v.posType && v.posType !== 'L' ? { posType: v.posType } : {}),
      ...(v.origQty > 0 && v.origUnit ? { origQty: v.origQty, origUnit: v.origUnit } : {}),
      ...(us > 0 ? { unitSize: us } : {}),
      ...(_matPosNum(invItem && invItem.unit_weight_g) || _matPosNum(m.unit_weight_g) ? { unit_weight_g: _matPosNum(invItem && invItem.unit_weight_g) || _matPosNum(m.unit_weight_g) } : {}),
      ...(_matPosNum(invItem && invItem.unit_volume_ml) || _matPosNum(m.unit_volume_ml) ? { unit_volume_ml: _matPosNum(invItem && invItem.unit_volume_ml) || _matPosNum(m.unit_volume_ml) } : {}),
      materialId: v.materialId,
      ...(matHasMacros(m) && Number(x.kcal) > 0 ? { kcal100: x.kcal * 100 / y, p100: (x.protein || 0) * 100 / y, c100: (x.carbs || 0) * 100 / y, f100: (x.fat || 0) * 100 / y } : {})
    });
  });
  return out.length ? out : null;
}

// Bestand/Ø-Preis der Materialien spiegeln das Lagerbuch (nur Änderungen schreiben → kein Updated-Churn)
function matSyncStock() {
  matEnsureState();
  const nowIso = new Date().toISOString();
  state.materials.forEach(m => {
    if (m.materialType === 'RECIPE') {
      const rit = matInvItem(m), pg = rit ? matPortionGrams(m) : 0;
      const ps = rit && pg > 0 ? Math.round(((Number(rit.currentGrams) || 0) / pg) * 100) / 100 : 0;
      if (m.stockQuantity !== ps) { m.stockQuantity = ps; m.updatedAt = nowIso; }
      return;
    }
    if (m.materialType !== 'RAW') return;
    const it = matInvItem(m);
    if (it) {
      const itW = _matPosNum(it.unit_weight_g) || _matPosNum(it.grams_per_unit);
      const itV = _matPosNum(it.unit_volume_ml) || _matPosNum(it.ml_per_unit);
      const itSz = itW || itV || _matPosNum(it.unitSize);
      if (itSz > 0 && Number(m.unitSize) !== itSz) { m.unitSize = itSz; m.updatedAt = nowIso; }
      if (itW > 0 && Number(m.unit_weight_g) !== itW) { m.unit_weight_g = itW; m.updatedAt = nowIso; }
      else if (itSz > 0 && !itV && !itW && Number(m.unit_weight_g) !== itSz) { m.unit_weight_g = itSz; m.updatedAt = nowIso; }
      if (itV > 0 && Number(m.unit_volume_ml) !== itV) { m.unit_volume_ml = itV; m.updatedAt = nowIso; }
      const normItUnit = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit || 'g');
      if (it.unit && m.baseUnit !== normItUnit) { m.baseUnit = normItUnit; m.updatedAt = nowIso; }
      const wantsDisc = !!it.trackDiscreteUnits;
      if (wantsDisc && !m.trackDiscreteUnits) { m.trackDiscreteUnits = true; m.updatedAt = nowIso; }
      else if (!wantsDisc && m.trackDiscreteUnits) { delete m.trackDiscreteUnits; m.updatedAt = nowIso; }
      const wantsOv = it.pieceCountManualOverride === true;
      if (wantsOv && !m.pieceCountManualOverride) { m.pieceCountManualOverride = true; m.updatedAt = nowIso; }
      else if (!wantsOv && m.pieceCountManualOverride) { delete m.pieceCountManualOverride; m.updatedAt = nowIso; }
      if (it.unitLabel && m.unitLabel !== it.unitLabel) { m.unitLabel = it.unitLabel; m.updatedAt = nowIso; }
    }
    const stockMult = (it && matIsDiscrete(it.unit || 'g')) ? 10000 : 100;
    const stock = it ? Math.round((Number(it.currentGrams) || 0) * stockMult) / stockMult : 0;
    const price = it && Number(it.avgPricePer100g) > 0 ? Math.round((Number(it.avgPricePer100g) / 100) * (m.yieldQuantity || 100) * 10000) / 10000 : (Number(m.movingAvgPrice) || 0);
    if (m.stockQuantity !== stock || m.movingAvgPrice !== price) { m.stockQuantity = stock; m.movingAvgPrice = price; m.updatedAt = nowIso; }
    // echter Preis vorhanden (Bon, Zugang, Bewertung) → Näherungspreis entfällt
    if (price > 0 && m.estPricePer100 !== undefined) { delete m.estPricePer100; delete m.estPriceSrc; delete m.estPriceAt; m.updatedAt = nowIso; }
    // Nährwerte zwischen Lagerartikel und Materialstamm abgleichen (exakte Werte überschreiben KI-Schätzung)
    if (it && it.nutr && Number(it.nutr.kcal100) > 0 && (!matHasMacros(m) || (!it.nutr.est && m.macrosEst))) {
      m.macrosPerYield = matMacros(it.nutr);
      if (it.nutr.est) m.macrosEst = true; else delete m.macrosEst;
      m.updatedAt = nowIso;
    } else if (it && !it.nutr && !it.nonFood && matHasMacros(m) && typeof invSetEstNutr === 'function') {
      const x = m.macrosPerYield || {};
      invSetEstNutr(it, { kcal100: x.kcal, p100: x.protein, c100: x.carbs, f100: x.fat }, 'Materialstamm', 0.45);
    }
  });
}

// =====================================================================
// Meal-Prep / Vorkochen (Phase 4, Modus B)
// Der Vorrat eines Rezepts ist ein Lagerartikel (Schlüssel rec-<rec.id>, in Gramm, mit Portion als Gebinde: unitSize = g je Portion),
// dadurch laufen Anzeige, Bewertung (Ø-Preis) und Storno über die bestehende Engine. Vorkochen = ein PRODUCTION-Beleg:
// Zutaten raus (zum Ø-Preis), Rezeptartikel rein (Wert = Summe der abgebuchten Zutaten). Beim Verzehr wird zuerst der Vorrat
// verbraucht (matExpandForBooking), ein Rest bzw. fehlender Vorrat geht per Stückliste auf die Zutaten (Modus A).
// =====================================================================
const MAT_RECIPE_STOCK_PREFIX = 'rec-';

function matRecipeMaterialOf(rec) { return rec && rec.id ? matById(matUuid('material:R-' + rec.id)) : null; }

// Gramm je Portion (Summe der aufgelösten Zutatenmengen; Stückware über unitSize umgerechnet)
function matPortionGrams(m) {
  try {
    return matFlatten(m.id, 1).reduce((s, l) => {
      const cm = matById(l.materialId);
      const u = l.unit || (cm && cm.baseUnit) || 'g';
      if (matIsDiscrete(u)) {
        const us = matUnitSize(cm, cm && matInvItem(cm));
        return s + (Number(l.quantity) || 0) * (us > 0 ? us : 0);
      }
      return s + (Number(l.quantity) || 0);
    }, 0);
  } catch (e) { return 0; }
}

// Rezept-Position für den Verzehr (eine Zeile, wird beim Buchen aufgelöst); null ohne Stückliste
function matRecipeItem(rec, mult) {
  const m = matRecipeMaterialOf(rec);
  if (!m || !matBomOf(m.id).length) return null;
  const pg = matPortionGrams(m);
  if (!(pg > 0)) return null;
  return { name: rec.name, grams: pg * (Number(mult) || 1), portions: Number(mult) || 1, materialId: m.id };
}

function matExpandForBooking(items, useStock) {
  const out = [];
  (items || []).forEach(src => {
    const m = src && src.materialId ? matById(src.materialId) : null;
    if (!m || m.materialType !== 'RECIPE') { out.push(src); return; }
    const rec = (state.recipes || []).find(r => r.id === m.recipeId);
    const pg = matPortionGrams(m);
    const portions = Number(src.portions) > 0 ? Number(src.portions) : (pg > 0 ? (Number(src.grams) || 0) / pg : 0);
    if (!(portions > 0)) return;
    const rs = useStock ? matInvItem(m) : null;
    const avail = rs ? Math.max(0, Number(rs.currentGrams) || 0) : 0;
    let rest = portions;
    if (avail > 0 && pg > 0) {
      const takeG = Math.min(avail, portions * pg);
      out.push({ name: rs.name, grams: takeG, materialId: m.id }); // vom Vorrat (Modus B)
      rest = portions - takeG / pg;
    }
    if (rest > 0.0001 && rec) { const lines = matRecipeLines(rec, rest); if (lines) out.push(...lines); } // Modus A
  });
  return out;
}

// Vorschau: welche Zutaten sind da, was kostet es (aus dem Lager)
function matProdPreview(rec, portions) {
  const m = matRecipeMaterialOf(rec);
  const lines = (m && matRecipeLines(rec, portions)) || [];
  let cost = 0, missing = 0;
  const rows = lines.map(l => {
    const it = matInvItemById(l.materialId);
    const avail = it ? Math.max(0, Number(it.currentGrams) || 0) : 0;
    const used = Math.min(l.grams, avail);
    if (it) cost += (used / 100) * (Number(it.avgPricePer100g) || 0);
    const status = !it || avail <= 0 ? 'none' : (avail + 0.05 < l.grams ? 'short' : 'ok');
    if (status !== 'ok') missing++;
    return { name: l.name, grams: l.grams, avail, status, unit: (it && it.unit) || 'g' };
  });
  const pg = m ? matPortionGrams(m) : 0;
  return { rows, cost, missing, portionGrams: pg, totalGrams: pg * portions };
}

// Bucht den Vorrat: { ok, errors[], warnings[], doc }
function matProduce(recipeId, portions) {
  const fail = e => ({ ok: false, errors: [e], warnings: [], doc: null });
  if (typeof invEnabled !== 'function' || !invEnabled()) return fail(typeof t === 'function' ? t('mat.errInvOff') : 'Warenwirtschaft ist deaktiviert.');
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (!rec) return fail(typeof t === 'function' ? t('mat.errRecipeMissing') : 'Rezept nicht gefunden.');
  const n = Number(portions);
  if (!(n > 0)) return fail(typeof t === 'function' ? t('mat.errPortionsPos') : 'Bitte eine Portionszahl > 0 angeben.');
  matSyncRecipes();
  const m = matRecipeMaterialOf(rec);
  if (!m || !matBomOf(m.id).length) return fail(typeof t === 'function' ? t('mat.errNoIngredients') : 'Das Rezept hat keine Zutaten.');
  const pg = matPortionGrams(m);
  if (!(pg > 0)) return fail(typeof t === 'function' ? t('mat.errNoWeight') : 'Das Rezept hat kein Gewicht (Zutatenmengen fehlen).');
  const lines = matRecipeLines(rec, n) || [];
  const items = [];
  const skipped = [];
  lines.forEach(l => {
    const it = matInvItemById(l.materialId);
    if (it && Number(it.currentGrams) > 0) items.push({ foodId: it.foodId, foodName: it.name, unit: it.unit, quantityGrams: -l.grams });
    else skipped.push(l.name);
  });
  const key = MAT_RECIPE_STOCK_PREFIX + rec.id;
  items.push({ foodId: key, foodName: rec.name, unit: 'g', quantityGrams: n * pg, valueFromConsumed: true });
  const res = postMaterialDocument({
    movementType: 'PRODUCTION', postingDate: getTodayStr(), referenceId: rec.id,
    referenceLabel: typeof t === 'function' ? t('mat.prodRef', { name: rec.name, n: String(n).replace('.', ',') }) : `Vorkochen: ${rec.name} × ${String(n).replace('.', ',')}`, items, save: false
  });
  if (!res.ok) return res;
  const it = state.inventory[key];
  if (it) {
    const x = m.macrosPerYield || {};
    it.recipeId = rec.id; it.trackDiscreteUnits = true; it.unitSize = Math.round(pg * 10) / 10; it.unitLabel = typeof t === 'function' ? t('mat.prodUnitLabel') : 'Portion/Portionen'; it.valueEst = false;
    if (matHasMacros(m)) it.nutr = { kcal100: Math.round(x.kcal / pg * 100), p100: Math.round(x.protein / pg * 1000) / 10, c100: Math.round(x.carbs / pg * 1000) / 10, f100: Math.round(x.fat / pg * 1000) / 10, src: typeof t === 'function' ? t('mat.prodNutrSrc') : 'Rezept (Stückliste)', auto: true };
  }
  if (!m.invKey) m.invKey = key;
  m.updatedAt = new Date().toISOString();
  if (skipped.length) res.warnings.push(typeof t === 'function' ? t('mat.prodWarnMissing', { n: skipped.length, names: skipped.slice(0, 3).join(', ') + (skipped.length > 3 ? ' …' : '') }) : `${skipped.length} Zutat${skipped.length === 1 ? '' : 'en'} nicht im Lager (${skipped.slice(0, 3).join(', ')}${skipped.length > 3 ? ' …' : ''}) – Kosten unvollständig.`);
  saveState();
  return res;
}

// ---------- Dialog „Vorkochen“ ----------
let matProdState = null; // { recipeId, portions }

function matRenderProdButton(rec) {
  if (typeof invEnabled !== 'function' || !invEnabled()) return '';
  const m = matRecipeMaterialOf(rec);
  const stock = m ? Number(m.stockQuantity) || 0 : 0;
  return `
    <button type="button" onclick="matProdOpen('${invEsc(rec.id)}')"
      class="w-full py-2.5 px-3.5 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 font-semibold text-xs flex items-center justify-center gap-2 transition">
      <span class="inline-flex items-center gap-1.5">${uiIcon('pot', 'w-4 h-4')}<span>${typeof t === 'function' ? t('mat.btnMealPrep') : 'Vorkochen / auf Bestand buchen'}</span></span>
      ${stock > 0 ? `<span class="px-2 py-0.5 rounded-full bg-sky-500/25 text-[10px]">${typeof t === 'function' ? t('mat.stockPortions', { n: stock.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 }) }) : `Vorrat: ${stock.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} Portionen`}</span>` : ''}
    </button>`;
}

function matProdPreviewHtml() {
  const rec = (state.recipes || []).find(r => r.id === matProdState.recipeId);
  if (!rec) return '';
  const p = matProdPreview(rec, matProdState.portions);
  const fmt = (g, u) => invFmtGrams(g, u);
  return `
    <div class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('mat.prodTotal', { g: invFmtGrams(p.totalGrams, 'g') }) : `Gesamt ${invFmtGrams(p.totalGrams, 'g')}`} · ${p.cost > 0 ? (typeof t === 'function' ? t('mat.prodCost', { cost: invEur(p.cost), perPortion: invEur(p.cost / (matProdState.portions || 1)) }) : `Kosten aus dem Lager ${invEur(p.cost)} (≙ ${invEur(p.cost / (matProdState.portions || 1))} je Portion)`) : (typeof t === 'function' ? t('mat.prodNoCost') : 'keine Kosten ermittelbar')}</div>
    <div class="space-y-1 mt-1.5">
      ${p.rows.map(r => `
        <div class="flex items-center justify-between gap-2 text-[11px]">
          <span class="text-zinc-200 truncate">${invEsc(r.name)}</span>
          <span class="shrink-0 ${r.status === 'ok' ? 'text-cyan-300' : (r.status === 'short' ? 'text-cyan-300' : 'text-rose-300')}">
            ${fmt(r.grams, r.unit)} ${r.status === 'ok' ? '✓' : (r.status === 'short' ? `· ${typeof t === 'function' ? t('mat.prodShort', { qty: fmt(r.avail, r.unit) }) : `nur ${fmt(r.avail, r.unit)} da`}` : `· ${typeof t === 'function' ? t('mat.prodNotInStock') : 'nicht im Lager'}`)}
          </span>
        </div>`).join('')}
    </div>
    ${p.missing ? `<div class="text-[10px] text-cyan-300 mt-1.5">${typeof t === 'function' ? t('mat.prodMissingHint', { n: p.missing }) : `${p.missing} Zutat${p.missing === 1 ? '' : 'en'} nicht (voll) im Lager: es wird nur abgebucht, was da ist, die Kosten sind dann unvollständig.`}</div>` : ''}`;
}

function matProdOpen(recipeId, portions = 4) {
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (!rec) return;
  matSyncRecipes();
  matProdState = { recipeId, portions };
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-white">${typeof t === 'function' ? t('mat.prodTitle') : 'Vorkochen'}</h3>
          <p class="text-[11px] text-zinc-400 truncate">${invEsc(rec.name)}</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <label class="block text-[11px] text-zinc-400">${typeof t === 'function' ? t('mat.prodPortions') : 'Portionen'}
        <div class="mt-1 flex items-center gap-2">
          <button type="button" onclick="matProdStep(-1)" class="w-10 h-10 rounded-xl bg-zinc-900 border border-border text-white text-lg">−</button>
          <input id="matProdPortions" type="text" inputmode="decimal" value="${String(portions).replace('.', ',')}" oninput="matProdSet(this.value)"
            class="flex-1 text-center bg-zinc-900 border border-border rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400" />
          <button type="button" onclick="matProdStep(1)" class="w-10 h-10 rounded-xl bg-zinc-900 border border-border text-white text-lg">+</button>
        </div>
      </label>
      <div id="matProdPreview" class="rounded-2xl bg-zinc-900/90 border border-border p-3">${matProdPreviewHtml()}</div>
      <p class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('mat.prodDesc') : 'Bucht die Zutaten vom Lager ab und die Portionen als Vorrat zu. Beim Loggen des Rezepts wird zuerst der Vorrat verbraucht, bis er aufgebraucht ist.'}</p>
      <div id="matProdStatus" class="text-[11px] text-rose-300 min-h-[1rem]"></div>
      <button type="button" onclick="matProdConfirm()" class="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-zinc-950 font-semibold text-xs">${typeof t === 'function' ? t('mat.prodSubmit') : 'Vorkochen buchen'}</button>
    </div>`);
}

function matProdSet(v) {
  if (!matProdState) return;
  const n = parseFloat(String(v).replace(',', '.'));
  matProdState.portions = n > 0 ? n : 0;
  const el = document.getElementById('matProdPreview');
  if (el) el.innerHTML = matProdPreviewHtml();
}

function matProdStep(dir) {
  if (!matProdState) return;
  const n = Math.max(0.5, Math.round((matProdState.portions + dir) * 2) / 2);
  const inp = document.getElementById('matProdPortions');
  if (inp) inp.value = String(n).replace('.', ',');
  matProdSet(n);
}

function matProdConfirm() {
  if (!matProdState) return;
  const res = matProduce(matProdState.recipeId, matProdState.portions);
  if (!res.ok) { const s = document.getElementById('matProdStatus'); if (s) s.textContent = res.errors[0] || (typeof t === 'function' ? t('mat.prodNotBooked') : 'Nicht gebucht.'); return; }
  const rec = (state.recipes || []).find(r => r.id === matProdState.recipeId);
  const n = matProdState.portions;
  matProdState = null;
  closeModal();
  render();
  if (typeof showToast === 'function') showToast(`${typeof t === 'function' ? t('mat.prodToast', { n: String(n).replace('.', ','), name: rec ? rec.name : '' }) : `🍳 ${String(n).replace('.', ',')} Portionen „${rec ? rec.name : ''}“ auf Bestand gebucht`}${res.warnings.length ? ' · ' + res.warnings[0] : ''}`);
}

// ---------- Artikelverzeichnis (Lager-Tab → „Stamm“) ----------
let matDirQ = '';
let matDirFilter = 'all'; // all | stock | recipe | nonutr | nobarcode | noprice
let matDirSort = 'name'; // name | article_asc | article_desc
function matDirSetSort(v) {
  matDirSort = ['name', 'article_asc', 'article_desc'].includes(v) ? v : 'name';
  matDirRefresh();
}
function matDirCompareRows(a, b, rawQ) {
  const qDigits = /^\d+$/.test(rawQ) ? rawQ : '';
  if (qDigits) {
    const aExact = String(a.m.articleNo ?? '') === qDigits ? 0 : 1;
    const bExact = String(b.m.articleNo ?? '') === qDigits ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;
  }
  if (matDirSort === 'article_asc' || matDirSort === 'article_desc') {
    const aNo = matNormalizeArticleNo(a.m.articleNo ?? (a.it && a.it.articleNo));
    const bNo = matNormalizeArticleNo(b.m.articleNo ?? (b.it && b.it.articleNo));
    if (aNo === null && bNo !== null) return 1;
    if (aNo !== null && bNo === null) return -1;
    if (aNo !== null && bNo !== null && aNo !== bNo) {
      return matDirSort === 'article_asc' ? aNo - bNo : bNo - aNo;
    }
  }
  return String((a.m && a.m.name) || (a.it && a.it.name) || '').localeCompare(String((b.m && b.m.name) || (b.it && b.it.name) || ''), 'de');
}
const matDirExpandedIds = new Set();

function matDirOnToggle(rowKey, isOpen) {
  if (!rowKey) return;
  if (isOpen) matDirExpandedIds.add(rowKey);
  else matDirExpandedIds.delete(rowKey);
}

function matHasPrice(m) {
  if (!m) return false;
  if (m.materialType !== 'RECIPE') {
    const it = matInvItem(m);
    if (it) {
      return typeof invItemHasNoPrice === 'function'
        ? !invItemHasNoPrice(it)
        : (Number(it.avgPricePer100g) > 0 && (!(Number(it.currentGrams) > 0) || Number(it.totalValue) > 0));
    }
    return Number(m.movingAvgPrice) > 0;
  }
  try { return matCalc(m.id).complete; } catch (e) { return false; }
}

// Zugehöriger Lagerartikel (Bestand/Ø-Preis sind bis Phase 3 dort maßgeblich)
function matInvItem(m) {
  if (m.materialType === 'RECIPE') return (m.invKey && (state.inventory || {})[m.invKey]) || null; // Vorrat vom Vorkochen
  const inv = state.inventory || {};
  return (m.invKey && inv[m.invKey]) || inv[matSlug(m.name)] || null;
}

// Findet bei leerem Bestand ein vorrätiges Ersatz-Material mit gleichem baseName (z. B. Haferflocken Alnatura statt Kölln)
function matFindSubstituteInvItem(materialId) {
  const m = matById(materialId);
  if (!m || m.materialType !== 'RAW' || !m.baseName) return null;
  const baseSlug = matSlug(m.baseName);
  if (!baseSlug) return null;
  const isMl = m.baseUnit === 'ml';
  let best = null;
  let bestGrams = 0;
  (state.materials || []).forEach(x => {
    if (!x || x.id === m.id || x.materialType !== 'RAW' || !x.baseName) return;
    if (!!x.nonFood !== !!m.nonFood || (x.baseUnit === 'ml') !== isMl) return;
    if (matSlug(x.baseName) !== baseSlug) return;
    const it = matInvItem(x);
    if (it && typeof invIsActiveItem === 'function' && !invIsActiveItem(it)) return;
    const grams = it ? Number(it.currentGrams) || 0 : 0;
    if (grams > bestGrams) { best = it; bestGrams = grams; }
  });
  return best;
}

// Leitet optional Marke & Basis-Artikel aus dem Namen ab (nutzt mdBrandList(), falls geladen)
function matGuessBrandAndBase(name) {
  const clean = String(name || '').trim();
  if (!clean) return { brand: '', baseName: '' };
  const brands = typeof mdBrandList === 'function' ? mdBrandList() : [];
  const norm = ' ' + (typeof invNormalizeText === 'function' ? invNormalizeText(clean) : clean.toLowerCase()) + ' ';
  const hit = brands.find(b => norm.includes(` ${b} `));
  if (!hit) return { brand: '', baseName: clean };
  const tokens = clean.split(/\s+/);
  const brandWords = [];
  const restWords = [];
  tokens.forEach(tok => {
    const tNorm = typeof invNormalizeText === 'function' ? invNormalizeText(tok) : tok.toLowerCase();
    if (hit.split(/\s+/).includes(tNorm)) brandWords.push(tok);
    else restWords.push(tok);
  });
  return {
    brand: brandWords.join(' '),
    baseName: restWords.join(' ') || clean
  };
}

let matToolsOpen = false;

function matDirBuildRowFromInv(it) {
  return {
    id: '',
    materialType: 'RAW',
    name: it.name || it.foodId,
    baseUnit: typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g'),
    yieldQuantity: 100,
    nonFood: !!it.nonFood,
    macrosPerYield: it.nutr ? {
      kcal: Number(it.nutr.kcal100) || 0,
      protein: Number(it.nutr.p100) || 0,
      carbs: Number(it.nutr.c100) || 0,
      fat: Number(it.nutr.f100) || 0
    } : {}
  };
}

function matDirRows() {
  matEnsureState();
  const rawQ = String(matDirQ || "").trim();
  const q = typeof invNormalizeText === 'function' ? invNormalizeText(matDirQ) : String(matDirQ || '').toLowerCase();
  const matchedInvKeys = new Set();
  const allRows = state.materials.map(m => {
    const it = matInvItem(m);
    if (it && it.foodId) matchedInvKeys.add(it.foodId);
    return { m, it };
  });
  Object.values(state.inventory || {}).forEach(it => {
    if (!it || !it.foodId || matchedInvKeys.has(it.foodId)) return;
    allRows.push({ m: matDirBuildRowFromInv(it), it });
  });

  if (matDirFilter === 'trash' || matDirFilter === 'archived') {
    const wantDeleted = matDirFilter === 'trash';
    const filtered = allRows
      .filter(({ it }) => it && (wantDeleted ? it.is_deleted === true : (it.archived === true && it.is_deleted !== true)))
      .filter(({ m, it }) => {
        if (!q) return true;
        const eans = m.id ? matEansOf(m.id) : [];
        const artNoStr = String(m.articleNo ?? '');
        const hay = artNoStr + ' ' + (it.name || m.name || '') + ' ' + (m.baseName || '') + ' ' + (m.brand || '') + ' ' + eans.join(' ');
        const normHay = typeof invNormalizeText === 'function' ? invNormalizeText(hay) : hay.toLowerCase();
        return normHay.includes(q);
      });
    if (wantDeleted) {
      return filtered.sort((a, b) => String(b.it.deleted_at || '').localeCompare(String(a.it.deleted_at || '')) || String(a.it.name || '').localeCompare(String(b.it.name || ''), 'de'));
    }
    return filtered.sort((a, b) => String(a.it.name || '').localeCompare(String(b.it.name || ''), 'de'));
  }

  return allRows
    .filter(({ m, it }) => {
      if (m && m.deleted_at) return false;
      if (it && typeof invIsActiveItem === 'function' && !invIsActiveItem(it)) return false;
      const stock = it ? Number(it.currentGrams) || 0 : 0;
      const min = it ? (typeof phMinStock === 'function' ? phMinStock(it) : (Number(it.minThresholdGrams) || 0)) : 0;
      const itemType = typeof phItemType === 'function' ? phItemType(it, m) : (m.nonFood ? 'nonfood' : 'food');
      const isMed = itemType === 'medication';
      const isSupp = itemType === 'supplement';
      const isLow = m.materialType === 'RAW' && (isMed || isSupp
        ? (typeof phNeedsReorder === 'function' ? phNeedsReorder(it) : (min > 0 && stock < min))
        : (min > 0 ? stock <= min : stock <= 0));
      // Im Alltags-Filter („Vorrat“) erscheinen Medikamente aus der Hausapotheke nicht zwischen Lebensmitteln (außer bei gezielter Suche)
      if (matDirFilter === 'all' && isMed && !q) return false;
      if (matDirFilter === 'food' && (m.materialType !== 'RAW' || itemType !== 'food')) return false;
      if (matDirFilter === 'supplement' && !isSupp) return false;
      if (matDirFilter === 'pharmacy') {
        if (!isMed) return false;
        const locF = typeof phLocationFilter !== 'undefined' ? phLocationFilter : 'all';
        if (locF !== 'all') {
          const loc = typeof phStorageLocation === 'function' ? phStorageLocation(it, m) : '';
          if (loc !== locF) return false;
        }
      }
      if (matDirFilter === 'stock' && (!(stock > 0) || (isMed && !q))) return false;
      if (matDirFilter === 'low' && !isLow) return false;
      if (matDirFilter === 'recipe' && m.materialType !== 'RECIPE') return false;
      if (matDirFilter === 'nonutr' && (isMed || matHasMacros(m))) return false;
      const eans = m.id ? matEansOf(m.id) : [];
      if (matDirFilter === 'nobarcode' && (m.materialType !== 'RAW' || eans.length > 0)) return false;
      if (matDirFilter === 'noprice' && matHasPrice(m)) return false;
      if (typeof pantryFilterLoad === 'function' && typeof pantryFilterMatchesItem === 'function') {
        const pf = pantryFilterLoad('items');
        if (typeof pantryFilterActiveCount === 'function' && pantryFilterActiveCount('items') > 0) {
          if (!pantryFilterMatchesItem({ m, it }, pf)) return false;
        }
      }
      const catLabel = it && typeof invCategoryById === 'function' && typeof invItemCategory === 'function'
        ? (invCategoryById(invItemCategory(it)).label || '')
        : '';
      const phMeta = it ? [it.active_ingredient, it.dosage_form, it.strength, it.storage_location].filter(Boolean).join(' ') : '';
      const artNoStr = String(m.articleNo ?? '');
      const hay = artNoStr + ' ' + (m.name || '') + ' ' + (m.baseName || '') + ' ' + (m.brand || '') + ' ' + catLabel + ' ' + phMeta + ' ' + eans.join(' ');
      const normHay = typeof invNormalizeText === 'function' ? invNormalizeText(hay) : hay.toLowerCase();
      return !q || normHay.includes(q) || (rawQ && artNoStr.includes(rawQ));
    })
    .sort((a, b) => matDirCompareRows(a, b, rawQ));
}

function matDirRowsHtml() {
  const rows = matDirRows();
  if (typeof requestAnimationFrame === 'function' && typeof pantryColSyncLayout === 'function') {
    requestAnimationFrame(() => pantryColSyncLayout('items'));
  }
  if (matDirFilter === 'trash') {
    if (!rows.length) return `<p class="text-sm text-zinc-500 text-center py-8">${typeof t === 'function' ? t('mat.trashEmpty') : 'Der Papierkorb ist leer.'}</p>`;
    return `
      <div class="rounded-xl bg-zinc-900/70 border border-border px-3 py-2 text-[11px] text-zinc-400">
        ${typeof t === 'function' ? t('mat.trashHint') : 'Artikel im Papierkorb sind aus Vorrat, Suche und Zutaten-Auswahlen ausgeblendet. Rezepte und Buchungshistorie bleiben erhalten.'}
      </div>` + rows.map(({ it }) => {
      const key = invEsc(it.foodId);
      const jsKey = typeof invEscJsArg === 'function' ? invEscJsArg(it.foodId) : key;
      const stockTxt = Number(it.currentGrams) > 0 && typeof invFmtStock === 'function' ? invFmtStock(it) : (typeof t === 'function' ? t('mat.empty') : 'Leer');
      const delTxt = typeof invFormatDeletedAt === 'function' && it.deleted_at ? invFormatDeletedAt(it.deleted_at) : '';
      return `
        <div class="w-full rounded-2xl bg-card border border-rose-500/25 p-3 flex items-center justify-between gap-2.5">
          <button type="button" onclick="invOpenItem('${key}')" class="min-w-0 flex-1 text-left flex items-center gap-2.5">
            <span class="w-9 h-9 shrink-0 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-300">${typeof invItemIcon === 'function' ? invItemIcon(it.name, 'w-4 h-4') : ''}</span>
            <span class="min-w-0 flex-1 space-y-0.5">
              <span class="block text-sm font-semibold text-white truncate">${invEsc(it.name)}</span>
              <span class="block text-[11px] text-zinc-400 truncate">${typeof t === 'function' ? t('mat.stockLine', { qty: invEsc(stockTxt) }) : `Bestand: ${invEsc(stockTxt)}`}${delTxt ? (typeof t === 'function' ? t('mat.deletedAt', { dt: invEsc(delTxt) }) : ` · Gelöscht ${invEsc(delTxt)}`) : ''}</span>
            </span>
          </button>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="event.stopPropagation(); invRestoreItem('${jsKey}')" class="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-semibold transition">${typeof t === 'function' ? t('mat.btnRestore') : 'Wiederherstellen'}</button>
            <button type="button" onclick="event.stopPropagation(); invPurgeItem('${jsKey}')" class="px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-semibold transition">${typeof t === 'function' ? t('mat.btnPurge') : 'Endgültig löschen'}</button>
          </div>
        </div>`;
    }).join('');
  }
  if (matDirFilter === 'archived') {
    if (!rows.length) return `<p class="text-sm text-zinc-500 text-center py-8">${typeof t === 'function' ? t('mat.archivedEmpty') : 'Keine archivierten Artikel.'}</p>`;
    return rows.map(({ it }) => {
      const key = invEsc(it.foodId);
      const jsKey = typeof invEscJsArg === 'function' ? invEscJsArg(it.foodId) : key;
      const stockTxt = Number(it.currentGrams) > 0 && typeof invFmtStock === 'function' ? invFmtStock(it) : (typeof t === 'function' ? t('mat.empty') : 'Leer');
      return `
        <div class="w-full rounded-2xl bg-card border border-border p-3 flex items-center justify-between gap-2.5">
          <button type="button" onclick="invOpenItem('${key}')" class="min-w-0 flex-1 text-left flex items-center gap-2.5">
            <span class="w-9 h-9 shrink-0 rounded-xl bg-zinc-900 border border-border flex items-center justify-center text-zinc-400">${typeof invItemIcon === 'function' ? invItemIcon(it.name, 'w-4 h-4') : ''}</span>
            <span class="min-w-0 flex-1 space-y-0.5">
              <span class="block text-sm font-semibold text-white truncate">${invEsc(it.name)}</span>
              <span class="block text-[11px] text-zinc-400 truncate">${typeof t === 'function' ? t('mat.archivedLine', { qty: invEsc(stockTxt) }) : `Archiviert · Bestand: ${invEsc(stockTxt)}`}</span>
            </span>
          </button>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="event.stopPropagation(); invRestoreItem('${jsKey}')" class="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-semibold transition">${typeof t === 'function' ? t('mat.btnActivate') : 'Aktivieren'}</button>
            <button type="button" onclick="event.stopPropagation(); invSoftDeleteItem('${jsKey}')" title="${typeof t === 'function' ? t('mat.toTrashTitle') : 'In den Papierkorb'}" class="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-rose-500/20 border border-border hover:border-rose-500/35 text-zinc-300 hover:text-rose-300 text-xs font-semibold transition">${typeof t === 'function' ? t('mat.btnTrash') : 'Papierkorb'}</button>
          </div>
        </div>`;
    }).join('');
  }
  if (!rows.length) {
    if (matDirFilter === 'pharmacy' && typeof phOpenAddModal === 'function') {
      return `<div class="text-center py-8 space-y-2"><p class="text-sm text-zinc-500">${typeof t === 'function' ? t('mat.phEmpty') : 'Noch keine Medikamente in der Hausapotheke.'}</p><button type="button" onclick="phOpenAddModal({ type: 'medication' })" class="px-3.5 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-zinc-950 text-xs font-bold transition">${typeof t === 'function' ? t('mat.phAddFirst') : '+ Erstes Medikament anlegen'}</button></div>`;
    }
    const totalActiveInv = Object.values(state.inventory || {}).filter(it => it && it.is_deleted !== true && it.archived !== true).length;
    if (totalActiveInv === 0 && !String(matDirQ || '').trim() && typeof onboardingRenderEmptyState === 'function') {
      return onboardingRenderEmptyState('inventory', {
        titleFallback: 'Noch kein Vorrat erfasst.',
        bodyFallback: 'Trag 2–3 Dinge ein, die du immer zu Hause hast. Sobald du kochst, zieht ember die Mengen automatisch hier ab und warnt vor dem Ablaufdatum.',
        primaryFallback: '+ Erstes Item anlegen',
        primaryOnClick: 'invOpenStockAddForm()',
        secondaryFallback: 'Vorrat per Foto/Bon erfassen',
        secondaryOnClick: "openReceiptScanModal('stock')"
      });
    }
    return `<p class="text-sm text-zinc-500 text-center py-8">${typeof t === 'function' ? t('mat.emptyFilter') : 'Keine Artikel für diese Auswahl.'}</p>`;
  }
  const renderItemRow = ({ m, it }) => {
    const x = m.macrosPerYield || {};
    const unit = matUnitLabel(m.baseUnit);
    const kgUnit = unit === 'ml' ? 'l' : 'kg';
    const isRec = m.materialType === 'RECIPE';
    const isMed = !isRec && typeof phIsMedication === 'function' && phIsMedication(it, m);
    const isPharm = !isRec && typeof phIsPharmacyItem === 'function' && phIsPharmacyItem(it, m);
    const stock = it ? Number(it.currentGrams) || 0 : 0;
    const min = it ? (typeof phMinStock === 'function' ? phMinStock(it) : (Number(it.minThresholdGrams) || 0)) : 0;
    const low = !isRec && it && (isPharm
      ? (typeof phNeedsReorder === 'function' ? phNeedsReorder(it) : (min > 0 && stock < min))
      : (min > 0 ? stock <= min : stock <= 0));
    const bar = !isRec && min > 0 ? Math.max(3, Math.min(100, (stock / (min * 2)) * 100)) : 0;
    const rowKey = String(m.id || (it && it.foodId) || m.name || '');
    const isExpanded = rowKey ? matDirExpandedIds.has(rowKey) : false;

    const catInfo = !isRec && it && typeof invItemCategory === 'function' && typeof invCategoryById === 'function'
      ? invCategoryById(invItemCategory(it))
      : null;
    const catLabel = isRec
      ? (typeof t === 'function' ? t('mat.badgeRecipe') : 'Rezept')
      : (isMed ? (typeof t === 'function' ? t('mat.phShort') : 'Hausapotheke') : (catInfo && catInfo.label ? catInfo.label : (m.nonFood ? 'Non-Food' : '–')));

    let priceRightHtml = '';
    let priceBadgeHtml = '';
    let priceColHtml = '<span class="text-slate-500">–</span>';
    if (!isRec) {
      if (it && Number(it.avgPricePer100g) > 0) {
        const pTxt = `Ø ${invEur(it.avgPricePer100g * 10)}/${kgUnit}`;
        priceRightHtml = `<span class="text-xs font-semibold tabular-nums text-sky-300 whitespace-nowrap">${pTxt}</span>`;
        priceBadgeHtml = `<span class="px-1.5 py-0.5 rounded-md bg-sky-500/10 border border-sky-500/25 text-sky-300 text-[10px] font-semibold tabular-nums whitespace-nowrap">${pTxt}</span>`;
        priceColHtml = `<span class="tabular-nums text-slate-400">${invEur(it.avgPricePer100g * 10)}/${kgUnit}</span>`;
      } else {
        let calc = null;
        try { if (m.id) calc = matCalc(m.id); } catch (e) {}
        if (calc && calc.complete && calc.cost > 0) {
          const per100 = (calc.cost / (m.yieldQuantity || 1)) * 100;
          const isEst = (calc.estimated || []).length > 0;
          const pTxt = `${isEst ? '≈ ' : ''}${invEur(per100 * 10)}/${kgUnit}`;
          priceRightHtml = `<span class="text-xs font-semibold tabular-nums ${isEst ? 'text-zinc-300' : 'text-zinc-400'} whitespace-nowrap"${isEst && m.estPriceSrc ? ` title="${invEsc(m.estPriceSrc)}"` : ''}>${pTxt}</span>`;
          priceBadgeHtml = `<span class="px-1.5 py-0.5 rounded-md bg-zinc-900 border border-border ${isEst ? 'text-zinc-300' : 'text-zinc-400'} text-[10px] font-medium tabular-nums whitespace-nowrap"${isEst && m.estPriceSrc ? ` title="${invEsc(m.estPriceSrc)}"` : ''}>${pTxt}</span>`;
          priceColHtml = `<span class="tabular-nums text-slate-400"${isEst && m.estPriceSrc ? ` title="${invEsc(m.estPriceSrc)}"` : ''}>${pTxt}</span>`;
        } else if (!isMed) {
          priceRightHtml = `<span class="text-xs font-semibold text-cyan-400 whitespace-nowrap">${typeof t === 'function' ? t('mat.noPrice') : 'ohne Preis'}</span>`;
          priceBadgeHtml = `<span class="px-1.5 py-0.5 rounded-md bg-zinc-900 border border-border text-cyan-400 text-[10px] font-medium whitespace-nowrap">${typeof t === 'function' ? t('mat.noPrice') : 'ohne Preis'}</span>`;
          priceColHtml = `<span class="text-xs text-cyan-400/90">${typeof t === 'function' ? t('mat.noPrice') : 'ohne Preis'}</span>`;
        }
      }
    }

    let recInfo = '';
    let recCostRight = '';
    let recCostRaw = '';
    if (isRec) {
      const rec = (state.recipes || []).find(r => r.id === m.recipeId);
      let cost = null;
      try { const c = matCalc(m.id); cost = c.complete ? `${(c.estimated || []).length ? '≈ ' : ''}${invEur(c.cost)}` : `≥ ${invEur(c.cost)}`; } catch (e) {}
      const diff = rec ? Math.round(x.kcal - calcRecipeTotals(rec).kcal) : 0;
      recInfo = `${typeof t === 'function' ? t('mat.ingCount', { n: matBomOf(m.id).length }) : `${matBomOf(m.id).length} Zutaten`}${cost ? ' · ' + (typeof t === 'function' ? t('mat.perPortShort', { cost }) : cost + ' / Port.') : ''}${Math.abs(diff) > 10 ? ` · <span class="text-cyan-400">Δ ${diff > 0 ? '+' : ''}${diff} kcal</span>` : ''}`;
      if (cost) {
        recCostRight = `<span class="text-sm font-semibold tabular-nums text-cyan-300 whitespace-nowrap">${cost}</span>`;
        recCostRaw = cost;
      }
    }

    const openAction = isRec
      ? `openRecipeDetail('${invEsc(m.recipeId || '')}','inventory')`
      : (it ? `invOpenItem('${invEsc(it.foodId)}')` : (m.id ? `matEanOpen('${invEsc(m.id)}')` : ''));
    const eans = !isRec && m.id ? matEansOf(m.id) : [];
    const eanBadge = eans.length
      ? `<span class="px-1.5 py-0.5 rounded-md bg-zinc-900 border border-border text-zinc-400 text-[10px] font-mono whitespace-nowrap">EAN ${invEsc(eans[0])}${eans.length > 1 ? ` (+${eans.length - 1})` : ''}</span>`
      : '';
    const eanBtn = !isRec && m.id
      ? `<button type="button" onclick="event.stopPropagation(); matEanOpen('${invEsc(m.id)}')" title="${typeof t === 'function' ? t('mat.editEanTitle') : 'Stammsatz / EAN bearbeiten'}" class="shrink-0 min-h-[36px] sm:min-h-0 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-xl border text-xs font-semibold transition ${eans.length ? 'border-border text-zinc-300 bg-zinc-800 hover:bg-zinc-700' : 'border-cyan-500/40 text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20'}">${eans.length ? '✎ EAN' : '+ EAN'}</button>`
      : '';
    const toRecBtn = !isRec && m.id && !m.nonFood && !isMed && typeof mtrOpen === 'function'
      ? `<button type="button" onclick="event.stopPropagation(); mtrOpen('${invEsc(m.id)}')" title="${typeof t === 'function' ? t('mat.toRecipeTitle') : 'In Rezept mit Zutaten umwandeln'}" aria-label="${typeof t === 'function' ? t('mat.toRecipeTitle') : 'In Rezept umwandeln'}" class="shrink-0 min-h-[36px] sm:min-h-0 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-xl border border-border bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition">↳</button>`
      : '';
    const mergeBtn = !isRec && m.id && typeof mdOpenHarmonize === 'function'
      ? `<button type="button" onclick="event.stopPropagation(); mdOpenHarmonize('${invEsc(m.id)}')" title="${typeof t === 'function' ? t('mat.mergeTitle') : 'Mit anderem Artikel zusammenführen'}" aria-label="${typeof t === 'function' ? t('mat.mergeTitle') : 'Artikel zusammenführen'}" class="shrink-0 min-h-[36px] sm:min-h-0 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-xl border border-border bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition">⇄</button>`
      : '';
    const invOpenIc = !isRec && it && typeof invCountFindOpen === 'function' ? invCountFindOpen(it.foodId) : null;
    const invCountBtn = !isRec && typeof invCountStart === 'function' && (it || m.id)
      ? `<button type="button" onclick="event.stopPropagation(); invCountStart('${invEsc(it ? it.foodId : '')}', { materialId: '${invEsc(m.id || '')}' })" title="${invOpenIc ? (typeof t === 'function' ? t('mat.resumeCountTitle', { doc: invEsc(invOpenIc.docNo) }) : `Offene Inventur fortsetzen (${invEsc(invOpenIc.docNo)})`) : (typeof t === 'function' ? t('mat.startCountTitle') : 'Inventur starten')}" aria-label="${typeof t === 'function' ? t('mat.startCountTitle') : 'Inventur starten'}" class="shrink-0 min-h-[36px] sm:min-h-0 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-xl border text-xs font-semibold transition ${invOpenIc ? 'border-cyan-500/40 text-cyan-300 bg-cyan-500/15 hover:bg-cyan-500/25' : 'border-sky-500/35 text-sky-300 bg-sky-500/10 hover:bg-sky-500/20'}">Inv</button>`
      : '';
    const openBtn = openAction
      ? `<button type="button" onclick="event.stopPropagation(); ${openAction}" class="shrink-0 inline-flex items-center gap-1 min-h-[36px] sm:min-h-0 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-semibold transition"><span>${isRec ? (typeof t === 'function' ? t('mat.openRecipe') : 'Rezept öffnen') : (it ? (typeof t === 'function' ? t('mat.openItem') : 'Artikel öffnen') : (typeof t === 'function' ? t('mat.openMaster') : 'Stammsatz'))}</span>${typeof uiIcon === 'function' ? uiIcon('external', 'w-3 h-3') : ''}</button>`
      : '';

    const stockText = isRec
      ? (Number(m.stockQuantity) > 0 ? `${Number(m.stockQuantity).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} Port.` : (typeof t === 'function' ? t('mat.noStock') : 'kein Vorrat'))
      : (stock > 0 ? (isPharm && typeof phFmtQty === 'function' ? phFmtQty(stock, it.unit) : invFmtStock(it)) : (typeof t === 'function' ? t('mat.empty') : 'Leer'));
    const stockBadge = isRec
      ? `<span class="px-2 py-0.5 rounded-md border ${Number(m.stockQuantity) > 0 ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300 font-semibold' : 'bg-zinc-900 border-border text-zinc-500'} text-[11px] whitespace-nowrap">${stockText}</span>`
      : (stock > 0
        ? `<span class="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[11px] font-semibold whitespace-nowrap">${stockText}</span>`
        : `<span class="px-2 py-0.5 rounded-md bg-zinc-900 border border-border text-zinc-400 text-[11px] whitespace-nowrap">${typeof t === 'function' ? t('mat.empty') : 'Leer'}</span>`);
    const totalValNum = !isRec && it ? Number(it.totalValue) || 0 : 0;
    const valBadge = totalValNum > 0
      ? `<span class="px-1.5 py-0.5 rounded-md bg-zinc-900 border border-border text-zinc-200 text-[10px] font-semibold tabular-nums whitespace-nowrap">${invEur(totalValNum)}</span>`
      : '';
    const mobileRightVal = isRec
      ? (recCostRight || '')
      : (totalValNum > 0
        ? `<span class="text-sm font-semibold tabular-nums text-white whitespace-nowrap">${invEur(totalValNum)}</span>`
        : priceRightHtml);
    const deskTotalCol = isRec
      ? (recCostRaw ? `<span class="tabular-nums font-semibold text-cyan-300">${recCostRaw}</span>` : '<span class="text-slate-500">–</span>')
      : (totalValNum > 0
        ? `<span class="tabular-nums font-semibold text-white">${invEur(totalValNum)}</span>`
        : '<span class="text-slate-500">–</span>');

    const hasMacros = matHasMacros(m);
    const phSub = isPharm && typeof phRowSublineHtml === 'function' ? phRowSublineHtml(it) : '';
    const phBadges = isPharm && typeof phRowBadgesHtml === 'function' ? phRowBadgesHtml(it) : '';
    const phQuickBtn = isPharm && typeof phRowQuickTakeBtnHtml === 'function' ? phRowQuickTakeBtnHtml(it) : '';
    const shortMacroTxt = isMed
      ? (phSub || (typeof t === 'function' ? t('mat.phShort') : 'Hausapotheke'))
      : (hasMacros
        ? `${Math.round(x.kcal)} kcal · P ${x.protein} · KH ${x.carbs} · F ${x.fat}`
        : (phSub || (m.nonFood ? 'Non-Food' : `<span class="text-cyan-400/90">${typeof t === 'function' ? t('mat.noNutr') : 'keine Nährwerte'}</span>`)));
    const artNoStr = matFormatArticleNo(m);
    const artNoBadge = artNoStr !== '–' ? `<span class="font-mono text-slate-400">${invEsc(artNoStr)}</span> · ` : '';

    const fullNutrLine = isRec
      ? `${recInfo ? recInfo + ' · ' : ''}${hasMacros ? `${Math.round(x.kcal)} kcal · P ${x.protein} g · KH ${x.carbs} g · F ${x.fat} g` : `<span class="text-cyan-400">${typeof t === 'function' ? t('mat.noNutr') : 'keine Nährwerte'}</span>`}`
      : (isMed
        ? (phSub || (typeof t === 'function' ? t('mat.medFull') : 'Medikament (Hausapotheke · ohne Nährwert-Erfassung)'))
        : (m.nonFood
          ? (typeof t === 'function' ? t('mat.nonFoodFull') : 'Non-Food-Artikel (ohne Nährwert-Erfassung)')
          : (hasMacros
            ? `${typeof t === 'function' ? t('mat.per100Prefix', { unit }) : `Je 100 ${unit}:`} ${Math.round(x.kcal)} kcal · P ${x.protein} g · KH ${x.carbs} g · F ${x.fat} g${m.nutrSrc ? ` <span class="text-zinc-500">(${invEsc(m.nutrSrc)})</span>` : ''}`
            : `<span class="text-cyan-400">${typeof t === 'function' ? t('mat.noNutrStored') : 'Keine Nährwerte hinterlegt'}</span>`)));

    const minInfo = !isRec && min > 0
      ? `<span class="px-1.5 py-0.5 rounded-md bg-zinc-900 border border-border text-zinc-400 text-[10px] whitespace-nowrap">Min ${isPharm && typeof phFmtQty === 'function' ? phFmtQty(min, it.unit) : invFmtGrams(min, unit)}</span>`
      : '';

    const metaBadges = [
      stockBadge,
      phBadges,
      valBadge,
      priceBadgeHtml,
      minInfo,
      eanBadge
    ].filter(Boolean).join('');

    const expSt = isPharm && typeof phExpiryStatus === 'function' ? phExpiryStatus(it) : { status: 'none' };
    const borderCls = expSt.status === 'expired'
      ? 'border-rose-500/45'
      : (expSt.status === 'soon' || expSt.status === 'warn'
        ? 'border-amber-500/40'
        : (low && stock > 0 ? 'border-cyan-500/35' : 'border-border'));

    const statusHeadBadge = isRec
      ? `<span class="shrink-0 px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[11px] font-semibold">${typeof t === 'function' ? t('mat.badgeRecipe') : 'Rezept'}</span>`
      : (isPharm && phBadges
        ? `<span class="inline-flex items-center gap-1 flex-wrap">${phBadges}</span>`
        : (expSt.status === 'expired'
          ? `<span class="shrink-0 px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/35 text-rose-300 text-[11px] font-semibold">Abgelaufen</span>`
          : (low && stock > 0
            ? `<span class="shrink-0 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-semibold">Niedrig</span>`
            : `<span class="shrink-0 px-2 py-0.5 rounded-md bg-zinc-800/80 border border-border text-slate-300 text-[11px] font-medium truncate max-w-[160px]">${invEsc(catLabel)}</span>`)));

    const mobileFooterParts = [
      artNoStr !== '–' ? `<span class="font-mono">${invEsc(artNoStr)}</span>` : '',
      `<span class="${stock > 0 ? (low ? 'text-cyan-300 font-medium' : 'text-slate-300') : 'text-slate-500'}">${invEsc(stockText)}</span>`,
      !isRec && totalValNum > 0 && it && Number(it.avgPricePer100g) > 0 ? `Ø ${invEur(it.avgPricePer100g * 10)}/${kgUnit}` : '',
      isRec ? `${matBomOf(m.id).length} Zutaten` : ''
    ].filter(Boolean).join(' · ');

    const detailBody = `
        <div class="px-3.5 sm:px-4 pb-3 pt-2.5 border-t border-white/[0.06] space-y-2.5">
          <div class="flex items-center gap-1.5 flex-wrap">${metaBadges}</div>
          <div class="text-xs text-zinc-300 leading-relaxed">${fullNutrLine}</div>
          ${bar > 0 ? `<div class="h-1.5 rounded-full bg-zinc-800 overflow-hidden"><div class="h-full rounded-full ${low ? 'bg-cyan-400' : 'bg-cyan-400/80'}" style="width:${bar}%"></div></div>` : ''}
          <div class="pt-0.5 flex items-center justify-between gap-2 flex-wrap">
            ${openBtn || '<span></span>'}
            <div class="flex items-center gap-1.5 flex-wrap">
              ${invCountBtn}${toRecBtn}${mergeBtn}${eanBtn}
            </div>
          </div>
        </div>`;

    const colRow = { m, it, isRec, isPharm, isMed, catLabel, stock, stockText, low, unit, kgUnit, x, totalValNum, recCostRaw, priceColHtml, deskTotalCol, phBadges, phQuickBtn };
    const desktopRowHtml = typeof pantryColDesktopRowHtml === 'function'
      ? pantryColDesktopRowHtml('items', colRow)
      : `
          <div class="hidden lg:grid grid-cols-[minmax(0,1fr)_140px_120px_120px_120px_28px] gap-4 items-center px-4 py-3 hover:bg-white/[0.04] transition-colors">
            <div class="min-w-0 flex items-center gap-2">
              ${isRec ? `<span class="shrink-0 px-1.5 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[10px] font-semibold">${typeof t === 'function' ? t('mat.badgeRecipe') : 'Rezept'}</span>` : ''}
              <span class="text-sm font-medium text-white truncate" title="${invEsc(m.name)}">${invEsc(m.name)}</span>
              ${matSyncBadgeHtml(m)}
              ${isPharm && phBadges ? `<span class="inline-flex items-center gap-1 shrink-0">${phBadges}</span>` : ''}
            </div>
            <div class="text-xs text-slate-400 truncate" title="${invEsc(catLabel)}">${invEsc(catLabel)}</div>
            <div class="text-right text-sm tabular-nums ${stock > 0 ? (low ? 'text-cyan-300 font-semibold' : 'text-zinc-200') : 'text-slate-500'}">${invEsc(stockText)}</div>
            <div class="text-right text-sm">${isRec ? '<span class="text-slate-500">–</span>' : priceColHtml}</div>
            <div class="text-right text-sm">${phQuickBtn || deskTotalCol}</div>
            <div class="flex justify-end text-slate-500 transition-transform duration-150 group-open:rotate-90">${typeof uiIcon === 'function' ? uiIcon('chevron', 'w-4 h-4') : '›'}</div>
          </div>`;
    const extraMobileHtml = typeof pantryColExtraMobileHtml === 'function' ? pantryColExtraMobileHtml('items', colRow) : '';

    return `
      <details ontoggle="matDirOnToggle('${invEsc(rowKey)}', this.open)" class="group rounded-xl lg:rounded-none bg-zinc-900/90 lg:bg-transparent border ${borderCls} lg:border-0 lg:border-b lg:border-white/[0.06] overflow-hidden transition"${isExpanded ? ' open' : ''}>
        <summary class="cursor-pointer list-none [&::-webkit-details-marker]:hidden select-none">
          <!-- Mobile Card-View (< lg) -->
          <div class="block lg:hidden p-3.5 sm:p-4 space-y-2.5 hover:bg-white/[0.03] transition-colors">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5 min-w-0 flex-wrap">
                ${statusHeadBadge}
                ${matSyncBadgeHtml(m)}
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                ${phQuickBtn || mobileRightVal}
                <span class="text-slate-500 transition-transform duration-150 group-open:rotate-90">${typeof uiIcon === 'function' ? uiIcon('chevron', 'w-4 h-4') : '›'}</span>
              </div>
            </div>
            <div class="text-[15px] font-semibold text-white leading-snug break-words line-clamp-2">${invEsc(m.name)}</div>
            <div class="text-xs text-slate-400 leading-snug">${mobileFooterParts || shortMacroTxt}</div>
            ${extraMobileHtml}
          </div>
          <!-- Desktop Data-Table Row (>= lg) -->
          ${desktopRowHtml}
        </summary>
        ${detailBody}
      </details>`;
  };
  const grpBy = typeof pantryGroupLoad === 'function' ? pantryGroupLoad('items') : 'none';
  if (grpBy !== 'none' && typeof PANTRY_GROUP_DEFS !== 'undefined' && typeof pantryGroupHeaderHtml === 'function') {
    const gDef = (PANTRY_GROUP_DEFS.items || []).find(g => g.key === grpBy);
    if (gDef && typeof gDef.get === 'function') {
      const buckets = new Map();
      rows.forEach(entry => {
        const k = gDef.get(entry);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(entry);
      });
      const sortedKeys = Array.from(buckets.keys()).sort((a, b) => {
        if (a === '__EMPTY__') return 1;
        if (b === '__EMPTY__') return -1;
        return String(a).localeCompare(String(b), 'de');
      });
      const collapsed = (typeof _pantryCollapsedGroups !== 'undefined' && _pantryCollapsedGroups.items) ? _pantryCollapsedGroups.items : new Set();
      return sortedKeys.map(k => {
        const list = buckets.get(k);
        const subtotal = list.reduce((acc, entry) => {
          if (typeof pantryItemTotalValue === 'function') return acc + pantryItemTotalValue(entry.m, entry.it, 0);
          return acc + (entry.it ? (Number(entry.it.totalValue) || 0) : 0);
        }, 0);
        const lbl = typeof _pantryDimLabel === 'function' ? _pantryDimLabel(k, gDef.type) : k;
        const isCol = collapsed.has(k);
        const head = pantryGroupHeaderHtml('items', k, lbl, list.length, invEur(subtotal), isCol);
        return `<div>${head}${isCol ? '' : list.map(renderItemRow).join('')}</div>`;
      }).join('');
    }
  }
  return rows.map(renderItemRow).join('');
}

function matDirRefresh() {
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
  const hdr = document.getElementById('matDirHeaderHost');
  if (hdr && typeof pantryColHeaderHtml === 'function') hdr.innerHTML = pantryColHeaderHtml('items');
  const el = document.getElementById('matDirList');
  if (el) el.innerHTML = matDirRowsHtml();
  const cnt = document.getElementById('matDirCount');
  if (cnt) cnt.textContent = matDirCountText();
  const btn = document.getElementById('matDirClearBtn');
  if (btn) btn.classList.toggle('hidden', !String(matDirQ || '').trim());
  if (typeof pantryColSyncLayout === 'function') pantryColSyncLayout('items');
}

function matDirCountText() {
  const rows = matDirRows();
  if (matDirFilter === 'trash') return typeof t === 'function' ? t('mat.cntTrash', { n: rows.length }) : `${rows.length} Artikel im Papierkorb`;
  if (matDirFilter === 'archived') return typeof t === 'function' ? t('mat.cntArchived', { n: rows.length }) : `${rows.length} archivierte Artikel`;
  if (matDirFilter === 'pharmacy') return rows.length === 1 ? (typeof t === 'function' ? t('mat.cntPharmacy1') : '1 Medikament in der Hausapotheke') : (typeof t === 'function' ? t('mat.cntPharmacy', { n: rows.length }) : `${rows.length} Medikamente in der Hausapotheke`);
  if (matDirFilter === 'supplement') return rows.length === 1 ? (typeof t === 'function' ? t('mat.cntSupp1') : '1 Supplement') : (typeof t === 'function' ? t('mat.cntSupp', { n: rows.length }) : `${rows.length} Supplements`);
  const activeInvKeys = new Set();
  const hiddenInvCount = Object.values(state.inventory || {}).filter(it => {
    if (!it) return false;
    if (typeof invIsActiveItem === 'function' && !invIsActiveItem(it)) return true;
    activeInvKeys.add(it.foodId);
    return false;
  }).length;
  const rawTotal = state.materials
    ? state.materials.filter(m => {
        const it = matInvItem(m);
        return !(it && typeof invIsActiveItem === 'function' && !invIsActiveItem(it));
      }).length
    : rows.length;
  const total = Math.max(rows.length, rawTotal);
  const withStock = rows.filter(({ it }) => it && Number(it.currentGrams) > 0).length;
  const base = rows.length === total
    ? (typeof t === 'function' ? t('mat.cntTotal', { total, stock: withStock }) : `${total} Artikel · ${withStock} mit Bestand`)
    : (typeof t === 'function' ? t('mat.cntFiltered', { shown: rows.length, total, stock: withStock }) : `${rows.length} von ${total} Artikeln · ${withStock} mit Bestand`);
  return hiddenInvCount > 0 ? base : base;
}

function matDirSetQ(v) { matDirQ = String(v || ''); matDirRefresh(); }

function matDirSetFilter(f) { matDirFilter = f; render(); }

function matRenderDirectory() {
  matEnsureState();
  const unv = typeof invUnvaluedItems === 'function' ? invUnvaluedItems().length : 0;
  const invList = Object.values(state.inventory || {});
  const archivedCnt = invList.filter(it => it && it.archived === true && it.is_deleted !== true).length;
  const trashCnt = invList.filter(it => it && it.is_deleted === true).length;
  const phStats = typeof phPharmacyStats === 'function' ? phPharmacyStats() : { meds: 0, supps: 0, alerts: 0 };
  const chip = (id, label, accent = '') => `<button type="button" onclick="matDirSetFilter('${id}')" class="shrink-0 min-h-[42px] sm:min-h-[36px] px-4 py-2.5 sm:px-3 sm:py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition ${matDirFilter === id ? (accent === 'danger' ? 'bg-rose-500 text-white border-rose-500' : (accent === 'pharmacy' ? 'bg-violet-500 text-zinc-950 border-violet-500' : 'bg-cyan-500 text-zinc-950 border-cyan-500')) : 'bg-card text-zinc-300 border-border hover:text-white'}">${label}</button>`;
  const tools = [
    typeof invRenderOverview === 'function' ? invRenderOverview() : '',
    unv ? `<button type="button" onclick="invOpenBackfill()" class="w-full py-2.5 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition">${uiIcon('euro')}<span>${typeof t === 'function' ? t('mat.btnValueUnvalued', { n: unv }) : `${unv} unbewertete Artikel bewerten`}</span></button>` : '',
    typeof invLowStockToShoppingList === 'function' ? `<button type="button" onclick="invLowStockToShoppingList()" class="w-full py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition">${uiIcon('cart')}<span>${typeof t === 'function' ? t('mat.btnLowToShop') : 'Niedrigen Bestand auf Einkaufsliste'}</span></button>` : '',
    typeof matStartEanCreate === 'function' ? `<button type="button" onclick="matStartEanCreate()" class="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition">${uiIcon('camera')}<span>${typeof t === 'function' ? t('mat.btnCreateEan') : 'Artikel per EAN anlegen'}</span></button>` : '',
    typeof matPriceButtonHtml === 'function' ? matPriceButtonHtml() : '',
    typeof matNutrButtonHtml === 'function' ? matNutrButtonHtml() : '',
    typeof matEanBatchButtonHtml === 'function' ? matEanBatchButtonHtml() : '',
    typeof mdButtonHtml === 'function' ? mdButtonHtml() : '',
    typeof mcButtonHtml === 'function' ? mcButtonHtml() : ''
  ].filter(Boolean);
  const phBase = typeof t === 'function' ? t('mat.fltPharmacy') : 'Hausapotheke';
  const phLabel = phStats.alerts > 0
    ? `${phBase} (${phStats.meds} · ⚠${phStats.alerts})`
    : (phStats.meds > 0 ? `${phBase} (${phStats.meds})` : phBase);
  const suppBase = typeof t === 'function' ? t('mat.fltSupps') : 'Supplements';
  const suppLabel = phStats.supps > 0 ? `${suppBase} (${phStats.supps})` : suppBase;
  return `
    <div class="space-y-2.5">
      <div class="flex flex-col md:flex-row items-stretch md:items-center gap-1.5 w-full min-w-0">
        <div class="relative flex-1 w-full md:w-auto min-w-0">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none">${typeof uiIcon === 'function' ? uiIcon('search', 'w-4 h-4') : ''}</span>
          <input id="matDirSearchInput" type="text" inputmode="search" autocomplete="off" value="${invEsc(matDirQ)}" oninput="matDirSetQ(this.value)" placeholder="${typeof t === 'function' ? t('mat.searchPh') : 'Art.-Nr., Artikel, Wirkstoff, EAN oder Kategorie suchen'}"
            class="w-full min-h-[38px] bg-card border border-border rounded-xl pl-9 pr-8 py-1.5 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-cyan-500" />
          <button id="matDirClearBtn" type="button" onclick="matDirQ=''; const i=document.getElementById('matDirSearchInput'); if(i){i.value='';i.focus();} matDirRefresh()" aria-label="${typeof t === 'function' ? t('mat.clearSearchAria') : 'Suche leeren'}"
            class="${String(matDirQ || '').trim() ? '' : 'hidden '}absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs flex items-center justify-center transition">✕</button>
        </div>
        <div class="flex items-center gap-1.5 shrink-0 min-w-0 max-w-full">
          <select id="matDirSortSelect" onchange="matDirSetSort(this.value)" aria-label="Sortierung"
            class="flex-1 md:flex-none min-h-[38px] bg-card border border-border rounded-xl px-2 py-1.5 text-xs font-medium text-zinc-300 outline-none focus:border-cyan-500">
            <option value="name" ${matDirSort === 'name' ? 'selected' : ''}>Name A–Z</option>
            <option value="article_asc" ${matDirSort === 'article_asc' ? 'selected' : ''}>Art.-Nr. ↑</option>
            <option value="article_desc" ${matDirSort === 'article_desc' ? 'selected' : ''}>Art.-Nr. ↓</option>
          </select>
          ${typeof pantryFilterPickerHtml === 'function' ? pantryFilterPickerHtml('items') : ''}
          ${typeof pantryGroupSelectHtml === 'function' ? pantryGroupSelectHtml('items') : ''}
          ${typeof openBarcodeModal === 'function' ? `<button type="button" onclick="openBarcodeModal('material_jump')" title="Barcode scannen &amp; direkt öffnen" aria-label="Barcode scannen"
            class="shrink-0 min-h-[38px] min-w-[38px] px-2 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-semibold flex items-center justify-center transition">${uiIcon('barcode', 'w-4 h-4')}</button>` : ''}
          ${typeof invSetTab === 'function' ? `<button type="button" onclick="invSetTab('maintenance')" title="${typeof t === 'function' ? t('lg.maintBtnTitle') : 'Wartung &amp; Datenpflege'}" aria-label="${typeof t === 'function' ? t('lg.maintBtnAria') : 'Wartung &amp; Datenpflege öffnen'}"
            class="hidden md:flex shrink-0 min-h-[38px] min-w-[38px] px-2 py-1.5 rounded-xl bg-card border border-border text-zinc-300 hover:text-white text-xs font-semibold items-center justify-center transition">${uiIcon('wrench', 'w-4 h-4')}</button>` : ''}
          ${typeof pantryColPickerHtml === 'function' ? pantryColPickerHtml('items') : ''}
        </div>
      </div>
      <div id="pantryFilterTags_items">${typeof pantryActiveFilterTagsHtml === 'function' ? pantryActiveFilterTagsHtml('items') : ''}</div>
      <div class="flex md:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 flex-nowrap">
        ${chip('all', typeof t === 'function' ? t('mat.fltAll') : 'Vorrat')}${chip('food', typeof t === 'function' ? t('mat.fltFood') : 'Lebensmittel')}${chip('supplement', suppLabel)}${chip('pharmacy', phLabel, 'pharmacy')}${chip('stock', typeof t === 'function' ? t('mat.fltStock') : 'Mit Bestand')}${chip('low', typeof t === 'function' ? t('mat.fltLow') : 'Niedrig')}${chip('noprice', typeof t === 'function' ? t('mat.fltNoPrice') : 'Ohne Preis')}${chip('recipe', typeof t === 'function' ? t('mat.fltRecipe') : 'Rezepte')}${chip('nonutr', typeof t === 'function' ? t('mat.fltNoNutr') : 'Ohne Nährwerte')}${chip('nobarcode', typeof t === 'function' ? t('mat.fltNoBarcode') : 'Ohne Barcode')}${chip('archived', archivedCnt ? `${typeof t === 'function' ? t('mat.fltArchived') : 'Archiv'} (${archivedCnt})` : (typeof t === 'function' ? t('mat.fltArchived') : 'Archiv'))}${chip('trash', trashCnt ? `${typeof t === 'function' ? t('mat.btnTrash') : 'Papierkorb'} (${trashCnt})` : (typeof t === 'function' ? t('mat.btnTrash') : 'Papierkorb'), 'danger')}
      </div>
      ${typeof phDirectoryHeaderHtml === 'function' ? phDirectoryHeaderHtml(matDirFilter) : ''}
      ${matDirFilter === 'noprice' && typeof matPriceBatchOpen === 'function' ? `<button type="button" onclick="matPriceBatchOpen()" class="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition">${uiIcon('euro', 'w-4 h-4')}<span>${typeof t === 'function' ? t('mat.btnMassValuation') : 'KI-Preisermittlung &amp; Plausibilität (Massenfunktion)'}</span></button>` : ''}
      <div id="matDirCount" class="text-xs text-slate-400 px-1">${matDirCountText()}</div>
      <div class="w-full lg:rounded-xl lg:bg-zinc-900/60 lg:border lg:border-border lg:overflow-x-auto">
        <div id="pantryTable_items" class="pantry-col-table lg:min-w-full lg:w-max">
          <div id="matDirHeaderHost">${typeof pantryColHeaderHtml === 'function' ? pantryColHeaderHtml('items') : `
          <div class="hidden lg:grid grid-cols-[minmax(0,1fr)_140px_120px_120px_120px_28px] gap-4 items-center text-xs uppercase tracking-wider text-slate-400 border-b border-white/10 py-2.5 px-4 bg-white/[0.02]">
            <div class="whitespace-nowrap">Artikel / Material</div>
            <div class="whitespace-nowrap">Kategorie</div>
            <div class="text-right whitespace-nowrap">Bestand</div>
            <div class="text-right whitespace-nowrap">Ø-Preis</div>
            <div class="text-right whitespace-nowrap">Gesamtwert</div>
            <div></div>
          </div>`}</div>
          <div id="matDirList" class="space-y-2.5 lg:space-y-0">${matDirRowsHtml()}</div>
        </div>
      </div>
    </div>`;
}

// ---------- EAN-Pflege ----------
// GS1-Prüfziffer (EAN-8, UPC-A, EAN-13, GTIN-14): fängt Tippfehler ab
function matEanValid(code) {
  if (!/^\d+$/.test(code) || ![8, 12, 13, 14].includes(code.length)) return false;
  const d = code.split('').map(Number);
  const check = d.pop();
  let sum = 0;
  d.reverse().forEach((v, i) => { sum += v * (i % 2 === 0 ? 3 : 1); });
  return (10 - (sum % 10)) % 10 === check;
}

let matEanStream = null;
let matEanRaf = null;
let matNutrDraft = { src: '', changed: false, init: null, editing: false, values: null, savedValues: null, materialId: null, refUnit: 'g' };

function matParseOptNum(v, decimals = 1) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') {
    if (!Number.isFinite(v) || v < 0) return NaN;
    return decimals === 0 ? Math.round(v) : Math.round(v * 10) / 10;
  }
  const s = String(v).trim().replace(',', '.');
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return NaN;
  return decimals === 0 ? Math.round(n) : Math.round(n * 10) / 10;
}

function matGetRawPer100(m) {
  const empty = { kcal100: null, p100: null, c100: null, f100: null };
  if (!m) return empty;
  const it = matInvItem(m);
  const safe = (v, dec) => {
    const p = matParseOptNum(v, dec);
    return Number.isFinite(p) ? p : null;
  };
  if (it && it.nutr && (it.nutr.kcal100 !== undefined || it.nutr.p100 !== undefined || it.nutr.c100 !== undefined || it.nutr.f100 !== undefined)) {
    return {
      kcal100: safe(it.nutr.kcal100, 0),
      p100: safe(it.nutr.p100, 1),
      c100: safe(it.nutr.c100, 1),
      f100: safe(it.nutr.f100, 1)
    };
  }
  if (m.macrosPerYield && (m.macrosPerYield.kcal !== undefined || m.macrosPerYield.protein !== undefined || m.macrosPerYield.carbs !== undefined || m.macrosPerYield.fat !== undefined)) {
    const k = 100 / (Number(m.yieldQuantity) || 100);
    return {
      kcal100: m.macrosPerYield.kcal === null || m.macrosPerYield.kcal === undefined ? null : safe(Number(m.macrosPerYield.kcal) * k, 0),
      p100: m.macrosPerYield.protein === null || m.macrosPerYield.protein === undefined ? null : safe(Number(m.macrosPerYield.protein) * k, 1),
      c100: m.macrosPerYield.carbs === null || m.macrosPerYield.carbs === undefined ? null : safe(Number(m.macrosPerYield.carbs) * k, 1),
      f100: m.macrosPerYield.fat === null || m.macrosPerYield.fat === undefined ? null : safe(Number(m.macrosPerYield.fat) * k, 1)
    };
  }
  return empty;
}

function matParseNum(v) {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : 0;
  const s = String(v == null ? '' : v).trim().replace(',', '.');
  if (!s) return 0;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function matSanitizePer100(raw) {
  const r = raw || {};
  const r1 = v => Math.round(v * 10) / 10;
  const p100 = r1(matParseNum(r.p100 ?? r.protein));
  const c100 = r1(matParseNum(r.c100 ?? r.carbs));
  const f100 = r1(matParseNum(r.f100 ?? r.fat));
  let kcal100 = Math.round(matParseNum(r.kcal100 ?? r.kcal));
  if (!(kcal100 > 0) && (p100 > 0 || c100 > 0 || f100 > 0)) {
    kcal100 = Math.round(p100 * 4 + c100 * 4 + f100 * 9);
  }
  return { kcal100, p100, c100, f100 };
}

function matApplyNutrition(m, per100, src) {
  if (!m || m.materialType !== 'RAW') return false;
  const s = matSanitizePer100(per100);
  const factor = (Number(m.yieldQuantity) > 0 ? Number(m.yieldQuantity) : 100) / 100;
  const r1 = v => Math.round(v * 10) / 10;
  const nowIso = new Date().toISOString();
  m.macrosPerYield = {
    kcal: Math.round(s.kcal100 * factor),
    protein: r1(s.p100 * factor),
    carbs: r1(s.c100 * factor),
    fat: r1(s.f100 * factor)
  };
  delete m.macrosEst;
  m.nutrSrc = String(src || 'manuell').trim() || 'manuell';
  m.updatedAt = nowIso;

  const it = matInvItem(m);
  if (it && !it.nonFood) {
    const raw = per100 || {};
    it.nutr = {
      kcal100: raw.kcal100 === null ? null : s.kcal100,
      p100: raw.p100 === null ? null : s.p100,
      c100: raw.c100 === null ? null : s.c100,
      f100: raw.f100 === null ? null : s.f100,
      src: m.nutrSrc,
      auto: false
    };
    it.lastUpdated = nowIso;
  }
  if (typeof matSyncRecipes === 'function') {
    try { matSyncRecipes(); } catch (e) {}
  }
  return true;
}

async function matLookupNutritionByBarcode(rawEan) {
  const ean = typeof eanClean === 'function' ? eanClean(rawEan) : String(rawEan || '').replace(/\D/g, '');
  if (!ean || !matEanValid(ean)) {
    return { status: 'invalid_ean', ean, message: typeof t === 'function' ? t('mat.nutrInvalidEan') : 'Bitte zuerst eine gültige EAN (8, 12, 13 oder 14 Ziffern) eingeben oder scannen.' };
  }
  if (typeof lookupBarcodeOnline !== 'function' || typeof buildScannedFoodFromHit !== 'function') {
    return { status: 'offline', ean, message: typeof t === 'function' ? t('mat.nutrNoLookup') : 'Barcode-Lookup ist in dieser Umgebung nicht verfügbar.' };
  }
  const variants = typeof eanVariants === 'function' ? eanVariants(ean) : [ean];
  let found = { hits: [], networkOk: false };
  try {
    found = await lookupBarcodeOnline(variants);
  } catch (e) {
    return { status: 'offline', ean, message: typeof t === 'function' ? t('mat.nutrOffErr') : 'Netzwerkfehler bei der Open-Food-Facts-Abfrage.' };
  }
  if (!found || !Array.isArray(found.hits) || !found.hits.length) {
    return found && found.networkOk
      ? { status: 'not_found', ean, message: typeof t === 'function' ? t('mat.nutrOffNotFound', { ean }) : `Kein Produkt für EAN ${ean} bei Open Food Facts gefunden.` }
      : { status: 'offline', ean, message: typeof t === 'function' ? t('mat.nutrOffOffline') : 'Keine Verbindung zu Open Food Facts – bitte später erneut versuchen oder Foto/manuell nutzen.' };
  }
  const foods = found.hits.map(h => buildScannedFoodFromHit(h, ean));
  const best = foods.find(f => !f.nonFood && !f.incomplete)
    || foods.find(f => !f.nonFood && (f.kcal100 > 0 || f.p100 > 0 || f.c100 > 0 || f.f100 > 0))
    || foods[0];
  const s = matSanitizePer100(best);
  const hasAny = s.kcal100 > 0 || s.p100 > 0 || s.c100 > 0 || s.f100 > 0;
  if (!hasAny || best.nonFood) {
    return {
      status: 'incomplete',
      ean,
      name: best.name || '',
      unit: best.unit || 'g',
      ...s,
      source: best.source || 'Open Food Facts',
      message: best.nonFood
        ? (typeof t === 'function' ? t('mat.nutrOffNonFood', { src: best.source || 'Open Food Facts' }) : `Produkt in ${best.source || 'Datenbank'} als Non-Food gelistet (keine Nährwerte).`)
        : (typeof t === 'function' ? t('mat.nutrOffIncomplete', { name: best.name || ean, src: best.source || 'Open Food Facts' }) : `Produkt „${best.name || ean}“ gefunden, aber ohne Nährwerte bei ${best.source || 'Open Food Facts'}.`)
    };
  }
  return {
    status: 'ok',
    ean,
    name: best.name || '',
    unit: best.unit || 'g',
    ...s,
    source: best.source || 'Open Food Facts'
  };
}

function matEanStop() {
  if (matEanRaf) { cancelAnimationFrame(matEanRaf); matEanRaf = null; }
  if (matEanStream) { matEanStream.getTracks().forEach(t => t.stop()); matEanStream = null; }
  const box = document.getElementById('matEanVideoBox');
  if (box) box.classList.add('hidden');
}

function matEanCancel() { matEanStop(); closeModal(); }

function matNutrMarkManual(field, value) {
  matNutrDraft.changed = true;
  if (matNutrDraft.values && field) matNutrDraft.values[field] = String(value == null ? '' : value);
  if (!matNutrDraft.src) matNutrDraft.src = 'manuell';
}

function matNutrInputStr(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '';
  return String(v).replace('.', ',');
}

function matNutrRenderSection() {
  const host = document.getElementById('matNutrSection');
  if (!host) return;
  const m = matNutrDraft.materialId ? matById(matNutrDraft.materialId) : null;
  const it = m ? matInvItem(m) : null;
  const refUnit = matNutrDraft.refUnit || 'g';
  const vals = matNutrDraft.values || { kcal100: '', p100: '', c100: '', f100: '' };

  if (matNutrDraft.editing) {
    host.innerHTML = `
      <div class="rounded-2xl bg-zinc-900/70 border border-cyan-500/40 p-3 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <div class="text-[11px] font-semibold text-white">${typeof t === 'function' ? t('mat.nutrPer100Title', { unit: invEsc(refUnit) }) : `Nährwerte je 100 ${invEsc(refUnit)}`}</div>
          <button type="button" onclick="matNutrCancelEdit()" class="text-[11px] text-zinc-400 hover:text-white underline">${typeof t === 'function' ? t('mat.btnCancel') : 'Abbrechen'}</button>
        </div>
        <div class="grid grid-cols-4 gap-1.5">
          <label class="text-[10px] text-zinc-400">kcal
            <input id="matKcalInput" type="text" inputmode="decimal" value="${invEsc(vals.kcal100)}" placeholder="–" oninput="matNutrMarkManual('kcal100', this.value)"
              class="mt-0.5 w-full bg-zinc-950 border border-border rounded-lg px-2 py-1.5 text-xs text-white placeholder-zinc-600 outline-none focus:border-cyan-500" />
          </label>
          <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('mat.lblProtein') : 'Protein'}
            <input id="matPInput" type="text" inputmode="decimal" value="${invEsc(vals.p100)}" placeholder="–" oninput="matNutrMarkManual('p100', this.value)"
              class="mt-0.5 w-full bg-zinc-950 border border-border rounded-lg px-2 py-1.5 text-xs text-white placeholder-zinc-600 outline-none focus:border-cyan-500" />
          </label>
          <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('mat.lblCarbs') : 'KH'}
            <input id="matCInput" type="text" inputmode="decimal" value="${invEsc(vals.c100)}" placeholder="–" oninput="matNutrMarkManual('c100', this.value)"
              class="mt-0.5 w-full bg-zinc-950 border border-border rounded-lg px-2 py-1.5 text-xs text-white placeholder-zinc-600 outline-none focus:border-cyan-500" />
          </label>
          <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('mat.lblFat') : 'Fett'}
            <input id="matFInput" type="text" inputmode="decimal" value="${invEsc(vals.f100)}" placeholder="–" oninput="matNutrMarkManual('f100', this.value)"
              class="mt-0.5 w-full bg-zinc-950 border border-border rounded-lg px-2 py-1.5 text-xs text-white placeholder-zinc-600 outline-none focus:border-cyan-500" />
          </label>
        </div>
        <div class="space-y-1.5">
          <button type="button" onclick="matNutrLookupBarcode('${invEsc(refUnit)}')"
            class="w-full min-h-[44px] py-2 px-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-200 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition">${uiIcon('tag')}<span>${typeof t === 'function' ? t('mat.btnLookupBarcode') : 'Per Barcode nachschlagen'}</span></button>
          ${typeof emberCaptureRenderBar === 'function' ? emberCaptureRenderBar({
            key: `mat_nutr_ocr_${refUnit}`,
            allowPdf: false,
            compact: true,
            ariaLabel: typeof t === 'function' ? t('mat.captureAria') : 'Nährwerttabelle per Kamera, Galerie oder Datei erfassen',
            onFiles: (files, ev) => matNutrScanPhoto(ev, refUnit)
          }) : `<div class="grid grid-cols-2 gap-1.5">
            <label class="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 text-[11px] font-semibold cursor-pointer transition text-center">
              ${uiIcon('camera')}<span>${typeof t === 'function' ? t('mat.btnPhotoTable') : 'Foto (Tabelle)'}</span>
              <input type="file" accept="image/*" capture="environment" class="hidden" onchange="matNutrScanPhoto(event, '${invEsc(refUnit)}')">
            </label>
            <label class="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold cursor-pointer transition text-center">
              ${uiIcon('image')}<span>${typeof t === 'function' ? t('mat.btnGallery') : 'Galerie'}</span>
              <input type="file" accept="image/*" class="hidden" onchange="matNutrScanPhoto(event, '${invEsc(refUnit)}')">
            </label>
          </div>`}
        </div>
        <div id="matNutrStatus" class="text-[10px] text-zinc-400">${invEsc(matNutrDraft.statusHint || '')}</div>
      </div>`;
    return;
  }

  const sv = matNutrDraft.savedValues || { kcal100: null, p100: null, c100: null, f100: null };
  const hasAny = sv.kcal100 !== null || sv.p100 !== null || sv.c100 !== null || sv.f100 !== null;
  const fmtTile = (val, suffix, dec) => {
    if (val === null || val === undefined || !Number.isFinite(val)) return '–';
    const str = dec === 0 ? Math.round(val).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE')) : String(val).replace('.', ',');
    return suffix ? `${str} ${suffix}` : str;
  };
  const tile = (label, text, cls) => `
    <div class="rounded-lg bg-zinc-950/80 border border-zinc-800 px-2 py-1.5 min-w-0">
      <div class="text-[9px] uppercase tracking-wide text-zinc-500 truncate">${label}</div>
      <div class="text-xs font-semibold ${cls} truncate mt-0.5">${text}</div>
    </div>`;
  const srcLine = hasAny
    ? (m && m.macrosEst ? (typeof t === 'function' ? t('mat.nutrEstHint') : '≈ Geschätzt – kann per Barcode oder Foto aktualisiert werden.') : (typeof t === 'function' ? t('mat.nutrSrcLine', { src: invEsc((m && m.nutrSrc) || (it && it.nutr && it.nutr.src) || t('mat.nutrMaintained')) }) : `Quelle: ${invEsc((m && m.nutrSrc) || (it && it.nutr && it.nutr.src) || 'gepflegt')}`))
    : (typeof t === 'function' ? t('mat.noNutrStored') : 'Noch keine Nährwerte hinterlegt.');

  host.innerHTML = `
    <div class="rounded-2xl bg-zinc-900/70 border border-border p-3 space-y-2">
      <div class="flex items-center justify-between gap-2">
        <div class="text-[11px] font-semibold text-white">${typeof t === 'function' ? t('mat.nutrPer100Title', { unit: invEsc(refUnit) }) : `Nährwerte je 100 ${invEsc(refUnit)}`}</div>
        <button type="button" onclick="matNutrStartEdit()" class="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-border text-[11px] font-semibold text-zinc-200 transition">${typeof t === 'function' ? t('mat.btnEdit') : '✎ Bearbeiten'}</button>
      </div>
      <div class="grid grid-cols-4 gap-1.5">
        ${tile('kcal', fmtTile(sv.kcal100, '', 0), sv.kcal100 !== null ? 'text-white' : 'text-zinc-500')}
        ${tile(typeof t === 'function' ? t('mat.lblProtein') : 'Protein', fmtTile(sv.p100, 'g', 1), sv.p100 !== null ? 'text-sky-300' : 'text-zinc-500')}
        ${tile(typeof t === 'function' ? t('mat.lblCarbs') : 'KH', fmtTile(sv.c100, 'g', 1), sv.c100 !== null ? 'text-cyan-300' : 'text-zinc-500')}
        ${tile(typeof t === 'function' ? t('mat.lblFat') : 'Fett', fmtTile(sv.f100, 'g', 1), sv.f100 !== null ? 'text-rose-300' : 'text-zinc-500')}
      </div>
      <div id="matNutrStatus" class="text-[10px] text-zinc-400">${srcLine}</div>
    </div>`;
}

function matNutrStartEdit() {
  const sv = matNutrDraft.savedValues || { kcal100: null, p100: null, c100: null, f100: null };
  matNutrDraft.values = {
    kcal100: matNutrInputStr(sv.kcal100),
    p100: matNutrInputStr(sv.p100),
    c100: matNutrInputStr(sv.c100),
    f100: matNutrInputStr(sv.f100)
  };
  matNutrDraft.editing = true;
  matNutrRenderSection();
}

function matNutrCancelEdit() {
  const sv = matNutrDraft.savedValues || { kcal100: null, p100: null, c100: null, f100: null };
  matNutrDraft.values = {
    kcal100: matNutrInputStr(sv.kcal100),
    p100: matNutrInputStr(sv.p100),
    c100: matNutrInputStr(sv.c100),
    f100: matNutrInputStr(sv.f100)
  };
  matNutrDraft.changed = false;
  matNutrDraft.src = '';
  matNutrDraft.editing = false;
  matNutrRenderSection();
}

function matNutrFillInputs(per100) {
  const p = per100 || {};
  const k = matParseOptNum(p.kcal100 ?? p.kcal, 0);
  const pr = matParseOptNum(p.p100 ?? p.protein, 1);
  const ca = matParseOptNum(p.c100 ?? p.carbs, 1);
  const fa = matParseOptNum(p.f100 ?? p.fat, 1);
  const values = {
    kcal100: Number.isFinite(k) ? matNutrInputStr(k) : '',
    p100: Number.isFinite(pr) ? matNutrInputStr(pr) : '',
    c100: Number.isFinite(ca) ? matNutrInputStr(ca) : '',
    f100: Number.isFinite(fa) ? matNutrInputStr(fa) : ''
  };
  matNutrDraft.values = values;
  if (!matNutrDraft.editing) {
    matNutrDraft.editing = true;
    matNutrRenderSection();
    return;
  }
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  set('matKcalInput', values.kcal100);
  set('matPInput', values.p100);
  set('matCInput', values.c100);
  set('matFInput', values.f100);
}

async function matNutrLookupBarcode(materialUnit) {
  const status = document.getElementById('matNutrStatus');
  const setStatus = (html) => { if (status) status.innerHTML = html; };
  const eanInput = document.getElementById('matEanInput');
  const rawCode = String((eanInput && eanInput.value) || '').replace(/\D/g, '');
  if (!rawCode) {
    setStatus(`<span class="text-cyan-300">${typeof t === 'function' ? t('mat.nutrNoEanScan') : 'Keine EAN eingetragen – starte Kamera-Scanner …'}</span>`);
    matEanScan(true, materialUnit);
    return;
  }
  setStatus(`<span class="text-zinc-300">${typeof t === 'function' ? t('mat.nutrSearchingOff') : 'Suche Nährwerte bei Open Food Facts …'}</span>`);
  const res = await matLookupNutritionByBarcode(rawCode);
  if (res.status === 'invalid_ean' || res.status === 'not_found' || res.status === 'offline' || res.status === 'incomplete') {
    setStatus(`<span class="text-cyan-400">${invEsc(res.message)}</span>`);
    return;
  }
  matNutrFillInputs(res);
  matNutrDraft.src = `${res.source}: ${res.name || res.ean}`;
  matNutrDraft.changed = true;
  const unitHint = materialUnit && res.unit && res.unit !== materialUnit && (materialUnit === 'g' || materialUnit === 'ml')
    ? (typeof t === 'function' ? t('mat.nutrUnitHint', { from: res.unit, to: materialUnit }) : ` · Hinweis: Produkt in ${res.unit}, Stammsatz in ${materialUnit}`)
    : '';
  setStatus(`<span class="text-emerald-300">${typeof t === 'function' ? t('mat.nutrLoaded', { src: invEsc(res.source), name: res.name ? ` („${invEsc(res.name)}“)` : '', hint: invEsc(unitHint) }) : `✓ Werte aus ${invEsc(res.source)}${res.name ? ` („${invEsc(res.name)}“)` : ''} geladen${invEsc(unitHint)} – bitte prüfen und speichern.`}</span>`);
}

async function matNutrScanPhoto(ev, materialUnit) {
  const file = ev && ev.target && ev.target.files && ev.target.files[0];
  if (ev && ev.target) ev.target.value = '';
  if (!file) return;
  const status = document.getElementById('matNutrStatus');
  const setStatus = (html) => { if (status) status.innerHTML = html; };
  if (typeof invExtractNutritionFromFile !== 'function') {
    setStatus(`<span class="text-rose-400">${typeof t === 'function' ? t('mat.nutrNoOcr') : 'Nährwert-OCR ist nicht geladen.'}</span>`);
    return;
  }
  try {
    const res = await invExtractNutritionFromFile(file, stage => {
      setStatus(stage === 'preparing' ? `<span class="text-zinc-300">${typeof t === 'function' ? t('mat.nutrPreparingPhoto') : 'Foto wird vorbereitet …'}</span>` : `<span class="text-zinc-300">${typeof t === 'function' ? t('mat.nutrReadingTable') : 'Nährwerttabelle wird ausgelesen …'}</span>`);
    });
    if (!res.ok) {
      if (res.reason === 'missing_key') {
        setStatus(`<span class="text-rose-400">${typeof t === 'function' ? t('mat.nutrNoKey') : 'Gemini API-Key fehlt (im Bon-Scan oder bei „KI-Mahlzeit scannen“ hinterlegen).'}</span>`);
      } else {
        setStatus(`<span class="text-cyan-400">${typeof t === 'function' ? t('mat.nutrNoTable') : 'Keine Nährwerttabelle erkannt – bitte näher heran oder von Hand eintragen.'}</span>`);
      }
      return;
    }
    matNutrFillInputs(res);
    matNutrDraft.src = res.convertedFromPortion ? (typeof t === 'function' ? t('mat.nutrOcrPortion') : 'Foto der Nährwerttabelle (KI, Portion umgerechnet)') : (typeof t === 'function' ? t('mat.nutrOcrPhoto') : 'Foto der Nährwerttabelle (KI)');
    matNutrDraft.changed = true;
    const unitHint = materialUnit && res.unit && res.unit !== materialUnit && (materialUnit === 'g' || materialUnit === 'ml')
      ? (typeof t === 'function' ? t('mat.nutrUnitHint', { from: res.unit, to: materialUnit }) : ` · Hinweis: Tabelle in ${res.unit}, Stammsatz in ${materialUnit}`)
      : '';
    const msg = res.convertedFromPortion
      ? (typeof t === 'function' ? t('mat.nutrOcrPortionMsg', { unit: res.unit, note: res.portionNote ? ' (' + invEsc(res.portionNote) + ')' : '', hint: invEsc(unitHint) }) : `⚠️ Aus Portionsangabe auf 100 ${res.unit} umgerechnet${res.portionNote ? ' (' + invEsc(res.portionNote) + ')' : ''}${invEsc(unitHint)} – bitte prüfen und speichern.`)
      : (typeof t === 'function' ? t('mat.nutrOcrOkMsg', { hint: invEsc(unitHint) }) : `✓ Nährwerttabelle ausgelesen${invEsc(unitHint)} – bitte prüfen und speichern.`);
    setStatus(`<span class="${res.convertedFromPortion ? 'text-cyan-300' : 'text-emerald-300'}">${msg}</span>`);
  } catch (err) {
    setStatus(`<span class="text-rose-400">${invEsc(err && err.message ? err.message : (typeof t === 'function' ? t('mat.nutrOcrFail') : 'Auslesen fehlgeschlagen'))}</span>`);
  }
}

function matEanOpen(id, opts) {
  const m = matById(id);
  if (!m) return;
  matEanStop();
  const it = matInvItem(m);
  const hasStock = !!(it && Number(it.currentGrams) > 0);
  const usedInBom = (state.bomItems || []).some(b => b.componentMaterialId === m.id);
  const canDelete = m.materialType === 'RAW' && !hasStock && !usedInBom;
  const isFoodRaw = m.materialType === 'RAW' && !m.nonFood && !(it && it.nonFood);
  const refUnit = m.baseUnit === 'ml' ? 'ml' : 'g';
  const curNutr = matGetPer100(m);
  const rawNutr = matGetRawPer100(m);
  const hasCurNutr = rawNutr.kcal100 !== null || rawNutr.p100 !== null || rawNutr.c100 !== null || rawNutr.f100 !== null;
  const startEditing = !!(opts && (opts.autoLookup || opts.editNutr));
  const curSrcLabel = hasCurNutr
    ? (m.macrosEst ? (typeof t === 'function' ? t('mat.nutrEstHint') : '≈ Geschätzt – kann per Barcode oder Foto aktualisiert werden.') : (typeof t === 'function' ? t('mat.nutrSrcLine', { src: m.nutrSrc || (it && it.nutr && it.nutr.src) || t('mat.nutrMaintained') }) : `Quelle: ${m.nutrSrc || (it && it.nutr && it.nutr.src) || 'gepflegt'}`))
    : (typeof t === 'function' ? t('mat.noNutrStored') : 'Noch keine Nährwerte hinterlegt.');
  matNutrDraft = {
    src: '',
    changed: false,
    init: curNutr,
    editing: startEditing,
    savedValues: rawNutr,
    values: {
      kcal100: matNutrInputStr(rawNutr.kcal100),
      p100: matNutrInputStr(rawNutr.p100),
      c100: matNutrInputStr(rawNutr.c100),
      f100: matNutrInputStr(rawNutr.f100)
    },
    materialId: m.id,
    refUnit,
    statusHint: curSrcLabel
  };

  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h3 class="text-base font-semibold text-white">${typeof t === 'function' ? t('mat.editTitle') : 'Stammsatz bearbeiten'}</h3>
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-zinc-900 border border-border text-[11px] font-mono text-cyan-300" title="Artikelnummer (schreibgeschützt)">
              <span>${invEsc(matFormatArticleNo(m))}</span>
              ${matFormatArticleNo(m) !== '–' ? `<button type="button" onclick="matCopyArticleNo('${invEsc(matFormatArticleNo(m))}')" title="Artikelnummer kopieren" class="text-zinc-400 hover:text-cyan-300 leading-none">⧉</button>` : ''}
            </span>
            ${matSyncBadgeHtml(m)}
          </div>
          ${m._syncStatus === 'error' && m._syncError ? `<div class="mt-1.5 px-2.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/35 text-[11px] text-rose-300">⚠ ${invEsc(m._syncError)}</div>` : ''}
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('mat.editSub') : 'Name eindeutig halten – bei mehreren Marken die Marke im Namen führen.'}</p>
        </div>
        <button type="button" onclick="matEanCancel()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="flex flex-wrap gap-1.5">
        <button type="button" onclick="matEanSave('${invEsc(m.id)}')" class="flex-1 py-2 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs">${typeof t === 'function' ? t('mat.btnSave') : '✓ Speichern'}</button>
        ${m.materialType === 'RAW' && !m.nonFood && typeof mtrOpen === 'function' ? `<button type="button" onclick="matEanCancel(); mtrOpen('${invEsc(m.id)}')" class="py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-semibold">${typeof t === 'function' ? t('mat.btnAsRecipe') : '↳ Als Rezept'}</button>` : ''}
        ${canDelete ? `<button type="button" onclick="matDeleteRaw('${invEsc(m.id)}')" class="py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/35 text-rose-300 text-xs font-semibold">${typeof t === 'function' ? t('mat.btnDelete') : 'Löschen'}</button>` : ''}
      </div>
      ${m.materialType === 'RAW' && !canDelete ? `<p class="text-[10px] text-zinc-500">${hasStock ? (typeof t === 'function' ? t('mat.noDelStock') : 'Löschen nicht möglich: Es liegt noch Lagerbestand vor.') : (typeof t === 'function' ? t('mat.noDelBom') : 'Löschen nicht möglich: Wird als Zutat in einem Rezept verwendet.')}</p>` : ''}
      <label class="block text-[11px] text-zinc-400">${typeof t === 'function' ? t('mat.lblName') : 'Name'}
        <input id="matNameInput" type="text" autocomplete="off" value="${invEsc(m.name)}" placeholder="${typeof t === 'function' ? t('mat.namePh') : 'z. B. Haferflocken Kölln'}"
          oninput="matCheckNameDupInput('${invEsc(m.id)}', this.value)"
          class="mt-1 w-full bg-zinc-900 border border-border rounded-xl px-3 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-cyan-500" />
      </label>
      <div id="matNameDupWarn" class="hidden rounded-xl bg-amber-500/10 border border-amber-500/35 px-3 py-2 text-[11px] text-amber-200 space-y-1.5"></div>
      ${m.materialType === 'RAW' ? `
      <div class="grid grid-cols-2 gap-2">
        <label class="block text-[11px] text-zinc-400">${typeof t === 'function' ? t('mat.lblBaseName') : 'Basis-Artikel'}
          <input id="matBaseNameInput" type="text" autocomplete="off" value="${invEsc(m.baseName || '')}" placeholder="${typeof t === 'function' ? t('mat.baseNamePh') : 'z. B. Haferflocken'}"
            class="mt-1 w-full bg-zinc-900 border border-border rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-500" />
        </label>
        <label class="block text-[11px] text-zinc-400">${typeof t === 'function' ? t('mat.lblBrand') : 'Marke'}
          <div class="mt-1 flex gap-1">
            <input id="matBrandInput" type="text" autocomplete="off" value="${invEsc(m.brand || '')}" placeholder="${typeof t === 'function' ? t('mat.brandPh') : 'z. B. Kölln'}"
              class="min-w-0 flex-1 bg-zinc-900 border border-border rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-500" />
            <button type="button" onclick="matFillBrandAndBaseFromName()" title="${typeof t === 'function' ? t('mat.autoTitle') : 'Aus Name ableiten'}" class="shrink-0 px-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 text-[10px] font-semibold">Auto</button>
          </div>
        </label>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <label class="block text-[11px] text-zinc-400">Einheit
          <select id="matUnitInput" class="mt-1 w-full bg-zinc-900 border border-border rounded-xl px-2.5 py-2 text-xs text-white outline-none focus:border-cyan-500">
            ${['g', 'ml', 'Stk', 'Tropfen', 'Hub', 'Blatt', 'WL', 'Tabs', 'Gänge'].map(un => `<option value="${un}" ${(m.baseUnit || 'g') === un ? 'selected' : ''}>${un}</option>`).join('')}
          </select>
        </label>
        <label class="block text-[11px] text-zinc-400">Kategorie
          <select id="matCategoryInput" class="mt-1 w-full bg-zinc-900 border border-border rounded-xl px-2.5 py-2 text-xs text-white outline-none focus:border-cyan-500">
            ${(typeof invSyncCategories === 'function' ? (invSyncCategories(), INV_CATEGORIES) : []).map(c => `<option value="${invEsc(c.id)}" ${((it && typeof invItemCategory === 'function' ? invItemCategory(it) : (m.category || '')) === c.id) ? 'selected' : ''}>${invEsc(c.label)}</option>`).join('')}
          </select>
        </label>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <label class="block text-[11px] text-zinc-400">Packungsgröße (${invEsc(m.baseUnit || 'g')})
          <input id="matPackSizeInput" type="text" inputmode="decimal" value="${invEsc((it && it.defaultPackSize) || m.pack_size || m.unitSize || '')}" placeholder="z. B. 500"
            class="mt-1 w-full bg-zinc-900 border border-border rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-500" />
        </label>
        <label class="block text-[11px] text-zinc-400">Mindestbestand (${invEsc(m.baseUnit || 'g')})
          <input id="matMinStockInput" type="text" inputmode="decimal" value="${invEsc((it && it.minThresholdGrams) || m.min_stock || '')}" placeholder="z. B. 100"
            class="mt-1 w-full bg-zinc-900 border border-border rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-500" />
        </label>
      </div>` : ''}
      <label class="block text-[11px] text-zinc-400">${typeof t === 'function' ? t('mat.lblAddEan') : 'EAN / Barcode hinzufügen'}
      <div class="mt-1 flex gap-1.5">
        <input id="matEanInput" type="text" inputmode="numeric" autocomplete="off" value="${invEsc(matEansOf(m.id).length ? '' : (m.barcode || ''))}" placeholder="${typeof t === 'function' ? t('mat.eanPh') : '8, 12, 13 oder 14 Ziffern'}"
          class="min-w-0 flex-1 bg-zinc-900 border border-border rounded-xl px-3 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-cyan-500" />
      </div>
      </label>
      ${(() => {
        const eans = matEansOf(m.id);
        if (!eans.length) return '';
        return `<div class="flex flex-wrap gap-1.5">${eans.map((code, idx) => `
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-border text-[11px] font-mono text-zinc-200">
            ${invEsc(code)}${idx === 0 && eans.length > 1 ? `<span class="text-[9px] text-cyan-300 font-sans">${typeof t === 'function' ? t('mat.badgePrimary') : 'Primär'}</span>` : ''}
            <button type="button" onclick="matEanRemove('${invEsc(m.id)}','${invEsc(code)}')" title="${typeof t === 'function' ? t('mat.removeEanTitle') : 'EAN entfernen'}" class="text-rose-400 hover:text-rose-300 font-sans font-bold">✕</button>
          </span>`).join('')}</div>`;
      })()}
      <div id="matEanStatus" class="text-[11px] text-zinc-500 min-h-[1rem]"></div>
      <div id="matEanVideoBox" class="hidden rounded-2xl overflow-hidden border border-border bg-black">
        <video id="matEanVideo" class="w-full max-h-56 object-cover" playsinline muted></video>
      </div>
      <button type="button" onclick="matEanScan(false, '${invEsc(refUnit)}')" class="w-full py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-semibold">${typeof t === 'function' ? t('mat.btnScanCam') : 'Mit Kamera scannen'}</button>
      ${isFoodRaw ? '<div id="matNutrSection"></div>' : ''}
      <div class="pt-2 border-t border-border flex items-center justify-between gap-2 text-[10px] text-zinc-500">
        <span>Art.-Nr. <span class="font-mono text-zinc-400">${invEsc(matFormatArticleNo(m))}</span></span>
        <span>Zuletzt geändert: <span class="text-zinc-400">${invEsc(matFormatUpdatedAt(m.updatedAt || (it && it.lastUpdated)))}</span></span>
      </div>
    </div>`);
  if (isFoodRaw) matNutrRenderSection();
  if (isFoodRaw && opts && opts.autoLookup && m.barcode) {
    matNutrLookupBarcode(refUnit);
  }
}

async function matEanScan(lookupAfter = false, materialUnit = 'g') {
  const status = document.getElementById('matEanStatus');
  const video = document.getElementById('matEanVideo');
  const box = document.getElementById('matEanVideoBox');
  if (!video || !status) return;
  if (!('BarcodeDetector' in window)) { status.textContent = typeof t === 'function' ? t('mat.camUnavailable') : 'Kamera-Scanner auf diesem Gerät nicht verfügbar – EAN eintippen.'; return; }
  matEanStop();
  try {
    matEanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
  } catch (e) { status.textContent = typeof t === 'function' ? t('mat.camBlocked') : 'Kamera blockiert – EAN eintippen.'; return; }
  box.classList.remove('hidden');
  video.srcObject = matEanStream;
  try { await video.play(); } catch (e) {}
  status.textContent = typeof t === 'function' ? t('mat.camHold') : 'Barcode ins Bild halten …';
  const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
  const loop = async () => {
    const backdrop = document.getElementById('modal-backdrop');
    if (!matEanStream || !document.getElementById('matEanVideo') || (backdrop && backdrop.classList.contains('hidden'))) { matEanStop(); return; }
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      try {
        const codes = await det.detect(video);
        if (codes.length && codes[0].rawValue) {
          const input = document.getElementById('matEanInput');
          if (input) input.value = codes[0].rawValue;
          try { if (navigator.vibrate) navigator.vibrate(40); } catch (e) {}
          matEanStop();
          status.textContent = typeof t === 'function' ? t('mat.camDetected', { code: codes[0].rawValue }) : `Erkannt: ${codes[0].rawValue} – mit „Speichern“ übernehmen.`;
          if (lookupAfter) matNutrLookupBarcode(materialUnit);
          return;
        }
      } catch (e) {}
    }
    matEanRaf = requestAnimationFrame(loop);
  };
  matEanRaf = requestAnimationFrame(loop);
}

function matFillBrandAndBaseFromName() {
  const nameEl = document.getElementById('matNameInput');
  const baseEl = document.getElementById('matBaseNameInput');
  const brandEl = document.getElementById('matBrandInput');
  if (!nameEl || !baseEl || !brandEl) return;
  const guess = matGuessBrandAndBase(nameEl.value);
  if (guess.baseName) baseEl.value = guess.baseName;
  if (guess.brand) brandEl.value = guess.brand;
}

function matCheckNameDupInput(exceptId, value) {
  const el = typeof document !== 'undefined' ? document.getElementById('matNameDupWarn') : null;
  if (!el) return [];
  const dups = matFindNameDuplicates(value, exceptId);
  if (!dups.length) {
    el.classList.add('hidden');
    el.innerHTML = '';
    return [];
  }
  const list = dups.map(d => `„${invEsc(d.name)}“ (${invEsc(matFormatArticleNo(d))})`).join(', ');
  el.classList.remove('hidden');
  el.innerHTML = `<div>⚠ Ein anderer Artikel mit diesem Namen existiert bereits: <b>${list}</b>. Bitte ggf. Marke/Packungsgröße ergänzen oder bewusst trotzdem speichern.</div>`;
  return dups;
}

async function matEanSave(id, opts = {}) {
  const m = matById(id);
  if (!m) return;
  const code = matEanClean((document.getElementById('matEanInput') || {}).value || '');
  const nameVal = String((document.getElementById('matNameInput') || {}).value || '');
  const baseEl = document.getElementById('matBaseNameInput');
  const brandEl = document.getElementById('matBrandInput');
  const status = document.getElementById('matEanStatus');
  const say = msg => { if (status) { status.textContent = msg; status.className = 'text-[11px] text-rose-300 min-h-[1rem]'; } };
  // Harte Validierung auf doppelte Barcodes/EANs (leere Barcodes sind erlaubt)
  if (code) {
    const owner = matFindBarcodeOwner(code, m.id);
    if (owner) {
      say(`Dieser Barcode/EAN gehört bereits zu „${owner.name}“ (${matFormatArticleNo(owner)}). Speichern blockiert.`);
      return;
    }
  }
  // Warnung bei doppeltem Artikelnamen (case-insensitive, getrimmt): Nutzer kann anpassen oder trotzdem speichern
  const nameDups = matFindNameDuplicates(nameVal, m.id);
  if (nameDups.length && !opts.allowDupName) {
    const warnEl = document.getElementById('matNameDupWarn');
    const list = nameDups.map(d => `„${invEsc(d.name)}“ (${invEsc(matFormatArticleNo(d))})`).join(', ');
    if (warnEl) {
      warnEl.classList.remove('hidden');
      warnEl.innerHTML = `<div>⚠ Artikelname bereits vergeben: <b>${list}</b>.</div>        <div class="flex gap-2 pt-0.5"><button type="button" onclick="matEanSave('${invEsc(m.id)}', { allowDupName: true })" class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-[11px]">Trotzdem speichern</button>        <button type="button" onclick="const i=document.getElementById('matNameInput'); if(i) i.focus();" class="px-2.5 py-1 rounded-lg bg-zinc-900 border border-border text-zinc-200 text-[11px]">Name anpassen</button></div>`;
    } else {
      say(`Warnung: Artikelname existiert bereits (${list}).`);
    }
    return;
  }
  let touched = false;
  if (code) {
    const res = matAddEan(m.id, code);
    if (!res.ok) { say(res.reason); return; }
  } else if (m.barcode === '' || (typeof m.barcode === 'string' && !m.barcode.trim())) {
    m.barcode = null;
    touched = true;
  }
  const nameErr = matRename(m, nameVal, { allowDuplicate: !!opts.allowDupName });
  if (nameErr) { say(nameErr); return; }
  matEanStop();
  const linkedIt = matInvItem(m);
  if (m.materialType === 'RAW' && baseEl && brandEl) {
    const nextBase = baseEl.value.trim() || null;
    const nextBrand = brandEl.value.trim() || null;
    if ((m.baseName || null) !== nextBase) { m.baseName = nextBase; touched = true; }
    if ((m.brand || null) !== nextBrand) { m.brand = nextBrand; touched = true; }
  }
  const unitEl = document.getElementById('matUnitInput');
  if (m.materialType === 'RAW' && unitEl && unitEl.value) {
    if (m.baseUnit !== unitEl.value) {
      m.baseUnit = unitEl.value;
      if (linkedIt) { linkedIt.unit = unitEl.value; linkedIt.lastUpdated = new Date().toISOString(); }
      touched = true;
    }
  }
  const catEl = document.getElementById('matCategoryInput');
  if (m.materialType === 'RAW' && catEl && catEl.value) {
    const nextCat = catEl.value;
    if ((m.category || null) !== nextCat) { m.category = nextCat; touched = true; }
    if (linkedIt && typeof invSetCategory === 'function') {
      linkedIt.category = nextCat;
      linkedIt.lastUpdated = new Date().toISOString();
    }
  }
  const packEl = document.getElementById('matPackSizeInput');
  if (m.materialType === 'RAW' && packEl) {
    const pNum = matParseOptNum(packEl.value, 2);
    if (Number.isNaN(pNum)) { say('Bitte eine gültige positive Zahl für die Packungsgröße eingeben.'); return; }
    if (pNum !== (m.pack_size ?? null)) { m.pack_size = pNum; touched = true; }
    if (linkedIt) {
      if (pNum !== null && pNum > 0) linkedIt.defaultPackSize = pNum; else delete linkedIt.defaultPackSize;
      linkedIt.lastUpdated = new Date().toISOString();
    }
  }
  const minEl = document.getElementById('matMinStockInput');
  if (m.materialType === 'RAW' && minEl) {
    const minNum = matParseOptNum(minEl.value, 2);
    if (Number.isNaN(minNum)) { say('Bitte eine gültige positive Zahl für den Mindestbestand eingeben.'); return; }
    if (minNum !== (m.min_stock ?? null)) { m.min_stock = minNum; touched = true; }
    if (linkedIt) {
      linkedIt.minThresholdGrams = minNum !== null ? minNum : 0;
      linkedIt.lastUpdated = new Date().toISOString();
    }
  }
  const kcalEl = document.getElementById('matKcalInput');
  if (m.materialType === 'RAW' && kcalEl) {
    const kOpt = matParseOptNum(kcalEl.value, 0);
    const pOpt = matParseOptNum((document.getElementById('matPInput') || {}).value, 1);
    const cOpt = matParseOptNum((document.getElementById('matCInput') || {}).value, 1);
    const fOpt = matParseOptNum((document.getElementById('matFInput') || {}).value, 1);
    if (Number.isNaN(kOpt) || Number.isNaN(pOpt) || Number.isNaN(cOpt) || Number.isNaN(fOpt)) {
      const nStat = document.getElementById('matNutrStatus');
      if (nStat) nStat.innerHTML = `<span class="text-rose-300">${typeof t === 'function' ? t('mat.nutrInvalidNum') : 'Bitte nur gültige positive Zahlen (z. B. 0 oder 12,5) eingeben oder Feld leer lassen.'}</span>`;
      return;
    }
    const allEmpty = kOpt === null && pOpt === null && cOpt === null && fOpt === null;
    const init = matNutrDraft.init || matGetPer100(m);
    if (allEmpty) {
      if (matNutrDraft.changed || matHasMacros(m) || (matInvItem(m) && matInvItem(m).nutr)) {
        delete m.macrosPerYield;
        delete m.macrosEst;
        delete m.nutrSrc;
        const it = matInvItem(m);
        if (it && it.nutr) { delete it.nutr; it.lastUpdated = new Date().toISOString(); }
        if (typeof matSyncRecipes === 'function') { try { matSyncRecipes(); } catch (e) {} }
        touched = true;
      }
    } else {
      let finalK = kOpt;
      if (finalK === null && ((pOpt || 0) > 0 || (cOpt || 0) > 0 || (fOpt || 0) > 0)) {
        finalK = Math.round((pOpt || 0) * 4 + (cOpt || 0) * 4 + (fOpt || 0) * 9);
      }
      const nextRaw = { kcal100: finalK, p100: pOpt, c100: cOpt, f100: fOpt };
      const nextNutr = matSanitizePer100({ kcal100: finalK ?? 0, p100: pOpt ?? 0, c100: cOpt ?? 0, f100: fOpt ?? 0 });
      const differs = matNutrDiffers(init, nextNutr) || JSON.stringify(matNutrDraft.savedValues) !== JSON.stringify(nextRaw);
      if (matNutrDraft.changed || differs) {
        matPrepareNutritionUpdate(m, init, nextNutr, matNutrDraft.src || 'manuell', {
          onBeforeCommit: () => {
            const invIt = matInvItem(m);
            if (invIt && !invIt.nonFood) {
              invIt.nutr = {
                kcal100: nextRaw.kcal100,
                p100: nextRaw.p100,
                c100: nextRaw.c100,
                f100: nextRaw.f100,
                src: matNutrDraft.src || 'manuell',
                auto: false
              };
              invIt.lastUpdated = new Date().toISOString();
            }
          },
          onAfterCommit: info => {
            closeModal();
            render();
            if (typeof showToast === 'function') showToast(matBuildRetroToast(m.name, info));
          }
        });
        return;
      }
    }
  }
  if (touched) {
    const nowIso = new Date().toISOString();
    m.updatedAt = nowIso;
    if (linkedIt) linkedIt.lastUpdated = nowIso;
  }
  saveState();
  let syncQueued = false;
  if (typeof matMirrorSaveSingle === 'function' && typeof matMirrorEnabled === 'function' && matMirrorEnabled()) {
    const syncRes = await matMirrorSaveSingle(m, { mode: 'update' });
    if (syncRes && (syncRes.hardError || syncRes.isUniqueViolation)) {
      const msg = syncRes.userMessage || (typeof matMirrorFormat23505Message === 'function'
        ? matMirrorFormat23505Message(syncRes, m)
        : `Speichern in Supabase blockiert: ${syncRes.details || syncRes.error || 'Fehler'}`);
      say(msg);
      return;
    }
    if (syncRes && syncRes.queued) syncQueued = true;
  }
  closeModal();
  render();
  if (typeof showToast === 'function') {
    if (syncQueued) showToast(`✓ „${m.name}“ lokal gespeichert (Ausstehend)`);
    else showToast(typeof t === 'function' ? t('mat.toastSaved', { name: m.name }) : `✓ „${m.name}“ (${matFormatArticleNo(m)}) gespeichert`);
  }
}

function matEanRemove(id, ean) {
  const m = matById(id);
  if (!m) return;
  matEanStop();
  const targetEan = ean || m.barcode;
  if (targetEan) matRemoveEan(m.id, targetEan);
  saveState();
  matEanOpen(m.id);
}

async function matDeleteRaw(id) {
  const m = matById(id);
  if (!m || m.materialType !== 'RAW') return;
  const it = matInvItem(m);
  if (it && Number(it.currentGrams) > 0) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('mat.toastDelHasStock') : '⚠️ Stammsatz hat noch Lagerbestand');
    return;
  }
  if ((state.bomItems || []).some(b => b.componentMaterialId === m.id)) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('mat.toastDelInBom') : '⚠️ Wird noch als Zutat in einem Rezept verwendet');
    return;
  }
  const doDelete = async () => {
    const cur = matById(id);
    if (!cur || cur.materialType !== 'RAW') return;
    matEanStop();
    try { await matBackupState('pre-delete'); } catch (e) {}
    let delRes = null;
    if (typeof matMirrorDeleteSingle === 'function' && typeof matMirrorEnabled === 'function' && matMirrorEnabled()) {
      delRes = await matMirrorDeleteSingle(cur);
      if (delRes && delRes.ok === false && delRes.hardError) {
        const msg = delRes.userMessage || delRes.details || delRes.error || 'Löschen in Supabase blockiert';
        if (typeof showToast === 'function') showToast(`⚠ ${msg}`);
        return;
      }
    }
    if (delRes && delRes.queued) {
      // Offline/temporärer Fehler: cur.deleted_at und _syncStatus='pending' sind gesetzt (optimistisch ausgeblendet)
      saveState();
      closeModal();
      render();
      if (typeof showToast === 'function') showToast(`✓ „${cur.name}“ zum Löschen vorgemerkt (Ausstehend)`);
      return;
    }
    (state.materialEans || []).filter(e => e && e.materialId === cur.id).forEach(e => {
      if (e.id && typeof markDeletedId === 'function') markDeletedId(e.id);
    });
    state.materialEans = (state.materialEans || []).filter(e => !(e && e.materialId === cur.id));
    state.materials = (state.materials || []).filter(x => x.id !== cur.id);
    if (typeof markDeletedId === 'function') markDeletedId(cur.id);
    saveState();
    closeModal();
    render();
    if (typeof showToast === 'function') {
      if (delRes && delRes.droppedInsert) showToast(`✓ Artikel „${cur.name}“ entfernt (war noch nicht synchronisiert)`);
      else showToast(typeof t === 'function' ? t('mat.toastDeleted', { name: cur.name }) : `✓ Artikel „${cur.name}“ aus dem Artikelstamm entfernt`);
    }
  };
  if (typeof showConfirmDialog === 'function') {
    showConfirmDialog({
      title: typeof t === 'function' ? t('mat.confirmDelTitle') : 'Artikel löschen?',
      message: typeof t === 'function' ? t('mat.confirmDelMsg') : 'Der Artikel wird dauerhaft aus dem Artikelstamm entfernt. Historische Tageslogs und Belege bleiben erhalten.',
      detail: m.name,
      confirmLabel: typeof t === 'function' ? t('mat.btnDelete') : 'Löschen',
      cancelLabel: typeof t === 'function' ? t('mat.confirmKeep') : 'Behalten',
      icon: typeof uiIcon === 'function' ? uiIcon('trash', 'w-6 h-6 text-rose-400') : '🗑️',
      danger: true,
      onConfirm: doDelete
    });
  } else {
    await doDelete();
  }
}

// Einstieg aus den Einstellungen
function matOpenDirectory() {
  if (typeof invEnabled !== 'function' || !invEnabled()) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('mat.toastNeedInv') : 'Das Verzeichnis liegt im Lager-Tab – dafür die Warenwirtschaft aktivieren');
    return;
  }
  openInventoryModal('materials', { captureBack: true });
}

// ---------- Statuszeile (Food-Ansicht anpassen) ----------
function matRenderStatus() {
  const v = Number(state.schemaVersion) || 1;
  const n = (state.materials || []).length;
  const ok = v >= MAT_SCHEMA_VERSION;
  return `
    <div class="p-3.5 rounded-2xl border ${ok ? 'bg-zinc-900/90 border-border' : 'bg-cyan-500/10 border-cyan-500/40'} space-y-2">
      <div class="text-xs font-semibold text-white">${typeof t === 'function' ? t('mat.statusTitle') : 'Materialstamm'}</div>
      <div id="mat-status-line" class="text-[11px] ${ok ? 'text-zinc-300' : 'text-cyan-300'}">
        ${ok ? (typeof t === 'function' ? t('mat.statusOk', { n, v }) : `${n} Materialien · Schema v${v}`) : (typeof t === 'function' ? t('mat.statusPending', { v }) : `Schema v${v} – Migration ausstehend`)}
        <span id="mat-status-backup" class="text-zinc-500"> · Backup: …</span>
      </div>
      <div class="flex gap-2">
        ${ok ? '' : `<button type="button" onclick="matUiMigrate()" class="flex-1 py-2 rounded-xl bg-cyan-500 text-zinc-950 text-[11px] font-semibold">${typeof t === 'function' ? t('mat.btnMigrateNow') : 'Jetzt migrieren'}</button>`}
        <button type="button" onclick="matOpenDirectory()" class="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold">${typeof t === 'function' ? t('mat.btnOpenDir') : 'Verzeichnis öffnen'}</button>
        ${typeof invOpenMaintenance === 'function' ? `<button type="button" onclick="invOpenMaintenance()" class="flex-1 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-[11px] font-semibold">${typeof t === 'function' ? t('lg.tabMaint') : 'Wartung'}</button>` : ''}
        <button type="button" onclick="matDownloadBackup()" class="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold">${typeof t === 'function' ? t('mat.btnDownloadBackup') : 'Backup herunterladen'}</button>
      </div>
    </div>`;
}

// Füllt die Backup-Angabe nach dem Öffnen des Dialogs (IndexedDB ist asynchron)
async function matRefreshStatus() {
  const el = document.getElementById('mat-status-backup');
  if (!el) return;
  try {
    const list = (await matListBackups()).sort((a, b) => b.createdAt - a.createdAt);
    el.textContent = list.length
      ? ` · Backup: ${new Date(list[0].createdAt).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`
      : (typeof t === 'function' ? t('mat.backupNone') : ' · Backup: keines');
  } catch (e) { el.textContent = typeof t === 'function' ? t('mat.backupNa') : ' · Backup: nicht verfügbar'; }
}

async function matUiMigrate() {
  await matMigrateIfNeeded();
  if (typeof openFoodTabSettingsModal === 'function') openFoodTabSettingsModal();
}

function matDownloadBackup() {
  const blob = new Blob([serializeStateForLocal(state)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ember-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- Nährwerte per KI ergänzen (RAW-Stammsätze ohne Makros) ----------
let matNutrBusy = false;

function matNutrMissing() {
  matEnsureState();
  return state.materials.filter(m => {
    if (m.materialType !== 'RAW' || m.nonFood || matHasMacros(m)) return false;
    const it = matInvItem(m);
    return !(it && it.nonFood);
  });
}

function matNutrButtonHtml() {
  const n = matNutrMissing().length;
  if (!n) return '';
  return `<button type="button" onclick="matNutrFillRun(false)" ${matNutrBusy ? 'disabled' : ''} class="w-full py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 border border-cyan-500/40 text-cyan-200 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition">${matNutrBusy ? (typeof t === 'function' ? t('mat.nutrFillBusy') : 'Nährwerte werden per KI ergänzt …') : `${uiIcon('sparkles')}<span>${typeof t === 'function' ? t('mat.nutrFillBtn', { n }) : `Fehlende Nährwerte per KI ergänzen (${n})`}</span>`}</button>`;
}

let matNutrModalState = {
  busy: false,
  search: '',
  found: [], // [{ id, name, kcal100, p100, c100, f100 }]
  inputs: {}, // matId -> { kcal, p, c, f }
  errors: {},
  errBanner: '',
  manualSaved: 0,
  hasRun: false
};

function matNutrOpenManual() {
  matNutrModalState = {
    busy: false,
    search: '',
    found: [],
    inputs: {},
    errors: {},
    errBanner: '',
    manualSaved: 0,
    hasRun: false
  };
  matNutrRenderModal();
}

function matNutrModalFilteredMissing() {
  const list = matNutrMissing();
  const q = String(matNutrModalState.search || '').trim().toLowerCase();
  if (!q) return list;
  return list.filter(m => {
    const meta = (typeof maintItemMeta === 'function' ? maintItemMeta(m) : '').toLowerCase();
    return String(m.name || '').toLowerCase().includes(q) || meta.includes(q);
  });
}

function matNutrModalSetInput(matId, field, val) {
  if (!matId) return;
  if (!matNutrModalState.inputs[matId]) matNutrModalState.inputs[matId] = { kcal: '', p: '', c: '', f: '' };
  matNutrModalState.inputs[matId][field] = String(val || '');
  if (matNutrModalState.errors[matId]) {
    delete matNutrModalState.errors[matId];
    const errEl = document.getElementById(`mnManualErr-${matId}`);
    if (errEl) { errEl.textContent = ''; errEl.classList.add('hidden'); }
    const rowEl = document.getElementById(`mnManualRow-${matId}`);
    if (rowEl) { rowEl.classList.remove('border-rose-500/50'); rowEl.classList.add('border-border'); }
  }
}

function matNutrModalRowHtml(m) {
  const id = String(m.id);
  const escId = invEsc(id);
  const refUnit = m.baseUnit === 'ml' ? 'ml' : 'g';
  const meta = typeof maintItemMeta === 'function' ? maintItemMeta(m) : '';
  const unitMeta = meta ? `${meta} · je 100 ${refUnit}` : `je 100 ${refUnit}`;
  const d = matNutrModalState.inputs[id] || { kcal: '', p: '', c: '', f: '' };
  const err = String(matNutrModalState.errors[id] || '');
  const inpCls = 'w-full bg-zinc-900 border border-border rounded-lg px-2 py-1.5 text-[11px] text-white placeholder-zinc-600 outline-none focus:border-cyan-500';
  const bodyHtml = `
    <div class="grid grid-cols-4 gap-1.5">
      <input id="mnInKcal-${escId}" type="text" inputmode="decimal" value="${invEsc(d.kcal)}" placeholder="kcal"
        oninput="matNutrModalSetInput('${escId}','kcal',this.value)"
        onkeydown="if(event.key==='Enter'){event.preventDefault();matNutrSaveManual('${escId}');}"
        class="${inpCls}" />
      <input id="mnInP-${escId}" type="text" inputmode="decimal" value="${invEsc(d.p)}" placeholder="P (g)"
        oninput="matNutrModalSetInput('${escId}','p',this.value)"
        onkeydown="if(event.key==='Enter'){event.preventDefault();matNutrSaveManual('${escId}');}"
        class="${inpCls}" />
      <input id="mnInC-${escId}" type="text" inputmode="decimal" value="${invEsc(d.c)}" placeholder="KH (g)"
        oninput="matNutrModalSetInput('${escId}','c',this.value)"
        onkeydown="if(event.key==='Enter'){event.preventDefault();matNutrSaveManual('${escId}');}"
        class="${inpCls}" />
      <input id="mnInF-${escId}" type="text" inputmode="decimal" value="${invEsc(d.f)}" placeholder="F (g)"
        oninput="matNutrModalSetInput('${escId}','f',this.value)"
        onkeydown="if(event.key==='Enter'){event.preventDefault();matNutrSaveManual('${escId}');}"
        class="${inpCls}" />
    </div>
    <div class="flex items-center gap-1.5">
      <button type="button" onclick="matNutrSaveManual('${escId}')"
        class="flex-1 py-1.5 px-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-[11px] font-semibold transition">Speichern</button>
      <button type="button" onclick="matEanOpen('${escId}', { editNutr: true })"
        class="shrink-0 py-1.5 px-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold transition">Bearbeiten</button>
    </div>`;
  return typeof maintManualCardHtml === 'function'
    ? maintManualCardHtml({ rowId: `mnManualRow-${id}`, name: m.name, meta: unitMeta, err, errId: `mnManualErr-${id}`, bodyHtml })
    : bodyHtml;
}

function matNutrModalSetSearch(val) {
  matNutrModalState.search = String(val || '');
  const src = matNutrMissing();
  const filt = matNutrModalFilteredMissing();
  if (typeof maintUpdateManualListDom === 'function') {
    maintUpdateManualListDom('mnManual', src.length, filt.length, !!matNutrModalState.search.trim(), filt.map(matNutrModalRowHtml).join(''), 'Alle Lebensmittel haben bereits Nährwerte.');
  }
}

async function matNutrSaveManual(matId) {
  const m = matById(matId);
  if (!m) return;
  const val = id => String((document.getElementById(id) || {}).value || '').trim();
  const kRaw = val(`mnInKcal-${matId}`);
  const pRaw = val(`mnInP-${matId}`);
  const cRaw = val(`mnInC-${matId}`);
  const fRaw = val(`mnInF-${matId}`);
  const setErr = msg => {
    matNutrModalState.errors[matId] = msg;
    const errEl = document.getElementById(`mnManualErr-${matId}`);
    const rowEl = document.getElementById(`mnManualRow-${matId}`);
    if (errEl) { errEl.textContent = msg; errEl.classList.remove('hidden'); }
    if (rowEl) { rowEl.classList.remove('border-border'); rowEl.classList.add('border-rose-500/50'); }
  };
  if (!kRaw && !pRaw && !cRaw && !fRaw) {
    setErr('Bitte mindestens einen Nährwert eingeben.');
    return;
  }
  const kOpt = matParseOptNum(kRaw, 0);
  const pOpt = matParseOptNum(pRaw, 1);
  const cOpt = matParseOptNum(cRaw, 1);
  const fOpt = matParseOptNum(fRaw, 1);
  if (Number.isNaN(kOpt) || Number.isNaN(pOpt) || Number.isNaN(cOpt) || Number.isNaN(fOpt)) {
    setErr('Bitte nur gültige positive Zahlen eingeben (z. B. 12,5).');
    return;
  }
  let kcal100 = kOpt;
  if (kcal100 === null && ((pOpt || 0) > 0 || (cOpt || 0) > 0 || (fOpt || 0) > 0)) {
    kcal100 = Math.round((pOpt || 0) * 4 + (cOpt || 0) * 4 + (fOpt || 0) * 9);
  }
  if (!(kcal100 > 0) && !((pOpt || 0) > 0 || (cOpt || 0) > 0 || (fOpt || 0) > 0)) {
    setErr('Bitte mindestens einen Wert > 0 eingeben.');
    return;
  }
  matApplyNutrition(m, { kcal100: kcal100 ?? 0, p100: pOpt ?? 0, c100: cOpt ?? 0, f100: fOpt ?? 0 }, 'manuell');
  if (typeof saveState === 'function') saveState();
  if (typeof matMirrorSaveSingle === 'function' && typeof matMirrorEnabled === 'function' && matMirrorEnabled()) {
    try { await matMirrorSaveSingle(m, { mode: 'update' }); } catch (e) {}
  }
  delete matNutrModalState.inputs[matId];
  delete matNutrModalState.errors[matId];
  matNutrModalState.manualSaved = (matNutrModalState.manualSaved || 0) + 1;
  if (typeof render === 'function') render();
  matNutrRenderModal();
  if (typeof showToast === 'function') showToast(`✓ Nährwerte für „${m.name}“ gespeichert`);
}

function matNutrRenderModal() {
  const st = matNutrModalState;
  const missing = matNutrMissing();
  const filtered = matNutrModalFilteredMissing();
  const foundHtml = st.found.length ? `
    <div class="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-3 space-y-1.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-semibold text-emerald-200">Ergänzte Treffer (KI-Schätzung)</span>
        <span class="text-[10px] font-semibold text-emerald-300">${st.found.length}</span>
      </div>
      <div class="space-y-1 max-h-[24vh] overflow-y-auto overscroll-contain pr-0.5">
        ${st.found.map(f => `
          <div class="flex items-center justify-between gap-2 text-[11px] bg-zinc-950/60 border border-border rounded-lg px-2.5 py-1.5">
            <span class="text-white truncate">${invEsc(f.name)}</span>
            <span class="text-zinc-400 shrink-0 tabular-nums">${Math.round(f.kcal100)} kcal · P ${f.p100} · KH ${f.c100} · F ${f.f100}</span>
          </div>`).join('')}
      </div>
    </div>` : '';

  const listHtml = filtered.length
    ? filtered.map(matNutrModalRowHtml).join('')
    : `<p class="text-[11px] text-zinc-500 text-center py-3">${missing.length ? 'Keine Artikel passend zum Filter gefunden.' : 'Alle Lebensmittel haben bereits Nährwerte.'}</p>`;

  const manualSectionHtml = missing.length && typeof maintRenderManualSection === 'function'
    ? maintRenderManualSection({
        idPrefix: 'mnManual',
        title: st.hasRun ? 'Nicht gefunden / Manuelle Pflege' : 'Alle Artikel ohne Nährwerte',
        countText: st.search.trim() ? `${filtered.length} / ${missing.length}` : String(missing.length),
        searchValue: st.search,
        searchOninput: 'matNutrModalSetSearch(this.value)',
        listHtml,
        headerExtraHtml: !st.busy ? `<button type="button" onclick="matNutrFillRun(false)" class="text-[10px] font-semibold text-cyan-400 hover:text-cyan-300">${st.hasRun ? 'KI erneut' : 'KI starten'}</button>` : ''
      })
    : '';

  const statusText = st.busy
    ? 'KI-Schätzung läuft …'
    : (!missing.length
        ? 'Alle Lebensmittel-Stammsätze haben bereits Nährwerte.'
        : (st.hasRun
            ? `${st.found.length} ergänzt · ${missing.length} weiterhin ohne Nährwerte`
            : `${missing.length} Artikel ohne Nährwerte`));

  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-white inline-flex items-center gap-2">${uiIcon('sparkles', 'w-4 h-4 text-cyan-400')}<span>Fehlende Nährwerte</span></h3>
          <p class="text-[11px] text-zinc-400">Ergänzte KI-Vorschläge und offene Artikel zur direkten manuellen Nachpflege (je 100 g / 100 ml).</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${st.errBanner ? `<div class="rounded-xl bg-amber-500/10 border border-amber-500/35 px-3 py-2 text-[11px] text-amber-200">${invEsc(st.errBanner)}</div>` : ''}
      <div class="text-[11px] text-zinc-400">${invEsc(statusText)}${st.manualSaved > 0 ? ` <span class="text-emerald-300 font-semibold">· ${st.manualSaved} manuell gespeichert</span>` : ''}</div>
      ${foundHtml}
      ${st.hasRun && !st.found.length && missing.length ? `<div class="rounded-xl bg-zinc-900/70 border border-border px-3 py-2 text-[11px] text-zinc-400">Keine Nährwerte per KI ermittelt – unten manuell nachtragen oder einzeln bearbeiten.</div>` : ''}
      ${manualSectionHtml}
      <div class="flex gap-2">
        ${!st.busy && missing.length ? `<button type="button" onclick="matNutrFillRun(false)" class="flex-1 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-xs font-semibold">KI-Ergänzung starten</button>` : ''}
        <button type="button" onclick="closeModal()" class="flex-1 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs">Schließen</button>
      </div>
    </div>`);
}

async function matNutrFillRun(silent = false) {
  if (matNutrBusy || typeof invAiNutritionBatch !== 'function') return 0;
  const lsKey = typeof GEMINI_KEY_STORAGE === 'string' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key';
  const hasKey = Boolean((localStorage.getItem(lsKey) || '').trim());
  const all = matNutrMissing();
  const todo = silent
    ? all.filter(m => (Date.now() - (Number(m.nutrAiTried) || 0)) > 7 * 86400000).slice(0, 30)
    : all;
  if (!todo.length) {
    if (!silent) {
      matNutrModalState = { busy: false, search: '', found: [], inputs: {}, errors: {}, errBanner: '', manualSaved: 0, hasRun: true };
      matNutrRenderModal();
    }
    return 0;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    if (!silent) {
      matNutrModalState = { busy: false, search: '', found: [], inputs: {}, errors: {}, errBanner: 'Offline – Nährwerte können unten direkt manuell gepflegt werden.', manualSaved: 0, hasRun: true };
      matNutrRenderModal();
    }
    return 0;
  }
  if (!hasKey) {
    if (!silent) {
      matNutrModalState = { busy: false, search: '', found: [], inputs: {}, errors: {}, errBanner: 'Gemini API-Key fehlt – unten kannst du Nährwerte direkt manuell eintragen oder bearbeiten.', manualSaved: 0, hasRun: true };
      matNutrRenderModal();
    }
    return 0;
  }
  matNutrBusy = true;
  if (!silent) {
    matNutrModalState = { busy: true, search: matNutrModalState.search || '', found: [], inputs: matNutrModalState.inputs || {}, errors: {}, errBanner: '', manualSaved: matNutrModalState.manualSaved || 0, hasRun: true };
    matNutrRenderModal();
    if (typeof render === 'function') render();
  }
  const foundList = [];
  let errBanner = '';
  try {
    const nowMs = Date.now();
    const nowIso = new Date().toISOString();
    todo.forEach(m => { m.nutrAiTried = nowMs; });
    const est = await invAiNutritionBatch(todo.map(m => m.name));
    todo.forEach(m => {
      const r = est && est[m.name];
      if (!r || !(Number(r.kcal100) > 0) || matHasMacros(m)) return;
      m.macrosPerYield = matMacros(r);
      m.macrosEst = true;
      m.updatedAt = nowIso;
      const it = matInvItem(m);
      if (it && !it.nutr && !it.nonFood && typeof invSetEstNutr === 'function') {
        invSetEstNutr(it, r, typeof t === 'function' ? t('mat.aiEstSrc') : 'KI-Schätzung (Gemini)', 0.45);
      }
      foundList.push({ id: m.id, name: m.name, kcal100: Number(r.kcal100) || 0, p100: Number(r.p100) || 0, c100: Number(r.c100) || 0, f100: Number(r.f100) || 0 });
    });
    if (foundList.length || todo.length) {
      if (typeof matSyncRecipes === 'function') matSyncRecipes();
      if (typeof saveState === 'function') saveState();
    }
  } catch (e) {
    errBanner = e && e.message ? e.message : (typeof t === 'function' ? t('mat.aiEstFail') : 'KI-Schätzung fehlgeschlagen');
  } finally {
    matNutrBusy = false;
  }
  if (typeof render === 'function') render();
  if (!silent) {
    matNutrModalState.busy = false;
    matNutrModalState.found = foundList;
    matNutrModalState.errBanner = errBanner;
    matNutrModalState.hasRun = true;
    matNutrRenderModal();
  }
  return foundList.length;
}

// ---------- RÜCKWIRKENDE NÄHRWERT-AKTUALISIERUNG (Verzehre & direkte Rezepte/BOM) ----------
const MAT_NUTR_LOOKBACK_DEFAULT = 7;
const MAT_NUTR_LOOKBACK_CHIPS = [3, 7, 14, 30];
let matRetroModalState = null;

function matSafeNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function matRoundMacro(v) {
  return Math.round(matSafeNum(v) * 10) / 10;
}

function matFmtKcalVal(v) {
  return `${Math.round(matSafeNum(v))} kcal`;
}

function matFmtMacroVal(v) {
  return `${matRoundMacro(v).toFixed(1).replace('.', ',')} g`;
}

function matFmtKcalDelta(before, after) {
  const d = Math.round(matSafeNum(after)) - Math.round(matSafeNum(before));
  if (d === 0) return '±0 kcal';
  return `${d > 0 ? '+' : ''}${d} kcal`;
}

function matFmtMacroDelta(before, after) {
  const d = matRoundMacro(matRoundMacro(after) - matRoundMacro(before));
  if (d === 0) return '±0,0 g';
  return `${d > 0 ? '+' : ''}${d.toFixed(1).replace('.', ',')} g`;
}

function matNormalizeLookbackDays(val) {
  const raw = typeof val === 'string' ? val.trim().replace(',', '.') : val;
  if (raw === '' || raw === null || raw === undefined) return MAT_NUTR_LOOKBACK_DEFAULT;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return MAT_NUTR_LOOKBACK_DEFAULT;
  return Math.min(365, Math.max(1, Math.round(n)));
}

function matGetNutritionLookbackDays() {
  return matNormalizeLookbackDays(typeof state !== 'undefined' && state && state.settings && state.settings.nutritionLookbackDays);
}

function matLocalDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function matPastDateStr(daysAgo, baseDateStr = null) {
  const d = baseDateStr ? new Date(baseDateStr + 'T12:00:00') : new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - Math.max(0, Math.round(Number(daysAgo) || 0)));
  return matLocalDateStr(d);
}

function matGetPer100(m) {
  if (!m) return matSanitizePer100({});
  const it = matInvItem(m);
  const k = 100 / (Number(m.yieldQuantity) || 100);
  const rawMac = matHasMacros(m)
    ? { kcal100: (Number(m.macrosPerYield.kcal) || 0) * k, p100: (Number(m.macrosPerYield.protein) || 0) * k, c100: (Number(m.macrosPerYield.carbs) || 0) * k, f100: (Number(m.macrosPerYield.fat) || 0) * k }
    : (it && it.nutr ? it.nutr : {});
  return matSanitizePer100(rawMac);
}

function matNutrDiffers(a, b) {
  const x = matSanitizePer100(a);
  const y = matSanitizePer100(b);
  return x.kcal100 !== y.kcal100 || x.p100 !== y.p100 || x.c100 !== y.c100 || x.f100 !== y.f100;
}

function matMatchIngredientToMaterial(it, m) {
  if (!it || !m) return false;
  if (it.materialId && it.materialId === m.id) return true;
  const slug = matSlug(it.name);
  if (!slug) return false;
  if (slug === matSlug(m.name)) return true;
  if (Array.isArray(m.aliases) && m.aliases.some(a => a === slug || matSlug(a) === slug)) return true;
  const invIt = matInvItem(m);
  if (invIt && (matSlug(invIt.name) === slug || slug === invIt.foodId)) return true;
  if (m.key && slug === m.key) return true;
  return false;
}

function matIsNestedRecipe(rec) {
  if (!rec || !rec.id) return false;
  const items = Array.isArray(rec.items) ? rec.items : [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it) continue;
    if (it.type === 'slot' && Array.isArray(it.options)) {
      if (it.options.some(o => o && (o.recipeId || o.type === 'recipe' || (o.materialId && (matById(o.materialId) || {}).materialType === 'RECIPE')))) return true;
      continue;
    }
    if (it.recipeId || it.type === 'recipe') return true;
    if (it.materialId && (matById(it.materialId) || {}).materialType === 'RECIPE') return true;
  }
  const pid = matUuid('material:R-' + rec.id);
  return matBomOf(pid).some(b => {
    const comp = matById(b.componentMaterialId);
    return comp && comp.materialType === 'RECIPE';
  });
}

function matRecipeContainsMaterialTransitive(rec, m) {
  if (!rec || !m) return false;
  const items = Array.isArray(rec.items) ? rec.items : [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it) continue;
    if (it.type === 'slot' && Array.isArray(it.options)) {
      if (it.options.some(o => matMatchIngredientToMaterial(o, m))) return true;
    } else if (matMatchIngredientToMaterial(it, m)) {
      return true;
    }
  }
  const pid = matUuid('material:R-' + rec.id);
  const seen = new Set();
  const stack = matBomOf(pid).map(b => b.componentMaterialId);
  items.forEach(it => {
    if (!it) return;
    if (it.type === 'slot' && Array.isArray(it.options)) {
      it.options.forEach(o => {
        if (o && o.materialId) stack.push(o.materialId);
        if (o && o.recipeId) stack.push(matUuid('material:R-' + o.recipeId));
      });
      return;
    }
    if (it.materialId) stack.push(it.materialId);
    if (it.recipeId) stack.push(matUuid('material:R-' + it.recipeId));
  });
  while (stack.length) {
    const cid = stack.pop();
    if (!cid || seen.has(cid)) continue;
    seen.add(cid);
    if (cid === m.id) return true;
    const comp = matById(cid);
    if (comp && comp.materialType === 'RECIPE') {
      matBomOf(cid).forEach(b => stack.push(b.componentMaterialId));
    }
  }
  return false;
}

function matItemHasClearQty(it, m, invIt) {
  const qty = Number(it && (it.grams ?? it.amount)) || 0;
  if (!(qty > 0)) return false;
  const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : String(it.unit || 'g').trim().toLowerCase();
  if (matIsDiscrete(u)) {
    const us = Number(it.unitSize) || (m && Number(m.unitSize)) || (invIt && Number(invIt.unitSize)) || 0;
    return us > 0;
  }
  return true;
}

function matAnalyzeAffectedRecipes(m) {
  const directRecipes = [];
  const nestedSkippedRecipes = [];
  if (!m || m.materialType !== 'RAW') return { directRecipes, nestedSkippedRecipes };
  const invIt = matInvItem(m);
  (state.recipes || []).forEach(rec => {
    if (!rec || !rec.id) return;
    if (matIsNestedRecipe(rec)) {
      if (matRecipeContainsMaterialTransitive(rec, m)) nestedSkippedRecipes.push(rec);
      return;
    }
    const items = Array.isArray(rec.items) ? rec.items : [];
    let matched = false;
    let clearQty = true;
    items.forEach(it => {
      if (!it) return;
      const pt = typeof recipePosType === 'function' ? recipePosType(it) : (it.posType || 'L');
      if (pt === 'E' || pt === 'N') return;
      if (it.type === 'slot' && Array.isArray(it.options)) {
        it.options.forEach(opt => {
          if (matMatchIngredientToMaterial(opt, m)) {
            matched = true;
            if (!matItemHasClearQty(opt, m, invIt)) clearQty = false;
          }
        });
        return;
      }
      if (matMatchIngredientToMaterial(it, m)) {
        matched = true;
        if (!matItemHasClearQty(it, m, invIt)) clearQty = false;
      }
    });
    if (matched && clearQty) directRecipes.push(rec);
  });
  return { directRecipes, nestedSkippedRecipes };
}

function matEffectiveItemGrams(it, m, invIt) {
  const qty = Number(it && (it.grams ?? it.amount)) || 0;
  if (!(qty > 0)) return 0;
  const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : String(it.unit || 'g').trim().toLowerCase();
  if (matIsDiscrete(u)) {
    const us = Number(it.unitSize) || (m && Number(m.unitSize)) || (invIt && Number(invIt.unitSize)) || 0;
    return us > 0 ? qty * us : 0;
  }
  if (u === 'kg' || u === 'l') return qty * 1000;
  return qty;
}

function matCalcRecipeTotalsWithMaterial(rec, m, overridePer100) {
  const invIt = matInvItem(m);
  const cloneItems = (Array.isArray(rec.items) ? rec.items : []).map(it => {
    if (!it) return it;
    if (it.type === 'slot' && Array.isArray(it.options)) {
      return {
        ...it,
        options: it.options.map(opt => matMatchIngredientToMaterial(opt, m)
          ? { ...opt, kcal100: overridePer100.kcal100, p100: overridePer100.p100, c100: overridePer100.c100, f100: overridePer100.f100 }
          : opt)
      };
    }
    const pt = typeof recipePosType === 'function' ? recipePosType(it) : (it.posType || 'L');
    if (pt !== 'E' && pt !== 'N' && matMatchIngredientToMaterial(it, m)) {
      return { ...it, kcal100: overridePer100.kcal100, p100: overridePer100.p100, c100: overridePer100.c100, f100: overridePer100.f100 };
    }
    return it;
  });
  const simRec = { ...rec, items: cloneItems };
  if (typeof calcRecipeTotals === 'function') {
    return calcRecipeTotals(simRec, null);
  }
  return cloneItems.reduce((acc, it) => {
    if (!it || it.posType === 'E' || it.posType === 'N') return acc;
    const effG = matEffectiveItemGrams(it, m, invIt);
    const factor = effG / 100;
    acc.kcal += (Number(it.kcal100) || 0) * factor;
    acc.p += (Number(it.p100) || 0) * factor;
    acc.c += (Number(it.c100) || 0) * factor;
    acc.f += (Number(it.f100) || 0) * factor;
    return acc;
  }, { kcal: 0, p: 0, c: 0, f: 0 });
}

function matApplyNutritionToDirectRecipes(directRecipes, m, newPer100) {
  if (!Array.isArray(directRecipes) || !directRecipes.length) return 0;
  let updated = 0;
  directRecipes.forEach(rec => {
    let changed = false;
    (rec.items || []).forEach(it => {
      if (!it) return;
      const pt = typeof recipePosType === 'function' ? recipePosType(it) : (it.posType || 'L');
      if (pt === 'E' || pt === 'N') return;
      if (it.type === 'slot' && Array.isArray(it.options)) {
        it.options.forEach(opt => {
          if (matMatchIngredientToMaterial(opt, m)) {
            opt.kcal100 = newPer100.kcal100;
            opt.p100 = newPer100.p100;
            opt.c100 = newPer100.c100;
            opt.f100 = newPer100.f100;
            changed = true;
          }
        });
        return;
      }
      if (matMatchIngredientToMaterial(it, m)) {
        it.kcal100 = newPer100.kcal100;
        it.p100 = newPer100.p100;
        it.c100 = newPer100.c100;
        it.f100 = newPer100.f100;
        changed = true;
      }
    });
    if (changed) updated++;
  });
  return updated;
}

function matConvertEntryQtyTo100Factor(qty, unit, m, invIt, itemUnitSize) {
  const n = Number(qty);
  if (!Number.isFinite(n) || n <= 0) return 0;
  const u = typeof invNormUnit === 'function' ? invNormUnit(unit) : String(unit || 'g').trim().toLowerCase();
  if (matIsDiscrete(u)) {
    const us = Number(itemUnitSize) || (m && Number(m.unitSize)) || (invIt && Number(invIt.unitSize)) || 0;
    return us > 0 ? (n * us) / 100 : 0;
  }
  if (u === 'kg' || u === 'l') return (n * 1000) / 100;
  return n / 100;
}

function matParseDirectEntryMatch(entry, m, invIt) {
  if (!entry || entry.recipeId) return null;
  if (Array.isArray(entry.invItems) && entry.invItems.length) {
    let factor = 0;
    entry.invItems.forEach(item => {
      if (matMatchIngredientToMaterial(item, m)) {
        factor += matConvertEntryQtyTo100Factor(item.grams, item.unit || 'g', m, invIt, item.unitSize);
      }
    });
    if (factor > 0) return { factor, isSingle: entry.invItems.length === 1 };
    return null;
  }
  const directMatch = Boolean(entry.directKey && ((invIt && entry.directKey === invIt.foodId) || (m.key && entry.directKey === m.key)));
  const nameMatch = String(entry.name || '').match(/^(.*?)\s*\(([\d.,]+)\s*([a-zA-ZäöüÄÖÜ]+)\)\s*$/);
  if (nameMatch) {
    const baseName = nameMatch[1].trim();
    const qty = Number(String(nameMatch[2]).replace(',', '.'));
    const unit = nameMatch[3].trim();
    if (directMatch || matMatchIngredientToMaterial({ name: baseName }, m)) {
      const factor = matConvertEntryQtyTo100Factor(qty, unit, m, invIt, 0);
      if (factor > 0) return { factor, isSingle: true };
    }
  }
  if (directMatch && Array.isArray(entry.inv) && invIt) {
    const b = entry.inv.find(x => x && x.k === invIt.foodId);
    if (b && Number(b.g) > 0) return { factor: Number(b.g) / 100, isSingle: entry.inv.length === 1 };
  }
  return null;
}

function matFindRetroLogHits(m, oldPer100, newPer100, analysis, lookbackDays, todayOverride = null) {
  const days = matNormalizeLookbackDays(lookbackDays);
  const todayStr = todayOverride || (typeof getTodayStr === 'function' ? getTodayStr() : matLocalDateStr(new Date()));
  const minDateStr = matPastDateStr(days - 1, todayStr);
  const invIt = matInvItem(m);
  const directMap = new Map((analysis && analysis.directRecipes || []).map(r => [r.id, r]));
  const nestedSet = new Set((analysis && analysis.nestedSkippedRecipes || []).map(r => r.id));
  const hits = [];

  Object.keys(state.logs || {}).sort().reverse().forEach(dateStr => {
    if (dateStr < minDateStr || dateStr > todayStr) return;
    const entries = (state.logs[dateStr] && Array.isArray(state.logs[dateStr].entries)) ? state.logs[dateStr].entries : [];
    entries.forEach(entry => {
      if (!entry || !entry.id) return;
      const before = {
        kcal: matSafeNum(entry.kcal),
        p: matSafeNum(entry.p),
        c: matSafeNum(entry.c),
        f: matSafeNum(entry.f)
      };
      if (entry.recipeId) {
        if (nestedSet.has(entry.recipeId)) return;
        const rec = directMap.get(entry.recipeId);
        if (!rec) return;
        const mult = Number(entry.mult) > 0 ? Number(entry.mult) : 1;
        let after;
        const hasSlots = typeof recipeHasSlots === 'function' && recipeHasSlots(rec);
        if (hasSlots && Array.isArray(entry.invItems) && entry.invItems.length) {
          let factor = 0;
          entry.invItems.forEach(item => {
            if (matMatchIngredientToMaterial(item, m)) {
              factor += matConvertEntryQtyTo100Factor(item.grams, item.unit || 'g', m, invIt, item.unitSize);
            }
          });
          if (!(factor > 0)) return;
          after = {
            kcal: Math.max(0, before.kcal + (newPer100.kcal100 - oldPer100.kcal100) * factor),
            p: Math.max(0, before.p + (newPer100.p100 - oldPer100.p100) * factor),
            c: Math.max(0, before.c + (newPer100.c100 - oldPer100.c100) * factor),
            f: Math.max(0, before.f + (newPer100.f100 - oldPer100.f100) * factor)
          };
        } else {
          const tot = matCalcRecipeTotalsWithMaterial(rec, m, newPer100);
          after = {
            kcal: matSafeNum(tot.kcal) * mult,
            p: matSafeNum(tot.p) * mult,
            c: matSafeNum(tot.c) * mult,
            f: matSafeNum(tot.f) * mult
          };
        }
        hits.push({
          key: `${dateStr}|${entry.id}`,
          dateStr,
          entryId: entry.id,
          entryName: entry.name || rec.name,
          originType: 'recipe',
          originLabel: typeof t === 'function' ? t('mat.retroOriginRecipe', { name: rec.name }) : `Rezept: ${rec.name}`,
          before,
          after
        });
        return;
      }

      const match = matParseDirectEntryMatch(entry, m, invIt);
      if (!match || !(match.factor > 0)) return;
      const after = match.isSingle
        ? {
            kcal: newPer100.kcal100 * match.factor,
            p: newPer100.p100 * match.factor,
            c: newPer100.c100 * match.factor,
            f: newPer100.f100 * match.factor
          }
        : {
            kcal: Math.max(0, before.kcal + (newPer100.kcal100 - oldPer100.kcal100) * match.factor),
            p: Math.max(0, before.p + (newPer100.p100 - oldPer100.p100) * match.factor),
            c: Math.max(0, before.c + (newPer100.c100 - oldPer100.c100) * match.factor),
            f: Math.max(0, before.f + (newPer100.f100 - oldPer100.f100) * match.factor)
          };
      hits.push({
        key: `${dateStr}|${entry.id}`,
        dateStr,
        entryId: entry.id,
        entryName: entry.name || m.name,
        originType: 'direct',
        originLabel: typeof t === 'function' ? t('mat.retroOriginDirect') : 'Direktverzehr',
        before,
        after
      });
    });
  });

  return hits;
}

function matApplyRetroLogUpdates(hits, selectedKeysSet) {
  if (!Array.isArray(hits) || !selectedKeysSet || !selectedKeysSet.size) return 0;
  let updated = 0;
  hits.forEach(hit => {
    if (!selectedKeysSet.has(hit.key)) return;
    const dayLog = state.logs && state.logs[hit.dateStr];
    if (!dayLog || !Array.isArray(dayLog.entries)) return;
    const entry = dayLog.entries.find(e => e && e.id === hit.entryId);
    if (!entry) return;
    entry.kcal = Math.round(matSafeNum(hit.after.kcal));
    entry.p = matRoundMacro(hit.after.p);
    entry.c = matRoundMacro(hit.after.c);
    entry.f = matRoundMacro(hit.after.f);
    updated++;
  });
  return updated;
}

function matBuildRetroToast(name, info) {
  const parts = [typeof t === 'function' ? t('mat.toastSaved', { name }) : `✓ „${name}“ gespeichert`];
  if (info && info.updatedLogs > 0) parts.push(typeof t === 'function' ? t('mat.retroUpdLogs', { n: info.updatedLogs }) : `${info.updatedLogs} Verzehr${info.updatedLogs === 1 ? '' : 'e'} aktualisiert`);
  if (info && info.updatedRecipes > 0) parts.push(typeof t === 'function' ? t('mat.retroUpdRecipes', { n: info.updatedRecipes }) : `${info.updatedRecipes} Rezept${info.updatedRecipes === 1 ? '' : 'e'} neu berechnet`);
  if (info && info.skippedNested > 0) parts.push(typeof t === 'function' ? t('mat.retroSkipNested', { n: info.skippedNested }) : `${info.skippedNested} verschachtelte${info.skippedNested === 1 ? 's Rezept' : ' Rezepte'} übersprungen`);
  return parts.join(' · ');
}

function matPrepareNutritionUpdate(m, oldPer100, newPer100, src, opts = {}) {
  if (!m || m.materialType !== 'RAW') return { openedModal: false, updatedLogs: 0, updatedRecipes: 0, skippedNested: 0 };
  const cleanOld = matSanitizePer100(oldPer100);
  const cleanNew = matSanitizePer100(newPer100);
  if (!matNutrDiffers(cleanOld, cleanNew)) {
    if (typeof opts.onBeforeCommit === 'function') opts.onBeforeCommit();
    matApplyNutrition(m, cleanNew, src);
    if (typeof saveState === 'function') saveState();
    const info = { updatedLogs: 0, updatedRecipes: 0, skippedNested: 0 };
    if (typeof opts.onAfterCommit === 'function') opts.onAfterCommit(info);
    return { openedModal: false, ...info };
  }
  const analysis = matAnalyzeAffectedRecipes(m);
  const initialDays = matGetNutritionLookbackDays();
  const initialHits = matFindRetroLogHits(m, cleanOld, cleanNew, analysis, initialDays);
  if (!initialHits.length || typeof document === 'undefined') {
    if (typeof opts.onBeforeCommit === 'function') opts.onBeforeCommit();
    const updatedRecipes = matApplyNutritionToDirectRecipes(analysis.directRecipes, m, cleanNew);
    matApplyNutrition(m, cleanNew, src);
    if (typeof saveState === 'function') saveState();
    const info = { updatedLogs: 0, updatedRecipes, skippedNested: analysis.nestedSkippedRecipes.length };
    if (typeof opts.onAfterCommit === 'function') opts.onAfterCommit(info);
    else if (typeof showToast === 'function') showToast(matBuildRetroToast(m.name, info));
    return { openedModal: false, ...info };
  }
  matOpenRetroNutrModal({ m, oldPer100: cleanOld, newPer100: cleanNew, src, analysis, initialDays, opts });
  return { openedModal: true, hits: initialHits };
}

function matCloseRetroNutrModal(cancelled = true) {
  const onCancel = cancelled && matRetroModalState && matRetroModalState.opts && typeof matRetroModalState.opts.onCancel === 'function'
    ? matRetroModalState.opts.onCancel
    : null;
  const el = document.getElementById('matRetroNutrModal');
  if (el) el.remove();
  matRetroModalState = null;
  if (onCancel) onCancel();
}

function matRetroSelectedHits() {
  if (!matRetroModalState) return [];
  return matRetroModalState.hits.filter(h => !matRetroModalState.deselected.has(h.key));
}

function matRetroRenderBody() {
  const st = matRetroModalState;
  if (!st) return;
  const listEl = document.getElementById('matRetroHitList');
  const summaryEl = document.getElementById('matRetroSummary');
  const countEl = document.getElementById('matRetroSelCount');
  const toggleBtn = document.getElementById('matRetroToggleAllBtn');
  if (!listEl || !summaryEl) return;

  const hits = st.hits;
  const selected = matRetroSelectedHits();
  if (countEl) countEl.textContent = typeof t === 'function' ? t('mat.retroSelCount', { sel: selected.length, total: hits.length }) : `${selected.length} von ${hits.length} ausgewählt`;
  if (toggleBtn) toggleBtn.textContent = selected.length === hits.length && hits.length > 0 ? (typeof t === 'function' ? t('mat.retroDeselectAll') : 'Alle abwählen') : (typeof t === 'function' ? t('mat.retroSelectAll') : 'Alle anwählen');

  document.querySelectorAll('[data-retro-chip]').forEach(btn => {
    const d = Number(btn.getAttribute('data-retro-chip'));
    const active = d === st.days;
    btn.className = `px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${active ? 'bg-cyan-500 text-zinc-950 border-cyan-400' : 'bg-zinc-900 text-zinc-300 border-border hover:bg-zinc-800'}`;
  });

  if (!hits.length) {
    listEl.innerHTML = `<div class="rounded-xl bg-zinc-900/70 border border-border p-4 text-center text-xs text-zinc-400">${typeof t === 'function' ? t('mat.retroNoHits', { d: st.days }) : `Keine betroffenen Verzehre in den letzten ${st.days} Tag${st.days === 1 ? '' : 'en'}.`}</div>`;
    summaryEl.innerHTML = `<div class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('mat.retroNoneSelected', { rec: st.analysis.directRecipes.length ? t('mat.retroAndDirect') : '' }) : `Keine Verzehre ausgewählt – es werden nur der Artikelstamm${st.analysis.directRecipes.length ? ' und direkte Rezepte' : ''} gespeichert.`}</div>`;
    return;
  }

  listEl.innerHTML = hits.map(h => {
    const checked = !st.deselected.has(h.key);
    const dateLbl = typeof formatDisplayDate === 'function' ? formatDisplayDate(h.dateStr) : h.dateStr;
    return `
      <label class="flex items-start gap-2.5 p-2.5 rounded-xl bg-zinc-900/80 border ${checked ? 'border-cyan-500/40' : 'border-border opacity-60'} cursor-pointer">
        <input type="checkbox" ${checked ? 'checked' : ''} onchange="matRetroToggleHit('${invEsc(h.key)}', this.checked)"
          class="mt-0.5 rounded border-zinc-600 bg-zinc-950 text-cyan-500 focus:ring-cyan-500" />
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <span class="text-xs font-medium text-white truncate">${invEsc(h.entryName)}</span>
            <span class="text-[10px] px-1.5 py-0.5 rounded-md ${h.originType === 'recipe' ? 'bg-sky-500/15 text-sky-300' : 'bg-zinc-800 text-zinc-300'} shrink-0">${invEsc(h.originLabel)}</span>
          </div>
          <div class="text-[10px] text-zinc-400">${invEsc(dateLbl)} · <b class="text-zinc-200">${matFmtKcalVal(h.before.kcal)} → ${matFmtKcalVal(h.after.kcal)}</b> <span class="text-cyan-300">(${matFmtKcalDelta(h.before.kcal, h.after.kcal)})</span></div>
          <div class="text-[10px] text-zinc-400">P ${matFmtMacroVal(h.before.p)} → ${matFmtMacroVal(h.after.p)} (${matFmtMacroDelta(h.before.p, h.after.p)}) · KH ${matFmtMacroVal(h.before.c)} → ${matFmtMacroVal(h.after.c)} (${matFmtMacroDelta(h.before.c, h.after.c)}) · F ${matFmtMacroVal(h.before.f)} → ${matFmtMacroVal(h.after.f)} (${matFmtMacroDelta(h.before.f, h.after.f)})</div>
        </div>
      </label>`;
  }).join('');

  const sumBefore = selected.reduce((a, h) => ({ kcal: a.kcal + h.before.kcal, p: a.p + h.before.p, c: a.c + h.before.c, f: a.f + h.before.f }), { kcal: 0, p: 0, c: 0, f: 0 });
  const sumAfter = selected.reduce((a, h) => ({ kcal: a.kcal + h.after.kcal, p: a.p + h.after.p, c: a.c + h.after.c, f: a.f + h.after.f }), { kcal: 0, p: 0, c: 0, f: 0 });
  summaryEl.innerHTML = selected.length
    ? `<div class="text-[11px] font-semibold text-white">${typeof t === 'function' ? t('mat.retroSumTitle', { n: selected.length }) : `Summenvorschau (${selected.length} ausgewählte)`}</div>
       <div class="text-[11px] text-zinc-300 mt-0.5">${matFmtKcalVal(sumBefore.kcal)} → <b class="text-white">${matFmtKcalVal(sumAfter.kcal)}</b> <span class="text-cyan-300">(${matFmtKcalDelta(sumBefore.kcal, sumAfter.kcal)})</span></div>
       <div class="text-[10px] text-zinc-400 mt-0.5">P ${matFmtMacroVal(sumBefore.p)} → ${matFmtMacroVal(sumAfter.p)} (${matFmtMacroDelta(sumBefore.p, sumAfter.p)}) · KH ${matFmtMacroVal(sumBefore.c)} → ${matFmtMacroVal(sumAfter.c)} (${matFmtMacroDelta(sumBefore.c, sumAfter.c)}) · F ${matFmtMacroVal(sumBefore.f)} → ${matFmtMacroVal(sumAfter.f)} (${matFmtMacroDelta(sumBefore.f, sumAfter.f)})</div>`
    : `<div class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('mat.retroNoneSelected', { rec: st.analysis.directRecipes.length ? t('mat.retroAndDirect') : '' }) : `Keine Verzehre ausgewählt – es werden nur der Artikelstamm${st.analysis.directRecipes.length ? ' und direkte Rezepte' : ''} gespeichert.`}</div>`;
}

function matRetroSetDays(rawVal, syncInput = false) {
  const st = matRetroModalState;
  if (!st) return;
  const days = matNormalizeLookbackDays(rawVal);
  st.days = days;
  st.hits = matFindRetroLogHits(st.m, st.oldPer100, st.newPer100, st.analysis, days);
  if (syncInput) {
    const inp = document.getElementById('matRetroDaysInput');
    if (inp) inp.value = String(days);
  }
  matRetroRenderBody();
}

function matRetroToggleHit(key, checked) {
  if (!matRetroModalState) return;
  if (checked) matRetroModalState.deselected.delete(key);
  else matRetroModalState.deselected.add(key);
  matRetroRenderBody();
}

function matRetroToggleAll() {
  const st = matRetroModalState;
  if (!st) return;
  const allSelected = st.hits.length > 0 && st.hits.every(h => !st.deselected.has(h.key));
  if (allSelected) st.hits.forEach(h => st.deselected.add(h.key));
  else st.hits.forEach(h => st.deselected.delete(h.key));
  matRetroRenderBody();
}

function matRetroCommit(applyLogs) {
  const st = matRetroModalState;
  if (!st) return;
  const saveAsDefault = Boolean((document.getElementById('matRetroSaveDefault') || {}).checked);
  const selectedKeys = applyLogs ? new Set(matRetroSelectedHits().map(h => h.key)) : new Set();
  const days = matNormalizeLookbackDays(st.days);
  const { m, newPer100, src, analysis, hits, opts } = st;

  if (typeof opts.onBeforeCommit === 'function') opts.onBeforeCommit();
  const updatedRecipes = matApplyNutritionToDirectRecipes(analysis.directRecipes, m, newPer100);
  matApplyNutrition(m, newPer100, src);
  const updatedLogs = applyLogs ? matApplyRetroLogUpdates(hits, selectedKeys) : 0;
  if (saveAsDefault) {
    state.settings = state.settings || {};
    state.settings.nutritionLookbackDays = days;
  }
  if (typeof saveState === 'function') saveState();
  matCloseRetroNutrModal(false);
  const info = { updatedLogs, updatedRecipes, skippedNested: analysis.nestedSkippedRecipes.length };
  if (typeof opts.onAfterCommit === 'function') {
    opts.onAfterCommit(info);
  } else {
    if (typeof render === 'function') render();
    if (typeof showToast === 'function') showToast(matBuildRetroToast(m.name, info));
  }
}

function matOpenRetroNutrModal({ m, oldPer100, newPer100, src, analysis, initialDays, opts }) {
  matCloseRetroNutrModal();
  const days = matNormalizeLookbackDays(initialDays);
  const hits = matFindRetroLogHits(m, oldPer100, newPer100, analysis, days);
  matRetroModalState = { m, oldPer100, newPer100, src, analysis, days, hits, deselected: new Set(), opts: opts || {} };

  const nestedNames = analysis.nestedSkippedRecipes.slice(0, 3).map(r => r.name).join(', ');
  const nestedNote = analysis.nestedSkippedRecipes.length
    ? `<div class="rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-3 py-2 text-[11px] text-cyan-200">${typeof t === 'function' ? t('mat.retroNestedNote', { n: analysis.nestedSkippedRecipes.length, names: invEsc(nestedNames) + (analysis.nestedSkippedRecipes.length > 3 ? ' …' : '') }) : `Hinweis: ${analysis.nestedSkippedRecipes.length} verschachtelte${analysis.nestedSkippedRecipes.length === 1 ? 's Rezept' : ' Rezepte'} (${invEsc(nestedNames)}${analysis.nestedSkippedRecipes.length > 3 ? ' …' : ''}) wird nicht automatisch neu berechnet.`}</div>`
    : '';
  const directNote = analysis.directRecipes.length
    ? `<div class="text-[11px] text-sky-300">${typeof t === 'function' ? t('mat.retroDirectNote', { n: analysis.directRecipes.length }) : `${analysis.directRecipes.length} direkt betroffene${analysis.directRecipes.length === 1 ? 's Rezept wird' : ' Rezepte werden'} mit aktualisiert.`}</div>`
    : '';

  const overlay = document.createElement('div');
  overlay.id = 'matRetroNutrModal';
  overlay.className = 'fixed inset-0 z-[10075] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4';
  overlay.innerHTML = `
    <div class="w-full max-w-lg bg-card border border-border rounded-3xl p-5 shadow-2xl space-y-3.5 max-h-[90vh] flex flex-col">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-white">${typeof t === 'function' ? t('mat.retroTitle') : 'Rückwirkende Nährwert-Korrektur'}</h3>
          <p class="text-[11px] text-zinc-400 truncate">${invEsc(m.name)} · ${matFmtKcalVal(oldPer100.kcal100)} → ${matFmtKcalVal(newPer100.kcal100)} / 100 ${m.baseUnit === 'ml' ? 'ml' : 'g'}</p>
        </div>
        <button type="button" onclick="matCloseRetroNutrModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${directNote}
      ${nestedNote}
      <div class="rounded-2xl bg-zinc-900/70 border border-border p-3 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <label class="text-[11px] text-zinc-300 flex items-center gap-2">
            <span>${typeof t === 'function' ? t('mat.retroWindow') : 'Rückwirkungsfenster (Tage):'}</span>
            <input id="matRetroDaysInput" type="number" min="1" max="365" value="${days}"
              oninput="matRetroSetDays(this.value, false)" onblur="matRetroSetDays(this.value, true)"
              class="w-16 px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-white text-center focus:outline-none focus:border-cyan-500" />
          </label>
          <div class="flex gap-1">${MAT_NUTR_LOOKBACK_CHIPS.map(d => `<button type="button" data-retro-chip="${d}" onclick="matRetroSetDays(${d}, true)">${typeof t === 'function' ? t('mat.dayShort', { d }) : `${d}T`}</button>`).join('')}</div>
        </div>
        <label class="flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer">
          <input id="matRetroSaveDefault" type="checkbox" class="rounded border-zinc-600 bg-zinc-950 text-cyan-500 focus:ring-cyan-500" />
          <span>${typeof t === 'function' ? t('mat.retroSaveDefault') : 'Als neuen Standard speichern'}</span>
        </label>
      </div>
      <div class="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
        <span id="matRetroSelCount"></span>
        <button id="matRetroToggleAllBtn" type="button" onclick="matRetroToggleAll()" class="text-cyan-300 hover:text-cyan-200 font-medium"></button>
      </div>
      <div id="matRetroHitList" class="overflow-y-auto space-y-2 pr-1 flex-1 min-h-[120px] max-h-[38vh]"></div>
      <div id="matRetroSummary" class="rounded-2xl bg-zinc-900/90 border border-border p-3"></div>
      <div class="flex flex-wrap gap-2 pt-1">
        <button type="button" onclick="matRetroCommit(true)" class="flex-1 py-2.5 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs">${typeof t === 'function' ? t('mat.retroBtnApply') : 'Auswahl aktualisieren'}</button>
        <button type="button" onclick="matRetroCommit(false)" class="py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-xs">${typeof t === 'function' ? t('mat.retroBtnOnlyItem') : 'Nur Artikel speichern'}</button>
        <button type="button" onclick="matCloseRetroNutrModal()" class="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 text-xs">${typeof t === 'function' ? t('mat.btnCancel') : 'Abbrechen'}</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  matRetroRenderBody();
}

document.addEventListener('DOMContentLoaded', () => {
  matMigrateIfNeeded().finally(() => {
    try { matBackfillBarcodes(); matSyncRecipesAndSave(); } catch (e) { console.warn(e); }
    setTimeout(() => { try { matNutrFillRun(true); } catch (e) {} }, 3500);
  });
});
