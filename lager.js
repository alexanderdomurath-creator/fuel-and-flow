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
  if (invViewKey) { invCloseItem(); }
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
  if (invViewKey && state.inventory[invViewKey]) return invRenderItemPage();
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

// =====================================================================
// Artikelseite (Entität je Materialstammsatz): Stammdaten, Nährwerte,
// Preisverlauf, Verbrauch und Bewegungen. Alles wird beim Öffnen aus dem
// State berechnet (nichts doppelt gespeichert) – nur die Nährwerte liegen am Artikel.
// =====================================================================
let invViewKey = null;
let invItemHistPushed = false;
let invMovesShowAll = false;
let invNutrResults = [];

const INV_MOVE_LABELS = {
  in_receipt: ['Bon-Zugang', 'text-emerald-400'],
  in_manual: ['Zugang ohne Bon', 'text-emerald-400'],
  adjust: ['Inventur', 'text-sky-300'],
  revalue: ['Neubewertung', 'text-violet-300'],
  out_waste: ['Verderb', 'text-rose-300'],
  out_consume: ['Verbrauch', 'text-amber-300']
};

function invOpenItem(key) {
  if (!state.inventory || !state.inventory[key]) return;
  invViewKey = key;
  invMovesShowAll = false;
  invNutrResults = [];
  try {
    if (!invItemHistPushed && window.history && window.history.pushState) {
      window.history.pushState({ ffView: 'invItem', tab: 'inventory' }, '', String(window.location.href || '').split('#')[0] + '#inventory');
      invItemHistPushed = true;
    }
  } catch (e) {}
  render();
  window.scrollTo({ top: 0 });
  const it = state.inventory[key];
  if (!it.nutr) invNutrSearch(key, true);
}

function invCloseItem(fromPop = false) {
  const had = invItemHistPushed;
  invViewKey = null;
  invItemHistPushed = false;
  if (!fromPop && had) { try { window.history.back(); } catch (e) {} }
  render();
}

// Alle Bewegungen eines Artikels aus Bons, Journal, Verderb und Verbrauchsbuchungen (mit Vorzeichen)
function invMovementsFor(key) {
  invEnsureState();
  const out = [];
  state.purchases.forEach(p => (p.items || []).forEach(it => {
    if (it.invKey === key && Number(it.grams) > 0) out.push({ date: p.date, ts: p.createdAt || p.date, type: 'in_receipt', grams: Number(it.grams), value: Number(it.totalPrice) || 0, note: p.store || '' });
  }));
  state.invMoves.forEach(m => { if (m.key === key) out.push({ date: m.date, ts: m.ts || m.date, type: m.type, grams: Number(m.grams) || 0, value: Number(m.value) || 0, note: m.note || '' }); });
  state.invWaste.forEach(w => { if (w.key === key) out.push({ date: w.date, ts: w.createdAt || w.date, type: 'out_waste', grams: -(Number(w.grams) || 0), value: -(Number(w.value) || 0), note: w.reason || '' }); });
  Object.keys(state.logs || {}).forEach(dk => {
    const entries = (state.logs[dk] && state.logs[dk].entries) || [];
    entries.forEach(e => {
      (Array.isArray(e.inv) ? e.inv : []).forEach(b => {
        if (b.k === key) out.push({ date: dk, ts: dk + 'T12:00:00', type: 'out_consume', grams: -(Number(b.g) || 0), value: -(Number(b.v) || 0), note: e.name || '' });
      });
    });
  });
  out.sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.ts).localeCompare(String(a.ts)));
  return out;
}

function invDaysAgoStr(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return formatDateStr(d);
}

