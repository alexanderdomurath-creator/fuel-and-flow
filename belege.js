// =====================================================================
// Materialbelege & Bestandsbewegungs-Historie (Belegprinzip / Event-Sourcing)
// Wird nach lager.js geladen. Jede Bestands-/Wertänderung wird als unveränderlicher
// Materialbeleg in state.materialDocuments (neueste zuerst) abgelegt.
// Korrekturen erfolgen ausschließlich über REVERSAL (Storno) oder INV_ADJUSTMENT.
// Nur aktiv, wenn state.settings.inventoryEnabled === true.
// =====================================================================

const INV_DOC_TYPES = {
  GR_PURCHASE: { badge: '+ WE Einkauf', short: 'WE', cls: 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300' },
  GI_CONSUMPTION: { badge: '− WA Verbrauch', short: 'WA', cls: 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300' },
  INV_ADJUSTMENT: { badge: '± Inventur', short: 'INV', cls: 'bg-sky-500/15 border-sky-500/35 text-sky-300' },
  DIRECT_CONSUMPTION: { badge: '→ Direktverzehr', short: 'DV', cls: 'bg-sky-500/15 border-sky-500/35 text-sky-300' },
  PRODUCTION: { badge: 'Vorkochen', short: 'VK', cls: 'bg-sky-500/15 border-sky-500/35 text-sky-300' },
  REVERSAL: { badge: '↺ Storno', short: 'ST', cls: 'bg-sky-500/15 border-sky-500/35 text-sky-300' }
};

const INV_DOC_HIDE_REV_KEY = 'ff_inv_doc_hide_reversals';
let invDocFilter = 'all'; // all | in | out | adj
let invDocQ = '';
let invDocLimit = 40;
let invDocHideReversals = (() => {
  try {
    if (typeof localStorage !== 'undefined') {
      const v = localStorage.getItem(INV_DOC_HIDE_REV_KEY);
      if (v === '0' || v === 'false') return false;
      if (v === '1' || v === 'true') return true;
    }
  } catch (e) {}
  return true;
})();
let invDocAutoOpenId = null;
const invDocExpandedIds = new Set();
let invItemDocsShowAll = false;

function invDocs() {
  invEnsureState();
  if (!Array.isArray(state.materialDocuments)) state.materialDocuments = [];
  return state.materialDocuments;
}

function invDocFind(docId) {
  return invDocs().find(d => d.docId === docId) || null;
}

// Fortlaufende Belegnummer: MB-YYYYMMDD-XXXX (Zähler je Tag)
function invDocNextId(dateStr) {
  const prefix = 'MB-' + String(dateStr || getTodayStr()).replace(/-/g, '') + '-';
  let max = 0;
  invDocs().forEach(d => {
    const id = String(d.docId || '');
    if (id.startsWith(prefix)) max = Math.max(max, parseInt(id.slice(prefix.length), 10) || 0);
  });
  return prefix + String(max + 1).padStart(4, '0');
}

// ---------------------------------------------------------------------
// Zentrale Buchungs-Engine. Einzige Stelle, die Bestandsmengen und -werte ändert.
// items[]: { foodId, foodName, unit, quantityGrams (signiert), totalValue? (signiert, optional) }
//  - GR_PURCHASE:   quantityGrams > 0, totalValue = Bon-Preis → gleitender Durchschnittspreis
//  - GI_CONSUMPTION: quantityGrams < 0 → bewertet zum aktuellen Ø-Preis (nie mehr als Bestand)
//  - INV_ADJUSTMENT: ± Differenz; Zugang mit totalValue → Ø-Preis neu, sonst zum Ø-Preis
//  - DIRECT_CONSUMPTION: Direktkontierung auf Verbrauch (Bäcker, Coffee to go …): totalValue > 0, quantityGrams nur
//                    informativ; der Lagerbestand bleibt unberührt (Zeile trägt noStock: true, stockAfterGrams null)
//  - PRODUCTION:    Vorkochen (Meal-Prep): Abgang der Zutaten (quantityGrams < 0) + Zugang des Rezeptartikels (valueFromConsumed: true →
//                    Wert = Summe der tatsächlich abgebuchten Zutatenwerte; Zutaten stehen deshalb vor dem Zugang in items)
//  - REVERSAL:      exakte Gegenbuchung (quantityGrams/totalValue bereits negiert; noStock-Zeilen bleiben bestandsneutral)
// opts: reversedDocId, save (Standard true), onLine(srcItem, line|null) je Eingabeposition,
//       strictStock (Standard false): Abgänge über den Bestand hinaus sind dann ein Fehler statt gekappt zu werden
// Zweistufig, alles oder nichts:
//   Phase 1 prüft ALLE Positionen, ohne state anzufassen. Bei einem Fehler wird nichts gebucht.
//   Phase 2 bucht (ab hier sicher). Weiche Fälle (Bestand gekappt, Storno-Artikel entfernt) sind Warnungen, keine Fehler.
// Rückgabe: { ok, errors[], warnings[], doc } – doc ist null, wenn nicht gebucht wurde oder nichts zu buchen war.
// ---------------------------------------------------------------------
function postMaterialDocument({ movementType, postingDate, referenceId, referenceLabel, items, reversedDocId = null, save = true, onLine = null, strictStock = false, valuation = null, usage = null, dmsRef = null } = {}) {
  const fail = errors => ({ ok: false, errors, warnings: [], doc: null });
  if (!invEnabled()) return fail(['Inventar-Modul deaktiviert']);
  if (!INV_DOC_TYPES[movementType] || !Array.isArray(items) || !items.length) return fail([typeof t === 'function' ? t('bl.invalidDoc') : 'Ungültiger Belegkopf oder keine Positionen']);
  invEnsureState();
  const warnings = [];

  // --- PHASE 1: VORAB-VALIDIERUNG (Alles-oder-Nichts) ---
  const errors = [];
  const need = {}; // je Artikel kumulierter Abgang (derselbe Artikel kann mehrfach vorkommen)
  items.forEach((src, idx) => {
    const lineNo = idx + 1;
    const key = String(src && src.foodId || '');
    const q = Number(src && src.quantityGrams) || 0;
    const label = (src && src.foodName) || key;
    if (!key) { errors.push(typeof t === 'function' ? t('bl.posNoId', { line: lineNo }) : `Pos. ${lineNo}: Keine Artikel-ID angegeben.`); return; }
    if (movementType === 'DIRECT_CONSUMPTION' || (src && src.noStock)) {
      if (src.free) return; // Kostenfrei (z. B. Firma zahlt): Wert 0 ist hier ausdrücklich erlaubt
      const v = Number(src.totalValue) || 0;
      if (!v) errors.push(typeof t === 'function' ? t('bl.posZeroVal', { line: lineNo, label }) : `Pos. ${lineNo} (${label}): Wert darf nicht 0 sein.`);
      else if (movementType === 'DIRECT_CONSUMPTION' && v < 0) errors.push(typeof t === 'function' ? t('bl.posPosVal', { line: lineNo, label }) : `Pos. ${lineNo} (${label}): Wert muss positiv sein.`);
      return;
    }
    if (!q) { errors.push(typeof t === 'function' ? t('bl.posZeroQty', { line: lineNo, label }) : `Pos. ${lineNo} (${label}): Menge darf nicht 0 sein.`); return; }
    if (movementType === 'GR_PURCHASE' && q < 0) errors.push(typeof t === 'function' ? t('bl.posGrPos', { line: lineNo, label }) : `Pos. ${lineNo} (${label}): Wareneingang braucht eine positive Menge.`);
    if (movementType === 'GI_CONSUMPTION' && q > 0) errors.push(typeof t === 'function' ? t('bl.posGiNeg', { line: lineNo, label }) : `Pos. ${lineNo} (${label}): Verbrauch braucht eine negative Menge.`);
    const it = state.inventory[key];
    if (q < 0 && movementType !== 'REVERSAL') {
      if (!it) { errors.push(typeof t === 'function' ? t('bl.posNoStockItem', { line: lineNo, label }) : `Pos. ${lineNo} (${label}): Artikel nicht im Bestand vorhanden.`); return; }
      need[key] = (need[key] || 0) + Math.abs(q);
      const available = Math.max(0, Number(it.currentGrams) || 0);
      const isDisc = typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(it.unit);
      const eps = isDisc ? 0.0005 : 0.05;
      const dispDec = isDisc ? 2 : 1;
      const dispUnit = it.unitLabel && isDisc ? it.unitLabel : (it.unit || 'g');
      if (need[key] > available + eps) {
        if (strictStock) errors.push(typeof t === 'function' ? t('bl.posShort', { line: lineNo, name: it.name, avail: invRound(available, dispDec), need: invRound(need[key], dispDec), unit: dispUnit }) : `Pos. ${lineNo} (${it.name}): Unterdeckung (${invRound(available, dispDec)} ${dispUnit} verfügbar, ${invRound(need[key], dispDec)} ${dispUnit} benötigt).`);
        else warnings.push(typeof t === 'function' ? t('bl.posCapped', { name: it.name, avail: invRound(available, dispDec), unit: dispUnit }) : `${it.name}: nur ${invRound(available, dispDec)} ${dispUnit} im Bestand, Abgang wird gekappt.`);
      }
    }
    if (movementType === 'REVERSAL' && !it) warnings.push(typeof t === 'function' ? t('bl.revSkipped', { label }) : `${label}: Artikel nicht mehr im Bestand, Position übersprungen.`);
  });
  // Abbruch BEVOR state.inventory verändert wird
  if (errors.length) return { ok: false, errors, warnings, doc: null };

  // --- PHASE 2: BUCHUNG DURCHFÜHREN (ab hier sicher) ---
  const lines = [];
  const nowIso = new Date().toISOString();
  let consumedValue = 0; // Summe der in diesem Beleg abgebuchten Werte (für PRODUCTION-Zugang)

  items.forEach(src => {
    const key = String(src && src.foodId || '');
    const q = Number(src && src.quantityGrams) || 0;
    // Direktkontierung: reine Wertbuchung ohne Bestandsänderung (auch im Storno eines solchen Belegs)
    if (movementType === 'DIRECT_CONSUMPTION' || (src && src.noStock)) {
      const v = movementType === 'REVERSAL' ? Number(src.totalValue) || 0 : Math.max(0, Number(src.totalValue) || 0);
      if (!key || (!v && !src.free)) { if (onLine) onLine(src, null); return; }
      const normU = typeof invNormUnit === 'function' ? invNormUnit(src.unit) : (src.unit === 'ml' ? 'ml' : 'g');
      const qtyDec = typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(normU) ? 4 : 1;
      const line = {
        line: lines.length + 1,
        foodId: key,
        foodName: String(src.foodName || key),
        unit: normU,
        quantityGrams: invRound(q, qtyDec),
        unitPricePer100g: Math.abs(q) > 0 ? invRound((Math.abs(v) / Math.abs(q)) * 100, 4) : 0,
        totalValue: invRound(v, 4),
        stockAfterGrams: null,
        noStock: true,
        ...(src.unitMismatch ? { unitMismatch: true, srcUnit: String(src.srcUnit || normU), targetUnit: String(src.targetUnit || '') } : {}),
        ...(src.noStockReason ? { noStockReason: String(src.noStockReason) } : {}),
        ...(src.skipHouseholdWaste ? { skipHouseholdWaste: true } : {}),
        ...(src.free ? { free: true } : {}),
        ...(typeof src.trackDiscreteUnits === 'boolean' ? { trackDiscreteUnits: src.trackDiscreteUnits } : {}),
        ...(src.trackDiscreteUnits && Number(src.discreteQuantity) > 0 ? { discreteQuantity: Number(src.discreteQuantity) } : {}),
        ...(src.trackDiscreteUnits && src.unitLabel ? { unitLabel: String(src.unitLabel) } : {}),
        ...(Number(src.kcal) ? { kcal: Math.round(Number(src.kcal)) } : {}),
        ...(typeof matLineExtras === 'function' ? matLineExtras(key, src.foodName || key, src.unit, q, v, src.kcal) : {})
      };
      lines.push(line);
      if (onLine) onLine(src, line);
      return;
    }
    if (!key || !q) { if (onLine) onLine(src, null); return; }
    let it = state.inventory[key];
    const explicit = src.totalValue !== undefined && src.totalValue !== null && Number.isFinite(Number(src.totalValue));
    let moved = 0; // tatsächlich gebuchte Menge (signiert)
    let value = 0; // signierter Positionswert
    let unitPrice = 0;

    if (movementType === 'REVERSAL') {
      if (!it) { if (onLine) onLine(src, null); return; } // Artikel wurde inzwischen entfernt
      const isDisc = typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(it.unit);
      const qtyDec = isDisc ? 4 : 1;
      const eps = isDisc ? 0.0005 : 0.05;
      const absV = Math.abs(explicit ? Number(src.totalValue) : 0);
      if (q > 0) {
        it.currentGrams = invRound((Number(it.currentGrams) || 0) + q, qtyDec);
        it.totalValue = invRound((Number(it.totalValue) || 0) + absV, 4);
        moved = q; value = absV;
      } else {
        const before = Math.max(0, Number(it.currentGrams) || 0);
        const beforeVal = Math.max(0, Number(it.totalValue) || 0);
        const remQ = Math.min(Math.abs(q), before);
        const remV = remQ >= before - eps ? beforeVal : Math.min(absV, beforeVal);
        invRemoveStock(key, remQ, remV);
        moved = -remQ; value = -remV;
      }
      if (it.currentGrams > 0) it.avgPricePer100g = invRound((it.totalValue / it.currentGrams) * 100, 4);
      it.lastUpdated = nowIso;
      unitPrice = Math.abs(moved) > 0 ? invRound((Math.abs(value) / Math.abs(moved)) * 100, 4) : (Number(src.unitPricePer100g) || 0);
    } else if (q > 0) {
      if (movementType === 'GI_CONSUMPTION') { if (onLine) onLine(src, null); return; }
      const avg = it ? Number(it.avgPricePer100g) || 0 : 0;
      const v = src.valueFromConsumed ? invRound(consumedValue, 4) : ((movementType === 'GR_PURCHASE' || explicit) ? Math.max(0, Number(src.totalValue) || 0) : invRound((q / 100) * avg, 4));
      it = invAddStock(key, src.foodName, src.unit, q, v);
      moved = q; value = v;
      unitPrice = q > 0 ? invRound((v / q) * 100, 4) : 0;
    } else {
      // Abgang (Verbrauch, Inventur-Minus)
      if (!it) { if (onLine) onLine(src, null); return; }
      const isDisc = typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(it.unit);
      const eps = isDisc ? 0.0005 : 0.05;
      const curGrams = Math.max(0, Number(it.currentGrams) || 0);
      const curVal = Math.max(0, Number(it.totalValue) || 0);
      const avg = Number(it.avgPricePer100g) || 0;
      const deduct = Math.min(Math.abs(q), curGrams);
      if (deduct <= 0) { if (onLine) onLine(src, null); return; }
      // Bei Vollabgang exakt den Restwert abbuchen (verhindert Rundungsdrift zwischen Beleg und Lagerwert)
      const v = deduct >= curGrams - eps ? invRound(curVal, 4) : invRound((deduct / 100) * avg, 4);
      invRemoveStock(key, deduct, v);
      moved = -deduct; value = -v; unitPrice = deduct > 0 ? invRound((v / deduct) * 100, 4) : avg;
      consumedValue += v;
    }

    const lineUnit = typeof invNormUnit === 'function' ? invNormUnit((it && it.unit) || src.unit) : ((it && it.unit === 'ml') || src.unit === 'ml' ? 'ml' : 'g');
    const lineDec = typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(lineUnit) ? 4 : 1;
    const line = {
      line: lines.length + 1,
      foodId: key,
      foodName: String(src.foodName || (it && it.name) || key),
      unit: lineUnit,
      quantityGrams: invRound(moved, lineDec),
      unitPricePer100g: invRound(unitPrice, 4),
      totalValue: invRound(value, 4),
      stockAfterGrams: invRound(it ? Number(it.currentGrams) || 0 : 0, lineDec),
      ...(typeof src.trackDiscreteUnits === 'boolean' ? { trackDiscreteUnits: src.trackDiscreteUnits } : {}),
      ...(src.trackDiscreteUnits && Number(src.discreteQuantity) > 0 ? { discreteQuantity: Number(src.discreteQuantity) } : {}),
      ...(src.trackDiscreteUnits && src.unitLabel ? { unitLabel: String(src.unitLabel) } : {}),
      ...(typeof matLineExtras === 'function' ? matLineExtras(key, String(src.foodName || (it && it.name) || key), (it && it.unit) || src.unit, moved, value, 0) : {})
    };
    lines.push(line);
    if (onLine) onLine(src, line);
  });

  if (!lines.length) return { ok: true, errors: [], warnings, doc: null };
  const normDmsRef = dmsRef && typeof dmsNormalizeRef === 'function' ? dmsNormalizeRef(dmsRef) : (dmsRef && typeof dmsRef === 'object' ? dmsRef : null);
  const doc = {
    ...(typeof matUuid4 === 'function' ? { id: matUuid4() } : {}),
    docId: invDocNextId(),
    timestamp: nowIso,
    postingDate: postingDate || getTodayStr(),
    movementType,
    referenceId: referenceId || null,
    referenceLabel: String(referenceLabel || ''),
    reversedDocId: reversedDocId || null,
    isReversed: false,
    ...(valuation ? { valuation } : {}), // 'UNVALUED' (außer Haus, ohne Wert) | 'COMPANY' (Firma zahlt)
    ...(usage ? { usage } : {}), // Verwendungszweck/Bewegungsart eines WA-Belegs, z. B. 'DIRECT_CONSUMPTION' (Rezept im Daily Log gegessen)
    ...(normDmsRef ? { dmsRef: normDmsRef } : {}),
    ...(typeof matDocSnapshot === 'function' ? matDocSnapshot(lines) : {}), // feste Ist-Werte (Historienschutz)
    items: lines
  };
  invDocs().unshift(doc);
  if ((doc.movementType === 'GI_CONSUMPTION' && doc.usage !== 'HOUSEHOLD_261') || doc.movementType === 'DIRECT_CONSUMPTION') {
    if (typeof co2OnConsumptionDocPosted === 'function') { try { co2OnConsumptionDocPosted(doc); } catch (e) {} }
    if (typeof flOnConsumptionDocPosted === 'function') { try { flOnConsumptionDocPosted(doc); } catch (e) {} }
  }
  if (save) { saveState(); }
  return { ok: true, errors: [], warnings, doc };
}

// Wie postMaterialDocument, aber eine leere Positionsliste heißt „nichts zu buchen“ (ok, kein Beleg) statt Fehler
function invPostDoc(args) {
  if (!args || !Array.isArray(args.items) || !args.items.length) return { ok: true, errors: [], warnings: [], doc: null };
  return postMaterialDocument(args);
}

// Storno: exakt gegenläufiger Beleg, Originalbeleg wird nur als storniert markiert
function invReverseDocument(docId, { save = true, label = '' } = {}) {
  const orig = invDocFind(docId);
  if (!orig || orig.isReversed || orig.movementType === 'REVERSAL' || orig.opening) return { ok: false, errors: [typeof t === 'function' ? t('bl.notReversible') : 'Beleg nicht stornierbar'], warnings: [], doc: null };
  // Vorgekochte Portionen, die schon (teilweise) verzehrt wurden, lassen sich nicht mehr zurückbuchen
  if (orig.movementType === 'PRODUCTION') {
    const inflow = orig.items.find(l => l.quantityGrams > 0);
    const it = inflow && state.inventory[inflow.foodId];
    if (inflow && (!it || (Number(it.currentGrams) || 0) + 0.05 < inflow.quantityGrams)) {
      return { ok: false, errors: [typeof t === 'function' ? t('bl.prodConsumed') : 'Die vorgekochten Portionen sind schon (teilweise) verzehrt – Storno nicht möglich.'], warnings: [], doc: null };
    }
  }
  const rev = postMaterialDocument({
    movementType: 'REVERSAL',
    postingDate: getTodayStr(),
    referenceId: orig.referenceId,
    referenceLabel: label || `Storno ${orig.docId}: ${orig.referenceLabel}`,
    reversedDocId: orig.docId,
    save: false,
    items: orig.items.map(l => ({
      foodId: l.foodId, foodName: l.foodName, unit: l.unit,
      quantityGrams: -l.quantityGrams, totalValue: -l.totalValue, unitPricePer100g: l.unitPricePer100g,
      ...(l.noStock ? { noStock: true } : {}),
      ...(l.free ? { free: true } : {})
    }))
  });
  if (!rev.ok) return rev; // alles oder nichts: Original bleibt unberührt
  orig.isReversed = true;
  // Verknüpfte Verbrauchsbuchung am Log-Eintrag lösen (sonst zählen Kosten weiter)
  if (orig.movementType === 'GI_CONSUMPTION' || orig.movementType === 'DIRECT_CONSUMPTION') {
    Object.keys(state.logs || {}).forEach(dk => {
      ((state.logs[dk] && state.logs[dk].entries) || []).forEach(e => {
        if (e && e.docId === orig.docId) { delete e.inv; delete e.docId; }
        if (e && e.dcDocId === orig.docId) { delete e.dcDocId; }
      });
    });
    if (orig.usage !== 'HOUSEHOLD_261') {
      if (typeof co2OnConsumptionDocReversed === 'function') { try { co2OnConsumptionDocReversed(orig, rev.doc); } catch (e) {} }
      if (typeof flOnConsumptionDocReversed === 'function') { try { flOnConsumptionDocReversed(orig, rev.doc); } catch (e) {} }
    }
  }
  if (orig.usage === 'WASTE_551' || (Array.isArray(state.invWaste) && state.invWaste.some(w => w && w.matDocId === orig.docId))) {
    const revIso = new Date().toISOString();
    const linkedLogIds = new Set();
    if (Array.isArray(state.invWaste)) {
      state.invWaste.forEach(w => {
        if (!w || w.isReversed) return;
        const matchesDoc = w.matDocId === orig.docId;
        const matchesLog = !w.matDocId && w.wasteLogId && Array.isArray(state.wasteLogs)
          && state.wasteLogs.some(l => l && l.id === w.wasteLogId && l.matDocId === orig.docId);
        if (matchesDoc || matchesLog) {
          w.isReversed = true;
          w.reversedAt = revIso;
          w.reversedByDocId = rev.doc && rev.doc.docId ? rev.doc.docId : '';
          if (w.wasteLogId) linkedLogIds.add(w.wasteLogId);
        }
      });
    }
    if (Array.isArray(state.wasteLogs) && typeof wlReverseLog === 'function') {
      state.wasteLogs.forEach(l => {
        if (!l || l.isReversed) return;
        if (l.matDocId === orig.docId || linkedLogIds.has(l.id)) {
          wlReverseLog(l.id, { skipSave: true, skipRender: true, silent: true });
        }
      });
    }
  }
  if (typeof invCountOnDocReversed === 'function') invCountOnDocReversed(orig, rev.doc);
  if (save) saveState();
  return rev;
}

const INV_CREATINE_DEFAULT_GRAMS = 5;
const INV_CREATINE_RX = /kreatin|creatin/i;

function invIsCreatineHabit(habitId) {
  if (!habitId) return false;
  if (habitId === 'creatine') return true;
  const h = typeof getCustomHabitById === 'function' ? getCustomHabitById(habitId) : null;
  return !!(h && h.type !== 'avoid' && INV_CREATINE_RX.test(String(h.name || '')));
}

function invFindCreatineItem(habitId) {
  const items = Object.values((state && state.inventory) || {}).filter(it => it && !it.nonFood);
  if (!items.length) return null;
  const hasExplicitHabitUse = it => it.habitUse && it.habitUse.habitId === habitId && Number(it.habitUse.amount) > 0;
  const candidates = items.filter(it => !hasExplicitHabitUse(it) && (
    (it.sportDose && it.sportDose.trigger === 'creatine') ||
    INV_CREATINE_RX.test(String(it.name || ''))
  ));
  if (!candidates.length) return null;
  candidates.sort((a, b) => {
    const aDose = a.sportDose && a.sportDose.trigger === 'creatine' && Number(a.sportDose.grams) > 0 ? 1 : 0;
    const bDose = b.sportDose && b.sportDose.trigger === 'creatine' && Number(b.sportDose.grams) > 0 ? 1 : 0;
    if (aDose !== bDose) return bDose - aDose;
    const aStock = (Number(a.currentGrams) || 0) > 0 ? 1 : 0;
    const bStock = (Number(b.currentGrams) || 0) > 0 ? 1 : 0;
    return bStock - aStock;
  });
  return candidates[0];
}

// Verbrauchs- & Stornobuchung beim Kreatin-Habit (Builtin 'creatine' oder Custom-Habit mit "Kreatin"/"Creatine")
function invSyncCreatineHabit(habitId, dateStr) {
  if (!dateStr || typeof invEnabled !== 'function' || !invEnabled()) return;
  if (!invIsCreatineHabit(habitId)) return;
  const day = state.logs && state.logs[dateStr];
  const isBuiltin = habitId === 'creatine';
  const done = isBuiltin
    ? !!(day && day.routines && day.routines.creatine === true)
    : !!(day && day.customHabits && day.customHabits[habitId] === true);
  const refId = isBuiltin ? `supr_${dateStr}` : `supr_${habitId}_${dateStr}`;
  const existing = invDocs().find(d => d.movementType === 'GI_CONSUMPTION' && d.referenceId === refId && !d.isReversed) || null;

  if (!done) {
    if (!existing) return;
    const rev = invReverseDocument(existing.docId, {
      save: false,
      label: typeof t === 'function' ? t('bl.creatineRevLabel', { docId: existing.docId }) : `Storno ${existing.docId}: Kreatin-Routine zurückgenommen`
    });
    if (rev && rev.ok && typeof showToast === 'function') {
      const revGrams = (existing.items || []).reduce((s, l) => s + Math.abs(Number(l.quantityGrams) || 0), 0);
      showToast(typeof t === 'function' ? t('bl.creatineRevToast', { qty: invRound(revGrams, 1) }) : `Kreatin-Verbrauch storniert (+${invRound(revGrams, 1)} g zurückgebucht)`);
    }
    return;
  }

  if (existing) return; // Idempotenz: für dieses Datum bereits gebucht

  const it = invFindCreatineItem(habitId);
  if (!it) {
    const viaHabitUse = Object.values((state && state.inventory) || {}).some(x => x && x.habitUse && x.habitUse.habitId === habitId && Number(x.habitUse.amount) > 0);
    if (!viaHabitUse && typeof showToast === 'function') {
      showToast(typeof t === 'function' ? t('bl.creatineNotFound') : 'Kreatin abgehakt – kein Kreatin-Artikel im Lager gefunden');
    }
    return;
  }

  const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g');
  const dose = (it.sportDose && it.sportDose.trigger === 'creatine' && Number(it.sportDose.grams) > 0)
    ? Number(it.sportDose.grams)
    : INV_CREATINE_DEFAULT_GRAMS;
  const avail = Number(it.currentGrams) || 0;
  if (avail <= 0) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('bl.itemEmptyNoBook', { name: it.name, unit: u }) : `${it.name} ist leer (0 ${u}) – kein Verbrauch gebucht`);
    return;
  }

  const deduct = Math.min(dose, avail);
  const habitObj = isBuiltin ? null : (typeof getCustomHabitById === 'function' ? getCustomHabitById(habitId) : null);
  const label = habitObj ? `${habitObj.name} ${dateStr}` : `Kreatin-Routine ${dateStr}`;
  const res = invPostDoc({
    movementType: 'GI_CONSUMPTION',
    postingDate: dateStr,
    referenceId: refId,
    referenceLabel: `Supplements: ${label}`,
    items: [{ foodId: it.foodId, foodName: it.name, unit: it.unit, quantityGrams: -deduct }],
    save: false
  });
  if (!res.ok) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('bl.creatineBookErr', { err: res.errors[0] }) : `Kreatin-Verbrauch nicht gebucht: ${res.errors[0]}`);
    return;
  }
  const rest = Math.max(0, avail - deduct);
  if (typeof showToast === 'function') {
    showToast(rest <= 0
      ? `✓ ${invRound(deduct, 1)} ${u} ${it.name} verbraucht (Bestand jetzt leer)`
      : `✓ ${invRound(deduct, 1)} ${u} ${it.name} verbraucht (Rest: ${invRound(rest, 1)} ${u})`);
  }
}

