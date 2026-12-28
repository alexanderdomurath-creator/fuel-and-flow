// =====================================================================
// Rezept-Kalkulation (CO-PC, wird nach materials*.js geladen)
//  - Portionskosten aus der Stückliste (matCalc, aktuelle Ø-Preise des Lagers; Näherungspreise als „≈“)
//  - Zubereitungszeit als Leistungsart (Verrechnungssatz €/h) → Vollkosten je Portion
//  - Benchmark gegen Fremdbezug (Restaurant/Lieferdienst) inkl. „Stundenlohn“ der Eigenproduktion
//  - Preisentwicklung: Portionskosten der letzten Monate aus echten Einkaufspreisen (GR_PURCHASE) + stärkste Zutatenänderungen
// Nur Anzeige: bucht nichts, ändert keinen Bestand. Eigene Einstellungen liegen in state.settings.recipeCosting
// ({ timeRate: €/h, market: { [recipeId]: €/Portion } }) und werden nur beim Ändern geschrieben (abwärtskompatibel, nie beim Rendern).
// Annahme: Ein Rezept (1×) = eine Portion; die Skalierung der Detailseite vervielfacht die Zutaten, nicht die Kochzeit.
// =====================================================================

function rcCfg() {
  const c = (state.settings && state.settings.recipeCosting) || {};
  return { rate: Number(c.timeRate) > 0 ? Number(c.timeRate) : 0, market: c.market && typeof c.market === 'object' ? c.market : {} };
}

function rcParse(v) {
  const n = parseFloat(String(v == null ? '' : v).replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
}

function rcSetRate(v) {
  state.settings = state.settings || {};
  const c = state.settings.recipeCosting = state.settings.recipeCosting || {};
  const n = rcParse(v);
  if (n > 0) c.timeRate = n; else delete c.timeRate;
  saveState();
  render();
}

function rcSetMarket(recipeId, v) {
  state.settings = state.settings || {};
  const c = state.settings.recipeCosting = state.settings.recipeCosting || {};
  c.market = c.market && typeof c.market === 'object' ? c.market : {};
  const n = rcParse(v);
  if (n > 0) c.market[recipeId] = n; else delete c.market[recipeId];
  saveState();
  render();
}

// Kosten je Portion (1×) mit Zutatenaufschlüsselung; null ohne Stückliste. Ergebnis je Rezept für den aktuellen State-Stand gecacht.
const rcCache = { stamp: null, map: new Map() };
function rcCalcRecipe(rec) {
  if (!rec || typeof matRecipeMaterialOf !== 'function') return null;
  if (rcCache.stamp !== state._updatedAt) { rcCache.stamp = state._updatedAt; rcCache.map = new Map(); }
  if (rcCache.map.has(rec.id)) return rcCache.map.get(rec.id);
  let out = null;
  try {
    const m = matRecipeMaterialOf(rec);
    const bom = m ? matBomOf(m.id) : [];
    if (m && bom.length) {
      const total = matCalc(m.id);
      const lines = bom.map(b => {
        const c = matById(b.componentMaterialId);
        if (!c) return null;
        const r = matCalc(c.id);
        const invItem = typeof matInvItem === 'function' ? matInvItem(c) : null;
        const us = typeof matUnitSize === 'function' ? matUnitSize(c, invItem) : 0;
        const bUnit = b.unit || c.baseUnit || 'g';
        const conv = typeof matConvertQty === 'function' ? matConvertQty(b.quantity, bUnit, c.baseUnit, us) : (Number(b.quantity) || 0);
        const f = conv !== null ? conv / (c.yieldQuantity || 1) : 0;
        return { name: c.name, qty: Number(b.quantity) || 0, unit: bUnit, cost: r.cost * f, estimated: (r.estimated || []).length > 0, missing: !r.complete || conv === null };
      }).filter(Boolean).sort((a, b) => b.cost - a.cost);
      out = { cost: total.cost, complete: !!total.complete, missing: total.missing || [], estimated: total.estimated || [], lines, protein: total.macros ? Number(total.macros.protein) || 0 : 0, kcal: total.macros ? Number(total.macros.kcal) || 0 : 0 };
    }
  } catch (e) { out = null; }
  rcCache.map.set(rec.id, out);
  return out;
}

// ---------- Preisentwicklung aus Einkaufsbelegen ----------
function rcMonthEnds(n) {
  const out = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear(), mo = d.getMonth();
    const last = new Date(y, mo + 1, 0).getDate();
    const key = `${y}-${String(mo + 1).padStart(2, '0')}`;
    const isCur = i === 0;
    const end = isCur ? `${key}-${String(now.getDate()).padStart(2, '0')}` : `${key}-${String(last).padStart(2, '0')}`;
    out.push({ key, end, label: d.toLocaleDateString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { month: 'short' }).replace('.', '') });
  }
  return out;
}