function invRenderItemPage() {
  const it = state.inventory[invViewKey];
  if (!it) { invViewKey = null; return renderInventoryTab(); }
  const u = it.unit === 'ml' ? 'ml' : 'g';
  const kgUnit = u === 'ml' ? 'l' : 'kg';
  const moves = invMovementsFor(it.foodId);
  const low = Number(it.minThresholdGrams) > 0 ? it.currentGrams <= it.minThresholdGrams : it.currentGrams <= 0;
  const est = invIsEstimated(it);
  const key = invEsc(it.foodId);

  // Verbrauch letzte 30 Tage & Reichweite
  const since = invDaysAgoStr(30);
  const cons30 = moves.filter(m => m.type === 'out_consume' && m.date >= since);
  const g30 = cons30.reduce((s, m) => s - m.grams, 0);
  const v30 = cons30.reduce((s, m) => s - m.value, 0);
  const perDay = g30 / 30;
  const reach = perDay > 0 ? Math.round(it.currentGrams / perDay) : null;

  // Preisverlauf aus Bons (Euro je kg/l)
  const prices = moves.filter(m => m.type === 'in_receipt' && m.grams > 0 && m.value > 0)
    .map(m => ({ date: m.date, p: (m.value / m.grams) * 1000, store: m.note })).reverse();
  let sparkHtml = '';
  if (prices.length >= 2) {
    const lo = Math.min(...prices.map(x => x.p)), hi = Math.max(...prices.map(x => x.p));
    const span = hi - lo || 1;
    const pts = prices.map((x, i) => `${(i / (prices.length - 1)) * 196 + 2},${36 - ((x.p - lo) / span) * 30}`).join(' ');
    sparkHtml = `<svg viewBox="0 0 200 40" class="w-full h-10" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="#38bdf8" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
  }
  const lastP = prices.length ? prices[prices.length - 1] : null;

  // Verbrauch je Monat (letzte 6 Monate)
  const months = [];
  const base = new Date();
  for (let i = 5; i >= 0; i--) {
    const dt = new Date(base.getFullYear(), base.getMonth() - i, 1);
    months.push(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  }
  const byMonth = {};
  months.forEach(m => { byMonth[m] = 0; });
  moves.forEach(m => { if (m.type === 'out_consume') { const k = invMonthKey(m.date); if (k in byMonth) byMonth[k] -= m.grams; } });
  const maxM = Math.max(1, ...months.map(m => byMonth[m]));
  const mLabels = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const monthBars = months.map(m => `
    <div class="flex-1 min-w-0 text-center">
      <div class="h-14 flex items-end justify-center"><div class="w-full max-w-[1.6rem] rounded-t bg-emerald-400/80" style="height:${Math.max(2, (byMonth[m] / maxM) * 100)}%"></div></div>
      <div class="text-[9px] text-zinc-500 mt-0.5">${mLabels[Number(m.slice(5)) - 1]}</div>
      <div class="text-[9px] text-zinc-400">${byMonth[m] > 0 ? invFmtGrams(byMonth[m], u) : '–'}</div>
    </div>`).join('');

  // Nährwerte
  const n = it.nutr || null;
  const nIn = (field, label, val) => `
    <label class="text-[10px] text-zinc-500">${label}
      <input type="text" inputmode="decimal" value="${val === undefined || val === null ? '' : String(val).replace('.', ',')}" placeholder="–" onchange="invNutrSet('${key}', '${field}', this.value)"
        class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-emerald-500" />
    </label>`;
  const stockFactor = (Number(it.currentGrams) || 0) / 100;
  const nutrStock = n && n.kcal100 > 0
    ? `Im Bestand: <b class="text-white">${Math.round(n.kcal100 * stockFactor).toLocaleString('de-DE')} kcal</b> · Protein ${fmtNum((n.p100 || 0) * stockFactor, 0)} g · KH ${fmtNum((n.c100 || 0) * stockFactor, 0)} g · Fett ${fmtNum((n.f100 || 0) * stockFactor, 0)} g` : '';

  // Bewegungen
  const shown = invMovesShowAll ? moves : moves.slice(0, 12);
  const moveRows = shown.map(m => {
    const [y, mo, d] = String(m.date).split('-');
    const lab = INV_MOVE_LABELS[m.type] || [m.type, 'text-zinc-300'];
    const gTxt = m.grams ? `${m.grams > 0 ? '+' : '−'}${invFmtGrams(Math.abs(m.grams), u)}` : '';
    const vTxt = m.value ? `${m.value > 0 ? '+' : '−'}${invEur(Math.abs(m.value))}` : '';
    return `
      <div class="flex items-start justify-between gap-2 py-1.5 border-t border-zinc-800 text-[11px]">
        <div class="min-w-0">
          <div class="${lab[1]} font-semibold">${lab[0]}</div>
          <div class="text-[10px] text-zinc-500 truncate">${d}.${mo}.${y}${m.note ? ' · ' + invEsc(m.note) : ''}</div>
        </div>
        <div class="text-right shrink-0">
          <div class="text-zinc-200 font-semibold">${gTxt}</div>
          <div class="text-[10px] text-zinc-500">${vTxt}</div>
        </div>
      </div>`;
  }).join('');

  const kpi = (label, val, sub = '') => `
    <div class="rounded-2xl bg-card border border-border p-2.5 min-w-0">
      <div class="text-[10px] uppercase tracking-wide text-zinc-500">${label}</div>
      <div class="text-sm font-bold text-white truncate">${val}</div>
      ${sub ? `<div class="text-[10px] text-zinc-500">${sub}</div>` : ''}
    </div>`;
  const card = (title, inner) => `
    <section class="rounded-2xl bg-card border border-border p-3 space-y-2">
      <div class="text-xs font-semibold text-white">${title}</div>
      ${inner}
    </section>`;

  return `
    <div class="space-y-3">
      <div class="flex items-center gap-2">
        <button type="button" onclick="invCloseItem()" aria-label="Zurück zum Lager"
          class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs text-zinc-300 shrink-0">← Lager</button>
        <h2 class="text-base font-semibold text-white truncate">${invEsc(it.name)}</h2>
      </div>
      <div class="flex flex-wrap gap-1.5 text-[10px]">
        ${low ? '<span class="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300">niedriger Bestand</span>' : ''}
        ${est ? '<span class="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/35 text-sky-300">Preis geschätzt – wird beim nächsten Bon korrigiert</span>' : ''}
        ${!(Number(it.totalValue) > 0) && it.currentGrams > 0 ? '<span class="px-2 py-0.5 rounded-full bg-zinc-800 border border-border text-zinc-300">unbewertet</span>' : ''}
      </div>
      <div class="grid grid-cols-2 gap-2">
        ${kpi('Bestand', invFmtGrams(it.currentGrams, u), `Mindestbestand ${invFmtGrams(it.minThresholdGrams || 0, u)}`)}
        ${kpi('Lagerwert', invEur(it.totalValue), `Ø ${invEur((it.avgPricePer100g || 0) * 10)} / ${kgUnit}`)}
        ${kpi('Verbrauch (30 Tage)', g30 > 0 ? invFmtGrams(g30, u) : '–', g30 > 0 ? invEur(v30) : 'keine Buchungen')}
        ${kpi('Reichweite', reach !== null ? `${reach} Tage` : '–', perDay > 0 ? `Ø ${invFmtGrams(perDay, u)} / Tag` : 'noch kein Verbrauch')}
      </div>

      ${card('Nährwerte je 100 ' + u, `
        <div class="grid grid-cols-4 gap-1.5">
          ${nIn('kcal100', 'kcal', n && n.kcal100)}${nIn('p100', 'Protein', n && n.p100)}${nIn('c100', 'KH', n && n.c100)}${nIn('f100', 'Fett', n && n.f100)}
        </div>
        ${nutrStock ? `<div class="text-[11px] text-zinc-400">${nutrStock}</div>` : ''}
        <div class="text-[10px] text-zinc-500">${n && n.src ? 'Quelle: ' + invEsc(n.src) + (n.auto ? ' (automatisch – bitte prüfen)' : '') : 'Noch keine Nährwerte hinterlegt.'}</div>
        <div id="invNutrBox" class="flex flex-wrap gap-1.5">${invNutrChipsHtml()}</div>
        <button type="button" onclick="invNutrSearch('${key}', false)" class="text-[11px] text-sky-300 underline">Nährwerte suchen / anderen Treffer wählen</button>`)}

      ${card('Preisverlauf', prices.length ? `
        ${sparkHtml}
        <div class="text-[11px] text-zinc-400">Zuletzt <b class="text-white">${invEur(lastP.p)} / ${kgUnit}</b> (${invEsc(lastP.store || 'Bon')}, ${lastP.date}) · min ${invEur(Math.min(...prices.map(x => x.p)))} · max ${invEur(Math.max(...prices.map(x => x.p)))}</div>`
        : '<p class="text-[11px] text-zinc-500">Noch kein Bon-Preis – der Wert ist ' + (est ? 'geschätzt.' : 'manuell erfasst.') + '</p>')}

      ${card('Verbrauch je Monat', `<div class="flex gap-1">${monthBars}</div>`)}

      ${card(`Bewegungen (${moves.length})`, moves.length ? `
        <div>${moveRows}</div>
        ${moves.length > 12 ? `<button type="button" onclick="invMovesShowAll = !invMovesShowAll; render()" class="text-[11px] text-sky-300 underline">${invMovesShowAll ? 'Weniger anzeigen' : `Alle ${moves.length} anzeigen`}</button>` : ''}`
        : '<p class="text-[11px] text-zinc-500">Noch keine Bewegungen. Frühere manuelle Zugänge und Inventuren wurden nicht protokolliert.</p>')}

      ${card('Pflege', `
        <div class="grid grid-cols-2 gap-1.5">
          <label class="text-[10px] text-zinc-500">Ist-Bestand (${u}) – Inventur
            <input type="text" inputmode="decimal" value="${Math.round(it.currentGrams)}" onchange="invSetStock('${key}', this.value)"
              class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-emerald-500" />
          </label>
          <label class="text-[10px] text-zinc-500">Mindestbestand (${u})
            <input type="text" inputmode="decimal" value="${Math.round(it.minThresholdGrams || 0)}" onchange="invSetMin('${key}', this.value)"
              class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-emerald-500" />
          </label>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          ${it.currentGrams > 0 ? `<button type="button" onclick="invOpenWasteModal('${key}')" class="py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] font-semibold">🗑 Verderb buchen</button>` : ''}
          <button type="button" onclick="invItemToShoppingList('${key}')" class="py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-[11px] font-semibold">🛒 Auf Einkaufsliste</button>
        </div>`)}
    </div>`;
}

function invNutrChipsHtml() {
  return invNutrResults.map((r, i) => `<button type="button" onclick="invNutrPick(${i})" class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] text-zinc-200 max-w-full truncate">${invEsc(r.name)} · ${r.kcal100} kcal</button>`).join('');
}

