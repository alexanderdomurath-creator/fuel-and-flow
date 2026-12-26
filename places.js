// === STANDORTE & REISEN (Read-only Zeitachse, Top-Orte, Filter & CO₂e-Querverweis) ===
// Nutzt bestehende Strukturen: state.timelineVisits, state.placeLabels, state.mobilityCo2
// sowie vorhandene Sync-/Import-Helfer (syncTimelineVisits*, importGoogleTimelineJson).
// Rendert niemals tausende Rohpunkte auf einmal (Aggregation + Paginierung).

const placesViewState = {
  subView: 'timeline', // 'timeline' | 'top'
  year: 'all',         // 'all' | 'YYYY'
  fromDate: '',        // 'YYYY-MM-DD'
  toDate: '',          // 'YYYY-MM-DD'
  category: 'all',     // 'all' | 'home' | 'work' | 'trip'
  query: '',
  limit: 25,
  showFilters: false,
  syncStatus: '',
  syncBusy: false,
  importNotice: '',
  topLimit: 20,
  resolvingRowIds: {}, // { [rowId]: true } – blockiert keine anderen Zeilen
  pendingResolves: {}, // { [rowId]: { rowId, placeKey, suggestion, source, durationMs, candidates? } }
  rowErrors: {},       // { [rowId]: { rowId, message, kind } }
  dayBatch: {},        // { [date]: { running, done, total, ok, failed, skipped, notice } }
  batch: {
    running: false,
    abort: false,
    done: 0,
    total: 0,
    errors: 0,
    notice: '',
    candidates: [],
    results: [] // [{ key, rawLabel, suggestion, source, count, checked }]
  }
};

const PLACES_GEO_TIMEOUT_MS = 3000;
const PLACES_LLM_TIMEOUT_MS = 8000;
const PLACES_BATCH_CONCURRENCY = 4;
const PLACES_DAY_CONCURRENCY = 2;
const PLACES_LLM_BATCH_SIZE = 8;
const PLACES_SAVE_DEBOUNCE_MS = 900;
let placesWorkingGeminiModel = '';
const placesDeadGeminiModels = new Set();
let placesSaveTimer = null;

function placesScheduleSave(immediate = false) {
  if (typeof saveState !== 'function') return;
  if (placesSaveTimer) {
    clearTimeout(placesSaveTimer);
    placesSaveTimer = null;
  }
  if (immediate) {
    saveState();
    return;
  }
  placesSaveTimer = setTimeout(() => {
    placesSaveTimer = null;
    try { saveState(); } catch (e) {}
  }, PLACES_SAVE_DEBOUNCE_MS);
}

