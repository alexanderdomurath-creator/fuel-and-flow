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
  pendingResolve: null, // { rowId, placeKey, suggestion, source, durationMs }
  rowError: null,       // { rowId, message }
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
const PLACES_LLM_TIMEOUT_MS = 6000;
const PLACES_BATCH_CONCURRENCY = 4;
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
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1&accept-language=de`;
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
  if (v && v.placeId && s === String(v.placeId).trim()) return true;
  return false;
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
      labels.push(`${PLACES_MONTH_NAMES_DE[foundMonth - 1]} (alle Jahre)`);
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
  if (m < 60) return `${m} Min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r > 0 ? `${h} Std ${r} Min` : `${h} Std`;
}

function placesFmtDateDe(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return String(iso || '');
  const [y, m, d] = String(iso).split('-').map(Number);
  const wd = PLACES_WEEKDAYS_SHORT_DE[new Date(y, m - 1, d).getDay()] || '';
  return `${wd}, ${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}

function placesFmtMonthYear(ym) {
  if (!/^\d{4}-\d{2}$/.test(String(ym || ''))) return String(ym || '');
  const [y, m] = String(ym).split('-').map(Number);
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
  if (!v || typeof v !== 'object') return 'Unbekannter Ort';
  const key = placesGetVisitKey(v);
  const lbl = placesGetLabelObj(key);
  if (lbl && lbl.name) return lbl.name;
  if (v.name) return String(v.name);
  const t = String(v.type || '').toUpperCase();
  if (t === 'INFERRED_HOME' || t === 'HOME') return 'Zuhause';
  if (t === 'INFERRED_WORK' || t === 'WORK') return 'Arbeit';
  if (v.lat != null && v.lng != null) return `${Number(v.lat).toFixed(4)}, ${Number(v.lng).toFixed(4)}`;
  return 'Unbekannter Ort';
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
  if (cat === 'home') return { label: 'Alltag / Wohnort', short: 'Zuhause', cls: 'bg-zinc-800/90 text-zinc-300 border-zinc-700/80' };
  if (cat === 'work') return { label: 'Arbeit / Projekt', short: 'Arbeit', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' };
  return { label: 'Aufenthalt / Reise', short: 'Reise / Ort', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' };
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
    return { days: 0, visits: 0, range: '', lastPlace: '', sub: 'Noch keine Standortdaten · Import & Sync' };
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
    `${visits.toLocaleString('de-DE')} Aufenthalte`,
    range
  ];
  if (lastPlace) parts.push(`zuletzt: ${lastPlace}`);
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
    placesViewState.syncStatus = 'Offline – lokale Daten bleiben verfügbar.';
    render();
    return;
  }
  placesViewState.syncBusy = true;
  placesViewState.syncStatus = 'Synchronisiere mit Supabase …';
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
        throw new Error((pullRes && (pullRes.message || pullRes.reason || `HTTP ${pullRes.status}`)) || 'Abruf fehlgeschlagen');
      }
      pulled = Number(pullRes.count) || 0;
    }
    if ((direction === 'push' || direction === 'both') && typeof syncTimelineVisitsToCloud === 'function') {
      const pushRes = await syncTimelineVisitsToCloud(null, (done, total) => {
        placesViewState.syncStatus = `Sichere Tage … ${done}/${total}`;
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
        throw new Error((pushRes && (pushRes.message || pushRes.reason || `HTTP ${pushRes.status}`)) || 'Upload fehlgeschlagen');
      }
      pushed = Number(pushRes.uploaded) || 0;
    }
    placesViewState.syncStatus = `✓ Sync abgeschlossen (${pulled} Tage geladen, ${pushed} gesichert).`;
  } catch (err) {
    placesViewState.syncStatus = `Sync-Fehler: ${err?.message || String(err)} (lokaler Stand aktiv)`;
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
        placesViewState.importNotice = 'CSV konnte nicht gelesen werden (erwartet mindestens Spalte „date“ im Format JJJJ-MM-TT).';
        render();
        return;
      }
      if (!state.timelineVisits || typeof state.timelineVisits !== 'object') state.timelineVisits = {};
      const res = placesDedupeMergeVisits(state.timelineVisits, parsed);
      if (typeof saveState === 'function') saveState();
      placesViewState.importNotice = `✓ CSV importiert: ${res.added} neue Aufenthalte (${res.skipped} Duplikate übersprungen).`;
      render();
      return;
    }

    if (typeof importGoogleTimelineJson === 'function') {
      placesViewState.importNotice = 'Importiere Timeline.json …';
      render();
      await importGoogleTimelineJson(event);
      placesViewState.importNotice = '✓ Timeline.json verarbeitet.';
      render();
      return;
    }

    placesViewState.importNotice = 'Timeline-Importer nicht verfügbar.';
    render();
  } catch (err) {
    placesViewState.importNotice = `Import-Fehler: ${err?.message || String(err)}`;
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
  const lng = (sample && sample.lng != null) ? Number(agg ? agg.lng : null) : null;
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
  const mapsUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`
    : ((agg && agg.placeId) ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(displayName)}&query_place_id=${encodeURIComponent(agg.placeId)}` : '');
  const safeKey = placesEsc(placeKey).replace(/'/g, '&#39;');

  const sampleInfo = sample ? `
    <div class="rounded-xl bg-zinc-950/70 border border-border p-3 text-xs space-y-1">
      <div class="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Ausgewählter Aufenthalt</div>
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
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="w-8 h-8 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 hover:text-white flex items-center justify-center shrink-0">✕</button>
      </div>

      ${sampleInfo}

      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="rounded-xl bg-zinc-900/80 border border-border p-2.5">
          <div class="text-sm font-bold text-white">${agg ? agg.visits.toLocaleString('de-DE') : '—'}</div>
          <div class="text-[10px] text-zinc-400">Besuche</div>
        </div>
        <div class="rounded-xl bg-zinc-900/80 border border-border p-2.5">
          <div class="text-sm font-bold text-white">${agg ? agg.days.toLocaleString('de-DE') : '—'}</div>
          <div class="text-[10px] text-zinc-400">Tage</div>
        </div>
        <div class="rounded-xl bg-zinc-900/80 border border-border p-2.5">
          <div class="text-sm font-bold text-white">${agg && agg.totalMin > 0 ? placesEsc(placesFmtDur(agg.totalMin)) : '—'}</div>
          <div class="text-[10px] text-zinc-400">Gesamt</div>
        </div>
      </div>

      ${hasCoords || (agg && agg.firstDate) ? `
        <div class="rounded-xl bg-zinc-950/60 border border-border p-3 space-y-1.5 text-xs">
          ${agg && agg.firstDate ? `<div class="flex justify-between gap-2"><span class="text-zinc-400">Zeitraum</span><span class="text-zinc-200 font-medium">${placesEsc(placesFmtDateDe(agg.firstDate))} – ${placesEsc(placesFmtDateDe(agg.lastDate))}</span></div>` : ''}
          ${hasCoords ? `<div class="flex justify-between gap-2"><span class="text-zinc-400">Koordinaten</span><span class="text-zinc-200 font-mono text-[11px]">${lat.toFixed(5)}, ${lng.toFixed(5)}</span></div>` : ''}
          ${mapsUrl ? `<a href="${mapsUrl}" target="_blank" rel="noopener" class="mt-1 inline-flex items-center gap-1.5 text-amber-300 hover:underline text-[11px] font-semibold">${placesIcon('map', 'w-3.5 h-3.5')}<span>In Google Maps öffnen</span></a>` : ''}
        </div>` : ''}

      <div class="space-y-2.5 pt-1">
        <div>
          <label class="block text-[11px] font-semibold text-zinc-400 mb-1">Ortsname</label>
          <input id="placeDetailNameInput" type="text" value="${placesEsc(lblObj.name || '')}" placeholder="${placesEsc(displayName)}"
            class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500/50" />
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-zinc-400 mb-1">Kategorie</label>
          <select id="placeDetailCatSelect" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500/50">
            <option value="" ${!lblObj.category ? 'selected' : ''}>Automatisch (${placesEsc(catMeta.short)})</option>
            <option value="home" ${lblObj.category === 'home' ? 'selected' : ''}>Alltag / Wohnort</option>
            <option value="work" ${lblObj.category === 'work' ? 'selected' : ''}>Arbeit / Projekt</option>
            <option value="trip" ${lblObj.category === 'trip' ? 'selected' : ''}>Aufenthalt / Reise</option>
          </select>
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-zinc-400 mb-1">Notiz</label>
          <textarea id="placeDetailNoteInput" rows="2" placeholder="Optional: Reiseanlass, Projekt, Hinweis …"
            class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500/50">${placesEsc(noteVal)}</textarea>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="closeModal(); placesFilterByPlace('${placesEsc(displayName).replace(/'/g, '&#39;')}')"
            class="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 transition">Filtern</button>
          ${hasCoords && typeof resolvePlaceNameViaNominatim === 'function' ? `
            <button type="button" onclick="placesLookupName('${safeKey}', ${lat}, ${lng})"
              class="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 inline-flex items-center gap-1 transition">${placesIcon('sparkles', 'w-3.5 h-3.5 text-amber-400')}<span>Adresse</span></button>
          ` : ''}
        </div>
        <button type="button" onclick="placesSaveDetail('${safeKey}')"
          class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold transition">Speichern</button>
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
  if (typeof showToast === 'function') showToast('Standort gespeichert');
  render();
}

