// =====================================================================
// Fehlende EANs suchen (Lager-Tab → Stamm → „Fehlende EANs suchen“)
// Sucht für RAW-Materialien ohne Barcode bei Open Food / Beauty / Products Facts
// nach passenden Produkten. Übernommen wird nur, was der Nutzer auswählt.
// =====================================================================

const ME_BATCH_LIMIT = 15;
let meState = {
  busy: false,
  abort: null,
  done: 0,
  total: 0,
  rows: [],
  picked: {},
  err: '',
  showAllMissing: false,
  manualSearch: '',
  manualInputs: {},
  manualErrors: {},
  manualSaving: {},
  manualSaved: 0
};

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
  return `<button type="button" onclick="matEanOpenBatch()" class="w-full py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition">${uiIcon('tag')}<span>${typeof t === 'function' ? t('mean.findMissingBtn', { n }) : `Fehlende EANs suchen (${n} ohne Barcode)`}</span></button>`;
}

function matEanBatchClose() {
  if (meState.abort) { try { meState.abort.abort(); } catch (e) {} meState.abort = null; }
  meState.busy = false;
  closeModal();
}

function meResetState(extra = {}) {
  meState = {
    busy: false,
    abort: null,
    done: 0,
    total: 0,
    rows: [],
    picked: {},
    err: '',
    showAllMissing: false,
    manualSearch: '',
    manualInputs: {},
    manualErrors: {},
    manualSaving: {},
    manualSaved: 0,
    ...extra
  };
}

function meNormalizeBrand(raw) {
  if (!raw) return '';
  const first = Array.isArray(raw) ? raw[0] : String(raw).split(',')[0];
  return String(first || '').trim().replace(/^[a-z]{2,3}:/i, '').trim();
}

async function meFetchHost(host, query, signal) {
  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  if (signal) signal.addEventListener('abort', onAbort, { once: true });
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const isFood = host === 'world.openfoodfacts.org';
    const url = isFood
      ? `https://search.openfoodfacts.org/search?q=${encodeURIComponent(query)}&page_size=6&fields=code,product_name,product_name_de,brands,quantity,_score`
      : `https://${host}/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=6&fields=code,product_name,product_name_de,brands,quantity`;
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return [];
    const data = await res.json();
    if (isFood) return Array.isArray(data && data.hits) ? data.hits : [];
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
      const score = Number.isFinite(Number(p._score)) ? Number(p._score) : null;
      cands.push({
        code,
        name,
        brands: meNormalizeBrand(p.brands),
        qty: String(p.quantity || '').trim(),
        ...(score !== null ? { score } : {})
      });
      if (cands.length >= 3) break;
    }
    if (cands.length >= 3) break;
  }
  return cands;
}

function matEanOpenBatch() {
  if (meState.abort) { try { meState.abort.abort(); } catch (e) {} }
  meResetState();
  meRenderModal();
  meRunSearch();
}

function matEanOpenManual() {
  if (meState.abort) { try { meState.abort.abort(); } catch (e) {} }
  meResetState({ showAllMissing: true });
  meRenderModal();
}

async function meRunSearch() {
  if (meState.busy) return;
  const missing = matEanMissing();
  if (!missing.length) { meRenderModal(); return; }
  const slice = missing.slice(0, ME_BATCH_LIMIT);
  const usedEans = new Set((state.materials || []).map(x => x && x.barcode).filter(Boolean));
  const abort = new AbortController();
  meResetState({
    busy: true,
    abort,
    done: 0,
    total: slice.length,
    showAllMissing: meState.showAllMissing,
    manualSearch: meState.manualSearch,
    manualInputs: meState.manualInputs || {},
    manualErrors: {},
    manualSaving: {},
    manualSaved: meState.manualSaved || 0
  });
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
    if (!abort.signal.aborted) meState.err = typeof t === 'function' ? t('mean.aborted') : 'Suche unterbrochen – bitte erneut versuchen.';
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

function mePickFirstAll() {
  meState.rows.forEach(r => {
    if (r && r.m && Array.isArray(r.cands) && r.cands.length > 0 && r.cands[0].code && !meState.picked[r.m.id]) {
      meState.picked[r.m.id] = r.cands[0].code;
    }
  });
  meRenderModal();
}

function meClearPicked() {
  meState.picked = {};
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
    if (typeof matAddEan === 'function') {
      const res = matAddEan(id, code);
      if (!res || !res.ok) { skipped++; return; }
    } else {
      m.barcode = code;
      m.updatedAt = now;
    }
    used.set(code, id);
    saved++;
  });
  if (saved && typeof saveState === 'function') saveState();
  matEanBatchClose();
  if (typeof render === 'function') render();
  if (typeof showToast === 'function') {
    const msg = saved
      ? (typeof t === 'function' ? t('mean.applied', { saved, skip: skipped ? t('mean.skippedSuffix', { n: skipped }) : '' }) : `✓ ${saved} EAN${saved === 1 ? '' : 's'} übernommen${skipped ? ` · ${skipped} übersprungen` : ''}`)
      : (typeof t === 'function' ? t('mean.noneApplied') : 'Keine EANs übernommen (bereits vergeben oder ungültig)');
    showToast(msg);
  }
}

function meFormatMeta(m) {
  if (typeof maintItemMeta === 'function') return maintItemMeta(m);
  if (!m) return '';
  const it = typeof matInvItem === 'function' ? matInvItem(m) : null;
  const parts = [];
  const artNo = typeof matFormatArticleNo === 'function' ? matFormatArticleNo(m) : '–';
  if (artNo && artNo !== '–') parts.push(`#${artNo}`);
  if (m.brand) parts.push(String(m.brand).trim());
  if (it && Number(it.currentGrams) > 0 && typeof invFmtStock === 'function') parts.push(invFmtStock(it));
  return parts.join(' · ');
}