function rcHistory(rec, months = 6) {
  try {
    const m = matRecipeMaterialOf(rec);
    if (!m) return null;
    // RAW-Zutaten je Portion (Mengen zusammengefasst)
    const qtyBy = new Map();
    matFlatten(m.id, 1).forEach(l => qtyBy.set(l.materialId, (qtyBy.get(l.materialId) || 0) + (Number(l.quantity) || 0)));
    const comps = [...qtyBy.keys()].map(id => matById(id)).filter(Boolean);
    if (!comps.length) return null;
    const keyMap = new Map();
    comps.forEach(c => [c.id, c.invKey, matSlug(c.name)].filter(Boolean).forEach(k => keyMap.set(k, c.id)));
    const idx = new Map(); // materialId → [{ date, ppg }] aufsteigend
    (state.materialDocuments || []).forEach(d => {
      if (d.isReversed || d.movementType !== 'GR_PURCHASE') return;
      const date = String(d.postingDate || '').slice(0, 10);
      if (!date) return;
      (d.items || []).forEach(l => {
        const q = Number(l.quantityGrams) || 0, v = Math.abs(Number(l.totalValue) || 0);
        if (!(q > 0) || !(v > 0) || l.free) return;
        const mid = keyMap.get(l.materialId) || keyMap.get(l.foodId);
        if (!mid) return;
        if (!idx.has(mid)) idx.set(mid, []);
        idx.get(mid).push({ date, ppg: v / q });
      });
    });
    idx.forEach(a => a.sort((x, y) => x.date.localeCompare(y.date)));
    const priceAt = (mid, end) => {
      const a = idx.get(mid);
      if (!a) return null;
      let p = null;
      for (const e of a) { if (e.date <= end) p = e.ppg; else break; }
      return p;
    };
    const series = rcMonthEnds(months).map(me => {
      let cost = 0;
      for (const [mid, q] of qtyBy) {
        const p = priceAt(mid, me.end);
        if (p == null) return { ...me, cost: null };
        cost += q * p;
      }
      return { ...me, cost };
    });
    // stärkste Preisänderungen je Zutat (erster vs. letzter Einkauf, je 100 g/ml)
    const changes = [];
    idx.forEach((a, mid) => {
      if (a.length < 2) return;
      const first = a[0], last = a[a.length - 1];
      if (first.date === last.date) return;
      const pct = (last.ppg - first.ppg) / first.ppg;
      changes.push({ name: (matById(mid) || {}).name || '?', from: first.ppg * 100, to: last.ppg * 100, pct, since: first.date });
    });
    changes.sort((x, y) => Math.abs(y.pct) - Math.abs(x.pct));
    return { series, changes: changes.filter(c => Math.abs(c.pct) >= 0.03).slice(0, 3) };
  } catch (e) { return null; }
}

