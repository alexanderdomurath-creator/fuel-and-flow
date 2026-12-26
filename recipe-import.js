// =====================================================================
// JSON-Rezept-Import: Validierung, Artikelstamm-/Bestands-Matching,
// Vorschau mit Editierbarkeit & direkte Meal-Log-/Bestands-Brücke.
// =====================================================================

var RECIPE_IMPORT_EXAMPLE = {
  name: 'One-Pan-Rosenkohl-Pfanne',
  servings: 2,
  prep_minutes: 25,
  tags: ['High-Protein', 'One-Pan', 'Abendessen'],
  note: 'Rosenkohl halbieren, scharf anbraten und mit den übrigen Zutaten fertig garen.',
  steps: [
    'Rosenkohl putzen, halbieren und mit Olivenöl in einer großen Pfanne scharf anbraten.',
    'Hähnchenbrustfilet würfeln, mit gehacktem Knoblauch zugeben und 8–10 Minuten mitgaren.',
    'Mit Parmesan bestreuen und heiß servieren.'
  ],
  protein_g_per_serving_est: 42,
  ingredients: [
    { item: 'Rosenkohl', amount: 400, unit: 'g' },
    { item: 'Hähnchenbrustfilet', amount: 300, unit: 'g' },
    { item: 'Olivenöl', amount: 15, unit: 'ml' },
    { item: 'Knoblauch', amount: 2, unit: 'Stk.' },
    { item: 'Parmesan', amount: 30, unit: 'g' }
  ]
};

const RI_SYNONYM_GROUPS = [
  ['haehnchenbrustfilet', 'haehnchenbrust', 'huehnerbrust', 'huehnchenbrust', 'chicken breast'],
  ['olivenoel', 'oliven ol', 'olive oil'],
  ['knoblauch', 'knoblauchzehe', 'knoblauchzehen', 'garlic'],
  ['zwiebel', 'zwiebeln', 'speisezwiebel', 'onion'],
  ['tomate', 'tomaten', 'rispentomaten', 'cherrytomaten'],
  ['kartoffel', 'kartoffeln', 'festkochende kartoffeln'],
  ['haferflocken', 'zarte haferflocken', 'kernige haferflocken'],
  ['parmesan', 'parmigiano', 'hartkaese'],
  ['rosenkohl', 'brussels sprouts']
];

let riModalState = null;

function riEsc(str) {
  if (typeof escapeHtmlAttr === 'function') return escapeHtmlAttr(str);
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function riNormalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function riNormalizeUnit(unit) {
  const raw = String(unit || '').trim();
  if (!raw) return 'g';
  const low = raw.toLowerCase().replace(/\.$/, '');
  if (low === 'g' || low === 'gr' || low === 'gramm') return 'g';
  if (low === 'kg' || low === 'kilogramm') return 'kg';
  if (low === 'ml' || low === 'milliliter') return 'ml';
  if (low === 'l' || low === 'liter') return 'l';
  if (low === 'stk' || low === 'st' || low === 'stueck' || low === 'stück') return 'Stk.';
  if (low === 'el' || low === 'essloeffel' || low === 'esslöffel') return 'EL';
  if (low === 'tl' || low === 'teeloeffel' || low === 'teelöffel') return 'TL';
  return raw;
}

function riParseAndValidateJson(rawText) {
  const text = String(rawText || '').trim();
  if (!text) {
    return { ok: false, error: typeof t === 'function' ? t('ri.errEmpty') : 'Bitte ein Rezept-JSON einfügen oder eine JSON-Datei auswählen.' };
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return { ok: false, error: typeof t === 'function' ? t('ri.errInvalidJson', { msg: e && e.message ? e.message : t('ri.errSyntax') }) : `Ungültiges JSON: ${e && e.message ? e.message : 'Syntaxfehler'}` };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: typeof t === 'function' ? t('ri.errRootObj') : 'Ungültiges Schema: Das Root-Element muss ein JSON-Objekt sein.' };
  }

  const errors = [];
  const name = typeof parsed.name === 'string' ? parsed.name.trim() : '';
  if (!name) errors.push(typeof t === 'function' ? t('ri.errNameReq') : 'Pflichtfeld "name" fehlt oder ist leer.');

  const servingsNum = Number(parsed.servings);
  if (!Number.isFinite(servingsNum) || servingsNum <= 0) {
    errors.push(typeof t === 'function' ? t('ri.errServingsPos') : 'Pflichtfeld "servings" muss eine positive Zahl sein.');
  }

  if (!Array.isArray(parsed.ingredients) || parsed.ingredients.length === 0) {
    errors.push(typeof t === 'function' ? t('ri.errIngList') : 'Pflichtfeld "ingredients" muss eine nicht-leere Liste sein.');
  }

  const normalizedIngredients = [];
  if (Array.isArray(parsed.ingredients)) {
    parsed.ingredients.forEach((ing, idx) => {
      if (!ing || typeof ing !== 'object' || Array.isArray(ing)) {
        errors.push(typeof t === 'function' ? t('ri.errIngObj', { n: idx + 1 }) : `Zutat #${idx + 1}: Muss ein Objekt sein.`);
        return;
      }
      const itemName = typeof ing.item === 'string' && ing.item.trim()
        ? ing.item.trim()
        : (typeof ing.name === 'string' ? ing.name.trim() : '');
      if (!itemName) {
        errors.push(typeof t === 'function' ? t('ri.errIngItem', { n: idx + 1 }) : `Zutat #${idx + 1}: Feld "item" fehlt oder ist leer.`);
      }
      const rawAmt = ing.amount !== undefined ? ing.amount : (ing.grams !== undefined ? ing.grams : ing.qty);
      const amount = Number(rawAmt);
      if (!Number.isFinite(amount) || amount <= 0) {
        errors.push(typeof t === 'function' ? t('ri.errIngAmt', { n: idx + 1, name: itemName || t('ri.unnamed') }) : `Zutat #${idx + 1} (${itemName || 'unbenannt'}): "amount" muss eine positive Zahl sein.`);
      }
      const unit = ing.unit !== undefined && ing.unit !== null && String(ing.unit).trim()
        ? riNormalizeUnit(ing.unit)
        : 'g';
      if (itemName && Number.isFinite(amount) && amount > 0) {
        normalizedIngredients.push({
          item: itemName,
          amount: Math.round(amount * 1000) / 1000,
          unit
        });
      }
    });
  }

  if (errors.length > 0) {
    return { ok: false, error: errors.join(' ') };
  }

  const prepRaw = parsed.prep_minutes !== undefined ? parsed.prep_minutes : parsed.prepMinutes;
  const prepNum = Number(prepRaw);
  const prepMinutes = Number.isFinite(prepNum) && prepNum > 0 ? Math.round(prepNum) : null;

  const rawTags = Array.isArray(parsed.tags) ? parsed.tags : [];
  const tags = [...new Set(rawTags.filter(t => typeof t === 'string').map(t => t.trim()).filter(Boolean))];

  const rawNote = parsed.note !== undefined ? parsed.note : parsed.summary;
  const note = typeof rawNote === 'string' ? rawNote.trim() : '';

  const rawSteps = Array.isArray(parsed.steps)
    ? parsed.steps
    : (typeof parsed.steps === 'string' ? parsed.steps.split(/\r?\n/) : []);
  const steps = rawSteps.filter(s => typeof s === 'string').map(s => s.trim()).filter(Boolean);

  const protRaw = parsed.protein_g_per_serving_est;
  const protNum = Number(protRaw);
  const proteinEst = protRaw !== null && protRaw !== undefined && Number.isFinite(protNum) && protNum >= 0
    ? Math.round(protNum * 10) / 10
    : null;

  return {
    ok: true,
    recipe: {
      name,
      servings: Math.round(servingsNum * 100) / 100,
      prepMinutes,
      tags,
      note,
      steps,
      proteinEst,
      ingredients: normalizedIngredients
    }
  };
}