// Buchungsdatum eines Log-Eintrags (Tageslog, in dem er liegt)
function invEntryDate(entry) {
  const sel = state.selectedDate;
  if (sel && state.logs && state.logs[sel] && (state.logs[sel].entries || []).includes(entry)) return sel;
  const keys = Object.keys(state.logs || {});
  for (let i = 0; i < keys.length; i++) {
    if (((state.logs[keys[i]] && state.logs[keys[i]].entries) || []).includes(entry)) return keys[i];
  }
  return sel || getTodayStr();
}

// ---------------------------------------------------------------------
// UI: Sub-Tab „Belege“
// ---------------------------------------------------------------------
function invDocBadge(type) {
  const t = INV_DOC_TYPES[type] || { badge: type, cls: 'bg-zinc-800 border-border text-zinc-300' };
  return `<span class="px-1.5 py-0.5 rounded-md border text-[10px] font-semibold whitespace-nowrap ${t.cls}">${invEsc(t.badge)}</span>`;
}

// Bewegungsart (Verwendungszweck) neben dem Belegtyp, z. B. „→ Direktverzehr“ am WA-Beleg
function invUsageBadge(d) {
  if (!d || d.movementType === 'DIRECT_CONSUMPTION' || d.usage !== 'DIRECT_CONSUMPTION') return '';
  return invDocBadge('DIRECT_CONSUMPTION');
}

