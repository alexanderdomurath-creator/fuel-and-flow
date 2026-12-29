// =====================================================================
// Finance-Link: Kassenbons als offene Belege ins Finance-Modul (Stash) buchen (wird nach finance-export.js geladen)
//  - Anmeldung am selben Supabase-Konto wie Stash (E-Mail/Passwort; nur Tokens in localStorage, geräte-lokal, nie im State/Sync)
//  - je Bon ein Beleg über die vorhandene RPC fin_post_document: Soll Aufwandskonto je Split (Zuordnung Tag → Konto),
//    Haben 1900 „Verrechnung Ember“; Quelle 'ember_receipt', Status 'open'. Der Bank-Import in Stash gleicht ihn später
//    automatisch mit der Abbuchung aus (Betrag ±0,05 €, Datum ±4 Tage): Soll 1900 / Haben Bank.
//  - Storno: Wird ein gebuchter Bon in Amber gelöscht, landet er in state.settings.financeLink.pendingReversals und wird in Stash
//    per fin_reverse_document storniert – nur solange der Beleg noch 'open' ist. Ist er schon mit einem Bankumsatz ausgeglichen
//    (status 'cleared'), bleibt er stehen und wird als „blockiert“ gemeldet (Ausgleichsbuchung Soll 1900 / Haben Bank würde sonst verwaisen).
//  - Idempotent: raw_hash 'ember:<Bon-ID>' (Unique in Stash) + purchase.finDocId in Amber. Gebuchte Belege werden hier nie geändert/gelöscht.
// Einstellungen: state.settings.financeLink = { map: { <accountTag>: <Konto-ID> }, costObjectMap: { <accountTag>: <Kostenträger-ID> } } (nur beim Ändern geschrieben).
// =====================================================================

const FL_SESSION_KEY = 'fuel_flow_fin_session';
const FL_CLEARING_ACCOUNT = '1900';
// Vorschläge für die Zuordnung (nur wenn das Konto in Stash existiert), sonst muss gewählt werden
const FL_DEFAULT_MAP = {
  FOOD_STOCK: ['1400'],
  DIRECT_FOOD: ['4510'],
  DEPOSIT: ['1320'],
  OTHER: []
};
const flState = { email: '', accounts: null, costObjects: null, loading: false, loadFailed: false, busy: false, handoverBusyIds: new Set(), handoverErrors: {}, syncingStatus: false, statusLoaded: false, msg: '', msgErr: false, authStatus: 'unknown', authError: '', authModalOpen: false, authModalReason: '', mapOpen: false, incompleteOpen: false };
let _flMemSession = null;
let _flExpiredNotified = false;

function flStorageGet(key) {
  try {
    if (typeof localStorage !== 'undefined') return localStorage.getItem(key);
  } catch (e) {}
  return key === FL_SESSION_KEY && _flMemSession ? JSON.stringify(_flMemSession) : null;
}

function flStorageSet(key, val) {
  try {
    if (typeof localStorage !== 'undefined') { localStorage.setItem(key, val); return true; }
  } catch (e) {}
  return false;
}

function flStorageRemove(key) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
  } catch (e) {}
}

function flCfg() {
  const c = typeof getSyncConfig === 'function' ? getSyncConfig() : { url: '', anonKey: '' };
  return { url: String(c.url || '').replace(/\/$/, ''), anonKey: c.anonKey };
}

function flSession() {
  try {
    const raw = flStorageGet(FL_SESSION_KEY);
    const parsed = JSON.parse(raw || 'null');
    if (parsed && typeof parsed === 'object') {
      _flMemSession = parsed;
      return parsed;
    }
    return _flMemSession || null;
  } catch (e) {
    return _flMemSession || null;
  }
}

function flSaveSession(s) {
  _flMemSession = s || null;
  if (s) {
    flStorageSet(FL_SESSION_KEY, JSON.stringify(s));
    flState.authStatus = 'authenticated';
    flState.authError = '';
    _flExpiredNotified = false;
  } else {
    flStorageRemove(FL_SESSION_KEY);
  }
}

function flIsSessionExpired(s, skewSec = 60) {
  if (!s || !s.access_token) return true;
  const exp = Number(s.expires_at);
  if (!Number.isFinite(exp) || exp <= 0) return true;
  return exp - Math.floor(Date.now() / 1000) < skewSec;
}

function flIsAuthRejection(err) {
  if (!err) return false;
  if (err.status === 400 || err.status === 401 || err.status === 403) return true;
  const msg = String(err.message || err.code || '').toLowerCase();
  return /invalid_grant|refresh_token_not_found|invalid refresh token|jwt expired|unauthorized|invalid_token/.test(msg);
}

function flMarkSessionExpired(reasonText) {
  const prev = flSession();
  if (prev && prev.email && !flState.email) flState.email = prev.email;
  flSaveSession(null);
  flState.accounts = null;
  flState.costObjects = null;
  flState.loadFailed = false;
  flState.statusLoaded = false;
  flState.authStatus = 'expired';
  flState.authError = reasonText || (typeof t === 'function' ? t('fl.sessionExpired') : 'Sitzung abgelaufen – bitte neu anmelden.');
  if (typeof co2State !== 'undefined') {
    co2State.factors = null;
    co2State.costObjects = null;
    co2State.loadFailed = false;
  }
  if (!_flExpiredNotified) {
    _flExpiredNotified = true;
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('fl.sessionExpiredToast') : 'Stash-Sitzung abgelaufen – bitte neu anmelden.');
  }
  flRefreshVisibleAuthUi();
}

function flUpdateBackupModalStatus() {
  if (typeof document === 'undefined') return;
  const row = document.getElementById('backupFinStatusRow');
  if (!row) return;
  const s = flSession();
  const loggedIn = Boolean(s && (s.access_token || s.refresh_token));
  const expired = !loggedIn && flState.authStatus === 'expired';
  const esc = typeof invEsc === 'function' ? invEsc : (v => String(v || ''));
  const _t = typeof t === 'function' ? t : (k) => k;
  const label = loggedIn
    ? `${_t('fl.loggedIn')}${s.email ? ` (${esc(s.email)})` : ''}`
    : (expired ? _t('fl.expiredShort') : _t('fl.notLoggedIn'));
  const btn = loggedIn
    ? `<button type="button" onclick="flLogout()" class="text-[10px] text-zinc-400 hover:text-white underline">${_t('fl.logout')}</button>`
    : `<button type="button" onclick="flOpenAuthModal(${expired ? "'expired'" : "''"})" class="px-2 py-0.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-zinc-950 text-[10px] font-semibold">${expired ? _t('fl.reloginBtn') : _t('fl.loginBtn')}</button>`;
  row.innerHTML = `<span>Finance-Link (Stash):</span><span class="flex items-center gap-2"><span class="${loggedIn ? 'text-cyan-400' : (expired ? 'text-cyan-300' : 'text-zinc-500')}">${label}</span>${btn}</span>`;
}

function flRefreshVisibleAuthUi() {
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
  try {
    const mb = document.getElementById('modal-backdrop');
    if (mb && !mb.classList.contains('hidden')) {
      if (document.getElementById('flAuthModalRoot')) {
        flRenderAuthModal();
      } else if (typeof sfRenderExport === 'function' && (document.getElementById('flLoginBtn') || document.getElementById('flStatusMsg'))) {
        sfRenderExport();
      }
    }
    if (typeof flUpdateBackupModalStatus === 'function') flUpdateBackupModalStatus();
  } catch (e) {}
}

