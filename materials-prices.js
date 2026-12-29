// =====================================================================
// Materialpreise, KI-Preisermittlung & Plausibilitäts-Nachbewertung
// - Bestehende Näherungspreise (matPriceMissing, matPriceFillRun, matPriceClear) bleiben für Rezept-Reporting erhalten.
// - Neu: Strukturierte KI-Preisermittlung (Einzel-Detailsicht & Batch), Bewertungslogik (Standardpreis vs. gleitender
//   Durchschnittspreis), verbindliches JSON-Schema (Draft 2020-12), strikte Client-Validierung und Plausibilitäts-Nachbewertung.
// =====================================================================

let matPriceBusy = false;

const MAT_PRICE_VALUATION_METHODS = ['standard_price', 'moving_average_price'];
const MAT_PRICE_PLAUSIBILITY_STATUSES = ['plausibel', 'pruefen', 'unplausibel'];
const MAT_PRICE_PLAUSIBILITY_CRITERIA = [
  'peer_group_range',
  'unit_quantity_consistency',
  'valuation_method_consistency',
  'specification_outlier_check'
];

const MAT_PRICE_CRITERIA_LABELS = {
  peer_group_range: 'Gruppen- & Peerspanne',
  unit_quantity_consistency: 'Einheiten- & Mengenkonsistenz',
  valuation_method_consistency: 'Bewertungsart-Konsistenz',
  specification_outlier_check: 'Spezifikations- & Ausreißer-Check'
};

const MAT_PRICE_METHOD_LABELS = {
  standard_price: 'Standardpreis',
  moving_average_price: 'Gleitender Durchschnittspreis'
};

const MAT_PRICE_STATUS_META = {
  plausibel: { label: 'Plausibel', cls: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' },
  pruefen: { label: 'Prüfen', cls: 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300' },
  unplausibel: { label: 'Unplausibel', cls: 'bg-rose-500/15 border-rose-500/35 text-rose-300' }
};

// Verbindliches JSON-Schema (Draft 2020-12) für die Validierung
const MAT_PRICE_ESTIMATION_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'MaterialPriceEstimationResult',
  type: 'object',
  additionalProperties: false,
  required: [
    'materialId', 'suggestedPrice', 'currency', 'priceUnit', 'unit',
    'valuationMethod', 'confidence', 'rationale', 'plausibility'
  ],
  properties: {
    materialId: { type: 'string', minLength: 1 },
    suggestedPrice: { type: 'number', exclusiveMinimum: 0 },
    currency: { type: 'string', minLength: 3, maxLength: 3 },
    priceUnit: { type: 'number', exclusiveMinimum: 0 },
    unit: { type: 'string', minLength: 1 },
    valuationMethod: { type: 'string', enum: MAT_PRICE_VALUATION_METHODS },
    confidence: { type: 'number', minimum: 0, maximum: 1 },
    rationale: { type: 'string', minLength: 1 },
    referenceMaterialIds: { type: 'array', items: { type: 'string' } },
    plausibility: {
      type: 'object',
      additionalProperties: false,
      required: ['status', 'triggeredCriteria', 'summary'],
      properties: {
        status: { type: 'string', enum: MAT_PRICE_PLAUSIBILITY_STATUSES },
        triggeredCriteria: { type: 'array', items: { type: 'string', enum: MAT_PRICE_PLAUSIBILITY_CRITERIA } },
        summary: { type: 'string', minLength: 1 },
        revisedPrice: { type: ['number', 'null'] }
      }
    }
  }
};

// Gemini-kompatibles Schema für responseJsonSchema
function matPriceBuildGeminiItemSchema() {
  return {
    type: 'object',
    additionalProperties: false,
    required: [
      'materialId', 'suggestedPrice', 'currency', 'priceUnit', 'unit',
      'valuationMethod', 'confidence', 'rationale', 'plausibility'
    ],
    properties: {
      materialId: { type: 'string' },
      suggestedPrice: { type: 'number' },
      currency: { type: 'string' },
      priceUnit: { type: 'number' },
      unit: { type: 'string' },
      valuationMethod: { type: 'string', enum: MAT_PRICE_VALUATION_METHODS },
      confidence: { type: 'number' },
      rationale: { type: 'string' },
      referenceMaterialIds: { type: 'array', items: { type: 'string' } },
      plausibility: {
        type: 'object',
        additionalProperties: false,
        required: ['status', 'triggeredCriteria', 'summary'],
        properties: {
          status: { type: 'string', enum: MAT_PRICE_PLAUSIBILITY_STATUSES },
          triggeredCriteria: { type: 'array', items: { type: 'string', enum: MAT_PRICE_PLAUSIBILITY_CRITERIA } },
          summary: { type: 'string' },
          revisedPrice: { type: 'number', nullable: true }
        }
      }
    }
  };
}

const MAT_PRICE_GEMINI_BATCH_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['results'],
  properties: {
    results: { type: 'array', items: matPriceBuildGeminiItemSchema() }
  }
};

const MAT_PRICE_GEMINI_PLAUSIBILITY_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['results'],
  properties: {
    results: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['materialId', 'plausibility'],
        properties: {
          materialId: { type: 'string' },
          plausibility: {
            type: 'object',
            additionalProperties: false,
            required: ['status', 'triggeredCriteria', 'summary'],
            properties: {
              status: { type: 'string', enum: MAT_PRICE_PLAUSIBILITY_STATUSES },
              triggeredCriteria: { type: 'array', items: { type: 'string', enum: MAT_PRICE_PLAUSIBILITY_CRITERIA } },
              summary: { type: 'string' },
              revisedPrice: { type: 'number', nullable: true }
            }
          }
        }
      }
    }
  }
};

const MAT_PRICE_SYSTEM_INSTRUCTION = `Du bist ein Senior-Einkaufs- und Materialstammdaten-Experte für ein deutsches Haushalts- und Lebensmittel-Warenwirtschaftssystem.
Deine Aufgabe: Ermittle für unbewertete Rohmaterialien (Lebensmittel & Haushaltsartikel) realistische Markt-/Richtpreise in EUR und bewerte direkt deren Plausibilität.

BEWERTUNGSREGELN:
1. "standard_price" (Standardpreis): Kalkulatorischer Plan-Richtwert auf Basis von Spezifikation, Marke/Qualität, Materialgruppe/Kategorie und Vergleichsartikeln (Peers).
2. "moving_average_price" (gleitender Durchschnittspreis): Markt-/beschaffungsnaher Durchschnittswert auf Basis vorliegender historischer Einkaufspreise, Bon-Daten oder beschaffungsnaher Peer-Preise.
3. Preisbasis & Einheit:
   - Für Gewichts-/Volumenartikel ("g", "ml"): Gib den Preis bevorzugt je 1000 g bzw. 1000 ml (priceUnit: 1000, unit: "g" oder "ml") oder je 100 g/ml an – konsistent zur übergebenen baseUnit.
   - Für Stückartikel ("Stk", "PIECE", "WL", "Tabs", etc.): Gib den Preis je 1 Stück/Einheit (priceUnit: 1, unit: baseUnit) an.
   - currency muss immer ein 3-stelliger ISO-Code sein (Standard "EUR").
4. Referenzmaterialien: Nenne in referenceMaterialIds nur IDs aus den im Nutzdaten-Kontext übergebenen Peer-Artikeln, falls verwendet.

PLAUSIBILITÄTSKRITERIEN (jedes Ergebnis prüfen):
- "peer_group_range": Abweichung des Einheitspreises von Median/Spannweite derselben Materialgruppe/Kategorie.
- "unit_quantity_consistency": Passen Preis, priceUnit und unit zur Mengeneinheit/Packungslogik (keine Gebinde-/Kilopreis-Verwechslung)?
- "valuation_method_consistency": Passt der Wert zur gewählten valuationMethod (keine unplausiblen Sprünge oder Ausreißer)?
- "specification_outlier_check": Extremwerte, Faktor-10/100-Kommafehler oder Widerspruch zu Name/Marke/Kategorie?

Status-Regeln:
- "plausibel": Keine kritischen Auffälligkeiten, triggeredCriteria leer oder nur rein informativ ohne Bedenken.
- "pruefen": Leichte/mittlere Abweichung oder fehlende Peers, manuelle Sichtung empfohlen.
- "unplausibel": Starke Abweichung, Einheiten-/Faktor-Fehler; wenn korrigierbar, setze revisedPrice (> 0), sonst null.

Antworte AUSSCHLIESSLICH mit validem JSON gemäß dem vorgegebenen Schema.`;

const MAT_PRICE_PLAUSIBILITY_SYSTEM_INSTRUCTION = `Du bist ein Revisor für Materialstammdaten-Preise und führst eine strukturierte Plausibilitäts-Nachbewertung durch.
Prüfe jeden übergebenen Artikelpreis anhand der 4 Kriterien:
1. "peer_group_range": Vergleich des normierten Einheitspreises gegen Median, Min und Max der Materialgruppe/Kategorie.
2. "unit_quantity_consistency": Konsistenz zwischen Preis, priceUnit, unit und der Artikelbeschreibung/Basiseinheit (z. B. Kilopreis vs. 100g-Preis oder Gebindepreis).
3. "valuation_method_consistency": Konsistenz zur Bewertungsart ("standard_price" vs. "moving_average_price") und vorliegenden Historien-/Peerdaten.
4. "specification_outlier_check": Extremwerte, Kommafehler (Faktor 10/100), Widerspruch zu Marke/Bio/Spezifikation.

Setze status auf "plausibel", "pruefen" oder "unplausibel".
Liste betroffene Kriterien in triggeredCriteria auf.
Wenn ein Preis unplausibel oder korrekturbedürftig ist, gib in revisedPrice einen realistischen korrigierten Preis (in derselben priceUnit/unit) an, sonst null.
Antworte AUSSCHLIESSLICH mit validem JSON gemäß dem vorgegebenen Schema.`;

// ---------- Bestehende Hilfsfunktionen (Rezept-Reporting Kompatibilität) ----------

// RAW-Materialien ohne Preis (weder echter Preis noch Näherungspreis).
// allRaw=false: nur Zutaten aus Stücklisten (für Rezept-Reporting); allRaw=true: alle RAW-Materialien im Stamm.
function matPriceMissing(allRaw = false) {
  matEnsureState();
  const comp = allRaw ? null : new Set((state.bomItems || []).map(b => b.componentMaterialId));
  return state.materials.filter(m => {
    if (m.materialType !== 'RAW') return false;
    if (comp && !comp.has(m.id)) return false;
    try { const c = matCalc(m.id); return !c.complete; } catch (e) { return false; }
  });
}

function matPriceEstimatedCount() {
  matEnsureState();
  return state.materials.filter(m => m.materialType === 'RAW' && Number(m.estPricePer100) > 0).length;
}

function matPriceCriteriaLabel(c) {
  const fb = MAT_PRICE_CRITERIA_LABELS[c] || c;
  return typeof t === 'function' ? t(`mp.crit.${c}`) : fb;
}

function matPriceMethodLabel(m) {
  const fb = MAT_PRICE_METHOD_LABELS[m] || m;
  return typeof t === 'function' ? t(`mp.method.${m}`) : fb;
}

function matPriceStatusLabel(s) {
  const meta = MAT_PRICE_STATUS_META[s] || MAT_PRICE_STATUS_META.pruefen;
  const key = MAT_PRICE_STATUS_META[s] ? s : 'pruefen';
  return typeof t === 'function' ? t(`mp.status.${key}`) : meta.label;
}