function invDocFmtDate(s) {
  const [y, m, d] = String(s || '').split('-');
  return y && m && d ? `${d}.${m}.${y}` : String(s || '');
}

function invDocSum(doc) {
  return (doc.items || []).reduce((s, l) => s + (Number(l.totalValue) || 0), 0);
}

function invSignedEur(n) {
  const v = Number(n) || 0;
  if (Math.abs(v) < 0.005) return invEur(0);
  return `${v > 0 ? '+' : '−'}${invEur(Math.abs(v))}`;
}

function invSignedGrams(g, unit) {
  const v = Number(g) || 0;
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${invFmtGrams(Math.abs(v), unit)}`;
}

function invRenderDocs() {
  invEnsureState();
  const hasReceipts = typeof isModuleEnabled !== 'function' || isModuleEnabled('receipts');
  if (invDocFilter === 'purchases' && !hasReceipts) invDocFilter = 'all';
  const chip = (id, label) => `<button type="button" onclick="invDocFilter='${id}'; invDocLimit=40; invDocRefresh(true)"
    class="shrink-0 min-h-[42px] sm:min-h-[36px] px-4 py-2.5 sm:px-3 sm:py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition ${invDocFilter === id ? 'bg-cyan-500 text-zinc-950 border-cyan-500' : 'bg-card border-border text-zinc-300 hover:text-white'}">${label}</button>`;
  const chipsBar = `
      <div class="flex md:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 flex-nowrap">
        ${chip('all', typeof t === 'function' ? t('bl.chipAll') : 'Alle')}${hasReceipts ? chip('purchases', typeof t === 'function' ? t('bl.chipPurchases') : 'Einkäufe') : ''}${chip('waste', typeof t === 'function' ? t('bl.chipWaste') : 'Verderb')}${chip('in', typeof t === 'function' ? t('bl.chipIn') : 'Eingänge')}${chip('out', typeof t === 'function' ? t('bl.chipOut') : 'Ausgänge')}${chip('adj', typeof t === 'function' ? t('bl.chipAdj') : 'Korrekturen')}
      </div>`;
  if (invDocFilter === 'purchases' && hasReceipts && typeof invRenderArchive === 'function') {
    return `<div class="space-y-3">${chipsBar}${invRenderArchive()}</div>`;
  }
  if (invDocFilter === 'waste' && typeof invRenderWasteList === 'function') {
    return `<div class="space-y-3">${chipsBar}${invRenderWasteList()}</div>`;
  }
  const plan = state.settings.docsMigratedAt ? null : invDocMigrationPlan();
  const banner = plan && plan.drafts.length ? `
      <div class="rounded-xl bg-sky-500/10 border border-sky-500/30 p-3.5 sm:p-4 space-y-2.5">
        <div class="text-sm font-semibold text-sky-200">${typeof t === 'function' ? t('bl.backfillTitle') : 'Frühere Bewegungen nachtragen'}</div>
        <p class="text-xs text-slate-400">${typeof t === 'function' ? t('bl.backfillDesc', { count: plan.drafts.length, open: plan.openingCount ? t('bl.backfillOpen', { count: plan.openingCount }) : '' }) : `${plan.drafts.length} Belege aus bisherigen Einkäufen, Verbrauchsbuchungen, Inventuren und Verderb${plan.openingCount ? ` plus ${plan.openingCount} Anfangsbestand-Belege` : ''} können nachträglich erzeugt werden. Der Bestand ändert sich dabei nicht.`}</p>
        <button type="button" onclick="invDocMigrateAsk()" class="w-full sm:w-auto min-h-[42px] px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-zinc-950 text-xs font-semibold transition">Nachtragen …</button>
      </div>` : '';
  return `
    <div class="space-y-2.5">
      ${chipsBar}
      ${banner}
      <div class="flex flex-col md:flex-row items-stretch md:items-center gap-1.5 w-full min-w-0">
        <div class="relative flex-1 w-full md:w-auto min-w-0">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none">${uiIcon('search', 'w-4 h-4')}</span>
          <input id="invDocSearch" type="text" value="${invEsc(invDocQ)}" placeholder="${typeof t === 'function' ? t('bl.searchPh') : 'Belegnummer, Text oder Artikel suchen…'}" oninput="invDocQ = this.value; invDocLimit = 40; invDocRefresh()"
            class="w-full min-h-[38px] pl-9 pr-8 py-1.5 rounded-xl bg-card border border-border text-sm text-white placeholder:text-zinc-500 outline-none focus:border-cyan-500" />
          <button id="invDocClearBtn" type="button" onclick="invDocClear()" aria-label="Belegsuche leeren"
            class="${String(invDocQ || '').trim() ? '' : 'hidden '}absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs flex items-center justify-center transition">✕</button>
        </div>
        <div class="flex items-center gap-1.5 shrink-0 min-w-0 max-w-full">
          <button id="invDocRevToggle" type="button" onclick="invDocToggleReversals()" aria-pressed="${invDocHideReversals}" title="${typeof t === 'function' ? t('bl.hideRevTitle') : 'Stornierte Belege und Stornobelege aus- oder einblenden'}"
            class="flex-1 md:flex-none shrink-0 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition ${invDocHideReversals ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300' : 'bg-card border-border text-zinc-400 hover:text-white'}">${uiIcon('ban', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('bl.hideRevLabel') : 'Ohne Storno'}</span></button>
          ${typeof pantryFilterPickerHtml === 'function' ? pantryFilterPickerHtml('docs') : ''}
          ${typeof pantryGroupSelectHtml === 'function' ? pantryGroupSelectHtml('docs') : ''}
          ${typeof pantryColPickerHtml === 'function' ? pantryColPickerHtml('docs') : ''}
        </div>
      </div>
      <div id="pantryFilterTags_docs">${typeof pantryActiveFilterTagsHtml === 'function' ? pantryActiveFilterTagsHtml('docs') : ''}</div>
      <div id="invDocList">${invDocRowsHtml()}</div>
    </div>`;
}

function invDocClear() {
  invDocQ = '';
  invDocLimit = 40;
  const inp = document.getElementById('invDocSearch');
  if (inp) { inp.value = ''; inp.focus(); }
  invDocRefresh();
}

function invDocSetHideReversals(hide) {
  invDocHideReversals = !!hide;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(INV_DOC_HIDE_REV_KEY, invDocHideReversals ? '1' : '0');
    }
  } catch (e) {}
  const btn = document.getElementById('invDocRevToggle');
  if (btn) {
    btn.setAttribute('aria-pressed', invDocHideReversals ? 'true' : 'false');
    btn.className = `flex-1 md:flex-none shrink-0 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition ${invDocHideReversals ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300' : 'bg-card border-border text-zinc-400 hover:text-white'}`;
  }
}

function invDocToggleReversals() {
  invDocSetHideReversals(!invDocHideReversals);
  invDocLimit = 40;
  invDocRefresh();
}

function invDocOnToggle(docId, isOpen) {
  if (!docId) return;
  if (isOpen) invDocExpandedIds.add(docId);
  else invDocExpandedIds.delete(docId);
}

// withChips = true: ganzen Tab neu zeichnen (Filter-Chips ändern ihren Zustand)
function invDocRefresh(withChips) {
  if (withChips) { render(); return; }
  const btn = document.getElementById('invDocClearBtn');
  if (btn) btn.classList.toggle('hidden', !String(invDocQ || '').trim());
  const el = document.getElementById('invDocList');
  if (el) el.innerHTML = invDocRowsHtml();
  if (typeof pantryColSyncLayout === 'function') pantryColSyncLayout('docs');
}

function invDocMatches(d) {
  if (invDocHideReversals && (d.isReversed || d.movementType === 'REVERSAL')) return false;
  if (invDocFilter === 'in' && d.movementType !== 'GR_PURCHASE' && d.movementType !== 'PRODUCTION') return false;
  if (invDocFilter === 'out' && d.movementType !== 'GI_CONSUMPTION' && d.movementType !== 'DIRECT_CONSUMPTION' && d.movementType !== 'PRODUCTION') return false;
  if (invDocFilter === 'adj' && d.movementType !== 'INV_ADJUSTMENT' && d.movementType !== 'REVERSAL') return false;
  if (typeof pantryFilterLoad === 'function' && typeof pantryFilterMatchesDoc === 'function') {
    const pf = pantryFilterLoad('docs');
    if (typeof pantryFilterActiveCount === 'function' && pantryFilterActiveCount('docs') > 0) {
      if (!pantryFilterMatchesDoc(d, pf)) return false;
    }
  }
  const q = invNormalizeText(invDocQ);
  if (!q) return true;
  return invNormalizeText(d.docId).includes(q) || String(d.docId).toLowerCase().includes(String(invDocQ).trim().toLowerCase())
    || invNormalizeText(d.referenceLabel).includes(q)
    || (d.items || []).some(l => invNormalizeText(l.foodName).includes(q));
}

// Bewertungsart eines Direktverzehr-Belegs: unbewertet (außer Haus) oder Firma zahlt; ältere 0-€-Belege werden erkannt
function invValuationBadge(d) {
  if (!d || d.movementType !== 'DIRECT_CONSUMPTION') return '';
  const items = d.items || [];
  const v = d.valuation || (items.length && items.every(l => l.free) ? 'COMPANY' : '');
  if (v === 'UNVALUED') return '<span class="px-1.5 py-0.5 rounded-md border border-zinc-600 text-[10px] text-zinc-300">unbewertet</span>';
  if (v === 'COMPANY') return `<span class="px-1.5 py-0.5 rounded-md border border-sky-500/40 text-[10px] text-sky-300">${typeof t === 'function' ? t('bl.companyPays') : 'Firma zahlt'}</span>`;
  return '';
}

function invDocLineTarget(l) {
  const foodId = String((l && l.foodId) || '');
  if (foodId && state.inventory && state.inventory[foodId]) return { kind: 'inv', key: foodId };
  const m = (l && l.materialId && typeof matById === 'function' && matById(l.materialId))
    || (foodId && Array.isArray(state.materials) && state.materials.find(x => x.invKey === foodId || x.key === foodId || (typeof matSlug === 'function' && matSlug(x.name) === foodId)))
    || null;
  if (m) {
    if (m.materialType === 'RECIPE' && m.recipeId && typeof openRecipeDetail === 'function') return { kind: 'recipe', id: m.recipeId };
    const it = typeof matInvItem === 'function' ? matInvItem(m) : null;
    if (it && it.foodId) return { kind: 'inv', key: it.foodId };
    if (typeof matEanOpen === 'function') return { kind: 'mat', id: m.id };
  }
  return null;
}

function invDocOpenLine(foodId, materialId) {
  const t = invDocLineTarget({ foodId, materialId });
  if (!t) { if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('bl.noMaster') : 'Kein Stammsatz zu diesem Artikel vorhanden.'); return; }
  if (t.kind === 'inv') invOpenItem(t.key);
  else if (t.kind === 'recipe') openRecipeDetail(t.id, 'inventory');
  else if (t.kind === 'mat') matEanOpen(t.id);
}

