// =====================================================================
// Inventur & Bestandsaufnahme je Artikel (mit Materialbeleg & Stash-Sync)
// Wird nach waste-ledger.js geladen. Nutzt postMaterialDocument, invDocs,
// invMove, invEnsureState, invRound, invEsc, invEur, invFmtGrams,
// invNormUnit, flSession, flRest, wlStockAccountForItem, saveState, render.
// =====================================================================

const INV_COUNT_SUMMARY_ACCOUNTS = new Set(['1000', '1100', '1300', '1400', '4300', '4400', '4500', '4600', '4700']);

function invCountEnsureState(obj) {
  const target = obj || (typeof state !== 'undefined' ? state : null);
  if (!target || typeof target !== 'object') return [];
  if (!Array.isArray(target.inventoryCounts)) target.inventoryCounts = [];
  return target.inventoryCounts;
}

function invCountId() {
  if (typeof matUuid4 === 'function') return 'ic_' + matUuid4();
  return 'ic_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

// Kollisionssichere Inventurbelegnummer: INV-YYYYMMDD-XXXX
function invCountNextDocNo(dateStr) {
  const list = invCountEnsureState();
  const dStr = String(dateStr || (typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10)));
  const prefix = 'INV-' + dStr.replace(/-/g, '') + '-';
  const used = new Set();
  let max = 0;
  list.forEach(c => {
    const no = String(c && c.docNo || '');
    if (!no) return;
    used.add(no);
    if (no.startsWith(prefix)) max = Math.max(max, parseInt(no.slice(prefix.length), 10) || 0);
  });
  if (typeof invDocs === 'function') {
    invDocs().forEach(d => {
      const ref = String(d && d.referenceId || '');
      if (ref.startsWith('INV-')) {
        used.add(ref);
        if (ref.startsWith(prefix)) max = Math.max(max, parseInt(ref.slice(prefix.length), 10) || 0);
      }
    });
  }
  let seq = max + 1;
  let candidate = prefix + String(seq).padStart(4, '0');
  while (used.has(candidate)) {
    seq++;
    candidate = prefix + String(seq).padStart(4, '0');
  }
  return candidate;
}

function invCountFindById(id) {
  return invCountEnsureState().find(c => c && c.id === id) || null;
}

function invCountFindOpen(foodId) {
  const key = String(foodId || '');
  if (!key) return null;
  return invCountEnsureState().find(c => c && c.foodId === key && c.status === 'open') || null;
}

function invCountParseDecimal(raw) {
  const s = String(raw == null ? '' : raw).trim().replace(/\s+/g, '').replace(',', '.');
  if (!s) return { valid: false, value: null, error: typeof t === 'function' ? t('iv.errEmpty') : 'Bitte einen gezählten Ist-Bestand eingeben.' };
  if (!/^-?\d+(\.\d+)?$/.test(s)) return { valid: false, value: null, error: typeof t === 'function' ? t('iv.errInvalidNum') : 'Ungültige Zahl. Bitte Dezimalzahl >= 0 eingeben.' };
  const num = Number(s);
  if (!Number.isFinite(num)) return { valid: false, value: null, error: typeof t === 'function' ? t('iv.errBadVal') : 'Ungültiger Zahlenwert.' };
  if (num < 0) return { valid: false, value: null, error: typeof t === 'function' ? t('iv.errNeg') : 'Der Ist-Bestand darf nicht negativ sein.' };
  return { valid: true, value: invRound(num, 1), error: '' };
}

function invCountValuationInfo(it, mat) {
  const grams = Math.max(0, Number(it && it.currentGrams) || 0);
  const val = Math.max(0, Number(it && it.totalValue) || 0);
  const avg = Number(it && it.avgPricePer100g) || 0;
  if (avg > 0) return { avgPer100: avg, source: 'avg', label: 'Ø-Preis' };
  if (grams > 0 && val > 0) return { avgPer100: invRound((val / grams) * 100, 4), source: 'avg', label: 'Ø-Preis (Lagerwert)' };
  const est = mat && Number(mat.estPricePer100) > 0 ? Number(mat.estPricePer100) : 0;
  if (est > 0) return { avgPer100: est, source: 'est', label: typeof t === 'function' ? t('iv.estLabel') : '≈ Näherungspreis' };
  return { avgPer100: 0, source: 'none', label: 'Unbewertet' };
}

