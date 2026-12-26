// =====================================================================
// Rohware → Rezept: Bestehenden Artikelstammsatz per KI in ein Rezept
// mit nachvollziehbaren Zutaten & Mengenvorschlägen umwandeln.
// =====================================================================

const MTR_SCHEMA = {
  type: 'object',
  properties: {
    recipeName: { type: 'string' },
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          grams: { type: 'number' },
          unit: { type: 'string', enum: ['g', 'ml'] },
          reason: { type: 'string' },
          kcal100: { type: 'number' },
          p100: { type: 'number' },
          c100: { type: 'number' },
          f100: { type: 'number' }
        },
        required: ['name', 'grams', 'unit', 'reason', 'kcal100', 'p100', 'c100', 'f100']
      }
    }
  },
  required: ['recipeName', 'ingredients']
};

let mtrState = null;

function mtrApiKey() {
  const keyName = typeof GEMINI_KEY_STORAGE === 'string' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key';
  return (localStorage.getItem(keyName) || '').trim();
}

function mtrFindExistingRaw(name) {
  const clean = String(name || '').trim();
  if (!clean || typeof matSlug !== 'function') return null;
  const slug = matSlug(clean);
  if (!slug) return null;
  const raw = (state.materials || []).filter(m => m.materialType === 'RAW');
  return raw.find(m => matSlug(m.name) === slug)
    || raw.find(m => (m.aliases || []).includes(slug))
    || null;
}

function mtrNewRow(overrides = {}) {
  return {
    name: '',
    grams: 50,
    unit: 'g',
    reason: '',
    kcal100: 0,
    p100: 0,
    c100: 0,
    f100: 0,
    ...overrides
  };
}

function mtrOpen(materialId) {
  if (typeof matEnsureState === 'function') matEnsureState();
  const m = typeof matById === 'function' ? matById(materialId) : null;
  if (!m || m.materialType !== 'RAW') return;
  if (mtrState && mtrState.abortCtrl) {
    try { mtrState.abortCtrl.abort(); } catch (e) {}
  }
  const it = typeof matInvItem === 'function' ? matInvItem(m) : null;
  const hasStock = !!(it && Number(it.currentGrams) > 0);
  const hasKey = !!mtrApiKey();
  mtrState = {
    matId: m.id,
    sourceName: m.name,
    sourceMacros: typeof matHasMacros === 'function' && matHasMacros(m) ? m.macrosPerYield : null,
    hint: '',
    loading: hasKey,
    error: hasKey ? '' : (typeof t === 'function' ? t('mtr.noKeyHint') : 'Kein Gemini API-Key hinterlegt – Zutaten können manuell ergänzt werden.'),
    recipeName: m.name,
    ingredients: hasKey ? [] : [mtrNewRow()],
    removeOld: !hasStock,
    hasStock,
    stockLabel: hasStock && typeof invFmtStock === 'function' ? invFmtStock(it) : '',
    abortCtrl: null
  };
  mtrRenderModal();
  if (hasKey) mtrRunAi();
}

function mtrClose() {
  if (mtrState && mtrState.abortCtrl) {
    try { mtrState.abortCtrl.abort(); } catch (e) {}
  }
  mtrState = null;
  if (typeof closeModal === 'function') closeModal();
}

