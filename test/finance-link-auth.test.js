// Ausführen: node --test test/finance-link-auth.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { createEmberContext } = require('./env');

function setupCtx(opts = {}) {
  const ctx = createEmberContext(['finance-link.js', 'co2-ledger.js']);
  ctx.eval(`
    var getSyncConfig = () => ({ url: 'https://test.supabase.co', anonKey: 'test-anon-key' });
    var isModuleEnabled = (m) => ${opts.financeDisabled ? "m !== 'finance'" : 'true'};
    var invEsc = (s) => String(s || '');
    var sfRenderExport = () => { globalThis.__sfRendered = (globalThis.__sfRendered || 0) + 1; };
    var showToast = (m) => { globalThis.__toasts = globalThis.__toasts || []; globalThis.__toasts.push(m); };
    var openModal = (html) => { globalThis.__lastModalHtml = html; };
    var closeModal = () => { globalThis.__modalClosed = true; };
    var render = () => { globalThis.__rendered = (globalThis.__rendered || 0) + 1; };
    var navigator = { onLine: ${opts.online !== false ? 'true' : 'false'} };
  `);
  return ctx;
}

test('flEnsureSession erkennt ausgeloggten Zustand ohne Absturz', async () => {
  const ctx = setupCtx();
  const s = await ctx.flEnsureSession({ silent: true });
  assert.equal(s, null);
  assert.equal(ctx.eval('flState.authStatus'), 'signed_out');
});

test('flEnsureSession behält gültige Session ohne unnötigen Refresh', async () => {
  const ctx = setupCtx();
  let fetchCalls = 0;
  ctx.fetch = async () => { fetchCalls++; throw new Error('should not fetch'); };
  const futureExp = Math.floor(Date.now() / 1000) + 3600;
  ctx.flSaveSession({ access_token: 'tok-ok', refresh_token: 'ref-ok', expires_at: futureExp, email: 'u@example.com' });

  const s = await ctx.flEnsureSession({ silent: true });
  assert.equal(s.access_token, 'tok-ok');
  assert.equal(fetchCalls, 0);
  assert.equal(ctx.eval('flState.authStatus'), 'authenticated');
});

test('flEnsureSession erneuert abgelaufenes Token erfolgreich', async () => {
  const ctx = setupCtx();
  ctx.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      access_token: 'tok-new',
      refresh_token: 'ref-new',
      expires_in: 3600,
      user: { email: 'u@example.com' }
    })
  });
  ctx.flSaveSession({ access_token: 'tok-old', refresh_token: 'ref-old', expires_at: 100, email: 'u@example.com' });

  const s = await ctx.flEnsureSession({ silent: true });
  assert.equal(s.access_token, 'tok-new');
  assert.equal(ctx.flSession().refresh_token, 'ref-new');
  assert.equal(ctx.eval('flState.authStatus'), 'authenticated');
});

test('Netzwerkfehler oder Offline-Start löscht gültiges Refresh-Token NICHT', async () => {
  const ctx = setupCtx();
  ctx.fetch = async () => { throw new TypeError('Failed to fetch'); };
  ctx.flSaveSession({ access_token: 'tok-old', refresh_token: 'ref-keep', expires_at: 100, email: 'u@example.com' });

  const s = await ctx.flEnsureSession({ silent: true });
  assert.equal(s, null);
  assert.equal(ctx.flSession().refresh_token, 'ref-keep');
  assert.equal(ctx.eval('flState.authStatus'), 'network_error');

  // Offline-Modus
  const ctxOff = setupCtx({ online: false });
  ctxOff.flSaveSession({ access_token: 'tok-old', refresh_token: 'ref-off', expires_at: 100, email: 'u@example.com' });
  const sOff = await ctxOff.flEnsureSession({ silent: true });
  assert.equal(sOff, null);
  assert.equal(ctxOff.flSession().refresh_token, 'ref-off');
  assert.equal(ctxOff.eval('flState.authStatus'), 'offline');
});

test('Abgelaufenes/ungültiges Refresh-Token (HTTP 400/401) setzt Status auf expired und behält E-Mail', async () => {
  const ctx = setupCtx();
  ctx.fetch = async () => ({
    ok: false,
    status: 400,
    json: async () => ({ error: 'invalid_grant', error_description: 'Invalid Refresh Token' })
  });
  ctx.flSaveSession({ access_token: 'tok-old', refresh_token: 'ref-bad', expires_at: 100, email: 'alex@example.com' });

  const s = await ctx.flEnsureSession({ silent: true });
  assert.equal(s, null);
  assert.equal(ctx.flSession(), null);
  assert.equal(ctx.eval('flState.authStatus'), 'expired');
  assert.equal(ctx.eval('flState.email'), 'alex@example.com');
  assert.ok(ctx.eval('globalThis.__toasts').some(t => /abgelaufen/i.test(t)));
});

