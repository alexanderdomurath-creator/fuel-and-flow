// =====================================================================
// Auswertung aus den Materialbelegen (Lager-Tab → „Auswertung“)
// Reine Funktionen über state.materialDocuments / state.inventory (offline, kein Supabase nötig). Kennzahlen kommen aus den
// eingefrorenen Ist-Werten der Belege (snapshotMacros/snapshotCost) – spätere Preis- oder Rezeptänderungen verfälschen sie nicht.
//   1. Verbrauch je Tag   2. Top-Zutaten   3. Lagerwert mit Reichweite
// Verbrauch = GI_CONSUMPTION + DIRECT_CONSUMPTION, ohne stornierte Belege und ohne Storno-Belege. Vorkochen (PRODUCTION) zählt nicht
// als Verbrauch: Die Zutatenkosten stecken dann im Rezeptvorrat und fallen erst beim Verzehr an.
// =====================================================================

let matRepDays = 30; // 7 | 30 | 90

function matRepSet(days) {
  matRepDays = [7, 30, 90].includes(Number(days)) ? Number(days) : 30;
  if (typeof render === 'function') render();
}

function matRepIsConsumption(d) {
  return d && (d.movementType === 'GI_CONSUMPTION' || d.movementType === 'DIRECT_CONSUMPTION') && !d.isReversed;
}

// Kosten einer Belegposition bzw. eines Belegs (Betrag): Snapshot, sonst Bewertung der Buchung
function matRepLineCost(l) {
  if (l && l.snapshotCost != null) return Number(l.snapshotCost) || 0;
  return Math.abs(Number(l && l.totalValue) || 0);
}
function matRepDocCost(d) {
  if (d.snapshotCost != null && (Number(d.snapshotCost) > 0 || !(d.items || []).length)) return Number(d.snapshotCost) || 0;
  return (d.items || []).reduce((s, l) => s + matRepLineCost(l), 0);
}

// Verbrauchsbelege ab einem Datum (YYYY-MM-DD, einschließlich)
function matRepConsumptionDocs(sinceStr) {
  return (state.materialDocuments || []).filter(d => matRepIsConsumption(d) && String(d.postingDate || '') >= sinceStr);
}