// Ermittelt das zugehörige Rezept (falls vorhanden) zu einem Materialbeleg:
// 1. Direkte Rezept-Referenz (z. B. Vorkochen / PRODUCTION), 2. Positionen (rec-<id> / RECIPE-Material),
// 3. Verknüpfter Daily-Log-Eintrag (Verbrauch nach Stückliste / Direktverzehr), 4. Originalbeleg bei Storno.
function invDocRecipe(d, seen = null) {
  if (!d || typeof openRecipeDetail !== 'function') return null;
  const recipes = Array.isArray(state.recipes) ? state.recipes : [];
  if (!recipes.length) return null;
  const findRec = id => (id ? recipes.find(r => r && r.id === id) || null : null);

  if (d.referenceId) {
    const direct = findRec(d.referenceId);
    if (direct) return direct;
  }

  const items = Array.isArray(d.items) ? d.items : [];
  for (let i = 0; i < items.length; i++) {
    const l = items[i];
    if (!l) continue;
    const fid = String(l.foodId || '');
    if (fid.startsWith('rec-')) {
      const r = findRec(fid.slice(4));
      if (r) return r;
    }
    const invRecId = fid && state.inventory && state.inventory[fid] && state.inventory[fid].recipeId;
    if (invRecId) {
      const r = findRec(invRecId);
      if (r) return r;
    }
    const m = l.materialId && typeof matById === 'function' ? matById(l.materialId) : null;
    if (m && m.recipeId) {
      const r = findRec(m.recipeId);
      if (r) return r;
    }
  }

  if (d.movementType === 'GI_CONSUMPTION' || d.movementType === 'DIRECT_CONSUMPTION') {
    const logs = state.logs || {};
    const findInEntries = list => {
      if (!Array.isArray(list)) return null;
      const e = list.find(x => x && x.recipeId && (x.id === d.referenceId || x.docId === d.docId || x.dcDocId === d.docId));
      return e ? findRec(e.recipeId) : null;
    };
    const day = d.postingDate && logs[d.postingDate];
    const fromDay = findInEntries(day && day.entries);
    if (fromDay) return fromDay;
    if (d.referenceId || d.docId) {
      const dates = Object.keys(logs);
      for (let i = 0; i < dates.length; i++) {
        if (dates[i] === d.postingDate) continue;
        const r = findInEntries(logs[dates[i]] && logs[dates[i]].entries);
        if (r) return r;
      }
    }
  }

  if (d.movementType === 'REVERSAL' && d.reversedDocId) {
    const visited = seen || new Set();
    if (!visited.has(d.docId)) {
      visited.add(d.docId);
      const orig = invDocFind(d.reversedDocId);
      if (orig) return invDocRecipe(orig, visited);
    }
  }

  return null;
}

function invDocIsCompany(d) {
  if (!d) return false;
  if (d.valuation === 'COMPANY') return true;
  if (d.valuation === 'UNVALUED') return false;
  const items = d.items || [];
  return d.movementType === 'DIRECT_CONSUMPTION' && items.length > 0 && items.every(l => l.free);
}

function invDocLineIsUnvalued(d, l) {
  if (!l || invDocIsCompany(d)) return false;
  return Math.abs(Number(l.totalValue) || 0) < 0.005 && !(Number(l.unitPricePer100g) > 0);
}

function invDocCanRebook(d) {
  if (!d || d.isReversed || d.movementType !== 'GI_CONSUMPTION' || d.opening) return false;
  if (d.rebookedByDocId) {
    const rep = invDocFind(d.rebookedByDocId);
    if (rep && !rep.isReversed) return false;
  }
  return (d.items || []).some(l => l && (l.noStock || l.unitMismatch || invDocLineIsUnvalued(d, l)));
}

function invDocLineBadgeAndNote(d, l) {
  const isUnv = invDocLineIsUnvalued(d, l);
  const isDisc = typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(l.unit);
  const priceText = isDisc
    ? `${invEur((Number(l.unitPricePer100g) || 0) / 100)} / ${invEsc(l.unitLabel || l.unit)}`
    : `${invEur(Number(l.unitPricePer100g) || 0)} / 100 ${l.unit === 'ml' ? 'ml' : 'g'}`;
  if (l.unitMismatch) {
    const pair = `${invEsc(l.srcUnit || l.unit || '?')} → ${invEsc(l.targetUnit || '?')}`;
    return {
      highlight: true,
      badge: '<span class="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[9px] font-semibold text-amber-300 shrink-0">Einheit offen</span>',
      sub: typeof t === 'function' ? t('bl.factorMissing', { pair }) : `Faktor fehlt (${pair}) · ohne Bestandsänderung`
    };
  }
  if (l.noStock) {
    const reasonLabel = l.noStockReason === 'ZERO_STOCK'
      ? (typeof t === 'function' ? t('bl.noStockNoChg') : 'kein Bestand · ohne Bestandsänderung')
      : (l.noStockReason === 'NO_MATCH'
        ? (typeof t === 'function' ? t('bl.notInStockNoChg') : 'nicht im Lager · ohne Bestandsänderung')
        : (typeof t === 'function' ? t('bl.noChg') : 'ohne Bestandsänderung'));
    return {
      highlight: isUnv,
      badge: isUnv ? '<span class="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-[9px] font-semibold text-cyan-300 shrink-0">unbewertet</span>' : '',
      sub: `${priceText} · ${reasonLabel}`
    };
  }
  if (isUnv) {
    return {
      highlight: true,
      badge: `<span class="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-[9px] font-semibold text-amber-300 shrink-0">${typeof t === 'function' ? t('bl.noValBadge') : 'ohne Wertbuchung'}</span>`,
      sub: `${priceText} · Bestand danach ${invFmtGrams(l.stockAfterGrams, l.unit)}`
    };
  }
  return {
    highlight: false,
    badge: '',
    sub: `${priceText} · Bestand danach ${invFmtGrams(l.stockAfterGrams, l.unit)}`
  };
}