async function flAuth(body, grant) {
  const cfg = flCfg();
  if (!cfg.url || !cfg.anonKey) {
    const e = new Error(typeof t === 'function' ? t('fl.supaMissing') : 'Supabase-Konfiguration fehlt.');
    e.isConfigError = true;
    throw e;
  }
  const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=${grant}`, {
    method: 'POST', headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.access_token) {
    const e = new Error(j.error_description || j.msg || j.message || (typeof t === 'function' ? t('fl.loginFailedHttp', { s: res.status }) : `Anmeldung fehlgeschlagen (HTTP ${res.status})`));
    e.status = res.status;
    e.code = j.error || j.error_code || '';
    throw e;
  }
  const prev = flSession();
  const s = {
    access_token: j.access_token,
    refresh_token: j.refresh_token || (prev && prev.refresh_token) || '',
    expires_at: Math.floor(Date.now() / 1000) + (Number(j.expires_in) || 3600),
    email: (j.user && j.user.email) || flState.email || (prev && prev.email) || ''
  };
  flSaveSession(s);
  return s;
}

// gültiges Access-Token (bei Bedarf erneuert, Single-Flight bei parallelen Requests)
let _flRefreshPromise = null;
async function flRefreshSession(force = false) {
  const _t = typeof t === 'function' ? t : (k) => k;
  const s = flSession();
  if (!s) {
    flState.authStatus = flState.authStatus === 'expired' ? 'expired' : 'signed_out';
    throw new Error(_t('fl.notLoggedInErr'));
  }
  if (!force && !flIsSessionExpired(s, 60)) {
    flState.authStatus = 'authenticated';
    return s;
  }
  if (!s.refresh_token) {
    flMarkSessionExpired(_t('fl.sessionExpired'));
    throw new Error(_t('fl.sessionExpired'));
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    flState.authStatus = 'offline';
    throw new Error(_t('fl.offlineRefreshErr'));
  }
  if (!_flRefreshPromise) {
    _flRefreshPromise = flAuth({ refresh_token: s.refresh_token }, 'refresh_token')
      .catch(e => {
        if (flIsAuthRejection(e)) {
          flMarkSessionExpired(_t('fl.sessionExpired'));
          throw new Error(_t('fl.sessionExpired'));
        }
        flState.authStatus = 'network_error';
        throw e;
      })
      .finally(() => { _flRefreshPromise = null; });
  }
  return _flRefreshPromise;
}

async function flToken() {
  const s = await flRefreshSession(false);
  return s.access_token;
}

// Prüft beim App-Start / Online-Wechsel zuverlässig den Auth- & Session-Status
async function flEnsureSession({ silent = true, forceRefresh = false } = {}) {
  const s = flSession();
  if (!s) {
    if (flState.authStatus !== 'expired') flState.authStatus = 'signed_out';
    return null;
  }
  if (s.email && !flState.email) flState.email = s.email;
  if (!forceRefresh && !flIsSessionExpired(s, 60)) {
    flState.authStatus = 'authenticated';
    flState.authError = '';
    return s;
  }
  try {
    const refreshed = await flRefreshSession(forceRefresh);
    flRefreshVisibleAuthUi();
    return refreshed;
  } catch (e) {
    if (!silent) throw e;
    return null;
  }
}

async function flRest(path, { method = 'GET', body = null, prefer = '', _retried401 = false } = {}) {
  const cfg = flCfg();
  const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
    method,
    headers: { apikey: cfg.anonKey, Authorization: `Bearer ${await flToken()}`, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
    body: body == null ? undefined : JSON.stringify(body)
  });
  if (res.status === 401 && !_retried401) {
    try {
      await flRefreshSession(true);
      return flRest(path, { method, body, prefer, _retried401: true });
    } catch (refreshErr) {
      throw refreshErr;
    }
  }
  const j = await res.json().catch(() => null);
  if (!res.ok) { const e = new Error((j && (j.message || j.hint)) || `HTTP ${res.status}`); e.code = j && j.code; e.status = res.status; throw e; }
  return j;
}

function flMap() {
  const m = state.settings && state.settings.financeLink && state.settings.financeLink.map;
  return m && typeof m === 'object' ? m : {};
}

// Zuordnung eines Tags: gespeicherte Wahl, sonst erster vorhandener Vorschlag
function flAccountFor(tag) {
  const saved = flMap()[tag];
  const ids = new Set((flState.accounts || []).map(a => a.id));
  if (saved && ids.has(saved)) return saved;
  return (FL_DEFAULT_MAP[tag] || FL_DEFAULT_MAP.OTHER || []).find(id => ids.has(id)) || '';
}

function flSetMap(tag, id) {
  state.settings = state.settings || {};
  const f = state.settings.financeLink = state.settings.financeLink || {};
  f.map = f.map && typeof f.map === 'object' ? f.map : {};
  if (id) f.map[tag] = id; else delete f.map[tag];
  saveState();
  sfRenderExport();
}

function flCostObjectMap() {
  const m = state.settings && state.settings.financeLink && state.settings.financeLink.costObjectMap;
  return m && typeof m === 'object' ? m : {};
}

function flActiveCostObjects() {
  const list = flState.costObjects || (typeof co2State !== 'undefined' && Array.isArray(co2State.costObjects) ? co2State.costObjects : []);
  return list.filter(o => o && o.is_active !== false);
}

function flCostObjectLabel(o) {
  if (!o) return '';
  const code = o.code || o.id || '';
  const name = o.name || '';
  const isIa = String(code).toUpperCase().startsWith('IA_') || String(o.object_type || o.type || '').toUpperCase() === 'INTERNAL_ORDER';
  const base = (code && name && code !== name) ? `${code} · ${name}` : (code || name || String(o.id || ''));
  return isIa ? `${base} (IA)` : base;
}

// Standard-Kontierungsobjekt je Tag: gespeicherte Wahl, sonst passender Vorschlag (Pfand ohne Objekt)
function flCostObjectFor(tag) {
  const list = flActiveCostObjects();
  if (!list.length) return '';
  const map = flCostObjectMap();
  if (Object.prototype.hasOwnProperty.call(map, tag)) {
    const saved = map[tag];
    if (!saved) return ''; // explizit „kein Objekt“ gewählt
    if (list.some(o => String(o.id) === String(saved))) return String(saved);
  }
  if (tag === 'DEPOSIT' || tag === 'DIRECT_FOOD') return '';
  if (tag === 'FUEL') {
    const mob = list.find(o => /mobility|auto|pkw|fahrt|sprit|tank/i.test(`${o.default_sector || ''} ${o.name || ''} ${o.code || ''}`));
    if (mob) return String(mob.id);
  }
  const std = list.find(o => /1100-alltag|ernährung/i.test(`${o.code || ''} ${o.id || ''} ${o.name || ''}`));
  return std ? String(std.id) : '';
}

function flSetCostObjectMap(tag, id) {
  state.settings = state.settings || {};
  const f = state.settings.financeLink = state.settings.financeLink || {};
  f.costObjectMap = f.costObjectMap && typeof f.costObjectMap === 'object' ? f.costObjectMap : {};
  f.costObjectMap[tag] = id ? String(id) : '';
  saveState();
  sfRenderExport();
}

// ---------- Storno-Warteschlange ----------
const FL_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function flQueue() {
  const q = state.settings && state.settings.financeLink && state.settings.financeLink.pendingReversals;
  return Array.isArray(q) ? q : [];
}
function flQueueSet(list) {
  state.settings = state.settings || {};
  const f = state.settings.financeLink = state.settings.financeLink || {};
  if (list.length) f.pendingReversals = list; else delete f.pendingReversals;
}

// Aufruf beim Löschen eines Einkaufs: nur Bons, die nach Stash gebucht wurden, kommen in die Warteschlange
function flOnPurchaseDeleted(p) {
  try {
    if (!p || !p.finDocId) return;
    const q = flQueue().filter(e => e.id !== p.id);
    q.push({ id: p.id, finDocId: String(p.finDocId), hash: 'ember:' + p.id, label: [p.date, p.store, typeof invEur === 'function' ? invEur(p.totalAmount) : p.totalAmount].filter(Boolean).join(' · '), at: new Date().toISOString(), status: 'pending', note: '' });
    flQueueSet(q);
    if (flSession()) setTimeout(() => flProcessReversals(true).catch(() => {}), 0); // ohne Anmeldung bleibt es vorgemerkt
    else if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('fl.reversalPendingToast') : 'Stash-Beleg wird storniert, sobald du dich im Finanz-Export anmeldest.');
  } catch (e) { /* Löschen in Amber darf nie an Finance scheitern */ }
}

// ---------- Verbrauchsbelege (GI_CONSUMPTION / DIRECT_CONSUMPTION): bleiben intern in ember ----------
const FL_BLOCKED_CONSUMPTION_SOURCES = new Set(['ember_consumption', 'ember_household', 'ember_waste_551']);

function flOnConsumptionDocPosted(doc) {
  try {
    if (!doc || !doc.docId || doc.isReversed || doc.movementType === 'REVERSAL') return null;
    if (doc.movementType !== 'GI_CONSUMPTION' && doc.movementType !== 'DIRECT_CONSUMPTION') return null;
    // Verbrauchsbelege werden ausschließlich intern in ember geführt (kein Stash-Finanztransfer).
    if (!doc.finDocId) doc.finStatus = 'internal_only';
    if (doc.finPayload) delete doc.finPayload;
    return doc.finStatus || 'internal_only';
  } catch (e) { return null; }
}

function flOnConsumptionDocReversed(origDoc, revDoc) {
  try {
    if (!origDoc || !origDoc.docId) return;
    const revId = revDoc && revDoc.docId ? revDoc.docId : null;
    if (origDoc.finStatus === 'pending' || origDoc.finStatus === 'internal_only') {
      origDoc.finStatus = 'cancelled';
      if (origDoc.finPayload) delete origDoc.finPayload;
      origDoc.finReversedByDocId = revId;
      return;
    }
    if (!origDoc.finDocId) return;
    origDoc.finStatus = 'reversing';
    origDoc.finReversedByDocId = revId;
    const q = flQueue().filter(e => e.id !== origDoc.docId);
    q.push({
      id: origDoc.docId,
      finDocId: String(origDoc.finDocId),
      hash: `ember_cons:${origDoc.docId}`,
      label: typeof t === 'function' ? t('fl.revLabel', { id: origDoc.docId, lbl: origDoc.referenceLabel || t('fl.consumption') }) : `Storno ${origDoc.docId}: ${origDoc.referenceLabel || 'Verbrauch'}`,
      at: new Date().toISOString(),
      status: 'pending',
      note: ''
    });
    flQueueSet(q);
    if (flSession()) setTimeout(() => flProcessReversals(true).catch(() => {}), 0);
  } catch (e) { /* Storno in Amber darf nie an Finance scheitern */ }
}

async function flPostConsumptionDocs() {
  // Guard: Verbrauchsbelege dürfen nicht nach Stash übergeleitet werden (nur Einkaufs-/Kassenbon-Belege).
  return { ok: 0, dup: 0, fail: 0 };
}

async function flProcessReversals(auto = false) {
  const q = flQueue().map(e => ({ ...e }));
  const todo = q.filter(e => e.status !== 'blocked' || !auto);
  if (!todo.length) return;
  let done = 0, blocked = 0, failed = 0, firstErr = '';
  for (const e of todo) {
    try {
      let docId = FL_UUID.test(e.finDocId) ? e.finDocId : null;
      if (!docId) { // ID unbekannt (Duplikat-Verknüpfung): über die Duplikatsperre finden
        const f = await flRest(`fin_documents?select=id&raw_hash=eq.${encodeURIComponent(e.hash)}&limit=1`);
        docId = f && f[0] ? f[0].id : null;
      }
      const docs = docId ? await flRest(`fin_documents?select=id,status&id=eq.${docId}&limit=1`) : [];
      const doc = docs && docs[0];
      if (!doc || doc.status === 'reversed') { e.status = 'done'; done++; continue; }  // nie angelegt oder schon storniert
      if (doc.status !== 'open') {
        e.status = 'blocked'; blocked++;
        e.note = typeof t === 'function' ? t('fl.clearedBlockedNote') : 'Bereits mit einem Bankumsatz ausgeglichen – bitte in Stash prüfen und dort stornieren.';
        continue;
      }
      await flRest('rpc/fin_reverse_document', { method: 'POST', body: { p_doc_id: doc.id } });
      e.status = 'done'; done++;
    } catch (err) {
      failed++; if (!firstErr) firstErr = err.message || String(err);
    }
  }
  flQueueSet(q.filter(e => e.status !== 'done'));
  saveState();
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const parts = [];
  if (done) parts.push(_t('fl.revDone', { n: done }));
  if (blocked) parts.push(_t('fl.revBlocked', { n: blocked }));
  if (failed) parts.push(_t('fl.revFailed', { n: failed, err: firstErr }));
  const text = parts.join(' · ');
  if (typeof showToast === 'function' && text) showToast('Finance: ' + text);
  if (!auto) flMsg(text || _t('fl.nothingReverse'), failed > 0 || blocked > 0);
  else if (text) { flState.msg = text; flState.msgErr = failed > 0 || blocked > 0; } // kein Re-Render: der Export-Dialog ist evtl. nicht offen
}

function flDiscardReversal(id) {
  flQueueSet(flQueue().filter(e => e.id !== id));
  saveState();
  sfRenderExport();
}

function flMsg(text, err = false) {
  flState.msg = text;
  flState.msgErr = err;
  if (typeof document !== 'undefined' && document.getElementById('flAuthModalRoot')) {
    flRenderAuthModal();
  } else if (typeof sfRenderExport === 'function') {
    sfRenderExport();
  }
}

function flSetProgress(text) {
  flState.msg = text; flState.msgErr = false;
  const el = document.getElementById('flStatusMsg');
  if (el) { el.className = 'text-[11px] text-cyan-300'; el.textContent = text; }
  const mel = document.getElementById('flModalStatusMsg');
  if (mel) { mel.className = 'text-[11px] text-cyan-300'; mel.textContent = text; }
}

async function flLogin(opts = {}) {
  if (flState.busy) return;
  const fromModal = Boolean(opts && opts.fromModal);
  const emailEl = document.getElementById(fromModal ? 'flModalEmail' : 'flEmail') || document.getElementById('flEmail') || document.getElementById('flModalEmail');
  const pwEl = document.getElementById(fromModal ? 'flModalPw' : 'flPw') || document.getElementById('flPw') || document.getElementById('flModalPw');
  const email = (emailEl ? emailEl.value : '') || '';
  const pw = (pwEl ? pwEl.value : '') || '';
  flState.email = email.trim();
  const _t = typeof t === 'function' ? t : (k, p) => k;
  if (!flState.email || !pw) return flMsg(_t('fl.enterEmailPw'), true);
  flState.busy = true;
  const btn = document.getElementById(fromModal ? 'flModalLoginBtn' : 'flLoginBtn');
  if (btn) { btn.disabled = true; btn.textContent = _t('fl.loggingIn'); }
  flSetProgress(_t('fl.loggingInStash'));
  try {
    await flAuth({ email: flState.email, password: pw }, 'password');
    flState.loadFailed = false;
    if (typeof co2State !== 'undefined') co2State.loadFailed = false;
    flSetProgress(_t('fl.loadingMaster'));
    await Promise.allSettled([
      flLoadAccounts(true),
      typeof co2LoadMeta === 'function' ? co2LoadMeta(true).catch(() => {}) : Promise.resolve()
    ]);
    flState.msg = '';
    flState.msgErr = false;
  } catch (e) {
    flState.busy = false;
    return flMsg(e.message || _t('fl.loginFailed'), true);
  }
  flState.busy = false;
  if (fromModal) {
    flState.authModalOpen = false;
    flState.authModalReason = '';
    if (typeof closeModal === 'function') closeModal();
    if (typeof showToast === 'function') showToast(_t('fl.loggedInAs', { email: flState.email }));
  } else if (typeof sfRenderExport === 'function') {
    sfRenderExport();
  }
  if (typeof flUpdateBackupModalStatus === 'function') flUpdateBackupModalStatus();
  if (typeof render === 'function') { try { render(); } catch (_) {} }
  // Nachgelagerte Syncs/Stornos parallel im Hintergrund ausführen, ohne das Login-UI zu blockieren
  const bg = [];
  if (flQueue().length) bg.push(flProcessReversals(true).catch(() => {}));
  if (typeof co2ProcessDeletes === 'function') bg.push(co2ProcessDeletes().catch(() => {}));
  if (typeof hhSyncPending === 'function') bg.push(hhSyncPending(true).catch(() => {}));
  if (typeof wlSyncPending === 'function') bg.push(wlSyncPending(true).catch(() => {}));
  if (typeof dmsFlushQueue === 'function') bg.push(dmsFlushQueue({ silent: true }).catch(() => {}));
  if (bg.length) Promise.allSettled(bg).then(() => {
    if (flSession() && typeof document !== 'undefined' && document.getElementById('modal-backdrop') && !document.getElementById('modal-backdrop').classList.contains('hidden')) {
      if (typeof sfRenderExport === 'function' && (document.getElementById('flLoginBtn') || document.getElementById('flStatusMsg'))) sfRenderExport();
    }
    if (typeof render === 'function') { try { render(); } catch (_) {} }
  });
}

function flLogout() {
  flSaveSession(null);
  flState.accounts = null;
  flState.costObjects = null;
  flState.loadFailed = false;
  flState.statusLoaded = false;
  flState.syncingStatus = false;
  flState.msg = '';
  flState.msgErr = false;
  flState.authStatus = 'signed_out';
  flState.authError = '';
  if (typeof co2State !== 'undefined') { co2State.factors = null; co2State.costObjects = null; co2State.loadFailed = false; co2State.msg = ''; }
  flRefreshVisibleAuthUi();
  if (typeof render === 'function') { try { render(); } catch (_) {} }
}

function flOpenAuthModal(reason = '') {
  flState.authModalOpen = true;
  flState.authModalReason = reason || (flState.authStatus === 'expired' ? 'expired' : '');
  flState.msg = '';
  flState.msgErr = false;
  flRenderAuthModal();
}

function flRenderAuthModal() {
  if (typeof openModal !== 'function') return;
  const _t = typeof t === 'function' ? t : (k) => k;
  const isExpired = flState.authModalReason === 'expired' || flState.authStatus === 'expired';
  const inp = 'w-full bg-zinc-950 border border-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-400/60';
  const esc = typeof invEsc === 'function' ? invEsc : (s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
  openModal(`
    <div id="flAuthModalRoot" class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-base font-semibold text-white">${isExpired ? _t('fl.renewTitle') : _t('fl.loginBtn')}</h3>
        <button type="button" onclick="flState.authModalOpen=false; closeModal()" aria-label="${esc(_t('fe.close'))}" class="text-zinc-400 hover:text-white px-1">✕</button>
      </div>
      ${isExpired ? `<div class="rounded-xl bg-cyan-500/15 border border-cyan-500/35 px-3 py-2 text-[11px] text-cyan-200">${esc(flState.authError || _t('fl.authExpiredDefault'))}</div>` : ''}
      <p class="text-[11px] text-zinc-400">${_t('fl.authDesc')}</p>
      <div class="space-y-2">
        <input id="flModalEmail" type="email" autocomplete="username" placeholder="${esc(_t('fl.phEmail'))}" value="${esc(flState.email)}"
          onkeydown="if(event.key==='Enter'){ const p=document.getElementById('flModalPw'); if(p) p.focus(); }"
          ${flState.busy ? 'disabled' : ''} class="${inp}">
        <input id="flModalPw" type="password" autocomplete="current-password" placeholder="${esc(_t('fl.phPassword'))}"
          onkeydown="if(event.key==='Enter') flLogin({ fromModal: true })"
          ${flState.busy ? 'disabled' : ''} class="${inp}">
      </div>
      <div id="flModalStatusMsg" class="text-[11px] ${flState.msg ? (flState.msgErr ? 'text-rose-300' : 'text-cyan-300') : 'hidden'}">${flState.msg ? esc(flState.msg) : ''}</div>
      <div class="flex gap-2 pt-1">
        <button id="flModalLoginBtn" type="button" onclick="flLogin({ fromModal: true })" ${flState.busy ? 'disabled' : ''}
          class="flex-1 py-2.5 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold disabled:opacity-50">
          ${flState.busy ? _t('fl.loggingIn') : (isExpired ? _t('fl.relogin') : _t('fl.login'))}
        </button>
        <button type="button" onclick="flState.authModalOpen=false; closeModal()" class="px-4 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium">${_t('fe.cancel')}</button>
      </div>
    </div>
  `);
}

function flAgeDays(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr || ''));
  if (!m) return 0;
  const dt = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.floor((today - dt) / 86400000));
}

function flGetStashSnapshotLines(p) {
  if (!p || !p.finStashSnapshot || !Array.isArray(p.finStashSnapshot.items)) return null;
  return p.finStashSnapshot.items;
}

function flEvaluatePurchaseStatus(p, header = null, splits = null) {
  if (!p) {
    return {
      bookedInStash: false, reversed: false, skipped: false, zeroAmount: true,
      splitsComplete: false, clearingOpen1900: false,
      isPendingBooking: false, isResyncNeeded: false, isOpenAttention: false,
      missingAccountCount: 0, missingCostObjectCount: 0, incompleteReasons: [],
      age: 0, overdue: false, status: 'none', label: '', cls: ''
    };
  }
  const amt = header ? Number(header.totalAmount) : Number(p.totalAmount);
  const zeroAmount = Math.abs(amt || 0) < 0.005;
  const skipped = !!p.finSkipped;
  const reversed = p.finStatus === 'reversed';
  const eligible = typeof sfIsEmberStashEligible === 'function' ? sfIsEmberStashEligible(p) : true;
  const bookedInStash = Boolean(p.finDocId) && !reversed;
  const clearingOpen1900 = bookedInStash && p.finStatus === 'open';
  const age = flAgeDays(p.date);
  const overdue = clearingOpen1900 && age > 14;

  // Quelle für Split-Prüfung: Bei gebuchten Bons mit Stash-Snapshot immer der echte Stash-Stand
  const snapLines = bookedInStash ? flGetStashSnapshotLines(p) : null;
  let splitSource = [];
  if (snapLines !== null) {
    splitSource = snapLines;
  } else if (Array.isArray(splits) && splits.length) {
    splitSource = splits;
  } else if (Array.isArray(p.finAllocations) && p.finAllocations.length) {
    splitSource = p.finAllocations;
  } else if (Array.isArray(p.splits) && p.splits.length) {
    splitSource = p.splits;
  }

  let missingAccountCount = 0;
  let missingCostObjectCount = 0;
  const incompleteReasons = [];
  const hasLoadedAccounts = Array.isArray(flState.accounts) && flState.accounts.length > 0;
  const activeCostObjs = typeof flActiveCostObjects === 'function' ? flActiveCostObjects() : [];
  const accById = new Map(hasLoadedAccounts ? flState.accounts.map(a => [String(a.id), a]) : []);

  if (bookedInStash) {
    if (snapLines !== null) {
      if (!snapLines.length) {
        missingAccountCount = 1;
        incompleteReasons.push(typeof t === 'function' ? t('fl.noStashItems') : 'Keine Aufwands-/Split-Positionen in Stash gefunden');
      } else {
        snapLines.forEach(line => {
          const accId = String(line.account_id || line.accountId || '').trim();
          const coId = String(line.cost_object_id || line.costObjectId || '').trim();
          if (!accId || flIsSummaryAccount(accById.get(accId) || accId)) {
            missingAccountCount++;
          } else if (hasLoadedAccounts && !accById.has(accId)) {
            missingAccountCount++;
          }
          if (line.needsCostAssignment && !coId) {
            missingCostObjectCount++;
          }
        });
      }
      // Falls lokal für DIRECT_FOOD/needsCostAssignment markiert wurde, aber Stash nun gültige Kostenstelle hat, gilt Stash!
      const allLinesHaveCo = snapLines.length > 0 && snapLines.every(line => Boolean(String(line.cost_object_id || line.costObjectId || '').trim()));
      if (!allLinesHaveCo && p.finNeedsCostAssignment && missingCostObjectCount === 0) {
        // Prüfen, ob noch eine Position ohne Kostenstelle in Stash existiert
        const hasMissingCo = snapLines.some(line => !String(line.cost_object_id || line.costObjectId || '').trim());
        if (hasMissingCo && activeCostObjs.length > 0) missingCostObjectCount++;
      }
    } else {
      // Kein Snapshot geladen (z. B. vor dem ersten „Status abgleichen“ oder Offline)
      if (p.finNeedsCostAssignment && activeCostObjs.length > 0) {
        missingCostObjectCount = 1;
      }
      if (splitSource.length) {
        splitSource.forEach(s => {
          const accId = String(s.accountId || s.account_id || (s.accountTag ? flAccountFor(s.accountTag) : '') || '').trim();
          if (s.accountTag && !accId && hasLoadedAccounts) missingAccountCount++;
        });
      }
    }
  } else if (!reversed && !skipped && !zeroAmount && splitSource.length) {
    splitSource.forEach(s => {
      const accId = String(s.accountId || s.account_id || (s.accountTag ? flAccountFor(s.accountTag) : '') || '').trim();
      const coId = String(s.costObjectId !== undefined ? s.costObjectId : (s.cost_object_id !== undefined ? s.cost_object_id : (s.accountTag ? flCostObjectFor(s.accountTag) : '')) || '').trim();
      if (!accId || flIsSummaryAccount(accById.get(accId) || accId)) {
        missingAccountCount++;
      }
      if ((s.needsCostAssignment || s.accountTag === 'DIRECT_FOOD') && !coId && activeCostObjs.length > 0) {
        missingCostObjectCount++;
      }
    });
  }

  const _t = typeof t === 'function' ? t : (k, p) => k;
  const _sfx = n => n === 1 ? '' : (typeof getLang === 'function' && getLang() === 'en' ? 's' : 'en');
  if (missingAccountCount > 0 && !incompleteReasons.length) {
    incompleteReasons.push(_t('fl.missingAccCount', { n: missingAccountCount, sfx: _sfx(missingAccountCount) }));
  }
  if (missingCostObjectCount > 0) {
    incompleteReasons.push(_t('fl.missingCoCount', { n: missingCostObjectCount, sfx: _sfx(missingCostObjectCount) }));
  }
  const splitsComplete = missingAccountCount === 0 && missingCostObjectCount === 0;
  const isPendingBooking = !bookedInStash && !reversed && !skipped && !zeroAmount && eligible;
  const isResyncNeeded = bookedInStash && !p.finStashSnapshot && Boolean(flResolveVersionInfo(p, header, splits).isResync);
  const isOpenAttention = isPendingBooking || (bookedInStash && !splitsComplete);

  let status = 'none', label = '', cls = '';
  if (!p.finDocId) {
    if (skipped) {
      status = 'skipped'; label = _t('fl.stSkipped'); cls = 'bg-zinc-800/80 text-zinc-400 border-zinc-700/80';
    } else if (!zeroAmount && eligible) {
      status = 'unbooked'; label = _t('fl.stUnbooked'); cls = 'bg-zinc-800/80 text-zinc-400 border-zinc-700/80';
    }
  } else if (reversed) {
    status = 'reversed'; label = _t('fl.stReversed'); cls = 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  } else if (p.finStatus === 'cleared') {
    status = 'cleared'; label = _t('fl.stCleared'); cls = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  } else if (p.finStatus === 'open') {
    if (overdue) {
      status = 'open'; label = _t('fl.stOpenOverdue', { d: age }); cls = 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35';
    } else {
      status = 'open'; label = _t('fl.stOpen'); cls = 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    }
  } else {
    status = 'unknown'; label = _t('fl.stBooked'); cls = 'bg-zinc-800 text-zinc-300 border-zinc-700';
  }

  return {
    bookedInStash, reversed, skipped, zeroAmount, eligible,
    splitsComplete, clearingOpen1900,
    isPendingBooking, isResyncNeeded, isOpenAttention,
    missingAccountCount, missingCostObjectCount, incompleteReasons,
    age, overdue, status, label, cls,
    hasStashSnapshot: snapLines !== null
  };
}

function flSummarizeExportStatus(ex) {
  const byId = new Map((state.purchases || []).map(p => [p.id, p]));
  const splitsByRec = new Map();
  ((ex && ex.splits) || []).forEach(s => {
    if (!s || !s.receiptId) return;
    const arr = splitsByRec.get(s.receiptId) || [];
    arr.push(s);
    splitsByRec.set(s.receiptId, arr);
  });
  const res = {
    total: 0, booked: 0, pendingBooking: 0, pendingResync: 0, incompleteSplits: 0,
    clearingOpen1900: 0, cleared: 0, reversed: 0, unknown: 0,
    openAttention: 0, overdue: 0,
    pendingHeaders: [], resyncHeaders: [], incompleteHeaders: [], attentionHeaders: []
  };
  ((ex && ex.headers) || []).forEach(h => {
    const p = byId.get(h.id);
    if (!p || p.excludedFromEmber || p.deleted_at || p.finSkipped) return;
    const amt = Number(h.totalAmount);
    if (Math.abs(amt || 0) < 0.005) return;
    const st = flEvaluatePurchaseStatus(p, h, splitsByRec.get(h.id) || []);
    res.total++;
    if (st.bookedInStash) res.booked++;
    if (st.isPendingBooking) { res.pendingBooking++; res.pendingHeaders.push(h); }
    if (st.isResyncNeeded) { res.pendingResync++; res.resyncHeaders.push(h); }
    if (st.bookedInStash && !st.splitsComplete) { res.incompleteSplits++; res.incompleteHeaders.push(h); }
    if (st.clearingOpen1900) res.clearingOpen1900++;
    if (st.status === 'cleared') res.cleared++;
    else if (st.status === 'reversed') res.reversed++;
    else if (st.status === 'unknown') res.unknown++;
    if (st.overdue) res.overdue++;
    if (st.isOpenAttention) { res.openAttention++; res.attentionHeaders.push(h); }
  });
  return res;
}

function flPurchaseStatusInfo(p) {
  if (!p) return null;
  const st = flEvaluatePurchaseStatus(p);
  if (st.status === 'none') return null;
  return {
    status: st.status,
    label: st.label,
    cls: st.cls,
    overdue: st.overdue,
    age: st.age,
    bookedInStash: st.bookedInStash,
    splitsComplete: st.splitsComplete,
    clearingOpen1900: st.clearingOpen1900,
    incompleteReasons: st.incompleteReasons,
    isOpenAttention: st.isOpenAttention
  };
}

function flUpdateArchiveStashBtn() {
  const btn = document.getElementById('invArchiveStashBtn');
  if (!btn) return;
  btn.disabled = !!flState.syncingStatus;
  btn.textContent = flState.syncingStatus ? '…' : '↻ Stash';
}

function flSyncStatusFromArchive() {
  return flSyncStatus(true, { toast: true });
}

function flShowStatusHelp(focusStatus = '') {
  if (typeof openModal !== 'function') return;
  const _t = typeof t === 'function' ? t : (k) => k;
  const items = [
    {
      key: 'unbooked',
      badge: _t('fl.stUnbooked'),
      cls: 'bg-zinc-800/80 text-zinc-400 border-zinc-700/80',
      why: _t('fl.helpUnbookedWhy'),
      next: _t('fl.helpUnbookedNext')
    },
    {
      key: 'incomplete',
      badge: _t('fl.helpIncompleteBadge'),
      cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
      why: _t('fl.helpIncompleteWhy'),
      next: _t('fl.helpIncompleteNext')
    },
    {
      key: 'open',
      badge: _t('fl.stOpen'),
      cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
      why: _t('fl.helpOpenWhy'),
      next: _t('fl.helpOpenNext')
    },
    {
      key: 'cleared',
      badge: _t('fl.stCleared'),
      cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      why: _t('fl.helpClearedWhy'),
      next: _t('fl.helpClearedNext')
    },
    {
      key: 'reversed',
      badge: _t('fl.stReversed'),
      cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
      why: _t('fl.helpReversedWhy'),
      next: _t('fl.helpReversedNext')
    },
    {
      key: 'unknown',
      badge: _t('fl.stBooked'),
      cls: 'bg-zinc-800 text-zinc-300 border-zinc-700',
      why: _t('fl.helpUnknownWhy'),
      next: _t('fl.helpUnknownNext')
    },
    {
      key: 'skipped',
      badge: _t('fl.stSkipped'),
      cls: 'bg-zinc-800/80 text-zinc-400 border-zinc-700/80',
      why: _t('fl.helpSkippedWhy'),
      next: _t('fl.helpSkippedNext')
    }
  ];
  const loggedIn = !!flSession();
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${_t('fl.helpTitle')}</h3>
          <p class="text-[11px] text-zinc-400">${_t('fl.helpSub')}</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${!loggedIn ? `<div class="rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-2.5 py-2 text-[11px] text-cyan-200">${_t('fl.helpLoggedOut')}</div>` : ''}
      <div class="space-y-2 max-h-[55vh] overflow-y-auto pr-0.5">
        ${items.map(it => {
          const active = focusStatus && it.key === focusStatus;
          return `<div class="rounded-2xl border p-2.5 space-y-1 ${active ? 'border-sky-400/70 bg-sky-500/10' : 'border-border bg-zinc-900/90'}">
            <div><span class="inline-block px-1.5 py-0.5 rounded-md border text-[10px] font-semibold ${it.cls}">${invEsc(it.badge)}</span></div>
            <p class="text-[11px] text-zinc-300"><span class="text-zinc-400 font-semibold">${_t('fl.why')}</span> ${invEsc(it.why)}</p>
            <p class="text-[11px] text-zinc-300"><span class="text-sky-300 font-semibold">${_t('fl.nextStep')}</span> ${invEsc(it.next)}</p>
          </div>`;
        }).join('')}
      </div>
      <div class="flex gap-2">
        ${typeof sfOpenExportModal === 'function' ? `<button type="button" onclick="closeModal(); sfOpenExportModal()" class="flex-1 py-2 rounded-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-xs font-semibold">${_t('fl.openExport')}</button>` : ''}
        <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold">${_t('fe.close')}</button>
      </div>
    </div>
  `);
}

function flNormMerchant(s) {
  return String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function flDateDiffDays(a, b) {
  const ma = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(a || ''));
  const mb = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(b || ''));
  if (!ma || !mb) return 9999;
  const da = Date.UTC(Number(ma[1]), Number(ma[2]) - 1, Number(ma[3]));
  const db = Date.UTC(Number(mb[1]), Number(mb[2]) - 1, Number(mb[3]));
  return Math.round((da - db) / 86400000);
}