function matPriceButtonHtml() {
  const unvalued = matPriceListUnvalued().length;
  const missingApprox = matPriceMissing(true).length;
  const parts = [];
  parts.push(`<button type="button" onclick="matPriceBatchOpen()" class="w-full py-2.5 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition">${uiIcon('euro', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('mp.btnBatch', { n: unvalued }) : `KI-Preisermittlung &amp; Plausibilität (${unvalued} unbewertet)`}</span></button>`);
  if (missingApprox) {
    parts.push(`<button type="button" onclick="matPriceFillRun(true)" ${matPriceBusy ? 'disabled' : ''} class="w-full py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 border border-border text-zinc-300 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition">${matPriceBusy ? (typeof t === 'function' ? t('mp.busyBtn') : 'Preise werden ermittelt …') : `${uiIcon('euro', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('mp.btnQuickApprox', { n: missingApprox }) : `Schnelle Näherungspreise (${missingApprox} ohne Preis)`}</span>`}</button>`);
  }
  return parts.join('');
}

let matPriceFillModalState = {
  allRaw: true,
  search: '',
  found: [], // [{ id, name, per100, src, unitLabel }]
  inputs: {},
  errors: {},
  errBanner: '',
  manualSaved: 0,
  hasRun: false
};

function matPriceFillFilteredMissing() {
  const list = matPriceMissing(matPriceFillModalState.allRaw);
  const q = String(matPriceFillModalState.search || '').trim().toLowerCase();
  if (!q) return list;
  return list.filter(m => {
    const meta = (typeof maintItemMeta === 'function' ? maintItemMeta(m) : '').toLowerCase();
    return String(m.name || '').toLowerCase().includes(q) || meta.includes(q);
  });
}

function matPriceFillRowHtml(m) {
  const id = String(m.id);
  const escId = invEsc(id);
  const uInfo = matPriceDefaultUnitInfo(m);
  const unitTxt = uInfo.isMass ? (uInfo.baseUnit === 'ml' ? '€/l' : '€/kg') : `€/${uInfo.baseUnit}`;
  const meta = typeof maintItemMeta === 'function' ? maintItemMeta(m) : '';
  const curVal = String(matPriceFillModalState.inputs[id] || '');
  const err = String(matPriceFillModalState.errors[id] || '');
  const it = typeof matInvItem === 'function' ? matInvItem(m) : null;
  const openBtn = it && typeof invOpenItem === 'function'
    ? `closeModal(); invOpenItem('${invEsc(it.foodId)}')`
    : `matEanOpen('${escId}')`;
  const bodyHtml = `
    <div class="flex items-center gap-1.5">
      <div class="relative min-w-0 flex-1">
        <input id="mpManualInput-${escId}" type="text" inputmode="decimal" value="${invEsc(curVal)}" placeholder="${invEsc(unitTxt)}"
          oninput="matPriceFillSetInput('${escId}', this.value)"
          onkeydown="if(event.key==='Enter'){event.preventDefault();matPriceSaveManualApprox('${escId}');}"
          class="w-full bg-zinc-900 border ${err ? 'border-rose-500/60' : 'border-border'} rounded-lg px-2.5 py-1.5 pr-12 text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-500" />
        <span class="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-zinc-500">${invEsc(unitTxt)}</span>
      </div>
      <button type="button" onclick="matPriceSaveManualApprox('${escId}')"
        class="shrink-0 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-[11px] font-semibold transition">Speichern</button>
      <button type="button" onclick="${openBtn}" title="Artikel öffnen"
        class="shrink-0 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold transition">✎</button>
    </div>`;
  return typeof maintManualCardHtml === 'function'
    ? maintManualCardHtml({ rowId: `mpManualRow-${id}`, name: m.name, meta, err, errId: `mpManualErr-${id}`, bodyHtml })
    : bodyHtml;
}

function matPriceFillSetInput(matId, val) {
  matPriceFillModalState.inputs[matId] = String(val || '');
  if (matPriceFillModalState.errors[matId]) {
    delete matPriceFillModalState.errors[matId];
    const errEl = document.getElementById(`mpManualErr-${matId}`);
    if (errEl) { errEl.textContent = ''; errEl.classList.add('hidden'); }
    const rowEl = document.getElementById(`mpManualRow-${matId}`);
    if (rowEl) { rowEl.classList.remove('border-rose-500/50'); rowEl.classList.add('border-border'); }
  }
}

function matPriceFillSetSearch(val) {
  matPriceFillModalState.search = String(val || '');
  const src = matPriceMissing(matPriceFillModalState.allRaw);
  const filt = matPriceFillFilteredMissing();
  if (typeof maintUpdateManualListDom === 'function') {
    maintUpdateManualListDom('mpManual', src.length, filt.length, !!matPriceFillModalState.search.trim(), filt.map(matPriceFillRowHtml).join(''), 'Alle Artikel haben bereits einen Preis.');
  }
}

function matPriceSaveManualApprox(matId) {
  const m = matById(matId);
  if (!m) return;
  const inp = document.getElementById(`mpManualInput-${matId}`);
  const raw = String(inp ? inp.value : (matPriceFillModalState.inputs[matId] || '')).trim().replace(',', '.');
  const setErr = msg => {
    matPriceFillModalState.errors[matId] = msg;
    const errEl = document.getElementById(`mpManualErr-${matId}`);
    const rowEl = document.getElementById(`mpManualRow-${matId}`);
    if (errEl) { errEl.textContent = msg; errEl.classList.remove('hidden'); }
    if (rowEl) { rowEl.classList.remove('border-border'); rowEl.classList.add('border-rose-500/50'); }
  };
  if (!raw) { setErr('Bitte einen Preis eingeben.'); return; }
  const priceVal = Number(raw);
  if (!Number.isFinite(priceVal) || priceVal <= 0 || priceVal > 9999) {
    setErr('Bitte eine gültige positive Zahl eingeben (z. B. 2,49).');
    return;
  }
  const uInfo = matPriceDefaultUnitInfo(m);
  const per100 = matPriceToPer100(priceVal, uInfo.priceUnit, uInfo.unit, uInfo.baseUnit);
  if (!(per100 > 0)) { setErr('Preis konnte nicht umgerechnet werden.'); return; }
  const nowIso = new Date().toISOString();
  m.estPricePer100 = Math.round(per100 * 10000) / 10000;
  m.estPriceSrc = 'Manuell geschätzt';
  m.estPriceAt = nowIso;
  m.updatedAt = nowIso;
  if (typeof saveState === 'function') saveState();
  delete matPriceFillModalState.inputs[matId];
  delete matPriceFillModalState.errors[matId];
  matPriceFillModalState.manualSaved = (matPriceFillModalState.manualSaved || 0) + 1;
  if (typeof render === 'function') render();
  matPriceFillRenderModal();
  if (typeof showToast === 'function') showToast(`✓ Preis für „${m.name}“ gespeichert`);
}

function matPriceFillRenderModal() {
  const st = matPriceFillModalState;
  const missing = matPriceMissing(st.allRaw);
  const filtered = matPriceFillFilteredMissing();
  const foundHtml = st.found.length ? `
    <div class="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-3 space-y-1.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-semibold text-emerald-200">Gefundene Näherungspreise</span>
        <span class="text-[10px] font-semibold text-emerald-300">${st.found.length}</span>
      </div>
      <div class="space-y-1 max-h-[24vh] overflow-y-auto overscroll-contain pr-0.5">
        ${st.found.map(f => `
          <div class="flex items-center justify-between gap-2 text-[11px] bg-zinc-950/60 border border-border rounded-lg px-2.5 py-1.5">
            <span class="text-white truncate">${invEsc(f.name)}</span>
            <span class="text-zinc-400 shrink-0 tabular-nums">≈ ${invEur(f.displayPrice)} / ${invEsc(f.unitLabel)}</span>
          </div>`).join('')}
      </div>
    </div>` : '';

  const listHtml = filtered.length
    ? filtered.map(matPriceFillRowHtml).join('')
    : `<p class="text-[11px] text-zinc-500 text-center py-3">${missing.length ? 'Keine Artikel passend zum Filter gefunden.' : 'Alle Artikel haben bereits einen Preis.'}</p>`;

  const manualSectionHtml = missing.length && typeof maintRenderManualSection === 'function'
    ? maintRenderManualSection({
        idPrefix: 'mpManual',
        title: st.hasRun ? 'Ohne Preis / Manuelle Pflege' : 'Alle Artikel ohne Preis',
        countText: st.search.trim() ? `${filtered.length} / ${missing.length}` : String(missing.length),
        searchValue: st.search,
        searchOninput: 'matPriceFillSetSearch(this.value)',
        listHtml
      })
    : '';

  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-white inline-flex items-center gap-2">${uiIcon('euro', 'w-4 h-4 text-cyan-400')}<span>Schnelle Näherungspreise</span></h3>
          <p class="text-[11px] text-zinc-400">Automatisch ermittelte Schätzpreise und offene Artikel zur direkten manuellen Eingabe.</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${st.errBanner ? `<div class="rounded-xl bg-amber-500/10 border border-amber-500/35 px-3 py-2 text-[11px] text-amber-200">${invEsc(st.errBanner)}</div>` : ''}
      <div class="text-[11px] text-zinc-400">${missing.length ? `${st.found.length} gefunden · ${missing.length} weiterhin ohne Preis` : 'Alle Artikel haben bereits einen Preis.'}${st.manualSaved > 0 ? ` <span class="text-emerald-300 font-semibold">· ${st.manualSaved} manuell gespeichert</span>` : ''}</div>
      ${foundHtml}
      ${st.hasRun && !st.found.length && missing.length ? `<div class="rounded-xl bg-zinc-900/70 border border-border px-3 py-2 text-[11px] text-zinc-400">Keine Preise automatisch gefunden – unten direkt manuell nachtragen.</div>` : ''}
      ${manualSectionHtml}
      <div class="flex gap-2">
        <button type="button" onclick="closeModal()" class="w-full py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs">Schließen</button>
      </div>
    </div>`);
}

async function matPriceFillRun(allRaw = false) {
  if (matPriceBusy) return;
  const list = matPriceMissing(allRaw);
  if (!list.length) { if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('mp.noMissingPrices') : 'Es fehlen keine Preise.'); return; }
  matPriceBusy = true;
  if (typeof showToast === 'function') {
    const label = allRaw
      ? (list.length === 1 ? (typeof t === 'function' ? t('mp.unitItem1') : '1 Artikel') : (typeof t === 'function' ? t('mp.unitItemN', { n: list.length }) : `${list.length} Artikel`))
      : (list.length === 1 ? (typeof t === 'function' ? t('mp.unitIng1') : '1 Zutat') : (typeof t === 'function' ? t('mp.unitIngN', { n: list.length }) : `${list.length} Zutaten`));
    showToast(typeof t === 'function' ? t('mp.searchingToast', { label }) : `Preise für ${label} werden gesucht …`);
  }
  if (typeof render === 'function') render();
  const found = new Map();
  let noKey = false, failed = '';
  try {
    for (const m of list) {
      if (!m.barcode || typeof invOpenPricesPer100 !== 'function') continue;
      try { const r = await invOpenPricesPer100(m.barcode, 0); if (r && r.per100 > 0) found.set(m.id, r); } catch (e) {}
    }
    const rest = list.filter(m => !found.has(m.id));
    if (rest.length && typeof invTypicalPricesBatch === 'function') {
      if (!(localStorage.getItem(typeof GEMINI_KEY_STORAGE === 'string' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key') || '').trim()) noKey = true;
      else {
        const CHUNK = 35;
        for (let i = 0; i < rest.length; i += CHUNK) {
          const slice = rest.slice(i, i + CHUNK);
          try {
            const est = await invTypicalPricesBatch(slice.map(m => m.name));
            slice.forEach(m => { const kg = Number(est[m.name]); if (kg > 0 && kg < 500) found.set(m.id, { per100: kg / 10, src: typeof t === 'function' ? t('mp.aiEstSrc') : 'Typischer Preis je kg (KI-Schätzung)' }); });
          } catch (e) { failed = e && e.message ? e.message : (typeof t === 'function' ? t('mp.aiEstFailed') : 'KI-Schätzung fehlgeschlagen'); break; }
        }
      }
    }
    const nowIso = new Date().toISOString();
    const foundArr = [];
    found.forEach((r, id) => {
      const m = matById(id);
      if (!m) return;
      m.estPricePer100 = Math.round(r.per100 * 10000) / 10000;
      m.estPriceSrc = r.src;
      m.estPriceAt = nowIso;
      m.updatedAt = nowIso;
      const uInfo = matPriceDefaultUnitInfo(m);
      foundArr.push({
        id: m.id,
        name: m.name,
        displayPrice: uInfo.isMass ? r.per100 * 10 : r.per100 / 100,
        unitLabel: uInfo.isMass ? (uInfo.baseUnit === 'ml' ? 'l' : 'kg') : uInfo.baseUnit,
        src: r.src
      });
    });
    if (found.size && typeof saveState === 'function') saveState();
    matPriceFillModalState = {
      allRaw,
      search: '',
      found: foundArr,
      inputs: {},
      errors: {},
      errBanner: noKey ? 'Gemini API-Key fehlt – offene Artikel können unten direkt manuell bewertet werden.' : (failed || ''),
      manualSaved: 0,
      hasRun: true
    };
  } finally {
    matPriceBusy = false;
  }
  if (typeof render === 'function') render();
  if (typeof openModal === 'function') matPriceFillRenderModal();
}

function matPriceClear(id) {
  const m = matById(id);
  if (!m) return;
  delete m.estPricePer100; delete m.estPriceSrc; delete m.estPriceAt;
  m.updatedAt = new Date().toISOString();
  if (typeof saveState === 'function') saveState();
  if (typeof render === 'function') render();
}

// ---------- Zustandserkennung, Bewertungslogik & Einheiten-Umrechnung ----------

function matPriceIsUnvalued(m, it = null) {
  if (m && m.materialType === 'RECIPE') return false;
  const item = it || (m ? matInvItem(m) : null);
  if (item) {
    if (typeof invItemHasNoPrice === 'function') return invItemHasNoPrice(item);
    const g = Number(item.currentGrams) || 0;
    const val = Number(item.totalValue) || 0;
    const avg = Number(item.avgPricePer100g) || 0;
    return g > 0 ? (!(val > 0) || !(avg > 0)) : !(avg > 0);
  }
  return !(m && Number(m.movingAvgPrice) > 0);
}

function matPriceListUnvalued() {
  matEnsureState();
  return state.materials.filter(m => {
    if (!m || m.materialType !== 'RAW') return false;
    const it = matInvItem(m);
    if (it && typeof invIsActiveItem === 'function' && !invIsActiveItem(it)) return false;
    return matPriceIsUnvalued(m, it);
  });
}

function matPriceCurrentPer100(m, it = null) {
  const item = it || (m ? matInvItem(m) : null);
  if (item && Number(item.avgPricePer100g) > 0) return Number(item.avgPricePer100g);
  if (m && Number(m.movingAvgPrice) > 0) return (Number(m.movingAvgPrice) / (m.yieldQuantity || 100)) * 100;
  if (m && Number(m.estPricePer100) > 0) return Number(m.estPricePer100);
  return 0;
}

function matPriceDefaultUnitInfo(m, it = null) {
  const u = (m && m.baseUnit) || (it && it.unit) || 'g';
  const norm = typeof matUnitLabel === 'function' ? matUnitLabel(u) : u;
  const isMass = norm === 'g' || norm === 'ml';
  return {
    baseUnit: norm,
    isMass,
    priceUnit: isMass ? 1000 : 1,
    unit: norm
  };
}

// Wandelt einen Preis (suggestedPrice je priceUnit unit) in Ember-internen Preis je 100 baseUnit um.
function matPriceToPer100(suggestedPrice, priceUnit, unit, baseUnit = 'g') {
  const p = Number(suggestedPrice);
  const pu = Number(priceUnit);
  if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(pu) || pu <= 0) return 0;
  const u = String(unit || baseUnit || 'g').trim().toLowerCase();
  const b = String(baseUnit || 'g').trim().toLowerCase();
  if ((u === 'kg' && b === 'g') || (u === 'l' && b === 'ml')) {
    return (p / (pu * 1000)) * 100;
  }
  if ((u === 'g' && b === 'g') || (u === 'ml' && b === 'ml')) {
    return (p / pu) * 100;
  }
  // Diskrete Einheiten (Stk, WL, Tabs, ...): avgPricePer100g speichert in Ember 100 * Preis je Einheit
  return (p / pu) * 100;
}

function matPriceResolveMethod(m, it = null, preferred = 'auto') {
  if (MAT_PRICE_VALUATION_METHODS.includes(preferred)) return preferred;
  if (m && MAT_PRICE_VALUATION_METHODS.includes(m.priceControl)) return m.priceControl;
  const hasHistory = matPriceHasHistory(m, it);
  return hasHistory ? 'moving_average_price' : 'standard_price';
}

function matPriceHasHistory(m, it = null) {
  const name = (m && m.name) || (it && it.name) || '';
  if (name && typeof invOwnPricePer100 === 'function') {
    try { const o = invOwnPricePer100(name); if (o && o.per100 > 0) return true; } catch (e) {}
  }
  if (m && m.id && Array.isArray(state.materialDocuments)) {
    return state.materialDocuments.some(d => !d.isReversed && d.movementType === 'GR_PURCHASE' && (d.items || []).some(l => l.materialId === m.id && Number(l.unitPrice || l.lineValue) > 0));
  }
  return false;
}

function matPriceCollectContext(m, it = null) {
  const item = it || (m ? matInvItem(m) : null);
  const catId = item && typeof invItemCategory === 'function' ? invItemCategory(item) : 'other';
  const catLabel = typeof invCategoryById === 'function' ? (invCategoryById(catId).label || catId) : catId;
  const uInfo = matPriceDefaultUnitInfo(m, item);

  // Historische Einkaufspreise
  const history = [];
  if (m && m.name && typeof invOwnPricePer100 === 'function') {
    try {
      const own = invOwnPricePer100(m.name);
      if (own && own.per100 > 0) history.push({ source: own.src || (typeof t === 'function' ? t('mp.ownReceipt') : 'Eigener Bon'), pricePer100: Math.round(own.per100 * 10000) / 10000 });
    } catch (e) {}
  }

  // Peergruppe in derselben Kategorie
  const peers = [];
  (state.materials || []).forEach(pm => {
    if (!pm || pm.materialType !== 'RAW' || (m && pm.id === m.id)) return;
    const pit = matInvItem(pm);
    if (pit && typeof invIsActiveItem === 'function' && !invIsActiveItem(pit)) return;
    const pCat = pit && typeof invItemCategory === 'function' ? invItemCategory(pit) : 'other';
    if (pCat !== catId) return;
    const p100 = matPriceCurrentPer100(pm, pit);
    if (!(p100 > 0)) return;
    const pu = matPriceDefaultUnitInfo(pm, pit);
    if (pu.baseUnit !== uInfo.baseUnit) return;
    peers.push({
      id: pm.id,
      name: pm.name,
      pricePer1000OrUnit: Math.round((uInfo.isMass ? p100 * 10 : p100 / 100) * 100) / 100,
      unit: uInfo.isMass ? `1000 ${uInfo.baseUnit}` : `1 ${uInfo.baseUnit}`
    });
  });

  const vals = peers.map(p => p.pricePer1000OrUnit).sort((a, b) => a - b);
  const stats = vals.length ? {
    count: vals.length,
    min: vals[0],
    max: vals[vals.length - 1],
    median: vals[Math.floor(vals.length / 2)]
  } : null;

  return {
    material: {
      materialId: m ? m.id : '',
      name: (m && m.name) || (item && item.name) || '',
      baseName: (m && m.baseName) || null,
      brand: (m && m.brand) || null,
      category: catLabel,
      baseUnit: uInfo.baseUnit,
      recommendedPriceUnit: uInfo.priceUnit,
      nonFood: !!(m && m.nonFood) || !!(item && item.nonFood),
      barcode: (m && m.barcode) || null,
      stockQuantity: item ? Number(item.currentGrams) || 0 : (m ? Number(m.stockQuantity) || 0 : 0)
    },
    historicalPrices: history,
    peerGroupStats: stats,
    peers: peers.slice(0, 12)
  };
}

// ---------- Strikte Request- & Response-Validierung (Schema + Fachregeln) ----------

function matPriceValidateRequest({ materialIds, valuationMethod, priceOverrides } = {}) {
  const errors = [];
  if (!Array.isArray(materialIds) || !materialIds.length) {
    errors.push(typeof t === 'function' ? t('mp.valMinMatId') : 'Mindestens eine gültige materialId ist erforderlich.');
  } else {
    materialIds.forEach(id => {
      if (typeof id !== 'string' || !id.trim()) errors.push(typeof t === 'function' ? t('mp.valInvalidMatId') : 'Ungültige materialId im Request.');
      else {
        const m = matById(id);
        if (!m || m.materialType !== 'RAW') errors.push(typeof t === 'function' ? t('mp.valMatNotFound', { id }) : `Material nicht gefunden oder kein Rohmaterial: ${id}`);
      }
    });
  }
  if (valuationMethod !== undefined && valuationMethod !== 'auto' && !MAT_PRICE_VALUATION_METHODS.includes(valuationMethod)) {
    errors.push(typeof t === 'function' ? t('mp.valInvalidMethod', { method: valuationMethod }) : `Ungültige Bewertungsart: ${valuationMethod}`);
  }
  if (priceOverrides && typeof priceOverrides === 'object') {
    Object.entries(priceOverrides).forEach(([id, p]) => {
      const n = Number(p);
      if (!Number.isFinite(n) || n <= 0) errors.push(typeof t === 'function' ? t('mp.valInvalidOverride', { id }) : `Ungültiger Preis-Override für ${id}: muss > 0 sein.`);
    });
  }
  if (errors.length) return { ok: false, code: 'VALIDATION_ERROR', message: errors[0], errors };
  return { ok: true };
}

function matPriceValidatePlausibilityObj(plaus) {
  const errors = [];
  if (!plaus || typeof plaus !== 'object' || Array.isArray(plaus)) {
    return { ok: false, errors: ['plausibility muss ein Objekt sein.'] };
  }
  const allowedPlausKeys = new Set(['status', 'triggeredCriteria', 'summary', 'revisedPrice']);
  Object.keys(plaus).forEach(k => {
    if (!allowedPlausKeys.has(k)) errors.push(`Unbekanntes Feld in plausibility: ${k}`);
  });
  if (!MAT_PRICE_PLAUSIBILITY_STATUSES.includes(plaus.status)) {
    errors.push(`Ungültiger plausibility.status: ${plaus.status}`);
  }
  if (!Array.isArray(plaus.triggeredCriteria)) {
    errors.push('plausibility.triggeredCriteria muss ein Array sein.');
  } else {
    plaus.triggeredCriteria.forEach(c => {
      if (!MAT_PRICE_PLAUSIBILITY_CRITERIA.includes(c)) errors.push(`Unbekanntes Plausibilitätskriterium: ${c}`);
    });
  }
  if (typeof plaus.summary !== 'string' || !plaus.summary.trim()) {
    errors.push('plausibility.summary darf nicht leer sein.');
  }
  if (plaus.revisedPrice !== undefined && plaus.revisedPrice !== null) {
    if (typeof plaus.revisedPrice !== 'number' || !Number.isFinite(plaus.revisedPrice) || plaus.revisedPrice <= 0) {
      errors.push('plausibility.revisedPrice muss null oder eine Zahl > 0 sein.');
    }
  }
  return { ok: errors.length === 0, errors };
}

function matPriceValidateResult(raw, allowedIds = null) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, code: 'SCHEMA_ERROR', message: 'Antwort ist kein Objekt.', errors: ['Antwort ist kein Objekt.'] };
  }
  const allowedRootKeys = new Set([
    'materialId', 'suggestedPrice', 'currency', 'priceUnit', 'unit',
    'valuationMethod', 'confidence', 'rationale', 'referenceMaterialIds', 'plausibility'
  ]);
  Object.keys(raw).forEach(k => {
    if (!allowedRootKeys.has(k)) errors.push(`Unbekanntes Feld im Ergebnis: ${k}`);
  });
  const required = ['materialId', 'suggestedPrice', 'currency', 'priceUnit', 'unit', 'valuationMethod', 'confidence', 'rationale', 'plausibility'];
  required.forEach(k => {
    if (raw[k] === undefined || raw[k] === null) errors.push(`Pflichtfeld fehlt: ${k}`);
  });

  if (typeof raw.materialId !== 'string' || !raw.materialId.trim()) errors.push('materialId muss ein nicht-leerer String sein.');
  else if (allowedIds && !allowedIds.has(raw.materialId)) errors.push(`Unerwartete materialId: ${raw.materialId}`);

  if (typeof raw.suggestedPrice !== 'number' || !Number.isFinite(raw.suggestedPrice) || raw.suggestedPrice <= 0) {
    errors.push('suggestedPrice muss eine endliche Zahl > 0 sein.');
  }
  if (typeof raw.currency !== 'string' || !/^[A-Z]{3}$/.test(raw.currency.trim().toUpperCase())) {
    errors.push('currency muss ein 3-stelliger ISO-Code sein (z. B. EUR).');
  }
  if (typeof raw.priceUnit !== 'number' || !Number.isFinite(raw.priceUnit) || raw.priceUnit <= 0) {
    errors.push('priceUnit muss eine endliche Zahl > 0 sein.');
  }
  if (typeof raw.unit !== 'string' || !raw.unit.trim()) {
    errors.push('unit darf nicht leer sein.');
  }
  if (!MAT_PRICE_VALUATION_METHODS.includes(raw.valuationMethod)) {
    errors.push(`Ungültige valuationMethod: ${raw.valuationMethod}`);
  }
  if (typeof raw.confidence !== 'number' || !Number.isFinite(raw.confidence) || raw.confidence < 0 || raw.confidence > 1) {
    errors.push('confidence muss zwischen 0 und 1 liegen.');
  }
  if (typeof raw.rationale !== 'string' || !raw.rationale.trim()) {
    errors.push('rationale darf nicht leer sein.');
  }
  if (raw.referenceMaterialIds !== undefined) {
    if (!Array.isArray(raw.referenceMaterialIds) || raw.referenceMaterialIds.some(x => typeof x !== 'string')) {
      errors.push('referenceMaterialIds muss ein String-Array sein.');
    }
  }
  const pVal = matPriceValidatePlausibilityObj(raw.plausibility);
  if (!pVal.ok) errors.push(...pVal.errors);

  if (errors.length) {
    return { ok: false, code: 'SCHEMA_ERROR', message: errors[0], errors };
  }
  return {
    ok: true,
    data: {
      materialId: raw.materialId.trim(),
      suggestedPrice: Math.round(raw.suggestedPrice * 10000) / 10000,
      currency: raw.currency.trim().toUpperCase(),
      priceUnit: raw.priceUnit,
      unit: raw.unit.trim(),
      valuationMethod: raw.valuationMethod,
      confidence: Math.round(raw.confidence * 100) / 100,
      rationale: raw.rationale.trim(),
      referenceMaterialIds: Array.isArray(raw.referenceMaterialIds) ? raw.referenceMaterialIds : [],
      plausibility: {
        status: raw.plausibility.status,
        triggeredCriteria: raw.plausibility.triggeredCriteria,
        summary: raw.plausibility.summary.trim(),
        revisedPrice: raw.plausibility.revisedPrice === undefined ? null : raw.plausibility.revisedPrice
      }
    }
  };
}

function matPriceValidateSaveInput({ price, priceUnit, currency, unit, valuationMethod }) {
  const errors = [];
  const p = Number(price);
  const pu = Number(priceUnit);
  const cur = String(currency || '').trim().toUpperCase();
  const u = String(unit || '').trim();
  if (!Number.isFinite(p) || p <= 0) errors.push(typeof t === 'function' ? t('mp.valPricePos') : 'Preis muss eine gültige Zahl größer als 0 sein.');
  if (!Number.isFinite(pu) || pu <= 0) errors.push(typeof t === 'function' ? t('mp.valPriceUnitPos') : 'Preisbasis (Bezugsmenge) muss größer als 0 sein.');
  if (!/^[A-Z]{3}$/.test(cur)) errors.push(typeof t === 'function' ? t('mp.valCurrencyIso') : 'Währung muss ein 3-stelliger ISO-Code sein (z. B. EUR).');
  if (!u) errors.push(typeof t === 'function' ? t('mp.valUnitEmpty') : 'Mengeneinheit darf nicht leer sein.');
  if (!MAT_PRICE_VALUATION_METHODS.includes(valuationMethod)) errors.push(typeof t === 'function' ? t('mp.valMethodInvalid') : 'Ungültige Bewertungsart.');
  return { ok: errors.length === 0, errors, normalized: { price: p, priceUnit: pu, currency: cur, unit: u, valuationMethod } };
}

// ---------- LLM-Aufrufe mit kontrolliertem Einzel-Retry ----------

async function matPriceCallWithRetry(fn, signal) {
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (signal && signal.aborted) throw new Error('__cancelled__');
    try {
      return await fn(attempt);
    } catch (e) {
      lastErr = e;
      if (e && e.message === '__cancelled__') throw e;
      const msg = String((e && e.message) || '');
      const transient = /Zeitüberschreitung|Netzwerkfehler|JSON|SCHEMA_ERROR|SyntaxError|429|500|502|503|504/i.test(msg);
      if (!transient || attempt === 1) throw e;
    }
  }
  throw lastErr;
}

async function matPriceEstimateForMaterials(materialIds, opts = {}) {
  const reqVal = matPriceValidateRequest({ materialIds, valuationMethod: opts.valuationMethod || 'auto' });
  if (!reqVal.ok) return { ok: false, code: reqVal.code, message: reqVal.message, results: new Map(), errors: new Map() };

  const keyName = typeof GEMINI_KEY_STORAGE === 'string' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key';
  const apiKey = (localStorage.getItem(keyName) || '').trim();
  if (!apiKey) {
    return { ok: false, code: 'NO_API_KEY', message: typeof t === 'function' ? t('mp.valNoApiKey') : 'Gemini API-Key fehlt. Bitte in den Einstellungen hinterlegen.', results: new Map(), errors: new Map() };
  }

  const contexts = materialIds.map(id => {
    const m = matById(id);
    const it = matInvItem(m);
    const targetMethod = matPriceResolveMethod(m, it, opts.valuationMethod || 'auto');
    return { ...matPriceCollectContext(m, it), targetValuationMethod: targetMethod };
  });

  const allowedIds = new Set(materialIds);
  const results = new Map();
  const errors = new Map();

  try {
    const rawResp = await matPriceCallWithRetry(async (attempt) => {
      const userPrompt = `Ermittle für folgende ${contexts.length} Materialstammsätze jeweils einen validen Preisvorschlag inkl. Plausibilitätsprüfung.
Halte für jeden Eintrag die vorgegebene targetValuationMethod als valuationMethod ein und liefere exakt das Schema-Objekt { "results": [...] }.
${attempt > 0 ? 'HINWEIS: Vorheriger Versuch war fehlerhaft – achte strikt auf alle Pflichtfelder, Typen und Enum-Werte.\n' : ''}Nutzdaten (Materialien, Historie & Peergruppe):
${JSON.stringify(contexts)}`;
      const resp = await invCallGemini(apiKey, [{ text: userPrompt }], MAT_PRICE_GEMINI_BATCH_SCHEMA, opts.signal || null, {
        systemInstruction: MAT_PRICE_SYSTEM_INSTRUCTION,
        temperature: 0.1,
        timeoutMs: opts.timeoutMs || 40000
      });
      if (!resp || !Array.isArray(resp.results)) throw new Error('SCHEMA_ERROR: Antwort enthält kein results-Array.');
      return resp;
    }, opts.signal);

    rawResp.results.forEach(item => {
      const v = matPriceValidateResult(item, allowedIds);
      if (v.ok) results.set(v.data.materialId, v.data);
      else if (item && item.materialId) errors.set(String(item.materialId), v.message);
    });
    materialIds.forEach(id => {
      if (!results.has(id) && !errors.has(id)) errors.set(id, typeof t === 'function' ? t('mp.errNoValidAi') : 'Kein gültiges Ergebnis von der KI erhalten.');
    });
    return { ok: results.size > 0, code: results.size > 0 ? 'OK' : 'SCHEMA_ERROR', message: results.size ? '' : (typeof t === 'function' ? t('mp.errNoValidResults') : 'Keine gültigen Ergebnisse erhalten.'), results, errors };
  } catch (e) {
    if (e && e.message === '__cancelled__') return { ok: false, code: 'CANCELLED', message: typeof t === 'function' ? t('mp.errCancelled') : 'Abgebrochen.', results, errors };
    const msg = (e && e.message) || (typeof t === 'function' ? t('mp.errEstFailed') : 'KI-Preisermittlung fehlgeschlagen.');
    materialIds.forEach(id => errors.set(id, msg));
    return { ok: false, code: 'LLM_ERROR', message: msg, results, errors };
  }
}

async function matPricePlausibilityCheck(entries, opts = {}) {
  const ids = (entries || []).map(e => e.materialId).filter(Boolean);
  const overrides = {};
  (entries || []).forEach(e => { if (e.materialId) overrides[e.materialId] = e.price; });
  const reqVal = matPriceValidateRequest({ materialIds: ids, priceOverrides: overrides });
  if (!reqVal.ok) return { ok: false, code: reqVal.code, message: reqVal.message, results: new Map() };

  const keyName = typeof GEMINI_KEY_STORAGE === 'string' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key';
  const apiKey = (localStorage.getItem(keyName) || '').trim();
  if (!apiKey) {
    return { ok: false, code: 'NO_API_KEY', message: typeof t === 'function' ? t('mp.valNoApiKeyShort') : 'Gemini API-Key fehlt.', results: new Map() };
  }

  const payload = entries.map(e => {
    const m = matById(e.materialId);
    const it = matInvItem(m);
    return {
      ...matPriceCollectContext(m, it),
      proposedValuation: {
        price: Number(e.price),
        priceUnit: Number(e.priceUnit),
        unit: e.unit,
        currency: e.currency || 'EUR',
        valuationMethod: e.valuationMethod || matPriceResolveMethod(m, it)
      }
    };
  });

  const allowedIds = new Set(ids);
  const out = new Map();
  try {
    const rawResp = await matPriceCallWithRetry(async () => {
      const userPrompt = `Führe für folgende ${payload.length} Materialien eine Plausibilitäts-Nachbewertung durch und gib { "results": [...] } zurück:\n${JSON.stringify(payload)}`;
      const resp = await invCallGemini(apiKey, [{ text: userPrompt }], MAT_PRICE_GEMINI_PLAUSIBILITY_SCHEMA, opts.signal || null, {
        systemInstruction: MAT_PRICE_PLAUSIBILITY_SYSTEM_INSTRUCTION,
        temperature: 0.1,
        timeoutMs: opts.timeoutMs || 35000
      });
      if (!resp || !Array.isArray(resp.results)) throw new Error('SCHEMA_ERROR: Kein results-Array.');
      return resp;
    }, opts.signal);

    rawResp.results.forEach(r => {
      if (!r || typeof r.materialId !== 'string' || !allowedIds.has(r.materialId)) return;
      const pv = matPriceValidatePlausibilityObj(r.plausibility);
      if (pv.ok) {
        out.set(r.materialId, {
          status: r.plausibility.status,
          triggeredCriteria: r.plausibility.triggeredCriteria,
          summary: r.plausibility.summary.trim(),
          revisedPrice: r.plausibility.revisedPrice === undefined ? null : r.plausibility.revisedPrice
        });
      }
    });
    return { ok: out.size > 0, results: out };
  } catch (e) {
    if (e && e.message === '__cancelled__') return { ok: false, code: 'CANCELLED', message: typeof t === 'function' ? t('mp.errCancelled') : 'Abgebrochen.', results: out };
    return { ok: false, code: 'LLM_ERROR', message: (e && e.message) || (typeof t === 'function' ? t('mp.errPlausFailed') : 'Plausibilitätsprüfung fehlgeschlagen.'), results: out };
  }
}

// ---------- Übernahme & Speichern (mit Audit-Trail) ----------

function matPriceApplyToMaterial(materialId, proposal, opts = {}) {
  const m = matById(materialId);
  if (!m) return { ok: false, errors: [typeof t === 'function' ? t('mp.errMatNotFound') : 'Materialstammsatz nicht gefunden.'] };
  const val = matPriceValidateSaveInput({
    price: proposal.price,
    priceUnit: proposal.priceUnit,
    currency: proposal.currency,
    unit: proposal.unit,
    valuationMethod: proposal.valuationMethod
  });
  if (!val.ok) return { ok: false, errors: val.errors };

  const it = matInvItem(m);
  const baseU = m.baseUnit || (it && it.unit) || 'g';
  const per100 = matPriceToPer100(val.normalized.price, val.normalized.priceUnit, val.normalized.unit, baseU);
  if (!Number.isFinite(per100) || per100 <= 0) {
    return { ok: false, errors: [typeof t === 'function' ? t('mp.errConvInvalid') : 'Umgerechneter Einheitspreis ist ungültig.'] };
  }

  const nowIso = new Date().toISOString();
  const perYield = Math.round(((per100 / 100) * (m.yieldQuantity || 100)) * 10000) / 10000;

  m.priceControl = val.normalized.valuationMethod;
  m.priceCurrency = val.normalized.currency;
  m.priceUnit = val.normalized.priceUnit;
  if (val.normalized.valuationMethod === 'standard_price') {
    m.standardPrice = perYield;
  }
  m.movingAvgPrice = perYield;
  delete m.estPricePer100; delete m.estPriceSrc; delete m.estPriceAt;

  m.priceAudit = {
    source: 'ai',
    valuationMethod: val.normalized.valuationMethod,
    inputPrice: val.normalized.price,
    priceUnit: val.normalized.priceUnit,
    unit: val.normalized.unit,
    currency: val.normalized.currency,
    confidence: typeof proposal.confidence === 'number' ? proposal.confidence : null,
    rationale: proposal.rationale || '',
    plausibilityStatus: (proposal.plausibility && proposal.plausibility.status) || 'pruefen',
    triggeredCriteria: (proposal.plausibility && proposal.plausibility.triggeredCriteria) || [],
    plausibilitySummary: (proposal.plausibility && proposal.plausibility.summary) || '',
    referenceMaterialIds: Array.isArray(proposal.referenceMaterialIds) ? proposal.referenceMaterialIds : [],
    adjusted: !!proposal.adjusted,
    acceptedAt: nowIso
  };
  m.updatedAt = nowIso;

  if (it) {
    const oldVal = Number(it.totalValue) || 0;
    it.avgPricePer100g = typeof invRound === 'function' ? invRound(per100, 4) : Math.round(per100 * 10000) / 10000;
    if (Number(it.currentGrams) > 0) {
      const newVal = typeof invRound === 'function' ? invRound((Number(it.currentGrams) / 100) * per100, 4) : Math.round((Number(it.currentGrams) / 100) * per100 * 100) / 100;
      it.totalValue = newVal;
      if (typeof invMove === 'function') {
        invMove('revalue', it.foodId, 0, newVal - oldVal, typeof t === 'function' ? t('mp.revalueLabel', { method: matPriceMethodLabel(val.normalized.valuationMethod) }) : `KI-Preis (${MAT_PRICE_METHOD_LABELS[val.normalized.valuationMethod]})`);
      }
    }
    it.valueEst = true;
    it.lastUpdated = nowIso;
  }

  if (!opts.skipSave && typeof saveState === 'function') saveState();
  return { ok: true, per100 };
}

// ---------- Detailsicht-Integration (Einzelartikel) ----------

const matPriceDetailState = {}; // keyed by materialId: { busy, error, draft, targetMethod }

function matPriceRenderPlausibilityBadge(status) {
  const meta = MAT_PRICE_STATUS_META[status] || MAT_PRICE_STATUS_META.pruefen;
  return `<span class="px-2 py-0.5 rounded-full border text-[10px] font-semibold ${meta.cls}">${matPriceStatusLabel(status)}</span>`;
}

function matPriceRenderDetailCard(mat, it = null) {
  if (!mat || mat.materialType !== 'RAW') return '';
  const id = mat.id;
  const ds = matPriceDetailState[id] || (matPriceDetailState[id] = {
    busy: false,
    error: '',
    draft: null,
    targetMethod: matPriceResolveMethod(mat, it, 'auto')
  });
  const unvalued = matPriceIsUnvalued(mat, it);
  const autoOpen = !!(state.settings && state.settings.autoEstimateUnvaluedOnOpen);
  const curPer100 = matPriceCurrentPer100(mat, it);
  const uInfo = matPriceDefaultUnitInfo(mat, it);
  const escId = typeof invEsc === 'function' ? invEsc(id) : id;

  // Auto-Trigger beim Öffnen, falls konfiguriert und noch kein Entwurf/Fehler vorliegt
  if (unvalued && autoOpen && !ds.busy && !ds.draft && !ds.error && !ds._autoTried) {
    ds._autoTried = true;
    setTimeout(() => matPriceDetailRun(id), 50);
  }

  let auditHtml = '';
  if (mat.priceAudit) {
    const a = mat.priceAudit;
    const dt = a.acceptedAt ? new Date(a.acceptedAt).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { dateStyle: 'short', timeStyle: 'short' }) : '';
    auditHtml = `
      <div class="rounded-xl bg-zinc-950/70 border border-zinc-800 px-3 py-2 text-[11px] text-zinc-400 space-y-1">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <span class="text-zinc-300 font-medium">${typeof t === 'function' ? t('mp.lastValuation', { method: matPriceMethodLabel(a.valuationMethod) }) : `Letzte Bewertung: ${MAT_PRICE_METHOD_LABELS[a.valuationMethod] || a.valuationMethod}`}${a.adjusted ? (typeof t === 'function' ? t('mp.adjustedSuffix') : ' (angepasst)') : ''}</span>
          ${a.plausibilityStatus ? matPriceRenderPlausibilityBadge(a.plausibilityStatus) : ''}
        </div>
        ${dt ? `<div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('mp.acceptedAt', { dt }) : `Übernommen am ${dt} · Quelle: KI-Ermittlung`}</div>` : ''}
      </div>`;
  }

  let draftHtml = '';
  if (ds.draft) {
    const d = ds.draft;
    const valCheck = matPriceValidateSaveInput({
      price: d.priceInput,
      priceUnit: d.priceUnit,
      currency: d.currency,
      unit: d.unit,
      valuationMethod: d.valuationMethod
    });
    const per100 = valCheck.ok ? matPriceToPer100(valCheck.normalized.price, valCheck.normalized.priceUnit, valCheck.normalized.unit, uInfo.baseUnit) : 0;
    const stockG = it ? (Number(it.currentGrams) || 0) : 0;
    const stockVal = per100 > 0 && stockG > 0 ? (stockG / 100) * per100 : 0;
    const refNames = (d.referenceMaterialIds || []).map(rid => (matById(rid) || {}).name).filter(Boolean);
    const critChips = (d.plausibility.triggeredCriteria || []).map(c =>
      `<span class="px-1.5 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-[10px] text-zinc-300">${matPriceCriteriaLabel(c)}</span>`
    ).join('');

    draftHtml = `
      <div class="rounded-xl bg-zinc-950 border border-cyan-500/35 p-3 space-y-2.5">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div class="text-xs font-semibold text-cyan-300">${typeof t === 'function' ? t('mp.proposalTitle') : 'KI-Preisvorschlag'}</div>
          <div class="flex items-center gap-1.5">
            <span class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('mp.confidence', { pct: Math.round((d.confidence || 0) * 100) }) : `Konfidenz ${Math.round((d.confidence || 0) * 100)}%`}</span>
            ${matPriceRenderPlausibilityBadge(d.plausibility.status)}
          </div>
        </div>
        <div class="grid grid-cols-3 gap-1.5">
          <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('mp.lblPrice', { cur: invEsc(d.currency) }) : `Preis (${invEsc(d.currency)})`}
            <input type="text" inputmode="decimal" value="${String(d.priceInput).replace('.', ',')}" oninput="matPriceDetailEdit('${escId}', 'priceInput', this.value)"
              class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-900 border ${valCheck.ok ? 'border-zinc-700' : 'border-rose-500'} text-xs text-white focus:outline-none focus:border-cyan-500" />
          </label>
          <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('mp.lblRefQty') : 'Bezugsmenge'}
            <input type="text" inputmode="decimal" value="${d.priceUnit}" oninput="matPriceDetailEdit('${escId}', 'priceUnit', this.value)"
              class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-cyan-500" />
          </label>
          <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('mp.lblUnit') : 'Einheit'}
            <input type="text" value="${invEsc(d.unit)}" oninput="matPriceDetailEdit('${escId}', 'unit', this.value)"
              class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-cyan-500" />
          </label>
        </div>
        <div class="text-[11px] text-zinc-300 flex flex-wrap gap-x-3 gap-y-1">
          <span>${typeof t === 'function' ? t('mp.lblNormalized') : 'Normiert:'} <b>${per100 > 0 ? invEur(uInfo.isMass ? per100 * 10 : per100 / 100) : '–'}</b> / ${uInfo.isMass ? (uInfo.baseUnit === 'ml' ? 'l' : 'kg') : uInfo.baseUnit}</span>
          ${stockG > 0 && stockVal > 0 ? `<span>${typeof t === 'function' ? t('mp.lblStockVal') : 'Bestandswert:'} <b>${invEur(stockVal)}</b></span>` : ''}
          <span>${typeof t === 'function' ? t('mp.lblMethod') : 'Art:'} <b>${matPriceMethodLabel(d.valuationMethod)}</b></span>
        </div>
        <div class="text-[11px] text-zinc-400 leading-relaxed">${invEsc(d.rationale)}</div>
        ${refNames.length ? `<div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('mp.lblRefArts', { names: invEsc(refNames.join(', ')) }) : `Referenzartikel: ${invEsc(refNames.join(', '))}`}</div>` : ''}
        <div class="rounded-lg bg-zinc-900/90 border border-zinc-800 p-2 space-y-1">
          <div class="text-[10px] font-semibold text-zinc-300">${typeof t === 'function' ? t('mp.lblPlausCheck', { summary: invEsc(d.plausibility.summary) }) : `Plausibilitätsprüfung: ${invEsc(d.plausibility.summary)}`}</div>
          ${critChips ? `<div class="flex flex-wrap gap-1">${critChips}</div>` : ''}
          ${d.plausibility.revisedPrice > 0 ? `
            <div class="pt-1 flex items-center justify-between gap-2">
              <span class="text-[10px] text-cyan-300">${typeof t === 'function' ? t('mp.lblCorrection', { price: invEur(d.plausibility.revisedPrice), pu: d.priceUnit, unit: invEsc(d.unit) }) : `Korrekturvorschlag: ${invEur(d.plausibility.revisedPrice)} / ${d.priceUnit} ${invEsc(d.unit)}`}</span>
              <button type="button" onclick="matPriceDetailUseRevised('${escId}')" class="px-2 py-0.5 rounded-md bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-[10px] font-semibold">${typeof t === 'function' ? t('mp.btnApply') : 'Übernehmen'}</button>
            </div>` : ''}
        </div>
        ${!valCheck.ok ? `<div class="text-[11px] text-rose-400">${invEsc(valCheck.errors.join(' '))}</div>` : ''}
        <div class="flex flex-wrap gap-1.5 pt-1">
          <button type="button" onclick="matPriceDetailAccept('${escId}')" ${!valCheck.ok || ds.busy ? 'disabled' : ''} class="flex-1 py-2 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-zinc-950 text-xs font-semibold transition">${typeof t === 'function' ? t('mp.btnAcceptSave') : '✓ Übernehmen &amp; speichern'}</button>
          <button type="button" onclick="matPriceDetailRecheck('${escId}')" ${!valCheck.ok || ds.busy ? 'disabled' : ''} class="py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-semibold transition">${typeof t === 'function' ? t('mp.btnCheckPlaus') : 'Plausibilität prüfen'}</button>
          <button type="button" onclick="matPriceDetailDiscard('${escId}')" class="py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 text-xs transition">${typeof t === 'function' ? t('mp.btnDiscard') : 'Verwerfen'}</button>
        </div>
      </div>`;
  }

  return `
    <section class="rounded-2xl bg-card border ${unvalued ? 'border-cyan-500/40' : 'border-border'} p-4 space-y-2.5">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-2">
          <span class="text-sm font-semibold text-white">${typeof t === 'function' ? t('mp.cardTitle') : 'Bewertung &amp; KI-Preisermittlung'}</span>
          ${unvalued ? `<span class="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[10px] font-semibold">${typeof t === 'function' ? t('mp.badgeUnvalued') : 'Nicht bewertet'}</span>` : `<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-semibold">${typeof t === 'function' ? t('mp.badgeValued') : 'Bewertet'}</span>`}
        </div>
        <label class="flex items-center gap-1.5 text-[10px] text-zinc-400 cursor-pointer">
          <input type="checkbox" class="accent-cyan-500" ${autoOpen ? 'checked' : ''} onchange="matPriceToggleAutoOpen(this.checked)">
          <span>${typeof t === 'function' ? t('mp.autoOnOpen') : 'Auto beim Öffnen'}</span>
        </label>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 items-end">
        <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('mp.lblValLogic') : 'Bewertungslogik'}
          <select onchange="matPriceDetailSetMethod('${escId}', this.value)" class="mt-0.5 w-full px-2.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500">
            <option value="standard_price" ${ds.targetMethod === 'standard_price' ? 'selected' : ''}>${typeof t === 'function' ? t('mp.optStdPrice') : 'Standardpreis (Plan-/Richtwert)'}</option>
            <option value="moving_average_price" ${ds.targetMethod === 'moving_average_price' ? 'selected' : ''}>${typeof t === 'function' ? t('mp.optMovAvg') : 'Gleitender Durchschnittspreis (Markt/Historie)'}</option>
          </select>
        </label>
        <div class="flex gap-1.5">
          <button type="button" onclick="matPriceDetailRun('${escId}')" ${ds.busy ? 'disabled' : ''} class="flex-1 py-2 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-zinc-950 text-xs font-semibold transition">
            ${ds.busy ? (typeof t === 'function' ? t('mp.btnEstimating') : 'Ermittle Preis …') : (unvalued ? (typeof t === 'function' ? t('mp.btnEstimate') : 'KI-Preis ermitteln') : (typeof t === 'function' ? t('mp.btnReestimate') : 'Preis neu ermitteln'))}
          </button>
          ${!unvalued && curPer100 > 0 && !ds.draft ? `<button type="button" onclick="matPriceDetailCheckCurrent('${escId}')" ${ds.busy ? 'disabled' : ''} class="py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-semibold transition">${typeof t === 'function' ? t('mp.btnPlausShort') : 'Plausibilität'}</button>` : ''}
        </div>
      </div>
      ${ds.error ? `<div class="rounded-xl bg-rose-500/10 border border-rose-500/35 px-3 py-2 text-xs text-rose-300">${invEsc(ds.error)}</div>` : ''}
      ${draftHtml}
      ${auditHtml}
    </section>`;
}

function matPriceToggleAutoOpen(checked) {
  if (!state.settings) state.settings = {};
  state.settings.autoEstimateUnvaluedOnOpen = !!checked;
  if (typeof saveState === 'function') saveState();
}

function matPriceDetailSetMethod(id, val) {
  const ds = matPriceDetailState[id] || (matPriceDetailState[id] = { busy: false, error: '', draft: null });
  ds.targetMethod = MAT_PRICE_VALUATION_METHODS.includes(val) ? val : 'standard_price';
  if (ds.draft) { ds.draft.valuationMethod = ds.targetMethod; ds.draft.adjusted = true; }
  if (typeof render === 'function') render();
}

function matPriceDetailEdit(id, field, rawVal) {
  const ds = matPriceDetailState[id];
  if (!ds || !ds.draft) return;
  if (field === 'priceInput' || field === 'priceUnit') {
    const cleaned = String(rawVal || '').replace(',', '.').trim();
    ds.draft[field] = cleaned === '' ? '' : Number(cleaned);
  } else {
    ds.draft[field] = String(rawVal || '');
  }
  ds.draft.adjusted = true;
  if (typeof render === 'function') render();
}

function matPriceDetailUseRevised(id) {
  const ds = matPriceDetailState[id];
  if (!ds || !ds.draft || !(ds.draft.plausibility && ds.draft.plausibility.revisedPrice > 0)) return;
  ds.draft.priceInput = ds.draft.plausibility.revisedPrice;
  ds.draft.adjusted = true;
  if (typeof render === 'function') render();
}

function matPriceDetailDiscard(id) {
  if (matPriceDetailState[id]) {
    matPriceDetailState[id].draft = null;
    matPriceDetailState[id].error = '';
  }
  if (typeof render === 'function') render();
}

async function matPriceDetailRun(id) {
  const m = matById(id);
  if (!m) return;
  const ds = matPriceDetailState[id] || (matPriceDetailState[id] = { busy: false, error: '', draft: null, targetMethod: matPriceResolveMethod(m) });
  if (ds.busy) return;
  ds.busy = true;
  ds.error = '';
  if (typeof render === 'function') render();
  try {
    const res = await matPriceEstimateForMaterials([id], { valuationMethod: ds.targetMethod });
    if (res.results.has(id)) {
      const r = res.results.get(id);
      ds.draft = { ...r, priceInput: r.suggestedPrice, adjusted: false };
    } else {
      ds.error = res.errors.get(id) || res.message || (typeof t === 'function' ? t('mp.errDetailFailed') : 'Preisermittlung fehlgeschlagen.');
    }
  } finally {
    ds.busy = false;
    if (typeof render === 'function') render();
  }
}

async function matPriceDetailCheckCurrent(id) {
  const m = matById(id);
  if (!m) return;
  const it = matInvItem(m);
  const per100 = matPriceCurrentPer100(m, it);
  if (!(per100 > 0)) return;
  const uInfo = matPriceDefaultUnitInfo(m, it);
  const priceInUnit = uInfo.isMass ? Math.round(per100 * 10 * 100) / 100 : Math.round((per100 / 100) * 100) / 100;
  const ds = matPriceDetailState[id] || (matPriceDetailState[id] = { busy: false, error: '', draft: null, targetMethod: matPriceResolveMethod(m, it) });
  ds.draft = {
    materialId: id,
    suggestedPrice: priceInUnit,
    priceInput: priceInUnit,
    currency: m.priceCurrency || 'EUR',
    priceUnit: uInfo.priceUnit,
    unit: uInfo.unit,
    valuationMethod: ds.targetMethod,
    confidence: 1,
    rationale: typeof t === 'function' ? t('mp.currentPriceRationale') : 'Aktuell hinterlegter Materialpreis zur Plausibilitäts-Nachbewertung.',
    referenceMaterialIds: [],
    plausibility: { status: 'pruefen', triggeredCriteria: [], summary: typeof t === 'function' ? t('mp.checking') : 'Wird geprüft …', revisedPrice: null },
    adjusted: false
  };
  await matPriceDetailRecheck(id);
}

async function matPriceDetailRecheck(id) {
  const ds = matPriceDetailState[id];
  if (!ds || !ds.draft || ds.busy) return;
  const d = ds.draft;
  const valCheck = matPriceValidateSaveInput({ price: d.priceInput, priceUnit: d.priceUnit, currency: d.currency, unit: d.unit, valuationMethod: d.valuationMethod });
  if (!valCheck.ok) { ds.error = valCheck.errors.join(' '); if (typeof render === 'function') render(); return; }
  ds.busy = true;
  ds.error = '';
  if (typeof render === 'function') render();
  try {
    const res = await matPricePlausibilityCheck([{
      materialId: id,
      price: valCheck.normalized.price,
      priceUnit: valCheck.normalized.priceUnit,
      unit: valCheck.normalized.unit,
      currency: valCheck.normalized.currency,
      valuationMethod: valCheck.normalized.valuationMethod
    }]);
    if (res.ok && res.results.has(id)) {
      d.plausibility = res.results.get(id);
    } else {
      ds.error = res.message || (typeof t === 'function' ? t('mp.errPlausFailed') : 'Plausibilitätsprüfung fehlgeschlagen.');
    }
  } finally {
    ds.busy = false;
    if (typeof render === 'function') render();
  }
}

function matPriceDetailAccept(id) {
  const ds = matPriceDetailState[id];
  if (!ds || !ds.draft) return;
  const d = ds.draft;
  const res = matPriceApplyToMaterial(id, {
    price: d.priceInput,
    priceUnit: d.priceUnit,
    currency: d.currency,
    unit: d.unit,
    valuationMethod: d.valuationMethod,
    confidence: d.confidence,
    rationale: d.rationale,
    plausibility: d.plausibility,
    referenceMaterialIds: d.referenceMaterialIds,
    adjusted: d.adjusted
  });
  if (!res.ok) {
    ds.error = res.errors.join(' ');
    if (typeof render === 'function') render();
    return;
  }
  delete matPriceDetailState[id];
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('mp.savedToast') : 'Materialpreis übernommen und gespeichert.');
  if (typeof render === 'function') render();
}

// ---------- Übergeordnete Massenfunktion (Batch & Plausibilitäts-Nachbewertung) ----------

let matPriceBatch = null;

function matPriceBatchOpen() {
  matEnsureState();
  matPriceBatch = {
    q: '',
    category: 'all',
    statusFilter: 'unvalued', // 'unvalued' | 'all' | 'approx' | 'flagged'
    methodFilter: 'all',
    targetMethod: 'auto',
    selected: new Set(),
    proposals: new Map(), // materialId -> { ...validated, priceInput, adjusted, state: 'ok'|'warn'|'error'|'saved', errorMsg }
    busy: false,
    progressDone: 0,
    progressTotal: 0,
    abortCtrl: null,
    bannerError: ''
  };
  // Alle unbewerteten vorauswählen
  matPriceListUnvalued().forEach(m => matPriceBatch.selected.add(m.id));
  matPriceBatchRender();
}

function matPriceBatchFilteredRows() {
  if (!matPriceBatch) return [];
  const q = typeof invNormalizeText === 'function' ? invNormalizeText(matPriceBatch.q) : String(matPriceBatch.q || '').toLowerCase();
  return (state.materials || []).filter(m => {
    if (!m || m.materialType !== 'RAW') return false;
    const it = matInvItem(m);
    if (it && typeof invIsActiveItem === 'function' && !invIsActiveItem(it)) return false;
    const unvalued = matPriceIsUnvalued(m, it);
    const prop = matPriceBatch.proposals.get(m.id);
    const pStatus = (prop && prop.plausibility && prop.plausibility.status) || (m.priceAudit && m.priceAudit.plausibilityStatus) || '';
    if (matPriceBatch.statusFilter === 'unvalued' && !unvalued && !prop) return false;
    if (matPriceBatch.statusFilter === 'no_proposal' && (prop || !unvalued)) return false;
    if (matPriceBatch.statusFilter === 'approx' && !(Number(m.estPricePer100) > 0)) return false;
    if (matPriceBatch.statusFilter === 'flagged' && !['pruefen', 'unplausibel'].includes(pStatus)) return false;

    const catId = it && typeof invItemCategory === 'function' ? invItemCategory(it) : 'other';
    if (matPriceBatch.category !== 'all' && catId !== matPriceBatch.category) return false;

    const effMethod = (prop && prop.valuationMethod) || matPriceResolveMethod(m, it, matPriceBatch.targetMethod);
    if (matPriceBatch.methodFilter !== 'all' && effMethod !== matPriceBatch.methodFilter) return false;

    if (q) {
      const hay = typeof invNormalizeText === 'function' ? invNormalizeText(m.name + ' ' + (m.brand || '')) : (m.name || '').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'de'));
}

function matPriceBatchClose() {
  if (matPriceBatch && matPriceBatch.abortCtrl) {
    try { matPriceBatch.abortCtrl.abort(); } catch (e) {}
  }
  matPriceBatch = null;
  if (typeof closeModal === 'function') closeModal();
}

function matPriceBatchRender() {
  if (!matPriceBatch) return;
  const b = matPriceBatch;
  const rows = matPriceBatchFilteredRows();
  const selCount = rows.filter(m => b.selected.has(m.id)).length;
  const propList = rows.map(m => b.proposals.get(m.id)).filter(Boolean);
  const plausibleCount = propList.filter(p => p.plausibility && p.plausibility.status === 'plausibel' && p.state !== 'saved').length;
  const validPropCount = propList.filter(p => p.state !== 'saved' && matPriceValidateSaveInput({ price: p.priceInput, priceUnit: p.priceUnit, currency: p.currency, unit: p.unit, valuationMethod: p.valuationMethod }).ok).length;

  const cats = typeof INV_CATEGORIES !== 'undefined' ? INV_CATEGORIES : [];
  const pct = b.progressTotal > 0 ? Math.round((b.progressDone / b.progressTotal) * 100) : 0;

  const rowsHtml = rows.length ? rows.map(m => {
    const it = matInvItem(m);
    const checked = b.selected.has(m.id);
    const prop = b.proposals.get(m.id);
    const uInfo = matPriceDefaultUnitInfo(m, it);
    const escId = invEsc(m.id);
    const catId = it && typeof invItemCategory === 'function' ? invItemCategory(it) : 'other';
    const catLabel = typeof invCategoryById === 'function' ? (invCategoryById(catId).label || catId) : catId;
    const curPer100 = matPriceCurrentPer100(m, it);

    let propHtml = '';
    if (prop) {
      const valCheck = matPriceValidateSaveInput({ price: prop.priceInput, priceUnit: prop.priceUnit, currency: prop.currency, unit: prop.unit, valuationMethod: prop.valuationMethod });
      const critHtml = (prop.plausibility.triggeredCriteria || []).map(c =>
        `<span class="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[9px] text-zinc-300">${matPriceCriteriaLabel(c)}</span>`
      ).join('');
      propHtml = `
        <div class="mt-2 pt-2 border-t border-zinc-800 space-y-1.5">
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <div class="flex items-center gap-1.5 flex-wrap">
              ${matPriceRenderPlausibilityBadge(prop.plausibility.status)}
              <span class="text-[10px] text-zinc-400">${matPriceMethodLabel(prop.valuationMethod)} · ${Math.round((prop.confidence || 0) * 100)}%</span>
              ${prop.state === 'saved' ? `<span class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">${typeof t === 'function' ? t('mp.savedBadge') : 'Gespeichert'}</span>` : ''}
            </div>
            <div class="flex items-center gap-1">
              <input type="text" inputmode="decimal" value="${String(prop.priceInput).replace('.', ',')}" oninput="matPriceBatchEdit('${escId}', this.value)"
                class="w-20 px-2 py-1 rounded-lg bg-zinc-950 border ${valCheck.ok ? 'border-zinc-700' : 'border-rose-500'} text-xs text-white text-right focus:outline-none focus:border-cyan-500" />
              <span class="text-[10px] text-zinc-400">${invEsc(prop.currency)} / ${prop.priceUnit} ${invEsc(prop.unit)}</span>
            </div>
          </div>
          <div class="text-[10px] text-zinc-400">${invEsc(prop.plausibility.summary)}</div>
          ${critHtml ? `<div class="flex flex-wrap gap-1">${critHtml}</div>` : ''}
          ${!valCheck.ok ? `<div class="text-[10px] text-rose-400">${invEsc(valCheck.errors.join(' '))}</div>` : ''}
          ${prop.errorMsg ? `<div class="text-[10px] text-rose-400">${invEsc(prop.errorMsg)}</div>` : ''}
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            ${prop.plausibility.revisedPrice > 0 ? `<button type="button" onclick="matPriceBatchUseRevised('${escId}')" class="px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-[10px] font-semibold">${typeof t === 'function' ? t('mp.btnApplyFix', { price: invEur(prop.plausibility.revisedPrice) }) : `Korrektur ${invEur(prop.plausibility.revisedPrice)} übernehmen`}</button>` : '<span></span>'}
            <div class="flex items-center gap-1">
              ${prop.state !== 'saved' ? `<button type="button" onclick="matPriceBatchAcceptOne('${escId}')" ${!valCheck.ok ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-zinc-950 text-[10px] font-semibold">${typeof t === 'function' ? t('mp.btnApply') : 'Übernehmen'}</button>` : ''}
              <button type="button" onclick="matPriceBatchDiscardOne('${escId}')" class="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px]">${typeof t === 'function' ? t('mp.btnDiscard') : 'Verwerfen'}</button>
            </div>
          </div>
        </div>`;
    }

    return `
      <div class="rounded-2xl bg-zinc-900/90 border ${prop && prop.plausibility.status === 'unplausibel' ? 'border-rose-500/40' : 'border-border'} p-2.5">
        <div class="flex items-center gap-2">
          <input type="checkbox" class="accent-cyan-500 shrink-0" ${checked ? 'checked' : ''} onchange="matPriceBatchToggle('${escId}', this.checked)" />
          <div class="min-w-0 flex-1">
            <div class="text-xs font-semibold text-white truncate">${invEsc(m.name)}</div>
            <div class="text-[10px] text-zinc-400 truncate">${invEsc(catLabel)} · ${uInfo.baseUnit}${curPer100 > 0 ? (typeof t === 'function' ? t('mp.lblCurrent', { price: invEur(uInfo.isMass ? curPer100 * 10 : curPer100 / 100), unit: uInfo.isMass ? (uInfo.baseUnit === 'ml' ? 'l' : 'kg') : uInfo.baseUnit }) : ` · Aktuell: ${invEur(uInfo.isMass ? curPer100 * 10 : curPer100 / 100)}/${uInfo.isMass ? (uInfo.baseUnit === 'ml' ? 'l' : 'kg') : uInfo.baseUnit}`) : (typeof t === 'function' ? t('mp.lblUnvaluedDot') : ' · unbewertet')}</div>
          </div>
        </div>
        ${propHtml}
      </div>`;
  }).join('') : `<p class="text-xs text-zinc-500 text-center py-6">${typeof t === 'function' ? t('mp.emptyFilter') : 'Keine Materialien für diese Filterung.'}</p>`;

  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${typeof t === 'function' ? t('mp.batchTitle') : 'KI-Preisermittlung &amp; Plausibilität'}</h3>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('mp.batchSub') : 'Unbewertete Materialien im Batch ermitteln, gegen Peergruppen prüfen und gezielt übernehmen.'}</p>
        </div>
        <button type="button" onclick="matPriceBatchClose()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        <input type="text" value="${invEsc(b.q)}" oninput="matPriceBatch.q=this.value; matPriceBatchRender()" placeholder="${typeof t === 'function' ? t('mp.searchPh') : 'Suchen…'}"
          class="col-span-2 sm:col-span-1 px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-500" />
        <select onchange="matPriceBatch.statusFilter=this.value; matPriceBatchRender()" class="px-2 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-white outline-none">
          <option value="unvalued" ${b.statusFilter === 'unvalued' ? 'selected' : ''}>${typeof t === 'function' ? t('mp.fltUnvalued') : 'Nur unbewertete'}</option>
          <option value="no_proposal" ${b.statusFilter === 'no_proposal' ? 'selected' : ''}>Ohne Vorschlag / Offen</option>
          <option value="approx" ${b.statusFilter === 'approx' ? 'selected' : ''}>${typeof t === 'function' ? t('mp.fltApprox') : 'Mit Näherungspreis'}</option>
          <option value="flagged" ${b.statusFilter === 'flagged' ? 'selected' : ''}>${typeof t === 'function' ? t('mp.fltFlagged') : 'Auffällige Plausibilität'}</option>
          <option value="all" ${b.statusFilter === 'all' ? 'selected' : ''}>${typeof t === 'function' ? t('mp.fltAll') : 'Alle Rohmaterialien'}</option>
        </select>
        <select onchange="matPriceBatch.category=this.value; matPriceBatchRender()" class="px-2 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-white outline-none">
          <option value="all">${typeof t === 'function' ? t('mp.fltAllGroups') : 'Alle Gruppen'}</option>
          ${cats.map(c => `<option value="${invEsc(c.id)}" ${b.category === c.id ? 'selected' : ''}>${invEsc(c.label)}</option>`).join('')}
        </select>
        <select onchange="matPriceBatch.targetMethod=this.value; matPriceBatchRender()" class="px-2 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-white outline-none">
          <option value="auto" ${b.targetMethod === 'auto' ? 'selected' : ''}>${typeof t === 'function' ? t('mp.optAuto') : 'Bewertung: Auto'}</option>
          <option value="standard_price" ${b.targetMethod === 'standard_price' ? 'selected' : ''}>${typeof t === 'function' ? t('mp.method.standard_price') : 'Standardpreis'}</option>
          <option value="moving_average_price" ${b.targetMethod === 'moving_average_price' ? 'selected' : ''}>${typeof t === 'function' ? t('mp.optMovAvgShort') : 'Gleitender Ø-Preis'}</option>
        </select>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
        <span>${typeof t === 'function' ? t('mp.shownSelected', { shown: rows.length, sel: selCount }) : `${rows.length} angezeigt · <b>${selCount}</b> ausgewählt`}${b.proposals.size ? ` · <button type="button" onclick="matPriceBatch.statusFilter='no_proposal'; matPriceBatchRender()" class="text-amber-300 hover:underline font-semibold">${rows.filter(m => !b.proposals.has(m.id)).length} ohne Vorschlag</button>` : ''}</span>
        <div class="flex items-center gap-2">
          <button type="button" onclick="matPriceBatchSelectAll(true)" class="text-cyan-300 hover:underline">${typeof t === 'function' ? t('mp.btnSelectAll') : 'Alle wählen'}</button>
          <button type="button" onclick="matPriceBatchSelectAll(false)" class="text-zinc-400 hover:underline">${typeof t === 'function' ? t('mp.btnClearSel') : 'Auswahl aufheben'}</button>
        </div>
      </div>

      ${b.busy ? `
        <div class="rounded-xl bg-zinc-900 border border-cyan-500/35 p-2.5 space-y-1.5">
          <div class="flex items-center justify-between text-xs text-cyan-300">
            <span>${typeof t === 'function' ? t('mp.progressLabel', { done: b.progressDone, total: b.progressTotal }) : `Verarbeitung läuft: ${b.progressDone} / ${b.progressTotal}`}</span>
            <button type="button" onclick="if(matPriceBatch&&matPriceBatch.abortCtrl)matPriceBatch.abortCtrl.abort()" class="text-rose-300 hover:underline">${typeof t === 'function' ? t('mp.btnCancel') : 'Abbrechen'}</button>
          </div>
          <div class="h-1.5 rounded-full bg-zinc-800 overflow-hidden"><div class="h-full bg-cyan-400 transition-all" style="width:${pct}%"></div></div>
        </div>` : ''}

      ${b.bannerError ? `<div class="rounded-xl bg-rose-500/10 border border-rose-500/35 px-3 py-2 text-xs text-rose-300">${invEsc(b.bannerError)}</div>` : ''}

      <div class="space-y-1.5 max-h-[42vh] overflow-y-auto pr-0.5">${rowsHtml}</div>

      <div class="grid grid-cols-2 gap-1.5 pt-1">
        <button type="button" onclick="matPriceBatchRun()" ${b.busy || !selCount ? 'disabled' : ''} class="py-2.5 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-zinc-950 text-xs font-semibold transition">${typeof t === 'function' ? t('mp.btnRunBatch', { n: selCount }) : `KI-Preise ermitteln (${selCount})`}</button>
        <button type="button" onclick="matPriceBatchPlausibilityRun()" ${b.busy || !selCount ? 'disabled' : ''} class="py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 border border-zinc-700 text-zinc-200 text-xs font-semibold transition">${typeof t === 'function' ? t('mp.btnRunPlaus') : 'Plausibilität nachbewerten'}</button>
        <button type="button" onclick="matPriceBatchAcceptAll(true)" ${b.busy || !plausibleCount ? 'disabled' : ''} class="py-2 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-40 border border-emerald-500/40 text-emerald-200 text-xs font-semibold transition">${typeof t === 'function' ? t('mp.btnAcceptPlaus', { n: plausibleCount }) : `Plausible übernehmen (${plausibleCount})`}</button>
        <button type="button" onclick="matPriceBatchAcceptAll(false)" ${b.busy || !validPropCount ? 'disabled' : ''} class="py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 border border-border text-zinc-200 text-xs font-semibold transition">${typeof t === 'function' ? t('mp.btnAcceptValid', { n: validPropCount }) : `Alle gültigen übernehmen (${validPropCount})`}</button>
      </div>
    </div>`);
}