function invCountStockAccount(it) {
  if (typeof wlStockAccountForItem === 'function') {
    const acc = String(wlStockAccountForItem(it) || '').trim();
    if (acc && !INV_COUNT_SUMMARY_ACCOUNTS.has(acc)) return acc;
  }
  if (it && it.inventoryAccount && !INV_COUNT_SUMMARY_ACCOUNTS.has(String(it.inventoryAccount).trim())) {
    return String(it.inventoryAccount).trim();
  }
  return '1410';
}

function invCountCostCenter(it) {
  if (typeof wlResolveCostObject === 'function') {
    const co = wlResolveCostObject('1100');
    if (co && co.code) return String(co.code);
  }
  return '1100';
}

// Startet oder setzt eine offene Inventur für einen Artikel fort (idempotent: keine offenen Duplikate)
function invCountStart(foodId, opts = {}) {
  if (typeof invEnabled === 'function' && !invEnabled()) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('iv.invDisabled') : 'Warenwirtschaft ist deaktiviert.');
    return null;
  }
  if (typeof invEnsureState === 'function') invEnsureState();
  invCountEnsureState();

  let key = String(foodId || '').trim();
  let it = key && state.inventory ? state.inventory[key] : null;
  let mat = (!it && opts.materialId && typeof matById === 'function') ? matById(opts.materialId) : null;
  if (!it && mat && mat.invKey && state.inventory && state.inventory[mat.invKey]) {
    key = mat.invKey;
    it = state.inventory[key];
  }
  if (!it && !mat) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('iv.notFound') : 'Artikel nicht gefunden.');
    return null;
  }
  if (!key) key = (mat && (mat.invKey || (typeof invSlug === 'function' ? invSlug(mat.name) : mat.id))) || '';
  if (!mat && typeof matForInvKey === 'function' && it) {
    mat = matForInvKey(key, it.name, it.unit);
  }

  // Prüfe, ob bereits ein offener Inventurvorgang existiert
  const existing = invCountFindOpen(key);
  if (existing) {
    const currentSoll = invRound(Math.max(0, Number(it && it.currentGrams) || 0), 1);
    existing.sollGrams = currentSoll;
    const valInfo = invCountValuationInfo(it, mat);
    existing.avgPricePer100g = valInfo.avgPer100;
    existing.valuationSource = valInfo.source;
    existing.updatedAt = new Date().toISOString();
    if (typeof saveState === 'function') saveState();
    invCountOpenModal(existing.id, true);
    return existing;
  }

  const today = typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();
  const unit = typeof invNormUnit === 'function'
    ? invNormUnit((it && it.unit) || (mat && mat.baseUnit) || 'g')
    : (((it && it.unit) === 'ml' || (mat && mat.baseUnit) === 'ml') ? 'ml' : 'g');
  const sollGrams = invRound(Math.max(0, Number(it && it.currentGrams) || 0), 1);
  const valInfo = invCountValuationInfo(it, mat);
  const catObj = it && typeof invItemCategory === 'function' && typeof invCategoryById === 'function'
    ? invCategoryById(invItemCategory(it))
    : null;

  const entry = {
    id: invCountId(),
    docNo: invCountNextDocNo(today),
    foodId: key,
    materialId: mat ? mat.id : null,
    foodName: (it && it.name) || (mat && mat.name) || key,
    unit,
    category: catObj ? catObj.label : (it && it.category) || '',
    status: 'open',
    sollGrams,
    istGrams: sollGrams,
    diffGrams: 0,
    avgPricePer100g: valInfo.avgPer100,
    diffValue: 0,
    valuationSource: valInfo.source,
    materialDocId: null,
    finDocId: null,
    finStatus: null,
    finNote: '',
    stockAccount: invCountStockAccount(it || { nonFood: !!(mat && mat.nonFood) }),
    costCenter: invCountCostCenter(it),
    note: '',
    createdAt: nowIso,
    updatedAt: nowIso,
    postedAt: null,
    postingDate: today
  };

  state.inventoryCounts.unshift(entry);
  if (typeof saveState === 'function') saveState();
  invCountOpenModal(entry.id, false);
  return entry;
}

