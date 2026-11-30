// =====================================================================
// Sport-Beleg- & Asset-Addon (Phase 1: account_tag-Split, Equipment-Assets, GI_ASSET_USAGE)
// Wird nach belege.js geladen und nutzt deren/ app.js' globale Helfer (state, saveState, openModal,
// invEsc, invEur, invRound, invNum, getActivityName, ...).
// Nur aktiv, wenn state.settings.modules.sportReceipts === true. Bei "Aus" bleiben alle Daten erhalten.
//
// Datenmodell (State fuel_and_flow_v4, wird per Supabase mitsynchronisiert):
//   state.settings.modules.sportReceipts : boolean
//   state.sportAssets    : [{ id, name, category, purchaseDate, purchasePrice, receiptId, targetLifeUnits,
//                             initialUnits, currentUnits, unitType, status, isPrimary, updatedAt }]
//   state.sportDocuments : [{ docId, docType: 'GI_ASSET_USAGE' | 'REVERSAL', postingDate, assetId, assetName,
//                             units (signiert), unitType, workoutId, refDocId, label, timestamp, isReversed }]
//     currentUnits ist immer abgeleitet: initialUnits + Σ units aller Belege des Assets (auch nach Sync-Merge).
//   state.purchases[].header / .splits : Finanz-Header + Positions-Splits je Kassenbon (Quelle für receipt_headers/_splits)
// =====================================================================

const SA_TAGS = {
  FOOD_STOCK: { label: 'Food', cons: 'STOCK', cls: 'bg-emerald-500 text-zinc-950' },
  SUPPLEMENT_STOCK: { label: 'Supplement', cons: 'STOCK', cls: 'bg-lime-400 text-zinc-950' },
  SPORT_GEAR: { label: 'Gear', cons: 'NON_FOOD', cls: 'bg-sky-400 text-zinc-950' },
  SPORT_EVENT: { label: 'Event', cons: 'NON_FOOD', cls: 'bg-violet-400 text-zinc-950' },
  MEDICAL_DIAGNOSTIC: { label: 'Medizin', cons: 'NON_FOOD', cls: 'bg-rose-400 text-zinc-950' },
  OTHER: { label: 'Sonstiges', cons: 'NON_FOOD', cls: 'bg-zinc-500 text-white' }
};
const SA_TAG_IDS = Object.keys(SA_TAGS);
const SA_CATEGORIES = ['Running', 'Surf', 'Gym', 'Other'];
const SA_DEFAULT_TARGET = { Running: 800, Surf: 150, Gym: 500, Other: 0 };

let saView = { mode: 'list', id: null };

// ---------- Grundlagen ----------
function saEnabled() {
  return !!(state && state.settings && state.settings.modules && state.settings.modules.sportReceipts === true);
}

function saEnsureState() {
  if (!state.settings || typeof state.settings !== 'object') state.settings = {};
  if (!state.settings.modules || typeof state.settings.modules !== 'object' || Array.isArray(state.settings.modules)) state.settings.modules = { sportReceipts: false };
  if (!Array.isArray(state.sportAssets)) state.sportAssets = [];
  if (!Array.isArray(state.sportDocuments)) state.sportDocuments = [];
}

function saToggleEnabled() {
  saEnsureState();
  state.settings.modules.sportReceipts = !saEnabled();
  saView = { mode: 'list', id: null };
  saveState();
  render();
  if (typeof openFoodTabSettingsModal === 'function') openFoodTabSettingsModal();
}

function saRenderSettingsToggle() {
  const on = saEnabled();
  return `
    <button type="button" onclick="saToggleEnabled()"
      class="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition ${
        on ? 'bg-sky-500/15 border-sky-500/45 text-white' : 'bg-zinc-900/90 border-border text-zinc-200 hover:bg-zinc-800'
      }">
      <div class="text-left min-w-0">
        <div class="text-xs font-semibold">Sport-Belege &amp; Equipment</div>
        <div class="text-[11px] text-zinc-400 mt-0.5">Konto-Tags je Bon-Position, Equipment mit Laufleistung, Finanz-Split</div>
      </div>
      <span class="px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 ${on ? 'bg-sky-400 text-zinc-950' : 'bg-zinc-800 text-zinc-400'}">${on ? 'An' : 'Aus'}</span>
    </button>
  `;
}

