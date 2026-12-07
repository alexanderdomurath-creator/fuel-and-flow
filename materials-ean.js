// =====================================================================
// Fehlende EANs suchen (Lager-Tab → Stamm → „Fehlende EANs suchen“)
// Sucht für RAW-Materialien ohne Barcode bei Open Food / Beauty / Products Facts
// nach passenden Produkten. Übernommen wird nur, was der Nutzer auswählt.
// =====================================================================

const ME_BATCH_LIMIT = 15;
let meState = { busy: false, abort: null, done: 0, total: 0, rows: [], picked: {}, err: '' };

function matEanMissing() {
  matEnsureState();
  return state.materials
    .filter(m => m && m.materialType === 'RAW' && !m.barcode && m.name)
    .sort((a, b) => {
      const sa = (matInvItem(a) && Number(matInvItem(a).currentGrams) > 0) ? 1 : 0;
      const sb = (matInvItem(b) && Number(matInvItem(b).currentGrams) > 0) ? 1 : 0;
      return (sb - sa) || String(a.name).localeCompare(String(b.name), 'de');
    });
}

function matEanBatchButtonHtml() {
  const n = matEanMissing().length;
  if (!n) return '';
  return `<button type="button" onclick="matEanOpenBatch()" class="w-full py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold transition">🏷️ Fehlende EANs suchen (${n} ohne Barcode)</button>`;
}

function matEanBatchClose() {
  if (meState.abort) { try { meState.abort.abort(); } catch (e) {} meState.abort = null; }
  meState.busy = false;
  closeModal();
}

async function meFetchHost(host, query, signal) {
  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  if (signal) signal.addEventListener('abort', onAbort, { once: true });
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const url = `https://${host}/api/v2/search?search_terms=${encodeURIComponent(query)}&lc=de&cc=de&page_size=6&fields=code,product_name,product_name_de,brands,quantity`;
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data && data.products) ? data.products : [];
  } catch (e) {
    return [];
  } finally {
    clearTimeout(t);
    if (signal) signal.removeEventListener('abort', onAbort);
  }
}

async function meLookupMaterial(m, usedEans, signal) {
  const it = typeof matInvItem === 'function' ? matInvItem(m) : null;
  const isNonFood = !!(m.nonFood || (it && it.nonFood));
  const hosts = isNonFood
    ? ['world.openproductsfacts.org', 'world.openbeautyfacts.org']
    : ['world.openfoodfacts.org'];
  const lists = await Promise.all(hosts.map(h => meFetchHost(h, m.name, signal)));
  const seen = new Set();
  const cands = [];
  for (const list of lists) {
    for (const p of list) {
      const code = String(p.code || '').replace(/\D/g, '');
      const name = String(p.product_name_de || p.product_name || '').trim();
      if (!code || !name || seen.has(code) || usedEans.has(code)) continue;
      if (typeof matEanValid === 'function' && !matEanValid(code)) continue;
      seen.add(code);
      cands.push({
        code,
        name,
        brands: String(p.brands || '').split(',')[0].trim(),
        qty: String(p.quantity || '').trim()
      });
      if (cands.length >= 3) break;
    }
    if (cands.length >= 3) break;
  }
  return cands;
}

function matEanOpenBatch() {
  if (meState.abort) { try { meState.abort.abort(); } catch (e) {} }
  meState = { busy: false, abort: null, done: 0, total: 0, rows: [], picked: {}, err: '' };
  meRenderModal();
  meRunSearch();
}

async function meRunSearch() {
  if (meState.busy) return;
  const missing = matEanMissing();
  if (!missing.length) { meRenderModal(); return; }
  const slice = missing.slice(0, ME_BATCH_LIMIT);
  const usedEans = new Set((state.materials || []).map(x => x && x.barcode).filter(Boolean));
  const abort = new AbortController();
  meState = { busy: true, abort, done: 0, total: slice.length, rows: [], picked: {}, err: '' };
  meRenderModal();

  try {
    for (const m of slice) {
      if (abort.signal.aborted) break;
      const cands = await meLookupMaterial(m, usedEans, abort.signal);
      if (abort.signal.aborted) break;
      meState.rows.push({ m, cands });
      meState.done++;
      meRenderModal();
    }
  } catch (e) {
    if (!abort.signal.aborted) meState.err = 'Suche unterbrochen – bitte erneut versuchen.';
  } finally {
    meState.busy = false;
    meState.abort = null;
    meRenderModal();
  }
}

