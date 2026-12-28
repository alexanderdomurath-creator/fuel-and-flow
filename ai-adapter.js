// =====================================================================
// ai-adapter.js – Zentraler Multi-Provider KI-Adapter (BYOK) für Ember
// Unterstützt:
//   - Google Gemini (AI Studio API)
//   - Anthropic Claude (Messages API inkl. direct-browser-access Header)
//   - OpenAI ChatGPT (Chat Completions API)
// API-Keys werden ausschließlich lokal im Browser (localStorage) gespeichert
// und pro Supabase user_id getrennt verwaltet. Kein Key wird im Repo hinterlegt.
// =====================================================================
(function (root) {
  'use strict';

  const AI_CFG_PREFIX = 'ember_ai_config_v2';
  const LEGACY_GEMINI_KEY = 'fuel_and_flow_gemini_key';
  const GEMINI_CUSTOM_VALUE = '__custom__';
  const GEMINI_MODEL_OPTIONS = [
    { value: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Schnell · Standard)' },
    { value: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Allzweck)' },
    { value: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Allround · Free Tier)' },
    { value: 'gemini-helium', label: 'Gemini Helium (Standard-Multimodal)' },
    { value: 'gemini-4-neon', label: 'Gemini 4 Neon (Stark · Paid API)' },
    { value: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Reasoning · Paid API)' },
    { value: GEMINI_CUSTOM_VALUE, label: 'Eigenes Modell (manuelle ID)…' }
  ];

  function _isKnownGeminiModel(model) {
    const m = String(model || '').trim();
    return Boolean(m && GEMINI_MODEL_OPTIONS.some(o => o.value !== GEMINI_CUSTOM_VALUE && o.value === m));
  }

  const AI_PROVIDER_DEFAULTS = {
    gemini: {
      id: 'gemini',
      label: 'Google Gemini (Empfohlen · Free Tier)',
      model: 'gemini-3.5-flash-lite',
      placeholder: 'AIza…',
      portalUrl: 'https://aistudio.google.com/apikey',
      portalName: 'Google AI Studio',
      billingNote: typeof t === 'function' ? t('ai.geminiBilling') : 'Kostenlos nutzbar: Google bietet für Gemini API-Keys ein kostenloses Free Tier (mit fairen Tages-/Minutenlimits) – in der Regel ohne Kreditkarte und ohne Abo. Billing ist nur optional für sehr hohe Limits nötig.',
      browserNote: typeof t === 'function' ? t('ai.geminiBrowser') : 'Direkter Browser-Aufruf wird von Google unterstützt.'
    },
    anthropic: {
      id: 'anthropic',
      label: 'Anthropic Claude',
      model: 'claude-sonnet-4-20250514',
      placeholder: 'sk-ant-…',
      portalUrl: 'https://console.anthropic.com/settings/keys',
      portalName: 'Anthropic Console',
      billingNote: typeof t === 'function' ? t('ai.claudeBilling') : 'Wichtig: Ein Claude-Pro-Abo ist getrennt von der API. Für die API-Nutzung wird separates Prepaid-Guthaben in der Anthropic Console benötigt.',
      browserNote: typeof t === 'function' ? t('ai.claudeBrowser') : 'Nutzt den Header „anthropic-dangerous-direct-browser-access: true“ für direkte Browser-Requests. Bei Netzwerk-/CORS-Blockade erscheint eine verständliche Meldung.'
    },
    openai: {
      id: 'openai',
      label: 'OpenAI ChatGPT',
      model: 'gpt-4o-mini',
      placeholder: 'sk-…',
      portalUrl: 'https://platform.openai.com/api-keys',
      portalName: 'OpenAI Platform',
      billingNote: typeof t === 'function' ? t('ai.openaiBilling') : 'Wichtig: ChatGPT Plus ist getrennt von der OpenAI API. Für API-Aufrufe muss in der OpenAI Platform ein eigenes Guthaben (API Billing) hinterlegt sein.',
      browserNote: typeof t === 'function' ? t('ai.openaiBrowser') : 'Direkter Browser-Aufruf wird per Bearer-Token unterstützt.'
    }
  };

  function _normalizeProvider(p) {
    const v = String(p || '').trim().toLowerCase();
    if (v === 'anthropic' || v === 'claude') return 'anthropic';
    if (v === 'openai' || v === 'chatgpt') return 'openai';
    return 'gemini';
  }

  function _currentUserScope() {
    try {
      if (typeof emberAuthGetUserId === 'function') {
        const uid = emberAuthGetUserId();
        if (uid) return String(uid);
      }
      if (typeof flSession === 'function') {
        const s = flSession();
        if (s && s.user && s.user.id) return String(s.user.id);
      }
    } catch (e) {}
    return 'local';
  }

  function _storageKey(scope) {
    const sc = String(scope || _currentUserScope()).trim() || 'local';
    return `${AI_CFG_PREFIX}:${sc}`;
  }

  function getAiConfig(scope) {
    const key = _storageKey(scope);
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const p = JSON.parse(raw);
        const provider = _normalizeProvider(p.provider);
        const model = String(p.model || AI_PROVIDER_DEFAULTS[provider].model).trim() || AI_PROVIDER_DEFAULTS[provider].model;
        return {
          provider,
          model,
          apiKey: String(p.apiKey || '').trim()
        };
      }
    } catch (e) {}
    // Abwärtskompatibilität: alter Gemini-Key aus localStorage
    let legacyKey = '';
    try { legacyKey = String(localStorage.getItem(LEGACY_GEMINI_KEY) || '').trim(); } catch (e) {}
    return {
      provider: 'gemini',
      model: AI_PROVIDER_DEFAULTS.gemini.model,
      apiKey: legacyKey
    };
  }

  function setAiConfig({ provider, model, apiKey }, scope) {
    const prov = _normalizeProvider(provider);
    const mdl = String(model || AI_PROVIDER_DEFAULTS[prov].model).trim() || AI_PROVIDER_DEFAULTS[prov].model;
    const cleanKey = String(apiKey || '').trim();
    const cfg = { provider: prov, model: mdl, apiKey: cleanKey };
    const key = _storageKey(scope);
    try {
      if (cleanKey) localStorage.setItem(key, JSON.stringify(cfg));
      else localStorage.removeItem(key);
      // Legacy-Key synchron halten, solange noch alte Stellen darauf prüfen
      if (prov === 'gemini') {
        if (cleanKey) localStorage.setItem(LEGACY_GEMINI_KEY, cleanKey);
        else localStorage.removeItem(LEGACY_GEMINI_KEY);
      } else {
        // Bei Provider-Wechsel auf Claude/OpenAI keinen veralteten Gemini-Key vortäuschen
      }
    } catch (e) {}
    return cfg;
  }

  function clearAiConfig(scope) {
    const key = _storageKey(scope);
    try {
      localStorage.removeItem(key);
      localStorage.removeItem(LEGACY_GEMINI_KEY);
    } catch (e) {}
  }

  function clearAllUserAiKeys() {
    try {
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith(AI_CFG_PREFIX) || k === LEGACY_GEMINI_KEY)) toRemove.push(k);
      }
      toRemove.forEach(k => localStorage.removeItem(k));
    } catch (e) {}
  }

  function hasSavedAiKey(scope) {
    return Boolean(getAiConfig(scope).apiKey);
  }

  function aiFormatError(err, provider, status) {
    const provLabel = (AI_PROVIDER_DEFAULTS[_normalizeProvider(provider)] || AI_PROVIDER_DEFAULTS.gemini).label;
    const raw = String((err && err.message) || err || '').trim();
    const st = Number(status || (err && err.status) || 0);
    if (st === 401 || /invalid.*key|api[_ ]?key.*invalid|unauthorized|authentication/i.test(raw)) {
      return typeof t === 'function' ? t('ai.err401', { prov: provLabel }) : `${provLabel}: API-Key ungültig oder abgelaufen (HTTP 401). Bitte in den Einstellungen prüfen.`;
    }
    if (st === 402 || /credit|billing|insufficient_quota|quota.*exceeded|exceeded your current quota/i.test(raw)) {
      return typeof t === 'function' ? t('ai.err402', { prov: provLabel }) : `${provLabel}: Kein API-Guthaben oder Limit erreicht. Hinweis: Abo-Pakete (ChatGPT Plus / Claude Pro) sind getrennt von API-Billing.`;
    }
    if (st === 403) {
      return typeof t === 'function' ? t('ai.err403', { prov: provLabel }) : `${provLabel}: Zugriff verweigert (HTTP 403). Prüfe Key-Berechtigungen und API-Billing.`;
    }
    if (st === 429) {
      return typeof t === 'function' ? t('ai.err429', { prov: provLabel }) : `${provLabel}: Zu viele Anfragen (Rate Limit, HTTP 429). Bitte kurz warten und erneut versuchen.`;
    }
    if (/failed to fetch|cors|networkerror|load failed/i.test(raw)) {
      return typeof t === 'function' ? t('ai.errCors', { prov: provLabel }) : `${provLabel}: Direkter Browser-Aufruf blockiert oder offline (CORS/Netzwerkfehler). Bitte Verbindung prüfen oder einen anderen Provider testen.`;
    }
    if (/timeout|aborted|zeitüberschreitung/i.test(raw)) {
      return typeof t === 'function' ? t('ai.errTimeout', { prov: provLabel }) : `${provLabel}: Zeitüberschreitung bei der Anfrage. Bitte erneut versuchen.`;
    }
    return raw ? `${provLabel}: ${raw}` : (typeof t === 'function' ? t('ai.errUnknown', { prov: provLabel }) : `${provLabel}: Unbekannter Fehler.`);
  }

  function _normalizeImage(img) {
    if (!img) return null;
    if (typeof img === 'string') {
      const m = img.match(/^data:([^;]+);base64,(.+)$/);
      if (m) return { mimeType: m[1], base64: m[2] };
      return { mimeType: 'image/jpeg', base64: img };
    }
    if (img.base64) {
      const mimeType = img.mimeType || img.mime_type || 'image/jpeg';
      return { mimeType, base64: String(img.base64).replace(/^data:[^;]+;base64,/, '') };
    }
    if (img.data) {
      const mimeType = img.mimeType || img.mime_type || 'image/jpeg';
      return { mimeType, base64: String(img.data).replace(/^data:[^;]+;base64,/, '') };
    }
    return null;
  }

  async function aiGenerate({
    prompt = '',
    system = '',
    images = [],
    parts = null,
    jsonMode = false,
    responseJsonSchema = null,
    temperature = 0.2,
    maxTokens = 2048,
    timeoutMs = 30000,
    signal = null,
    overrideConfig = null
  } = {}) {
    const cfg = overrideConfig ? {
      provider: _normalizeProvider(overrideConfig.provider),
      model: String(overrideConfig.model || '').trim() || AI_PROVIDER_DEFAULTS[_normalizeProvider(overrideConfig.provider)].model,
      apiKey: String(overrideConfig.apiKey || '').trim()
    } : getAiConfig();

    if (!cfg.apiKey) {
      const err = new Error(typeof t === 'function' ? t('ai.errNoKey') : 'Kein KI-API-Key hinterlegt. Bitte unter Einstellungen → KI-Provider einen eigenen Key für Gemini, Claude oder OpenAI eintragen.');
      err.code = 'MISSING_AI_KEY';
      throw err;
    }

    let effPrompt = prompt;
    const rawImages = Array.isArray(images) ? images.slice() : [];
    let hasAudio = false;
    if (Array.isArray(parts) && parts.length) {
      const textParts = [];
      parts.forEach(p => {
        if (!p) return;
        if (typeof p.text === 'string') textParts.push(p.text);
        else if (p.inlineData && p.inlineData.data) {
          const mt = String(p.inlineData.mimeType || 'image/jpeg');
          if (mt.startsWith('audio/')) hasAudio = true;
          rawImages.push({ mimeType: mt, base64: p.inlineData.data });
        }
      });
      if (!effPrompt) effPrompt = textParts.join('\n\n');
    }

    if (hasAudio && cfg.provider !== 'gemini') {
      const err = new Error('Direkte Audio-Analyse wird aktuell nur mit Google Gemini unterstützt. Bitte Text eingeben oder im Profil auf Gemini wechseln.');
      err.status = 400;
      throw err;
    }

    const normImages = rawImages.map(_normalizeImage).filter(Boolean);
    const ctrl = new AbortController();
    const timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, timeoutMs);
    if (signal) {
      if (signal.aborted) { clearTimeout(timer); throw new Error('Anfrage abgebrochen.'); }
      signal.addEventListener('abort', () => { try { ctrl.abort(); } catch (e) {} }, { once: true });
    }

    try {
      if (cfg.provider === 'gemini') {
        const gParts = [];
        if (Array.isArray(parts) && parts.length) {
          parts.forEach(p => { if (p) gParts.push(p); });
        } else {
          normImages.forEach(im => gParts.push({ inlineData: { mimeType: im.mimeType, data: im.base64 } }));
          if (effPrompt) gParts.push({ text: effPrompt });
        }
        const body = {
          contents: [{ role: 'user', parts: gParts }],
          generationConfig: {
            temperature,
            maxOutputTokens: maxTokens,
            ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
            ...(jsonMode && responseJsonSchema ? { responseJsonSchema } : {})
          }
        };
        if (system) body.systemInstruction = { parts: [{ text: system }] };
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          const e = new Error(aiFormatError(errBody?.error?.message || `HTTP ${res.status}`, 'gemini', res.status));
          e.status = res.status;
          throw e;
        }
        const data = await res.json();
        const text = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
        return { text, raw: data, provider: 'gemini', model: cfg.model };
      }

      if (cfg.provider === 'anthropic') {
        const content = [];
        normImages.forEach(im => {
          content.push({
            type: 'image',
            source: { type: 'base64', media_type: im.mimeType, data: im.base64 }
          });
        });
        const finalPrompt = jsonMode
          ? `${effPrompt}\n\nAntworte ausschließlich mit validem JSON ohne Markdown-Codeblöcke.`
          : effPrompt;
        if (finalPrompt) content.push({ type: 'text', text: finalPrompt });
        const body = {
          model: cfg.model,
          max_tokens: maxTokens,
          temperature,
          ...(system ? { system } : {}),
          messages: [{ role: 'user', content }]
        };
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          signal: ctrl.signal,
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': cfg.apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
          },
          body: JSON.stringify(body)
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          const e = new Error(aiFormatError(errBody?.error?.message || `HTTP ${res.status}`, 'anthropic', res.status));
          e.status = res.status;
          throw e;
        }
        const data = await res.json();
        const text = (Array.isArray(data?.content) ? data.content : [])
          .filter(c => c && c.type === 'text')
          .map(c => c.text || '')
          .join('');
        return { text, raw: data, provider: 'anthropic', model: cfg.model };
      }

      // OpenAI Chat Completions
      const userContent = [];
      if (effPrompt) userContent.push({ type: 'text', text: effPrompt });
      normImages.forEach(im => {
        userContent.push({
          type: 'image_url',
          image_url: { url: `data:${im.mimeType};base64,${im.base64}` }
        });
      });
      const messages = [];
      if (system) messages.push({ role: 'system', content: system });
      messages.push({ role: 'user', content: normImages.length ? userContent : effPrompt });
      const body = {
        model: cfg.model,
        temperature,
        max_tokens: maxTokens,
        messages,
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {})
      };
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${cfg.apiKey}`
        },
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        const e = new Error(aiFormatError(errBody?.error?.message || `HTTP ${res.status}`, 'openai', res.status));
        e.status = res.status;
        throw e;
      }
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content || '';
      return { text, raw: data, provider: 'openai', model: cfg.model };
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error(aiFormatError(typeof t === 'function' ? t('ai.timeoutWord') : 'Zeitüberschreitung', cfg.provider, 408));
      }
      if (err && err.status) throw err;
      throw new Error(aiFormatError(err, cfg.provider));
    } finally {
      clearTimeout(timer);
    }
  }

  async function aiTestConnection(overrideConfig = null) {
    const res = await aiGenerate({
      prompt: 'Antworte nur mit OK.',
      maxTokens: 16,
      temperature: 0,
      timeoutMs: 15000,
      overrideConfig
    });
    return {
      ok: Boolean(res && res.text),
      provider: res.provider,
      model: res.model,
      reply: String(res.text || '').trim().slice(0, 40)
    };
  }

  function aiRenderHowToDetails() {
    const items = Object.values(AI_PROVIDER_DEFAULTS).map(p => {
      const isFree = p.id === 'gemini';
      const step1Extra = isFree
        ? (typeof t === 'function' ? t('ai.geminiHint') : ' Mit normalem Google-Konto anmelden → „Create API key“ klicken → Key kopieren (i. d. R. sofort kostenlos aktiv).')
        : (typeof t === 'function' ? t('ai.otherHint') : ' öffnen → neuen API-Key generieren und kopieren.');
      return `
      <details class="rounded-xl bg-zinc-950/70 border ${isFree ? 'border-emerald-500/30' : 'border-zinc-800'} px-3 py-2 text-[11px] text-zinc-300" ${isFree ? 'open' : ''}>
        <summary class="cursor-pointer font-semibold ${isFree ? 'text-emerald-300' : 'text-zinc-100'} select-none">${p.label} – Kurzanleitung</summary>
        <div class="mt-2 space-y-1.5 leading-relaxed text-zinc-400">
          <p><strong class="text-zinc-200">1. Key erstellen:</strong> <a href="${p.portalUrl}" target="_blank" rel="noopener noreferrer" class="text-cyan-400 underline decoration-dotted hover:text-cyan-300">${p.portalName}</a>${step1Extra}</p>
          <p><strong class="text-zinc-200">2. Kosten / Billing vs. Abo:</strong> ${p.billingNote}</p>
          <p><strong class="text-zinc-200">3. Hinweis Browser-Aufruf:</strong> ${p.browserNote}</p>
        </div>
      </details>
    `;
    }).join('');
    return `
      <div class="space-y-1.5 pt-1">
        <div class="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3 py-2 text-[11px] text-emerald-200 leading-relaxed">
          ${typeof t === 'function' ? t('ai.freeTip') : '💡 <strong>Tipp für den Start:</strong> Wenn du keinen eigenen OpenAI- oder Claude-API-Key mit Prepaid-Guthaben hast, nutze einfach den <strong>kostenlosen Google-Gemini-Key</strong> (Free Tier in Google AI Studio).'}
        </div>
        ${items}
        <p class="text-[10px] text-zinc-500 leading-relaxed pt-0.5">
          ${typeof t === 'function' ? t('ai.privacyNote') : '🔒 <strong class="text-zinc-400">Datenschutz:</strong> Dein API-Key wird ausschließlich lokal in diesem Browser (<code class="text-zinc-400">localStorage</code>, getrennt je Konto) gespeichert – niemals im Git-Repository oder für andere Nutzer sichtbar. Beim Logout wird er entfernt.'}
        </p>
      </div>
    `;
  }

  function aiRenderSettingsCard() {
    const cfg = getAiConfig();
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const def = AI_PROVIDER_DEFAULTS[cfg.provider] || AI_PROVIDER_DEFAULTS.gemini;
    const isGemini = cfg.provider === 'gemini';
    const isCustomGemini = isGemini && !_isKnownGeminiModel(cfg.model);
    const selectedGeminiOption = isCustomGemini ? GEMINI_CUSTOM_VALUE : (isGemini ? cfg.model : def.model);
    const showCustomInput = !isGemini || isCustomGemini;
    const customInputValue = isGemini ? (isCustomGemini ? cfg.model : '') : cfg.model;
    const customPlaceholder = isGemini ? 'z. B. gemini-2.5-flash' : def.model;
    return `
      <div id="aiByokCard" class="rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <div>
            <div class="text-xs font-semibold text-white">KI-Provider (BYOK · eigener API-Key)</div>
            <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('ai.cardSub') : 'Für Beleg-, Mahlzeiten-, Rezept- &amp; Text-Analysen'}</div>
          </div>
          <span id="aiByokStatus" class="text-[11px] font-medium ${cfg.apiKey ? 'text-emerald-400' : 'text-zinc-400'}">
            ${cfg.apiKey ? `✓ ${esc(def.label)}` : (typeof t === 'function' ? t('ai.notSet') : 'Nicht gesetzt')}
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <select id="aiByokProvider" onchange="aiOnProviderChange()"
            class="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-cyan-500 focus:outline-none text-xs text-white">
            <option value="gemini" ${cfg.provider === 'gemini' ? 'selected' : ''}>Google Gemini</option>
            <option value="anthropic" ${cfg.provider === 'anthropic' ? 'selected' : ''}>Anthropic Claude</option>
            <option value="openai" ${cfg.provider === 'openai' ? 'selected' : ''}>OpenAI ChatGPT</option>
          </select>
          <select id="aiByokGeminiModel" onchange="aiOnGeminiModelChange()"
            class="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-cyan-500 focus:outline-none text-xs text-white ${isGemini ? '' : 'hidden'}">
            ${GEMINI_MODEL_OPTIONS.map(o => `<option value="${esc(o.value)}" ${selectedGeminiOption === o.value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
          </select>
          <input id="aiByokModel" type="text" value="${esc(customInputValue)}" placeholder="${esc(customPlaceholder)}"
            oninput="aiOnCustomModelInput()"
            class="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-cyan-500 focus:outline-none text-xs font-mono text-white ${showCustomInput ? '' : 'hidden'} ${isCustomGemini ? 'sm:col-span-2' : ''}" />
        </div>

        <div class="flex gap-1.5">
          <input id="aiByokKey" type="password" value="${esc(cfg.apiKey)}" placeholder="${esc(def.placeholder)}" autocomplete="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true"
            class="flex-1 min-w-0 px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-cyan-500 focus:outline-none text-xs font-mono text-white" />
          <button type="button" title="${typeof t === 'function' ? t('ai.toggleKeyTitle') : 'Key anzeigen / ausblenden'}" aria-label="${typeof t === 'function' ? t('ai.toggleKeyTitle') : 'Key anzeigen oder ausblenden'}"
            onclick="const i=document.getElementById('aiByokKey'); if(i) i.type=i.type==='password'?'text':'password';"
            class="px-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs">👁</button>
        </div>

        <div class="flex flex-wrap gap-1.5">
          <button type="button" onclick="aiSaveSettingsCard()"
            class="flex-1 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs">${typeof t === 'function' ? t('ai.saveBtn') : 'Speichern'}</button>
          <button type="button" id="aiByokTestBtn" onclick="aiTestSettingsCard()"
            class="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-medium">Verbindung testen</button>
          ${cfg.apiKey ? `<button type="button" onclick="aiClearSettingsCard()" class="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs">Entfernen</button>` : ''}
        </div>
        <div id="aiByokMsg" class="text-[11px] text-zinc-400 hidden"></div>
        ${aiRenderHowToDetails()}
      </div>
    `;
  }

  function _syncModelControlsLayout(provider, geminiVal) {
    const gemEl = document.getElementById('aiByokGeminiModel');
    const mdlEl = document.getElementById('aiByokModel');
    const isGemini = _normalizeProvider(provider) === 'gemini';
    const isCustomGemini = isGemini && geminiVal === GEMINI_CUSTOM_VALUE;
    if (gemEl) gemEl.classList.toggle('hidden', !isGemini);
    if (mdlEl) {
      mdlEl.classList.toggle('hidden', isGemini && !isCustomGemini);
      mdlEl.classList.toggle('sm:col-span-2', isCustomGemini);
    }
  }

  function _resolveSelectedModel() {
    const provEl = document.getElementById('aiByokProvider');
    const gemEl = document.getElementById('aiByokGeminiModel');
    const mdlEl = document.getElementById('aiByokModel');
    const provider = _normalizeProvider(provEl?.value || 'gemini');
    if (provider === 'gemini' && gemEl) {
      if (gemEl.value === GEMINI_CUSTOM_VALUE) {
        const customModel = String(mdlEl?.value || '').trim();
        return { provider, model: customModel, isCustomEmpty: !customModel };
      }
      return { provider, model: String(gemEl.value || '').trim(), isCustomEmpty: false };
    }
    return { provider, model: String(mdlEl?.value || '').trim(), isCustomEmpty: false };
  }

  function _persistModelIfConfigured(provider, model) {
    const cleanModel = String(model || '').trim();
    if (!cleanModel) return;
    const keyEl = document.getElementById('aiByokKey');
    const apiKey = String(keyEl?.value || '').trim();
    if (!apiKey) return;
    setAiConfig({ provider, model: cleanModel, apiKey });
  }

  function aiOnGeminiModelChange() {
    const gemEl = document.getElementById('aiByokGeminiModel');
    const mdlEl = document.getElementById('aiByokModel');
    if (!gemEl) return;
    const val = gemEl.value;
    _syncModelControlsLayout('gemini', val);
    if (val === GEMINI_CUSTOM_VALUE) {
      if (mdlEl) {
        mdlEl.placeholder = 'z. B. gemini-2.5-flash';
        mdlEl.focus();
      }
      // Keine leere Modell-ID beim Umschalten auf __custom__ persistieren
      return;
    }
    _persistModelIfConfigured('gemini', val);
  }

  function aiOnCustomModelInput() {
    const { provider, model, isCustomEmpty } = _resolveSelectedModel();
    if (isCustomEmpty || !model) return;
    _persistModelIfConfigured(provider, model);
  }

  function aiOnProviderChange() {
    const provEl = document.getElementById('aiByokProvider');
    const gemEl = document.getElementById('aiByokGeminiModel');
    const mdlEl = document.getElementById('aiByokModel');
    const keyEl = document.getElementById('aiByokKey');
    if (!provEl) return;
    const provider = _normalizeProvider(provEl.value);
    const def = AI_PROVIDER_DEFAULTS[provider];
    if (provider === 'gemini') {
      const nextVal = _isKnownGeminiModel(def.model) ? def.model : GEMINI_CUSTOM_VALUE;
      if (gemEl) gemEl.value = nextVal;
      if (mdlEl) {
        mdlEl.value = nextVal === GEMINI_CUSTOM_VALUE ? def.model : '';
        mdlEl.placeholder = 'z. B. gemini-2.5-flash';
      }
      _syncModelControlsLayout('gemini', nextVal);
    } else {
      if (mdlEl) {
        mdlEl.value = def.model;
        mdlEl.placeholder = def.model;
      }
      _syncModelControlsLayout(provider, '');
    }
    if (keyEl) keyEl.placeholder = def.placeholder;
  }

  function aiSaveSettingsCard() {
    const keyEl = document.getElementById('aiByokKey');
    const msgEl = document.getElementById('aiByokMsg');
    const stEl = document.getElementById('aiByokStatus');
    const { provider, model, isCustomEmpty } = _resolveSelectedModel();
    if (isCustomEmpty) {
      if (msgEl) {
        msgEl.classList.remove('hidden');
        msgEl.className = 'text-[11px] text-amber-300';
        msgEl.textContent = 'Bitte zuerst eine eigene Gemini-Modell-ID eingeben.';
      }
      return;
    }
    const cfg = setAiConfig({
      provider,
      model,
      apiKey: keyEl?.value || ''
    });
    if (typeof setCentralGeminiApiKey === 'function' && cfg.provider === 'gemini') {
      try { localStorage.setItem(LEGACY_GEMINI_KEY, cfg.apiKey); } catch (e) {}
    }
    const def = AI_PROVIDER_DEFAULTS[cfg.provider];
    if (stEl) {
      stEl.textContent = cfg.apiKey ? `✓ ${def.label}` : (typeof t === 'function' ? t('ai.notSet') : 'Nicht gesetzt');
      stEl.className = `text-[11px] font-medium ${cfg.apiKey ? 'text-emerald-400' : 'text-zinc-400'}`;
    }
    if (msgEl) {
      msgEl.classList.remove('hidden');
      msgEl.className = 'text-[11px] text-emerald-400';
      msgEl.textContent = cfg.apiKey ? `✓ ${def.label}-Konfiguration lokal gespeichert.` : 'API-Key lokal entfernt.';
    }
    if (typeof showToast === 'function') showToast(cfg.apiKey ? `✓ KI-Provider ${def.label} gespeichert` : 'KI-API-Key entfernt');
  }

  async function aiTestSettingsCard() {
    const keyEl = document.getElementById('aiByokKey');
    const msgEl = document.getElementById('aiByokMsg');
    const btn = document.getElementById('aiByokTestBtn');
    const { provider, model, isCustomEmpty } = _resolveSelectedModel();
    if (isCustomEmpty) {
      if (msgEl) {
        msgEl.classList.remove('hidden');
        msgEl.className = 'text-[11px] text-amber-300';
        msgEl.textContent = 'Bitte zuerst eine eigene Gemini-Modell-ID eingeben.';
      }
      return;
    }
    const overrideConfig = {
      provider,
      model,
      apiKey: keyEl?.value || ''
    };
    if (!overrideConfig.apiKey.trim()) {
      if (msgEl) {
        msgEl.classList.remove('hidden');
        msgEl.className = 'text-[11px] text-amber-300';
        msgEl.textContent = typeof t === 'function' ? t('ai.enterKeyFirst') : 'Bitte zuerst einen API-Key eingeben.';
      }
      return;
    }
    if (btn) btn.disabled = true;
    if (msgEl) {
      msgEl.classList.remove('hidden');
      msgEl.className = 'text-[11px] text-zinc-400';
      msgEl.textContent = 'Teste Verbindung…';
    }
    try {
      const r = await aiTestConnection(overrideConfig);
      if (msgEl) {
        msgEl.className = 'text-[11px] text-emerald-400';
        msgEl.textContent = `✓ Verbindung erfolgreich (${AI_PROVIDER_DEFAULTS[r.provider].label} · ${r.model})`;
      }
    } catch (e) {
      if (msgEl) {
        msgEl.className = 'text-[11px] text-rose-400';
        msgEl.textContent = String(e?.message || e);
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function aiClearSettingsCard() {
    clearAiConfig();
    const keyEl = document.getElementById('aiByokKey');
    const msgEl = document.getElementById('aiByokMsg');
    const stEl = document.getElementById('aiByokStatus');
    if (keyEl) keyEl.value = '';
    if (stEl) {
      stEl.textContent = typeof t === 'function' ? t('ai.notSet') : 'Nicht gesetzt';
      stEl.className = 'text-[11px] font-medium text-zinc-400';
    }
    if (msgEl) {
      msgEl.classList.remove('hidden');
      msgEl.className = 'text-[11px] text-zinc-400';
      msgEl.textContent = 'API-Key lokal entfernt.';
    }
    if (typeof showToast === 'function') showToast('KI-API-Key entfernt');
  }

  async function aiGeminiGenerateRaw({ model, body, apiKey, signal = null, timeoutMs = 15000 } = {}) {
    const cfg = getAiConfig();
    const key = String(apiKey || (cfg.provider === 'gemini' ? cfg.apiKey : '')).trim();
    if (!key) {
      const err = new Error('Kein Gemini-API-Key hinterlegt.');
      err.code = 'MISSING_AI_KEY';
      throw err;
    }
    const mdl = String(model || cfg.model || AI_PROVIDER_DEFAULTS.gemini.model).trim();
    const ctrl = new AbortController();
    const timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, timeoutMs);
    const onAbort = () => { try { ctrl.abort(); } catch (e) {} };
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mdl)}:generateContent?key=${encodeURIComponent(key)}`;
      return await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: typeof body === 'string' ? body : JSON.stringify(body),
        signal: ctrl.signal
      });
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);
    }
  }

  function aiExtractJson(text) {
    const s = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
    const firstObj = s.indexOf('{');
    const firstArr = s.indexOf('[');
    if (firstArr >= 0 && (firstObj < 0 || firstArr < firstObj)) {
      const lastArr = s.lastIndexOf(']');
      if (lastArr > firstArr) return s.slice(firstArr, lastArr + 1);
    }
    if (firstObj >= 0) {
      const lastObj = s.lastIndexOf('}');
      if (lastObj > firstObj) return s.slice(firstObj, lastObj + 1);
    }
    return s;
  }

  root.AI_PROVIDER_DEFAULTS = AI_PROVIDER_DEFAULTS;
  root.GEMINI_MODEL_OPTIONS = GEMINI_MODEL_OPTIONS;
  root.getAiConfig = getAiConfig;
  root.setAiConfig = setAiConfig;
  root.clearAiConfig = clearAiConfig;
  root.clearAllUserAiKeys = clearAllUserAiKeys;
  root.hasSavedAiKey = hasSavedAiKey;
  root.aiFormatError = aiFormatError;
  root.aiGenerate = aiGenerate;
  root.aiGeminiGenerateRaw = aiGeminiGenerateRaw;
  root.aiExtractJson = aiExtractJson;
  root.aiTestConnection = aiTestConnection;
  root.aiRenderHowToDetails = aiRenderHowToDetails;
  root.aiRenderSettingsCard = aiRenderSettingsCard;
  root.aiOnProviderChange = aiOnProviderChange;
  root.aiOnGeminiModelChange = aiOnGeminiModelChange;
  root.aiOnCustomModelInput = aiOnCustomModelInput;
  root.aiSaveSettingsCard = aiSaveSettingsCard;
  root.aiTestSettingsCard = aiTestSettingsCard;
  root.aiClearSettingsCard = aiClearSettingsCard;
})(typeof window !== 'undefined' ? window : globalThis);
