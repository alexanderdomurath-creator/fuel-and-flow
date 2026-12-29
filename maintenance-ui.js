// =====================================================================
// Zentrale, wiederverwendbare UI-Helfer für manuelle Nachpflege-Listen
// in allen „Wartung & Datenpflege“-Prüfmechanismen (EAN, Nährwerte, Preise).
// Rein statisches Vanilla JS, keine Abhängigkeiten außer invEsc (mit Fallback).
// =====================================================================

function maintEsc(str) {
  if (typeof invEsc === 'function') return invEsc(str);
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function maintItemMeta(m) {
  if (!m) return '';
  const it = typeof matInvItem === 'function' ? matInvItem(m) : null;
  const parts = [];
  const artNo = typeof matFormatArticleNo === 'function' ? matFormatArticleNo(m) : '–';
  if (artNo && artNo !== '–') parts.push(`#${artNo}`);
  const brand = String(m.brand || '').trim();
  if (brand) parts.push(brand);
  let cat = '';
  if (it && typeof invItemCategory === 'function') {
    const catId = invItemCategory(it);
    if (catId && typeof invCatLabel === 'function') cat = invCatLabel(catId);
    else if (catId) cat = catId;
  } else if (m.category) {
    cat = String(m.category).trim();
  }
  if (cat) parts.push(cat);
  if (it && Number(it.currentGrams) > 0 && typeof invFmtStock === 'function') {
    parts.push(invFmtStock(it));
  }
  return parts.join(' · ');
}

function maintStatusBadgeHtml(text, tone = 'muted') {
  const cls = {
    ok: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
    warn: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
    info: 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300',
    danger: 'bg-rose-500/15 border-rose-500/35 text-rose-300',
    muted: 'bg-zinc-800 border-border text-zinc-300'
  }[tone] || 'bg-zinc-800 border-border text-zinc-300';
  return `<span class="shrink-0 px-1.5 py-0.5 rounded-md border text-[10px] font-semibold leading-none whitespace-nowrap ${cls}">${maintEsc(text)}</span>`;
}

function maintManualCardHtml({ rowId, name, meta = '', err = '', errId = '', bodyHtml = '' }) {
  return `
    <div id="${maintEsc(rowId)}" class="rounded-xl bg-zinc-950/70 border ${err ? 'border-rose-500/50' : 'border-border'} p-2.5 space-y-1.5">
      <div class="min-w-0">
        <div class="text-xs font-medium text-white break-words leading-snug">${maintEsc(name || '')}</div>
        ${meta ? `<div class="text-[10px] text-zinc-400 truncate mt-0.5">${maintEsc(meta)}</div>` : ''}
      </div>
      ${bodyHtml}
      ${errId ? `<div id="${maintEsc(errId)}" class="${err ? '' : 'hidden '}text-[10px] text-rose-300 leading-snug">${maintEsc(err)}</div>` : (err ? `<div class="text-[10px] text-rose-300 leading-snug">${maintEsc(err)}</div>` : '')}
    </div>`;
}

function maintRenderManualSection({
  idPrefix,
  title,
  countText,
  toggleLabel = '',
  toggleOnclick = '',
  searchValue = '',
  searchPlaceholder = 'Artikel, Marke oder Kategorie filtern…',
  searchOninput = '',
  listHtml = '',
  maxHeightCls = 'max-h-[38vh]',
  headerExtraHtml = ''
}) {
  return `
    <div class="rounded-2xl bg-zinc-900/70 border border-border p-3 space-y-2.5">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="text-xs font-semibold text-white truncate">${maintEsc(title)}</span>
          <span id="${maintEsc(idPrefix)}Count" class="shrink-0 px-1.5 py-0.5 rounded-md bg-zinc-800 border border-border text-[10px] font-semibold text-zinc-300">${maintEsc(countText)}</span>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          ${headerExtraHtml}
          ${toggleLabel && toggleOnclick ? `<button type="button" onclick="${toggleOnclick}" class="shrink-0 text-[10px] font-semibold text-cyan-400 hover:text-cyan-300 transition">${maintEsc(toggleLabel)}</button>` : ''}
        </div>
      </div>
      <input id="${maintEsc(idPrefix)}SearchInput" type="search" inputmode="search" autocomplete="off"
        value="${maintEsc(searchValue)}"
        placeholder="${maintEsc(searchPlaceholder)}"
        oninput="${searchOninput}"
        class="w-full bg-zinc-950 border border-border rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-500" />
      <div id="${maintEsc(idPrefix)}List" class="space-y-1.5 ${maxHeightCls} overflow-y-auto overscroll-contain pr-0.5">
        ${listHtml}
      </div>
    </div>`;
}

function maintUpdateManualListDom(idPrefix, sourceCount, filteredCount, hasSearch, listHtml, emptyAllText = 'Keine offenen Artikel in dieser Ansicht.', emptyFilterText = 'Keine Artikel passend zum Filter gefunden.') {
  const listEl = document.getElementById(`${idPrefix}List`);
  const countEl = document.getElementById(`${idPrefix}Count`);
  if (countEl) {
    countEl.textContent = hasSearch ? `${filteredCount} / ${sourceCount}` : String(sourceCount);
  }
  if (!listEl) return;
  if (!sourceCount) {
    listEl.innerHTML = `<p class="text-[11px] text-zinc-500 text-center py-3">${maintEsc(emptyAllText)}</p>`;
    return;
  }
  if (!filteredCount) {
    listEl.innerHTML = `<p class="text-[11px] text-zinc-500 text-center py-3">${maintEsc(emptyFilterText)}</p>`;
    return;
  }
  listEl.innerHTML = listHtml;
}
