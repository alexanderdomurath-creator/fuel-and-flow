// =====================================================================
// Rezept-Erweiterungen (wird nach app.js/inventory.js geladen)
//  1) Favoritenrezepte: Stern-Toggle, Favoriten-Leiste im Food-Tab, 1-Klick-Logging mit Undo
//  2) Rezepte-Filter „Mit Vorräten kochbar“ (lokal, 0 Tokens)
//  3) KI-Rezept aus Vorräten (Gemini) → 1 Klick als reguläres Rezept speichern
// Neue Rezeptfelder sind optional: isFavorite (boolean). Ältere Stände bleiben gültig.
// =====================================================================

// ---------------------------------------------------------------------
// 1) Favoriten
// ---------------------------------------------------------------------
function recipeStarSvg(filled, cls = 'w-4 h-4') {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2.8 2.78 5.63 6.22.9-4.5 4.39 1.06 6.2L12 17.0l-5.56 2.92 1.06-6.2L3 9.33l6.22-.9z"/></svg>`;
}

function recipeFavBtn(rec) {
  const on = !!(rec && rec.isFavorite);
  return `<button type="button" onclick="toggleRecipeFavorite('${rec.id}')" title="${on ? 'Favorit entfernen' : 'Als Favorit markieren'}" aria-label="${on ? 'Favorit entfernen' : 'Als Favorit markieren'}" aria-pressed="${on}"
    class="w-8 h-8 flex items-center justify-center rounded-xl border transition ${on ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300' : 'bg-zinc-900 hover:bg-zinc-800 border-border text-zinc-400 hover:text-cyan-300'}">${recipeStarSvg(on, 'w-4 h-4')}</button>`;
}

function toggleRecipeFavorite(id) {
  const rec = (state.recipes || []).find(r => r.id === id);
  if (!rec) return;
  if (rec.isFavorite) delete rec.isFavorite; else rec.isFavorite = true;
  saveState();
  render();
}

function toggleEditingRecipeFavorite() {
  if (!editingRecipe) return;
  if (editingRecipe.isFavorite) delete editingRecipe.isFavorite; else editingRecipe.isFavorite = true;
  render();
}

function recipeEditorFavRowHtml(rec) {
  const on = !!(rec && rec.isFavorite);
  return `
    <div class="flex items-center justify-between gap-2">
      <span class="text-xs font-medium text-zinc-300">Favorit <span class="text-zinc-500 font-normal">${typeof t === 'function' ? t('rx.favHint') : '· erscheint oben im Food-Tab'}</span></span>
      <button type="button" onclick="toggleEditingRecipeFavorite()" aria-pressed="${on}"
        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition ${on ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300' : 'bg-zinc-900 border-border text-zinc-400 hover:text-cyan-300'}">
        ${recipeStarSvg(on, 'w-3.5 h-3.5')}${on ? 'Favorit' : 'Markieren'}
      </button>
    </div>`;
}

// Horizontale Favoriten-Leiste: Tap auf den Namen = 1 Portion loggen (mit Undo), „×“ = Portionswahl
function renderFavoriteRecipesBar() {
  const favs = (state.recipes || []).filter(r => r && r.isFavorite);
  if (!favs.length) return '';
  favs.sort((a, b) => (getRecipeEatenCount(b) - getRecipeEatenCount(a)) || String(a.name).localeCompare(String(b.name), 'de'));
  return `
    <div id="sec-food-favorites" class="space-y-1.5">
      <div class="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400"><span class="text-cyan-300">${recipeStarSvg(true, 'w-3.5 h-3.5')}</span>${typeof t === 'function' ? t('rx.favSection') : 'Favoriten · 1 Tipp loggt eine Portion'}</div>
      <div class="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1">
        ${favs.map(r => {
          const tot = calcRecipeTotals(r);
          return `
          <div class="shrink-0 inline-flex items-stretch rounded-2xl bg-card border border-cyan-500/25 overflow-hidden max-w-[16rem]">
            <button type="button" onclick="logRecipeToDay('${r.id}', 1, { undo: true })" class="min-w-0 pl-3 pr-2 py-2 text-left hover:bg-cardHover transition" title="1 Portion loggen">
              <span class="block text-xs font-semibold text-white truncate">${escapeHtmlAttr(r.name)}</span>
              <span class="block text-[10px] text-zinc-500">${Math.round(tot.kcal)} kcal · P ${Math.round(tot.p)} g</span>
            </button>
            <button type="button" onclick="openFavQuickSelect('${r.id}')" class="px-2.5 border-l border-border text-[11px] font-semibold text-zinc-400 hover:text-white hover:bg-cardHover transition inline-flex items-center" aria-label="${typeof t === 'function' ? t('rx.sizeAria') : 'Portionsgröße wählen'}" title="${typeof t === 'function' ? t('rx.sizeAria') : 'Portionsgröße wählen'}"><svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
          </div>`;
        }).join('')}
      </div>
    </div>`;
}

