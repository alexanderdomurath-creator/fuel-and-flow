// =====================================================================
// Tab „Lager“ (Warenwirtschaft): Bestand, Einkäufe, Verderb, Reporting.
// Wird nach inventory.js geladen und nutzt dessen inv*-Funktionen.
// Nur sichtbar, wenn state.settings.inventoryEnabled aktiv ist.
// =====================================================================

function invTabKpiHtml() {
  const k = invComputeKpis();
  const waste = invWasteMonthValue();
  const kpi = (label, val, sub = '') => `
    <div class="rounded-2xl bg-card border border-border p-2.5 min-w-0">
      <div class="text-[10px] uppercase tracking-wide text-zinc-500">${label}</div>
      <div class="text-sm font-bold text-white truncate">${val}</div>
      ${sub ? `<div class="text-[10px] text-zinc-500">${sub}</div>` : ''}
    </div>`;
  return `
    <div class="grid grid-cols-2 gap-2">
      ${kpi('Lagerwert', invEur(k.stockValue))}
      ${kpi('Einkäufe (Monat)', invEur(k.spent))}
      ${kpi('Verbrauch (Monat)', invEur(k.consumed))}
      ${kpi('Ø Kosten / Tag', invEur(k.perDay), k.per1000kcal > 0 ? `${invEur(k.per1000kcal)} je 1.000 kcal` : 'noch keine Daten')}
      ${waste > 0 ? kpi('Verderb (Monat)', invEur(waste), 'ausgebucht / vernichtet') : ''}
    </div>`;
}

function invSetTab(tab) {
  invTab = tab;
  render();
}

function invRenderWasteList() {
  invEnsureState();
  const list = [...state.invWaste].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  if (!list.length) return '<p class="text-xs text-zinc-500 text-center py-4">Noch kein Verderb gebucht. Über das 🗑 im Bestand lassen sich verdorbene Lebensmittel ausbuchen.</p>';
  const total = list.reduce((s, w) => s + (Number(w.value) || 0), 0);
  return `
    <div class="space-y-1.5">
      <div class="text-[11px] text-zinc-400">Gesamtverlust: <b class="text-rose-300">${invEur(total)}</b> · Monat: <b class="text-rose-300">${invEur(invWasteMonthValue())}</b></div>
      ${list.map(w => {
        const [y, m, d] = String(w.date).split('-');
        return `
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-xs font-semibold text-white truncate">${invEsc(w.name)}</div>
            <div class="text-[10px] text-zinc-500">${d}.${m}.${y} · ${invFmtGrams(w.grams, w.unit)} · ${invEsc(w.reason || '')}</div>
          </div>
          <div class="text-xs font-bold text-rose-300 shrink-0">−${invEur(w.value)}</div>
        </div>`;
      }).join('')}
    </div>`;
}

function renderInventoryTab() {
  if (!invEnabled()) return '<p class="text-xs text-zinc-500 text-center py-8">Die Warenwirtschaft ist deaktiviert (Food-Tab → Zahnrad).</p>';
  invEnsureState();
  const tabBtn = (id, label) => `
    <button type="button" onclick="invSetTab('${id}')"
      class="flex-1 py-1.5 rounded-lg text-[11px] font-semibold transition ${invTab === id ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-white'}">${label}</button>`;
  let body;
  if (invTab === 'archive') body = invRenderArchive();
  else if (invTab === 'stats') body = invRenderStats();
  else if (invTab === 'waste') body = invRenderWasteList();
  else body = invRenderStock();
  // Im Tab scrollt die ganze Seite – keine verschachtelten Scrollbereiche wie im früheren Modal
  body = body.replace(/max-h-\[\d+vh\] overflow-y-auto( pr-0\.5)?/g, '');
  return `
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-base font-semibold text-white">📦 Lager</h2>
        <span class="text-[10px] text-zinc-500">gleitender Durchschnittspreis</span>
      </div>
      ${invTabKpiHtml()}
      <div class="grid grid-cols-3 gap-2">
        <button type="button" onclick="openReceiptScanModal()"
          class="py-2.5 rounded-2xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 font-semibold text-[11px] transition">🧾 Bon</button>
        <button type="button" onclick="openBarcodeModal('stock')"
          class="py-2.5 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 font-semibold text-[11px] transition">▮▯ Barcode</button>
        <button type="button" onclick="invOpenStockAddForm()"
          class="py-2.5 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 font-semibold text-[11px] transition">🔍 Zugang</button>
      </div>
      <div class="flex gap-1 bg-zinc-900 border border-border rounded-xl p-1">
        ${tabBtn('stock', 'Bestand')}${tabBtn('archive', 'Einkäufe')}${tabBtn('waste', 'Verderb')}${tabBtn('stats', 'Reporting')}
      </div>
      <div id="invBody">${body}</div>
    </div>`;
}
