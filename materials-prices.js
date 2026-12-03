// =====================================================================
// Fehlende Preise: Näherungspreise für Zutaten ohne Bewertung
// Zutaten, die in Stücklisten vorkommen, aber keinen Preis haben (kein Ø-Preis aus Einkäufen, kein passender Bon), kosten in
// der Rezeptrechnung sonst 0 €. matPriceFillRun() trägt dafür einen Näherungspreis am Material ein (estPricePer100, je 100 g/ml):
//   1. Open Prices (Open Food Facts), wenn das Material einen Barcode hat
//   2. typischer Supermarkt-Preis je kg/l als KI-Schätzung (Gemini, Name des Materials; braucht den API-Key) – keine Live-Websuche
// Der Näherungspreis ist die letzte Stufe in matCalc: Sobald ein echter Preis existiert (Bon, Zugang mit Preis, Bewertung am
// Artikel), gewinnt dieser, und matSyncStock entfernt den Näherungspreis beim nächsten saveState. Es ändert sich nie ein Bestand
// oder Beleg; die Näherungspreise gehen nur in die Rezeptkosten ein.
// =====================================================================

let matPriceBusy = false;

// RAW-Materialien, die in einer Stückliste vorkommen und für die weder ein echter noch ein Näherungspreis bekannt ist
function matPriceMissing() {
  matEnsureState();
  const comp = new Set((state.bomItems || []).map(b => b.componentMaterialId));
  return state.materials.filter(m => {
    if (m.materialType !== 'RAW' || !comp.has(m.id)) return false;
    try { const c = matCalc(m.id); return !c.complete; } catch (e) { return false; }
  });
}

// Anzahl Materialien, die gerade mit einem Näherungspreis gerechnet werden
function matPriceEstimatedCount() {
  matEnsureState();
  return state.materials.filter(m => m.materialType === 'RAW' && Number(m.estPricePer100) > 0).length;
}

async function matPriceFillRun() {
  if (matPriceBusy) return;
  const list = matPriceMissing();
  if (!list.length) { if (typeof showToast === 'function') showToast('Es fehlen keine Preise.'); return; }
  matPriceBusy = true;
  if (typeof showToast === 'function') showToast(`Preise für ${list.length} Zutat${list.length === 1 ? '' : 'en'} werden gesucht …`);
  if (typeof render === 'function') render();
  const found = new Map(); // materialId → { per100, src }
  let noKey = false, failed = '';
  try {
    // 1. Open Prices über den Barcode
    for (const m of list) {
      if (!m.barcode || typeof invOpenPricesPer100 !== 'function') continue;
      try { const r = await invOpenPricesPer100(m.barcode, 0); if (r && r.per100 > 0) found.set(m.id, r); } catch (e) { /* offline o. ä.: weiter mit der Schätzung */ }
    }
    // 2. Typischer Preis per KI, eine gemeinsame Anfrage für den Rest
    const rest = list.filter(m => !found.has(m.id));
    if (rest.length && typeof invTypicalPricesBatch === 'function') {
      if (!(localStorage.getItem(typeof GEMINI_KEY_STORAGE === 'string' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key') || '').trim()) noKey = true;
      else {
        try {
          const est = await invTypicalPricesBatch(rest.map(m => m.name));
          rest.forEach(m => { const kg = Number(est[m.name]); if (kg > 0 && kg < 500) found.set(m.id, { per100: kg / 10, src: 'Typischer Preis je kg (KI-Schätzung)' }); });
        } catch (e) { failed = e && e.message ? e.message : 'KI-Schätzung fehlgeschlagen'; }
      }
    }
    const nowIso = new Date().toISOString();
    found.forEach((r, id) => {
      const m = matById(id);
      if (!m) return;
      m.estPricePer100 = Math.round(r.per100 * 10000) / 10000;
      m.estPriceSrc = r.src;
      m.estPriceAt = nowIso;
      m.updatedAt = nowIso;
    });
    if (found.size && typeof saveState === 'function') saveState();
  } finally {
    matPriceBusy = false;
  }
  if (typeof render === 'function') render();
  const missingLeft = list.length - found.size;
  let msg = found.size ? `≈ ${found.size} Näherungspreis${found.size === 1 ? '' : 'e'} eingetragen` : 'Keine Preise gefunden';
  if (missingLeft > 0 && found.size) msg += ` · ${missingLeft} ohne Preis`;
  if (noKey && missingLeft > 0) msg += ' (Gemini API-Key fehlt)';
  else if (failed && missingLeft > 0) msg += ` (${failed})`;
  if (typeof showToast === 'function') showToast(msg);
}

function matPriceClear(id) {
  const m = matById(id);
  if (!m) return;
  delete m.estPricePer100; delete m.estPriceSrc; delete m.estPriceAt;
  m.updatedAt = new Date().toISOString();
  if (typeof saveState === 'function') saveState();
  if (typeof render === 'function') render();
}
