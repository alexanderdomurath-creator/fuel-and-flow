// === TIMELINE-MOBILITÄT: Verkehrsmittel-km, UBA-Emissionen, CYCLING-Dedup gegen Workouts ===
// Reine Funktionen (offline, ohne DOM). Eingabe: Google Timeline.json (semanticSegments) + state.workouts.
// Ausgabe: Tages-km je Verkehrsmittel, g CO2e (UBA/TREMOD, Treibhausgase inkl. Vorkette) und die
// verworfenen CYCLING-Segmente, die bereits durch ein (Health-Connect-)Workout abgedeckt sind.
// Verändert keinen State; Persistenz übernimmt der Aufrufer (state.mobilityCo2[date]).

// UBA „Emissionsdaten Personenverkehr“ (TREMOD), g CO2-Äquivalent je Personenkilometer.
// Überschreibbar über state.settings.mobilityFactors = { <mode>: g/Pkm }.
const TM_UBA_FACTORS = {
  walk: 0,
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
    case 'WALKING': return 'walk';
    case 'RUNNING': return 'run';
    case 'CYCLING': return 'bike';
    case 'IN_PASSENGER_VEHICLE': case 'IN_VEHICLE': case 'IN_TAXI': return 'car';
    case 'IN_BUS': return 'bus';
    case 'IN_SUBWAY': case 'IN_TRAM': case 'IN_LIGHT_RAIL': case 'IN_MONORAIL': return 'tram';
    case 'IN_TRAIN': case 'IN_RAIL': return km >= TM_RAIL_LONG_MIN_KM ? 'rail_long' : 'rail_local';
    case 'FLYING': return 'flight';
    default: return null;
  }
}

function tmLocalDate(iso) {
  if (typeof iso !== 'string' || !iso.trim()) return null;
  const s = iso.trim();
  if (/^\d{4}-\d{2}-\d{2}T.*([+-]\d{2}:\d{2}|Z)$/.test(s)) return s.slice(0, 10); // Datum in lokaler Zeit des Exports
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
}

// Alle Bewegungs-Segmente einer Timeline.json (neues Format: semanticSegments[].activity)
function tmParseActivities(data) {
  if (!data || !Array.isArray(data.semanticSegments)) {
    throw new Error('Keine gültige Timeline.json (semanticSegments fehlt).');
  }
  const acts = [];
  data.semanticSegments.forEach((seg, idx) => {
    const act = seg && seg.activity;
    if (!act) return;
    const type = String((act.topCandidate && act.topCandidate.type) || act.type || '').toUpperCase();
    const meters = Number(act.distanceMeters);
    if (!Number.isFinite(meters) || meters <= 0) return;
    const startMs = Date.parse(seg.startTime);
    let endMs = Date.parse(seg.endTime);
    const date = tmLocalDate(seg.startTime || seg.endTime);
    if (!date) return;
    if (!Number.isFinite(endMs)) endMs = startMs;
    acts.push({
      idx, type, date, meters,
      km: meters / 1000,
      startMs: Number.isFinite(startMs) ? startMs : null,
      endMs: Number.isFinite(endMs) ? endMs : null
    });
  });
  return acts;
}

// ---------- Workouts (Health Connect / manuell) ----------
function tmIsCyclingWorkout(w) {
  if (!w || w.type !== 'cardio') return false;
  return /rad|cycl|bike|bik|velo|mtb|fahrrad|rennrad/i.test(String(w.title || w.activity || ''));
}

// Zeitfenster [startMs, endMs] eines Workouts – nur, wenn ein Startzeitpunkt bekannt ist
function tmWorkoutWindow(w) {
  const raw = w.startTime != null ? w.startTime : (w.startedAt != null ? w.startedAt : w.startMs);
  if (raw == null || raw === '') return null;
  const s = typeof raw === 'number' ? raw : (/^\d{10,}$/.test(String(raw)) ? Number(raw) : Date.parse(raw));
  if (!Number.isFinite(s)) return null;
  let e = w.endTime != null ? (typeof w.endTime === 'number' ? w.endTime : Date.parse(w.endTime)) : NaN;
  if (!Number.isFinite(e)) e = s + Math.max(0, Number(w.duration) || 0) * 60000;
  return e > s ? { startMs: s, endMs: e } : null;
}

function tmOverlapRatio(a, b) {
  if (a.startMs == null || a.endMs == null) return 0;
  const ov = Math.min(a.endMs, b.endMs) - Math.max(a.startMs, b.startMs);
  if (ov <= 0) return 0;
  const minLen = Math.min(a.endMs - a.startMs, b.endMs - b.startMs);
  return minLen > 0 ? ov / minLen : 1;
}