function meManualSourceMaterials() {
  if (meState.showAllMissing) {
    return matEanMissing();
  }
  return meState.rows
    .filter(r => r && r.m && (!Array.isArray(r.cands) || r.cands.length === 0) && !r.m.barcode)
    .map(r => r.m);
}

function meFilteredManualMaterials(list) {
  const q = String(meState.manualSearch || '').trim().toLowerCase();
  if (!q) return list;
  return list.filter(m => {
    const meta = meFormatMeta(m).toLowerCase();
    const name = String(m.name || '').toLowerCase();
    return name.includes(q) || meta.includes(q);
  });
}

function meManualRowHtml(m) {
  if (!m || !m.id) return '';
  const id = String(m.id);
  const escId = invEsc(id);
  const meta = meFormatMeta(m);
  const curVal = String(meState.manualInputs[id] || '');
  const err = String(meState.manualErrors[id] || '');
  const saving = !!meState.manualSaving[id];
  const bodyHtml = `
      <div class="flex items-center gap-1.5">
        <input id="meManualInput-${escId}" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off"
          value="${invEsc(curVal)}"
          placeholder="${typeof t === 'function' ? t('mat.eanPh') : 'EAN-8 / EAN-13'}"
          oninput="meSetManualInput('${escId}', this.value)"
          onkeydown="if(event.key==='Enter'){event.preventDefault();meSaveManualEan('${escId}');}"
          ${saving ? 'disabled' : ''}
          class="min-w-0 flex-1 bg-zinc-900 border ${err ? 'border-rose-500/60' : 'border-border'} rounded-lg px-2.5 py-1.5 text-xs font-mono text-white placeholder-zinc-500 outline-none focus:border-cyan-500 disabled:opacity-50" />
        <button type="button" onclick="meSaveManualEan('${escId}')" ${saving ? 'disabled' : ''}
          class="shrink-0 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-950 text-[11px] font-semibold transition">${saving ? '…' : 'Speichern'}</button>
        <button type="button" onclick="matEanOpen('${escId}')" title="Artikel bearbeiten"
          class="shrink-0 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold transition">✎</button>
      </div>`;
  if (typeof maintManualCardHtml === 'function') {
    return maintManualCardHtml({ rowId: `meManualRow-${id}`, name: m.name || '', meta, err, errId: `meManualErr-${id}`, bodyHtml });
  }
  return `<div id="meManualRow-${escId}" class="rounded-xl bg-zinc-950/70 border ${err ? 'border-rose-500/50' : 'border-border'} p-2.5 space-y-1.5">${bodyHtml}</div>`;
}

function meSetManualInput(matId, rawVal) {
  if (!matId) return;
  const cleaned = String(rawVal || '').replace(/\D/g, '');
  meState.manualInputs[matId] = cleaned;
  const inp = document.getElementById(`meManualInput-${matId}`);
  if (inp && inp.value !== cleaned) inp.value = cleaned;
  if (meState.manualErrors[matId]) {
    delete meState.manualErrors[matId];
    const errEl = document.getElementById(`meManualErr-${matId}`);
    if (errEl) { errEl.textContent = ''; errEl.classList.add('hidden'); }
    const rowEl = document.getElementById(`meManualRow-${matId}`);
    if (rowEl) { rowEl.classList.remove('border-rose-500/50'); rowEl.classList.add('border-border'); }
    if (inp) { inp.classList.remove('border-rose-500/60'); inp.classList.add('border-border'); }
  }
}

function meRefreshManualList() {
  const source = meManualSourceMaterials();
  const filtered = meFilteredManualMaterials(source);
  const html = filtered.map(meManualRowHtml).join('');
  if (typeof maintUpdateManualListDom === 'function') {
    maintUpdateManualListDom('meManual', source.length, filtered.length, !!meState.manualSearch.trim(), html);
    return;
  }
  const listEl = document.getElementById('meManualList');
  if (listEl) listEl.innerHTML = html;
}

function meSetManualSearch(val) {
  meState.manualSearch = String(val || '');
  meRefreshManualList();
}

function meToggleShowAllMissing() {
  meState.showAllMissing = !meState.showAllMissing;
  meRenderModal();
}

function meSetRowError(matId, msg) {
  meState.manualErrors[matId] = msg;
  const errEl = document.getElementById(`meManualErr-${matId}`);
  const rowEl = document.getElementById(`meManualRow-${matId}`);
  const inp = document.getElementById(`meManualInput-${matId}`);
  if (errEl) { errEl.textContent = msg; errEl.classList.remove('hidden'); }
  if (rowEl) { rowEl.classList.remove('border-border'); rowEl.classList.add('border-rose-500/50'); }
  if (inp) { inp.classList.remove('border-border'); inp.classList.add('border-rose-500/60'); }
}