function matPriceBatchToggle(id, checked) {
  if (!matPriceBatch) return;
  if (checked) matPriceBatch.selected.add(id);
  else matPriceBatch.selected.delete(id);
  matPriceBatchRender();
}

function matPriceBatchSelectAll(flag) {
  if (!matPriceBatch) return;
  matPriceBatchFilteredRows().forEach(m => {
    if (flag) matPriceBatch.selected.add(m.id);
    else matPriceBatch.selected.delete(m.id);
  });
  matPriceBatchRender();
}

function matPriceBatchEdit(id, rawVal) {
  if (!matPriceBatch) return;
  const p = matPriceBatch.proposals.get(id);
  if (!p) return;
  const cleaned = String(rawVal || '').replace(',', '.').trim();
  p.priceInput = cleaned === '' ? '' : Number(cleaned);
  p.adjusted = true;
  p.errorMsg = '';
  matPriceBatchRender();
}

function matPriceBatchUseRevised(id) {
  if (!matPriceBatch) return;
  const p = matPriceBatch.proposals.get(id);
  if (!p || !(p.plausibility && p.plausibility.revisedPrice > 0)) return;
  p.priceInput = p.plausibility.revisedPrice;
  p.adjusted = true;
  matPriceBatchRender();
}

function matPriceBatchDiscardOne(id) {
  if (!matPriceBatch) return;
  matPriceBatch.proposals.delete(id);
  matPriceBatchRender();
}