// --- KI-Ortsauflösung pro Zeile (kein Batch-Spam, mit Cache & Bestätigung) ---

function placesGetGeminiApiKey() {
  try {
    const k = typeof GEMINI_KEY_STORAGE !== 'undefined' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key';
    if (typeof localStorage !== 'undefined') return String(localStorage.getItem(k) || '').trim();
  } catch (e) {}
  return '';
}

async function placesResolveViaGemini(ctx) {
  const apiKey = placesGetGeminiApiKey();
  if (!apiKey) return '';
  if (typeof isModuleEnabled === 'function' && !isModuleEnabled('ai')) return '';
  const models = placesGetOrderedGeminiModels();

  const lines = [
    'Ermittle für diesen Standort-Aufenthalt genau EINE kurze, gut lesbare deutsche Ortsbezeichnung oder Adresse (z. B. "Wittinger Straße 115, Celle" oder "Hauptbahnhof München").',
    'Antworte ausschließlich mit der Bezeichnung in einer einzigen Zeile – ohne Anführungszeichen, ohne Erklärung, ohne Aufzählung.',
    ctx.nominatim ? `Reverse-Geocoding-Treffer: ${ctx.nominatim}` : '',
    ctx.rawLabel ? `Rohlabel / ID: ${ctx.rawLabel}` : '',
    (ctx.lat != null && ctx.lng != null) ? `Koordinaten: ${ctx.lat.toFixed(5)}, ${ctx.lng.toFixed(5)}` : '',
    ctx.date ? `Datum/Zeit: ${ctx.date} ${ctx.timeRange || ''}`.trim() : '',
    ctx.category ? `Kategorie: ${ctx.category}` : '',
    ctx.neighbors ? `Nachbaraufenthalte am selben Tag: ${ctx.neighbors}` : ''
  ].filter(Boolean).join('\n');

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await placesFetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: lines }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 60 }
        })
      }, PLACES_LLM_TIMEOUT_MS);
      if (res.status === 404) {
        placesDeadGeminiModels.add(model);
        continue;
      }
      if (res.status === 429) {
        // Rate limit – sofort abbrechen statt alle weiteren Modelle abzufragen
        return '';
      }
      if (!res.ok) continue;
      const data = await res.json();
      const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      const cleaned = String(txt || '').trim().split(/\r?\n/)[0].replace(/^["„']|["“']$/g, '').trim();
      if (cleaned && cleaned.length >= 2 && cleaned.length <= 120) {
        placesWorkingGeminiModel = model;
        return cleaned;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return '';
    }
  }
  return '';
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
    lat: it.lat != null ? Number(it.lat.toFixed(5)) : null,
    lng: it.lng != null ? Number(it.lng.toFixed(5)) : null,
    geo: it.nominatim || ''
  }));

  const prompt = [
    'Ermittle für jeden Eintrag eine kurze, gut lesbare deutsche Ortsbezeichnung oder Adresse.',
    'Antworte ausschließlich als JSON-Objekt im Format {"0":"Ort A","1":"Ort B"} ohne Markdown oder Erklärtext.',
    JSON.stringify(payload)
  ].join('\n');

  const models = placesGetOrderedGeminiModels();
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await placesFetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 400, responseMimeType: 'application/json' }
        })
      }, PLACES_LLM_TIMEOUT_MS + 2000);
      if (res.status === 404) {
        placesDeadGeminiModels.add(model);
        continue;
      }
      if (res.status === 429 || !res.ok) return out;
      const data = await res.json();
      const rawTxt = String(data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      const cleanedJson = rawTxt.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleanedJson);
      if (parsed && typeof parsed === 'object') {
        placesWorkingGeminiModel = model;
        items.forEach((it, idx) => {
          const name = String(parsed[String(idx)] || '').trim();
          if (name && name.length >= 2 && name.length <= 120) {
            out[it.key] = name;
          }
        });
        return out;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return out;
    }
  }
  return out;
}