// Portionswahl als Karte am oberen Bildschirmrand (nicht als Bottom-Sheet)
function closeFavQuickSelect() {
  const el = document.getElementById('fav-quick-select');
  if (el) el.remove();
}

function openFavQuickSelect(recipeId) {
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (!rec) return;
  closeFavQuickSelect();
  const tot = calcRecipeTotals(rec);
  const overlay = document.createElement('div');
  overlay.id = 'fav-quick-select';
  overlay.className = 'fixed inset-0 z-[10050] bg-black/60 backdrop-blur-sm flex items-start justify-center p-3 pt-16';
  overlay.onclick = (e) => { if (e.target === overlay) closeFavQuickSelect(); };
  overlay.innerHTML = `
    <div class="w-full max-w-sm bg-card border border-border rounded-3xl p-4 space-y-3 shadow-2xl">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-white truncate">${escapeHtmlAttr(rec.name)}</h3>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('rx.logDesc') : 'Wie viele Portionen loggen? Zutaten werden vom Lager abgebucht.'}</p>
        </div>
        <button type="button" onclick="closeFavQuickSelect()" class="text-zinc-400 hover:text-white px-2 py-1" aria-label="${typeof t === 'function' ? t('rx.closeAria') : 'Schließen'}">✕</button>
      </div>
      <div class="flex items-center justify-between gap-2 text-[11px]">
        <div class="flex items-center gap-1">
          <button type="button" onclick="document.getElementById('fav-log-date').value='${getTodayStr()}'" class="px-2 py-1 rounded-lg bg-zinc-900 border border-border text-zinc-300">${typeof t === 'function' ? t('rx.today') : 'Heute'}</button>
          <button type="button" onclick="document.getElementById('fav-log-date').value='${getPastDateStr(1)}'" class="px-2 py-1 rounded-lg bg-zinc-900 border border-border text-zinc-300">${typeof t === 'function' ? t('rx.yesterday') : 'Gestern'}</button>
        </div>
        <input id="fav-log-date" type="date" value="${escapeHtmlAttr(state.selectedDate || getTodayStr())}" class="px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-white" />
      </div>
      ${typeof hhLogHandwashForMeal === 'function' ? `
      <label class="flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer">
        <input id="fav-log-handwash" type="checkbox" class="accent-cyan-500" />
        <span class="inline-flex items-center gap-1">${uiIcon('sparkles', 'w-3.5 h-3.5 text-cyan-400')}<span>${typeof t === 'function' ? t('rx.handwash') : 'Handspülen mitbuchen'}</span></span>
      </label>` : ''}
      <div class="grid grid-cols-4 gap-2">
        ${[0.5, 1, 1.5, 2].map(m => `
          <button type="button" onclick="const d=document.getElementById('fav-log-date')?.value; const hw=!!document.getElementById('fav-log-handwash')?.checked; closeFavQuickSelect(); logRecipeToDay('${rec.id}', ${m}, { undo: true, date: d, withHandwash: hw })"
            class="py-3 rounded-2xl bg-zinc-900 hover:bg-cyan-500/20 border border-border hover:border-cyan-500/40 text-white transition">
            <span class="block text-sm font-bold">${String(m).replace('.', ',')}×</span>
            <span class="block text-[10px] text-zinc-500">${Math.round(tot.kcal * m)} kcal</span>
          </button>`).join('')}
      </div>
    </div>`;
  document.body.appendChild(overlay);
}

