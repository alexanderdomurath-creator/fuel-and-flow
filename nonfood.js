// =====================================================================
// Non-Food-Artikel (Seife, Duschgel, Putzmittel …) im Lager + Auto-Verbrauch über Habits
// - Lagerartikel mit it.nonFood = true: keine Nährwerte, Kategorie „Haushalt & Hygiene“, nicht im Ernährungs-Reporting.
// - it.habitUse = { habitId, amount }: Jedes Abhaken des (positiven, eigenen) Habits bucht `amount` (g/ml) als
//   GI_CONSUMPTION (Referenz habit_<habitId>_<foodId>_<datum>); Abwählen/Zurücksetzen storniert den Beleg wieder (idempotent).
// - Habit „Duschen“ (🚿) lässt sich beim Artikel mit einem Klick anlegen.
// Nutzt die Warenwirtschaft (invEnabled) – ohne sie bleiben Habits unverändert.
// =====================================================================

const NF_SHOWER_RX = /dusch|shower|ducha/i;

function nfPositiveHabits() {
  const builtins = typeof getEnabledBuiltinRoutines === 'function' ? getEnabledBuiltinRoutines() : [];
  const custom = typeof getCustomHabits === 'function' ? getCustomHabits(true).filter(h => h.type !== 'avoid') : [];
  return [...builtins, ...custom];
}

function nfFindShowerHabit() {
  const builtin = (typeof getEnabledBuiltinRoutines === 'function' ? getEnabledBuiltinRoutines() : []).find(r => NF_SHOWER_RX.test(r.name));
  if (builtin) return builtin;
  return (typeof getCustomHabits === 'function' ? getCustomHabits(false) : []).find(h => h.type !== 'avoid' && NF_SHOWER_RX.test(h.name)) || null;
}

// Aktiviert das Standard-Habit „shower“ (oder reaktiviert ein bestehendes eigenes Dusch-Habit)
function nfEnsureShowerHabit() {
  let h = nfFindShowerHabit();
  if (h) { if (h.enabled === false) h.enabled = true; return h; }
  const cfg = getHabitConfig();
  if (typeof BUILTIN_ROUTINE_DEFS !== 'undefined' && BUILTIN_ROUTINE_DEFS.some(r => r.id === 'shower')) {
    cfg.categories.routine = true;
    cfg.routineItems.shower = true;
    return BUILTIN_ROUTINE_DEFS.find(r => r.id === 'shower');
  }
  h = { id: 'ch_shower', name: 'Duschen', icon: 'shower', type: 'positive', enabled: true, showInQuickCheck: true };
  if (cfg.customHabits.some(x => x.id === h.id)) h.id = 'ch_' + Date.now();
  cfg.customHabits.push(h);
  return h;
}

function nfFindDoc(refId) {
  return (typeof invDocs === 'function' ? invDocs() : []).find(d => d.movementType === 'GI_CONSUMPTION' && d.referenceId === refId && !d.isReversed) || null;
}