async function mtrRunAi() {
  if (!mtrState) return;
  const apiKey = mtrApiKey();
  if (!apiKey) {
    mtrState.loading = false;
    mtrState.error = typeof t === 'function' ? t('mtr.needKey') : 'Bitte zuerst einen Gemini API-Key in den Einstellungen hinterlegen.';
    mtrRenderModal();
    return;
  }
  if (typeof invCallGemini !== 'function') {
    mtrState.loading = false;
    mtrState.error = typeof t === 'function' ? t('mtr.aiUnavailable') : 'KI-Modul nicht verfügbar.';
    mtrRenderModal();
    return;
  }
  if (mtrState.abortCtrl) {
    try { mtrState.abortCtrl.abort(); } catch (e) {}
  }
  const ctrl = new AbortController();
  mtrState.abortCtrl = ctrl;
  mtrState.loading = true;
  mtrState.error = '';
  mtrRenderModal();

  const x = mtrState.sourceMacros;
  const macrosNote = x && Number(x.kcal) > 0
    ? `Bekannte Nährwerte des bisherigen Stammsatzes (je 100 g/ml): ${Math.round(x.kcal)} kcal, P ${x.protein || 0} g, KH ${x.carbs || 0} g, F ${x.fat || 0} g.`
    : '';
  const hintLine = String(mtrState.hint || '').trim()
    ? `Zusätzlicher Hinweis des Nutzers: "${String(mtrState.hint).trim()}"`
    : '';

  const prompt = [
    'Zerlege den folgenden Artikelstammsatz einer deutschen Ernährungs- und Küchen-App in ein Rezept für 1 Portion mit einzelnen Grundzutaten.',
    `Artikelname: "${mtrState.sourceName}"`,
    hintLine,
    macrosNote,
    '',
    'Regeln:',
    '- "recipeName": natürlicher, klarer deutscher Rezeptname (z. B. "Brötchen mit Käse und Butter").',
    '- "ingredients": Liste der einzelnen Grundzutaten.',
    '- Verwende gebräuchliche, einfache deutsche Lebensmittelnamen (z. B. "Weizenbrötchen", "Butter", "Schnittkäse (Gouda)").',
    '- "grams": realistische, nachvollziehbare Standard-Portionsmenge in g oder ml für 1 Portion.',
    '- "unit": "g" für feste Zutaten, "ml" für Flüssigkeiten.',
    '- "reason": kurze, nachvollziehbare Begründung der vorgeschlagenen Menge auf Deutsch (z. B. "1 normales Weizenbrötchen", "dünn bestrichen (ca. 1 TL)", "2 Scheiben").',
    '- "kcal100", "p100", "c100", "f100": realistische Nährwerte je 100 g bzw. 100 ml der jeweiligen Zutat.'
  ].filter(Boolean).join('\n');

  try {
    const res = await invCallGemini(apiKey, [{ text: prompt }], MTR_SCHEMA, ctrl.signal, { temperature: 0.2 });
    if (!mtrState || mtrState.abortCtrl !== ctrl) return;
    const recName = String(res && res.recipeName || '').trim();
    if (recName) mtrState.recipeName = recName;
    const list = Array.isArray(res && res.ingredients) ? res.ingredients : [];
    mtrState.ingredients = list
      .filter(it => it && String(it.name || '').trim())
      .map(it => {
        const name = String(it.name).trim();
        const existing = mtrFindExistingRaw(name);
        const exMacros = existing && typeof matHasMacros === 'function' && matHasMacros(existing)
          ? existing.macrosPerYield
          : null;
        return mtrNewRow({
          name: existing ? existing.name : name,
          grams: Math.max(1, Math.round((Number(it.grams) || 0) * 10) / 10),
          unit: it.unit === 'ml' ? 'ml' : 'g',
          reason: String(it.reason || '').trim(),
          kcal100: exMacros ? Math.round((Number(exMacros.kcal) || 0) * 10) / 10 : Math.max(0, Math.round((Number(it.kcal100) || 0) * 10) / 10),
          p100: exMacros ? Math.round((Number(exMacros.protein) || 0) * 10) / 10 : Math.max(0, Math.round((Number(it.p100) || 0) * 10) / 10),
          c100: exMacros ? Math.round((Number(exMacros.carbs) || 0) * 10) / 10 : Math.max(0, Math.round((Number(it.c100) || 0) * 10) / 10),
          f100: exMacros ? Math.round((Number(exMacros.fat) || 0) * 10) / 10 : Math.max(0, Math.round((Number(it.f100) || 0) * 10) / 10)
        });
      });
    if (!mtrState.ingredients.length) {
      mtrState.ingredients = [mtrNewRow()];
      mtrState.error = typeof t === 'function' ? t('mtr.noIngFound') : 'Keine Zutaten erkannt – bitte manuell ergänzen.';
    }
  } catch (err) {
    if (err && err.message === '__cancelled__') return;
    if (!mtrState || mtrState.abortCtrl !== ctrl) return;
    mtrState.error = (err && err.message) ? err.message : 'KI-Anfrage fehlgeschlagen.';
    if (!mtrState.ingredients.length) mtrState.ingredients = [mtrNewRow()];
  } finally {
    if (mtrState && mtrState.abortCtrl === ctrl) {
      mtrState.loading = false;
      mtrState.abortCtrl = null;
      mtrRenderModal();
    }
  }
}

