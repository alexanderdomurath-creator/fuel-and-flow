// Ausführen: node --test test/finance-link-status-sync.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { createEmberContext } = require('./env');

function setupCtx() {
  const ctx = createEmberContext(['finance-export.js', 'finance-link.js']);
  ctx.eval(`
    var getSyncConfig = () => ({ url: 'https://test.supabase.co', anonKey: 'test-anon-key' });
    var isModuleEnabled = () => true;
    var saEnabled = () => true;
    var saInputCls = () => '';
    var SA_TAGS = { FOOD_STOCK: { label: 'Vorrat' }, DIRECT_FOOD: { label: 'Direkt' }, OTHER: { label: 'Sonst.' } };
    var uiIcon = () => '';
    var invEsc = (s) => String(s == null ? '' : s);
    var invEur = (n) => (Number(n) || 0).toFixed(2) + ' €';
    var invRound = (n, d = 2) => Math.round((Number(n) || 0) * Math.pow(10, d)) / Math.pow(10, d);
    var getTodayStr = () => '2026-12-19';
    var openModal = (html) => { globalThis.__lastModalHtml = html; };
    var closeModal = () => {};
    var showToast = (m) => { globalThis.__toasts = globalThis.__toasts || []; globalThis.__toasts.push(m); };
    var render = () => {};
    var saveState = () => { globalThis.__saveCount = (globalThis.__saveCount || 0) + 1; };
    var flUpdateArchiveStashBtn = () => {};
    var invArchiveRefresh = () => {};
    if (typeof document !== 'undefined' && typeof document.getElementById !== 'function') {
      document.getElementById = () => null;
    }
    flState.accounts = [
      { id: '1400', name: 'Lebensmittel-Vorrat', account_class: 'asset', is_active: true },
      { id: '4510', name: 'Essen & Gastro', account_class: 'expense', is_active: true },
      { id: '1900', name: 'Verrechnung Ember', account_class: 'clearing', is_active: true }
    ];
    flState.costObjects = [
      { id: 'co-alltag', code: '1100-ALLTAG', name: 'Alltag', type: 'COST_CENTER', status: 'ACTIVE', is_active: true }
    ];
  `);
  const futureExp = Math.floor(Date.now() / 1000) + 3600;
  ctx.flSaveSession({ access_token: 'tok', refresh_token: 'ref', expires_at: futureExp, email: 'test@example.com' });
  return ctx;
}

test('Test 1 (Nachkontierung in Stash): Status abgleichen lädt fin_document_items neu und heilt unvollständige Kontierung + Read-Only-Ansicht', async () => {
  const ctx = setupCtx();
  const docId = '11111111-2222-4333-8444-555555555555';
  ctx.eval(`
    state.purchases = [{
      id: 'pur-rest-1',
      date: '2026-12-03',
      store: 'Restaurant',
      totalAmount: 93.90,
      finDocId: '${docId}',
      finStatus: 'open',
      finNeedsCostAssignment: true,
      items: [{ name: 'Abendessen', totalPrice: 93.90, consumptionType: 'DIRECT_FOOD', accountTag: 'DIRECT_FOOD' }]
    }];
  `);

  // Phase A: In Stash fehlt noch die Kostenstelle / das Konto ist leer
  ctx.fetch = async (url) => {
    if (url.includes('fin_documents?')) {
      return { ok: true, status: 200, json: async () => ([{ id: docId, raw_hash: 'ember:pur-rest-1', status: 'open', doc_date: '2026-12-03', total_amount: 93.90, source: 'ember_receipt' }]) };
    }
    if (url.includes('fin_merchants?')) {
      return { ok: true, status: 200, json: async () => ([]) };
    }
    if (url.includes('fin_document_items?')) {
      return {
        ok: true, status: 200, json: async () => ([
          { id: 'i1', document_id: docId, account_id: '', cost_object_id: null, amount: 93.90, description: 'Restaurant' },
          { id: 'i2', document_id: docId, account_id: '1900', cost_object_id: null, amount: -93.90, description: 'Verrechnung' }
        ])
      };
    }
    throw new Error('Unexpected URL: ' + url);
  };

  await ctx.flSyncStatus(false);
  let st = ctx.eval('flEvaluatePurchaseStatus(state.purchases[0])');
  assert.equal(st.bookedInStash, true);
  assert.equal(st.splitsComplete, false);
  assert.equal(st.clearingOpen1900, true);
  assert.equal(st.isOpenAttention, true);
  assert.equal(st.missingAccountCount, 1);

  // Read-Only-Ansicht öffnen → Warnbanner muss sichtbar sein
  ctx.sfOpenAlloc('pur-rest-1');
  assert.match(ctx.eval('globalThis.__lastModalHtml'), /Kontierung in Stash noch unvollständig/);

  // Phase B: Nutzer pflegt Konto 4510 & Kostenstelle co-alltag direkt in Stash nach
  ctx.fetch = async (url) => {
    if (url.includes('fin_documents?')) {
      return { ok: true, status: 200, json: async () => ([{ id: docId, raw_hash: 'ember:pur-rest-1', status: 'open', doc_date: '2026-12-03', total_amount: 93.90, source: 'ember_receipt' }]) };
    }
    if (url.includes('fin_merchants?')) {
      return { ok: true, status: 200, json: async () => ([]) };
    }
    if (url.includes('fin_document_items?')) {
      return {
        ok: true, status: 200, json: async () => ([
          { id: 'i1', document_id: docId, account_id: '4510', cost_object_id: 'co-alltag', amount: 93.90, description: 'Restaurant' },
          { id: 'i2', document_id: docId, account_id: '1900', cost_object_id: null, amount: -93.90, description: 'Verrechnung' }
        ])
      };
    }
    throw new Error('Unexpected URL: ' + url);
  };

  await ctx.flSyncStatus(false);
  st = ctx.eval('flEvaluatePurchaseStatus(state.purchases[0])');
  assert.equal(st.bookedInStash, true);
  assert.equal(st.splitsComplete, true);
  assert.equal(st.clearingOpen1900, true);
  assert.equal(st.isOpenAttention, false);
  assert.equal(ctx.eval('state.purchases[0].finNeedsCostAssignment'), undefined);

  // Offene Read-Only-Ansicht wurde automatisch aktualisiert und zeigt 4510 selected (nicht leer!)
  const modalHtml = ctx.eval('globalThis.__lastModalHtml');
  assert.match(modalHtml, /value="4510" selected/);
  assert.doesNotMatch(modalHtml, /Kontierung in Stash noch unvollständig/);
});