async function placesFetchWithTimeout(url, opts, timeoutMs) {
  if (typeof AbortController === 'undefined') {
    return fetch(url, opts);
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...(opts || {}), signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function placesFetchNominatimFast(lat, lng, timeoutMs = PLACES_GEO_TIMEOUT_MS) {
  const lang = typeof getLang === 'function' && getLang() === 'en' ? 'en' : 'de';
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1&accept-language=${lang}`;
  const res = await placesFetchWithTimeout(url, { headers: { 'Accept': 'application/json' } }, timeoutMs);
  if (res.status === 429) {
    const err = new Error('RATE_LIMIT');
    err.status = 429;
    throw err;
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const addr = (data && data.address && typeof data.address === 'object') ? data.address : {};
  const city = addr.city || addr.town || addr.village || addr.municipality || addr.suburb || addr.county || '';
  const road = addr.road || addr.pedestrian || addr.footway || addr.path || '';
  const house = addr.house_number ? ` ${addr.house_number}` : '';
  const poi = String(data && data.name ? data.name : '').trim();
  if (poi && poi !== road && !/^\d+[a-zA-Z]?$/.test(poi)) {
    return city ? `${poi} (${city})` : poi;
  }
  if (road) return city ? `${road}${house}, ${city}` : `${road}${house}`;
  if (data && data.display_name) {
    return String(data.display_name).split(',').slice(0, 2).map(s => s.trim()).filter(Boolean).join(', ');
  }
  return '';
}

function placesGetOrderedGeminiModels() {
  const raw = (typeof GEMINI_MODELS_TO_TRY !== 'undefined' && Array.isArray(GEMINI_MODELS_TO_TRY) && GEMINI_MODELS_TO_TRY.length)
    ? GEMINI_MODELS_TO_TRY
    : ['gemini-2.5-flash'];
  const list = raw.filter(m => !placesDeadGeminiModels.has(m));
  if (placesWorkingGeminiModel && !placesDeadGeminiModels.has(placesWorkingGeminiModel)) {
    return [placesWorkingGeminiModel, ...list.filter(m => m !== placesWorkingGeminiModel)];
  }
  return list.length ? list : ['gemini-2.5-flash'];
}

const PLACES_RESOLVE_CACHE_KEY = 'ff_places_resolve_cache_v1';
const PLACES_RESOLVE_CACHE_MAX = 200;
let placesResolveMemCache = null;

function placesLoadResolveCache() {
  if (placesResolveMemCache) return placesResolveMemCache;
  let loaded = {};
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(PLACES_RESOLVE_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) loaded = parsed;
      }
    }
  } catch (e) {}
  placesResolveMemCache = loaded;
  return loaded;
}

function placesSaveResolveCache(cache) {
  const keys = Object.keys(cache || {});
  if (keys.length > PLACES_RESOLVE_CACHE_MAX) {
    keys
      .sort((a, b) => String(cache[a]?.at || '').localeCompare(String(cache[b]?.at || '')))
      .slice(0, keys.length - PLACES_RESOLVE_CACHE_MAX)
      .forEach(k => delete cache[k]);
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PLACES_RESOLVE_CACHE_KEY, JSON.stringify(cache));
    }
  } catch (e) {}
}

function placesCoordClusterKey(v) {
  if (!v || v.lat == null || v.lng == null) return '';
  const lat = Number(v.lat);
  const lng = Number(v.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
  return `coord:${lat.toFixed(4)},${lng.toFixed(4)}`;
}

function placesCacheGet(placeKey, v) {
  const cache = placesLoadResolveCache();
  if (placeKey && cache[placeKey] && cache[placeKey].name) return cache[placeKey];
  const ck = placesCoordClusterKey(v);
  if (ck && cache[ck] && cache[ck].name) return cache[ck];
  return null;
}

function placesCacheSet(placeKey, v, name, source) {
  if (!name) return;
  const cache = placesLoadResolveCache();
  const entry = { name: String(name).trim(), source: source || 'KI', at: new Date().toISOString() };
  if (placeKey) cache[placeKey] = entry;
  const ck = placesCoordClusterKey(v);
  if (ck) cache[ck] = entry;
  placesSaveResolveCache(cache);
}

// Erkennt kryptische Ortsnamen/IDs/Koordinaten/Plus-Codes, blockiert aber keine validen Adressen.
function placesIsCrypticLabel(label, v) {
  const s = String(label || '').trim();
  if (!s) return true;
  if (/^(unbekannter ort|gesuchte adresse|ort)$/i.test(s)) return true;
  if (/^ort\s*\([^)]{3,}\)$/i.test(s)) return true;
  // Reiner Koordinaten-String (z. B. "52.5200, 13.4050")
  if (/^-?\d{1,3}\.\d{2,}\s*,\s*-?\d{1,3}\.\d{2,}$/.test(s)) return true;
  // Google Place ID (z. B. "ChIJ...")
  if (/^ChIJ[A-Za-z0-9_-]{10,}$/.test(s)) return true;
  // Plus-Code (z. B. "9F4M+2X" oder "9F4M+2X Berlin")
  if (/^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}(?:\s|$)/i.test(s)) return true;
  // Langer Hash / Token ohne Leerzeichen
  if (!/\s/.test(s) && s.length >= 16 && /^[A-Za-z0-9_-]+$/.test(s)) return true;
  // Alphanumerische Stations-/POI-/Ladesäulen-IDs (z. B. "DEALLEGO000181 (Berlin)")
  const baseToken = s.replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (baseToken.length >= 10 && /^[A-Z0-9*_-]+$/.test(baseToken) && /[A-Z]{2,}/.test(baseToken) && /\d{3,}/.test(baseToken)) {
    return true;
  }
  if (v && v.placeId && s === String(v.placeId).trim()) return true;
  return false;
}

// Extrahiert ein eventuelles Kürzel aus "Ort (IqD-MM)" oder aus v.placeId
function placesExtractShortCode(label, v) {
  const s = String(label || '').trim();
  const m = s.match(/^ort\s*\(([^)]{3,})\)$/i);
  if (m && m[1]) return m[1].trim();
  if (v && v.placeId) return String(v.placeId).trim().slice(-6);
  return '';
}

function placesHaversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2))
    * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Lokaler Fuzzy-/Alias-/Suffix-/Koordinaten-Lookup vor externen API-Aufrufen.
// Gibt { name, source, matchType } oder null zurück.
function placesFindLocalMatch(placeKey, rawLabel, v, opts = {}) {
  const labels = opts.placeLabels || ((typeof state !== 'undefined' && state && state.placeLabels && typeof state.placeLabels === 'object') ? state.placeLabels : {});
  const cache = opts.cache || placesLoadResolveCache();
  const shortCode = placesExtractShortCode(rawLabel, v);
  const fullPid = v && v.placeId ? String(v.placeId).trim() : '';
  const hasCoords = v && v.lat != null && v.lng != null && Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lng));
  const lat = hasCoords ? Number(v.lat) : null;
  const lng = hasCoords ? Number(v.lng) : null;

  // 1) Exakter Treffer in placeLabels
  if (placeKey && labels[placeKey] && labels[placeKey].name && !placesIsCrypticLabel(labels[placeKey].name)) {
    return { name: String(labels[placeKey].name).trim(), source: typeof t === 'function' ? t('pl.srcLocal') : 'Lokal', matchType: 'exact' };
  }

  // 2) Suffix-/Alias-Match über placeId oder "Ort (IqD-MM)" in placeLabels
  const needles = [];
  if (fullPid) needles.push(fullPid.toLowerCase());
  if (shortCode && shortCode.length >= 4) needles.push(shortCode.toLowerCase());
  if (needles.length) {
    const labelKeys = Object.keys(labels || {});
    for (let i = 0; i < labelKeys.length; i++) {
      const k = labelKeys[i];
      const entry = labels[k];
      if (!entry || !entry.name || placesIsCrypticLabel(entry.name)) continue;
      const kLow = String(k).toLowerCase();
      const aliasList = Array.isArray(entry.aliases) ? entry.aliases.map(a => String(a || '').toLowerCase()) : [];
      const matched = needles.some(n => kLow === n || (n.length >= 5 && kLow.endsWith(n)) || aliasList.includes(n));
      if (matched) {
        return { name: String(entry.name).trim(), source: typeof t === 'function' ? t('pl.srcAlias') : 'Alias', matchType: 'alias' };
      }
    }
  }

  // 3) Koordinaten-Nachbarschaft in placeLabels (z. B. Key "52.62401,10.08202", <= 50 m)
  if (hasCoords) {
    let best = null;
    const labelKeys = Object.keys(labels || {});
    for (let i = 0; i < labelKeys.length; i++) {
      const k = labelKeys[i];
      const entry = labels[k];
      if (!entry || !entry.name || placesIsCrypticLabel(entry.name)) continue;
      const m = String(k).match(/^(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/);
      if (!m) continue;
      const d = placesHaversineMeters(lat, lng, Number(m[1]), Number(m[2]));
      if (d <= 50 && (!best || d < best.dist)) {
        best = { name: String(entry.name).trim(), dist: d };
      }
    }
    if (best) {
      return { name: best.name, source: typeof t === 'function' ? t('pl.srcNear', { m: Math.round(best.dist) }) : `Nähe (${Math.round(best.dist)} m)`, matchType: 'coord_near' };
    }
  }

  // 4) Cache-Treffer (exakt oder Koordinaten-Cluster)
  if (cache && typeof cache === 'object') {
    const exact = (placeKey && cache[placeKey] && cache[placeKey].name) ? cache[placeKey] : null;
    if (exact && !placesIsCrypticLabel(exact.name) && exact.name !== rawLabel) {
      return { name: String(exact.name).trim(), source: typeof t === 'function' ? t('pl.srcCache', { src: exact.source || 'Cache' }) : `${exact.source || 'Cache'} · Cache`, matchType: 'cache' };
    }
    const ck = placesCoordClusterKey(v);
    const ckHit = (ck && cache[ck] && cache[ck].name) ? cache[ck] : null;
    if (ckHit && !placesIsCrypticLabel(ckHit.name) && ckHit.name !== rawLabel) {
      return { name: String(ckHit.name).trim(), source: typeof t === 'function' ? t('pl.srcCache', { src: ckHit.source || 'Cache' }) : `${ckHit.source || 'Cache'} · Cache`, matchType: 'cache_coord' };
    }
    if (shortCode && shortCode.length >= 5) {
      const scLow = shortCode.toLowerCase();
      const cacheKeys = Object.keys(cache);
      for (let i = 0; i < cacheKeys.length; i++) {
        const k = cacheKeys[i];
        const entry = cache[k];
        if (!entry || !entry.name || placesIsCrypticLabel(entry.name)) continue;
        if (String(k).toLowerCase().endsWith(scLow)) {
          return { name: String(entry.name).trim(), source: typeof t === 'function' ? t('pl.srcSuffix', { src: entry.source || 'Cache' }) : `${entry.source || 'Cache'} · Suffix`, matchType: 'cache_suffix' };
        }
      }
    }
  }

  return null;
}

// Bildet kompakten Nachbar-Kontext aus den zeitlich direkt angrenzenden Einträgen desselben Tages
function placesBuildNeighborContext(list, idx, maxEachSide = 2) {
  if (!Array.isArray(list) || list.length <= 1) return '';
  const neighbors = [];
  const startIdx = Math.max(0, idx - maxEachSide);
  const endIdx = Math.min(list.length - 1, idx + maxEachSide);
  for (let j = startIdx; j <= endIdx; j++) {
    if (j === idx) continue;
    const n = list[j];
    if (!n || typeof n !== 'object') continue;
    const name = placesGetDisplayName(n);
    const time = (n.start || n.end) ? `${n.start || '??:??'}–${n.end || '??:??'}` : '';
    const coords = (n.lat != null && n.lng != null && Number.isFinite(Number(n.lat)) && Number.isFinite(Number(n.lng)))
      ? `(${Number(n.lat).toFixed(4)}, ${Number(n.lng).toFixed(4)})`
      : '';
    if (!name && !coords) continue;
    const label = placesIsCrypticLabel(name, n) ? (coords ? `unbekannter Ort ${coords}` : name) : name;
    const dir = j < idx ? 'vorher' : 'danach';
    neighbors.push([dir, time, label, (!placesIsCrypticLabel(name, n) && coords) ? coords : ''].filter(Boolean).join(' '));
  }
  return neighbors.join(' | ');
}

// Parst eine Gemini-Antwort robust in { ok, name, candidates, kind, message }.
function placesParseGeminiPlaceResponse(rawText) {
  const txt = String(rawText || '').trim();
  if (!txt) {
    return { ok: false, name: '', candidates: [], kind: 'no_match', message: typeof t === 'function' ? t('pl.aiEmptyResp') : 'KI lieferte eine leere Antwort.' };
  }
  const cleanedJson = txt.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  if (cleanedJson.startsWith('{')) {
    try {
      const obj = JSON.parse(cleanedJson);
      const status = String(obj.status || '').toLowerCase();
      const name = String(obj.name || obj.place || obj.address || '').trim();
      const rawCands = Array.isArray(obj.candidates) ? obj.candidates : [];
      const candidates = rawCands
        .map(c => String(typeof c === 'object' && c ? (c.name || c.label || '') : c).trim())
        .filter(c => c.length >= 2 && c.length <= 120 && !placesIsCrypticLabel(c))
        .filter((c, i, arr) => arr.indexOf(c) === i)
        .slice(0, 4);

      if (status === 'none' || status === 'unknown' || status === 'no_match') {
        return {
          ok: false,
          name: '',
          candidates,
          kind: candidates.length ? 'ambiguous' : 'no_match',
          message: String(obj.reason || (typeof t === 'function' ? t('pl.aiNoMatch') : 'Kein eindeutiger Ort ermittelbar.')).trim()
        };
      }
      if (status === 'ambiguous' || (candidates.length > 1 && !name)) {
        return {
          ok: false,
          name: '',
          candidates: candidates.length ? candidates : (name ? [name] : []),
          kind: 'ambiguous',
          message: String(obj.reason || (typeof t === 'function' ? t('pl.aiAmbiguous') : 'Mehrere mögliche Orte gefunden – bitte auswählen.')).trim()
        };
      }
      if (name && name.length >= 2 && name.length <= 120 && !placesIsCrypticLabel(name)) {
        return { ok: true, name, candidates, kind: 'ok', message: '' };
      }
      if (candidates.length === 1) {
        return { ok: true, name: candidates[0], candidates, kind: 'ok', message: '' };
      }
      return { ok: false, name: '', candidates: [], kind: 'no_match', message: typeof t === 'function' ? t('pl.aiNoName') : 'KI konnte keinen eindeutigen Ortsnamen bestimmen.' };
    } catch (e) {
      return { ok: false, name: '', candidates: [], kind: 'api_error', message: typeof t === 'function' ? t('pl.aiParseErr', { msg: e.message }) : `KI-Antwort nicht lesbar (${e.message}).` };
    }
  }

  // Fallback für Klartext-Antwort
  const firstLine = txt.split(/\r?\n/)[0].replace(/^["„']|["“']$/g, '').trim();
  if (/^(unbekannt|nicht ermittelbar|kein treffer|unknown|none|n\/a)/i.test(firstLine)) {
    return { ok: false, name: '', candidates: [], kind: 'no_match', message: typeof t === 'function' ? t('pl.aiNoMatch') : 'Kein eindeutiger Ort ermittelbar.' };
  }
  if (firstLine && firstLine.length >= 2 && firstLine.length <= 120 && !placesIsCrypticLabel(firstLine)) {
    return { ok: true, name: firstLine, candidates: [], kind: 'ok', message: '' };
  }
  return { ok: false, name: '', candidates: [], kind: 'no_match', message: typeof t === 'function' ? t('pl.aiUnusable') : 'KI lieferte keinen verwertbaren Ortsnamen.' };
}

const PLACES_MONTH_NAMES_DE = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
];

const PLACES_MONTH_LOOKUP = {
  jan: 1, januar: 1, january: 1,
  feb: 2, februar: 2, february: 2,
  mrz: 3, maerz: 3, marz: 3, mar: 3, march: 3,
  apr: 4, april: 4,
  mai: 5, may: 5,
  jun: 6, juni: 6, june: 6,
  jul: 7, juli: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  okt: 10, oktober: 10, oct: 10, october: 10,
  nov: 11, november: 11,
  dez: 12, dezember: 12, dec: 12, december: 12
};

let placesSearchDebounceTimer = null;

function placesDaysInMonth(year, month) {
  const y = Number(year);
  const m = Number(month);
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) return 31;
  if (m === 2) {
    const leap = (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}

function placesPad2(n) {
  return String(Number(n)).padStart(2, '0');
}

function placesNormalizeMonthToken(tok) {
  return String(tok || '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/\.$/, '');
}

// Parst natürliche & numerische Datums-Tokens aus der Suchleiste (ohne UTC-Zeitzonenversatz).
// Rückgabe: { raw, text, year, month, fromDate, toDate, label, hasDateFilter }
function placesParseQuery(rawQuery) {
  const raw = String(rawQuery || '').replace(/\s+/g, ' ').trim();
  const out = { raw, text: raw, year: '', month: '', fromDate: '', toDate: '', label: '', hasDateFilter: false };
  if (!raw) return out;

  // Volles Einzeldatum (DD.MM.YYYY oder YYYY-MM-DD) nicht zerschneiden
  if (/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(raw) || /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return out;
  }

  let work = ` ${raw} `;
  const labels = [];

  // 1) Zeitraum: 2025-01..2025-03 oder 2025-01-10..2025-02-05
  work = work.replace(/(^|\s)(\d{4})-(\d{2})(?:-(\d{2}))?\s*\.\.\s*(\d{4})-(\d{2})(?:-(\d{2}))?(?=\s|$)/g, (_, pre, y1, m1, d1, y2, m2, d2) => {
    const m1n = Number(m1), m2n = Number(m2);
    if (m1n < 1 || m1n > 12 || m2n < 1 || m2n > 12) return `${pre}${y1}-${m1}..${y2}-${m2}`;
    const start = `${y1}-${placesPad2(m1n)}-${d1 ? placesPad2(d1) : '01'}`;
    const end = `${y2}-${placesPad2(m2n)}-${d2 ? placesPad2(d2) : placesPad2(placesDaysInMonth(y2, m2n))}`;
    out.fromDate = start <= end ? start : end;
    out.toDate = start <= end ? end : start;
    out.hasDateFilter = true;
    labels.push(`${d1 ? `${d1}.${m1}.${y1}` : `${PLACES_MONTH_NAMES_DE[m1n - 1]} ${y1}`} – ${d2 ? `${d2}.${m2}.${y2}` : `${PLACES_MONTH_NAMES_DE[m2n - 1]} ${y2}`}`);
    return pre;
  });

  // 2) Quartal: Q1 2025 | Q1/2025 | 2025 Q1
  if (!out.hasDateFilter) {
    work = work.replace(/(^|\s)(?:q([1-4])\s*[\/-]?\s*((?:19|20)\d{2})|((?:19|20)\d{2})\s*[\/-]?\s*q([1-4]))(?=\s|$)/gi, (full, pre, q1, y1, y2, q2) => {
      const q = Number(q1 || q2);
      const y = String(y1 || y2);
      const mStart = (q - 1) * 3 + 1;
      const mEnd = mStart + 2;
      out.year = y;
      out.fromDate = `${y}-${placesPad2(mStart)}-01`;
      out.toDate = `${y}-${placesPad2(mEnd)}-${placesPad2(placesDaysInMonth(y, mEnd))}`;
      out.hasDateFilter = true;
      labels.push(`Q${q} ${y}`);
      return pre;
    });
  }

  // 3) Numerischer Monat + Jahr: 01.2025 | 1/2025 | 2025-01 | 2025/01
  if (!out.hasDateFilter) {
    work = work.replace(/(^|\s)(?:(\d{1,2})[./]((?:19|20)\d{2})|((?:19|20)\d{2})[-/](\d{1,2}))(?=\s|$)/g, (full, pre, m1, y1, y2, m2) => {
      const m = Number(m1 || m2);
      const y = String(y1 || y2);
      if (m < 1 || m > 12) return full;
      out.year = y;
      out.month = placesPad2(m);
      out.fromDate = `${y}-${out.month}-01`;
      out.toDate = `${y}-${out.month}-${placesPad2(placesDaysInMonth(y, m))}`;
      out.hasDateFilter = true;
      labels.push(`${PLACES_MONTH_NAMES_DE[m - 1]} ${y}`);
      return pre;
    });
  }

  // 4) Monatname + optionales Jahr (z. B. "Januar 2025", "maerz 2024", "2025 Feb", "Oktober")
  if (!out.hasDateFilter) {
    const tokens = work.trim().split(/\s+/).filter(Boolean);
    const keep = [];
    let foundMonth = 0;
    let foundYear = '';
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const next = tokens[i + 1] || '';
      const mNum = PLACES_MONTH_LOOKUP[placesNormalizeMonthToken(tok)];
      if (mNum && !foundMonth) {
        if (/^(19|20)\d{2}$/.test(next)) {
          foundMonth = mNum;
          foundYear = next;
          i += 1;
          continue;
        }
        foundMonth = mNum;
        continue;
      }
      if (/^(19|20)\d{2}$/.test(tok) && !foundYear) {
        const nextM = PLACES_MONTH_LOOKUP[placesNormalizeMonthToken(next)];
        if (nextM && !foundMonth) {
          foundYear = tok;
          foundMonth = nextM;
          i += 1;
          continue;
        }
        foundYear = tok;
        continue;
      }
      keep.push(tok);
    }

    if (foundMonth && foundYear) {
      out.year = foundYear;
      out.month = placesPad2(foundMonth);
      out.fromDate = `${foundYear}-${out.month}-01`;
      out.toDate = `${foundYear}-${out.month}-${placesPad2(placesDaysInMonth(foundYear, foundMonth))}`;
      out.hasDateFilter = true;
      labels.push(`${PLACES_MONTH_NAMES_DE[foundMonth - 1]} ${foundYear}`);
      work = keep.join(' ');
    } else if (foundMonth) {
      out.month = placesPad2(foundMonth);
      out.hasDateFilter = true;
      labels.push(typeof t === 'function' ? t('pl.allYears', { month: PLACES_MONTH_NAMES_DE[foundMonth - 1] }) : `${PLACES_MONTH_NAMES_DE[foundMonth - 1]} (alle Jahre)`);
      work = keep.join(' ');
    } else if (foundYear) {
      out.year = foundYear;
      out.fromDate = `${foundYear}-01-01`;
      out.toDate = `${foundYear}-12-31`;
      out.hasDateFilter = true;
      labels.push(foundYear);
      work = keep.join(' ');
    }
  }

  out.text = String(work || '').replace(/\s+/g, ' ').trim();
  out.label = labels.join(' · ');
  return out;
}

const PLACES_WEEKDAYS_SHORT_DE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

function placesEsc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function placesIcon(name, cls = 'w-4 h-4') {
  return typeof uiIcon === 'function' ? uiIcon(name, cls) : '';
}

function placesFmtDur(min) {
  const m = Math.max(0, Math.round(Number(min) || 0));
  if (m === 0) return '';
  if (m < 60) return typeof t === 'function' ? t('pl.durMin', { m }) : `${m} Min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r > 0 ? (typeof t === 'function' ? t('pl.durHrMin', { h, r }) : `${h} Std ${r} Min`) : (typeof t === 'function' ? t('pl.durHr', { h }) : `${h} Std`);
}

function placesFmtDateDe(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return String(iso || '');
  const [y, m, d] = String(iso).split('-').map(Number);
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
  if (loc.startsWith('en')) {
    return new Date(y, m - 1, d).toLocaleDateString(loc, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  }
  const wd = PLACES_WEEKDAYS_SHORT_DE[new Date(y, m - 1, d).getDay()] || '';
  return `${wd}, ${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}

function placesFmtMonthYear(ym) {
  if (!/^\d{4}-\d{2}$/.test(String(ym || ''))) return String(ym || '');
  const [y, m] = String(ym).split('-').map(Number);
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
  if (loc.startsWith('en')) {
    return new Date(y, m - 1, 1).toLocaleDateString(loc, { month: 'long', year: 'numeric' });
  }
  return `${PLACES_MONTH_NAMES_DE[m - 1] || m} ${y}`;
}

function placesGetVisitKey(v) {
  if (typeof getTimelinePlaceKey === 'function') return getTimelinePlaceKey(v);
  if (!v || typeof v !== 'object') return '';
  if (v.placeId) return String(v.placeId);
  if (v.lat != null && v.lng != null) return `${v.lat},${v.lng}`;
  return String(v.name || v.type || '').trim();
}

function placesGetLabelObj(key) {
  if (!key || typeof state === 'undefined' || !state || !state.placeLabels || typeof state.placeLabels !== 'object') {
    return null;
  }
  const obj = state.placeLabels[key];
  return (obj && typeof obj === 'object') ? obj : null;
}

function placesGetDisplayName(v) {
  if (typeof getTimelinePlaceDisplayName === 'function') return getTimelinePlaceDisplayName(v);
  if (!v || typeof v !== 'object') return typeof t === 'function' ? t('pl.unknownPlace') : 'Unbekannter Ort';
  const key = placesGetVisitKey(v);
  const lbl = placesGetLabelObj(key);
  if (lbl && lbl.name) return lbl.name;
  if (v.name) return String(v.name);
  const ty = String(v.type || '').toUpperCase();
  if (ty === 'INFERRED_HOME' || ty === 'HOME') return typeof t === 'function' ? t('pl.home') : 'Zuhause';
  if (ty === 'INFERRED_WORK' || ty === 'WORK') return typeof t === 'function' ? t('pl.work') : 'Arbeit';
  if (v.lat != null && v.lng != null) return `${Number(v.lat).toFixed(4)}, ${Number(v.lng).toFixed(4)}`;
  return typeof t === 'function' ? t('pl.unknownPlace') : 'Unbekannter Ort';
}

function placesClassifyCategory(v, label, customCategory) {
  if (customCategory === 'home' || customCategory === 'work' || customCategory === 'trip') {
    return customCategory;
  }
  if (typeof classifyMobilityVisitRole === 'function') {
    const r = classifyMobilityVisitRole(v, label);
    if (r === 'home') return 'home';
    if (r === 'work') return 'work';
    return 'trip';
  }
  const t = String((v && v.type) || '').toUpperCase();
  if (t === 'INFERRED_HOME' || t === 'HOME') return 'home';
  if (t === 'INFERRED_WORK' || t === 'WORK') return 'work';
  const low = String(label || '').trim().toLowerCase();
  if (/^(zuhause|home|daheim)$/.test(low)) return 'home';
  if (/^(arbeit|work|büro|office)$/.test(low)) return 'work';
  return 'trip';
}

function placesCategoryMeta(cat) {
  if (cat === 'home') return { label: typeof t === 'function' ? t('pl.catHomeLabel') : 'Alltag / Wohnort', short: typeof t === 'function' ? t('pl.home') : 'Zuhause', cls: 'bg-zinc-800/90 text-zinc-300 border-zinc-700/80' };
  if (cat === 'work') return { label: typeof t === 'function' ? t('pl.catWorkLabel') : 'Arbeit / Projekt', short: typeof t === 'function' ? t('pl.work') : 'Arbeit', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' };
  return { label: typeof t === 'function' ? t('pl.catTripLabel') : 'Aufenthalt / Reise', short: typeof t === 'function' ? t('pl.catTripShort') : 'Reise / Ort', cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' };
}

function placesGetVisitMap(st) {
  const s = st || (typeof state !== 'undefined' ? state : null);
  return (s && s.timelineVisits && typeof s.timelineVisits === 'object' && !Array.isArray(s.timelineVisits))
    ? s.timelineVisits
    : {};
}

function placesGetSortedDates(visitMap) {
  const map = visitMap || placesGetVisitMap();
  return Object.keys(map)
    .filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(map[k]) && map[k].length > 0)
    .sort();
}

function placesGetAvailableYears(dates) {
  const set = new Set();
  (dates || []).forEach(d => set.add(String(d).slice(0, 4)));
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

function placesMatchQuery(date, v, label, note, rawQuery) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return true;
  if (String(label || '').toLowerCase().includes(q)) return true;
  if (String(note || '').toLowerCase().includes(q)) return true;
  if (String(v && v.placeId || '').toLowerCase().includes(q)) return true;
  if (String(v && v.name || '').toLowerCase().includes(q)) return true;
  if (String(date || '').includes(q)) return true;
  const parts = String(date || '').split('-');
  if (parts.length === 3) {
    const dePadded = `${parts[2]}.${parts[1]}.${parts[0]}`;
    const deCompact = `${Number(parts[2])}.${Number(parts[1])}.${parts[0]}`;
    if (dePadded.includes(q) || deCompact.includes(q)) return true;
  }
  return false;
}

// Reine Aggregations- und Filterfunktion (ohne DOM, testbar)
function placesBuildFilteredDays(visitMap, opts = {}, placeLabels = {}) {
  const dates = placesGetSortedDates(visitMap);
  const parsed = placesParseQuery(opts.query || '');
  const manualYear = opts.year && opts.year !== 'all' ? String(opts.year) : '';
  const manualFrom = /^\d{4}-\d{2}-\d{2}$/.test(opts.fromDate || '') ? opts.fromDate : '';
  const manualTo = /^\d{4}-\d{2}-\d{2}$/.test(opts.toDate || '') ? opts.toDate : '';

  const year = parsed.year || (parsed.fromDate ? '' : manualYear);
  const month = parsed.month || '';
  const fromDate = parsed.fromDate || manualFrom;
  const toDate = parsed.toDate || manualTo;
  const category = (opts.category && opts.category !== 'all') ? opts.category : 'all';
  const queryText = parsed.hasDateFilter ? parsed.text : String(opts.query || '').trim();

  const days = [];
  let totalVisits = 0;

  for (let i = dates.length - 1; i >= 0; i--) {
    const date = dates[i];
    if (year && !date.startsWith(`${year}-`)) continue;
    if (month && date.slice(5, 7) !== month) continue;
    if (fromDate && date < fromDate) continue;
    if (toDate && date > toDate) continue;

    const list = Array.isArray(visitMap[date]) ? visitMap[date] : [];
    const entries = [];
    let dayMin = 0;

    for (let j = 0; j < list.length; j++) {
      const v = list[j];
      if (!v || typeof v !== 'object') continue;
      const key = placesGetVisitKey(v);
      const lblObj = (key && placeLabels && placeLabels[key] && typeof placeLabels[key] === 'object') ? placeLabels[key] : null;
      const label = (lblObj && lblObj.name) ? lblObj.name : placesGetDisplayName(v);
      const note = (lblObj && lblObj.note) ? String(lblObj.note) : '';
      const cat = placesClassifyCategory(v, label, lblObj ? lblObj.category : '');
      if (category !== 'all' && cat !== category) continue;
      if (queryText && !placesMatchQuery(date, v, label, note, queryText)) continue;
      const durMin = Math.max(0, Number(v.durMin) || 0);
      dayMin += durMin;
      entries.push({ date, idx: j, v, key, label, note, cat, durMin });
    }

    if (entries.length > 0) {
      totalVisits += entries.length;
      days.push({ date, ym: date.slice(0, 7), entries, totalMin: dayMin });
    }
  }

  return { days, totalVisits, parsedQuery: parsed };
}

// Reine Top-Orte-Aggregation über gefilterte Tage
function placesAggregateTopPlaces(days) {
  const map = new Map();
  (days || []).forEach(day => {
    const seenToday = new Set();
    (day.entries || []).forEach(en => {
      const key = en.key || `${en.label}`;
      let cur = map.get(key);
      if (!cur) {
        cur = {
          key,
          label: en.label,
          cat: en.cat,
          note: en.note || '',
          visits: 0,
          days: 0,
          totalMin: 0,
          firstDate: en.date,
          lastDate: en.date,
          lat: en.v && en.v.lat != null ? Number(en.v.lat) : null,
          lng: en.v && en.v.lng != null ? Number(en.v.lng) : null,
          placeId: en.v && en.v.placeId ? String(en.v.placeId) : ''
        };
        map.set(key, cur);
      }
      cur.visits += 1;
      cur.totalMin += en.durMin;
      if (en.date < cur.firstDate) cur.firstDate = en.date;
      if (en.date > cur.lastDate) cur.lastDate = en.date;
      if ((cur.lat == null || cur.lng == null) && en.v && en.v.lat != null && en.v.lng != null) {
        cur.lat = Number(en.v.lat);
        cur.lng = Number(en.v.lng);
      }
      if (!seenToday.has(key)) {
        cur.days += 1;
        seenToday.add(key);
      }
    });
  });

  return Array.from(map.values()).sort((a, b) => {
    if (b.days !== a.days) return b.days - a.days;
    if (b.visits !== a.visits) return b.visits - a.visits;
    return b.totalMin - a.totalMin;
  });
}

// Kompakte Zusammenfassung für die Kachel unter „Mehr“
function placesDashboardTileSummary(st) {
  const s = st || (typeof state !== 'undefined' ? state : null);
  const map = placesGetVisitMap(s);
  const dates = placesGetSortedDates(map);
  if (!dates.length) {
    return { days: 0, visits: 0, range: '', lastPlace: '', sub: typeof t === 'function' ? t('pl.tileEmpty') : 'Noch keine Standortdaten · Import & Sync' };
  }
  let visits = 0;
  dates.forEach(d => {
    visits += Array.isArray(map[d]) ? map[d].length : 0;
  });
  const firstYear = dates[0].slice(0, 4);
  const lastDate = dates[dates.length - 1];
  const lastYear = lastDate.slice(0, 4);
  const range = firstYear === lastYear ? firstYear : `${firstYear}–${lastYear}`;
  const lastList = Array.isArray(map[lastDate]) ? map[lastDate] : [];
  const lastVisit = lastList.length ? lastList[lastList.length - 1] : null;
  const lastPlace = lastVisit ? placesGetDisplayName(lastVisit) : '';
  const parts = [
    typeof t === 'function' ? t('pl.tileVisits', { n: visits.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE')) }) : `${visits.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} Aufenthalte`,
    range
  ];
  if (lastPlace) parts.push(typeof t === 'function' ? t('pl.tileLast', { place: lastPlace }) : `zuletzt: ${lastPlace}`);
  return {
    days: dates.length,
    visits,
    range,
    lastPlace,
    sub: parts.join(' · ')
  };
}

// Read-only Mobilitäts-CO₂e-Zusammenfassung aus state.mobilityCo2 (nie rohe GPS-Punkte!)
function placesGetMobilityCo2Summary(st) {
  const s = st || (typeof state !== 'undefined' ? state : null);
  const mob = (s && s.mobilityCo2 && typeof s.mobilityCo2 === 'object' && !Array.isArray(s.mobilityCo2))
    ? s.mobilityCo2
    : {};
  const dates = Object.keys(mob).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
  if (!dates.length) return { days: 0, totalKg: 0, totalKm: 0, latestYm: '' };
  let totalGrams = 0;
  let totalKm = 0;
  dates.forEach(d => {
    const rec = mob[d];
    if (!rec || typeof rec !== 'object') return;
    if (rec.co2Grams != null) totalGrams += Math.max(0, Number(rec.co2Grams) || 0);
    else if (rec.co2_g != null) totalGrams += Math.max(0, Number(rec.co2_g) || 0);
    else if (rec.byMode && typeof rec.byMode === 'object') {
      Object.values(rec.byMode).forEach(m => {
        if (m && typeof m === 'object') totalGrams += Math.max(0, Number(m.co2_g || m.co2Grams) || 0);
      });
    }
    if (rec.km && typeof rec.km === 'object') {
      Object.values(rec.km).forEach(v => { totalKm += Math.max(0, Number(v) || 0); });
    } else if (rec.byMode && typeof rec.byMode === 'object') {
      Object.values(rec.byMode).forEach(m => {
        if (m && typeof m === 'object') totalKm += Math.max(0, Number(m.km) || 0);
      });
    }
  });
  return {
    days: dates.length,
    totalKg: totalGrams / 1000,
    totalKm,
    latestYm: dates[dates.length - 1].slice(0, 7)
  };
}

// --- UI-Aktionen ---

function placesSetSubView(view) {
  placesViewState.subView = view === 'top' ? 'top' : 'timeline';
  render();
}

function placesSetYear(year) {
  placesViewState.year = year || 'all';
  placesViewState.limit = 25;
  render();
}

function placesSetCategory(cat) {
  placesViewState.category = ['all', 'home', 'work', 'trip'].includes(cat) ? cat : 'all';
  placesViewState.limit = 25;
  render();
}

function placesSetDateRange(which, val) {
  const clean = /^\d{4}-\d{2}-\d{2}$/.test(String(val || '')) ? String(val) : '';
  if (which === 'from') placesViewState.fromDate = clean;
  if (which === 'to') placesViewState.toDate = clean;
  placesViewState.limit = 25;
  render();
}

function placesSetQuery(val) {
  placesViewState.query = String(val || '');
  placesViewState.limit = 25;
  if (placesSearchDebounceTimer) clearTimeout(placesSearchDebounceTimer);
  placesSearchDebounceTimer = setTimeout(() => {
    placesSearchDebounceTimer = null;
    render();
    if (typeof document !== 'undefined') {
      const inp = document.getElementById('placesSearchInput');
      if (inp && document.activeElement !== inp) {
        inp.focus();
        const len = inp.value.length;
        try { inp.setSelectionRange(len, len); } catch (e) {}
      }
    }
  }, 130);
}

function placesClearQuery() {
  if (placesSearchDebounceTimer) {
    clearTimeout(placesSearchDebounceTimer);
    placesSearchDebounceTimer = null;
  }
  placesViewState.query = '';
  placesViewState.limit = 25;
  render();
}

function placesToggleFilters() {
  placesViewState.showFilters = !placesViewState.showFilters;
  render();
}

function placesResetFilters() {
  placesViewState.year = 'all';
  placesViewState.fromDate = '';
  placesViewState.toDate = '';
  placesViewState.category = 'all';
  placesViewState.query = '';
  placesViewState.limit = 25;
  render();
}

function placesLoadMore() {
  placesViewState.limit += 25;
  render();
}

function placesLoadMoreTop() {
  placesViewState.topLimit += 20;
  render();
}

function placesFilterByPlace(label) {
  placesViewState.query = String(label || '');
  placesViewState.subView = 'timeline';
  placesViewState.limit = 25;
  render();
}

async function placesSyncCloud(direction = 'both') {
  if (placesViewState.syncBusy) return;
  const offline = typeof isAppOffline === 'function'
    ? isAppOffline()
    : (typeof navigator !== 'undefined' && navigator.onLine === false);
  if (offline) {
    placesViewState.syncStatus = typeof t === 'function' ? t('pl.syncOffline') : 'Offline – lokale Daten bleiben verfügbar.';
    render();
    return;
  }
  placesViewState.syncBusy = true;
  placesViewState.syncStatus = typeof t === 'function' ? t('pl.syncing') : 'Synchronisiere mit Supabase …';
  render();

  try {
    let pulled = 0;
    let pushed = 0;
    if ((direction === 'pull' || direction === 'both') && typeof syncTimelineVisitsFromCloud === 'function') {
      const pullRes = await syncTimelineVisitsFromCloud(true);
      if (!pullRes || !pullRes.ok) {
        if (pullRes && pullRes.reason === 'missing_table') {
          placesViewState.syncStatus = 'MISSING_TABLE';
          placesViewState.syncBusy = false;
          render();
          return;
        }
        throw new Error((pullRes && (pullRes.message || pullRes.reason || `HTTP ${pullRes.status}`)) || (typeof t === 'function' ? t('pl.syncPullFailed') : 'Abruf fehlgeschlagen'));
      }
      pulled = Number(pullRes.count) || 0;
    }
    if ((direction === 'push' || direction === 'both') && typeof syncTimelineVisitsToCloud === 'function') {
      const pushRes = await syncTimelineVisitsToCloud(null, (done, total) => {
        placesViewState.syncStatus = typeof t === 'function' ? t('pl.syncPushing', { done, total }) : `Sichere Tage … ${done}/${total}`;
        const el = typeof document !== 'undefined' ? document.getElementById('placesSyncStatus') : null;
        if (el) el.textContent = placesViewState.syncStatus;
      });
      if (!pushRes || !pushRes.ok) {
        if (pushRes && pushRes.reason === 'missing_table') {
          placesViewState.syncStatus = 'MISSING_TABLE';
          placesViewState.syncBusy = false;
          render();
          return;
        }
        throw new Error((pushRes && (pushRes.message || pushRes.reason || `HTTP ${pushRes.status}`)) || (typeof t === 'function' ? t('pl.syncPushFailed') : 'Upload fehlgeschlagen'));
      }
      pushed = Number(pushRes.uploaded) || 0;
    }
    placesViewState.syncStatus = typeof t === 'function' ? t('pl.syncDone', { pulled, pushed }) : `✓ Sync abgeschlossen (${pulled} Tage geladen, ${pushed} gesichert).`;
  } catch (err) {
    placesViewState.syncStatus = typeof t === 'function' ? t('pl.syncError', { err: err?.message || String(err) }) : `Sync-Fehler: ${err?.message || String(err)} (lokaler Stand aktiv)`;
  } finally {
    placesViewState.syncBusy = false;
    render();
  }
}

// Import: Google Timeline.json (über bestehenden Importer) oder generische CSV/JSON-Städteliste mit Dedup
function placesTriggerImport() {
  if (typeof document === 'undefined') return;
  const inp = document.getElementById('placesImportFileInput');
  if (inp) {
    inp.value = '';
    inp.click();
  }
}

function placesDedupeMergeVisits(targetMap, incomingMap) {
  let added = 0;
  let skipped = 0;
  Object.keys(incomingMap || {}).forEach(date => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const incoming = Array.isArray(incomingMap[date]) ? incomingMap[date] : [];
    if (!incoming.length) return;
    const existing = Array.isArray(targetMap[date]) ? targetMap[date] : [];
    const seen = new Set(existing.map(v => `${placesGetVisitKey(v)}|${v.start || ''}|${v.end || ''}`));
    const merged = [...existing];
    incoming.forEach(v => {
      const sig = `${placesGetVisitKey(v)}|${v.start || ''}|${v.end || ''}`;
      if (seen.has(sig)) {
        skipped += 1;
        return;
      }
      seen.add(sig);
      merged.push(v);
      added += 1;
    });
    merged.sort((a, b) => String(a.start || '').localeCompare(String(b.start || '')));
    targetMap[date] = merged;
  });
  return { added, skipped };
}

function placesParseSimpleCsvToVisits(text) {
  const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return {};
  const sep = lines[0].includes(';') ? ';' : ',';
  const headers = lines[0].split(sep).map(h => h.trim().toLowerCase().replace(/^"|"$/g, ''));
  const idx = (names) => headers.findIndex(h => names.includes(h));
  const iDate = idx(['date', 'datum']);
  const iName = idx(['name', 'ort', 'place', 'label']);
  const iLat = idx(['lat', 'latitude']);
  const iLng = idx(['lng', 'lon', 'longitude']);
  const iStart = idx(['start', 'von', 'start_time']);
  const iEnd = idx(['end', 'bis', 'end_time']);
  const iDur = idx(['durmin', 'duration', 'dauer', 'minutes']);
  const iType = idx(['type', 'kategorie', 'category']);
  if (iDate === -1) return {};

  const out = {};
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(sep).map(c => c.trim().replace(/^"|"$/g, ''));
    const rawDate = (cols[iDate] || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) continue;
    const visit = {
      name: iName !== -1 ? (cols[iName] || '') : '',
      start: iStart !== -1 ? (cols[iStart] || '') : '',
      end: iEnd !== -1 ? (cols[iEnd] || '') : '',
      durMin: iDur !== -1 ? (Number(cols[iDur]) || 0) : 0,
      type: iType !== -1 ? (cols[iType] || '') : ''
    };
    if (iLat !== -1 && iLng !== -1 && cols[iLat] !== '' && cols[iLng] !== '') {
      const lat = Number(cols[iLat].replace(',', '.'));
      const lng = Number(cols[iLng].replace(',', '.'));
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        visit.lat = lat;
        visit.lng = lng;
      }
    }
    if (!out[rawDate]) out[rawDate] = [];
    out[rawDate].push(visit);
  }
  return out;
}

async function placesHandleImportFile(event) {
  const file = event && event.target && event.target.files ? event.target.files[0] : null;
  if (!file) return;
  const lower = String(file.name || '').toLowerCase();

  try {
    if (lower.endsWith('.csv')) {
      const text = await file.text();
      const parsed = placesParseSimpleCsvToVisits(text);
      const dayCount = Object.keys(parsed).length;
      if (!dayCount) {
        placesViewState.importNotice = typeof t === 'function' ? t('pl.csvErr') : 'CSV konnte nicht gelesen werden (erwartet mindestens Spalte „date“ im Format JJJJ-MM-TT).';
        render();
        return;
      }
      if (!state.timelineVisits || typeof state.timelineVisits !== 'object') state.timelineVisits = {};
      const res = placesDedupeMergeVisits(state.timelineVisits, parsed);
      if (typeof saveState === 'function') saveState();
      placesViewState.importNotice = typeof t === 'function' ? t('pl.csvOk', { added: res.added, skipped: res.skipped }) : `✓ CSV importiert: ${res.added} neue Aufenthalte (${res.skipped} Duplikate übersprungen).`;
      render();
      return;
    }

    if (typeof importGoogleTimelineJson === 'function') {
      placesViewState.importNotice = typeof t === 'function' ? t('pl.importingJson') : 'Importiere Timeline.json …';
      render();
      await importGoogleTimelineJson(event);
      placesViewState.importNotice = typeof t === 'function' ? t('pl.importedJson') : '✓ Timeline.json verarbeitet.';
      render();
      return;
    }

    placesViewState.importNotice = typeof t === 'function' ? t('pl.importerMissing') : 'Timeline-Importer nicht verfügbar.';
    render();
  } catch (err) {
    placesViewState.importNotice = typeof t === 'function' ? t('pl.importErr', { err: err?.message || String(err) }) : `Import-Fehler: ${err?.message || String(err)}`;
    render();
  }
}

// --- Detail-Modal ---

function placesOpenDetailModal(placeKey, sampleDate = '', sampleIdx = -1) {
  if (typeof openModal !== 'function') return;
  const map = placesGetVisitMap();
  const labels = (typeof state !== 'undefined' && state && state.placeLabels) ? state.placeLabels : {};
  const allDays = placesBuildFilteredDays(map, {}, labels).days;
  const agg = placesAggregateTopPlaces(allDays).find(p => p.key === placeKey);

  let sample = null;
  if (sampleDate && sampleIdx >= 0 && Array.isArray(map[sampleDate]) && map[sampleDate][sampleIdx]) {
    sample = map[sampleDate][sampleIdx];
  }

  const lblObj = placesGetLabelObj(placeKey) || {};
  const displayName = lblObj.name || (agg ? agg.label : (sample ? placesGetDisplayName(sample) : placeKey));
  const noteVal = lblObj.note || '';
  const catVal = placesClassifyCategory(sample || (agg ? { type: '' } : {}), displayName, lblObj.category || '');
  const catMeta = placesCategoryMeta(catVal);
  const lat = (sample && sample.lat != null) ? Number(sample.lat) : (agg ? agg.lat : null);
  const lng = (sample && sample.lng != null) ? Number(sample.lng) : (agg ? agg.lng : null);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
  const mapsUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`
    : ((agg && agg.placeId) ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(displayName)}&query_place_id=${encodeURIComponent(agg.placeId)}` : '');
  const safeKey = placesEsc(placeKey).replace(/'/g, '&#39;');

  const sampleInfo = sample ? `
    <div class="rounded-xl bg-zinc-950/70 border border-border p-3 text-xs space-y-1">
      <div class="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">${typeof t === 'function' ? t('pl.selectedVisit') : 'Ausgewählter Aufenthalt'}</div>
      <div class="text-white font-medium">${placesEsc(placesFmtDateDe(sampleDate))}</div>
      <div class="text-zinc-400 font-mono text-[11px]">${placesEsc((sample.start || '??:??') + '–' + (sample.end || '??:??'))}${sample.durMin > 0 ? ` · ${placesEsc(placesFmtDur(sample.durMin))}` : ''}</div>
    </div>` : '';

  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <span class="inline-flex items-center px-2 py-0.5 rounded-lg border text-[10px] font-semibold ${catMeta.cls}">${placesEsc(catMeta.label)}</span>
          <h3 class="text-base font-bold text-white mt-1.5 break-words">${placesEsc(displayName)}</h3>
        </div>
        <button type="button" onclick="closeModal()" aria-label="${typeof t === 'function' ? t('pl.closeAria') : 'Schließen'}" class="w-8 h-8 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 hover:text-white flex items-center justify-center shrink-0">✕</button>
      </div>

      ${sampleInfo}

      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="rounded-xl bg-zinc-900/80 border border-border p-2.5">
          <div class="text-sm font-bold text-white">${agg ? agg.visits.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE')) : '—'}</div>
          <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('pl.lblVisits') : 'Besuche'}</div>
        </div>
        <div class="rounded-xl bg-zinc-900/80 border border-border p-2.5">
          <div class="text-sm font-bold text-white">${agg ? agg.days.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE')) : '—'}</div>
          <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('pl.lblDays') : 'Tage'}</div>
        </div>
        <div class="rounded-xl bg-zinc-900/80 border border-border p-2.5">
          <div class="text-sm font-bold text-white">${agg && agg.totalMin > 0 ? placesEsc(placesFmtDur(agg.totalMin)) : '—'}</div>
          <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('pl.lblTotal') : 'Gesamt'}</div>
        </div>
      </div>

      ${hasCoords || (agg && agg.firstDate) ? `
        <div class="rounded-xl bg-zinc-950/60 border border-border p-3 space-y-1.5 text-xs">
          ${agg && agg.firstDate ? `<div class="flex justify-between gap-2"><span class="text-zinc-400">${typeof t === 'function' ? t('pl.lblRange') : 'Zeitraum'}</span><span class="text-zinc-200 font-medium">${placesEsc(placesFmtDateDe(agg.firstDate))} – ${placesEsc(placesFmtDateDe(agg.lastDate))}</span></div>` : ''}
          ${hasCoords ? `<div class="flex justify-between gap-2"><span class="text-zinc-400">${typeof t === 'function' ? t('pl.lblCoords') : 'Koordinaten'}</span><span class="text-zinc-200 font-mono text-[11px]">${lat.toFixed(5)}, ${lng.toFixed(5)}</span></div>` : ''}
          ${mapsUrl ? `<a href="${mapsUrl}" target="_blank" rel="noopener" class="mt-1 inline-flex items-center gap-1.5 text-cyan-300 hover:underline text-[11px] font-semibold">${placesIcon('map', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('pl.openMaps') : 'In Google Maps öffnen'}</span></a>` : ''}
        </div>` : ''}

      <div class="space-y-2.5 pt-1">
        <div>
          <label class="block text-[11px] font-semibold text-zinc-400 mb-1">${typeof t === 'function' ? t('pl.lblPlaceName') : 'Ortsname'}</label>
          <input id="placeDetailNameInput" type="text" value="${placesEsc(lblObj.name || '')}" placeholder="${placesEsc(displayName)}"
            class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500/50" />
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-zinc-400 mb-1">${typeof t === 'function' ? t('pl.lblCategory') : 'Kategorie'}</label>
          <select id="placeDetailCatSelect" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500/50">
            <option value="" ${!lblObj.category ? 'selected' : ''}>${typeof t === 'function' ? t('pl.catAuto', { cat: placesEsc(catMeta.short) }) : `Automatisch (${placesEsc(catMeta.short)})`}</option>
            <option value="home" ${lblObj.category === 'home' ? 'selected' : ''}>${typeof t === 'function' ? t('pl.catHomeLabel') : 'Alltag / Wohnort'}</option>
            <option value="work" ${lblObj.category === 'work' ? 'selected' : ''}>${typeof t === 'function' ? t('pl.catWorkLabel') : 'Arbeit / Projekt'}</option>
            <option value="trip" ${lblObj.category === 'trip' ? 'selected' : ''}>${typeof t === 'function' ? t('pl.catTripLabel') : 'Aufenthalt / Reise'}</option>
          </select>
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-zinc-400 mb-1">${typeof t === 'function' ? t('pl.lblNote') : 'Notiz'}</label>
          <textarea id="placeDetailNoteInput" rows="2" placeholder="${typeof t === 'function' ? t('pl.notePh') : 'Optional: Reiseanlass, Projekt, Hinweis …'}"
            class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500/50">${placesEsc(noteVal)}</textarea>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="closeModal(); placesFilterByPlace('${placesEsc(displayName).replace(/'/g, '&#39;')}')"
            class="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 transition">${typeof t === 'function' ? t('pl.btnFilter') : 'Filtern'}</button>
          ${hasCoords && typeof resolvePlaceNameViaNominatim === 'function' ? `
            <button type="button" onclick="placesLookupName('${safeKey}', ${lat}, ${lng})"
              class="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 inline-flex items-center gap-1 transition">${placesIcon('sparkles', 'w-3.5 h-3.5 text-cyan-400')}<span>${typeof t === 'function' ? t('pl.btnAddress') : 'Adresse'}</span></button>
          ` : ''}
        </div>
        <button type="button" onclick="placesSaveDetail('${safeKey}')"
          class="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-bold transition">${typeof t === 'function' ? t('pl.btnSave') : 'Speichern'}</button>
      </div>
    </div>
  `);
}

function placesSaveDetail(placeKey) {
  if (!placeKey || typeof state === 'undefined' || !state) return;
  if (!state.placeLabels || typeof state.placeLabels !== 'object' || Array.isArray(state.placeLabels)) {
    state.placeLabels = {};
  }
  const nameEl = document.getElementById('placeDetailNameInput');
  const catEl = document.getElementById('placeDetailCatSelect');
  const noteEl = document.getElementById('placeDetailNoteInput');
  const name = nameEl ? nameEl.value.trim() : '';
  const category = catEl ? catEl.value.trim() : '';
  const note = noteEl ? noteEl.value.trim() : '';

  if (!name && !category && !note) {
    delete state.placeLabels[placeKey];
  } else {
    const entry = { ...(state.placeLabels[placeKey] || {}), updatedAt: new Date().toISOString() };
    if (name) entry.name = name; else delete entry.name;
    if (category) entry.category = category; else delete entry.category;
    if (note) entry.note = note; else delete entry.note;
    state.placeLabels[placeKey] = entry;
  }
  if (typeof saveState === 'function') saveState();
  if (typeof closeModal === 'function') closeModal();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('pl.toastSaved') : 'Standort gespeichert');
  render();
}

// --- KI-Ortsauflösung pro Zeile (kein Batch-Spam, mit Cache & Bestätigung) ---

function placesGetGeminiApiKey() {
  try {
    if (typeof getAiConfig === 'function') {
      const cfg = getAiConfig();
      if (cfg && cfg.apiKey) return cfg.apiKey;
    }
    const k = typeof GEMINI_KEY_STORAGE !== 'undefined' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key';
    if (typeof localStorage !== 'undefined') return String(localStorage.getItem(k) || '').trim();
  } catch (e) {}
  return '';
}

function placesExtractGeminiText(data) {
  const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .filter(p => p && !p.thought && typeof p.text === 'string')
    .map(p => p.text)
    .join('\n')
    .trim();
}

// Gibt strukturiertes Ergebnis zurück: { ok, name, candidates, kind, message, model }
async function placesResolveViaGemini(ctx) {
  const apiKey = placesGetGeminiApiKey();
  if (!apiKey) {
    return { ok: false, name: '', candidates: [], kind: 'config', message: typeof t === 'function' ? t('pl.errNoGeminiKey') : 'Kein Gemini-API-Key hinterlegt.', model: '' };
  }
  if (typeof isModuleEnabled === 'function' && !isModuleEnabled('ai')) {
    return { ok: false, name: '', candidates: [], kind: 'config', message: typeof t === 'function' ? t('pl.errAiDisabled') : 'KI-Modul ist deaktiviert.', model: '' };
  }
  const models = placesGetOrderedGeminiModels();

  const lines = [
    'Ermittle für diesen Standort-Aufenthalt eine kurze, gut lesbare deutsche Ortsbezeichnung oder Adresse (z. B. "Wittinger Straße 115, Celle" oder "Hauptbahnhof München").',
    'Nutze alle Kontextdaten (Reverse-Geocoding, vollständige Place-ID, Koordinaten, Datum, Zeitfenster, Dauer und Nachbaraufenthalte am selben Tag).',
    'Erfinde niemals eine Adresse ohne Anhaltspunkt.',
    'Antworte ausschließlich als JSON-Objekt ohne Markdown:',
    '- Eindeutiger Treffer: {"status":"ok","name":"<Ortsbezeichnung>"}',
    '- Mehrere plausible Kandidaten: {"status":"ambiguous","candidates":["Ort A","Ort B"],"reason":"<kurzer Hinweis>"}',
    '- Nicht ermittelbar: {"status":"none","reason":"<kurzer Grund>"}',
    ctx.nominatim ? `Reverse-Geocoding-Treffer: ${ctx.nominatim}` : '',
    ctx.rawLabel ? `Rohlabel: ${ctx.rawLabel}` : '',
    ctx.shortCode ? `Label-/ID-Kürzel: ${ctx.shortCode}` : '',
    ctx.placeId ? `Vollständige Google Place-ID: ${ctx.placeId}` : '',
    ctx.address ? `Adressrest / Rohadresse: ${ctx.address}` : '',
    ctx.visitType ? `Eintragstyp: ${ctx.visitType}` : '',
    (ctx.lat != null && ctx.lng != null) ? `Koordinaten: ${ctx.lat.toFixed(5)}, ${ctx.lng.toFixed(5)}` : 'Koordinaten: keine vorhanden',
    ctx.date ? `Datum/Zeitfenster: ${ctx.date}${ctx.timeRange ? ` ${ctx.timeRange}` : ''}${ctx.durMin > 0 ? ` (${ctx.durMin} Min)` : ''}` : '',
    ctx.category ? `Kategorie: ${ctx.category}` : '',
    ctx.neighbors ? `Nachbaraufenthalte am selben Tag: ${ctx.neighbors}` : ''
  ].filter(Boolean).join('\n');

  const aiCfg = typeof getAiConfig === 'function' ? getAiConfig() : { provider: 'gemini', model: '', apiKey };
  if (typeof aiGenerate === 'function' && aiCfg && aiCfg.apiKey) {
    try {
      const res = await aiGenerate({
        prompt: lines,
        jsonMode: true,
        temperature: 0.1,
        maxTokens: 256,
        timeoutMs: PLACES_LLM_TIMEOUT_MS
      });
      const parsed = placesParseGeminiPlaceResponse(res.text || '');
      return { ...parsed, model: res.model || aiCfg.model || aiCfg.provider };
    } catch (e) {
      const st = Number(e && e.status || 0);
      const msg = String((e && e.message) || e || '');
      const kind = st === 429 ? 'rate_limit' : (st === 401 || st === 403 ? 'config' : (/zeitüberschreitung|timeout/i.test(msg) ? 'timeout' : 'api_error'));
      return { ok: false, name: '', candidates: [], kind, message: msg, model: aiCfg.model || aiCfg.provider };
    }
  }
  return { ok: false, name: '', candidates: [], kind: 'config', message: typeof t === 'function' ? t('pl.errNoAiKey') : 'Kein KI-API-Key hinterlegt.', model: '' };
}

// Gebündelter KI-Aufruf: bis zu 8 Orte in EINEM Request (JSON-Map { "<id>": "<Ort>" })
async function placesResolveViaGeminiBatch(items) {
  const out = {};
  if (!Array.isArray(items) || !items.length) return out;
  const apiKey = placesGetGeminiApiKey();
  if (!apiKey) return out;
  if (typeof isModuleEnabled === 'function' && !isModuleEnabled('ai')) return out;

  const payload = items.map((it, idx) => ({
    id: String(idx),
    raw: it.rawLabel || '',
    placeId: (it.v && it.v.placeId) ? String(it.v.placeId) : '',
    address: (it.v && it.v.address) ? String(it.v.address) : '',
    date: it.date || '',
    timeRange: (it.v && (it.v.start || it.v.end)) ? `${it.v.start || '??:??'}–${it.v.end || '??:??'}` : '',
    lat: it.lat != null ? Number(it.lat.toFixed(5)) : null,
    lng: it.lng != null ? Number(it.lng.toFixed(5)) : null,
    geo: it.nominatim || ''
  }));

  const prompt = [
    'Ermittle für jeden Eintrag eine kurze, gut lesbare deutsche Ortsbezeichnung oder Adresse.',
    'Erfinde nichts – wenn ein Ort nicht bestimmbar ist, lass den Schlüssel weg oder gib einen leeren String zurück.',
    'Antworte ausschließlich als JSON-Objekt im Format {"0":"Ort A","1":"Ort B"} ohne Markdown oder Erklärtext.',
    JSON.stringify(payload)
  ].join('\n');

  if (typeof aiGenerate === 'function') {
    try {
      const res = await aiGenerate({
        prompt,
        jsonMode: true,
        temperature: 0.1,
        maxTokens: 1024,
        timeoutMs: PLACES_LLM_TIMEOUT_MS + 3000
      });
      const cleanedJson = typeof aiExtractJson === 'function'
        ? aiExtractJson(res.text)
        : String(res.text || '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      const parsed = JSON.parse(cleanedJson);
      if (parsed && typeof parsed === 'object') {
        items.forEach((it, idx) => {
          const name = String(parsed[String(idx)] || '').trim();
          if (name && name.length >= 2 && name.length <= 120 && !placesIsCrypticLabel(name)) {
            out[it.key] = name;
          }
        });
      }
    } catch (e) {
      console.warn('[places-batch] Fehler:', (e && e.message) || e);
    }
  }
  return out;
}

function placesEnsureRowMaps() {
  if (!placesViewState.resolvingRowIds || typeof placesViewState.resolvingRowIds !== 'object') {
    placesViewState.resolvingRowIds = {};
  }
  if (!placesViewState.pendingResolves || typeof placesViewState.pendingResolves !== 'object') {
    placesViewState.pendingResolves = {};
  }
  if (!placesViewState.rowErrors || typeof placesViewState.rowErrors !== 'object') {
    placesViewState.rowErrors = {};
  }
  if (!placesViewState.dayBatch || typeof placesViewState.dayBatch !== 'object') {
    placesViewState.dayBatch = {};
  }
}

function placesApplyResolvedName(placeKey, name, source, v) {
  if (!placeKey || !name || typeof state === 'undefined' || !state) return false;
  if (!state.placeLabels || typeof state.placeLabels !== 'object' || Array.isArray(state.placeLabels)) {
    state.placeLabels = {};
  }
  const existing = (state.placeLabels[placeKey] && typeof state.placeLabels[placeKey] === 'object')
    ? state.placeLabels[placeKey]
    : {};
  const aliases = new Set(Array.isArray(existing.aliases) ? existing.aliases.filter(Boolean) : []);
  if (v && v.placeId) aliases.add(String(v.placeId).slice(-6));
  const entry = {
    ...existing,
    name: String(name).trim(),
    source: source || existing.source || 'KI',
    updatedAt: new Date().toISOString()
  };
  if (aliases.size) entry.aliases = Array.from(aliases);
  state.placeLabels[placeKey] = entry;
  return true;
}

async function placesResolveRow(date, idx, evt, options = {}) {
  if (evt && typeof evt.stopPropagation === 'function') evt.stopPropagation();
  placesEnsureRowMaps();
  const rowId = `${date}:${idx}`;
  if (placesViewState.resolvingRowIds[rowId]) {
    return { status: 'busy', rowId };
  }
  const map = placesGetVisitMap();
  const list = Array.isArray(map[date]) ? map[date] : [];
  const v = list[idx];
  if (!v || typeof v !== 'object') {
    return { status: 'invalid', rowId };
  }

  const autoApply = Boolean(options.autoApply);
  const silent = Boolean(options.silent);
  const t0 = Date.now();
  const placeKey = placesGetVisitKey(v);
  const rawLabel = placesGetDisplayName(v);
  delete placesViewState.rowErrors[rowId];
  delete placesViewState.pendingResolves[rowId];

  // 1) Fast-Path: Lokales Alias-/Suffix-/Koordinaten-/Cache-Matching (0 ms, keine API-Quota)
  const localHit = placesFindLocalMatch(placeKey, rawLabel, v);
  if (localHit && localHit.name && localHit.name !== rawLabel) {
    const dt = Date.now() - t0;
    if (autoApply && !state?.placeLabels?.[placeKey]?.name) {
      placesApplyResolvedName(placeKey, localHit.name, localHit.source, v);
      placesScheduleSave(false);
      if (typeof console !== 'undefined' && console.debug) console.debug(`[places] Lokal übernommen (${dt} ms): ${localHit.name}`);
      if (!silent) render();
      return { status: 'resolved', rowId, name: localHit.name, source: localHit.source };
    }
    placesViewState.pendingResolves[rowId] = { rowId, placeKey, suggestion: localHit.name, source: localHit.source, durationMs: dt, candidates: [] };
    if (typeof console !== 'undefined' && console.debug) console.debug(`[places] Local-Hit (${dt} ms, ${localHit.matchType}): ${localHit.name}`);
    if (!silent) render();
    return { status: 'pending', rowId, name: localHit.name, source: localHit.source };
  }

  const offline = typeof isAppOffline === 'function'
    ? isAppOffline()
    : (typeof navigator !== 'undefined' && navigator.onLine === false);
  if (offline) {
    const msg = typeof t === 'function' ? t('pl.errOfflineResolve') : 'Offline – Ortsauflösung nicht möglich.';
    placesViewState.rowErrors[rowId] = { rowId, message: msg, kind: 'offline' };
    if (!silent && typeof showToast === 'function') showToast(typeof t === 'function' ? t('pl.toastOfflineLater') : 'Offline – bitte später erneut versuchen');
    if (!silent) render();
    return { status: 'error', kind: 'offline', rowId, message: msg };
  }

  placesViewState.resolvingRowIds[rowId] = true;
  if (!silent) render();

  try {
    let geoName = '';
    let geoTimedOut = false;
    let geoRateLimited = false;
    const hasCoords = v.lat != null && v.lng != null && Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lng));

    // 2) Fast-Path: Reverse-Geocoding mit kurzem Timeout – bei sauberem Treffer KEIN KI-Aufruf!
    if (hasCoords) {
      try {
        geoName = await placesFetchNominatimFast(Number(v.lat), Number(v.lng), PLACES_GEO_TIMEOUT_MS);
      } catch (e) {
        if (e && e.name === 'AbortError') geoTimedOut = true;
        if (e && e.status === 429) geoRateLimited = true;
        console.warn(`[places] Nominatim-Fehler für ${rowId}:`, (e && e.message) || e);
      }
    }

    let suggestion = '';
    let source = '';
    let aiResult = null;

    if (geoName && !placesIsCrypticLabel(geoName)) {
      suggestion = geoName;
      source = 'Geocoding';
    } else if (!geoRateLimited) {
      // 3) Fallback: KI mit vollständigem Kontext (inkl. Place-ID, Zeitfenster, Nachbarn)
      const neighbors = placesBuildNeighborContext(list, idx, 2);
      const timeRange = (v.start || v.end) ? `${v.start || '??:??'}–${v.end || '??:??'}` : '';
      aiResult = await placesResolveViaGemini({
        nominatim: geoName,
        rawLabel,
        shortCode: placesExtractShortCode(rawLabel, v),
        placeId: v.placeId ? String(v.placeId).trim() : '',
        address: v.address ? String(v.address).trim() : '',
        visitType: v.type ? String(v.type).trim() : '',
        lat: hasCoords ? Number(v.lat) : null,
        lng: hasCoords ? Number(v.lng) : null,
        date,
        timeRange,
        durMin: Math.max(0, Number(v.durMin) || 0),
        category: placesCategoryMeta(placesClassifyCategory(v, rawLabel, '')).label,
        neighbors
      });

      if (aiResult && aiResult.ok && aiResult.name) {
        suggestion = aiResult.name;
        source = 'KI';
      } else if (geoName) {
        suggestion = geoName;
        source = 'Geocoding';
      }
    }

    const durationMs = Date.now() - t0;

    if (suggestion) {
      placesCacheSet(placeKey, v, suggestion, source);
      if (autoApply) {
        placesApplyResolvedName(placeKey, suggestion, source, v);
        placesScheduleSave(false);
        if (typeof console !== 'undefined' && console.debug) console.debug(`[places] Auto-applied via ${source} (${durationMs} ms): ${suggestion}`);
        return { status: 'resolved', rowId, name: suggestion, source };
      }
      placesViewState.pendingResolves[rowId] = { rowId, placeKey, suggestion, source, durationMs, candidates: [] };
      if (typeof console !== 'undefined' && console.debug) console.debug(`[places] Resolved via ${source} (${durationMs} ms): ${suggestion}`);
      return { status: 'pending', rowId, name: suggestion, source };
    }

    // Mehrdeutige Kandidaten separat anbieten statt hartem Dead-End
    if (aiResult && aiResult.kind === 'ambiguous' && Array.isArray(aiResult.candidates) && aiResult.candidates.length > 0) {
      placesViewState.pendingResolves[rowId] = {
        rowId,
        placeKey,
        suggestion: '',
        source: typeof t === 'function' ? t('pl.srcAiCandidates') : 'KI · Kandidaten',
        durationMs,
        candidates: aiResult.candidates,
        reason: aiResult.message || (typeof t === 'function' ? t('pl.aiAmbiguous') : 'Mehrere mögliche Orte gefunden.')
      };
      if (!silent && typeof showToast === 'function') showToast(typeof t === 'function' ? t('pl.toastPickCand') : 'Mehrere Kandidaten – bitte auswählen');
      return { status: 'ambiguous', rowId, candidates: aiResult.candidates };
    }

    // Klare Fehlertrennung
    let kind = 'no_match';
    let hint = typeof t === 'function' ? t('pl.errNoPlaceMatch') : 'Kein passender Ort gefunden.';
    if (geoRateLimited || (aiResult && aiResult.kind === 'rate_limit')) {
      kind = 'rate_limit';
      hint = (aiResult && aiResult.message) || (typeof t === 'function' ? t('pl.errRateLimit') : 'Rate-Limit erreicht – kurz warten und erneut versuchen.');
    } else if (geoTimedOut && (!aiResult || aiResult.kind === 'no_match')) {
      kind = 'timeout';
      hint = typeof t === 'function' ? t('pl.errGeoTimeout') : 'Zeitüberschreitung beim Geocoding (3 s).';
    } else if (aiResult && (aiResult.kind === 'timeout' || aiResult.kind === 'api_error' || aiResult.kind === 'config')) {
      kind = aiResult.kind;
      hint = aiResult.message || (typeof t === 'function' ? t('pl.errAiFailed') : 'KI-Auflösung fehlgeschlagen.');
    } else if (!hasCoords && !placesGetGeminiApiKey()) {
      kind = 'config';
      hint = typeof t === 'function' ? t('pl.errNoCoordsNoKey') : 'Keine Koordinaten & kein Gemini-Key hinterlegt.';
    } else if (!hasCoords && v.placeId) {
      kind = 'no_match';
      hint = typeof t === 'function' ? t('pl.errNoMatchNoCoords', { label: rawLabel }) : `Kein Treffer für ${rawLabel} (keine Koordinaten im Eintrag).`;
    } else if (aiResult && aiResult.message) {
      hint = aiResult.message;
    }

    placesViewState.rowErrors[rowId] = { rowId, message: hint, kind };
    if (!silent && typeof showToast === 'function') showToast(hint);
    if (typeof console !== 'undefined' && console.debug) console.debug(`[places] ${kind} (${durationMs} ms): ${hint}`);
    return { status: 'error', kind, rowId, message: hint };
  } catch (err) {
    const msg = typeof t === 'function' ? t('pl.errResolveFailed', { err: err?.message || 'Error' }) : `Auflösung fehlgeschlagen: ${err?.message || 'Fehler'}`;
    console.warn(`[places] Unerwarteter Fehler für ${rowId}:`, err);
    placesViewState.rowErrors[rowId] = { rowId, message: msg, kind: 'api_error' };
    if (!silent && typeof showToast === 'function') showToast(msg);
    return { status: 'error', kind: 'api_error', rowId, message: msg };
  } finally {
    delete placesViewState.resolvingRowIds[rowId];
    if (!silent) render();
  }
}

