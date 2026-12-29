// =====================================================================
// auth.js – Zentrale Supabase-Auth-Schicht für Ember
// Löst den bisherigen geheimen sync_key durch Supabase Auth (E-Mail/Passwort,
// Registrierung, Passwort-Reset, optional Magic Link) und JWT-basierte RLS ab.
// Teilt denselben Benutzerkontenpool (auth.uid()) wie Stash und versorgt
// automatisch finance-link.js (fuel_flow_fin_session) mit derselben Session.
// =====================================================================
(function (root) {
  'use strict';

  const AUTH_SESSION_KEY = 'ember_auth_session_v1';
  const FIN_SESSION_KEY = 'fuel_flow_fin_session'; // Kompatibilität mit finance-link.js / co2-ledger.js
  let _memSession = null;
  let _refreshPromise = null;
  let _authMode = 'login'; // 'login' | 'signup' | 'magic' | 'reset'
  const _listeners = new Set();

  function _cfg() {
    if (typeof getSyncConfig === 'function') {
      const c = getSyncConfig();
      return { url: String(c.url || '').replace(/\/$/, ''), anonKey: String(c.anonKey || '') };
    }
    return {
      url: 'https://odaxtofsxgzptrmwmpge.supabase.co',
      anonKey: 'sb_publishable_g6QltrJ_o277vLibdAx8AQ_XY74jXcq'
    };
  }

  function _isDemo() {
    return typeof DemoStorage !== 'undefined' && typeof DemoStorage.isActive === 'function' && DemoStorage.isActive();
  }

  function _readSessionRaw() {
    try {
      const raw = localStorage.getItem(AUTH_SESSION_KEY) || localStorage.getItem(FIN_SESSION_KEY);
      if (!raw) return _memSession;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        _memSession = parsed;
        return parsed;
      }
    } catch (e) {}
    return _memSession;
  }

  function _saveSession(data) {
    if (!data || !data.access_token) {
      _memSession = null;
      try { localStorage.removeItem(AUTH_SESSION_KEY); } catch (e) {}
      try { localStorage.removeItem(FIN_SESSION_KEY); } catch (e) {}
      _emit('SIGNED_OUT', null);
      return null;
    }
    const expiresIn = Number(data.expires_in) || 3600;
    const expiresAt = Number(data.expires_at) || (Math.floor(Date.now() / 1000) + expiresIn);
    const user = data.user || (_memSession && _memSession.user) || null;
    const email = (user && user.email) || data.email || '';
    const session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || (_memSession && _memSession.refresh_token) || '',
      token_type: data.token_type || 'bearer',
      expires_in: expiresIn,
      expires_at: expiresAt,
      user,
      email
    };
    _memSession = session;
    try {
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
      localStorage.setItem(FIN_SESSION_KEY, JSON.stringify(session));
    } catch (e) {}
    if (typeof flState !== 'undefined') {
      flState.email = email;
      flState.authStatus = 'authenticated';
      flState.authError = '';
    }
    _emit('SIGNED_IN', session);
    return session;
  }

  function _emit(event, session) {
    _listeners.forEach(fn => {
      try { fn(event, session); } catch (e) { console.warn('[ember-auth]', e); }
    });
  }

  function emberAuthOnStateChange(fn) {
    if (typeof fn !== 'function') return () => {};
    _listeners.add(fn);
    return () => _listeners.delete(fn);
  }

  function emberAuthGetSession() {
    return _readSessionRaw();
  }

  function emberAuthGetUserId() {
    const s = _readSessionRaw();
    return (s && s.user && s.user.id) ? String(s.user.id) : '';
  }

  function emberAuthGetEmail() {
    const s = _readSessionRaw();
    return (s && (s.email || (s.user && s.user.email))) ? String(s.email || s.user.email) : '';
  }

  function _decodeJwtExp(token) {
    try {
      const parts = String(token || '').split('.');
      if (parts.length !== 3) return 0;
      const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
      const payload = JSON.parse(atob(padded));
      const exp = Number(payload && payload.exp);
      return Number.isFinite(exp) && exp > 0 ? exp : 0;
    } catch (e) {
      return 0;
    }
  }

  function emberAuthIsExpired(s, skewSec = 90) {
    const sess = s || _readSessionRaw();
    if (!sess || !sess.access_token) return true;
    let exp = Number(sess.expires_at);
    if (!Number.isFinite(exp) || exp <= 0) {
      exp = _decodeJwtExp(sess.access_token);
    }
    if (!Number.isFinite(exp) || exp <= 0) return false;
    return (exp - Math.floor(Date.now() / 1000)) < skewSec;
  }

  function emberAuthGetAccessToken() {
    const s = _readSessionRaw();
    return (s && s.access_token) ? String(s.access_token) : '';
  }

  async function _authFetch(path, body, opts = {}) {
    const { url, anonKey } = _cfg();
    const res = await fetch(`${url}/auth/v1/${path}`, {
      method: opts.method || 'POST',
      headers: {
        'apikey': anonKey,
        'Content-Type': 'application/json',
        ...(opts.headers || {})
      },
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = json.error_description || json.msg || json.message || json.error || `HTTP ${res.status}`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return json;
  }

  async function emberAuthEnsureFreshToken(opts = {}) {
    const force = Boolean(opts && opts.force);
    const s = _readSessionRaw();
    if (!s || !s.access_token) return '';
    if (!force && !emberAuthIsExpired(s)) return s.access_token;
    if (!s.refresh_token) {
      if (force || emberAuthIsExpired(s, 0)) {
        _saveSession(null);
        return '';
      }
      return s.access_token;
    }
    if (_refreshPromise) return _refreshPromise;
    _refreshPromise = (async () => {
      try {
        const latest = _readSessionRaw() || s;
        const refreshToken = latest.refresh_token || s.refresh_token;
        const refreshed = await _authFetch('token?grant_type=refresh_token', { refresh_token: refreshToken });
        const saved = _saveSession(refreshed);
        return saved ? saved.access_token : '';
      } catch (e) {
        if (e && (e.status === 400 || e.status === 401 || e.status === 403)) {
          _saveSession(null);
        }
        return '';
      } finally {
        _refreshPromise = null;
      }
    })();
    return _refreshPromise;
  }

  async function emberAuthSignIn(email, password) {
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail || !password) throw new Error(typeof t === 'function' ? t('auth.errEmailPass') : 'Bitte E-Mail und Passwort eingeben.');
    const data = await _authFetch('token?grant_type=password', { email: cleanEmail, password });
    return _saveSession(data);
  }

  async function emberAuthSignUp(email, password) {
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail || !password) throw new Error(typeof t === 'function' ? t('auth.errEmailPass') : 'Bitte E-Mail und Passwort eingeben.');
    if (String(password).length < 6) throw new Error(typeof t === 'function' ? t('auth.errPassLen') : 'Passwort muss mindestens 6 Zeichen lang sein.');
    const data = await _authFetch('signup', { email: cleanEmail, password });
    if (data && data.access_token) return { session: _saveSession(data), needsConfirmation: false };
    return { session: null, needsConfirmation: true };
  }

  async function emberAuthMagicLink(email) {
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail) throw new Error(typeof t === 'function' ? t('auth.errEmail') : 'Bitte eine E-Mail-Adresse eingeben.');
    const redirectTo = (typeof location !== 'undefined') ? `${location.origin}${location.pathname}` : undefined;
    await _authFetch('otp', { email: cleanEmail, create_user: true, ...(redirectTo ? { email_redirect_to: redirectTo } : {}) });
    return true;
  }

  async function emberAuthResetPassword(email) {
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail) throw new Error(typeof t === 'function' ? t('auth.errEmail') : 'Bitte eine E-Mail-Adresse eingeben.');
    const redirectTo = (typeof location !== 'undefined') ? `${location.origin}${location.pathname}` : undefined;
    await _authFetch('recover', { email: cleanEmail, ...(redirectTo ? { redirect_to: redirectTo } : {}) });
    return true;
  }

  async function emberAuthSignOut({ clearLocalData = false } = {}) {
    const s = _readSessionRaw();
    if (s && s.access_token && !_isDemo()) {
      try {
        await _authFetch('logout', {}, { headers: { Authorization: `Bearer ${s.access_token}` } });
      } catch (e) {}
    }
    _saveSession(null);
    // BYOK API-Keys beim Logout entfernen, damit keine Keys zwischen Accounts leaken
    if (typeof clearAllUserAiKeys === 'function') clearAllUserAiKeys();
    if (clearLocalData && typeof localStorage !== 'undefined') {
      try {
        const keep = ['ember_auth_seen'];
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && !keep.includes(k)) keys.push(k);
        }
        keys.forEach(k => localStorage.removeItem(k));
      } catch (e) {}
    }
    if (typeof flState !== 'undefined') {
      flState.accounts = null;
      flState.costObjects = null;
      flState.statusLoaded = false;
      flState.authStatus = 'signed_out';
    }
    if (typeof showToast === 'function') showToast('Abgemeldet – lokale Sitzung & KI-Keys bereinigt.');
    return true;
  }

  function emberAuthHandleUrlHash() {
    if (typeof location === 'undefined' || !location.hash) return false;
    const h = location.hash.replace(/^#/, '');
    if (!h.includes('access_token=')) return false;
    try {
      const params = new URLSearchParams(h);
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token') || '';
      const expires_in = Number(params.get('expires_in') || 3600);
      if (access_token) {
        _saveSession({ access_token, refresh_token, expires_in, token_type: params.get('token_type') || 'bearer' });
        history.replaceState(null, '', location.pathname + location.search);
        // User-Details nachladen
        const { url, anonKey } = _cfg();
        fetch(`${url}/auth/v1/user`, { headers: { apikey: anonKey, Authorization: `Bearer ${access_token}` } })
          .then(r => r.ok ? r.json() : null)
          .then(u => {
            if (u && u.id) {
              const cur = _readSessionRaw() || {};
              _saveSession({ ...cur, user: u, email: u.email || '' });
            }
          }).catch(() => {});
        return true;
      }
    } catch (e) {}
    return false;
  }

  function emberAuthStartDemo() {
    const u = new URL(location.href);
    u.searchParams.set('demo', '1');
    location.href = u.toString();
  }

  function emberCloseAuthOverlay() {
    const el = document.getElementById('emberAuthOverlay');
    if (el) el.remove();
  }

  function emberSetAuthMode(mode) {
    _authMode = ['login', 'signup', 'magic', 'reset'].includes(mode) ? mode : 'login';
    emberOpenAuthOverlay({ allowClose: _authAllowClose });
  }

  let _authAllowClose = true;

  function emberOpenAuthOverlay({ allowClose = true, reason = '' } = {}) {
    _authAllowClose = allowClose;
    emberCloseAuthOverlay();
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const modeTitle = {
      login: typeof t === 'function' ? t('auth.titleLogin') : 'Bei Ember anmelden',
      signup: typeof t === 'function' ? t('auth.titleSignup') : 'Neues Ember-Konto erstellen',
      magic: typeof t === 'function' ? t('auth.titleMagic') : 'Per Magic Link anmelden',
      reset: typeof t === 'function' ? t('auth.titleReset') : 'Passwort zurücksetzen'
    }[_authMode];
    const submitLabel = {
      login: typeof t === 'function' ? t('auth.submitLogin') : 'Anmelden',
      signup: typeof t === 'function' ? t('auth.submitSignup') : 'Registrieren',
      magic: typeof t === 'function' ? t('auth.submitMagic') : 'Anmelde-Link senden',
      reset: typeof t === 'function' ? t('auth.submitReset') : 'Reset-Link senden'
    }[_authMode];
    const showPassword = _authMode === 'login' || _authMode === 'signup';
    const overlay = document.createElement('div');
    overlay.id = 'emberAuthOverlay';
    overlay.className = 'fixed inset-0 z-[10100] bg-zinc-950/95 backdrop-blur-sm flex items-center justify-center p-4';
    overlay.innerHTML = `
      <div class="w-full max-w-sm rounded-3xl bg-card border border-border p-5 space-y-4 shadow-2xl">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h2 class="text-lg font-bold text-white tracking-tight">Ember</h2>
            <p class="text-xs text-zinc-400 mt-0.5">${modeTitle}</p>
          </div>
          ${allowClose ? `<button type="button" onclick="emberCloseAuthOverlay()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>` : ''}
        </div>
        ${reason ? `<div class="rounded-xl bg-amber-500/15 border border-amber-500/30 px-3 py-2 text-[11px] text-amber-200">${esc(reason)}</div>` : ''}
        <form onsubmit="emberSubmitAuthForm(event)" class="space-y-2.5">
          <input id="emberAuthEmail" type="email" required autocomplete="email" placeholder="${typeof t === 'function' ? t('auth.emailPh') : 'E-Mail-Adresse'}"
            class="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-cyan-500 focus:outline-none text-sm text-white" />
          ${showPassword ? `
            <input id="emberAuthPassword" type="password" required autocomplete="${_authMode === 'signup' ? 'new-password' : 'current-password'}" placeholder="${typeof t === 'function' ? t('auth.passPh') : 'Passwort'}"
              class="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-cyan-500 focus:outline-none text-sm text-white" />
          ` : ''}
          <div id="emberAuthMsg" class="text-[11px] text-zinc-400 hidden"></div>
          <button id="emberAuthSubmitBtn" type="submit"
            class="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-sm transition">${submitLabel}</button>
        </form>

        <div class="flex flex-wrap justify-between gap-2 text-[11px] text-zinc-400 pt-1">
          ${_authMode !== 'login' ? `<button type="button" onclick="emberSetAuthMode('login')" class="hover:text-white underline decoration-dotted">${typeof t === 'function' ? t('auth.toLogin') : 'Zur Anmeldung'}</button>` : `<button type="button" onclick="emberSetAuthMode('signup')" class="hover:text-white underline decoration-dotted">${typeof t === 'function' ? t('auth.toSignup') : 'Konto erstellen'}</button>`}
          ${_authMode !== 'magic' ? `<button type="button" onclick="emberSetAuthMode('magic')" class="hover:text-white underline decoration-dotted">Magic Link</button>` : ''}
          ${_authMode !== 'reset' ? `<button type="button" onclick="emberSetAuthMode('reset')" class="hover:text-white underline decoration-dotted">${typeof t === 'function' ? t('auth.forgot') : 'Passwort vergessen?'}</button>` : ''}
        </div>

        <div class="border-t border-zinc-800 pt-3">
          <button type="button" onclick="emberAuthStartDemo()"
            class="w-full py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-medium">
            ${typeof t === 'function' ? t('auth.tryDemo') : 'Ohne Login testen (Sandbox-Demo)'}
          </button>
          <p class="text-[10px] text-zinc-500 text-center mt-2 leading-relaxed">
            ${typeof t === 'function' ? t('auth.standaloneHint') : '<strong class="text-zinc-400">ember</strong> funktioniert komplett standalone · <strong class="text-zinc-400">Stash</strong> ist optional mit demselben Konto nutzbar.'}
          </p>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
  }

  async function emberSubmitAuthForm(ev) {
    if (ev) ev.preventDefault();
    const email = document.getElementById('emberAuthEmail')?.value || '';
    const password = document.getElementById('emberAuthPassword')?.value || '';
    const msgEl = document.getElementById('emberAuthMsg');
    const btn = document.getElementById('emberAuthSubmitBtn');
    if (btn) btn.disabled = true;
    if (msgEl) { msgEl.classList.remove('hidden'); msgEl.className = 'text-[11px] text-zinc-400'; msgEl.textContent = typeof t === 'function' ? t('auth.pleaseWait') : 'Bitte warten…'; }
    try {
      if (_authMode === 'login') {
        await emberAuthSignIn(email, password);
        emberCloseAuthOverlay();
        if (typeof showToast === 'function') showToast('✓ Angemeldet – Cloud-Sync aktiv');
        if (typeof openSettingsHub === 'function' && document.getElementById('settingsHubRoot')) openSettingsHub('account');
        else if (typeof openProfileModal === 'function' && document.getElementById('pf-stealth-trigger')) openProfileModal();
        else if (typeof openBackupModal === 'function' && document.getElementById('syncStatusLabel')) openBackupModal();
        if (typeof pullStateFromCloud === 'function') pullStateFromCloud(false).catch(() => {});
      } else if (_authMode === 'signup') {
        const res = await emberAuthSignUp(email, password);
        if (res.needsConfirmation) {
          if (msgEl) { msgEl.className = 'text-[11px] text-emerald-400'; msgEl.textContent = typeof t === 'function' ? t('auth.signupSent') : '✓ Bestätigungs-Mail gesendet. Bitte Postfach prüfen und danach anmelden. (Falls die E-Mail schon bei Stash existiert, direkt anmelden.)'; }
        } else {
          emberCloseAuthOverlay();
          if (typeof showToast === 'function') showToast('✓ Konto erstellt & angemeldet');
          if (typeof pullStateFromCloud === 'function') pullStateFromCloud(false).catch(() => {});
        }
      } else if (_authMode === 'magic') {
        await emberAuthMagicLink(email);
        if (msgEl) { msgEl.className = 'text-[11px] text-emerald-400'; msgEl.textContent = typeof t === 'function' ? t('auth.magicSent') : '✓ Magic Link gesendet. Bitte Postfach prüfen.'; }
      } else if (_authMode === 'reset') {
        await emberAuthResetPassword(email);
        if (msgEl) { msgEl.className = 'text-[11px] text-emerald-400'; msgEl.textContent = typeof t === 'function' ? t('auth.resetSent') : '✓ Passwort-Reset-Link gesendet. Bitte Postfach prüfen.'; }
      }
    } catch (e) {
      if (msgEl) { msgEl.className = 'text-[11px] text-rose-400'; msgEl.textContent = String(e?.message || e); }
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function emberAuthRenderSettingsCard(context = 'backup') {
    const sess = _readSessionRaw();
    const uid = emberAuthGetUserId();
    const email = emberAuthGetEmail();
    const isDemo = _isDemo();
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const afterLogout = context === 'hub' ? "openSettingsHub('account')" : (context === 'profile' ? "openSettingsHub('profile')" : "openSettingsHub('account')");
    return `
      <div class="rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-white">${typeof t === 'function' ? t('auth.cardTitle') : 'Ember-Konto <span class="text-zinc-400 font-normal">(Stash optional)</span>'}</span>
          <span class="text-[11px] font-medium ${sess && sess.access_token ? 'text-emerald-400' : (isDemo ? 'text-cyan-300' : 'text-zinc-400')}">
            ${sess && sess.access_token ? (typeof t === 'function' ? t('auth.signedIn') : '✓ Angemeldet') : (isDemo ? (typeof t === 'function' ? t('auth.demo') : 'Sandbox-Demo') : (typeof t === 'function' ? t('auth.signedOut') : 'Nicht angemeldet'))}
          </span>
        </div>
        ${sess && sess.access_token ? `
          <div class="text-[11px] text-zinc-300 flex items-center justify-between gap-2">
            <span class="truncate">${esc(email || (typeof t === 'function' ? t('auth.signedInUser') : 'Angemeldeter Nutzer'))}</span>
            <code class="text-[10px] text-zinc-500 shrink-0">${esc(uid ? uid.slice(0, 8) + '…' : '')}</code>
          </div>
          <div class="flex gap-1.5">
            <button type="button" onclick="emberAuthConfirmSignOut(()=>${afterLogout})"
              class="flex-1 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-medium">${typeof t === 'function' ? t('auth.signOut') : 'Abmelden'}</button>
          </div>
        ` : `
          <p class="text-[11px] text-zinc-400 leading-relaxed">
            ${typeof t === 'function' ? t('auth.cardHint') : 'Nutze <strong class="text-zinc-200">ember</strong> komplett standalone mit deinem eigenen Konto. Falls du <strong class="text-zinc-200">Stash</strong> ebenfalls verwendest, gilt optional dasselbe Login.'}
          </p>
          <div class="flex gap-1.5">
            <button type="button" onclick="emberOpenAuthOverlay({ allowClose: true })"
              class="flex-1 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs">${typeof t === 'function' ? t('auth.signInUp') : 'Anmelden / Registrieren'}</button>
            ${isDemo ? '' : `<button type="button" onclick="emberAuthStartDemo()" class="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs">Sandbox</button>`}
          </div>
        `}
      </div>
    `;
  }

  root.emberAuthOnStateChange = emberAuthOnStateChange;
  root.emberAuthGetSession = emberAuthGetSession;
  root.emberAuthGetUserId = emberAuthGetUserId;
  root.emberAuthGetEmail = emberAuthGetEmail;
  root.emberAuthGetAccessToken = emberAuthGetAccessToken;
  root.emberAuthIsExpired = emberAuthIsExpired;
  root.emberAuthEnsureFreshToken = emberAuthEnsureFreshToken;
  root.emberAuthSignIn = emberAuthSignIn;
  root.emberAuthSignUp = emberAuthSignUp;
  root.emberAuthMagicLink = emberAuthMagicLink;
  root.emberAuthResetPassword = emberAuthResetPassword;
  function emberAuthConfirmSignOut(onAfter) {
    const run = () => emberAuthSignOut().then(() => { if (typeof onAfter === 'function') onAfter(); });
    if (typeof showConfirmDialog === 'function') {
      showConfirmDialog({
        title: typeof t === 'function' ? t('settingsHub.logoutTitle') : 'Wirklich abmelden?',
        message: typeof t === 'function' ? t('settingsHub.logoutMsg') : 'Deine lokale Sitzung und hinterlegte BYOK-API-Keys auf diesem Gerät werden entfernt.',
        confirmLabel: typeof t === 'function' ? t('auth.signOut') : 'Abmelden',
        danger: true,
        onConfirm: run
      });
    } else {
      run();
    }
  }

  root.emberAuthSignOut = emberAuthSignOut;
  root.emberAuthConfirmSignOut = emberAuthConfirmSignOut;
  root.emberAuthHandleUrlHash = emberAuthHandleUrlHash;
  root.emberAuthStartDemo = emberAuthStartDemo;
  root.emberOpenAuthOverlay = emberOpenAuthOverlay;
  root.emberCloseAuthOverlay = emberCloseAuthOverlay;
  root.emberSetAuthMode = emberSetAuthMode;
  root.emberSubmitAuthForm = emberSubmitAuthForm;
  root.emberAuthRenderSettingsCard = emberAuthRenderSettingsCard;

  // Magic-Link / Recovery-Tokens beim Laden automatisch übernehmen
  emberAuthHandleUrlHash();
})(typeof window !== 'undefined' ? window : globalThis);