function riGetCatalogCandidates() {
  const mats = (typeof state !== 'undefined' && Array.isArray(state.materials)) ? state.materials : [];
  const invMap = (typeof state !== 'undefined' && state.inventory && typeof state.inventory === 'object') ? state.inventory : {};
  const candidates = [];
  const seenInvKeys = new Set();

  mats.forEach(m => {
    if (!m || m.materialType !== 'RAW' || m.deletedAt) return;
    const inv = typeof matInvItem === 'function'
      ? matInvItem(m)
      : ((m.invKey && invMap[m.invKey]) || null);
    if (inv && inv.foodId) seenInvKeys.add(inv.foodId);
    const stockGrams = inv ? (Number(inv.currentGrams) || 0) : (Number(m.stockQuantity) || 0);
    const stockUnit = riNormalizeUnit((inv && inv.unit) || m.baseUnit || 'g');
    const baseUnit = riNormalizeUnit(m.baseUnit || stockUnit || 'g');
    const hasMatMacros = typeof matHasMacros === 'function'
      ? matHasMacros(m)
      : (m.macrosPerYield && Number(m.macrosPerYield.kcal) > 0);
    const per100 = hasMatMacros
      ? {
          kcal100: Number(m.macrosPerYield.kcal) || 0,
          p100: Number(m.macrosPerYield.protein) || 0,
          c100: Number(m.macrosPerYield.carbs) || 0,
          f100: Number(m.macrosPerYield.fat) || 0
        }
      : (inv && inv.nutr && Number(inv.nutr.kcal100) > 0
          ? {
              kcal100: Number(inv.nutr.kcal100) || 0,
              p100: Number(inv.nutr.p100) || 0,
              c100: Number(inv.nutr.c100) || 0,
              f100: Number(inv.nutr.f100) || 0
            }
          : null);

    const wG = Number(m.unit_weight_g || m.grams_per_unit || (inv && (inv.unit_weight_g || inv.grams_per_unit))) || 0;
    const vMl = Number(m.unit_volume_ml || m.ml_per_unit || (inv && (inv.unit_volume_ml || inv.ml_per_unit))) || 0;
    const uSz = wG || vMl || Number(m.unitSize || (inv && inv.unitSize)) || 0;
    candidates.push({
      candidateId: `mat:${m.id}`,
      materialId: m.id,
      invKey: (inv && inv.foodId) || m.invKey || null,
      name: m.name,
      aliases: Array.isArray(m.aliases) ? m.aliases : [],
      stockGrams: Math.max(0, Math.round(stockGrams * 100) / 100),
      inStock: stockGrams > 0,
      unit: stockGrams > 0 ? stockUnit : baseUnit,
      unitLabel: String((inv && inv.unitLabel) || m.unitLabel || '').trim(),
      unitSize: uSz,
      unit_weight_g: wG > 0 ? wG : 0,
      unit_volume_ml: vMl > 0 ? vMl : 0,
      per100
    });
  });

  Object.values(invMap).forEach(inv => {
    if (!inv || !inv.foodId || seenInvKeys.has(inv.foodId) || inv.nonFood) return;
    const stockGrams = Number(inv.currentGrams) || 0;
    const unit = riNormalizeUnit(inv.unit || 'g');
    const per100 = inv.nutr && Number(inv.nutr.kcal100) > 0
      ? {
          kcal100: Number(inv.nutr.kcal100) || 0,
          p100: Number(inv.nutr.p100) || 0,
          c100: Number(inv.nutr.c100) || 0,
          f100: Number(inv.nutr.f100) || 0
        }
      : null;
    const wG = Number(inv.unit_weight_g || inv.grams_per_unit) || 0;
    const vMl = Number(inv.unit_volume_ml || inv.ml_per_unit) || 0;
    const uSz = wG || vMl || Number(inv.unitSize) || 0;
    candidates.push({
      candidateId: `inv:${inv.foodId}`,
      materialId: null,
      invKey: inv.foodId,
      name: inv.name,
      aliases: [],
      stockGrams: Math.max(0, Math.round(stockGrams * 100) / 100),
      inStock: stockGrams > 0,
      unit,
      unitLabel: String(inv.unitLabel || '').trim(),
      unitSize: uSz,
      unit_weight_g: wG > 0 ? wG : 0,
      unit_volume_ml: vMl > 0 ? vMl : 0,
      per100
    });
  });

  candidates.sort((a, b) => {
    if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
    if (a.inStock && b.inStock && b.stockGrams !== a.stockGrams) return b.stockGrams - a.stockGrams;
    return String(a.name || '').localeCompare(String(b.name || ''), 'de');
  });

  return candidates;
}