async function flSyncStatus(silent = false, opts = {}) {
  if (flState.syncingStatus || !flSession()) return;
  const candidates = (state.purchases || []).filter(p => p && !p.excludedFromEmber && !p.deleted_at && !p.finSkipped && (p.finDocId || Number(p.totalAmount) > 0));
  if (!candidates.length) { flState.statusLoaded = true; if (!silent) flMsg(typeof t === 'function' ? t('fl.noReceiptsYet') : 'Noch keine Bons vorhanden.'); return; }
  flState.syncingStatus = true;
  flUpdateArchiveStashBtn();
  if (!silent) sfRenderExport();
  try {
    const [rows, merchantRows] = await Promise.all([
      flRest('fin_documents?select=id,raw_hash,status,doc_date,total_amount,source,merchant_id,dms_ref&order=doc_date.desc&limit=1000')
        .catch(e => /dms_ref/i.test(e && e.message || '')
          ? flRest('fin_documents?select=id,raw_hash,status,doc_date,total_amount,source,merchant_id&order=doc_date.desc&limit=1000')
          : Promise.reject(e)),
      flRest('fin_merchants?select=id,name&limit=1000').catch(() => [])
    ]);
    const merchantById = new Map();
    (merchantRows || []).forEach(m => { if (m && m.id && m.name) merchantById.set(String(m.id), flNormMerchant(m.name)); });
    const byId = new Map();
    const byHash = new Map();
    const activeDocs = [];
    (rows || []).forEach(r => {
      if (!r) return;
      if (r.id) byId.set(String(r.id), r);
      if (r.raw_hash) byHash.set(String(r.raw_hash), r);
      if (r.status !== 'reversed') activeDocs.push(r);
    });
    const consumedDocIds = new Set();
    const nowIso = new Date().toISOString();
    let changed = false;
    const tot = { cleared: 0, open: 0, reversed: 0, overdue: 0, incomplete: 0 };
    const arch = { cleared: 0, open: 0, reversed: 0, overdue: 0 };
    const eat = { cleared: 0, open: 0, reversed: 0, overdue: 0 };
    const isEatOutFn = typeof invIsEatOutPurchase === 'function' ? invIsEatOutPurchase : () => false;
    const unmatched = [];
    const missingDmsPurs = [];
    const matchedPairs = [];
    candidates.forEach(p => {
      const doc = (p.finDocId && FL_UUID.test(String(p.finDocId)) ? byId.get(String(p.finDocId)) : null) || byHash.get('ember:' + p.id);
      if (!doc) {
        if (!p.finDocId && Number(p.totalAmount) > 0) unmatched.push(p);
        return;
      }
      if (doc.id) consumedDocIds.add(String(doc.id));
      if ((!p.finDocId || !FL_UUID.test(String(p.finDocId))) && doc.id) { p.finDocId = String(doc.id); changed = true; }
      if (p.finStatus !== doc.status) { p.finStatus = doc.status; changed = true; }
      p.finStatusAt = nowIso;
      if (doc.id) matchedPairs.push({ p, doc });
      if (p.dmsRef && doc.id && !doc.dms_ref && doc.status !== 'reversed') missingDmsPurs.push(p);
      const bucket = isEatOutFn(p) ? eat : arch;
      if (doc.status === 'cleared') { tot.cleared++; bucket.cleared++; }
      else if (doc.status === 'reversed') { tot.reversed++; bucket.reversed++; }
      else if (doc.status === 'open') {
        tot.open++; bucket.open++;
        if (flAgeDays(p.date) > 14) { tot.overdue++; bucket.overdue++; }
      }
    });
    // Zweiter Durchgang: Bereits in Stash vorhandene Belege per Betrag + Datum (±3 Tage) + Händler zuordnen
    unmatched.forEach(p => {
      const pAmt = Number(p.totalAmount) || 0;
      const pMerch = flNormMerchant(p.store || (p.header && p.header.merchant));
      let best = null;
      let bestScore = -1;
      for (const doc of activeDocs) {
        if (!doc.id || consumedDocIds.has(String(doc.id))) continue;
        if (Math.abs((Number(doc.total_amount) || 0) - pAmt) >= 0.01) continue;
        const diff = Math.abs(flDateDiffDays(doc.doc_date, p.date));
        if (diff > 3) continue;
        const dMerch = doc.merchant_id ? (merchantById.get(String(doc.merchant_id)) || '') : '';
        if (pMerch && dMerch) {
          if (pMerch !== dMerch && !pMerch.includes(dMerch) && !dMerch.includes(pMerch)) continue;
        } else if (diff > (doc.source === 'ember_receipt' ? 1 : 0)) {
          continue;
        }
        const score = (doc.source === 'ember_receipt' ? 10 : 0) + (pMerch && dMerch ? 5 : 0) + (3 - diff);
        if (score > bestScore) { bestScore = score; best = doc; }
      }
      if (!best) return;
      consumedDocIds.add(String(best.id));
      p.finDocId = String(best.id);
      p.finStatus = best.status || 'open';
      p.finStatusAt = nowIso;
      p.finMatchedBy = 'stash_sync';
      matchedPairs.push({ p, doc: best });
      changed = true;
      if (p.dmsRef && !best.dms_ref && best.status !== 'reversed') missingDmsPurs.push(p);
      const bucket = isEatOutFn(p) ? eat : arch;
      if (best.status === 'cleared') { tot.cleared++; bucket.cleared++; }
      else if (best.status === 'open') {
        tot.open++; bucket.open++;
        if (flAgeDays(p.date) > 14) { tot.overdue++; bucket.overdue++; }
      }
    });
    // Dritter Durchgang (Re-Sync der Kontierung): Split-Positionen (fin_document_items) für alle gebuchten/gematchten Bons neu laden
    let itemsFetchFailed = false;
    const docIdsToFetch = [...new Set(matchedPairs.map(x => String(x.doc.id)).filter(id => FL_UUID.test(id)))];
    const itemsByDoc = new Map();
    if (docIdsToFetch.length) {
      const CHUNK = 40;
      for (let i = 0; i < docIdsToFetch.length; i += CHUNK) {
        const chunk = docIdsToFetch.slice(i, i + CHUNK);
        try {
          const inList = chunk.map(encodeURIComponent).join(',');
          const itemRows = await flRest(`fin_document_items?select=id,document_id,account_id,cost_object_id,amount,description&document_id=in.(${inList})&limit=2000`);
          if (Array.isArray(itemRows)) {
            chunk.forEach(id => { if (!itemsByDoc.has(id)) itemsByDoc.set(id, []); });
            itemRows.forEach(it => {
              if (!it || !it.document_id) return;
              const k = String(it.document_id);
              const arr = itemsByDoc.get(k) || [];
              arr.push(it);
              itemsByDoc.set(k, arr);
            });
          }
        } catch (itemErr) {
          itemsFetchFailed = true;
          console.warn('Kontierungen (fin_document_items) konnten nicht vollständig geladen werden:', itemErr && itemErr.message ? itemErr.message : itemErr);
        }
      }
    }
    const hasLoadedAccounts = Array.isArray(flState.accounts) && flState.accounts.length > 0;
    const accById = new Map(hasLoadedAccounts ? flState.accounts.map(a => [String(a.id), a]) : []);
    matchedPairs.forEach(({ p, doc }) => {
      const docId = String(doc.id);
      if (!itemsByDoc.has(docId)) return; // Bei Fehler bestehenden Snapshot unangetastet lassen!
      const rawItems = itemsByDoc.get(docId) || [];
      // Verrechnungskonto 1900 (Gegenzeile) aus Split-Liste herausfiltern, aber Clearing-Status separat merken
      const nonClearingItems = rawItems
        .filter(it => String(it.account_id || '') !== FL_CLEARING_ACCOUNT)
        .map(it => ({
          id: it.id ? String(it.id) : '',
          account_id: it.account_id ? String(it.account_id) : '',
          cost_object_id: it.cost_object_id ? String(it.cost_object_id) : '',
          amount: Math.round((Number(it.amount) || 0) * 100) / 100,
          description: String(it.description || '').trim()
        }))
        .sort((a, b) => a.account_id.localeCompare(b.account_id) || a.amount - b.amount || a.description.localeCompare(b.description));
      let missingAcc = 0;
      if (!nonClearingItems.length && doc.status !== 'reversed') {
        missingAcc = 1;
      } else {
        nonClearingItems.forEach(it => {
          if (!it.account_id || flIsSummaryAccount(accById.get(it.account_id) || it.account_id)) missingAcc++;
          else if (hasLoadedAccounts && !accById.has(it.account_id)) missingAcc++;
        });
      }
      const nextSnap = {
        docId,
        status: doc.status,
        syncedAt: nowIso,
        items: nonClearingItems,
        clearingOpen1900: doc.status === 'open',
        splitsComplete: doc.status === 'reversed' ? true : (missingAcc === 0),
        missingAccountCount: missingAcc
      };
      const prevSnap = p.finStashSnapshot;
      const prevKey = prevSnap ? JSON.stringify({ d: prevSnap.docId, s: prevSnap.status, i: prevSnap.items, c: prevSnap.splitsComplete }) : '';
      const nextKey = JSON.stringify({ d: nextSnap.docId, s: nextSnap.status, i: nextSnap.items, c: nextSnap.splitsComplete });
      p.finStashSnapshot = nextSnap;
      // Lokale Legacy-Markierung bereinigen, sobald Stash gültige Konten & Kostenstellen liefert
      if (doc.status !== 'reversed' && nonClearingItems.length) {
        const hasMissingCo = nonClearingItems.some(it => !it.cost_object_id);
        const nextNeedsCo = hasMissingCo && p.finNeedsCostAssignment === true;
        if (p.finNeedsCostAssignment && !hasMissingCo) {
          delete p.finNeedsCostAssignment;
          changed = true;
        } else if (nextNeedsCo !== Boolean(p.finNeedsCostAssignment)) {
          changed = true;
        }
      }
      if (prevKey !== nextKey) changed = true;
      if (!nextSnap.splitsComplete && doc.status !== 'reversed') tot.incomplete++;
    });
    flState.statusLoaded = true;
    if (changed) saveState();
    // Ggf. offene Read-Only-Ansicht im Finanz-Export sofort mit frischen Stash-Splits aktualisieren
    if (typeof sfRefreshAllocIfOpen === 'function') {
      try { sfRefreshAllocIfOpen(); } catch (_) {}
    }
    if (missingDmsPurs.length) {
      flSyncDmsBatch(missingDmsPurs).catch(err => console.warn('DMS-Ref-Nachsync fehlgeschlagen:', err && err.message ? err.message : err));
    }
    const _t = typeof t === 'function' ? t : (k, p) => k;
    const aParts = [_t('fl.stSumCleared', { n: arch.cleared }), _t('fl.stSumOpen1900', { n: arch.open })];
    if (arch.reversed) aParts.push(_t('fl.stSumReversed', { n: arch.reversed }));
    if (tot.incomplete) aParts.push(_t('fl.stSumIncomplete', { n: tot.incomplete }));
    const eParts = [];
    if (eat.cleared) eParts.push(_t('fl.stSumCleared', { n: eat.cleared }));
    if (eat.open) eParts.push(_t('fl.stSumOpen', { n: eat.open }));
    if (eat.reversed) eParts.push(_t('fl.stSumReversed', { n: eat.reversed }));
    let statusText = eParts.length
      ? _t('fl.stTextBoth', { a: aParts.join(' · '), e: eParts.join(', ') })
      : _t('fl.stTextOne', { a: aParts.join(' · ') });
    if (itemsFetchFailed) statusText += _t('fl.stItemsFail');
    if (!silent) {
      flMsg(statusText, tot.overdue > 0 || tot.incomplete > 0 || itemsFetchFailed);
    } else if (changed) {
      sfRenderExport();
    }
    if ((opts && opts.toast || !silent) && typeof showToast === 'function') {
      showToast(statusText);
    }
    if (changed && typeof invArchiveRefresh === 'function') invArchiveRefresh();
  } catch (e) {
    if (!silent) flMsg(typeof t === 'function' ? t('fl.syncFail', { err: e.message || e }) : ('Status-Abgleich fehlgeschlagen: ' + (e.message || e)), true);
    else if (opts && opts.toast && typeof showToast === 'function') showToast(typeof t === 'function' ? t('fl.archiveSyncFail', { err: e.message || e }) : ('Stash-Abgleich fehlgeschlagen: ' + (e.message || e)));
  } finally {
    flState.syncingStatus = false;
    flUpdateArchiveStashBtn();
    if (!silent && typeof sfRenderExport === 'function') sfRenderExport();
  }
}

async function flLoadAccounts(silent = false) {
  flState.loading = true; flState.loadFailed = false;
  try {
    const [rows, costObjs] = await Promise.all([
      flRest('fin_accounts?select=id,name,account_class,is_active&order=id'),
      flRest('fin_cost_objects?select=*&order=id').catch(() => null)
    ]);
    flState.accounts = (rows || []).filter(a => a.is_active !== false);
    if (Array.isArray(costObjs)) {
      flState.costObjects = costObjs;
      if (typeof co2State !== 'undefined' && !co2State.costObjects) co2State.costObjects = costObjs;
    } else if (!flState.costObjects) {
      flState.costObjects = [];
    }
    flState.msg = '';
    if (!flState.statusLoaded && (state.purchases || []).some(p => p && !p.finSkipped && (p.finDocId || Number(p.totalAmount) > 0))) {
      setTimeout(() => flSyncStatus(true).catch(() => {}), 0);
    }
  } catch (e) {
    flState.accounts = null; flState.loadFailed = true;
    const _eMsg = typeof t === 'function' ? t('fl.loadAccFail', { err: e.message || e }) : ('Konten laden fehlgeschlagen: ' + (e.message || e));
    if (!silent) return flMsg(_eMsg, true);
    flState.msg = _eMsg; flState.msgErr = true;
  } finally { flState.loading = false; }
  if (!silent) sfRenderExport();
}

function flIsSummaryAccount(a) {
  if (!a) return false;
  const id = typeof a === 'object' ? String(a.id || '') : String(a);
  if (id === FL_CLEARING_ACCOUNT || id === '1300' || id === '1500' || id === '4500') return true;
  if (typeof a === 'object' && (a.is_summary === true || a.allow_direct_posting === false)) return true;
  return false;
}

function flIsExpense(a) {
  const c = String(a.account_class || '').toLowerCase();
  if (/expense|aufwand/.test(c)) return true;
  return !c && /^[4-9]/.test(String(a.id));
}

function flAccountsForTag(tag) {
  const all = flState.accounts || [];
  // Sammelkonten (1300, 1900, 4500, is_summary) nie direkt anbieten
  if (tag === 'DEPOSIT') return all.filter(a => !flIsSummaryAccount(a) && (/^13[0-9]{2}$/.test(String(a.id)) || flIsExpense(a)));
  if (tag === 'FOOD_STOCK') return all.filter(a => !flIsSummaryAccount(a) && (String(a.id) === '1400' || flIsExpense(a)));
  return all.filter(a => !flIsSummaryAccount(a) && flIsExpense(a));
}

function flAllAllocatableAccounts() {
  const all = flState.accounts || [];
  return all.filter(a => !flIsSummaryAccount(a) && (/^(13|15)[0-9]{2}$/.test(String(a.id)) || flIsExpense(a)));
}

function flValidateKontierung({ accountId = '', costObjectId = '' } = {}) {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const errors = [];
  const warnings = [];
  const accs = flState.accounts || [];
  const acc = accountId ? accs.find(a => String(a.id) === String(accountId)) : null;
  if (accountId) {
    if (flIsSummaryAccount(acc || accountId)) {
      errors.push(_t('fl.summaryAccErr', { id: accountId }));
    } else if (accs.length && !acc) {
      errors.push(_t('fl.inactiveAccErr', { id: accountId }));
    }
  }
  if (costObjectId) {
    const co = (flState.costObjects || []).find(o => String(o.id) === String(costObjectId));
    if (co) {
      if (co.status === 'CLOSED') warnings.push(_t('fl.coClosedWarn', { code: co.code, name: co.name }));
      if (co.type === 'INTERNAL_ORDER' && !co.parent_cost_object_id) {
        warnings.push(_t('fl.coNoParentWarn', { code: co.code }));
      }
    }
  }
  return { ok: errors.length === 0, errors, warnings };
}

function flHashStr(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function flBuildSyncFingerprint(p, header, splits) {
  const r2 = v => Math.round((Number(v) || 0) * 100) / 100;
  const h = header || (p && p.header) || {};
  const list = Array.isArray(splits) ? splits : ((p && Array.isArray(p.splits)) ? p.splits : []);
  const normSplits = list.map(s => {
    const acc = s.accountId || flAccountFor(s.accountTag) || '';
    const co = s.costObjectId !== undefined ? (s.costObjectId || '') : (flCostObjectFor(s.accountTag) || '');
    return `${s.accountTag || ''}|${acc}|${co}|${r2(s.grossAmount).toFixed(2)}|${String(s.description || '').trim()}`;
  }).sort();
  const raw = [
    String(h.date || (p && p.date) || ''),
    String(h.merchant || (p && p.store) || '').trim(),
    r2(h.totalAmount !== undefined ? h.totalAmount : (p && p.totalAmount)).toFixed(2),
    ...normSplits
  ].join('||');
  return flHashStr(raw);
}

function flResolveVersionInfo(p, header, splits) {
  const documentKey = (p && p.documentKey) || ('ember:' + (p && p.id ? p.id : ''));
  const fingerprint = flBuildSyncFingerprint(p, header, splits);
  const hasSynced = Boolean(p && p.finDocId && p.finStatus !== 'reversed');
  if (!hasSynced) {
    const version = Math.max(1, Number(p && p.documentVersion) || 1);
    return {
      documentKey,
      version,
      idempotencyKey: `${documentKey}:v${version}`,
      fingerprint,
      isResync: false
    };
  }
  const syncedVer = Math.max(1, Number(p.finSyncedVersion) || Number(p.documentVersion) || 1);
  if (!p.finSyncedFingerprint) {
    // Altbestand ohne gespeicherten Fingerprint: Basisversion v1 festschreiben, sofern kein Resync markiert
    return {
      documentKey,
      version: p.finPendingResync ? syncedVer + 1 : syncedVer,
      idempotencyKey: `${documentKey}:v${p.finPendingResync ? syncedVer + 1 : syncedVer}`,
      fingerprint,
      isResync: Boolean(p.finPendingResync)
    };
  }
  if (p.finSyncedFingerprint !== fingerprint || p.finPendingResync) {
    const curVer = Number(p.documentVersion) || syncedVer;
    const nextVer = curVer > syncedVer ? curVer : syncedVer + 1;
    return {
      documentKey,
      version: nextVer,
      idempotencyKey: `${documentKey}:v${nextVer}`,
      fingerprint,
      isResync: true
    };
  }
  return {
    documentKey,
    version: syncedVer,
    idempotencyKey: `${documentKey}:v${syncedVer}`,
    fingerprint,
    isResync: false
  };
}

// Positionen des Belegs: Soll je Split (Konto + Kontierungsobjekt), Haben 1900; Summe immer exakt 0
function flBuildItems(header, splits, idempotencyKey = '') {
  const r2 = v => Math.round((Number(v) + Number.EPSILON) * 100) / 100;
  const total = r2(header.totalAmount);
  const buckets = new Map();
  splits.forEach(s => {
    const acc = s.accountId || flAccountFor(s.accountTag);
    const costObjId = s.costObjectId !== undefined ? (s.costObjectId || '') : flCostObjectFor(s.accountTag);
    const descPart = String(s.description || '').trim();
    const key = `${acc}|${costObjId}|${descPart}`;
    const prev = buckets.get(key) || { acc, costObjId, descPart, amount: 0 };
    prev.amount = r2(prev.amount + (Number(s.grossAmount) || 0));
    buckets.set(key, prev);
  });
  const list = [...buckets.values()];
  const sum = r2(list.reduce((a, b) => a + b.amount, 0));
  const diff = r2(total - sum);
  if (Math.abs(diff) >= 0.005) { // Rundungs-/Restdifferenz auf die größte Position (kein verlorener Cent)
    const maxItem = list.slice().sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))[0];
    if (maxItem) maxItem.amount = r2(maxItem.amount + diff);
    else list.push({ acc: flAccountFor('OTHER'), costObjId: flCostObjectFor('OTHER'), descPart: '', amount: diff });
  }
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const items = list.filter(b => Math.abs(b.amount) >= 0.005).map((b, idx) => ({
    account_id: b.acc,
    ...(b.costObjId ? { cost_object_id: b.costObjId } : {}),
    amount: b.amount,
    description: b.descPart ? `${header.merchant || _t('fl.receiptWord')} – ${b.descPart}` : _t('fl.emberReceiptDesc', { m: header.merchant || _t('fl.receiptWord') }),
    ...(idempotencyKey ? { line_idempotency_key: `${idempotencyKey}:L${idx + 1}:D:${b.acc}` } : {})
  }));
  items.push({
    account_id: FL_CLEARING_ACCOUNT,
    amount: -total,
    description: _t('fl.clearingDesc', { m: header.merchant || '' }).trim(),
    ...(idempotencyKey ? { line_idempotency_key: `${idempotencyKey}:L${items.length + 1}:C:${FL_CLEARING_ACCOUNT}` } : {})
  });
  return items;
}

async function flMerchantId(name) {
  const n = String(name || '').trim();
  if (!n) return null;
  try {
    const rows = await flRest('fin_merchants?on_conflict=user_id,name', { method: 'POST', body: [{ name: n }], prefer: 'resolution=merge-duplicates,return=representation' });
    return rows && rows[0] ? rows[0].id : null;
  } catch (e) { return null; } // ohne Händlerverknüpfung buchen
}

// Alle eindeutigen Händlernamen in einem Batch-Request auflösen/anlegen
async function flResolveMerchants(names) {
  const map = new Map();
  const uniq = [...new Set((names || []).map(n => String(n || '').trim()).filter(Boolean))];
  if (!uniq.length) return map;
  try {
    const rows = await flRest('fin_merchants?on_conflict=user_id,name', {
      method: 'POST',
      body: uniq.map(name => ({ name })),
      prefer: 'resolution=merge-duplicates,return=representation'
    });
    (rows || []).forEach(r => { if (r && r.name && r.id) map.set(String(r.name), r.id); });
  } catch (e) { /* ohne Händlerverknüpfung buchen */ }
  return map;
}