function placesAcceptResolve(rowId, evt, chosenName = '') {
  if (evt && typeof evt.stopPropagation === 'function') evt.stopPropagation();
  placesEnsureRowMaps();
  const pr = placesViewState.pendingResolves[rowId];
  const name = String(chosenName || (pr && pr.suggestion) || '').trim();
  if (!pr || !pr.placeKey || !name) return;
  const parts = String(rowId).split(':');
  const map = placesGetVisitMap();
  const v = (parts.length === 2 && Array.isArray(map[parts[0]])) ? map[parts[0]][Number(parts[1])] : null;
  placesApplyResolvedName(pr.placeKey, name, pr.source || 'KI', v);
  placesCacheSet(pr.placeKey, v, name, pr.source || 'KI');
  placesScheduleSave(false);
  delete placesViewState.pendingResolves[rowId];
  delete placesViewState.rowErrors[rowId];
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('pl.toastAccepted', { name }) : `Ort übernommen: ${name}`);
  render();
}

function placesDiscardResolve(rowId, evt) {
  if (evt && typeof evt.stopPropagation === 'function') evt.stopPropagation();
  placesEnsureRowMaps();
  delete placesViewState.pendingResolves[rowId];
  delete placesViewState.rowErrors[rowId];
  render();
}

// --- Tages-Batch: Kompletten Tag automatisiert entschlüsseln (idempotent, begrenzte Parallelität) ---