async function placesResolveRow(date, idx, evt) {
  if (evt && typeof evt.stopPropagation === 'function') evt.stopPropagation();
  const rowId = `${date}:${idx}`;
  if (!placesViewState.resolvingRowIds || typeof placesViewState.resolvingRowIds !== 'object') {
    placesViewState.resolvingRowIds = {};
  }
  if (placesViewState.resolvingRowIds[rowId]) return;
  const map = placesGetVisitMap();
  const list = Array.isArray(map[date]) ? map[date] : [];
  const v = list[idx];
  if (!v || typeof v !== 'object') return;

  const t0 = Date.now();
  const placeKey = placesGetVisitKey(v);
  const rawLabel = placesGetDisplayName(v);
  placesViewState.rowError = null;
  placesViewState.pendingResolve = null;

  // 1) Fast-Path: Cache-Treffer (0 ms, keine API-Quota)
  const cached = placesCacheGet(placeKey, v);
  if (cached && cached.name && cached.name !== rawLabel) {
    const dt = Date.now() - t0;
    placesViewState.pendingResolve = { rowId, placeKey, suggestion: cached.name, source: `${cached.source} · Cache`, durationMs: dt };
    if (typeof console !== 'undefined' && console.debug) console.debug(`[places] Cache-Hit (${dt} ms): ${cached.name}`);
    render();
    return;
  }

  const offline = typeof isAppOffline === 'function'
    ? isAppOffline()
    : (typeof navigator !== 'undefined' && navigator.onLine === false);
  if (offline) {
    placesViewState.rowError = { rowId, message: 'Offline – Ortsauflösung nicht möglich.' };
    if (typeof showToast === 'function') showToast('Offline – bitte später erneut versuchen');
    render();
    return;
  }

  placesViewState.resolvingRowIds[rowId] = true;
  render();

  try {
    let geoName = '';
    let geoTimedOut = false;
    let rateLimited = false;
    const hasCoords = v.lat != null && v.lng != null && Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lng));

    // 2) Fast-Path: Reverse-Geocoding mit kurzem 3s-Timeout – bei sauberem Treffer KEIN KI-Aufruf!
    if (hasCoords) {
      try {
        geoName = await placesFetchNominatimFast(Number(v.lat), Number(v.lng), PLACES_GEO_TIMEOUT_MS);
      } catch (e) {
        if (e && e.name === 'AbortError') geoTimedOut = true;
        if (e && e.status === 429) rateLimited = true;
      }
    }

    let suggestion = '';
    let source = '';

    if (geoName && !placesIsCrypticLabel(geoName)) {
      suggestion = geoName;
      source = 'Geocoding';
    } else if (!rateLimited) {
      // 3) Fallback: KI nur wenn Geocoding keinen sauberen Treffer lieferte
      const neighbors = list
        .filter((_, j) => j !== idx)
        .slice(0, 3)
        .map(n => placesGetDisplayName(n))
        .filter(n => n && !placesIsCrypticLabel(n))
        .join(', ');

      const timeRange = (v.start || v.end) ? `${v.start || '??:??'}–${v.end || '??:??'}` : '';
      const aiName = await placesResolveViaGemini({
        nominatim: geoName,
        rawLabel,
        lat: hasCoords ? Number(v.lat) : null,
        lng: hasCoords ? Number(v.lng) : null,
        date,
        timeRange,
        category: placesCategoryMeta(placesClassifyCategory(v, rawLabel, '')).label,
        neighbors
      });
      suggestion = String(aiName || geoName || '').trim();
      source = aiName ? 'KI' : (geoName ? 'Geocoding' : '');
    }

    const durationMs = Date.now() - t0;
    if (!suggestion) {
      const hint = rateLimited
        ? 'Rate-Limit erreicht – kurz warten und erneut versuchen.'
        : (geoTimedOut
          ? 'Zeitüberschreitung beim Geocoding (3 s).'
          : (!hasCoords && !placesGetGeminiApiKey()
            ? 'Keine Koordinaten & kein Gemini-Key hinterlegt.'
            : 'Kein passender Ort gefunden.'));
      placesViewState.rowError = { rowId, message: hint };
      if (typeof showToast === 'function') showToast(hint);
      if (typeof console !== 'undefined' && console.debug) console.debug(`[places] Kein Treffer (${durationMs} ms): ${hint}`);
    } else {
      placesCacheSet(placeKey, v, suggestion, source);
      placesViewState.pendingResolve = { rowId, placeKey, suggestion, source, durationMs };
      if (typeof console !== 'undefined' && console.debug) console.debug(`[places] Resolved via ${source} (${durationMs} ms): ${suggestion}`);
    }
  } catch (err) {
    const msg = `Auflösung fehlgeschlagen: ${err?.message || 'Fehler'}`;
    placesViewState.rowError = { rowId, message: msg };
    if (typeof showToast === 'function') showToast(msg);
  } finally {
    delete placesViewState.resolvingRowIds[rowId];
    render();
  }
}

