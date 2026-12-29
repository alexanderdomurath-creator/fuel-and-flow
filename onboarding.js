/* Ember Onboarding-Tutorial (Spotlight-Overlay) & Empty-State-Helfer
 * Zero-Dependency Vanilla JS, offline-ready, mobile-first & desktop-responsive.
 * Speichert Status in localStorage: ember_onboarding_done = "true"
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'ember_onboarding_done';
  const ROOT_ID = 'emberOnboardingRoot';

  let active = false;
  let stepIndex = 0;
  let currentHighlightRect = null;
  let activeTargetEl = null;
  let repositionRaf = null;
  let boundKeydown = null;
  let boundResize = null;
  let boundScroll = null;

  function _t(key, params, fallback) {
    try {
      if (typeof global.t === 'function') {
        const res = global.t(key, params);
        if (res && res !== key) return res;
      }
    } catch (e) {}
    return fallback !== undefined ? fallback : key;
  }

  function _esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isOnboardingDone() {
    try {
      return global.localStorage.getItem(STORAGE_KEY) === 'true';
    } catch (e) {
      return false;
    }
  }

  function markOnboardingDone() {
    try {
      global.localStorage.setItem(STORAGE_KEY, 'true');
    } catch (e) {}
  }

  function resetOnboardingDone() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  }

  function waitFrame(ticks = 2) {
    return new Promise((resolve) => {
      let left = ticks;
      const step = () => {
        if (--left <= 0) resolve();
        else global.requestAnimationFrame(step);
      };
      global.requestAnimationFrame(step);
    });
  }

  function closeShoppingIfOpen() {
    const ov = document.getElementById('shoppingFullscreenOverlay');
    if (ov && typeof global.closeShoppingListModal === 'function') {
      try { global.closeShoppingListModal(false); } catch (e) { ov.remove(); }
    } else if (ov) {
      ov.remove();
    }
  }

  function findFirstVisibleSelector(selectors) {
    const list = Array.isArray(selectors) ? selectors : (selectors ? [selectors] : []);
    for (let i = 0; i < list.length; i++) {
      const sel = list[i];
      if (!sel) continue;
      let el = null;
      try { el = document.querySelector(sel); } catch (e) { el = null; }
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) return el;
    }
    return null;
  }

  // ---------- 5-Schritte-Definition ----------
  function getSteps() {
    return [
      {
        id: 'welcome',
        centered: true,
        selectors: [],
        titleKey: 'onboarding.step1.title',
        titleFallback: 'Willkommen bei Ember',
        bodyKey: 'onboarding.step1.body',
        bodyFallback: 'Ernährung, Training und Haushalt greifen hier ineinander. In 5 kurzen Schritten zeigen wir dir, wie alles zusammenspielt.',
        primaryKey: 'onboarding.startBtn',
        primaryFallback: 'Tour starten',
        secondaryKey: 'onboarding.skipBtn',
        secondaryFallback: 'Überspringen',
        beforeShow: async () => {
          closeShoppingIfOpen();
          if (typeof global.closeModal === 'function') {
            try { global.closeModal({ syncHistory: false }); } catch (e) {}
          }
          if (typeof global.switchTab === 'function') {
            global.switchTab('dashboard', false);
          }
          await waitFrame(2);
        }
      },
      {
        id: 'calories',
        selectors: ['#sec-dash-cal-ring', '#sec-dash-activity-meals', '#sec-food-today'],
        titleKey: 'onboarding.step2.title',
        titleFallback: 'Kalorien & Makros live im Blick',
        bodyKey: 'onboarding.step2.body',
        bodyFallback: 'Logge Mahlzeiten per Barcode-Scan, KI-Foto oder manuell. Dein Ring-Dashboard zeigt dir sofort Bedarf, Aufnahme und Makros.',
        primaryKey: 'onboarding.nextBtn',
        primaryFallback: 'Weiter',
        padding: 8,
        beforeShow: async () => {
          closeShoppingIfOpen();
          if (typeof global.switchTab === 'function') {
            if (typeof global.dashboardSection !== 'undefined') global.dashboardSection = 'overview';
            global.switchTab('dashboard', false);
          }
          await waitFrame(3);
          const el = findFirstVisibleSelector(['#sec-dash-cal-ring', '#sec-dash-activity-meals']);
          if (el) el.scrollIntoView({ behavior: 'auto', block: 'center' });
          await waitFrame(2);
        }
      },
      {
        id: 'inventory',
        selectors: ['#invActionMenuBtn', '#invBody', '#app-content'],
        titleKey: 'onboarding.step3.title',
        titleFallback: 'Lager & Vorrat im Griff',
        bodyKey: 'onboarding.step3.body',
        bodyFallback: 'Erfasse Mengen und MHD deiner Vorräte. Sobald du kochst, zieht Ember die Zutaten automatisch ab – und warnt rechtzeitig vor leeren Beständen.',
        primaryKey: 'onboarding.nextBtn',
        primaryFallback: 'Weiter',
        padding: 8,
        beforeShow: async () => {
          closeShoppingIfOpen();
          if (typeof global.invTab !== 'undefined') global.invTab = 'stock';
          if (typeof global.switchTab === 'function') {
            global.switchTab('inventory', false);
          }
          await waitFrame(3);
          const target = findFirstVisibleSelector(['#invActionMenuBtn', '#invBody']);
          if (target && target.id === 'invActionMenuBtn') {
            global.scrollTo({ top: 0, behavior: 'auto' });
          } else if (target) {
            target.scrollIntoView({ behavior: 'auto', block: 'start' });
          }
          await waitFrame(2);
        }
      },
      {
        id: 'shopping',
        selectors: ['#shoppingFullscreenOverlay footer', '#shoppingFullscreenOverlay header'],
        titleKey: 'onboarding.step4.title',
        titleFallback: 'Einkaufswagen → Lager',
        bodyKey: 'onboarding.step4.body',
        bodyFallback: 'Füge fehlende Zutaten direkt hinzu oder plane sie aus Rezepten. Nach dem Einkauf übernimmst du alles mit einem Tipp ins Lager.',
        primaryKey: 'onboarding.nextBtn',
        primaryFallback: 'Weiter',
        padding: 6,
        beforeShow: async () => {
          if (typeof global.openShoppingListModal === 'function') {
            global.openShoppingListModal();
          }
          await waitFrame(3);
        }
      },
      {
        id: 'training',
        selectors: ['#sec-sport-start', '#sec-sport-history'],
        titleKey: 'onboarding.step5.title',
        titleFallback: 'Training & Tagesbilanz',
        bodyKey: 'onboarding.step5.body',
        bodyFallback: 'Tracke Workouts und Cardio-Einheiten direkt hier. Dein aktiver Kalorienverbrauch fließt automatisch in deine Tagesbilanz und Ringe ein.',
        primaryKey: 'onboarding.finishBtn',
        primaryFallback: 'Loslegen',
        padding: 8,
        beforeShow: async () => {
          closeShoppingIfOpen();
          if (typeof global.sportSegment !== 'undefined') global.sportSegment = 'training';
          if (typeof global.switchTab === 'function') {
            global.switchTab('sport', false);
          }
          await waitFrame(3);
          const el = findFirstVisibleSelector(['#sec-sport-start', '#sec-sport-history']);
          if (el) el.scrollIntoView({ behavior: 'auto', block: 'center' });
          await waitFrame(2);
        }
      }
    ];
  }

  // ---------- Styling ----------
  function ensureStyles() {
    if (document.getElementById('emberOnboardingStyles')) return;
    const style = document.createElement('style');
    style.id = 'emberOnboardingStyles';
    style.textContent = `
      #emberOnboardingRoot {
        position: fixed;
        inset: 0;
        z-index: 90;
        pointer-events: auto;
      }
      #emberOnboardingBackdrop {
        position: fixed;
        inset: 0;
        background: rgba(5, 10, 16, 0.72);
        backdrop-filter: blur(2px);
        -webkit-backdrop-filter: blur(2px);
        transition: opacity 0.2s ease;
      }
      #emberOnboardingSpotlight {
        position: fixed;
        border-radius: 18px;
        box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.75), 0 0 0 2px rgba(34, 211, 238, 0.75), 0 0 24px rgba(34, 211, 238, 0.35);
        pointer-events: none;
        transition: top 0.22s ease, left 0.22s ease, width 0.22s ease, height 0.22s ease, border-radius 0.22s ease;
        z-index: 91;
      }
      #emberOnboardingCard {
        position: fixed;
        z-index: 92;
        width: min(360px, calc(100vw - 24px));
        max-height: calc(100dvh - 32px);
        overflow-y: auto;
        border-radius: 24px;
        background: var(--surface-card, #151C24);
        border: 1px solid var(--border-accent, rgba(34, 211, 238, 0.35));
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.65);
        color: var(--text-primary, #F8FAFC);
        padding: 20px;
        transition: top 0.2s ease, left 0.2s ease, transform 0.2s ease, opacity 0.2s ease;
      }
      html.light #emberOnboardingCard {
        background: #ffffff;
        color: #0f172a;
        border-color: rgba(8, 145, 178, 0.4);
        box-shadow: 0 20px 50px rgba(15, 23, 42, 0.24);
      }
      .ember-ob-dot {
        width: 6px;
        height: 6px;
        border-radius: 9999px;
        background: rgba(148, 163, 184, 0.35);
        transition: width 0.2s ease, background-color 0.2s ease;
      }
      .ember-ob-dot.is-active {
        width: 18px;
        background: #22d3ee;
      }
      .ember-ob-dot.is-done {
        background: rgba(34, 211, 238, 0.55);
      }
    `;
    document.head.appendChild(style);
  }

  function ensureRoot() {
    ensureStyles();
    let root = document.getElementById(ROOT_ID);
    if (!root) {
      root = document.createElement('div');
      root.id = ROOT_ID;
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-live', 'polite');
      document.body.appendChild(root);
    }
    return root;
  }

  function removeRoot() {
    const root = document.getElementById(ROOT_ID);
    if (root) root.remove();
  }

  function positionElements(step) {
    const card = document.getElementById('emberOnboardingCard');
    const spot = document.getElementById('emberOnboardingSpotlight');
    const backdrop = document.getElementById('emberOnboardingBackdrop');
    if (!card) return;

    const vw = global.innerWidth || document.documentElement.clientWidth || 390;
    const vh = global.innerHeight || document.documentElement.clientHeight || 844;
    const margin = 12;

    const hasTarget = !step.centered && activeTargetEl && document.body.contains(activeTargetEl);
    let rect = null;
    if (hasTarget) {
      const r = activeTargetEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        const pad = Number.isFinite(step.padding) ? step.padding : 8;
        const left = Math.max(4, r.left - pad);
        const top = Math.max(4, r.top - pad);
        const right = Math.min(vw - 4, r.right + pad);
        const bottom = Math.min(vh - 4, r.bottom + pad);
        rect = {
          left,
          top,
          width: Math.max(24, right - left),
          height: Math.max(24, bottom - top),
          right,
          bottom
        };
      }
    }
    currentHighlightRect = rect;

    if (rect && spot && backdrop) {
      backdrop.style.display = 'none';
      spot.style.display = 'block';
      spot.style.left = rect.left + 'px';
      spot.style.top = rect.top + 'px';
      spot.style.width = rect.width + 'px';
      spot.style.height = rect.height + 'px';

      // Karte messen und dynamisch oberhalb/unterhalb platzieren
      card.style.transform = 'none';
      const cardRect = card.getBoundingClientRect();
      const cardW = cardRect.width || Math.min(360, vw - margin * 2);
      const cardH = cardRect.height || 200;

      const spaceBelow = vh - rect.bottom - margin;
      const spaceAbove = rect.top - margin;
      let top;
      if (spaceBelow >= cardH + 10) {
        top = rect.bottom + 12;
      } else if (spaceAbove >= cardH + 10) {
        top = rect.top - cardH - 12;
      } else {
        // Notfall: zentriert oder innerhalb des Viewports klemmen
        top = Math.max(margin, Math.min(vh - cardH - margin, (vh - cardH) / 2));
      }
      const idealLeft = rect.left + rect.width / 2 - cardW / 2;
      const left = Math.max(margin, Math.min(vw - cardW - margin, idealLeft));
      card.style.left = left + 'px';
      card.style.top = top + 'px';
    } else {
      // Zentrierte Darstellung ohne Spotlight (Willkommen oder Fallback)
      if (spot) spot.style.display = 'none';
      if (backdrop) backdrop.style.display = 'block';
      card.style.left = '50%';
      card.style.top = '50%';
      card.style.transform = 'translate(-50%, -50%)';
    }
  }

  function scheduleReposition() {
    if (!active) return;
    if (repositionRaf) global.cancelAnimationFrame(repositionRaf);
    repositionRaf = global.requestAnimationFrame(() => {
      repositionRaf = null;
      const steps = getSteps();
      const step = steps[stepIndex];
      if (!step) return;
      if (!step.centered && (!activeTargetEl || !document.body.contains(activeTargetEl))) {
        activeTargetEl = findFirstVisibleSelector(step.selectors);
      }
      positionElements(step);
    });
  }

  async function renderCurrentStep() {
    if (!active) return;
    const steps = getSteps();
    const total = steps.length;
    if (stepIndex < 0) stepIndex = 0;
    if (stepIndex >= total) {
      finishTour();
      return;
    }

    const step = steps[stepIndex];
    if (typeof step.beforeShow === 'function') {
      try { await step.beforeShow(); } catch (err) { console.warn('[Onboarding] beforeShow failed:', err); }
    }
    if (!active) return;

    activeTargetEl = null;
    if (!step.centered) {
      activeTargetEl = findFirstVisibleSelector(step.selectors);
      if (!activeTargetEl) {
        console.warn(`[Onboarding] Ziel-Element für Schritt "${step.id}" nicht gefunden – zeige Karte zentriert.`);
      }
    }

    const root = ensureRoot();
    const isFirst = stepIndex === 0;
    const isLast = stepIndex === total - 1;
    const dotsHtml = steps.map((_, i) =>
      `<span class="ember-ob-dot ${i === stepIndex ? 'is-active' : (i < stepIndex ? 'is-done' : '')}"></span>`
    ).join('');

    const title = _t(step.titleKey, null, step.titleFallback);
    const body = _t(step.bodyKey, null, step.bodyFallback);
    const primaryLabel = _t(step.primaryKey, null, step.primaryFallback);
    const backLabel = _t('onboarding.backBtn', null, 'Zurück');
    const skipLabel = _t(step.secondaryKey || 'onboarding.skipBtn', null, step.secondaryFallback || 'Überspringen');
    const closeAria = _t('common.close', null, 'Schließen');

    root.innerHTML = `
      <div id="emberOnboardingBackdrop" style="display:none;"></div>
      <div id="emberOnboardingSpotlight" style="display:none;"></div>
      <div id="emberOnboardingCard" role="document">
        <div class="flex items-start justify-between gap-2 mb-3">
          <div class="flex items-center gap-2">
            <span class="text-[11px] font-semibold tabular-nums text-cyan-400">${stepIndex + 1} / ${total}</span>
            <div class="flex items-center gap-1" aria-hidden="true">${dotsHtml}</div>
          </div>
          <button type="button" id="emberObCloseBtn" aria-label="${_esc(closeAria)}"
            class="w-7 h-7 -mt-1 -mr-1 rounded-xl flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition text-sm">✕</button>
        </div>

        <h3 class="text-base font-bold leading-snug text-white mb-1.5">${_esc(title)}</h3>
        <p class="text-xs leading-relaxed text-zinc-300 mb-4">${_esc(body)}</p>

        <div class="flex items-center justify-between gap-2">
          ${isFirst
            ? `<button type="button" id="emberObSkipBtn"
                class="px-3 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/10 transition">${_esc(skipLabel)}</button>`
            : `<div class="flex items-center gap-1">
                <button type="button" id="emberObBackBtn"
                  class="px-3 py-2 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 transition">${_esc(backLabel)}</button>
                <button type="button" id="emberObSkipBtn"
                  class="px-2.5 py-2 rounded-xl text-[11px] font-medium text-zinc-400 hover:text-white transition">${_esc(skipLabel)}</button>
              </div>`
          }
          <button type="button" id="emberObNextBtn"
            class="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-zinc-950 text-xs font-bold shadow-sm transition shrink-0">${_esc(primaryLabel)}</button>
        </div>
      </div>
    `;

    const nextBtn = document.getElementById('emberObNextBtn');
    const backBtn = document.getElementById('emberObBackBtn');
    const skipBtn = document.getElementById('emberObSkipBtn');
    const closeBtn = document.getElementById('emberObCloseBtn');
    if (nextBtn) nextBtn.onclick = () => { if (isLast) finishTour(); else nextStep(); };
    if (backBtn) backBtn.onclick = () => prevStep();
    if (skipBtn) skipBtn.onclick = () => skipTour();
    if (closeBtn) closeBtn.onclick = () => skipTour();

    await waitFrame(1);
    positionElements(step);
    if (nextBtn) {
      try { nextBtn.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function attachListeners() {
    boundKeydown = (e) => {
      if (!active) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        skipTour();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextStep();
      } else if (e.key === 'ArrowLeft' && stepIndex > 0) {
        e.preventDefault();
        prevStep();
      }
    };
    boundResize = () => scheduleReposition();
    boundScroll = () => scheduleReposition();
    global.addEventListener('keydown', boundKeydown, true);
    global.addEventListener('resize', boundResize);
    global.addEventListener('scroll', boundScroll, true);
  }

  function detachListeners() {
    if (boundKeydown) global.removeEventListener('keydown', boundKeydown, true);
    if (boundResize) global.removeEventListener('resize', boundResize);
    if (boundScroll) global.removeEventListener('scroll', boundScroll, true);
    boundKeydown = null;
    boundResize = null;
    boundScroll = null;
    if (repositionRaf) {
      global.cancelAnimationFrame(repositionRaf);
      repositionRaf = null;
    }
  }

  function startTour(force = false) {
    if (!force && isOnboardingDone()) return false;
    if (active) return false;
    active = true;
    stepIndex = 0;
    attachListeners();
    renderCurrentStep();
    return true;
  }

  function nextStep() {
    if (!active) return;
    const total = getSteps().length;
    if (stepIndex >= total - 1) {
      finishTour();
      return;
    }
    stepIndex += 1;
    renderCurrentStep();
  }

  function prevStep() {
    if (!active) return;
    if (stepIndex <= 0) return;
    stepIndex -= 1;
    renderCurrentStep();
  }

  function closeTour() {
    active = false;
    activeTargetEl = null;
    currentHighlightRect = null;
    detachListeners();
    removeRoot();
  }

  function skipTour() {
    markOnboardingDone();
    closeShoppingIfOpen();
    closeTour();
  }

  function finishTour() {
    markOnboardingDone();
    closeShoppingIfOpen();
    closeTour();
    if (typeof global.switchTab === 'function') {
      global.switchTab('dashboard', false);
    }
  }

  function restartTour() {
    resetOnboardingDone();
    if (typeof global.closeModal === 'function') {
      try { global.closeModal({ syncHistory: false }); } catch (e) {}
    }
    if (active) closeTour();
    setTimeout(() => startTour(true), 60);
  }

  // ---------- Empty-State-Helper ----------
  const EMPTY_ICONS = {
    calories: '<svg class="w-10 h-10 text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    inventory: '<svg class="w-10 h-10 text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/></svg>',
    shopping: '<svg class="w-10 h-10 text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2.5 3h3l2.3 11.2a1.5 1.5 0 0 0 1.5 1.2h8.9a1.5 1.5 0 0 0 1.5-1.1L21 7H6.2"/></svg>',
    training: '<svg class="w-10 h-10 text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 6.5v11"/><path d="M17.5 6.5v11"/><path d="M3.5 9v6"/><path d="M20.5 9v6"/><path d="M6.5 12h11"/></svg>'
  };

  function renderEmptyState(moduleKey, opts = {}) {
    const iconSvg = EMPTY_ICONS[moduleKey] || EMPTY_ICONS.calories;
    const title = _t(`emptyState.${moduleKey}.title`, null, opts.titleFallback || '');
    const body = _t(`emptyState.${moduleKey}.body`, null, opts.bodyFallback || '');
    const primaryLabel = _t(`emptyState.${moduleKey}.primary`, null, opts.primaryFallback || '');
    const secondaryLabel = _t(`emptyState.${moduleKey}.secondary`, null, opts.secondaryFallback || '');
    const primaryClick = opts.primaryOnClick || '';
    const secondaryClick = opts.secondaryOnClick || '';
    const compact = !!opts.compact;

    return `
      <div data-empty-state="${_esc(moduleKey)}" class="rounded-2xl border border-dashed border-zinc-700/80 bg-zinc-900/40 ${compact ? 'px-4 py-5' : 'px-5 py-7'} text-center space-y-2.5">
        <div class="flex justify-center opacity-80">${iconSvg}</div>
        <h3 class="text-sm font-semibold text-zinc-100 leading-snug">${_esc(title)}</h3>
        <p class="text-xs text-zinc-400 leading-relaxed max-w-sm mx-auto">${_esc(body)}</p>
        <div class="flex flex-col items-center gap-2 pt-1">
          ${primaryClick ? `<button type="button" onclick="${primaryClick}"
            class="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-zinc-950 text-xs font-bold shadow-sm transition">${_esc(primaryLabel)}</button>` : ''}
          ${secondaryClick ? `<button type="button" onclick="${secondaryClick}"
            class="text-xs font-medium text-cyan-400 hover:text-cyan-300 underline-offset-2 hover:underline transition">${_esc(secondaryLabel)}</button>` : ''}
        </div>
      </div>`;
  }

  function autoStartIfFirstVisit() {
    if (isOnboardingDone()) return;
    // Warte kurz, bis die App ihre initiale UI gerendert hat
    global.setTimeout(() => {
      if (!active && !isOnboardingDone()) {
        startTour(false);
      }
    }, 550);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoStartIfFirstVisit);
  } else {
    autoStartIfFirstVisit();
  }

  const api = {
    STORAGE_KEY,
    isOnboardingDone,
    markOnboardingDone,
    resetOnboardingDone,
    startTour,
    nextStep,
    prevStep,
    skipTour,
    finishTour,
    restartTour,
    renderEmptyState,
    getSteps
  };

  global.EmberOnboarding = api;
  global.startOnboardingTour = startTour;
  global.onboardingRestartFromSettings = restartTour;
  global.onboardingRenderEmptyState = renderEmptyState;
})(typeof window !== 'undefined' ? window : globalThis);