// Toast mit „Rückgängig“-Button (der normale Toast ist nicht klickbar)
let recipeUndoTimer = null;
function showUndoToast(message, undoExpr) {
  let el = document.getElementById('app-undo-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'app-undo-toast';
    el.className = 'fixed bottom-20 left-1/2 -translate-x-1/2 z-[10001] flex items-center gap-3 pl-4 pr-2 py-2 rounded-2xl bg-cyan-500 text-zinc-950 font-semibold text-xs shadow-2xl shadow-cyan-500/30 max-w-[92vw]';
    document.body.appendChild(el);
  }
  el.innerHTML = `<span class="min-w-0 truncate">${escapeHtmlAttr(message)}</span><button type="button" onclick="${undoExpr}" class="shrink-0 px-3 py-1.5 rounded-xl bg-zinc-950/85 text-cyan-300 font-bold">${typeof t === 'function' ? t('rx.undo') : 'Rückgängig'}</button>`;
  el.style.display = 'flex';
  clearTimeout(recipeUndoTimer);
  recipeUndoTimer = setTimeout(hideUndoToast, 6000);
}

function hideUndoToast() {
  clearTimeout(recipeUndoTimer);
  const el = document.getElementById('app-undo-toast');
  if (el) el.style.display = 'none';
}

function undoRecipeLog(entryId, recipeId, date) {
  hideUndoToast();
  const log = state.logs && state.logs[date];
  const entry = log && (log.entries || []).find(e => e.id === entryId);
  if (!entry) return;
  if (typeof invRevertEntry === 'function') invRevertEntry(entry); // Storno der Lagerabgänge
  if (Number(entry.hydrationMl) > 0 && typeof log.waterMl === 'number') {
    log.waterMl = Math.max(0, Math.round(log.waterMl - Number(entry.hydrationMl)));
  }
  log.entries = log.entries.filter(e => e.id !== entryId);
  markDeletedId(entryId);
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (rec) rec.eatenCount = Math.max(0, (Number(rec.eatenCount) || 1) - 1);
  saveState();
  render();
  showToast(typeof t === 'function' ? t('rx.undoneToast') : 'Eintrag zurückgenommen');
}

// ---------------------------------------------------------------------
// 2) „Mit Vorräten kochbar“ (lokal)
// ---------------------------------------------------------------------
let recipeStockOnly = false;
let recipeCoverageCache = new Map();

function recipeStockAvailable() {
  return typeof invEnabled === 'function' && invEnabled() && state.inventory
    && Object.values(state.inventory).some(it => (typeof invIsActiveItem !== 'function' || invIsActiveItem(it)) && Number(it.currentGrams) > 0);
}

