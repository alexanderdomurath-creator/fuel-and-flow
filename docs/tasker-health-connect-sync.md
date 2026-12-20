# Amber PWA – Tasker & Health Connect Sync (Pixel-Bridge)

Vollautomatischer Sync von Körperdaten (FitDays) und täglichen Aktivitäten (Google Fit / Adidas Running) über **Android Health Connect → Tasker → Supabase (`daily_health_metrics`) → Amber PWA**.

---

## 1. Benötigte Apps & Berechtigungen (Google Pixel)

1. **Tasker** (Google Play Store, einmalig kostenpflichtig)
2. **TaskerHealthConnect** Plugin (Open Source, kostenlos via GitHub Releases: `RafhaanShah/TaskerHealthConnect`)
3. **Health Connect Berechtigungen:**
   - App **Tasker Health Connect** einmal öffnen (oder *Einstellungen → Sicherheit & Datenschutz → Datenschutz → Health Connect → App-Berechtigungen → Tasker Health Connect*).
   - Leserechte aktivieren für: `Weight`, `Body fat`, `Lean body mass`, `Steps`, `Distance`, `Exercise`.
4. **Akku-Einstellung (wichtig für Hintergrund-Sync):**
   - *Einstellungen → Apps → Tasker → App-Akkuverbrauch → Uneingeschränkt* (dasselbe für **Tasker Health Connect**).

---

## 2. Supabase-Ziel (`daily_health_metrics`)

- **Endpoint (Upsert):**
  `https://odaxtofsxgzptrmwmpge.supabase.co/rest/v1/daily_health_metrics?on_conflict=sync_key,date`
- **Primary Key:** `(sync_key, date)`
- **RLS-Policy:** Mandantentrennung über Header `x-sync-key` (`sync_key = current_setting('request.headers', true)::json ->> 'x-sync-key'`).
- **Spalten (`public.daily_health_metrics`):**
  - Composite Primary Key: `sync_key` (`text`), `date` (`date`, `YYYY-MM-DD`)
  - Körper & Aktivität: `weight_kg` (`numeric`), `body_fat_pct` (`numeric`), `muscle_mass_kg` (`numeric`), `steps` (`int4`), `walking_km` (`numeric`), `running_km` (`numeric`), `cycling_km` (`numeric`)
  - Kalorien: `active_calories` (`int4`, nullable), `total_calories` (`int4`, nullable)
  - Audit: `updated_at` (`timestamptz`, non-null)

---

## 3. Tasker-Profile (Zeitsteuerung)

| Profil-Name | Trigger | Uhrzeit | Verknüpfter Task |
|---|---|---|---|
| **Amber Waage** | Time | `08:30` – `08:30` (Repeat aus) | `Amber_Sync_Scale` |
| **Amber Aktivität** | Time | `22:30` – `22:30` (Repeat aus) | `Amber_Sync_Activity` |

*(Hinweis: „No active profiles (2 of 2 enabled)“ in der Tasker-Benachrichtigung bedeutet, dass beide Profile scharf geschaltet sind und nur außerhalb `08:30`/`22:30` gerade auf ihren Trigger warten.)*

---

## 4. Gemeinsamer Task-Aufbau (9 Aktionen je Task)

### Aktion 1: `Code → JavaScriptlet` (Zeitraum „Heute 00:00 bis Jetzt“ & ISO-Datum)
```javascript
var now = new Date();
var startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

var start_ms = String(startOfDay.getTime());
var end_ms = String(now.getTime());

var y = now.getFullYear();
var m = ("0" + (now.getMonth() + 1)).slice(-2);
var d = ("0" + now.getDate()).slice(-2);
var iso_date = y + "-" + m + "-" + d;
```

### Aktionen 2–7: `Plugin → Tasker Health Connect → Read Data` + `Variable Set`
In **jeder** `Read Data`-Aktion:
- **Start Timestamp:** `%start_ms`
- **End Timestamp:** `%end_ms`
- **Continue Task After Error:** aktiviert (`✓`)
- Nach jedem `Read Data` sofort **Variables → Variable Set**, da das Plugin immer `%healthconnectresult` überschreibt.