function invDocRowsHtml() {
  const all = invDocs();
  if (!all.length) return `<p class="text-xs text-zinc-500 text-center py-6">${typeof t === 'function' ? t('bl.emptyAll') : 'Noch keine Materialbelege. Sie entstehen automatisch bei Bon-Buchung, Verbrauch im Daily Log, Inventur und Verderb.'}</p>`;
  const list = all.filter(invDocMatches);
  if (!list.length) {
    if (invDocHideReversals) {
      invDocHideReversals = false;
      const hiddenReversals = all.filter(invDocMatches).length;
      invDocHideReversals = true;
      if (hiddenReversals > 0) {
        return `<div class="text-xs text-zinc-500 text-center py-6 space-y-2">
          <p>${typeof t === 'function' ? t('bl.emptyHiddenRev', { count: hiddenReversals }) : `Keine sichtbaren Belege (${hiddenReversals} stornierte/Stornobelege ausgeblendet).`}</p>
          <button type="button" onclick="invDocToggleReversals()" class="px-3 py-1.5 rounded-xl bg-card hover:bg-cardHover border border-border text-xs font-semibold text-cyan-300 transition">Stornierte einblenden</button>
        </div>`;
      }
    }
    return `<p class="text-xs text-zinc-500 text-center py-6">${typeof t === 'function' ? t('bl.emptyFilter') : 'Keine Belege für diesen Filter.'}</p>`;
  }
  const shown = list.slice(0, invDocLimit);
  const renderDocRow = d => {
    const sum = invDocSum(d);
    const reversedBy = d.isReversed ? all.find(x => x.movementType === 'REVERSAL' && x.reversedDocId === d.docId) : null;
    const canReassign = !d.isReversed && d.movementType !== 'REVERSAL' && !d.opening;
    const lines = (d.items || []).map((l, lineIdx) => {
      const target = invDocLineTarget(l);
      const info = invDocLineBadgeAndNote(d, l);
      const unvalued = info.highlight;
      const rowCls = `flex-1 min-w-0 text-left grid grid-cols-[1fr_auto] gap-x-2 py-1.5 px-1.5 rounded-lg text-[11px] ${unvalued ? 'bg-cyan-500/10 border-l-2 border-l-amber-400 ' : ''}${target ? 'hover:bg-zinc-800/60 transition cursor-pointer' : ''}`;
      const inner = `
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="${unvalued ? 'text-cyan-100 font-medium' : 'text-zinc-200'} truncate">${l.line}. ${invEsc(l.foodName)}</span>
            ${info.badge}
          </div>
          <div class="text-[10px] ${unvalued ? 'text-cyan-300/80' : 'text-zinc-500'}">${info.sub}</div>
        </div>
        <div class="text-right">
          <div class="text-zinc-200 font-semibold">${Number(l.quantityGrams) ? (l.noStock && d.movementType !== 'DIRECT_CONSUMPTION' ? invFmtGrams(Math.abs(l.quantityGrams), l.unit) : invSignedGrams(l.quantityGrams, l.unit)) : '–'}</div>
          <div class="text-[10px] ${unvalued ? 'text-cyan-300 font-semibold' : 'text-zinc-500'}">${invSignedEur(l.totalValue)}</div>
        </div>`;
      const mainEl = target
        ? `<button type="button" onclick="invDocOpenLine('${invEsc(l.foodId || '')}','${invEsc(l.materialId || '')}')" class="${rowCls}">${inner}</button>`
        : `<div class="${rowCls}">${inner}</div>`;
      const reassignBtn = canReassign
        ? `<button type="button" onclick="invDocReassignOpen('${invEsc(d.docId)}', ${lineIdx})" title="${typeof t === 'function' ? t('bl.reassignTitle') : 'Position auf anderen Artikelstamm umbuchen'}" class="shrink-0 px-2 py-1 rounded-lg bg-zinc-800/80 hover:bg-sky-500/20 border border-zinc-700 hover:border-sky-500/40 text-[10px] font-semibold text-sky-300 transition">⇄</button>`
        : '';
      return `<div class="flex items-center gap-1.5 border-t border-zinc-800 -mx-1.5 px-1.5">${mainEl}${reassignBtn}</div>`;
    }).join('');
    const link = (id, text) => `<button type="button" onclick="invDocGoto('${invEsc(id)}')" class="text-sky-300 underline">${invEsc(text)}</button>`;
    const notes = [
      d.usage === 'DIRECT_CONSUMPTION' && (d.items || []).some(l => l.noStock) ? (typeof t === 'function' ? t('bl.directNoStockNote') : 'Positionen „ohne Bestandsänderung“ stammen aus Zutaten ohne Lagerbestand oder offener Einheitenumrechnung') : '',
      d.replacesDocId ? `Neubewertung zu ${link(d.replacesDocId, d.replacesDocId)}` : '',
      d.rebookedByDocId ? `Ersetzt durch ${link(d.rebookedByDocId, d.rebookedByDocId)}` : '',
      d.movementType === 'REVERSAL' && d.reversedDocId ? `Storno zu ${link(d.reversedDocId, d.reversedDocId)}` : '',
      d.isReversed ? `Storniert${reversedBy ? ' durch ' + link(reversedBy.docId, reversedBy.docId) : ''}` : ''
    ].filter(Boolean).join(' · ');
    const rec = invDocRecipe(d);
    const canReverse = !d.isReversed && d.movementType !== 'REVERSAL' && !d.opening;
    const canRebook = invDocCanRebook(d);
    const recBtn = rec
      ? `<button type="button" onclick="event.preventDefault(); event.stopPropagation(); openRecipeDetail('${invEsc(rec.id)}','inventory')" title="${typeof t === 'function' ? t('bl.openRecipeTitle', { name: invEsc(rec.name) }) : `Rezeptstammsatz öffnen: ${invEsc(rec.name)}`}" class="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-[10px] font-semibold text-cyan-300 transition"><span>${typeof t === 'function' ? t('bl.recipeBadge') : 'Rezept'}</span>${uiIcon('external', 'w-3 h-3')}</button>`
      : '';
    const linkedPur = d.referenceId && Array.isArray(state.purchases)
      ? state.purchases.find(p => p && (p.id === d.referenceId || (Array.isArray(p.materialDocIds) && p.materialDocIds.includes(d.docId))))
      : null;
    const dmsRef = d.dmsRef || (linkedPur && linkedPur.dmsRef) || null;
    const dmsQueued = !dmsRef && ((typeof dmsIsQueuedForDoc === 'function' && dmsIsQueuedForDoc(d.docId)) || (linkedPur && typeof dmsIsQueuedForPurchase === 'function' && dmsIsQueuedForPurchase(linkedPur.id)));
    const dmsBtn = dmsRef && typeof dmsOpenPreview === 'function'
      ? `<button type="button" onclick="invDocOpenDms('${invEsc(d.docId)}')" class="px-2 py-0.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-[11px] font-semibold text-sky-300 inline-flex items-center gap-1">${uiIcon('file', 'w-3 h-3')}<span>${typeof t === 'function' ? t('bl.openDms') : 'Originalbeleg öffnen'}</span></button>`
      : (dmsQueued
        ? `<button type="button" onclick="if(typeof dmsFlushQueue==='function') dmsFlushQueue()" class="px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-[11px] text-cyan-300 inline-flex items-center gap-1">${uiIcon('hourglass', 'w-3 h-3')}<span>DMS-Upload ausstehend</span></button>`
        : (d.movementType !== 'REVERSAL' && !d.opening && typeof dmsPickAndAttach === 'function'
          ? `<button type="button" onclick="dmsPickAndAttach({ purchaseId: '${invEsc(linkedPur ? linkedPur.id : '')}', docIds: ['${invEsc(d.docId)}'], dateStr: '${invEsc(d.postingDate || '')}' })" class="px-2 py-0.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] text-zinc-300 inline-flex items-center gap-1">${uiIcon('paperclip', 'w-3 h-3')}<span>${typeof t === 'function' ? t('bl.attachDms') : 'Beleg anhängen'}</span></button>`
          : ''));
    const itemCount = (d.items || []).length;
    const isAutoOpen = invDocAutoOpenId && invDocAutoOpenId === d.docId;
    if (isAutoOpen) invDocExpandedIds.add(d.docId);
    const isExpanded = isAutoOpen || invDocExpandedIds.has(d.docId);
    const metaBadges = [
      `<span class="text-[10px] font-mono text-zinc-400">${invEsc(d.docId)}</span>`,
      invUsageBadge(d),
      d.migrated ? '<span class="text-[10px] text-zinc-500">nachgetragen</span>' : '',
      invValuationBadge(d),
      typeof co2RenderDocBadge === 'function' ? co2RenderDocBadge(d) : '',
      dmsRef ? `<span class="px-1.5 py-0.5 rounded-md border border-sky-500/35 bg-sky-500/10 text-[10px] text-sky-300 inline-flex items-center gap-1">${uiIcon('file', 'w-3 h-3')}<span>${typeof t === 'function' ? t('bl.docBadge') : 'Beleg'}</span></span>` : '',
      recBtn
    ].filter(Boolean).join('');
    const docColRow = { d, sum, itemCount };
    const docDesktopRowHtml = typeof pantryColDesktopRowHtml === 'function'
      ? pantryColDesktopRowHtml('docs', docColRow)
      : `
          <div class="hidden lg:grid grid-cols-[110px_135px_minmax(0,1fr)_80px_120px_28px] gap-4 items-center px-4 py-3 hover:bg-white/[0.04] transition-colors">
            <div class="text-sm tabular-nums text-slate-400">${invDocFmtDate(d.postingDate)}</div>
            <div class="min-w-0 flex items-center">${invDocBadge(d.movementType)}</div>
            <div class="min-w-0 text-sm font-medium truncate ${d.isReversed ? 'line-through text-zinc-400' : 'text-white'}" title="${invEsc(d.referenceLabel || '–')}">${invEsc(d.referenceLabel || '–')}</div>
            <div class="text-right text-sm tabular-nums text-slate-400">${itemCount}</div>
            <div class="text-right text-sm font-semibold tabular-nums text-cyan-300">${invSignedEur(sum)}</div>
            <div class="flex justify-end text-slate-500 transition-transform duration-150 group-open:rotate-90">${uiIcon('chevron', 'w-4 h-4')}</div>
          </div>`;
    const docExtraMobileHtml = typeof pantryColExtraMobileHtml === 'function' ? pantryColExtraMobileHtml('docs', docColRow) : '';
    return `
      <details ontoggle="invDocOnToggle('${invEsc(d.docId)}', this.open)" class="group rounded-xl lg:rounded-none bg-zinc-900/90 lg:bg-transparent border border-border lg:border-0 lg:border-b lg:border-white/[0.06] overflow-hidden ${d.isReversed ? 'opacity-60' : ''}"${isExpanded ? ' open' : ''}>
        <summary class="cursor-pointer list-none [&::-webkit-details-marker]:hidden select-none">
          <!-- Mobile Card-View (< lg) -->
          <div class="block lg:hidden p-3.5 sm:p-4 space-y-2.5 hover:bg-white/[0.03] transition-colors">
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0 flex items-center gap-1.5 flex-wrap">
                ${invDocBadge(d.movementType)}
                ${d.isReversed ? '<span class="text-[11px] text-rose-400/90">storniert</span>' : ''}
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <span class="text-sm font-semibold tabular-nums text-cyan-300">${invSignedEur(sum)}</span>
                <span class="text-slate-500 transition-transform duration-150 group-open:rotate-90">${uiIcon('chevron', 'w-4 h-4')}</span>
              </div>
            </div>
            <div class="text-[15px] font-semibold leading-snug break-words line-clamp-2 ${d.isReversed ? 'line-through text-zinc-400' : 'text-white'}">${invEsc(d.referenceLabel || '–')}</div>
            <div class="text-xs text-slate-400 tabular-nums">${invDocFmtDate(d.postingDate)} · ${itemCount} Pos.</div>
            ${docExtraMobileHtml}
          </div>
          <!-- Desktop Data-Table Row (>= lg) -->
          ${docDesktopRowHtml}
        </summary>
        <div class="px-3.5 sm:px-4 pb-3 pt-2.5 border-t border-white/[0.06] space-y-2">
          <div class="flex items-center gap-1.5 flex-wrap">${metaBadges}</div>
          <div>${lines}</div>
          ${typeof co2RenderDocSection === 'function' ? co2RenderDocSection(d) : ''}
          ${notes ? `<div class="text-[11px] text-zinc-500">${notes}</div>` : ''}
          <div class="pt-0.5 flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-2 flex-wrap">${dmsBtn}</div>
            <div class="flex items-center gap-3 flex-wrap">
              ${canRebook ? `<button type="button" onclick="invDocRebookOpen('${invEsc(d.docId)}')" class="text-xs font-semibold text-amber-300 hover:text-amber-200">Neu bewerten</button>` : ''}
              ${canReverse ? `<button type="button" onclick="invDocReverseAsk('${invEsc(d.docId)}')" class="text-xs text-rose-400 hover:text-rose-300">${typeof t === 'function' ? t('bl.reverseBtn') : 'Beleg stornieren'}</button>` : ''}
            </div>
          </div>
        </div>
      </details>`;
  };
  const grpBy = typeof pantryGroupLoad === 'function' ? pantryGroupLoad('docs') : 'none';
  let rows = '';
  if (grpBy !== 'none' && typeof PANTRY_GROUP_DEFS !== 'undefined' && typeof pantryGroupHeaderHtml === 'function') {
    const gDef = (PANTRY_GROUP_DEFS.docs || []).find(g => g.key === grpBy);
    if (gDef && typeof gDef.get === 'function') {
      const buckets = new Map();
      shown.forEach(d => {
        const k = gDef.get(d);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(d);
      });
      const sortedKeys = Array.from(buckets.keys()).sort((a, b) => {
        if (a === '__EMPTY__') return 1;
        if (b === '__EMPTY__') return -1;
        if (grpBy === 'posting_date' || grpBy === 'month') return String(b).localeCompare(String(a));
        return String(a).localeCompare(String(b), 'de');
      });
      const collapsed = (typeof _pantryCollapsedGroups !== 'undefined' && _pantryCollapsedGroups.docs) ? _pantryCollapsedGroups.docs : new Set();
      rows = sortedKeys.map(k => {
        const gList = buckets.get(k);
        const subtotal = gList.reduce((acc, doc) => acc + (Number(invDocSum(doc)) || 0), 0);
        const lbl = typeof _pantryDimLabel === 'function' ? _pantryDimLabel(k, gDef.type) : k;
        const isCol = collapsed.has(k);
        const head = pantryGroupHeaderHtml('docs', k, lbl, gList.length, invSignedEur(subtotal), isCol);
        return `<div>${head}${isCol ? '' : gList.map(renderDocRow).join('')}</div>`;
      }).join('');
    } else {
      rows = shown.map(renderDocRow).join('');
    }
  } else {
    rows = shown.map(renderDocRow).join('');
  }
  invDocAutoOpenId = null;
  const more = list.length > shown.length
    ? `<button type="button" onclick="invDocLimit += 40; invDocRefresh()" class="w-full min-h-[42px] py-2.5 rounded-xl bg-card hover:bg-cardHover border border-border text-xs font-semibold text-sky-300 transition lg:rounded-t-none lg:border-x-0 lg:border-b-0">${typeof t === 'function' ? t('bl.showMore', { next: Math.min(40, list.length - shown.length), left: list.length - shown.length }) : `Weitere ${Math.min(40, list.length - shown.length)} anzeigen (${list.length - shown.length} übrig)`}</button>` : '';
  if (typeof requestAnimationFrame === 'function' && typeof pantryColSyncLayout === 'function') {
    requestAnimationFrame(() => pantryColSyncLayout('docs'));
  }
  return `
    <div class="w-full lg:rounded-xl lg:bg-zinc-900/60 lg:border lg:border-border lg:overflow-x-auto">
      <div id="pantryTable_docs" class="pantry-col-table lg:min-w-full lg:w-max">
        ${typeof pantryColHeaderHtml === 'function' ? pantryColHeaderHtml('docs') : `
        <div class="hidden lg:grid grid-cols-[110px_135px_minmax(0,1fr)_80px_120px_28px] gap-4 items-center text-xs uppercase tracking-wider text-slate-400 border-b border-white/10 py-2.5 px-4 bg-white/[0.02]">
          <div>Datum</div>
          <div>Belegart</div>
          <div>Belegtext / Material</div>
          <div class="text-right">Pos.</div>
          <div class="text-right">Betrag</div>
          <div></div>
        </div>`}
        <div class="space-y-2.5 lg:space-y-0">${rows}${more}</div>
      </div>
    </div>`;
}