function mePick(matId, code) {
  if (!matId) return;
  if (meState.picked[matId] === code) delete meState.picked[matId];
  else meState.picked[matId] = code;
  meRenderModal();
}

function meApplyPicked() {
  const entries = Object.entries(meState.picked).filter(([, code]) => code);
  if (!entries.length) return;
  const used = new Map();
  (state.materials || []).forEach(x => { if (x && x.barcode) used.set(x.barcode, x.id); });
  let saved = 0;
  let skipped = 0;
  const now = new Date().toISOString();
  entries.forEach(([id, code]) => {
    const m = matById(id);
    if (!m || m.barcode) { skipped++; return; }
    if ((typeof matEanValid === 'function' && !matEanValid(code)) || (used.has(code) && used.get(code) !== id)) {
      skipped++;
      return;
    }
    m.barcode = code;
    m.updatedAt = now;
    used.set(code, id);
    saved++;
  });
  if (saved && typeof saveState === 'function') saveState();
  matEanBatchClose();
  if (typeof render === 'function') render();
  if (typeof showToast === 'function') {
    const msg = saved
      ? `✓ ${saved} EAN${saved === 1 ? '' : 's'} übernommen${skipped ? ` · ${skipped} übersprungen` : ''}`
      : 'Keine EANs übernommen (bereits vergeben oder ungültig)';
    showToast(msg);
  }
}

function meRenderModal() {
  const missingTotal = matEanMissing().length;
  const pickCount = Object.keys(meState.picked).length;
  const withHits = meState.rows.filter(r => r.cands.length > 0);
  const noHitsCount = meState.rows.length - withHits.length;

  const cardsHtml = withHits.map(({ m, cands }) => {
    const cur = meState.picked[m.id] || '';
    const chips = cands.map(c => {
      const active = cur === c.code;
      const meta = [c.brands, c.qty, `EAN ${c.code}`].filter(Boolean).join(' · ');
      return `
        <button type="button" onclick="mePick('${invEsc(m.id)}','${invEsc(c.code)}')"
          class="w-full text-left rounded-xl border px-2.5 py-2 transition ${
            active ? 'bg-emerald-500/15 border-emerald-500/50 text-white' : 'bg-zinc-950/70 border-border text-zinc-300 hover:border-zinc-700'
          }">
          <div class="text-xs font-medium truncate">${active ? '✓ ' : ''}${invEsc(c.name)}</div>
          <div class="text-[10px] ${active ? 'text-emerald-300' : 'text-zinc-500'} truncate">${invEsc(meta)}</div>
        </button>`;
    }).join('');
    return `
      <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-white truncate">${invEsc(m.name)}</div>
        <div class="space-y-1">${chips}</div>
      </div>`;
  }).join('');

  const statusLine = meState.busy
    ? `Suche läuft: ${meState.done} / ${meState.total} Artikel geprüft …`
    : (missingTotal === 0
        ? 'Alle Rohwaren haben bereits eine EAN.'
        : `${withHits.length} Artikel mit Treffern${noHitsCount ? ` · ${noHitsCount} ohne Treffer` : ''}${missingTotal > meState.total ? ` (${missingTotal} insgesamt ohne EAN)` : ''}`);

  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-white">🏷️ Fehlende EANs suchen</h3>
          <p class="text-[11px] text-zinc-400">Vorschläge von Open Food / Beauty / Products Facts (max. ${ME_BATCH_LIMIT} Artikel je Durchlauf). Nur passende Produkte antippen und übernehmen.</p>
        </div>
        <button type="button" onclick="matEanBatchClose()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${meState.err ? `<div class="text-[11px] text-amber-300">${invEsc(meState.err)}</div>` : ''}
      <div class="text-[11px] text-zinc-400">${invEsc(statusLine)}</div>
      <div class="space-y-2 max-h-[50vh] overflow-y-auto pr-0.5">
        ${cardsHtml || (!meState.busy && meState.rows.length ? '<p class="text-xs text-zinc-500 text-center py-4">Keine passenden EAN-Treffer gefunden.</p>' : '')}
      </div>
      <div class="flex gap-2">
        ${meState.busy
          ? `<button type="button" onclick="matEanBatchClose()" class="w-full py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-xs font-semibold">Abbrechen</button>`
          : `<button type="button" onclick="meApplyPicked()" ${!pickCount ? 'disabled' : ''} class="flex-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-950 font-semibold text-xs">✓ ${pickCount} EAN${pickCount === 1 ? '' : 's'} übernehmen</button>`}
      </div>
    </div>`);
}
