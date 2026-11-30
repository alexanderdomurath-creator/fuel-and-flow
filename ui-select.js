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
    background:#18181b;border:1px solid #2e2e38;border-radius:14px;padding:4px;box-shadow:0 12px 32px rgba(0,0,0,.55);
    font:inherit;color:#f4f4f5;-webkit-overflow-scrolling:touch}
  .ffsel-opt{display:flex;align-items:center;justify-content:space-between;gap:.75rem;padding:.55rem .7rem;border-radius:10px;
    font-size:.8125rem;line-height:1.25;cursor:pointer;color:#e4e4e7;user-select:none}
  .ffsel-opt:hover,.ffsel-opt.ffsel-active{background:#27272f}
  .ffsel-opt.ffsel-selected{color:#6ee7b7;font-weight:600}
  .ffsel-opt.ffsel-disabled{opacity:.4;cursor:default}
  .ffsel-group{padding:.5rem .7rem .2rem;font-size:.625rem;letter-spacing:.06em;text-transform:uppercase;color:#71717a}
  .ffsel-check{width:.9rem;height:.9rem;flex:none;color:#34d399}
  html.light .ffsel-menu{background:#fff;border-color:#e4e4e7;color:#18181b;box-shadow:0 12px 32px rgba(24,24,27,.18)}
  html.light .ffsel-opt{color:#27272a}
  html.light .ffsel-opt:hover,html.light .ffsel-opt.ffsel-active{background:#f4f4f5}
  html.light .ffsel-opt.ffsel-selected{color:#047857}
  html.light .ffsel-group{color:#71717a}
  `;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  let menu = null;
  let owner = null;
  let items = [];   // { el, opt }
  let active = -1;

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
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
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
    const check = '<svg class="ffsel-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    const addOpt = (opt) => {
      const el = document.createElement('div');
      const isSel = opt.value === sel.value && opt.selected;
      el.className = 'ffsel-opt' + (isSel ? ' ffsel-selected' : '') + (opt.disabled ? ' ffsel-disabled' : '');
      el.setAttribute('role', 'option');
      el.setAttribute('aria-selected', String(isSel));
      const label = document.createElement('span');
      label.textContent = opt.textContent;
      el.appendChild(label);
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
  window.addEventListener('scroll', e => { if (menu && !(e.target && e.target.closest && e.target.closest('.ffsel-menu'))) close(); }, true);
  window.addEventListener('popstate', close);
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => { if (owner && !owner.isConnected) close(); })
      .observe(document.body, { childList: true, subtree: true });
  }
})();