// Entfernt CYCLING-Segmente, die ein Radworkout desselben Tages bereits abdeckt.
// 1) Mit Workout-Startzeit: Zeitüberlappung >= minOverlap (Anteil des kürzeren Intervalls).
// 2) Ohne Startzeit (Health-Connect-Workouts im State tragen nur Datum): Distanzabgleich am selben Tag –
//    ein Segment bzw. eine Folge zusammenhängender Segmente, deren Summe der Workout-Distanz entspricht
//    (±25 %, mind. ±0,3 km). Jedes Workout deckt höchstens einmal ab.
// Gibt { kept, dropped:[{act, workoutId, reason}] } zurück; Nicht-CYCLING-Segmente bleiben unberührt.
function tmDedupeCycling(acts, workouts, { minOverlap = 0.5 } = {}) {
  const rides = (Array.isArray(workouts) ? workouts : []).filter(tmIsCyclingWorkout);
  const dropped = [];
  const droppedIdx = new Set();
  const drop = (act, w, reason) => { droppedIdx.add(act); dropped.push({ act, workoutId: w.id || null, reason }); };
  const cyc = acts.filter(a => a.type === 'CYCLING').sort((a, b) => (a.startMs || 0) - (b.startMs || 0));

  // Phase 1: Zeitüberlappung
  const timed = rides.map(w => ({ w, win: tmWorkoutWindow(w) })).filter(x => x.win);
  cyc.forEach(a => {
    const hit = timed.find(x => tmOverlapRatio(a, x.win) >= minOverlap);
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
    // einzelnes Segment (nächstliegend)
    let best = null;
    day.forEach(a => {
      const d = Math.abs(a.km - km);
      if (d <= tol && (!best || d < best.d)) best = { run: [a], d };
    });
    // sonst zusammenhängende Folge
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

// ---------- Bewertung ----------
// Liefert je Tag { modes:{mode:{km,g}}, totalG } (g CO2e, gerundet). Nicht bewertbare Typen landen in `skipped`.
function tmEvaluate(acts, factors = tmFactors()) {
  const byDate = {};
  const skipped = {};
  acts.forEach(a => {
    const mode = tmModeOf(a.type, a.km);
    if (!mode) { skipped[a.type] = (skipped[a.type] || 0) + a.km; return; }
    const f = Number(factors[mode]) || 0; // run = 0 g/Pkm (kein UBA-Wert, Muskelkraft)
    const day = byDate[a.date] || (byDate[a.date] = { modes: {}, totalG: 0 });
    const m = day.modes[mode] || (day.modes[mode] = { km: 0, g: 0 });
    m.km += a.km;
    m.g += a.km * f;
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

// Komplettlauf: parsen, CYCLING deduplizieren, Tages-km (walking/cycling/running) + Emissionen
function tmAnalyzeTimeline(data, { workouts = [], includeRunning = false, dedupe = true, factors } = {}) {
  const acts = tmParseActivities(data);
  const dd = dedupe ? tmDedupeCycling(acts, workouts) : { kept: acts, dropped: [] };
  const ev = tmEvaluate(dd.kept, factors || tmFactors());
  const kmByDate = {};
  dd.kept.forEach(a => {
    const field = a.type === 'WALKING' ? 'walking_km' : a.type === 'CYCLING' ? 'cycling_km'
      : (includeRunning && a.type === 'RUNNING') ? 'running_km' : null;
    if (!field) return;
    const row = kmByDate[a.date] || (kmByDate[a.date] = { walking_km: 0, cycling_km: 0, running_km: 0 });
    row[field] += a.km;
  });
  Object.keys(kmByDate).forEach(d => {
    const r = kmByDate[d];
    ['walking_km', 'cycling_km', 'running_km'].forEach(k => { r[k] = Math.round(r[k] * 100) / 100; });
    if (!(r.walking_km > 0 || r.cycling_km > 0 || r.running_km > 0)) delete kmByDate[d];
  });
  const droppedKm = Math.round(dd.dropped.reduce((s, x) => s + x.act.km, 0) * 100) / 100;
  return { kmByDate, emissions: ev.byDate, skipped: ev.skipped, dropped: dd.dropped, droppedKm };
}

// ---------- Stash-Sync (carbon_ledger) ----------
// Bucht state.mobilityCo2[date] je Tag und Verkehrsmittel nach public.carbon_ledger.
// Voraussetzungen wie beim CO2-Ledger: Finance-Link-Login, aktiver Kostenträger und je activity_type ein aktiver
// emission_factors-Eintrag (nur als Freigabe; der gebuchte Wert ist km × UBA-Faktor, siehe tmFactors).
// Idempotent: source_ref_id 'amber:tl:<Datum>:<mode>'; geänderte Tage werden gelöscht und neu geschrieben.
const TM_ACTIVITY = {
  car: 'car_trip', flight: 'flight', rail_long: 'train_long',
  rail_local: 'public_transit', bus: 'public_transit', coach: 'public_transit', tram: 'public_transit'
};

function tmLedgerRowsForDay(date, day, costObj) {
  const f = tmFactors();
  const rows = [];
  Object.keys((day && day.modes) || {}).forEach(mode => {
    const act = TM_ACTIVITY[mode];
    const m = day.modes[mode];
    if (!act || !m || !(m.km > 0)) return;
    const kg = Math.round(m.km * (Number(f[mode]) || 0)) / 1000; // g -> kg
    if (!(kg > 0)) return;
    rows.push({
      booking_date: date,
      sector: (costObj && costObj.default_sector) || 'MOBILITY',
      cost_object_id: costObj ? costObj.id : null,
      activity_type: act,
      quantity: m.km,
      unit: 'km',
      co2e_kg: kg,
      is_offset_or_feedin: false,
      status: 'estimated',
      source_system: 'amber_inventory',
      source_ref_id: `amber:tl:${date}:${mode}`,
      notes: `Google Timeline (UBA ${TM_MODE_LABEL[mode] || mode})`
    });
  });
  return rows;
}

function tmDayHash(rows) {
  return rows.map(r => `${r.source_ref_id}:${r.quantity}:${r.co2e_kg}`).join('|');
}

async function tmSyncToStash({ silent = true } = {}) {
  const none = { days: 0, rows: 0, missing: [] };
  if (typeof flSession !== 'function' || !flSession() || typeof flRest !== 'function') return none;
  const map = (state && state.mobilityCo2) || {};
  const dates = Object.keys(map).sort();
  if (!dates.length) return none;
  if (!co2State.factors || !co2State.costObjects) {
    if (!(await co2LoadMeta(true))) throw new Error(co2State.msg || 'CO₂-Stammdaten nicht verfügbar.');
  }
  const costObj = co2DefaultCostObject(true);
  if (!costObj) throw new Error('Keine aktiven Kostenträger in fin_cost_objects gefunden.');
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
    await flRest(`carbon_ledger?source_system=eq.amber_inventory&source_ref_id=like.${encodeURIComponent('amber:tl:' + date + ':%')}`, { method: 'DELETE', prefer: 'return=minimal' });
    for (let i = 0; i < rows.length; i += 50) {
      await flRest('carbon_ledger', { method: 'POST', body: rows.slice(i, i + 50), prefer: 'return=minimal' });
    }
    if (dayMissing) continue; // nichts gebucht wegen fehlender Faktoren: später erneut versuchen
    day.syncedHash = hash;
    day.syncedAt = new Date().toISOString();
    days++; count += rows.length;
  }
  if (days) saveState();
  if (missing.size && !silent && typeof showToast === 'function') showToast('Fehlende Faktoren in Stash: ' + [...missing].join(', '));
  return { days, rows: count, missing: [...missing] };
}

function tmPendingDays() {
  const map = (state && state.mobilityCo2) || {};
  return Object.keys(map).filter(d => !map[d].syncedAt && Object.keys(map[d].modes || {}).some(m => TM_ACTIVITY[m]));
}

async function tmSyncButton() {
  if (co2State.busy) return;
  co2State.busy = true;
  co2State.msg = 'Sende Mobilitäts-CO₂ (Timeline) …'; co2State.msgErr = false;
  if (typeof sfRenderExport === 'function') sfRenderExport();
  try {
    const r = await tmSyncToStash({ silent: true });
    co2State.msg = `Timeline: ${r.days} Tag(e) / ${r.rows} Buchung(en) im Ledger` + (r.missing.length ? ` · Faktoren fehlen in Stash: ${r.missing.join(', ')}` : '');
    co2State.msgErr = !!r.missing.length;
  } catch (e) { co2State.msg = e.message || String(e); co2State.msgErr = true; }
  finally { co2State.busy = false; if (typeof sfRenderExport === 'function') sfRenderExport(); }
}