function invDocOpenDms(docId) {
  const d = invDocFind(docId);
  if (!d || typeof dmsOpenPreview !== 'function') return;
  const linkedPur = d.referenceId && Array.isArray(state.purchases)
    ? state.purchases.find(p => p && (p.id === d.referenceId || (Array.isArray(p.materialDocIds) && p.materialDocIds.includes(d.docId))))
    : null;
  const ref = d.dmsRef || (linkedPur && linkedPur.dmsRef) || null;
  if (ref) dmsOpenPreview(ref, d.referenceLabel || d.docId);
}

function invDocReverseAsk(docId) {
  const d = invDocFind(docId);
  if (!d || d.isReversed || d.movementType === 'REVERSAL') return;
  showConfirmDialog({
    title: typeof t === 'function' ? t('bl.revAskTitle') : 'Beleg stornieren?',
    message: `${d.docId} · ${d.referenceLabel || ''}`,
    detail: typeof t === 'function' ? t('bl.revAskDetail') : 'Es wird ein Stornobeleg mit den exakt umgekehrten Mengen und Werten gebucht. Der Originalbeleg bleibt erhalten.',
    confirmLabel: 'Stornieren',
    danger: true,
    onConfirm: () => {
      const res = invReverseDocument(docId);
      render();
      showToast(res && res.ok ? `↺ ${docId} storniert${res.warnings.length ? ' · ' + res.warnings[0] : ''}` : `Storno fehlgeschlagen: ${res && res.errors[0] || 'unbekannt'}`);
    }
  });
}

// Dry-Run-Plan für eine sichere, idempotente Neubewertung per Storno + Neubuchung (ohne destruktives Löschen)
function invDocRebookPlan(docId) {
  const orig = invDocFind(docId);
  if (!orig) return { ok: false, error: typeof t === 'function' ? t('bl.docNotFound') : 'Beleg nicht gefunden.' };
  if (orig.isReversed) return { ok: false, error: typeof t === 'function' ? t('bl.alreadyRev') : 'Beleg ist bereits storniert.' };
  if (orig.movementType !== 'GI_CONSUMPTION') return { ok: false, error: typeof t === 'function' ? t('bl.onlyGiRebook') : 'Nur WA-Verbrauchsbelege können neu bewertet werden.' };
  if (orig.rebookedByDocId) {
    const rep = invDocFind(orig.rebookedByDocId);
    if (rep && !rep.isReversed) return { ok: false, error: typeof t === 'function' ? t('bl.alreadyReplaced', { id: rep.docId }) : `Beleg wurde bereits durch ${rep.docId} ersetzt.` };
  }
  // Simulierter Bestand nach Storno des Originalbelegs
  const sim = {};
  const ensureSim = (it) => {
    if (!it || !it.foodId) return null;
    if (!sim[it.foodId]) {
      sim[it.foodId] = {
        currentGrams: Math.max(0, Number(it.currentGrams) || 0),
        totalValue: Math.max(0, Number(it.totalValue) || 0),
        avgPricePer100g: Number(it.avgPricePer100g) || 0,
        unit: it.unit || 'g',
        unitLabel: it.unitLabel || '',
        name: it.name || it.foodId
      };
    }
    return sim[it.foodId];
  };
  (orig.items || []).forEach(l => {
    if (!l || l.noStock || !l.foodId || !state.inventory[l.foodId]) return;
    const s = ensureSim(state.inventory[l.foodId]);
    s.currentGrams = invRound(s.currentGrams - (Number(l.quantityGrams) || 0), invIsDiscreteUnit(s.unit) ? 4 : 1);
    s.totalValue = invRound(Math.max(0, s.totalValue - (Number(l.totalValue) || 0)), 4);
    if (s.currentGrams > 0) s.avgPricePer100g = invRound((s.totalValue / s.currentGrams) * 100, 4);
  });

  const rows = [];
  const nextItems = [];
  let changed = 0;

  (orig.items || []).forEach(l => {
    if (!l) return;
    const qty = Math.abs(Number(l.quantityGrams) || 0);
    const srcUnit = l.unit || 'g';
    const mat = l.materialId && typeof matById === 'function' ? matById(l.materialId) : null;
    let it = (l.foodId && state.inventory[l.foodId])
      || (mat && typeof matInvItem === 'function' ? matInvItem(mat) : null)
      || (typeof invFindMatch === 'function' ? invFindMatch(l.foodName) : null);
    if (it && it.nonFood && !(Number(it.currentGrams) > 0) && l.noStock) {
      // Hilfsstoff ohne Bestand bleibt unverändert als ungebucht
    } else if ((!it || !(Number(ensureSim(it).currentGrams) > 0)) && mat && typeof matFindSubstituteInvItem === 'function') {
      const sub = matFindSubstituteInvItem(mat.id);
      if (sub) it = sub;
    }

    if (!l.noStock && it) {
      const s = ensureSim(it);
      const isDisc = invIsDiscreteUnit(s.unit);
      const eps = isDisc ? 0.0005 : 0.05;
      const dec = isDisc ? 4 : 1;
      const avail = Math.max(0, s.currentGrams);
      const deduct = Math.min(qty, avail);
      const val = deduct >= avail - eps ? invRound(s.totalValue, 4) : invRound((deduct / 100) * s.avgPricePer100g, 4);
      s.currentGrams = invRound(Math.max(0, s.currentGrams - deduct), dec);
      s.totalValue = invRound(Math.max(0, s.totalValue - val), 4);
      nextItems.push({ foodId: it.foodId, foodName: it.name, unit: s.unit, quantityGrams: -deduct, ...(s.unitLabel ? { unitLabel: s.unitLabel } : {}) });
      const valDiff = Math.abs(val - Math.abs(Number(l.totalValue) || 0));
      if (valDiff > 0.005) changed++;
      rows.push({ line: l.line, name: l.foodName, status: 'keep', detail: `${invFmtGrams(deduct, s.unit)} · ${invEur(val)}`, stockAfter: invFmtGrams(s.currentGrams, s.unit), improved: valDiff > 0.005 });
      return;
    }

    // noStock-Position: prüfen, ob inzwischen Match + Einheiten-Mapping + Bestand vorhanden sind
    if (!it) {
      nextItems.push({ ...l, quantityGrams: Math.abs(Number(l.quantityGrams) || 0), totalValue: 0, free: true, noStock: true, noStockReason: 'NO_MATCH' });
      rows.push({ line: l.line, name: l.foodName, status: 'unmatched', detail: typeof t === 'function' ? t('bl.unmatchedDetail', { qty: invFmtGrams(qty, srcUnit) }) : `Kein Lagerartikel gefunden (${invFmtGrams(qty, srcUnit)})`, stockAfter: '–', improved: false });
      return;
    }
    const s = ensureSim(it);
    if (!(s.currentGrams > 0)) {
      nextItems.push({ ...l, foodId: it.foodId, foodName: it.name, quantityGrams: Math.abs(Number(l.quantityGrams) || 0), totalValue: 0, free: true, noStock: true, noStockReason: 'ZERO_STOCK' });
      rows.push({ line: l.line, name: it.name, status: 'zero', detail: typeof t === 'function' ? t('bl.zeroDetail', { unit: s.unit }) : `Kein Bestand (0 ${s.unit})`, stockAfter: invFmtGrams(0, s.unit), improved: false });
      return;
    }
    const us = typeof matUnitSize === 'function' ? matUnitSize(mat, it, srcUnit) : (Number(it.unit_weight_g || it.unit_volume_ml || it.unitSize) || 0);
    const conv = typeof matConvertQty === 'function' ? matConvertQty(qty, srcUnit, s.unit, us) : qty;
    if (conv === null || !(conv > 0)) {
      nextItems.push({ ...l, foodId: it.foodId, foodName: it.name, quantityGrams: qty, totalValue: 0, free: true, noStock: true, unitMismatch: true, srcUnit, targetUnit: s.unit, noStockReason: 'UNIT_MISMATCH' });
      rows.push({ line: l.line, name: it.name, status: 'mismatch', detail: `Umrechnung fehlt (${srcUnit} → ${s.unit})`, stockAfter: invFmtGrams(s.currentGrams, s.unit), improved: false });
      return;
    }
    const isDisc = invIsDiscreteUnit(s.unit);
    const eps = isDisc ? 0.0005 : 0.05;
    const dec = isDisc ? 4 : 1;
    const avail = Math.max(0, s.currentGrams);
    const deduct = Math.min(conv, avail);
    const val = deduct >= avail - eps ? invRound(s.totalValue, 4) : invRound((deduct / 100) * s.avgPricePer100g, 4);
    s.currentGrams = invRound(Math.max(0, s.currentGrams - deduct), dec);
    s.totalValue = invRound(Math.max(0, s.totalValue - val), 4);
    changed++;
    nextItems.push({ foodId: it.foodId, foodName: it.name, unit: s.unit, quantityGrams: -deduct, ...(s.unitLabel ? { unitLabel: s.unitLabel } : {}) });
    const oldVal = invEur(Math.abs(Number(l.totalValue) || 0));
    const unitNote = srcUnit !== s.unit ? `${invFmtGrams(qty, srcUnit)} → ${invFmtGrams(deduct, s.unit)}` : invFmtGrams(deduct, s.unit);
    rows.push({
      line: l.line,
      name: it.name,
      status: 'upgrade',
      detail: `${unitNote} · ${oldVal} → ${invEur(val)} (MAP)`,
      stockAfter: invFmtGrams(s.currentGrams, s.unit),
      improved: true
    });
  });

  return { ok: true, orig, rows, nextItems, changed };
}