function rcSparkline(series) {
  const pts = series.map((s, i) => ({ i, v: s.cost })).filter(p => p.v != null);
  if (pts.length < 2) return '';
  const W = 240, H = 44, pad = 4;
  const min = Math.min(...pts.map(p => p.v)), max = Math.max(...pts.map(p => p.v));
  const span = max - min || 1;
  const x = i => pad + (i / Math.max(1, series.length - 1)) * (W - 2 * pad);
  const y = v => H - pad - ((v - min) / span) * (H - 2 * pad);
  const line = pts.map(p => `${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const dots = pts.map(p => `<circle cx="${x(p.i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="2.2" fill="#22d3ee"><title>${escapeHtmlAttr(series[p.i].label)}: ${invEur(p.v)}</title></circle>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="w-full h-11" role="img" aria-label="${typeof t === 'function' ? t('rc.chartAria') : 'Verlauf der Portionskosten'}"><polyline points="${line}" fill="none" stroke="#22d3ee" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>${dots}</svg>`;
}

// ---------- Darstellung ----------
function rcListChip(rec) {
  if (typeof isModuleEnabled === 'function' && !isModuleEnabled('recipeCosting')) return '';
  const c = rcCalcRecipe(rec);
  const ov = typeof calculateRecipeOverhead === 'function' ? calculateRecipeOverhead(rec, 1) : { totalCostEur: 0 };
  const total = (c ? c.cost : 0) + (ov.totalCostEur || 0);
  if (!(total > 0)) return '';
  const approx = c && (!c.complete || c.estimated.length > 0);
  const perSuffix = typeof t === 'function' ? t('rc.perPortionChip') : '/Portion';
  return ` · ${approx ? '≈ ' : ''}${invEur(total)}${perSuffix}`;
}

function rcRenderCard(rec, scale) {
  if (typeof isModuleEnabled === 'function' && !isModuleEnabled('recipeCosting')) return '';
  const calc = rcCalcRecipe(rec);
  const ov = typeof calculateRecipeOverhead === 'function' ? calculateRecipeOverhead(rec, 1) : { totalCostEur: 0, totalCo2g: 0, breakdown: [] };
  const hasOverhead = ov.breakdown.length > 0;
  if (!calc && !hasOverhead) return '';
  const c = calc || { cost: 0, complete: true, missing: [], estimated: [], lines: [], protein: 0, kcal: 0 };
  const cfg = rcCfg();
  scale = Math.max(0.25, Number(scale) || 1);
  const mins = Math.max(0, Number(rec.prepMinutes) || 0);
  const approx = !c.complete || c.estimated.length > 0;
  const overheadCost = ov.totalCostEur || 0;
  const timeCost = cfg.rate > 0 && mins > 0 ? (mins / 60) * cfg.rate : 0;
  const timePerPortion = timeCost / scale;                  // Kochzeit fällt einmal je Zubereitung an
  const full = c.cost + overheadCost + timePerPortion;
  const market = Number(cfg.market[rec.id]) || 0;
  const maxLine = Math.max(0.0001, ...c.lines.map(l => l.cost));
  const tile = (label, val, sub, cls = 'text-white') => `<div class="rounded-xl bg-zinc-950/70 border border-border py-1.5 px-1 text-center"><div class="text-[10px] text-zinc-500">${label}</div><div class="text-xs font-bold ${cls}">${val}</div>${sub ? `<div class="text-[9px] text-zinc-500">${sub}</div>` : ''}</div>`;

  // Fremdbezug-Vergleich
  let bench = '';
  if (market > 0) {
    const saveMat = market - c.cost;
    const saveFull = market - full;
    const hourly = mins > 0 ? (market - c.cost) / (mins / 60) : null;
    const buyBetter = cfg.rate > 0 && hourly != null && hourly < cfg.rate;
    bench = `
      <div class="rounded-xl bg-zinc-950/70 border border-border p-2.5 space-y-1 text-[11px]">
        <div class="flex justify-between gap-2"><span class="text-zinc-400">${typeof t === 'function' ? t('rc.savingsMat') : 'Ersparnis vs. Fremdbezug (nur Zutaten)'}</span><span class="font-semibold ${saveMat >= 0 ? 'text-cyan-300' : 'text-rose-300'}">${saveMat >= 0 ? '+' : '−'}${invEur(Math.abs(saveMat))} (${fmtNum(Math.abs(saveMat) / market * 100, 0)} %)</span></div>
        ${cfg.rate > 0 && mins > 0 ? `<div class="flex justify-between gap-2"><span class="text-zinc-400">${typeof t === 'function' ? t('rc.savingsFull') : 'Ersparnis inkl. Zeitkosten'}</span><span class="font-semibold ${saveFull >= 0 ? 'text-cyan-300' : 'text-rose-300'}">${saveFull >= 0 ? '+' : '−'}${invEur(Math.abs(saveFull))}</span></div>` : ''}
        ${hourly != null ? `<div class="flex justify-between gap-2"><span class="text-zinc-400">${typeof t === 'function' ? t('rc.hourlyRate') : '„Stundenlohn“ der Eigenproduktion'}</span><span class="font-semibold text-white">${invEur(hourly)}/h</span></div>` : ''}
        ${buyBetter ? `<div class="text-cyan-300">${typeof t === 'function' ? t('rc.mobBuy', { rate: invEur(cfg.rate) }) : `Make-or-Buy: Dein Satz (${invEur(cfg.rate)}/h) liegt über der Ersparnis – Fremdbezug ist hier günstiger, sofern die Zeit nicht anders genutzt wird.`}</div>` : (cfg.rate > 0 && hourly != null ? `<div class="text-cyan-300">${typeof t === 'function' ? t('rc.mobMake') : 'Make-or-Buy: Selbst kochen lohnt sich, auch bewertet mit deinem Zeitsatz.'}</div>` : '')}
      </div>`;
  }

  // Preisentwicklung
  const hist = rcHistory(rec, 6);
  let histHtml = '';
  if (hist) {
    const have = hist.series.filter(s => s.cost != null);
    const spark = rcSparkline(hist.series);
    if (spark && have.length >= 2) {
      const a = have[0], b = have[have.length - 1];
      const d = a.cost > 0 ? (b.cost - a.cost) / a.cost : 0;
      histHtml = `
        <div class="rounded-xl bg-zinc-950/70 border border-border p-2.5 space-y-1">
          <div class="flex justify-between gap-2 text-[11px]"><span class="text-zinc-400">${typeof t === 'function' ? t('rc.histTitle') : 'Portionskosten (letzte 6 Monate, aus Einkaufspreisen)'}</span><span class="font-semibold ${d > 0.005 ? 'text-cyan-300' : d < -0.005 ? 'text-cyan-300' : 'text-zinc-300'}">${d > 0.005 ? '▲' : d < -0.005 ? '▼' : '→'} ${typeof t === 'function' ? t('rc.histSince', { pct: fmtNum(Math.abs(d) * 100, 0), label: escapeHtmlAttr(a.label) }) : `${fmtNum(Math.abs(d) * 100, 0)} % seit ${escapeHtmlAttr(a.label)}`}</span></div>
          ${spark}
          <div class="flex justify-between text-[9px] text-zinc-500"><span>${escapeHtmlAttr(a.label)} ${invEur(a.cost)}</span><span>${escapeHtmlAttr(b.label)} ${invEur(b.cost)}</span></div>
          ${hist.changes.length ? `<div class="pt-1 border-t border-zinc-800 space-y-0.5">${hist.changes.map(ch => `<div class="flex justify-between gap-2 text-[10px]"><span class="text-zinc-400 truncate">${escapeHtmlAttr(ch.name)}</span><span class="text-zinc-300 shrink-0">${invEur(ch.from)} → ${invEur(ch.to)} /100 g <span class="${ch.pct > 0 ? 'text-cyan-300' : 'text-cyan-300'}">(${ch.pct > 0 ? '+' : '−'}${fmtNum(Math.abs(ch.pct) * 100, 0)} %)</span></span></div>`).join('')}</div>` : ''}
        </div>`;
    } else if (have.length < 2) {
      histHtml = `<p class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('rc.histEmpty') : 'Preisverlauf erscheint, sobald für alle Zutaten Einkäufe aus mindestens zwei Monaten vorliegen.'}</p>`;
    }
  }

  const inputCls = 'w-20 bg-zinc-900 border border-border rounded-lg px-2 py-1 text-xs text-right text-white tabular-nums focus:outline-none focus:border-cyan-500/60';
  return `
    <div class="rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[11px] font-semibold text-zinc-300">${typeof t === 'function' ? t('rc.cardTitle') : 'Kalkulation je Portion'}</span>
        <span class="text-base font-bold text-cyan-400 tabular-nums">${approx ? '≈ ' : ''}${invEur(c.cost + overheadCost)}</span>
      </div>
      ${!c.complete ? `<div class="text-[10px] text-cyan-300">${typeof t === 'function' ? t('rc.missingPriceWarn', { list: c.missing.map(n => escapeHtmlAttr(n)).join(', ') }) : `Preis fehlt für: ${c.missing.map(n => escapeHtmlAttr(n)).join(', ')} – Summe unvollständig.`}</div>` : ''}
      ${c.estimated.length ? `<div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('rc.estimatedWarn', { list: c.estimated.map(n => escapeHtmlAttr(n)).join(', ') }) : `≈ enthält Näherungspreise (${c.estimated.map(n => escapeHtmlAttr(n)).join(', ')}).`}</div>` : ''}
      ${hasOverhead ? `
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        ${tile(typeof t === 'function' ? t('rc.tileMat') : 'Materialkosten', invEur(c.cost), scale !== 1 ? `${formatRecipeScaleLabel(scale)}: ${invEur(c.cost * scale)}` : (typeof t === 'function' ? t('rc.tileIng') : 'Zutaten'))}
        ${tile(typeof t === 'function' ? t('rc.tileOh') : 'Leistungsarten', invEur(overheadCost), `${typeof t === 'function' ? t('rc.tileOhSub') : 'Strom & Verschleiß'}${ov.totalCo2g > 0 ? ` · ${Math.round(ov.totalCo2g)} g CO₂e` : ''}`)}
        ${tile(typeof t === 'function' ? t('rc.tileTime') : 'Zeit', timePerPortion > 0 ? invEur(timePerPortion) : '–', mins > 0 ? (typeof t === 'function' ? (scale > 1 ? t('rc.tileTimeOn', { mins, scale: formatRecipeScaleLabel(scale) }) : t('rc.tileTimeMin', { mins })) : `${mins} Min.${scale > 1 ? ' auf ' + formatRecipeScaleLabel(scale) : ''}`) : (typeof t === 'function' ? t('rc.tileTimeNone') : 'keine Zeitangabe'))}
        ${tile(typeof t === 'function' ? t('rc.tileTotal') : 'Gesamtkosten', invEur(full), c.protein > 0 && full > 0 ? (typeof t === 'function' ? t('rc.proteinPerEur', { val: fmtNum(c.protein / full, 1) }) : `${fmtNum(c.protein / full, 1)} g Protein/€`) : (typeof t === 'function' ? t('rc.perPortion') : 'pro Portion'), 'text-cyan-300')}
      </div>` : `
      <div class="grid grid-cols-3 gap-1.5">
        ${tile(typeof t === 'function' ? t('rc.tileIng') : 'Zutaten', invEur(c.cost), scale !== 1 ? `${formatRecipeScaleLabel(scale)}: ${invEur(c.cost * scale)}` : '')}
        ${tile(typeof t === 'function' ? t('rc.tileTime') : 'Zeit', timePerPortion > 0 ? invEur(timePerPortion) : '–', mins > 0 ? (typeof t === 'function' ? (scale > 1 ? t('rc.tileTimeOn', { mins, scale: formatRecipeScaleLabel(scale) }) : t('rc.tileTimeMin', { mins })) : `${mins} Min.${scale > 1 ? ' auf ' + formatRecipeScaleLabel(scale) : ''}`) : (typeof t === 'function' ? t('rc.tileTimeNone') : 'keine Zeitangabe'))}
        ${tile(typeof t === 'function' ? t('rc.tileFull') : 'Vollkosten', invEur(full), c.protein > 0 && full > 0 ? (typeof t === 'function' ? t('rc.proteinPerEur', { val: fmtNum(c.protein / full, 1) }) : `${fmtNum(c.protein / full, 1)} g Protein/€`) : '', 'text-cyan-300')}
      </div>`}
      ${c.lines.length ? `
      <details>
        <summary class="text-[11px] text-zinc-400 cursor-pointer hover:text-zinc-200">${typeof t === 'function' ? t('rc.byIngSummary', { count: c.lines.length }) : `Kosten nach Zutat (${c.lines.length})`}</summary>
        <div class="mt-1.5 space-y-1.5">
          ${c.lines.map(l => `
            <div>
              <div class="flex justify-between gap-2 text-[11px]"><span class="text-zinc-200 truncate">${escapeHtmlAttr(l.name)} <span class="text-zinc-500">${fmtNum(l.qty, 0)} ${escapeHtmlAttr(typeof formatRecipeUnitLabel === 'function' ? formatRecipeUnitLabel(l.unit) : (l.unit === 'PORTION' ? 'Port.' : l.unit))}</span></span><span class="font-semibold text-white shrink-0">${l.missing ? `<span class="text-cyan-300">${typeof t === 'function' ? t('rc.noPrice') : 'kein Preis'}</span>` : (l.estimated ? '≈ ' : '') + invEur(l.cost)}</span></div>
              <div class="h-1 rounded bg-zinc-800 mt-0.5 overflow-hidden"><div class="h-full ${l.missing ? 'bg-cyan-400/70' : 'bg-cyan-400/80'}" style="width:${Math.max(2, Math.round(l.cost / maxLine * 100))}%"></div></div>
            </div>`).join('')}
        </div>
      </details>` : ''}
      ${hasOverhead ? `
      <details>
        <summary class="text-[11px] text-zinc-400 cursor-pointer hover:text-zinc-200">${typeof t === 'function' ? t('rc.ohSummary', { count: ov.breakdown.length }) : `Leistungsarten / Gemeinkosten (${ov.breakdown.length})`}</summary>
        <div class="mt-1.5 space-y-1">
          ${ov.breakdown.map(a => `
            <div class="flex justify-between gap-2 text-[11px]">
              <span class="text-zinc-200 truncate">${escapeHtmlAttr(a.label)} <span class="text-zinc-500">${fmtNum(a.qty * scale, 3)} ${escapeHtmlAttr(a.unit)} × ${invEur(a.rateEur)}</span></span>
              <span class="font-semibold text-white shrink-0 tabular-nums">${invEur(a.costEur * scale)}${a.co2g > 0 ? ` <span class="text-zinc-500 font-normal">(${Math.round(a.co2g * scale)} g)</span>` : ''}</span>
            </div>`).join('')}
        </div>
      </details>` : ''}
      <div class="grid grid-cols-2 gap-2">
        <label class="text-[10px] text-zinc-500 flex items-center justify-between gap-1.5">${typeof t === 'function' ? t('rc.rateLabel') : 'Zeitsatz €/h'}
          <input type="text" inputmode="decimal" value="${cfg.rate > 0 ? String(cfg.rate).replace('.', ',') : ''}" placeholder="0" onchange="rcSetRate(this.value)" class="${inputCls}">
        </label>
        <label class="text-[10px] text-zinc-500 flex items-center justify-between gap-1.5">${typeof t === 'function' ? t('rc.marketLabel') : 'Fremdbezug €/Portion'}
          <input type="text" inputmode="decimal" value="${market > 0 ? String(market).replace('.', ',') : ''}" placeholder="12" onchange="rcSetMarket('${rec.id}', this.value)" class="${inputCls}">
        </label>
      </div>
      ${bench}
      ${histHtml}
      <p class="text-[10px] text-zinc-600">${typeof t === 'function' ? t('rc.footnote') : 'Preise: gleitender Durchschnitt aus dem Lager (Wareneinsatz). Der Zeitsatz gilt für alle Rezepte; die Kochzeit fällt einmal je Zubereitung an.'}</p>
    </div>`;
}