#### Task 1: `Amber_Sync_Scale`
| # | Aktion | Record-Klasse / Zielvariable |
|---|---|---|
| 2 | Read Data | `WeightRecord` |
| 3 | Variable Set | `%hc_weight` = `%healthconnectresult` |
| 4 | Read Data | `BodyFatRecord` |
| 5 | Variable Set | `%hc_fat` = `%healthconnectresult` |
| 6 | Read Data | `LeanBodyMassRecord` |
| 7 | Variable Set | `%hc_muscle` = `%healthconnectresult` |

**Aktion 8 (`Code → JavaScriptlet`):**
```javascript
var my_sync_key = "DEIN_SYNC_KEY";
var payload = {
  sync_key: my_sync_key,
  date: iso_date
};

function lastRecord(jsonStr) {
  try {
    var obj = JSON.parse(jsonStr);
    if (obj && obj.records && obj.records.length > 0) {
      return obj.records[obj.records.length - 1];
    }
  } catch (e) {}
  return null;
}

function round2(n) { return Math.round(n * 100) / 100; }

var w = lastRecord(typeof hc_weight !== "undefined" ? hc_weight : "");
if (w && w.weight) {
  var kg = w.weight.inKilograms != null ? w.weight.inKilograms : w.weight.kilograms;
  if (kg != null) payload.weight_kg = round2(Number(kg));
}

var f = lastRecord(typeof hc_fat !== "undefined" ? hc_fat : "");
if (f && f.percentage && f.percentage.value != null) {
  payload.body_fat_pct = round2(Number(f.percentage.value));
}

var m = lastRecord(typeof hc_muscle !== "undefined" ? hc_muscle : "");
if (m && m.mass) {
  var mkg = m.mass.inKilograms != null ? m.mass.inKilograms : m.mass.kilograms;
  if (mkg != null) payload.muscle_mass_kg = round2(Number(mkg));
}

var http_body = JSON.stringify(payload);
```

#### Task 2: `Amber_Sync_Activity`
| # | Aktion | Record-Klasse / Zielvariable |
|---|---|---|
| 2 | Read Data | `StepsRecord` |
| 3 | Variable Set | `%hc_steps` = `%healthconnectresult` |
| 4 | Read Data | `DistanceRecord` |
| 5 | Variable Set | `%hc_dist` = `%healthconnectresult` |
| 6 | Read Data | `ExerciseSessionRecord` |
| 7 | Variable Set | `%hc_ex` = `%healthconnectresult` |

**Aktion 8 (`Code → JavaScriptlet`):**
```javascript
var my_sync_key = "DEIN_SYNC_KEY";
var payload = {
  sync_key: my_sync_key,
  date: iso_date
};

function getRecords(jsonStr) {
  try {
    var obj = JSON.parse(jsonStr);
    return (obj && obj.records) ? obj.records : [];
  } catch (e) {
    return [];
  }
}

function round2(n) { return Math.round(n * 100) / 100; }

// 1. Schritte summieren
var stepRecs = getRecords(typeof hc_steps !== "undefined" ? hc_steps : "");
var totalSteps = 0;
for (var i = 0; i < stepRecs.length; i++) {
  totalSteps += Number(stepRecs[i].count || 0);
}
payload.steps = Math.round(totalSteps);

// 2. Trainings laden (56 = Running, 8/9 = Cycling, 79 = Walking)
var exRecs = getRecords(typeof hc_ex !== "undefined" ? hc_ex : "");
function classifyTime(s, e) {
  var mid = (Number(s) + Number(e)) / 2;
  for (var j = 0; j < exRecs.length; j++) {
    var ex = exRecs[j];
    if (mid >= Number(ex.startTime) && mid <= Number(ex.endTime)) {
      var t = Number(ex.exerciseType);
      if (t === 56) return "run";
      if (t === 8 || t === 9) return "cycle";
      if (t === 79) return "walk";
    }
  }
  return "walk";
}

// 3. Distanzen zuordnen (Meter -> km)
var distRecs = getRecords(typeof hc_dist !== "undefined" ? hc_dist : "");
var walkM = 0, runM = 0, cycleM = 0;
for (var k = 0; k < distRecs.length; k++) {
  var dr = distRecs[k];
  var dObj = dr.distance || {};
  var meters = Number(dObj.inMeters != null ? dObj.inMeters : (dObj.meters || 0));
  var cat = classifyTime(dr.startTime, dr.endTime);
  if (cat === "run") runM += meters;
  else if (cat === "cycle") cycleM += meters;
  else walkM += meters;
}

payload.walking_km = round2(walkM / 1000);
payload.running_km = round2(runM / 1000);
payload.cycling_km = round2(cycleM / 1000);

var http_body = JSON.stringify(payload);
```

