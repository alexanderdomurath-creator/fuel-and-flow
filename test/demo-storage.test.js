const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function createStorageMock(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() { return map.size; },
    key(i) { return Array.from(map.keys())[i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(String(k), String(v)); },
    removeItem(k) { map.delete(String(k)); },
    clear() { map.clear(); },
    _raw: map
  };
}

function loadDemoStorageWithEnv({ search = '', sessionInitial = {}, localInitial = {} } = {}) {
  const ls = createStorageMock(localInitial);
  const ss = createStorageMock(sessionInitial);

  function MockStorage() {}
  MockStorage.prototype.getItem = function (k) { return this._impl.getItem(k); };
  MockStorage.prototype.setItem = function (k, v) { return this._impl.setItem(k, v); };
  MockStorage.prototype.removeItem = function (k) { return this._impl.removeItem(k); };

  const localWrap = new MockStorage();
  localWrap._impl = ls;
  Object.defineProperty(localWrap, 'length', { get() { return ls.length; } });
  localWrap.key = (i) => ls.key(i);

  const sessionWrap = new MockStorage();
  sessionWrap._impl = ss;
  Object.defineProperty(sessionWrap, 'length', { get() { return ss.length; } });
  sessionWrap.key = (i) => ss.key(i);

  let networkCalls = 0;
  const mockFetch = async () => {
    networkCalls++;
    throw new Error('Unerwarteter echter Netzwerk-Aufruf im Demo-Test!');
  };

  global.Storage = MockStorage;
  global.window = {
    location: {
      search,
      href: `https://example.test/ember/${search}`,
      replace(u) { this.href = u; }
    },
    localStorage: localWrap,
    sessionStorage: sessionWrap,
    fetch: mockFetch,
    dispatchEvent() {}
  };
  global.CustomEvent = function (name, opts) { this.type = name; this.detail = opts && opts.detail; };

  delete require.cache[require.resolve('../demo-storage.js')];
  const DemoStorage = require('../demo-storage.js');
  return {
    DemoStorage,
    ls,
    ss,
    getNetworkCalls: () => networkCalls
  };
}

const seedJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'demo-seed.json'), 'utf8'));

test('DemoStorage bleibt inaktiv ohne ?demo=1 und sessionStorage.is_demo', () => {
  const { DemoStorage } = loadDemoStorageWithEnv({ search: '' });
  assert.equal(DemoStorage.isActive(), false);
});

test('DemoStorage aktiviert sich bei ?demo=1, setzt sessionStorage.is_demo und isoliert localStorage', async () => {
  const { DemoStorage, ls, ss } = loadDemoStorageWithEnv({
    search: '?demo=1',
    localInitial: { fuel_and_flow_v4: '{"prod":true,"calorieGoal":1900}' }
  });

  assert.equal(DemoStorage.isActive(), true);
  assert.equal(ss.getItem('is_demo'), '1');

  const fixedToday = new Date(2026, 11, 13); // 2026-12-13
  const { state: matState, seedVersion } = await DemoStorage.loadSeed(seedJson, fixedToday);
  assert.equal(seedVersion, 1);
  assert.equal(matState.selectedDate, '2026-12-13');
  assert.ok(matState.logs['2026-12-13'], 'Heutiger Log wurde materialisiert');
  assert.ok(matState.logs['2026-12-12'], 'Gestriger Log wurde materialisiert');
  assert.ok(Array.isArray(matState.materials) && matState.materials.length >= 5);
  assert.ok(Array.isArray(matState.workouts) && matState.workouts.length >= 2);
  assert.equal(matState.workouts[1].date, '2026-12-12');
  assert.equal(matState.purchases[0].totalAmount, 14.71);
  assert.equal(matState.purchases[0].splitTotals.stockFood, 14.71);
  assert.equal(matState.inventory.inv_skyr.currentGrams, 900);
  assert.equal(matState.inventory.inv_skyr.totalValue, 3.15);

  // Produktive Daten im localStorage dürfen nicht verändert worden sein
  assert.equal(ls.getItem('fuel_and_flow_v4'), '{"prod":true,"calorieGoal":1900}');
  assert.ok(ls.getItem('ember_demo_ls__fuel_and_flow_v4'), 'Demo-State liegt isoliert');

  // window.localStorage.getItem('fuel_and_flow_v4') liefert im Demo-Modus den isolierten Demo-State
  const readViaPatchedLs = JSON.parse(global.window.localStorage.getItem('fuel_and_flow_v4'));
  assert.equal(readViaPatchedLs.calorieGoal, 2500);

  // Stash-Sync-Key wurde geschrieben
  const stashBridge = JSON.parse(ls.getItem('stash_demo_sync_v1'));
  assert.equal(stashBridge.source, 'ember');
  assert.equal(stashBridge.isDemo, true);
  assert.ok(Array.isArray(stashBridge.tables.carbon_ledger) && stashBridge.tables.carbon_ledger.length === 3);
  assert.equal(stashBridge.tables.carbon_ledger[2].booked_at, '2026-12-12');
});

