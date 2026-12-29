// =====================================================================
// article-tiers.js – 3-Ebenen-Architektur für Stammdaten (Global / Hybrid / Privat)
//
//   Ebene 1 – Global (user_id === null, isGlobal === true):
//     Verifizierte EAN/GTIN-Katalogartikel, Einheiten, Kategorien, CO₂-Faktoren.
//     Für reguläre Nutzer strikt lesend (SELECT). Änderungen sind clientseitig
//     blockiert und werden automatisch in Ebene 2 (user_article_settings) umgeleitet.
//
//   Ebene 2 – Hybrid (user_id = auth.uid() + optional global_article_id):
//     * state.userArticleSettings[globalArticleId] ↔ public.user_article_settings
//       (Alias-Name, Standard-Portionsgröße, letzter Kaufpreis, bevorzugter Laden,
//        Mindestbestand, persönliche Kategorie-Zuordnung, Notizen).
//     * Private/unveröffentlichte Artikel (isGlobal === false).
//
//   Ebene 3 – Strikt privat (Bestände, Belege, Logs, Health, Settings/API-Keys).
//
// Offline-first & abwärtskompatibel mit localStorage (fuel_and_flow_v4) und DemoStorage.
// =====================================================================
(function (root) {
  'use strict';

  const TIER_ALLOWED_OVERRIDE_KEYS = [
    'aliasName',
    'defaultPortionG',
    'lastPurchasePrice',
    'preferredStore',
    'minStock',
    'personalCategory',
    'customUnitLabel',
    'customUnitWeightG',
    'notes'
  ];

  function tierEnsureState(st) {
    const target = st || (typeof state !== 'undefined' ? state : null);
    if (!target || typeof target !== 'object') return {};
    if (!target.userArticleSettings || typeof target.userArticleSettings !== 'object' || Array.isArray(target.userArticleSettings)) {
      target.userArticleSettings = {};
    }
    return target.userArticleSettings;
  }

  function tierIsGlobalArticle(m) {
    if (!m || typeof m !== 'object') return false;
    return m.isGlobal === true || m.is_global === true || m.scope === 'global';
  }

  function tierCanMutateArticle(m) {
    return !tierIsGlobalArticle(m);
  }

  function tierCurrentUserId() {
    if (typeof emberAuthGetUserId === 'function') {
      const uid = emberAuthGetUserId();
      if (uid) return String(uid);
    }
    if (typeof DemoStorage !== 'undefined' && typeof DemoStorage.isActive === 'function' && DemoStorage.isActive()) {
      return 'demo-user-1';
    }
    return '';
  }

  function tierSupabaseCfg() {
    if (typeof getSyncConfig === 'function') {
      const c = getSyncConfig();
      if (c && c.url && c.anonKey) {
        return { url: String(c.url).replace(/\/$/, ''), anonKey: String(c.anonKey), syncKey: String(c.syncKey || '') };
      }
    }
    return null;
  }

  function tierBuildHeaders(cfg, extra) {
    const headers = {
      apikey: cfg.anonKey,
      'Content-Type': 'application/json',
      ...(extra || {})
    };
    const token = (typeof emberAuthGetAccessToken === 'function') ? emberAuthGetAccessToken() : '';
    if (token) headers.Authorization = `Bearer ${token}`;
    else headers.Authorization = `Bearer ${cfg.anonKey}`;
    return headers;
  }

  function tierNormOverride(raw, globalArticleId) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const numOrNull = v => {
      if (v === null || v === undefined || v === '') return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };
    const strOrNull = v => {
      if (v === null || v === undefined) return null;
      const s = String(v).trim();
      return s ? s : null;
    };
    return {
      globalArticleId: String(globalArticleId || src.globalArticleId || src.global_article_id || ''),
      aliasName: strOrNull(src.aliasName ?? src.alias_name),
      defaultPortionG: numOrNull(src.defaultPortionG ?? src.default_portion_g),
      lastPurchasePrice: numOrNull(src.lastPurchasePrice ?? src.last_purchase_price),
      preferredStore: strOrNull(src.preferredStore ?? src.preferred_store),
      minStock: numOrNull(src.minStock ?? src.min_stock),
      personalCategory: strOrNull(src.personalCategory ?? src.personal_category),
      customUnitLabel: strOrNull(src.customUnitLabel ?? src.custom_unit_label),
      customUnitWeightG: numOrNull(src.customUnitWeightG ?? src.custom_unit_weight_g),
      notes: strOrNull(src.notes),
      updatedAt: String(src.updatedAt || src.updated_at || new Date().toISOString())
    };
  }

  function tierOverrideToDbRow(override, userId, syncKey) {
    const o = tierNormOverride(override, override && override.globalArticleId);
    return {
      user_id: userId,
      ...(syncKey ? { sync_key: syncKey } : {}),
      global_article_id: o.globalArticleId,
      alias_name: o.aliasName,
      default_portion_g: o.defaultPortionG,
      last_purchase_price: o.lastPurchasePrice,
      preferred_store: o.preferredStore,
      min_stock: o.minStock,
      personal_category: o.personalCategory,
      custom_unit_label: o.customUnitLabel,
      custom_unit_weight_g: o.customUnitWeightG,
      notes: o.notes,
      updated_at: o.updatedAt
    };
  }

  // Ebene-1-Basisdaten + optionale Ebene-2-Overrides null-sicher zusammenführen.
  // Verändert niemals das übergebene baseArticle-Objekt!
  function tierMergeArticle(baseArticle, override) {
    if (!baseArticle || typeof baseArticle !== 'object') return null;
    const base = { ...baseArticle };
    const globalId = String(base.globalArticleId || base.global_article_id || (tierIsGlobalArticle(base) ? base.id : '') || '');
    const map = tierEnsureState();
    const ovRaw = override !== undefined ? override : (globalId ? map[globalId] : null);
    if (!ovRaw || typeof ovRaw !== 'object') {
      return {
        ...base,
        globalName: base.name || '',
        hasUserOverride: false
      };
    }
    const ov = tierNormOverride(ovRaw, globalId);
    const merged = {
      ...base,
      globalName: base.name || '',
      hasUserOverride: true,
      userArticleSettings: ov
    };
    if (ov.aliasName !== null) merged.name = ov.aliasName;
    if (ov.personalCategory !== null) merged.category = ov.personalCategory;
    if (ov.defaultPortionG !== null) merged.defaultPortionG = ov.defaultPortionG;
    if (ov.lastPurchasePrice !== null) merged.lastPurchasePrice = ov.lastPurchasePrice;
    if (ov.preferredStore !== null) merged.preferredStore = ov.preferredStore;
    if (ov.minStock !== null) merged.minStock = ov.minStock;
    if (ov.customUnitLabel !== null) merged.unitLabel = ov.customUnitLabel;
    if (ov.customUnitWeightG !== null) merged.unit_weight_g = ov.customUnitWeightG;
    if (ov.notes !== null) merged.notes = ov.notes;
    return merged;
  }

  // Wandelt eine Supabase-Zeile aus public.materials (user_id IS NULL, is_global = true) in das Client-Format um.
  function tierMapGlobalRow(row) {
    if (!row || !row.id) return null;
    return {
      id: String(row.id),
      globalArticleId: String(row.id),
      userId: null,
      isGlobal: true,
      scope: 'global',
      isPublic: true,
      verificationStatus: String(row.verification_status || 'verified'),
      key: row.key || null,
      name: String(row.name || 'Artikel'),
      brand: row.brand ? String(row.brand).trim() : null,
      materialType: row.material_type === 'RECIPE' ? 'RECIPE' : 'RAW',
      baseUnit: row.base_unit === 'ml' ? 'ml' : (row.base_unit || 'g'),
      yieldQuantity: Number(row.yield_quantity) || 100,
      macrosPerYield: {
        kcal: Number(row.kcal_per_yield) || 0,
        protein: Number(row.protein_per_yield) || 0,
        carbs: Number(row.carbs_per_yield) || 0,
        fat: Number(row.fat_per_yield) || 0
      },
      barcode: row.barcode ? String(row.barcode).trim() : null,
      category: row.category ? String(row.category).trim() : null,
      imageUrl: row.image_url ? String(row.image_url).trim() : null,
      co2KgPerUnit: row.co2_kg_per_unit != null ? Number(row.co2_kg_per_unit) : null,
      co2Unit: row.co2_unit || null,
      co2Source: row.co2_source || null,
      co2Year: row.co2_year != null ? Number(row.co2_year) : null,
      unit_weight_g: Number(row.unit_weight_g) > 0 ? Number(row.unit_weight_g) : undefined,
      unit_volume_ml: Number(row.unit_volume_ml) > 0 ? Number(row.unit_volume_ml) : undefined,
      unitLabel: row.unit_label ? String(row.unit_label) : undefined,
      createdAt: row.created_at || null,
      updatedAt: row.updated_at || null
    };
  }

  // Globale Artikel per Barcode suchen (lesend, funktioniert auch im Sandbox-Modus)
  async function tierLookupGlobalByBarcode(rawEan) {
    const clean = typeof matEanClean === 'function' ? matEanClean(rawEan) : String(rawEan || '').replace(/\D/g, '');
    if (!clean) return null;
    if (typeof isAppOffline === 'function' && isAppOffline()) return null;
    const cfg = tierSupabaseCfg();
    if (!cfg) return null;
    const vars = typeof matEanVariants === 'function' ? matEanVariants(clean) : [clean];
    const inList = `(${vars.map(v => encodeURIComponent(v)).join(',')})`;
    const url = `${cfg.url}/rest/v1/materials?user_id=is.null&is_global=eq.true&deleted_at=is.null&barcode=in.${inList}&limit=1`;
    try {
      const res = await fetch(url, { method: 'GET', headers: tierBuildHeaders(cfg) });
      if (!res.ok) return null;
      const rows = await res.json().catch(() => []);
      const row = Array.isArray(rows) ? rows[0] : null;
      if (!row || !row.id) return null;
      const base = tierMapGlobalRow(row);
      return tierMergeArticle(base);
    } catch (e) {
      return null;
    }
  }

  // Alle globalen Artikel (lesend) laden und optional mit user_article_settings mergen
  async function tierFetchGlobalArticles({ limit = 200 } = {}) {
    if (typeof isAppOffline === 'function' && isAppOffline()) return [];
    const cfg = tierSupabaseCfg();
    if (!cfg) return [];
    const url = `${cfg.url}/rest/v1/materials?user_id=is.null&is_global=eq.true&deleted_at=is.null&limit=${Math.max(1, Math.min(1000, Number(limit) || 200))}`;
    try {
      const res = await fetch(url, { method: 'GET', headers: tierBuildHeaders(cfg) });
      if (!res.ok) return [];
      const rows = await res.json().catch(() => []);
      if (!Array.isArray(rows)) return [];
      return rows.map(tierMapGlobalRow).filter(Boolean).map(a => tierMergeArticle(a));
    } catch (e) {
      return [];
    }
  }

  // Persönliche Artikel-Overrides (Ebene 2) speichern – NIEMALS in die globale Zeile!
  async function tierSaveArticleOverride(globalArticleId, patch) {
    const gid = String(globalArticleId || '').trim();
    if (!gid) return { ok: false, reason: 'missing_global_article_id' };
    const map = tierEnsureState();
    const prev = map[gid] ? tierNormOverride(map[gid], gid) : tierNormOverride({}, gid);
    const filtered = {};
    TIER_ALLOWED_OVERRIDE_KEYS.forEach(k => {
      if (patch && Object.prototype.hasOwnProperty.call(patch, k)) filtered[k] = patch[k];
    });
    const next = tierNormOverride({ ...prev, ...filtered, globalArticleId: gid, updatedAt: new Date().toISOString() }, gid);
    map[gid] = next;
    if (typeof saveState === 'function') saveState();

    const cfg = tierSupabaseCfg();
    const uid = tierCurrentUserId();
    if (!cfg || !uid || (typeof isAppOffline === 'function' && isAppOffline())) {
      return { ok: true, mode: 'local', override: next };
    }
    try {
      const row = tierOverrideToDbRow(next, uid, cfg.syncKey);
      const res = await fetch(`${cfg.url}/rest/v1/user_article_settings?on_conflict=user_id,global_article_id`, {
        method: 'POST',
        headers: tierBuildHeaders(cfg, { Prefer: 'resolution=merge-duplicates,return=representation' }),
        body: JSON.stringify(row)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { ok: false, mode: 'local_only', override: next, status: res.status, error: err.message || `HTTP ${res.status}` };
      }
      const data = await res.json().catch(() => null);
      return { ok: true, mode: 'remote', override: next, row: Array.isArray(data) ? data[0] : data };
    } catch (e) {
      return { ok: true, mode: 'local_queued', override: next, error: String(e && e.message || e) };
    }
  }

  // Persönliche Artikel-Overrides aus Supabase laden und defensiv in state.userArticleSettings mergen
  async function tierLoadUserArticleSettings() {
    const cfg = tierSupabaseCfg();
    const uid = tierCurrentUserId();
    if (!cfg || !uid || (typeof isAppOffline === 'function' && isAppOffline())) return tierEnsureState();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/user_article_settings?user_id=eq.${encodeURIComponent(uid)}`, {
        method: 'GET',
        headers: tierBuildHeaders(cfg)
      });
      if (!res.ok) return tierEnsureState();
      const rows = await res.json().catch(() => []);
      if (!Array.isArray(rows)) return tierEnsureState();
      const map = tierEnsureState();
      rows.forEach(r => {
        if (!r || !r.global_article_id) return;
        const gid = String(r.global_article_id);
        const norm = tierNormOverride(r, gid);
        const cur = map[gid];
        const curTs = cur && cur.updatedAt ? Date.parse(cur.updatedAt) : 0;
        const newTs = norm.updatedAt ? Date.parse(norm.updatedAt) : 0;
        if (!cur || newTs >= curTs) map[gid] = norm;
      });
      if (typeof saveState === 'function') saveState();
      return map;
    } catch (e) {
      return tierEnsureState();
    }
  }

  // Kontrollierter Schreibfluss für unbekannte Barcodes:
  // Schlägt einen neuen globalen Artikel als 'unverified' per abgesicherter RPC vor,
  // ohne jemals einen bestehenden globalen Eintrag zu überschreiben.
  async function tierProposeGlobalArticle(draft) {
    const d = draft || {};
    const cfg = tierSupabaseCfg();
    const uid = tierCurrentUserId();
    if (!cfg || !uid || (typeof isAppOffline === 'function' && isAppOffline())) {
      return { ok: false, reason: 'offline_or_unauthenticated' };
    }
    const ean = String(d.barcode || d.ean || '').replace(/\D/g, '');
    const name = String(d.name || '').trim();
    if (!ean || !name) return { ok: false, reason: 'invalid_input' };
    try {
      const res = await fetch(`${cfg.url}/rest/v1/rpc/propose_global_article`, {
        method: 'POST',
        headers: tierBuildHeaders(cfg),
        body: JSON.stringify({
          p_barcode: ean,
          p_name: name,
          p_brand: d.brand || null,
          p_base_unit: d.unit === 'ml' ? 'ml' : 'g',
          p_kcal_100: d.kcal100 != null ? Number(d.kcal100) : null,
          p_protein_100: d.p100 != null ? Number(d.p100) : null,
          p_carbs_100: d.c100 != null ? Number(d.c100) : null,
          p_fat_100: d.f100 != null ? Number(d.f100) : null,
          p_category: d.category || null,
          p_image_url: d.imageUrl || null
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, status: res.status, error: json.message || `HTTP ${res.status}` };
      return { ok: true, result: json };
    } catch (e) {
      return { ok: false, error: String(e && e.message || e) };
    }
  }

  // Universeller Merge für MergeCloudStates (LWW je globalArticleId)
  function tierMergeSettingsMaps(primaryMap, secondaryMap) {
    const out = {};
    const apply = (src) => {
      if (!src || typeof src !== 'object') return;
      Object.entries(src).forEach(([gid, raw]) => {
        if (!gid || !raw || typeof raw !== 'object') return;
        const norm = tierNormOverride(raw, gid);
        const prev = out[gid];
        const prevTs = prev && prev.updatedAt ? Date.parse(prev.updatedAt) : 0;
        const nextTs = norm.updatedAt ? Date.parse(norm.updatedAt) : 0;
        if (!prev || nextTs >= prevTs) out[gid] = norm;
      });
    };
    apply(secondaryMap);
    apply(primaryMap);
    return out;
  }

  root.tierEnsureState = tierEnsureState;
  root.tierIsGlobalArticle = tierIsGlobalArticle;
  root.tierCanMutateArticle = tierCanMutateArticle;
  root.tierMergeArticle = tierMergeArticle;
  root.tierMapGlobalRow = tierMapGlobalRow;
  root.tierLookupGlobalByBarcode = tierLookupGlobalByBarcode;
  root.tierFetchGlobalArticles = tierFetchGlobalArticles;
  root.tierSaveArticleOverride = tierSaveArticleOverride;
  root.tierLoadUserArticleSettings = tierLoadUserArticleSettings;
  root.tierProposeGlobalArticle = tierProposeGlobalArticle;
  root.tierMergeSettingsMaps = tierMergeSettingsMaps;
  root.tierNormOverride = tierNormOverride;
})(typeof window !== 'undefined' ? window : globalThis);