function placesAcceptResolve(rowId, evt) {
  if (evt && typeof evt.stopPropagation === 'function') evt.stopPropagation();
  const pr = placesViewState.pendingResolve;
  if (!pr || pr.rowId !== rowId || !pr.placeKey || !pr.suggestion) return;
  if (typeof state === 'undefined' || !state) return;
  if (!state.placeLabels || typeof state.placeLabels !== 'object' || Array.isArray(state.placeLabels)) {
    state.placeLabels = {};
  }
  state.placeLabels[pr.placeKey] = {
    ...(state.placeLabels[pr.placeKey] || {}),
    name: pr.suggestion,
    updatedAt: new Date().toISOString()
  };
  placesScheduleSave(false);
  placesViewState.pendingResolve = null;
  placesViewState.rowError = null;
  if (typeof showToast === 'function') showToast(`Ort übernommen: ${pr.suggestion}`);
  render();
}

function placesDiscardResolve(evt) {
  if (evt && typeof evt.stopPropagation === 'function') evt.stopPropagation();
  placesViewState.pendingResolve = null;
  placesViewState.rowError = null;
  render();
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
    if (typeof showToast === 'function') showToast('Keine kryptischen Orte im aktuellen Filter');
    return;
  }
  placesViewState.batch.candidates = candidates;
  const chunks = Math.ceil(candidates.length / PLACES_BATCH_CHUNK_SIZE);
  const hasGemini = Boolean(placesGetGeminiApiKey()) && (typeof isModuleEnabled !== 'function' || isModuleEnabled('ai'));

  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-white">Gefilterte Orte auflösen</h3>
          <p class="text-xs text-zinc-400 mt-0.5">Deduplizierter Batch nur für den aktuellen Filter</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="w-8 h-8 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 hover:text-white flex items-center justify-center shrink-0">✕</button>
      </div>
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="rounded-xl bg-zinc-900/80 border border-border p-2.5">
          <div class="text-base font-bold text-amber-400">${candidates.length}</div>
          <div class="text-[10px] text-zinc-400">Eindeutige Orte</div>
        </div>
        <div class="rounded-xl bg-zinc-900/80 border border-border p-2.5">
          <div class="text-base font-bold text-white">${totalVisits}</div>
          <div class="text-[10px] text-zinc-400">Aufenthalte</div>
        </div>
        <div class="rounded-xl bg-zinc-900/80 border border-border p-2.5">
          <div class="text-base font-bold text-white">${chunks}</div>
          <div class="text-[10px] text-zinc-400">Chunks (à ${PLACES_BATCH_CHUNK_SIZE})</div>
        </div>
      </div>
      <p class="text-[11px] text-zinc-400 leading-relaxed">
        Quelle: <b class="text-zinc-200">${hasGemini ? 'KI (Gemini) + OpenStreetMap-Geocoding' : 'OpenStreetMap-Geocoding (Fallback ohne Gemini-Key)'}</b>.
        Ergebnisse werden zuerst im Cache zwischengespeichert und zur Prüfung in einer Review-Liste angezeigt – nichts wird blind überschrieben.
      </p>
      <div class="flex items-center justify-end gap-2 pt-1">
        <button type="button" onclick="closeModal()" class="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 transition">Abbrechen</button>
        <button type="button" onclick="closeModal(); placesRunBatchResolve()" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold transition">Auflösung starten</button>
      </div>
    </div>
  `);
}

function placesAbortBatchResolve() {
  if (!placesViewState.batch.running) return;
  placesViewState.batch.abort = true;
  placesViewState.batch.notice = 'Abbruch angefordert …';
  render();
}

async function placesRunBatchResolve() {
  const b = placesViewState.batch;
  if (b.running) return;
  const offline = typeof isAppOffline === 'function'
    ? isAppOffline()
    : (typeof navigator !== 'undefined' && navigator.onLine === false);
  if (offline) {
    if (typeof showToast === 'function') showToast('Offline – Batch-Auflösung nicht möglich');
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
  b.notice = `Starte Fast-Path Batch (0 / ${queue.length}) …`;
  render();

  const updateProgress = () => {
    b.notice = `Löse auf: ${b.done} / ${b.total}${b.errors ? ` · ${b.errors} ohne Treffer` : ''}`;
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
    b.notice = `KI-Feinauflösung (${needsLlm.length} offen) …`;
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
      ? `Abgebrochen (${b.results.length} Vorschläge · ${tel}).`
      : `✓ ${b.results.length} Vorschläge (${tel}${b.errors ? ` · ${b.errors} offen` : ''}).`;
    render();
    placesOpenBatchReviewModal();
  } else {
    b.notice = b.abort
      ? 'Batch abgebrochen – keine neuen Vorschläge.'
      : `Keine neuen Vorschläge (${tel}${b.errors ? ` · ${b.errors} Fehler` : ''}).`;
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
        class="mt-0.5 accent-amber-500 rounded shrink-0" />
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-[10px] font-semibold px-1.5 py-0 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300">${placesEsc(r.source)}</span>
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
          <h3 class="text-base font-bold text-white">Ortsvorschläge prüfen (${results.length})</h3>
          <p class="text-xs text-zinc-400 mt-0.5">Auswahl wird in <code class="text-zinc-300">placeLabels</code> gespeichert &amp; gesynct</p>
        </div>
        <button type="button" onclick="placesDiscardBatchReview()" aria-label="Schließen" class="w-8 h-8 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 hover:text-white flex items-center justify-center shrink-0">✕</button>
      </div>
      <div class="space-y-1.5 max-h-[52vh] overflow-y-auto pr-0.5">${rowsHtml}</div>
      <div class="flex items-center justify-between gap-2 pt-1">
        <button type="button" onclick="placesDiscardBatchReview()" class="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-300 transition">Verwerfen</button>
        <button type="button" onclick="placesApplyBatchReview()" ${selectedCount === 0 ? 'disabled' : ''}
          class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-zinc-950 text-xs font-bold transition">
          ${selectedCount === results.length ? `Alle übernehmen (${selectedCount})` : `Auswahl übernehmen (${selectedCount})`}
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
  placesViewState.batch.notice = `✓ ${chosen.length} Ortsname${chosen.length === 1 ? '' : 'n'} übernommen & gespeichert.`;
  if (typeof closeModal === 'function') closeModal();
  if (typeof showToast === 'function') showToast(`${chosen.length} Orte übernommen`);
  render();
}

async function placesLookupName(placeKey, lat, lng) {
  if (typeof resolvePlaceNameViaNominatim !== 'function') return;
  try {
    const name = await resolvePlaceNameViaNominatim(lat, lng);
    const inp = document.getElementById('placeDetailNameInput');
    if (name && inp) {
      inp.value = name;
      if (typeof showToast === 'function') showToast('Adresse ermittelt – bitte speichern');
    } else if (typeof showToast === 'function') {
      showToast('Keine Adresse gefunden');
    }
  } catch (e) {
    if (typeof showToast === 'function') showToast('Adress-Abruf fehlgeschlagen (offline?)');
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
          <div class="text-xs font-semibold text-white">Mobilitäts-CO₂e (Read-only)</div>
          <div class="text-[11px] text-zinc-400 truncate">
            ${mobCo2.days > 0
              ? `${mobCo2.totalKm.toLocaleString('de-DE', { maximumFractionDigits: 0 })} km · ${mobCo2.totalKg.toLocaleString('de-DE', { maximumFractionDigits: 1 })} kg CO₂e (${mobCo2.days} Tage) – keine Roh-GPS im Ledger`
              : 'Keine Roh-GPS-Punkte im CO₂-Ledger – Auswertung erfolgt über Tages-km'}
          </div>
        </div>
      </div>
      <button type="button" onclick="co2OpenDashboardModal('${placesEsc(mobCo2.latestYm || '')}')"
        class="shrink-0 px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-semibold text-amber-300 transition">
        CO₂e →
      </button>
    </div>` : '';

  const hiddenImportInput = `<input id="placesImportFileInput" type="file" accept=".json,.csv,application/json,text/csv" class="hidden" onchange="placesHandleImportFile(event)" />`;

  const syncNoticeHtml = placesViewState.syncStatus === 'MISSING_TABLE'
    ? `<div id="placesSyncStatus" class="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3 text-[11px] text-amber-200 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span>Tabelle <code class="text-amber-100">timeline_visits</code> fehlt in Supabase.</span>
          <button type="button" onclick="copyTimelineVisitsSql()" class="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-100 font-semibold">SQL kopieren</button>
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
            <h2 class="text-lg font-semibold text-white inline-flex items-center gap-2">${placesIcon('compass', 'w-5 h-5 text-amber-400')}<span>Standorte &amp; Reisen</span></h2>
            <p class="text-xs text-zinc-400">Historische Aufenthalte &amp; Zeitachse</p>
          </div>
          <button type="button" onclick="placesSyncCloud('pull')" ${placesViewState.syncBusy ? 'disabled' : ''}
            class="px-3 py-1.5 rounded-xl bg-card hover:bg-cardHover border border-border text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 transition disabled:opacity-50">
            ${placesIcon('cloud', 'w-3.5 h-3.5')}<span>Laden</span>
          </button>
        </div>
        ${syncNoticeHtml}
        ${importNoticeHtml}
        <div class="rounded-3xl bg-card border border-border p-6 text-center space-y-3">
          <div class="w-12 h-12 mx-auto rounded-2xl bg-zinc-900 border border-border text-amber-400 flex items-center justify-center">
            ${placesIcon('pin', 'w-6 h-6')}
          </div>
          <div class="space-y-1">
            <h3 class="text-sm font-semibold text-white">Noch keine Standortdaten geladen</h3>
            <p class="text-xs text-zinc-400 max-w-sm mx-auto">
              Lade deine historischen Aufenthalte aus Supabase (<code class="text-zinc-300">timeline_visits</code>) oder importiere eine Google <code class="text-zinc-300">Timeline.json</code> bzw. CSV-Datei (inkl. Deduplizierung).
            </p>
          </div>
          <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button type="button" onclick="placesSyncCloud('pull')" ${placesViewState.syncBusy ? 'disabled' : ''}
              class="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 transition">
              ${placesIcon('cloud', 'w-4 h-4')}<span>Aus Supabase laden</span>
            </button>
            <button type="button" onclick="placesTriggerImport()"
              class="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold inline-flex items-center gap-1.5 transition">
              ${placesIcon('map', 'w-4 h-4')}<span>Timeline.json / CSV importieren</span>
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
                <div class="w-8 h-8 rounded-xl bg-zinc-900 border border-border text-xs font-bold text-amber-400 flex items-center justify-center shrink-0">${idx + 1}</div>
                <div class="min-w-0">
                  <div class="text-sm font-semibold text-white truncate">${placesEsc(p.label)}</div>
                  <div class="flex items-center gap-1.5 flex-wrap mt-0.5 text-[11px] text-zinc-400">
                    <span class="px-1.5 py-0.2 rounded-md border text-[10px] font-medium ${meta.cls}">${placesEsc(meta.short)}</span>
                    <span>${p.days} ${p.days === 1 ? 'Tag' : 'Tage'} · ${p.visits}×</span>
                    ${p.totalMin > 0 ? `<span>· ${placesEsc(placesFmtDur(p.totalMin))}</span>` : ''}
                  </div>
                </div>
              </div>
              <span class="text-zinc-500 text-lg shrink-0" aria-hidden="true">›</span>
            </button>`;
        }).join('') : '<p class="text-xs text-zinc-500 text-center py-6">Keine Orte für den aktuellen Filter.</p>'}
        ${remTop > 0 ? `
          <button type="button" onclick="placesLoadMoreTop()"
            class="w-full py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 transition">
            Weitere ${Math.min(20, remTop)} von ${remTop} Orten anzeigen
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
        const timeRange = (en.v.start || en.v.end) ? `${en.v.start || '??:??'}–${en.v.end || '??:??'}` : 'Tag';
        const safeKey = placesEsc(en.key).replace(/'/g, '&#39;');
        const rowId = `${en.date}:${en.idx}`;
        const isCryptic = placesIsCrypticLabel(en.label, en.v);
        const isBusy = Boolean(placesViewState.resolvingRowIds && placesViewState.resolvingRowIds[rowId]);
        const pending = (placesViewState.pendingResolve && placesViewState.pendingResolve.rowId === rowId)
          ? placesViewState.pendingResolve
          : null;
        const rowErr = (placesViewState.rowError && placesViewState.rowError.rowId === rowId)
          ? placesViewState.rowError
          : null;
        const btnCls = isBusy
          ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 opacity-80 cursor-wait'
          : (isCryptic
            ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-amber-300'
            : 'bg-zinc-900/70 hover:bg-zinc-800 border-border text-zinc-400 hover:text-amber-300');
        const btnContent = isBusy
          ? `<span class="inline-block w-3 h-3 rounded-full border-2 border-amber-300 border-t-transparent animate-spin" aria-hidden="true"></span>`
          : placesIcon('sparkles', 'w-3.5 h-3.5');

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
                ${en.note ? `<div class="text-[10px] text-amber-300/90 truncate mt-0.5">${placesEsc(en.note)}</div>` : ''}
              </button>
              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" onclick="placesResolveRow('${en.date}', ${en.idx}, event)"
                  ${isBusy ? 'disabled' : ''}
                  aria-label="Ort per KI ermitteln"
                  title="${isCryptic ? 'Ort per KI ermitteln' : 'Ort per KI prüfen / neu ermitteln'}"
                  class="w-7 h-7 rounded-lg border flex items-center justify-center transition ${btnCls}">
                  ${btnContent}
                </button>
                <button type="button" onclick="placesOpenDetailModal('${safeKey}', '${en.date}', ${en.idx})"
                  aria-label="Details öffnen"
                  class="text-zinc-600 hover:text-zinc-300 text-base leading-none px-0.5">›</button>
              </div>
            </div>
            ${pending ? `
              <div class="px-3 py-2 bg-amber-500/10 border-t border-amber-500/25 flex items-center justify-between gap-2 flex-wrap">
                <div class="min-w-0 flex-1">
                  <span class="text-[10px] uppercase tracking-wider text-amber-300/90 font-semibold">${placesEsc(pending.source)}${pending.durationMs != null ? ` · ${pending.durationMs} ms` : ''}</span>
                  <div class="text-xs font-semibold text-white truncate">${placesEsc(pending.suggestion)}</div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button type="button" onclick="placesAcceptResolve('${rowId}', event)"
                    class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[11px] font-bold transition">Übernehmen</button>
                  <button type="button" onclick="placesDiscardResolve(event)"
                    class="px-2 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 text-[11px] font-semibold transition">Verwerfen</button>
                </div>
              </div>` : ''}
            ${rowErr ? `
              <div class="px-3 py-1.5 bg-rose-500/10 border-t border-rose-500/25 text-[11px] text-rose-300">
                ${placesEsc(rowErr.message)}
              </div>` : ''}
          </div>`;
      }).join('');

      chunks.push(`
        <div class="rounded-2xl bg-card border border-border p-3 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-white">${placesEsc(placesFmtDateDe(day.date))}</span>
            <span class="text-[10px] text-zinc-500">${day.entries.length} ${day.entries.length === 1 ? 'Aufenthalt' : 'Aufenthalte'}${day.totalMin > 0 ? ` · ${placesEsc(placesFmtDur(day.totalMin))}` : ''}</span>
          </div>
          <div class="space-y-1.5">${rows}</div>
        </div>`);
    });

    bodyHtml = `
      <div class="space-y-2">
        ${visibleDays.length ? chunks.join('') : '<p class="text-xs text-zinc-500 text-center py-6">Keine Aufenthalte für die aktuelle Suche/Filterung.</p>'}
        ${remainingDays > 0 ? `
          <button type="button" onclick="placesLoadMore()"
            class="w-full py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 transition">
            Mehr laden (${Math.min(25, remainingDays)} weitere · ${remainingDays} offen)
          </button>` : ''}
      </div>`;
  }

  return `
    <div class="space-y-3.5">
      ${hiddenImportInput}
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h2 class="text-lg font-semibold text-white inline-flex items-center gap-2">${placesIcon('compass', 'w-5 h-5 text-amber-400')}<span>Standorte &amp; Reisen</span></h2>
          <p class="text-xs text-zinc-400 truncate">${allDates.length.toLocaleString('de-DE')} Tage · ${allDates[0].slice(0, 4)}–${allDates[allDates.length - 1].slice(0, 4)}</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="placesTriggerImport()" title="Timeline.json oder CSV importieren"
            class="px-2.5 py-1.5 rounded-xl bg-card hover:bg-cardHover border border-border text-xs font-semibold text-zinc-200 transition">Import</button>
          <button type="button" onclick="placesSyncCloud('both')" ${placesViewState.syncBusy ? 'disabled' : ''} title="Mit Supabase (timeline_visits) synchronisieren"
            class="px-2.5 py-1.5 rounded-xl bg-card hover:bg-cardHover border border-border text-xs font-semibold text-zinc-200 inline-flex items-center gap-1 transition disabled:opacity-50">${placesIcon('cloud', 'w-3.5 h-3.5')}<span>Sync</span></button>
        </div>
      </div>

      ${syncNoticeHtml}
      ${importNoticeHtml}

      <div class="grid grid-cols-3 gap-2">
        <div class="rounded-2xl bg-card border border-border p-3 text-center">
          <div class="text-base font-bold text-white">${filtered.days.length.toLocaleString('de-DE')}</div>
          <div class="text-[10px] text-zinc-400">Tage</div>
        </div>
        <div class="rounded-2xl bg-card border border-border p-3 text-center">
          <div class="text-base font-bold text-white">${filtered.totalVisits.toLocaleString('de-DE')}</div>
          <div class="text-[10px] text-zinc-400">Aufenthalte</div>
        </div>
        <div class="rounded-2xl bg-card border border-border p-3 text-center">
          <div class="text-base font-bold text-amber-400">${topPlaces.length.toLocaleString('de-DE')}</div>
          <div class="text-[10px] text-zinc-400">Orte</div>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <div class="flex-1 min-w-0 relative">
          <input id="placesSearchInput" type="search" value="${placesEsc(placesViewState.query)}"
            oninput="placesSetQuery(this.value)"
            placeholder="Ort, Monat/Jahr (z. B. Januar 2025, Q1 2025) oder Notiz …"
            class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500/50" />
        </div>
        <button type="button" onclick="placesToggleFilters()"
          class="shrink-0 px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition ${placesViewState.showFilters || activeFilterCount > 0 ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' : 'bg-card border-border text-zinc-300 hover:bg-cardHover'}">
          <span>Filter</span>${activeFilterCount > 0 ? `<span class="px-1.5 py-0 rounded-md bg-amber-500/25 text-[10px]">${activeFilterCount}</span>` : ''}
        </button>
      </div>

      ${(filtered.parsedQuery && filtered.parsedQuery.hasDateFilter) ? `
        <div class="flex items-center gap-1.5 flex-wrap px-0.5">
          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-[11px] font-medium text-amber-300">
            ${placesIcon('calendar', 'w-3 h-3')}<span>${placesEsc(filtered.parsedQuery.label)}</span>
          </span>
          ${filtered.parsedQuery.text ? `
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-zinc-900 border border-border text-[11px] font-medium text-zinc-200">
              ${placesIcon('search', 'w-3 h-3 text-zinc-400')}<span>${placesEsc(filtered.parsedQuery.text)}</span>
            </span>` : ''}
          <button type="button" onclick="placesClearQuery()" aria-label="Suchfilter löschen"
            class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] text-zinc-400 hover:text-white transition">×</button>
        </div>` : ''}

      ${batch.running ? `
        <div class="rounded-2xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="inline-block w-3.5 h-3.5 rounded-full border-2 border-amber-300 border-t-transparent animate-spin shrink-0" aria-hidden="true"></span>
            <span id="placesBatchProgressText" class="text-[11px] font-medium text-amber-200 truncate">${placesEsc(batch.notice)}</span>
          </div>
          <button type="button" onclick="placesAbortBatchResolve()" class="shrink-0 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-[11px] font-semibold text-rose-200 transition">Abbrechen</button>
        </div>` : (isFilterActive && batchInfo.candidates.length > 0 ? `
        <div class="flex items-center justify-between gap-2">
          <button type="button" onclick="placesOpenBatchConfirmModal()"
            class="flex-1 sm:flex-initial px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-xs font-semibold text-amber-300 inline-flex items-center justify-center gap-1.5 transition">
            ${placesIcon('sparkles', 'w-3.5 h-3.5')}<span>Gefilterte Orte per KI auflösen (${batchInfo.candidates.length})</span>
          </button>
          ${batch.results.length > 0 ? `<button type="button" onclick="placesOpenBatchReviewModal()" class="shrink-0 px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-semibold text-zinc-200 transition">Review (${batch.results.length})</button>` : ''}
        </div>` : (batch.notice ? `<div class="text-[11px] text-zinc-400 px-1 flex items-center justify-between gap-2"><span>${placesEsc(batch.notice)}</span>${batch.results.length > 0 ? `<button type="button" onclick="placesOpenBatchReviewModal()" class="text-amber-300 hover:underline font-semibold">Review öffnen</button>` : ''}</div>` : ''))}

      ${placesViewState.showFilters ? `
        <div class="rounded-2xl bg-card border border-border p-3 space-y-3">
          <div class="space-y-1.5">
            <div class="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Jahr</div>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" onclick="placesSetYear('all')" class="px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition ${placesViewState.year === 'all' ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-zinc-900 border-border text-zinc-400 hover:text-white'}">Alle</button>
              ${years.map(y => `<button type="button" onclick="placesSetYear('${y}')" class="px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition ${placesViewState.year === y ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-zinc-900 border-border text-zinc-400 hover:text-white'}">${y}</button>`).join('')}
            </div>
          </div>
          <div class="space-y-1.5">
            <div class="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Kategorie</div>
            <div class="flex flex-wrap gap-1.5">
              ${[
                { id: 'all', label: 'Alle' },
                { id: 'trip', label: 'Reise / Ort' },
                { id: 'work', label: 'Arbeit' },
                { id: 'home', label: 'Zuhause' }
              ].map(c => `<button type="button" onclick="placesSetCategory('${c.id}')" class="px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition ${placesViewState.category === c.id ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-zinc-900 border-border text-zinc-400 hover:text-white'}">${c.label}</button>`).join('')}
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Von</label>
              <input type="date" value="${placesEsc(placesViewState.fromDate)}" onchange="placesSetDateRange('from', this.value)"
                class="w-full px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500/50" />
            </div>
            <div>
              <label class="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Bis</label>
              <input type="date" value="${placesEsc(placesViewState.toDate)}" onchange="placesSetDateRange('to', this.value)"
                class="w-full px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500/50" />
            </div>
          </div>
          ${(activeFilterCount > 0 || placesViewState.query) ? `
            <div class="flex justify-end">
              <button type="button" onclick="placesResetFilters()" class="text-[11px] font-semibold text-amber-300 hover:underline">Filter zurücksetzen</button>
            </div>` : ''}
        </div>` : ''}

      <div class="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-zinc-900 border border-border">
        <button type="button" onclick="placesSetSubView('timeline')"
          class="py-2 rounded-xl text-xs font-semibold transition inline-flex items-center justify-center gap-1.5 ${placesViewState.subView === 'timeline' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-white'}">
          ${placesIcon('calendar', 'w-3.5 h-3.5')}<span>Zeitachse</span>
        </button>
        <button type="button" onclick="placesSetSubView('top')"
          class="py-2 rounded-xl text-xs font-semibold transition inline-flex items-center justify-center gap-1.5 ${placesViewState.subView === 'top' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-white'}">
          ${placesIcon('pin', 'w-3.5 h-3.5')}<span>Häufigste Orte</span>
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
    placesCollectBatchCandidates
  };
}