function recipeCleanName(n) {
  return String(n || '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

// Deckungsgrad: Anteil der Zutaten, deren Menge im Bestand voll reicht
function recipeStockCoverage(rec) {
  const items = Array.isArray(rec && rec.items) ? rec.items : [];
  let ok = 0;
  const missing = [];
  items.forEach(it => {
    const m = invFindMatch(it.name);
    const have = m ? Number(m.currentGrams) || 0 : 0;
    const need = Number(it.grams) || 0;
    if (m && have >= need * 0.98) ok++;
    else missing.push({ name: recipeCleanName(it.name), short: have > 0 });
  });
  const total = items.length;
  return { ok, total, pct: total ? Math.round((ok / total) * 100) : 0, missing };
}

function recipeCoverageOf(rec) {
  if (!recipeCoverageCache.has(rec.id)) recipeCoverageCache.set(rec.id, recipeStockCoverage(rec));
  return recipeCoverageCache.get(rec.id);
}

// Filtert (mind. eine Zutat vorrätig) und sortiert nach Deckungsgrad
function recipeStockSort(list) {
  recipeCoverageCache = new Map();
  if (!recipeStockOnly || !recipeStockAvailable()) return list;
  return list
    .map(r => ({ r, c: recipeCoverageOf(r) }))
    .filter(x => x.c.total > 0 && x.c.ok > 0)
    .sort((a, b) => (b.c.pct - a.c.pct) || (a.c.missing.length - b.c.missing.length) || String(a.r.name).localeCompare(String(b.r.name), 'de'))
    .map(x => x.r);
}

function recipeStockBadgeHtml(rec) {
  if (!recipeStockOnly || !recipeStockAvailable()) return '';
  const c = recipeCoverageOf(rec);
  const miss = c.missing;
  let label, cls;
  if (!miss.length) { label = typeof t === 'function' ? t('rx.inStockAll') : '100 % vorrätig'; cls = 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'; }
  else if (miss.length === 1) {
    const base = typeof t === 'function' ? t('recipeCard.stockMissOne', { name: miss[0].name }) : `1 Zutat fehlt: ${miss[0].name}`;
    const shortTxt = miss[0].short ? ` ${typeof t === 'function' ? t('recipeCard.stockMissShort') : '(zu wenig)'}` : '';
    label = base + shortTxt;
    cls = 'bg-cyan-500/10 border-cyan-500/35 text-cyan-300';
  }
  else if (miss.length <= 3) {
    const list = miss.map(m => m.name).join(', ');
    label = typeof t === 'function' ? t('recipeCard.stockMissFew', { count: miss.length, list }) : `${miss.length} Zutaten fehlen: ${list}`;
    cls = 'bg-zinc-900 border-border text-zinc-300';
  }
  else { label = typeof t === 'function' ? t('rx.inStockPartial', { pct: c.pct, miss: miss.length }) : `${c.pct} % vorrätig · ${miss.length} fehlen`; cls = 'bg-zinc-900 border-border text-zinc-400'; }
  return `<div class="inline-flex max-w-full px-2 py-1 rounded-lg border text-[10px] font-semibold ${cls}"><span class="truncate">${escapeHtmlAttr(label)}</span></div>`;
}

function recipeStockToolbarHtml() {
  if (typeof invEnabled !== 'function' || !invEnabled()) return '';
  return `
    <div class="flex items-center gap-2">
      <button type="button" onclick="recipeStockOnly = !recipeStockOnly; if (typeof expandedRecipeId !== 'undefined') expandedRecipeId = null; render()" aria-pressed="${recipeStockOnly}"
        class="flex-1 min-w-0 px-3 py-2 rounded-2xl text-xs font-semibold border transition truncate ${recipeStockOnly ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300' : 'bg-card hover:bg-cardHover border-border text-zinc-300'}">
        ${recipeStockOnly ? '✓ ' : ''}${typeof t === 'function' ? t('rx.cookableFilter') : 'Mit Vorräten kochbar'}
      </button>
      <button type="button" onclick="openRecipeFromStockModal()"
        class="flex-1 min-w-0 px-3 py-2 rounded-2xl text-xs font-semibold border transition truncate bg-sky-500/15 hover:bg-sky-500/25 border-sky-500/35 text-sky-300 inline-flex items-center justify-center gap-1.5">
        ${uiIcon('sparkles', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('rx.aiFromStock') : 'KI-Rezept aus Vorräten'}</span>
      </button>
    </div>
    ${recipeStockOnly && !recipeStockAvailable() ? `<p class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('rx.noStockFilter') : 'Keine Vorräte im Lager – der Filter zeigt dann alle Rezepte.'}</p>` : ''}`;
}

// ---------------------------------------------------------------------
// 3) KI-Rezept aus Vorräten
// ---------------------------------------------------------------------
const RS_SCHEMA = {
  type: 'object',
  properties: {
    recipeName: { type: 'string' },
    summary: { type: 'string' },
    prepMinutes: { type: 'integer' },
    steps: { type: 'array', items: { type: 'string' } },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          grams: { type: 'number' },
          fromStock: { type: 'boolean' },
          kcal100: { type: 'number' },
          p100: { type: 'number' },
          c100: { type: 'number' },
          f100: { type: 'number' }
        },
        required: ['name', 'grams', 'fromStock', 'kcal100', 'p100', 'c100', 'f100']
      }
    }
  },
  required: ['recipeName', 'summary', 'prepMinutes', 'steps', 'items']
};