test('Test 2 (1900-Clearing vs. Buchungsstatus): Konsistente Zähler & automatischer Monatswechsel bei offenen älteren Bons', () => {
  const ctx = setupCtx();
  ctx.eval(`
    state.purchases = [
      {
        id: 'pur-nov-open',
        date: '2026-11-28',
        store: 'REWE',
        totalAmount: 25.00,
        items: [{ name: 'Haferflocken', totalPrice: 25.00, consumptionType: 'STOCK', accountTag: 'FOOD_STOCK' }]
      },
      {
        id: 'pur-dec-1900',
        date: '2026-12-03',
        store: 'Restaurant',
        totalAmount: 93.90,
        finDocId: '11111111-2222-4333-8444-555555555555',
        finStatus: 'open',
        finStashSnapshot: {
          docId: '11111111-2222-4333-8444-555555555555',
          status: 'open',
          splitsComplete: true,
          clearingOpen1900: true,
          items: [{ id: 'i1', account_id: '4510', cost_object_id: 'co-alltag', amount: 93.90, description: 'Restaurant' }]
        },
        items: [{ name: 'Essen', totalPrice: 93.90, consumptionType: 'DIRECT_FOOD', accountTag: 'DIRECT_FOOD' }]
      }
    ];
  `);

  const allSum = ctx.eval('flSummarizeExportStatus(sfBuildExport("", true))');
  assert.equal(allSum.pendingBooking, 1);
  assert.equal(allSum.booked, 1);
  assert.equal(allSum.clearingOpen1900, 1);
  assert.equal(allSum.incompleteSplits, 0);
  assert.equal(allSum.openAttention, 1);

  // Öffnen des Modals erkennt den offenen Bon aus November und schaltet auf „Alle Monate“
  ctx.eval('flState.statusLoaded = true;');
  ctx.sfOpenExportModal();
  assert.equal(ctx.eval('sfExportMonth'), '');
  const footer = ctx.eval('flFooterHtml(sfBuildExport(sfExportMonth, true))');
  assert.match(footer, /Ins Finance-Modul \(Stash\) buchen \(1\)/);
  assert.doesNotMatch(footer, /Alles in Stash gebucht/);

  // Sobald auch der November-Bon gebucht & vollständig ist, zeigt Footer konsistent „Alles in Stash gebucht (2× offen 1900)“
  ctx.eval(`
    state.purchases[0].finDocId = '22222222-2222-4333-8444-555555555555';
    state.purchases[0].finStatus = 'open';
    state.purchases[0].finStashSnapshot = {
      docId: '22222222-2222-4333-8444-555555555555',
      status: 'open',
      splitsComplete: true,
      clearingOpen1900: true,
      items: [{ id: 'i2', account_id: '1400', cost_object_id: 'co-alltag', amount: 25.00, description: 'Haferflocken' }]
    };
  `);
  const allSum2 = ctx.eval('flSummarizeExportStatus(sfBuildExport("", true))');
  assert.equal(allSum2.pendingBooking, 0);
  assert.equal(allSum2.openAttention, 0);
  assert.equal(allSum2.clearingOpen1900, 2);
  const footer2 = ctx.eval('flFooterHtml(sfBuildExport("", true))');
  assert.match(footer2, /Alles in Stash gebucht \(2× offen 1900\)/);
});