function flResolveLinePieceTracking(it) {
  if (!it) return { track: false, quantity: null, unit: null };
  const invKey = it.invKey || it.directKey || '';
  const invMap = (typeof state !== 'undefined' && state && state.inventory) ? state.inventory : {};
  const invItem = (invKey && invMap[invKey]) || (typeof invFindMatch === 'function' && it.name ? invFindMatch(it.name) : null) || null;
  const mat = (invItem && typeof matForInvKey === 'function') ? matForInvKey(invItem.foodId, invItem.name, invItem.unit) : null;
  let track;
  let pt = null;
  if (typeof it.trackDiscreteUnits === 'boolean') {
    track = it.trackDiscreteUnits;
  } else if (typeof resolvePieceTracking === 'function') {
    pt = resolvePieceTracking({ item: it, invItem, material: mat });
    track = pt.track;
  } else {
    track = !!(invItem && invItem.trackDiscreteUnits);
  }
  if (!track) return { track: false, quantity: null, unit: null };
  const q = Number(it.quantity);
  const qty = Number.isFinite(q) && q > 0 ? q : 1;
  const parsedUnit = (typeof parseReceiptQuantityAndUnit === 'function')
    ? parseReceiptQuantityAndUnit(`${it.rawName || ''} ${it.name || ''}`, { unit: it.receiptUnit || it.unit })
    : null;
  const explicitUnit = (typeof uwNormalizeReceiptUnit === 'function')
    ? uwNormalizeReceiptUnit(it.receiptUnit || it.unit)
    : null;
  const unit = String(
    it.unitLabel ||
    (invItem && invItem.unitLabel) ||
    (pt && pt.suggestedUnitLabel && pt.suggestedUnitLabel !== 'Stück' ? pt.suggestedUnitLabel : '') ||
    (it.accountTag === 'DEPOSIT' ? 'Pfand' : '') ||
    (parsedUnit && parsedUnit.unit === 'x' ? 'x' : '') ||
    (explicitUnit && explicitUnit !== 'g' && explicitUnit !== 'ml' ? explicitUnit : '') ||
    'x'
  ).trim() || 'x';
  return { track: true, quantity: qty, unit };
}

function flBuildLineRows(docId, p) {
  return (p.items || []).map((it, i) => {
    const piece = flResolveLinePieceTracking(it);
    const explicitWeightOrVol = ['g', 'kg', 'mg', 'ml', 'l'].includes(it.receiptUnit) && Number(it.receiptQuantity) > 0;
    let quantity = piece.track ? piece.quantity : null;
    let unit = piece.track ? piece.unit : null;
    if (explicitWeightOrVol) {
      quantity = Number(it.receiptQuantity);
      unit = it.receiptUnit;
    } else if (!piece.track) {
      const explicitUnit = it.receiptUnit !== undefined
        ? it.receiptUnit
        : (typeof uwNormalizeReceiptUnit === 'function' ? uwNormalizeReceiptUnit(it.unit) : null);
      if (explicitUnit) {
        unit = explicitUnit;
        const rq = Number(it.receiptQuantity);
        const q = Number(it.quantity);
        quantity = Number.isFinite(rq) && rq > 0 ? rq : (Number.isFinite(q) && q > 0 ? q : null);
      }
    }
    return {
      document_id: docId, line_no: i + 1,
      raw_name: String(it.rawName || it.name || ''), name: String(it.name || it.rawName || ''),
      quantity,
      unit,
      total_price: Math.round((Number(it.totalPrice) || 0) * 100) / 100,
      category: it.category || null, consumption_type: it.consumptionType || null
    };
  });
}

// Artikelzeilen des Bons nach Stash schreiben (fin_receipt_lines, nur Anzeige in Stash). Nicht kritisch: Fehler brechen das Buchen nie ab.
async function flPostLines(docId, p) {
  if (!FL_UUID.test(String(docId || ''))) return false;
  const rows = flBuildLineRows(docId, p);
  if (!rows.length) { p.finLinesAt = new Date().toISOString(); return true; }
  try {
    await flRest('fin_receipt_lines?on_conflict=document_id,line_no', { method: 'POST', body: rows, prefer: 'resolution=merge-duplicates,return=minimal' });
    p.finLinesAt = new Date().toISOString();
    return true;
  } catch (e) { return false; } // z. B. Migration receipt-lines.sql in Stash noch nicht ausgeführt
}

// Artikelzeilen mehrerer Belege gebündelt nach Stash schreiben (spart N-1 HTTP-Roundtrips)
async function flPostLinesBatch(entries) {
  const withRows = [];
  const nowIso = new Date().toISOString();
  (entries || []).forEach(({ docId, p }) => {
    if (!FL_UUID.test(String(docId || ''))) return;
    const rows = flBuildLineRows(docId, p);
    if (!rows.length) { p.finLinesAt = nowIso; return; }
    withRows.push({ p, rows });
  });
  if (!withRows.length) return;
  const CHUNK = 200;
  let curRows = [], curPurs = [];
  const flush = async () => {
    if (!curRows.length) return;
    try {
      await flRest('fin_receipt_lines?on_conflict=document_id,line_no', {
        method: 'POST', body: curRows, prefer: 'resolution=merge-duplicates,return=minimal'
      });
      curPurs.forEach(p => { p.finLinesAt = nowIso; });
    } catch (e) { /* nicht kritisch */ }
    curRows = []; curPurs = [];
  };
  for (const item of withRows) {
    if (curRows.length && curRows.length + item.rows.length > CHUNK) await flush();
    curRows.push(...item.rows);
    curPurs.push(item.p);
  }
  await flush();
}

async function flPool(items, concurrency, worker) {
  let idx = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await worker(items[i], i);
    }
  });
  await Promise.all(runners);
}

// Bereits gebuchte Bons ohne Positionen nachtragen (idempotent über document_id,line_no, ohne Duplikate)
async function flBackfillLines() {
  if (flState.busy) return;
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const todo = (state.purchases || []).filter(p => p && !p.excludedFromEmber && !p.deleted_at && p.finDocId && p.finStatus !== 'reversed' && !p.finLinesAt && (p.items || []).length);
  if (!todo.length) return flMsg(_t('fl.allHaveLines'));
  flState.busy = true; flMsg(_t('fl.backfillProgress', { i: 0, n: todo.length }));
  const seenDocIds = new Set();
  let ok = 0, skipped = 0, fail = 0;
  for (const p of todo) {
    let docId = FL_UUID.test(String(p.finDocId)) ? String(p.finDocId) : null;
    if (!docId) {
      const f = await flRest(`fin_documents?select=id&raw_hash=eq.${encodeURIComponent('ember:' + p.id)}&limit=1`).catch(() => []);
      docId = f && f[0] ? String(f[0].id) : null;
    }
    if (docId && seenDocIds.has(docId)) {
      p.finLinesAt = new Date().toISOString();
      skipped++;
    } else if (docId && await flPostLines(docId, p)) {
      seenDocIds.add(docId);
      ok++;
    } else {
      fail++;
    }
    flState.msg = _t('fl.backfillProgress', { i: ok + skipped + fail, n: todo.length }); sfRenderExport();
  }
  flState.busy = false;
  if (ok || skipped) saveState();
  const parts = [_t('fl.backfillOk', { n: ok })];
  if (skipped) parts.push(_t('fl.backfillSkip', { n: skipped }));
  if (fail) parts.push(_t('fl.backfillFail', { n: fail }));
  flMsg(parts.join(' · '), fail > 0);
}

function flIsPurchasePending(p, h, splits = null) {
  if (!p) return false;
  const st = flEvaluatePurchaseStatus(p, h, splits);
  return st.isPendingBooking || st.isResyncNeeded;
}

function flPending(ex) {
  const byId = new Map((state.purchases || []).map(p => [p.id, p]));
  const splitsByRec = new Map();
  ((ex && ex.splits) || []).forEach(s => {
    if (!s || !s.receiptId) return;
    const arr = splitsByRec.get(s.receiptId) || [];
    arr.push(s);
    splitsByRec.set(s.receiptId, arr);
  });
  return ((ex && ex.headers) || []).filter(h => flIsPurchasePending(byId.get(h.id), h, splitsByRec.get(h.id) || []));
}

async function flPostSingle(purId) {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const id = String(purId || '').trim();
  if (!id) return { ok: false, error: _t('fl.noReceiptId') };
  if (!(flState.handoverBusyIds instanceof Set)) flState.handoverBusyIds = new Set();
  if (!flState.handoverErrors || typeof flState.handoverErrors !== 'object') flState.handoverErrors = {};
  if (flState.busy || flState.handoverBusyIds.has(id)) return { ok: false, error: _t('fl.handoverRunning') };

  const p = (state.purchases || []).find(x => x && x.id === id);
  if (!p) {
    const msg = _t('fl.receiptNotFound', { id });
    if (typeof showToast === 'function') showToast('Finance: ' + msg);
    return { ok: false, error: msg };
  }
  if (!flSession()) {
    if (typeof flOpenAuthModal === 'function') flOpenAuthModal('');
    return { ok: false, error: _t('fl.loginFirst') };
  }
  if (p.finDocId && p.finStatus !== 'reversed' && !p.finPendingResync) {
    delete flState.handoverErrors[id];
    if (typeof sfRenderExport === 'function') sfRenderExport();
    if (typeof showToast === 'function') showToast(_t('fl.alreadyLinked'));
    return { ok: true, alreadyBooked: true, docId: p.finDocId };
  }

  const failHandover = (errMsg) => {
    const clean = String(errMsg || _t('fl.unknownHandoverErr'));
    flState.handoverErrors[id] = clean;
    if (typeof sfExpandedReceiptIds !== 'undefined' && sfExpandedReceiptIds && typeof sfExpandedReceiptIds.add === 'function') {
      sfExpandedReceiptIds.add(id);
    }
    flState.msg = clean;
    flState.msgErr = true;
    if (typeof showToast === 'function') showToast('Finance: ' + clean);
    return { ok: false, error: clean };
  };

  delete flState.handoverErrors[id];
  flState.handoverBusyIds.add(id);
  if (typeof sfExpandedReceiptIds !== 'undefined' && sfExpandedReceiptIds && typeof sfExpandedReceiptIds.add === 'function') {
    sfExpandedReceiptIds.add(id);
  }
  if (typeof sfRenderExport === 'function') sfRenderExport();

  let ok = false, dup = false;
  let result = null;
  try {
    await flToken();
    if (!flState.accounts || !flState.accounts.length) {
      await flLoadAccounts(true);
    }
    const hasAcc = accId => (flState.accounts || []).some(a => String(a.id) === String(accId));
    if (!flState.accounts || !flState.accounts.length) {
      result = failHandover(_t('fl.accLoadErrRetry'));
      return result;
    }
    if (!hasAcc(FL_CLEARING_ACCOUNT)) {
      result = failHandover(_t('fl.clearingMissing', { id: FL_CLEARING_ACCOUNT }));
      return result;
    }

    const ex = sfBuildExport('', true);
    const h = (ex.headers || []).find(x => x && x.id === id);
    if (!h) {
      result = failHandover(_t('fl.notEligible'));
      return result;
    }
    if (Math.abs(Number(h.totalAmount) || 0) < 0.005) {
      result = failHandover(_t('fl.zeroErr'));
      return result;
    }
    const hSplits = (ex.splits || []).filter(s => s && s.receiptId === h.id);
    if (!hSplits.length) {
      result = failHandover(_t('fl.noSplits'));
      return result;
    }

    const missingTags = new Set();
    let missingCustomAcc = 0;
    let summaryErr = '';
    hSplits.forEach(s => {
      const acc = s.accountId || flAccountFor(s.accountTag);
      if (!acc || !hasAcc(acc)) {
        if (s.accountId) missingCustomAcc++;
        else missingTags.add(s.accountTag);
      } else {
        const accObj = (flState.accounts || []).find(a => String(a.id) === String(acc));
        if (flIsSummaryAccount(accObj || acc) && !summaryErr) {
          summaryErr = _t('fl.summaryAccErr', { id: acc });
        }
      }
    });
    if (missingTags.size) {
      result = failHandover(_t('fl.assignAccFirst', { tags: [...missingTags].map(t => (SA_TAGS[t] || SA_TAGS.OTHER).label).join(', ') }));
      return result;
    }
    if (missingCustomAcc) {
      result = failHandover(_t('fl.invalidAllocAcc'));
      return result;
    }
    if (summaryErr) {
      result = failHandover(summaryErr);
      return result;
    }

    const merchantMap = await flResolveMerchants([h.merchant]);
    const vInfo = flResolveVersionInfo(p, h, hSplits);
    p.documentKey = vInfo.documentKey;
    p.documentVersion = vInfo.version;
    p.documentIdempotencyKey = vInfo.idempotencyKey;
    const items = flBuildItems(h, hSplits, vInfo.idempotencyKey);
    const needsCo = hSplits.some(s => s.needsCostAssignment || (s.accountTag === 'DIRECT_FOOD' && !s.costObjectId));
    const mName = String(h.merchant || '').trim();
    const merchantId = mName ? (merchantMap.get(mName) || null) : null;
    const dmsPatch = flBuildDmsPatch(p);

    let docId = null, fresh = false;
    try {
      docId = await flRest('rpc/fin_sync_ember_versioned_document', {
        method: 'POST',
        body: {
          p_document_key: vInfo.documentKey,
          p_document_version: vInfo.version,
          p_document_idempotency_key: vInfo.idempotencyKey,
          p_doc_date: h.date,
          p_posting_date: h.date,
          p_merchant_id: merchantId,
          p_total_amount: Math.round(Number(h.totalAmount) * 100) / 100,
          p_items: items,
          p_dms_ref: dmsPatch ? dmsPatch.dms_ref : null,
          p_prev_doc_id: (vInfo.isResync && FL_UUID.test(String(p.finDocId))) ? p.finDocId : null
        }
      });
      ok = true;
      fresh = true;
    } catch (rpcErr) {
      const isMissingRpc = rpcErr && (rpcErr.status === 404 || rpcErr.code === 'PGRST202' || /fin_sync_ember_versioned_document/i.test(rpcErr.message || ''));
      if (isMissingRpc && !vInfo.isResync) {
        try {
          docId = await flRest('rpc/fin_post_document', {
            method: 'POST',
            body: {
              p_doc_date: h.date,
              p_posting_date: h.date,
              p_merchant_id: merchantId,
              p_total_amount: Math.round(Number(h.totalAmount) * 100) / 100,
              p_status: 'open',
              p_source: 'ember_receipt',
              p_raw_hash: 'ember:' + h.id,
              p_ember_receipt_id: null,
              p_items: items
            }
          });
          ok = true;
          fresh = true;
        } catch (e2) {
          if (e2.code !== '23505') throw e2;
          dup = true;
          const found = await flRest(`fin_documents?select=id&raw_hash=eq.${encodeURIComponent('ember:' + h.id)}&limit=1`).catch(() => []);
          docId = found && found[0] ? found[0].id : 'vorhanden';
        }
      } else if (rpcErr && rpcErr.code === '23505') {
        dup = true;
        const found = await flRest(`fin_documents?select=id&or=(document_idempotency_key.eq.${encodeURIComponent(vInfo.idempotencyKey)},raw_hash.eq.${encodeURIComponent(vInfo.idempotencyKey)})&limit=1`).catch(() => []);
        docId = found && found[0] ? found[0].id : (p.finDocId || 'vorhanden');
      } else {
        throw rpcErr;
      }
    }

    p.finDocId = typeof docId === 'string' ? docId : String(docId);
    p.finPostedAt = new Date().toISOString();
    p.finSyncedVersion = vInfo.version;
    p.finSyncedFingerprint = vInfo.fingerprint;
    p.finPendingResync = false;
    if (needsCo) p.finNeedsCostAssignment = true;
    if (fresh) p.finStatus = 'open';
    if (fresh) await flPostLinesBatch([{ docId: p.finDocId, p }]);
    if (p.finDocId && p.finDocId !== 'vorhanden' && p.dmsRef) {
      await flSyncDmsRef(p).catch(err => {
        console.warn('DMS-Belegreferenz konnte nicht übertragen werden:', err && err.message ? err.message : err);
      });
    }
    saveState();
    if (typeof co2SyncPurchases === 'function') {
      await co2SyncPurchases([p], { silent: true }).catch(() => {});
    }
    const label = dup ? _t('fl.singleDup') : _t('fl.singleOk', { m: h.merchant || id });
    flState.msg = label;
    flState.msgErr = false;
    if (typeof showToast === 'function') showToast(`✓ ${label}`);
    result = { ok: true, dup, docId: p.finDocId };
  } catch (e) {
    result = failHandover(`${p.date || ''} ${p.store || id}: ${e && e.message ? e.message : e}`.trim());
  } finally {
    flState.handoverBusyIds.delete(id);
    if (typeof sfRenderExport === 'function') sfRenderExport();
    if (typeof invArchiveRefresh === 'function') invArchiveRefresh();
  }
  return result;
}

async function flPostAll() {
  if (flState.busy) return;
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const ex = sfBuildExport(sfExportMonth, sfExportLegacy);
  const pending = flPending(ex);
  if (!pending.length) return flMsg(_t('fl.allBookedPeriod'));
  const hasAcc = id => (flState.accounts || []).some(a => a.id === id);
  if (!hasAcc(FL_CLEARING_ACCOUNT)) return flMsg(_t('fl.clearingMissing', { id: FL_CLEARING_ACCOUNT }), true);
  const pendingIds = new Set(pending.map(h => h.id));
  const pendingSplits = ex.splits.filter(s => pendingIds.has(s.receiptId));
  const missingTags = new Set();
  let missingCustomAcc = 0;
  let summaryErr = '';
  pendingSplits.forEach(s => {
    const acc = s.accountId || flAccountFor(s.accountTag);
    if (!acc || !hasAcc(acc)) {
      if (s.accountId) missingCustomAcc++;
      else missingTags.add(s.accountTag);
    } else {
      const accObj = (flState.accounts || []).find(a => String(a.id) === String(acc));
      if (flIsSummaryAccount(accObj || acc) && !summaryErr) {
        summaryErr = _t('fl.summaryAccErr', { id: acc });
      }
    }
  });
  if (missingTags.size) return flMsg(_t('fl.assignAccFirst', { tags: [...missingTags].map(t => (SA_TAGS[t] || SA_TAGS.OTHER).label).join(', ') }), true);
  if (missingCustomAcc) return flMsg(_t('fl.invalidAllocAcc'), true);
  if (summaryErr) return flMsg(summaryErr, true);

  const byId = new Map((state.purchases || []).map(p => [p.id, p]));
  let ok = 0, dup = 0, fail = 0, firstErr = '';
  const freshForLines = [];
  flState.busy = true; flMsg(_t('fl.postingProgress', { i: 0, n: pending.length }));
  try {
    await flToken();
    const merchantMap = await flResolveMerchants(pending.map(h => h.merchant));
    await flPool(pending, 4, async h => {
      const p = byId.get(h.id);
      try {
        const hSplits = ex.splits.filter(s => s.receiptId === h.id);
        const vInfo = flResolveVersionInfo(p, h, hSplits);
        p.documentKey = vInfo.documentKey;
        p.documentVersion = vInfo.version;
        p.documentIdempotencyKey = vInfo.idempotencyKey;
        const items = flBuildItems(h, hSplits, vInfo.idempotencyKey);
        const needsCo = hSplits.some(s => s.needsCostAssignment || (s.accountTag === 'DIRECT_FOOD' && !s.costObjectId));
        const mName = String(h.merchant || '').trim();
        const merchantId = mName ? (merchantMap.get(mName) || null) : null;
        const dmsPatch = flBuildDmsPatch(p);
        let docId = null, fresh = false;
        try {
          docId = await flRest('rpc/fin_sync_ember_versioned_document', {
            method: 'POST',
            body: {
              p_document_key: vInfo.documentKey,
              p_document_version: vInfo.version,
              p_document_idempotency_key: vInfo.idempotencyKey,
              p_doc_date: h.date,
              p_posting_date: h.date,
              p_merchant_id: merchantId,
              p_total_amount: Math.round(Number(h.totalAmount) * 100) / 100,
              p_items: items,
              p_dms_ref: dmsPatch ? dmsPatch.dms_ref : null,
              p_prev_doc_id: (vInfo.isResync && FL_UUID.test(String(p.finDocId))) ? p.finDocId : null
            }
          });
          ok++; fresh = true;
        } catch (rpcErr) {
          const isMissingRpc = rpcErr && (rpcErr.status === 404 || rpcErr.code === 'PGRST202' || /fin_sync_ember_versioned_document/i.test(rpcErr.message || ''));
          if (isMissingRpc && !vInfo.isResync) {
            // Fallback auf Legacy-RPC fin_post_document, falls Migration 20261218_ember_idempotency_versioning.sql noch aussteht
            try {
              docId = await flRest('rpc/fin_post_document', { method: 'POST', body: {
                p_doc_date: h.date, p_posting_date: h.date, p_merchant_id: merchantId, p_total_amount: Math.round(Number(h.totalAmount) * 100) / 100,
                p_status: 'open', p_source: 'ember_receipt', p_raw_hash: 'ember:' + h.id, p_ember_receipt_id: null, p_items: items
              } });
              ok++; fresh = true;
            } catch (e2) {
              if (e2.code !== '23505') throw e2;
              dup++;
              const found = await flRest(`fin_documents?select=id&raw_hash=eq.${encodeURIComponent('ember:' + h.id)}&limit=1`).catch(() => []);
              docId = found && found[0] ? found[0].id : 'vorhanden';
            }
          } else if (rpcErr && rpcErr.code === '23505') {
            dup++;
            const found = await flRest(`fin_documents?select=id&or=(document_idempotency_key.eq.${encodeURIComponent(vInfo.idempotencyKey)},raw_hash.eq.${encodeURIComponent(vInfo.idempotencyKey)})&limit=1`).catch(() => []);
            docId = found && found[0] ? found[0].id : (p.finDocId || 'vorhanden');
          } else {
            throw rpcErr;
          }
        }
        p.finDocId = typeof docId === 'string' ? docId : String(docId);
        p.finPostedAt = new Date().toISOString();
        p.finSyncedVersion = vInfo.version;
        p.finSyncedFingerprint = vInfo.fingerprint;
        p.finPendingResync = false;
        if (needsCo) p.finNeedsCostAssignment = true;
        if (fresh) p.finStatus = 'open';
        if (fresh) freshForLines.push({ docId: p.finDocId, p });
      } catch (e) {
        fail++; if (!firstErr) firstErr = `${h.date} ${h.merchant || ''}: ${e.message || e}`;
      }
      flSetProgress(_t('fl.postingProgress', { i: ok + dup + fail, n: pending.length }));
    });
    if (freshForLines.length) {
      flSetProgress(_t('fl.sendingLines', { n: freshForLines.length }));
      await flPostLinesBatch(freshForLines);
    }
    const dmsPurs = pending.map(h => byId.get(h.id)).filter(p => p && p.finDocId && p.finDocId !== 'vorhanden' && p.dmsRef);
    if (dmsPurs.length) {
      flSetProgress(_t('fl.sendingDms', { n: dmsPurs.length }));
      const dmsOk = await flSyncDmsBatch(dmsPurs).catch(err => {
        console.warn('DMS-Belegreferenzen konnten nicht übertragen werden:', err && err.message ? err.message : err);
        return 0;
      });
      if (dmsOk < dmsPurs.length && typeof showToast === 'function') {
        showToast(_t('fl.dmsPartialWarn', { n: dmsPurs.length - dmsOk }));
      }
    }
    if (ok + dup) saveState();
    // CO2 / Carbon-Ledger für alle erfolgreich verbuchten Bons mitsynchronisieren (idempotent)
    if (typeof co2SyncPurchases === 'function') {
      const syncedPurs = pending.map(h => byId.get(h.id)).filter(p => p && p.finDocId);
      if (syncedPurs.length) {
        flSetProgress(_t('fl.syncingCo2'));
        await co2SyncPurchases(syncedPurs, { silent: true }).catch(() => {});
      }
    }
  } catch (e) {
    fail++; if (!firstErr) firstErr = e.message || String(e);
  } finally {
    flState.busy = false;
  }
  const parts = [];
  if (ok) parts.push(_t('fl.postedCnt', { n: ok })); if (dup) parts.push(_t('fl.dupCnt', { n: dup })); if (fail) parts.push(_t('fl.failCnt', { n: fail, err: firstErr }));
  flMsg(parts.join(' · ') || _t('fl.nothingToDo'), fail > 0);
  if (typeof showToast === 'function') showToast(fail ? 'Finance: ' + parts.join(' · ') : _t('fl.bookedToast', { n: ok + dup }));
}

