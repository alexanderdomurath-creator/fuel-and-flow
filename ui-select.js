// =====================================================================
// Einheitliche Auswahllisten: ersetzt das Browser-Popup aller <select>-Felder
// durch ein Dropdown im App-Design (Dark/Light). Das <select> bleibt im DOM und
// behält value/onchange – wir setzen nur den Wert und lösen „change“ aus.
// Event-Delegation: funktioniert auch für dynamisch gerenderte Felder.
// Opt-out: data-native-select am <select>.
// =====================================================================
(function () {
  if (typeof document === 'undefined') return;

  const css = `
  .ffsel-menu{position:fixed;z-index:20000;min-width:8rem;max-width:min(92vw,28rem);overflow-y:auto;overscroll-behavior:contain;
    background:#151c24;border:1px solid #26323f;border-radius:14px;padding:4px;box-shadow:0 12px 32px rgba(0,0,0,.55);
    font:inherit;color:#f1f5f9;-webkit-overflow-scrolling:touch}
  .ffsel-opt{display:flex;align-items:center;justify-content:space-between;gap:.75rem;padding:.55rem .7rem;border-radius:10px;
    font-size:.8125rem;line-height:1.25;cursor:pointer;color:#e2e8f0;user-select:none}
  .ffsel-opt-main{display:flex;align-items:center;gap:10px;min-width:0}
  .ffsel-opt-ico{width:18px;height:18px;flex:none;display:inline-flex;align-items:center;justify-content:center;color:var(--ffsel-ico,#CBD5E1)}
  .ffsel-opt-ico svg{width:18px;height:18px;display:block}
  .ffsel-opt:hover,.ffsel-opt.ffsel-active{background:#1c2530}
  .ffsel-opt.ffsel-selected{color:#67e8f9;font-weight:600}
  .ffsel-opt.ffsel-selected .ffsel-opt-ico{color:var(--ffsel-ico,#67e8f9)}
  .ffsel-opt.ffsel-disabled{opacity:.4;cursor:default}
  .ffsel-group{padding:.5rem .7rem .2rem;font-size:.625rem;letter-spacing:.06em;text-transform:uppercase;color:#64748b}
  .ffsel-check{width:.9rem;height:.9rem;flex:none;color:#22d3ee}
  .ffsel-wrap{position:relative;display:block;width:100%}
  .ffsel-trigger-icon{position:absolute;left:.6rem;top:50%;transform:translateY(-50%);width:18px;height:18px;
    display:inline-flex;align-items:center;justify-content:center;pointer-events:none;z-index:1;color:var(--ffsel-ico,#CBD5E1)}
  .ffsel-trigger-icon svg{width:18px;height:18px;display:block}
  select.ffsel-has-icon{padding-left:2.2rem !important}
  html.light .ffsel-menu{background:#fff;border-color:#e2e8f0;color:#151c24;box-shadow:0 12px 32px rgba(24,24,27,.18)}
  html.light .ffsel-opt{color:#1c2530}
  html.light .ffsel-opt:hover,html.light .ffsel-opt.ffsel-active{background:#f1f5f9}
  html.light .ffsel-opt.ffsel-selected{color:#0369a1}
  html.light .ffsel-opt-ico,html.light .ffsel-trigger-icon{color:var(--ffsel-ico-light,var(--ffsel-ico,#475569))}
  html.light .ffsel-group{color:#64748b}
  `;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  let menu = null;
  let owner = null;
  let items = [];   // { el, opt }
  let active = -1;

  const LIGHT_ICON_MAP = { '#cbd5e1': '#475569', '#d98a8c': '#b55d60', '#6bb896': '#2e7d5b' };

  function getOptionIconSpec(opt) {
    if (!opt) return null;
    const iconName = opt.getAttribute && opt.getAttribute('data-icon');
    if (!iconName) return null;
    const color = opt.getAttribute('data-icon-color') || (window.UI_ICON_COLORS && window.UI_ICON_COLORS[iconName]) || '#CBD5E1';
    const lightColor = LIGHT_ICON_MAP[String(color).toLowerCase()] || color;
    const svg = typeof window.uiIcon === 'function'
      ? window.uiIcon(iconName, 'w-[18px] h-[18px] shrink-0')
      : '';
    return svg ? { iconName, color, lightColor, svg } : null;
  }

  function hasIconOptions(sel) {
    if (!sel || sel.multiple || sel.size > 1) return false;
    if (sel.hasAttribute('data-icon-select')) return true;
    return !!sel.querySelector('option[data-icon]');
  }

  function syncTriggerIcon(sel) {
    if (!hasIconOptions(sel)) return;
    let wrap = sel.parentElement && sel.parentElement.classList && sel.parentElement.classList.contains('ffsel-wrap')
      ? sel.parentElement
      : null;
    if (!wrap) {
      wrap = document.createElement('span');
      wrap.className = 'ffsel-wrap';
      if (sel.classList.contains('mt-0.5')) {
        wrap.classList.add('mt-0.5');
        sel.classList.remove('mt-0.5');
      }
      if (sel.parentNode) sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(sel);
    }
    sel.classList.add('ffsel-has-icon');
    let iconEl = wrap.querySelector('.ffsel-trigger-icon');
    if (!iconEl) {
      iconEl = document.createElement('span');
      iconEl.className = 'ffsel-trigger-icon';
      iconEl.setAttribute('aria-hidden', 'true');
      wrap.insertBefore(iconEl, sel);
    }
    const selOpt = sel.options && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
    const spec = getOptionIconSpec(selOpt);
    if (spec) {
      iconEl.style.setProperty('--ffsel-ico', spec.color);
      iconEl.style.setProperty('--ffsel-ico-light', spec.lightColor);
      iconEl.innerHTML = spec.svg;
      iconEl.style.display = '';
    } else {
      iconEl.innerHTML = '';
      iconEl.style.display = 'none';
      sel.classList.remove('ffsel-has-icon');
    }
  }

  function syncAllTriggerIcons(root) {
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('select[data-icon-select], select:has(option[data-icon])').forEach(syncTriggerIcon);
  }

  function close() {
    if (menu) { menu.remove(); menu = null; }
    owner = null; items = []; active = -1;
    document.removeEventListener('keydown', onKey, true);
  }

  function setActive(i, scroll) {
    if (!items.length) return;
    active = Math.max(0, Math.min(items.length - 1, i));
    items.forEach((x, k) => x.el.classList.toggle('ffsel-active', k === active));
    if (scroll) items[active].el.scrollIntoView({ block: 'nearest' });
  }

  function choose(opt) {
    const sel = owner;
    if (!sel || opt.disabled) return;
    close();
    if (sel.value !== opt.value) {
      sel.value = opt.value;
      syncTriggerIcon(sel);
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      syncTriggerIcon(sel);
    }
    try { sel.focus({ preventScroll: true }); } catch (e) {}
  }

  function move(dir) {
    let i = active;
    for (let n = 0; n < items.length; n++) {
      i += dir;
      if (i < 0 || i >= items.length) return;
      if (!items[i].opt.disabled) { setActive(i, true); return; }
    }
  }

  function onKey(e) {
    if (!menu) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0, true); }
    else if (e.key === 'End') { e.preventDefault(); setActive(items.length - 1, true); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (items[active]) choose(items[active].opt); }
    else if (e.key === 'Tab') { close(); }
  }

  function open(sel) {
    close();
    owner = sel;
    menu = document.createElement('div');
    menu.className = 'ffsel-menu';
    menu.setAttribute('role', 'listbox');
    const check = '<svg class="ffsel-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    const addOpt = (opt) => {
      const el = document.createElement('div');
      const isSel = opt.value === sel.value && opt.selected;
      el.className = 'ffsel-opt' + (isSel ? ' ffsel-selected' : '') + (opt.disabled ? ' ffsel-disabled' : '');
      el.setAttribute('role', 'option');
      el.setAttribute('aria-selected', String(isSel));
      const spec = getOptionIconSpec(opt);
      if (spec) {
        const main = document.createElement('span');
        main.className = 'ffsel-opt-main';
        const ico = document.createElement('span');
        ico.className = 'ffsel-opt-ico';
        ico.setAttribute('aria-hidden', 'true');
        ico.style.setProperty('--ffsel-ico', spec.color);
        ico.style.setProperty('--ffsel-ico-light', spec.lightColor);
        ico.innerHTML = spec.svg;
        const label = document.createElement('span');
        label.textContent = opt.textContent;
        main.appendChild(ico);
        main.appendChild(label);
        el.appendChild(main);
      } else {
        const label = document.createElement('span');
        label.textContent = opt.textContent;
        el.appendChild(label);
      }
      if (isSel) el.insertAdjacentHTML('beforeend', check);
      el.addEventListener('mousedown', e => e.preventDefault());
      el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); choose(opt); });
      el.addEventListener('mousemove', () => { const k = items.findIndex(x => x.el === el); if (k >= 0 && k !== active) setActive(k, false); });
      menu.appendChild(el);
      items.push({ el, opt });
    };
    Array.from(sel.children).forEach(ch => {
      if (ch.tagName === 'OPTGROUP') {
        const g = document.createElement('div');
        g.className = 'ffsel-group';
        g.textContent = ch.label;
        menu.appendChild(g);
        Array.from(ch.children).forEach(addOpt);
      } else if (ch.tagName === 'OPTION') {
        addOpt(ch);
      }
    });
    if (!items.length) { close(); return; }
    document.body.appendChild(menu);

    // Position: unter dem Feld, bei Platzmangel darüber
    const r = sel.getBoundingClientRect();
    const vh = window.innerHeight, vw = window.innerWidth;
    const margin = 8;
    menu.style.minWidth = Math.max(r.width, 128) + 'px';
    const mh = Math.min(menu.scrollHeight + 2, vh * 0.5);
    const below = vh - r.bottom - margin;
    const above = r.top - margin;
    const up = below < Math.min(mh, 180) && above > below;
    const maxH = Math.max(120, Math.min(vh * 0.5, up ? above : below));
    menu.style.maxHeight = maxH + 'px';
    const h = Math.min(mh, maxH);
    menu.style.top = (up ? Math.max(margin, r.top - h - 4) : r.bottom + 4) + 'px';
    const mw = menu.offsetWidth;
    menu.style.left = Math.max(margin, Math.min(r.left, vw - mw - margin)) + 'px';

    const cur = items.findIndex(x => x.opt.selected && x.opt.value === sel.value);
    setActive(cur >= 0 ? cur : items.findIndex(x => !x.opt.disabled), false);
    if (cur >= 0) items[cur].el.scrollIntoView({ block: 'center' });
    document.addEventListener('keydown', onKey, true);
  }

  function pickTarget(e) {
    const t = e.target;
    const sel = t && t.closest ? t.closest('select') : null;
    if (!sel || sel.multiple || sel.size > 1 || sel.disabled || sel.hasAttribute('data-native-select')) return null;
    return sel;
  }

  // Natives Popup unterdrücken (Desktop: mousedown, Touch: click)
  document.addEventListener('mousedown', e => {
    const sel = pickTarget(e);
    if (sel) { e.preventDefault(); try { sel.focus({ preventScroll: true }); } catch (err) {} }
  }, true);

  document.addEventListener('click', e => {
    const sel = pickTarget(e);
    if (sel) {
      e.preventDefault();
      e.stopPropagation();
      if (menu && owner === sel) close(); else open(sel);
      return;
    }
    if (menu && !(e.target.closest && e.target.closest('.ffsel-menu'))) close();
  }, true);

  // Tastatur am fokussierten Feld (Enter / Leertaste / Pfeil unten öffnet)
  document.addEventListener('keydown', e => {
    if (menu) return;
    const sel = pickTarget(e);
    if (sel && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      open(sel);
    }
  }, true);

  // Menü schließen, wenn sich das Layout ändert (Scroll außerhalb, Resize, Re-Render des Feldes)
  window.addEventListener('resize', close);
  document.addEventListener('change', e => {
    if (e.target && e.target.tagName === 'SELECT') syncTriggerIcon(e.target);
  }, true);
  let moTimer = null;
  const scheduleSync = () => {
    if (moTimer) return;
    moTimer = setTimeout(() => { moTimer = null; syncAllTriggerIcons(document); }, 0);
  };
  if (typeof MutationObserver !== 'undefined') {
    const mo = new MutationObserver(scheduleSync);
    const startMo = () => {
      if (document.body) mo.observe(document.body, { childList: true, subtree: true });
      syncAllTriggerIcons(document);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startMo);
    else startMo();
  }
  window.addEventListener('scroll', e => { if (menu && !(e.target && e.target.closest && e.target.closest('.ffsel-menu'))) close(); }, true);
  window.addEventListener('popstate', close);
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => { if (owner && !owner.isConnected) close(); })
      .observe(document.body, { childList: true, subtree: true });
  }
})();