test('Test 3 (Keine Duplikate): Mehrfaches flSyncStatus & flBackfillLines arbeitet idempotent ohne Doppelbuchungen', async () => {
  const ctx = setupCtx();
  const docId = '33333333-2222-4333-8444-555555555555';
  const calls = { postDocs: 0, postLines: 0 };
  ctx.eval(`
    state.purchases = [
      {
        id: 'pur-a',
        date: '2026-12-03',
        store: 'Edeka',
        totalAmount: 10.00,
        finDocId: '${docId}',
        finStatus: 'open',
        items: [{ name: 'Milch', totalPrice: 10.00, consumptionType: 'STOCK', accountTag: 'FOOD_STOCK' }]
      },
      {
        id: 'pur-a-dup-link',
        date: '2026-12-03',
        store: 'Edeka',
        totalAmount: 10.00,
        finDocId: '${docId}',
        finStatus: 'open',
        items: [{ name: 'Milch', totalPrice: 10.00, consumptionType: 'STOCK', accountTag: 'FOOD_STOCK' }]
      }
    ];
  `);

  ctx.fetch = async (url, opts = {}) => {
    const method = (opts.method || 'GET').toUpperCase();
    if (url.includes('rpc/fin_post_document') || url.includes('rpc/fin_sync_ember_versioned_document')) {
      calls.postDocs++;
      throw new Error('flSyncStatus darf nie neue Belege buchen');
    }
    if (url.includes('fin_receipt_lines') && method === 'POST') {
      assert.match(url, /on_conflict=document_id,line_no/);
      calls.postLines++;
      return { ok: true, status: 201, json: async () => null };
    }
    if (url.includes('fin_documents?')) {
      return { ok: true, status: 200, json: async () => ([{ id: docId, raw_hash: 'ember:pur-a', status: 'open', doc_date: '2026-12-03', total_amount: 10.00, source: 'ember_receipt' }]) };
    }
    if (url.includes('fin_merchants?')) {
      return { ok: true, status: 200, json: async () => ([]) };
    }
    if (url.includes('fin_document_items?')) {
      return { ok: true, status: 200, json: async () => ([{ id: 'i1', document_id: docId, account_id: '1400', cost_object_id: 'co-alltag', amount: 10.00, description: 'Milch' }]) };
    }
    throw new Error('Unexpected URL: ' + url);
  };

  await ctx.flSyncStatus(true);
  await ctx.flSyncStatus(true);
  assert.equal(calls.postDocs, 0);

  // Backfill sendet trotz zweier lokaler Verweise auf dieselbe docId nur 1x und beim zweiten Aufruf 0x
  await ctx.flBackfillLines();
  await ctx.flBackfillLines();
  assert.equal(calls.postLines, 1);
  assert.equal(calls.postDocs, 0);
});

test('Offline-/Fehlerverhalten: Fehlgeschlagene fin_document_items-Abfrage überschreibt bestehenden Snapshot nicht', async () => {
  const ctx = setupCtx();
  const docId = '44444444-2222-4333-8444-555555555555';
  ctx.eval(`
    state.purchases = [{
      id: 'pur-err',
      date: '2026-12-03',
      store: 'Aldi',
      totalAmount: 15.00,
      finDocId: '${docId}',
      finStatus: 'open',
      finStashSnapshot: {
        docId: '${docId}',
        status: 'open',
        splitsComplete: true,
        clearingOpen1900: true,
        items: [{ id: 'i1', account_id: '1400', cost_object_id: 'co-alltag', amount: 15.00, description: 'Aldi' }]
      },
      items: [{ name: 'Brot', totalPrice: 15.00, consumptionType: 'STOCK', accountTag: 'FOOD_STOCK' }]
    }];
  `);

  ctx.fetch = async (url) => {
    if (url.includes('fin_documents?')) {
      return { ok: true, status: 200, json: async () => ([{ id: docId, raw_hash: 'ember:pur-err', status: 'open', doc_date: '2026-12-03', total_amount: 15.00, source: 'ember_receipt' }]) };
    }
    if (url.includes('fin_merchants?')) return { ok: true, status: 200, json: async () => ([]) };
    if (url.includes('fin_document_items?')) return { ok: false, status: 503, json: async () => ({ message: 'Service Unavailable' }) };
    throw new Error('Unexpected URL: ' + url);
  };

  await ctx.flSyncStatus(false);
  const st = ctx.eval('flEvaluatePurchaseStatus(state.purchases[0])');
  assert.equal(st.splitsComplete, true);
  assert.equal(st.hasStashSnapshot, true);
  assert.match(ctx.eval('flState.msg'), /Kontierungen nicht vollständig geladen/);
});