function flLegacyOpenToUpgrade(ex) {
  const byId = new Map((state.purchases || []).map(p => [p.id, p]));
  return ((ex && ex.headers) || []).map(h => byId.get(h.id)).filter(p => (
    p && !p.excludedFromEmber && !p.deleted_at && !p.finSkipped
    && p.finDocId && p.finStatus !== 'reversed' && p.finStatus !== 'cleared'
    && !p.finSyncedFingerprint && !p.finPendingResync
  ));
}

async function flUpgradeOpenLegacy() {
  if (flState.busy) return;
  if (!flState.statusLoaded && flSession()) {
    await flSyncStatus(true).catch(() => {});
  }
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const ex = sfBuildExport(sfExportMonth, sfExportLegacy);
  const list = flLegacyOpenToUpgrade(ex);
  if (!list.length) {
    flMsg(_t('fl.noLegacyOpen'));
    sfRenderExport();
    return;
  }
  showConfirmDialog({
    title: _t('fl.upgradeTitle'),
    message: _t('fl.upgradeMsg', { n: list.length, sfx1: list.length === 1 ? 'r' : '', sfx2: list.length === 1 ? '' : 's' }),
    detail: _t('fl.upgradeDetail'),
    confirmLabel: _t('fl.upgradeConfirm'),
    onConfirm: async () => {
      list.forEach(p => {
        const curVer = Math.max(1, Number(p.documentVersion) || 1);
        p.documentKey = p.documentKey || ('ember:' + p.id);
        p.finSyncedVersion = curVer;
        p.documentVersion = curVer + 1;
        p.documentIdempotencyKey = `${p.documentKey}:v${p.documentVersion}`;
        p.finPendingResync = true;
      });
      saveState();
      await flPostAll();
    }
  });
}

function flPostConfirm() {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const ex = sfBuildExport(sfExportMonth, sfExportLegacy);
  const pending = flPending(ex);
  if (!pending.length) return flMsg(_t('fl.allBookedPeriod'));
  const total = pending.reduce((s, h) => s + (Number(h.totalAmount) || 0), 0);
  showConfirmDialog({
    title: _t('fl.postTitle'),
    message: `${pending.length} Bons · ${invEur(total)}`,
    detail: _t('fl.postDetail'),
    confirmLabel: _t('fl.postConfirm'),
    onConfirm: () => flPostAll()
  });
}

// ---------- Darstellung (Abschnitt im Finanz-Export-Dialog) ----------
function flQueueHtml() {
  const q = flQueue();
  if (!q.length) return '';
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const wait = q.filter(e => e.status !== 'blocked');
  return `<div class="rounded-xl bg-zinc-950/70 border border-cyan-500/30 p-2 space-y-1">
    <div class="text-[11px] font-semibold text-cyan-300">${_t('fl.reversalsTitle', { n: q.length })}</div>
    ${q.map(e => `<div class="flex items-start justify-between gap-2 text-[10px]"><span class="text-zinc-300 min-w-0"><span class="block truncate">${invEsc(e.label)}</span>${e.status === 'blocked' ? `<span class="block text-cyan-300">${invEsc(e.note)}</span>` : `<span class="block text-zinc-500">${_t('fl.waitingReversal')}</span>`}</span>${e.status === 'blocked' ? `<button type="button" onclick="flDiscardReversal('${invEsc(e.id)}')" class="text-zinc-500 hover:text-white shrink-0">${_t('fl.discard')}</button>` : ''}</div>`).join('')}
    ${wait.length ? `<button type="button" onclick="flProcessReversals()" class="w-full py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-zinc-950 text-[11px] font-semibold">${_t('fl.reverseNow')}</button>` : ''}
  </div>`;
}

function flAssetOwnership(a) {
  const t = String(a && (a.ownershipType || a.ownership_type) || 'owned').toLowerCase();
  return ['owned', 'shared', 'leased', 'rental'].includes(t) ? t : 'owned';
}

function flAssetIsActive(a) {
  if (!a) return false;
  if (typeof a.isActive === 'boolean') return a.isActive && a.status !== 'RETIRED';
  if (typeof a.is_active === 'boolean') return a.is_active && a.status !== 'RETIRED';
  return a.status !== 'RETIRED';
}

function flDepreciableAssets() {
  return (state.sportAssets || []).filter(a => flAssetIsActive(a));
}

async function flFetchEquipmentTco() {
  if (!flSession()) return [];
  const data = await flRest('v_equipment_tco?select=*', { method: 'GET' });
  return Array.isArray(data) ? data : [];
}

async function flFetchEquipmentCategories() {
  if (!flSession()) return [];
  const data = await flRest('equipment_categories?select=id,name,slug,sort_order,is_active,is_global,created_at&order=sort_order.asc,name.asc', { method: 'GET' });
  return Array.isArray(data) ? data : [];
}

async function flUpsertEquipmentCategory(cat) {
  if (!flSession() || !cat || !cat.name) return null;
  if (cat.isGlobal === true || cat.is_global === true) return null;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(cat.id || ''));
  const uid = (typeof flSession === 'function' && flSession() && flSession().user && flSession().user.id) || null;
  const payload = {
    ...(isUuid ? { id: String(cat.id) } : {}),
    ...(uid ? { user_id: String(uid) } : {}),
    is_global: false,
    name: String(cat.name).trim(),
    slug: String(cat.slug || cat.name.trim().toLowerCase()).trim(),
    sort_order: Number.isFinite(Number(cat.sortOrder)) ? Number(cat.sortOrder) : 0,
    is_active: cat.isActive !== false
  };
  const rows = await flRest(isUuid ? 'equipment_categories?on_conflict=id' : 'equipment_categories', {
    method: 'POST',
    body: [payload],
    prefer: isUuid ? 'resolution=merge-duplicates,return=representation' : 'return=representation'
  });
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}

async function flDeleteEquipmentCategory(id) {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ''));
  if (!flSession() || !isUuid) return false;
  await flRest(`equipment_categories?id=eq.${encodeURIComponent(String(id))}&is_global=eq.false`, {
    method: 'DELETE',
    prefer: 'return=minimal'
  });
  return true;
}

function flAssetSyncId(id) {
  const s = String(id || '');
  if (!s) return s;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s)) return s;
  if (typeof matUuid === 'function') return matUuid('fin_asset:' + s);
  return s;
}

function flAssetStashCategory(cat) {
  const c = String(cat || '').trim().toUpperCase();
  if (['HOME_KITCHEN', 'MUSIC_ART', 'MOBILITY', 'ELECTRONICS', 'JEWELRY_WATCHES', 'OTHER'].includes(c)) return c;
  if (['BIKE', 'CAR', 'RUNNING', 'SURF', 'AUTO', 'FAHRRAD', 'MOBILITÄT', 'MOBILITAET'].includes(c)) return 'MOBILITY';
  if (['TECH', 'ELECTRONICS', 'ELEKTRONIK'].includes(c)) return 'ELECTRONICS';
  if (['HOME', 'FURNITURE', 'KITCHEN', 'HAUSHALT', 'MÖBEL', 'MOEBEL', 'KÜCHE', 'KUECHE'].includes(c)) return 'HOME_KITCHEN';
  if (['MUSIC', 'ART', 'MUSIK', 'KUNST'].includes(c)) return 'MUSIC_ART';
  if (['JEWELRY', 'WATCH', 'WATCHES', 'SCHMUCK', 'UHR', 'UHREN'].includes(c)) return 'JEWELRY_WATCHES';
  return 'OTHER';
}

function flBuildAssetSyncRow(a) {
  const ownershipType = flAssetOwnership(a);
  const isOwned = ownershipType === 'owned';
  const hasFlatFee = ownershipType === 'shared' || ownershipType === 'leased';
  const isActive = typeof a.isActive === 'boolean'
    ? a.isActive && a.status !== 'RETIRED'
    : (typeof a.is_active === 'boolean' ? a.is_active && a.status !== 'RETIRED' : a.status !== 'RETIRED');
  const round2 = v => Math.round((Number(v) || 0) * 100) / 100;
  const computedDep = isOwned && Number(a.usefulLifeMonths) > 0 && Number(a.purchasePrice) > 0
    ? round2(Math.max(0, (Number(a.purchasePrice) || 0) - Math.max(0, Number(a.residualValue) || 0)) / Number(a.usefulLifeMonths))
    : null;
  const explicitDep = isOwned && Number(a.monthlyDepreciation) > 0 ? round2(a.monthlyDepreciation) : null;
  const monthlyDep = isOwned ? (explicitDep !== null ? explicitDep : computedDep) : null;
  const monthlyFlat = hasFlatFee && Number(a.monthlyFlatFee) > 0 ? round2(a.monthlyFlatFee) : null;
  const usefulLifeMonths = isOwned && Number(a.usefulLifeMonths) > 0 ? Math.round(Number(a.usefulLifeMonths)) : null;
  const valuationModel = isOwned && (monthlyDep > 0 || usefulLifeMonths > 0)
    ? 'LINEAR_DEPRECIATION'
    : 'MANUAL_CONSTANT';
  return {
    id: flAssetSyncId(a.id),
    name: String(a.name || 'Asset'),
    category: flAssetStashCategory(a.category),
    valuation_model: valuationModel,
    ownership_type: ownershipType,
    default_cost_center: a.defaultCostCenter ? String(a.defaultCostCenter) : null,
    default_expense_account: a.defaultExpenseAccount ? String(a.defaultExpenseAccount) : (isOwned && a.assetAccount ? '4800' : null),
    asset_account: isOwned && a.assetAccount ? String(a.assetAccount) : null,
    depreciation_account: isOwned && a.assetAccount ? '4800' : null,
    monthly_depreciation: monthlyDep,
    monthly_flat_fee: monthlyFlat,
    purchase_date: String(a.purchaseDate || getTodayStr()),
    purchase_price: isOwned ? Math.max(0, round2(a.purchasePrice)) : 0,
    residual_value: isOwned ? Math.max(0, round2(a.residualValue)) : 0,
    useful_life_months: usefulLifeMonths,
    useful_life_years: usefulLifeMonths ? round2(usefulLifeMonths / 12) : null,
    status: isActive ? 'ACTIVE' : 'RETIRED',
    is_active: isActive,
    updated_at: a.updatedAt || new Date().toISOString()
  };
}

async function flSyncAssets(fromInline = false) {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  if (flState.busy) {
    if (typeof showToast === 'function') showToast(_t('fl.assetSyncBusy'));
    return;
  }
  const list = flDepreciableAssets();
  if (!list.length) {
    if (typeof showToast === 'function') showToast(_t('fl.noActiveAssets'));
    if (!fromInline) flMsg(_t('fl.noActiveAssets'));
    return;
  }
  flState.busy = true;
  if (!fromInline) flMsg(_t('fl.syncingAssets', { n: list.length }));
  else if (typeof showToast === 'function') showToast(_t('fl.syncingAssetsStash', { n: list.length }));
  const syncedNames = [];
  const failed = [];
  try {
    for (const asset of list) {
      const name = String(asset.name || asset.id || 'Asset');
      try {
        const row = flBuildAssetSyncRow(asset);
        await flRest('fin_assets?on_conflict=user_id,id', {
          method: 'POST', body: [row], prefer: 'resolution=merge-duplicates,return=minimal'
        });
        syncedNames.push(name);
      } catch (e) {
        failed.push(`${name}: ${e.message || e}`);
      }
    }
    if (failed.length) {
      const errTxt = _t('fl.assetSyncErr', { ok: syncedNames.length, n: list.length, err: failed.join(' | ') });
      if (typeof showToast === 'function') showToast(errTxt);
      if (!fromInline) { flState.msg = errTxt; flState.msgErr = true; }
      else { flState.msg = errTxt; flState.msgErr = true; }
    } else {
      const sfx = syncedNames.length === 1 ? '' : (typeof getLang === 'function' && getLang() === 'en' ? 's' : 'e');
      const okTxt = _t('fl.assetSyncOk', { n: syncedNames.length, sfx, names: syncedNames.join(', ') });
      if (typeof showToast === 'function') showToast(okTxt);
      if (!fromInline) { flState.msg = okTxt; flState.msgErr = false; }
      else { flState.msg = okTxt; flState.msgErr = false; }
    }
  } finally {
    flState.busy = false;
    if (!fromInline) sfRenderExport();
  }
}

function flToggleMapPanel(e) {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  flState.mapOpen = !flState.mapOpen;
  const panel = typeof document !== 'undefined' ? document.getElementById('flMapPanel') : null;
  const btn = typeof document !== 'undefined' ? document.getElementById('flMapToggleBtn') : null;
  if (panel && btn) {
    panel.classList.toggle('hidden', !flState.mapOpen);
    btn.setAttribute('aria-expanded', flState.mapOpen ? 'true' : 'false');
    btn.className = `w-7 h-7 rounded-xl border ${flState.mapOpen ? 'bg-sky-500/20 border-sky-400/50 text-sky-200' : 'bg-zinc-800 hover:bg-zinc-700 border-border text-zinc-300 hover:text-white'} inline-flex items-center justify-center transition shrink-0`;
  } else if (typeof sfRenderExport === 'function') {
    sfRenderExport();
  }
}

function flCloseMapPanel() {
  if (!flState.mapOpen) return;
  flState.mapOpen = false;
  const panel = typeof document !== 'undefined' ? document.getElementById('flMapPanel') : null;
  const btn = typeof document !== 'undefined' ? document.getElementById('flMapToggleBtn') : null;
  if (panel && btn) {
    panel.classList.add('hidden');
    btn.setAttribute('aria-expanded', 'false');
    btn.className = 'w-7 h-7 rounded-xl border bg-zinc-800 hover:bg-zinc-700 border-border text-zinc-300 hover:text-white inline-flex items-center justify-center transition shrink-0';
  }
}