// Report 1: je Tag kcal, Makros, Kosten
function matRepDaily(sinceStr) {
  const days = new Map();
  let withoutMacros = 0;
  matRepConsumptionDocs(sinceStr).forEach(d => {
    const k = d.postingDate;
    if (!days.has(k)) days.set(k, { date: k, kcal: 0, protein: 0, carbs: 0, fat: 0, cost: 0, docs: 0 });
    const r = days.get(k);
    r.docs++;
    r.cost += matRepDocCost(d);
    const m = d.snapshotMacros;
    if (m) { r.kcal += Number(m.kcal) || 0; r.protein += Number(m.protein) || 0; r.carbs += Number(m.carbs) || 0; r.fat += Number(m.fat) || 0; }
    else withoutMacros++;
  });
  const rows = [...days.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
  const tot = rows.reduce((s, r) => ({ kcal: s.kcal + r.kcal, protein: s.protein + r.protein, carbs: s.carbs + r.carbs, fat: s.fat + r.fat, cost: s.cost + r.cost }), { kcal: 0, protein: 0, carbs: 0, fat: 0, cost: 0 });
  return { rows, tot, withoutMacros };
}

// Report 2: Verbrauch je Zutat (Menge und Kosten)
function matRepTopIngredients(sinceStr) {
  const acc = new Map();
  let total = 0;
  matRepConsumptionDocs(sinceStr).forEach(d => (d.items || []).forEach(l => {
    const key = l.foodId || l.materialId || l.foodName || '?';
    if (!acc.has(key)) acc.set(key, { key, name: l.foodName || key, unit: l.unit === 'ml' ? 'ml' : 'g', qty: 0, cost: 0 });
    const r = acc.get(key);
    r.qty += Math.abs(Number(l.quantityGrams) || 0);
    const c = matRepLineCost(l);
    r.cost += c;
    total += c;
  }));
  const rows = [...acc.values()].sort((a, b) => b.cost - a.cost || b.qty - a.qty);
  return { rows, total };
}

// Report 3: Lagerwert je Artikel, Reichweite aus dem Verbrauch der letzten 30 Tage
function matRepStockValue() {
  const since30 = typeof invDaysAgoStr === 'function' ? invDaysAgoStr(30) : '0000-00-00';
  const cons = new Map();
  matRepConsumptionDocs(since30).forEach(d => (d.items || []).forEach(l => {
    const k = l.foodId;
    if (k) cons.set(k, (cons.get(k) || 0) + Math.abs(Number(l.quantityGrams) || 0));
  }));
  let total = 0;
  const rows = Object.values(state.inventory || {})
    .filter(it => it && Number(it.currentGrams) > 0)
    .map(it => {
      const value = Number(it.totalValue) || 0;
      const perDay = (cons.get(it.foodId) || 0) / 30;
      total += value;
      return { key: it.foodId, name: it.name || it.foodId, unit: it.unit === 'ml' ? 'ml' : 'g', grams: Number(it.currentGrams) || 0, value, perDay, reach: perDay > 0 ? (Number(it.currentGrams) || 0) / perDay : null };
    })
    .sort((a, b) => b.value - a.value);
  return { rows, total, unvalued: rows.filter(r => !(r.value > 0)).length };
}

// ---------- Darstellung ----------
function matRepDateLabel(s) {
  const d = new Date(s + 'T12:00:00');
  const wd = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d.getDay()];
  return `${wd} ${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;
}

function matRepLinkRow(r, right, sub) {
  const open = state.inventory && state.inventory[r.key];
  const inner = `
      <span class="min-w-0"><span class="block text-zinc-200 truncate">${invEsc(r.name)}</span>${sub ? `<span class="block text-[10px] text-zinc-500">${sub}</span>` : ''}</span>
      <span class="font-semibold text-white shrink-0 text-right">${right}</span>`;
  const cls = 'w-full flex items-center justify-between gap-2 py-1.5 border-t border-zinc-800 text-left text-[11px]';
  return open
    ? `<button type="button" onclick="invOpenItem('${invEsc(r.key)}')" class="${cls}">${inner}</button>`
    : `<div class="${cls}">${inner}</div>`;
}

function matRenderReport() {
  if (typeof matEnsureState === 'function') matEnsureState();
  const since = invDaysAgoStr(matRepDays - 1);
  const daily = matRepDaily(since);
  const top = matRepTopIngredients(since);
  const stock = matRepStockValue();
  const card = (title, inner, hint = '') => `
    <section class="rounded-2xl bg-card border border-border p-3 space-y-2">
      <div class="flex items-baseline justify-between gap-2"><div class="text-xs font-semibold text-white">${title}</div>${hint ? `<div class="text-[10px] text-zinc-500">${hint}</div>` : ''}</div>
      ${inner}
    </section>`;
  const seg = d => `<button type="button" onclick="matRepSet(${d})" class="flex-1 py-1 rounded-lg text-[11px] font-semibold transition ${matRepDays === d ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'}">${d} Tage</button>`;
  const perLabel = `letzte ${matRepDays} Tage`;
  const n = daily.rows.length;

  // 1. Verbrauch je Tag
  const maxKcal = Math.max(1, ...daily.rows.map(r => r.kcal));
  const dayRows = daily.rows.slice(0, 31).map(r => `
      <div class="py-1.5 border-t border-zinc-800 text-[11px]">
        <div class="flex items-center justify-between gap-2"><span class="text-zinc-200">${matRepDateLabel(r.date)}</span><span class="text-white font-semibold">${r.kcal > 0 ? fmtNum(r.kcal, 0) + ' kcal' : '–'} · ${invEur(r.cost)}</span></div>
        <div class="h-1.5 rounded bg-zinc-800 mt-1 overflow-hidden"><div class="h-full bg-emerald-400/80" style="width:${Math.round((r.kcal / maxKcal) * 100)}%"></div></div>
        <div class="text-[10px] text-zinc-500 mt-0.5">E ${fmtNum(r.protein, 0)} g · KH ${fmtNum(r.carbs, 0)} g · F ${fmtNum(r.fat, 0)} g</div>
      </div>`).join('');
  const dailyHtml = n ? `
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="rounded-xl bg-zinc-900 border border-border py-1.5"><div class="text-[10px] text-zinc-500">Ø kcal / Tag</div><div class="text-xs font-bold text-white">${fmtNum(daily.tot.kcal / n, 0)}</div></div>
        <div class="rounded-xl bg-zinc-900 border border-border py-1.5"><div class="text-[10px] text-zinc-500">Ø Kosten / Tag</div><div class="text-xs font-bold text-white">${invEur(daily.tot.cost / n)}</div></div>
        <div class="rounded-xl bg-zinc-900 border border-border py-1.5"><div class="text-[10px] text-zinc-500">Kosten gesamt</div><div class="text-xs font-bold text-white">${invEur(daily.tot.cost)}</div></div>
      </div>
      ${dayRows}
      ${daily.rows.length > 31 ? `<div class="text-[10px] text-zinc-500">Es werden die letzten 31 Tage mit Buchungen gezeigt.</div>` : ''}
      <div class="text-[10px] text-zinc-500">Ø über ${n} Tage mit Buchungen${daily.withoutMacros ? ` · ${daily.withoutMacros} Beleg(e) ohne Nährwert-Snapshot (nur in den Kosten)` : ''}.</div>`
    : '<p class="text-[11px] text-zinc-500">Im Zeitraum keine Verbrauchsbelege.</p>';

  // 2. Top-Zutaten
  const topHtml = top.rows.length
    ? top.rows.slice(0, 15).map(r => matRepLinkRow(r, `${invEur(r.cost)}<span class="block text-[10px] font-normal text-zinc-500">${top.total > 0 ? Math.round((r.cost / top.total) * 100) : 0} %</span>`, invFmtGrams(r.qty, r.unit))).join('')
      + `<div class="text-[10px] text-zinc-500">Summe ${invEur(top.total)} aus ${top.rows.length} Zutaten.</div>`
    : '<p class="text-[11px] text-zinc-500">Im Zeitraum kein Verbrauch.</p>';

  // 3. Lagerwert
  const reachTxt = r => (r.reach === null ? 'kein Verbrauch (30 Tage)' : `reicht ~${r.reach >= 100 ? '100+' : Math.round(r.reach)} Tage`);
  const stockHtml = stock.rows.length
    ? stock.rows.slice(0, 25).map(r => matRepLinkRow(r, `${invEur(r.value)}`, `${invFmtGrams(r.grams, r.unit)} · ${reachTxt(r)}`)).join('')
      + `<div class="text-[10px] text-zinc-500">${stock.rows.length > 25 ? `Top 25 von ${stock.rows.length} Artikeln. ` : ''}${stock.unvalued ? `${stock.unvalued} Artikel ohne Bewertung. ` : ''}Reichweite = Bestand ÷ Ø-Verbrauch der letzten 30 Tage.</div>`
    : '<p class="text-[11px] text-zinc-500">Kein Bestand vorhanden.</p>';

  return `
    <div class="space-y-3">
      <div class="flex gap-1 bg-zinc-900 border border-border rounded-xl p-1">${seg(7)}${seg(30)}${seg(90)}</div>
      ${card('Verbrauch je Tag', dailyHtml, perLabel)}
      ${card('Top-Zutaten nach Kosten', topHtml, perLabel)}
      ${card(`Lagerwert ${invEur(stock.total)}`, stockHtml, 'aktuell')}
      <p class="text-[10px] text-zinc-500">Aus den Materialbelegen (feste Ist-Werte zum Buchungszeitpunkt). Stornierte Belege und Vorkochen zählen nicht als Verbrauch.</p>
    </div>`;
}
