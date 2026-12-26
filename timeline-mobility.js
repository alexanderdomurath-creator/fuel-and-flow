// === TIMELINE-MOBILITÄT: Verkehrsmittel-km, UBA-Emissionen, CYCLING-Dedup gegen Workouts ===
// Reine Funktionen (offline, ohne DOM). Eingabe: Google Timeline.json (semanticSegments oder Takeout timelineObjects) + state.workouts.
// Ausgabe: Tages-km je Verkehrsmittel, g CO2e (UBA/TREMOD bzw. emission_factors) und die
// verworfenen CYCLING-Segmente, die bereits durch ein Workout in Amber (inkl. Health Connect) abgedeckt sind.
// Verändert keinen State; Persistenz übernimmt der Aufrufer (state.mobilityCo2[date]).

// UBA „Emissionsdaten Personenverkehr“ (TREMOD), g CO2-Äquivalent je Personenkilometer.
// Überschreibbar über state.settings.mobilityFactors = { <mode>: g/Pkm }.
const TM_UBA_FACTORS = {
  walk: 0,
  run: 0,
  bike: 3,           // Fahrrad / Pedelec
  car: 111,          // Pkw, Durchschnitt aller Antriebe
  bus: 90,           // Linienbus Nahverkehr
  coach: 30,         // Linienbus Fernverkehr
  tram: 42,          // Straßen-, Stadt- und U-Bahn
  rail_local: 44,    // Eisenbahn Nahverkehr
  rail_long: 26,     // Eisenbahn Fernverkehr
  flight: 290        // Flugzeug Inland inkl. Nicht-CO2-Effekte
};
const TM_RAIL_LONG_MIN_KM = 100; // IN_TRAIN-Segmente ab dieser Länge gelten als Fernverkehr

const TM_MODE_LABEL = {
  walk: 'Gehen', bike: 'Rad', car: 'Pkw', bus: 'Bus', coach: 'Fernbus', tram: 'Tram/U-Bahn',
  rail_local: 'Bahn Nahverkehr', rail_long: 'Bahn Fernverkehr', flight: 'Flug', run: 'Laufen'
};

function tmFactors() {
  const custom = (typeof state !== 'undefined' && state && state.settings && state.settings.mobilityFactors) || {};
  const out = { ...TM_UBA_FACTORS };
  Object.keys(custom).forEach(k => {
    const v = Number(custom[k]);
    if (Number.isFinite(v) && v >= 0) out[k] = v;
  });
  return out;
}

// Timeline-Aktivitätstyp -> Modus (null = nicht bewertet, z. B. Motorrad/Unbekannt)
function tmModeOf(type, km) {
  const t = String(type || '').toUpperCase();
  switch (t) {
    case 'WALKING': case 'ON_FOOT': return 'walk';
    case 'RUNNING': return 'run';
    case 'CYCLING': case 'ON_BICYCLE': return 'bike';
    case 'IN_PASSENGER_VEHICLE': case 'IN_VEHICLE': case 'IN_TAXI': case 'IN_CAR': return 'car';
    case 'IN_BUS': return 'bus';
    case 'IN_COACH': return 'coach';
    case 'IN_SUBWAY': case 'IN_TRAM': case 'IN_LIGHT_RAIL': case 'IN_MONORAIL': return 'tram';
    case 'IN_TRAIN': case 'IN_RAIL': return km >= TM_RAIL_LONG_MIN_KM ? 'rail_long' : 'rail_local';
    case 'FLYING': return 'flight';
    default: return null;
  }
}