async function meSaveManualEan(matId) {
  if (!matId || meState.manualSaving[matId]) return;
  const m = typeof matById === 'function' ? matById(matId) : null;
  if (!m) return;
  const inp = document.getElementById(`meManualInput-${matId}`);
  const raw = String(inp ? inp.value : (meState.manualInputs[matId] || '')).trim();
  if (!raw) {
    meSetRowError(matId, 'Bitte eine EAN eingeben.');
    if (inp) inp.focus();
    return;
  }
  if (!/^\d+$/.test(raw)) {
    meSetRowError(matId, 'Bitte nur Ziffern eingeben.');
    if (inp) inp.focus();
    return;
  }
  const code = typeof matEanClean === 'function' ? matEanClean(raw) : raw.replace(/\D/g, '');
  if (typeof matEanValid === 'function' && !matEanValid(code)) {
    meSetRowError(matId, 'Ungültige EAN (Länge 8/12/13/14 oder Prüfziffer stimmt nicht).');
    if (inp) inp.focus();
    return;
  }
  const owner = typeof matFindBarcodeOwner === 'function'
    ? matFindBarcodeOwner(code, matId)
    : (typeof matByBarcode === 'function' ? matByBarcode(code) : null);
  if (owner && owner.id !== matId) {
    meSetRowError(matId, `EAN gehört bereits zu „${owner.name}“.`);
    if (inp) inp.focus();
    return;
  }

  meState.manualSaving[matId] = true;
  meRenderModal();

  try {
    let added = false;
    if (typeof matAddEan === 'function') {
      const res = matAddEan(matId, code);
      if (!res || !res.ok) {
        delete meState.manualSaving[matId];
        meSetRowError(matId, (res && res.reason) || 'EAN konnte nicht gespeichert werden.');
        meRenderModal();
        return;
      }
      added = true;
    } else {
      m.barcode = code;
      m.updatedAt = new Date().toISOString();
      added = true;
    }

    if (typeof saveState === 'function') saveState();

    let syncQueued = false;
    if (typeof matMirrorSaveSingle === 'function' && typeof matMirrorEnabled === 'function' && matMirrorEnabled()) {
      const syncRes = await matMirrorSaveSingle(m, { mode: 'update' });
      if (syncRes && (syncRes.hardError || syncRes.isUniqueViolation)) {
        if (added && typeof matRemoveEan === 'function') matRemoveEan(matId, code);
        else m.barcode = null;
        if (typeof saveState === 'function') saveState();
        delete meState.manualSaving[matId];
        const msg = syncRes.userMessage || (typeof matMirrorFormat23505Message === 'function'
          ? matMirrorFormat23505Message(syncRes, m)
          : `Speichern in Supabase blockiert: ${syncRes.details || syncRes.error || 'Fehler'}`);
        meState.manualErrors[matId] = msg;
        meRenderModal();
        if (typeof showToast === 'function') showToast(msg);
        return;
      }
      if (syncRes && syncRes.queued) syncQueued = true;
    }

    delete meState.manualSaving[matId];
    delete meState.manualInputs[matId];
    delete meState.manualErrors[matId];
    delete meState.picked[matId];
    meState.rows = meState.rows.filter(r => !(r && r.m && r.m.id === matId));
    meState.manualSaved = (meState.manualSaved || 0) + 1;

    if (typeof render === 'function') render();
    meRenderModal();
    if (typeof showToast === 'function') {
      showToast(syncQueued
        ? `✓ EAN ${code} lokal gespeichert (Ausstehend)`
        : `✓ EAN ${code} für „${m.name}“ gespeichert`);
    }
  } catch (err) {
    delete meState.manualSaving[matId];
    meState.manualErrors[matId] = 'Speichern fehlgeschlagen – bitte erneut versuchen.';
    meRenderModal();
  }
}