function invNutrSet(key, field, value) {
  const it = state.inventory[key];
  if (!it) return;
  const v = Math.max(0, invNum(value, 0));
  it.nutr = { kcal100: 0, p100: 0, c100: 0, f100: 0, ...(it.nutr || {}), [field]: v, src: 'manuell', auto: false };
  it.lastUpdated = new Date().toISOString();
  saveState();
  render();
}

function invNutrPick(i) {
  const r = invNutrResults[i];
  const it = invViewKey && state.inventory[invViewKey];
  if (!r || !it) return;
  it.nutr = { kcal100: r.kcal100, p100: r.p100, c100: r.c100, f100: r.f100, src: `${r.source || 'Datenbank'}: ${r.name}`, auto: false };
  it.lastUpdated = new Date().toISOString();
  saveState();
  render();
}

// Nährwerte aus lokalen Daten, Open Food Facts und USDA suchen (auto = Top-Treffer direkt eintragen)
async function invNutrSearch(key, auto) {
  const it = state.inventory[key];
  if (!it) return;
  const box = document.getElementById('invNutrBox');
  if (box) box.innerHTML = '<span class="text-[11px] text-zinc-500">Suche …</span>';
  let results = [];
  try {
    const clean = String(it.name).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\b\d{8,14}\b/g, '').trim();
    results = (await searchFoodsLive(clean || it.name)) || [];
    if (!results.length && clean !== it.name) results = (await searchFoodsLive(it.name)) || [];
  } catch (e) { results = []; }
  invNutrResults = results.slice(0, 6);
  if (auto && invNutrResults.length && !it.nutr) {
    const r = invNutrResults[0];
    it.nutr = { kcal100: r.kcal100, p100: r.p100, c100: r.c100, f100: r.f100, src: `${r.source || 'Datenbank'}: ${r.name}`, auto: true };
    saveState();
  }
  if (invViewKey === key && currentTab === 'inventory') {
    render();
    if (!invNutrResults.length) { const b = document.getElementById('invNutrBox'); if (b) b.innerHTML = '<span class="text-[11px] text-zinc-500">Keine Treffer – Werte bitte manuell eintragen.</span>'; }
  }
}

function invItemToShoppingList(key) {
  const it = state.inventory[key];
  if (!it) return;
  const min = Number(it.minThresholdGrams) || 0;
  const grams = Math.max(1, Math.round(min > 0 ? min * 2 - Math.max(0, it.currentGrams) : 500));
  if (typeof mergeIngredientsIntoShoppingList === 'function') mergeIngredientsIntoShoppingList([{ name: it.name, grams }], 'Lager: Nachkauf');
  showToast(`🛒 ${it.name} auf die Einkaufsliste gesetzt`);
}