test('flRest macht bei HTTP 401 genau einen Refresh-Retry ohne Endlosschleife', async () => {
  const ctx = setupCtx();
  const futureExp = Math.floor(Date.now() / 1000) + 3600;
  ctx.flSaveSession({ access_token: 'tok-revoked', refresh_token: 'ref-1', expires_at: futureExp, email: 'u@example.com' });

  let calls = [];
  ctx.fetch = async (url) => {
    calls.push(url);
    if (url.includes('/rest/v1/')) {
      if (calls.filter(u => u.includes('/rest/v1/')).length === 1) {
        return { ok: false, status: 401, json: async () => ({ message: 'JWT expired' }) };
      }
      return { ok: true, status: 200, json: async () => ([{ id: '1400', name: 'Lebensmittel' }]) };
    }
    if (url.includes('/auth/v1/token')) {
      return { ok: true, status: 200, json: async () => ({ access_token: 'tok-fresh', refresh_token: 'ref-2', expires_in: 3600 }) };
    }
    throw new Error('Unexpected URL: ' + url);
  };

  const rows = await ctx.flRest('fin_accounts?select=*');
  assert.equal(rows.length, 1);
  assert.equal(calls.filter(u => u.includes('/rest/v1/')).length, 2);
  assert.equal(calls.filter(u => u.includes('/auth/v1/token')).length, 1);
  assert.equal(ctx.flSession().access_token, 'tok-fresh');
});

test('Storage-Restriktionen (localStorage wirft Fehler) fallen auf In-Memory-Session zurück', async () => {
  const ctx = setupCtx();
  ctx.eval(`
    localStorage.getItem = () => { throw new Error('SecurityError'); };
    localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
    localStorage.removeItem = () => { throw new Error('SecurityError'); };
  `);
  const futureExp = Math.floor(Date.now() / 1000) + 3600;
  ctx.flSaveSession({ access_token: 'mem-tok', refresh_token: 'mem-ref', expires_at: futureExp, email: 'mem@example.com' });
  assert.equal(ctx.flSession().access_token, 'mem-tok');
  const tok = await ctx.flToken();
  assert.equal(tok, 'mem-tok');
});

test('flLogin schützt vor Doppelklicks und lädt nach Login Konten/Metadaten', async () => {
  const ctx = setupCtx();
  let authCalls = 0;
  let accountCalls = 0;
  ctx.eval(`
    var document = {
      getElementById: (id) => {
        if (id === 'flEmail') return { value: 'alex@example.com' };
        if (id === 'flPw') return { value: 'secret123' };
        return null;
      }
    };
  `);
  ctx.fetch = async (url) => {
    if (url.includes('/auth/v1/token')) {
      authCalls++;
      await new Promise(r => setTimeout(r, 20));
      return { ok: true, status: 200, json: async () => ({ access_token: 'tok-login', refresh_token: 'ref-login', expires_in: 3600, user: { email: 'alex@example.com' } }) };
    }
    if (url.includes('fin_accounts')) {
      accountCalls++;
      return { ok: true, status: 200, json: async () => ([{ id: '1400', name: 'Lebensmittel', type: 'EXPENSE', is_active: true }]) };
    }
    return { ok: true, status: 200, json: async () => ([]) };
  };

  await Promise.all([ctx.flLogin(), ctx.flLogin()]);
  assert.equal(authCalls, 1, 'Doppelklick darf nur 1 Auth-Request auslösen');
  assert.equal(accountCalls, 1, 'Stammdaten müssen nach Login geladen werden');
  assert.equal(ctx.flSession().access_token, 'tok-login');
  assert.equal(ctx.eval('flState.busy'), false);
});

test('Ausgeloggter Zustand zeigt klaren Login-Zugang auch wenn Finance-Modul deaktiviert ist', () => {
  const ctx = setupCtx({ financeDisabled: true });
  ctx.eval('flState.authStatus = "expired";');
  const html = ctx.flSection({ headers: [], splits: [] });
  assert.match(html, /flOpenAuthModal/);
  assert.match(html, /Erneut anmelden/);
});