function riSynonymHit(normA, normB) {
  if (!normA || !normB) return false;
  return RI_SYNONYM_GROUPS.some(group => {
    const hasA = group.some(term => normA === term || normA.includes(term));
    const hasB = group.some(term => normB === term || normB.includes(term));
    return hasA && hasB;
  });
}

function riScoreCandidateMatch(ingName, candidate) {
  const q = riNormalizeText(ingName);
  const c = riNormalizeText(candidate.name);
  if (!q || !c) return 0;
  if (q === c) return 100;

  const qSlug = typeof matSlug === 'function' ? matSlug(ingName) : q.replace(/\s+/g, '-');
  if (Array.isArray(candidate.aliases) && candidate.aliases.some(al => al === qSlug || riNormalizeText(al) === q)) {
    return 95;
  }

  if (riSynonymHit(q, c)) return 80;

  const qTokens = q.split(' ').filter(t => t.length >= 3);
  const cTokens = c.split(' ').filter(t => t.length >= 3);
  if (qTokens.length && cTokens.length) {
    const overlap = qTokens.filter(t => cTokens.some(ct => ct === t || ct.includes(t) || t.includes(ct)));
    if (overlap.length > 0) {
      const ratio = overlap.length / Math.max(qTokens.length, cTokens.length);
      return Math.round(55 + ratio * 30);
    }
  }

  if (q.length >= 4 && c.length >= 4 && (c.includes(q) || q.includes(c))) {
    return 65;
  }
  return 0;
}

function riMatchIngredient(ingName, candidates) {
  const list = Array.isArray(candidates) ? candidates : riGetCatalogCandidates();
  const scored = list
    .map(cand => ({ cand, score: riScoreCandidateMatch(ingName, cand) }))
    .filter(x => x.score > 0);

  if (scored.length === 0) {
    return { status: 'unmapped', candidate: null, score: 0 };
  }

  // Priorisierung: (1) Artikel auf Lager (Bestand > 0), (2) Artikel im Artikelstamm (Bestand = 0)
  scored.sort((a, b) => {
    if (a.cand.inStock !== b.cand.inStock) return a.cand.inStock ? -1 : 1;
    if (b.score !== a.score) return b.score - a.score;
    if (a.cand.inStock && b.cand.inStock && b.cand.stockGrams !== a.cand.stockGrams) {
      return b.cand.stockGrams - a.cand.stockGrams;
    }
    return String(a.cand.name || '').localeCompare(String(b.cand.name || ''), 'de');
  });

  const best = scored[0];
  return {
    status: best.cand.inStock ? 'stock' : 'master',
    candidate: best.cand,
    score: best.score
  };
}

function riCandidateConversionFactor(recipeUnit, candidate) {
  if (!candidate) return { factor: 0, massUnit: 'g' };
  const rU = riNormalizeUnit(recipeUnit);
  const wantMl = rU === 'ml' || rU === 'l';
  const pos = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
  const wG = pos(candidate.unit_weight_g);
  const vMl = pos(candidate.unit_volume_ml);
  const sz = pos(candidate.unitSize);
  if (wantMl) {
    const f = vMl || wG || sz;
    return { factor: f, massUnit: 'ml' };
  }
  const f = wG || vMl || sz;
  return { factor: f, massUnit: (!wG && vMl > 0) ? 'ml' : 'g' };
}

function riIsMassUnit(u) {
  const n = riNormalizeUnit(u);
  return n === 'g' || n === 'kg' || n === 'ml' || n === 'l';
}

function riIsDiscreteUnit(u) {
  const n = riNormalizeUnit(u);
  return n === 'Stk.' || n === 'Stk' || n === 'Blatt' || n === 'WL' || n === 'Tabs' || n === 'Gänge';
}