function nfParseAmount(val) {
  const n = parseFloat(String(val ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function nfResolveEffectiveHabitId(configuredHabitId) {
  const id = String(configuredHabitId || '').trim();
  if (!id) return '';
  if (id === 'shower') return 'shower';
  if (id === 'ch_shower') {
    const custom = typeof getCustomHabitById === 'function' ? getCustomHabitById(id) : null;
    if (custom && custom.enabled !== false) return id;
    if (typeof BUILTIN_ROUTINE_DEFS !== 'undefined' && BUILTIN_ROUTINE_DEFS.some(r => r.id === 'shower')) return 'shower';
  }
  const custom = typeof getCustomHabitById === 'function' ? getCustomHabitById(id) : null;
  if ((!custom || custom.enabled === false) && NF_SHOWER_RX.test(id) && typeof BUILTIN_ROUTINE_DEFS !== 'undefined' && BUILTIN_ROUTINE_DEFS.some(r => r.id === 'shower')) {
    return 'shower';
  }
  return id;
}

function nfMatchesHabit(configuredHabitId, triggeredHabitId) {
  if (!configuredHabitId || !triggeredHabitId) return false;
  if (configuredHabitId === triggeredHabitId) return true;
  return nfResolveEffectiveHabitId(configuredHabitId) === triggeredHabitId;
}

// Nach jeder Änderung eines Habits aufrufen (vor saveState). done = Habit an diesem Tag explizit auf „erledigt“.
function nfSyncHabit(habitId, dateStr) {
  if (!habitId || !dateStr || typeof invEnabled !== 'function' || !invEnabled()) return;
  const day = state.logs && state.logs[dateStr];
  const builtin = typeof BUILTIN_ROUTINE_DEFS !== 'undefined' ? BUILTIN_ROUTINE_DEFS.find(r => r.id === habitId) : null;
  const done = builtin
    ? !!(day && day.routines && day.routines[habitId] === true)
    : !!(day && day.customHabits && day.customHabits[habitId] === true);
  const habit = builtin || (typeof getCustomHabitById === 'function' ? getCustomHabitById(habitId) : null);
  const fmtQty = x => typeof invRound === 'function' ? invRound(x, 2) : x;
  Object.values(state.inventory || {}).forEach(it => {
    const hu = it && it.habitUse;
    const amount = nfParseAmount(hu && hu.amount);
    if (!hu || !nfMatchesHabit(hu.habitId, habitId) || !(amount > 0)) return;
    if (typeof hiGetLink === 'function') {
      const hiLink = hiGetLink(habitId);
      if (hiLink && hiLink.enabled && hiLink.itemId === it.foodId) return;
    }
    const refId = `habit_${habitId}_${it.foodId}_${dateStr}`;
    let existing = nfFindDoc(refId);
    if (!existing && hu.habitId && hu.habitId !== habitId) {
      existing = nfFindDoc(`habit_${hu.habitId}_${it.foodId}_${dateStr}`);
    }
    const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g');
    if (!done) {
      if (existing) {
        const rev = invReverseDocument(existing.docId, { save: false, label: typeof t === 'function' ? t('nf.revLabel', { docId: existing.docId, name: habit ? habit.name : 'Habit' }) : `Storno ${existing.docId}: ${habit ? habit.name : 'Habit'} zurückgenommen` });
        if (rev && rev.ok && typeof showToast === 'function') {
          const revQty = (existing.items || []).reduce((s, l) => s + Math.abs(Number(l.quantityGrams) || 0), 0);
          showToast(typeof t === 'function' ? t('nf.revToast', { name: habit ? habit.name : 'Habit', qty: fmtQty(revQty), unit: u }) : `${habit ? habit.name : 'Habit'}-Verbrauch storniert (+${fmtQty(revQty)} ${u} zurückgebucht)`);
        }
      }
      return;
    }
    if (existing) return;
    if (typeof invIsActiveItem === 'function' && !invIsActiveItem(it)) return;
    const avail = Number(it.currentGrams) || 0;
    if (avail <= 0) { if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('nf.emptyToast', { name: it.name, unit: u }) : `${it.name} ist leer (0 ${u}) – Verbrauch nicht gebucht`); return; }
    const deduct = Math.min(amount, avail);
    const res = invPostDoc({
      movementType: 'GI_CONSUMPTION', postingDate: dateStr, referenceId: refId,
      referenceLabel: `${habit ? habit.name : 'Habit'}: ${it.name}`,
      items: [{ foodId: it.foodId, foodName: it.name, unit: it.unit, quantityGrams: -deduct }],
      save: false
    });
    if (!res.ok) {
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('nf.errBook', { err: res.errors[0] }) : `Verbrauch nicht gebucht: ${res.errors[0]}`);
      return;
    }
    const rest = Math.max(0, avail - deduct);
    if (typeof showToast === 'function') {
      showToast(rest <= 0
        ? `✓ ${fmtQty(deduct)} ${u} ${it.name} verbraucht (Bestand jetzt leer)`
        : `✓ ${fmtQty(deduct)} ${u} ${it.name} verbraucht (Rest: ${fmtQty(rest)} ${u})`);
    }
  });
}

// Belege, die nur Non-Food- oder Medikamenten-Artikel betreffen, zählen nicht zum Ernährungs-/Lebensmittel-Reporting
function nfIsNonFoodDoc(d) {
  const items = (d && d.items) || [];
  return items.length > 0 && items.every(l => {
    const it = state.inventory && state.inventory[l.foodId];
    return !!(it && (it.nonFood || (typeof phIsMedication === 'function' && phIsMedication(it))));
  });
}

// ---------- Artikelseite ----------
function nfItemCardHtml(it, card) {
  if (typeof phIsMedication === 'function' && phIsMedication(it)) return '';
  const key = invEsc(it.foodId);
  const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g');
  const chk = `<label class="flex items-start gap-2 text-[11px] text-zinc-300">
      <input type="checkbox" ${it.nonFood ? 'checked' : ''} onchange="nfSetNonFood('${key}', this.checked)" class="accent-cyan-500 mt-0.5">
      <span>${typeof t === 'function' ? t('nf.flagLabel') : 'Non-Food-Artikel (Seife, Putzmittel …) – ohne Nährwerte, nicht im Ernährungs-Reporting'}</span></label>`;
  if (!it.nonFood) return card('Non-Food', chk);
  const hu = it.habitUse || { habitId: '', amount: 0 };
  const selectedHabitId = nfResolveEffectiveHabitId(hu.habitId);
  const habits = nfPositiveHabits();
  const cur = habits.find(h => h.id === selectedHabitId);
  const amount = nfParseAmount(hu.amount);
  const uses = cur && amount > 0 ? Math.floor((Number(it.currentGrams) || 0) / amount) : null;
  const inp = 'mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500';
  const unitOpts = ['g', 'ml', 'Stk', 'Blatt', 'Spritzer', 'Tabs', 'Gänge', 'Pauschale'];
  const co2Val = Number(it.co2PerUnitKg) > 0 ? String(it.co2PerUnitKg).replace('.', ',') : '';
  const autoCo2 = typeof co2NonfoodEstimate === 'function' ? co2NonfoodEstimate(it.name, u, 1, null) : 0;
  const autoCo2Str = autoCo2 > 0 ? String(Math.round(autoCo2 * 100000) / 100000).replace('.', ',') : '0,005';
  return card('Non-Food & Auto-Verbrauch', `
    ${chk}
    <div class="grid grid-cols-3 gap-1.5">
      <label class="text-[10px] text-zinc-500">Verbrauchseinheit
        <select onchange="nfSetUnit('${key}', this.value)" class="${inp}">
          ${unitOpts.map(x => `<option value="${x}" ${x === u ? 'selected' : ''}>${x}</option>`).join('')}
        </select></label>
      <label class="text-[10px] text-zinc-500">CO₂e / ${invEsc(u)} (kg, opt.)
        <input type="text" inputmode="decimal" value="${co2Val}" placeholder="${autoCo2 > 0 ? `Auto: ${autoCo2Str}` : 'z. B. 0,005'}" onchange="nfSetCo2PerUnit('${key}', this.value)" class="${inp}"></label>
      <label class="text-[10px] text-zinc-500">Bestandskonto (14xx)
        <input type="text" value="${invEsc(it.inventoryAccount || '')}" placeholder="z. B. 1410" maxlength="10" onchange="nfSetInventoryAccount('${key}', this.value)" class="${inp}"></label>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
      <span>${co2Val
        ? `CO₂e hinterlegt: <b class="text-white">${co2Val} kg / ${invEsc(u)}</b>${autoCo2 > 0 ? ` (Fallback: ${autoCo2Str} kg)` : ''}`
        : `CO₂e-Fallback (Auto): <b class="text-zinc-200">${autoCo2Str} kg / ${invEsc(u)}</b>`}</span>
      <button type="button" id="nfCo2Btn_${key}" onclick="nfEstimateCo2('${key}')" class="text-sky-300 underline">${co2Val ? (typeof t === 'function' ? t('nf.co2Reest') : 'CO₂e neu schätzen') : (typeof t === 'function' ? t('nf.co2Auto') : 'CO₂e automatisch schätzen')}</button>
    </div>
    <div class="grid grid-cols-2 gap-1.5">
      <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('nf.habitLabel') : 'Habit (Auslöser)'}
        <select onchange="nfSetHabitUse('${key}', 'habitId', this.value)" class="${inp}">
          <option value="">${typeof t === 'function' ? t('nf.noHabit') : '– kein Habit –'}</option>
          ${habits.map(h => `<option value="${invEsc(h.id)}" ${h.id === selectedHabitId ? 'selected' : ''}>${invEsc(h.icon)} ${invEsc(h.name)}</option>`).join('')}
        </select></label>
      <label class="text-[10px] text-zinc-500">Verbrauch je Abhaken (${u})
        <input type="text" inputmode="decimal" value="${amount > 0 ? String(amount).replace('.', ',') : ''}" placeholder="5" onchange="nfSetHabitUse('${key}', 'amount', this.value)" class="${inp}"></label>
    </div>
    ${uses !== null ? `<div class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('nf.usesHint', { uses, name: invEsc(cur.name), amount: invFmtGrams(amount, u) }) : `Bestand reicht für ca. <b class="text-white">${uses}×</b> ${invEsc(cur.name)}. Jedes Abhaken bucht ${invFmtGrams(amount, u)} ab, Zurücknehmen storniert den Beleg.`}</div>`
      : `<div class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('nf.pickHint') : 'Habit und Menge wählen – dann wird der Bestand beim Abhaken automatisch gebucht.'}</div>`}
    ${nfFindShowerHabit() ? '' : `<button type="button" onclick="nfCreateShowerHabit('${key}')" class="text-[11px] text-sky-300 underline inline-flex items-center gap-1">${uiIcon('shower', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('nf.createShowerBtn') : 'Habit „Duschen“ anlegen und verknüpfen'}</span></button>`}`);
}