function saNewId(prefix) { return prefix + '_' + Date.now() + '_' + Math.floor(Math.random() * 1000); }
function saNum(v) { return Number(String(v == null ? '' : v).replace(',', '.')) || 0; }

// ---------- Konto-Tags (Bon-Scanner) ----------
function saNormalizeTag(rawTag, consumptionType) {
  const t = String(rawTag || '').toUpperCase();
  if (SA_TAGS[t]) return t;
  return consumptionType === 'NON_FOOD' ? 'OTHER' : 'FOOD_STOCK';
}

// Buchungsart (STOCK/DIRECT_FOOD/NON_FOOD) passend zum Tag; Direktverzehr bleibt unter FOOD_STOCK erhalten
function saTagToConsumption(tag, current) {
  if (tag === 'FOOD_STOCK') return current === 'DIRECT_FOOD' ? 'DIRECT_FOOD' : 'STOCK';
  return (SA_TAGS[tag] || SA_TAGS.OTHER).cons;
}

// Tag nach Änderung der Buchungsart konsistent halten
function saTagForConsumption(cons, currentTag) {
  if (cons === 'STOCK') return currentTag === 'SUPPLEMENT_STOCK' ? 'SUPPLEMENT_STOCK' : 'FOOD_STOCK';
  if (cons === 'DIRECT_FOOD') return 'FOOD_STOCK';
  return ['SPORT_GEAR', 'SPORT_EVENT', 'MEDICAL_DIAGNOSTIC', 'OTHER'].includes(currentTag) ? currentTag : 'OTHER';
}

function saSyncTag(it) {
  if (saEnabled() && it) it.accountTag = saTagForConsumption(it.consumptionType, it.accountTag);
}

function saReceiptPromptAddendum() {
  return `

ZUSÄTZLICH (Sport-Modul): Vergib je Position ein Feld accountTag:
  - "FOOD_STOCK": Lebensmittel (Vorrat oder Direktverzehr).
  - "SUPPLEMENT_STOCK": Nahrungsergänzung/Sporternährung (Protein, Kreatin, Elektrolyte, Riegel-Boxen, Gels). consumptionType dann "STOCK".
  - "SPORT_GEAR": langlebige Sportausrüstung (Laufschuhe, Surf-/Gym-Equipment, Zubehör). consumptionType dann "NON_FOOD".
  - "SPORT_EVENT": Wettkämpfe, Kurse, Tagespässe, Startgebühren. consumptionType dann "NON_FOOD".
  - "MEDICAL_DIAGNOSTIC": Leistungsdiagnostik, Physio, Check-ups. consumptionType dann "NON_FOOD".
  - "OTHER": alles andere (Haushalt, Drogerie, Pfand, Tüten) – wichtig bei Mischbons wie dm oder Decathlon.
  - taxRate: Mehrwertsteuersatz der Position in Prozent (7 oder 19; 0 wenn steuerfrei; weglassen, falls nicht erkennbar).`;
}

function saRenderTagChips(i, it) {
  if (!saEnabled()) return '';
  const cur = it.accountTag || saNormalizeTag('', it.consumptionType);
  return `<div class="flex flex-wrap gap-1" role="group" aria-label="Konto-Tag">${SA_TAG_IDS.map(t => `
      <button type="button" onclick="invDraftSet(${i}, 'accountTag', '${t}')" aria-pressed="${cur === t}"
        class="px-1.5 py-0.5 rounded-md text-[10px] font-semibold transition ${cur === t ? SA_TAGS[t].cls : 'bg-zinc-950 text-zinc-500 hover:text-white border border-zinc-800'}">${SA_TAGS[t].label}</button>`).join('')}</div>`;
}