function matPriceBatchAcceptOne(id) {
  if (!matPriceBatch) return;
  const p = matPriceBatch.proposals.get(id);
  if (!p) return;
  const res = matPriceApplyToMaterial(id, {
    price: p.priceInput,
    priceUnit: p.priceUnit,
    currency: p.currency,
    unit: p.unit,
    valuationMethod: p.valuationMethod,
    confidence: p.confidence,
    rationale: p.rationale,
    plausibility: p.plausibility,
    referenceMaterialIds: p.referenceMaterialIds,
    adjusted: p.adjusted
  });
  if (!res.ok) { p.errorMsg = res.errors.join(' '); matPriceBatchRender(); return; }
  p.state = 'saved';
  p.errorMsg = '';
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('mp.toastOneAccepted') : 'Preis übernommen.');
  matPriceBatchRender();
  if (typeof render === 'function') render();
}

function matPriceBatchAcceptAll(plausibleOnly = false) {
  if (!matPriceBatch) return;
  let saved = 0, skipped = 0;
  matPriceBatchFilteredRows().forEach(m => {
    const p = matPriceBatch.proposals.get(m.id);
    if (!p || p.state === 'saved') return;
    if (plausibleOnly && p.plausibility.status !== 'plausibel') return;
    const res = matPriceApplyToMaterial(m.id, {
      price: p.priceInput,
      priceUnit: p.priceUnit,
      currency: p.currency,
      unit: p.unit,
      valuationMethod: p.valuationMethod,
      confidence: p.confidence,
      rationale: p.rationale,
      plausibility: p.plausibility,
      referenceMaterialIds: p.referenceMaterialIds,
      adjusted: p.adjusted
    }, { skipSave: true });
    if (res.ok) { p.state = 'saved'; p.errorMsg = ''; saved++; }
    else { p.errorMsg = res.errors.join(' '); skipped++; }
  });
  if (saved && typeof saveState === 'function') saveState();
  if (typeof showToast === 'function') {
    const base = saved === 1 ? (typeof t === 'function' ? t('mp.toastOneAccepted') : '1 Preis übernommen') : (typeof t === 'function' ? t('mp.toastManyAccepted', { saved }) : `${saved} Preise übernommen`);
    showToast(`${base}${skipped ? (typeof t === 'function' ? t('mp.toastInvalidSuffix', { n: skipped }) : ` · ${skipped} ungültig`) : ''}`);
  }
  matPriceBatchRender();
  if (typeof render === 'function') render();
}