function placesCollectDayTargets(date, dayEntries, placeLabels = {}, rowErrors = {}, opts = {}) {
  const includeErrors = opts.includeErrors !== false;
  const forceAll = Boolean(opts.forceAll);
  const targets = [];
  let skipped = 0;

  (dayEntries || []).forEach(en => {
    if (!en || !en.v) return;
    const rowId = `${date}:${en.idx}`;
    const key = en.key || placesGetVisitKey(en.v);
    const saved = key && placeLabels && placeLabels[key] && placeLabels[key].name;
    const hasResolvedSaved = Boolean(saved && !placesIsCrypticLabel(saved, en.v));
    const hasResolvedLabel = Boolean(en.label && !placesIsCrypticLabel(en.label, en.v));
    const hasError = Boolean(rowErrors && rowErrors[rowId]);

    if (!forceAll && (hasResolvedSaved || (hasResolvedLabel && !(includeErrors && hasError)))) {
      skipped += 1;
      return;
    }
    targets.push({ date, idx: en.idx, rowId, key, label: en.label, v: en.v });
  });

  return { targets, skipped };
}

async function placesResolveDay(date, evt, opts = {}) {
  if (evt && typeof evt.stopPropagation === 'function') evt.stopPropagation();
  placesEnsureRowMaps();
  const cur = placesViewState.dayBatch[date];
  if (cur && cur.running) return;

  const visitMap = placesGetVisitMap();
  const list = Array.isArray(visitMap[date]) ? visitMap[date] : [];
  if (!list.length) return;
  const labels = (typeof state !== 'undefined' && state && state.placeLabels) ? state.placeLabels : {};
  const entries = list.map((v, idx) => {
    const key = placesGetVisitKey(v);
    const lblObj = (key && labels[key] && typeof labels[key] === 'object') ? labels[key] : null;
    const label = (lblObj && lblObj.name) ? lblObj.name : placesGetDisplayName(v);
    return { date, idx, v, key, label };
  });

  const forceAll = Boolean(opts && opts.forceAll);
  const { targets, skipped } = placesCollectDayTargets(date, entries, labels, placesViewState.rowErrors, { includeErrors: true, forceAll });
  if (!targets.length) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('pl.toastDayDone') : 'Alle Orte dieses Tages sind bereits entschlüsselt');
    return;
  }

  const offline = typeof isAppOffline === 'function'
    ? isAppOffline()
    : (typeof navigator !== 'undefined' && navigator.onLine === false);
  if (offline) {
    placesViewState.dayBatch[date] = {
      running: false, done: 0, total: targets.length, ok: 0, failed: targets.length, skipped,
      notice: typeof t === 'function' ? t('pl.dayOffline') : 'Offline – Tag kann nicht entschlüsselt werden.'
    };
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('pl.toastOfflineLater') : 'Offline – bitte später erneut versuchen');
    render();
    return;
  }

  const st = {
    running: true,
    done: 0,
    total: targets.length,
    ok: 0,
    ambiguous: 0,
    failed: 0,
    skipped,
    notice: `0/${targets.length} …`
  };
  placesViewState.dayBatch[date] = st;
  render();

  let cursor = 0;
  let sawRateLimit = false;
  let rateLimitHits = 0;
  const runWorker = async () => {
    while (cursor < targets.length) {
      const target = targets[cursor++];
      if (sawRateLimit) {
        await new Promise(r => setTimeout(r, 1200));
        sawRateLimit = false;
      }
      const res = await placesResolveRow(target.date, target.idx, null, { autoApply: true, silent: true });
      st.done += 1;
      if (res && res.status === 'resolved') st.ok += 1;
      else if (res && (res.status === 'ambiguous' || res.status === 'pending')) st.ambiguous += 1;
      else if (res && res.status === 'error') {
        st.failed += 1;
        if (res.kind === 'rate_limit') {
          sawRateLimit = true;
          rateLimitHits += 1;
        }
      }
      st.notice = st.failed ? (typeof t === 'function' ? t('pl.dayOpenCount', { done: st.done, total: st.total, failed: st.failed }) : `${st.done}/${st.total} · ${st.failed} offen`) : `${st.done}/${st.total}`;
      render();
    }
  };

  try {
    const n = Math.min(PLACES_DAY_CONCURRENCY, targets.length);
    const workers = [];
    for (let i = 0; i < n; i++) workers.push(runWorker());
    await Promise.all(workers);
  } finally {
    st.running = false;
    const parts = [];
    if (st.ok) parts.push(typeof t === 'function' ? t('pl.dayResolved', { n: st.ok }) : `${st.ok} aufgelöst`);
    if (st.ambiguous) parts.push(typeof t === 'function' ? t('pl.dayCheck', { n: st.ambiguous }) : `${st.ambiguous} prüfen`);
    if (st.failed) parts.push(typeof t === 'function' ? t('pl.dayFailed', { n: st.failed }) : `${st.failed} offen/Fehler`);
    if (rateLimitHits > 0) parts.push(`Rate-Limit: ${rateLimitHits}×`);
    st.notice = parts.length ? parts.join(' · ') : (typeof t === 'function' ? t('pl.dayDone') : 'Fertig');
    if (st.ok > 0) placesScheduleSave(true);
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('pl.toastDayResult', { date: placesFmtDateDe(date), notice: st.notice }) : `Tag ${placesFmtDateDe(date)}: ${st.notice}`);
    render();
  }
}