function meRenderModal() {
  const missingTotal = matEanMissing().length;
  const pickCount = Object.keys(meState.picked).length;
  const withHits = meState.rows.filter(r => r.cands.length > 0);
  const noHitsRows = meState.rows.filter(r => !r.cands.length && r.m && !r.m.barcode);
  const noHitsCount = noHitsRows.length;
  const manualSource = meManualSourceMaterials();
  const manualFiltered = meFilteredManualMaterials(manualSource);
  const showManualSection = missingTotal > 0 && (meState.showAllMissing || noHitsCount > 0 || (!meState.busy && meState.rows.length > 0 && !withHits.length) || (!meState.busy && !meState.rows.length));

  const cardsHtml = withHits.map(({ m, cands }) => {
    const cur = meState.picked[m.id] || '';
    const topLabel = typeof t === 'function' ? t('mean.topMatch') : 'Top-Treffer';
    const chips = cands.map((c, idx) => {
      const active = cur === c.code;
      const meta = [c.brands, c.qty, `EAN ${c.code}`].filter(Boolean).join(' · ');
      const topBadge = idx === 0
        ? `<span class="shrink-0 px-1.5 py-0.5 rounded-md text-[9px] font-semibold bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">${invEsc(topLabel)}</span>`
        : '';
      return `
        <button type="button" onclick="mePick('${invEsc(m.id)}','${invEsc(c.code)}')"
          class="w-full text-left rounded-xl border px-2.5 py-2 transition ${
            active ? 'bg-cyan-500/15 border-cyan-500/50 text-white' : 'bg-zinc-950/70 border-border text-zinc-300 hover:border-zinc-700'
          }">
          <div class="flex items-center justify-between gap-2">
            <div class="text-xs font-medium truncate">${active ? '✓ ' : ''}${invEsc(c.name)}</div>
            ${topBadge}
          </div>
          <div class="text-[10px] ${active ? 'text-cyan-300' : 'text-zinc-500'} truncate">${invEsc(meta)}</div>
        </button>`;
    }).join('');
    return `
      <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-white truncate">${invEsc(m.name)}</div>
        <div class="space-y-1">${chips}</div>
      </div>`;
  }).join('');

  const manualListHtml = manualFiltered.length
    ? manualFiltered.map(meManualRowHtml).join('')
    : `<p class="text-[11px] text-zinc-500 text-center py-3">${manualSource.length ? 'Keine Artikel passend zum Filter gefunden.' : 'Keine offenen Artikel in dieser Ansicht.'}</p>`;

  const manualSectionHtml = showManualSection ? maintRenderManualSection({
    idPrefix: 'meManual',
    title: meState.showAllMissing ? 'Alle Artikel ohne EAN' : 'Nicht gefunden / Manuell nachtragen',
    countText: meState.manualSearch.trim() ? `${manualFiltered.length} / ${manualSource.length}` : String(manualSource.length),
    toggleLabel: missingTotal > 0 ? (meState.showAllMissing ? (noHitsCount ? `Nur Batch ohne Treffer (${noHitsCount})` : 'Nur Batch-Ergebnis') : `Alle ohne EAN (${missingTotal})`) : '',
    toggleOnclick: missingTotal > 0 ? 'meToggleShowAllMissing()' : '',
    searchValue: meState.manualSearch || '',
    searchOninput: 'meSetManualSearch(this.value)',
    listHtml: manualListHtml
  }) : '';

  const showAllToggleInline = !showManualSection && missingTotal > 0 && !meState.busy
    ? `<div class="flex justify-end"><button type="button" onclick="meToggleShowAllMissing()" class="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 transition">Alle ${missingTotal} Artikel ohne EAN manuell anzeigen</button></div>`
    : '';

  const statusLine = meState.busy
    ? (typeof t === 'function' ? t('mean.progress', { done: meState.done, total: meState.total }) : `Suche läuft: ${meState.done} / ${meState.total} Artikel geprüft …`)
    : (missingTotal === 0
        ? (typeof t === 'function' ? t('mean.allHaveEan') : 'Alle Rohwaren haben bereits eine EAN.')
        : (meState.total > 0
            ? (typeof t === 'function' ? t('mean.hitsSummary', { hits: withHits.length, none: noHitsCount ? t('mean.noHitsSuffix', { n: noHitsCount }) : '', more: missingTotal > meState.total ? t('mean.moreSuffix', { n: missingTotal }) : '' }) : `${withHits.length} Artikel mit Treffern${noHitsCount ? ` · ${noHitsCount} ohne Treffer` : ''}${missingTotal > meState.total ? ` (${missingTotal} insgesamt ohne EAN)` : ''}`)
            : `${missingTotal} Artikel ohne EAN`));

  const savedHint = meState.manualSaved > 0
    ? `<span class="text-emerald-300 font-semibold">· ${meState.manualSaved} manuell gespeichert</span>`
    : '';

  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-white inline-flex items-center gap-2">${uiIcon('tag', 'w-4 h-4 text-cyan-400')}<span>Fehlende EANs suchen</span></h3>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('mean.batchSub', { limit: ME_BATCH_LIMIT }) : `Vorschläge von Open Food / Beauty / Products Facts (max. ${ME_BATCH_LIMIT} Artikel je Durchlauf). Nur passende Produkte antippen und übernehmen.`}</p>
        </div>
        <button type="button" onclick="matEanBatchClose()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${meState.err ? `<div class="text-[11px] text-cyan-300">${invEsc(meState.err)}</div>` : ''}
      <div class="flex items-center justify-between gap-2 flex-wrap text-[11px] text-zinc-400">
        <span>${invEsc(statusLine)} ${savedHint}</span>
        ${!meState.busy && missingTotal > 0 && !meState.total ? `<button type="button" onclick="meRunSearch()" class="text-cyan-400 hover:text-cyan-300 font-semibold">Batch starten</button>` : ''}
      </div>
      ${!meState.busy && withHits.length ? `
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-white">Treffer</span>
            <span class="text-[10px] text-zinc-400">${withHits.length} Artikel</span>
          </div>
          <div class="flex gap-2">
            <button type="button" onclick="mePickFirstAll()" class="flex-1 py-1.5 px-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold transition">${typeof t === 'function' ? t('mean.pickFirstAll') : 'Ersten Treffer für alle wählen'}</button>
            <button type="button" onclick="meClearPicked()" ${!pickCount ? 'disabled' : ''} class="py-1.5 px-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-semibold transition">${typeof t === 'function' ? t('mean.clearPicked') : 'Auswahl leeren'}</button>
          </div>
          <div class="space-y-2 max-h-[34vh] overflow-y-auto overscroll-contain pr-0.5">
            ${cardsHtml}
          </div>
        </div>` : (!meState.busy && meState.rows.length > 0 && !withHits.length ? `<div class="rounded-xl bg-zinc-900/70 border border-border px-3 py-2 text-[11px] text-zinc-400">${typeof t === 'function' ? t('mean.noHitsEmpty') : 'Keine passenden EAN-Treffer gefunden.'}</div>` : '')}
      ${showAllToggleInline}
      ${manualSectionHtml}
      <div class="flex gap-2 pt-0.5">
        ${meState.busy
          ? `<button type="button" onclick="matEanBatchClose()" class="w-full py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-xs font-semibold">${typeof t === 'function' ? t('mean.cancel') : 'Abbrechen'}</button>`
          : (pickCount > 0
              ? `<button type="button" onclick="meApplyPicked()" class="flex-1 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs">${typeof t === 'function' ? t('mean.applyPicked', { n: pickCount }) : `✓ ${pickCount} EAN${pickCount === 1 ? '' : 's'} übernehmen`}</button>`
              : `<button type="button" onclick="matEanBatchClose()" class="flex-1 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 font-semibold text-xs">Schließen</button>`)}
      </div>
    </div>`);
}

// =====================================================================
// BL-16: Neuanlage von Artikeln im Materialstamm per EAN-Scan
// Nutzt Open Food Facts API v2 + Foto/OCR-Fallback (invExtractNutritionFromFile)
// und persistiert 1:n in state.materialEans.
// =====================================================================

function matNormalizePackSize(p, fallbackUnit = 'g') {
  const prod = p || {};
  const rawQty = Number(String(prod.product_quantity ?? '').replace(',', '.'));
  const rawUnit = String(prod.product_quantity_unit || '').trim().toLowerCase();
  const convert = (val, u) => {
    if (!(val > 0) || !Number.isFinite(val)) return null;
    if (u === 'kg') return { packSize: Math.round(val * 1000), unit: 'g' };
    if (u === 'g') return { packSize: Math.round(val), unit: 'g' };
    if (u === 'mg') return { packSize: Math.max(1, Math.round(val / 1000)), unit: 'g' };
    if (u === 'l' || u === 'lt' || u === 'liter') return { packSize: Math.round(val * 1000), unit: 'ml' };
    if (u === 'dl') return { packSize: Math.round(val * 100), unit: 'ml' };
    if (u === 'cl') return { packSize: Math.round(val * 10), unit: 'ml' };
    if (u === 'ml') return { packSize: Math.round(val), unit: 'ml' };
    return null;
  };
  const direct = convert(rawQty, rawUnit);
  if (direct) return direct;
  const qtyStr = String(prod.quantity || '').toLowerCase();
  const m = qtyStr.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|mg|ml|cl|dl|l)\b/);
  if (m) {
    const parsed = convert(parseFloat(m[1].replace(',', '.')), m[2]);
    if (parsed) return parsed;
  }
  return {
    packSize: rawQty > 0 && Number.isFinite(rawQty) ? Math.round(rawQty) : 0,
    unit: fallbackUnit === 'ml' ? 'ml' : 'g'
  };
}

function matMapOffProductToDraft(hit, ean) {
  const h = hit || {};
  const p = h.product || {};
  const n = p.nutriments || {};
  const num = k => (n[k] === '' || n[k] === null || n[k] === undefined ? NaN : Number(String(n[k]).replace(',', '.')));
  const pr = num('proteins_100g'), ca = num('carbohydrates_100g'), fa = num('fat_100g');
  let kcal = num('energy-kcal_100g');
  if (!(kcal >= 0)) kcal = num('energy-kcal');
  if (!(kcal >= 0)) {
    const kj = num('energy-kj_100g');
    kcal = kj >= 0 ? kj / 4.184 : num('energy_100g') / 4.184;
  }
  if (!(kcal >= 0) && (pr > 0 || ca > 0 || fa > 0)) {
    kcal = (pr || 0) * 4 + (ca || 0) * 4 + (fa || 0) * 9;
  }
  const san = typeof matSanitizePer100 === 'function'
    ? matSanitizePer100({ kcal100: kcal >= 0 ? kcal : 0, p100: pr, c100: ca, f100: fa })
    : { kcal100: Math.max(0, Math.round(kcal || 0)), p100: Math.max(0, Number(pr) || 0), c100: Math.max(0, Number(ca) || 0), f100: Math.max(0, Number(fa) || 0) };
  const nonFood = !!(h.src && h.src.kind === 'nonfood');
  const name = String(p.product_name_de || p.product_name || p.generic_name || '').trim();
  const brand = String(p.brands || '').split(',')[0].trim();
  const guessed = name && typeof matGuessBrandAndBase === 'function' ? matGuessBrandAndBase(name) : { brand: '', baseName: '' };
  const baseName = guessed.baseName && guessed.baseName !== name ? guessed.baseName : '';
  const unitInfo = !nonFood && typeof detectScannedProductUnitInfo === 'function' ? detectScannedProductUnitInfo(p) : null;
  const packInfo = matNormalizePackSize(p, unitInfo ? unitInfo.unit : 'g');
  const unit = unitInfo ? unitInfo.unit : packInfo.unit;
  const hasNutrFields = Object.keys(n).some(k => /_100g$/.test(k) && n[k] !== '' && n[k] !== null && n[k] !== undefined);
  const hasNutrition = !nonFood && (hasNutrFields || san.kcal100 > 0 || san.p100 > 0 || san.c100 > 0 || san.f100 > 0);
  const cleanEan = typeof matEanClean === 'function' ? matEanClean(ean || h.code || p.code) : String(ean || h.code || p.code || '').replace(/\D/g, '');
  return {
    ean: cleanEan,
    name,
    brand: brand || guessed.brand || '',
    baseName,
    nonFood,
    unit: unit === 'ml' ? 'ml' : 'g',
    packSize: packInfo.packSize,
    ...san,
    hasNutrition,
    incomplete: !name || (!nonFood && !hasNutrition),
    source: (h.src && h.src.label) || 'Open Food Facts'
  };
}

function matBuildDraftFromBarcodeHits(found, ean) {
  const cleanEan = typeof matEanClean === 'function' ? matEanClean(ean) : String(ean || '').replace(/\D/g, '');
  const hits = found && Array.isArray(found.hits) ? found.hits : [];
  if (hits.length) {
    const drafts = hits.map(h => matMapOffProductToDraft(h, cleanEan));
    const best = drafts.find(d => !d.incomplete)
      || drafts.find(d => !d.nonFood && d.hasNutrition)
      || drafts.find(d => d.name)
      || drafts[0];
    return { ...best, notFound: false, networkOk: true };
  }
  return {
    ean: cleanEan,
    name: '',
    brand: '',
    baseName: '',
    nonFood: false,
    unit: 'g',
    packSize: 0,
    kcal100: 0,
    p100: 0,
    c100: 0,
    f100: 0,
    hasNutrition: false,
    incomplete: true,
    notFound: true,
    networkOk: !!(found && found.networkOk),
    source: ''
  };
}

function matStartEanCreate() {
  if (typeof openBarcodeModal === 'function') {
    openBarcodeModal('material');
    return;
  }
  matOpenNewFromEanModal(matBuildDraftFromBarcodeHits({ hits: [], networkOk: true }, ''));
}

function matOpenNewFromEanFromScan(found, ean) {
  const cleanEan = typeof matEanClean === 'function' ? matEanClean(ean) : String(ean || '').replace(/\D/g, '');
  if (typeof matByBarcode === 'function') {
    const existing = matByBarcode(cleanEan);
    if (existing) {
      if (typeof closeBarcodeModal === 'function') closeBarcodeModal();
      if (typeof matEanOpen === 'function') matEanOpen(existing.id);
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('mean.alreadyExists', { ean: cleanEan, name: existing.name }) : `✓ EAN ${cleanEan} gehört bereits zu „${existing.name}“`);
      return;
    }
  }
  const draft = matBuildDraftFromBarcodeHits(found, cleanEan);
  if (typeof closeBarcodeModal === 'function') closeBarcodeModal();
  matOpenNewFromEanModal(draft);
}

function matNewFromEanToggleKind() {
  const isNonFood = document.getElementById('matNewKind')?.value === 'nonfood';
  document.getElementById('matNewNutrBox')?.classList.toggle('hidden', isNonFood);
}

function matOpenNewFromEanModal(draft) {
  const d = draft || {};
  const nv = v => (Number(v) > 0 ? String(v).replace('.', ',') : '');
  const inp = 'mt-1 w-full bg-zinc-900 border border-border rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-500';
  let bannerClass = 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200';
  let bannerText = typeof t === 'function' ? t('mean.loadedBanner', { src: d.source || 'Open Food Facts' }) : `✓ Produktdaten aus ${d.source || 'Open Food Facts'} geladen – bitte prüfen und anlegen.`;
  if (d.notFound) {
    bannerClass = 'bg-cyan-500/10 border-cyan-500/35 text-cyan-200';
    bannerText = d.networkOk
      ? (typeof t === 'function' ? t('mean.notFoundBanner') : 'ℹ️ Nicht in Open Food Facts gefunden – Angaben ergänzen oder Nährwerttabelle per Foto/OCR auslesen.')
      : (typeof t === 'function' ? t('mean.offlineBanner') : 'ℹ️ Keine Verbindung zu Open Food Facts – Angaben manuell oder per Foto/OCR der Nährwerttabelle erfassen.');
  } else if (d.incomplete) {
    bannerClass = 'bg-cyan-500/10 border-cyan-500/35 text-cyan-200';
    bannerText = typeof t === 'function' ? t('mean.incompleteBanner', { src: d.source || 'Open Food Facts' }) : `⚠️ ${d.source || 'Open Food Facts'} liefert unvollständige Daten – bitte per Foto/OCR oder manuell ergänzen.`;
  }

  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-white">Artikel per EAN anlegen</h3>
          <p class="text-[11px] text-zinc-400">Neuer Stammsatz inkl. 1:n-Zuordnung in <span class="font-mono text-zinc-300">material_eans</span>.</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="rounded-xl border px-3 py-2 text-[11px] ${bannerClass}">${invEsc(bannerText)}</div>
      <label class="block text-[11px] text-zinc-400">EAN / Barcode
        <input id="matNewEan" type="text" inputmode="numeric" autocomplete="off" value="${invEsc(d.ean || '')}" placeholder="EAN-8 / EAN-13"
          class="${inp} font-mono" />
      </label>
      <label class="block text-[11px] text-zinc-400">Produktname *
        <input id="matNewName" type="text" autocomplete="off" value="${invEsc(d.name || '')}" placeholder="${typeof t === 'function' ? t('mean.namePh') : 'z. B. Haferflocken Kölln'}"
          class="${inp} text-sm" />
      </label>
      <div class="grid grid-cols-2 gap-2">
        <label class="block text-[11px] text-zinc-400">Marke
          <input id="matNewBrand" type="text" autocomplete="off" value="${invEsc(d.brand || '')}" placeholder="${typeof t === 'function' ? t('mean.brandPh') : 'z. B. Kölln'}" class="${inp}" />
        </label>
        <label class="block text-[11px] text-zinc-400">Basis-Artikel (optional)
          <input id="matNewBaseName" type="text" autocomplete="off" value="${invEsc(d.baseName || '')}" placeholder="z. B. Haferflocken" class="${inp}" />
        </label>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <label class="block text-[11px] text-zinc-400">Art
          <select id="matNewKind" onchange="matNewFromEanToggleKind()" class="${inp}">
            <option value="food" ${d.nonFood ? '' : 'selected'}>Lebensmittel</option>
            <option value="nonfood" ${d.nonFood ? 'selected' : ''}>Non-Food</option>
          </select>
        </label>
        <label class="block text-[11px] text-zinc-400">Einheit
          <select id="matNewUnit" class="${inp}">
            <option value="g" ${d.unit === 'ml' ? '' : 'selected'}>g</option>
            <option value="ml" ${d.unit === 'ml' ? 'selected' : ''}>ml</option>
          </select>
        </label>
        <label class="block text-[11px] text-zinc-400">Packung (optional)
          <input id="matNewPack" type="text" inputmode="decimal" value="${d.packSize > 0 ? invEsc(String(d.packSize)) : ''}" placeholder="500" class="${inp}" />
        </label>
      </div>
      <div id="matNewNutrBox" class="rounded-2xl bg-zinc-900/70 border border-border p-3 space-y-2 ${d.nonFood ? 'hidden' : ''}">
        <div class="flex items-center justify-between gap-2">
          <div class="text-[11px] font-semibold text-white">${typeof t === 'function' ? t('mean.macrosHeader') : 'Nährwerte je 100 g / 100 ml'}</div>
          ${typeof invAiNutritionBatch === 'function' ? `<button type="button" onclick="matNewEanAiEstimate()" class="text-[10px] font-semibold text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1">${uiIcon('sparkles', 'w-3 h-3')}<span>${typeof t === 'function' ? t('mean.aiEstimate') : 'KI schätzen'}</span></button>` : ''}
        </div>
        <div class="grid grid-cols-4 gap-1.5">
          <label class="text-[10px] text-zinc-400">kcal
            <input id="matNewKcal" type="text" inputmode="decimal" value="${nv(d.kcal100)}" placeholder="–"
              class="mt-0.5 w-full bg-zinc-950 border border-border rounded-lg px-2 py-1.5 text-xs text-white placeholder-zinc-600 outline-none focus:border-cyan-500" />
          </label>
          <label class="text-[10px] text-zinc-400">Protein
            <input id="matNewP" type="text" inputmode="decimal" value="${nv(d.p100)}" placeholder="–"
              class="mt-0.5 w-full bg-zinc-950 border border-border rounded-lg px-2 py-1.5 text-xs text-white placeholder-zinc-600 outline-none focus:border-cyan-500" />
          </label>
          <label class="text-[10px] text-zinc-400">KH
            <input id="matNewC" type="text" inputmode="decimal" value="${nv(d.c100)}" placeholder="–"
              class="mt-0.5 w-full bg-zinc-950 border border-border rounded-lg px-2 py-1.5 text-xs text-white placeholder-zinc-600 outline-none focus:border-cyan-500" />
          </label>
          <label class="text-[10px] text-zinc-400">Fett
            <input id="matNewF" type="text" inputmode="decimal" value="${nv(d.f100)}" placeholder="–"
              class="mt-0.5 w-full bg-zinc-950 border border-border rounded-lg px-2 py-1.5 text-xs text-white placeholder-zinc-600 outline-none focus:border-cyan-500" />
          </label>
        </div>
        ${typeof emberCaptureRenderBar === 'function' ? emberCaptureRenderBar({
          key: 'mat_ean_ocr',
          allowPdf: false,
          compact: true,
          ariaLabel: typeof t === 'function' ? t('mean.ocrAria') : 'Nährwerttabelle per Kamera, Galerie oder Datei erfassen',
          onFiles: (files, ev) => matNewEanScanNutrition(ev)
        }) : `<div class="grid grid-cols-2 gap-1.5">
          <label class="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 text-[11px] font-semibold cursor-pointer transition text-center">
            ${uiIcon('camera')}<span>${typeof t === 'function' ? t('mean.ocrCam') : 'Nährwerttabelle (OCR)'}</span>
            <input type="file" accept="image/*" capture="environment" class="hidden" onchange="matNewEanScanNutrition(event)">
          </label>
          <label class="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold cursor-pointer transition text-center">
            ${uiIcon('image')}<span>${typeof t === 'function' ? t('mean.ocrGallery') : 'Foto wählen'}</span>
            <input type="file" accept="image/*" class="hidden" onchange="matNewEanScanNutrition(event)">
          </label>
        </div>`}
        <div id="matNewOcrStatus" class="text-[10px] text-zinc-400 min-h-[1rem]"></div>
      </div>
      <div id="matNewSaveErr" class="text-[11px] text-rose-300 min-h-[1rem]"></div>
      <div class="flex gap-2">
        <button type="button" onclick="closeModal(); matStartEanCreate()" class="py-2.5 px-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-xs font-semibold">${typeof t === 'function' ? t('mean.rescan') : '↻ Neu scannen'}</button>
        <button type="button" onclick="matNewFromEanSave()" class="flex-1 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs">${typeof t === 'function' ? t('mean.createInMaster') : '✓ Im Materialstamm anlegen'}</button>
      </div>
    </div>`);
}

