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
  return (state.materialDocuments || []).filter(d => matRepIsConsumption(d) && String(d.postingDate || '') >= sinceStr && !(typeof nfIsNonFoodDoc === 'function' && nfIsNonFoodDoc(d)));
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
    .filter(it => it && (typeof invIsActiveItem !== 'function' || invIsActiveItem(it)) && Number(it.currentGrams) > 0)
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
      <span class="min-w-0 flex-1"><span class="block text-[15px] sm:text-sm font-medium text-zinc-100 leading-snug break-words line-clamp-2 lg:truncate">${invEsc(r.name)}</span>${sub ? `<span class="block text-xs text-slate-400 mt-0.5">${sub}</span>` : ''}</span>
      <span class="text-sm font-semibold tabular-nums text-white shrink-0 text-right">${right}</span>`;
  const cls = 'w-full flex items-center justify-between gap-3 py-3 border-t border-white/[0.06] hover:bg-white/[0.03] px-1 -mx-1 rounded-lg text-left transition-colors';
  return open
    ? `<button type="button" onclick="invOpenItem('${invEsc(r.key)}')" class="${cls}">${inner}</button>`
    : `<div class="${cls}">${inner}</div>`;
}

// Report 4: Rezeptkosten aus der Stückliste (aktueller Preis) und – falls vorgekocht – Vergleich mit den Kosten beim letzten Vorkochen.
// Ein Rezept-Stammsatz ist das ganze Rezept (1×); „je 100 g“ rechnet über das Gesamtgewicht der aufgelösten Zutaten.
function matRepRecipeCosts() {
  if (typeof matById !== 'function') return [];
  const prod = new Map(); // recipeId → letzter Vorkoch-Beleg (nicht storniert)
  (state.materialDocuments || []).forEach(d => {
    if (d.movementType !== 'PRODUCTION' || d.isReversed || !d.referenceId) return;
    const cur = prod.get(d.referenceId);
    if (!cur || String(d.postingDate || '') >= String(cur.postingDate || '')) prod.set(d.referenceId, d);
  });
  const rows = [];
  (state.recipes || []).forEach(rec => {
    const m = matRecipeMaterialOf(rec);
    if (!m || !matBomOf(m.id).length) return;
    let calc;
    try { calc = matCalc(m.id); } catch (e) { rows.push({ name: rec.name, error: e.message }); return; }
    const grams = matPortionGrams(m);
    const k = grams > 0 ? 100 / grams : 0;
    let co2 = 0;
    if (typeof co2CalcRecipeTotal === 'function') {
      try {
        const res = co2CalcRecipeTotal(rec, 1);
        co2 = res.totalKg;
      } catch (e) {}
    } else if (typeof co2EstimateGrams === 'function' && typeof matFlatten === 'function') {
      try {
        matFlatten(m.id, 1).forEach(flat => {
          const rm = typeof matById === 'function' ? matById(flat.materialId) : null;
          const inv = rm && typeof matInvItem === 'function' ? matInvItem(rm) : (rm && rm.invKey ? state.inventory[rm.invKey] : null);
          const us = typeof matUnitSize === 'function' ? matUnitSize(rm, inv) : (Number(inv && inv.unitSize) || 0);
          const est = co2EstimateGrams((rm && rm.name) || '', (inv && inv.category) || '', flat.unit || (rm && rm.baseUnit) || 'g', flat.quantity, undefined, us);
          if (est) co2 += est.kg;
        });
      } catch (e) {}
    }
    const row = {
      id: rec.id, name: rec.name, grams, complete: !!calc.complete, missing: calc.missing || [], estimated: calc.estimated || [],
      cost: calc.cost, co2, kcal: calc.macros.kcal, protein: calc.macros.protein, carbs: calc.macros.carbs, fat: calc.macros.fat,
      cost100: calc.cost * k, kcal100: calc.macros.kcal * k, protein100: calc.macros.protein * k,
      proteinPerEur: calc.cost > 0 ? calc.macros.protein / calc.cost : null,
      kcalPerEur: calc.cost > 0 ? calc.macros.kcal / calc.cost : null,
      lastProd: null
    };
    const d = prod.get(rec.id);
    if (d && grams > 0) {
      const inflow = (d.items || []).find(l => Number(l.quantityGrams) > 0);
      const made = inflow ? Number(inflow.quantityGrams) / grams : 0; // Anzahl Rezepte (1×)
      const spent = (d.items || []).filter(l => Number(l.quantityGrams) < 0).reduce((s, l) => s + matRepLineCost(l), 0);
      if (made > 0 && spent > 0) row.lastProd = { date: d.postingDate, cost: spent / made, diff: calc.cost > 0 ? calc.cost - spent / made : null };
    }
    rows.push(row);
  });
  return rows.sort((a, b) => (b.cost100 || 0) - (a.cost100 || 0));
}

// Report 5: Einkauf vs. Verbrauch je Artikel (Mengenbilanz). Verbrauch = Küche + Direktverzehr + Zutaten fürs Vorkochen;
// Inventur = Korrekturbuchungen (ohne Anfangsbestand). Rezeptvorräte (rec-…) bleiben außen vor.
function matRepPurchaseVsUse(sinceStr) {
  const acc = new Map();
  const get = l => {
    const key = l.foodId || l.foodName || '?';
    if (!acc.has(key)) acc.set(key, { key, name: l.foodName || key, unit: typeof invNormUnit === 'function' ? invNormUnit(l.unit) : (l.unit === 'ml' ? 'ml' : 'g'), buy: 0, buyVal: 0, use: 0, useVal: 0, adj: 0, adjVal: 0 });
    return acc.get(key);
  };
  const skip = l => String(l.foodId || '').startsWith(typeof MAT_RECIPE_STOCK_PREFIX === 'string' ? MAT_RECIPE_STOCK_PREFIX : 'rec-');
  (state.materialDocuments || []).forEach(d => {
    if (d.isReversed || d.movementType === 'REVERSAL' || d.opening || String(d.postingDate || '') < sinceStr) return;
    (d.items || []).forEach(l => {
      if (skip(l)) return;
      const q = Number(l.quantityGrams) || 0;
      if (d.movementType === 'GR_PURCHASE' && q > 0) { const r = get(l); r.buy += q; r.buyVal += Math.abs(Number(l.totalValue) || 0); }
      else if ((d.movementType === 'GI_CONSUMPTION' || d.movementType === 'DIRECT_CONSUMPTION' || d.movementType === 'PRODUCTION') && q < 0) { const r = get(l); r.use += -q; r.useVal += matRepLineCost(l); }
      else if (d.movementType === 'INV_ADJUSTMENT') { const r = get(l); r.adj += q; r.adjVal += Number(l.totalValue) || 0; }
    });
  });
  const rows = [...acc.values()].map(r => ({ ...r, saldo: r.buy - r.use + r.adj })).filter(r => r.buy || r.use || r.adj);
  const tot = rows.reduce((s, r) => ({ buyVal: s.buyVal + r.buyVal, useVal: s.useVal + r.useVal, adjVal: s.adjVal + r.adjVal }), { buyVal: 0, useVal: 0, adjVal: 0 });
  rows.sort((a, b) => b.buyVal - a.buyVal || b.useVal - a.useVal);
  return { rows, tot };
}

// Report 6: CO₂-Fußabdruck aus Verbrauchsbelegen (GI_CONSUMPTION + DIRECT_CONSUMPTION)
function matRepConsumptionCo2(sinceStr) {
  if (typeof co2EstimateGrams !== 'function' || typeof CO2_ACTIVITIES === 'undefined') return null;
  const byAct = {};
  const days = new Set();
  let totalKg = 0;
  let allFromDb = true;
  matRepConsumptionDocs(sinceStr).forEach(d => {
    (d.items || []).forEach(l => {
      const inv = l.foodId ? state.inventory[l.foodId] : null;
      const est = co2EstimateGrams(l.foodName || '', (inv && inv.category) || '', l.unit || 'g', l.quantityGrams, d.postingDate, inv && inv.unitSize);
      if (!est || est.kg <= 0) return;
      if (!est.fromDb) allFromDb = false;
      totalKg += est.kg;
      days.add(d.postingDate);
      byAct[est.activityType] = (byAct[est.activityType] || 0) + est.kg;
    });
  });
  const rows = Object.keys(byAct).map(id => ({ id, label: CO2_ACTIVITIES[id].short, kg: byAct[id] })).sort((a, b) => b.kg - a.kg);
  return { totalKg, days: days.size, rows, allFromDb };
}

// Liefert die Karten als HTML-Teile; die Seite „Reporting“ (lager.js, invRenderReport) setzt sie zusammen.
// card = Kartenhelfer der Seite (title, inner, hint), damit alle Karten gleich aussehen.
function matRepSections(card, balanceSince, balanceLabel) {
  if (typeof matEnsureState === 'function') matEnsureState();
  const since = invDaysAgoStr(matRepDays - 1);
  const daily = matRepDaily(since);
  const top = matRepTopIngredients(since);
  const stock = matRepStockValue();
  const seg = d => `<button type="button" onclick="matRepSet(${d})" class="flex-1 min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold transition ${matRepDays === d ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'}">${d} Tage</button>`;
  const perLabel = `letzte ${matRepDays} Tage`;
  const n = daily.rows.length;

  // 1. Verbrauch je Tag
  const maxKcal = Math.max(1, ...daily.rows.map(r => r.kcal));
  const dayRows = daily.rows.slice(0, 31).map(r => `
      <div class="py-2.5 border-t border-white/[0.06] text-xs">
        <div class="flex items-center justify-between gap-2"><span class="text-zinc-200 font-medium">${matRepDateLabel(r.date)}</span><span class="text-white font-semibold tabular-nums">${r.kcal > 0 ? fmtNum(r.kcal, 0) + ' kcal' : '–'} · ${invEur(r.cost)}</span></div>
        <div class="h-2 rounded-full bg-zinc-800 mt-1.5 overflow-hidden"><div class="h-full rounded-full bg-cyan-400/80" style="width:${Math.round((r.kcal / maxKcal) * 100)}%"></div></div>
        <div class="text-xs text-slate-400 mt-1 tabular-nums">E ${fmtNum(r.protein, 0)} g · KH ${fmtNum(r.carbs, 0)} g · F ${fmtNum(r.fat, 0)} g</div>
      </div>`).join('');
  const dailyHtml = n ? `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
        <div class="rounded-xl bg-zinc-900 border border-border p-3"><div class="text-xs text-slate-400">Ø kcal / Tag</div><div class="text-lg font-bold tabular-nums text-white mt-0.5">${fmtNum(daily.tot.kcal / n, 0)}</div></div>
        <div class="rounded-xl bg-zinc-900 border border-border p-3"><div class="text-xs text-slate-400">Ø Kosten / Tag</div><div class="text-lg font-bold tabular-nums text-white mt-0.5">${invEur(daily.tot.cost / n)}</div></div>
        <div class="rounded-xl bg-zinc-900 border border-border p-3"><div class="text-xs text-slate-400">Kosten gesamt</div><div class="text-lg font-bold tabular-nums text-cyan-300 mt-0.5">${invEur(daily.tot.cost)}</div></div>
      </div>
      ${dayRows}
      ${daily.rows.length > 31 ? `<div class="text-xs text-slate-400">${typeof t === 'function' ? t('mr.last31') : 'Es werden die letzten 31 Tage mit Buchungen gezeigt.'}</div>` : ''}
      <div class="text-xs text-slate-400">${typeof t === 'function' ? t('mr.avgOverDays', { n, extra: daily.withoutMacros ? t('mr.noMacroSnap', { count: daily.withoutMacros }) : '' }) : `Ø über ${n} Tage mit Buchungen${daily.withoutMacros ? ` · ${daily.withoutMacros} Beleg(e) ohne Nährwert-Snapshot (nur in den Kosten)` : ''}.`}</div>`
    : `<p class="text-xs text-slate-400">${typeof t === 'function' ? t('mr.noConsDocs') : 'Im Zeitraum keine Verbrauchsbelege.'}</p>`;

  // 2. Top-Zutaten
  const topHtml = top.rows.length
    ? top.rows.slice(0, 15).map(r => matRepLinkRow(r, `${invEur(r.cost)}<span class="block text-[10px] font-normal text-zinc-500">${top.total > 0 ? Math.round((r.cost / top.total) * 100) : 0} %</span>`, invFmtGrams(r.qty, r.unit))).join('')
      + `<div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('mr.sumIng', { sum: invEur(top.total), count: top.rows.length }) : `Summe ${invEur(top.total)} aus ${top.rows.length} Zutaten.`}</div>`
    : `<p class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('mr.noCons') : 'Im Zeitraum kein Verbrauch.'}</p>`;

  // 3. Lagerwert
  const reachTxt = r => (r.reach === null ? (typeof t === 'function' ? t('mr.reachNone') : 'kein Verbrauch (30 Tage)') : (typeof t === 'function' ? t('mr.reachDays', { days: r.reach >= 100 ? '100+' : Math.round(r.reach) }) : `reicht ~${r.reach >= 100 ? '100+' : Math.round(r.reach)} Tage`));
  const stockHtml = stock.rows.length
    ? stock.rows.slice(0, 25).map(r => matRepLinkRow(r, `${invEur(r.value)}`, `${invFmtGrams(r.grams, r.unit)} · ${reachTxt(r)}`)).join('')
      + `<div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('mr.stockFoot', { top: stock.rows.length > 25 ? t('mr.stockTop', { count: stock.rows.length }) : '', unval: stock.unvalued ? t('mr.stockUnval', { count: stock.unvalued }) : '' }) : `${stock.rows.length > 25 ? `Top 25 von ${stock.rows.length} Artikeln. ` : ''}${stock.unvalued ? `${stock.unvalued} Artikel ohne Bewertung. ` : ''}Reichweite = Bestand ÷ Ø-Verbrauch der letzten 30 Tage.`}</div>`
    : `<p class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('mr.noStock') : 'Kein Bestand vorhanden.'}</p>`;

  // 4. Rezeptkosten
  const rcs = matRepRecipeCosts();
  const recHtml = rcs.length
    ? rcs.slice(0, 30).map(r => {
      if (r.error) return `<div class="py-1.5 border-t border-zinc-800 text-[11px] text-rose-300">${invEsc(r.name)}: ${invEsc(r.error)}</div>`;
      const lp = r.lastProd;
      const cmp = lp && lp.diff !== null ? ` · vorgekocht ${lp.date.split('-').reverse().join('.')} ${invEur(lp.cost)} (${lp.diff >= 0 ? '+' : '−'}${invEur(Math.abs(lp.diff))} seitdem)` : '';
      return `
      <div class="py-2.5 border-t border-white/[0.06] text-xs space-y-0.5">
        <div class="flex items-start justify-between gap-3"><span class="text-zinc-100 font-medium text-[15px] sm:text-sm leading-snug break-words line-clamp-2 lg:truncate">${invEsc(r.name)}</span><span class="${r.cost > 0 ? 'text-white' : 'text-cyan-300'} font-semibold tabular-nums shrink-0">${r.cost > 0 ? (r.complete ? ((r.estimated || []).length ? '≈ ' : '') + invEur(r.cost) : '≥ ' + invEur(r.cost)) : (typeof t === 'function' ? t('mr.noPrice') : 'kein Preis')}</span></div>
        ${r.complete ? '' : `<div class="text-xs text-cyan-300/90">${typeof t === 'function' ? t('mr.priceMissing', { list: r.missing.map(invEsc).join(', ') }) : `Preis fehlt für: ${r.missing.map(invEsc).join(', ')}`}</div>`}
        ${(r.estimated || []).length ? `<div class="text-xs text-sky-300/90">${typeof t === 'function' ? t('mr.priceEst', { list: r.estimated.map(invEsc).join(', ') }) : `≈ Näherungspreis für: ${r.estimated.map(invEsc).join(', ')} (wird bei Bon oder Zugang ersetzt)`}</div>` : ''}
        <div class="text-xs text-slate-400 tabular-nums">${typeof t === 'function' ? t('mr.per100', { kcal: fmtNum(r.kcal100, 0), p: fmtNum(r.protein100, 1), cost: invEur(r.cost100), ppe: r.proteinPerEur ? ` · ${fmtNum(r.proteinPerEur, 0)} g P/€` : '', co2: r.co2 > 0 ? ` · ${fmtNum(r.co2, 2)} kg CO₂e` : '', cmp }) : `je 100 g: ${fmtNum(r.kcal100, 0)} kcal · E ${fmtNum(r.protein100, 1)} g · ${invEur(r.cost100)}${r.proteinPerEur ? ` · ${fmtNum(r.proteinPerEur, 0)} g Eiweiß je €` : ''}${r.co2 > 0 ? ` · ${fmtNum(r.co2, 2)} kg CO₂e` : ''}${cmp}`}</div>
      </div>`;
    }).join('') + `<div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('mr.recFoot', { count: rcs.length, incomp: rcs.some(r => r.complete === false) ? t('mr.recIncomp') : '' }) : `Kosten je Rezept (1×, ${rcs.length} Rezepte) zum aktuellen Ø-Preis der Zutaten, sortiert nach Preis je 100 g.${rcs.some(r => r.complete === false) ? ' „≥“ = mindestens eine Zutat ohne Preis, Kosten unvollständig.' : ''}`}</div>`
    : `<p class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('mr.noRecBom') : 'Noch keine Rezepte mit Stückliste.'}</p>`;

  const nMiss = typeof matPriceMissing === 'function' ? matPriceMissing().length : 0;
  const nEst = typeof matPriceEstimatedCount === 'function' ? matPriceEstimatedCount() : 0;
  const busy = typeof matPriceBusy !== 'undefined' && matPriceBusy;
  const priceBar = (nMiss || nEst) ? `
    <section class="rounded-2xl bg-card border border-border p-3 space-y-2">
      <div class="text-[11px] text-zinc-300">${nMiss ? (typeof t === 'function' ? t('mr.missingCount', { n: nMiss }) : `<b class="text-cyan-300">${nMiss}</b> Zutat${nMiss === 1 ? '' : 'en'} in Rezepten ohne Preis`) : (typeof t === 'function' ? t('mr.allPriced') : 'Alle Zutaten haben einen Preis')}${nEst ? (typeof t === 'function' ? t('mr.estCount', { n: nEst }) : ` · ${nEst} mit Näherungspreis`) : ''}</div>
      ${nMiss ? `<button type="button" onclick="matPriceFillRun()" ${busy ? 'disabled' : ''} class="w-full py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-zinc-950 font-semibold text-[11px] transition">${busy ? (typeof t === 'function' ? t('mr.fillRunning') : 'Suche läuft …') : (typeof t === 'function' ? t('mr.fillBtn') : 'Fehlende Preise ergänzen (Näherung)')}</button>` : ''}
      <div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('mr.fillHint') : 'Näherung: Open Prices (bei Barcode), sonst typischer Supermarkt-Preis per KI. Echte Preise aus Bon, Zugang oder Bewertung ersetzen sie automatisch.'}</div>
    </section>` : '';

  // 5. Einkauf vs. Verbrauch
  const pv = balanceSince ? matRepPurchaseVsUse(balanceSince) : { rows: [], tot: { buyVal: 0, useVal: 0, adjVal: 0 } };
  const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '±');
  const pvHtml = pv.rows.length
    ? `<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
        <div class="rounded-xl bg-zinc-900 border border-border p-3"><div class="text-xs text-slate-400">Einkauf</div><div class="text-lg font-bold tabular-nums text-sky-300 mt-0.5">${invEur(pv.tot.buyVal)}</div></div>
        <div class="rounded-xl bg-zinc-900 border border-border p-3"><div class="text-xs text-slate-400">Verbrauch</div><div class="text-lg font-bold tabular-nums text-cyan-300 mt-0.5">${invEur(pv.tot.useVal)}</div></div>
        <div class="rounded-xl bg-zinc-900 border border-border p-3"><div class="text-xs text-slate-400">Inventur</div><div class="text-lg font-bold tabular-nums ${pv.tot.adjVal < 0 ? 'text-rose-300' : 'text-white'} mt-0.5">${pv.tot.adjVal < 0 ? '−' : pv.tot.adjVal > 0 ? '+' : ''}${invEur(Math.abs(pv.tot.adjVal))}</div></div>
      </div>`
      + pv.rows.slice(0, 20).map(r => matRepLinkRow(r, `${sgn(r.saldo)}${invFmtGrams(Math.abs(r.saldo), r.unit)}`,
        `Einkauf ${invFmtGrams(r.buy, r.unit)} · Verbrauch ${invFmtGrams(r.use, r.unit)}${r.adj ? ` · Inventur ${r.adj > 0 ? '+' : '−'}${invFmtGrams(Math.abs(r.adj), r.unit)}` : ''}`)).join('')
      + `<div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('mr.pvFoot', { top: pv.rows.length > 20 ? t('mr.pvTop', { count: pv.rows.length }) : '' }) : `${pv.rows.length > 20 ? `Top 20 von ${pv.rows.length} Artikeln nach Einkaufswert. ` : ''}Saldo = Einkauf − Verbrauch ± Inventur, also die Bestandsänderung im Zeitraum. Verbrauch enthält Zutaten fürs Vorkochen.`}</div>`
    : `<p class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('mr.pvEmpty') : 'Im Zeitraum keine Einkaufs- oder Verbrauchsbelege.'}</p>`;

  // 6. CO₂-Verbrauch
  const co2 = matRepConsumptionCo2(since);
  const co2Html = co2 && co2.totalKg > 0
    ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-center">
        <div class="rounded-xl bg-zinc-900 border border-border p-3"><div class="text-xs text-slate-400">Verbrauch gesamt</div><div class="text-lg font-bold tabular-nums text-cyan-300 mt-0.5">${fmtNum(co2.totalKg, 2)} kg CO₂e</div></div>
        <div class="rounded-xl bg-zinc-900 border border-border p-3"><div class="text-xs text-slate-400">Ø / Tag</div><div class="text-lg font-bold tabular-nums text-white mt-0.5">${fmtNum(co2.days ? co2.totalKg / co2.days : 0, 2)} kg CO₂e</div></div>
      </div>`
      + co2.rows.map(r => `<div class="flex items-center justify-between py-2.5 border-t border-white/[0.06] text-xs"><span class="text-zinc-200 font-medium">${invEsc(r.label)}</span><span class="text-white font-semibold tabular-nums">${fmtNum(r.kg, 2)} kg <span class="font-normal text-slate-400">(${Math.round((r.kg / co2.totalKg) * 100)} %)</span></span></div>`).join('')
      + `<div class="text-[10px] text-zinc-500">${co2.allFromDb ? (typeof t === 'function' ? t('mr.co2FromDb') : 'Berechnet mit Stash-Emissionsfaktoren.') : (typeof t === 'function' ? t('mr.co2Fallback') : 'Berechnet mit Richtwerten (bei Stash-Login automatisch mit emission_factors).')}</div>`
      + (typeof isModuleEnabled === 'function' && isModuleEnabled('co2') && typeof co2OpenJournalModal === 'function'
        ? `<button type="button" onclick="co2OpenJournalModal()" class="w-full py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-cyan-500/30 text-cyan-300 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5">${uiIcon('bookOpen', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('mr.co2JournalBtn') : 'CO₂-Belegjournal öffnen'}</span></button>`
        : '')
      + (typeof co2OpenCorrectionModal === 'function'
        ? `<button type="button" onclick="co2OpenCorrectionModal()" class="w-full py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5">${uiIcon('wrench', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('mr.co2CorrBtn') : 'CO₂e-Korrekturlauf (Vorschau)'}</span></button>`
        : '')
    : `<p class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('mr.co2Empty') : 'Im Zeitraum keine CO₂-relevanten Verbrauchsbelege.'}</p>`
      + (typeof co2OpenCorrectionModal === 'function'
        ? `<button type="button" onclick="co2OpenCorrectionModal()" class="w-full mt-2 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5">${uiIcon('wrench', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('mr.co2CorrBtn') : 'CO₂e-Korrekturlauf (Vorschau)'}</span></button>`
        : '');

  return {
    period: `<div class="flex gap-1 bg-zinc-900 border border-border rounded-xl p-1">${seg(7)}${seg(30)}${seg(90)}</div>`,
    daily: card(typeof t === 'function' ? t('mr.cardDaily') : 'Verbrauch je Tag', dailyHtml, perLabel),
    co2: co2 ? card(`<span class="inline-flex items-center gap-1.5">${uiIcon('leaf', 'w-3.5 h-3.5 text-emerald-400')}<span>${typeof t === 'function' ? t('mr.cardCo2') : 'CO₂-Fußabdruck (Verbrauch)'}</span></span>`, co2Html, perLabel) : '',
    top: card(typeof t === 'function' ? t('mr.cardTop') : 'Top-Zutaten nach Kosten', topHtml, perLabel),
    stock: card(typeof t === 'function' ? t('mr.cardStock', { val: invEur(stock.total) }) : `Lagerwert ${invEur(stock.total)}`, stockHtml, typeof t === 'function' ? t('mr.cardStockSub') : 'aktuell'),
    recipes: priceBar + card(typeof t === 'function' ? t('mr.cardRec') : 'Rezeptkosten', recHtml, typeof t === 'function' ? t('mr.cardRecSub') : 'aktueller Preis'),
    balance: card(typeof t === 'function' ? t('mr.cardBalance') : 'Einkauf vs. Verbrauch je Artikel', pvHtml, balanceLabel || '')
  };
}