function riCheckUnitMismatch(recipeUnit, candidate) {
  if (!candidate) return null;
  const rU = riNormalizeUnit(recipeUnit);
  const cU = riNormalizeUnit(candidate.unit || 'g');
  if (rU === cU) return null;
  if (riIsMassUnit(rU) && riIsMassUnit(cU)) return null;
  const cLbl = candidate.unitLabel || cU;
  if ((riIsMassUnit(rU) && riIsDiscreteUnit(cU)) || (riIsDiscreteUnit(rU) && riIsMassUnit(cU))) {
    const conv = riCandidateConversionFactor(riIsMassUnit(rU) ? rU : cU, candidate);
    if (conv.factor > 0) return null;
    return typeof t === 'function' ? t('ri.unitMismatchNoWeight', { ru: rU, cu: cLbl }) : `Einheit weicht ab: Rezept ${rU} vs. Stamm ${cLbl} — für automatischen Lagerabzug fehlt noch das Stück-/Gebindegewicht`;
  }
  return typeof t === 'function' ? t('ri.unitMismatch', { ru: rU, cu: cLbl }) : `Einheit weicht ab: Rezept ${rU} vs. Stamm ${cLbl} (keine automatische Umrechnung)`;
}

function riConversionHint(row, candidate) {
  if (!row || !candidate) return null;
  const rU = riNormalizeUnit(row.unit);
  const cU = riNormalizeUnit(candidate.unit || 'g');
  if (rU === cU) return null;
  const amt = Number(row.amount) || 0;
  if (!(amt > 0)) return null;
  const cLbl = candidate.unitLabel || cU;
  if (riIsMassUnit(rU) && riIsDiscreteUnit(cU)) {
    const conv = riCandidateConversionFactor(rU, candidate);
    if (!(conv.factor > 0)) return null;
    const baseMass = (rU === 'kg' || rU === 'l') ? amt * 1000 : amt;
    const share = baseMass / conv.factor;
    const dec = share > 0 && share < 0.01 ? 3 : 2;
    const shareTxt = (Math.round(share * Math.pow(10, dec)) / Math.pow(10, dec)).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: dec });
    return typeof t === 'function' ? t('ri.convHintApprox', { amt: amt.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE')), ru: rU, share: shareTxt, cu: cLbl, factor: conv.factor, mu: conv.massUnit }) : `✓ Automatische Umrechnung: ${amt.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} ${rU} ≈ ${shareTxt} ${cLbl} (à ${conv.factor} ${conv.massUnit})`;
  }
  if (riIsDiscreteUnit(rU) && riIsMassUnit(cU)) {
    const conv = riCandidateConversionFactor(cU, candidate);
    if (!(conv.factor > 0)) return null;
    const mass = Math.round(amt * conv.factor * 10) / 10;
    return typeof t === 'function' ? t('ri.convHintExact', { amt: amt.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE')), ru: rU, mass: mass.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE')), mu: conv.massUnit, factor: conv.factor }) : `✓ Automatische Umrechnung: ${amt.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} ${rU} = ${mass.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} ${conv.massUnit} (à ${conv.factor} ${conv.massUnit})`;
  }
  return null;
}

function riBuildPreviewFromParsed(parsedRecipe) {
  const candidates = riGetCatalogCandidates();
  return {
    name: parsedRecipe.name,
    servings: parsedRecipe.servings,
    prepMinutes: parsedRecipe.prepMinutes,
    tags: [...parsedRecipe.tags],
    note: parsedRecipe.note,
    steps: Array.isArray(parsedRecipe.steps) ? [...parsedRecipe.steps] : [],
    proteinEst: parsedRecipe.proteinEst,
    ingredients: parsedRecipe.ingredients.map((ing, idx) => {
      const match = riMatchIngredient(ing.item, candidates);
      return {
        rowId: `row_${idx}_${Date.now()}`,
        item: ing.item,
        amount: ing.amount,
        unit: ing.unit,
        selectedCandidateId: match.candidate ? match.candidate.candidateId : '',
        autoMatchedId: match.candidate ? match.candidate.candidateId : ''
      };
    })
  };
}

function riResolveRowCandidate(row, candidates) {
  if (!row || !row.selectedCandidateId) return null;
  return (candidates || []).find(c => c.candidateId === row.selectedCandidateId) || null;
}

function riCalcPreviewMacros(preview, candidates) {
  if (!preview || !Array.isArray(preview.ingredients)) {
    return { kcal: 0, p: 0, c: 0, f: 0, matchedMacroCount: 0 };
  }
  let kcal = 0;
  let p = 0;
  let c = 0;
  let f = 0;
  let matchedMacroCount = 0;

  preview.ingredients.forEach(row => {
    const cand = riResolveRowCandidate(row, candidates);
    if (!cand || !cand.per100) return;
    const unit = riNormalizeUnit(row.unit);
    const amt = Number(row.amount) || 0;
    if (amt <= 0) return;

    let grams = 0;
    if (unit === 'g' || unit === 'ml') {
      grams = amt;
    } else if (unit === 'kg' || unit === 'l') {
      grams = amt * 1000;
    } else if (riIsDiscreteUnit(unit)) {
      const conv = riCandidateConversionFactor(cand.unit || 'g', cand);
      if (conv.factor > 0) grams = amt * conv.factor;
      else return;
    } else {
      return; // Einheiten-Abweichung ohne Gewicht -> nicht falsch umrechnen
    }

    const factor = grams / 100;
    kcal += (Number(cand.per100.kcal100) || 0) * factor;
    p += (Number(cand.per100.p100) || 0) * factor;
    c += (Number(cand.per100.c100) || 0) * factor;
    f += (Number(cand.per100.f100) || 0) * factor;
    matchedMacroCount++;
  });

  const serv = Math.max(0.25, Number(preview.servings) || 1);
  return {
    kcal: Math.round(kcal / serv),
    p: Math.round((p / serv) * 10) / 10,
    c: Math.round((c / serv) * 10) / 10,
    f: Math.round((f / serv) * 10) / 10,
    matchedMacroCount
  };
}