async function matNewEanScanNutrition(ev) {
  const file = ev && ev.target && ev.target.files && ev.target.files[0];
  if (ev && ev.target) ev.target.value = '';
  if (!file) return;
  const setStatus = html => { const el = document.getElementById('matNewOcrStatus'); if (el) el.innerHTML = html; };
  if (typeof invExtractNutritionFromFile !== 'function') {
    setStatus(`<span class="text-rose-400">${typeof t === 'function' ? t('mean.ocrNotLoaded') : 'Nährwert-OCR ist nicht geladen.'}</span>`);
    return;
  }
  try {
    const res = await invExtractNutritionFromFile(file, stage => {
      setStatus(stage === 'preparing' ? `<span class="text-zinc-300">${typeof t === 'function' ? t('mean.ocrPrep') : 'Foto wird vorbereitet …'}</span>` : `<span class="text-zinc-300">${typeof t === 'function' ? t('mean.ocrReading') : 'Nährwerttabelle wird per Gemini OCR ausgelesen …'}</span>`);
    });
    if (!res.ok) {
      setStatus(res.reason === 'missing_key'
        ? `<span class="text-rose-400">${typeof t === 'function' ? t('mean.ocrNoKey') : 'Gemini API-Key fehlt (im Bon-Scan hinterlegen).'}</span>`
        : `<span class="text-cyan-400">${typeof t === 'function' ? t('mean.ocrNone') : 'Keine Nährwerttabelle erkannt – bitte näher heran oder manuell eintragen.'}</span>`);
      return;
    }
    const fmt = v => (Number(v) > 0 ? String(invRound(Number(v), 1)).replace('.', ',') : '0');
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    set('matNewKcal', String(Math.round(Number(res.kcal100) || 0)));
    set('matNewP', fmt(res.p100));
    set('matNewC', fmt(res.c100));
    set('matNewF', fmt(res.f100));
    const nameEl = document.getElementById('matNewName');
    if (nameEl && !nameEl.value.trim() && res.productName) nameEl.value = res.productName;
    const unitEl = document.getElementById('matNewUnit');
    if (unitEl && res.unit === 'ml') unitEl.value = 'ml';
    const packEl = document.getElementById('matNewPack');
    if (packEl && !packEl.value.trim() && res.packSize > 0) packEl.value = String(res.packSize);
    setStatus(`<span class="text-emerald-300">${typeof t === 'function' ? t('mean.ocrDone') : '✓ Nährwerte per OCR übernommen – bitte kurz prüfen.'}</span>`);
  } catch (err) {
    setStatus(`<span class="text-rose-400">${invEsc(err && err.message ? err.message : 'OCR fehlgeschlagen')}</span>`);
  }
}