let rsAi = { hint: '', servings: 1, busy: false, result: null, error: '', run: 0 };

function rsStockList() {
  return Object.values(state.inventory || {})
    .filter(it => (typeof invIsActiveItem !== 'function' || invIsActiveItem(it)) && Number(it.currentGrams) > 0)
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'de'))
    .slice(0, 150);
}

function openRecipeFromStockModal() {
  if (!recipeStockAvailable()) { showToast(typeof t === 'function' ? t('rx.noStockToast') : 'Kein Bestand im Lager – erst Vorräte erfassen'); return; }
  rsAi = { hint: '', servings: 1, busy: false, result: null, error: '', run: rsAi.run + 1 };
  rsAiRender();
}

function rsAiRender() {
  const stock = rsStockList();
  const r = rsAi.result;
  const hasKey = typeof hasSavedGeminiKey === 'function' && hasSavedGeminiKey();
  let body;
  if (r) {
    const tot = r.items.reduce((a, it) => ({
      kcal: a.kcal + it.kcal100 * it.grams / 100, p: a.p + it.p100 * it.grams / 100,
      c: a.c + it.c100 * it.grams / 100, f: a.f + it.f100 * it.grams / 100
    }), { kcal: 0, p: 0, c: 0, f: 0 });
    body = `
      <div class="space-y-3">
        <div>
          <h3 class="text-base font-semibold text-white">${escapeHtmlAttr(r.name)}</h3>
          <p class="text-[11px] text-zinc-400 mt-0.5">${r.prepMinutes ? `<span class="inline-flex items-center gap-1 mr-1">${uiIcon('timer', 'w-3 h-3')}<span>${r.prepMinutes} Min.</span></span>· ` : ''}${Math.round(tot.kcal)} kcal · P ${Math.round(tot.p)} g · KH ${Math.round(tot.c)} g · F ${Math.round(tot.f)} g</p>
          ${r.summary ? `<p class="text-xs text-zinc-300 mt-1.5">${escapeHtmlAttr(r.summary)}</p>` : ''}
        </div>
        <div class="space-y-1">
          <div class="text-[11px] font-semibold text-zinc-300">Zutaten</div>
          ${r.items.map(it => `
            <div class="flex items-center justify-between gap-2 rounded-xl bg-zinc-900 border border-border px-3 py-2 text-xs">
              <span class="min-w-0 truncate text-white">${escapeHtmlAttr(it.name)}</span>
              <span class="shrink-0 text-zinc-400">${it.grams} g ${it.fromStock ? '<span class="text-cyan-400">· Vorrat</span>' : '<span class="text-cyan-300">· fehlt</span>'}</span>
            </div>`).join('')}
        </div>
        ${r.steps.length ? `<ol class="list-decimal list-inside space-y-1 text-[11px] text-zinc-300">${r.steps.map(s => `<li>${escapeHtmlAttr(s)}</li>`).join('')}</ol>` : ''}
        <div class="grid grid-cols-2 gap-2">
          <button type="button" onclick="rsAiGenerate()" class="py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-semibold transition">Neu generieren</button>
          <button type="button" onclick="rsAiSave()" class="py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-semibold transition">${typeof t === 'function' ? t('rx.saveAsRecipe') : 'Als Rezept speichern'}</button>
        </div>
        <button type="button" onclick="closeModal()" class="w-full py-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 text-xs transition">${typeof t === 'function' ? t('common.close') : 'Schließen'}</button>
      </div>`;
  } else {
    body = `
      <div class="space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h3 class="text-base font-semibold text-white inline-flex items-center gap-2">${uiIcon('sparkles', 'w-4 h-4 text-sky-400')}<span>${typeof t === 'function' ? t('rx.aiFromStock') : 'KI-Rezept aus Vorräten'}</span></h3>
            <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('rx.aiSub', { count: stock.length }) : `Gemini schlägt ein Gericht aus deinem aktuellen Bestand vor (${stock.length} Artikel, Mengen passend zum Lager).`}</p>
          </div>
          <button type="button" onclick="rsAi.run++; closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
        </div>
        <label class="block text-[10px] text-zinc-500">${typeof t === 'function' ? t('rx.aiWishes') : 'Wünsche (optional)'}
          <input type="text" value="${escapeHtmlAttr(rsAi.hint)}" placeholder="z. B. vegetarisch, schnell, proteinreich, Abendessen" oninput="rsAi.hint = this.value"
            class="mt-0.5 w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-border text-sm text-white placeholder-zinc-500" />
        </label>
        <div>
          <div class="text-[10px] text-zinc-500 mb-1">Portionen</div>
          <div class="flex gap-1.5">
            ${[1, 2, 3, 4].map(n => `<button type="button" onclick="rsAi.servings = ${n}; rsAiRender()" class="flex-1 py-2 rounded-xl text-xs font-semibold border transition ${rsAi.servings === n ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300' : 'bg-zinc-900 border-border text-zinc-400 hover:text-white'}">${n}</button>`).join('')}
          </div>
        </div>
        ${rsAi.error ? `<div class="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-300">${escapeHtmlAttr(rsAi.error)}</div>` : ''}
        ${!hasKey ? `<button type="button" onclick="openGeminiKeyHelpModal()" class="w-full py-2 rounded-xl bg-sky-500/15 border border-sky-500/35 text-sky-300 text-xs font-semibold">Gemini API Key hinterlegen</button>` : ''}
        <button type="button" onclick="rsAiGenerate()" ${rsAi.busy ? 'disabled' : ''} class="w-full py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-zinc-950 font-bold text-sm inline-flex items-center justify-center gap-1.5 transition">${rsAi.busy ? `${uiIcon('hourglass', 'w-4 h-4')}<span>${typeof t === 'function' ? t('rx.aiGenerating') : 'Rezept wird erstellt …'}</span>` : (typeof t === 'function' ? t('rx.aiGenerateBtn') : 'Rezept generieren')}</button>
        <p class="text-[10px] text-zinc-600">${typeof t === 'function' ? t('rx.aiPrivacy') : 'Es werden nur Artikelnamen und Mengen aus deinem Lager an Gemini gesendet.'}</p>
      </div>`;
  }
  openModal(body);
}