// --- Batch-Ortsauflösung für aktuell gefilterte Einträge (dedupliziert, gechunkt, mit Review) ---

const PLACES_BATCH_CHUNK_SIZE = 5;

function placesCollectBatchCandidates(filteredDays) {
  const byCluster = new Map();
  let totalVisits = 0;

  (filteredDays || []).forEach(day => {
    (day.entries || []).forEach(en => {
      if (!en || !en.v) return;
      if (!placesIsCrypticLabel(en.label, en.v)) return;
      const coordKey = placesCoordClusterKey(en.v);
      const dedupeKey = en.key || coordKey || String(en.label || '').trim();
      if (!dedupeKey) return;
      totalVisits += 1;

      const existing = byCluster.get(dedupeKey);
      if (existing) {
        existing.count += 1;
        return;
      }
      byCluster.set(dedupeKey, {
        key: en.key || dedupeKey,
        coordKey,
        rawLabel: en.label,
        v: en.v,
        date: en.date,
        count: 1,
        catLabel: placesCategoryMeta(en.cat).label
      });
    });
  });

  return { candidates: Array.from(byCluster.values()), totalVisits };
}

function placesIsAnyFilterActive(parsedQuery) {
  if (parsedQuery && parsedQuery.hasDateFilter) return true;
  if (placesViewState.year !== 'all') return true;
  if (placesViewState.fromDate || placesViewState.toDate) return true;
  if (placesViewState.category !== 'all') return true;
  if (String(placesViewState.query || '').trim()) return true;
  return false;
}

