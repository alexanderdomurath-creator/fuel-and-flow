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
