// =====================================================================
// DemoStorage: Isolierter Sandbox-Modus (BL-18)
//  - Aktiv bei ?demo=1 in der URL oder sessionStorage.is_demo === '1'
//  - Isoliert localStorage-Schlüssel von Ember vollständig (keine Änderung an Produktivdaten)
//  - Fängt alle Supabase-Abfragen (REST, Auth, RPC) lokal ab
//  - Lädt versionierte demo-seed.json mit relativer daysAgo-Datierung
//  - Synchronisiert Demo-Belege/CO2e per localStorage Richtung Stash (stash_demo_sync_v1)
//  - Steuert das Top-Sandbox-Banner (Reset, Seed-JSON-Export, Exit)
// =====================================================================
(function (root) {
  'use strict';

  const DEMO_SESSION_KEY = 'is_demo';
  const DEMO_LS_PREFIX = 'ember_demo_ls__';
  const DEMO_DB_KEY = 'ember_demo_db_v1';
  const DEMO_META_KEY = 'ember_demo_meta_v1';
  const STASH_SYNC_KEY = 'stash_demo_sync_v1';
  const SEED_URL = './demo-seed.json';

  const DEFAULT_TABLES = () => ({
    fuel_sync: [],
    item_categories: [],
    materials: [],
    material_eans: [],
    user_article_settings: [],
    recipes: [],
    bom_items: [],
    material_documents: [],
    material_document_items: [],
    emission_factors: [],
    equipment_categories: [],
    exercise_catalog: [],
    fin_assets: [],
    fin_cost_objects: [],
    fin_accounts: [],
    carbon_ledger: [],
    receipt_headers: [],
    receipt_splits: [],
    fin_documents: [],
    waste_ledger: [],
    medication_logs: [],
    habit_inventory_audit: [],
    daily_health_metrics: [],
    timeline_visits: []
  });

  // Originale Storage-Methoden vor einer eventuellen Isolation sichern
  const origStorage = (typeof Storage !== 'undefined') ? {
    getItem: Storage.prototype.getItem,
    setItem: Storage.prototype.setItem,
    removeItem: Storage.prototype.removeItem
  } : null;

  const origFetch = (typeof window !== 'undefined' && typeof window.fetch === 'function')
    ? window.fetch.bind(window)
    : (typeof fetch === 'function' ? fetch : null);

  function lsGetRaw(key) {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      return origStorage ? origStorage.getItem.call(window.localStorage, key) : window.localStorage.getItem(key);
    } catch (e) { return null; }
  }

  function lsSetRaw(key, val) {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      if (origStorage) origStorage.setItem.call(window.localStorage, key, val);
      else window.localStorage.setItem(key, val);
    } catch (e) {}
  }

  function lsRemoveRaw(key) {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      if (origStorage) origStorage.removeItem.call(window.localStorage, key);
      else window.localStorage.removeItem(key);
    } catch (e) {}
  }

  function formatDateLocal(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function dateDaysAgo(daysAgo, baseDate = new Date()) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
    d.setDate(d.getDate() - (Number(daysAgo) || 0));
    return formatDateLocal(d);
  }

  function diffDaysFromToday(dateStr, baseDate = new Date()) {
    const m = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return 0;
    const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const today = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
    return Math.round((today.getTime() - target.getTime()) / 86400000);
  }

  // Rekursive Materialisierung: daysAgo-Marker -> konkrete YYYY-MM-DD-Daten
  function materializeDates(node, baseDate = new Date()) {
    if (Array.isArray(node)) {
      return node.map(item => materializeDates(item, baseDate));
    }
    if (!node || typeof node !== 'object') return node;

    if (Object.prototype.hasOwnProperty.call(node, '__daysAgo') && Object.keys(node).length === 1) {
      return dateDaysAgo(node.__daysAgo, baseDate);
    }
    if (Object.prototype.hasOwnProperty.call(node, '__daysAgoIso')) {
      const ds = dateDaysAgo(node.__daysAgoIso, baseDate);
      const t = String(node.time || '12:00:00');
      return `${ds}T${t}.000Z`;
    }

    const out = {};
    for (const [k, v] of Object.entries(node)) {
      let targetKey = k;
      const km = k.match(/^daysAgo:(-?\d+)$/);
      if (km) {
        targetKey = dateDaysAgo(Number(km[1]), baseDate);
      }
      out[targetKey] = materializeDates(v, baseDate);
    }
    return out;
  }

  // Rekursive Rückrechnung: konkrete Daten -> relative daysAgo-Marker für Seed-Export
  const DATE_KEY_PARENT_HINTS = new Set(['logs', 'healthMetrics', 'timelineVisits', 'mobilityCo2', 'days']);
  function relativizeDates(node, baseDate = new Date(), parentKey = '') {
    if (Array.isArray(node)) {
      return node.map(item => relativizeDates(item, baseDate, parentKey));
    }
    if (typeof node === 'string') {
      if (/^\d{4}-\d{2}-\d{2}$/.test(node)) {
        return { __daysAgo: diffDaysFromToday(node, baseDate) };
      }
      const isoMatch = node.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})/);
      if (isoMatch) {
        return { __daysAgoIso: diffDaysFromToday(isoMatch[1], baseDate), time: isoMatch[2] };
      }
      return node;
    }
    if (!node || typeof node !== 'object') return node;

    const out = {};
    for (const [k, v] of Object.entries(node)) {
      // Interne Sync-Metadaten nicht als Seed-Datum festschreiben
      if (k === '_updatedAt' || k === '_deletedIds') continue;
      let targetKey = k;
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && (DATE_KEY_PARENT_HINTS.has(parentKey) || k.length === 10)) {
        targetKey = `daysAgo:${diffDaysFromToday(k, baseDate)}`;
      }
      out[targetKey] = relativizeDates(v, baseDate, k);
    }
    return out;
  }

  function isDemoRequested() {
    try {
      if (typeof window === 'undefined') return false;
      const params = new URLSearchParams(window.location.search || '');
      if (params.get('demo') === '1') {
        try { window.sessionStorage.setItem(DEMO_SESSION_KEY, '1'); } catch (e) {}
        return true;
      }
      return window.sessionStorage && window.sessionStorage.getItem(DEMO_SESSION_KEY) === '1';
    } catch (e) { return false; }
  }

  function isPassThroughKey(key) {
    return typeof key === 'string' && (key.startsWith('ember_demo_') || key.startsWith('stash_demo_'));
  }

  function installLocalStorageIsolation() {
    if (!origStorage || typeof window === 'undefined' || !window.localStorage) return;
    if (window.__emberDemoLsPatched) return;
    window.__emberDemoLsPatched = true;

    Storage.prototype.getItem = function (key) {
      if (this === window.localStorage && DemoStorage.isActive() && !isPassThroughKey(key)) {
        return origStorage.getItem.call(this, DEMO_LS_PREFIX + key);
      }
      return origStorage.getItem.call(this, key);
    };

    Storage.prototype.setItem = function (key, value) {
      if (this === window.localStorage && DemoStorage.isActive() && !isPassThroughKey(key)) {
        return origStorage.setItem.call(this, DEMO_LS_PREFIX + key, value);
      }
      return origStorage.setItem.call(this, key, value);
    };

    Storage.prototype.removeItem = function (key) {
      if (this === window.localStorage && DemoStorage.isActive() && !isPassThroughKey(key)) {
        return origStorage.removeItem.call(this, DEMO_LS_PREFIX + key);
      }
      return origStorage.removeItem.call(this, key);
    };
  }

  function isSupabaseUrl(urlStr) {
    const s = String(urlStr || '');
    return s.includes('supabase.co') || s.includes('demo-sandbox.local') || s.includes('/rest/v1/') || s.includes('/auth/v1/');
  }

  // PostgREST-Query-Filter auswerten (eq, in, gte, lte, order, limit)
  function applyPostgrestQuery(rows, searchParams) {
    let list = Array.isArray(rows) ? rows.map(r => ({ ...r })) : [];

    for (const [key, val] of searchParams.entries()) {
      if (key === 'select' || key === 'on_conflict' || key === 'order' || key === 'limit' || key === 'offset') continue;
      if (val === 'is.null') {
        list = list.filter(r => r[key] === null || r[key] === undefined);
      } else if (val === 'not.is.null' || val === 'is.not.null') {
        list = list.filter(r => r[key] !== null && r[key] !== undefined);
      } else if (val.startsWith('eq.')) {
        const expected = val.slice(3);
        list = list.filter(r => String(r[key]) === expected);
      } else if (val.startsWith('neq.')) {
        const expected = val.slice(4);
        list = list.filter(r => String(r[key]) !== expected);
      } else if (val.startsWith('gte.')) {
        const minVal = val.slice(4);
        list = list.filter(r => String(r[key] || '') >= minVal);
      } else if (val.startsWith('lte.')) {
        const maxVal = val.slice(4);
        list = list.filter(r => String(r[key] || '') <= maxVal);
      } else if (val.startsWith('in.(') && val.endsWith(')')) {
        const inner = val.slice(4, -1);
        const set = new Set(inner.split(',').map(s => s.trim().replace(/^"|"$/g, '')));
        list = list.filter(r => set.has(String(r[key])));
      }
    }

    const orderParam = searchParams.get('order');
    if (orderParam) {
      const [col, dir] = orderParam.split('.');
      const desc = dir === 'desc';
      list.sort((a, b) => {
        const av = a[col] == null ? '' : String(a[col]);
        const bv = b[col] == null ? '' : String(b[col]);
        return desc ? bv.localeCompare(av) : av.localeCompare(bv);
      });
    }

    const limitParam = Number(searchParams.get('limit'));
    if (Number.isFinite(limitParam) && limitParam > 0) {
      list = list.slice(0, limitParam);
    }

    return list;
  }

  function makeJsonResponse(data, status = 200) {
    if (status === 204 || data === null) {
      if (typeof Response === 'function') {
        return new Response(null, { status });
      }
      return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => null,
        text: async () => '',
        clone: function () { return this; }
      };
    }
    const body = JSON.stringify(data);
    if (typeof Response === 'function') {
      return new Response(body, {
        status,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => data,
      text: async () => body,
      clone: function () { return this; }
    };
  }

  const DemoStorage = {
    _active: false,
    _seedCache: null,
    _seedVersion: 1,
    _db: { tables: DEFAULT_TABLES() },

    isActive() {
      return this._active;
    },

    getSeedVersion() {
      return this._seedVersion || 1;
    },

    _loadDbFromStorage() {
      try {
        const raw = lsGetRaw(DEMO_DB_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.tables) {
            this._db = { tables: { ...DEFAULT_TABLES(), ...parsed.tables } };
            return true;
          }
        }
      } catch (e) {}
      return false;
    },

    _saveDbToStorage() {
      lsSetRaw(DEMO_DB_KEY, JSON.stringify(this._db));
      this.syncToStash();
    },

    _loadMeta() {
      try {
        const m = JSON.parse(lsGetRaw(DEMO_META_KEY) || 'null');
        if (m && m.seedVersion) this._seedVersion = Number(m.seedVersion) || 1;
        return m;
      } catch (e) { return null; }
    },

    _saveMeta(meta) {
      if (meta && meta.seedVersion) this._seedVersion = Number(meta.seedVersion) || 1;
      lsSetRaw(DEMO_META_KEY, JSON.stringify({
        seedVersion: this._seedVersion,
        loadedAt: new Date().toISOString()
      }));
    },

    // Stellt sicher, dass Demo-Sync-Config & Demo-Finance-Session gesetzt sind
    _seedDemoAuthAndConfig() {
      lsSetRaw(DEMO_LS_PREFIX + 'fuel_and_flow_sync_cfg', JSON.stringify({
        url: 'https://demo-sandbox.local',
        anonKey: 'demo-anon-key',
        syncKey: 'demo-sandbox'
      }));
      lsSetRaw(DEMO_LS_PREFIX + 'fuel_flow_fin_session', JSON.stringify({
        access_token: 'demo-sandbox-token',
        refresh_token: 'demo-sandbox-refresh',
        expires_at: 9999999999,
        email: 'demo@ember-sandbox.local'
      }));
    },

    // Synchronisiert relevante Demo-Tabellen in Richtung Stash per localStorage
    syncToStash() {
      if (!this._active) return null;
      const t = (this._db && this._db.tables) || DEFAULT_TABLES();
      const payload = {
        source: 'ember',
        isDemo: true,
        seedVersion: this._seedVersion || 1,
        updatedAt: new Date().toISOString(),
        tables: {
          carbon_ledger: t.carbon_ledger || [],
          emission_factors: t.emission_factors || [],
          fin_cost_objects: t.fin_cost_objects || [],
          fin_accounts: t.fin_accounts || [],
          receipt_headers: t.receipt_headers || [],
          receipt_splits: t.receipt_splits || [],
          fin_documents: t.fin_documents || [],
          waste_ledger: t.waste_ledger || []
        }
      };
      lsSetRaw(STASH_SYNC_KEY, JSON.stringify(payload));
      try {
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
          window.dispatchEvent(new CustomEvent('ember-demo-stash-sync', { detail: payload }));
        }
      } catch (e) {}
      return payload;
    },

    // Lädt und materialisiert einen Seed (aus Objekt oder via fetch('./demo-seed.json'))
    async loadSeed(seedObj = null, baseDate = new Date()) {
      let rawSeed = seedObj;
      if (!rawSeed) {
        if (this._seedCache) {
          rawSeed = this._seedCache;
        } else if (origFetch) {
          const res = await origFetch(SEED_URL, { cache: 'no-store' });
          if (!res.ok) throw new Error(typeof t === 'function' ? t('demo.seedLoadErr', { status: res.status }) : `Demo-Seed konnte nicht geladen werden (HTTP ${res.status})`);
          rawSeed = await res.json();
          this._seedCache = rawSeed;
        }
      } else {
        this._seedCache = rawSeed;
      }
      if (!rawSeed || typeof rawSeed !== 'object') throw new Error(typeof t === 'function' ? t('demo.seedInvalid') : 'Ungültige Demo-Seed-Struktur.');

      const version = Math.max(1, Math.round(Number(rawSeed.seedVersion) || 1));
      const materializedState = materializeDates(rawSeed.state || {}, baseDate);
      const materializedTables = materializeDates(rawSeed.tables || {}, baseDate);

      this._seedVersion = version;
      this._saveMeta({ seedVersion: version });
      this._seedDemoAuthAndConfig();

      this._db = { tables: { ...DEFAULT_TABLES(), ...materializedTables } };
      this._db.tables.fuel_sync = [{
        sync_key: 'demo-sandbox',
        payload: materializedState,
        updated_at: new Date().toISOString()
      }];

      lsSetRaw(DEMO_LS_PREFIX + 'fuel_and_flow_v4', JSON.stringify(materializedState));
      this._saveDbToStorage();
      return { state: materializedState, tables: this._db.tables, seedVersion: version };
    },

    // Wendet den geladenen Demo-State auf die laufende Ember-App an
    applyToApp(materializedState) {
      if (typeof state !== 'undefined' && materializedState && typeof materializedState === 'object') {
        Object.keys(state).forEach(k => { delete state[k]; });
        Object.assign(state, materializedState);
        if (typeof normalizeLoadedState === 'function') normalizeLoadedState(state);
        if (typeof normalizeInventoryState === 'function') normalizeInventoryState(state);
        if (typeof matSyncRecipes === 'function') { try { matSyncRecipes(); } catch (e) {} }
        if (typeof matSyncStock === 'function') { try { matSyncStock(); } catch (e) {} }
        if (typeof persistStateLocal === 'function') { try { persistStateLocal(); } catch (e) {} }
        if (typeof render === 'function') { try { render(); } catch (e) {} }
        if (typeof updateSyncWarnBanner === 'function') { try { updateSyncWarnBanner(); } catch (e) {} }
        if (typeof updateHeaderSyncDot === 'function') { try { updateHeaderSyncDot('synced'); } catch (e) {} }
      }
      this.renderBanner();
    },

    async ensureSeedLoaded() {
      if (!this._active) return false;
      this._loadMeta();
      const hasState = Boolean(lsGetRaw(DEMO_LS_PREFIX + 'fuel_and_flow_v4'));
      const hasDb = this._loadDbFromStorage();
      if (hasState && hasDb) {
        this._seedDemoAuthAndConfig();
        this.syncToStash();
        this.renderBanner();
        return true;
      }
      const { state: matState } = await this.loadSeed();
      this.applyToApp(matState);
      return true;
    },

    async reset() {
      if (!this._active) return;
      const { state: matState } = await this.loadSeed();
      this.applyToApp(matState);
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('demo.resetToast') : '🧪 Demodaten zurückgesetzt');
    },

    exportSeed(baseDate = new Date(), { download = true } = {}) {
      let currentState = null;
      if (typeof state !== 'undefined' && state && typeof state === 'object') {
        currentState = JSON.parse(JSON.stringify(state));
      } else {
        try {
          currentState = JSON.parse(lsGetRaw(DEMO_LS_PREFIX + 'fuel_and_flow_v4') || '{}');
        } catch (e) { currentState = {}; }
      }

      const nextVersion = (Number(this._seedVersion) || 1) + 1;
      const tablesCopy = JSON.parse(JSON.stringify((this._db && this._db.tables) || DEFAULT_TABLES()));
      delete tablesCopy.fuel_sync;

      const exported = {
        seedVersion: nextVersion,
        app: 'ember',
        description: 'Exportierte Ember-Demo-Vorlage (relative daysAgo-Datierung).',
        state: relativizeDates(currentState, baseDate),
        tables: relativizeDates(tablesCopy, baseDate)
      };

      this._seedVersion = nextVersion;
      this._saveMeta({ seedVersion: nextVersion });
      this.renderBanner();

      if (download && typeof document !== 'undefined' && typeof Blob !== 'undefined') {
        try {
          const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `demo-seed-v${nextVersion}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          if (typeof showToast === 'function') showToast(`📦 demo-seed-v${nextVersion}.json exportiert`);
        } catch (e) {}
      }
      return exported;
    },

    exit() {
      this._active = false;
      try {
        if (typeof window !== 'undefined' && window.sessionStorage) {
          window.sessionStorage.removeItem(DEMO_SESSION_KEY);
        }
        if (typeof window !== 'undefined' && window.localStorage) {
          const toDelete = [];
          for (let i = 0; i < window.localStorage.length; i++) {
            const k = window.localStorage.key(i);
            if (k && (k.startsWith('ember_demo_') || k === STASH_SYNC_KEY)) {
              toDelete.push(k);
            }
          }
          toDelete.forEach(k => lsRemoveRaw(k));
        }
        if (typeof window !== 'undefined' && window.location) {
          const u = new URL(window.location.href);
          u.searchParams.delete('demo');
          window.location.replace(u.toString());
        }
      } catch (e) {}
    },

    // Fängt alle Supabase REST-, Auth- und RPC-Requests lokal ab
    async handleSupabaseFetch(input, init = {}) {
      const rawUrl = typeof input === 'string' ? input : (input && input.url) || '';
      const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      const parsedUrl = new URL(rawUrl, 'https://demo-sandbox.local');
      const path = parsedUrl.pathname;

      // Auth-Endpunkt
      if (path.includes('/auth/v1/token')) {
        return makeJsonResponse({
          access_token: 'demo-sandbox-token',
          refresh_token: 'demo-sandbox-refresh',
          expires_in: 86400,
          user: { id: 'demo-user-1', email: 'demo@ember-sandbox.local' }
        }, 200);
      }

      let bodyObj = null;
      if (init && typeof init.body === 'string' && init.body.trim()) {
        try { bodyObj = JSON.parse(init.body); } catch (e) { bodyObj = null; }
      }

      // RPCs (Finance-Link)
      if (path.includes('/rest/v1/rpc/fin_post_document')) {
        const src = String((bodyObj && bodyObj.p_source) || '');
        const hash = String((bodyObj && bodyObj.p_raw_hash) || '');
        if (src === 'ember_consumption' || src === 'ember_household' || src === 'ember_waste_551'
          || hash.startsWith('ember_cons:') || hash.startsWith('ember_hh:') || hash.startsWith('ember_w551:')) {
          console.warn('DemoStorage: Verbrauchsbeleg aus ember abgelehnt:', src || hash);
          return makeJsonResponse({ code: 'EMBER_CONSUMPTION_BLOCKED', message: typeof t === 'function' ? t('demo.consumptionBlocked') : 'Verbrauchsbelege werden nicht nach Stash übergeleitet.' }, 400);
        }
        const docId = 'fin_demo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        const doc = {
          id: docId,
          status: 'open',
          ...(bodyObj && typeof bodyObj === 'object' ? bodyObj : {}),
          created_at: new Date().toISOString()
        };
        this._db.tables.fin_documents = this._db.tables.fin_documents || [];
        this._db.tables.fin_documents.push(doc);
        this._saveDbToStorage();
        return makeJsonResponse({ id: docId, status: 'open' }, 200);
      }

      if (path.includes('/rest/v1/rpc/fin_reverse_document')) {
        const targetId = bodyObj && (bodyObj.p_document_id || bodyObj.document_id || bodyObj.id);
        const docs = this._db.tables.fin_documents || [];
        const found = docs.find(d => String(d.id) === String(targetId));
        if (found && found.status === 'cleared') {
          return makeJsonResponse({ message: typeof t === 'function' ? t('demo.alreadyCleared') : 'Beleg bereits mit Bank ausgeglichen (cleared)' }, 409);
        }
        if (found) found.status = 'reversed';
        this._saveDbToStorage();
        return makeJsonResponse({ reversed: true, id: targetId }, 200);
      }

      if (path.includes('/rest/v1/rpc/propose_global_article')) {
        const ean = String((bodyObj && bodyObj.p_barcode) || '').replace(/\D/g, '');
        const name = String((bodyObj && bodyObj.p_name) || '').trim();
        if (!ean || !name) {
          return makeJsonResponse({ code: '22023', message: 'Barcode und Name erforderlich.' }, 400);
        }
        const mats = this._db.tables.materials || (this._db.tables.materials = []);
        const existing = mats.find(r => (r.user_id == null && r.is_global === true) && String(r.barcode || '').trim() === ean && !r.deleted_at);
        if (existing) {
          return makeJsonResponse({ status: 'exists', id: existing.id, name: existing.name, verification_status: existing.verification_status || 'verified' }, 200);
        }
        const newId = 'demo_global_' + ean;
        mats.push({
          sync_key: '__global__',
          id: newId,
          user_id: null,
          is_global: true,
          is_public: true,
          verification_status: 'unverified',
          name,
          brand: (bodyObj && bodyObj.p_brand) || null,
          barcode: ean,
          material_type: 'RAW',
          base_unit: (bodyObj && bodyObj.p_base_unit) === 'ml' ? 'ml' : 'g',
          yield_quantity: 100,
          kcal_per_yield: bodyObj ? bodyObj.p_kcal_100 : null,
          protein_per_yield: bodyObj ? bodyObj.p_protein_100 : null,
          carbs_per_yield: bodyObj ? bodyObj.p_carbs_100 : null,
          fat_per_yield: bodyObj ? bodyObj.p_fat_100 : null,
          category: (bodyObj && bodyObj.p_category) || null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          deleted_at: null
        });
        this._saveDbToStorage();
        return makeJsonResponse({ status: 'created_unverified', id: newId, name, verification_status: 'unverified' }, 200);
      }

      // REST-Tabellen
      const restMatch = path.match(/\/rest\/v1\/([^/?]+)/);
      if (!restMatch) return makeJsonResponse([], 200);
      const table = restMatch[1];
      if (!Array.isArray(this._db.tables[table])) {
        this._db.tables[table] = [];
      }
      const rows = this._db.tables[table];

      if (method === 'GET') {
        const result = applyPostgrestQuery(rows, parsedUrl.searchParams);
        return makeJsonResponse(result, 200);
      }

      if (method === 'POST') {
        const incoming = Array.isArray(bodyObj) ? bodyObj : (bodyObj ? [bodyObj] : []);
        const conflictParam = parsedUrl.searchParams.get('on_conflict');
        const conflictCols = conflictParam ? conflictParam.split(',').map(s => s.trim()).filter(Boolean) : [];
        const inserted = [];

        incoming.forEach(item => {
          if (!item || typeof item !== 'object') return;
          const row = { ...item };
          if (!row.id && table !== 'fuel_sync') {
            row.id = 'demo_' + table + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
          }
          if (conflictCols.length) {
            const idx = rows.findIndex(existing => conflictCols.every(c => String(existing[c]) === String(row[c])));
            if (idx >= 0) {
              rows[idx] = { ...rows[idx], ...row };
              inserted.push(rows[idx]);
              return;
            }
          }
          rows.push(row);
          inserted.push(row);
        });

        this._saveDbToStorage();
        const headers = (init && init.headers) || {};
        const prefer = String(headers.Prefer || headers.prefer || '');
        return makeJsonResponse(prefer.includes('return=representation') ? inserted : inserted, 201);
      }

      if (method === 'PATCH') {
        const matched = applyPostgrestQuery(rows, parsedUrl.searchParams);
        // 3-Ebenen-RLS im Sandbox-Modus: globale Zeilen sind strikt read-only!
        if ((table === 'materials' || table === 'material_eans' || table === 'emission_factors') && matched.some(m => m && m.is_global === true && m.user_id == null)) {
          return makeJsonResponse({ code: '42501', message: 'RLS_GLOBAL_READ_ONLY: Globale Stammdaten dürfen nicht verändert werden.' }, 403);
        }
        const matchSet = new Set(matched.map(m => m.id));
        rows.forEach((r, idx) => {
          if (matchSet.has(r.id) || (matched.length && !r.id)) {
            rows[idx] = { ...r, ...(bodyObj || {}) };
          }
        });
        this._saveDbToStorage();
        return makeJsonResponse(matched.map(r => ({ ...r, ...(bodyObj || {}) })), 200);
      }

      if (method === 'DELETE') {
        const matched = applyPostgrestQuery(rows, parsedUrl.searchParams);
        if ((table === 'materials' || table === 'material_eans' || table === 'emission_factors') && matched.some(m => m && m.is_global === true && m.user_id == null)) {
          return makeJsonResponse({ code: '42501', message: 'RLS_GLOBAL_READ_ONLY: Globale Stammdaten dürfen nicht gelöscht werden.' }, 403);
        }
        const matchSet = new Set(matched);
        this._db.tables[table] = rows.filter(r => {
          const hit = matched.some(m => (m.id && r.id === m.id) || JSON.stringify(m) === JSON.stringify(r));
          return !hit;
        });
        this._saveDbToStorage();
        return makeJsonResponse(null, 204);
      }

      return makeJsonResponse([], 200);
    },

    installFetchInterceptor() {
      if (!origFetch || typeof window === 'undefined') return;
      if (window.__emberDemoFetchPatched) return;
      window.__emberDemoFetchPatched = true;
      const self = this;
      window.fetch = function (input, init) {
        const url = typeof input === 'string' ? input : ((input && input.url) || '');
        if (self.isActive() && isSupabaseUrl(url)) {
          return self.handleSupabaseFetch(input, init);
        }
        return origFetch(input, init);
      };
    },

    renderBanner() {
      if (typeof document === 'undefined') return;
      const el = document.getElementById('demoSandboxBanner');
      if (!el) return;
      if (!this._active) {
        el.classList.add('hidden');
        return;
      }
      el.classList.remove('hidden');
      const v = this._seedVersion || 1;
      el.innerHTML = `
        <div class="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2 min-w-0">
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500 text-zinc-950 font-bold text-[10px] uppercase tracking-wider shrink-0">Demo</span>
            <span class="text-cyan-100 font-medium truncate">Isolierter Sandbox-Modus · Vorlage v${v} (Stash-Sync aktiv)</span>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="DemoStorage.reset()" class="px-2.5 py-1 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-cyan-500/40 text-cyan-200 font-semibold transition">Reset</button>
            <button type="button" onclick="DemoStorage.exportSeed()" class="px-2.5 py-1 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-cyan-500/40 text-cyan-200 font-semibold transition">Seed-JSON</button>
            <button type="button" onclick="DemoStorage.exit()" class="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 font-semibold transition">Beenden</button>
          </div>
        </div>
      `;
    },

    init() {
      this._active = isDemoRequested();
      if (!this._active) return false;
      installLocalStorageIsolation();
      this.installFetchInterceptor();
      this._loadMeta();
      this._loadDbFromStorage();
      this._seedDemoAuthAndConfig();
      return true;
    }
  };

  DemoStorage.init();
  root.DemoStorage = DemoStorage;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DemoStorage;
  }
})(typeof window !== 'undefined' ? window : globalThis);
