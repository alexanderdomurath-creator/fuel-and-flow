// Ausführen: node --test test/finance-link-co-picker.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { createEmberContext } = require('./env');

function setupCtx() {
  const ctx = createEmberContext(['finance-export.js', 'finance-link.js']);
  ctx.eval(`
    var getSyncConfig = () => ({ url: 'https://test.supabase.co', anonKey: 'test-anon-key' });
    var isModuleEnabled = () => true;
    var invEsc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    var invEur = (n) => Number(n || 0).toFixed(2) + ' €';
    var invRound = (n, d = 2) => Math.round(Number(n || 0) * Math.pow(10, d)) / Math.pow(10, d);
    var saveState = () => { globalThis.__saved = (globalThis.__saved || 0) + 1; };
    var sfRenderExport = () => { globalThis.__sfRendered = (globalThis.__sfRendered || 0) + 1; };
    var showToast = (m) => { globalThis.__toasts = globalThis.__toasts || []; globalThis.__toasts.push(m); };
    var openModal = () => {};
    var closeModal = () => {};
    var state = { purchases: [], settings: { financeLink: {} } };
  `);
  const futureExp = Math.floor(Date.now() / 1000) + 3600;
  ctx.flSaveSession({ access_token: 'tok-ok', refresh_token: 'ref-ok', expires_at: futureExp, email: 'u@example.com' });
  ctx.eval(`
    flState.accounts = [
      { id: '1300', name: 'Sammelkonto Forderungen', account_class: 'asset', is_active: true },
      { id: '1320', name: 'Pfandguthaben', account_class: 'asset', is_active: true },
      { id: '1400', name: 'Lebensmittelvorrat', account_class: 'asset', is_active: true },
      { id: '1500', name: 'Sachanlagen (Anlagevermögen)', account_class: 'asset', is_active: true },
      { id: '1510', name: 'Fahrräder & Fahrzeuge', account_class: 'asset', is_active: true },
      { id: '1520', name: 'Elektronik & Geräte', account_class: 'asset', is_active: true },
      { id: '1530', name: 'Möbel & Einrichtung', account_class: 'asset', is_active: true },
      { id: '1590', name: 'Sonstige Sachanlagen', account_class: 'asset', is_active: true },
      { id: '1900', name: 'Verrechnung Ember', account_class: 'asset', is_active: true },
      { id: '4500', name: 'Sammelkonto Aufwand', account_class: 'expense', is_active: true },
      { id: '4510', name: 'Direktverzehr', account_class: 'expense', is_active: true },
      { id: '4999', name: 'Custom Summary', account_class: 'expense', is_summary: true, is_active: true }
    ];
    flState.costObjects = [
      { id: 'kst-1000', code: '1000-WOHNEN', name: 'Wohnen & Fixkosten', type: 'COST_CENTER', status: 'ACTIVE' },
      { id: 'kst-5000', code: '5000-REISEN', name: 'Reisen', type: 'COST_CENTER', status: 'ACTIVE' },
      { id: 'io-1', code: '10001', name: 'Buenos Aires', type: 'INTERNAL_ORDER', status: 'ACTIVE', parent_cost_object_id: 'kst-5000' },
      { id: 'io-2', code: 'IO-2027-ARGENTINIEN', name: 'Argentinien-Reise 2027', type: 'INTERNAL_ORDER', status: 'PLANNED', parent_cost_object_id: 'kst-5000' },
      { id: 'io-3', code: '10002', name: 'Alter Umzug', type: 'INTERNAL_ORDER', status: 'CLOSED', parent_cost_object_id: 'kst-1000' }
    ];
  `);
  return ctx;
}

test('Nummernlogik: schlägt nächste freie Nummer >= 10001 vor und ignoriert Alt-Codes', () => {
  const ctx = setupCtx();
  assert.equal(ctx.flNextInternalOrderNumberHint(), 10003);
});

test('Sammelkonto-Schutz: blockiert 1300, 1500, 1900, 4500 und is_summary in Auswahl und Validierung', () => {
  const ctx = setupCtx();
  const ids = ctx.eval(`flAllAllocatableAccounts().map(a => a.id)`);
  assert.deepEqual([...ids], ['1320', '1510', '1520', '1530', '1590', '4510']);
  const foodIds = ctx.eval(`flAccountsForTag('FOOD_STOCK').map(a => a.id)`);
  assert.deepEqual([...foodIds], ['1400', '4510']);

  const v1300 = ctx.eval(`flValidateKontierung({ accountId: '1300', costObjectId: 'io-1' })`);
  assert.equal(v1300.ok, false);
  assert.match(v1300.errors[0], /Sammelkonto/);

  const v1500 = ctx.eval(`flValidateKontierung({ accountId: '1500', costObjectId: '' })`);
  assert.equal(v1500.ok, false);
  assert.match(v1500.errors[0], /Sammelkonto/);

  const v1520 = ctx.eval(`flValidateKontierung({ accountId: '1520', costObjectId: '' })`);
  assert.equal(v1520.ok, true);
  assert.equal(v1520.errors.length, 0);

  const vClosed = ctx.eval(`flValidateKontierung({ accountId: '4510', costObjectId: 'io-3' })`);
  assert.equal(vClosed.ok, true);
  assert.match(vClosed.warnings[0], /abgeschlossen/);
});