async function matNewEanAiEstimate() {
  const name = String(document.getElementById('matNewName')?.value || '').trim();
  const setStatus = html => { const el = document.getElementById('matNewOcrStatus'); if (el) el.innerHTML = html; };
  if (!name) { setStatus(`<span class="text-cyan-300">${typeof t === 'function' ? t('mean.needName') : 'Bitte zuerst einen Produktnamen eingeben.'}</span>`); return; }
  if (typeof invAiNutritionBatch !== 'function') return;
  setStatus(`<span class="text-zinc-300">${typeof t === 'function' ? t('mean.aiBusy') : '✨ Nährwerte werden per KI geschätzt …'}</span>`);
  try {
    const res = await invAiNutritionBatch([name]);
    const r = res && res[name];
    if (!r || !(Number(r.kcal100) > 0)) {
      setStatus(`<span class="text-cyan-400">${typeof t === 'function' ? t('mean.aiNone') : 'Keine KI-Schätzung gefunden – bitte manuell oder per OCR erfassen.'}</span>`);
      return;
    }
    const fmt = v => String(invRound(Number(v) || 0, 1)).replace('.', ',');
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    set('matNewKcal', String(Math.round(Number(r.kcal100) || 0)));
    set('matNewP', fmt(r.p100));
    set('matNewC', fmt(r.c100));
    set('matNewF', fmt(r.f100));
    setStatus(`<span class="text-cyan-300">${typeof t === 'function' ? t('mean.aiDone') : '✨ Nährwerte per KI geschätzt – bitte prüfen.'}</span>`);
  } catch (err) {
    setStatus(`<span class="text-rose-400">${typeof t === 'function' ? t('mean.aiFailed') : 'KI-Schätzung fehlgeschlagen.'}</span>`);
  }
}