test('DemoStorage fängt Supabase-REST-, RPC- und Auth-Abfragen ohne Netzwerk ab', async () => {
  const { DemoStorage, ls, getNetworkCalls } = loadDemoStorageWithEnv({
    sessionInitial: { is_demo: '1' }
  });
  const fixedToday = new Date(2026, 11, 13);
  await DemoStorage.loadSeed(seedJson, fixedToday);

  // Auth
  const authRes = await global.window.fetch('https://odaxtofsxgzptrmwmpge.supabase.co/auth/v1/token?grant_type=password', { method: 'POST' });
  const authJson = await authRes.json();
  assert.equal(authJson.user.email, 'demo@ember-sandbox.local');

  // GET emission_factors
  const efRes = await global.window.fetch('https://demo-sandbox.local/rest/v1/emission_factors?select=*&activity_type=eq.car_petrol');
  const efRows = await efRes.json();
  assert.equal(efRows.length, 1);
  assert.equal(efRows[0].co2e_per_unit, 2.37);

  // POST carbon_ledger
  const postRes = await global.window.fetch('https://demo-sandbox.local/rest/v1/carbon_ledger', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify([{
      id: 'co2_demo_new',
      source_system: 'amber_inventory',
      source_ref_id: 'amber:pur_new:food_veg',
      activity_type: 'food_veg',
      quantity: 2,
      unit: 'kg',
      co2e_kg: 1.8,
      booked_at: '2026-12-13'
    }])
  });
  assert.equal(postRes.status, 201);

  const stashBridge = JSON.parse(ls.getItem('stash_demo_sync_v1'));
  assert.equal(stashBridge.tables.carbon_ledger.length, 4);

  // RPC fin_post_document + fin_reverse_document
  const rpcRes = await global.window.fetch('https://demo-sandbox.local/rest/v1/rpc/fin_post_document', {
    method: 'POST',
    body: JSON.stringify({ raw_hash: 'ember:pur_demo_rewe_1', total_amount: 14.71 })
  });
  const rpcJson = await rpcRes.json();
  assert.equal(rpcJson.status, 'open');

  const revRes = await global.window.fetch('https://demo-sandbox.local/rest/v1/rpc/fin_reverse_document', {
    method: 'POST',
    body: JSON.stringify({ p_document_id: rpcJson.id })
  });
  const revJson = await revRes.json();
  assert.equal(revJson.reversed, true);

  // DELETE carbon_ledger
  const delRes = await global.window.fetch('https://demo-sandbox.local/rest/v1/carbon_ledger?id=eq.co2_demo_new', {
    method: 'DELETE'
  });
  assert.equal(delRes.status, 204);
  const stashAfterDel = JSON.parse(ls.getItem('stash_demo_sync_v1'));
  assert.equal(stashAfterDel.tables.carbon_ledger.length, 3);

  assert.equal(getNetworkCalls(), 0, 'Es darf kein einziger echter Netzwerk-Request erfolgen');
});

test('exportSeed rechnet Datumsangaben in relative daysAgo zurück und erhöht seedVersion', async () => {
  const { DemoStorage } = loadDemoStorageWithEnv({ search: '?demo=1' });
  const baseDate = new Date(2026, 11, 13);
  await DemoStorage.loadSeed(seedJson, baseDate);

  const exported = DemoStorage.exportSeed(baseDate, { download: false });
  assert.equal(exported.seedVersion, 2);
  assert.deepEqual(exported.state.selectedDate, { __daysAgo: 0 });
  assert.ok(exported.state.logs['daysAgo:0'], 'Heutiger Log wieder relativ als daysAgo:0');
  assert.ok(exported.state.logs['daysAgo:1'], 'Gestriger Log wieder relativ als daysAgo:1');
  assert.deepEqual(exported.tables.carbon_ledger[2].booked_at, { __daysAgo: 1 });
});

test('exit beendet Demo-Modus, räumt Demo-Keys auf und lässt Produktivdaten unberührt', async () => {
  const { DemoStorage, ls, ss } = loadDemoStorageWithEnv({
    search: '?demo=1',
    localInitial: { fuel_and_flow_v4: '{"prod":true}' }
  });
  await DemoStorage.loadSeed(seedJson, new Date(2026, 11, 13));

  DemoStorage.exit();
  assert.equal(DemoStorage.isActive(), false);
  assert.equal(ss.getItem('is_demo'), null);
  assert.equal(ls.getItem('ember_demo_ls__fuel_and_flow_v4'), null);
  assert.equal(ls.getItem('stash_demo_sync_v1'), null);
  assert.equal(ls.getItem('fuel_and_flow_v4'), '{"prod":true}');
  assert.equal(global.window.location.href, 'https://example.test/ember/');
});