async function rsAiGenerate() {
  if (rsAi.busy) return;
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) { rsAi.result = null; rsAi.error = typeof t === 'function' ? t('rx.aiNoKey') : 'Bitte zuerst deinen Gemini API Key hinterlegen.'; rsAiRender(); return; }
  const stock = rsStockList();
  if (!stock.length) { rsAi.error = typeof t === 'function' ? t('rx.aiNoStock') : 'Kein Bestand im Lager.'; rsAiRender(); return; }
  const run = ++rsAi.run;
  rsAi.busy = true; rsAi.error = ''; rsAi.result = null;
  rsAiRender();
  const lang = appLang === 'es' ? 'Spanisch (Español)' : 'Deutsch';
  const stockTxt = stock.map(it => `- ${it.name}: ${Math.round(it.currentGrams)} ${it.unit === 'ml' ? 'ml' : 'g'}`).join('\n');
  const prompt = `Du bist ein Koch- und Ernährungsassistent in einer Tracking-App. Erstelle EIN alltagstaugliches Rezept für ${rsAi.servings} Portion(en) hauptsächlich aus dem folgenden Vorrat.
VORRAT (Name: verfügbare Menge):
${stockTxt}

REGELN:
1. Verwende überwiegend Zutaten aus dem Vorrat. Für diese setze "fromStock": true, den Namen EXAKT wie im Vorrat geschrieben und "grams" NIE größer als die verfügbare Menge (Flüssigkeiten in ml als Zahl bei "grams").
2. Höchstens 3 zusätzliche Basiszutaten, die nicht im Vorrat sind (z. B. Salz, Pfeffer, Wasser, Gewürze), mit "fromStock": false und realistischer Menge.
3. "grams" sind exakte Gramm-/Milliliter-Angaben für die GESAMTE Menge (${rsAi.servings} Portion(en)), realistisch (Gewürze klein, Hauptzutaten typische Portionsgrößen).
4. Gib je Zutat realistische Nährwerte pro 100 g bzw. 100 ml an: kcal100, p100, c100, f100.
5. "recipeName" prägnant, "summary" ein Satz, "prepMinutes" Gesamtzeit, "steps" 3 bis 8 kurze Zubereitungsschritte.
6. Sprache aller Texte: ${lang}.${rsAi.hint.trim() ? `\n7. Wünsche des Nutzers (haben Vorrang, soweit der Vorrat es erlaubt): ${rsAi.hint.trim()}` : ''}`;
  try {
    const data = await invCallGemini(apiKey, [{ text: prompt }], RS_SCHEMA, null, { temperature: 0.8 });
    if (run !== rsAi.run) return; // Modal wurde geschlossen oder neu gestartet
    const items = [];
    (data.items || []).forEach((it, idx) => {
      let grams = Math.round(Number(it.grams) || 0);
      if (grams <= 0) return;
      let name = String(it.name || '').trim();
      if (!name) return;
      let nutr = { kcal100: Number(it.kcal100) || 0, p100: Number(it.p100) || 0, c100: Number(it.c100) || 0, f100: Number(it.f100) || 0 };
      const m = invFindMatch(name);
      let fromStock = false;
      if (m && Number(m.currentGrams) > 0) {
        fromStock = true;
        name = m.name; // exakter Lagername: Verbrauch wird beim Loggen sicher zugeordnet
        grams = Math.max(1, Math.min(grams, Math.floor(Number(m.currentGrams))));
        if (m.nutr && Number(m.nutr.kcal100) > 0) nutr = { kcal100: m.nutr.kcal100, p100: m.nutr.p100 || 0, c100: m.nutr.c100 || 0, f100: m.nutr.f100 || 0 };
      }
      items.push({
        id: 'it_' + (Date.now() + idx), name, grams, fromStock,
        kcal100: Math.max(0, Math.round(nutr.kcal100)),
        p100: Math.max(0, Math.round(nutr.p100 * 10) / 10),
        c100: Math.max(0, Math.round(nutr.c100 * 10) / 10),
        f100: Math.max(0, Math.round(nutr.f100 * 10) / 10)
      });
    });
    if (!items.length) throw new Error(typeof t === 'function' ? t('rx.aiNoIng') : 'Die KI hat keine verwertbaren Zutaten geliefert.');
    rsAi.result = {
      name: String(data.recipeName || (typeof t === 'function' ? t('rx.aiDefaultName') : 'KI-Rezept')).trim(),
      summary: String(data.summary || '').trim(),
      prepMinutes: Math.max(0, Math.round(Number(data.prepMinutes) || 0)),
      steps: (data.steps || []).map(s => String(s || '').trim()).filter(Boolean),
      items
    };
  } catch (err) {
    if (run !== rsAi.run) return;
    rsAi.error = typeof t === 'function' ? t('rx.aiErr', { err: err && err.message ? err.message : err }) : ('Fehler bei der Rezepterstellung: ' + (err && err.message ? err.message : err));
  }
  rsAi.busy = false;
  rsAiRender();
}

function rsAiSave() {
  const r = rsAi.result;
  if (!r) return;
  const rec = {
    id: 'rec_' + Date.now(),
    name: r.name,
    items: r.items.map(({ fromStock, ...it }) => it),
    summary: r.summary,
    steps: r.steps,
    ...(r.prepMinutes ? { prepMinutes: r.prepMinutes } : {}),
    tags: ['KI-Rezept']
  };
  state.recipes.push(rec);
  saveState();
  rsAi.result = null;
  rsAi.run++;
  closeModal();
  currentTab = 'food';
  render();
  showToast(typeof t === 'function' ? t('rx.aiSavedToast', { name: rec.name }) : `✓ „${rec.name}“ als Rezept gespeichert`);
}

if (typeof currentTab !== 'undefined' && currentTab === 'food' && typeof render === 'function') render();