### Aktion 9 (identisch in beiden Tasks): `Net → HTTP Request`
- **Method:** `POST`
- **URL:** `https://odaxtofsxgzptrmwmpge.supabase.co/rest/v1/daily_health_metrics?on_conflict=sync_key,date`
- **Headers:**
  ```text
  apikey: sb_publishable_g6QltrJ_o277vLibdAx8AQ_XY74jXcq
  x-sync-key: %my_sync_key
  Content-Type: application/json
  Prefer: resolution=merge-duplicates,return=minimal
  ```
- **Body:** `%http_body`


---

## 5. Kalorien (Kalorien-Bilanz-Widget): `active_calories` & `total_calories`

> **Schema-Abgleich:** `public.daily_health_metrics` enthält die Spalten `active_calories` (`int4`, nullable) und `total_calories` (`int4`, nullable) bereits (PK: `(sync_key, date)`, `updated_at` `timestamptz` non-null). Die oben dokumentierten Tasker-Tasks senden jedoch **keine** Kalorien. Die PWA liest beide Primärspalten über `syncHealthMetricsFromCloud` (`select=*`, gefiltert nach `sync_key`).

**Supabase (nur für Neu-Installationen nötig):**
```sql
alter table public.daily_health_metrics
  add column if not exists active_calories int4,
  add column if not exists total_calories  int4;
```

**Tasker – `Amber_Sync_Activity`, zusätzliche Read-Data-Aktionen** (gleiche Zeitfenster `%start_ms`/`%end_ms`, jeweils danach `Variable Set`):

| Aktion | Record-Klasse | Zielvariable |
|---|---|---|
| Read Data | `ActiveCaloriesBurnedRecord` | `%hc_active` |
| Read Data | `TotalCaloriesBurnedRecord` | `%hc_total` |

Zusätzliche Berechtigungen in Health Connect: *Active calories burned*, *Total calories burned*.

**Ergänzung im JavaScriptlet (vor `JSON.stringify`):**
```javascript
function sumKcal(jsonStr) {
  var recs = getRecords(jsonStr), sum = 0;
  for (var i = 0; i < recs.length; i++) {
    var e = recs[i].energy || {};
    var kcal = e.inKilocalories != null ? e.inKilocalories : (e.kilocalories != null ? e.kilocalories : 0);
    sum += Number(kcal) || 0;
  }
  return Math.round(sum);
}
var act = sumKcal(typeof hc_active !== "undefined" ? hc_active : "");
var tot = sumKcal(typeof hc_total !== "undefined" ? hc_total : "");
// Nur senden, wenn Werte vorhanden sind – sonst bleibt der letzte Cloud-Wert erhalten (kein 0-Überschreiben).
if (act > 0) payload.active_calories = act;
if (tot > 0) payload.total_calories = tot;
```

**Frontend-Vertrag:** Primäre Spalten sind `active_calories` und `total_calories` (`int4`, nullable). Es gilt `Basis = max(0, total_calories − active_calories)`; Aktivität = `active_calories`. Defensiv nachgelagerte Fallbacks (`activeCalories`, `active_kcal`, `active_calories_burned`, `calories_burned` bzw. `totalCalories`, `total_kcal`, `total_calories_burned`) greifen über `hmPickCalories` nur, falls die Primärspalten fehlen. Upserts nutzen `on_conflict=sync_key,date` (`Prefer: resolution=merge-duplicates,return=minimal`) mit `updated_at`. `date` ist das **lokale** Tasker-Datum (`YYYY-MM-DD`), die PWA vergleicht gegen ihr lokales `getTodayStr()` – keine UTC-Umrechnung nötig, solange Tasker lokal rechnet (siehe Aktion 1).

> Hinweis: Summiert Tasker die Rohdatensätze mehrerer Apps (z. B. Google Fit + Uhr), kann es zu Doppelzählungen kommen – dann nur eine Datenquelle in Health Connect priorisieren.