function nfSetNonFood(key, on) {
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  const now = new Date().toISOString();
  if (on) {
    it.nonFood = true;
    if (!it.category) it.category = 'Haushalt & Hygiene';
    if (it.nutr && (it.nutr.est || it.nutr.auto)) delete it.nutr; // geratene Nährwerte sind für Non-Food sinnlos
  } else {
    delete it.nonFood; delete it.habitUse;
    if (it.category === 'Haushalt & Hygiene') delete it.category;
  }
  it.lastUpdated = now;
  const m = (state.materials || []).find(x => x && x.invKey === key);
  if (m) { if (on) m.nonFood = true; else delete m.nonFood; m.updatedAt = now; }
  saveState();
  render();
}

function nfSetUnit(key, unit) {
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  const u = typeof invNormUnit === 'function' ? invNormUnit(unit) : unit;
  it.unit = u;
  it.lastUpdated = new Date().toISOString();
  const m = (state.materials || []).find(x => x && x.invKey === key);
  if (m) { m.baseUnit = u; m.updatedAt = it.lastUpdated; }
  saveState();
  render();
}

function nfSetCo2PerUnit(key, val) {
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  const num = parseFloat(String(val || '').replace(',', '.'));
  if (Number.isFinite(num) && num > 0) it.co2PerUnitKg = Math.round(num * 100000) / 100000;
  else delete it.co2PerUnitKg;
  it.lastUpdated = new Date().toISOString();
  const m = (state.materials || []).find(x => x && x.invKey === key);
  if (m) {
    if (it.co2PerUnitKg > 0) m.co2PerUnitKg = it.co2PerUnitKg; else delete m.co2PerUnitKg;
    m.updatedAt = it.lastUpdated;
  }
  saveState();
  render();
}