function invDocRebookOpen(docId) {
  const plan = invDocRebookPlan(docId);
  if (!plan.ok) { showToast(plan.error || (typeof t === 'function' ? t('bl.rebookImpossible') : 'Neubewertung nicht möglich.')); return; }
  const badge = (st) => {
    if (st === 'upgrade') return '<span class="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-[9px] font-semibold text-emerald-300 shrink-0">Neu bewertet</span>';
    if (st === 'zero') return `<span class="px-1.5 py-0.5 rounded bg-zinc-700/60 border border-zinc-600 text-[9px] font-semibold text-zinc-300 shrink-0">${typeof t === 'function' ? t('bl.stZero') : 'Kein Bestand'}</span>`;
    if (st === 'unmatched') return `<span class="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/35 text-[9px] font-semibold text-rose-300 shrink-0">${typeof t === 'function' ? t('bl.stUnmatched') : 'Kein Treffer'}</span>`;
    if (st === 'mismatch') return '<span class="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[9px] font-semibold text-amber-300 shrink-0">Einheit offen</span>';
    return `<span class="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[9px] text-zinc-400 shrink-0">${typeof t === 'function' ? t('bl.stUnchanged') : 'Unverändert'}</span>`;
  };
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${typeof t === 'function' ? t('bl.rebookTitle') : 'Dry-Run: Beleg neu bewerten'}</h3>
          <p class="text-[11px] text-zinc-400">${invEsc(plan.orig.docId)} · ${invEsc(plan.orig.referenceLabel || '')}</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('bl.rebookDesc') : 'Der Originalbeleg wird <b>nicht gelöscht</b>: Bei Bestätigung wird ein Gegenbeleg (Storno) gebucht und anschließend ein neuer WA-Beleg mit korrigiertem Einheiten-Mapping und aktuellem MAP erzeugt.'}</p>
      <div class="space-y-1.5 max-h-[45vh] overflow-y-auto pr-0.5">
        ${plan.rows.map(r => `
          <div class="rounded-xl border ${r.improved ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-zinc-900 border-border'} px-2.5 py-2 text-[11px]">
            <div class="flex items-center justify-between gap-2">
              <span class="font-semibold text-zinc-100 truncate">${r.line}. ${invEsc(r.name)}</span>
              ${badge(r.status)}
            </div>
            <div class="text-[10px] ${r.improved ? 'text-emerald-200/90' : 'text-zinc-400'} mt-0.5">${invEsc(r.detail)}${r.stockAfter !== '–' ? ` · Bestand danach ${invEsc(r.stockAfter)}` : ''}</div>
          </div>`).join('')}
      </div>
      <div class="flex items-center justify-end gap-2 pt-1">
        <button type="button" onclick="closeModal()" class="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-xs text-zinc-300">${typeof t === 'function' ? t('bl.cancel') : 'Abbrechen'}</button>
        ${plan.changed > 0
          ? `<button type="button" onclick="invDocRebookApply('${invEsc(docId)}')" class="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-semibold text-zinc-950">${typeof t === 'function' ? t('bl.rebookRunBtn', { n: plan.changed }) : `Storno &amp; Neubuchung ausführen (${plan.changed})`}</button>`
          : `<span class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('bl.rebookNone') : 'Keine nachbuchbaren Änderungen gefunden.'}</span>`}
      </div>
    </div>
  `);
}

function invDocRebookApply(docId) {
  const plan = invDocRebookPlan(docId);
  if (!plan.ok) { showToast(plan.error || (typeof t === 'function' ? t('bl.rebookImpossible') : 'Neubewertung nicht möglich.')); return; }
  if (!(plan.changed > 0)) { showToast(typeof t === 'function' ? t('bl.rebookNone') : 'Keine nachbuchbaren Änderungen gefunden.'); return; }
  const orig = plan.orig;
  const rev = invReverseDocument(orig.docId, { save: false, label: `Storno (Neubewertung) ${orig.docId}: ${orig.referenceLabel || ''}` });
  if (!rev || !rev.ok) {
    showToast(`Storno fehlgeschlagen: ${(rev && rev.errors && rev.errors[0]) || 'unbekannt'}`);
    return;
  }
  const newBookings = [];
  const postRes = postMaterialDocument({
    movementType: 'GI_CONSUMPTION',
    postingDate: orig.postingDate || getTodayStr(),
    referenceId: orig.referenceId || null,
    referenceLabel: orig.referenceLabel || `WA Verbrauch (neu bewertet zu ${orig.docId})`,
    usage: orig.usage || 'DIRECT_CONSUMPTION',
    items: plan.nextItems,
    save: false,
    onLine: (src, line) => {
      if (!src || src.noStock || !line) return;
      const isDisc = invIsDiscreteUnit(line.unit);
      const dec = isDisc ? 4 : 1;
      newBookings.push({ k: line.foodId, g: invRound(-line.quantityGrams, dec), v: invRound(Math.abs(line.totalValue), 4), sv: -line.totalValue });
    }
  });
  if (!postRes || !postRes.ok || !postRes.doc) {
    showToast(`Neubuchung fehlgeschlagen: ${(postRes && postRes.errors && postRes.errors[0]) || 'unbekannt'}`);
    saveState();
    render();
    return;
  }
  const newDoc = postRes.doc;
  newDoc.replacesDocId = orig.docId;
  orig.rebookedByDocId = newDoc.docId;
  if (orig.referenceId) {
    Object.keys(state.logs || {}).forEach(dk => {
      ((state.logs[dk] && state.logs[dk].entries) || []).forEach(e => {
        if (e && e.id === orig.referenceId) {
          e.docId = newDoc.docId;
          if (newBookings.length) e.inv = newBookings;
        }
      });
    });
  }
  if (typeof matSyncStock === 'function') matSyncStock();
  saveState();
  closeModal();
  invDocAutoOpenId = newDoc.docId;
  invDocQ = newDoc.docId;
  render();
  showToast(`✓ ${orig.docId} storniert & als ${newDoc.docId} neu bewertet`);
}

// BUG-02: Materialbeleg-Position auf anderen bestehenden Artikelstamm umbuchen (inkl. Bestands- & GLD-Neuberechnung)
function invDocReassignCandidates(query, excludeFoodId, excludeMatId) {
  const q = typeof invNormalizeText === 'function' ? invNormalizeText(query) : String(query || '').toLowerCase();
  const seenInv = new Set();
  const out = [];
  Object.values(state.inventory || {}).forEach(it => {
    if (!it || !it.foodId || it.foodId === excludeFoodId) return;
    const mat = typeof matForInvKey === 'function' ? matForInvKey(it.foodId, it.name, it.unit) : null;
    if (mat && mat.id === excludeMatId) return;
    seenInv.add(it.foodId);
    out.push({ foodId: it.foodId, materialId: mat ? mat.id : '', name: it.name, unit: it.unit || 'g', stock: Number(it.currentGrams) || 0, ean: mat && mat.barcode || '' });
  });
  (state.materials || []).forEach(m => {
    if (!m || m.materialType !== 'RAW' || m.id === excludeMatId) return;
    if (m.invKey && seenInv.has(m.invKey)) return;
    if (m.invKey && m.invKey === excludeFoodId) return;
    out.push({ foodId: m.invKey || '', materialId: m.id, name: m.name, unit: m.baseUnit || 'g', stock: 0, ean: m.barcode || '' });
  });
  return out.filter(c => {
    if (!q) return true;
    const hay = typeof invNormalizeText === 'function' ? invNormalizeText(c.name + ' ' + c.ean) : (c.name + ' ' + c.ean).toLowerCase();
    return q.split(' ').filter(Boolean).every(t => hay.includes(t));
  }).sort((a, b) => a.name.localeCompare(b.name, 'de')).slice(0, 30);
}

function invDocReassignRenderList(docId, lineIdx) {
  const d = invDocFind(docId);
  const l = d && d.items && d.items[lineIdx];
  const box = document.getElementById('invReassignList');
  if (!box || !l) return;
  const q = document.getElementById('invReassignSearch')?.value || '';
  const list = invDocReassignCandidates(q, l.foodId, l.materialId);
  if (!list.length) {
    box.innerHTML = `<p class="text-xs text-zinc-500 text-center py-4">${typeof t === 'function' ? t('bl.reassignEmpty') : 'Kein passender Artikelstamm gefunden.'}</p>`;
    return;
  }
  box.innerHTML = list.map(c => `
    <button type="button" onclick="invDocReassignApply('${invEsc(docId)}', ${lineIdx}, '${invEsc(c.foodId)}', '${invEsc(c.materialId)}')"
      class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-left transition">
      <div class="min-w-0">
        <div class="text-xs font-semibold text-white truncate">${invEsc(c.name)}</div>
        <div class="text-[10px] text-zinc-500">${invEsc(c.unit)}${c.ean ? ' · EAN ' + invEsc(c.ean) : ''}</div>
      </div>
      <span class="text-[11px] font-semibold shrink-0 ${c.stock > 0 ? 'text-cyan-300' : 'text-zinc-500'}">${c.stock > 0 ? invFmtGrams(c.stock, c.unit) : (typeof t === 'function' ? t('bl.noStockShort') : 'kein Bestand')}</span>
    </button>`).join('');
}

function invDocReassignOpen(docId, lineIdx) {
  const d = invDocFind(docId);
  const l = d && d.items && d.items[lineIdx];
  if (!d || !l || d.isReversed || d.movementType === 'REVERSAL' || d.opening) return;
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Position umbuchen</h3>
          <p class="text-[11px] text-zinc-400">${invEsc(d.docId)} · ${invEsc(l.foodName)} (${invSignedGrams(l.quantityGrams, l.unit)}, ${invSignedEur(l.totalValue)})</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('bl.reassignDesc') : 'Wähle den Ziel-Artikelstamm. Bestand und gleitender Durchschnittspreis (GLD) beider Artikel werden neu berechnet.'}</p>
      <input id="invReassignSearch" type="text" placeholder="${typeof t === 'function' ? t('bl.reassignSearchPh') : 'Ziel-Artikel suchen …'}" oninput="invDocReassignRenderList('${invEsc(docId)}', ${lineIdx})"
        class="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-border text-sm text-white focus:outline-none focus:border-cyan-500" />
      <div id="invReassignList" class="space-y-1.5 max-h-[45vh] overflow-y-auto pr-0.5"></div>
    </div>
  `);
  invDocReassignRenderList(docId, lineIdx);
  setTimeout(() => document.getElementById('invReassignSearch')?.focus(), 30);
}

function invDocReassignApply(docId, lineIdx, targetFoodId, targetMaterialId) {
  const d = invDocFind(docId);
  const l = d && d.items && d.items[lineIdx];
  if (!d || !l || d.isReversed || d.movementType === 'REVERSAL' || d.opening) return;
  invEnsureState();
  const mat = targetMaterialId && typeof matById === 'function' ? matById(targetMaterialId) : null;
  let toIt = targetFoodId && state.inventory[targetFoodId] ? state.inventory[targetFoodId] : null;
  if (!toIt && mat && typeof invEnsureDirectItem === 'function') {
    toIt = invEnsureDirectItem(mat.name, mat.baseUnit || l.unit || 'g', mat.invKey || (typeof invSlug === 'function' ? invSlug(mat.name) : ''));
    if (toIt && !mat.invKey) { mat.invKey = toIt.foodId; mat.updatedAt = new Date().toISOString(); }
  }
  if (!toIt) { showToast(typeof t === 'function' ? t('bl.targetNotFound') : 'Ziel-Artikel nicht gefunden.'); return; }
  const oldFoodId = l.foodId;
  if (oldFoodId === toIt.foodId) { closeModal(); return; }
  const fromIt = oldFoodId ? state.inventory[oldFoodId] : null;
  const nowIso = new Date().toISOString();
  const q = Number(l.quantityGrams) || 0;
  const v = Number(l.totalValue) || 0;
  if (!l.noStock) {
    if (fromIt) {
      fromIt.currentGrams = invRound(Math.max(0, (Number(fromIt.currentGrams) || 0) - q), 1);
      fromIt.totalValue = invRound(Math.max(0, (Number(fromIt.totalValue) || 0) - v), 4);
      fromIt.avgPricePer100g = fromIt.currentGrams > 0 ? invRound((fromIt.totalValue / fromIt.currentGrams) * 100, 4) : 0;
      fromIt.lastUpdated = nowIso;
    }
    toIt.currentGrams = invRound(Math.max(0, (Number(toIt.currentGrams) || 0) + q), 1);
    toIt.totalValue = invRound(Math.max(0, (Number(toIt.totalValue) || 0) + v), 4);
    toIt.avgPricePer100g = toIt.currentGrams > 0 ? invRound((toIt.totalValue / toIt.currentGrams) * 100, 4) : 0;
    toIt.lastUpdated = nowIso;
    l.stockAfterGrams = toIt.currentGrams;
  }
  const resolvedMat = mat || (typeof matForInvKey === 'function' ? matForInvKey(toIt.foodId, toIt.name, toIt.unit) : null);
  l.foodId = toIt.foodId;
  l.foodName = toIt.name;
  l.unit = toIt.unit || l.unit;
  if (resolvedMat) l.materialId = resolvedMat.id;
  // Passende Einkaufsposition & Move-Historie ebenfalls umhängen
  (state.purchases || []).forEach(p => {
    if (!p) return;
    const matchesDoc = p.id === d.referenceId || p.docId === d.docId || (Array.isArray(p.materialDocIds) && p.materialDocIds.includes(d.docId));
    if (!matchesDoc) return;
    (p.items || []).forEach(it => {
      if (it && it.invKey === oldFoodId) {
        it.invKey = toIt.foodId;
        it.name = toIt.name;
        if (resolvedMat) it.materialId = resolvedMat.id;
      }
    });
  });
  const mv = (state.invMoves || []).find(m => m && m.key === oldFoodId && m.date === d.postingDate && Math.abs((Number(m.grams) || 0) - q) < 0.2);
  if (mv) mv.key = toIt.foodId;
  if (typeof matSyncStock === 'function') matSyncStock();
  saveState();
  closeModal();
  render();
  showToast(typeof t === 'function' ? t('bl.reassignedToast', { docId: d.docId, name: toIt.name }) : `⇄ ${d.docId}: auf „${toIt.name}“ umgebucht`);
}

// Zu einem Beleg springen (Suche nach Belegnummer im Belegtab)
function invDocGoto(docId) {
  if (!invEnabled()) return;
  const target = invDocFind(docId);
  if (target && (target.isReversed || target.movementType === 'REVERSAL')) invDocSetHideReversals(false);
  invDocQ = String(docId || '');
  invDocAutoOpenId = String(docId || '') || null;
  invDocFilter = 'all';
  invDocLimit = 40;
  openInventoryModal('docs', { captureBack: true });
}

// FEAT-03: Zugehörige Materialbelege für die Rezept-Detailseite
function invRecipeDocsCardHtml(rec) {
  if (!invEnabled() || !rec || !rec.id) return '';
  const docs = invDocs().filter(d => {
    const r = invDocRecipe(d);
    return r && r.id === rec.id;
  });
  if (!docs.length) return '';
  const shown = docs.slice(0, 8);
  const rows = shown.map(d => {
    const sum = invDocSum(d);
    return `
      <button type="button" onclick="invDocGoto('${invEsc(d.docId)}')"
        class="w-full flex items-center justify-between gap-2 py-1.5 px-2 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 text-left transition ${d.isReversed ? 'opacity-60' : ''}">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            ${invDocBadge(d.movementType)}
            <span class="text-[11px] font-semibold text-sky-300 underline">${invEsc(d.docId)}</span>
          </div>
          <div class="text-[10px] text-zinc-400 truncate mt-0.5">${invDocFmtDate(d.postingDate)}${d.referenceLabel ? ' · ' + invEsc(d.referenceLabel) : ''}</div>
        </div>
        <div class="text-right shrink-0">
          <div class="text-xs font-semibold ${sum < 0 ? 'text-cyan-300' : 'text-cyan-300'}">${invSignedEur(sum)}</div>
          <div class="text-[10px] text-zinc-500">${(d.items || []).length} Pos.</div>
        </div>
      </button>`;
  }).join('');
  return `
    <details class="rounded-2xl bg-zinc-950/70 border border-border p-3 space-y-2">
      <summary class="cursor-pointer select-none flex items-center justify-between text-xs font-semibold text-zinc-200">
        <span>Materialbelege &amp; Abbuchungen (${docs.length})</span>
        <span class="text-[10px] text-zinc-500">anzeigen</span>
      </summary>
      <div class="space-y-1.5 pt-1">${rows}</div>
    </details>`;
}