function mtrParseNum(val) {
  const n = Number(String(val || '').replace(',', '.'));
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

function mtrSetField(field, val) {
  if (!mtrState) return;
  mtrState[field] = val;
}

function mtrSetIng(idx, field, val) {
  if (!mtrState || !mtrState.ingredients[idx]) return;
  const row = mtrState.ingredients[idx];
  if (field === 'name' || field === 'reason') {
    row[field] = String(val || '');
    if (field === 'name') mtrUpdateSummaryAndBadges();
  } else if (field === 'unit') {
    row.unit = val === 'ml' ? 'ml' : 'g';
  } else {
    row[field] = mtrParseNum(val);
    mtrUpdateSummaryAndBadges();
  }
}

function mtrAddIng() {
  if (!mtrState) return;
  mtrState.ingredients.push(mtrNewRow());
  mtrRenderModal();
}

function mtrRemoveIng(idx) {
  if (!mtrState) return;
  mtrState.ingredients.splice(idx, 1);
  if (!mtrState.ingredients.length) mtrState.ingredients.push(mtrNewRow());
  mtrRenderModal();
}

function mtrCalcTotals() {
  const list = (mtrState && mtrState.ingredients) || [];
  let grams = 0, kcal = 0, p = 0, c = 0, f = 0;
  list.forEach(it => {
    const g = Number(it.grams) || 0;
    if (!String(it.name || '').trim() || g <= 0) return;
    const fac = g / 100;
    grams += g;
    kcal += (Number(it.kcal100) || 0) * fac;
    p += (Number(it.p100) || 0) * fac;
    c += (Number(it.c100) || 0) * fac;
    f += (Number(it.f100) || 0) * fac;
  });
  const r1 = v => Math.round(v * 10) / 10;
  return { grams: r1(grams), kcal: Math.round(kcal), p: r1(p), c: r1(c), f: r1(f) };
}

function mtrSummaryText() {
  const t = mtrCalcTotals();
  return `${t.grams} g/ml · ${t.kcal} kcal · P ${t.p} g · KH ${t.c} g · F ${t.f} g`;
}

function mtrUpdateSummaryAndBadges() {
  const sumEl = document.getElementById('mtrTotalsSummary');
  if (sumEl) sumEl.textContent = mtrSummaryText();
  if (!mtrState) return;
  mtrState.ingredients.forEach((row, idx) => {
    const b = document.getElementById(`mtrMatchBadge_${idx}`);
    if (!b) return;
    const ex = mtrFindExistingRaw(row.name);
    b.innerHTML = ex
      ? `<span class="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[9px] font-semibold">${typeof t === 'function' ? t('mtr.inMaster') : '✓ im Stamm'}</span>`
      : `<span class="px-1.5 py-0.5 rounded bg-zinc-800 border border-border text-zinc-400 text-[9px]">${typeof t === 'function' ? t('mtr.newInMaster') : 'neu im Stamm'}</span>`;
  });
}

function mtrBuildRecipeObject() {
  if (!mtrState) return null;
  const name = String(mtrState.recipeName || '').trim() || mtrState.sourceName || (typeof t === 'function' ? t('mtr.defaultRecipe') : 'Rezept');
  const baseTs = Date.now();
  const items = mtrState.ingredients
    .filter(it => String(it.name || '').trim() && Number(it.grams) > 0)
    .map((it, idx) => ({
      id: `it_${baseTs}_${idx}`,
      type: 'fixed',
      name: String(it.name).trim(),
      grams: Math.round(Number(it.grams) * 10) / 10,
      kcal100: Math.round((Number(it.kcal100) || 0) * 10) / 10,
      p100: Math.round((Number(it.p100) || 0) * 10) / 10,
      c100: Math.round((Number(it.c100) || 0) * 10) / 10,
      f100: Math.round((Number(it.f100) || 0) * 10) / 10
    }));
  if (!items.length) return null;
  return {
    id: 'rec_' + baseTs,
    name,
    items
  };
}

function mtrNormName(name) {
  const clean = String(name || '').trim();
  if (!clean) return '';
  if (typeof matSlug === 'function') return matSlug(clean);
  return clean.toLowerCase().replace(/\s+/g, ' ');
}

function mtrFindExistingRecipe(name) {
  const key = mtrNormName(name);
  if (!key || !Array.isArray(state.recipes)) return null;
  return state.recipes.find(r => r && mtrNormName(r.name) === key) || null;
}

function mtrPurgeOldRaw(oldMatId, newRecId) {
  if (!oldMatId) return false;
  const newRecMatId = newRecId && typeof matUuid === 'function' ? matUuid('material:R-' + newRecId) : '';
  if (newRecMatId && typeof mdRepoint === 'function') {
    [state.logs, state.materialDocuments, state.purchases].forEach(root => mdRepoint(root, oldMatId, newRecMatId));
  }
  const eansToDrop = (state.materialEans || []).filter(e => e && e.materialId === oldMatId);
  eansToDrop.forEach(e => {
    if (e.id && typeof markDeletedId === 'function') markDeletedId(e.id);
  });
  if (Array.isArray(state.materialEans)) {
    state.materialEans = state.materialEans.filter(e => !(e && e.materialId === oldMatId));
  }
  const beforeLen = (state.materials || []).length;
  state.materials = (state.materials || []).filter(m => m.id !== oldMatId);
  const removed = (state.materials || []).length < beforeLen;
  if (typeof markDeletedId === 'function') markDeletedId(oldMatId);
  return removed;
}

async function mtrSave(openInEditor = false) {
  if (!mtrState) return;
  const rec = mtrBuildRecipeObject();
  if (!rec) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('mtr.needOneIng') : '⚠️ Bitte mindestens eine Zutat mit Menge > 0 angeben.');
    return;
  }

  const removeOld = !!(mtrState.removeOld && !mtrState.hasStock);
  const oldMatId = mtrState.matId;
  const existingRec = mtrFindExistingRecipe(rec.name);

  if (openInEditor) {
    const draftRec = existingRec ? { ...existingRec, ...rec, id: existingRec.id } : rec;
    mtrClose();
    if (typeof currentTab !== 'undefined') currentTab = 'food';
    if (typeof foodSubTab !== 'undefined') foodSubTab = 'recipes';
    if (typeof viewingRecipeId !== 'undefined') viewingRecipeId = null;
    if (typeof editingRecipe !== 'undefined') {
      editingRecipe = {
        ...draftRec,
        _isNew: !existingRec,
        ...(removeOld && oldMatId ? { _convertFromMatId: oldMatId } : {})
      };
    }
    if (typeof render === 'function') render();
    if (typeof showToast === 'function') {
      showToast(existingRec
        ? (typeof t === 'function' ? t('mtr.openedUpdate', { name: draftRec.name }) : `✎ Vorhandenes Rezept „${draftRec.name}“ zum Aktualisieren im Editor geöffnet`)
        : (typeof t === 'function' ? t('mtr.openedDraft', { name: draftRec.name }) : `✎ Entwurf „${draftRec.name}“ im Rezept-Editor geöffnet`));
    }
    return;
  }

  const commitSave = async (replaceExisting) => {
    if (removeOld && typeof matBackupState === 'function') {
      try { await matBackupState('pre-to-recipe'); } catch (e) {}
    }

    if (!Array.isArray(state.recipes)) state.recipes = [];
    const prevRecipes = state.recipes.slice();
    const prevMaterials = Array.isArray(state.materials) ? state.materials.slice() : null;
    const prevEans = Array.isArray(state.materialEans) ? state.materialEans.slice() : null;

    let finalRec = rec;
    let actionLabel = 'angelegt';
    if (replaceExisting && existingRec) {
      finalRec = { ...existingRec, ...rec, id: existingRec.id };
      const idx = state.recipes.findIndex(r => r && r.id === existingRec.id);
      if (idx >= 0) state.recipes[idx] = finalRec;
      else state.recipes.push(finalRec);
      actionLabel = 'aktualisiert';
    } else {
      state.recipes.push(finalRec);
    }

    let removedOld = false;
    if (removeOld && oldMatId) {
      removedOld = mtrPurgeOldRaw(oldMatId, finalRec.id);
    }

    const savedOk = typeof saveState === 'function' ? saveState() !== false : true;
    if (!savedOk) {
      state.recipes = prevRecipes;
      if (prevMaterials !== null) state.materials = prevMaterials;
      if (prevEans !== null) state.materialEans = prevEans;
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('mtr.saveFailed') : '⚠️ Speichern fehlgeschlagen – Änderungen wurden verworfen.');
      return;
    }

    mtrClose();
    if (typeof render === 'function') render();
    if (typeof showToast === 'function') {
      const removedNote = removedOld ? ' · Artikelstamm-Eintrag entfernt' : '';
      showToast(typeof t === 'function' ? t('mtr.savedToast', { name: finalRec.name, action: actionLabel, count: finalRec.items.length, note: removedNote }) : `✓ Rezept „${finalRec.name}“ ${actionLabel} (${finalRec.items.length} Zutaten)${removedNote}`);
    }
  };

  if (existingRec && typeof showConfirmDialog === 'function') {
    showConfirmDialog({
      title: typeof t === 'function' ? t('mtr.dupTitle') : 'Gleichnamiges Rezept vorhanden',
      message: typeof t === 'function' ? t('mtr.dupMsg', { name: existingRec.name }) : `Es existiert bereits ein Rezept „${existingRec.name}“. Möchtest du es mit den neuen Zutaten aktualisieren (kein Duplikat)?`,
      detail: removeOld ? (typeof t === 'function' ? t('mtr.dupDetail') : 'Der alte Artikelstamm-Eintrag wird dabei automatisch entfernt.') : undefined,
      confirmLabel: 'Bestehendes aktualisieren',
      cancelLabel: typeof t === 'function' ? t('mtr.cancel') : 'Abbrechen',
      onConfirm: () => commitSave(true)
    });
    return;
  }

  await commitSave(!!existingRec);
}