// ---------- Finanz-Header & Splits ----------
function saBuildReceiptMeta(d, items, purId) {
  const buckets = new Map();
  let sum = 0;
  items.forEach(it => {
    const gross = invRound(Number(it.totalPrice) || 0, 2);
    const rate = it.taxRate === undefined || it.taxRate === null || it.taxRate === '' ? null : Number(it.taxRate);
    const tag = it.accountTag || 'OTHER';
    const key = tag + '|' + (rate === null ? '' : rate);
    const b = buckets.get(key) || { accountTag: tag, taxRate: rate, grossAmount: 0 };
    b.grossAmount = invRound(b.grossAmount + gross, 2);
    buckets.set(key, b);
    sum = invRound(sum + gross, 2);
  });
  const total = invRound(Number(d.totalAmount) || 0, 2) || sum;
  const rest = invRound(total - sum, 2);
  if (Math.abs(rest) >= 0.005) { // Rundung/nicht erkannte Zeilen → OTHER, damit Σ Splits = Bon-Summe
    const k = 'OTHER|';
    const b = buckets.get(k) || { accountTag: 'OTHER', taxRate: null, grossAmount: 0 };
    b.grossAmount = invRound(b.grossAmount + rest, 2);
    buckets.set(k, b);
  }
  const splits = [...buckets.values()].filter(b => Math.abs(b.grossAmount) >= 0.005).map(b => ({
    accountTag: b.accountTag,
    grossAmount: b.grossAmount,
    netAmount: b.taxRate === null ? b.grossAmount : invRound(b.grossAmount / (1 + b.taxRate / 100), 2),
    taxRate: b.taxRate
  }));
  return {
    header: { id: purId, merchant: d.store, date: d.date, totalAmount: total, currency: 'EUR', imageRef: '' },
    splits
  };
}

// ---------- Equipment-Assets ----------
function saGuessCategory(name, billCategory) {
  const s = String(name || '').toLowerCase();
  if (/laufschuh|running|trail|joggen|schuh|asics|hoka|brooks|saucony|laufuhr|pulsuhr/.test(s)) return 'Running';
  if (/surf|wing|kite|neopren|wetsuit|segel|finne|leash|\bsup\b|board|trapez/.test(s)) return 'Surf';
  if (/hantel|kettlebell|yoga|matte|widerstandsband|gurt|bank|scheibe|gym/.test(s)) return 'Gym';
  return 'Other';
}

function saUnitTypeFor(category) { return category === 'Running' ? 'km' : 'sessions'; }

function saAssetCreate(fields) {
  saEnsureState();
  const category = SA_CATEGORIES.includes(fields.category) ? fields.category : 'Other';
  const a = {
    id: saNewId('ast'),
    name: String(fields.name || 'Equipment').trim() || 'Equipment',
    category,
    purchaseDate: fields.purchaseDate || getTodayStr(),
    purchasePrice: Math.max(0, invRound(Number(fields.purchasePrice) || 0, 2)),
    receiptId: fields.receiptId || '',
    targetLifeUnits: Math.max(0, Number(fields.targetLifeUnits) || 0),
    initialUnits: Math.max(0, Number(fields.initialUnits) || 0),
    currentUnits: Math.max(0, Number(fields.initialUnits) || 0),
    unitType: fields.unitType === 'km' || fields.unitType === 'sessions' ? fields.unitType : saUnitTypeFor(category),
    status: 'ACTIVE',
    isPrimary: false,
    updatedAt: new Date().toISOString()
  };
  const hasPrimary = state.sportAssets.some(x => x.status === 'ACTIVE' && x.category === a.category && x.unitType === a.unitType && x.isPrimary);
  a.isPrimary = !hasPrimary;
  state.sportAssets.push(a);
  return a;
}

function saCreateAssetsFromReceipt(items, purId, date) {
  saEnsureState();
  let n = 0;
  items.forEach(it => {
    if (it.accountTag !== 'SPORT_GEAR') return;
    const qty = Math.max(1, Math.min(5, Math.round(Number(it.quantity) || 1)));
    const unitPrice = (Number(it.totalPrice) || 0) / qty;
    const category = saGuessCategory(it.name, it.category);
    for (let k = 0; k < qty; k++) {
      saAssetCreate({ name: it.name, category, purchaseDate: date, purchasePrice: unitPrice, receiptId: purId, targetLifeUnits: SA_DEFAULT_TARGET[category] });
      n++;
    }
  });
  return n;
}

function saRecalc(asset, docs = state.sportDocuments) {
  const sum = (docs || []).reduce((s, d) => s + (d.assetId === asset.id ? Number(d.units) || 0 : 0), 0);
  asset.currentUnits = Math.max(0, invRound((Number(asset.initialUnits) || 0) + sum, 2));
}

// Für den Sync-Merge (arbeitet auf dem übergebenen Stand, nicht auf dem globalen state)
function saRecalcAll(st) {
  (st.sportAssets || []).forEach(a => saRecalc(a, st.sportDocuments));
}