function placesOpenBatchConfirmModal() {
  if (placesViewState.batch.running || typeof openModal !== 'function') return;
  const visitMap = placesGetVisitMap();
  const labels = (typeof state !== 'undefined' && state && state.placeLabels) ? state.placeLabels : {};
  const filtered = placesBuildFilteredDays(visitMap, placesViewState, labels);
  if (!placesIsAnyFilterActive(filtered.parsedQuery)) return;
  const { candidates, totalVisits } = placesCollectBatchCandidates(filtered.days);
  if (!candidates.length) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('pl.toastNoCryptic') : 'Keine kryptischen Orte im aktuellen Filter');
    return;
  }
  placesViewState.batch.candidates = candidates;
  const chunks = Math.ceil(candidates.length / PLACES_BATCH_CHUNK_SIZE);
  const hasGemini = Boolean(placesGetGeminiApiKey()) && (typeof isModuleEnabled !== 'function' || isModuleEnabled('ai'));

  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-white">${typeof t === 'function' ? t('pl.batchTitle') : 'Gefilterte Orte auflösen'}</h3>
          <p class="text-xs text-zinc-400 mt-0.5">${typeof t === 'function' ? t('pl.batchSub') : 'Deduplizierter Batch nur für den aktuellen Filter'}</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="${typeof t === 'function' ? t('pl.closeAria') : 'Schließen'}" class="w-8 h-8 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 hover:text-white flex items-center justify-center shrink-0">✕</button>
      </div>
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="rounded-xl bg-zinc-900/80 border border-border p-2.5">
          <div class="text-base font-bold text-cyan-400">${candidates.length}</div>
          <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('pl.batchUnique') : 'Eindeutige Orte'}</div>
        </div>
        <div class="rounded-xl bg-zinc-900/80 border border-border p-2.5">
          <div class="text-base font-bold text-white">${totalVisits}</div>
          <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('pl.batchVisits') : 'Aufenthalte'}</div>
        </div>
        <div class="rounded-xl bg-zinc-900/80 border border-border p-2.5">
          <div class="text-base font-bold text-white">${chunks}</div>
          <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('pl.batchChunks', { n: PLACES_BATCH_CHUNK_SIZE }) : `Chunks (à ${PLACES_BATCH_CHUNK_SIZE})`}</div>
        </div>
      </div>
      <p class="text-[11px] text-zinc-400 leading-relaxed">
        ${typeof t === 'function' ? t('pl.batchSrcPrefix') : 'Quelle:'} <b class="text-zinc-200">${hasGemini ? (typeof t === 'function' ? t('pl.batchSrcAi') : 'KI (Gemini) + OpenStreetMap-Geocoding') : (typeof t === 'function' ? t('pl.batchSrcGeo') : 'OpenStreetMap-Geocoding (Fallback ohne Gemini-Key)')}</b>.
        ${typeof t === 'function' ? t('pl.batchDesc') : 'Ergebnisse werden zuerst im Cache zwischengespeichert und zur Prüfung in einer Review-Liste angezeigt – nichts wird blind überschrieben.'}
      </p>
      <div class="flex items-center justify-end gap-2 pt-1">
        <button type="button" onclick="closeModal()" class="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 transition">${typeof t === 'function' ? t('pl.btnCancel') : 'Abbrechen'}</button>
        <button type="button" onclick="closeModal(); placesRunBatchResolve()" class="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-bold transition">${typeof t === 'function' ? t('pl.btnStartBatch') : 'Auflösung starten'}</button>
      </div>
    </div>
  `);
}

function placesAbortBatchResolve() {
  if (!placesViewState.batch.running) return;
  placesViewState.batch.abort = true;
  placesViewState.batch.notice = typeof t === 'function' ? t('pl.batchAborting') : 'Abbruch angefordert …';
  render();
}

async function placesRunBatchResolve() {
  const b = placesViewState.batch;
  if (b.running) return;
  const offline = typeof isAppOffline === 'function'
    ? isAppOffline()
    : (typeof navigator !== 'undefined' && navigator.onLine === false);
  if (offline) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('pl.batchOffline') : 'Offline – Batch-Auflösung nicht möglich');
    return;
  }
  const queue = Array.isArray(b.candidates) ? b.candidates.slice() : [];
  if (!queue.length) return;

  const t0 = Date.now();
  b.running = true;
  b.abort = false;
  b.done = 0;
  b.total = queue.length;
  b.errors = 0;
  b.results = [];
  b.notice = typeof t === 'function' ? t('pl.batchStarting', { total: queue.length }) : `Starte Fast-Path Batch (0 / ${queue.length}) …`;
  render();

  const updateProgress = () => {
    b.notice = `${typeof t === 'function' ? t('pl.batchProgress', { done: b.done, total: b.total }) : `Löse auf: ${b.done} / ${b.total}`}${b.errors ? (typeof t === 'function' ? t('pl.batchNoMatchSuffix', { n: b.errors }) : ` · ${b.errors} ohne Treffer`) : ''}`;
    const el = typeof document !== 'undefined' ? document.getElementById('placesBatchProgressText') : null;
    if (el) el.textContent = b.notice;
  };

  let cacheHits = 0;
  let geoHits = 0;
  let llmHits = 0;
  const needsLlm = [];

  // Phase 1: Cache (sofort) + paralleles Reverse-Geocoding (Concurrency = 4, 3 s Timeout)
  const uncached = [];
  queue.forEach(cand => {
    const cached = placesCacheGet(cand.key, cand.v);
    if (cached && cached.name && !placesIsCrypticLabel(cached.name)) {
      cacheHits += 1;
      b.results.push({ key: cand.key, rawLabel: cand.rawLabel, suggestion: cached.name, source: `${cached.source} · Cache`, count: cand.count, checked: true });
      b.done += 1;
    } else {
      uncached.push(cand);
    }
  });
  updateProgress();

  let cursor = 0;
  const worker = async () => {
    while (cursor < uncached.length && !b.abort) {
      const cand = uncached[cursor++];
      const v = cand.v || {};
      const hasCoords = v.lat != null && v.lng != null && Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lng));
      let geoName = '';
      if (hasCoords) {
        try {
          geoName = await placesFetchNominatimFast(Number(v.lat), Number(v.lng), PLACES_GEO_TIMEOUT_MS);
        } catch (e) {
          if (e && e.status === 429) {
            await new Promise(r => setTimeout(r, 1200));
          }
        }
      }
      if (geoName && !placesIsCrypticLabel(geoName)) {
        geoHits += 1;
        placesCacheSet(cand.key, v, geoName, 'Geocoding');
        b.results.push({ key: cand.key, rawLabel: cand.rawLabel, suggestion: geoName, source: 'Geocoding', count: cand.count, checked: true });
      } else {
        needsLlm.push({ key: cand.key, rawLabel: cand.rawLabel, v, count: cand.count, lat: hasCoords ? Number(v.lat) : null, lng: hasCoords ? Number(v.lng) : null, nominatim: geoName });
      }
      b.done += 1;
      updateProgress();
    }
  };

  if (uncached.length && !b.abort) {
    const workers = [];
    const n = Math.min(PLACES_BATCH_CONCURRENCY, uncached.length);
    for (let i = 0; i < n; i++) workers.push(worker());
    await Promise.all(workers);
  }

  // Phase 2: Verbleibende unklare Orte gebündelt per KI (bis zu 8 Orte je Request)
  if (needsLlm.length && !b.abort) {
    b.notice = typeof t === 'function' ? t('pl.batchAiPhase', { n: needsLlm.length }) : `KI-Feinauflösung (${needsLlm.length} offen) …`;
    const el = typeof document !== 'undefined' ? document.getElementById('placesBatchProgressText') : null;
    if (el) el.textContent = b.notice;

    for (let i = 0; i < needsLlm.length; i += PLACES_LLM_BATCH_SIZE) {
      if (b.abort) break;
      const chunk = needsLlm.slice(i, i + PLACES_LLM_BATCH_SIZE);
      const mapRes = await placesResolveViaGeminiBatch(chunk);
      chunk.forEach(item => {
        const aiName = mapRes[item.key] || item.nominatim || '';
        if (aiName) {
          const src = mapRes[item.key] ? 'KI' : 'Geocoding';
          if (src === 'KI') llmHits += 1; else geoHits += 1;
          placesCacheSet(item.key, item.v, aiName, src);
          b.results.push({ key: item.key, rawLabel: item.rawLabel, suggestion: aiName, source: src, count: item.count, checked: true });
        } else {
          b.errors += 1;
        }
      });
    }
  }

  const totalMs = Date.now() - t0;
  b.running = false;
  if (typeof console !== 'undefined' && console.debug) {
    console.debug(`[places-batch] fertig in ${totalMs} ms · Cache=${cacheHits}, Geo=${geoHits}, KI=${llmHits}, Fehler=${b.errors}`);
  }
  const tel = `${(totalMs / 1000).toFixed(1)} s · Cache ${cacheHits} · Geo ${geoHits} · KI ${llmHits}`;
  if (b.results.length > 0) {
    b.notice = b.abort
      ? (typeof t === 'function' ? t('pl.batchAborted', { n: b.results.length, tel }) : `Abgebrochen (${b.results.length} Vorschläge · ${tel}).`)
      : (typeof t === 'function' ? t('pl.batchDone', { n: b.results.length, tel, open: b.errors ? t('pl.batchOpenSuffix', { n: b.errors }) : '' }) : `✓ ${b.results.length} Vorschläge (${tel}${b.errors ? ` · ${b.errors} offen` : ''}).`);
    render();
    placesOpenBatchReviewModal();
  } else {
    b.notice = b.abort
      ? (typeof t === 'function' ? t('pl.batchAbortedEmpty') : 'Batch abgebrochen – keine neuen Vorschläge.')
      : (typeof t === 'function' ? t('pl.batchEmpty', { tel, err: b.errors ? t('pl.batchErrSuffix', { n: b.errors }) : '' }) : `Keine neuen Vorschläge (${tel}${b.errors ? ` · ${b.errors} Fehler` : ''}).`);
    render();
  }
}

function placesToggleBatchResult(idx) {
  const item = placesViewState.batch.results[idx];
  if (!item) return;
  item.checked = !item.checked;
  placesOpenBatchReviewModal();
}

function placesOpenBatchReviewModal() {
  if (typeof openModal !== 'function') return;
  const results = placesViewState.batch.results || [];
  if (!results.length) return;
  const selectedCount = results.filter(r => r.checked).length;

  const rowsHtml = results.map((r, idx) => `
    <label class="flex items-start gap-2.5 rounded-xl bg-zinc-950/70 border border-border px-3 py-2 cursor-pointer hover:bg-zinc-900 transition">
      <input type="checkbox" ${r.checked ? 'checked' : ''} onchange="placesToggleBatchResult(${idx})"
        class="mt-0.5 accent-cyan-500 rounded shrink-0" />
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-[10px] font-semibold px-1.5 py-0 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">${placesEsc(r.source)}</span>
          <span class="text-[10px] text-zinc-500">${r.count}×</span>
        </div>
        <div class="text-[11px] text-zinc-400 truncate mt-0.5">${placesEsc(r.rawLabel)}</div>
        <div class="text-xs font-semibold text-white truncate">→ ${placesEsc(r.suggestion)}</div>
      </div>
    </label>
  `).join('');

  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-white">${typeof t === 'function' ? t('pl.reviewTitle', { n: results.length }) : `Ortsvorschläge prüfen (${results.length})`}</h3>
          <p class="text-xs text-zinc-400 mt-0.5">${typeof t === 'function' ? t('pl.reviewSub') : 'Auswahl wird in <code class="text-zinc-300">placeLabels</code> gespeichert &amp; gesynct'}</p>
        </div>
        <button type="button" onclick="placesDiscardBatchReview()" aria-label="${typeof t === 'function' ? t('pl.closeAria') : 'Schließen'}" class="w-8 h-8 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 hover:text-white flex items-center justify-center shrink-0">✕</button>
      </div>
      <div class="space-y-1.5 max-h-[52vh] overflow-y-auto pr-0.5">${rowsHtml}</div>
      <div class="flex items-center justify-between gap-2 pt-1">
        <button type="button" onclick="placesDiscardBatchReview()" class="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-300 transition">${typeof t === 'function' ? t('pl.btnDiscard') : 'Verwerfen'}</button>
        <button type="button" onclick="placesApplyBatchReview()" ${selectedCount === 0 ? 'disabled' : ''}
          class="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-zinc-950 text-xs font-bold transition">
          ${selectedCount === results.length ? (typeof t === 'function' ? t('pl.btnAcceptAll', { n: selectedCount }) : `Alle übernehmen (${selectedCount})`) : (typeof t === 'function' ? t('pl.btnAcceptSel', { n: selectedCount }) : `Auswahl übernehmen (${selectedCount})`)}
        </button>
      </div>
    </div>
  `);
}