function riBuildRecipeObject(preview, candidates) {
  const list = Array.isArray(candidates) ? candidates : riGetCatalogCandidates();
  const cleanName = String((preview && preview.name) || '').trim() || (typeof t === 'function' ? t('ri.defaultName') : 'Importiertes Rezept');
  const servings = Math.max(0.25, Math.round((Number(preview && preview.servings) || 1) * 100) / 100);
  const prepMinutes = Number(preview && preview.prepMinutes) > 0 ? Math.round(Number(preview.prepMinutes)) : null;
  const tags = Array.isArray(preview && preview.tags)
    ? [...new Set(preview.tags.map(t => String(t || '').trim()).filter(Boolean))]
    : [];
  const note = String((preview && preview.note) || '').trim();
  const steps = Array.isArray(preview && preview.steps)
    ? preview.steps.map(s => String(s || '').trim()).filter(Boolean)
    : [];
  const proteinEst = preview && preview.proteinEst !== null && preview.proteinEst !== undefined && Number.isFinite(Number(preview.proteinEst))
    ? Math.round(Number(preview.proteinEst) * 10) / 10
    : null;

  const items = (preview && Array.isArray(preview.ingredients) ? preview.ingredients : []).map((row, idx) => {
    const cand = riResolveRowCandidate(row, list);
    let unit = riNormalizeUnit(row.unit);
    let amt = Math.max(0.01, Number(row.amount) || 0);
    if (unit === 'kg') { amt = amt * 1000; unit = 'g'; }
    else if (unit === 'l') { amt = amt * 1000; unit = 'ml'; }
    const per100 = cand && cand.per100 ? cand.per100 : { kcal100: 0, p100: 0, c100: 0, f100: 0 };
    const wG = cand && Number(cand.unit_weight_g) > 0 ? Number(cand.unit_weight_g) : 0;
    const vMl = cand && Number(cand.unit_volume_ml) > 0 ? Number(cand.unit_volume_ml) : 0;
    const uSz = wG || vMl || (cand && Number(cand.unitSize) > 0 ? Number(cand.unitSize) : 0);
    return {
      id: `ri_${Date.now()}_${idx}`,
      name: cand ? cand.name : String(row.item || '').trim(),
      originalItem: String(row.item || '').trim(),
      grams: Math.round(amt * 1000) / 1000,
      unit,
      ...(cand && cand.materialId ? { materialId: cand.materialId } : {}),
      ...(cand && cand.invKey ? { invKey: cand.invKey } : {}),
      ...(uSz > 0 ? { unitSize: uSz } : {}),
      ...(wG > 0 ? { unit_weight_g: wG } : (uSz > 0 && !vMl ? { unit_weight_g: uSz } : {})),
      ...(vMl > 0 ? { unit_volume_ml: vMl } : {}),
      kcal100: Number(per100.kcal100) || 0,
      p100: Number(per100.p100) || 0,
      c100: Number(per100.c100) || 0,
      f100: Number(per100.f100) || 0
    };
  });

  const rec = {
    id: 'rec_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    name: cleanName,
    servings,
    ...(prepMinutes ? { prepMinutes } : {}),
    ...(tags.length ? { tags } : {}),
    ...(note ? { summary: note, note } : {}),
    ...(steps.length ? { steps } : {}),
    ...(proteinEst !== null ? { estimatedProteinPerServing: proteinEst } : {}),
    importSource: 'json',
    importedAt: new Date().toISOString(),
    items
  };
  return rec;
}

function riSaveImportedRecipe(preview, opts = {}) {
  if (typeof state === 'undefined') return null;
  if (!Array.isArray(state.recipes)) state.recipes = [];
  const candidates = riGetCatalogCandidates();
  const rec = riBuildRecipeObject(preview, candidates);
  const prevRecipes = state.recipes.slice();
  state.recipes.push(rec);
  const savedOk = typeof saveState === 'function' ? saveState() : true;
  if (savedOk === false) {
    state.recipes = prevRecipes;
    return null;
  }

  if (opts && opts.logToMeal) {
    const portions = Math.max(0.25, Number(opts.portions) || 1);
    const mult = Math.round((portions / Math.max(0.25, Number(rec.servings) || 1)) * 1000) / 1000;
    const deductInventory = !!opts.deductInventory;
    if (typeof logRecipeToDay === 'function') {
      logRecipeToDay(rec.id, mult, {
        ...(opts.meal ? { meal: opts.meal } : {}),
        skipInventory: !deductInventory,
        forceInventory: deductInventory
      });
    }
  }
  return rec;
}

// ---------- UI / Modal ----------

function openRecipeImportModal() {
  const invOn = typeof invEnabled === 'function' && invEnabled();
  riModalState = {
    rawJson: '',
    error: '',
    preview: null,
    portions: 1,
    deductInventory: invOn && (typeof invConsumptionMode !== 'function' || invConsumptionMode() === 'HOME'),
    meal: ''
  };
  riRenderModal();
}

