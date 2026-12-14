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

// RAW-Materialien ohne Preis (weder echter Preis noch Näherungspreis).
// allRaw=false: nur Zutaten aus Stücklisten (für Rezept-Reporting); allRaw=true: alle RAW-Materialien im Stamm.
function matPriceMissing(allRaw = false) {
  matEnsureState();
  const comp = allRaw ? null : new Set((state.bomItems || []).map(b => b.componentMaterialId));
  return state.materials.filter(m => {
    if (m.materialType !== 'RAW') return false;
    if (comp && !comp.has(m.id)) return false;
    try { const c = matCalc(m.id); return !c.complete; } catch (e) { return false; }
  });
}

// Anzahl Materialien, die gerade mit einem Näherungspreis gerechnet werden
function matPriceEstimatedCount() {
  matEnsureState();
  return state.materials.filter(m => m.materialType === 'RAW' && Number(m.estPricePer100) > 0).length;
}

function matPriceButtonHtml() {
  const n = matPriceMissing(true).length;
  if (!n) return '';
  return `<button type="button" onclick="matPriceFillRun(true)" ${matPriceBusy ? 'disabled' : ''} class="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition">${matPriceBusy ? 'Preise werden ermittelt …' : `${uiIcon('euro', 'w-3.5 h-3.5')}<span>Fehlende Preise ermitteln (${n} ohne Preis)</span>`}</button>`;
}

async function matPriceFillRun(allRaw = false) {
  if (matPriceBusy) return;
  const list = matPriceMissing(allRaw);
  if (!list.length) { if (typeof showToast === 'function') showToast('Es fehlen keine Preise.'); return; }
  matPriceBusy = true;
  if (typeof showToast === 'function') {
    const label = allRaw
      ? (list.length === 1 ? '1 Artikel' : `${list.length} Artikel`)
      : (list.length === 1 ? '1 Zutat' : `${list.length} Zutaten`);
    showToast(`Preise für ${label} werden gesucht …`);
  }
  if (typeof render === 'function') render();
  const found = new Map(); // materialId → { per100, src }
  let noKey = false, failed = '';
  try {
    // 1. Open Prices über den Barcode
    for (const m of list) {
      if (!m.barcode || typeof invOpenPricesPer100 !== 'function') continue;
      try { const r = await invOpenPricesPer100(m.barcode, 0); if (r && r.per100 > 0) found.set(m.id, r); } catch (e) { /* offline o. ä.: weiter mit der Schätzung */ }
    }
    // 2. Typischer Preis per KI (bei vielen Artikeln in 35er-Paketen, damit Output-Limits nicht greifen)
    const rest = list.filter(m => !found.has(m.id));
    if (rest.length && typeof invTypicalPricesBatch === 'function') {
      if (!(localStorage.getItem(typeof GEMINI_KEY_STORAGE === 'string' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key') || '').trim()) noKey = true;
      else {
        const CHUNK = 35;
        for (let i = 0; i < rest.length; i += CHUNK) {
          const slice = rest.slice(i, i + CHUNK);
          try {
            const est = await invTypicalPricesBatch(slice.map(m => m.name));
            slice.forEach(m => { const kg = Number(est[m.name]); if (kg > 0 && kg < 500) found.set(m.id, { per100: kg / 10, src: 'Typischer Preis je kg (KI-Schätzung)' }); });
          } catch (e) { failed = e && e.message ? e.message : 'KI-Schätzung fehlgeschlagen'; break; }
        }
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