async function matPriceBatchRun() {
  if (!matPriceBatch || matPriceBatch.busy) return;
  const ids = matPriceBatchFilteredRows().filter(m => matPriceBatch.selected.has(m.id)).map(m => m.id);
  if (!ids.length) return;
  const b = matPriceBatch;
  b.busy = true;
  b.bannerError = '';
  b.progressDone = 0;
  b.progressTotal = ids.length;
  b.abortCtrl = new AbortController();
  matPriceBatchRender();

  const CHUNK = 10;
  try {
    for (let i = 0; i < ids.length; i += CHUNK) {
      if (b.abortCtrl.signal.aborted) break;
      const slice = ids.slice(i, i + CHUNK);
      const res = await matPriceEstimateForMaterials(slice, {
        valuationMethod: b.targetMethod,
        signal: b.abortCtrl.signal
      });
      if (res.code === 'NO_API_KEY') { b.bannerError = res.message; break; }
      if (res.code === 'CANCELLED') break;
      res.results.forEach((val, id) => {
        b.proposals.set(id, {
          ...val,
          priceInput: val.suggestedPrice,
          adjusted: false,
          state: val.plausibility.status === 'plausibel' ? 'ok' : 'warn',
          errorMsg: ''
        });
      });
      res.errors.forEach((errMsg, id) => {
        if (!b.proposals.has(id)) b.bannerError = errMsg;
      });
      b.progressDone = Math.min(ids.length, i + slice.length);
      matPriceBatchRender();
    }
  } finally {
    b.busy = false;
    b.abortCtrl = null;
    matPriceBatchRender();
  }
}