// ---------------------------------------------------------------------
// Artikel-Drilldown (Kontoauszug / Artikelkarte) für die Artikelseite
// ---------------------------------------------------------------------
function invItemDocLines(foodId) {
  const out = [];
  invDocs().forEach(d => (d.items || []).forEach(l => { if (l.foodId === foodId && !l.noStock) out.push({ doc: d, line: l }); }));
  return out; // neueste zuerst (Belegreihenfolge)
}

function invItemDocsCardHtml(it) {
  if (!invEnabled() || !it) return '';
  const rows = invItemDocLines(it.foodId);
  const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g');
  let spark = '';
  const series = rows.slice(0, 40).reverse().map(r => Number(r.line.stockAfterGrams) || 0);
  if (series.length >= 2) {
    const lo = Math.min(...series), hi = Math.max(...series), span = hi - lo || 1;
    const pts = series.map((v, i) => `${(i / (series.length - 1)) * 196 + 2},${36 - ((v - lo) / span) * 30}`).join(' ');
    spark = `<svg viewBox="0 0 200 40" class="w-full h-10" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="#22d3ee" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
  }
  const shown = invItemDocsShowAll ? rows : rows.slice(0, 10);
  const body = rows.length ? `
    ${spark}
    <div class="text-[10px] text-zinc-500">Bestandsverlauf (letzte ${Math.min(40, rows.length)} Belegpositionen)</div>
    <div>${shown.map(({ doc, line }) => {
      const isWaste = doc.usage === 'WASTE_551';
      const canRevWaste = isWaste && !doc.isReversed && doc.movementType !== 'REVERSAL' && !doc.opening;
      return `
      <div class="flex items-start justify-between gap-2 py-1.5 border-t border-zinc-800 text-[11px] ${doc.isReversed ? 'opacity-60' : ''}">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            ${invDocBadge(doc.movementType)}
            ${isWaste ? '<span class="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[9px] font-semibold">551 Verderb</span>' : ''}
            ${doc.isReversed ? '<span class="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 text-[9px]">Storniert</span>' : ''}
            <button type="button" onclick="invDocGoto('${invEsc(doc.docId)}')" class="text-[10px] text-sky-300 underline">${invEsc(doc.docId)}</button>
            ${canRevWaste && typeof invReverseWasteDocAsk === 'function' ? `<button type="button" onclick="invReverseWasteDocAsk('${invEsc(doc.docId)}')" class="text-[10px] text-rose-300 hover:text-rose-200 underline">↺ Storno</button>` : ''}
          </div>
          <div class="text-[10px] text-zinc-500 truncate">${invDocFmtDate(doc.postingDate)}${doc.referenceLabel ? ' · ' + invEsc(doc.referenceLabel) : ''}</div>
        </div>
        <div class="text-right shrink-0">
          <div class="text-zinc-200 font-semibold">${invSignedGrams(line.quantityGrams, u)}</div>
          <div class="text-[10px] text-zinc-500">${invSignedEur(line.totalValue)} · Bestand ${invFmtGrams(line.stockAfterGrams, u)}</div>
        </div>
      </div>`;
    }).join('')}</div>
    ${rows.length > 10 ? `<button type="button" onclick="invItemDocsShowAll = !invItemDocsShowAll; render()" class="text-[11px] text-sky-300 underline">${invItemDocsShowAll ? (typeof t === 'function' ? t('bl.showLess') : 'Weniger anzeigen') : (typeof t === 'function' ? t('bl.showAll', { count: rows.length }) : `Alle ${rows.length} anzeigen`)}</button>` : ''}`
    : `<p class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('bl.itemDocsEmpty') : 'Noch keine Materialbelege zu diesem Artikel. Frühere Bewegungen stehen unter „Bewegungen“.'}</p>`;
  return `
    <section class="rounded-2xl bg-card border border-border p-3 space-y-2">
      <div class="text-xs font-semibold text-white">Materialbelege (${rows.length})</div>
      ${body}
    </section>`;
}

// ---------------------------------------------------------------------
// Einmalige Nachtragung früherer Bewegungen als Materialbelege (Bestand bleibt unverändert)
// Quellen: Bons (purchases), Verbrauch (entry.inv), Verderb (invWaste), Journal (invMoves: Inventur / Zugang ohne Bon).
// stockAfterGrams wird je Artikel vorwärts aus einem rekonstruierten Anfangsbestand berechnet:
// Anfangsbestand = heutiger Bestand − Summe aller Bewegungen (Belege ab Modulstart eingerechnet).
// Nicht protokollierte Altbewegungen fließen so in den Anfangsbestand-Beleg (INV_ADJUSTMENT) ein.
// ---------------------------------------------------------------------
function invDocMigrationPlan() {
  invEnsureState();
  const real = invDocs().filter(d => !d.migrated);
  const cutoff = real.reduce((m, d) => (String(d.timestamp) < m ? String(d.timestamp) : m), '9999'); // ab hier gibt es bereits echte Belege
  const exists = k => !!state.inventory[k];
  const nameOf = k => state.inventory[k].name;
  const unitOf = k => (state.inventory[k].unit === 'ml' ? 'ml' : 'g');
  const mk = (k, q, v) => ({ foodId: k, foodName: nameOf(k), unit: unitOf(k), quantityGrams: invRound(q, 1), totalValue: invRound(v, 4) });
  const drafts = [];

  state.purchases.forEach(p => {
    if (p.docId) return;
    const items = (p.items || []).filter(it => it.invKey && Number(it.grams) > 0 && exists(it.invKey))
      .map(it => mk(it.invKey, Number(it.grams), Math.max(0, Number(it.totalPrice) || 0)));
    if (items.length) drafts.push({ movementType: 'GR_PURCHASE', ts: p.createdAt || `${p.date}T12:00:00.000Z`, postingDate: p.date, referenceId: p.id, referenceLabel: `Einkauf: ${p.store || 'Kassenbon'} ${p.date}`, items, link: { kind: 'purchase', id: p.id } });
  });

  Object.keys(state.logs || {}).forEach(dk => {
    ((state.logs[dk] && state.logs[dk].entries) || []).forEach(e => {
      if (!e || !Array.isArray(e.inv) || e.docId) return;
      const items = e.inv.filter(b => b && exists(b.k) && Number(b.g) > 0).map(b => mk(b.k, -Number(b.g), -(Number(b.sv) || 0)));
      if (items.length) drafts.push({ movementType: 'GI_CONSUMPTION', ts: `${dk}T12:00:00.000Z`, postingDate: dk, referenceId: e.id, referenceLabel: `Daily Log: ${e.name || 'Eintrag'}`, items, link: { kind: 'entry', id: e.id } });
    });
  });

  state.invWaste.forEach(w => {
    const ts = w.createdAt || `${w.date}T12:00:00.000Z`;
    if (ts >= cutoff || !exists(w.key) || !(Number(w.grams) > 0)) return;
    drafts.push({ movementType: 'INV_ADJUSTMENT', ts, postingDate: w.date, referenceId: w.key, referenceLabel: w.reason === 'Schwund' ? `Schwund: ${w.name || nameOf(w.key)}` : `Verderb: ${w.name || nameOf(w.key)} (${w.reason || 'Verdorben'})`, items: [mk(w.key, -Number(w.grams), -(Number(w.value) || 0))] });
  });

  state.invMoves.forEach(m => {
    const ts = m.ts || `${m.date}T12:00:00.000Z`;
    if ((m.type !== 'adjust' && m.type !== 'in_manual') || ts >= cutoff || !exists(m.key) || !Number(m.grams)) return;
    const g = Number(m.grams);
    drafts.push({ movementType: 'INV_ADJUSTMENT', ts, postingDate: m.date, referenceId: m.key, referenceLabel: `${m.type === 'in_manual' ? (typeof t === 'function' ? t('bl.manualInLabel') : 'Zugang ohne Bon') : (typeof t === 'function' ? t('bl.stocktakeLabel') : 'Inventur')}: ${nameOf(m.key)}`, items: [mk(m.key, g, g > 0 ? Math.abs(Number(m.value) || 0) : -Math.abs(Number(m.value) || 0))] });
  });

  // Anfangsbestand je betroffenem Artikel
  const net = {}, firstTs = {};
  drafts.forEach(d => d.items.forEach(l => {
    net[l.foodId] = (net[l.foodId] || 0) + l.quantityGrams;
    if (!firstTs[l.foodId] || d.ts < firstTs[l.foodId]) firstTs[l.foodId] = d.ts;
  }));
  real.forEach(d => (d.items || []).forEach(l => { if (l.foodId in net) net[l.foodId] += Number(l.quantityGrams) || 0; }));
  const openings = [];
  Object.keys(net).forEach(k => {
    const open = (Number(state.inventory[k].currentGrams) || 0) - net[k];
    if (open > 0.05) {
      const ts = new Date(Date.parse(firstTs[k]) - 1).toISOString();
      const avg = Number(state.inventory[k].avgPricePer100g) || 0;
      openings.push({ movementType: 'INV_ADJUSTMENT', ts, postingDate: ts.slice(0, 10), referenceId: k, referenceLabel: `Anfangsbestand (Nachtragung): ${nameOf(k)}`, opening: true, items: [mk(k, open, (open / 100) * avg)] });
    }
  });
  const all = [...drafts, ...openings].sort((a, b) => String(a.ts).localeCompare(String(b.ts)));
  return { drafts: all, openingCount: openings.length };
}

function invDocMigrateAsk() {
  const plan = invDocMigrationPlan();
  if (!plan.drafts.length) return;
  showConfirmDialog({
    title: typeof t === 'function' ? t('bl.backfillAskTitle') : 'Frühere Bewegungen nachtragen?',
    message: typeof t === 'function' ? t('bl.backfillAskMsg', { count: plan.drafts.length }) : `${plan.drafts.length} Belege werden erzeugt.`,
    detail: typeof t === 'function' ? t('bl.backfillAskDetail', { open: plan.openingCount ? t('bl.backfillAskOpen', { count: plan.openingCount }) : '' }) : `Der Bestand ändert sich nicht. ${plan.openingCount ? plan.openingCount + ' Artikel erhalten einen Anfangsbestand-Beleg für nicht protokollierte Altbewegungen. ' : ''}Das geht nur einmal.`,
    confirmLabel: 'Nachtragen',
    icon: uiIcon('receipt', 'w-6 h-6 text-cyan-400'),
    onConfirm: invDocMigrateApply
  });
}

function invDocMigrateApply() {
  invEnsureState();
  if (!invEnabled() || state.settings.docsMigratedAt) return;
  const plan = invDocMigrationPlan();
  const running = {};
  const docs = invDocs();
  plan.drafts.forEach(d => {
    const items = d.items.map((l, i) => {
      running[l.foodId] = Math.max(0, (running[l.foodId] || 0) + l.quantityGrams);
      const unit100 = l.quantityGrams ? invRound((Math.abs(l.totalValue) / Math.abs(l.quantityGrams)) * 100, 4) : 0;
      return { line: i + 1, foodId: l.foodId, foodName: l.foodName, unit: l.unit, quantityGrams: l.quantityGrams, unitPricePer100g: unit100, totalValue: l.totalValue, stockAfterGrams: invRound(running[l.foodId], 1) };
    });
    const doc = {
      docId: invDocNextId(d.postingDate), timestamp: d.ts, postingDate: d.postingDate, movementType: d.movementType,
      referenceId: d.referenceId || null, referenceLabel: d.referenceLabel, reversedDocId: null, isReversed: false,
      migrated: true, ...(d.opening ? { opening: true } : {}), items
    };
    docs.push(doc);
    if (d.link && d.link.kind === 'purchase') { const p = state.purchases.find(x => x.id === d.link.id); if (p) p.docId = doc.docId; }
    if (d.link && d.link.kind === 'entry') {
      Object.keys(state.logs || {}).forEach(dk => ((state.logs[dk] && state.logs[dk].entries) || []).forEach(e => { if (e && e.id === d.link.id) e.docId = doc.docId; }));
    }
  });
  state.materialDocuments = docs.slice().sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
  state.settings.docsMigratedAt = new Date().toISOString();
  saveState();
  render();
  showToast(`✓ ${plan.drafts.length} Belege nachgetragen`);
}
