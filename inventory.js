// =====================================================================
// Einkaufsarchiv & Warenwirtschaft (Kassenbon-Scanner, Lager, Bewertung)
// Wird nach app.js geladen und nutzt dessen globale Helfer (state, saveState,
// openModal, closeModal, showToast, ensureDayLog, escapeHtmlAttr, ...).
//
// Datenmodell (im State fuel_and_flow_v4, wird per Supabase mitsynchronisiert):
//   state.settings.inventoryEnabled : boolean
//   state.purchases                 : [{ id, date, store, totalAmount, foodAmount, items:[...], createdAt }]
//   state.inventory                 : { [foodId]: { foodId, name, unit, currentGrams, avgPricePer100g,
//                                                   totalValue, minThresholdGrams, lastUpdated } }
//   state.receiptAliases            : { [normalizedBonText]: { foodId, packSizeGrams, consType: 'STOCK'|'DIRECT_FOOD' } }
//   log.entries[].inv               : [{ k, g, v, sv }]  Verbrauchsbuchung je Tages-Eintrag
//        k = foodId, g = vom Bestand abgezogene Menge, v = Verbrauchswert (€), sv = vom Lagerwert abgezogen (€)
// =====================================================================

const INV_RECEIPT_MAX_WIDTH = 1200;
const INV_RECEIPT_MAX_HEIGHT = 3600; // Bons sind lang und schmal – Höhe darf größer sein als die Breite
const INV_RECEIPT_TIMEOUT_MS = 45000;
const INV_RECEIPT_PDF_MAX_BYTES = 12 * 1024 * 1024; // 12 MB Rohdatei (~16 MB Base64, sicher unter Gemini-Limit)
const INV_RECEIPT_IMG_MAX_BYTES = 25 * 1024 * 1024;
const INV_RECEIPT_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif,application/pdf,.pdf';
const INV_MATCH_THRESHOLD = 0.6;

let invTab = 'stock'; // 'stock' | 'archive' | 'stats'
let invStockFilter = '';
let invStockInStockOnly = false;
let invStockLowOnly = false;
let invStockNoPriceOnly = false;
let invDraft = null;
let invScanRunId = 0;
let invLastReceiptImg = null;
let invArchiveQ = '';
let invArchiveMonth = '';
let invArchiveOpenId = '';

// ---------- Grundlagen ----------
function invEnabled() {
  return typeof isModuleEnabled === 'function' ? isModuleEnabled('inventory') : false;
}

function invEnsureState() {
  if (!state.settings || typeof state.settings !== 'object') state.settings = {};
  if (!Array.isArray(state.purchases)) state.purchases = [];
  if (!state.inventory || typeof state.inventory !== 'object' || Array.isArray(state.inventory)) state.inventory = {};
  if (!state.receiptAliases || typeof state.receiptAliases !== 'object' || Array.isArray(state.receiptAliases)) state.receiptAliases = {};
  if (!Array.isArray(state.invWaste)) state.invWaste = [];
  if (!Array.isArray(state.invMoves)) state.invMoves = [];
  if (!Array.isArray(state.materialDocuments)) state.materialDocuments = [];
  if (!Array.isArray(state.inventoryCounts)) state.inventoryCounts = [];
}

function invToggleEnabled() {
  invEnsureState();
  if (typeof setModuleEnabled === 'function') {
    setModuleEnabled('inventory', !invEnabled());
  }
  if (typeof openFoodTabSettingsModal === 'function') openFoodTabSettingsModal();
}

function invNum(v, fallback = 0) {
  const n = parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : fallback;
}

function invRound(n, d = 2) {
  const f = Math.pow(10, d);
  return Math.round((Number(n) || 0) * f) / f;
}

function invEur(n) {
  return (Number(n) || 0).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { style: 'currency', currency: 'EUR' });
}

function invEsc(s) {
  return escapeHtmlAttr(s);
}

const INV_DISCRETE_UNITS = ['Stk', 'Blatt', 'WL', 'Tabs', 'Gänge', 'Tropfen', 'Hub'];

function invNormUnit(u) {
  const s = String(u || '').trim().toLowerCase();
  if (s === 'ml' || s === 'l' || s === 'liter') return 'ml';
  if (s === 'blatt' || s === 'blätter' || s === 'blaetter' || s === 'sheet' || s === 'sheets') return 'Blatt';
  if (s === 'wl' || s === 'waschladung' || s === 'waschladungen') return 'WL';
  if (s === 'tabs' || s === 'tab') return 'Tabs';
  if (s === 'gänge' || s === 'gaenge' || s === 'gang') return 'Gänge';
  if (s === 'tropfen' || s === 'tr.' || s === 'tr') return 'Tropfen';
  if (s === 'hub' || s === 'hübe' || s === 'huebe' || s === 'spritzer' || s === 'sprühstoß' || s === 'sprühstöße' || s === 'spruehstoss' || s === 'spruehstoesse') return 'Hub';
  if (s === 'stk' || s === 'stk.' || s === 'st' || s === 'piece' || s === 'pieces' || s === 'pc' || s === 'pcs' || s === 'stück' || s === 'stueck' || s === 'x' || s === '×' || s === 'tablette' || s === 'tabletten' || s === 'kapsel' || s === 'kapseln') return 'Stk';
  return 'g';
}

// Effektive Gebindemenge bei Wareneingang: Abtropfgewicht (drainedWeight) überschreibt Brutto-Gebindegröße
function invEffectivePackGrams(invItem, rawPackGrams) {
  const raw = Math.max(0, Number(rawPackGrams) || 0);
  if (!invItem || !(Number(invItem.drainedWeight) > 0)) return raw;
  const defPack = Number(invItem.defaultPackSize) || 0;
  if (defPack <= 0 || Math.abs(raw - defPack) <= Math.max(5, defPack * 0.05)) {
    return Number(invItem.drainedWeight);
  }
  return raw;
}

function invIsDiscreteUnit(u) {
  return INV_DISCRETE_UNITS.includes(invNormUnit(u));
}

function invFmtGrams(g, unit) {
  const u = invNormUnit(unit);
  if (invIsDiscreteUnit(u)) {
    const raw = Number(g) || 0;
    const dec = (Math.abs(raw) > 0 && Math.abs(raw) < 0.01) ? 3 : 2;
    const n = invRound(raw, dec);
    return `${n.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: dec })} ${u}`;
  }
  const n = Math.round(Number(g) || 0);
  if (Math.abs(n) >= 1000) return `${(n / 1000).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} ${u === 'ml' ? 'l' : 'kg'}`;
  return `${n} ${u}`;
}

function invMonthKey(dateStr) {
  return String(dateStr || '').slice(0, 7);
}

// ---------- Namens-Normalisierung & Fuzzy-Match ----------
const INV_STOPWORDS = new Set([
  'bio', 'ja', 'gut', 'guenstig', 'und', 'mit', 'von', 'the', 'fuer', 'aus', 'vom', 'der', 'die', 'das',
  'zart', 'zarte', 'frisch', 'frische', 'natur', 'classic', 'original', 'xxl', 'stueck', 'packung'
]);

function invNormalizeText(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function invStem(tok) {
  if (tok.length > 5) return tok.replace(/(en|er|es)$/, '');
  if (tok.length > 4) return tok.replace(/[ens]$/, '');
  return tok;
}

function invTokens(s) {
  const out = new Set();
  invNormalizeText(s).split(' ').forEach(t => {
    if (t.length < 3 || /^\d+$/.test(t) || INV_STOPWORDS.has(t)) return;
    // Mengenangaben wie 500g / 1l überspringen
    if (/^\d+(g|kg|ml|l|er)$/.test(t)) return;
    out.add(invStem(t));
  });
  return out;
}

function invSlug(name) {
  return invNormalizeText(name).replace(/\s+/g, '-').slice(0, 60) || ('item-' + Date.now());
}

function invScoreNames(a, b) {
  const A = invTokens(a);
  const B = invTokens(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach(t => { if (B.has(t)) inter++; });
  if (!inter) return 0;
  const containment = inter / Math.min(A.size, B.size);
  const jaccard = inter / (A.size + B.size - inter);
  return 0.6 * containment + 0.4 * jaccard;
}

function invFindMatch(name) {
  invEnsureState();
  const slug = invSlug(name);
  const direct = state.inventory[slug];
  if (direct && invIsActiveItem(direct)) return direct;
  let best = null;
  let bestScore = 0;
  Object.values(state.inventory).forEach(it => {
    if (!invIsActiveItem(it)) return;
    const sc = invScoreNames(name, it.name);
    if (sc > bestScore) { best = it; bestScore = sc; }
  });
  return bestScore >= INV_MATCH_THRESHOLD ? best : null;
}

// ---------- Bewegungsjournal & Schätz-Erkennung ----------
// Journal nur für Bewegungen, die sonst nirgends stehen (manueller Zugang, Inventur, Neubewertung).
// Bon-Zugänge (purchases), Verbrauch (entry.inv) und Verderb (invWaste) sind bereits eigene Datenquellen.
function invMove(type, key, grams, value, note = '') {
  invEnsureState();
  state.invMoves.push({
    id: 'mv_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    date: getTodayStr(), ts: new Date().toISOString(), type, key,
    grams: invRound(Number(grams) || 0, 1), value: invRound(Number(value) || 0, 4), note
  });
}

function invPurchasedKeys() {
  const set = new Set();
  (state.purchases || []).forEach(p => (p.items || []).forEach(it => { if (it.invKey) set.add(it.invKey); }));
  return set;
}

// Bewerteter Artikel ohne echten Bon-Preis (KI-/Open-Prices-Schätzung). Ältere Artikel ohne Flag: kein Bon vorhanden.
function invIsEstimated(it, purchasedKeys) {
  if (!it || !(Number(it.totalValue) > 0)) return false;
  if (typeof it.valueEst === 'boolean') return it.valueEst;
  return !(purchasedKeys || invPurchasedKeys()).has(it.foodId);
}

// Korrekturlauf: geschätzten Bestand zum echten Bon-Preis neu bewerten
function invRevalue(it, per100, note) {
  const old = Number(it.totalValue) || 0;
  const nv = invRound((Number(it.currentGrams) / 100) * per100, 4);
  it.totalValue = nv;
  it.avgPricePer100g = invRound(per100, 4);
  it.valueEst = false;
  it.lastUpdated = new Date().toISOString();
  invMove('revalue', it.foodId, 0, nv - old, note);
}

// ---------- Bestandslogik (gleitender Durchschnittspreis) ----------
function invGetOrCreateItem(key, name, unit) {
  invEnsureState();
  if (!state.inventory[key]) {
    if (state._deletedIds) delete state._deletedIds['inv:' + key]; // früher gelöschten Artikel wieder zulassen
    const item = {
      foodId: key,
      name: String(name || key).trim(),
      unit: invNormUnit(unit),
      currentGrams: 0,
      avgPricePer100g: 0,
      totalValue: 0,
      minThresholdGrams: 0,
      status: 'active',
      archived: false,
      is_deleted: false,
      deleted_at: null,
      lastUpdated: new Date().toISOString()
    };
    if (typeof resolvePieceTracking === 'function') {
      const pt = resolvePieceTracking({ item, unit: item.unit });
      if (pt.track) {
        item.trackDiscreteUnits = true;
        item.pieceCountAuto = true;
        if (pt.suggestedUnitSize > 0) {
          item.unitSize = pt.suggestedUnitSize;
          item.unit_weight_g = pt.suggestedUnitSize;
        }
        if (pt.suggestedUnitLabel && pt.suggestedUnitLabel !== 'Stück') {
          item.unitLabel = pt.suggestedUnitLabel;
        }
      }
    }
    state.inventory[key] = item;
  } else if (typeof invIsActiveItem === 'function' && !invIsActiveItem(state.inventory[key])) {
    invSetItemStatus(state.inventory[key], 'active');
  }
  return state.inventory[key];
}

// Stammsatz für Direktverzehr-Artikel (Bäcker, Coffee to go …): kein Bestand, aber Name, Nährwerte je 100 g
// und Kaufhistorie sind auf der Artikelseite abrufbar. Ein bestehender Lagerartikel wird nur wiederverwendet.
// Rückgabe: Artikelschlüssel (state.inventory) – wird am Log-Eintrag als directKey abgelegt.
// est = true: Werte stammen aus einer Schätzung (KI-Eintrag, Rezeptzutat) und gelten nur als Näherung.
function invEnsureDirectItem({ name, key, unit, grams, kcal, p, c, f, est = false } = {}) {
  invEnsureState();
  const k = key || invSlug(name);
  const it = invGetOrCreateItem(k, name, unit);
  const g = Number(grams) || 0;
  if ((!it.nutr || (est && it.nutr.est)) && g > 0 && Number(kcal) > 0) {
    const per = v => invRound(((Number(v) || 0) / g) * 100, 1);
    const v = { kcal100: Math.round((Number(kcal) / g) * 100), p100: per(p), c100: per(c), f100: per(f) };
    if (est) invSetEstNutr(it, v, 'Schätzung aus Eintrag/Rezept', 0.5);
    else it.nutr = { ...v, src: 'KI-Schätzung (Bon)', auto: true };
  }
  if (!it.nutr) invGuessNutrLocal(it); // sonst wenigstens ein Näherungswert aus der lokalen Datenbank
  return k;
}

// ---------- Näherungswerte für Nährwerte ----------
// Artikel ohne gepflegte Nährwerte bekommen eine Näherung (nutr.est = true, nutr.estScore = Ähnlichkeit 0..1).
// Exakte Werte (Barcode, Nährwerttabelle, manuell) werden nie überschrieben. Eine Näherung wird ersetzt, sobald ein ähnlicher
// Artikel exakt erfasst wird (invRefineNutrition) oder eine bessere Näherung vorliegt.
function invSetEstNutr(it, v, src, score) {
  if (!it || !v) return false;
  let kcal = Number(v.kcal100) || 0;
  const p = Number(v.p100) || 0, c = Number(v.c100) || 0, f = Number(v.f100) || 0;
  if (!(kcal > 0)) kcal = Math.round(p * 4 + c * 4 + f * 9);
  if (!(kcal > 0)) return false;
  if (it.nutr && !it.nutr.est) return false; // exakte Werte bleiben
  if (it.nutr && it.nutr.est && !(score > (Number(it.nutr.estScore) || 0))) return false;
  it.nutr = { kcal100: Math.round(kcal), p100: invRound(p, 1), c100: invRound(c, 1), f100: invRound(f, 1), src, auto: true, est: true, estScore: invRound(score, 2) };
  it.lastUpdated = new Date().toISOString();
  return true;
}

// Schätzung aus der lokalen Lebensmitteldatenbank (synchron). Deckel 0,55, damit jeder ähnliche exakte Scan (≥ 0,6) sie ersetzt.
function invGuessNutrLocal(it) {
  if (!it || it.nutr || it.nonFood || typeof getLocalFoodMatches !== 'function') return false;
  try {
    const clean = String(it.name || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
    const tokens = invNormalizeText(clean).split(' ').filter(t => t.length >= 4).sort((a, b) => b.length - a.length);
    for (const q of [clean, ...tokens]) {
      // Bestandsartikel ohne Nährwerte (u. a. der Artikel selbst) taugen nicht als Schätzquelle
      const res = (getLocalFoodMatches(q) || []).filter(r => Number(r.kcal100) > 0);
      if (!res.length) continue;
      let best = res[0], bs = 0;
      res.forEach(r => { const sc = invScoreNames(clean, r.name); if (sc > bs) { bs = sc; best = r; } });
      const score = Math.min(0.55, Math.max(0.3, bs) * (q === clean ? 1 : 0.8));
      return invSetEstNutr(it, best, `Datenbank (Schätzung): ${best.name}`, score);
    }
  } catch (e) {}
  return false;
}

// Online-Näherung (Open Food Facts / USDA, danach KI-Fallback) für Artikel ohne Nährwerte, höchstens alle 7 Tage je Artikel.
function invSaveLsCache(lsKey, cache, maxEntries = 300) {
  try {
    const keys = Object.keys(cache || {});
    if (keys.length > maxEntries) {
      const pruned = {};
      keys.slice(-maxEntries).forEach(k => { pruned[k] = cache[k]; });
      cache = pruned;
    }
    const json = JSON.stringify(cache);
    if (typeof safeLocalStorageSet === 'function') safeLocalStorageSet(lsKey, json);
    else localStorage.setItem(lsKey, json);
  } catch (e) {}
}

const INV_NUTR_AI_LS = 'fuel_and_flow_inv_nutr_ai';
let invNutrLiveRunning = false;
let invNutrAiRunning = false;

async function invAiNutritionBatch(names) {
  const lsKey = typeof GEMINI_KEY_STORAGE === 'string' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key';
  const apiKey = (localStorage.getItem(lsKey) || '').trim();
  if (!apiKey || !Array.isArray(names) || !names.length || typeof invCallGemini !== 'function') return {};
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(INV_NUTR_AI_LS) || '{}') || {}; } catch (e) {}
  const out = {};
  const todo = [];
  names.forEach(n => {
    const k = invNormalizeText(n);
    if (k && cache[k] && Number(cache[k].kcal100) > 0) out[n] = cache[k];
    else if (n && !todo.includes(n)) todo.push(n);
  });
  if (todo.length) {
    const schema = {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              kcal100: { type: 'number' },
              p100: { type: 'number' },
              c100: { type: 'number' },
              f100: { type: 'number' }
            },
            required: ['name', 'kcal100', 'p100', 'c100', 'f100']
          }
        }
      },
      required: ['items']
    };
    const CHUNK = 30;
    for (let i = 0; i < todo.length; i += CHUNK) {
      const slice = todo.slice(i, i + CHUNK);
      const prompt = (typeof invIsEs === 'function' && invIsEs())
        ? `Valores nutricionales medios por cada 100 g o 100 ml para cada uno de estos alimentos. Para cada nombre exactamente como se ha entregado, devuelve kcal100, p100 (proteína g), c100 (carbohidratos g) y f100 (grasa g):\n${JSON.stringify(slice)}`
        : `Durchschnittliche Nährwerte pro 100 g bzw. 100 ml für jedes dieser Lebensmittel. Gib für jeden Namen exakt so, wie übergeben, kcal100, p100 (Protein g), c100 (Kohlenhydrate g) und f100 (Fett g) zurück:\n${JSON.stringify(slice)}`;
      const res = await invCallGemini(apiKey, [{ text: prompt }], schema, null);
      (res && res.items || []).forEach(r => {
        const orig = slice.find(n => n === r.name) || slice.find(n => invNormalizeText(n) === invNormalizeText(r.name));
        if (!orig) return;
        const p100 = Math.max(0, Math.min(100, invNum(r.p100, 0)));
        const c100 = Math.max(0, Math.min(100, invNum(r.c100, 0)));
        const f100 = Math.max(0, Math.min(100, invNum(r.f100, 0)));
        let kcal100 = Math.max(0, Math.min(950, invNum(r.kcal100, 0)));
        if (!(kcal100 > 0) && (p100 > 0 || c100 > 0 || f100 > 0)) kcal100 = Math.round(p100 * 4 + c100 * 4 + f100 * 9);
        if (kcal100 > 0) {
          const val = { kcal100: Math.round(kcal100), p100: invRound(p100, 1), c100: invRound(c100, 1), f100: invRound(f100, 1) };
          out[orig] = val;
          cache[invNormalizeText(orig)] = val;
        }
      });
    }
    invSaveLsCache(INV_NUTR_AI_LS, cache);
  }
  return out;
}

async function invAiNutrFill(keys, max = 30) {
  if (invNutrAiRunning || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 0;
  const lsKey = typeof GEMINI_KEY_STORAGE === 'string' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key';
  if (!(localStorage.getItem(lsKey) || '').trim()) return 0;
  invNutrAiRunning = true;
  let n = 0;
  try {
    const todo = (keys || []).map(k => state.inventory && state.inventory[k])
      .filter(it => it && !it.nutr && !it.nonFood && (Date.now() - (Number(it.nutrAiTried) || 0)) > 7 * 86400000)
      .slice(0, max);
    if (!todo.length) return 0;
    todo.forEach(it => { it.nutrAiTried = Date.now(); });
    try {
      const est = await invAiNutritionBatch(todo.map(it => it.name));
      todo.forEach(it => {
        if (!it.nutr && est[it.name] && invSetEstNutr(it, est[it.name], 'KI-Schätzung (Gemini)', 0.45)) n++;
      });
    } catch (e) {}
    if (n || todo.length) saveState();
    if (n && typeof currentTab !== 'undefined' && currentTab === 'inventory' && typeof render === 'function') render();
  } finally { invNutrAiRunning = false; }
  return n;
}

async function invNutrLiveFill(keys, max = 8) {
  if (invNutrLiveRunning || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 0;
  invNutrLiveRunning = true;
  let n = 0;
  try {
    if (typeof searchFoodsLive === 'function') {
      const todo = (keys || []).map(k => state.inventory && state.inventory[k]).filter(it => it && !it.nutr && !it.nonFood && (Date.now() - (Number(it.nutrTried) || 0)) > 7 * 86400000).slice(0, max);
      for (const it of todo) {
        it.nutrTried = Date.now();
        try {
          const clean = String(it.name).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\b\d{8,14}\b/g, '').trim() || it.name;
          const res = (await searchFoodsLive(clean)) || [];
          let best = null, bs = 0;
          res.forEach(r => { if (!(Number(r.kcal100) > 0)) return; const sc = invScoreNames(clean, r.name); if (sc > bs) { bs = sc; best = r; } });
          if (best && bs >= 0.34 && !it.nutr && invSetEstNutr(it, best, `${best.source || 'Datenbank'} (Schätzung): ${best.name}`, Math.min(0.55, bs))) n++;
        } catch (e) {}
      }
      if (n || todo.length) saveState();
    }
    const stillMissing = (keys || []).filter(k => state.inventory && state.inventory[k] && !state.inventory[k].nutr && !state.inventory[k].nonFood);
    if (stillMissing.length) n += await invAiNutrFill(stillMissing);
  } finally { invNutrLiveRunning = false; }
  return n;
}

// Exakte Werte (Barcode, Nährwerttabelle) auf ähnliche Artikel ohne exakte Nährwerte übertragen.
// Gleicher Name (Ähnlichkeit ≥ 0,99) gilt als derselbe Artikel und bekommt die Werte als exakt, sonst als verbesserte Näherung.
function invRefineNutrition(name, n, srcLabel, exceptKey) {
  if (!invEnabled() || !name || !n || !(Number(n.kcal100) > 0)) return 0;
  invEnsureState();
  let cnt = 0;
  Object.values(state.inventory).forEach(it => {
    if (!it || it.foodId === exceptKey) return;
    if (it.nutr && !it.nutr.est) return; // exakte Werte nie überschreiben
    const sc = invScoreNames(name, it.name);
    if (sc < INV_MATCH_THRESHOLD) return;
    if (sc >= 0.99) {
      it.nutr = { kcal100: Math.round(Number(n.kcal100)), p100: Number(n.p100) || 0, c100: Number(n.c100) || 0, f100: Number(n.f100) || 0, src: srcLabel, auto: true };
      it.lastUpdated = new Date().toISOString();
      cnt++;
    } else if (invSetEstNutr(it, n, `${srcLabel}: ${name} (ähnlich)`, sc)) cnt++;
  });
  if (cnt) {
    saveState();
    if (typeof showToast === 'function') setTimeout(() => showToast(`≈ Nährwerte von ${cnt} ähnlichen Artikeln aktualisiert`), 2800);
  }
  return cnt;
}

// Einmal je Start: Artikel ohne Nährwerte bekommen eine Näherung (lokal sofort, online im Hintergrund)
function invFillMissingNutrition() {
  if (!invEnabled() || !state.inventory) return;
  const missing = Object.values(state.inventory).filter(it => it && invIsActiveItem(it) && !it.nutr && !it.nonFood);
  if (!missing.length) return;
  let changed = false;
  missing.forEach(it => { if (invGuessNutrLocal(it)) changed = true; });
  if (changed) saveState();
  invNutrLiveFill(missing.filter(it => !it.nutr).map(it => it.foodId));
}
document.addEventListener('DOMContentLoaded', () => { setTimeout(() => { try { invFillMissingNutrition(); } catch (e) {} }, 1500); });

// ---------- Direktverzehr: erst Barcode, dann Bon ----------
// Barcode-Scan loggt sofort mit exakten Nährwerten (Eintrag mit receiptPending). Der Bon verknüpft später per
// invSaveDraft: Beleg + Direktverzehr-Materialbeleg, ohne zweiten Log-Eintrag.
function invLogDirectFromBarcode(food, amount, unit, dateStr, unitSize = 0) {
  if (!invEnabled() || !food || typeof ensureDayLog !== 'function') return null;
  invEnsureState();
  const u = invNormUnit(unit);
  const isDisc = invIsDiscreteUnit(u);
  const qty = Math.max(isDisc ? 0.01 : 1, Number(amount) || 0);
  const us = Number(unitSize) || Number(food.unit_weight_g || food.unitSize) || 0;
  const effG = isDisc ? (us > 0 ? qty * us : qty * 100) : qty;
  const f = effG / 100;
  const kcal = Math.round((Number(food.kcal100) || 0) * f);
  const p = Math.round((Number(food.p100) || 0) * f * 10) / 10;
  const c = Math.round((Number(food.c100) || 0) * f * 10) / 10;
  const fat = Math.round((Number(food.f100) || 0) * f * 10) / 10;
  const key = invEnsureDirectItem({ name: food.name, unit: u, grams: isDisc ? 1 : 100, ...(us > 0 ? { unitSize: us } : {}), kcal: food.kcal100, p: food.p100, c: food.c100, f: food.f100 });
  const it = state.inventory[key];
  if (typeof resolveOrCreateMaterial === 'function') {
    try { resolveOrCreateMaterial({ name: food.name, barcode: food.ean, unit: u, ...(us > 0 ? { unitSize: us } : {}), invKey: key, per100: food }); } catch (e) {}
  }
  // exakte Barcode-Werte ersetzen eine reine Schätzung, überschreiben aber keine gepflegten Werte
  if (it && (!it.nutr || it.nutr.auto)) {
    it.nutr = { kcal100: Math.round(Number(food.kcal100) || 0), p100: Number(food.p100) || 0, c100: Number(food.c100) || 0, f100: Number(food.f100) || 0, src: 'Barcode', auto: true };
  }
  const log = ensureDayLog(dateStr || getTodayStr());
  const amtLabel = isDisc ? `${qty.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} ${u}` : `${qty}${u}`;
  const entry = {
    id: 'ent_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    name: `${food.name} (${amtLabel})`,
    kcal, p, c, f: fat,
    directKey: key,
    receiptPending: true,
    directGrams: effG,
    skipHouseholdWaste: true,
    isToGo: true,
    ...(food.ean ? { ean: String(food.ean) } : {})
  };
  log.entries.push(entry);
  // Beleg sofort: unbewertet (Bon folgt) bzw. Firma zahlt (kein Bon erwartet); der Bon ersetzt ihn später durch einen bewerteten Beleg
  entry.invItems = [{ name: food.name, grams: qty, unit: u, ...(us > 0 ? { unitSize: us } : {}) }];
  if (invConsumptionMode() === 'COMPANY') {
    entry.payer = 'company';
    delete entry.receiptPending;
    invPostEntryDirect(entry, entry.invItems, 'COMPANY');
  } else {
    invPostEntryDirect(entry, entry.invItems, 'UNVALUED');
  }
  saveState();
  return entry;
}

// Direktverzehr-Einträge ohne Beleg (letzte 14 Tage), neueste zuerst
function invOpenReceiptEntries(days = 14) {
  const out = [];
  const logs = (state && state.logs) || {};
  const cutStr = typeof getPastDateStr === 'function' ? getPastDateStr(days) : (() => { const c = new Date(); c.setDate(c.getDate() - days); return c.toISOString().slice(0, 10); })();
  Object.keys(logs).forEach(date => {
    if (date < cutStr) return;
    ((logs[date] && logs[date].entries) || []).forEach(e => {
      if (e && e.receiptPending && e.directKey) out.push({ id: e.id, date, name: e.name, kcal: e.kcal, directKey: e.directKey, grams: Number(e.directGrams) || 0 });
    });
  });
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

let invLastSnackUndo = null;

function invFindEntryById(id) {
  const logs = (state && state.logs) || {};
  for (const date of Object.keys(logs)) {
    const e = ((logs[date] && logs[date].entries) || []).find(x => x && x.id === id);
    if (e) return e;
  }
  return null;
}

function invShowSnackUndoToast() {
  if (!invLastSnackUndo || !invLastSnackUndo.entries.length) return;
  if (typeof showUndoToast === 'function') {
    showUndoToast(invLastSnackUndo.label, 'invUndoLastSnackAction()');
  } else if (typeof showToast === 'function') {
    showToast(`✓ ${invLastSnackUndo.label}`);
  }
}

function invUndoLastSnackAction(reopenModal = false) {
  if (typeof hideUndoToast === 'function') hideUndoToast();
  if (!invLastSnackUndo || !Array.isArray(invLastSnackUndo.entries) || !invLastSnackUndo.entries.length) return;
  const snackModalOpen = !!document.querySelector('[data-snacks-modal="1"]');
  const linkModalOpen = !!document.querySelector('[data-link-receipt-modal="1"]');
  let restored = 0;
  invLastSnackUndo.entries.forEach(item => {
    const e = invFindEntryById(item.id);
    if (!e) return;
    if (item.kind === 'company') {
      invRevertEntry(e);
      if (item.hadPayer) e.payer = item.hadPayer; else delete e.payer;
      if (item.hadDcDocId && Array.isArray(item.items) && item.items.length) {
        invPostEntryDirect(e, item.items, 'UNVALUED');
      }
    }
    if (item.hadNoReceipt) e.noReceipt = true; else delete e.noReceipt;
    e.receiptPending = true;
    restored++;
  });
  invLastSnackUndo = null;
  if (restored) saveState();
  if (typeof render === 'function') render();
  if (reopenModal || snackModalOpen) invOpenSnacksModal();
  else if (linkModalOpen) openReceiptScanModal('link');
  if (typeof showToast === 'function') {
    showToast(restored ? '↺ Rückgängig gemacht' : 'Nichts zum Zurücknehmen');
  }
}

// „Ohne Beleg abschließen“: Eintrag und Kalorien bleiben, der Beleg wird nicht mehr erwartet.
// Der unbewertete Direktverzehr-Beleg vom Scan bleibt bestehen, es wird nur kein Bon mehr erwartet.
function invCloseWithoutReceipt(id) {
  const e = invFindOpenEntry(id);
  if (!e) return;
  invLastSnackUndo = {
    label: `„${e.name || 'Eintrag'}“ ohne Beleg abgeschlossen`,
    entries: [{ id: e.id, kind: 'noReceipt', hadNoReceipt: !!e.noReceipt }]
  };
  delete e.receiptPending;
  e.noReceipt = true;
  saveState();
  invOpenSnacksModal();
  invShowSnackUndoToast();
}

// „Firma zahlt“ für offene Barcode-Einträge: der unbewertete Beleg wird storniert, ein Firma-zahlt-Beleg (0 €) ersetzt ihn.
function invBookFreeEntries(ids) {
  invEnsureState();
  let n = 0;
  const pairs = [];
  const undoEntries = [];
  let lastName = '';
  (ids || []).forEach(id => {
    const e = invFindOpenEntry(id);
    if (!e) return;
    const items = Array.isArray(e.invItems) && e.invItems.length
      ? e.invItems
      : [{ name: String(e.name || '').replace(/\s*\([^)]*\)\s*$/, ''), grams: Number(e.directGrams) || 0 }];
    const snap = {
      id: e.id,
      kind: 'company',
      hadNoReceipt: !!e.noReceipt,
      hadPayer: e.payer || null,
      hadDcDocId: e.dcDocId || null,
      items: items.map(it => ({ ...it }))
    };
    invRevertEntry(e);
    if (invPostEntryDirect(e, items, 'COMPANY')) {
      e.payer = 'company';
      delete e.receiptPending;
      n++;
      lastName = e.name || 'Eintrag';
      pairs.push({ entry: e, items });
      undoEntries.push(snap);
    }
  });
  if (n) {
    invLastSnackUndo = {
      label: n === 1 ? `„${lastName}“ als Firma zahlt gebucht` : `${n} Einträge als Firma zahlt gebucht`,
      entries: undoEntries
    };
    saveState();
  }
  invOpenSnacksModal();
  if (n) invShowSnackUndoToast();
  else if (typeof showToast === 'function') showToast('Nichts zu buchen');
  invOfferOrphanCleanup(pairs);
}

// ---------- Beleg nachbuchen / ändern (Ausnahme) ----------
// Normalerweise entsteht der Beleg automatisch beim Loggen. Dieser Dialog ist für ältere Einträge ohne Beleg
// und zum Umstellen eines Belegs: Firma zahlt (0 €), außer Haus (unbewertet) oder mit Einzelpreis.
// Log-Einträge und Kalorien bleiben unverändert.
let invNb = null; // { date, mode: 'free'|'unvalued'|'price', sel: {id:true}, price: {id:'4,90'}, store }

// Alle Einträge eines Tages; `blocked` nennt den Grund, falls ein Eintrag nicht geändert werden kann
// (Lagerabgang oder Bon gebucht, offener Barcode-Snack), `doc` die aktuelle Bewertungsart des Direktverzehr-Belegs.
function invNbRows(date) {
  const entries = (state.logs && state.logs[date] && state.logs[date].entries) || [];
  return entries.filter(e => e && e.id).map(e => {
    let grams = 0, unit = 'g';
    const items = Array.isArray(e.invItems) ? e.invItems : [];
    if (items.length) grams = items.reduce((s, it) => s + (Number(it.grams) || 0), 0);
    const m = String(e.name || '').match(/\((\d+(?:[.,]\d+)?)\s*(g|ml)\)\s*$/i);
    if (m) { if (!grams) grams = parseFloat(m[1].replace(',', '.')); unit = m[2].toLowerCase(); }
    const name = String(e.name || 'Eintrag').replace(/^✨\s*/, '').replace(/\s*\([^)]*\)\s*$/, '').trim() || 'Eintrag';
    let blocked = '';
    const freePurchase = !!e.purchaseId && !!invEntryFreePurchase(e);
    if (e.purchaseId && !freePurchase) blocked = 'schon mit Bon verknüpft';
    else if (e.docId || (Array.isArray(e.inv) && e.inv.length)) blocked = 'Lagerabgang schon gebucht' + (e.docId ? ` (${e.docId})` : '');
    else if (e.receiptPending) blocked = 'offener Barcode-Snack (unter „Offene Snacks“)';
    let doc = freePurchase ? 'alter Firma-zahlt-Einkauf (0 €)' : 'ohne Beleg';
    if (e.dcDocId) {
      const d = typeof invDocFind === 'function' ? invDocFind(e.dcDocId) : null;
      doc = d && d.valuation === 'COMPANY' ? 'Firma zahlt' : 'unbewertet';
    }
    // Wertlose Belege zum selben Artikel/Tag ohne Verknüpfung zum Eintrag (würden doppelt zählen)
    const dupes = !blocked && typeof invFindOrphanDirectDocs === 'function' ? invFindOrphanDirectDocs(e, invEntryBookItems(e)).length : 0;
    return { e, id: e.id, name, grams: Math.round(grams * 10) / 10, unit, blocked, doc, dupes };
  });
}

function invNbOpen(date) {
  if (!invEnabled()) return;
  const prevDate = invNb && invNb.date;
  invNb = { date: date || prevDate || state.selectedDate || getTodayStr(), mode: (invNb && invNb.mode) || 'unvalued', sel: {}, price: {}, store: (invNb && invNb.store) || '' };
  invNbRender();
}

function invNbSet(field, value) {
  if (!invNb) return;
  if (field === 'date') { if (/^\d{4}-\d{2}-\d{2}$/.test(value)) { invNb.date = value; invNb.sel = {}; invNb.price = {}; invNbRender(); } return; }
  if (field === 'mode') { invNb.mode = ['unvalued', 'price'].includes(value) ? value : 'free'; invNbRender(); return; }
  if (field === 'store') { invNb.store = String(value || '').trim(); return; }
  if (field === 'all') {
    const rows = invNbRows(invNb.date);
    invNb.sel = value ? Object.fromEntries(rows.filter(r => !r.blocked).map(r => [r.id, true])) : {};
    invNbRender();
  }
}
function invNbToggle(id, on) { if (invNb) { if (on) invNb.sel[id] = true; else delete invNb.sel[id]; } }
function invNbPrice(id, v) { if (invNb) invNb.price[id] = v; }

function invNbRender() {
  if (!invNb) return;
  const rows = invNbRows(invNb.date);
  const priceMode = invNb.mode === 'price';
  const inp = 'background:#151c24;color:#fff;border:1px solid #334155;border-radius:8px;padding:5px 8px;font-size:0.8rem;';
  const list = rows.length ? rows.map(r => `
    <div class="flex items-center gap-2 rounded-xl bg-zinc-900/60 border border-border px-3 py-2 ${r.blocked ? 'opacity-50' : ''}">
      <input type="checkbox" ${invNb.sel[r.id] ? 'checked' : ''} ${r.blocked ? 'disabled' : ''} onchange="invNbToggle('${invEsc(r.id)}', this.checked)" style="width:16px;height:16px;flex-shrink:0;">
      <div class="min-w-0 flex-1">
        <div class="text-xs font-medium text-white truncate">${invEsc(r.name)}</div>
        <div class="text-[10px] text-zinc-500">${Math.round(Number(r.e.kcal) || 0)} kcal${r.grams ? ` · ${r.grams} ${r.unit}` : ''}${r.blocked ? ` · <span class="text-cyan-400">${invEsc(r.blocked)}</span>` : ` · <span class="${r.doc === 'ohne Beleg' ? 'text-cyan-400' : 'text-sky-300'}">${invEsc(r.doc)}</span>`}${r.dupes ? ` · <span class="text-rose-400">⚠ ${r.dupes} weitere${r.dupes === 1 ? 'r' : ''} Beleg${r.dupes === 1 ? '' : 'e'} ohne Verknüpfung (Doppelbuchung?)</span>` : ''}</div>
      </div>
      ${priceMode && !r.blocked ? `<input type="text" inputmode="decimal" placeholder="€" value="${invEsc(invNb.price[r.id] || '')}" onchange="invNbPrice('${invEsc(r.id)}', this.value)" style="${inp}width:70px;flex-shrink:0;">` : ''}
    </div>`).join('') : '<p class="text-xs text-zinc-500 text-center py-6">An diesem Tag gibt es keine Einträge. Datum prüfen.</p>';
  const tab = (m, label) => `<button type="button" onclick="invNbSet('mode','${m}')" class="flex-1 px-1.5 py-1.5 text-[11px] font-semibold ${invNb.mode === m ? 'bg-sky-400 text-zinc-950' : 'bg-zinc-950 text-zinc-400 hover:text-white'}">${label}</button>`;
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Beleg nachbuchen / ändern</h3>
          <p class="text-[11px] text-zinc-400">Normalerweise entsteht der Beleg automatisch beim Loggen. Hier für Einträge ohne Beleg oder zum Umstellen. Kalorien und Log bleiben unverändert.</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">${uiIcon('x', 'w-4 h-4')}</button>
      </div>
      <input type="date" value="${invEsc(invNb.date)}" onchange="invNbSet('date', this.value)" style="${inp}width:100%;box-sizing:border-box;">
      <div class="flex rounded-lg overflow-hidden border border-zinc-700">${tab('free', 'Firma zahlt')}${tab('unvalued', 'Außer Haus')}${tab('price', 'Mit Preis')}</div>
      ${priceMode ? `<input type="text" placeholder="Markt (optional)" value="${invEsc(invNb.store)}" onchange="invNbSet('store', this.value)" style="${inp}width:100%;box-sizing:border-box;">` : ''}
      <div class="space-y-1.5">${list}</div>
      ${rows.some(r => !r.blocked) ? `<div class="flex gap-2">
        <button type="button" onclick="invNbSet('all', true)" class="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs text-zinc-300 font-semibold">Alle wählen</button>
        <button type="button" onclick="invNbBook()" class="flex-1 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-xs text-sky-200 font-semibold">Ausgewählte buchen</button>
      </div>` : ''}
    </div>`);
}

function invNbBook() {
  if (!invNb) return;
  invEnsureState();
  const mode = invNb.mode;
  const picked = invNbRows(invNb.date).filter(r => !r.blocked && invNb.sel[r.id]);
  if (!picked.length) { showToast('Bitte mindestens einen Eintrag wählen'); return; }
  const itemsOf = r => (Array.isArray(r.e.invItems) && r.e.invItems.length ? r.e.invItems : [{ name: r.name, grams: r.grams }]);
  // Alte 0-€-Einkaufsbelege lösen, damit die Einträge frei umgebucht werden können
  const pickedIds = picked.map(r => r.id);
  picked.forEach(r => { if (r.e.purchaseId) invDetachFreePurchase(r.e, pickedIds); });

  if (mode === 'free' || mode === 'unvalued') {
    // Direktverzehr-Beleg ohne Wert: bestehenden Beleg des Eintrags stornieren, neuen Beleg mit der gewählten Bewertungsart buchen
    let n = 0;
    picked.forEach(r => {
      invRevertEntry(r.e);
      const doc = invPostEntryDirect(r.e, itemsOf(r), mode === 'free' ? 'COMPANY' : 'UNVALUED');
      if (!doc) return;
      r.e.outside = true;
      r.e.invItems = itemsOf(r);
      if (mode === 'free') r.e.payer = 'company'; else delete r.e.payer;
      n++;
    });
    saveState();
    showToast(n ? `✓ ${n} ${n === 1 ? 'Beleg' : 'Belege'} gebucht (${mode === 'free' ? 'Firma zahlt' : 'unbewertet'})` : 'Nichts gebucht (Menge fehlt?)');
  } else {
    const prices = picked.map(r => Math.max(0, invRound(invNum(invNb.price[r.id], 0), 2)));
    if (prices.some(p => !(p > 0))) { showToast('Bitte für jeden gewählten Eintrag einen Preis eintragen'); return; }
    const date = invNb.date;
    const store = invNb.store || 'Nachbuchung';
    const purId = 'pur_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    // vorhandene unbewertete Belege der Einträge ersetzen
    picked.forEach(r => { if (r.e.dcDocId) invRevertEntry(r.e); });
    const keys = picked.map(r => invEnsureDirectItem({
      name: r.name, unit: r.unit, grams: r.grams, kcal: r.e.kcal, p: r.e.p, c: r.e.c, f: r.e.f
    }));
    const docRes = invPostDoc({
      movementType: 'DIRECT_CONSUMPTION',
      postingDate: date,
      referenceId: purId,
      referenceLabel: `Direktverzehr: ${store} ${date}`,
      valuation: 'VALUED',
      items: picked.map((r, i) => ({
        foodId: keys[i], foodName: r.name, unit: r.unit, quantityGrams: r.grams || 0,
        totalValue: prices[i], kcal: Number(r.e.kcal) || 0
      })),
      save: false
    });
    if (!docRes.ok) { showToast(`Beleg nicht gebucht: ${docRes.errors[0]}`); return; }
    const items = picked.map((r, i) => ({
      rawName: r.name, name: r.name, normalizedName: r.name, consumptionType: 'DIRECT_FOOD', isFood: false,
      quantity: 1, unit: r.unit, packSizeGrams: Math.round(r.grams || 0), totalPrice: prices[i], category: 'Sonstiges', directKey: keys[i]
    }));
    const split = invSplitTotals(items, prices.reduce((s, p) => s + p, 0));
    state.purchases.push({
      id: purId,
      materialDocIds: docRes.doc ? [docRes.doc.docId] : [],
      date, store,
      totalAmount: split.totalAmount,
      foodAmount: invRound(split.stockFood + split.directFood, 2),
      splitTotals: split,
      items,
      createdAt: new Date().toISOString()
    });
    picked.forEach((r, i) => { r.e.purchaseId = purId; r.e.directKey = keys[i]; delete r.e.payer; });
    saveState();
    showToast(`✓ ${picked.length} ${picked.length === 1 ? 'Eintrag' : 'Einträge'} mit Preis nachgebucht`);
  }
  invNb.sel = {}; invNb.price = {};
  if (typeof render === 'function') render();
  invNbRender();
  invOfferOrphanCleanup(picked.map(r => ({ entry: r.e, items: itemsOf(r) })));
}

function invCloseAllWithoutReceipt() {
  const open = invOpenReceiptEntries(3650);
  const undoEntries = [];
  open.forEach(o => {
    const e = invFindOpenEntry(o.id);
    if (!e) return;
    undoEntries.push({ id: e.id, kind: 'noReceipt', hadNoReceipt: !!e.noReceipt });
    delete e.receiptPending;
    e.noReceipt = true;
  });
  if (undoEntries.length) {
    invLastSnackUndo = {
      label: undoEntries.length === 1 ? '1 Eintrag ohne Beleg abgeschlossen' : `${undoEntries.length} Einträge ohne Beleg abgeschlossen`,
      entries: undoEntries
    };
    saveState();
  }
  invOpenSnacksModal();
  if (undoEntries.length) invShowSnackUndoToast();
}

function invOpenSnacksModal() {
  const open = invOpenReceiptEntries(3650);
  if (!open.length) {
    closeModal();
    if (typeof render === 'function') render();
    if (!invLastSnackUndo && typeof showToast === 'function') showToast('Keine offenen Snacks mehr');
    return;
  }
  const rows = open.map(o => `
    <div class="flex items-center gap-2 rounded-xl bg-zinc-900/60 border border-border px-3 py-2">
      <div class="min-w-0 flex-1">
        <div class="text-xs font-medium text-white truncate">${invEsc(o.name)}</div>
        <div class="text-[10px] text-zinc-500">${invEsc(o.date.split('-').reverse().join('.'))} · ${Math.round(Number(o.kcal) || 0)} kcal</div>
      </div>
      <button type="button" onclick="invBookFreeEntries(['${invEsc(o.id)}'])" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-[11px] text-sky-300 font-semibold">Firma zahlt</button>
      <button type="button" onclick="invCloseWithoutReceipt('${invEsc(o.id)}')" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] text-zinc-200 font-semibold">Ohne Beleg</button>
    </div>`).join('');
  const undoBar = invLastSnackUndo && invLastSnackUndo.entries.length ? `
    <div class="flex items-center justify-between gap-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-3 py-2">
      <span class="text-[11px] text-cyan-200 truncate">${invEsc(invLastSnackUndo.label)}</span>
      <button type="button" onclick="invUndoLastSnackAction(true)" class="shrink-0 px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-[11px] text-cyan-300 font-semibold">↺ Rückgängig</button>
    </div>` : '';
  openModal(`
    <div class="space-y-3" data-snacks-modal="1">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Offene Snacks</h3>
          <p class="text-[11px] text-zinc-400">Geloggt, aber noch ohne Bon. „Ohne Beleg“ behält Eintrag und unbewerteten Beleg, erwartet aber keinen Bon mehr.</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">${uiIcon('x', 'w-4 h-4')}</button>
      </div>
      ${undoBar}
      <div class="space-y-1.5">${rows}</div>
      <button type="button" onclick="invBookFreeEntries(invOpenReceiptEntries(3650).map(o => o.id))" class="w-full py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-xs text-sky-300 font-semibold">Alle als „Firma zahlt“ buchen</button>
      <button type="button" onclick="invCloseAllWithoutReceipt()" class="w-full py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs text-zinc-300 font-semibold">Alle ohne Beleg abschließen</button>
    </div>`);
}

function invFindOpenEntry(id) {
  const logs = (state && state.logs) || {};
  for (const date of Object.keys(logs)) {
    const e = ((logs[date] && logs[date].entries) || []).find(x => x && x.id === id && x.receiptPending);
    if (e) return e;
  }
  return null;
}

// Einträge ohne Lagerabgang mit unbewertetem Beleg (Außer Haus bzw. Artikel ohne Bestand), die noch keinem Bon gehören.
// Auch sie können nachträglich per Bon bewertet werden (nur Einzelartikel, damit die Position eindeutig ist).
function invIsUnvaluedLinkable(e) {
  if (!e || !e.id || e.purchaseId || e.payer === 'company' || e.receiptPending) return false;
  if (e.docId || (Array.isArray(e.inv) && e.inv.length) || !e.dcDocId) return false;
  const d = typeof invDocFind === 'function' ? invDocFind(e.dcDocId) : null;
  if (!d || d.isReversed || d.valuation !== 'UNVALUED') return false;
  return invEntryBookItems(e).length === 1;
}

// Kandidaten für die Bon-Zuordnung: offene Barcode-Snacks zuerst, dann unbewertete Außer-Haus-Einträge (30 Tage)
function invReceiptLinkCandidates() {
  const out = invOpenReceiptEntries().map(o => ({ ...o, unvalued: false }));
  const logs = (state && state.logs) || {};
  const cutStr = typeof getPastDateStr === 'function' ? getPastDateStr(30) : (() => { const c = new Date(); c.setDate(c.getDate() - 30); return c.toISOString().slice(0, 10); })();
  const extra = [];
  Object.keys(logs).forEach(date => {
    if (date < cutStr) return;
    ((logs[date] && logs[date].entries) || []).forEach(e => {
      if (!invIsUnvaluedLinkable(e)) return;
      const it = invEntryBookItems(e)[0];
      extra.push({ id: e.id, date, name: e.name, kcal: e.kcal, directKey: e.directKey || '', grams: Number(it.grams) || 0, unvalued: true });
    });
  });
  extra.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return out.concat(extra);
}

// Eintrag zur Verknüpfung: offener Barcode-Snack oder unbewerteter Außer-Haus-Eintrag
function invFindLinkableEntry(id) {
  const open = invFindOpenEntry(id);
  if (open) return open;
  const e = invFindEntryAny(id);
  return invIsUnvaluedLinkable(e) ? e : null;
}

// Vorbelegung: Bon-Position ↔ offener Eintrag (gemeinsames Wort ≥ 4 Buchstaben, sonst eindeutiger Einzelfall)
function invAutoLinkDirect() {
  if (!invDraft) return;
  const open = invReceiptLinkCandidates();
  if (!open.length) return;
  const taken = new Set(invDraft.items.map(i => i.linkEntryId).filter(Boolean));
  const words = s => String(s || '').toLowerCase().split(/[^a-zäöüß0-9]+/).filter(w => w.length >= 4);
  const directs = invDraft.items.filter(i => i.consumptionType === 'DIRECT_FOOD' && i.linkAuto === undefined);
  directs.forEach(it => {
    it.linkAuto = true;
    const w = new Set([...words(it.name), ...words(it.rawName)]);
    let cands = open.filter(o => !taken.has(o.id) && words(o.name).some(x => w.has(x)));
    if (!cands.length && open.length === 1 && invDraft.items.filter(i => i.consumptionType === 'DIRECT_FOOD').length === 1 && !taken.has(open[0].id)) cands = [open[0]];
    if (cands.length) { it.linkEntryId = cands[0].id; taken.add(cands[0].id); }
  });
}

// Zugang: neuerPreisPro100g = (alterBestandswert + zugangsWert) / (alterBestandGrams + zugangsGrams) * 100
function invAddStock(key, name, unit, grams, price) {
  const it = invGetOrCreateItem(key, name, unit);
  const oldGrams = Math.max(0, Number(it.currentGrams) || 0);
  const oldValue = Math.max(0, Number(it.totalValue) || 0);
  const addGrams = Math.max(0, Number(grams) || 0);
  const addValue = Math.max(0, Number(price) || 0);
  if (addGrams <= 0) return it;
  const newGrams = oldGrams + addGrams;
  const newValue = oldValue + addValue;
  it.currentGrams = invRound(newGrams, invIsDiscreteUnit(it.unit) ? 4 : 1);
  it.totalValue = invRound(newValue, 4);
  if (oldGrams > 0 && oldValue <= 0 && addValue > 0) {
    // Unbewerteter Altbestand darf den echten Kaufpreis je 100 g nicht künstlich drücken
    it.avgPricePer100g = invRound((addValue / addGrams) * 100, 4);
  } else if (addValue <= 0 && oldValue > 0 && Number(it.avgPricePer100g) > 0) {
    // Unbewerteter Zugang auf bewertetem Bestand behält den bisherigen Ø-Preis bei
  } else {
    it.avgPricePer100g = newGrams > 0 ? invRound((newValue / newGrams) * 100, 4) : 0;
  }
  it.lastUpdated = new Date().toISOString();
  return it;
}

function invRemoveStock(key, grams, value) {
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  it.currentGrams = Math.max(0, invRound((Number(it.currentGrams) || 0) - (Number(grams) || 0), invIsDiscreteUnit(it.unit) ? 4 : 1));
  it.totalValue = Math.max(0, invRound((Number(it.totalValue) || 0) - (Number(value) || 0), 4));
  if (it.currentGrams <= 0) it.totalValue = 0;
  it.lastUpdated = new Date().toISOString();
}

// ---------- Abgänge beim Loggen ----------
// items: [{ name, grams }] – bucht Verbrauch auf entry.inv (nur wenn Modul aktiv und Bestand vorhanden)
// Verzehrtyp beim Loggen: HOME (Privat / Zuhause, Standard, Lagerabgang bewertet), OUTSIDE (Auswärts essen, kein Lagerabgang, unbewertet), COMPANY (Firma zahlt, 0 €).
// Auswärts essen und Firma zahlt sind zeitlich begrenzte Modi (6 h) und fallen danach automatisch auf Privat (HOME) zurück.
const INV_OUTSIDE_HOURS = 6;
const INV_OUTSIDE_KEY = 'fuel_and_flow_inv_outside_until';
const INV_COMPANY_KEY = 'fuel_and_flow_inv_company_until';

function invOutsideUntil() {
  try {
    const t = Number(localStorage.getItem(INV_OUTSIDE_KEY)) || 0;
    return t > Date.now() ? t : 0;
  } catch (e) { return 0; }
}

function invCompanyUntil() {
  try {
    const t = Number(localStorage.getItem(INV_COMPANY_KEY)) || 0;
    return t > Date.now() ? t : 0;
  } catch (e) { return 0; }
}

function invConsumptionMode() {
  if (invCompanyUntil() > 0) return 'COMPANY';
  if (invOutsideUntil() > 0) return 'OUTSIDE';
  return 'HOME';
}

function invOutsideMode() {
  return invConsumptionMode() === 'OUTSIDE';
}

function invSetConsumptionMode(mode, afterFn, opts = {}) {
  const m = ['HOME', 'OUTSIDE', 'COMPANY'].includes(mode) ? mode : 'HOME';
  try {
    const until = String(Date.now() + INV_OUTSIDE_HOURS * 3600 * 1000);
    localStorage.removeItem('fuel_and_flow_inv_home_until');
    if (m === 'COMPANY') {
      localStorage.setItem(INV_COMPANY_KEY, until);
      localStorage.removeItem(INV_OUTSIDE_KEY);
    } else if (m === 'OUTSIDE') {
      localStorage.setItem(INV_OUTSIDE_KEY, until);
      localStorage.removeItem(INV_COMPANY_KEY);
    } else {
      localStorage.removeItem(INV_COMPANY_KEY);
      localStorage.removeItem(INV_OUTSIDE_KEY);
    }
  } catch (e) {}
  if (!opts.silent) {
    const msg = m === 'COMPANY'
      ? `🏢 Firma-zahlt-Modus (${INV_OUTSIDE_HOURS} h) – kein Lagerabgang, Belege mit 0 €`
      : (m === 'OUTSIDE'
        ? `🍽️ Auswärts-Modus (${INV_OUTSIDE_HOURS} h) – kein Lagerabgang, Belege ohne Wert`
        : '🏠 Privat / Zuhause (Standard) – Verbrauch wird vom Lager gebucht');
    if (typeof showToast === 'function') showToast(msg);
    if (typeof render === 'function') render();
  }
  if (typeof afterFn === 'function') afterFn();
}

function invRenderModePills(afterExpr = '') {
  if (!invEnabled()) return '';
  const cur = invConsumptionMode();
  const cb = afterExpr ? `, () => { ${afterExpr} }` : '';
  const btn = (m, label, activeCls) => {
    const on = cur === m;
    return `<button type="button" onclick="invSetConsumptionMode('${m}'${cb})" aria-pressed="${on}"
      class="flex-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition ${on ? activeCls : 'text-zinc-400 hover:text-white'}">${label}</button>`;
  };
  return `
    <div class="flex gap-1 p-1 rounded-xl bg-zinc-950 border border-border" role="group" aria-label="Verzehr-Modus">
      ${btn('HOME', `${uiIcon('home', 'w-3.5 h-3.5')}<span>Privat</span>`, 'bg-emerald-500 text-zinc-950')}
      ${btn('OUTSIDE', `${uiIcon('utensils', 'w-3.5 h-3.5')}<span>Auswärts essen</span>`, 'bg-cyan-500 text-zinc-950')}
      ${btn('COMPANY', `${uiIcon('building', 'w-3.5 h-3.5')}<span>Firma zahlt</span>`, 'bg-sky-500 text-zinc-950')}
    </div>`;
}

function invToggleOutside() {
  invSetConsumptionMode(invConsumptionMode() === 'OUTSIDE' ? 'HOME' : 'OUTSIDE');
}

function invToggleCompany() {
  invSetConsumptionMode(invConsumptionMode() === 'COMPANY' ? 'HOME' : 'COMPANY');
}

// Positionen (ohne Bestandswirkung, 0 €) für Zutaten ohne Lagerbestand; Rückgabe { keys, lines } oder null
function invDirectLines(entry, items) {
  const list = (items || []).filter(s => s && s.name && Number(s.grams) > 0);
  if (!list.length) return null;
  const totalG = list.reduce((a, s) => a + Number(s.grams), 0);
  const single = list.length === 1;
  // Nährwerte je Position: Rezeptzutat (kcal100 …) > Eintragswerte bei nur einer Position > lokale/online Näherung
  const keys = list.map(s => {
    const u = typeof invNormUnit === 'function' ? invNormUnit(s.unit) : (s.unit === 'ml' ? 'ml' : 'g');
    return invEnsureDirectItem(Number(s.kcal100) > 0
      ? { name: s.name, unit: u, grams: 100, kcal: s.kcal100, p: s.p100, c: s.c100, f: s.f100, est: true }
      : (single
        ? { name: s.name, unit: u, grams: Number(s.grams), kcal: entry.kcal, p: entry.p, c: entry.c, f: entry.f, est: true }
        : { name: s.name, unit: u }));
  });
  const lacking = keys.filter(k => state.inventory[k] && !state.inventory[k].nutr);
  if (lacking.length) invNutrLiveFill(lacking);
  const skipWaste = !!(entry && (entry.outside || entry.isToGo || entry.skipHouseholdWaste));
  return {
    keys,
    lines: list.map((s, i) => ({
      foodId: keys[i], foodName: s.name,
      unit: typeof invNormUnit === 'function' ? invNormUnit(s.unit) : (s.unit === 'ml' ? 'ml' : 'g'),
      quantityGrams: Number(s.grams), totalValue: 0, free: true,
      ...(s.materialId ? { materialId: s.materialId } : {}),
      ...(s.unitMismatch ? { unitMismatch: true, srcUnit: String(s.srcUnit || s.unit || ''), targetUnit: String(s.targetUnit || '') } : {}),
      ...(s.noStockReason ? { noStockReason: String(s.noStockReason) } : {}),
      ...(skipWaste ? { skipHouseholdWaste: true } : {}),
      kcal: Number(s.kcal100) > 0 ? Math.round(Number(s.kcal100) * Number(s.grams) / 100) : Math.round((Number(entry.kcal) || 0) * Number(s.grams) / totalG)
    }))
  };
}

// Eigenständiger Direktverzehr-Beleg (DIRECT_CONSUMPTION) für einen Log-Eintrag ohne Lagerabgang: unbewertet (außer Haus) oder Firma zahlt.
// Der Beleg hängt über entry.dcDocId am Eintrag und wird beim Löschen/Umstellen storniert.
// valuation: 'UNVALUED' | 'COMPANY'. Rückgabe: Beleg oder null.
function invPostEntryDirect(entry, items, valuation) {
  if (!entry || !Array.isArray(items) || !items.length) return null;
  invEnsureState();
  const dl = invDirectLines(entry, items);
  if (!dl) return null;
  const { keys, lines } = dl;
  const single = lines.length === 1;
  const res = invPostDoc({
    movementType: 'DIRECT_CONSUMPTION',
    postingDate: invEntryDate(entry),
    referenceId: entry.id,
    referenceLabel: `Direktverzehr: ${String(entry.name || 'Eintrag').replace(/^✨\s*/, '')}`,
    valuation,
    items: lines,
    save: false
  });
  if (!res.ok || !res.doc) return null;
  entry.dcDocId = res.doc.docId;
  if (single) entry.directKey = keys[0];
  return res.doc;
}

// items: [{ name, grams }]; force = true ignoriert den Auswärts-Modus (z. B. beim Zurückstellen eines Eintrags)
// mode (optional): erzwingt den Verzehrtyp ('HOME' | 'OUTSIDE' | 'COMPANY'), sonst gilt der aktive Modus.
function invBookConsumption(entry, items, force = false, mode = null) {
  if (!invEnabled() || !entry || !Array.isArray(items) || !items.length) return;
  invEnsureState();
  // Rezept-Positionen auflösen: Modus B (Vorrat vom Vorkochen zuerst), Rest bzw. ohne Vorrat Modus A (Stückliste bis RAW)
  items = typeof matExpandForBooking === 'function'
    ? matExpandForBooking(items, (force ? 'HOME' : (mode || invConsumptionMode())) === 'HOME')
    : items;
  if (!items.length) return;
  // Geloggte Mengen immer am Eintrag mitführen (auch ohne Lager-Treffer / im Auswärts-Modus),
  // damit Kopieren, Nachbuchen und Auswärts-Umschalten später exakt mit denselben Mengen arbeiten können.
  const src = items.map(s => ({
    name: String(s && s.name || '').trim(), grams: Number(s && s.grams) || 0,
    ...(s && s.unit ? { unit: invNormUnit(s.unit) } : {}),
    ...(Number(s && s.unitSize) > 0 ? { unitSize: Number(s.unitSize) } : {}),
    ...(Number(s && (s.unit_weight_g || s.grams_per_unit)) > 0 ? { unit_weight_g: Number(s.unit_weight_g || s.grams_per_unit) } : {}),
    ...(Number(s && (s.unit_volume_ml || s.ml_per_unit)) > 0 ? { unit_volume_ml: Number(s.unit_volume_ml || s.ml_per_unit) } : {}),
    ...(s && s.invKey ? { invKey: s.invKey } : {}),
    ...(s && s.materialId ? { materialId: s.materialId } : {}),
    ...(Number(s && s.kcal100) > 0 ? { kcal100: Number(s.kcal100), p100: Number(s.p100) || 0, c100: Number(s.c100) || 0, f100: Number(s.f100) || 0 } : {})
  })).filter(s => s.name && s.grams > 0);
  if (!src.length) return;
  entry.invItems = src;
  const kind = force ? 'HOME' : (mode || invConsumptionMode());
  if (kind !== 'HOME') {
    // Außer Haus / Firma zahlt: kein Lagerabgang, aber immer ein Beleg (ohne Wert bzw. mit 0 €)
    entry.outside = true;
    if (kind === 'COMPANY') entry.payer = 'company'; else delete entry.payer;
    invPostEntryDirect(entry, src, kind === 'COMPANY' ? 'COMPANY' : 'UNVALUED');
    return;
  }
  delete entry.payer;
  const unbooked = []; // Artikel ohne Lagertreffer: unbewerteter Direktverzehr statt gar keinem Beleg
  const bookings = [];
  const depleted = [];
  const shortages = [];
  const unmatched = [];
  const missingWeight = [];
  // Treffer ermitteln; die Bestandsbuchung selbst läuft als ein Materialbeleg (GI_CONSUMPTION) über die zentrale Engine
  const docItems = [];
  const resolveConvFactor = (srcItem, invIt, srcU) => {
    const mat = srcItem && srcItem.materialId && typeof matById === 'function' ? matById(srcItem.materialId) : null;
    if (typeof uwGetConversionFactor === 'function') {
      const cf = uwGetConversionFactor({ item: srcItem, invItem: invIt, material: mat, unit: srcU });
      if (cf && cf.factor > 0) return cf.factor;
    }
    if (typeof matUnitSize === 'function') {
      const ms = matUnitSize(mat, invIt, srcU);
      if (ms > 0) return ms;
    }
    return Number(invIt && (invIt.unit_weight_g || invIt.unit_volume_ml || invIt.unitSize)) || Number(srcItem && (srcItem.unit_weight_g || srcItem.unit_volume_ml || srcItem.unitSize)) || 0;
  };
  items.forEach(src => {
    const grams = Number(src && src.grams) || 0;
    if (grams <= 0) return;
    if (src.adHocExternal && !src.materialId) {
      unmatched.push(String(src.name || '').trim());
      unbooked.push({ ...src, name: String(src.name || '').trim(), grams });
      return;
    }
    let it = (src.invKey && state.inventory && state.inventory[src.invKey])
      || (src.materialId && typeof matInvItemById === 'function' && matInvItemById(src.materialId))
      || invFindMatch(src.name);
    if ((!it || !(Number(it.currentGrams) > 0)) && src.materialId && typeof matFindSubstituteInvItem === 'function') {
      const sub = matFindSubstituteInvItem(src.materialId);
      if (sub) it = sub;
    }
    if (!it) {
      if (src.posType === 'N') return; // Nonfood ohne Lagerbestand wird nicht als unbewerteter Food-Direktverzehr gebucht
      unmatched.push(String(src.name || '').trim()); unbooked.push({ ...src, name: String(src.name || '').trim(), grams, noStockReason: 'NO_MATCH' }); return;
    }
    if (!(Number(it.currentGrams) > 0)) {
      if (src.posType === 'N' || it.nonFood) return;
      unbooked.push({ ...src, name: it.name, grams, noStockReason: 'ZERO_STOCK' }); return;
    } // ohne Bestand: nichts abzubuchen
    const srcUnit = src.unit || 'g';
    const itUnit = it.unit || 'g';
    const us = resolveConvFactor(src, it, srcUnit);
    const convQty = typeof matConvertQty === 'function' ? matConvertQty(grams, srcUnit, itUnit, us) : grams;
    if (convQty === null || !(convQty > 0)) {
      missingWeight.push({ foodId: it.foodId, name: it.name, srcUnit, invUnit: itUnit });
      unbooked.push({ ...src, name: it.name, grams, unitMismatch: true, srcUnit, targetUnit: itUnit, noStockReason: 'UNIT_MISMATCH' });
      return;
    }
    docItems.push({
      foodId: it.foodId,
      foodName: it.name,
      unit: it.unit,
      quantityGrams: -convQty,
      ...(it.unitLabel ? { unitLabel: it.unitLabel } : {})
    });
  });
  // Teils ohne Lagerbestand: diese Zutaten laufen als Positionen ohne Bestandswirkung im SELBEN WA-Beleg mit
  // (Bewegungsart Direktverzehr) statt in einem zweiten 0-€-Beleg. Ohne jeden Lagertreffer bleibt es beim eigenständigen Direktverzehr-Beleg.
  let mergedDirect = null;
  if (docItems.length && unbooked.length) mergedDirect = invDirectLines(entry, unbooked);
  const postRes = invPostDoc({
    movementType: 'GI_CONSUMPTION',
    postingDate: invEntryDate(entry),
    referenceId: entry.id,
    referenceLabel: `Daily Log: ${entry.name || 'Eintrag'}`,
    items: mergedDirect ? docItems.concat(mergedDirect.lines.map(l => ({ ...l, noStock: true }))) : docItems,
    usage: 'DIRECT_CONSUMPTION', // Daily-Log-Verzehr = Direktverzehr (Bewegungsart am WA-Beleg)
    save: false,
    onLine: (src, line) => {
      if (src.noStock) return; // Direktverzehr-Position: keine Lagerbuchung am Eintrag
      const it = state.inventory[src.foodId];
      if (!it) return;
      const grams = Math.abs(src.quantityGrams);
      const discrete = invIsDiscreteUnit(it.unit);
      const eps = discrete ? 0.0005 : 0.06;
      const dec = discrete ? 4 : 1;
      const avg = line ? Number(line.unitPricePer100g) || 0 : Number(it.avgPricePer100g) || 0;
      const deduct = line ? -line.quantityGrams : 0;
      const deductedVal = line ? invRound(Math.abs(line.totalValue), 4) : invRound((deduct / 100) * avg, 4);
      if (grams - deduct > eps) {
        depleted.push(it.name);
        shortages.push({
          foodId: it.foodId,
          name: it.name,
          unit: it.unit || 'g',
          ...(it.unitLabel ? { unitLabel: it.unitLabel } : {}),
          required: invRound(grams, discrete ? 2 : 1),
          booked: invRound(deduct, discrete ? 2 : 1),
          rest: invRound(Math.max(0, Number(it.currentGrams) || 0), discrete ? 2 : 1)
        });
      }
      bookings.push({ k: it.foodId, g: invRound(deduct, dec), v: deductedVal, sv: line ? -line.totalValue : 0 });
    }
  });
  const doc = postRes.doc;
  if (bookings.length) entry.inv = bookings;
  if (doc) entry.docId = doc.docId;
  // Nicht lagergeführte Artikel (z. B. Fertiggericht, Direktverzehr-Stammsatz): unbewerteter Direktverzehr-Beleg
  if (unbooked.length && !mergedDirect) invPostEntryDirect(entry, unbooked, 'UNVALUED');
  const postError = postRes.ok ? '' : `Beleg nicht gebucht: ${postRes.errors[0]}`;

  // Warnungen: Der Aufrufer zeigt direkt danach seinen eigenen Toast (überschreibt unseren) → verzögert anzeigen.
  // Bei leerem Lager keine Warnung (Modul gerade erst aktiviert, nichts zu verknüpfen).
  const names = (list) => `${list.slice(0, 2).join(', ')}${list.length > 2 ? ` (+${list.length - 2})` : ''}`;
  const warnings = [];
  if (postError) warnings.push(`⚠️ ${postError}`);
  if (missingWeight.length) warnings.push(`Gebinde-/Stückgewicht fehlt bei ${names(missingWeight.map(x => x.name))} (nicht abgebucht)`);
  if (depleted.length) warnings.push(`Bestand aufgebraucht: ${names(depleted)}`);
  if (warnings.length && typeof showToast === 'function') {
    setTimeout(() => showToast(warnings.join(' · ')), 2600);
  }
  return {
    ok: postRes.ok,
    doc: doc || null,
    bookings,
    shortages,
    missingWeight,
    missing: unbooked.map(u => ({ name: u.name, required: invRound(Number(u.grams) || 0, 1), unit: u.unit || 'g' }))
  };
}

// Vorschau für Rezept-Lagerabgang (ohne Bestandsänderung): prüft Soll vs. Ist je Zutat und deckelt auf verfügbaren Bestand.
function invPreviewRecipeDeduction(rec, mult = 1, selectedOptions = null) {
  if (!invEnabled() || !rec) return { enabled: false, mode: 'NONE', rows: [], shortages: [], missing: [], missingWeight: [] };
  invEnsureState();
  const mode = invConsumptionMode();
  let items = invItemsForRecipe(rec, mult, selectedOptions);
  if (typeof matExpandForBooking === 'function') {
    items = matExpandForBooking(items, true);
  }
  const remAvail = {};
  const rows = [];
  const resolveConvFactor = (srcItem, invIt, srcU) => {
    const mat = srcItem && srcItem.materialId && typeof matById === 'function' ? matById(srcItem.materialId) : null;
    if (typeof uwGetConversionFactor === 'function') {
      const cf = uwGetConversionFactor({ item: srcItem, invItem: invIt, material: mat, unit: srcU });
      if (cf && cf.factor > 0) return cf.factor;
    }
    if (typeof matUnitSize === 'function') {
      const ms = matUnitSize(mat, invIt, srcU);
      if (ms > 0) return ms;
    }
    return Number(invIt && (invIt.unit_weight_g || invIt.unit_volume_ml || invIt.unitSize)) || Number(srcItem && (srcItem.unit_weight_g || srcItem.unit_volume_ml || srcItem.unitSize)) || 0;
  };
  (items || []).forEach(src => {
    const grams = Number(src && src.grams) || 0;
    if (grams <= 0) return;
    let it = (src.invKey && state.inventory && state.inventory[src.invKey])
      || (src.materialId && typeof matInvItemById === 'function' && matInvItemById(src.materialId))
      || invFindMatch(src.name);
    if ((!it || !(Number(it.currentGrams) > 0)) && src.materialId && typeof matFindSubstituteInvItem === 'function') {
      const sub = matFindSubstituteInvItem(src.materialId);
      if (sub) it = sub;
    }
    if (!it) {
      if (src.posType === 'N') return;
      rows.push({
        name: String(src.name || '').trim(),
        unit: src.unit || 'g',
        required: invRound(grams, 1),
        available: 0,
        booked: 0,
        rest: 0,
        status: 'missing'
      });
      return;
    }
    if ((it.nonFood || src.posType === 'N') && !(Number(it.currentGrams) > 0)) return;
    const srcUnit = src.unit || 'g';
    const itUnit = it.unit || 'g';
    const us = resolveConvFactor(src, it, srcUnit);
    const convQty = typeof matConvertQty === 'function' ? matConvertQty(grams, srcUnit, itUnit, us) : grams;
    const displayInvUnit = (invIsDiscreteUnit(itUnit) && it.unitLabel)
      ? (typeof invUnitLabel === 'function' ? invUnitLabel(it, 1) : it.unitLabel)
      : itUnit;
    if (convQty === null || !(convQty > 0)) {
      rows.push({
        foodId: it.foodId,
        rawName: it.name,
        name: `${it.name} (Stückgewicht fehlt)`,
        unit: srcUnit,
        invUnit: itUnit,
        invUnitLabel: displayInvUnit,
        srcUnit,
        srcQty: invRound(grams, invIsDiscreteUnit(srcUnit) ? 2 : 1),
        required: invRound(grams, invIsDiscreteUnit(srcUnit) ? 2 : 1),
        available: invRound(Math.max(0, Number(it.currentGrams) || 0), invIsDiscreteUnit(itUnit) ? 2 : 1),
        booked: 0,
        rest: invRound(Math.max(0, Number(it.currentGrams) || 0), invIsDiscreteUnit(itUnit) ? 2 : 1),
        missingWeight: true,
        status: 'missing'
      });
      return;
    }
    const needQty = convQty;
    const discrete = invIsDiscreteUnit(itUnit);
    const eps = discrete ? 0.0005 : 0.05;
    const dec = discrete ? (needQty > 0 && needQty < 0.01 ? 3 : 2) : 1;
    if (remAvail[it.foodId] === undefined) {
      remAvail[it.foodId] = Math.max(0, Number(it.currentGrams) || 0);
    }
    const avail = remAvail[it.foodId];
    const booked = Math.min(needQty, avail);
    remAvail[it.foodId] = Math.max(0, avail - booked);
    const status = avail <= 0 ? 'missing' : (avail + eps < needQty ? 'capped' : 'ok');
    const origQty = Number(src.origQty) > 0 ? Number(src.origQty) : (srcUnit !== itUnit ? grams : 0);
    const origUnit = src.origUnit || (srcUnit !== itUnit ? srcUnit : '');
    rows.push({
      foodId: it.foodId,
      name: it.name,
      unit: itUnit,
      unitLabel: displayInvUnit,
      ...(origQty > 0 && origUnit ? { origQty: invRound(origQty, invIsDiscreteUnit(origUnit) ? 2 : 1), origUnit } : {}),
      ...(us > 0 ? { unitSize: us } : {}),
      required: invRound(needQty, dec),
      available: invRound(avail, discrete ? 2 : 1),
      booked: invRound(booked, dec),
      rest: invRound(remAvail[it.foodId], discrete ? 2 : 1),
      status
    });
  });
  return {
    enabled: true,
    mode,
    rows,
    shortages: rows.filter(r => r.status === 'capped'),
    missing: rows.filter(r => r.status === 'missing'),
    missingWeight: rows.filter(r => r.missingWeight === true)
  };
}

function invItemsForRecipe(rec, mult, selectedOptions = null, opts = null) {
  const m = Number(mult) || 1;
  const hasSlots = typeof recipeHasSlots === 'function' && recipeHasSlots(rec);
  const skipRecipeBom = !!(opts && opts.skipRecipeBom);
  // Stückliste (mehrstufig bis RAW aufgelöst); bei Slot-Rezepten oder eingeschränktem Log direkt auflösen
  if (!hasSlots && !selectedOptions && !skipRecipeBom) {
    const recItem = typeof matRecipeItem === 'function' ? matRecipeItem(rec, m) : null;
    if (recItem) return [recItem]; // wird in invBookConsumption aufgelöst (Vorrat oder Stückliste)
  }
  const items = typeof resolveRecipeItems === 'function' ? resolveRecipeItems(rec, selectedOptions) : ((rec && rec.items) || []);
  return items
    .filter(it => {
      const pt = typeof recipePosType === 'function' ? recipePosType(it) : (it && it.posType) || 'L';
      return pt !== 'E'; // Strom/Energie ist kein Lagerbestand
    })
    .map(it => {
      const pt = typeof recipePosType === 'function' ? recipePosType(it) : (it && it.posType) || 'L';
      return {
        name: it.name,
        grams: (Number(it.grams) || 0) * m,
        ...(pt !== 'L' ? { posType: pt } : {}),
        ...(it.unit ? { unit: invNormUnit(it.unit) } : {}),
        ...(Number(it.unitSize) > 0 ? { unitSize: Number(it.unitSize) } : {}),
        ...(Number(it.unit_weight_g || it.grams_per_unit) > 0 ? { unit_weight_g: Number(it.unit_weight_g || it.grams_per_unit) } : {}),
        ...(Number(it.unit_volume_ml || it.ml_per_unit) > 0 ? { unit_volume_ml: Number(it.unit_volume_ml || it.ml_per_unit) } : {}),
        ...(it.invKey ? { invKey: it.invKey } : {}),
        ...(it.materialId ? { materialId: it.materialId } : {}),
        ...(pt === 'L' && Number(it.kcal100) > 0 ? { kcal100: Number(it.kcal100), p100: Number(it.p100) || 0, c100: Number(it.c100) || 0, f100: Number(it.f100) || 0 } : {})
      };
    });
}

function invRevertEntry(entry) {
  if (!entry) return;
  // Direktverzehr-Beleg (außer Haus / Firma zahlt / nicht lagergeführt) stornieren
  if (entry.dcDocId) {
    const dc = invDocFind(entry.dcDocId);
    if (dc && !dc.isReversed) invReverseDocument(dc.docId, { save: false, label: `Storno ${dc.docId}: ${dc.referenceLabel}` });
    delete entry.dcDocId;
  }
  if (!Array.isArray(entry.inv)) return;
  const doc = entry.docId ? invDocFind(entry.docId) : null;
  if (doc) {
    // Beleg-Pfad: Storno-Beleg statt stiller Rückbuchung (bereits stornierte Belege bleiben unberührt)
    if (!doc.isReversed) invReverseDocument(doc.docId, { save: false, label: `Storno ${doc.docId}: ${doc.referenceLabel}` });
  } else if (state.inventory) {
    entry.inv.forEach(b => {
      const it = state.inventory[b.k];
      if (!it) return;
      it.currentGrams = invRound((Number(it.currentGrams) || 0) + (Number(b.g) || 0), 1);
      it.totalValue = invRound((Number(it.totalValue) || 0) + (Number(b.sv) || 0), 4);
      it.avgPricePer100g = it.currentGrams > 0 ? invRound((it.totalValue / it.currentGrams) * 100, 4) : it.avgPricePer100g;
      it.lastUpdated = new Date().toISOString();
    });
  }
  delete entry.inv;
  delete entry.docId;
}

// Duplizierte Einträge buchen erneut vom Bestand
function invRebookDuplicate(copy, src) {
  if (!copy) return;
  delete copy.inv;
  delete copy.docId;
  delete copy.dcDocId;
  delete copy.outside;
  delete copy.invItems;
  if (!src || !invEnabled()) return;
  // Bevorzugt die ursprünglich geloggten Mengen; ältere Einträge: aus den Buchungen rekonstruieren
  const items = Array.isArray(src.invItems) && src.invItems.length
    ? src.invItems
    : (Array.isArray(src.inv) ? invEntryItemsFromBookings(src) : []);
  if (!items.length) return;
  if (src.outside === true) {
    // Auswärts-/Firma-zahlt-Eintrag bleibt dieser Typ (kein Lagerabgang), bekommt aber seinen eigenen Beleg
    invBookConsumption(copy, items, false, src.payer === 'company' ? 'COMPANY' : 'OUTSIDE');
    return;
  }
  invBookConsumption(copy, items);
}

function invDayCost(dateStr) {
  const entries = (state.logs && state.logs[dateStr] && state.logs[dateStr].entries) || [];
  let cost = 0;
  let booked = false;
  entries.forEach(e => {
    if (!Array.isArray(e.inv)) return;
    e.inv.forEach(b => { cost += Number(b.v) || 0; booked = true; });
  });
  return { cost, booked };
}

function invRenderDayCostChip(dateStr) {
  if (!invEnabled()) return '';
  const d = invDayCost(dateStr);
  const mode = invConsumptionMode();
  const oUntil = invOutsideUntil();
  const cUntil = invCompanyUntil();
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const oHhmm = oUntil > 0 ? new Date(oUntil).toLocaleTimeString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { hour: '2-digit', minute: '2-digit' }) : '';
  const cHhmm = cUntil > 0 ? new Date(cUntil).toLocaleTimeString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { hour: '2-digit', minute: '2-digit' }) : '';
  return `
    <div class="mt-1 flex items-center gap-1.5 flex-wrap text-[11px]">
      ${d.booked ? `<span class="text-zinc-500" title="${invEsc(_t('inv.estFoodCostTitle'))}">${_t('inv.estFoodCost', { v: invEur(d.cost) })}</span>` : ''}
      <button type="button" onclick="invSetConsumptionMode('HOME')"
        title="${invEsc(_t('inv.modeHomeTitle'))}"
        class="px-2 py-0.5 rounded-lg border inline-flex items-center gap-1 transition ${mode === 'HOME' ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' : 'bg-zinc-900 border-border text-zinc-500 hover:text-zinc-300'}">
        ${uiIcon('home', 'w-3 h-3')}<span>${_t('inv.modeHome')}</span>
      </button>
      <button type="button" onclick="invSetConsumptionMode('OUTSIDE')"
        title="${invEsc(_t('inv.modeOutsideTitle', { h: INV_OUTSIDE_HOURS }))}"
        class="px-2 py-0.5 rounded-lg border inline-flex items-center gap-1 transition ${mode === 'OUTSIDE' ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300' : 'bg-zinc-900 border-border text-zinc-500 hover:text-zinc-300'}">
        ${uiIcon('utensils', 'w-3 h-3')}<span>${_t('inv.modeOutside')}${oHhmm ? _t('inv.untilTime', { t: oHhmm }) : ''}</span>
      </button>
      <button type="button" onclick="invSetConsumptionMode('COMPANY')"
        title="${invEsc(_t('inv.modeCompanyTitle', { h: INV_OUTSIDE_HOURS }))}"
        class="px-2 py-0.5 rounded-lg border inline-flex items-center gap-1 transition ${mode === 'COMPANY' ? 'bg-sky-500/20 border-sky-500/50 text-sky-300' : 'bg-zinc-900 border-border text-zinc-500 hover:text-zinc-300'}">
        ${uiIcon('building', 'w-3 h-3')}<span>${_t('inv.modeCompany')}${cHhmm ? _t('inv.untilTime', { t: cHhmm }) : ''}</span>
      </button>
    </div>`;
}

// Einzelnen Eintrag nachträglich auf „auswärts“ stellen bzw. zurück aufs Lager buchen
function invEntryItemsFromBookings(entry) {
  return (entry.inv || []).map(b => {
    const it = state.inventory && state.inventory[b.k];
    if (!it) return null;
    return { name: it.name, grams: Number(b.g) || 0 };
  }).filter(Boolean);
}

function invSyncEntryDepositForMode(entry, mode) {
  if (!entry) return;
  if (mode === 'OUTSIDE' || mode === 'COMPANY') {
    const curDep = Number(entry.deposit) || 0;
    if (curDep > 0) {
      if (!(Number(entry.origDeposit) > 0)) entry.origDeposit = curDep;
      entry.deposit = 0;
      entry.depositSuppressed = true;
    } else if (entry.depositSuppressed && Number(entry.origDeposit) > 0) {
      entry.deposit = 0;
    }
  } else if (entry.depositSuppressed && Number(entry.origDeposit) > 0) {
    entry.deposit = Number(entry.origDeposit);
    delete entry.depositSuppressed;
    delete entry.origDeposit;
  }
}

function invToggleEntryOutside(entryId) {
  invEnsureState();
  const log = ensureDayLog(state.selectedDate);
  const entry = (log.entries || []).find(e => e.id === entryId);
  if (!entry) return;
  if (!entry.outside) {
    const items = (Array.isArray(entry.invItems) && entry.invItems.length)
      ? entry.invItems
      : (Array.isArray(entry.inv) ? invEntryItemsFromBookings(entry) : []);
    invRevertEntry(entry);
    if (typeof wlRevertDayEntry === 'function') wlRevertDayEntry(entry.id);
    entry.outside = true;
    entry.skipHouseholdWaste = true;
    delete entry.payer;
    invSyncEntryDepositForMode(entry, 'OUTSIDE');
    if (items.length) { entry.invItems = items; invPostEntryDirect(entry, items, 'UNVALUED'); }
    showToast(typeof t === 'function' ? t('inv.markedOutside') : '🍽️ Als auswärts markiert – Lagerabgang zurückgebucht, Beleg ohne Wert');
  } else {
    const items = entry.invItems || [];
    invRevertEntry(entry); // Direktverzehr-Beleg stornieren, danach normal vom Lager buchen
    delete entry.outside;
    delete entry.skipHouseholdWaste;
    delete entry.isToGo;
    delete entry.payer;
    delete entry.invItems;
    invSyncEntryDepositForMode(entry, 'HOME');
    if (items.length) invBookConsumption(entry, items, true);
    if (entry.recipeId && typeof wlRecordRecipeWaste === 'function' && typeof state !== 'undefined' && Array.isArray(state.recipes)) {
      const rec = state.recipes.find(r => r && r.id === entry.recipeId);
      if (rec) {
        if (typeof wlRevertDayEntry === 'function') wlRevertDayEntry(entry.id);
        wlRecordRecipeWaste({ recipe: rec, mult: Number(entry.mult) || 1, dayEntryId: entry.id, date: invEntryDate(entry) });
      }
    }
    showToast(typeof t === 'function' ? t('inv.bookedFromStock') : 'Vom Lager abgebucht');
  }
  saveState();
  closeModal();
  render();
}

// ---------- Verzehrtyp je Eintrag (Privat/Lager · Außer Haus · Firma zahlt) ----------
function invFindEntryAny(id) {
  const logs = (state && state.logs) || {};
  for (const date of Object.keys(logs)) {
    const e = ((logs[date] && logs[date].entries) || []).find(x => x && x.id === id);
    if (e) return e;
  }
  return null;
}

// Mengen eines Eintrags: bevorzugt die geloggten (invItems), sonst aus Lagerbuchungen, sonst aus Name „Xyz (600g)“
function invEntryBookItems(entry) {
  if (!entry) return [];
  if (Array.isArray(entry.invItems) && entry.invItems.length) return entry.invItems;
  if (Array.isArray(entry.inv) && entry.inv.length) {
    const fromInv = invEntryItemsFromBookings(entry);
    if (fromInv.length) return fromInv;
  }
  const raw = String(entry.name || '');
  const m = raw.match(/\((\d+(?:[.,]\d+)?)\s*(g|ml)\)\s*$/i);
  const name = raw.replace(/^✨\s*/, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  const grams = Number(entry.directGrams) || (m ? parseFloat(m[1].replace(',', '.')) : 0);
  return name && grams > 0 ? [{ name, grams }] : [];
}

// Wertlose Direktverzehr-Belege (Firma zahlt / unbewertet) am selben Tag für denselben Artikel, die an KEINEM Log-Eintrag hängen
// (z. B. Altbestand aus der früheren Nachbuchung). Sie würden neben dem Beleg des Eintrags doppelt zählen.
function invFindOrphanDirectDocs(entry, items) {
  if (!entry || !Array.isArray(items) || !items.length) return [];
  const date = invEntryDate(entry);
  const linked = new Set();
  Object.keys(state.logs || {}).forEach(dk => ((state.logs[dk] && state.logs[dk].entries) || []).forEach(e => {
    if (e && e.dcDocId) linked.add(e.dcDocId);
    if (e && e.docId) linked.add(e.docId);
  }));
  const keys = new Set();
  const names = new Set();
  items.forEach(s => {
    const n = invNormalizeText(s && s.name);
    if (!n) return;
    names.add(n);
    keys.add(invSlug(s.name));
  });
  if (entry.directKey) keys.add(entry.directKey);
  if (!names.size) return [];
  return invDocs().filter(d =>
    d.movementType === 'DIRECT_CONSUMPTION' && !d.isReversed && d.postingDate === date &&
    d.docId !== entry.dcDocId && !linked.has(d.docId) &&
    Array.isArray(d.items) && d.items.length &&
    d.items.every(l => !(Number(l.totalValue) > 0)) &&
    d.items.some(l => keys.has(l.foodId) || names.has(invNormalizeText(l.foodName)))
  );
}

// Nach dem Umbuchen: gefundene Doppelbelege zeigen und auf Wunsch mitstornieren
function invOfferOrphanCleanup(pairs) {
  const seen = new Set();
  const docs = [];
  (pairs || []).forEach(p => invFindOrphanDirectDocs(p.entry, p.items).forEach(d => { if (!seen.has(d.docId)) { seen.add(d.docId); docs.push(d); } }));
  if (!docs.length || typeof showConfirmDialog !== 'function') return;
  const _t = typeof t === 'function' ? t : (k, p) => k;
  setTimeout(() => showConfirmDialog({
    title: _t('inv.dupDocsTitle'),
    message: _t('inv.dupDocsMsg', { n: docs.length === 1 ? _t('inv.dupDocOne') : _t('inv.dupDocMany', { n: docs.length }) }),
    detail: docs.map(d => `${d.docId} · ${d.referenceLabel}`).join(' | '),
    confirmLabel: _t('inv.cancelWithBtn'),
    cancelLabel: _t('inv.keepBtn'),
    danger: true,
    onConfirm: () => {
      let n = 0;
      docs.forEach(d => { const r = invReverseDocument(d.docId, { save: false, label: _t('inv.revDupLabel', { id: d.docId }) }); if (r && r.ok) n++; });
      saveState();
      if (typeof render === 'function') render();
      if (typeof showToast === 'function') showToast(_t('inv.dupCancelled', { n, sfx: n === 1 ? '' : (typeof getLang === 'function' && getLang() === 'en' ? 's' : 'e') }));
    }
  }), 250);
}

// Alte „Firma zahlt“-Nachbuchungen haben einen Einkaufsbeleg mit 0 € angelegt und den Eintrag per purchaseId daran gehängt.
// Solche Einträge sind keine echten Bon-Käufe und müssen sich umstellen lassen.
function invEntryFreePurchase(entry) {
  if (!entry || !entry.purchaseId) return null;
  const p = (state.purchases || []).find(x => x.id === entry.purchaseId);
  if (!p) return null;
  const free = p.free === true || ((Number(p.totalAmount) || 0) === 0 && (p.items || []).every(it => !(Number(it.totalPrice) > 0)));
  return free ? p : null;
}

// Löst einen 0-€-Einkaufsbeleg vom Eintrag: Materialbelege werden storniert, der Einkaufsdatensatz entfernt.
// Weitere Einträge desselben Einkaufs (außer `keepIds`) bleiben „Firma zahlt“ und bekommen einen eigenen Beleg.
function invDetachFreePurchase(entry, keepIds) {
  const p = invEntryFreePurchase(entry);
  if (!p) return false;
  const skip = new Set(keepIds || []);
  skip.add(entry.id);
  const docIds = [...new Set([...(p.docId ? [p.docId] : []), ...(Array.isArray(p.materialDocIds) ? p.materialDocIds : [])])];
  docIds.forEach(id => {
    const dc = invDocFind(id);
    if (dc && !dc.isReversed) invReverseDocument(dc.docId, { save: false, label: typeof t === 'function' ? t('inv.revCompanyLabel', { id: dc.docId, d: p.date || '' }) : `Storno ${dc.docId}: Firma-zahlt-Einkauf aufgelöst (${p.date || ''})` });
  });
  const siblings = [];
  Object.keys(state.logs || {}).forEach(dk => ((state.logs[dk] && state.logs[dk].entries) || []).forEach(e => {
    if (e && e.purchaseId === p.id) {
      delete e.purchaseId;
      if (docIds.includes(e.dcDocId)) delete e.dcDocId;
      siblings.push(e);
    }
  }));
  state.purchases = state.purchases.filter(x => x.id !== p.id);
  if (typeof saOnPurchaseDeleted === 'function') saOnPurchaseDeleted(p.id);
  if (typeof markDeletedId === 'function') markDeletedId(p.id);
  siblings.filter(s => !skip.has(s.id)).forEach(s => {
    const items = invEntryBookItems(s);
    if (!items.length) return;
    invRevertEntry(s);
    delete s.outside; delete s.payer;
    s.invItems = items;
    invBookConsumption(s, items, false, 'COMPANY');
  });
  return true;
}

function invEntryModeOf(entry) {
  return entry && entry.payer === 'company' ? 'COMPANY' : (entry && entry.outside === true ? 'OUTSIDE' : 'HOME');
}

// mode: 'HOME' (Lager, bewertet) | 'OUTSIDE' (außer Haus, unbewertet) | 'COMPANY' (Firma zahlt, 0 €). Ersetzt den bestehenden Beleg des Eintrags.
function invSetEntryMode(entryId, mode) {
  invEnsureState();
  if (typeof closeModal === 'function') closeModal();
  const e = invFindEntryAny(entryId);
  if (!e) return;
  if (e.purchaseId && !invEntryFreePurchase(e)) { showToast(typeof t === 'function' ? t('inv.linkedReceiptLocked') : 'Schon mit Bon verknüpft – Verzehrtyp nicht änderbar'); return; }
  if (invEntryModeOf(e) === mode && (e.dcDocId || e.docId) && !e.purchaseId) { render(); return; }
  const items = invEntryBookItems(e);
  if (!items.length) { showToast(typeof t === 'function' ? t('inv.missingQtyRebook') : 'Menge fehlt – Eintrag kann nicht umgebucht werden'); return; }
  if (e.purchaseId) invDetachFreePurchase(e);
  invRevertEntry(e);
  delete e.outside;
  delete e.payer;
  if (mode === 'HOME') {
    delete e.skipHouseholdWaste;
    delete e.isToGo;
  } else {
    e.skipHouseholdWaste = true;
    if (typeof wlRevertDayEntry === 'function') wlRevertDayEntry(e.id);
  }
  e.invItems = items;
  invSyncEntryDepositForMode(e, mode);
  invBookConsumption(e, items, mode === 'HOME', mode);
  if (mode === 'HOME' && e.recipeId && typeof wlRecordRecipeWaste === 'function' && typeof state !== 'undefined' && Array.isArray(state.recipes)) {
    const rec = state.recipes.find(r => r && r.id === e.recipeId);
    if (rec) {
      if (typeof wlRevertDayEntry === 'function') wlRevertDayEntry(e.id);
      wlRecordRecipeWaste({ recipe: rec, mult: Number(e.mult) || 1, dayEntryId: e.id, date: invEntryDate(e) });
    }
  }
  if (mode === 'COMPANY') delete e.receiptPending;
  saveState();
  render();
  showToast(typeof t === 'function'
    ? (mode === 'COMPANY' ? t('inv.modeCompanyBooked') : mode === 'OUTSIDE' ? t('inv.modeOutsideBooked') : t('inv.bookedFromStock'))
    : (mode === 'COMPANY' ? '🏢 Firma zahlt gebucht (0 €)' : mode === 'OUTSIDE' ? '🍽️ Außer Haus gebucht (unbewertet)' : 'Vom Lager abgebucht'));
  invOfferOrphanCleanup([{ entry: e, items }]);
}

function invOpenEntryModeModal(entryId) {
  if (!invEnabled()) return;
  const e = invFindEntryAny(entryId);
  if (!e) return;
  const cur = invEntryModeOf(e);
  const id = invEsc(entryId);
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const opt = (m, icon, title, sub, tone) => `
    <button type="button" onclick="invSetEntryMode('${id}','${m}')"
      class="w-full text-left rounded-2xl border px-3 py-2.5 transition ${cur === m ? tone : 'bg-zinc-900 hover:bg-zinc-800 border-border'}">
      <div class="text-xs font-semibold text-white">${icon} ${title}${cur === m ? _t('inv.currentTag') : ''}</div>
      <div class="text-[11px] text-zinc-400 mt-0.5">${sub}</div>
    </button>`;
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 flex-1">
          <h3 class="text-base font-semibold text-white">${_t('inv.whoPaysTitle')}</h3>
          <p class="text-[11px] text-zinc-400 leading-snug mt-0.5 break-words">${_t('inv.whoPaysSub', { name: invEsc(e.name) })}</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="${invEsc(_t('common.close'))}" class="shrink-0 text-zinc-400 hover:text-white px-2 py-1">${uiIcon('x', 'w-4 h-4')}</button>
      </div>
      ${opt('HOME', uiIcon('home', 'w-4 h-4 text-cyan-400'), _t('inv.optHomeTitle'), _t('inv.optHomeSub'), 'bg-cyan-500/15 border-cyan-500/40')}
      ${opt('OUTSIDE', uiIcon('utensils', 'w-4 h-4 text-cyan-400'), _t('inv.optOutTitle'), _t('inv.optOutSub'), 'bg-cyan-500/15 border-cyan-500/40')}
      ${opt('COMPANY', uiIcon('building', 'w-4 h-4 text-sky-400'), _t('inv.optCompTitle'), _t('inv.optCompSub'), 'bg-sky-500/15 border-sky-500/40')}
    </div>`);
}

// Kompakter Schalter direkt in der Eintragszeile (funktioniert auch für Rezept-Einträge, die kein Detailfenster öffnen)
function invRenderRowOutsideBtn(entry) {
  if (!invEnabled() || !entry) return '';
  const _t = typeof t === 'function' ? t : (k) => k;
  const mode = invEntryModeOf(entry);
  const icon = mode === 'COMPANY' ? uiIcon('building', 'w-3.5 h-3.5') : uiIcon('utensils', 'w-3.5 h-3.5');
  const title = mode === 'COMPANY' ? _t('inv.rowModeCompanyTitle') : mode === 'OUTSIDE' ? _t('inv.rowModeOutTitle') : _t('inv.rowModeChooseTitle');
  const cls = mode === 'COMPANY' ? 'bg-sky-500/20 border-sky-500/50' : mode === 'OUTSIDE' ? 'bg-cyan-500/20 border-cyan-500/50' : 'border-transparent opacity-50 hover:opacity-100 hover:bg-zinc-800';
  return `<button type="button" onclick="invOpenEntryModeModal('${invEsc(entry.id)}')"
    title="${invEsc(title)}" aria-label="${invEsc(_t('inv.rowModeAria'))}"
    class="w-7 h-7 flex items-center justify-center rounded-lg border text-xs transition ${cls}">${icon}</button>`;
}

function invRenderEntryOutsideBtn(entry, safeId) {
  if (!invEnabled() || !entry) return '';
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const out = entry.outside === true;
  const docIds = [...new Set([entry.docId, entry.dcDocId].filter(Boolean))];
  const docLink = docIds.map(id => `<button type="button" onclick="closeModal(); invDocGoto('${invEsc(id)}')" class="w-full text-center text-[11px] text-sky-300 underline mb-1.5">${_t('inv.viewDoc', { id: invEsc(id) })}</button>`).join('');
  return `${docLink}
    <button type="button" onclick="invToggleEntryOutside('${safeId}')"
      class="w-full py-2.5 px-3 rounded-2xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${out ? 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-500/40 text-cyan-300' : 'bg-zinc-900 hover:bg-zinc-800 border-border text-zinc-200'}">
      ${uiIcon('utensils', 'w-3.5 h-3.5')}<span>${out ? _t('inv.entryOutBack') : _t('inv.entryOutMark')}</span>
    </button>`;
}

// ---------- Food-Tab Integration ----------
function invRenderFoodActions() {
  if (!invEnabled()) return '';
  const _t = typeof t === 'function' ? t : (k) => k;
  return `
    <div id="sec-food-inventory" class="flex items-center gap-2">
      <button type="button" onclick="openReceiptScanModal()"
        class="flex-1 min-w-0 px-3 py-2 rounded-2xl text-xs font-semibold transition flex items-center justify-center gap-1.5 border bg-card hover:bg-cardHover border-border text-zinc-200">
        ${uiIcon('receipt')}<span class="truncate">${_t('inv.scanReceiptBtn')}</span>
      </button>
      <button type="button" onclick="openInventoryModal('stock')"
        class="flex-1 min-w-0 px-3 py-2 rounded-2xl text-xs font-semibold transition flex items-center justify-center gap-1.5 border bg-card hover:bg-cardHover border-border text-zinc-200">
        ${uiIcon('box')}<span class="truncate">${_t('inv.stockPurchasesBtn')}</span>
      </button>
      <button type="button" onclick="invOpenGuideModal()" title="${invEsc(_t('inv.guideTitle'))}" aria-label="${invEsc(_t('inv.guideAria'))}"
        class="w-9 h-9 shrink-0 flex items-center justify-center rounded-2xl bg-card hover:bg-cardHover border border-border text-sky-300 hover:text-sky-200 text-xs font-bold transition">?</button>
    </div>
  `;
}

// Anleitung zu den Verzehr-/Beleg-Anwendungsfällen
function invOpenGuideModal() {
  const _t = typeof t === 'function' ? t : (k) => k;
  const sec = (icon, title, body) => `
    <div class="rounded-2xl bg-zinc-900/70 border border-border p-3 space-y-1">
      <div class="text-xs font-semibold text-white inline-flex items-center gap-1.5">${icon}<span>${title}</span></div>
      <div class="text-[11px] text-zinc-400 leading-relaxed">${body}</div>
    </div>`;
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${_t('inv.guideTitle')}</h3>
          <p class="text-[11px] text-zinc-400">${_t('inv.guideSub')}</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="${invEsc(_t('common.close'))}" class="text-zinc-400 hover:text-white px-2 py-1">${uiIcon('x', 'w-4 h-4')}</button>
      </div>
      ${sec(uiIcon('home', 'w-3.5 h-3.5 text-cyan-400'), _t('inv.guideHomeT'), _t('inv.guideHomeB'))}
      ${sec(uiIcon('utensils', 'w-3.5 h-3.5 text-cyan-400'), _t('inv.guideOutT'), _t('inv.guideOutB'))}
      ${sec(uiIcon('receipt', 'w-3.5 h-3.5 text-cyan-400'), _t('inv.guideLinkT'), _t('inv.guideLinkB'))}
      ${sec(uiIcon('building', 'w-3.5 h-3.5 text-sky-400'), _t('inv.guideCompT'), _t('inv.guideCompB'))}
      ${sec(uiIcon('users', 'w-3.5 h-3.5 text-sky-400'), _t('inv.guideGuestT'), _t('inv.guideGuestB'))}
      ${sec(uiIcon('camera', 'w-3.5 h-3.5 text-cyan-400'), _t('inv.guideSnackT'), _t('inv.guideSnackB'))}
      ${sec(uiIcon('wrench', 'w-3.5 h-3.5 text-cyan-400'), _t('inv.guideFixT'), _t('inv.guideFixB'))}
    </div>`);
}

function invRenderSettingsToggle() {
  const _t = typeof t === 'function' ? t : (k) => k;
  const on = invEnabled();
  return `
    <button type="button" onclick="invToggleEnabled()"
      class="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition ${
        on ? 'bg-cyan-500/15 border-cyan-500/45 text-white' : 'bg-zinc-900/90 border-border text-zinc-200 hover:bg-zinc-800'
      }">
      <div class="text-left min-w-0">
        <div class="text-xs font-semibold">${_t('inv.toggleTitle')}</div>
        <div class="text-[11px] text-zinc-400 mt-0.5">${_t('inv.toggleSub')}</div>
      </div>
      <span class="px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 ${on ? 'bg-cyan-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400'}">${on ? _t('inv.on') : _t('inv.off')}</span>
    </button>
  `;
}

// ---------- Kassenbon-Scan: Datei-Validierung & Aufbereitung ----------
function invIsPdfFile(file) {
  if (!file) return false;
  const t = String(file.type || '').toLowerCase();
  if (t === 'application/pdf') return true;
  return String(file.name || '').toLowerCase().trim().endsWith('.pdf');
}

function invIsImageFile(file) {
  if (!file) return false;
  const t = String(file.type || '').toLowerCase();
  if (t.startsWith('image/')) return true;
  return /\.(jpe?g|png|webp|heic|heif)$/i.test(String(file.name || '').toLowerCase().trim());
}

function invValidateReceiptFile(file) {
  const _t = typeof t === 'function' ? t : (k) => k;
  if (!file) throw new Error(_t('inv.errNoFile'));
  const isPdf = invIsPdfFile(file);
  const isImg = !isPdf && invIsImageFile(file);
  if (!isPdf && !isImg) {
    throw new Error(_t('inv.errBadFormat'));
  }
  const size = Number(file.size || 0);
  if (size <= 0) throw new Error(_t('inv.errEmptyFile'));
  if (isPdf && size > INV_RECEIPT_PDF_MAX_BYTES) {
    throw new Error(_t('inv.errPdfBig'));
  }
  if (isImg && size > INV_RECEIPT_IMG_MAX_BYTES) {
    throw new Error(_t('inv.errImgBig'));
  }
  return { isPdf, isImg };
}

function invBytesToBase64(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (typeof btoa === 'function') {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < u8.length; i += chunk) {
      bin += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
    }
    return btoa(bin);
  }
  if (typeof Buffer !== 'undefined') return Buffer.from(u8).toString('base64');
  throw new Error(typeof t === 'function' ? t('inv.errNoBase64') : 'Base64-Kodierung nicht verfügbar.');
}

async function invReadPdfReceipt(file) {
  let base64 = '';
  if (typeof FileReader !== 'undefined') {
    base64 = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => {
        const res = String(fr.result || '');
        const idx = res.indexOf(',');
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      fr.onerror = () => reject(new Error(typeof t === 'function' ? t('inv.errPdfRead') : 'PDF konnte nicht gelesen werden.'));
      fr.readAsDataURL(file);
    });
  } else if (typeof file.arrayBuffer === 'function') {
    const buf = await file.arrayBuffer();
    base64 = invBytesToBase64(buf);
  } else {
    throw new Error(typeof t === 'function' ? t('inv.errPdfUnsup') : 'PDF-Lesen wird in dieser Umgebung nicht unterstützt.');
  }
  if (!base64 || base64.length < 16) throw new Error(typeof t === 'function' ? t('inv.errPdfNoData') : 'PDF-Datei enthält keine lesbaren Daten.');
  let previewUrl = '';
  try {
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' && typeof Blob !== 'undefined' && file instanceof Blob) {
      previewUrl = URL.createObjectURL(file);
    }
  } catch (e) {}
  return {
    base64,
    mimeType: 'application/pdf',
    isPdf: true,
    fileName: String(file.name || 'Beleg.pdf'),
    fileSize: Number(file.size || 0),
    previewUrl
  };
}

function invClearLastReceipt() {
  if (invLastReceiptImg && invLastReceiptImg.previewUrl && String(invLastReceiptImg.previewUrl).startsWith('blob:')) {
    try { if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(invLastReceiptImg.previewUrl); } catch (e) {}
  }
  invLastReceiptImg = null;
}

async function invPrepareReceiptFile(file) {
  const { isPdf } = invValidateReceiptFile(file);
  if (isPdf) return invReadPdfReceipt(file);
  return invCompressReceipt(file);
}

function invReceiptPreviewHtml(receipt) {
  if (!receipt) return '';
  if (receipt.isPdf || receipt.mimeType === 'application/pdf') {
    const name = invEsc(receipt.fileName || 'PDF-Beleg');
    const sizeKb = receipt.fileSize > 0 ? `${Math.max(1, Math.round(receipt.fileSize / 1024))} KB` : '';
    const openLink = receipt.previewUrl
      ? `<a href="${invEsc(receipt.previewUrl)}" target="_blank" rel="noopener" class="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-cyan-300 shrink-0">${typeof t === 'function' ? t('inv.openBtn') : 'Öffnen'}</a>`
      : '';
    return `
      <div class="flex items-center justify-between gap-2 rounded-xl bg-zinc-900/80 border border-border px-3 py-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold shrink-0">PDF</span>
          <span class="text-xs text-zinc-200 truncate">${name}</span>
          ${sizeKb ? `<span class="text-[10px] text-zinc-500 shrink-0">${sizeKb}</span>` : ''}
        </div>
        ${openLink}
      </div>`;
  }
  return '';
}

// ---------- Kassenbon-Scan: Komprimierung ----------
async function invCompressReceipt(file) {
  const fit = (w, h) => {
    const ratio = Math.min(1, INV_RECEIPT_MAX_WIDTH / w, INV_RECEIPT_MAX_HEIGHT / h);
    return { w: Math.max(1, Math.round(w * ratio)), h: Math.max(1, Math.round(h * ratio)) };
  };
  const draw = (source, sw, sh) => {
    const { w, h } = fit(sw, sh);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error(typeof t === 'function' ? t('inv.errNoCanvas') : 'Canvas-Kontext nicht verfügbar.');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    const b64 = dataUrl.split(',')[1];
    if (!b64 || b64.length < 32) throw new Error(typeof t === 'function' ? t('inv.errCompressEmpty') : 'Bildkomprimierung ergab leere Daten.');
    return { base64: b64, mimeType: 'image/jpeg', previewUrl: dataUrl };
  };

  if (typeof createImageBitmap === 'function') {
    let bmp = null;
    try {
      bmp = await createImageBitmap(file);
      return draw(bmp, bmp.width, bmp.height);
    } catch (e) {
      // Fallback unten
    } finally {
      if (bmp && bmp.close) { try { bmp.close(); } catch (e) {} }
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      const t = setTimeout(() => reject(new Error('Zeitüberschreitung beim Laden des Fotos.')), 12000);
      el.onload = () => { clearTimeout(t); resolve(el); };
      el.onerror = () => { clearTimeout(t); reject(new Error('Foto konnte nicht gelesen werden (Format?).')); };
      el.src = url;
    });
    return draw(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ---------- Kassenbon-Scan: Gemini ----------
const INV_RECEIPT_SCHEMA = {
  type: 'object',
  properties: {
    store: { type: 'string' },
    date: { type: 'string' },
    totalAmount: { type: 'number' },
    isAwayOrGastro: { type: 'boolean' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          rawName: { type: 'string' },
          normalizedName: { type: 'string' },
          consumptionType: { type: 'string', enum: ['STOCK', 'DIRECT_FOOD', 'NON_FOOD'] },
          quantity: { type: 'number' },
          unit: { type: 'string', enum: ['g', 'kg', 'mg', 'ml', 'l', 'Stk', 'x'] },
          packSizeGrams: { type: 'number' },
          estimatedPieces: { type: 'number' },
          unitWeightG: { type: 'number' },
          totalPrice: { type: 'number' },
          category: { type: 'string' },
          estKcal: { type: 'number' },
          estProtein: { type: 'number' },
          estCarbs: { type: 'number' },
          estFat: { type: 'number' },
          nutritionEstimate: {
            type: 'object',
            properties: {
              estimatedGrams: { type: 'number' },
              kcal: { type: 'number' },
              protein: { type: 'number' },
              carbs: { type: 'number' },
              fat: { type: 'number' },
              confidence: { type: 'string', enum: ['high', 'medium', 'low'] }
            }
          },
          accountTag: { type: 'string', enum: ['FOOD_STOCK', 'SUPPLEMENT_STOCK', 'SPORT_GEAR', 'SPORT_EVENT', 'MEDICAL_DIAGNOSTIC', 'FUEL', 'DEPOSIT', 'OTHER'] },
          taxRate: { type: 'number' }
        },
        required: ['rawName', 'normalizedName', 'consumptionType', 'quantity', 'unit', 'packSizeGrams', 'totalPrice', 'category']
      }
    }
  },
  required: ['store', 'date', 'totalAmount', 'items']
};

const INV_RECEIPT_PROMPT = `Du erhältst das Foto oder PDF-Dokument eines deutschen Kassenbons, einer E-Rechnung oder eines Lieferdienst-Belegs (auch mehrseitig). Wandle ihn in strukturiertes JSON um.
Regeln:
- Bei mehrseitigen PDFs oder Lieferdienst-Rechnungen alle Seiten vollständig auslesen; Liefergebühren, Trinkgeld oder Servicegebühren als "NON_FOOD" erfassen (nicht als Lebensmittel).
- store: Name der Kette (z. B. "REWE", "EDEKA", "ALDI").
- date: Kaufdatum als YYYY-MM-DD (leerer String, falls nicht lesbar).
- totalAmount: Gesamtbetrag (Summe) in Euro.
- isAwayOrGastro: true bei Auswärtskonsum / Gastronomie (Restaurant, Café, Bar, Bäckerei mit Verzehr vor Ort, Kiosk, Imbiss, Mensa, Kantine, Lieferservice/Takeaway-Getränk, Eisdiele, Pub usw.). false bei klassischem Supermarkt-, Discounter-, Drogerie- oder Getränkemarkt-Einkauf für zu Hause (z. B. REWE, EDEKA, ALDI, Lidl, Netto, Kaufland, dm, Trinkgut).
- items: jede Artikelposition einzeln.
  - Menüs / Combos / Bundles (z. B. Fast-Food-Menüs wie „King Menü“, „McMenü“, Mittagsmenüs mit EINEM Gesamtpreis und darunter aufgelisteten Bestandteilen ohne Einzelpreis): Zerlege das Menü in seine einzelnen verzehrbaren Bestandteile (z. B. Burger/Hauptgericht, Pommes/Beilage, Getränk) als separate items. Reine Verpackungs- oder Zubereitungshinweise ohne eigenen Preis (z. B. „Einwegbecher“, „Ohne Sauce“, „mit Eis“) weglassen. Teile den Menüpreis realistisch und anteilig auf die Bestandteile auf, sodass deren Summe exakt dem Menüpreis entspricht, und gib jedem Bestandteil eigene unit/packSizeGrams/category/nutritionEstimate.
  - rawName: Text exakt wie auf dem Bon (bei aufgeteilten Menü-Bestandteilen den jeweiligen Unterpunkt, ggf. mit Menü-Hinweis in Klammern).
  - normalizedName: lesbarer deutscher Produktname ohne Marke und ohne Mengenangabe (z. B. "JA! HAFERFL. ZART 500G" -> "Haferflocken").
  - consumptionType: "STOCK" für Vorratsware, die zu Hause gelagert wird (Haferflocken, Öl, TK-Beeren, Eier, Packungen); "DIRECT_FOOD" für Direktverzehr bzw. To-go-Artikel und Gastronomie, die sofort verzehrt werden (Bäcker, Café, Restaurant, Mensa, Takeaway, Kaffee, belegte Brötchen, Einzelriegel, To-Go-Getränke, einzelne Snacks); "NON_FOOD" für alles Nicht-Essbare und Sonstiges (Pfand, Tüten, Drogerie, Haushalt, Tierfutter usw.).
  - quantity: Anzahl gekaufter Packungen/Stück (bei Gewichtsware wie Obst/Gemüse/Fleisch: 1).
  - unit: "g" für feste Ware, "ml" für Flüssigkeiten (Lebensmittel), "l" für Kraftstoff auf Tankquittungen (Benzin, Super E5/E10, Diesel).
  - packSizeGrams: Inhalt EINER Einheit in g bzw. ml (bei Gewichtsware das Gesamtgewicht der Position; Eier 10er = ca. 600; Zitrone ca. 100; bei Tankquittungen die getankten Liter als Zahl, z. B. 42.5 mit quantity 1). Wenn unbekannt, schätze einen typischen Wert; nur wenn völlig unmöglich 0.
  - estimatedPieces & unitWeightG: Nur bei stückbasierten Lebensmitteln (Obst, Gemüse, Eier, Brötchen/Gebäck – z. B. Waage-Bon "Bananen 0,600 kg" oder "Eier 10er"): geschätzte Stückzahl (estimatedPieces, z. B. 5) und abgeleitetes Stückgewicht in Gramm (unitWeightG = packSizeGrams / estimatedPieces, z. B. 120). Bei Schüttgut/Flüssigkeiten (Mehl, Haferflocken, Milch, Öl) weglassen oder 0.
  - totalPrice: Gesamtpreis der Position in Euro nach Rabatt (bei "2 x 0,99" = 1,98). Pfand-Rückgabe und Rabatte sind negativ.
  - accountTag: bei Pfand-Auslage (z. B. +0,25 €) und Leergut-/Pfand-Rückgabe (negativer Betrag) immer "DEPOSIT" setzen (consumptionType dann "NON_FOOD"). Sonst weglassen, falls nicht weiter spezifiziert.
  - nutritionEstimate: Pflicht bei DIRECT_FOOD — geschätzte Nährwerte für die GESAMTE Position anhand von Artikelbezeichnung, Portionsgröße/Gewicht, Preisniveau und Händlerkontext: { estimatedGrams, kcal, protein, carbs, fat, confidence ("high"|"medium"|"low") }. Zusätzlich estKcal, estProtein, estCarbs, estFat (oder weglassen bei STOCK/NON_FOOD).
  - category: eine von "Obst & Gemüse", "Pflanzliche Alternativen", "Konserven & Eingelegtes", "Tiefkühl", "Getränke (alkoholfrei)", "Alkohol & Bier", "Milchprodukte & Eier", "Fleisch & Fisch", "Außer-Haus / Fertiggerichte", "Süßes & Snacks", "Hülsenfrüchte & Trockenvorrat", "Backwaren & Backzutaten", "Öle, Saucen & Gewürze", "Nüsse, Kerne & Aufstriche", "Medikamente / Supplements", "Haushalt & Hygiene", "Sonstiges".
Erfinde keine Positionen. Lass Summen-, Zahlungs- und MwSt.-Zeilen weg.`;

// ---------- KI-Prompts: Spanisch (App-Sprache „es“, z. B. spanische Kassenbons) ----------
// Wichtig: category muss weiterhin EXAKT eine der deutschen Kategorie-IDs sein (INV_CATEGORIES),
// consumptionType/unit bleiben die festen Enum-Werte. Nur Produktnamen und Texte folgen der App-Sprache.
function invIsEs() { return typeof appLang !== 'undefined' && appLang === 'es'; }

const INV_RECEIPT_PROMPT_ES = `Recibes la foto o el documento PDF de un ticket de compra, factura electrónica o recibo de envío (puede tener varias páginas, normalmente español o alemán). Conviértelo en JSON estructurado.
Reglas:
- En PDFs de varias páginas o pedidos a domicilio, extrae todas las páginas; los gastos de envío, propina o tarifa de servicio van como "NON_FOOD".
- store: nombre de la cadena (p. ej. "Mercadona", "Carrefour", "Lidl", "Dia").
- date: fecha de compra como YYYY-MM-DD (cadena vacía si no es legible). Las fechas en tickets españoles suelen ser DD/MM/AAAA.
- totalAmount: importe total en euros. Los tickets españoles usan coma decimal ("1,98" = 1.98).
- isAwayOrGastro: true en consumo fuera de casa / hostelería (restaurante, cafetería, bar, panadería con consumo en el local, quiosco, comida rápida, cantina, delivery/bebida para llevar). false en compras clásicas de supermercado, droguería o tienda de bebidas para casa (p. ej. Mercadona, Carrefour, Lidl, Dia, REWE, ALDI).
- items: cada línea de artículo por separado.
  - Menús / combos / ofertas (p. ej. menús de comida rápida con UN precio total y componentes listados debajo sin precio individual): divide el menú en sus componentes comestibles/bebibles individuales (p. ej. hamburguesa/plato principal, patatas/guarnición, bebida) como items separados. Omite notas de envase o preparación sin precio propio (p. ej. «vaso desechable», «sin salsa», «con hielo»). Reparte el precio total del menú de forma realista y proporcional entre los componentes para que su suma coincida exactamente con el precio del menú, y asigna a cada uno su unit/packSizeGrams/category/nutritionEstimate.
  - rawName: texto exactamente como en el ticket (en componentes de un menú dividido, la sublínea correspondiente).
  - normalizedName: nombre de producto legible en español, sin marca ni cantidad (p. ej. "AVENA COPOS 500G" -> "Copos de avena").
  - consumptionType: "STOCK" para productos de despensa que se guardan en casa (copos de avena, aceite, frutos rojos congelados, huevos, envases); "DIRECT_FOOD" para consumo inmediato o comida para llevar (café, bocadillos, barritas sueltas, artículos de panadería/bar/cafetería, snacks sueltos); "NON_FOOD" para todo lo no comestible y otros (envases retornables, bolsas, droguería, hogar, comida para mascotas, etc.).
  - quantity: número de envases/unidades compradas (en productos a peso como fruta/verdura/carne: 1).
  - unit: "g" para productos sólidos, "ml" para líquidos (alimentos), "l" para combustible en tickets de gasolinera (gasolina, diésel).
  - packSizeGrams: contenido de UNA unidad en g, ml o l (en productos a peso, el peso total de la línea; huevos docena = aprox. 720; un limón aprox. 100; en combustible, los litros repostados como número, p. ej. 42.5 con quantity 1). Si se desconoce, estima un valor típico; solo si es imposible, 0.
  - estimatedPieces & unitWeightG: Solo en alimentos contables (fruta, verdura, huevos, panecillos/bollería — p. ej. fruta pesada en báscula): número estimado de piezas (estimatedPieces) y peso unitario derivado en gramos (unitWeightG = packSizeGrams / estimatedPieces). En productos a granel o líquidos (harina, avena, leche, aceite), omitir o poner 0.
  - totalPrice: precio total de la línea en euros tras descuento (con "2 x 0,99" = 1,98). Las devoluciones de envases y los descuentos son negativos.
  - accountTag: en envases retornables / fianza (+0,25 €) y devoluciones de envases (importe negativo) pon siempre "DEPOSIT" (con consumptionType "NON_FOOD"). En el resto, omitir salvo indicación.
  - nutritionEstimate: obligatorio en DIRECT_FOOD — valores nutricionales estimados de TODA la línea según nombre, tamaño de porción/peso, precio y contexto del comercio: { estimatedGrams, kcal, protein, carbs, fat, confidence ("high"|"medium"|"low") }. También estKcal, estProtein, estCarbs, estFat (omitir en STOCK/NON_FOOD).
  - category: una de estas cadenas EXACTAS (en alemán, no las traduzcas): "Obst & Gemüse", "Pflanzliche Alternativen", "Konserven & Eingelegtes", "Tiefkühl", "Getränke (alkoholfrei)", "Alkohol & Bier", "Milchprodukte & Eier", "Fleisch & Fisch", "Außer-Haus / Fertiggerichte", "Süßes & Snacks", "Hülsenfrüchte & Trockenvorrat", "Backwaren & Backzutaten", "Öle, Saucen & Gewürze", "Nüsse, Kerne & Aufstriche", "Medikamente / Supplements", "Haushalt & Hygiene", "Sonstiges".
No inventes líneas. Omite las líneas de totales, pago e IVA.`;

async function invCallGeminiReceipt(apiKey, base64, mimeType, signal, hint = '') {
  const es = invIsEs();
  const awayAddendum = invReceiptScanContext !== 'stock' && invConsumptionMode() !== 'HOME'
    ? (es
      ? '\n\nMODO FUERA DE CASA ACTIVO (awayMode=true): Clasifica todas las comidas y bebidas obligatoriamente como "DIRECT_FOOD" (no "STOCK").'
      : '\n\nAUSWÄRTSMODUS AKTIV (awayMode=true): Klassifiziere alle Speisen und Getränke zwingend als "DIRECT_FOOD" (nicht "STOCK").')
    : '';
  const basePrompt = (es ? INV_RECEIPT_PROMPT_ES : INV_RECEIPT_PROMPT) + (typeof saEnabled === 'function' && saEnabled() ? saReceiptPromptAddendum() : '') + awayAddendum;
  const prompt = hint ? `${basePrompt}\n\n${es ? 'INDICACIÓN DE CORRECCIÓN DEL USUARIO (tiene prioridad sobre tu primera valoración)' : 'KORREKTURHINWEIS DES NUTZERS (hat Vorrang vor deiner ersten Einschätzung)'}: ${hint}` : basePrompt;
  return invCallGemini(apiKey, [{ text: prompt }, { inlineData: { mimeType, data: base64 } }], INV_RECEIPT_SCHEMA, signal);
}

const invNoThinkingModels = new Set(JSON.parse(localStorage.getItem('fuel_flow_no_think_models') || '[]'));
let invLastFastModel = localStorage.getItem('fuel_flow_fast_model') || '';

async function invCallGemini(apiKey, parts, schema, signal, opts = {}) {
  const timeoutMs = Number(opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : INV_RECEIPT_TIMEOUT_MS;
  if (typeof aiGenerate === 'function') {
    try {
      const res = await aiGenerate({
        parts,
        system: opts.systemInstruction ? String(opts.systemInstruction) : '',
        jsonMode: true,
        responseJsonSchema: schema || null,
        temperature: typeof opts.temperature === 'number' ? opts.temperature : 0.1,
        maxTokens: typeof opts.maxOutputTokens === 'number' ? opts.maxOutputTokens : 4096,
        timeoutMs,
        signal
      });
      const raw = typeof aiExtractJson === 'function' ? aiExtractJson(res.text) : String(res.text || '');
      return JSON.parse(raw);
    } catch (err) {
      if (signal && signal.aborted) throw new Error('__cancelled__');
      throw err;
    }
  }
  throw new Error('KI-Adapter nicht geladen.');
}

// ---------- Scan-Modal ----------
let invScanAbort = null;
let invReceiptScanContext = 'stock'; // 'stock' | 'direct' | 'link'

function openReceiptScanModal(mode = 'stock') {
  if (!invEnabled()) return;
  invReceiptScanContext = ['direct', 'link', 'stock'].includes(mode) ? mode : 'stock';
  invDraft = null;
  invClearLastReceipt();
  const savedKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  const openCount = invReceiptScanContext === 'link' ? invOpenReceiptEntries().length : 0;
  const title = invReceiptScanContext === 'direct'
    ? 'Bonerfassung (Direktverzehr)'
    : (invReceiptScanContext === 'link' ? 'Bon nacherfassen' : 'Bon für Wareneingang');
  const subtitle = invReceiptScanContext === 'direct'
    ? 'Foto oder PDF-Beleg (z. B. eBon, Rechnung) für den Direktverzehr. Die Datei wird nicht gespeichert.'
    : (invReceiptScanContext === 'link'
      ? 'Bild oder PDF-Beleg für bereits geloggte Einträge nacherfassen. Die Datei wird nicht gespeichert.'
      : 'Foto oder PDF-Beleg (z. B. eBon, Rechnung) – Positionen gehen ins Lager. Die Datei wird nicht gespeichert.');
  openModal(`
    <div class="space-y-3" ${invReceiptScanContext === 'link' ? 'data-link-receipt-modal="1"' : ''} ondragover="event.preventDefault()" ondrop="invHandleReceiptDrop(event)">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${title}</h3>
          <p class="text-[11px] text-zinc-400">${subtitle}</p>
        </div>
        <button type="button" onclick="invCancelScan(); invClearLastReceipt(); closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${invReceiptScanContext !== 'stock' ? invRenderModePills(`openReceiptScanModal('${invReceiptScanContext}')`) : ''}
      ${savedKey ? '' : `
        <div class="rounded-2xl bg-cyan-500/10 border border-cyan-500/30 p-3 space-y-2">
          <div class="text-[11px] text-cyan-300">Gemini API-Key fehlt (derselbe Key wie bei „KI-Mahlzeit scannen“).</div>
          <div class="flex gap-2">
            <input type="password" id="invApiKeyInput" autocomplete="new-password" data-lpignore="true" data-1p-ignore="true" placeholder="AIzaSy..."
              class="flex-1 min-w-0 px-3 py-2 rounded-xl bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-cyan-500" />
            <button type="button" onclick="invSaveApiKey()" class="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs text-white font-semibold">Speichern</button>
          </div>
        </div>`}
      ${typeof emberCaptureRenderBar === 'function' ? emberCaptureRenderBar({
        key: 'inv_receipt_scan',
        allowPdf: true,
        multiple: false,
        maxPdfBytes: INV_RECEIPT_PDF_MAX_BYTES,
        maxImageBytes: INV_RECEIPT_IMG_MAX_BYTES,
        ariaLabel: 'Beleg per Kamera, Galerie oder PDF erfassen',
        onFiles: (files, ev) => invHandleReceiptFile(ev)
      }) : `<div class="grid grid-cols-2 gap-2">
        <label class="flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-dashed border-zinc-600 text-xs font-semibold text-white cursor-pointer">
          ${uiIcon('camera', 'w-4 h-4')}<span>Kamera</span>
          <input type="file" accept="image/*" capture="environment" class="hidden" onchange="invHandleReceiptFile(event)">
        </label>
        <label class="flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-dashed border-zinc-600 text-xs font-semibold text-white cursor-pointer">
          ${uiIcon('file', 'w-4 h-4')}<span>Foto / PDF</span>
          <input type="file" accept="${INV_RECEIPT_ACCEPT}" class="hidden" onchange="invHandleReceiptFile(event)">
        </label>
      </div>`}
      <div class="text-[10px] text-zinc-500 text-center">Unterstützt Fotos (JPG, PNG, WebP, HEIC) und PDF-Belege (max. 12 MB) · Drag &amp; Drop möglich</div>
      ${openCount > 0 ? `<button type="button" onclick="invOpenSnacksModal()" class="w-full py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] text-sky-300 font-medium transition">Offene Einträge ohne Beleg anzeigen (${openCount})</button>` : ''}
      ${invReceiptScanContext === 'link' && invLastSnackUndo && invLastSnackUndo.entries.length ? `
        <div class="flex items-center justify-between gap-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-3 py-2">
          <span class="text-[11px] text-cyan-200 truncate">${invEsc(invLastSnackUndo.label)}</span>
          <button type="button" onclick="invUndoLastSnackAction(true)" class="shrink-0 px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-[11px] text-cyan-300 font-semibold">↺ Rückgängig</button>
        </div>` : ''}
      <div id="invScanStatus" class="text-xs text-zinc-400 text-center"></div>
      <button type="button" onclick="invOpenFuelDraft()" class="w-full py-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-cyan-300 inline-flex items-center justify-center gap-1.5 transition">${uiIcon('fuel', 'w-3.5 h-3.5')}<span>Tankquittung manuell erfassen</span></button>
    </div>
  `);
}

function invOpenFuelDraft() {
  if (!invEnabled()) return;
  const item = {
    rawName: 'Super E10',
    name: 'Super E10',
    consumptionType: 'NON_FOOD',
    ...(typeof saEnabled === 'function' && saEnabled() ? { accountTag: 'FUEL', taxRate: 19 } : {}),
    logToDaily: false,
    estKcal: 0, estProtein: 0, estCarbs: 0, estFat: 0,
    quantity: 1,
    unit: 'l',
    packSizeGrams: 0,
    totalPrice: 0,
    category: 'Sonstiges',
    activityType: 'car_petrol',
    invKey: 'super-e10',
    known: false,
    aliasKnown: false
  };
  invDraft = {
    store: 'Tankstelle',
    date: getTodayStr(),
    totalAmount: 0,
    items: [item]
  };
  invRenderReview();
}

function invSaveApiKey() {
  const v = (document.getElementById('invApiKeyInput')?.value || '').trim();
  if (!v) return;
  try { localStorage.setItem(GEMINI_KEY_STORAGE, v); } catch (e) {}
  showToast('🔑 API-Key gespeichert');
  openReceiptScanModal(invReceiptScanContext);
}

// ---------- Einspruch gegen KI-Ergebnisse ----------
const INV_ITEM_SCHEMA = INV_RECEIPT_SCHEMA.properties.items.items;

// ---------- 3-Wege-Klassifizierung je Bon-Position ----------
const INV_CONS_TYPES = ['STOCK', 'DIRECT_FOOD', 'NON_FOOD'];
const INV_CONS_LABELS = { STOCK: 'Lager', DIRECT_FOOD: 'Direkt', NON_FOOD: 'Sonst.' };

function invConsType(raw) {
  const t = String(raw && raw.consumptionType || '').toUpperCase();
  if (INV_CONS_TYPES.includes(t)) return t;
  return raw && raw.isFood === false ? 'NON_FOOD' : 'STOCK'; // ältere Stände / Modelle ohne das Feld
}

// Bäcker-/Café-Bons: Direktverzehr wird standardmäßig ins heutige Daily Log übernommen
function invIsEatOutStore(store) {
  return /b[äa]e?ck|caf[eé]|coffee|kaffee|bistro|mensa|imbiss|snack|kantine|starbucks|subway|konditor|to go/i.test(String(store || ''));
}

function invTipValue(v) {
  const n = invNum(v, 0);
  return Math.max(0, invRound(n, 2));
}

function invPurchaseTip(p) {
  return invTipValue(p && (p.tip_amount ?? p.tipAmount));
}

function invFmtDec(n) {
  const v = invRound(Number(n) || 0, 2);
  return v.toFixed(2).replace('.', ',');
}

// Split-Summen: stockFood + directFood + nonFood === baseTotal (ohne Trinkgeld), totalAmount === baseTotal + tipAmount
function invSplitTotals(items, totalAmount, tipAmount = 0) {
  let stock = 0, direct = 0, non = 0, guest = 0;
  (items || []).forEach(it => {
    const v = Number(it.totalPrice) || 0;
    if (it.consumptionType === 'STOCK') stock += v;
    else if (it.consumptionType === 'DIRECT_FOOD') {
      const g = invGuestPct(it) / 100; // Anteil „Für Dritte / eingeladen“
      guest += v * g;
      direct += v * (1 - g);
    }
    else non += v;
  });
  stock = invRound(stock, 2); direct = invRound(direct, 2); non = invRound(non, 2); guest = invRound(guest, 2);
  const tip = invTipValue(tipAmount);
  let baseTotal = invRound(Number(totalAmount) || 0, 2);
  let adjustment = 0;
  if (baseTotal > 0) {
    const nonFood = invRound(baseTotal - stock - direct - guest, 2);
    adjustment = invRound(nonFood - non, 2);
    non = nonFood;
  } else {
    baseTotal = invRound(stock + direct + non + guest, 2);
  }
  const total = invRound(baseTotal + tip, 2);
  return {
    stockFood: stock,
    directFood: direct,
    nonFood: non,
    ...(guest > 0 ? { guestAmount: guest } : {}),
    ...(tip > 0 ? { tipAmount: tip } : {}),
    totalAmount: total,
    ...(Math.abs(adjustment) >= 0.005 ? { adjustment } : {})
  };
}

// „Für Dritte / eingeladen“: Anteil (0–100 %) einer Direktverzehr-Position, den eine andere Person verzehrt hat.
// Nur bei Direkt und ohne Verknüpfung mit einem bereits geloggten Eintrag wirksam.
function invGuestPct(it) {
  if (!it || it.consumptionType !== 'DIRECT_FOOD' || it.linkEntryId) return 0;
  const n = Number(it.guestPct);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
}

// Split eines (ggf. älteren) archivierten Bons
function invPurchaseSplit(p) {
  if (p.splitTotals) return p.splitTotals;
  const food = invRound(Number(p.foodAmount) || 0, 2);
  const total = invRound(Number(p.totalAmount) || 0, 2);
  return { stockFood: food, directFood: 0, nonFood: invRound(total - food, 2), totalAmount: total };
}

// Gäste-Anteil (Bewirtung) eines Bons in €, 0 bei älteren Bons
function invPurchaseGuest(p) {
  return invRound(Number(p && p.splitTotals && p.splitTotals.guestAmount) || 0, 2);
}

// Reiner Außer-Haus-/Restaurant-Beleg (nur Direktverzehr, kein Lagerzugang)
function invIsEatOutPurchase(p) {
  if (!p) return false;
  const items = p.items || [];
  if (items.some(it => it.consumptionType === 'STOCK')) return false;
  if (items.some(it => it.accountTag === 'SPORT_GEAR' || it.accountTag === 'SPORT_EVENT' || it.accountTag === 'MEDICAL_DIAGNOSTIC')) return false;
  const sp = invPurchaseSplit(p);
  if ((Number(sp.stockFood) || 0) > 0) return false;
  return items.some(it => it.consumptionType === 'DIRECT_FOOD') || (Number(sp.directFood) || 0) > 0;
}

function invDisputeToggle(i) {
  const it = invDraft && invDraft.items[i];
  if (!it) return;
  it.disputeOpen = !it.disputeOpen;
  invRenderReview();
}

function invDisputeReject(i) {
  const it = invDraft && invDraft.items[i];
  if (!it) return;
  it.consumptionType = 'NON_FOOD';
  it.logToDaily = false;
  it.disputeOpen = false;
  if (typeof saSyncTag === 'function') saSyncTag(it);
  invRenderReview();
  if (typeof showToast === 'function') showToast('Position abgelehnt – wird nicht übernommen.');
}

// Einzelne Position mit Korrekturhinweis neu auswerten (nur Text, kein Bild -> wenige Tokens)
async function invDisputeReevaluate(i) {
  const it = invDraft && invDraft.items[i];
  if (!it) return;
  const hint = String((document.getElementById('invDisputeHint' + i) || {}).value || '').trim();
  if (!hint) { if (typeof showToast === 'function') showToast('Bitte kurz beschreiben, was falsch erkannt wurde.'); return; }
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) { if (typeof showToast === 'function') showToast('Gemini API-Key fehlt.'); return; }
  it.disputeBusy = true;
  invRenderReview();
  try {
    const itemJson = JSON.stringify({ rawName: it.rawName, normalizedName: it.name, consumptionType: it.consumptionType, quantity: it.quantity, unit: it.unit, packSizeGrams: it.packSizeGrams, totalPrice: it.totalPrice, category: it.category });
    const prompt = invIsEs()
      ? (`Corriges UNA línea de un ticket de compra según una indicación del usuario. Devuelve exactamente esa línea como objeto JSON (campos: rawName, normalizedName (nombre legible en español), consumptionType (STOCK = despensa, DIRECT_FOOD = consumo inmediato/para llevar, NON_FOOD = no alimentario/envases retornables), quantity, unit g/ml, packSizeGrams = contenido de UNA unidad en g o ml, totalPrice = precio total de la línea en euros, category (cadena EXACTA en alemán: "Obst & Gemüse", "Pflanzliche Alternativen", "Konserven & Eingelegtes", "Tiefkühl", "Getränke (alkoholfrei)", "Alkohol & Bier", "Milchprodukte & Eier", "Fleisch & Fisch", "Außer-Haus / Fertiggerichte", "Süßes & Snacks", "Hülsenfrüchte & Trockenvorrat", "Backwaren & Backzutaten", "Öle, Saucen & Gewürze", "Nüsse, Kerne & Aufstriche", "Medikamente / Supplements", "Haushalt & Hygiene" o "Sonstiges"); en DIRECT_FOOD además valores nutricionales estimados de toda la línea: estKcal, estProtein, estCarbs, estFat). No inventes nada.\n`
      + `Valoración anterior: ${itemJson}\n`
      + `Indicación del usuario (tiene prioridad): ${hint}`)
      : (`Du korrigierst EINE Position eines deutschen Kassenbons anhand eines Nutzerhinweises. Gib genau diese eine Position als JSON-Objekt zurück (Felder: rawName, normalizedName, consumptionType (STOCK = Vorrat, DIRECT_FOOD = Direktverzehr/To-go, NON_FOOD = Nicht-Lebensmittel/Pfand), quantity, unit g/ml, packSizeGrams = Inhalt EINER Einheit in g bzw. ml, totalPrice = Gesamtpreis der Position in Euro, category; bei DIRECT_FOOD zusätzlich geschätzte Nährwerte der ganzen Position: estKcal, estProtein, estCarbs, estFat). Erfinde nichts.\n`
      + `Bisherige Auswertung: ${itemJson}\n`
      + `Hinweis des Nutzers (hat Vorrang): ${hint}`);
    const fixed = await invCallGemini(apiKey, [{ text: prompt }], INV_ITEM_SCHEMA, null);
    const name = String(fixed.normalizedName || it.name).trim() || it.name;
    const m = invFindMatch(name);
    Object.assign(it, {
      name: m ? m.name : name,
      consumptionType: invConsType(fixed),
      logToDaily: invConsType(fixed) === 'DIRECT_FOOD' && (it.consumptionType === 'DIRECT_FOOD' ? !!it.logToDaily : true),
      estKcal: Math.max(0, invNum(fixed.estKcal, 0)),
      estProtein: Math.max(0, invNum(fixed.estProtein, 0)),
      estCarbs: Math.max(0, invNum(fixed.estCarbs, 0)),
      estFat: Math.max(0, invNum(fixed.estFat, 0)),
      quantity: Math.max(0, invNum(fixed.quantity, it.quantity)) || 1,
      unit: fixed.unit === 'ml' ? 'ml' : 'g',
      packSizeGrams: Math.max(0, invNum(fixed.packSizeGrams, it.packSizeGrams)),
      totalPrice: invRound(invNum(fixed.totalPrice, it.totalPrice), 2),
      category: String(fixed.category || it.category),
      invKey: m ? m.foodId : invSlug(name),
      known: !!m,
      aliasKnown: false,
      disputeOpen: false
    });
    if (typeof saSyncTag === 'function') saSyncTag(it);
    if (value !== 'NON_FOOD' && it.accountTag === 'DEPOSIT' && !(typeof saEnabled === 'function' && saEnabled())) delete it.accountTag;
    if (typeof showToast === 'function') showToast('✓ Position neu ausgewertet');
  } catch (err) {
    if (typeof showToast === 'function') showToast('Neu-Auswertung fehlgeschlagen: ' + (err && err.message ? err.message : 'Fehler'));
  } finally {
    it.disputeBusy = false;
    invRenderReview();
  }
}

// Gesamten Bon mit Korrekturhinweis erneut auswerten (nutzt das im Arbeitsspeicher gehaltene, verkleinerte Foto)
async function invDisputeWholeReceipt() {
  const hint = String((document.getElementById('invDisputeAllHint') || {}).value || '').trim();
  if (!hint) { if (typeof showToast === 'function') showToast('Bitte kurz beschreiben, was falsch erkannt wurde.'); return; }
  if (!invLastReceiptImg) { if (typeof showToast === 'function') showToast('Beleg nicht mehr verfügbar – bitte Bon erneut scannen.'); return; }
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) return;
  const btn = document.getElementById('invDisputeAllBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Wird neu ausgewertet …'; }
  try {
    const data = await invCallGeminiReceipt(apiKey, invLastReceiptImg.base64, invLastReceiptImg.mimeType, null, hint);
    invBuildDraft(data);
    invRenderReview();
    if (typeof showToast === 'function') showToast('✓ Bon neu ausgewertet');
  } catch (err) {
    if (btn) { btn.disabled = false; btn.textContent = 'Bon neu auswerten'; }
    if (typeof showToast === 'function') showToast('Neu-Auswertung fehlgeschlagen: ' + (err && err.message ? err.message : 'Fehler'));
  }
}

function invCancelScan() {
  invScanRunId++;
  if (invScanAbort) { try { invScanAbort.abort(); } catch (e) {} invScanAbort = null; }
}

async function invHandleReceiptFile(ev) {
  const file = ev && ev.target && ev.target.files && ev.target.files[0];
  if (ev && ev.target) ev.target.value = '';
  return invProcessReceiptFile(file);
}

async function invHandleReceiptDrop(ev) {
  if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
  const file = ev && ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
  return invProcessReceiptFile(file);
}

async function invProcessReceiptFile(file) {
  if (!file) return;
  const statusEl = () => document.getElementById('invScanStatus');
  const setStatus = (html) => { const el = statusEl(); if (el) el.innerHTML = html; };

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    setStatus('<span class="text-rose-400">❌ Keine Internetverbindung. Für die Beleg-Auswertung wird Internet benötigt.</span>');
    return;
  }

  let apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) {
    const typed = (document.getElementById('invApiKeyInput')?.value || '').trim();
    if (typed) { apiKey = typed; try { localStorage.setItem(GEMINI_KEY_STORAGE, typed); } catch (e) {} }
  }
  if (!apiKey) { setStatus('<span class="text-rose-400">Bitte zuerst den Gemini API-Key eintragen.</span>'); return; }

  const runId = ++invScanRunId;
  invScanAbort = new AbortController();
  const started = Date.now();
  const timer = setInterval(() => {
    if (runId !== invScanRunId) return clearInterval(timer);
    setStatus(`Beleg wird ausgelesen … ${Math.round((Date.now() - started) / 1000)} s <button type="button" onclick="invCancelScan(); openReceiptScanModal(invReceiptScanContext)" class="ml-2 underline text-zinc-300">Abbrechen</button>`);
  }, 500);
  setStatus(invIsPdfFile(file) ? 'PDF wird vorbereitet …' : 'Foto wird vorbereitet …');
  try {
    const prepared = await invPrepareReceiptFile(file);
    if (runId !== invScanRunId) return;
    invClearLastReceipt();
    invLastReceiptImg = prepared; // nur im Arbeitsspeicher, für Einspruch/Neu-Auswertung
    const data = await invCallGeminiReceipt(apiKey, prepared.base64, prepared.mimeType, invScanAbort.signal);
    if (runId !== invScanRunId) return;
    invBuildDraft(data);
    invRenderReview();
  } catch (err) {
    if (runId !== invScanRunId || (err && err.message === '__cancelled__')) return;
    setStatus(`<span class="text-rose-400">❌ ${invEsc(err.message || 'Fehler beim Auslesen')}</span>`);
  } finally {
    clearInterval(timer);
    if (runId === invScanRunId) invScanAbort = null;
  }
}

// ---------- Review-Modal ----------
function invIsGastroStore(storeName) {
  const s = String(storeName || '').trim();
  if (!s) return false;
  return /\b(bäcker|bäckerei|backwerk|kamps|steiskal|dat backhus|caf[eé]|kaffee|espresso|starbucks|costa|restaurant|bistro|mensa|kantine|imbiss|döner|kebab|pizza|pizzeria|sushi|burger|mcdonald|burger\s*king|kfc|subway|nordsee|dean\s*&?\s*david|hans\s*im\s*glück|l'osteria|vapiano|wirtshaus|gasthaus|brauhaus|trattoria|osteria|taverna|takeaway|to\s*go|curry|eisdiele|gelateria|panader[ií]a|cafeter[ií]a|restaurante)\b/i.test(s);
}

function invApplyDraftPieceTracking(it, invMatch = null) {
  if (!it || typeof resolvePieceTracking !== 'function') return false;
  if (it.pieceCountManualOverride === true) return !!it.trackDiscreteUnits;
  const match = invMatch || (it.invKey && state.inventory ? state.inventory[it.invKey] : null) || invFindMatch(it.name);
  const evalItem = { ...it };
  delete evalItem.trackDiscreteUnits;
  delete evalItem.pieceCountManualOverride;
  const pt = resolvePieceTracking({ item: evalItem, invItem: match });
  if (pt.track) {
    it.trackDiscreteUnits = true;
    it.pieceCountAuto = true;
    if (!(Number(it.unitWeightG) > 0) && pt.suggestedUnitSize > 0) it.unitWeightG = pt.suggestedUnitSize;
    if (!it.unitLabel && pt.suggestedUnitLabel && pt.suggestedUnitLabel !== 'Stück') it.unitLabel = pt.suggestedUnitLabel;
  } else {
    it.trackDiscreteUnits = false;
    delete it.pieceCountAuto;
  }
  return pt.track;
}

function invIsDepositItem(it) {
  if (!it) return false;
  if (it.accountTag === 'DEPOSIT' || it.origAccountTag === 'DEPOSIT') return true;
  return /\bpfand\b|leergut/i.test(`${it.rawName || ''} ${it.name || ''}`);
}

function invApplyReceiptAwayMode(draft, isAway) {
  if (!draft || !Array.isArray(draft.items)) return;
  draft.isAwayOrGastro = !!isAway;
  draft.items.forEach(it => {
    if (!invIsDepositItem(it)) return;
    if (isAway) {
      if (!it.depositSuppressed) {
        it.origDepositPrice = invRound(Number(it.totalPrice) || 0, 2);
        it.origAccountTag = it.accountTag || 'DEPOSIT';
        it.origConsumptionType = it.consumptionType || 'NON_FOOD';
      }
      it.depositSuppressed = true;
      it.totalPrice = 0;
      it.consumptionType = 'NON_FOOD';
      it.logToDaily = false;
      it.linkEntryId = '';
      it.guestPct = 0;
      if (typeof saEnabled === 'function' && saEnabled()) it.accountTag = 'OTHER';
      else delete it.accountTag;
    } else if (it.depositSuppressed) {
      if (it.origDepositPrice !== undefined) it.totalPrice = invRound(Number(it.origDepositPrice) || 0, 2);
      it.accountTag = it.origAccountTag || 'DEPOSIT';
      it.consumptionType = it.origConsumptionType || 'NON_FOOD';
      delete it.depositSuppressed;
      delete it.origDepositPrice;
      delete it.origAccountTag;
      delete it.origConsumptionType;
    }
  });
}

function invDraftToggleAway(isAway) {
  if (!invDraft) return;
  invApplyReceiptAwayMode(invDraft, !!isAway);
  invRenderReview();
}

function invBuildDraft(data) {
  invEnsureState();
  const today = getTodayStr();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(data.date || '')) ? data.date : today;
  const isAwayOrGastro = (invReceiptScanContext !== 'stock' && invConsumptionMode() !== 'HOME')
    || data.isAwayOrGastro === true
    || invIsGastroStore(data.store);
  const forceDirectFood = isAwayOrGastro;
  const items = (Array.isArray(data.items) ? data.items : []).map(raw => {
    const rawName = String(raw.rawName || '').trim();
    const name = String(raw.normalizedName || rawName).trim();
    const aliasKey = invNormalizeText(rawName);
    const alias = state.receiptAliases[aliasKey];
    let match = alias && state.inventory[alias.foodId] ? state.inventory[alias.foodId] : null;
    const aliasKnown = !!match;
    if (!match) match = invFindMatch(name);
    const parsedPiece = typeof parsePieceQuantityAndSize === 'function'
      ? parsePieceQuantityAndSize(`${rawName} ${name}`, { unit: raw.unit || (match && match.unit) || '' })
      : { quantity: null, unitSize: 0, unit: '', unitLabel: '' };
    let qty = Math.max(0, invNum(raw.quantity, 1)) || 1;
    if (qty <= 1 && parsedPiece.quantity && parsedPiece.quantity > 1) qty = parsedPiece.quantity;
    let pack = Math.max(0, invNum(raw.packSizeGrams, 0));
    if (!pack && parsedPiece.unitSize > 0) pack = parsedPiece.unitSize;
    const estPieces = Math.max(0, invNum(raw.estimatedPieces, 0));
    let unitWeightG = Math.max(0, invNum(raw.unitWeightG || raw.unit_weight_g, 0));
    if (!unitWeightG && match && Number(match.unit_weight_g || match.unitSize) > 0) unitWeightG = Number(match.unit_weight_g || match.unitSize);
    if (!pack && estPieces > 0 && unitWeightG > 0) pack = invRound(estPieces * unitWeightG, 1);
    if (!pack && alias && alias.packSizeGrams) pack = alias.packSizeGrams;
    if (!pack && match && Number(match.unitSize) > 0) pack = Number(match.unitSize);
    let consumptionType = invConsType(raw);
    // zuletzt gewählte Verbrauchsart für diesen Bon-Text hat Vorrang vor der KI-Einschätzung (nicht bei Nicht-Lebensmittel)
    if (alias && (alias.consType === 'STOCK' || alias.consType === 'DIRECT_FOOD') && consumptionType !== 'NON_FOOD') consumptionType = alias.consType;
    let accountTag = '';
    let taxRate = null;
    if (typeof saEnabled === 'function' && saEnabled()) {
      accountTag = saNormalizeTag(raw.accountTag, consumptionType);
      consumptionType = saTagToConsumption(accountTag, consumptionType);
      if (raw.taxRate !== undefined && raw.taxRate !== null && Number.isFinite(Number(raw.taxRate))) taxRate = Number(raw.taxRate);
    } else if (String(raw.accountTag || '').toUpperCase() === 'DEPOSIT') {
      accountTag = 'DEPOSIT';
      consumptionType = 'NON_FOOD';
    }
    // BL-12: Bei aktivem Auswärtsmodus oder Gastro-/Bäckerei-Händler alle Speisen/Getränke auf DIRECT_FOOD setzen
    if (forceDirectFood && consumptionType !== 'NON_FOOD' && accountTag !== 'SUPPLEMENT_STOCK') {
      consumptionType = 'DIRECT_FOOD';
    }
    const rawUnitNorm = typeof uwNormalizeReceiptUnit === 'function'
      ? uwNormalizeReceiptUnit(raw.unit)
      : (String(raw.unit || '').trim().toLowerCase() || null);
    const parsedReceipt = typeof parseReceiptQuantityAndUnit === 'function'
      ? parseReceiptQuantityAndUnit(`${rawName} ${name}`, { unit: raw.unit })
      : null;
    const isPieceReceipt = rawUnitNorm === 'x'
      || (parsedReceipt && parsedReceipt.unit === 'x' && !['g', 'kg', 'mg', 'ml', 'l'].includes(rawUnitNorm || '') && !(pack > 0 && (rawUnitNorm === 'g' || rawUnitNorm === 'ml' || rawUnitNorm === 'l' || rawUnitNorm === 'kg')));
    let receiptUnit = null;
    let receiptQuantity = null;
    let unit = '';
    if (isPieceReceipt) {
      receiptUnit = 'x';
      receiptQuantity = qty;
      unit = 'Stk';
    } else if (rawUnitNorm === 'kg' || rawUnitNorm === 'mg' || rawUnitNorm === 'g' || rawUnitNorm === 'ml' || rawUnitNorm === 'l') {
      receiptUnit = rawUnitNorm;
      receiptQuantity = (parsedReceipt && !parsedReceipt.isPiece && parsedReceipt.unit === rawUnitNorm && parsedReceipt.quantity)
        ? parsedReceipt.quantity
        : ((rawUnitNorm === 'kg' || rawUnitNorm === 'l') && pack > 0 && pack < 50 ? pack : qty);
      if (consumptionType !== 'NON_FOOD') {
        if (rawUnitNorm === 'kg' && pack > 0 && pack < 50) pack = invRound(pack * 1000, 1);
        if (rawUnitNorm === 'mg' && pack > 0) pack = invRound(pack / 1000, 4);
        if (rawUnitNorm === 'l' && pack > 0 && pack < 50) pack = invRound(pack * 1000, 1);
      }
      unit = (rawUnitNorm === 'l' && consumptionType === 'NON_FOOD')
        ? 'l'
        : ((rawUnitNorm === 'ml' || rawUnitNorm === 'l' || (match && match.unit === 'ml')) ? 'ml' : 'g');
    } else if (parsedReceipt && parsedReceipt.unit) {
      receiptUnit = parsedReceipt.unit;
      receiptQuantity = parsedReceipt.quantity || qty;
      unit = (parsedReceipt.unit === 'ml' || parsedReceipt.unit === 'l') ? 'ml' : (parsedReceipt.unit === 'x' ? 'Stk' : 'g');
    } else if (rawUnitNorm) {
      receiptUnit = rawUnitNorm;
      receiptQuantity = qty;
      unit = invNormUnit(rawUnitNorm);
    } else if (match && match.unit) {
      unit = match.unit;
    }

    // BL-13: Nährwert-Priorität (1) Exakter Stammdaten-Treffer, (2) nutritionEstimate / est* aus Bonscan
    const ne = raw.nutritionEstimate && typeof raw.nutritionEstimate === 'object' ? raw.nutritionEstimate : null;
    const estGrams = Math.max(0, invNum(ne && ne.estimatedGrams, 0));
    if (!pack && estGrams > 0) pack = estGrams;
    const totalGrams = qty * pack;
    const exactMatch = !!(match && match.nutr && Number(match.nutr.kcal100) > 0 && !match.nutr.est);
    let estKcal = 0, estProtein = 0, estCarbs = 0, estFat = 0, nutritionSource = '', nutritionEstimate = null;
    if (exactMatch && totalGrams > 0) {
      estKcal = Math.round((Number(match.nutr.kcal100) / 100) * totalGrams);
      estProtein = invRound(((Number(match.nutr.p100) || 0) / 100) * totalGrams, 1);
      estCarbs = invRound(((Number(match.nutr.c100) || 0) / 100) * totalGrams, 1);
      estFat = invRound(((Number(match.nutr.f100) || 0) / 100) * totalGrams, 1);
      nutritionSource = 'master';
    } else {
      estKcal = Math.max(0, invNum(ne ? ne.kcal : raw.estKcal, raw.estKcal || 0));
      estProtein = Math.max(0, invNum(ne ? ne.protein : raw.estProtein, raw.estProtein || 0));
      estCarbs = Math.max(0, invNum(ne ? ne.carbs : raw.estCarbs, raw.estCarbs || 0));
      estFat = Math.max(0, invNum(ne ? ne.fat : raw.estFat, raw.estFat || 0));
      if (estKcal > 0 || estProtein > 0 || estCarbs > 0 || estFat > 0) {
        nutritionSource = 'ai_receipt_estimate';
        const conf = (ne && ['high', 'medium', 'low'].includes(ne.confidence)) ? ne.confidence : '';
        nutritionEstimate = {
          estimatedGrams: totalGrams || estGrams || 0,
          kcal: Math.round(estKcal),
          protein: invRound(estProtein, 1),
          carbs: invRound(estCarbs, 1),
          fat: invRound(estFat, 1),
          ...(conf ? { confidence: conf } : {})
        };
      }
    }

    const draftItem = {
      rawName,
      name: match ? match.name : name,
      consumptionType,
      ...(accountTag ? { accountTag, taxRate } : {}),
      logToDaily: consumptionType === 'DIRECT_FOOD', // Direktverzehr zählt standardmäßig in die Tagesbilanz
      estKcal,
      estProtein,
      estCarbs,
      estFat,
      ...(nutritionSource ? { nutritionSource } : {}),
      ...(nutritionEstimate ? { nutritionEstimate } : {}),
      quantity: qty,
      unit,
      ...(receiptUnit !== null ? { receiptUnit } : {}),
      ...(receiptQuantity !== null ? { receiptQuantity } : {}),
      packSizeGrams: pack,
      ...(unitWeightG > 0 ? { unitWeightG } : {}),
      ...(estPieces > 0 ? { estimatedPieces: estPieces } : {}),
      totalPrice: invRound(invNum(raw.totalPrice, 0), 2),
      category: String(raw.category || 'Sonstiges'),
      invKey: match ? match.foodId : invSlug(name),
      known: !!match,
      aliasKnown
    };
    if (match && match.pieceCountManualOverride === true) {
      draftItem.trackDiscreteUnits = !!match.trackDiscreteUnits;
      draftItem.pieceCountManualOverride = true;
      if (match.unitLabel) draftItem.unitLabel = match.unitLabel;
    } else {
      invApplyDraftPieceTracking(draftItem, match);
    }
    if (typeof co2ClassifyItem === 'function') draftItem.activityType = co2ClassifyItem(draftItem, data.store);
    return draftItem;
  });
  // Pfand-Positionen (1320) mit vorheriger Getränke-Stückzahl synchronisieren, wenn Scanner 1x gemeldet hat
  for (let idx = 1; idx < items.length; idx++) {
    const prev = items[idx - 1], cur = items[idx];
    if (cur && cur.accountTag === 'DEPOSIT' && Number(cur.quantity) <= 1 && prev && Number(prev.quantity) > 1) {
      const tp = Math.abs(Number(cur.totalPrice) || 0);
      const q = Number(prev.quantity);
      const isDepMatch = [0.25, 0.15, 0.08].some(rate => Math.abs(tp - q * rate) < 0.02);
      if (isDepMatch || tp === 0) cur.quantity = q;
    }
  }
  invDraft = {
    store: String(data.store || '').trim() || 'Unbekannt',
    date,
    totalAmount: invRound(invNum(data.totalAmount, 0), 2),
    tip_amount: invTipValue(data.tip_amount ?? data.tipAmount),
    isAwayOrGastro,
    archiveToDms: typeof dmsConfig === 'function' ? dmsConfig().autoArchive : true,
    items
  };
  if (isAwayOrGastro) invApplyReceiptAwayMode(invDraft, true);
}

function invDraftItemsSubtotal() {
  if (!invDraft || !Array.isArray(invDraft.items)) return 0;
  return invRound(invDraft.items.reduce((s, it) => s + (Number(it.totalPrice) || 0), 0), 2);
}

function invDraftBaseTotal() {
  if (!invDraft) return 0;
  const sub = invRound(Number(invDraft.totalAmount) || 0, 2);
  return sub > 0 ? sub : invDraftItemsSubtotal();
}

function invDraftGrandTotal() {
  if (!invDraft) return 0;
  return invRound(invDraftBaseTotal() + invTipValue(invDraft.tip_amount), 2);
}

function invDraftSplit() {
  return invSplitTotals(invDraft.items, invDraft.totalAmount, invDraft.tip_amount);
}

function invTipQuickTargets(base) {
  const b = invRound(Number(base) || 0, 2);
  if (b <= 0) return [];
  const next1 = Math.ceil(b + 0.001);
  const next5 = Math.ceil((b + 0.001) / 5) * 5;
  const next10 = Math.ceil((b + 0.001) / 10) * 10;
  return [...new Set([next1, next5, next10])].filter(t => t > b && invRound(t - b, 2) >= 0.1).slice(0, 3);
}

function invSyncTipInputs() {
  if (!invDraft) return;
  const tip = invTipValue(invDraft.tip_amount);
  const paid = invDraftGrandTotal();
  if (typeof document !== 'undefined' && document && typeof document.getElementById === 'function') {
    const tipEl = document.getElementById('invDraftTip');
    const paidEl = document.getElementById('invDraftPaidTotal');
    if (tipEl && document.activeElement !== tipEl) tipEl.value = tip > 0 ? invFmtDec(tip) : '';
    if (paidEl && document.activeElement !== paidEl) paidEl.value = paid > 0 ? invFmtDec(paid) : '';
  }
  invUpdateDraftSum();
}

function invDraftSetTip(val) {
  if (!invDraft) return;
  const raw = invNum(val, 0);
  if (raw < 0 && typeof showToast === 'function') showToast('Trinkgeld darf nicht negativ sein.');
  invDraft.tip_amount = Math.max(0, invRound(raw, 2));
  invSyncTipInputs();
}

function invDraftSetPaidTotal(val) {
  if (!invDraft) return;
  const raw = String(val ?? '').trim();
  if (!raw) {
    invDraft.tip_amount = 0;
    invSyncTipInputs();
    return;
  }
  const paid = invRound(invNum(raw, 0), 2);
  const base = invDraftBaseTotal();
  const diff = invRound(paid - base, 2);
  if (diff < 0 && typeof showToast === 'function') showToast('Zahlbetrag ist kleiner als die Artikelsumme – Trinkgeld auf 0,00 € gesetzt.');
  invDraft.tip_amount = Math.max(0, diff);
  invSyncTipInputs();
}

function invDraftRoundTip(target) {
  if (!invDraft) return;
  const t = invRound(Number(target) || 0, 2);
  invDraft.tip_amount = Math.max(0, invRound(t - invDraftBaseTotal(), 2));
  invSyncTipInputs();
}

function invLinkSelectHtml(i, it) {
  const open = invReceiptLinkCandidates();
  if (!open.length) return '';
  const taken = new Set(invDraft.items.filter((x, n) => n !== i).map(x => x.linkEntryId).filter(Boolean));
  const opts = open.filter(o => !taken.has(o.id)).map(o => `<option value="${invEsc(o.id)}" ${it.linkEntryId === o.id ? 'selected' : ''}>${invEsc(o.name)} · ${invEsc(o.date.slice(5).split('-').reverse().join('.'))} · ${Math.round(Number(o.kcal) || 0)} kcal${o.unvalued ? ' · außer Haus' : ''}</option>`).join('');
  return `<label class="block text-[10px] text-zinc-500">Mit geloggtem Snack / Außer-Haus-Eintrag verknüpfen
      <select onchange="invDraftSet(${i}, 'linkEntryId', this.value)" class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-sky-400">
        <option value="">Nicht verknüpfen (neuer Verzehr)</option>${opts}
      </select></label>`;
}

// ---------- Review-Modal: Inline-Editing, Artikelstamm-Suggestions & Quick-Delete ----------
let invLastDeletedItem = null; // { item, index, timer }
let invSuggestMatches = [];
let invSuggestActiveIdx = -1;
let invSuggestBlurTimer = null;
let invReviewCatalogCache = null;

function invReviewInvalidateCatalog() {
  invReviewCatalogCache = null;
}

function invBuildCatalogSuggestions() {
  if (invReviewCatalogCache) return invReviewCatalogCache;
  invEnsureState();
  const byNorm = new Map();

  const fmtPriceHint = (per100, unit) => {
    const p = Number(per100);
    if (!(p > 0) || !Number.isFinite(p)) return '';
    const u = unit === 'ml' ? '100 ml' : (invIsDiscreteUnit(unit) ? unit : '100 g');
    return `~${invEur(p)}/${u}`;
  };

  // 1) Aktive Artikel aus state.inventory (bevorzugt, da vollständige Einheiten-/Kategorie-Infos)
  Object.values(state.inventory || {}).forEach(it => {
    if (!it || !it.name) return;
    if (typeof invIsActiveItem === 'function' && !invIsActiveItem(it)) return;
    const norm = invNormalizeText(it.name);
    if (!norm) return;
    const unit = it.unit || 'g';
    let lastPricePer100 = 0;
    if (Number(it.movingAvgPrice) > 0) lastPricePer100 = invIsDiscreteUnit(unit) ? Number(it.movingAvgPrice) : Number(it.movingAvgPrice) * 100;
    else if (Number(it.currentGrams) > 0 && Number(it.totalValue) > 0) {
      const perUnit = Number(it.totalValue) / Number(it.currentGrams);
      lastPricePer100 = invIsDiscreteUnit(unit) ? perUnit : perUnit * 100;
    }
    byNorm.set(norm, {
      key: it.foodId || invSlug(it.name),
      materialId: it.materialId || '',
      name: String(it.name).trim(),
      normName: norm,
      aliases: Array.isArray(it.aliases) ? it.aliases.map(invNormalizeText).filter(Boolean) : [],
      unit,
      packSize: Number(it.defaultPackSize || it.unitSize) || 0,
      unitWeightG: Number(it.unit_weight_g || it.unitSize) || 0,
      category: String(it.category || '').trim(),
      accountTag: String(it.accountTag || '').trim(),
      nonFood: !!it.nonFood,
      trackDiscreteUnits: !!it.trackDiscreteUnits,
      pieceCountManualOverride: it.pieceCountManualOverride === true,
      unitLabel: String(it.unitLabel || '').trim(),
      lastPriceLabel: fmtPriceHint(lastPricePer100, unit),
      source: 'inventory'
    });
  });

  // 2) Materialstamm (state.materials) ergänzen (Alias- & Preisinfos anreichern oder neue Einträge aufnehmen)
  const mats = Array.isArray(state.materials) ? state.materials : [];
  mats.forEach(m => {
    if (!m || !m.name) return;
    if (m.materialType && m.materialType !== 'RAW') return;
    if (typeof isDeletedId === 'function' && m.id && isDeletedId(m.id)) return;
    const norm = invNormalizeText(m.name);
    if (!norm) return;
    const aliases = Array.isArray(m.aliases) ? m.aliases.map(invNormalizeText).filter(Boolean) : [];
    const existing = byNorm.get(norm);
    if (existing) {
      if (!existing.materialId && m.id) existing.materialId = m.id;
      if (!existing.packSize && Number(m.defaultPackSize) > 0) existing.packSize = Number(m.defaultPackSize);
      if (!existing.lastPriceLabel) {
        const u = existing.unit || m.unit || 'g';
        const price = Number(m.movingAvgPrice) > 0
          ? (invIsDiscreteUnit(u) ? Number(m.movingAvgPrice) : Number(m.movingAvgPrice) * 100)
          : Number(m.estPricePer100) || 0;
        existing.lastPriceLabel = fmtPriceHint(price, u);
      }
      aliases.forEach(a => { if (!existing.aliases.includes(a)) existing.aliases.push(a); });
      return;
    }
    const unit = m.unit || 'g';
    const price = Number(m.movingAvgPrice) > 0
      ? (invIsDiscreteUnit(unit) ? Number(m.movingAvgPrice) : Number(m.movingAvgPrice) * 100)
      : Number(m.estPricePer100) || 0;
    byNorm.set(norm, {
      key: m.key || invSlug(m.name),
      materialId: m.id || '',
      name: String(m.name).trim(),
      normName: norm,
      aliases,
      unit,
      packSize: Number(m.defaultPackSize) || 0,
      unitWeightG: Number(m.unitWeightG || m.unit_weight_g) || 0,
      category: String(m.category || '').trim(),
      accountTag: String(m.accountTag || '').trim(),
      nonFood: !!m.nonFood,
      trackDiscreteUnits: false,
      pieceCountManualOverride: false,
      unitLabel: '',
      lastPriceLabel: fmtPriceHint(price, unit),
      source: 'material'
    });
  });

  invReviewCatalogCache = Array.from(byNorm.values());
  return invReviewCatalogCache;
}

function invLevenshteinSmall(a, b, maxDist = 2) {
  if (a === b) return 0;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (!la || !lb) return Math.max(la, lb);
  const prev = new Array(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;
  for (let i = 1; i <= la; i++) {
    let cur = [i];
    let minRow = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      cur.push(val);
      if (val < minRow) minRow = val;
    }
    if (minRow > maxDist) return maxDist + 1;
    for (let j = 0; j <= lb; j++) prev[j] = cur[j];
  }
  return prev[lb];
}

function invMatchCatalogSuggestions(query, limit = 7) {
  const qNorm = invNormalizeText(query);
  if (!qNorm) return [];
  const qCompact = qNorm.replace(/\s+/g, '');
  const qTokens = qNorm.split(' ').filter(Boolean);
  const catalog = invBuildCatalogSuggestions();
  const scored = [];

  for (let i = 0; i < catalog.length; i++) {
    const entry = catalog[i];
    const n = entry.normName;
    const nCompact = n.replace(/\s+/g, '');
    let score = 0;

    if (n === qNorm) score = 1000;
    else if (n.startsWith(qNorm)) score = 800;
    else if (n.includes(qNorm)) score = 600;
    else if (qCompact.length >= 3 && nCompact.includes(qCompact)) score = 500;
    else if (entry.aliases.some(a => a === qNorm || a.startsWith(qNorm) || a.includes(qNorm))) score = 460;
    else if (qTokens.length) {
      const nTokens = n.split(' ').filter(Boolean);
      let hits = 0;
      for (const qt of qTokens) {
        if (qt.length < 2) continue;
        const maxD = qt.length >= 7 ? 2 : (qt.length >= 4 ? 1 : 0);
        const matched = nTokens.some(nt => nt.startsWith(qt) || (maxD > 0 && invLevenshteinSmall(qt, nt, maxD) <= maxD));
        if (matched) hits++;
      }
      if (hits > 0 && hits === qTokens.filter(t => t.length >= 2).length) {
        score = 320 + hits * 20;
      } else if (hits > 0) {
        score = 180 + hits * 20;
      }
    }

    if (score > 0) {
      // Aktive Lagerartikel bei Gleichstand leicht bevorzugen
      if (entry.source === 'inventory') score += 5;
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.entry.name.length - b.entry.name.length || a.entry.name.localeCompare(b.entry.name));
  return scored.slice(0, limit).map(s => s.entry);
}

function invCloseSuggest() {
  if (invSuggestBlurTimer) { clearTimeout(invSuggestBlurTimer); invSuggestBlurTimer = null; }
  invSuggestActiveIdx = -1;
  invSuggestMatches = [];
  const pop = typeof document !== 'undefined' ? document.getElementById('invSuggestPopover') : null;
  if (pop) { pop.classList.add('hidden'); pop.innerHTML = ''; }
}

function invScheduleCloseSuggest() {
  if (invSuggestBlurTimer) clearTimeout(invSuggestBlurTimer);
  invSuggestBlurTimer = setTimeout(() => invCloseSuggest(), 160);
}

function invPositionSuggestPopover(inputEl) {
  const pop = document.getElementById('invSuggestPopover');
  const modal = document.querySelector('.inv-review-modal');
  const footer = modal ? modal.querySelector('.inv-review-footer') : null;
  if (!pop || !modal || !inputEl) return;
  const mRect = modal.getBoundingClientRect();
  const iRect = inputEl.getBoundingClientRect();
  const fTop = footer ? footer.getBoundingClientRect().top : mRect.bottom;
  const spaceBelow = Math.max(0, fTop - iRect.bottom - 8);
  const header = modal.querySelector('.inv-review-header');
  const hBottom = header ? header.getBoundingClientRect().bottom : mRect.top;
  const spaceAbove = Math.max(0, iRect.top - hBottom - 8);
  const placeAbove = spaceBelow < 150 && spaceAbove > spaceBelow;
  const maxH = Math.min(240, Math.max(96, placeAbove ? spaceAbove : spaceBelow));

  const left = Math.max(8, Math.min(iRect.left - mRect.left, mRect.width - 268));
  const width = Math.min(mRect.width - 16, Math.max(240, iRect.width + 48));
  pop.style.left = `${left}px`;
  pop.style.width = `${width}px`;
  pop.style.maxHeight = `${maxH}px`;
  if (placeAbove) {
    pop.style.top = 'auto';
    pop.style.bottom = `${Math.max(8, mRect.bottom - iRect.top + 4)}px`;
  } else {
    pop.style.bottom = 'auto';
    pop.style.top = `${Math.max(8, iRect.bottom - mRect.top + 4)}px`;
  }
}

function invOpenSuggest(i, inputEl) {
  if (!invDraft || !invDraft.items[i] || !inputEl) return;
  if (invSuggestBlurTimer) { clearTimeout(invSuggestBlurTimer); invSuggestBlurTimer = null; }
  const q = inputEl.value || '';
  const matches = invMatchCatalogSuggestions(q, 7);
  const pop = document.getElementById('invSuggestPopover');
  if (!pop) return;
  if (!matches.length || !q.trim()) {
    invCloseSuggest();
    return;
  }
  invSuggestActiveIdx = i;
  invSuggestMatches = matches;
  pop.innerHTML = matches.map((m, idx) => {
    const meta = [m.unit, m.category, m.lastPriceLabel].filter(Boolean).join(' · ');
    return `<button type="button" onpointerdown="event.preventDefault(); invApplySuggestion(${i}, ${idx})"
      class="w-full text-left px-3 py-2 border-b border-zinc-800/70 last:border-b-0 hover:bg-cyan-500/15 active:bg-cyan-500/25 transition flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="text-xs font-medium text-white truncate">${invEsc(m.name)}</div>
        ${meta ? `<div class="text-[10px] text-zinc-400 truncate">${invEsc(meta)}</div>` : ''}
      </div>
      <span class="shrink-0 px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700/70 text-[9px] font-semibold uppercase tracking-wide ${m.source === 'inventory' ? 'text-cyan-300' : 'text-zinc-400'}">${m.source === 'inventory' ? 'Lager' : 'Stamm'}</span>
    </button>`;
  }).join('');
  pop.classList.remove('hidden');
  invPositionSuggestPopover(inputEl);
}

function invApplySuggestion(i, matchIdx) {
  const it = invDraft && invDraft.items[i];
  const m = invSuggestMatches[matchIdx];
  invCloseSuggest();
  if (!it || !m) return;
  it.name = m.name;
  it.invKey = m.key || invSlug(m.name);
  if (m.materialId) it.materialId = m.materialId;
  it.known = true;
  it.aliasKnown = false;
  if (m.unit && it.accountTag !== 'FUEL') it.unit = m.unit;
  if (m.category && (!it.category || it.category === 'Sonstiges')) it.category = m.category;
  if (!(Number(it.packSizeGrams) > 0) && m.packSize > 0) it.packSizeGrams = m.packSize;
  if (!(Number(it.unitWeightG) > 0) && m.unitWeightG > 0) it.unitWeightG = m.unitWeightG;
  if (m.accountTag && typeof saEnabled === 'function' && saEnabled() && typeof saTagToConsumption === 'function' && SA_TAGS[m.accountTag] && !it.depositSuppressed) {
    it.accountTag = m.accountTag;
    it.consumptionType = saTagToConsumption(m.accountTag, it.consumptionType);
  }
  if (m.pieceCountManualOverride) {
    it.trackDiscreteUnits = !!m.trackDiscreteUnits;
    it.pieceCountManualOverride = true;
    if (m.unitLabel) it.unitLabel = m.unitLabel;
  } else {
    const invObj = state.inventory && state.inventory[it.invKey];
    invApplyDraftPieceTracking(it, invObj || null);
  }
  // Wichtig: Preis (it.totalPrice) wird NICHT überschrieben!
  invRenderReview();
}

function invClearNameInput(i) {
  const el = document.getElementById(`invNameInput${i}`);
  if (!el || !invDraft || !invDraft.items[i]) return;
  el.value = '';
  const clearBtn = document.getElementById(`invNameClear${i}`);
  if (clearBtn) clearBtn.classList.remove('has-val');
  el.focus();
  invCloseSuggest();
}

function invDraftFieldFocus(el, i, field) {
  const row = el && el.closest ? el.closest('.inv-swipe-wrap') : null;
  if (row) {
    setTimeout(() => {
      try { row.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    }, 120);
  }
  if (field === 'name') invOpenSuggest(i, el);
}

function invDraftSetLive(i, field, value, el) {
  const it = invDraft && invDraft.items[i];
  if (!it) return;
  if (field === 'name') {
    it.name = String(value || '');
    const clearBtn = document.getElementById(`invNameClear${i}`);
    if (clearBtn) clearBtn.classList.toggle('has-val', !!it.name.trim());
    if (el) invOpenSuggest(i, el);
    return;
  }
  const n = invNum(value, 0);
  if (field === 'totalPrice') it.totalPrice = invRound(n, 2);
  else if (field === 'quantity') it.quantity = Math.max(0, n) || 1;
  else if (field === 'packSizeGrams') it.packSizeGrams = Math.max(0, n);
  // Live-Warnung pro Zeile aktualisieren ohne Fokus zu verlieren
  const warnEl = document.getElementById(`invRowWarn${i}`);
  if (warnEl) {
    const grams = (Number(it.quantity) || 0) * (Number(it.packSizeGrams) || 0);
    warnEl.classList.toggle('hidden', !(it.consumptionType === 'STOCK' && grams <= 0));
  }
  const guestEl = document.getElementById(`invRowGuest${i}`);
  if (guestEl && it.guestPct > 0) {
    const share = invGuestPct(it) / 100;
    guestEl.textContent = `Dein Anteil: ${invEur((Number(it.totalPrice) || 0) * (1 - share))} · Dritte: ${invEur((Number(it.totalPrice) || 0) * share)}${it.logToDaily && invGuestPct(it) < 100 ? ` · ins Log: ${Math.round((Number(it.estKcal) || 0) * (1 - share))} kcal` : ''}`;
  }
  invSyncTipInputs();
}

function invClearUndoBanner() {
  if (invLastDeletedItem && invLastDeletedItem.timer) {
    clearTimeout(invLastDeletedItem.timer);
  }
  invLastDeletedItem = null;
  const el = typeof document !== 'undefined' ? document.getElementById('invUndoBanner') : null;
  if (el) { el.classList.add('hidden'); el.innerHTML = ''; }
}

function invRenderUndoBanner() {
  const el = typeof document !== 'undefined' ? document.getElementById('invUndoBanner') : null;
  if (!el) return;
  if (!invLastDeletedItem || !invLastDeletedItem.item) {
    el.classList.add('hidden');
    el.innerHTML = '';
    return;
  }
  const name = invLastDeletedItem.item.name || invLastDeletedItem.item.rawName || 'Position';
  el.classList.remove('hidden');
  el.innerHTML = `<div class="px-3 py-2 bg-zinc-800/95 border-t border-zinc-700 flex items-center justify-between gap-2 text-xs text-zinc-100">
    <span class="truncate">Entfernt: <strong>${invEsc(name)}</strong></span>
    <button type="button" onclick="invDraftUndoDelete()" class="shrink-0 px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-500/40 text-cyan-300 font-semibold">Rückgängig</button>
  </div>`;
}

function invDraftDeleteItem(i) {
  if (!invDraft || !Array.isArray(invDraft.items) || i < 0 || i >= invDraft.items.length) return;
  invCloseSuggest();
  if (invLastDeletedItem && invLastDeletedItem.timer) clearTimeout(invLastDeletedItem.timer);
  const removed = invDraft.items.splice(i, 1)[0];
  const timer = setTimeout(() => {
    invLastDeletedItem = null;
    const el = typeof document !== 'undefined' ? document.getElementById('invUndoBanner') : null;
    if (el) { el.classList.add('hidden'); el.innerHTML = ''; }
  }, 6000);
  invLastDeletedItem = { item: removed, index: i, timer };
  invRenderReview();
}

function invDraftUndoDelete() {
  if (!invDraft || !Array.isArray(invDraft.items) || !invLastDeletedItem) return;
  const { item, index, timer } = invLastDeletedItem;
  if (timer) clearTimeout(timer);
  const insertAt = Math.min(Math.max(0, index), invDraft.items.length);
  invDraft.items.splice(insertAt, 0, item);
  invLastDeletedItem = null;
  invRenderReview();
}

function invBindReviewSwipe(listEl) {
  if (!listEl) return;
  let stateSwipe = null;

  listEl.addEventListener('touchstart', (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    const target = e.target;
    // Buttons/Selects/Summary nicht als Swipe-Start abfangen, damit Klicks normal funktionieren
    if (target.closest('select, button, summary, details[open]')) return;
    const card = target.closest('.inv-swipe-card');
    if (!card) return;
    // Inputs nur blockieren, wenn dieses Input-Feld *bereits* fokussiert ist
    const inputHit = target.closest('input, textarea');
    if (inputHit && document.activeElement === inputHit) return;
    const t = e.touches[0];
    stateSwipe = {
      card,
      wrap: card.closest('.inv-swipe-wrap'),
      idx: parseInt(card.getAttribute('data-idx'), 10),
      startX: t.clientX,
      startY: t.clientY,
      dx: 0,
      locked: null
    };
  }, { passive: true });

  listEl.addEventListener('touchmove', (e) => {
    if (!stateSwipe || !e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - stateSwipe.startX;
    const dy = t.clientY - stateSwipe.startY;
    if (!stateSwipe.locked) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (dx < 0 && Math.abs(dx) > Math.abs(dy)) {
        stateSwipe.locked = 'x';
        stateSwipe.card.classList.add('is-swiping');
        if (stateSwipe.wrap) stateSwipe.wrap.classList.add('is-swiping');
        invCloseSuggest();
      } else {
        stateSwipe.locked = 'y';
        return;
      }
    }
    if (stateSwipe.locked !== 'x') return;
    e.preventDefault();
    const clamped = Math.min(0, dx);
    stateSwipe.dx = clamped;
    if (stateSwipe.wrap) stateSwipe.wrap.classList.toggle('is-swiping', clamped < -2);
    stateSwipe.card.style.transform = `translateX(${clamped}px)`;
  }, { passive: false });

  const endSwipe = () => {
    if (!stateSwipe) return;
    const s = stateSwipe;
    stateSwipe = null;
    s.card.classList.remove('is-swiping');
    if (s.locked !== 'x') {
      if (s.wrap) s.wrap.classList.remove('is-swiping');
      return;
    }
    const width = s.card.offsetWidth || 320;
    if (-s.dx >= width * 0.35 && Number.isFinite(s.idx)) {
      s.card.style.transform = `translateX(${-width}px)`;
      if (s.wrap) {
        s.wrap.style.maxHeight = `${s.wrap.offsetHeight}px`;
        requestAnimationFrame(() => s.wrap.classList.add('is-removing'));
      }
      setTimeout(() => invDraftDeleteItem(s.idx), 200);
    } else {
      s.card.style.transform = '';
      if (s.wrap) {
        setTimeout(() => {
          if (!s.card.style.transform) s.wrap.classList.remove('is-swiping');
        }, 210);
      }
    }
  };

  listEl.addEventListener('touchend', endSwipe, { passive: true });
  listEl.addEventListener('touchcancel', endSwipe, { passive: true });
  listEl.addEventListener('scroll', () => {
    if (invSuggestActiveIdx >= 0) invCloseSuggest();
  }, { passive: true });
}

function invRenderReview() {
  if (!invDraft) return;
  invAutoLinkDirect();
  invReviewInvalidateCatalog();
  // Scrollposition merken: openModal baut das Fenster neu auf, sonst springt die Liste zurück zur ersten Position
  const prevList = document.getElementById('invReviewList');
  const listTop = prevList ? prevList.scrollTop : 0;
  const count = invDraft.items.length;

  const rows = invDraft.items.map((it, i) => {
    const grams = (Number(it.quantity) || 0) * (Number(it.packSizeGrams) || 0);
    const type = it.consumptionType;
    const warn = type === 'STOCK' && grams <= 0;
    const uwRes = (type !== 'NON_FOOD' && grams > 0 && typeof uwResolveUnitWeight === 'function')
      ? uwResolveUnitWeight({ item: { name: it.name, unit: it.unit, unit_weight_g: it.unitWeightG }, name: it.name, unit: it.unit })
      : null;
    const uwConv = (uwRes && uwRes.eligible && typeof uwGramsToPieces === 'function')
      ? uwGramsToPieces(grams, uwRes.unit_weight_g, { mode: 'stock' })
      : null;
    const seg = INV_CONS_TYPES.map(t => `<button type="button" onclick="invDraftSet(${i}, 'consumptionType', '${t}')" aria-pressed="${type === t}"
        class="px-1.5 py-0.5 text-[10px] font-semibold transition leading-tight ${type === t ? (t === 'STOCK' ? 'bg-cyan-500 text-zinc-950' : t === 'DIRECT_FOOD' ? 'bg-sky-400 text-zinc-950' : 'bg-zinc-600 text-white') : 'bg-zinc-950 text-zinc-400 hover:text-white'}">${INV_CONS_LABELS[t]}</button>`).join('');
    const showDetailsOpen = !!it.disputeOpen;
    const curAct = typeof CO2_ACTIVITIES !== 'undefined'
      ? (it.activityType !== undefined ? it.activityType : (typeof co2ClassifyItem === 'function' ? co2ClassifyItem(it, invDraft.store) : ''))
      : '';
    const hasCo2 = typeof CO2_ACTIVITIES !== 'undefined' && (it.activityType || type !== 'NON_FOOD' || it.accountTag === 'FUEL' || it.unit === 'l');
    const unitLabel = it.unit === 'l' ? 'l' : (it.unit || 'g');
    const borderCls = type === 'STOCK'
      ? 'border-border'
      : (type === 'DIRECT_FOOD' ? 'border-sky-500/35' : 'is-nonfood border-zinc-800');
    return `
      <div class="inv-swipe-wrap">
        <div class="inv-swipe-bg" aria-hidden="true">
          ${uiIcon('trash', 'w-3.5 h-3.5')}<span>Löschen</span>
        </div>
        <div class="inv-swipe-card rounded-xl border ${borderCls} px-2 py-1.5 space-y-1" data-idx="${i}">
          <div class="flex items-center gap-1">
            <div class="inv-inline-name-wrap">
              <input id="invNameInput${i}" type="text" autocomplete="off" enterkeyhint="next"
                value="${invEsc(it.name)}"
                onfocus="invDraftFieldFocus(this, ${i}, 'name')"
                oninput="invDraftSetLive(${i}, 'name', this.value, this)"
                onchange="invDraftSet(${i}, 'name', this.value)"
                onblur="invScheduleCloseSuggest()"
                placeholder="Artikelbezeichnung…"
                class="inv-inline-input w-full pr-6 text-[12.5px] font-medium leading-tight text-white placeholder:text-zinc-600" />
              <button id="invNameClear${i}" type="button" tabindex="-1" aria-label="Text leeren"
                onpointerdown="event.preventDefault(); invClearNameInput(${i})"
                class="inv-inline-clear ${it.name ? 'has-val' : ''}">×</button>
            </div>
            <div class="flex shrink-0 rounded-md overflow-hidden border border-zinc-800" role="group" aria-label="Buchungsart" title="Lager = in den Bestand · Direkt = sofort verzehrt · Sonst. = kein Lebensmittel">${seg}</div>
            <button type="button" onclick="invDraftDeleteItem(${i})" aria-label="Position entfernen" title="Position entfernen"
              class="shrink-0 w-7 h-7 -mr-0.5 rounded-md flex items-center justify-center text-zinc-500 hover:text-rose-400 hover:bg-rose-500/15 active:bg-rose-500/25 transition">
              ${uiIcon('trash', 'w-3.5 h-3.5')}
            </button>
          </div>
          <div class="grid grid-cols-[3.75rem_1fr_4.75rem] gap-1 items-center">
            <label class="flex items-center gap-0.5 min-w-0 text-[10px] text-zinc-500">
              <span class="shrink-0">×</span>
              <input type="text" inputmode="decimal" enterkeyhint="next" value="${it.quantity}"
                aria-label="Menge"
                onfocus="invDraftFieldFocus(this, ${i}, 'quantity')"
                oninput="invDraftSetLive(${i}, 'quantity', this.value, this)"
                onchange="invDraftSet(${i}, 'quantity', this.value)"
                class="inv-inline-input w-full text-[11px] leading-tight text-zinc-100 tabular-nums" />
            </label>
            <label class="flex items-center gap-0.5 min-w-0 text-[10px] text-zinc-500">
              <input type="text" inputmode="decimal" enterkeyhint="next" value="${it.packSizeGrams}"
                aria-label="Inhalt je ${unitLabel}"
                onfocus="invDraftFieldFocus(this, ${i}, 'packSizeGrams')"
                oninput="invDraftSetLive(${i}, 'packSizeGrams', this.value, this)"
                onchange="invDraftSet(${i}, 'packSizeGrams', this.value)"
                class="inv-inline-input w-full text-[11px] leading-tight tabular-nums ${warn ? 'text-cyan-300 border-cyan-500/50' : 'text-zinc-200'}" />
              <span class="shrink-0 text-[9.5px] text-zinc-500">${invEsc(unitLabel)}</span>
            </label>
            <label class="flex items-center justify-end gap-0.5 min-w-0 text-[10px] text-zinc-500">
              <input type="text" inputmode="decimal" enterkeyhint="done"
                aria-label="Preis in Euro"
                value="${it.depositSuppressed ? '0,00' : it.totalPrice}"
                ${it.depositSuppressed ? 'disabled' : `onfocus="invDraftFieldFocus(this, ${i}, 'totalPrice')" oninput="invDraftSetLive(${i}, 'totalPrice', this.value, this)" onchange="invDraftSet(${i}, 'totalPrice', this.value)"`}
                class="inv-inline-input w-full text-right text-[11.5px] leading-tight font-semibold tabular-nums ${it.depositSuppressed ? 'text-zinc-500 cursor-not-allowed opacity-70' : 'text-white'}" />
              <span class="shrink-0 text-[10px] text-zinc-400">€</span>
            </label>
          </div>
          <div class="flex items-center justify-between gap-2 text-[9.5px] text-zinc-500 leading-none">
            <div class="min-w-0 truncate">${invEsc(it.rawName)}${it.category ? ` · ${invEsc(it.category)}` : ''}${it.known ? ` · <span class="text-cyan-400">${it.aliasKnown ? 'bekannt' : 'Stamm'}</span>` : ' · <span class="text-sky-400">neu</span>'}${uwConv ? ` · <span class="text-emerald-400">${uwConv.approx ? '~' : ''}${uwFmtPieces(uwConv.pieces)} Stk</span>` : ''}</div>
            <div class="shrink-0 flex items-center gap-2">
              <button type="button" onclick="invDisputeToggle(${i})" class="inline-flex items-center gap-0.5 ${it.disputeOpen ? 'text-cyan-300' : 'text-zinc-500 hover:text-cyan-300'}">${uiIcon('flag', 'w-2.5 h-2.5')}<span>Einspruch</span></button>
            </div>
          </div>
          <div class="inv-tags-row">
            ${it.depositSuppressed
              ? `<span class="px-1.5 py-0.5 rounded text-[9.5px] font-semibold bg-zinc-900 text-zinc-500 border border-zinc-800 line-through">Pfand (1320)</span>
                 <span class="text-[9.5px] text-cyan-300">Auswärts/Gastro${Number(it.origDepositPrice) > 0 ? ` · ${invEur(it.origDepositPrice)}` : ''}</span>`
              : (typeof saEnabled === 'function' && saEnabled() && typeof saRenderTagChips === 'function'
                ? saRenderTagChips(i, it)
                : `<button type="button" onclick="invDraftToggleDeposit(${i})" aria-pressed="${it.accountTag === 'DEPOSIT'}" class="px-1.5 py-0.5 rounded text-[9.5px] font-semibold transition ${it.accountTag === 'DEPOSIT' ? 'bg-cyan-400 text-zinc-950' : 'bg-zinc-950 text-zinc-500 hover:text-white border border-zinc-800'}">Pfand (1320)</button>`)}
          </div>
          <div id="invRowWarn${i}" class="text-[10px] text-cyan-400 ${warn ? '' : 'hidden'}">Menge unbekannt – wird archiviert, aber nicht in den Bestand gebucht.</div>
          ${type === 'DIRECT_FOOD' ? `
            ${invLinkSelectHtml(i, it)}
            ${it.linkEntryId ? '<div class="text-[10px] text-cyan-400">Nährwerte aus dem Log-Eintrag, kein zweiter Log-Eintrag. Der Bon ersetzt den unbewerteten Beleg und wird mit dem Eintrag verknüpft.</div>' : `
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <label class="flex items-center gap-1.5 text-[11px] text-zinc-300"><input type="checkbox" ${it.logToDaily ? 'checked' : ''} onchange="invDraftSet(${i}, 'logToDaily', this.checked)" class="accent-sky-400"> Ins heutige Daily Log übernehmen</label>
              ${it.nutritionSource === 'ai_receipt_estimate' && Number(it.estKcal) > 0 ? `<span class="text-[10px] px-1.5 py-0.5 rounded-md bg-sky-400/15 text-sky-300 border border-sky-400/30">~ ${Math.round(Number(it.estKcal))} kcal · KI</span>` : ''}
            </div>`}
            ${it.linkEntryId ? '' : `
            <label class="flex items-center gap-2.5 min-h-[38px] px-2.5 rounded-xl border ${it.guestPct > 0 ? 'bg-sky-400/15 border-sky-400/50 text-white' : 'bg-zinc-950 border-zinc-800 text-zinc-300'} text-[11px] font-medium cursor-pointer select-none">
              <input type="checkbox" ${it.guestPct > 0 ? 'checked' : ''} onchange="invDraftSet(${i}, 'guestOn', this.checked)" class="accent-sky-400 w-4 h-4 shrink-0"> Für Dritte / eingeladen
            </label>
            ${it.guestPct > 0 ? `<div class="flex items-center gap-1">
              <span class="text-[10px] text-zinc-500 mr-0.5">Anteil</span>
              ${[25, 50, 75, 100].map(v => `<button type="button" onclick="invDraftSet(${i}, 'guestPct', ${v})" aria-pressed="${Math.round(it.guestPct) === v}"
                class="flex-1 min-h-[34px] rounded-lg border text-[11px] font-semibold ${Math.round(it.guestPct) === v ? 'bg-sky-400 text-zinc-950 border-sky-400' : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:text-white'}">${v} %</button>`).join('')}
              <input type="text" inputmode="decimal" value="${Math.round(it.guestPct * 10) / 10}" onchange="invDraftSet(${i}, 'guestPct', this.value)" aria-label="Anteil in Prozent"
                class="w-14 min-h-[34px] px-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-white text-center focus:outline-none focus:border-sky-400" />
            </div>` : ''}
            ${it.guestPct > 0 ? `<div id="invRowGuest${i}" class="text-[10px] text-sky-300">Dein Anteil: ${invEur((Number(it.totalPrice) || 0) * (1 - invGuestPct(it) / 100))} · Dritte: ${invEur((Number(it.totalPrice) || 0) * invGuestPct(it) / 100)}${it.logToDaily && invGuestPct(it) < 100 ? ` · ins Log: ${Math.round((Number(it.estKcal) || 0) * (1 - invGuestPct(it) / 100))} kcal` : ''}</div>` : ''}`}
            ${it.logToDaily && !it.linkEntryId && invGuestPct(it) < 100 ? `<div class="grid grid-cols-4 gap-1.5">${[['estKcal', 'kcal'], ['estProtein', 'P (g)'], ['estCarbs', 'KH (g)'], ['estFat', 'F (g)']].map(([f, l]) => `
              <label class="text-[10px] text-zinc-500">${l}
                <input type="text" inputmode="decimal" value="${Math.round((Number(it[f]) || 0) * 10) / 10}" onchange="invDraftSet(${i}, '${f}', this.value)"
                  class="mt-0.5 w-full px-1.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-sky-400" />
              </label>`).join('')}</div>` : ''}` : ''}
          ${(() => { const ex = type === 'STOCK' ? state.inventory[it.invKey] : null; return ex && ex.currentGrams > 0 && invIsEstimated(ex) ? '<div class="text-[10px] text-sky-300">Bestand war geschätzt – wird mit diesem Bon-Preis neu bewertet.</div>' : ''; })()}
          <details ${showDetailsOpen ? 'open' : ''} class="leading-none">
            <summary class="text-[9.5px] text-zinc-500 hover:text-zinc-300 cursor-pointer select-none inline-flex items-center gap-1 py-0.5">Optionen${it.trackDiscreteUnits ? ' · Stück' : ''}${curAct && typeof CO2_ACTIVITIES !== 'undefined' && CO2_ACTIVITIES[curAct] ? ` · ${invEsc(CO2_ACTIVITIES[curAct].label)}` : ''}</summary>
            <div class="mt-1.5 space-y-1.5 pl-1 border-l border-zinc-800">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <label class="flex items-center gap-1.5 text-[10px] text-zinc-400 cursor-pointer select-none">
                  <input type="checkbox" ${it.trackDiscreteUnits ? 'checked' : ''} onchange="invDraftSet(${i}, 'trackDiscreteUnits', this.checked)" class="accent-cyan-500">
                  <span>Stückzahl mitführen${it.unitLabel && it.trackDiscreteUnits ? ` (${invEsc(it.unitLabel)})` : ''}</span>
                </label>
                ${it.trackDiscreteUnits && !it.pieceCountManualOverride
                  ? '<span class="px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px]">Auto</span>'
                  : (it.pieceCountManualOverride
                    ? `<span class="inline-flex items-center gap-1.5 text-[10px] text-zinc-500"><span>Manuell</span><button type="button" onclick="invDraftSet(${i}, 'trackDiscreteUnitsAuto', true)" class="text-sky-300 hover:text-sky-200 underline">Auto</button></span>`
                    : '')}
              </div>
              ${hasCo2 ? `<label class="flex items-center justify-between gap-2 text-[10px] text-zinc-500">
                <span class="shrink-0 inline-flex items-center gap-1">${uiIcon('leaf', 'w-3 h-3 text-emerald-400')}<span>CO₂</span></span>
                <select onchange="invDraftSet(${i}, 'activityType', this.value)" class="flex-1 min-w-0 px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-cyan-500">
                  <option value="">– keine CO₂-Buchung –</option>
                  ${CO2_ACTIVITY_IDS.map(id => `<option value="${id}" ${curAct === id ? 'selected' : ''}>${invEsc(CO2_ACTIVITIES[id].label)}</option>`).join('')}
                </select>
              </label>` : ''}
            </div>
          </details>
          ${it.disputeOpen ? `
            <div class="rounded-xl bg-cyan-500/10 border border-cyan-500/30 p-2 space-y-1.5">
              <input type="text" id="invDisputeHint${i}" placeholder="Was stimmt nicht? z. B. „1 kg, kein Lebensmittel, Preis 2,49“"
                class="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-white focus:outline-none focus:border-cyan-500" />
              <div class="flex gap-1.5">
                <button type="button" ${it.disputeBusy ? 'disabled' : ''} onclick="invDisputeReevaluate(${i})" class="flex-1 py-1.5 rounded-lg bg-cyan-500/25 hover:bg-cyan-500/35 text-cyan-100 text-[11px] font-semibold">${it.disputeBusy ? '…' : 'Neu auswerten'}</button>
                <button type="button" onclick="invDisputeReject(${i})" class="flex-1 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-semibold">Ablehnen</button>
              </div>
              <p class="text-[10px] text-zinc-500">Oder Werte oben direkt korrigieren.</p>
            </div>` : ''}
        </div>
      </div>`;
  }).join('');

  const tipOpen = invTipValue(invDraft.tip_amount) > 0;
  openModal(`
    <div class="inv-review-modal">
      <div class="inv-review-header space-y-2">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <h3 class="text-[15px] font-semibold text-white truncate">Bon prüfen</h3>
            <span class="shrink-0 px-2 py-0.5 rounded-full bg-zinc-800 text-[10px] font-semibold text-zinc-300 tabular-nums">${count} Pos.</span>
          </div>
          <button type="button" onclick="invClearUndoBanner(); invCloseSuggest(); invDraft = null; invClearLastReceipt(); closeModal()"
            aria-label="Schließen" class="shrink-0 w-9 h-9 -mr-1.5 rounded-xl flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition text-base">✕</button>
        </div>
        <div class="grid grid-cols-[1fr_7.5rem_5.25rem] gap-1.5 items-end">
          <label class="text-[9px] uppercase tracking-wider text-zinc-500">Markt
            <input type="text" value="${invEsc(invDraft.store)}" onchange="invDraft.store = this.value.trim() || 'Unbekannt'"
              class="inv-inline-input mt-0.5 w-full text-xs font-medium text-white bg-zinc-900/70 border border-zinc-800/80" />
          </label>
          <label class="text-[9px] uppercase tracking-wider text-zinc-500">Datum
            <input type="date" value="${invEsc(invDraft.date)}" onchange="invDraft.date = this.value || getTodayStr()"
              class="inv-inline-input mt-0.5 w-full text-xs text-white bg-zinc-900/70 border border-zinc-800/80" />
          </label>
          <label class="text-[9px] uppercase tracking-wider text-zinc-500">Bon (€)
            <input type="text" inputmode="decimal" value="${invDraft.totalAmount}"
              oninput="invDraft.totalAmount = Math.max(0, invRound(invNum(this.value), 2)); invSyncTipInputs();"
              onchange="invDraft.totalAmount = Math.max(0, invRound(invNum(this.value), 2)); invSyncTipInputs();"
              class="inv-inline-input mt-0.5 w-full text-xs text-right font-semibold text-white bg-zinc-900/70 border border-zinc-800/80 tabular-nums" />
          </label>
        </div>
        <div class="flex gap-1 p-0.5 rounded-xl bg-zinc-900 border border-border" role="group" aria-label="Beleg-Art">
          <button type="button" onclick="invDraftToggleAway(false)" aria-pressed="${!invDraft.isAwayOrGastro}"
            class="flex-1 py-1 px-2 rounded-lg text-[11px] font-semibold transition ${!invDraft.isAwayOrGastro ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-white'}">Einkauf / Zuhause</button>
          <button type="button" onclick="invDraftToggleAway(true)" aria-pressed="${!!invDraft.isAwayOrGastro}"
            class="flex-1 py-1 px-2 rounded-lg text-[11px] font-semibold transition ${invDraft.isAwayOrGastro ? 'bg-cyan-500 text-zinc-950' : 'text-zinc-400 hover:text-white'}">Auswärts / Gastro</button>
        </div>
      </div>

      <div id="invReviewList" class="inv-review-body space-y-1.5">
        ${typeof sfIsBlockedNonEmberMerchant === 'function' && sfIsBlockedNonEmberMerchant(invDraft.store) ? `<div class="rounded-xl bg-cyan-500/15 border border-cyan-500/40 px-3 py-2 text-[11px] text-cyan-200">Hinweis: <strong>${invEsc(invDraft.store)}</strong> ist als Fremd-/Reise-Händler (Nicht-ember) markiert. Dieser Beleg gehört i. d. R. direkt nach Stash und wird in der ember-Bonauswertung ausgeblendet.</div>` : ''}
        ${invDraft.isAwayOrGastro ? (() => {
          const suppressed = invDraft.items.filter(x => x.depositSuppressed);
          const supSum = invRound(suppressed.reduce((s, x) => s + (Number(x.origDepositPrice) || 0), 0), 2);
          return `<div class="rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-3 py-1.5 text-[11px] text-cyan-200">
            ${suppressed.length
              ? `Pfand unterdrückt (auswärts/Gastro): <strong>0,00 €</strong>${supSum > 0 ? ` · urspr. ${invEur(supSum)} bleibt als Ausgabe` : ''}.`
              : 'Auswärts / Gastro aktiv: Pfand-Positionen werden auf <strong>0,00 €</strong> gesetzt.'}
          </div>`;
        })() : ''}
        ${(invLastReceiptImg && invLastReceiptImg.base64) ? `<details class="rounded-xl bg-zinc-900/70 border border-border px-2.5 py-1.5">
          <summary class="text-[11px] text-zinc-400 cursor-pointer select-none">Belegbild &amp; DMS-Archivierung</summary>
          <div class="mt-2 space-y-2">
            ${invReceiptPreviewHtml(invLastReceiptImg)}
            <label class="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer select-none">
              <input type="checkbox" ${invDraft.archiveToDms !== false ? 'checked' : ''} onchange="if (invDraft) invDraft.archiveToDms = this.checked" class="accent-cyan-500 w-4 h-4 shrink-0">
              <span>Originalbeleg im DMS archivieren (Foto/PDF)</span>
            </label>
          </div>
        </details>` : ''}
        ${rows || '<p class="text-xs text-zinc-500 text-center py-8">Keine Positionen im Bon.</p>'}
        <details class="rounded-2xl bg-zinc-900/70 border border-border p-2.5 mt-2">
          <summary class="text-[11px] text-zinc-400 cursor-pointer select-none">${uiIcon('flag', 'w-3 h-3 inline -mt-0.5')} Einspruch gegen die gesamte Auswertung</summary>
          <div class="mt-2 space-y-1.5">
            <input type="text" id="invDisputeAllHint" placeholder="z. B. „Datum ist 12.03., Markt ist EDEKA, Pfand fehlt“"
              class="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-white focus:outline-none focus:border-cyan-500" />
            <button type="button" id="invDisputeAllBtn" onclick="invDisputeWholeReceipt()" class="w-full py-1.5 rounded-lg bg-cyan-500/25 hover:bg-cyan-500/35 text-cyan-100 text-[11px] font-semibold">Bon neu auswerten</button>
          </div>
        </details>
      </div>

      <div id="invSuggestPopover" class="hidden" role="listbox" aria-label="Artikelstamm-Vorschläge"></div>
      <div id="invUndoBanner" class="hidden" role="status" aria-live="polite"></div>

      <div class="inv-review-footer space-y-2">
        <details ${tipOpen ? 'open' : ''} class="rounded-xl bg-zinc-900/70 border border-border/80 px-2.5 py-1.5">
          <summary class="text-[10px] text-zinc-400 cursor-pointer select-none flex items-center justify-between">
            <span>Trinkgeld / Zahlbetrag anpassen</span>
            <span class="text-zinc-300 font-semibold tabular-nums">${tipOpen ? `+${invEur(invTipValue(invDraft.tip_amount))}` : invEur(invDraftGrandTotal())}</span>
          </summary>
          <div class="mt-2 space-y-1.5">
            <div class="grid grid-cols-2 gap-1.5">
              <label class="text-[10px] text-zinc-400">Trinkgeld (€)
                <input type="text" id="invDraftTip" inputmode="decimal" placeholder="0,00" value="${tipOpen ? invFmtDec(invDraft.tip_amount) : ''}" oninput="invDraftSetTip(this.value)" onchange="invDraftSetTip(this.value); this.value = invTipValue(invDraft.tip_amount) > 0 ? invFmtDec(invDraft.tip_amount) : ''"
                  class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
              </label>
              <label class="text-[10px] text-zinc-400">Gezahlter Gesamtbetrag (€)
                <input type="text" id="invDraftPaidTotal" inputmode="decimal" placeholder="${invFmtDec(invDraftBaseTotal())}" value="${invDraftGrandTotal() > 0 ? invFmtDec(invDraftGrandTotal()) : ''}" onchange="invDraftSetPaidTotal(this.value); this.value = invDraftGrandTotal() > 0 ? invFmtDec(invDraftGrandTotal()) : ''"
                  class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white font-semibold focus:outline-none focus:border-cyan-500" />
              </label>
            </div>
            ${(() => {
              const targets = invTipQuickTargets(invDraftBaseTotal());
              return targets.length ? `<div class="flex items-center gap-1 flex-wrap"><span class="text-[10px] text-zinc-500 mr-0.5">Aufrunden:</span>${targets.map(t => `<button type="button" onclick="invDraftRoundTip(${t})" class="px-2 py-0.5 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-semibold text-cyan-300 transition">${invFmtDec(t)} €</button>`).join('')}</div>` : '';
            })()}
          </div>
        </details>
        <div id="invDraftSum" class="text-[11px] text-zinc-400 text-center"></div>
        <button type="button" onclick="invClearUndoBanner(); invCloseSuggest(); invSaveDraft()"
          class="w-full py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 active:scale-[0.99] text-zinc-950 font-semibold text-xs transition">
          Einkauf speichern &amp; Bestand buchen
        </button>
      </div>
    </div>
  `, { fullscreen: true });

  const newList = document.getElementById('invReviewList');
  if (newList) {
    newList.scrollTop = listTop;
    invBindReviewSwipe(newList);
  }
  invRenderUndoBanner();
  invUpdateDraftSum();
}

function invUpdateDraftSum() {
  if (typeof document === 'undefined' || !document || typeof document.getElementById !== 'function') return;
  const el = document.getElementById('invDraftSum');
  if (!el || !invDraft) return;
  const sp = invDraftSplit();
  const baseTotal = invDraftBaseTotal();
  const tip = invTipValue(invDraft.tip_amount);
  const grandTotal = invRound(baseTotal + tip, 2);
  const itemsSum = invDraftItemsSubtotal();
  const diff = Math.abs(itemsSum - invDraft.totalAmount);
  const tipRow = tip > 0
    ? `<div class="text-zinc-300 mb-0.5">Zwischensumme: <b class="text-white">${invEur(baseTotal)}</b> + Trinkgeld: <b class="text-cyan-300">${invEur(tip)}</b> = Zahlbetrag: <b class="text-emerald-400">${invEur(grandTotal)}</b></div>`
    : '';
  el.innerHTML = `${tipRow}Lager: <b class="text-cyan-400">${invEur(sp.stockFood)}</b> | Direkt: <b class="text-sky-300">${invEur(sp.directFood)}</b> | ${sp.guestAmount ? `Dritte: <b class="text-sky-300">${invEur(sp.guestAmount)}</b> | ` : ''}Sonstiges: <b class="text-zinc-200">${invEur(sp.nonFood)}</b>${tip > 0 ? '' : ` | Gesamt: <b class="text-white">${invEur(grandTotal)}</b>`}${diff > 0.05 && invDraft.totalAmount > 0 ? `<div class="text-cyan-400">Positionen (${invEur(itemsSum)}) weichen ${invEur(diff)} von der Bon-Summe ab – die Differenz zählt zu Sonstiges.</div>` : ''}`;
}

function invDraftToggleDeposit(i) {
  const it = invDraft && invDraft.items[i];
  if (!it) return;
  if (invDraft.isAwayOrGastro) {
    if (typeof showToast === 'function') showToast('Kein Pfand bei Auswärts / Gastro – erst auf „Einkauf / Zuhause“ umschalten.');
    return;
  }
  if (it.accountTag === 'DEPOSIT') {
    delete it.accountTag;
  } else {
    it.accountTag = 'DEPOSIT';
    it.consumptionType = 'NON_FOOD';
    it.logToDaily = false;
    it.linkEntryId = '';
    it.guestPct = 0;
  }
  invApplyDraftPieceTracking(it);
  invRenderReview();
}

function invDraftSet(i, field, value) {
  const it = invDraft && invDraft.items[i];
  if (!it) return;
  if (field === 'trackDiscreteUnits') {
    it.pieceCountManualOverride = true;
    delete it.pieceCountAuto;
    it.trackDiscreteUnits = !!value;
    invRenderReview();
    return;
  }
  if (field === 'trackDiscreteUnitsAuto') {
    delete it.pieceCountManualOverride;
    invApplyDraftPieceTracking(it);
    invRenderReview();
    return;
  }
  if (field === 'consumptionType') {
    if (!INV_CONS_TYPES.includes(value)) return;
    const wasDirect = it.consumptionType === 'DIRECT_FOOD';
    it.consumptionType = value;
    if (value !== 'DIRECT_FOOD') { it.linkEntryId = ''; it.linkAuto = undefined; it.guestPct = 0; }
    it.logToDaily = value === 'DIRECT_FOOD' ? (wasDirect ? !!it.logToDaily : true) : false;
    if (typeof saSyncTag === 'function') saSyncTag(it);
    if (value !== 'NON_FOOD' && it.accountTag === 'DEPOSIT' && !(typeof saEnabled === 'function' && saEnabled())) delete it.accountTag;
    if (!it.activityTypeManual && typeof co2ClassifyItem === 'function') {
      delete it.activityType;
      it.activityType = co2ClassifyItem(it, invDraft.store);
    }
    invApplyDraftPieceTracking(it);
    invRenderReview();
    return;
  }
  if (field === 'accountTag') {
    if (typeof saTagToConsumption !== 'function' || !SA_TAGS[value]) return;
    const wasDirect = it.consumptionType === 'DIRECT_FOOD';
    it.accountTag = value;
    it.consumptionType = saTagToConsumption(value, it.consumptionType);
    if (value === 'FUEL') it.unit = 'l';
    it.logToDaily = it.consumptionType === 'DIRECT_FOOD' ? (wasDirect ? !!it.logToDaily : true) : false;
    if (!it.activityTypeManual && typeof co2ClassifyItem === 'function') {
      delete it.activityType;
      it.activityType = co2ClassifyItem(it, invDraft.store);
    }
    invApplyDraftPieceTracking(it);
    invRenderReview();
    return;
  }
  if (field === 'activityType') {
    it.activityType = String(value || '');
    it.activityTypeManual = true;
    if (it.activityType === 'car_petrol' || it.activityType === 'car_diesel') {
      it.unit = 'l';
      it.consumptionType = 'NON_FOOD';
      if (typeof saEnabled === 'function' && saEnabled()) it.accountTag = 'FUEL';
    }
    invRenderReview();
    return;
  }
  if (field === 'linkEntryId') {
    it.linkEntryId = String(value || '');
    it.linkAuto = true; // manuelle Wahl (auch „nicht verknüpfen“) nicht erneut vorbelegen
    invRenderReview();
    return;
  }
  if (field === 'logToDaily') {
    it.logToDaily = !!value;
    invRenderReview();
    return;
  }
  if (field === 'guestOn') {
    it.guestPct = value ? 100 : 0;
    invRenderReview();
    return;
  }
  if (field === 'guestPct') {
    it.guestPct = Math.min(100, Math.max(0, invNum(value, 0)));
    invRenderReview();
    return;
  }
  if (field === 'name') {
    const name = String(value || '').trim();
    if (!name) return;
    it.name = name;
    const m = invFindMatch(name);
    it.known = !!m;
    it.aliasKnown = false;
    it.invKey = m ? m.foodId : invSlug(name);
    if (m && m.pieceCountManualOverride === true && !it.pieceCountManualOverride) {
      it.trackDiscreteUnits = !!m.trackDiscreteUnits;
      it.pieceCountManualOverride = true;
    } else {
      invApplyDraftPieceTracking(it, m);
    }
    invRenderReview();
    return;
  }
  const prevQty = Number(it.quantity) || 1;
  const n = invNum(value, 0);
  it[field] = field === 'totalPrice' ? invRound(n, 2) : Math.max(0, n);
  if (field === 'quantity' && !it.quantity) it.quantity = 1;
  if (field === 'quantity' || field === 'packSizeGrams') {
    if (field === 'quantity' && invDraft && Array.isArray(invDraft.items)) {
      const next = invDraft.items[i + 1];
      if (next && next.accountTag === 'DEPOSIT' && Number(next.quantity) === prevQty && !next.pieceCountManualOverride) {
        next.quantity = it.quantity;
      }
    }
    invApplyDraftPieceTracking(it);
  }
  if (['estKcal', 'estProtein', 'estCarbs', 'estFat'].includes(field) && it.nutritionEstimate) {
    const keyMap = { estKcal: 'kcal', estProtein: 'protein', estCarbs: 'carbs', estFat: 'fat' };
    it.nutritionEstimate[keyMap[field]] = it[field];
  }
  invRenderReview();
}

function invSaveDraft(force = false) {
  if (!invDraft || (invDraft._saving && !force)) return;
  invEnsureState();
  const d = invDraft;
  const normStore = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const dup = state.purchases.find(p => p && p.date === d.date && normStore(p.store) === normStore(d.store) && Math.abs((Number(p.totalAmount) || 0) - (Number(d.totalAmount) || 0)) < 0.005 && Number(d.totalAmount) > 0);
  if (dup && !force) {
    showConfirmDialog({
      title: 'Bon bereits erfasst?',
      message: `Für ${d.store} am ${d.date} (${invEur(d.totalAmount)}) existiert schon ein Einkauf.`,
      detail: 'Trotzdem erneut speichern und Bestand nochmals buchen?',
      confirmLabel: 'Trotzdem speichern',
      icon: uiIcon('receipt', 'w-6 h-6 text-cyan-400'),
      onConfirm: () => invSaveDraft(true)
    });
    return;
  }
  invDraft._saving = true;

  const items = [];
  const docItems = [];
  const directItems = [];
  const logItems = [];
  const linkedEntries = [];
  let booked = 0;
  let revalued = 0;
  let guestItems = 0;
  const purchasedKeys = invPurchasedKeys();
  const docCats = {};
  const docTags = {};
  const docPieceMeta = {};
  d.items.forEach(it => {
    const grams = (Number(it.quantity) || 0) * (Number(it.packSizeGrams) || 0);
    const asFood = it.consumptionType === 'STOCK';
    const asDirect = it.consumptionType === 'DIRECT_FOOD';
    let bookedKey = '';
    let directKey = '';
    const linked = asDirect && it.linkEntryId ? invFindLinkableEntry(it.linkEntryId) : null;
    const guestShare = linked ? 0 : invGuestPct(it) / 100; // „Für Dritte / eingeladen“
    const ownShare = 1 - guestShare;
    if (linked) {
      // Barcode zuerst / Außer-Haus-Eintrag: vorhandenen Log-Eintrag und Stammsatz nutzen, nur Beleg verknüpfen (kein zweiter Log-Eintrag)
      const li = invEntryBookItems(linked)[0];
      directKey = linked.directKey || invEnsureDirectItem({ name: it.name, key: it.invKey, unit: it.unit, grams: Number(li && li.grams) || grams, kcal: linked.kcal, p: linked.p, c: linked.c, f: linked.f });
      linked.directKey = directKey;
      const lg = Number(linked.directGrams) || Number(li && li.grams) || grams;
      if (Number(it.totalPrice) > 0) {
        // der bisherige unbewertete Beleg wird storniert, der Bon bucht den bewerteten Beleg
        if (linked.dcDocId) {
          const old = invDocFind(linked.dcDocId);
          if (old && !old.isReversed) invReverseDocument(old.docId, { save: false, label: typeof t === 'function' ? t('inv.revLinkedLabel', { id: old.docId }) : `Storno ${old.docId}: Bon verknüpft` });
          delete linked.dcDocId;
        }
        directItems.push({ foodId: directKey, foodName: it.name, unit: it.unit, quantityGrams: lg, totalValue: Number(it.totalPrice) || 0, kcal: Number(linked.kcal) || 0, skipHouseholdWaste: true });
      }
      linkedEntries.push(linked);
    } else if (asDirect && ownShare > 0) {
      // Stammsatz anlegen (auch ohne Preis), damit der Artikel aus dem Log und dem Lager abrufbar ist
      directKey = invEnsureDirectItem({ name: it.name, key: it.invKey, unit: it.unit, grams, kcal: it.estKcal, p: it.estProtein, c: it.estCarbs, f: it.estFat, est: true });
      // nur der eigene Anteil wird als Verbrauch bewertet; der Dritten-Anteil steht im Split des Bons
      if (Number(it.totalPrice) > 0) {
        directItems.push({ foodId: directKey, foodName: it.name, unit: it.unit, quantityGrams: grams * ownShare, totalValue: invRound((Number(it.totalPrice) || 0) * ownShare, 2), kcal: (Number(it.estKcal) || 0) * ownShare, skipHouseholdWaste: true });
      }
    }
    if (asDirect && it.logToDaily && !linked && ownShare > 0) {
      logItems.push({ ...it, directKey, estKcal: (Number(it.estKcal) || 0) * ownShare, estProtein: (Number(it.estProtein) || 0) * ownShare, estCarbs: (Number(it.estCarbs) || 0) * ownShare, estFat: (Number(it.estFat) || 0) * ownShare });
    }
    if (guestShare > 0) guestItems++;
    if (asFood && grams > 0) {
      const key = it.invKey || invSlug(it.name);
      const prev = state.inventory[key];
      const stockGrams = prev ? (Number(it.quantity) || 0) * invEffectivePackGrams(prev, Number(it.packSizeGrams) || 0) : grams;
      if (prev && prev.currentGrams > 0 && Number(it.totalPrice) > 0 && invIsEstimated(prev, purchasedKeys)) {
        invRevalue(prev, (Number(it.totalPrice) / stockGrams) * 100, `Bon ${d.store} ${d.date}`);
        revalued++;
      }
      docItems.push({ foodId: key, foodName: it.name, unit: it.unit, quantityGrams: stockGrams, totalValue: Math.max(0, Number(it.totalPrice) || 0), ...(it.trackDiscreteUnits ? { trackDiscreteUnits: true, discreteQuantity: Number(it.quantity) || 1, ...(it.unitLabel ? { unitLabel: it.unitLabel } : {}) } : { trackDiscreteUnits: false }) });
      purchasedKeys.add(key);
      docCats[key] = it.category;
      if (it.accountTag) docTags[key] = it.accountTag;
      docPieceMeta[key] = {
        trackDiscreteUnits: !!it.trackDiscreteUnits,
        manualOverride: !!it.pieceCountManualOverride,
        unitLabel: it.unitLabel || '',
        unitWeightG: Number(it.unitWeightG) || Number(it.packSizeGrams) || 0
      };
      const aliasKey = invNormalizeText(it.rawName);
      if (aliasKey) state.receiptAliases[aliasKey] = { foodId: key, packSizeGrams: Number(it.packSizeGrams) || 0, consType: 'STOCK' };
      bookedKey = key;
      booked++;
    } else if (asDirect) {
      // Verbrauchsart merken: beim nächsten Scan wird dieser Bon-Text wieder als Direktverzehr vorbelegt (vorhandene Lager-Zuordnung bleibt erhalten)
      const aliasKey = invNormalizeText(it.rawName);
      if (aliasKey) {
        const prevAlias = state.receiptAliases[aliasKey] || {};
        state.receiptAliases[aliasKey] = { foodId: prevAlias.foodId || '', packSizeGrams: Number(it.packSizeGrams) || Number(prevAlias.packSizeGrams) || 0, consType: 'DIRECT_FOOD' };
      }
    }
    items.push({
      rawName: it.rawName,
      name: it.name,
      normalizedName: it.name,
      consumptionType: it.consumptionType,
      isFood: asFood,
      ...(asDirect ? { logToDailyToday: !!it.logToDaily, skipHouseholdWaste: true, ...(it.nutritionEstimate ? { nutritionEstimate: it.nutritionEstimate } : {}) } : {}),
      ...(guestShare > 0 ? { guestPct: invRound(guestShare * 100, 1) } : {}),
      quantity: it.quantity,
      unit: it.unit,
      ...(it.receiptUnit !== undefined ? { receiptUnit: it.receiptUnit } : {}),
      ...(it.receiptQuantity !== undefined ? { receiptQuantity: it.receiptQuantity } : {}),
      packSizeGrams: it.packSizeGrams,
      trackDiscreteUnits: !!it.trackDiscreteUnits,
      ...(it.pieceCountManualOverride ? { pieceCountManualOverride: true } : {}),
      ...(it.unitLabel ? { unitLabel: it.unitLabel } : {}),
      ...(Number(it.unitWeightG) > 0 ? { unitWeightG: Number(it.unitWeightG) } : {}),
      totalPrice: it.depositSuppressed ? 0 : it.totalPrice,
      ...(it.depositSuppressed ? { depositSuppressed: true, ...(it.origDepositPrice !== undefined ? { origDepositPrice: it.origDepositPrice } : {}) } : {}),
      category: it.category,
      ...(it.activityType ? { activityType: it.activityType } : (typeof co2ClassifyItem === 'function' && co2ClassifyItem(it, d.store) ? { activityType: co2ClassifyItem(it, d.store) } : {})),
      ...((it.accountTag && !(d.isAwayOrGastro && it.accountTag === 'DEPOSIT')) ? { accountTag: it.accountTag, taxRate: it.taxRate === undefined ? null : it.taxRate } : {}),
      ...(bookedKey ? { invKey: bookedKey, grams: invRound(grams, 1) } : {}),
      ...(directKey ? { directKey } : {})
    });
  });

  const purId = 'pur_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
  // Ein Sammel-Wareneingangsbeleg (GR_PURCHASE) für alle gebuchten Lebensmittelpositionen
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const grRes = invPostDoc({
    movementType: 'GR_PURCHASE',
    postingDate: d.date,
    referenceId: purId,
    referenceLabel: _t('inv.grRefLabel', { store: d.store || 'Kassenbon', date: d.date }),
    items: docItems,
    save: false
  });
  if (!grRes.ok) { showToast(_t('inv.grSaveErr', { err: grRes.errors[0] })); return; } // alles oder nichts: nichts gebucht
  const grDoc = grRes.doc;
  docItems.forEach(di => {
    const inv = state.inventory[di.foodId];
    if (!inv) return;
    inv.valueEst = false;
    if (docTags[di.foodId] === 'SUPPLEMENT_STOCK') inv.supplement = true;
    // Bon-Kategorie nur übernehmen, wenn am Artikel noch keine gesetzt ist
    if (!inv.category && typeof INV_CATEGORIES !== 'undefined' && INV_CATEGORIES.some(c => c.id === docCats[di.foodId])) inv.category = docCats[di.foodId];
    const pm = docPieceMeta[di.foodId];
    if (pm) {
      if (pm.manualOverride) {
        inv.trackDiscreteUnits = !!pm.trackDiscreteUnits;
        inv.pieceCountManualOverride = true;
        delete inv.pieceCountAuto;
      } else if (inv.pieceCountManualOverride !== true) {
        if (pm.trackDiscreteUnits) {
          inv.trackDiscreteUnits = true;
          inv.pieceCountAuto = true;
        } else if (typeof invApplyAutoPieceTracking === 'function') {
          invApplyAutoPieceTracking(inv);
        }
      }
      if (inv.trackDiscreteUnits) {
        if (!inv.unitLabel && pm.unitLabel) inv.unitLabel = pm.unitLabel;
        if (!(Number(inv.unit_weight_g || inv.unitSize) > 0) && pm.unitWeightG > 0) {
          inv.unitSize = pm.unitWeightG;
          inv.unit_weight_g = pm.unitWeightG;
        }
      }
    }
  });
  // Ein zweiter Beleg (DIRECT_CONSUMPTION) für Direktverzehr: Verbrauchswert ohne Bestandsänderung, gleiche referenceId
  const dcRes = invPostDoc({
    movementType: 'DIRECT_CONSUMPTION',
    postingDate: d.date,
    referenceId: purId,
    referenceLabel: _t('inv.dcRefLabel', { store: d.store || 'Kassenbon', date: d.date }),
    items: directItems,
    save: false
  });
  const dcDoc = dcRes.doc;
  if (!dcRes.ok) showToast(_t('inv.dcSaveErr', { err: dcRes.errors[0] }));

  // Verknüpfte Barcode-Einträge gehören ab jetzt zu diesem Beleg
  linkedEntries.forEach(e => { e.purchaseId = purId; delete e.receiptPending; });

  // Direktverzehr optional ins heutige Daily Log (nur Kalorien-/Makrobilanz, keine Bestandsbuchung)
  if (logItems.length && typeof ensureDayLog === 'function') {
    const log = ensureDayLog(getTodayStr());
    logItems.forEach((it, n) => {
      log.entries.push({
        id: 'ent_' + Date.now() + '_' + n,
        name: it.name,
        kcal: Math.round(Number(it.estKcal) || 0),
        p: Math.round((Number(it.estProtein) || 0) * 10) / 10,
        c: Math.round((Number(it.estCarbs) || 0) * 10) / 10,
        f: Math.round((Number(it.estFat) || 0) * 10) / 10,
        purchaseId: purId,
        skipHouseholdWaste: true,
        isToGo: true,
        ...(it.nutritionSource === 'ai_receipt_estimate' ? { source: 'ai_receipt_estimate' } : {}),
        ...(it.directKey ? { directKey: it.directKey } : {})
      });
    });
  }

  const tip = invTipValue(d.tip_amount);
  const split = invSplitTotals(items, d.totalAmount, tip);
  const saMeta = (typeof saEnabled === 'function' && saEnabled()) ? saBuildReceiptMeta({ ...d, tip_amount: tip }, items, purId) : null;
  const assetsCreated = saMeta ? saCreateAssetsFromReceipt(items, purId, d.date) : 0;
  const recordsCreated = saMeta && typeof sfCreateRecordsFromReceipt === 'function' ? sfCreateRecordsFromReceipt(items, purId, d.date) : 0;
  const purchaseRecord = {
    id: purId,
    ...(saMeta ? { header: saMeta.header, splits: saMeta.splits } : {}),
    ...(grDoc ? { docId: grDoc.docId } : {}),
    materialDocIds: [grDoc, dcDoc].filter(Boolean).map(x => x.docId),
    date: d.date,
    store: d.store,
    ...(d.isAwayOrGastro ? { isAwayOrGastro: true } : {}),
    tip_amount: tip,
    totalAmount: split.totalAmount,
    foodAmount: invRound(split.stockFood + split.directFood, 2),
    splitTotals: split,
    items,
    createdAt: new Date().toISOString()
  };
  state.purchases.push(purchaseRecord);
  const receiptForDms = (d.archiveToDms !== false && invLastReceiptImg && invLastReceiptImg.base64) ? { ...invLastReceiptImg } : null;
  invDraft = null;
  invClearLastReceipt();
  saveState();
  closeModal();
  render();
  if (receiptForDms && typeof dmsArchiveReceipt === 'function') {
    dmsArchiveReceipt({
      purchaseId: purId,
      docIds: purchaseRecord.materialDocIds,
      docKey: purId,
      dateStr: d.date,
      receipt: receiptForDms
    }).catch(() => {});
  }
  if (booked > 0 || directItems.length > 0) setTimeout(() => { try { invFillMissingNutrition(); } catch (e) {} }, 250);
  if (typeof co2SyncPurchases === 'function' && typeof flSession === 'function' && flSession() && typeof co2PurchaseHasRelevantItems === 'function' && co2PurchaseHasRelevantItems(purchaseRecord)) {
    co2SyncPurchases([purchaseRecord], { silent: true }).then(r => {
      if (r && r.ok && typeof showToast === 'function') showToast(_t('inv.co2BookedToast', { v: r.co2Total.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 }) }));
    }).catch(() => {});
  }
  const isEatOut = invIsEatOutPurchase(purchaseRecord);
  showToast(
    _t('inv.savedToast', { kind: isEatOut ? _t('inv.savedEatOut') : _t('inv.savedPurchase'), booked })
    + (directItems.length ? _t('inv.savedDirectPart', { n: directItems.length }) : '')
    + (logItems.length ? _t('inv.savedLogPart', { n: logItems.length }) : '')
    + (guestItems ? _t('inv.savedGuestPart', { n: guestItems, v: invEur(split.guestAmount || 0) }) : '')
    + (revalued ? _t('inv.savedRevalPart', { n: revalued }) : '')
    + (assetsCreated ? _t('inv.savedAssetPart', { n: assetsCreated }) : '')
    + (recordsCreated ? _t('inv.savedRecPart', { n: recordsCreated }) : '')
  );
  if (isEatOut) {
    if (dcDoc && typeof invDocGoto === 'function') setTimeout(() => invDocGoto(dcDoc.docId), 350);
    else { invTab = 'docs'; setTimeout(() => openInventoryModal('docs'), 350); }
  } else {
    invTab = 'archive';
    setTimeout(() => openInventoryModal('archive'), 350);
  }
}

function invDeletePurchase(id) {
  const p = state.purchases.find(x => x.id === id);
  if (!p) return;
  const _t = typeof t === 'function' ? t : (k, p) => k;
  showConfirmDialog({
    title: _t('inv.delPurTitle'),
    message: `${p.store} · ${p.date} · ${invEur(p.totalAmount)}`,
    detail: _t('inv.delPurDetail') + (p.finDocId ? _t('inv.delPurStashNote') : ''),
    confirmLabel: _t('common.delete'),
    danger: true,
    onConfirm: () => {
      const docIds = [...new Set([...(p.docId ? [p.docId] : []), ...(Array.isArray(p.materialDocIds) ? p.materialDocIds : [])])];
      const docs = docIds.map(invDocFind).filter(Boolean);
      if (docs.length) {
        // Beleg-Pfad: Storno-Belege (nur, falls nicht schon manuell storniert)
        docs.forEach(dc => { if (!dc.isReversed) invReverseDocument(dc.docId, { save: false, label: _t('inv.revDelPurLabel', { id: dc.docId, store: p.store || '', date: p.date }) }); });
      } else {
        (p.items || []).forEach(it => {
          if (it.invKey && it.grams) invRemoveStock(it.invKey, it.grams, Number(it.totalPrice) || 0);
          const inv = state.inventory[it.invKey];
          if (inv) inv.avgPricePer100g = inv.currentGrams > 0 ? invRound((inv.totalValue / inv.currentGrams) * 100, 4) : inv.avgPricePer100g;
        });
      }
      Object.keys(state.logs || {}).forEach(dk => {
        const lg = state.logs[dk];
        if (!lg || !Array.isArray(lg.entries)) return;
        lg.entries.filter(e => e && e.purchaseId === id).forEach(e => markDeletedId(e.id));
        lg.entries = lg.entries.filter(e => !(e && e.purchaseId === id));
      });
      state.purchases = state.purchases.filter(x => x.id !== id);
      if (typeof saOnPurchaseDeleted === 'function') saOnPurchaseDeleted(id);
      if (typeof flOnPurchaseDeleted === 'function') flOnPurchaseDeleted(p);
      if (typeof co2OnPurchaseDeleted === 'function') co2OnPurchaseDeleted(p);
      markDeletedId(id);
      saveState();
      render();
      openInventoryModal('archive');
    }
  });
}

// ---------- Lager-/Einkaufs-View ----------
function invDocSumAbs(doc) {
  return (doc.items || []).reduce((s, l) => s + (Number(l.totalValue) || 0), 0);
}

// Nicht stornierte Direktverzehr-Belege eines Monats (YYYY-MM)
function invDirectMonthDocs(month) {
  return (state.materialDocuments || []).filter(d => d.movementType === 'DIRECT_CONSUMPTION' && !d.isReversed && invMonthKey(d.postingDate) === month);
}

function invComputeKpis() {
  invEnsureState();
  const month = invMonthKey(getTodayStr());
  const stockValue = Object.values(state.inventory)
    .filter(invIsActiveItem)
    .reduce((s, it) => s + Math.max(0, Number(it.totalValue) || 0), 0);
  const spent = state.purchases
    .filter(p => invMonthKey(p.date) === month && !invIsEatOutPurchase(p))
    .reduce((s, p) => s + (Number(invPurchaseSplit(p).stockFood) || 0), 0);
  let consumed = 0;
  let kcalBooked = 0;
  const days = new Set();
  Object.keys(state.logs || {}).forEach(dk => {
    if (invMonthKey(dk) !== month) return;
    ((state.logs[dk] && state.logs[dk].entries) || []).forEach(e => {
      if (!Array.isArray(e.inv)) return;
      const v = e.inv.reduce((s, b) => s + (Number(b.v) || 0), 0);
      if (v <= 0) return;
      consumed += v;
      kcalBooked += Number(e.kcal) || 0;
      days.add(dk);
    });
  });
  // Direktverzehr (DIRECT_CONSUMPTION): Verbrauchswert ohne Bestandsabgang
  const consumedStock = consumed;
  let consumedDirect = 0;
  invDirectMonthDocs(month).forEach(dc => {
    const v = invDocSumAbs(dc);
    if (v <= 0) return;
    consumedDirect += v;
    kcalBooked += (dc.items || []).reduce((s, l) => s + (Number(l.kcal) || 0), 0);
    days.add(dc.postingDate);
  });
  consumed = consumedStock + consumedDirect;
  return {
    stockValue,
    spent,
    consumed,
    consumedStock,
    consumedDirect,
    perDay: days.size ? consumed / days.size : 0,
    per1000kcal: kcalBooked > 0 ? (consumed / kcalBooked) * 1000 : 0
  };
}

// Das frühere Lager-Modal ist in den Tab „Lager“ umgezogen: alle bestehenden Aufrufe landen dort.
function openInventoryModal(tab, opts = null) {
  if (!invEnabled()) return;
  const mappedTab = (tab === 'archive' || tab === 'waste') ? 'docs' : (tab === 'materials' ? 'stock' : (tab === 'stats' || tab === 'stock' || tab === 'docs' ? tab : null));
  if (typeof closeModal === 'function') closeModal();
  const apply = () => {
    if (tab === 'archive' && typeof invDocFilter !== 'undefined') invDocFilter = 'purchases';
    else if (tab === 'waste' && typeof invDocFilter !== 'undefined') invDocFilter = 'waste';
    if (mappedTab) invTab = mappedTab;
    if (typeof invViewKey !== 'undefined') invViewKey = null;
    if (typeof viewingRecipeId !== 'undefined') { viewingRecipeId = null; if (typeof recipeDetailHistoryPushed !== 'undefined') recipeDetailHistoryPushed = false; }
    if (typeof viewingExerciseName !== 'undefined') { viewingExerciseName = null; if (typeof exerciseDetailHistoryPushed !== 'undefined') exerciseDetailHistoryPushed = false; }
    currentTab = 'inventory';
  };
  if (typeof commitNavTransition === 'function') {
    commitNavTransition(apply);
  } else {
    apply();
  }
  render();
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo({ top: 0 });
}

// --- Bestand ---
function invRenderStock() {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const unv = invUnvaluedItems().length;
  const act = (onclick, icon, label) => `<button type="button" onclick="${onclick}" class="flex-1 min-w-0 min-h-[42px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-card hover:bg-cardHover border border-border text-zinc-200 hover:text-white text-xs font-semibold transition">${uiIcon(icon, 'w-3.5 h-3.5 shrink-0')}<span class="truncate">${label}</span></button>`;
  return `
    <div class="space-y-3">
      ${typeof invRenderOverview === 'function' ? invRenderOverview() : ''}
      <div class="flex flex-col sm:flex-row gap-2.5 w-full">
        <div class="relative w-full flex-1 min-w-0">
          <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none">${uiIcon('search', 'w-4 h-4')}</span>
          <input id="invStockSearchInput" type="text" value="${invEsc(invStockFilter)}" placeholder="${invEsc(_t('inv.filterPh'))}" oninput="invStockFilter = this.value; document.getElementById('invStockClearBtn')?.classList.toggle('hidden', !this.value.trim()); invRefreshStockList()"
            class="w-full min-h-[42px] pl-10 pr-9 py-2.5 rounded-xl bg-card border border-border text-sm text-white placeholder:text-zinc-500" />
          <button id="invStockClearBtn" type="button" onclick="invStockFilter=''; const i=document.getElementById('invStockSearchInput'); if(i){i.value='';i.focus();} this.classList.add('hidden'); invRefreshStockList()" aria-label="${invEsc(_t('inv.clearSearchAria'))}"
            class="${String(invStockFilter || '').trim() ? '' : 'hidden '}absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs flex items-center justify-center transition">✕</button>
        </div>
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 flex-nowrap shrink-0">
          <button type="button" onclick="invStockInStockOnly = !invStockInStockOnly; render()" aria-pressed="${invStockInStockOnly}"
            class="shrink-0 min-h-[42px] sm:min-h-[38px] px-4 py-2.5 sm:px-3 sm:py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition ${invStockInStockOnly ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-card border-border text-zinc-300 hover:text-white'}">${_t('inv.filterInStock')}</button>
          <button type="button" onclick="invStockLowOnly = !invStockLowOnly; render()" aria-pressed="${invStockLowOnly}"
            class="shrink-0 min-h-[42px] sm:min-h-[38px] px-4 py-2.5 sm:px-3 sm:py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition ${invStockLowOnly ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300' : 'bg-card border-border text-zinc-300 hover:text-white'}">${_t('inv.filterLow')}</button>
          <button type="button" onclick="invStockNoPriceOnly = !invStockNoPriceOnly; render()" aria-pressed="${invStockNoPriceOnly}"
            class="shrink-0 min-h-[42px] sm:min-h-[38px] px-4 py-2.5 sm:px-3 sm:py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition ${invStockNoPriceOnly ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300' : 'bg-card border-border text-zinc-300 hover:text-white'}">${_t('inv.filterNoPrice')}</button>
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        ${unv ? act('invOpenBackfill()', 'euro', _t('inv.btnValueItems', { n: unv })) : ''}
        ${act('invLowStockToShoppingList()', 'cart', _t('inv.btnRestock'))}
      </div>
      <div id="invStockCount" class="text-xs text-slate-400 px-1">${invStockCountHtml()}</div>
      <div class="w-full lg:rounded-xl lg:bg-zinc-900/60 lg:border lg:border-border lg:overflow-hidden">
        <div class="hidden lg:grid grid-cols-[minmax(0,1fr)_140px_120px_120px_120px_28px] gap-4 items-center text-xs uppercase tracking-wider text-slate-400 border-b border-white/10 py-2.5 px-4 bg-white/[0.02]">
          <div>Artikel / Material</div>
          <div>Kategorie</div>
          <div class="text-right">Bestand</div>
          <div class="text-right">Ø-Preis</div>
          <div class="text-right">Gesamtwert</div>
          <div></div>
        </div>
        <div id="invStockList" class="space-y-2.5 lg:space-y-0">${invStockRowsHtml()}</div>
      </div>
    </div>`;
}

function invLowStockToShoppingList() {
  invEnsureState();
  const items = Object.values(state.inventory)
    .filter(it => {
      if (!invIsActiveItem(it)) return false;
      const min = typeof phMinStock === 'function' ? phMinStock(it) : (Number(it.minThresholdGrams) || 0);
      if (!(min > 0)) return false;
      return (typeof phIsPharmacyItem === 'function' && phIsPharmacyItem(it)) ? it.currentGrams < min : it.currentGrams <= min;
    })
    .map(it => {
      const min = typeof phMinStock === 'function' ? phMinStock(it) : (Number(it.minThresholdGrams) || 0);
      const u = invNormUnit(it.unit);
      const isDisc = invIsDiscreteUnit(u);
      const qty = Math.max(1, Math.round(min * 2 - Math.max(0, it.currentGrams)));
      return { name: it.name, grams: isDisc && Number(it.pack_size) > 0 ? 1 : qty, ...(isDisc ? { unit: 'Stk.' } : {}) };
    });
  const _t = typeof t === 'function' ? t : (k, p) => k;
  if (!items.length) { if (typeof showToast === 'function') showToast(_t('inv.noLowStockToast')); return; }
  const cnt = typeof mergeIngredientsIntoShoppingList === 'function' ? mergeIngredientsIntoShoppingList(items, _t('inv.restockSource')) : 0;
  if (typeof showToast === 'function') showToast(_t('inv.addedToShopList', { n: cnt || items.length }));
}

// Kompakte KPI-Kachel fürs Haupt-Dashboard (nur bei aktivem Modul)
function invRenderDashboardTile() {
  if (!invEnabled()) return null;
  invEnsureState();
  const k = invComputeKpis();
  const items = Object.values(state.inventory || {}).filter(invIsActiveItem);
  const low = items.filter(it => Number(it.minThresholdGrams) > 0 && it.currentGrams <= it.minThresholdGrams).length;
  const inStock = items.filter(it => Number(it.currentGrams) > 0).length;
  return { value: invEur(k.stockValue), perDay: invEur(k.perDay), low, inStock, total: items.length };
}

function invItemHasNoPrice(it) {
  if (!it) return true;
  const g = Number(it.currentGrams) || 0;
  const val = Number(it.totalValue) || 0;
  const avg = Number(it.avgPricePer100g) || 0;
  return g > 0 ? (!(val > 0) || !(avg > 0)) : !(avg > 0);
}

function invFilteredStockItems() {
  invEnsureState();
  const q = invNormalizeText(invStockFilter);
  return Object.values(state.inventory)
    .filter(invIsActiveItem)
    .filter(it => !q || invNormalizeText(it.name).includes(q))
    .filter(it => !invStockInStockOnly || Number(it.currentGrams) > 0)
    .filter(it => !invStockLowOnly || ((Number(it.minThresholdGrams) > 0 ? it.currentGrams <= it.minThresholdGrams : it.currentGrams <= 0)))
    .filter(it => !invStockNoPriceOnly || invItemHasNoPrice(it))
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'de'));
}

function invStockCountHtml() {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const list = invFilteredStockItems();
  const total = Object.values(state.inventory || {}).filter(invIsActiveItem).length;
  return list.length === total
    ? _t('inv.stockCountAll', { n: total })
    : _t('inv.stockCountPart', { l: list.length, t: total });
}

function invStockRowsHtml() {
  const _t = typeof t === 'function' ? t : (k) => k;
  const list = invFilteredStockItems();
  if (!list.length) {
    const totalActiveInv = Object.values(state.inventory || {}).filter(invIsActiveItem).length;
    if (totalActiveInv === 0 && !String(invStockFilter || '').trim() && typeof onboardingRenderEmptyState === 'function') {
      return onboardingRenderEmptyState('inventory', {
        titleFallback: 'Noch kein Vorrat erfasst.',
        bodyFallback: 'Trag 2–3 Dinge ein, die du immer zu Hause hast. Sobald du kochst, zieht ember die Mengen automatisch hier ab und warnt vor dem Ablaufdatum.',
        primaryFallback: '+ Erstes Item anlegen',
        primaryOnClick: 'invOpenStockAddForm()',
        secondaryFallback: 'Vorrat per Foto/Bon erfassen',
        secondaryOnClick: "openReceiptScanModal('stock')"
      });
    }
    return `<p class="text-sm text-zinc-500 text-center py-8">${_t('inv.stockEmpty')}</p>`;
  }
  return list.map(it => {
    const min = Number(it.minThresholdGrams) || 0;
    const noStock = !(Number(it.currentGrams) > 0);
    const low = (min > 0 ? it.currentGrams <= min : it.currentGrams <= 0);
    const key = invEsc(it.foodId);
    const u = it.unit === 'ml' ? 'ml' : 'g';
    const kgUnit = u === 'ml' ? 'l' : 'kg';
    const avg100 = Number(it.avgPricePer100g) || 0;
    const bar = min > 0 ? Math.max(3, Math.min(100, (it.currentGrams / (min * 2)) * 100)) : 0;
    const catInfo = typeof invItemCategory === 'function' && typeof invCategoryById === 'function' ? invCategoryById(invItemCategory(it)) : null;
    const catLabel = catInfo && catInfo.label ? catInfo.label : '–';
    const stockTxt = noStock ? _t('inv.stockEmptyBadge') : invFmtStock(it);
    const valTxt = Number(it.totalValue) > 0 ? invEur(it.totalValue) : '–';
    const avgTxt = avg100 > 0 ? `Ø ${invEur(avg100 * 10)}/${kgUnit}` : '–';
    return `
      <button type="button" onclick="invOpenItem('${key}')" class="w-full text-left rounded-xl lg:rounded-none bg-card lg:bg-transparent hover:bg-cardHover/60 lg:hover:bg-white/[0.04] border ${low ? 'border-cyan-500/35' : 'border-border'} lg:border-0 lg:border-b lg:border-white/[0.06] transition-colors">
        <div class="block lg:hidden p-3.5 sm:p-4 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="px-2 py-0.5 rounded-md ${low && !noStock ? 'bg-amber-500/15 border border-amber-500/35 text-amber-300' : 'bg-zinc-800/80 border border-border text-slate-300'} text-[11px] font-medium truncate max-w-[160px]">${low && !noStock ? 'Niedrig' : invEsc(catLabel)}</span>
            <span class="flex items-center gap-1.5 shrink-0">
              <span class="text-sm font-semibold tabular-nums text-white">${valTxt}</span>
              <span class="text-slate-500">${uiIcon('chevron', 'w-4 h-4')}</span>
            </span>
          </div>
          <div class="text-[15px] font-semibold text-white leading-snug break-words line-clamp-2">${invEsc(it.name)}</div>
          <div class="text-xs text-slate-400 tabular-nums">${invEsc(stockTxt)}${avg100 > 0 ? ` · ${avgTxt}` : ''}</div>
          ${min > 0 ? `<span class="block h-1.5 rounded-full bg-zinc-800 overflow-hidden"><span class="block h-full rounded-full ${low ? 'bg-cyan-400' : 'bg-cyan-400/80'}" style="width:${bar}%"></span></span>` : ''}
        </div>
        <div class="hidden lg:grid grid-cols-[minmax(0,1fr)_140px_120px_120px_120px_28px] gap-4 items-center px-4 py-3">
          <div class="min-w-0 text-sm font-medium text-white truncate" title="${invEsc(it.name)}">${invEsc(it.name)}</div>
          <div class="text-xs text-slate-400 truncate" title="${invEsc(catLabel)}">${invEsc(catLabel)}</div>
          <div class="text-right text-sm tabular-nums ${noStock ? 'text-slate-500' : (low ? 'text-cyan-300 font-semibold' : 'text-zinc-200')}">${invEsc(stockTxt)}</div>
          <div class="text-right text-sm tabular-nums text-slate-400">${avg100 > 0 ? `${invEur(avg100 * 10)}/${kgUnit}` : '–'}</div>
          <div class="text-right text-sm font-semibold tabular-nums ${Number(it.totalValue) > 0 ? 'text-white' : 'text-slate-500'}">${valTxt}</div>
          <div class="flex justify-end text-slate-500">${uiIcon('chevron', 'w-4 h-4')}</div>
        </div>
      </button>`;
  }).join('');
}

function invRefreshStockList() {
  const el = document.getElementById('invStockList');
  if (el) el.innerHTML = invStockRowsHtml();
  const cnt = document.getElementById('invStockCount');
  if (cnt) cnt.innerHTML = invStockCountHtml();
  if (typeof matDirRefresh === 'function') matDirRefresh();
}

function invSetStock(key, value) {
  const it = state.inventory[key];
  if (!it) return;
  const g = Math.max(0, invNum(value, it.currentGrams));
  const oldG = Number(it.currentGrams) || 0;
  const eps = invIsDiscreteUnit(it.unit) ? 0.0005 : 0.04;
  if (Math.abs(g - oldG) > eps) {
    // Inventurdifferenz als Materialbeleg (INV_ADJUSTMENT), bewertet zum Ø-Preis
    const _t = typeof t === 'function' ? t : (k, p) => k;
    const res = postMaterialDocument({
      movementType: 'INV_ADJUSTMENT',
      referenceId: key,
      referenceLabel: _t('inv.countRefLabel', { name: it.name }),
      items: [{ foodId: key, foodName: it.name, unit: it.unit, quantityGrams: g - oldG }],
      save: false
    });
    if (!res.ok) { showToast(_t('inv.countErr', { err: res.errors[0] })); return; }
    const line = res.doc && res.doc.items[0];
    invMove('adjust', key, g - oldG, line ? line.totalValue : 0, _t('inv.countNote'));
  }
  saveState();
  openInventoryModal('stock');
}

function invSetMin(key, value) {
  const it = state.inventory[key];
  if (!it) return;
  const v = Math.max(0, invNum(value, 0));
  it.minThresholdGrams = v;
  if (it.min_stock !== undefined || (typeof phIsPharmacyItem === 'function' && phIsPharmacyItem(it))) {
    if (v > 0) it.min_stock = v; else delete it.min_stock;
    if (typeof phSyncMaterialFields === 'function') phSyncMaterialFields(it);
  }
  it.lastUpdated = new Date().toISOString();
  saveState();
  invRefreshStockList();
}

// ---------- Zentrale Status-Übergänge (Soft-Delete, Archiv, Restore, Purge) ----------
function invSetItemStatus(it, targetStatus) {
  if (!it || typeof it !== 'object') return it;
  const nowIso = typeof nextMonotonicIsoTs === 'function' ? nextMonotonicIsoTs() : new Date().toISOString();
  if (targetStatus === 'deleted') {
    it.status = 'deleted';
    it.archived = false;
    it.is_deleted = true;
    it.deleted_at = nowIso;
  } else if (targetStatus === 'archived') {
    it.status = 'archived';
    it.archived = true;
    it.is_deleted = false;
    it.deleted_at = null;
  } else {
    it.status = 'active';
    it.archived = false;
    it.is_deleted = false;
    it.deleted_at = null;
  }
  it.lastUpdated = nowIso;
  return it;
}

function invFindRecipeReferences(key) {
  const it = state.inventory && state.inventory[key];
  const itemNameNorm = it ? invNormalizeText(it.name) : '';
  const mat = (typeof matForInvKey === 'function' && it) ? matForInvKey(key, it.name, it.unit) : null;
  const matId = mat ? mat.id : null;
  const seen = new Set();
  const refs = [];
  const addRef = (r) => {
    if (!r || !r.id || seen.has(r.id)) return;
    seen.add(r.id);
    refs.push({ id: r.id, name: r.name || r.id });
  };
  if (matId && Array.isArray(state.bomItems)) {
    state.bomItems.forEach(b => {
      if (!b || b.componentMaterialId !== matId) return;
      const parent = typeof matById === 'function' ? matById(b.parentMaterialId) : null;
      if (parent && parent.recipeId) {
        const rec = (state.recipes || []).find(r => r && r.id === parent.recipeId);
        if (rec) addRef(rec);
      }
    });
  }
  (state.recipes || []).forEach(r => {
    if (!r || !Array.isArray(r.items)) return;
    const hit = r.items.some(ri => {
      if (!ri) return false;
      if (ri.invKey === key || ri.foodId === key) return true;
      if (matId && ri.materialId === matId) return true;
      if (ri.name && (invSlug(ri.name) === key || (itemNameNorm && invNormalizeText(ri.name) === itemNameNorm))) return true;
      return false;
    });
    if (hit) addRef(r);
  });
  return refs;
}

function invFormatDeletedAt(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return String(isoStr);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${yyyy} ${hh}:${mi}`;
}

function invEscJsArg(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

let invStatusTransitionLock = false;

function invSoftDeleteItem(key) {
  if (invStatusTransitionLock) return;
  const it = state.inventory && state.inventory[key];
  if (!it || it.is_deleted === true) return;
  invStatusTransitionLock = true;
  try {
    const refs = invFindRecipeReferences(key);
    invSetItemStatus(it, 'deleted');
    if (typeof invViewKey !== 'undefined' && invViewKey === key) invViewKey = null;
    saveState();
    if (typeof render === 'function') render();
    const _t = typeof t === 'function' ? t : (k, p) => k;
    const safeKey = invEscJsArg(key);
    const msg = refs.length
      ? _t('inv.trashMsgRefs', { name: it.name, n: refs.length })
      : _t('inv.trashMsg', { name: it.name });
    if (typeof showUndoToast === 'function') {
      showUndoToast(msg, `invUndoSoftDelete('${safeKey}')`);
    } else if (typeof showToast === 'function') {
      showToast(msg);
    }
  } finally {
    invStatusTransitionLock = false;
  }
}

function invUndoSoftDelete(key) {
  if (typeof hideUndoToast === 'function') hideUndoToast();
  invRestoreItem(key, { fromUndo: true });
}

function invArchiveItem(key) {
  if (invStatusTransitionLock) return;
  const it = state.inventory && state.inventory[key];
  if (!it || (it.archived === true && !it.is_deleted)) return;
  invStatusTransitionLock = true;
  try {
    invSetItemStatus(it, 'archived');
    if (typeof invViewKey !== 'undefined' && invViewKey === key) invViewKey = null;
    saveState();
    if (typeof render === 'function') render();
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('inv.archivedToast', { name: it.name }) : `„${it.name}“ archiviert`);
  } finally {
    invStatusTransitionLock = false;
  }
}

function invRestoreItem(key, opts) {
  if (invStatusTransitionLock) return;
  const it = state.inventory && state.inventory[key];
  if (!it || invIsActiveItem(it)) return;
  invStatusTransitionLock = true;
  try {
    invSetItemStatus(it, 'active');
    saveState();
    if (typeof render === 'function') render();
    if (typeof showToast === 'function') {
      showToast(typeof t === 'function'
        ? t(opts && opts.fromUndo ? 'inv.restoredUndoToast' : 'inv.restoredToast', { name: it.name })
        : (opts && opts.fromUndo ? `✓ „${it.name}“ wiederhergestellt` : `„${it.name}“ wiederhergestellt`));
    }
  } finally {
    invStatusTransitionLock = false;
  }
}

function invPurgeItem(key) {
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const refs = invFindRecipeReferences(key);
  const refNote = refs.length
    ? _t('inv.purgeRefNote', { n: refs.length, names: refs.slice(0, 3).map(r => r.name).join(', ') + (refs.length > 3 ? ' …' : '') })
    : _t('inv.purgeNoRefNote');
  showConfirmDialog({
    title: _t('inv.purgeTitle'),
    message: it.name,
    detail: _t('inv.purgeDetail', { note: refNote }),
    confirmLabel: _t('inv.purgeConfirm'),
    danger: true,
    onConfirm: () => {
      if (invStatusTransitionLock) return;
      invStatusTransitionLock = true;
      try {
        const cur = state.inventory && state.inventory[key];
        if (!cur) return;
        const name = cur.name || key;
        delete state.inventory[key];
        if (typeof markDeletedId === 'function') markDeletedId('inv:' + key);
        if (typeof invViewKey !== 'undefined' && invViewKey === key) invViewKey = null;
        saveState();
        if (typeof render === 'function') render();
        if (typeof showToast === 'function') showToast(_t('inv.purgedToast', { name }));
      } finally {
        invStatusTransitionLock = false;
      }
    }
  });
}

function invDeleteItem(key) {
  invSoftDeleteItem(key);
}

// --- Archiv ---
function invOpenTipEdit(id) {
  const p = (state.purchases || []).find(x => x && x.id === id);
  if (!p) return;
  const oldTip = invPurchaseTip(p);
  const baseTotal = Math.max(0, invRound((Number(p.totalAmount) || 0) - oldTip, 2));
  const targets = invTipQuickTargets(baseTotal);
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Trinkgeld bearbeiten</h3>
          <p class="text-[11px] text-zinc-400">${invEsc(p.store || '')} · ${invEsc(p.date || '')} · Artikelsumme ${invEur(baseTotal)}</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <label class="text-[10px] text-zinc-400">Trinkgeld (€)
          <input type="text" id="invEditTipInput" inputmode="decimal" value="${oldTip > 0 ? invFmtDec(oldTip) : ''}" placeholder="0,00"
            oninput="invEditTipSync(${baseTotal}, 'tip')"
            class="mt-0.5 w-full px-2.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
        </label>
        <label class="text-[10px] text-zinc-400">Gezahlter Gesamtbetrag (€)
          <input type="text" id="invEditPaidInput" inputmode="decimal" value="${invFmtDec(invRound(baseTotal + oldTip, 2))}"
            oninput="invEditTipSync(${baseTotal}, 'paid')"
            class="mt-0.5 w-full px-2.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white font-semibold focus:outline-none focus:border-cyan-500" />
        </label>
      </div>
      ${targets.length ? `<div class="flex items-center gap-1.5 flex-wrap"><span class="text-[10px] text-zinc-500">Aufrunden:</span>${targets.map(t => `<button type="button" onclick="document.getElementById('invEditPaidInput').value='${invFmtDec(t)}'; invEditTipSync(${baseTotal}, 'paid');" class="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-semibold text-cyan-300">${invFmtDec(t)} €</button>`).join('')}</div>` : ''}
      <div id="invEditTipSummary" class="text-[11px] text-zinc-300 bg-zinc-900/70 border border-border rounded-xl p-2.5 text-center">
        Zwischensumme: <b class="text-white">${invEur(baseTotal)}</b> + Trinkgeld: <b class="text-cyan-300">${invEur(oldTip)}</b> = <b class="text-emerald-400">${invEur(invRound(baseTotal + oldTip, 2))}</b>
      </div>
      <p class="text-[10px] text-zinc-500">Keine Auswirkung auf Kalorien, Makros oder Lagerbestand. In Stash wird das Trinkgeld als eigene Position „Trinkgeld“ auf 4510 – Essen gebucht.</p>
      <div class="flex gap-2">
        <button type="button" onclick="closeModal()" class="flex-1 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs text-zinc-300">Abbrechen</button>
        <button type="button" onclick="invSaveTipEdit('${invEsc(p.id)}')" class="flex-1 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs">Speichern</button>
      </div>
    </div>
  `);
}

function invEditTipSync(baseTotal, source) {
  const tipEl = document.getElementById('invEditTipInput');
  const paidEl = document.getElementById('invEditPaidInput');
  const sumEl = document.getElementById('invEditTipSummary');
  if (!tipEl || !paidEl) return;
  let tip = 0;
  if (source === 'paid') {
    const paid = invRound(invNum(paidEl.value, 0), 2);
    tip = Math.max(0, invRound(paid - baseTotal, 2));
    tipEl.value = tip > 0 ? invFmtDec(tip) : '';
  } else {
    tip = Math.max(0, invRound(invNum(tipEl.value, 0), 2));
    paidEl.value = invFmtDec(invRound(baseTotal + tip, 2));
  }
  if (sumEl) {
    sumEl.innerHTML = `Zwischensumme: <b class="text-white">${invEur(baseTotal)}</b> + Trinkgeld: <b class="text-cyan-300">${invEur(tip)}</b> = <b class="text-emerald-400">${invEur(invRound(baseTotal + tip, 2))}</b>`;
  }
}

function invSaveTipEdit(id) {
  const p = (state.purchases || []).find(x => x && x.id === id);
  if (!p) return;
  const tipEl = document.getElementById('invEditTipInput');
  const oldTip = invPurchaseTip(p);
  const newTip = Math.max(0, invRound(invNum(tipEl ? tipEl.value : 0, 0), 2));
  const baseTotal = Math.max(0, invRound((Number(p.totalAmount) || 0) - oldTip, 2));
  const grandTotal = invRound(baseTotal + newTip, 2);
  p.tip_amount = newTip;
  p.totalAmount = grandTotal;
  p.splitTotals = invSplitTotals(p.items || [], baseTotal, newTip);
  if (typeof saBuildReceiptMeta === 'function') {
    const meta = saBuildReceiptMeta({ store: p.store, date: p.date, totalAmount: baseTotal, tip_amount: newTip }, p.items || [], p.id);
    p.header = meta.header;
    p.splits = meta.splits;
  }
  if (p.finDocId && p.finStatus !== 'cleared' && oldTip !== newTip) {
    p.finPendingResync = true;
  }
  saveState();
  closeModal();
  if (typeof invArchiveRefresh === 'function') invArchiveRefresh();
  if (typeof sfRenderExport === 'function') sfRenderExport();
  if (typeof showToast === 'function') showToast(`Trinkgeld gespeichert: ${invEur(newTip)} (Gesamt ${invEur(grandTotal)})`);
}

function invArchiveRefresh() {
  const el = document.getElementById('invArchiveList');
  if (el) el.innerHTML = invArchiveRowsHtml();
}

function invRenderArchive() {
  invEnsureState();
  if (typeof flSession === 'function' && flSession() && typeof flSyncStatus === 'function' && typeof flState !== 'undefined' && !flState.statusLoaded && !flState.syncingStatus) {
    setTimeout(() => flSyncStatus(true).catch(() => {}), 0);
  }
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const base = state.purchases.filter(p => p && !p.excludedFromEmber && !p.deleted_at && (!invIsEatOutPurchase(p) || p.id === invArchiveOpenId));
  const months = [...new Set(base.map(p => invMonthKey(p.date)).filter(Boolean))].sort().reverse();
  const hasFl = typeof flSession === 'function' && flSession();
  const syncingFl = typeof flState !== 'undefined' && flState.syncingStatus;
  return `
    <div class="space-y-2">
      <div class="flex gap-2">
        <div class="relative flex-1 min-w-0">
          <input id="invArchiveSearchInput" type="text" value="${invEsc(invArchiveQ)}" placeholder="${invEsc(_t('inv.archiveSearchPh'))}" oninput="invArchiveQ = this.value; document.getElementById('invArchiveClearBtn')?.classList.toggle('hidden', !this.value.trim()); invArchiveRefresh()"
            class="w-full pl-3 pr-8 py-2 rounded-xl bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-cyan-500" />
          <button id="invArchiveClearBtn" type="button" onclick="invArchiveQ=''; const i=document.getElementById('invArchiveSearchInput'); if(i){i.value='';i.focus();} this.classList.add('hidden'); invArchiveRefresh()" aria-label="${invEsc(_t('inv.clearSearchAria'))}"
            class="${String(invArchiveQ || '').trim() ? '' : 'hidden '}absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-[11px] flex items-center justify-center transition">✕</button>
        </div>
        <select onchange="invArchiveMonth = this.value; invArchiveRefresh()" class="px-2 py-2 rounded-xl bg-zinc-900 border border-border text-xs text-white">
          <option value="">${_t('inv.allMonths')}</option>
          ${months.map(m => `<option value="${m}" ${m === invArchiveMonth ? 'selected' : ''}>${m.slice(5)}/${m.slice(0, 4)}</option>`).join('')}
        </select>
        ${hasFl && typeof flSyncStatusFromArchive === 'function' ? `<button id="invArchiveStashBtn" type="button" onclick="flSyncStatusFromArchive()" ${syncingFl ? 'disabled' : ''} title="${invEsc(_t('inv.stashSyncTitle'))}" class="px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs text-sky-300 disabled:opacity-40 shrink-0">${syncingFl ? '…' : '↻ Stash'}</button>` : ''}
        ${typeof flShowStatusHelp === 'function' ? `<button type="button" onclick="flShowStatusHelp()" title="${invEsc(_t('inv.stashHelpTitle'))}" aria-label="${invEsc(_t('inv.stashHelpAria'))}" class="w-8 h-8 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-300 hover:text-white flex items-center justify-center shrink-0">ⓘ</button>` : ''}
      </div>
      <div id="invArchiveList">${invArchiveRowsHtml()}</div>
      ${typeof sfOpenExportModal === 'function' ? `<button type="button" onclick="sfOpenExportModal()" class="w-full py-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-sky-200">${_t('inv.exportFinanceBtn')}</button>` : ''}
    </div>`;
}

function invArchiveRowsHtml() {
  invEnsureState();
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const q = invNormalizeText(invArchiveQ);
  const base = state.purchases.filter(p => p && !p.excludedFromEmber && !p.deleted_at && (!invIsEatOutPurchase(p) || p.id === invArchiveOpenId));
  const list = [...base]
    .filter(p => !invArchiveMonth || invMonthKey(p.date) === invArchiveMonth)
    .filter(p => !q || invNormalizeText(p.store).includes(q) || (p.items || []).some(it => invNormalizeText(it.name || it.rawName).includes(q)))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  if (!list.length) return `<p class="text-xs text-zinc-500 text-center py-4">${base.length ? _t('inv.archiveNoMatch') : _t('inv.archiveEmpty')}</p>`;
  return `<div class="space-y-1.5 max-h-[46vh] overflow-y-auto pr-0.5">${list.map(p => {
    const [y, m, d] = String(p.date).split('-');
    const rows = (p.items || []).map(it => {
      const targetKey = (it.invKey && state.inventory[it.invKey]) ? it.invKey
        : (it.directKey && state.inventory[it.directKey]) ? it.directKey
        : (it.materialId && typeof matById === 'function' && (matById(it.materialId) || {}).invKey && state.inventory[matById(it.materialId).invKey]) ? matById(it.materialId).invKey : '';
      const cls = `w-full text-left flex items-start justify-between gap-2 py-1.5 px-1.5 -mx-1.5 rounded-lg border-t border-zinc-800 text-[11px] ${it.isFood || it.consumptionType === 'DIRECT_FOOD' ? 'text-zinc-200' : 'text-zinc-500'} ${targetKey ? 'hover:bg-zinc-800/70 transition cursor-pointer' : ''}`;
      const inner = `
        <div class="min-w-0">
          <div class="truncate">${invEsc(it.name || it.rawName)}${targetKey ? ' <span class="text-sky-400">↗</span>' : ''}</div>
          <div class="text-[10px] text-zinc-500">${it.quantity}× ${it.packSizeGrams ? Math.round(it.packSizeGrams) + ' ' + (it.unit || 'g') : ''}${it.consumptionType === 'DIRECT_FOOD' ? ` · <span class="text-sky-300">${_t('inv.directFood')}</span>` : it.isFood ? '' : ` · ${_t('inv.nonFood')}`}${it.accountTag && typeof SA_TAGS !== 'undefined' && SA_TAGS[it.accountTag] ? ' · <span class="text-sky-300">' + SA_TAGS[it.accountTag].label + '</span>' : ''}</div>
        </div>
        <div class="shrink-0 font-semibold">${invEur(it.totalPrice)}</div>`;
      return targetKey
        ? `<button type="button" onclick="if (typeof closeModal === 'function') closeModal(); invOpenItem('${invEsc(targetKey)}')" class="${cls}">${inner}</button>`
        : `<div class="${cls}">${inner}</div>`;
    }).join('');
    return `
      <details class="rounded-2xl bg-zinc-900/90 border ${p.id === invArchiveOpenId ? 'border-sky-400/60' : 'border-border'} p-2.5" ${p.id === invArchiveOpenId ? 'open' : ''}>
        <summary class="cursor-pointer flex items-center justify-between gap-2 list-none">
          <div class="min-w-0">
            <div class="text-xs font-semibold text-white truncate">${invEsc(p.store)}</div>
            <div class="text-[10px] text-zinc-500 flex flex-wrap items-center gap-1.5"><span>${d}.${m}.${y} · ${(p.items || []).length} ${_t('inv.positions')} · Food ${invEur(p.foodAmount)}</span>${(() => { const st = typeof flPurchaseStatusInfo === 'function' ? flPurchaseStatusInfo(p) : null; return st ? `<button type="button" onclick="event.preventDefault(); event.stopPropagation(); if (typeof flShowStatusHelp === 'function') flShowStatusHelp('${invEsc(st.status)}')" title="${invEsc(_t('inv.stashHelpTitle'))}" class="px-1.5 py-0.5 rounded-md border text-[9px] font-semibold ${st.cls} hover:brightness-110 transition cursor-pointer">${invEsc(st.label)}</button>` : ''; })()}</div>
          </div>
          <div class="text-sm font-bold text-white shrink-0">${invEur(p.totalAmount)}</div>
        </summary>
        <div class="mt-2">${rows}
          ${(() => { const sp = invPurchaseSplit(p); const tip = invPurchaseTip(p); const cells = [[_t('inv.splitStock'), sp.stockFood, 'text-cyan-400'], [_t('inv.splitDirect'), sp.directFood, 'text-sky-300'], ...(sp.guestAmount ? [[_t('inv.splitGuest'), sp.guestAmount, 'text-sky-300']] : []), ...(tip > 0 ? [['Trinkgeld', tip, 'text-cyan-300']] : []), [_t('inv.splitOther'), sp.nonFood, 'text-zinc-200'], [_t('inv.splitTotal'), sp.totalAmount, 'text-white']]; return `<div class="mt-2 rounded-xl bg-zinc-950/70 border border-zinc-800 p-2 grid ${cells.length > 5 ? 'grid-cols-6' : cells.length > 4 ? 'grid-cols-5' : 'grid-cols-4'} gap-1 text-center">
            ${cells.map(([l, v, c]) => `<div><div class="text-[9px] uppercase tracking-wide text-zinc-500">${l}</div><div class="text-[11px] font-semibold ${c}">${invEur(v)}</div></div>`).join('')}
          </div>`; })()}
          ${typeof saPurchaseFinanceHtml === 'function' ? saPurchaseFinanceHtml(p) : ''}
          <div class="mt-2 flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" onclick="invDeletePurchase('${invEsc(p.id)}')" class="text-[11px] text-rose-400 hover:text-rose-300">${_t('inv.delPurchase')}</button>
              ${p.finStatus !== 'cleared' ? `<button type="button" onclick="invOpenTipEdit('${invEsc(p.id)}')" class="px-2 py-0.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] text-cyan-300 inline-flex items-center gap-1">Trinkgeld${invPurchaseTip(p) > 0 ? ` (${invEur(invPurchaseTip(p))})` : ''}</button>` : ''}
              ${p.dmsRef && typeof dmsOpenPreview === 'function'
                ? `<button type="button" onclick="const p=state.purchases.find(x=>x.id==='${invEsc(p.id)}'); if(p&&p.dmsRef) dmsOpenPreview(p.dmsRef, p.store)" class="px-2 py-0.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-[11px] font-semibold text-sky-300 inline-flex items-center gap-1">${uiIcon('file', 'w-3 h-3')}<span>${_t('inv.openOriginal')}</span></button>`
                : (typeof dmsIsQueuedForPurchase === 'function' && dmsIsQueuedForPurchase(p.id)
                  ? `<button type="button" onclick="if(typeof dmsFlushQueue==='function') dmsFlushQueue()" class="px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-[11px] text-cyan-300 inline-flex items-center gap-1" title="${invEsc(_t('inv.dmsPendingTitle'))}">${uiIcon('hourglass', 'w-3 h-3')}<span>${_t('inv.dmsPending')}</span></button>`
                  : (typeof dmsPickAndAttach === 'function' ? `<button type="button" onclick="dmsPickAndAttach({ purchaseId: '${invEsc(p.id)}', docIds: ${invEsc(JSON.stringify(p.materialDocIds || (p.docId ? [p.docId] : [])))}, dateStr: '${invEsc(p.date || '')}' })" class="px-2 py-0.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] text-zinc-300 inline-flex items-center gap-1">${uiIcon('paperclip', 'w-3 h-3')}<span>${_t('inv.attachReceipt')}</span></button>` : ''))}
            </div>
            <div class="flex flex-wrap justify-end gap-x-2">${[...new Set([...(p.docId ? [p.docId] : []), ...(Array.isArray(p.materialDocIds) ? p.materialDocIds : [])])].map(id => `<button type="button" onclick="invDocGoto('${invEsc(id)}')" class="text-[11px] text-sky-300 underline">${_t('inv.docLabel', { id: invEsc(id) })}${((typeof invDocFind === 'function' ? invDocFind(id) : null) || {}).isReversed ? _t('inv.reversedSuffix') : ''}</button>`).join('')}</div>
          </div>
        </div>
      </details>`;
  }).join('')}</div>`;
}

// --- Auswertung ---
function invRenderStats() {
  invEnsureState();
  const months = [];
  const base = new Date();
  for (let i = 5; i >= 0; i--) {
    const dt = new Date(base.getFullYear(), base.getMonth() - i, 1);
    months.push(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  }
  const spent = {};
  const used = {};
  months.forEach(m => { spent[m] = 0; used[m] = 0; });
  const direct = {};
  months.forEach(m => { direct[m] = invDirectMonthDocs(m).reduce((s, dc) => s + invDocSumAbs(dc), 0); used[m] += direct[m]; });
  state.purchases.forEach(p => { if (!p || p.excludedFromEmber || p.deleted_at || invIsEatOutPurchase(p)) return; const m = invMonthKey(p.date); if (m in spent) spent[m] += Number(invPurchaseSplit(p).stockFood) || 0; });
  const drivers = {};
  const curMonth = months[months.length - 1];
  Object.keys(state.logs || {}).forEach(dk => {
    const m = invMonthKey(dk);
    if (!(m in used)) return;
    ((state.logs[dk] && state.logs[dk].entries) || []).forEach(e => {
      (Array.isArray(e.inv) ? e.inv : []).forEach(b => {
        const v = Number(b.v) || 0;
        used[m] += v;
        if (m === curMonth) drivers[b.k] = (drivers[b.k] || 0) + v;
      });
    });
  });
  const _t = typeof t === 'function' ? t : (k) => k;
  const max = Math.max(1, ...months.map(m => Math.max(spent[m], used[m])));
  const labels = (typeof getLang === 'function' && getLang() === 'en')
    ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    : ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const bars = months.map(m => `
    <div class="space-y-0.5">
      <div class="flex items-center justify-between text-[10px] text-zinc-400"><span>${labels[Number(m.slice(5)) - 1]} ${m.slice(2, 4)}</span><span>${invEur(spent[m])} · ${invEur(used[m])}</span></div>
      <div class="h-1.5 bg-zinc-800 rounded-full overflow-hidden"><div class="h-full bg-sky-400" style="width:${(spent[m] / max) * 100}%"></div></div>
      <div class="h-1.5 bg-zinc-800 rounded-full overflow-hidden"><div class="h-full bg-cyan-400" style="width:${(used[m] / max) * 100}%"></div></div>
    </div>`).join('');
  const top = Object.entries(drivers).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const topHtml = top.length
    ? top.map(([key, v]) => `<div class="flex items-center justify-between text-[11px] py-1 border-t border-zinc-800"><span class="truncate text-zinc-200">${invEsc((state.inventory[key] && state.inventory[key].name) || key)}</span><span class="font-semibold text-white shrink-0">${invEur(v)}</span></div>`).join('')
    : (direct[curMonth] > 0 ? '' : `<p class="text-[11px] text-zinc-500">${_t('inv.statsNoUse')}</p>`);
  return `
    <div class="space-y-3 max-h-[46vh] overflow-y-auto pr-0.5">
      <div class="rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2">
        <div class="flex items-center justify-between"><div class="text-xs font-semibold text-white">${_t('inv.statsTitle')}</div>
          <div class="text-[10px] text-zinc-400"><span class="text-sky-400">■</span> ${_t('inv.statsPurchase')} <span class="text-cyan-400 ml-1">■</span> ${_t('inv.statsUse')}</div></div>
        ${bars}
      </div>
      <div class="rounded-2xl bg-zinc-900/90 border border-border p-3">
        <div class="text-xs font-semibold text-white mb-1">${_t('inv.statsTopTitle')}</div>
        ${direct[curMonth] > 0 ? `<div class="flex items-center justify-between text-[11px] py-1 border-t border-zinc-800"><span class="truncate text-sky-300">${_t('inv.statsDirect')}</span><span class="font-semibold text-white shrink-0">${invEur(direct[curMonth])}</span></div>` : ''}
        ${topHtml}
      </div>
    </div>`;
}

// ---------- Zugang ohne Bon (Barcode / Begriffssuche / Freitext) ----------
let invSsResults = [];
let invSsTimer = null;
let invSsAbort = null;

let invLastBookedDoc = null;

function invOpenStockAddForm(prefill) {
  if (!invEnabled()) return;
  const pf = prefill || {};
  const lastDoc = invLastBookedDoc;
  invLastBookedDoc = null;
  invSsEan = String(pf.ean || '');
  invSsNutrSrc = pf.kcal100 ? String(pf.nutrSrc || 'Suchtreffer') : '';
  invSsNutrAuto = false;
  invSsAiCands = [];
  invSsPackGrams = Number(pf.packGrams) || 0;
  invSsPriceAuto = false;
  invSsTrackManual = false;
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const unit = invNormUnit(pf.unit);
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${_t('inv.ssTitle')}</h3>
          <p class="text-[11px] text-zinc-400">${_t('inv.ssSub')}</p>
        </div>
        <button type="button" onclick="openInventoryModal('stock')" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${lastDoc ? `
      <div class="rounded-xl bg-cyan-500/15 border border-cyan-500/35 px-3 py-2 flex items-center justify-between gap-2 text-xs">
        <span class="text-cyan-200 truncate">${_t('inv.ssBooked', { id: invEsc(lastDoc.docId), name: invEsc(lastDoc.name) })}</span>
        <button type="button" onclick="closeModal(); invDocGoto('${invEsc(lastDoc.docId)}')" class="shrink-0 px-2 py-1 rounded-lg bg-cyan-500 text-zinc-950 font-semibold text-[11px] hover:bg-cyan-400 transition">${_t('inv.ssDocBtn')}</button>
      </div>` : ''}
      <div class="rounded-2xl bg-cyan-500/10 border border-cyan-500/30 p-2.5 space-y-1.5 ${pf.nonFood ? 'hidden' : ''}" id="invSsNutrTopScan">
        <div class="text-[11px] font-semibold text-cyan-300">${_t('inv.ssNutrScanTitle')}</div>
        ${typeof emberCaptureRenderBar === 'function' ? emberCaptureRenderBar({
          key: 'inv_ss_nutr',
          allowPdf: false,
          compact: true,
          ariaLabel: _t('inv.ssNutrAria'),
          onFiles: (files, ev) => invSsScanNutrition(ev)
        }) : `<div class="grid grid-cols-2 gap-1.5">
          <label class="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-card hover:bg-cardHover border border-border text-zinc-100 text-[11px] font-medium cursor-pointer transition">
            ${uiIcon('camera', 'w-3.5 h-3.5')}${_t('inv.ssTakePhoto')}
            <input type="file" accept="image/*" capture="environment" class="hidden" onchange="invSsScanNutrition(event)">
          </label>
          <label class="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-card hover:bg-cardHover border border-border text-zinc-100 text-[11px] font-medium cursor-pointer transition">
            ${uiIcon('image', 'w-3.5 h-3.5')}${_t('inv.ssFromGallery')}
            <input type="file" accept="image/*" class="hidden" onchange="invSsScanNutrition(event)">
          </label>
        </div>`}
        <div id="invSsNutrStatus" class="text-[10px] text-zinc-400"></div>
      </div>
      <details class="rounded-2xl bg-zinc-900/60 border border-border p-2.5">
        <summary class="text-[11px] text-zinc-300 cursor-pointer select-none">${_t('inv.ssUnknownSummary')}</summary>
        <div class="mt-2 space-y-1.5">
          <input id="invSsAiHint" type="text" placeholder="${invEsc(_t('inv.ssAiHintPh'))}"
            class="w-full px-2.5 py-2 rounded-lg bg-zinc-900 border border-border text-xs text-white" />
          ${typeof emberCaptureRenderBar === 'function' ? emberCaptureRenderBar({
            key: 'inv_ss_identify',
            allowPdf: false,
            compact: true,
            ariaLabel: _t('inv.ssAiAria'),
            onFiles: (files, ev) => invSsIdentify(ev)
          }) : `<div class="grid grid-cols-2 gap-1.5">
            <label class="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-card hover:bg-cardHover border border-border text-zinc-200 text-[11px] font-medium cursor-pointer transition">
              ${uiIcon('camera', 'w-3.5 h-3.5')}${_t('inv.ssPhotoBtn')}
              <input type="file" accept="image/*" capture="environment" class="hidden" onchange="invSsIdentify(event)">
            </label>
            <label class="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-card hover:bg-cardHover border border-border text-zinc-200 text-[11px] font-medium cursor-pointer transition">
              ${uiIcon('image', 'w-3.5 h-3.5')}${_t('inv.ssFromGallery')}
              <input type="file" accept="image/*" class="hidden" onchange="invSsIdentify(event)">
            </label>
          </div>`}
          <div id="invSsAiStatus" class="text-[10px] text-zinc-500"></div>
          <div id="invSsAiBox" class="flex flex-wrap gap-1.5"></div>
        </div>
      </details>
      <div class="space-y-1.5">
        <label class="text-[10px] text-zinc-500">${_t('inv.ssItemLbl')}</label>
        <input id="invSsName" type="text" value="${invEsc(pf.name || '')}" placeholder="${invEsc(_t('inv.ssItemPh'))}" autocomplete="off"
          oninput="invSsOnName()"
          class="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-cyan-500" />
        <div id="invSsResults" class="flex flex-wrap gap-1.5"></div>
        <div id="invSsMatch" class="text-[10px] text-zinc-500"></div>
        <div id="invSsUnits"></div>
      </div>
      <label class="flex items-center gap-2 text-[11px] text-zinc-400">
        <input type="checkbox" id="invSsNonFoodChk" onchange="invSsNonFoodChanged()" ${pf.nonFood ? 'checked' : ''} class="accent-cyan-500"> ${_t('inv.ssNonFoodChk')}
      </label>
      <div class="grid grid-cols-3 gap-1.5">
        <label class="text-[10px] text-zinc-500">${_t('inv.ssAmountLbl')}
          <input id="invSsAmount" type="text" inputmode="decimal" value="${pf.amount ? pf.amount : ''}" placeholder="500" oninput="invSsPreview()"
            class="mt-0.5 w-full px-2.5 py-2 rounded-lg bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-cyan-500" />
        </label>
        <label class="text-[10px] text-zinc-500">${_t('inv.ssUnitLbl')}
          <select id="invSsUnit" onchange="invSsPreview()"
            class="mt-0.5 w-full px-2 py-2 rounded-lg bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-cyan-500">
            ${['g', 'kg', 'ml', 'l', 'Stk', 'Blatt', 'WL', 'Tabs', 'Gänge'].map(u => `<option value="${u}" ${u === unit ? 'selected' : ''}>${u}</option>`).join('')}
          </select>
        </label>
        <label class="text-[10px] text-zinc-500">${_t('inv.ssValueLbl')}
          <input id="invSsPrice" type="text" inputmode="decimal" placeholder="auto" oninput="invSsPriceAuto = false; invSsPriceSrcSet(''); invSsPreview()"
            class="mt-0.5 w-full px-2.5 py-2 rounded-lg bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-cyan-500" />
        </label>
      </div>
      <label class="flex items-center gap-2 text-[11px] text-zinc-400">
        <input type="checkbox" id="invSsNoPrice" onchange="invSsNoPriceChanged()" class="accent-cyan-500"> ${_t('inv.ssNoPriceChk')}
      </label>
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <label class="flex items-center gap-2 text-[11px] text-zinc-400 cursor-pointer">
          <input type="checkbox" id="invSsTrackDiscreteChk" onchange="invSsTrackChanged()" class="accent-cyan-500"> ${_t('inv.ssTrackDiscrete')}
        </label>
        <span id="invSsTrackBadge" class="text-[10px]"></span>
      </div>
      <div id="invSsPriceSrc" class="text-[10px] text-sky-300"></div>
      <details id="invSsNutrBox" class="rounded-2xl bg-zinc-900/60 border border-border p-2.5 ${pf.nonFood ? 'hidden' : ''}" ${pf.kcal100 ? 'open' : ''}>
        <summary class="text-[11px] text-zinc-300 cursor-pointer select-none">${_t('inv.ssNutrSummary')}</summary>
        <div class="mt-2 grid grid-cols-4 gap-1.5">
          ${[['invSsKcal', 'kcal', pf.kcal100], ['invSsP', _t('inv.ssProtein'), pf.p100], ['invSsC', _t('inv.ssCarbs'), pf.c100], ['invSsF', _t('inv.ssFat'), pf.f100]].map(([id, lb, v]) => `
          <label class="text-[10px] text-zinc-500">${lb}
            <input id="${id}" type="text" inputmode="decimal" value="${v ? String(v).replace('.', ',') : ''}" placeholder="–" oninput="invSsNutrSrc = 'manuell'; invSsNutrAuto = false"
              class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-border text-xs text-white" />
          </label>`).join('')}
        </div>
        <p class="mt-1.5 text-[10px] text-zinc-500">${_t('inv.ssNutrHint')}</p>
      </details>
      <div id="invSsPreview" class="text-[11px] text-zinc-400"></div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="closeModal(); openBarcodeModal('stock')"
          class="py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 font-semibold text-xs transition inline-flex items-center justify-center gap-1.5">${uiIcon('barcode', 'w-3.5 h-3.5')} ${_t('inv.ssBarcodeBtn')}</button>
        <button type="button" onclick="invSsSave()"
          class="py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs transition">${_t('inv.ssBookBtn')}</button>
      </div>
      <button type="button" onclick="openInventoryModal('stock')" class="w-full py-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 text-xs transition">${_t('inv.doneBtn')}</button>
    </div>
  `);
  invSsPreview();
  if (pf.name && pf.amount) invSsAutoPrice();
}

// ---------- Preisermittlung für Zugänge ohne Bon ----------
// Reihenfolge: 1. eigene Bon-/Lagerpreise  2. Open Prices (per Barcode)  3. typischer Preis je kg (KI-Schätzung)
let invSsEan = '';
let invSsNutrSrc = '';
let invSsNutrAuto = false;
let invSsAiCands = [];
let invSsAiAmount = 0;
let invSsPackGrams = 0;
let invSsPriceAuto = false;
let invSsTrackManual = false;

function invSsTrackChanged() {
  invSsTrackManual = true;
  const chk = document.getElementById('invSsTrackDiscreteChk');
  const badge = document.getElementById('invSsTrackBadge');
  if (badge) {
    badge.className = 'text-[10px] text-zinc-500';
    badge.innerHTML = 'Manuell · <button type="button" onclick="invSsTrackManual = false; invSsPreview()" class="text-sky-300 hover:text-sky-200 underline">Auto</button>';
  }
}
let invSsPriceTimer = null;
let invSsPriceRun = 0;
const invPriceCache = {};
const INV_PRICE_LS = 'fuel_and_flow_inv_price_est';

function invSsPriceSrcSet(html) {
  const el = document.getElementById('invSsPriceSrc');
  if (el) el.innerHTML = html;
}

// 1. Eigene Daten: Ø-Preis des Lagerartikels, sonst jüngster passender Bon-Preis
function invOwnPricePer100(name) {
  invEnsureState();
  const m = invFindMatch(name);
  if (m && Number(m.avgPricePer100g) > 0) return { per100: Number(m.avgPricePer100g), src: typeof t === 'function' ? t('inv.ownAvgPrice') : 'Eigene Einkäufe (Ø-Preis)' };
  const buys = [...state.purchases].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  for (const p of buys) {
    for (const it of (p.items || [])) {
      const grams = Number(it.grams) || ((Number(it.quantity) || 0) * (Number(it.packSizeGrams) || 0));
      if (!it.isFood || grams <= 0 || !(Number(it.totalPrice) > 0)) continue;
      if (invScoreNames(name, it.name || it.rawName) >= INV_MATCH_THRESHOLD) {
        return { per100: (Number(it.totalPrice) / grams) * 100, src: typeof t === 'function' ? t('inv.ownReceiptPrice', { store: p.store || 'Markt', date: p.date }) : `Eigener Bon (${p.store || 'Markt'}, ${p.date})` };
      }
    }
  }
  return null;
}

// 2. Open Prices (Open Food Facts, Crowd-Daten): Median der letzten EUR-Preise
async function invOpenPricesPer100(ean, packGrams, signal) {
  if (!/^\d{6,14}$/.test(ean)) return null;
  const res = await fetch(`https://prices.openfoodfacts.org/api/v1/prices?product_code=${encodeURIComponent(ean)}&currency=EUR&order_by=-date&size=20`, { signal });
  if (!res.ok) return null;
  const data = await res.json();
  const vals = [];
  (data.items || []).forEach(x => {
    const price = Number(x.price);
    if (!(price > 0)) return;
    if (x.price_per === 'KILOGRAM') vals.push(price / 10);
    else {
      const pk = Number(x.product && x.product.product_quantity) || packGrams;
      if (pk > 0) vals.push((price / pk) * 100);
    }
  });
  if (!vals.length) return null;
  vals.sort((a, b) => a - b);
  const mid = vals.length % 2 ? vals[(vals.length - 1) / 2] : (vals[vals.length / 2 - 1] + vals[vals.length / 2]) / 2;
  return { per100: mid, src: `Open Prices (Median aus ${vals.length} Meldungen)` };
}

// 3. Typischer Preis je kg bzw. l (deutscher Supermarkt) per KI, lokal gecacht
async function invTypicalPricePer100(name, signal) {
  const key = invNormalizeText(name);
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(INV_PRICE_LS) || '{}') || {}; } catch (e) {}
  if (cache[key] > 0) return { per100: cache[key] / 10, src: 'Typischer Preis (Schätzung, gespeichert)' };
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) return null;
  const schema = { type: 'object', properties: { pricePerKg: { type: 'number' } }, required: ['pricePerKg'] };
  const out = await invCallGemini(apiKey, [{ text: invIsEs() ? `Precio típico actual en supermercados de España (euros) por 1 kg o 1 litro de: "${name}". Devuelve solo un precio medio realista como pricePerKg.` : `Typischer aktueller Supermarkt-Preis in Deutschland (Euro) pro 1 kg bzw. 1 Liter für: "${name}". Gib nur einen realistischen Durchschnittspreis als pricePerKg zurück.` }], schema, signal);
  const kg = invNum(out && out.pricePerKg, 0);
  if (!(kg > 0 && kg < 500)) return null;
  cache[key] = kg;
  invSaveLsCache(INV_PRICE_LS, cache);
  return { per100: kg / 10, src: 'Typischer Preis je kg (KI-Schätzung)' };
}

async function invResolvePricePer100(name, ean, packGrams) {
  const ck = invNormalizeText(name) + '|' + ean;
  if (invPriceCache[ck]) return invPriceCache[ck];
  let r = invOwnPricePer100(name);
  if (!r && ean) { try { r = await invOpenPricesPer100(ean, packGrams); } catch (e) { r = null; } }
  if (!r) { try { r = await invTypicalPricePer100(name); } catch (e) { r = null; } }
  if (r) invPriceCache[ck] = r;
  return r;
}

function invSsNoPriceChanged() {
  const on = document.getElementById('invSsNoPrice')?.checked;
  const el = document.getElementById('invSsPrice');
  if (on) {
    if (el && invSsPriceAuto) el.value = '';
    invSsPriceAuto = false;
    invSsPriceSrcSet('<span class="text-zinc-500">Wird ohne Wert gebucht.</span>');
  } else {
    invSsAutoPrice();
  }
}

async function invSsAutoPrice() {
  const priceEl = document.getElementById('invSsPrice');
  if (!priceEl) return;
  if (document.getElementById('invSsNoPrice')?.checked) return;
  // Manuell eingegebene Werte nie überschreiben
  if (priceEl.value.trim() !== '' && !invSsPriceAuto) return;
  const r = invSsRead();
  if (!r.name || r.grams <= 0) return;
  const run = ++invSsPriceRun;
  invSsPriceSrcSet('<span class="text-zinc-500">Preis wird ermittelt …</span>');
  const res = await invResolvePricePer100(r.name, invSsEan, invSsPackGrams);
  if (run !== invSsPriceRun || !document.getElementById('invSsPrice')) return;
  const el = document.getElementById('invSsPrice');
  if (el.value.trim() !== '' && !invSsPriceAuto) return;
  if (!res) { invSsPriceSrcSet('<span class="text-zinc-500">Kein Preis gefunden – Wert bleibt leer.</span>'); return; }
  el.value = String(invRound((r.grams / 100) * res.per100, 2)).replace('.', ',');
  invSsPriceAuto = true;
  invSsPriceSrcSet(`≈ ${invEur(res.per100 * 10)} / ${r.unit === 'ml' ? 'l' : 'kg'} · ${invEsc(res.src)}`);
  const pv = document.getElementById('invSsPreview');
  if (pv) { const rr = invSsRead(); pv.textContent = `Zugang: ${invFmtGrams(rr.grams, rr.unit)} · Wert ${invEur(rr.price || 0)}`; }
}

// ---------- Nachträgliche Bewertung unbewerteter Bestände ----------
let invBackfill = null; // [{ key, name, unit, grams, value, src }]

function invUnvaluedItems() {
  invEnsureState();
  return Object.values(state.inventory).filter(it => invIsActiveItem(it) && (Number(it.currentGrams) || 0) > 0 && !(Number(it.totalValue) > 0));
}

// Eine einzige KI-Anfrage für alle Artikel (spart Tokens) – typischer Preis je kg/l
async function invTypicalPricesBatch(names) {
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey || !names.length) return {};
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(INV_PRICE_LS) || '{}') || {}; } catch (e) {}
  const out = {};
  const todo = [];
  names.forEach(n => { const k = invNormalizeText(n); if (cache[k] > 0) out[n] = cache[k]; else todo.push(n); });
  if (todo.length) {
    const schema = { type: 'object', properties: { items: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, pricePerKg: { type: 'number' } }, required: ['name', 'pricePerKg'] } } }, required: ['items'] };
    const res = await invCallGemini(apiKey, [{ text: invIsEs() ? `Precio típico actual en supermercados de España (euros) por 1 kg o 1 litro de cada uno de estos alimentos. Para cada nombre, exactamente como se ha entregado, devuelve un precio medio realista como pricePerKg:\n${JSON.stringify(todo)}` : `Typischer aktueller Supermarkt-Preis in Deutschland (Euro) pro 1 kg bzw. 1 Liter für jedes dieser Lebensmittel. Gib für jeden Namen exakt so, wie übergeben, einen realistischen Durchschnittspreis als pricePerKg zurück:\n${JSON.stringify(todo)}` }], schema, null);
    (res && res.items || []).forEach(r => {
      const kg = invNum(r.pricePerKg, 0);
      const orig = todo.find(n => n === r.name) || todo.find(n => invNormalizeText(n) === invNormalizeText(r.name));
      if (orig && kg > 0 && kg < 500) { out[orig] = kg; cache[invNormalizeText(orig)] = kg; }
    });
    invSaveLsCache(INV_PRICE_LS, cache);
  }
  return out;
}

async function invOpenBackfill() {
  if (!invEnabled()) return;
  const items = invUnvaluedItems();
  if (!items.length) { showToast('Alle Lagerartikel sind bereits bewertet.'); return; }
  openModal('<div class="py-8 text-center text-xs text-zinc-400">Preise werden ermittelt …</div>');
  const rows = items.map(it => {
    const own = invOwnPricePer100(it.name);
    return { key: it.foodId, name: it.name, unit: invNormUnit(it.unit), grams: Number(it.currentGrams) || 0, per100: own ? own.per100 : 0, src: own ? own.src : '' };
  });
  const missing = rows.filter(r => !r.per100).map(r => r.name);
  let err = '';
  if (missing.length) {
    try {
      const est = await invTypicalPricesBatch(missing);
      rows.forEach(r => { if (!r.per100 && est[r.name] > 0) { r.per100 = est[r.name] / 10; r.src = 'Typischer Preis je kg (KI-Schätzung)'; } });
    } catch (e) { err = e && e.message ? e.message : 'KI-Schätzung fehlgeschlagen'; }
    if (!(localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim()) err = 'Gemini API-Key fehlt – nur eigene Preise möglich.';
  }
  invBackfill = rows.map(r => ({ ...r, value: r.per100 > 0 ? invRound((r.grams / 100) * r.per100, 2) : '' }));
  invRenderBackfill(err);
}

function invRenderBackfill(err) {
  const rows = (invBackfill || []).map((r, i) => `
    <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5 flex items-center gap-2">
      <div class="min-w-0 flex-1">
        <div class="text-xs font-semibold text-white truncate">${invEsc(r.name)}</div>
        <div class="text-[10px] text-zinc-500">${invFmtGrams(r.grams, r.unit)}${r.src ? ' · ' + invEsc(r.src) : ' · kein Preis gefunden'}</div>
      </div>
      <label class="text-[10px] text-zinc-500 shrink-0 w-20">Wert (€)
        <input type="text" inputmode="decimal" value="${r.value === '' ? '' : String(r.value).replace('.', ',')}" placeholder="–" onchange="invBackfill[${i}].value = this.value.trim() === '' ? '' : invRound(invNum(this.value, 0), 2)"
          class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
      </label>
    </div>`).join('');
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Bestand bewerten</h3>
          <p class="text-[11px] text-zinc-400">Vorschläge prüfen, Werte anpassen und übernehmen. Leere Felder bleiben unbewertet.</p>
        </div>
        <button type="button" onclick="invBackfill = null; openInventoryModal('stock')" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${err ? `<div class="text-[11px] text-cyan-400">${invEsc(err)}</div>` : ''}
      <div class="space-y-1.5 max-h-[50vh] overflow-y-auto pr-0.5">${rows}</div>
      <button type="button" onclick="invBackfillApply()" class="w-full py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs transition">Bewertung übernehmen</button>
    </div>`);
}

function invBackfillApply() {
  invEnsureState();
  let n = 0;
  (invBackfill || []).forEach(r => {
    const it = state.inventory[r.key];
    const v = Number(r.value);
    if (!it || !(v > 0) || !(Number(it.currentGrams) > 0)) return;
    const oldV = Number(it.totalValue) || 0;
    it.totalValue = invRound(v, 4);
    it.avgPricePer100g = invRound((v / it.currentGrams) * 100, 4);
    it.valueEst = /Typischer/.test(r.src || '');
    it.lastUpdated = new Date().toISOString();
    invMove('revalue', r.key, 0, it.totalValue - oldV, 'Nachträgliche Bewertung');
    n++;
  });
  invBackfill = null;
  saveState();
  render();
  showToast(`${n} Artikel bewertet`);
  openInventoryModal('stock');
}

// ---------- Nährwerttabelle per Foto auslesen ----------
const INV_NUTR_SCHEMA = {
  type: 'object',
  properties: {
    found: { type: 'boolean' },
    productName: { type: 'string' },
    unit: { type: 'string', enum: ['g', 'ml'] },
    kcal100: { type: 'number' },
    protein100: { type: 'number' },
    carbs100: { type: 'number' },
    fat100: { type: 'number' },
    packSize: { type: 'number' },
    convertedFromPortion: { type: 'boolean' },
    portionNote: { type: 'string' }
  },
  required: ['found', 'productName', 'unit', 'kcal100', 'protein100', 'carbs100', 'fat100', 'packSize']
};

const INV_NUTR_PROMPT = `Du siehst das Foto einer Nährwerttabelle bzw. Packungsrückseite eines Lebensmittels (meist deutsch).
Lies die Werte JE 100 g bzw. JE 100 ml aus (Spalte "pro 100 g/ml"). Gibt es nur eine Spalte "pro Portion", rechne mit der angegebenen Portionsgröße auf 100 g/ml um und setze convertedFromPortion auf true (sonst false) sowie portionNote auf z. B. "umgerechnet aus Portion 30 g".
- kcal100: Energie in kcal (nur kJ angegeben: kJ / 4,184).
- protein100 = Eiweiß, carbs100 = Kohlenhydrate (gesamt), fat100 = Fett (gesamt), jeweils in Gramm.
- unit: "ml" bei Getränken/Flüssigkeiten, sonst "g".
- productName: Produktname, falls auf dem Foto lesbar, sonst leerer String.
- packSize: Nettofüllmenge der Packung in g bzw. ml, falls lesbar, sonst 0.
- found: false, wenn keine Nährwerttabelle erkennbar ist (dann alle Zahlen 0).
Erfinde keine Werte.`;

const INV_NUTR_PROMPT_ES = `Ves la foto de una tabla nutricional o del reverso del envase de un alimento (normalmente en español).
Lee los valores POR 100 g o POR 100 ml (columna "por 100 g/ml"). Si solo hay una columna "por porción", convierte a 100 g/ml con el tamaño de porción indicado y pon convertedFromPortion en true (si no false) y portionNote con p. ej. "convertido desde porción 30 g".
- kcal100: energía en kcal (si solo hay kJ: kJ / 4,184).
- protein100 = proteínas, carbs100 = hidratos de carbono (total), fat100 = grasas (total), siempre en gramos.
- unit: "ml" en bebidas/líquidos, en otro caso "g".
- productName: nombre del producto si es legible en la foto, si no cadena vacía.
- packSize: contenido neto del envase en g o ml si es legible, si no 0.
- found: false si no se reconoce ninguna tabla nutricional (entonces todos los números a 0).
No inventes valores.`;

function invParseNutritionResponse(d) {
  if (!d || typeof d !== 'object' || d.found === false) {
    return { ok: false, reason: 'not_found' };
  }
  const cleanNum = v => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const round1 = v => (typeof invRound === 'function' ? invRound(v, 1) : Math.round(v * 10) / 10);
  const p100 = round1(cleanNum(d.protein100));
  const c100 = round1(cleanNum(d.carbs100));
  const f100 = round1(cleanNum(d.fat100));
  let kcal100 = Math.round(cleanNum(d.kcal100));
  if (!(kcal100 > 0) && (p100 > 0 || c100 > 0 || f100 > 0)) {
    kcal100 = Math.round(p100 * 4 + c100 * 4 + f100 * 9);
  }
  if (!(kcal100 > 0 || p100 > 0 || c100 > 0 || f100 > 0)) {
    return { ok: false, reason: 'not_found' };
  }
  return {
    ok: true,
    unit: d.unit === 'ml' ? 'ml' : 'g',
    kcal100,
    p100,
    c100,
    f100,
    productName: String(d.productName || '').trim(),
    packSize: Math.max(0, Math.round(cleanNum(d.packSize))),
    convertedFromPortion: Boolean(d.convertedFromPortion),
    portionNote: String(d.portionNote || '').trim()
  };
}

async function invExtractNutritionFromFile(file, onStage) {
  if (!file) return { ok: false, reason: 'no_file' };
  const lsKey = typeof GEMINI_KEY_STORAGE === 'string' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key';
  const apiKey = (localStorage.getItem(lsKey) || '').trim();
  if (!apiKey) return { ok: false, reason: 'missing_key' };
  if (typeof onStage === 'function') onStage('preparing');
  const img = await invCompressReceipt(file); // verkleinert & komprimiert im Browser, wird nicht gespeichert
  if (typeof onStage === 'function') onStage('extracting');
  const prompt = (typeof invIsEs === 'function' && invIsEs()) ? INV_NUTR_PROMPT_ES : INV_NUTR_PROMPT;
  const d = await invCallGemini(apiKey, [{ text: prompt }, { inlineData: { mimeType: img.mimeType, data: img.base64 } }], INV_NUTR_SCHEMA, null);
  return invParseNutritionResponse(d);
}

async function invSsScanNutrition(ev) {
  const file = ev && ev.target && ev.target.files && ev.target.files[0];
  if (ev && ev.target) ev.target.value = '';
  if (!file) return;
  const setStatus = (html) => { const el = document.getElementById('invSsNutrStatus'); if (el) el.innerHTML = html; };
  try {
    const res = await invExtractNutritionFromFile(file, stage => {
      setStatus(stage === 'preparing' ? 'Foto wird vorbereitet …' : 'Nährwerte werden ausgelesen …');
    });
    if (!res.ok) {
      if (res.reason === 'missing_key') {
        setStatus('<span class="text-rose-400">Gemini API-Key fehlt (im Bon-Scan oder bei „KI-Mahlzeit scannen“ hinterlegen).</span>');
      } else {
        setStatus('<span class="text-cyan-400">Keine Nährwerttabelle erkannt – bitte näher heran oder von Hand eintragen.</span>');
      }
      return;
    }
    const put = (id, v) => { const f = document.getElementById(id); if (f) f.value = String(invRound(Number(v) || 0, 1)).replace('.', ','); };
    put('invSsKcal', res.kcal100);
    put('invSsP', res.p100);
    put('invSsC', res.c100);
    put('invSsF', res.f100);
    invSsNutrSrc = res.convertedFromPortion ? 'Foto der Nährwerttabelle (KI, Portion umgerechnet)' : 'Foto der Nährwerttabelle (KI)';
    const nameEl = document.getElementById('invSsName');
    if (nameEl && !nameEl.value.trim() && res.productName) { nameEl.value = res.productName; }
    if (res.unit === 'ml') { const u = document.getElementById('invSsUnit'); if (u && (u.value === 'g' || u.value === 'kg')) u.value = 'ml'; }
    const amt = document.getElementById('invSsAmount');
    if (amt && !amt.value.trim() && res.packSize > 0) amt.value = String(res.packSize);
    invSsPreview();
    const note = res.convertedFromPortion
      ? `Werte aus Portionsangabe auf 100 ${res.unit} umgerechnet${res.portionNote ? ' (' + invEsc(res.portionNote) + ')' : ''} – bitte kurz prüfen.`
      : 'Werte übernommen – bitte kurz prüfen.';
    setStatus(`<span class="text-cyan-400">${note}</span>`);
  } catch (err) {
    setStatus(`<span class="text-rose-400">${invEsc(err && err.message ? err.message : 'Auslesen fehlgeschlagen')}</span>`);
  }
}

// ---------- Unbekannten Inhalt (Glas ohne Etikett) per KI erkennen ----------
const INV_AI_SCHEMA = {
  type: 'object',
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          confidence: { type: 'number' },
          unit: { type: 'string', enum: ['g', 'ml'] },
          kcal100: { type: 'number' },
          protein100: { type: 'number' },
          carbs100: { type: 'number' },
          fat100: { type: 'number' },
          pricePerKg: { type: 'number' }
        },
        required: ['name', 'confidence', 'unit', 'kcal100', 'protein100', 'carbs100', 'fat100', 'pricePerKg']
      }
    },
    amountGrams: { type: 'number' },
    amountNote: { type: 'string' }
  },
  required: ['candidates', 'amountGrams', 'amountNote']
};

const INV_AI_PROMPT = `Du siehst das Foto eines Lebensmittels ohne Etikett, z. B. in einem Glas oder einer Dose.
1. candidates: bis zu 3 plausible Lebensmittel, wahrscheinlichstes zuerst. name = allgemeine deutsche Bezeichnung (z. B. "Basmatireis", "Rote Linsen", "Haferflocken"). confidence = Wahrscheinlichkeit 0 bis 1 (ehrlich, bei Unsicherheit niedrig).
   Je Kandidat: typische Nährwerte je 100 g bzw. 100 ml des Lebensmittels im gelagerten Zustand (kcal100, protein100, carbs100, fat100) und typischer Supermarkt-Preis in Deutschland in Euro pro kg bzw. Liter (pricePerKg). unit = "ml" nur bei Flüssigkeiten.
2. amountGrams: geschätzte Menge des Inhalts in g (bei Flüssigkeit ml), abgeleitet aus Füllstand und Behältergröße; nutze die Angaben des Nutzers, falls vorhanden. Beachte die Schüttdichte des Lebensmittels. Bei Unsicherheit eine vorsichtige Mitte schätzen.
3. amountNote: ein kurzer Satz zur Herleitung, z. B. "Glas ca. 750 ml, zu 2/3 gefüllt, Schüttdichte ca. 0,8".
Erfinde nichts: Wenn der Inhalt nicht erkennbar ist, gib niedrige confidence-Werte an.`;

const INV_AI_PROMPT_ES = `Ves la foto de un alimento sin etiqueta, p. ej. en un tarro o una lata.
1. candidates: hasta 3 alimentos plausibles, el más probable primero. name = denominación general en español (p. ej. "Arroz basmati", "Lentejas rojas", "Copos de avena"). confidence = probabilidad de 0 a 1 (honesta; baja si hay dudas).
   Por candidato: valores nutricionales típicos por 100 g o 100 ml del alimento almacenado (kcal100, protein100, carbs100, fat100) y precio típico en supermercados de España en euros por kg o litro (pricePerKg). unit = "ml" solo en líquidos.
2. amountGrams: cantidad estimada del contenido en g (en líquidos ml), deducida del nivel de llenado y del tamaño del recipiente; usa los datos del usuario si los hay. Ten en cuenta la densidad aparente del alimento. Si hay dudas, estima un valor intermedio prudente.
3. amountNote: una frase corta con la deducción, p. ej. "Tarro de ca. 750 ml, lleno a 2/3, densidad aparente ca. 0,8".
No inventes nada: si el contenido no es reconocible, indica valores de confidence bajos.`;

async function invSsIdentify(ev) {
  const file = ev && ev.target && ev.target.files && ev.target.files[0];
  if (ev && ev.target) ev.target.value = '';
  if (!file) return;
  const setStatus = (html) => { const el = document.getElementById('invSsAiStatus'); if (el) el.innerHTML = html; };
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) { setStatus('<span class="text-rose-400">Gemini API-Key fehlt (im Bon-Scan oder bei „KI-Mahlzeit scannen“ hinterlegen).</span>'); return; }
  const hint = String(document.getElementById('invSsAiHint')?.value || '').trim();
  setStatus('Foto wird vorbereitet …');
  try {
    const img = await invCompressReceipt(file); // nur im Browser, wird nicht gespeichert
    setStatus('KI schätzt Inhalt und Menge …');
    const es = invIsEs();
    const prompt = (es ? INV_AI_PROMPT_ES : INV_AI_PROMPT) + (hint ? `\n\n${es ? 'Indicación del usuario' : 'Hinweis des Nutzers'}: ${hint}` : '');
    const d = await invCallGemini(apiKey, [{ text: prompt }, { inlineData: { mimeType: img.mimeType, data: img.base64 } }], INV_AI_SCHEMA, null);
    const cands = (d && Array.isArray(d.candidates) ? d.candidates : [])
      .filter(c => c && String(c.name || '').trim())
      .sort((a, b) => (Number(b.confidence) || 0) - (Number(a.confidence) || 0)).slice(0, 3);
    if (!cands.length) { setStatus('<span class="text-cyan-400">Nichts erkannt – bitte ein schärferes Foto machen oder von Hand eintragen.</span>'); return; }
    invSsAiCands = cands;
    invSsAiAmount = Math.max(0, Math.round(Number(d.amountGrams) || 0));
    const box = document.getElementById('invSsAiBox');
    if (box) {
      box.innerHTML = cands.map((c, i) => `<button type="button" id="invSsAiChip${i}" onclick="invSsAiPick(${i})"
        class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] text-zinc-200 max-w-full truncate">${invEsc(c.name)} · ${Math.round((Number(c.confidence) || 0) * 100)} %</button>`).join('');
    }
    invSsAiPick(0, d.amountNote);
  } catch (err) {
    setStatus(`<span class="text-rose-400">${invEsc(err && err.message ? err.message : 'Erkennung fehlgeschlagen')}</span>`);
  }
}

function invSsAiPick(i, note) {
  const c = invSsAiCands[i];
  if (!c) return;
  const setVal = (id, v) => { const f = document.getElementById(id); if (f) f.value = v; };
  const num = v => String(invRound(Number(v) || 0, 1)).replace('.', ',');
  const unit = c.unit === 'ml' ? 'ml' : 'g';
  setVal('invSsName', String(c.name).trim());
  setVal('invSsUnit', unit);
  if (invSsAiAmount > 0) setVal('invSsAmount', String(invSsAiAmount));
  setVal('invSsKcal', String(Math.round(Number(c.kcal100) || 0)));
  setVal('invSsP', num(c.protein100));
  setVal('invSsC', num(c.carbs100));
  setVal('invSsF', num(c.fat100));
  invSsNutrSrc = `KI-Schätzung aus Foto (${String(c.name).trim()}, ${Math.round((Number(c.confidence) || 0) * 100)} %)`;
  invSsNutrAuto = true;
  const det = document.getElementById('invSsKcal')?.closest('details');
  if (det) det.open = true;
  const noPrice = document.getElementById('invSsNoPrice');
  if (noPrice) noPrice.checked = false;
  invSsEan = '';
  // Preis: typischer Preis je kg aus der KI-Antwort; der Wert wird in invSsAutoPrice aus dem Cache berechnet
  const perKg = Number(c.pricePerKg) || 0;
  const cacheKey = invNormalizeText(String(c.name).trim()) + '|';
  if (perKg > 0 && perKg < 500) invPriceCache[cacheKey] = { per100: perKg / 10, src: 'KI-Schätzung aus Foto (typischer Preis)' };
  else delete invPriceCache[cacheKey];
  const priceEl = document.getElementById('invSsPrice');
  if (priceEl) { priceEl.value = ''; invSsPriceAuto = false; }
  invSsPreview();
  invSsAutoPrice();
  const st = document.getElementById('invSsAiStatus');
  if (st) st.innerHTML = `<span class="text-cyan-400">Vorschlag übernommen${typeof note === 'string' && note ? ' – ' + invEsc(note) : ''}.</span> <span class="text-zinc-500">Alles geschätzt – bitte prüfen und anpassen.</span>`;
  const chips = document.querySelectorAll('#invSsAiBox button');
  chips.forEach((b, k) => { b.classList.toggle('border-cyan-500/50', k === i); b.classList.toggle('text-cyan-300', k === i); });
}

// ---------- Verderb / Vernichtung ----------
function invOpenWasteModal(key) {
  invEnsureState();
  const it = state.inventory[key];
  if (!it) return;
  const u = it.unit === 'ml' ? 'ml' : 'g';
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Verderb buchen</h3>
          <p class="text-[11px] text-zinc-400">${invEsc(it.name)} · Bestand ${invFmtGrams(it.currentGrams, u)}</p>
        </div>
        <button type="button" onclick="openInventoryModal('stock')" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="grid grid-cols-2 gap-1.5">
        <label class="text-[10px] text-zinc-500">Menge (${u})
          <input id="invWasteAmount" type="text" inputmode="decimal" value="${Math.round(it.currentGrams)}" oninput="invWastePreview('${invEsc(key)}')"
            class="mt-0.5 w-full px-2.5 py-2 rounded-lg bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-cyan-500" />
        </label>
        <label class="text-[10px] text-zinc-500">Grund
          <select id="invWasteReason" class="mt-0.5 w-full px-2 py-2 rounded-lg bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-cyan-500">
            ${['Verdorben', 'Abgelaufen', 'Zu viel gekocht', 'Schwund', 'Sonstiges'].map(r => `<option>${r}</option>`).join('')}
          </select>
        </label>
      </div>
      ${(() => {
        const defFrac = typeof wlClassifySpoilageFraction === 'function' ? wlClassifySpoilageFraction(it) : 'residual';
        return `<label class="block text-[10px] text-zinc-500">Entsorgungsweg (Scope 3.5)
          <select id="invWasteFraction" data-icon-select class="mt-0.5 w-full px-2 py-2 rounded-lg bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-cyan-500">
            <option value="worm" data-icon="wasteWorm" data-icon-color="#D98A8C" ${defFrac === 'worm' ? 'selected' : ''}>Wurmkiste (0,03 kg CO₂e/kg)</option>
            <option value="residual" data-icon="wasteResidual" data-icon-color="#CBD5E1" ${defFrac === 'residual' ? 'selected' : ''}>Restmüll (0,35 kg CO₂e/kg)</option>
          </select>
        </label>`;
      })()}
      <button type="button" onclick="invWasteAll('${invEsc(key)}')" class="text-[11px] text-sky-300 underline">Gesamten Bestand vernichten</button>
      <div id="invWastePreview" class="text-[11px] text-zinc-400"></div>
      <button type="button" onclick="invWasteSave('${invEsc(key)}')"
        class="w-full py-2.5 rounded-2xl bg-rose-500 hover:bg-rose-400 text-zinc-950 font-semibold text-xs transition">Vernichten &amp; ausbuchen</button>
    </div>
  `);
  invWastePreview(key);
}

function invWasteAll(key) {
  const it = state.inventory[key];
  const el = document.getElementById('invWasteAmount');
  if (it && el) el.value = String(Math.round(it.currentGrams));
  invWastePreview(key);
}

function invWasteValue(it, grams) {
  const g = Math.min(Math.max(0, grams), Number(it.currentGrams) || 0);
  if (g <= 0) return 0;
  // Anteil am aktuellen Lagerwert (bei Vollvernichtung exakt der Restwert)
  return invRound((Number(it.totalValue) || 0) * (g / Math.max(1, Number(it.currentGrams) || 1)), 4);
}

function invWastePreview(key) {
  const it = state.inventory[key];
  const el = document.getElementById('invWastePreview');
  if (!it || !el) return;
  const g = invNum(document.getElementById('invWasteAmount')?.value, 0);
  el.textContent = g > 0 ? `Verlust: ${invEur(invWasteValue(it, g))}` : '';
}

function invWasteSave(key) {
  invEnsureState();
  const it = state.inventory[key];
  if (!it) return;
  const g = Math.min(invNum(document.getElementById('invWasteAmount')?.value, 0), Number(it.currentGrams) || 0);
  if (g <= 0) { showToast('Bitte eine Menge > 0 angeben'); return; }
  const value = invWasteValue(it, g);
  const reason = document.getElementById('invWasteReason')?.value || 'Verdorben';
  const fraction = document.getElementById('invWasteFraction')?.value || '';
  const res = postMaterialDocument({
    movementType: 'INV_ADJUSTMENT',
    referenceId: key,
    referenceLabel: reason === 'Schwund' ? `Schwund: ${it.name}` : `Verderb (551): ${it.name} (${reason})`,
    usage: 'WASTE_551',
    items: [{ foodId: key, foodName: it.name, unit: it.unit, quantityGrams: -g }],
    strictStock: true,
    save: false
  });
  if (!res.ok) { showToast(`Verderb nicht gebucht: ${res.errors[0]}`); return; }
  const normUnit = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g');
  const wasteEntry = {
    id: 'w_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    date: getTodayStr(), key, name: it.name, unit: normUnit,
    grams: invRound(g, 1), value, reason, createdAt: new Date().toISOString(),
    matDocId: res.doc && res.doc.docId ? String(res.doc.docId) : ''
  };
  if (typeof wlRecordSpoilage551 === 'function') {
    wlRecordSpoilage551({ item: it, grams: g, value, reason, fraction, wasteEntry, matDoc: res.doc });
  }
  state.invWaste.push(wasteEntry);
  saveState();
  render();
  showToast(reason === 'Schwund'
    ? `${it.name}: ${invFmtGrams(g, it.unit)} als Schwund ausgebucht (${invEur(value)})`
    : `${it.name}: ${invFmtGrams(g, it.unit)} ausgebucht (${invEur(value)} Verlust)`);
  openInventoryModal('stock');
}

function invWasteMonthValue() {
  invEnsureState();
  const month = invMonthKey(getTodayStr());
  return state.invWaste.filter(w => w && !w.isReversed && invMonthKey(w.date) === month).reduce((s, w) => s + (Number(w.value) || 0), 0);
}

// ---------- Bestandskorrektur (Teilmenge & Nullung), Verderb & Storno im Artikelstamm ----------
const invAdjDrafts = {};

function invAdjUnit(it) {
  return typeof invNormUnit === 'function' ? invNormUnit(it && it.unit) : (it && it.unit === 'ml' ? 'ml' : 'g');
}

function invAdjGetDraft(key, it) {
  if (!invAdjDrafts[key]) {
    const defFrac = typeof wlClassifySpoilageFraction === 'function' ? wlClassifySpoilageFraction(it) : 'residual';
    invAdjDrafts[key] = {
      targetRaw: '',
      note: '',
      reason: 'Verdorben',
      fraction: defFrac
    };
  }
  return invAdjDrafts[key];
}

function invAdjParseTarget(raw) {
  const s = String(raw == null ? '' : raw).trim().replace(/\s+/g, '');
  if (!s) return { valid: false, empty: true, negative: false, value: NaN };
  if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(s)) {
    return { valid: false, empty: false, negative: false, value: NaN };
  }
  const n = Number(s.replace(',', '.'));
  if (!Number.isFinite(n)) return { valid: false, empty: false, negative: false, value: NaN };
  if (n < 0) return { valid: false, empty: false, negative: true, value: n };
  return { valid: true, empty: false, negative: false, value: invRound(n, 1) };
}

function invAdjEvaluate(it, raw) {
  const cur = Math.max(0, invRound(Number(it && it.currentGrams) || 0, 1));
  const parsed = invAdjParseTarget(raw);
  if (!parsed.valid) {
    return { cur, ...parsed, delta: 0, mode: 'invalid' };
  }
  const delta = invRound(parsed.value - cur, 1);
  if (Math.abs(delta) <= 0.04) {
    return { cur, ...parsed, delta: 0, mode: 'unchanged' };
  }
  return { cur, ...parsed, delta, mode: delta < 0 ? 'waste' : 'increase' };
}

function invAdjSetDraft(key, field, value) {
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  const d = invAdjGetDraft(key, it);
  d[field] = String(value == null ? '' : value);
  invAdjUpdateDom(key);
}

function invAdjUpdateDom(key) {
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  const d = invAdjGetDraft(key, it);
  const u = invAdjUnit(it);
  const ev = invAdjEvaluate(it, d.targetRaw);
  const previewEl = document.getElementById('invAdjPreview');
  const btnEl = document.getElementById('invAdjSubmitBtn');
  const wasteOptsEl = document.getElementById('invAdjWasteOpts');

  if (wasteOptsEl) {
    wasteOptsEl.classList.toggle('hidden', ev.mode !== 'waste');
  }
  if (previewEl) {
    if (ev.empty) {
      previewEl.className = 'text-[11px] text-zinc-500';
      previewEl.textContent = `Neuen Zielbestand in ${u} eingeben (z. B. 0 für Vollverderb oder kleiner/größer als ${invFmtGrams(ev.cur, u)}).`;
    } else if (ev.negative) {
      previewEl.className = 'text-[11px] text-rose-400';
      previewEl.textContent = 'Der Zielbestand darf nicht negativ sein (≥ 0).';
    } else if (!ev.valid) {
      previewEl.className = 'text-[11px] text-rose-400';
      previewEl.textContent = 'Bitte eine gültige Zahl ≥ 0 eingeben.';
    } else if (ev.mode === 'unchanged') {
      previewEl.className = 'text-[11px] text-zinc-400';
      previewEl.textContent = `Keine Änderung (Zielbestand entspricht Ist-Bestand ${invFmtGrams(ev.cur, u)}).`;
    } else if (ev.mode === 'waste') {
      const loss = invWasteValue(it, Math.abs(ev.delta));
      previewEl.className = 'text-[11px] text-rose-300';
      previewEl.textContent = `Abgang ${invFmtGrams(Math.abs(ev.delta), u)} → Verderbbuchung (551 · Verlust ca. ${invEur(loss)})`;
    } else {
      previewEl.className = 'text-[11px] text-emerald-300';
      previewEl.textContent = `Zugang +${invFmtGrams(ev.delta, u)} → Inventur-/Korrekturzugang (kein Verderb)`;
    }
  }
  if (btnEl) {
    const canSubmit = ev.mode === 'waste' || ev.mode === 'increase';
    btnEl.disabled = !canSubmit;
    if (ev.mode === 'waste') {
      btnEl.className = 'flex-1 py-2 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/45 text-rose-200 text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed';
      btnEl.textContent = `Korrektur / Verderb (−${invFmtGrams(Math.abs(ev.delta), u)})`;
    } else if (ev.mode === 'increase') {
      btnEl.className = 'flex-1 py-2 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/45 text-emerald-200 text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed';
      btnEl.textContent = `Bestand erhöhen (+${invFmtGrams(ev.delta, u)})`;
    } else {
      btnEl.className = 'flex-1 py-2 px-3 rounded-xl bg-zinc-900 border border-border text-zinc-400 text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed';
      btnEl.textContent = 'Korrektur buchen';
    }
  }
}

function invApplyStockAdjustment(key, { targetGrams, note = '', reason = 'Verdorben', fraction = '' } = {}) {
  invEnsureState();
  const it = state.inventory && state.inventory[key];
  if (!it) return { ok: false, error: 'Artikel nicht gefunden.' };
  const target = invRound(Number(targetGrams), 1);
  if (!Number.isFinite(target) || target < 0) {
    return { ok: false, error: 'Bitte einen gültigen Zielbestand ≥ 0 eingeben.' };
  }
  const u = invAdjUnit(it);
  const oldGrams = Math.max(0, invRound(Number(it.currentGrams) || 0, 1));
  const delta = invRound(target - oldGrams, 1);
  if (Math.abs(delta) <= 0.04) {
    return { ok: false, noop: true, error: 'Keine Bestandsänderung.' };
  }
  const cleanNote = String(note || '').trim();

  if (delta < 0) {
    const absG = Math.min(Math.abs(delta), oldGrams);
    const val = invWasteValue(it, absG);
    const isShrink = reason === 'Schwund';
    const refLabel = target === 0
      ? (isShrink ? `Schwund (Bestand 0): ${it.name}` : `Verderb (551 · Bestand 0): ${it.name} (${reason})${cleanNote ? ' · ' + cleanNote : ''}`)
      : (isShrink ? `Schwund: ${it.name}${cleanNote ? ' · ' + cleanNote : ''}` : `Verderb (551): ${it.name} (${reason})${cleanNote ? ' · ' + cleanNote : ''}`);
    const res = postMaterialDocument({
      movementType: 'INV_ADJUSTMENT',
      referenceId: key,
      referenceLabel: refLabel,
      usage: 'WASTE_551',
      items: [{ foodId: key, foodName: it.name, unit: u, quantityGrams: -absG }],
      strictStock: true,
      save: false
    });
    if (!res.ok) return { ok: false, error: (res.errors && res.errors[0]) || 'Buchung fehlgeschlagen.' };
    const line = res.doc && res.doc.items && res.doc.items[0];
    const bookedVal = line ? Math.abs(Number(line.totalValue) || 0) : val;
    const wasteEntry = {
      id: 'w_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      date: getTodayStr(),
      key,
      name: it.name,
      unit: u,
      grams: invRound(absG, 1),
      value: invRound(bookedVal, 4),
      reason,
      ...(cleanNote ? { note: cleanNote } : {}),
      createdAt: new Date().toISOString(),
      matDocId: res.doc && res.doc.docId ? String(res.doc.docId) : ''
    };
    if (typeof wlRecordSpoilage551 === 'function') {
      wlRecordSpoilage551({ item: it, grams: absG, value: bookedVal, reason, fraction, wasteEntry, matDoc: res.doc });
    }
    state.invWaste.push(wasteEntry);
    delete invAdjDrafts[key];
    saveState();
    render();
    showToast(isShrink
      ? `${it.name}: −${invFmtGrams(absG, u)} als Schwund ausgebucht (${invEur(bookedVal)})`
      : `${it.name}: −${invFmtGrams(absG, u)} als Verderb (551) ausgebucht (${invEur(bookedVal)})`);
    return { ok: true, mode: 'waste', delta: -absG, doc: res.doc, wasteEntry };
  }

  // Bestandserhöhung: sauber als Inventur-/Korrekturzugang, KEIN Verderb
  const res = postMaterialDocument({
    movementType: 'INV_ADJUSTMENT',
    referenceId: key,
    referenceLabel: `Inventurzugang: ${it.name}${cleanNote ? ' · ' + cleanNote : ''}`,
    items: [{ foodId: key, foodName: it.name, unit: u, quantityGrams: delta }],
    save: false
  });
  if (!res.ok) return { ok: false, error: (res.errors && res.errors[0]) || 'Buchung fehlgeschlagen.' };
  const line = res.doc && res.doc.items && res.doc.items[0];
  invMove('adjust', key, delta, line ? line.totalValue : 0, cleanNote || 'Inventur-Korrektur');
  delete invAdjDrafts[key];
  saveState();
  render();
  showToast(`✓ ${it.name}: +${invFmtGrams(delta, u)} als Inventurzugang gebucht`);
  return { ok: true, mode: 'increase', delta, doc: res.doc };
}

function invConfirmStockAdjustment(key, mode = 'input') {
  invEnsureState();
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  const u = invAdjUnit(it);
  const d = invAdjGetDraft(key, it);
  const cur = Math.max(0, invRound(Number(it.currentGrams) || 0, 1));
  const raw = mode === 'zero' ? '0' : d.targetRaw;
  const ev = invAdjEvaluate(it, raw);

  if (mode === 'zero' && cur <= 0) {
    showToast('Bestand ist bereits 0.');
    return;
  }
  if (!ev.valid) {
    showToast(ev.negative ? 'Zielbestand darf nicht negativ sein.' : 'Bitte gültigen Zielbestand ≥ 0 eingeben.');
    return;
  }
  if (ev.mode === 'unchanged') {
    showToast('Keine Änderung am Bestand.');
    return;
  }

  const note = d.note || '';
  const reason = d.reason || 'Verdorben';
  const fraction = d.fraction || (typeof wlClassifySpoilageFraction === 'function' ? wlClassifySpoilageFraction(it) : 'residual');

  if (ev.mode === 'increase') {
    invApplyStockAdjustment(key, { targetGrams: ev.value, note, reason, fraction });
    return;
  }

  const absG = Math.abs(ev.delta);
  const estLoss = invWasteValue(it, absG);
  const isZero = ev.value === 0;
  const fracLabel = fraction === 'worm' ? 'Wurmkiste' : 'Restmüll';
  showConfirmDialog({
    title: isZero ? 'Bestand auf 0 setzen (Verderb)?' : 'Abgang als Verderb buchen?',
    message: `${it.name}: ${invFmtGrams(cur, u)} → ${invFmtGrams(ev.value, u)} (Differenz −${invFmtGrams(absG, u)})`,
    detail: `Es wird automatisch eine Verderbbuchung (551 · Grund: ${reason} · ${fracLabel} · Verlust ca. ${invEur(estLoss)}) erzeugt.${note ? ` Notiz: ${note}` : ''}`,
    confirmLabel: isZero ? 'Auf 0 & Verderb buchen' : 'Als Verderb buchen',
    danger: true,
    onConfirm: () => {
      const r = invApplyStockAdjustment(key, { targetGrams: ev.value, note, reason, fraction });
      if (!r.ok && !r.noop) showToast(`Korrektur fehlgeschlagen: ${r.error}`);
    }
  });
}

function invItemWasteHistory(key) {
  invEnsureState();
  return (state.invWaste || [])
    .filter(w => w && w.key === key)
    .sort((a, b) => String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || '')));
}

function invFindWasteForDoc(docId) {
  if (!docId || !Array.isArray(state.invWaste)) return null;
  return state.invWaste.find(w => w && w.matDocId === docId) || null;
}

function invReverseWaste({ docId = '', wasteId = '' } = {}) {
  invEnsureState();
  let wasteEntry = wasteId ? (state.invWaste || []).find(w => w && w.id === wasteId) : null;
  const resolvedDocId = docId || (wasteEntry && wasteEntry.matDocId) || '';

  if (wasteEntry && wasteEntry.isReversed) {
    return { ok: false, error: 'Diese Verderbbuchung wurde bereits storniert.' };
  }
  if (resolvedDocId && typeof invDocFind === 'function' && typeof invReverseDocument === 'function') {
    const orig = invDocFind(resolvedDocId);
    if (!orig) return { ok: false, error: 'Zugehöriger Materialbeleg nicht gefunden.' };
    if (orig.isReversed) return { ok: false, error: 'Dieser Beleg wurde bereits storniert.' };
    const rev = invReverseDocument(resolvedDocId, {
      save: false,
      label: `Storno Verderb ${resolvedDocId}: ${orig.referenceLabel || ''}`
    });
    if (!rev || !rev.ok) {
      return { ok: false, error: (rev && rev.errors && rev.errors[0]) || 'Storno fehlgeschlagen.' };
    }
    saveState();
    render();
    showToast(`↺ Verderbbuchung ${resolvedDocId} storniert & Bestand wiederhergestellt`);
    return { ok: true, doc: rev.doc };
  }

  // Fallback für ältere Verderb-Einträge ohne gespeicherte matDocId
  if (!wasteEntry) return { ok: false, error: 'Verderbbuchung nicht gefunden.' };
  const it = state.inventory && state.inventory[wasteEntry.key];
  if (!it) return { ok: false, error: 'Artikel nicht mehr im Bestand vorhanden.' };
  const qty = Math.max(0, Number(wasteEntry.grams) || 0);
  const val = Math.max(0, Number(wasteEntry.value) || 0);
  if (!(qty > 0)) return { ok: false, error: 'Ungültige Stornomenge.' };
  const u = invAdjUnit(it);
  const rev = postMaterialDocument({
    movementType: 'INV_ADJUSTMENT',
    referenceId: wasteEntry.key,
    referenceLabel: `Storno Verderb (Altbeleg): ${it.name}`,
    items: [{ foodId: wasteEntry.key, foodName: it.name, unit: u, quantityGrams: qty, totalValue: val }],
    save: false
  });
  if (!rev.ok) return { ok: false, error: (rev.errors && rev.errors[0]) || 'Storno fehlgeschlagen.' };
  wasteEntry.isReversed = true;
  wasteEntry.reversedAt = new Date().toISOString();
  wasteEntry.reversedByDocId = rev.doc && rev.doc.docId ? rev.doc.docId : '';
  if (wasteEntry.wasteLogId && typeof wlReverseLog === 'function') {
    wlReverseLog(wasteEntry.wasteLogId, { skipSave: true, skipRender: true, silent: true });
  }
  saveState();
  render();
  showToast(`↺ Verderbbuchung storniert (+${invFmtGrams(qty, u)} zurückgebucht)`);
  return { ok: true, doc: rev.doc };
}

function invReverseWasteDocAsk(docId) {
  const orig = typeof invDocFind === 'function' ? invDocFind(docId) : null;
  if (!orig || orig.isReversed || orig.movementType === 'REVERSAL') {
    showToast('Dieser Beleg ist bereits storniert oder nicht stornierbar.');
    return;
  }
  const line = orig.items && orig.items[0];
  const u = line ? (typeof invNormUnit === 'function' ? invNormUnit(line.unit) : line.unit) : 'g';
  const qty = line ? Math.abs(Number(line.quantityGrams) || 0) : 0;
  const w = invFindWasteForDoc(docId);
  showConfirmDialog({
    title: 'Verderbbuchung stornieren?',
    message: `${(line && line.foodName) || (w && w.name) || orig.referenceLabel || docId} · ${qty > 0 ? invFmtGrams(qty, u) : ''}`,
    detail: `Beleg ${docId} (${orig.postingDate || ''}): Es wird ein Stornobeleg erzeugt, der Bestand um ${qty > 0 ? invFmtGrams(qty, u) : 'die Buchungsmenge'} wiederhergestellt und verknüpfte Verderb-/CO₂e-Einträge zurückgerollt.`,
    confirmLabel: 'Verderb stornieren',
    danger: true,
    onConfirm: () => {
      const r = invReverseWaste({ docId });
      if (!r.ok) showToast(`Storno fehlgeschlagen: ${r.error}`);
    }
  });
}

function invReverseWasteAsk(wasteId) {
  invEnsureState();
  const w = (state.invWaste || []).find(x => x && x.id === wasteId);
  if (!w || w.isReversed) {
    showToast('Diese Verderbbuchung wurde bereits storniert.');
    return;
  }
  if (w.matDocId) {
    invReverseWasteDocAsk(w.matDocId);
    return;
  }
  const u = w.unit || 'g';
  showConfirmDialog({
    title: 'Verderbbuchung stornieren?',
    message: `${w.name} · ${invFmtGrams(w.grams, u)} (${w.reason || 'Verderb'})`,
    detail: `Datum ${w.date || ''}: Der Bestand wird um ${invFmtGrams(w.grams, u)} wiederhergestellt und der Verderbeintrag (inkl. CO₂e-Ledger) als storniert markiert.`,
    confirmLabel: 'Verderb stornieren',
    danger: true,
    onConfirm: () => {
      const r = invReverseWaste({ wasteId });
      if (!r.ok) showToast(`Storno fehlgeschlagen: ${r.error}`);
    }
  });
}

// ---------- Abgang ohne Mahlzeit buchen (Schwund, Verderb, Verbrauch) ----------
let invLastOutDoc = null;
let invSoKey = '';
let invSoType = 'shrink'; // 'shrink' | 'waste' | 'consume'

function invSoFindFromPrefill(pf) {
  if (!pf) return '';
  if (pf.key && state.inventory[pf.key]) return pf.key;
  if (pf.ean && Array.isArray(state.materials)) {
    const vars = typeof eanVariants === 'function' ? eanVariants(pf.ean) : [String(pf.ean)];
    const mat = state.materials.find(m => m && m.materialType === 'RAW' && m.barcode && vars.includes(String(m.barcode)));
    const mk = mat && (mat.invKey || mat.key);
    if (mk && state.inventory[mk]) return mk;
  }
  if (pf.name) {
    const m = invFindMatch(pf.name);
    if (m && state.inventory[m.foodId]) return m.foodId;
  }
  return '';
}

function invSoMatches(query) {
  invEnsureState();
  const inStock = Object.values(state.inventory || {}).filter(it => invIsActiveItem(it) && Number(it.currentGrams) > 0);
  const q = invNormalizeText(query);
  if (!q) {
    return inStock
      .sort((a, b) => String(b.lastUpdated || '').localeCompare(String(a.lastUpdated || '')))
      .slice(0, 6);
  }
  const toks = q.split(' ').filter(Boolean);
  return inStock
    .filter(it => {
      const hay = invNormalizeText(`${it.name || ''} ${it.category || ''} ${it.foodId || ''}`);
      return toks.every(t => hay.includes(t));
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'de'))
    .slice(0, 8);
}

function invSoUnitOptions(it, preferredUnit) {
  const base = it && it.unit === 'ml' ? 'ml' : 'g';
  const opts = base === 'ml'
    ? [['ml', 'ml'], ['l', 'l']]
    : [['g', 'g'], ['kg', 'kg']];
  if (it && it.trackDiscreteUnits && Number(it.unitSize) > 0) {
    opts.push(['piece', `${it.unitLabel || 'Stk'} (${invFmtGrams(it.unitSize, base)})`]);
  }
  const sel = opts.some(([v]) => v === preferredUnit) ? preferredUnit : base;
  return opts.map(([v, lb]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${invEsc(lb)}</option>`).join('');
}

function invOpenStockOutForm(prefill) {
  if (!invEnabled()) return;
  invEnsureState();
  const pf = prefill || {};
  const lastDoc = invLastOutDoc;
  invLastOutDoc = null;
  invSoKey = invSoFindFromPrefill(pf);
  if (!pf.keepType) invSoType = pf.type || 'shrink';
  const it = invSoKey ? state.inventory[invSoKey] : null;
  const baseUnit = it ? (it.unit === 'ml' ? 'ml' : 'g') : invNormUnit(pf.unit);
  const initAmt = pf.amount ? String(pf.amount) : '';

  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Abgang ohne Mahlzeit buchen</h3>
          <p class="text-[11px] text-zinc-400">Bestand manuell ausbuchen (Schwund, Verderb oder Verbrauch ohne Log).</p>
        </div>
        <button type="button" onclick="openInventoryModal('stock')" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${lastDoc ? `
      <div class="rounded-xl bg-cyan-500/15 border border-cyan-500/35 px-3 py-2 flex items-center justify-between gap-2 text-xs">
        <span class="text-cyan-200 truncate">✓ <b>${invEsc(lastDoc.docId)}</b> gebucht (${invEsc(lastDoc.name)} · ${invEsc(lastDoc.kindLabel)})</span>
        <button type="button" onclick="closeModal(); invDocGoto('${invEsc(lastDoc.docId)}')" class="shrink-0 px-2 py-1 rounded-lg bg-cyan-500 text-zinc-950 font-semibold text-[11px] hover:bg-cyan-400 transition">Beleg ↗</button>
      </div>` : ''}
      <div class="space-y-1.5">
        <label class="text-[10px] text-zinc-500">Artikel aus dem Bestand</label>
        <input id="invSoName" type="text" value="${invEsc(it ? it.name : (pf.name || ''))}" placeholder="Artikel suchen (Name, Kategorie) …" autocomplete="off"
          oninput="invSoOnName()"
          class="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-cyan-500" />
        <div id="invSoResults" class="flex flex-wrap gap-1.5"></div>
        <div id="invSoInfo" class="text-[11px] text-zinc-400"></div>
      </div>
      <div class="space-y-1">
        <div class="text-[10px] text-zinc-500">Abgangsart</div>
        <div class="grid grid-cols-3 gap-1.5" id="invSoTypeBtns">
          ${[
            ['shrink', 'Schwund', 'Bestand geringer'],
            ['waste', 'Verderb', 'Verdorben / abgel.'],
            ['consume', 'Verbrauch', 'Ohne Mahlzeit']
          ].map(([id, lb, sub]) => `
          <button type="button" data-so-type="${id}" onclick="invSoSetType('${id}')"
            class="px-2 py-2 rounded-xl border text-left transition ${invSoType === id ? 'bg-rose-500/15 border-rose-500/50 text-white' : 'bg-zinc-900 border-border text-zinc-400 hover:text-white'}">
            <span class="block text-xs font-semibold">${lb}</span>
            <span class="block text-[9px] text-zinc-400 truncate">${sub}</span>
          </button>`).join('')}
        </div>
      </div>
      <div id="invSoWasteReasonBox" class="grid grid-cols-2 gap-1.5 ${invSoType === 'waste' ? '' : 'hidden'}">
        <label class="text-[10px] text-zinc-500">Grund (Verderb)
          <select id="invSoReason" class="mt-0.5 w-full px-2 py-2 rounded-lg bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-cyan-500">
            ${['Verdorben', 'Abgelaufen', 'Zu viel gekocht', 'Sonstiges'].map(r => `<option>${r}</option>`).join('')}
          </select>
        </label>
        <label class="text-[10px] text-zinc-500">Entsorgungsweg
          <select id="invSoWasteFraction" data-icon-select class="mt-0.5 w-full px-2 py-2 rounded-lg bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-cyan-500">
            ${(() => {
              const df = it && typeof wlClassifySpoilageFraction === 'function' ? wlClassifySpoilageFraction(it) : 'residual';
              return `<option value="worm" data-icon="wasteWorm" data-icon-color="#D98A8C" ${df === 'worm' ? 'selected' : ''}>Wurmkiste</option><option value="residual" data-icon="wasteResidual" data-icon-color="#CBD5E1" ${df === 'residual' ? 'selected' : ''}>Restmüll</option>`;
            })()}
          </select>
        </label>
      </div>
      <div class="grid grid-cols-3 gap-1.5">
        <label class="col-span-2 text-[10px] text-zinc-500">Menge
          <input id="invSoAmount" type="text" inputmode="decimal" value="${invEsc(initAmt)}" placeholder="z. B. 200" oninput="invSoPreview()"
            class="mt-0.5 w-full px-2.5 py-2 rounded-lg bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-cyan-500" />
        </label>
        <label class="text-[10px] text-zinc-500">Einheit
          <select id="invSoUnit" onchange="invSoPreview()"
            class="mt-0.5 w-full px-2 py-2 rounded-lg bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-cyan-500">
            ${invSoUnitOptions(it, baseUnit)}
          </select>
        </label>
      </div>
      <div class="flex items-center justify-between gap-2">
        <button type="button" onclick="invSoAll()" class="text-[11px] text-sky-300 underline">${typeof t === 'function' ? t('inv.soAllBtn') : 'Gesamten Bestand ausbuchen'}</button>
      </div>
      <label class="block text-[10px] text-zinc-500">${typeof t === 'function' ? t('inv.soNoteLbl') : 'Notiz (optional)'}
        <input id="invSoNote" type="text" placeholder="${invEsc(typeof t === 'function' ? t('inv.soNotePh') : 'z. B. beim Zählen gefehlt, ausgelaufen …')}"
          class="mt-0.5 w-full px-2.5 py-2 rounded-lg bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-cyan-500" />
      </label>
      <div id="invSoPreview" class="text-[11px] text-zinc-400"></div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="closeModal(); openBarcodeModal('stock_out')"
          class="py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 font-semibold text-xs transition inline-flex items-center justify-center gap-1.5">${uiIcon('barcode', 'w-3.5 h-3.5')} ${typeof t === 'function' ? t('inv.ssBarcodeBtn') : 'Barcode scannen'}</button>
        <button type="button" onclick="invSoSave()"
          class="py-2.5 rounded-2xl bg-rose-500 hover:bg-rose-400 text-zinc-950 font-semibold text-xs transition">${typeof t === 'function' ? t('inv.soBookBtn') : 'Abgang buchen'}</button>
      </div>
      <button type="button" onclick="openInventoryModal('stock')" class="w-full py-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 text-xs transition">${typeof t === 'function' ? t('inv.doneBtn') : 'Fertig'}</button>
    </div>
  `);
  invSoRenderResults();
  invSoRenderInfo();
  invSoPreview();
}

function invSoSetType(t) {
  invSoType = ['shrink', 'waste', 'consume'].includes(t) ? t : 'shrink';
  document.querySelectorAll('#invSoTypeBtns button[data-so-type]').forEach(b => {
    const active = b.getAttribute('data-so-type') === invSoType;
    b.className = `px-2 py-2 rounded-xl border text-left transition ${active ? 'bg-rose-500/15 border-rose-500/50 text-white' : 'bg-zinc-900 border-border text-zinc-400 hover:text-white'}`;
  });
  document.getElementById('invSoWasteReasonBox')?.classList.toggle('hidden', invSoType !== 'waste');
  invSoPreview();
}

function invSoRenderResults() {
  const box = document.getElementById('invSoResults');
  if (!box) return;
  const q = (document.getElementById('invSoName')?.value || '').trim();
  const list = invSoMatches(invSoKey && state.inventory[invSoKey] && q === state.inventory[invSoKey].name ? '' : q);
  if (!list.length) {
    box.innerHTML = `<span class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('inv.soNoMatch') : 'Kein passender Artikel mit Bestand gefunden.'}</span>`;
    return;
  }
  box.innerHTML = list.map(it => {
    const active = it.foodId === invSoKey;
    return `<button type="button" onclick="invSoPick('${invEsc(it.foodId)}')"
      class="px-2.5 py-1.5 rounded-xl border text-[11px] max-w-full truncate transition ${active ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200 font-semibold' : 'bg-zinc-900 hover:bg-zinc-800 border-border text-zinc-200'}">${invEsc(it.name)} · ${invFmtGrams(it.currentGrams, it.unit)}</button>`;
  }).join('');
}

function invSoRenderInfo() {
  const el = document.getElementById('invSoInfo');
  if (!el) return;
  const it = invSoKey ? state.inventory[invSoKey] : null;
  if (!it) { el.innerHTML = ''; return; }
  const u = it.unit === 'ml' ? 'ml' : 'g';
  const avg = Number(it.avgPricePer100g) || 0;
  el.innerHTML = `${typeof t === 'function' ? t('inv.soChosen', { name: invEsc(it.name), stock: invFmtStock(it) }) : `Gewählt: <b class="text-white">${invEsc(it.name)}</b> · Bestand <b class="text-cyan-300">${invFmtStock(it)}</b>`}${avg > 0 ? ` · Ø ${invEur(avg)}/100 ${u}` : ''}`;
}

function invSoOnName() {
  const q = (document.getElementById('invSoName')?.value || '').trim();
  if (invSoKey && (!state.inventory[invSoKey] || state.inventory[invSoKey].name !== q)) {
    invSoKey = '';
  }
  invSoRenderResults();
  invSoRenderInfo();
  invSoPreview();
}

function invSoPick(key) {
  const it = state.inventory[key];
  if (!it) return;
  invSoKey = key;
  const inp = document.getElementById('invSoName');
  if (inp) inp.value = it.name;
  const sel = document.getElementById('invSoUnit');
  if (sel) sel.innerHTML = invSoUnitOptions(it, it.unit === 'ml' ? 'ml' : 'g');
  const fSel = document.getElementById('invSoWasteFraction');
  if (fSel && typeof wlClassifySpoilageFraction === 'function') fSel.value = wlClassifySpoilageFraction(it);
  invSoRenderResults();
  invSoRenderInfo();
  invSoPreview();
  document.getElementById('invSoAmount')?.focus();
}

function invSoReadGrams(it) {
  const amount = Math.max(0, invNum(document.getElementById('invSoAmount')?.value, 0));
  const unit = document.getElementById('invSoUnit')?.value || 'g';
  if (unit === 'piece') return amount * (Number(it && it.unitSize) || 1);
  const factor = (unit === 'kg' || unit === 'l') ? 1000 : 1;
  return amount * factor;
}

function invSoAll() {
  const it = invSoKey ? state.inventory[invSoKey] : null;
  const inp = document.getElementById('invSoAmount');
  if (!it || !inp) return;
  const cur = Math.max(0, Number(it.currentGrams) || 0);
  const unit = document.getElementById('invSoUnit')?.value || 'g';
  let val = cur;
  if (unit === 'kg' || unit === 'l') val = invRound(cur / 1000, 3);
  else if (unit === 'piece') val = invRound(cur / Math.max(1e-6, Number(it.unitSize) || 1), 2);
  else val = invRound(cur, 1);
  inp.value = String(val).replace('.', ',');
  invSoPreview();
}

function invSoPreview() {
  const el = document.getElementById('invSoPreview');
  if (!el) return;
  const it = invSoKey ? state.inventory[invSoKey] : null;
  if (!it) { el.textContent = ''; return; }
  const reqG = invSoReadGrams(it);
  if (reqG <= 0) { el.textContent = ''; return; }
  const cur = Math.max(0, Number(it.currentGrams) || 0);
  const g = Math.min(reqG, cur);
  const val = invWasteValue(it, g);
  const rest = Math.max(0, invRound(cur - g, 1));
  const u = it.unit === 'ml' ? 'ml' : 'g';
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const capped = reqG > cur + 0.05 ? _t('inv.soCapped', { stock: invFmtGrams(cur, u) }) : '';
  el.innerHTML = `${_t('inv.soOutPreview', { g: invFmtGrams(g, u) })}${val > 0 ? _t('inv.soValPreview', { val: invEur(val) }) : ''}${_t('inv.soRestPreview', { rest: invFmtGrams(rest, u) })}${capped}`;
}

function invSoSave() {
  invEnsureState();
  let key = invSoKey;
  if (!key || !state.inventory[key]) {
    const name = (document.getElementById('invSoName')?.value || '').trim();
    const m = name ? invFindMatch(name) : null;
    if (m && Number(m.currentGrams) > 0) key = m.foodId;
  }
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const it = key ? state.inventory[key] : null;
  if (!it) { showToast(_t('inv.soPickErr')); return; }
  const cur = Math.max(0, Number(it.currentGrams) || 0);
  if (cur <= 0) { showToast(_t('inv.soNoStockErr')); return; }
  const g = Math.min(invSoReadGrams(it), cur);
  if (g <= 0) { showToast(_t('inv.soQtyErr')); return; }

  const note = (document.getElementById('invSoNote')?.value || '').trim();
  const isConsume = invSoType === 'consume';
  const isShrink = invSoType === 'shrink';
  const reason = isShrink ? _t('inv.soTypeShrink') : (document.getElementById('invSoReason')?.value || _t('inv.soWasteDefault'));
  const kindLabel = isConsume ? _t('inv.soTypeConsume') : (isShrink ? _t('inv.soTypeShrink') : _t('inv.soTypeWaste', { r: reason }));
  const referenceLabel = isConsume
    ? `Abgang (Verbrauch): ${it.name}${note ? ' (' + note + ')' : ''}`
    : (isShrink
      ? `Schwund: ${it.name}${note ? ' (' + note + ')' : ''}`
      : `Verderb: ${it.name} (${reason})`);

  const res = postMaterialDocument({
    movementType: isConsume ? 'GI_CONSUMPTION' : 'INV_ADJUSTMENT',
    referenceId: key,
    referenceLabel,
    ...(isConsume ? {} : { usage: 'WASTE_551' }),
    items: [{ foodId: key, foodName: it.name, unit: it.unit, quantityGrams: -g }],
    strictStock: true,
    save: false
  });
  if (!res.ok) { showToast(_t('inv.soBookFail', { err: res.errors[0] })); return; }
  const line = res.doc && res.doc.lines && res.doc.lines[0];
  const value = line ? Math.abs(Number(line.totalValue) || 0) : invWasteValue(it, g);

  if (isConsume) {
    invMove('out_manual', key, -g, -value, note || _t('inv.soConsumeNote'));
  } else {
    const wasteEntry = {
      id: 'w_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      date: getTodayStr(), key, name: it.name, unit: typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g'),
      grams: invRound(g, 1), value, reason, ...(note ? { note } : {}), createdAt: new Date().toISOString(),
      matDocId: res.doc && res.doc.docId ? String(res.doc.docId) : ''
    };
    const fraction = isShrink ? '' : (document.getElementById('invSoWasteFraction')?.value || '');
    if (typeof wlRecordSpoilage551 === 'function') {
      wlRecordSpoilage551({ item: it, grams: g, value, reason, fraction, wasteEntry, matDoc: res.doc });
    }
    state.invWaste.push(wasteEntry);
  }

  invLastOutDoc = res.doc && res.doc.docId ? { docId: res.doc.docId, name: it.name, kindLabel } : null;
  saveState();
  render();
  showToast(_t('inv.soBookedToast', { name: it.name, g: invFmtGrams(g, it.unit), k: kindLabel, doc: res.doc && res.doc.docId ? ' (' + res.doc.docId + ')' : '' }));
  invOpenStockOutForm({ type: invSoType, keepType: true });
}

function invSsRead() {
  const name = (document.getElementById('invSsName')?.value || '').trim();
  const amount = invNum(document.getElementById('invSsAmount')?.value, 0);
  const unit = document.getElementById('invSsUnit')?.value || 'g';
  const priceRaw = (document.getElementById('invSsPrice')?.value || '').trim();
  const factor = (unit === 'kg' || unit === 'l') ? 1000 : 1;
  return {
    name,
    grams: amount * factor,
    unit: invNormUnit(unit),
    price: priceRaw === '' ? null : Math.max(0, invNum(priceRaw, 0))
  };
}

function invSsPreview() {
  clearTimeout(invSsPriceTimer);
  invSsPriceTimer = setTimeout(invSsAutoPrice, 600);
  const el = document.getElementById('invSsPreview');
  const mEl = document.getElementById('invSsMatch');
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const r = invSsRead();
  const match = r.name ? invFindMatch(r.name) : null;
  if (mEl) {
    mEl.innerHTML = match
      ? _t('inv.ssMatchHit', { name: invEsc(match.name), stock: invFmtGrams(match.currentGrams, match.unit) })
      : (r.name ? _t('inv.ssMatchNew') : '');
  }
  const nonFood = document.getElementById('invSsNonFoodChk')?.checked === true;
  const trackChk = document.getElementById('invSsTrackDiscreteChk');
  const trackBadge = document.getElementById('invSsTrackBadge');
  if (trackChk && !invSsTrackManual) {
    if (match && match.pieceCountManualOverride === true) {
      trackChk.checked = !!match.trackDiscreteUnits;
      if (trackBadge) { trackBadge.className = 'text-[10px] text-zinc-500'; trackBadge.textContent = _t('inv.ssTrackFromMaster'); }
    } else if (typeof resolvePieceTracking === 'function') {
      const pt = resolvePieceTracking({
        item: { name: r.name, unit: r.unit, nonFood, defaultPackSize: invSsPackGrams || 0 },
        invItem: match
      });
      trackChk.checked = !!pt.track;
      if (trackBadge) {
        if (pt.track) {
          trackBadge.className = 'px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px]';
          trackBadge.textContent = _t('inv.ssTrackAuto');
        } else {
          trackBadge.className = 'text-[10px]';
          trackBadge.textContent = '';
        }
      }
    }
  }
  const uwRes = typeof uwResolveUnitWeight === 'function'
    ? uwResolveUnitWeight({ invItem: match, name: r.name, unit: r.unit })
    : null;
  const effUnitW = invHasUnits(match)
    ? Number(match.unit_weight_g || match.unitSize)
    : (uwRes && uwRes.eligible ? uwRes.unit_weight_g : 0);
  const effLabel = invHasUnits(match) ? invUnitLabel(match, 2) : _t('inv.ssPiece');
  const uEl = document.getElementById('invSsUnits');
  if (uEl) {
    uEl.innerHTML = effUnitW > 0 ? `
      <div class="flex items-center gap-2 mt-1">
        <span class="text-[10px] text-zinc-500">${invEsc(effLabel)}:</span>
        <button type="button" onclick="invSsStepUnits(-1)" class="w-8 h-8 rounded-lg bg-zinc-900 border border-border text-white">−</button>
        <b class="text-sm text-white min-w-[2rem] text-center">${r.grams > 0 ? Math.round((r.grams / effUnitW) * 10) / 10 : 0}</b>
        <button type="button" onclick="invSsStepUnits(1)" class="w-8 h-8 rounded-lg bg-zinc-900 border border-border text-white">+</button>
        <span class="text-[10px] text-zinc-500">à ${invFmtGrams(effUnitW, match ? match.unit : r.unit)}</span>
      </div>` : '';
  }
  if (!el) return;
  if (r.grams <= 0) { el.textContent = ''; return; }
  const avg = match ? Number(match.avgPricePer100g) || 0 : 0;
  const value = r.price !== null ? r.price : (r.grams / 100) * avg;
  const hint = r.price !== null ? '' : (avg > 0 ? _t('inv.ssHintAvg') : _t('inv.ssHintNoPrice'));
  const pieceConv = effUnitW > 0 && typeof uwGramsToPieces === 'function'
    ? uwGramsToPieces(r.grams, effUnitW, { mode: 'stock' })
    : null;
  const pieceHint = pieceConv ? ` (${pieceConv.approx ? '~' : ''}${uwFmtPieces(pieceConv.pieces)} Stk)` : '';
  el.textContent = _t('inv.ssInPreview', { g: invFmtGrams(r.grams, r.unit), p: pieceHint, val: invEur(value), h: hint });
}

// Stück-Stepper: rechnet Stückzahl * Inhalt in die Basiseinheit um und trägt sie in Menge/Einheit ein
function invSsStepUnits(dir) {
  const r = invSsRead();
  const m = r.name ? invFindMatch(r.name) : null;
  const nonFood = document.getElementById('invSsNonFoodChk')?.checked === true;
  const trackChk = document.getElementById('invSsTrackDiscreteChk');
  const trackBadge = document.getElementById('invSsTrackBadge');
  if (trackChk && !invSsTrackManual) {
    if (match && match.pieceCountManualOverride === true) {
      trackChk.checked = !!match.trackDiscreteUnits;
      if (trackBadge) { trackBadge.className = 'text-[10px] text-zinc-500'; trackBadge.textContent = 'Aus Artikelstamm (Manuell)'; }
    } else if (typeof resolvePieceTracking === 'function') {
      const pt = resolvePieceTracking({
        item: { name: r.name, unit: r.unit, nonFood, defaultPackSize: invSsPackGrams || 0 },
        invItem: match
      });
      trackChk.checked = !!pt.track;
      if (trackBadge) {
        if (pt.track) {
          trackBadge.className = 'px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px]';
          trackBadge.textContent = 'Automatisch aktiv';
        } else {
          trackBadge.className = 'text-[10px]';
          trackBadge.textContent = '';
        }
      }
    }
  }
  const uwRes = typeof uwResolveUnitWeight === 'function'
    ? uwResolveUnitWeight({ invItem: m, name: r.name, unit: r.unit })
    : null;
  const effUnitW = invHasUnits(m)
    ? Number(m.unit_weight_g || m.unitSize)
    : (uwRes && uwRes.eligible ? uwRes.unit_weight_g : 0);
  if (!(effUnitW > 0)) return;
  const count = Math.max(0, Math.round(r.grams / effUnitW) + dir);
  const amt = document.getElementById('invSsAmount');
  const unit = document.getElementById('invSsUnit');
  const baseUnit = m && m.unit === 'ml' ? 'ml' : 'g';
  if (unit) unit.value = baseUnit;
  if (amt) amt.value = count > 0 ? String(Math.round(count * effUnitW * 10) / 10) : '';
  invSsPreview();
}

function invSsNonFoodChanged() {
  const nf = document.getElementById('invSsNonFoodChk')?.checked === true;
  document.getElementById('invSsNutrTopScan')?.classList.toggle('hidden', nf);
  document.getElementById('invSsNutrBox')?.classList.toggle('hidden', nf);
  if (nf) { const box = document.getElementById('invSsResults'); if (box) box.innerHTML = ''; }
}

function invSsOnName() {
  invSsEan = ''; // Name geändert: Barcode-Bezug entfällt
  invSsPreview();
  clearTimeout(invSsTimer);
  const q = (document.getElementById('invSsName')?.value || '').trim();
  const box = document.getElementById('invSsResults');
  if (!box) return;
  if (q.length < 2 || document.getElementById('invSsNonFoodChk')?.checked) { box.innerHTML = ''; return; }
  invSsTimer = setTimeout(async () => {
    if (invSsAbort) { try { invSsAbort.abort(); } catch (e) {} }
    invSsAbort = new AbortController();
    box.innerHTML = `<span class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('inv.ssSearching') : 'Suche …'}</span>`;
    try {
      const items = await searchFoodsLive(q, invSsAbort.signal);
      if ((document.getElementById('invSsName')?.value || '').trim() !== q) return;
      invSsResults = (items || []).slice(0, 8);
      box.innerHTML = invSsResults.length
        ? invSsResults.map((it, i) => `<button type="button" onclick="invSsPick(${i})" class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] text-zinc-200 max-w-full truncate">${invEsc(it.name)}</button>`).join('')
        : `<span class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('inv.ssNoHits') : 'Keine Treffer – eigener Name wird übernommen.'}</span>`;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      box.innerHTML = '';
    }
  }, 350);
}

function invSsPick(i) {
  const it = invSsResults[i];
  if (!it) return;
  const inp = document.getElementById('invSsName');
  if (inp) inp.value = it.name;
  if (it.kcal100 > 0) {
    [['invSsKcal', it.kcal100], ['invSsP', it.p100], ['invSsC', it.c100], ['invSsF', it.f100]].forEach(([id, v]) => {
      const f = document.getElementById(id);
      if (f) f.value = String(v || 0).replace('.', ',');
    });
    invSsNutrSrc = `${it.source || 'Datenbank'}: ${it.name}`;
    const d = document.getElementById('invSsKcal')?.closest('details');
    if (d) d.open = true;
  }
  const box = document.getElementById('invSsResults');
  if (box) box.innerHTML = '';
  invSsPreview();
  document.getElementById('invSsAmount')?.focus();
}

function invSsSave() {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const r = invSsRead();
  if (!r.name) { showToast(_t('inv.ssItemReq')); return; }
  if (r.grams <= 0) { showToast(_t('inv.soQtyErr')); return; }
  invEnsureState();
  let nonFood = document.getElementById('invSsNonFoodChk')?.checked === true;
  let match = invFindMatch(r.name);
  // Non-Food nie auf ein Lebensmittel mit ähnlichem Namen buchen („Milde Seife Avocado“ ≠ „Avocado“)
  if (nonFood && match && !match.nonFood && match.foodId !== invSlug(r.name)) match = null;
  if (match && match.nonFood) nonFood = true;
  const key = match ? match.foodId : invSlug(r.name);
  const avg = match ? Number(match.avgPricePer100g) || 0 : 0;
  const value = r.price !== null ? r.price : (r.grams / 100) * avg;
  const isNew = !match || !(Number(match.currentGrams) > 0);
  const res = postMaterialDocument({
    movementType: 'INV_ADJUSTMENT',
    referenceId: key,
    referenceLabel: _t('inv.ssInLabel', { name: match ? match.name : r.name }),
    items: [{ foodId: key, foodName: match ? match.name : r.name, unit: match ? match.unit : r.unit, quantityGrams: r.grams, totalValue: value }],
    save: false
  });
  if (!res.ok) { showToast(_t('inv.ssBookFail', { err: res.errors[0] })); return; }
  const it = state.inventory[key];
  if (nonFood) {
    it.nonFood = true;
    if (!it.category) it.category = _t('inv.ssHouseholdCat');
    if (it.nutr && (it.nutr.est || it.nutr.auto)) delete it.nutr;
  }
  const trackChkEl = document.getElementById('invSsTrackDiscreteChk');
  if (invSsTrackManual && trackChkEl) {
    it.trackDiscreteUnits = !!trackChkEl.checked;
    it.pieceCountManualOverride = true;
    delete it.pieceCountAuto;
  } else if (it.pieceCountManualOverride !== true) {
    if (typeof invApplyAutoPieceTracking === 'function') invApplyAutoPieceTracking(it);
    else if (typeof shouldTrackPieceCount === 'function') {
      const tr = shouldTrackPieceCount({ item: it, invItem: it });
      if (tr) { it.trackDiscreteUnits = true; it.pieceCountAuto = true; }
      else { delete it.trackDiscreteUnits; delete it.pieceCountAuto; }
    }
  }
  if (isNew) it.valueEst = invSsPriceAuto === true; // gemischte Bestände behalten ihr bisheriges Flag
  invMove('in_manual', key, r.grams, value, invSsPriceAuto ? _t('inv.ssEstPriceNote') : '');
  const nv = id => Math.max(0, invNum(document.getElementById(id)?.value, 0));
  const kcal = nv('invSsKcal'), np = nv('invSsP'), nc = nv('invSsC'), nf = nv('invSsF');
  if (!nonFood && (kcal > 0 || np > 0 || nc > 0 || nf > 0)) {
    it.nutr = { kcal100: kcal || Math.round(np * 4 + nc * 4 + nf * 9), p100: np, c100: nc, f100: nf, src: invSsNutrSrc || 'manuell', auto: invSsNutrAuto === true };
    // exakte Werte (Nährwerttabelle, Barcode, Datenbanktreffer, manuell; nicht die KI-Schätzung aus dem Foto) verfeinern ähnliche Artikel
    if (invSsNutrAuto !== true) invRefineNutrition(it.name, it.nutr, invSsNutrSrc || 'manuell', key);
  }
  if (typeof resolveOrCreateMaterial === 'function') {
    try {
      const mat = resolveOrCreateMaterial({ name: it.name, barcode: invSsEan, unit: it.unit, invKey: key, per100: it.nutr || null });
      if (mat && nonFood && !mat.nonFood) { mat.nonFood = true; mat.updatedAt = new Date().toISOString(); }
    } catch (e) {}
  }
  invLastBookedDoc = res.doc && res.doc.docId ? { docId: res.doc.docId, name: it.name, grams: r.grams, unit: it.unit } : null;
  saveState();
  render();
  if (!nonFood && !it.nutr) setTimeout(() => { try { invFillMissingNutrition(); } catch (e) {} }, 250);
  showToast(_t('inv.ssBookedToast', { name: it.name, g: invFmtGrams(r.grams, it.unit), doc: res.doc && res.doc.docId ? ' (' + res.doc.docId + ')' : '' }));
  invOpenStockAddForm();
}

// =====================================================================
// Foto + Bon kombiniert: KI-Mahlzeitenfoto (Nährwerte) mit Preis/Bon als Direktverzehr verbuchen
// Zustand lebt nur, solange die KI-Foto-Analyse offen ist (Reset beim Öffnen des Modals).
// =====================================================================
let aiDirect = null; // { price, store, date, total, items:[{name, totalPrice, consumptionType}], sel, busy, error }

function invAiDirectReset() { aiDirect = null; }

function invAiDirectEnsure() {
  if (!aiDirect) aiDirect = { price: 0, free: invConsumptionMode() === 'COMPANY', store: '', date: '', total: 0, items: [], sel: 0, busy: false, error: '' };
  return aiDirect;
}

function invAiDirectSet(field, value) {
  const d = invAiDirectEnsure();
  if (field === 'price') d.price = Math.max(0, invRound(invNum(value, 0), 2));
  else if (field === 'store') d.store = String(value || '').trim();
  else if (field === 'free') d.free = value === true || value === 'true';
  else if (field === 'sel') {
    d.sel = Math.max(0, Math.min(d.items.length - 1, parseInt(value, 10) || 0));
    if (d.items[d.sel]) d.price = Math.max(0, invRound(Number(d.items[d.sel].totalPrice) || 0, 2));
  }
  if (typeof renderAiMealPreview === 'function') renderAiMealPreview();
}

// Wird in der Foto-Vorschau von app.js eingebunden (leer, wenn das Modul aus ist)
function invAiDirectHtml() {
  if (!invEnabled()) return '';
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const d = invAiDirectEnsure();
  const inp = 'width:100%;box-sizing:border-box;background:#151c24;color:#fff;border:1px solid #334155;border-radius:8px;padding:6px 8px;font-size:0.82rem;';
  const sel = d.items.length > 1 ? `
    <label style="display:block;margin-top:6px;font-size:0.72rem;color:#94a3b8;">${_t('inv.aiDirPos')}
      <select onchange="invAiDirectSet('sel', this.value)" style="${inp}margin-top:2px;">
        ${d.items.map((it, i) => `<option value="${i}" ${i === d.sel ? 'selected' : ''}>${invEsc(it.name)} · ${invEur(it.totalPrice)}</option>`).join('')}
      </select>
    </label>` : '';
  return `
    <div style="margin-top:12px;border:1px solid rgba(251,146,60,0.35);background:rgba(251,146,60,0.07);border-radius:10px;padding:10px;">
      <div style="font-size:0.82rem;font-weight:700;color:#7dd3fc;">${_t('inv.aiDirTitle')}</div>
      <div style="font-size:0.72rem;color:#94a3b8;margin:2px 0 8px;">${_t('inv.aiDirSub')}</div>
      <label style="display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:0.8rem;font-weight:600;color:#7dd3fc;cursor:pointer;">
        <input type="checkbox" ${d.free ? 'checked' : ''} onchange="invAiDirectSet('free', this.checked)" style="width:16px;height:16px;">
        ${_t('inv.aiDirFree')}
      </label>
      <div style="display:flex;gap:6px;${d.free ? 'opacity:.45;' : ''}">
        <label style="flex:1;font-size:0.72rem;color:#94a3b8;">${_t('inv.aiDirPrice')}
          <input type="text" inputmode="decimal" ${d.free ? 'disabled' : ''} value="${d.price || ''}" placeholder="${invEsc(_t('inv.aiDirPricePh'))}" onchange="invAiDirectSet('price', this.value)" style="${inp}margin-top:2px;">
        </label>
        <label style="flex:1;font-size:0.72rem;color:#94a3b8;">${_t('inv.aiDirStore')}
          <input type="text" value="${invEsc(d.store)}" placeholder="${invEsc(_t('inv.aiDirStorePh'))}" onchange="invAiDirectSet('store', this.value)" style="${inp}margin-top:2px;">
        </label>
      </div>
      ${sel}
      <div style="margin-top:8px;font-size:0.72rem;color:#94a3b8;">${d.busy ? _t('inv.aiDirBusy') : (d.items.length ? _t('inv.aiDirRescan') : _t('inv.aiDirScan'))}</div>
      ${typeof emberCaptureRenderBar === 'function' ? emberCaptureRenderBar({
        key: 'inv_ai_direct_receipt',
        allowPdf: true,
        compact: true,
        disabled: !!d.busy,
        className: 'mt-1',
        ariaLabel: _t('inv.aiDirAria'),
        onFiles: (files, ev) => invAiDirectScanReceipt(ev)
      }) : `<div style="display:flex;gap:6px;margin-top:4px;${d.busy ? 'opacity:.6;pointer-events:none;' : ''}">
        <label style="display:flex;flex:1;align-items:center;justify-content:center;gap:6px;background:#1c2530;color:#fff;border:1px dashed #475569;border-radius:8px;padding:8px;cursor:pointer;font-weight:600;font-size:0.8rem;">${uiIcon('camera', 'w-4 h-4')}<span>${_t('inv.aiDirCamera')}</span>
          <input type="file" accept="image/*" capture="environment" onchange="invAiDirectScanReceipt(event)" style="display:none;">
        </label>
        <label style="display:flex;flex:1;align-items:center;justify-content:center;gap:6px;background:#1c2530;color:#fff;border:1px dashed #475569;border-radius:8px;padding:8px;cursor:pointer;font-weight:600;font-size:0.8rem;">${uiIcon('file', 'w-4 h-4')}<span>${_t('inv.aiDirFile')}</span>
          <input type="file" accept="${INV_RECEIPT_ACCEPT}" onchange="invAiDirectScanReceipt(event)" style="display:none;">
        </label>
      </div>`}
      ${d.items.length ? `<div style="margin-top:4px;font-size:0.72rem;color:#94a3b8;">${_t('inv.aiDirSumHint', { t: invEur(d.total) })}</div>` : ''}
      ${d.error ? `<div style="margin-top:4px;font-size:0.74rem;color:#f87171;">${invEsc(d.error)}</div>` : ''}
    </div>`;
}

async function invAiDirectScanReceipt(ev) {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const file = ev && ev.target && ev.target.files && ev.target.files[0];
  if (ev && ev.target) ev.target.value = '';
  if (!file) return;
  const d = invAiDirectEnsure();
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    d.error = _t('inv.aiDirOffline');
    renderAiMealPreview();
    return;
  }
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) { d.error = _t('inv.aiDirNoKey'); renderAiMealPreview(); return; }
  d.busy = true; d.error = '';
  renderAiMealPreview();
  try {
    const img = await invPrepareReceiptFile(file);
    const data = await invCallGeminiReceipt(apiKey, img.base64, img.mimeType, null);
    const items = (Array.isArray(data.items) ? data.items : []).map(r => ({
      name: String(r.normalizedName || r.rawName || 'Position').trim(),
      totalPrice: invRound(invNum(r.totalPrice, 0), 2),
      consumptionType: invConsType(r)
    })).filter(it => it.totalPrice > 0);
    if (!items.length) throw new Error(_t('inv.aiDirNoItems'));
    // Vorauswahl: teuerste Direktverzehr-Position, sonst teuerste Lebensmittelposition, sonst erste
    const best = (pred) => items.reduce((b, it, i) => (pred(it) && (b < 0 || it.totalPrice > items[b].totalPrice) ? i : b), -1);
    let sel = best(it => it.consumptionType === 'DIRECT_FOOD');
    if (sel < 0) sel = best(it => it.consumptionType !== 'NON_FOOD');
    if (sel < 0) sel = 0;
    d.items = items;
    d.sel = sel;
    d.price = items[sel].totalPrice;
    d.store = String(data.store || '').trim() || d.store;
    d.date = /^\d{4}-\d{2}-\d{2}$/.test(String(data.date || '')) ? data.date : '';
    d.total = invRound(invNum(data.totalAmount, 0), 2) || invRound(items.reduce((s, it) => s + it.totalPrice, 0), 2);
  } catch (err) {
    d.error = _t('inv.aiDirReadErr', { err: err && err.message ? err.message : 'Error' });
  } finally {
    d.busy = false;
    renderAiMealPreview();
  }
}

// true, wenn für die Foto-Mahlzeit ein Direktverzehr-Beleg gebucht werden soll
function invAiDirectActive() {
  return invEnabled() && !!aiDirect && (!!aiDirect.free || Number(aiDirect.price) > 0);
}

// Legt Einkaufsbeleg + Direktverzehr-Materialbeleg an. Rückgabe: Einkaufs-ID. Speichern übernimmt der Aufrufer.
function invAiDirectPost({ name, logDate, grams, kcal, p, c, f }) {
  invEnsureState();
  const d = invAiDirectEnsure();
  const directKey = invEnsureDirectItem({ name, unit: 'g', grams, kcal, p, c, f, est: true });
  const date = d.date || logDate || getTodayStr();
  const free = !!d.free; // Firma zahlt: Beleg mit Menge/kcal, aber 0 € Wert
  const store = d.store || (free ? 'Firma zahlt' : 'Direktverzehr');
  const price = free ? 0 : invRound(Number(d.price) || 0, 2);
  const purId = 'pur_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
  const item = {
    rawName: name, name, normalizedName: name, consumptionType: 'DIRECT_FOOD', isFood: false, logToDailyToday: true,
    quantity: 1, unit: 'g', packSizeGrams: Math.round(Number(grams) || 0), totalPrice: price, category: 'Sonstiges', directKey
  };
  const dcDoc = invPostDoc({
    movementType: 'DIRECT_CONSUMPTION',
    postingDate: date,
    referenceId: purId,
    referenceLabel: `Direktverzehr: ${store} ${date}`,
    items: [{ foodId: directKey, foodName: name, unit: 'g', quantityGrams: Number(grams) || 0, totalValue: price, kcal: Number(kcal) || 0, ...(free ? { free: true } : {}) }],
    save: false
  });
  const split = invSplitTotals([item], free ? 0 : (d.total > 0 ? d.total : price));
  state.purchases.push({
    id: purId,
    materialDocIds: dcDoc ? [dcDoc.docId] : [],
    ...(free ? { free: true } : {}),
    date, store,
    totalAmount: split.totalAmount,
    foodAmount: invRound(split.stockFood + split.directFood, 2),
    splitTotals: split,
    items: [item],
    createdAt: new Date().toISOString()
  });
  return purId;
}