function riLoadExample() {
  if (!riModalState) return;
  riModalState.rawJson = JSON.stringify(RECIPE_IMPORT_EXAMPLE, null, 2);
  riParseFromState();
}

function riOnFileSelected(inputEl) {
  if (!riModalState || !inputEl || !inputEl.files || !inputEl.files[0]) return;
  const file = inputEl.files[0];
  const reader = new FileReader();
  reader.onload = () => {
    if (!riModalState) return;
    riModalState.rawJson = String(reader.result || '');
    riParseFromState();
  };
  reader.onerror = () => {
    if (!riModalState) return;
    riModalState.error = typeof t === 'function' ? t('ri.errReadFile') : 'JSON-Datei konnte nicht gelesen werden.';
    riRenderModal();
  };
  reader.readAsText(file, 'utf-8');
}

function riParseFromState() {
  if (!riModalState) return;
  const res = riParseAndValidateJson(riModalState.rawJson);
  if (!res.ok) {
    riModalState.error = res.error;
    riModalState.preview = null;
  } else {
    riModalState.error = '';
    riModalState.preview = riBuildPreviewFromParsed(res.recipe);
    riModalState.portions = Math.min(1, riModalState.preview.servings || 1);
  }
  riRenderModal();
}

function riUpdatePreviewField(field, value) {
  if (!riModalState || !riModalState.preview) return;
  if (field === 'name') {
    riModalState.preview.name = String(value || '');
  } else if (field === 'servings') {
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) riModalState.preview.servings = n;
  } else if (field === 'prepMinutes') {
    const n = Number(value);
    riModalState.preview.prepMinutes = Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  }
}

function riUpdateIngredientField(idx, field, value) {
  if (!riModalState || !riModalState.preview) return;
  const row = riModalState.preview.ingredients[idx];
  if (!row) return;
  if (field === 'amount') {
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) row.amount = n;
  } else if (field === 'unit') {
    row.unit = riNormalizeUnit(value);
    riRenderModal();
  } else if (field === 'candidate') {
    row.selectedCandidateId = String(value || '');
    riRenderModal();
  }
}

function riConfirmSave(andLog) {
  if (!riModalState || !riModalState.preview) return;
  const cleanName = String(riModalState.preview.name || '').trim();
  if (!cleanName) {
    riModalState.error = typeof t === 'function' ? t('ri.errNameMissing') : 'Bitte einen Rezeptnamen angeben.';
    riRenderModal();
    return;
  }
  const saved = riSaveImportedRecipe(riModalState.preview, {
    logToMeal: !!andLog,
    portions: riModalState.portions,
    deductInventory: riModalState.deductInventory,
    meal: riModalState.meal
  });
  if (!saved) {
    riModalState.error = typeof t === 'function' ? t('ri.errSaveLocal') : 'Rezept konnte nicht lokal gespeichert werden (Speicher voll oder blockiert). Bitte Speicher freigeben oder Backup exportieren.';
    riRenderModal();
    return;
  }
  riModalState = null;
  if (typeof closeModal === 'function') closeModal();
  if (saved) {
    if (typeof viewingRecipeId !== 'undefined' && !andLog) viewingRecipeId = saved.id;
    if (typeof render === 'function') render();
    if (typeof showToast === 'function') {
      showToast(andLog
        ? (typeof t === 'function' ? t('ri.toastSavedLog', { name: saved.name }) : `✓ „${saved.name}“ gespeichert & geloggt`)
        : (typeof t === 'function' ? t('ri.toastImported', { name: saved.name }) : `✓ Rezept „${saved.name}“ importiert`));
    }
  }
}

