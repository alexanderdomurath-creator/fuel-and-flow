// ---------- MINIMALISTISCHE UI-ICONS (STROKE SVG) ----------
const UI_ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  barcode: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M8 7v10"/><path d="M12 7v10"/><path d="M16 7v10"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
  sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  cart: '<circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.5L21 7H6"/>',
  droplet: '<path d="M12 2.7 6.3 9.4a7 7 0 1 0 11.4 0Z"/>',
  flame: '<path d="M12 3c.5 3-2 4.5-2 7a4 4 0 0 0 8 0c0-3.5-2.5-5.5-6-7Z"/><path d="M9.5 11.5c-1.8 1.3-3 3-3 5a5.5 5.5 0 0 0 11 0"/>',
  scale: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 10a5 5 0 0 1 10 0"/><path d="M12 10l2-2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
  sliders: '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  camera: '<path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5Z"/><circle cx="12" cy="13" r="3.5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  dumbbell: '<path d="M6.5 6.5v11"/><path d="M17.5 6.5v11"/><path d="M3.5 9v6"/><path d="M20.5 9v6"/><path d="M6.5 12h11"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M5.5 21a6.5 6.5 0 0 1 13 0"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.7V17c0 .6-.5 1-1 1.4-.5.4-1 1-1 1.6h8c0-.6-.5-1.2-1-1.6-.5-.4-1-.8-1-1.4v-2.3"/><path d="M18 2H6v7a6 6 0 0 0 12 0Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z"/><path d="M9 8h6"/><path d="M9 12h6"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  euro: '<path d="M18 7a7 7 0 1 0 0 10"/><path d="M4 10h9"/><path d="M4 14h9"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  alert: '<path d="M12 3 2 20h20Z"/><path d="M12 10v4"/><path d="M12 17h.01"/>',
  x: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  wifioff: '<path d="M2 8.8a15 15 0 0 1 4-2.6"/><path d="M10 5.2A15 15 0 0 1 22 8.8"/><path d="M5 12.9a10 10 0 0 1 3-1.9"/><path d="M15 11a10 10 0 0 1 4 1.9"/><path d="M12 20h.01"/><path d="m3 3 18 18"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-14 0 9-5 15-13 15"/><path d="M5 19 13 11"/>',
  bread: '<path d="M4 11a4 4 0 0 1 3-6.5 5 5 0 0 1 10 0A4 4 0 0 1 20 11v8H4Z"/><path d="M9 14v3"/><path d="M15 14v3"/>',
  milk: '<path d="M8 3h8l1 4v14H7V7Z"/><path d="M7 11h10"/>',
  meat: '<path d="M15 4a5 5 0 0 1 4.5 7.5C17 15 12 19 8.5 19A4 4 0 0 1 5 15.5C5 12 9 7 12.5 5A5 5 0 0 1 15 4Z"/>',
  fish: '<path d="M3 12c3-5 8-6 12-3l6-3v12l-6-3c-4 3-9 2-12-3Z"/><path d="M8 11h.01"/>',
  snow: '<path d="M12 2v20"/><path d="m4 7 16 10"/><path d="m4 17 16-10"/>',
  jar: '<rect x="6" y="7" width="12" height="14" rx="2"/><path d="M8 3h8v4H8Z"/>',
  cookie: '<circle cx="12" cy="12" r="9"/><path d="M9 9h.01"/><path d="M15 11h.01"/><path d="M10 15h.01"/><path d="M14 16h.01"/>',
  cup: '<path d="M5 8h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5Z"/><path d="M17 10h2a2 2 0 0 1 0 4h-2"/>'
};

function uiIcon(name, cls = 'w-3.5 h-3.5 shrink-0') {
  const path = UI_ICONS[name];
  if (!path) return '';
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

// ---------- SMARTE ADAPTIVE ERINNERUNGEN (LOKALE PWA-BENACHRICHTIGUNGEN) ----------
const REMINDER_FIRED_STORAGE_KEY = 'fuel_and_flow_rem_fired_v1';

function createDefaultReminderConfig() {
  return {
    enabled: false,
    inAppEnabled: true,
    waterEnabled: true,
    waterIntervalHours: 2,
    routineEnabled: true,
    routineTime: '09:00',
    eveningEnabled: true,
    eveningCheckTime: '20:30',
    restTimerNotify: true
  };
}

function normalizeReminderConfig(raw) {
  const def = createDefaultReminderConfig();
  if (!raw || typeof raw !== 'object') return def;
  const hhmm = (v, fb) => (/^\d{2}:\d{2}$/.test(String(v || '')) ? String(v) : fb);
  return {
    enabled: raw.enabled === true,
    inAppEnabled: raw.inAppEnabled !== false,
    waterEnabled: raw.waterEnabled !== false,
    waterIntervalHours: Math.max(1, Math.min(6, Math.round(Number(raw.waterIntervalHours) || 2))),
    routineEnabled: raw.routineEnabled !== false,
    routineTime: hhmm(raw.routineTime, def.routineTime),
    eveningEnabled: raw.eveningEnabled !== false,
    eveningCheckTime: hhmm(raw.eveningCheckTime, def.eveningCheckTime),
    restTimerNotify: raw.restTimerNotify !== false
  };
}

function getReminderConfig() {
  state.reminderConfig = normalizeReminderConfig(state.reminderConfig);
  return state.reminderConfig;
}

let activeReminderModalTab = 'inbox'; // 'inbox' | 'settings'

function getDismissedRemindersToday(todayStr = getTodayStr()) {
  const fired = getReminderFiredLog();
  if (fired.dismissedDate !== todayStr || !Array.isArray(fired.dismissedIds)) return [];
  return fired.dismissedIds;
}

function dismissReminderForToday(remId) {
  const today = getTodayStr();
  const fired = getReminderFiredLog();
  const cur = fired.dismissedDate === today && Array.isArray(fired.dismissedIds) ? [...fired.dismissedIds] : [];
  if (!cur.includes(remId)) cur.push(remId);
  fired.dismissedDate = today;
  fired.dismissedIds = cur;
  try { localStorage.setItem(REMINDER_FIRED_STORAGE_KEY, JSON.stringify(fired)); } catch (e) {}
  updateReminderBellBadge();
  openReminderSettingsModal('inbox');
}

function getActiveSmartReminders(nowDate = new Date()) {
  const cfg = getReminderConfig();
  if (!cfg.inAppEnabled) return [];
  const today = formatDateStr(nowDate);
  const dismissed = getDismissedRemindersToday(today);
  const log = state.logs && state.logs[today] ? state.logs[today] : null;
  const items = [];

  // 1. Wasser-Status (immer live sichtbar solange Tagesziel noch offen ist)
  if (cfg.waterEnabled && !dismissed.includes('water')) {
    const waterMl = getDayWaterMl(today);
    const goalMl = getWaterGoalMl();
    if (waterMl < goalMl) {
      const remMl = goalMl - waterMl;
      items.push({
        id: 'water',
        tone: 'sky',
        title: 'Wasserziel noch offen',
        body: `${formatLitersDe(waterMl)} L von ${formatLitersDe(goalMl)} L getrunken – noch ${remMl >= 1000 ? `${formatLitersDe(remMl)} L` : `${remMl} ml`} offen.`,
        actionsHtml: `
          <button type="button" onclick="addWaterMl(250, '${today}'); openReminderSettingsModal('inbox');"
            class="px-2.5 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 text-[11px] font-semibold transition">+250 ml</button>
          <button type="button" onclick="addWaterMl(500, '${today}'); openReminderSettingsModal('inbox');"
            class="px-2.5 py-1.5 rounded-xl bg-sky-500/25 hover:bg-sky-500/35 border border-sky-500/45 text-sky-200 text-[11px] font-semibold transition">+500 ml</button>
        `
      });
    }
  }

  // 2. Offene tägliche Routinen
  if (cfg.routineEnabled && !dismissed.includes('routine')) {
    const enabledRoutines = getEnabledBuiltinRoutines();
    const openRoutines = enabledRoutines.filter(r => normalizeRoutineStatus(log?.routines?.[r.id]) === null);
    if (openRoutines.length > 0) {
      items.push({
        id: 'routine',
        tone: 'emerald',
        title: `${openRoutines.length} ${openRoutines.length === 1 ? 'Routine' : 'Routinen'} für heute offen`,
        body: openRoutines.map(r => r.name).join(' · '),
        actionsHtml: openRoutines.map(r => `
          <button type="button" onclick="state.selectedDate='${today}'; toggleRoutine('${r.id}'); openReminderSettingsModal('inbox');"
            class="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold transition">✓ ${escapeHtmlAttr(r.name)}</button>
        `).join('')
      });
    }
  }

  // 3. Tagesbilanz / Mahlzeiten-Check
  if (cfg.eveningEnabled && !dismissed.includes('evening')) {
    const kcalToday = Math.round((log?.entries || []).reduce((s, e) => s + (Number(e.kcal) || 0), 0));
    const target = getDynamicCalorieTarget(today).total;
    const remKcal = target - kcalToday;
    if (kcalToday < target * 0.75) {
      items.push({
        id: 'evening',
        tone: 'amber',
        title: kcalToday === 0 ? 'Noch keine Mahlzeiten geloggt' : 'Tagesbilanz ergänzen',
        body: `${kcalToday.toLocaleString('de-DE')} / ${target.toLocaleString('de-DE')} kcal erfasst – noch ${Math.max(0, remKcal).toLocaleString('de-DE')} kcal im Bedarf.`,
        actionsHtml: `
          <button type="button" onclick="state.selectedDate='${today}'; closeModal(); openQuickLogModal();"
            class="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-[11px] font-semibold transition">+ Mahlzeit</button>
          <button type="button" onclick="closeModal(); openVoiceQuickLogModal();"
            class="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold transition">Einsprechen</button>
        `
      });
    }
  }

  return items;
}

function updateReminderBellBadge() {
  const dot = typeof document !== 'undefined' ? document.getElementById('reminderBellDot') : null;
  if (!dot) return;
  const active = getActiveSmartReminders();
  if (active.length > 0) {
    dot.textContent = String(active.length);
    dot.classList.remove('hidden');
  } else {
    dot.textContent = '';
    dot.classList.add('hidden');
  }
}

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ac = new AudioCtx();
    const now = ac.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.0001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.22);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.24);
    });
  } catch (e) {}
}

async function sendLocalSmartNotification(title, body, tag = 'fuel-flow-reminder', force = false) {
  // Globaler Schalter: ohne aktivierte Benachrichtigungen (Standard: aus) wird nichts ausgegeben
  if (!force && getReminderConfig().enabled !== true) return false;
  if (typeof showToast === 'function') {
    showToast(`${title} ${body}`);
  }
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.ready) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, { body, icon: './icon-192.png', badge: './icon-192.png', tag, renotify: true });
        return true;
      }
    }
    new Notification(title, { body, icon: './icon-192.png', tag });
    return true;
  } catch (e) {
    return false;
  }
}

// ---------- PAUSEN-WECKER (laut, wiederholend, bis "Alarm aus") ----------
let restAlarmCtx = null;
let restAlarmMaster = null;
let restAlarmScheduledEndMs = 0;
let restAlarmOverlayTimer = null;

let restAlarmKeepAlive = null;
let restAlarmAudioEl = null;

function getRestAlarmCtx() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!restAlarmCtx || restAlarmCtx.state === 'closed') restAlarmCtx = new AudioCtx();
    // 'suspended' (Autoplay-Sperre) und 'interrupted' (iOS/Android-Unterbrechung) wieder aufwecken
    if (restAlarmCtx.state !== 'running') {
      const p = restAlarmCtx.resume();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
    return restAlarmCtx;
  } catch (e) {
    return null;
  }
}

// Erzeugt einen WAV-Alarm (Data-URI) als Fallback, falls der AudioContext gesperrt bleibt.
function buildRestAlarmWavUrl() {
  const rate = 8000;
  const pattern = [988, 1319, 988, 1319];
  const beepSec = 0.18, gapSec = 0.08, pauseSec = 0.6;
  const total = Math.round(rate * (pattern.length * (beepSec + gapSec) + pauseSec));
  const pcm = new Uint8Array(total).fill(128);
  let pos = 0;
  pattern.forEach(freq => {
    const n = Math.round(rate * beepSec);
    for (let i = 0; i < n; i++, pos++) {
      const env = Math.min(1, i / 80, (n - i) / 80);
      pcm[pos] = 128 + Math.round(Math.sign(Math.sin(2 * Math.PI * freq * i / rate)) * 90 * env);
    }
    pos += Math.round(rate * gapSec);
  });
  const buf = new ArrayBuffer(44 + total);
  const v = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + total, true); str(8, 'WAVE'); str(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  str(36, 'data'); v.setUint32(40, total, true);
  new Uint8Array(buf, 44).set(pcm);
  let bin = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return 'data:audio/wav;base64,' + btoa(bin);
}

function getRestAlarmAudioEl() {
  if (!restAlarmAudioEl) {
    try {
      restAlarmAudioEl = new Audio(buildRestAlarmWavUrl());
      restAlarmAudioEl.loop = true;
      restAlarmAudioEl.preload = 'auto';
    } catch (e) { restAlarmAudioEl = null; }
  }
  return restAlarmAudioEl;
}

// Muss aus einer Nutzer-Geste heraus laufen (Tap), damit der Browser Ton erlaubt.
function primeRestAlarmAudio() {
  const ac = getRestAlarmCtx();
  try {
    if (ac) {
      // Kurzer stiller Buffer: schaltet Audio auf Android/iOS sicher frei
      const b = ac.createBuffer(1, 1, 22050);
      const src = ac.createBufferSource();
      src.buffer = b;
      src.connect(ac.destination);
      src.start(0);
    }
  } catch (e) {}
  try {
    // HTML-Audio ebenfalls im Tap freischalten (lautlos starten und sofort stoppen)
    const el = getRestAlarmAudioEl();
    if (el && el.paused) {
      el.muted = true;
      const p = el.play();
      const stop = () => { try { el.pause(); el.currentTime = 0; el.muted = false; } catch (e) {} };
      if (p && typeof p.then === 'function') p.then(stop).catch(() => {}); else stop();
    }
  } catch (e) {}
}

function startRestAlarmKeepAlive(ac) {
  stopRestAlarmKeepAlive();
  try {
    // Unhörbarer Dauerton: verhindert, dass Chrome den Context im Hintergrund suspendiert
    const osc = ac.createOscillator();
    const g = ac.createGain();
    g.gain.value = 0.0001;
    osc.frequency.value = 40;
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    restAlarmKeepAlive = osc;
  } catch (e) {}
}

function stopRestAlarmKeepAlive() {
  if (restAlarmKeepAlive) {
    try { restAlarmKeepAlive.stop(); restAlarmKeepAlive.disconnect(); } catch (e) {}
    restAlarmKeepAlive = null;
  }
}

function playRestAlarmFallback() {
  try {
    const el = getRestAlarmAudioEl();
    if (!el) return;
    el.muted = false;
    el.volume = 1;
    el.currentTime = 0;
    const p = el.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (e) {}
}

function stopRestAlarmFallback() {
  try {
    if (restAlarmAudioEl) { restAlarmAudioEl.pause(); restAlarmAudioEl.currentTime = 0; }
  } catch (e) {}
}

// Plant die Alarmtöne im Audio-Takt der Hardware ein. So klingelt der Wecker auch dann
// pünktlich, wenn das Display aus ist und JavaScript-Timer gedrosselt werden.
function scheduleRestAlarmSound(delaySec) {
  cancelRestAlarmSound();
  try {
    if (!getReminderConfig().restTimerNotify) return;
    const ac = getRestAlarmCtx();
    if (!ac) return;
    const endMs = Date.now() + delaySec * 1000;
    // Läuft der Context noch nicht (Resume ist asynchron), erst nach dem Resume einplanen,
    // sonst startet die Audio-Uhr verspätet und der Alarm kommt zu spät oder gar nicht.
    if (ac.state !== 'running') {
      ac.resume().then(() => {
        if (ac.state === 'running' && !restAlarmMaster && restAlarmScheduledEndMs === endMs) {
          scheduleRestAlarmSound(Math.max(0, (endMs - Date.now()) / 1000));
        }
      }).catch(() => {});
      restAlarmScheduledEndMs = endMs;
      return;
    }
    const master = ac.createGain();
    master.gain.value = 1;
    master.connect(ac.destination);
    restAlarmMaster = master;
    restAlarmScheduledEndMs = endMs;
    const start = ac.currentTime + Math.max(0, delaySec);
    const BURSTS = 8;
    const BEEPS = 4;
    for (let b = 0; b < BURSTS; b++) {
      for (let k = 0; k < BEEPS; k++) {
        const t0 = start + b * 1.3 + k * 0.26;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(k % 2 === 0 ? 988 : 1319, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.28, t0 + 0.015);
        g.gain.setValueAtTime(0.28, t0 + 0.14);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
        osc.connect(g);
        g.connect(master);
        osc.start(t0);
        osc.stop(t0 + 0.2);
      }
    }
  } catch (e) {}
}

function cancelRestAlarmSound() {
  restAlarmScheduledEndMs = 0;
  stopRestAlarmKeepAlive();
  stopRestAlarmFallback();
  const master = restAlarmMaster;
  restAlarmMaster = null;
  if (master) {
    try { master.gain.cancelScheduledValues(0); master.gain.value = 0; master.disconnect(); } catch (e) {}
  }
}

function dismissRestAlarm() {
  cancelRestAlarmSound();
  if (restAlarmOverlayTimer) { clearTimeout(restAlarmOverlayTimer); restAlarmOverlayTimer = null; }
  const el = document.getElementById('restAlarmOverlay');
  if (el) el.remove();
  try { if (navigator.vibrate) navigator.vibrate(0); } catch (e) {}
}

// Pausen-Einstellungen: nur noch Dauer und optionaler Auto-Start.
// Frühere Werte (Modus/Supersatz, unveränderte Standardwerte 90/210 s) werden auf den Standard von 3 Minuten gehoben.
// Header-Icons (geräteübergreifend): undefined = noch nie festgelegt, sonst Liste erlaubter IDs
function normalizeHeaderPins(raw) {
  if (!Array.isArray(raw)) return undefined;
  return ['backup', 'info', 'theme', 'lang'].filter(id => raw.includes(id));
}

// ---------- ANPASSBARE TABS & HEUTE-KACHELN (state.navConfig, geräteübergreifend per Sync) ----------
// order: Reihenfolge der Tabs, hidden: ausgeblendete Tabs (Heute bleibt immer sichtbar),
// tiles: Ein-/Ausschalter der Tracker-Kacheln auf dem Heute-Tab. Fehlt navConfig, gilt alles sichtbar in Standardreihenfolge.
const NAV_TAB_IDS = ['dashboard', 'food', 'sport', 'habits', 'inventory'];
const NAV_TILE_IDS = ['calories', 'water', 'body'];
const NAV_TAB_DEFS = {
  dashboard: { label: 'Heute', icon: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9.5 21v-6h5v6"/>' },
  food: { label: 'Food', icon: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>' },
  sport: { label: 'Sport', icon: '<path d="M6.5 6.5v11"/><path d="M17.5 6.5v11"/><path d="M3.5 9v6"/><path d="M20.5 9v6"/><path d="M6.5 12h11"/>' },
  habits: { label: 'Habits', icon: '<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>' },
  inventory: { label: 'Lager', icon: '<path d="M21 8 12 3 3 8v8l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>' }
};

function normalizeNavConfig(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const order = Array.isArray(raw.order)
    ? raw.order.filter((id, i, arr) => NAV_TAB_IDS.includes(id) && arr.indexOf(id) === i)
    : [];
  NAV_TAB_IDS.forEach(id => {
    if (order.includes(id)) return;
    // Neuer Lager-Tab direkt hinter Food einsortieren
    if (id === 'inventory' && order.includes('food')) order.splice(order.indexOf('food') + 1, 0, id);
    else order.push(id);
  });
  const hidden = Array.isArray(raw.hidden) ? NAV_TAB_IDS.filter(id => id !== 'dashboard' && raw.hidden.includes(id)) : [];
  const rawTiles = raw.tiles && typeof raw.tiles === 'object' ? raw.tiles : {};
  const tiles = {};
  NAV_TILE_IDS.forEach(id => { tiles[id] = rawTiles[id] !== false; });
  return { order, hidden, tiles };
}

function normalizeAutoRestConfig(raw) {
  const clamp = v => Math.max(15, Math.min(600, Math.round(Number(v) || 180)));
  if (!raw || typeof raw !== 'object') return { seconds: 180, autoStart: false };
  const legacyUntouched = Number(raw.normalSeconds) === 90 && Number(raw.supersetSeconds) === 210;
  return { seconds: legacyUntouched ? 180 : clamp(raw.seconds), autoStart: raw.autoStart === true };
}

function showRestAlarmOverlay() {
  let el = document.getElementById('restAlarmOverlay');
  if (el) el.remove();
  el = document.createElement('div');
  el.id = 'restAlarmOverlay';
  el.setAttribute('role', 'alertdialog');
  el.className = 'fixed inset-x-0 top-0 z-[10000] p-3 pointer-events-none';
  el.innerHTML = `
    <div class="max-w-md mx-auto pointer-events-auto rounded-3xl bg-emerald-500 text-zinc-950 shadow-2xl shadow-emerald-500/40 px-4 py-3 flex items-center justify-between gap-3 animate-pulse">
      <div class="min-w-0">
        <div class="text-sm font-bold">⏰ Pause vorbei!</div>
        <div class="text-xs font-medium opacity-80" data-rest-next></div>
      </div>
      <button type="button" onclick="dismissRestAlarm()" class="shrink-0 px-4 py-2 rounded-2xl bg-zinc-950 text-emerald-300 text-xs font-bold">Alarm aus</button>
    </div>`;
  const nextHint = typeof getNextOpenSetHint === 'function' ? getNextOpenSetHint() : '';
  el.querySelector('[data-rest-next]').textContent = nextHint ? ('Als Nächstes: ' + nextHint) : 'Nächster Satz wartet – weiter geht’s.';
  document.body.appendChild(el);
  if (restAlarmOverlayTimer) clearTimeout(restAlarmOverlayTimer);
  restAlarmOverlayTimer = setTimeout(dismissRestAlarm, 15000);
}

function notifyRestTimerFinished() {
  const cfg = getReminderConfig();
  if (!cfg.restTimerNotify) return;
  // Falls der Alarm nicht vorab eingeplant werden konnte (z. B. Audio gesperrt), jetzt sofort abspielen
  const ac = restAlarmCtx;
  const preScheduled = restAlarmMaster && restAlarmScheduledEndMs > 0 && ac && ac.state === 'running';
  if (!preScheduled) {
    scheduleRestAlarmSound(0);
    // Context gesperrt/suspendiert? Dann zusätzlich über HTML-Audio abspielen.
    const ac2 = restAlarmCtx;
    if (!ac2 || ac2.state !== 'running') playRestAlarmFallback();
  }
  try { if (navigator.vibrate) navigator.vibrate([300, 120, 300, 120, 300, 120, 300]); } catch (e) {}
  showRestAlarmOverlay();
  if (document.hidden || cfg.enabled) {
    const nextHint = typeof getNextOpenSetHint === 'function' ? getNextOpenSetHint() : '';
    sendLocalSmartNotification('Pause vorbei!', nextHint ? ('Als Nächstes: ' + nextHint) : 'Nächster Satz wartet – weiter geht’s.', 'ff-rest-timer');
  }
}

function getReminderFiredLog() {
  try {
    const raw = localStorage.getItem(REMINDER_FIRED_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function setReminderFiredMark(key, val) {
  try {
    const map = getReminderFiredLog();
    map[key] = val;
    localStorage.setItem(REMINDER_FIRED_STORAGE_KEY, JSON.stringify(map));
  } catch (e) {}
}

function parseHhMmToMinutes(str) {
  const m = String(str || '').match(/^(\d{2}):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function evaluateSmartReminders(nowDate = new Date()) {
  const cfg = getReminderConfig();
  if (!cfg.enabled) return [];
  const today = formatDateStr(nowDate);
  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();
  const fired = getReminderFiredLog();
  const log = state.logs && state.logs[today] ? state.logs[today] : null;
  const triggered = [];

  // 1. Adaptiver Wasser-Reminder (nur wenn Ziel noch nicht erreicht, tagsüber 09:00-21:00)
  if (cfg.waterEnabled && nowMin >= 9 * 60 && nowMin <= 21 * 60) {
    const waterMl = getDayWaterMl(today);
    const goalMl = getWaterGoalMl();
    const lastWaterMs = Number(fired.waterMs) || 0;
    const intervalMs = cfg.waterIntervalHours * 3600 * 1000;
    if (waterMl < goalMl && (nowDate.getTime() - lastWaterMs) >= intervalMs) {
      const remMl = goalMl - waterMl;
      triggered.push({
        key: 'waterMs',
        val: nowDate.getTime(),
        title: 'Trinkpause',
        body: `Aktuell ${formatLitersDe(waterMl)} L / ${formatLitersDe(goalMl)} L – noch ${remMl >= 1000 ? `${formatLitersDe(remMl)} L` : `${remMl} ml`} offen.`,
        tag: 'ff-water'
      });
    }
  }

  // 2. Morgen-Routine-Reminder (nur wenn aktivierte Routinen noch offen sind)
  if (cfg.routineEnabled) {
    const rMin = parseHhMmToMinutes(cfg.routineTime);
    if (rMin !== null && nowMin >= rMin && fired.routineDate !== today) {
      const enabledRoutines = getEnabledBuiltinRoutines();
      const openRoutines = enabledRoutines.filter(r => normalizeRoutineStatus(log?.routines?.[r.id]) === null);
      if (openRoutines.length > 0) {
        triggered.push({
          key: 'routineDate',
          val: today,
          title: 'Tägliche Routinen',
          body: `Noch offen für heute: ${openRoutines.map(r => r.name).join(', ')}.`,
          tag: 'ff-routine'
        });
      }
    }
  }

  // 3. Abend-Check-in (nur wenn noch Habits offen oder weniger als 50% der Kalorien geloggt)
  if (cfg.eveningEnabled) {
    const eMin = parseHhMmToMinutes(cfg.eveningCheckTime);
    if (eMin !== null && nowMin >= eMin && fired.eveningDate !== today) {
      const kcalToday = (log?.entries || []).reduce((s, e) => s + (Number(e.kcal) || 0), 0);
      const target = getDynamicCalorieTarget(today).total;
      const missingMeals = kcalToday < target * 0.5;
      const openRoutines = getEnabledBuiltinRoutines().filter(r => normalizeRoutineStatus(log?.routines?.[r.id]) === null).length;
      if (missingMeals || openRoutines > 0) {
        const parts = [];
        if (missingMeals) parts.push(`${Math.round(kcalToday)} / ${target} kcal geloggt`);
        if (openRoutines > 0) parts.push(`${openRoutines} Routine${openRoutines > 1 ? 'n' : ''} offen`);
        triggered.push({
          key: 'eveningDate',
          val: today,
          title: 'Abend-Check-in',
          body: parts.join(' · ') + ' – kurz abhaken?',
          tag: 'ff-evening'
        });
      }
    }
  }

  return triggered;
}

function checkSmartReminders() {
  updateReminderBellBadge();
  const due = evaluateSmartReminders(new Date());
  due.forEach(item => {
    setReminderFiredMark(item.key, item.val);
    sendLocalSmartNotification(item.title, item.body, item.tag);
  });
}

async function requestBrowserNotificationPermission() {
  if (typeof Notification === 'undefined') {
    showToast('Dieser Browser unterstützt keine System-Benachrichtigungen (In-App-Hinweise bleiben aktiv).');
    return;
  }
  try {
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      state.reminderConfig = { ...getReminderConfig(), enabled: true };
      saveState();
      updateReminderBellBadge();
      await sendLocalSmartNotification('Ember Erinnerungen aktiv', 'Du bekommst jetzt smarte Hinweise passend zu deinem Tagesstand.', 'ff-enabled', true);
    } else {
      showToast('Browser-Benachrichtigungen wurden nicht freigegeben.');
    }
  } catch (e) {
    showToast('Benachrichtigungs-Freigabe fehlgeschlagen.');
  }
  openReminderSettingsModal();
}

function updateReminderSettingField(field, value) {
  const cfg = { ...getReminderConfig() };
  cfg[field] = value;
  state.reminderConfig = normalizeReminderConfig(cfg);
  saveState();
  updateReminderBellBadge();
  openReminderSettingsModal('settings');
}

function openReminderSettingsModal(tab = activeReminderModalTab || 'inbox') {
  activeReminderModalTab = tab === 'settings' ? 'settings' : 'inbox';
  const cfg = getReminderConfig();
  const activeItems = getActiveSmartReminders();
  const hasNotifApi = typeof Notification !== 'undefined';
  const perm = hasNotifApi ? Notification.permission : 'unsupported';
  const permLabel = perm === 'granted' ? 'System-Benachrichtigungen aktiv' : (perm === 'denied' ? 'Im Browser blockiert' : 'Noch nicht freigegeben');
  const permTone = perm === 'granted'
    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
    : (perm === 'denied' ? 'bg-rose-500/15 border-rose-500/35 text-rose-300' : 'bg-zinc-900 border-border text-zinc-300');

  const inboxHtml = activeItems.length > 0
    ? `
      <div class="space-y-2.5">
        ${activeItems.map(it => {
          const borderCls = it.tone === 'sky'
            ? 'border-sky-500/30 bg-sky-500/5'
            : (it.tone === 'emerald'
              ? 'border-emerald-500/30 bg-emerald-500/5'
              : 'border-amber-500/30 bg-amber-500/5');
          return `
            <div class="rounded-2xl border p-3.5 space-y-2.5 ${borderCls}">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-semibold text-white">${it.title}</div>
                  <p class="text-[11px] text-zinc-300 mt-0.5 leading-snug">${it.body}</p>
                </div>
                <button type="button" onclick="dismissReminderForToday('${it.id}')" title="Für heute ausblenden" aria-label="Für heute ausblenden"
                  class="w-6 h-6 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/80 text-[11px] flex items-center justify-center shrink-0 transition">✕</button>
              </div>
              ${it.actionsHtml ? `<div class="flex flex-wrap gap-1.5">${it.actionsHtml}</div>` : ''}
            </div>
          `;
        }).join('')}
        <p class="text-[10px] text-zinc-500 text-center pt-1">
          Gilt nur für heute – offene Hinweise verfallen automatisch um Mitternacht.
        </p>
      </div>
    `
    : (!cfg.inAppEnabled ? `
      <div class="rounded-2xl bg-zinc-900 border border-border p-5 text-center space-y-2">
        <div class="text-sm font-semibold text-zinc-200">Erinnerungen sind deaktiviert</div>
        <button type="button" onclick="updateReminderSettingField('inAppEnabled', true)"
          class="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-[11px] transition">Wieder aktivieren</button>
      </div>
    ` : `
      <div class="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-5 text-center space-y-1">
        <div class="text-sm font-semibold text-emerald-300">✓ Alles erledigt für heute!</div>
        <p class="text-xs text-zinc-400">Wasserziel erreicht, Routinen abgehakt und Tagesbilanz gut im Blick.</p>
      </div>
    `);

  const settingsHtml = `
      <div class="flex items-center justify-between gap-2 rounded-2xl border p-3 ${permTone}">
        <span class="text-xs font-medium">${permLabel}</span>
        ${perm !== 'granted' && perm !== 'unsupported' ? `
          <button type="button" onclick="requestBrowserNotificationPermission()"
            class="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-[11px] shrink-0 transition">
            Freigeben
          </button>
        ` : (perm === 'granted' ? `
          <button type="button" onclick="sendLocalSmartNotification('Ember Test', 'Smarte Erinnerungen funktionieren einwandfrei!', 'ff-test', true)"
            class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 font-semibold text-[11px] shrink-0 transition">
            Testen
          </button>
        ` : '')}
      </div>

      <button type="button" onclick="updateReminderSettingField('inAppEnabled', ${!cfg.inAppEnabled})"
        class="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition ${
          cfg.inAppEnabled ? 'bg-emerald-500/15 border-emerald-500/45 text-white' : 'bg-zinc-900/90 border-border text-zinc-200'
        }">
        <div class="text-left">
          <div class="text-xs font-semibold">Erinnerungen in der App</div>
          <div class="text-[11px] text-zinc-400">Glocke &amp; Hinweisliste „Aktuell“</div>
        </div>
        <span class="px-2.5 py-1 rounded-xl text-[11px] font-bold ${cfg.inAppEnabled ? 'bg-emerald-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400'}">
          ${cfg.inAppEnabled ? 'An' : 'Aus'}
        </span>
      </button>

      <button type="button" onclick="updateReminderSettingField('enabled', ${!cfg.enabled})"
        class="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition ${
          cfg.enabled ? 'bg-emerald-500/15 border-emerald-500/45 text-white' : 'bg-zinc-900/90 border-border text-zinc-200'
        }">
        <div class="text-left">
          <div class="text-xs font-semibold">Pop-up-Hinweise aktivieren</div>
          <div class="text-[11px] text-zinc-400">Zusätzliche Browser-Benachrichtigungen nach Zeitplan</div>
        </div>
        <span class="px-2.5 py-1 rounded-xl text-[11px] font-bold ${cfg.enabled ? 'bg-emerald-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400'}">
          ${cfg.enabled ? 'An' : 'Aus'}
        </span>
      </button>

      <div class="space-y-2">
        <div class="rounded-2xl bg-zinc-900/80 border border-border p-3 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-xs font-semibold text-white">Wasser-Erinnerung</div>
            <div class="text-[11px] text-zinc-400">Solange Tagesziel noch offen ist</div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            ${[1, 2, 3].map(h => `
              <button type="button" onclick="updateReminderSettingField('waterIntervalHours', ${h})"
                class="px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                  cfg.waterEnabled && cfg.waterIntervalHours === h
                    ? 'bg-sky-500/20 border-sky-500/50 text-sky-300'
                    : 'bg-zinc-950 border-border text-zinc-400'
                }">${h}h</button>
            `).join('')}
            <button type="button" onclick="updateReminderSettingField('waterEnabled', ${!cfg.waterEnabled})"
              class="px-2 py-1 rounded-lg text-[11px] font-bold ${cfg.waterEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-zinc-800 text-zinc-500'}">
              ${cfg.waterEnabled ? 'An' : 'Aus'}
            </button>
          </div>
        </div>

        <div class="rounded-2xl bg-zinc-900/80 border border-border p-3 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-xs font-semibold text-white">Morgen-Routinen</div>
            <div class="text-[11px] text-zinc-400">Offene Supplements &amp; Basics</div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <input type="time" value="${cfg.routineTime}" onchange="updateReminderSettingField('routineTime', this.value)"
              class="px-2 py-1 rounded-lg bg-zinc-950 border border-border text-xs text-white" />
            <button type="button" onclick="updateReminderSettingField('routineEnabled', ${!cfg.routineEnabled})"
              class="px-2 py-1 rounded-lg text-[11px] font-bold ${cfg.routineEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-zinc-800 text-zinc-500'}">
              ${cfg.routineEnabled ? 'An' : 'Aus'}
            </button>
          </div>
        </div>

        <div class="rounded-2xl bg-zinc-900/80 border border-border p-3 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-xs font-semibold text-white">Abend-Check-in</div>
            <div class="text-[11px] text-zinc-400">Falls Mahlzeiten oder Habits fehlen</div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <input type="time" value="${cfg.eveningCheckTime}" onchange="updateReminderSettingField('eveningCheckTime', this.value)"
              class="px-2 py-1 rounded-lg bg-zinc-950 border border-border text-xs text-white" />
            <button type="button" onclick="updateReminderSettingField('eveningEnabled', ${!cfg.eveningEnabled})"
              class="px-2 py-1 rounded-lg text-[11px] font-bold ${cfg.eveningEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-zinc-800 text-zinc-500'}">
              ${cfg.eveningEnabled ? 'An' : 'Aus'}
            </button>
          </div>
        </div>

        <div class="rounded-2xl bg-zinc-900/80 border border-border p-3 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-xs font-semibold text-white">Pausentimer-Signal im Training</div>
            <div class="text-[11px] text-zinc-400">Ton &amp; Hinweis nach Ablauf der Pause</div>
          </div>
          <button type="button" onclick="updateReminderSettingField('restTimerNotify', ${!cfg.restTimerNotify})"
            class="px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${cfg.restTimerNotify ? 'bg-emerald-500/20 text-emerald-300' : 'bg-zinc-800 text-zinc-500'}">
            ${cfg.restTimerNotify ? 'An' : 'Aus'}
          </button>
        </div>
      </div>

      <p class="text-[10px] text-zinc-500 leading-relaxed">
        Hinweis: Als reine statische PWA ohne externen Push-Server greifen Pop-up-Hinweise, sobald die App geöffnet, minimiert oder wieder aufgerufen wird.
      </p>
  `;

  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Erinnerungen</h3>
          <p class="text-[11px] text-zinc-400">${activeItems.length > 0 ? `${activeItems.length} offene ${activeItems.length === 1 ? 'Erinnerung' : 'Erinnerungen'} für heute` : 'Heute alles im grünen Bereich'}</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <div class="grid grid-cols-2 gap-1 bg-zinc-950/80 border border-border rounded-2xl p-1">
        <button type="button" onclick="openReminderSettingsModal('inbox')"
          class="py-1.5 rounded-xl text-xs font-semibold transition ${
            activeReminderModalTab === 'inbox' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
          }">Aktuell (${activeItems.length})</button>
        <button type="button" onclick="openReminderSettingsModal('settings')"
          class="py-1.5 rounded-xl text-xs font-semibold transition ${
            activeReminderModalTab === 'settings' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
          }">Einstellungen</button>
      </div>

      ${activeReminderModalTab === 'inbox' ? inboxHtml : settingsHtml}

      <button type="button" onclick="closeModal()" class="w-full py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs transition">
        Schließen
      </button>
    </div>
  `);
}

// ---------- PWA ICON & MANIFEST SETUP ----------
let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});

function generateAppIconDataUrl(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const r = size * 0.22;

  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(size - r, 0);
  ctx.quadraticCurveTo(size, 0, size, r);
  ctx.lineTo(size, size - r);
  ctx.quadraticCurveTo(size, size, size - r, size);
  ctx.lineTo(r, size);
  ctx.quadraticCurveTo(0, size, 0, size - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#1c1009');
  grad.addColorStop(1, '#09090b');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.scale(size / 512, size / 512);
  const fl = ctx.createLinearGradient(150, 440, 370, 60);
  fl.addColorStop(0, '#f43f5e'); fl.addColorStop(0.55, '#f97316'); fl.addColorStop(1, '#fbbf24');
  ctx.fillStyle = fl;
  ctx.fill(new Path2D('M262 58C276 138 372 170 372 292C372 376 324 440 256 440C188 440 140 376 140 292C140 238 170 202 198 174C200 212 218 234 238 242C228 172 238 108 262 58Z'));
  ctx.fillStyle = '#fdba74';
  ctx.fill(new Path2D('M256 292C288 326 312 348 312 384C312 416 288 436 256 436C224 436 200 416 200 384C200 348 224 326 256 292Z'));
  ctx.restore();

  return canvas.toDataURL('image/png');
}

(function initPwaMetadata() {
  try {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  } catch (e) {}
})();

// ---------- STATE & STORAGE ----------
const STORAGE_KEY = 'fuel_and_flow_v4';

function formatDateStr(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayStr() {
  return formatDateStr(new Date());
}

// Zurückliegende Tage: Food-Änderungen nur nach Rückfrage (pro Tag einmal bestätigen, bis ein anderer Tag gewählt wird)
let pastDayUnlockedDate = null;
function confirmPastDayEdit(dateStr) {
  const d = dateStr || state.selectedDate;
  if (!d || d >= getTodayStr()) return true;
  if (pastDayUnlockedDate === d) return true;
  const ok = confirm(`Du änderst einen zurückliegenden Tag (${formatDisplayDate(d)}). Wirklich fortfahren?`);
  if (ok) pastDayUnlockedDate = d;
  return ok;
}

function getPastDateStr(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return formatDateStr(d);
}

// Normalisiert alte boolean-Werte (true/false) auf 'consumed' | 'clean' | null
function normalizeHabitStatus(val) {
  if (val === 'consumed' || val === true) return 'consumed';
  if (val === 'clean' || val === false) return 'clean';
  return null; // nicht erfasst -> Gelb
}

// Aggregierter Nikotin-Status: Rot ('consumed') sobald Zigaretten ODER Vape konsumiert wurden
function getCombinedNicotineStatus(log) {
  if (!log || !log.badHabits) return null;
  const cig = normalizeHabitStatus(log.badHabits.cigarettes);
  const vape = normalizeHabitStatus(log.badHabits.vape);
  if (cig === 'consumed' || vape === 'consumed') return 'consumed';
  if (cig === 'clean' || vape === 'clean') return 'clean';
  return null;
}

const BUILTIN_ROUTINE_DEFS = [
  { id: 'creatine', name: 'Kreatin', icon: '💊' },
  { id: 'skincare', name: 'Skincare', icon: '🧴' },
  { id: 'sertraline', name: 'Sertralin', icon: '💊' }
];

function createDefaultHabitConfig() {
  return {
    categories: {
      alcohol: true,
      nicotine: true,
      sport: true,
      routine: true
    },
    routineItems: {
      creatine: true,
      skincare: true,
      sertraline: true
    },
    customHabits: []
  };
}

function normalizeHabitConfig(raw) {
  const def = createDefaultHabitConfig();
  if (!raw || typeof raw !== 'object') return def;
  const rawCats = raw.categories && typeof raw.categories === 'object' ? raw.categories : {};
  const rawRoutines = raw.routineItems && typeof raw.routineItems === 'object' ? raw.routineItems : {};
  const rawCustom = Array.isArray(raw.customHabits) ? raw.customHabits : [];

  const seen = new Set();
  const customHabits = [];
  rawCustom.forEach((h, idx) => {
    if (!h || typeof h !== 'object') return;
    const id = String(h.id || `ch_${idx}`).trim();
    const name = String(h.name || '').trim();
    if (!id || !name || seen.has(id)) return;
    seen.add(id);
    customHabits.push({
      id,
      name,
      icon: String(h.icon || '⭐').trim().slice(0, 4) || '⭐',
      type: h.type === 'avoid' ? 'avoid' : 'positive',
      enabled: h.enabled !== false,
      showInQuickCheck: h.showInQuickCheck !== false
    });
  });

  return {
    categories: {
      alcohol: rawCats.alcohol !== false,
      nicotine: rawCats.nicotine !== false,
      sport: rawCats.sport !== false,
      routine: rawCats.routine !== false
    },
    routineItems: {
      creatine: rawRoutines.creatine !== false,
      skincare: rawRoutines.skincare !== false,
      sertraline: rawRoutines.sertraline !== false
    },
    customHabits
  };
}

function getHabitConfig() {
  state.habitConfig = normalizeHabitConfig(state.habitConfig);
  return state.habitConfig;
}

function isHabitCategoryEnabled(catId) {
  const cfg = getHabitConfig();
  return Boolean(cfg.categories[catId]);
}

function getEnabledBuiltinRoutines() {
  const cfg = getHabitConfig();
  if (!cfg.categories.routine) return [];
  return BUILTIN_ROUTINE_DEFS.filter(r => cfg.routineItems[r.id] !== false);
}

function getCustomHabits(onlyEnabled = false) {
  const list = getHabitConfig().customHabits;
  return onlyEnabled ? list.filter(h => h.enabled !== false) : list;
}

function getCustomHabitById(habitId) {
  return getHabitConfig().customHabits.find(h => h.id === habitId) || null;
}

// Tagesabschluss: Ein vergangener Tag (< heute), an dem ein positives Habit/eine Routine nicht aktiv abgehakt wurde,
// gilt als „nicht erfolgt“ (false). Der heutige Tag bleibt offen (null). Vor dem ersten erfassten Tag gilt nichts als verpasst.
let _firstLogDateCache = { n: -1, val: '' };
function getFirstLogDateStr() {
  const keys = Object.keys(state.logs || {});
  if (_firstLogDateCache.n !== keys.length) {
    let min = '';
    keys.forEach(k => { if (/^\d{4}-\d{2}-\d{2}$/.test(k) && (!min || k < min)) min = k; });
    _firstLogDateCache = { n: keys.length, val: min };
  }
  return _firstLogDateCache.val;
}

function isMissedDay(dateStr) {
  if (!dateStr || dateStr >= getTodayStr()) return false;
  const first = getFirstLogDateStr();
  return Boolean(first) && dateStr >= first;
}

function getRoutineValue(log, key, dateStr) {
  const v = normalizeRoutineStatus(log && log.routines ? log.routines[key] : null);
  return v === null && isMissedDay(dateStr) ? false : v;
}

function getCustomHabitValue(log, habit, dateStr) {
  if (!habit) return null;
  const raw = log && log.customHabits ? log.customHabits[habit.id] : null;
  if (habit.type === 'avoid') return normalizeHabitStatus(raw);
  const v = normalizeRoutineStatus(raw);
  return v === null && isMissedDay(dateStr) ? false : v;
}

function getAvailableHeatmapTabs() {
  const cfg = getHabitConfig();
  const tabs = [];
  if (cfg.categories.alcohol) tabs.push({ id: 'alcohol', label: '🍷 Alkohol', kind: 'builtin' });
  if (cfg.categories.nicotine) tabs.push({ id: 'nicotine', label: '💨 Nikotin', kind: 'builtin' });
  if (cfg.categories.sport) tabs.push({ id: 'sport', label: '⚡ Sport', kind: 'builtin' });
  if (cfg.categories.routine && getEnabledBuiltinRoutines().length > 0) {
    tabs.push({ id: 'routine', label: '✨ Routine', kind: 'builtin' });
  }
  getCustomHabits(true).forEach(h => {
    tabs.push({ id: `custom:${h.id}`, label: `${h.icon} ${h.name}`, kind: 'custom', customHabit: h });
  });
  return tabs;
}

function buildInitialState() {
  const today = getTodayStr();
  const logs = {};
  for (let i = 0; i < 7; i++) {
    const ds = getPastDateStr(i);
    logs[ds] = {
      entries: [],
      badHabits: {
        cigarettes: i === 0 ? null : 'consumed',
        vape: i === 0 ? null : 'clean',
        alcohol: i === 0 ? 'consumed' : 'clean'
      }
    };
  }

  return {
    selectedDate: today,
    calorieGoal: 2400,
    proteinGoal: 160,
    carbsGoal: 260,
    fatGoal: 75,
    recipes: [
      {
        id: 'rec_porridge',
        name: 'Protein-Porridge Basis',
        items: [
          { id: 'i1', name: 'Haferflocken (zart)', grams: 80, kcal100: 372, p100: 13.5, c100: 58.7, f100: 7.0 },
          { id: 'i2', name: 'Sojamilch ungesüßt', grams: 250, kcal100: 33, p100: 3.3, c100: 0.2, f100: 1.8 },
          { id: 'i3', name: 'Apfel (frisch)', grams: 140, kcal100: 52, p100: 0.3, c100: 13.8, f100: 0.2 },
          { id: 'i4', name: 'Walnüsse', grams: 15, kcal100: 654, p100: 15.2, c100: 13.7, f100: 65.2 }
        ]
      },
      {
        id: 'rec_tofu_bowl',
        name: 'Räuchertofu-Reis-Bowl',
        items: [
          { id: 'i5', name: 'Räuchertofu', grams: 175, kcal100: 176, p100: 18.0, c100: 2.1, f100: 10.5 },
          { id: 'i6', name: 'Basmatireis (roh)', grams: 90, kcal100: 350, p100: 7.5, c100: 77.0, f100: 0.8 },
          { id: 'i7', name: 'Brokkoli', grams: 200, kcal100: 34, p100: 2.8, c100: 6.6, f100: 0.4 },
          { id: 'i8', name: 'Olivenöl', grams: 10, kcal100: 884, p100: 0, c100: 0, f100: 100 }
        ]
      }
    ],
    sportHabits: [
      { id: 'sp_gym', name: 'Gym / Krafttraining' },
      { id: 'sp_run', name: 'Laufen' },
      { id: 'sp_surf', name: 'Surfen / Mobility' }
    ],
    snacks: [],
    mealPlan: { days: {} },
    shoppingList: [],
    shoppingHistory: [],
    exerciseMeta: {},
    waterGoalMl: 2500,
    userProfile: { sex: 'male', heightCm: 175, age: 36, activityFactor: 1.35 },
    profileOnboarded: false,
    sportWeeklyGoal: 3,
    sportStartConfig: { showFitness: true, activities: ['Joggen', 'Fußball'], customActivities: [] },
    foodTabConfig: { showPlan: false },
    reminderConfig: {
      enabled: false,
      inAppEnabled: true,
      waterEnabled: true,
      waterIntervalHours: 2,
      routineEnabled: true,
      routineTime: '09:00',
      eveningEnabled: true,
      eveningCheckTime: '20:30',
      restTimerNotify: true
    },
    autoRestConfig: { seconds: 180, autoStart: false },
    habitConfig: createDefaultHabitConfig(),
    weightHistory: [],
    logs: {}
  };
}

function isDemoWeightEntry(w) {
  if (!w || typeof w !== 'object') return false;
  if (w.timeStr || w.bmi != null || w.bodyWater != null || w.bmr != null || w.subcutaneousFat != null || w.visceralFat != null) {
    return false;
  }
  const wt = Number(w.weight), bf = Number(w.bodyFat), mu = Number(w.muscle), age = Number(w.bioAge);
  return (
    (wt === 74.0 && bf === 15.9 && mu === 59.4 && age === 34) ||
    (wt === 74.2 && bf === 16.1 && mu === 59.3 && age === 34) ||
    (wt === 74.6 && bf === 16.4 && mu === 59.1 && age === 35)
  );
}

function stripDemoWeightEntries(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter(w => !isDemoWeightEntry(w));
}

let removedDemoWeightsOnLoad = false;
let state = (() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        parsed.recipes = Array.isArray(parsed.recipes) ? parsed.recipes : [];
        parsed.snacks = Array.isArray(parsed.snacks) ? parsed.snacks : [];
        parsed.mealPlan = (parsed.mealPlan && typeof parsed.mealPlan === 'object' && parsed.mealPlan.days && typeof parsed.mealPlan.days === 'object')
          ? parsed.mealPlan
          : { days: {} };
        parsed.shoppingList = Array.isArray(parsed.shoppingList) ? parsed.shoppingList : [];
        parsed.shoppingHistory = Array.isArray(parsed.shoppingHistory) ? parsed.shoppingHistory : [];
        parsed.exerciseMeta = (parsed.exerciseMeta && typeof parsed.exerciseMeta === 'object' && !Array.isArray(parsed.exerciseMeta)) ? parsed.exerciseMeta : {};
        parsed.waterGoalMl = Math.max(500, Math.round(Number(parsed.waterGoalMl) || 2500));
        parsed.userProfile = normalizeUserProfile(parsed.userProfile);
        // Bestehende Daten ohne Flag = Bestandsnutzer → keine Erststart-Abfrage
        parsed.profileOnboarded = parsed.profileOnboarded !== false;
        parsed.sportWeeklyGoal = Math.max(1, Math.min(7, Math.round(Number(parsed.sportWeeklyGoal) || 3)));
        parsed.sportStartConfig = (parsed.sportStartConfig && typeof parsed.sportStartConfig === 'object')
          ? {
              showFitness: parsed.sportStartConfig.showFitness !== false,
              activities: Array.isArray(parsed.sportStartConfig.activities)
                ? [...new Set(parsed.sportStartConfig.activities.map(x => String(x || '').trim()).filter(Boolean))]
                : ['Joggen', 'Fußball'],
              customActivities: Array.isArray(parsed.sportStartConfig.customActivities) ? parsed.sportStartConfig.customActivities : []
            }
          : { showFitness: true, activities: ['Joggen', 'Fußball'], customActivities: [] };
        parsed.foodTabConfig = (parsed.foodTabConfig && typeof parsed.foodTabConfig === 'object')
          ? { showPlan: parsed.foodTabConfig.showPlan === true }
          : { showPlan: false };
        parsed.reminderConfig = normalizeReminderConfig(parsed.reminderConfig);
        parsed.autoRestConfig = normalizeAutoRestConfig(parsed.autoRestConfig);
        { const hp = normalizeHeaderPins(parsed.headerPins); if (hp) parsed.headerPins = hp; else delete parsed.headerPins; }
        { const nc = normalizeNavConfig(parsed.navConfig); if (nc) parsed.navConfig = nc; else delete parsed.navConfig; }
        parsed.sportHabits = Array.isArray(parsed.sportHabits) ? parsed.sportHabits : [];
        parsed.workouts = Array.isArray(parsed.workouts) ? parsed.workouts : [];
        const rawW = Array.isArray(parsed.weightHistory) ? parsed.weightHistory : [];
        parsed.weightHistory = stripDemoWeightEntries(rawW);
        if (parsed.weightHistory.length < rawW.length) {
          removedDemoWeightsOnLoad = true;
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed)); } catch (e) {}
        }
        parsed.logs = parsed.logs && typeof parsed.logs === 'object' ? parsed.logs : {};
        parsed.habitConfig = normalizeHabitConfig(parsed.habitConfig);
        normalizeInventoryState(parsed);
        // Beim App-Start immer auf das heutige Datum starten (nie auf einem alten Datum aus Cache/Sync hängen bleiben)
        parsed.selectedDate = getTodayStr();
        return parsed;
      }
    }
  } catch (e) {}
  return buildInitialState();
})();

let lastAutoTodayDate = getTodayStr();
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    const nowToday = getTodayStr();
    if (nowToday !== lastAutoTodayDate) {
      if (state.selectedDate === lastAutoTodayDate) {
        state.selectedDate = nowToday;
        if (typeof render === 'function') render();
      }
      lastAutoTodayDate = nowToday;
    }
  });
}

// ---------- SUPABASE CLOUD SYNC & OFFLINE-QUEUE ----------
const SYNC_CFG_KEY = 'fuel_and_flow_sync_cfg';
const SYNC_META_KEY = 'fuel_and_flow_sync_meta';
const SYNC_FETCH_TIMEOUT_MS = 15000;
const TOMBSTONE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

let syncTimer = null;
let syncRetryTimer = null;
let syncRetryAttempt = 0;
let isSyncInFlight = false;
let lastSyncStatusMsg = '';
let lastSyncStatusErr = false;

function loadSyncMeta() {
  try {
    const raw = JSON.parse(localStorage.getItem(SYNC_META_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return {
        pendingPush: Boolean(raw.pendingPush),
        pendingCount: Math.max(0, Number(raw.pendingCount) || 0),
        pendingSince: raw.pendingSince || null,
        lastRemoteTimestamp: raw.lastRemoteTimestamp || null,
        lastSyncedAt: raw.lastSyncedAt || null
      };
    }
  } catch (e) {}
  return {
    pendingPush: false,
    pendingCount: 0,
    pendingSince: null,
    lastRemoteTimestamp: null,
    lastSyncedAt: null
  };
}

let syncMeta = loadSyncMeta();
let lastRemoteTimestamp = syncMeta.lastRemoteTimestamp;
let hasPendingLocalPush = syncMeta.pendingPush;

function persistSyncMeta() {
  syncMeta.lastRemoteTimestamp = lastRemoteTimestamp;
  syncMeta.pendingPush = hasPendingLocalPush;
  try {
    localStorage.setItem(SYNC_META_KEY, JSON.stringify(syncMeta));
  } catch (e) {}
}

function setPendingLocalPush(isPending, increment = false) {
  hasPendingLocalPush = Boolean(isPending);
  if (hasPendingLocalPush) {
    if (!syncMeta.pendingSince) syncMeta.pendingSince = new Date().toISOString();
    if (increment) syncMeta.pendingCount = (syncMeta.pendingCount || 0) + 1;
    else if (!syncMeta.pendingCount) syncMeta.pendingCount = 1;
  } else {
    syncMeta.pendingCount = 0;
    syncMeta.pendingSince = null;
    syncMeta.lastSyncedAt = new Date().toISOString();
  }
  persistSyncMeta();
  updateOfflineBanner();
}

function setLastSyncedRemoteTs(ts) {
  if (!ts) return;
  lastRemoteTimestamp = ts;
  persistSyncMeta();
}

function isAppOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function pruneDeletedIds(rawMap) {
  const out = {};
  if (!rawMap || typeof rawMap !== 'object') return out;
  const cutoff = Date.now() - TOMBSTONE_TTL_MS;
  Object.keys(rawMap).forEach(id => {
    const ts = rawMap[id];
    const ms = parseSyncTs(ts);
    if (id && (ms === 0 || ms >= cutoff)) {
      out[id] = typeof ts === 'string' ? ts : new Date().toISOString();
    }
  });
  return out;
}

function markDeletedId(id) {
  if (!id) return;
  if (!state._deletedIds || typeof state._deletedIds !== 'object') {
    state._deletedIds = {};
  }
  state._deletedIds[String(id)] = nextMonotonicIsoTs();
}

// Tombstone-Schlüssel eines Materialbelegs (Belege haben keine eigene Löschfunktion, nur Storno; hier nur für die Bereinigung unten)
function materialDocTombKey(d) {
  return 'mdoc:' + (d && (d.id || (d.docId + '|' + d.timestamp)));
}

// Bereinigung Altbelege: Zweitbeleg „→ Direktverzehr“ (unbewertet, 0 €) beim Rezept-Loggen wandert in den zugehörigen
// bewerteten „− WA Verbrauch“ (gleiches Buchungsdatum + gleiche referenceId = Log-Eintrag). Positionen (ohne Bestandswirkung) und
// Nährwert-Snapshots werden übernommen, der WA-Beleg bekommt usage = 'DIRECT_CONSUMPTION'. Der 0-€-Beleg wird OHNE Storno entfernt
// (er hat nie Bestand bewegt) und per Tombstone markiert, damit der Cloud-Merge ihn nicht zurückbringt.
// Idempotent: ohne passenden 0-€-Beleg passiert nichts. Läuft beim Laden/Import/Cloud-Merge (normalizeInventoryState).
function mergeDirectConsumptionDocs(obj) {
  if (!obj || !Array.isArray(obj.materialDocuments) || !obj.materialDocuments.length) return 0;
  const docs = obj.materialDocuments;
  const isZero = d => (d.items || []).every(l => !(Number(l.totalValue) > 0));
  const isDc = d => d.movementType === 'DIRECT_CONSUMPTION' && !d.isReversed && d.valuation === 'UNVALUED' && isZero(d) && (d.items || []).length > 0;
  const dcs = docs.filter(isDc);
  if (!dcs.length) return 0;
  const nowIso = new Date().toISOString();
  const removed = new Set();
  const addMacros = (a, b) => {
    if (!a && !b) return null;
    const r = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    Object.keys(r).forEach(k => { r[k] = Math.round(((Number(a && a[k]) || 0) + (Number(b && b[k]) || 0)) * 10) / 10; });
    return r;
  };
  dcs.forEach(dc => {
    const name = String(dc.referenceLabel || '').replace(/^Direktverzehr:\s*/, '').trim();
    const cands = docs.filter(g => g.movementType === 'GI_CONSUMPTION' && !g.isReversed && g.postingDate === dc.postingDate && !removed.has(g) &&
      (dc.referenceId ? g.referenceId === dc.referenceId : (!g.referenceId && name && g.referenceLabel === `Daily Log: ${name}`)));
    if (cands.length !== 1) return; // nicht eindeutig zuordenbar: unverändert lassen
    const gi = cands[0];
    const taken = new Set((gi.items || []).map(l => l.id).filter(Boolean));
    gi.items = (gi.items || []).concat((dc.items || []).map(l => ({ ...l, ...(l.id && taken.has(l.id) ? { id: undefined } : {}) })));
    gi.items.forEach((l, i) => { l.line = i + 1; if (l.id === undefined) delete l.id; });
    gi.snapshotMacros = addMacros(gi.snapshotMacros, dc.snapshotMacros);
    gi.snapshotCost = Math.round(((Number(gi.snapshotCost) || 0) + (Number(dc.snapshotCost) || 0)) * 10000) / 10000;
    gi.usage = 'DIRECT_CONSUMPTION';
    gi.mergedDocIds = [...(gi.mergedDocIds || []), dc.docId];
    removed.add(dc);
    if (!obj._deletedIds || typeof obj._deletedIds !== 'object') obj._deletedIds = {};
    obj._deletedIds[materialDocTombKey(dc)] = nowIso;
    Object.keys(obj.logs || {}).forEach(dk => ((obj.logs[dk] && obj.logs[dk].entries) || []).forEach(e => { if (e && e.dcDocId === dc.docId) delete e.dcDocId; }));
  });
  if (removed.size) obj.materialDocuments = docs.filter(d => !removed.has(d));
  return removed.size;
}

// Warenwirtschaft: neue Felder defensiv initialisieren (ältere Stände / Cloud-Stände ohne diese Felder)
function normalizeInventoryState(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  obj.settings = (obj.settings && typeof obj.settings === 'object' && !Array.isArray(obj.settings)) ? obj.settings : {};
  obj.settings.inventoryEnabled = obj.settings.inventoryEnabled === true;
  obj.purchases = Array.isArray(obj.purchases) ? obj.purchases.filter(p => p && p.id) : [];
  obj.inventory = (obj.inventory && typeof obj.inventory === 'object' && !Array.isArray(obj.inventory)) ? obj.inventory : {};
  obj.receiptAliases = (obj.receiptAliases && typeof obj.receiptAliases === 'object' && !Array.isArray(obj.receiptAliases)) ? obj.receiptAliases : {};
  obj.invWaste = Array.isArray(obj.invWaste) ? obj.invWaste.filter(w => w && w.id) : [];
  obj.invMoves = Array.isArray(obj.invMoves) ? obj.invMoves.filter(m => m && m.id) : [];
  obj.materialDocuments = Array.isArray(obj.materialDocuments) ? obj.materialDocuments.filter(d => d && d.docId && Array.isArray(d.items)) : [];
  mergeDirectConsumptionDocs(obj);
  // Materialstamm & Stücklisten (materials.js)
  obj.materials = Array.isArray(obj.materials) ? obj.materials.filter(m => m && m.id) : [];
  obj.bomItems = Array.isArray(obj.bomItems) ? obj.bomItems.filter(b => b && b.id) : [];
  obj.schemaVersion = Math.max(1, Math.round(Number(obj.schemaVersion) || 1));
  // Sport-Belege & Equipment (Addon sport-assets.js)
  const mods = (obj.settings.modules && typeof obj.settings.modules === 'object' && !Array.isArray(obj.settings.modules)) ? obj.settings.modules : {};
  obj.settings.modules = { ...mods, sportReceipts: mods.sportReceipts === true };
  obj.sportAssets = Array.isArray(obj.sportAssets) ? obj.sportAssets.filter(a => a && a.id) : [];
  obj.sportDocuments = Array.isArray(obj.sportDocuments) ? obj.sportDocuments.filter(d => d && d.docId) : [];
  obj.sportRecords = Array.isArray(obj.sportRecords) ? obj.sportRecords.filter(r => r && r.id).map(r => ({ ...r, photos: Array.isArray(r.photos) ? r.photos.filter(p => p && p.id) : [] })) : [];
  return obj;
}

function normalizeLoadedState(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  obj.recipes = Array.isArray(obj.recipes) ? obj.recipes : [];
  obj.snacks = Array.isArray(obj.snacks) ? obj.snacks : [];
  obj.mealPlan = (obj.mealPlan && typeof obj.mealPlan === 'object' && obj.mealPlan.days && typeof obj.mealPlan.days === 'object')
    ? obj.mealPlan
    : { days: {} };
  obj.shoppingList = Array.isArray(obj.shoppingList) ? obj.shoppingList : [];
  obj.shoppingHistory = Array.isArray(obj.shoppingHistory) ? obj.shoppingHistory : [];
  obj.exerciseMeta = (obj.exerciseMeta && typeof obj.exerciseMeta === 'object' && !Array.isArray(obj.exerciseMeta)) ? obj.exerciseMeta : {};
  obj.waterGoalMl = Math.max(500, Math.round(Number(obj.waterGoalMl) || 2500));
  obj.userProfile = normalizeUserProfile(obj.userProfile);
  obj.profileOnboarded = obj.profileOnboarded !== false;
  obj.sportWeeklyGoal = Math.max(1, Math.min(7, Math.round(Number(obj.sportWeeklyGoal) || 3)));
  obj.sportStartConfig = (obj.sportStartConfig && typeof obj.sportStartConfig === 'object')
    ? {
        showFitness: obj.sportStartConfig.showFitness !== false,
        activities: Array.isArray(obj.sportStartConfig.activities)
          ? [...new Set(obj.sportStartConfig.activities.map(x => String(x || '').trim()).filter(Boolean))]
          : ['Joggen', 'Fußball'],
        customActivities: Array.isArray(obj.sportStartConfig.customActivities) ? obj.sportStartConfig.customActivities : []
      }
    : { showFitness: true, activities: ['Joggen', 'Fußball'], customActivities: [] };
  obj.foodTabConfig = (obj.foodTabConfig && typeof obj.foodTabConfig === 'object')
    ? { showPlan: obj.foodTabConfig.showPlan === true }
    : { showPlan: false };
  obj.reminderConfig = normalizeReminderConfig(obj.reminderConfig);
  obj.autoRestConfig = normalizeAutoRestConfig(obj.autoRestConfig);
  { const hp = normalizeHeaderPins(obj.headerPins); if (hp) obj.headerPins = hp; else delete obj.headerPins; }
  { const nc = normalizeNavConfig(obj.navConfig); if (nc) obj.navConfig = nc; else delete obj.navConfig; }
  obj.sportHabits = Array.isArray(obj.sportHabits) ? obj.sportHabits : [];
  obj.workouts = Array.isArray(obj.workouts) ? obj.workouts : [];
  obj.weightHistory = stripDemoWeightEntries(Array.isArray(obj.weightHistory) ? obj.weightHistory : []);
  obj.logs = obj.logs && typeof obj.logs === 'object' ? obj.logs : {};
  obj.habitConfig = normalizeHabitConfig(obj.habitConfig);
  normalizeInventoryState(obj);
  obj._deletedIds = pruneDeletedIds(obj._deletedIds);
  return obj;
}

// ---------- FOTO-SPEICHER (IndexedDB) ----------
// Fotos (Rezepte & Übungen) liegen im Arbeitsspeicher weiterhin als `dataUrl` im State (Rendering & Cloud-Sync unverändert),
// werden aber lokal in IndexedDB abgelegt und beim Schreiben nach localStorage aus dem JSON entfernt (~5-MB-Limit).
// Sicherheitsnetz: Ein Foto wird erst dann aus localStorage entfernt, wenn es nachweislich in IndexedDB gespeichert ist.
const PHOTO_DB_NAME = 'fuel_and_flow_photos';
const PHOTO_DB_STORE = 'photos';
const persistedPhotoIds = new Set();
let photoDbPromise = null;
let photoFlushTimer = null;

function isPhotoDataUrl(v) {
  return typeof v === 'string' && (v.startsWith('data:image/') || v.startsWith('data:application/pdf'));
}

function openPhotoDb() {
  if (photoDbPromise) return photoDbPromise;
  photoDbPromise = new Promise(resolve => {
    try {
      if (typeof indexedDB === 'undefined' || !indexedDB) return resolve(null);
      const req = indexedDB.open(PHOTO_DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(PHOTO_DB_STORE)) req.result.createObjectStore(PHOTO_DB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch (e) { resolve(null); }
  });
  return photoDbPromise;
}

function photoDbRequest(db, mode, fn) {
  return new Promise(resolve => {
    try {
      const tx = db.transaction(PHOTO_DB_STORE, mode);
      const req = fn(tx.objectStore(PHOTO_DB_STORE));
      tx.oncomplete = () => resolve({ ok: true, value: req ? req.result : undefined });
      tx.onerror = () => resolve({ ok: false });
      tx.onabort = () => resolve({ ok: false });
    } catch (e) { resolve({ ok: false }); }
  });
}

function collectPhotoLists(st) {
  const lists = [];
  (st && st.recipes || []).forEach(r => { if (r && Array.isArray(r.photos)) lists.push(r.photos); });
  Object.values((st && st.exerciseMeta) || {}).forEach(m => { if (m && Array.isArray(m.photos)) lists.push(m.photos); });
  if (st && st.userProfile && Array.isArray(st.userProfile.photos)) lists.push(st.userProfile.photos);
  (st && st.sportRecords || []).forEach(r => { if (r && Array.isArray(r.photos)) lists.push(r.photos); });
  return lists;
}

// Schreibt neue Fotos nach IndexedDB. Liefert die Anzahl neu gesicherter Fotos (0 = nichts zu tun / IndexedDB nicht verfügbar).
async function flushPhotosToIdb(st = state) {
  const pending = [];
  collectPhotoLists(st).forEach(list => list.forEach(p => {
    if (p && p.id && isPhotoDataUrl(p.dataUrl) && !persistedPhotoIds.has(p.id)) pending.push(p);
  }));
  if (!pending.length) return 0;
  const db = await openPhotoDb();
  if (!db) return 0;
  let saved = 0;
  for (const p of pending) {
    const res = await photoDbRequest(db, 'readwrite', store => store.put(p.dataUrl, p.id));
    if (res.ok) { persistedPhotoIds.add(p.id); saved++; }
  }
  return saved;
}

// Holt entfernte Foto-Daten aus IndexedDB zurück in den State (Start der App).
async function hydratePhotosFromIdb(st = state) {
  const db = await openPhotoDb();
  if (!db) return 0;
  let restored = 0;
  for (const list of collectPhotoLists(st)) {
    for (const p of list) {
      if (!p || !p.id) continue;
      if (isPhotoDataUrl(p.dataUrl)) continue;
      const res = await photoDbRequest(db, 'readonly', store => store.get(p.id));
      if (res.ok && isPhotoDataUrl(res.value)) {
        p.dataUrl = res.value;
        persistedPhotoIds.add(p.id);
        restored++;
      }
    }
  }
  return restored;
}

function serializeStateForLocal(st = state) {
  return JSON.stringify(st, (key, val) => {
    if (key === 'photos' && Array.isArray(val)) {
      return val.map(p => {
        if (p && p.id && isPhotoDataUrl(p.dataUrl) && persistedPhotoIds.has(p.id)) {
          const { dataUrl, ...rest } = p;
          return rest;
        }
        return p;
      });
    }
    return val;
  });
}

// Wirft bei vollem Speicher (wie localStorage.setItem), damit bestehende try/catch-Pfade weiter greifen.
function persistStateLocal() {
  localStorage.setItem(STORAGE_KEY, serializeStateForLocal(state));
  schedulePhotoFlush();
}

function schedulePhotoFlush() {
  clearTimeout(photoFlushTimer);
  photoFlushTimer = setTimeout(async () => {
    try {
      const saved = await flushPhotosToIdb(state);
      if (saved > 0) { try { persistStateLocal(); } catch (e) {} }
    } catch (e) {}
  }, 400);
}

// Sync & Cloud-Push dürfen erst starten, wenn Foto-Daten aus IndexedDB zurück im State sind (sonst würden leere Foto-Stubs hochgeladen).
const photosReadyPromise = hydratePhotosFromIdb(state)
  .then(async restored => {
    const saved = await flushPhotosToIdb(state);
    if (saved > 0) { try { persistStateLocal(); } catch (e) {} }
    if (restored > 0 && typeof render === 'function' && !editingRecipe) render();
  })
  .catch(() => {});

function restoreMissingPhotoData(merged, ...sources) {
  const known = new Map();
  sources.forEach(src => collectPhotoLists(src).forEach(list => list.forEach(p => {
    if (p && p.id && isPhotoDataUrl(p.dataUrl)) known.set(p.id, p.dataUrl);
  })));
  collectPhotoLists(merged).forEach(list => list.forEach(p => {
    if (p && p.id && !isPhotoDataUrl(p.dataUrl) && known.has(p.id)) p.dataUrl = known.get(p.id);
  }));
}

function mergeByKey(primaryArr, secondaryArr, keyFn) {
  const map = new Map();
  (secondaryArr || []).forEach(item => { if (item) map.set(keyFn(item), item); });
  (primaryArr || []).forEach(item => { if (item) map.set(keyFn(item), item); });
  return [...map.values()];
}

function mergeCloudStates(localSt, remoteSt) {
  const loc = normalizeLoadedState(localSt || {});
  const rem = normalizeLoadedState(remoteSt || {});
  const localNewer = parseSyncTs(loc._updatedAt) >= parseSyncTs(rem._updatedAt);
  const primary = localNewer ? loc : rem;
  const secondary = localNewer ? rem : loc;

  // Lösch-Tombstones beider Geräte zusammenführen (damit Offline-Löschungen nicht zurückkehren)
  const mergedDeleted = { ...(secondary._deletedIds || {}) };
  Object.keys(primary._deletedIds || {}).forEach(id => {
    const pTs = parseSyncTs(primary._deletedIds[id]);
    const sTs = parseSyncTs(mergedDeleted[id]);
    if (!mergedDeleted[id] || pTs >= sTs) {
      mergedDeleted[id] = primary._deletedIds[id];
    }
  });
  const isDeleted = (id) => Boolean(id && Object.prototype.hasOwnProperty.call(mergedDeleted, String(id)));

  const merged = { ...secondary, ...primary };
  // selectedDate ist ein lokaler Ansichts-Status – darf nie von einem anderen Gerät auf ein altes Datum überschrieben werden
  merged.selectedDate = (loc && loc.selectedDate) || getTodayStr();
  merged._deletedIds = pruneDeletedIds(mergedDeleted);
  merged.habitConfig = normalizeHabitConfig(primary.habitConfig || secondary.habitConfig);
  const batchLive = (w) => !w.importBatchId || !isDeleted(w.importBatchId); // stornierte Import-Batches (Sport-Addon)
  merged.workouts = mergeByKey((primary.workouts || []).filter(batchLive), (secondary.workouts || []).filter(batchLive), w => w.id)
    .filter(w => !isDeleted(w.id))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.id || '').localeCompare(String(b.id || '')));
  merged.weightHistory = mergeByKey((primary.weightHistory || []).filter(batchLive), (secondary.weightHistory || []).filter(batchLive), w => w.date)
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  merged.recipes = mergeByKey(primary.recipes, secondary.recipes, r => r.id).filter(r => !isDeleted(r.id));
  merged.snacks = mergeByKey(primary.snacks, secondary.snacks, s => s.id).filter(s => !isDeleted(s.id));
  merged.shoppingList = mergeByKey(primary.shoppingList, secondary.shoppingList, it => it.id).filter(it => !isDeleted(it.id));
  const shopHistMap = new Map();
  [...(secondary.shoppingHistory || []), ...(primary.shoppingHistory || [])].forEach(it => {
    const cleanName = String(it?.name || '').trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    const prev = shopHistMap.get(key);
    const curTs = parseSyncTs(it.lastBoughtAt);
    const prevTs = prev ? parseSyncTs(prev.lastBoughtAt) : -1;
    if (!prev) {
      shopHistMap.set(key, {
        name: cleanName,
        grams: Math.max(1, Math.round(Number(it.grams) || 1)),
        unit: it.unit === 'Stk.' ? 'Stk.' : 'g',
        count: Math.max(1, Math.round(Number(it.count) || 1)),
        lastBoughtAt: it.lastBoughtAt || new Date().toISOString()
      });
    } else {
      const newer = curTs >= prevTs ? it : prev;
      shopHistMap.set(key, {
        name: String(newer.name || prev.name).trim(),
        grams: Math.max(1, Math.round(Number(newer.grams) || prev.grams || 1)),
        unit: newer.unit === 'Stk.' ? 'Stk.' : 'g',
        count: Math.max(prev.count || 1, Math.round(Number(it.count) || 1)),
        lastBoughtAt: curTs >= prevTs ? (it.lastBoughtAt || prev.lastBoughtAt) : prev.lastBoughtAt
      });
    }
  });
  merged.shoppingHistory = [...shopHistMap.values()]
    .sort((a, b) => parseSyncTs(b.lastBoughtAt) - parseSyncTs(a.lastBoughtAt) || (b.count || 0) - (a.count || 0))
    .slice(0, 30);
  const allPlanDates = new Set([
    ...Object.keys((secondary.mealPlan && secondary.mealPlan.days) || {}),
    ...Object.keys((primary.mealPlan && primary.mealPlan.days) || {})
  ]);
  const mergedPlanDays = {};
  allPlanDates.forEach(dk => {
    const pArr = (primary.mealPlan && primary.mealPlan.days && primary.mealPlan.days[dk]) || [];
    const sArr = (secondary.mealPlan && secondary.mealPlan.days && secondary.mealPlan.days[dk]) || [];
    const dayMerged = mergeByKey(pArr, sArr, it => it.id).filter(it => !isDeleted(it.id));
    if (dayMerged.length) mergedPlanDays[dk] = dayMerged;
  });
  merged.mealPlan = { days: mergedPlanDays };
  merged.sportHabits = mergeByKey(primary.sportHabits, secondary.sportHabits, h => h.id).filter(h => !isDeleted(h.id));
  const mergedExMeta = { ...(secondary.exerciseMeta || {}) };
  Object.keys(primary.exerciseMeta || {}).forEach(k => {
    const pVal = primary.exerciseMeta[k];
    const sVal = mergedExMeta[k];
    if (!sVal || parseSyncTs(pVal?.updatedAt) >= parseSyncTs(sVal?.updatedAt)) {
      mergedExMeta[k] = pVal;
    }
  });
  merged.exerciseMeta = mergedExMeta;

  // Tageslogs über ALLE Datums-Keys beider Geräte verlustfrei zusammenführen
  const allDates = new Set([
    ...Object.keys(secondary.logs || {}),
    ...Object.keys(primary.logs || {})
  ]);
  const mergedLogs = {};
  allDates.forEach(dateKey => {
    const pLog = (primary.logs && primary.logs[dateKey]) || {};
    const sLog = (secondary.logs && secondary.logs[dateKey]) || {};
    const entries = mergeByKey(pLog.entries || [], sLog.entries || [], e => e.id || `${e.name}_${e.kcal}`)
      .filter(e => !isDeleted(e.id));
    const badHabits = { ...(sLog.badHabits || {}) };
    Object.keys(pLog.badHabits || {}).forEach(k => {
      if (pLog.badHabits[k] !== null && pLog.badHabits[k] !== undefined) badHabits[k] = pLog.badHabits[k];
    });
    const routines = { ...(sLog.routines || {}) };
    Object.keys(pLog.routines || {}).forEach(k => {
      if (pLog.routines[k] !== null && pLog.routines[k] !== undefined) routines[k] = pLog.routines[k];
    });
    const customHabits = { ...(sLog.customHabits || {}) };
    Object.keys(pLog.customHabits || {}).forEach(k => {
      if (pLog.customHabits[k] !== null && pLog.customHabits[k] !== undefined) customHabits[k] = pLog.customHabits[k];
    });
    const waterMl = typeof pLog.waterMl === 'number'
      ? Math.max(0, Math.round(pLog.waterMl))
      : (typeof sLog.waterMl === 'number' ? Math.max(0, Math.round(sLog.waterMl)) : 0);
    mergedLogs[dateKey] = { ...sLog, ...pLog, entries, badHabits, routines, customHabits, ...(waterMl > 0 || typeof pLog.waterMl === 'number' ? { waterMl } : {}) };
    delete mergedLogs[dateKey].sportDone; // Altlast: Flag wird nicht mehr verwendet
  });
  merged.logs = mergedLogs;

  // Warenwirtschaft: Einkäufe nach ID, Lagerartikel nach jüngstem lastUpdated, Aliase vereinigen
  merged.settings = { ...(secondary.settings || {}), ...(primary.settings || {}) };
  merged.settings.modules = { ...((secondary.settings || {}).modules || {}), ...((primary.settings || {}).modules || {}) };
  // Sport-Assets: je ID jüngstes updatedAt gewinnt; Belege unveränderlich (isReversed gewinnt); currentUnits wird aus dem Belegstrom neu berechnet
  const astMap = new Map();
  [...(secondary.sportAssets || []), ...(primary.sportAssets || [])].forEach(a => {
    const prev = astMap.get(a.id);
    if (!prev || parseSyncTs(a.updatedAt) >= parseSyncTs(prev.updatedAt)) astMap.set(a.id, a);
  });
  merged.sportAssets = [...astMap.values()].filter(a => !isDeleted(a.id));
  const sdMap = new Map();
  [...(secondary.sportDocuments || []), ...(primary.sportDocuments || [])].forEach(d => {
    if (!d || !d.docId || isDeleted(d.assetId)) return;
    const k = d.docId + '|' + d.timestamp;
    const prev = sdMap.get(k);
    sdMap.set(k, prev && prev.isReversed && !d.isReversed ? prev : d);
  });
  merged.sportDocuments = [...sdMap.values()].sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
  const recMap = new Map();
  [...(secondary.sportRecords || []), ...(primary.sportRecords || [])].forEach(r => {
    const prev = recMap.get(r.id);
    if (!prev || parseSyncTs(r.updatedAt) >= parseSyncTs(prev.updatedAt)) recMap.set(r.id, r);
  });
  merged.sportRecords = [...recMap.values()].filter(r => !isDeleted(r.id));
  if (typeof saRecalcAll === 'function') saRecalcAll(merged);
  merged.purchases = mergeByKey(primary.purchases, secondary.purchases, p => p.id).filter(p => !isDeleted(p.id));
  merged.invWaste = mergeByKey(primary.invWaste, secondary.invWaste, w => w.id).filter(w => !isDeleted(w.id));
  merged.invMoves = mergeByKey(primary.invMoves, secondary.invMoves, m => m.id).filter(m => !isDeleted(m.id));
  // Materialbelege sind unveränderlich: Schlüssel docId+timestamp (Nummernkollision zweier Geräte verliert keinen Beleg);
  // einzige zulässige Änderung ist isReversed = true – diese gewinnt immer.
  const docMap = new Map();
  [...(secondary.materialDocuments || []), ...(primary.materialDocuments || [])].forEach(d => {
    if (!d || !d.docId || isDeleted(materialDocTombKey(d))) return;
    const k = d.docId + '|' + d.timestamp;
    const prev = docMap.get(k);
    docMap.set(k, prev && prev.isReversed && !d.isReversed ? prev : d);
  });
  merged.materialDocuments = [...docMap.values()].sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
  const mergedInv = {};
  new Set([...Object.keys(secondary.inventory || {}), ...Object.keys(primary.inventory || {})]).forEach(k => {
    if (isDeleted('inv:' + k)) return;
    const a = (primary.inventory || {})[k];
    const b = (secondary.inventory || {})[k];
    if (a && b) mergedInv[k] = parseSyncTs(a.lastUpdated) >= parseSyncTs(b.lastUpdated) ? a : b;
    else mergedInv[k] = a || b;
  });
  merged.inventory = mergedInv;
  merged.receiptAliases = { ...(secondary.receiptAliases || {}), ...(primary.receiptAliases || {}) };
  // Materialstamm: je ID jüngstes updatedAt gewinnt (IDs sind deterministisch, siehe materials.js); Stücklistenpositionen nach ID
  const matMap = new Map();
  [...(secondary.materials || []), ...(primary.materials || [])].forEach(m => {
    const prev = matMap.get(m.id);
    if (!prev || parseSyncTs(m.updatedAt) >= parseSyncTs(prev.updatedAt)) matMap.set(m.id, m);
  });
  merged.materials = [...matMap.values()].filter(m => !isDeleted(m.id));
  merged.bomItems = mergeByKey(primary.bomItems, secondary.bomItems, b => b.id).filter(b => !isDeleted(b.id));
  merged.schemaVersion = Math.max(Number(primary.schemaVersion) || 1, Number(secondary.schemaVersion) || 1);
  if (typeof matNormalizeMaterials === 'function') { try { matNormalizeMaterials(merged); } catch (e) { console.warn('Materialstamm: Bereinigung nach Merge fehlgeschlagen', e); } }
  restoreMissingPhotoData(merged, loc, rem);
  merged._updatedAt = nextMonotonicIsoTs();
  return normalizeLoadedState(merged);
}

const DEFAULT_SUPABASE_URL = 'https://odaxtofsxgzptrmwmpge.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_g6QltrJ_o277vLibdAx8AQ_XY74jXcq';

function getSyncConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(SYNC_CFG_KEY) || 'null') || {};
    return {
      url: (saved.url && String(saved.url).trim()) || DEFAULT_SUPABASE_URL,
      anonKey: (saved.anonKey && String(saved.anonKey).trim()) || DEFAULT_SUPABASE_ANON_KEY,
      syncKey: (saved.syncKey && String(saved.syncKey).trim()) || ''
    };
  } catch (e) {
    return {
      url: DEFAULT_SUPABASE_URL,
      anonKey: DEFAULT_SUPABASE_ANON_KEY,
      syncKey: ''
    };
  }
}

let lastHeaderSyncMode = null;

// Backup-Button existiert zweimal: als Menüzeile (#headerBackupBtn) und – wenn angeheftet – als Header-Icon (#headerBackupPinBtn)
function getBackupButtons() {
  if (typeof document === 'undefined') return [];
  return ['headerBackupBtn', 'headerBackupPinBtn'].map(id => document.getElementById(id)).filter(Boolean);
}

function updateHeaderSyncDot(mode) {
  lastHeaderSyncMode = mode;
  let colorCls, title;
  if (mode === 'syncing') {
    colorCls = 'bg-amber-400 animate-pulse';
    title = 'Cloud-Sync läuft…';
  } else if (mode === 'offline') {
    colorCls = 'bg-amber-500';
    title = syncMeta.pendingCount > 0
      ? `Offline – ${syncMeta.pendingCount} lokale Änderung(en) warten auf Sync`
      : 'Offline – Änderungen werden lokal gespeichert';
  } else if (mode === 'error') {
    colorCls = 'bg-rose-500';
    title = lastSyncStatusMsg || 'Sync-Fehler';
  } else if (mode === 'ok') {
    colorCls = 'bg-emerald-400';
    title = lastSyncStatusMsg || 'Mit Cloud synchronisiert';
  } else {
    colorCls = 'bg-zinc-600';
    title = 'Daten sichern / wiederherstellen';
  }
  getBackupButtons().forEach(btn => {
    const pinned = btn.id === 'headerBackupPinBtn';
    let dot = btn.querySelector('[data-sync-dot]');
    if (!dot) {
      dot = document.createElement('span');
      dot.setAttribute('data-sync-dot', '1');
      btn.appendChild(dot);
    }
    const base = pinned
      ? 'absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full ring-2 ring-zinc-950'
      : 'inline-block w-2 h-2 rounded-full ml-1.5 align-middle';
    dot.className = `${base} ${colorCls}`;
    btn.title = title;
  });
}

function updateOfflineBanner() {
  if (typeof document === 'undefined') return;
  const offline = isAppOffline();
  const pending = hasPendingLocalPush && syncMeta.pendingCount > 0;
  const cfg = getSyncConfig();
  const hasCloudCfg = Boolean(cfg && cfg.syncKey);

  let banner = document.getElementById('offlineSyncBanner');
  const pendingAgeMs = syncMeta.pendingSince ? Date.now() - parseSyncTs(syncMeta.pendingSince) : 0;
  // Erst nach mehrfachem Fehlschlag (>= 3 stille Retries) oder langem Rückstand (> 5 min) sichtbar machen
  const stale = pending && hasCloudCfg && pendingAgeMs > 5 * 60000;
  const failedRepeatedly = pending && hasCloudCfg && lastSyncStatusErr && syncRetryAttempt >= 3;
  const noKey = !offline && !hasCloudCfg;
  if (!offline && !noKey && !(failedRepeatedly || stale)) {
    if (banner) banner.remove();
    syncPopoverOpen = false;
    return;
  }

  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'offlineSyncBanner';
    if (document.body) document.body.appendChild(banner);
  }

  // Dezentes Status-Badge oben rechts; Details & „Jetzt senden“ nur im Popover
  banner.className = 'fixed top-14 right-3 z-40 flex flex-col items-end gap-1.5';
  const countTxt = syncMeta.pendingCount > 0
    ? `${syncMeta.pendingCount} Änderung${syncMeta.pendingCount === 1 ? '' : 'en'} lokal vorgemerkt`
    : 'Alle Eingaben werden lokal gespeichert';
  const tone = noKey ? 'rose' : 'amber';
  const icon = noKey ? '⚠️' : (offline ? '📡' : '☁️');
  const badgeTxt = noKey ? 'Kein Sync' : (offline ? 'Offline' : (syncMeta.pendingCount > 0 ? String(syncMeta.pendingCount) : '!'));
  let detail;
  if (noKey) {
    detail = `<div><strong>Cloud-Sync nicht eingerichtet.</strong> Dieses Gerät wird nicht mit anderen abgeglichen.</div>
      <div class="flex gap-1.5 mt-2"><button type="button" onclick="openSyncInfoModal()" class="underline">Warum?</button>
      <button type="button" onclick="openBackupModal()" class="px-2 py-0.5 rounded-lg bg-rose-500/25 text-rose-100 font-semibold">Einrichten</button></div>`;
  } else if (offline) {
    detail = `<div><strong>Offline-Modus</strong> · ${countTxt} – Auto-Merge sobald wieder online.</div>`;
  } else {
    detail = `<div>${countTxt} – noch nicht in der Cloud${lastSyncStatusErr ? ' (' + String(lastSyncStatusMsg).slice(0, 60) + ')' : ''}.</div>
      <button type="button" onclick="syncNowWithMerge()" class="mt-2 px-2 py-0.5 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 text-amber-100 font-semibold">Jetzt senden</button>`;
  }
  banner.innerHTML = `
    <button type="button" onclick="toggleSyncPopover()" aria-label="Sync-Status"
      class="px-2 py-0.5 rounded-full bg-${tone}-500/20 border border-${tone}-500/40 text-${tone}-200 text-[11px] font-semibold shadow">${icon} ${badgeTxt}</button>
    ${syncPopoverOpen ? `<div class="max-w-[16rem] rounded-2xl bg-zinc-900 border border-${tone}-500/40 px-3 py-2 text-[11px] text-${tone}-200 shadow-xl">${detail}</div>` : ''}
  `;
}

let syncPopoverOpen = false;
function toggleSyncPopover() {
  syncPopoverOpen = !syncPopoverOpen;
  updateOfflineBanner();
}

function setSyncStatusText(msg, isError = false, modeOverride = null) {
  lastSyncStatusMsg = msg;
  lastSyncStatusErr = isError;
  if (modeOverride) updateHeaderSyncDot(modeOverride);
  else if (isError) updateHeaderSyncDot('error');
  else if (/sende|verbinde|lade|merge|abgleich/i.test(msg)) updateHeaderSyncDot('syncing');
  else if (/offline/i.test(msg)) updateHeaderSyncDot('offline');
  else updateHeaderSyncDot('ok');
  const el = document.getElementById('syncStatusLabel');
  if (el) {
    el.textContent = msg;
    el.className = isError
      ? 'text-[11px] text-rose-400'
      : (modeOverride === 'offline' || /offline/i.test(msg) ? 'text-[11px] text-amber-300' : 'text-[11px] text-emerald-400');
  }
  updateOfflineBanner();
}

function buildSyncHeaders(cfg, extra = {}) {
  const headers = {
    'apikey': cfg.anonKey,
    'x-sync-key': cfg.syncKey,
    ...extra
  };
  if (cfg.anonKey.startsWith('eyJ')) {
    headers['Authorization'] = `Bearer ${cfg.anonKey}`;
  }
  return headers;
}

function parseSyncTs(ts) {
  const ms = Date.parse(ts || '');
  return Number.isFinite(ms) ? ms : 0;
}

function nextMonotonicIsoTs() {
  const prevMs = Math.max(parseSyncTs(lastRemoteTimestamp), parseSyncTs(state && state._updatedAt));
  return new Date(Math.max(Date.now(), prevMs + 1000)).toISOString();
}

async function fetchSyncWithTimeout(url, options = {}, timeoutMs = SYNC_FETCH_TIMEOUT_MS) {
  if (typeof AbortController === 'undefined' || options.keepalive) {
    return fetch(url, options);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => {
    try { controller.abort(); } catch (e) {}
  }, timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      throw new Error('Zeitüberschreitung bei Cloud-Sync');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function scheduleSyncRetry() {
  clearTimeout(syncRetryTimer);
  const cfg = getSyncConfig();
  if (!cfg || !cfg.syncKey || !hasPendingLocalPush) return;
  const delays = [3000, 8000, 20000, 60000];
  const delay = delays[Math.min(syncRetryAttempt, delays.length - 1)];
  syncRetryAttempt = Math.min(syncRetryAttempt + 1, delays.length);
  syncRetryTimer = setTimeout(() => {
    syncRetryTimer = null;
    if (hasPendingLocalPush && !isAppOffline()) {
      pullStateFromCloud(false);
    }
  }, delay);
}

async function syncNowWithMerge() {
  syncRetryAttempt = 0;
  clearTimeout(syncRetryTimer);
  await pullStateFromCloud(false);
  if (hasPendingLocalPush && !isAppOffline()) {
    await pushStateToCloud(false, false);
  }
}

async function pushStateToCloud(useKeepalive = false, showAlert = false) {
  try { await photosReadyPromise; } catch (e) {}
  clearTimeout(syncTimer);
  const cfg = getSyncConfig();
  if (!cfg || !cfg.url || !cfg.anonKey || !cfg.syncKey) {
    if (showAlert) alert('Bitte zuerst Supabase URL, Key und Sync-Key eintragen.');
    return;
  }

  if (isAppOffline()) {
    setPendingLocalPush(true);
    const cnt = syncMeta.pendingCount;
    setSyncStatusText(`Offline · lokal gespeichert (${cnt} offen)`, false, 'offline');
    if (showAlert) alert('📡 Du bist aktuell offline. Alle Änderungen sind sicher lokal gespeichert und werden automatisch abgeglichen, sobald wieder Verbindung besteht.');
    return;
  }

  // Schutz gegen Datenverlust durch ein frisch installiertes Gerät:
  // Vor dem ersten erfolgreichen Cloud-Abgleich niemals blind überschreiben!
  if (!showAlert && !lastRemoteTimestamp) {
    setPendingLocalPush(true);
    if (isSyncInFlight) {
      syncTimer = setTimeout(() => pushStateToCloud(false, false), 800);
    } else {
      await pullStateFromCloud(false);
    }
    return;
  }

  const baseUrl = `${cfg.url.replace(/\/$/, '')}/rest/v1/fuel_sync?sync_key=eq.${encodeURIComponent(cfg.syncKey)}`;
  const wasOfflineQueue = hasPendingLocalPush && (syncMeta.pendingCount > 0) && syncRetryAttempt > 0;

  // Konflikt-Schutz (Pull-before-Push): Prüfen ob ein anderes Gerät zwischenzeitlich geschrieben hat
  if (!useKeepalive && !showAlert && lastRemoteTimestamp) {
    try {
      const headRes = await fetchSyncWithTimeout(`${baseUrl}&select=updated_at`, {
        method: 'GET',
        cache: 'no-store',
        headers: buildSyncHeaders(cfg)
      });
      if (headRes.ok) {
        const headRows = await headRes.json();
        const remoteHeadTs = headRows?.[0]?.updated_at || '';
        if (remoteHeadTs && parseSyncTs(remoteHeadTs) > parseSyncTs(lastRemoteTimestamp)) {
          setSyncStatusText('Konflikt erkannt – führe Cloud-Daten zusammen…');
          const fullRes = await fetchSyncWithTimeout(`${baseUrl}&select=payload,updated_at`, {
            method: 'GET',
            cache: 'no-store',
            headers: buildSyncHeaders(cfg)
          });
          if (fullRes.ok) {
            const fullRows = await fullRes.json();
            const remotePayload = fullRows?.[0]?.payload;
            if (remotePayload && typeof remotePayload === 'object') {
              state = mergeCloudStates(state, remotePayload);
              try { persistStateLocal(); } catch (e) {}
              setLastSyncedRemoteTs(fullRows[0].updated_at || remoteHeadTs);
              render();
            }
          }
        }
      }
    } catch (e) {
      // Bei Offline/Netzwerkfehler unten sauber als Pending-Queue abfangen
    }
  }

  const updatedAt = nextMonotonicIsoTs();
  state._updatedAt = updatedAt;
  try { persistStateLocal(); } catch (e) {}
  const bodyStr = JSON.stringify({
    sync_key: cfg.syncKey,
    payload: state,
    updated_at: updatedAt
  });
  // Chrome bricht fetch mit keepalive:true bei >64KB Body hart ab!
  const safeKeepalive = Boolean(useKeepalive) && bodyStr.length < 50000;

  try {
    setSyncStatusText('Sende in Cloud...');
    const res = await fetchSyncWithTimeout(`${cfg.url.replace(/\/$/, '')}/rest/v1/fuel_sync`, {
      method: 'POST',
      keepalive: safeKeepalive,
      headers: buildSyncHeaders(cfg, {
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
      }),
      body: bodyStr
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `HTTP ${res.status}`);
    }
    syncRetryAttempt = 0;
    clearTimeout(syncRetryTimer);
    setPendingLocalPush(false);
    setLastSyncedRemoteTs(updatedAt);
    const kb = Math.round(bodyStr.length / 1024);
    const wCount = Array.isArray(state.workouts) ? state.workouts.length : 0;
    const timeStr = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    setSyncStatusText(`Gesendet (${wCount} Wo., ${kb} KB · ${timeStr})`);
    if (wasOfflineQueue && typeof showToast === 'function') {
      showToast('☁️ Offline-Änderungen erfolgreich synchronisiert');
    }
    if (showAlert) alert(`✅ In Cloud gesichert: ${wCount} Workouts, ${(state.weightHistory || []).length} Gewichtstage, ${(state.recipes || []).length} Rezepte.`);
  } catch (err) {
    setPendingLocalPush(true);
    if (isAppOffline()) {
      setSyncStatusText(`Offline · lokal gespeichert (${syncMeta.pendingCount} offen)`, false, 'offline');
    } else {
      setSyncStatusText(`Push-Fehler: ${err.message}`, true);
      scheduleSyncRetry();
    }
    if (showAlert) alert(`❌ Cloud-Upload fehlgeschlagen: ${err.message}`);
  }
}

async function pullStateFromCloud(forceOverwrite = false) {
  try { await photosReadyPromise; } catch (e) {}
  const cfg = getSyncConfig();
  if (!cfg || !cfg.url || !cfg.anonKey || !cfg.syncKey) return;
  if (isAppOffline()) {
    const cnt = syncMeta.pendingCount;
    setSyncStatusText(cnt > 0 ? `Offline · lokal gespeichert (${cnt} offen)` : 'Offline · lokal gespeichert', false, 'offline');
    if (forceOverwrite) alert('📡 Du bist aktuell offline – Cloud-Download nicht möglich.');
    return;
  }
  if (isSyncInFlight && !forceOverwrite) return;

  isSyncInFlight = true;
  try {
    const baseUrl = `${cfg.url.replace(/\/$/, '')}/rest/v1/fuel_sync?sync_key=eq.${encodeURIComponent(cfg.syncKey)}`;

    // Bei normalem Hintergrund-Check erst winzigen Zeitstempel prüfen (~40 Bytes)
    if (!forceOverwrite && !hasPendingLocalPush && lastRemoteTimestamp) {
      const headRes = await fetchSyncWithTimeout(`${baseUrl}&select=updated_at`, {
        method: 'GET',
        cache: 'no-store',
        headers: buildSyncHeaders(cfg)
      });
      if (headRes.ok) {
        const headRows = await headRes.json();
        if (headRows.length && headRows[0].updated_at && parseSyncTs(headRows[0].updated_at) === parseSyncTs(lastRemoteTimestamp)) {
          setSyncStatusText(`Synchron (${(state.workouts || []).length} Wo. · ${new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })})`);
          return;
        }
      }
    }

    const res = await fetchSyncWithTimeout(`${baseUrl}&select=payload,updated_at`, {
      method: 'GET',
      cache: 'no-store',
      headers: buildSyncHeaders(cfg)
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `HTTP ${res.status}`);
    }
    const rows = await res.json();

    if (!rows.length) {
      setLastSyncedRemoteTs(new Date(0).toISOString());
      isSyncInFlight = false;
      await pushStateToCloud();
      return;
    }

    const remote = rows[0];
    const remoteTs = remote.updated_at || remote.payload?._updatedAt || '';
    const remoteHadDemoWeights = Array.isArray(remote.payload?.weightHistory) && remote.payload.weightHistory.some(isDemoWeightEntry);
    const remotePayload = remote.payload && typeof remote.payload === 'object' ? normalizeLoadedState(remote.payload) : null;
    if (!remotePayload) return;

    if (remoteHadDemoWeights || removedDemoWeightsOnLoad) {
      removedDemoWeightsOnLoad = false;
      setPendingLocalPush(true);
    }

    const isEditingNow = !forceOverwrite && (
      Boolean(editingRecipe) ||
      (typeof sportLiveOpen !== 'undefined' && sportLiveOpen)
    );

    if (forceOverwrite) {
      const keepDate = state.selectedDate || getTodayStr();
      state = remotePayload;
      state.selectedDate = keepDate;
      if (remoteTs) state._updatedAt = remoteTs;
      setPendingLocalPush(false);
      persistStateLocal();
      setLastSyncedRemoteTs(remoteTs);
      render();
      const wCount = (state.workouts || []).length;
      const gCount = (state.weightHistory || []).length;
      const rCount = (state.recipes || []).length;
      setSyncStatusText(`Geladen (${wCount} Wo. · ${new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })})`);
      alert(wCount > 0
        ? `✅ Aus Cloud geladen: ${wCount} Workouts, ${gCount} Gewichtstage, ${rCount} Rezepte.`
        : `ℹ️ Aus Cloud geladen (${gCount} Gewichtstage, ${rCount} Rezepte), aber aktuell 0 Workouts in der Cloud.\n\nBitte am Desktop unter „Backup“ einmal auf „↑ Senden“ tippen und dann hier erneut auf „↓ Laden“.`);
      return;
    }

    const localMs = parseSyncTs(state._updatedAt);
    const remoteMs = parseSyncTs(remoteTs);
    const localWCount = (state.workouts || []).length;
    const remoteWCount = (remotePayload.workouts || []).length;
    const localWeightCount = (state.weightHistory || []).length;
    const remoteWeightCount = (remotePayload.weightHistory || []).length;
    const remoteLooksWiped =
      (localWCount > 5 && remoteWCount < Math.floor(localWCount * 0.5)) ||
      (localWeightCount > 10 && remoteWeightCount < Math.floor(localWeightCount * 0.5));

    if (!isEditingNow) {
      if (!hasPendingLocalPush && remoteMs > 0 && remoteMs > localMs && !remoteLooksWiped) {
        // Saubere 1:1-Übernahme inkl. Löschungen & Änderungen vom anderen Gerät
        state = remotePayload;
        state._updatedAt = remoteTs;
        persistStateLocal();
        setLastSyncedRemoteTs(remoteTs);
        render();
      } else if (hasPendingLocalPush || remoteLooksWiped || remoteWCount > localWCount || remoteWeightCount > localWeightCount || (localMs > remoteMs && remoteMs > 0)) {
        // Parallele / offline gespeicherte Änderungen verlustfrei zusammenführen und hochschicken
        const hadPending = hasPendingLocalPush;
        const merged = mergeCloudStates(state, remotePayload);
        state = merged;
        persistStateLocal();
        setLastSyncedRemoteTs(remoteTs);
        render();
        isSyncInFlight = false;
        await pushStateToCloud();
        if (hadPending && !hasPendingLocalPush && typeof showToast === 'function') {
          showToast('☁️ Offline-Änderungen mit Cloud abgeglichen');
        }
        return;
      } else if (remoteTs) {
        setLastSyncedRemoteTs(remoteTs);
      }
    }

    const wCount = (state.workouts || []).length;
    setSyncStatusText(`Synchron (${wCount} Wo. · ${new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })})`);
  } catch (err) {
    if (isAppOffline()) {
      const cnt = syncMeta.pendingCount;
      setSyncStatusText(cnt > 0 ? `Offline · lokal gespeichert (${cnt} offen)` : 'Offline · lokal gespeichert', false, 'offline');
    } else {
      setSyncStatusText(`Pull-Fehler: ${err.message}`, true);
      if (hasPendingLocalPush) scheduleSyncRetry();
    }
  } finally {
    isSyncInFlight = false;
  }
}

// Warenwirtschaft-Shims: buchen Verbrauch auf den zuletzt geloggten Eintrag (no-op, wenn Modul aus/nicht geladen)
function invHook(log, items) {
  if (typeof matResolveForItems === 'function') matResolveForItems(items); // Materialstamm immer, auch ohne Inventar-Modul
  if (typeof invBookConsumption === 'function' && log && Array.isArray(log.entries) && log.entries.length) {
    invBookConsumption(log.entries[log.entries.length - 1], items);
  }
}
function invRecipeItems(rec, mult) {
  return (rec && typeof invItemsForRecipe === 'function') ? invItemsForRecipe(rec, mult) : [];
}

function saveState() {
  if (typeof matSyncRecipes === 'function') { try { matSyncRecipes(); } catch (e) { console.warn('Stücklisten-Abgleich fehlgeschlagen', e); } }
  if (typeof matMirrorSchedule === 'function') matMirrorSchedule(); // relationaler Spiegel (nur wenn aktiviert, entprellt)
  state._updatedAt = nextMonotonicIsoTs();
  setPendingLocalPush(true, true);
  try {
    persistStateLocal();
  } catch (e) {}

  if (isAppOffline()) {
    setSyncStatusText(`Offline · lokal gespeichert (${syncMeta.pendingCount} offen)`, false, 'offline');
    return;
  }

  updateHeaderSyncDot('syncing');
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    pushStateToCloud();
  }, 250);
}

function normalizeRoutineStatus(val) {
  if (val === true || val === 'yes') return true;
  if (val === false || val === 'no') return false;
  return null;
}

function ensureDayLog(dateStr) {
  if (!state.logs[dateStr]) {
    state.logs[dateStr] = {
      entries: [],
      badHabits: { cigarettes: null, vape: null, alcohol: null },
      routines: { creatine: null, skincare: null, sertraline: null },
      customHabits: {}
    };
  }
  if (!state.logs[dateStr].badHabits) {
    state.logs[dateStr].badHabits = { cigarettes: null, vape: null, alcohol: null };
  }
  ['cigarettes', 'vape', 'alcohol'].forEach(k => {
    state.logs[dateStr].badHabits[k] = normalizeHabitStatus(state.logs[dateStr].badHabits[k]);
  });
  if (!state.logs[dateStr].routines) {
    state.logs[dateStr].routines = { creatine: null, skincare: null, sertraline: null };
  }
  state.logs[dateStr].routines.creatine = normalizeRoutineStatus(state.logs[dateStr].routines.creatine);
  state.logs[dateStr].routines.skincare = normalizeRoutineStatus(state.logs[dateStr].routines.skincare);
  state.logs[dateStr].routines.sertraline = normalizeRoutineStatus(state.logs[dateStr].routines.sertraline);
  if (!state.logs[dateStr].customHabits || typeof state.logs[dateStr].customHabits !== 'object') {
    state.logs[dateStr].customHabits = {};
  }
  return state.logs[dateStr];
}

function nextRoutineState(current) {
  if (current === null || current === undefined) return true;
  if (current === true) return false;
  return null;
}

function toggleRoutine(key) {
  const day = ensureDayLog(state.selectedDate);
  day.routines[key] = nextRoutineState(day.routines[key]);
  if (typeof saSyncRoutine === 'function') saSyncRoutine(state.selectedDate);
  saveState();
  render();
}

function toggleHeatmapRoutineDay(key, dateStr) {
  const day = ensureDayLog(dateStr);
  if (key === 'routine') {
    const activeRoutines = getEnabledBuiltinRoutines();
    const keys = activeRoutines.length ? activeRoutines.map(r => r.id) : ['creatine', 'skincare', 'sertraline'];
    const vals = keys.map(k => day.routines[k]);
    let nextVal = true;
    if (vals.every(v => v === true)) nextVal = false;
    else if (vals.every(v => v === false)) nextVal = null;
    keys.forEach(k => { day.routines[k] = nextVal; });
  } else {
    day.routines[key] = nextRoutineState(day.routines[key]);
  }
  if (typeof saSyncRoutine === 'function') saSyncRoutine(dateStr);
  saveState();
  render();
}

function cycleCustomHabitDay(habitId, dateStr = state.selectedDate) {
  const habit = getCustomHabitById(habitId);
  if (!habit) return;
  const day = ensureDayLog(dateStr);
  if (habit.type === 'avoid') {
    const cur = normalizeHabitStatus(day.customHabits[habitId]);
    day.customHabits[habitId] = cur === null ? 'clean' : (cur === 'clean' ? 'consumed' : null);
  } else {
    const cur = normalizeRoutineStatus(day.customHabits[habitId]);
    day.customHabits[habitId] = nextRoutineState(cur);
  }
  saveState();
  render();
}

function getCustomHabitStreak(habitId) {
  const habit = getCustomHabitById(habitId);
  if (!habit) return 0;
  let streak = 0;
  if (habit.type === 'avoid') {
    for (let i = 0; i < 60; i++) {
      const ds = getPastDateStr(i);
      const val = getCustomHabitValue(state.logs[ds], habit);
      if (val === 'clean') {
        streak++;
      } else if (i === 0 && val === null) {
        continue;
      } else {
        break;
      }
    }
    return streak;
  }
  const today = getTodayStr();
  const cursor = new Date(state.selectedDate + 'T12:00:00');
  while (streak < 365) {
    const iso = formatDateStr(cursor);
    const v = getCustomHabitValue(state.logs[iso], habit, iso);
    if (v === true) {
      streak++;
    } else if (!(iso === today && v === null)) {
      break; // heute noch offen: Serie bleibt bestehen
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function getRoutineStreak(key) {
  let streak = 0;
  const today = getTodayStr();
  const cursor = new Date(state.selectedDate + 'T12:00:00');
  while (streak < 3650) {
    const iso = formatDateStr(cursor);
    const v = getRoutineValue(state.logs[iso], key, iso);
    if (v === true) {
      streak++;
    } else if (!(iso === today && v === null)) {
      break; // heute noch offen: Serie bleibt bestehen
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// ---------- NAVIGATION & UI STATE ----------
let currentTab = 'dashboard';
let navHistory = ['dashboard'];
let editingRecipe = null;
let searchResultsCache = [];
let selectedHeatmapMetric = 'alcohol'; // 'alcohol' | 'nicotine' | 'sport'
let chartRangeDays = 14; // 7 | 14 | 30
let selectedChartDate = null;

let editingSportId = null;
let foodSubTab = 'recipes';
let dashboardSection = 'overview'; // 'overview' (Kacheln) | 'bilanz' | 'koerper' (Detailansichten)
let calorieHistoryDays = 14; // 7 | 14 | 30
let selectedCalorieChartDate = null;

function setDashboardSection(sec) {
  dashboardSection = sec;
  render();
}

function setCalorieHistoryDays(days) {
  calorieHistoryDays = days;
  selectedCalorieChartDate = null;
  render();
}

function selectDateFromCalorieChart(dateStr) {
  if (!dateStr) return;
  state.selectedDate = dateStr;
  ensureDayLog(dateStr);
  saveState();
  render();
}

const VIEW_STATE_KEY = 'fuel_and_flow_view_state';

function getCurrentRouteHash() {
  if (viewingRecipeId) return `#food/recipe/${encodeURIComponent(viewingRecipeId)}`;
  if (typeof viewingExerciseName !== 'undefined' && viewingExerciseName) {
    return `#sport/exercise/${encodeURIComponent(viewingExerciseName)}`;
  }
  if (currentTab === 'inventory' && typeof invViewKey !== 'undefined' && invViewKey) {
    return `#inventory/item/${encodeURIComponent(invViewKey)}`;
  }
  return `#${currentTab || 'dashboard'}`;
}

function persistActiveViewState(historyMode = 'replace', historyStateObj = null) {
  const payload = {
    tab: currentTab || 'dashboard',
    recipeId: viewingRecipeId || null,
    exerciseName: (typeof viewingExerciseName !== 'undefined' && viewingExerciseName) ? viewingExerciseName : null,
    invItemKey: (currentTab === 'inventory' && typeof invViewKey !== 'undefined' && invViewKey) ? invViewKey : null,
    invTab: (typeof invTab !== 'undefined' && invTab) ? invTab : null
  };
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(VIEW_STATE_KEY, JSON.stringify(payload));
    }
  } catch (e) {}
  if (typeof window !== 'undefined' && window.history) {
    const hash = getCurrentRouteHash();
    const baseHref = window.location ? String(window.location.href || '').split('#')[0] : '';
    const nextUrl = baseHref ? `${baseHref}${hash}` : hash;
    const stateObj = historyStateObj || { ffView: payload.recipeId ? 'recipeDetail' : (payload.exerciseName ? 'exerciseDetail' : 'tab'), ...payload };
    try {
      if (historyMode === 'push' && typeof window.history.pushState === 'function') {
        window.history.pushState(stateObj, '', nextUrl);
      } else if (historyMode === 'replace' && typeof window.history.replaceState === 'function') {
        window.history.replaceState(stateObj, '', nextUrl);
      }
    } catch (e) {}
  }
}

function restoreActiveViewState() {
  let targetTab = null;
  let targetRecipeId = null;
  let targetExerciseName = null;
  let targetInvItem = null;
  let targetInvTab = null;
  try {
    const sv = typeof sessionStorage !== 'undefined' ? JSON.parse(sessionStorage.getItem(VIEW_STATE_KEY) || 'null') : null;
    if (sv && ['stock', 'archive', 'waste', 'docs', 'stats', 'materials'].includes(sv.invTab)) targetInvTab = sv.invTab;
  } catch (e) {}

  const rawHash = (typeof window !== 'undefined' && window.location && typeof window.location.hash === 'string')
    ? window.location.hash.trim()
    : '';
  if (rawHash.startsWith('#food/recipe/')) {
    targetTab = 'food';
    try { targetRecipeId = decodeURIComponent(rawHash.slice('#food/recipe/'.length)); } catch (e) { targetRecipeId = rawHash.slice('#food/recipe/'.length); }
  } else if (rawHash.startsWith('#sport/exercise/')) {
    targetTab = 'sport';
    try { targetExerciseName = decodeURIComponent(rawHash.slice('#sport/exercise/'.length)); } catch (e) { targetExerciseName = rawHash.slice('#sport/exercise/'.length); }
  } else if (rawHash.startsWith('#inventory/item/')) {
    targetTab = 'inventory';
    try { targetInvItem = decodeURIComponent(rawHash.slice('#inventory/item/'.length)); } catch (e) { targetInvItem = rawHash.slice('#inventory/item/'.length); }
  } else if (['#dashboard', '#food', '#sport', '#habits', '#inventory'].includes(rawHash)) {
    targetTab = rawHash.slice(1);
  } else {
    try {
      const saved = typeof sessionStorage !== 'undefined'
        ? JSON.parse(sessionStorage.getItem(VIEW_STATE_KEY) || 'null')
        : null;
      if (saved && typeof saved === 'object') {
        if (['dashboard', 'food', 'sport', 'habits', 'inventory'].includes(saved.tab)) targetTab = saved.tab;
        if (saved.recipeId) targetRecipeId = String(saved.recipeId);
        if (saved.exerciseName) targetExerciseName = String(saved.exerciseName);
        if (saved.invItemKey && saved.tab === 'inventory') targetInvItem = String(saved.invItemKey);
      }
    } catch (e) {}
  }

  // lager.js wird erst nach app.js geladen: Artikelseite/Lager-Reiter dort wiederherstellen
  if (typeof window !== 'undefined') {
    if (targetInvItem && targetTab === 'inventory') window.__pendingInvItemKey = targetInvItem;
    if (targetInvTab) window.__pendingInvTab = targetInvTab;
  }
  if (targetTab) {
    currentTab = targetTab;
    if (navHistory[navHistory.length - 1] !== targetTab) navHistory.push(targetTab);
  }
  if (targetRecipeId && (state.recipes || []).some(r => r.id === targetRecipeId)) {
    currentTab = 'food';
    viewingRecipeId = targetRecipeId;
  } else if (targetExerciseName) {
    currentTab = 'sport';
    if (typeof window !== 'undefined') window.__pendingViewingExerciseName = targetExerciseName;
  }
}

function switchTab(tab, pushHistory = true) {
  if (tab === 'recipes' || tab === 'search') {
    tab = 'food';
  }
  if (pushHistory && currentTab !== tab) {
    navHistory.push(tab);
  }
  currentTab = tab;
  if (tab !== 'inventory' && typeof invViewKey !== 'undefined' && invViewKey) { invViewKey = null; if (typeof invItemHistPushed !== 'undefined') invItemHistPushed = false; }
  if (tab !== 'food') {
    editingRecipe = null;
    if (viewingRecipeId) {
      viewingRecipeId = null;
      recipeDetailHistoryPushed = false;
    }
  }
  if (tab !== 'sport' && typeof viewingExerciseName !== 'undefined' && viewingExerciseName) {
    viewingExerciseName = null;
    if (typeof exerciseDetailHistoryPushed !== 'undefined') exerciseDetailHistoryPushed = false;
  }
  const openShop = typeof document !== 'undefined' ? document.getElementById('shoppingFullscreenOverlay') : null;
  if (openShop) {
    shoppingQtyDraft = null;
    shoppingListHistoryPushed = false;
    openShop.remove();
  }
  persistActiveViewState('replace');
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goBack() {
  if (typeof viewingExerciseName !== 'undefined' && viewingExerciseName && typeof closeExerciseDetail === 'function') {
    closeExerciseDetail();
    return;
  }
  if (editingRecipe) {
    editingRecipe = null;
    render();
    return;
  }
  if (viewingRecipeId) {
    closeRecipeDetail();
    return;
  }
  if (navHistory.length > 1) {
    navHistory.pop();
    currentTab = navHistory[navHistory.length - 1];
  } else {
    currentTab = 'dashboard';
  }
  render();
}

function openManageHabits(sectionId) {
  switchTab('habits');
  setTimeout(() => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 60);
}

function setHeatmapMetric(metric) {
  selectedHeatmapMetric = metric;
  render();
}

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function ensureValidSelectedHeatmapMetric() {
  const tabs = getAvailableHeatmapTabs();
  if (!tabs.length) {
    selectedHeatmapMetric = '';
    return tabs;
  }
  if (!tabs.some(t => t.id === selectedHeatmapMetric)) {
    selectedHeatmapMetric = tabs[0].id;
  }
  return tabs;
}

function toggleHabitCategory(catId) {
  const cfg = getHabitConfig();
  if (!Object.prototype.hasOwnProperty.call(cfg.categories, catId)) return;
  cfg.categories[catId] = !cfg.categories[catId];
  ensureValidSelectedHeatmapMetric();
  saveState();
  render();
  openHabitCustomizerModal();
}

function toggleBuiltinRoutineItem(key) {
  const cfg = getHabitConfig();
  if (!Object.prototype.hasOwnProperty.call(cfg.routineItems, key)) return;
  cfg.routineItems[key] = !cfg.routineItems[key];
  ensureValidSelectedHeatmapMetric();
  saveState();
  render();
  openHabitCustomizerModal();
}

function toggleCustomHabitEnabled(habitId) {
  const habit = getCustomHabitById(habitId);
  if (!habit) return;
  habit.enabled = !habit.enabled;
  ensureValidSelectedHeatmapMetric();
  saveState();
  render();
  openHabitCustomizerModal();
}

function toggleCustomHabitQuickCheck(habitId) {
  const habit = getCustomHabitById(habitId);
  if (!habit) return;
  habit.showInQuickCheck = habit.showInQuickCheck === false;
  saveState();
  render();
  openHabitCustomizerModal();
}

function pickCustomHabitIcon(emoji) {
  const inp = document.getElementById('custom-habit-icon');
  if (inp) inp.value = emoji;
  document.querySelectorAll('.custom-habit-emoji-btn').forEach(btn => {
    const active = btn.dataset.emoji === emoji;
    btn.className = `custom-habit-emoji-btn w-7 h-7 rounded-lg border text-sm flex items-center justify-center transition ${
      active
        ? 'bg-emerald-500/20 border-emerald-500/60 ring-1 ring-emerald-500/40'
        : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800'
    }`;
  });
}

function selectCustomHabitType(type) {
  const safeType = type === 'avoid' ? 'avoid' : 'positive';
  const hidden = document.getElementById('custom-habit-type');
  if (hidden) hidden.value = safeType;

  const posBtn = document.getElementById('custom-habit-type-positive');
  const avoidBtn = document.getElementById('custom-habit-type-avoid');
  if (posBtn) {
    posBtn.className = `p-2.5 rounded-xl border text-left transition ${
      safeType === 'positive'
        ? 'bg-emerald-500/15 border-emerald-500/60 text-white ring-1 ring-emerald-500/30'
        : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
    }`;
  }
  if (avoidBtn) {
    avoidBtn.className = `p-2.5 rounded-xl border text-left transition ${
      safeType === 'avoid'
        ? 'bg-rose-500/15 border-rose-500/60 text-white ring-1 ring-rose-500/30'
        : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
    }`;
  }
}

function addCustomHabitFromModal(event) {
  if (event) event.preventDefault();
  const nameInput = document.getElementById('custom-habit-name');
  const iconInput = document.getElementById('custom-habit-icon');
  const typeInput = document.getElementById('custom-habit-type');
  const name = (nameInput?.value || '').trim();
  if (!name) {
    if (nameInput) nameInput.focus();
    return;
  }
  const icon = (iconInput?.value || '⭐').trim().slice(0, 4) || '⭐';
  const type = typeInput?.value === 'avoid' ? 'avoid' : 'positive';
  const cfg = getHabitConfig();
  const newHabit = {
    id: 'ch_' + Date.now(),
    name,
    icon,
    type,
    enabled: true,
    showInQuickCheck: true
  };
  cfg.customHabits.push(newHabit);
  selectedHeatmapMetric = `custom:${newHabit.id}`;
  saveState();
  render();
  openHabitCustomizerModal();
  if (typeof showToast === 'function') {
    showToast(`✓ Habit „${icon} ${name}“ hinzugefügt`);
  }
}

function deleteCustomHabit(habitId) {
  const cfg = getHabitConfig();
  const habit = cfg.customHabits.find(h => h.id === habitId);
  if (!habit) return;
  showConfirmDialog({
    title: 'Habit löschen?',
    message: 'Das eigene Habit wird dauerhaft entfernt.',
    detail: `${habit.icon} ${habit.name}`,
    confirmLabel: 'Löschen', cancelLabel: 'Behalten', icon: '🗑️', danger: true,
    onConfirm: () => {
      cfg.customHabits = cfg.customHabits.filter(h => h.id !== habitId);
      ensureValidSelectedHeatmapMetric();
      saveState();
      render();
      openHabitCustomizerModal();
    }
  });
}

function openHabitCustomizerModal() {
  const cfg = getHabitConfig();
  const builtInCards = [
    { id: 'alcohol', icon: '🍷', label: 'Alkohol', desc: 'Verzicht / Konsum (Clean vs. Konsumiert)' },
    { id: 'nicotine', icon: '💨', label: 'Nikotin', desc: 'Zigaretten & Vape gebündelt' },
    { id: 'sport', icon: '⚡', label: 'Sport', desc: 'Trainingstage in der 30-Tage-Heatmap' },
    { id: 'routine', icon: '✨', label: 'Routine & Supplements', desc: 'Tägliche Basics (Kreatin, Skincare, Sertralin)' }
  ];
  const emojiPresets = ['💧', '📚', '🧘', '😴', '🍬', '☕', '📱', '💊', '🚶', '🥗', '🧠', '✨'];

  const renderTogglePill = (active, onClickJs) => `
    <button type="button" onclick="${onClickJs}"
      class="px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition shrink-0 ${
        active
          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
          : 'bg-zinc-900 border-zinc-700 text-zinc-500 hover:text-zinc-300'
      }">
      ${active ? 'Aktiv' : 'Aus'}
    </button>
  `;

  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">⚙️ Habits anpassen</h3>
          <p class="text-[11px] text-zinc-400 mt-0.5">Karten flexibel an-/abwählen oder eigene Habits erstellen. Vorhandene Logs bleiben beim Ausblenden erhalten.</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <!-- Standard-Karten -->
      <div class="space-y-2">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Standard-Karten</div>
        ${builtInCards.map(card => {
          const active = cfg.categories[card.id] !== false;
          return `
            <div class="bg-zinc-900/90 border border-border rounded-2xl p-3 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-semibold text-white">${card.icon} ${card.label}</div>
                  <div class="text-[11px] text-zinc-400">${card.desc}</div>
                </div>
                ${renderTogglePill(active, `toggleHabitCategory('${card.id}')`)}
              </div>
              ${card.id === 'routine' && active ? `
                <div class="flex flex-wrap gap-1.5 pt-2 border-t border-zinc-800">
                  ${BUILTIN_ROUTINE_DEFS.map(r => {
                    const rActive = cfg.routineItems[r.id] !== false;
                    return `
                      <button type="button" onclick="toggleBuiltinRoutineItem('${r.id}')"
                        class="px-2.5 py-1 rounded-xl text-[11px] font-medium border transition inline-flex items-center gap-1 ${
                          rActive
                            ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-500 line-through hover:text-zinc-300'
                        }">
                        <span>${escapeHtmlAttr(r.icon)}</span><span>${escapeHtmlAttr(r.name)}</span><span>${rActive ? '✓' : '✕'}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>

      <!-- Eigene Habits -->
      <div class="space-y-2">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Eigene Habits (${cfg.customHabits.length})</div>
        ${cfg.customHabits.length > 0 ? `
          <div class="space-y-1.5">
            ${cfg.customHabits.map(h => `
              <div class="bg-zinc-900/90 border border-border rounded-2xl p-2.5 flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-semibold text-white truncate">${escapeHtmlAttr(h.icon)} ${escapeHtmlAttr(h.name)}</div>
                  <div class="text-[10px] text-zinc-400">
                    ${h.type === 'avoid' ? '🚫 Verzicht (Clean / Konsumiert)' : '✓ Routine (Ja / Nein)'}
                  </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button type="button" onclick="toggleCustomHabitQuickCheck('${h.id}')" title="Im Dashboard Schnell-Check anzeigen"
                    class="px-2 py-1.5 rounded-xl text-[11px] border transition ${
                      h.showInQuickCheck !== false
                        ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-500'
                    }">⚡</button>
                  ${renderTogglePill(h.enabled !== false, `toggleCustomHabitEnabled('${h.id}')`)}
                  <button type="button" onclick="deleteCustomHabit('${h.id}')" title="Löschen"
                    class="px-2 py-1.5 rounded-xl text-[11px] bg-zinc-950 hover:bg-rose-500/20 border border-zinc-800 hover:border-rose-500/40 text-zinc-400 hover:text-rose-300 transition">✕</button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `<p class="text-xs text-zinc-500">Noch keine eigenen Habits angelegt – erstelle unten dein erstes.</p>`}
      </div>

      <!-- Neues Habit erstellen -->
      <form onsubmit="addCustomHabitFromModal(event)" class="bg-zinc-950/80 border border-border rounded-2xl p-3.5 space-y-3 overflow-hidden">
        <div class="text-xs font-semibold text-white">+ Eigenes Habit erstellen</div>
        <div class="flex flex-wrap gap-1.5">
          ${emojiPresets.map((em, idx) => `
            <button type="button" data-emoji="${em}" onclick="pickCustomHabitIcon('${em}')"
              class="custom-habit-emoji-btn w-7 h-7 rounded-lg border text-sm flex items-center justify-center transition ${
                idx === 0
                  ? 'bg-emerald-500/20 border-emerald-500/60 ring-1 ring-emerald-500/40'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800'
              }">${em}</button>
          `).join('')}
        </div>
        <div class="flex gap-2 min-w-0">
          <input id="custom-habit-icon" type="text" value="💧" maxlength="4"
            class="w-12 shrink-0 text-center bg-zinc-900 border border-border rounded-xl px-2 py-2 text-sm text-white focus:outline-none focus:border-emerald-500" />
          <input id="custom-habit-name" type="text" placeholder="Name (z. B. 2L Wasser, Zuckerfrei, Lesen)"
            class="flex-1 min-w-0 bg-zinc-900 border border-border rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500" />
        </div>
        <div class="space-y-1.5">
          <div class="text-[11px] font-medium text-zinc-400">Tracking-Art</div>
          <input id="custom-habit-type" type="hidden" value="positive" />
          <div class="grid grid-cols-2 gap-2">
            <button type="button" id="custom-habit-type-positive" onclick="selectCustomHabitType('positive')"
              class="p-2.5 rounded-xl border text-left transition bg-emerald-500/15 border-emerald-500/60 text-white ring-1 ring-emerald-500/30">
              <div class="flex items-center gap-1.5 text-xs font-semibold">
                <span class="text-emerald-400">✓</span>
                <span class="truncate">Aufbauen</span>
              </div>
              <div class="text-[10px] text-zinc-400 mt-0.5 leading-snug">Positive Routine · Ja / Nein / Offen</div>
            </button>
            <button type="button" id="custom-habit-type-avoid" onclick="selectCustomHabitType('avoid')"
              class="p-2.5 rounded-xl border text-left transition bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200">
              <div class="flex items-center gap-1.5 text-xs font-semibold">
                <span class="text-rose-400">🚫</span>
                <span class="truncate">Verzichten</span>
              </div>
              <div class="text-[10px] text-zinc-400 mt-0.5 leading-snug">Konsum meiden · Clean / Konsum</div>
            </button>
          </div>
        </div>
        <button type="submit" class="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
          + Habit hinzufügen
        </button>
      </form>

      <button type="button" onclick="closeModal()" class="w-full py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold text-xs transition">
        Fertig
      </button>
    </div>
  `);
}

const LANG_STORAGE_KEY = 'fuel_and_flow_lang';
let appLang = (() => {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) === 'es' ? 'es' : 'de';
  } catch (e) {
    return 'de';
  }
})();

function getAppLocale() {
  return appLang === 'es' ? 'es-ES' : 'de-DE';
}

// ---------- FOOD API (OPEN FOOD FACTS + USDA) ----------
const DE_TO_EN = {
  // Español (Búsqueda rápida de ingredientes)
  'pollo': 'chicken breast raw',
  'pechuga de pollo': 'chicken breast raw',
  'pavo': 'turkey breast raw',
  'ternera': 'beef lean raw',
  'carne picada': 'ground beef lean',
  'atún': 'tuna canned in water',
  'atun': 'tuna canned in water',
  'salmón': 'salmon raw',
  'salmon': 'salmon raw',
  'huevo': 'egg whole raw',
  'huevos': 'egg whole raw',
  'arroz': 'rice raw',
  'avena': 'oats rolled',
  'copos de avena': 'oats rolled',
  'pasta': 'pasta dry',
  'pan': 'bread whole wheat',
  'patata': 'potatoes raw',
  'patatas': 'potatoes raw',
  'papa': 'potatoes raw',
  'boniato': 'sweet potato raw',
  'leche': 'milk whole',
  'yogur': 'yogurt plain',
  'queso fresco': 'cottage cheese',
  'requesón': 'cottage cheese',
  'requeson': 'cottage cheese',
  'queso': 'gouda cheese',
  'tofu': 'tofu firm',
  'aceite de oliva': 'olive oil',
  'mantequilla': 'butter',
  'aguacate': 'avocado raw',
  'plátano': 'banana raw',
  'platano': 'banana raw',
  'manzana': 'apple raw',
  'fresas': 'strawberries raw',
  'arándanos': 'blueberries raw',
  'cebolla': 'onion raw',
  'cebolla roja': 'red onion raw',
  'ajo': 'garlic raw',
  'tomate': 'tomatoes raw',
  'pepino': 'cucumber raw',
  'pimiento': 'bell pepper raw',
  'brócoli': 'broccoli raw',
  'brocoli': 'broccoli raw',
  'espinacas': 'spinach raw',
  'lentejas': 'lentils cooked',
  'garbanzos': 'chickpeas cooked',
  'frijoles': 'kidney beans cooked',
  'nueces': 'walnuts',
  'almendras': 'almonds',
  // Gemüse & Kräuter
  'rote zwiebel': 'red onion raw',
  'rote zwiebeln': 'red onion raw',
  'zwiebel': 'onion raw',
  'zwiebeln': 'onion raw',
  'frühlingszwiebel': 'scallion green onion raw',
  'frühlingszwiebeln': 'scallion green onion raw',
  'lauchzwiebel': 'scallion green onion raw',
  'schalotte': 'shallot raw',
  'schalotten': 'shallot raw',
  'knoblauch': 'garlic raw',
  'knoblauchzehe': 'garlic raw',
  'ingwer': 'ginger root raw',
  'tomate': 'tomato raw',
  'tomaten': 'tomato raw',
  'kirschtomaten': 'cherry tomatoes raw',
  'cherrytomaten': 'cherry tomatoes raw',
  'passierte tomaten': 'tomato puree',
  'gehackte tomaten': 'canned crushed tomatoes',
  'tomatenmark': 'tomato paste',
  'paprika': 'bell pepper raw',
  'rote paprika': 'red bell pepper raw',
  'gelbe paprika': 'yellow bell pepper raw',
  'grüne paprika': 'green bell pepper raw',
  'gurke': 'cucumber raw',
  'salatgurke': 'cucumber raw',
  'zucchini': 'zucchini raw',
  'aubergine': 'eggplant raw',
  'brokkoli': 'broccoli raw',
  'blumenkohl': 'cauliflower raw',
  'spinat': 'spinach raw',
  'babyspinat': 'spinach raw',
  'karotte': 'carrot raw',
  'karotten': 'carrot raw',
  'möhre': 'carrot raw',
  'möhren': 'carrot raw',
  'kartoffel': 'potato raw',
  'kartoffeln': 'potato raw',
  'süßkartoffel': 'sweet potato raw',
  'süßkartoffeln': 'sweet potato raw',
  'champignons': 'mushrooms raw',
  'pilze': 'mushrooms raw',
  'lauch': 'leek raw',
  'porree': 'leek raw',
  'sellerie': 'celery raw',
  'spargel': 'asparagus raw',
  'rotkohl': 'red cabbage raw',
  'weißkohl': 'cabbage raw',
  'rucola': 'arugula raw',
  'feldsalat': 'lambs lettuce raw',
  'eisbergsalat': 'iceberg lettuce raw',
  'salat': 'lettuce raw',
  'mais': 'sweet corn',
  'erbsen': 'green peas',
  'grüne bohnen': 'green beans',
  'kidneybohnen': 'kidney beans cooked',
  'schwarze bohnen': 'black beans cooked',
  'kichererbsen': 'chickpeas cooked',
  'linsen': 'lentils dry',
  'rote linsen': 'red lentils dry',
  'edamame': 'edamame',
  'avocado': 'avocado raw',
  'oliven': 'olives',
  'chili': 'chili pepper raw',
  'petersilie': 'parsley fresh',
  'basilikum': 'basil fresh',
  'koriander': 'coriander fresh',

  // Obst
  'apfel': 'apple raw',
  'äpfel': 'apple raw',
  'banane': 'banana raw',
  'bananen': 'banana raw',
  'beeren': 'mixed berries',
  'blaubeeren': 'blueberries raw',
  'heidelbeeren': 'blueberries raw',
  'himbeeren': 'raspberries raw',
  'erdbeeren': 'strawberries raw',
  'mango': 'mango raw',
  'orange': 'orange raw',
  'zitrone': 'lemon raw',
  'zitronensaft': 'lemon juice',
  'limette': 'lime raw',
  'trauben': 'grapes raw',
  'birne': 'pear raw',
  'kiwi': 'kiwi raw',
  'ananas': 'pineapple raw',
  'wassermelone': 'watermelon raw',
  'datteln': 'dates medjool',

  // Öle, Fette, Soßen & Gewürze
  'olivenöl': 'olive oil',
  'rapsöl': 'canola oil',
  'sonnenblumenöl': 'sunflower oil',
  'kokosöl': 'coconut oil',
  'leinöl': 'flaxseed oil',
  'sesamöl': 'sesame oil',
  'butter': 'butter',
  'ghee': 'ghee clarified butter',
  'sojasoße': 'soy sauce',
  'sojasauce': 'soy sauce',
  'balsamico': 'balsamic vinegar',
  'essig': 'vinegar',
  'senf': 'mustard',
  'pesto': 'basil pesto',
  'honig': 'honey',
  'ahornsirup': 'maple syrup',
  'ketchup': 'tomato ketchup',
  'mayonnaise': 'mayonnaise',
  'hummus': 'hummus',
  'tahini': 'tahini sesame paste',
  'erdnussbutter': 'peanut butter',
  'erdnussmus': 'peanut butter',
  'mandelmus': 'almond butter',
  'kokosmilch': 'coconut milk canned',

  // Protein, Fleisch, Fisch, Eier, Milchprodukte
  'hähnchen': 'chicken breast raw',
  'hähnchenbrust': 'chicken breast raw',
  'hühnchen': 'chicken breast raw',
  'pute': 'turkey breast raw',
  'putenbrust': 'turkey breast raw',
  'rindfleisch': 'beef lean raw',
  'rinderhack': 'ground beef lean',
  'hackfleisch': 'ground beef lean',
  'schweinefleisch': 'pork loin raw',
  'lachs': 'salmon raw',
  'räucherlachs': 'smoked salmon',
  'thunfisch': 'tuna canned in water',
  'garnelen': 'shrimp raw',
  'kabeljau': 'cod raw',
  'forelle': 'trout raw',
  'ei': 'egg whole raw',
  'eier': 'egg whole raw',
  'tofu': 'tofu firm',
  'räuchertofu': 'smoked tofu',
  'tempeh': 'tempeh',
  'seitan': 'seitan',
  'magerquark': 'quark low fat',
  'quark': 'quark cheese',
  'skyr': 'skyr icelandic yogurt',
  'joghurt': 'greek yogurt plain',
  'naturjoghurt': 'plain yogurt',
  'griechischer joghurt': 'greek yogurt',
  'körniger frischkäse': 'cottage cheese',
  'körnigen frischkäse': 'cottage cheese',
  'körniger frischkäse light': 'cottage cheese low fat',
  'hüttenkäse': 'cottage cheese',
  'cottage cheese': 'cottage cheese',
  'frischkäse': 'cream cheese',
  'mozzarella': 'mozzarella cheese',
  'feta': 'feta cheese',
  'parmesan': 'parmesan cheese',
  'gouda': 'gouda cheese',
  'käse': 'cheese cheddar',
  'milch': 'milk 1.5%',
  'vollmilch': 'whole milk',
  'sahne': 'heavy cream',
  'schlagsahne': 'heavy cream',
  'schmand': 'sour cream',
  'sojamilch': 'soy milk unsweetened',
  'hafermilch': 'oat milk',
  'mandelmilch': 'almond milk unsweetened',
  'whey': 'whey protein powder',
  'proteinpulver': 'whey protein powder',

  // Getreide, Backwaren, Nüsse & Samen
  'haferflocken': 'oats rolled',
  'reis': 'rice white raw',
  'basmatireis': 'basmati rice raw',
  'vollkornreis': 'brown rice raw',
  'nudeln': 'pasta dry',
  'vollkornnudeln': 'whole wheat pasta dry',
  'spaghetti': 'spaghetti dry',
  'quinoa': 'quinoa dry',
  'couscous': 'couscous dry',
  'bulgur': 'bulgur dry',
  'brot': 'sourdough bread',
  'vollkornbrot': 'whole wheat bread',
  'brötchen': 'bread roll',
  'toast': 'toast bread',
  'wrap': 'tortilla wrap',
  'mehl': 'wheat flour',
  'mandeln': 'almonds',
  'walnüsse': 'walnuts',
  'cashews': 'cashew nuts',
  'erdnüsse': 'peanuts',
  'haselnüsse': 'hazelnuts',
  'pistazien': 'pistachios',
  'kürbiskerne': 'pumpkin seeds',
  'sonnenblumenkerne': 'sunflower seeds',
  'chiasamen': 'chia seeds',
  'leinsamen': 'flaxseed',
  'sesam': 'sesame seeds',
  'dunkle schokolade': 'dark chocolate 70%',
  'schokolade': 'chocolate'
};

const DE_WORD_MAP = {
  'rot': 'red', 'rote': 'red', 'roter': 'red', 'rotes': 'red',
  'grün': 'green', 'grüne': 'green', 'gelb': 'yellow', 'gelbe': 'yellow',
  'weiß': 'white', 'weiße': 'white', 'schwarz': 'black', 'schwarze': 'black',
  'frisch': 'fresh', 'frische': 'fresh', 'roh': 'raw', 'rohe': 'raw',
  'gekocht': 'cooked', 'gekochte': 'cooked', 'gebraten': 'fried',
  'getrocknet': 'dried', 'getrocknete': 'dried', 'geräuchert': 'smoked',
  'vollkorn': 'whole wheat', 'fettarm': 'low fat', 'mager': 'lean',
  'ungesüßt': 'unsweetened', 'bio': ''
};

function translateFoodQueryDeToEn(rawQuery) {
  const clean = String(rawQuery || '').trim().toLowerCase();
  if (!clean) return '';
  if (DE_TO_EN[clean]) return DE_TO_EN[clean];

  // Teilphrasen & Wort-für-Wort übersetzen (z. B. "rote zwiebeln", "getrocknete tomaten")
  const tokens = clean.split(/\s+/).filter(Boolean);
  let translatedAny = false;
  const out = tokens.map(tok => {
    if (DE_TO_EN[tok]) { translatedAny = true; return DE_TO_EN[tok]; }
    if (DE_WORD_MAP[tok] !== undefined) { translatedAny = true; return DE_WORD_MAP[tok]; }
    for (const suf of ['en', 'n', 'e', 's']) {
      if (tok.length > 4 && tok.endsWith(suf)) {
        const stem = tok.slice(0, -suf.length);
        if (DE_TO_EN[stem]) { translatedAny = true; return DE_TO_EN[stem]; }
      }
    }
    if (tok.length >= 3) {
      const prefKey = Object.keys(DE_TO_EN).find(k => k.startsWith(tok));
      if (prefKey) { translatedAny = true; return DE_TO_EN[prefKey]; }
    }
    return tok;
  }).filter(Boolean);

  if (translatedAny) return out.join(' ');

  if (clean.length >= 3) {
    const subKey = Object.keys(DE_TO_EN).find(k => k.includes(clean));
    if (subKey) return DE_TO_EN[subKey];
  }
  return clean;
}

const liveSearchTimers = {};
const liveSearchSeq = {};
const liveSearchControllers = {};
const liveSearchCache = new Map();

function getLocalFoodMatches(rawQuery) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (q.length < 2) return [];
  const seen = new Set();
  const starts = [];
  const contains = [];

  const consider = (item, sourceLabel) => {
    if (!item || !item.name) return;
    const name = String(item.name).trim();
    const key = name.toLowerCase();
    if (!name || seen.has(key)) return;
    const kcal100 = Math.round(Number(item.kcal100) || 0);
    if (kcal100 <= 0) return;
    if (!key.includes(q)) return;
    seen.add(key);
    const entry = {
      name,
      source: sourceLabel,
      defaultGrams: Math.max(1, Math.round(Number(item.grams) || suggestDefaultGrams(name))),
      kcal100,
      p100: Math.round((Number(item.p100) || 0) * 10) / 10,
      c100: Math.round((Number(item.c100) || 0) * 10) / 10,
      f100: Math.round((Number(item.f100) || 0) * 10) / 10
    };
    if (key.startsWith(q)) starts.push(entry);
    else contains.push(entry);
  };

  // Eigener Artikelstamm (Bestand) zuerst: gleicher Name → Rezept findet den Stammsatz samt Preis
  const stockHits = [];
  const norm = typeof invNormalizeText === 'function' ? invNormalizeText : (s => String(s || '').toLowerCase());
  const qn = norm(q);
  Object.values(state.inventory || {}).forEach(it => {
    if (!it || !it.name) return;
    const name = String(it.name).trim();
    const key = name.toLowerCase();
    if (!name || seen.has(key)) return;
    const nn = norm(name);
    if (!(key.includes(q) || (qn && nn.includes(qn)))) return;
    seen.add(key);
    const n = it.nutr || {};
    stockHits.push({
      name,
      source: 'Artikelstamm',
      ...(it.ean ? { ean: String(it.ean) } : {}),
      defaultGrams: Math.max(1, Math.round(Number(it.defaultServingSize) || suggestDefaultGrams(name))),
      kcal100: Math.round(Number(n.kcal100) || 0),
      p100: Math.round((Number(n.p100) || 0) * 10) / 10,
      c100: Math.round((Number(n.c100) || 0) * 10) / 10,
      f100: Math.round((Number(n.f100) || 0) * 10) / 10
    });
  });

  (state.snacks || []).forEach(s => consider(s, 'Gespeichert'));
  (state.recipes || []).forEach(r => {
    (r.items || []).forEach(it => consider(it, 'Deine Zutaten'));
  });

  return [...stockHits.slice(0, 5), ...starts, ...contains].slice(0, 8);
}

function getFoodSuggestions(rawQuery) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (q.length < 2) return [];

  const titleCase = s => s.replace(/(^|\s)([a-zäöüß])/g, (_, sp, ch) => sp + ch.toUpperCase());
  const pool = new Map();
  // Eigene bereits genutzte Snacks & Rezeptzutaten zuerst merken
  (state.snacks || []).forEach(s => {
    const base = String(s.name || '').split('(')[0].trim();
    if (base.length >= 2) pool.set(base.toLowerCase(), base);
  });
  (state.recipes || []).forEach(r => {
    (r.items || []).forEach(it => {
      const base = String(it.name || '').split('(')[0].trim();
      if (base.length >= 2) pool.set(base.toLowerCase(), base);
    });
  });
  Object.keys(DE_TO_EN).forEach(k => {
    if (!pool.has(k)) pool.set(k, titleCase(k));
  });

  const starts = [];
  const contains = [];
  pool.forEach((label, key) => {
    if (key === q) return;
    if (key.startsWith(q)) starts.push(label);
    else if (key.includes(q)) contains.push(label);
  });

  return [...starts, ...contains].slice(0, 6);
}

function scheduleLiveFoodSearch(mode, rawVal) {
  if (mode !== 'builder' && mode !== 'snack') return;
  if (liveSearchTimers[mode]) {
    clearTimeout(liveSearchTimers[mode]);
    liveSearchTimers[mode] = null;
  }
  const q = String(rawVal || '').trim();
  const boxId = mode === 'builder' ? 'builder-search-results' : 'snack-search-results';
  const box = document.getElementById(boxId);

  if (q.length < 2) {
    liveSearchSeq[mode] = (liveSearchSeq[mode] || 0) + 1;
    if (liveSearchControllers[mode]) {
      try { liveSearchControllers[mode].abort(); } catch (e) {}
      liveSearchControllers[mode] = null;
    }
    if (box) box.innerHTML = '';
    return;
  }

  // Sofort (0ms): lokale Treffer oder Cache anzeigen
  const cacheKey = q.toLowerCase();
  if (liveSearchCache.has(cacheKey)) {
    const cached = liveSearchCache.get(cacheKey);
    searchResultsCache = cached;
    if (mode === 'snack') renderSnackSearchResults(cached, false);
    else renderBuilderSearchResults(cached, false);
    return;
  }

  const localHits = getLocalFoodMatches(q);
  if (localHits.length) {
    searchResultsCache = localHits;
    if (mode === 'snack') renderSnackSearchResults(localHits, true);
    else renderBuilderSearchResults(localHits, true);
  } else if (box) {
    box.innerHTML = `<div class="text-[11px] text-zinc-400 py-1.5">⏳ Suche passende Einträge…</div>`;
  }

  liveSearchTimers[mode] = setTimeout(() => {
    liveSearchTimers[mode] = null;
    if (mode === 'snack') runSnackSearch(true);
    else runBuilderSearch(true);
  }, 300);
}

function renderFoodSuggestions(mode, rawVal) {
  const boxId = mode === 'builder'
    ? 'builder-search-suggestions'
    : (mode === 'snack' ? 'snack-search-suggestions' : 'global-food-suggestions');
  const box = document.getElementById(boxId);
  if (box) {
    const list = getFoodSuggestions(rawVal);
    if (!list.length) {
      box.innerHTML = '';
    } else {
      box.innerHTML = list.map(label => {
        const safe = label.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        return `
          <button type="button" onclick="applyFoodSuggestion('${mode}', '${safe}')"
            class="px-2.5 py-1 rounded-full bg-zinc-900 hover:bg-emerald-500/20 border border-border hover:border-emerald-500/40 text-[11px] text-zinc-200 hover:text-emerald-300 transition">
            ${label}
          </button>
        `;
      }).join('');
    }
  }
  if (mode === 'builder' || mode === 'snack') {
    scheduleLiveFoodSearch(mode, rawVal);
  }
}

function applyFoodSuggestion(mode, term) {
  const inpId = mode === 'builder'
    ? 'builder-search-input'
    : (mode === 'snack' ? 'snack-search-input' : 'global-food-query');
  const boxId = mode === 'builder'
    ? 'builder-search-suggestions'
    : (mode === 'snack' ? 'snack-search-suggestions' : 'global-food-suggestions');
  const inp = document.getElementById(inpId);
  const sugBox = document.getElementById(boxId);
  if (inp) inp.value = term;
  if (sugBox) sugBox.innerHTML = '';
  if (liveSearchTimers[mode]) {
    clearTimeout(liveSearchTimers[mode]);
    liveSearchTimers[mode] = null;
  }
  if (mode === 'builder') runBuilderSearch(false);
  else if (mode === 'snack') runSnackSearch(false);
  else runGlobalFoodSearch();
}

function suggestDefaultGrams(foodName) {
  // Standardportion aus dem Artikelstamm (Lager) hat Vorrang vor der Schlagwort-Schätzung
  const stockDef = typeof invDefaultServing === 'function' ? invDefaultServing(foodName) : null;
  if (stockDef) return Math.round(stockDef.size);
  const n = String(foodName || '').toLowerCase();
  // Körniger Frischkäse / Hüttenkäse / Cottage Cheese (1 Becher = 200 g) vor normalem Frischkäse prüfen
  if (/(körnige[rn]?\s+frischkäse|hüttenkäse|cottage cheese)/.test(n)) {
    return 200;
  }
  // Riegel & typische Snacks: 50 g
  if (/(riegel|proteinriegel|schokoriegel|snickers|\bmars\b|twix|bounty|hanuta|duplo|knoppers|corny|kinder bueno|kitkat|protein bar|\bbar\b)/.test(n)) {
    return 50;
  }
  // Öle, Knoblauch, Gewürze, Kräuter: 5 g
  if (/(öl\b|\boil\b|olive oil|canola|sunflower oil|coconut oil|flaxseed oil|sesame oil|knoblauch|garlic|ingwer|ginger|gewürz|spice|pfeffer|pepper\b|salz|salt\b|chili|petersilie|basilikum|koriander|parsley|basil|zimt|cinnamon|curry|kurkuma)/.test(n)) {
    return 5;
  }
  // Essig, Sojasoße, Senf, Zitronensaft, Samen: 10 g
  if (/(essig|vinegar|balsamico|sojasoße|sojasauce|soy sauce|senf|mustard|zitronensaft|lemon juice|chia|leinsamen|flaxseed|sesam\b|tomatenmark|tomato paste|hefe)/.test(n)) {
    return 10;
  }
  // Aufstriche, Butter, Honig, Sirup, Pesto, Parmesan, Soßen: 15 g
  if (/(butter|ghee|honig|honey|sirup|syrup|pesto|parmesan|marmelade|jam\b|mayo|ketchup|tahini|erdnussbutter|erdnussmus|peanut butter|mandelmus|almond butter|frischkäse|cream cheese|hummus)/.test(n)) {
    return 15;
  }
  // Nüsse, Kerne, Schokolade, Käse, Proteinpulver: 30 g
  if (/(mandel|almond|walnuss|walnüsse|walnut|cashew|erdnuss|erdnüsse|peanut|haselnuss|pistazi|kern|seed|schokolade|chocolate|käse|cheese|feta|gouda|whey|proteinpulver|protein powder|dattel|date)/.test(n)) {
    return 30;
  }
  // Zwiebeln, Schalotten, Frühlingszwiebeln, Oliven: 50 g
  if (/(zwiebel|onion|schalott|shallot|scallion|olive)/.test(n)) {
    return 50;
  }
  // Eier, Brot, Haferflocken, trockenes Getreide/Nudeln/Reis: 60–75 g
  if (/(\bei\b|eier|\begg|eggs|brot|bread|brötchen|toast|wrap|tortilla)/.test(n)) {
    return 60;
  }
  if (/(haferflocken|oats|reis|rice|nudel|pasta|spaghetti|quinoa|couscous|bulgur|linsen|lentil|mehl|flour)/.test(n)) {
    return 75;
  }
  // Fleisch, Fisch, Tofu, Quark, Skyr, Joghurt, Kartoffeln, Gemüse, Obst: 150 g
  if (/(hähnchen|chicken|pute|turkey|rind|beef|lachs|salmon|thunfisch|tuna|tofu|tempeh|quark|skyr|joghurt|yogurt|kartoffel|potato|brokkoli|broccoli|tomate|tomato|paprika|bell pepper|gurke|cucumber|zucchini|apfel|apple|banane|banana|beeren|berries)/.test(n)) {
    return 150;
  }
  // Milch & Pflanzendrinks: 200 g
  if (/(milch|milk)/.test(n)) {
    return 200;
  }
  return 100;
}

async function searchFoodsLive(query, signal = null) {
  const q = (query || '').trim();
  if (q.length < 2) return [];
  const offResults = [];
  const usdaResults = [];
  const fetchOpts = signal ? { signal } : {};

  const offPromise = fetch(`https://world.openfoodfacts.org/api/v2/search?search_terms=${encodeURIComponent(q)}&lc=de&cc=de&page_size=12&fields=product_name,product_name_de,brands,nutriments,image_front_small_url`, fetchOpts)
    .then(r => r.json())
    .then(data => {
      (data.products || []).forEach(p => {
        const n = p.nutriments || {};
        const kcal = Number(n['energy-kcal_100g'] || n['energy-kcal'] || 0);
        const rawName = (p.product_name_de || p.product_name || '').trim();
        if (!rawName || kcal <= 0) return;
        const fullName = p.brands ? `${rawName} (${p.brands.split(',')[0].trim()})` : rawName;
        offResults.push({
          name: fullName,
          source: 'Open Food Facts',
          image: /^https:\/\/images\.openfoodfacts\.org\//.test(String(p.image_front_small_url || '')) ? p.image_front_small_url : '',
          defaultGrams: suggestDefaultGrams(`${q} ${fullName}`),
          kcal100: Math.round(kcal),
          p100: Math.round((Number(n.proteins_100g) || 0) * 10) / 10,
          c100: Math.round((Number(n.carbohydrates_100g) || 0) * 10) / 10,
          f100: Math.round((Number(n.fat_100g) || 0) * 10) / 10
        });
      });
    })
    .catch(() => {});

  const enQuery = translateFoodQueryDeToEn(q);
  const wasTranslated = enQuery.toLowerCase() !== q.toLowerCase();
  const usdaPromise = fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?api_key=DEMO_KEY&query=${encodeURIComponent(enQuery)}&pageSize=8`, fetchOpts)
    .then(r => r.json())
    .then(data => {
      (data.foods || []).forEach(f => {
        const getNut = (num) => {
          const found = (f.foodNutrients || []).find(x => String(x.nutrientNumber) === num || x.nutrientId === Number(num));
          return found ? Number(found.value) : 0;
        };
        const kcal = getNut('208') || getNut('1008');
        if (!f.description || kcal <= 0) return;
        const displayName = wasTranslated ? `${q} (${f.description})` : f.description;
        usdaResults.push({
          name: displayName,
          source: 'USDA FoodData',
          defaultGrams: suggestDefaultGrams(`${q} ${f.description}`),
          kcal100: Math.round(kcal),
          p100: Math.round((getNut('203') || getNut('1003')) * 10) / 10,
          c100: Math.round((getNut('205') || getNut('1005')) * 10) / 10,
          f100: Math.round((getNut('204') || getNut('1004')) * 10) / 10
        });
      });
    })
    .catch(() => {});

  await Promise.all([offPromise, usdaPromise]);
  if (signal && signal.aborted) return null;

  const localHits = getLocalFoodMatches(q);
  const remoteMerged = wasTranslated
    ? [...usdaResults.slice(0, 4), ...offResults, ...usdaResults.slice(4)]
    : [...offResults, ...usdaResults];

  const seenNames = new Set();
  const deduped = [];
  [...localHits, ...remoteMerged].forEach(it => {
    const key = String(it.name || '').trim().toLowerCase();
    if (!key || seenNames.has(key)) return;
    seenNames.add(key);
    deduped.push(it);
  });

  const finalList = deduped.slice(0, 18);
  liveSearchCache.set(q.toLowerCase(), finalList);
  if (liveSearchCache.size > 40) {
    const firstKey = liveSearchCache.keys().next().value;
    liveSearchCache.delete(firstKey);
  }
  searchResultsCache = finalList;
  return searchResultsCache;
}

// ---------- HELPERS ----------
function calcRecipeTotals(recipe) {
  return (recipe.items || []).reduce((acc, it) => {
    const factor = (Number(it.grams) || 0) / 100;
    acc.grams += Number(it.grams) || 0;
    acc.kcal += (it.kcal100 || 0) * factor;
    acc.p += (it.p100 || 0) * factor;
    acc.c += (it.c100 || 0) * factor;
    acc.f += (it.f100 || 0) * factor;
    return acc;
  }, { grams: 0, kcal: 0, p: 0, c: 0, f: 0 });
}

function changeSelectedDate(offsetDays) {
  const parts = state.selectedDate.split('-').map(Number);
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  d.setDate(d.getDate() + offsetDays);
  state.selectedDate = formatDateStr(d);
  saveState();
  render();
}

function formatDisplayDate(dateStr) {
  if (dateStr === getTodayStr()) return appLang === 'es' ? 'Hoy' : 'Heute';
  if (dateStr === getPastDateStr(1)) return appLang === 'es' ? 'Ayer' : 'Gestern';
  const [y, m, d] = dateStr.split('-');
  return `${d}.${m}.${y}`;
}

function getLastNDays(n) {
  const days = [];
  const weekdays = appLang === 'es'
    ? ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
    : ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const todayWord = appLang === 'es' ? 'Hoy' : 'Heute';
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = formatDateStr(d);
    days.push({
      dateStr: ds,
      dayNum: String(d.getDate()).padStart(2, '0'),
      monthNum: String(d.getMonth() + 1).padStart(2, '0'),
      weekdayIdx: d.getDay(),
      weekdayShort: weekdays[d.getDay()],
      label: i === 0 ? todayWord : weekdays[d.getDay()]
    });
  }
  return days;
}

function getLast7Days() {
  return getLastNDays(7);
}

function calcCleanStreak(habitKey) {
  let streak = 0;
  for (let i = 0; i < 60; i++) {
    const ds = getPastDateStr(i);
    const log = state.logs[ds];
    const status = habitKey === 'nicotine'
      ? getCombinedNicotineStatus(log)
      : (log && log.badHabits ? normalizeHabitStatus(log.badHabits[habitKey]) : null);
    if (status === 'clean') {
      streak++;
    } else if (i === 0 && status === null) {
      continue;
    } else {
      break;
    }
  }
  return streak;
}

// Zyklisches Umschalten: null (Gelb) -> 'clean' (Grün) -> 'consumed' (Rot) -> null (Gelb)
function cycleBadHabitDay(habitKey, dateStr) {
  const log = ensureDayLog(dateStr);
  const cur = normalizeHabitStatus(log.badHabits[habitKey]);
  if (cur === null) log.badHabits[habitKey] = 'clean';
  else if (cur === 'clean') log.badHabits[habitKey] = 'consumed';
  else log.badHabits[habitKey] = null;
  saveState();
  render();
}

// Klick auf die übergeordnete Nikotin-Heatmap-Kachel schaltet beide Unterpunkte gemeinsam durch
function cycleCombinedNicotineDay(dateStr) {
  const log = ensureDayLog(dateStr);
  const cur = getCombinedNicotineStatus(log);
  const next = cur === null ? 'clean' : (cur === 'clean' ? 'consumed' : null);
  log.badHabits.cigarettes = next;
  log.badHabits.vape = next;
  saveState();
  render();
}

function hasLoggedWorkoutOn(dateStr) {
  return Array.isArray(state.workouts) && state.workouts.some(w => w && w.date === dateStr);
}

// ---------- KORRELATIONS-INSIGHTS ENGINE (v2: Workouts, Makros, Körperwerte & Routinen) ----------
function computeHabitInsights() {
  const days30 = getLastNDays(30);
  const insights = [];
  const weekdayNames = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const habitCfg = getHabitConfig();
  const enabledRoutines = getEnabledBuiltinRoutines();
  const enabledCustomHabits = getCustomHabits(true);
  const alcoholEnabled = habitCfg.categories.alcohol !== false;
  const nicotineEnabled = habitCfg.categories.nicotine !== false;

  // Workouts & Gewichtsmessungen nach Datum indizieren
  const workoutDates = new Set();
  const workoutCountByDate = {};
  (state.workouts || []).forEach(w => {
    if (!w || !w.date) return;
    workoutDates.add(w.date);
    workoutCountByDate[w.date] = (workoutCountByDate[w.date] || 0) + 1;
  });

  const weightByDate = {};
  (state.weightHistory || []).forEach(w => {
    if (w && w.date && Number(w.weight) > 0) weightByDate[w.date] = w;
  });

  const addDaysIso = (isoStr, delta) => {
    const dt = new Date(isoStr + 'T12:00:00');
    dt.setDate(dt.getDate() + delta);
    return formatDateStr(dt);
  };

  let sportTracked = 0, sportNicClean = 0;
  let restTracked = 0, restNicClean = 0;
  let totalSportDays30 = 0;

  let sportProteinSum = 0, sportProteinDays = 0;
  let restProteinSum = 0, restProteinDays = 0;

  let kcalDiffSum = 0, kcalLoggedDays = 0;

  let alcKcalSum = 0, alcKcalDays = 0;
  let cleanAlcKcalSum = 0, cleanAlcKcalDays = 0;
  let alcNextWeightDiffSum = 0, alcNextWeightDays = 0;
  let cleanNextWeightDiffSum = 0, cleanNextWeightDays = 0;

  let routineAnyTracked = 0;
  let routineFullDays = 0;
  const routineCounts = { creatine: 0, skincare: 0, sertraline: 0 };
  let fullRoutineCleanDays = 0, fullRoutineKonsumTracked = 0;
  let partialRoutineCleanDays = 0, partialRoutineKonsumTracked = 0;

  const customStats = {};
  enabledCustomHabits.forEach(h => {
    customStats[h.id] = { habit: h, good: 0, bad: 0, tracked: 0 };
  });

  const weekdayConsumedCounts = [0, 0, 0, 0, 0, 0, 0];
  const weekdaySportCounts = [0, 0, 0, 0, 0, 0, 0];

  const weightsIn30 = [];

  days30.forEach(d => {
    const log = state.logs[d.dateStr] || null;
    const hasWorkout = workoutDates.has(d.dateStr);
    const hasSport = hasWorkout;

    if (hasSport) {
      totalSportDays30++;
      weekdaySportCounts[d.weekdayIdx]++;
    }

    const wEntry = weightByDate[d.dateStr];
    if (wEntry) weightsIn30.push(wEntry);

    const nicStatus = nicotineEnabled && log ? getCombinedNicotineStatus(log) : null;
    const alc = alcoholEnabled && log && log.badHabits ? normalizeHabitStatus(log.badHabits.alcohol) : null;

    if (nicStatus !== null) {
      if (hasSport) {
        sportTracked++;
        if (nicStatus === 'clean') sportNicClean++;
      } else {
        restTracked++;
        if (nicStatus === 'clean') restNicClean++;
      }
    }

    const entries = log && Array.isArray(log.entries) ? log.entries : [];
    const dayKcal = entries.reduce((s, e) => s + (Number(e.kcal) || 0), 0);
    const dayProtein = entries.reduce((s, e) => s + (Number(e.p) || 0), 0);

    if (dayKcal > 200) {
      const target = getDynamicCalorieTarget(d.dateStr);
      const tdee = target.baseTdee + target.sportBonus;
      kcalDiffSum += (dayKcal - tdee);
      kcalLoggedDays++;

      if (hasSport) {
        sportProteinSum += dayProtein;
        sportProteinDays++;
      } else {
        restProteinSum += dayProtein;
        restProteinDays++;
      }

      if (alc === 'consumed') {
        alcKcalSum += dayKcal;
        alcKcalDays++;
      } else if (alc === 'clean') {
        cleanAlcKcalSum += dayKcal;
        cleanAlcKcalDays++;
      }
    }

    // Alkohol-Effekt auf Folgetag-Gewicht
    if (alc !== null && wEntry) {
      const nextW = weightByDate[addDaysIso(d.dateStr, 1)];
      if (nextW) {
        const wDelta = Number(nextW.weight) - Number(wEntry.weight);
        if (alc === 'consumed') {
          alcNextWeightDiffSum += wDelta;
          alcNextWeightDays++;
        } else if (alc === 'clean') {
          cleanNextWeightDiffSum += wDelta;
          cleanNextWeightDays++;
        }
      }
    }

    // Routine & Supplements (nur aktivierte Routine-Items)
    if (enabledRoutines.length > 0 && log && log.routines) {
      const r = log.routines;
      let doneCnt = 0;
      enabledRoutines.forEach(item => {
        if (r[item.id] === true) {
          doneCnt++;
          routineCounts[item.id] = (routineCounts[item.id] || 0) + 1;
        }
      });
      if (doneCnt > 0) routineAnyTracked++;
      if (doneCnt === enabledRoutines.length) routineFullDays++;

      const hasKonsumData = alc !== null || nicStatus !== null;
      if (hasKonsumData) {
        const isFullyClean = (alc !== 'consumed') && (nicStatus !== 'consumed');
        if (doneCnt === enabledRoutines.length) {
          fullRoutineKonsumTracked++;
          if (isFullyClean) fullRoutineCleanDays++;
        } else {
          partialRoutineKonsumTracked++;
          if (isFullyClean) partialRoutineCleanDays++;
        }
      }
    }

    // Eigene Habits
    enabledCustomHabits.forEach(h => {
      const val = getCustomHabitValue(log, h);
      if (val === null) return;
      const st = customStats[h.id];
      st.tracked++;
      if (h.type === 'avoid') {
        if (val === 'clean') st.good++;
        else if (val === 'consumed') {
          st.bad++;
          weekdayConsumedCounts[d.weekdayIdx]++;
        }
      } else {
        if (val === true) st.good++;
        else if (val === false) st.bad++;
      }
    });

    if (alc === 'consumed') weekdayConsumedCounts[d.weekdayIdx]++;
    if (nicStatus === 'consumed') weekdayConsumedCounts[d.weekdayIdx]++;
  });

  // 1) Training (inkl. Sport-Tab Workouts) & Nikotin-Balance (nur wenn Nikotin aktiv)
  if (nicotineEnabled) {
    if (sportTracked >= 2 && restTracked >= 2) {
      const sportPct = Math.round((sportNicClean / sportTracked) * 100);
      const restPct = Math.round((restNicClean / restTracked) * 100);
      const diff = sportPct - restPct;
      insights.push({
        icon: '🏋️',
        title: 'Training & Nikotin-Balance',
        badge: diff > 0 ? `+${diff} %` : `${sportPct} % clean`,
        badgeTone: diff >= 0 ? 'emerald' : 'amber',
        text: diff >= 0
          ? `An Trainingstagen (${totalSportDays30} aktiv in 30T) bist du zu <strong>${sportPct} %</strong> nikotinfrei – gegenüber <strong>${restPct} %</strong> an Ruhetagen${diff > 0 ? ` (+${diff} %-Punkte)` : ''}.`
          : `An Trainingstagen liegt deine nikotinfreie Quote bei <strong>${sportPct} %</strong> (Ruhetage: ${restPct} %).`
      });
    } else {
      insights.push({
        icon: '🏋️',
        title: 'Training & Verzicht-Korrelation',
        badge: `${totalSportDays30} Sporttage`,
        badgeTone: 'zinc',
        text: `Inkl. Sport-Tab wurden <strong>${totalSportDays30} Trainingstage</strong> erkannt. Sobald je mind. 2 Trainings- und Ruhetage mit Nikotin-Status erfasst sind, erscheint dein Vergleich (${sportTracked + restTracked}/4).`
      });
    }
  }

  // 2) Training & Protein-Versorgung
  const totalProtDays = sportProteinDays + restProteinDays;
  if (sportProteinDays >= 1 && restProteinDays >= 1) {
    const avgSportP = Math.round(sportProteinSum / sportProteinDays);
    const avgRestP = Math.round(restProteinSum / restProteinDays);
    const goalP = Number(state.proteinGoal) || 160;
    const hitPct = Math.round((avgSportP / goalP) * 100);
    insights.push({
      icon: '🥩',
      title: 'Protein an Trainingstagen',
      badge: `${hitPct} % Ziel`,
      badgeTone: hitPct >= 90 ? 'emerald' : 'amber',
      text: `An Trainingstagen erreichst du im Schnitt <strong>${avgSportP} g Protein</strong> (Ziel: ${goalP} g) vs. <strong>${avgRestP} g</strong> an Ruhetagen.`
    });
  } else if (totalProtDays >= 1) {
    const avgP = Math.round((sportProteinSum + restProteinSum) / totalProtDays);
    const goalP = Number(state.proteinGoal) || 160;
    const hitPct = Math.round((avgP / goalP) * 100);
    insights.push({
      icon: '🥩',
      title: 'Protein-Versorgung',
      badge: `Ø ${avgP} g`,
      badgeTone: hitPct >= 90 ? 'emerald' : 'amber',
      text: `Über ${totalProtDays} erfasste Tage liegst du bei <strong>Ø ${avgP} g Protein</strong> (${hitPct} % deines ${goalP} g Ziels). Sobald Trainings- und Ruhetage mit Mahlzeiten vorliegen, wird getrennt verglichen.`
    });
  } else {
    insights.push({
      icon: '🥩',
      title: 'Protein & Trainings-Korrelation',
      badge: 'Wartet auf Logs',
      badgeTone: 'zinc',
      text: `Sobald du Mahlzeiten einträgst, vergleicht diese Karte deine Protein-Zufuhr zwischen Trainings- und Ruhetagen direkt gegen dein Ziel (${Number(state.proteinGoal) || 160} g).`
    });
  }

  // 3) Kalorienbilanz & 30T-Körpertrend
  const firstW30 = weightsIn30.length >= 2 ? weightsIn30[0] : null;
  const lastW30 = weightsIn30.length >= 2 ? weightsIn30[weightsIn30.length - 1] : null;
  const wDelta30 = firstW30 && lastW30 ? Math.round((Number(lastW30.weight) - Number(firstW30.weight)) * 10) / 10 : null;
  const bfDelta30 = firstW30 && lastW30 && firstW30.bodyFat && lastW30.bodyFat
    ? Math.round((Number(lastW30.bodyFat) - Number(firstW30.bodyFat)) * 10) / 10
    : null;

  if (wDelta30 !== null || kcalLoggedDays >= 2) {
    const parts = [];
    if (wDelta30 !== null) {
      const sign = wDelta30 > 0 ? '+' : '';
      parts.push(`Gewicht in 30T: <strong>${sign}${wDelta30.toFixed(1)} kg</strong> (${Number(firstW30.weight).toFixed(1)} → ${Number(lastW30.weight).toFixed(1)} kg)${bfDelta30 !== null ? `, Körperfett <strong>${bfDelta30 > 0 ? '+' : ''}${bfDelta30.toFixed(1)} %</strong>` : ''}.`);
    }
    if (kcalLoggedDays >= 2) {
      const avgDiff = Math.round(kcalDiffSum / kcalLoggedDays);
      const label = avgDiff <= 0 ? `<strong>${avgDiff} kcal Defizit</strong>` : `<strong>+${avgDiff} kcal Überschuss</strong>`;
      parts.push(`Ø Kalorienbilanz über ${kcalLoggedDays} erfasste Tage: ${label}/Tag zum dynamischen Verbrauch.`);
    } else {
      parts.push(`Trage Mahlzeiten ein, um den 30T-Gewichtstrend direkt mit deinem täglichen Kaloriendefizit abzugleichen.`);
    }
    insights.push({
      icon: '⚖️',
      title: 'Kalorienbilanz & Körpertrend',
      badge: wDelta30 !== null ? `${wDelta30 > 0 ? '+' : ''}${wDelta30.toFixed(1)} kg` : `${kcalLoggedDays}T Bilanz`,
      badgeTone: wDelta30 !== null && wDelta30 <= 0 ? 'emerald' : 'amber',
      text: parts.join(' ')
    });
  }

  // 4) Alkohol-Effekt (nur wenn Alkohol aktiv)
  if (alcoholEnabled) {
    if ((alcKcalDays >= 1 && cleanAlcKcalDays >= 1) || (alcNextWeightDays >= 1 && cleanNextWeightDays >= 1)) {
      const parts = [];
      let badge = 'Aktiv';
      let tone = 'amber';
      if (alcKcalDays >= 1 && cleanAlcKcalDays >= 1) {
        const avgAlc = Math.round(alcKcalSum / alcKcalDays);
        const avgClean = Math.round(cleanAlcKcalSum / cleanAlcKcalDays);
        const delta = avgAlc - avgClean;
        badge = delta > 0 ? `+${delta} kcal` : `${delta} kcal`;
        tone = delta > 150 ? 'rose' : 'emerald';
        parts.push(`An Alkohol-Tagen nimmst du im Schnitt <strong>${avgAlc} kcal</strong> auf (${delta >= 0 ? '+' : ''}${delta} kcal gegenüber Clean-Tagen mit ${avgClean} kcal).`);
      }
      if (alcNextWeightDays >= 1 && cleanNextWeightDays >= 1) {
        const avgAlcW = Math.round((alcNextWeightDiffSum / alcNextWeightDays) * 10) / 10;
        const avgCleanW = Math.round((cleanNextWeightDiffSum / cleanNextWeightDays) * 10) / 10;
        if (parts.length === 0) badge = `${avgAlcW > 0 ? '+' : ''}${avgAlcW.toFixed(1)} kg`;
        parts.push(`Waage am Folgetag: <strong>${avgAlcW > 0 ? '+' : ''}${avgAlcW.toFixed(1)} kg</strong> nach Alkohol vs. <strong>${avgCleanW > 0 ? '+' : ''}${avgCleanW.toFixed(1)} kg</strong> nach Clean-Tagen.`);
      }
      insights.push({
        icon: '🍷',
        title: 'Alkohol-Effekt (Kalorien & Waage)',
        badge,
        badgeTone: tone,
        text: parts.join(' ')
      });
    } else {
      insights.push({
        icon: '🍷',
        title: 'Alkohol-Effekt (Kalorien & Waage)',
        badge: 'Sammelt Daten',
        badgeTone: 'zinc',
        text: `Sobald mindestens je 1 Alkohol- und 1 Clean-Tag mit Mahlzeiten oder Folgetags-Gewicht erfasst sind, siehst du hier Kalorien- und Waagen-Delta.`
      });
    }
  }

  // 5) Routine & Supplements (nur aktivierte Routine-Items)
  if (enabledRoutines.length > 0) {
    const rCount = enabledRoutines.length;
    const rNamesJoined = enabledRoutines.map(r => r.name).join(' · ');
    if (routineAnyTracked >= 3) {
      const rList = enabledRoutines.map(r => ({ name: r.name, c: routineCounts[r.id] || 0 })).sort((a, b) => b.c - a.c);
      const fullPct = Math.round((routineFullDays / 30) * 100);
      let corrNote = rList.length > 1
        ? `Am konstantesten: <strong>${escapeHtmlAttr(rList[0].name)}</strong> (${rList[0].c}/30T), Ausbaupotenzial bei <strong>${escapeHtmlAttr(rList[rList.length - 1].name)}</strong> (${rList[rList.length - 1].c}/30T).`
        : `<strong>${escapeHtmlAttr(rList[0].name)}</strong> wurde an ${rList[0].c} von 30 Tagen erledigt.`;
      if (fullRoutineKonsumTracked >= 2 && partialRoutineKonsumTracked >= 2) {
        const fCleanPct = Math.round((fullRoutineCleanDays / fullRoutineKonsumTracked) * 100);
        const pCleanPct = Math.round((partialRoutineCleanDays / partialRoutineKonsumTracked) * 100);
        corrNote = `An ${rCount}/${rCount}-Routine-Tagen bist du zu <strong>${fCleanPct} %</strong> komplett clean (vs. ${pCleanPct} % an unvollständigen Tagen). Stärkste Routine: <strong>${rList[0].name}</strong> (${rList[0].c}/30T).`;
      }
      insights.push({
        icon: '💊',
        title: `Routine-Konstanz (${rNamesJoined})`,
        badge: `${routineFullDays}/30T ${rCount}/${rCount}`,
        badgeTone: fullPct >= 60 ? 'emerald' : 'amber',
        text: `<strong>${routineFullDays} von 30 Tagen</strong> waren alle ${rCount} aktiven Routinen komplett. ${corrNote}`
      });
    } else {
      insights.push({
        icon: '💊',
        title: 'Routine-Konstanz',
        badge: `${routineAnyTracked}/3 Tage`,
        badgeTone: 'zinc',
        text: `Hake ${rNamesJoined} regelmäßig ab – ab 3 erfassten Tagen zeigt dir diese Karte deine Routine-Stabilität.`
      });
    }
  }

  // 5b) Eigene Habits Konstanz (wenn angelegt & aktiv)
  if (enabledCustomHabits.length > 0) {
    const trackedCustom = Object.values(customStats).filter(s => s.tracked > 0);
    if (trackedCustom.length > 0) {
      const sortedCustom = [...trackedCustom].sort((a, b) => (b.good / b.tracked) - (a.good / a.tracked));
      const best = sortedCustom[0];
      const bestPct = Math.round((best.good / best.tracked) * 100);
      const summary = sortedCustom.slice(0, 3)
        .map(s => `<strong>${escapeHtmlAttr(s.habit.icon)} ${escapeHtmlAttr(s.habit.name)}</strong> (${s.good}/${s.tracked}T)`)
        .join(', ');
      insights.push({
        icon: '⭐',
        title: 'Eigene Habits (30T)',
        badge: `${bestPct} % Top`,
        badgeTone: bestPct >= 70 ? 'emerald' : 'amber',
        text: `Aktive Eigen-Habits: ${summary}. Stärkste Konstanz aktuell bei <strong>${escapeHtmlAttr(best.habit.name)}</strong> (${bestPct} %).`
      });
    }
  }

  // 6) Wochentags-Muster (Training & Konsum kombiniert)
  const maxSportWd = Math.max(...weekdaySportCounts);
  const maxConsumed = Math.max(...weekdayConsumedCounts);
  if (maxSportWd > 0 || maxConsumed > 0) {
    const wdParts = [];
    if (maxSportWd > 0) {
      const bestSportIdx = weekdaySportCounts.indexOf(maxSportWd);
      wdParts.push(`Stärkster Trainingstag: <strong>${weekdayNames[bestSportIdx]}</strong> (${maxSportWd}× in 30T).`);
    }
    if (maxConsumed > 0) {
      const peakIdx = weekdayConsumedCounts.indexOf(maxConsumed);
      wdParts.push(`Konsum trat am häufigsten am <strong>${weekdayNames[peakIdx]}</strong> auf (${maxConsumed} Ereignisse).`);
    }
    insights.push({
      icon: '📅',
      title: 'Wochentags-Muster',
      badge: '30T-Rhythmus',
      badgeTone: 'zinc',
      text: wdParts.join(' ')
    });
  }

  return insights;
}

let appToastTimer = null;
function showToast(message) {
  let el = document.getElementById('app-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'app-toast';
    el.className = 'fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-emerald-500 text-zinc-950 font-semibold text-xs shadow-2xl shadow-emerald-500/30 transition-opacity duration-200 max-w-[90vw] text-center pointer-events-none';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.style.opacity = '1';
  clearTimeout(appToastTimer);
  appToastTimer = setTimeout(() => {
    el.style.opacity = '0';
  }, 2400);
}

function logRecipeToDay(recipeId, multiplier = 1, opts = {}) {
  const rec = state.recipes.find(r => r.id === recipeId);
  if (!rec) return;
  if (!confirmPastDayEdit()) return;
  const tot = calcRecipeTotals(rec);
  const logDate = state.selectedDate;
  const log = ensureDayLog(logDate);
  const prevCount = typeof getRecipeEatenCount === 'function' ? getRecipeEatenCount(rec) : (Number(rec.eatenCount) || 0);
  const newEntryId = 'ent_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
  log.entries.push({
    id: newEntryId,
    recipeId: rec.id,
    name: multiplier === 1 ? rec.name : `${rec.name} (${multiplier}x)`,
    kcal: Math.round(tot.kcal * multiplier),
    p: Math.round(tot.p * multiplier * 10) / 10,
    c: Math.round(tot.c * multiplier * 10) / 10,
    f: Math.round(tot.f * multiplier * 10) / 10
  });
  invHook(log, invRecipeItems(rec, multiplier));
  rec.eatenCount = prevCount + 1;
  saveState();
  closeModal();
  render();
  if (opts && opts.undo && typeof showUndoToast === 'function') {
    // 1-Klick-Quick-Logging (Favoriten): Toast mit „Rückgängig“ (storniert auch den Lagerabgang)
    const q = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    showUndoToast(`✓ „${rec.name}“ geloggt${multiplier === 1 ? '' : ` (${String(multiplier).replace('.', ',')}×)`}`, `undoRecipeLog('${q(newEntryId)}','${q(rec.id)}','${q(logDate)}')`);
    return;
  }
  showToast(`✓ „${rec.name}“ auf der Startseite hinzugefügt (${rec.eatenCount}× gegessen)`);
}

function deleteDayEntry(entryId) {
  if (!confirmPastDayEdit()) return;
  const log = ensureDayLog(state.selectedDate);
  const removedEntry = log.entries.find(e => e.id === entryId);
  if (removedEntry && typeof invRevertEntry === 'function') invRevertEntry(removedEntry);
  log.entries = log.entries.filter(e => e.id !== entryId);
  markDeletedId(entryId);
  saveState();
  render();
}

function duplicateDayEntry(entryId) {
  const log = ensureDayLog(state.selectedDate);
  const src = (log.entries || []).find(e => e.id === entryId);
  if (!src) return;
  // Bei zurückliegendem Tag: „Noch einmal loggen“ bucht direkt auf heute (keine Rückfrage nötig)
  if (state.selectedDate < getTodayStr()) {
    copyFoodEntryToDate(state.selectedDate, entryId, getTodayStr());
    return;
  }
  if (!confirmPastDayEdit()) return;
  const copy = {
    ...src,
    id: 'ent_' + Date.now() + '_' + Math.floor(Math.random() * 1000)
  };
  log.entries.push(copy);
  if (typeof invRebookDuplicate === 'function') invRebookDuplicate(copy, src);
  if (src.recipeId) {
    const rec = (state.recipes || []).find(r => r.id === src.recipeId);
    if (rec) {
      rec.eatenCount = getRecipeEatenCount(rec);
    }
  }
  saveState();
  render();
  if (typeof showToast === 'function') {
    showToast(`+ „${src.name}“ erneut geloggt`);
  }
}

let foodReportDays = 14;
let selectedFoodHistoryDate = null;

function getOffsetDateStr(baseDateStr, offsetDays) {
  const [y, m, d] = String(baseDateStr || getTodayStr()).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + offsetDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function getEntryMacros(e) {
  return {
    kcal: Math.round(Number(e?.kcal ?? e?.calories ?? 0) || 0),
    p: Math.round((Number(e?.protein ?? e?.p ?? 0) || 0) * 10) / 10,
    c: Math.round((Number(e?.carbs ?? e?.c ?? 0) || 0) * 10) / 10,
    f: Math.round((Number(e?.fat ?? e?.f ?? 0) || 0) * 10) / 10
  };
}

function copyFoodEntryToDate(sourceDateStr, entryId, targetDateStr = state.selectedDate) {
  if (!confirmPastDayEdit(targetDateStr)) return;
  const srcLog = state.logs?.[sourceDateStr];
  const src = (srcLog?.entries || []).find(e => e.id === entryId);
  if (!src) return;
  const tgtLog = ensureDayLog(targetDateStr);
  const copy = {
    ...src,
    id: 'ent_' + Date.now() + '_' + Math.floor(Math.random() * 1000)
  };
  tgtLog.entries.push(copy);
  if (typeof invRebookDuplicate === 'function') invRebookDuplicate(copy, src);
  if (src.recipeId) {
    const rec = (state.recipes || []).find(r => r.id === src.recipeId);
    if (rec && typeof getRecipeEatenCount === 'function') {
      rec.eatenCount = getRecipeEatenCount(rec);
    }
  }
  saveState();
  render();
  if (typeof showToast === 'function') {
    showToast(`+ "${src.name}" ${targetDateStr === getTodayStr() ? 'heute ' : ''}übernommen`);
  }
}

function copyAllFoodFromDate(sourceDateStr, targetDateStr = state.selectedDate) {
  if (!sourceDateStr || sourceDateStr === targetDateStr) return;
  if (!confirmPastDayEdit(targetDateStr)) return;
  const srcEntries = (state.logs?.[sourceDateStr]?.entries || []);
  if (!srcEntries.length) {
    if (typeof showToast === 'function') showToast('Keine Einträge an diesem Tag vorhanden');
    return;
  }
  const tgtLog = ensureDayLog(targetDateStr);
  srcEntries.forEach((src, idx) => {
    const copy = {
      ...src,
      id: 'ent_' + Date.now() + '_' + idx + '_' + Math.floor(Math.random() * 1000)
    };
    tgtLog.entries.push(copy);
    if (typeof invRebookDuplicate === 'function') invRebookDuplicate(copy, src);
  });
  saveState();
  render();
  if (typeof showToast === 'function') {
    showToast(`+ ${srcEntries.length} Einträge vom ${sourceDateStr.slice(8,10)}.${sourceDateStr.slice(5,7)}. übernommen`);
  }
}

function setFoodReportRange(days) {
  foodReportDays = Number(days) || 14;
  render();
}

function selectFoodHistoryDate(dateStr) {
  selectedFoodHistoryDate = (selectedFoodHistoryDate === dateStr) ? null : dateStr;
  render();
}

function resolveDayEntryEntity(entry) {
  if (!entry) return { kind: 'none' };
  const recipes = Array.isArray(state.recipes) ? state.recipes : [];
  if (entry.recipeId) {
    const byId = recipes.find(r => r && r.id === entry.recipeId);
    if (byId) return { kind: 'recipe', recipe: byId };
  }
  const cleanName = String(entry.name || '')
    .replace(/^✨\s*/, '')
    .replace(/\s*\(\s*\d+(?:[.,]\d+)?\s*[x×]\s*\)\s*$/i, '')
    .trim()
    .toLowerCase();
  if (cleanName) {
    const byName = recipes.find(r => {
      const rn = String(r?.name || '').trim().toLowerCase();
      return rn && (rn === cleanName || cleanName.startsWith(rn + ' ('));
    });
    if (byName) return { kind: 'recipe', recipe: byName };

    const snacks = typeof ensureSnacksArray === 'function' ? ensureSnacksArray() : [];
    const bySnack = snacks.find(s => {
      const sn = String(s?.name || '').trim().toLowerCase();
      return sn && (sn === cleanName || cleanName.startsWith(sn + ' ('));
    });
    if (bySnack) return { kind: 'snack', snack: bySnack };
  }
  return { kind: 'entry', entry };
}

function updateDayEntryFromDetailModal(entryId) {
  if (!confirmPastDayEdit()) return;
  const log = ensureDayLog(state.selectedDate);
  const entry = (log.entries || []).find(e => e.id === entryId);
  if (!entry) return;
  const nameVal = String(document.getElementById('day-ent-name')?.value || '').trim();
  const kcalVal = Math.max(0, Math.round(Number(document.getElementById('day-ent-kcal')?.value) || 0));
  const pVal = Math.max(0, Math.round((Number(String(document.getElementById('day-ent-p')?.value || '0').replace(',', '.')) || 0) * 10) / 10);
  const cVal = Math.max(0, Math.round((Number(String(document.getElementById('day-ent-c')?.value || '0').replace(',', '.')) || 0) * 10) / 10);
  const fVal = Math.max(0, Math.round((Number(String(document.getElementById('day-ent-f')?.value || '0').replace(',', '.')) || 0) * 10) / 10);
  if (nameVal) entry.name = nameVal;
  entry.kcal = kcalVal;
  entry.p = pVal;
  entry.c = cVal;
  entry.f = fVal;
  saveState();
  closeModal();
  render();
  if (typeof showToast === 'function') showToast(`✓ „${entry.name}“ aktualisiert`);
}

function openDayEntryDetailModal(entry, matchedSnack = null) {
  if (!entry) return;
  const dynTarget = getDynamicCalorieTarget(state.selectedDate).total || 2200;
  const kcalShare = Math.round(((Number(entry.kcal) || 0) / Math.max(1, dynTarget)) * 100);
  const pShare = Math.round(((Number(entry.p) || 0) / Math.max(1, state.proteinGoal || 150)) * 100);
  const safeId = escapeHtmlAttr(entry.id);

  openModal(`
    <form onsubmit="event.preventDefault(); updateDayEntryFromDetailModal('${safeId}');" class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="px-2 py-0.5 rounded-md text-[10px] font-semibold ${matchedSnack ? 'bg-amber-500/15 border border-amber-500/35 text-amber-300' : 'bg-zinc-800 border border-zinc-700 text-zinc-300'}">
              ${matchedSnack ? 'Schneller Snack' : 'Mahlzeit-Eintrag'}
            </span>
            <span class="text-[11px] text-zinc-500">${formatDisplayDate(state.selectedDate)}</span>
          </div>
          <h3 class="text-base font-semibold text-white mt-1 break-words">${escapeHtmlAttr(entry.name)}</h3>
        </div>
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <!-- Makro-Übersicht -->
      <div class="grid grid-cols-4 gap-1.5 text-center">
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5">
          <div class="text-[10px] text-zinc-400">Kalorien</div>
          <div class="text-sm font-bold text-white mt-0.5">${Math.round(entry.kcal || 0)}</div>
          <div class="text-[9px] text-emerald-400">${kcalShare} % Bed.</div>
        </div>
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5">
          <div class="text-[10px] text-zinc-400">Protein</div>
          <div class="text-sm font-bold text-sky-400 mt-0.5">${entry.p || 0}g</div>
          <div class="text-[9px] text-zinc-500">${pShare} % Ziel</div>
        </div>
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5">
          <div class="text-[10px] text-zinc-400">Carbs</div>
          <div class="text-sm font-bold text-amber-400 mt-0.5">${entry.c || 0}g</div>
          <div class="text-[9px] text-zinc-500">KH</div>
        </div>
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5">
          <div class="text-[10px] text-zinc-400">Fett</div>
          <div class="text-sm font-bold text-rose-400 mt-0.5">${entry.f || 0}g</div>
          <div class="text-[9px] text-zinc-500">Fett</div>
        </div>
      </div>

      <!-- Werte bearbeiten -->
      <details class="rounded-2xl bg-zinc-900/55 border border-border px-3 py-2.5">
        <summary class="text-xs font-medium text-zinc-300 cursor-pointer select-none">Werte oder Namen bearbeiten</summary>
        <div class="space-y-2.5 pt-2.5">
          <div>
            <label for="day-ent-name" class="text-[10px] text-zinc-500">Name</label>
            <input id="day-ent-name" type="text" value="${escapeHtmlAttr(entry.name)}"
              class="w-full mt-1 px-3 py-2 rounded-xl bg-zinc-950 border border-border text-xs text-white focus:outline-none focus:border-emerald-500" />
          </div>
          <div class="grid grid-cols-4 gap-1.5">
            <div>
              <label for="day-ent-kcal" class="text-[10px] text-zinc-500">kcal</label>
              <input id="day-ent-kcal" type="number" inputmode="numeric" value="${Math.round(entry.kcal || 0)}"
                class="w-full mt-1 px-2 py-1.5 rounded-xl bg-zinc-950 border border-border text-xs font-semibold text-white text-center" />
            </div>
            <div>
              <label for="day-ent-p" class="text-[10px] text-sky-400">Protein</label>
              <input id="day-ent-p" type="number" step="0.1" inputmode="decimal" value="${entry.p || 0}"
                class="w-full mt-1 px-2 py-1.5 rounded-xl bg-zinc-950 border border-border text-xs font-semibold text-white text-center" />
            </div>
            <div>
              <label for="day-ent-c" class="text-[10px] text-amber-400">Carbs</label>
              <input id="day-ent-c" type="number" step="0.1" inputmode="decimal" value="${entry.c || 0}"
                class="w-full mt-1 px-2 py-1.5 rounded-xl bg-zinc-950 border border-border text-xs font-semibold text-white text-center" />
            </div>
            <div>
              <label for="day-ent-f" class="text-[10px] text-rose-400">Fett</label>
              <input id="day-ent-f" type="number" step="0.1" inputmode="decimal" value="${entry.f || 0}"
                class="w-full mt-1 px-2 py-1.5 rounded-xl bg-zinc-950 border border-border text-xs font-semibold text-white text-center" />
            </div>
          </div>
          <button type="submit" class="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold transition">
            ✓ Änderungen speichern
          </button>
        </div>
      </details>

      <!-- Schnellaktionen -->
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="duplicateDayEntry('${safeId}'); closeModal();"
          class="py-2.5 px-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-semibold transition">
          + Noch einmal loggen
        </button>
        ${matchedSnack ? `
          <button type="button" onclick="closeModal(); switchTab('food');"
            class="py-2.5 px-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-semibold transition">
            Zu Schnellerfassung ›
          </button>
        ` : `
          <button type="button" onclick="closeModal(); saveDayEntryAsRecipe('${safeId}');"
            class="py-2.5 px-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-semibold transition">
            Als Rezept speichern
          </button>
        `}
      </div>
      ${typeof invRenderEntryOutsideBtn === 'function' ? invRenderEntryOutsideBtn(entry, safeId) : ''}
      <button type="button" onclick="deleteDayEntry('${safeId}'); closeModal();"
        class="w-full py-2 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold transition">
        Eintrag aus Tagesbilanz entfernen
      </button>
    </form>
  `);
}

// Direktverzehr-Eintrag -> Stammsatz (Artikelseite im Lager), sofern Modul an und Artikel noch vorhanden
function dayEntryDirectKey(entry) {
  const k = entry && entry.directKey;
  if (!k || typeof invOpenItem !== 'function' || typeof invEnabled !== 'function' || !invEnabled()) return null;
  return state.inventory && state.inventory[k] ? k : null;
}

function openDayEntryEntity(entryId) {
  const log = ensureDayLog(state.selectedDate);
  const entry = (log.entries || []).find(e => e.id === entryId);
  if (!entry) return;
  const directKey = dayEntryDirectKey(entry);
  if (directKey) {
    openRecipeIngredientItem(directKey);
    return;
  }
  const resolved = resolveDayEntryEntity(entry);
  if (resolved.kind === 'recipe' && resolved.recipe) {
    openRecipeDetail(resolved.recipe.id, 'dashboard');
    return;
  }
  openDayEntryDetailModal(entry, resolved.kind === 'snack' ? resolved.snack : null);
}

// ---------- RESTBUDGET-MATCHER (OFFLINE) ----------
let restbudgetMatcherFilter = 'all'; // 'all' | 'recipe' | 'snack'

function computeRestbudgetMatches(dateStr = state.selectedDate) {
  const targetDate = dateStr || state.selectedDate || getTodayStr();
  const log = ensureDayLog(targetDate);
  const totals = (log.entries || []).reduce((a, e) => {
    a.kcal += Number(e.kcal) || 0;
    a.p += Number(e.p) || 0;
    a.c += Number(e.c) || 0;
    a.f += Number(e.f) || 0;
    return a;
  }, { kcal: 0, p: 0, c: 0, f: 0 });

  const dynTarget = getDynamicCalorieTarget(targetDate);
  const targetKcal = Math.max(1, Math.round(dynTarget.total));
  const targetP = Math.max(1, Number(state.proteinGoal) || 150);
  const targetC = Math.max(1, Number(state.carbsGoal) || 250);
  const targetF = Math.max(1, Number(state.fatGoal) || 70);

  const eatenKcal = Math.round(totals.kcal);
  const eatenP = Math.round(totals.p * 10) / 10;
  const eatenC = Math.round(totals.c * 10) / 10;
  const eatenF = Math.round(totals.f * 10) / 10;

  const remKcal = Math.max(0, targetKcal - eatenKcal);
  const overKcal = Math.max(0, eatenKcal - targetKcal);
  const remP = Math.max(0, Math.round((targetP - eatenP) * 10) / 10);
  const remC = Math.max(0, Math.round((targetC - eatenC) * 10) / 10);
  const remF = Math.max(0, Math.round((targetF - eatenF) * 10) / 10);

  // Wenn das Kalorienbudget noch offen ist, bis +12 % Puffer (mind. +40 kcal) prüfen;
  // wenn voll/überschritten aber noch >= 15g Protein offen, leichte Protein-Snacks (<= 220 kcal) vorschlagen.
  const isProteinRescueMode = remKcal <= 35 && remP >= 15;
  const maxAllowedKcal = isProteinRescueMode
    ? 220
    : Math.round(Math.max(remKcal * 1.12, remKcal + 35));

  const rawCandidates = [];

  (state.recipes || []).forEach(r => {
    const tot = calcRecipeTotals(r);
    if (!tot || tot.kcal < 25) return;
    const rating = Math.max(0, Math.min(5, Number(r.rating) || 0));
    const eatenCount = typeof getRecipeEatenCount === 'function' ? getRecipeEatenCount(r) : (Number(r.eatenCount) || 0);
    const fullKcal = Math.round(tot.kcal);

    if (fullKcal <= maxAllowedKcal) {
      rawCandidates.push({
        kind: 'recipe',
        id: r.id,
        multiplier: 1,
        name: r.name,
        portionLabel: '1 Portion',
        kcal: fullKcal,
        p: Math.round(tot.p * 10) / 10,
        c: Math.round(tot.c * 10) / 10,
        f: Math.round(tot.f * 10) / 10,
        rating,
        eatenCount
      });
    } else if (!isProteinRescueMode) {
      const halfKcal = Math.round(tot.kcal * 0.5);
      if (halfKcal >= 45 && halfKcal <= maxAllowedKcal) {
        rawCandidates.push({
          kind: 'recipe',
          id: r.id,
          multiplier: 0.5,
          name: r.name,
          portionLabel: '½ Portion',
          kcal: halfKcal,
          p: Math.round(tot.p * 0.5 * 10) / 10,
          c: Math.round(tot.c * 0.5 * 10) / 10,
          f: Math.round(tot.f * 0.5 * 10) / 10,
          rating,
          eatenCount
        });
      }
    }
  });

  ensureSnacksArray().forEach(s => {
    const g = Math.max(1, Number(s.grams) || 50);
    const factor = g / 100;
    const kcal = Math.round((Number(s.kcal100) || 0) * factor);
    if (kcal < 25 || kcal > maxAllowedKcal) return;
    const amtLabel = typeof formatScannedAmountLabel === 'function'
      ? formatScannedAmountLabel(g, s.unit === 'ml' ? 'ml' : 'g')
      : `${g}g`;
    rawCandidates.push({
      kind: 'snack',
      id: s.id,
      multiplier: 1,
      name: s.name,
      portionLabel: amtLabel,
      kcal,
      p: Math.round((Number(s.p100) || 0) * factor * 10) / 10,
      c: Math.round((Number(s.c100) || 0) * factor * 10) / 10,
      f: Math.round((Number(s.f100) || 0) * factor * 10) / 10,
      rating: 0,
      eatenCount: 0
    });
  });

  const scored = rawCandidates.map(cand => {
    const proteinEnergyShare = cand.kcal > 0 ? (cand.p * 4) / cand.kcal : 0;
    let score = 0;

    if (isProteinRescueMode) {
      // Fokus rein auf hohe Proteindichte bei wenig Kalorien
      if (cand.p < 10) return null;
      score = (cand.p * 2.2) + (proteinEnergyShare * 45) - (cand.kcal * 0.08);
    } else {
      const kcalRatio = cand.kcal / Math.max(1, remKcal);
      // 1) Kalorien-Fit (bis 45 Punkte)
      let kcalScore = 0;
      if (cand.kcal <= remKcal) {
        kcalScore = 45 * (0.35 + 0.65 * Math.min(1, kcalRatio));
      } else {
        const overRatio = (cand.kcal - remKcal) / Math.max(1, remKcal);
        kcalScore = Math.max(5, 42 - overRatio * 180);
      }

      // 2) Protein- & Makro-Fit (bis 42 Punkte)
      let macroScore = 0;
      if (remP >= 10) {
        const pCov = Math.min(cand.p, remP) / Math.max(1, remP);
        const pDens = Math.min(1, proteinEnergyShare / 0.35);
        macroScore = pCov * 28 + pDens * 14;
      } else {
        const cOk = cand.c <= remC + 15 ? 1 : 0.4;
        const fOk = cand.f <= remF + 8 ? 1 : 0.4;
        macroScore = (cOk * 14) + (fOk * 14);
      }

      // 3) Persönliche Relevanz (bis 13 Punkte)
      const ratingPts = cand.rating > 0 ? (cand.rating / 5) * 5 : 1.5;
      const freqPts = Math.min(4, cand.eatenCount * 0.7);
      const contextPts = (remKcal >= 350 && cand.kind === 'recipe') || (remKcal < 300 && cand.kind === 'snack') ? 3 : 1;
      const halfPenalty = cand.multiplier === 0.5 ? -2 : 0;

      score = kcalScore + macroScore + ratingPts + freqPts + contextPts + halfPenalty;
    }

    const kcalAfter = remKcal - cand.kcal;
    const pAfter = Math.max(0, Math.round((remP - cand.p) * 10) / 10);

    let badge = cand.kind === 'snack' ? 'Snack' : (cand.multiplier === 0.5 ? '½ Portion' : 'Rezept');
    if (remP >= 15 && cand.p >= 18 && proteinEnergyShare >= 0.24) {
      badge = 'Protein-Boost';
    } else if (!isProteinRescueMode && cand.kcal <= remKcal && cand.kcal >= remKcal * 0.72) {
      badge = 'Punktlandung';
    }

    return {
      ...cand,
      score: Math.round(score * 10) / 10,
      badge,
      kcalAfter,
      pAfter
    };
  }).filter(Boolean).sort((a, b) => b.score - a.score);

  // Optionaler Kombi-Vorschlag (1 Rezept + 1 Snack) falls offenes Budget >= 380 kcal
  let combo = null;
  if (!isProteinRescueMode && remKcal >= 380) {
    const topRecipes = scored.filter(m => m.kind === 'recipe' && m.kcal < remKcal * 0.85).slice(0, 4);
    const topSnacks = scored.filter(m => m.kind === 'snack' && m.kcal <= remKcal * 0.6).slice(0, 5);
    const bestSingleScore = scored[0] ? scored[0].score : 0;
    let bestCombo = null;
    topRecipes.forEach(rec => {
      topSnacks.forEach(sn => {
        const sumKcal = rec.kcal + sn.kcal;
        const sumP = Math.round((rec.p + sn.p) * 10) / 10;
        const sumC = Math.round((rec.c + sn.c) * 10) / 10;
        const sumF = Math.round((rec.f + sn.f) * 10) / 10;
        if (sumKcal > remKcal * 1.05 || sumKcal < remKcal * 0.72) return;
        const kcalFit = sumKcal <= remKcal ? (sumKcal / remKcal) * 45 : Math.max(10, 42 - ((sumKcal - remKcal) / remKcal) * 180);
        const pCov = remP >= 10 ? (Math.min(sumP, remP) / Math.max(1, remP)) * 35 : 18;
        const cScore = kcalFit + pCov + 6;
        if (cScore > bestSingleScore + 3 && (!bestCombo || cScore > bestCombo.score)) {
          bestCombo = {
            recipe: rec,
            snack: sn,
            kcal: sumKcal,
            p: sumP,
            c: sumC,
            f: sumF,
            kcalAfter: remKcal - sumKcal,
            pAfter: Math.max(0, Math.round((remP - sumP) * 10) / 10),
            score: Math.round(cScore * 10) / 10
          };
        }
      });
    });
    combo = bestCombo;
  }

  return {
    dateStr: targetDate,
    targetKcal,
    targetP,
    eatenKcal,
    eatenP,
    remKcal,
    overKcal,
    remP,
    remC,
    remF,
    isProteinRescueMode,
    matches: scored,
    combo
  };
}

function setRestbudgetMatcherFilter(filter) {
  restbudgetMatcherFilter = ['all', 'recipe', 'snack'].includes(filter) ? filter : 'all';
  openRestbudgetMatcherModal();
}

function logRestbudgetMatch(kind, id, multiplier = 1) {
  if (kind === 'recipe') {
    logRecipeToDay(id, Number(multiplier) || 1);
  } else if (kind === 'snack') {
    logSnackToDay(id);
    closeModal();
  }
}

function logRestbudgetCombo(recipeId, multiplier, snackId) {
  if (!confirmPastDayEdit()) return;
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  const snack = ensureSnacksArray().find(s => s.id === snackId);
  if (!rec && !snack) return;
  const log = ensureDayLog(state.selectedDate);
  const now = Date.now();
  const mult = Number(multiplier) || 1;
  if (rec) {
    const tot = calcRecipeTotals(rec);
    const prevCount = typeof getRecipeEatenCount === 'function' ? getRecipeEatenCount(rec) : (Number(rec.eatenCount) || 0);
    log.entries.push({
      id: 'ent_' + now + '_r',
      recipeId: rec.id,
      name: mult === 1 ? rec.name : `${rec.name} (${mult}x)`,
      kcal: Math.round(tot.kcal * mult),
      p: Math.round(tot.p * mult * 10) / 10,
      c: Math.round(tot.c * mult * 10) / 10,
      f: Math.round(tot.f * mult * 10) / 10
    });
    invHook(log, invRecipeItems(rec, mult));
    rec.eatenCount = prevCount + 1;
  }
  if (snack) {
    const g = Math.max(1, Number(snack.grams) || 50);
    const factor = g / 100;
    const amtLabel = typeof formatScannedAmountLabel === 'function'
      ? formatScannedAmountLabel(g, snack.unit === 'ml' ? 'ml' : 'g')
      : `${g}g`;
    log.entries.push({
      id: 'ent_' + now + '_s',
      name: `${snack.name} (${amtLabel})`,
      kcal: Math.round((Number(snack.kcal100) || 0) * factor),
      p: Math.round((Number(snack.p100) || 0) * factor * 10) / 10,
      c: Math.round((Number(snack.c100) || 0) * factor * 10) / 10,
      f: Math.round((Number(snack.f100) || 0) * factor * 10) / 10
    });
    invHook(log, [{ name: snack.name, grams: g }]);
  }
  saveState();
  closeModal();
  render();
  if (typeof showToast === 'function') {
    showToast('✓ Kombi-Vorschlag in die Tagesbilanz übernommen');
  }
}

function openRestbudgetMatcherModal(dateStr = state.selectedDate) {
  const res = computeRestbudgetMatches(dateStr);
  const filtered = res.matches.filter(m => restbudgetMatcherFilter === 'all' || m.kind === restbudgetMatcherFilter);
  const topList = filtered.slice(0, 5);

  const filterBtnsHtml = `
    <div class="grid grid-cols-3 gap-1 bg-zinc-900 border border-border rounded-xl p-1">
      ${[
        { id: 'all', label: `Alle (${res.matches.length})` },
        { id: 'recipe', label: `Rezepte (${res.matches.filter(m => m.kind === 'recipe').length})` },
        { id: 'snack', label: `Snacks (${res.matches.filter(m => m.kind === 'snack').length})` }
      ].map(f => `
        <button type="button" onclick="setRestbudgetMatcherFilter('${f.id}')"
          class="py-1.5 rounded-lg text-[11px] font-semibold transition ${
            restbudgetMatcherFilter === f.id
              ? 'bg-emerald-500 text-zinc-950'
              : 'text-zinc-400 hover:text-white'
          }">${f.label}</button>
      `).join('')}
    </div>
  `;

  const badgeStyle = (badge) => {
    if (badge === 'Protein-Boost') return 'bg-sky-500/15 border-sky-500/35 text-sky-300';
    if (badge === 'Punktlandung') return 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300';
    return 'bg-zinc-800 border-zinc-700 text-zinc-300';
  };

  const renderMatchCard = (m, idx) => {
    const isTop = idx === 0 && restbudgetMatcherFilter === 'all';
    const afterText = res.isProteinRescueMode
      ? `Danach noch ${Math.round(m.pAfter)}g Protein offen`
      : (m.kcalAfter >= 0
        ? `Danach noch ${m.kcalAfter.toLocaleString('de-DE')} kcal · ${Math.round(m.pAfter)}g P offen`
        : `+${Math.abs(m.kcalAfter).toLocaleString('de-DE')} kcal über Ziel · ${Math.round(m.pAfter)}g P offen`);

    const titleEl = m.kind === 'recipe'
      ? `<button type="button" onclick="openRecipeDetail('${escapeHtmlAttr(m.id)}')" class="text-left text-xs font-semibold text-white hover:text-emerald-300 transition truncate block max-w-full">${escapeHtmlAttr(m.name)}</button>`
      : `<div class="text-xs font-semibold text-white truncate">${escapeHtmlAttr(m.name)}</div>`;

    return `
      <div class="rounded-2xl border ${isTop ? 'border-emerald-500/45 bg-emerald-500/[0.06]' : 'border-border bg-zinc-900/75'} p-3 flex items-center justify-between gap-3">
        <div class="min-w-0 space-y-1">
          <div class="flex items-center gap-1.5 flex-wrap">
            ${isTop ? `<span class="px-1.5 py-0.5 rounded-md bg-emerald-500 text-zinc-950 text-[10px] font-bold">Top</span>` : ''}
            <span class="px-1.5 py-0.5 rounded-md border text-[10px] font-semibold ${badgeStyle(m.badge)}">${m.badge}</span>
            <span class="text-[10px] text-zinc-500">${escapeHtmlAttr(m.portionLabel)}</span>
          </div>
          ${titleEl}
          <div class="text-[11px] text-zinc-300">
            <span class="font-semibold text-emerald-400">+${m.kcal} kcal</span>
            <span class="text-zinc-500"> · </span>
            <span class="text-sky-400 font-medium">${Math.round(m.p)}g P</span>
            <span class="text-zinc-500"> · ${Math.round(m.c)}g C · ${Math.round(m.f)}g F</span>
          </div>
          <div class="text-[10px] ${m.kcalAfter < 0 && !res.isProteinRescueMode ? 'text-amber-400' : 'text-zinc-500'}">
            ${afterText}
          </div>
        </div>
        <button type="button" onclick="logRestbudgetMatch('${m.kind}', '${escapeHtmlAttr(m.id)}', ${m.multiplier})"
          class="shrink-0 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold transition">
          + Loggen
        </button>
      </div>
    `;
  };

  const comboHtml = (res.combo && restbudgetMatcherFilter === 'all') ? `
    <div class="rounded-2xl border border-sky-500/35 bg-sky-500/[0.06] p-3 space-y-2">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="px-1.5 py-0.5 rounded-md bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[10px] font-semibold">Kombi-Tipp</span>
            <span class="text-[10px] text-zinc-400">Rezept + Snack</span>
          </div>
          <div class="text-xs font-semibold text-white mt-1 truncate">
            ${escapeHtmlAttr(res.combo.recipe.name)}${res.combo.recipe.multiplier === 0.5 ? ' (½)' : ''} + ${escapeHtmlAttr(res.combo.snack.name)}
          </div>
          <div class="text-[11px] text-zinc-300 mt-0.5">
            <span class="font-semibold text-emerald-400">+${res.combo.kcal} kcal</span>
            <span class="text-zinc-500"> · </span>
            <span class="text-sky-400 font-medium">${Math.round(res.combo.p)}g P</span>
            <span class="text-zinc-500"> · danach ${res.combo.kcalAfter >= 0 ? `${res.combo.kcalAfter} kcal offen` : `+${Math.abs(res.combo.kcalAfter)} kcal`}</span>
          </div>
        </div>
        <button type="button" onclick="logRestbudgetCombo('${escapeHtmlAttr(res.combo.recipe.id)}', ${res.combo.recipe.multiplier}, '${escapeHtmlAttr(res.combo.snack.id)}')"
          class="shrink-0 px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-zinc-950 text-xs font-semibold transition">
          + Kombi
        </button>
      </div>
    </div>
  ` : '';

  let bodyHtml = '';
  if (res.remKcal <= 35 && !res.isProteinRescueMode) {
    bodyHtml = `
      <div class="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center space-y-1.5">
        <div class="text-sm font-semibold text-emerald-300">
          ${res.overKcal > 0 ? `Tagesbedarf um +${res.overKcal.toLocaleString('de-DE')} kcal überschritten` : '✓ Tagesbudget bereits optimal erreicht'}
        </div>
        <p class="text-[11px] text-zinc-400">
          Dein Protein- und Kalorienbudget für ${formatDisplayDate(res.dateStr)} ist gut gedeckt.
        </p>
      </div>
    `;
  } else if (topList.length === 0) {
    bodyHtml = `
      <div class="rounded-2xl border border-border bg-zinc-900/60 p-4 text-center space-y-2.5">
        <div class="text-xs font-semibold text-zinc-200">
          Keine passenden ${restbudgetMatcherFilter === 'recipe' ? 'Rezepte' : (restbudgetMatcherFilter === 'snack' ? 'Snacks' : 'Rezepte oder Snacks')} für ${res.remKcal.toLocaleString('de-DE')} kcal gefunden.
        </div>
        <p class="text-[11px] text-zinc-500">
          Lege im Food-Tab ein schnelles Rezept oder einen Snack an — dann schlägt dir der Matcher sie hier direkt offline vor.
        </p>
        <div class="flex justify-center gap-2 pt-1">
          <button type="button" onclick="closeModal(); openQuickLogModal();" class="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold transition">
            + Mahlzeit loggen
          </button>
          <button type="button" onclick="closeModal(); switchTab('food');" class="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-xs font-semibold transition">
            Zum Food-Tab
          </button>
        </div>
      </div>
    `;
  } else {
    bodyHtml = `
      ${res.isProteinRescueMode ? `
        <div class="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-[11px] text-sky-300">
          Kalorienziel erreicht, aber noch <strong>${Math.round(res.remP)}g Protein</strong> offen — hier sind deine leichtesten Protein-Optionen:
        </div>
      ` : ''}
      ${comboHtml}
      <div class="space-y-2">
        ${topList.map((m, i) => renderMatchCard(m, i)).join('')}
      </div>
    `;
  }

  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Restbudget-Matcher</h3>
          <p class="text-[11px] text-zinc-400">Passende Rezepte & Snacks für ${formatDisplayDate(res.dateStr)} · 100 % offline</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <!-- Offenes Tagesbudget -->
      <div class="grid grid-cols-4 gap-1.5">
        <div class="rounded-xl bg-zinc-900/90 border border-border px-2 py-2 text-center">
          <div class="text-[10px] text-zinc-500">${res.overKcal > 0 ? 'Drüber' : 'Offen'}</div>
          <div class="text-xs font-bold ${res.overKcal > 0 ? 'text-rose-400' : 'text-emerald-400'} mt-0.5">
            ${res.overKcal > 0 ? `+${res.overKcal}` : res.remKcal} kcal
          </div>
        </div>
        <div class="rounded-xl bg-zinc-900/90 border border-border px-2 py-2 text-center">
          <div class="text-[10px] text-zinc-500">Protein</div>
          <div class="text-xs font-bold text-sky-400 mt-0.5">${Math.round(res.remP)}g</div>
        </div>
        <div class="rounded-xl bg-zinc-900/90 border border-border px-2 py-2 text-center">
          <div class="text-[10px] text-zinc-500">Carbs</div>
          <div class="text-xs font-bold text-amber-400 mt-0.5">${Math.round(res.remC)}g</div>
        </div>
        <div class="rounded-xl bg-zinc-900/90 border border-border px-2 py-2 text-center">
          <div class="text-[10px] text-zinc-500">Fett</div>
          <div class="text-xs font-bold text-rose-400 mt-0.5">${Math.round(res.remF)}g</div>
        </div>
      </div>

      ${(res.remKcal > 35 || res.isProteinRescueMode) ? filterBtnsHtml : ''}
      ${bodyHtml}
    </div>
  `);
}

// ---------- KOMPAKTER WOCHEN-RÜCKBLICK (7 TAGE) ----------
const WEEKLY_RECAP_DAY_NAMES = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const WEEKLY_MUSCLE_LABELS = {
  Chest: 'Brust',
  Back: 'Rücken',
  Legs: 'Beine',
  Shoulders: 'Schultern',
  Biceps: 'Bizeps',
  Triceps: 'Trizeps',
  Abs: 'Bauch',
  Other: 'Sonstige'
};

function jumpToDashboardDate(dateStr) {
  if (!dateStr) return;
  state.selectedDate = dateStr;
  dashboardSection = 'bilanz';
  currentTab = 'dashboard';
  saveState();
  closeModal();
  render();
}

function computeWeeklyRecap(weekOffset = 0, anchorDateStr = state.selectedDate) {
  const safeOffset = Math.min(0, Math.round(Number(weekOffset) || 0));
  const baseStr = anchorDateStr || getTodayStr();
  const baseParts = baseStr.split('-').map(Number);
  const endDate = new Date(baseParts[0], (baseParts[1] || 1) - 1, baseParts[2] || 1);
  endDate.setDate(endDate.getDate() + safeOffset * 7);

  const waterGoal = getWaterGoalMl();
  const proteinGoal = Math.max(1, Number(state.proteinGoal) || 150);
  const habitCfg = getHabitConfig();
  const activeRoutines = [];
  if (habitCfg.categories.routine !== false) {
    ['sertraline', 'creatine', 'skincare'].forEach(id => {
      if (habitCfg.routineItems[id] !== false) activeRoutines.push({ kind: 'builtin', id });
    });
  }
  getCustomHabits(true).forEach(h => {
    if (h.type === 'check') activeRoutines.push({ kind: 'custom', habit: h });
  });

  const workouts = Array.isArray(state.workouts) ? state.workouts : [];
  const days = [];
  const muscleCounts = {};
  let totalGymWorkouts = 0;
  let totalSets = 0;
  let totalVolumeKg = 0;
  let totalRoutineSlots = 0;
  let totalRoutineDone = 0;
  let alcoholCleanDays = 0;
  let alcoholConsumedDays = 0;

  for (let i = 6; i >= 0; i--) {
    const d = new Date(endDate);
    d.setDate(endDate.getDate() - i);
    const dateStr = formatDateStr(d);
    const log = (state.logs && state.logs[dateStr]) || null;
    const entries = Array.isArray(log?.entries) ? log.entries : [];
    const totals = entries.reduce((a, e) => {
      a.kcal += Number(e.kcal) || 0;
      a.p += Number(e.p) || 0;
      a.c += Number(e.c) || 0;
      a.f += Number(e.f) || 0;
      return a;
    }, { kcal: 0, p: 0, c: 0, f: 0 });

    const hasFood = entries.length > 0;
    const targetKcal = Math.max(1, Math.round(getDynamicCalorieTarget(dateStr).total));
    const kcal = Math.round(totals.kcal);
    const p = Math.round(totals.p * 10) / 10;
    const c = Math.round(totals.c * 10) / 10;
    const f = Math.round(totals.f * 10) / 10;
    const kcalInRange = hasFood && kcal <= targetKcal * 1.05;
    const proteinHit = hasFood && p >= proteinGoal * 0.9;

    const waterMl = Math.max(0, Math.round(Number(log?.waterMl) || 0));
    const waterHit = waterMl >= waterGoal;

    // Training: nur geloggte Workouts aus state.workouts
    const dayWorkouts = workouts.filter(w => w && w.date === dateStr);
    let daySets = 0;
    let dayVol = 0;
    dayWorkouts.forEach(w => {
      totalGymWorkouts++;
      (w.exercises || []).forEach(ex => {
        const sets = Array.isArray(ex.sets) ? ex.sets : [];
        const completedSets = sets.filter(s => s && (s.done !== false) && ((Number(s.reps) || 0) > 0 || (Number(s.kg) || 0) > 0 || (Number(s.durationSec) || 0) > 0));
        const usedSets = completedSets.length > 0 ? completedSets : sets;
        daySets += usedSets.length;
        usedSets.forEach(s => {
          const kg = Number(s.kg) || 0;
          const reps = Number(s.reps) || 0;
          if (kg > 0 && reps > 0) dayVol += kg * reps;
        });
        const cat = (typeof normalizeMuscleGroup === 'function')
          ? normalizeMuscleGroup(ex.category)
          : (ex.category || 'Other');
        if (cat && cat !== 'Other' && usedSets.length > 0) {
          muscleCounts[cat] = (muscleCounts[cat] || 0) + usedSets.length;
        }
      });
    });
    totalSets += daySets;
    totalVolumeKg += dayVol;

    const trained = dayWorkouts.length > 0;

    // Routinen
    let dayRoutinesDone = 0;
    activeRoutines.forEach(r => {
      totalRoutineSlots++;
      if (!log) return;
      if (r.kind === 'builtin') {
        if (normalizeRoutineStatus(log.routines?.[r.id]) === true) {
          dayRoutinesDone++;
          totalRoutineDone++;
        }
      } else if (getCustomHabitValue(log, r.habit) === true) {
        dayRoutinesDone++;
        totalRoutineDone++;
      }
    });

    if (habitCfg.categories.alcohol !== false && log) {
      const alc = normalizeHabitStatus(log.badHabits?.alcohol);
      if (alc === 'clean') alcoholCleanDays++;
      else if (alc === 'consumed') alcoholConsumedDays++;
    }

    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    days.push({
      dateStr,
      shortDay: WEEKLY_RECAP_DAY_NAMES[d.getDay()],
      shortDate: `${dd}.${mm}.`,
      hasFood,
      kcal,
      targetKcal,
      p,
      c,
      f,
      kcalInRange,
      proteinHit,
      waterMl,
      waterHit,
      trained,
      workoutCount: dayWorkouts.length,
      sets: daySets,
      volumeKg: Math.round(dayVol),
      routinesDone: dayRoutinesDone,
      routinesTotal: activeRoutines.length
    });
  }

  const startStr = days[0].dateStr;
  const endStr = days[6].dateStr;
  const rangeLabel = `${days[0].shortDate}–${days[6].shortDate}`;

  const foodDays = days.filter(d => d.hasFood);
  const loggedFoodDays = foodDays.length;
  const avgKcal = loggedFoodDays > 0 ? Math.round(foodDays.reduce((s, d) => s + d.kcal, 0) / loggedFoodDays) : 0;
  const avgTargetKcal = loggedFoodDays > 0
    ? Math.round(foodDays.reduce((s, d) => s + d.targetKcal, 0) / loggedFoodDays)
    : Math.round(days.reduce((s, d) => s + d.targetKcal, 0) / 7);
  const avgKcalDiff = loggedFoodDays > 0 ? (avgKcal - avgTargetKcal) : 0;
  const totalKcalBalance = foodDays.reduce((s, d) => s + (d.kcal - d.targetKcal), 0);
  const avgP = loggedFoodDays > 0 ? Math.round(foodDays.reduce((s, d) => s + d.p, 0) / loggedFoodDays) : 0;
  const avgC = loggedFoodDays > 0 ? Math.round(foodDays.reduce((s, d) => s + d.c, 0) / loggedFoodDays) : 0;
  const avgF = loggedFoodDays > 0 ? Math.round(foodDays.reduce((s, d) => s + d.f, 0) / loggedFoodDays) : 0;
  const kcalInRangeDays = foodDays.filter(d => d.kcalInRange).length;
  const proteinHitDays = foodDays.filter(d => d.proteinHit).length;

  const waterLoggedDays = days.filter(d => d.waterMl > 0);
  const avgWaterMl = waterLoggedDays.length > 0
    ? Math.round(waterLoggedDays.reduce((s, d) => s + d.waterMl, 0) / waterLoggedDays.length)
    : 0;
  const waterHitDays = days.filter(d => d.waterHit).length;

  const workoutDays = days.filter(d => d.trained).length;
  const totalSessions = Math.max(totalGymWorkouts, workoutDays);
  const topMuscles = Object.entries(muscleCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, sets]) => ({
      id,
      label: WEEKLY_MUSCLE_LABELS[id] || id,
      sets
    }));

  const routinePct = totalRoutineSlots > 0 ? Math.round((totalRoutineDone / totalRoutineSlots) * 100) : 0;

  // Gewichtstrend innerhalb der 7 Tage (falls Messungen vorhanden)
  const sortedWeights = (Array.isArray(state.weightHistory) ? [...state.weightHistory] : [])
    .filter(w => w && w.date && Number(w.weight) > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const inWindowWeights = sortedWeights.filter(w => w.date >= startStr && w.date <= endStr);
  const beforeWindowWeights = sortedWeights.filter(w => w.date < startStr);
  let weightDelta = null;
  let weightStart = null;
  let weightEnd = null;
  if (inWindowWeights.length >= 2) {
    weightStart = Number(inWindowWeights[0].weight);
    weightEnd = Number(inWindowWeights[inWindowWeights.length - 1].weight);
    weightDelta = Math.round((weightEnd - weightStart) * 10) / 10;
  } else if (inWindowWeights.length === 1 && beforeWindowWeights.length >= 1) {
    weightStart = Number(beforeWindowWeights[beforeWindowWeights.length - 1].weight);
    weightEnd = Number(inWindowWeights[0].weight);
    weightDelta = Math.round((weightEnd - weightStart) * 10) / 10;
  }

  // Kurzes, datenbasiertes Offline-Fazit (1–2 Sätze)
  const highlights = [];
  if (workoutDays >= 4) highlights.push(`Starke Trainingswoche mit ${totalSessions} Einheiten`);
  else if (workoutDays >= 2) highlights.push(`${totalSessions} solide Trainingseinheiten absolviert`);
  else if (workoutDays === 1) highlights.push('1 Trainingseinheit diese Woche — vielleicht passt noch eine zweite rein');

  if (loggedFoodDays >= 3 && proteinHitDays >= Math.ceil(loggedFoodDays * 0.7)) {
    highlights.push(`Protein stark im Schnitt (${avgP}g/Tag)`);
  } else if (loggedFoodDays >= 3 && avgP < proteinGoal * 0.8) {
    highlights.push(`Protein im Schnitt bei ${avgP}g (Ziel ${proteinGoal}g)`);
  }

  if (waterHitDays >= 5) highlights.push(`Wasserziel an ${waterHitDays}/7 Tagen geknackt`);
  else if (loggedFoodDays === 0 && workoutDays === 0) highlights.push('Noch wenige Einträge in diesem Zeitraum — starte einfach mit deiner nächsten Mahlzeit oder Einheit');

  const takeaway = highlights.slice(0, 2).join(' · ') + (highlights.length ? '.' : 'Alle 7-Tage-Werte im Überblick.');

  return {
    weekOffset: safeOffset,
    startStr,
    endStr,
    rangeLabel,
    days,
    loggedFoodDays,
    avgKcal,
    avgTargetKcal,
    avgKcalDiff,
    totalKcalBalance,
    avgP,
    avgC,
    avgF,
    proteinGoal,
    kcalInRangeDays,
    proteinHitDays,
    avgWaterMl,
    waterGoal,
    waterHitDays,
    waterLoggedDays: waterLoggedDays.length,
    workoutDays,
    totalSessions,
    totalSets,
    totalVolumeKg: Math.round(totalVolumeKg),
    topMuscles,
    routinePct,
    hasRoutines: activeRoutines.length > 0,
    alcoholCleanDays,
    alcoholConsumedDays,
    weightStart,
    weightEnd,
    weightDelta,
    takeaway
  };
}

function formatVolumeCompact(kg) {
  const n = Math.round(Number(kg) || 0);
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace('.', ',')} t`;
  return `${n.toLocaleString('de-DE')} kg`;
}

function renderWeeklyRecapCard() {
  const r = computeWeeklyRecap(0, state.selectedDate);
  const kcalDiffStr = r.loggedFoodDays > 0
    ? `${r.avgKcalDiff > 0 ? '+' : ''}${r.avgKcalDiff.toLocaleString('de-DE')} Ø`
    : 'keine Daten';
  const kcalDiffCls = r.loggedFoodDays === 0
    ? 'text-zinc-500'
    : (r.avgKcalDiff <= 80 ? 'text-emerald-400' : 'text-amber-400');

  const fourthTileLabel = r.weightDelta !== null ? 'Gewicht' : (r.hasRoutines ? 'Wasser & Habits' : 'Wasser');
  const fourthTileMain = r.weightDelta !== null
    ? `${r.weightDelta > 0 ? '+' : ''}${r.weightDelta.toFixed(1).replace('.', ',')} kg`
    : (r.waterLoggedDays > 0 ? `${formatLitersDe(r.avgWaterMl)} L` : '—');
  const fourthTileSub = r.weightDelta !== null
    ? `${r.waterLoggedDays > 0 ? formatLitersDe(r.avgWaterMl) + ' L Ø' : `${r.weightEnd.toFixed(1).replace('.', ',')} kg`}`
    : (r.hasRoutines ? `${r.routinePct} % Routinen` : `${r.waterHitDays}/7 Ziel`);

  return `
    <section id="sec-dash-recap" class="bg-card border border-border rounded-3xl p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <h2 class="text-xs uppercase tracking-wider text-zinc-400 font-semibold truncate">Wochen-Rückblick</h2>
          <span class="px-2 py-0.5 rounded-lg bg-zinc-900 border border-border text-[10px] font-medium text-zinc-400 shrink-0">${r.rangeLabel}</span>
        </div>
        <button type="button" onclick="openWeeklyRecapModal(0)"
          class="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-0.5 shrink-0 transition">
          <span>Details</span><span class="text-xs leading-none">›</span>
        </button>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400">Ø Kalorien</div>
          <div class="text-sm font-bold text-white mt-0.5">${r.loggedFoodDays > 0 ? r.avgKcal.toLocaleString('de-DE') : '—'}</div>
          <div class="text-[10px] ${kcalDiffCls}">${kcalDiffStr}</div>
        </div>
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400">Ø Protein</div>
          <div class="text-sm font-bold text-sky-400 mt-0.5">${r.loggedFoodDays > 0 ? `${r.avgP} g` : '—'}</div>
          <div class="text-[10px] text-zinc-500">${r.proteinHitDays}/7 Tage Ziel</div>
        </div>
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400">Training</div>
          <div class="text-sm font-bold text-emerald-400 mt-0.5">${r.totalSessions} ${r.totalSessions === 1 ? 'Einheit' : 'Einheiten'}</div>
          <div class="text-[10px] text-zinc-500">${r.totalVolumeKg > 0 ? formatVolumeCompact(r.totalVolumeKg) : (r.totalSets > 0 ? `${r.totalSets} Sätze` : `${r.workoutDays} aktive Tage`)}</div>
        </div>
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400">${fourthTileLabel}</div>
          <div class="text-sm font-bold text-zinc-100 mt-0.5">${fourthTileMain}</div>
          <div class="text-[10px] text-zinc-500">${fourthTileSub}</div>
        </div>
      </div>

      <!-- Kompakter 7-Tage-Rhythmus -->
      <div class="grid grid-cols-7 gap-1 pt-0.5">
        ${r.days.map(d => {
          const isSelected = d.dateStr === state.selectedDate;
          return `
            <button type="button" onclick="jumpToDashboardDate('${d.dateStr}')" title="${d.shortDay} ${d.shortDate}"
              class="flex flex-col items-center gap-1 py-1.5 rounded-xl border transition ${
                isSelected
                  ? 'bg-emerald-500/10 border-emerald-500/40'
                  : 'bg-zinc-900/50 border-transparent hover:border-border'
              }">
              <span class="text-[10px] font-medium ${isSelected ? 'text-emerald-300' : 'text-zinc-400'}">${d.shortDay}</span>
              <div class="flex items-center gap-0.5">
                <span class="w-1.5 h-1.5 rounded-full ${d.proteinHit ? 'bg-sky-400' : (d.hasFood ? 'bg-sky-400/35' : 'bg-zinc-700')}" title="Ernährung & Protein"></span>
                <span class="w-1.5 h-1.5 rounded-full ${d.trained ? 'bg-emerald-400' : 'bg-zinc-700'}" title="Training"></span>
                <span class="w-1.5 h-1.5 rounded-full ${d.waterHit ? 'bg-cyan-300' : (d.waterMl > 0 ? 'bg-cyan-400/35' : 'bg-zinc-700')}" title="Wasser"></span>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function openWeeklyRecapModal(weekOffset = 0) {
  const r = computeWeeklyRecap(weekOffset, state.selectedDate);
  const canGoNext = r.weekOffset < 0;
  const balSign = r.totalKcalBalance > 0 ? '+' : '';
  const balCls = r.loggedFoodDays === 0 ? 'text-zinc-400' : (r.totalKcalBalance <= 400 ? 'text-emerald-400' : 'text-amber-400');

  const topMusclesHtml = r.topMuscles.length > 0
    ? `<div class="flex flex-wrap gap-1.5 pt-1">
        ${r.topMuscles.map(m => `
          <span class="px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[10px] font-semibold">
            ${escapeHtmlAttr(m.label)} · ${m.sets} Sätze
          </span>
        `).join('')}
      </div>`
    : '';

  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">7-Tage-Rückblick</h3>
          <p class="text-[11px] text-zinc-400">${r.weekOffset === 0 ? 'Aktuelle 7 Tage' : `${Math.abs(r.weekOffset)} ${Math.abs(r.weekOffset) === 1 ? 'Woche' : 'Wochen'} zurück`} · ${r.rangeLabel}</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <!-- Schlanker Wochen-Stepper -->
      <div class="flex items-center justify-between bg-zinc-900/90 border border-border rounded-2xl px-2 py-1.5">
        <button type="button" onclick="openWeeklyRecapModal(${r.weekOffset - 1})"
          class="px-2.5 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 font-semibold transition">‹ Vorwoche</button>
        <span class="text-xs font-semibold text-white">${r.rangeLabel}</span>
        <button type="button" ${canGoNext ? `onclick="openWeeklyRecapModal(${r.weekOffset + 1})"` : 'disabled'}
          class="px-2.5 py-1 rounded-xl text-xs font-semibold transition ${
            canGoNext
              ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
              : 'bg-zinc-900 text-zinc-600 cursor-not-allowed'
          }">Nächste ›</button>
      </div>

      <!-- 7-Tage-Rhythmus mit Direkt-Sprung -->
      <div class="space-y-1.5">
        <div class="grid grid-cols-7 gap-1">
          ${r.days.map(d => `
            <button type="button" onclick="jumpToDashboardDate('${d.dateStr}')"
              class="flex flex-col items-center gap-1 py-2 px-1 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 border ${
                d.dateStr === state.selectedDate ? 'border-emerald-500/45' : 'border-border'
              } transition">
              <span class="text-[10px] font-semibold text-zinc-300">${d.shortDay}</span>
              <span class="text-[9px] text-zinc-500">${d.shortDate.slice(0, 5)}</span>
              <div class="flex items-center gap-1 mt-0.5">
                <span class="w-1.5 h-1.5 rounded-full ${d.proteinHit ? 'bg-sky-400' : (d.hasFood ? 'bg-sky-400/35' : 'bg-zinc-700')}"></span>
                <span class="w-1.5 h-1.5 rounded-full ${d.trained ? 'bg-emerald-400' : 'bg-zinc-700'}"></span>
                <span class="w-1.5 h-1.5 rounded-full ${d.waterHit ? 'bg-cyan-300' : (d.waterMl > 0 ? 'bg-cyan-400/35' : 'bg-zinc-700')}"></span>
              </div>
            </button>
          `).join('')}
        </div>
        <div class="flex items-center justify-center gap-3 text-[10px] text-zinc-500">
          <span class="inline-flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-sky-400"></span>Protein</span>
          <span class="inline-flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>Training</span>
          <span class="inline-flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-cyan-300"></span>Wasser</span>
        </div>
      </div>

      <!-- Ernährung -->
      <div class="rounded-2xl bg-zinc-900/75 border border-border p-3.5 space-y-2.5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-white">Ernährung (${r.loggedFoodDays}/7 Tage getrackt)</span>
          <span class="text-xs font-bold ${balCls}">
            ${r.loggedFoodDays > 0 ? `Saldo ${balSign}${r.totalKcalBalance.toLocaleString('de-DE')} kcal` : 'Noch offen'}
          </span>
        </div>
        <div class="grid grid-cols-4 gap-1.5 text-center">
          <div class="rounded-xl bg-zinc-950/70 border border-border p-2">
            <div class="text-[10px] text-zinc-500">Ø kcal</div>
            <div class="text-xs font-bold text-white mt-0.5">${r.loggedFoodDays > 0 ? r.avgKcal.toLocaleString('de-DE') : '—'}</div>
            <div class="text-[9px] text-zinc-500">Bed. ${r.avgTargetKcal.toLocaleString('de-DE')}</div>
          </div>
          <div class="rounded-xl bg-zinc-950/70 border border-border p-2">
            <div class="text-[10px] text-zinc-500">Ø Protein</div>
            <div class="text-xs font-bold text-sky-400 mt-0.5">${r.loggedFoodDays > 0 ? `${r.avgP}g` : '—'}</div>
            <div class="text-[9px] text-zinc-500">${r.proteinHitDays}/7 Ziel</div>
          </div>
          <div class="rounded-xl bg-zinc-950/70 border border-border p-2">
            <div class="text-[10px] text-zinc-500">Ø Carbs</div>
            <div class="text-xs font-bold text-amber-400 mt-0.5">${r.loggedFoodDays > 0 ? `${r.avgC}g` : '—'}</div>
            <div class="text-[9px] text-zinc-500">${r.kcalInRangeDays}/${r.loggedFoodDays || 7} im Ziel</div>
          </div>
          <div class="rounded-xl bg-zinc-950/70 border border-border p-2">
            <div class="text-[10px] text-zinc-500">Ø Fett</div>
            <div class="text-xs font-bold text-rose-400 mt-0.5">${r.loggedFoodDays > 0 ? `${r.avgF}g` : '—'}</div>
            <div class="text-[9px] text-zinc-500">pro Tag</div>
          </div>
        </div>
      </div>

      <!-- Training & Kraft -->
      <div class="rounded-2xl bg-zinc-900/75 border border-border p-3.5 space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-white">Training &amp; Kraft</span>
          <span class="text-xs font-bold text-emerald-400">${r.totalSessions} ${r.totalSessions === 1 ? 'Einheit' : 'Einheiten'}</span>
        </div>
        <div class="grid grid-cols-3 gap-1.5 text-center">
          <div class="rounded-xl bg-zinc-950/70 border border-border p-2">
            <div class="text-[10px] text-zinc-500">Aktive Tage</div>
            <div class="text-xs font-bold text-white mt-0.5">${r.workoutDays} / 7</div>
          </div>
          <div class="rounded-xl bg-zinc-950/70 border border-border p-2">
            <div class="text-[10px] text-zinc-500">Sätze</div>
            <div class="text-xs font-bold text-zinc-100 mt-0.5">${r.totalSets}</div>
          </div>
          <div class="rounded-xl bg-zinc-950/70 border border-border p-2">
            <div class="text-[10px] text-zinc-500">Volumen</div>
            <div class="text-xs font-bold text-sky-400 mt-0.5">${r.totalVolumeKg > 0 ? formatVolumeCompact(r.totalVolumeKg) : '—'}</div>
          </div>
        </div>
        ${topMusclesHtml}
      </div>

      <!-- Wasser, Gewicht & Routinen -->
      <div class="grid grid-cols-3 gap-2">
        <div class="rounded-2xl bg-zinc-900/75 border border-border p-3 text-center">
          <div class="text-[10px] text-zinc-400">Ø Wasser</div>
          <div class="text-sm font-bold text-sky-400 mt-0.5">${r.waterLoggedDays > 0 ? `${formatLitersDe(r.avgWaterMl)} L` : '—'}</div>
          <div class="text-[10px] text-zinc-500">${r.waterHitDays}/7 Ziel</div>
        </div>
        <div class="rounded-2xl bg-zinc-900/75 border border-border p-3 text-center">
          <div class="text-[10px] text-zinc-400">Gewicht</div>
          <div class="text-sm font-bold ${r.weightDelta === null ? 'text-zinc-400' : (r.weightDelta <= 0 ? 'text-emerald-400' : 'text-amber-400')} mt-0.5">
            ${r.weightDelta !== null ? `${r.weightDelta > 0 ? '+' : ''}${r.weightDelta.toFixed(1).replace('.', ',')} kg` : '—'}
          </div>
          <div class="text-[10px] text-zinc-500">${r.weightEnd !== null ? `${r.weightEnd.toFixed(1).replace('.', ',')} kg` : 'keine Messung'}</div>
        </div>
        <div class="rounded-2xl bg-zinc-900/75 border border-border p-3 text-center">
          <div class="text-[10px] text-zinc-400">Routinen</div>
          <div class="text-sm font-bold text-emerald-400 mt-0.5">${r.hasRoutines ? `${r.routinePct} %` : '—'}</div>
          <div class="text-[10px] text-zinc-500">${r.alcoholCleanDays > 0 ? `${r.alcoholCleanDays}T ohne Alk.` : '7-Tage-Quote'}</div>
        </div>
      </div>

      <!-- Kurzes Wochen-Fazit -->
      <div class="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] px-3.5 py-2.5 text-[11px] text-zinc-300 leading-relaxed">
        <span class="font-semibold text-emerald-400">Fazit:</span> ${escapeHtmlAttr(r.takeaway)}
      </div>
    </div>
  `);
}

function saveDayEntryAsRecipe(entryId) {
  const log = ensureDayLog(state.selectedDate);
  const entry = log.entries.find(e => e.id === entryId);
  if (!entry) return;

  const cleanName = String(entry.name || 'Mahlzeit').replace(/^✨\s*/, '').trim();
  const now = Date.now();

  state.recipes.unshift({
    id: 'rec_' + now,
    name: cleanName,
    items: [
      {
        id: 'it_' + now,
        name: cleanName,
        grams: 100,
        kcal100: Math.round(Number(entry.kcal) || 0),
        p100: Math.round((Number(entry.p) || 0) * 10) / 10,
        c100: Math.round((Number(entry.c) || 0) * 10) / 10,
        f100: Math.round((Number(entry.f) || 0) * 10) / 10
      }
    ]
  });

  saveState();
  switchTab('recipes');
}

// ---------- GEWICHTS- & KALORIEN-VERLAUFSCHART ----------
function setChartRange(days) {
  chartRangeDays = days;
  selectedChartDate = null;
  render();
}

function selectChartDay(dateStr) {
  selectedChartDate = selectedChartDate === dateStr ? null : dateStr;
  render();
}

const FITDAYS_METRICS = [
  { key: 'weight',          label: 'Gewicht',          unit: 'kg',       decimals: 1, color: '#10b981', cols: ['Weight', 'Gewicht'] },
  { key: 'bioAge',          label: 'Biol. Alter',      unit: 'J.',       decimals: 0, color: '#a855f7', cols: ['Body age', 'Körperalter'] },
  { key: 'bmi',             label: 'BMI',              unit: '',         decimals: 1, color: '#3b82f6', cols: ['BMI'] },
  { key: 'bodyFat',         label: 'Körperfett',       unit: '%',        decimals: 1, color: '#f59e0b', cols: ['Body Fat', 'Körperfett'] },
  { key: 'subcutaneousFat', label: 'Subkutanfett',     unit: '%',        decimals: 1, color: '#fb923c', cols: ['Subcutaneous fat', 'Subkutanes Fett'] },
  { key: 'visceralFat',     label: 'Viszeralfett',     unit: '',         decimals: 1, color: '#ef4444', cols: ['Visceral Fat', 'Viszerales Fett'] },
  { key: 'bodyWater',       label: 'Körperwasser',     unit: '%',        decimals: 1, color: '#06b6d4', cols: ['Body Water', 'Körperwasser'] },
  { key: 'skeletalMuscle',  label: 'Skelettmuskel',    unit: '%',        decimals: 1, color: '#14b8a6', cols: ['Skeletal Muscle', 'Skelettmuskulatur'] },
  { key: 'muscle',          label: 'Muskelmasse',      unit: 'kg',       decimals: 1, color: '#22c55e', cols: ['Muscle Mass', 'Muskelmasse'] },
  { key: 'boneMass',        label: 'Knochenmasse',     unit: 'kg',       decimals: 1, color: '#94a3b8', cols: ['Bone Mass', 'Knochenmasse'] },
  { key: 'protein',         label: 'Protein',          unit: '%',        decimals: 1, color: '#6366f1', cols: ['Protein', 'Eiweiß'] },
  { key: 'bmr',             label: 'Grundumsatz (BMR)',unit: 'kcal',     decimals: 0, color: '#eab308', cols: ['BMR', 'Grundumsatz'] },
  { key: 'heartRate',       label: 'Herzfrequenz',     unit: 'bpm',      decimals: 0, color: '#f43f5e', cols: ['Heart Rate', 'Herzfrequenz'] },
  { key: 'cardiacIndex',    label: 'Herzindex',        unit: 'L/min/m²', decimals: 1, color: '#ec4899', cols: ['Cardiac Index', 'Herzindex'] }
];

const FITDAYS_METRIC_GROUPS = [
  { id: 'basis',  label: 'Basis',               keys: ['weight', 'bioAge', 'bmi'] },
  { id: 'fett',   label: 'Körperfett',          keys: ['bodyFat', 'subcutaneousFat', 'visceralFat'] },
  { id: 'muskel', label: 'Muskel & Wasser',     keys: ['muscle', 'skeletalMuscle', 'bodyWater', 'boneMass', 'protein'] },
  { id: 'herz',   label: 'Herz & Stoffwechsel', keys: ['bmr', 'heartRate', 'cardiacIndex'] }
];

function getVisibleMetrics() {
  if (!Array.isArray(state.visibleMetrics)) {
    state.visibleMetrics = ['weight', 'bioAge'];
  }
  return state.visibleMetrics;
}

function toggleChartMetric(key) {
  const current = new Set(getVisibleMetrics());
  if (current.has(key)) {
    if (current.size === 1) return; // Mindestens 1 Kennzahl bleibt sichtbar
    current.delete(key);
  } else {
    current.add(key);
  }
  state.visibleMetrics = [...current];
  saveState();
  render();
}

function toggleChartMetricInModal(key) {
  toggleChartMetric(key);
  openChartMetricsModal();
}

function applyChartPreset(groupId) {
  const grp = FITDAYS_METRIC_GROUPS.find(g => g.id === groupId);
  if (!grp) return;
  const hist = state.weightHistory || [];
  const withData = grp.keys.filter(k => hist.some(h => h[k] !== null && h[k] !== undefined));
  state.visibleMetrics = withData.length > 0 ? withData : grp.keys.slice(0, 2);
  saveState();
  render();
}

function openChartMetricsModal() {
  const visibleKeys = getVisibleMetrics();
  const hist = state.weightHistory || [];
  const bodyHtml = FITDAYS_METRIC_GROUPS.map(grp => {
    const chips = grp.keys.map(k => {
      const m = FITDAYS_METRICS.find(x => x.key === k);
      if (!m) return '';
      const isOn = visibleKeys.includes(m.key);
      const hasData = hist.some(h => h[m.key] !== null && h[m.key] !== undefined);
      return `
        <button onclick="toggleChartMetricInModal('${m.key}')"
          class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition border ${
            isOn
              ? 'bg-zinc-800 text-white border-emerald-500/50'
              : 'bg-zinc-950 text-zinc-400 border-border hover:text-zinc-200'
          } ${!hasData ? 'opacity-50' : ''}">
          <span class="w-2 h-2 rounded-full shrink-0" style="background:${isOn ? m.color : '#52525b'}"></span>
          <span>${m.label}</span>
          ${!hasData ? '<span class="text-[10px] text-zinc-500">(leer)</span>' : ''}
        </button>
      `;
    }).join('');
    return `
      <div class="space-y-1.5">
        <div class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wide">${grp.label}</div>
        <div class="flex flex-wrap gap-1.5">${chips}</div>
      </div>
    `;
  }).join('');

  openModal(`
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-base font-semibold text-white">Kennzahlen im Chart</h3>
          <p class="text-[11px] text-zinc-400">${visibleKeys.length} von ${FITDAYS_METRICS.length} aktiv (mind. 1 bleibt sichtbar)</p>
        </div>
        <button onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="space-y-3.5">${bodyHtml}</div>
      <button onclick="closeModal()" class="w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
        Fertig
      </button>
    </div>
  `);
}

function renderWeightCalorieChart() {
  const rawDays = getLastNDays(chartRangeDays);
  const visibleKeys = getVisibleMetrics();
  const activeMetrics = FITDAYS_METRICS.filter(m => visibleKeys.includes(m.key));

  const sortedHistory = [...(state.weightHistory || [])].sort((a, b) => a.date.localeCompare(b.date));
  const historyMap = {};
  sortedHistory.forEach(w => { historyMap[w.date] = w; });

  // Fortschreibung für Tage ohne eigene Waagenmessung
  const carryValues = {};
  FITDAYS_METRICS.forEach(m => {
    const prior = sortedHistory.filter(w => w.date < rawDays[0].dateStr && w[m.key] !== null && w[m.key] !== undefined);
    if (prior.length) {
      carryValues[m.key] = Number(prior[prior.length - 1][m.key]);
    } else {
      const firstAny = sortedHistory.find(w => w[m.key] !== null && w[m.key] !== undefined);
      carryValues[m.key] = firstAny ? Number(firstAny[m.key]) : (m.key === 'weight' ? 74.0 : null);
    }
  });

  const dailySeries = rawDays.map(d => {
    const exactEntry = historyMap[d.dateStr] || null;
    const values = {};
    const exactFlags = {};

    FITDAYS_METRICS.forEach(m => {
      const rawVal = exactEntry && exactEntry[m.key] !== null && exactEntry[m.key] !== undefined
        ? Number(exactEntry[m.key])
        : null;
      if (rawVal !== null && !Number.isNaN(rawVal)) {
        carryValues[m.key] = rawVal;
        exactFlags[m.key] = true;
      } else {
        exactFlags[m.key] = false;
      }
      values[m.key] = carryValues[m.key];
    });

    const log = state.logs[d.dateStr];
    const kcal = log && Array.isArray(log.entries)
      ? log.entries.reduce((sum, e) => sum + (Number(e.kcal) || 0), 0)
      : 0;
    const yearShort = String(d.dateStr).slice(2, 4);

    return {
      dateStr: d.dateStr,
      shortLabel: chartRangeDays > 90
        ? `${String(d.monthNum).padStart(2, '0')}.${yearShort}`
        : `${d.dayNum}.${d.monthNum}`,
      fullLabel: `${d.dayNum}.${d.monthNum}.${d.dateStr.slice(0, 4)}`,
      values,
      exactFlags,
      hasAnyMeasurement: Boolean(exactEntry),
      kcal
    };
  });

  // Bei großen Zeiträumen (90T / 1J / 5J) sinnvoll verdichten
  const bucketSize = chartRangeDays <= 30 ? 1 : (chartRangeDays <= 365 ? 7 : 14);
  const series = [];
  for (let i = 0; i < dailySeries.length; i += bucketSize) {
    const chunk = dailySeries.slice(i, i + bucketSize);
    const measured = chunk.filter(c => c.hasAnyMeasurement);
    const rep = measured.length > 0 ? measured[measured.length - 1] : chunk[chunk.length - 1];
    const avgKcal = chunk.reduce((s, c) => s + c.kcal, 0) / chunk.length;
    series.push({
      dateStr: rep.dateStr,
      shortLabel: rep.shortLabel,
      fullLabel: rep.fullLabel,
      values: { ...rep.values },
      exactFlags: { ...rep.exactFlags },
      hasAnyMeasurement: measured.length > 0,
      kcal: avgKcal
    });
  }

  // Sport-Addon: Diagnostik-Belege als Marker im Zeitstrahl (je Bucket des Zeitraums)
  const recMarks = {};
  if (typeof saEnabled === 'function' && saEnabled() && Array.isArray(state.sportRecords) && state.sportRecords.length) {
    const idxByDate = new Map();
    dailySeries.forEach((d, i) => idxByDate.set(d.dateStr, Math.floor(i / bucketSize)));
    state.sportRecords.forEach(r => {
      const si = idxByDate.get(r.date);
      if (si !== undefined) (recMarks[si] = recMarks[si] || []).push(r);
    });
  }

  // Min/Max pro aktiver Metrik bestimmen (für Multi-Metrik-Normalisierung mit getrennten Bändern)
  const metricScales = {};
  const metricsWithData = [];
  activeMetrics.forEach(m => {
    const vals = series.map(s => s.values[m.key]).filter(v => v !== null && v !== undefined && !Number.isNaN(v));
    if (!vals.length) {
      metricScales[m.key] = { min: 0, max: 1, span: 1, hasData: false, bandLow: 0, bandHigh: 1 };
      return;
    }
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const pad = m.key === 'weight' ? 0.4 : Math.max((rawMax - rawMin) * 0.12, m.decimals === 0 ? 1 : 0.3);
    const min = rawMin - pad;
    const max = rawMax + pad;
    metricScales[m.key] = {
      min,
      max,
      span: Math.max(0.1, max - min),
      hasData: true,
      bandLow: 0,
      bandHigh: 1
    };
    metricsWithData.push(m.key);
  });

  // Bei mehreren aktiven Kennzahlen jede Linie in einem eigenen, leicht versetzten Vertikalband führen,
  // damit korrelierte (z. B. Körperfett & Subkutanfett) oder konstante Linien niemals exakt übereinander liegen.
  const nActive = metricsWithData.length;
  if (nActive > 1) {
    const bandSpan = nActive === 2 ? 0.66 : (nActive === 3 ? 0.52 : (nActive === 4 ? 0.42 : 0.34));
    const step = (1 - bandSpan) / (nActive - 1);
    metricsWithData.forEach((key, bIdx) => {
      const bandLow = (nActive - 1 - bIdx) * step;
      metricScales[key].bandLow = bandLow;
      metricScales[key].bandHigh = bandLow + bandSpan;
    });
  }

  const primaryMetric = activeMetrics[0] || FITDAYS_METRICS[0];
  const primaryScale = metricScales[primaryMetric.key];

  const chartBaseGoal = getDynamicCalorieTarget(state.selectedDate).total;
  const maxKcal = Math.max(chartBaseGoal * 1.15, ...series.map(s => s.kcal), 2500);
  const showKcalBars = chartRangeDays <= 30;

  const W = 560, H = nActive > 1 ? 200 : 180;
  const padL = nActive > 1 ? 14 : 36;
  const padR = nActive > 1 ? 52 : 12;
  const padT = 16, padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const stepX = series.length > 1 ? plotW / (series.length - 1) : plotW;
  const barW = Math.max(4, Math.min(16, (plotW / series.length) * 0.55));

  const getX = (idx) => padL + idx * stepX;
  const getMetricY = (key, val) => {
    const sc = metricScales[key];
    if (!sc || !sc.hasData || val === null || val === undefined) return null;
    const norm = (val - sc.min) / sc.span;
    const mapped = sc.bandLow + norm * (sc.bandHigh - sc.bandLow);
    return padT + plotH - mapped * plotH;
  };
  const getKcalH = (k) => (k / maxKcal) * (plotH * 0.75);
  const goalY = padT + plotH - getKcalH(chartBaseGoal);

  const activeIdx = Math.max(0, series.findIndex(s => s.dateStr === selectedChartDate));
  const initialIdx = selectedChartDate && series.some(s => s.dateStr === selectedChartDate) ? activeIdx : (series.length - 1);
  const activePoint = series[initialIdx] || series[series.length - 1];
  const labelInterval = Math.max(1, Math.ceil(series.length / 7));

  const rangeOptions = [
    { days: 7, label: '7T' },
    { days: 14, label: '14T' },
    { days: 30, label: '30T' },
    { days: 90, label: '90T' },
    { days: 365, label: '1J' },
    { days: 1825, label: '5J' }
  ];

  const formatMetricVal = (m, val) => {
    if (val === null || val === undefined || Number.isNaN(val)) return '–';
    return `${Number(val).toFixed(m.decimals)}${m.unit ? ' ' + m.unit : ''}`;
  };

  const buildPointReadoutHtml = (pt, idx = -1) => `
    <span class="font-semibold text-white">${pt.fullLabel}:</span>
    ${activeMetrics.map(m => {
      const val = pt.values[m.key];
      const isExact = pt.exactFlags[m.key];
      return `
        <span class="inline-flex items-center gap-1">
          <span class="w-2 h-2 rounded-full inline-block" style="background:${m.color}"></span>
          <span class="text-zinc-400">${m.label}:</span>
          <span class="font-semibold" style="color:${m.color}">${formatMetricVal(m, val)}</span>
          ${!isExact && val !== null ? '<span class="text-[10px] text-zinc-500">(fortg.)</span>' : ''}
        </span>
      `;
    }).join('')}
    ${showKcalBars ? `
      <span class="inline-flex items-center gap-1">
        <span class="text-zinc-600">·</span>
        <span class="text-sky-400 font-semibold">${Math.round(pt.kcal)} kcal</span>
      </span>
    ` : ''}
    ${(recMarks[idx] || []).map(r => `<span class="inline-flex items-center gap-1 text-sky-300 font-semibold">🩺 ${escapeHtmlAttr(r.title)}</span>`).join('')}
  `;

  window._dashChartMeta = {
    W, padL, padR,
    points: series.map((pt, idx) => ({
      dateStr: pt.dateStr,
      x: getX(idx),
      html: buildPointReadoutHtml(pt, idx),
      dots: activeMetrics.map(m => ({ y: getMetricY(m.key, pt.values[m.key]), color: m.color }))
    }))
  };

  const initMeta = window._dashChartMeta.points[initialIdx] || window._dashChartMeta.points[0];

  // Rechte Linien-Endlabels (damit bei mehreren Linien jede Kurve direkt erkennbar ist)
  const rightEndLabels = [];
  if (nActive > 1 && series.length > 0) {
    const lastPt = series[series.length - 1];
    activeMetrics.forEach(m => {
      const sc = metricScales[m.key];
      if (!sc || !sc.hasData) return;
      const val = lastPt.values[m.key];
      const y = getMetricY(m.key, val);
      if (y === null) return;
      rightEndLabels.push({
        y,
        color: m.color,
        text: `${Number(val).toFixed(m.decimals)}${m.unit && m.unit.length <= 4 ? m.unit : ''}`
      });
    });
    rightEndLabels.sort((a, b) => a.y - b.y);
    for (let i = 1; i < rightEndLabels.length; i++) {
      if (rightEndLabels[i].y - rightEndLabels[i - 1].y < 12) {
        rightEndLabels[i].y = rightEndLabels[i - 1].y + 12;
      }
    }
  }

  const legendHtml = `
    <div class="flex items-center gap-1.5 pt-1.5 border-t border-zinc-900">
      <div class="flex-1 flex items-center gap-1 overflow-x-auto pb-0.5">
        ${FITDAYS_METRIC_GROUPS.map(grp => {
          const isActivePreset = visibleKeys.length > 0 && visibleKeys.every(k => grp.keys.includes(k));
          return `
            <button onclick="applyChartPreset('${grp.id}')"
              class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium transition border ${
                isActivePreset
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-zinc-900 text-zinc-400 border-border hover:text-zinc-200'
              }">
              ${grp.label}
            </button>
          `;
        }).join('')}
      </div>
      <button onclick="openChartMetricsModal()" title="Einzelne Kennzahlen wählen"
        class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-border transition">
        ⚙ ${visibleKeys.length}
      </button>
    </div>
  `;

  return `
    <div class="bg-zinc-950/70 border border-border rounded-2xl p-3 space-y-2.5">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div id="dash-chart-readout" class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-300">
          ${initMeta ? initMeta.html : ''}
        </div>

        <div class="flex flex-wrap gap-1 shrink-0">
          ${rangeOptions.map(r => `
            <button onclick="setChartRange(${r.days})"
              class="px-2 py-0.5 rounded-lg text-[11px] font-medium transition ${
                chartRangeDays === r.days
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-border'
              }">
              ${r.label}
            </button>
          `).join('')}
        </div>
      </div>

      <svg viewBox="0 0 ${W} ${H}" class="w-full ${nActive > 1 ? 'h-48' : 'h-44'} overflow-visible select-none" style="touch-action:pan-y"
        onpointerdown="scrubDashChart(event, this)"
        onpointermove="if(event.buttons===1||event.pointerType==='mouse') scrubDashChart(event, this)"
        ontouchstart="scrubDashChart(event, this)"
        ontouchmove="scrubDashChart(event, this)">
        <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="#27272a" stroke-dasharray="3 3" />
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#27272a" />
        ${nActive === 1 && primaryScale && primaryScale.hasData ? `
          <text x="${padL - 5}" y="${padT + 4}" text-anchor="end" fill="${primaryMetric.color}" font-size="9">${primaryScale.max.toFixed(primaryMetric.decimals)}</text>
          <text x="${padL - 5}" y="${padT + plotH}" text-anchor="end" fill="${primaryMetric.color}" font-size="9">${primaryScale.min.toFixed(primaryMetric.decimals)}</text>
        ` : ''}
        ${showKcalBars ? `<line x1="${padL}" y1="${goalY.toFixed(1)}" x2="${W - padR}" y2="${goalY.toFixed(1)}" stroke="#0ea5e9" stroke-opacity="0.35" stroke-dasharray="4 4" />` : ''}

        ${Object.keys(recMarks).map(k => {
          const x = getX(Number(k));
          const recs = recMarks[k];
          return `
          <g style="cursor:pointer" onpointerdown="event.stopPropagation(); sfOpenModal('${escapeHtmlAttr(recs[0].id)}')" ontouchstart="event.stopPropagation()" ontouchmove="event.stopPropagation()">
            <title>${escapeHtmlAttr(recs.map(r => r.title).join(', '))}</title>
            <line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${padT}" y2="${padT + plotH}" stroke="#38bdf8" stroke-opacity="0.45" stroke-dasharray="2 3" />
            <path d="M${(x - 5).toFixed(1)} 3 L${(x + 5).toFixed(1)} 3 L${x.toFixed(1)} 12 Z" fill="#38bdf8" />
            ${recs.length > 1 ? `<text x="${(x + 8).toFixed(1)}" y="11" fill="#38bdf8" font-size="8">${recs.length}</text>` : ''}
            <rect x="${(x - 10).toFixed(1)}" y="0" width="20" height="${padT + 6}" fill="transparent" />
          </g>`;
        }).join('')}

        ${initMeta ? `<line id="dash-chart-cursor" x1="${initMeta.x.toFixed(1)}" x2="${initMeta.x.toFixed(1)}" y1="${padT}" y2="${padT + plotH}" stroke="#71717a" stroke-dasharray="3 3" stroke-width="1" opacity="0.85" />` : ''}

        ${series.map((s, idx) => {
          const x = getX(idx);
          const bh = showKcalBars ? getKcalH(s.kcal) : 0;
          const by = padT + plotH - bh;
          return `
            <g>
              ${showKcalBars ? `
                <rect x="${(x - barW / 2).toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(0, bh).toFixed(1)}"
                  rx="2" fill="#0284c7" fill-opacity="0.32" />
              ` : ''}
              ${idx % labelInterval === 0 ? `
                <text x="${x.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#71717a" font-size="9">${s.shortLabel}</text>
              ` : ''}
            </g>
          `;
        }).join('')}

        ${activeMetrics.map((m, mIdx) => {
          const sc = metricScales[m.key];
          if (!sc || !sc.hasData) return '';
          const pts = series
            .map((s, idx) => {
              const y = getMetricY(m.key, s.values[m.key]);
              return y !== null ? `${getX(idx).toFixed(1)},${y.toFixed(1)}` : null;
            })
            .filter(Boolean)
            .join(' ');
          if (!pts) return '';
          const initDotY = initMeta && initMeta.dots[mIdx] ? initMeta.dots[mIdx].y : null;

          return `
            <g>
              <polyline fill="none" stroke="${m.color}" stroke-width="${m.key === 'weight' ? '2.4' : '1.8'}"
                stroke-opacity="${m.key === 'weight' ? '1' : '0.88'}" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />
              ${series.map((s, idx) => {
                const y = getMetricY(m.key, s.values[m.key]);
                if (y === null || !s.exactFlags[m.key]) return '';
                const x = getX(idx);
                return `
                  <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}"
                    r="${chartRangeDays > 90 ? 1.8 : 2.4}"
                    fill="${m.color}" stroke="#09090b" stroke-width="1" />
                `;
              }).join('')}
              ${initDotY !== null ? `
                <circle id="dash-chart-dot-${mIdx}" cx="${initMeta.x.toFixed(1)}" cy="${initDotY.toFixed(1)}"
                  r="4.5" fill="${m.color}" stroke="#09090b" stroke-width="1.5" />
              ` : ''}
            </g>
          `;
        }).join('')}

        ${rightEndLabels.map(lbl => `
          <text x="${W - padR + 6}" y="${(lbl.y + 3).toFixed(1)}" text-anchor="start" fill="${lbl.color}" font-size="9.5" font-weight="600">${lbl.text}</text>
        `).join('')}
      </svg>

      ${legendHtml}
    </div>
  `;
}

function showDashChartPoint(idx) {
  const meta = window._dashChartMeta;
  if (!meta || !meta.points || !meta.points[idx]) return;
  const pt = meta.points[idx];
  selectedChartDate = pt.dateStr;
  const readout = document.getElementById('dash-chart-readout');
  if (readout) readout.innerHTML = pt.html;
  const cursor = document.getElementById('dash-chart-cursor');
  if (cursor) {
    cursor.setAttribute('x1', pt.x.toFixed(1));
    cursor.setAttribute('x2', pt.x.toFixed(1));
  }
  (pt.dots || []).forEach((d, mIdx) => {
    const dot = document.getElementById(`dash-chart-dot-${mIdx}`);
    if (!dot) return;
    if (d.y === null || d.y === undefined) {
      dot.setAttribute('opacity', '0');
    } else {
      dot.setAttribute('cx', pt.x.toFixed(1));
      dot.setAttribute('cy', d.y.toFixed(1));
      dot.setAttribute('opacity', '1');
    }
  });
}

function scrubDashChart(ev, svg) {
  const meta = window._dashChartMeta;
  if (!meta || !meta.points || !meta.points.length || !svg) return;
  const touch = ev.touches && ev.touches[0];
  const clientX = touch ? touch.clientX : ev.clientX;
  if (typeof clientX !== 'number') return;
  const rect = svg.getBoundingClientRect();
  if (!rect.width) return;
  const svgX = ((clientX - rect.left) / rect.width) * meta.W;
  const plotW = meta.W - meta.padL - meta.padR;
  const ratio = Math.max(0, Math.min(1, (svgX - meta.padL) / Math.max(1, plotW)));
  const idx = Math.round(ratio * (meta.points.length - 1));
  showDashChartPoint(idx);
}

function showCalorieChartPoint(idx) {
  const meta = window._calChartMeta;
  if (!meta || !meta.points || !meta.points[idx]) return;
  const pt = meta.points[idx];
  selectedCalorieChartDate = pt.dateStr;
  const readout = document.getElementById('cal-chart-readout');
  if (readout) readout.innerHTML = pt.html;
  const hl = document.getElementById('cal-chart-highlight');
  if (hl) {
    hl.setAttribute('x', (pt.cx - meta.slotW / 2).toFixed(1));
    hl.setAttribute('width', meta.slotW.toFixed(1));
  }
  const dot = document.getElementById('cal-chart-tdee-dot');
  if (dot) {
    dot.setAttribute('cx', pt.cx.toFixed(1));
    dot.setAttribute('cy', pt.tdeeY.toFixed(1));
  }
}

function scrubCalorieChart(ev, svg) {
  const meta = window._calChartMeta;
  if (!meta || !meta.points || !meta.points.length || !svg) return;
  const touch = ev.touches && ev.touches[0];
  const clientX = touch ? touch.clientX : ev.clientX;
  if (typeof clientX !== 'number') return;
  const rect = svg.getBoundingClientRect();
  if (!rect.width) return;
  const svgX = ((clientX - rect.left) / rect.width) * meta.W;
  const plotW = meta.W - meta.padL - meta.padR;
  const rel = Math.max(0, Math.min(plotW - 0.01, svgX - meta.padL));
  const idx = Math.max(0, Math.min(meta.points.length - 1, Math.floor(rel / meta.slotW)));
  showCalorieChartPoint(idx);
}

function renderCalorieMacroHistoryCard() {
  const range = calorieHistoryDays || 14;
  const days = [];
  for (let i = range - 1; i >= 0; i--) {
    const dateStr = getPastDateStr(i);
    const dayLog = state.logs[dateStr];
    const entries = Array.isArray(dayLog?.entries) ? dayLog.entries : [];
    const kcal = Math.round(entries.reduce((s, e) => s + (Number(e.kcal) || 0), 0));
    const p = Math.round(entries.reduce((s, e) => s + (Number(e.p) || 0), 0));
    const c = Math.round(entries.reduce((s, e) => s + (Number(e.c) || 0), 0));
    const f = Math.round(entries.reduce((s, e) => s + (Number(e.f) || 0), 0));
    const t = getDynamicCalorieTarget(dateStr);
    const tdee = t.baseTdee + t.sportBonus;
    const pKcal = p * 4;
    const cKcal = c * 4;
    const fKcal = f * 9;
    const mSum = pKcal + cKcal + fKcal;
    // Bezugsgröße = gebuchte kcal (damit Prozente/Balken zur Aufnahme passen); Rest = kcal ohne P/C/F (z. B. Ballaststoffe, Alkohol, Rundung)
    const base = Math.max(kcal, mSum);
    const pPct = base > 0 ? Math.round((pKcal / base) * 100) : 0;
    const cPct = base > 0 ? Math.round((cKcal / base) * 100) : 0;
    const fPct = base > 0 ? Math.round((fKcal / base) * 100) : 0;
    const restKcal = Math.max(0, base - mSum);
    const restPct = base > 0 ? Math.max(0, 100 - pPct - cPct - fPct) : 0;
    const dt = new Date(dateStr + 'T12:00:00');
    const loc = getAppLocale();
    const shortLabel = dt.toLocaleDateString(loc, { day: '2-digit', month: '2-digit' });
    const wdLabel = dt.toLocaleDateString(loc, { weekday: 'short', day: '2-digit', month: '2-digit' });
    days.push({
      dateStr, shortLabel, wdLabel, kcal, p, c, f, tdee,
      sportBonus: t.sportBonus, pPct, cPct, fPct, restPct, restKcal, base, mSum,
      pKcal, cKcal, fKcal, diff: kcal - tdee
    });
  }

  const W = 360, H = 166;
  const padL = 36, padR = 10, padT = 16, padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const rawMax = Math.max(2400, ...days.map(d => Math.max(d.base, d.tdee)));
  const maxY = Math.ceil(rawMax / 250) * 250;
  const yOf = val => padT + plotH - (Math.max(0, val) / maxY) * plotH;
  const slotW = plotW / Math.max(1, days.length);
  const barW = Math.max(4, Math.min(20, slotW * 0.64));

  const buildReadoutHtml = d => {
    const hasLog = d.kcal > 0;
    const diffSign = d.diff > 0 ? '+' : '−';
    const diffAbs = Math.abs(d.diff);
    const diffBadge = hasLog
      ? (d.diff <= 0
          ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">${diffSign}${diffAbs} kcal Defizit</span>`
          : `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">${diffSign}${diffAbs} kcal Überschuss</span>`)
      : `<span class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-zinc-800 text-zinc-400 border border-zinc-700">Keine Mahlzeiten</span>`;

    return `
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold text-white">${d.wdLabel}</span>
          ${d.sportBonus > 0 ? `<span class="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 font-medium">⚡ +${d.sportBonus} Sport</span>` : ''}
        </div>
        <div class="flex items-center gap-1.5">
          ${diffBadge}
          ${d.dateStr !== state.selectedDate ? `<button onclick="selectDateFromCalorieChart('${d.dateStr}')" class="text-[10px] px-2 py-0.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition">Öffnen</button>` : ''}
        </div>
      </div>
      <div class="flex items-baseline justify-between gap-2 mt-1.5 text-xs">
        <div>
          <span class="text-zinc-400">Aufnahme:</span>
          <span class="font-bold text-white ml-1">${hasLog ? d.kcal.toLocaleString('de-DE') + ' kcal' : '—'}</span>
        </div>
        <div>
          <span class="text-zinc-400">Verbrauch:</span>
          <span class="font-semibold text-emerald-400 ml-1">${d.tdee.toLocaleString('de-DE')} kcal</span>
        </div>
      </div>
      <div class="grid grid-cols-3 gap-1.5 mt-2 text-[11px]">
        <div class="bg-zinc-950/60 border border-zinc-800/80 rounded-xl px-2 py-1">
          <span class="text-sky-400 font-semibold">P ${d.p}g</span>
          <span class="text-zinc-500 ml-1">${hasLog && d.mSum > 0 ? d.pPct + '%' : '—'}</span>
        </div>
        <div class="bg-zinc-950/60 border border-zinc-800/80 rounded-xl px-2 py-1">
          <span class="text-amber-400 font-semibold">C ${d.c}g</span>
          <span class="text-zinc-500 ml-1">${hasLog && d.mSum > 0 ? d.cPct + '%' : '—'}</span>
        </div>
        <div class="bg-zinc-950/60 border border-zinc-800/80 rounded-xl px-2 py-1">
          <span class="text-rose-400 font-semibold">F ${d.f}g</span>
          <span class="text-zinc-500 ml-1">${hasLog && d.mSum > 0 ? d.fPct + '%' : '—'}</span>
        </div>
      </div>
      ${hasLog && d.mSum > 0 ? `
        <div class="w-full h-1.5 rounded-full overflow-hidden flex bg-zinc-800 mt-1.5">
          <div style="width:${d.pPct}%" class="bg-sky-400"></div>
          <div style="width:${d.cPct}%" class="bg-amber-400"></div>
          <div style="width:${d.fPct}%" class="bg-rose-400"></div>
          ${d.restKcal > 0 ? `<div style="width:${d.restPct}%" class="bg-zinc-500"></div>` : ''}
        </div>
        ${d.restKcal >= 1 ? `<div class="text-[10px] text-zinc-500 mt-1">Rest ${Math.round(d.restKcal)} kcal (${d.restPct}%) – nicht aus P/C/F (z. B. Ballaststoffe, Alkohol)</div>` : ''}
      ` : ''}
    `;
  };

  let defaultIdx = days.findIndex(d => d.dateStr === selectedCalorieChartDate);
  if (defaultIdx < 0) {
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].kcal > 0) { defaultIdx = i; break; }
    }
  }
  if (defaultIdx < 0) defaultIdx = days.length - 1;

  const metaPoints = [];
  const barSvgParts = [];
  const tdeeLinePts = [];
  const sportDots = [];
  const xLabels = [];
  const labelStep = range <= 7 ? 1 : (range <= 14 ? 2 : 5);

  days.forEach((d, idx) => {
    const cx = padL + idx * slotW + slotW / 2;
    const bx = cx - barW / 2;
    const baseY = padT + plotH;
    const tdeeY = yOf(d.tdee);
    tdeeLinePts.push(`${cx.toFixed(1)},${tdeeY.toFixed(1)}`);

    if (d.sportBonus > 0) {
      sportDots.push(`<circle cx="${cx.toFixed(1)}" cy="${tdeeY.toFixed(1)}" r="2.3" fill="#34d399" />`);
    }

    if (d.kcal > 0) {
      const totalH = Math.max(3, (d.base / maxY) * plotH);
      if (d.mSum > 0) {
        const pH = (d.pKcal / d.base) * totalH;
        const cH = (d.cKcal / d.base) * totalH;
        const fH = (d.fKcal / d.base) * totalH;
        const rH = Math.max(0, totalH - pH - cH - fH);
        const yP = baseY - pH;
        const yC = yP - cH;
        const yF = yC - fH;
        if (rH > 0.3) barSvgParts.push(`<rect x="${bx.toFixed(1)}" y="${(yF - rH).toFixed(1)}" width="${barW.toFixed(1)}" height="${rH.toFixed(1)}" fill="#71717a" rx="1.5" />`);
        if (pH > 0.3) barSvgParts.push(`<rect x="${bx.toFixed(1)}" y="${yP.toFixed(1)}" width="${barW.toFixed(1)}" height="${pH.toFixed(1)}" fill="#38bdf8" rx="1.2" />`);
        if (cH > 0.3) barSvgParts.push(`<rect x="${bx.toFixed(1)}" y="${yC.toFixed(1)}" width="${barW.toFixed(1)}" height="${cH.toFixed(1)}" fill="#fbbf24" />`);
        if (fH > 0.3) barSvgParts.push(`<rect x="${bx.toFixed(1)}" y="${yF.toFixed(1)}" width="${barW.toFixed(1)}" height="${fH.toFixed(1)}" fill="#fb7185" rx="1.5" />`);
      } else {
        barSvgParts.push(`<rect x="${bx.toFixed(1)}" y="${(baseY - totalH).toFixed(1)}" width="${barW.toFixed(1)}" height="${totalH.toFixed(1)}" fill="#10b981" rx="2" />`);
      }
    } else {
      barSvgParts.push(`<rect x="${bx.toFixed(1)}" y="${(baseY - 3).toFixed(1)}" width="${barW.toFixed(1)}" height="3" fill="#27272a" rx="1.5" />`);
    }

    if (idx % labelStep === 0 || idx === days.length - 1) {
      xLabels.push(`<text x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#71717a" font-size="9">${d.shortLabel}</text>`);
    }

    metaPoints.push({ dateStr: d.dateStr, cx, tdeeY, html: buildReadoutHtml(d) });
  });

  window._calChartMeta = { W, padL, padR, slotW, points: metaPoints };
  const activePt = metaPoints[defaultIdx];

  const gridTicks = [0, Math.round(maxY / 2), maxY];
  const gridSvg = gridTicks.map(v => {
    const y = yOf(v);
    const lbl = v === 0 ? '0' : (v >= 1000 ? (v / 1000).toFixed(1).replace('.0', '') + 'k' : String(v));
    return `
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#27272a" stroke-width="1" />
      <text x="${padL - 5}" y="${(y + 3).toFixed(1)}" text-anchor="end" fill="#71717a" font-size="9">${lbl}</text>
    `;
  }).join('');

  const loggedDays = days.filter(d => d.kcal > 0);
  const avgTdee = Math.round(days.reduce((s, d) => s + d.tdee, 0) / Math.max(1, days.length));
  const avgKcal = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.kcal, 0) / loggedDays.length) : 0;
  const avgP = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.p, 0) / loggedDays.length) : 0;
  const avgC = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.c, 0) / loggedDays.length) : 0;
  const avgF = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.f, 0) / loggedDays.length) : 0;
  const avgMSum = avgP * 4 + avgC * 4 + avgF * 9;
  const avgBase = Math.max(avgKcal, avgMSum);
  const avgPPct = avgBase > 0 ? Math.round((avgP * 4 / avgBase) * 100) : 0;
  const avgCPct = avgBase > 0 ? Math.round((avgC * 4 / avgBase) * 100) : 0;
  const avgFPct = avgBase > 0 ? Math.round((avgF * 9 / avgBase) * 100) : 0;

  return `
    <section id="sec-dash-history" class="bg-card border border-border rounded-3xl p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <h2 class="text-sm font-semibold text-white">Kalorien- &amp; Makro-Verlauf</h2>
          ${renderInfoBtn("openSectionInfoModal('calHistory')", 'Legende & Info zum Verlauf')}
        </div>
        <div class="flex items-center gap-1 bg-zinc-900 border border-border rounded-xl p-0.5">
          ${[7, 14, 30].map(r => `
            <button onclick="setCalorieHistoryDays(${r})"
              class="px-2 py-1 rounded-lg text-[11px] font-semibold transition ${
                range === r ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-white'
              }">${r}T</button>
          `).join('')}
        </div>
      </div>

      <div id="cal-chart-readout" class="bg-zinc-900/80 border border-border rounded-2xl p-3">
        ${activePt ? activePt.html : ''}
      </div>

      <div class="bg-zinc-950/60 border border-border rounded-2xl p-2">
        <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block"
          style="touch-action: pan-y; user-select: none; -webkit-user-select: none;"
          onpointerdown="scrubCalorieChart(event, this)"
          onpointermove="if(event.buttons===1||event.pointerType==='mouse'||event.pointerType==='touch')scrubCalorieChart(event, this)"
          onmousemove="scrubCalorieChart(event, this)"
          ontouchstart="scrubCalorieChart(event, this)"
          ontouchmove="scrubCalorieChart(event, this)">
          ${gridSvg}
          <rect id="cal-chart-highlight"
            x="${(activePt.cx - slotW / 2).toFixed(1)}" y="${padT}"
            width="${slotW.toFixed(1)}" height="${plotH}"
            fill="rgba(255,255,255,0.06)" rx="4" />
          ${barSvgParts.join('')}
          <polyline fill="none" stroke="#10b981" stroke-width="1.8" stroke-dasharray="4 3"
            points="${tdeeLinePts.join(' ')}" />
          ${sportDots.join('')}
          <circle id="cal-chart-tdee-dot" cx="${activePt.cx.toFixed(1)}" cy="${activePt.tdeeY.toFixed(1)}"
            r="3.5" fill="#10b981" stroke="#09090b" stroke-width="1.5" />
          ${xLabels.join('')}
        </svg>
      </div>

      ${loggedDays.length > 0 ? `
        <div class="grid grid-cols-4 gap-1.5 text-center">
          <div class="bg-zinc-900/80 border border-border rounded-xl p-2">
            <div class="text-[10px] text-zinc-400">Ø kcal (${loggedDays.length}T)</div>
            <div class="text-xs font-bold text-white mt-0.5">${avgKcal.toLocaleString('de-DE')}</div>
            <div class="text-[9px] text-emerald-400">Bed. ${avgTdee.toLocaleString('de-DE')}</div>
          </div>
          <div class="bg-zinc-900/80 border border-border rounded-xl p-2">
            <div class="text-[10px] text-zinc-400">Ø Protein</div>
            <div class="text-xs font-bold text-sky-400 mt-0.5">${avgP}g</div>
            <div class="text-[9px] text-zinc-500">${avgPPct}%</div>
          </div>
          <div class="bg-zinc-900/80 border border-border rounded-xl p-2">
            <div class="text-[10px] text-zinc-400">Ø Carbs</div>
            <div class="text-xs font-bold text-amber-400 mt-0.5">${avgC}g</div>
            <div class="text-[9px] text-zinc-500">${avgCPct}%</div>
          </div>
          <div class="bg-zinc-900/80 border border-border rounded-xl p-2">
            <div class="text-[10px] text-zinc-400">Ø Fett</div>
            <div class="text-xs font-bold text-rose-400 mt-0.5">${avgF}g</div>
            <div class="text-[9px] text-zinc-500">${avgFPct}%</div>
          </div>
        </div>
      ` : `
        <p class="text-[11px] text-zinc-500 px-1">
          Sobald du Mahlzeiten einträgst, erscheinen hier deine täglichen Kalorien- und Makro-Balken im Vergleich zum Tagesverbrauch (${avgTdee.toLocaleString('de-DE')} kcal Ø).
        </p>
      `}
    </section>
  `;
}

// ---------- SAP FIORI ANKERLEISTE (STICKY ANCHOR BAR) ----------
let fioriActiveAnchorId = '';
let fioriScrollLockUntil = 0;
let fioriScrollRaf = null;
let fioriScrollBound = false;

function getFioriAnchorsForCurrentView() {
  // In Vollbild-Unteransichten (Editor, Detailseiten, Live-Training) Ankerleiste ausblenden
  if (editingRecipe || viewingRecipeId) return [];
  if (currentTab === 'sport') {
    if ((typeof sportLiveOpen !== 'undefined' && sportLiveOpen) || (typeof viewingExerciseName !== 'undefined' && viewingExerciseName)) {
      return [];
    }
    const seg = typeof getSportSegment === 'function' ? getSportSegment() : 'training';
    if (seg === 'analyse') return [
      { id: 'sec-sport-kpi', label: 'Leistungen' },
      { id: 'sec-sport-anatomy', label: 'Muskel-Fokus' },
      { id: 'sec-sport-progress', label: 'Fortschritt' }
    ];
    if (seg === 'bibliothek') return [
      { id: 'sec-sport-exercises', label: 'Übungen' },
      { id: 'sec-sport-history', label: 'Verlauf' },
      { id: 'sec-sport-assets', label: 'Equipment' }
    ];
    return [
      { id: 'sec-sport-start', label: 'Start' },
      { id: 'sec-sport-goal', label: 'Wochenziel' },
      { id: 'sec-sport-history', label: 'Letzte Einheiten' }
    ];
  }
  if (currentTab === 'dashboard') {
    // Gewicht & Körperwerte ist eine einzelne kompakte Ansicht – dort keine überflüssige Ankerleiste zeigen
    if (dashboardSection !== 'bilanz') return [];
    return [
      { id: 'sec-dash-bilanz', label: 'Bilanz' },
      { id: 'sec-dash-water', label: 'Wasser' },
      { id: 'sec-dash-history', label: 'Verlauf' },
      { id: 'sec-dash-habits', label: 'Schnell-Check' },
      { id: 'sec-dash-recap', label: 'Rückblick' },
      { id: 'sec-dash-adaptive', label: 'Verbrauch' }
    ];
  }
  if (currentTab === 'food') {
    return [
      { id: 'sec-food-actions', label: 'Aktionen' },
      { id: 'sec-food-snacks', label: 'Schnell' },
      { id: 'sec-food-recipes', label: 'Rezepte' }
      ,{ id: 'sec-food-history', label: 'Historie' }
    ];
  }
  if (currentTab === 'habits') {
    return [
      { id: 'sec-heatmap', label: 'Heatmap' },
      { id: 'sec-routines', label: 'Routinen' },
      { id: 'sec-insights', label: 'Insights' },
      { id: 'sec-konsum', label: 'Konsum' }
    ];
  }
  return [];
}

function setFioriAnchorVisualState(activeId) {
  const bar = document.getElementById('fiori-anchor-bar');
  if (!bar) return;
  fioriActiveAnchorId = activeId || '';
  const btns = bar.querySelectorAll ? bar.querySelectorAll('[data-anchor-id]') : [];
  btns.forEach(btn => {
    const isActive = btn.dataset && btn.dataset.anchorId === fioriActiveAnchorId;
    btn.setAttribute('aria-current', isActive ? 'true' : 'false');
    btn.className = `relative shrink-0 px-3 py-2 text-xs font-semibold whitespace-nowrap border-b-2 transition ${
      isActive
        ? 'border-emerald-400 text-emerald-400'
        : 'border-transparent text-zinc-400 hover:text-zinc-200'
    }`;
    if (isActive && typeof btn.scrollIntoView === 'function') {
      try {
        btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      } catch (e) {}
    }
  });
}

function scrollToFioriAnchor(sectionId) {
  if (!sectionId) return;
  fioriScrollLockUntil = Date.now() + 650;
  setFioriAnchorVisualState(sectionId);
  const el = document.getElementById(sectionId);
  if (!el) return;
  const chrome = document.getElementById('app-top-chrome');
  const offset = (chrome && typeof chrome.getBoundingClientRect === 'function' ? chrome.getBoundingClientRect().height : 96) + 10;
  if (typeof el.getBoundingClientRect === 'function' && typeof window.scrollTo === 'function') {
    const top = el.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0) - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  } else if (typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function syncFioriAnchorOnScroll() {
  if (Date.now() < fioriScrollLockUntil) return;
  const bar = document.getElementById('fiori-anchor-bar');
  if (!bar || bar.classList.contains('hidden')) return;
  const anchors = getFioriAnchorsForCurrentView();
  if (anchors.length < 2) return;
  const chrome = document.getElementById('app-top-chrome');
  const threshold = (chrome && typeof chrome.getBoundingClientRect === 'function' ? chrome.getBoundingClientRect().height : 96) + 28;

  let current = anchors[0].id;
  for (let i = 0; i < anchors.length; i++) {
    const el = document.getElementById(anchors[i].id);
    if (!el || typeof el.getBoundingClientRect !== 'function') continue;
    const rect = el.getBoundingClientRect();
    if (rect.top <= threshold) {
      current = anchors[i].id;
    }
  }
  if (current && current !== fioriActiveAnchorId) {
    setFioriAnchorVisualState(current);
  }
}

function bindFioriAnchorScrollSpy() {
  if (fioriScrollBound || typeof window === 'undefined' || !window.addEventListener) return;
  fioriScrollBound = true;
  window.addEventListener('scroll', () => {
    if (fioriScrollRaf) return;
    const schedule = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn) => setTimeout(fn, 60);
    fioriScrollRaf = schedule(() => {
      fioriScrollRaf = null;
      syncFioriAnchorOnScroll();
    });
  }, { passive: true });
}

function updateFioriAnchorBar() {
  bindFioriAnchorScrollSpy();
  const bar = document.getElementById('fiori-anchor-bar');
  if (!bar) return;
  const container = document.getElementById('app-content');
  const rawHtml = container ? String(container.innerHTML || '') : '';
  const candidates = getFioriAnchorsForCurrentView();
  const visible = candidates.filter(a => Boolean(document.getElementById(a.id) || rawHtml.includes(`id="${a.id}"`)));

  if (visible.length < 2) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    fioriActiveAnchorId = '';
    return;
  }

  const activeId = visible.some(a => a.id === fioriActiveAnchorId) ? fioriActiveAnchorId : visible[0].id;
  fioriActiveAnchorId = activeId;
  bar.classList.remove('hidden');
  bar.innerHTML = `
    <div class="max-w-3xl mx-auto px-3 flex items-center gap-0.5 overflow-x-auto no-scrollbar" role="tablist">
      ${visible.map(a => {
        const isActive = a.id === activeId;
        return `
          <button type="button" role="tab" data-anchor-id="${a.id}" aria-current="${isActive ? 'true' : 'false'}"
            onclick="scrollToFioriAnchor('${a.id}')"
            class="relative shrink-0 px-3 py-2 text-xs font-semibold whitespace-nowrap border-b-2 transition ${
              isActive
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }">
            ${escapeHtmlAttr(a.label)}
          </button>
        `;
      }).join('')}
    </div>
  `;
  if (appLang === 'es' && typeof applyI18nToSubtree === 'function') {
    applyI18nToSubtree(bar, false);
  }
}

// ---------- RENDERING ----------
function getProfilePhotoUrl() {
  const p = getUserProfile().photos[0];
  return p && isPhotoDataUrl(p.dataUrl) ? p.dataUrl : '';
}

function updateHeaderAvatar() {
  const btn = document.getElementById('headerProfileBtn');
  if (!btn) return;
  const url = getProfilePhotoUrl();
  if (url) {
    if (btn.dataset.photo !== url) {
      btn.innerHTML = `<img src="${url}" alt="Profil" class="w-full h-full object-cover" />`;
      btn.dataset.photo = url;
    }
  } else if (btn.dataset.photo) {
    btn.innerHTML = '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
    btn.dataset.photo = '';
  }
}

function render() {
  if (currentTab === 'inventory' && !(typeof invEnabled === 'function' && invEnabled())) currentTab = 'dashboard';
  try { syncHeaderPinsIfChanged(); } catch (e) {}
  updateHeaderAvatar();
  updateSyncWarnBanner();
  const backBtn = document.getElementById('back-btn');
  if (backBtn) {
    // Auf Haupt-Tabs (Heute, Food, Sport, Habits) keinen Zurück-Button im Header zeigen – nur in Unteransichten (Rezept-Editor)
    if (editingRecipe) {
      backBtn.classList.remove('hidden');
    } else {
      backBtn.classList.add('hidden');
    }
  }

  renderBottomNav();

  const container = document.getElementById('app-content');
  if (currentTab === 'dashboard') container.innerHTML = renderDashboard();
  else if (currentTab === 'food') container.innerHTML = renderFoodTab();
  else if (currentTab === 'sport') container.innerHTML = typeof renderSportTab === 'function' ? renderSportTab() : '';
  else if (currentTab === 'habits') container.innerHTML = renderHabitsTab();
  else if (currentTab === 'inventory') container.innerHTML = typeof renderInventoryTab === 'function' ? renderInventoryTab() : '';
  if (appLang === 'es' && typeof applyI18nToSubtree === 'function') {
    applyI18nToSubtree(container, false);
  }
  updateFioriAnchorBar();
  if (typeof updateReminderBellBadge === 'function') {
    updateReminderBellBadge();
  }
}

// ---------- DYNAMISCHES KALORIENZIEL & PROFIL ----------
const ACTIVITY_FACTOR_PRESETS = [
  { factor: 1.25, label: 'Sitzend', desc: 'Büro, Homeoffice, Fahrer' },
  { factor: 1.35, label: 'Büro / Remote', desc: 'Sitzend, Wege zu Fuß' },
  { factor: 1.5, label: 'Aktiv', desc: 'Viel stehend/gehend (Handel, Pflege)' },
  { factor: 1.7, label: 'Sehr aktiv', desc: 'Körperliche Arbeit (Handwerk, Bau)' }
];

// Auswahl-Kacheln für die Berufs-/Alltagsaktivität (setzen den Alltagsfaktor für den Grundumsatz)
function jobPresetButtonsHtml(idPrefix, factor, handler) {
  return `<div class="grid grid-cols-2 gap-1.5">${ACTIVITY_FACTOR_PRESETS.map((p, idx) => {
    const active = Math.abs(p.factor - factor) < 0.03;
    return `<button id="${idPrefix}-${idx}" type="button" onclick="${handler}(${p.factor})"
      class="py-1.5 px-2 rounded-xl border text-left transition ${active ? 'bg-emerald-500/15 border-emerald-500/45 text-white' : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200'}">
      <div class="text-[11px] font-semibold">${p.label}</div>
      <div class="text-[9px] text-zinc-500">${p.desc}</div>
    </button>`;
  }).join('')}</div>`;
}

function highlightJobPresets(idPrefix, factor) {
  ACTIVITY_FACTOR_PRESETS.forEach((p, idx) => {
    const b = document.getElementById(`${idPrefix}-${idx}`);
    if (!b) return;
    const active = Math.abs(p.factor - factor) < 0.03;
    b.className = `py-1.5 px-2 rounded-xl border text-left transition ${active ? 'bg-emerald-500/15 border-emerald-500/45 text-white' : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200'}`;
  });
}

function normalizeUserProfile(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const sex = src.sex === 'female' ? 'female' : 'male';
  const heightCm = Math.max(120, Math.min(230, Math.round(Number(src.heightCm) || 175)));
  const age = Math.max(14, Math.min(100, Math.round(Number(src.age) || 36)));
  const rawAct = Number(src.activityFactor);
  const activityFactor = (isFinite(rawAct) && rawAct >= 1.1 && rawAct <= 2.2)
    ? Math.round(rawAct * 100) / 100
    : 1.35;
  // Profilfoto liegt als `photos`-Liste vor, damit es den IndexedDB-Foto-Mechanismus mitnutzt
  const photos = Array.isArray(src.photos) ? src.photos.filter(p => p && p.id).slice(0, 1) : [];
  const jobTitle = String(src.jobTitle || '').trim().slice(0, 60);
  // Zielrichtung ('' = noch nicht gewählt, wird dann aus dem Kalorien-Offset abgeleitet) & optionales Zielgewicht
  const goal = ['lose', 'maintain', 'gain'].includes(src.goal) ? src.goal : '';
  const tw = Number(String(src.targetWeightKg ?? '').replace(',', '.'));
  const targetWeightKg = (isFinite(tw) && tw >= 30 && tw <= 300) ? Math.round(tw * 10) / 10 : null;
  return { sex, heightCm, age, activityFactor, jobTitle, photos, goal, targetWeightKg };
}

function getUserProfile() {
  state.userProfile = normalizeUserProfile(state.userProfile);
  return state.userProfile;
}

function getActivityFactorLabel(factor) {
  const f = Number(factor) || 1.35;
  const hit = ACTIVITY_FACTOR_PRESETS.find(p => Math.abs(p.factor - f) < 0.03);
  return hit ? hit.label : `Faktor ${String(f).replace('.', ',')}`;
}

function getLatestWeightKg() {
  if (!Array.isArray(state.weightHistory) || state.weightHistory.length === 0) return 74.0;
  const sorted = [...state.weightHistory].sort((a, b) => a.date.localeCompare(b.date));
  const last = sorted[sorted.length - 1];
  return Number(last.weight) > 0 ? Number(last.weight) : 74.0;
}

function getSportActivityKcal(sportName, weightKg) {
  const name = String(sportName || '').toLowerCase();
  // Durchschnittswerte für ca. 60 Min. Training (gewichtsabhängig nach MET)
  if (name.includes('jogg') || name.includes('lauf') || name.includes('run')) {
    return Math.round(8.5 * weightKg);
  }
  if (name.includes('fußball') || name.includes('fussball') || name.includes('soccer') || name.includes('football')) {
    return Math.round(7.5 * weightKg);
  }
  if (name.includes('gym') || name.includes('kraft') || name.includes('weight') || name.includes('fitness')) {
    return Math.round(5.0 * weightKg);
  }
  return Math.round(6.0 * weightKg);
}

function getDynamicCalorieTarget(dateStr = state.selectedDate) {
  const weightKg = getLatestWeightKg();
  const prof = getUserProfile();
  const heightCm = prof.heightCm;
  const age = prof.age;
  const sex = prof.sex;
  const activityFactor = prof.activityFactor;

  // Mifflin-St Jeor Grundumsatz (Mann: +5, Frau: -161) × individueller Alltagsfaktor
  const sexOffset = sex === 'female' ? -161 : 5;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + sexOffset;
  const baseTdee = Math.round(bmr * activityFactor);

  // Bonus nur aus echten Workouts des Tages (je Aktivität einmal)
  const doneIds = [...new Set(
    (Array.isArray(state.workouts) ? state.workouts : [])
      .filter(w => w && w.date === dateStr && w.activityId)
      .map(w => w.activityId)
  )];
  let sportBonus = 0;

  doneIds.forEach(id => {
    const habit = state.sportHabits.find(h => h.id === id);
    sportBonus += getSportActivityKcal(habit ? habit.name : '', weightKg);
  });

  const offset = Number(state.calorieOffset) || 0;
  const total = Math.max(1200, baseTdee + sportBonus + offset);

  return {
    total,
    bmr: Math.round(bmr),
    heightCm,
    age,
    sex,
    activityFactor,
    baseTdee,
    sportBonus,
    sportDetails: doneIds.map(id => {
      const habit = state.sportHabits.find(h => h.id === id);
      const name = habit ? habit.name : 'Sport';
      return { name, kcal: getSportActivityKcal(name, weightKg) };
    }),
    offset,
    weightKg
  };
}

// ---------- ADAPTIVER VERBRAUCH (TDEE aus Essen + Gewichtstrend) ----------
const ADAPTIVE_TDEE_WINDOW_DAYS = 28;
const ADAPTIVE_TDEE_MIN_WEIGHTS = 5;
const ADAPTIVE_TDEE_MIN_SPAN_DAYS = 10;
const ADAPTIVE_TDEE_MIN_LOGGED_DAYS = 10;
const ADAPTIVE_TDEE_MIN_COVERAGE = 0.7;
const ADAPTIVE_TDEE_KCAL_PER_KG = 7700;

function computeAdaptiveTdee(windowDays = ADAPTIVE_TDEE_WINDOW_DAYS) {
  const DAY_MS = 86400000;
  const todayStr = getTodayStr();
  const today = new Date(todayStr + 'T00:00:00');
  const winStart = new Date(today);
  winStart.setDate(today.getDate() - windowDays);
  const winStartStr = formatDateStr(winStart);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayStr = formatDateStr(yesterday);

  const dayKcal = (dateStr) => {
    const entries = Array.isArray(state.logs?.[dateStr]?.entries) ? state.logs[dateStr].entries : [];
    return entries.reduce((s, e) => s + (Number(e.kcal) || 0), 0);
  };
  // Ein Tag zählt nur als "geloggt", wenn realistisch viel erfasst wurde (nicht nur ein Snack)
  const isLogged = (dateStr) => dayKcal(dateStr) >= 800;

  const weights = (Array.isArray(state.weightHistory) ? state.weightHistory : [])
    .filter(w => w && w.date && Number(w.weight) > 0 && w.date >= winStartStr && w.date <= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date));

  const spanDays = weights.length >= 2
    ? Math.round((new Date(weights[weights.length - 1].date + 'T00:00:00') - new Date(weights[0].date + 'T00:00:00')) / DAY_MS)
    : 0;

  // Geloggte Tage im gesamten Fenster (für Fortschrittsanzeige)
  let loggedInWindow = 0;
  for (let i = 1; i <= windowDays; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    if (isLogged(formatDateStr(d))) loggedInWindow++;
  }

  const base = {
    status: 'need-data',
    windowDays,
    weightCount: weights.length,
    spanDays,
    loggedDays: loggedInWindow,
    reasons: []
  };
  if (weights.length < ADAPTIVE_TDEE_MIN_WEIGHTS) base.reasons.push('weights');
  if (spanDays < ADAPTIVE_TDEE_MIN_SPAN_DAYS) base.reasons.push('span');
  if (loggedInWindow < ADAPTIVE_TDEE_MIN_LOGGED_DAYS) base.reasons.push('logged');
  if (base.reasons.length) return base;

  // Betrachtungszeitraum = Zeitspanne der Wiegungen (höchstens bis gestern)
  const periodStartStr = weights[0].date;
  const lastWeighStr = weights[weights.length - 1].date;
  const periodEndStr = lastWeighStr < yesterdayStr ? lastWeighStr : yesterdayStr;
  const periodStart = new Date(periodStartStr + 'T00:00:00');
  const periodEnd = new Date(periodEndStr + 'T00:00:00');
  const periodDays = Math.round((periodEnd - periodStart) / DAY_MS) + 1;
  if (periodDays < ADAPTIVE_TDEE_MIN_SPAN_DAYS) {
    return { ...base, reasons: ['span'] };
  }

  let loggedDays = 0;
  let intakeSum = 0;
  let modelSum = 0;
  let baseSum = 0;
  for (let i = 0; i < periodDays; i++) {
    const d = new Date(periodStart);
    d.setDate(periodStart.getDate() + i);
    const ds = formatDateStr(d);
    if (!isLogged(ds)) continue;
    const t = getDynamicCalorieTarget(ds);
    loggedDays++;
    intakeSum += dayKcal(ds);
    modelSum += t.baseTdee + t.sportBonus;
    baseSum += t.baseTdee;
  }
  const coverage = loggedDays / periodDays;
  if (loggedDays < ADAPTIVE_TDEE_MIN_LOGGED_DAYS || coverage < ADAPTIVE_TDEE_MIN_COVERAGE) {
    return { ...base, loggedDays, reasons: ['coverage'], coverage };
  }

  // Lineare Regression des Gewichts über die Zeit (kg pro Tag)
  const t0 = new Date(weights[0].date + 'T00:00:00');
  const pts = weights.map(w => ({ x: (new Date(w.date + 'T00:00:00') - t0) / DAY_MS, y: Number(w.weight) }));
  const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const my = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  const sxx = pts.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  const sxy = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
  const slopePerDay = sxx > 0 ? sxy / sxx : 0;

  const avgIntake = intakeSum / loggedDays;
  const avgModel = modelSum / loggedDays;
  const avgBase = baseSum / loggedDays;
  const estimated = avgIntake - slopePerDay * ADAPTIVE_TDEE_KCAL_PER_KG;
  const diff = estimated - avgModel;

  const prof = getUserProfile();
  const plausible = estimated >= 1200 && estimated <= 5000;
  let suggestedFactor = null;
  if (plausible && avgBase > 0 && Math.abs(diff) >= 100) {
    const f = prof.activityFactor * (avgBase + diff) / avgBase;
    suggestedFactor = Math.round(Math.max(1.1, Math.min(2.2, f)) * 100) / 100;
    if (Math.abs(suggestedFactor - prof.activityFactor) < 0.01) suggestedFactor = null;
  }

  let confidence = 'low';
  if (loggedDays >= 20 && weights.length >= 10 && spanDays >= 21) confidence = 'high';
  else if (loggedDays >= 14 && weights.length >= 6 && spanDays >= 14) confidence = 'medium';

  return {
    status: plausible ? 'ok' : 'implausible',
    windowDays,
    weightCount: weights.length,
    spanDays,
    loggedDays,
    periodDays,
    coverage,
    weeklyDeltaKg: slopePerDay * 7,
    avgIntake: Math.round(avgIntake),
    modelTdee: Math.round(avgModel),
    estimatedTdee: Math.round(estimated),
    diff: Math.round(diff),
    currentFactor: prof.activityFactor,
    suggestedFactor,
    confidence,
    reasons: []
  };
}

function applyAdaptiveActivityFactor(factor) {
  const f = Number(factor);
  if (!isFinite(f) || f < 1.1 || f > 2.2) return;
  state.userProfile = normalizeUserProfile({ ...getUserProfile(), activityFactor: f });
  state.calorieGoal = getDynamicCalorieTarget(state.selectedDate).total;
  saveState();
  if (typeof closeModal === 'function') closeModal();
  render();
  if (typeof showToast === 'function') {
    showToast(`✓ Aktivitätsfaktor auf ${String(f).replace('.', ',')} angepasst – Tagesziel ${state.calorieGoal.toLocaleString('de-DE')} kcal`);
  }
}

function renderAdaptiveTdeeCard() {
  const r = computeAdaptiveTdee();
  const fmt = (n) => Math.round(n).toLocaleString('de-DE');
  const signed = (n) => `${n > 0 ? '+' : (n < 0 ? '−' : '')}${fmt(Math.abs(n))}`;
  const header = `
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-1.5 min-w-0">
        <h2 class="text-xs uppercase tracking-wider text-zinc-400 font-semibold truncate">Adaptiver Verbrauch</h2>
        ${renderInfoBtn('openAdaptiveTdeeInfoModal()', 'Info zum adaptiven Verbrauch')}
      </div>
      <span class="px-2 py-0.5 rounded-lg bg-zinc-900 border border-border text-[10px] font-medium text-zinc-400 shrink-0">${r.windowDays} Tage</span>
    </div>`;

  if (r.status === 'need-data') {
    const hints = [];
    if (r.reasons.includes('span')) hints.push('Die Messungen müssen mind. 10 Tage auseinander liegen.');
    if (r.reasons.includes('coverage')) hints.push('Für ein belastbares Ergebnis sollten mind. 70 % der Tage geloggt sein.');
    return `
      <section id="sec-dash-adaptive" class="bg-card border border-border rounded-3xl p-4 space-y-3">
        ${header}
        <p class="text-xs text-zinc-300">Noch zu wenig Daten</p>
        <div class="grid grid-cols-2 gap-2">
          <div class="bg-zinc-900/80 border border-border rounded-2xl p-2.5 text-[11px] text-zinc-300">Geloggte Tage: ${Math.min(r.loggedDays, ADAPTIVE_TDEE_MIN_LOGGED_DAYS)}/${ADAPTIVE_TDEE_MIN_LOGGED_DAYS}</div>
          <div class="bg-zinc-900/80 border border-border rounded-2xl p-2.5 text-[11px] text-zinc-300">Gewichtsmessungen: ${Math.min(r.weightCount, ADAPTIVE_TDEE_MIN_WEIGHTS)}/${ADAPTIVE_TDEE_MIN_WEIGHTS}</div>
        </div>
        ${hints.map(h => `<p class="text-[11px] text-zinc-500">${h}</p>`).join('')}
        <p class="text-[11px] text-zinc-500">Sobald genug Daten da sind, berechnet die App deinen echten Verbrauch aus Essen und Gewichtstrend.</p>
      </section>`;
  }

  if (r.status === 'implausible') {
    return `
      <section id="sec-dash-adaptive" class="bg-card border border-border rounded-3xl p-4 space-y-2">
        ${header}
        <p class="text-xs text-zinc-300">Die Daten ergeben keinen plausiblen Wert.</p>
        <p class="text-[11px] text-zinc-500">Prüfe, ob Mahlzeiten oder Gewichte falsch erfasst wurden.</p>
      </section>`;
  }

  const trendCls = r.weeklyDeltaKg <= 0 ? 'text-emerald-400' : 'text-amber-400';
  const trendStr = `${r.weeklyDeltaKg > 0 ? '+' : (r.weeklyDeltaKg < 0 ? '−' : '')}${Math.abs(r.weeklyDeltaKg).toFixed(2).replace('.', ',')} kg / Woche`;
  const diffCls = Math.abs(r.diff) < 100 ? 'text-emerald-400' : 'text-amber-400';
  const verdict = Math.abs(r.diff) < 100
    ? 'Deine Formel passt gut zu deinem echten Verbrauch.'
    : (r.diff > 0
      ? 'Dein echter Verbrauch liegt höher als die Formel annimmt.'
      : 'Dein echter Verbrauch liegt niedriger als die Formel annimmt.');
  const confLabel = { high: 'hoch', medium: 'mittel', low: 'niedrig' }[r.confidence];

  return `
    <section id="sec-dash-adaptive" class="bg-card border border-border rounded-3xl p-4 space-y-3">
      ${header}
      <div class="grid grid-cols-3 gap-2">
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400">Geschätzt</div>
          <div class="text-sm font-bold text-emerald-400 mt-0.5">${fmt(r.estimatedTdee)}</div>
          <div class="text-[10px] text-zinc-500">kcal</div>
        </div>
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400">Formel</div>
          <div class="text-sm font-bold text-white mt-0.5">${fmt(r.modelTdee)}</div>
          <div class="text-[10px] text-zinc-500">kcal</div>
        </div>
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400">Differenz</div>
          <div class="text-sm font-bold ${diffCls} mt-0.5">${signed(r.diff)}</div>
          <div class="text-[10px] text-zinc-500">kcal</div>
        </div>
      </div>
      <div class="flex items-center justify-between gap-2 text-[11px]">
        <span class="${trendCls} font-semibold">${trendStr}</span>
        <span class="text-zinc-500">Datenqualität: ${confLabel}</span>
      </div>
      <p class="text-xs text-zinc-300">${verdict}</p>
      ${r.suggestedFactor ? `
        <button type="button" onclick="applyAdaptiveActivityFactor(${r.suggestedFactor})"
          class="w-full py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/35 text-emerald-300 text-xs font-semibold transition">Aktivitätsfaktor auf ${String(r.suggestedFactor).replace('.', ',')} anpassen</button>` : ''}
    </section>`;
}

function openAdaptiveTdeeInfoModal() {
  openModal(`
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-semibold text-white">Adaptiver Verbrauch</h3>
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <p class="text-xs text-zinc-300">Die Formel (Grundumsatz × Aktivitätsfaktor) ist nur eine Schätzung. Hier wird dein echter Verbrauch aus deinen eigenen Daten zurückgerechnet.</p>
      <p class="text-xs text-zinc-300">Echter Verbrauch = durchschnittlich gegessene Kalorien − Gewichtstrend × 7.700 kcal pro kg.</p>
      <p class="text-xs text-zinc-400">Es zählen nur Tage mit mind. 800 kcal Eintrag. Der Gewichtstrend ist eine Gerade durch deine Messungen der letzten 28 Tage. Je mehr Tage und Messungen, desto genauer.</p>
      <p class="text-xs text-zinc-400">Der Vorschlag ändert nur deinen Aktivitätsfaktor im Profil. Du entscheidest, ob du ihn übernimmst.</p>
    </div>`);
}

function openCalorieInfoModal() {
  const t = getDynamicCalorieTarget(state.selectedDate);
  const sexFormula = t.sex === 'female' ? '− 161' : '+ 5';
  const sportRows = t.sportDetails.length
    ? t.sportDetails.map(s => `
        <div class="flex items-center justify-between text-xs py-1">
          <span class="text-zinc-300">Sport-Bonus: ${escapeHtmlAttr(s.name)}</span>
          <span class="font-semibold text-emerald-400">+${s.kcal} kcal</span>
        </div>`).join('')
    : `<div class="flex items-center justify-between text-xs py-1">
         <span class="text-zinc-500">Sport-Bonus (${formatDisplayDate(state.selectedDate)})</span>
         <span class="text-zinc-500">+0 kcal</span>
       </div>`;

  openModal(`
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-base font-semibold text-white">Berechnung Tagesbedarf</h3>
          <p class="text-[11px] text-zinc-400">Dynamische Formel für ${formatDisplayDate(state.selectedDate)}</p>
        </div>
        <button onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <div class="bg-zinc-900/80 border border-border rounded-2xl p-3.5 space-y-1.5">
        <div class="flex items-center justify-between text-xs py-1">
          <div>
            <div class="text-zinc-200 font-medium">Grundumsatz (BMR)</div>
            <div class="text-[10px] text-zinc-500">Mifflin-St Jeor: 10×${t.weightKg.toFixed(1)}kg + 6,25×${t.heightCm}cm − 5×${t.age} ${sexFormula}</div>
          </div>
          <span class="font-semibold text-white shrink-0">${t.bmr} kcal</span>
        </div>

        <div class="flex items-center justify-between text-xs py-1 border-t border-zinc-800/80">
          <div>
            <div class="text-zinc-200 font-medium">Alltagsbedarf (Basis)</div>
            <div class="text-[10px] text-zinc-500">Grundumsatz × ${String(t.activityFactor).replace('.', ',')} (${getActivityFactorLabel(t.activityFactor)})</div>
          </div>
          <span class="font-semibold text-sky-300 shrink-0">${t.baseTdee} kcal</span>
        </div>

        <div class="border-t border-zinc-800/80 pt-1">
          ${sportRows}
        </div>

        ${t.offset !== 0 ? `
          <div class="flex items-center justify-between text-xs py-1 border-t border-zinc-800/80">
            <span class="text-zinc-300">Ziel-Offset (Defizit / Überschuss)</span>
            <span class="font-semibold ${t.offset < 0 ? 'text-amber-300' : 'text-emerald-300'}">${t.offset > 0 ? '+' : ''}${t.offset} kcal</span>
          </div>
        ` : ''}

        <div class="flex items-center justify-between text-sm font-bold pt-2 mt-1 border-t border-zinc-700">
          <span class="text-white">Tagesbedarf gesamt</span>
          <span class="text-emerald-400">${t.total} kcal</span>
        </div>
      </div>

      <p class="text-[11px] text-zinc-400 leading-relaxed">
        Dein Gewicht (${t.weightKg.toFixed(1)} kg) wird automatisch aus dem letzten Messwert übernommen. Abgehakte Sport-Einheiten addieren ihren geschätzten Kalorienverbrauch automatisch oben drauf.
      </p>

      <div class="flex gap-2">
        <button type="button" onclick="openGoalModal()" class="flex-1 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 font-semibold text-xs transition">
          Profil &amp; Ziele anpassen
        </button>
        <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
          OK
        </button>
      </div>
    </div>
  `);
}

function renderInfoBtn(onClickJs, title = 'Weitere Informationen') {
  const safeTitle = typeof escapeHtmlAttr === 'function' ? escapeHtmlAttr(title) : String(title || '').replace(/"/g, '&quot;');
  return `<button type="button" onclick="${onClickJs}" title="${safeTitle}" aria-label="${safeTitle}"
    class="w-5 h-5 rounded-full bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 hover:text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0 transition">i</button>`;
}

function openSectionInfoModal(key) {
  let title = 'Information';
  let subtitle = '';
  let bodyHtml = '';

  if (key === 'water') {
    const log = ensureDayLog(state.selectedDate);
    const waterMl = Math.max(0, Math.round(Number(log?.waterMl) || 0));
    const goalMl = getWaterGoalMl();
    const pct = Math.min(100, Math.round((waterMl / goalMl) * 100));
    const reached = waterMl >= goalMl;
    const remMl = Math.max(0, goalMl - waterMl);
    const totalGlasses = Math.min(12, Math.max(6, Math.round(goalMl / 250)));
    const filledGlasses = Math.floor(waterMl / 250);
    title = '💧 Wasser-Details';
    subtitle = `${formatDisplayDate(state.selectedDate)} · ${formatLitersDe(waterMl)} L von ${formatLitersDe(goalMl)} L (${pct} %)`;
    bodyHtml = `
      <div class="bg-zinc-900/80 border border-border rounded-2xl p-3.5 space-y-2.5">
        <div class="flex items-center justify-between text-xs">
          <span class="text-zinc-400">Aktuell getrunken</span>
          <span class="font-bold ${reached ? 'text-emerald-400' : 'text-sky-400'}">${waterMl} ml (${formatLitersDe(waterMl)} L)</span>
        </div>
        <div class="flex items-center justify-between text-xs">
          <span class="text-zinc-400">Tagesziel</span>
          <span class="font-semibold text-white">${goalMl} ml (${formatLitersDe(goalMl)} L)</span>
        </div>
        <div class="flex items-center justify-between text-xs border-t border-zinc-800 pt-2">
          <span class="text-zinc-400">Status</span>
          <span class="font-semibold ${reached ? 'text-emerald-400' : 'text-zinc-200'}">
            ${reached ? '✓ Tagesziel erreicht!' : `Noch ${remMl >= 1000 ? `${formatLitersDe(remMl)} L` : `${remMl} ml`} offen`}
          </span>
        </div>
      </div>
      <div class="space-y-1.5">
        <div class="text-[11px] font-semibold text-zinc-300">Gläser-Übersicht (je 250 ml · antippen zum Setzen)</div>
        <div class="grid gap-1.5" style="grid-template-columns: repeat(${Math.min(6, totalGlasses)}, minmax(0, 1fr));">
          ${Array.from({ length: totalGlasses }, (_, i) => {
            const idx = i + 1;
            const isFilled = idx <= filledGlasses;
            return `
              <button type="button" onclick="toggleWaterGlass(${idx}); openSectionInfoModal('water');" title="${idx * 250} ml"
                class="h-8 rounded-xl border flex items-center justify-center text-xs transition ${
                  isFilled
                    ? (reached ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' : 'bg-sky-500/25 border-sky-400/55 text-sky-200')
                    : 'bg-zinc-900 hover:bg-zinc-800 border-border text-zinc-600'
                }">
                <span class="${isFilled ? 'opacity-100' : 'opacity-35'}">💧</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
      <button type="button" onclick="openWaterGoalModal()" class="w-full py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-sky-300 text-xs font-semibold transition">
        🎯 Tagesziel anpassen (${formatLitersDe(goalMl)} L)
      </button>
    `;
  } else if (key === 'calHistory') {
    title = 'Kalorien- & Makro-Verlauf';
    subtitle = 'Legende & Bedienung des Diagramms';
    bodyHtml = `
      <div class="bg-zinc-900/80 border border-border rounded-2xl p-3.5 space-y-2 text-xs">
        <div class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-sm bg-sky-400 shrink-0"></span><span class="text-zinc-200"><strong>Protein</strong> (4 kcal/g)</span></div>
        <div class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-sm bg-amber-400 shrink-0"></span><span class="text-zinc-200"><strong>Kohlenhydrate</strong> (4 kcal/g)</span></div>
        <div class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-sm bg-rose-400 shrink-0"></span><span class="text-zinc-200"><strong>Fett</strong> (9 kcal/g)</span></div>
        <div class="flex items-center gap-2 pt-1 border-t border-zinc-800"><span class="w-4 border-t-2 border-dashed border-emerald-400 shrink-0"></span><span class="text-emerald-300"><strong>Tagesverbrauch</strong> (Grundumsatz + Sport)</span></div>
      </div>
      <p class="text-[11px] text-zinc-400 leading-relaxed">
        Streiche mit dem Finger über die Balken, um jeden einzelnen Tag im Detail zu prüfen. Grüne Punkte auf der Linie markieren Tage mit aktivem Sport-Bonus.
      </p>
    `;
  } else if (key === 'quickHabits') {
    title = 'Schnell-Check';
    subtitle = 'Deine täglichen Habits direkt auf der Startseite';
    bodyHtml = `
      <div class="bg-zinc-900/80 border border-border rounded-2xl p-3.5 space-y-2 text-xs text-zinc-300">
        <div><span class="text-emerald-400 font-bold">✓ / Grün:</span> Routine erledigt</div>
        <div><span class="text-rose-400 font-bold">✕ / Rot:</span> Routine nicht erledigt</div>
        <div><span class="text-emerald-400 font-bold">✕ / Grün</span> <span class="text-zinc-400">bei Verzicht-Habits (Alkohol, Nikotin …):</span> nicht konsumiert</div>
        <div><span class="text-rose-400 font-bold">✓ / Rot</span> <span class="text-zinc-400">bei Verzicht-Habits:</span> konsumiert</div>
        <div><span class="text-zinc-400 font-bold">· / Grau:</span> Für diesen Tag noch offen</div>
      </div>
      <p class="text-[11px] text-zinc-400 leading-relaxed">
        Jedes Antippen schaltet den Status für das aktuell gewählte Datum weiter. Über <strong>⚙️ Anpassen</strong> legst du fest, welche Habits hier erscheinen.
      </p>
    `;
  } else if (key === 'body') {
    const sortedW = [...(state.weightHistory || [])].sort((a, b) => a.date.localeCompare(b.date));
    title = 'Gewicht & Körperwerte';
    subtitle = `${sortedW.length} Messungen gespeichert${sortedW.length > 1 ? ` · ab ${sortedW[0].date.split("-").reverse().join(".")}` : ''}`;
    bodyHtml = `
      <div class="bg-zinc-900/80 border border-border rounded-2xl p-3.5 space-y-2 text-xs text-zinc-300">
        <div><strong>FitDays CSV:</strong> Importiert automatisch Gewicht, Körperfett, Muskelmasse &amp; Bio-Alter aus deiner Smartwaage.</div>
        <div><strong>30T-Pflege:</strong> Schnelle Tabellen-Bearbeitung der letzten 30 Tage.</div>
        <div><strong>Kalorien-Kopplung:</strong> Dein jeweils aktuelles Gewicht fließt automatisch in die dynamische Tagesbedarfs-Formel ein.</div>
      </div>
    `;
  } else if (key === 'snacks') {
    title = '🍫 Schnellerfassung';
    subtitle = 'Favoriten für zwischendurch';
    bodyHtml = `
      <p class="text-xs text-zinc-300 leading-relaxed">
        Hier gespeicherte Snacks werden noch <strong>nicht</strong> automatisch gezählt. Tippe auf das grüne <strong>+</strong> neben einem Snack, sobald du ihn gegessen hast – er landet dann sofort in deiner Tagesbilanz.
      </p>
      <p class="text-[11px] text-zinc-400 leading-relaxed">
        Über <strong>📷 Barcode</strong> oder die Suche kannst du neue Produkte hinzufügen und die Standard-Portion in Gramm jederzeit anpassen.
      </p>
    `;
  } else if (key === 'recipes') {
    title = 'Meine Rezepte';
    subtitle = 'Detailseite, Skalierung & KI-Assistent';
    bodyHtml = `
      <div class="bg-zinc-900/80 border border-border rounded-2xl p-3.5 space-y-2 text-xs text-zinc-300">
        <div><strong>Tippe ein Rezept an:</strong> Öffnet die Detailseite mit Fotos, Zutaten, Zubereitung, Portions-Skalierer (0,5×–4×) und <strong>KI-Sprachassistent</strong>.</div>
        <div><strong>Schnell-Log (+):</strong> Übernimmt 1 Portion direkt in deine Tagesbilanz.</div>
        <div><strong>Diktieren:</strong> Sprich ein komplettes neues Rezept frei ein.</div>
      </div>
    `;
  } else if (key === 'habitsHeatmap') {
    title = '30-Tage-Heatmap';
    subtitle = 'Farb-Legende & Bedienung';
    bodyHtml = `
      <div class="bg-zinc-900/80 border border-border rounded-2xl p-3.5 space-y-2 text-xs">
        <div class="flex items-center gap-2 text-emerald-300"><span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span><span><strong>Grün:</strong> Erledigt / Clean / Sport absolviert</span></div>
        <div class="flex items-center gap-2 text-rose-300"><span class="w-2.5 h-2.5 rounded-full bg-rose-500"></span><span><strong>Rot:</strong> Ausgelassen / Konsumiert</span></div>
        <div class="flex items-center gap-2 text-amber-300"><span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span><span><strong>Gelb (?):</strong> Noch nicht erfasst</span></div>
      </div>
      <p class="text-[11px] text-zinc-400 leading-relaxed">
        Tippe direkt auf ein beliebiges Datum in den letzten 30 Tagen, um den Status zwischen Grün, Rot und Gelb umzuschalten.
      </p>
    `;
  } else if (key === 'habitsInsights') {
    title = 'Habit-Korrelations-Insights';
    subtitle = 'Automatische 30-Tage-Auswertung';
    bodyHtml = `
      <p class="text-xs text-zinc-300 leading-relaxed">
        Die Insights vergleichen live deine letzten 30 Tage aus Training, Makros, Körperwerten, Routinen und Verzicht-Habits, um wiederkehrende Muster sichtbar zu machen.
      </p>
    `;
  } else if (key === 'sportStart') {
    title = 'Training starten';
    subtitle = 'Vorlagen, Diktieren & CSV-Import';
    bodyHtml = `
      <div class="bg-zinc-900/80 border border-border rounded-2xl p-3.5 space-y-2 text-xs text-zinc-300">
        <div><strong>Vorlagen:</strong> Startet eine bisherige Einheit direkt mit deinen letzten Gewichten &amp; Wiederholungen vorbefüllt.</div>
        <div><strong>Diktieren:</strong> Sprich dein Workout frei ein – die KI erkennt Übungen, Gewichte und Sätze.</div>
        <div><strong>Supersatz-Pausentimer:</strong> Im Training startet nach 2 Übungen automatisch deine 3:30-Min.-Standardpause (jederzeit auf Einzel-Modus umschaltbar).</div>
      </div>
    `;
  } else if (key === 'sportKpi') {
    title = 'Aktuelle Leistungen';
    subtitle = 'Deine angepinnten ★ Favoriten';
    bodyHtml = `
      <p class="text-xs text-zinc-300 leading-relaxed">
        Hier siehst du auf einen Blick die letzte Leistung und Bestmarke (🏆 PR) deiner angepinnten Favoriten-Übungen. Tippe auf eine Kachel für die Übungs-Detailseite oder passe deine Auswahl über <strong>⚙ Auswahl</strong> bzw. <strong>★ Favorit</strong> an.
      </p>
    `;
  } else if (key === 'sportExercises') {
    title = 'Meine Übungen';
    subtitle = 'Übungs-Detailseiten & Bibliothek';
    bodyHtml = `
      <p class="text-xs text-zinc-300 leading-relaxed">
        Jede Übung hat eine eigene Detailseite mit anatomischem Muskelfokus (Haupt- &amp; Hilfsmuskeln), Fortschrittskurve, Technik-Notizen und eigenen Fotos.
      </p>
    `;
  } else if (key === 'sportMuscle') {
    title = 'Muskel-Fokus';
    subtitle = 'Intensitäts-Farbskala nach Satzvolumen';
    bodyHtml = `
      <div class="bg-zinc-900/80 border border-border rounded-2xl p-3.5 space-y-2 text-xs">
        <div class="flex items-center gap-2 text-sky-300"><span class="w-2.5 h-2.5 rounded-full bg-sky-600"></span><span><strong>Hauptfokus (kräftig blau):</strong> Meiste Sätze im gewählten Zeitraum</span></div>
        <div class="flex items-center gap-2 text-sky-300"><span class="w-2.5 h-2.5 rounded-full bg-sky-400"></span><span><strong>Mittel (blau):</strong> Mittlere Belastung</span></div>
        <div class="flex items-center gap-2 text-sky-200"><span class="w-2.5 h-2.5 rounded-full bg-sky-200/80"></span><span><strong>Wenig (hellblau):</strong> Geringe / ergänzende Belastung</span></div>
      </div>
      <p class="text-[11px] text-zinc-400 leading-relaxed">
        Die Blautöne zeigen immer die relative <strong>Intensität (Satzanzahl)</strong> – keine festen Farben pro Muskelgruppe. Mit <strong>‹ / ›</strong> blätterst du direkt durch deine Einheiten.
      </p>
    `;
  } else if (key === 'sportProgress') {
    title = 'Fortschritt & Bestleistungen';
    subtitle = 'Kraft (Max kg, Volumen, 1RM) & Laufen (Pace, Bestzeiten)';
    bodyHtml = `
      <div class="bg-zinc-900/80 border border-border rounded-2xl p-3.5 space-y-2 text-xs text-zinc-300">
        <div><strong>Max kg:</strong> Höchstes bewegtes Gewicht pro Trainingstag.</div>
        <div><strong>Volumen:</strong> Summe aus Gewicht × Wiederholungen über alle Sätze.</div>
        <div><strong>1RM:</strong> Geschätztes Maximalgewicht für 1 Wiederholung (Epley-Formel).</div>
        <div><strong>Laufen &amp; Bestzeiten:</strong> Pace-Verlauf (weiter oben = schneller), Monats-/Wochen-km sowie All-Time-Bestzeiten für 5 km, 10 km und längsten Lauf.</div>
      </div>
      <p class="text-[11px] text-zinc-400 leading-relaxed">
        Streiche mit dem Finger über den Graphen, um einzelne Trainingstage genau abzulesen. Tippe auf eine Bestzeit, um den Lauf direkt zu öffnen.
      </p>
    `;
  }

  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${title}</h3>
          ${subtitle ? `<p class="text-[11px] text-zinc-400 mt-0.5">${subtitle}</p>` : ''}
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${bodyHtml}
      <button type="button" onclick="closeModal()" class="w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
        Schließen
      </button>
    </div>
  `);
}

function getWaterGoalMl() {
  return Math.max(500, Math.round(Number(state.waterGoalMl) || 2500));
}

function getDayWaterMl(dateStr = state.selectedDate) {
  const log = state.logs && state.logs[dateStr];
  return Math.max(0, Math.round(Number(log?.waterMl) || 0));
}

function formatLitersDe(ml) {
  const liters = (Math.max(0, Number(ml) || 0)) / 1000;
  return liters.toFixed(2).replace(/0$/, '').replace(/\.0$/, '').replace('.', ',');
}

function addWaterMl(deltaMl, dateStr = state.selectedDate) {
  const log = ensureDayLog(dateStr);
  const prev = Math.max(0, Math.round(Number(log.waterMl) || 0));
  const next = Math.max(0, Math.min(10000, prev + Math.round(Number(deltaMl) || 0)));
  if (next === prev) return;
  const goal = getWaterGoalMl();
  log.waterMl = next;
  saveState();
  render();
  if (prev < goal && next >= goal) {
    showToast(`💧 Wasserziel erreicht (${formatLitersDe(next)} L)!`);
  }
}

function toggleWaterGlass(glassIndex, dateStr = state.selectedDate) {
  const log = ensureDayLog(dateStr);
  const cur = Math.max(0, Math.round(Number(log.waterMl) || 0));
  const targetMl = Math.max(0, Math.round(Number(glassIndex) || 1) * 250);
  const next = cur >= targetMl && cur < targetMl + 250 ? Math.max(0, targetMl - 250) : targetMl;
  const goal = getWaterGoalMl();
  log.waterMl = next;
  saveState();
  render();
  if (cur < goal && next >= goal) {
    showToast(`💧 Wasserziel erreicht (${formatLitersDe(next)} L)!`);
  }
}

function setWaterGoalMl(goalMl) {
  const clean = Math.max(500, Math.min(8000, Math.round(Number(goalMl) || 2500)));
  state.waterGoalMl = clean;
  saveState();
  closeModal();
  render();
  showToast(`💧 Tagesziel auf ${formatLitersDe(clean)} L gesetzt`);
}

function openWaterGoalModal() {
  const cur = getWaterGoalMl();
  const presets = [1500, 2000, 2500, 3000, 3500, 4000];
  openModal(`
    <form onsubmit="event.preventDefault(); setWaterGoalMl(document.getElementById('water-goal-input').value);" class="space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-base font-semibold text-white">💧 Wasser-Tagesziel</h3>
          <p class="text-[11px] text-zinc-400">Wähle dein tägliches Flüssigkeitsziel</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="grid grid-cols-3 gap-2">
        ${presets.map(ml => `
          <button type="button" onclick="setWaterGoalMl(${ml})"
            class="py-2 rounded-xl text-xs font-semibold border transition ${
              cur === ml
                ? 'bg-sky-500/20 border-sky-500/55 text-sky-300'
                : 'bg-zinc-900 hover:bg-zinc-800 border-border text-zinc-300'
            }">
            ${formatLitersDe(ml)} L
          </button>
        `).join('')}
      </div>
      <div class="flex items-center gap-2 bg-zinc-900 border border-zinc-700 focus-within:border-sky-500 rounded-2xl px-3.5 py-2.5">
        <input id="water-goal-input" type="number" inputmode="numeric" step="100" min="500" max="8000" value="${cur}"
          class="w-full bg-transparent text-base font-bold text-white text-center focus:outline-none" />
        <span class="text-xs font-semibold text-zinc-400 shrink-0">ml</span>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-zinc-950 font-semibold text-xs transition">
        ✓ Ziel speichern
      </button>
    </form>
  `);
}

function renderWaterWidgetHtml(log) {
  const waterMl = Math.max(0, Math.round(Number(log?.waterMl) || 0));
  const goalMl = getWaterGoalMl();
  const pct = Math.min(100, Math.round((waterMl / goalMl) * 100));
  const reached = waterMl >= goalMl;

  return `
    <section id="sec-dash-water" class="bg-card border ${reached ? 'border-emerald-500/35' : 'border-border'} rounded-3xl p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div>
          <div class="flex items-center gap-1.5">
            <h2 class="text-xs uppercase tracking-wider text-zinc-400 font-semibold inline-flex items-center gap-1.5">${uiIcon('droplet', 'w-3.5 h-3.5 text-sky-400 shrink-0')}<span>Wasser</span></h2>
            ${renderInfoBtn("openSectionInfoModal('water')", 'Wasser-Details & Gläser anzeigen')}
            <span class="px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
              reached
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
            }">${reached ? '✓ Ziel erreicht' : `${pct} %`}</span>
          </div>
          <div class="mt-1 flex items-baseline gap-1.5">
            <span class="text-xl font-bold ${reached ? 'text-emerald-400' : 'text-sky-400'}">${formatLitersDe(waterMl)} L</span>
            <span class="text-xs text-zinc-400">/ ${formatLitersDe(goalMl)} L</span>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          ${waterMl > 0 ? `
            <button type="button" onclick="addWaterMl(-250)" title="250 ml abziehen" aria-label="250 ml abziehen"
              class="px-2 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 hover:text-zinc-200 text-[11px] font-semibold transition">
              −250
            </button>
          ` : ''}
          <button type="button" onclick="openWaterGoalModal()" title="Wasserziel anpassen"
            class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 hover:text-white text-[11px] font-medium transition">
            Ziel
          </button>
        </div>
      </div>

      <div class="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
        <div class="h-full rounded-full transition-all duration-300 ${
          reached ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : 'bg-gradient-to-r from-sky-500 to-cyan-400'
        }" style="width:${pct}%"></div>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <button type="button" onclick="addWaterMl(250)"
          class="py-2 px-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 font-semibold text-xs transition">
          +250 ml
        </button>
        <button type="button" onclick="addWaterMl(500)"
          class="py-2 px-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/45 text-sky-200 font-semibold text-xs transition">
          +500 ml
        </button>
        <button type="button" onclick="addWaterMl(750)"
          class="py-2 px-2.5 rounded-xl bg-zinc-900 hover:bg-sky-500/20 border border-border hover:border-sky-500/40 text-zinc-200 hover:text-sky-200 font-semibold text-xs transition">
          +750 ml
        </button>
      </div>
    </section>
  `;
}

function renderDashboard() {
  const log = ensureDayLog(state.selectedDate);
  const totals = log.entries.reduce((a, e) => {
    a.kcal += e.kcal;
    a.p += e.p;
    a.c += e.c;
    a.f += e.f;
    return a;
  }, { kcal: 0, p: 0, c: 0, f: 0 });

  const dynTarget = getDynamicCalorieTarget(state.selectedDate);
  const effectiveCalorieGoal = dynTarget.total;
  const kcalPct = Math.min(100, Math.round((totals.kcal / effectiveCalorieGoal) * 100));

  const sortedW = [...state.weightHistory].sort((a, b) => a.date.localeCompare(b.date));
  const latestW = sortedW[sortedW.length - 1] || { weight: 74.0, bodyFat: null, muscle: null, bioAge: null, date: getTodayStr() };
  const prevW = sortedW.length > 1 ? sortedW[sortedW.length - 2] : latestW;
  const deltaW = Math.round((latestW.weight - prevW.weight) * 10) / 10;

  if (!['overview', 'bilanz', 'koerper'].includes(dashboardSection)) {
    dashboardSection = 'overview';
  }

  // Detailansichten bekommen einen Rückweg zur Kachel-Übersicht
  const detailTitle = dashboardSection === 'koerper' ? 'Gewicht & Körperwerte' : 'Tagesbilanz';
  const dashSwitcherHtml = `
    <div class="flex items-center gap-2">
      <button type="button" onclick="openDashboardHome()" aria-label="Zurück zur Übersicht"
        class="px-3 py-2 rounded-xl bg-card hover:bg-cardHover border border-border text-xs font-semibold text-zinc-200 transition flex items-center gap-1.5">
        <span aria-hidden="true">‹</span><span>Übersicht</span>
      </button>
      <h1 class="text-sm font-semibold text-white truncate">${escapeHtmlAttr(detailTitle)}</h1>
    </div>
  `;

  const isViewingToday = state.selectedDate === getTodayStr();
  const dateSelectorHtml = `
    <div class="flex items-center justify-between bg-card border border-border rounded-2xl px-1.5 py-1.5">
      <button onclick="changeSelectedDate(-1)" aria-label="Vorheriger Tag" class="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl bg-zinc-800 hover:bg-zinc-700 text-base text-zinc-200">←</button>
      <div class="text-center flex items-center gap-2">
        <div>
          <div class="text-sm font-semibold text-white">${formatDisplayDate(state.selectedDate)}</div>
          <div class="text-[11px] text-zinc-400">${(() => {
            const [y, m, d] = state.selectedDate.split('-').map(Number);
            const wd = (appLang === 'es' ? ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] : ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'])[new Date(y, m - 1, d).getDay()];
            return `${wd}, ${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
          })()}</div>
        </div>
        ${!isViewingToday ? `
          <button type="button" onclick="jumpToDashboardDate(getTodayStr())"
            class="px-2 py-0.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[10px] font-semibold transition">
            Heute
          </button>
        ` : ''}
      </div>
      <button onclick="changeSelectedDate(1)" aria-label="Nächster Tag" class="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl bg-zinc-800 hover:bg-zinc-700 text-base text-zinc-200">→</button>
    </div>
  `;

  const renderMiniRoutineBtn = (key, icon, label) => {
    const val = getRoutineValue(log, key, state.selectedDate);
    const cls = val === true
      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
      : (val === false
        ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
        : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800');
    const sym = val === true ? '✓' : (val === false ? '✕' : '·');
    return `
      <button onclick="toggleRoutine('${key}')"
        class="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition inline-flex items-center gap-1.5 ${cls}">
        <span>${icon}</span><span>${label}</span><span class="font-bold ml-0.5">${sym}</span>
      </button>
    `;
  };

  const habitCfg = getHabitConfig();
  const quickBtns = [];
  if (habitCfg.categories.routine !== false) {
    const routineOrder = [
      { id: 'sertraline', icon: '💊', label: 'Sertralin' },
      { id: 'creatine', icon: '💊', label: 'Kreatin' },
      { id: 'skincare', icon: '🧴', label: 'Skincare' }
    ];
    routineOrder.forEach(r => {
      if (habitCfg.routineItems[r.id] !== false) {
        quickBtns.push(renderMiniRoutineBtn(r.id, r.icon, r.label));
      }
    });
  }

  if (habitCfg.categories.alcohol !== false) {
    const alcStatus = normalizeHabitStatus(log.badHabits?.alcohol);
    const alcCls = alcStatus === 'clean'
      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
      : (alcStatus === 'consumed'
        ? 'bg-rose-500/25 border-rose-500/55 text-rose-300'
        : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800');
    const alcSym = alcStatus === 'clean' ? '✕' : (alcStatus === 'consumed' ? '✓' : '·');
    quickBtns.push(`
      <button onclick="cycleBadHabitDay('alcohol', '${state.selectedDate}')"
        class="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition inline-flex items-center gap-1.5 ${alcCls}">
        <span>🍷</span><span>Alkohol</span><span class="font-bold ml-0.5">${alcSym}</span>
      </button>
    `);
  }

  if (habitCfg.categories.nicotine !== false) {
    const nicStatus = getCombinedNicotineStatus(log);
    const nicCls = nicStatus === 'clean'
      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
      : (nicStatus === 'consumed'
        ? 'bg-rose-500/25 border-rose-500/55 text-rose-300'
        : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800');
    const nicSym = nicStatus === 'clean' ? '✕' : (nicStatus === 'consumed' ? '✓' : '·');
    quickBtns.push(`
      <button onclick="cycleCombinedNicotineDay('${state.selectedDate}')"
        class="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition inline-flex items-center gap-1.5 ${nicCls}">
        <span>💨</span><span>Nikotin</span><span class="font-bold ml-0.5">${nicSym}</span>
      </button>
    `);
  }

  getCustomHabits(true).forEach(h => {
    if (h.showInQuickCheck === false) return;
    const val = getCustomHabitValue(log, h, state.selectedDate);
    let cls = 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800';
    let sym = '·';
    if (h.type === 'avoid') {
      if (val === 'clean') { cls = 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'; sym = '✕'; }
      else if (val === 'consumed') { cls = 'bg-rose-500/25 border-rose-500/55 text-rose-300'; sym = '✓'; }
    } else {
      if (val === true) { cls = 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'; sym = '✓'; }
      else if (val === false) { cls = 'bg-rose-500/20 border-rose-500/50 text-rose-300'; sym = '✕'; }
    }
    quickBtns.push(`
      <button onclick="cycleCustomHabitDay('${h.id}', '${state.selectedDate}')"
        class="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition inline-flex items-center gap-1.5 ${cls}">
        <span>${escapeHtmlAttr(h.icon)}</span><span>${escapeHtmlAttr(h.name)}</span><span class="font-bold ml-0.5">${sym}</span>
      </button>
    `);
  });

  const quickHabitsHtml = (isTabEnabled('habits') && quickBtns.length > 0) ? `
    <section id="sec-dash-habits" class="bg-card border border-border rounded-2xl px-3.5 py-3 space-y-2.5">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-1.5">
          <span class="text-xs uppercase tracking-wider text-zinc-400 font-semibold">Schnell-Check</span>
          ${renderInfoBtn("openSectionInfoModal('quickHabits')", 'Info zum Schnell-Check')}
        </div>
        <div class="flex items-center gap-2.5">
          <button onclick="openHabitCustomizerModal()" class="text-[11px] text-zinc-400 hover:text-zinc-200 font-medium">Anpassen</button>
          <button onclick="switchTab('habits')" class="text-[11px] text-emerald-400 hover:text-emerald-300 font-medium">Details →</button>
        </div>
      </div>
      <div class="flex flex-wrap gap-1.5">
        ${quickBtns.join('')}
      </div>
    </section>
  ` : '';

  const eatenKcal = Math.round(totals.kcal);
  const kcalDiff = eatenKcal - effectiveCalorieGoal;
  const isOverKcal = kcalDiff > 0;
  const rawKcalPct = effectiveCalorieGoal > 0 ? Math.round((eatenKcal / effectiveCalorieGoal) * 100) : 0;
  // Skala mit sichtbarer Bedarf-Grenze (bei 85% im Normalbereich, skaliert dynamisch bei starkem Überschuss)
  const barScaleMax = Math.max(effectiveCalorieGoal / 0.85, eatenKcal, 1);
  const goalMarkerPct = Math.max(30, Math.min(85, Math.round((effectiveCalorieGoal / barScaleMax) * 100)));
  const totalFillPct = Math.min(100, Math.round((eatenKcal / barScaleMax) * 100));
  const normalFillPct = isOverKcal ? goalMarkerPct : totalFillPct;
  const overFillPct = isOverKcal ? Math.max(2, totalFillPct - goalMarkerPct) : 0;
  const kcalStatusBadge = isOverKcal
    ? `<button type="button" onclick="openRestbudgetMatcherModal()" title="Restbudget-Status & leichte Protein-Tipps anzeigen" class="px-2 py-0.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-400 text-[11px] font-semibold transition">+${kcalDiff.toLocaleString('de-DE')} kcal drüber</button>`
    : (kcalDiff === 0
      ? `<button type="button" onclick="openRestbudgetMatcherModal()" title="Tagesbudget-Details anzeigen" class="px-2 py-0.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-400 text-[11px] font-semibold transition">✓ Bedarf erreicht</button>`
      : `<button type="button" onclick="openRestbudgetMatcherModal()" title="Passende Rezepte & Snacks fürs Restbudget anzeigen" class="px-2 py-0.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/35 text-emerald-400 text-[11px] font-semibold inline-flex items-center gap-1 transition"><span>${Math.abs(kcalDiff).toLocaleString('de-DE')} kcal übrig</span><span class="opacity-75 text-[10px]">›</span></button>`);

  const pBarPct = Math.min(100, Math.round((totals.p / Math.max(1, state.proteinGoal || 150)) * 100));
  const cBarPct = Math.min(100, Math.round((totals.c / Math.max(1, state.carbsGoal || 250)) * 100));
  const fBarPct = Math.min(100, Math.round((totals.f / Math.max(1, state.fatGoal || 70)) * 100));

  const bilanzSectionHtml = `
    <!-- Calories & Macros Card -->
    <section id="sec-dash-bilanz" class="bg-card border ${isOverKcal ? 'border-rose-500/40' : 'border-border'} rounded-3xl p-4 space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            <h2 class="text-xs uppercase tracking-wider text-zinc-400 font-semibold">Tagesbilanz</h2>
            ${renderInfoBtn('openCalorieInfoModal()', 'Berechnung des Tagesbedarfs anzeigen')}
            ${kcalStatusBadge}
          </div>
          <div class="mt-1.5 flex items-baseline gap-2">
            <span class="text-2xl font-bold ${isOverKcal ? 'text-rose-400' : 'text-white'}">${eatenKcal.toLocaleString('de-DE')}</span>
            <span class="text-xs text-zinc-400">/ ${effectiveCalorieGoal.toLocaleString('de-DE')} kcal Bedarf</span>
          </div>
          ${typeof invRenderDayCostChip === 'function' ? invRenderDayCostChip(state.selectedDate) : ''}
        </div>
        <div class="flex gap-1.5 shrink-0">
          <button type="button" onclick="openGoalModal()" title="Profil & Tagesziele anpassen" aria-label="Profil und Ziele anpassen"
            class="w-8 h-8 flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 hover:text-white transition">
            ${uiIcon('sliders', 'w-3.5 h-3.5')}
          </button>
          <button onclick="openQuickLogModal()" class="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
            + Mahlzeit
          </button>
        </div>
      </div>

      <!-- Fortschrittsbalken mit sichtbarer Bedarf-Grenze & Überschuss-Zone -->
      <div class="space-y-1.5">
        <div class="relative h-3.5 flex items-center">
          <div class="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden flex">
            <div class="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300" style="width:${normalFillPct}%"></div>
            ${isOverKcal ? `<div class="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-300" style="width:${overFillPct}%"></div>` : ''}
          </div>
          <!-- Markierung der exakten Bedarf-Grenze -->
          <div class="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-zinc-200 dark:bg-white rounded-full shadow-[0_0_6px_rgba(255,255,255,0.65)]"
            style="left:${goalMarkerPct}%" title="Tagesbedarf: ${effectiveCalorieGoal} kcal"></div>
        </div>
        <div class="flex items-center justify-between text-[11px]">
          <span class="${isOverKcal ? 'text-rose-400 font-semibold' : 'text-zinc-400'}">
            ${rawKcalPct} % ${isOverKcal ? 'vom Bedarf (überschritten)' : 'vom Bedarf'}
          </span>
          <span class="text-zinc-400">
            Grenze: <strong class="text-zinc-200">${effectiveCalorieGoal.toLocaleString('de-DE')} kcal</strong>
          </span>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-2.5 pt-1">
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-2.5 space-y-1.5">
          <div class="text-[11px] text-zinc-400">Protein</div>
          <div class="text-sm font-semibold text-sky-400">${Math.round(totals.p)}g <span class="text-[11px] text-zinc-500">/ ${state.proteinGoal}g</span></div>
          <div class="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
            <div class="h-full rounded-full ${totals.p >= state.proteinGoal ? 'bg-emerald-400' : 'bg-sky-400'}" style="width:${pBarPct}%"></div>
          </div>
        </div>
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-2.5 space-y-1.5">
          <div class="text-[11px] text-zinc-400">Carbs</div>
          <div class="text-sm font-semibold text-amber-400">${Math.round(totals.c)}g <span class="text-[11px] text-zinc-500">/ ${state.carbsGoal}g</span></div>
          <div class="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
            <div class="h-full rounded-full ${totals.c > state.carbsGoal ? 'bg-rose-400' : 'bg-amber-400'}" style="width:${cBarPct}%"></div>
          </div>
        </div>
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-2.5 space-y-1.5">
          <div class="text-[11px] text-zinc-400">Fett</div>
          <div class="text-sm font-semibold text-rose-400">${Math.round(totals.f)}g <span class="text-[11px] text-zinc-500">/ ${state.fatGoal}g</span></div>
          <div class="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
            <div class="h-full rounded-full ${totals.f > state.fatGoal ? 'bg-rose-500' : 'bg-rose-400/80'}" style="width:${fBarPct}%"></div>
          </div>
        </div>
      </div>

      ${log.entries.length > 0 ? `
        <div class="space-y-1.5 pt-1 border-t border-border">
          ${log.entries.map(e => {
            const entRes = resolveDayEntryEntity(e);
            const isRec = entRes.kind === 'recipe';
            const isDirectItem = !!dayEntryDirectKey(e);
            return `
            <div class="flex items-center justify-between text-xs py-1.5 px-2 rounded-xl bg-zinc-900/50 hover:bg-zinc-900/85 border border-transparent hover:border-border transition">
              <button type="button" onclick="openDayEntryEntity('${e.id}')" title="${isDirectItem ? 'Artikel-Stammsatz öffnen' : isRec ? 'Rezept-Detailseite öffnen' : 'Mahlzeit-Details anzeigen'}"
                class="flex-1 min-w-0 pr-2 text-left group flex items-center justify-between gap-2">
                <div class="min-w-0 truncate">
                  <span class="font-medium text-zinc-200 group-hover:text-emerald-300 transition">${escapeHtmlAttr(e.name)}</span>
                  <span class="text-zinc-500 ml-2">${e.kcal} kcal · P ${e.p}g</span>
                </div>
                <span class="text-zinc-500 group-hover:text-emerald-400 text-xs shrink-0 transition">›</span>
              </button>
              <div class="flex items-center gap-1 shrink-0">
                ${typeof invRenderRowOutsideBtn === 'function' ? invRenderRowOutsideBtn(e) : ''}
                <button type="button" onclick="duplicateDayEntry('${e.id}')" title="Noch einmal loggen" aria-label="Noch einmal loggen"
                  class="w-7 h-7 flex items-center justify-center rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-400 text-xs font-bold transition">+</button>
                <button type="button" onclick="deleteDayEntry('${e.id}')" title="Eintrag löschen" aria-label="Eintrag löschen"
                  class="w-7 h-7 flex items-center justify-center rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition">✕</button>
              </div>
            </div>
          `;
          }).join('')}
        </div>
      ` : `<p class="text-xs text-zinc-500">Noch keine Mahlzeiten für ${formatDisplayDate(state.selectedDate)} eingetragen.</p>`}
    </section>

    ${isTileEnabled('water') ? renderWaterWidgetHtml(log) : ''}

    ${renderCalorieMacroHistoryCard()}

    ${renderWeeklyRecapCard()}

    ${renderAdaptiveTdeeCard()}
  `;

  const koerperSectionHtml = `
    <!-- Gewicht & Körperwerte -->
    <section id="sec-dash-body" class="bg-card border border-border rounded-3xl p-4 space-y-3">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-1.5">
          <h2 class="text-sm font-semibold text-white">Gewicht &amp; Körperwerte</h2>
          ${renderInfoBtn("openSectionInfoModal('body')", 'Info zu Gewicht & FitDays Import')}
        </div>
        <div class="flex gap-1.5">
          <label class="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 cursor-pointer">
            FitDays CSV
            <input type="file" accept=".csv,.xls,.xlsx" onchange="importFitdaysCsv(event)" class="hidden" />
          </label>
          <button onclick="openFitdaysDriveModal()" title="FitDays-Datei aus Google Drive importieren" class="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 border border-border">☁ Drive</button>
          <button onclick="openBulkWeightModal()" class="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 border border-border">
            30T-Pflege
          </button>
          <button onclick="openWeightModal()" class="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-medium">
            + Gewicht
          </button>
        </div>
      </div>
      ${typeof saRenderImportHint === 'function' ? saRenderImportHint('FitDays') : ''}

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-3">
          <div class="text-[11px] text-zinc-400">Aktuelles Gewicht</div>
          <div class="text-lg font-bold text-white mt-0.5">${latestW.weight.toFixed(1)} kg</div>
          <div class="text-[11px] ${deltaW <= 0 ? 'text-emerald-400' : 'text-amber-400'}">
            ${deltaW > 0 ? '+' : ''}${deltaW.toFixed(1)} kg Trend
          </div>
        </div>
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-3">
          <div class="text-[11px] text-zinc-400">Körperfett</div>
          <div class="text-lg font-bold text-zinc-100 mt-0.5">${latestW.bodyFat ? latestW.bodyFat.toFixed(1) + '%' : '—'}</div>
          <div class="text-[11px] text-zinc-500">Smartwaage</div>
        </div>
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-3">
          <div class="text-[11px] text-zinc-400">Muskelmasse</div>
          <div class="text-lg font-bold text-zinc-100 mt-0.5">${latestW.muscle ? latestW.muscle.toFixed(1) + ' kg' : '—'}</div>
          <div class="text-[11px] text-zinc-500">Stand ${latestW.date.slice(5).split("-").reverse().join(".")}.</div>
        </div>
        <div class="bg-zinc-900/80 border border-border rounded-2xl p-3">
          <div class="text-[11px] text-zinc-400">Bio-Alter</div>
          <div class="text-lg font-bold text-emerald-400 mt-0.5">${latestW.bioAge ? latestW.bioAge + ' J.' : '—'}</div>
          <div class="text-[11px] text-zinc-500">Stoffwechsel</div>
        </div>
      </div>

      <div id="sec-dash-body-chart">${renderWeightCalorieChart()}</div>
    </section>
  `;

  if (dashboardSection === 'koerper') {
    return `${dashSwitcherHtml}${koerperSectionHtml}${typeof sfRenderRecordsCard === 'function' ? sfRenderRecordsCard() : ''}`;
  }
  if (dashboardSection === 'bilanz') {
    return `${dashSwitcherHtml}${dateSelectorHtml}${bilanzSectionHtml}`;
  }

  // ---- Kachel-Übersicht: nur aktive Module/Tracker ----
  const waterMl = Math.max(0, Math.round(Number(log.waterMl) || 0));
  const waterGoalMl = getWaterGoalMl();
  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, waterGoalMl)) * 100));
  const tileBase = 'text-left bg-card hover:bg-cardHover border border-border rounded-3xl p-3.5 space-y-2 cursor-pointer active:scale-[0.98] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60';
  const tileHead = (icon, label) => `
    <div class="flex items-center justify-between gap-1.5">
      <span class="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-zinc-400 font-semibold min-w-0">${icon}<span class="truncate">${label}</span></span>
      <span class="text-zinc-500 text-sm shrink-0" aria-hidden="true">›</span>
    </div>`;
  const miniBar = (pct, cls) => `<div class="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden"><div class="h-full rounded-full ${cls}" style="width:${pct}%"></div></div>`;
  const tile = (onclick, span, label, inner) =>
    `<div role="button" tabindex="0" onclick="${onclick}" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click();}" aria-label="${escapeHtmlAttr(label)}" class="${tileBase}${span ? ' col-span-2' : ''}">${inner}</div>`;

  const tiles = [];
  if (isTileEnabled('calories')) {
    tiles.push({ span: true, html: tile("openDashboardSection('bilanz')", true, 'Tagesbilanz öffnen', `
      ${tileHead(uiIcon('flame', 'w-3.5 h-3.5 text-emerald-400 shrink-0'), 'Tagesbilanz')}
      <div class="flex items-baseline gap-2">
        <span class="text-2xl font-bold ${isOverKcal ? 'text-rose-400' : 'text-white'}">${eatenKcal.toLocaleString('de-DE')}</span>
        <span class="text-xs text-zinc-400">/ ${effectiveCalorieGoal.toLocaleString('de-DE')} kcal</span>
        <span class="ml-auto text-[11px] font-semibold ${isOverKcal ? 'text-rose-400' : 'text-emerald-400'}">${isOverKcal ? `+${kcalDiff.toLocaleString('de-DE')}` : Math.abs(kcalDiff).toLocaleString('de-DE')} ${isOverKcal ? 'drüber' : 'übrig'}</span>
      </div>
      ${miniBar(Math.min(100, rawKcalPct), isOverKcal ? 'bg-gradient-to-r from-amber-500 to-rose-500' : 'bg-gradient-to-r from-emerald-500 to-teal-400')}
      <div class="flex items-center gap-3 text-[11px]">
        <span class="text-sky-400">P ${Math.round(totals.p)}<span class="text-zinc-500">/${state.proteinGoal}g</span></span>
        <span class="text-amber-400">C ${Math.round(totals.c)}<span class="text-zinc-500">/${state.carbsGoal}g</span></span>
        <span class="text-rose-400">F ${Math.round(totals.f)}<span class="text-zinc-500">/${state.fatGoal}g</span></span>
      </div>`) });
  }
  if (isTileEnabled('water')) {
    tiles.push({ span: false, html: tile("openDashboardSection('bilanz','sec-dash-water')", false, 'Wasser-Details öffnen', `
      ${tileHead(uiIcon('droplet', 'w-3.5 h-3.5 text-sky-400 shrink-0'), 'Wasser')}
      <div class="flex items-baseline gap-1.5">
        <span class="text-xl font-bold ${waterMl >= waterGoalMl ? 'text-emerald-400' : 'text-sky-400'}">${formatLitersDe(waterMl)}</span>
        <span class="text-[11px] text-zinc-400">/ ${formatLitersDe(waterGoalMl)} L</span>
      </div>
      ${miniBar(waterPct, waterMl >= waterGoalMl ? 'bg-emerald-400' : 'bg-sky-400')}
      <button type="button" onclick="event.stopPropagation(); addWaterMl(250)" class="w-full py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 text-[11px] font-semibold transition">+250 ml</button>`) });
  }
  if (isTileEnabled('body')) {
    const hasW = sortedW.length > 0;
    tiles.push({ span: false, html: tile("openDashboardSection('koerper')", false, 'Gewicht & Körperwerte öffnen', `
      ${tileHead(uiIcon('scale', 'w-3.5 h-3.5 text-violet-300 shrink-0'), 'Gewicht')}
      ${hasW ? `
        <div class="text-xl font-bold text-white">${latestW.weight.toFixed(1)} <span class="text-[11px] font-medium text-zinc-400">kg</span></div>
        <div class="text-[11px] ${deltaW <= 0 ? 'text-emerald-400' : 'text-amber-400'}">${deltaW > 0 ? '+' : ''}${deltaW.toFixed(1)} kg${latestW.bodyFat ? ` · ${latestW.bodyFat.toFixed(1)} % KFA` : ''}</div>
      ` : `
        <div class="text-xl font-bold text-zinc-500">—</div>
        <div class="text-[11px] text-zinc-500">Noch kein Eintrag</div>
      `}`) });
  }

  // Modul-Kacheln folgen der Tab-Reihenfolge; ausgeblendete Tabs erscheinen hier nicht
  getVisibleTabs().forEach(id => {
    if (id === 'food') {
      const recipeCount = (state.recipes || []).length;
      const openShop = (state.shoppingList || []).filter(it => it && !it.checked).length;
      tiles.push({ span: false, html: tile("switchTab('food')", false, 'Food öffnen', `
        ${tileHead(`<svg class="w-3.5 h-3.5 text-amber-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAV_TAB_DEFS.food.icon}</svg>`, 'Food')}
        <div class="text-xl font-bold text-white">${recipeCount} <span class="text-[11px] font-medium text-zinc-400">Rezepte</span></div>
        <div class="text-[11px] text-zinc-400">${openShop > 0 ? `${openShop} auf der Einkaufsliste` : 'Einkaufsliste leer'}</div>`) });
      const invTile = typeof invRenderDashboardTile === 'function' ? invRenderDashboardTile() : null;
      if (invTile) {
        tiles.push({ span: false, html: tile("openInventoryModal('stock')", false, 'Lager öffnen', `
          ${tileHead(uiIcon('box', 'w-3.5 h-3.5 text-zinc-300 shrink-0'), 'Lager')}
          <div class="text-xl font-bold text-white">${invTile.value}</div>
          <div class="text-[11px] ${invTile.low > 0 ? 'text-amber-400' : 'text-zinc-400'}">${invTile.low > 0 ? `${invTile.low} Artikel niedrig` : `Ø ${invTile.perDay} / Tag`}</div>`) });
      }
    } else if (id === 'sport') {
      let inner;
      if (typeof computeSportWeeklyGoalStats === 'function') {
        const ws = computeSportWeeklyGoalStats(getTodayStr());
        const lastW = [...getWorkouts()].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
        inner = `
          <div class="flex items-baseline gap-1.5">
            <span class="text-xl font-bold ${ws.goalReached ? 'text-emerald-400' : 'text-white'}">${ws.doneThisWeek}<span class="text-sm text-zinc-500"> / ${ws.goal}</span></span>
            <span class="text-[11px] text-zinc-400">diese Woche</span>
          </div>
          <div class="flex items-center gap-1">${ws.weekDays.map(d => `<span class="flex-1 h-1.5 rounded-full ${d.trained ? 'bg-emerald-400' : (d.isToday ? 'bg-zinc-500' : 'bg-zinc-800')}"></span>`).join('')}</div>
          <div class="text-[11px] text-zinc-400 truncate">${lastW ? `Zuletzt: ${escapeHtmlAttr(lastW.title || 'Training')}` : 'Noch kein Training'}</div>`;
      } else {
        inner = '<div class="text-[11px] text-zinc-500">Lädt…</div>';
      }
      tiles.push({ span: false, html: tile("switchTab('sport')", false, 'Sport öffnen', `
        ${tileHead(uiIcon('dumbbell', 'w-3.5 h-3.5 text-emerald-400 shrink-0'), 'Sport')}
        ${inner}`) });
    } else if (id === 'habits') {
      const hs = getHabitPreviewStats(log, state.selectedDate);
      tiles.push({ span: false, html: tile("switchTab('habits')", false, 'Habits öffnen', `
        ${tileHead(`<svg class="w-3.5 h-3.5 text-emerald-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAV_TAB_DEFS.habits.icon}</svg>`, 'Habits')}
        ${hs.total > 0 ? `
          <div class="flex items-baseline gap-1.5">
            <span class="text-xl font-bold text-white">${hs.tracked}<span class="text-sm text-zinc-500"> / ${hs.total}</span></span>
            <span class="text-[11px] text-zinc-400">erfasst</span>
          </div>
          <div class="flex items-center gap-1 flex-wrap">${hs.dots.map(s => `<span class="w-2.5 h-2.5 rounded-full ${s === 'ok' ? 'bg-emerald-400' : (s === 'bad' ? 'bg-rose-400' : 'bg-zinc-700')}"></span>`).join('')}</div>
        ` : '<div class="text-[11px] text-zinc-500">Keine Habits aktiv</div>'}`) });
    }
  });

  // Bleibt eine einzelne Kachel allein in der letzten Zeile, nimmt sie die volle Breite ein
  const singles = tiles.filter(t => !t.span).length;
  if (singles % 2 === 1) {
    for (let i = tiles.length - 1; i >= 0; i--) {
      if (!tiles[i].span) { tiles[i].html = tiles[i].html.replace('class="text-left', 'class="col-span-2 text-left'); break; }
    }
  }

  const customizeBtnHtml = `
    <div class="flex justify-end">
      <button type="button" onclick="openNavSettingsModal()" class="text-[11px] text-zinc-400 hover:text-zinc-200 font-medium inline-flex items-center gap-1 transition">${uiIcon('sliders', 'w-3 h-3')}<span>Tabs &amp; Kacheln anpassen</span></button>
    </div>`;

  const emptyHtml = tiles.length === 0 ? `
    <div class="bg-card border border-border rounded-3xl p-5 text-center space-y-2">
      <p class="text-sm text-zinc-300">Alle Kacheln sind ausgeblendet.</p>
      <button type="button" onclick="openNavSettingsModal()" class="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">Anpassen</button>
    </div>` : '';

  return `${dateSelectorHtml}
    ${emptyHtml}
    <section id="sec-dash-tiles" class="grid grid-cols-2 gap-3">${tiles.map(t => t.html).join('')}</section>
    ${quickHabitsHtml}
    ${customizeBtnHtml}`;
}

// Kompakte Habit-Vorschau für die Heute-Kachel (nur aktive Kategorien/Habits)
function getHabitPreviewStats(log, dateStr) {
  const dots = [];
  const cfg = getHabitConfig();
  if (cfg.categories.routine !== false) {
    ['sertraline', 'creatine', 'skincare'].forEach(id => {
      if (cfg.routineItems[id] === false) return;
      const v = getRoutineValue(log, id, dateStr);
      dots.push(v === true ? 'ok' : (v === false ? 'bad' : null));
    });
  }
  if (cfg.categories.alcohol !== false) {
    const s = normalizeHabitStatus(log.badHabits?.alcohol);
    dots.push(s === 'clean' ? 'ok' : (s === 'consumed' ? 'bad' : null));
  }
  if (cfg.categories.nicotine !== false) {
    const s = getCombinedNicotineStatus(log);
    dots.push(s === 'clean' ? 'ok' : (s === 'consumed' ? 'bad' : null));
  }
  getCustomHabits(true).forEach(h => {
    const v = getCustomHabitValue(log, h, dateStr);
    if (h.type === 'avoid') dots.push(v === 'clean' ? 'ok' : (v === 'consumed' ? 'bad' : null));
    else dots.push(v === true ? 'ok' : (v === false ? 'bad' : null));
  });
  return { total: dots.length, tracked: dots.filter(Boolean).length, dots };
}

const RECIPE_TAG_PRESETS = ['Vegetarisch', 'Vegan', 'Proteinreich', 'Schnell', 'Low Carb', 'Meal Prep', 'Süß', 'Herzhaft'];
let selectedRecipeTagFilter = 'all';
let selectedRecipeSort = 'default'; // 'default' | 'rating' | 'eaten'

function getRecipeTags(rec) {
  if (!rec || !Array.isArray(rec.tags)) return [];
  return [...new Set(rec.tags.map(t => String(t || '').trim()).filter(Boolean))];
}

function getRecipeRating(rec) {
  const r = Math.round(Number(rec?.rating) || 0);
  return Math.max(0, Math.min(5, r));
}

function getRecipeEatenCount(rec) {
  if (!rec) return 0;
  const stored = Math.max(0, Math.round(Number(rec.eatenCount) || 0));
  const recNameLower = String(rec.name || '').trim().toLowerCase();
  let fromLogs = 0;
  Object.values(state.logs || {}).forEach(dayLog => {
    (dayLog?.entries || []).forEach(e => {
      if (!e) return;
      if (e.recipeId && e.recipeId === rec.id) {
        fromLogs++;
      } else if (recNameLower) {
        const en = String(e.name || '').trim().toLowerCase();
        if (en === recNameLower || en.startsWith(recNameLower + ' (')) {
          fromLogs++;
        }
      }
    });
  });
  return Math.max(stored, fromLogs);
}

function rateRecipeById(recipeId, stars) {
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (!rec) return;
  const cur = getRecipeRating(rec);
  rec.rating = cur === stars ? 0 : stars;
  saveState();
  render();
}

function setEditingRecipeRating(stars) {
  if (!editingRecipe) return;
  const cur = getRecipeRating(editingRecipe);
  editingRecipe.rating = cur === stars ? 0 : stars;
  render();
}

function toggleEditingRecipeTag(tag) {
  if (!editingRecipe) return;
  const clean = String(tag || '').trim();
  if (!clean) return;
  const tags = getRecipeTags(editingRecipe);
  const idx = tags.findIndex(t => t.toLowerCase() === clean.toLowerCase());
  if (idx >= 0) tags.splice(idx, 1);
  else tags.push(clean);
  editingRecipe.tags = tags;
  render();
}

function addCustomEditingRecipeTag() {
  const inp = document.getElementById('rec-custom-tag-input');
  if (!inp || !editingRecipe) return;
  const val = inp.value.trim();
  if (!val) return;
  const tags = getRecipeTags(editingRecipe);
  if (!tags.some(t => t.toLowerCase() === val.toLowerCase())) {
    tags.push(val);
    editingRecipe.tags = tags;
  }
  render();
}

function toggleRecipeTagQuick(recipeId, tag) {
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (!rec) return;
  const clean = String(tag || '').trim();
  if (!clean) return;
  const tags = getRecipeTags(rec);
  const idx = tags.findIndex(t => t.toLowerCase() === clean.toLowerCase());
  if (idx >= 0) tags.splice(idx, 1);
  else tags.push(clean);
  rec.tags = tags;
  saveState();
  render();
  openQuickRecipeTagModal(recipeId);
}

function addCustomRecipeTagQuick(event, recipeId) {
  if (event) event.preventDefault();
  const inp = document.getElementById('quick-recipe-tag-input');
  const val = (inp?.value || '').trim();
  if (!val) return;
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (!rec) return;
  const tags = getRecipeTags(rec);
  if (!tags.some(t => t.toLowerCase() === val.toLowerCase())) {
    tags.push(val);
    rec.tags = tags;
    saveState();
    render();
  }
  openQuickRecipeTagModal(recipeId);
}

function openQuickRecipeTagModal(recipeId) {
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (!rec) return;
  const activeTags = getRecipeTags(rec);
  const allSuggestions = [...new Set([...RECIPE_TAG_PRESETS, ...activeTags])];

  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-white truncate">🏷️ Tags für ${escapeHtmlAttr(rec.name)}</h3>
          <p class="text-[11px] text-zinc-400">Tippe Tags an oder ergänze eigene Kategorien</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="flex flex-wrap gap-1.5">
        ${allSuggestions.map(tag => {
          const isOn = activeTags.some(t => t.toLowerCase() === tag.toLowerCase());
          const safe = tag.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
          return `
            <button type="button" onclick="toggleRecipeTagQuick('${rec.id}', '${safe}')"
              class="px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                isOn
                  ? 'bg-emerald-500/20 border-emerald-500/55 text-emerald-300'
                  : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200'
              }">
              ${isOn ? '✓ ' : '+ '}${escapeHtmlAttr(tag)}
            </button>
          `;
        }).join('')}
      </div>
      <form onsubmit="addCustomRecipeTagQuick(event, '${rec.id}')" class="flex gap-2 min-w-0">
        <input id="quick-recipe-tag-input" type="text" placeholder="Eigenes Tag (z. B. Frühstück, Grillen…)"
          class="flex-1 min-w-0 px-3 py-2 rounded-xl bg-zinc-900 border border-border text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500" />
        <button type="submit" class="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs shrink-0 transition">
          + Tag
        </button>
      </form>
      <button type="button" onclick="closeModal()" class="w-full py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold text-xs transition">
        Fertig
      </button>
    </div>
  `);
}

function setRecipeTagFilter(tag) {
  selectedRecipeTagFilter = tag || 'all';
  render();
}

function setRecipeSort(sortMode) {
  selectedRecipeSort = sortMode || 'default';
  render();
}

function renderRecipeStarsHtml(rating, clickFnExpr) {
  return `<div class="inline-flex items-center gap-0.5" aria-label="Bewertung ${rating} von 5 Sternen">${[1, 2, 3, 4, 5].map(n => `
    <button type="button" onclick="${clickFnExpr.replace('__N__', n)}" title="${n} von 5 Sternen"
      class="text-sm leading-none transition ${n <= rating ? 'text-amber-400' : 'text-zinc-600 hover:text-amber-300/70'}">★</button>
  `).join('')}</div>`;
}

let viewingRecipeId = null;
let recipeDetailHistoryPushed = false;
let recipeDetailScale = 1;

function formatRecipeScaleLabel(mult) {
  const n = Math.max(0.25, Math.round((Number(mult) || 1) * 100) / 100);
  return `${String(n).replace('.', ',')}×`;
}

function setRecipeDetailScale(mult) {
  recipeDetailScale = Math.max(0.25, Math.min(10, Math.round((Number(mult) || 1) * 4) / 4));
  render();
}

function stepRecipeDetailScale(dir) {
  const step = recipeDetailScale < 1 ? 0.25 : 0.5;
  setRecipeDetailScale(recipeDetailScale + dir * step);
}

function getRecipePhotos(rec) {
  if (!rec || !Array.isArray(rec.photos)) return [];
  return rec.photos.filter(p => p && typeof p.dataUrl === 'string' && p.dataUrl.startsWith('data:image/'));
}

let recipeDetailReturnTab = null;

function openRecipeDetail(recipeId, returnTab = null) {
  const found = (state.recipes || []).find(r => r.id === recipeId);
  if (!found) return;
  const shopOverlay = typeof document !== 'undefined' ? document.getElementById('shoppingFullscreenOverlay') : null;
  if (shopOverlay) {
    shoppingQtyDraft = null;
    shoppingListHistoryPushed = false;
    shopOverlay.remove();
  }
  if (viewingRecipeId !== found.id) recipeDetailScale = 1;
  recipeDetailReturnTab = returnTab || null;
  editingRecipe = null;
  viewingRecipeId = found.id;
  currentTab = 'food';
  const nextState = { ffView: 'recipeDetail', recipeId: found.id };
  if (!recipeDetailHistoryPushed) {
    persistActiveViewState('push', nextState);
    recipeDetailHistoryPushed = true;
  } else {
    persistActiveViewState('replace', nextState);
  }
  render();
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function closeRecipeDetail(fromPopState = false) {
  const hadHistoryEntry = recipeDetailHistoryPushed;
  viewingRecipeId = null;
  recipeDetailHistoryPushed = false;
  if (recipeDetailReturnTab) {
    currentTab = recipeDetailReturnTab;
    recipeDetailReturnTab = null;
  }
  persistActiveViewState('replace');
  render();
  if (!fromPopState && hadHistoryEntry && typeof window !== 'undefined' && window.history && typeof window.history.back === 'function') {
    try {
      if (window.history.state && window.history.state.ffView === 'recipeDetail') {
        window.history.back();
      }
    } catch (e) {}
  }
}

function handleAppPopState(event) {
  const shopOverlay = typeof document !== 'undefined' ? document.getElementById('shoppingFullscreenOverlay') : null;
  if (shopOverlay) {
    closeShoppingListModal(true);
    return;
  }
  const modalBackdrop = typeof document !== 'undefined' ? document.getElementById('modal-backdrop') : null;
  if (modalBackdrop && !modalBackdrop.classList.contains('hidden') && (viewingRecipeId || (typeof viewingExerciseName !== 'undefined' && viewingExerciseName))) {
    closeModal();
  }
  if (typeof invViewKey !== 'undefined' && invViewKey && typeof invCloseItem === 'function') {
    invCloseItem(true);
    return;
  }
  if (typeof viewingExerciseName !== 'undefined' && viewingExerciseName && typeof closeExerciseDetail === 'function') {
    closeExerciseDetail(true);
    return;
  }
  if (editingRecipe) {
    editingRecipe = null;
    if (!event?.state || event.state.ffView !== 'recipeDetail') {
      recipeDetailHistoryPushed = false;
    }
    render();
    return;
  }
  if (viewingRecipeId) {
    closeRecipeDetail(true);
  }
}

function addSingleRecipeToShoppingList(recipeId, scale = 1) {
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (!rec) return;
  const mult = Math.max(0.25, Number(scale) || 1);
  const items = (rec.items || []).map(it => ({
    name: it.name,
    grams: Math.max(1, Math.round((Number(it.grams) || 100) * mult))
  }));
  if (!items.length) {
    showToast('Dieses Rezept hat noch keine Zutaten.');
    return;
  }
  const cnt = mergeIngredientsIntoShoppingList(items, mult !== 1 ? `${rec.name} (${formatRecipeScaleLabel(mult)})` : rec.name);
  showToast(`🛒 ${cnt} Zutat(en)${mult !== 1 ? ` (${formatRecipeScaleLabel(mult)})` : ''} auf die Einkaufsliste gesetzt`);
}

function addRecipeToTodayPlanFromDetail(recipeId, scale = 1) {
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (!rec) return;
  const mult = Math.max(0.25, Number(scale) || 1);
  if (mult === 1) {
    addRecipeToMealPlan(getTodayStr(), rec.id, false);
    showToast(`📅 „${rec.name}“ für heute eingeplant`);
    return;
  }
  const tot = calcRecipeTotals(rec);
  const mp = ensureMealPlan();
  const dateStr = getTodayStr();
  if (!Array.isArray(mp.days[dateStr])) mp.days[dateStr] = [];
  mp.days[dateStr].push({
    id: 'mp_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    kind: 'recipe',
    refId: rec.id,
    name: `${rec.name} (${formatRecipeScaleLabel(mult)})`,
    kcal: Math.round(tot.kcal * mult),
    p: Math.round(tot.p * mult * 10) / 10,
    c: Math.round(tot.c * mult * 10) / 10,
    f: Math.round(tot.f * mult * 10) / 10,
    items: (rec.items || []).map(it => ({ name: it.name, grams: Math.max(1, Math.round((Number(it.grams) || 100) * mult)) }))
  });
  saveState();
  render();
  showToast(`📅 „${rec.name} (${formatRecipeScaleLabel(mult)})“ für heute eingeplant`);
}

async function handleRecipePhotoUpload(event, recipeId) {
  const input = event?.target;
  const files = input?.files ? Array.from(input.files) : [];
  if (!files.length) return;
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (!rec) return;
  if (!Array.isArray(rec.photos)) rec.photos = [];
  const MAX_PHOTOS = 6;
  const remaining = MAX_PHOTOS - rec.photos.length;
  if (remaining <= 0) {
    showToast(`Maximal ${MAX_PHOTOS} Fotos pro Rezept möglich.`);
    try { input.value = ''; } catch (e) {}
    return;
  }

  const toProcess = files.slice(0, remaining);
  const statusEl = document.getElementById('recipe-photo-upload-status');
  if (statusEl) {
    statusEl.textContent = '⏳ Foto wird komprimiert…';
    statusEl.className = 'text-[11px] text-zinc-400';
  }

  let added = 0;
  try {
    for (let i = 0; i < toProcess.length; i++) {
      const prepared = await prepareAiPhotoFile(toProcess[i], 720, 0.72);
      if (prepared && prepared.previewUrl) {
        rec.photos.unshift({
          id: 'rph_' + (Date.now() + i) + '_' + Math.floor(Math.random() * 1000),
          dataUrl: prepared.previewUrl,
          addedAt: new Date().toISOString()
        });
        added++;
      }
    }
    if (added > 0) {
      try {
        persistStateLocal();
      } catch (quotaErr) {
        rec.photos.splice(0, added);
        showToast('Speicherplatz voll – bitte zuerst ältere Rezeptfotos entfernen.');
        render();
        return;
      }
      saveState();
      render();
      showToast(added === 1 ? '📸 Foto zum Rezept hinzugefügt' : `📸 ${added} Fotos zum Rezept hinzugefügt`);
    }
  } catch (err) {
    showToast(`Foto-Fehler: ${err?.message || 'Konnte nicht geladen werden'}`);
    if (statusEl) {
      statusEl.textContent = `Fehler: ${err?.message || 'Unbekannter Fehler'}`;
      statusEl.className = 'text-[11px] text-rose-400';
    }
  } finally {
    if (input) {
      try { input.value = ''; } catch (e) {}
    }
  }
}

function deleteRecipePhoto(recipeId, photoId) {
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (!rec || !Array.isArray(rec.photos)) return;
  showConfirmDialog({
    title: 'Foto entfernen?',
    message: 'Das Rezeptfoto wird aus diesem Rezept gelöscht.',
    detail: rec.name,
    confirmLabel: 'Entfernen', cancelLabel: 'Behalten', icon: '🗑️', danger: true,
    onConfirm: () => {
      rec.photos = rec.photos.filter(p => p.id !== photoId);
      saveState();
      render();
      showToast('Foto entfernt');
    }
  });
}

function openRecipePhotoLightbox(recipeId, photoId) {
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  const photo = getRecipePhotos(rec).find(p => p.id === photoId);
  if (!photo) return;
  const dateLabel = photo.addedAt
    ? new Date(photo.addedAt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '';
  openModal(`
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-sm font-semibold text-white truncate">${escapeHtmlAttr(rec.name)}</h3>
          ${dateLabel ? `<p class="text-[11px] text-zinc-400">Aufgenommen / gespeichert am ${dateLabel}</p>` : ''}
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="rounded-2xl overflow-hidden bg-zinc-950 border border-border">
        <img src="${photo.dataUrl}" alt="${escapeHtmlAttr(rec.name)}" class="w-full max-h-[68vh] object-contain mx-auto" />
      </div>
      <div class="flex gap-2">
        <button type="button" onclick="closeModal(); deleteRecipePhoto('${rec.id}', '${photo.id}')"
          class="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-rose-500/15 border border-border hover:border-rose-500/35 text-zinc-400 hover:text-rose-300 text-xs font-semibold transition">
          Foto löschen
        </button>
        <button type="button" onclick="closeModal()"
          class="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold transition">
          Schließen
        </button>
      </div>
    </div>
  `);
}

let fioriScrollSpyCleanup = null;

function setActiveFioriAnchorTab(barId, sectionId) {
  const bar = typeof document !== 'undefined' ? document.getElementById(barId) : null;
  if (!bar) return;
  bar.querySelectorAll('[data-fiori-sec]').forEach(btn => {
    const isActive = btn.getAttribute('data-fiori-sec') === sectionId;
    btn.className = isActive
      ? 'shrink-0 px-3 py-2.5 text-xs font-semibold text-emerald-300 border-b-2 border-emerald-400 transition whitespace-nowrap'
      : 'shrink-0 px-3 py-2.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 border-b-2 border-transparent transition whitespace-nowrap';
  });
}

function getFioriStickyMetrics(barId) {
  const headerEl = typeof document !== 'undefined' ? document.querySelector?.('header') : null;
  const barEl = typeof document !== 'undefined' ? document.getElementById(barId) : null;
  const headerH = headerEl && typeof headerEl.getBoundingClientRect === 'function'
    ? Math.ceil(headerEl.getBoundingClientRect().height)
    : 64;
  const barH = barEl && typeof barEl.getBoundingClientRect === 'function'
    ? Math.ceil(barEl.getBoundingClientRect().height)
    : 42;
  return { headerH: Math.max(56, headerH), barH: Math.max(36, barH), barEl };
}

function syncFioriAnchorBarPosition(barId) {
  const { headerH, barEl } = getFioriStickyMetrics(barId);
  if (barEl && barEl.style) {
    barEl.style.top = `${headerH}px`;
  }
  return headerH;
}

function scrollToEntitySection(sectionId, barId) {
  setActiveFioriAnchorTab(barId, sectionId);
  syncFioriAnchorBarPosition(barId);
  const el = typeof document !== 'undefined' ? document.getElementById(sectionId) : null;
  if (!el) return;
  const { headerH, barH } = getFioriStickyMetrics(barId);
  const totalOffset = headerH + barH + 12;
  if (typeof window !== 'undefined' && typeof el.getBoundingClientRect === 'function' && typeof window.scrollTo === 'function') {
    const targetTop = Math.max(0, el.getBoundingClientRect().top + (window.scrollY || 0) - totalOffset);
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  } else {
    el.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }
}

function bindRecipeAnchorScrollSpy(barId, sectionIds) {
  if (fioriScrollSpyCleanup) {
    fioriScrollSpyCleanup();
    fioriScrollSpyCleanup = null;
  }
  if (typeof window === 'undefined' || typeof document === 'undefined' || !sectionIds || !sectionIds.length) return;
  syncFioriAnchorBarPosition(barId);
  let rafPending = false;
  const onScroll = () => {
    if (rafPending) return;
    rafPending = true;
    const run = () => {
      rafPending = false;
      const bar = document.getElementById(barId);
      if (!bar) {
        if (fioriScrollSpyCleanup) { fioriScrollSpyCleanup(); fioriScrollSpyCleanup = null; }
        return;
      }
      const { headerH, barH } = getFioriStickyMetrics(barId);
      if (bar.style) bar.style.top = `${headerH}px`;
      let activeId = sectionIds[0];
      const offset = headerH + barH + 28;
      for (let i = 0; i < sectionIds.length; i++) {
        const el = document.getElementById(sectionIds[i]);
        if (!el || typeof el.getBoundingClientRect !== 'function') continue;
        if (el.getBoundingClientRect().top <= offset) {
          activeId = sectionIds[i];
        }
      }
      setActiveFioriAnchorTab(barId, activeId);
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run);
    else run();
  };
  const onResize = () => syncFioriAnchorBarPosition(barId);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  fioriScrollSpyCleanup = () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
  };
}

function renderFioriAnchorBar(barId, sections) {
  const valid = (sections || []).filter(Boolean);
  if (!valid.length) return '';
  const ids = valid.map(s => s.id);
  const { headerH } = getFioriStickyMetrics(barId);
  setTimeout(() => bindRecipeAnchorScrollSpy(barId, ids), 20);
  return `
    <div id="${barId}" role="tablist" aria-label="Abschnitts-Navigation" style="top:${headerH}px"
      class="sticky z-20 -mx-4 px-4 bg-bg/95 backdrop-blur-md border-b border-border shadow-sm flex items-center gap-1 overflow-x-auto">
      ${valid.map((s, idx) => `
        <button type="button" role="tab" data-fiori-sec="${s.id}" onclick="scrollToEntitySection('${s.id}', '${barId}')"
          class="${idx === 0
            ? 'shrink-0 px-3 py-2.5 text-xs font-semibold text-emerald-300 border-b-2 border-emerald-400 transition whitespace-nowrap'
            : 'shrink-0 px-3 py-2.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 border-b-2 border-transparent transition whitespace-nowrap'}">
          ${escapeHtmlAttr(s.label)}
        </button>
      `).join('')}
    </div>
  `;
}

function renderRecipeDetailPage(rec) {
  const baseTot = calcRecipeTotals(rec);
  const scale = Math.max(0.25, Number(recipeDetailScale) || 1);
  const scaleLabel = formatRecipeScaleLabel(scale);
  const tot = {
    kcal: baseTot.kcal * scale,
    p: baseTot.p * scale,
    c: baseTot.c * scale,
    f: baseTot.f * scale
  };
  const scalePresets = [0.5, 1, 1.5, 2, 3, 4];
  const rating = getRecipeRating(rec);
  const tags = getRecipeTags(rec);
  const eatenCount = getRecipeEatenCount(rec);
  const photos = getRecipePhotos(rec);
  const canAddMorePhotos = photos.length < 6;
  const hasSteps = Array.isArray(rec.steps) && rec.steps.length > 0;
  const sections = [
    { id: 'rec-sec-overview', label: 'Übersicht' },
    { id: 'rec-sec-photos', label: `Fotos${photos.length ? ` (${photos.length})` : ''}` },
    { id: 'rec-sec-ingredients', label: `Zutaten (${(rec.items || []).length})` },
    ...(hasSteps ? [{ id: 'rec-sec-steps', label: 'Zubereitung' }] : []),
    { id: 'rec-sec-links', label: 'Links' }
  ];

  return `
    <div class="space-y-4">
      <!-- Detail-Navigation -->
      <div class="flex items-center justify-between gap-2">
        <button type="button" onclick="closeRecipeDetail()"
          class="px-3 py-2 rounded-2xl bg-card hover:bg-cardHover border border-border text-zinc-200 text-xs font-semibold inline-flex items-center gap-1.5 transition">
          <span>←</span><span>Meine Rezepte</span>
        </button>
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="editRecipeById('${rec.id}')"
            class="px-3 py-2 rounded-2xl bg-card hover:bg-cardHover border border-border text-zinc-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
              <path d="m15 5 4 4"/>
            </svg>
            <span>Bearbeiten</span>
          </button>
          <button type="button" onclick="deleteRecipeById('${rec.id}')" title="Rezept löschen" aria-label="Rezept löschen"
            class="w-9 h-9 flex items-center justify-center rounded-2xl bg-card hover:bg-rose-500/15 border border-border hover:border-rose-500/35 text-zinc-400 hover:text-rose-400 transition">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 6h18"/>
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Fiori-artige Section-Ankerleiste -->
      ${renderFioriAnchorBar('recipe-detail-anchor-bar', sections)}

      <!-- Section 1: Übersicht, Bewertung, Tags, Makros & Aktionen -->
      <section id="rec-sec-overview" class="scroll-mt-28 bg-card border border-border rounded-3xl p-4 space-y-4">
        <div class="space-y-2">
          <div class="flex items-start justify-between gap-2">
            <h2 class="text-lg font-bold text-white leading-snug">${escapeHtmlAttr(rec.name)}</h2>
            ${rec.prepMinutes ? `<span class="shrink-0 px-2.5 py-1 rounded-xl bg-zinc-900 border border-border text-[11px] font-semibold text-zinc-300">⏱️ ${rec.prepMinutes} Min.</span>` : ''}
          </div>
          ${rec.summary ? `<p class="text-xs text-zinc-300 leading-relaxed">${escapeHtmlAttr(rec.summary)}</p>` : ''}
          <div class="flex items-center flex-wrap gap-2 pt-0.5">
            ${renderRecipeStarsHtml(rating, `rateRecipeById('${rec.id}', __N__)`)}
            <span class="px-2.5 py-0.5 rounded-lg bg-zinc-900 border border-border text-[11px] font-medium ${eatenCount > 0 ? 'text-emerald-300 border-emerald-500/30' : 'text-zinc-500'}">
              🍽️ ${eatenCount}× gegessen
            </span>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 pt-1">
            ${tags.map(tag => `
              <span class="px-2.5 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-medium text-emerald-300">
                #${escapeHtmlAttr(tag)}
              </span>
            `).join('')}
            <button type="button" onclick="openQuickRecipeTagModal('${rec.id}')"
              class="px-2.5 py-0.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-dashed border-zinc-700 text-[11px] text-zinc-400 hover:text-zinc-200 transition">
              + Tag
            </button>
          </div>
        </div>

        <!-- Portions-Skalierer (Meal Prep & Einkaufsliste) -->
        <div class="rounded-2xl bg-zinc-950/70 border border-border p-2.5 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-semibold text-zinc-300">Portionen skalieren</span>
            <div class="flex items-center gap-1">
              <button type="button" onclick="stepRecipeDetailScale(-1)" title="Weniger"
                class="w-6 h-6 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-bold text-zinc-300">−</button>
              <span class="px-2 text-xs font-bold text-emerald-400 tabular-nums">${scaleLabel}</span>
              <button type="button" onclick="stepRecipeDetailScale(1)" title="Mehr"
                class="w-6 h-6 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-bold text-zinc-300">+</button>
            </div>
          </div>
          <div class="grid grid-cols-6 gap-1">
            ${scalePresets.map(p => `
              <button type="button" onclick="setRecipeDetailScale(${p})"
                class="py-1 rounded-xl text-[11px] font-semibold border transition ${
                  Math.abs(scale - p) < 0.01
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-zinc-900 hover:bg-zinc-800 border-border text-zinc-400 hover:text-zinc-200'
                }">${formatRecipeScaleLabel(p)}</button>
            `).join('')}
          </div>
        </div>

        <div class="grid grid-cols-4 gap-2 bg-zinc-900/90 border border-border rounded-2xl p-3 text-center">
          <div>
            <div class="text-[10px] text-zinc-400">Kalorien</div>
            <div class="text-base font-bold text-emerald-400">${Math.round(tot.kcal)}</div>
          </div>
          <div>
            <div class="text-[10px] text-zinc-400">Protein</div>
            <div class="text-base font-bold text-sky-400">${Math.round(tot.p)}g</div>
          </div>
          <div>
            <div class="text-[10px] text-zinc-400">Carbs</div>
            <div class="text-base font-bold text-amber-400">${Math.round(tot.c)}g</div>
          </div>
          <div>
            <div class="text-[10px] text-zinc-400">Fett</div>
            <div class="text-base font-bold text-rose-400">${Math.round(tot.f)}g</div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <button type="button" onclick="logRecipeToDay('${rec.id}', ${scale})"
            class="py-2.5 px-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
            + Heute loggen (${scaleLabel})
          </button>
          <button type="button" onclick="logRecipeToDay('${rec.id}', ${Math.max(0.25, Math.round(scale * 50) / 100)})"
            class="py-2.5 px-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 font-semibold text-xs transition">
            + ½ Portion (${formatRecipeScaleLabel(Math.max(0.25, Math.round(scale * 50) / 100))})
          </button>
          <button type="button" onclick="addSingleRecipeToShoppingList('${rec.id}', ${scale})"
            class="py-2.5 px-3 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition">
            ${uiIcon('cart')}<span>Einkaufsliste (${scaleLabel})</span>
          </button>
          <button type="button" onclick="addRecipeToTodayPlanFromDetail('${rec.id}', ${scale})"
            class="py-2.5 px-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition">
            ${uiIcon('calendar')}<span>Für heute planen</span>
          </button>
        </div>

        ${typeof matRenderProdButton === 'function' ? matRenderProdButton(rec) : ''}

        <button type="button" onclick="openRecipeAiAssistantModal('${rec.id}')"
          class="w-full py-2.5 px-3.5 rounded-2xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/40 text-violet-200 font-semibold text-xs flex items-center justify-center gap-2 transition">
          ${uiIcon('mic', 'w-4 h-4 shrink-0 text-violet-300')}
          <span>KI-Assistent fragen &amp; Zutaten ergänzen</span>
        </button>
      </section>

      <!-- Section 2: Eigene Fotos -->
      <section id="rec-sec-photos" class="scroll-mt-28 bg-card border border-border rounded-3xl p-4 space-y-2.5">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold text-white">Fotos (${photos.length}/6)</h3>
        </div>
        ${photos.length > 0 ? `
          <div class="relative rounded-2xl overflow-hidden bg-zinc-950 border border-border group">
            <button type="button" onclick="openRecipePhotoLightbox('${rec.id}', '${photos[0].id}')" class="block w-full">
              <img src="${photos[0].dataUrl}" alt="${escapeHtmlAttr(rec.name)}" class="w-full max-h-72 object-cover" />
            </button>
            <button type="button" onclick="deleteRecipePhoto('${rec.id}', '${photos[0].id}')" title="Foto löschen" aria-label="Foto löschen"
              class="absolute top-2.5 right-2.5 w-8 h-8 rounded-xl bg-black/65 hover:bg-rose-500/85 text-zinc-200 hover:text-white flex items-center justify-center text-xs backdrop-blur-sm transition">
              ✕
            </button>
            <div class="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-xl bg-black/65 backdrop-blur-sm text-[10px] font-medium text-zinc-200">
              📸 ${photos.length} ${photos.length === 1 ? 'eigenes Foto' : 'eigene Fotos'}
            </div>
          </div>
          ${photos.length > 1 ? `
            <div class="grid grid-cols-4 gap-2">
              ${photos.slice(1).map(ph => `
                <div class="relative aspect-square rounded-xl overflow-hidden bg-zinc-950 border border-border">
                  <button type="button" onclick="openRecipePhotoLightbox('${rec.id}', '${ph.id}')" class="block w-full h-full">
                    <img src="${ph.dataUrl}" alt="${escapeHtmlAttr(rec.name)}" class="w-full h-full object-cover" />
                  </button>
                  <button type="button" onclick="deleteRecipePhoto('${rec.id}', '${ph.id}')" title="Foto löschen"
                    class="absolute top-1 right-1 w-5 h-5 rounded-lg bg-black/70 hover:bg-rose-500/85 text-zinc-200 text-[10px] flex items-center justify-center">
                    ✕
                  </button>
                </div>
              `).join('')}
            </div>
          ` : ''}
        ` : `
          <div class="rounded-2xl bg-zinc-950/70 border border-dashed border-zinc-700 p-4 text-center space-y-2">
            <div class="text-xs font-medium text-zinc-300">📸 Eigene Fotos hinzufügen</div>
            <p class="text-[11px] text-zinc-500">Halte dein selbst gekochtes Gericht direkt in diesem Rezept fest.</p>
          </div>
        `}

        ${canAddMorePhotos ? `
          <div class="flex gap-2">
            <label class="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-medium text-zinc-200 cursor-pointer transition">
              ${uiIcon('camera')}<span>Kamera</span>
              <input type="file" accept="image/*" capture="environment" onchange="handleRecipePhotoUpload(event, '${rec.id}')" class="hidden" />
            </label>
            <label class="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-medium text-zinc-200 cursor-pointer transition">
              ${uiIcon('image')}<span>Foto auswählen</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif" multiple onchange="handleRecipePhotoUpload(event, '${rec.id}')" class="hidden" />
            </label>
          </div>
        ` : ''}
        <div id="recipe-photo-upload-status" class="text-[11px] text-zinc-500 empty:hidden"></div>
      </section>

      <!-- Section 3: Zutaten -->
      <section id="rec-sec-ingredients" class="scroll-mt-28 bg-card border border-border rounded-3xl p-4 space-y-2.5">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold text-white">Zutaten (${(rec.items || []).length})</h3>
          <button type="button" onclick="editRecipeById('${rec.id}')" class="text-[11px] text-emerald-400 hover:text-emerald-300 font-medium">
            Mengen anpassen
          </button>
        </div>
        <div class="space-y-1.5">
          ${(rec.items || []).map(it => {
            const baseG = Math.max(0, Number(it.grams) || 0);
            const g = Math.max(1, Math.round(baseG * scale));
            const kcal = Math.round((Number(it.kcal100) || 0) * g / 100);
            const p = Math.round((Number(it.p100) || 0) * g / 100 * 10) / 10;
            const invKey = recipeIngredientInvKey(it.name);
            return `
              <div ${invKey ? `role="button" tabindex="0" onclick="openRecipeIngredientItem(this.dataset.key)" data-key="${escapeHtmlAttr(invKey)}" title="Artikelseite öffnen"` : ''} class="flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-zinc-900/90 border border-border text-xs${invKey ? ' cursor-pointer hover:bg-zinc-800/90 transition' : ''}">
                <div class="min-w-0 flex-1">
                  <div class="font-medium text-zinc-100 truncate">${escapeHtmlAttr(it.name)}</div>
                  <div class="text-[10px] text-zinc-400">${kcal} kcal · P ${p}g${scale !== 1 ? ` · Basis ${baseG}g` : ''}</div>
                </div>
                <span class="px-2.5 py-1 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-semibold text-emerald-300 shrink-0">${g}g</span>
                ${invKey ? '<span class="text-zinc-500 shrink-0">›</span>' : ''}
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Section 4: Zubereitung -->
      ${hasSteps ? `
        <section id="rec-sec-steps" class="scroll-mt-28 bg-card border border-border rounded-3xl p-4 space-y-2.5">
          <h3 class="text-sm font-semibold text-white">Zubereitung</h3>
          <ol class="space-y-2">
            ${rec.steps.map((st, idx) => `
              <li class="flex items-start gap-2.5 text-xs text-zinc-200 leading-relaxed">
                <span class="w-5 h-5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">${idx + 1}</span>
                <span>${escapeHtmlAttr(st)}</span>
              </li>
            `).join('')}
          </ol>
        </section>
      ` : ''}

      <!-- Section 5: Links & Inspiration -->
      <section id="rec-sec-links" class="scroll-mt-28 bg-card border border-border rounded-3xl p-4 space-y-2">
        <div class="text-xs font-semibold text-zinc-300">Inspiration &amp; externe Links</div>
        ${renderRecipeReferenceLinksHtml(rec.name, rec.searchQuery)}
      </section>
    </div>
  `;
}

// Zutat -> Lager-Artikel (Schlüssel in state.inventory) oder null, wenn kein Artikel passt
function recipeIngredientInvKey(name) {
  if (typeof invFindMatch !== 'function' || typeof invEnabled !== 'function' || !invEnabled()) return null;
  try {
    const m = invFindMatch(name);
    if (!m) return null;
    const inv = state.inventory || {};
    if (m.foodId && inv[m.foodId] === m) return m.foodId;
    return Object.keys(inv).find(k => inv[k] === m) || null;
  } catch (e) { return null; }
}

function openRecipeIngredientItem(key) {
  if (!key || !state.inventory || !state.inventory[key] || typeof invOpenItem !== 'function') return;
  if (typeof closeModal === 'function') closeModal();
  if (currentTab !== 'inventory') switchTab('inventory');
  invOpenItem(key);
}

// ---------- KI-REZEPT-ASSISTENT (SPRACHSTEUERUNG & ZUTATENERWEITERUNG) ----------
let raRecipeId = null;
let raHistory = [];
let raProposal = null;
let raQuestionDraft = '';
let raSpeechRecognition = null;
let raSpeechActive = false;
let raSpeechFinal = '';
let raSpeechInterim = '';
let raMediaRecorder = null;
let raAudioStream = null;
let raAudioChunks = [];
let raRecordedAudioBase64 = null;
let raRecordedAudioMime = null;
let raRecTimer = null;
let raRecSeconds = 0;
let raAbortController = null;

function stopRecipeAiAssistantStreamOnly() {
  clearInterval(raRecTimer);
  raRecTimer = null;
  raSpeechActive = false;
  if (raSpeechRecognition) {
    try {
      raSpeechRecognition.onresult = null;
      raSpeechRecognition.onend = null;
      raSpeechRecognition.onerror = null;
      raSpeechRecognition.abort();
    } catch (e) {}
    raSpeechRecognition = null;
  }
  if (raMediaRecorder && raMediaRecorder.state !== 'inactive') {
    try { raMediaRecorder.onstop = null; raMediaRecorder.stop(); } catch (e) {}
  }
  raMediaRecorder = null;
  if (raAudioStream) {
    raAudioStream.getTracks().forEach(t => t.stop());
    raAudioStream = null;
  }
  if (raAbortController) {
    try { raAbortController.abort(); } catch (e) {}
    raAbortController = null;
  }
}

function resetRecipeAiMicButtonUi() {
  const btn = document.getElementById('recipeAiMicBtn');
  if (!btn) return;
  btn.className = 'w-full py-2.5 px-3 rounded-2xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/45 text-violet-200 font-semibold text-xs flex items-center justify-center gap-2 transition';
  btn.innerHTML = `${VQL_MIC_SVG}<span>Frage einsprechen</span>`;
}

function startRecipeAiRecUi(statusMsg) {
  raRecSeconds = 0;
  const btn = document.getElementById('recipeAiMicBtn');
  const statusEl = document.getElementById('recipeAiStatus');
  if (btn) {
    btn.className = 'w-full py-2.5 px-3 rounded-2xl bg-rose-500 hover:bg-rose-400 border border-rose-400 text-white font-semibold text-xs flex items-center justify-center gap-2 transition animate-pulse';
    btn.innerHTML = '<span>⏹</span><span id="recipeAiMicLabel">Aufnahme stoppen (00:00)</span>';
  }
  if (statusEl) {
    statusEl.textContent = statusMsg;
    statusEl.className = 'text-[11px] text-amber-300';
  }
  clearInterval(raRecTimer);
  raRecTimer = setInterval(() => {
    raRecSeconds++;
    const mm = String(Math.floor(raRecSeconds / 60)).padStart(2, '0');
    const ss = String(raRecSeconds % 60).padStart(2, '0');
    const lbl = document.getElementById('recipeAiMicLabel');
    if (lbl) lbl.textContent = `Aufnahme stoppen (${mm}:${ss})`;
  }, 1000);
}

async function startRecipeAiAudioFallback() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Mikrofon wird in diesem Browser nicht unterstützt.');
  }
  raAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mime = pickSupportedAudioMime();
  raAudioChunks = [];
  const recOpts = mime ? { mimeType: mime, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 };
  try {
    raMediaRecorder = new MediaRecorder(raAudioStream, recOpts);
  } catch (e) {
    raMediaRecorder = mime ? new MediaRecorder(raAudioStream, { mimeType: mime }) : new MediaRecorder(raAudioStream);
  }
  raMediaRecorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) raAudioChunks.push(ev.data);
  };
  raMediaRecorder.onstop = async () => {
    const actualMime = (raMediaRecorder && raMediaRecorder.mimeType) || mime || 'audio/webm';
    if (raAudioStream) {
      raAudioStream.getTracks().forEach(t => t.stop());
      raAudioStream = null;
    }
    raMediaRecorder = null;
    clearInterval(raRecTimer);
    raRecTimer = null;
    resetRecipeAiMicButtonUi();
    const blob = new Blob(raAudioChunks, { type: actualMime });
    if (!blob.size) return;
    raRecordedAudioBase64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || '').split(',')[1] || '');
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    raRecordedAudioMime = actualMime.split(';')[0];
    const statusEl = document.getElementById('recipeAiStatus');
    if (statusEl) {
      statusEl.textContent = '✓ Sprachaufnahme gespeichert – starte KI-Antwort…';
      statusEl.className = 'text-[11px] text-emerald-400';
    }
    askRecipeAiAssistant();
  };
  raMediaRecorder.start();
  startRecipeAiRecUi('🔴 Aufnahme läuft… Frag z. B. „Passt Avocado dazu?“ oder „Was passt noch gut dazu?“');
}

async function toggleRecipeAiVoiceRecording() {
  const statusEl = document.getElementById('recipeAiStatus');

  if (raSpeechActive && raSpeechRecognition) {
    raSpeechActive = false;
    clearInterval(raRecTimer);
    raRecTimer = null;
    try { raSpeechRecognition.stop(); } catch (e) {}
    raSpeechRecognition = null;
    resetRecipeAiMicButtonUi();
    const captured = `${raSpeechFinal} ${raSpeechInterim}`.trim();
    if (captured) {
      raQuestionDraft = captured;
      const inp = document.getElementById('recipeAiQuestionInput');
      if (inp) inp.value = captured;
      if (statusEl) {
        statusEl.textContent = '✓ Frage verstanden – frage KI…';
        statusEl.className = 'text-[11px] text-emerald-400';
      }
      askRecipeAiAssistant();
    }
    return;
  }

  if (raMediaRecorder && raMediaRecorder.state === 'recording') {
    raMediaRecorder.stop();
    return;
  }

  raRecordedAudioBase64 = null;
  raRecordedAudioMime = null;

  const SpeechRec = getSpeechRecognitionCtor();
  if (SpeechRec) {
    try {
      raSpeechFinal = '';
      raSpeechInterim = '';
      const rec = new SpeechRec();
      rec.lang = appLang === 'es' ? 'es-ES' : 'de-DE';
      rec.continuous = true;
      rec.interimResults = true;
      raSpeechRecognition = rec;
      raSpeechActive = true;

      rec.onresult = (ev) => {
        let fin = '';
        let interim = '';
        for (let i = 0; i < ev.results.length; i++) {
          const t = ev.results[i][0]?.transcript || '';
          if (ev.results[i].isFinal) fin += t + ' ';
          else interim += t;
        }
        raSpeechFinal = fin.trim();
        raSpeechInterim = interim.trim();
        const combined = `${raSpeechFinal} ${raSpeechInterim}`.trim();
        raQuestionDraft = combined;
        const inp = document.getElementById('recipeAiQuestionInput');
        if (inp) inp.value = combined;
      };

      rec.onerror = async (ev) => {
        const code = ev?.error || '';
        if (code === 'aborted' || code === 'no-speech') return;
        stopRecipeAiAssistantStreamOnly();
        try {
          await startRecipeAiAudioFallback();
        } catch (fallbackErr) {
          resetRecipeAiMicButtonUi();
          if (statusEl) {
            statusEl.textContent = `Mikrofon-Fehler: ${fallbackErr.message || fallbackErr}`;
            statusEl.className = 'text-[11px] text-rose-400';
          }
        }
      };

      rec.onend = () => {
        if (!raSpeechActive) return;
        raSpeechActive = false;
        clearInterval(raRecTimer);
        raRecTimer = null;
        raSpeechRecognition = null;
        resetRecipeAiMicButtonUi();
        if (raQuestionDraft.trim()) {
          askRecipeAiAssistant();
        }
      };

      rec.start();
      startRecipeAiRecUi('🔴 Hört live zu… Frag z. B. „Passt Avocado dazu?“ oder „Was passt noch gut?“');
      return;
    } catch (e) {
      stopRecipeAiAssistantStreamOnly();
    }
  }

  try {
    await startRecipeAiAudioFallback();
  } catch (err) {
    stopRecipeAiAssistantStreamOnly();
    resetRecipeAiMicButtonUi();
    if (statusEl) {
      statusEl.textContent = `Mikrofon-Fehler: ${err.message || err}`;
      statusEl.className = 'text-[11px] text-rose-400';
    }
  }
}

function saveRecipeAiKeyInline() {
  const inp = document.getElementById('recipeAiKeyInput');
  const val = (inp?.value || '').trim();
  if (!val) return;
  try { localStorage.setItem(GEMINI_KEY_STORAGE, val); } catch (e) {}
  renderRecipeAiAssistantModal();
  showToast('✓ Gemini API Key gespeichert');
}

function openRecipeAiAssistantModal(recipeId, reset = true) {
  stopRecipeAiAssistantStreamOnly();
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (!rec) return;
  if (reset || raRecipeId !== recipeId) {
    raRecipeId = recipeId;
    raHistory = [];
    raProposal = null;
    raQuestionDraft = '';
    raRecordedAudioBase64 = null;
    raRecordedAudioMime = null;
  }
  renderRecipeAiAssistantModal();
}

function askRecipeAiQuickPrompt(promptText) {
  raQuestionDraft = String(promptText || '').trim();
  const inp = document.getElementById('recipeAiQuestionInput');
  if (inp) inp.value = raQuestionDraft;
  askRecipeAiAssistant();
}

function toggleRecipeAiSuggestion(idx) {
  if (!raProposal || !Array.isArray(raProposal.suggestions) || !raProposal.suggestions[idx]) return;
  raProposal.suggestions[idx].selected = !raProposal.suggestions[idx].selected;
  renderRecipeAiAssistantModal();
}

function renderRecipeAiAssistantModal() {
  const rec = (state.recipes || []).find(r => r.id === raRecipeId);
  if (!rec) return;
  const savedKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  const quickPrompts = [
    'Was passt noch gut dazu?',
    'Passt Avocado dazu?',
    'Wie bekomme ich mehr Protein rein?',
    'Was macht es frischer & würziger?'
  ];
  const selectedSuggestions = raProposal && Array.isArray(raProposal.suggestions)
    ? raProposal.suggestions.filter(s => s.selected)
    : [];

  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-white">✨ KI-Rezept-Assistent</h3>
          <p class="text-[11px] text-zinc-400 truncate">${escapeHtmlAttr(rec.name)} · ${(rec.items || []).length} Zutaten</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      ${!savedKey ? `
        <div class="rounded-2xl bg-zinc-950/80 border border-amber-500/35 p-3 space-y-2">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="text-xs font-semibold text-amber-300">🔑 Gemini API Key hinterlegen</div>
            ${renderGeminiKeyGuideTrigger('Woher bekomme ich den Key?')}
          </div>
          <div class="flex gap-1.5">
            <input id="recipeAiKeyInput" type="password" name="ff_recipe_ai_token" autocomplete="new-password" data-lpignore="true" data-1p-ignore="true" placeholder="AIzaSy…"
              class="flex-1 px-3 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-emerald-500" />
            <button type="button" onclick="saveRecipeAiKeyInline()"
              class="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
              Speichern
            </button>
          </div>
        </div>
      ` : `
        <div class="flex justify-end">${renderGeminiKeyGuideTrigger('Gemini Key · Info')}</div>
      `}

      <div class="space-y-2.5">
        <button id="recipeAiMicBtn" type="button" onclick="toggleRecipeAiVoiceRecording()"
          class="w-full py-2.5 px-3 rounded-2xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/45 text-violet-200 font-semibold text-xs flex items-center justify-center gap-2 transition">
          ${VQL_MIC_SVG}<span>Frage einsprechen</span>
        </button>

        <div class="flex flex-wrap gap-1.5">
          ${quickPrompts.map(q => {
            const safeQ = q.replace(/'/g, "\\'");
            return `
              <button type="button" onclick="askRecipeAiQuickPrompt('${safeQ}')"
                class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] text-zinc-300 hover:text-white transition">
                ${escapeHtmlAttr(q)}
              </button>
            `;
          }).join('')}
        </div>

        <form onsubmit="event.preventDefault(); askRecipeAiAssistant();" class="flex gap-2">
          <input id="recipeAiQuestionInput" type="text" value="${escapeHtmlAttr(raQuestionDraft)}"
            oninput="raQuestionDraft = this.value"
            placeholder="z. B. Passt Avocado dazu? Was passt noch?"
            class="flex-1 min-w-0 px-3 py-2 rounded-xl bg-zinc-900 border border-border text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-violet-400" />
          <button id="recipeAiAskBtn" type="submit"
            class="px-3.5 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-semibold text-xs shrink-0 transition">
            ✨ Fragen
          </button>
        </form>
        <div id="recipeAiStatus" class="text-[11px] text-zinc-400 empty:hidden"></div>
      </div>

      ${raProposal ? `
        <div class="space-y-3 pt-2 border-t border-border">
          <div class="rounded-2xl bg-zinc-900/90 border border-violet-500/30 p-3.5 space-y-1.5">
            <div class="text-[11px] font-semibold uppercase tracking-wider text-violet-300">KI-Empfehlung</div>
            <p class="text-xs text-zinc-200 leading-relaxed">${escapeHtmlAttr(raProposal.answer)}</p>
          </div>

          ${raProposal.suggestions.length > 0 ? `
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-white">Vorgeschlagene Zutaten zum Ergänzen</span>
                <span class="text-[11px] text-zinc-400">${selectedSuggestions.length}/${raProposal.suggestions.length} gewählt</span>
              </div>
              <div class="space-y-1.5">
                ${raProposal.suggestions.map((s, idx) => {
                  const kcalAdd = Math.round(((Number(s.kcal100) || 0) * (Number(s.grams) || 0)) / 100);
                  const pAdd = Math.round((((Number(s.p100) || 0) * (Number(s.grams) || 0)) / 100) * 10) / 10;
                  return `
                    <button type="button" onclick="toggleRecipeAiSuggestion(${idx})"
                      class="w-full text-left p-2.5 rounded-2xl border flex items-start gap-2.5 transition ${
                        s.selected
                          ? 'bg-emerald-500/15 border-emerald-500/45 text-white'
                          : 'bg-zinc-900/70 border-border text-zinc-400 hover:text-zinc-200'
                      }">
                      <span class="mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center text-[11px] font-bold shrink-0 ${
                        s.selected
                          ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                          : 'bg-zinc-950 border-zinc-700 text-zinc-600'
                      }">${s.selected ? '✓' : ''}</span>
                      <div class="min-w-0 flex-1">
                        <div class="flex items-center justify-between gap-2">
                          <span class="text-xs font-semibold truncate">${escapeHtmlAttr(s.name)}</span>
                          <span class="text-[11px] font-bold text-emerald-300 shrink-0">+${s.grams}g</span>
                        </div>
                        <div class="text-[10px] text-zinc-400 mt-0.5">+${kcalAdd} kcal · P ${pAdd}g${s.reason ? ` · ${escapeHtmlAttr(s.reason)}` : ''}</div>
                      </div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}

          ${Array.isArray(raProposal.updatedSteps) && raProposal.updatedSteps.length > 0 ? `
            <div class="rounded-2xl bg-zinc-950/75 border border-border p-3 space-y-2">
              <div class="text-[11px] font-semibold text-emerald-300">Ergänzte Zubereitung (${raProposal.updatedSteps.length} Schritte)</div>
              <ol class="space-y-1.5">
                ${raProposal.updatedSteps.map((st, idx) => `
                  <li class="flex items-start gap-2 text-[11px] text-zinc-300 leading-snug">
                    <span class="w-4 h-4 rounded-md bg-emerald-500/15 text-emerald-300 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">${idx + 1}</span>
                    <span>${escapeHtmlAttr(st)}</span>
                  </li>
                `).join('')}
              </ol>
            </div>
          ` : ''}

          ${(selectedSuggestions.length > 0 || (Array.isArray(raProposal.updatedSteps) && raProposal.updatedSteps.length > 0)) ? `
            <button type="button" onclick="applyRecipeAiProposal()"
              class="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs transition">
              ✓ ${selectedSuggestions.length > 0 ? `${selectedSuggestions.length} ${selectedSuggestions.length === 1 ? 'Zutat' : 'Zutaten'} &amp; Zubereitung ins Rezept übernehmen` : 'Zubereitung ins Rezept übernehmen'}
            </button>
          ` : ''}
        </div>
      ` : ''}
    </div>
  `);
}

async function askRecipeAiAssistant() {
  const rec = (state.recipes || []).find(r => r.id === raRecipeId);
  if (!rec) return;

  if (raSpeechActive || (raMediaRecorder && raMediaRecorder.state === 'recording')) {
    await toggleRecipeAiVoiceRecording();
    return;
  }

  const inp = document.getElementById('recipeAiQuestionInput');
  const question = ((inp ? inp.value : raQuestionDraft) || '').trim();
  raQuestionDraft = question;

  const statusEl = document.getElementById('recipeAiStatus');
  const askBtn = document.getElementById('recipeAiAskBtn');
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();

  if (!apiKey) {
    if (statusEl) {
      statusEl.textContent = 'Bitte zuerst oben deinen Gemini API Key speichern.';
      statusEl.className = 'text-[11px] text-rose-400';
    }
    return;
  }
  if (!question && !raRecordedAudioBase64) {
    if (statusEl) {
      statusEl.textContent = 'Bitte sprich oder tippe zuerst deine Frage zum Rezept ein.';
      statusEl.className = 'text-[11px] text-amber-300';
    }
    return;
  }

  if (askBtn) { askBtn.disabled = true; askBtn.textContent = '⏳…'; }
  if (statusEl) {
    statusEl.textContent = '⚡ KI prüft dein Rezept, passende Zutaten & Zubereitung…';
    statusEl.className = 'text-[11px] text-zinc-400';
  }

  const langLabel = appLang === 'es' ? 'Spanisch (Español)' : 'Deutsch';
  const ingredientsSummary = (rec.items || [])
    .map(it => `- ${it.grams}g ${it.name} (${Math.round(it.kcal100 || 0)} kcal/100g)`)
    .join('\n');
  const stepsSummary = Array.isArray(rec.steps) && rec.steps.length
    ? rec.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')
    : '(Noch keine Zubereitungsschritte hinterlegt)';
  const historySummary = raHistory.slice(-4)
    .map(h => `${h.role === 'user' ? 'Nutzer' : 'KI'}: ${h.text}`)
    .join('\n');

  const promptText = `Du bist ein erfahrener Koch- und Ernährungs-Assistent (Antwortsprache: ${langLabel}).
Der Nutzer kocht gerade folgendes Rezept in seiner App:
Rezeptname: "${rec.name}"
Aktuelle Zutaten (1 Portion):
${ingredientsSummary || '(keine)'}
Aktuelle Zubereitung:
${stepsSummary}
${historySummary ? `\nBisheriger Gesprächsverlauf:\n${historySummary}` : ''}
${question ? `\nFrage / Wunsch des Nutzers: "${question}"` : '\nDer Nutzer hat eine Sprachfrage angehängt – höre sie dir genau an und beantworte sie.'}

Aufgabe:
1. Beantworte in "answer" konkret, freundlich und praxisnah (2–4 Sätze), ob bzw. welche Zutaten gut zu diesem Rezept passen und warum.
2. Schlage in "suggestions" 1 bis 4 konkrete, realistische Zusatz-Zutaten für 1 Portion vor (mit exakter Gramm-Angabe "grams", realistischen Nährwerten pro 100g "kcal100", "p100", "c100", "f100" und einer kurzen Begründung "reason"). Wenn der Nutzer nach einer bestimmten Zutat fragt (z. B. Avocado) und sie gut passt, nenne diese Zutat an erster Stelle.
3. Erstelle in "updatedSteps" die vollständige, sauber formulierte Schritt-für-Schritt-Zubereitung (Array aus 3–7 kurzen Schritten), in der die bestehenden Schritte erhalten bleiben UND die vorgeschlagenen neuen Zutaten an der kulinarisch sinnvollsten Stelle nahtlos integriert sind.`;

  const parts = [{ text: promptText }];
  if (raRecordedAudioBase64) {
    parts.push({
      inlineData: {
        mimeType: raRecordedAudioMime || 'audio/webm',
        data: raRecordedAudioBase64
      }
    });
  }

  const requestBody = JSON.stringify({
    contents: [{ parts }],
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: 1400,
      responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object',
        properties: {
          answer: { type: 'string' },
          suggestions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                grams: { type: 'number' },
                kcal100: { type: 'number' },
                p100: { type: 'number' },
                c100: { type: 'number' },
                f100: { type: 'number' },
                reason: { type: 'string' }
              },
              required: ['name', 'grams', 'kcal100', 'p100', 'c100', 'f100', 'reason']
            }
          },
          updatedSteps: {
            type: 'array',
            items: { type: 'string' }
          }
        },
        required: ['answer', 'suggestions', 'updatedSteps']
      }
    }
  });

  try {
    let res = null;
    let lastError = 'Unbekannter Fehler';
    for (const model of GEMINI_FAST_MODELS_TO_TRY) {
      const controller = new AbortController();
      raAbortController = controller;
      let timedOut = false;
      const tid = setTimeout(() => { timedOut = true; try { controller.abort(); } catch (e) {} }, 22000);
      try {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
          signal: controller.signal
        });
      } catch (err) {
        clearTimeout(tid);
        if (timedOut) { lastError = `Timeout bei ${model}`; res = null; continue; }
        throw err;
      } finally {
        clearTimeout(tid);
        if (raAbortController === controller) raAbortController = null;
      }
      if (res.ok) break;
      const errData = await res.json().catch(() => ({}));
      lastError = errData.error?.message || `HTTP ${res.status}`;
      if (![404, 429, 500, 502, 503, 504].includes(res.status)) throw new Error(lastError);
      res = null;
    }
    if (!res) { geminiFlushQuotaNotice(); throw new Error(lastError); }

    const result = await res.json();
    const rawJson = extractGeminiJsonText(result);
    const data = JSON.parse(rawJson);

    raRecordedAudioBase64 = null;
    raRecordedAudioMime = null;

    const suggestions = (Array.isArray(data?.suggestions) ? data.suggestions : [])
      .map(s => ({
        name: String(s?.name || '').trim(),
        grams: Math.max(1, Math.round(Number(s?.grams) || 50)),
        kcal100: Math.max(0, Math.round(Number(s?.kcal100) || 0)),
        p100: Math.max(0, Math.round((Number(s?.p100) || 0) * 10) / 10),
        c100: Math.max(0, Math.round((Number(s?.c100) || 0) * 10) / 10),
        f100: Math.max(0, Math.round((Number(s?.f100) || 0) * 10) / 10),
        reason: String(s?.reason || '').trim(),
        selected: true
      }))
      .filter(s => s.name);

    const updatedSteps = (Array.isArray(data?.updatedSteps) ? data.updatedSteps : [])
      .map(st => String(st || '').trim())
      .filter(Boolean)
      .slice(0, 10);

    const answer = String(data?.answer || '').trim() || 'Hier sind passende Ergänzungen für dein Rezept.';
    raHistory.push({ role: 'user', text: question || '(Sprachfrage)' });
    raHistory.push({ role: 'ai', text: answer });
    raProposal = { answer, suggestions, updatedSteps };
    raQuestionDraft = '';
    renderRecipeAiAssistantModal();
  } catch (err) {
    if (statusEl) {
      statusEl.textContent = `Fehler: ${err.message || err}`;
      statusEl.className = 'text-[11px] text-rose-400';
    }
    if (askBtn) { askBtn.disabled = false; askBtn.textContent = '✨ Fragen'; }
  }
}

function applyRecipeAiProposal() {
  const rec = (state.recipes || []).find(r => r.id === raRecipeId);
  if (!rec || !raProposal) return;

  const selected = (raProposal.suggestions || []).filter(s => s.selected);
  const steps = Array.isArray(raProposal.updatedSteps) ? raProposal.updatedSteps.filter(Boolean) : [];
  if (!selected.length && !steps.length) {
    showToast('Bitte wähle mindestens eine Zutat aus.');
    return;
  }

  if (!Array.isArray(rec.items)) rec.items = [];
  const now = Date.now();
  selected.forEach((s, idx) => {
    const existing = rec.items.find(it => String(it?.name || '').trim().toLowerCase() === s.name.toLowerCase());
    if (existing) {
      existing.grams = Math.max(1, Math.round((Number(existing.grams) || 0) + s.grams));
    } else {
      rec.items.push({
        id: `it_${now}_${idx}`,
        name: s.name,
        grams: s.grams,
        kcal100: s.kcal100,
        p100: s.p100,
        c100: s.c100,
        f100: s.f100
      });
    }
  });

  if (steps.length > 0) {
    rec.steps = steps;
  }

  saveState();
  raProposal = null;
  closeModal();
  render();
  if (typeof showToast === 'function') {
    showToast(
      selected.length > 0
        ? `✓ ${selected.length} ${selected.length === 1 ? 'Zutat' : 'Zutaten'} & Zubereitung ins Rezept übernommen`
        : '✓ Zubereitung aktualisiert'
    );
  }
}

function renderRecipesTab() {
  if (editingRecipe) {
    const tot = calcRecipeTotals(editingRecipe);
    const nameSuggestions = suggestRecipeNames(editingRecipe.items);
    const editRating = getRecipeRating(editingRecipe);
    const editTags = getRecipeTags(editingRecipe);
    const tagChoices = [...new Set([...RECIPE_TAG_PRESETS, ...editTags])];
    return `
      <div class="bg-card border border-border rounded-3xl p-4 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-semibold text-white">Rezept-Baukasten</h2>
          <button onclick="editingRecipe=null; render();" class="text-xs text-zinc-400 hover:text-white">Abbrechen</button>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs text-zinc-400">Rezeptname</label>
          <input id="rec-name-input" type="text" name="ff_recipe_title" autocomplete="off" data-lpignore="true" data-1p-ignore="true" value="${String(editingRecipe.name || '').replace(/"/g, '&quot;')}"
            oninput="editingRecipe.name = this.value; editingRecipe._autoNamed = false;"
            class="w-full mt-1 px-3.5 py-2.5 rounded-2xl bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-emerald-500" />
          ${nameSuggestions.length > 0 ? `
            <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span class="text-[10px] text-zinc-500">💡 Vorschlag:</span>
              ${nameSuggestions.map(sug => `
                <button type="button" onclick="applySuggestedRecipeName('${sug.replace(/'/g, "\\'").replace(/"/g, '&quot;')}')"
                  class="px-2 py-0.5 rounded-lg text-[11px] border transition ${
                    editingRecipe.name === sug
                      ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300 font-medium'
                      : 'bg-zinc-900 hover:bg-zinc-800 border-border text-zinc-300'
                  }">${sug}</button>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <!-- Bewertung & Tags im Rezept-Editor -->
        <div class="rounded-2xl bg-zinc-950/70 border border-border p-3 space-y-2.5">
          ${typeof recipeEditorFavRowHtml === 'function' ? recipeEditorFavRowHtml(editingRecipe) : ''}
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-medium text-zinc-300">Bewertung</span>
            ${renderRecipeStarsHtml(editRating, 'setEditingRecipeRating(__N__)')}
          </div>
          <div class="space-y-1.5">
            <div class="text-xs font-medium text-zinc-300">Tags</div>
            <div class="flex flex-wrap gap-1.5">
              ${tagChoices.map(tag => {
                const isOn = editTags.some(t => t.toLowerCase() === tag.toLowerCase());
                const safe = tag.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                return `
                  <button type="button" onclick="toggleEditingRecipeTag('${safe}')"
                    class="px-2.5 py-1 rounded-xl text-[11px] font-medium border transition ${
                      isOn
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                        : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200'
                    }">
                    ${isOn ? '✓ ' : '+ '}${escapeHtmlAttr(tag)}
                  </button>
                `;
              }).join('')}
            </div>
            <div class="flex gap-1.5 pt-0.5">
              <input id="rec-custom-tag-input" type="text" placeholder="Eigenes Tag hinzufügen…"
                onkeydown="if(event.key==='Enter'){event.preventDefault(); addCustomEditingRecipeTag();}"
                class="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500" />
              <button type="button" onclick="addCustomEditingRecipeTag()" class="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 font-medium shrink-0">
                + Tag
              </button>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-4 gap-2 bg-zinc-900/90 border border-border rounded-2xl p-3 text-center">
          <div>
            <div class="text-[10px] text-zinc-400">Kalorien</div>
            <div class="text-sm font-bold text-emerald-400">${Math.round(tot.kcal)}</div>
          </div>
          <div>
            <div class="text-[10px] text-zinc-400">Protein</div>
            <div class="text-sm font-bold text-sky-400">${Math.round(tot.p)}g</div>
          </div>
          <div>
            <div class="text-[10px] text-zinc-400">Carbs</div>
            <div class="text-sm font-bold text-amber-400">${Math.round(tot.c)}g</div>
          </div>
          <div>
            <div class="text-[10px] text-zinc-400">Fett</div>
            <div class="text-sm font-bold text-rose-400">${Math.round(tot.f)}g</div>
          </div>
        </div>

        ${editingRecipe.summary || (Array.isArray(editingRecipe.steps) && editingRecipe.steps.length) ? `
          <div class="rounded-2xl bg-zinc-950/70 border border-border p-3 space-y-2">
            ${editingRecipe.summary || editingRecipe.prepMinutes ? `
              <div class="text-xs text-zinc-200 leading-snug">
                ${editingRecipe.prepMinutes ? `<span class="inline-block px-1.5 py-0.5 mr-1 rounded-md bg-zinc-800 text-zinc-200 text-[10px] font-semibold">⏱️ ${editingRecipe.prepMinutes} Min.</span>` : ''}${escapeHtmlAttr(editingRecipe.summary || '')}
              </div>
            ` : ''}
            ${Array.isArray(editingRecipe.steps) && editingRecipe.steps.length ? `
              <ol class="list-decimal list-inside space-y-1 text-[11px] text-zinc-300">
                ${editingRecipe.steps.map(st => `<li>${escapeHtmlAttr(st)}</li>`).join('')}
              </ol>
            ` : ''}
            ${renderRecipeReferenceLinksHtml(editingRecipe.name, editingRecipe.searchQuery)}
          </div>
        ` : ''}

        <div class="space-y-2.5">
          <div class="text-xs font-semibold text-zinc-300">Zutaten (${editingRecipe.items.length})</div>
          ${editingRecipe.items.map((it, idx) => {
            const step = Number(it.grams) <= 25 ? 5 : 10;
            return `
            <div class="bg-zinc-900 border border-border rounded-2xl p-3 space-y-2">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <div class="text-xs font-semibold text-white leading-snug">${escapeHtmlAttr(it.name)}</div>
                  <div class="text-[11px] text-zinc-400 mt-0.5">${Math.round(it.kcal100 * it.grams / 100)} kcal · P ${Math.round(it.p100 * it.grams / 100)}g · C ${Math.round(it.c100 * it.grams / 100)}g · F ${Math.round(it.f100 * it.grams / 100)}g</div>
                </div>
                <button onclick="removeRecipeItem(${idx})" class="w-8 h-8 shrink-0 flex items-center justify-center rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400" title="Entfernen">
                  ${uiIcon('trash')}
                </button>
              </div>
              <div class="flex items-center gap-1.5">
                <button type="button" onclick="updateRecipeItemGrams(${idx}, Math.max(1, ${(Number(it.grams) || 0) - step}))"
                  class="px-2.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-300">−${step}</button>
                <div class="flex-1 flex items-center gap-1.5 bg-zinc-950 border border-zinc-700 focus-within:border-emerald-500 rounded-xl px-3 py-1.5">
                  <input id="rec-ing-grams-${idx}" type="number" inputmode="decimal" value="${it.grams}" min="1"
                    onkeydown="if(event.key==='Enter'){event.preventDefault(); confirmRecipeItemGrams(${idx});}"
                    class="w-full bg-transparent text-sm font-semibold text-white text-center focus:outline-none" />
                  <span class="text-xs font-medium text-zinc-400 shrink-0">g</span>
                </div>
                <button type="button" onclick="updateRecipeItemGrams(${idx}, ${(Number(it.grams) || 0) + step})"
                  class="px-2.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-300">+${step}</button>
                <button type="button" onclick="confirmRecipeItemGrams(${idx})" title="Gramm-Angabe übernehmen" aria-label="Übernehmen"
                  class="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold shrink-0 transition">✓</button>
              </div>
            </div>
          `;
          }).join('')}
        </div>

        <div class="pt-2 border-t border-border space-y-2.5">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="text-xs font-semibold text-zinc-300">Zutat hinzufügen</div>
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="openVoiceRecipeModal(true)"
                class="px-3 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-violet-300 text-xs font-semibold flex items-center gap-1.5 transition">
                ${uiIcon('mic')}<span>Einsprechen</span>
              </button>
              <button type="button" onclick="openBarcodeModal()"
                class="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 text-xs font-semibold flex items-center gap-1.5 transition">
                ${uiIcon('barcode')}<span>Barcode</span>
              </button>
            </div>
          </div>
          <div class="relative flex items-center min-w-0">
            <span class="pointer-events-none absolute left-3.5 text-zinc-500 flex items-center">${uiIcon('search', 'w-4 h-4')}</span>
            <input id="builder-search-input" type="search" name="ff_ingredient_lookup" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" enterkeyhint="search" placeholder="Zutat eintippen (z. B. rote Zwiebeln, Olivenöl, Tofu…)"
              oninput="renderFoodSuggestions('builder', this.value)"
              onkeydown="if(event.key==='Enter'){event.preventDefault(); runBuilderSearch();}"
              class="w-full min-w-0 pl-10 pr-3.5 py-3 rounded-2xl bg-zinc-900 border border-zinc-700 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition" />
          </div>
          <div id="builder-search-suggestions" class="flex flex-wrap gap-1.5"></div>
          <div id="builder-search-results" class="space-y-2 max-h-64 overflow-y-auto"></div>
        </div>

        <div id="rec-validation-error" class="hidden rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-300 font-medium"></div>

        <div class="flex gap-2 pt-2">
          <button onclick="saveEditedRecipe(false)" class="flex-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs">
            Speichern
          </button>
          <button onclick="saveEditedRecipe(true)" class="px-3.5 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium text-xs">
            Als Kopie
          </button>
        </div>
      </div>
    `;
  }

  if (viewingRecipeId) {
    const detailRec = (state.recipes || []).find(r => r.id === viewingRecipeId);
    if (detailRec) {
      return renderRecipeDetailPage(detailRec);
    }
    viewingRecipeId = null;
  }

  const allUsedTags = [...new Set((state.recipes || []).flatMap(r => getRecipeTags(r)))];
  if (selectedRecipeTagFilter !== 'all' && !allUsedTags.some(t => t.toLowerCase() === selectedRecipeTagFilter.toLowerCase())) {
    selectedRecipeTagFilter = 'all';
  }
  const filteredRecipes = (state.recipes || []).filter(rec => {
    if (selectedRecipeTagFilter === 'all') return true;
    return getRecipeTags(rec).some(t => t.toLowerCase() === selectedRecipeTagFilter.toLowerCase());
  });
  const displayRecipes = [...filteredRecipes];
  if (selectedRecipeSort === 'rating') {
    displayRecipes.sort((a, b) => getRecipeRating(b) - getRecipeRating(a) || getRecipeEatenCount(b) - getRecipeEatenCount(a));
  } else if (selectedRecipeSort === 'eaten') {
    displayRecipes.sort((a, b) => getRecipeEatenCount(b) - getRecipeEatenCount(a) || getRecipeRating(b) - getRecipeRating(a));
  }
  // „Mit Vorräten kochbar“: lokal nach Deckungsgrad filtern und sortieren (recipe-extras.js)
  const shownRecipes = typeof recipeStockSort === 'function' ? recipeStockSort(displayRecipes) : displayRecipes;

  return `
    <div id="sec-food-recipes" class="space-y-3">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-1.5">
          <h2 class="text-base font-semibold text-white">Meine Rezepte</h2>
          ${renderInfoBtn("openSectionInfoModal('recipes')", 'Info zu Meine Rezepte')}
        </div>
        <div class="flex items-center gap-1.5">
          <button onclick="openVoiceRecipeModal(false)" class="px-3 py-2 rounded-2xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-violet-300 font-semibold text-xs flex items-center gap-1.5 transition">
            ${uiIcon('mic')}<span>Diktieren</span>
          </button>
          <button onclick="startNewRecipe()" class="px-3.5 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs">
            + Neues Rezept
          </button>
        </div>
      </div>

      ${typeof recipeStockToolbarHtml === 'function' ? recipeStockToolbarHtml() : ''}

      ${(state.recipes || []).length > 0 ? `
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div class="flex flex-wrap gap-1.5">
            <button type="button" onclick="setRecipeTagFilter('all')"
              class="px-2.5 py-1 rounded-xl text-[11px] font-medium border transition ${
                selectedRecipeTagFilter === 'all'
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200'
              }">Alle (${state.recipes.length})</button>
            ${allUsedTags.map(tag => {
              const safe = tag.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
              const active = selectedRecipeTagFilter.toLowerCase() === tag.toLowerCase();
              return `
                <button type="button" onclick="setRecipeTagFilter('${safe}')"
                  class="px-2.5 py-1 rounded-xl text-[11px] font-medium border transition ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200'
                  }">#${escapeHtmlAttr(tag)}</button>
              `;
            }).join('')}
          </div>
          <div class="flex items-center gap-1 shrink-0">
            ${[
              { id: 'default', label: 'Standard' },
              { id: 'rating', label: '★ Top' },
              { id: 'eaten', label: 'Häufig' }
            ].map(s => `
              <button type="button" onclick="setRecipeSort('${s.id}')"
                class="px-2 py-1 rounded-lg text-[10px] font-semibold border transition ${
                  selectedRecipeSort === s.id
                    ? 'bg-zinc-800 border-zinc-600 text-white'
                    : 'bg-zinc-950 border-border text-zinc-500 hover:text-zinc-300'
                }">${s.label}</button>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${shownRecipes.map(rec => {
        const tot = calcRecipeTotals(rec);
        const rating = getRecipeRating(rec);
        const tags = getRecipeTags(rec);
        const eatenCount = getRecipeEatenCount(rec);
        const photos = getRecipePhotos(rec);
        return `
          <div class="bg-card border border-border hover:border-zinc-700 rounded-3xl p-4 space-y-2.5 transition">
            <div class="flex items-start justify-between gap-2.5">
              ${photos.length > 0 ? `
                <button type="button" onclick="openRecipeDetail('${rec.id}')" class="w-14 h-14 rounded-2xl overflow-hidden border border-border shrink-0 bg-zinc-950">
                  <img src="${photos[0].dataUrl}" alt="${escapeHtmlAttr(rec.name)}" class="w-full h-full object-cover" />
                </button>
              ` : ''}
              <div class="min-w-0 flex-1">
                <button type="button" onclick="openRecipeDetail('${rec.id}')" class="w-full text-left group">
                  <div class="flex items-center gap-1.5">
                    <h3 class="text-sm font-semibold text-white group-hover:text-emerald-300 truncate transition">${escapeHtmlAttr(rec.name)}</h3>
                    <span class="text-[11px] text-zinc-500 group-hover:text-emerald-400 shrink-0 transition">›</span>
                  </div>
                  <p class="text-xs text-zinc-400 mt-0.5">
                    ${Math.round(tot.kcal)} kcal · P ${Math.round(tot.p)}g · ${(rec.items || []).length} Zutaten
                  </p>
                </button>
                ${typeof recipeStockBadgeHtml === 'function' ? `<div class="mt-1.5">${recipeStockBadgeHtml(rec)}</div>` : ''}
                <div class="flex items-center flex-wrap gap-2 mt-1.5">
                  ${renderRecipeStarsHtml(rating, `rateRecipeById('${rec.id}', __N__)`)}
                  <span class="px-2 py-0.5 rounded-lg bg-zinc-900 border border-border text-[10px] font-medium ${eatenCount > 0 ? 'text-emerald-300 border-emerald-500/30' : 'text-zinc-500'}">
                    ${eatenCount}× gegessen
                  </span>
                  ${photos.length > 0 ? `
                    <button type="button" onclick="openRecipeDetail('${rec.id}')" data-photo-count="${photos.length}"
                      class="px-2 py-0.5 rounded-lg bg-zinc-900 border border-border text-[10px] font-medium text-zinc-300 inline-flex items-center gap-1">
                      ${uiIcon('camera', 'w-3 h-3')}<span>${photos.length}</span>
                    </button>
                  ` : ''}
                </div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                ${typeof recipeFavBtn === 'function' ? recipeFavBtn(rec) : ''}
                <button onclick="logRecipeToDay('${rec.id}', 1)" title="Heute loggen" aria-label="Heute loggen"
                  class="w-8 h-8 flex items-center justify-center rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 transition">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 5v14M5 12h14"/>
                  </svg>
                </button>
                <button onclick="editRecipeById('${rec.id}')" title="Rezept anpassen" aria-label="Rezept anpassen"
                  class="w-8 h-8 flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 hover:text-white transition">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
                    <path d="m15 5 4 4"/>
                  </svg>
                </button>
                <button onclick="deleteRecipeById('${rec.id}')" title="Rezept löschen" aria-label="Rezept löschen"
                  class="w-8 h-8 flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-rose-500/15 border border-border hover:border-rose-500/30 text-zinc-400 hover:text-rose-400 transition">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 6h18"/>
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                  </svg>
                </button>
              </div>
            </div>

            ${tags.length > 0 ? `
              <div class="flex flex-wrap items-center gap-1.5">
                ${tags.map(tag => `
                  <button type="button" onclick="setRecipeTagFilter('${tag.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}')"
                    class="px-2 py-0.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-[10px] font-medium text-emerald-300 transition">
                    #${escapeHtmlAttr(tag)}
                  </button>
                `).join('')}
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

let editingSnackId = null;

function ensureSnacksArray() {
  if (!Array.isArray(state.snacks)) state.snacks = [];
  return state.snacks;
}

function addSnackItem(snackObj) {
  const snacks = ensureSnacksArray();
  const cleanName = String(snackObj?.name || '').trim();
  if (!cleanName) return null;
  const grams = Math.max(1, Math.round(Number(snackObj.grams) || suggestDefaultGrams(cleanName) || 50));
  const item = {
    id: 'snk_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    name: cleanName,
    grams,
    ...(snackObj.unit === 'ml' ? { unit: 'ml' } : {}),
    ...(snackObj.ean ? { ean: String(snackObj.ean) } : {}),
    kcal100: Math.max(0, Math.round(Number(snackObj.kcal100) || 0)),
    p100: Math.max(0, Math.round((Number(snackObj.p100) || 0) * 10) / 10),
    c100: Math.max(0, Math.round((Number(snackObj.c100) || 0) * 10) / 10),
    f100: Math.max(0, Math.round((Number(snackObj.f100) || 0) * 10) / 10)
  };
  snacks.unshift(item);
  // Jede Schnellerfassung erzeugt automatisch einen Artikelstammsatz (bestehender Artikel wird nur wiederverwendet)
  snackEnsureMasterItem(item);
  saveState();
  return item;
}

// Legt zum Snack einen Artikelstammsatz an (nur bei aktiver Warenwirtschaft). Rückgabe: true, wenn ein neuer Artikel entstand.
function snackEnsureMasterItem(snack) {
  if (!snack || !snack.name) return false;
  // Materialstamm immer (auch ohne Inventar-Modul), inkl. Barcode aus dem Scan
  if (typeof resolveOrCreateMaterial === 'function') {
    try {
      resolveOrCreateMaterial({ name: snack.name, barcode: snack.ean, unit: snack.unit, per100: snack });
    } catch (e) {}
  }
  if (typeof invEnabled !== 'function' || !invEnabled() || typeof invEnsureDirectItem !== 'function') return false;
  try {
    const before = Object.keys(state.inventory || {}).length;
    const k = invEnsureDirectItem({
      name: snack.name, unit: snack.unit === 'ml' ? 'ml' : 'g',
      grams: 100, kcal: snack.kcal100, p: snack.p100, c: snack.c100, f: snack.f100
    });
    const it = state.inventory[k];
    if (it && it.nutr && it.nutr.auto) it.nutr.src = 'Schnellerfassung';
    return Object.keys(state.inventory).length > before;
  } catch (e) {
    console.warn('Artikelstammsatz für Snack fehlgeschlagen', e);
    return false;
  }
}

// Einmalige Nachpflege: bestehende Snacks bekommen nachträglich einen Stammsatz.
// Läuft nur bei aktiver Warenwirtschaft und genau einmal (Flag), damit bewusst gelöschte Artikel nicht wiederkommen.
function snackBackfillMasterItems() {
  if (typeof invEnabled !== 'function' || !invEnabled()) return 0;
  if (!state.settings || state.settings.snackItemsBackfilled === true) return 0;
  let created = 0;
  ensureSnacksArray().forEach(s => { if (snackEnsureMasterItem(s)) created++; });
  state.settings.snackItemsBackfilled = true;
  saveState();
  if (created && typeof showToast === 'function') showToast(`📦 ${created} Snack${created === 1 ? '' : 's'} als Artikelstammsatz angelegt`);
  return created;
}
document.addEventListener('DOMContentLoaded', () => { snackBackfillMasterItems(); });

function renderSnackSearchResults(items, isLoadingMore = false) {
  const box = document.getElementById('snack-search-results');
  if (!box) return;
  if (!items || !items.length) {
    box.innerHTML = isLoadingMore
      ? `<div class="text-[11px] text-zinc-400 py-1.5">⏳ Suche passende Einträge…</div>`
      : `<div class="text-xs text-zinc-500 py-2">Keine Treffer gefunden.</div>`;
    return;
  }
  box.innerHTML = items.map((it, idx) => {
    const defG = it.defaultGrams || suggestDefaultGrams(it.name);
    const estKcal = Math.round((it.kcal100 * defG) / 100);
    return `
      <button type="button" onclick="addCachedFoodToSnacks(${idx})"
        class="w-full text-left flex items-center justify-between bg-zinc-900/90 hover:bg-zinc-800/90 border border-border hover:border-amber-500/40 rounded-xl px-3 py-2 text-xs gap-2 transition">
        <div class="min-w-0 flex-1">
          <div class="font-medium text-zinc-200 truncate">${escapeHtmlAttr(it.name)}</div>
          <div class="text-[10px] text-zinc-400">${estKcal} kcal / ${defG}g (${it.kcal100} kcal/100g · P ${it.p100}g · ${escapeHtmlAttr(it.source || '')})</div>
        </div>
        <span class="px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/35 shrink-0 font-semibold text-[11px]">
          + ${defG}g
        </span>
      </button>
    `;
  }).join('') + (isLoadingMore ? `<div class="text-[10px] text-zinc-500 text-center py-1">⏳ Lade weitere Online-Treffer…</div>` : '');
}

async function runSnackSearch(isAuto = false) {
  const inp = document.getElementById('snack-search-input');
  const box = document.getElementById('snack-search-results');
  if (!inp || !box) return;
  if (liveSearchTimers.snack) {
    clearTimeout(liveSearchTimers.snack);
    liveSearchTimers.snack = null;
  }
  const q = inp.value.trim();
  if (q.length < 2) {
    box.innerHTML = isAuto ? '' : `<div class="text-xs text-zinc-500 py-1.5">Bitte mindestens 2 Zeichen eingeben.</div>`;
    return;
  }

  const seq = (liveSearchSeq.snack || 0) + 1;
  liveSearchSeq.snack = seq;
  if (liveSearchControllers.snack) {
    try { liveSearchControllers.snack.abort(); } catch (e) {}
  }
  const controller = new AbortController();
  liveSearchControllers.snack = controller;

  const localHits = getLocalFoodMatches(q);
  if (localHits.length) {
    searchResultsCache = localHits;
    renderSnackSearchResults(localHits, true);
  } else {
    box.innerHTML = `<div class="text-[11px] text-zinc-400 py-1.5">⏳ Suche läuft…</div>`;
  }

  const items = await searchFoodsLive(q, controller.signal);
  if (seq !== liveSearchSeq.snack || items === null) return;
  if (liveSearchControllers.snack === controller) liveSearchControllers.snack = null;
  renderSnackSearchResults(items, false);
}

function addCachedFoodToSnacks(idx) {
  const food = searchResultsCache[idx];
  if (!food) return;
  if (!confirmPastDayEdit()) return;
  const grams = food.defaultGrams || suggestDefaultGrams(food.name);
  const saved = addSnackItem({
    name: food.name,
    grams,
    kcal100: food.kcal100,
    p100: food.p100,
    c100: food.c100,
    f100: food.f100
  });
  render();
  if (saved && typeof showToast === 'function') {
    showToast(`🍫 „${saved.name}“ gespeichert — per + in die Bilanz loggen`);
  }
}

function logSnackToDay(snackId) {
  const snack = ensureSnacksArray().find(s => s.id === snackId);
  if (!snack) return;
  const g = Math.max(1, Number(snack.grams) || 50);
  const amtLabel = typeof formatScannedAmountLabel === 'function'
    ? formatScannedAmountLabel(g, snack.unit === 'ml' ? 'ml' : 'g')
    : `${g}g`;
  const factor = g / 100;
  const log = ensureDayLog(state.selectedDate);
  log.entries.push({
    id: 'ent_' + Date.now(),
    name: `${snack.name} (${amtLabel})`,
    kcal: Math.round(snack.kcal100 * factor),
    p: Math.round(snack.p100 * factor * 10) / 10,
    c: Math.round(snack.c100 * factor * 10) / 10,
    f: Math.round(snack.f100 * factor * 10) / 10
  });
  invHook(log, [{ name: snack.name, grams: g }]);
  saveState();
  render();
  if (typeof showToast === 'function') {
    showToast(`✓ „${snack.name} (${amtLabel})“ in die Tagesbilanz übernommen`);
  }
}

function toggleEditSnackGrams(snackId) {
  editingSnackId = editingSnackId === snackId ? null : snackId;
  render();
}

function updateSnackGrams(snackId, newGrams) {
  const snack = ensureSnacksArray().find(s => s.id === snackId);
  if (!snack) return;
  snack.grams = Math.max(1, Math.round(Number(newGrams) || 50));
  saveState();
  render();
}

function confirmSnackGrams(snackId) {
  const inp = document.getElementById(`snack-grams-${snackId}`);
  if (inp) {
    updateSnackGrams(snackId, inp.value);
  }
  editingSnackId = null;
  render();
  if (typeof showToast === 'function') showToast('✓ Snack-Menge aktualisiert');
}

function deleteSnackById(snackId) {
  const snacks = ensureSnacksArray();
  const snack = snacks.find(s => s.id === snackId);
  if (!snack) return;
  showConfirmDialog({
    title: 'Snack entfernen?',
    message: 'Der Eintrag verschwindet aus deiner Schnellerfassung.',
    detail: snack.name,
    confirmLabel: 'Entfernen', cancelLabel: 'Behalten', icon: '🗑️', danger: true,
    onConfirm: () => {
      state.snacks = snacks.filter(s => s.id !== snackId);
      markDeletedId(snackId);
      if (editingSnackId === snackId) editingSnackId = null;
      saveState();
      render();
    }
  });
}

function renderSnacksSection() {
  const snacks = ensureSnacksArray();
  return `
    <section id="sec-food-snacks" class="bg-card border border-amber-500/25 rounded-3xl p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">
          <h2 class="text-base font-semibold text-white">Schnellerfassung</h2>
          ${renderInfoBtn("openSectionInfoModal('snacks')", 'Info zu Schnellerfassung')}
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <div class="flex gap-1.5 min-w-0">
          <button type="button" onclick="openAiMealModal('camera')" aria-label="Essen fotografieren und per KI analysieren"
            class="flex-1 min-w-0 px-3 py-2.5 rounded-2xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition">
            ${uiIcon('camera')}<span class="truncate">Foto per KI</span>
          </button>
          <button type="button" onclick="openAiMealModal('gallery')" title="Foto aus Galerie wählen" aria-label="Foto aus Galerie per KI analysieren"
            class="w-11 shrink-0 flex items-center justify-center rounded-2xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 transition">
            ${uiIcon('image', 'w-4 h-4')}
          </button>
        </div>
        <button type="button" onclick="openBarcodeModal('snack')"
          class="px-3 py-2.5 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition">
          ${uiIcon('barcode')}<span class="truncate">Barcode</span>
        </button>
      </div>

      <div class="space-y-2.5">
        <div class="relative flex items-center min-w-0">
          <span class="pointer-events-none absolute left-3.5 text-zinc-500 flex items-center">${uiIcon('search', 'w-4 h-4')}</span>
          <input id="snack-search-input" type="search" name="ff_snack_lookup" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" enterkeyhint="search" placeholder="Snack eintippen (z. B. Snickers, Proteinriegel, Apfel…)"
            oninput="renderFoodSuggestions('snack', this.value)"
            onkeydown="if(event.key==='Enter'){event.preventDefault(); runSnackSearch();}"
            class="w-full min-w-0 pl-10 pr-3.5 py-3 rounded-2xl bg-zinc-900 border border-zinc-700 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition" />
        </div>
        <div id="snack-search-suggestions" class="flex flex-wrap gap-1.5"></div>
        <div id="snack-search-results" class="space-y-2 max-h-64 overflow-y-auto"></div>
      </div>

      ${snacks.length > 0 ? `
        <div class="space-y-2 pt-2 border-t border-border">
          ${snacks.map(s => {
            const g = Math.max(1, Number(s.grams) || 50);
            const factor = g / 100;
            const kcal = Math.round(s.kcal100 * factor);
            const p = Math.round(s.p100 * factor * 10) / 10;
            const c = Math.round(s.c100 * factor * 10) / 10;
            const f = Math.round(s.f100 * factor * 10) / 10;
            const step = s.unit === 'ml' ? (g <= 100 ? 25 : 50) : (g <= 25 ? 5 : 10);
            const snackAmtLabel = typeof formatScannedAmountLabel === 'function'
              ? formatScannedAmountLabel(g, s.unit === 'ml' ? 'ml' : 'g')
              : `${g}g`;
            const isEditing = editingSnackId === s.id;
            return `
              <div class="bg-zinc-900/90 border border-border rounded-2xl p-3 space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="min-w-0 flex-1">
                    <div class="text-xs font-semibold text-white truncate">${escapeHtmlAttr(s.name)}</div>
                    <div class="text-[11px] text-zinc-400 mt-0.5">
                      <span class="text-amber-300 font-medium">${snackAmtLabel}</span> · ${kcal} kcal · P ${p}g · C ${c}g · F ${f}g
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <button type="button" onclick="logSnackToDay('${s.id}')" title="Konsumiert → in Tagesbilanz loggen" aria-label="Snack in Tagesbilanz loggen"
                      class="w-8 h-8 flex items-center justify-center rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-400 transition">
                      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 5v14M5 12h14"/>
                      </svg>
                    </button>
                    <button type="button" onclick="toggleEditSnackGrams('${s.id}')" title="Portionsgröße ändern" aria-label="Portionsgröße ändern"
                      class="w-8 h-8 flex items-center justify-center rounded-xl border transition ${
                        isEditing
                          ? 'bg-amber-500/20 border-amber-500/45 text-amber-300'
                          : 'bg-zinc-950 hover:bg-zinc-800 border-border text-zinc-400 hover:text-white'
                      }">
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
                        <path d="m15 5 4 4"/>
                      </svg>
                    </button>
                    <button type="button" onclick="deleteSnackById('${s.id}')" title="Snack löschen" aria-label="Snack löschen"
                      class="w-8 h-8 flex items-center justify-center rounded-xl bg-zinc-950 hover:bg-rose-500/15 border border-border hover:border-rose-500/30 text-zinc-400 hover:text-rose-400 transition">
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M3 6h18"/>
                        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                      </svg>
                    </button>
                  </div>
                </div>
                ${isEditing ? `
                  <div class="flex items-center gap-1.5 pt-1 border-t border-zinc-800">
                    <button type="button" onclick="updateSnackGrams('${s.id}', Math.max(1, ${g - step}))"
                      class="px-2.5 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-300">−${step}</button>
                    <div class="flex-1 flex items-center gap-1 bg-zinc-950 border border-zinc-700 focus-within:border-amber-400 rounded-xl px-2.5 py-1">
                      <input id="snack-grams-${s.id}" type="number" inputmode="decimal" value="${g}" min="1"
                        onkeydown="if(event.key==='Enter'){event.preventDefault(); confirmSnackGrams('${s.id}');}"
                        class="w-full bg-transparent text-xs font-semibold text-white text-center focus:outline-none" />
                      <span class="text-[11px] text-zinc-400 shrink-0">${s.unit === 'ml' ? 'ml' : 'g'}</span>
                    </div>
                    <button type="button" onclick="updateSnackGrams('${s.id}', ${g + step})"
                      class="px-2.5 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-300">+${step}</button>
                    <button type="button" onclick="confirmSnackGrams('${s.id}')" title="Übernehmen"
                      class="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold shrink-0 transition">✓</button>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <p class="text-[11px] text-zinc-500 pt-1">Noch keine Snacks gespeichert – suche oben nach einem Snack oder scanne einen Barcode.</p>
      `}
    </section>
  `;
}

// ---------- PERSONALISIERTER ERNÄHRUNGSPLAN & AUTOMATISCHE EINKAUFSLISTE ----------
let selectedMealPlanDate = null;
let shoppingRecipeCounts = {};

function ensureMealPlan() {
  if (!state.mealPlan || typeof state.mealPlan !== 'object' || !state.mealPlan.days || typeof state.mealPlan.days !== 'object') {
    state.mealPlan = { days: {} };
  }
  return state.mealPlan;
}

function ensureShoppingList() {
  if (!Array.isArray(state.shoppingList)) state.shoppingList = [];
  return state.shoppingList;
}

function ensureShoppingHistory() {
  if (!Array.isArray(state.shoppingHistory)) state.shoppingHistory = [];
  return state.shoppingHistory;
}

function recordShoppingHistoryItem(rawItem, incrementCount = true) {
  const cleanName = String(rawItem?.name || '').trim();
  if (cleanName.length < 2) return;
  const hist = ensureShoppingHistory();
  const sug = suggestShoppingQuantity(cleanName);
  const unit = rawItem?.unit === 'Stk.' ? 'Stk.' : (rawItem?.unit === 'g' ? 'g' : sug.unit);
  const grams = Math.max(1, Math.round(Number(rawItem?.grams) || sug.amount || 1));
  const key = cleanName.toLowerCase();
  const idx = hist.findIndex(it => String(it?.name || '').trim().toLowerCase() === key);
  const nowIso = new Date().toISOString();
  if (idx >= 0) {
    const prev = hist[idx];
    const updated = {
      name: cleanName,
      grams,
      unit,
      count: incrementCount ? (Math.max(1, Number(prev.count) || 1) + 1) : Math.max(1, Number(prev.count) || 1),
      lastBoughtAt: incrementCount ? nowIso : (prev.lastBoughtAt || nowIso)
    };
    hist.splice(idx, 1);
    hist.unshift(updated);
  } else {
    hist.unshift({
      name: cleanName,
      grams,
      unit,
      count: 1,
      lastBoughtAt: nowIso
    });
  }
  if (hist.length > 30) hist.length = 30;
}

function getRecentShoppingSuggestions(limit = 12) {
  const openKeys = new Set(
    ensureShoppingList()
      .filter(it => !it.checked)
      .map(it => String(it?.name || '').trim().toLowerCase())
      .filter(Boolean)
  );
  return [...ensureShoppingHistory()]
    .filter(it => {
      const k = String(it?.name || '').trim().toLowerCase();
      return k.length >= 2 && !openKeys.has(k);
    })
    .sort((a, b) => parseSyncTs(b.lastBoughtAt) - parseSyncTs(a.lastBoughtAt) || (b.count || 0) - (a.count || 0))
    .slice(0, limit);
}

function readdRecentShoppingItem(name, amount, unit) {
  const cleanName = String(name || '').trim();
  if (!cleanName) return;
  const sug = suggestShoppingQuantity(cleanName);
  const finalUnit = unit === 'Stk.' || unit === 'g' ? unit : sug.unit;
  const finalAmount = Math.max(1, Math.round(Number(amount) || sug.amount || 1));
  mergeIngredientsIntoShoppingList([{ name: cleanName, grams: finalAmount, unit: finalUnit }], 'Zuletzt gekauft');
  openShoppingListModal();
  const qtyLabel = finalUnit === 'Stk.' ? `${finalAmount} Stk.` : `${finalAmount}g`;
  showToast(`✓ ${qtyLabel} ${cleanName} wieder auf der Einkaufsliste`);
}

function getMealPlanDates(count = 7) {
  const out = [];
  const start = new Date(getTodayStr() + 'T12:00:00');
  const wdDe = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const wdEs = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  for (let i = 0; i < count; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const dateStr = formatDateStr(d);
    out.push({
      dateStr,
      label: i === 0 ? (appLang === 'es' ? 'Hoy' : 'Heute') : (appLang === 'es' ? wdEs[d.getDay()] : wdDe[d.getDay()]),
      shortDate: `${d.getDate()}.${d.getMonth() + 1}.`
    });
  }
  return out;
}

function getPlannedMealsForDate(dateStr) {
  const mp = ensureMealPlan();
  if (!Array.isArray(mp.days[dateStr])) return [];
  return mp.days[dateStr];
}

function calcPlannedDayTotals(dateStr) {
  return getPlannedMealsForDate(dateStr).reduce((acc, m) => ({
    kcal: acc.kcal + (Number(m.kcal) || 0),
    p: acc.p + (Number(m.p) || 0),
    c: acc.c + (Number(m.c) || 0),
    f: acc.f + (Number(m.f) || 0)
  }), { kcal: 0, p: 0, c: 0, f: 0 });
}

function addRecipeToMealPlan(dateStr, recipeId, keepModalOpen = true) {
  const rec = (state.recipes || []).find(r => r.id === recipeId);
  if (!rec) return;
  const tot = calcRecipeTotals(rec);
  const mp = ensureMealPlan();
  if (!Array.isArray(mp.days[dateStr])) mp.days[dateStr] = [];
  mp.days[dateStr].push({
    id: 'mp_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    kind: 'recipe',
    refId: rec.id,
    name: rec.name,
    kcal: Math.round(tot.kcal),
    p: Math.round(tot.p * 10) / 10,
    c: Math.round(tot.c * 10) / 10,
    f: Math.round(tot.f * 10) / 10,
    items: (rec.items || []).map(it => ({ name: it.name, grams: Math.max(1, Math.round(Number(it.grams) || 100)) }))
  });
  saveState();
  render();
  if (keepModalOpen) openMealPlanModal(dateStr);
}

function addSnackToMealPlan(dateStr, snackId, keepModalOpen = true) {
  const sn = ensureSnacksArray().find(s => s.id === snackId);
  if (!sn) return;
  const g = Math.max(1, Math.round(Number(sn.grams) || 50));
  const factor = g / 100;
  const mp = ensureMealPlan();
  if (!Array.isArray(mp.days[dateStr])) mp.days[dateStr] = [];
  mp.days[dateStr].push({
    id: 'mp_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    kind: 'snack',
    refId: sn.id,
    name: `${sn.name} (${g}g)`,
    kcal: Math.round(sn.kcal100 * factor),
    p: Math.round(sn.p100 * factor * 10) / 10,
    c: Math.round(sn.c100 * factor * 10) / 10,
    f: Math.round(sn.f100 * factor * 10) / 10,
    items: [{ name: sn.name, grams: g }]
  });
  saveState();
  render();
  if (keepModalOpen) openMealPlanModal(dateStr);
}

function removeMealPlanItem(dateStr, itemId) {
  const mp = ensureMealPlan();
  if (!Array.isArray(mp.days[dateStr])) return;
  mp.days[dateStr] = mp.days[dateStr].filter(it => it.id !== itemId);
  if (!mp.days[dateStr].length) delete mp.days[dateStr];
  markDeletedId(itemId);
  saveState();
  render();
  openMealPlanModal(dateStr);
}

function logMealPlanItemToDay(dateStr, itemId) {
  const item = getPlannedMealsForDate(dateStr).find(it => it.id === itemId);
  if (!item) return;
  const log = ensureDayLog(dateStr);
  const matchedRec = (item.kind === 'recipe' && item.refId)
    ? (state.recipes || []).find(r => r.id === item.refId)
    : null;
  const prevCount = matchedRec ? getRecipeEatenCount(matchedRec) : 0;
  log.entries.push({
    id: 'ent_' + Date.now(),
    ...(matchedRec ? { recipeId: matchedRec.id } : {}),
    name: item.name,
    kcal: Math.round(Number(item.kcal) || 0),
    p: Math.round((Number(item.p) || 0) * 10) / 10,
    c: Math.round((Number(item.c) || 0) * 10) / 10,
    f: Math.round((Number(item.f) || 0) * 10) / 10
  });
  if (matchedRec) invHook(log, invRecipeItems(matchedRec, 1));
  if (matchedRec) matchedRec.eatenCount = prevCount + 1;
  item.logged = true;
  saveState();
  render();
  openMealPlanModal(dateStr);
  showToast(`✓ „${item.name}“ für ${formatDisplayDate(dateStr)} geloggt`);
}

function generateSmartDayPlan(dateStr) {
  const dyn = getDynamicCalorieTarget(dateStr);
  const targetKcal = Math.max(1200, dyn.target || state.calorieGoal || 2200);
  const targetProtein = Math.max(60, Number(state.proteinGoal) || 150);
  const recipes = (state.recipes || []).map(r => ({ rec: r, tot: calcRecipeTotals(r) })).filter(x => x.tot.kcal > 0);
  const snacks = ensureSnacksArray().map(s => {
    const g = Math.max(1, Number(s.grams) || 50);
    return {
      sn: s,
      g,
      kcal: Math.round(s.kcal100 * g / 100),
      p: Math.round(s.p100 * g / 100 * 10) / 10,
      c: Math.round(s.c100 * g / 100 * 10) / 10,
      f: Math.round(s.f100 * g / 100 * 10) / 10
    };
  }).filter(x => x.kcal > 0);

  if (!recipes.length && !snacks.length) {
    showToast('Bitte lege zuerst mindestens ein Rezept oder einen Snack an – oder nutze den KI-Plan.');
    return;
  }

  const mp = ensureMealPlan();
  const prev = Array.isArray(mp.days[dateStr]) ? mp.days[dateStr] : [];
  prev.forEach(it => markDeletedId(it.id));
  mp.days[dateStr] = [];

  // Rezepte nach Protein-Dichte sortieren und geschickt bis nahe ans Tagesziel kombinieren
  const rankedRecipes = [...recipes].sort((a, b) => (b.tot.p / Math.max(1, b.tot.kcal)) - (a.tot.p / Math.max(1, a.tot.kcal)));
  let curKcal = 0;
  let curP = 0;
  let added = 0;
  const maxRecipes = Math.min(4, Math.max(2, rankedRecipes.length));

  for (let pass = 0; pass < 2 && added < maxRecipes; pass++) {
    for (const entry of rankedRecipes) {
      if (added >= maxRecipes) break;
      if (pass === 0 && curKcal + entry.tot.kcal > targetKcal * 1.06 && added > 0) continue;
      if (pass === 1 && curKcal >= targetKcal * 0.82) break;
      if (curKcal + entry.tot.kcal > targetKcal * 1.12 && added > 0) continue;
      mp.days[dateStr].push({
        id: 'mp_' + (Date.now() + added),
        kind: 'recipe',
        refId: entry.rec.id,
        name: entry.rec.name,
        kcal: Math.round(entry.tot.kcal),
        p: Math.round(entry.tot.p * 10) / 10,
        c: Math.round(entry.tot.c * 10) / 10,
        f: Math.round(entry.tot.f * 10) / 10,
        items: (entry.rec.items || []).map(it => ({ name: it.name, grams: Math.max(1, Math.round(Number(it.grams) || 100)) }))
      });
      curKcal += entry.tot.kcal;
      curP += entry.tot.p;
      added++;
    }
  }

  // Mit passenden Snacks bis zum Ziel auffüllen (Protein-Lücke bevorzugt schließen)
  if (snacks.length && curKcal < targetKcal * 0.92) {
    const needProtein = curP < targetProtein * 0.85;
    const rankedSnacks = [...snacks].sort((a, b) => needProtein
      ? (b.p / Math.max(1, b.kcal)) - (a.p / Math.max(1, a.kcal))
      : Math.abs((targetKcal - curKcal) - a.kcal) - Math.abs((targetKcal - curKcal) - b.kcal)
    );
    for (const s of rankedSnacks) {
      if (curKcal + s.kcal <= targetKcal * 1.06) {
        mp.days[dateStr].push({
          id: 'mp_' + (Date.now() + 100 + added),
          kind: 'snack',
          refId: s.sn.id,
          name: `${s.sn.name} (${s.g}g)`,
          kcal: s.kcal,
          p: s.p,
          c: s.c,
          f: s.f,
          items: [{ name: s.sn.name, grams: s.g }]
        });
        curKcal += s.kcal;
        curP += s.p;
        added++;
        if (curKcal >= targetKcal * 0.92) break;
      }
    }
  }

  saveState();
  render();
  openMealPlanModal(dateStr);
  showToast(`⚡ Tagesplan erstellt (${Math.round(curKcal)} / ${targetKcal} kcal)`);
}

let mpSpeechRecognition = null;
let mpSpeechActive = false;
let mpSpeechFinal = '';
let mpSpeechInterim = '';
let mpMediaRecorder = null;
let mpAudioStream = null;
let mpAudioChunks = [];
let mpRecordedAudioBase64 = null;
let mpRecordedAudioMime = null;
let mpRecTimer = null;
let mpRecSeconds = 0;
let mpPrefDraft = '';
let mpAiAbortController = null;

function stopMealPlanVoiceStreamOnly() {
  clearInterval(mpRecTimer);
  mpRecTimer = null;
  mpSpeechActive = false;
  if (mpSpeechRecognition) {
    try {
      mpSpeechRecognition.onresult = null;
      mpSpeechRecognition.onend = null;
      mpSpeechRecognition.onerror = null;
      mpSpeechRecognition.abort();
    } catch (e) {}
    mpSpeechRecognition = null;
  }
  if (mpMediaRecorder && mpMediaRecorder.state !== 'inactive') {
    try { mpMediaRecorder.onstop = null; mpMediaRecorder.stop(); } catch (e) {}
  }
  mpMediaRecorder = null;
  if (mpAudioStream) {
    mpAudioStream.getTracks().forEach(t => t.stop());
    mpAudioStream = null;
  }
  if (mpAiAbortController) {
    try { mpAiAbortController.abort(); } catch (e) {}
    mpAiAbortController = null;
  }
}

function resetMealPlanMicButtonUi() {
  const btn = document.getElementById('mealPlanMicBtn');
  if (!btn) return;
  btn.className = 'px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/45 text-emerald-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition shrink-0';
  btn.innerHTML = `${VQL_MIC_SVG}<span>Wünsche einsprechen</span>`;
}

function startMealPlanRecUi(statusMsg) {
  mpRecSeconds = 0;
  const btn = document.getElementById('mealPlanMicBtn');
  const statusEl = document.getElementById('mealPlanAiStatus');
  if (btn) {
    btn.className = 'px-3 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 border border-rose-400 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition shrink-0 animate-pulse';
    btn.innerHTML = '<span>⏹</span><span id="mealPlanMicLabel">Stopp (00:00)</span>';
  }
  if (statusEl) {
    statusEl.textContent = statusMsg;
    statusEl.className = 'text-[11px] text-amber-300';
  }
  clearInterval(mpRecTimer);
  mpRecTimer = setInterval(() => {
    mpRecSeconds++;
    const mm = String(Math.floor(mpRecSeconds / 60)).padStart(2, '0');
    const ss = String(mpRecSeconds % 60).padStart(2, '0');
    const lbl = document.getElementById('mealPlanMicLabel');
    if (lbl) lbl.textContent = `Stopp (${mm}:${ss})`;
  }, 1000);
}

async function startMealPlanAudioFallback() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Mikrofon wird in diesem Browser nicht unterstützt.');
  }
  mpAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mime = pickSupportedAudioMime();
  mpAudioChunks = [];
  const recOpts = mime ? { mimeType: mime, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 };
  try {
    mpMediaRecorder = new MediaRecorder(mpAudioStream, recOpts);
  } catch (e) {
    mpMediaRecorder = mime ? new MediaRecorder(mpAudioStream, { mimeType: mime }) : new MediaRecorder(mpAudioStream);
  }
  mpMediaRecorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) mpAudioChunks.push(ev.data);
  };
  mpMediaRecorder.onstop = async () => {
    const actualMime = (mpMediaRecorder && mpMediaRecorder.mimeType) || mime || 'audio/webm';
    if (mpAudioStream) {
      mpAudioStream.getTracks().forEach(t => t.stop());
      mpAudioStream = null;
    }
    mpMediaRecorder = null;
    clearInterval(mpRecTimer);
    mpRecTimer = null;
    resetMealPlanMicButtonUi();
    const blob = new Blob(mpAudioChunks, { type: actualMime });
    if (!blob.size) return;
    mpRecordedAudioBase64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || '').split(',')[1] || '');
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    mpRecordedAudioMime = actualMime.split(';')[0];
    const statusEl = document.getElementById('mealPlanAiStatus');
    if (statusEl) {
      statusEl.textContent = '✓ Sprachaufnahme gespeichert – tippe jetzt auf „KI-Tag“ oder „KI-Woche (7T)“.';
      statusEl.className = 'text-[11px] text-emerald-400';
    }
  };
  mpMediaRecorder.start();
  startMealPlanRecUi('🔴 Aufnahme läuft… Sprich deine Wünsche für den Tag oder die Woche ein.');
}

async function toggleMealPlanVoiceRecording() {
  const statusEl = document.getElementById('mealPlanAiStatus');

  if (mpSpeechActive && mpSpeechRecognition) {
    mpSpeechActive = false;
    clearInterval(mpRecTimer);
    mpRecTimer = null;
    try { mpSpeechRecognition.stop(); } catch (e) {}
    mpSpeechRecognition = null;
    resetMealPlanMicButtonUi();
    const captured = `${mpSpeechFinal} ${mpSpeechInterim}`.trim();
    if (captured) {
      mpPrefDraft = captured;
      const inp = document.getElementById('mealPlanPrefInput');
      if (inp) inp.value = captured;
      if (statusEl) {
        statusEl.textContent = '✓ Wunsch übernommen – tippe jetzt auf „KI-Tag“ oder „KI-Woche (7T)“.';
        statusEl.className = 'text-[11px] text-emerald-400';
      }
    }
    return;
  }

  if (mpMediaRecorder && mpMediaRecorder.state === 'recording') {
    mpMediaRecorder.stop();
    return;
  }

  mpRecordedAudioBase64 = null;
  mpRecordedAudioMime = null;

  const SpeechRec = getSpeechRecognitionCtor();
  if (SpeechRec) {
    try {
      const existingText = (document.getElementById('mealPlanPrefInput')?.value || '').trim();
      mpSpeechFinal = existingText ? existingText + ' ' : '';
      mpSpeechInterim = '';
      const rec = new SpeechRec();
      rec.lang = appLang === 'es' ? 'es-ES' : 'de-DE';
      rec.continuous = true;
      rec.interimResults = true;
      mpSpeechRecognition = rec;
      mpSpeechActive = true;

      rec.onresult = (ev) => {
        let fin = existingText ? existingText + ' ' : '';
        let interim = '';
        for (let i = 0; i < ev.results.length; i++) {
          const t = ev.results[i][0]?.transcript || '';
          if (ev.results[i].isFinal) fin += t + ' ';
          else interim += t;
        }
        mpSpeechFinal = fin.trim();
        mpSpeechInterim = interim.trim();
        const combined = `${mpSpeechFinal} ${mpSpeechInterim}`.trim();
        mpPrefDraft = combined;
        const inp = document.getElementById('mealPlanPrefInput');
        if (inp) inp.value = combined;
      };

      rec.onerror = async (ev) => {
        const code = ev?.error || '';
        if (code === 'aborted' || code === 'no-speech') return;
        stopMealPlanVoiceStreamOnly();
        try {
          await startMealPlanAudioFallback();
        } catch (fallbackErr) {
          resetMealPlanMicButtonUi();
          if (statusEl) {
            statusEl.textContent = `Mikrofon-Fehler: ${fallbackErr.message || fallbackErr}`;
            statusEl.className = 'text-[11px] text-rose-400';
          }
        }
      };

      rec.onend = () => {
        if (!mpSpeechActive) return;
        mpSpeechActive = false;
        clearInterval(mpRecTimer);
        mpRecTimer = null;
        mpSpeechRecognition = null;
        resetMealPlanMicButtonUi();
        if (statusEl && mpPrefDraft) {
          statusEl.textContent = '✓ Wunsch übernommen – tippe jetzt auf „KI-Tag“ oder „KI-Woche (7T)“.';
          statusEl.className = 'text-[11px] text-emerald-400';
        }
      };

      rec.start();
      startMealPlanRecUi('🔴 Hört live zu… Sprich deine Wünsche für den Tag oder die Woche ein.');
      return;
    } catch (e) {
      stopMealPlanVoiceStreamOnly();
    }
  }

  try {
    await startMealPlanAudioFallback();
  } catch (err) {
    stopMealPlanVoiceStreamOnly();
    resetMealPlanMicButtonUi();
    if (statusEl) {
      statusEl.textContent = `Mikrofon-Fehler: ${err.message || err}`;
      statusEl.className = 'text-[11px] text-rose-400';
    }
  }
}

let mpLastSavedRecipe = null;

function jumpToRecipeFromMealPlan(recipeId) {
  const found = (state.recipes || []).find(r => r.id === recipeId);
  if (!found) {
    showToast('Rezept wurde nicht gefunden.');
    return;
  }
  mpLastSavedRecipe = null;
  closeModal();
  openRecipeDetail(found.id);
}

function savePlannedMealAsRecipe(dateStr, itemId) {
  const meal = getPlannedMealsForDate(dateStr).find(it => it.id === itemId);
  if (!meal) return;
  if (meal.savedRecipeId && (state.recipes || []).some(r => r.id === meal.savedRecipeId)) {
    jumpToRecipeFromMealPlan(meal.savedRecipeId);
    return;
  }
  const rawItems = Array.isArray(meal.items) && meal.items.length
    ? meal.items
    : [{ name: meal.name, grams: 250 }];
  const totalGrams = rawItems.reduce((s, it) => s + Math.max(1, Number(it.grams) || 100), 0) || 100;
  const now = Date.now();
  const newRecId = 'rec_' + now;
  const recipeItems = rawItems.map((it, idx) => {
    const g = Math.max(1, Math.round(Number(it.grams) || 100));
    const share = g / totalGrams;
    const hasPer100 = Number(it.kcal100) > 0;
    return {
      id: 'it_' + (now + idx),
      name: String(it.name || 'Zutat').trim(),
      grams: g,
      kcal100: hasPer100 ? Math.round(Number(it.kcal100)) : Math.round(((Number(meal.kcal) || 0) * share * 100) / g),
      p100: hasPer100 ? Math.round((Number(it.p100) || 0) * 10) / 10 : Math.round((((Number(meal.p) || 0) * share * 100) / g) * 10) / 10,
      c100: hasPer100 ? Math.round((Number(it.c100) || 0) * 10) / 10 : Math.round((((Number(meal.c) || 0) * share * 100) / g) * 10) / 10,
      f100: hasPer100 ? Math.round((Number(it.f100) || 0) * 10) / 10 : Math.round((((Number(meal.f) || 0) * share * 100) / g) * 10) / 10
    };
  });
  state.recipes.unshift({
    id: newRecId,
    name: meal.name,
    items: recipeItems,
    tags: [],
    rating: 0,
    eatenCount: 0,
    ...(meal.prepMinutes ? { prepMinutes: meal.prepMinutes } : {}),
    ...(meal.summary ? { summary: meal.summary } : {}),
    ...(Array.isArray(meal.steps) && meal.steps.length ? { steps: meal.steps } : {}),
    ...(meal.searchQuery ? { searchQuery: meal.searchQuery } : {})
  });
  meal.savedAsRecipe = true;
  meal.savedRecipeId = newRecId;
  mpLastSavedRecipe = { id: newRecId, name: meal.name };
  saveState();
  render();
  openMealPlanModal(dateStr);
}

function normalizeAiPlannedMeal(m, baseTs, idx) {
  const cleanName = String(m.name || `Mahlzeit ${idx + 1}`).trim();
  return {
    id: 'mp_' + (baseTs + idx) + '_' + Math.floor(Math.random() * 1000),
    kind: 'ai',
    name: cleanName,
    kcal: Math.max(0, Math.round(Number(m.kcal) || 0)),
    p: Math.max(0, Math.round((Number(m.p) || 0) * 10) / 10),
    c: Math.max(0, Math.round((Number(m.c) || 0) * 10) / 10),
    f: Math.max(0, Math.round((Number(m.f) || 0) * 10) / 10),
    prepMinutes: Math.max(0, Math.round(Number(m.prepMinutes) || 0)),
    summary: String(m.summary || '').trim(),
    steps: (Array.isArray(m.steps) ? m.steps : []).map(s => String(s || '').trim()).filter(Boolean).slice(0, 5),
    searchQuery: String(m.searchQuery || cleanName).trim(),
    items: (Array.isArray(m.items) ? m.items : [])
      .map(it => ({
        name: String(it.name || '').trim(),
        grams: Math.max(1, Math.round(Number(it.grams) || 100)),
        ...(Number(it.kcal100) > 0 ? {
          kcal100: Math.round(Number(it.kcal100)),
          p100: Math.round((Number(it.p100) || 0) * 10) / 10,
          c100: Math.round((Number(it.c100) || 0) * 10) / 10,
          f100: Math.round((Number(it.f100) || 0) * 10) / 10
        } : {})
      }))
      .filter(it => it.name)
  };
}

function renderRecipeReferenceLinksHtml(name, searchQuery = '') {
  const q = String(searchQuery || name || '').trim();
  if (!q) return '';
  const imgUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q + ' Rezept')}`;
  const chefkochUrl = `https://www.chefkoch.de/rs/s0/${encodeURIComponent(q)}/Rezepte.html`;
  const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(q + ' Rezept')}`;
  return `
    <div class="flex flex-wrap items-center gap-1.5 pt-1">
      <a href="${imgUrl}" target="_blank" rel="noopener noreferrer"
        class="px-2 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-medium text-sky-300 transition inline-flex items-center gap-1">
        🖼️ Fotos ansehen
      </a>
      <a href="${chefkochUrl}" target="_blank" rel="noopener noreferrer"
        class="px-2 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-medium text-emerald-300 transition inline-flex items-center gap-1">
        🍳 Chefkoch
      </a>
      <a href="${ytUrl}" target="_blank" rel="noopener noreferrer"
        class="px-2 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-medium text-rose-300 transition inline-flex items-center gap-1">
        ▶ Video
      </a>
    </div>
  `;
}

async function generateAiMealPlan(mode, dateStr) {
  const isWeek = mode === 'week';
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  const statusEl = document.getElementById('mealPlanAiStatus');
  const dayBtn = document.getElementById('mealPlanAiBtn');
  const weekBtn = document.getElementById('mealPlanAiWeekBtn');

  if (mpSpeechActive || (mpMediaRecorder && mpMediaRecorder.state === 'recording')) {
    await toggleMealPlanVoiceRecording();
  }

  const pref = (document.getElementById('mealPlanPrefInput')?.value || mpPrefDraft || '').trim();
  mpPrefDraft = pref;

  if (!apiKey) {
    if (statusEl) {
      statusEl.textContent = 'Bitte zuerst deinen Gemini API Key (z. B. über KI-Analyse oder Sprach-Log) speichern.';
      statusEl.className = 'text-[11px] text-rose-400';
    }
    return;
  }

  const dyn = getDynamicCalorieTarget(dateStr);
  const targetKcal = Math.max(1200, dyn.target || state.calorieGoal || 2200);
  const targetP = Number(state.proteinGoal) || 150;
  const targetC = Number(state.carbsGoal) || 250;
  const targetF = Number(state.fatGoal) || 70;
  const dayLogEntries = (state.logs && state.logs[dateStr] && Array.isArray(state.logs[dateStr].entries))
    ? state.logs[dateStr].entries
    : [];
  const loggedTot = dayLogEntries.reduce((acc, e) => ({
    kcal: acc.kcal + (Number(e.kcal) || 0),
    p: acc.p + (Number(e.p) || 0),
    c: acc.c + (Number(e.c) || 0),
    f: acc.f + (Number(e.f) || 0)
  }), { kcal: 0, p: 0, c: 0, f: 0 });
  const remKcal = Math.max(250, Math.round(targetKcal - loggedTot.kcal));
  const remP = Math.max(20, Math.round(targetP - loggedTot.p));
  const remC = Math.max(0, Math.round(targetC - loggedTot.c));
  const remF = Math.max(0, Math.round(targetF - loggedTot.f));
  const existingRecipeNames = (state.recipes || []).map(r => r.name).slice(0, 12).join(', ');
  const langLabel = appLang === 'es' ? 'Spanisch (Español)' : 'Deutsch';
  const weekDays = getMealPlanDates(7);

  if (dayBtn) dayBtn.disabled = true;
  if (weekBtn) weekBtn.disabled = true;
  if (isWeek && weekBtn) weekBtn.textContent = '⏳ Plant 7 Tage…';
  if (!isWeek && dayBtn) dayBtn.textContent = '⏳ KI plant…';
  if (statusEl) {
    statusEl.textContent = isWeek
      ? '⚡ KI erstellt abwechslungsreichen 7-Tage-Wochenplan mit Rezepten & Zutaten…'
      : '⚡ KI erstellt passenden Vorschlag für deine Anfrage…';
    statusEl.className = 'text-[11px] text-zinc-400';
  }

  const mealSchema = {
    type: 'object',
    properties: {
      name: { type: 'string' },
      kcal: { type: 'number' },
      p: { type: 'number' },
      c: { type: 'number' },
      f: { type: 'number' },
      prepMinutes: { type: 'number' },
      summary: { type: 'string' },
      searchQuery: { type: 'string' },
      steps: {
        type: 'array',
        items: { type: 'string' }
      },
      items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            grams: { type: 'number' }
          },
          required: ['name', 'grams']
        }
      }
    },
    required: ['name', 'kcal', 'p', 'c', 'f', 'prepMinutes', 'summary', 'searchQuery', 'steps', 'items']
  };

  const promptText = isWeek
    ? `Erstelle einen praxisnahen, abwechslungsreichen 7-Tage-Ernährungsplan (dayOffset 0 bis 6, je 3 Mahlzeiten pro Tag) auf ${langLabel} für diese Tagesziele pro Tag:
- Kalorien: ca. ${targetKcal} kcal (±120 kcal)
- Protein: ca. ${targetP}g · Kohlenhydrate: ca. ${targetC}g · Fett: ca. ${targetF}g
${pref ? `- Vorgaben/Wünsche des Nutzers: "${pref}"` : ''}
${mpRecordedAudioBase64 ? '- Berücksichtige unbedingt alle gesprochenen Wünsche aus der angehängten Sprachaufnahme!' : ''}
${existingRecipeNames ? `- Typische Rezepte des Nutzers als Stil-Inspiration: ${existingRecipeNames}` : ''}
Achte auf clevere Zutaten-Wiederverwendung über die Woche für eine effiziente Einkaufsliste. Gib für jede Mahlzeit konkrete Lebensmittel mit Gramm-Mengen ("items") und realistischen Portions-Nährwerten (kcal, p, c, f) an.`
    : `Du bist ein präziser Ernährungsplaner (${langLabel}).
Tagesziele für ${dateStr}: ${targetKcal} kcal · P ${targetP}g · C ${targetC}g · F ${targetF}g.
${loggedTot.kcal > 0 ? `Heute bereits gegessen: ${Math.round(loggedTot.kcal)} kcal (P ${Math.round(loggedTot.p)}g · C ${Math.round(loggedTot.c)}g · F ${Math.round(loggedTot.f)}g). Noch offen: ca. ${remKcal} kcal, ${remP}g Protein, ${remC}g Carbs, ${remF}g Fett.` : 'Heute noch keine Mahlzeiten geloggt.'}
${pref ? `Konkreter Wunsch des Nutzers: "${pref}"` : 'Kein eingeschränkter Wunsch (kompletter Tagesplan gewünscht).'}
${mpRecordedAudioBase64 ? 'Berücksichtige exakt die gesprochenen Wünsche aus der angehängten Sprachaufnahme!' : ''}
${existingRecipeNames ? `Stil-Inspiration aus vorhandenen Rezepten: ${existingRecipeNames}` : ''}

WICHTIGE REGEL ZUM UMFANG:
- Wenn der Nutzer NUR eine bestimmte Mahlzeit, Tageszeit oder Ergänzung wünscht (z. B. "heute Abend noch etwas Proteinreiches", "ein schnelles Mittagessen", "nur Frühstück", "noch ein Snack"), gib NUR GENAU diese 1 passende Mahlzeit zurück (orientiert am noch offenen Tagesbudget) und setze "replaceDay": false! Plane in diesem Fall KEINESFALLS ungefragt Frühstück, Mittagessen, Nachmittag und Abendessen für den ganzen Tag!
- Nur wenn der Nutzer einen kompletten Tag möchte oder keine einzelne Mahlzeit/Tageszeit einschränkt, plane 3–4 Mahlzeiten für den ganzen Tag und setze "replaceDay": true.
Gib für jede Mahlzeit die konkreten Lebensmittel mit Gramm-Mengen ("items"), realistische Portions-Nährwerte (kcal, p, c, f), Zubereitungszeit in Minuten ("prepMinutes"), eine kurze appetitliche Beschreibung ("summary"), 2–4 knappe Zubereitungsschritte ("steps") und einen präzisen Suchbegriff für Fotos/Rezepte ("searchQuery") an.`;

  const parts = [{ text: promptText }];
  if (mpRecordedAudioBase64) {
    parts.push({
      inlineData: {
        mimeType: mpRecordedAudioMime || 'audio/webm',
        data: mpRecordedAudioBase64
      }
    });
  }

  const responseJsonSchema = isWeek
    ? {
        type: 'object',
        properties: {
          days: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                dayOffset: { type: 'number' },
                meals: { type: 'array', items: mealSchema }
              },
              required: ['dayOffset', 'meals']
            }
          }
        },
        required: ['days']
      }
    : {
        type: 'object',
        properties: {
          replaceDay: { type: 'boolean' },
          meals: { type: 'array', items: mealSchema }
        },
        required: ['replaceDay', 'meals']
      };

  const requestBody = JSON.stringify({
    contents: [{ parts }],
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: isWeek ? 6000 : 1400,
      responseMimeType: 'application/json',
      responseJsonSchema
    }
  });

  try {
    let res = null;
    let lastError = 'Unbekannter Fehler';
    const timeoutMs = isWeek ? 35000 : 20000;
    for (const model of GEMINI_FAST_MODELS_TO_TRY) {
      const controller = new AbortController();
      mpAiAbortController = controller;
      let timedOut = false;
      const tid = setTimeout(() => { timedOut = true; try { controller.abort(); } catch (e) {} }, timeoutMs);
      try {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
          signal: controller.signal
        });
      } catch (err) {
        clearTimeout(tid);
        if (timedOut) { lastError = `Timeout bei ${model}`; res = null; continue; }
        throw err;
      } finally {
        clearTimeout(tid);
        if (mpAiAbortController === controller) mpAiAbortController = null;
      }
      if (res.ok) break;
      const errData = await res.json().catch(() => ({}));
      lastError = errData.error?.message || `HTTP ${res.status}`;
      if (![404, 429, 500, 502, 503, 504].includes(res.status)) throw new Error(lastError);
      res = null;
    }
    if (!res) { geminiFlushQuotaNotice(); throw new Error(lastError); }

    const result = await res.json();
    const rawJson = extractGeminiJsonText(result);
    const data = JSON.parse(rawJson);
    const mp = ensureMealPlan();
    const now = Date.now();
    mpRecordedAudioBase64 = null;
    mpRecordedAudioMime = null;

    if (isWeek) {
      const aiDays = Array.isArray(data?.days) ? data.days : [];
      if (!aiDays.length) throw new Error('KI hat keinen Wochenplan geliefert.');
      let filledDays = 0;
      aiDays.forEach((dObj, arrIdx) => {
        const offset = Number.isInteger(dObj?.dayOffset) ? dObj.dayOffset : arrIdx;
        if (offset < 0 || offset >= weekDays.length) return;
        const targetIso = weekDays[offset].dateStr;
        const meals = Array.isArray(dObj?.meals) ? dObj.meals : [];
        if (!meals.length) return;
        const prev = Array.isArray(mp.days[targetIso]) ? mp.days[targetIso] : [];
        prev.forEach(it => markDeletedId(it.id));
        mp.days[targetIso] = meals.map((m, idx) => normalizeAiPlannedMeal(m, now + offset * 20, idx));
        filledDays++;
      });
      if (!filledDays) throw new Error('KI-Wochenplan enthielt keine gültigen Tage.');
      saveState();
      render();
      openMealPlanModal(weekDays[0].dateStr);
      showToast(`🗓️ KI-Wochenplan für ${filledDays} Tage erstellt`);
    } else {
      const meals = Array.isArray(data?.meals) ? data.meals : [];
      if (!meals.length) throw new Error('KI hat keine Mahlzeiten geliefert.');
      const normalized = meals.map((m, idx) => normalizeAiPlannedMeal(m, now, idx));
      const shouldReplace = data?.replaceDay !== false;
      if (shouldReplace) {
        const prev = Array.isArray(mp.days[dateStr]) ? mp.days[dateStr] : [];
        prev.forEach(it => markDeletedId(it.id));
        mp.days[dateStr] = normalized;
      } else {
        if (!Array.isArray(mp.days[dateStr])) mp.days[dateStr] = [];
        mp.days[dateStr].push(...normalized);
      }
      saveState();
      render();
      openMealPlanModal(dateStr);
      showToast(normalized.length === 1
        ? `✨ Vorschlag „${normalized[0].name}“ hinzugefügt`
        : `✨ KI-Plan mit ${normalized.length} Mahlzeiten erstellt`);
    }
  } catch (err) {
    if (statusEl) {
      statusEl.textContent = `Fehler: ${err.message || err}`;
      statusEl.className = 'text-[11px] text-rose-400';
    }
    if (dayBtn) { dayBtn.disabled = false; dayBtn.textContent = '✨ KI-Vorschlag'; }
    if (weekBtn) { weekBtn.disabled = false; weekBtn.textContent = '🗓️ KI-Woche (7T)'; }
  }
}

function generateAiDayPlan(dateStr) {
  return generateAiMealPlan('day', dateStr);
}

function generateAiWeekPlan(dateStr) {
  return generateAiMealPlan('week', dateStr);
}

function openMealPlanModal(dateOverride = null) {
  stopMealPlanVoiceStreamOnly();
  const days = getMealPlanDates(7);
  if (dateOverride) selectedMealPlanDate = dateOverride;
  if (!selectedMealPlanDate || !days.some(d => d.dateStr === selectedMealPlanDate)) {
    selectedMealPlanDate = days[0].dateStr;
  }
  const activeDate = selectedMealPlanDate;
  const planned = getPlannedMealsForDate(activeDate);
  const tot = calcPlannedDayTotals(activeDate);
  const dyn = getDynamicCalorieTarget(activeDate);
  const targetKcal = Math.max(1200, dyn.target || state.calorieGoal || 2200);
  const kcalPct = Math.min(100, Math.round((tot.kcal / targetKcal) * 100));
  const diffKcal = Math.round(targetKcal - tot.kcal);

  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">📅 Personalisierter Ernährungsplan</h3>
          <p class="text-[11px] text-zinc-400">Auf deine Ziele abgestimmt · direkt loggbar & Basis für deine Einkaufsliste</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <!-- 7-Tage-Leiste -->
      <div class="grid grid-cols-7 gap-1">
        ${days.map(d => {
          const dTot = calcPlannedDayTotals(d.dateStr);
          const isAct = d.dateStr === activeDate;
          return `
            <button type="button" onclick="openMealPlanModal('${d.dateStr}')"
              class="py-1.5 px-1 rounded-xl border text-center transition ${
                isAct
                  ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                  : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200'
              }">
              <div class="text-[10px] font-semibold">${d.label}</div>
              <div class="text-[9px] opacity-75">${d.shortDate}</div>
              <div class="text-[9px] mt-0.5 font-bold ${dTot.kcal > 0 ? 'text-emerald-400' : 'text-zinc-600'}">${dTot.kcal > 0 ? Math.round(dTot.kcal) : '·'}</div>
            </button>
          `;
        }).join('')}
      </div>

      <!-- Ziel-Abgleich -->
      <div class="rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2">
        <div class="flex items-baseline justify-between gap-2">
          <div class="text-xs font-semibold text-white">
            ${Math.round(tot.kcal)} <span class="text-zinc-400 font-normal">/ ${targetKcal} kcal</span>
          </div>
          <div class="text-[11px] ${diffKcal >= 0 ? 'text-emerald-400' : 'text-amber-300'} font-medium">
            ${diffKcal >= 0 ? `Noch ${diffKcal} kcal frei` : `${Math.abs(diffKcal)} kcal über Ziel`}
          </div>
        </div>
        <div class="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
          <div class="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all" style="width:${kcalPct}%"></div>
        </div>
        <div class="grid grid-cols-3 gap-1.5 text-center text-[11px]">
          <div class="bg-zinc-950/80 rounded-xl py-1.5"><span class="text-sky-400 font-semibold">${Math.round(tot.p)}g</span> <span class="text-zinc-500">/ ${state.proteinGoal}g P</span></div>
          <div class="bg-zinc-950/80 rounded-xl py-1.5"><span class="text-amber-400 font-semibold">${Math.round(tot.c)}g</span> <span class="text-zinc-500">/ ${state.carbsGoal}g C</span></div>
          <div class="bg-zinc-950/80 rounded-xl py-1.5"><span class="text-rose-400 font-semibold">${Math.round(tot.f)}g</span> <span class="text-zinc-500">/ ${state.fatGoal}g F</span></div>
        </div>
      </div>

      <!-- KI- & Rezept-Planer mit Sprachaufnahme -->
      <div class="rounded-2xl bg-zinc-950/80 border border-border p-3 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-white">KI-Wochen- & Tagesplaner</span>
          <button id="mealPlanMicBtn" type="button" onclick="toggleMealPlanVoiceRecording()"
            class="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/45 text-emerald-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition shrink-0">
            ${VQL_MIC_SVG}<span>Wünsche einsprechen</span>
          </button>
        </div>
        <textarea id="mealPlanPrefInput" rows="2" oninput="mpPrefDraft = this.value"
          placeholder="Sprich oder tippe deine Wünsche für die Woche (z. B. Mo–Fr high protein, 2× Pasta, 1× Lachs, abends leicht…)"
          class="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-border text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500">${escapeHtmlAttr(mpPrefDraft)}</textarea>
        <div class="grid grid-cols-2 gap-2">
          <button id="mealPlanAiWeekBtn" type="button" onclick="generateAiWeekPlan('${activeDate}')"
            class="py-2.5 px-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-400 hover:to-indigo-400 text-white font-semibold text-xs transition">
            🗓️ KI-Woche (7T)
          </button>
          <button id="mealPlanAiBtn" type="button" onclick="generateAiDayPlan('${activeDate}')"
            class="py-2.5 px-2.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/40 text-violet-300 font-semibold text-xs transition">
            ✨ KI-Vorschlag
          </button>
        </div>
        <button type="button" onclick="generateSmartDayPlan('${activeDate}')"
          class="w-full py-2 px-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-emerald-300 font-semibold text-xs transition">
          ⚡ Tag aus meinen bestehenden Rezepten füllen
        </button>
        <div class="flex items-center justify-between gap-2 pt-0.5">
          ${renderGeminiKeyGuideTrigger(hasSavedGeminiKey() ? 'Gemini Key eingerichtet · Info' : 'Gemini Key benötigt · So geht’s')}
        </div>
        <div id="mealPlanAiStatus" class="text-[11px] text-zinc-500"></div>
      </div>

      ${mpLastSavedRecipe ? `
        <div class="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 px-3 py-2.5 flex items-center justify-between gap-2">
          <span class="text-xs text-emerald-200 truncate">✓ <strong>${escapeHtmlAttr(mpLastSavedRecipe.name)}</strong> gespeichert</span>
          <button type="button" onclick="jumpToRecipeFromMealPlan('${mpLastSavedRecipe.id}')"
            class="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-[11px] shrink-0 transition">
            📖 Zum Rezept →
          </button>
        </div>
      ` : ''}

      <!-- Geplante Mahlzeiten -->
      <div class="space-y-2">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Geplant (${planned.length})</div>
        ${planned.length > 0 ? planned.map(m => `
          <div class="bg-zinc-900/90 border border-border rounded-2xl p-3 space-y-1.5">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0 flex-1">
                <div class="text-xs font-semibold text-white truncate">${escapeHtmlAttr(m.name)}</div>
                <div class="text-[11px] text-zinc-400">${Math.round(m.kcal)} kcal · P ${Math.round(m.p)}g · C ${Math.round(m.c)}g · F ${Math.round(m.f)}g</div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                ${m.kind === 'ai' ? `
                  <button type="button" onclick="savePlannedMealAsRecipe('${activeDate}', '${m.id}')" title="${m.savedRecipeId ? 'Direkt zum gespeicherten Rezept springen' : 'Als eigenes Rezept speichern'}"
                    class="px-2 py-1.5 rounded-xl text-[11px] font-semibold border transition ${
                      m.savedAsRecipe
                        ? 'bg-sky-500/20 hover:bg-sky-500/30 border-sky-500/50 text-sky-300'
                        : 'bg-zinc-950 hover:bg-sky-500/15 border-zinc-800 hover:border-sky-500/35 text-zinc-300 hover:text-sky-300'
                    }">
                    ${m.savedAsRecipe ? '📖 Öffnen →' : '📖'}
                  </button>
                ` : ''}
                <button type="button" onclick="logMealPlanItemToDay('${activeDate}', '${m.id}')" title="In Tagesbilanz loggen"
                  class="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition ${
                    m.logged
                      ? 'bg-emerald-500/25 border-emerald-500/50 text-emerald-300'
                      : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/35 text-emerald-400'
                  }">
                  ${m.logged ? '✓ Geloggt' : '+ Loggen'}
                </button>
                <button type="button" onclick="removeMealPlanItem('${activeDate}', '${m.id}')" title="Entfernen"
                  class="w-7 h-7 flex items-center justify-center rounded-xl bg-zinc-950 hover:bg-rose-500/20 border border-zinc-800 text-zinc-400 hover:text-rose-300 text-xs">✕</button>
              </div>
            </div>
            ${m.summary || m.prepMinutes ? `
              <div class="text-[11px] text-zinc-300 leading-snug">
                ${m.prepMinutes ? `<span class="inline-block px-1.5 py-0.5 mr-1 rounded-md bg-zinc-800 text-zinc-200 text-[10px] font-semibold">⏱️ ${m.prepMinutes} Min.</span>` : ''}${escapeHtmlAttr(m.summary || '')}
              </div>
            ` : ''}
            ${Array.isArray(m.items) && m.items.length ? `
              <div class="flex flex-wrap gap-1 pt-0.5">
                ${m.items.map(it => `<span class="px-1.5 py-0.5 rounded-md bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-400">${it.grams}g ${escapeHtmlAttr(it.name)}</span>`).join('')}
              </div>
            ` : ''}
            ${Array.isArray(m.steps) && m.steps.length ? `
              <details class="pt-0.5">
                <summary class="cursor-pointer text-[11px] text-zinc-400 hover:text-zinc-200 select-none">📝 Zubereitung (${m.steps.length} Schritte)</summary>
                <ol class="list-decimal list-inside space-y-0.5 mt-1 text-[11px] text-zinc-300 pl-1">
                  ${m.steps.map(st => `<li>${escapeHtmlAttr(st)}</li>`).join('')}
                </ol>
              </details>
            ` : ''}
            ${m.kind === 'ai' ? renderRecipeReferenceLinksHtml(m.name, m.searchQuery) : ''}
          </div>
        `).join('') : `<p class="text-xs text-zinc-500">Noch nichts geplant – sprich oben deine Wünsche ein oder tippe unten auf ein Rezept.</p>`}
      </div>

      <!-- Schnell hinzufügen aus Rezepten & Snacks -->
      ${(state.recipes || []).length > 0 || ensureSnacksArray().length > 0 ? `
        <div class="space-y-1.5 pt-1 border-t border-border">
          <div class="text-[11px] font-semibold text-zinc-400">Manuell hinzufügen:</div>
          <div class="flex flex-wrap gap-1.5">
            ${(state.recipes || []).map(r => `
              <button type="button" onclick="addRecipeToMealPlan('${activeDate}', '${r.id}')"
                class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-emerald-500/15 border border-border hover:border-emerald-500/40 text-[11px] text-zinc-200 transition">
                + ${escapeHtmlAttr(r.name)}
              </button>
            `).join('')}
            ${ensureSnacksArray().map(s => `
              <button type="button" onclick="addSnackToMealPlan('${activeDate}', '${s.id}')"
                class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-amber-500/15 border border-border hover:border-amber-500/40 text-[11px] text-amber-200 transition">
                + 🍫 ${escapeHtmlAttr(s.name)}
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <button type="button" onclick="buildShoppingListFromPlan(7)"
        class="w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
        🛒 Einkaufsliste aus Wochenplan (7T) erstellen
      </button>
    </div>
  `);
}

let editingShoppingItemId = null;

const SHOPPING_DEPARTMENTS = [
  { id: 'produce',   icon: '🥬', label: 'Obst & Gemüse' },
  { id: 'bakery',    icon: '🍞', label: 'Backwaren' },
  { id: 'chilled',   icon: '🧀', label: 'Kühlregal & Proteine' },
  { id: 'pantry',    icon: '🥫', label: 'Vorrat & Snacks' },
  { id: 'drinks',    icon: '🥤', label: 'Getränke' },
  { id: 'household', icon: '🧴', label: 'Haushalt & Sonstiges' }
];

let shoppingGroupByDepartment = true;

function toggleShoppingGroupByDepartment() {
  shoppingGroupByDepartment = !shoppingGroupByDepartment;
  openShoppingListModal();
}

function getShoppingDepartment(rawName) {
  const n = String(rawName || '').toLowerCase();
  if (/avocado|banan|apfel|äpfel|birne|orange|mandarine|clementine|grapefruit|zitrone|limette|erdbeer|kirsch|pfirsich|nektarine|aprikose|melone|beere|heidelbeer|blaubeer|himbeer|brombeer|traube|mango|ananas|kiwi|kokos|brokkoli|blumenkohl|tomate|paprika|chili|peperoni|gurke|zucchini|aubergine|salat|spinat|rucola|feldsalat|kohl|mangold|kräuter|basilikum|petersilie|koriander|schnittlauch|möhre|karotte|rübe|zwiebel|lauch|porree|schalotte|knoblauch|ingwer|kartoffel|süßkartoffel|mais|pilz|champignon|pfifferling/.test(n)) {
    return 'produce';
  }
  if (/brot|vollkornbrot|toast|baguette|ciabatta|brötchen|croissant|brezel|laugen|wrap|tortilla|fladen|pita|kuchen|torte|muffin|donut/.test(n)) {
    return 'bakery';
  }
  if (/(^|\b)(eier|ei|eigelb|eiweiß)(\b|$)|milch|hafermilch|sojamilch|mandelmilch|kokosmilch|sahne|schmand|buttermilch|kefir|skyr|quark|magerquark|joghurt|pudding|käse|feta|mozzarella|gouda|parmesan|frischkäse|hüttenkäse|halloumi|cheddar|ricotta|burrata|butter|margarine|hähnchen|pute|huhn|geflügel|rind|hack|steak|fleisch|schwein|wurst|schinken|salami|speck|bacon|lachs|fisch|thunfisch|forelle|kabeljau|hering|makrele|garnele|shrimp|scampi|tofu|tempeh|seitan|hummus/.test(n)) {
    return 'chilled';
  }
  if (/kaffee|espresso|cappuccino|tee|matcha|bier|pils|weizen|wein|prosecco|sekt|wasser|mineralwasser|saft|cola|limo|eistee|energy|proteinshake|shake|drink/.test(n)) {
    return 'drinks';
  }
  if (/toilettenpapier|klopapier|küchenrolle|taschentuch|serviette|seife|shampoo|duschgel|zahnpasta|creme|lotion|deo|spülmittel|waschmittel|reiniger|putz|schwamm|tabs|müllbeutel|backpapier|alufolie|frischhalte/.test(n)) {
    return 'household';
  }
  if (/reis|basmati|risotto|quinoa|couscous|bulgur|nudel|pasta|spaghetti|penne|fusilli|gnocchi|lasagne|hafer|müsli|porridge|cornflakes|granola|mehl|nuss|nüsse|mandel|walnuss|cashew|erdnuss|pistazie|haselnuss|kern|samen|chia|leinsamen|sesam|honig|sirup|marmelade|konfitüre|nutella|aufstrich|öl|olivenöl|essig|balsamico|sojasauce|senf|ketchup|mayo|passata|pesto|salz|pfeffer|gewürz|curry|zimt|kurkuma|brühe|bohne|linse|erbse|kichererbse|olive|schoko|riegel|snickers|twix|mars|knoppers|hanuta|duplo|keks|cookie|chips|cracker|popcorn|whey|proteinpulver|pizza|suppe|eis/.test(n)) {
    return 'pantry';
  }
  return 'pantry';
}

function getShoppingItemIcon(rawName) {
  const n = String(rawName || '').toLowerCase();
  // Obst
  if (/avocado/.test(n)) return '🥑';
  if (/banan/.test(n)) return '🍌';
  if (/apfel|äpfel/.test(n)) return '🍎';
  if (/birne/.test(n)) return '🍐';
  if (/orange|mandarine|clementine|grapefruit/.test(n)) return '🍊';
  if (/zitrone|limette/.test(n)) return '🍋';
  if (/erdbeer/.test(n)) return '🍓';
  if (/kirsch/.test(n)) return '🍒';
  if (/pfirsich|nektarine|aprikose/.test(n)) return '🍑';
  if (/melone|wassermelone/.test(n)) return '🍉';
  if (/beere|heidelbeer|blaubeer|himbeer|brombeer|johannisbeer/.test(n)) return '🫐';
  if (/traube|weintraube/.test(n)) return '🍇';
  if (/mango/.test(n)) return '🥭';
  if (/ananas/.test(n)) return '🍍';
  if (/kiwi/.test(n)) return '🥝';
  if (/kokos/.test(n)) return '🥥';
  // Gemüse & Kräuter
  if (/brokkoli|blumenkohl/.test(n)) return '🥦';
  if (/tomate|passata|pesto/.test(n)) return '🍅';
  if (/paprika|chili|peperoni/.test(n)) return '🫑';
  if (/gurke|zucchini|aubergine/.test(n)) return '🥒';
  if (/salat|spinat|rucola|feldsalat|kohl|mangold|kräuter|basilikum|petersilie|koriander|schnittlauch/.test(n)) return '🥬';
  if (/möhre|karotte|rübe/.test(n)) return '🥕';
  if (/zwiebel|lauch|porree|schalotte/.test(n)) return '🧅';
  if (/knoblauch/.test(n)) return '🧄';
  if (/ingwer/.test(n)) return '🫚';
  if (/kartoffel|süßkartoffel|pommes/.test(n)) return '🥔';
  if (/mais/.test(n)) return '🌽';
  if (/pilz|champignon|pfifferling/.test(n)) return '🍄';
  if (/bohne|linse|erbse|kichererbse|edamame|hummus/.test(n)) return '🫘';
  if (/olive/.test(n)) return '🫒';
  // Kühlregal, Eier, Milchprodukte & Proteine
  if (/(^|\b)(eier|ei|eigelb|eiweiß)(\b|$)/.test(n)) return '🥚';
  if (/milch|hafermilch|sojamilch|mandelmilch|kokosmilch|sahne|schmand|buttermilch|kefir/.test(n)) return '🥛';
  if (/skyr|quark|magerquark|joghurt|pudding|dessert/.test(n)) return '🥣';
  if (/käse|feta|mozzarella|gouda|parmesan|frischkäse|hüttenkäse|halloumi|cheddar|ricotta|burrata/.test(n)) return '🧀';
  if (/butter|margarine/.test(n)) return '🧈';
  if (/hähnchen|pute|huhn|geflügel|enten/.test(n)) return '🍗';
  if (/rind|hack|steak|fleisch|schwein|wurst|schinken|salami|speck|bacon/.test(n)) return '🥩';
  if (/lachs|fisch|thunfisch|forelle|kabeljau|hering|makrele|matjes/.test(n)) return '🐟';
  if (/garnele|shrimp|scampi|muschel|tintenfisch/.test(n)) return '🦐';
  if (/tofu|tempeh|seitan/.test(n)) return '🧊';
  // Backwaren, Getreide & Vorrat
  if (/brot|vollkornbrot|toast|baguette|ciabatta/.test(n)) return '🍞';
  if (/brötchen|croissant|brezel|laugen/.test(n)) return '🥐';
  if (/wrap|tortilla|fladen|pita/.test(n)) return '🌯';
  if (/reis|basmati|risotto|quinoa|couscous|bulgur/.test(n)) return '🍚';
  if (/nudel|pasta|spaghetti|penne|fusilli|gnocchi|lasagne/.test(n)) return '🍝';
  if (/hafer|müsli|porridge|cornflakes|granola|mehl/.test(n)) return '🌾';
  if (/nuss|nüsse|mandel|walnuss|cashew|erdnuss|pistazie|haselnuss|kern|samen|chia|leinsamen|sesam/.test(n)) return '🥜';
  if (/honig|sirup|marmelade|konfitüre|nutella|aufstrich/.test(n)) return '🍯';
  if (/öl|olivenöl|rapsöl|essig|balsamico|sojasauce|senf|ketchup|mayo/.test(n)) return '🫙';
  if (/salz|pfeffer|gewürz|curry|zimt|kurkuma|paprikapulver|brühe/.test(n)) return '🧂';
  if (/pizza|tiefkühl/.test(n)) return '🍕';
  if (/suppe|eintopf/.test(n)) return '🍲';
  // Snacks & Süßes
  if (/schoko|riegel|proteinriegel|snickers|twix|mars|knoppers|hanuta|duplo|keks|cookie/.test(n)) return '🍫';
  if (/chips|salzstangen|cracker|popcorn|knabber/.test(n)) return '🥨';
  if (/eis|eiscreme|sorbet/.test(n)) return '🍨';
  if (/kuchen|torte|muffin|donut/.test(n)) return '🍰';
  // Getränke
  if (/kaffee|espresso|cappuccino/.test(n)) return '☕';
  if (/tee|matcha/.test(n)) return '🍵';
  if (/bier|pils|weizen/.test(n)) return '🍺';
  if (/wein|prosecco|sekt/.test(n)) return '🍷';
  if (/wasser|saft|cola|limo|eistee|energy|proteinshake|whey|shake|drink/.test(n)) return '🥤';
  // Haushalt & Drogerie
  if (/toilettenpapier|klopapier|küchenrolle|taschentuch|serviette/.test(n)) return '🧻';
  if (/seife|shampoo|duschgel|zahnpasta|creme|lotion|deo/.test(n)) return '🧴';
  if (/spülmittel|waschmittel|reiniger|putz|schwamm|tabs/.test(n)) return '🫧';
  if (/müllbeutel|backpapier|alufolie|frischhalte/.test(n)) return '🗑️';
  return '🛒';
}

function suggestShoppingQuantity(rawName) {
  const n = String(rawName || '').trim().toLowerCase();
  if (!n) return { amount: 1, unit: 'Stk.' };

  // Typische Stück- / Packungsartikel
  if (/(^|\b)(eier|ei)(\b|$)/.test(n)) return { amount: 6, unit: 'Stk.' };
  if (/(banane|apfel|äpfel|birne|orange|mandarine|kiwi)/.test(n)) return { amount: 4, unit: 'Stk.' };
  if (/(avocado|paprika|zucchini|zitrone|limette|zwiebel|rote zwiebel|proteinriegel|schokoriegel|riegel|snickers|twix|mars|knoppers|hanuta|duplo)/.test(n)) {
    return { amount: 2, unit: 'Stk.' };
  }
  if (/(milch|hafermilch|sojamilch|mandelmilch|pflanzendrink|gurke|salat|eisberg|knoblauch|ingwer|mango|ananas|brot|vollkornbrot|toast|wrap|tortilla|feta|mozzarella|räuchertofu|tofu|thunfisch|mineralwasser|kaffee|tee|spülmittel|toilettenpapier|küchenrolle)/.test(n)) {
    return { amount: 1, unit: 'Stk.' };
  }

  // Typische lose / abgewogene Lebensmittel in Gramm
  if (/(skyr|magerquark|quark|joghurt|haferflocken|reis|basmatireis|nudel|pasta|spaghetti|kartoffel|süßkartoffel|brokkoli|möhre|karotte)/.test(n)) {
    return { amount: 500, unit: 'g' };
  }
  if (/(hähnchen|pute|rind|hackfleisch|fleisch)/.test(n)) {
    return { amount: 400, unit: 'g' };
  }
  if (/(lachs|fisch|garnelen|tomate|spinat|beeren|heidelbeeren|himbeeren|erdbeeren|trauben|olivenöl|öl)/.test(n)) {
    return { amount: 250, unit: 'g' };
  }
  if (/(frischkäse|hüttenkäse|käse|gouda|parmesan|walnuss|walnüsse|mandel|cashew|nüsse|erdnussmus|mandelmus|schokolade)/.test(n)) {
    return { amount: 200, unit: 'g' };
  }
  return { amount: 250, unit: 'g' };
}

function getShoppingItemUnit(item) {
  return item && item.unit === 'Stk.' ? 'Stk.' : 'g';
}

function formatShoppingQty(item) {
  const amt = Math.max(0, Math.round(Number(item?.grams) || 0));
  if (amt <= 0) return '';
  return getShoppingItemUnit(item) === 'Stk.' ? `${amt} Stk.` : `${amt}g`;
}

function mergeIngredientsIntoShoppingList(rawItems, sourceLabel = 'Rezept') {
  const list = ensureShoppingList();
  let addedOrUpdated = 0;
  const now = Date.now();

  (rawItems || []).forEach((raw, idx) => {
    const name = String(raw?.name || '').trim();
    if (!name) return;
    const unit = raw?.unit === 'Stk.' ? 'Stk.' : 'g';
    const grams = Math.max(0, Math.round(Number(raw?.grams) || 0));
    const norm = name.toLowerCase();
    const existing = list.find(it => !it.checked && String(it.name || '').trim().toLowerCase() === norm && getShoppingItemUnit(it) === unit);
    if (existing) {
      if (grams > 0) existing.grams = (Number(existing.grams) || 0) + grams;
    } else {
      list.unshift({
        id: 'shop_' + (now + idx) + '_' + Math.floor(Math.random() * 1000),
        name,
        grams,
        unit,
        checked: false,
        source: sourceLabel
      });
    }
    recordShoppingHistoryItem({ name, grams: grams > 0 ? grams : suggestShoppingQuantity(name).amount, unit }, true);
    addedOrUpdated++;
  });

  if (addedOrUpdated > 0) {
    saveState();
    render();
  }
  return addedOrUpdated;
}

function buildShoppingListFromPlan(daysCount = 7) {
  const dates = getMealPlanDates(daysCount);
  const aggregated = [];
  dates.forEach(d => {
    getPlannedMealsForDate(d.dateStr).forEach(m => {
      if (Array.isArray(m.items) && m.items.length) {
        m.items.forEach(it => aggregated.push({ name: it.name, grams: it.grams }));
      } else if (m.kind === 'recipe' && m.refId) {
        const rec = (state.recipes || []).find(r => r.id === m.refId);
        if (rec) (rec.items || []).forEach(it => aggregated.push({ name: it.name, grams: it.grams }));
      } else if (m.name) {
        aggregated.push({ name: m.name, grams: 0 });
      }
    });
  });

  if (!aggregated.length) {
    showToast('Noch keine Mahlzeiten im 7-Tage-Plan – wähle unten einfach Rezepte aus.');
    openShoppingListModal();
    return;
  }

  const cnt = mergeIngredientsIntoShoppingList(aggregated, 'Wochenplan');
  openShoppingListModal();
  showToast(`🛒 ${cnt} Zutat-Position(en) aus dem Wochenplan übernommen`);
}

function stepShoppingRecipeCount(recipeId, delta) {
  const cur = Number(shoppingRecipeCounts[recipeId]) || 0;
  shoppingRecipeCounts[recipeId] = Math.max(0, Math.min(14, cur + delta));
  openShoppingListModal();
}

function addSelectedRecipesToShoppingList() {
  const aggregated = [];
  (state.recipes || []).forEach(rec => {
    const mult = Number(shoppingRecipeCounts[rec.id]) || 0;
    if (mult <= 0) return;
    (rec.items || []).forEach(it => {
      aggregated.push({
        name: it.name,
        grams: Math.max(1, Math.round((Number(it.grams) || 100) * mult))
      });
    });
  });

  if (!aggregated.length) {
    showToast('Bitte zuerst mindestens ein Rezept oben auswählen.');
    return;
  }

  const cnt = mergeIngredientsIntoShoppingList(aggregated, 'Rezepte');
  shoppingRecipeCounts = {};
  shoppingImportDrawerOpen = false;
  openShoppingListModal();
  showToast(`🛒 ${cnt} Zutat(en) aus Rezepten zur Einkaufsliste hinzugefügt`);
}

const SHOPPING_STAPLE_SUGGESTIONS = [
  'Skyr', 'Magerquark', 'Körniger Frischkäse', 'Eier', 'Haferflocken', 'Sojamilch', 'Hafermilch',
  'Hähnchenbrust', 'Lachs', 'Räuchertofu', 'Tofu', 'Thunfisch', 'Basmatireis', 'Vollkornnudeln',
  'Vollkornbrot', 'Wraps', 'Kartoffeln', 'Süßkartoffeln', 'Brokkoli', 'Spinat', 'Tomaten',
  'Paprika', 'Gurke', 'Zucchini', 'Zwiebeln', 'Rote Zwiebeln', 'Knoblauch', 'Ingwer', 'Avocado',
  'Äpfel', 'Bananen', 'Heidelbeeren', 'Himbeeren', 'Zitronen', 'Olivenöl', 'Walnüsse', 'Mandeln',
  'Cashews', 'Erdnussmus', 'Proteinriegel', 'Kaffee', 'Mineralwasser', 'Kräuterquark', 'Feta', 'Mozzarella'
];

function parseShoppingInputWithQty(rawVal) {
  const trimmed = String(rawVal || '').trim();
  const gramMatch = trimmed.match(/^(\d+)\s*(?:g|gr|gramm|ml)\s+(.*)$/i);
  if (gramMatch) {
    return { explicitAmount: Number(gramMatch[1]), explicitUnit: 'g', query: gramMatch[2].trim() };
  }
  const stkMatch = trimmed.match(/^(\d+)\s*(?:stk\.?|stück|x|×)\s*(.*)$/i);
  if (stkMatch) {
    return { explicitAmount: Number(stkMatch[1]), explicitUnit: 'Stk.', query: stkMatch[2].trim() };
  }
  const plainNumMatch = trimmed.match(/^(\d+)\s+(.+)$/);
  if (plainNumMatch) {
    const num = Number(plainNumMatch[1]);
    const rest = plainNumMatch[2].trim();
    const sug = suggestShoppingQuantity(rest);
    return { explicitAmount: num, explicitUnit: num >= 30 ? 'g' : sug.unit, query: rest };
  }
  return { explicitAmount: 0, explicitUnit: null, query: trimmed };
}

function renderShoppingSuggestions(rawVal) {
  const box = document.getElementById('shopping-suggestions');
  if (!box) return;
  const parsed = parseShoppingInputWithQty(rawVal);
  const qRaw = parsed.query;
  const q = qRaw.toLowerCase();
  if (q.length < 2) {
    box.innerHTML = '';
    return;
  }

  const pool = new Map();
  const historyMap = new Map();
  const addToPool = (label) => {
    const clean = String(label || '').trim();
    if (clean.length < 2) return;
    const key = clean.toLowerCase();
    if (!pool.has(key)) pool.set(key, clean);
  };
  ensureShoppingHistory().forEach(it => {
    const clean = String(it?.name || '').trim();
    if (clean.length >= 2) {
      historyMap.set(clean.toLowerCase(), it);
      addToPool(clean);
    }
  });
  ensureShoppingList().forEach(it => addToPool(it.name));
  SHOPPING_STAPLE_SUGGESTIONS.forEach(addToPool);
  getFoodSuggestions(qRaw).forEach(addToPool);

  const starts = [];
  const contains = [];
  pool.forEach((label, key) => {
    if (key.startsWith(q)) starts.push(label);
    else if (key.includes(q)) contains.push(label);
  });
  const matches = [...starts, ...contains].slice(0, 7);
  if (!matches.length) {
    box.innerHTML = '';
    return;
  }

  box.innerHTML = matches.map(label => {
    const safe = label.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const histHit = historyMap.get(label.toLowerCase());
    const sug = histHit
      ? { amount: Math.max(1, Math.round(Number(histHit.grams) || 1)), unit: histHit.unit === 'Stk.' ? 'Stk.' : 'g' }
      : suggestShoppingQuantity(label);
    const amount = parsed.explicitAmount > 0 ? parsed.explicitAmount : sug.amount;
    const unit = parsed.explicitUnit || sug.unit;
    const qtyLabel = unit === 'Stk.' ? `${amount} Stk.` : `${amount}g`;
    return `
      <button type="button" onclick="pickShoppingSuggestion('${safe}', ${amount}, '${unit}')"
        class="px-2.5 py-1 rounded-full bg-zinc-900 hover:bg-emerald-500/20 border border-border hover:border-emerald-500/45 text-xs text-zinc-200 hover:text-emerald-300 transition">
        + <strong class="text-emerald-400">${qtyLabel}</strong> ${escapeHtmlAttr(label)}
      </button>
    `;
  }).join('');
}

let shoppingQtyDraft = null;

function openShoppingQtyPrompt(name, amount, unit, source = 'Manuell') {
  const cleanName = String(name || '').trim();
  if (!cleanName) return;
  const sug = suggestShoppingQuantity(cleanName);
  const safeUnit = unit === 'Stk.' || unit === 'g' ? unit : sug.unit;
  const safeAmount = Number(amount) > 0 ? Math.round(Number(amount)) : sug.amount;
  shoppingQtyDraft = { name: cleanName, amount: safeAmount, unit: safeUnit, source };
  openShoppingListModal();
  const inp = document.getElementById('shop-prompt-amount');
  if (inp) {
    inp.focus();
    inp.select?.();
  }
}

function closeShoppingQtyPrompt() {
  shoppingQtyDraft = null;
  openShoppingListModal();
}

function setShoppingQtyDraftAmount(val) {
  if (!shoppingQtyDraft) return;
  shoppingQtyDraft.amount = Math.max(1, Math.round(Number(val) || 1));
  openShoppingListModal();
}

function stepShoppingQtyDraft(dir) {
  if (!shoppingQtyDraft) return;
  const inp = document.getElementById('shop-prompt-amount');
  const cur = Math.max(1, Math.round(Number(inp ? inp.value : shoppingQtyDraft.amount) || 1));
  const step = shoppingQtyDraft.unit === 'Stk.' ? 1 : (cur <= 100 ? 25 : 50);
  shoppingQtyDraft.amount = Math.max(1, cur + dir * step);
  openShoppingListModal();
}

function setShoppingQtyDraftUnit(newUnit) {
  if (!shoppingQtyDraft) return;
  const targetUnit = newUnit === 'Stk.' ? 'Stk.' : 'g';
  if (shoppingQtyDraft.unit === targetUnit) return;
  shoppingQtyDraft.unit = targetUnit;
  if (targetUnit === 'Stk.' && shoppingQtyDraft.amount >= 30) shoppingQtyDraft.amount = 1;
  if (targetUnit === 'g' && shoppingQtyDraft.amount <= 20) shoppingQtyDraft.amount = 250;
  openShoppingListModal();
}

function openEditShoppingItemQtyPrompt(id) {
  const item = ensureShoppingList().find(it => it.id === id);
  if (!item) return;
  const unit = getShoppingItemUnit(item);
  const amount = Math.max(1, Math.round(Number(item.grams) || suggestShoppingQuantity(item.name).amount || 1));
  shoppingQtyDraft = { editId: item.id, name: item.name, amount, unit, source: item.source || 'Manuell' };
  openShoppingListModal();
  const inp = document.getElementById('shop-prompt-amount');
  if (inp) {
    inp.focus();
    inp.select?.();
  }
}

function confirmShoppingQtyPrompt(event) {
  if (event) event.preventDefault();
  if (!shoppingQtyDraft) return;
  const inp = document.getElementById('shop-prompt-amount');
  const finalAmount = Math.max(1, Math.round(Number(inp ? inp.value : shoppingQtyDraft.amount) || shoppingQtyDraft.amount || 1));
  const { editId, name, unit, source } = shoppingQtyDraft;
  shoppingQtyDraft = null;
  if (editId) {
    const item = ensureShoppingList().find(it => it.id === editId);
    if (item) {
      item.grams = finalAmount;
      item.unit = unit;
      recordShoppingHistoryItem(item, false);
      saveState();
      render();
    }
    openShoppingListModal();
    return;
  }
  mergeIngredientsIntoShoppingList([{ name, grams: finalAmount, unit }], source);
  openShoppingListModal();
  const mainInp = document.getElementById('shopping-manual-input');
  if (mainInp) mainInp.focus();
}

function pickShoppingSuggestion(name, amount = 0, unit = null) {
  if (!name) return;
  openShoppingQtyPrompt(name, amount, unit, 'Vorschlag');
}

function addManualShoppingItem(event) {
  if (event) event.preventDefault();
  const inp = document.getElementById('shopping-manual-input');
  const raw = (inp?.value || '').trim();
  if (!raw) return;
  const parsed = parseShoppingInputWithQty(raw);
  const name = parsed.query || raw;
  const sug = suggestShoppingQuantity(name);
  const amount = parsed.explicitAmount > 0 ? parsed.explicitAmount : sug.amount;
  const unit = parsed.explicitUnit || sug.unit;
  openShoppingQtyPrompt(name, amount, unit, 'Manuell');
}

function toggleEditShoppingItemQty(id) {
  editingShoppingItemId = editingShoppingItemId === id ? null : id;
  openShoppingListModal();
}

function updateShoppingItemQty(id, newAmount) {
  const item = ensureShoppingList().find(it => it.id === id);
  if (!item) return;
  item.grams = Math.max(1, Math.round(Number(newAmount) || 1));
  recordShoppingHistoryItem(item, false);
  saveState();
  render();
  openShoppingListModal();
}

function toggleShoppingItemUnit(id) {
  const item = ensureShoppingList().find(it => it.id === id);
  if (!item) return;
  const wasStk = getShoppingItemUnit(item) === 'Stk.';
  if (wasStk) {
    item.unit = 'g';
    if ((Number(item.grams) || 0) <= 20) item.grams = 250;
  } else {
    item.unit = 'Stk.';
    if ((Number(item.grams) || 0) >= 30) item.grams = 1;
  }
  recordShoppingHistoryItem(item, false);
  saveState();
  render();
  openShoppingListModal();
}

function confirmShoppingItemQty(id) {
  const inp = document.getElementById(`shop-qty-${id}`);
  if (inp) {
    const item = ensureShoppingList().find(it => it.id === id);
    if (item) {
      item.grams = Math.max(1, Math.round(Number(inp.value) || 1));
      recordShoppingHistoryItem(item, false);
      saveState();
      render();
    }
  }
  editingShoppingItemId = null;
  openShoppingListModal();
}

function toggleShoppingItem(id) {
  const item = ensureShoppingList().find(it => it.id === id);
  if (!item) return;
  item.checked = !item.checked;
  if (item.checked) {
    recordShoppingHistoryItem(item, true);
  }
  saveState();
  render();
  openShoppingListModal();
}

function deleteShoppingItem(id) {
  state.shoppingList = ensureShoppingList().filter(it => it.id !== id);
  markDeletedId(id);
  saveState();
  render();
  openShoppingListModal();
}

function clearCheckedShoppingItems() {
  const list = ensureShoppingList();
  list.filter(it => it.checked).forEach(it => {
    recordShoppingHistoryItem(it, false);
    markDeletedId(it.id);
  });
  state.shoppingList = list.filter(it => !it.checked);
  saveState();
  render();
  openShoppingListModal();
}

function clearAllShoppingItems() {
  const list = ensureShoppingList();
  if (!list.length) return;
  showConfirmDialog({
    title: 'Einkaufsliste leeren?',
    message: 'Alle Einträge werden gelöscht, auch die bereits abgehakten.',
    detail: `${list.length} ${list.length === 1 ? 'Eintrag' : 'Einträge'}`,
    confirmLabel: 'Alles löschen', cancelLabel: 'Abbrechen', icon: '🛒', danger: true,
    onConfirm: () => {
      list.forEach(it => markDeletedId(it.id));
      state.shoppingList = [];
      editingShoppingItemId = null;
      saveState();
      render();
      openShoppingListModal();
      showToast('🗑️ Einkaufsliste geleert');
    }
  });
}

function copyShoppingListToClipboard() {
  const openItems = ensureShoppingList().filter(it => !it.checked);
  if (!openItems.length) {
    showToast('Keine offenen Artikel auf der Einkaufsliste.');
    return;
  }
  const text = '🛒 Einkaufsliste (Ember)\n' + openItems.map(it => {
    const q = formatShoppingQty(it);
    return `- [ ] ${q ? `${q} ` : ''}${it.name}`;
  }).join('\n');
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(text)
      .then(() => showToast('📋 Einkaufsliste in Zwischenablage kopiert'))
      .catch(() => showToast('Kopieren fehlgeschlagen'));
  } else {
    showToast('Zwischenablage in diesem Browser nicht verfügbar');
  }
}

let shoppingImportDrawerOpen = false;
let shoppingListHistoryPushed = false;

function toggleShoppingImportDrawer() {
  shoppingImportDrawerOpen = !shoppingImportDrawerOpen;
  openShoppingListModal();
}

function closeShoppingListModal(fromPopState = false) {
  const hadHist = shoppingListHistoryPushed;
  shoppingQtyDraft = null;
  shoppingListHistoryPushed = false;
  const overlay = document.getElementById('shoppingFullscreenOverlay');
  if (overlay) overlay.remove();
  if (!fromPopState && hadHist && typeof window !== 'undefined' && window.history && typeof window.history.back === 'function') {
    try {
      if (window.history.state && window.history.state.ffView === 'shoppingList') {
        window.history.back();
      }
    } catch (e) {}
  }
}

function openShoppingListModal() {
  // Evtl. offenes Plan-Modal sauber schließen, damit die Einkaufsliste allein den ganzen Bildschirm einnimmt
  const backdrop = document.getElementById('modal-backdrop');
  if (backdrop) backdrop.classList.add('hidden');

  const list = ensureShoppingList();
  const openItems = list.filter(it => !it.checked);
  const doneItems = list.filter(it => it.checked);
  const recentItems = getRecentShoppingSuggestions(12);
  const selectedRecipeTotal = Object.values(shoppingRecipeCounts).reduce((s, n) => s + (Number(n) || 0), 0);

  let overlay = document.getElementById('shoppingFullscreenOverlay');
  const isFreshOpen = !overlay;
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'shoppingFullscreenOverlay';
    overlay.className = 'fixed inset-0 z-50 bg-bg flex flex-col';
    document.body.appendChild(overlay);
  }
  if (isFreshOpen && !shoppingListHistoryPushed && typeof window !== 'undefined' && window.history && typeof window.history.pushState === 'function') {
    try {
      const baseHref = window.location ? String(window.location.href || '').split('#')[0] : '';
      const nextUrl = baseHref ? `${baseHref}#food/shopping` : '#food/shopping';
      window.history.pushState({ ffView: 'shoppingList' }, '', nextUrl);
      shoppingListHistoryPushed = true;
    } catch (e) {}
  }

  overlay.innerHTML = `
    <!-- Vollbild-Header -->
    <header class="shrink-0 bg-bg/95 backdrop-blur-md border-b border-border px-4 py-3">
      <div class="max-w-3xl mx-auto flex items-center justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-white">🛒 Einkaufsliste</h3>
          <p class="text-[11px] text-zinc-400">${openItems.length} offen · ${doneItems.length} erledigt</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="toggleShoppingGroupByDepartment()" title="Nach Supermarkt-Abteilungen gruppieren"
            class="px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
              shoppingGroupByDepartment
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-card hover:bg-cardHover border-border text-zinc-400'
            }">
            🏪 Abteilungen
          </button>
          <button type="button" onclick="toggleShoppingImportDrawer()"
            class="px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
              shoppingImportDrawerOpen
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-card hover:bg-cardHover border-border text-zinc-200'
            }">
            ${shoppingImportDrawerOpen ? '▲ Füllen' : '+ Plan / Rezepte'}
          </button>
          <button type="button" onclick="closeShoppingListModal()" title="Schließen" aria-label="Einkaufsliste schließen"
            class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 hover:text-white text-xs font-semibold">
            ✕
          </button>
        </div>
      </div>
    </header>

    <!-- Hauptbereich: Einkaufsliste über den gesamten Bildschirm -->
    <div class="flex-1 overflow-y-auto px-4 py-3">
      <div class="max-w-3xl mx-auto space-y-2">
        ${shoppingImportDrawerOpen ? `
          <div class="rounded-2xl bg-card border border-emerald-500/30 p-3.5 space-y-2.5 mb-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-white">Automatisch füllen</span>
              <button type="button" onclick="buildShoppingListFromPlan(7)"
                class="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition">
                📅 Aus Wochenplan (7T)
              </button>
            </div>
            ${(state.recipes || []).length > 0 ? `
              <div class="space-y-2 pt-1 border-t border-border">
                <div class="text-[11px] text-zinc-400">Rezepte antippen (Portionen summieren):</div>
                <div class="flex flex-wrap gap-1.5">
                  ${(state.recipes || []).map(r => {
                    const cnt = Number(shoppingRecipeCounts[r.id]) || 0;
                    return `
                      <div class="inline-flex items-center rounded-xl border text-xs overflow-hidden ${
                        cnt > 0 ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200' : 'bg-zinc-900 border-border text-zinc-300'
                      }">
                        <button type="button" onclick="stepShoppingRecipeCount('${r.id}', 1)" class="px-2.5 py-1.5 hover:bg-white/5 transition">
                          ${cnt > 0 ? `<strong>${cnt}×</strong> ` : '+ '}${escapeHtmlAttr(r.name)}
                        </button>
                        ${cnt > 0 ? `<button type="button" onclick="stepShoppingRecipeCount('${r.id}', -1)" class="px-2 py-1.5 border-l border-emerald-500/30 hover:bg-white/10 text-emerald-300">−</button>` : ''}
                      </div>
                    `;
                  }).join('')}
                </div>
                ${selectedRecipeTotal > 0 ? `
                  <button type="button" onclick="addSelectedRecipesToShoppingList()"
                    class="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
                    ✓ Zutaten aus ${selectedRecipeTotal} Rezept-Portion(en) übernehmen
                  </button>
                ` : ''}
              </div>
            ` : ''}
          </div>
        ` : ''}

        ${list.length > 0 ? `
          ${openItems.length > 0 ? (() => {
            const renderOpenTile = (it) => {
              const qtyStr = formatShoppingQty(it);
              const icon = getShoppingItemIcon(it.name);
              return `
                <div class="relative aspect-square rounded-2xl bg-card hover:bg-cardHover border border-emerald-500/30 p-2.5 flex flex-col items-center justify-between text-center transition select-none">
                  <button type="button" onclick="deleteShoppingItem('${it.id}')" title="Entfernen" aria-label="Entfernen"
                    class="absolute top-1.5 right-1.5 w-6 h-6 flex items-center justify-center rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/15 text-[11px] transition z-10">✕</button>
                  <button type="button" onclick="toggleShoppingItem('${it.id}')"
                    class="w-full flex-1 flex flex-col items-center justify-center gap-1 pt-2 px-0.5 min-h-0">
                    <span class="text-2xl leading-none">${icon}</span>
                    <span class="text-xs font-semibold text-white leading-tight line-clamp-2 break-words w-full">${escapeHtmlAttr(it.name)}</span>
                  </button>
                  <button type="button" onclick="openEditShoppingItemQtyPrompt('${it.id}')" title="Menge / Einheit anpassen"
                    class="w-full mt-1 py-1 px-1.5 rounded-xl bg-zinc-900/90 hover:bg-emerald-500/20 border border-border hover:border-emerald-500/45 text-[11px] font-semibold text-emerald-400 truncate transition">
                    ${qtyStr || 'Menge'}
                  </button>
                </div>
              `;
            };

            if (!shoppingGroupByDepartment) {
              return `<div class="grid grid-cols-3 sm:grid-cols-4 gap-2.5">${openItems.map(renderOpenTile).join('')}</div>`;
            }

            return `
              <div class="space-y-3.5">
                ${SHOPPING_DEPARTMENTS.map(dept => {
                  const deptItems = openItems.filter(it => getShoppingDepartment(it.name) === dept.id);
                  if (!deptItems.length) return '';
                  return `
                    <div class="space-y-2" data-shop-dept="${dept.id}">
                      <div class="flex items-center justify-between px-0.5">
                        <span class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">${dept.icon} ${dept.label}</span>
                        <span class="text-[10px] text-zinc-500">${deptItems.length}</span>
                      </div>
                      <div class="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                        ${deptItems.map(renderOpenTile).join('')}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `;
          })() : ''}

          ${doneItems.length > 0 ? `
            <div class="${openItems.length > 0 ? 'pt-3 mt-2 border-t border-border/70' : ''} space-y-2">
              <div class="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 px-0.5">Erledigt (${doneItems.length})</div>
              <div class="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                ${doneItems.map(it => {
                  const qtyStr = formatShoppingQty(it);
                  const icon = getShoppingItemIcon(it.name);
                  return `
                    <div class="relative aspect-square rounded-2xl bg-zinc-950/70 border border-zinc-900 p-2.5 flex flex-col items-center justify-between text-center opacity-60 hover:opacity-85 transition select-none">
                      <span class="absolute top-1.5 left-1.5 w-5 h-5 rounded-md bg-emerald-500/20 border border-emerald-500/45 text-emerald-300 text-[10px] font-bold flex items-center justify-center">✓</span>
                      <button type="button" onclick="deleteShoppingItem('${it.id}')" title="Entfernen" aria-label="Entfernen"
                        class="absolute top-1.5 right-1.5 w-6 h-6 flex items-center justify-center rounded-lg text-zinc-600 hover:text-rose-400 hover:bg-rose-500/15 text-[11px] transition z-10">✕</button>
                      <button type="button" onclick="toggleShoppingItem('${it.id}')"
                        class="w-full flex-1 flex flex-col items-center justify-center gap-1 pt-2 px-0.5 min-h-0">
                        <span class="text-xl leading-none grayscale">${icon}</span>
                        <span class="text-xs font-medium text-zinc-400 line-through leading-tight line-clamp-2 break-words w-full">${escapeHtmlAttr(it.name)}</span>
                      </button>
                      <span class="w-full mt-1 py-0.5 px-1.5 rounded-lg bg-zinc-900/60 text-[10px] text-zinc-500 truncate">
                        ${qtyStr || '✓'}
                      </span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}
        ` : `
          <div class="rounded-3xl bg-card border border-dashed border-zinc-700 p-8 text-center space-y-3 mt-6">
            <div class="text-3xl">🛒</div>
            <p class="text-sm font-medium text-zinc-200">Deine Einkaufsliste ist noch leer</p>
            <p class="text-xs text-zinc-400">Füge unten einen Artikel hinzu oder fülle sie direkt aus deinem Wochenplan bzw. deinen Rezepten.</p>
            <div class="flex justify-center gap-2 pt-1">
              <button type="button" onclick="buildShoppingListFromPlan(7)"
                class="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
                📅 Aus Wochenplan
              </button>
              <button type="button" onclick="toggleShoppingImportDrawer()"
                class="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-xs transition">
                📖 Rezepte wählen
              </button>
            </div>
          </div>
        `}

        ${recentItems.length > 0 ? `
          <div class="pt-3 mt-2 border-t border-border/70 space-y-2">
            <div class="flex items-center justify-between gap-2 px-0.5">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Zuletzt gekauft</span>
              <span class="text-[10px] text-zinc-500">Antippen → direkt auf die Liste</span>
            </div>
            <div class="grid grid-cols-3 sm:grid-cols-4 gap-2">
              ${recentItems.map(rc => {
                const safeName = String(rc.name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                const unit = rc.unit === 'Stk.' ? 'Stk.' : 'g';
                const amt = Math.max(1, Math.round(Number(rc.grams) || 1));
                const qtyLabel = unit === 'Stk.' ? `${amt} Stk.` : `${amt}g`;
                const icon = getShoppingItemIcon(rc.name);
                return `
                  <button type="button" onclick="readdRecentShoppingItem('${safeName}', ${amt}, '${unit}')"
                    class="relative aspect-square rounded-2xl bg-zinc-900/90 hover:bg-emerald-500/15 border border-border hover:border-emerald-500/45 p-2.5 flex flex-col items-center justify-between text-center transition">
                    <span class="absolute top-1.5 right-2 text-emerald-400 font-bold text-xs">+</span>
                    <div class="flex-1 flex flex-col items-center justify-center gap-1 pt-1 min-h-0 w-full">
                      <span class="text-xl leading-none">${icon}</span>
                      <span class="text-xs font-medium text-zinc-200 leading-tight line-clamp-2 break-words w-full">${escapeHtmlAttr(rc.name)}</span>
                    </div>
                    <span class="w-full mt-1 py-0.5 px-1.5 rounded-lg bg-zinc-950/80 border border-zinc-800 text-[10px] font-medium text-zinc-400 truncate">${qtyLabel}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    </div>

    <!-- Unten angedockte Eingabe- & Aktionsleiste -->
    <footer class="shrink-0 bg-bg/95 backdrop-blur-md border-t border-border px-4 py-3">
      <div class="max-w-3xl mx-auto space-y-2">
        <div id="shopping-suggestions" class="flex flex-wrap gap-1.5"></div>
        <form onsubmit="addManualShoppingItem(event)" class="flex gap-2 min-w-0">
          <input id="shopping-manual-input" type="search" name="ff_shopping_lookup" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" enterkeyhint="done" placeholder="Artikel eingeben (z. B. Avocado, Milch, Skyr, 500g Reis…)"
            oninput="renderShoppingSuggestions(this.value)"
            class="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500" />
          <button type="submit" class="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm shrink-0 transition">
            +
          </button>
        </form>
        <div class="flex gap-2 flex-wrap">
          <button type="button" onclick="copyShoppingListToClipboard()"
            class="flex-1 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 font-semibold text-xs transition">
            📋 Kopieren
          </button>
          ${doneItems.length > 0 ? `
            <button type="button" onclick="clearCheckedShoppingItems()"
              class="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 font-semibold text-xs transition">
              Erledigte (${doneItems.length})
            </button>
          ` : ''}
          ${list.length > 0 ? `
            <button type="button" onclick="clearAllShoppingItems()"
              class="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-rose-500/15 border border-border hover:border-rose-500/35 text-zinc-400 hover:text-rose-300 font-semibold text-xs inline-flex items-center gap-1.5 transition">
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 6h18"/>
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
              </svg>
              <span>Alle löschen</span>
            </button>
          ` : ''}
        </div>
      </div>
    </footer>

    ${shoppingQtyDraft ? (() => {
      const d = shoppingQtyDraft;
      const isStk = d.unit === 'Stk.';
      const presets = isStk ? [1, 2, 3, 4, 6, 10] : [100, 200, 250, 400, 500, 1000];
      const step = isStk ? 1 : (d.amount <= 100 ? 25 : 50);
      const qtyPreview = isStk ? `${d.amount} Stk.` : `${d.amount}g`;
      return `
        <div class="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
          <form onsubmit="confirmShoppingQtyPrompt(event)" class="w-full max-w-sm rounded-3xl bg-card border border-border p-5 space-y-4 shadow-2xl">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">Menge anpassen</div>
                <h4 class="text-base font-semibold text-white truncate mt-0.5">${escapeHtmlAttr(d.name)}</h4>
              </div>
              <button type="button" onclick="closeShoppingQtyPrompt()" class="text-zinc-400 hover:text-white px-2 py-1 text-sm">✕</button>
            </div>

            <div class="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-border">
              <button type="button" onclick="setShoppingQtyDraftUnit('g')"
                class="py-1.5 rounded-xl text-xs font-semibold transition ${!isStk ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/45' : 'text-zinc-400 hover:text-zinc-200'}">
                Gramm (g)
              </button>
              <button type="button" onclick="setShoppingQtyDraftUnit('Stk.')"
                class="py-1.5 rounded-xl text-xs font-semibold transition ${isStk ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/45' : 'text-zinc-400 hover:text-zinc-200'}">
                Stück (Stk.)
              </button>
            </div>

            <div class="flex flex-wrap gap-1.5">
              ${presets.map(p => `
                <button type="button" onclick="setShoppingQtyDraftAmount(${p})"
                  class="px-2.5 py-1.5 rounded-xl text-xs font-medium border transition ${
                    d.amount === p
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-zinc-900 hover:bg-zinc-800 border-border text-zinc-300'
                  }">
                  ${isStk ? `${p} Stk.` : `${p}g`}
                </button>
              `).join('')}
            </div>

            <div class="flex items-center gap-2">
              <button type="button" onclick="stepShoppingQtyDraft(-1)"
                class="px-3.5 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-sm font-bold text-zinc-200 shrink-0 transition">−${step}</button>
              <div class="flex-1 flex items-center gap-1.5 bg-zinc-900 border border-zinc-700 focus-within:border-emerald-500 rounded-2xl px-3.5 py-2.5">
                <input id="shop-prompt-amount" type="number" inputmode="decimal" min="1" value="${d.amount}"
                  oninput="if(shoppingQtyDraft){shoppingQtyDraft.amount=Math.max(1,Math.round(Number(this.value)||1));}"
                  class="w-full bg-transparent text-lg font-bold text-white text-center focus:outline-none" />
                <span class="text-xs font-semibold text-zinc-400 shrink-0">${d.unit}</span>
              </div>
              <button type="button" onclick="stepShoppingQtyDraft(1)"
                class="px-3.5 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-sm font-bold text-zinc-200 shrink-0 transition">+${step}</button>
            </div>

            <div class="flex gap-2 pt-1">
              <button type="button" onclick="closeShoppingQtyPrompt()"
                class="px-4 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 font-semibold text-xs transition">
                Abbrechen
              </button>
              <button type="submit"
                class="flex-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
                ✓ ${d.editId ? 'Speichern' : 'Hinzufügen'} (${qtyPreview})
              </button>
            </div>
          </form>
        </div>
      `;
    })() : ''}
  `;

  if (appLang === 'es' && typeof applyI18nToSubtree === 'function') {
    applyI18nToSubtree(overlay, false);
  }
}

function setFoodSubTab(sub) {
  foodSubTab = sub;
  if (sub !== 'recipes') {
    editingRecipe = null;
    viewingRecipeId = null;
  }
  render();
}

function getFoodTabConfig() {
  if (!state.foodTabConfig || typeof state.foodTabConfig !== 'object') {
    state.foodTabConfig = { showPlan: false };
  }
  return { showPlan: state.foodTabConfig.showPlan === true };
}

function toggleFoodPlanButton() {
  const cfg = getFoodTabConfig();
  state.foodTabConfig = { showPlan: !cfg.showPlan };
  saveState();
  render();
  openFoodTabSettingsModal();
}

function openFoodTabSettingsModal() {
  const cfg = getFoodTabConfig();
  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Food-Ansicht anpassen</h3>
          <p class="text-[11px] text-zinc-400">Schnellzugriffe im Food-Tab ein- oder ausblenden</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <button type="button" onclick="toggleFoodPlanButton()"
        class="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition ${
          cfg.showPlan
            ? 'bg-emerald-500/15 border-emerald-500/45 text-white'
            : 'bg-zinc-900/90 border-border text-zinc-200 hover:bg-zinc-800'
        }">
        <div class="text-left min-w-0">
          <div class="text-xs font-semibold">📅 Ernährungsplan-Button</div>
          <div class="text-[11px] text-zinc-400 mt-0.5">Zeigt „Plan“ oben neben Einkauf</div>
        </div>
        <span class="px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 ${
          cfg.showPlan ? 'bg-emerald-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400'
        }">${cfg.showPlan ? 'An' : 'Aus'}</span>
      </button>

      ${typeof invRenderSettingsToggle === 'function' ? invRenderSettingsToggle() : ''}

      ${typeof matRenderStatus === 'function' ? matRenderStatus() : ''}

      ${typeof matMirrorRenderCard === 'function' ? matMirrorRenderCard() : ''}

      <button type="button" onclick="closeModal(); openMealPlanModal();"
        class="w-full py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-emerald-300 font-semibold text-xs transition">
        📅 Ernährungsplan jetzt direkt öffnen
      </button>

      <button type="button" onclick="closeModal()"
        class="w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
        Fertig
      </button>
    </div>
  `);
  if (typeof matRefreshStatus === 'function') matRefreshStatus();
  if (typeof matMirrorUpdateStatusUi === 'function') matMirrorUpdateStatusUi();
}

function renderQuickRelogBar() {
  const targetDate = state.selectedDate || getTodayStr();
  const yesterdayStr = getOffsetDateStr(targetDate, -1);
  const yesterdayCount = (state.logs?.[yesterdayStr]?.entries || []).length;

  const recentMap = new Map();
  for (let i = 1; i <= 7; i++) {
    const dStr = getOffsetDateStr(targetDate, -i);
    const entries = state.logs?.[dStr]?.entries || [];
    for (let j = entries.length - 1; j >= 0; j--) {
      const e = entries[j];
      if (!e?.name) continue;
      const key = e.name.trim().toLowerCase();
      if (!recentMap.has(key)) {
        recentMap.set(key, { dateStr: dStr, entry: e });
      }
      if (recentMap.size >= 12) break;
    }
    if (recentMap.size >= 12) break;
  }

  const chips = Array.from(recentMap.values());
  if (!yesterdayCount && !chips.length) return '';

  return `
    <div class="bg-card border border-border rounded-3xl p-3.5 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <span class="text-xs font-semibold text-white">Schnell-Re-Logging</span>
          <span class="text-[11px] text-zinc-500">letzte 7 Tage</span>
        </div>
        ${yesterdayCount > 0 ? `
          <button type="button" onclick="copyAllFoodFromDate('${yesterdayStr}')"
            class="px-2.5 py-1 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold transition">
            + Gestern komplett (${yesterdayCount})
          </button>
        ` : ''}
      </div>
      ${chips.length > 0 ? `
        <div class="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          ${chips.map(({ dateStr, entry }) => {
            const m = getEntryMacros(entry);
            const safeName = String(entry.name).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
            return `
              <button type="button" onclick="copyFoodEntryToDate('${dateStr}', '${entry.id}')"
                class="shrink-0 px-2.5 py-1.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-left transition flex items-center gap-1.5">
                <span class="text-emerald-400 font-bold text-xs">+</span>
                <span class="text-xs text-zinc-200 max-w-[140px] truncate">${safeName}</span>
                <span class="text-[10px] text-zinc-500">${m.kcal} kcal</span>
              </button>
            `;
          }).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function renderFoodHistoryAndReporting() {
  const baseDate = state.selectedDate || getTodayStr();
  const days = [];
  for (let i = foodReportDays - 1; i >= 0; i--) {
    const dStr = getOffsetDateStr(baseDate, -i);
    const entries = state.logs?.[dStr]?.entries || [];
    let kcal = 0, p = 0, c = 0, f = 0;
    entries.forEach(e => {
      const m = getEntryMacros(e);
      kcal += m.kcal; p += m.p; c += m.c; f += m.f;
    });
    const [yy, mm, dd] = dStr.split('-').map(Number);
    const dow = new Date(yy, mm - 1, dd).getDay();
    days.push({
      dateStr: dStr,
      label: `${String(dd).padStart(2, '0')}.${String(mm).padStart(2, '0')}.`,
      isWeekend: dow === 0 || dow === 6,
      entries,
      kcal: Math.round(kcal),
      p: Math.round(p),
      c: Math.round(c),
      f: Math.round(f)
    });
  }

  const loggedDays = days.filter(d => d.kcal > 0);
  const avgKcal = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.kcal, 0) / loggedDays.length) : 0;
  const avgP = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.p, 0) / loggedDays.length) : 0;
  const avgC = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.c, 0) / loggedDays.length) : 0;
  const avgF = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.f, 0) / loggedDays.length) : 0;

  const wdDays = loggedDays.filter(d => !d.isWeekend);
  const weDays = loggedDays.filter(d => d.isWeekend);
  const avgWd = wdDays.length ? Math.round(wdDays.reduce((s, d) => s + d.kcal, 0) / wdDays.length) : 0;
  const avgWe = weDays.length ? Math.round(weDays.reduce((s, d) => s + d.kcal, 0) / weDays.length) : 0;

  const freq = new Map();
  days.forEach(d => {
    d.entries.forEach(e => {
      if (!e?.name) return;
      const key = e.name.trim().toLowerCase();
      const m = getEntryMacros(e);
      const cur = freq.get(key) || { name: e.name.trim(), count: 0, totalKcal: 0 };
      cur.count += 1;
      cur.totalKcal += m.kcal;
      freq.set(key, cur);
    });
  });
  const topFoods = Array.from(freq.values()).sort((a, b) => b.count - a.count || b.totalKcal - a.totalKcal).slice(0, 5);

  const maxKcal = Math.max(2200, ...days.map(d => d.kcal));
  const chartW = 340;
  const chartH = 110;
  const stepW = chartW / days.length;
  const barW = Math.max(2, stepW * 0.68);

  const barsSvg = days.map((d, i) => {
    const x = i * stepW + (stepW - barW) / 2;
    const pKcal = d.p * 4;
    const cKcal = d.c * 4;
    const fKcal = d.f * 9;
    const macroSum = pKcal + cKcal + fKcal;
    const scale = macroSum > 0 ? (d.kcal / macroSum) : 1;

    const hP = ((pKcal * scale) / maxKcal) * chartH;
    const hC = ((cKcal * scale) / maxKcal) * chartH;
    const hF = ((fKcal * scale) / maxKcal) * chartH;

    const yF = chartH - hF;
    const yC = yF - hC;
    const yP = yC - hP;
    const isSel = selectedFoodHistoryDate === d.dateStr;

    return `
      <g onclick="selectFoodHistoryDate('${d.dateStr}')" class="cursor-pointer">
        <rect x="${x.toFixed(1)}" y="0" width="${barW.toFixed(1)}" height="${chartH}" fill="${isSel ? 'rgba(16,185,129,0.14)' : 'transparent'}" rx="2" />
        ${hF > 0 ? `<rect x="${x.toFixed(1)}" y="${yF.toFixed(1)}" width="${barW.toFixed(1)}" height="${hF.toFixed(1)}" fill="#f59e0b" rx="1" />` : ''}
        ${hC > 0 ? `<rect x="${x.toFixed(1)}" y="${yC.toFixed(1)}" width="${barW.toFixed(1)}" height="${hC.toFixed(1)}" fill="#38bdf8" />` : ''}
        ${hP > 0 ? `<rect x="${x.toFixed(1)}" y="${yP.toFixed(1)}" width="${barW.toFixed(1)}" height="${hP.toFixed(1)}" fill="#10b981" rx="1" />` : ''}
      </g>
    `;
  }).join('');

  const drillDay = selectedFoodHistoryDate ? days.find(d => d.dateStr === selectedFoodHistoryDate) : null;

  return `
    <div id="sec-food-history" class="bg-card border border-border rounded-3xl p-4 space-y-4">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h2 class="text-base font-semibold text-white">Food-Historie & Reporting</h2>
          <p class="text-[11px] text-zinc-400">${loggedDays.length} von ${foodReportDays} Tagen getrackt · Balken antippen für Details</p>
        </div>
        <div class="flex gap-1 bg-zinc-900 p-1 rounded-xl border border-border">
          ${[7, 14, 30, 90].map(r => `
            <button type="button" onclick="setFoodReportRange(${r})"
              class="px-2 py-1 rounded-lg text-[11px] font-semibold transition ${foodReportDays === r ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-white'}">
              ${r}T
            </button>
          `).join('')}
        </div>
      </div>

      <div class="grid grid-cols-4 gap-2 text-center">
        <div class="bg-zinc-900/90 border border-border rounded-2xl p-2">
          <div class="text-[10px] text-zinc-400">Ø Kalorien</div>
          <div class="text-sm font-bold text-white">${avgKcal}</div>
        </div>
        <div class="bg-zinc-900/90 border border-border rounded-2xl p-2">
          <div class="text-[10px] text-emerald-400">Ø Protein</div>
          <div class="text-sm font-bold text-white">${avgP}g</div>
        </div>
        <div class="bg-zinc-900/90 border border-border rounded-2xl p-2">
          <div class="text-[10px] text-sky-400">Ø Carbs</div>
          <div class="text-sm font-bold text-white">${avgC}g</div>
        </div>
        <div class="bg-zinc-900/90 border border-border rounded-2xl p-2">
          <div class="text-[10px] text-amber-400">Ø Fett</div>
          <div class="text-sm font-bold text-white">${avgF}g</div>
        </div>
      </div>

      <div class="bg-zinc-950/70 border border-border rounded-2xl p-3 space-y-2">
        <svg viewBox="0 0 ${chartW} ${chartH}" class="w-full h-28 overflow-visible">
          ${barsSvg}
        </svg>
        <div class="flex items-center justify-between text-[10px] text-zinc-500">
          <span>${days[0]?.label || ''}</span>
          <div class="flex items-center gap-3">
            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>Protein</span>
            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-sky-400 inline-block"></span>Carbs</span>
            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-amber-400 inline-block"></span>Fett</span>
          </div>
          <span>${days[days.length - 1]?.label || ''}</span>
        </div>
      </div>

      ${drillDay ? `
        <div class="bg-zinc-900 border border-emerald-500/40 rounded-2xl p-3 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-emerald-300">Tages-Drilldown: ${drillDay.label} (${drillDay.kcal} kcal)</span>
            <div class="flex items-center gap-2">
              ${drillDay.entries.length > 0 && drillDay.dateStr !== baseDate ? `
                <button type="button" onclick="copyAllFoodFromDate('${drillDay.dateStr}')"
                  class="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold">
                  Tag kopieren
                </button>
              ` : ''}
              <button type="button" onclick="selectFoodHistoryDate('${drillDay.dateStr}')" class="text-xs text-zinc-400 hover:text-white">✕</button>
            </div>
          </div>
          ${drillDay.entries.length ? `
            <div class="space-y-1">
              ${drillDay.entries.map(e => {
                const m = getEntryMacros(e);
                const safeName = String(e.name || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
                return `
                  <div class="flex items-center justify-between text-xs py-1 border-b border-border/50 last:border-0">
                    <span class="text-zinc-200 truncate pr-2">${safeName}</span>
                    <div class="flex items-center gap-2 shrink-0">
                      <span class="text-zinc-400">${m.kcal} kcal · P ${m.p}g</span>
                      ${drillDay.dateStr !== baseDate ? `
                        <button type="button" onclick="copyFoodEntryToDate('${drillDay.dateStr}', '${e.id}')"
                          class="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-emerald-500/20 text-emerald-400 text-[11px]">+</button>
                      ` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `<p class="text-xs text-zinc-500">Keine Einträge an diesem Tag.</p>`}
        </div>
      ` : ''}

      <div class="grid grid-cols-2 gap-2 text-xs">
        <div class="bg-zinc-900/70 border border-border rounded-2xl p-2.5 flex items-center justify-between">
          <span class="text-zinc-400">Mo–Fr Ø</span>
          <span class="font-semibold text-white">${avgWd} kcal</span>
        </div>
        <div class="bg-zinc-900/70 border border-border rounded-2xl p-2.5 flex items-center justify-between">
          <span class="text-zinc-400">Sa–So Ø</span>
          <span class="font-semibold text-white">${avgWe} kcal</span>
        </div>
      </div>

      ${topFoods.length > 0 ? `
        <div class="space-y-1.5">
          <div class="text-xs font-semibold text-zinc-300">Top-5 Lebensmittel (${foodReportDays} Tage)</div>
          ${topFoods.map((tf, idx) => {
            const safeName = tf.name.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
            return `
              <div class="flex items-center justify-between text-xs bg-zinc-900/60 border border-border/60 rounded-xl px-3 py-1.5">
                <span class="text-zinc-200 truncate pr-2"><span class="text-emerald-400 font-semibold mr-1.5">#${idx + 1}</span>${safeName}</span>
                <span class="text-zinc-400 shrink-0">${tf.count}× · Ø ${Math.round(tf.totalKcal / tf.count)} kcal</span>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function renderFoodTab() {
  if (editingRecipe || viewingRecipeId) {
    return renderRecipesTab();
  }
  const openShopCount = ensureShoppingList().filter(it => !it.checked).length;
  const foodCfg = getFoodTabConfig();
  return `
    ${typeof renderFavoriteRecipesBar === 'function' ? renderFavoriteRecipesBar() : ''}
    ${typeof renderQuickRelogBar === 'function' ? renderQuickRelogBar() : ''}
    <div id="sec-food-actions" class="flex items-center gap-2">
      ${foodCfg.showPlan ? `
        <button onclick="openMealPlanModal()" class="flex-1 min-w-0 px-2.5 py-2.5 rounded-2xl text-xs font-semibold transition flex items-center justify-center gap-1.5 border bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300">
          ${uiIcon('calendar')}<span class="truncate">Plan</span>
        </button>
      ` : ''}
      <button onclick="openShoppingListModal()" class="flex-1 min-w-0 px-2.5 py-2.5 rounded-2xl text-xs font-semibold transition flex items-center justify-center gap-1.5 border bg-sky-500/15 hover:bg-sky-500/25 border-sky-500/30 text-sky-300">
        ${uiIcon('cart')}<span class="truncate">Einkauf${openShopCount > 0 ? ` (${openShopCount})` : ''}</span>
      </button>
      <button type="button" onclick="openFoodTabSettingsModal()" title="Food-Ansicht anpassen" aria-label="Food-Ansicht anpassen"
        class="w-10 h-10 shrink-0 flex items-center justify-center rounded-2xl bg-card hover:bg-cardHover border border-border text-zinc-400 hover:text-white transition">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
      </button>
    </div>
    ${typeof invRenderFoodActions === 'function' ? invRenderFoodActions() : ''}
    ${renderSnacksSection()}
    ${renderRecipesTab()}
    ${typeof renderFoodHistoryAndReporting === 'function' ? renderFoodHistoryAndReporting() : ''}
  `;
}

function renderSearchTab() {
  return `
    <div class="bg-card border border-border rounded-3xl p-4 space-y-4">
      <div>
        <h2 class="text-base font-semibold text-white">Live Food-Datenbank</h2>
        <p class="text-xs text-zinc-400">Parallele Suche in Open Food Facts & USDA FoodData Central</p>
      </div>
      <div class="flex gap-2">
        <input id="global-food-query" type="text" placeholder="Lebensmittel eingeben (z. B. Zwiebeln, Haferflocken, Quark)..."
          oninput="renderFoodSuggestions('global', this.value)"
          onkeydown="if(event.key==='Enter') runGlobalFoodSearch()"
          class="flex-1 px-3.5 py-2.5 rounded-2xl bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-emerald-500" />
        <button onclick="runGlobalFoodSearch()" class="px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs">
          Suchen
        </button>
      </div>
      <div id="global-food-suggestions" class="flex flex-wrap gap-1.5"></div>
      <div id="global-food-results" class="space-y-2">
        <p class="text-xs text-zinc-500">Gib einen Suchbegriff ein, um Live-Nährwerte pro 100g abzurufen.</p>
      </div>
    </div>
  `;
}

function renderHabitsTab() {
  const days30 = getLastNDays(30);
  const insights = computeHabitInsights();
  const todayLog = ensureDayLog(state.selectedDate);
  const habitCfg = getHabitConfig();
  const enabledRoutines = getEnabledBuiltinRoutines();
  const enabledCustomHabits = getCustomHabits(true);
  const enabledPositiveCustom = enabledCustomHabits.filter(h => h.type !== 'avoid');
  const enabledAvoidCustom = enabledCustomHabits.filter(h => h.type === 'avoid');
  const metricTabs = ensureValidSelectedHeatmapMetric();
  const activeTabObj = metricTabs.find(t => t.id === selectedHeatmapMetric) || null;
  const activeCustomHabit = activeTabObj?.customHabit || null;

  const getCombinedRoutineStatus = (log, dateStr) => {
    if (!enabledRoutines.length) return null;
    const vals = enabledRoutines.map(r => getRoutineValue(log, r.id, dateStr));
    if (vals.every(v => v === true)) return 'yes';
    if (vals.some(v => v === false)) return 'no';
    if (vals.some(v => v === true)) return 'partial';
    return null;
  };

  const getCountsForMetric = (metricKey) => {
    let clean = 0, consumed = 0, open = 0;
    const isCustom = typeof metricKey === 'string' && metricKey.startsWith('custom:');
    const customHabit = isCustom ? getCustomHabitById(metricKey.slice(7)) : null;

    days30.forEach(d => {
      const log = state.logs[d.dateStr];
      if (customHabit) {
        const val = getCustomHabitValue(log, customHabit, d.dateStr);
        if (customHabit.type === 'avoid') {
          if (val === 'clean') clean++;
          else if (val === 'consumed') consumed++;
          else open++;
        } else {
          if (val === true) clean++;
          else if (val === false) consumed++;
          else open++;
        }
      } else if (metricKey === 'sport') {
        if (hasLoggedWorkoutOn(d.dateStr)) clean++;
        else consumed++;
      } else if (metricKey === 'routine') {
        const st = getCombinedRoutineStatus(log, d.dateStr);
        if (st === 'yes') clean++;
        else if (st === 'no') consumed++;
        else open++;
      } else if (metricKey === 'creatine' || metricKey === 'skincare' || metricKey === 'sertraline') {
        const val = getRoutineValue(log, metricKey, d.dateStr);
        if (val === true) clean++;
        else if (val === false) consumed++;
        else open++;
      } else if (metricKey === 'nicotine') {
        const st = getCombinedNicotineStatus(log);
        if (st === 'clean') clean++;
        else if (st === 'consumed') consumed++;
        else open++;
      } else {
        const st = log && log.badHabits ? normalizeHabitStatus(log.badHabits[metricKey]) : null;
        if (st === 'clean') clean++;
        else if (st === 'consumed') consumed++;
        else open++;
      }
    });
    return { clean, consumed, open };
  };

  const mainCounts = selectedHeatmapMetric ? getCountsForMetric(selectedHeatmapMetric) : { clean: 0, consumed: 0, open: 0 };

  const weekHeaderLabels = appLang === 'es'
    ? ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
    : ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const leadingEmptyDays = days30.length ? (days30[0].weekdayIdx + 6) % 7 : 0;
  const todayIso = getTodayStr();

  const renderHeatmapGrid = (metricKey, compact = false) => {
    const isCustom = typeof metricKey === 'string' && metricKey.startsWith('custom:');
    const customHabit = isCustom ? getCustomHabitById(metricKey.slice(7)) : null;

    return `
    <div class="space-y-1">
      <div class="grid grid-cols-7 gap-1 text-center">
        ${weekHeaderLabels.map((wd, idx) => `
          <div class="text-[10px] font-semibold ${idx >= 5 ? 'text-zinc-400' : 'text-zinc-500'} pb-0.5">${wd}</div>
        `).join('')}
      </div>
      <div class="grid grid-cols-7 gap-1">
        ${Array.from({ length: leadingEmptyDays }).map(() => `<div class="rounded-xl"></div>`).join('')}
        ${days30.map(d => {
          const log = state.logs[d.dateStr];
          let tileStyle = 'bg-amber-400/15 border-amber-400/45 text-amber-300 hover:bg-amber-400/25';
          let statusIcon = '?';
          let clickHandler = '';
          let readOnlyTile = false;

          if (customHabit) {
            const val = getCustomHabitValue(log, customHabit, d.dateStr);
            if (customHabit.type === 'avoid') {
              if (val === 'clean') {
                tileStyle = 'bg-emerald-500/20 border-emerald-500/55 text-emerald-300 hover:bg-emerald-500/30';
                statusIcon = '✕';
              } else if (val === 'consumed') {
                tileStyle = 'bg-rose-500/25 border-rose-500/60 text-rose-300 hover:bg-rose-500/35';
                statusIcon = '✓';
              }
            } else {
              if (val === true) {
                tileStyle = 'bg-emerald-500/20 border-emerald-500/55 text-emerald-300 hover:bg-emerald-500/30';
                statusIcon = '✓';
              } else if (val === false) {
                tileStyle = 'bg-rose-500/25 border-rose-500/60 text-rose-300 hover:bg-rose-500/35';
                statusIcon = '✕';
              }
            }
            clickHandler = `cycleCustomHabitDay('${customHabit.id}', '${d.dateStr}')`;
          } else if (metricKey === 'sport') {
            // Nur lesend: grün = Einheit geloggt, rot = nicht erfasst (kein manuelles Umschalten)
            const done = hasLoggedWorkoutOn(d.dateStr);
            tileStyle = done
              ? 'bg-emerald-500/20 border-emerald-500/55 text-emerald-300'
              : 'bg-rose-500/25 border-rose-500/60 text-rose-300';
            statusIcon = done ? '✓' : '✕';
            readOnlyTile = true;
          } else if (metricKey === 'routine') {
            const st = getCombinedRoutineStatus(log, d.dateStr);
            if (st === 'yes') {
              tileStyle = 'bg-emerald-500/20 border-emerald-500/55 text-emerald-300 hover:bg-emerald-500/30';
              statusIcon = '✓';
            } else if (st === 'no') {
              tileStyle = 'bg-rose-500/25 border-rose-500/60 text-rose-300 hover:bg-rose-500/35';
              statusIcon = '✕';
            } else if (st === 'partial') {
              tileStyle = 'bg-amber-400/20 border-amber-400/50 text-amber-300 hover:bg-amber-400/30';
              statusIcon = '½';
            }
            clickHandler = `toggleHeatmapRoutineDay('routine', '${d.dateStr}')`;
          } else if (metricKey === 'creatine' || metricKey === 'skincare' || metricKey === 'sertraline') {
            const val = getRoutineValue(log, metricKey, d.dateStr);
            if (val === true) {
              tileStyle = 'bg-emerald-500/20 border-emerald-500/55 text-emerald-300 hover:bg-emerald-500/30';
              statusIcon = '✓';
            } else if (val === false) {
              tileStyle = 'bg-rose-500/25 border-rose-500/60 text-rose-300 hover:bg-rose-500/35';
              statusIcon = '✕';
            }
            clickHandler = `toggleHeatmapRoutineDay('${metricKey}', '${d.dateStr}')`;
          } else if (metricKey === 'nicotine') {
            const st = getCombinedNicotineStatus(log);
            if (st === 'clean') {
              tileStyle = 'bg-emerald-500/20 border-emerald-500/55 text-emerald-300 hover:bg-emerald-500/30';
              statusIcon = '✕';
            } else if (st === 'consumed') {
              tileStyle = 'bg-rose-500/25 border-rose-500/60 text-rose-300 hover:bg-rose-500/35';
              statusIcon = '✓';
            }
            clickHandler = `cycleCombinedNicotineDay('${d.dateStr}')`;
          } else {
            const st = log && log.badHabits ? normalizeHabitStatus(log.badHabits[metricKey]) : null;
            if (st === 'clean') {
              tileStyle = 'bg-emerald-500/20 border-emerald-500/55 text-emerald-300 hover:bg-emerald-500/30';
              statusIcon = '✕';
            } else if (st === 'consumed') {
              tileStyle = 'bg-rose-500/25 border-rose-500/60 text-rose-300 hover:bg-rose-500/35';
              statusIcon = '✓';
            }
            clickHandler = `cycleBadHabitDay('${metricKey}', '${d.dateStr}')`;
          }

          const isToday = d.dateStr === todayIso;
          return `
            <button ${readOnlyTile ? 'disabled' : `onclick="${clickHandler}"`}
              title="${isToday ? 'Heute · ' : ''}${d.weekdayShort}, ${d.dayNum}.${d.monthNum}.${readOnlyTile ? (tileStyle.includes('emerald') ? ' · Einheit geloggt' : ' · nicht erfasst') : ''}"
              class="relative ${compact ? 'py-1 px-0.5' : 'py-1.5 px-0.5'} rounded-xl border text-center transition ${tileStyle} ${isToday ? 'ring-2 ring-sky-400 ring-offset-1 ring-offset-zinc-950 shadow-[0_0_12px_rgba(56,189,248,0.45)] z-10' : ''}">
              ${isToday ? '<span class="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-sky-400 ring-2 ring-zinc-950"></span>' : ''}
              <div class="text-[9px] leading-none ${isToday ? 'font-bold text-white' : 'opacity-80'}">${isToday ? 'Heute' : `${d.dayNum}.${d.monthNum}`}</div>
              <div class="text-xs font-bold mt-1 leading-none">${statusIcon}</div>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
  };

  const cigCounts = getCountsForMetric('cigarettes');
  const vapeCounts = getCountsForMetric('vape');

  const renderLegend = () => {
    if (selectedHeatmapMetric === 'routine' || (activeCustomHabit && activeCustomHabit.type !== 'avoid')) {
      return `
        <span class="flex items-center gap-1 text-emerald-300"><span class="w-2 h-2 rounded-full bg-emerald-500"></span> Ja</span>
        <span class="flex items-center gap-1 text-rose-300"><span class="w-2 h-2 rounded-full bg-rose-500"></span> Nein</span>
        <span class="flex items-center gap-1 text-amber-300"><span class="w-2 h-2 rounded-full bg-amber-400"></span> Nicht erfasst</span>
      `;
    }
    if (selectedHeatmapMetric === 'sport') {
      return `
        <span class="flex items-center gap-1 text-emerald-300"><span class="w-2 h-2 rounded-full bg-emerald-500"></span> Absolviert</span>
        <span class="flex items-center gap-1 text-amber-300"><span class="w-2 h-2 rounded-full bg-amber-400"></span> Nicht erfasst</span>
      `;
    }
    return `
      <span class="flex items-center gap-1 text-emerald-300"><span class="w-2 h-2 rounded-full bg-emerald-500"></span> Clean</span>
      <span class="flex items-center gap-1 text-rose-300"><span class="w-2 h-2 rounded-full bg-rose-500"></span> Konsumiert</span>
      <span class="flex items-center gap-1 text-amber-300"><span class="w-2 h-2 rounded-full bg-amber-400"></span> Nicht erfasst</span>
    `;
  };

  const renderPositiveCardButton = (onClickJs, title, val, streak) => {
    let cardStyle = 'bg-zinc-900 border-border text-zinc-300 hover:bg-zinc-800/80';
    let subText = 'Nicht erfasst';
    let subStyle = 'text-amber-300/80';
    let badgeStyle = 'bg-amber-400/15 border-amber-400/40 text-amber-300';
    let badgeIcon = '?';

    if (val === true) {
      cardStyle = 'bg-emerald-500/15 border-emerald-500/45 text-white';
      subText = streak > 0 ? `Ja · ${streak}d Streak` : 'Ja';
      subStyle = 'text-emerald-400';
      badgeStyle = 'bg-emerald-500 text-zinc-950 border-emerald-400';
      badgeIcon = '✓';
    } else if (val === false) {
      cardStyle = 'bg-rose-500/15 border-rose-500/45 text-white';
      subText = 'Nein';
      subStyle = 'text-rose-400';
      badgeStyle = 'bg-rose-500 text-white border-rose-400';
      badgeIcon = '✕';
    }

    return `
      <button onclick="${onClickJs}"
        class="p-3 rounded-2xl border text-left transition flex items-center justify-between gap-2 ${cardStyle}">
        <div class="min-w-0">
          <div class="text-xs font-semibold truncate">${title}</div>
          <div class="text-[11px] mt-0.5 ${subStyle}">${subText}</div>
        </div>
        <div class="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border text-xs font-bold ${badgeStyle}">
          ${badgeIcon}
        </div>
      </button>
    `;
  };

  const totalDailyBasicsCount = enabledRoutines.length + enabledPositiveCustom.length;
  const doneDailyBasicsCount =
    enabledRoutines.filter(r => todayLog.routines[r.id] === true).length +
    enabledPositiveCustom.filter(h => getCustomHabitValue(todayLog, h) === true).length;

  const avoidSummaryCards = [];
  if (habitCfg.categories.alcohol !== false) {
    avoidSummaryCards.push(`
      <div class="bg-zinc-900 border border-border rounded-2xl p-3">
        <div class="text-[11px] text-zinc-400">🍷 Alkohol</div>
        <div class="text-base font-bold text-emerald-400 mt-0.5">${calcCleanStreak('alcohol')}d clean</div>
      </div>
    `);
  }
  if (habitCfg.categories.nicotine !== false) {
    avoidSummaryCards.push(`
      <div class="bg-zinc-900 border border-border rounded-2xl p-3">
        <div class="text-[11px] text-zinc-400">💨 Nikotin (Gesamt)</div>
        <div class="text-base font-bold text-emerald-400 mt-0.5">${calcCleanStreak('nicotine')}d clean</div>
        <div class="text-[10px] text-zinc-500 mt-0.5">Zigaretten: ${calcCleanStreak('cigarettes')}d · Vape: ${calcCleanStreak('vape')}d</div>
      </div>
    `);
  }
  enabledAvoidCustom.forEach(h => {
    avoidSummaryCards.push(`
      <div class="bg-zinc-900 border border-border rounded-2xl p-3">
        <div class="text-[11px] text-zinc-400 truncate">${escapeHtmlAttr(h.icon)} ${escapeHtmlAttr(h.name)}</div>
        <div class="text-base font-bold text-emerald-400 mt-0.5">${getCustomHabitStreak(h.id)}d clean</div>
      </div>
    `);
  });

  const isPositiveMetric = selectedHeatmapMetric === 'routine' || (activeCustomHabit && activeCustomHabit.type !== 'avoid');

  return `
    <div class="space-y-4">
      <div id="sec-heatmap" class="bg-card border border-border rounded-3xl p-4 space-y-3.5">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <h2 class="text-sm font-semibold text-white">30-Tage-Heatmap</h2>
            ${renderInfoBtn("openSectionInfoModal('habitsHeatmap')", 'Legende & Bedienung der Heatmap')}
          </div>
          <div class="flex flex-col items-end gap-1 shrink-0">
            <button onclick="openHabitCustomizerModal()"
              class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-medium text-zinc-200 inline-flex items-center gap-1.5 transition">
              ${uiIcon('sliders', 'w-3 h-3')}<span>Anpassen</span>
            </button>
            ${selectedHeatmapMetric ? `
              <div class="text-right text-[11px] text-zinc-400">
                ${selectedHeatmapMetric === 'sport'
                  ? `<span class="text-emerald-400 font-semibold">${mainCounts.clean}</span>/30 aktiv`
                  : isPositiveMetric
                    ? `<span class="text-emerald-400 font-semibold">${mainCounts.clean}</span> ja · <span class="text-rose-400 font-semibold">${mainCounts.consumed}</span> nein · <span class="text-amber-300 font-semibold">${mainCounts.open}</span> offen`
                    : `<span class="text-emerald-400 font-semibold">${mainCounts.clean}</span> clean · <span class="text-rose-400 font-semibold">${mainCounts.consumed}</span> kons. · <span class="text-amber-300 font-semibold">${mainCounts.open}</span> offen`
                }
              </div>
            ` : ''}
          </div>
        </div>

        ${metricTabs.length > 0 ? `
          <div class="${metricTabs.length <= 4 ? `grid grid-cols-${Math.max(1, metricTabs.length)} gap-1.5` : 'flex flex-wrap gap-1.5'}">
            ${metricTabs.map(t => `
              <button onclick="setHeatmapMetric('${t.id}')"
                class="py-2 px-2.5 rounded-xl text-xs font-medium border transition truncate ${
                  selectedHeatmapMetric === t.id
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200'
                }">
                ${escapeHtmlAttr(t.label)}
              </button>
            `).join('')}
          </div>
        ` : `
          <div class="border border-dashed border-zinc-700 rounded-2xl p-5 text-center space-y-2.5">
            <p class="text-xs text-zinc-400">Aktuell sind keine Habit-Karten aktiviert.</p>
            <button onclick="openHabitCustomizerModal()"
              class="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
              ⚙️ Habits auswählen oder erstellen
            </button>
          </div>
        `}

        ${selectedHeatmapMetric === 'alcohol' ? `
          <div class="border border-border rounded-2xl p-3 bg-zinc-950/60 space-y-2.5">
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-zinc-200">🍷 Alkohol</span>
              <span class="text-[11px] text-zinc-400">
                <span class="text-emerald-400 font-semibold">${mainCounts.clean}</span> clean ·
                <span class="text-rose-400 font-semibold">${mainCounts.consumed}</span> kons. ·
                <span class="text-amber-300 font-semibold">${mainCounts.open}</span> offen
              </span>
            </div>
            ${renderHeatmapGrid('alcohol', false)}
          </div>
        ` : ''}

        ${selectedHeatmapMetric === 'nicotine' ? `
          <div class="border border-border rounded-2xl p-3 bg-zinc-950/60 space-y-3.5">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">💨 Nikotin (30 Tage)</span>
              <span class="text-[11px] text-zinc-400">
                Gesamt: <span class="text-emerald-400 font-semibold">${mainCounts.clean}</span> clean ·
                <span class="text-rose-400 font-semibold">${mainCounts.consumed}</span> kons.
              </span>
            </div>

            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <span class="font-medium text-zinc-200">🚬 Zigaretten</span>
                <span class="text-[11px] text-zinc-400">
                  <span class="text-emerald-400 font-semibold">${cigCounts.clean}</span> clean ·
                  <span class="text-rose-400 font-semibold">${cigCounts.consumed}</span> kons. ·
                  <span class="text-amber-300 font-semibold">${cigCounts.open}</span> offen
                </span>
              </div>
              ${renderHeatmapGrid('cigarettes', true)}
            </div>

            <div class="space-y-1.5 pt-2 border-t border-zinc-900">
              <div class="flex items-center justify-between text-xs">
                <span class="font-medium text-zinc-200">💨 Vape</span>
                <span class="text-[11px] text-zinc-400">
                  <span class="text-emerald-400 font-semibold">${vapeCounts.clean}</span> clean ·
                  <span class="text-rose-400 font-semibold">${vapeCounts.consumed}</span> kons. ·
                  <span class="text-amber-300 font-semibold">${vapeCounts.open}</span> offen
                </span>
              </div>
              ${renderHeatmapGrid('vape', true)}
            </div>
          </div>
        ` : ''}

        ${selectedHeatmapMetric === 'sport' ? `
          <div class="border border-border rounded-2xl p-3 bg-zinc-950/60 space-y-2.5">
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-zinc-200">⚡ Sport</span>
              <span class="text-[11px] text-zinc-400">
                <span class="text-emerald-400 font-semibold">${mainCounts.clean}</span>/30 aktiv
              </span>
            </div>
            ${renderHeatmapGrid('sport', false)}
          </div>
        ` : ''}

        ${selectedHeatmapMetric === 'routine' && enabledRoutines.length > 0 ? `
          <div class="border border-border rounded-2xl p-3 bg-zinc-950/60 space-y-3.5">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">✨ Routine & Supplements (30 Tage)</span>
              <span class="text-[11px] text-zinc-400">
                Komplett: <span class="text-emerald-400 font-semibold">${mainCounts.clean}</span>/30
              </span>
            </div>

            ${enabledRoutines.map((r, idx) => {
              const rCounts = getCountsForMetric(r.id);
              const rStreak = getRoutineStreak(r.id);
              return `
                <div class="space-y-1.5 ${idx > 0 ? 'pt-2 border-t border-zinc-900' : ''}">
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-medium text-zinc-200">${escapeHtmlAttr(r.icon)} ${escapeHtmlAttr(r.name)}</span>
                    <span class="text-[11px] text-zinc-400">
                      <span class="text-emerald-400 font-semibold">${rCounts.clean}</span> ja ·
                      <span class="text-rose-400 font-semibold">${rCounts.consumed}</span> nein ·
                      <span class="text-amber-300 font-semibold">${rCounts.open}</span> offen · ${rStreak}d Streak
                    </span>
                  </div>
                  ${renderHeatmapGrid(r.id, true)}
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}

        ${activeCustomHabit ? `
          <div class="border border-border rounded-2xl p-3 bg-zinc-950/60 space-y-2.5">
            <div class="flex items-center justify-between text-xs gap-2">
              <span class="font-semibold text-zinc-200 truncate">${escapeHtmlAttr(activeCustomHabit.icon)} ${escapeHtmlAttr(activeCustomHabit.name)}</span>
              <span class="text-[11px] text-zinc-400 shrink-0">
                ${activeCustomHabit.type === 'avoid'
                  ? `<span class="text-emerald-400 font-semibold">${mainCounts.clean}</span> clean · <span class="text-rose-400 font-semibold">${mainCounts.consumed}</span> kons. · ${getCustomHabitStreak(activeCustomHabit.id)}d clean`
                  : `<span class="text-emerald-400 font-semibold">${mainCounts.clean}</span> ja · <span class="text-rose-400 font-semibold">${mainCounts.consumed}</span> nein · ${getCustomHabitStreak(activeCustomHabit.id)}d Streak`
                }
              </span>
            </div>
            ${renderHeatmapGrid(`custom:${activeCustomHabit.id}`, false)}
          </div>
        ` : ''}
      </div>

      ${totalDailyBasicsCount > 0 ? `
        <div id="sec-routines" class="bg-card border border-border rounded-3xl p-4 space-y-3">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-sm font-semibold text-white">Routine & Tägliche Habits</h2>
              <p class="text-[11px] text-zinc-400">Tägliche Basics für ${state.selectedDate}</p>
            </div>
            <span class="text-[11px] text-zinc-400">
              ${doneDailyBasicsCount}/${totalDailyBasicsCount} erledigt
            </span>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            ${enabledRoutines.map(r => renderPositiveCardButton(`toggleRoutine('${r.id}')`, `${escapeHtmlAttr(r.icon)} ${escapeHtmlAttr(r.name)}`, getRoutineValue(todayLog, r.id, state.selectedDate), getRoutineStreak(r.id))).join('')}
            ${enabledPositiveCustom.map(h => renderPositiveCardButton(`cycleCustomHabitDay('${h.id}', '${state.selectedDate}')`, `${escapeHtmlAttr(h.icon)} ${escapeHtmlAttr(h.name)}`, getCustomHabitValue(todayLog, h, state.selectedDate), getCustomHabitStreak(h.id))).join('')}
          </div>
        </div>
      ` : ''}

      <div id="sec-insights" class="bg-card border border-border rounded-3xl p-4 space-y-3">
        <div class="flex items-center gap-1.5">
          <h2 class="text-sm font-semibold text-white">Habit-Korrelations-Insights</h2>
          ${renderInfoBtn("openSectionInfoModal('habitsInsights')", 'Info zu Habit-Insights')}
        </div>
        <div class="space-y-2.5">
          ${insights.map(ins => {
            const toneClass = ins.badgeTone === 'emerald'
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              : (ins.badgeTone === 'amber'
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : (ins.badgeTone === 'rose'
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                  : 'bg-zinc-800 text-zinc-400 border-zinc-700'));
            return `
              <div class="bg-zinc-900/90 border border-border rounded-2xl p-3 flex items-start gap-3">
                <div class="w-8 h-8 rounded-xl bg-zinc-800 flex items-center justify-center text-base shrink-0">
                  ${ins.icon}
                </div>
                <div class="flex-1 min-w-0 space-y-0.5">
                  <div class="flex items-center justify-between gap-2">
                    <div class="text-xs font-semibold text-white truncate">${ins.title}</div>
                    ${ins.badge ? `<span class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${toneClass}">${ins.badge}</span>` : ''}
                  </div>
                  <p class="text-xs text-zinc-300 leading-relaxed">${ins.text}</p>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      ${avoidSummaryCards.length > 0 ? `
        <div id="sec-konsum" class="bg-card border border-border rounded-3xl p-4 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-sm font-semibold text-white">Konsum & Verzicht Übersicht</h2>
            <button onclick="openHabitCustomizerModal()" class="text-[11px] text-zinc-400 hover:text-zinc-200 transition">⚙️ Anpassen</button>
          </div>
          <div class="grid grid-cols-2 gap-2.5 text-center pt-1">
            ${avoidSummaryCards.join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

// ---------- RECIPE BUILDER ACTIONS ----------
function cleanIngredientTitleWord(raw) {
  let s = String(raw || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\b(roh|gekocht|gebraten|frisch|zart|kernig|ungesüßt|natur|mager|raw|cooked|plain|fresh)\b/gi, '')
    .replace(/\d+\s*(%|g|ml|kcal)\b/gi, '')
    .split(',')[0]
    .split(' - ')[0]
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function suggestRecipeNames(items) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const minorRx = /\b(öl|olivenöl|rapsöl|kokosöl|oil|aceite|salz|pfeffer|gewürz|zimt|knoblauch|ajo|wasser|zucker|honig|süßstoff|essig|sojasauce|senf|backpulver)\b/i;
  const cleaned = items
    .map(it => ({
      label: cleanIngredientTitleWord(it.name),
      grams: Number(it.grams) || 0,
      p100: Number(it.p100) || 0,
      minor: minorRx.test(String(it.name || '')) || (Number(it.grams) || 0) <= 15
    }))
    .filter(x => x.label.length >= 2);

  if (!cleaned.length) return [];
  const pool = cleaned.some(x => !x.minor) ? cleaned.filter(x => !x.minor) : cleaned;
  pool.sort((a, b) => (b.grams * (1 + b.p100 / 30)) - (a.grams * (1 + a.p100 / 30)));

  const uniq = [];
  pool.forEach(x => {
    if (!uniq.some(u => u.toLowerCase() === x.label.toLowerCase())) uniq.push(x.label);
  });
  if (!uniq.length) return [];

  const isEs = appLang === 'es';
  const a = uniq[0];
  const b = uniq[1] || '';
  const c = uniq[2] || '';
  const joinedAll = uniq.join(' ').toLowerCase();
  const out = [];

  if (uniq.length === 1) {
    out.push(a);
  } else {
    if (/hafer|flocken|müsli|porridge|avena/.test(joinedAll)) {
      const oat = uniq.find(x => /hafer|flocken|müsli|porridge|avena/i.test(x)) || a;
      const other = uniq.find(x => x !== oat) || b;
      out.push(isEs ? `Porridge con ${other}` : `Porridge mit ${other}`);
      out.push(`${oat}-${other}-Bowl`);
    } else if (/reis|quinoa|couscous|bulgur|arroz/.test(joinedAll)) {
      const base = uniq.find(x => /reis|quinoa|couscous|bulgur|arroz/i.test(x)) || b;
      const main = uniq.find(x => x !== base) || a;
      out.push(isEs ? `Bowl de ${main} y ${base}` : `${main}-${base}-Bowl`);
      out.push(isEs ? `${main} con ${base}` : `${main} mit ${base}`);
    } else if (/quark|skyr|joghurt|yogur|hüttenkäse|frischkäse|queso fresco/.test(joinedAll)) {
      const dairy = uniq.find(x => /quark|skyr|joghurt|yogur|hüttenkäse|frischkäse|queso fresco/i.test(x)) || a;
      const other = uniq.find(x => x !== dairy) || b;
      out.push(isEs ? `Bowl de ${dairy} con ${other}` : `${dairy}-Bowl mit ${other}`);
      out.push(`${dairy} & ${other}`);
    } else if (/nudel|pasta|spaghetti|penne/.test(joinedAll)) {
      const pasta = uniq.find(x => /nudel|pasta|spaghetti|penne/i.test(x)) || a;
      const other = uniq.find(x => x !== pasta) || b;
      out.push(isEs ? `${pasta} con ${other}` : `${pasta} mit ${other}`);
    }

    out.push(isEs ? `${a} con ${b}` : `${a} mit ${b}`);
    out.push(`${a} & ${b}`);
    if (c) out.push(`${a}, ${b} & ${c}`);
  }

  return [...new Set(out)].slice(0, 3);
}

function maybeAutoUpdateRecipeName() {
  if (!editingRecipe) return;
  const cur = String(editingRecipe.name || '').trim();
  const isDefault = !cur || cur === 'Neues Rezept' || cur === 'Nueva receta';
  if (!isDefault && !editingRecipe._autoNamed) return;
  const sugs = suggestRecipeNames(editingRecipe.items);
  if (sugs.length > 0) {
    editingRecipe.name = sugs[0];
    editingRecipe._autoNamed = true;
  } else if (editingRecipe._autoNamed) {
    editingRecipe.name = appLang === 'es' ? 'Nueva receta' : 'Neues Rezept';
  }
}

function applySuggestedRecipeName(name) {
  if (!editingRecipe || !name) return;
  editingRecipe.name = name;
  editingRecipe._autoNamed = false;
  render();
}

function startNewRecipe() {
  viewingRecipeId = null;
  editingRecipe = { id: 'rec_' + Date.now(), name: appLang === 'es' ? 'Nueva receta' : 'Neues Rezept', items: [], _autoNamed: true };
  render();
}

function editRecipeById(id) {
  const found = state.recipes.find(r => r.id === id);
  if (!found) return;
  editingRecipe = JSON.parse(JSON.stringify(found));
  if (viewingRecipeId && typeof window !== 'undefined' && window.history && typeof window.history.pushState === 'function') {
    try {
      window.history.pushState({ ffView: 'recipeEdit', recipeId: found.id }, '', window.location ? window.location.href : undefined);
    } catch (e) {}
  }
  render();
}

function updateRecipeItemGrams(idx, val) {
  if (!editingRecipe) return;
  editingRecipe.items[idx].grams = Math.max(1, Number(val) || 100);
  render();
}

function confirmRecipeItemGrams(idx) {
  const inp = document.getElementById(`rec-ing-grams-${idx}`);
  if (!inp) return;
  updateRecipeItemGrams(idx, inp.value);
  showToast('✓ Menge übernommen');
}

function removeRecipeItem(idx) {
  if (!editingRecipe) return;
  editingRecipe.items.splice(idx, 1);
  maybeAutoUpdateRecipeName();
  render();
}

function renderBuilderSearchResults(items, isLoadingMore = false) {
  const box = document.getElementById('builder-search-results');
  if (!box) return;
  if (!items || !items.length) {
    box.innerHTML = isLoadingMore
      ? `<div class="text-[11px] text-zinc-400 py-1.5">⏳ Suche passende Zutaten…</div>`
      : `<div class="text-xs text-zinc-500 py-2">Keine Treffer gefunden.</div>`;
    return;
  }
  box.innerHTML = items.map((it, idx) => {
    const defG = it.defaultGrams || suggestDefaultGrams(it.name);
    return `
      <button type="button" onclick="addCachedFoodToRecipe(${idx})"
        class="w-full text-left flex items-center justify-between bg-zinc-900/90 hover:bg-zinc-800/90 border border-border hover:border-emerald-500/40 rounded-xl px-3 py-2.5 text-xs gap-2 transition">
        <div class="min-w-0 flex-1">
          <div class="font-medium text-zinc-200 truncate">${escapeHtmlAttr(it.name)}</div>
          <div class="text-[10px] text-zinc-400">${it.kcal100} kcal/100g · P ${it.p100}g · ${escapeHtmlAttr(it.source || '')}</div>
        </div>
        <span class="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 shrink-0 font-semibold">
          + ${defG}g
        </span>
      </button>
    `;
  }).join('') + (isLoadingMore ? `<div class="text-[10px] text-zinc-500 text-center py-1">⏳ Lade weitere Online-Treffer…</div>` : '');
}

async function runBuilderSearch(isAuto = false) {
  const inp = document.getElementById('builder-search-input');
  const box = document.getElementById('builder-search-results');
  if (!inp || !box) return;
  if (liveSearchTimers.builder) {
    clearTimeout(liveSearchTimers.builder);
    liveSearchTimers.builder = null;
  }
  const q = inp.value.trim();
  if (q.length < 2) {
    box.innerHTML = isAuto ? '' : `<div class="text-xs text-zinc-500 py-1.5">Bitte mindestens 2 Zeichen eingeben.</div>`;
    return;
  }

  const seq = (liveSearchSeq.builder || 0) + 1;
  liveSearchSeq.builder = seq;
  if (liveSearchControllers.builder) {
    try { liveSearchControllers.builder.abort(); } catch (e) {}
  }
  const controller = new AbortController();
  liveSearchControllers.builder = controller;

  const localHits = getLocalFoodMatches(q);
  if (localHits.length) {
    searchResultsCache = localHits;
    renderBuilderSearchResults(localHits, true);
  } else {
    box.innerHTML = `<div class="text-[11px] text-zinc-400 py-1.5">⏳ Suche läuft…</div>`;
  }

  const items = await searchFoodsLive(q, controller.signal);
  if (seq !== liveSearchSeq.builder || items === null) return;
  if (liveSearchControllers.builder === controller) liveSearchControllers.builder = null;
  renderBuilderSearchResults(items, false);
}

function addCachedFoodToRecipe(idx) {
  const food = searchResultsCache[idx];
  if (!food || !editingRecipe) return;
  const grams = food.defaultGrams || suggestDefaultGrams(food.name);
  editingRecipe.items.push({
    id: 'it_' + Date.now(),
    name: food.name,
    grams,
    kcal100: food.kcal100,
    p100: food.p100,
    c100: food.c100,
    f100: food.f100
  });
  maybeAutoUpdateRecipeName();
  render();
}

function saveEditedRecipe(asCopy) {
  if (!editingRecipe) return;
  if (!Array.isArray(editingRecipe.items) || editingRecipe.items.length === 0) {
    const errBox = document.getElementById('rec-validation-error');
    if (errBox) {
      errBox.textContent = appLang === 'es'
        ? '⚠️ No has introducido ningún ingrediente. Añade al menos un ingrediente antes de guardar.'
        : '⚠️ Du hast noch keine Zutaten eingegeben. Bitte füge mindestens eine Zutat hinzu.';
      errBox.classList.remove('hidden');
    }
    showToast(appLang === 'es' ? '⚠️ No has introducido ingredientes' : '⚠️ Keine Zutaten eingegeben');
    document.getElementById('builder-search-input')?.focus();
    return;
  }
  const cleanRec = { ...editingRecipe };
  delete cleanRec._autoNamed;
  cleanRec.name = String(cleanRec.name || '').trim() || suggestRecipeNames(cleanRec.items)[0] || 'Rezept';
  if (asCopy) {
    cleanRec.id = 'rec_' + Date.now();
    cleanRec.name = cleanRec.name + (appLang === 'es' ? ' (Copia)' : ' (Kopie)');
    state.recipes.push(cleanRec);
  } else {
    const idx = state.recipes.findIndex(r => r.id === cleanRec.id);
    if (idx >= 0) state.recipes[idx] = cleanRec;
    else state.recipes.push(cleanRec);
  }
  saveState();
  editingRecipe = null;
  render();
}

function deleteRecipeById(id) {
  const rec = state.recipes.find(r => r.id === id);
  if (!rec) return;
  showConfirmDialog({
    title: 'Rezept löschen?',
    message: 'Das Rezept wird dauerhaft gelöscht. Das lässt sich nicht rückgängig machen.',
    detail: rec.name,
    confirmLabel: 'Löschen', cancelLabel: 'Behalten', icon: '🗑️', danger: true,
    onConfirm: () => {
      state.recipes = state.recipes.filter(r => r.id !== id);
      if (viewingRecipeId === id) viewingRecipeId = null;
      markDeletedId(id);
      saveState();
      render();
    }
  });
}

async function runGlobalFoodSearch() {
  const inp = document.getElementById('global-food-query');
  const box = document.getElementById('global-food-results');
  if (!inp || !box) return;
  box.innerHTML = `<div class="text-xs text-zinc-400 py-2">Suche in Open Food Facts & USDA...</div>`;
  const items = await searchFoodsLive(inp.value);
  if (!items.length) {
    box.innerHTML = `<div class="text-xs text-zinc-500 py-2">Keine Treffer gefunden.</div>`;
    return;
  }
  box.innerHTML = items.map((it, idx) => {
    const defG = it.defaultGrams || suggestDefaultGrams(it.name);
    return `
    <div class="flex items-center justify-between bg-zinc-900 border border-border rounded-2xl p-3 text-xs gap-2">
      <div class="min-w-0 flex-1">
        <div class="font-medium text-white truncate">${escapeHtmlAttr(it.name)}</div>
        <div class="text-[11px] text-zinc-400 mt-0.5">${it.kcal100} kcal/100g · P ${it.p100}g · C ${it.c100}g · F ${it.f100}g · <span class="text-emerald-400">${escapeHtmlAttr(it.source)}</span></div>
      </div>
      <button onclick="logCachedFoodToday(${idx})" class="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/35 shrink-0 font-semibold">
        + ${defG}g
      </button>
    </div>
  `;
  }).join('');
}

function logCachedFoodToday(idx) {
  const food = searchResultsCache[idx];
  if (!food) return;
  if (!confirmPastDayEdit()) return;
  const g = food.defaultGrams || suggestDefaultGrams(food.name);
  const f = g / 100;
  const log = ensureDayLog(state.selectedDate);
  log.entries.push({
    id: 'ent_' + Date.now(),
    name: `${food.name} (${g}g)`,
    kcal: Math.round(food.kcal100 * f),
    p: Math.round(food.p100 * f * 10) / 10,
    c: Math.round(food.c100 * f * 10) / 10,
    f: Math.round(food.f100 * f * 10) / 10
  });
  invHook(log, [{ name: food.name, grams: g }]);
  saveState();
  switchTab('dashboard');
}

// ---------- HABITS MANAGEMENT ----------
function addSportHabit() {
  const inp = document.getElementById('new-sport-name');
  if (!inp || !inp.value.trim()) return;
  state.sportHabits.push({ id: 'sp_' + Date.now(), name: inp.value.trim() });
  saveState();
  render();
}

function startSportHabitEdit(id) {
  editingSportId = id;
  render();
  const el = document.getElementById('edit-sport-name');
  if (el) { el.focus(); el.select(); }
}

function cancelSportHabitEdit() {
  editingSportId = null;
  render();
}

function saveSportHabitEdit(id) {
  const el = document.getElementById('edit-sport-name');
  const name = el ? el.value.trim() : '';
  const sp = state.sportHabits.find(s => s.id === id);
  if (sp && name) sp.name = name;
  editingSportId = null;
  saveState();
  render();
}

function deleteSportHabit(id) {
  state.sportHabits = state.sportHabits.filter(s => s.id !== id);
  markDeletedId(id);
  saveState();
  render();
}

// ---------- FITDAYS CSV IMPORT ----------
function parseFitdaysDateTime(raw) {
  if (!raw) return null;
  if (raw instanceof Date && !isNaN(raw)) {
    const d = formatDateStr(raw);
    const t = `${String(raw.getHours()).padStart(2, '0')}:${String(raw.getMinutes()).padStart(2, '0')}`;
    return { dateStr: d, timeStr: t };
  }
  const str = String(raw).trim();
  const months = {
    jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
    jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
  };
  // z. B. "07:30 Jan.28,2022" oder "18:23 Nov.27,2026"
  const m = str.match(/(?:(\d{1,2}:\d{2})\s+)?([A-Za-z]{3})\.(\d{1,2}),\s*(\d{4})/);
  if (m) {
    const mon = months[m[2].toLowerCase()];
    if (mon) {
      const timeStr = m[1] ? m[1].padStart(5, '0') : '12:00';
      return {
        dateStr: `${m[4]}-${mon}-${String(m[3]).padStart(2, '0')}`,
        timeStr
      };
    }
  }
  // ISO-Fallback YYYY-MM-DD (optional mit Uhrzeit)
  const iso = str.match(/(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}:\d{2}))?/);
  if (iso) {
    return {
      dateStr: `${iso[1]}-${iso[2]}-${iso[3]}`,
      timeStr: iso[4] || '12:00'
    };
  }
  return null;
}

function parseFitdaysNum(val) {
  if (val === null || val === undefined) return null;
  const cleaned = String(val).replace(',', '.').replace(/[^0-9.\-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

// SheetJS wird erst bei Bedarf (FitDays-Import) nachgeladen, statt den App-Start zu blockieren
const XLSX_SRC = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
let xlsxLoadPromise = null;
function ensureXlsx() {
  if (typeof XLSX !== 'undefined') return Promise.resolve(true);
  if (!xlsxLoadPromise) {
    xlsxLoadPromise = new Promise(resolve => {
      const s = document.createElement('script');
      s.src = XLSX_SRC;
      s.async = true;
      s.onload = () => resolve(typeof XLSX !== 'undefined');
      s.onerror = () => { xlsxLoadPromise = null; s.remove(); resolve(false); };
      document.head.appendChild(s);
    });
  }
  return xlsxLoadPromise;
}

// Liest eine FitDays-Datei (CSV/XLS/XLSX als ArrayBuffer), merged sie in state.weightHistory
// und gibt { addedCount, updatedCount, total } zurück. Wirft Error mit Klartext bei leeren Dateien.
async function importFitdaysBuffer(buf, fileName = '') {
  if (!(await ensureXlsx())) {
    throw new Error('Excel-Parser konnte nicht geladen werden – bitte Internetverbindung prüfen und erneut versuchen.');
  }
  const workbook = XLSX.read(buf, { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  if (!rows.length) {
    throw new Error('Keine Daten in der FitDays-Datei gefunden.');
  }

  const readMetricVal = (row, cols, decimals) => {
    for (const col of cols) {
      if (row[col] !== undefined && row[col] !== '') {
        const parsed = parseFitdaysNum(row[col]);
        if (parsed !== null && !Number.isNaN(parsed)) {
          const factor = Math.pow(10, decimals);
          return Math.round(parsed * factor) / factor;
        }
      }
    }
    return null;
  };

  // Pro Datum nach Uhrzeit sortieren: früheste Messung des Tages (nüchtern) gewinnt
  const byDate = {};
  rows.forEach(r => {
    const dt = parseFitdaysDateTime(r['Date'] || r['Datum']);
    const weight = parseFitdaysNum(r['Weight'] || r['Gewicht']);
    if (!dt || !weight || weight <= 0) return;

    const existing = byDate[dt.dateStr];
    if (!existing || dt.timeStr < existing.timeStr) {
      const entry = {
        date: dt.dateStr,
        timeStr: dt.timeStr
      };
      FITDAYS_METRICS.forEach(m => {
        entry[m.key] = readMetricVal(r, m.cols, m.decimals);
      });
      byDate[dt.dateStr] = entry;
    }
  });

  const importedDates = Object.keys(byDate);
  if (!importedDates.length) {
    throw new Error('Keine gültigen Gewichtseinträge erkannt.');
  }

  const mergedMap = {};
  (state.weightHistory || []).forEach(entry => {
    mergedMap[entry.date] = entry;
  });

  let addedCount = 0;
  let updatedCount = 0;
  // Sport-Addon: Import als stornierbarer Beleg (importBatchId, raw_hash)
  const importCtx = typeof saBeginImport === 'function' ? await saBeginImport('FitDays', fileName, buf, 'weight') : null;
  if (importCtx && importCtx.duplicate && !confirm('Diese Datei wurde bereits importiert (' + importCtx.duplicate.postingDate + '). Trotzdem erneut importieren?')) {
    throw new Error('Import abgebrochen – Datei bereits importiert.');
  }
  const addedDates = [];
  const prevEntries = [];

  importedDates.forEach(d => {
    const next = byDate[d];
    if (mergedMap[d]) { updatedCount++; prevEntries.push(JSON.parse(JSON.stringify(mergedMap[d]))); }
    else { addedCount++; addedDates.push(d); }

    // FitDays-Import überschreibt bestehende (z. B. manuelle) Einträge dieses Datums vollständig
    const authoritativeEntry = {
      date: d,
      timeStr: next.timeStr || '08:00',
      source: 'fitdays',
      ...(importCtx ? { importBatchId: importCtx.batchId } : {})
    };
    FITDAYS_METRICS.forEach(m => {
      authoritativeEntry[m.key] = (next[m.key] !== null && next[m.key] !== undefined) ? next[m.key] : null;
    });
    mergedMap[d] = authoritativeEntry;
  });

  state.weightHistory = Object.values(mergedMap).sort((a, b) => a.date.localeCompare(b.date));
  if (importCtx && typeof saFinishImport === 'function') saFinishImport(importCtx, addedDates, prevEntries, []);
  saveState();
  return { addedCount, updatedCount, total: state.weightHistory.length };
}

async function importFitdaysCsv(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  try {
    const buf = await file.arrayBuffer();
    const res = await importFitdaysBuffer(buf, file.name);
    closeModal();
    render();
    showFitdaysImportResult(res, file.name, false);
  } catch (err) {
    console.error('FitDays Import Fehler:', err);
    alert(err && err.message && !(err instanceof TypeError) ? err.message : 'Fehler beim Lesen der FitDays-Datei: ' + (err?.message || err));
  } finally {
    if (event?.target) event.target.value = '';
  }
}
const importFitDaysCsv = importFitdaysCsv;

// Erfolgs-Overlay nach dem FitDays-Import (Datei oder Drive)
function closeFitdaysResult() {
  const el = document.getElementById('fitdaysResultOverlay');
  if (el) el.remove();
}

function showFitdaysImportResult(res, fileName, fromDrive) {
  closeFitdaysResult();
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const hist = state.weightHistory || [];
  const latest = hist.length ? hist[hist.length - 1] : null;
  const loc = appLang === 'es' ? 'es-ES' : 'de-DE';
  const fmt = (n, d = 1) => Number(n).toLocaleString(loc, { minimumFractionDigits: d, maximumFractionDigits: d });
  const stat = (value, label, tone) => `
    <div class="rounded-2xl bg-zinc-950/70 border border-border px-2 py-2.5 text-center">
      <div class="text-xl font-bold ${tone}">${value}</div>
      <div class="text-[10px] uppercase tracking-wider text-zinc-400 mt-0.5">${label}</div>
    </div>`;
  let latestHtml = '';
  if (latest && latest.weight != null) {
    const dateTxt = new Date(latest.date + 'T12:00:00').toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' });
    const fat = latest.bodyFat != null ? ` · ${fmt(latest.bodyFat)} % Körperfett` : '';
    latestHtml = `
      <div class="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5">
        <div class="text-[10px] uppercase tracking-wider text-emerald-300/80 font-semibold">Neueste Messung</div>
        <div class="text-sm text-white mt-0.5"><span class="font-semibold">${fmt(latest.weight)} kg</span>${fat}</div>
        <div class="text-[11px] text-zinc-400">${dateTxt}</div>
      </div>`;
  }
  const overlay = document.createElement('div');
  overlay.id = 'fitdaysResultOverlay';
  overlay.className = 'fixed inset-0 z-[10060] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4';
  overlay.onclick = (e) => { if (e.target === overlay) closeFitdaysResult(); };
  overlay.innerHTML = `
    <div class="w-full sm:max-w-sm bg-card border border-border rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
      <div class="flex flex-col items-center text-center gap-2">
        <div class="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-2xl text-emerald-300">✓</div>
        <div>
          <h3 class="text-base font-semibold text-white">Import abgeschlossen</h3>
          <p class="text-[11px] text-zinc-400 mt-0.5 break-all">${fromDrive ? '☁ Google Drive' : '📂 Datei'} · ${esc(fileName || 'FitDays')}</p>
        </div>
      </div>
      <div class="grid grid-cols-3 gap-2">
        ${stat(res.addedCount, 'Neu', 'text-emerald-300')}
        ${stat(res.updatedCount, 'Aktualisiert', 'text-sky-300')}
        ${stat(res.total, 'Tage gesamt', 'text-white')}
      </div>
      ${latestHtml}
      <button type="button" onclick="closeFitdaysResult()" class="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-sm font-semibold transition">Fertig</button>
    </div>`;
  document.body.appendChild(overlay);
  if (appLang === 'es' && typeof applyI18nToSubtree === 'function') applyI18nToSubtree(overlay, false);
}

// ---------- FitDays-Import aus Google Drive ----------
// Client-ID und Ordner liegen nur lokal auf dem Gerät (localStorage), nicht im State/Sync und nicht im Repo.
const FITDAYS_DRIVE_CLIENT_KEY = 'fuel_and_flow_gdrive_client_id';
const FITDAYS_DRIVE_FOLDER_KEY = 'fuel_and_flow_gdrive_folder';
const FITDAYS_DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.readonly';
let gisLoadPromise = null;
let fitdaysDriveToken = null; // { token, exp }

function fitdaysDriveGetLocal(key) {
  try { return (localStorage.getItem(key) || '').trim(); } catch (e) { return ''; }
}

// Entfernt unsichtbare/Fremdzeichen (Zero-Width, Leerzeichen, Zeilenumbrüche aus Copy&Paste)
function fitdaysDriveCleanClientId(raw) {
  // Zuerst ein eventuell mitkopiertes https:// samt Pfad entfernen, danach alle übrigen Fremdzeichen
  const v = String(raw || '').trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').replace(/[\/?#].*$/, '');
  return v.replace(/[^A-Za-z0-9._-]/g, '');
}

function fitdaysDriveClientIdValid(id) {
  return /^\d{6,}-[a-z0-9]+\.apps\.googleusercontent\.com$/i.test(id);
}

function fitdaysDriveParseFolderId(raw) {
  const v = String(raw || '').trim();
  if (!v) return '';
  const m = v.match(/\/folders\/([\w-]+)/) || v.match(/[?&]id=([\w-]+)/);
  if (m) return m[1];
  return /^[\w-]{10,}$/.test(v) ? v : '';
}

function ensureGis() {
  if (typeof google !== 'undefined' && google.accounts?.oauth2) return Promise.resolve(true);
  if (!gisLoadPromise) {
    gisLoadPromise = new Promise(resolve => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = () => resolve(typeof google !== 'undefined' && !!google.accounts?.oauth2);
      s.onerror = () => { gisLoadPromise = null; s.remove(); resolve(false); };
      document.head.appendChild(s);
    });
  }
  return gisLoadPromise;
}

function fitdaysDriveRequestToken(clientId) {
  if (fitdaysDriveToken && Date.now() < fitdaysDriveToken.exp) return Promise.resolve(fitdaysDriveToken.token);
  return new Promise((resolve, reject) => {
    if (typeof google === 'undefined' || !google.accounts?.oauth2) {
      reject(new Error('Google-Anmeldung konnte nicht geladen werden – bitte Internetverbindung prüfen.'));
      return;
    }
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: FITDAYS_DRIVE_SCOPE,
      callback: (resp) => {
        if (resp.error) {
          reject(new Error('Google-Anmeldung fehlgeschlagen: ' + (resp.error_description || resp.error)));
          return;
        }
        fitdaysDriveToken = { token: resp.access_token, exp: Date.now() + Math.max(60, (Number(resp.expires_in) || 3600) - 60) * 1000 };
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err?.type === 'popup_closed' ? 'Anmeldung abgebrochen.' : 'Google-Anmeldung fehlgeschlagen: ' + (err?.message || err?.type || 'unbekannter Fehler')));
      }
    });
    client.requestAccessToken({ prompt: '' });
  });
}

async function fitdaysDriveFetchLatest(token, folderId) {
  const q = [
    `'${folderId}' in parents`,
    'trashed = false',
    "(mimeType = 'text/csv' or mimeType = 'application/vnd.ms-excel' or mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' or mimeType = 'application/vnd.google-apps.spreadsheet' or name contains '.csv' or name contains '.xls')"
  ].join(' and ');
  const listUrl = 'https://www.googleapis.com/drive/v3/files?pageSize=1&orderBy=' + encodeURIComponent('modifiedTime desc')
    + '&fields=' + encodeURIComponent('files(id,name,mimeType,modifiedTime)')
    + '&q=' + encodeURIComponent(q);
  const auth = { headers: { Authorization: 'Bearer ' + token } };

  const listRes = await fetch(listUrl, auth);
  if (listRes.status === 401) { fitdaysDriveToken = null; throw new Error('Google-Anmeldung abgelaufen – bitte erneut versuchen.'); }
  if (!listRes.ok) throw new Error('Drive-Abfrage fehlgeschlagen (' + listRes.status + '). Ist die Drive API im Cloud-Projekt aktiviert?');
  const listJson = await listRes.json();
  const f = listJson.files && listJson.files[0];
  if (!f) throw new Error('Im Drive-Ordner wurde keine CSV- oder Excel-Datei gefunden.');

  const isSheet = f.mimeType === 'application/vnd.google-apps.spreadsheet';
  const fileUrl = isSheet
    ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(f.id)}/export?mimeType=text/csv`
    : `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(f.id)}?alt=media`;
  const fileRes = await fetch(fileUrl, auth);
  if (!fileRes.ok) throw new Error('Datei konnte nicht geladen werden (' + fileRes.status + ').');
  return { name: f.name, modifiedTime: f.modifiedTime, buf: await fileRes.arrayBuffer() };
}

async function importFitdaysFromDrive() {
  const clientId = fitdaysDriveCleanClientId(fitdaysDriveGetLocal(FITDAYS_DRIVE_CLIENT_KEY));
  const folderId = fitdaysDriveParseFolderId(fitdaysDriveGetLocal(FITDAYS_DRIVE_FOLDER_KEY));
  const statusEl = document.getElementById('fitdaysDriveStatus');
  const setStatus = (msg, isErr) => {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.className = 'text-[11px] ' + (isErr ? 'text-rose-300' : 'text-zinc-400');
    if (appLang === 'es' && typeof applyI18nToSubtree === 'function') applyI18nToSubtree(statusEl, false);
  };
  if (!clientId || !folderId) {
    setStatus('Bitte zuerst Client-ID und Drive-Ordner speichern.', true);
    return;
  }
  if (!fitdaysDriveClientIdValid(clientId)) {
    setStatus('Client-ID unvollständig oder fehlerhaft (' + clientId.length + ' Zeichen, Ende „…' + clientId.slice(-12) + '“). Erwartet: Zahlen-Kennung.apps.googleusercontent.com', true);
    return;
  }
  setStatus('Client-ID geprüft (' + clientId.slice(0, 6) + '…' + clientId.slice(-12) + ')');
  try {
    setStatus('Verbinde mit Google …');
    await ensureGis();
    const token = await fitdaysDriveRequestToken(clientId);
    setStatus('Suche neueste Datei …');
    const file = await fitdaysDriveFetchLatest(token, folderId);
    setStatus('Importiere „' + file.name + '“ …');
    const res = await importFitdaysBuffer(file.buf, file.name);
    closeFitdaysDriveModal();
    closeModal();
    render();
    showFitdaysImportResult(res, file.name, true);
  } catch (err) {
    console.error('FitDays Drive Import Fehler:', err);
    setStatus(err?.message || String(err), true);
  }
}

function saveFitdaysDriveSettings(event) {
  if (event) event.preventDefault();
  const clientId = fitdaysDriveCleanClientId(document.getElementById('fitdaysDriveClientInput')?.value);
  const folderRaw = String(document.getElementById('fitdaysDriveFolderInput')?.value || '').trim();
  const folderId = fitdaysDriveParseFolderId(folderRaw);
  if (folderRaw && !folderId) {
    if (typeof showToast === 'function') showToast('⚠️ Ordner-Link bzw. Ordner-ID nicht erkannt');
    return;
  }
  try {
    localStorage.setItem(FITDAYS_DRIVE_CLIENT_KEY, clientId);
    localStorage.setItem(FITDAYS_DRIVE_FOLDER_KEY, folderId);
  } catch (e) {}
  fitdaysDriveToken = null;
  if (typeof showToast === 'function') showToast('✓ Drive-Einstellungen lokal gespeichert');
}

function closeFitdaysDriveModal() {
  const el = document.getElementById('fitdaysDriveOverlay');
  if (el) el.remove();
}

function openFitdaysDriveModal() {
  closeFitdaysDriveModal();
  ensureGis(); // vorladen, damit das Anmelde-Popup direkt nach dem Tap nicht blockiert wird
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const overlay = document.createElement('div');
  overlay.id = 'fitdaysDriveOverlay';
  overlay.className = 'fixed inset-0 z-[10050] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4';
  overlay.innerHTML = `
    <div class="w-full sm:max-w-md bg-card border border-border rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5 max-h-[90vh] overflow-y-auto shadow-2xl">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">FitDays aus Google Drive</h3>
          <p class="text-[11px] text-zinc-400 mt-0.5">Lädt die neueste CSV/Excel-Datei aus deinem Drive-Ordner</p>
        </div>
        <button type="button" onclick="closeFitdaysDriveModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <form onsubmit="saveFitdaysDriveSettings(event)" class="space-y-3">
        <label class="block space-y-1">
          <span class="text-[11px] text-zinc-400">OAuth-Client-ID (Google Cloud Console, Web-Anwendung)</span>
          <input id="fitdaysDriveClientInput" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(fitdaysDriveGetLocal(FITDAYS_DRIVE_CLIENT_KEY))}" placeholder="123456-abc.apps.googleusercontent.com"
            class="w-full bg-zinc-950 border border-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50" />
        </label>
        <label class="block space-y-1">
          <span class="text-[11px] text-zinc-400">Drive-Ordner (Link oder Ordner-ID)</span>
          <input id="fitdaysDriveFolderInput" type="text" autocomplete="off" spellcheck="false" value="${esc(fitdaysDriveGetLocal(FITDAYS_DRIVE_FOLDER_KEY))}" placeholder="https://drive.google.com/drive/folders/…"
            class="w-full bg-zinc-950 border border-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50" />
        </label>
        <p class="text-[10px] text-zinc-500 leading-snug">Beides wird nur lokal auf diesem Gerät gespeichert (nicht im Backup, nicht im Cloud-Sync). Zugriff ist nur lesend (drive.readonly).</p>
        <div class="flex gap-2">
          <button type="submit" class="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 border border-border">Speichern</button>
          <button type="button" onclick="saveFitdaysDriveSettings(); importFitdaysFromDrive()" class="flex-1 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-medium">Neueste Datei importieren</button>
        </div>
        <div id="fitdaysDriveStatus" class="text-[11px] text-zinc-400"></div>
      </form>
    </div>
  `;
  document.body.appendChild(overlay);
  if (appLang === 'es' && typeof applyI18nToSubtree === 'function') applyI18nToSubtree(overlay, false);
}

// ---------- MODALS ----------
function openModal(html) {
  const box = document.getElementById('modal-box');
  box.innerHTML = html;
  if (appLang === 'es' && typeof applyI18nToSubtree === 'function') {
    applyI18nToSubtree(box, false);
  }
  document.getElementById('modal-backdrop').classList.remove('hidden');
}

function closeModal() {
  if (typeof stopVoiceRecipeStreamOnly === 'function') stopVoiceRecipeStreamOnly();
  if (typeof stopVoiceQuickLogStreamOnly === 'function') stopVoiceQuickLogStreamOnly();
  if (typeof stopMealPlanVoiceStreamOnly === 'function') stopMealPlanVoiceStreamOnly();
  if (typeof stopRecipeAiAssistantStreamOnly === 'function') stopRecipeAiAssistantStreamOnly();
  if (typeof coachMicStop === 'function') coachMicStop();
  document.getElementById('modal-backdrop').classList.add('hidden');
}

// Eigener Bestätigungsdialog im App-Design (Ersatz für window.confirm)
let confirmDialogKeyHandler = null;

function closeConfirmDialog() {
  const el = document.getElementById('confirmDialog');
  if (el) el.remove();
  if (confirmDialogKeyHandler) {
    document.removeEventListener('keydown', confirmDialogKeyHandler);
    confirmDialogKeyHandler = null;
  }
}

function showConfirmDialog({ title, message = '', detail = '', confirmLabel = 'Bestätigen', cancelLabel = 'Abbrechen', icon = '⚠️', danger = false, onConfirm } = {}) {
  closeConfirmDialog();
  const overlay = document.createElement('div');
  overlay.id = 'confirmDialog';
  overlay.className = 'fixed inset-0 z-[10070] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-4';
  overlay.setAttribute('role', 'alertdialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'confirmDialogTitle');
  overlay.innerHTML = `
    <div class="w-full max-w-sm bg-card border border-border rounded-3xl p-5 shadow-2xl space-y-4 text-center">
      <div class="mx-auto w-12 h-12 rounded-full flex items-center justify-center text-xl ${danger ? 'bg-rose-500/15 border border-rose-500/30' : 'bg-emerald-500/15 border border-emerald-500/30'}" data-cd-icon></div>
      <div class="space-y-1.5">
        <h3 id="confirmDialogTitle" class="text-base font-semibold text-white" data-cd-title></h3>
        <p class="text-xs text-zinc-400 leading-relaxed" data-cd-message></p>
        <div class="hidden mt-2 mx-auto px-3 py-1.5 rounded-xl bg-zinc-900/80 border border-border text-[11px] text-zinc-300" data-cd-detail></div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" data-cd-cancel class="py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-semibold transition"></button>
        <button type="button" data-cd-ok class="py-2.5 rounded-2xl text-xs font-bold transition ${danger ? 'bg-rose-500 hover:bg-rose-400 text-white' : 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950'}"></button>
      </div>
    </div>`;
  const q = sel => overlay.querySelector(sel);
  if (icon === '⚠️' || !icon) icon = uiIcon(danger ? 'alert' : 'info', `w-6 h-6 ${danger ? 'text-rose-400' : 'text-emerald-400'}`);
  if (String(icon).startsWith('<svg')) q('[data-cd-icon]').innerHTML = icon; else q('[data-cd-icon]').textContent = icon;
  q('[data-cd-title]').textContent = title || '';
  q('[data-cd-message]').textContent = message;
  if (!message) q('[data-cd-message]').classList.add('hidden');
  if (detail) {
    const d = q('[data-cd-detail]');
    d.textContent = detail;
    d.classList.remove('hidden');
  }
  q('[data-cd-cancel]').textContent = cancelLabel || '';
  q('[data-cd-ok]').textContent = confirmLabel;
  if (cancelLabel === null) {
    q('[data-cd-cancel]').classList.add('hidden');
    q('[data-cd-ok]').parentElement.classList.replace('grid-cols-2', 'grid-cols-1');
  }

  q('[data-cd-cancel]').onclick = closeConfirmDialog;
  q('[data-cd-ok]').onclick = () => {
    closeConfirmDialog();
    if (typeof onConfirm === 'function') onConfirm();
  };
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeConfirmDialog(); });
  confirmDialogKeyHandler = (e) => { if (e.key === 'Escape') closeConfirmDialog(); };
  document.addEventListener('keydown', confirmDialogKeyHandler);

  document.body.appendChild(overlay);
  (cancelLabel === null ? q('[data-cd-ok]') : q('[data-cd-cancel]')).focus();
}

// Native alert() durch den App-Dialog ersetzen (einheitliches Design statt Browser-Standard)
function showAlertDialog(message) {
  let text = String(message === undefined || message === null ? '' : message).trim();
  const kinds = [
    { re: /^(✅|✔️?|🎉)\s*/u, icon: 'check', title: 'Erledigt', cls: 'text-emerald-400' },
    { re: /^(❌|⛔|🚫)\s*/u, icon: 'x', title: 'Fehlgeschlagen', cls: 'text-rose-400' },
    { re: /^(📡)\s*/u, icon: 'wifioff', title: 'Offline', cls: 'text-amber-400' },
    { re: /^(⚠️?)\s*/u, icon: 'alert', title: 'Hinweis', cls: 'text-amber-400' }
  ];
  let kind = { icon: 'info', title: 'Hinweis', cls: 'text-sky-400' };
  for (const k of kinds) { if (k.re.test(text)) { kind = k; text = text.replace(k.re, ''); break; } }
  showConfirmDialog({
    title: kind.title,
    message: text,
    confirmLabel: 'OK',
    cancelLabel: null,
    icon: `<svg class="w-6 h-6 ${kind.cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UI_ICONS[kind.icon] || ''}</svg>`
  });
}
if (typeof window !== 'undefined') window.alert = showAlertDialog;

let quickLogActiveTab = 'quick'; // 'quick' | 'recipes' | 'manual'
let quickLogSnapshotCache = {};

function getPreviousDateStr(dateStr = state.selectedDate) {
  const parts = String(dateStr || getTodayStr()).split('-').map(Number);
  const d = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  d.setDate(d.getDate() - 1);
  return formatDateStr(d);
}

function getTopFrequentMeals(limit = 6) {
  const map = new Map();
  const entriesByDate = Object.entries(state.logs || {})
    .filter(([ds, l]) => ds && l && Array.isArray(l.entries) && l.entries.length > 0)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 60);

  entriesByDate.forEach(([dateStr, dayLog]) => {
    (dayLog.entries || []).forEach(e => {
      if (!e || !e.name) return;
      const cleanName = String(e.name).trim();
      if (!cleanName) return;
      const key = (e.recipeId ? `rec:${e.recipeId}` : `name:${cleanName.toLowerCase()}`);
      const prev = map.get(key);
      if (!prev) {
        map.set(key, {
          name: cleanName,
          recipeId: e.recipeId || null,
          kcal: Math.round(Number(e.kcal) || 0),
          p: Math.round((Number(e.p) || 0) * 10) / 10,
          c: Math.round((Number(e.c) || 0) * 10) / 10,
          f: Math.round((Number(e.f) || 0) * 10) / 10,
          count: 1,
          lastDate: dateStr
        });
      } else {
        prev.count += 1;
        if (dateStr > prev.lastDate) {
          prev.lastDate = dateStr;
          prev.kcal = Math.round(Number(e.kcal) || 0);
          prev.p = Math.round((Number(e.p) || 0) * 10) / 10;
          prev.c = Math.round((Number(e.c) || 0) * 10) / 10;
          prev.f = Math.round((Number(e.f) || 0) * 10) / 10;
        }
      }
    });
  });

  return [...map.values()]
    .sort((a, b) => b.count - a.count || b.lastDate.localeCompare(a.lastDate))
    .slice(0, limit);
}

function logQuickSnapshotEntry(snapKey) {
  const item = quickLogSnapshotCache[snapKey];
  if (!item) return;
  if (!confirmPastDayEdit()) return;
  const log = ensureDayLog(state.selectedDate);
  log.entries.push({
    id: 'ent_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    ...(item.recipeId ? { recipeId: item.recipeId } : {}),
    name: item.name,
    kcal: Math.round(Number(item.kcal) || 0),
    p: Math.round((Number(item.p) || 0) * 10) / 10,
    c: Math.round((Number(item.c) || 0) * 10) / 10,
    f: Math.round((Number(item.f) || 0) * 10) / 10
  });
  const hasInvSrc = Array.isArray(item.inv) || Array.isArray(item.invItems);
  if (hasInvSrc && typeof invRebookDuplicate === 'function') {
    // Eintrag stammt von gestern und trägt Buchungsdaten → exakt diese Mengen erneut buchen
    invRebookDuplicate(log.entries[log.entries.length - 1], item);
  }
  if (item.recipeId) {
    const rec = (state.recipes || []).find(r => r.id === item.recipeId);
    if (rec) {
      if (!hasInvSrc) {
      const mm = /\((\d+(?:[.,]\d+)?)x\)\s*$/.exec(String(item.name || ''));
      invHook(log, invRecipeItems(rec, mm ? Number(mm[1].replace(',', '.')) : 1));
      }
      rec.eatenCount = getRecipeEatenCount(rec);
    }
  }
  saveState();
  closeModal();
  render();
  if (typeof showToast === 'function') {
    showToast(`✓ „${item.name}“ hinzugefügt`);
  }
}

function copyAllYesterdayEntries() {
  const yStr = getPreviousDateStr(state.selectedDate);
  const yEntries = Array.isArray(state.logs?.[yStr]?.entries) ? state.logs[yStr].entries : [];
  if (!yEntries.length) return;
  if (!confirmPastDayEdit()) return;
  const log = ensureDayLog(state.selectedDate);
  const now = Date.now();
  yEntries.forEach((e, idx) => {
    const copy = {
      id: `ent_${now}_y_${idx}_${Math.floor(Math.random() * 1000)}`,
      ...(e.recipeId ? { recipeId: e.recipeId } : {}),
      name: e.name,
      kcal: Math.round(Number(e.kcal) || 0),
      p: Math.round((Number(e.p) || 0) * 10) / 10,
      c: Math.round((Number(e.c) || 0) * 10) / 10,
      f: Math.round((Number(e.f) || 0) * 10) / 10
    };
    log.entries.push(copy);
    // Warenwirtschaft: Verbrauch des Originals erneut vom Bestand buchen
    if (typeof invRebookDuplicate === 'function') invRebookDuplicate(copy, e);
  });
  saveState();
  closeModal();
  render();
  if (typeof showToast === 'function') {
    showToast(`✓ ${yEntries.length} ${yEntries.length === 1 ? 'Mahlzeit' : 'Mahlzeiten'} von gestern übernommen`);
  }
}

function openQuickLogModal(tabOverride = null) {
  if (tabOverride && ['quick', 'recipes', 'manual'].includes(tabOverride)) {
    quickLogActiveTab = tabOverride;
  } else if (!['quick', 'recipes', 'manual'].includes(quickLogActiveTab)) {
    quickLogActiveTab = 'quick';
  }

  quickLogSnapshotCache = {};
  const yStr = getPreviousDateStr(state.selectedDate);
  const yEntries = Array.isArray(state.logs?.[yStr]?.entries) ? state.logs[yStr].entries : [];
  const topMeals = getTopFrequentMeals(6);
  const snacks = typeof ensureSnacksArray === 'function' ? ensureSnacksArray().slice(0, 6) : [];
  const recipes = Array.isArray(state.recipes) ? state.recipes : [];

  const regSnap = (prefix, idx, obj) => {
    const k = `${prefix}_${idx}`;
    quickLogSnapshotCache[k] = obj;
    return k;
  };

  let bodyHtml = '';
  if (quickLogActiveTab === 'quick') {
    const yHtml = yEntries.length > 0 ? `
      <div class="space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-zinc-300">Gestern (${formatDisplayDate(yStr)})</span>
          <button type="button" onclick="copyAllYesterdayEntries()"
            class="px-2.5 py-1 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold transition">
            Alle (${yEntries.length}) übernehmen
          </button>
        </div>
        <div class="space-y-1.5">
          ${yEntries.map((e, i) => {
            const k = regSnap('y', i, e);
            return `
              <div class="flex items-center justify-between gap-2 bg-zinc-900/90 border border-border rounded-2xl px-3 py-2 text-xs">
                <div class="min-w-0">
                  <div class="font-medium text-white truncate">${escapeHtmlAttr(e.name)}</div>
                  <div class="text-[11px] text-zinc-400">${Math.round(e.kcal || 0)} kcal · P ${e.p || 0}g</div>
                </div>
                <button type="button" onclick="logQuickSnapshotEntry('${k}')"
                  class="shrink-0 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs transition">
                  + Loggen
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    const topHtml = topMeals.length > 0 ? `
      <div class="space-y-1.5">
        <div class="text-xs font-semibold text-zinc-300">Top-Mahlzeiten (häufig geloggt)</div>
        <div class="space-y-1.5">
          ${topMeals.map((m, i) => {
            const k = regSnap('top', i, m);
            return `
              <div class="flex items-center justify-between gap-2 bg-zinc-900/80 border border-border rounded-2xl px-3 py-2 text-xs">
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="font-medium text-white truncate">${escapeHtmlAttr(m.name)}</span>
                    ${m.count > 1 ? `<span class="px-1.5 py-0.5 rounded-md bg-zinc-800 text-[10px] text-zinc-400 shrink-0">${m.count}×</span>` : ''}
                  </div>
                  <div class="text-[11px] text-zinc-400">${m.kcal} kcal · P ${m.p}g</div>
                </div>
                <button type="button" onclick="logQuickSnapshotEntry('${k}')"
                  class="shrink-0 px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-emerald-500 hover:text-zinc-950 border border-border text-emerald-300 font-semibold text-xs transition">
                  + Loggen
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    const snacksHtml = snacks.length > 0 ? `
      <div class="space-y-1.5">
        <div class="text-xs font-semibold text-zinc-300">Schnellerfassung</div>
        <div class="flex flex-wrap gap-1.5">
          ${snacks.map(s => {
            const g = Math.max(1, Number(s.grams) || 50);
            const kcal = Math.round((Number(s.kcal100) || 0) * (g / 100));
            return `
              <button type="button" onclick="logSnackToDay('${s.id}'); closeModal();"
                class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs text-zinc-200 transition">
                + ${escapeHtmlAttr(s.name)} <span class="text-zinc-500">${kcal} kcal</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    bodyHtml = (yHtml || topHtml || snacksHtml)
      ? `<div class="space-y-3.5">${yHtml}${topHtml}${snacksHtml}</div>`
      : `<div class="rounded-2xl bg-zinc-900/60 border border-border p-4 text-center space-y-2">
           <div class="text-xs text-zinc-300 font-medium">Noch keine gespeicherten Mahlzeiten von gestern oder Favoriten.</div>
           <p class="text-[11px] text-zinc-500">Wähle oben <strong>Rezepte</strong> oder <strong>Manuell</strong>, oder scanne direkt per Barcode / KI.</p>
         </div>`;
  } else if (quickLogActiveTab === 'recipes') {
    bodyHtml = recipes.length > 0 ? `
      <div class="space-y-2">
        ${recipes.map(rec => {
          const tot = calcRecipeTotals(rec);
          return `
            <div class="flex items-center justify-between gap-2 bg-zinc-900 border border-border rounded-2xl p-3 text-xs">
              <div class="min-w-0">
                <div class="font-medium text-white truncate">${escapeHtmlAttr(rec.name)}</div>
                <div class="text-[11px] text-zinc-400">${Math.round(tot.kcal)} kcal · P ${Math.round(tot.p)}g</div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" onclick="logRecipeToDay('${rec.id}', 0.5)" title="Halbe Portion loggen"
                  class="px-2 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-300 font-semibold text-[11px] transition">½×</button>
                <button type="button" onclick="logRecipeToDay('${rec.id}', 1)"
                  class="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold transition">Loggen</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    ` : `<p class="text-xs text-zinc-500 text-center py-4">Noch keine eigenen Rezepte angelegt.</p>`;
  } else {
    bodyHtml = `
      <form onsubmit="event.preventDefault(); submitQuickManualEntry();" class="space-y-2.5">
        <input id="ql-name" type="text" autocomplete="off" data-lpignore="true" placeholder="Bezeichnung (z. B. Skyr mit Beeren)" class="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-emerald-500" />
        <div class="grid grid-cols-4 gap-2">
          <input id="ql-kcal" type="number" inputmode="numeric" placeholder="kcal" class="px-2.5 py-2 rounded-xl bg-zinc-900 border border-border text-xs text-white text-center" />
          <input id="ql-p" type="number" inputmode="decimal" step="0.1" placeholder="P (g)" class="px-2.5 py-2 rounded-xl bg-zinc-900 border border-border text-xs text-white text-center" />
          <input id="ql-c" type="number" inputmode="decimal" step="0.1" placeholder="C (g)" class="px-2.5 py-2 rounded-xl bg-zinc-900 border border-border text-xs text-white text-center" />
          <input id="ql-f" type="number" inputmode="decimal" step="0.1" placeholder="F (g)" class="px-2.5 py-2 rounded-xl bg-zinc-900 border border-border text-xs text-white text-center" />
        </div>
        <button type="submit" class="w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
          ✓ Eintrag speichern
        </button>
      </form>
    `;
  }

  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Mahlzeit eintragen</h3>
          <p class="text-[11px] text-zinc-400">${formatDisplayDate(state.selectedDate)}</p>
        </div>
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="closeModal(); openBarcodeModal('log');" title="Barcode scannen"
            class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-sky-300 text-[11px] font-semibold inline-flex items-center gap-1 transition">
            ${uiIcon('barcode', 'w-3.5 h-3.5')}<span>Scan</span>
          </button>
          <button type="button" onclick="closeModal(); openAiMealModal();" title="Mahlzeit per KI analysieren"
            class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-violet-300 text-[11px] font-semibold inline-flex items-center gap-1 transition">
            ${uiIcon('sparkles', 'w-3.5 h-3.5')}<span>KI</span>
          </button>
          <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
        </div>
      </div>

      <!-- 3-Tab Switcher -->
      <div class="grid grid-cols-3 gap-1 bg-zinc-900 border border-border rounded-xl p-1">
        ${[
          { id: 'quick', label: 'Schnell' },
          { id: 'recipes', label: `Rezepte (${recipes.length})` },
          { id: 'manual', label: 'Manuell' }
        ].map(t => `
          <button type="button" onclick="openQuickLogModal('${t.id}')"
            class="py-1.5 rounded-lg text-[11px] font-semibold transition ${
              quickLogActiveTab === t.id
                ? 'bg-emerald-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }">${escapeHtmlAttr(t.label)}</button>
        `).join('')}
      </div>

      ${bodyHtml}
    </div>
  `);
}

function submitQuickManualEntry() {
  if (!confirmPastDayEdit()) return;
  const name = document.getElementById('ql-name').value.trim() || 'Mahlzeit';
  const kcal = Number(document.getElementById('ql-kcal').value) || 0;
  const p = Number(document.getElementById('ql-p').value) || 0;
  const c = Number(document.getElementById('ql-c').value) || 0;
  const f = Number(document.getElementById('ql-f').value) || 0;
  const log = ensureDayLog(state.selectedDate);
  log.entries.push({ id: 'ent_' + Date.now(), name, kcal, p, c, f });
  saveState();
  closeModal();
  render();
}

function openWeightModal() {
  const sortedW = [...state.weightHistory].sort((a, b) => a.date.localeCompare(b.date));
  const last = sortedW[sortedW.length - 1] || { weight: 74.0, bodyFat: '', muscle: '', bioAge: '' };
  const existingToday = state.weightHistory.find(w => w.date === state.selectedDate);
  const prefill = existingToday || last;

  openModal(`
    <form onsubmit="event.preventDefault(); saveWeightEntry();" class="space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-semibold text-white">Körperwerte eintragen</h3>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white">✕</button>
      </div>
      <div>
        <label class="text-[11px] text-zinc-400">Datum der Messung</label>
        <input id="w-date" type="date" value="${state.selectedDate}" required
          class="w-full mt-1 px-3 py-2 rounded-xl bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-emerald-500" />
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <div>
          <label class="text-[11px] text-zinc-400">Gewicht (kg)</label>
          <input id="w-val" type="number" step="0.1" value="${prefill.weight || 74.0}" required
            class="w-full mt-1 px-3 py-2 rounded-xl bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-emerald-500" />
        </div>
        <div>
          <label class="text-[11px] text-zinc-400">Körperfett (%)</label>
          <input id="w-bf" type="number" step="0.1" value="${existingToday?.bodyFat || ''}" placeholder="${last.bodyFat || '15.9'}"
            class="w-full mt-1 px-3 py-2 rounded-xl bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-emerald-500" />
        </div>
        <div>
          <label class="text-[11px] text-zinc-400">Muskelmasse (kg)</label>
          <input id="w-mu" type="number" step="0.1" value="${existingToday?.muscle || ''}" placeholder="${last.muscle || '59.4'}"
            class="w-full mt-1 px-3 py-2 rounded-xl bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-emerald-500" />
        </div>
        <div>
          <label class="text-[11px] text-zinc-400">Biologisches Alter (Jahre)</label>
          <input id="w-age" type="number" step="1" min="10" max="110" value="${existingToday?.bioAge || ''}" placeholder="${last.bioAge || '34'}"
            class="w-full mt-1 px-3 py-2 rounded-xl bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-emerald-500" />
        </div>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
        Speichern (Enter)
      </button>
    </form>
  `);

  setTimeout(() => {
    const inp = document.getElementById('w-val');
    if (inp) { inp.focus(); inp.select(); }
  }, 40);
}

function saveWeightEntry() {
  const dateVal = document.getElementById('w-date')?.value || state.selectedDate;
  const weight = Number(String(document.getElementById('w-val').value).replace(',', '.'));
  const bfRaw = String(document.getElementById('w-bf').value).replace(',', '.');
  const muRaw = String(document.getElementById('w-mu').value).replace(',', '.');
  const ageRaw = String(document.getElementById('w-age').value).trim();

  const bodyFat = bfRaw !== '' ? Number(bfRaw) : null;
  const muscle = muRaw !== '' ? Number(muRaw) : null;
  const bioAge = ageRaw !== '' ? Number(ageRaw) : null;
  if (!weight || isNaN(weight)) return;

  // Bestehende FitDays-Zusatzwerte dieses Datums erhalten, falls vorhanden
  const prev = state.weightHistory.find(w => w.date === dateVal) || {};
  state.weightHistory = state.weightHistory.filter(w => w.date !== dateVal);
  state.weightHistory.push({
    ...prev,
    date: dateVal,
    weight,
    bodyFat: bodyFat !== null ? bodyFat : (prev.bodyFat ?? null),
    muscle: muscle !== null ? muscle : (prev.muscle ?? null),
    bioAge: bioAge !== null ? bioAge : (prev.bioAge ?? null)
  });
  state.weightHistory.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

  state.selectedDate = dateVal;
  selectedChartDate = dateVal;
  saveState();
  closeModal();
  render();
}

function handleBulkWeightPaste(event) {
  const target = event.target;
  if (!target || target.tagName !== 'INPUT') return;

  const rawText = (event.clipboardData || window.clipboardData)?.getData('text') || '';
  // Nur eingreifen, wenn Tabulatoren (mehrere Spalten) oder Zeilenumbrüche (mehrere Zeilen) enthalten sind
  if (!rawText.includes('\t') && !rawText.includes('\n')) return;

  event.preventDefault();

  const fieldOrder = ['weight', 'bodyFat', 'muscle', 'bioAge'];
  const startField = target.dataset.field;
  const startColIdx = fieldOrder.indexOf(startField);
  const startRow = target.closest('.bulk-weight-row');
  const allRows = Array.from(document.querySelectorAll('.bulk-weight-row'));
  const startRowIdx = allRows.indexOf(startRow);

  if (startColIdx === -1 || startRowIdx === -1) return;

  // Excel-Zeilen aufteilen (letzte leere Zeile am Ende entfernen)
  const pastedRows = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  if (pastedRows.length > 1 && pastedRows[pastedRows.length - 1].trim() === '') {
    pastedRows.pop();
  }

  pastedRows.forEach((rowStr, rOffset) => {
    const targetRow = allRows[startRowIdx + rOffset];
    if (!targetRow) return;

    const cols = rowStr.split('\t');
    cols.forEach((cellVal, cOffset) => {
      const targetField = fieldOrder[startColIdx + cOffset];
      if (!targetField) return;

      const input = targetRow.querySelector(`input[data-field="${targetField}"]`);
      if (!input) return;

      // Einheiten wie "kg" oder "%" entfernen und Komma in Punkt umwandeln
      const cleaned = cellVal.replace(/[^\d,.-]/g, '').replace(',', '.').trim();
      if (cleaned !== '' && !isNaN(Number(cleaned))) {
        input.value = cleaned;
        targetRow.classList.remove('bg-zinc-900/70', 'border-border');
        targetRow.classList.add('bg-emerald-500/10', 'border-emerald-500/30');
      }
    });
  });
}

function openBulkWeightModal() {
  const days30 = [...getLastNDays(30)].reverse(); // Heute oben, dann rückwärts
  const weightMap = {};
  state.weightHistory.forEach(w => { weightMap[w.date] = w; });

  openModal(`
    <form onpaste="handleBulkWeightPaste(event)" onsubmit="event.preventDefault(); saveBulkWeights();" class="space-y-3.5">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-base font-semibold text-white">30-Tage-Schnellpflege (FitDays)</h3>
          <p class="text-[11px] text-zinc-400">Excel-Bereich kopieren & in beliebige Startzelle einfügen (Strg+V)</p>
          <label class="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-medium cursor-pointer transition">
        <span>📂 FitDays-Exportdatei direkt importieren (.csv / .xls)</span>
        <input type="file" accept=".csv,.xls,.xlsx" onchange="importFitdaysCsv(event)" class="hidden" />
      </label>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-1">✕</button>
      </div>

      <div class="grid grid-cols-12 gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 px-1.5">
        <div class="col-span-3">Datum</div>
        <div class="col-span-3 text-right">Gewicht</div>
        <div class="col-span-2 text-right">Fett %</div>
        <div class="col-span-2 text-right">Muskel</div>
        <div class="col-span-2 text-right">Alter</div>
      </div>

      <div class="max-h-[54vh] overflow-y-auto space-y-1.5 pr-1">
        ${days30.map((d, idx) => {
          const ex = weightMap[d.dateStr] || {};
          const hasVal = ex.weight !== undefined && ex.weight !== null;
          return `
            <div data-bulk-date="${d.dateStr}" class="bulk-weight-row grid grid-cols-12 gap-1.5 items-center rounded-xl px-2 py-1.5 border ${
              hasVal ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-zinc-900/70 border-border'
            }">
              <div class="col-span-3 text-xs">
                <div class="font-medium text-zinc-200">${d.dayNum}.${d.monthNum}.</div>
                <div class="text-[10px] text-zinc-500">${idx === 0 ? 'Heute' : d.weekdayShort}</div>
              </div>
              <div class="col-span-3">
                <input type="number" step="0.1" data-field="weight" value="${hasVal ? ex.weight : ''}" placeholder="74.0"
                  class="w-full px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-right text-white focus:outline-none focus:border-emerald-500" />
              </div>
              <div class="col-span-2">
                <input type="number" step="0.1" data-field="bodyFat" value="${ex.bodyFat ?? ''}" placeholder="—"
                  class="w-full px-1.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-right text-zinc-200 focus:outline-none focus:border-emerald-500" />
              </div>
              <div class="col-span-2">
                <input type="number" step="0.1" data-field="muscle" value="${ex.muscle ?? ''}" placeholder="—"
                  class="w-full px-1.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-right text-zinc-200 focus:outline-none focus:border-emerald-500" />
              </div>
              <div class="col-span-2">
                <input type="number" step="1" min="10" max="110" data-field="bioAge" value="${ex.bioAge ?? ''}" placeholder="—"
                  class="w-full px-1.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-right text-zinc-200 focus:outline-none focus:border-emerald-500" />
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="flex gap-2 pt-1">
        <button type="submit" class="flex-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
          Alle 30 Tage speichern (Enter)
        </button>
        <button type="button" onclick="closeModal()" class="px-3.5 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs">
          Abbrechen
        </button>
      </div>
    </form>
  `);

  setTimeout(() => {
    const firstInput = document.querySelector('.bulk-weight-row input[data-field="weight"]');
    if (firstInput) firstInput.focus();
  }, 40);
}

function saveBulkWeights() {
  const rows = document.querySelectorAll('.bulk-weight-row');
  const editedDates = new Set();
  const newEntries = [];

  rows.forEach(row => {
    const dateStr = row.dataset.bulkDate;
    editedDates.add(dateStr);

    const parseNum = (field) => {
      const raw = String(row.querySelector(`input[data-field="${field}"]`).value || '').replace(',', '.').trim();
      if (raw === '') return null;
      const num = Number(raw);
      return isNaN(num) ? null : num;
    };

    const weight = parseNum('weight');
    if (weight && weight > 20 && weight < 300) {
      newEntries.push({
        date: dateStr,
        weight,
        bodyFat: parseNum('bodyFat'),
        muscle: parseNum('muscle'),
        bioAge: parseNum('bioAge')
      });
    }
  });

  const olderEntries = state.weightHistory.filter(w => !editedDates.has(w.date));
  state.weightHistory = [...olderEntries, ...newEntries].sort((a, b) => a.date.localeCompare(b.date));

  chartRangeDays = 30;
  saveState();
  closeModal();
  render();
}

let goalModalSexDraft = 'male';
let goalModalActivityDraft = 1.35;

function setGoalModalSex(sex) {
  goalModalSexDraft = sex === 'female' ? 'female' : 'male';
  const mBtn = document.getElementById('p-sex-male');
  const fBtn = document.getElementById('p-sex-female');
  if (mBtn && fBtn) {
    mBtn.className = `py-2 rounded-xl text-xs font-semibold border transition ${goalModalSexDraft === 'male' ? 'bg-emerald-500 border-emerald-400 text-zinc-950' : 'bg-zinc-900 border-border text-zinc-300'}`;
    fBtn.className = `py-2 rounded-xl text-xs font-semibold border transition ${goalModalSexDraft === 'female' ? 'bg-emerald-500 border-emerald-400 text-zinc-950' : 'bg-zinc-900 border-border text-zinc-300'}`;
  }
  updateGoalModalPreview();
}

function setGoalModalActivity(factor) {
  const clean = Math.max(1.1, Math.min(2.2, Math.round((Number(factor) || 1.35) * 100) / 100));
  goalModalActivityDraft = clean;
  const inp = document.getElementById('p-activity');
  if (inp) inp.value = String(clean);
  ACTIVITY_FACTOR_PRESETS.forEach((p, idx) => {
    const b = document.getElementById('p-act-btn-' + idx);
    if (!b) return;
    const active = Math.abs(p.factor - clean) < 0.03;
    b.className = `py-1.5 px-2 rounded-xl border text-left transition ${active ? 'bg-emerald-500/15 border-emerald-500/45 text-white' : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200'}`;
  });
  updateGoalModalPreview();
}

function setGoalModalOffset(val) {
  const inp = document.getElementById('g-offset');
  if (inp) inp.value = String(val);
  updateGoalModalPreview();
}

function computeGoalModalPreviewValues() {
  const weightKg = getLatestWeightKg();
  const heightCm = Math.max(120, Math.min(230, Math.round(Number(document.getElementById('p-height')?.value) || getUserProfile().heightCm)));
  const age = Math.max(14, Math.min(100, Math.round(Number(document.getElementById('p-age')?.value) || getUserProfile().age)));
  const rawAct = Number(String(document.getElementById('p-activity')?.value || goalModalActivityDraft).replace(',', '.'));
  const activityFactor = (isFinite(rawAct) && rawAct >= 1.1 && rawAct <= 2.2) ? Math.round(rawAct * 100) / 100 : goalModalActivityDraft;
  const offset = Number(document.getElementById('g-offset')?.value) || 0;
  const sexOffset = goalModalSexDraft === 'female' ? -161 : 5;
  const bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + sexOffset);
  const baseTdee = Math.round(bmr * activityFactor);
  const targetKcal = Math.max(1200, baseTdee + offset);
  const p = Math.max(0, Math.round(Number(document.getElementById('g-p')?.value) || 0));
  const c = Math.max(0, Math.round(Number(document.getElementById('g-c')?.value) || 0));
  const f = Math.max(0, Math.round(Number(document.getElementById('g-f')?.value) || 0));
  const macroKcal = p * 4 + c * 4 + f * 9;
  return { weightKg, heightCm, age, activityFactor, offset, bmr, baseTdee, targetKcal, macroKcal };
}

function updateGoalModalPreview() {
  const el = document.getElementById('goal-live-preview');
  const macroEl = document.getElementById('goal-macro-kcal');
  const v = computeGoalModalPreviewValues();
  if (el) {
    el.innerHTML = `
      <span class="text-zinc-400">Grundumsatz <strong class="text-white">${v.bmr}</strong> · Basis <strong class="text-sky-400">${v.baseTdee}</strong></span>
      <span class="font-bold text-emerald-400">Ziel ${v.targetKcal.toLocaleString('de-DE')} kcal</span>
    `;
  }
  if (macroEl) {
    macroEl.textContent = `Makro-Summe: ${v.macroKcal.toLocaleString('de-DE')} kcal`;
  }
}

function autoCalcMacrosInGoalModal() {
  const v = computeGoalModalPreviewValues();
  const recP = Math.max(80, Math.round(v.weightKg * 2.0));
  const recF = Math.max(45, Math.round(v.weightKg * 0.9));
  const remKcal = Math.max(200, v.targetKcal - recP * 4 - recF * 9);
  const recC = Math.max(50, Math.round(remKcal / 4));
  const pEl = document.getElementById('g-p');
  const cEl = document.getElementById('g-c');
  const fEl = document.getElementById('g-f');
  if (pEl) pEl.value = String(recP);
  if (cEl) cEl.value = String(recC);
  if (fEl) fEl.value = String(recF);
  updateGoalModalPreview();
}

function openGoalModal() {
  const prof = getUserProfile();
  const weightKg = getLatestWeightKg();
  goalModalSexDraft = prof.sex;
  goalModalActivityDraft = prof.activityFactor;
  const curOffset = Number(state.calorieOffset) || 0;
  const initT = getDynamicCalorieTarget(state.selectedDate);
  const initMacroKcal = Math.round((Number(state.proteinGoal) || 160) * 4 + (Number(state.carbsGoal) || 260) * 4 + (Number(state.fatGoal) || 75) * 9);

  openModal(`
    <form onsubmit="event.preventDefault(); saveGoals();" class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Profil &amp; Tagesziele</h3>
          <p class="text-[11px] text-zinc-400">Basis für Mifflin-St-Jeor-Bedarf (${weightKg.toFixed(1)} kg aktuell) &amp; Makros</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <!-- Körperprofil -->
      <div class="rounded-2xl bg-zinc-900/75 border border-border p-3.5 space-y-3">
        <div class="text-xs font-semibold text-white">Körperprofil</div>
        <div class="grid grid-cols-2 gap-1.5">
          <button id="p-sex-male" type="button" onclick="setGoalModalSex('male')"
            class="py-2 rounded-xl text-xs font-semibold border transition ${prof.sex === 'male' ? 'bg-emerald-500 border-emerald-400 text-zinc-950' : 'bg-zinc-900 border-border text-zinc-300'}">
            Männlich
          </button>
          <button id="p-sex-female" type="button" onclick="setGoalModalSex('female')"
            class="py-2 rounded-xl text-xs font-semibold border transition ${prof.sex === 'female' ? 'bg-emerald-500 border-emerald-400 text-zinc-950' : 'bg-zinc-900 border-border text-zinc-300'}">
            Weiblich
          </button>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <div>
            <label for="p-height" class="text-[10px] text-zinc-400">Größe (cm)</label>
            <input id="p-height" type="number" inputmode="numeric" min="120" max="230" value="${prof.heightCm}"
              oninput="updateGoalModalPreview()"
              class="w-full mt-1 px-2.5 py-2 rounded-xl bg-zinc-950 border border-border text-sm font-semibold text-white text-center focus:outline-none focus:border-emerald-500" />
          </div>
          <div>
            <label for="p-age" class="text-[10px] text-zinc-400">Alter (Jahre)</label>
            <input id="p-age" type="number" inputmode="numeric" min="14" max="100" value="${prof.age}"
              oninput="updateGoalModalPreview()"
              class="w-full mt-1 px-2.5 py-2 rounded-xl bg-zinc-950 border border-border text-sm font-semibold text-white text-center focus:outline-none focus:border-emerald-500" />
          </div>
          <div>
            <label for="p-activity" class="text-[10px] text-zinc-400">Alltagsfaktor</label>
            <input id="p-activity" type="number" inputmode="decimal" step="0.05" min="1.1" max="2.2" value="${prof.activityFactor}"
              oninput="goalModalActivityDraft = Number(this.value) || 1.35; updateGoalModalPreview()"
              class="w-full mt-1 px-2.5 py-2 rounded-xl bg-zinc-950 border border-border text-sm font-semibold text-white text-center focus:outline-none focus:border-emerald-500" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-1.5">
          ${ACTIVITY_FACTOR_PRESETS.map((p, idx) => {
            const active = Math.abs(p.factor - prof.activityFactor) < 0.03;
            return `
              <button id="p-act-btn-${idx}" type="button" onclick="setGoalModalActivity(${p.factor})"
                class="py-1.5 px-2 rounded-xl border text-left transition ${active ? 'bg-emerald-500/15 border-emerald-500/45 text-white' : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200'}">
                <div class="text-[11px] font-semibold">${p.label} (${String(p.factor).replace('.', ',')})</div>
                <div class="text-[9px] text-zinc-500">${p.desc}</div>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Kalorien-Offset & Live-Vorschau -->
      <div class="rounded-2xl bg-zinc-900/75 border border-border p-3.5 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <label for="g-offset" class="text-xs font-semibold text-white">Ziel-Offset (kcal)</label>
          <input id="g-offset" type="number" step="50" value="${curOffset}" oninput="updateGoalModalPreview()"
            class="w-24 px-2.5 py-1 rounded-xl bg-zinc-950 border border-border text-xs font-bold text-white text-center focus:outline-none focus:border-emerald-500" />
        </div>
        <div class="grid grid-cols-4 gap-1.5">
          ${[
            { val: -400, lbl: '−400' },
            { val: -200, lbl: '−200' },
            { val: 0, lbl: 'Erhalt' },
            { val: 250, lbl: '+250' }
          ].map(o => `
            <button type="button" onclick="setGoalModalOffset(${o.val})"
              class="py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-border text-[11px] font-semibold text-zinc-200 transition">
              ${o.lbl}
            </button>
          `).join('')}
        </div>
        <div id="goal-live-preview" class="rounded-xl bg-zinc-950/80 border border-border px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
          <span class="text-zinc-400">Grundumsatz <strong class="text-white">${initT.bmr}</strong> · Basis <strong class="text-sky-400">${initT.baseTdee}</strong></span>
          <span class="font-bold text-emerald-400">Ziel ${Math.max(1200, initT.baseTdee + curOffset).toLocaleString('de-DE')} kcal</span>
        </div>
      </div>

      <!-- Makro-Ziele -->
      <div class="rounded-2xl bg-zinc-900/75 border border-border p-3.5 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-white">Makro-Ziele (g / Tag)</span>
          <button type="button" onclick="autoCalcMacrosInGoalModal()"
            class="text-[11px] font-medium text-sky-400 hover:text-sky-300 transition">
            Auto berechnen
          </button>
        </div>
        <div class="grid grid-cols-3 gap-2">
          <div>
            <label for="g-p" class="text-[10px] text-sky-400">Protein (g)</label>
            <input id="g-p" type="number" inputmode="numeric" value="${state.proteinGoal}" oninput="updateGoalModalPreview()"
              class="w-full mt-1 px-2.5 py-2 rounded-xl bg-zinc-950 border border-border text-sm font-semibold text-white text-center focus:outline-none focus:border-sky-400" />
          </div>
          <div>
            <label for="g-c" class="text-[10px] text-amber-400">Carbs (g)</label>
            <input id="g-c" type="number" inputmode="numeric" value="${state.carbsGoal}" oninput="updateGoalModalPreview()"
              class="w-full mt-1 px-2.5 py-2 rounded-xl bg-zinc-950 border border-border text-sm font-semibold text-white text-center focus:outline-none focus:border-amber-400" />
          </div>
          <div>
            <label for="g-f" class="text-[10px] text-rose-400">Fett (g)</label>
            <input id="g-f" type="number" inputmode="numeric" value="${state.fatGoal}" oninput="updateGoalModalPreview()"
              class="w-full mt-1 px-2.5 py-2 rounded-xl bg-zinc-950 border border-border text-sm font-semibold text-white text-center focus:outline-none focus:border-rose-400" />
          </div>
        </div>
        <div id="goal-macro-kcal" class="text-[10px] text-zinc-500 text-right">Makro-Summe: ${initMacroKcal.toLocaleString('de-DE')} kcal</div>
      </div>

      <button type="submit" class="w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
        ✓ Profil &amp; Ziele speichern
      </button>
    </form>
  `);
}

function saveGoals() {
  const heightVal = document.getElementById('p-height')?.value;
  const ageVal = document.getElementById('p-age')?.value;
  const actVal = String(document.getElementById('p-activity')?.value || goalModalActivityDraft).replace(',', '.');
  state.userProfile = normalizeUserProfile({
    ...getUserProfile(),
    sex: goalModalSexDraft,
    heightCm: heightVal ?? getUserProfile().heightCm,
    age: ageVal ?? getUserProfile().age,
    activityFactor: actVal
  });
  state.calorieOffset = Number(document.getElementById('g-offset')?.value) || 0;
  state.userProfile = normalizeUserProfile({ ...getUserProfile(), goal: '' });
  state.calorieGoal = getDynamicCalorieTarget(state.selectedDate).total;
  state.proteinGoal = Math.max(40, Math.round(Number(document.getElementById('g-p')?.value) || 160));
  state.carbsGoal = Math.max(20, Math.round(Number(document.getElementById('g-c')?.value) || 260));
  state.fatGoal = Math.max(20, Math.round(Number(document.getElementById('g-f')?.value) || 75));
  saveState();
  closeModal();
  render();
  if (typeof showToast === 'function') {
    showToast(`✓ Profil & Tagesziel (${state.calorieGoal.toLocaleString('de-DE')} kcal) gespeichert`);
  }
}

// ---------- PROFIL-DIALOG (Körperdaten & Profilfoto) ----------
let profileSexDraft = 'male';

function profileAvatarHtml(url) {
  return url
    ? `<img src="${url}" alt="Profilfoto" class="w-full h-full object-cover" />`
    : '<svg class="w-10 h-10 text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
}

function setProfileSex(sex) {
  profileSexDraft = sex === 'female' ? 'female' : 'male';
  ['male', 'female'].forEach(s => {
    const b = document.getElementById('pf-sex-' + s);
    if (b) b.className = `py-2 rounded-xl text-xs font-semibold border transition ${profileSexDraft === s ? 'bg-emerald-500 border-emerald-400 text-zinc-950' : 'bg-zinc-900 border-border text-zinc-300'}`;
  });
  updateProfilePreview();
}

function setProfileActivity(f) {
  const inp = document.getElementById('pf-activity');
  if (inp) inp.value = String(f);
  highlightJobPresets('pf-act', Number(f));
  updateProfilePreview();
}

// Zielrichtung → Kalorien-Anpassung gegenüber dem Tagesbedarf
const PROFILE_GOAL_OFFSETS = { lose: -500, maintain: 0, gain: 300 };
const PROFILE_GOAL_LABELS = { lose: 'Abnehmen', maintain: 'Halten', gain: 'Aufbauen' };
let profileGoalDraft = 'maintain';
let profileGoalInitial = 'maintain';

function inferGoalFromOffset(offset) {
  const o = Number(offset) || 0;
  return o <= -100 ? 'lose' : (o >= 100 ? 'gain' : 'maintain');
}

function getProfileGoal() {
  const g = getUserProfile().goal;
  return g || inferGoalFromOffset(state.calorieOffset);
}

// Offset für die Vorschau: unveränderte Zielrichtung behält den eigenen Wert, ein Wechsel nimmt die Vorgabe
function offsetForGoalDraft() {
  return profileGoalDraft === profileGoalInitial ? (Number(state.calorieOffset) || 0) : PROFILE_GOAL_OFFSETS[profileGoalDraft];
}

function setProfileGoal(g) {
  profileGoalDraft = ['lose', 'maintain', 'gain'].includes(g) ? g : 'maintain';
  ['lose', 'maintain', 'gain'].forEach(k => {
    const b = document.getElementById('pf-goal-' + k);
    if (b) b.className = `py-2 rounded-xl text-xs font-semibold border transition ${profileGoalDraft === k ? 'bg-emerald-500 border-emerald-400 text-zinc-950' : 'bg-zinc-900 border-border text-zinc-300'}`;
  });
  updateProfilePreview();
}

// Live-Vorschau: Grundumsatz (Mifflin-St Jeor) & Tagesbedarf aus den aktuellen Formularwerten
function updateProfilePreview() {
  const el = document.getElementById('pf-preview');
  if (!el) return;
  const num = id => Number(String(document.getElementById(id)?.value || '').replace(',', '.'));
  const weight = num('pf-weight'), height = num('pf-height'), age = num('pf-age'), act = num('pf-activity');
  if (!(weight > 0 && height > 0 && age > 0 && act > 0)) { el.textContent = 'Bitte alle Werte ausfüllen'; return; }
  const bmr = Math.round(10 * weight + 6.25 * height - 5 * age + (profileSexDraft === 'female' ? -161 : 5));
  const tdee = Math.round(bmr * act);
  const offset = offsetForGoalDraft();
  const target = Math.max(1200, tdee + offset);
  let html = `Grundumsatz <strong class="text-white">${bmr.toLocaleString('de-DE')} kcal</strong> · Tagesbedarf <strong class="text-emerald-400">${tdee.toLocaleString('de-DE')} kcal</strong>`;
  if (offset !== 0) {
    html += `<br>Tagesziel mit Ziel „${PROFILE_GOAL_LABELS[profileGoalDraft]}“ (${offset > 0 ? '+' : ''}${offset} kcal): <strong class="text-sky-300">${target.toLocaleString('de-DE')} kcal</strong>`;
  }
  el.innerHTML = html;
  const hint = document.getElementById('pf-target-hint');
  if (hint) {
    const tw = num('pf-target-weight');
    if (tw >= 30 && tw <= 300 && weight > 0) {
      const diff = Math.round((tw - weight) * 10) / 10;
      hint.textContent = Math.abs(diff) < 0.05
        ? 'Zielgewicht erreicht 🎉'
        : `Noch ${Math.abs(diff).toLocaleString('de-DE')} kg ${diff < 0 ? 'abnehmen' : 'zunehmen'} bis zum Zielgewicht`;
    } else {
      hint.textContent = '';
    }
  }
}

function openProfileModal() {
  const prof = getUserProfile();
  profileSexDraft = prof.sex;
  profileGoalInitial = getProfileGoal();
  profileGoalDraft = profileGoalInitial;
  const url = getProfilePhotoUrl();
  const inputCls = 'w-full mt-1 px-2.5 py-2 rounded-xl bg-zinc-950 border border-border text-sm font-semibold text-white text-center focus:outline-none focus:border-emerald-500';
  const btnCls = s => `py-2 rounded-xl text-xs font-semibold border transition ${prof.sex === s ? 'bg-emerald-500 border-emerald-400 text-zinc-950' : 'bg-zinc-900 border-border text-zinc-300'}`;
  openModal(`
    <form onsubmit="event.preventDefault(); saveProfileModal();" class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <h3 class="text-base font-semibold text-white">Mein Profil</h3>
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <div class="flex items-center gap-4">
        <button id="pf-avatar" type="button" onclick="openProfilePhotoLightbox()"
          title="${url ? 'Profilfoto vergrößern' : 'Kein Profilfoto hinterlegt'}"
          aria-label="${url ? 'Profilfoto in Großansicht öffnen' : 'Profilfoto'}"
          class="w-20 h-20 shrink-0 rounded-full overflow-hidden bg-zinc-900 border border-border flex items-center justify-center transition ${url ? 'cursor-zoom-in hover:ring-2 hover:ring-emerald-400/60 active:scale-95' : 'cursor-default'}">${profileAvatarHtml(url)}</button>
        <div class="space-y-1.5">
          <label class="inline-block cursor-pointer px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 transition">
            📷 Foto wählen
            <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif" class="hidden" onchange="handleProfilePhotoSelect(event)" />
          </label>
          <div class="flex items-center gap-3">
            <button id="pf-photo-zoom" type="button" onclick="openProfilePhotoLightbox()" class="${url ? '' : 'hidden'} text-[11px] text-emerald-400 hover:text-emerald-300 transition">Vergrößern</button>
            <button id="pf-photo-remove" type="button" onclick="removeProfilePhoto()" class="${url ? '' : 'hidden'} text-[11px] text-rose-400 hover:text-rose-300 transition">Foto entfernen</button>
          </div>
        </div>
      </div>

      <div class="rounded-2xl bg-zinc-900/75 border border-border p-3.5 space-y-3">
        <div class="text-xs font-semibold text-white">Körperdaten</div>
        <div class="grid grid-cols-2 gap-1.5">
          <button id="pf-sex-male" type="button" onclick="setProfileSex('male')" class="${btnCls('male')}">Männlich</button>
          <button id="pf-sex-female" type="button" onclick="setProfileSex('female')" class="${btnCls('female')}">Weiblich</button>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="pf-age" class="text-[10px] text-zinc-400">Alter (Jahre)</label>
            <input id="pf-age" type="number" inputmode="numeric" min="14" max="100" required value="${prof.age}" oninput="updateProfilePreview()" class="${inputCls}" />
          </div>
          <div>
            <label for="pf-height" class="text-[10px] text-zinc-400">Größe (cm)</label>
            <input id="pf-height" type="number" inputmode="numeric" min="120" max="230" required value="${prof.heightCm}" oninput="updateProfilePreview()" class="${inputCls}" />
          </div>
          <div>
            <label for="pf-weight" class="text-[10px] text-zinc-400">Gewicht aktuell (kg)</label>
            <input id="pf-weight" type="number" inputmode="decimal" step="0.1" min="30" max="300" required value="${getLatestWeightKg()}" oninput="updateProfilePreview()" class="${inputCls}" />
          </div>
          <div>
            <label for="pf-activity" class="text-[10px] text-zinc-400">Alltagsfaktor</label>
            <input id="pf-activity" type="number" inputmode="decimal" step="0.05" min="1.1" max="2.2" value="${prof.activityFactor}" oninput="highlightJobPresets('pf-act', Number(String(this.value).replace(',', '.')) || 0); updateProfilePreview()" class="${inputCls}" />
          </div>
        </div>
        <div id="pf-preview" class="rounded-xl bg-zinc-950/80 border border-border px-3 py-2 text-[11px] text-zinc-400"></div>
        <p class="text-[10px] text-zinc-500">Ein neues Gewicht wird als heutiger Eintrag gespeichert.</p>
      </div>

      <div class="rounded-2xl bg-zinc-900/75 border border-border p-3.5 space-y-2.5">
        <div class="text-xs font-semibold text-white">Ziel</div>
        <div class="grid grid-cols-3 gap-1.5">
          ${['lose', 'maintain', 'gain'].map(k => `<button id="pf-goal-${k}" type="button" onclick="setProfileGoal('${k}')" class="py-2 rounded-xl text-xs font-semibold border transition ${profileGoalDraft === k ? 'bg-emerald-500 border-emerald-400 text-zinc-950' : 'bg-zinc-900 border-border text-zinc-300'}">${PROFILE_GOAL_LABELS[k]}</button>`).join('')}
        </div>
        <div>
          <label for="pf-target-weight" class="text-[10px] text-zinc-400">Zielgewicht (kg, optional)</label>
          <input id="pf-target-weight" type="number" inputmode="decimal" step="0.1" min="30" max="300" value="${prof.targetWeightKg ?? ''}" placeholder="z. B. 72" oninput="updateProfilePreview()" class="${inputCls}" />
          <div id="pf-target-hint" class="text-[10px] text-sky-300 mt-1 min-h-[14px]"></div>
        </div>
        <p class="text-[10px] text-zinc-500">Abnehmen −500 kcal, Aufbauen +300 kcal gegenüber dem Tagesbedarf. Feintuning bleibt unter „Kalorien- &amp; Makroziele“.</p>
      </div>

      <div class="rounded-2xl bg-zinc-900/75 border border-border p-3.5 space-y-2.5">
        <div class="text-xs font-semibold text-white">Beruf &amp; Alltag</div>
        <input id="pf-job" type="text" maxlength="60" value="${escapeHtmlAttr(prof.jobTitle)}" placeholder="Beruf (optional), z. B. Softwareentwickler"
          class="w-full px-2.5 py-2 rounded-xl bg-zinc-950 border border-border text-xs text-white focus:outline-none focus:border-emerald-500" />
        <div class="text-[10px] text-zinc-400">Wie aktiv ist dein Arbeitsalltag? Das bestimmt den Alltagsfaktor für den Kalorienbedarf.</div>
        ${jobPresetButtonsHtml('pf-act', prof.activityFactor, 'setProfileActivity')}
      </div>

      <button type="submit" class="w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">✓ Profil speichern</button>
      <button type="button" onclick="openGoalModal()" class="w-full text-[11px] text-sky-400 hover:text-sky-300 transition">Kalorien- &amp; Makroziele anpassen →</button>
    </form>
  `);
  updateProfilePreview();
}

let profilePhotoLightboxKeyHandler = null;

function closeProfilePhotoLightbox() {
  const el = document.getElementById('profilePhotoLightbox');
  if (el) el.remove();
  if (profilePhotoLightboxKeyHandler && typeof document !== 'undefined' && document.removeEventListener) {
    document.removeEventListener('keydown', profilePhotoLightboxKeyHandler);
    profilePhotoLightboxKeyHandler = null;
  }
}

function openProfilePhotoLightbox() {
  const url = getProfilePhotoUrl();
  if (!url) return;
  closeProfilePhotoLightbox();
  const overlay = document.createElement('div');
  overlay.id = 'profilePhotoLightbox';
  overlay.className = 'fixed inset-0 z-[10060] bg-black/92 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Profilfoto Großansicht');
  overlay.onclick = (e) => {
    if (e.target === overlay) closeProfilePhotoLightbox();
  };
  overlay.innerHTML = `
    <button type="button" onclick="closeProfilePhotoLightbox()" aria-label="Großansicht schließen"
      class="fixed top-4 right-4 z-10 w-10 h-10 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-white/15 text-white text-base font-bold flex items-center justify-center shadow-lg transition">
      ✕
    </button>
    <img src="${escapeHtmlAttr(url)}" alt="Profilfoto Originalgröße"
      onclick="closeProfilePhotoLightbox()"
      class="max-w-[92vw] max-h-[85vh] w-auto h-auto rounded-2xl object-contain shadow-2xl border border-white/10 cursor-zoom-out" />
  `;
  document.body.appendChild(overlay);
  if (typeof document !== 'undefined' && document.addEventListener) {
    profilePhotoLightboxKeyHandler = (e) => {
      if (e && e.key === 'Escape') closeProfilePhotoLightbox();
    };
    document.addEventListener('keydown', profilePhotoLightboxKeyHandler);
  }
}

async function handleProfilePhotoSelect(event) {
  const input = event.target;
  const file = input && input.files && input.files[0];
  if (!file) return;
  try {
    const prepared = await prepareAiPhotoFile(file, 1080, 0.86);
    if (!isPhotoDataUrl(prepared.previewUrl)) throw new Error('Kein gültiges Bildformat.');
    state.userProfile = normalizeUserProfile({
      ...getUserProfile(),
      photos: [{ id: 'profile_' + Date.now().toString(36), dataUrl: prepared.previewUrl }]
    });
    saveState();
    const av = document.getElementById('pf-avatar');
    if (av) {
      av.innerHTML = profileAvatarHtml(prepared.previewUrl);
      av.title = 'Profilfoto vergrößern';
      av.classList.remove('cursor-default');
      av.classList.add('cursor-zoom-in', 'hover:ring-2', 'hover:ring-emerald-400/60', 'active:scale-95');
    }
    document.getElementById('pf-photo-zoom')?.classList.remove('hidden');
    document.getElementById('pf-photo-remove')?.classList.remove('hidden');
    updateHeaderAvatar();
  } catch (e) {
    if (typeof showToast === 'function') showToast(e && e.message ? e.message : 'Foto konnte nicht verarbeitet werden');
  } finally {
    if (input) input.value = '';
  }
}

function removeProfilePhoto() {
  closeProfilePhotoLightbox();
  state.userProfile = normalizeUserProfile({ ...getUserProfile(), photos: [] });
  saveState();
  const av = document.getElementById('pf-avatar');
  if (av) {
    av.innerHTML = profileAvatarHtml('');
    av.title = 'Kein Profilfoto hinterlegt';
    av.classList.remove('cursor-zoom-in', 'hover:ring-2', 'hover:ring-emerald-400/60', 'active:scale-95');
    av.classList.add('cursor-default');
  }
  document.getElementById('pf-photo-zoom')?.classList.add('hidden');
  document.getElementById('pf-photo-remove')?.classList.add('hidden');
  updateHeaderAvatar();
}

function saveProfileModal() {
  const weight = Number(String(document.getElementById('pf-weight')?.value || '').replace(',', '.'));
  if (!weight || isNaN(weight) || weight < 30 || weight > 300) {
    if (typeof showToast === 'function') showToast('Bitte ein gültiges Gewicht eingeben');
    return;
  }
  state.userProfile = normalizeUserProfile({
    ...getUserProfile(),
    sex: profileSexDraft,
    age: document.getElementById('pf-age')?.value,
    heightCm: document.getElementById('pf-height')?.value,
    activityFactor: String(document.getElementById('pf-activity')?.value || '').replace(',', '.'),
    jobTitle: document.getElementById('pf-job')?.value,
    goal: profileGoalDraft,
    targetWeightKg: document.getElementById('pf-target-weight')?.value
  });
  if (profileGoalDraft !== profileGoalInitial) state.calorieOffset = PROFILE_GOAL_OFFSETS[profileGoalDraft];
  const rounded = Math.round(weight * 10) / 10;
  if (Math.abs(rounded - getLatestWeightKg()) >= 0.05 || state.weightHistory.length === 0) {
    const today = getTodayStr();
    const prev = state.weightHistory.find(w => w.date === today) || {};
    state.weightHistory = state.weightHistory.filter(w => w.date !== today);
    state.weightHistory.push({ ...prev, date: today, weight: rounded, bodyFat: prev.bodyFat ?? null, muscle: prev.muscle ?? null, bioAge: prev.bioAge ?? null });
    state.weightHistory.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  }
  state.calorieGoal = getDynamicCalorieTarget(state.selectedDate).total;
  saveState();
  closeModal();
  render();
  if (typeof showToast === 'function') {
    showToast(`✓ Profil gespeichert – Tagesziel ${state.calorieGoal.toLocaleString('de-DE')} kcal`);
  }
}

// ---------- ERSTSTART: KÖRPERDATEN ABFRAGEN ----------
let onboardingSexDraft = 'male';
let onboardingActivityDraft = 1.35;

function setOnboardingActivity(f) {
  onboardingActivityDraft = Number(f) || 1.35;
  highlightJobPresets('ob-act', onboardingActivityDraft);
}

function setOnboardingSex(sex) {
  onboardingSexDraft = sex === 'female' ? 'female' : 'male';
  ['male', 'female'].forEach(s => {
    const b = document.getElementById('ob-sex-' + s);
    if (b) b.className = `py-2 rounded-xl text-xs font-semibold border transition ${onboardingSexDraft === s ? 'bg-emerald-500 border-emerald-400 text-zinc-950' : 'bg-zinc-900 border-border text-zinc-300'}`;
  });
}

function openOnboardingModal() {
  const prof = getUserProfile();
  onboardingSexDraft = prof.sex;
  onboardingActivityDraft = prof.activityFactor;
  const inputCls = 'w-full mt-1 px-2.5 py-2 rounded-xl bg-zinc-950 border border-border text-sm font-semibold text-white text-center focus:outline-none focus:border-emerald-500';
  const btnCls = s => `py-2 rounded-xl text-xs font-semibold border transition ${prof.sex === s ? 'bg-emerald-500 border-emerald-400 text-zinc-950' : 'bg-zinc-900 border-border text-zinc-300'}`;
  openModal(`
    <form onsubmit="event.preventDefault(); saveOnboarding();" class="space-y-4">
      <div>
        <h3 class="text-base font-semibold text-white">Willkommen bei Ember 👋</h3>
        <p class="text-[11px] text-zinc-400">Ein paar Angaben, damit Kalorien- &amp; Makroziele zu dir passen. Alles bleibt auf deinem Gerät und lässt sich später unter „Profil &amp; Tagesziele“ ändern.</p>
      </div>
      <div class="grid grid-cols-2 gap-1.5">
        <button id="ob-sex-male" type="button" onclick="setOnboardingSex('male')" class="${btnCls('male')}">Männlich</button>
        <button id="ob-sex-female" type="button" onclick="setOnboardingSex('female')" class="${btnCls('female')}">Weiblich</button>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <div>
          <label for="ob-age" class="text-[10px] text-zinc-400">Alter (Jahre)</label>
          <input id="ob-age" type="number" inputmode="numeric" min="14" max="100" required value="${prof.age}" class="${inputCls}" />
        </div>
        <div>
          <label for="ob-height" class="text-[10px] text-zinc-400">Größe (cm)</label>
          <input id="ob-height" type="number" inputmode="numeric" min="120" max="230" required value="${prof.heightCm}" class="${inputCls}" />
        </div>
        <div>
          <label for="ob-weight" class="text-[10px] text-zinc-400">Gewicht (kg)</label>
          <input id="ob-weight" type="number" inputmode="decimal" step="0.1" min="30" max="300" required placeholder="z. B. 75" class="${inputCls}" />
        </div>
      </div>
      <div class="space-y-1.5">
        <div class="text-[10px] text-zinc-400">Was arbeitest du? (bestimmt deinen Alltagsfaktor)</div>
        <input id="ob-job" type="text" maxlength="60" placeholder="Beruf (optional), z. B. Softwareentwickler" class="w-full px-2.5 py-2 rounded-xl bg-zinc-950 border border-border text-xs text-white focus:outline-none focus:border-emerald-500" />
        <div id="ob-act-wrap">${jobPresetButtonsHtml('ob-act', prof.activityFactor, 'setOnboardingActivity')}</div>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
        ✓ Los geht's
      </button>
      <button type="button" onclick="closeModal()" class="w-full text-[11px] text-zinc-500 hover:text-zinc-300 transition">Später</button>
    </form>
  `);
}

function saveOnboarding() {
  const weight = Number(String(document.getElementById('ob-weight')?.value || '').replace(',', '.'));
  if (!weight || isNaN(weight) || weight < 30 || weight > 300) {
    if (typeof showToast === 'function') showToast('Bitte ein gültiges Gewicht eingeben');
    return;
  }
  state.userProfile = normalizeUserProfile({
    ...getUserProfile(),
    sex: onboardingSexDraft,
    heightCm: document.getElementById('ob-height')?.value,
    age: document.getElementById('ob-age')?.value,
    activityFactor: onboardingActivityDraft,
    jobTitle: document.getElementById('ob-job')?.value
  });
  const today = getTodayStr();
  if (!state.weightHistory.some(w => w.date === today)) {
    state.weightHistory.push({ date: today, weight: Math.round(weight * 10) / 10, bodyFat: null, muscle: null, bioAge: null });
    state.weightHistory.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  }
  // Ziele aus den Körperdaten ableiten (wie "Auto berechnen" im Profil-Dialog)
  const target = getDynamicCalorieTarget(state.selectedDate);
  const recP = Math.max(80, Math.round(weight * 2.0));
  const recF = Math.max(45, Math.round(weight * 0.9));
  const remKcal = Math.max(200, target.total - recP * 4 - recF * 9);
  state.calorieGoal = target.total;
  state.proteinGoal = recP;
  state.fatGoal = recF;
  state.carbsGoal = Math.max(50, Math.round(remKcal / 4));
  state.profileOnboarded = true;
  saveState();
  closeModal();
  render();
  if (typeof showToast === 'function') {
    showToast(`✓ Profil gespeichert – Tagesziel ${state.calorieGoal.toLocaleString('de-DE')} kcal`);
  }
  maybeShowSyncInfo();
}

function maybeShowOnboarding() {
  if (state.profileOnboarded === false) openOnboardingModal();
  else maybeShowSyncInfo();
}

// ---------- INFO-PANE: DATEN SICHERN / PERSÖNLICHER SYNC-KEY ----------
const SYNC_INFO_SEEN_KEY = 'fuel_and_flow_sync_info_seen';

function hasSyncKey() {
  const cfg = getSyncConfig();
  return Boolean(cfg && cfg.syncKey);
}

// Warnbalken oben, solange kein persönlicher Sync-Key hinterlegt ist
function updateSyncWarnBanner() {
  const el = document.getElementById('syncWarnBanner');
  if (!el) return;
  let missing = true;
  try { missing = !hasSyncKey(); } catch (e) {}
  el.classList.toggle('hidden', !missing);
}

function maybeShowSyncInfo() {
  if (hasSyncKey()) return;
  let seen = false;
  try { seen = localStorage.getItem(SYNC_INFO_SEEN_KEY) === '1'; } catch (e) {}
  if (!seen) openSyncInfoModal();
}

function openSyncInfoModal() {
  try { localStorage.setItem(SYNC_INFO_SEEN_KEY, '1'); } catch (e) {}
  const active = hasSyncKey();
  openModal(`
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-semibold text-white">ℹ️ Deine Daten sichern</h3>
        <button onclick="closeModal()" class="text-zinc-400 hover:text-white">✕</button>
      </div>
      <div class="rounded-xl ${active ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-amber-500/15 border-amber-500/30 text-amber-300'} border px-3 py-2 text-[11px]">
        ${active
          ? '✓ Persönlicher Key hinterlegt – deine Daten werden mit der Cloud abgeglichen.'
          : '⚠️ Aktuell kein Key hinterlegt – deine Daten liegen nur in diesem Browser.'}
      </div>
      <div class="text-xs text-zinc-300 space-y-2 leading-relaxed">
        <p><strong class="text-white">Ohne Key</strong> werden alle Eingaben nur lokal in diesem Browser gespeichert. Browser-Daten löschen, Geräte- oder Browserwechsel = Daten weg.</p>
        <p><strong class="text-white">Mit Personal Key</strong> (Backup → Sync-Key) werden Workouts, Mahlzeiten, Gewicht und Rezepte automatisch in der Cloud gesichert und auf jedem Gerät geladen, auf dem du denselben Key einträgst.</p>
        <ul class="list-disc pl-4 space-y-1 text-zinc-400">
          <li>Wähle einen eigenen, schwer zu erratenden Key (z. B. <span class="text-zinc-200">vorname-ff-2026-xyz</span>).</li>
          <li>Der Key ist dein Zugang – kein Konto, kein Passwort-Reset. Notiere ihn dir.</li>
          <li>Wer den Key kennt, kann deine Daten sehen. Nicht teilen.</li>
          <li>Zusätzlich: Unter Backup kannst du jederzeit eine .json-Datei herunterladen.</li>
        </ul>
      </div>
      <div class="flex gap-2 pt-1">
        <button onclick="openBackupModal()" class="flex-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">
          ${active ? 'Backup öffnen' : 'Key jetzt einrichten'}
        </button>
        <button onclick="closeModal()" class="px-4 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium text-xs transition">
          ${active ? 'Schließen' : 'Später'}
        </button>
      </div>
    </div>
  `);
}

function openPwaModal() {
  openModal(`
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-semibold text-white">Auf Startbildschirm installieren</h3>
        <button onclick="closeModal()" class="text-zinc-400 hover:text-white">✕</button>
      </div>
      ${deferredInstallPrompt ? `
        <button onclick="triggerNativeInstall()" class="w-full py-2.5 rounded-2xl bg-emerald-500 text-zinc-950 font-semibold text-xs">
          Jetzt direkt als App installieren
        </button>
      ` : ''}
      <div class="space-y-2 text-xs text-zinc-300 bg-zinc-900/90 border border-border rounded-2xl p-3.5">
        <p><strong>Android (Chrome):</strong> Oben rechts auf <strong>⋮</strong> tippen → <strong>„App installieren“</strong> oder <strong>„Zum Startbildschirm hinzufügen“</strong>.</p>
        <p><strong>iPhone / iPad (Safari):</strong> Unten auf <strong>Teilen</strong> tippen → <strong>„Zum Home-Bildschirm“</strong>.</p>
        <p><strong>Desktop (Edge / Chrome):</strong> Rechts in der Adressleiste auf das <strong>Installieren-Symbol</strong> klicken.</p>
      </div>
    </div>
  `);
}

async function triggerNativeInstall() {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  closeModal();
}

function openBackupModal() {
  const status = getBackupReminderStatus();
  const cfg = getSyncConfig() || { url: '', anonKey: '', syncKey: '' };
  const badgeHtml = status.isDue
    ? `<div class="rounded-xl bg-amber-500/15 border border-amber-500/30 px-3 py-2 text-[11px] text-amber-300">${status.message}</div>`
    : `<div class="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-[11px] text-zinc-400">${status.message}</div>`;

  const syncLine = isAppOffline()
    ? `📡 Offline · ${syncMeta.pendingCount > 0 ? `${syncMeta.pendingCount} Änderung(en) warten auf Sync` : 'lokale Speicherung aktiv'}`
    : hasPendingLocalPush
      ? `⏳ ${Math.max(1, syncMeta.pendingCount)} lokale Änderung(en) noch nicht abgeglichen`
      : `✓ Alle Daten synchron${syncMeta.lastSyncedAt ? ` (Stand ${new Date(syncMeta.lastSyncedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })})` : ''}`;

  openModal(`
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-semibold text-white">Cloud-Sync & Backup</h3>
        <button onclick="closeModal()" class="text-zinc-400 hover:text-white">✕</button>
      </div>

      <div class="rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-white">☁️ Sync-Key</span>
          <span id="syncStatusLabel" class="text-[11px] ${lastSyncStatusErr ? 'text-rose-400' : (lastSyncStatusMsg ? 'text-emerald-400' : 'text-zinc-400')}">
            ${lastSyncStatusMsg || (cfg.syncKey ? 'Aktiv' : 'Nicht eingerichtet')}
          </span>
        </div>
        <div class="flex gap-1.5">
          <input id="sync-secret" type="password" value="${cfg.syncKey}" placeholder="Dein persönlicher Sync-Key (z. B. alex-ff-2026)"
            onkeydown="if(event.key==='Enter') saveSyncSettings()"
            class="flex-1 min-w-0 px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-emerald-500 focus:outline-none text-xs text-white" />
          <button type="button" title="Key anzeigen / verbergen"
            onclick="const i=document.getElementById('sync-secret'); i.type = i.type==='password' ? 'text' : 'password'"
            class="px-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs">👁</button>
        </div>
        <button onclick="saveSyncSettings()" class="w-full py-2 rounded-xl bg-emerald-500 text-zinc-950 font-semibold text-xs">
          Sync starten
        </button>
        <div class="flex gap-1.5">
          <button onclick="pushStateToCloud(false, true)" title="Daten dieses Geräts in die Cloud senden"
            class="flex-1 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/35 text-sky-300 text-xs font-medium">
            ↑ Senden
          </button>
          <button onclick="pullStateFromCloud(true)" title="Cloud-Stand direkt auf dieses Gerät laden"
            class="flex-1 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium">
            ↓ Laden
          </button>
        </div>
      </div>

      ${status.isDue ? badgeHtml : ''}

      <details class="rounded-2xl bg-zinc-900/60 border border-zinc-800">
        <summary class="cursor-pointer select-none px-3 py-2.5 text-xs text-zinc-400 hover:text-zinc-200">⚙ Erweitert & Datei-Backup</summary>
        <div class="px-3 pb-3 space-y-2">
          <div class="text-[10px] text-zinc-400 bg-zinc-950/80 border border-zinc-800/80 rounded-xl px-2.5 py-1.5 space-y-0.5">
            <div>
              Auf diesem Gerät: <strong class="text-white">${(state.workouts || []).length}</strong> Workouts ·
              <strong class="text-white">${(state.weightHistory || []).length}</strong> Gewichtstage ·
              <strong class="text-white">${(state.recipes || []).length}</strong> Rezepte ·
              <strong class="text-white">${(state.snacks || []).length}</strong> Snacks
            </div>
            <div class="${hasPendingLocalPush ? 'text-amber-300' : 'text-zinc-500'}">${syncLine}</div>
            <div id="storageUsageLine" class="text-zinc-500"></div>
          </div>
          ${status.isDue ? '' : badgeHtml}
          <button onclick="exportCsvExcel()" class="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-zinc-950 font-semibold text-xs transition">
            Als Excel-Tabelle exportieren (.csv)
          </button>
          <button onclick="exportJsonBackup()" class="w-full py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-xs transition">
            Komplett-Backup herunterladen (.json)
          </button>
          <label class="block w-full py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-center text-zinc-200 font-medium text-xs cursor-pointer transition">
            JSON-Backup wiederherstellen
            <input type="file" accept=".json" onchange="importJsonBackup(event)" class="hidden" />
          </label>
          <details>
            <summary class="cursor-pointer text-[10px] text-zinc-500 hover:text-zinc-300 select-none">⚙ Server-Verbindung (fest hinterlegt)</summary>
            <div class="space-y-1.5 mt-1.5">
              <input id="sync-url" type="url" value="${cfg.url}" placeholder="Project URL (https://....supabase.co)"
                class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300" />
              <input id="sync-anon" type="password" value="${cfg.anonKey}" placeholder="Anon / Public Key"
                class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300" />
            </div>
          </details>
        </div>
      </details>
    </div>
  `);
  renderStorageUsageLine();
}

async function renderStorageUsageLine() {
  const el = document.getElementById('storageUsageLine');
  if (!el || !navigator.storage || !navigator.storage.estimate) return;
  try {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
    const fmt = b => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
    const pct = quota ? Math.min(100, usage / quota * 100) : 0;
    const es = appLang === 'es';
    const render = p => `${es ? 'Almacenamiento' : 'Speicher'}: <strong class="text-white">${fmt(usage)}</strong> ${es ? 'de' : 'von'} ${fmt(quota)} (${pct.toFixed(pct < 1 ? 2 : 1)} %) · ${p ? (es ? 'protegido' : 'dauerhaft gesichert') : (es ? 'no protegido' : 'nicht dauerhaft gesichert')}`;
    el.innerHTML = render(persisted);
    if (!persisted && navigator.storage.persist) {
      const ok = await navigator.storage.persist();
      if (ok) el.innerHTML = render(true);
    }
  } catch (e) { /* ignorieren */ }
}

async function saveSyncSettings() {
  const url = (document.getElementById('sync-url')?.value || '').trim() || DEFAULT_SUPABASE_URL;
  const anonKey = (document.getElementById('sync-anon')?.value || '').trim() || DEFAULT_SUPABASE_ANON_KEY;
  const syncKey = (document.getElementById('sync-secret')?.value || '').trim();
  if (!syncKey) {
    setSyncStatusText('Bitte deinen persönlichen Sync-Key eingeben.', true);
    return;
  }
  localStorage.setItem(SYNC_CFG_KEY, JSON.stringify({ url, anonKey, syncKey }));
  updateSyncWarnBanner();
  setSyncStatusText('Verbinde...');
  await pullStateFromCloud(false);
  if (lastSyncStatusMsg === 'Verbinde...') setSyncStatusText(`Synchron (${(state.workouts || []).length} Wo. · ${new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })})`);
}

function exportJsonBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `fuel_and_flow_backup_${getTodayStr()}.json`;
  a.click();
  localStorage.setItem('fuel_and_flow_last_backup', String(Date.now()));
  updateBackupReminderBadge();
}

function importJsonBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      state = JSON.parse(e.target.result);
      saveState();
      closeModal();
      render();
    } catch (err) {
      alert('Ungültige Backup-Datei.');
    }
  };
  reader.readAsText(file);
}

// === BARCODE-SCANNER & SCHNELL-PORTIONIERUNG ===
let scannerStream = null;
let scannerRafId = null;
let scannerTorchOn = false;
let currentScannedFood = null;
let barcodeScanContext = 'default'; // 'default' | 'recipe' | 'snack' | 'stock'

function parseLiquidVolumeMl(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return null;
  // Bei Multipacks wie "6 x 0,33 l" oder "20 x 500 ml" Einzelgebinde nehmen
  const multi = s.match(/\d+\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(ml|cl|dl|l|liter|litre)\b/);
  const m = multi || s.match(/(\d+(?:[.,]\d+)?)\s*(ml|cl|dl|l|liter|litre)\b/);
  if (!m) return null;
  const val = parseFloat(m[1].replace(',', '.'));
  if (!Number.isFinite(val) || val <= 0) return null;
  const unit = m[2];
  if (unit === 'ml') return Math.round(val);
  if (unit === 'cl') return Math.round(val * 10);
  if (unit === 'dl') return Math.round(val * 100);
  return Math.round(val * 1000);
}

function formatScannedAmountLabel(amount, unit = 'g') {
  const amt = Math.max(1, Math.round(Number(amount) || 0));
  if (unit !== 'ml') return `${amt}g`;
  if (amt >= 1000) {
    const l = (amt / 1000).toFixed(2).replace(/0$/, '').replace(/\.0$/, '').replace('.', ',');
    return `${l} L`;
  }
  if (amt === 330 || (amt >= 100 && amt % 50 === 0)) {
    const l = (amt / 1000).toFixed(2).replace(/0$/, '').replace('.', ',');
    return `${l} L`;
  }
  return `${amt} ml`;
}

function detectScannedProductUnitInfo(product) {
  const p = product || {};
  const name = String(p.product_name || '').toLowerCase();
  const cats = [
    ...(Array.isArray(p.categories_tags) ? p.categories_tags : []),
    ...(Array.isArray(p.categories_hierarchy) ? p.categories_hierarchy : []),
    String(p.categories || '')
  ].join(' ').toLowerCase();
  const qtyRaw = String(p.quantity || '');
  const servingRaw = String(p.serving_size || '');
  const unitRaw = String(p.product_quantity_unit || '').trim().toLowerCase();

  const qtyMl = parseLiquidVolumeMl(qtyRaw);
  const servingMl = parseLiquidVolumeMl(servingRaw);

  const beerRx = /\b(bier|beer|pils|pilsner|helles|weizen|weißbier|weissbier|radler|lager|ipa|ale|kölsch|koelsch|altbier|stout|porter|bockbier|cider|cidre|mate|club-mate|malzbier|alkoholfreies\s*bier|en:beers|de:bier)\b/i;
  const wineRx = /\b(wein|wine|rotwein|weißwein|weisswein|rosé|rosewein|sekt|prosecco|champagner|cava|crémant|cremant|spritz|aperol|en:wines|en:sparkling-wines)\b/i;
  const drinkCatRx = /\b(en:beverages|en:alcoholic-beverages|en:waters|en:sodas|en:carbonated-drinks|en:fruit-juices|en:juices|en:plant-based-beverages|en:milks|en:dairy-drinks|en:energy-drinks|en:iced-teas|en:coffees|en:beers|en:wines|de:getränke|de:getraenke)\b/i;
  const drinkNameRx = /\b(bier|pils|helles|weizen|radler|cola|fanta|sprite|spezi|mezzo|limo|limonade|saft|nektar|schorle|wasser|sprudel|mineralwasser|mate|eistee|ice\s*tea|energy|red\s*bull|monster|milch|haferdrink|mandeldrink|sojadrink|kokosdrink|kaffee|espresso|latte|cappuccino|smoothie|drink|shake|kefir|ayran|buttermilch|kombucha|tonic|ginger|wein|sekt|prosecco|cider|gin|vodka|wodka|rum|whisky|likör|likoer)\b/i;

  const isBeerLike = beerRx.test(name) || beerRx.test(cats);
  const isWineLike = !isBeerLike && (wineRx.test(name) || wineRx.test(cats));
  const hasLiquidUnit = ['ml', 'cl', 'dl', 'l'].includes(unitRaw) || qtyMl !== null || servingMl !== null;
  const isBeverage = isBeerLike || isWineLike || drinkCatRx.test(cats) || drinkNameRx.test(name) || hasLiquidUnit;

  if (!isBeverage) {
    const servingGrams = Math.round(Number(p.serving_quantity) || 0);
    return {
      unit: 'g',
      beverageKind: null,
      presets: [50, 100, 150, 250, 500],
      defaultAmount: servingGrams > 0 ? servingGrams : 100,
      servingAmount: servingGrams > 0 ? servingGrams : null
    };
  }

  let presets = [200, 250, 330, 500, 1000];
  let defaultAmount = 330;
  let beverageKind = 'drink';

  if (isBeerLike) {
    beverageKind = 'beer';
    presets = [330, 500, 250, 1000];
    defaultAmount = (qtyMl && qtyMl >= 150 && qtyMl <= 1000) ? qtyMl : (servingMl && servingMl >= 150 && servingMl <= 1000 ? servingMl : 500);
  } else if (isWineLike) {
    beverageKind = 'wine';
    presets = [100, 150, 200, 250, 750];
    defaultAmount = (servingMl && servingMl >= 50 && servingMl <= 500) ? servingMl : 150;
  } else {
    if (servingMl && servingMl >= 50 && servingMl <= 1000) {
      defaultAmount = servingMl;
    } else if (qtyMl && qtyMl >= 100 && qtyMl <= 500) {
      defaultAmount = qtyMl;
    } else {
      defaultAmount = 250;
    }
  }

  const bottleAmount = (qtyMl && qtyMl >= 100 && qtyMl <= 1500 && !presets.includes(qtyMl)) ? qtyMl : null;
  return {
    unit: 'ml',
    beverageKind,
    presets,
    defaultAmount,
    servingAmount: bottleAmount || ((servingMl && servingMl >= 50 && servingMl <= 1500 && !presets.includes(servingMl)) ? servingMl : null)
  };
}

async function openBarcodeModal(mode = 'auto') {
  if (mode === 'snack') {
    barcodeScanContext = 'snack';
  } else if (mode === 'direct') {
    barcodeScanContext = 'direct';
  } else if (mode === 'stock') {
    barcodeScanContext = 'stock';
  } else if (mode === 'recipe' || (mode === 'auto' && typeof editingRecipe !== 'undefined' && editingRecipe)) {
    barcodeScanContext = 'recipe';
  } else {
    barcodeScanContext = 'default';
  }
  const modal = document.getElementById('barcodeModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  document.getElementById('scannedFoodPanel')?.classList.add('hidden');
  document.getElementById('scannerCamWrapper')?.classList.remove('hidden');
  document.getElementById('btnRescanBarcode')?.classList.add('hidden');
  const manualInp = document.getElementById('manualBarcodeInput');
  if (manualInp) manualInp.value = '';
  startBarcodeCamera();
}

function restartBarcodeScan() {
  document.getElementById('scannedFoodPanel')?.classList.add('hidden');
  document.getElementById('scannerCamWrapper')?.classList.remove('hidden');
  document.getElementById('btnRescanBarcode')?.classList.add('hidden');
  const manualInp = document.getElementById('manualBarcodeInput');
  if (manualInp) manualInp.value = '';
  startBarcodeCamera();
}

// Schließen per ✕: im Lager-Kontext einen Schritt zurück zu „Lager & Einkäufe“ statt bis zum Food-Tab
function dismissBarcodeModal() {
  const wasStock = barcodeScanContext === 'stock';
  closeBarcodeModal();
  if (wasStock && typeof openInventoryModal === 'function') openInventoryModal('stock');
}

function closeBarcodeModal() {
  stopBarcodeCamera();
  const modal = document.getElementById('barcodeModal');
  if (modal) modal.classList.add('hidden');
}

function stopBarcodeCamera() {
  if (scannerRafId) {
    cancelAnimationFrame(scannerRafId);
    scannerRafId = null;
  }
  scannerTorchOn = false;
  const torchBtn = document.getElementById('scannerTorchBtn');
  if (torchBtn) {
    torchBtn.classList.add('hidden');
    torchBtn.classList.remove('bg-amber-400/25', 'border-amber-400/60', 'text-amber-300');
  }
  if (scannerStream) {
    scannerStream.getTracks().forEach(t => t.stop());
    scannerStream = null;
  }
}

async function toggleBarcodeTorch() {
  if (!scannerStream) return;
  const track = scannerStream.getVideoTracks()[0];
  if (!track || typeof track.applyConstraints !== 'function') return;
  try {
    scannerTorchOn = !scannerTorchOn;
    await track.applyConstraints({ advanced: [{ torch: scannerTorchOn }] });
    const torchBtn = document.getElementById('scannerTorchBtn');
    if (torchBtn) {
      torchBtn.classList.toggle('bg-amber-400/25', scannerTorchOn);
      torchBtn.classList.toggle('border-amber-400/60', scannerTorchOn);
      torchBtn.classList.toggle('text-amber-300', scannerTorchOn);
    }
  } catch (e) {
    scannerTorchOn = false;
  }
}

async function startBarcodeCamera() {
  const statusEl = document.getElementById('scannerStatus');
  const videoEl = document.getElementById('barcodeVideo');

  if (!('BarcodeDetector' in window)) {
    if (statusEl) statusEl.textContent = 'Kamera-Scanner nicht verfügbar – EAN unten eingeben.';
    return;
  }

  try {
    try {
      scannerStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
    } catch (_) {
      scannerStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
    }
    videoEl.srcObject = scannerStream;
    await videoEl.play();
    if (statusEl) statusEl.textContent = 'Barcode ins Feld halten…';

    // Taschenlampen-Button einblenden, falls Kamera Torch unterstützt
    try {
      const track = scannerStream.getVideoTracks()[0];
      const caps = track && typeof track.getCapabilities === 'function' ? track.getCapabilities() : null;
      const torchBtn = document.getElementById('scannerTorchBtn');
      if (torchBtn && caps && caps.torch) {
        torchBtn.classList.remove('hidden');
      }
    } catch (_) {}

    const detector = new BarcodeDetector({
      formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e']
    });

    let isLookingUp = false;
    const scanLoop = async () => {
      if (!scannerStream) return;
      if (!isLookingUp && videoEl.readyState === videoEl.HAVE_ENOUGH_DATA) {
        try {
          const codes = await detector.detect(videoEl);
          if (codes.length > 0 && codes[0].rawValue) {
            isLookingUp = true;
            const ean = codes[0].rawValue;
            if (statusEl) statusEl.textContent = `Erkannt: ${ean} – lade Produkt…`;
            try { if (navigator.vibrate) navigator.vibrate(40); } catch (_) {}
            await lookupBarcodeProduct(ean);
            stopBarcodeCamera();
            return;
          }
        } catch (_) {}
      }
      scannerRafId = requestAnimationFrame(scanLoop);
    };
    scannerRafId = requestAnimationFrame(scanLoop);
  } catch (err) {
    if (statusEl) statusEl.textContent = 'Kamera blockiert – EAN unten eingeben.';
  }
}

function handleManualBarcodeSubmit(e) {
  if (e) e.preventDefault();
  const ean = (document.getElementById('manualBarcodeInput')?.value || '').trim();
  if (!ean) return;
  stopBarcodeCamera();
  const statusEl = document.getElementById('scannerStatus');
  if (statusEl) statusEl.textContent = `Suche EAN ${ean}…`;
  lookupBarcodeProduct(ean);
}

async function lookupBarcodeProduct(ean) {
  const statusEl = document.getElementById('scannerStatus');
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(ean)}.json`);
    const data = await res.json();
    if (data.status !== 1 || !data.product) {
      if (statusEl) statusEl.textContent = `Kein Produkt für EAN ${ean} gefunden.`;
      return;
    }

    const p = data.product;
    const n = p.nutriments || {};
    const kcal = Number(n['energy-kcal_100g'] || n['energy-kcal'] || 0);
    const brand = p.brands ? ` (${p.brands.split(',')[0].trim()})` : '';
    const unitInfo = detectScannedProductUnitInfo(p);

    currentScannedFood = {
      name: (p.product_name || `Produkt ${ean}`) + brand,
      kcal100: Math.round(kcal),
      p100: Math.round((Number(n.proteins_100g) || 0) * 10) / 10,
      c100: Math.round((Number(n.carbohydrates_100g) || 0) * 10) / 10,
      f100: Math.round((Number(n.fat_100g) || 0) * 10) / 10,
      unit: unitInfo.unit,
      beverageKind: unitInfo.beverageKind,
      presets: unitInfo.presets,
      defaultAmount: unitInfo.defaultAmount,
      servingGrams: unitInfo.servingAmount,
      ean: String(ean),
      packGrams: Number(p.product_quantity) || 0
    };

    if (statusEl) statusEl.textContent = `Gefunden: ${currentScannedFood.name}`;
    renderScannedFoodPanel();
  } catch (err) {
    if (statusEl) statusEl.textContent = 'Netzwerkfehler bei der Open Food Facts Abfrage.';
  }
}

function setScannedUnit(unit) {
  if (!currentScannedFood) return;
  const nextUnit = unit === 'ml' ? 'ml' : 'g';
  if (currentScannedFood.unit === nextUnit) return;
  currentScannedFood.unit = nextUnit;
  if (nextUnit === 'ml') {
    currentScannedFood.presets = currentScannedFood.beverageKind === 'beer'
      ? [330, 500, 250, 1000]
      : (currentScannedFood.beverageKind === 'wine' ? [100, 150, 200, 250, 750] : [200, 250, 330, 500, 1000]);
    currentScannedFood.defaultAmount = currentScannedFood.beverageKind === 'beer' ? 500 : 330;
  } else {
    currentScannedFood.presets = [50, 100, 150, 250, 500];
    currentScannedFood.defaultAmount = 100;
  }
  renderScannedFoodPanel();
}

function renderScannedFoodPanel() {
  if (!currentScannedFood) return;
  const panel = document.getElementById('scannedFoodPanel');
  if (panel) panel.classList.remove('hidden');
  document.getElementById('scannerCamWrapper')?.classList.add('hidden');
  document.getElementById('btnRescanBarcode')?.classList.remove('hidden');

  const isMl = currentScannedFood.unit === 'ml';
  const nameEl = document.getElementById('scannedFoodName');
  const baseEl = document.getElementById('scannedFoodBaseMacros');
  if (nameEl) nameEl.textContent = currentScannedFood.name;
  if (baseEl) {
    baseEl.textContent = `Pro 100 ${isMl ? 'ml' : 'g'}: ${currentScannedFood.kcal100} kcal · ${currentScannedFood.p100}g P · ${currentScannedFood.c100}g KH · ${currentScannedFood.f100}g F`;
  }

  const mlBtn = document.getElementById('scanUnitBtnMl');
  const gBtn = document.getElementById('scanUnitBtnG');
  if (mlBtn && gBtn) {
    mlBtn.className = isMl
      ? 'px-2 py-1 rounded-lg text-[11px] font-semibold transition bg-emerald-500 text-zinc-950'
      : 'px-2 py-1 rounded-lg text-[11px] font-semibold transition text-zinc-400 hover:text-white';
    gBtn.className = !isMl
      ? 'px-2 py-1 rounded-lg text-[11px] font-semibold transition bg-emerald-500 text-zinc-950'
      : 'px-2 py-1 rounded-lg text-[11px] font-semibold transition text-zinc-400 hover:text-white';
  }

  const lblEl = document.getElementById('scannedAmountLabel');
  const sufEl = document.getElementById('scannedUnitSuffix');
  if (lblEl) lblEl.textContent = isMl ? 'Menge in Milliliter (ml)' : 'Menge in Gramm (g)';
  if (sufEl) sufEl.textContent = isMl ? 'ml' : 'g';

  // Quick-Portions-Buttons aufbauen (bei Getränken z. B. 0,33 L / 0,5 L)
  const presets = Array.isArray(currentScannedFood.presets) && currentScannedFood.presets.length
    ? currentScannedFood.presets
    : (isMl ? [200, 250, 330, 500, 1000] : [50, 100, 150, 250, 500]);
  const stockDef = typeof invDefaultServing === 'function' ? invDefaultServing(currentScannedFood.name) : null;
  const stockDefOk = stockDef && stockDef.unit === currentScannedFood.unit;
  const defAmt = (stockDefOk ? stockDef.size : 0) || currentScannedFood.defaultAmount || currentScannedFood.servingGrams || (isMl ? 330 : 100);

  let btnsHtml = presets.map(amt => {
    const label = formatScannedAmountLabel(amt, currentScannedFood.unit);
    const activeCls = amt === defAmt
      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-semibold'
      : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200';
    return `<button type="button" onclick="setScannedGrams(${amt})" class="px-3 py-1.5 rounded-xl border text-xs transition ${activeCls}">${label}</button>`;
  }).join('');

  if (currentScannedFood.servingGrams && !presets.includes(currentScannedFood.servingGrams)) {
    const sg = currentScannedFood.servingGrams;
    const sgLabel = formatScannedAmountLabel(sg, currentScannedFood.unit);
    btnsHtml = `<button type="button" onclick="setScannedGrams(${sg})" class="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-xs text-sky-300 font-semibold transition">1 ${isMl ? 'Gebinde' : 'Portion'} (${sgLabel})</button>` + btnsHtml;
  }

  // Artikelstamm: Standardportion und Stückzahl-Schnellwahl (z. B. 1/2/3 Flaschen)
  if (stockDefOk && !presets.includes(stockDef.size)) {
    btnsHtml = `<button type="button" onclick="setScannedGrams(${stockDef.size})" class="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-xs text-sky-300 font-semibold transition">1 ${escapeHtmlAttr(stockDef.label)} (${formatScannedAmountLabel(stockDef.size, currentScannedFood.unit)})</button>` + btnsHtml;
  }
  const stockIt = typeof invFindMatch === 'function' && typeof invEnabled === 'function' && invEnabled() ? invFindMatch(currentScannedFood.name) : null;
  if (typeof invHasUnits === 'function' && invHasUnits(stockIt) && stockIt.unit === currentScannedFood.unit) {
    btnsHtml = [1, 2, 3, 6].map(n => `<button type="button" onclick="setScannedGrams(${n * stockIt.unitSize})" class="px-3 py-1.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/40 text-xs text-violet-300 font-semibold transition">${n} ${escapeHtmlAttr(invUnitLabel(stockIt, n))}</button>`).join('') + btnsHtml;
  }
  const quickBox = document.getElementById('portionQuickButtons');
  if (quickBox) quickBox.innerHTML = btnsHtml;
  const amtInp = document.getElementById('scannedGramsInput');
  if (amtInp) amtInp.value = defAmt;

  // Ziel-Buttons je nach Kontext anzeigen (Rezept vs. Schnelle Snacks vs. Tages-Log)
  const recipeBtn = document.getElementById('btnAddScannedToRecipe');
  const snackBtn = document.getElementById('btnAddScannedToSnack');
  const logBtn = document.getElementById('btnAddScannedToLog');
  const stockBtn = document.getElementById('btnAddScannedToStock');
  const isStockCtx = barcodeScanContext === 'stock';
  if (stockBtn) stockBtn.classList.toggle('hidden', !isStockCtx);
  const isRecipeCtx = barcodeScanContext === 'recipe' && typeof editingRecipe !== 'undefined' && editingRecipe;
  const isSnackCtx = barcodeScanContext === 'snack';
  const isDirectCtx = barcodeScanContext === 'direct';
  document.getElementById('btnAddScannedToDirect')?.classList.toggle('hidden', !isDirectCtx);

  if (recipeBtn) {
    if (isRecipeCtx && !isStockCtx) recipeBtn.classList.remove('hidden');
    else recipeBtn.classList.add('hidden');
  }
  if (snackBtn) {
    if (isSnackCtx) snackBtn.classList.remove('hidden');
    else snackBtn.classList.add('hidden');
  }
  if (logBtn) {
    if (isSnackCtx || isStockCtx || isDirectCtx) logBtn.classList.add('hidden');
    else logBtn.classList.remove('hidden');
  }

  updateScannedPreview();
}

function setScannedGrams(grams) {
  const inp = document.getElementById('scannedGramsInput');
  if (inp) inp.value = grams;
  updateScannedPreview();
}

function stepScannedGrams(dir) {
  const inp = document.getElementById('scannedGramsInput');
  if (!inp) return;
  const isMl = currentScannedFood && currentScannedFood.unit === 'ml';
  const cur = Math.max(1, Number(inp.value) || (isMl ? 330 : 100));
  const step = isMl ? (cur <= 100 ? 25 : 50) : (cur <= 25 ? 5 : 10);
  inp.value = Math.max(1, cur + dir * step);
  updateScannedPreview();
}

function confirmScannedPrimary() {
  if (barcodeScanContext === 'stock') {
    confirmScannedFood('stock');
  } else if (barcodeScanContext === 'snack') {
    confirmScannedFood('snack');
  } else if (barcodeScanContext === 'direct') {
    confirmScannedFood('direct');
  } else if (typeof editingRecipe !== 'undefined' && editingRecipe) {
    confirmScannedFood('recipe');
  } else {
    confirmScannedFood('log');
  }
}

function updateScannedPreview() {
  if (!currentScannedFood) return;
  const isMl = currentScannedFood.unit === 'ml';
  const g = Math.max(1, Number(document.getElementById('scannedGramsInput')?.value) || 0);
  const step = isMl ? (g <= 100 ? 25 : 50) : (g <= 25 ? 5 : 10);
  const downBtn = document.getElementById('scanStepDownBtn');
  const upBtn = document.getElementById('scanStepUpBtn');
  if (downBtn) downBtn.textContent = `−${step}`;
  if (upBtn) upBtn.textContent = `+${step}`;
  const fmtEl = document.getElementById('scannedAmountFormatted');
  if (fmtEl) fmtEl.textContent = isMl ? `= ${formatScannedAmountLabel(g, 'ml')}` : '';
  const factor = g / 100;
  const kcal = Math.round(currentScannedFood.kcal100 * factor);
  const p = Math.round(currentScannedFood.p100 * factor * 10) / 10;
  const c = Math.round(currentScannedFood.c100 * factor * 10) / 10;
  const f = Math.round(currentScannedFood.f100 * factor * 10) / 10;
  const liveEl = document.getElementById('scannedLiveMacros');
  if (liveEl) liveEl.textContent = `${kcal} kcal · P ${p}g · C ${c}g · F ${f}g`;
}

function confirmScannedFood(target) {
  if (!currentScannedFood) return;
  // Exakte Barcode-Nährwerte verfeinern ähnliche Artikel, die bisher nur eine Näherung haben
  if (typeof invRefineNutrition === 'function' && Number(currentScannedFood.kcal100) > 0) {
    invRefineNutrition(currentScannedFood.name, currentScannedFood, 'Barcode');
  }
  const unit = currentScannedFood.unit === 'ml' ? 'ml' : 'g';
  const g = Math.max(1, Number(document.getElementById('scannedGramsInput')?.value) || (unit === 'ml' ? 330 : 100));
  const factor = g / 100;
  const amtLabel = formatScannedAmountLabel(g, unit);

  if (target === 'stock') {
    const scanned = { name: currentScannedFood.name, amount: g, unit, ean: currentScannedFood.ean || '', packGrams: currentScannedFood.packGrams || 0 };
    closeBarcodeModal();
    if (typeof invOpenStockAddForm === 'function') invOpenStockAddForm(scanned);
    return;
  }

  if (target === 'direct') {
    // Direktverzehr: sofort mit exakten Barcode-Nährwerten loggen, Beleg (Bon) wird später verknüpft
    const entry = typeof invLogDirectFromBarcode === 'function'
      ? invLogDirectFromBarcode(currentScannedFood, g, unit, state.selectedDate)
      : null;
    closeBarcodeModal();
    if (entry) {
      render();
      if (typeof showToast === 'function') showToast(`„${currentScannedFood.name}“ (${amtLabel}) geloggt · Bon später nachreichen`);
    } else if (typeof showToast === 'function') {
      showToast('Direktverzehr nicht gespeichert (Inventar-Modul aus?)');
    }
    return;
  }

  if (target === 'snack') {
    const saved = addSnackItem({
      name: currentScannedFood.name,
      grams: g,
      unit,
      kcal100: currentScannedFood.kcal100,
      p100: currentScannedFood.p100,
      c100: currentScannedFood.c100,
      f100: currentScannedFood.f100,
      ean: currentScannedFood.ean
    });
    closeBarcodeModal();
    render();
    if (saved && typeof showToast === 'function') {
      showToast(`🍫 „${saved.name}“ (${amtLabel}) gespeichert — per + in die Bilanz loggen`);
    }
    return;
  }

  if (target === 'recipe' && typeof editingRecipe !== 'undefined' && editingRecipe) {
    editingRecipe.items.push({
      id: 'it_' + Date.now(),
      name: currentScannedFood.name,
      grams: g,
      ...(unit === 'ml' ? { unit: 'ml' } : {}),
      kcal100: currentScannedFood.kcal100,
      p100: currentScannedFood.p100,
      c100: currentScannedFood.c100,
      f100: currentScannedFood.f100
    });
    maybeAutoUpdateRecipeName();
    closeBarcodeModal();
    render();
    return;
  }

  if (!confirmPastDayEdit()) return;
  const log = ensureDayLog(state.selectedDate);
  log.entries.push({
    id: 'ent_' + Date.now(),
    name: `${currentScannedFood.name} (${amtLabel})`,
    kcal: Math.round(currentScannedFood.kcal100 * factor),
    p: Math.round(currentScannedFood.p100 * factor * 10) / 10,
    c: Math.round(currentScannedFood.c100 * factor * 10) / 10,
    f: Math.round(currentScannedFood.f100 * factor * 10) / 10
  });
  invHook(log, [{ name: currentScannedFood.name, grams: g, ...(currentScannedFood.ean ? { ean: currentScannedFood.ean } : {}) }]);
  saveState();
  closeBarcodeModal();
  switchTab('dashboard');
}

// === PERSISTENT STORAGE & BACKUP-ERINNERUNG ===
const BACKUP_REMINDER_DAYS = 14;
const LAST_BACKUP_KEY = 'fuel_and_flow_last_backup';

function getBackupReminderStatus() {
  const raw = localStorage.getItem(LAST_BACKUP_KEY);
  if (!raw) {
    return {
      isDue: true,
      message: 'Noch kein JSON-Backup erstellt – sichere deine Daten regelmäßig.'
    };
  }
  const daysAgo = Math.floor((Date.now() - Number(raw)) / (1000 * 60 * 60 * 24));
  if (daysAgo >= BACKUP_REMINDER_DAYS) {
    return {
      isDue: true,
      message: `Letztes Backup vor ${daysAgo} Tagen – Zeit für eine neue Sicherung.`
    };
  }
  const label = daysAgo === 0 ? 'heute' : daysAgo === 1 ? 'gestern' : `vor ${daysAgo} Tagen`;
  return {
    isDue: false,
    message: `Letztes Backup: ${label} (alle ${BACKUP_REMINDER_DAYS} Tage empfohlen).`
  };
}

function updateBackupReminderBadge() {
  const btns = getBackupButtons();
  if (!btns.length) return;
  const { isDue, message } = getBackupReminderStatus();

  btns.forEach(btn => {
    btn.title = message;
    let dot = btn.querySelector('[data-backup-dot]');
    if (isDue) {
      if (!dot) {
        dot = document.createElement('span');
        dot.setAttribute('data-backup-dot', '1');
        dot.className = 'absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-zinc-950';
        btn.appendChild(dot);
      }
    } else if (dot) {
      dot.remove();
    }
  });
  // Hinweis auch am Profil-Icon zeigen, solange das Backup im Menü versteckt ist (nicht angeheftet)
  const menuDot = document.getElementById('headerMenuDot');
  if (menuDot) menuDot.classList.toggle('hidden', !isDue || getHeaderPins().includes('backup'));
}

// Header-Menü (Profil, Backup, Info, Theme, Sprache) hinter dem Profil-Icon
function closeHeaderMenu() {
  const menu = document.getElementById('headerMenu');
  if (menu) menu.classList.add('hidden');
  const btn = document.getElementById('headerProfileBtn');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function toggleHeaderMenu(event) {
  if (event && event.stopPropagation) event.stopPropagation();
  const menu = document.getElementById('headerMenu');
  if (!menu) return;
  const willOpen = menu.classList.contains('hidden');
  menu.classList.toggle('hidden', !willOpen);
  const btn = document.getElementById('headerProfileBtn');
  if (btn) btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
}

document.addEventListener('click', (e) => {
  const menu = document.getElementById('headerMenu');
  if (menu && !menu.classList.contains('hidden') && !menu.contains(e.target)) closeHeaderMenu();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeHeaderMenu();
});

// ---------- HEADER ANPASSEN (Zahnrad): Menüpunkte direkt als Icon im Header anheften ----------
// Standardmäßig auf allen Geräten gleich (über state.headerPins im Sync); optional nur für dieses Gerät.
const HEADER_PINS_STORAGE_KEY = 'fuel_and_flow_header_pins_v1';
const HEADER_PINS_MODE_KEY = 'fuel_and_flow_header_pins_mode_v1';
const HEADER_PIN_ITEMS = [
  { id: 'backup', label: 'Backup & Sync', hint: 'Mit Sync-Status-Punkt', icon: 'cloud', action: 'openBackupModal()' },
  { id: 'info', label: 'Wie sichere ich meine Daten?', hint: 'Hilfe zu Sync-Key & Backup', icon: 'info', action: 'openSyncInfoModal()' },
  { id: 'theme', label: 'Hell / Dunkel', hint: 'Design umschalten', icon: 'theme', action: 'toggleAppTheme()' },
  { id: 'lang', label: 'Sprache / Idioma', hint: 'Deutsch ⇄ Español', icon: 'lang', action: 'toggleAppLanguage()' }
];

function isHeaderPinsDeviceOnly() {
  try { return localStorage.getItem(HEADER_PINS_MODE_KEY) === 'device'; } catch (e) { return false; }
}

function readLocalHeaderPins() {
  try {
    const raw = JSON.parse(localStorage.getItem(HEADER_PINS_STORAGE_KEY) || '[]');
    if (Array.isArray(raw)) return raw;
  } catch (e) {}
  return [];
}

function getHeaderPins() {
  let raw;
  if (isHeaderPinsDeviceOnly()) raw = readLocalHeaderPins();
  else raw = Array.isArray(state.headerPins) ? state.headerPins : readLocalHeaderPins();
  return HEADER_PIN_ITEMS.map(i => i.id).filter(id => raw.includes(id));
}

function setHeaderPins(ids) {
  if (isHeaderPinsDeviceOnly()) {
    try { localStorage.setItem(HEADER_PINS_STORAGE_KEY, JSON.stringify(ids)); } catch (e) {}
  } else {
    state.headerPins = ids;
    saveState();
  }
}

// Zwischen "auf allen Geräten gleich" und "nur dieses Gerät" wechseln; die aktuelle Auswahl wird mitgenommen
function setHeaderPinsShared(shared) {
  const cur = getHeaderPins();
  try {
    if (shared) localStorage.removeItem(HEADER_PINS_MODE_KEY);
    else localStorage.setItem(HEADER_PINS_MODE_KEY, 'device');
  } catch (e) {}
  setHeaderPins(cur);
  renderHeaderPins();
  openHeaderCustomizeModal();
}

// Nach einem Sync von einem anderen Gerät: Header neu zeichnen, falls sich die Auswahl geändert hat
let headerPinsRenderedSig = null;
function syncHeaderPinsIfChanged() {
  const sig = getHeaderPins().join(',');
  if (sig !== headerPinsRenderedSig) renderHeaderPins();
}

function renderHeaderPins() {
  if (typeof document === 'undefined') return;
  const pins = getHeaderPins();
  headerPinsRenderedSig = pins.join(',');
  const wrap = document.getElementById('headerPinned');
  if (wrap) {
    const btnCls = 'relative w-8 h-8 shrink-0 flex items-center justify-center rounded-xl bg-card hover:bg-cardHover border border-border text-zinc-300 hover:text-white transition';
    wrap.innerHTML = HEADER_PIN_ITEMS.filter(i => pins.includes(i.id)).map(i => {
      const inner = i.icon === 'theme'
        ? '<span class="js-theme-icon"></span>'
        : i.icon === 'lang'
          ? '<span class="js-lang-code text-[11px] font-bold leading-none"></span>'
          : uiIcon(i.icon, 'w-4 h-4');
      const id = i.id === 'backup' ? ' id="headerBackupPinBtn"' : '';
      return `<button type="button"${id} onclick="${i.action}" title="${escapeHtmlAttr(i.label)}" aria-label="${escapeHtmlAttr(i.label)}" class="${btnCls}">${inner}</button>`;
    }).join('');
  }
  // Angeheftete Punkte verschwinden aus dem Profilmenü
  HEADER_PIN_ITEMS.forEach(i => {
    const row = document.querySelector(`#headerMenu [data-hmenu="${i.id}"]`);
    if (row) row.classList.toggle('hidden', pins.includes(i.id));
  });
  applyAppTheme();
  if (typeof syncStaticShellLanguage === 'function') syncStaticShellLanguage();
  if (lastHeaderSyncMode) updateHeaderSyncDot(lastHeaderSyncMode);
  updateBackupReminderBadge();
}

function toggleHeaderPin(id) {
  const pins = getHeaderPins();
  const next = pins.includes(id) ? pins.filter(p => p !== id) : [...pins, id];
  setHeaderPins(next);
  renderHeaderPins();
}

function resetHeaderPins() {
  setHeaderPins([]);
  renderHeaderPins();
  openHeaderCustomizeModal();
}

function openHeaderCustomizeModal() {
  closeHeaderMenu();
  const pins = getHeaderPins();
  const shared = !isHeaderPinsDeviceOnly();
  const rows = HEADER_PIN_ITEMS.map(i => {
    const on = pins.includes(i.id);
    return `
      <label class="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-zinc-900/75 border border-border cursor-pointer">
        <span class="min-w-0">
          <span class="block text-sm text-zinc-100">${i.label}</span>
          <span class="block text-[10px] text-zinc-500">${i.hint}</span>
        </span>
        <input type="checkbox" ${on ? 'checked' : ''} onchange="toggleHeaderPin('${i.id}')" class="w-5 h-5 shrink-0 accent-emerald-500" />
      </label>`;
  }).join('');
  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Header anpassen</h3>
          <p class="text-[11px] text-zinc-400 mt-0.5">Wähle, welche Punkte aus dem Profilmenü als Icon direkt im Header erscheinen.</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="space-y-1.5">${rows}</div>
      <label class="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-border cursor-pointer">
        <span class="min-w-0">
          <span class="block text-sm text-zinc-100">Auf allen Geräten gleich</span>
          <span class="block text-[10px] text-zinc-500">${shared ? 'Wird über deinen Sync-Key abgeglichen.' : 'Nur dieses Gerät – beim Einschalten gilt diese Auswahl überall.'}</span>
        </span>
        <input type="checkbox" ${shared ? 'checked' : ''} onchange="setHeaderPinsShared(this.checked)" class="w-5 h-5 shrink-0 accent-emerald-500" />
      </label>
      <div class="flex items-center justify-between gap-2">
        <button type="button" onclick="resetHeaderPins()" class="text-[11px] text-zinc-400 hover:text-white transition">Zurücksetzen</button>
        <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">Fertig</button>
      </div>
    </div>
  `);
}

// ---------- TABS & HEUTE-KACHELN ANPASSEN ----------
function getNavConfig() {
  return normalizeNavConfig(state.navConfig) || normalizeNavConfig({});
}

function saveNavConfig(cfg) {
  state.navConfig = normalizeNavConfig(cfg);
  saveState();
}

function isTabEnabled(id) {
  return !getNavConfig().hidden.includes(id);
}

function isTileEnabled(id) {
  return getNavConfig().tiles[id] !== false;
}

// Sichtbare Tabs in der gewählten Reihenfolge
function getVisibleTabs() {
  const cfg = getNavConfig();
  return cfg.order.filter(id => !cfg.hidden.includes(id) && (id !== 'inventory' || (typeof invEnabled === 'function' && invEnabled())));
}

function renderBottomNav() {
  const grid = document.getElementById('bottomNavGrid');
  if (!grid) return;
  const tabs = getVisibleTabs();
  grid.style.gridTemplateColumns = `repeat(${Math.max(1, tabs.length)}, minmax(0, 1fr))`;
  grid.innerHTML = tabs.map(id => {
    const def = NAV_TAB_DEFS[id];
    const active = id === currentTab;
    const handler = id === 'dashboard' ? 'openDashboardHome()' : `switchTab('${id}')`;
    return `<button type="button" onclick="${handler}" data-tab="${id}" class="nav-btn flex flex-col items-center py-1.5 rounded-xl text-xs font-medium transition ${
      active ? 'bg-emerald-500/15 text-emerald-400' : 'text-zinc-400 hover:text-zinc-200'
    }"${active ? ' aria-current="page"' : ''}>
      <svg class="w-5 h-5 mb-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${def.icon}</svg>
      <span>${def.label}</span>
    </button>`;
  }).join('');
}

// Heute-Tab (auch per Logo/Nav-Klick): immer zurück zur Kachel-Übersicht
function openDashboardHome() {
  dashboardSection = 'overview';
  switchTab('dashboard');
}

// Kachel antippen: Detailansicht innerhalb des Heute-Tabs öffnen (optional zu einem Abschnitt scrollen)
function openDashboardSection(sec, anchorId) {
  dashboardSection = sec;
  render();
  if (anchorId) {
    setTimeout(() => { if (typeof scrollToFioriAnchor === 'function') scrollToFioriAnchor(anchorId); }, 60);
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function moveNavTab(id, dir) {
  const cfg = getNavConfig();
  const i = cfg.order.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= cfg.order.length) return;
  [cfg.order[i], cfg.order[j]] = [cfg.order[j], cfg.order[i]];
  saveNavConfig(cfg);
  render();
  openNavSettingsModal();
}

function toggleNavTab(id) {
  if (id === 'dashboard') return;
  const cfg = getNavConfig();
  cfg.hidden = cfg.hidden.includes(id) ? cfg.hidden.filter(x => x !== id) : [...cfg.hidden, id];
  saveNavConfig(cfg);
  // Wird der gerade offene Tab ausgeblendet, zurück zur Übersicht
  if (cfg.hidden.includes(id) && currentTab === id) {
    dashboardSection = 'overview';
    switchTab('dashboard');
  } else {
    render();
  }
  openNavSettingsModal();
}

function toggleNavTile(id) {
  const cfg = getNavConfig();
  cfg.tiles[id] = !(cfg.tiles[id] !== false);
  saveNavConfig(cfg);
  render();
  openNavSettingsModal();
}

function resetNavConfig() {
  delete state.navConfig;
  saveState();
  render();
  openNavSettingsModal();
}

function openNavSettingsModal() {
  closeHeaderMenu();
  const cfg = getNavConfig();
  const tileDefs = [
    { id: 'calories', label: 'Kalorien & Makros', hint: 'Tagesbilanz mit Fortschritt' },
    { id: 'water', label: 'Wasser', hint: 'Trinkmenge mit +250-ml-Schnellbutton' },
    { id: 'body', label: 'Gewicht & Körperwerte', hint: 'Aktuelles Gewicht und Trend' }
  ];
  const tabRows = cfg.order.filter(id => id !== 'inventory' || (typeof invEnabled === 'function' && invEnabled())).map((id, idx) => {
    const def = NAV_TAB_DEFS[id];
    const fixed = id === 'dashboard';
    const on = !cfg.hidden.includes(id);
    const arrowCls = 'w-8 h-8 flex items-center justify-center rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs disabled:opacity-30 disabled:hover:bg-zinc-800 transition';
    return `
      <div class="flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-900/75 border border-border">
        <svg class="w-5 h-5 shrink-0 ${on ? 'text-emerald-400' : 'text-zinc-500'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${def.icon}</svg>
        <span class="min-w-0 flex-1">
          <span class="block text-sm ${on ? 'text-zinc-100' : 'text-zinc-500'}">${def.label}</span>
          ${fixed ? '<span class="block text-[10px] text-zinc-500">Startseite – immer sichtbar</span>' : ''}
        </span>
        <button type="button" onclick="moveNavTab('${id}', -1)" ${idx === 0 ? 'disabled' : ''} aria-label="Nach oben" class="${arrowCls}">▲</button>
        <button type="button" onclick="moveNavTab('${id}', 1)" ${idx === cfg.order.length - 1 ? 'disabled' : ''} aria-label="Nach unten" class="${arrowCls}">▼</button>
        <input type="checkbox" ${on ? 'checked' : ''} ${fixed ? 'disabled' : ''} onchange="toggleNavTab('${id}')" aria-label="${def.label} anzeigen" class="w-5 h-5 shrink-0 accent-emerald-500" />
      </div>`;
  }).join('');
  const tileRows = tileDefs.map(t => `
      <label class="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-zinc-900/75 border border-border cursor-pointer">
        <span class="min-w-0">
          <span class="block text-sm text-zinc-100">${t.label}</span>
          <span class="block text-[10px] text-zinc-500">${t.hint}</span>
        </span>
        <input type="checkbox" ${cfg.tiles[t.id] !== false ? 'checked' : ''} onchange="toggleNavTile('${t.id}')" class="w-5 h-5 shrink-0 accent-emerald-500" />
      </label>`).join('');
  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Tabs &amp; Heute anpassen</h3>
          <p class="text-[11px] text-zinc-400 mt-0.5">Blende Tabs aus und lege ihre Reihenfolge fest. Der Heute-Tab zeigt nur Kacheln für aktive Tabs und Tracker.</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="space-y-1.5">
        <div class="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">Tabs</div>
        ${tabRows}
      </div>
      <div class="space-y-1.5">
        <div class="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">Tracker auf Heute</div>
        ${tileRows}
      </div>
      <div class="flex items-center justify-between gap-2">
        <button type="button" onclick="resetNavConfig()" class="text-[11px] text-zinc-400 hover:text-white transition">Zurücksetzen</button>
        <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition">Fertig</button>
      </div>
    </div>
  `);
}

async function initStorageProtection() {
  if (navigator.storage && navigator.storage.persist) {
    try {
      await navigator.storage.persist();
    } catch (_) {}
  }
  updateBackupReminderBadge();
}

document.addEventListener('DOMContentLoaded', initStorageProtection);
document.addEventListener('DOMContentLoaded', updateSyncWarnBanner);

// === EXCEL-KOMPATIBLER CSV-EXPORT ===
function exportCsvExcel() {
  const daysMap = state.days || state.logs || {};
  const fitDaysMap = state.fitDays || state.weights || {};
  const allDates = Array.from(new Set([
    ...Object.keys(daysMap),
    ...Object.keys(fitDaysMap)
  ])).sort();

  const fmtNum = (val) => {
    if (val === null || val === undefined || val === '' || Number.isNaN(Number(val))) return '';
    return String(Number(val)).replace('.', ',');
  };

  const escCsv = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const mapTrafficLight = (v) => {
    if (!v) return '';
    const s = String(v).toLowerCase();
    if (s === 'green' || s === 'gruen' || s === 'grün' || s === 'none' || s === '0') return 'Grün';
    if (s === 'yellow' || s === 'gelb' || s === '1') return 'Gelb';
    if (s === 'red' || s === 'rot' || s === '2') return 'Rot';
    return String(v);
  };

  const headers = [
    'Datum',
    'Kalorien (kcal)',
    'Protein (g)',
    'Kohlenhydrate (g)',
    'Fett (g)',
    'Gewicht (kg)',
    'Bio-Alter',
    'Alkohol',
    'Zigaretten',
    'Vape',
    'Habits / Check-ins',
    'Mahlzeiten (Anzahl)',
    'Mahlzeiten (Details)'
  ];

  const rows = [headers.map(escCsv).join(';')];

  allDates.forEach((dateKey) => {
    const day = daysMap[dateKey] || {};
    const fit = fitDaysMap[dateKey] || {};
    const entries = Array.isArray(day.entries) ? day.entries : [];

    const totals = entries.reduce((acc, item) => {
      acc.kcal += Number(item.kcal) || 0;
      acc.p += Number(item.p) || 0;
      acc.c += Number(item.c) || 0;
      acc.f += Number(item.f) || 0;
      return acc;
    }, { kcal: 0, p: 0, c: 0, f: 0 });

    const weight = day.weight ?? fit.weight ?? '';
    const bioAge = day.bioAge ?? fit.bioAge ?? '';

    const bh = day.badHabits || day.vices || {};
    const alcohol = mapTrafficLight(bh.alcohol ?? day.alcohol);
    const cigarettes = mapTrafficLight(bh.cigarettes ?? bh.cigs ?? day.cigarettes);
    const vape = mapTrafficLight(bh.vape ?? day.vape);

    let habitsText = '';
    if (Array.isArray(day.habits)) {
      habitsText = day.habits.join(', ');
    } else if (day.habits && typeof day.habits === 'object') {
      habitsText = Object.entries(day.habits)
        .filter(([, done]) => Boolean(done))
        .map(([k]) => k)
        .join(', ');
    }

    const mealDetails = entries
      .map(e => `${e.name || 'Eintrag'} (${Math.round(Number(e.kcal) || 0)} kcal)`)
      .join(' | ');

    const row = [
      escCsv(dateKey),
      fmtNum(entries.length ? Math.round(totals.kcal) : ''),
      fmtNum(entries.length ? Math.round(totals.p * 10) / 10 : ''),
      fmtNum(entries.length ? Math.round(totals.c * 10) / 10 : ''),
      fmtNum(entries.length ? Math.round(totals.f * 10) / 10 : ''),
      fmtNum(weight),
      fmtNum(bioAge),
      escCsv(alcohol),
      escCsv(cigarettes),
      escCsv(vape),
      escCsv(habitsText),
      entries.length ? String(entries.length) : '0',
      escCsv(mealDetails)
    ];

    rows.push(row.join(';'));
  });

  const csvContent = '\uFEFF' + rows.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const todayStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `fuel-and-flow-export-${todayStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const GEMINI_KEY_STORAGE = 'fuel_and_flow_gemini_key';

function hasSavedGeminiKey() {
  try { return Boolean((localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim()); } catch (e) { return false; }
}

function renderGeminiKeyGuideTrigger(label) {
  const saved = hasSavedGeminiKey();
  const txt = label || (saved ? 'Gemini Key · Info' : 'Wie bekomme ich einen kostenlosen Gemini Key?');
  return `
    <button type="button" onclick="openGeminiKeyHelpModal()"
      class="inline-flex items-center gap-1 text-[11px] font-medium ${saved ? 'text-zinc-400 hover:text-zinc-200' : 'text-sky-400 hover:text-sky-300'} transition">
      <span class="w-4 h-4 rounded-full border ${saved ? 'border-zinc-700 text-zinc-400' : 'border-sky-500/45 bg-sky-500/15 text-sky-300'} inline-flex items-center justify-center text-[10px] font-bold leading-none shrink-0">i</span>
      <span class="underline decoration-dotted underline-offset-2">${txt}</span>
    </button>
  `;
}

function closeGeminiKeyHelpModal() {
  const el = document.getElementById('geminiKeyHelpOverlay');
  if (el) el.remove();
}

function saveGeminiKeyFromHelpModal(event) {
  if (event) event.preventDefault();
  const inp = document.getElementById('geminiHelpKeyInput');
  const val = String(inp?.value || '').trim();
  if (!val) {
    if (typeof showToast === 'function') showToast('Bitte zuerst deinen Gemini API-Key einfügen.');
    return;
  }
  try { localStorage.setItem(GEMINI_KEY_STORAGE, val); } catch (e) {}
  // Synchronisiere eventuell geöffnete Key-Felder in darunterliegenden KI-Modals
  ['aiApiKeyInput', 'vqlGeminiKeyInput', 'voiceGeminiKeyInput', 'recipeAiKeyInput'].forEach(id => {
    const f = document.getElementById(id);
    if (f) f.value = val;
  });
  const detailsIds = ['aiKeyDetails', 'vqlKeyDetails', 'voiceKeyDetails'];
  detailsIds.forEach(id => {
    const d = document.getElementById(id);
    if (d) d.open = false;
  });
  closeGeminiKeyHelpModal();
  if (typeof showToast === 'function') showToast('✓ Gemini API-Key lokal gespeichert — gilt für alle KI-Funktionen');
}

function openGeminiKeyHelpModal() {
  closeGeminiKeyHelpModal();
  const saved = (() => { try { return (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim(); } catch (e) { return ''; } })();
  const overlay = document.createElement('div');
  overlay.id = 'geminiKeyHelpOverlay';
  overlay.className = 'fixed inset-0 z-[10050] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4';
  overlay.innerHTML = `
    <div class="w-full sm:max-w-md bg-card border border-border rounded-t-3xl sm:rounded-3xl p-5 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">So bekommst du deinen Gemini API-Key</h3>
          <p class="text-[11px] text-zinc-400 mt-0.5">Kostenlos in ca. 1 Minute · Einmalig einrichten</p>
        </div>
        <button type="button" onclick="closeGeminiKeyHelpModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <div class="rounded-2xl bg-sky-500/10 border border-sky-500/30 px-3.5 py-2.5 text-[11px] text-zinc-300 leading-relaxed">
        <strong class="text-sky-300">Warum ein eigener Key?</strong> Ember läuft komplett ohne Abo und ohne zentralen KI-Server direkt auf deinem Gerät. Dein persönlicher Google-Gemini-Key bleibt <strong>ausschließlich lokal in deinem Browser</strong> gespeichert.
      </div>

      <ol class="space-y-2.5 text-xs text-zinc-200">
        <li class="flex gap-2.5 items-start">
          <span class="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">1</span>
          <div>
            Öffne <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" class="text-emerald-400 hover:text-emerald-300 underline font-semibold">Google AI Studio (aistudio.google.com/apikey)</a> und melde dich mit deinem Google-Konto an.
          </div>
        </li>
        <li class="flex gap-2.5 items-start">
          <span class="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">2</span>
          <div>Tippe dort auf <strong>„API-Schlüssel erstellen“</strong> (<em>Create API key</em>). Für die private Nutzung reicht der kostenlose Tarif.</div>
        </li>
        <li class="flex gap-2.5 items-start">
          <span class="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">3</span>
          <div>Kopiere den Schlüssel (beginnt mit <code class="px-1.5 py-0.5 rounded bg-zinc-900 text-emerald-300 text-[11px]">AIzaSy…</code>).</div>
        </li>
        <li class="flex gap-2.5 items-start">
          <span class="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">4</span>
          <div>Unten einfügen und speichern — danach funktionieren <strong>Foto-Scan, Sprach-Log, Rezept-KI, Essensplan &amp; Trainings-Diktat</strong> automatisch.</div>
        </li>
      </ol>

      <form onsubmit="saveGeminiKeyFromHelpModal(event)" class="rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2">
        <label for="geminiHelpKeyInput" class="text-[11px] font-medium text-zinc-300 block">
          ${saved ? 'Gespeicherter Gemini API-Key (ändern)' : 'Gemini API-Key direkt hier speichern'}
        </label>
        <div class="flex gap-1.5">
          <input id="geminiHelpKeyInput" type="password" name="ff_gemini_help_token" autocomplete="new-password" data-lpignore="true" data-1p-ignore="true"
            value="${escapeHtmlAttr(saved)}" placeholder="AIzaSy…"
            class="flex-1 min-w-0 px-3 py-2 rounded-xl bg-zinc-950 border border-border text-xs text-white focus:outline-none focus:border-emerald-500" />
          <button type="submit" class="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold shrink-0 transition">
            Speichern
          </button>
        </div>
      </form>

      <div class="flex gap-2">
        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer"
          class="flex-1 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-sky-300 font-semibold text-xs text-center transition">
          Google AI Studio öffnen ↗
        </a>
        <button type="button" onclick="closeGeminiKeyHelpModal()"
          class="px-4 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-xs transition">
          Schließen
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}
const GEMINI_MODELS_TO_TRY = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest', 'gemini-2.5-flash'];
const GEMINI_FETCH_TIMEOUT_MS = 25000;

// ---------- Gemini-Kontingent: Hinweis bei erreichtem Limit ----------
// Ein globaler fetch-Hook merkt sich 429-Antworten der Gemini-API (Erfolg setzt zurück).
// Erst wenn eine Modell-Kette komplett scheitert, rufen die Aufrufer geminiFlushQuotaNotice() auf.
let geminiQuotaPending = null;
let geminiQuotaLastShownAt = 0;

function geminiClassifyQuotaError(errData) {
  let raw = '';
  try { raw = JSON.stringify(errData || {}); } catch (e) {}
  const daily = /PerDay|per_day|daily/i.test(raw);
  const minute = /PerMinute|per_minute/i.test(raw);
  let retrySec = 0;
  const m = raw.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/) || raw.match(/retry in (\d+(?:\.\d+)?)s/i);
  if (m) retrySec = Math.ceil(Number(m[1]));
  return { daily, minute, retrySec };
}

(function installGeminiQuotaWatcher() {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function' || window.__geminiQuotaWatcher) return;
  window.__geminiQuotaWatcher = true;
  const origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : ((input && input.url) || '');
    const p = origFetch(input, init);
    if (!url.startsWith('https://generativelanguage.googleapis.com/')) return p;
    return p.then(res => {
      try {
        if (res.ok) {
          geminiQuotaPending = null;
        } else if (res.status === 429) {
          geminiQuotaPending = { at: Date.now(), daily: false, minute: false, retrySec: 0 };
          res.clone().json().then(d => {
            if (geminiQuotaPending) Object.assign(geminiQuotaPending, geminiClassifyQuotaError(d));
          }).catch(() => {});
        }
      } catch (e) {}
      return res;
    });
  };
})();

function closeGeminiQuotaModal() {
  const el = document.getElementById('geminiQuotaOverlay');
  if (el) el.remove();
}

function geminiFlushQuotaNotice() {
  const q = geminiQuotaPending;
  geminiQuotaPending = null;
  if (!q || Date.now() - q.at > 90000) return;
  // Kurz warten, damit die Klassifizierung (Klon des Response-Bodys) sicher durch ist
  setTimeout(() => {
    const es = appLang === 'es';
    // Nur das Minutenlimit erreicht: kurze Wartezeit reicht, kein Tarifwechsel nötig
    if (q.minute && !q.daily) {
      const s = q.retrySec ? ` (~${q.retrySec} s)` : '';
      showToast(es ? `Límite por minuto de Gemini alcanzado${s}. Espera un momento.` : `Gemini-Minutenlimit erreicht${s}. Bitte kurz warten.`);
      return;
    }
    if (Date.now() - geminiQuotaLastShownAt < 5 * 60000) return;
    geminiQuotaLastShownAt = Date.now();
    openGeminiQuotaModal(q);
  }, 150);
}

function openGeminiQuotaModal(q) {
  closeGeminiQuotaModal();
  const es = appLang === 'es';
  const num = n => `<span class="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">${n}</span>`;
  const link = (href, label) => `<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-emerald-400 hover:text-emerald-300 underline font-semibold">${label}</a>`;
  const T = es ? {
    title: 'Cuota de Gemini agotada',
    sub: q && q.daily ? 'Se alcanzó el límite diario gratuito de tu clave API.' : 'Se alcanzó el límite de tu clave API.',
    wait: '<strong class="text-amber-300">Opción 1 – esperar:</strong> el límite gratuito se restablece cada día (a medianoche, hora del Pacífico, aprox. 9:00 en España). Después, las funciones de IA funcionan de nuevo.',
    paid: '<strong class="text-emerald-300">Opción 2 – nivel de pago (Paid Tier):</strong> para seguir usando la IA ahora mismo, activa la facturación de tu proyecto:',
    s1: `Abre ${link('https://aistudio.google.com/apikey', 'Google AI Studio (aistudio.google.com/apikey)')} con la misma cuenta de Google de tu clave.`,
    s2: 'Junto a tu clave / proyecto pulsa <strong>«Configurar facturación»</strong> (<em>Set up billing</em>) o <strong>«Actualizar»</strong> (<em>Upgrade</em>).',
    s3: `Crea o vincula una cuenta de facturación de Google Cloud e indica un método de pago (${link('https://console.cloud.google.com/billing', 'console.cloud.google.com/billing')}).`,
    s4: 'Tras unos minutos el proyecto pasa a <strong>Tier 1</strong>. <strong>La misma clave sigue funcionando</strong>: no tienes que cambiar nada en la app.',
    note: 'Se factura por uso (tokens). Con un uso normal de esta app suelen ser unos céntimos al mes. Puedes fijar una alerta de presupuesto en Google Cloud. Tu suscripción Gemini (Google AI Pro) es independiente y no cuenta para esta cuota. Los nombres de los menús pueden cambiar.',
    open: 'Abrir AI Studio ↗', usage: 'Ver uso y límites ↗', close: 'Cerrar'
  } : {
    title: 'Gemini-Kontingent aufgebraucht',
    sub: q && q.daily ? 'Das kostenlose Tageslimit deines API-Keys ist erreicht.' : 'Das Limit deines API-Keys ist erreicht.',
    wait: '<strong class="text-amber-300">Option 1 – warten:</strong> Das kostenlose Limit setzt sich täglich zurück (um Mitternacht Pacific Time, bei uns ca. 9 Uhr). Danach laufen die KI-Funktionen wieder.',
    paid: '<strong class="text-emerald-300">Option 2 – Paid Tier:</strong> Wenn du die KI jetzt weiter nutzen willst, aktiviere die Abrechnung für dein Projekt:',
    s1: `Öffne ${link('https://aistudio.google.com/apikey', 'Google AI Studio (aistudio.google.com/apikey)')} mit demselben Google-Konto wie dein Key.`,
    s2: 'Tippe bei deinem Key bzw. Projekt auf <strong>„Abrechnung einrichten“</strong> (<em>Set up billing</em>) oder <strong>„Upgrade“</strong>.',
    s3: `Lege ein Google-Cloud-Rechnungskonto an oder verknüpfe eins und hinterlege eine Zahlungsmethode (${link('https://console.cloud.google.com/billing', 'console.cloud.google.com/billing')}).`,
    s4: 'Nach wenigen Minuten wechselt das Projekt auf <strong>Tier 1</strong>. <strong>Derselbe Key funktioniert weiter</strong> – in der App musst du nichts ändern.',
    note: 'Abgerechnet wird nach Verbrauch (Tokens). Bei normaler Nutzung dieser App sind das voraussichtlich nur Cent-Beträge pro Monat. In Google Cloud kannst du zusätzlich einen Budget-Alarm setzen. Dein Gemini-Abo (Google AI Pro) ist davon unabhängig und zählt nicht auf dieses Kontingent. Die Menübezeichnungen können sich bei Google ändern.',
    open: 'Google AI Studio öffnen ↗', usage: 'Nutzung & Limits ansehen ↗', close: 'Schließen'
  };
  const overlay = document.createElement('div');
  overlay.id = 'geminiQuotaOverlay';
  overlay.className = 'fixed inset-0 z-[10060] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4';
  overlay.innerHTML = `
    <div class="w-full sm:max-w-md bg-card border border-border rounded-t-3xl sm:rounded-3xl p-5 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">⚠️ ${T.title}</h3>
          <p class="text-[11px] text-zinc-400 mt-0.5">${T.sub}</p>
        </div>
        <button type="button" onclick="closeGeminiQuotaModal()" aria-label="${T.close}" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="rounded-2xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2.5 text-[11px] text-zinc-300 leading-relaxed">${T.wait}</div>
      <div class="text-[11px] text-zinc-300 leading-relaxed">${T.paid}</div>
      <ol class="space-y-2.5 text-xs text-zinc-200">
        <li class="flex gap-2.5 items-start">${num(1)}<div>${T.s1}</div></li>
        <li class="flex gap-2.5 items-start">${num(2)}<div>${T.s2}</div></li>
        <li class="flex gap-2.5 items-start">${num(3)}<div>${T.s3}</div></li>
        <li class="flex gap-2.5 items-start">${num(4)}<div>${T.s4}</div></li>
      </ol>
      <p class="text-[11px] text-zinc-500 leading-relaxed">${T.note}</p>
      <div class="flex flex-wrap gap-2">
        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer"
          class="flex-1 min-w-[10rem] py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs text-center transition">${T.open}</a>
        <a href="https://aistudio.google.com/usage" target="_blank" rel="noopener noreferrer"
          class="flex-1 min-w-[10rem] py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-sky-300 font-semibold text-xs text-center transition">${T.usage}</a>
        <button type="button" onclick="closeGeminiQuotaModal()"
          class="px-4 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-xs transition">${T.close}</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}
let aiParsedMeal = null;
let aiSelectedImageBase64 = null;
let aiSelectedImageMime = 'image/jpeg';
let aiSelectedImageDataUrl = null;
let aiImagePrepPromise = null;
let aiImagePrepSeq = 0;
let aiAnalyzeAbortController = null;
let aiAnalyzeTimerInterval = null;
let aiAnalyzeRunId = 0;
let aiAnalyzeUserCancelled = false;

function extractGeminiJsonText(result) {
  const parts = result?.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts) && parts.length) {
    const nonThoughtText = parts
      .filter(p => !p.thought && typeof p.text === 'string' && p.text.trim())
      .map(p => p.text)
      .join('\n')
      .trim();
    const fallbackText = parts
      .filter(p => typeof p.text === 'string' && p.text.trim())
      .map(p => p.text)
      .join('\n')
      .trim();
    const raw = nonThoughtText || fallbackText;
    if (raw) {
      return raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    }
  }
  const blockReason = result?.promptFeedback?.blockReason;
  if (blockReason) {
    throw new Error(`Anfrage von Gemini blockiert (${blockReason}).`);
  }
  const finishReason = result?.candidates?.[0]?.finishReason;
  if (finishReason && finishReason !== 'STOP') {
    throw new Error(`Unvollständige Antwort von Gemini (${finishReason}).`);
  }
  throw new Error('Gemini hat eine leere Antwort zurückgegeben.');
}

function cancelAiMealAnalysis(silent = false) {
  aiAnalyzeUserCancelled = true;
  if (aiAnalyzeTimerInterval) {
    clearInterval(aiAnalyzeTimerInterval);
    aiAnalyzeTimerInterval = null;
  }
  if (aiAnalyzeAbortController) {
    try { aiAnalyzeAbortController.abort(); } catch (e) {}
    aiAnalyzeAbortController = null;
  }
  const btn = document.getElementById('aiAnalyzeBtn');
  if (btn) {
    btn.disabled = false;
    btn.textContent = '✨ Jetzt analysieren';
  }
  if (!silent) {
    const preview = document.getElementById('aiMealPreview');
    if (preview) {
      preview.innerHTML = '<div style="color:#a1a1aa;font-size:0.83rem;">Analyse abgebrochen.</div>';
    }
  }
}

let aiAutoAnalyzeAfterPhoto = false;

function openAiMealModal(source) {
  let modal = document.getElementById('aiMealModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'aiMealModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.78);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
    modal.innerHTML = `
      <div style="background:#18181b;color:#f4f4f5;border:1px solid #27272a;border-radius:16px;max-width:480px;width:100%;max-height:92vh;overflow-y:auto;padding:20px;box-shadow:0 20px 40px rgba(0,0,0,0.6);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 style="margin:0;font-size:1.1rem;">✨ KI-Mahlzeit scannen</h3>
          <button type="button" onclick="closeAiMealModal()" style="background:none;border:none;color:#a1a1aa;font-size:1.3rem;cursor:pointer;">✕</button>
        </div>

        <details id="aiKeyDetails" style="margin-bottom:12px;background:#09090b;border:1px solid #27272a;border-radius:10px;padding:8px 12px;">
          <summary style="cursor:pointer;font-size:0.8rem;color:#a1a1aa;">🔑 Gemini API Key konfigurieren</summary>
          <div style="display:flex;gap:6px;margin-top:8px;">
            <input type="password" id="aiApiKeyInput" name="ff_gemini_token" autocomplete="new-password" data-lpignore="true" data-1p-ignore="true" placeholder="AIzaSy..."
              style="flex:1;background:#18181b;color:#fff;border:1px solid #3f3f46;border-radius:6px;padding:6px 8px;font-size:0.8rem;">
            <button type="button" onclick="saveGeminiApiKey()" style="background:#27272a;color:#fff;border:1px solid #3f3f46;border-radius:6px;padding:6px 10px;font-size:0.8rem;cursor:pointer;">
              Speichern
            </button>
          </div>
          <div style="margin-top:8px;">
            <button type="button" onclick="openGeminiKeyHelpModal()" style="background:none;border:none;padding:0;color:#38bdf8;font-size:0.74rem;cursor:pointer;text-decoration:underline;">
              ℹ️ Wie bekomme ich einen kostenlosen Gemini API-Key? (Anleitung)
            </button>
          </div>
        </details>

        <div style="display:flex;gap:8px;margin-bottom:10px;">
          <label style="flex:1;display:flex;align-items:center;justify-content:center;gap:6px;background:#27272a;color:#fff;border:1px dashed #52525b;border-radius:12px;padding:12px 8px;cursor:pointer;font-weight:600;font-size:0.86rem;">
            <span>📸 Kamera</span>
            <input type="file" id="aiCameraInput" accept="image/*" capture="environment" onchange="handleAiPhotoSelect(event)" style="display:none;">
          </label>
          <label style="flex:1;display:flex;align-items:center;justify-content:center;gap:6px;background:#27272a;color:#fff;border:1px dashed #52525b;border-radius:12px;padding:12px 8px;cursor:pointer;font-weight:600;font-size:0.86rem;">
            <span>🖼️ Galerie</span>
            <input type="file" id="aiPhotoInput" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif" onchange="handleAiPhotoSelect(event)" style="display:none;">
          </label>
        </div>

        <div id="aiPhotoPreviewWrap" style="display:none;margin-bottom:10px;text-align:center;">
          <img id="aiPhotoPreviewImg" style="max-height:180px;border-radius:10px;border:1px solid #3f3f46;object-fit:cover;margin:0 auto;" />
        </div>
        <div id="aiPhotoStatus" style="display:none;margin-bottom:10px;font-size:0.78rem;color:#a1a1aa;text-align:center;"></div>

        <input type="text" id="aiMealHintInput" placeholder="Optionaler Hinweis (z. B. 'in 1 EL Olivenöl gebraten' oder nur Text)"
          style="width:100%;box-sizing:border-box;background:#09090b;color:#e4e4e7;border:1px solid #3f3f46;border-radius:10px;padding:10px;font-size:0.85rem;margin-bottom:10px;">

        <button type="button" id="aiAnalyzeBtn" onclick="analyzeMealWithGemini()"
          style="width:100%;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;border:none;border-radius:10px;padding:11px;font-weight:600;font-size:0.92rem;cursor:pointer;">
          ✨ Jetzt analysieren
        </button>

        <div id="aiMealPreview" style="margin-top:14px;"></div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  cancelAiMealAnalysis(true);

  const savedKey = localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  document.getElementById('aiApiKeyInput').value = savedKey;
  document.getElementById('aiKeyDetails').open = !savedKey;

  aiParsedMeal = null;
  if (typeof invAiDirectReset === 'function') invAiDirectReset();
  aiSelectedImageBase64 = null;
  aiSelectedImageMime = 'image/jpeg';
  aiSelectedImageDataUrl = null;
  aiImagePrepPromise = null;
  aiImagePrepSeq++;
  document.getElementById('aiPhotoInput').value = '';
  const camInput = document.getElementById('aiCameraInput');
  if (camInput) camInput.value = '';
  document.getElementById('aiPhotoPreviewWrap').style.display = 'none';
  const photoStatus = document.getElementById('aiPhotoStatus');
  if (photoStatus) {
    photoStatus.style.display = 'none';
    photoStatus.textContent = '';
  }
  document.getElementById('aiMealHintInput').value = '';
  document.getElementById('aiMealPreview').innerHTML = '';
  modal.style.display = 'flex';

  // Schnellstart aus der Schnellerfassung: Kamera bzw. Galerie sofort öffnen.
  // Der Klick läuft synchron im Tap-Handler, damit der Browser den Datei-Dialog erlaubt.
  aiAutoAnalyzeAfterPhoto = false;
  if ((source === 'camera' || source === 'gallery') && savedKey) {
    const pickerId = source === 'camera' ? 'aiCameraInput' : 'aiPhotoInput';
    const picker = document.getElementById(pickerId);
    if (picker) {
      aiAutoAnalyzeAfterPhoto = true;
      picker.click();
    }
  }
}

function closeAiMealModal() {
  cancelAiMealAnalysis(true);
  const modal = document.getElementById('aiMealModal');
  if (modal) modal.style.display = 'none';
}

function saveGeminiApiKey() {
  const val = document.getElementById('aiApiKeyInput').value.trim();
  if (!val) return;
  localStorage.setItem(GEMINI_KEY_STORAGE, val);
  document.getElementById('aiKeyDetails').open = false;
  document.getElementById('aiMealPreview').innerHTML = '<div style="color:#4ade80;font-size:0.82rem;">✓ API Key lokal gespeichert.</div>';
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Foto konnte nicht gelesen werden.'));
    reader.readAsDataURL(file);
  });
}

function compressDrawableToJpeg(source, srcW, srcH, maxDim = 1024, quality = 0.8) {
  let w = srcW;
  let h = srcH;
  if (!w || !h) throw new Error('Ungültige Bildgröße.');
  if (w > maxDim || h > maxDim) {
    if (w > h) { h = Math.max(1, Math.round((h * maxDim) / w)); w = maxDim; }
    else { w = Math.max(1, Math.round((w * maxDim) / h)); h = maxDim; }
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas-Kontext nicht verfügbar.');
  ctx.drawImage(source, 0, 0, w, h);
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const parts = dataUrl.split(',');
  if (!parts[1] || parts[1].length < 32) {
    throw new Error('Bildkomprimierung ergab leere Daten.');
  }
  return { base64: parts[1], mimeType: 'image/jpeg', previewUrl: dataUrl };
}

async function prepareAiPhotoFile(file, maxDim = 1024, quality = 0.8) {
  // 1. Schneller, speicherschonender Weg über createImageBitmap (ideal für große Smartphone-Kamerafotos)
  if (typeof createImageBitmap === 'function') {
    let bitmap = null;
    try {
      bitmap = await createImageBitmap(file);
      return compressDrawableToJpeg(bitmap, bitmap.width, bitmap.height, maxDim, quality);
    } catch (e) {
      // Fallback unten nutzen
    } finally {
      if (bitmap && typeof bitmap.close === 'function') {
        try { bitmap.close(); } catch (e) {}
      }
    }
  }

  // 2. Fallback über Object-URL + Image + Canvas
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const objUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        const timer = setTimeout(() => reject(new Error('Zeitüberschreitung beim Laden des Fotos.')), 12000);
        el.onload = () => { clearTimeout(timer); resolve(el); };
        el.onerror = () => { clearTimeout(timer); reject(new Error('Bildformat konnte nicht dekodiert werden.')); };
        el.src = objUrl;
      });
      return compressDrawableToJpeg(img, img.naturalWidth || img.width, img.naturalHeight || img.height, maxDim, quality);
    } catch (e) {
      // Fallback 3 unten nutzen (z. B. HEIC/HEIF auf manchen Browsern)
    } finally {
      try { URL.revokeObjectURL(objUrl); } catch (e) {}
    }
  }

  // 3. Direkter Fallback für Formate wie HEIC/HEIF, die Canvas nicht rendern kann, Gemini aber versteht
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Das Foto ist zu groß (über 8 MB) und konnte nicht verkleinert werden.');
  }
  const dataUrl = await readFileAsDataUrl(file);
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
  if (!base64) throw new Error('Foto enthält keine lesbaren Bilddaten.');
  const detectedMime = (file.type && file.type.startsWith('image/')) ? file.type : 'image/jpeg';
  return { base64, mimeType: detectedMime, previewUrl: dataUrl };
}

function handleAiPhotoSelect(event) {
  const input = event.target;
  const file = input && input.files && input.files[0];
  if (!file) return;

  const seq = ++aiImagePrepSeq;
  aiSelectedImageBase64 = null;
  aiSelectedImageMime = 'image/jpeg';
  aiSelectedImageDataUrl = null;

  const previewWrap = document.getElementById('aiPhotoPreviewWrap');
  const previewImg = document.getElementById('aiPhotoPreviewImg');
  const photoStatus = document.getElementById('aiPhotoStatus');
  if (previewWrap) previewWrap.style.display = 'none';
  if (photoStatus) {
    photoStatus.style.display = 'block';
    photoStatus.style.color = '#a1a1aa';
    photoStatus.textContent = '⏳ Foto wird vorbereitet...';
  }

  const prepTask = (async () => {
    try {
      const prepared = await prepareAiPhotoFile(file);
      if (seq !== aiImagePrepSeq) return;

      aiSelectedImageBase64 = prepared.base64;
      aiSelectedImageMime = prepared.mimeType || 'image/jpeg';
      aiSelectedImageDataUrl = prepared.previewUrl || (prepared.base64 ? `data:${aiSelectedImageMime};base64,${prepared.base64}` : null);

      const approxKb = Math.max(1, Math.round((prepared.base64.length * 3) / 4 / 1024));
      if (previewImg && previewWrap) {
        previewImg.onerror = () => {
          previewWrap.style.display = 'none';
        };
        previewImg.onload = () => {
          previewWrap.style.display = 'block';
        };
        previewImg.src = prepared.previewUrl;
      }
      if (photoStatus) {
        photoStatus.style.display = 'block';
        photoStatus.style.color = '#4ade80';
        photoStatus.textContent = `✓ Foto bereit (${approxKb} KB)`;
      }
      if (aiAutoAnalyzeAfterPhoto) {
        aiAutoAnalyzeAfterPhoto = false;
        analyzeMealWithGemini();
      }
    } catch (err) {
      if (seq !== aiImagePrepSeq) return;
      aiSelectedImageBase64 = null;
      if (photoStatus) {
        photoStatus.style.display = 'block';
        photoStatus.style.color = '#f87171';
        photoStatus.textContent = `Foto-Fehler: ${err.message || 'Unbekannter Fehler'}`;
      }
    } finally {
      if (input) {
        try { input.value = ''; } catch (e) {}
      }
      if (aiImagePrepPromise === prepTask) {
        aiImagePrepPromise = null;
      }
    }
  })();

  aiImagePrepPromise = prepTask;
}

async function analyzeMealWithGemini() {
  const preview = document.getElementById('aiMealPreview');
  const btn = document.getElementById('aiAnalyzeBtn');
  const hint = (document.getElementById('aiMealHintInput')?.value || '').trim();

  let apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) {
    const typedKey = (document.getElementById('aiApiKeyInput')?.value || '').trim();
    if (typedKey) {
      apiKey = typedKey;
      try { localStorage.setItem(GEMINI_KEY_STORAGE, apiKey); } catch (e) {}
      const det = document.getElementById('aiKeyDetails');
      if (det) det.open = false;
    }
  }

  if (!apiKey) {
    const det = document.getElementById('aiKeyDetails');
    if (det) det.open = true;
    preview.innerHTML = '<div style="color:#f87171;font-size:0.84rem;">Bitte zuerst deinen Gemini API Key oben speichern.</div>';
    preview.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    return;
  }

  if (aiImagePrepPromise) {
    btn.disabled = true;
    btn.textContent = '⏳ Foto wird vorbereitet...';
    preview.innerHTML = '<div style="color:#a1a1aa;font-size:0.83rem;">⏳ Foto wird noch komprimiert...</div>';
    await aiImagePrepPromise;
    btn.disabled = false;
    btn.textContent = '✨ Jetzt analysieren';
  }

  if (!aiSelectedImageBase64 && !hint) {
    preview.innerHTML = '<div style="color:#f87171;font-size:0.84rem;">Bitte ein Foto aufnehmen oder zumindest kurz beschreiben, was du gegessen hast.</div>';
    preview.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    return;
  }

  cancelAiMealAnalysis(true);
  aiAnalyzeUserCancelled = false;
  const runId = ++aiAnalyzeRunId;
  const startedAt = Date.now();
  let activeModel = GEMINI_MODELS_TO_TRY[0];

  const renderProgress = () => {
    if (runId !== aiAnalyzeRunId) return;
    const secs = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
    btn.textContent = `⏳ Analysiere (${secs}s)...`;
    preview.innerHTML = `
      <div style="background:#09090b;border:1px solid #27272a;border-radius:10px;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <div style="font-size:0.82rem;color:#d4d4d8;">
          ⏳ Analysiere Gericht mit <strong>${activeModel}</strong> (${secs}s)...
        </div>
        <button type="button" onclick="cancelAiMealAnalysis()" style="background:#27272a;color:#e4e4e7;border:1px solid #3f3f46;border-radius:6px;padding:4px 9px;font-size:0.75rem;cursor:pointer;flex-shrink:0;">
          Abbrechen
        </button>
      </div>
    `;
  };

  btn.disabled = true;
  renderProgress();
  preview.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  aiAnalyzeTimerInterval = setInterval(renderProgress, 1000);

  const promptText = `Du bist ein präziser Ernährungs-Tracker. Analysiere diese Mahlzeit${hint ? ` (Hinweis des Nutzers: "${hint}")` : ''}.
Schätze realistisch alle sichtbaren und typischen versteckten Zutaten (z. B. Bratöl, Sauce, Dressing) mit ungefährem Gewicht in Gramm sowie Kalorien (kcal), Protein (p), Kohlenhydraten (c) und Fett (f) für diese Portionsgröße. ${appLang === 'es' ? 'Responde en español.' : 'Antworte auf Deutsch.'}`;

  const parts = [{ text: promptText }];
  if (aiSelectedImageBase64) {
    parts.push({
      inlineData: {
        mimeType: aiSelectedImageMime || 'image/jpeg',
        data: aiSelectedImageBase64
      }
    });
  }

  const requestBody = JSON.stringify({
    contents: [{ parts }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object',
        properties: {
          mealName: { type: 'string' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                grams: { type: 'number' },
                kcal: { type: 'number' },
                p: { type: 'number' },
                c: { type: 'number' },
                f: { type: 'number' }
              },
              required: ['name', 'grams', 'kcal', 'p', 'c', 'f']
            }
          }
        },
        required: ['mealName', 'items']
      }
    }
  });

  try {
    let res = null;
    let lastError = 'Unbekannter Fehler';

    for (const model of GEMINI_MODELS_TO_TRY) {
      if (aiAnalyzeUserCancelled || runId !== aiAnalyzeRunId) return;
      activeModel = model;
      renderProgress();

      const controller = new AbortController();
      aiAnalyzeAbortController = controller;
      let timedOut = false;
      const timeoutId = setTimeout(() => {
        timedOut = true;
        try { controller.abort(); } catch (e) {}
      }, GEMINI_FETCH_TIMEOUT_MS);

      try {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
          signal: controller.signal
        });
      } catch (fetchErr) {
        clearTimeout(timeoutId);
        if (aiAnalyzeUserCancelled || runId !== aiAnalyzeRunId) return;
        if (timedOut) {
          lastError = `Zeitüberschreitung bei ${model} (> ${Math.round(GEMINI_FETCH_TIMEOUT_MS / 1000)}s).`;
          res = null;
          continue;
        }
        throw new Error(navigator.onLine === false
          ? 'Keine Internetverbindung. Bitte Verbindung prüfen und erneut versuchen.'
          : `Netzwerkfehler (${fetchErr.message || 'Verbindung unterbrochen'}).`);
      } finally {
        clearTimeout(timeoutId);
        if (aiAnalyzeAbortController === controller) {
          aiAnalyzeAbortController = null;
        }
      }

      if (res.ok) break;

      const errData = await res.json().catch(() => ({}));
      lastError = errData.error?.message || `HTTP ${res.status}`;
      // Bei Überlastung (503/500/502/504), Rate-Limit (429) oder nicht verfügbarem Modell (404) nächstes Modell probieren
      if (![404, 429, 500, 502, 503, 504].includes(res.status)) {
        throw new Error(lastError);
      }
      res = null;
    }

    if (aiAnalyzeUserCancelled || runId !== aiAnalyzeRunId) return;
    if (!res) { geminiFlushQuotaNotice(); throw new Error(lastError); }

    const result = await res.json();
    const rawJson = extractGeminiJsonText(result);
    const data = JSON.parse(rawJson);

    if (aiAnalyzeUserCancelled || runId !== aiAnalyzeRunId) return;

    aiParsedMeal = {
      mealName: data.mealName || 'KI-Mahlzeit',
      items: (data.items || []).map(it => ({
        name: it.name || 'Zutat',
        grams: Math.round(Number(it.grams) || 100),
        baseGrams: Math.round(Number(it.grams) || 100),
        kcal: Math.round(Number(it.kcal) || 0),
        p: Math.round((Number(it.p) || 0) * 10) / 10,
        c: Math.round((Number(it.c) || 0) * 10) / 10,
        f: Math.round((Number(it.f) || 0) * 10) / 10
      }))
    };

    renderAiMealPreview();
    preview.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  } catch (err) {
    if (aiAnalyzeUserCancelled || runId !== aiAnalyzeRunId) return;
    preview.innerHTML = `<div style="color:#f87171;font-size:0.83rem;">Fehler bei der Analyse: ${escapeHtmlAttr(err.message)}</div>`;
    preview.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  } finally {
    if (runId === aiAnalyzeRunId) {
      if (aiAnalyzeTimerInterval) {
        clearInterval(aiAnalyzeTimerInterval);
        aiAnalyzeTimerInterval = null;
      }
      aiAnalyzeAbortController = null;
      btn.disabled = false;
      btn.textContent = '✨ Jetzt analysieren';
    }
  }
}

function updateAiItemGrams(idx, newGrams) {
  if (!aiParsedMeal || !aiParsedMeal.items[idx]) return;
  const item = aiParsedMeal.items[idx];
  const g = Math.max(0, Number(newGrams) || 0);
  const ratio = item.baseGrams > 0 ? g / item.baseGrams : 0;
  item.grams = g;
  item.kcal = Math.round(item.kcal * ratio);
  item.p = Math.round(item.p * ratio * 10) / 10;
  item.c = Math.round(item.c * ratio * 10) / 10;
  item.f = Math.round(item.f * ratio * 10) / 10;
  item.baseGrams = g > 0 ? g : item.baseGrams;
  renderAiMealPreview();
}

function removeAiMealItem(idx) {
  if (!aiParsedMeal || !aiParsedMeal.items[idx]) return;
  aiParsedMeal.items.splice(idx, 1);
  renderAiMealPreview();
}

function renderAiMealPreview() {
  const preview = document.getElementById('aiMealPreview');
  if (!aiParsedMeal) return;

  const totals = aiParsedMeal.items.reduce((acc, it) => ({
    kcal: acc.kcal + it.kcal,
    p: acc.p + it.p,
    c: acc.c + it.c,
    f: acc.f + it.f
  }), { kcal: 0, p: 0, c: 0, f: 0 });

  const rowsHtml = aiParsedMeal.items.map((it, idx) => `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #27272a;font-size:0.84rem;">
      <div style="flex:1;min-width:0;">
        <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtmlAttr(it.name)}</div>
        <div style="color:#a1a1aa;font-size:0.76rem;">${it.kcal} kcal · P ${it.p}g · C ${it.c}g · F ${it.f}g</div>
      </div>
      <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
        <input type="number" value="${it.grams}" onchange="updateAiItemGrams(${idx}, this.value)"
          style="width:58px;background:#09090b;color:#fff;border:1px solid #3f3f46;border-radius:6px;padding:4px 6px;text-align:right;font-size:0.82rem;">
        <span style="color:#a1a1aa;font-size:0.78rem;">g</span>
        <button type="button" onclick="removeAiMealItem(${idx})" title="Zutat entfernen"
          style="background:none;border:none;color:#f87171;cursor:pointer;padding:2px 4px;font-size:0.85rem;">✕</button>
      </div>
    </div>
  `).join('');

  preview.innerHTML = `
    <div style="background:#09090b;border:1px solid #27272a;border-radius:10px;padding:12px;">
      <input type="text" value="${aiParsedMeal.mealName.replace(/"/g, '&quot;')}"
        oninput="aiParsedMeal.mealName = this.value"
        style="width:100%;box-sizing:border-box;background:#18181b;color:#fff;border:1px solid #3f3f46;border-radius:8px;padding:6px 8px;font-weight:700;font-size:0.9rem;margin-bottom:8px;" />
      ${rowsHtml || '<div style="color:#71717a;font-size:0.8rem;padding:6px 0;">Keine Zutaten mehr in der Liste.</div>'}
      <div style="margin-top:10px;font-size:0.85rem;font-weight:600;color:#a5b4fc;">
        Gesamt: ${Math.round(totals.kcal)} kcal · P ${totals.p.toFixed(1)}g · C ${totals.c.toFixed(1)}g · F ${totals.f.toFixed(1)}g
      </div>
      ${typeof invAiDirectHtml === 'function' ? invAiDirectHtml() : ''}
      <div style="display:flex;gap:8px;margin-top:12px;">
        <button type="button" onclick="saveAiMealToLog(false)" style="flex:1;background:#6366f1;color:#fff;border:none;border-radius:8px;padding:9px;font-weight:600;font-size:0.82rem;cursor:pointer;">
          Als Einzelzutaten
        </button>
        <button type="button" onclick="saveAiMealToLog(true)" style="flex:1;background:#27272a;color:#f4f4f5;border:1px solid #3f3f46;border-radius:8px;padding:9px;font-weight:600;font-size:0.82rem;cursor:pointer;">
          Als 1 Gericht
        </button>
      </div>
      <button type="button" onclick="saveAiMealAsRecipe()"
        style="width:100%;margin-top:8px;background:rgba(16,185,129,0.16);color:#34d399;border:1px solid rgba(16,185,129,0.4);border-radius:8px;padding:9px;font-weight:600;font-size:0.83rem;cursor:pointer;">
        ${aiSelectedImageDataUrl ? '📖 Als Rezept speichern (inkl. Foto)' : '📖 Als Rezept speichern'}
      </button>
    </div>
  `;
}

function saveAiMealAsRecipe() {
  if (!aiParsedMeal || !aiParsedMeal.items.length) return;
  const now = Date.now();
  const recipeName = (aiParsedMeal.mealName || '').trim() || 'KI-Rezept';

  const items = aiParsedMeal.items
    .filter(it => (Number(it.grams) || 0) > 0)
    .map((it, idx) => {
      const g = Number(it.grams) || 100;
      const factor = 100 / g;
      return {
        id: 'it_' + (now + idx),
        name: it.name || 'Zutat',
        grams: Math.round(g),
        kcal100: Math.round((Number(it.kcal) || 0) * factor),
        p100: Math.round((Number(it.p) || 0) * factor * 10) / 10,
        c100: Math.round((Number(it.c) || 0) * factor * 10) / 10,
        f100: Math.round((Number(it.f) || 0) * factor * 10) / 10
      };
    });

  if (!items.length) return;

  const photoDataUrl = (typeof aiSelectedImageDataUrl === 'string' && aiSelectedImageDataUrl.startsWith('data:image/'))
    ? aiSelectedImageDataUrl
    : (aiSelectedImageBase64 ? `data:${aiSelectedImageMime || 'image/jpeg'};base64,${aiSelectedImageBase64}` : null);
  const newRecipe = {
    id: 'rec_' + now,
    name: recipeName,
    items,
    tags: [],
    rating: 0,
    eatenCount: 0,
    ...(photoDataUrl ? {
      photos: [{
        id: 'rph_' + now,
        dataUrl: photoDataUrl,
        addedAt: new Date().toISOString()
      }]
    } : {})
  };

  state.recipes.unshift(newRecipe);
  let photoDropped = false;
  if (newRecipe.photos) {
    try {
      persistStateLocal();
    } catch (quotaErr) {
      delete newRecipe.photos;
      photoDropped = true;
    }
  }

  saveState();
  closeAiMealModal();
  openRecipeDetail(newRecipe.id);
  if (photoDropped) {
    showToast('Rezept gespeichert (Foto konnte wegen vollem Speicher nicht gesichert werden)');
  } else if (newRecipe.photos && newRecipe.photos.length) {
    showToast('📖 Rezept inkl. Foto gespeichert');
  }
}

function saveAiMealToLog(asSingleEntry) {
  if (!aiParsedMeal || !aiParsedMeal.items.length) return;
  if (!confirmPastDayEdit()) return;
  const log = ensureDayLog(state.selectedDate);
  const now = Date.now();
  // Mit Preis/Bon: Direktverzehr (Einkaufsbeleg + Materialbeleg ohne Lagerabgang), Einträge verweisen auf den Bon
  const direct = typeof invAiDirectActive === 'function' && invAiDirectActive();
  const firstNew = log.entries.length;
  const hook = (items) => { if (!direct) invHook(log, items); };

  if (asSingleEntry) {
    const totals = aiParsedMeal.items.reduce((acc, it) => ({
      kcal: acc.kcal + it.kcal,
      p: acc.p + it.p,
      c: acc.c + it.c,
      f: acc.f + it.f
    }), { kcal: 0, p: 0, c: 0, f: 0 });

    log.entries.push({
      id: 'ent_' + now,
      name: `✨ ${aiParsedMeal.mealName}`,
      kcal: Math.round(totals.kcal),
      p: Math.round(totals.p * 10) / 10,
      c: Math.round(totals.c * 10) / 10,
      f: Math.round(totals.f * 10) / 10
    });
    hook(aiParsedMeal.items.map(it => ({ name: it.name, grams: it.grams })));
  } else {
    aiParsedMeal.items.forEach((it, idx) => {
      log.entries.push({
        id: 'ent_' + (now + idx),
        name: `${it.name} (${it.grams}g)`,
        kcal: Math.round(it.kcal),
        p: Math.round(it.p * 10) / 10,
        c: Math.round(it.c * 10) / 10,
        f: Math.round(it.f * 10) / 10
      });
      hook([{ name: it.name, grams: it.grams }]);
    });
  }

  if (direct) {
    const made = log.entries.slice(firstNew);
    const purId = invAiDirectPost({
      name: aiParsedMeal.mealName || 'KI-Mahlzeit',
      logDate: state.selectedDate,
      grams: aiParsedMeal.items.reduce((s, it) => s + (Number(it.grams) || 0), 0),
      kcal: aiParsedMeal.items.reduce((s, it) => s + (Number(it.kcal) || 0), 0),
      p: aiParsedMeal.items.reduce((s, it) => s + (Number(it.p) || 0), 0),
      c: aiParsedMeal.items.reduce((s, it) => s + (Number(it.c) || 0), 0),
      f: aiParsedMeal.items.reduce((s, it) => s + (Number(it.f) || 0), 0)
    });
    const directKey = invSlug(aiParsedMeal.mealName || 'KI-Mahlzeit');
    made.forEach(e => { e.purchaseId = purId; e.directKey = directKey; });
  }

  saveState();
  closeAiMealModal();
  dashboardSection = 'bilanz';
  switchTab('dashboard');
}

// ---------- SPRACH-QUICK-LOG (MAHLZEITEN & HABITS VIA GEMINI) ----------
const GEMINI_FAST_MODELS_TO_TRY = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-flash-latest', 'gemini-2.5-flash'];
const VQL_MIC_SVG = '<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/></svg>';
let vqlMediaRecorder = null;
let vqlAudioStream = null;
let vqlAudioChunks = [];
let vqlSpeechRecognition = null;
let vqlSpeechActive = false;
let vqlSpeechFinalText = '';
let vqlSpeechInterimText = '';
let vqlRecTimer = null;
let vqlRecSeconds = 0;
let vqlAbortController = null;
let vqlDraft = null;

function stopVoiceQuickLogStreamOnly() {
  clearInterval(vqlRecTimer);
  vqlRecTimer = null;
  vqlSpeechActive = false;
  if (vqlSpeechRecognition) {
    try {
      vqlSpeechRecognition.onresult = null;
      vqlSpeechRecognition.onend = null;
      vqlSpeechRecognition.onerror = null;
      vqlSpeechRecognition.abort();
    } catch (e) {}
    vqlSpeechRecognition = null;
  }
  if (vqlMediaRecorder && vqlMediaRecorder.state !== 'inactive') {
    try { vqlMediaRecorder.onstop = null; vqlMediaRecorder.stop(); } catch (e) {}
  }
  vqlMediaRecorder = null;
  if (vqlAudioStream) {
    vqlAudioStream.getTracks().forEach(t => t.stop());
    vqlAudioStream = null;
  }
  if (vqlAbortController) {
    try { vqlAbortController.abort(); } catch (e) {}
    vqlAbortController = null;
  }
}

function saveVqlGeminiKey() {
  const inp = document.getElementById('vqlGeminiKeyInput');
  if (!inp || !inp.value.trim()) return;
  localStorage.setItem(GEMINI_KEY_STORAGE, inp.value.trim());
  const det = document.getElementById('vqlKeyDetails');
  if (det) det.open = false;
  showToast(appLang === 'es' ? '✓ Clave API guardada' : '✓ Gemini API Key gespeichert');
}

// ---------- ZENTRALER ERFASSEN-EINSTIEG ----------
// Ein Einstieg, getrennt nach Situation. Die Einträge leiten nur in die bestehenden Abläufe weiter.
function openCaptureHub() {
  const inv = typeof invEnabled === 'function' && invEnabled();
  const open = inv && typeof invOpenReceiptEntries === 'function' ? invOpenReceiptEntries().length : 0;
  const opt = (icon, title, sub, fn, badge = 0) => `
    <button type="button" onclick="${fn}"
      class="w-full flex items-center gap-3 text-left rounded-xl bg-zinc-900/60 hover:bg-zinc-800/80 border border-border px-3.5 py-2.5 transition">
      <span class="text-zinc-400 shrink-0">${uiIcon(icon, 'w-5 h-5')}</span>
      <span class="min-w-0 flex-1">
        <span class="block text-[13px] font-medium text-white">${title}</span>
        <span class="block text-[11px] text-zinc-500">${sub}</span>
      </span>
      ${badge > 0 ? `<span class="shrink-0 text-[10px] font-semibold text-orange-300 border border-orange-500/40 rounded-full px-1.5 py-0.5">${badge} offen</span>` : ''}
      <span class="text-zinc-600 shrink-0">${uiIcon('chevron', 'w-4 h-4')}</span>
    </button>`;
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Erfassen</h3>
          <p class="text-[11px] text-zinc-400">Was möchtest du festhalten?</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">${uiIcon('x', 'w-4 h-4')}</button>
      </div>
      <div class="space-y-2">
        ${inv ? opt('cart', 'Einkauf (Vorrat)', 'Kassenbon scannen, Ware ins Lager', "captureHubGo('receipt')") : ''}
        ${opt('barcode', 'Snack gegessen', inv ? 'Barcode scannen und loggen, Bon später' : 'Barcode scannen und loggen', "captureHubGo('direct')")}
        ${inv ? opt('receipt', 'Bon zu Direktverzehr', 'Kassenbon scannen, offene Snacks verknüpfen', "captureHubGo('receipt')", open) : ''}
        ${open > 0 ? `<button type="button" onclick="invOpenSnacksModal()" class="w-full text-left text-[11px] text-zinc-500 hover:text-zinc-300 px-1 py-0.5 transition">Offene Snacks ohne Beleg abschließen (${open})</button>` : ''}
        ${inv ? opt('receipt', 'Beleg nachbuchen / ändern', 'Ausnahme: Beleg für ältere Einträge nachholen oder umstellen', 'invNbOpen()') : ''}
        ${opt('camera', 'Auswärts essen', 'Foto der Mahlzeit, optional mit Bon', "captureHubGo('meal')")}
        ${opt('mic', 'Per Sprache', 'Mahlzeiten und Habits einsprechen', "captureHubGo('voice')")}
        ${opt('sparkles', 'Amber Coach', 'Fragen stellen, per Chat erfassen und buchen', "captureHubGo('coach')")}
      </div>
    </div>`);
}

function captureHubGo(kind) {
  if (kind === 'receipt') {
    openReceiptScanModal(); // ersetzt den Hub-Inhalt im selben Modal
    return;
  }
  closeModal();
  if (kind === 'direct') openBarcodeModal(typeof invEnabled === 'function' && invEnabled() ? 'direct' : 'auto');
  else if (kind === 'meal') openAiMealModal();
  else if (kind === 'voice') openVoiceQuickLogModal();
  else if (kind === 'coach') openCoachModal();
}

function openVoiceQuickLogModal() {
  stopVoiceQuickLogStreamOnly();
  vqlDraft = null;
  vqlSpeechFinalText = '';
  vqlSpeechInterimText = '';
  const savedKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();

  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white flex items-center gap-2">
            <span class="w-7 h-7 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 inline-flex items-center justify-center">${VQL_MIC_SVG}</span>
            <span>Sprach-Quick-Log</span>
          </h3>
          <p class="text-[11px] text-zinc-400 mt-0.5">Mahlzeiten & Habits für <strong class="text-zinc-200">${formatDisplayDate(state.selectedDate)}</strong> einsprechen</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <details id="vqlKeyDetails" ${savedKey ? '' : 'open'} class="bg-zinc-950 border border-border rounded-2xl px-3 py-2">
        <summary class="cursor-pointer text-xs text-zinc-400 select-none">🔑 Gemini API Key konfigurieren</summary>
        <div class="flex gap-2 mt-2">
          <input id="vqlGeminiKeyInput" type="password" value="${savedKey}" placeholder="AIzaSy..."
            class="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-white" />
          <button type="button" onclick="saveVqlGeminiKey()" class="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-white font-medium shrink-0">
            Speichern
          </button>
        </div>
        <div class="pt-2">${renderGeminiKeyGuideTrigger('Wie bekomme ich einen kostenlosen Gemini Key?')}</div>
      </details>

      <div class="rounded-2xl bg-zinc-900/90 border border-border p-4 text-center space-y-3">
        <div id="vqlStatus" class="text-xs text-zinc-300 leading-relaxed">
          Beispiel: „250g Skyr mit 30g Haferflocken und einer Banane gegessen, Kreatin erledigt, heute kein Alkohol“
        </div>
        <div id="vqlTimerBadge" class="hidden text-lg font-mono font-bold text-rose-400 animate-pulse">00:00</div>
        <button id="vqlMainBtn" type="button" onclick="toggleVoiceQuickLogRecording()"
          class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 text-zinc-950 font-bold text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20">
          ${VQL_MIC_SVG}<span>Aufnahme starten</span>
        </button>
      </div>

      <div class="space-y-2 pt-1 border-t border-border">
        <label class="text-[11px] text-zinc-400 block">Oder kurz als Text eingeben:</label>
        <textarea id="vqlTextInput" rows="2" placeholder="z. B. 1 Snickers gegessen, Skincare erledigt, kein Nikotin"
          class="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-border text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"></textarea>
        <button id="vqlTextSubmitBtn" type="button" onclick="submitVoiceQuickLogToGemini(null, null)"
          class="w-full py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 font-semibold text-xs transition">
          ✨ Aus Text erkennen
        </button>
      </div>

      <div id="vqlError" class="hidden text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2"></div>
      <div id="vqlPreview" class="space-y-3"></div>
    </div>
  `);
}

function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function startVqlRecordingUi(hintText) {
  vqlRecSeconds = 0;
  const timerBadge = document.getElementById('vqlTimerBadge');
  const statusEl = document.getElementById('vqlStatus');
  const mainBtn = document.getElementById('vqlMainBtn');
  if (timerBadge) {
    timerBadge.textContent = '00:00';
    timerBadge.classList.remove('hidden');
  }
  if (statusEl) {
    statusEl.textContent = hintText;
  }
  if (mainBtn) {
    mainBtn.className = 'w-full py-3.5 rounded-2xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-rose-500/25';
    mainBtn.innerHTML = '<span>⏹</span><span>Stopp & sofort auswerten</span>';
  }
  clearInterval(vqlRecTimer);
  vqlRecTimer = setInterval(() => {
    vqlRecSeconds++;
    const mm = String(Math.floor(vqlRecSeconds / 60)).padStart(2, '0');
    const ss = String(vqlRecSeconds % 60).padStart(2, '0');
    const tb = document.getElementById('vqlTimerBadge');
    if (tb) tb.textContent = `${mm}:${ss}`;
  }, 1000);
}

async function startVqlAudioRecorderFallback() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Mikrofon wird in diesem Browser nicht unterstützt.');
  }
  vqlAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mime = pickSupportedAudioMime();
  vqlAudioChunks = [];
  // Niedrige Sprach-Bitrate (24 kbps) für extrem schnellen Upload
  const recOpts = mime ? { mimeType: mime, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 };
  try {
    vqlMediaRecorder = new MediaRecorder(vqlAudioStream, recOpts);
  } catch (e) {
    vqlMediaRecorder = mime ? new MediaRecorder(vqlAudioStream, { mimeType: mime }) : new MediaRecorder(vqlAudioStream);
  }

  vqlMediaRecorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) vqlAudioChunks.push(ev.data);
  };

  vqlMediaRecorder.onstop = async () => {
    const actualMime = (vqlMediaRecorder && vqlMediaRecorder.mimeType) || mime || 'audio/webm';
    if (vqlAudioStream) {
      vqlAudioStream.getTracks().forEach(t => t.stop());
      vqlAudioStream = null;
    }
    vqlMediaRecorder = null;
    const blob = new Blob(vqlAudioChunks, { type: actualMime });
    if (!blob.size) return;
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || '').split(',')[1] || '');
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    await submitVoiceQuickLogToGemini(base64, actualMime.split(';')[0]);
  };

  vqlMediaRecorder.start();
  startVqlRecordingUi('🔴 Aufnahme läuft… Sprich Mahlzeiten, Snacks und/oder Habits ein.');
}

async function toggleVoiceQuickLogRecording() {
  const errEl = document.getElementById('vqlError');
  if (errEl) errEl.classList.add('hidden');

  let apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) {
    const typed = (document.getElementById('vqlGeminiKeyInput')?.value || '').trim();
    if (typed) {
      apiKey = typed;
      try { localStorage.setItem(GEMINI_KEY_STORAGE, apiKey); } catch (e) {}
      const det = document.getElementById('vqlKeyDetails');
      if (det) det.open = false;
    }
  }
  if (!apiKey) {
    const det = document.getElementById('vqlKeyDetails');
    if (det) det.open = true;
    if (errEl) {
      errEl.textContent = 'Bitte zuerst oben deinen Gemini API Key speichern.';
      errEl.classList.remove('hidden');
    }
    return;
  }

  // Falls Live-Spracherkennung läuft -> stoppen & sofort als kompakten Text an Gemini-Lite senden (ultra-schnell!)
  if (vqlSpeechActive && vqlSpeechRecognition) {
    clearInterval(vqlRecTimer);
    vqlSpeechActive = false;
    const btn = document.getElementById('vqlMainBtn');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>⚡</span><span>Werte blitzschnell aus…</span>';
    }
    const capturedNow = `${vqlSpeechFinalText} ${vqlSpeechInterimText}`.trim();
    try { vqlSpeechRecognition.stop(); } catch (e) {}
    if (capturedNow) {
      const textInp = document.getElementById('vqlTextInput');
      if (textInp) textInp.value = capturedNow;
      vqlSpeechRecognition = null;
      await submitVoiceQuickLogToGemini(null, null, capturedNow);
    }
    return;
  }

  // Falls Audio-Aufnahme läuft -> stoppen & auswerten
  if (vqlMediaRecorder && vqlMediaRecorder.state === 'recording') {
    clearInterval(vqlRecTimer);
    const btn = document.getElementById('vqlMainBtn');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>⏳</span><span>Werte Sprach-Log aus…</span>';
    }
    vqlMediaRecorder.stop();
    return;
  }

  // Schnellpfad: Native Live-Spracherkennung (transkribiert schon beim Sprechen -> ~1s statt Audio-Upload!)
  const SpeechRec = getSpeechRecognitionCtor();
  if (SpeechRec) {
    try {
      vqlSpeechFinalText = '';
      vqlSpeechInterimText = '';
      const rec = new SpeechRec();
      rec.lang = appLang === 'es' ? 'es-ES' : 'de-DE';
      rec.continuous = true;
      rec.interimResults = true;
      vqlSpeechRecognition = rec;
      vqlSpeechActive = true;

      rec.onresult = (ev) => {
        let fin = '';
        let interim = '';
        for (let i = 0; i < ev.results.length; i++) {
          const t = ev.results[i][0]?.transcript || '';
          if (ev.results[i].isFinal) fin += t + ' ';
          else interim += t;
        }
        vqlSpeechFinalText = fin.trim();
        vqlSpeechInterimText = interim.trim();
        const combined = `${vqlSpeechFinalText} ${vqlSpeechInterimText}`.trim();
        const statusEl = document.getElementById('vqlStatus');
        if (statusEl && combined) {
          statusEl.textContent = `🔴 „${combined}“`;
        }
      };

      rec.onerror = async (ev) => {
        const code = ev?.error || '';
        if (code === 'aborted' || code === 'no-speech') return;
        // Automatischer Fallback auf kompakte Audio-Aufnahme
        stopVoiceQuickLogStreamOnly();
        try {
          await startVqlAudioRecorderFallback();
        } catch (fallbackErr) {
          if (errEl) {
            errEl.textContent = `Mikrofon-Fehler: ${fallbackErr.message || fallbackErr}`;
            errEl.classList.remove('hidden');
          }
        }
      };

      rec.onend = async () => {
        if (!vqlSpeechActive) return;
        vqlSpeechActive = false;
        clearInterval(vqlRecTimer);
        vqlSpeechRecognition = null;
        const captured = `${vqlSpeechFinalText} ${vqlSpeechInterimText}`.trim();
        if (captured) {
          const textInp = document.getElementById('vqlTextInput');
          if (textInp) textInp.value = captured;
          await submitVoiceQuickLogToGemini(null, null, captured);
        } else {
          const tb = document.getElementById('vqlTimerBadge');
          if (tb) tb.classList.add('hidden');
          const mainBtn = document.getElementById('vqlMainBtn');
          if (mainBtn) {
            mainBtn.disabled = false;
            mainBtn.className = 'w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 text-zinc-950 font-bold text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20';
            mainBtn.innerHTML = `${VQL_MIC_SVG}<span>Aufnahme starten</span>`;
          }
        }
      };

      rec.start();
      startVqlRecordingUi('🔴 Hört live zu… Sprich Mahlzeiten, Snacks und/oder Habits ein.');
      return;
    } catch (e) {
      stopVoiceQuickLogStreamOnly();
    }
  }

  try {
    await startVqlAudioRecorderFallback();
  } catch (err) {
    stopVoiceQuickLogStreamOnly();
    if (errEl) {
      errEl.textContent = `Mikrofon-Fehler: ${err.message || err}`;
      errEl.classList.remove('hidden');
    }
  }
}

function buildVoiceQuickLogHabitCatalog() {
  const cfg = getHabitConfig();
  const lines = [];
  if (cfg.categories.alcohol !== false) {
    lines.push('- target "badHabit:alcohol" | Name: Alkohol | erlaubte Werte: "clean" (kein Alkohol) oder "consumed" (Alkohol getrunken)');
  }
  if (cfg.categories.nicotine !== false) {
    lines.push('- target "badHabit:nicotine" | Name: Nikotin gesamt | erlaubte Werte: "clean" oder "consumed"');
    lines.push('- target "badHabit:cigarettes" | Name: Zigaretten | erlaubte Werte: "clean" oder "consumed"');
    lines.push('- target "badHabit:vape" | Name: Vape | erlaubte Werte: "clean" oder "consumed"');
  }
  getEnabledBuiltinRoutines().forEach(r => {
    lines.push(`- target "routine:${r.id}" | Name: ${r.name} | erlaubte Werte: "yes" (erledigt) oder "no" (nicht erledigt)`);
  });
  getCustomHabits(true).forEach(h => {
    const valDesc = h.type === 'avoid' ? '"clean" (vermieden) oder "consumed" (konsumiert)' : '"yes" (erledigt) oder "no" (nicht erledigt)';
    lines.push(`- target "custom:${h.id}" | Name: ${h.name} | erlaubte Werte: ${valDesc}`);
  });
  return lines;
}

function parseVoiceQuickLogResult(data) {
  const meals = (Array.isArray(data?.meals) ? data.meals : [])
    .map((m, idx) => ({
      id: `vql_m_${idx}`,
      checked: true,
      name: String(m?.name || '').trim(),
      grams: Math.max(1, Math.round(Number(m?.grams) || 100)),
      kcal: Math.max(0, Math.round(Number(m?.kcal) || 0)),
      p: Math.max(0, Math.round((Number(m?.p) || 0) * 10) / 10),
      c: Math.max(0, Math.round((Number(m?.c) || 0) * 10) / 10),
      f: Math.max(0, Math.round((Number(m?.f) || 0) * 10) / 10)
    }))
    .filter(m => m.name);

  const validHabitTargets = new Set([
    'badHabit:alcohol', 'badHabit:nicotine', 'badHabit:cigarettes', 'badHabit:vape',
    'routine:creatine', 'routine:skincare', 'routine:sertraline'
  ]);
  getCustomHabits(false).forEach(h => validHabitTargets.add(`custom:${h.id}`));

  const habitUpdates = [];
  const seenTargets = new Set();
  (Array.isArray(data?.habitUpdates) ? data.habitUpdates : []).forEach((h, idx) => {
    const target = String(h?.target || '').trim();
    const rawVal = String(h?.value || '').trim().toLowerCase();
    if (!validHabitTargets.has(target) || seenTargets.has(target)) return;
    let normalizedVal = null;
    if (target.startsWith('badHabit:')) {
      if (rawVal === 'clean' || rawVal === 'no' || rawVal === 'false') normalizedVal = 'clean';
      else if (rawVal === 'consumed' || rawVal === 'yes' || rawVal === 'true') normalizedVal = 'consumed';
    } else if (target.startsWith('routine:')) {
      if (rawVal === 'yes' || rawVal === 'true' || rawVal === 'clean') normalizedVal = 'yes';
      else if (rawVal === 'no' || rawVal === 'false' || rawVal === 'consumed') normalizedVal = 'no';
    } else if (target.startsWith('custom:')) {
      const ch = getCustomHabitById(target.slice(7));
      if (!ch) return;
      if (ch.type === 'avoid') {
        if (rawVal === 'clean' || rawVal === 'no') normalizedVal = 'clean';
        else if (rawVal === 'consumed' || rawVal === 'yes') normalizedVal = 'consumed';
      } else {
        if (rawVal === 'yes' || rawVal === 'true') normalizedVal = 'yes';
        else if (rawVal === 'no' || rawVal === 'false') normalizedVal = 'no';
      }
    }
    if (!normalizedVal) return;
    seenTargets.add(target);
    habitUpdates.push({
      id: `vql_h_${idx}`,
      checked: true,
      target,
      label: String(h?.label || target).trim(),
      value: normalizedVal
    });
  });

  return {
    transcript: String(data?.transcript || '').trim(),
    meals,
    habitUpdates
  };
}

async function submitVoiceQuickLogToGemini(audioBase64, audioMimeType, overrideText = null) {
  const errEl = document.getElementById('vqlError');
  const previewEl = document.getElementById('vqlPreview');
  const textNote = overrideText !== null ? String(overrideText).trim() : (document.getElementById('vqlTextInput')?.value || '').trim();
  const mainBtn = document.getElementById('vqlMainBtn');
  const txtBtn = document.getElementById('vqlTextSubmitBtn');

  if (errEl) errEl.classList.add('hidden');
  let apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) {
    const typed = (document.getElementById('vqlGeminiKeyInput')?.value || '').trim();
    if (typed) {
      apiKey = typed;
      try { localStorage.setItem(GEMINI_KEY_STORAGE, apiKey); } catch (e) {}
      const det = document.getElementById('vqlKeyDetails');
      if (det) det.open = false;
    }
  }
  if (!apiKey) {
    const det = document.getElementById('vqlKeyDetails');
    if (det) det.open = true;
    if (errEl) {
      errEl.textContent = 'Bitte zuerst oben deinen Gemini API Key speichern.';
      errEl.classList.remove('hidden');
    }
    return;
  }
  if (!audioBase64 && !textNote) {
    if (errEl) {
      errEl.textContent = 'Bitte zuerst eine Sprachaufnahme starten oder unten Text eingeben.';
      errEl.classList.remove('hidden');
    }
    return;
  }

  if (mainBtn) mainBtn.disabled = true;
  if (txtBtn) {
    txtBtn.disabled = true;
    txtBtn.textContent = '⚡ Analysiere…';
  }
  if (previewEl) {
    previewEl.innerHTML = '<div class="text-xs text-zinc-400 text-center py-2">⚡ Schnelle Auswertung läuft…</div>';
  }

  const habitCatalog = buildVoiceQuickLogHabitCatalog();
  const targetLang = appLang === 'es' ? 'Spanisch (Español)' : 'Deutsch';
  const promptText = `Extrahiere aus ${audioBase64 ? 'der Audio-Aufnahme' : `dem Text ("${textNote}")`} knapp als JSON (${targetLang}):
- meals: konsumierte Speisen/Snacks mit Portionsgewicht (grams) und Nährwerten für DIESE Portion (kcal, p, c, f). Leer [] falls keine.
- habitUpdates: nur explizit genannte Habits mit exakt passender target-ID:
${habitCatalog.length ? habitCatalog.join('\n') : '(keine)'}
- transcript: kurzer verstandener Satz.`;

  const parts = [{ text: promptText }];
  if (audioBase64) {
    parts.push({
      inlineData: {
        mimeType: audioMimeType || 'audio/webm',
        data: audioBase64
      }
    });
  }

  const requestBody = JSON.stringify({
    contents: [{ parts }],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 512,
      responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object',
        properties: {
          transcript: { type: 'string' },
          meals: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                grams: { type: 'number' },
                kcal: { type: 'number' },
                p: { type: 'number' },
                c: { type: 'number' },
                f: { type: 'number' }
              },
              required: ['name', 'grams', 'kcal', 'p', 'c', 'f']
            }
          },
          habitUpdates: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                target: { type: 'string' },
                label: { type: 'string' },
                value: { type: 'string' }
              },
              required: ['target', 'label', 'value']
            }
          }
        },
        required: ['meals', 'habitUpdates']
      }
    }
  });

  try {
    let res = null;
    let lastError = 'Unbekannter Fehler';
    for (const model of GEMINI_FAST_MODELS_TO_TRY) {
      const controller = new AbortController();
      vqlAbortController = controller;
      let timedOut = false;
      const timeoutId = setTimeout(() => {
        timedOut = true;
        try { controller.abort(); } catch (e) {}
      }, 15000);
      try {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
          signal: controller.signal
        });
      } catch (fetchErr) {
        clearTimeout(timeoutId);
        if (timedOut) {
          lastError = `Zeitüberschreitung bei ${model}`;
          res = null;
          continue;
        }
        throw fetchErr;
      } finally {
        clearTimeout(timeoutId);
        if (vqlAbortController === controller) vqlAbortController = null;
      }
      if (res.ok) break;
      const errData = await res.json().catch(() => ({}));
      lastError = errData.error?.message || `HTTP ${res.status}`;
      if (![404, 429, 500, 502, 503, 504].includes(res.status)) throw new Error(lastError);
      res = null;
    }
    if (!res) { geminiFlushQuotaNotice(); throw new Error(lastError); }

    const result = await res.json();
    const rawJson = extractGeminiJsonText(result);
    const parsed = parseVoiceQuickLogResult(JSON.parse(rawJson));
    if (!parsed.transcript && textNote) parsed.transcript = textNote;
    if (!parsed.meals.length && !parsed.habitUpdates.length) {
      throw new Error('Es wurden weder Mahlzeiten noch aktive Habits erkannt. Versuch es etwas konkreter.');
    }
    vqlDraft = parsed;
    renderVoiceQuickLogPreview();
  } catch (err) {
    if (previewEl) previewEl.innerHTML = '';
    if (errEl) {
      errEl.textContent = `Fehler: ${err.message || err}`;
      errEl.classList.remove('hidden');
    }
  } finally {
    const tb = document.getElementById('vqlTimerBadge');
    if (tb) tb.classList.add('hidden');
    if (mainBtn) {
      mainBtn.disabled = false;
      mainBtn.className = 'w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 text-zinc-950 font-bold text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20';
      mainBtn.innerHTML = `${VQL_MIC_SVG}<span>Neu aufnehmen</span>`;
    }
    if (txtBtn) {
      txtBtn.disabled = false;
      txtBtn.textContent = '✨ Aus Text erkennen';
    }
  }
}

function toggleVqlDraftItem(kind, idx) {
  if (!vqlDraft) return;
  const arr = kind === 'meal' ? vqlDraft.meals : vqlDraft.habitUpdates;
  if (!arr || !arr[idx]) return;
  arr[idx].checked = !arr[idx].checked;
  renderVoiceQuickLogPreview();
}

function renderVoiceQuickLogPreview() {
  const previewEl = document.getElementById('vqlPreview');
  if (!previewEl || !vqlDraft) return;

  const selectedMeals = vqlDraft.meals.filter(m => m.checked);
  const selectedHabits = vqlDraft.habitUpdates.filter(h => h.checked);
  const totalSelected = selectedMeals.length + selectedHabits.length;
  const totalKcal = selectedMeals.reduce((s, m) => s + m.kcal, 0);

  const habitBadge = (val) => {
    if (val === 'yes') return '<span class="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-semibold">✓ Ja</span>';
    if (val === 'clean') return '<span class="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-semibold">✓ Clean</span>';
    if (val === 'no') return '<span class="px-2 py-0.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-semibold">✕ Nein</span>';
    return '<span class="px-2 py-0.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-semibold">✕ Konsumiert</span>';
  };

  previewEl.innerHTML = `
    <div class="rounded-2xl bg-zinc-950 border border-violet-500/35 p-3.5 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-semibold text-white">Vorschau vor dem Speichern</span>
        <span class="text-[11px] text-zinc-400">${formatDisplayDate(state.selectedDate)}</span>
      </div>

      ${vqlDraft.transcript ? `
        <div class="text-[11px] italic text-zinc-400 bg-zinc-900/70 rounded-xl px-2.5 py-1.5">„${escapeHtmlAttr(vqlDraft.transcript)}“</div>
      ` : ''}

      ${vqlDraft.meals.length > 0 ? `
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[11px] font-semibold text-zinc-300">
            <span>🍽️ Mahlzeiten (${selectedMeals.length}/${vqlDraft.meals.length})</span>
            <span class="text-emerald-400">${totalKcal} kcal</span>
          </div>
          ${vqlDraft.meals.map((m, idx) => `
            <button type="button" onclick="toggleVqlDraftItem('meal', ${idx})"
              class="w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-xs transition ${
                m.checked
                  ? 'bg-zinc-900 border-emerald-500/40 text-white'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-500 opacity-60'
              }">
              <div class="min-w-0 flex-1">
                <div class="font-medium truncate">${m.checked ? '☑' : '☐'} ${escapeHtmlAttr(m.name)} (${m.grams}g)</div>
                <div class="text-[10px] text-zinc-400">${m.kcal} kcal · P ${m.p}g · C ${m.c}g · F ${m.f}g</div>
              </div>
            </button>
          `).join('')}
        </div>
      ` : ''}

      ${vqlDraft.habitUpdates.length > 0 ? `
        <div class="space-y-1.5">
          <div class="text-[11px] font-semibold text-zinc-300">⚡ Habits (${selectedHabits.length}/${vqlDraft.habitUpdates.length})</div>
          ${vqlDraft.habitUpdates.map((h, idx) => `
            <button type="button" onclick="toggleVqlDraftItem('habit', ${idx})"
              class="w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-xs transition ${
                h.checked
                  ? 'bg-zinc-900 border-emerald-500/40 text-white'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-500 opacity-60'
              }">
              <span class="truncate">${h.checked ? '☑' : '☐'} ${escapeHtmlAttr(h.label)}</span>
              ${habitBadge(h.value)}
            </button>
          `).join('')}
        </div>
      ` : ''}

      <button type="button" onclick="applyVoiceQuickLogDraft()" ${totalSelected === 0 ? 'disabled' : ''}
        class="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-zinc-950 font-semibold text-xs transition">
        ✓ Ausgewählte übernehmen (${totalSelected})
      </button>
    </div>
  `;
  previewEl.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
}

function applyVoiceQuickLogDraft() {
  if (!vqlDraft) return;
  if (!confirmPastDayEdit()) return;
  const log = ensureDayLog(state.selectedDate);
  const now = Date.now();
  let mealCount = 0;
  let habitCount = 0;

  vqlDraft.meals.filter(m => m.checked).forEach((m, idx) => {
    log.entries.push({
      id: 'ent_' + (now + idx),
      name: `${m.name} (${m.grams}g)`,
      kcal: m.kcal,
      p: m.p,
      c: m.c,
      f: m.f
    });
    invHook(log, [{ name: m.name, grams: m.grams }]);
    mealCount++;
  });

  vqlDraft.habitUpdates.filter(h => h.checked).forEach(h => {
    if (h.target === 'badHabit:alcohol') {
      log.badHabits.alcohol = h.value;
      habitCount++;
    } else if (h.target === 'badHabit:nicotine') {
      log.badHabits.cigarettes = h.value;
      log.badHabits.vape = h.value;
      habitCount++;
    } else if (h.target === 'badHabit:cigarettes') {
      log.badHabits.cigarettes = h.value;
      habitCount++;
    } else if (h.target === 'badHabit:vape') {
      log.badHabits.vape = h.value;
      habitCount++;
    } else if (h.target.startsWith('routine:')) {
      const rKey = h.target.slice(8);
      if (Object.prototype.hasOwnProperty.call(log.routines, rKey)) {
        log.routines[rKey] = h.value === 'yes';
        habitCount++;
      }
    } else if (h.target.startsWith('custom:')) {
      const cId = h.target.slice(7);
      const ch = getCustomHabitById(cId);
      if (ch) {
        log.customHabits[cId] = ch.type === 'avoid' ? h.value : (h.value === 'yes');
        habitCount++;
      }
    }
  });

  if (mealCount === 0 && habitCount === 0) return;
  vqlDraft = null;
  saveState();
  closeModal();
  render();
  const parts = [];
  if (mealCount > 0) parts.push(`${mealCount} Mahlzeit${mealCount === 1 ? '' : 'en'}`);
  if (habitCount > 0) parts.push(`${habitCount} Habit${habitCount === 1 ? '' : 's'}`);
  showToast(`✓ ${parts.join(' & ')} übernommen`);
}

// ---------- KI-SPRACHDIKTAT FÜR REZEPTE (GEMINI AUDIO & TEXT) ----------
let voiceRecipeAppendMode = false;
let voiceMediaRecorder = null;
let voiceAudioStream = null;
let voiceAudioChunks = [];
let voiceRecTimer = null;
let voiceRecSeconds = 0;

function stopVoiceRecipeStreamOnly() {
  clearInterval(voiceRecTimer);
  voiceRecTimer = null;
  if (voiceMediaRecorder && voiceMediaRecorder.state !== 'inactive') {
    try { voiceMediaRecorder.onstop = null; voiceMediaRecorder.stop(); } catch (e) {}
  }
  voiceMediaRecorder = null;
  if (voiceAudioStream) {
    voiceAudioStream.getTracks().forEach(t => t.stop());
    voiceAudioStream = null;
  }
}

function saveVoiceGeminiKey() {
  const inp = document.getElementById('voiceGeminiKeyInput');
  if (!inp || !inp.value.trim()) return;
  localStorage.setItem(GEMINI_KEY_STORAGE, inp.value.trim());
  const det = document.getElementById('voiceKeyDetails');
  if (det) det.open = false;
  showToast(appLang === 'es' ? '✓ Clave API guardada' : '✓ Gemini API Key gespeichert');
}

function openVoiceRecipeModal(appendToCurrent = false) {
  stopVoiceRecipeStreamOnly();
  voiceRecipeAppendMode = Boolean(appendToCurrent && editingRecipe);
  const savedKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();

  openModal(`
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-base font-semibold text-white">🎙️ Rezept per Sprache erfassen</h3>
          <p class="text-[11px] text-zinc-400">Zutaten & Mengen einfach vorlesen – Gemini baut das Rezept</p>
        </div>
        <button onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <details id="voiceKeyDetails" ${savedKey ? '' : 'open'} class="bg-zinc-950 border border-border rounded-2xl px-3 py-2">
        <summary class="cursor-pointer text-xs text-zinc-400 select-none">🔑 Gemini API Key konfigurieren</summary>
        <div class="flex gap-2 mt-2">
          <input id="voiceGeminiKeyInput" type="password" value="${savedKey}" placeholder="AIzaSy..."
            class="flex-1 px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-white" />
          <button type="button" onclick="saveVoiceGeminiKey()" class="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-white font-medium">
            Speichern
          </button>
        </div>
        <div class="pt-2">${renderGeminiKeyGuideTrigger('Wie bekomme ich einen kostenlosen Gemini Key?')}</div>
      </details>

      <div class="rounded-2xl bg-zinc-900/90 border border-border p-4 text-center space-y-3">
        <div id="voiceRecStatus" class="text-xs text-zinc-300">
          Beispiel: „Protein-Bowl mit 150 Gramm Hähnchen, 80 Gramm Reis, 150 Gramm Brokkoli und 10 Gramm Olivenöl“
        </div>
        <div id="voiceRecTimerBadge" class="hidden text-lg font-mono font-bold text-rose-400 animate-pulse">00:00</div>
        <button id="voiceRecMainBtn" type="button" onclick="toggleVoiceRecipeRecording()"
          class="w-full py-3.5 rounded-2xl bg-violet-500 hover:bg-violet-400 text-zinc-950 font-bold text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-violet-500/20">
          <span>🎙️</span><span>Aufnahme starten</span>
        </button>
      </div>

      <div class="space-y-2 pt-1 border-t border-border">
        <label class="text-[11px] text-zinc-400 block">Oder als Text eingeben / ergänzen:</label>
        <textarea id="voiceRecipeTextInput" rows="2" placeholder="z. B. Protein-Pfannkuchen: 80g Haferflocken, 2 Eier, 150g Magerquark, 1 Banane"
          class="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-violet-500"></textarea>
        <button id="voiceTextSubmitBtn" type="button" onclick="submitVoiceRecipeToGemini(null, null)"
          class="w-full py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 font-semibold text-xs transition">
          ✨ Aus Text erstellen
        </button>
      </div>

      <div id="voiceRecipeError" class="hidden text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2"></div>
    </div>
  `);
}

function pickSupportedAudioMime() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return '';
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c)) return c;
  }
  return '';
}

async function toggleVoiceRecipeRecording() {
  const errEl = document.getElementById('voiceRecipeError');
  if (errEl) errEl.classList.add('hidden');

  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) {
    const det = document.getElementById('voiceKeyDetails');
    if (det) det.open = true;
    if (errEl) {
      errEl.textContent = appLang === 'es'
        ? 'Guarda primero tu clave API de Gemini arriba.'
        : 'Bitte zuerst oben deinen Gemini API Key speichern.';
      errEl.classList.remove('hidden');
    }
    return;
  }

  // Falls Aufnahme bereits läuft -> stoppen & direkt auswerten!
  if (voiceMediaRecorder && voiceMediaRecorder.state === 'recording') {
    clearInterval(voiceRecTimer);
    const btn = document.getElementById('voiceRecMainBtn');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span>⏳</span><span>${appLang === 'es' ? 'Gemini está creando la receta...' : 'Gemini erstellt Rezept...'}</span>`;
    }
    voiceMediaRecorder.stop();
    return;
  }

  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error(appLang === 'es' ? 'Micrófono no disponible en este navegador.' : 'Mikrofon wird in diesem Browser nicht unterstützt.');
    }
    voiceAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = pickSupportedAudioMime();
    voiceAudioChunks = [];
    voiceMediaRecorder = mime ? new MediaRecorder(voiceAudioStream, { mimeType: mime }) : new MediaRecorder(voiceAudioStream);

    voiceMediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) voiceAudioChunks.push(ev.data);
    };

    voiceMediaRecorder.onstop = async () => {
      const actualMime = (voiceMediaRecorder && voiceMediaRecorder.mimeType) || mime || 'audio/webm';
      if (voiceAudioStream) {
        voiceAudioStream.getTracks().forEach(t => t.stop());
        voiceAudioStream = null;
      }
      voiceMediaRecorder = null;
      const blob = new Blob(voiceAudioChunks, { type: actualMime });
      if (!blob.size) return;
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || '').split(',')[1] || '');
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      await submitVoiceRecipeToGemini(base64, actualMime.split(';')[0]);
    };

    voiceMediaRecorder.start();
    voiceRecSeconds = 0;
    const timerBadge = document.getElementById('voiceRecTimerBadge');
    const statusEl = document.getElementById('voiceRecStatus');
    const mainBtn = document.getElementById('voiceRecMainBtn');
    if (timerBadge) {
      timerBadge.textContent = '00:00';
      timerBadge.classList.remove('hidden');
    }
    if (statusEl) {
      statusEl.textContent = appLang === 'es'
        ? '🔴 Grabando… Di el nombre de la receta y los ingredientes con sus gramos.'
        : '🔴 Aufnahme läuft… Sprich Rezeptname und Zutaten mit Mengenangaben ein.';
    }
    if (mainBtn) {
      mainBtn.className = 'w-full py-3.5 rounded-2xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-rose-500/25';
      mainBtn.innerHTML = `<span>⏹</span><span>${appLang === 'es' ? 'Detener y crear receta' : 'Stopp & Rezept erstellen'}</span>`;
    }

    voiceRecTimer = setInterval(() => {
      voiceRecSeconds++;
      const mm = String(Math.floor(voiceRecSeconds / 60)).padStart(2, '0');
      const ss = String(voiceRecSeconds % 60).padStart(2, '0');
      const tb = document.getElementById('voiceRecTimerBadge');
      if (tb) tb.textContent = `${mm}:${ss}`;
    }, 1000);
  } catch (err) {
    stopVoiceRecipeStreamOnly();
    if (errEl) {
      errEl.textContent = (appLang === 'es' ? 'Error de micrófono: ' : 'Mikrofon-Fehler: ') + (err.message || err);
      errEl.classList.remove('hidden');
    }
  }
}

async function submitVoiceRecipeToGemini(audioBase64, audioMimeType) {
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  const errEl = document.getElementById('voiceRecipeError');
  const textNote = (document.getElementById('voiceRecipeTextInput')?.value || '').trim();
  const mainBtn = document.getElementById('voiceRecMainBtn');
  const txtBtn = document.getElementById('voiceTextSubmitBtn');

  if (errEl) errEl.classList.add('hidden');
  if (!apiKey) {
    const det = document.getElementById('voiceKeyDetails');
    if (det) det.open = true;
    if (errEl) {
      errEl.textContent = appLang === 'es'
        ? 'Guarda primero tu clave API de Gemini arriba.'
        : 'Bitte zuerst oben deinen Gemini API Key speichern.';
      errEl.classList.remove('hidden');
    }
    return;
  }
  if (!audioBase64 && !textNote) {
    if (errEl) {
      errEl.textContent = appLang === 'es'
        ? 'Graba un audio o escribe los ingredientes abajo.'
        : 'Bitte zuerst eine Sprachaufnahme starten oder unten Text eingeben.';
      errEl.classList.remove('hidden');
    }
    return;
  }

  if (mainBtn) mainBtn.disabled = true;
  if (txtBtn) {
    txtBtn.disabled = true;
    txtBtn.textContent = appLang === 'es' ? '⏳ Creando receta...' : '⏳ Erstelle Rezept...';
  }

  const targetLang = appLang === 'es' ? 'Spanisch (Español)' : 'Deutsch';
  const promptText = `Du bist ein präziser Rezept-Assistent für eine Ernährungs-App. Extrahiere aus der gesprochenen Aufnahme${textNote ? ` bzw. dem Text ("${textNote}")` : ''} ein vollständiges Rezept mit allen genannten Zutaten.
WICHTIGE REGELN:
1. Benenne "recipeName" passend und prägnant auf ${targetLang} (falls kein Rezeptname genannt wurde, leite einen passenden Namen aus den Zutaten ab).
2. Benenne jede Zutat ("name") klar auf ${targetLang} (bei Stückzahlen z. B. "Eier (2 Stk.)" oder "Banane (1 Stk.)").
3. "grams" ist das tatsächliche Portionsgewicht dieser Zutat im Rezept in Gramm (wandle Stück, EL, TL, Becher, ml realistisch in Gramm um, z. B. 1 Ei = 55g, 1 EL Öl = 10g, 1 Banane = 120g).
4. ACHTUNG: "kcal100", "p100", "c100" und "f100" müssen zwingend die realistischen Nährwerte PRO 100 GRAMM des jeweiligen Lebensmittels sein (NICHT auf "grams" hochgerechnet!), da die App selbst mit (grams / 100) multipliziert.`;

  const parts = [{ text: promptText }];
  if (audioBase64) {
    parts.push({
      inlineData: {
        mimeType: audioMimeType || 'audio/webm',
        data: audioBase64
      }
    });
  }

  const modelsToTry = GEMINI_MODELS_TO_TRY;
  const requestBody = JSON.stringify({
    contents: [{ parts }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object',
        properties: {
          recipeName: { type: 'string' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                grams: { type: 'number' },
                kcal100: { type: 'number' },
                p100: { type: 'number' },
                c100: { type: 'number' },
                f100: { type: 'number' }
              },
              required: ['name', 'grams', 'kcal100', 'p100', 'c100', 'f100']
            }
          }
        },
        required: ['recipeName', 'items']
      }
    }
  });

  try {
    let res = null;
    let lastError = 'Unbekannter Fehler';
    for (const model of modelsToTry) {
      const controller = new AbortController();
      let timedOut = false;
      const timeoutId = setTimeout(() => {
        timedOut = true;
        try { controller.abort(); } catch (e) {}
      }, GEMINI_FETCH_TIMEOUT_MS);
      try {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
          signal: controller.signal
        });
      } catch (fetchErr) {
        clearTimeout(timeoutId);
        if (timedOut) {
          lastError = `Zeitüberschreitung bei ${model}`;
          res = null;
          continue;
        }
        throw fetchErr;
      } finally {
        clearTimeout(timeoutId);
      }
      if (res.ok) break;
      const errData = await res.json().catch(() => ({}));
      lastError = errData.error?.message || `HTTP ${res.status}`;
      if (![404, 429, 500, 502, 503, 504].includes(res.status)) throw new Error(lastError);
      res = null;
    }
    if (!res) { geminiFlushQuotaNotice(); throw new Error(lastError); }

    const result = await res.json();
    const rawJson = extractGeminiJsonText(result);
    const data = JSON.parse(rawJson);
    const now = Date.now();
    const newItems = (data.items || []).map((it, idx) => ({
      id: 'it_' + (now + idx),
      name: String(it.name || 'Zutat').trim(),
      grams: Math.max(1, Math.round(Number(it.grams) || 100)),
      kcal100: Math.max(0, Math.round(Number(it.kcal100) || 0)),
      p100: Math.max(0, Math.round((Number(it.p100) || 0) * 10) / 10),
      c100: Math.max(0, Math.round((Number(it.c100) || 0) * 10) / 10),
      f100: Math.max(0, Math.round((Number(it.f100) || 0) * 10) / 10)
    }));

    if (!newItems.length) {
      throw new Error(appLang === 'es' ? 'No se detectaron ingredientes.' : 'Es wurden keine Zutaten erkannt.');
    }

    if (voiceRecipeAppendMode && editingRecipe) {
      editingRecipe.items.push(...newItems);
      if ((!editingRecipe.name || editingRecipe.name === 'Neues Rezept' || editingRecipe.name === 'Nueva receta') && data.recipeName) {
        editingRecipe.name = data.recipeName.trim();
      }
    } else {
      editingRecipe = {
        id: 'rec_' + now,
        name: (data.recipeName || (appLang === 'es' ? 'Nueva receta' : 'Neues Rezept')).trim(),
        items: newItems
      };
    }

    currentTab = 'food';
    closeModal();
    render();
    showToast(appLang === 'es'
      ? `✓ ${newItems.length} ingredientes añadidos por voz`
      : `✓ ${newItems.length} Zutaten per Sprache übernommen`);
  } catch (err) {
    if (errEl) {
      errEl.textContent = (appLang === 'es' ? 'Error en el análisis: ' : 'Fehler bei der Auswertung: ') + (err.message || err);
      errEl.classList.remove('hidden');
    }
    if (mainBtn) {
      mainBtn.disabled = false;
      mainBtn.className = 'w-full py-3.5 rounded-2xl bg-violet-500 hover:bg-violet-400 text-zinc-950 font-bold text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-violet-500/20';
      mainBtn.innerHTML = `<span>🎙️</span><span>${appLang === 'es' ? 'Iniciar grabación' : 'Aufnahme starten'}</span>`;
    }
    if (txtBtn) {
      txtBtn.disabled = false;
      txtBtn.textContent = appLang === 'es' ? '✨ Crear desde texto' : '✨ Aus Text erstellen';
    }
  }
}

// ---------- SPRACHWECHSEL (DE ⇄ ES) ----------
const ES_EXACT = {
  // Header & Navigation
  '← Zurück': '← Volver',
  'Kalorien · Rezepte · Habits': 'Calorías · Recetas · Hábitos',
  'Daten sichern / wiederherstellen': 'Guardar / restaurar datos',
  'Backup': 'Copia',
  'Heute': 'Hoy',
  // Tabs & Heute-Kacheln
  'Tabs & Heute anpassen': 'Personalizar pestañas y Hoy',
  'Tabs & Kacheln anpassen': 'Personalizar pestañas y tarjetas',
  'Blende Tabs aus und lege ihre Reihenfolge fest. Der Heute-Tab zeigt nur Kacheln für aktive Tabs und Tracker.': 'Oculta pestañas y define su orden. La pestaña Hoy solo muestra tarjetas de las pestañas y los trackers activos.',
  'Tabs': 'Pestañas',
  'Tracker auf Heute': 'Trackers en Hoy',
  'Kalorien & Makros': 'Calorías y macros',
  'Tagesbilanz mit Fortschritt': 'Balance diario con progreso',
  'Trinkmenge mit +250-ml-Schnellbutton': 'Cantidad bebida con botón rápido +250 ml',
  'Aktuelles Gewicht und Trend': 'Peso actual y tendencia',
  'Startseite – immer sichtbar': 'Página de inicio – siempre visible',
  'Nach oben': 'Hacia arriba',
  'Nach unten': 'Hacia abajo',
  'Übersicht': 'Resumen',
  'Zurück zur Übersicht': 'Volver al resumen',
  'Alle Kacheln sind ausgeblendet.': 'Todas las tarjetas están ocultas.',
  'Zurücksetzen': 'Restablecer',
  'erfasst': 'registrados',
  'drüber': 'de más',
  'übrig': 'restantes',
  'diese Woche': 'esta semana',
  'Noch kein Training': 'Aún sin entrenamiento',
  'Noch kein Eintrag': 'Aún sin registro',
  'Keine Habits aktiv': 'Ningún hábito activo',
  'Einkaufsliste leer': 'Lista de la compra vacía',
  'auf der Einkaufsliste': 'en la lista de la compra',
  'Lädt…': 'Cargando…',
  'Gestern': 'Ayer',
  'Food': 'Comida',
  'Sport': 'Deporte',
  'Habits': 'Hábitos',
  'Bilanz': 'Balance',
  'Wasser': 'Agua',
  'Rückblick': 'Resumen',
  'Aktionen': 'Acciones',
  'Snacks': 'Snacks',
  'Rezepte': 'Recetas',
  'Start': 'Inicio',
  'Wochenziel': 'Meta semanal',
  'Leistungen': 'Marcas',
  'Übungen': 'Ejercicios',
  'Fortschritt': 'Progreso',
  'Heatmap': 'Mapa',
  'Routinen': 'Rutinas',
  'Insights': 'Análisis',
  'Konsum': 'Consumo',
  'Körperwerte': 'Valores corporales',
  'Anpassen': 'Ajustar',
  'Schließen': 'Cerrar',
  'Details': 'Detalles',
  'Später': 'Más tarde',
  'OK': 'OK',

  // Dashboard, Tagesbilanz, Restbudget-Matcher & Wochen-Rückblick
  'Schnell-Check': 'Chequeo rápido',
  'Details →': 'Detalles →',
  'Gym / Krafttraining': 'Gym / Fuerza',
  'Laufen': 'Correr',
  'Surfen / Mobility': 'Surf / Movilidad',
  "Optionaler Hinweis (z. B. 'in 1 EL Olivenöl gebraten' oder nur Text)": "Nota opcional (ej. 'frito con 1 cda de aceite' o solo texto)",
  'Tagesbilanz': 'Balance diario',
  'Gewicht & Körperwerte': 'Peso y valores corporales',
  '+ Mahlzeit': '+ Comida',
  '✓ Bedarf erreicht': '✓ Objetivo alcanzado',
  'Grenze:': 'Límite:',
  'Restbudget-Matcher': 'Sugerencias para tu saldo',
  'Top': 'Top',
  'Protein-Boost': 'Extra proteína',
  'Punktlandung': 'Ajuste exacto',
  'Kombi-Tipp': 'Combo ideal',
  'Rezept + Snack': 'Receta + Snack',
  '½ Portion': '½ ración',
  '1 Portion': '1 ración',
  'Rezept': 'Receta',
  'Snack': 'Snack',
  '+ Loggen': '+ Registrar',
  '+ Kombi': '+ Combo',
  'Offen': 'Libre',
  'Drüber': 'Exceso',
  '+ Mahlzeit loggen': '+ Registrar comida',
  'Zum Food-Tab': 'Ir a Comida',
  '✓ Tagesbudget bereits optimal erreicht': '✓ Presupuesto diario ya cubierto',
  'Noch einmal loggen': 'Registrar de nuevo',
  '+ Noch einmal loggen': '+ Registrar de nuevo',
  'Mahlzeit-Eintrag': 'Registro de comida',
  'Schneller Snack': 'Snack rápido',
  'Werte oder Namen bearbeiten': 'Editar nombre o valores',
  '✓ Änderungen speichern': '✓ Guardar cambios',
  'Als Rezept speichern': 'Guardar como receta',
  'Zu Schnellerfassung ›': 'Ir a Captura rápida ›',
  'Eintrag aus Tagesbilanz entfernen': 'Quitar del balance diario',
  'Wochen-Rückblick': 'Resumen semanal',
  '7-Tage-Rückblick': 'Resumen de 7 días',
  // Adaptiver Verbrauch
  'Adaptiver Verbrauch': 'Gasto adaptativo',
  'Info zum adaptiven Verbrauch': 'Info sobre el gasto adaptativo',
  'Verbrauch': 'Gasto',
  'Geschätzt': 'Estimado',
  'Formel': 'Fórmula',
  'Differenz': 'Diferencia',
  'Noch zu wenig Daten': 'Aún hay pocos datos',
  'Die Messungen müssen mind. 10 Tage auseinander liegen.': 'Las mediciones deben abarcar al menos 10 días.',
  'Für ein belastbares Ergebnis sollten mind. 70 % der Tage geloggt sein.': 'Para un resultado fiable, al menos el 70 % de los días deben estar registrados.',
  'Sobald genug Daten da sind, berechnet die App deinen echten Verbrauch aus Essen und Gewichtstrend.': 'Cuando haya suficientes datos, la app calcula tu gasto real a partir de la comida y la tendencia de peso.',
  'Die Daten ergeben keinen plausiblen Wert.': 'Los datos no dan un valor plausible.',
  'Prüfe, ob Mahlzeiten oder Gewichte falsch erfasst wurden.': 'Comprueba si hay comidas o pesos mal registrados.',
  'Deine Formel passt gut zu deinem echten Verbrauch.': 'Tu fórmula encaja bien con tu gasto real.',
  'Dein echter Verbrauch liegt höher als die Formel annimmt.': 'Tu gasto real es mayor de lo que supone la fórmula.',
  'Dein echter Verbrauch liegt niedriger als die Formel annimmt.': 'Tu gasto real es menor de lo que supone la fórmula.',
  'Die Formel (Grundumsatz × Aktivitätsfaktor) ist nur eine Schätzung. Hier wird dein echter Verbrauch aus deinen eigenen Daten zurückgerechnet.': 'La fórmula (metabolismo basal × factor de actividad) es solo una estimación. Aquí se calcula tu gasto real a partir de tus propios datos.',
  'Echter Verbrauch = durchschnittlich gegessene Kalorien − Gewichtstrend × 7.700 kcal pro kg.': 'Gasto real = calorías medias ingeridas − tendencia de peso × 7.700 kcal por kg.',
  'Es zählen nur Tage mit mind. 800 kcal Eintrag. Der Gewichtstrend ist eine Gerade durch deine Messungen der letzten 28 Tage. Je mehr Tage und Messungen, desto genauer.': 'Solo cuentan los días con al menos 800 kcal registradas. La tendencia de peso es una recta a través de tus mediciones de los últimos 28 días. Cuantos más días y mediciones, más preciso.',
  'Der Vorschlag ändert nur deinen Aktivitätsfaktor im Profil. Du entscheidest, ob du ihn übernimmst.': 'La propuesta solo cambia tu factor de actividad en el perfil. Tú decides si lo aplicas.',
  'Aktuelle 7 Tage': 'Últimos 7 días',
  '‹ Vorwoche': '‹ Sem. ant.',
  'Nächste ›': 'Siguiente ›',
  'Ø Kalorien': 'Ø Calorías',
  'Training': 'Entreno',
  'Wasser & Habits': 'Agua y hábitos',
  'keine Daten': 'sin datos',
  'keine Messung': 'sin medición',
  'Training & Kraft': 'Entreno y fuerza',
  'Aktive Tage': 'Días activos',
  'Sätze': 'Series',
  'Ø Wasser': 'Ø Agua',
  '7-Tage-Quote': 'Tasa 7 días',
  'Fazit:': 'Conclusión:',
  'Noch offen': 'Sin registros',
  'pro Tag': 'al día',
  'Ziel': 'Meta',
  '✓ Ziel erreicht': '✓ Meta cumplida',
  '💧 Wasser-Tagesziel': '💧 Objetivo diario de agua',
  'Wähle dein tägliches Flüssigkeitsziel': 'Elige tu objetivo diario de líquidos',
  '✓ Ziel speichern': '✓ Guardar objetivo',

  // + Mahlzeit Quick-Log
  'Schnell': 'Rápido',
  'Manuell': 'Manual',
  'Top-Mahlzeiten (häufig geloggt)': 'Comidas frecuentes',
  'Schnellerfassung': 'Captura rápida',
  'Info zu Schnellerfassung': 'Info sobre Captura rápida',
  'Foto per KI': 'Foto con IA',
  'Foto aus Galerie wählen': 'Elegir foto de la galería',
  'Scan': 'Escanear',
  'KI': 'IA',
  '✓ Eintrag speichern': '✓ Guardar entrada',
  'Noch keine gespeicherten Mahlzeiten von gestern oder Favoriten.': 'Aún no hay comidas de ayer ni favoritas.',
  'Noch keine eigenen Rezepte angelegt.': 'Aún no has creado recetas.',

  // Profil, Erststart, Beruf & Tagesziele
  'Mein Profil': 'Mi perfil',
  'Pause': 'Pausa',
  'Wie sichere ich meine Daten?': '¿Cómo guardo mis datos?',
  'Backup & Sync': 'Copia y sincronización',
  'Hell / Dunkel': 'Claro / Oscuro',
  'Kein Sync-Key hinterlegt – neue Daten werden nicht gesichert.': 'Sin clave de sincronización: los datos nuevos no se guardan en la nube.',
  '📷 Foto wählen': '📷 Elegir foto',
  'Vergrößern': 'Ampliar',
  'Foto entfernen': 'Quitar foto',
  'Profilfoto vergrößern': 'Ampliar foto de perfil',
  'Kein Profilfoto hinterlegt': 'Sin foto de perfil',
  'Körperdaten': 'Datos corporales',
  'Körperprofil': 'Perfil corporal',
  'Männlich': 'Masculino',
  'Weiblich': 'Femenino',
  'Alter (Jahre)': 'Edad (años)',
  'Größe (cm)': 'Altura (cm)',
  'Gewicht aktuell (kg)': 'Peso actual (kg)',
  'Alltagsfaktor': 'Factor de actividad',
  'Ein neues Gewicht wird als heutiger Eintrag gespeichert.': 'Un peso nuevo se guarda como registro de hoy.',
  'Beruf & Alltag': 'Profesión y rutina',
  'Beruf (optional), z. B. Softwareentwickler': 'Profesión (opcional), ej. desarrollador',
  'Wie aktiv ist dein Arbeitsalltag? Das bestimmt den Alltagsfaktor für den Kalorienbedarf.': '¿Qué tan activo es tu día laboral? Esto define tu factor de actividad.',
  'Sitzend': 'Sedentario',
  'Büro, Homeoffice, Fahrer': 'Oficina, teletrabajo, conductor',
  'Büro / Remote': 'Oficina / Remoto',
  'Sitzend, Wege zu Fuß': 'Sentado, caminatas cortas',
  'Viel stehend/gehend (Handel, Pflege)': 'Mucho tiempo de pie/caminando',
  'Sehr aktiv': 'Muy activo',
  'Körperliche Arbeit (Handwerk, Bau)': 'Trabajo físico intenso',
  '✓ Profil speichern': '✓ Guardar perfil',
  'Kalorien- & Makroziele anpassen →': 'Ajustar calorías y macros →',
  'Profil & Tagesziele': 'Perfil y objetivos diarios',
  'Profil & Ziele anpassen': 'Ajustar perfil y objetivos',
  'Ziel-Offset (kcal)': 'Ajuste calórico (kcal)',
  'Erhalt': 'Mantener',
  'Makro-Ziele (g / Tag)': 'Objetivos de macros (g / día)',
  'Auto berechnen': 'Calcular auto',
  '✓ Profil & Ziele speichern': '✓ Guardar perfil y objetivos',
  'Willkommen bei Ember': 'Bienvenido a Ember',
  'Kurz zu dir – daraus berechnen wir Grundumsatz, Tagesbedarf und Makros.': 'Cuéntanos sobre ti para calcular tu gasto diario y macros.',
  'Bitte alle Werte ausfüllen': 'Completa todos los campos',
  'Los geht’s': 'Empezar',
  "Los geht's": 'Empezar',

  // Sync-Info & Erinnerungen & Gemini Key
  'ℹ️ Deine Daten sichern': 'ℹ️ Protege tus datos',
  '✓ Persönlicher Key hinterlegt – deine Daten werden mit der Cloud abgeglichen.': '✓ Clave personal guardada: tus datos se sincronizan con la nube.',
  '⚠️ Aktuell kein Key hinterlegt – deine Daten liegen nur in diesem Browser.': '⚠️ Sin clave configurada: tus datos solo están en este navegador.',
  'Backup öffnen': 'Abrir copia',
  'Key jetzt einrichten': 'Configurar clave',
  'Jetzt senden': 'Enviar ahora',
  'Erinnerungen & Hinweise': 'Recordatorios y avisos',
  'Einstellungen': 'Ajustes',
  'So bekommst du deinen Gemini API-Key': 'Cómo obtener tu clave API de Gemini',
  'Kostenlos in ca. 1 Minute · Einmalig einrichten': 'Gratis en aprox. 1 minuto · Configuración única',
  'Wie bekomme ich einen kostenlosen Gemini Key?': '¿Cómo obtengo una clave Gemini gratis?',
  'Woher bekomme ich den Key?': '¿Dónde consigo la clave?',
  'Gemini Key · Info': 'Clave Gemini · Info',
  'Gemini Key eingerichtet · Info': 'Clave Gemini activa · Info',
  'Gemini Key benötigt · So geht’s': 'Se requiere clave Gemini · Ver guía',
  'Gemini KI aktiv · Key-Info': 'IA Gemini activa · Info clave',
  'Optional: Gemini Key für freie Sprache (Anleitung)': 'Opcional: clave Gemini para voz libre (guía)',
  'Google AI Studio öffnen ↗': 'Abrir Google AI Studio ↗',
  'Gemini API-Key direkt hier speichern': 'Guardar clave API de Gemini aquí',
  'Gespeicherter Gemini API-Key (ändern)': 'Clave API de Gemini guardada (cambiar)',
  'Protein': 'Proteína',
  'Carbs': 'Carbohidratos',
  'Fett': 'Grasa',
  'Kalorien': 'Calorías',
  'Berechnung des Tagesbedarfs anzeigen': 'Mostrar cálculo del gasto diario',
  'Info zur Berechnung des Tagesbedarfs': 'Info sobre el cálculo del gasto diario',
  'Berechnung Tagesbedarf': 'Cálculo del gasto diario',
  'Grundumsatz (BMR)': 'Metabolismo basal (BMR)',
  'Alltagsbedarf (Basis)': 'Gasto cotidiano (base)',
  'Ziel-Offset (Defizit / Überschuss)': 'Ajuste de objetivo (déficit / superávit)',
  'Tagesbedarf gesamt': 'Gasto diario total',
  'Verstanden': 'Entendido',
  'Eintrag löschen': 'Eliminar entrada',

  // Kalorien- & Makro-Verlauf
  'Kalorien- & Makro-Verlauf': 'Historial de calorías y macros',
  'Aufnahme (P/C/F) vs. Tagesverbrauch': 'Ingesta (P/C/G) vs. gasto diario',
  'Aufnahme:': 'Ingesta:',
  'Verbrauch:': 'Gasto:',
  'Verbrauch': 'Gasto',
  'Keine Mahlzeiten': 'Sin comidas',
  'Öffnen': 'Abrir',
  'Ø Protein': 'Ø Proteína',
  'Ø Carbs': 'Ø Carbos',
  'Ø Fett': 'Ø Grasa',
  '7T': '7D',
  '14T': '14D',
  '30T': '30D',
  '90T': '90D',
  '1J': '1A',
  '5J': '5A',

  // Körperwerte & FitDays
  'FitDays CSV': 'CSV FitDays',
  '30T-Pflege': 'Edición 30D',
  '+ Gewicht': '+ Peso',
  'Aktuelles Gewicht': 'Peso actual',
  'Körperfett': 'Grasa corporal',
  'Smartwaage': 'Báscula inteligente',
  'Muskelmasse': 'Masa muscular',
  'Bio-Alter': 'Edad bio.',
  'Stoffwechsel': 'Metabolismo',
  'Gewicht': 'Peso',
  'Biol. Alter': 'Edad biol.',
  'BMI': 'IMC',
  'Subkutanfett': 'Grasa subcutánea',
  'Viszeralfett': 'Grasa visceral',
  'Körperwasser': 'Agua corporal',
  'Skelettmuskel': 'Músculo esquelético',
  'Knochenmasse': 'Masa ósea',
  'Herzfrequenz': 'Frecuencia cardíaca',
  'Herzindex': 'Índice cardíaco',
  'Basis': 'Base',
  'Muskel & Wasser': 'Músculo y agua',
  'Herz & Stoffwechsel': 'Corazón y metabolismo',
  'Einzelne Kennzahlen wählen': 'Elegir métricas individuales',
  'Kennzahlen im Chart': 'Métricas en el gráfico',
  'Fertig': 'Listo',
  '(fortg.)': '(est.)',
  'Körperwerte eintragen': 'Registrar valores corporales',
  'Datum der Messung': 'Fecha de medición',
  'Datum': 'Fecha',
  'Gewicht (kg)': 'Peso (kg)',
  'Körperfett (%)': 'Grasa corporal (%)',
  'Muskelmasse (kg)': 'Masa muscular (kg)',
  'Biologisches Alter (Jahre)': 'Edad biológica (años)',
  'Speichern (Enter)': 'Guardar (Enter)',
  '30-Tage-Schnellpflege (FitDays)': 'Edición rápida 30 días (FitDays)',
  'Excel-Bereich kopieren & in beliebige Startzelle einfügen (Strg+V)': 'Copia celdas de Excel y pégalas en cualquier casilla (Ctrl+V)',
  '📂 FitDays-Exportdatei direkt importieren (.csv / .xls)': '📂 Importar archivo FitDays (.csv / .xls)',
  'Fett %': '% Grasa',
  'Muskel': 'Músculo',
  'Alter': 'Edad',
  'Protein (g)': 'Proteína (g)',
  'Carbs (g)': 'Carbohidratos (g)',
  'Fett (g)': 'Grasa (g)',
  'P (g)': 'P (g)',
  'C (g)': 'C (g)',
  'F (g)': 'G (g)',
  'Name': 'Nombre',
  'Titel': 'Título',
  'Notiz': 'Nota',
  'Tagesziele anpassen': 'Ajustar objetivos diarios',
  'Ziele speichern': 'Guardar objetivos',
  'Alle 30 Tage speichern (Enter)': 'Guardar los 30 días (Enter)',
  '0 = Erhalt, -300 = Defizit': '0 = mantenimiento, -300 = déficit',
  'Willkommen bei Ember 👋': 'Bienvenido a Ember 👋',
  'Was arbeitest du? (bestimmt deinen Alltagsfaktor)': '¿En qué trabajas? (define tu factor de actividad)',
  "✓ Los geht's": '✓ Empezar',
  'Aktuell getrunken': 'Bebido hoy',
  'Tagesziel': 'Objetivo diario',
  'Status': 'Estado',
  'Gläser-Übersicht (je 250 ml · antippen zum Setzen)': 'Vasos (250 ml c/u · toca para ajustar)',
  'Kohlenhydrate': 'Carbohidratos',
  'Tagesverbrauch': 'Gasto diario',
  'Cloud-Sync nicht eingerichtet': 'Sync en la nube no configurado',
  '· Dieses Gerät wird nicht mit anderen abgeglichen.': '· Este dispositivo no se sincroniza con otros.',
  'Warum?': '¿Por qué?',
  'Einrichten': 'Configurar',
  'Offline-Modus': 'Modo sin conexión',
  'Erinnerungen': 'Recordatorios',
  '✓ Alles erledigt für heute!': '✓ ¡Todo listo por hoy!',
  'Freigeben': 'Permitir',
  'Testen': 'Probar',
  'Pop-up-Hinweise aktivieren': 'Activar avisos emergentes',
  'Zusätzliche Browser-Benachrichtigungen nach Zeitplan': 'Notificaciones adicionales del navegador según horario',
  'Wasser-Erinnerung': 'Recordatorio de agua',
  'Morgen-Routinen': 'Rutinas de mañana',
  'Offene Supplements & Basics': 'Suplementos y básicos pendientes',
  'Abend-Check-in': 'Revisión nocturna',
  'Falls Mahlzeiten oder Habits fehlen': 'Si faltan comidas o hábitos',
  'Pausentimer-Signal im Training': 'Aviso de descanso en entreno',
  'Ton & Hinweis nach Ablauf der Pause': 'Sonido y aviso al terminar el descanso',
  '⚙️ Habits anpassen': '⚙️ Ajustar hábitos',
  'Standard-Karten': 'Tarjetas estándar',
  'Noch keine eigenen Habits angelegt – erstelle unten dein erstes.': 'Aún no creaste hábitos propios: añade el primero abajo.',
  '+ Eigenes Habit erstellen': '+ Crear hábito propio',
  'Tracking-Art': 'Tipo de seguimiento',
  'Aufbauen': 'Construir',
  'Positive Routine · Ja / Nein / Offen': 'Rutina positiva · Sí / No / Abierto',
  'Verzichten': 'Evitar',
  'Konsum meiden · Clean / Konsum': 'Evitar consumo · Limpio / Consumido',
  '+ Habit hinzufügen': '+ Añadir hábito',
  'Aktuell sind keine Habit-Karten aktiviert.': 'No hay tarjetas de hábitos activas.',
  '⚙️ Habits auswählen oder erstellen': '⚙️ Elegir o crear hábitos',
  'Name (z. B. 2L Wasser, Zuckerfrei, Lesen)': 'Nombre (ej. 2L agua, Sin azúcar, Leer)',

  // Food, KI, Rezepte, Snacks, Einkauf & Barcode
  'KI-Analyse': 'Análisis IA',
  'Meine Rezepte': 'Mis recetas',
  'Vorlagen auswählen, loggen oder flexibel anpassen': 'Elige plantillas, regístralas o ajústalas',
  '+ Neues Rezept': '+ Nueva receta',
  'Neues Rezept': 'Nueva receta',
  'Rezept-Baukasten': 'Editor de recetas',
  'Abbrechen': 'Cancelar',
  'Rezeptname': 'Nombre de la receta',
  '💡 Vorschlag:': '💡 Sugerencia:',
  'Entfernen': 'Quitar',
  'Zutat entfernen': 'Quitar ingrediente',
  'Gramm-Angabe übernehmen': 'Confirmar gramos',
  'Übernehmen': 'Confirmar',
  'Zutat hinzufügen': 'Añadir ingrediente',
  'Barcode scannen': 'Escanear código',
  '↻ Neu scannen': '↻ Escanear de nuevo',
  '+ Als Snack speichern': '+ Guardar como snack',
  'EAN-Code manuell eingeben…': 'Introducir código EAN manualmente…',
  'Snack eintippen (z. B. Snickers, Proteinriegel, Apfel…)': 'Buscar snack (ej. barrita proteica, manzana…)',
  'Zutat eintippen (z. B. rote Zwiebeln, Olivenöl, Tofu…)': 'Buscar ingrediente (ej. cebolla, aceite de oliva, tofu…)',
  'Artikel eingeben (z. B. Avocado, Milch, Skyr, 500g Reis…)': 'Añadir producto (ej. aguacate, leche, 500g arroz…)',
  'Bezeichnung (z. B. Skyr mit Beeren)': 'Nombre (ej. yogur con frutos rojos)',
  'Noch keine Snacks gespeichert – suche oben nach einem Snack oder scanne einen Barcode.': 'Aún no hay snacks guardados: busca uno arriba o escanea un código.',
  '⏳ Suche passende Einträge…': '⏳ Buscando coincidencias…',
  '⏳ Suche passende Zutaten…': '⏳ Buscando ingredientes…',
  '⏳ Lade weitere Online-Treffer…': '⏳ Cargando más resultados…',
  '⏳ Suche läuft…': '⏳ Buscando…',
  'Bitte mindestens 2 Zeichen eingeben.': 'Escribe al menos 2 caracteres.',
  'Bewertung': 'Valoración',
  'Tags': 'Etiquetas',
  'Tippe Tags an oder ergänze eigene Kategorien': 'Toca etiquetas o añade categorías propias',
  '+ Tag': '+ Etiqueta',
  'Eigenes Tag hinzufügen…': 'Añadir etiqueta propia…',
  'Eigenes Tag (z. B. Frühstück, Grillen…)': 'Etiqueta propia (ej. Desayuno, Parrilla…)',
  'Vegetarisch': 'Vegetariano',
  'Vegan': 'Vegano',
  'Proteinreich': 'Alto en proteína',
  'Low Carb': 'Bajo en carbos',
  'Meal Prep': 'Meal Prep',
  'Süß': 'Dulce',
  'Herzhaft': 'Salado',
  'Foto löschen': 'Eliminar foto',
  'Portionen skalieren': 'Escalar raciones',
  'Für heute planen': 'Planificar para hoy',
  'KI-Assistent fragen & Zutaten ergänzen': 'Preguntar a la IA y añadir ingredientes',
  '📸 Eigene Fotos hinzufügen': '📸 Añadir tus fotos',
  'Halte dein selbst gekochtes Gericht direkt in diesem Rezept fest.': 'Guarda una foto de tu plato directamente en esta receta.',
  'Kamera': 'Cámara',
  'Foto auswählen': 'Elegir foto',
  'Mengen anpassen': 'Ajustar cantidades',
  'Zubereitung': 'Preparación',
  'Inspiration & externe Links': 'Inspiración y enlaces externos',
  'Frage einsprechen': 'Dictar pregunta',
  '✨ KI-Rezept-Assistent': '✨ Asistente IA de recetas',
  '🔑 Gemini API Key hinterlegen': '🔑 Configurar clave API de Gemini',
  '✨ Fragen': '✨ Preguntar',
  'KI-Empfehlung': 'Recomendación IA',
  'Vorgeschlagene Zutaten zum Ergänzen': 'Ingredientes sugeridos para añadir',
  'z. B. Passt Avocado dazu? Was passt noch?': 'ej. ¿Combina con aguacate? ¿Qué más queda bien?',
  '🖼️ Fotos ansehen': '🖼️ Ver fotos',
  '▶ Video': '▶ Vídeo',
  '📅 Personalisierter Ernährungsplan': '📅 Plan de comidas personalizado',
  'Auf deine Ziele abgestimmt · direkt loggbar & Basis für deine Einkaufsliste': 'Adaptado a tus objetivos · base para tu lista de compra',
  'KI-Wochen- & Tagesplaner': 'Planificador semanal y diario con IA',
  'Wünsche einsprechen': 'Dictar preferencias',
  '🗓️ KI-Woche (7T)': '🗓️ Semana IA (7D)',
  '✨ KI-Vorschlag': '✨ Sugerencia IA',
  '⚡ Tag aus meinen bestehenden Rezepten füllen': '⚡ Rellenar día con mis recetas',
  '📖 Zum Rezept →': '📖 Ver receta →',
  'Noch nichts geplant – sprich oben deine Wünsche ein oder tippe unten auf ein Rezept.': 'Nada planificado aún: dicta tus preferencias o toca una receta abajo.',
  'Manuell hinzufügen:': 'Añadir manualmente:',
  '🛒 Einkaufsliste aus Wochenplan (7T) erstellen': '🛒 Crear lista de compra del plan (7D)',
  '🛒 Einkaufsliste': '🛒 Lista de compra',
  '🏪 Abteilungen': '🏪 Pasillos',
  'Automatisch füllen': 'Rellenar automático',
  '📅 Aus Wochenplan (7T)': '📅 Del plan semanal (7D)',
  'Rezepte antippen (Portionen summieren):': 'Toca recetas (suma raciones):',
  'Deine Einkaufsliste ist noch leer': 'Tu lista de compra está vacía',
  '📅 Aus Wochenplan': '📅 Del plan semanal',
  '📖 Rezepte wählen': '📖 Elegir recetas',
  'Antippen → direkt auf die Liste': 'Toca → añade directo a la lista',
  '📋 Kopieren': '📋 Copiar',
  'Alle löschen': 'Borrar todo',
  'Menge anpassen': 'Ajustar cantidad',
  'Gramm (g)': 'Gramos (g)',
  'Stück (Stk.)': 'Unidades (ud.)',
  'Obst & Gemüse': 'Frutas y verduras',
  'Kühlregal & Milch': 'Lácteos y refrigerados',
  'Fleisch & Fisch': 'Carne y pescado',
  'Trockenware & Backen': 'Despensa y horneado',
  'Gewürze & Öle': 'Especias y aceites',
  'Tiefkühl & Sonstiges': 'Congelados y otros',
  'Food-Ansicht anpassen': 'Personalizar vista de Comida',
  'Schnellzugriffe im Food-Tab ein- oder ausblenden': 'Mostrar u ocultar accesos rápidos en Comida',
  '📅 Ernährungsplan-Button': '📅 Botón de plan de comidas',
  'Zeigt „Plan“ oben neben Einkauf': 'Muestra «Plan» arriba junto a Compra',
  '📅 Ernährungsplan jetzt direkt öffnen': '📅 Abrir plan de comidas ahora',
  'Sprach-Quick-Log': 'Registro rápido por voz',
  'Oder kurz als Text eingeben:': 'O escríbelo como texto:',
  '✨ Aus Text erkennen': '✨ Reconocer desde texto',
  'Vorschau vor dem Speichern': 'Vista previa antes de guardar',
  'Neu aufnehmen': 'Grabar de nuevo',
  'Stopp & sofort auswerten': 'Detener y analizar',
  'z. B. 1 Snickers gegessen, Skincare erledigt, kein Nikotin': 'ej. 1 barrita, skincare listo, sin nicotina',
  'Live Food-Datenbank': 'Base de alimentos en vivo',
  'Parallele Suche in Open Food Facts & USDA FoodData Central': 'Búsqueda simultánea en Open Food Facts y USDA',
  'Gib einen Suchbegriff ein, um Live-Nährwerte pro 100g abzurufen.': 'Introduce un término para consultar valores nutricionales por 100g.',
  'Diktieren': 'Dictar',
  'Einsprechen': 'Dictar',
  '🎙️ Rezept per Sprache erfassen': '🎙️ Dictar receta por voz',
  'Zutaten & Mengen einfach vorlesen – Gemini baut das Rezept': 'Lee los ingredientes y gramos: Gemini crea la receta',
  'Aufnahme starten': 'Iniciar grabación',
  'Oder als Text eingeben / ergänzen:': 'O escríbelo / complétalo como texto:',
  'z. B. Protein-Pfannkuchen: 80g Haferflocken, 2 Eier, 150g Magerquark, 1 Banane': 'ej. Tortitas proteicas: 80g avena, 2 huevos, 150g queso fresco, 1 plátano',
  '✨ Aus Text erstellen': '✨ Crear desde texto',
  'Menge in Gramm': 'Cantidad en gramos',
  'Gramm-Angabe bestätigen': 'Confirmar gramos',
  'Bestätigen': 'Confirmar',
  '✓ Ins Rezept übernehmen': '✓ Añadir a la receta',
  'Deutsch suchen (z. B. rote Zwiebeln, Olivenöl, Tofu…)': 'Buscar alimento (ej. pollo, arroz, cebolla, avena…)',
  'Lebensmittel eingeben (z. B. Zwiebeln, Haferflocken, Quark)...': 'Escribe un alimento (ej. cebolla, avena, pollo)...',
  'Suchen': 'Buscar',
  'Speichern': 'Guardar',
  'Als Kopie': 'Como copia',
  'Heute loggen': 'Registrar hoy',
  'Rezept anpassen': 'Editar receta',
  'Rezept löschen': 'Eliminar receta',
  'Mahlzeit eintragen': 'Registrar comida',
  'Aus deinen Rezepten': 'De tus recetas',
  'Loggen': 'Registrar',
  'Schnelleingabe': 'Entrada rápida',
  'Bezeichnung (z. B. Snack)': 'Nombre (ej. snack)',
  'Eintrag speichern': 'Guardar entrada',
  'Suche läuft...': 'Buscando...',
  'Keine Treffer gefunden.': 'No se encontraron resultados.',
  'Suche in Open Food Facts & USDA...': 'Buscando en Open Food Facts y USDA...',
  'Barcode-Scanner & Portion': 'Escáner de código y porción',
  'Kamera wird gestartet…': 'Iniciando cámara…',
  'EAN-Code manuell eingeben (z. B. 4000417025005)': 'Introducir código EAN manualmente',
  'Menge (g):': 'Cantidad (g):',
  '+ Ins Tages-Log': '+ Al registro diario',
  '+ Ins Rezept': '+ A la receta',
  '✨ KI-Mahlzeit scannen': '✨ Escanear comida con IA',
  '🔑 Gemini API Key konfigurieren': '🔑 Configurar clave API de Gemini',
  '📸 Kamera': '📸 Cámara',
  '🖼️ Galerie': '🖼️ Galería',
  '✨ Jetzt analysieren': '✨ Analizar ahora',
  '✓ API Key lokal gespeichert.': '✓ Clave API guardada localmente.',
  'Bitte zuerst deinen Gemini API Key oben speichern.': 'Guarda primero tu clave API de Gemini arriba.',
  'Bitte ein Foto aufnehmen oder zumindest kurz beschreiben, was du gegessen hast.': 'Toma una foto o describe brevemente lo que comiste.',
  'Keine Zutaten mehr in der Liste.': 'No quedan ingredientes en la lista.',
  'Als Einzelzutaten': 'Por ingredientes',
  'Als 1 Gericht': 'Como 1 plato',
  '📖 Als Rezept speichern': '📖 Guardar como receta',

  // Sport, Anatomie & Live-Workout
  'Training starten': 'Iniciar entrenamiento',
  'Aus bisherigem Workout starten oder frei anlegen': 'Desde entrenamiento previo o sesión libre',
  'Freie Einheit starten': 'Iniciar sesión libre',
  'Neue Einheit': 'Nueva sesión',
  'Neu': 'Nuevo',
  '+ Neu': '+ Nuevo',
  'RepCount CSV importieren': 'Importar CSV de RepCount',
  'RepCount CSV-Import': 'Importación CSV de RepCount',
  'Importiert Workouts und vereinheitlicht Übungsnamen automatisch': 'Importa entrenamientos y unifica nombres automáticamente',
  'CSV importieren': 'Importar CSV',
  '☁️ Aus Cloud laden': '☁️ Cargar de la nube',
  'Auf diesem Gerät sind aktuell 0 Workouts gespeichert.': 'Actualmente hay 0 entrenamientos guardados en este dispositivo.',
  'Aktuelle Leistungen': 'Rendimiento actual',
  '⚙ Auswahl': '⚙ Selección',
  'KPI-Übungen anpassen': 'Personalizar ejercicios clave',
  'KPI-Übungen wählen': 'Elegir ejercicios clave',
  'Welche Übungen sollen in deiner Leistungsübersicht stehen?': '¿Qué ejercicios quieres ver en tu resumen de rendimiento?',
  'Muskel-Fokus': 'Enfoque muscular',
  'Muskel-Fokus dieser Einheit anzeigen': 'Mostrar enfoque muscular de esta sesión',
  'VORDERSEITE': 'FRONTAL',
  'RÜCKSEITE': 'ESPALDA',
  'Einheit': 'Sesión',
  'Leicht': 'Ligero',
  'Mittel': 'Medio',
  'Top-Fokus': 'Máximo foco',
  'Keine Kraftsätze in diesem Zeitraum.': 'Sin series de fuerza en este período.',
  'Sätze nach Muskelgruppe': 'Series por grupo muscular',
  'Rücken': 'Espalda',
  'Brust': 'Pecho',
  'Beine': 'Piernas',
  'Schultern': 'Hombros',
  'Trizeps': 'Tríceps',
  'Bizeps': 'Bíceps',
  'Bauch/Core': 'Abdomen/Core',
  'Sonstige': 'Otros',
  'Fortschritt & Bestleistungen': 'Progreso y récords',
  'Volumen': 'Volumen',
  'Max. Wdh.': 'Reps máx.',
  'Alle': 'Todos',
  'Verlauf': 'Historial',
  'Suche (Übung, Gym…)': 'Buscar (ejercicio, gym…)',
  'Suche nach Training oder Übung (z. B. Hygia, Dips…)': 'Buscar sesión o ejercicio (ej. press, dominadas…)',
  'Übung suchen oder neuen Namen tippen…': 'Buscar ejercicio o escribir nombre nuevo…',
  'Keine Einträge in diesem Zeitraum.': 'Sin entradas en este período.',
  'Keine passenden Workouts im Verlauf gefunden.': 'No se encontraron entrenamientos coincidentes.',
  'Als Vorlage für neues Training nutzen': 'Usar como plantilla para nuevo entreno',
  'Als Vorlage nutzen': 'Usar plantilla',
  '📋 Vorlage': '📋 Plantilla',
  '📋 Bisheriges Training als Vorlage laden': '📋 Cargar entrenamiento previo como plantilla',
  'Vorlage aus Verlauf wählen': 'Elegir plantilla del historial',
  'Bearbeiten': 'Editar',
  'Löschen': 'Eliminar',
  'Verwerfen': 'Descartar',
  'Einheit bearbeiten': 'Editar sesión',
  'Trainingsname': 'Nombre del entrenamiento',
  'Pausen-Timer': 'Temporizador de descanso',
  'Übung hinzufügen': 'Añadir ejercicio',
  'Tauschen': 'Cambiar',
  'Übung austauschen': 'Cambiar ejercicio',
  'Übung entfernen': 'Quitar ejercicio',
  'Nach oben verschieben': 'Mover arriba',
  'Nach unten verschieben': 'Mover abajo',
  'Satz': 'Serie',
  'Satz abhaken': 'Marcar serie',
  'Satz entfernen': 'Quitar serie',
  'Satz-Typ wechseln (Normal / Warm-up / Dropset)': 'Cambiar tipo de serie (Normal / Calentamiento / Dropset)',
  'Wdh.': 'Reps',
  'Sek.': 'Seg.',
  'Auto aus Timer': 'Auto del cronómetro',
  'Gefühl, Energie, Hinweise…': 'Sensaciones, energía, notas…',
  '🏁 Training beendet & speichern': '🏁 Finalizar y guardar entreno',
  'Änderungen speichern': 'Guardar cambios',
  'Übungsnamen konsolidieren': 'Unificar nombres de ejercicios',
  'Bereinigen': 'Unificar',
  'Fitness': 'Fitness',
  'Kraft · Sätze': 'Fuerza · Series',
  'Joggen': 'Correr',
  'Fußball': 'Fútbol',
  'Radfahren': 'Ciclismo',
  'Schwimmen': 'Natación',
  'Wandern': 'Senderismo',
  'Tennis': 'Tenis',
  'Basketball': 'Baloncesto',
  'Yoga': 'Yoga',
  'km · Pace': 'km · Ritmo',
  'Minuten': 'Minutos',
  'Letzte Fitness-Vorlagen': 'Últimas plantillas',
  'Alle ›': 'Todas ›',
  'Training per Sprache diktieren': 'Dictar entrenamiento por voz',
  'Freies Training starten': 'Iniciar entrenamiento libre',
  'Aus Vorlage starten': 'Iniciar desde plantilla',
  'Per Sprache diktieren': 'Dictar por voz',
  'Training starten anpassen': 'Personalizar inicio de entreno',
  'Wähle genau die Sportarten, die oben erscheinen sollen': 'Elige los deportes que quieres mostrar arriba',
  'Fitness / Krafttraining': 'Fitness / Fuerza',
  'Detail-Maske mit Übungen, Sätzen, Gewichten & Vorlagen': 'Vista detallada con ejercicios, series, pesos y plantillas',
  'Eigene Sportart hinzufügen': 'Añadir deporte propio',
  'Joggen erfassen': 'Registrar carrera',
  'Fußball erfassen': 'Registrar fútbol',
  'Radfahren erfassen': 'Registrar ciclismo',
  'Schwimmen erfassen': 'Registrar natación',
  'Wandern erfassen': 'Registrar senderismo',
  'Distanz (km)': 'Distancia (km)',
  'Zeit (min)': 'Tiempo (min)',
  'Pace (/km)': 'Ritmo (/km)',
  'Dauer (Minuten)': 'Duración (minutos)',
  'Dauer': 'Duración',
  'Distanz': 'Distancia',
  'Zeit': 'Tiempo',
  'Pace': 'Ritmo',
  'Gesch. Verbrauch': 'Gasto est.',
  'Optional: Datum, Puls, Höhenmeter & Notiz': 'Opcional: fecha, pulso, desnivel y nota',
  'Optional: Datum, Titel & Notiz': 'Opcional: fecha, título y nota',
  'Kilometer + Zeit oder Pace — fertig': 'Kilómetros + tiempo o ritmo y listo',
  'Zählt für Wochenziel, Verlauf & Kalorienbonus': 'Cuenta para tu meta semanal, historial y calorías',
  '✓ Joggen speichern': '✓ Guardar carrera',
  '✓ Fußball speichern': '✓ Guardar fútbol',
  'Trainings-Wochenziel': 'Objetivo semanal de entreno',
  'Kalenderwoche Mo–So · Basis für deine Wochen-Streak': 'Semana lun–dom · Base para tu racha semanal',
  'Einheiten pro Woche': 'Sesiones por semana',
  'Letzte 6 Wochen': 'Últimas 6 semanas',
  'Wochenziel erreicht': 'Objetivo semanal cumplido',
  'Wochenziel erreicht!': '¡Objetivo semanal cumplido!',
  'Noch 1 Einheit bis zum Ziel': 'Falta 1 sesión para tu objetivo',
  'Streak startet bei Ziel': 'La racha empieza al cumplir',
  'Aktuell': 'Actual',
  'Auswahl': 'Elegir',
  'Meine Übungen': 'Mis ejercicios',
  '+ Übung': '+ Ejercicio',
  'Erholung': 'Recuperación',
  'Erholungsstatus': 'Estado de recuperación',
  'Belastet': 'Cargado',
  'Fast fit': 'Casi listo',
  'Erholt': 'Recuperado',
  'Bereit': 'Listo',
  'Fokus': 'Foco',
  'Wenig': 'Poco',
  'Intensität nach Satzanzahl': 'Intensidad por número de series',
  'Erholung:': 'Recuperación:',
  'Status ›': 'Estado ›',
  '6M': '6M',
  '✓ Training abgeschlossen': '✓ Entrenamiento completado',
  'Sport-Kalorienbonus auf der Tagesbilanz aktiv': 'Bono calórico deportivo activo en tu balance diario',
  'Einkauf': 'Compra',
  'Plan': 'Plan',
  'Barcode': 'Código',
  'Barcode-Scanner': 'Escáner de código',
  'Zuletzt gekauft': 'Comprado recientemente',
  'Routine & Tägliche Habits': 'Rutina y hábitos diarios',
  'Einheit für Muskel-Fokus wählen': 'Elegir sesión para enfoque muscular',
  'Details & Sätze anzeigen': 'Ver detalles y series',
  'Übung für Fortschritt wählen': 'Elegir ejercicio para progreso',
  'Max. Dauer (s)': 'Duración máx. (s)',
  'Ausdauer · Distanz pro Woche (km)': 'Cardio · Distancia semanal (km)',
  'Alle Übungen, Sätze & Gewichte werden direkt vorbefüllt': 'Todos los ejercicios, series y pesos se cargan automáticamente',
  'Bodyweight (0)': 'Peso corporal (0)',
  '✓ Übernehmen & Satz abhaken': '✓ Confirmar y marcar serie',
  'Nach Muskelgruppe filtern, suchen oder neu anlegen': 'Filtra por grupo muscular, busca o crea uno nuevo',
  'Übungen, Gewichte & Wiederholungen diktieren': 'Dictar ejercicios, pesos y repeticiones',
  'Oben rechts am Griff ziehen zum Sortieren': 'Arrastra desde la esquina superior derecha para ordenar',
  'Bisheriges Training als Vorlage laden': 'Cargar sesión previa como plantilla',
  'Ø Puls (optional)': 'Pulso medio (opcional)',
  'Höhenmeter (optional)': 'Desnivel (opcional)',
  'Ø Puls': 'Pulso medio',
  'Höhenm.': 'Desnivel',
  'Pace · Tempo': 'Ritmo · Velocidad',
  'Dauer (min)': 'Duración (min)',
  'Vorlage': 'Plantilla',
  'Aktivität (Kalorienbonus)': 'Actividad (bono calórico)',
  'Dauer manuell (min, optional)': 'Duración manual (min, opcional)',
  'Notiz zum Training (optional)': 'Nota del entrenamiento (opcional)',
  '🎙️ Training diktieren': '🎙️ Dictar entrenamiento',
  'Übungen, Gewichte, Sätze, Wiederholungen oder Zeiten einfach einsprechen': 'Dicta ejercicios, pesos, series, repeticiones o tiempos',
  'Erkannter Text (oder direkt eintippen / korrigieren)': 'Texto reconocido (o escribe / corrige directamente)',
  'Im aktuellen Training:': 'En el entrenamiento actual:',
  'Sätze für vorhandene Übungen werden automatisch ergänzt bzw. abgehakt.': 'Las series de ejercicios existentes se completan o marcan automáticamente.',
  '✨ Erkennen & eintragen': '✨ Reconocer y registrar',
  '+ Neue Übung anlegen': '+ Crear nuevo ejercicio',
  'Als eigene Übung mit Muskelfokus, Notizen & Verlauf speichern': 'Guardar como ejercicio propio con enfoque muscular, notas e historial',
  'Übungsname': 'Nombre del ejercicio',
  'Hauptmuskelgruppe': 'Grupo muscular principal',
  'Technik-Notiz / Einstellung (optional)': 'Nota técnica / ajuste (opcional)',
  '✓ Übung anlegen & öffnen': '✓ Crear y abrir ejercicio',
  'Hauptmuskel:': 'Músculo principal:',
  'Hauptmuskel': 'Músculo principal',
  'Hilfsmuskeln': 'Músculos secundarios',
  'Hauptmuskel anpassen': 'Cambiar músculo principal',
  'Hilfsmuskeln (antippen zum Aktivieren):': 'Músculos secundarios (toca para activar):',
  'Bestleistungen & Fortschritt': 'Récords y progreso',
  'Sätze ges.': 'Series tot.',
  'Einheiten': 'Sesiones',
  'Keine Sätze in diesem Zeitraum erfasst.': 'Sin series registradas en este período.',
  'Notizen & eigene Fotos': 'Notas y fotos propias',
  'Foto hinzufügen': 'Añadir foto',
  '▶ Technik-Video': '▶ Vídeo de técnica',
  '🖼️ Ausführung ansehen': '🖼️ Ver ejecución',
  'Übung suchen (z. B. Bankdrücken, Klimmzüge, Plank…)': 'Buscar ejercicio (ej. press banca, dominadas, plancha…)',
  'Übung filtern…': 'Filtrar ejercicio…',
  'z. B. Padel, Bouldern…': 'ej. Pádel, Escalada…',
  'z. B. Trainingsspiel / Liga': 'ej. Partido / Entrenamiento',
  'z. B. lockerer Lauf': 'ej. Carrera suave',
  'z. B. Griffbreite, Sitzhöhe, Ausführung…': 'ej. Agarre, altura del asiento, técnica…',
  'Sitzhöhe, Griffbreite, Technik-Hinweise…': 'Altura del asiento, agarre, notas técnicas…',
  'Aktivität für Kalorienbonus zuordnen': 'Asignar actividad para bono calórico',
  'RepCount-Exportdatei auswählen (.csv)': 'Elegir archivo de exportación RepCount (.csv)',
  'Auf Startbildschirm installieren': 'Instalar en pantalla de inicio',
  'Jetzt direkt als App installieren': 'Instalar ahora como app',

  // Habits, Heatmaps & Insights
  '30-Tage-Heatmap': 'Mapa de calor de 30 días',
  'Tippe auf einen Tag zum Umschalten (Grün / Rot / Gelb)': 'Toca un día para cambiar (Verde / Rojo / Amarillo)',
  '🍷 Alkohol': '🍷 Alcohol',
  '💨 Nikotin': '💨 Nicotina',
  '⚡ Sport': '⚡ Deporte',
  '✨ Routine': '✨ Rutina',
  '💨 Nikotin (30 Tage)': '💨 Nicotina (30 días)',
  '✨ Routine & Supplements (30 Tage)': '✨ Rutina y suplementos (30 días)',
  '🚬 Zigaretten': '🚬 Cigarrillos',
  '💨 Vape': '💨 Vapeo',
  '💊 Kreatin': '💊 Creatina',
  '🧴 Skincare': '🧴 Skincare',
  '💊 Sertralin': '💊 Sertralina',
  'Kreatin': 'Creatina',
  'Sertralin': 'Sertralina',
  'Alkohol': 'Alcohol',
  'Nikotin': 'Nicotina',
  'Zigaretten': 'Cigarrillos',
  'Ja': 'Sí',
  'Nein': 'No',
  'Nicht erfasst': 'Sin registrar',
  'Absolviert': 'Completado',
  'Clean': 'Limpio',
  'Konsumiert': 'Consumido',
  'Letzte 30 Tage': 'Últimos 30 días',
  'Routine & Supplements': 'Rutina y suplementos',
  'Habit-Korrelations-Insights': 'Correlaciones de hábitos',
  'Live-Muster aus Workouts, Makros, Körperwerten & Routinen (30T)': 'Patrones en vivo de entrenos, macros, cuerpo y rutinas (30D)',
  'Konsum & Verzicht Übersicht': 'Resumen de consumo y abstinencia',
  'Training & Nikotin-Balance': 'Entrenamiento y nicotina',
  'Training & Verzicht-Korrelation': 'Correlación entreno y abstinencia',
  'Protein an Trainingstagen': 'Proteína en días de entreno',
  'Protein-Versorgung': 'Ingesta de proteína',
  'Protein & Trainings-Korrelation': 'Correlación proteína y entreno',
  'Kalorienbilanz & Körpertrend': 'Balance calórico y tendencia corporal',
  'Alkohol-Effekt (Kalorien & Waage)': 'Efecto del alcohol (calorías y báscula)',
  'Routine-Konstanz (Kreatin · Skincare · Sertralin)': 'Constancia de rutina (Creatina · Skincare · Sertralina)',
  'Routine-Konstanz & Clean-Korrelation': 'Constancia de rutina y días limpios',
  'Wochentags-Muster': 'Patrón por día de la semana',
  '30T-Rhythmus': 'Ritmo 30D',
  'Wartet auf Logs': 'Esperando registros',
  'Sammelt Daten': 'Recopilando datos',

  // Cloud-Sync & Backup
  'Cloud-Sync & Backup': 'Sincronización y copia',
  '☁️ Supabase Auto-Sync': '☁️ Auto-Sync con Supabase',
  'Aktiv': 'Activo',
  'Nicht eingerichtet': 'No configurado',
  '☁️ Sync-Key': '☁️ Clave de Sync',
  'Key anzeigen / verbergen': 'Mostrar / ocultar clave',
  '⚙ Erweitert & Datei-Backup': '⚙ Avanzado y copia en archivo',
  'Verbinde...': 'Conectando...',
  'Sende in Cloud...': 'Enviando a la nube...',
  'Sync starten': 'Iniciar Sync',
  '↑ Senden': '↑ Enviar',
  '↓ Laden': '↓ Cargar',
  'Daten dieses Geräts in die Cloud senden': 'Enviar datos de este dispositivo a la nube',
  'Cloud-Stand direkt auf dieses Gerät laden': 'Cargar estado de la nube en este dispositivo',
  'Als Excel-Tabelle exportieren (.csv)': 'Exportar como tabla Excel (.csv)',
  'Komplett-Backup herunterladen (.json)': 'Descargar copia completa (.json)',
  'JSON-Backup wiederherstellen': 'Restaurar copia JSON',
  '⚙ Server-Verbindung (fest hinterlegt)': '⚙ Conexión al servidor (preconfigurada)',
  'Bitte deinen persönlichen Sync-Key eingeben.': 'Introduce tu clave personal de Sync.',
  'Dein persönlicher Sync-Key (z. B. alex-ff-2026)': 'Tu clave personal de Sync (ej. alex-ff-2026)',
  // --- Lauf-Fortschritt & Bestzeiten ---
  'Kraft': 'Fuerza',
  'Laufen': 'Correr',
  'Bestzeiten ›': 'Récords ›',
  'Distanz': 'Distancia',
  'Ø Pace': 'Ritmo Ø',
  'Längster': 'Más largo',
  'Bestzeiten (All-Time)': 'Mejores marcas (histórico)',
  'Best-Pace': 'Mejor ritmo',
  'Längster Lauf': 'Carrera más larga',
  '5 km Bestzeit': 'Mejor marca 5 km',
  '10 km Bestzeit': 'Mejor marca 10 km',
  'Halbmarathon': 'Media maratón',
  'Mit Zeit loggen': 'Registrar con tiempo',
  'Noch kein Lauf': 'Sin carreras aún',
  'Ab 5 km Lauf': 'Desde carrera de 5 km',
  'Ab 10 km Lauf': 'Desde carrera de 10 km',
  'Pace-Verlauf': 'Ritmo',
  'Monats-km': 'km / mes',
  'Wochen-km': 'km / sem',
  'Konstante Pace': 'Ritmo constante',
  'Letzte 8 Kalenderwochen': 'Últimas 8 semanas',
  'Keine Läufe mit Zeitangabe in diesem Zeitraum.': 'Sin carreras con tiempo en este periodo.',
  'Info zu Fortschritt & Bestleistungen': 'Info sobre progreso y marcas',
  'Kraft (Max kg, Volumen, 1RM) & Laufen (Pace, Bestzeiten)': 'Fuerza (kg máx., volumen, 1RM) y correr (ritmo, marcas)',
  'Laufen & Bestzeiten:': 'Correr y mejores marcas:',
  'Pace-Verlauf (weiter oben = schneller), Monats-/Wochen-km sowie All-Time-Bestzeiten für 5 km, 10 km und längsten Lauf.': 'Evolución del ritmo (más arriba = más rápido), km mensuales/semanales y mejores marcas históricas en 5 km, 10 km y carrera más larga.',
  'Streiche mit dem Finger über den Graphen, um einzelne Trainingstage genau abzulesen. Tippe auf eine Bestzeit, um den Lauf direkt zu öffnen.': 'Desliza el dedo sobre la gráfica para ver cada sesión. Toca una mejor marca para abrir directamente esa carrera.',
  'Mär': 'Mar',
  'Mai': 'May',
  'Okt': 'Oct',
  'Dez': 'Dic',
  // FitDays Drive-Import (ergänzt)
  'FitDays aus Google Drive': 'FitDays desde Google Drive',
  'Lädt die neueste CSV/Excel-Datei aus deinem Drive-Ordner': 'Carga el archivo CSV/Excel más reciente de tu carpeta de Drive',
  'OAuth-Client-ID (Google Cloud Console, Web-Anwendung)': 'ID de cliente OAuth (Google Cloud Console, aplicación web)',
  'Drive-Ordner (Link oder Ordner-ID)': 'Carpeta de Drive (enlace o ID de carpeta)',
  'Beides wird nur lokal auf diesem Gerät gespeichert (nicht im Backup, nicht im Cloud-Sync). Zugriff ist nur lesend (drive.readonly).': 'Ambos se guardan solo en este dispositivo (no en la copia ni en la sincronización). El acceso es solo de lectura (drive.readonly).',
  'Neueste Datei importieren': 'Importar el archivo más reciente',
  'FitDays-Datei aus Google Drive importieren': 'Importar archivo de FitDays desde Google Drive',
  '☁ Drive': '☁ Drive',
  'Bitte zuerst Client-ID und Drive-Ordner speichern.': 'Guarda primero el ID de cliente y la carpeta de Drive.',
  'Verbinde mit Google …': 'Conectando con Google …',
  'Suche neueste Datei …': 'Buscando el archivo más reciente …',
  'Im Drive-Ordner wurde keine CSV- oder Excel-Datei gefunden.': 'No se encontró ningún archivo CSV o Excel en la carpeta de Drive.',
  'Anmeldung abgebrochen.': 'Inicio de sesión cancelado.',
  'Google-Anmeldung abgelaufen – bitte erneut versuchen.': 'La sesión de Google ha caducado: inténtalo de nuevo.',
  'Google-Anmeldung konnte nicht geladen werden – bitte Internetverbindung prüfen.': 'No se pudo cargar el inicio de sesión de Google: revisa tu conexión.',
  '✓ Drive-Einstellungen lokal gespeichert': '✓ Ajustes de Drive guardados localmente',
  '⚠️ Ordner-Link bzw. Ordner-ID nicht erkannt': '⚠️ Enlace o ID de carpeta no reconocido',
  'Keine Daten in der FitDays-Datei gefunden.': 'No se encontraron datos en el archivo de FitDays.',
  'Keine gültigen Gewichtseinträge erkannt.': 'No se detectaron registros de peso válidos.',
  // Übungskatalog (ergänzt)
  'Klimmzüge': 'Dominadas',
  'Klimmzüge (Ringe)': 'Dominadas (anillas)',
  'Klimmzüge (Untergriff)': 'Dominadas (agarre supino)',
  'Klimmzüge (Kommando)': 'Dominadas (comando)',
  'Muscle-ups': 'Muscle-ups',
  'Ring Muscle-ups': 'Muscle-ups en anillas',
  'Kurzhantel-Rudern': 'Remo con mancuerna',
  'Langhantel-Rudern': 'Remo con barra',
  'Ring-Rudern': 'Remo en anillas',
  'Archer Rows': 'Remo arquero',
  'Rudern': 'Remo',
  'Rudern (Maschine)': 'Remo (máquina)',
  'Rudern (Kabel)': 'Remo (polea)',
  'Rudern (Bauchlage)': 'Remo (boca abajo)',
  'Rudern (Unterstützt)': 'Remo (asistido)',
  'Latzug': 'Jalón al pecho',
  'Kreuzheben': 'Peso muerto',
  'Kreuzheben (Trap Bar)': 'Peso muerto (barra hexagonal)',
  'Hyperextensions': 'Hiperextensiones',
  'Back Leg Extensions': 'Extensiones de pierna hacia atrás',
  'Reverse Butterfly': 'Aperturas invertidas',
  'Power Cleans': 'Cargadas de potencia',
  'Bankdrücken': 'Press de banca',
  'Kurzhantel-Bankdrücken': 'Press de banca con mancuernas',
  'Schrägbankdrücken': 'Press inclinado',
  'Schrägbankdrücken (Maschine)': 'Press inclinado (máquina)',
  'Brustpresse': 'Press de pecho (máquina)',
  'Liegestütze': 'Flexiones',
  'Liegestütze (Eng)': 'Flexiones (cerradas)',
  'Liegestütze (Einarmig)': 'Flexiones (a un brazo)',
  'Ring-Liegestütze': 'Flexiones en anillas',
  'Ring-Liegestütze + Rollout': 'Flexiones en anillas + rollout',
  'Star Push-ups': 'Flexiones estrella',
  'Cable Crossovers': 'Cruces en polea',
  'Kurzhantel-Fliegende': 'Aperturas con mancuernas',
  'Butterfly (Maschine)': 'Peck deck (máquina)',
  'Ring-Fliegende': 'Aperturas en anillas',
  'Kniebeugen': 'Sentadillas',
  'Frontkniebeugen': 'Sentadillas frontales',
  'Frontkniebeugen (Kettlebell)': 'Sentadillas frontales (kettlebell)',
  'Goblet Squats': 'Sentadillas goblet',
  'Pistol Squats': 'Sentadillas pistol',
  'Bulgarian Split Squats': 'Sentadillas búlgaras',
  'Hackenschmidt-Kniebeuge': 'Sentadilla hack',
  'Beinpresse': 'Prensa de piernas',
  'Rumänisches Kreuzheben': 'Peso muerto rumano',
  'Einbeiniges Kreuzheben': 'Peso muerto a una pierna',
  'Einbeiniges Kreuzheben (Sprung)': 'Peso muerto a una pierna (salto)',
  'Beinbeuger': 'Curl femoral',
  'Nordic Curls': 'Curl nórdico',
  'Beinstrecker': 'Extensión de piernas',
  'Hip Thrusts': 'Hip thrusts',
  'Hip Thrusts (Einbeinig)': 'Hip thrusts (a una pierna)',
  'Ausfallschritte': 'Zancadas',
  'Wadenheben': 'Elevación de gemelos',
  'Wandsitz Wadenheben': 'Elevación de gemelos en sentadilla de pared',
  'Box Jumps': 'Saltos al cajón',
  'Seilspringen (Single Under)': 'Salto a la comba (single under)',
  'Kurzhantel-Schulterdrücken': 'Press de hombros con mancuernas',
  'Langhantel-Schulterdrücken': 'Press militar con barra',
  'Schulterdrücken (Sitzend)': 'Press de hombros (sentado)',
  'Schulterdrücken (Maschine)': 'Press de hombros (máquina)',
  'Pike Push-ups': 'Flexiones pike',
  'Pike Push-ups (Ringe)': 'Flexiones pike (anillas)',
  'Seitheben': 'Elevaciones laterales',
  'Vorgebeugtes Seitheben': 'Elevaciones laterales inclinado',
  'Face Pulls': 'Face pulls',
  'Außenrotation (Sitzend)': 'Rotación externa (sentado)',
  'Planche (Tuck)': 'Planche (tuck)',
  'Seated Dips (Einarmig)': 'Fondos sentado (a un brazo)',
  'Shoulder Walk (Einarmig)': 'Shoulder walk (a un brazo)',
  'Dips': 'Fondos',
  'Ring Dips': 'Fondos en anillas',
  'Bank-Dips': 'Fondos en banco',
  'L-Sit Dips': 'Fondos en L-sit',
  'Pseudo Planche Push-ups (PPPU)': 'Flexiones pseudo planche (PPPU)',
  'Trizeps-Drücken (Kabel)': 'Extensión de tríceps (polea)',
  'Trizeps-Strecken': 'Extensión de tríceps',
  'Bizeps 21s': 'Bíceps 21s',
  'Scott-Curls': 'Curl Scott',
  'Kurzhantel-Curls': 'Curl con mancuernas',
  'Kabel-Curls': 'Curl en polea',
  'Ring-Curls': 'Curl en anillas',
  'Ring Rollouts': 'Rollouts en anillas',
  'Hollow Body Hold': 'Hollow body hold',
  'Beinheben': 'Elevación de piernas',
  'Ring Pallof Press': 'Pallof press en anillas',
  'Pallof Press': 'Pallof press',
  'Back Lever (Tuck)': 'Back lever (tuck)',
  'Front Lever (Adv. Tuck)': 'Front lever (tuck avanzado)',
  'Windshield Wiper (Stange)': 'Limpiaparabrisas (barra)',
  'Windshield Wiper (Angewinkelt)': 'Limpiaparabrisas (piernas flexionadas)',
  'Dragon Flags': 'Dragon flags',
  'Plank': 'Plancha',
  'Side Plank': 'Plancha lateral',
  'Plank Hip Taps': 'Plancha con toques de cadera',
  'Plank Push-Outs': 'Plancha con empuje hacia delante',
  'Toes to Bar': 'Toes to bar',
  'Reverse Crunches': 'Crunch inverso',
  'Schräge Crunches': 'Crunch oblicuo',
  'Ring L-Sit': 'L-sit en anillas',
  'Straight Arm Frog Stand': 'Frog stand con brazos rectos',
  'Radfahrer': 'Bicicleta',
  'Bergsteiger': 'Escaladores',
  'Bauchbeugen': 'Flexiones abdominales',
  'Leg Pulls': 'Leg pulls',
  'Scissors (Kurzhantel)': 'Tijeras (mancuerna)',
  'Hollow Ball Throws': 'Lanzamientos de balón en hollow',
  'Client-ID unvollständig oder fehlerhaft': 'ID de cliente incompleto o incorrecto',
  'Import abgeschlossen': 'Importación completada',
  'Neueste Messung': 'Última medición',
  'Aktualisiert': 'Actualizados',
  'Tage gesamt': 'Días en total',
  // Sport / Pausenbalken / Legende (ergänzt)
  'Klimmzüge (Neutralgriff)': 'Dominadas (agarre neutro)',
  'Klimmzüge (False Grip)': 'Dominadas (false grip)',
  'Klimmzüge (Explosiv)': 'Dominadas (explosivas)',
  'Überzüge (Pullover)': 'Pullover',
  'Liegestütze (Explosiv)': 'Flexiones (explosivas)',
  'km & Zeit/Pace': 'km y tiempo/ritmo',
  'Datei konnte nicht gelesen werden (unterstützt: GPX & adidas Running JSON)': 'No se pudo leer el archivo (compatible: GPX y JSON de adidas Running)',
  'Keine gültigen GPX- oder adidas-JSON-Dateien erkannt.': 'No se detectaron archivos GPX o JSON de adidas válidos.',
  'Bitte mindestens Kilometer oder Zeit/Pace eingeben.': 'Introduce al menos los kilómetros o el tiempo/ritmo.',
  'Einen oder mehrere Läufe aus adidas Running (.gpx oder .json) importieren': 'Importar una o varias carreras de adidas Running (.gpx o .json)',
  'Vorschlag: +1 Wdh.': 'Sugerencia: +1 repetición',
  'Pause vorbei!': '¡Descanso terminado!',
  '⏱ Pause läuft': '⏱ Descanso en curso',
  'Pause überspringen': 'Saltar descanso',
  'Pause abbrechen': 'Cancelar descanso',
  'Überspringen': 'Saltar',
  'Keine Sport-Aktivität angelegt': 'Ninguna actividad deportiva creada',
  'Doppelte DE/EN-Übungsnamen (z. B. Pull Up → Klimmzüge) werden konsolidiert.': 'Los nombres de ejercicio duplicados DE/EN (p. ej. Pull Up → Klimmzüge) se unifican.',
  'Fehler beim RepCount-Import:': 'Error en la importación de RepCount:',
  'Favoriten-Übungen anpassen': 'Ajustar ejercicios favoritos',
  'Laufendes Training öffnen': 'Abrir entrenamiento en curso',
  'Laufendes Training verwerfen': 'Descartar entrenamiento en curso',
  'Keine Sportarten gewählt — tippe oben auf': 'Ningún deporte seleccionado: toca arriba en',
  'Fitness-Optionen öffnen': 'Abrir opciones de fitness',
  'Fitness-Menü öffnen': 'Abrir menú de fitness',
  'Noch keine Einheiten erfasst. Tippe oben auf': 'Aún no hay sesiones registradas. Toca arriba en',
  'für deinen RepCount-Import oder auf': 'para tu importación de RepCount o en',
  'Training öffnen': 'Abrir entrenamiento',
  'Vorherige Übung': 'Ejercicio anterior',
  'Nächste Übung': 'Siguiente ejercicio',
  'PR · Max Wdh.': 'PR · Máx. reps',
  'Timer zurücksetzen': 'Reiniciar temporizador',
  'Pause automatisch nach jedem abgehakten Satz starten': 'Iniciar el descanso automáticamente tras cada serie marcada',
  'Am Griff ziehen zum Sortieren – oder oben in der Übersicht auf „Sortieren“ tippen': 'Arrastra el asa para ordenar, o toca «Ordenar» arriba en el resumen',
  'Noch keine Übungen im Training. Füge Übungen hinzu oder lade eine bisherige Einheit als Vorlage.': 'Aún no hay ejercicios en el entrenamiento. Añade ejercicios o carga una sesión anterior como plantilla.',
  'Übungs-Detailseite öffnen': 'Abrir página de detalle del ejercicio',
  'Ziehen zum Verschieben (Drag & Drop)': 'Arrastrar para mover (Drag & Drop)',
  'Übung per Drag and Drop verschieben': 'Mover ejercicio con arrastrar y soltar',
  '⏱ Zeit (Sek.)': '⏱ Tiempo (s)',
  '🔢 Gewicht × Wdh.': '🔢 Peso × reps',
  'Zeit (s)': 'Tiempo (s)',
  'W = Warm-up (Aufwärmsatz) · D = Drop-Set. Tippe auf die Satznummer, um zu wechseln.': 'W = calentamiento · D = drop set. Toca el número de serie para cambiar.',
  '= Warm-up (Aufwärmsatz) ·': '= calentamiento ·',
  '= Drop-Set (Gewicht senken, direkt weiterführen). Tippe auf die Satznummer, um zwischen Normal → W → D zu wechseln.': '= drop set (bajar peso y seguir directamente). Toca el número de serie para alternar Normal → W → D.',
  'W = Warm-up (Aufwärmsatz)': 'W = calentamiento',
  'D = Drop-Set': 'D = drop set',
  'Normaler Arbeitssatz': 'Serie de trabajo normal',
  'Gewicht in kg erhöhen': 'Aumentar peso en kg',
  'Gewicht in kg verringern': 'Reducir peso en kg',
  'Satz hinzufügen': 'Añadir serie',
  'Dieses Training in eine neue Session kopieren': 'Copiar este entrenamiento a una nueva sesión',
  'In neue Session kopieren': 'Copiar a nueva sesión',
  'Bitte ein Datum wählen.': 'Elige una fecha.',
  'Bitte zuerst unter Habits eine Aktivität anlegen.': 'Primero crea una actividad en Hábitos.',
  'Bitte mindestens eine Übung mit einem gültigen Satz (Wdh. oder Sek. > 0) erfassen.': 'Registra al menos un ejercicio con una serie válida (reps o seg. > 0).',
  'Bitte Distanz oder Zeit angeben.': 'Indica la distancia o el tiempo.',
  'Bitte Dauer oder Notiz angeben.': 'Indica la duración o una nota.',
  'für Aufwärmsatz/Warmup,': 'para serie de calentamiento/warm-up,',
  'für Dropset,': 'para drop set,',
  'Mindestens eine Übung bleibt unter „Aktuelle Leistungen“ angepinnt.': 'Al menos un ejercicio permanece fijado en «Rendimiento actual».',
  'Speicherplatz voll – bitte ältere Fotos entfernen.': 'Almacenamiento lleno: elimina fotos antiguas.',
  '📸 Übungsfoto gespeichert': '📸 Foto del ejercicio guardada',
  'In „Aktuelle Leistungen“ auf der Sport-Übersicht anpinnen': 'Fijar en «Rendimiento actual» del resumen de deporte',
  'Max. Zeit': 'Tiempo máx.',
  'Max Wdh.': 'Máx. reps',
  'Bestgewicht': 'Mejor peso',
  'Sprach-Quick-Log für Mahlzeiten & Habits': 'Registro rápido por voz de comidas y hábitos',
  'Sprach-Quick-Log öffnen': 'Abrir registro rápido por voz',
  'Erinnerungen öffnen': 'Abrir recordatorios',
  'Menge bestätigen': 'Confirmar cantidad',
  'Zurück': 'Volver',
  'Lauf': 'Carrera',
  'Läufe': 'Carreras',
  'Sortieren': 'Ordenar'
};

const ES_WEEKDAY_MAP = {
  'Montag': 'lunes', 'Dienstag': 'martes', 'Mittwoch': 'miércoles',
  'Donnerstag': 'jueves', 'Freitag': 'viernes', 'Samstag': 'sábado', 'Sonntag': 'domingo'
};

const ES_PATTERNS = [
  [/^(.+) % Körperfett$/, '$1 % grasa corporal'],
  [/^· (.+) % Körperfett$/, '· $1 % grasa corporal'],
  [/^Client-ID unvollständig oder fehlerhaft \((\d+) Zeichen, Ende „(.+)“\)\. Erwartet: Zahlen-Kennung\.apps\.googleusercontent\.com$/, 'ID de cliente incompleto o incorrecto ($1 caracteres, final «$2»). Esperado: número.apps.googleusercontent.com'],
  [/^Client-ID geprüft \((.+)\)$/, 'ID de cliente comprobado ($1)'],
  [/^Importiere „(.+)“ …$/, 'Importando «$1» …'],
  [/^Drive-Abfrage fehlgeschlagen \((\d+)\)\. Ist die Drive API im Cloud-Projekt aktiviert\?$/, 'Consulta a Drive fallida ($1). ¿Está activada la API de Drive en el proyecto de Cloud?'],
  [/^Datei konnte nicht geladen werden \((\d+)\)\.$/, 'No se pudo cargar el archivo ($1).'],
  [/^Google-Anmeldung fehlgeschlagen: (.+)$/, 'Error de inicio de sesión de Google: $1'],
  // Sport (ergänzt)
  [/^✓ „(.+)“ zum Startmenü hinzugefügt$/, '✓ «$1» añadido al menú de inicio'],
  [/^Schnellstart-Aktivitäten \((\d+) gewählt\)$/, 'Actividades de inicio rápido ($1 seleccionadas)'],
  [/^✓ Daten aus (.+) übernommen \((.+) km\)$/, '✓ Datos de $1 aplicados ($2 km)'],
  [/^(\d+) Übungen · (\d+) Sätze$/, '$1 ejercicios · $2 series'],
  [/^(\d+) Sätze$/, '$1 series'],
  [/^· (\d+) Sätze$/, '· $1 series'],
  [/^Letzte (\d+) Monate$/, 'Últimos $1 meses'],
  [/^(\d+) Wdh\.$/, '$1 reps'],
  [/^🏆 PR (\d+) Wdh\.$/, '🏆 PR $1 reps'],
  [/^\+(\d+) Wdh\.$/, '+$1 reps'],
  [/^Satz (\d+) eingeben$/, 'Introducir serie $1'],
  [/^\+ Neue Übung „(.+)“ anlegen$/, '+ Crear nuevo ejercicio «$1»'],
  [/^● Gestartet um (.+) Uhr · die Dauer wird beim Speichern berechnet$/, '● Iniciado a las $1 · la duración se calcula al guardar'],
  [/^Übungen im Training \((\d+)\)$/, 'Ejercicios en el entrenamiento ($1)'],
  [/^Alle \((\d+)\)$/, 'Todos ($1)'],
  [/^Verlauf \((\d+)\)$/, 'Historial ($1)'],
  [/^🎙️ (\d+) Sätze? direkt ins Training übernommen$/, '🎙️ $1 serie(s) añadidas directamente al entrenamiento'],
  [/^🎙️ (\d+) Sätze? \(offline erkannt\) eingetragen$/, '🎙️ $1 serie(s) (reconocidas sin conexión) registradas'],
  [/^Maximal (\d+) Fotos pro Übung möglich\.$/, 'Máximo $1 fotos por ejercicio.'],
  [/^Foto-Fehler: (.+)$/, 'Error de foto: $1'],
  [/^✓ Trainings-Wochenziel auf (\d+)× pro Woche gesetzt$/, '✓ Objetivo semanal de entrenos fijado en $1× por semana'],
  [/^✅ RepCount-Import erfolgreich: (\d+) neu, (\d+) aktualisiert \((\d+) Sätze, Übungsnamen konsolidiert\)\.$/, '✅ Importación de RepCount correcta: $1 nuevas, $2 actualizadas ($3 series, nombres de ejercicio unificados).'],
  [/^(\d+) Tage$/, '$1 días'],
  [/^Geloggte Tage: (\d+)\/(\d+)$/, 'Días registrados: $1/$2'],
  [/^Gewichtsmessungen: (\d+)\/(\d+)$/, 'Mediciones de peso: $1/$2'],
  [/^([+\-−]?[\d,]+) kg \/ Woche$/, '$1 kg / semana'],
  [/^Datenqualität: (hoch|mittel|niedrig)$/, (_, q) => `Calidad de datos: ${{ hoch: 'alta', mittel: 'media', niedrig: 'baja' }[q]}`],
  [/^Aktivitätsfaktor auf ([\d,]+) anpassen$/, 'Ajustar factor de actividad a $1'],
  [/^✓ Aktivitätsfaktor auf ([\d,]+) angepasst – Tagesziel ([\d.,]+) kcal$/, '✓ Factor de actividad ajustado a $1 – objetivo diario $2 kcal'],
  [/^(\d+) Messungen gespeichert · ab (.+)$/, '$1 mediciones guardadas · desde $2'],
  [/^(\d+) Messungen gespeichert$/, '$1 mediciones guardadas'],
  [/^Stand (.+)$/, 'Fecha $1'],
  [/^([+\-]?[\d.,]+) kg Trend$/, 'Tendencia $1 kg'],
  [/^([\d.,]+) J\.$/, '$1 a.'],
  [/^Noch keine Mahlzeiten für (.+) eingetragen\.$/, 'Aún no hay comidas registradas para $1.'],
  [/^([\d.,]+) kg · Basis (\d+)(.*)$/, (_, w, b, rest) => `${w} kg · Base ${b}${rest.replace(' Sport', ' Deporte').replace(' Ziel', ' Obj.')}`],
  [/^⚡ \+(\d+) Sport$/, '⚡ +$1 Deporte'],
  [/^([+\-−]\d+) kcal Defizit$/, '$1 kcal déficit'],
  [/^([+\-−]\d+) kcal Überschuss$/, '$1 kcal superávit'],
  [/^Ø kcal \((\d+)T\)$/, 'Ø kcal ($1D)'],
  [/^Bed\. ([\d.,]+)$/, 'Gasto $1'],
  [/^Sobald du Mahlzeiten einträgst, erscheinen hier deine täglichen Kalorien- und Makro-Balken im Vergleich zum Tagesverbrauch \(([\d.,]+) kcal Ø\)\.$/, 'Cuando registres comidas, verás aquí tus barras diarias de calorías y macros frente al gasto diario ($1 kcal Ø).'],
  [/^Dynamische Formel für (.+)$/, 'Fórmula dinámica para $1'],
  [/^Sport-Bonus: (.+)$/, 'Bono deporte: $1'],
  [/^Sport-Bonus \((.+)\)$/, 'Bono deporte ($1)'],
  [/^Grundumsatz × ([\d,]+) \(Büro \/ Alltag ohne Sport\)$/, 'Metabolismo basal × $1 (oficina / día sin deporte)'],
  [/^(\d+) von (\d+) aktiv \(mind\. 1 bleibt sichtbar\)$/, '$1 de $2 activas (mín. 1 visible)'],
  [/^Zutaten \((\d+)\)$/, 'Ingredientes ($1)'],
  [/^✓ „(.+)“ auf der Startseite hinzugefügt$/, '✓ «$1» añadido al balance diario'],
  [/^Synchron \((\d+) Wo\. · (.+)\)$/, 'Sincronizado ($1 entr. · $2)'],
  [/^Gesendet \((\d+) Wo\., (\d+) KB · (.+)\)$/, 'Enviado ($1 entr., $2 KB · $3)'],
  [/^Geladen \((\d+) Wo\. · (.+)\)$/, 'Cargado ($1 entr. · $2)'],
  [/^Tägliche Basics für (.+)$/, 'Básicos diarios para $1'],
  [/^(\d+)\/3 erledigt$/, '$1/3 completados'],
  [/^(\d+)d clean$/, '$1d limpio'],
  [/^(\d+)d Streak$/, 'Racha $1d'],
  [/^Ja · (\d+)d Streak$/, 'Sí · Racha $1d'],
  [/^(\d+)\/30 aktiv$/, '$1/30 activos'],
  [/^(\d+) Sporttage$/, '$1 días deporte'],
  [/^(\d+) % Ziel$/, '$1 % obj.'],
  [/^(\d+)\/30T 3\/3$/, '$1/30D 3/3'],
  [/^(\d+)\/3 Tage$/, '$1/3 días'],
  [/^(\d+)T Bilanz$/, 'Balance $1D'],
  [/^Zigaretten: (\d+)d · Vape: (\d+)d$/, 'Cigarrillos: $1d · Vapeo: $2d'],
  [/^Auf diesem Gerät:$/, 'En este dispositivo:'],
  [/^Workouts ·$/, 'Entrenos ·'],
  [/^Gewichtstage ·$/, 'Días de peso ·'],
  [/^Rezepte$/, 'Recetas'],
  [/^([\d.,]+) kcal übrig$/, '$1 kcal libres'],
  [/^\+([\d.,]+) kcal drüber$/, '+$1 kcal de exceso'],
  [/^\/ ([\d.,]+) kcal Bedarf$/, '/ $1 kcal objetivo'],
  [/^(\d+) % vom Bedarf$/, '$1 % del objetivo'],
  [/^(\d+) % vom Bedarf \(überschritten\)$/, '$1 % del objetivo (superado)'],
  [/^Passende Rezepte & Snacks für (.+) · 100 % offline$/, 'Recetas y snacks para $1 · 100 % offline'],
  [/^Danach noch ([\d.,]+) kcal · (\d+)g P offen$/, 'Quedarán $1 kcal · $2g P libres'],
  [/^\+([\d.,]+) kcal über Ziel · (\d+)g P offen$/, '+$1 kcal sobre objetivo · $2g P libres'],
  [/^Alle \((\d+)\) übernehmen$/, 'Copiar todas ($1)'],
  [/^Gestern \((.+)\)$/, 'Ayer ($1)'],
  [/^Rezepte \((\d+)\)$/, 'Recetas ($1)'],
  [/^Alle \((\d+)\)$/, 'Todos ($1)'],
  [/^Snacks \((\d+)\)$/, 'Snacks ($1)'],
  [/^Aktuell \((\d+)\)$/, 'Actuales ($1)'],
  [/^Einkauf \((\d+)\)$/, 'Compra ($1)'],
  [/^Noch (\d+) Einheiten bis zum Ziel$/, 'Faltan $1 sesiones para tu objetivo'],
  [/^Noch (\d+) Einheiten bis zum Wochenziel$/, 'Faltan $1 sesiones para la meta semanal'],
  [/^Noch 1 Einheit bis zum Wochenziel$/, 'Falta 1 sesión para la meta semanal'],
  [/^Wochenziel übertroffen \(\+(\d+)\)$/, 'Meta semanal superada (+$1)'],
  [/^(\d+) Wochen Streak$/, 'Racha de $1 semanas'],
  [/^1 Woche Streak$/, 'Racha de 1 semana'],
  [/^Rekord: (\d+) Wo\.$/, 'Récord: $1 sem.'],
  [/^(\d+)× \/ Wo ›$/, '$1× / sem ›'],
  [/^(\d+) Einheiten$/, '$1 sesiones'],
  [/^1 Einheit$/, '1 sesión'],
  [/^(\d+) aktive Tage$/, '$1 días activos'],
  [/^(\d+)\/7 Tage Ziel$/, '$1/7 días meta'],
  [/^(\d+)\/7 Ziel$/, '$1/7 meta'],
  [/^(\d+) % Routinen$/, '$1 % rutinas'],
  [/^Ernährung \((\d+)\/7 Tage getrackt\)$/, 'Nutrición ($1/7 días registrados)'],
  [/^Saldo ([+\-]?[\d.,]+) kcal$/, 'Saldo $1 kcal'],
  [/^Erholungsstatus · (\d+)\/7 Muskelgruppen bereit$/, 'Recuperación · $1/7 grupos listos'],
  [/^Frisch für heute: (.+)$/, 'Listos para hoy: $1'],
  [/^Vor (\d+) T\.$/, 'Hace $1 d.'],
  [/^Vor (\d+) T\. · (\d+) S\.$/, 'Hace $1 d. · $2 ser.'],
  [/^Heute · (\d+) S\.$/, 'Hoy · $1 ser.'],
  [/^Gestern · (\d+) S\.$/, 'Ayer · $1 ser.'],
  [/^Letzte 7 Tage \((\d+) Einheiten\)$/, 'Últimos 7 días ($1 sesiones)'],
  [/^Letzte 30 Tage \((\d+) Einheiten\)$/, 'Últimos 30 días ($1 sesiones)'],
  [/^(\d+) neue Bestleistungen geknackt$/, '¡$1 nuevos récords logrados!'],
  [/^1 neue Bestleistung geknackt$/, '¡1 nuevo récord logrado!'],
  [/^Makro-Summe: ([\d.,]+) kcal$/, 'Suma de macros: $1 kcal'],
  [/^(\d+) % Bed\.$/, '$1 % obj.'],
  [/^(\d+) % Ziel$/, '$1 % meta'],
  [/^Schnellstart-Aktivitäten \((\d+) gewählt\)$/, 'Deportes rápidos ($1 elegidos)'],
  [/^(\d+) Übungen · (\d+) Sätze$/, '$1 ejercicios · $2 series'],
  [/^(\d+)\/(\d+) erledigt$/, '$1/$2 completados'],
  [/^Grundumsatz ([\d.,]+) kcal · Tagesbedarf ([\d.,]+) kcal$/, 'Metabolismo basal $1 kcal · Gasto diario $2 kcal'],
  [/^(\d+) Läufe$/, '$1 carreras'],
  [/^1 Lauf$/, '1 carrera'],
  [/^([\d.,]+) km gesamt$/, '$1 km en total'],
  [/^ · ([\d.,]+) km gesamt(.*)$/, (_, km, rest) => ` · ${km} km totales${rest.replace('Best-Pace', 'Mejor ritmo').replace('Max', 'Máx')}`],
  [/^Schneller ↑ · (\d+) (Lauf|Läufe)$/, (_, n, u) => `Más rápido ↑ · ${n} ${u === 'Lauf' ? 'carrera' : 'carreras'}`],
  [/^↗ (\d+:\d{2}) \/km schneller$/, '↗ $1 /km más rápido'],
  [/^↘ (\d+:\d{2}) \/km langsamer$/, '↘ $1 /km más lento'],
  [/^Letzte (\d+) Monate$/, 'Últimos $1 meses'],
  [/^([\d.,]+) km · (\d+) (Lauf|Läufe)$/, (_, km, n, u) => `${km} km · ${n} ${u === 'Lauf' ? 'carrera' : 'carreras'}`]
];

// ---------------------------------------------------------------------------
// Spanisch-Ergänzungen: Lager / Warenwirtschaft (inventory.js, lager.js, belege.js, recipe-extras.js)
// sowie weitere Lücken in Food-, Sync- und Sport-Texten.
// Begriffe: Lager = despensa, Bestand = existencias, Bon = ticket, Beleg = documento, Verderb = desperdicio.
// ---------------------------------------------------------------------------
Object.assign(ES_EXACT, {
  // --- Lager: Kategorien & Übersicht ---
  'Milchprodukte': 'Lácteos', 'Backwaren': 'Panadería', 'Getränke': 'Bebidas', 'Tiefkühl': 'Congelados',
  'Vorrat': 'Provisiones', 'Süßes & Snacks': 'Dulces y snacks', 'Sonstiges': 'Otros', 'Sonst.': 'Otros',
  'Stück': 'Unidad', 'Portion': 'Porción',
  'Bestand nach Kategorie': 'Existencias por categoría', 'Wert': 'Valor', 'Menge': 'Cantidad',
  'Keine bewerteten Artikel – wechsle auf „Menge“.': 'No hay artículos valorados: cambia a «Cantidad».',
  'Noch keine Bestände vorhanden.': 'Aún no hay existencias.',
  'Lagerwert': 'Valor de la despensa', 'Einkäufe (Monat)': 'Compras (mes)', 'Verbrauch (Monat)': 'Consumo (mes)',
  'Ø Kosten / Tag': 'Ø Coste / día', 'noch keine Daten': 'aún sin datos',
  'Verderb (Monat)': 'Desperdicio (mes)', 'ausgebucht / vernichtet': 'dado de baja / desechado',
  'Noch kein Verderb gebucht. Verdorbene Lebensmittel buchst du auf der Artikelseite aus.': 'Aún no hay desperdicio registrado. Los alimentos echados a perder se dan de baja en la página del artículo.',
  'Gesamtverlust:': 'Pérdida total:', '· Monat:': '· Mes:',
  'Die Warenwirtschaft ist deaktiviert (Food-Tab → Zahnrad).': 'La gestión de existencias está desactivada (pestaña Food → rueda dentada).',
  'Lager': 'Despensa', 'gleitender Durchschnittspreis': 'precio medio móvil',
  'Bon': 'Ticket', 'Zugang': 'Entrada', 'Bestand': 'Existencias', 'Einkäufe': 'Compras', 'Verderb': 'Desperdicio',
  'Belege': 'Documentos', 'Reporting': 'Informes',
  'Bon-Zugang': 'Entrada por ticket', 'Zugang ohne Bon': 'Entrada sin ticket', 'Inventur': 'Inventario', 'Neubewertung': 'Revalorización',
  'Jan': 'Ene', 'Apr': 'Abr', 'Aug': 'Ago', 'Dez': 'Dic', 'Mär': 'Mar', 'Mai': 'May', 'Okt': 'Oct',
  'Zurück zum Lager': 'Volver a la despensa', '← Lager': '← Despensa',
  'niedriger Bestand': 'existencias bajas', 'Preis geschätzt – wird beim nächsten Bon korrigiert': 'Precio estimado: se corregirá con el próximo ticket',
  'Verbrauch (30 Tage)': 'Consumo (30 días)', 'keine Buchungen': 'sin movimientos', 'Reichweite': 'Autonomía',
  'noch kein Verbrauch': 'aún sin consumo', 'Nährwerte je 100': 'Valores nutricionales por 100',
  'Quelle:': 'Fuente:', '(automatisch – bitte prüfen)': '(automático: revísalo)', 'Noch keine Nährwerte hinterlegt.': 'Aún no hay valores nutricionales guardados.',
  'Nährwerte suchen / anderen Treffer wählen': 'Buscar valores nutricionales / elegir otro resultado',
  'Preisverlauf': 'Evolución del precio', 'Zuletzt': 'Último', 'geschätzt.': 'estimado.', 'manuell erfasst.': 'introducido manualmente.',
  'Verbrauch je Monat': 'Consumo por mes', 'Pflege': 'Gestión', 'Portion, Scheibe …': 'Porción, loncha …', 'Flasche, Dose …': 'Botella, lata …',
  'Verderb buchen': 'Registrar desperdicio', 'Auf Einkaufsliste': 'A la lista de la compra',
  'Artikel aus dem Lager entfernen': 'Quitar artículo de la despensa', 'Suche …': 'Buscando …',
  'Keine Treffer – Werte bitte manuell eintragen.': 'Sin resultados: introduce los valores manualmente.',
  'Lager: Nachkauf': 'Despensa: reposición', 'unter Mindestbestand': 'por debajo del mínimo',
  'letzte 12 Monate': 'últimos 12 meses', 'letzte 12 Wochen': 'últimas 12 semanas', 'Wochen': 'Semanas', 'Monate': 'Meses',
  'Woche': 'Semana', 'Wert €': 'Valor €', 'Zugänge vs. Abgänge': 'Entradas vs. salidas',
  'Bestandsmenge im Verlauf': 'Evolución de la cantidad en existencias', 'Lagerwert im Verlauf': 'Evolución del valor de la despensa',
  'Kritische Bestände': 'Existencias críticas', 'Nachkauf auf die Einkaufsliste': 'Reposición a la lista de la compra',
  'Alles im grünen Bereich. Für Warnungen bei den Artikeln einen Mindestbestand setzen.': 'Todo en orden. Define un mínimo en los artículos para recibir avisos.',
  'Im Zeitraum noch kein bewerteter Verbrauch.': 'Aún no hay consumo valorado en el periodo.',
  'Top-Kostentreiber': 'Mayores costes', 'Kein Verderb im Zeitraum.': 'Sin desperdicio en el periodo.',
  'Verderb nach Artikel': 'Desperdicio por artículo', 'Ladenhüter': 'Productos sin rotación', 'nie verbraucht': 'nunca consumido',
  'seit 30 Tagen unbewegt': 'sin movimiento desde hace 30 días',
  'Kein gebundenes Kapital ohne Verbrauch.': 'No hay capital inmovilizado sin consumo.',
  'Noch keine Bewegungen. Frühere manuelle Zugänge und Inventuren wurden nicht protokolliert.': 'Aún no hay movimientos. Las entradas manuales e inventarios anteriores no se registraron.',
  'Aus den gebuchten Bewegungen rückgerechnet. Frühere manuelle Zugänge und Inventuren fehlen im Journal.': 'Calculado a partir de los movimientos registrados. Las entradas manuales e inventarios anteriores faltan en el diario.',
  // --- Belege ---
  '+ WE Einkauf': '+ EM Compra', '− WA Verbrauch': '− SM Consumo', '± Inventur': '± Inventario', '→ Direktverzehr': '→ Consumo directo', '↺ Storno': '↺ Anulación', 'Inventar-Modul deaktiviert': 'Módulo de inventario desactivado',
  'Ungültiger Belegkopf oder keine Positionen': 'Cabecera de documento no válida o sin posiciones',
  'Keine Artikel-ID angegeben.': 'No se indicó el ID del artículo.', 'Wert darf nicht 0 sein.': 'El valor no puede ser 0.',
  'Wert muss positiv sein.': 'El valor debe ser positivo.', 'Menge darf nicht 0 sein.': 'La cantidad no puede ser 0.',
  'Wareneingang braucht eine positive Menge.': 'La entrada de mercancía necesita una cantidad positiva.',
  'Verbrauch braucht eine negative Menge.': 'El consumo necesita una cantidad negativa.',
  'Artikel nicht im Bestand vorhanden.': 'El artículo no está en las existencias.',
  'Beleg nicht stornierbar': 'Documento no anulable', 'Frühere Bewegungen nachtragen': 'Registrar movimientos anteriores',
  'Nachtragen …': 'Registrar …', 'Nachtragen': 'Registrar', 'Belegnummer, Text oder Artikel suchen': 'Buscar nº de documento, texto o artículo',
  'Wareneingänge': 'Entradas de mercancía', 'Warenausgänge': 'Salidas de mercancía', 'Inventuren/Stornos': 'Inventarios/anulaciones',
  'Keine Belege für diesen Filter.': 'No hay documentos para este filtro.', 'ohne Bestandsänderung': 'sin cambio de existencias',
  'Bestand danach': 'Existencias después', 'Beleg stornieren': 'Anular documento', 'Beleg stornieren?': '¿Anular documento?', 'Stornieren': 'Anular',
  'Noch keine Materialbelege zu diesem Artikel. Frühere Bewegungen stehen unter „Bewegungen“.': 'Aún no hay documentos de material para este artículo. Los movimientos anteriores están en «Movimientos».',
  'Frühere Bewegungen nachtragen?': '¿Registrar movimientos anteriores?',
  // --- Inventory: Scan, Bon, Bestand ---
  'Auswärts-Modus aus – Verbrauch wird wieder vom Lager gebucht': 'Modo fuera de casa desactivado: el consumo vuelve a descontarse de la despensa',
  '🍽️ Als auswärts markiert – Lagerabgang zurückgebucht': '🍽️ Marcado como fuera de casa: salida de la despensa revertida',
  'Vom Lager abgebucht': 'Descontado de la despensa', 'Auswärts umschalten': 'Alternar fuera de casa',
  '🍽️ Auswärts gegessen – jetzt doch vom Lager abbuchen': '🍽️ Comido fuera: descontar de la despensa de todos modos',
  '🍽️ Auswärts gegessen (Lagerabgang zurückbuchen)': '🍽️ Comido fuera (revertir salida de la despensa)',
  'Bon scannen': 'Escanear ticket', 'Lager & Einkäufe': 'Despensa y compras',
  'Warenwirtschaft & Einkaufsarchiv': 'Gestión de existencias y archivo de compras',
  'Kassenbon-Scan, Lagerbestand & Kosten (bucht Verbrauch automatisch)': 'Escáner de tickets, existencias y costes (registra el consumo automáticamente)',
  'Aus': 'Desactivado', 'Canvas-Kontext nicht verfügbar.': 'Contexto de canvas no disponible.',
  'Bildkomprimierung ergab leere Daten.': 'La compresión de la imagen no devolvió datos.',
  'Zeitüberschreitung beim Laden des Fotos.': 'Tiempo de espera agotado al cargar la foto.',
  'Foto konnte nicht gelesen werden (Format?).': 'No se pudo leer la foto (¿formato?).',
  'Unbekannter Fehler': 'Error desconocido', 'Keine Internetverbindung.': 'Sin conexión a Internet.',
  'Kassenbon scannen': 'Escanear ticket de compra',
  'Gemini API-Key fehlt (derselbe Key wie bei „KI-Mahlzeit scannen“).': 'Falta la clave API de Gemini (la misma que en «Escanear comida con IA»).',
  '🔑 API-Key gespeichert': '🔑 Clave API guardada', 'Direkt': 'Directo',
  'Position abgelehnt – wird nicht übernommen.': 'Posición rechazada: no se aplicará.',
  'Bitte kurz beschreiben, was falsch erkannt wurde.': 'Describe brevemente qué se reconoció mal.',
  'Gemini API-Key fehlt.': 'Falta la clave API de Gemini.', '✓ Position neu ausgewertet': '✓ Posición reevaluada',
  'Neu-Auswertung fehlgeschlagen:': 'Error en la reevaluación:', 'Fehler': 'Error',
  'Foto nicht mehr verfügbar – bitte Bon erneut scannen.': 'La foto ya no está disponible: escanea el ticket de nuevo.',
  'Wird neu ausgewertet …': 'Reevaluando …', '✓ Bon neu ausgewertet': '✓ Ticket reevaluado', 'Bon neu auswerten': 'Reevaluar ticket',
  'Bitte zuerst den Gemini API-Key eintragen.': 'Introduce primero la clave API de Gemini.',
  'Foto wird vorbereitet …': 'Preparando la foto …', 'Unbekannt': 'Desconocido', 'Lager-Treffer': 'Coincidencia en despensa', 'bekannt': 'conocido',
  'Buchungsart': 'Tipo de registro', 'Lager = in den Bestand · Direkt = sofort verzehrt · Sonst. = kein Lebensmittel': 'Despensa = a las existencias · Directo = consumido al momento · Otros = no es alimento',
  'Menge unbekannt – wird archiviert, aber nicht in den Bestand gebucht.': 'Cantidad desconocida: se archiva, pero no se registra en las existencias.',
  'Ins heutige Daily Log übernehmen': 'Añadir al registro diario de hoy',
  'Bestand war geschätzt – wird mit diesem Bon-Preis neu bewertet.': 'Las existencias eran estimadas: se revalorarán con el precio de este ticket.',
  'Einspruch': 'Objeción', 'Was stimmt nicht? z. B. „1 kg, kein Lebensmittel, Preis 2,49“': '¿Qué no es correcto? p. ej. «1 kg, no es alimento, precio 2,49»',
  'Neu auswerten': 'Reevaluar', 'Ablehnen': 'Rechazar', 'Oder Werte oben direkt korrigieren.': 'O corrige los valores directamente arriba.',
  'Bon prüfen': 'Revisar ticket',
  'Jede Position ist Lager (Vorrat), Direkt (sofort verzehrt) oder Sonstiges. Werte können vor dem Buchen korrigiert werden.': 'Cada posición es Despensa (provisión), Directo (consumido al momento) u Otros. Puedes corregir los valores antes de registrar.',
  'Keine Positionen erkannt.': 'No se reconocieron posiciones.', 'Einspruch gegen die gesamte Auswertung': 'Objeción a toda la evaluación',
  'z. B. „Datum ist 12.03., Markt ist EDEKA, Pfand fehlt“': 'p. ej. «La fecha es 12.03., el comercio es EDEKA, falta el depósito»',
  'Bon bereits erfasst?': '¿Ticket ya registrado?', 'Trotzdem speichern': 'Guardar de todos modos',
  'Einkauf löschen?': '¿Eliminar compra?', 'Einkauf löschen': 'Eliminar compra',
  'Bestand durchsuchen': 'Buscar en existencias', 'Nachkauf': 'Reposición',
  'Keine Artikel unter dem Mindestbestand (Mindestbestand je Artikel setzen).': 'Ningún artículo por debajo del mínimo (define un mínimo por artículo).',
  'Keine Artikel im Lager. Scanne einen Kassenbon oder buche einen Zugang.': 'No hay artículos en la despensa. Escanea un ticket o registra una entrada.',
  'Lagerartikel entfernen?': '¿Quitar artículo de la despensa?', 'Markt oder Artikel suchen …': 'Buscar comercio o artículo …',
  'Alle Monate': 'Todos los meses', 'Direktverzehr': 'Consumo directo', '· kein Lebensmittel': '· no es alimento', 'Gesamt': 'Total',
  'In diesem Monat noch kein gebuchter Verbrauch.': 'Aún no hay consumo registrado este mes.',
  'Ausgaben vs. Verbrauch': 'Gastos vs. consumo', 'Top-Kostentreiber (aktueller Monat)': 'Mayores costes (mes actual)',
  'Unterwegs / Direktverzehr': 'Fuera de casa / consumo directo', 'Suchtreffer': 'Resultados de búsqueda',
  'Bestand ohne Bon buchen': 'Registrar existencias sin ticket',
  'Bestehende Vorräte erfassen. Zählt nicht als Einkauf, nur als Lagerzugang.': 'Registra provisiones existentes. No cuenta como compra, solo como entrada en la despensa.',
  'Unbekannter Inhalt (z. B. Glas ohne Etikett)? KI-Vorschlag per Foto': '¿Contenido desconocido (p. ej. tarro sin etiqueta)? Sugerencia de IA por foto',
  'Hinweis optional: z. B. „Weckglas 1 l“, „trocken“, „Küchenschrank“': 'Nota opcional: p. ej. «tarro de 1 l», «seco», «armario de cocina»',
  'Artikel (Suchbegriff oder eigener Name)': 'Artículo (término de búsqueda o nombre propio)', 'z. B. Haferflocken, Olivenöl …': 'p. ej. copos de avena, aceite de oliva …',
  'Nährwerte je 100 g/ml (optional, z. B. von der Packung)': 'Valores nutricionales por 100 g/ml (opcional, p. ej. del envase)',
  'Ohne Eingabe sucht die App die Nährwerte später automatisch auf der Artikelseite.': 'Si no los introduces, la app buscará los valores nutricionales automáticamente más tarde en la página del artículo.',
  'Zum Bestand buchen': 'Registrar en existencias', 'Eigene Einkäufe (Ø-Preis)': 'Compras propias (precio medio)',
  'Typischer Preis (Schätzung, gespeichert)': 'Precio típico (estimación, guardado)', 'Typischer Preis je kg (KI-Schätzung)': 'Precio típico por kg (estimación de IA)',
  'Wird ohne Wert gebucht.': 'Se registra sin valor.', 'Preis wird ermittelt …': 'Calculando precio …',
  'Alle Lagerartikel sind bereits bewertet.': 'Todos los artículos de la despensa ya están valorados.',
  'Preise werden ermittelt …': 'Calculando precios …', 'KI-Schätzung fehlgeschlagen': 'Error en la estimación de IA',
  'Gemini API-Key fehlt – nur eigene Preise möglich.': 'Falta la clave API de Gemini: solo son posibles precios propios.',
  'Bestand bewerten': 'Valorar existencias', 'Bewertung übernehmen': 'Aplicar valoración', 'Nachträgliche Bewertung': 'Valoración posterior',
  'pro Portion': 'por porción',
  'Gemini API-Key fehlt (im Bon-Scan oder bei „KI-Mahlzeit scannen“ hinterlegen).': 'Falta la clave API de Gemini (guárdala en el escaneo de tickets o en «Escanear comida con IA»).',
  'Nährwerte werden ausgelesen …': 'Leyendo valores nutricionales …',
  'Keine Nährwerttabelle erkannt – bitte näher heran oder von Hand eintragen.': 'No se reconoció ninguna tabla nutricional: acércate más o introdúcela a mano.',
  'Foto der Nährwerttabelle (KI)': 'Foto de la tabla nutricional (IA)', 'Werte übernommen – bitte kurz prüfen.': 'Valores aplicados: revísalos brevemente.',
  'Glas ca. 750 ml, zu 2/3 gefüllt, Schüttdichte ca. 0,8': 'Tarro de ca. 750 ml, lleno a 2/3, densidad aparente ca. 0,8',
  'Nichts erkannt – bitte ein schärferes Foto machen oder von Hand eintragen.': 'No se reconoció nada: haz una foto más nítida o introdúcelo a mano.',
  'KI-Schätzung aus Foto (typischer Preis)': 'Estimación de IA a partir de foto (precio típico)',
  'Verdorben': 'Estropeado', 'Abgelaufen': 'Caducado', 'Zu viel gekocht': 'Cocinado de más',
  'Gesamten Bestand vernichten': 'Desechar todas las existencias', 'Vernichten & ausbuchen': 'Desechar y dar de baja',
  'Bitte eine Menge > 0 angeben': 'Indica una cantidad > 0', 'Neuer Lagerartikel': 'Nuevo artículo de la despensa',
  '(zum bisherigen Ø-Preis)': '(al precio medio actual)', '(ohne Preis – Bewertung folgt beim nächsten Bon)': '(sin precio: se valorará con el próximo ticket)',
  'Keine Treffer – eigener Name wird übernommen.': 'Sin resultados: se usará el nombre propio.',
  'Bitte einen Artikel angeben': 'Indica un artículo', 'Preis geschätzt': 'Precio estimado',
  'Als Direktverzehr verbuchen (optional)': 'Registrar como consumo directo (opcional)',
  'Mit Preis wird ein Einkaufsbeleg angelegt (kein Lagerabgang); Kalorien/Makros kommen aus dem Foto.': 'Con precio se crea un documento de compra (sin salida de la despensa); las calorías/macros provienen de la foto.',
  'z. B. Nordsee': 'p. ej. Nordsee', '⏳ Bon wird ausgelesen …': '⏳ Leyendo ticket …',
  'Anderen Bon scannen (füllt Preis & Markt)': 'Escanear otro ticket (rellena precio y comercio)', 'Bon scannen (füllt Preis & Markt)': 'Escanear ticket (rellena precio y comercio)',
  'Position': 'Posición', 'Keine Positionen auf dem Bon erkannt.': 'No se reconocieron posiciones en el ticket.', 'Bon konnte nicht gelesen werden:': 'No se pudo leer el ticket:',
  // --- Rezepte aus Vorräten / Favoriten ---
  'Favorit': 'Favorito', '· erscheint oben im Food-Tab': '· aparece arriba en la pestaña Food', 'Markieren': 'Marcar',
  'Favoriten · 1 Tipp loggt eine Portion': 'Favoritos · 1 toque registra una porción', '1 Portion loggen': 'Registrar 1 porción',
  'Portionsgröße wählen': 'Elegir tamaño de porción', 'Wie viele Portionen loggen? Zutaten werden vom Lager abgebucht.': '¿Cuántas porciones registrar? Los ingredientes se descuentan de la despensa.',
  'Rückgängig': 'Deshacer', 'Eintrag zurückgenommen': 'Registro revertido', '100 % vorrätig': '100 % disponible',
  'Keine Vorräte im Lager – der Filter zeigt dann alle Rezepte.': 'No hay provisiones en la despensa: el filtro mostrará todas las recetas.',
  'Kein Bestand im Lager – erst Vorräte erfassen': 'No hay existencias en la despensa: registra primero provisiones',
  'Zutaten': 'Ingredientes', '· Vorrat': '· en despensa', '· fehlt': '· falta', 'Neu generieren': 'Generar de nuevo',
  '✨ KI-Rezept aus Vorräten': '✨ Receta de IA con tus provisiones',
  'z. B. vegetarisch, schnell, proteinreich, Abendessen': 'p. ej. vegetariano, rápido, alto en proteína, cena', 'Wünsche (optional)': 'Preferencias (opcional)',
  'Portionen': 'Porciones', 'Gemini API Key hinterlegen': 'Guardar clave API de Gemini', '⏳ Rezept wird erstellt …': '⏳ Creando receta …',
  'Rezept generieren': 'Generar receta', 'Bitte zuerst deinen Gemini API Key hinterlegen.': 'Guarda primero tu clave API de Gemini.',
  'Kein Bestand im Lager.': 'No hay existencias en la despensa.', 'Die KI hat keine verwertbaren Zutaten geliefert.': 'La IA no devolvió ingredientes utilizables.',
  'KI-Rezept': 'Receta de IA', 'Fehler bei der Rezepterstellung:': 'Error al crear la receta:',
  // --- Food / Sync / Allgemein (app.js) ---
  'Mahlzeit': 'Comida', 'Zutat': 'Ingrediente', 'KI-Mahlzeit': 'Comida con IA', 'Körperalter': 'Edad corporal', 'Eiweiß': 'Proteína',
  'Noch keine Mahlzeiten geloggt': 'Aún no hay comidas registradas', 'Tagesbilanz ergänzen': 'Completar balance diario',
  'Als Nächstes:': 'Siguiente:', 'Nächster Satz wartet – weiter geht’s.': 'La siguiente serie espera: ¡adelante!',
  'Tägliche Routinen': 'Rutinas diarias',
  'Dieser Browser unterstützt keine System-Benachrichtigungen (In-App-Hinweise bleiben aktiv).': 'Este navegador no admite notificaciones del sistema (los avisos dentro de la app siguen activos).',
  'Browser-Benachrichtigungen wurden nicht freigegeben.': 'No se han permitido las notificaciones del navegador.', 'Noch nicht freigegeben': 'Aún no permitido',
  'Für heute ausblenden': 'Ocultar por hoy', 'Ton & Hinweis nach Ablauf der Pause': 'Sonido y aviso al terminar el descanso',
  'Heute alles im grünen Bereich': 'Hoy todo en orden',
  'Cloud-Sync läuft…': 'Sincronización en la nube en curso…', 'Offline – Änderungen werden lokal gespeichert': 'Sin conexión: los cambios se guardan localmente',
  'Sync-Fehler': 'Error de sincronización', 'Mit Cloud synchronisiert': 'Sincronizado con la nube',
  'Alle Eingaben werden lokal gespeichert': 'Todas las entradas se guardan localmente', 'Kein Sync': 'Sin sincronización',
  'Cloud-Sync nicht eingerichtet.': 'Sincronización en la nube no configurada.', 'Dieses Gerät wird nicht mit anderen abgeglichen.': 'Este dispositivo no se sincroniza con otros.',
  'Zeitüberschreitung bei Cloud-Sync': 'Tiempo de espera agotado en la sincronización', 'Konflikt erkannt – führe Cloud-Daten zusammen…': 'Conflicto detectado: fusionando datos de la nube…',
  '☁️ Offline-Änderungen erfolgreich synchronisiert': '☁️ Cambios sin conexión sincronizados correctamente',
  '☁️ Offline-Änderungen mit Cloud abgeglichen': '☁️ Cambios sin conexión sincronizados con la nube',
  'Offline · lokal gespeichert': 'Sin conexión · guardado localmente', '📡 Du bist aktuell offline – Cloud-Download nicht möglich.': '📡 Ahora mismo estás sin conexión: no es posible descargar de la nube.',
  'Habit löschen?': '¿Eliminar hábito?', 'Das eigene Habit wird dauerhaft entfernt.': 'El hábito propio se eliminará definitivamente.',
  'Zigaretten & Vape gebündelt': 'Cigarrillos y vapeo agrupados', 'Trainingstage in der 30-Tage-Heatmap': 'Días de entreno en el mapa de calor de 30 días',
  'Tägliche Basics (Kreatin, Skincare, Sertralin)': 'Básicos diarios (creatina, skincare, sertralina)',
  'Karten flexibel an-/abwählen oder eigene Habits erstellen. Vorhandene Logs bleiben beim Ausblenden erhalten.': 'Activa o desactiva tarjetas o crea hábitos propios. Los registros existentes se conservan al ocultarlas.',
  'Gespeichert': 'Guardado', 'gespeichert': 'guardado',
  '✓ Kombi-Vorschlag in die Tagesbilanz übernommen': '✓ Sugerencia combinada añadida al balance diario', 'Rezepte oder Snacks': 'Recetas o snacks',
  'Drüber': 'Exceso', 'Offen': 'Libre',
  '1 Trainingseinheit diese Woche — vielleicht passt noch eine zweite rein': '1 sesión de entrenamiento esta semana: quizá quepa una segunda',
  'Noch wenige Einträge in diesem Zeitraum — starte einfach mit deiner nächsten Mahlzeit oder Einheit': 'Aún hay pocos registros en este periodo: empieza con tu próxima comida o sesión',
  'Alle 7-Tage-Werte im Überblick.': 'Todos los valores de 7 días de un vistazo.', 'Ernährung & Protein': 'Nutrición y proteína',
  'Legende & Info zum Verlauf': 'Leyenda e info de la evolución', 'Wasser-Details & Gläser anzeigen': 'Mostrar detalles del agua y vasos',
  'Deine täglichen Habits direkt auf der Startseite': 'Tus hábitos diarios directamente en la pantalla de inicio',
  '✓ / Grün:': '✓ / Verde:', 'Routine nicht erledigt': 'Rutina no completada', '✕ / Grün': '✕ / Verde', 'nicht konsumiert': 'no consumido',
  'Importiert automatisch Gewicht, Körperfett, Muskelmasse & Bio-Alter aus deiner Smartwaage.': 'Importa automáticamente peso, grasa corporal, masa muscular y edad biológica de tu báscula inteligente.',
  'Schnelle Tabellen-Bearbeitung der letzten 30 Tage.': 'Edición rápida en tabla de los últimos 30 días.',
  'Dein jeweils aktuelles Gewicht fließt automatisch in die dynamische Tagesbedarfs-Formel ein.': 'Tu peso actual se incorpora automáticamente a la fórmula dinámica de gasto diario.',
  'Favoriten für zwischendurch': 'Favoritos para picar entre horas', 'Tippe ein Rezept an:': 'Toca una receta:',
  'Übernimmt 1 Portion direkt in deine Tagesbilanz.': 'Añade 1 porción directamente a tu balance diario.',
  'Sprich ein komplettes neues Rezept frei ein.': 'Dicta una receta nueva completa.', 'Grün:': 'Verde:', 'Noch nicht erfasst': 'Aún no registrado',
  'Startet eine bisherige Einheit direkt mit deinen letzten Gewichten & Wiederholungen vorbefüllt.': 'Inicia una sesión anterior con tus últimos pesos y repeticiones ya rellenados.',
  'Im Training startet nach 2 Übungen automatisch deine 3:30-Min.-Standardpause (jederzeit auf Einzel-Modus umschaltbar).': 'En el entrenamiento, tras 2 ejercicios empieza automáticamente tu descanso estándar de 3:30 min (puedes cambiar a modo individual en cualquier momento).',
  'Übungs-Detailseiten & Bibliothek': 'Páginas de detalle y biblioteca de ejercicios', 'Intensitäts-Farbskala nach Satzvolumen': 'Escala de color de intensidad según volumen de series',
  'Hauptfokus (kräftig blau):': 'Foco principal (azul intenso):', 'Meiste Sätze im gewählten Zeitraum': 'Más series en el periodo elegido',
  'Geringe / ergänzende Belastung': 'Carga baja / complementaria',
  'Höchstes bewegtes Gewicht pro Trainingstag.': 'Mayor peso movido por día de entreno.',
  'Summe aus Gewicht × Wiederholungen über alle Sätze.': 'Suma de peso × repeticiones de todas las series.',
  'Geschätztes Maximalgewicht für 1 Wiederholung (Epley-Formel).': 'Peso máximo estimado para 1 repetición (fórmula de Epley).',
  'Info zum Schnell-Check': 'Info del chequeo rápido', 'Gewicht & Körperwerte': 'Peso y medidas corporales', 'Info zu Gewicht & FitDays Import': 'Info sobre peso e importación de FitDays',
  'Vorheriger Tag': 'Día anterior', 'Nächster Tag': 'Día siguiente', 'Tagesbilanz öffnen': 'Abrir balance diario', 'Wasser-Details öffnen': 'Abrir detalles del agua',
  'Gewicht & Körperwerte öffnen': 'Abrir peso y medidas', 'Food öffnen': 'Abrir Food', 'Lager öffnen': 'Abrir despensa', 'Sport öffnen': 'Abrir deporte', 'Habits öffnen': 'Abrir hábitos',
  'Dieses Rezept hat noch keine Zutaten.': 'Esta receta aún no tiene ingredientes.',
  'Speicherplatz voll – bitte zuerst ältere Rezeptfotos entfernen.': 'Almacenamiento lleno: elimina antes fotos de recetas antiguas.',
  '📸 Foto zum Rezept hinzugefügt': '📸 Foto añadida a la receta', 'Das Rezeptfoto wird aus diesem Rezept gelöscht.': 'La foto se eliminará de esta receta.',
  'KI-Assistent fragen & Zutaten ergänzen': 'Preguntar al asistente de IA y completar ingredientes',
  'Mikrofon wird in diesem Browser nicht unterstützt.': 'Este navegador no admite el micrófono.',
  '✓ Sprachaufnahme gespeichert – starte KI-Antwort…': '✓ Grabación guardada: iniciando respuesta de IA…',
  '🔴 Aufnahme läuft… Frag z. B. „Passt Avocado dazu?“ oder „Was passt noch gut dazu?“': '🔴 Grabando… Pregunta p. ej. «¿Le va bien el aguacate?» o «¿Qué más combina bien?»',
  '🔴 Hört live zu… Frag z. B. „Passt Avocado dazu?“ oder „Was passt noch gut?“': '🔴 Escuchando en directo… Pregunta p. ej. «¿Le va bien el aguacate?» o «¿Qué más combina bien?»',
  '✓ Gemini API Key gespeichert': '✓ Clave API de Gemini guardada',
  'Was passt noch gut dazu?': '¿Qué más combina bien?', 'Was macht es frischer & würziger?': '¿Qué lo hace más fresco y sabroso?',
  'Zubereitung ins Rezept übernehmen': 'Añadir preparación a la receta',
  'Bitte zuerst oben deinen Gemini API Key speichern.': 'Guarda primero arriba tu clave API de Gemini.',
  'Bitte sprich oder tippe zuerst deine Frage zum Rezept ein.': 'Primero dicta o escribe tu pregunta sobre la receta.',
  '⚡ KI prüft dein Rezept, passende Zutaten & Zubereitung…': '⚡ La IA revisa tu receta, ingredientes adecuados y preparación…',
  '(Noch keine Zubereitungsschritte hinterlegt)': '(Aún no hay pasos de preparación)', '(keine)': '(ninguno)',
  'Hier sind passende Ergänzungen für dein Rezept.': 'Aquí tienes complementos adecuados para tu receta.',
  'Bitte wähle mindestens eine Zutat aus.': 'Elige al menos un ingrediente.',
  '✓ Sprachaufnahme gespeichert – tippe jetzt auf „KI-Tag“ oder „KI-Woche (7T)“.': '✓ Grabación guardada: toca ahora «IA-Día» o «IA-Semana (7D)».',
  '🔴 Aufnahme läuft… Sprich deine Wünsche für den Tag oder die Woche ein.': '🔴 Grabando… Dicta tus preferencias para el día o la semana.',
  '✓ Wunsch übernommen – tippe jetzt auf „KI-Tag“ oder „KI-Woche (7T)“.': '✓ Preferencia aplicada: toca ahora «IA-Día» o «IA-Semana (7D)».',
  '🔴 Hört live zu… Sprich deine Wünsche für den Tag oder die Woche ein.': '🔴 Escuchando en directo… Dicta tus preferencias para el día o la semana.',
  'Bitte lege zuerst mindestens ein Rezept oder einen Snack an – oder nutze den KI-Plan.': 'Crea primero al menos una receta o un snack, o usa el plan de IA.',
  'Bitte zuerst deinen Gemini API Key (z. B. über KI-Analyse oder Sprach-Log) speichern.': 'Guarda primero tu clave API de Gemini (p. ej. en análisis de IA o registro por voz).',
  '⚡ KI erstellt abwechslungsreichen 7-Tage-Wochenplan mit Rezepten & Zutaten…': '⚡ La IA crea un plan semanal variado de 7 días con recetas e ingredientes…',
  '⚡ KI erstellt passenden Vorschlag für deine Anfrage…': '⚡ La IA crea una sugerencia adecuada para tu petición…',
  'KI-Wochenplan enthielt keine gültigen Tage.': 'El plan semanal de IA no contenía días válidos.', 'KI hat keine Mahlzeiten geliefert.': 'La IA no devolvió comidas.',
  'Sprich oder tippe deine Wünsche für die Woche (z. B. Mo–Fr high protein, 2× Pasta, 1× Lachs, abends leicht…)': 'Dicta o escribe tus preferencias para la semana (p. ej. lun–vie alto en proteína, 2× pasta, 1× salmón, cenas ligeras…)',
  '📖 Öffnen →': '📖 Abrir →', 'Kühlregal & Proteine': 'Refrigerados y proteínas',
  'Noch keine Mahlzeiten im 7-Tage-Plan – wähle unten einfach Rezepte aus.': 'Aún no hay comidas en el plan de 7 días: elige recetas abajo.',
  'Bitte zuerst mindestens ein Rezept oben auswählen.': 'Elige primero al menos una receta arriba.',
  'Alle Einträge werden gelöscht, auch die bereits abgehakten.': 'Se eliminarán todas las entradas, también las ya marcadas.', 'Alles löschen': 'Borrar todo',
  'Zwischenablage in diesem Browser nicht verfügbar': 'Portapapeles no disponible en este navegador', '▲ Füllen': '▲ Rellenar',
  'Einkaufsliste schließen': 'Cerrar lista de la compra', 'Menge / Einheit anpassen': 'Ajustar cantidad / unidad',
  'Füge unten einen Artikel hinzu oder fülle sie direkt aus deinem Wochenplan bzw. deinen Rezepten.': 'Añade abajo un artículo o rellénala directamente desde tu plan semanal o tus recetas.',
  'Hinzufügen': 'Añadir', 'Legende & Bedienung der Heatmap': 'Leyenda y uso del mapa de calor', '✓ Menge übernommen': '✓ Cantidad aplicada',
  '⚠️ Du hast noch keine Zutaten eingegeben. Bitte füge mindestens eine Zutat hinzu.': '⚠️ Aún no has introducido ingredientes. Añade al menos uno.',
  'Rezept löschen?': '¿Eliminar receta?', 'Das Rezept wird dauerhaft gelöscht. Das lässt sich nicht rückgängig machen.': 'La receta se eliminará definitivamente. No se puede deshacer.',
  'FitDays Import Fehler:': 'Error de importación de FitDays:', 'Fehler beim Lesen der FitDays-Datei:': 'Error al leer el archivo de FitDays:',
  'FitDays Drive Import Fehler:': 'Error de importación de FitDays desde Drive:', 'unbekannter Fehler': 'error desconocido',
  'Mahlzeit per KI analysieren': 'Analizar comida con IA', 'Profilfoto Großansicht': 'Foto de perfil ampliada', 'Großansicht schließen': 'Cerrar vista ampliada',
  'Profilfoto Originalgröße': 'Foto de perfil en tamaño original', 'Kein gültiges Bildformat.': 'Formato de imagen no válido.',
  'Foto konnte nicht verarbeitet werden': 'No se pudo procesar la foto', 'Bitte ein gültiges Gewicht eingeben': 'Introduce un peso válido',
  'Der Key ist dein Zugang – kein Konto, kein Passwort-Reset. Notiere ihn dir.': 'La clave es tu acceso: sin cuenta ni restablecimiento de contraseña. Anótala.',
  'Wer den Key kennt, kann deine Daten sehen. Nicht teilen.': 'Quien conozca la clave puede ver tus datos. No la compartas.',
  'Zusätzlich: Unter Backup kannst du jederzeit eine .json-Datei herunterladen.': 'Además: en Backup puedes descargar un archivo .json en cualquier momento.',
  '„Zum Startbildschirm hinzufügen“': '«Añadir a pantalla de inicio»', '„Zum Home-Bildschirm“': '«Añadir a pantalla de inicio»',
  'Ungültige Backup-Datei.': 'Archivo de copia de seguridad no válido.', 'Kamera-Scanner nicht verfügbar – EAN unten eingeben.': 'Escáner de cámara no disponible: introduce el EAN abajo.',
  'Netzwerkfehler bei der Open Food Facts Abfrage.': 'Error de red en la consulta a Open Food Facts.',
  'Menge in Milliliter (ml)': 'Cantidad en mililitros (ml)', 'Menge in Gramm (g)': 'Cantidad en gramos (g)',
  'Noch kein JSON-Backup erstellt – sichere deine Daten regelmäßig.': 'Aún no has creado una copia JSON: guarda tus datos con regularidad.',
  'heute': 'hoy', 'Mit Sync-Status-Punkt': 'Con punto de estado de sincronización', 'Auf allen Geräten gleich': 'Igual en todos los dispositivos',
  'Wird über deinen Sync-Key abgeglichen.': 'Se sincroniza mediante tu clave de sincronización.',
  'Nur dieses Gerät – beim Einschalten gilt diese Auswahl überall.': 'Solo este dispositivo: al activarlo, esta selección se aplica en todas partes.',
  'Tabs & Heute anpassen': 'Personalizar pestañas y Hoy',
  'Wähle, welche Punkte aus dem Profilmenü als Icon direkt im Header erscheinen.': 'Elige qué elementos del menú de perfil aparecen como icono en la cabecera.',
  'Bitte zuerst deinen Gemini API-Key einfügen.': 'Pega primero tu clave API de Gemini.', '✓ Gemini API-Key lokal gespeichert — gilt für alle KI-Funktionen': '✓ Clave API de Gemini guardada localmente: vale para todas las funciones de IA',
  'Foto-Scan, Sprach-Log, Rezept-KI, Essensplan & Trainings-Diktat': 'Escaneo de fotos, registro por voz, IA de recetas, plan de comidas y dictado de entrenos',
  'Gemini hat eine leere Antwort zurückgegeben.': 'Gemini devolvió una respuesta vacía.', 'Foto konnte nicht gelesen werden.': 'No se pudo leer la foto.',
  'Ungültige Bildgröße.': 'Tamaño de imagen no válido.', 'Zeitüberschreitung beim Laden des Fotos': 'Tiempo de espera agotado al cargar la foto',
  'Bildformat konnte nicht dekodiert werden.': 'No se pudo decodificar el formato de imagen.', 'Foto enthält keine lesbaren Bilddaten.': 'La foto no contiene datos de imagen legibles.',
  '⏳ Foto wird noch komprimiert...': '⏳ La foto aún se está comprimiendo...', '📖 Als Rezept speichern (inkl. Foto)': '📖 Guardar como receta (con foto)',
  'Rezept gespeichert (Foto konnte wegen vollem Speicher nicht gesichert werden)': 'Receta guardada (la foto no se pudo guardar por falta de espacio)',
  '📖 Rezept inkl. Foto gespeichert': '📖 Receta guardada con foto',
  '⚡ Schnelle Auswertung läuft…': '⚡ Evaluación rápida en curso…',
  'Es wurden weder Mahlzeiten noch aktive Habits erkannt. Versuch es etwas konkreter.': 'No se reconocieron comidas ni hábitos activos. Prueba a ser más concreto.',
  '⏳ Erstelle Rezept...': '⏳ Creando receta...', 'Es wurden keine Zutaten erkannt.': 'No se reconocieron ingredientes.',
  'Bitte zuerst eine Sprachaufnahme starten oder unten Text eingeben.': 'Inicia primero una grabación de voz o escribe texto abajo.',
  'Fehler bei der Auswertung:': 'Error en la evaluación:', 'Fehler bei der Analyse:': 'Error en el análisis:', 'Mikrofon-Fehler:': 'Error de micrófono:', 'Foto-Fehler:': 'Error de foto:',
  'Push-Fehler:': 'Error de envío:', 'Pull-Fehler:': 'Error de descarga:', 'Fehler:': 'Error:',
  // --- Sport (sport.js) ---
  '✓ speichern': '✓ guardar', '✅ Übungseinträge erfolgreich vereinheitlicht & konsolidiert.': '✅ Entradas de ejercicios unificadas y consolidadas correctamente.',
  'Alle Übungsnamen sind bereits einheitlich.': 'Todos los nombres de ejercicio ya son uniformes.', 'Aktivität': 'Actividad', 'Übung': 'Ejercicio',
  'Detail-Maske mit Übungen, Sätzen, Gewichten & Vorlagen': 'Pantalla detallada con ejercicios, series, pesos y plantillas',
  'Bitte Dauer in Minuten angeben.': 'Indica la duración en minutos.', 'Zählt für Wochenziel, Verlauf & Kalorienbonus': 'Cuenta para la meta semanal, el historial y el bono calórico',
  'Optional: Datum, Puls, Höhenmeter & Notiz': 'Opcional: fecha, pulso, desnivel y nota', 'Vorschlag: Gewicht steigern': 'Sugerencia: subir peso',
  'Die Datei enthält keine Zeilen.': 'El archivo no contiene filas.', 'RepCount Import Fehler:': 'Error de importación de RepCount:',
  'Noch nicht trainiert': 'Aún sin entrenar', 'Info zum Trainingsstart': 'Info sobre el inicio del entrenamiento',
  'Legende & Info zum Muskel-Fokus': 'Leyenda e info del foco muscular', 'Details & Sätze anzeigen': 'Mostrar detalles y series',
  'Alle Übungen, Sätze & Gewichte werden direkt vorbefüllt': 'Todos los ejercicios, series y pesos se rellenan directamente',
  'Übung wählen': 'Elegir ejercicio', 'Übungen, Gewichte & Wiederholungen diktieren': 'Dictar ejercicios, pesos y repeticiones',
  '· Antippen zum Springen': '· Toca para saltar', 'Einheit löschen?': '¿Eliminar sesión?',
  'Die Einheit wird dauerhaft aus deinem Verlauf gelöscht. Das lässt sich nicht rückgängig machen.': 'La sesión se eliminará definitivamente de tu historial. No se puede deshacer.',
  '🔴 Aufnahme läuft… Sprich deine Übungen, Gewichte & Wiederholungen ein.': '🔴 Grabando… Dicta tus ejercicios, pesos y repeticiones.',
  '🔴 Hört live zu… Sprich z. B. „Bankdrücken 80 Kilo, 10, 9, 8 Wiederholungen“.': '🔴 Escuchando en directo… Di p. ej. «Press de banca 80 kilos, 10, 9, 8 repeticiones».',
  'Bitte zuerst einsprechen oder deine Übungen eintippen.': 'Dicta primero o escribe tus ejercicios.',
  'Für komplexe Spracheingaben bitte deinen Gemini API Key (unter KI-Analyse) hinterlegen.': 'Para dictados complejos, guarda tu clave API de Gemini (en análisis de IA).',
  'Offline nicht eindeutig erkannt – z. B. „Bankdrücken 80kg 3x10“ versuchen.': 'No se reconoció con claridad sin conexión: prueba p. ej. «Press de banca 80kg 3x10».',
  'Bitte zuerst deinen Gemini API Key (unter Food → KI-Analyse) speichern.': 'Guarda primero tu clave API de Gemini (en Food → análisis de IA).',
  '⏳ KI erkennt Sätze…': '⏳ La IA reconoce las series…', '⚡ Werte Übungen, Gewichte & Wiederholungen aus…': '⚡ Evaluando ejercicios, pesos y repeticiones…',
  'noch leer': 'aún vacío', 'Keine Übungen oder Sätze erkannt – bitte kurz deutlicher wiederholen.': 'No se reconocieron ejercicios ni series: repite con más claridad.',
  '🎙️ Ausdauer-Einheit per Sprache übernommen': '🎙️ Sesión de resistencia añadida por voz',
  'Aus „Aktuelle Leistungen“ (Sport-Übersicht) entfernt': 'Quitado de «Rendimiento actual» (resumen de deporte)',
  '★ Unter „Aktuelle Leistungen“ (Sport-Übersicht) angepinnt': '★ Fijado en «Rendimiento actual» (resumen de deporte)',
  'Das Übungsfoto wird gelöscht.': 'La foto del ejercicio se eliminará.', 'Als eigene Übung mit Muskelfokus, Notizen & Verlauf speichern': 'Guardar como ejercicio propio con foco muscular, notas e historial',
  'Info zu Meine Übungen': 'Info sobre Mis ejercicios', 'Zurück zum Training': 'Volver al entrenamiento', 'Sport-Übersicht': 'Resumen de deporte',
  'Mehr Übungen anzeigen': 'Mostrar más ejercicios', 'Aktuell gespeichert:': 'Guardado actualmente:',
  '📦 Zum Lagerbestand': '📦 A las existencias de la despensa'
});

// Muster mit Platzhaltern (Zahlen, Namen, zusammengesetzte Meldungen)
(function () {
  const T = (s) => translateTextDeToEs(s);
  const posMsg = (lineNo, label, msg) => `Pos. ${lineNo}${label ? ' (' + label + ')' : ''}: ${T(msg)}`;
  ES_PATTERNS.push(
    // Belege / Validierung
    [/^Pos\. (\d+)(?: \((.+?)\))?: (.+)$/, (_, n, label, msg) => posMsg(n, label, msg)],
    [/^Unterdeckung \((.+) g verfügbar, (.+) g benötigt\)\.$/, 'Existencias insuficientes ($1 g disponibles, $2 g necesarios).'],
    [/^(.+): nur (.+) g im Bestand, Abgang wird gekappt\.$/, '$1: solo $2 g en existencias, la salida se limita.'],
    [/^(.+): Artikel nicht mehr im Bestand, Position übersprungen\.$/, '$1: el artículo ya no está en las existencias, posición omitida.'],
    [/^Beleg nicht gebucht: (.+)$/, (_, e) => 'Documento no registrado: ' + T(e)],
    [/^Direktverzehr-Beleg nicht gebucht: (.+)$/, (_, e) => 'Documento de consumo directo no registrado: ' + T(e)],
    [/^Einkauf nicht gespeichert: (.+)$/, (_, e) => 'Compra no guardada: ' + T(e)],
    [/^Inventur nicht gebucht: (.+)$/, (_, e) => 'Inventario no registrado: ' + T(e)],
    [/^Verderb nicht gebucht: (.+)$/, (_, e) => 'Desperdicio no registrado: ' + T(e)],
    [/^Zugang nicht gebucht: (.+)$/, (_, e) => 'Entrada no registrada: ' + T(e)],
    [/^Storno fehlgeschlagen: (.+)$/, (_, e) => 'Error al anular: ' + (e === 'unbekannt' ? 'desconocido' : T(e))],
    [/^Bestand aufgebraucht: (.+)$/, 'Existencias agotadas: $1'],
    [/^Storno (\S+): Bon gelöscht \((.*)\)$/, 'Anulación $1: ticket eliminado ($2)'],
    [/^Storno (\S+): (.+)$/, 'Anulación $1: $2'],
    [/^Storno zu (.+)$/, 'Anulación de $1'],
    [/^Storniert(?: durch (.+))?$/, (_, by) => by ? `Anulado por ${by}` : 'Anulado'],
    [/^Beleg (.+?)( \(storniert\))?$/, (_, id, rev) => `Documento ${id}${rev ? ' (anulado)' : ''}`],
    [/^Materialbeleg (.+) ansehen$/, 'Ver documento de material $1'],
    [/^Einkauf: (.+)$/, 'Compra: $1'],
    [/^Direktverzehr: (.+)$/, 'Consumo directo: $1'],
    [/^Daily Log: (.+)$/, 'Registro diario: $1'],
    [/^Verderb: (.+) \((.+)\)$/, (_, n, r) => `Desperdicio: ${n} (${{ 'Verdorben': 'estropeado', 'Abgelaufen': 'caducado', 'Zu viel gekocht': 'cocinado de más' }[r] || r})`],
    [/^Anfangsbestand \(Nachtragung\): (.+)$/, 'Existencias iniciales (registro posterior): $1'],
    [/^Inventur: (.+)$/, 'Inventario: $1'],
    [/^Zugang ohne Bon: (.+)$/, 'Entrada sin ticket: $1'],
    [/^Zugang: (.+) · Wert (.+)$/, 'Entrada: $1 · Valor $2'],
    [/^plus (\d+) Anfangsbestand-Belege$/, 'más $1 documentos de existencias iniciales'],
    [/^(\d+) Belege werden erzeugt\.$/, 'Se crearán $1 documentos.'],
    [/^✓ (\d+) Belege nachgetragen$/, '✓ $1 documentos registrados'],
    [/^Der Bestand ändert sich nicht\. (?:(\d+) Artikel erhalten einen Anfangsbestand-Beleg für nicht protokollierte Altbewegungen\. )?Das geht nur einmal\.$/,
      (_, n) => 'Las existencias no cambian. ' + (n ? `${n} artículos reciben un documento de existencias iniciales por movimientos antiguos no registrados. ` : '') + 'Esto solo se puede hacer una vez.'],
    [/^(.+) · (\d+) Position(?:en)?$/, (_, d, n) => `${d} · ${n} ${n === '1' ? 'posición' : 'posiciones'}`],
    [/^Weitere (\d+) anzeigen \((\d+) übrig\)$/, 'Mostrar $1 más ($2 restantes)'],
    [/^Materialbelege \((\d+)\)$/, 'Documentos de material ($1)'],
    [/^Bewegungen \((\d+)\)$/, 'Movimientos ($1)'],
    [/^Bestandsverlauf \(letzte (\d+) Belegpositionen\)$/, 'Evolución de existencias (últimas $1 posiciones de documento)'],
    [/^(.+) · Bestand (.+)$/, '$1 · Existencias $2'],
    // Lager / Artikel
    [/^(\d+) Artikel auf die Einkaufsliste gesetzt$/, '$1 artículos añadidos a la lista de la compra'],
    [/^(.+) auf die Einkaufsliste gesetzt$/, '$1 añadido a la lista de la compra'],
    [/^(.+) auf Lager$/, '$1 en despensa'],
    [/^Mindestbestand (.+)$/, 'Existencias mínimas $1'],
    [/^([\d.,~]+) Tage$/, '$1 días'],
    [/^Ø (.+) \/ Tag$/, 'Ø $1 / día'],
    [/^reicht noch ~(\d+) Tage$/, 'dura aún ~$1 días'],
    [/^Küche (.+) · Unterwegs (.+)$/, 'Cocina $1 · Fuera $2'],
    [/^(.+) je 1\.000 kcal$/, '$1 por 1.000 kcal'],
    [/^(\d+) Artikel · (.+)$/, '$1 artículos · $2'],
    [/^(\d+) Artikel$/, '$1 artículos'],
    [/^\+ (\d+) weitere$/, '+ $1 más'],
    [/^· Neubewertungen (.+)$/, '· Revalorizaciones $1'],
    [/^· Spanne (.+)$/, '· Rango $1'],
    [/^zuletzt verbraucht (.+)$/, 'último consumo $1'],
    [/^· an bis (.+)$/, '· activo hasta $1'],
    [/^Ist-Bestand \((.+)\) – Inventur$/, 'Existencias reales ($1) – inventario'],
    [/^Inhalt je Stück \((.+)\)$/, 'Contenido por unidad ($1)'],
    [/^Verlust: (.+)$/, 'Pérdida: $1'],
    [/^(\d+) Artikel bewertet$/, '$1 artículos valorados'],
    [/^✓ (.+): \+(.+) gebucht$/, '✓ $1: +$2 registrado'],
    [/^Menge \((.+)\)$/, 'Cantidad ($1)'],
    // Bon / Einkauf
    [/^🍽️ Auswärts-Modus an \((.+) h\) – kein Lagerabgang$/, '🍽️ Modo fuera de casa activo ($1 h): sin salida de la despensa'],
    [/^Für (.+) am (.+) \((.+)\) existiert schon ein Einkauf\.$/, 'Ya existe una compra para $1 el $2 ($3).'],
    [/^Positionen \((.+)\) weichen (.+) von der Bon-Summe ab – die Differenz zählt zu Sonstiges\.$/, 'Las posiciones ($1) difieren en $2 de la suma del ticket; la diferencia cuenta como Otros.'],
    [/^Bon-Summe (.+) – übrige Positionen zählen zu „Sonstiges“\. Für Vorratsware den normalen Bon-Scan nutzen\.$/, 'Suma del ticket $1: las demás posiciones cuentan como «Otros». Para productos de despensa usa el escaneo normal de tickets.'],
    [/^✓ Einkauf gespeichert · (\d+) Artikel im Lager gebucht(.*)$/, (_, n, rest) => `✓ Compra guardada · ${n} artículos registrados en la despensa` + rest
      .replace(/ · (\d+) Direktverzehr/, ' · $1 consumo directo').replace(/ \((\d+) im Daily Log\)/, ' ($1 en el registro diario)').replace(/ · (\d+) Schätzung\(en\) korrigiert/, ' · $1 estimación(es) corregida(s)')],
    [/^Eigener Bon \((.+), (.+)\)$/, 'Ticket propio ($1, $2)'],
    [/^Open Prices \(Median aus (\d+) Meldungen\)$/, 'Open Prices (mediana de $1 avisos)'],
    [/^KI-Schätzung aus Foto \((.+), (\d+) %\)$/, 'Estimación de IA a partir de foto ($1, $2 %)'],
    [/^Vorschlag übernommen(?: – (.+))?\.$/, (_, note) => 'Sugerencia aplicada' + (note ? ' – ' + note : '') + '.'],
    // Rezepte aus Vorräten
    [/^1 Zutat fehlt: (.+)$/, (_, n) => '1 ingrediente falta: ' + n.replace(' (zu wenig)', ' (insuficiente)')],
    [/^(\d+) Zutaten fehlen: (.+)$/, (_, c, n) => `Faltan ${c} ingredientes: ` + n.replace(/ \(zu wenig\)/g, ' (insuficiente)')],
    [/^(\d+) % vorrätig · (\d+) fehlen$/, '$1 % disponible · faltan $2'],
    [/^Gemini schlägt ein Gericht aus deinem aktuellen Bestand vor \((\d+) Artikel, Mengen passend zum Lager\)\.$/, 'Gemini propone un plato con tus existencias actuales ($1 artículos, cantidades acordes a la despensa).'],
    [/^✓ „(.+)“ als Rezept gespeichert$/, '✓ «$1» guardado como receta'],
    [/^([\d.,]+) g · Vorrat$/, '$1 g · en despensa'],
    [/^([\d.,]+) g · fehlt$/, '$1 g · falta'],
    // Food / Sync / Sport
    [/^(.+) L von (.+) L getrunken – noch (.+) offen\.$/, '$1 L de $2 L bebidos: faltan $3.'],
    [/^Aktuell (.+) L \/ (.+) L – noch (.+) offen\.$/, 'Ahora $1 L / $2 L: faltan $3.'],
    [/^Noch (\d+(?:[.,]\d+)?) L offen$/, 'Faltan $1 L'],
    [/^Noch (\d+) ml offen$/, 'Faltan $1 ml'],
    [/^(.+) \/ (.+) kcal erfasst – noch (.+) kcal im Bedarf\.$/, '$1 / $2 kcal registradas: faltan $3 kcal de tu objetivo.'],
    [/^Tagesbedarf um \+(.+) kcal überschritten$/, 'Gasto diario superado en +$1 kcal'],
    [/^(\d+) (Woche|Wochen) zurück$/, (_, n, w) => `Hace ${n} ${w === 'Woche' ? 'semana' : 'semanas'}`],
    [/^Aktuelle 7 Tage$/, 'Últimos 7 días'],
    [/^Offline – (\d+) lokale Änderung\(en\) warten auf Sync$/, 'Sin conexión: $1 cambio(s) local(es) esperan sincronización'],
    [/^(\d+) Änderung(?:en)? lokal vorgemerkt$/, '$1 cambio(s) anotado(s) localmente'],
    [/^(.+) – noch nicht in der Cloud(.*)$/, '$1: aún no está en la nube$2'],
    [/^⏳ (\d+) lokale Änderung\(en\) noch nicht abgeglichen$/, '⏳ $1 cambio(s) local(es) aún sin sincronizar'],
    [/^Letztes Backup vor (\d+) Tagen – Zeit für eine neue Sicherung\.$/, 'Última copia hace $1 días: es hora de una nueva copia de seguridad.'],
    [/^Anfrage von Gemini blockiert \((.+)\)\.$/, 'Solicitud bloqueada por Gemini ($1).'],
    [/^Unvollständige Antwort von Gemini \((.+)\)\.$/, 'Respuesta incompleta de Gemini ($1).'],
    [/^Zeitüberschreitung bei (.+?)(?: \(> (\d+)s\))?\.?$/, (_, m, s) => `Tiempo de espera agotado en ${m}` + (s ? ` (> ${s}s)` : '') + '.'],
    [/^Fehler: (.+)$/, (_, e) => e === "Unbekannter Fehler" ? "Error: desconocido" : "Error: " + T(e)],
    [/^Foto-Fehler: (.+)$/, (_, e) => 'Error de foto: ' + T(e)],
    [/^Mikrofon-Fehler: (.+)$/, 'Error de micrófono: $1'],
    [/^Push-Fehler: (.+)$/, 'Error de envío: $1'],
    [/^Pull-Fehler: (.+)$/, 'Error de descarga: $1'],
    [/^✓ Habit „(.+)“ hinzugefügt$/, '✓ Hábito «$1» añadido'],
    [/^✓ „(.+)“ auf der Startseite hinzugefügt \((\d+)× gegessen\)$/, '✓ «$1» añadido al balance diario ($2× comido)'],
    [/^📅 „(.+)“ für heute eingeplant$/, '📅 «$1» planificado para hoy'],
    [/^📅 „(.+) \((.+)\)“ für heute eingeplant$/, '📅 «$1 ($2)» planificado para hoy'],
    [/^Maximal (\d+) Fotos pro Rezept möglich\.$/, 'Máximo $1 fotos por receta.'],
    [/^📸 (\d+) Fotos zum Rezept hinzugefügt$/, '📸 $1 fotos añadidas a la receta'],
    [/^🛒 (\d+) Zutat\(en\)(.*) auf die Einkaufsliste gesetzt$/, '🛒 $1 ingrediente(s)$2 añadido(s) a la lista de la compra'],
    [/^🛒 (\d+) Zutat-Position\(en\) aus dem Wochenplan übernommen$/, '🛒 $1 posición(es) de ingredientes del plan semanal añadidas'],
    [/^🛒 (\d+) Zutat\(en\) aus Rezepten zur Einkaufsliste hinzugefügt$/, '🛒 $1 ingrediente(s) de recetas añadido(s) a la lista de la compra'],
    [/^🍫 „(.+)“ gespeichert — per \+ in die Bilanz loggen$/, '🍫 «$1» guardado: regístralo en el balance con +'],
    [/^🍫 „(.+)“ \((.+)\) gespeichert — per \+ in die Bilanz loggen$/, '🍫 «$1» ($2) guardado: regístralo en el balance con +'],
    [/^✓ „(.+) \((.+)\)“ in die Tagesbilanz übernommen$/, '✓ «$1 ($2)» añadido al balance diario'],
    [/^✓ (.+) wieder auf der Einkaufsliste$/, '✓ $1 de nuevo en la lista de la compra'],
    [/^✓ „(.+)“ für (.+) geloggt$/, '✓ «$1» registrado para $2'],
    [/^✓ „(.+)“ hinzugefügt$/, '✓ «$1» añadido'],
    [/^🗓️ KI-Wochenplan für (\d+) Tage erstellt$/, '🗓️ Plan semanal de IA creado para $1 días'],
    [/^✨ Vorschlag „(.+)“ hinzugefügt$/, '✨ Sugerencia «$1» añadida'],
    [/^✨ KI-Plan mit (\d+) Mahlzeiten erstellt$/, '✨ Plan de IA creado con $1 comidas'],
    [/^(\d+)\/(\d+) gewählt$/, '$1/$2 seleccionados'],
    [/^✓ (\d+) (Zutat|Zutaten) & Zubereitung ins Rezept übernommen$/, '✓ $1 ingrediente(s) y preparación añadidos a la receta'],
    [/^(\d+) (Zutat|Zutaten) & Zubereitung ins Rezept übernehmen$/, 'Añadir $1 ingrediente(s) y preparación a la receta'],
    [/^Ergänzte Zubereitung \((\d+) Schritte\)$/, 'Preparación ampliada ($1 pasos)'],
    [/^🏷️ Tags für (.+)$/, '🏷️ Etiquetas para $1'],
    [/^Aufgenommen \/ gespeichert am (.+)$/, 'Registrado / guardado el $1'],
    [/^(\d+) von 5 Sternen$/, '$1 de 5 estrellas'],
    [/^Noch (\d+) kcal frei$/, 'Quedan $1 kcal'],
    [/^(\d+) kcal über Ziel$/, '$1 kcal sobre el objetivo'],
    [/^Mahlzeit (\d+)$/, 'Comida $1'],
    [/^✓ (\d+) (Mahlzeit|Mahlzeiten) von gestern übernommen$/, '✓ $1 comida(s) de ayer añadida(s)'],
    [/^Noch (.+) kg (abnehmen|zunehmen) bis zum Zielgewicht$/, (_, k, d) => `Faltan ${k} kg por ${d === 'abnehmen' ? 'perder' : 'ganar'} hasta el peso objetivo`],
    [/^✓ Profil & Tagesziel \((.+) kcal\) gespeichert$/, '✓ Perfil y objetivo diario ($1 kcal) guardados'],
    [/^✓ Profil gespeichert – Tagesziel (.+) kcal$/, '✓ Perfil guardado: objetivo diario $1 kcal'],
    [/^✓ Aktivitätsfaktor auf (.+) angepasst – Tagesziel (.+) kcal$/, '✓ Factor de actividad ajustado a $1: objetivo diario $2 kcal'],
    [/^Starke Trainingswoche mit (\d+) Einheiten$/, 'Semana de entreno intensa con $1 sesiones'],
    [/^Protein stark im Schnitt \((.+)g\/Tag\)$/, 'Proteína alta de media ($1g/día)'],
    [/^(\d+) Sätze: (.+) Wdh\.$/, '$1 series: $2 reps'],
    [/^(\d+)\/(\d+) Sätze erledigt$/, '$1/$2 series completadas'],
    [/^(\d+) Übungen, (\d+) Sätze$/, '$1 ejercicios, $2 series'],
    [/^Volumen ([+\-−]?\d+) % gegenüber dem letzten Training \((.+)\)$/, 'Volumen $1 % respecto al último entreno ($2)'],
    [/^Distanz ([+\-−]?\d+) % ggü\. letzter Einheit$/, 'Distancia $1 % respecto a la última sesión'],
    [/^Mehr Übungen anzeigen \((\d+) weitere\)$/, 'Mostrar más ejercicios ($1 más)'],
    [/^· (\d+) Sätze$/, '· $1 series'],
    [/^🎙️ (\d+) Satz\/Sätze direkt ins Training übernommen$/, '🎙️ $1 serie(s) añadida(s) directamente al entrenamiento'],
    [/^🎙️ (\d+) Satz\/Sätze automatisch ins Training eingetragen$/, '🎙️ $1 serie(s) registrada(s) automáticamente en el entrenamiento'],
    [/^🎙️ (\d+) Satz\/Sätze \(offline erkannt\) eingetragen$/, '🎙️ $1 serie(s) (reconocida(s) sin conexión) registrada(s)'],
    [/^Maximal (\d+) Fotos pro Übung möglich\.$/, 'Máximo $1 fotos por ejercicio.'],
    [/^🏋️ „(.+)“ ins Training übernommen$/, '🏋️ «$1» añadido al entrenamiento'],
    [/^Gewicht in kg, Satz (\d+)$/, 'Peso en kg, serie $1'],
    [/^(Sekunden|Wiederholungen) erhöhen$/, (_, u) => `Aumentar ${u === 'Sekunden' ? 'segundos' : 'repeticiones'}`],
    [/^Noch (\d+) (Einheit|Einheiten) bis zum Wochenziel$/, (_, n, u) => `Faltan ${n} ${u === 'Einheit' ? 'sesión' : 'sesiones'} para la meta semanal`]
  );
})();


// Fallback für Übungsnamen, die nicht als fester Eintrag im Wörterbuch stehen (z. B. eigene Varianten, RepCount-Import):
// "Basis (Variante)" und "Gerät-Basis" werden aus deutschen Wortbausteinen zusammengesetzt.
const ES_EX_BASE = {
  'Klimmzüge': 'Dominadas', 'Klimmzug': 'Dominada', 'Rudern': 'Remo', 'Kreuzheben': 'Peso muerto', 'Kniebeugen': 'Sentadillas',
  'Kniebeuge': 'Sentadilla', 'Frontkniebeugen': 'Sentadillas frontales', 'Liegestütze': 'Flexiones', 'Liegestütz': 'Flexión',
  'Bankdrücken': 'Press de banca', 'Schrägbankdrücken': 'Press inclinado', 'Schulterdrücken': 'Press de hombros',
  'Seitheben': 'Elevaciones laterales', 'Frontheben': 'Elevaciones frontales', 'Beinheben': 'Elevación de piernas',
  'Wadenheben': 'Elevación de gemelos', 'Ausfallschritte': 'Zancadas', 'Ausfallschritt': 'Zancada', 'Dips': 'Fondos', 'Curls': 'Curl',
  'Latzug': 'Jalón al pecho', 'Beinpresse': 'Prensa de piernas', 'Beinbeuger': 'Curl femoral', 'Beinstrecker': 'Extensión de piernas',
  'Fliegende': 'Aperturas', 'Brustpresse': 'Press de pecho', 'Trizepsdrücken': 'Extensión de tríceps', 'Trizeps-Drücken': 'Extensión de tríceps',
  'Trizeps-Strecken': 'Extensión de tríceps', 'Bauchbeugen': 'Flexiones abdominales', 'Crunches': 'Crunches', 'Radfahrer': 'Bicicleta',
  'Bergsteiger': 'Escaladores', 'Hüftheben': 'Elevación de cadera', 'Überzüge': 'Pullover', 'Schulterheben': 'Encogimientos de hombros'
};
const ES_EX_PREFIX = { 'Kurzhantel': 'con mancuerna', 'Langhantel': 'con barra', 'Kabel': 'en polea', 'Ring': 'en anillas', 'Bank': 'en banco', 'Maschinen': 'en máquina', 'Kettlebell': 'con kettlebell' };
const ES_EX_VARIANT = {
  'Ringe': 'anillas', 'Maschine': 'máquina', 'Kabel': 'polea', 'Sitzend': 'sentado', 'Stehend': 'de pie', 'Liegend': 'tumbado',
  'Einarmig': 'a un brazo', 'Einbeinig': 'a una pierna', 'Beidarmig': 'a dos brazos', 'Eng': 'cerradas', 'Weit': 'abiertas', 'Breit': 'agarre ancho',
  'Explosiv': 'explosivas', 'Untergriff': 'agarre supino', 'Obergriff': 'agarre prono', 'Neutralgriff': 'agarre neutro', 'Kommando': 'comando',
  'Unterstützt': 'asistido', 'Bauchlage': 'boca abajo', 'Rückenlage': 'boca arriba', 'Sprung': 'salto', 'Stange': 'barra', 'Angewinkelt': 'piernas flexionadas',
  'Kurzhantel': 'mancuerna', 'Langhantel': 'barra', 'Kettlebell': 'kettlebell', 'Schräg': 'inclinado', 'Gerade': 'recto', 'Langsam': 'lento',
  'Pause': 'pausa', 'Gewichtet': 'con lastre', 'Leicht': 'ligero', 'Schwer': 'pesado', 'Links': 'izquierda', 'Rechts': 'derecha', 'Wechselnd': 'alterno'
};
function esExerciseFallback(trimmed) {
  if (trimmed.length > 60 || /[.!?:;]/.test(trimmed)) return null;
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const baseOf = (b) => {
    if (hasOwn(ES_EX_BASE, b)) return ES_EX_BASE[b];
    const m = b.match(/^(Kurzhantel|Langhantel|Kabel|Ring|Bank|Kettlebell)-(.+)$/);
    if (m && hasOwn(ES_EX_BASE, m[2])) return ES_EX_BASE[m[2]] + ' ' + ES_EX_PREFIX[m[1]];
    return null;
  };
  const m = trimmed.match(/^([^()]+?)(?:\s*\(([^()]+)\))?$/);
  if (!m) return null;
  const base = baseOf(m[1].trim());
  if (!base) return null;
  if (!m[2]) return base;
  const vars = m[2].split(/\s*[,/]\s*/).map(v => hasOwn(ES_EX_VARIANT, v.trim()) ? ES_EX_VARIANT[v.trim()] : null);
  if (vars.some(v => v === null)) return null;
  return base + ' (' + vars.join(', ') + ')';
}

function translateTextDeToEs(raw) {
  if (!raw || appLang !== 'es') return raw;
  const lead = raw.match(/^\s*/)[0];
  const trail = raw.match(/\s*$/)[0];
  const trimmed = raw.trim();
  if (!trimmed) return raw;

  if (Object.prototype.hasOwnProperty.call(ES_EXACT, trimmed)) {
    return lead + ES_EXACT[trimmed] + trail;
  }

  for (let i = 0; i < ES_PATTERNS.length; i++) {
    const [rx, rep] = ES_PATTERNS[i];
    if (rx.test(trimmed)) {
      return lead + trimmed.replace(rx, rep) + trail;
    }
  }

  const exFallback = esExerciseFallback(trimmed);
  if (exFallback) return lead + exFallback + trail;

  let out = trimmed;
  let changed = false;
  const subPairs = [
    ['An Trainingstagen (', 'En días de entreno ('],
    [' aktiv in 30T) bist du zu ', ' activos en 30D) estás un '],
    [' nikotinfrei – gegenüber ', ' libre de nicotina, frente a '],
    [' an Ruhetagen', ' en días de descanso'],
    ['%-Punkte', ' pts. %'],
    ['An Trainingstagen liegt deine nikotinfreie Quote bei ', 'En días de entreno tu tasa sin nicotina es de '],
    ['Ruhetage:', 'Descanso:'],
    ['Inkl. Sport-Tab wurden ', 'Incluyendo Deporte se detectaron '],
    [' Trainingstage', ' días de entreno'],
    [' erkannt. Sobald je mind. 2 Trainings- und Ruhetage mit Nikotin-Status erfasst sind, erscheint dein Vergleich', '. Con al menos 2 días de entreno y 2 de descanso registrados verás la comparación'],
    ['An Trainingstagen erreichst du im Schnitt ', 'En días de entreno alcanzas de media '],
    [' g Protein', ' g de proteína'],
    ['(Ziel: ', '(obj.: '],
    ['Sobald du Mahlzeiten einträgst, vergleicht diese Karte deine Protein-Zufuhr zwischen Trainings- und Ruhetagen direkt gegen dein Ziel', 'Cuando registres comidas, esta tarjeta comparará tu proteína en días de entreno vs. descanso frente a tu objetivo'],
    ['Gewicht in 30T:', 'Peso en 30D:'],
    [', Körperfett ', ', grasa corporal '],
    ['Ø Kalorienbilanz über ', 'Ø Balance calórico en '],
    [' erfasste Tage: ', ' días registrados: '],
    [' kcal Defizit', ' kcal de déficit'],
    [' kcal Überschuss', ' kcal de superávit'],
    ['/Tag zum dynamischen Verbrauch.', '/día respecto al gasto dinámico.'],
    ['Trage Mahlzeiten ein, um den 30T-Gewichtstrend direkt mit deinem täglichen Kaloriendefizit abzugleichen.', 'Registra comidas para cruzar tu tendencia de peso de 30D con tu déficit calórico diario.'],
    ['An Alkohol-Tagen nimmst du im Schnitt ', 'En días con alcohol ingieres de media '],
    [' kcal gegenüber Clean-Tagen mit ', ' kcal frente a días limpios con '],
    ['Waage am Folgetag:', 'Báscula al día siguiente:'],
    [' nach Alkohol vs. ', ' tras alcohol vs. '],
    [' nach Clean-Tagen.', ' tras días limpios.'],
    ['Sobald mindestens je 1 Alkohol- und 1 Clean-Tag mit Mahlzeiten oder Folgetags-Gewicht erfasst sind, siehst du hier Kalorien- und Waagen-Delta.', 'Con al menos 1 día con alcohol y 1 día limpio registrados verás aquí la diferencia en calorías y báscula.'],
    [' von 30 Tagen', ' de 30 días'],
    [' waren alle 3 Routinen komplett.', ' completaste las 3 rutinas.'],
    ['Am konstantesten:', 'Más constante:'],
    [', Ausbaupotenzial bei ', ', margen de mejora en '],
    ['An 3/3-Routine-Tagen bist du zu ', 'En días de rutina 3/3 estás un '],
    [' komplett clean (vs. ', ' totalmente limpio (vs. '],
    [' an unvollständigen Tagen). Stärkste Routine:', ' en días incompletos). Mejor rutina:'],
    ['Hake Kreatin, Skincare und Sertralin regelmäßig ab – ab 3 erfassten Tagen zeigt dir diese Karte deine Routine-Stabilität und den Zusammenhang mit Clean-Tagen.', 'Marca Creatina, Skincare y Sertralina regularmente: a partir de 3 días verás tu constancia y su relación con días limpios.'],
    ['Stärkster Trainingstag:', 'Día más fuerte de entreno:'],
    [' in 30T).', ' en 30D).'],
    ['Konsum trat am häufigsten am ', 'El consumo fue más frecuente el '],
    [' Ereignisse).', ' veces).'],
    [' auf (', ' ('],
    ['clean ·', 'limpios ·'],
    ['kons. ·', 'cons. ·'],
    ['ja ·', 'sí ·'],
    ['nein ·', 'no ·'],
    ['offen', 'abiertos'],
    ['Gesamt:', 'Total:'],
    ['Komplett:', 'Completos:'],
    ['Aktive Bereiche:', 'Áreas activas:'],
    ['sowie', 'y'],
    ['(gebündelt aus', '(agrupa'],
    ['und', 'y']
  ];
  for (let i = 0; i < subPairs.length; i++) {
    if (out.includes(subPairs[i][0])) {
      out = out.split(subPairs[i][0]).join(subPairs[i][1]);
      changed = true;
    }
  }
  if (changed) {
    Object.keys(ES_WEEKDAY_MAP).forEach(deWd => {
      if (out.includes(deWd)) out = out.split(deWd).join(ES_WEEKDAY_MAP[deWd]);
    });
    return lead + out + trail;
  }
  return raw;
}

let isApplyingI18n = false;
let i18nObserver = null;

function applyI18nToSubtree(root, storeOriginals = false) {
  if (!root || typeof document === 'undefined' || typeof document.createTreeWalker !== 'function') return;
  isApplyingI18n = true;
  try {
    const attrs = ['placeholder', 'title', 'aria-label'];
    const els = root.querySelectorAll ? [root, ...root.querySelectorAll('*')] : [];
    els.forEach(el => {
      if (!el || !el.getAttribute) return;
      if (el.id === 'langToggleBtn' || el.closest?.('#langToggleBtn')) return;
      attrs.forEach(attr => {
        const origKey = `data-orig-${attr}`;
        const cur = el.getAttribute(attr);
        if (cur === null) return;
        if (storeOriginals && !el.hasAttribute(origKey)) {
          el.setAttribute(origKey, cur);
        }
        const baseVal = el.hasAttribute(origKey) ? el.getAttribute(origKey) : cur;
        const targetVal = appLang === 'es' ? translateTextDeToEs(baseVal) : baseVal;
        if (cur !== targetVal) el.setAttribute(attr, targetVal);
      });
    });

    const walker = document.createTreeWalker(root, 4);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent) continue;
      const tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE') continue;
      if (parent.id === 'langToggleBtn' || parent.closest?.('#langToggleBtn')) continue;

      if (storeOriginals && node._origDe === undefined) {
        node._origDe = node.nodeValue;
      }
      const baseText = node._origDe !== undefined ? node._origDe : node.nodeValue;
      const nextText = appLang === 'es' ? translateTextDeToEs(baseText) : baseText;
      if (node.nodeValue !== nextText) {
        node.nodeValue = nextText;
      }
    }
  } finally {
    if (i18nObserver) i18nObserver.takeRecords();
    isApplyingI18n = false;
  }
}

function syncStaticShellLanguage() {
  if (typeof document === 'undefined') return;
  if (document.documentElement) document.documentElement.lang = appLang;
  if (document.title) {
    document.title = appLang === 'es'
      ? 'Ember — Calorías, Recetas y Hábitos'
      : 'Ember — Kalorien, Rezepte & Habits';
  }
  const deSpan = document.getElementById('langBadgeDe');
  const esSpan = document.getElementById('langBadgeEs');
  if (deSpan && esSpan) {
    deSpan.className = appLang === 'de' ? 'text-emerald-400 font-bold' : 'text-zinc-500';
    esSpan.className = appLang === 'es' ? 'text-emerald-400 font-bold' : 'text-zinc-500';
  }
  document.querySelectorAll('.js-lang-code').forEach(el => { el.textContent = appLang.toUpperCase(); });
  if (document.querySelectorAll) {
    document.querySelectorAll('header, nav, #barcodeModal, #fabVoiceBtn, #syncWarnBanner').forEach(el => {
      if (el) applyI18nToSubtree(el, true);
    });
  } else {
    ['header', 'nav', '#barcodeModal'].forEach(sel => {
      const el = document.querySelector?.(sel);
      if (el) applyI18nToSubtree(el, true);
    });
  }
}

function toggleAppLanguage() {
  appLang = appLang === 'es' ? 'de' : 'es';
  try { localStorage.setItem(LANG_STORAGE_KEY, appLang); } catch (e) {}
  syncStaticShellLanguage();
  render();
  const appRoot = document.getElementById('app-content');
  if (appRoot && appLang === 'es') applyI18nToSubtree(appRoot, false);
  showToast(appLang === 'es' ? '🇪🇸 Idioma cambiado a Español' : '🇩🇪 Sprache auf Deutsch gewechselt');
}

const THEME_STORAGE_KEY = 'fuel_and_flow_theme';
let appTheme = (() => {
  try { return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; }
})();

function applyAppTheme() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (root && root.classList) {
    root.classList.toggle('light', appTheme === 'light');
    root.classList.toggle('dark', appTheme !== 'light');
  }
  const themeTitle = appTheme === 'light' ? 'In den Dark Mode wechseln' : 'In den Bright Mode wechseln';
  const themeIcon = uiIcon(appTheme === 'light' ? 'moon' : 'sun', 'w-4 h-4');
  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    btn.innerHTML = themeIcon;
    btn.title = themeTitle;
  }
  document.querySelectorAll('.js-theme-icon').forEach(el => {
    el.innerHTML = themeIcon;
    if (el.parentElement) el.parentElement.title = themeTitle;
  });
  const metaTheme = document.querySelector?.('meta[name="theme-color"]');
  if (metaTheme && typeof metaTheme.setAttribute === 'function') {
    metaTheme.setAttribute('content', appTheme === 'light' ? '#f4f4f5' : '#09090b');
  }
}

function toggleAppTheme() {
  appTheme = appTheme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem(THEME_STORAGE_KEY, appTheme); } catch (e) {}
  applyAppTheme();
  showToast(appTheme === 'light' ? '☀️ Bright Mode aktiviert' : '🌙 Dark Mode aktiviert');
}

renderHeaderPins();
applyAppTheme();
updateReminderBellBadge();
restoreActiveViewState();
syncStaticShellLanguage();
render();
maybeShowOnboarding();
checkSmartReminders();
setInterval(() => {
  if (typeof document === 'undefined' || document.visibilityState === 'visible') {
    checkSmartReminders();
  }
}, 60000);
if (appLang === 'es' && typeof document !== 'undefined') {
  applyI18nToSubtree(document.getElementById('app-content'), false);
}
if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && document.body) {
  i18nObserver = new MutationObserver((mutations) => {
    if (isApplyingI18n || appLang !== 'es') return;
    mutations.forEach(m => {
      if (m.target && m.target.nodeType === 1) {
        applyI18nToSubtree(m.target, false);
      }
    });
  });
  i18nObserver.observe(document.body, { childList: true, subtree: true });
}

pullStateFromCloud();
updateOfflineBanner();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    checkSmartReminders();
    pullStateFromCloud();
  } else if (hasPendingLocalPush && !isAppOffline()) {
    clearTimeout(syncTimer);
    pushStateToCloud(true);
  }
});
window.addEventListener('popstate', handleAppPopState);
window.addEventListener('focus', () => pullStateFromCloud());
window.addEventListener('online', () => {
  syncRetryAttempt = 0;
  clearTimeout(syncRetryTimer);
  updateOfflineBanner();
  // Immer zuerst Pull -> Merge -> Push, damit parallele Offline-Änderungen beider Geräte verschmolzen werden
  syncNowWithMerge();
});
window.addEventListener('offline', () => {
  const cnt = syncMeta.pendingCount;
  setSyncStatusText(cnt > 0 ? `Offline · lokal gespeichert (${cnt} offen)` : 'Offline · lokal gespeichert', false, 'offline');
});
window.addEventListener('pagehide', () => {
  if (hasPendingLocalPush && !isAppOffline()) {
    clearTimeout(syncTimer);
    pushStateToCloud(true);
  }
});
setInterval(() => {
  if (document.visibilityState === 'visible' && !isAppOffline()) {
    pullStateFromCloud();
  }
  updateOfflineBanner();
}, 5000);

// =====================================================================
// AMBER COACH – KI-Chat mit Kontext (Stufe 1) und Aktionen per Function Calling (Stufe 2)
// Nutzt den lokalen Gemini-Key (GEMINI_KEY_STORAGE). Der Chatverlauf lebt nur im Arbeitsspeicher
// und wird weder in fuel_and_flow_v4 noch in die Cloud geschrieben.
// =====================================================================
const COACH_MODEL = 'gemini-3.8-flash';
const COACH_MAX_TURNS = 24;      // maximal gesendete Verlaufseinträge (spart Tokens)
const COACH_MAX_TOOL_ROUNDS = 4; // Schutz gegen Endlosschleifen bei Function Calls
let coachMessages = [];          // [{ role:'user'|'model', parts:[...] }] – nur RAM
let coachView = [];              // [{ kind:'user'|'bot'|'action'|'error', text }] – nur Anzeige
let coachBusy = false;

function coachEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function coachRound(n, d = 0) { const f = Math.pow(10, d); return Math.round((Number(n) || 0) * f) / f; }
function coachNorm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}
function coachDayTotals(dateStr) {
  const log = state.logs && state.logs[dateStr];
  return ((log && log.entries) || []).reduce((a, e) => {
    a.kcal += Number(e.kcal) || 0; a.p += Number(e.p) || 0; a.c += Number(e.c) || 0; a.f += Number(e.f) || 0;
    return a;
  }, { kcal: 0, p: 0, c: 0, f: 0 });
}

// Schlanker Snapshot für systemInstruction (kein localStorage-Dump)
function buildAmberContext() {
  const today = getTodayStr();
  const log = (state.logs && state.logs[today]) || null;
  const tot = coachDayTotals(today);
  let kcalGoal = Number(state.calorieGoal) || 0;
  try { kcalGoal = getDynamicCalorieTarget(today).total || kcalGoal; } catch (e) {}

  const ctx = {
    heute: today,
    ziele: { kcal: kcalGoal, protein_g: Number(state.proteinGoal) || 0, carbs_g: Number(state.carbsGoal) || 0, fett_g: Number(state.fatGoal) || 0 },
    ist_heute: { kcal: coachRound(tot.kcal), protein_g: coachRound(tot.p, 1), carbs_g: coachRound(tot.c, 1), fett_g: coachRound(tot.f, 1) },
    mahlzeiten_heute: ((log && log.entries) || []).slice(-15).map(e => `${e.name} (${coachRound(e.kcal)} kcal)`),
    sport_heute: [...new Set((state.workouts || []).filter(w => w && w.date === today && w.activityId).map(w => (state.sportHabits || []).find(h => h.id === w.activityId)?.name).filter(Boolean))]
  };

  // Vorrat (nur Bestand > 0, max. 60 Artikel)
  if (typeof invEnabled === 'function' && invEnabled() && state.inventory) {
    ctx.vorrat = Object.values(state.inventory)
      .filter(it => Number(it.currentGrams) > 0)
      .sort((a, b) => String(a.name).localeCompare(String(b.name), 'de'))
      .slice(0, 60)
      .map(it => `${it.name}: ${coachRound(it.currentGrams)} ${it.unit === 'ml' ? 'ml' : 'g'}`);
  }

  // Routinen & Bad Habits heute
  const label = v => (v === true ? 'erledigt' : v === false ? 'nicht erledigt' : 'offen');
  const habitLabel = v => (v === 'clean' ? 'clean' : v === 'consumed' ? 'konsumiert' : 'offen');
  const routines = {};
  try {
    getEnabledBuiltinRoutines().forEach(r => { routines[r.name] = label(normalizeRoutineStatus(log?.routines?.[r.id])); });
    getCustomHabits(true).forEach(h => {
      const v = log?.customHabits?.[h.id];
      routines[h.name || h.id] = h.type === 'avoid' ? habitLabel(v) : label(v === undefined ? null : v);
    });
  } catch (e) {}
  ctx.routinen_heute = routines;
  const bh = {};
  ['alcohol', 'cigarettes', 'vape'].forEach(k => {
    try { if (k !== 'alcohol' || isHabitCategoryEnabled('alcohol')) bh[k] = habitLabel(normalizeHabitStatus(log?.badHabits?.[k])); } catch (e) {}
  });
  ctx.bad_habits_heute = bh;

  // Verlauf: Makros 14 Tage, Körperdaten 14 Tage
  ctx.verlauf_makros = [];
  for (let i = 1; i <= 14; i++) {
    const ds = getPastDateStr(i);
    const t = coachDayTotals(ds);
    if (t.kcal > 0) ctx.verlauf_makros.push(`${ds}: ${coachRound(t.kcal)} kcal, P${coachRound(t.p)} C${coachRound(t.c)} F${coachRound(t.f)}`);
  }
  const cutoff = getPastDateStr(14);
  ctx.verlauf_koerper = (state.weightHistory || [])
    .filter(w => w && w.date >= cutoff)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map(w => `${w.date}: ${w.weight ?? '?'} kg` + (w.bodyFat ? `, KFA ${w.bodyFat}%` : '') + (w.muscle ? `, Muskel ${w.muscle}` : ''));

  ctx.rezepte = (state.recipes || []).slice(0, 40).map(r => r.name);
  return ctx;
}

function coachSystemInstruction() {
  return {
    parts: [{
      text: 'Du bist „Amber Coach“, der Ernährungs- und Trainingscoach in der App Amber. Antworte kurz, konkret und auf Deutsch. ' +
        'Nutze ausschließlich den folgenden Daten-Snapshot als Faktenbasis und erfinde keine Werte; fehlen Daten, sag das. ' +
        'Du gibst keine medizinische Diagnose. Wenn der Nutzer etwas erfassen, buchen oder abhaken will, rufe das passende Tool auf ' +
        '(log_meal, log_recipe, post_goods_movement, set_routine) und bestätige danach in einem Satz, was ausgeführt wurde. ' +
        'Schätze Nährwerte nur, wenn der Nutzer Mengen nennt, und sage dann, dass es eine Schätzung ist. Datumsangaben beziehen sich auf heute, sofern nicht anders genannt.\n\n' +
        'DATEN-SNAPSHOT (JSON):\n' + JSON.stringify(buildAmberContext())
    }]
  };
}

// ---------- Tools (Function Calling) ----------
function coachTools() {
  const num = d => ({ type: 'NUMBER', description: d });
  const str = d => ({ type: 'STRING', description: d });
  const decls = [
    {
      name: 'log_meal',
      description: 'Erfasst eine Mahlzeit oder einen Snack im heutigen Tageslog.',
      parameters: { type: 'OBJECT', properties: { name: str('Name der Mahlzeit'), grams: num('Menge in Gramm'), kcal: num('Kalorien gesamt'), protein: num('Protein in g'), carbs: num('Kohlenhydrate in g'), fat: num('Fett in g') }, required: ['name', 'grams', 'kcal', 'protein', 'carbs', 'fat'] }
    },
    {
      name: 'log_recipe',
      description: 'Erfasst ein gespeichertes Rezept bzw. einen Favoriten im heutigen Tageslog.',
      parameters: { type: 'OBJECT', properties: { recipe_name: str('Name des Rezepts aus der Rezeptliste'), multiplier: num('Portionsfaktor, Standard 1') }, required: ['recipe_name'] }
    },
    {
      name: 'set_routine',
      description: 'Hakt eine Routine für heute ab oder setzt sie zurück.',
      parameters: { type: 'OBJECT', properties: { routine_name: str('Name der Routine, z. B. Kreatin, Skincare'), done: { type: 'BOOLEAN', description: 'true = erledigt, false = nicht erledigt' } }, required: ['routine_name', 'done'] }
    }
  ];
  if (typeof invEnabled === 'function' && invEnabled()) {
    decls.push({
      name: 'post_goods_movement',
      description: 'Bucht eine Warenbewegung im Vorrat: GR_PURCHASE (Wareneingang/Einkauf) oder GI_CONSUMPTION (Verbrauch ohne Mahlzeit, z. B. Verderb). Mahlzeiten nicht hier, sondern mit log_meal erfassen.',
      parameters: {
        type: 'OBJECT',
        properties: {
          movement_type: { type: 'STRING', enum: ['GR_PURCHASE', 'GI_CONSUMPTION'] },
          items: { type: 'ARRAY', items: { type: 'OBJECT', properties: { name: str('Artikelname'), grams: num('Menge in g/ml, immer positiv'), total_price_eur: num('Gesamtpreis in EUR, nur bei GR_PURCHASE') }, required: ['name', 'grams'] } }
        },
        required: ['movement_type', 'items']
      }
    });
  }
  return [{ functionDeclarations: decls }];
}

function coachFindByName(list, name, getName) {
  const n = coachNorm(name);
  if (!n) return null;
  return list.find(x => coachNorm(getName(x)) === n)
    || list.find(x => { const m = coachNorm(getName(x)); return m && (m.includes(n) || n.includes(m)); })
    || null;
}

// Führt ein Tool aus. Rückgabe: { result, summary } – result geht an Gemini zurück, summary erscheint im Chat.
function coachExecuteTool(name, args) {
  args = args || {};
  const today = getTodayStr();
  if (name === 'log_meal') {
    const grams = Math.max(0, Number(args.grams) || 0);
    const kcal = Math.round(Number(args.kcal));
    if (!args.name || !Number.isFinite(kcal) || kcal < 0 || kcal > 5000) return { result: { ok: false, error: 'Ungültige Angaben zur Mahlzeit.' } };
    const log = ensureDayLog(today);
    log.entries.push({
      id: 'ent_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      name: grams ? `${args.name} (${coachRound(grams)}g)` : String(args.name),
      kcal, p: coachRound(args.protein, 1), c: coachRound(args.carbs, 1), f: coachRound(args.fat, 1)
    });
    if (grams > 0) invHook(log, [{ name: String(args.name), grams }]);
    saveState(); render();
    return { result: { ok: true, kcal_heute_gesamt: coachRound(coachDayTotals(today).kcal) }, summary: `✓ Mahlzeit erfasst: ${args.name} · ${kcal} kcal` };
  }
  if (name === 'log_recipe') {
    const rec = coachFindByName(state.recipes || [], args.recipe_name, r => r.name);
    if (!rec) return { result: { ok: false, error: `Rezept „${args.recipe_name}“ nicht gefunden.`, verfuegbar: (state.recipes || []).slice(0, 40).map(r => r.name) } };
    const mult = Math.min(20, Math.max(0.1, Number(args.multiplier) || 1));
    const prevDate = state.selectedDate;
    state.selectedDate = today; // logRecipeToDay schreibt auf selectedDate
    const before = ensureDayLog(today).entries.length;
    try { logRecipeToDay(rec.id, mult); } finally { state.selectedDate = prevDate; }
    const added = ensureDayLog(today).entries.length > before;
    return added
      ? { result: { ok: true }, summary: `✓ Rezept erfasst: ${rec.name}${mult === 1 ? '' : ` (${mult}×)`}` }
      : { result: { ok: false, error: 'Rezept konnte nicht erfasst werden.' } };
  }
  if (name === 'set_routine') {
    const defs = getEnabledBuiltinRoutines().map(r => ({ kind: 'builtin', id: r.id, name: r.name }));
    getCustomHabits(true).filter(h => h.type !== 'avoid').forEach(h => defs.push({ kind: 'custom', id: h.id, name: h.name }));
    const hit = coachFindByName(defs, args.routine_name, d => d.name);
    if (!hit) return { result: { ok: false, error: `Routine „${args.routine_name}“ nicht gefunden.`, verfuegbar: defs.map(d => d.name) } };
    const log = ensureDayLog(today);
    const val = args.done !== false;
    if (hit.kind === 'builtin') { log.routines[hit.id] = val; if (typeof saSyncRoutine === 'function') saSyncRoutine(today); }
    else log.customHabits[hit.id] = val;
    saveState(); render();
    return { result: { ok: true }, summary: `✓ Routine „${hit.name}“ ${val ? 'abgehakt' : 'zurückgesetzt'}` };
  }
  if (name === 'post_goods_movement') {
    if (typeof invEnabled !== 'function' || !invEnabled()) return { result: { ok: false, error: 'Vorratsmodul ist deaktiviert.' } };
    const type = args.movement_type;
    if (type !== 'GR_PURCHASE' && type !== 'GI_CONSUMPTION') return { result: { ok: false, error: 'Unbekannter Belegtyp.' } };
    const raw = Array.isArray(args.items) ? args.items : [];
    if (!raw.length) return { result: { ok: false, error: 'Keine Positionen.' } };
    // Erst alles prüfen, dann Artikel anlegen/buchen (Alles-oder-Nichts)
    const items = [];
    const toCreate = [];
    for (const it of raw) {
      const grams = Math.abs(Number(it && it.grams) || 0);
      if (!it || !it.name || grams <= 0) return { result: { ok: false, error: 'Position ohne Namen oder Menge.' } };
      const existing = invFindMatch(it.name);
      if (type === 'GI_CONSUMPTION') {
        if (!existing) return { result: { ok: false, error: `„${it.name}“ ist nicht im Vorrat.` } };
        items.push({ foodId: existing.foodId, foodName: existing.name, unit: existing.unit, quantityGrams: -grams });
      } else {
        const key = existing ? existing.foodId : invSlug(it.name);
        if (!existing) toCreate.push({ key, name: it.name });
        items.push({ foodId: key, foodName: existing ? existing.name : String(it.name).trim(), unit: existing ? existing.unit : 'g', quantityGrams: grams, totalValue: Math.max(0, Number(it.total_price_eur) || 0) });
      }
    }
    toCreate.forEach(c => invGetOrCreateItem(c.key, c.name, 'g'));
    const res = postMaterialDocument({
      movementType: type, postingDate: today, referenceId: 'coach_' + Date.now(),
      referenceLabel: 'Amber Coach', items, strictStock: type === 'GI_CONSUMPTION'
    });
    if (!res.ok) return { result: { ok: false, error: (res.errors || [])[0] || 'Buchung fehlgeschlagen.' } };
    render();
    const what = type === 'GR_PURCHASE' ? 'Wareneingang' : 'Verbrauch';
    return { result: { ok: true, warnungen: res.warnings || [] }, summary: `✓ ${what} gebucht: ${items.map(i => i.foodName).join(', ')}` };
  }
  return { result: { ok: false, error: 'Unbekanntes Tool.' } };
}

// ---------- Gemini-Aufruf ----------
async function coachCallGemini(apiKey) {
  const body = {
    systemInstruction: coachSystemInstruction(),
    contents: coachMessages.slice(-COACH_MAX_TURNS),
    tools: coachTools(),
    generationConfig: { temperature: 0.6, maxOutputTokens: 1024 }
  };
  const controller = new AbortController();
  const timeoutId = setTimeout(() => { try { controller.abort(); } catch (e) {} }, 30000);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${COACH_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: controller.signal
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      if (res.status === 429) geminiFlushQuotaNotice();
      throw new Error(res.status === 429 ? 'Gemini-Limit erreicht. Bitte kurz warten.' : (err.error?.message || `HTTP ${res.status}`));
    }
    return await res.json();
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('Zeitüberschreitung bei Gemini.');
    throw e;
  } finally {
    clearTimeout(timeoutId);
  }
}

// Das Kürzen des Verlaufs darf kein functionResponse ohne vorangehenden functionCall hinterlassen
function coachTrimHistory() {
  while (coachMessages.length > COACH_MAX_TURNS) coachMessages.shift();
  while (coachMessages.length) {
    const first = coachMessages[0];
    const startsClean = first.role === 'user' && !first.parts.some(p => p.functionResponse);
    if (startsClean) break;
    coachMessages.shift();
  }
}

async function coachSend(text) {
  text = String(text || '').trim();
  if (!text || coachBusy) return;
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) {
    coachView.push({ kind: 'error', text: 'Kein Gemini API-Key hinterlegt. Du kannst ihn z. B. im Sprach-Quick-Log eintragen.' });
    coachRenderMessages();
    return;
  }
  coachBusy = true;
  coachView.push({ kind: 'user', text });
  coachMessages.push({ role: 'user', parts: [{ text }] });
  coachTrimHistory();
  coachRenderMessages();
  try {
    for (let round = 0; round <= COACH_MAX_TOOL_ROUNDS; round++) {
      const result = await coachCallGemini(apiKey);
      const parts = result?.candidates?.[0]?.content?.parts;
      if (!Array.isArray(parts) || !parts.length) {
        const reason = result?.promptFeedback?.blockReason || result?.candidates?.[0]?.finishReason;
        throw new Error(reason ? `Keine Antwort (${reason}).` : 'Leere Antwort von Gemini.');
      }
      const calls = parts.filter(p => p.functionCall);
      coachMessages.push({ role: 'model', parts });
      if (!calls.length) {
        const reply = parts.filter(p => !p.thought && typeof p.text === 'string').map(p => p.text).join('\n').trim();
        coachView.push({ kind: 'bot', text: reply || '…' });
        break;
      }
      if (round === COACH_MAX_TOOL_ROUNDS) throw new Error('Zu viele Aktionen in Folge, abgebrochen.');
      const responseParts = calls.map(p => {
        let out;
        try { out = coachExecuteTool(p.functionCall.name, p.functionCall.args); }
        catch (e) { out = { result: { ok: false, error: String((e && e.message) || e) } }; }
        if (out.summary) coachView.push({ kind: 'action', text: out.summary });
        return { functionResponse: { name: p.functionCall.name, response: out.result } };
      });
      coachMessages.push({ role: 'user', parts: responseParts });
      coachRenderMessages();
    }
  } catch (e) {
    coachView.push({ kind: 'error', text: String((e && e.message) || e) });
    // Verlauf bereinigen: offener functionCall ohne Antwort würde die nächste Anfrage ablehnen lassen
    const last = coachMessages[coachMessages.length - 1];
    if (last && last.role === 'model' && last.parts.some(p => p.functionCall)) coachMessages.pop();
  } finally {
    coachBusy = false;
    coachRenderMessages();
  }
}

// ---------- UI ----------
function coachRenderMessages() {
  const box = document.getElementById('coachMessages');
  if (!box) return;
  const bubble = m => {
    if (m.kind === 'user') return `<div class="flex justify-end"><div class="max-w-[85%] rounded-2xl rounded-br-md bg-emerald-500/90 text-zinc-950 text-[13px] px-3 py-2 whitespace-pre-wrap">${coachEsc(m.text)}</div></div>`;
    if (m.kind === 'action') return `<div class="flex"><div class="rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-emerald-300 text-[12px] px-3 py-1.5">${coachEsc(m.text)}</div></div>`;
    if (m.kind === 'error') return `<div class="flex"><div class="rounded-xl bg-rose-500/10 border border-rose-500/35 text-rose-300 text-[12px] px-3 py-1.5">${coachEsc(m.text)}</div></div>`;
    return `<div class="flex"><div class="max-w-[88%] rounded-2xl rounded-bl-md bg-zinc-800 text-zinc-100 text-[13px] px-3 py-2 whitespace-pre-wrap">${coachEsc(m.text)}</div></div>`;
  };
  box.innerHTML = (coachView.length ? coachView.map(bubble).join('') :
    `<div class="text-[12px] text-zinc-500 text-center py-6">Frag mich etwas zu deinen Makros, deinem Vorrat oder Training, oder sag z. B. „Trag 200 g Skyr ein“.</div>`)
    + (coachBusy ? '<div class="text-[11px] text-zinc-500 px-1">Coach denkt nach…</div>' : '');
  box.scrollTop = box.scrollHeight;
  const btn = document.getElementById('coachSendBtn');
  if (btn) btn.disabled = coachBusy;
}

function openCoachModal() {
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Amber Coach</h3>
          <p class="text-[11px] text-zinc-400">Kennt deinen Tag, Vorrat und Verlauf. Der Chat wird nicht gespeichert.</p>
        </div>
        <div class="flex items-center gap-1">
          <button type="button" onclick="coachReset()" class="text-[11px] text-zinc-400 hover:text-white px-2 py-1">Neu</button>
          <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white px-2 py-1">${uiIcon('x', 'w-4 h-4')}</button>
        </div>
      </div>
      <div id="coachMessages" class="space-y-2 overflow-y-auto rounded-2xl bg-zinc-950 border border-border p-3" style="height:46vh"></div>
      <form onsubmit="event.preventDefault(); coachSubmitForm();" class="flex gap-2">
        <input id="coachInput" type="text" autocomplete="off" placeholder="Nachricht an den Coach…"
          class="flex-1 min-w-0 rounded-xl bg-zinc-900 border border-border px-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500/60" />
        ${getSpeechRecognitionCtor() ? `<button id="coachMicBtn" type="button" onclick="coachMicToggle()" aria-label="Spracheingabe" class="shrink-0 w-11 flex items-center justify-center rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition">${VQL_MIC_SVG}</button>` : ''}
        <button id="coachSendBtn" type="submit" class="shrink-0 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-zinc-950 font-semibold text-sm transition">Senden</button>
      </form>
    </div>`);
  coachRenderMessages();
  setTimeout(() => { const i = document.getElementById('coachInput'); if (i) i.focus(); }, 50);
}

// Spracheingabe: diktiert live ins Eingabefeld, gesendet wird weiterhin manuell.
let coachRec = null;

function coachMicSetUi(active) {
  const b = document.getElementById('coachMicBtn');
  if (!b) return;
  b.classList.toggle('bg-rose-500', active);
  b.classList.toggle('text-white', active);
  b.classList.toggle('bg-zinc-800', !active);
  b.classList.toggle('text-zinc-200', !active);
  b.classList.toggle('animate-pulse', active);
}

function coachMicStop() {
  const rec = coachRec;
  coachRec = null;
  if (rec) {
    rec.onresult = rec.onend = rec.onerror = null;
    try { rec.abort(); } catch (e) {}
  }
  coachMicSetUi(false);
}

function coachMicToggle() {
  if (coachRec) {
    // Normales Stoppen: onend übernimmt den Rest, Text bleibt im Feld.
    try { coachRec.stop(); } catch (e) { coachMicStop(); }
    return;
  }
  const SpeechRec = getSpeechRecognitionCtor();
  const inp = document.getElementById('coachInput');
  if (!SpeechRec || !inp) return;
  const base = inp.value.trim();
  const rec = new SpeechRec();
  rec.lang = appLang === 'es' ? 'es-ES' : 'de-DE';
  rec.continuous = true;
  rec.interimResults = true;
  rec.onresult = (ev) => {
    let t = '';
    for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0]?.transcript || '';
    const el = document.getElementById('coachInput');
    if (el) el.value = `${base} ${t}`.trim();
  };
  rec.onerror = (ev) => {
    const code = ev?.error || '';
    if (code === 'aborted' || code === 'no-speech') return;
    coachMicStop();
    const msg = (code === 'not-allowed' || code === 'service-not-allowed')
      ? 'Mikrofon-Zugriff nicht erlaubt.' : `Spracherkennung fehlgeschlagen (${code}).`;
    coachView.push({ kind: 'error', text: msg });
    coachRenderMessages();
  };
  rec.onend = () => { coachRec = null; coachMicSetUi(false); };
  coachRec = rec;
  try {
    rec.start();
    coachMicSetUi(true);
  } catch (e) {
    coachMicStop();
  }
}

function coachSubmitForm() {
  coachMicStop();
  const inp = document.getElementById('coachInput');
  if (!inp) return;
  const v = inp.value;
  inp.value = '';
  coachSend(v);
}

function coachReset() {
  coachMessages = [];
  coachView = [];
  coachRenderMessages();
}