function flToggleIncompletePanel(ev) {
  if (ev) { ev.preventDefault(); ev.stopPropagation(); }
  flState.incompleteOpen = !flState.incompleteOpen;
  if (typeof sfRenderExport === 'function') sfRenderExport();
  if (flState.incompleteOpen && typeof document !== 'undefined') {
    setTimeout(() => {
      const panel = document.getElementById('flIncompletePanel');
      if (panel && typeof panel.scrollIntoView === 'function') panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 30);
  }
}

function flCloseIncompletePanel() {
  if (!flState.incompleteOpen) return;
  flState.incompleteOpen = false;
  if (typeof sfRenderExport === 'function') sfRenderExport();
}

function flOpenIncompleteReceipt(purId) {
  const id = String(purId || '').trim();
  if (!id) return;
  if (typeof sfOpenAlloc === 'function') {
    sfOpenAlloc(id);
  } else if (typeof sfOpenReceiptDetail === 'function') {
    sfOpenReceiptDetail(id);
  }
}

function flRenderBookingSection(ex) {
  if (typeof isModuleEnabled === 'function' && !isModuleEnabled('finance')) return '';
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const s = flSession();
  const box = 'rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2.5';
  const inp = 'w-full bg-zinc-950 border border-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-400/60';
  const msg = `<div id="flStatusMsg" class="text-[11px] ${flState.msg ? (flState.msgErr ? 'text-cyan-300' : 'text-cyan-300') : 'hidden'}">${flState.msg ? invEsc(flState.msg) : ''}</div>`;
  const head = `<div class="text-xs font-semibold text-white">${_t('fl.bookCardTitle')}</div>`;
  if (!s) {
    const expiredBanner = flState.authStatus === 'expired'
      ? `<div class="rounded-xl bg-cyan-500/15 border border-cyan-500/35 px-2.5 py-1.5 text-[11px] text-cyan-200">${invEsc(flState.authError || _t('fl.sessionExpired'))}</div>`
      : '';
    return `<div class="${box}">${head}
      ${expiredBanner}
      <p class="text-[10px] text-zinc-500">${_t('fl.loginHint')}</p>
      <input id="flEmail" type="email" autocomplete="username" placeholder="${invEsc(_t('fl.phEmail'))}" value="${invEsc(flState.email)}" onkeydown="if(event.key==='Enter'){ const p=document.getElementById('flPw'); if(p) p.focus(); }" ${flState.busy ? 'disabled' : ''} class="${inp}">
      <input id="flPw" type="password" autocomplete="current-password" placeholder="${invEsc(_t('fl.phPassword'))}" onkeydown="if(event.key==='Enter') flLogin()" ${flState.busy ? 'disabled' : ''} class="${inp}">
      <button id="flLoginBtn" type="button" onclick="flLogin()" ${flState.busy ? 'disabled' : ''} class="w-full py-2 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold disabled:opacity-50">${flState.busy ? _t('fl.loggingIn') : (flState.authStatus === 'expired' ? _t('fl.relogin') : _t('fl.login'))}</button>
      ${msg}</div>`;
  }
  if (!flState.accounts && !flState.loading && !flState.loadFailed) { flState.loading = true; setTimeout(() => flLoadAccounts(), 0); }
  const byId = new Map((state.purchases || []).map(p => [p.id, p]));
  const sum = flSummarizeExportStatus(ex);
  const pending = flPending(ex);
  const donePurs = ex.headers.map(h => byId.get(h.id)).filter(p => p && p.finDocId);
  const done = donePurs.length;
  const stCounts = { cleared: sum.cleared, open: sum.clearingOpen1900, reversed: sum.reversed, unknown: sum.unknown, incomplete: sum.incompleteSplits };
  const overdueList = [];
  donePurs.forEach(p => {
    const info = flPurchaseStatusInfo(p);
    if (!info) return;
    if (info.overdue) overdueList.push({ p, age: info.age });
  });
  const statusSummary = done ? [
    stCounts.cleared ? `<span class="text-emerald-300">✓ ${_t('fl.stSumCleared', { n: stCounts.cleared })}</span>` : '',
    stCounts.open ? `<span class="text-sky-300 inline-flex items-center gap-1">${uiIcon('hourglass', 'w-3 h-3')}<span>${_t('fl.stSumOpen1900', { n: stCounts.open })}</span></span>` : '',
    stCounts.incomplete ? `<button type="button" onclick="flToggleIncompletePanel(event)" aria-expanded="${flState.incompleteOpen ? 'true' : 'false'}" aria-controls="flIncompletePanel" class="text-cyan-300 font-semibold hover:underline focus:outline-none focus:ring-1 focus:ring-cyan-400/60 rounded cursor-pointer inline-flex items-center gap-0.5">⚠ ${_t('fl.stSumIncomplete', { n: stCounts.incomplete })}</button>` : '',
    stCounts.reversed ? `<span class="text-rose-300">↺ ${_t('fl.stSumReversed', { n: stCounts.reversed })}</span>` : '',
    stCounts.unknown ? `<span class="text-zinc-400">${_t('fl.statusUnchecked', { n: stCounts.unknown })}</span>` : ''
  ].filter(Boolean).join(' · ') : '';
  const splitsByRecMap = new Map();
  ((ex && ex.splits) || []).forEach(sp => {
    if (!sp || !sp.receiptId) return;
    const arr = splitsByRecMap.get(sp.receiptId) || [];
    arr.push(sp);
    splitsByRecMap.set(sp.receiptId, arr);
  });
  const incompletePanelHtml = (flState.incompleteOpen && sum.incompleteHeaders.length) ? `<div id="flIncompletePanel" class="rounded-xl bg-zinc-950/80 border border-cyan-500/35 p-2.5 space-y-2">
    <div class="flex items-center justify-between gap-2 pb-1.5 border-b border-zinc-800/80">
      <span class="text-[11px] font-semibold text-cyan-300">⚠ ${_t('fl.incompletePanelTitle', { n: sum.incompleteHeaders.length })}</span>
      <button type="button" onclick="flCloseIncompletePanel()" aria-label="${invEsc(_t('fe.close'))}" class="text-[10px] text-zinc-400 hover:text-white px-1.5 py-0.5 rounded-md hover:bg-zinc-800 transition cursor-pointer">✕</button>
    </div>
    <div class="space-y-1.5">
      ${sum.incompleteHeaders.map(h => {
        const p = byId.get(h.id);
        const st = flEvaluatePurchaseStatus(p, h, splitsByRecMap.get(h.id) || []);
        const reasons = st.incompleteReasons.length ? st.incompleteReasons.join(' · ') : _t('fe.incompleteFallback');
        const merchant = h.merchant || (p && p.store) || _t('fe.receipt');
        return `<div class="rounded-lg bg-zinc-900/90 border border-zinc-800/90 px-2.5 py-2 flex items-start justify-between gap-2">
          <div class="min-w-0 flex-1 space-y-0.5">
            <div class="text-[11px] font-semibold text-zinc-100 truncate">${invEsc(h.date || (p && p.date) || '–')} · ${invEsc(merchant)}</div>
            <div class="text-[10px] text-cyan-300/90 leading-snug">${invEsc(reasons)}</div>
          </div>
          <div class="shrink-0 flex flex-col items-end gap-1">
            <span class="text-[11px] font-semibold text-white tabular-nums">${invEur(h.totalAmount)}</span>
            <button type="button" onclick="flOpenIncompleteReceipt('${invEsc(h.id)}')" class="px-2 py-0.5 rounded-md bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-[10px] font-semibold transition cursor-pointer">${_t('fl.openReceiptBtn')}</button>
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>` : '';
  const overdueHtml = overdueList.length ? `<div class="rounded-xl bg-zinc-950/70 border border-cyan-500/30 p-2 space-y-1">
    <div class="text-[11px] font-semibold text-cyan-300 inline-flex items-center gap-1">${uiIcon('alert', 'w-3.5 h-3.5 shrink-0')}<span>${_t('fl.overdueTitle', { n: overdueList.length, sfx: overdueList.length > 1 ? 's' : '' })}</span></div>
    <p class="text-[10px] text-zinc-400">${_t('fl.overdueSub')}</p>
    ${overdueList.slice(0, 5).map(({ p, age }) => `<div class="flex justify-between gap-2 text-[10px] text-zinc-300"><span class="truncate">${invEsc(p.date)} · ${invEsc(p.store || '')} (${age}T)</span><span class="shrink-0 font-semibold">${invEur(p.totalAmount)}</span></div>`).join('')}
    ${overdueList.length > 5 ? `<div class="text-[10px] text-zinc-500">${_t('fl.andMore', { n: overdueList.length - 5 })}</div>` : ''}
  </div>` : '';
  const tags = flState.accounts ? [...new Set(ex.splits.map(x => x.accountTag))] : [];
  const missingAccounts = tags.filter(t => !flAccountFor(t)).length;
  const configuredAccounts = tags.length - missingAccounts;
  let mapBadgeHtml = '';
  if (flState.loadFailed) {
    mapBadgeHtml = `<span class="px-1.5 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/35 text-[10px] font-medium text-rose-300">${_t('fl.accErrBadge')}</span>`;
  } else if (flState.accounts && tags.length) {
    mapBadgeHtml = missingAccounts > 0
      ? `<span class="px-1.5 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/35 text-[10px] font-semibold text-cyan-300" title="${invEsc(_t('fl.accMissingTitle', { n: missingAccounts }))}">${_t('fl.accCountBadge', { ok: configuredAccounts, n: tags.length })}</span>`
      : `<span class="px-1.5 py-0.5 rounded-md bg-zinc-800/80 border border-zinc-700/70 text-[10px] text-zinc-400" title="${invEsc(_t('fl.accAllTitle'))}">${_t('fl.accCountBadge', { ok: configuredAccounts, n: tags.length })}</span>`;
  }
  let mapHtml = flState.loadFailed ? `<button type="button" onclick="flState.loadFailed = false; sfRenderExport()" class="text-[11px] text-sky-300 underline text-left">${_t('fl.reloadAccounts')}</button>` : `<div class="text-[11px] text-zinc-500">${_t('fl.loadingAccounts')}</div>`;
  if (flState.accounts) {
    const costObjs = flActiveCostObjects();
    mapHtml = tags.map(t => {
      const cur = flAccountFor(t);
      const curCo = flCostObjectFor(t);
      const opts = flAccountsForTag(t);
      const coBtn = typeof flCoPickerButtonHtml === 'function'
        ? flCoPickerButtonHtml({
          selectedId: curCo,
          onclick: `flOpenCoPicker({ mode: 'tag', tag: '${invEsc(t)}', currentId: '${invEsc(curCo)}', currentAccountId: '${invEsc(cur)}', showAccountSelect: true, title: '${invEsc((SA_TAGS[t] || SA_TAGS.OTHER).label)}' })`
        })
        : `<select onchange="flSetCostObjectMap('${t}', this.value)" class="${inp} !py-1.5" title="${invEsc(_t('fl.stdCoTitle'))}"><option value="">${_t('fe.noObject')}</option>${costObjs.map(o => `<option value="${invEsc(o.id)}" ${String(o.id) === curCo ? 'selected' : ''}>${invEsc(flCostObjectLabel(o))}</option>`).join('')}</select>`;
      return `<div class="space-y-1">
        <div class="text-[11px] font-medium text-sky-300">${invEsc((SA_TAGS[t] || SA_TAGS.OTHER).label)}</div>
        <div class="grid ${costObjs.length || flSession() ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-1.5">
          <select onchange="flSetMap('${t}', this.value)" class="${inp} !py-1.5" title="${invEsc(_t('fl.stdAccTitle'))}"><option value="">${_t('fe.selectAccount')}</option>${opts.map(a => `<option value="${invEsc(a.id)}" ${a.id === cur ? 'selected' : ''}>${invEsc(a.id)} ${invEsc(a.name)}</option>`).join('')}</select>
          ${costObjs.length || flSession() ? coBtn : ''}
        </div>
      </div>`;
    }).join('');
  }
  return `<div class="${box}">
    <div class="flex flex-wrap items-center justify-between gap-2">${head}<div class="flex items-center gap-2">${mapBadgeHtml}<span class="text-[10px] text-zinc-500">${_t('fl.accountProfileSync')}</span><button id="flMapToggleBtn" type="button" onclick="flToggleMapPanel(event)" aria-label="${invEsc(_t('fl.cfgMapAria'))}" aria-expanded="${flState.mapOpen ? 'true' : 'false'}" aria-controls="flMapPanel" title="${invEsc(_t('fl.cfgMapAria'))}" class="w-7 h-7 rounded-xl border ${flState.mapOpen ? 'bg-sky-500/20 border-sky-400/50 text-sky-200' : 'bg-zinc-800 hover:bg-zinc-700 border-border text-zinc-300 hover:text-white'} inline-flex items-center justify-center transition shrink-0">${typeof uiIcon === 'function' ? uiIcon('gear', 'w-3.5 h-3.5') : '⚙'}</button></div></div>
    <div id="flMapPanel" class="${flState.mapOpen ? '' : 'hidden'} rounded-xl bg-zinc-950/70 border border-zinc-800/90 p-2.5 space-y-2.5">
      <div class="flex items-center justify-between gap-2 pb-1.5 border-b border-zinc-800/80">
        <span class="text-[11px] font-semibold text-zinc-200">${_t('fl.stdMapTitle')}</span>
        <button type="button" onclick="flCloseMapPanel()" aria-label="${invEsc(_t('fl.closeMapAria'))}" class="text-[10px] text-zinc-400 hover:text-white px-1.5 py-0.5 rounded-md hover:bg-zinc-800 transition">✕</button>
      </div>
      ${mapHtml}
    </div>
    <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400 pt-1 border-t border-zinc-800/80"><span class="inline-flex flex-wrap items-center gap-x-1 gap-y-0.5"><span>${_t('fl.statusLine', { p: sum.pendingBooking, d: done })}</span>${sum.pendingResync ? `<span class="text-sky-300"> · ${_t('fl.resyncShort', { n: sum.pendingResync })}</span>` : ''}${sum.incompleteSplits ? `<span> · </span><button type="button" onclick="flToggleIncompletePanel(event)" aria-expanded="${flState.incompleteOpen ? 'true' : 'false'}" aria-controls="flIncompletePanel" class="text-cyan-300 hover:underline focus:outline-none focus:ring-1 focus:ring-cyan-400/60 rounded cursor-pointer">${_t('fl.incompleteCountOnly', { n: sum.incompleteSplits })}</button>` : ''}</span><span class="flex items-center gap-2">${done ? `<button type="button" onclick="event.preventDefault(); flSyncStatus()" ${flState.syncingStatus ? 'disabled aria-busy="true"' : ''} class="text-[10px] text-sky-300 hover:text-sky-200 underline disabled:opacity-60 inline-flex items-center gap-1 cursor-pointer">${flState.syncingStatus ? `<span class="inline-block w-2.5 h-2.5 border border-sky-300 border-t-transparent rounded-full animate-spin"></span><span>${_t('fe.checking')}</span>` : _t('fe.syncStatus')}</button>` : ''}<button type="button" onclick="flShowStatusHelp()" title="${invEsc(_t('fl.statusHelpTitle'))}" aria-label="${invEsc(_t('fl.statusHelpAria'))}" class="w-5 h-5 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-border text-[10px] font-semibold text-zinc-300 hover:text-white inline-flex items-center justify-center">ⓘ</button></span></div>
    ${statusSummary ? `<div class="text-[10px] flex flex-wrap gap-x-2 gap-y-0.5">${statusSummary}</div>` : ''}
    ${incompletePanelHtml}
    ${overdueHtml}
    ${flQueueHtml()}
    ${(() => {
      const legacyOpen = flLegacyOpenToUpgrade(ex);
      return legacyOpen.length
        ? `<button type="button" onclick="flUpgradeOpenLegacy()" ${flState.busy ? 'disabled' : ''} class="w-full py-2 rounded-xl border border-sky-500/35 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 text-[11px] font-medium disabled:opacity-40">${_t('fl.upgradeBtn', { n: legacyOpen.length })}</button>`
        : '';
    })()}
    ${(state.purchases || []).some(p => p && !p.excludedFromEmber && !p.deleted_at && p.finDocId && p.finStatus !== 'reversed' && !p.finLinesAt && (p.items || []).length) ? `<button type="button" onclick="flBackfillLines()" ${flState.busy ? 'disabled' : ''} class="w-full py-2 rounded-xl border border-border text-zinc-300 hover:text-white text-[11px] font-medium disabled:opacity-40">${_t('fl.backfillBtn')}</button>` : ''}
    ${msg}</div>`;
}

function flRenderAssetsDmsSection() {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const box = 'rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2.5';
  const inp = 'w-full bg-zinc-950 border border-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-400/60';
  const s = flSession();
  const assets = flDepreciableAssets();
  const afaSum = assets.filter(a => a.status !== 'RETIRED').reduce((sum, a) => sum + (typeof saMonthlyDepreciation === 'function' ? saMonthlyDepreciation(a) : 0), 0);
  const assetsHtml = `<div class="${box}">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="text-xs font-semibold text-white">${_t('fl.assetsTitle')}${assets.length ? `: ${assets.length} Asset${assets.length === 1 ? '' : 's'}` : ''}</div>
        <div class="text-[11px] text-zinc-400">${assets.length ? `${_t('fl.monthlyAfa')} <span class="text-zinc-200 font-semibold">${invEur(afaSum)}</span>` : _t('fl.noActiveAssetsShort')}</div>
      </div>
      ${assets.length ? `<button type="button" onclick="${s ? 'flSyncAssets()' : "flOpenAuthModal('')"}" ${flState.busy ? 'disabled' : ''} class="px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-xs font-semibold shrink-0 disabled:opacity-40">${s ? _t('fl.syncToStash') : _t('fl.loginBtn')}</button>` : ''}
    </div>
    ${flState.msg ? `<div class="text-[11px] text-cyan-300">${invEsc(flState.msg)}</div>` : ''}
  </div>`;

  const dmsCfg = typeof dmsConfig === 'function' ? dmsConfig() : { provider: 'supabase', endpoint: '', autoArchive: true };
  const dmsQueueLen = typeof dmsPendingQueue === 'function' ? dmsPendingQueue().length : 0;
  const dmsHtml = `<div class="${box}">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="text-xs font-semibold text-white">${_t('fl.dmsTitle')}</div>
      ${dmsQueueLen ? `<button type="button" onclick="if(typeof dmsFlushQueue==='function') dmsFlushQueue()" class="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-[11px] font-semibold text-cyan-300 inline-flex items-center gap-1">${uiIcon('hourglass', 'w-3 h-3')}<span>${_t('fl.dmsRetryCount', { n: dmsQueueLen })}</span></button>` : `<span class="text-[11px] text-emerald-400">${_t('fl.dmsSynced')}</span>`}
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
      <select aria-label="${invEsc(_t('fl.dmsTargetAria'))}" onchange="if(typeof dmsSetConfig==='function') dmsSetConfig({provider: this.value}); sfRenderExport()" class="${inp} !py-2">
        <option value="supabase" ${dmsCfg.provider === 'supabase' ? 'selected' : ''}>${_t('fl.dmsSupabase')}</option>
        <option value="custom" ${dmsCfg.provider === 'custom' ? 'selected' : ''}>${_t('fl.dmsCustom')}</option>
      </select>
      <label class="flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-950 border border-border text-zinc-300 cursor-pointer">
        <input type="checkbox" ${dmsCfg.autoArchive !== false ? 'checked' : ''} onchange="if(typeof dmsSetConfig==='function') dmsSetConfig({autoArchive: this.checked})" class="accent-cyan-500">
        <span>${_t('fl.dmsAutoArchive')}</span>
      </label>
    </div>
    ${dmsCfg.provider === 'custom' ? `<input type="url" placeholder="https://dms.example.com/upload" value="${invEsc(dmsCfg.endpoint)}" onchange="if(typeof dmsSetConfig==='function') dmsSetConfig({endpoint: this.value.trim()})" class="${inp}">` : ''}
  </div>`;

  return `${assetsHtml}${dmsHtml}`;
}

function flSection(ex) {
  return flRenderBookingSection(ex);
}

function flFooterHtml(ex) {
  if (typeof isModuleEnabled === 'function' && !isModuleEnabled('finance')) return '';
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const s = flSession();
  if (!s) return '';
  const sum = flSummarizeExportStatus(ex);
  const pending = flPending(ex);
  const coBtn = flState.accounts
    ? `<button type="button" onclick="flOpenCoPicker({ mode: 'browse', title: '${invEsc(_t('fl.coTitle'))}' })" class="px-3 py-2.5 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-200 text-xs font-semibold shrink-0 whitespace-nowrap">${_t('fl.internalOrders')}</button>`
    : '';
  let postLabel = _t('fl.footerAllBooked');
  if (pending.length) {
    if (sum.pendingBooking === 0 && sum.pendingResync > 0) {
      postLabel = _t('fl.footerResyncCount', { n: sum.pendingResync });
    } else if (sum.pendingResync > 0) {
      postLabel = _t('fl.footerPostMixed', { n: pending.length, r: sum.pendingResync });
    } else {
      postLabel = _t('fl.footerPostCount', { n: pending.length });
    }
  } else if (sum.incompleteSplits > 0) {
    postLabel = _t('fl.footerIncomplete', { n: sum.incompleteSplits });
  } else if (sum.clearingOpen1900 > 0) {
    postLabel = _t('fl.footerOpen1900', { n: sum.clearingOpen1900 });
  }
  return `<div class="flex flex-wrap sm:flex-nowrap items-stretch gap-2">
    ${coBtn}
    <button type="button" onclick="flPostConfirm()" ${flState.busy || !flState.accounts || !pending.length ? 'disabled' : ''} class="flex-1 min-w-[200px] py-2.5 px-3 rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-zinc-950 text-xs font-semibold text-center leading-snug disabled:opacity-40">${postLabel}</button>
  </div>`;
}

function flBuildDmsPatch(purchase) {
  if (!purchase || !purchase.dmsRef) return null;
  const ref = typeof dmsNormalizeRef === 'function' ? dmsNormalizeRef(purchase.dmsRef) : purchase.dmsRef;
  if (!ref) return null;
  return { dms_ref: ref };
}

async function flSyncDmsRef(purchase) {
  if (!purchase || !purchase.finDocId || purchase.finDocId === 'vorhanden') return false;
  const patch = flBuildDmsPatch(purchase);
  if (!patch) return false;
  try {
    await flRest(`fin_documents?id=eq.${encodeURIComponent(purchase.finDocId)}`, {
      method: 'PATCH',
      body: patch,
      prefer: 'return=minimal'
    });
    return true;
  } catch (e) {
    if (/dms_ref/i.test(e && e.message || '')) return false; // Migration noch nicht eingespielt
    throw e;
  }
}

async function flSyncDmsBatch(purchases) {
  if (!Array.isArray(purchases) || !purchases.length) return 0;
  let ok = 0;
  await flPool(purchases, 4, async p => {
    const sent = await flSyncDmsRef(p).catch(() => false);
    if (sent) ok++;
  });
  return ok;
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('DOMContentLoaded', () => {
    flEnsureSession({ silent: true }).catch(() => {});
  });
  if (!document._flMapKeyListenerAdded) {
    document._flMapKeyListenerAdded = true;
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !flState.mapOpen) return;
      if (typeof flCoPickerState !== 'undefined' && flCoPickerState.open) return;
      if (flState.authModalOpen) return;
      flCloseMapPanel();
    });
  }
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('online', () => {
    flEnsureSession({ silent: true }).catch(() => {});
  });
}


// =====================================================================
// Erweiterter CO-Auswahldialog (Kostenstellen & Innenaufträge + Detailbilder + CRUD)
// =====================================================================
const FL_CO_BUCKET = 'cost-object-images';
const FL_CO_CODE_RE = /^[A-Z0-9][A-Z0-9_-]{1,39}$/;

const FL_CO_PRESETS = {
  travel:   { label: 'Reise',       icon: '✈️', grad: 'from-sky-500/30 via-sky-500/20 to-zinc-900',    badge: 'bg-sky-500/20 text-sky-200 border-sky-500/40' },
  housing:  { label: 'Wohnen',      icon: '🏠', grad: 'from-cyan-500/30 via-sky-500/20 to-zinc-900',  badge: 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40' },
  sport:    { label: 'Sport',       icon: '🏃', grad: 'from-emerald-500/30 via-teal-500/20 to-zinc-900',  badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40' },
  event:    { label: 'Event',       icon: '🎉', grad: 'from-pink-500/30 via-rose-500/20 to-zinc-900',     badge: 'bg-pink-500/20 text-pink-200 border-pink-500/40' },
  project:  { label: 'Projekt',     icon: '🧩', grad: 'from-sky-500/30 via-sky-500/20 to-zinc-900', badge: 'bg-sky-500/20 text-sky-200 border-sky-500/40' },
  mobility: { label: 'Mobilität',   icon: '🚗', grad: 'from-cyan-500/30 via-sky-500/20 to-zinc-900',      badge: 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40' },
  health:   { label: 'Gesundheit',  icon: '❤️', grad: 'from-rose-500/30 via-red-500/20 to-zinc-900',      badge: 'bg-rose-500/20 text-rose-200 border-rose-500/40' },
  default:  { label: 'Standard',    icon: '📁', grad: 'from-zinc-700/40 via-zinc-800/30 to-zinc-900',     badge: 'bg-zinc-700/40 text-zinc-200 border-zinc-600/50' }
};

const FL_CO_STATUS_META = {
  ACTIVE:  { label: 'Aktiv',         cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  PLANNED: { label: 'Geplant',       cls: 'bg-zinc-800 text-zinc-300 border-zinc-700' },
  CLOSED:  { label: 'Abgeschlossen', cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30' }
};

const FL_CO_SQL_MIGRATION = `-- Optionale Detailbild- & Zusatzfelder für Innenaufträge in Stash (idempotent)
ALTER TABLE public.fin_cost_objects
  ADD COLUMN IF NOT EXISTS is_statistical boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS image_preset text,
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS description text;

-- Optionaler Storage-Bucket für Projekt-/Innenauftrag-Bilder
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('cost-object-images', 'cost-object-images', true, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;

NOTIFY pgrst, 'reload schema';`;

const flCoPickerState = {
  open: false,
  mode: 'browse', // 'browse' | 'tag' | 'split'
  tag: '',
  splitIdx: -1,
  title: 'Kostenstellen & Innenaufträge',
  showAccountSelect: false,
  accountId: '',
  selectedId: '',
  query: '',
  typeFilter: 'ALL', // 'ALL' | 'INTERNAL_ORDER' | 'COST_CENTER'
  parentFilter: '',
  statusFilter: 'OPEN', // 'OPEN' | 'ALL'
  view: 'list', // 'list' | 'form'
  editId: null,
  form: null,
  assignAfterSave: true,
  saving: false,
  uploading: false,
  sqlHintOpen: false,
  errMsg: '',
  infoMsg: '',
  onSelect: null
};

function flEsc(v) {
  if (typeof invEsc === 'function') return invEsc(v);
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function flFmtEur(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '–';
  if (typeof invEur === 'function') return invEur(n);
  return n.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { style: 'currency', currency: 'EUR' });
}

function flCoLocalMetaMap() {
  const m = typeof state !== 'undefined' && state && state.settings && state.settings.financeLink && state.settings.financeLink.coMeta;
  return m && typeof m === 'object' ? m : {};
}

function flCoSaveLocalMeta(id, meta) {
  if (!id || typeof state === 'undefined' || !state) return;
  state.settings = state.settings || {};
  const f = state.settings.financeLink = state.settings.financeLink || {};
  f.coMeta = f.coMeta && typeof f.coMeta === 'object' ? f.coMeta : {};
  f.coMeta[String(id)] = {
    image_preset: meta.image_preset || 'default',
    image_url: meta.image_url || '',
    description: meta.description || '',
    is_statistical: meta.is_statistical !== false
  };
  if (typeof saveState === 'function') saveState();
}

function flCoInferPreset(o, parentObj) {
  const txt = `${o && o.code || ''} ${o && o.name || ''} ${parentObj && parentObj.code || ''} ${parentObj && parentObj.name || ''} ${o && o.default_sector || ''}`.toLowerCase();
  if (/reisen|travel|urlaub|flug|hotel|5000/.test(txt)) return 'travel';
  if (/wohnen|umzug|wg|miete|housing|1000/.test(txt)) return 'housing';
  if (/sport|fitness|lauf|marathon|triathlon|3000/.test(txt)) return 'sport';
  if (/event|feier|hochzeit|konzert|festival/.test(txt)) return 'event';
  if (/mobil|auto|pkw|bahn|rad|1200/.test(txt)) return 'mobility';
  if (/gesund|arzt|pflege|health|3100/.test(txt)) return 'health';
  if (/projekt|project|4000|hobby|entwicklung/.test(txt)) return 'project';
  return 'default';
}

function flCoEnrich(o) {
  if (!o) return null;
  const all = flState.costObjects || [];
  const parent = o.parent_cost_object_id ? all.find(x => String(x.id) === String(o.parent_cost_object_id)) : null;
  const local = flCoLocalMetaMap()[String(o.id)] || {};
  const presetKey = (o.image_preset && FL_CO_PRESETS[o.image_preset]) ? o.image_preset
    : ((local.image_preset && FL_CO_PRESETS[local.image_preset]) ? local.image_preset : flCoInferPreset(o, parent));
  const preset = FL_CO_PRESETS[presetKey] || FL_CO_PRESETS.default;
  const imageUrl = (o.image_url != null ? String(o.image_url) : String(local.image_url || '')).trim();
  const description = (o.description != null ? String(o.description) : String(local.description || '')).trim();
  const isOrder = String(o.type || o.object_type || '').toUpperCase() === 'INTERNAL_ORDER' || /^IA_/i.test(String(o.code || ''));
  const isStatistical = o.is_statistical !== undefined ? !!o.is_statistical : (local.is_statistical !== undefined ? !!local.is_statistical : isOrder);
  return {
    ...o,
    isOrder,
    parent,
    presetKey,
    preset,
    imageUrl,
    description,
    isStatistical
  };
}

function flNextInternalOrderNumberHint() {
  const nums = (flState.costObjects || [])
    .filter(o => o && String(o.type || '').toUpperCase() === 'INTERNAL_ORDER')
    .map(o => Number(String(o.code || '').trim()))
    .filter(n => Number.isInteger(n) && n >= 10001 && n < 9999999);
  return nums.length ? Math.max(...nums) + 1 : 10001;
}

function flDefaultParentCostCenterId(tag) {
  const ksts = (flState.costObjects || []).filter(o => o && o.type === 'COST_CENTER' && o.status !== 'CLOSED');
  if (!ksts.length) return '';
  if (tag === 'FUEL') {
    const m = ksts.find(o => /1200|mobil/i.test(`${o.code || ''} ${o.name || ''}`));
    if (m) return String(m.id);
  }
  if (tag === 'FOOD_STOCK' || tag === 'DIRECT_FOOD') {
    const f = ksts.find(o => /1100|alltag|ernähr/i.test(`${o.code || ''} ${o.name || ''}`));
    if (f) return String(f.id);
  }
  const curId = flCoPickerState.selectedId;
  if (curId) {
    const cur = (flState.costObjects || []).find(o => String(o.id) === String(curId));
    if (cur && cur.type === 'COST_CENTER') return String(cur.id);
    if (cur && cur.parent_cost_object_id) return String(cur.parent_cost_object_id);
  }
  return String(ksts[0].id);
}

function flCoThumbHtml(enriched, size = 'sm') {
  if (!enriched) {
    return `<span class="${size === 'sm' ? 'w-5 h-5 text-[11px]' : 'w-8 h-8 text-sm'} rounded-lg bg-zinc-800 border border-zinc-700 inline-flex items-center justify-center shrink-0">–</span>`;
  }
  const p = enriched.preset;
  const dim = size === 'sm' ? 'w-5 h-5 text-[11px] rounded-md' : 'w-9 h-9 text-base rounded-xl';
  if (enriched.imageUrl) {
    return `<span class="${dim} relative overflow-hidden bg-gradient-to-br ${p.grad} border border-white/10 inline-flex items-center justify-center shrink-0">
      <img src="${flEsc(enriched.imageUrl)}" alt="" class="w-full h-full object-cover" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.classList.remove('hidden');">
      <span class="hidden">${p.icon}</span>
    </span>`;
  }
  return `<span class="${dim} bg-gradient-to-br ${p.grad} border border-white/10 inline-flex items-center justify-center shrink-0">${p.icon}</span>`;
}

const FL_CO_PRESET_KEYS = {
  travel: 'fl.presetTravel', housing: 'fl.presetHousing', sport: 'fl.presetSport', event: 'fl.presetEvent',
  project: 'fl.presetProject', mobility: 'fl.presetMobility', health: 'fl.presetHealth', default: 'fl.presetDefault'
};
function flCoPresetLabel(k) {
  const key = FL_CO_PRESET_KEYS[k] || 'fl.presetDefault';
  return typeof t === 'function' ? t(key) : ((FL_CO_PRESETS[k] && FL_CO_PRESETS[k].label) || 'Standard');
}
function flCoStatusLabel(k) {
  const map = { ACTIVE: 'fl.coStatusActive', PLANNED: 'fl.coStatusPlanned', CLOSED: 'fl.coStatusClosed' };
  const key = map[k] || 'fl.coStatusActive';
  return typeof t === 'function' ? t(key) : ((FL_CO_STATUS_META[k] && FL_CO_STATUS_META[k].label) || 'Aktiv');
}

function flCoBannerHtml(enriched, heightCls = 'h-32') {
  const p = (enriched && enriched.preset) || FL_CO_PRESETS.default;
  const pLbl = flCoPresetLabel(enriched && (enriched.presetKey || enriched.image_preset));
  const imgUrl = enriched && (enriched.imageUrl || enriched.image_url || '').trim();
  return `<div class="relative ${heightCls} w-full rounded-2xl overflow-hidden bg-gradient-to-br ${p.grad} border border-zinc-800 flex items-center justify-center">
    ${imgUrl ? `<img src="${flEsc(imgUrl)}" alt="${flEsc(enriched.name || 'Detailbild')}" class="w-full h-full object-cover" onerror="this.style.display='none';var fb=this.parentElement.querySelector('[data-co-fallback]');if(fb)fb.classList.remove('hidden');var err=this.parentElement.querySelector('[data-co-imgerr]');if(err)err.classList.remove('hidden');">` : ''}
    <div data-co-fallback class="${imgUrl ? 'hidden' : ''} flex flex-col items-center justify-center gap-1 text-center px-3">
      <span class="text-3xl leading-none">${p.icon}</span>
      <span class="text-[11px] font-medium text-zinc-200">${flEsc(pLbl)}</span>
    </div>
    <div data-co-imgerr class="hidden absolute bottom-2 left-2 right-2 px-2 py-1 rounded-lg bg-zinc-950/85 border border-cyan-500/40 text-[10px] text-cyan-200 text-center">${typeof t === 'function' ? t('fl.coImgFallback') : 'Bild-URL nicht ladbar – Preset-Fallback aktiv'}</div>
  </div>`;
}

function flCoPickerButtonHtml({ selectedId = '', onclick = '', disabled = false } = {}) {
  const obj = selectedId ? (flState.costObjects || []).find(o => String(o.id) === String(selectedId)) : null;
  const enr = obj ? flCoEnrich(obj) : null;
  const label = enr ? flCostObjectLabel(enr) : (typeof t === 'function' ? t('fl.coNonePick') : '– Kein Objekt (wählen / neu) –');
  return `<button type="button" ${disabled ? 'disabled' : ''} onclick="${onclick}" class="w-full bg-zinc-950 hover:bg-zinc-900 border border-border rounded-xl px-2.5 py-1.5 text-xs text-left flex items-center gap-2 transition disabled:opacity-50" title="${flEsc(typeof t === 'function' ? t('fl.coPickerBtnTitle') : 'Kontierungsobjekt suchen, anlegen oder bearbeiten')}">
    ${flCoThumbHtml(enr, 'sm')}
    <span class="min-w-0 flex-1 truncate ${enr ? 'text-white' : 'text-zinc-400'}">${flEsc(label)}</span>
    <span class="text-[10px] text-sky-300 shrink-0 font-semibold">🔍</span>
  </button>`;
}

async function flLoadCoUsage(force = false) {
  if (!flSession() || (flState.coUsage && !force)) return flState.coUsage || {};
  try {
    const rows = await flRest('fin_document_items?select=cost_object_id,amount,fin_documents!inner(status)&cost_object_id=not.is.null&fin_documents.status=neq.reversed&limit=2000');
    const map = {};
    (rows || []).forEach(r => {
      if (!r || !r.cost_object_id) return;
      const k = String(r.cost_object_id);
      if (!map[k]) map[k] = { count: 0, sum: 0 };
      map[k].count += 1;
      map[k].sum += Number(r.amount) || 0;
    });
    flState.coUsage = map;
    return map;
  } catch (e) {
    return flState.coUsage || {};
  }
}

async function flUploadCoImage(file) {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  if (!file) throw new Error(_t('fl.coNoFile'));
  if (typeof flToken !== 'function' || typeof flCfg !== 'function') throw new Error(_t('fl.coAuthMissing'));
  const token = await flToken();
  const supa = flCfg();
  if (!supa.url || !supa.anonKey) throw new Error(_t('fl.supaMissing'));
  let uid = '';
  try {
    const parts = String(token || '').split('.');
    if (parts.length >= 2) {
      const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      uid = JSON.parse(atob(b64)).sub || '';
    }
  } catch (e) {}
  if (!uid) throw new Error(_t('fl.coUidMissing'));

  let blob = file;
  let mime = file.type || 'image/jpeg';
  let ext = mime.includes('png') ? 'png' : (mime.includes('webp') ? 'webp' : 'jpg');
  if (typeof document !== 'undefined' && typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file);
      const maxDim = 1200;
      const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
      const w = Math.max(1, Math.round(bmp.width * scale));
      const h = Math.max(1, Math.round(bmp.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bmp, 0, 0, w, h);
      const compressed = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.84));
      if (compressed && compressed.size < blob.size) {
        blob = compressed; mime = 'image/jpeg'; ext = 'jpg';
      }
      if (typeof bmp.close === 'function') bmp.close();
    } catch (e) { /* Rohdatei verwenden */ }
  }
  const safeBase = String(file.name || 'order').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 32) || 'order';
  const path = `${uid}/co/${Date.now()}_${safeBase}.${ext}`;
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  const res = await fetch(`${supa.url}/storage/v1/object/${FL_CO_BUCKET}/${encodedPath}`, {
    method: 'POST',
    headers: { apikey: supa.anonKey, Authorization: `Bearer ${token}`, 'Content-Type': mime, 'x-upsert': 'true' },
    body: blob
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    const msg = (errJson && (errJson.message || errJson.error)) || `HTTP ${res.status}`;
    if (/bucket|not found|404/i.test(msg) || res.status === 404) {
      throw new Error(_t('fl.coBucketMissing', { b: FL_CO_BUCKET }));
    }
    throw new Error(_t('fl.coUploadFailed', { msg }));
  }
  // Öffentliche URL prüfen, sonst signierte URL anfordern
  const publicUrl = `${supa.url}/storage/v1/object/public/${FL_CO_BUCKET}/${encodedPath}`;
  try {
    const signRes = await fetch(`${supa.url}/storage/v1/object/sign/${FL_CO_BUCKET}/${encodedPath}`, {
      method: 'POST',
      headers: { apikey: supa.anonKey, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: 31536000 })
    });
    if (signRes.ok) {
      const sj = await signRes.json().catch(() => null);
      if (sj && sj.signedURL) {
        return { url: `${supa.url}/storage/v1${sj.signedURL}`, path };
      }
    }
  } catch (e) {}
  return { url: publicUrl, path };
}

async function flSaveCostObject(form, editId = null) {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const name = String(form.name || '').trim();
  if (!name) throw new Error(_t('fl.coNameReq'));
  const parentId = String(form.parent_cost_object_id || '').trim();
  if (!parentId) throw new Error(_t('fl.coParentReq'));
  const from = String(form.valid_from || '').trim() || null;
  const to = String(form.valid_to || '').trim() || null;
  if (from && to && to < from) throw new Error(_t('fl.coDateErr'));

  const budgetRaw = String(form.total_budget == null ? '' : form.total_budget).replace(',', '.').trim();
  let totalBudget = null;
  if (budgetRaw !== '') {
    totalBudget = Number(budgetRaw);
    if (!Number.isFinite(totalBudget) || totalBudget < 0) throw new Error(_t('fl.coBudgetErr'));
    totalBudget = Math.round(totalBudget * 100) / 100;
  }

  const rawCode = String(form.code || '').trim().toUpperCase();
  const isCreate = !editId;
  if (isCreate && rawCode) {
    if (!FL_CO_CODE_RE.test(rawCode)) throw new Error(_t('fl.coCodeErr'));
    const dup = (flState.costObjects || []).find(o => String(o.code || '').toUpperCase() === rawCode);
    if (dup) throw new Error(_t('fl.coCodeDup', { code: rawCode, name: dup.name }));
  }

  const extraFields = {
    is_statistical: form.is_statistical !== false,
    image_preset: FL_CO_PRESETS[form.image_preset] ? form.image_preset : 'default',
    image_url: String(form.image_url || '').trim() || null,
    description: String(form.description || '').trim() || null
  };

  const basePayload = {
    ...(isCreate ? (rawCode ? { code: rawCode } : {}) : {}),
    name,
    type: 'INTERNAL_ORDER',
    status: ['ACTIVE', 'PLANNED', 'CLOSED'].includes(form.status) ? form.status : 'ACTIVE',
    parent_cost_object_id: parentId,
    total_budget: totalBudget,
    valid_from: from,
    valid_to: to
  };

  let usedFallbackColumns = false;
  let usedFallbackNumber = false;
  const doWrite = async (payload) => {
    if (isCreate) {
      const rows = await flRest('fin_cost_objects', { method: 'POST', body: payload, prefer: 'return=representation' });
      return Array.isArray(rows) ? rows[0] : rows;
    }
    const rows = await flRest(`fin_cost_objects?id=eq.${encodeURIComponent(editId)}`, { method: 'PATCH', body: payload, prefer: 'return=representation' });
    return Array.isArray(rows) ? rows[0] : rows;
  };

  let saved = null;
  let payload = { ...basePayload, ...extraFields };
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      saved = await doWrite(payload);
      break;
    } catch (e) {
      const msg = String(e && e.message || '');
      if (e && e.code === '23505') throw new Error(_t('fl.coCodeTaken', { code: payload.code || rawCode }));
      if (isCreate && e && e.code === '23502' && !payload.code && !usedFallbackNumber) {
        usedFallbackNumber = true;
        payload = { ...payload, code: String(flNextInternalOrderNumberHint()) };
        continue;
      }
      if ((e && (e.code === 'PGRST204' || e.code === '42703')) || /image_preset|image_url|description|is_statistical|schema cache|column/i.test(msg)) {
        if (!usedFallbackColumns) {
          usedFallbackColumns = true;
          payload = { ...basePayload, ...(usedFallbackNumber ? { code: String(flNextInternalOrderNumberHint()) } : {}) };
          continue;
        }
      }
      throw e;
    }
  }

  if (!saved || !saved.id) throw new Error(_t('fl.coSaveNoRow'));
  // Zusatzfelder lokal sichern, falls DB-Spalten noch nicht migriert wurden
  if (usedFallbackColumns) flCoSaveLocalMeta(saved.id, extraFields);
  const merged = { ...saved, ...(usedFallbackColumns ? extraFields : {}) };
  const list = Array.isArray(flState.costObjects) ? flState.costObjects.slice() : [];
  const idx = list.findIndex(o => String(o.id) === String(merged.id));
  if (idx >= 0) list[idx] = merged; else list.push(merged);
  flState.costObjects = list;
  if (typeof co2State !== 'undefined') co2State.costObjects = list;
  return { saved: merged, usedFallbackColumns };
}

function flOpenCoPicker(opts = {}) {
  flCoPickerState.open = true;
  flCoPickerState.mode = opts.mode || 'browse';
  flCoPickerState.tag = opts.tag || '';
  flCoPickerState.splitIdx = Number.isInteger(opts.splitIdx) ? opts.splitIdx : -1;
  flCoPickerState.title = opts.title || (typeof t === 'function' ? t('fl.coTitle') : 'Kostenstellen & Innenaufträge');
  flCoPickerState.showAccountSelect = !!opts.showAccountSelect;
  flCoPickerState.accountId = opts.currentAccountId || '';
  flCoPickerState.selectedId = opts.currentId || '';
  flCoPickerState.query = '';
  flCoPickerState.typeFilter = 'ALL';
  flCoPickerState.parentFilter = '';
  flCoPickerState.statusFilter = 'OPEN';
  flCoPickerState.view = 'list';
  flCoPickerState.editId = null;
  flCoPickerState.form = null;
  flCoPickerState.assignAfterSave = true;
  flCoPickerState.errMsg = '';
  flCoPickerState.infoMsg = '';
  flCoPickerState.sqlHintOpen = false;
  flCoPickerState.onSelect = typeof opts.onSelect === 'function' ? opts.onSelect : null;
  flRenderCoPicker();
  flLoadCoUsage().then(() => { if (flCoPickerState.open && flCoPickerState.view === 'list') flRenderCoPicker(); }).catch(() => {});
}

function flCloseCoPicker() {
  flCoPickerState.open = false;
  const el = document.getElementById('coPickerOverlay');
  if (el) el.remove();
}

function flCoFilteredList() {
  const all = (flState.costObjects || []).map(flCoEnrich).filter(Boolean);
  const q = String(flCoPickerState.query || '').trim().toLowerCase();
  return all.filter(o => {
    if (flCoPickerState.statusFilter === 'OPEN' && o.status === 'CLOSED' && String(o.id) !== String(flCoPickerState.selectedId)) return false;
    if (flCoPickerState.typeFilter !== 'ALL' && o.type !== flCoPickerState.typeFilter) return false;
    if (flCoPickerState.parentFilter) {
      if (o.type === 'INTERNAL_ORDER' && String(o.parent_cost_object_id || '') !== flCoPickerState.parentFilter) return false;
      if (o.type !== 'INTERNAL_ORDER' && String(o.id) !== flCoPickerState.parentFilter) return false;
    }
    if (q) {
      const hay = `${o.code || ''} ${o.name || ''} ${o.description || ''} ${o.status || ''} ${o.parent ? `${o.parent.code} ${o.parent.name}` : ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => {
    if (a.type !== b.type) return a.type === 'INTERNAL_ORDER' ? -1 : 1;
    return String(b.code || '').localeCompare(String(a.code || ''));
  });
}

function flCoStartCreate(prefillName = '') {
  const parentId = flDefaultParentCostCenterId(flCoPickerState.tag);
  const parentObj = (flState.costObjects || []).find(o => String(o.id) === String(parentId)) || null;
  flCoPickerState.view = 'form';
  flCoPickerState.editId = null;
  flCoPickerState.errMsg = '';
  flCoPickerState.infoMsg = '';
  flCoPickerState.form = {
    code: '',
    name: prefillName,
    parent_cost_object_id: parentId,
    status: 'ACTIVE',
    is_statistical: true,
    image_preset: flCoInferPreset({ name: prefillName }, parentObj),
    image_url: '',
    total_budget: '',
    valid_from: '',
    valid_to: '',
    description: ''
  };
  flRenderCoPicker();
}

function flCoStartEdit(id) {
  const raw = (flState.costObjects || []).find(o => String(o.id) === String(id));
  if (!raw) return;
  const enr = flCoEnrich(raw);
  flCoPickerState.view = 'form';
  flCoPickerState.editId = String(raw.id);
  flCoPickerState.errMsg = '';
  flCoPickerState.infoMsg = '';
  flCoPickerState.form = {
    code: raw.code || '',
    name: raw.name || '',
    parent_cost_object_id: raw.parent_cost_object_id ? String(raw.parent_cost_object_id) : flDefaultParentCostCenterId(flCoPickerState.tag),
    status: raw.status || 'ACTIVE',
    is_statistical: enr.isStatistical,
    image_preset: enr.presetKey,
    image_url: enr.imageUrl,
    total_budget: raw.total_budget != null ? String(raw.total_budget) : '',
    valid_from: raw.valid_from || '',
    valid_to: raw.valid_to || '',
    description: enr.description
  };
  flRenderCoPicker();
}

function flCoFormSet(field, val) {
  if (!flCoPickerState.form) return;
  flCoPickerState.form[field] = val;
  if (field === 'image_preset' || field === 'image_url') flRenderCoPicker();
}

async function flCoHandleUpload(input) {
  const file = input && input.files && input.files[0];
  if (!file || !flCoPickerState.form) return;
  flCoPickerState.uploading = true;
  flCoPickerState.errMsg = '';
  flRenderCoPicker();
  try {
    const res = await flUploadCoImage(file);
    flCoPickerState.form.image_url = res.url;
    flCoPickerState.infoMsg = typeof t === 'function' ? t('fl.coImgUploaded') : '✓ Bild hochgeladen und verknüpft.';
  } catch (e) {
    flCoPickerState.errMsg = e.message || String(e);
  } finally {
    flCoPickerState.uploading = false;
    flRenderCoPicker();
  }
}

async function flCoSubmitForm() {
  if (flCoPickerState.saving || !flCoPickerState.form) return;
  flCoPickerState.saving = true;
  flCoPickerState.errMsg = '';
  flCoPickerState.infoMsg = '';
  flRenderCoPicker();
  try {
    const { saved, usedFallbackColumns } = await flSaveCostObject(flCoPickerState.form, flCoPickerState.editId);
    flCoPickerState.selectedId = String(saved.id);
    flCoPickerState.view = 'list';
    flCoPickerState.editId = null;
    const _t = typeof t === 'function' ? t : (k, p) => k;
    if (usedFallbackColumns) {
      flCoPickerState.sqlHintOpen = true;
      flCoPickerState.infoMsg = _t('fl.coSavedFallback', { code: saved.code });
    } else {
      flCoPickerState.infoMsg = _t('fl.coSaved', { code: saved.code, name: saved.name });
    }
    if (flCoPickerState.assignAfterSave && flCoPickerState.mode !== 'browse') {
      flCoApplySelection(String(saved.id));
      return;
    }
  } catch (e) {
    flCoPickerState.errMsg = e.message || String(e);
  } finally {
    flCoPickerState.saving = false;
    if (flCoPickerState.open) flRenderCoPicker();
  }
}

function flCoApplySelection(costObjectId) {
  const id = costObjectId ? String(costObjectId) : '';
  const accId = flCoPickerState.accountId || '';
  if (flCoPickerState.showAccountSelect && accId) {
    const val = flValidateKontierung({ accountId: accId, costObjectId: id });
    if (!val.ok) {
      flCoPickerState.errMsg = val.errors.join(' ');
      flRenderCoPicker();
      return;
    }
  }
  if (flCoPickerState.onSelect) {
    flCoPickerState.onSelect({ costObjectId: id, accountId: accId });
  } else if (flCoPickerState.mode === 'tag' && flCoPickerState.tag) {
    if (flCoPickerState.showAccountSelect && accId) flSetMap(flCoPickerState.tag, accId);
    flSetCostObjectMap(flCoPickerState.tag, id);
  }
  flCloseCoPicker();
  if (typeof sfRenderExport === 'function') sfRenderExport();
}

function flRenderCoPicker() {
  if (!flCoPickerState.open || typeof document === 'undefined') return;
  let overlay = document.getElementById('coPickerOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'coPickerOverlay';
    overlay.className = 'fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4';
    document.body.appendChild(overlay);
  }
  const inp = 'w-full bg-zinc-950 border border-border rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400/60';
  const ksts = (flState.costObjects || []).filter(o => o && o.type === 'COST_CENTER');
  const list = flCoFilteredList();
  const selObj = flCoPickerState.selectedId ? flCoEnrich((flState.costObjects || []).find(o => String(o.id) === String(flCoPickerState.selectedId))) : (list[0] || null);
  const usageMap = flState.coUsage || {};
  const accounts = flAllAllocatableAccounts();
  const kCheck = flValidateKontierung({ accountId: flCoPickerState.accountId, costObjectId: selObj ? selObj.id : '' });

  const _t = typeof t === 'function' ? t : (k, p) => k;
  let bodyHtml = '';
  if (flCoPickerState.view === 'form' && flCoPickerState.form) {
    const f = flCoPickerState.form;
    const isEdit = !!flCoPickerState.editId;
    const nextHint = flNextInternalOrderNumberHint();
    const previewObj = { ...f, preset: FL_CO_PRESETS[f.image_preset] || FL_CO_PRESETS.default, presetKey: f.image_preset, imageUrl: f.image_url };
    bodyHtml = `<div class="space-y-3 max-h-[72vh] overflow-y-auto pr-0.5">
      <div class="flex items-center justify-between gap-2">
        <div class="text-xs font-semibold text-sky-300">${isEdit ? _t('fl.coEditHdr', { code: flEsc(f.code) }) : _t('fl.coNewHdr')}</div>
        <button type="button" onclick="flCoPickerState.view='list';flCoPickerState.errMsg='';flRenderCoPicker()" class="text-[11px] text-zinc-400 hover:text-white">${_t('fl.coBackList')}</button>
      </div>
      ${flCoBannerHtml(previewObj, 'h-28')}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label class="text-[10px] text-zinc-400 block mb-0.5">${_t('fl.coLblName')}</label>
          <input id="coFormName" type="text" value="${flEsc(f.name)}" oninput="flCoFormSet('name', this.value)" placeholder="${flEsc(_t('fl.coPhName'))}" class="${inp}">
        </div>
        <div>
          <label class="text-[10px] text-zinc-400 block mb-0.5">${_t('fl.coLblParent')}</label>
          <select onchange="flCoFormSet('parent_cost_object_id', this.value)" class="${inp}">
            <option value="">${_t('fl.coPickParent')}</option>
            ${ksts.map(k => `<option value="${flEsc(k.id)}" ${String(k.id) === String(f.parent_cost_object_id) ? 'selected' : ''}>${flEsc(k.code)} · ${flEsc(k.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <div>
          <label class="text-[10px] text-zinc-400 block mb-0.5">${isEdit ? _t('fl.coLblCodeFixed') : _t('fl.coLblCodeAuto', { n: nextHint })}</label>
          <input type="text" ${isEdit ? 'disabled' : ''} value="${flEsc(f.code)}" oninput="flCoFormSet('code', this.value.toUpperCase())" placeholder="${isEdit ? '' : flEsc(_t('fl.coPhCodeAuto'))}" class="${inp} font-mono uppercase disabled:opacity-60">
        </div>
        <div>
          <label class="text-[10px] text-zinc-400 block mb-0.5">${_t('fl.coLblStatus')}</label>
          <select onchange="flCoFormSet('status', this.value)" class="${inp}">
            <option value="ACTIVE" ${f.status === 'ACTIVE' ? 'selected' : ''}>${_t('fl.coStatusActive')}</option>
            <option value="PLANNED" ${f.status === 'PLANNED' ? 'selected' : ''}>${_t('fl.coStatusPlanned')}</option>
            <option value="CLOSED" ${f.status === 'CLOSED' ? 'selected' : ''}>${_t('fl.coStatusClosed')}</option>
          </select>
        </div>
        <div class="col-span-2 sm:col-span-1 flex items-end pb-1">
          <label class="flex items-center gap-2 text-[11px] text-zinc-200 cursor-pointer">
            <input type="checkbox" ${f.is_statistical !== false ? 'checked' : ''} onchange="flCoFormSet('is_statistical', this.checked)" class="accent-sky-400">
            <span>${_t('fl.coStatistical')}</span>
          </label>
        </div>
      </div>
      <div>
        <label class="text-[10px] text-zinc-400 block mb-1">${_t('fl.coLblPreset')}</label>
        <div class="flex flex-wrap gap-1.5">
          ${Object.entries(FL_CO_PRESETS).map(([k, p]) => `<button type="button" onclick="flCoFormSet('image_preset', '${k}')" class="px-2 py-1 rounded-xl border text-[11px] flex items-center gap-1 transition ${f.image_preset === k ? 'border-sky-400 bg-sky-500/20 text-white font-semibold' : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-600'}"><span>${p.icon}</span><span>${flEsc(flCoPresetLabel(k))}</span></button>`).join('')}
        </div>
      </div>
      <div class="space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <label class="text-[10px] text-zinc-400">${_t('fl.coLblImgUrl')}</label>
          ${flCoPickerState.uploading ? `<span class="text-[10px] text-sky-300 font-semibold">${_t('fl.coUploading')}</span>` : ''}
        </div>
        ${typeof emberCaptureRenderBar === 'function' ? emberCaptureRenderBar({
          key: 'fl_co_image',
          allowPdf: false,
          compact: true,
          disabled: !!flCoPickerState.uploading,
          ariaLabel: _t('fl.coUploadAria'),
          onFiles: (files, ev) => flCoHandleUpload(ev.target)
        }) : `<label class="inline-flex text-[10px] px-2 py-0.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-sky-300 cursor-pointer font-semibold ${flCoPickerState.uploading ? 'opacity-50 pointer-events-none' : ''}">
          ${flCoPickerState.uploading ? _t('fl.coUploading') : _t('fl.coUploadBtn')}
          <input type="file" accept="image/jpeg,image/png,image/webp" class="hidden" onchange="flCoHandleUpload(this)">
        </label>`}
        <input type="url" value="${flEsc(f.image_url)}" onchange="flCoFormSet('image_url', this.value.trim())" placeholder="${flEsc(_t('fl.coPhImgUrl'))}" class="${inp}">
      </div>
      <div class="grid grid-cols-3 gap-2">
        <div>
          <label class="text-[10px] text-zinc-400 block mb-0.5">${_t('fl.coLblBudget')}</label>
          <input type="number" step="0.01" min="0" value="${flEsc(f.total_budget)}" oninput="flCoFormSet('total_budget', this.value)" placeholder="${flEsc(_t('fl.coPhBudget'))}" class="${inp}">
        </div>
        <div>
          <label class="text-[10px] text-zinc-400 block mb-0.5">${_t('fl.coLblFrom')}</label>
          <input type="date" value="${flEsc(f.valid_from)}" onchange="flCoFormSet('valid_from', this.value)" class="${inp}">
        </div>
        <div>
          <label class="text-[10px] text-zinc-400 block mb-0.5">${_t('fl.coLblTo')}</label>
          <input type="date" value="${flEsc(f.valid_to)}" onchange="flCoFormSet('valid_to', this.value)" class="${inp}">
        </div>
      </div>
      <div>
        <label class="text-[10px] text-zinc-400 block mb-0.5">${_t('fl.coLblDesc')}</label>
        <input type="text" value="${flEsc(f.description)}" oninput="flCoFormSet('description', this.value)" placeholder="${flEsc(_t('fl.coPhDesc'))}" class="${inp}">
      </div>
      ${flCoPickerState.mode !== 'browse' ? `<label class="flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer"><input type="checkbox" ${flCoPickerState.assignAfterSave ? 'checked' : ''} onchange="flCoPickerState.assignAfterSave=this.checked" class="accent-sky-400"><span>${_t('fl.coAssignAfter')}</span></label>` : ''}
      <div class="flex gap-2 pt-1">
        <button type="button" onclick="flCoPickerState.view='list';flCoPickerState.errMsg='';flRenderCoPicker()" class="px-3 py-2 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold">${_t('fe.cancel')}</button>
        <button type="button" onclick="flCoSubmitForm()" ${flCoPickerState.saving || flCoPickerState.uploading ? 'disabled' : ''} class="flex-1 py-2 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold disabled:opacity-40">${flCoPickerState.saving ? _t('fl.coSaving') : (isEdit ? _t('fl.coSaveChanges') : _t('fl.coCreateBtn'))}</button>
      </div>
    </div>`;
  } else {
    const u = selObj ? usageMap[String(selObj.id)] : null;
    const stMeta = selObj ? (FL_CO_STATUS_META[selObj.status] || FL_CO_STATUS_META.ACTIVE) : null;
    bodyHtml = `<div class="space-y-2.5">
      <div class="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
        <input type="search" value="${flEsc(flCoPickerState.query)}" oninput="flCoPickerState.query=this.value;flRenderCoPicker()" placeholder="${flEsc(_t('fl.coSearchPh'))}" class="${inp} sm:col-span-5">
        <select onchange="flCoPickerState.parentFilter=this.value;flRenderCoPicker()" class="${inp} sm:col-span-4">
          <option value="">${_t('fl.coAllParents')}</option>
          ${ksts.map(k => `<option value="${flEsc(k.id)}" ${String(k.id) === flCoPickerState.parentFilter ? 'selected' : ''}>${flEsc(k.code)} · ${flEsc(k.name)}</option>`).join('')}
        </select>
        <select onchange="flCoPickerState.statusFilter=this.value;flRenderCoPicker()" class="${inp} sm:col-span-3">
          <option value="OPEN" ${flCoPickerState.statusFilter === 'OPEN' ? 'selected' : ''}>${_t('fl.coFilterOpen')}</option>
          <option value="ALL" ${flCoPickerState.statusFilter === 'ALL' ? 'selected' : ''}>${_t('fl.coFilterAllStatus')}</option>
        </select>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        ${[['ALL', _t('fl.coTypeAll')], ['INTERNAL_ORDER', _t('fl.coTypeOrders')], ['COST_CENTER', _t('fl.coTypeCenters')]].map(([t, l]) => `<button type="button" onclick="flCoPickerState.typeFilter='${t}';flRenderCoPicker()" class="px-2.5 py-1 rounded-xl text-[11px] border transition ${flCoPickerState.typeFilter === t ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold' : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'}">${l}</button>`).join('')}
        <span class="ml-auto text-[10px] text-zinc-500">${_t('fl.coHits', { n: list.length })}</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        <div class="space-y-1 max-h-[38vh] overflow-y-auto pr-0.5">
          ${list.length ? list.map(o => {
            const active = selObj && String(selObj.id) === String(o.id);
            const sm = FL_CO_STATUS_META[o.status] || FL_CO_STATUS_META.ACTIVE;
            return `<button type="button" onclick="flCoPickerState.selectedId='${flEsc(o.id)}';flRenderCoPicker()" class="w-full text-left rounded-xl p-2 border transition flex items-center gap-2 ${active ? 'bg-sky-500/15 border-sky-400/70' : 'bg-zinc-950/70 border-zinc-800/80 hover:border-zinc-700'}">
              ${flCoThumbHtml(o, 'md')}
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <span class="text-[11px] font-mono text-sky-300 shrink-0">${flEsc(o.code)}</span>
                  <span class="text-xs font-semibold text-white truncate">${flEsc(o.name)}</span>
                </div>
                <div class="flex flex-wrap items-center gap-1 mt-0.5 text-[10px] text-zinc-400">
                  <span class="px-1.5 py-0 rounded border ${sm.cls}">${flEsc(flCoStatusLabel(o.status))}</span>
                  <span>${o.isOrder ? (o.isStatistical ? _t('fl.coOrderStat') : 'IA') : 'KST'}</span>
                  ${o.parent ? `<span class="truncate">· ${flEsc(o.parent.code)}</span>` : ''}
                </div>
              </div>
            </button>`;
          }).join('') : `<div class="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4 text-center space-y-2">
            <div class="text-xs text-zinc-400">${_t('fl.coEmpty')}</div>
            <button type="button" onclick="flCoStartCreate(${JSON.stringify(flCoPickerState.query || '')})" class="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-[11px] font-semibold">${flCoPickerState.query ? _t('fl.coCreateWithQuery', { q: flEsc(flCoPickerState.query) }) : _t('fl.coCreateNewShort')}</button>
          </div>`}
        </div>
        <div class="rounded-2xl bg-zinc-950/80 border border-zinc-800 p-2.5 space-y-2">
          ${selObj ? `
            ${flCoBannerHtml(selObj, 'h-28')}
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="text-[11px] font-mono text-sky-300">${flEsc(selObj.code)}</div>
                <div class="text-sm font-semibold text-white leading-tight">${flEsc(selObj.name)}</div>
              </div>
              ${selObj.isOrder ? `<button type="button" onclick="flCoStartEdit('${flEsc(selObj.id)}')" class="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] text-sky-300 font-semibold shrink-0">${_t('fl.coEditBtn')}</button>` : ''}
            </div>
            <div class="flex flex-wrap gap-1 text-[10px]">
              <span class="px-1.5 py-0.5 rounded border ${stMeta.cls}">${flEsc(flCoStatusLabel(selObj.status))}</span>
              <span class="px-1.5 py-0.5 rounded border border-zinc-700 bg-zinc-900 text-zinc-300">${selObj.isOrder ? (selObj.isStatistical ? _t('fl.coOrderStatLong') : _t('fl.coOrderLong')) : _t('fl.coCenterLong')}</span>
              ${selObj.parent ? `<span class="px-1.5 py-0.5 rounded border border-zinc-700 bg-zinc-900 text-zinc-300">KST: ${flEsc(selObj.parent.code)} · ${flEsc(selObj.parent.name)}</span>` : ''}
            </div>
            ${selObj.description ? `<p class="text-[11px] text-zinc-300">${flEsc(selObj.description)}</p>` : ''}
            <div class="grid grid-cols-2 gap-1.5 text-[10px] text-zinc-400">
              <div class="rounded-lg bg-zinc-900/80 px-2 py-1"><span class="block text-zinc-500">Budget</span><span class="text-white font-semibold">${selObj.total_budget != null ? flFmtEur(selObj.total_budget) : (selObj.monthly_budget != null ? `${flFmtEur(selObj.monthly_budget)}/M` : (selObj.annual_budget != null ? `${flFmtEur(selObj.annual_budget)}/J` : '–'))}</span></div>
              <div class="rounded-lg bg-zinc-900/80 px-2 py-1"><span class="block text-zinc-500">${_t('fl.coBookedInStash')}</span><span class="text-white font-semibold">${u ? `${u.count} Pos. · ${flFmtEur(u.sum)}` : '–'}</span></div>
            </div>
            ${(selObj.valid_from || selObj.valid_to) ? `<div class="text-[10px] text-zinc-400">${_t('fl.coPeriod', { f: flEsc(selObj.valid_from || '…'), t: flEsc(selObj.valid_to || '…') })}</div>` : ''}
          ` : `<div class="text-xs text-zinc-500 py-8 text-center">${_t('fl.coPickLeftHint')}</div>`}
        </div>
      </div>
      ${flCoPickerState.showAccountSelect ? `<div class="rounded-xl bg-zinc-950/70 border border-zinc-800 p-2 space-y-1">
        <label class="text-[10px] text-zinc-400 block">${_t('fl.coAccountLbl')}</label>
        <select onchange="flCoPickerState.accountId=this.value;flCoPickerState.errMsg='';flRenderCoPicker()" class="${inp}">
          <option value="">${_t('fe.selectAccount')}</option>
          ${accounts.map(a => `<option value="${flEsc(a.id)}" ${String(a.id) === String(flCoPickerState.accountId) ? 'selected' : ''}>${flEsc(a.id)} ${flEsc(a.name)}</option>`).join('')}
        </select>
      </div>` : ''}
      ${!kCheck.ok ? `<div class="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-2.5 py-1.5">${flEsc(kCheck.errors.join(' '))}</div>` : ''}
      ${kCheck.warnings.length ? `<div class="text-[11px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 rounded-xl px-2.5 py-1.5">${flEsc(kCheck.warnings.join(' '))}</div>` : ''}
      <div class="flex flex-wrap gap-2 pt-1">
        ${flCoPickerState.mode !== 'browse' ? `<button type="button" onclick="flCoApplySelection('')" class="px-3 py-2 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold">${_t('fe.noObject')}</button>` : ''}
        <button type="button" onclick="flCloseCoPicker()" class="px-3 py-2 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold">${flCoPickerState.mode === 'browse' ? _t('fe.close') : _t('fe.cancel')}</button>
        ${flCoPickerState.mode !== 'browse' && selObj ? `<button type="button" onclick="flCoApplySelection('${flEsc(selObj.id)}')" ${!kCheck.ok ? 'disabled' : ''} class="flex-1 py-2 rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-zinc-950 text-xs font-semibold disabled:opacity-40">${_t('fl.coSelectApply')}</button>` : ''}
      </div>
    </div>`;
  }

  overlay.innerHTML = `<div class="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl bg-card border-t sm:border border-border p-4 space-y-3 max-h-[92vh] overflow-y-auto shadow-2xl">
    <div class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <h3 class="text-sm sm:text-base font-semibold text-white truncate">${flEsc(flCoPickerState.title)}</h3>
        <p class="text-[10px] text-zinc-400">${_t('fl.coPickerSub', { n: flNextInternalOrderNumberHint() })}</p>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        ${flCoPickerState.view === 'list' ? `<button type="button" onclick="flCoStartCreate()" class="px-2.5 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-[11px] font-semibold">${_t('fl.coNewBtn')}</button>` : ''}
        <button type="button" onclick="flCloseCoPicker()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
    </div>
    ${flCoPickerState.errMsg ? `<div class="rounded-xl bg-rose-500/15 border border-rose-500/40 px-2.5 py-1.5 text-[11px] text-rose-200">${flEsc(flCoPickerState.errMsg)}</div>` : ''}
    ${flCoPickerState.infoMsg ? `<div class="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-2.5 py-1.5 text-[11px] text-emerald-200">${flEsc(flCoPickerState.infoMsg)}</div>` : ''}
    ${flCoPickerState.sqlHintOpen ? `<div class="rounded-xl bg-zinc-950 border border-cyan-500/35 p-2.5 space-y-1.5">
      <div class="flex items-center justify-between gap-2 text-[11px] text-cyan-200 font-semibold">
        <span>${_t('fl.coSqlHint')}</span>
        <button type="button" onclick="flCoPickerState.sqlHintOpen=false;flRenderCoPicker()" class="text-zinc-400 hover:text-white">✕</button>
      </div>
      <pre class="text-[10px] text-zinc-300 bg-zinc-900 rounded-lg p-2 overflow-x-auto select-all">${flEsc(FL_CO_SQL_MIGRATION)}</pre>
    </div>` : ''}
    ${bodyHtml}
  </div>`;
}