test('Live-Suche & Filter: filtert nach Nummer, Bezeichnung, Kostenstelle, Typ und Status', () => {
  const ctx = setupCtx();
  ctx.eval(`flCoPickerState.query = 'buenos'; flCoPickerState.statusFilter = 'OPEN'; flCoPickerState.typeFilter = 'ALL';`);
  const res1 = ctx.eval(`flCoFilteredList().map(o => o.code)`);
  assert.deepEqual([...res1], ['10001']);

  ctx.eval(`flCoPickerState.query = ''; flCoPickerState.parentFilter = 'kst-1000'; flCoPickerState.statusFilter = 'ALL';`);
  const res2 = ctx.eval(`flCoFilteredList().map(o => o.code)`);
  assert.deepEqual([...res2], ['10002', '1000-WOHNEN']);
});

test('Neuanlage Innenauftrag: nutzt Stash-Auto-Nummerierung und behandelt fehlende DB-Spalten abwärtskompatibel', async () => {
  const ctx = setupCtx();
  const calls = [];
  ctx.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    // 1. Versuch: simuliere fehlende neue Spalte image_preset in älterem Supabase-Schema
    if (Object.prototype.hasOwnProperty.call(body, 'image_preset')) {
      return {
        ok: false,
        status: 400,
        json: async () => ({ code: 'PGRST204', message: "Could not find the 'image_preset' column of 'fin_cost_objects' in the schema cache" })
      };
    }
    // 2. Versuch: Kern-Spalten -> Erfolg, DB vergibt Nummer 10003
    return {
      ok: true,
      status: 201,
      json: async () => ([{ id: 'io-new-10003', code: '10003', ...body }])
    };
  };

  const res = await ctx.eval(`flSaveCostObject({
    code: '',
    name: 'Lissabon Herbst 2026',
    parent_cost_object_id: 'kst-5000',
    status: 'ACTIVE',
    is_statistical: true,
    image_preset: 'travel',
    image_url: 'https://example.com/lisbon.jpg',
    total_budget: '1200.50',
    description: 'Herbstreise'
  })`);

  assert.equal(calls.length, 2);
  assert.equal(calls[0].code, undefined); // DB-Trigger vergibt Nummer
  assert.equal(res.usedFallbackColumns, true);
  assert.equal(res.saved.code, '10003');
  assert.equal(res.saved.image_preset, 'travel');
  assert.equal(ctx.eval(`flState.costObjects.some(o => o.id === 'io-new-10003')`), true);
  assert.equal(ctx.eval(`state.settings.financeLink.coMeta['io-new-10003'].image_url`), 'https://example.com/lisbon.jpg');
});

test('Neuanlage Innenauftrag: fängt Duplikat-Code lokal ab und behandelt 23502 (fehlender Trigger)', async () => {
  const ctx = setupCtx();
  await assert.rejects(
    () => ctx.eval(`flSaveCostObject({ code: '10001', name: 'Doppelt', parent_cost_object_id: 'kst-5000' })`),
    /existiert bereits/
  );

  const calls = [];
  ctx.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    if (!body.code) {
      return { ok: false, status: 400, json: async () => ({ code: '23502', message: 'null value in column "code" violates not-null constraint' }) };
    }
    return { ok: true, status: 201, json: async () => ([{ id: 'io-10003', ...body }]) };
  };
  const res = await ctx.eval(`flSaveCostObject({ code: '', name: 'Fallback Nummer', parent_cost_object_id: 'kst-5000' })`);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].code, '10003');
  assert.equal(res.saved.code, '10003');
});

test('Bearbeiten Innenauftrag: aktualisiert Bezeichnung, Budget und Detailbild in flState.costObjects', async () => {
  const ctx = setupCtx();
  ctx.fetch = async (url, init) => {
    assert.equal(init.method, 'PATCH');
    const body = JSON.parse(init.body);
    return {
      ok: true,
      status: 200,
      json: async () => ([{ id: 'io-1', code: '10001', ...body }])
    };
  };
  const res = await ctx.eval(`flSaveCostObject({
    name: 'Buenos Aires & Patagonien',
    parent_cost_object_id: 'kst-5000',
    status: 'ACTIVE',
    is_statistical: true,
    image_preset: 'travel',
    image_url: 'https://example.com/patagonia.jpg',
    total_budget: '2500'
  }, 'io-1')`);
  assert.equal(res.usedFallbackColumns, false);
  assert.equal(ctx.eval(`flState.costObjects.find(o => o.id === 'io-1').name`), 'Buenos Aires & Patagonien');
  assert.equal(ctx.eval(`flState.costObjects.find(o => o.id === 'io-1').total_budget`), 2500);
});

test('Detailbild-Banner: enthält onerror-Fallback auf Preset-Visual', () => {
  const ctx = setupCtx();
  const html = ctx.eval(`flCoBannerHtml(flCoEnrich({ id: 'x', code: '10001', name: 'Test', type: 'INTERNAL_ORDER', parent_cost_object_id: 'kst-5000', image_url: 'https://broken.invalid/img.jpg' }))`);
  assert.match(html, /onerror="/);
  assert.match(html, /Reise/);
});