async function matPriceBatchPlausibilityRun() {
  if (!matPriceBatch || matPriceBatch.busy) return;
  const b = matPriceBatch;
  const rows = matPriceBatchFilteredRows().filter(m => b.selected.has(m.id));
  const entries = [];
  rows.forEach(m => {
    const p = b.proposals.get(m.id);
    if (p) {
      entries.push({
        materialId: m.id,
        price: Number(p.priceInput),
        priceUnit: Number(p.priceUnit),
        unit: p.unit,
        currency: p.currency,
        valuationMethod: p.valuationMethod
      });
    } else {
      const it = matInvItem(m);
      const per100 = matPriceCurrentPer100(m, it);
      if (per100 > 0) {
        const uInfo = matPriceDefaultUnitInfo(m, it);
        const priceInUnit = uInfo.isMass ? Math.round(per100 * 10 * 100) / 100 : Math.round((per100 / 100) * 100) / 100;
        entries.push({
          materialId: m.id,
          price: priceInUnit,
          priceUnit: uInfo.priceUnit,
          unit: uInfo.unit,
          currency: m.priceCurrency || 'EUR',
          valuationMethod: matPriceResolveMethod(m, it, b.targetMethod)
        });
      }
    }
  });
  if (!entries.length) {
    b.bannerError = typeof t === 'function' ? t('mp.errNoPlausSelected') : 'Keine Vorschläge oder bewerteten Preise zur Plausibilitätsprüfung ausgewählt.';
    matPriceBatchRender();
    return;
  }

  b.busy = true;
  b.bannerError = '';
  b.progressDone = 0;
  b.progressTotal = entries.length;
  b.abortCtrl = new AbortController();
  matPriceBatchRender();

  const CHUNK = 12;
  try {
    for (let i = 0; i < entries.length; i += CHUNK) {
      if (b.abortCtrl.signal.aborted) break;
      const slice = entries.slice(i, i + CHUNK);
      const res = await matPricePlausibilityCheck(slice, { signal: b.abortCtrl.signal });
      if (res.code === 'NO_API_KEY') { b.bannerError = res.message; break; }
      if (res.code === 'CANCELLED') break;
      if (!res.ok && res.message) b.bannerError = res.message;
      slice.forEach(e => {
        const plaus = res.results.get(e.materialId);
        if (!plaus) return;
        const existing = b.proposals.get(e.materialId);
        if (existing) {
          existing.plausibility = plaus;
          existing.state = plaus.status === 'plausibel' ? 'ok' : 'warn';
        } else {
          b.proposals.set(e.materialId, {
            materialId: e.materialId,
            suggestedPrice: e.price,
            priceInput: e.price,
            currency: e.currency,
            priceUnit: e.priceUnit,
            unit: e.unit,
            valuationMethod: e.valuationMethod,
            confidence: 1,
            rationale: typeof t === 'function' ? t('mp.existingPriceRationale') : 'Bestehender Preis nachbewertet.',
            referenceMaterialIds: [],
            plausibility: plaus,
            adjusted: false,
            state: plaus.status === 'plausibel' ? 'ok' : 'warn',
            errorMsg: ''
          });
        }
      });
      b.progressDone = Math.min(entries.length, i + slice.length);
      matPriceBatchRender();
    }
  } finally {
    b.busy = false;
    b.abortCtrl = null;
    matPriceBatchRender();
  }
}