function placesDiscardBatchReview() {
  placesViewState.batch.results = [];
  placesViewState.batch.notice = '';
  if (typeof closeModal === 'function') closeModal();
  render();
}

function placesApplyBatchReview() {
  if (typeof state === 'undefined' || !state) return;
  const chosen = (placesViewState.batch.results || []).filter(r => r.checked && r.key && r.suggestion);
  if (!chosen.length) return;
  if (!state.placeLabels || typeof state.placeLabels !== 'object' || Array.isArray(state.placeLabels)) {
    state.placeLabels = {};
  }
  const nowIso = new Date().toISOString();
  chosen.forEach(r => {
    state.placeLabels[r.key] = {
      ...(state.placeLabels[r.key] || {}),
      name: r.suggestion,
      updatedAt: nowIso
    };
  });
  if (typeof saveState === 'function') saveState();
  placesViewState.batch.results = [];
  placesViewState.batch.notice = chosen.length === 1 ? (typeof t === 'function' ? t('pl.batchApplied1') : '✓ 1 Ortsname übernommen & gespeichert.') : (typeof t === 'function' ? t('pl.batchAppliedN', { n: chosen.length }) : `✓ ${chosen.length} Ortsnamen übernommen & gespeichert.`);
  if (typeof closeModal === 'function') closeModal();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('pl.toastBatchApplied', { n: chosen.length }) : `${chosen.length} Orte übernommen`);
  render();
}

async function placesLookupName(placeKey, lat, lng) {
  if (typeof resolvePlaceNameViaNominatim !== 'function') return;
  try {
    const name = await resolvePlaceNameViaNominatim(lat, lng);
    const inp = document.getElementById('placeDetailNameInput');
    if (name && inp) {
      inp.value = name;
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('pl.toastAddrFound') : 'Adresse ermittelt – bitte speichern');
    } else if (typeof showToast === 'function') {
      showToast(typeof t === 'function' ? t('pl.toastAddrMissing') : 'Keine Adresse gefunden');
    }
  } catch (e) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('pl.toastAddrFailed') : 'Adress-Abruf fehlgeschlagen (offline?)');
  }
}

// --- Haupt-Renderer (unter Mehr → Standorte & Reisen) ---