function invCountOpenModal(countId, resumed = false) {
  const entry = invCountFindById(countId);
  if (!entry || typeof openModal !== 'function') return;
  const it = (state.inventory && state.inventory[entry.foodId]) || null;
  const mat = entry.materialId && typeof matById === 'function' ? matById(entry.materialId) : null;
  const u = entry.unit || 'g';
  const isDisc = typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(u);
  const refUnit = isDisc ? u : `100 ${u}`;
  const valInfo = invCountValuationInfo(it, mat);
  const avgDisplay = valInfo.avgPer100 > 0
    ? `${invEur(isDisc ? (valInfo.avgPer100 / 100) : valInfo.avgPer100)} / ${refUnit} (${valInfo.label})`
    : (typeof t === 'function' ? t('iv.unvalued') : 'Unbewertet (kein Ø-Preis hinterlegt)');
  const istInitial = entry.istGrams != null ? String(entry.istGrams).replace('.', ',') : String(entry.sollGrams).replace('.', ',');
  const isOpen = entry.status === 'open';
  const finActive = typeof flSession === 'function' && !!flSession();

  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/35 text-sky-300 text-[10px] font-mono font-semibold">${invEsc(entry.docNo)}</span>
            <span class="px-2 py-0.5 rounded-md ${isOpen ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300' : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'} border text-[10px] font-semibold">${isOpen ? (resumed ? 'Offen · fortgesetzt' : 'Offen') : 'Gebucht'}</span>
          </div>
          <h3 class="text-base font-semibold text-white mt-1 truncate">Inventurerfassung: ${invEsc(entry.foodName)}</h3>
          <p class="text-[11px] text-zinc-400 truncate">
            ID: <span class="font-mono">${invEsc(entry.foodId)}</span>${mat && mat.barcode ? ` · EAN ${invEsc(mat.barcode)}` : ''}${entry.category ? ` · ${invEsc(entry.category)}` : ''}
          </p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="${typeof t === 'function' ? t('iv.closeAria') : 'Schließen'}" class="text-zinc-400 hover:text-white px-2 py-1 shrink-0">✕</button>
      </div>

      ${resumed ? `<div class="rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-3 py-2 text-[11px] text-cyan-200">${typeof t === 'function' ? t('iv.resumedBanner', { docNo: invEsc(entry.docNo) }) : `Für diesen Artikel lag bereits eine offene Inventur (<b>${invEsc(entry.docNo)}</b>) vor – sie wurde geladen, um Duplikate zu vermeiden.`}</div>` : ''}

      <div class="grid grid-cols-2 gap-2">
        <div class="rounded-xl bg-zinc-900 border border-border p-2.5">
          <div class="text-[10px] text-zinc-500 uppercase tracking-wide">Sollbestand (Buch)</div>
          <div class="text-sm font-bold text-white mt-0.5">${invFmtGrams(entry.sollGrams, u)}</div>
        </div>
        <div class="rounded-xl bg-zinc-900 border border-border p-2.5">
          <div class="text-[10px] text-zinc-500 uppercase tracking-wide">Bewertungsansatz</div>
          <div class="text-xs font-semibold text-zinc-200 mt-0.5">${avgDisplay}</div>
        </div>
      </div>

      <div class="space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <label for="invCountIstInput" class="text-[11px] font-medium text-zinc-300">${typeof t === 'function' ? t('iv.countedLabel', { unit: invEsc(u) }) : `Gezählter Ist-Bestand (${invEsc(u)})`}</label>
          <div class="flex items-center gap-2 text-[11px]">
            <button type="button" onclick="invCountSetQuick('${invEsc(entry.id)}', ${entry.sollGrams})" class="text-sky-300 hover:text-sky-200 underline">${typeof t === 'function' ? t('iv.takeSoll') : 'Soll übernehmen'}</button>
            <button type="button" onclick="invCountSetQuick('${invEsc(entry.id)}', 0)" class="text-zinc-400 hover:text-white underline">${typeof t === 'function' ? t('iv.setZero') : 'Auf 0'}</button>
          </div>
        </div>
        <input id="invCountIstInput" type="text" inputmode="decimal" value="${invEsc(istInitial)}"
          oninput="invCountPreview('${invEsc(entry.id)}')"
          ${isOpen ? '' : 'disabled'}
          class="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 text-base font-semibold text-white focus:outline-none focus:border-cyan-500" />
        <div id="invCountError" class="hidden text-[11px] text-rose-400 font-medium"></div>
      </div>

      ${valInfo.source === 'none' ? `
      <div class="space-y-1">
        <label for="invCountManualPrice" class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('iv.manualPriceLabel', { unit: invEsc(refUnit) }) : `Optionaler Preisansatz je ${invEsc(refUnit)} (€) für Mehrbestand`}</label>
        <input id="invCountManualPrice" type="text" inputmode="decimal" placeholder="leer = unbewertet (0,00 €)"
          oninput="invCountPreview('${invEsc(entry.id)}')"
          ${isOpen ? '' : 'disabled'}
          class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
      </div>` : ''}

      <div id="invCountPreviewBox" class="rounded-xl bg-zinc-900/90 border border-border p-3 space-y-1.5"></div>

      <label class="block text-[10px] text-zinc-400">${typeof t === 'function' ? t('iv.noteLabel') : 'Bemerkung / Zählhinweis (optional)'}
        <input id="invCountNoteInput" type="text" value="${invEsc(entry.note || '')}" placeholder="${typeof t === 'function' ? t('iv.notePh') : 'z. B. Geöffnet, Restmenge gewogen …'}"
          ${isOpen ? '' : 'disabled'}
          class="mt-0.5 w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
      </label>

      <div class="text-[10px] text-zinc-500 flex flex-wrap items-center justify-between gap-1">
        <span>Stash-Konto: <b class="text-zinc-300">${invEsc(entry.stockAccount)}</b> ↔ <b class="text-zinc-300">4900</b></span>
        <span>${finActive ? (typeof t === 'function' ? t('iv.stashOn') : '● Stash-Sync aktiv') : (typeof t === 'function' ? t('iv.stashOff') : '○ Offline / Stash nicht angemeldet (lokale Buchung)')}</span>
      </div>

      ${isOpen ? `
      <div class="flex flex-col gap-2 pt-1">
        <button id="invCountCommitBtn" type="button" onclick="invCountCommit('${invEsc(entry.id)}')"
          class="w-full py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-950 font-semibold text-xs transition">
          ${typeof t === 'function' ? t('iv.finishBtn') : 'Inventur abschließen &amp; buchen'}
        </button>
        <div class="flex items-center justify-between gap-2">
          <button type="button" onclick="invCountCancel('${invEsc(entry.id)}')" class="text-[11px] text-rose-400 hover:text-rose-300 underline">${typeof t === 'function' ? t('iv.cancelBtn') : 'Vorgang abbrechen'}</button>
          <button type="button" onclick="closeModal()" class="text-[11px] text-zinc-400 hover:text-white">${typeof t === 'function' ? t('iv.resumeLater') : 'Später fortsetzen'}</button>
        </div>
      </div>` : ''}
    </div>
  `);
  invCountPreview(entry.id);
  if (isOpen) {
    setTimeout(() => {
      const inp = document.getElementById('invCountIstInput');
      if (inp) {
        if (typeof inp.focus === 'function') inp.focus();
        if (typeof inp.select === 'function') inp.select();
      }
    }, 30);
  }
}

function invCountSetQuick(countId, val) {
  const inp = document.getElementById('invCountIstInput');
  if (!inp) return;
  inp.value = String(val).replace('.', ',');
  invCountPreview(countId);
}

function invCountCalcPreview(entry, istVal, manualPriceRaw = '') {
  const it = (state.inventory && state.inventory[entry.foodId]) || null;
  const mat = entry.materialId && typeof matById === 'function' ? matById(entry.materialId) : null;
  const soll = Number(entry.sollGrams) || 0;
  const diff = invRound(istVal - soll, 1);
  const valInfo = invCountValuationInfo(it, mat);
  const isDisc = typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(entry.unit);
  let avgPer100 = valInfo.avgPer100;
  let valSource = valInfo.source;

  if (valSource === 'none' && diff > 0 && manualPriceRaw) {
    const mp = invCountParseDecimal(manualPriceRaw);
    if (mp.valid && mp.value > 0) {
      avgPer100 = isDisc ? invRound(mp.value * 100, 4) : mp.value;
      valSource = 'manual';
    }
  }

  let diffValue = 0;
  if (Math.abs(diff) > 0.04 && avgPer100 > 0) {
    if (diff < 0 && it && istVal <= 0.04 && Number(it.totalValue) > 0) {
      diffValue = -invRound(Number(it.totalValue), 2);
    } else {
      diffValue = invRound((diff / 100) * avgPer100, 2);
    }
  }
  return { soll, ist: istVal, diff, avgPer100, valSource, diffValue };
}

function invCountPreview(countId) {
  const entry = invCountFindById(countId);
  const box = document.getElementById('invCountPreviewBox');
  const errEl = document.getElementById('invCountError');
  const btn = document.getElementById('invCountCommitBtn');
  const inp = document.getElementById('invCountIstInput');
  if (!entry || !box || !inp) return;

  const parsed = invCountParseDecimal(inp.value);
  if (!parsed.valid) {
    if (errEl) { errEl.textContent = parsed.error; errEl.classList.remove('hidden'); }
    if (btn) btn.disabled = true;
    box.innerHTML = `<div class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('iv.enterValid') : 'Gültigen Ist-Bestand eingeben, um Differenz und Bewertung zu berechnen.'}</div>`;
    return;
  }
  if (errEl) { errEl.textContent = ''; errEl.classList.add('hidden'); }
  if (btn) btn.disabled = false;

  const manualRaw = document.getElementById('invCountManualPrice')?.value || '';
  const calc = invCountCalcPreview(entry, parsed.value, manualRaw);
  const u = entry.unit || 'g';
  const diffCls = calc.diff > 0.04 ? 'text-emerald-400' : (calc.diff < -0.04 ? 'text-rose-400' : 'text-sky-300');
  const diffLabel = calc.diff > 0.04
    ? `+${invFmtGrams(calc.diff, u)} (Mehrbestand)`
    : (calc.diff < -0.04 ? (typeof t === 'function' ? t('iv.diffMinus', { qty: invFmtGrams(Math.abs(calc.diff), u) }) : `−${invFmtGrams(Math.abs(calc.diff), u)} (Minderbestand)`) : (typeof t === 'function' ? t('iv.diffZero', { unit: u }) : `0 ${u} (Bestand bestätigt)`));
  const valLabel = calc.valSource === 'none'
    ? (Math.abs(calc.diff) > 0.04 ? 'Unbewertet (0,00 €)' : '0,00 €')
    : `${calc.diffValue > 0 ? '+' : (calc.diffValue < 0 ? '−' : '')}${invEur(Math.abs(calc.diffValue))}${calc.valSource === 'est' ? ' (≈)' : ''}`;
  const bookingHint = Math.abs(calc.diff) > 0.04
    ? (typeof t === 'function' ? t('iv.createsDoc', { docNo: invEsc(entry.docNo) }) : `Erzeugt Materialbeleg <span class="text-sky-300 font-semibold">INV_ADJUSTMENT</span> mit Referenz <span class="font-mono text-zinc-300">${invEsc(entry.docNo)}</span>.`)
    : (typeof t === 'function' ? t('iv.noChangeDoc') : `Keine Bestandsänderung nötig – Inventur wird mit Null-Differenz als bestätigt protokolliert.`);

  box.innerHTML = `
    <div class="flex items-center justify-between gap-2 text-xs">
      <span class="text-zinc-400">${typeof t === 'function' ? t('iv.diffHeader') : 'Inventurdifferenz (Ist − Soll)'}</span>
      <span class="font-bold ${diffCls}">${diffLabel}</span>
    </div>
    <div class="flex items-center justify-between gap-2 text-xs">
      <span class="text-zinc-400">Bewertete Differenz</span>
      <span class="font-bold ${calc.diffValue > 0 ? 'text-emerald-300' : (calc.diffValue < 0 ? 'text-rose-300' : 'text-zinc-300')}">${valLabel}</span>
    </div>
    <div class="pt-1.5 border-t border-zinc-800 text-[10px] text-zinc-400">${bookingHint}</div>
  `;
}

function invCountCommit(countId) {
  const entry = invCountFindById(countId);
  if (!entry) return;
  if (entry.status !== 'open') {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('iv.alreadyDone', { docNo: entry.docNo }) : `Inventur ${entry.docNo} ist bereits abgeschlossen.`);
    return;
  }
  const inp = document.getElementById('invCountIstInput');
  const parsed = invCountParseDecimal(inp ? inp.value : entry.istGrams);
  if (!parsed.valid) {
    if (typeof showToast === 'function') showToast(parsed.error);
    return;
  }

  const manualRaw = document.getElementById('invCountManualPrice')?.value || '';
  const note = String(document.getElementById('invCountNoteInput')?.value || '').trim();
  const calc = invCountCalcPreview(entry, parsed.value, manualRaw);
  const it = (state.inventory && state.inventory[entry.foodId]) || null;
  const nowIso = new Date().toISOString();
  const diff = calc.diff;

  let matDocId = null;
  let bookedDiffValue = 0;

  if (Math.abs(diff) > 0.04) {
    if (typeof postMaterialDocument !== 'function') {
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('iv.engineMissing') : 'Buchungs-Engine (belege.js) nicht verfügbar.');
      return;
    }
    const itemPayload = {
      foodId: entry.foodId,
      foodName: (it && it.name) || entry.foodName,
      unit: (it && it.unit) || entry.unit,
      quantityGrams: diff
    };
    if (diff > 0 && calc.avgPer100 > 0 && calc.valSource !== 'avg') {
      itemPayload.totalValue = invRound((diff / 100) * calc.avgPer100, 4);
    }
    const dirLabel = diff > 0 ? 'Mehrbestand' : 'Minderbestand';
    const res = postMaterialDocument({
      movementType: 'INV_ADJUSTMENT',
      postingDate: entry.postingDate,
      referenceId: entry.docNo,
      referenceLabel: `Inventur ${entry.docNo}: ${itemPayload.foodName} (${dirLabel})`,
      usage: 'INVENTORY_COUNT',
      items: [itemPayload],
      strictStock: diff < 0,
      save: false
    });
    if (!res || !res.ok || !res.doc) {
      const errMsg = (res && res.errors && res.errors[0]) || 'Buchung fehlgeschlagen';
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('iv.notPosted', { err: errMsg }) : `Inventur nicht gebucht: ${errMsg}`);
      return;
    }
    matDocId = res.doc.docId;
    const line = res.doc.items && res.doc.items[0];
    bookedDiffValue = line ? invRound(Number(line.totalValue) || 0, 2) : calc.diffValue;
    if (typeof invMove === 'function') {
      invMove('adjust', entry.foodId, line ? line.quantityGrams : diff, line ? line.totalValue : bookedDiffValue, `Inventur ${entry.docNo}`);
    }
  }

  // Bei neu angelegtem Artikel (vorher kein inventory-Eintrag) Materialstamm verknüpfen
  if (entry.materialId && typeof matById === 'function') {
    const m = matById(entry.materialId);
    if (m && !m.invKey && state.inventory && state.inventory[entry.foodId]) {
      m.invKey = entry.foodId;
      m.updatedAt = nowIso;
    }
  }

  entry.istGrams = parsed.value;
  entry.diffGrams = diff;
  entry.avgPricePer100g = calc.avgPer100;
  entry.valuationSource = calc.valSource;
  entry.diffValue = bookedDiffValue;
  entry.materialDocId = matDocId;
  entry.note = note;
  entry.status = 'posted';
  entry.postedAt = nowIso;
  entry.updatedAt = nowIso;

  const absVal = Math.abs(bookedDiffValue);
  if (absVal >= 0.01) {
    entry.finStatus = (typeof flSession === 'function' && flSession()) ? 'pending' : 'pending';
  } else {
    entry.finStatus = 'skipped';
  }

  if (typeof saveState === 'function') saveState();
  if (typeof closeModal === 'function') closeModal();
  if (typeof render === 'function') render();

  const u = entry.unit || 'g';
  const summary = Math.abs(diff) > 0.04
    ? `✓ Inventur ${entry.docNo} gebucht (${diff > 0 ? '+' : '−'}${invFmtGrams(Math.abs(diff), u)}${matDocId ? ' · ' + matDocId : ''})`
    : (typeof t === 'function' ? t('iv.confirmedZero', { docNo: entry.docNo, unit: u }) : `✓ Inventur ${entry.docNo} bestätigt (0 ${u} Differenz)`);
  if (typeof showToast === 'function') showToast(summary);

  if (absVal >= 0.01 && typeof flSession === 'function' && flSession()) {
    invCountSyncStash(entry).catch(() => {});
  }
}

function invCountCancel(countId) {
  const entry = invCountFindById(countId);
  if (!entry || entry.status !== 'open') {
    if (typeof closeModal === 'function') closeModal();
    return;
  }
  entry.status = 'cancelled';
  entry.updatedAt = new Date().toISOString();
  if (typeof saveState === 'function') saveState();
  if (typeof closeModal === 'function') closeModal();
  if (typeof render === 'function') render();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('iv.cancelledToast', { docNo: entry.docNo }) : `Inventur ${entry.docNo} abgebrochen (keine Bestandsänderung).`);
}

// Stash-Finanzbuchung für Inventurdifferenz (niemals Sammelkonten 1000/1100/1300/1400/4300-4700; nutzt 4900 & Unterkonto)
async function invCountSyncStash(entry) {
  if (!entry || entry.status !== 'posted' || entry.finDocId) return false;
  if (typeof flSession !== 'function' || !flSession() || typeof flRest !== 'function') return false;
  const val = invRound(Number(entry.diffValue) || 0, 2);
  const amount = Math.abs(val);
  if (amount < 0.01) { entry.finStatus = 'skipped'; return false; }

  const it = (state.inventory && state.inventory[entry.foodId]) || null;
  let stkAcc = invCountStockAccount(it || { inventoryAccount: entry.stockAccount });
  if (INV_COUNT_SUMMARY_ACCOUNTS.has(stkAcc)) stkAcc = '1410';
  const cc = entry.costCenter || '1100';
  const dirText = val < 0 ? 'Inventurverlust' : 'Inventurzuschreibung';
  const desc = `${dirText} ${entry.docNo}: ${entry.foodName} (Soll ${entry.sollGrams} / Ist ${entry.istGrams} ${entry.unit}) [KST ${cc}]${entry.materialDocId ? ' · ' + entry.materialDocId : ''}`;

  // Minderbestand (val < 0): Soll 4900 (+amount) / Haben Bestandskonto (-amount)
  // Mehrbestand  (val > 0): Soll Bestandskonto (+amount) / Haben 4900 (-amount)
  const items = val < 0
    ? [
        { account_id: '4900', amount, description: desc },
        { account_id: stkAcc, amount: -amount, description: desc }
      ]
    : [
        { account_id: stkAcc, amount, description: desc },
        { account_id: '4900', amount: -amount, description: desc }
      ];

  const rawHash = 'ember_inv:' + entry.docNo;
  let docId = null;
  try {
    docId = await flRest('rpc/fin_post_document', {
      method: 'POST',
      body: {
        p_doc_date: entry.postingDate,
        p_posting_date: entry.postingDate,
        p_merchant_id: null,
        p_total_amount: amount,
        p_status: 'cleared',
        p_source: 'ember_inventory_count',
        p_raw_hash: rawHash,
        p_ember_receipt_id: null,
        p_items: items
      }
    });
    entry.finDocId = typeof docId === 'string' ? docId : String(docId);
    entry.finStatus = 'synced';
    entry.finNote = '';
    entry.stockAccount = stkAcc;
    entry.updatedAt = new Date().toISOString();
    if (typeof saveState === 'function') saveState();
    if (typeof render === 'function') render();
    return true;
  } catch (e) {
    if (e && e.code === '23505') {
      const found = await flRest(`fin_documents?select=id&raw_hash=eq.${encodeURIComponent(rawHash)}&limit=1`).catch(() => []);
      entry.finDocId = found && found[0] ? String(found[0].id) : 'vorhanden';
      entry.finStatus = 'synced';
      entry.finNote = '';
      if (typeof saveState === 'function') saveState();
      if (typeof render === 'function') render();
      return true;
    }
    entry.finStatus = 'error';
    entry.finNote = (e && e.message) ? String(e.message) : 'Stash-Sync fehlgeschlagen';
    entry.updatedAt = new Date().toISOString();
    if (typeof saveState === 'function') saveState();
    if (typeof render === 'function') render();
    return false;
  }
}

async function invCountRetryStash(countId) {
  const entry = invCountFindById(countId);
  if (!entry) return;
  if (typeof flSession !== 'function' || !flSession()) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('iv.loginFirst') : 'Bitte zuerst im Finanz-Export an Stash anmelden.');
    return;
  }
  const ok = await invCountSyncStash(entry);
  if (typeof showToast === 'function') {
    showToast(ok ? (typeof t === 'function' ? t('iv.stashPosted', { docNo: entry.docNo }) : `✓ Inventur ${entry.docNo} in Stash gebucht.`) : (typeof t === 'function' ? t('iv.stashFailed', { err: entry.finNote || t('common.error') }) : `Stash-Buchung fehlgeschlagen: ${entry.finNote || 'Unbekannter Fehler'}`));
  }
}

function invCountOnDocReversed(origDoc, revDoc) {
  if (!origDoc || origDoc.movementType !== 'INV_ADJUSTMENT') return;
  const list = invCountEnsureState();
  const entry = list.find(c => c && (c.materialDocId === origDoc.docId || c.docNo === origDoc.referenceId));
  if (!entry || entry.status === 'reversed') return;
  entry.status = 'reversed';
  entry.reversedByDocId = revDoc ? revDoc.docId : null;
  entry.updatedAt = new Date().toISOString();
  if (entry.finDocId && typeof flSession === 'function' && flSession() && typeof flRest === 'function') {
    flRest('rpc/fin_reverse_document', { method: 'POST', body: { p_doc_id: entry.finDocId } })
      .then(() => { entry.finStatus = 'reversed'; if (typeof saveState === 'function') saveState(); })
      .catch(() => { entry.finNote = typeof t === 'function' ? t('iv.revCheckManual') : 'Materialbeleg storniert – Stash-Beleg ggf. manuell prüfen.'; if (typeof saveState === 'function') saveState(); });
  }
}

function invCountItemCardHtml(it) {
  if (!it || (typeof invEnabled === 'function' && !invEnabled())) return '';
  const list = invCountEnsureState().filter(c => c && c.foodId === it.foodId && c.status !== 'cancelled');
  const open = list.find(c => c.status === 'open');
  const history = list.filter(c => c.status !== 'open').slice(0, 6);
  if (!open && !history.length) return '';

  const openHtml = open ? `
    <div class="rounded-xl bg-cyan-500/10 border border-cyan-500/35 p-2.5 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="text-xs font-semibold text-cyan-300">Offene Inventur: ${invEsc(open.docNo)}</div>
        <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('iv.startedMeta', { date: invEsc(open.postingDate), qty: invFmtGrams(open.sollGrams, open.unit) }) : `Gestartet ${invEsc(open.postingDate)} · Soll ${invFmtGrams(open.sollGrams, open.unit)}`}</div>
      </div>
      <button type="button" onclick="invCountOpenModal('${invEsc(open.id)}', true)" class="shrink-0 px-2.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-semibold">Fortsetzen</button>
    </div>` : '';

  const rowsHtml = history.map(c => {
    const diff = Number(c.diffGrams) || 0;
    const val = Number(c.diffValue) || 0;
    const diffTxt = Math.abs(diff) > 0.04
      ? `${diff > 0 ? '+' : '−'}${invFmtGrams(Math.abs(diff), c.unit)}`
      : (typeof t === 'function' ? t('iv.zeroConfirmed', { unit: c.unit }) : ('0 ' + c.unit + ' (bestätigt)'));
    const valTxt = Math.abs(val) >= 0.01 ? `${val > 0 ? '+' : '−'}${invEur(Math.abs(val))}` : '0,00 €';
    const stashBtn = c.status === 'posted' && Math.abs(val) >= 0.01 && !c.finDocId
      ? `<button type="button" onclick="invCountRetryStash('${invEsc(c.id)}')" class="text-[10px] text-sky-300 underline ml-1">Stash nachbuchen</button>`
      : (c.finDocId ? `<span class="text-[10px] text-emerald-400">· Stash ✓</span>` : '');
    return `
      <div class="flex items-start justify-between gap-2 py-1.5 border-t border-zinc-800 text-[11px] ${c.status === 'reversed' ? 'opacity-60' : ''}">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="font-mono text-[10px] text-sky-300">${invEsc(c.docNo)}</span>
            ${c.materialDocId ? `<button type="button" onclick="invDocGoto('${invEsc(c.materialDocId)}')" class="text-[10px] text-zinc-400 underline">${invEsc(c.materialDocId)}</button>` : ''}
            ${c.status === 'reversed' ? '<span class="text-[10px] text-sky-300">storniert</span>' : ''}
            ${stashBtn}
          </div>
          <div class="text-[10px] text-zinc-500 truncate">${invEsc(c.postingDate)} · Soll ${invFmtGrams(c.sollGrams, c.unit)} → Ist ${invFmtGrams(c.istGrams, c.unit)}${c.note ? ' · ' + invEsc(c.note) : ''}</div>
        </div>
        <div class="text-right shrink-0">
          <div class="font-semibold ${diff > 0.04 ? 'text-emerald-300' : (diff < -0.04 ? 'text-rose-300' : 'text-zinc-300')}">${diffTxt}</div>
          <div class="text-[10px] text-zinc-500">${valTxt}</div>
        </div>
      </div>`;
  }).join('');

  return `
    <section class="rounded-2xl bg-card border border-border p-3 space-y-2">
      <div class="text-xs font-semibold text-white">Inventuren (${history.length}${open ? ' + 1 offen' : ''})</div>
      ${openHtml}
      ${rowsHtml ? `<div>${rowsHtml}</div>` : ''}
    </section>`;
}