function riRenderModal() {
  if (!riModalState || typeof openModal !== 'function') return;
  const candidates = riGetCatalogCandidates();
  const inStockList = candidates.filter(c => c.inStock);
  const masterOnlyList = candidates.filter(c => !c.inStock);
  const pv = riModalState.preview;
  const macros = pv ? riCalcPreviewMacros(pv, candidates) : null;

  const html = `
    <div class="p-4 sm:p-5 space-y-4 max-h-[88dvh] overflow-y-auto">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-white">${typeof t === 'function' ? t('ri.title') : 'Rezept-JSON importieren'}</h3>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('ri.subtitle') : 'Priorisiert automatisch Lagerbestand vor Artikelstamm.'}</p>
        </div>
        <button type="button" onclick="riModalState=null; closeModal();" class="w-8 h-8 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 hover:text-white">✕</button>
      </div>

      <div class="space-y-2">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <label for="ri-json-input" class="text-xs font-medium text-zinc-300">${typeof t === 'function' ? t('ri.inputLabel') : 'Rezept-JSON einfügen oder Datei laden'}</label>
          <div class="flex items-center gap-1.5">
            <label class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] text-zinc-200 font-medium cursor-pointer transition">
              <span>${typeof t === 'function' ? t('ri.btnJsonFile') : 'JSON-Datei'}</span>
              <input type="file" accept=".json,application/json" onchange="riOnFileSelected(this)" class="hidden" />
            </label>
            <button type="button" onclick="riLoadExample()" class="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-[11px] text-cyan-300 font-medium transition">
              ${typeof t === 'function' ? t('ri.btnExample') : 'Beispiel laden'}
            </button>
          </div>
        </div>
        <textarea id="ri-json-input" rows="5" placeholder='{"name": "...", "servings": 2, "ingredients": [{"item": "...", "amount": 200, "unit": "g"}]}'
          oninput="if(riModalState) riModalState.rawJson = this.value;"
          class="w-full px-3 py-2 rounded-2xl bg-zinc-950 border border-border text-xs font-mono text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-cyan-500">${riEsc(riModalState.rawJson)}</textarea>
        <div class="flex justify-end">
          <button type="button" onclick="riParseFromState()" class="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white transition">
            ${typeof t === 'function' ? t('ri.btnParse') : 'JSON prüfen &amp; Vorschau laden'}
          </button>
        </div>
      </div>

      ${riModalState.error ? `
        <div class="rounded-2xl bg-rose-500/15 border border-rose-500/40 px-3 py-2.5 text-xs text-rose-200">
          ${riEsc(riModalState.error)}
        </div>
      ` : ''}

      ${pv ? `
        <div class="rounded-2xl bg-zinc-950/75 border border-border p-3.5 space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <div class="sm:col-span-2">
              <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('ri.lblName') : 'Rezeptname'}</label>
              <input type="text" value="${riEsc(pv.name)}" oninput="riUpdatePreviewField('name', this.value)"
                class="w-full mt-0.5 px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-cyan-500" />
            </div>
            <div>
              <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('ri.lblServings') : 'Portionen'}</label>
              <input type="number" min="0.25" step="0.5" value="${riEsc(pv.servings)}" oninput="riUpdatePreviewField('servings', this.value)"
                class="w-full mt-0.5 px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-cyan-500" />
            </div>
            <div>
              <label class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('ri.lblTime') : 'Zeit (Min.)'}</label>
              <input type="number" min="0" step="1" value="${pv.prepMinutes ? riEsc(pv.prepMinutes) : ''}" placeholder="—" oninput="riUpdatePreviewField('prepMinutes', this.value)"
                class="w-full mt-0.5 px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-cyan-500" />
            </div>
          </div>

          ${pv.tags.length ? `
            <div class="flex flex-wrap gap-1">
              ${pv.tags.map(t => `<span class="px-2 py-0.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-[10px] text-cyan-300">#${riEsc(t)}</span>`).join('')}
            </div>
          ` : ''}

          ${pv.note ? `<p class="text-[11px] text-zinc-300 leading-snug">${riEsc(pv.note)}</p>` : ''}

          ${Array.isArray(pv.steps) && pv.steps.length ? `
            <div class="rounded-xl bg-zinc-900/70 border border-border p-2.5 space-y-1.5">
              <div class="text-[11px] font-semibold text-zinc-300">${typeof t === 'function' ? t('ri.stepsTitle', { n: pv.steps.length }) : `Zubereitung (${pv.steps.length} Schritte)`}</div>
              <ol class="list-decimal list-inside space-y-1 text-[11px] text-zinc-300">
                ${pv.steps.map(st => `<li>${riEsc(st)}</li>`).join('')}
              </ol>
            </div>
          ` : ''}

          <div class="flex flex-wrap items-center gap-2 text-[11px] bg-zinc-900/90 border border-border rounded-xl px-3 py-2">
            <span class="text-zinc-400">${typeof t === 'function' ? t('ri.perServing') : 'Pro Portion:'}</span>
            <span class="font-semibold text-cyan-400">${macros.kcal} kcal</span>
            <span class="font-semibold text-sky-400">${macros.p} g Protein</span>
            <span class="text-zinc-400">${macros.c} g ${typeof t === 'function' ? t('ri.carbsAbbr') : 'KH'} · ${macros.f} g ${typeof t === 'function' ? t('ri.fatAbbr') : 'F'}</span>
            ${pv.proteinEst !== null ? `<span class="ml-auto text-[10px] text-zinc-400">${typeof t === 'function' ? t('ri.jsonEst', { val: riEsc(pv.proteinEst) }) : `JSON-Schätzung: ${riEsc(pv.proteinEst)} g Protein/Portion`}</span>` : ''}
          </div>

          <div class="space-y-2">
            <div class="text-xs font-semibold text-zinc-300">${typeof t === 'function' ? t('ri.ingSectionTitle', { n: pv.ingredients.length }) : `Zutaten &amp; Zuordnung (${pv.ingredients.length})`}</div>
            ${pv.ingredients.map((row, idx) => {
              const cand = riResolveRowCandidate(row, candidates);
              const mismatch = riCheckUnitMismatch(row.unit, cand);
              const convHint = riConversionHint(row, cand);
              const stockDispU = cand ? (cand.unitLabel || cand.unit) : '';
              const stkOptLabel = cand && cand.unitLabel && cand.unitLabel !== 'Stk' && cand.unitLabel !== 'Stück' ? `Stk. (${cand.unitLabel})` : 'Stk.';
              const rowUnitNorm = riNormalizeUnit(row.unit);
              const unitOpts = ['g', 'ml', 'Stk.'];
              if (rowUnitNorm && !unitOpts.includes(rowUnitNorm)) unitOpts.push(rowUnitNorm);
              let badgeHtml = `<span class="px-2 py-0.5 rounded-lg bg-zinc-800 border border-zinc-700 text-[10px] text-zinc-300">${typeof t === 'function' ? t('ri.badgeUnmapped') : 'Neu / Unmapped'}</span>`;
              if (cand && cand.inStock) {
                badgeHtml = `<span class="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-[10px] font-medium text-emerald-300">${typeof t === 'function' ? t('ri.badgeInStock', { qty: riEsc(cand.stockGrams.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })), unit: riEsc(stockDispU) }) : `Auf Lager: ${riEsc(cand.stockGrams.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 }))} ${riEsc(stockDispU)}`}</span>`;
              } else if (cand) {
                badgeHtml = `<span class="px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-500/40 text-[10px] font-medium text-sky-300">${typeof t === 'function' ? t('ri.badgeMaster') : 'Im Artikelstamm'}</span>`;
              }
              return `
                <div class="rounded-xl bg-zinc-900/80 border border-border p-2.5 space-y-1.5">
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <span class="text-xs font-semibold text-white">${riEsc(row.item)}</span>
                    ${badgeHtml}
                  </div>
                  <div class="grid grid-cols-12 gap-1.5 items-center">
                    <input type="number" min="0.01" step="any" value="${riEsc(row.amount)}"
                      onchange="riUpdateIngredientField(${idx}, 'amount', this.value)"
                      class="col-span-3 px-2 py-1 rounded-lg bg-zinc-950 border border-border text-xs text-white focus:outline-none focus:border-cyan-500" />
                    <select onchange="riUpdateIngredientField(${idx}, 'unit', this.value)" aria-label="${typeof t === 'function' ? t('ri.unitAria') : 'Rezepteinheit'}"
                      class="col-span-3 px-1.5 py-1 rounded-lg bg-zinc-950 border border-border text-xs text-white focus:outline-none focus:border-cyan-500">
                      ${unitOpts.map(u => `<option value="${riEsc(u)}" ${rowUnitNorm === u ? 'selected' : ''}>${riEsc(u === 'Stk.' ? stkOptLabel : u)}</option>`).join('')}
                    </select>
                    <select onchange="riUpdateIngredientField(${idx}, 'candidate', this.value)"
                      class="col-span-6 px-2 py-1 rounded-lg bg-zinc-950 border border-border text-xs text-zinc-200 focus:outline-none focus:border-cyan-500">
                      <option value="" ${!row.selectedCandidateId ? 'selected' : ''}>${typeof t === 'function' ? t('ri.optUnmapped') : '— Neu / Unmapped belassen —'}</option>
                      ${inStockList.length ? `
                        <optgroup label="${typeof t === 'function' ? t('ri.grpInStock') : 'Auf Lager (Bestand &gt; 0)'}">
                          ${inStockList.map(c => `<option value="${riEsc(c.candidateId)}" ${row.selectedCandidateId === c.candidateId ? 'selected' : ''}>${riEsc(c.name)} (${riEsc(c.stockGrams.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 }))} ${riEsc(c.unitLabel || c.unit)})</option>`).join('')}
                        </optgroup>
                      ` : ''}
                      ${masterOnlyList.length ? `
                        <optgroup label="${typeof t === 'function' ? t('ri.grpMaster') : 'Im Artikelstamm (Bestand 0)'}">
                          ${masterOnlyList.map(c => `<option value="${riEsc(c.candidateId)}" ${row.selectedCandidateId === c.candidateId ? 'selected' : ''}>${riEsc(c.name)} (${riEsc(c.unitLabel || c.unit)})</option>`).join('')}
                        </optgroup>
                      ` : ''}
                    </select>
                  </div>
                  ${convHint ? `<div class="text-[10px] text-emerald-300">${riEsc(convHint)}</div>` : ''}
                  ${mismatch ? `<div class="text-[10px] text-amber-300">${riEsc(mismatch)}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>

          <div class="rounded-xl bg-zinc-900/70 border border-border p-3 space-y-2">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <span class="text-xs font-medium text-zinc-200">${typeof t === 'function' ? t('ri.optMealLog') : 'Optional: Direkt ins Meal-Log übernehmen'}</span>
              <div class="flex items-center gap-1">
                ${[0.5, 1, 2].map(p => `
                  <button type="button" onclick="if(riModalState){riModalState.portions=${p}; riRenderModal();}"
                    class="px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${Math.abs((riModalState.portions || 1) - p) < 0.01 ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300' : 'bg-zinc-950 border-border text-zinc-400'}">
                    ${typeof t === 'function' ? t('ri.portionShort', { p }) : `${p} Port.`}
                  </button>
                `).join('')}
              </div>
            </div>
            <label class="flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer">
              <input type="checkbox" ${riModalState.deductInventory ? 'checked' : ''}
                onchange="if(riModalState) riModalState.deductInventory = this.checked;"
                class="rounded border-border bg-zinc-950 text-cyan-500" />
              <span>${typeof t === 'function' ? t('ri.chkDeduct') : 'Verknüpfte Lagerartikel beim Loggen entsprechend abbuchen'}</span>
            </label>
          </div>

          <div class="flex items-center justify-end gap-2 pt-1 flex-wrap">
            <button type="button" onclick="riConfirmSave(false)" class="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white transition">
              ${typeof t === 'function' ? t('ri.btnSaveOnly') : 'Als Rezept speichern'}
            </button>
            <button type="button" onclick="riConfirmSave(true)" class="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-xs font-semibold text-zinc-950 transition">
              ${typeof t === 'function' ? t('ri.btnSaveLog', { p: riEsc(riModalState.portions) }) : `Speichern &amp; ins Meal-Log (${riEsc(riModalState.portions)} Port.)`}
            </button>
          </div>
        </div>
      ` : ''}
    </div>
  `;

  openModal(html);
}