async function matNewFromEanSave() {
  const val = id => String(document.getElementById(id)?.value || '').trim();
  const num = id => {
    const v = parseFloat(val(id).replace(',', '.'));
    return Number.isFinite(v) && v >= 0 ? v : 0;
  };
  const errEl = document.getElementById('matNewSaveErr');
  const fail = msg => {
    if (errEl) errEl.textContent = msg;
    if (typeof showToast === 'function') showToast(msg);
    return null;
  };

  const ean = typeof matEanClean === 'function' ? matEanClean(val('matNewEan')) : val('matNewEan').replace(/\D/g, '');
  if (!ean || (typeof matEanValid === 'function' && !matEanValid(ean))) {
    return fail(typeof t === 'function' ? t('mean.invalidEan') : 'Bitte eine gültige EAN-8 oder EAN-13 (Prüfziffer) eingeben.');
  }
  const existing = typeof matByBarcode === 'function' ? matByBarcode(ean) : null;
  if (existing) {
    return fail(typeof t === 'function' ? t('mean.eanTaken', { name: existing.name }) : `Diese EAN gehört bereits zu „${existing.name}“.`);
  }
  const name = val('matNewName');
  if (!name) return fail(typeof t === 'function' ? t('mean.needName') : 'Bitte einen Produktnamen eingeben.');
  const clash = typeof matNameClash === 'function' ? matNameClash(name) : null;
  if (clash) {
    return fail(typeof t === 'function' ? t('mean.nameClash', { name: clash.name }) : `„${clash.name}“ existiert bereits im Materialstamm – bitte Marke ergänzen oder dort die EAN hinzufügen.`);
  }

  const nonFood = val('matNewKind') === 'nonfood';
  const unit = val('matNewUnit') === 'ml' ? 'ml' : 'g';
  const packSize = Math.round(num('matNewPack'));
  const p100 = num('matNewP'), c100 = num('matNewC'), f100 = num('matNewF');
  let kcal100 = Math.round(num('matNewKcal'));
  if (!nonFood && kcal100 === 0 && (p100 > 0 || c100 > 0 || f100 > 0)) {
    kcal100 = Math.round(p100 * 4 + c100 * 4 + f100 * 9);
  }
  const macrosPerYield = !nonFood && (kcal100 > 0 || p100 > 0 || c100 > 0 || f100 > 0)
    ? matMacros({ kcal100, p100, c100, f100 })
    : { kcal: 0, protein: 0, carbs: 0, fat: 0 };

  const key = matSlug(name);
  const mirrorOn = typeof matMirrorEnabled === 'function' && matMirrorEnabled() && typeof matMirrorSaveSingle === 'function';
  const newId = mirrorOn && typeof matOutboxNewUuid === 'function' ? matOutboxNewUuid() : matUuid('material:' + key);
  const m = matCreate({
    id: newId,
    ...(mirrorOn ? { articleNo: null, _awaitingServerArticleNo: true } : {}),
    key,
    name,
    brand: val('matNewBrand') || null,
    baseName: val('matNewBaseName') || null,
    materialType: 'RAW',
    baseUnit: unit,
    yieldQuantity: 100,
    macrosPerYield,
    barcode: ean,
    nonFood,
    ...(packSize > 0 ? { unitSize: packSize } : {})
  });
  if (typeof matAddEan === 'function') matAddEan(m.id, ean);
  let syncQueued = false;
  if (mirrorOn) {
    const syncRes = await matMirrorSaveSingle(m, { mode: 'insert' });
    if (syncRes && syncRes.hardError) {
      state.materialEans = (state.materialEans || []).filter(e => !(e && e.materialId === m.id));
      state.materials = (state.materials || []).filter(x => !(x && x.id === m.id));
      if (typeof saveState === 'function') saveState();
      return fail(syncRes.userMessage || syncRes.details || syncRes.error || 'Speichern in Supabase blockiert');
    }
    if (syncRes && syncRes.queued) syncQueued = true;
  }
  if (typeof saveState === 'function') saveState();
  if (typeof closeModal === 'function') closeModal();
  if (typeof render === 'function') render();
  if (typeof matDirRefresh === 'function') matDirRefresh();
  if (typeof showToast === 'function') {
    if (syncQueued) showToast(`✓ „${m.name}“ lokal angelegt (Ausstehend · EAN ${ean})`);
    else showToast(`✓ „${m.name}“ (${typeof matFormatArticleNo === 'function' ? matFormatArticleNo(m) : '–'}) angelegt (EAN ${ean})`);
  }
  return m;
}