function tmLocalDate(iso) {
  if (typeof iso === 'number' && Number.isFinite(iso)) {
    const dt = new Date(iso);
    if (!Number.isNaN(dt.getTime())) {
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    }
    return null;
  }
  if (typeof iso !== 'string' || !iso.trim()) return null;
  const s = iso.trim();
  if (/^\d{10,13}$/.test(s)) return tmLocalDate(Number(s));
  // Expliziter lokaler Offset (±HH:MM) behält das lokale Export-Datum bei
  if (/^\d{4}-\d{2}-\d{2}T.*[+-]\d{2}:?\d{2}$/.test(s)) return s.slice(0, 10);
  // UTC ('Z') oder ohne Offset in lokale Zeitzone umrechnen
  const dt = new Date(s);
  if (!Number.isNaN(dt.getTime())) {
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
}

function tmParseTimestampMs(raw) {
  if (raw == null || raw === '') return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const s = String(raw).trim();
  if (/^\d{10,13}$/.test(s)) {
    const n = Number(s);
    return s.length === 10 ? n * 1000 : n;
  }
  const ms = Date.parse(s);
  return Number.isFinite(ms) ? ms : null;
}

function tmParseLatLng(loc) {
  if (!loc) return null;
  if (typeof loc === 'string') {
    const m = loc.match(/(-?\d+(?:\.\d+)?)\s*°?\s*([NS])?\s*,\s*(-?\d+(?:\.\d+)?)\s*°?\s*([EW])?/i);
    if (!m) return null;
    let lat = Number(m[1]);
    let lng = Number(m[3]);
    if (m[2] && m[2].toUpperCase() === 'S') lat = -Math.abs(lat);
    if (m[4] && m[4].toUpperCase() === 'W') lng = -Math.abs(lng);
    return (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180)
      ? { lat, lng } : null;
  }
  if (typeof loc !== 'object') return null;
  if (typeof loc.latLng === 'string') return tmParseLatLng(loc.latLng);
  if (typeof loc.point === 'string') return tmParseLatLng(loc.point);
  if (loc.latLng && typeof loc.latLng === 'object') return tmParseLatLng(loc.latLng);
  if (loc.latitudeE7 != null && loc.longitudeE7 != null) {
    const lat = Number(loc.latitudeE7) / 1e7;
    const lng = Number(loc.longitudeE7) / 1e7;
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
  }
  const rawLat = loc.lat ?? loc.latitude;
  const rawLng = loc.lng ?? loc.longitude;
  if (rawLat != null && rawLng != null) {
    const lat = Number(rawLat);
    const lng = Number(rawLng);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
  }
  return null;
}

function tmHaversineMeters(a, b) {
  if (!a || !b) return 0;
  const toRad = d => d * Math.PI / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
  const d = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return Number.isFinite(d) ? d : 0;
}

function tmPathDistanceMeters(points) {
  if (!Array.isArray(points) || points.length < 2) return 0;
  let total = 0;
  let prev = null;
  for (let i = 0; i < points.length; i++) {
    const cur = tmParseLatLng(points[i]);
    if (!cur) continue;
    if (prev) total += tmHaversineMeters(prev, cur);
    prev = cur;
  }
  return total;
}

// Alle Bewegungs-Segmente einer Timeline.json (semanticSegments[] oder Takeout timelineObjects[])
function tmParseActivities(data) {
  if (!data || (!Array.isArray(data.semanticSegments) && !Array.isArray(data.timelineObjects))) {
    throw new Error(typeof t === 'function' ? t('tm.invalidJson') : 'Keine gültige Timeline.json (semanticSegments oder timelineObjects fehlt).');
  }
  const acts = [];

  if (Array.isArray(data.semanticSegments)) {
    data.semanticSegments.forEach((seg, idx) => {
      if (!seg || typeof seg !== 'object') return;
      const act = seg.activity;
      if (!act || typeof act !== 'object') return;
      const type = String((act.topCandidate && act.topCandidate.type) || act.type || '').toUpperCase();
      if (!type) return;

      let meters = Number(act.distanceMeters);
      let distanceSource = 'reported';
      if (!Number.isFinite(meters) || meters <= 0) {
        meters = tmPathDistanceMeters(seg.timelinePath);
        if (!(meters > 0)) {
          const sLoc = tmParseLatLng(act.start);
          const eLoc = tmParseLatLng(act.end);
          if (sLoc && eLoc) meters = tmHaversineMeters(sLoc, eLoc);
        }
        distanceSource = 'haversine';
      }
      if (!Number.isFinite(meters) || meters <= 0) return;

      const startMs = tmParseTimestampMs(seg.startTime);
      let endMs = tmParseTimestampMs(seg.endTime);
      const date = tmLocalDate(seg.startTime || seg.endTime);
      if (!date) return;
      if (startMs != null && (endMs == null || endMs < startMs)) endMs = startMs;

      const startCoords = tmParseLatLng(act.start) || (Array.isArray(seg.timelinePath) && seg.timelinePath.length ? tmParseLatLng(seg.timelinePath[0]) : null);
      const endCoords = tmParseLatLng(act.end) || (Array.isArray(seg.timelinePath) && seg.timelinePath.length ? tmParseLatLng(seg.timelinePath[seg.timelinePath.length - 1]) : null);

      acts.push({
        idx, sourceFormat: 'semanticSegments', type, date, meters,
        km: meters / 1000,
        startMs, endMs,
        startCoords, endCoords,
        distanceSource
      });
    });
  }

  if (Array.isArray(data.timelineObjects)) {
    data.timelineObjects.forEach((obj, idx) => {
      const as = obj && obj.activitySegment;
      if (!as || typeof as !== 'object') return;
      const rawType = as.activityType || (Array.isArray(as.activities) && as.activities[0] && as.activities[0].activityType) || '';
      const type = String(rawType).toUpperCase();
      if (!type) return;

      const dur = as.duration && typeof as.duration === 'object' ? as.duration : {};
      const rawStart = dur.startTimestamp ?? dur.startTimestampMs;
      const rawEnd = dur.endTimestamp ?? dur.endTimestampMs;
      const startMs = tmParseTimestampMs(rawStart);
      let endMs = tmParseTimestampMs(rawEnd);
      const date = tmLocalDate(rawStart || rawEnd);
      if (!date) return;
      if (startMs != null && (endMs == null || endMs < startMs)) endMs = startMs;

      let meters = Number(as.distance);
      let distanceSource = 'reported';
      if (!Number.isFinite(meters) || meters <= 0) {
        const wp = as.waypointPath && Array.isArray(as.waypointPath.waypoints) ? as.waypointPath.waypoints : null;
        const rp = as.simplifiedRawPath && Array.isArray(as.simplifiedRawPath.points) ? as.simplifiedRawPath.points : null;
        meters = tmPathDistanceMeters(rp || wp);
        if (!(meters > 0)) {
          const sLoc = tmParseLatLng(as.startLocation);
          const eLoc = tmParseLatLng(as.endLocation);
          if (sLoc && eLoc) meters = tmHaversineMeters(sLoc, eLoc);
        }
        distanceSource = 'haversine';
      }
      if (!Number.isFinite(meters) || meters <= 0) return;

      acts.push({
        idx, sourceFormat: 'timelineObjects', type, date, meters,
        km: meters / 1000,
        startMs, endMs,
        startCoords: tmParseLatLng(as.startLocation),
        endCoords: tmParseLatLng(as.endLocation),
        distanceSource
      });
    });
  }

  return acts;
}

// ---------- Workouts (Amber-führend & Health Connect) ----------
function tmIsCyclingWorkout(w) {
  if (!w || w.type !== 'cardio') return false;
  if (String(w.sportType || '').toLowerCase() === 'cycling') return true;
  return /rad|cycl|bike|bik|velo|mtb|fahrrad|rennrad|gravel|ergo/i.test(String(w.title || w.activity || ''));
}

// Zeitfenster [startMs, endMs] eines Workouts – nur, wenn ein Startzeitpunkt bekannt ist
function tmWorkoutWindow(w) {
  const raw = w.startTime != null ? w.startTime : (w.startedAt != null ? w.startedAt : w.startMs);
  if (raw == null || raw === '') return null;
  const s = tmParseTimestampMs(raw);
  if (s == null) return null;
  let e = w.endTime != null ? tmParseTimestampMs(w.endTime) : null;
  if (e == null) e = s + Math.max(0, Number(w.duration) || 0) * 60000;
  return e > s ? { startMs: s, endMs: e } : null;
}

function tmOverlapRatio(a, b, toleranceMs = 0) {
  if (a.startMs == null || a.endMs == null) return 0;
  const bStart = b.startMs - toleranceMs;
  const bEnd = b.endMs + toleranceMs;
  const ov = Math.min(a.endMs, bEnd) - Math.max(a.startMs, bStart);
  if (ov <= 0) return 0;
  const minLen = Math.min(a.endMs - a.startMs, bEnd - bStart);
  return minLen > 0 ? ov / minLen : 1;
}

// Entfernt CYCLING-Segmente, die ein Radworkout desselben Tages bereits abdeckt.
// 1) Mit Workout-Startzeit: Zeitüberlappung >= minOverlap (inkl. optionalem Zeitpuffer toleranceMs bei GPS-/Uhr-Drift).
// 2) Ohne Startzeit: Distanzabgleich am selben Tag (±25 %, mind. ±0,3 km). Jedes Workout deckt höchstens einmal ab.
// Gibt { kept, dropped:[{act, workoutId, workoutSource, reason, km}] } zurück; Nicht-CYCLING-Segmente bleiben unberührt.
function tmDedupeCycling(acts, workouts, { minOverlap = 0.5, toleranceMs = 5 * 60 * 1000 } = {}) {
  const rides = (Array.isArray(workouts) ? workouts : []).filter(tmIsCyclingWorkout);
  const dropped = [];
  const droppedIdx = new Set();
  const drop = (act, w, reason) => {
    droppedIdx.add(act);
    dropped.push({ act, workoutId: w.id || null, workoutSource: w.source || null, reason, km: act.km });
  };
  const cyc = acts.filter(a => a.type === 'CYCLING').sort((a, b) => (a.startMs || 0) - (b.startMs || 0));

  // Phase 1: Zeitüberlappung (exakt oder mit kleinem Drift-Puffer bei plausibler Distanz)
  const timed = rides.map(w => ({ w, win: tmWorkoutWindow(w) })).filter(x => x.win);
  cyc.forEach(a => {
    let hit = timed.find(x => tmOverlapRatio(a, x.win, 0) >= minOverlap);
    if (!hit && toleranceMs > 0) {
      hit = timed.find(x => {
        if (tmOverlapRatio(a, x.win, toleranceMs) < minOverlap) return false;
        const wKm = Number(x.w.distance);
        if (wKm > 0 && a.km > 0) {
          return Math.abs(a.km - wKm) <= Math.max(1.0, wKm * 0.5);
        }
        return true;
      });
    }
    if (hit) drop(a, hit.w, 'time');
  });

  // Phase 2: Distanz am selben Tag für Workouts ohne Startzeit
  const untimed = rides.filter(w => !tmWorkoutWindow(w) && Number(w.distance) > 0);
  const claimed = new Set();
  untimed.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  untimed.forEach(w => {
    const km = Number(w.distance);
    const tol = Math.max(0.3, km * 0.25);
    const day = cyc.filter(a => a.date === w.date && !droppedIdx.has(a) && !claimed.has(a));
    if (!day.length) return;
    let best = null;
    day.forEach(a => {
      const d = Math.abs(a.km - km);
      if (d <= tol && (!best || d < best.d)) best = { run: [a], d };
    });
    if (!best) {
      for (let i = 0; i < day.length; i++) {
        let sum = 0;
        for (let j = i; j < day.length; j++) {
          sum += day[j].km;
          if (j > i && Math.abs(sum - km) <= tol) {
            const d = Math.abs(sum - km);
            if (!best || d < best.d) best = { run: day.slice(i, j + 1), d };
          }
          if (sum > km + tol) break;
        }
      }
    }
    if (best) best.run.forEach(a => { claimed.add(a); drop(a, w, 'distance'); });
  });

  return { kept: acts.filter(a => !droppedIdx.has(a)), dropped };
}

// ---------- Bewertung & Faktor-Auflösung ----------
const TM_ACTIVITY = {
  car: 'car_trip',
  flight: 'flight',
  rail_long: 'train_long',
  rail_local: 'public_transit',
  bus: 'public_transit',
  coach: 'public_transit',
  tram: 'public_transit',
  bike: 'cycling',
  run: 'running',
  walk: 'walking'
};
const TM_ZERO_MODES = new Set(['bike', 'run', 'walk']);

function tmResolveFactor(mode, date, factors = tmFactors()) {
  const act = TM_ACTIVITY[mode] || null;
  if (act && typeof co2FindFactor === 'function' && typeof co2FactorValue === 'function') {
    const dbRow = co2FindFactor(act, date);
    if (dbRow) {
      const val = Math.max(0, Number(co2FactorValue(dbRow)) || 0);
      return { kgPerKm: val, source: 'emission_factors', activityType: act, factorId: dbRow.id || null, dbFound: true };
    }
  }
  const gPerKm = Math.max(0, Number(factors[mode]) || 0);
  return { kgPerKm: gPerKm / 1000, source: 'uba_fallback', activityType: act, factorId: null, dbFound: false };
}

// Liefert je Tag { modes:{mode:{km,g,appliedFactorKg,factorSource}}, totalG } (g CO2e, gerundet).
function tmEvaluate(acts, factors = tmFactors()) {
  const byDate = {};
  const skipped = {};
  acts.forEach(a => {
    const mode = tmModeOf(a.type, a.km);
    if (!mode) { skipped[a.type] = (skipped[a.type] || 0) + a.km; return; }
    const rf = tmResolveFactor(mode, a.date, factors);
    const day = byDate[a.date] || (byDate[a.date] = { modes: {}, totalG: 0 });
    const m = day.modes[mode] || (day.modes[mode] = { km: 0, g: 0, appliedFactorKg: rf.kgPerKm, factorSource: rf.source });
    m.km += a.km;
    m.g += a.km * rf.kgPerKm * 1000;
  });
  Object.keys(byDate).forEach(d => {
    let tot = 0;
    Object.keys(byDate[d].modes).forEach(k => {
      const m = byDate[d].modes[k];
      m.km = Math.round(m.km * 100) / 100;
      m.g = Math.round(m.g);
      tot += m.g;
    });
    byDate[d].totalG = tot;
  });
  return { byDate, skipped };
}

// Komplettlauf: parsen, CYCLING deduplizieren, Tages-km (walking/cycling/running) + Emissionen + Metadaten
function tmAnalyzeTimeline(data, { workouts = [], includeRunning = false, dedupe = true, factors } = {}) {
  const acts = tmParseActivities(data);
  const dd = dedupe ? tmDedupeCycling(acts, workouts) : { kept: acts, dropped: [] };
  const ev = tmEvaluate(dd.kept, factors || tmFactors());
  const kmByDate = {};
  const metaByDate = {};

  dd.kept.forEach(a => {
    const meta = metaByDate[a.date] || (metaByDate[a.date] = {
      sourceFormats: {}, segmentsCount: 0, dedupedCyclingCount: 0, dedupedCyclingKm: 0
    });
    meta.segmentsCount += 1;
    meta.sourceFormats[a.sourceFormat || 'semanticSegments'] = (meta.sourceFormats[a.sourceFormat || 'semanticSegments'] || 0) + 1;

    const field = a.type === 'WALKING' ? 'walking_km' : a.type === 'CYCLING' ? 'cycling_km'
      : (includeRunning && a.type === 'RUNNING') ? 'running_km' : null;
    if (!field) return;
    const row = kmByDate[a.date] || (kmByDate[a.date] = { walking_km: 0, cycling_km: 0, running_km: 0 });
    row[field] += a.km;
  });

  dd.dropped.forEach(d => {
    const dt = d.act && d.act.date;
    if (!dt) return;
    const meta = metaByDate[dt] || (metaByDate[dt] = {
      sourceFormats: {}, segmentsCount: 0, dedupedCyclingCount: 0, dedupedCyclingKm: 0
    });
    meta.dedupedCyclingCount += 1;
    meta.dedupedCyclingKm = Math.round((meta.dedupedCyclingKm + (Number(d.km) || 0)) * 100) / 100;
  });

  Object.keys(kmByDate).forEach(d => {
    const r = kmByDate[d];
    ['walking_km', 'cycling_km', 'running_km'].forEach(k => { r[k] = Math.round(r[k] * 100) / 100; });
    if (!(r.walking_km > 0 || r.cycling_km > 0 || r.running_km > 0)) delete kmByDate[d];
  });
  const droppedKm = Math.round(dd.dropped.reduce((s, x) => s + x.act.km, 0) * 100) / 100;
  return { kmByDate, emissions: ev.byDate, metaByDate, skipped: ev.skipped, dropped: dd.dropped, droppedKm };
}

// ---------- Stash-Sync (carbon_ledger) ----------
// Bucht state.mobilityCo2[date] je Tag und Verkehrsmittel nach public.carbon_ledger (source_system: 'google_timeline').
// Nutzt aktive emission_factors (inkl. Zero-Emission-Faktoren für cycling/running/walking), Fallback auf UBA-Werte.
// Idempotent: source_ref_id 'amber:tl:<Datum>:<mode>'; geänderte Tage werden gelöscht und neu geschrieben.
function tmLedgerRowsForDay(date, day, costObj, opts = {}) {
  const f = tmFactors();
  const rows = [];
  const cfgOrderId = (typeof co2Cfg === 'function' && co2Cfg().timelineInternalOrderId) || null;
  const isIo = costObj && typeof co2IsInternalOrder === 'function' && co2IsInternalOrder(costObj);
  const internalOrderId = opts.internalOrderId || cfgOrderId || (isIo ? costObj.id : null) || null;
  const includeZero = !!opts.includeZeroEmission;

  Object.keys((day && day.modes) || {}).forEach(mode => {
    const act = TM_ACTIVITY[mode];
    const m = day.modes[mode];
    if (!act || !m || !(m.km > 0)) return;
    const rf = tmResolveFactor(mode, date, f);
    const isZeroMode = TM_ZERO_MODES.has(mode);
    // Zero-Emission-Modi (Rad/Laufen/Gehen) nur ins Ledger schreiben, wenn ein emission_factors-Eintrag aktiv ist oder explizit angefordert
    if (isZeroMode && !rf.dbFound && !includeZero) return;
    const appliedFactorKg = Math.round(rf.kgPerKm * 1000000) / 1000000;
    const kg = Math.round(m.km * appliedFactorKg * 1000) / 1000;
    if (!isZeroMode && !(kg > 0) && !rf.dbFound) return;

    const meta = day.meta || {};
    rows.push({
      booking_date: date,
      sector: typeof co2NormalizeSector === 'function'
        ? co2NormalizeSector(costObj && costObj.default_sector, 'mobility', act)
        : (['mobility', 'housing', 'nutrition', 'consumption'].includes(String((costObj && costObj.default_sector) || '').trim().toLowerCase())
          ? String(costObj.default_sector).trim().toLowerCase()
          : 'mobility'),
      cost_object_id: costObj ? costObj.id : null,
      ...(internalOrderId ? { internal_order_id: internalOrderId } : {}),
      activity_type: act,
      quantity: m.km,
      unit: 'km',
      applied_factor_kg: appliedFactorKg,
      co2e_kg: kg,
      is_offset_or_feedin: false,
      status: 'estimated',
      source_system: 'google_timeline',
      source_ref_id: `amber:tl:${date}:${mode}`,
      notes: `Google Timeline (UBA ${TM_MODE_LABEL[mode] || mode})`,
      metadata: {
        uba_mode: mode,
        factor_source: rf.source,
        ...(rf.factorId ? { factor_id: rf.factorId } : {}),
        ...(meta.sourceFormats ? { source_formats: meta.sourceFormats } : {}),
        ...(meta.segmentsCount != null ? { segments_count: meta.segmentsCount } : {}),
        deduped_cycling_count: meta.dedupedCyclingCount || 0,
        deduped_cycling_km: meta.dedupedCyclingKm || 0,
        ...(day.importHash ? { import_hash: day.importHash } : {})
      }
    });
  });
  return rows;
}

function tmDayHash(rows) {
  return rows.map(r => `${r.source_system}:${r.source_ref_id}:${r.quantity}:${r.applied_factor_kg}:${r.co2e_kg}:${r.internal_order_id || ''}`).join('|');
}

async function tmSyncToStash({ silent = true } = {}) {
  const none = { days: 0, rows: 0, missing: [] };
  if (typeof flSession !== 'function' || !flSession() || typeof flRest !== 'function') return none;
  if (typeof isAppOffline === 'function' ? isAppOffline() : (typeof navigator !== 'undefined' && navigator.onLine === false)) return none;
  const map = (state && state.mobilityCo2) || {};
  const dates = Object.keys(map).sort();
  if (!dates.length) return none;
  if (!co2State.factors || !co2State.costObjects) {
    if (!(await co2LoadMeta(true))) throw new Error(co2State.msg || (typeof t === 'function' ? t('tm.metaUnavailable') : 'CO₂-Stammdaten nicht verfügbar.'));
  }
  const costObj = co2DefaultCostObject(true);
  if (!costObj) throw new Error(typeof t === 'function' ? t('tm.noCostObjects') : 'Keine aktiven Kostenträger in fin_cost_objects gefunden.');
  const missing = new Set();
  let days = 0, count = 0;
  for (const date of dates) {
    const day = map[date];
    let dayMissing = false;
    const rows = tmLedgerRowsForDay(date, day, costObj).filter(r => {
      if (co2FindFactor(r.activity_type, date)) return true;
      missing.add(r.activity_type);
      dayMissing = true;
      return false;
    });
    const hash = tmDayHash(rows);
    if (day.syncedHash === hash && day.syncedAt) continue;
    // Alte und neue source_system-Einträge dieses Tages idempotent bereinigen
    await flRest(`carbon_ledger?source_system=in.(google_timeline,amber_inventory)&source_ref_id=like.${encodeURIComponent('amber:tl:' + date + ':%')}`, { method: 'DELETE', prefer: 'return=minimal' });
    for (let i = 0; i < rows.length; i += 50) {
      await flRest('carbon_ledger', { method: 'POST', body: rows.slice(i, i + 50), prefer: 'return=minimal' });
    }
    if (dayMissing) continue; // nichts gebucht wegen fehlender Faktoren: später erneut versuchen
    day.syncedHash = hash;
    day.syncedAt = new Date().toISOString();
    days++; count += rows.length;
  }
  if (days) saveState();
  if (missing.size && !silent && typeof showToast === 'function') showToast(typeof t === 'function' ? t('tm.missingFactors', { list: [...missing].join(', ') }) : ('Fehlende Faktoren in Stash: ' + [...missing].join(', ')));
  return { days, rows: count, missing: [...missing] };
}

function tmPendingDays() {
  const map = (state && state.mobilityCo2) || {};
  return Object.keys(map).filter(d => !map[d].syncedAt && Object.keys(map[d].modes || {}).some(m => TM_ACTIVITY[m]));
}

async function tmSyncButton() {
  if (co2State.busy) return;
  co2State.busy = true;
  co2State.msg = typeof t === 'function' ? t('tm.sending') : 'Sende Mobilitäts-CO₂ (Timeline) …'; co2State.msgErr = false;
  if (typeof sfRenderExport === 'function') sfRenderExport();
  try {
    const r = await tmSyncToStash({ silent: true });
    co2State.msg = (typeof t === 'function' ? t('tm.syncedSummary', { days: r.days, rows: r.rows }) : `Timeline: ${r.days} Tag(e) / ${r.rows} Buchung(en) im Ledger`) + (r.missing.length ? (typeof t === 'function' ? t('tm.missingFactorsSuffix', { list: r.missing.join(', ') }) : ` · Faktoren fehlen in Stash: ${r.missing.join(', ')}`) : '');
    co2State.msgErr = !!r.missing.length;
  } catch (e) { co2State.msg = e.message || String(e); co2State.msgErr = true; }
  finally { co2State.busy = false; if (typeof sfRenderExport === 'function') sfRenderExport(); }
}