async function nfEstimateCo2(key) {
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g');
  const fallback = typeof co2NonfoodEstimate === 'function' ? co2NonfoodEstimate(it.name, u, 1, null) : 0.004;
  const apiKey = typeof GEMINI_KEY_STORAGE !== 'undefined' ? (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim() : '';
  const btn = document.getElementById(`nfCo2Btn_${key}`);
  let kg = 0;
  let reason = '';
  if (apiKey && typeof invCallGemini === 'function') {
    if (btn) { btn.disabled = true; btn.textContent = typeof t === 'function' ? t('nf.estimating') : 'Schätze …'; }
    try {
      const packHint = Number(it.unitSize) > 0 ? ` (Inhalt je Stück: ${it.unitSize} ${u})` : (Number(it.defaultPackSize) > 0 ? ` (Gebindegröße: ${it.defaultPackSize} ${u})` : '');
      const schema = {
        type: 'object',
        properties: {
          co2PerUnitKg: { type: 'number' },
          reason: { type: 'string' }
        },
        required: ['co2PerUnitKg', 'reason']
      };
      const prompt = `Schätze den typischen CO₂-Fußabdruck (Cradle-to-Gate inkl. Herstellung & Verpackung) in kg CO₂e für genau 1 ${u} des Haushalts-/Non-Food-Artikels „${it.name}“${packHint}. Gib eine realistische Zahl > 0 als co2PerUnitKg (in kg CO₂e pro 1 ${u}) und eine sehr kurze Begründung (max. 6 Wörter) als reason zurück.`;
      const res = await invCallGemini(apiKey, [{ text: prompt }], schema, null);
      const val = Number(res && res.co2PerUnitKg);
      if (Number.isFinite(val) && val > 0 && val < 50) {
        kg = val;
        reason = String(res.reason || '').trim();
      }
    } catch (e) {
      // Fallback unten
    }
  }
  const usedFallback = !(kg > 0);
  if (usedFallback) kg = fallback;
  const rounded = Math.round(kg * 100000) / 100000;
  nfSetCo2PerUnit(key, String(rounded));
  const fmt = String(rounded).replace('.', ',');
  if (typeof showToast === 'function') {
    showToast(usedFallback
      ? (typeof t === 'function' ? t('nf.co2Heuristic', { val: fmt, unit: u }) : `CO₂e-Heuristik übernommen: ${fmt} kg / ${u}`)
      : (typeof t === 'function' ? t('nf.co2Estimated', { val: fmt, unit: u, reason: reason ? ` (${reason})` : '' }) : `CO₂e geschätzt: ${fmt} kg / ${u}${reason ? ` (${reason})` : ''}`));
  }
}

function nfSetInventoryAccount(key, acc) {
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  const clean = String(acc || '').trim();
  if (clean === '1400' || clean === '4300' || clean === '1300') {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('nf.summaryAccountBlocked', { acc: clean }) : `Sammelkonto ${clean} darf nicht direkt bebucht werden – bitte Unterkonto (z. B. 1410) wählen.`);
    render();
    return;
  }
  if (clean) it.inventoryAccount = clean; else delete it.inventoryAccount;
  it.lastUpdated = new Date().toISOString();
  saveState();
  render();
}

function nfSetHabitUse(key, field, value) {
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  const hu = it.habitUse || { habitId: '', amount: 0 };
  if (field === 'habitId') hu.habitId = String(value || '');
  else hu.amount = Math.max(0, parseFloat(String(value || '').replace(',', '.')) || 0);
  if (!hu.habitId && !(hu.amount > 0)) delete it.habitUse; else it.habitUse = hu;
  it.lastUpdated = new Date().toISOString();
  // Ist das Habit heute schon abgehakt, wird der Verbrauch für heute nachgebucht (idempotent)
  if (it.habitUse && it.habitUse.habitId && it.habitUse.amount > 0) nfSyncHabit(it.habitUse.habitId, getTodayStr());
  saveState();
  render();
}

function nfCreateShowerHabit(key) {
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  const h = nfEnsureShowerHabit();
  const hu = it.habitUse || { habitId: '', amount: 0 };
  hu.habitId = h.id;
  it.habitUse = hu;
  it.lastUpdated = new Date().toISOString();
  saveState();
  render();
  if (typeof showToast === 'function') showToast(`✓ Habit „${h.icon} ${h.name}“ angelegt – jetzt Menge je Dusche eintragen`);
}