function mtrRenderModal() {
  if (!mtrState || typeof openModal !== 'function') return;
  const esc = typeof invEsc === 'function' ? invEsc : (s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const fmtDec = v => (v === undefined || v === null || v === '') ? '' : String(v).replace('.', ',');

  const rowsHtml = mtrState.ingredients.map((row, idx) => {
    const ex = mtrFindExistingRaw(row.name);
    const badge = ex
      ? `<span class="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[9px] font-semibold">${typeof t === 'function' ? t('mtr.inMaster') : '✓ im Stamm'}</span>`
      : `<span class="px-1.5 py-0.5 rounded bg-zinc-800 border border-border text-zinc-400 text-[9px]">${typeof t === 'function' ? t('mtr.newInMaster') : 'neu im Stamm'}</span>`;
    return `
      <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5 space-y-2">
        <div class="flex items-center gap-1.5">
          <input type="text" value="${esc(row.name)}" placeholder="Zutat (z. B. Butter)" oninput="mtrSetIng(${idx}, 'name', this.value)"
            class="min-w-0 flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-500" />
          <div id="mtrMatchBadge_${idx}" class="shrink-0">${badge}</div>
          <button type="button" onclick="mtrRemoveIng(${idx})" title="Zutat entfernen" class="shrink-0 px-2 py-1 text-zinc-400 hover:text-rose-400 text-xs">✕</button>
        </div>
        <div class="grid grid-cols-12 gap-1.5 items-center">
          <div class="col-span-4 flex items-center gap-1">
            <input type="text" inputmode="decimal" value="${fmtDec(row.grams)}" placeholder="Menge" oninput="mtrSetIng(${idx}, 'grams', this.value)"
              class="min-w-0 w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-cyan-500" />
            <select onchange="mtrSetIng(${idx}, 'unit', this.value)" class="bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-[11px] text-zinc-200 outline-none">
              <option value="g" ${row.unit !== 'ml' ? 'selected' : ''}>g</option>
              <option value="ml" ${row.unit === 'ml' ? 'selected' : ''}>ml</option>
            </select>
          </div>
          <div class="col-span-8">
            <input type="text" value="${esc(row.reason)}" placeholder="${typeof t === 'function' ? t('mtr.reasonPh') : 'Mengenbegründung (optional)'}" oninput="mtrSetIng(${idx}, 'reason', this.value)"
              class="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-[11px] text-zinc-300 placeholder-zinc-600 outline-none focus:border-cyan-500" />
          </div>
        </div>
        <div class="grid grid-cols-4 gap-1.5 text-[10px] text-zinc-500">
          <label>kcal/100<input type="text" inputmode="decimal" value="${fmtDec(row.kcal100)}" oninput="mtrSetIng(${idx}, 'kcal100', this.value)" class="mt-0.5 w-full bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-[11px] text-zinc-200 outline-none focus:border-cyan-500" /></label>
          <label>P/100<input type="text" inputmode="decimal" value="${fmtDec(row.p100)}" oninput="mtrSetIng(${idx}, 'p100', this.value)" class="mt-0.5 w-full bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-[11px] text-zinc-200 outline-none focus:border-cyan-500" /></label>
          <label>KH/100<input type="text" inputmode="decimal" value="${fmtDec(row.c100)}" oninput="mtrSetIng(${idx}, 'c100', this.value)" class="mt-0.5 w-full bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-[11px] text-zinc-200 outline-none focus:border-cyan-500" /></label>
          <label>F/100<input type="text" inputmode="decimal" value="${fmtDec(row.f100)}" oninput="mtrSetIng(${idx}, 'f100', this.value)" class="mt-0.5 w-full bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-[11px] text-zinc-200 outline-none focus:border-cyan-500" /></label>
        </div>
      </div>`;
  }).join('');

  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${typeof t === 'function' ? t('mtr.modalTitle') : 'Stammsatz in Rezept umwandeln'}</h3>
          <p class="text-[11px] text-zinc-400">Quelle: <b class="text-zinc-200">${esc(mtrState.sourceName)}</b></p>
        </div>
        <button type="button" onclick="mtrClose()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="mtrSave(true)" ${mtrState.loading ? 'disabled' : ''}
          class="py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 border border-border text-zinc-200 text-xs font-semibold">${typeof t === 'function' ? t('mtr.openEditor') : '✎ Im Editor öffnen'}</button>
        <button type="button" onclick="mtrSave(false)" ${mtrState.loading ? 'disabled' : ''}
          class="py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-zinc-950 text-xs font-semibold">${typeof t === 'function' ? t('mtr.createRecipe') : '✓ Rezept anlegen'}</button>
      </div>

      <div class="space-y-1.5">
        <label class="block text-[11px] text-zinc-400">Rezeptname
          <input type="text" value="${esc(mtrState.recipeName)}" oninput="mtrSetField('recipeName', this.value)"
            class="mt-1 w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-cyan-500" />
        </label>
        <div class="flex gap-1.5">
          <input type="text" value="${esc(mtrState.hint)}" oninput="mtrSetField('hint', this.value)" placeholder="${typeof t === 'function' ? t('mtr.hintPh') : 'Optionaler Hinweis (z. B. Vollkorn, 2 Scheiben Käse …)'}"
            class="min-w-0 flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-[11px] text-white placeholder-zinc-500 outline-none focus:border-cyan-500" />
          <button type="button" onclick="mtrRunAi()" ${mtrState.loading ? 'disabled' : ''}
            class="shrink-0 px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-50 border border-cyan-500/40 text-cyan-200 text-[11px] font-semibold">
            ${mtrState.loading ? (typeof t === 'function' ? t('mtr.loading') : 'Lädt …') : (typeof t === 'function' ? t('mtr.aiSuggest') : '↻ KI-Vorschlag')}
          </button>
        </div>
      </div>

      ${mtrState.error ? `<div class="rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-3 py-2 text-[11px] text-cyan-200">${esc(mtrState.error)}</div>` : ''}

      ${mtrState.loading
        ? `<div class="rounded-2xl bg-zinc-900/70 border border-border p-5 text-center space-y-1.5">
             <div class="text-sm font-semibold text-cyan-300">KI zerlegt „${esc(mtrState.sourceName)}“ …</div>
             <div class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('mtr.loadingDesc') : 'Rezeptname, Zutaten und Mengenvorschläge werden ermittelt.'}</div>
           </div>`
        : `<div class="space-y-1.5 max-h-[42vh] overflow-y-auto pr-0.5">${rowsHtml}</div>
           <div class="flex items-center justify-between gap-2">
             <button type="button" onclick="mtrAddIng()" class="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold">${typeof t === 'function' ? t('mtr.addIng') : '+ Zutat hinzufügen'}</button>
             <div id="mtrTotalsSummary" class="text-[11px] text-zinc-300 font-medium">${mtrSummaryText()}</div>
           </div>`
      }

      <label class="flex items-start gap-2 rounded-xl bg-zinc-900/70 border border-border p-2.5 text-[11px] ${mtrState.hasStock ? 'opacity-70' : 'cursor-pointer'}">
        <input type="checkbox" ${mtrState.removeOld && !mtrState.hasStock ? 'checked' : ''} ${mtrState.hasStock ? 'disabled' : ''}
          onchange="mtrSetField('removeOld', this.checked)" class="mt-0.5 accent-cyan-500" />
        <span class="text-zinc-300">
          ${mtrState.hasStock
            ? (typeof t === 'function' ? t('mtr.keepOld', { stock: esc(mtrState.stockLabel) }) : `Alten Rohwaren-Stammsatz behalten (${esc(mtrState.stockLabel)} im Lagerbestand).`)
            : (typeof t === 'function' ? t('mtr.removeOld') : 'Alten Rohwaren-Stammsatz nach dem Anlegen entfernen (Verweise werden auf das Rezept umgehängt).')}
        </span>
      </label>
    </div>`);
}