function saAssetFind(id) { return (state.sportAssets || []).find(a => a.id === id) || null; }

// Kosten je Einheit (km / Session): purchasePrice / currentUnits
function saCostPerUnit(a) {
  return a.currentUnits > 0 && a.purchasePrice > 0 ? a.purchasePrice / a.currentUnits : null;
}

function saPrimaryAsset(category, unitType) {
  const pool = (state.sportAssets || []).filter(a => a.status === 'ACTIVE' && a.category === category && a.unitType === unitType);
  return pool.find(a => a.isPrimary) || pool.sort((x, y) => String(y.purchaseDate).localeCompare(String(x.purchaseDate)))[0] || null;
}

// ---------- Buchungen (GI_ASSET_USAGE / REVERSAL) ----------
function saNextDocId(dateStr) {
  const prefix = 'SD-' + String(dateStr || getTodayStr()).replace(/-/g, '') + '-';
  let max = 0;
  (state.sportDocuments || []).forEach(d => {
    const id = String(d.docId || '');
    if (id.startsWith(prefix)) max = Math.max(max, parseInt(id.slice(prefix.length), 10) || 0);
  });
  return prefix + String(max + 1).padStart(4, '0');
}

function saPostUsage(asset, units, { date, workoutId = '', label = '' } = {}) {
  saEnsureState();
  const u = invRound(Number(units) || 0, 2);
  if (!asset || !(u > 0)) return null;
  const doc = {
    docId: saNextDocId(date),
    docType: 'GI_ASSET_USAGE',
    postingDate: date || getTodayStr(),
    assetId: asset.id,
    assetName: asset.name,
    units: u,
    unitType: asset.unitType,
    workoutId,
    label,
    timestamp: new Date().toISOString(),
    isReversed: false
  };
  state.sportDocuments.unshift(doc);
  saRecalc(asset);
  asset.updatedAt = doc.timestamp;
  return doc;
}

function saReverseDoc(docId, label = '') {
  const orig = (state.sportDocuments || []).find(d => d.docId === docId);
  if (!orig || orig.isReversed || orig.docType !== 'GI_ASSET_USAGE') return null;
  const rev = {
    ...orig,
    docId: saNextDocId(getTodayStr()),
    docType: 'REVERSAL',
    units: -orig.units,
    refDocId: orig.docId,
    label: label || `Storno ${orig.docId}`,
    timestamp: new Date(Math.max(Date.now(), Date.parse(orig.timestamp) + 1)).toISOString(),
    isReversed: false
  };
  orig.isReversed = true;
  state.sportDocuments.unshift(rev);
  const a = saAssetFind(orig.assetId);
  if (a) { saRecalc(a); a.updatedAt = rev.timestamp; }
  return rev;
}

// Workout → Asset-Kategorie & Menge
function saWorkoutUsage(w) {
  const name = `${w.title || ''} ${typeof getActivityName === 'function' ? getActivityName(w.activityId) : ''}`;
  if (w.type === 'cardio' && /lauf|jogg|run|trail/i.test(name) && Number(w.distance) > 0) return { category: 'Running', unitType: 'km', units: Number(w.distance) };
  if (/surf|wing|kite|\bsup\b|wind/i.test(name)) return { category: 'Surf', unitType: 'sessions', units: 1 };
  if (w.type === 'strength') return { category: 'Gym', unitType: 'sessions', units: 1 };
  return null;
}

function saActiveUsageDocs(workoutId) {
  return (state.sportDocuments || []).filter(d => d.workoutId === workoutId && d.docType === 'GI_ASSET_USAGE' && !d.isReversed);
}

// Nach Speichern/Ändern eines Workouts: Verbrauch auf das primäre Asset buchen (idempotent)
function saSyncWorkout(w) {
  if (!saEnabled() || !w || !w.id) return;
  saEnsureState();
  const want = saWorkoutUsage(w);
  const asset = want ? saPrimaryAsset(want.category, want.unitType) : null;
  const units = want ? invRound(want.units, 2) : 0;
  const existing = saActiveUsageDocs(w.id);
  if (asset && existing.length === 1 && existing[0].assetId === asset.id && existing[0].units === units && existing[0].postingDate === w.date) return;
  existing.forEach(d => saReverseDoc(d.docId, `Storno ${d.docId}: Workout geändert`));
  if (asset) saPostUsage(asset, units, { date: w.date, workoutId: w.id, label: `${w.title || 'Workout'} ${w.date}` });
}