function renderPlacesMoreSection() {
  const visitMap = placesGetVisitMap();
  const labels = (typeof state !== 'undefined' && state && state.placeLabels) ? state.placeLabels : {};
  const allDates = placesGetSortedDates(visitMap);
  const years = placesGetAvailableYears(allDates);
  const mobCo2 = placesGetMobilityCo2Summary();
  const co2On = typeof isModuleEnabled === 'function' ? isModuleEnabled('co2') : true;

  const co2LinkCard = (co2On && typeof co2OpenDashboardModal === 'function') ? `
    <div class="rounded-2xl bg-card border border-border p-3.5 flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 flex items-center justify-center shrink-0">
          ${placesIcon('leaf', 'w-4 h-4')}
        </div>
        <div class="min-w-0">
          <div class="text-xs font-semibold text-white">${typeof t === 'function' ? t('pl.co2Title') : 'Mobilitäts-CO₂e (Read-only)'}</div>
          <div class="text-[11px] text-zinc-400 truncate">
            ${mobCo2.days > 0
              ? (typeof t === 'function' ? t('pl.co2Sub', { km: mobCo2.totalKm.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 0 }), kg: mobCo2.totalKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 1 }), days: mobCo2.days }) : `${mobCo2.totalKm.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 0 })} km · ${mobCo2.totalKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 1 })} kg CO₂e (${mobCo2.days} Tage) – keine Roh-GPS im Ledger`)
              : (typeof t === 'function' ? t('pl.co2Empty') : 'Keine Roh-GPS-Punkte im CO₂-Ledger – Auswertung erfolgt über Tages-km')}
          </div>
        </div>
      </div>
      <button type="button" onclick="co2OpenDashboardModal('${placesEsc(mobCo2.latestYm || '')}')"
        class="shrink-0 px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-semibold text-cyan-300 transition">
        CO₂e →
      </button>
    </div>` : '';

  const hiddenImportInput = `<input id="placesImportFileInput" type="file" accept=".json,.csv,application/json,text/csv" class="hidden" onchange="placesHandleImportFile(event)" />`;

  const syncNoticeHtml = placesViewState.syncStatus === 'MISSING_TABLE'
    ? `<div id="placesSyncStatus" class="rounded-2xl bg-cyan-500/10 border border-cyan-500/30 p-3 text-[11px] text-cyan-200 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span>${typeof t === 'function' ? t('pl.missingTable') : 'Tabelle <code class="text-cyan-100">timeline_visits</code> fehlt in Supabase.'}</span>
          <button type="button" onclick="copyTimelineVisitsSql()" class="px-2 py-0.5 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-100 font-semibold">${typeof t === 'function' ? t('pl.btnCopySql') : 'SQL kopieren'}</button>
        </div>
      </div>`
    : (placesViewState.syncStatus ? `<div id="placesSyncStatus" class="text-[11px] text-zinc-400 px-1">${placesEsc(placesViewState.syncStatus)}</div>` : '');

  const importNoticeHtml = placesViewState.importNotice
    ? `<div class="rounded-xl bg-zinc-900/80 border border-border px-3 py-2 text-[11px] text-zinc-200">${placesEsc(placesViewState.importNotice)}</div>`
    : '';

  if (!allDates.length) {
    return `
      <div class="space-y-4">
        ${hiddenImportInput}
        <div class="flex items-center justify-between gap-2">
          <div>
            <h2 class="text-lg font-semibold text-white inline-flex items-center gap-2">${placesIcon('compass', 'w-5 h-5 text-cyan-400')}<span>${typeof t === 'function' ? t('pl.title') : 'Standorte &amp; Reisen'}</span></h2>
            <p class="text-xs text-zinc-400">${typeof t === 'function' ? t('pl.emptySubtitle') : 'Historische Aufenthalte &amp; Zeitachse'}</p>
          </div>
          <button type="button" onclick="placesSyncCloud('pull')" ${placesViewState.syncBusy ? 'disabled' : ''}
            class="px-3 py-1.5 rounded-xl bg-card hover:bg-cardHover border border-border text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 transition disabled:opacity-50">
            ${placesIcon('cloud', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('pl.btnLoad') : 'Laden'}</span>
          </button>
        </div>
        ${syncNoticeHtml}
        ${importNoticeHtml}
        <div class="rounded-3xl bg-card border border-border p-6 text-center space-y-3">
          <div class="w-12 h-12 mx-auto rounded-2xl bg-zinc-900 border border-border text-cyan-400 flex items-center justify-center">
            ${placesIcon('pin', 'w-6 h-6')}
          </div>
          <div class="space-y-1">
            <h3 class="text-sm font-semibold text-white">${typeof t === 'function' ? t('pl.emptyTitle') : 'Noch keine Standortdaten geladen'}</h3>
            <p class="text-xs text-zinc-400 max-w-sm mx-auto">
              ${typeof t === 'function' ? t('pl.emptyDesc') : 'Lade deine historischen Aufenthalte aus Supabase (<code class="text-zinc-300">timeline_visits</code>) oder importiere eine Google <code class="text-zinc-300">Timeline.json</code> bzw. CSV-Datei (inkl. Deduplizierung).'}
            </p>
          </div>
          <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button type="button" onclick="placesSyncCloud('pull')" ${placesViewState.syncBusy ? 'disabled' : ''}
              class="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 transition">
              ${placesIcon('cloud', 'w-4 h-4')}<span>${typeof t === 'function' ? t('pl.btnLoadCloud') : 'Aus Supabase laden'}</span>
            </button>
            <button type="button" onclick="placesTriggerImport()"
              class="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-bold inline-flex items-center gap-1.5 transition">
              ${placesIcon('map', 'w-4 h-4')}<span>${typeof t === 'function' ? t('pl.btnImportFiles') : 'Timeline.json / CSV importieren'}</span>
            </button>
          </div>
        </div>
        ${co2LinkCard}
      </div>`;
  }

  const filtered = placesBuildFilteredDays(visitMap, placesViewState, labels);
  const topPlaces = placesAggregateTopPlaces(filtered.days);
  const isFilterActive = placesIsAnyFilterActive(filtered.parsedQuery);
  const batchInfo = isFilterActive ? placesCollectBatchCandidates(filtered.days) : { candidates: [], totalVisits: 0 };
  const batch = placesViewState.batch;
  const activeFilterCount = (placesViewState.year !== 'all' ? 1 : 0)
    + (placesViewState.fromDate ? 1 : 0)
    + (placesViewState.toDate ? 1 : 0)
    + (placesViewState.category !== 'all' ? 1 : 0);

  const visibleDays = filtered.days.slice(0, placesViewState.limit);
  const remainingDays = Math.max(0, filtered.days.length - visibleDays.length);

  let bodyHtml = '';
  if (placesViewState.subView === 'top') {
    const visibleTop = topPlaces.slice(0, placesViewState.topLimit);
    const remTop = Math.max(0, topPlaces.length - visibleTop.length);
    bodyHtml = `
      <div class="space-y-2">
        ${visibleTop.length ? visibleTop.map((p, idx) => {
          const meta = placesCategoryMeta(p.cat);
          const safeKey = placesEsc(p.key).replace(/'/g, '&#39;');
          return `
            <button type="button" onclick="placesOpenDetailModal('${safeKey}')"
              class="w-full text-left rounded-2xl bg-card hover:bg-cardHover border border-border p-3.5 flex items-center justify-between gap-3 transition">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-8 h-8 rounded-xl bg-zinc-900 border border-border text-xs font-bold text-cyan-400 flex items-center justify-center shrink-0">${idx + 1}</div>
                <div class="min-w-0">
                  <div class="text-sm font-semibold text-white truncate">${placesEsc(p.label)}</div>
                  <div class="flex items-center gap-1.5 flex-wrap mt-0.5 text-[11px] text-zinc-400">
                    <span class="px-1.5 py-0.2 rounded-md border text-[10px] font-medium ${meta.cls}">${placesEsc(meta.short)}</span>
                    <span>${p.days} ${p.days === 1 ? (typeof t === 'function' ? t('pl.lblDay1') : 'Tag') : (typeof t === 'function' ? t('pl.lblDayN') : 'Tage')} · ${p.visits}×</span>
                    ${p.totalMin > 0 ? `<span>· ${placesEsc(placesFmtDur(p.totalMin))}</span>` : ''}
                  </div>
                </div>
              </div>
              <span class="text-zinc-500 text-lg shrink-0" aria-hidden="true">›</span>
            </button>`;
        }).join('') : `<p class="text-xs text-zinc-500 text-center py-6">${typeof t === 'function' ? t('pl.emptyTop') : 'Keine Orte für den aktuellen Filter.'}</p>`}
        ${remTop > 0 ? `
          <button type="button" onclick="placesLoadMoreTop()"
            class="w-full py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 transition">
            ${typeof t === 'function' ? t('pl.btnMoreTop', { next: Math.min(20, remTop), rem: remTop }) : `Weitere ${Math.min(20, remTop)} von ${remTop} Orten anzeigen`}
          </button>` : ''}
      </div>`;
  } else {
    // Nach Jahr/Monat gruppiert
    let lastYm = '';
    const chunks = [];
    visibleDays.forEach(day => {
      if (day.ym !== lastYm) {
        lastYm = day.ym;
        chunks.push(`<div class="pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">${placesEsc(placesFmtMonthYear(day.ym))}</div>`);
      }
      const rows = day.entries.map(en => {
        const meta = placesCategoryMeta(en.cat);
        const timeRange = (en.v.start || en.v.end) ? `${en.v.start || '??:??'}–${en.v.end || '??:??'}` : (typeof t === 'function' ? t('pl.lblTag') : 'Tag');
        const safeKey = placesEsc(en.key).replace(/'/g, '&#39;');
        const rowId = `${en.date}:${en.idx}`;
        const isCryptic = placesIsCrypticLabel(en.label, en.v);
        const isBusy = Boolean(placesViewState.resolvingRowIds && placesViewState.resolvingRowIds[rowId]);
        const pending = (placesViewState.pendingResolves && placesViewState.pendingResolves[rowId])
          ? placesViewState.pendingResolves[rowId]
          : null;
        const rowErr = (placesViewState.rowErrors && placesViewState.rowErrors[rowId])
          ? placesViewState.rowErrors[rowId]
          : null;
        const btnCls = isBusy
          ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300 opacity-80 cursor-wait'
          : (isCryptic
            ? 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-500/40 text-cyan-300'
            : 'bg-zinc-900/70 hover:bg-zinc-800 border-border text-zinc-400 hover:text-cyan-300');
        const btnContent = isBusy
          ? `<span class="inline-block w-3 h-3 rounded-full border-2 border-cyan-300 border-t-transparent animate-spin" aria-hidden="true"></span>`
          : placesIcon('sparkles', 'w-3.5 h-3.5');
        const errTone = (rowErr && (rowErr.kind === 'no_match' || rowErr.kind === 'ambiguous'))
          ? 'bg-cyan-500/10 border-cyan-500/25 text-cyan-200'
          : 'bg-rose-500/10 border-rose-500/25 text-rose-300';

        const pendingHtml = pending ? (
          pending.candidates && pending.candidates.length
            ? `<div class="px-3 py-2 bg-cyan-500/10 border-t border-cyan-500/25 space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[10px] uppercase tracking-wider text-cyan-300/90 font-semibold">${placesEsc(pending.source)} · ${placesEsc(pending.reason || (typeof t === 'function' ? t('pl.pickCand') : 'Kandidat wählen'))}</span>
                  <button type="button" onclick="placesDiscardResolve('${rowId}', event)"
                    class="px-2 py-0.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 text-[10px] font-semibold transition">${typeof t === 'function' ? t('pl.btnClose') : 'Schließen'}</button>
                </div>
                <div class="flex flex-wrap gap-1.5">
                  ${pending.candidates.map(c => {
                    const safeCand = placesEsc(c).replace(/'/g, '&#39;');
                    return `<button type="button" onclick="placesAcceptResolve('${rowId}', event, '${safeCand}')"
                      class="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-500/40 text-cyan-100 text-[11px] font-semibold transition">${placesEsc(c)}</button>`;
                  }).join('')}
                </div>
              </div>`
            : `<div class="px-3 py-2 bg-cyan-500/10 border-t border-cyan-500/25 flex items-center justify-between gap-2 flex-wrap">
                <div class="min-w-0 flex-1">
                  <span class="text-[10px] uppercase tracking-wider text-cyan-300/90 font-semibold">${placesEsc(pending.source)}${pending.durationMs != null ? ` · ${pending.durationMs} ms` : ''}</span>
                  <div class="text-xs font-semibold text-white truncate">${placesEsc(pending.suggestion)}</div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button type="button" onclick="placesAcceptResolve('${rowId}', event)"
                    class="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-[11px] font-bold transition">${typeof t === 'function' ? t('pl.btnApply') : 'Übernehmen'}</button>
                  <button type="button" onclick="placesDiscardResolve('${rowId}', event)"
                    class="px-2 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 text-[11px] font-semibold transition">${typeof t === 'function' ? t('pl.btnDiscard') : 'Verwerfen'}</button>
                </div>
              </div>`
        ) : '';

        return `
          <div class="rounded-xl bg-zinc-950/60 border border-border/80 overflow-hidden">
            <div class="flex items-center justify-between gap-2 px-3 py-2 hover:bg-zinc-900/70 transition">
              <button type="button" onclick="placesOpenDetailModal('${safeKey}', '${en.date}', ${en.idx})"
                class="min-w-0 flex-1 text-left">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-[11px] font-mono text-zinc-400 tabular-nums">${placesEsc(timeRange)}</span>
                  <span class="px-1.5 py-0 rounded-md border text-[10px] font-medium ${meta.cls}">${placesEsc(meta.short)}</span>
                  ${en.durMin > 0 ? `<span class="text-[10px] text-zinc-500">${placesEsc(placesFmtDur(en.durMin))}</span>` : ''}
                </div>
                <div class="text-xs font-semibold text-white truncate mt-0.5">${placesEsc(en.label)}</div>
                ${en.note ? `<div class="text-[10px] text-cyan-300/90 truncate mt-0.5">${placesEsc(en.note)}</div>` : ''}
              </button>
              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" onclick="placesResolveRow('${en.date}', ${en.idx}, event)"
                  ${isBusy ? 'disabled' : ''}
                  aria-label="${typeof t === 'function' ? t('pl.rowAiAria') : 'Ort per KI ermitteln'}"
                  title="${isCryptic ? (typeof t === 'function' ? t('pl.rowAiAria') : 'Ort per KI ermitteln') : (typeof t === 'function' ? t('pl.rowAiRecheck') : 'Ort per KI prüfen / neu ermitteln')}"
                  class="w-7 h-7 rounded-lg border flex items-center justify-center transition ${btnCls}">
                  ${btnContent}
                </button>
                <button type="button" onclick="placesOpenDetailModal('${safeKey}', '${en.date}', ${en.idx})"
                  aria-label="${typeof t === 'function' ? t('pl.detailsAria') : 'Details öffnen'}"
                  class="text-zinc-600 hover:text-zinc-300 text-base leading-none px-0.5">›</button>
              </div>
            </div>
            ${pendingHtml}
            ${rowErr ? `
              <div class="px-3 py-1.5 border-t text-[11px] ${errTone}">
                ${placesEsc(rowErr.message)}
              </div>` : ''}
          </div>`;
      }).join('');

      const dayTargets = placesCollectDayTargets(day.date, day.entries, labels, placesViewState.rowErrors, { includeErrors: true });
      const dayBatchState = (placesViewState.dayBatch && placesViewState.dayBatch[day.date]) ? placesViewState.dayBatch[day.date] : null;
      const dayBtnHtml = dayBatchState && dayBatchState.running
        ? `<button type="button" disabled
            aria-label="${typeof t === 'function' ? t('pl.dayBusyAria', { notice: placesEsc(dayBatchState.notice) }) : `Tag wird entschlüsselt (${placesEsc(dayBatchState.notice)})`}"
            class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-[10px] font-semibold text-cyan-300 opacity-80 cursor-wait shrink-0 whitespace-nowrap">
            <span class="inline-block w-2.5 h-2.5 rounded-full border-2 border-cyan-300 border-t-transparent animate-spin" aria-hidden="true"></span>
            <span>${placesEsc(dayBatchState.notice)}</span>
          </button>`
        : (dayTargets.targets.length > 0
          ? `<button type="button" onclick="placesResolveDay('${day.date}', event)"
              title="${typeof t === 'function' ? t('pl.dayBtnTitle') : 'Alle offenen und fehlgeschlagenen Orte dieses Tages entschlüsseln'}"
              aria-label="${typeof t === 'function' ? t('pl.dayBtnLabel', { n: dayTargets.targets.length }) : `Tag entschlüsseln (${dayTargets.targets.length})`}"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-[10px] font-semibold text-cyan-300 transition shrink-0 whitespace-nowrap">
              ${placesIcon('sparkles', 'w-3 h-3')}<span>${typeof t === 'function' ? t('pl.dayBtnLabel', { n: dayTargets.targets.length }) : `Tag entschlüsseln (${dayTargets.targets.length})`}</span>
            </button>`
          : `<button type="button" onclick="placesResolveDay('${day.date}', event, { forceAll: true })"
              title="${typeof t === 'function' ? t('pl.dayRecheckTitle') : 'Alle Orte dieses Tages erneut prüfen / entschlüsseln'}"
              aria-label="${typeof t === 'function' ? t('pl.dayRecheckTitle') : 'Tag erneut prüfen / entschlüsseln'}"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 border border-border text-[10px] font-medium text-zinc-400 hover:text-cyan-300 transition shrink-0 whitespace-nowrap">
              ${placesIcon('sparkles', 'w-3 h-3')}<span>${typeof t === 'function' ? t('pl.dayRecheckLabel') : 'Tag prüfen'}</span>
            </button>`);

      chunks.push(`
        <div class="rounded-2xl bg-card border border-border p-3 space-y-2">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="min-w-0 flex items-baseline gap-1.5 flex-wrap">
              <span class="text-xs font-semibold text-white whitespace-nowrap">${placesEsc(placesFmtDateDe(day.date))}</span>
              <span class="text-[10px] text-zinc-500 whitespace-nowrap">${day.entries.length} ${day.entries.length === 1 ? (typeof t === 'function' ? t('pl.visit1') : 'Aufenthalt') : (typeof t === 'function' ? t('pl.visitN') : 'Aufenthalte')}${day.totalMin > 0 ? ` · ${placesEsc(placesFmtDur(day.totalMin))}` : ''}</span>
            </div>
            ${dayBtnHtml}
          </div>
          ${dayBatchState && !dayBatchState.running && dayBatchState.notice ? `<div class="text-[10px] text-zinc-400 px-0.5">${placesEsc(dayBatchState.notice)}</div>` : ''}
          <div class="space-y-1.5">${rows}</div>
        </div>`);
    });

    bodyHtml = `
      <div class="space-y-2">
        ${visibleDays.length ? chunks.join('') : `<p class="text-xs text-zinc-500 text-center py-6">${typeof t === 'function' ? t('pl.emptyTimeline') : 'Keine Aufenthalte für die aktuelle Suche/Filterung.'}</p>`}
        ${remainingDays > 0 ? `
          <button type="button" onclick="placesLoadMore()"
            class="w-full py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 transition">
            ${typeof t === 'function' ? t('pl.btnMoreDays', { next: Math.min(25, remainingDays), rem: remainingDays }) : `Mehr laden (${Math.min(25, remainingDays)} weitere · ${remainingDays} offen)`}
          </button>` : ''}
      </div>`;
  }

  return `
    <div class="space-y-3.5">
      ${hiddenImportInput}
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h2 class="text-lg font-semibold text-white inline-flex items-center gap-2">${placesIcon('compass', 'w-5 h-5 text-cyan-400')}<span>${typeof t === 'function' ? t('pl.title') : 'Standorte &amp; Reisen'}</span></h2>
          <p class="text-xs text-zinc-400 truncate">${typeof t === 'function' ? t('pl.headerRange', { days: allDates.length.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE')), from: allDates[0].slice(0, 4), to: allDates[allDates.length - 1].slice(0, 4) }) : `${allDates.length.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} Tage · ${allDates[0].slice(0, 4)}–${allDates[allDates.length - 1].slice(0, 4)}`}</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="placesTriggerImport()" title="${typeof t === 'function' ? t('pl.importTitle') : 'Timeline.json oder CSV importieren'}"
            class="px-2.5 py-1.5 rounded-xl bg-card hover:bg-cardHover border border-border text-xs font-semibold text-zinc-200 transition">Import</button>
          <button type="button" onclick="placesSyncCloud('both')" ${placesViewState.syncBusy ? 'disabled' : ''} title="${typeof t === 'function' ? t('pl.syncTitle') : 'Mit Supabase (timeline_visits) synchronisieren'}"
            class="px-2.5 py-1.5 rounded-xl bg-card hover:bg-cardHover border border-border text-xs font-semibold text-zinc-200 inline-flex items-center gap-1 transition disabled:opacity-50">${placesIcon('cloud', 'w-3.5 h-3.5')}<span>Sync</span></button>
        </div>
      </div>

      ${syncNoticeHtml}
      ${importNoticeHtml}

      <div class="grid grid-cols-3 gap-2">
        <div class="rounded-2xl bg-card border border-border p-3 text-center">
          <div class="text-base font-bold text-white">${filtered.days.length.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))}</div>
          <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('pl.lblDays') : 'Tage'}</div>
        </div>
        <div class="rounded-2xl bg-card border border-border p-3 text-center">
          <div class="text-base font-bold text-white">${filtered.totalVisits.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))}</div>
          <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('pl.batchVisits') : 'Aufenthalte'}</div>
        </div>
        <div class="rounded-2xl bg-card border border-border p-3 text-center">
          <div class="text-base font-bold text-cyan-400">${topPlaces.length.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))}</div>
          <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('pl.lblPlaces') : 'Orte'}</div>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <div class="flex-1 min-w-0 relative">
          <input id="placesSearchInput" type="search" value="${placesEsc(placesViewState.query)}"
            oninput="placesSetQuery(this.value)"
            placeholder="${typeof t === 'function' ? t('pl.searchPh') : 'Ort, Monat/Jahr (z. B. Januar 2025, Q1 2025) oder Notiz …'}"
            class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500/50" />
        </div>
        <button type="button" onclick="placesToggleFilters()"
          class="shrink-0 px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition ${placesViewState.showFilters || activeFilterCount > 0 ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300' : 'bg-card border-border text-zinc-300 hover:bg-cardHover'}">
          <span>${typeof t === 'function' ? t('pl.btnFilterShort') : 'Filter'}</span>${activeFilterCount > 0 ? `<span class="px-1.5 py-0 rounded-md bg-cyan-500/25 text-[10px]">${activeFilterCount}</span>` : ''}
        </button>
      </div>

      ${(filtered.parsedQuery && filtered.parsedQuery.hasDateFilter) ? `
        <div class="flex items-center gap-1.5 flex-wrap px-0.5">
          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-[11px] font-medium text-cyan-300">
            ${placesIcon('calendar', 'w-3 h-3')}<span>${placesEsc(filtered.parsedQuery.label)}</span>
          </span>
          ${filtered.parsedQuery.text ? `
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-zinc-900 border border-border text-[11px] font-medium text-zinc-200">
              ${placesIcon('search', 'w-3 h-3 text-zinc-400')}<span>${placesEsc(filtered.parsedQuery.text)}</span>
            </span>` : ''}
          <button type="button" onclick="placesClearQuery()" aria-label="${typeof t === 'function' ? t('pl.clearSearchAria') : 'Suchfilter löschen'}"
            class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] text-zinc-400 hover:text-white transition">×</button>
        </div>` : ''}

      ${batch.running ? `
        <div class="rounded-2xl bg-cyan-500/10 border border-cyan-500/30 px-3 py-2 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="inline-block w-3.5 h-3.5 rounded-full border-2 border-cyan-300 border-t-transparent animate-spin shrink-0" aria-hidden="true"></span>
            <span id="placesBatchProgressText" class="text-[11px] font-medium text-cyan-200 truncate">${placesEsc(batch.notice)}</span>
          </div>
          <button type="button" onclick="placesAbortBatchResolve()" class="shrink-0 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-[11px] font-semibold text-rose-200 transition">${typeof t === 'function' ? t('pl.btnCancel') : 'Abbrechen'}</button>
        </div>` : (isFilterActive && batchInfo.candidates.length > 0 ? `
        <div class="flex items-center justify-between gap-2">
          <button type="button" onclick="placesOpenBatchConfirmModal()"
            class="flex-1 sm:flex-initial px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-xs font-semibold text-cyan-300 inline-flex items-center justify-center gap-1.5 transition">
            ${placesIcon('sparkles', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('pl.btnResolveFiltered', { n: batchInfo.candidates.length }) : `Gefilterte Orte per KI auflösen (${batchInfo.candidates.length})`}</span>
          </button>
          ${batch.results.length > 0 ? `<button type="button" onclick="placesOpenBatchReviewModal()" class="shrink-0 px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-semibold text-zinc-200 transition">Review (${batch.results.length})</button>` : ''}
        </div>` : (batch.notice ? `<div class="text-[11px] text-zinc-400 px-1 flex items-center justify-between gap-2"><span>${placesEsc(batch.notice)}</span>${batch.results.length > 0 ? `<button type="button" onclick="placesOpenBatchReviewModal()" class="text-cyan-300 hover:underline font-semibold">${typeof t === 'function' ? t('pl.btnOpenReview') : 'Review öffnen'}</button>` : ''}</div>` : ''))}

      ${placesViewState.showFilters ? `
        <div class="rounded-2xl bg-card border border-border p-3 space-y-3">
          <div class="space-y-1.5">
            <div class="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">${typeof t === 'function' ? t('pl.lblYear') : 'Jahr'}</div>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" onclick="placesSetYear('all')" class="px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition ${placesViewState.year === 'all' ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300' : 'bg-zinc-900 border-border text-zinc-400 hover:text-white'}">${typeof t === 'function' ? t('pl.optAll') : 'Alle'}</button>
              ${years.map(y => `<button type="button" onclick="placesSetYear('${y}')" class="px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition ${placesViewState.year === y ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300' : 'bg-zinc-900 border-border text-zinc-400 hover:text-white'}">${y}</button>`).join('')}
            </div>
          </div>
          <div class="space-y-1.5">
            <div class="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">${typeof t === 'function' ? t('pl.lblCategory') : 'Kategorie'}</div>
            <div class="flex flex-wrap gap-1.5">
              ${[
                { id: 'all', label: typeof t === 'function' ? t('pl.optAll') : 'Alle' },
                { id: 'trip', label: typeof t === 'function' ? t('pl.catTripShort') : 'Reise / Ort' },
                { id: 'work', label: typeof t === 'function' ? t('pl.work') : 'Arbeit' },
                { id: 'home', label: typeof t === 'function' ? t('pl.home') : 'Zuhause' }
              ].map(c => `<button type="button" onclick="placesSetCategory('${c.id}')" class="px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition ${placesViewState.category === c.id ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300' : 'bg-zinc-900 border-border text-zinc-400 hover:text-white'}">${c.label}</button>`).join('')}
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">${typeof t === 'function' ? t('pl.lblFrom') : 'Von'}</label>
              <input type="date" value="${placesEsc(placesViewState.fromDate)}" onchange="placesSetDateRange('from', this.value)"
                class="w-full px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500/50" />
            </div>
            <div>
              <label class="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">${typeof t === 'function' ? t('pl.lblTo') : 'Bis'}</label>
              <input type="date" value="${placesEsc(placesViewState.toDate)}" onchange="placesSetDateRange('to', this.value)"
                class="w-full px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500/50" />
            </div>
          </div>
          ${(activeFilterCount > 0 || placesViewState.query) ? `
            <div class="flex justify-end">
              <button type="button" onclick="placesResetFilters()" class="text-[11px] font-semibold text-cyan-300 hover:underline">${typeof t === 'function' ? t('pl.btnResetFilters') : 'Filter zurücksetzen'}</button>
            </div>` : ''}
        </div>` : ''}

      <div class="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-zinc-900 border border-border">
        <button type="button" onclick="placesSetSubView('timeline')"
          class="py-2 rounded-xl text-xs font-semibold transition inline-flex items-center justify-center gap-1.5 ${placesViewState.subView === 'timeline' ? 'bg-cyan-500 text-zinc-950' : 'text-zinc-400 hover:text-white'}">
          ${placesIcon('calendar', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('pl.tabTimeline') : 'Zeitachse'}</span>
        </button>
        <button type="button" onclick="placesSetSubView('top')"
          class="py-2 rounded-xl text-xs font-semibold transition inline-flex items-center justify-center gap-1.5 ${placesViewState.subView === 'top' ? 'bg-cyan-500 text-zinc-950' : 'text-zinc-400 hover:text-white'}">
          ${placesIcon('pin', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('pl.tabTop') : 'Häufigste Orte'}</span>
        </button>
      </div>

      ${bodyHtml}

      ${co2LinkCard}
    </div>`;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    placesClassifyCategory,
    placesBuildFilteredDays,
    placesAggregateTopPlaces,
    placesDashboardTileSummary,
    placesGetMobilityCo2Summary,
    placesDedupeMergeVisits,
    placesParseSimpleCsvToVisits,
    placesIsCrypticLabel,
    placesCoordClusterKey,
    placesParseQuery,
    placesCollectBatchCandidates,
    placesExtractShortCode,
    placesFindLocalMatch,
    placesBuildNeighborContext,
    placesParseGeminiPlaceResponse,
    placesCollectDayTargets
  };
}