// =====================================================================
// F4-Style Wertehilfe (openValueHelp) – durchsuchbares Auswahl-Modal
// mit Filter-Chips, „Zuletzt verwendet“-Historie & Stammdaten-Lookup.
// =====================================================================
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const RECENT_KEY = 'amber_vh_recent_v1';

  function vhLoadRecent(kind) {
    if (!kind) return [];
    try {
      const all = JSON.parse(localStorage.getItem(RECENT_KEY) || '{}');
      return Array.isArray(all[kind]) ? all[kind] : [];
    } catch (e) { return []; }
  }

  function vhRemember(kind, value) {
    if (!kind || value === undefined || value === null || value === '') return;
    try {
      const all = JSON.parse(localStorage.getItem(RECENT_KEY) || '{}');
      const cur = Array.isArray(all[kind]) ? all[kind] : [];
      const valStr = String(value);
      all[kind] = [valStr, ...cur.filter(x => x !== valStr)].slice(0, 6);
      localStorage.setItem(RECENT_KEY, JSON.stringify(all));
    } catch (e) {}
  }

  function vhEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  let activeOverlay = null;
  function closeValueHelp() {
    if (activeOverlay) { activeOverlay.remove(); activeOverlay = null; }
  }

  function openValueHelp(opts) {
    opts = opts || {};
    closeValueHelp();
    const allItems = Array.isArray(opts.items) ? opts.items : [];
    const kind = opts.kind || '';
    const recentVals = vhLoadRecent(kind);
    const groups = Array.isArray(opts.groups) && opts.groups.length ? opts.groups : null;
    let activeGroup = groups ? groups[0].id : 'ALL';
    let query = String(opts.initialQuery || '');
    let cursor = 0;

    const overlay = document.createElement('div');
    overlay.id = 'ff-value-help-modal';
    overlay.className = 'fixed inset-0 z-[20050] bg-black/75 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 pt-10 sm:p-4';
    overlay.innerHTML = `
      <div class="w-full max-w-md bg-card border border-border rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[84vh]">
        <div class="px-4 pt-4 pb-3 border-b border-border flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-bold text-cyan-300">F4</span>
              <h3 class="text-sm font-semibold text-white truncate">${vhEsc(opts.title || (typeof t === 'function' ? t('vh.titleDefault') : 'Wertehilfe'))}</h3>
            </div>
            ${opts.subtitle ? `<p class="text-[11px] text-zinc-400 mt-0.5 truncate">${vhEsc(opts.subtitle)}</p>` : ''}
          </div>
          <button type="button" data-vh-close class="text-zinc-400 hover:text-white px-2 py-1 text-sm" aria-label="${vhEsc(typeof t === 'function' ? t('vh.closeAria') : 'Schließen')}">✕</button>
        </div>
        <div class="px-4 py-2.5 border-b border-border space-y-2">
          <input type="text" data-vh-search value="${vhEsc(query)}" placeholder="${vhEsc(opts.placeholder || (typeof t === 'function' ? t('vh.searchPlaceholder') : 'Suchen oder filtern …'))}"
            class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500" />
          ${groups ? `<div class="flex flex-wrap gap-1.5" data-vh-groups>${groups.map(g =>
            `<button type="button" data-vh-group="${vhEsc(g.id)}" class="px-2.5 py-1 rounded-lg text-[11px] font-medium border transition">${vhEsc(g.label)}</button>`
          ).join('')}</div>` : ''}
        </div>
        <div class="flex-1 overflow-y-auto p-2 space-y-1" data-vh-list></div>
      </div>`;

    document.body.appendChild(overlay);
    activeOverlay = overlay;

    const searchEl = overlay.querySelector('[data-vh-search]');
    const listEl = overlay.querySelector('[data-vh-list]');
    const groupBtns = overlay.querySelectorAll('[data-vh-group]');

    function selectItem(it) {
      if (!it) return;
      if (kind && !it._isCustom) vhRemember(kind, it.value);
      closeValueHelp();
      if (typeof opts.onSelect === 'function') opts.onSelect(it);
    }

    function filtered() {
      const q = query.trim().toLowerCase();
      const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
      return allItems.filter(it => {
        if (groups && activeGroup !== 'ALL' && it.group !== activeGroup) return false;
        if (!tokens.length) return true;
        const hay = `${it.label || ''} ${it.sublabel || ''} ${it.badge || ''} ${it.value || ''} ${it.searchText || ''}`.toLowerCase();
        return tokens.every(t => hay.includes(t));
      });
    }
    function prioritizeExactArticleNo(list) {
      const q = query.trim();
      if (!/^\d+$/.test(q)) return list;
      return [...list].sort((a, b) => {
        const ae = String(a.articleNo ?? '') === q ? 0 : 1;
        const be = String(b.articleNo ?? '') === q ? 0 : 1;
        return ae - be;
      });
    }

    function renderGroupChips() {
      groupBtns.forEach(btn => {
        const on = btn.getAttribute('data-vh-group') === activeGroup;
        btn.className = 'px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ' +
          (on ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300' : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white');
      });
    }

    let visibleEntries = [];
    function renderList() {
      renderGroupChips();
      const matches = prioritizeExactArticleNo(filtered());
      const q = query.trim();
      const rows = [];
      visibleEntries = [];

      if (!q && recentVals.length) {
        const recItems = recentVals.map(v => matches.find(m => String(m.value) === v)).filter(Boolean);
        if (recItems.length) {
          rows.push(`<div class="px-2 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">${vhEsc(typeof t === 'function' ? t('vh.recentTitle') : 'Zuletzt verwendet')}</div>`);
          recItems.forEach(it => {
            const idx = visibleEntries.length;
            visibleEntries.push(it);
            rows.push(rowHtml(it, idx, true));
          });
          rows.push(`<div class="px-2 pt-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">${vhEsc(typeof t === 'function' ? t('vh.allTitle') : 'Alle Einträge')}</div>`);
        }
      }

      matches.slice(0, 120).forEach(it => {
        const idx = visibleEntries.length;
        visibleEntries.push(it);
        rows.push(rowHtml(it, idx, false));
      });

      if (opts.allowCustom && q && !matches.some(m => String(m.label || '').toLowerCase() === q.toLowerCase())) {
        const customIt = { value: q, label: q, sublabel: opts.customPlaceholder || (typeof t === 'function' ? t('vh.customSub') : 'Als Freitext übernehmen'), badge: typeof t === 'function' ? t('vh.customBadge') : 'Neu', _isCustom: true };
        const idx = visibleEntries.length;
        visibleEntries.push(customIt);
        rows.push(rowHtml(customIt, idx, false));
      }

      if (!visibleEntries.length) {
        rows.push(`<div class="py-8 text-center text-xs text-zinc-500">${vhEsc(typeof t === 'function' ? t('vh.empty') : 'Keine passenden Einträge gefunden.')}</div>`);
      }
      if (cursor >= visibleEntries.length) cursor = Math.max(0, visibleEntries.length - 1);
      listEl.innerHTML = rows.join('');
      highlightCursor();
    }

    function rowHtml(it, idx, isRecent) {
      const isCur = opts.value !== undefined && String(opts.value) === String(it.value);
      return `<button type="button" data-vh-idx="${idx}"
        class="w-full text-left px-3 py-2 rounded-xl border transition flex items-center justify-between gap-2 ${isCur ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-200' : 'bg-zinc-900/60 border-transparent hover:bg-zinc-800/80 text-zinc-200'}">
        <div class="min-w-0">
          <div class="text-xs font-medium truncate">${vhEsc(it.label || it.value)}</div>
          ${it.sublabel ? `<div class="text-[10px] text-zinc-400 truncate">${vhEsc(it.sublabel)}</div>` : ''}
        </div>
        <div class="shrink-0 flex items-center gap-1.5">
          ${it.badge ? `<span class="px-1.5 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-[10px] text-zinc-300">${vhEsc(it.badge)}</span>` : ''}
          ${isRecent ? '<span class="text-[10px] text-cyan-400" title="Zuletzt verwendet">★</span>' : ''}
        </div>
      </button>`;
    }

    function highlightCursor() {
      listEl.querySelectorAll('[data-vh-idx]').forEach(el => {
        const on = Number(el.getAttribute('data-vh-idx')) === cursor;
        el.classList.toggle('ring-1', on);
        el.classList.toggle('ring-cyan-400', on);
        if (on) el.scrollIntoView({ block: 'nearest' });
      });
    }

    overlay.addEventListener('click', e => {
      if (e.target === overlay || e.target.closest('[data-vh-close]')) { closeValueHelp(); return; }
      const gb = e.target.closest('[data-vh-group]');
      if (gb) { activeGroup = gb.getAttribute('data-vh-group'); cursor = 0; renderList(); return; }
      const row = e.target.closest('[data-vh-idx]');
      if (row) { selectItem(visibleEntries[Number(row.getAttribute('data-vh-idx'))]); }
    });

    searchEl.addEventListener('input', () => { query = searchEl.value; cursor = 0; renderList(); });
    searchEl.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); closeValueHelp(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (visibleEntries.length) { cursor = Math.min(visibleEntries.length - 1, cursor + 1); highlightCursor(); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (visibleEntries.length) { cursor = Math.max(0, cursor - 1); highlightCursor(); } }
      else if (e.key === 'Enter') { e.preventDefault(); if (visibleEntries[cursor]) selectItem(visibleEntries[cursor]); }
    });

    renderList();
    setTimeout(() => { try { searchEl.focus(); searchEl.select(); } catch (e) {} }, 20);
  }

  window.openValueHelp = openValueHelp;
  window.closeValueHelp = closeValueHelp;
  window.vhRemember = vhRemember;
})();