// Beim Löschen eines Workouts immer zurückbuchen (auch bei deaktiviertem Modul – Datenkonsistenz)
function saReverseWorkout(workoutId) {
  if (!workoutId || !Array.isArray(state.sportDocuments)) return;
  saActiveUsageDocs(workoutId).forEach(d => saReverseDoc(d.docId, `Storno ${d.docId}: Workout gelöscht`));
}

// Beim Löschen eines Bons: Assets ohne Nutzung entfernen, genutzte behalten (Beleg-Bezug lösen)
function saOnPurchaseDeleted(purId) {
  if (!Array.isArray(state.sportAssets)) return;
  state.sportAssets = state.sportAssets.filter(a => {
    if (a.receiptId !== purId) return true;
    const used = (state.sportDocuments || []).some(d => d.assetId === a.id);
    if (used || a.initialUnits > 0) { a.receiptId = ''; a.updatedAt = new Date().toISOString(); return true; }
    if (typeof markDeletedId === 'function') markDeletedId(a.id);
    return false;
  });
}

// ---------- Sport-Tab-Einstieg ----------
function saRenderSportButton() {
  if (!saEnabled()) return '';
  return `<button type="button" onclick="saOpenModal()" title="Equipment" aria-label="Equipment"
    class="px-2.5 py-1.5 flex items-center gap-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-sky-300 hover:text-white text-xs font-medium transition shrink-0"><span>🎽 Equipment</span></button>`;
}

// ---------- Equipment-Modal ----------
function saOpenModal() {
  if (!saEnabled()) return;
  saEnsureState();
  saView = { mode: 'list', id: null };
  saRender();
}

function saFmtUnits(a, v) { return `${invRound(v, 1)} ${a.unitType === 'km' ? 'km' : 'Sessions'}`; }

function saAssetCardHtml(a) {
  const cpu = saCostPerUnit(a);
  const pct = a.targetLifeUnits > 0 ? Math.min(100, Math.round(a.currentUnits / a.targetLifeUnits * 100)) : 0;
  const warn = a.targetLifeUnits > 0 && a.currentUnits >= a.targetLifeUnits * 0.9;
  const retired = a.status === 'RETIRED';
  const id = invEsc(a.id);
  return `
    <div class="rounded-2xl border ${retired ? 'border-zinc-800 bg-zinc-950/60 opacity-75' : 'border-border bg-zinc-900/90'} p-3 space-y-2">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="text-sm font-semibold text-white truncate">${invEsc(a.name)}${a.isPrimary && !retired ? ' <span class="text-[10px] text-sky-300 font-bold">★ primär</span>' : ''}</div>
          <div class="text-[10px] text-zinc-500">${invEsc(a.category)} · gekauft ${invEsc(a.purchaseDate)} · ${invEur(a.purchasePrice)}${retired ? ' · ausgemustert' : ''}</div>
        </div>
        <div class="text-right shrink-0">
          <div class="text-xs font-bold text-white">${saFmtUnits(a, a.currentUnits)}</div>
          <div class="text-[10px] ${cpu === null ? 'text-zinc-600' : 'text-emerald-300'}">${cpu === null ? '– € je ' + (a.unitType === 'km' ? 'km' : 'Session') : invEur(cpu) + ' je ' + (a.unitType === 'km' ? 'km' : 'Session')}</div>
        </div>
      </div>
      ${a.targetLifeUnits > 0 ? `
        <div>
          <div class="h-1.5 rounded-full bg-zinc-800 overflow-hidden"><div class="h-full ${warn ? 'bg-amber-400' : 'bg-sky-400'}" style="width:${pct}%"></div></div>
          <div class="mt-0.5 text-[10px] ${warn ? 'text-amber-300' : 'text-zinc-500'}">${pct}% von ${saFmtUnits(a, a.targetLifeUnits)}${warn ? ' – bald ersetzen' : ''}</div>
        </div>` : ''}
      <div class="flex flex-wrap gap-1.5">
        ${retired ? '' : `<button type="button" onclick="saShow('usage','${id}')" class="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 text-[11px] font-semibold">+ ${a.unitType === 'km' ? 'km' : 'Session'}</button>`}
        ${retired ? '' : `<button type="button" onclick="saSetPrimary('${id}')" class="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px]">Primär</button>`}
        <button type="button" onclick="saShow('form','${id}')" class="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px]">Bearbeiten</button>
        <button type="button" onclick="saToggleRetire('${id}')" class="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px]">${retired ? 'Reaktivieren' : 'Ausmustern'}</button>
        <button type="button" onclick="saDeleteAsset('${id}')" class="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-rose-500/30 text-rose-300 text-[11px]">Löschen</button>
      </div>
    </div>`;
}

function saInputCls() { return 'mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-sky-400'; }

function saRender() {
  saEnsureState();
  const head = (title, sub) => `
      <div class="flex items-start justify-between gap-2">
        <div><h3 class="text-base font-semibold text-white">${title}</h3><p class="text-[11px] text-zinc-400">${sub}</p></div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>`;
  let body = '';
  if (saView.mode === 'usage') {
    const a = saAssetFind(saView.id);
    if (!a) { saView = { mode: 'list', id: null }; return saRender(); }
    body = `${head('Nutzung buchen', invEsc(a.name))}
      <div class="grid grid-cols-2 gap-1.5">
        <label class="text-[10px] text-zinc-500">${a.unitType === 'km' ? 'Kilometer' : 'Sessions'}
          <input id="saUsageUnits" type="text" inputmode="decimal" value="${a.unitType === 'km' ? '' : '1'}" class="${saInputCls()}"></label>
        <label class="text-[10px] text-zinc-500">Datum
          <input id="saUsageDate" type="date" value="${getTodayStr()}" class="${saInputCls()}"></label>
      </div>
      <div class="flex gap-2">
        <button type="button" onclick="saShow('list')" class="flex-1 py-2 rounded-2xl bg-zinc-900 border border-border text-zinc-300 text-xs font-semibold">Abbrechen</button>
        <button type="button" onclick="saSaveUsage('${invEsc(a.id)}')" class="flex-1 py-2 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold">Buchen</button>
      </div>`;
  } else if (saView.mode === 'form') {
    const a = saView.id ? saAssetFind(saView.id) : null;
    const v = a || { name: '', category: 'Running', purchaseDate: getTodayStr(), purchasePrice: '', targetLifeUnits: SA_DEFAULT_TARGET.Running, currentUnits: 0, unitType: 'km' };
    body = `${head(a ? 'Equipment bearbeiten' : 'Neues Equipment', 'Laufleistung wird bei Läufen automatisch aufs primäre Asset gebucht.')}
      <div class="space-y-2">
        <label class="block text-[10px] text-zinc-500">Name<input id="saFName" type="text" value="${invEsc(v.name)}" class="${saInputCls()}"></label>
        <div class="grid grid-cols-2 gap-1.5">
          <label class="text-[10px] text-zinc-500">Kategorie
            <select id="saFCat" class="${saInputCls()}">${SA_CATEGORIES.map(c => `<option ${c === v.category ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
          <label class="text-[10px] text-zinc-500">Einheit
            <select id="saFUnit" class="${saInputCls()}"><option value="km" ${v.unitType === 'km' ? 'selected' : ''}>km</option><option value="sessions" ${v.unitType === 'sessions' ? 'selected' : ''}>Sessions</option></select></label>
          <label class="text-[10px] text-zinc-500">Kaufdatum<input id="saFDate" type="date" value="${invEsc(v.purchaseDate)}" class="${saInputCls()}"></label>
          <label class="text-[10px] text-zinc-500">Preis (€)<input id="saFPrice" type="text" inputmode="decimal" value="${v.purchasePrice}" class="${saInputCls()}"></label>
          <label class="text-[10px] text-zinc-500">Ziel-Lebensdauer (0 = ohne)<input id="saFTarget" type="text" inputmode="decimal" value="${v.targetLifeUnits}" class="${saInputCls()}"></label>
          <label class="text-[10px] text-zinc-500">Aktueller Stand<input id="saFCur" type="text" inputmode="decimal" value="${v.currentUnits}" class="${saInputCls()}"></label>
        </div>
      </div>
      <div class="flex gap-2">
        <button type="button" onclick="saShow('list')" class="flex-1 py-2 rounded-2xl bg-zinc-900 border border-border text-zinc-300 text-xs font-semibold">Abbrechen</button>
        <button type="button" onclick="saSaveForm('${a ? invEsc(a.id) : ''}')" class="flex-1 py-2 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold">Speichern</button>
      </div>`;
  } else {
    const sorted = [...state.sportAssets].sort((x, y) => (x.status === 'RETIRED') - (y.status === 'RETIRED') || String(y.purchaseDate).localeCompare(String(x.purchaseDate)));
    body = `${head('Equipment', 'Laufleistung, Nutzung &amp; Kosten je km / Session')}
      <div class="space-y-2 max-h-[58vh] overflow-y-auto pr-0.5">${sorted.map(saAssetCardHtml).join('') || '<p class="text-xs text-zinc-500">Noch kein Equipment. Scanne einen Bon mit Tag „Gear“ oder lege es manuell an.</p>'}</div>
      <button type="button" onclick="saShow('form')" class="w-full py-2.5 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 font-semibold text-xs transition">+ Equipment anlegen</button>`;
  }
  openModal(`<div class="space-y-3">${body}</div>`);
}

function saShow(mode, id = null) { saView = { mode, id }; saRender(); }

function saVal(id) { const el = document.getElementById(id); return el ? el.value : ''; }

function saSaveUsage(id) {
  const a = saAssetFind(id);
  if (!a) return;
  const units = saNum(saVal('saUsageUnits'));
  if (!(units > 0)) { showToast('Bitte einen Wert > 0 eingeben.'); return; }
  saPostUsage(a, units, { date: saVal('saUsageDate') || getTodayStr(), label: 'Manuelle Buchung' });
  saveState();
  render();
  showToast(`✓ ${saFmtUnits(a, units)} auf ${a.name} gebucht`);
  saShow('list');
}

function saSaveForm(id) {
  const name = saVal('saFName').trim();
  if (!name) { showToast('Bitte einen Namen eingeben.'); return; }
  const f = {
    name, category: saVal('saFCat'), unitType: saVal('saFUnit'), purchaseDate: saVal('saFDate') || getTodayStr(),
    purchasePrice: saNum(saVal('saFPrice')), targetLifeUnits: saNum(saVal('saFTarget'))
  };
  const cur = Math.max(0, saNum(saVal('saFCur')));
  const a = id ? saAssetFind(id) : null;
  if (a) {
    Object.assign(a, { ...f, purchasePrice: Math.max(0, invRound(f.purchasePrice, 2)), targetLifeUnits: Math.max(0, f.targetLifeUnits), updatedAt: new Date().toISOString() });
    // Stand manuell korrigiert → Anfangsbestand so anpassen, dass initialUnits + Σ Belege = Eingabe
    const docSum = (state.sportDocuments || []).reduce((s, d) => s + (d.assetId === a.id ? Number(d.units) || 0 : 0), 0);
    a.initialUnits = invRound(cur - docSum, 2);
    saRecalc(a);
  } else {
    saAssetCreate({ ...f, initialUnits: cur });
  }
  saveState();
  render();
  saShow('list');
}

function saSetPrimary(id) {
  const a = saAssetFind(id);
  if (!a) return;
  const now = new Date().toISOString();
  state.sportAssets.forEach(x => {
    if (x.category === a.category && x.unitType === a.unitType && x.isPrimary) { x.isPrimary = false; x.updatedAt = now; }
  });
  a.isPrimary = true; a.updatedAt = now;
  saveState();
  saRender();
}

function saToggleRetire(id) {
  const a = saAssetFind(id);
  if (!a) return;
  a.status = a.status === 'RETIRED' ? 'ACTIVE' : 'RETIRED';
  if (a.status === 'RETIRED') a.isPrimary = false;
  a.updatedAt = new Date().toISOString();
  saveState();
  saRender();
}

function saDeleteAsset(id) {
  const a = saAssetFind(id);
  if (!a) return;
  showConfirmDialog({
    title: 'Equipment löschen?',
    message: a.name,
    detail: 'Das Asset und seine Nutzungsbuchungen werden entfernt. Zum Behalten lieber „Ausmustern“ verwenden.',
    confirmLabel: 'Löschen', danger: true,
    onConfirm: () => {
      state.sportAssets = state.sportAssets.filter(x => x.id !== id);
      state.sportDocuments = (state.sportDocuments || []).filter(d => d.assetId !== id);
      if (typeof markDeletedId === 'function') markDeletedId(id);
      saveState();
      render();
      saShow('list');
    }
  });
}
