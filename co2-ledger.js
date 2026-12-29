// =====================================================================
// CO2 / Carbon-Ledger-Integration (Phase 3: Amber -> Stash Supabase)
// Wird nach finance-link.js geladen und nutzt dessen Auth-/REST-Helfer
// (flSession, flRest, flState) sowie state, saveState, invRound, invEsc,
// showToast, sfRenderExport.
//
// Funktionen:
//  - Klassifizierung von Kassenbon-Positionen auf gültige emission_factors:
//    food_beef, food_dairy, food_veg, food_drinks, car_petrol, car_diesel
//  - Zuordnung auf fin_cost_objects (Standard 1100-ALLTAG / KST Ernährung
//    oder aktiver Innenauftrag IA_*)
//  - Tankquittungen (Liter Benzin/Diesel -> car_petrol / car_diesel)
//    direkt mit status='verified' und eindeutiger source_ref_id
//  - Idempotenter Sync nach public.carbon_ledger (source_system='amber_inventory')
// =====================================================================

const CO2_ACTIVITIES = {
  food_beef:        { label: 'Fleisch (Rind & Lamm)',                   short: 'Rind/Lamm',       sector: 'nutrition', isFuel: false },
  food_meat_other:  { label: 'Fleisch & Fisch (Geflügel/Schwein/Fisch)', short: 'Geflügel/Fisch', sector: 'nutrition', isFuel: false, stashFallback: 'food_beef' },
  food_dairy:       { label: 'Milchprodukte & Eier',                    short: 'Milch/Eier',      sector: 'nutrition', isFuel: false },
  food_plant_alt:   { label: 'Pflanzl. Alternativen (Tofu, Plant-Based)', short: 'Pflanzl. Alt.', sector: 'nutrition', isFuel: false, stashFallback: 'food_veg' },
  food_convenience: { label: 'Fertiggerichte, Fast Food & Snacks',      short: 'Snacks/FastFood', sector: 'nutrition', isFuel: false, stashFallback: 'food_veg' },
  food_grains:      { label: 'Brot, Backwaren & Getreide',              short: 'Backw./Getr.',    sector: 'nutrition', isFuel: false, stashFallback: 'food_veg' },
  food_veg:         { label: 'Obst & Gemüse',                           short: 'Obst/Gemüse',     sector: 'nutrition', isFuel: false },
  food_drinks:      { label: 'Getränke',                                short: 'Getränke',        sector: 'nutrition', isFuel: false },
  car_petrol:       { label: 'Benzin (PKW)',                            short: 'Benzin',          sector: 'mobility',  isFuel: true },
  car_diesel:       { label: 'Diesel (PKW)',                            short: 'Diesel',          sector: 'mobility',  isFuel: true }
};

// Kanonische Supabase-/Stash-Sektoren (public.carbon_ledger.sector CHECK-Constraint)
const CO2_VALID_SECTORS = ['mobility', 'housing', 'nutrition', 'consumption'];
const CO2_VALID_SECTOR_SET = new Set(CO2_VALID_SECTORS);
const CO2_SECTOR_ALIASES = {
  mobility: 'mobility', mobilitaet: 'mobility', 'mobilität': 'mobility',
  transport: 'mobility', travel: 'mobility', reise: 'mobility', reisen: 'mobility',
  auto: 'mobility', pkw: 'mobility', fuel: 'mobility', sprit: 'mobility', tank: 'mobility', verkehr: 'mobility',
  housing: 'housing', wohnen: 'housing', household: 'housing', haushalt: 'housing',
  home: 'housing', energy: 'housing', energie: 'housing', strom: 'housing', heizung: 'housing',
  waste: 'housing', 'müll': 'housing', muell: 'housing', abfall: 'housing',
  nutrition: 'nutrition', food: 'nutrition', 'ernährung': 'nutrition', ernaehrung: 'nutrition',
  lebensmittel: 'nutrition', essen: 'nutrition', 'getränke': 'nutrition', getraenke: 'nutrition',
  consumption: 'consumption', konsum: 'consumption', nonfood: 'consumption', 'non-food': 'consumption',
  other: 'consumption', sonstiges: 'consumption', services: 'consumption',
  dienstleistung: 'consumption', dienstleistungen: 'consumption'
};

function co2NormalizeSector(raw, fallback = 'consumption', activityType = '') {
  const key = raw == null ? '' : String(raw).trim().toLowerCase();
  if (key && CO2_SECTOR_ALIASES[key]) return CO2_SECTOR_ALIASES[key];
  const act = String(activityType || '').trim().toLowerCase();
  if (act) {
    if (CO2_ACTIVITIES[act]) return CO2_ACTIVITIES[act].sector === 'mobility' ? 'mobility' : 'nutrition';
    if (/^(car_|public_transit|train_|flight|cycling|running|walking|bus|tram|rail|bike|mobility_)/.test(act)) return 'mobility';
    if (/^food_/.test(act)) return 'nutrition';
    if (/^(waste_|household_|heating_|electricity|energy_)/.test(act)) return 'housing';
  }
  const fb = fallback == null ? '' : String(fallback).trim().toLowerCase();
  if (fb && CO2_SECTOR_ALIASES[fb]) return CO2_SECTOR_ALIASES[fb];
  return CO2_VALID_SECTOR_SET.has(fb) ? fb : 'consumption';
}

// Kanonische Supabase-/Stash-Einheiten (public.carbon_ledger.unit CHECK-Constraint)
const CO2_VALID_UNITS = ['km', 'liter', 'kwh', 'eur', 'kg'];
const CO2_VALID_UNIT_SET = new Set(CO2_VALID_UNITS);
const CO2_UNIT_RULES = {
  km:     { unit: 'km',    qtyScale: 1,     factorScale: 1 },
  kilometer: { unit: 'km', qtyScale: 1,     factorScale: 1 },
  pkm:    { unit: 'km',    qtyScale: 1,     factorScale: 1 },
  m:      { unit: 'km',    qtyScale: 0.001, factorScale: 1000 },
  meter:  { unit: 'km',    qtyScale: 0.001, factorScale: 1000 },
  liter:  { unit: 'liter', qtyScale: 1,     factorScale: 1 },
  litre:  { unit: 'liter', qtyScale: 1,     factorScale: 1 },
  l:      { unit: 'liter', qtyScale: 1,     factorScale: 1 },
  lt:     { unit: 'liter', qtyScale: 1,     factorScale: 1 },
  ltr:    { unit: 'liter', qtyScale: 1,     factorScale: 1 },
  ml:     { unit: 'liter', qtyScale: 0.001, factorScale: 1000, foodUnit: 'kg' },
  kwh:    { unit: 'kwh',   qtyScale: 1,     factorScale: 1 },
  mwh:    { unit: 'kwh',   qtyScale: 1000,  factorScale: 0.001 },
  eur:    { unit: 'eur',   qtyScale: 1,     factorScale: 1 },
  euro:   { unit: 'eur',   qtyScale: 1,     factorScale: 1 },
  '€':    { unit: 'eur',   qtyScale: 1,     factorScale: 1 },
  kg:     { unit: 'kg',    qtyScale: 1,     factorScale: 1 },
  kilogram:  { unit: 'kg', qtyScale: 1,     factorScale: 1 },
  kilogramm: { unit: 'kg', qtyScale: 1,     factorScale: 1 },
  g:      { unit: 'kg',    qtyScale: 0.001, factorScale: 1000 },
  gr:     { unit: 'kg',    qtyScale: 0.001, factorScale: 1000 },
  gram:   { unit: 'kg',    qtyScale: 0.001, factorScale: 1000 },
  gramm:  { unit: 'kg',    qtyScale: 0.001, factorScale: 1000 },
  '100g': { unit: 'kg',    qtyScale: 0.1,   factorScale: 10 },
  '100ml':{ unit: 'liter', qtyScale: 0.1,   factorScale: 10, foodUnit: 'kg' },
  t:      { unit: 'kg',    qtyScale: 1000,  factorScale: 0.001 },
  to:     { unit: 'kg',    qtyScale: 1000,  factorScale: 0.001 },
  tonne:  { unit: 'kg',    qtyScale: 1000,  factorScale: 0.001 }
};

function co2UnitRule(rawUnit, fallback = 'kg', isFuel = false) {
  const key = rawUnit == null ? '' : String(rawUnit).trim().toLowerCase().replace(/\s+/g, '');
  if (key && CO2_UNIT_RULES[key]) {
    const r = CO2_UNIT_RULES[key];
    const unit = (!isFuel && r.foodUnit) ? r.foodUnit : r.unit;
    return { unit, qtyScale: r.qtyScale, factorScale: r.factorScale, known: true };
  }
  const fbKey = fallback == null ? '' : String(fallback).trim().toLowerCase().replace(/\s+/g, '');
  if (fbKey && CO2_UNIT_RULES[fbKey]) {
    const r = CO2_UNIT_RULES[fbKey];
    const unit = (!isFuel && r.foodUnit) ? r.foodUnit : r.unit;
    return { unit, qtyScale: 1, factorScale: 1, known: false };
  }
  return { unit: isFuel ? 'liter' : 'kg', qtyScale: 1, factorScale: 1, known: false };
}

// Normalisiert eine Einheit auf einen der 5 kanonischen Stash-Werte (ohne Skalierung).
function co2NormalizeUnit(rawUnit, fallback = 'kg', isFuel = false) {
  return co2UnitRule(rawUnit, fallback, isFuel).unit;
}

// Normalisiert eine Einheit UND skaliert den zugehörigen Mengenwert konsistent (z. B. 500 g -> 0.5 kg).
function co2NormalizeQtyUnit(qty, rawUnit, fallback = 'kg', isFuel = false) {
  const rule = co2UnitRule(rawUnit, fallback, isFuel);
  const n = Number(qty);
  return {
    quantity: Number.isFinite(n) ? n * rule.qtyScale : 0,
    unit: rule.unit,
    factorScale: rule.factorScale
  };
}

const CO2_ACTIVITY_IDS = Object.keys(CO2_ACTIVITIES);
// Validierte CO₂e-Referenzwerte für die lokale Verbrauchs-/Rezept-Auswertung (offline/abgemeldet).
// Primärquelle: ifeu (Reinhardt, Gärtner & Wagner, 2020) – Deutschland; ergänzt durch Poore & Nemecek (2018) / OWID & Agribalyse / CONCITO.
// Buchungen ins Stash-Ledger nutzen weiterhin ausschließlich Supabase emission_factors.
const CO2_REPORT_FALLBACK = {
  food_beef: 13.6, food_meat_other: 4.5, food_dairy: 2.2, food_plant_alt: 1.2,
  food_convenience: 2.2, food_grains: 0.9, food_veg: 0.4, food_drinks: 0.4,
  car_petrol: 2.37, car_diesel: 2.65
};

// Artikel-spezifische Ausreißer-Referenzwerte (kg CO₂e / kg bzw. l), werden nur genutzt wenn kein manuelles co2Override gesetzt ist.
const CO2_ITEM_REF_OVERRIDES = [
  { re: /\b(kaffee\w*|espresso\w*|cappuccino|arabica|robusta)\b/, kg: 5.6, unit: 'kg', source: 'ifeu (Reinhardt et al., 2020)', year: 2020, note: 'Importware geröstet; global OWID/P&N 2018 = 28,5 kg' },
  { re: /\bavocado\w*\b/, kg: 0.6, unit: 'kg', source: 'ifeu (Reinhardt et al., 2020)', year: 2020, note: 'Durchschnitt; Peru-Import ca. 0,8 kg' },
  { re: /\b(dunkle\s*schokolade|zartbitter\w*)\b/, kg: 10.5, unit: 'kg', source: 'Agribalyse / Poore & Nemecek (2018) – angepasst', year: 2018, note: 'Hoher Kakaoanteil; OWID global bis 46,7 kg' },
  { re: /\b(schokolade|vollmilchschokolade|twix|snickers|nutella|schokocreme|schokosauce)\b/, kg: 4.1, unit: 'kg', source: 'ifeu (Reinhardt et al., 2020)', year: 2020, note: 'Vollmilchschokolade ca. 35 % Kakao' },
  { re: /\b(lachs|salm[oó]n)\b/, kg: 6.3, unit: 'kg', source: 'ifeu (Reinhardt et al., 2020)', year: 2020 },
  { re: /\b(gambas|garnele\w*|shrimp|scampi)\b/, kg: 12.0, unit: 'kg', source: 'Poore & Nemecek (2018) / OWID', year: 2018 },
  { re: /\b(rind\w*|beef|steak|rinderhack|entrec[oô]te|roastbeef)\b/, kg: 13.6, unit: 'kg', source: 'ifeu (Reinhardt et al., 2020)', year: 2020, note: 'Konventionell DE' },
  { re: /\b(schwein\w*|schnitzel|kotelett|speck|bacon|schinken|salami|bratwurst)\b/, kg: 4.1, unit: 'kg', source: 'ifeu (Reinhardt et al., 2020)', year: 2020 },
  { re: /\b(hähnchen|haehnchen|huhn|chicken|pute\w*|truthahn|geflügel)\b/, kg: 3.2, unit: 'kg', source: 'ifeu (Reinhardt et al., 2020)', year: 2020 },
  { re: /\b(k[äa]se|gouda|cheddar|parmesan|emmental\w*|feta|mozzarella|camembert|halloumi)\b/, kg: 5.7, unit: 'kg', source: 'ifeu (Reinhardt et al., 2020)', year: 2020, note: 'Schnitt-/Hartkäse' },
  { re: /\b(butter|ghee)\b/, kg: 9.0, unit: 'kg', source: 'ifeu (Reinhardt et al., 2020)', year: 2020 },
  { re: /\b(eis|eier|freilandeier|bio-eier)\b/, kg: 1.8, unit: 'kg', source: 'ifeu (Reinhardt et al., 2020)', year: 2020, skipRe: /\b(eiscreme|speiseeis|eistee|eiswürfel)\b/ },
  { re: /\b(reis|basmati|jasminreis|risotto)\b/, kg: 3.1, unit: 'kg', source: 'ifeu (Reinhardt et al., 2020)', year: 2020, skipRe: /\b(reiswaffel\w*|reisdrink)\b/ },
  { re: /\b(haferdrink|hafermilch|oatly)\b/, kg: 0.3, unit: 'l', source: 'ifeu (Reinhardt et al., 2020)', year: 2020 },
  { re: /\b(sojadrink|sojamilch|sojajoghurt|alpro\s*soja)\b/, kg: 0.98, unit: 'l', source: 'Poore & Nemecek (2018) / OWID', year: 2018 },
  { re: /\b(tofu|räuchertofu|my\s*veggie\s*tofu)\b/, kg: 1.0, unit: 'kg', source: 'ifeu (Reinhardt et al., 2020)', year: 2020 },
  { re: /\b(defined\s*meat|redefined\s*meat|plant[\s-]*based|vegan\w*\s*(schnetzel|burger|chicken|cevapcici|hack)|vegetarisch\w*\s*(cevapcici|burger|schnetzel)|beyond|impossible|garden\s*gourmet|like\s*(meat|chicken))\b/, kg: 2.0, unit: 'kg', source: 'Agribalyse / CONCITO Big Climate Database', year: 2023 },
  { re: /\b(becel|margarine)\b/, kg: 1.4, unit: 'kg', source: 'ifeu (Reinhardt et al., 2020)', year: 2020 },
  { re: /\b(oliven[öo]l|olive\s*oil)\b/, kg: 3.0, unit: 'l', source: 'Agribalyse / CONCITO', year: 2023 },
  { re: /\b(pommes|fries|fritten)\b/, kg: 0.75, unit: 'kg', source: 'Agribalyse / CONCITO', year: 2023 },
  { re: /\b(pizza\s*margherita)\b/, kg: 1.7, unit: 'kg', source: 'Agribalyse (ADEME/INRAE)', year: 2023 },
  { re: /\b(pizza)\b/, kg: 3.2, unit: 'kg', source: 'Agribalyse (ADEME/INRAE)', year: 2023, skipRe: /\bpizzateig\b/ },
  { re: /\b(bier|pils|weizenbier|radler|helles|k[öo]lsch)\b/, kg: 0.5, unit: 'l', source: 'ifeu (Reinhardt et al., 2020)', year: 2020 },
  { re: /\b(wein|rotwein|weißwein|weisswein|ros[eé]|sekt|prosecco|aperol\s*spritz)\b/, kg: 1.3, unit: 'l', source: 'ifeu (2020) / Agribalyse', year: 2020 },
  { re: /\b(mineralwasser|sprudel|wasser)\b/, kg: 0.15, unit: 'l', source: 'ifeu (Reinhardt et al., 2020)', year: 2020 }
];

function co2LookupRefFactor(name, category, opts = {}) {
  if (opts && opts.co2Override && opts.co2KgPerUnit !== null && opts.co2KgPerUnit !== undefined && Number.isFinite(Number(opts.co2KgPerUnit))) {
    return { val: Number(opts.co2KgPerUnit), unit: opts.co2Unit || 'kg', source: opts.co2Source || 'Manueller Override', year: opts.co2Year || null, isOverride: true };
  }
  const cat = String(category || '');
  if (cat === 'Haushalt & Hygiene' || opts.nonFood) {
    return { val: 0, unit: 'kg', source: 'Non-Food (getrennt vom Lebensmittel-CO₂)', year: 2026, isNonFood: true };
  }
  const low = String(name || '').toLowerCase();
  for (const r of CO2_ITEM_REF_OVERRIDES) {
    if (r.skipRe && r.skipRe.test(low)) continue;
    if (r.re.test(low)) return { val: r.kg, unit: r.unit || 'kg', source: r.source, year: r.year || null, isItemRef: true };
  }
  if (typeof invCategoryCo2Info === 'function' && cat) {
    const info = invCategoryCo2Info(cat);
    if (info && info.kg !== null && info.kg !== undefined && Number.isFinite(info.kg)) {
      return { val: info.kg, unit: info.unit || 'kg', source: info.source || 'Kategorie-Standard', year: info.year || null, isCategoryRef: true };
    }
  }
  return null;
}

function co2ReportFactorVal(actId, dateStr) {
  const f = co2FindFactor(actId, dateStr);
  if (f) return { val: co2FactorValue(f), unit: co2NormalizeUnit(f.unit, CO2_ACTIVITIES[actId]?.isFuel ? 'liter' : 'kg', !!CO2_ACTIVITIES[actId]?.isFuel), fromDb: true };
  return { val: CO2_REPORT_FALLBACK[actId] || 0, unit: CO2_ACTIVITIES[actId]?.isFuel ? 'liter' : 'kg', fromDb: false };
}

function co2UnitDivisor(unit) {
  const u = String(unit || '').trim().toLowerCase();
  if (u === 'kg' || u === 'l' || u === 'liter') return 1000;
  if (u === '100g' || u === '100ml' || u === '100 g' || u === '100 ml') return 100;
  return 1;
}

function co2EstimateGrams(name, category, unit, grams, dateStr, unitSize = 0, opts = {}) {
  if (category === 'Haushalt & Hygiene' || (opts && opts.nonFood)) {
    return { activityType: '', kg: 0, fromDb: false, source: 'Non-Food (getrennt)', factorKg: 0 };
  }
  const actId = co2ClassifyItem({ name, category, unit, consumptionType: 'STOCK' });
  let g = Math.abs(Number(grams) || 0);
  if (g <= 0) return null;
  const isDisc = typeof invIsDiscreteUnit === 'function' ? invIsDiscreteUnit(unit) : (unit === 'Stk' || unit === 'PIECE');
  if (isDisc) {
    let us = Number(unitSize) || 0;
    if (!(us > 0) && name && typeof invFindMatch === 'function') {
      try { const m = invFindMatch(name); if (m && Number(m.unitSize) > 0) us = Number(m.unitSize); } catch (e) {}
    }
    if (!(us > 0) && name && typeof state !== 'undefined' && Array.isArray(state.materials) && typeof matSlug === 'function') {
      const sl = matSlug(name);
      const rm = state.materials.find(x => x.materialType === 'RAW' && (matSlug(x.name) === sl || (x.aliases || []).includes(sl)));
      if (rm && Number(rm.unitSize) > 0) us = Number(rm.unitSize);
    }
    if (!(us > 0)) return null;
    g = g * us;
  }
  // 1. Manueller Artikel-Override oder validierte Artikel-Referenz (Ausreißer wie Kaffee, Avocado, Lachs, Tofu, Haferdrink)
  const ref = co2LookupRefFactor(name, category, opts);
  if (ref && (ref.isOverride || ref.isItemRef)) {
    const qty = g / co2UnitDivisor(ref.unit);
    return { activityType: actId || 'food_veg', kg: qty * ref.val, fromDb: false, source: ref.source, factorKg: ref.val };
  }
  // 2. Supabase emission_factors (falls geladen)
  if (actId && CO2_ACTIVITIES[actId] && !CO2_ACTIVITIES[actId].isFuel) {
    const dbF = co2FindFactor(actId, dateStr);
    if (dbF) {
      const fUnit = co2NormalizeUnit(dbF.unit, 'kg', false);
      const val = co2FactorValue(dbF);
      return { activityType: actId, kg: (g / co2UnitDivisor(fUnit)) * val, fromDb: true, source: 'Stash emission_factors', factorKg: val };
    }
  }
  // 3. Validierter Kategorie-Default (ifeu / OWID / Agribalyse)
  if (ref && ref.isCategoryRef) {
    const qty = g / co2UnitDivisor(ref.unit);
    return { activityType: actId || 'food_veg', kg: qty * ref.val, fromDb: false, source: ref.source, factorKg: ref.val };
  }
  if (!actId || !CO2_ACTIVITIES[actId] || CO2_ACTIVITIES[actId].isFuel) return null;
  const { val, unit: fUnit, fromDb } = co2ReportFactorVal(actId, dateStr);
  const qty = g / co2UnitDivisor(fUnit);
  return { activityType: actId, kg: qty * val, fromDb, source: 'CO2_REPORT_FALLBACK', factorKg: val };
}

const CO2_ELECTRICITY_FALLBACK = 0.38; // kg CO2e / kWh (Strommix)

function co2ElectricityFactor(dateStr) {
  const f = co2FindFactor('electricity_grid', dateStr);
  if (f && co2FactorValue(f) > 0) return co2FactorValue(f);
  const cfg = (typeof state !== 'undefined' && state && state.settings && state.settings.co2Ledger) || {};
  const custom = Number(cfg.electricityFactorKgPerKwh);
  return Number.isFinite(custom) && custom > 0 ? custom : CO2_ELECTRICITY_FALLBACK;
}

function co2NonfoodEstimate(name, unit, qty, invItem = null) {
  const q = Math.abs(Number(qty) || 0);
  if (!(q > 0)) return 0;
  if (invItem && Number(invItem.co2PerUnitKg) > 0) return q * Number(invItem.co2PerUnitKg);
  if (typeof state !== 'undefined' && Array.isArray(state.materials) && typeof matSlug === 'function' && name) {
    const sl = matSlug(name);
    const rm = state.materials.find(x => x && x.materialType === 'RAW' && (matSlug(x.name) === sl || (x.aliases || []).includes(sl)));
    if (rm && Number(rm.co2PerUnitKg) > 0) return q * Number(rm.co2PerUnitKg);
  }
  const n = String(name || '').toLowerCase();
  const u = String(unit || '').toLowerCase();
  if (/tab|kapsel/.test(n) || u === 'tabs') return q * 0.025;
  if (/schwamm|lappen/.test(n)) return q * 0.015;
  if (/küchenrolle|papier|backpapier|tuch/.test(n) || u === 'blatt') return q * 0.003;
  if (/spül|reinig|seife|wasch/.test(n)) return u === 'ml' ? q * 0.002 : q * 0.005;
  return q * 0.004;
}

function co2CalcRecipeTotal(rec, mult = 1, selectedOptions = null, dateStr = undefined) {
  const m = Number(mult) || 1;
  const items = typeof resolveRecipeItems === 'function' ? resolveRecipeItems(rec, selectedOptions) : ((rec && rec.items) || []);
  let foodKg = 0, nonfoodKg = 0, energyKg = 0, energyKwh = 0;
  const ef = co2ElectricityFactor(dateStr);
  items.forEach(it => {
    if (!it) return;
    const pt = typeof recipePosType === 'function' ? recipePosType(it) : (it.posType || 'L');
    if (pt === 'E') {
      const kwh = (typeof recipeEnergyKwh === 'function' ? recipeEnergyKwh(it) : (Number(it.kwh) || 0)) * m;
      energyKwh += kwh;
      energyKg += kwh * ef;
    } else if (pt === 'N') {
      const inv = typeof invFindMatch === 'function' ? invFindMatch(it.name) : null;
      nonfoodKg += co2NonfoodEstimate(it.name, it.unit, (Number(it.grams) || 0) * m, inv);
    } else {
      const inv = typeof invFindMatch === 'function' ? invFindMatch(it.name) : null;
      const us = Number(it.unitSize) || (inv && Number(inv.unitSize)) || 0;
      const est = co2EstimateGrams(it.name || '', (inv && inv.category) || '', it.unit || 'g', (Number(it.grams) || 0) * m, dateStr, us);
      if (est) foodKg += est.kg;
    }
  });
  return {
    foodKg: Math.round(foodKg * 10000) / 10000,
    nonfoodKg: Math.round(nonfoodKg * 10000) / 10000,
    energyKg: Math.round(energyKg * 10000) / 10000,
    energyKwh: Math.round(energyKwh * 10000) / 10000,
    totalKg: Math.round((foodKg + nonfoodKg + energyKg) * 10000) / 10000
  };
}

const co2State = {
  factors: null,
  costObjects: null,
  loading: false,
  loadFailed: false,
  busy: false,
  msg: '',
  msgErr: false,
  journalView: 'local',     // 'dashboard' | 'local' | 'remote'
  journalFilter: 'all',     // 'all' | 'synced' | 'pending' | 'fuel' | 'food' | 'household'
  journalMonth: '',
  journalQ: '',
  journalBusyId: '',
  splitActOpenId: '',
  splitScopedIds: null,
  splitQ: '',
  pullingStash: false,
  remoteRows: null,
  remoteLoading: false,
  remoteErr: '',
  dashboardMonth: '',
  dashboardRows: null,
  dashboardRange: '',
  dashboardLoading: false,
  dashboardErr: '',
  journalInfoOpen: false,
  batchBusy: false,
  batchSummary: '',
  batchErrs: {},
  remoteFilter: 'all'
};

// Minimalistische 1,5px-Stroke-SVG-Icons (ohne gefüllte Flächen / Emojis)
const CO2_SVG_PATHS = {
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>',
  undo: '<path d="M3 10h10a5 5 0 0 1 0 10h-2"/><polyline points="7 6 3 10 7 14"/>',
  alert: '<path d="M12 3 2 20h20Z"/><path d="M12 10v4"/><path d="M12 17h.01"/>',
  recycle: '<path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5"/><path d="M11 19h8.203a1.83 1.83 0 0 0 1.556-.89 1.784 1.784 0 0 0 0-1.775l-1.226-2.12"/><path d="m14 16-3 3 3 3"/><path d="M8.293 13.596 7.196 9.5 3.1 10.598"/><path d="m9.344 5.811 1.093-1.892A1.83 1.83 0 0 1 11.985 3a1.784 1.784 0 0 1 1.546.888l3.943 6.843"/><path d="m13.378 9.633 4.096 1.098 1.097-4.096"/>',
  chart: '<line x1="6" y1="20" x2="6" y2="14"/><line x1="12" y1="20" x2="12" y2="6"/><line x1="18" y1="20" x2="18" y2="10"/>',
  bookOpen: '<path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2Z"/><path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7Z"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  arrowLeft: '<path d="m15 18-6-6 6-6"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  scale: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 10a5 5 0 0 1 10 0"/><path d="M12 10l2-2"/>',
  train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14"/><path d="M8 17l-2 4"/><path d="M16 17l2 4"/><circle cx="8.5" cy="14" r=".75"/><circle cx="15.5" cy="14" r=".75"/>',
  pin: '<path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z"/><circle cx="12" cy="11" r="2"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>'
};

function co2Svg(name, cls = 'w-3.5 h-3.5 shrink-0') {
  const path = CO2_SVG_PATHS[name];
  if (!path) return '';
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

function co2FmtKgOrHint(v, opts = {}) {
  const num = Number(v) || 0;
  const hasMissing = Array.isArray(opts.missingFactors) && opts.missingFactors.length > 0;
  if (num <= 0) {
    const title = hasMissing
      ? `Kein Emissionsfaktor hinterlegt (${opts.missingFactors.join(', ')})`
      : 'Kein Emissionsfaktor hinterlegt oder Wert = 0,00 kg';
    return {
      text: '—',
      sub: hasMissing ? (typeof t === 'function' ? t('co2.noFactor') : 'Kein Faktor') : '0,00 kg',
      title,
      isZero: true
    };
  }
  if (num < 0.005) {
    return {
      text: '< 0,01 kg',
      sub: `${num.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { minimumFractionDigits: 3, maximumFractionDigits: 4 })} kg`,
      title: `Rundung: tatsächlicher Wert ${num.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { minimumFractionDigits: 3, maximumFractionDigits: 4 })} kg CO₂e`,
      isZero: false
    };
  }
  return {
    text: co2FmtKg(num),
    sub: '',
    title: `${num.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { minimumFractionDigits: 2, maximumFractionDigits: 4 })} kg CO₂e`,
    isZero: false
  };
}

function co2Cfg() {
  state.settings = state.settings || {};
  if (!state.settings.co2Ledger || typeof state.settings.co2Ledger !== 'object') {
    state.settings.co2Ledger = {};
  }
  return state.settings.co2Ledger;
}

function co2FactorValue(row) {
  if (!row || typeof row !== 'object') return 0;
  const v = row.co2e_per_unit ?? row.kg_co2e_per_unit ?? row.factor_kg_co2e ?? row.co2e_kg ?? row.factor ?? row.emission_factor ?? 0;
  return Number.isFinite(Number(v)) ? Number(v) : 0;
}

function co2FactorActivity(row) {
  return String((row && (row.activity_type || row.category || row.code || row.id)) || '').trim();
}

// Gültigen Emissionsfaktor für activity_type und Datum aus Supabase-Stammdaten ermitteln
function co2FindFactor(activityType, bookingDate) {
  if (!Array.isArray(co2State.factors)) return null;
  const d = String(bookingDate || '').slice(0, 10);
  const hasExplicitFactor = r => (
    r.co2e_per_unit ?? r.kg_co2e_per_unit ?? r.factor_kg_co2e ?? r.co2e_kg ?? r.factor ?? r.emission_factor
  ) != null;
  const cands = co2State.factors.filter(r => {
    if (!r || r.is_active === false) return false;
    if (co2FactorActivity(r) !== activityType) return false;
    if (d && r.valid_from && String(r.valid_from).slice(0, 10) > d) return false;
    if (d && r.valid_to && String(r.valid_to).slice(0, 10) < d) return false;
    const val = co2FactorValue(r);
    return val > 0 || (val === 0 && hasExplicitFactor(r));
  });
  if (!cands.length) return null;
  const isFuel = !!CO2_ACTIVITIES[activityType]?.isFuel;
  const isDist = /^(cycling|running|walking|car_trip|public_transit|train_long|flight)$/.test(activityType);
  const unitRank = r => {
    const u = String((r && r.unit) || '').toLowerCase();
    if (isFuel) return (u === 'l' || u === 'liter') ? 2 : (u === 'ml' ? 1 : 0);
    if (isDist) return (u === 'km' || u === 'pkm') ? 2 : (u === 'm' ? 1 : 0);
    return u === 'kg' ? 2 : (u === 'g' ? 1 : 0);
  };
  cands.sort((a, b) => unitRank(b) - unitRank(a) || String(b.valid_from || '').localeCompare(String(a.valid_from || '')));
  return cands[0];
}

function co2IsInternalOrder(o) {
  if (!o) return false;
  const code = String(o.code || o.id || '').toUpperCase();
  const type = String(o.object_type || o.type || '').toUpperCase();
  return code.startsWith('IA_') || type === 'INTERNAL_ORDER';
}

function co2CostObjectLabel(o) {
  if (!o) return '';
  const code = o.code || o.id || '';
  const name = o.name || '';
  if (code && name && code !== name) return `${code} · ${name}`;
  return code || name || String(o.id || '');
}

const CO2_MONTH_NAMES_DE = [
  ['januar', 'jan'], ['februar', 'feb'], ['märz', 'maerz', 'mär', 'mrz'], ['april', 'apr'],
  ['mai'], ['juni', 'jun'], ['juli', 'jul'], ['august', 'aug'],
  ['september', 'sept', 'sep'], ['oktober', 'okt'], ['november', 'nov'], ['dezember', 'dez']
];

function co2OrderMatchesMonth(o, bookingDate) {
  if (!o || !co2IsInternalOrder(o)) return false;
  const d = String(bookingDate || '').slice(0, 10);
  if (!/^\d{4}-\d{2}/.test(d)) return false;
  const ym = d.slice(0, 7);
  const yyyy = ym.slice(0, 4);
  const yy = yyyy.slice(2, 4);
  const mm = ym.slice(5, 7);
  const mNum = Number(mm);

  // 1. Explizite Datums-/Periodenfelder am Objekt (inkl. Stash period_year / period_month)
  if (Number(o.period_year) === Number(yyyy) && Number(o.period_month) === mNum) return true;
  const pField = String(o.month || o.period || '').trim();
  if (pField && pField.slice(0, 7) === ym) return true;
  const start = String(o.valid_from || o.start_date || o.date_from || '').slice(0, 10);
  const end = String(o.valid_to || o.end_date || o.date_to || '').slice(0, 10);
  if (start || end) {
    const sYm = start ? start.slice(0, 7) : '0000-00';
    const eYm = end ? end.slice(0, 7) : '9999-99';
    return ym >= sYm && ym <= eYm;
  }

  // 2. Monat/Jahr aus Code oder Bezeichnung erkennen (z. B. IA_2026_12_..., 12/2026, Dezember 2026)
  const txt = `${o.code || ''} ${o.id || ''} ${o.name || ''}`.toLowerCase();
  if (new RegExp(`(?:^|[^0-9])(${yyyy}[-_./]?${mm}|${mm}[-_./]${yyyy}|${mm}[-_./]${yy})(?:$|[^0-9])`).test(txt)) {
    return true;
  }
  const yearMatch = txt.match(/\b(20\d{2})\b/);
  if (yearMatch && yearMatch[1] !== yyyy) return false;
  const words = CO2_MONTH_NAMES_DE[mNum - 1] || [];
  return words.some(w => new RegExp(`(^|[^a-zäöüß])${w}([^a-zäöüß]|$)`, 'i').test(txt));
}

function co2MatchingOrders(bookingDate) {
  const list = (co2State.costObjects || []).filter(o => o && o.is_active !== false);
  return list.filter(o => co2OrderMatchesMonth(o, bookingDate));
}

function co2CostObjectOptionsHtml(selectedId, bookingDate = '') {
  const activeObjs = (co2State.costObjects || []).filter(o => o && o.is_active !== false);
  const matchedIa = bookingDate ? activeObjs.filter(o => co2OrderMatchesMonth(o, bookingDate)) : [];
  const matchedIds = new Set(matchedIa.map(o => String(o.id)));
  const costCenters = activeObjs.filter(o => !co2IsInternalOrder(o));
  const otherIa = activeObjs.filter(o => co2IsInternalOrder(o) && !matchedIds.has(String(o.id)));

  const renderOpt = o => `<option value="${invEsc(o.id)}" ${String(o.id) === String(selectedId) ? 'selected' : ''}>${invEsc(co2CostObjectLabel(o))}</option>`;
  const parts = [];
  if (matchedIa.length) {
    const ym = String(bookingDate).slice(0, 7);
    const ymLbl = ym.length === 7 ? `${ym.slice(5)}/${ym.slice(0, 4)}` : ym;
    parts.push(`<optgroup label="★ Passende Innenaufträge (${invEsc(ymLbl)})">${matchedIa.map(renderOpt).join('')}</optgroup>`);
  }
  if (costCenters.length) {
    parts.push(`<optgroup label="Kostenstellen">${costCenters.map(renderOpt).join('')}</optgroup>`);
  }
  if (otherIa.length) {
    parts.push(`<optgroup label="${matchedIa.length ? 'Weitere Innenaufträge' : 'Innenaufträge'}">${otherIa.map(renderOpt).join('')}</optgroup>`);
  }
  return parts.join('');
}

// Standard-Kostenträger: getrennt nach Bereich (Ernährung vs. Tank/Mobilität)
function co2DefaultCostObject(isFuel = false) {
  const list = (co2State.costObjects || []).filter(o => o && o.is_active !== false);
  if (!list.length) return null;
  const cfg = co2Cfg();
  if (isFuel) {
    if (cfg.fuelCostObjectId) {
      const savedFuel = list.find(o => String(o.id) === String(cfg.fuelCostObjectId));
      if (savedFuel) return savedFuel;
    }
    const mob = list.find(o => /mobility|auto|pkw|fahrt|sprit|tank/i.test(String(o.default_sector || '') + ' ' + String(o.name || '') + ' ' + String(o.code || '')));
    if (mob) return mob;
  }
  const savedId = cfg.costObjectId;
  if (savedId) {
    const saved = list.find(o => String(o.id) === String(savedId));
    if (saved) return saved;
  }
  const std = list.find(o =>
    String(o.code || '').toUpperCase() === '1100-ALLTAG'
    || String(o.id || '').toUpperCase() === '1100-ALLTAG'
    || /1100-alltag|ernährung/i.test(String(o.name || '') + ' ' + String(o.code || ''))
  );
  if (std) return std;
  return list[0];
}

function co2EffectiveCostObject(p, actId, isFuel = false) {
  const list = (co2State.costObjects || []).filter(o => o && o.is_active !== false);
  if (p && p.co2CostObjects && actId && p.co2CostObjects[actId]) {
    const byAct = list.find(o => String(o.id) === String(p.co2CostObjects[actId]));
    if (byAct) return byAct;
  }
  if (p && p.co2CostObjectId) {
    const byPur = list.find(o => String(o.id) === String(p.co2CostObjectId));
    if (byPur) return byPur;
  }
  return co2DefaultCostObject(isFuel);
}

function co2SetCostObject(id) {
  const cfg = co2Cfg();
  if (id) cfg.costObjectId = id; else delete cfg.costObjectId;
  saveState();
  if (typeof sfRenderExport === 'function') sfRenderExport();
  if (document.getElementById('co2SplitModal')) co2RenderSplitModal();
}

function co2SetFuelCostObject(id) {
  const cfg = co2Cfg();
  if (id) cfg.fuelCostObjectId = id; else delete cfg.fuelCostObjectId;
  saveState();
  if (typeof sfRenderExport === 'function') sfRenderExport();
  if (document.getElementById('co2SplitModal')) co2RenderSplitModal();
}

function co2SetTimelineInternalOrder(id) {
  const cfg = co2Cfg();
  if (id) cfg.timelineInternalOrderId = id; else delete cfg.timelineInternalOrderId;
  saveState();
  if (typeof sfRenderExport === 'function') sfRenderExport();
}

function co2SetPurchaseCostObject(purId, costObjectId, rerender = 'export') {
  const p = (state.purchases || []).find(x => x && x.id === purId);
  if (!p) return;
  if (costObjectId) p.co2CostObjectId = costObjectId;
  else delete p.co2CostObjectId;
  saveState();
  if (rerender === 'journal') co2RenderJournal();
  else if (rerender === 'split') co2RenderSplitModal();
  else if (typeof sfRenderExport === 'function') sfRenderExport();
}

function co2SetPurchaseActCostObject(purId, actId, costObjectId, rerender = 'export') {
  const p = (state.purchases || []).find(x => x && x.id === purId);
  if (!p || !actId) return;
  if (!p.co2CostObjects || typeof p.co2CostObjects !== 'object') p.co2CostObjects = {};
  if (costObjectId) p.co2CostObjects[actId] = costObjectId;
  else delete p.co2CostObjects[actId];
  if (!Object.keys(p.co2CostObjects).length) delete p.co2CostObjects;
  saveState();
  if (rerender === 'journal') co2RenderJournal();
  else if (rerender === 'split') co2RenderSplitModal();
  else if (typeof sfRenderExport === 'function') sfRenderExport();
}

// ---------- Klassifizierung: Artikel -> activity_type ----------
function co2ClassifyItem(it, store = '') {
  if (!it) return '';
  if (it.activityType && CO2_ACTIVITIES[it.activityType]) return it.activityType;

  const txt = `${it.name || ''} ${it.rawName || ''}`.toLowerCase();
  const st = String(store || '').toLowerCase();
  const cons = String(it.consumptionType || '').toUpperCase();
  const tag = String(it.accountTag || '').toUpperCase();

  // 1. Tankquittung / Kraftstoff (Benzin / Diesel)
  const isGasStation = /\b(aral|shell|esso|jet|total|star|hem|avia|orlen|agip|eni|omv|tankstelle|sb-tank|tankhof)\b/i.test(st);
  const hasFuelWord = /\b(diesel|benzin|super\s*e5|super\s*e10|super\s*plus|kraftstoff|e10|e5|v-power|ultimate\s*102|roz\s*9[58]|b7|hvo100)\b/i.test(txt);
  const isFuel = tag === 'FUEL'
    || it.unit === 'l'
    || (cons === 'NON_FOOD' && hasFuelWord)
    || (isGasStation && (hasFuelWord || /\bsuper\b/i.test(txt)) && cons !== 'STOCK' && cons !== 'DIRECT_FOOD');

  if (isFuel) {
    if (/\b(diesel|b7|hvo)\b/i.test(txt)) return 'car_diesel';
    return 'car_petrol';
  }

  // 2. Lebensmittel (nur STOCK oder DIRECT_FOOD; keine reinen Sport-/Haushaltsartikel)
  if (cons !== 'STOCK' && cons !== 'DIRECT_FOOD') return '';
  if (tag && tag !== 'FOOD_STOCK' && tag !== 'SUPPLEMENT_STOCK' && tag !== 'DIRECT_FOOD') return '';

  const cat = String(it.category || '');
  // Non-Food / Haushalt & Hygiene getrennt vom Lebensmittel-CO2 halten
  if (cat === 'Haushalt & Hygiene' || cat === 'Rezepte / Gerichte') return '';
  // Pflanzliche Alternativen (inkl. Haferdrink, Sojamilch, Tofu, Defined Meat) zuerst erkennen
  if (cat === 'Pflanzliche Alternativen') {
    return /\b(haferdrink|hafermilch|sojadrink|sojamilch|mandeldrink|mandelmilch|kokosdrink|reisdrink|erbsendrink)\b/i.test(txt)
      ? 'food_drinks'
      : 'food_plant_alt';
  }
  // Pflanzliche Milch-Alternativen als Getränke erkennen
  if (/\b(haferdrink|hafermilch|sojadrink|sojamilch|mandeldrink|mandelmilch|kokosdrink|reisdrink|erbsendrink)\b/i.test(txt)) return 'food_drinks';
  // Pflanzliche Fleisch-/Käse-Alternativen zwingend VOR Fleisch/Geflügel/Burger erkennen
  if (/\b(tofu|tempeh|seitan|vegan\w*|veggie|fleischersatz|plant[\s-]*based|pflanzlich\w*|meatless|beyond|impossible|defined\s*meat|redefined\s*meat|garden\s*gourmet|like\s*(?:meat|chicken|gyros|döner)|vegetarisch\w*|becel)\b/i.test(txt)) {
    return 'food_plant_alt';
  }

  if (/\b(rind\w*|beef|steak|entrecôte|entrecote|roastbeef|rinderhack|kalb\w*|lamm\w*|whopper|big\s*mac|cheeseburger|hamburger)\b/i.test(txt)) {
    return 'food_beef';
  }
  if (cat === 'Fleisch & Fisch' || /\b(hackfleisch|wurst|salami|schinken|speck|bacon|fleisch|hähnchen|haehnchen|huhn|chicken|nuggets|pute\w*|truthahn|schwein\w*|schnitzel|kotelett|lachs|thunfisch|fisch|garnele\w*|gambas|forelle|kabeljau|hering|matjes|bratwurst|currywurst)\b/i.test(txt)) {
    return 'food_meat_other';
  }
  if (cat === 'Milchprodukte & Eier' || cat === 'Milchprodukte' || /\b(milch|joghurt|quark|käse|kaese|butter|sahne|skyr|mozzarella|frischkäse|frischkaese|parmesan|feta|gouda|cheddar|ei|eier|buttermilch|kefir|ayran|whey|proteinpulver)\b/i.test(txt)) {
    return 'food_dairy';
  }
  if (cat === 'Getränke (alkoholfrei)' || cat === 'Alkohol & Bier' || cat === 'Getränke' || /\b(wasser|mineralwasser|sprudel|saft|cola|coca|pepsi|fanta|sprite|limo|limonade|schorle|bier|radler|wein|sekt|whisky|cointreau|(?:röst|roest|bohnen|filter|milch|eis|instant|pulver)?kaffee\w*|caff[eèé]\w*|cappuccino\w*|latte|macchiato|americano|cold\s*brew|espresso\w*|tee|eistee|smoothie|energy|drink)\b/i.test(txt)) {
    return 'food_drinks';
  }
  if (cat === 'Außer-Haus / Fertiggerichte' || cat === 'Süßes & Snacks' || /\b(pommes|fries|fritten|kroketten|wedges|kartoffelecken|chips|nachos|pizza|tiefkühlpizza|flammkuchen|burger|wrap|döner|doener|falafel|sandwich|hot\s*dog|ramen|fertiggericht\w*|schokolade|schoko\w*|twix|keks\w*|kuchen|torte|eis|eiscreme|gummibär\w*|bonbon\w*|riegel|proteinriegel|dip|ketchup|mayo|mayonnaise|sauce|soße)\b/i.test(txt)) {
    return 'food_convenience';
  }
  if (cat === 'Backwaren & Backzutaten' || cat === 'Backwaren' || cat === 'Backzutaten' || cat === 'Hülsenfrüchte & Trockenvorrat' || /\b(brot|brötchen|broetchen|toast|baguette|ciabatta|croissant|laugen\w*|brezel|mehl|haferflocken|müsli|muesli|cornflakes|nudel\w*|pasta|spaghetti|penne|reis|basmati|risotto|couscous|bulgur|polenta|quinoa|grieß|griess|kartoffel\w*|knödel|knoedel)\b/i.test(txt)) {
    return 'food_grains';
  }
  return 'food_veg';
}

function co2ItemRawQty(it, actId) {
  const q = Number(it.quantity) || 0;
  let pack = Number(it.packSizeGrams) || 0;
  if (!(pack > 0) && (typeof invIsDiscreteUnit === 'function' ? invIsDiscreteUnit(it.unit) : it.unit === 'Stk')) {
    const inv = (it.invKey && typeof state !== 'undefined' && state.inventory?.[it.invKey])
      || (it.name && typeof invFindMatch === 'function' ? invFindMatch(it.name) : null);
    if (inv && Number(inv.unitSize) > 0) pack = Number(inv.unitSize);
  }
  if (actId === 'car_petrol' || actId === 'car_diesel') {
    if (it.unit === 'l') return q * (pack > 0 ? pack : 1);
    if (it.unit === 'ml') return (q * pack) / 1000;
    return q * pack;
  }
  return q * pack;
}

function co2ConvertQty(rawQty, itemUnit, targetUnit, isFuel) {
  const uSrc = String(itemUnit || (isFuel ? 'liter' : 'kg')).trim().toLowerCase().replace(/\s+/g, '');
  const uDst = co2NormalizeUnit(targetUnit, isFuel ? 'liter' : 'kg', isFuel);
  if (isFuel) {
    if (uSrc === 'ml' && uDst === 'liter') return rawQty / 1000;
    return rawQty;
  }
  return rawQty / co2UnitDivisor(uDst);
}

// ---------- Laden von emission_factors & fin_cost_objects ----------
async function co2LoadMeta(silent = false) {
  if (typeof flSession !== 'function' || !flSession()) return false;
  co2State.loading = true; co2State.loadFailed = false;
  try {
    const [factors, costObjects] = await Promise.all([
      flRest('emission_factors?select=*'),
      flRest('fin_cost_objects?select=*&order=id')
    ]);
    co2State.factors = Array.isArray(factors) ? factors : [];
    co2State.costObjects = Array.isArray(costObjects) ? costObjects : [];
    co2State.msg = '';
    return true;
  } catch (e) {
    co2State.loadFailed = true;
    co2State.msg = typeof t === 'function' ? t('co2.metaLoadErr', { err: e.message || e }) : ('CO₂-Stammdaten laden fehlgeschlagen: ' + (e.message || e));
    co2State.msgErr = true;
    if (!silent && typeof sfRenderExport === 'function') sfRenderExport();
    return false;
  } finally {
    co2State.loading = false;
    if (!silent && typeof sfRenderExport === 'function') sfRenderExport();
  }
}

// ---------- Zeilen für carbon_ledger aus einem Einkauf/Tankbeleg ableiten ----------
function co2BuildRowsForPurchase(p) {
  if (!p || !Array.isArray(p.items) || !p.items.length) return { rows: [], missingFactors: [] };
  const date = String(p.date || '').slice(0, 10) || (typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10));
  const grouped = new Map();

  p.items.forEach(it => {
    const actId = co2ClassifyItem(it, p.store);
    if (!actId || !CO2_ACTIVITIES[actId]) return;
    const act = CO2_ACTIVITIES[actId];
    const rawQty = co2ItemRawQty(it, actId);
    if (rawQty <= 0) return;
    const ownShare = act.isFuel ? 1 : (1 - (typeof invGuestPct === 'function' ? invGuestPct(it) : 0) / 100);
    if (ownShare <= 0) return;

    let effActId = actId;
    let factor = co2FindFactor(effActId, date);
    if (!factor && act.stashFallback) {
      const fbFactor = co2FindFactor(act.stashFallback, date);
      if (fbFactor) { effActId = act.stashFallback; factor = fbFactor; }
    }
    if (!factor) {
      grouped.set(actId + ':missing', { missing: actId });
      return;
    }
    const effAct = CO2_ACTIVITIES[effActId] || act;
    const rawTargetUnit = factor.unit || (effAct.isFuel ? 'liter' : 'kg');
    const uRule = co2UnitRule(rawTargetUnit, effAct.isFuel ? 'liter' : 'kg', effAct.isFuel);
    const targetUnit = uRule.unit;
    const qty = co2ConvertQty(rawQty * ownShare, it.unit, targetUnit, effAct.isFuel);
    if (qty <= 0) return;

    const prev = grouped.get(effActId) || { actId: effActId, act: effAct, factor, targetUnit, factorScale: uRule.factorScale, qty: 0, names: [] };
    prev.qty += qty;
    if (it.name) prev.names.push(String(it.name));
    grouped.set(effActId, prev);
  });

  const rows = [];
  const missingFactors = [];
  grouped.forEach(g => {
    if (g.missing) { missingFactors.push(g.missing); return; }
    const fVal = co2FactorValue(g.factor) * (Number(g.factorScale) || 1);
    const qty = invRound(g.qty, 3);
    const co2e = invRound(qty * fVal, 3);
    if (qty <= 0 || co2e <= 0) return;

    const costObj = co2EffectiveCostObject(p, g.actId, g.act.isFuel);
    if (!costObj) return;

    const uniqNames = [...new Set(g.names)];
    const notesPrefix = p.store || (g.act.isFuel ? 'Tankstelle' : 'Kassenbon');
    const noteBody = uniqNames.slice(0, 4).join(', ') + (uniqNames.length > 4 ? ' …' : '');
    rows.push({
      booking_date: date,
      sector: co2NormalizeSector(g.factor.sector || costObj.default_sector || g.act.sector, g.act.isFuel ? 'mobility' : 'nutrition', g.actId),
      cost_object_id: costObj.id,
      activity_type: g.actId,
      quantity: qty,
      unit: co2NormalizeUnit(g.targetUnit, g.act.isFuel ? 'liter' : 'kg', g.act.isFuel),
      co2e_kg: co2e,
      is_offset_or_feedin: false,
      status: g.act.isFuel ? 'verified' : 'estimated',
      source_system: 'amber_inventory',
      source_ref_id: `amber:${p.id}:${g.actId}`,
      notes: noteBody ? `${notesPrefix}: ${noteBody}` : notesPrefix
    });
  });

  return { rows, missingFactors };
}

function co2PurchaseHasRelevantItems(p) {
  return !!(p && Array.isArray(p.items) && p.items.some(it => {
    const actId = co2ClassifyItem(it, p.store);
    return !!(actId && co2ItemRawQty(it, actId) > 0);
  }));
}

function co2PendingPurchases(purchases) {
  return (purchases || []).filter(p => p && !p.excludedFromEmber && !p.deleted_at && !p.co2SyncedAt && co2PurchaseHasRelevantItems(p));
}

// ---------- Sync nach Supabase (carbon_ledger) ----------
async function co2SyncPurchases(purchases, { silent = false } = {}) {
  const list = (purchases || []).filter(p => p && !p.excludedFromEmber && !p.deleted_at && co2PurchaseHasRelevantItems(p));
  if (!list.length) return { ok: 0, dup: 0, fail: 0, co2Total: 0 };
  if (typeof flSession !== 'function' || !flSession()) return { ok: 0, dup: 0, fail: 0, co2Total: 0 };

  if (!co2State.factors || !co2State.costObjects) {
    const loaded = await co2LoadMeta(true);
    if (!loaded) throw new Error(co2State.msg || (typeof t === 'function' ? t('co2.metaUnavailable') : 'CO₂-Stammdaten nicht verfügbar.'));
  }
  if (!(co2State.costObjects || []).some(o => o && o.is_active !== false)) {
    throw new Error(typeof t === 'function' ? t('co2.noCostObjects') : 'Keine aktiven Kostenträger in fin_cost_objects gefunden.');
  }

  const allRows = [];
  const missingSet = new Set();
  const byPur = new Map();
  list.forEach(p => {
    const { rows, missingFactors } = co2BuildRowsForPurchase(p);
    missingFactors.forEach(m => missingSet.add(m));
    if (rows.length) {
      allRows.push(...rows);
      byPur.set(p.id, rows);
    }
  });

  if (!allRows.length) {
    if (missingSet.size && !silent) {
      throw new Error('Fehlende emission_factors in Stash: ' + [...missingSet].join(', '));
    }
    return { ok: 0, dup: 0, fail: 0, co2Total: 0 };
  }

  // Idempotenz: bereits vorhandene source_ref_id in carbon_ledger ermitteln
  const existingRefs = new Set();
  const refs = allRows.map(r => r.source_ref_id);
  for (let i = 0; i < refs.length; i += 40) {
    const chunk = refs.slice(i, i + 40);
    const inList = chunk.map(r => `"${String(r).replace(/"/g, '')}"`).join(',');
    const found = await flRest(`carbon_ledger?select=source_ref_id&source_system=eq.amber_inventory&source_ref_id=in.(${encodeURIComponent(inList)})`).catch(() => []);
    (found || []).forEach(x => { if (x && x.source_ref_id) existingRefs.add(x.source_ref_id); });
  }

  const toInsert = allRows.filter(r => !existingRefs.has(r.source_ref_id));
  if (toInsert.length) {
    for (let i = 0; i < toInsert.length; i += 50) {
      await flRest('carbon_ledger', {
        method: 'POST',
        body: toInsert.slice(i, i + 50),
        prefer: 'return=minimal'
      });
    }
  }

  let ok = 0, dup = 0, co2Total = 0;
  const nowIso = new Date().toISOString();
  list.forEach(p => {
    const rows = byPur.get(p.id);
    if (!rows || !rows.length) return;
    const hadNew = rows.some(r => !existingRefs.has(r.source_ref_id));
    if (hadNew) ok++; else dup++;
    const sum = invRound(rows.reduce((s, r) => s + (Number(r.co2e_kg) || 0), 0), 3);
    co2Total = invRound(co2Total + sum, 3);
    p.co2SyncedAt = nowIso;
    p.co2Kg = sum;
  });
  saveState();

  if (missingSet.size && !silent && typeof showToast === 'function') {
    showToast('Hinweis: Fehlende Faktoren in Stash: ' + [...missingSet].join(', '));
  }
  return { ok, dup, fail: 0, co2Total };
}

async function co2SyncAllPending() {
  if (co2State.busy) return;
  const pending = co2PendingPurchases(state.purchases || []);
  const pendingCons = co2PendingConsumptionDocs();
  const pendingConsRev = co2ConsumptionReversalQueue();
  const pendingLocal = co2JournalBuildLocalEntries().filter(e => !e.synced && (e.kind === 'household' || e.kind === 'waste') && Number(e.totalKg) > 0);
  if (!pending.length && !pendingCons.length && !pendingConsRev.length && !pendingLocal.length) return;
  co2State.busy = true;
  co2State.msg = `Sende CO₂-Buchungen (0/${pending.length + pendingCons.length + pendingLocal.length}) …`;
  co2State.msgErr = false;
  if (typeof sfRenderExport === 'function') sfRenderExport();
  if (document.getElementById('co2SplitModal')) co2RenderSplitModal();
  try {
    await co2PullCostObjectsFromStash(false).catch(() => {});
    const res = pending.length ? await co2SyncPurchases(pending) : { ok: 0, dup: 0, fail: 0, co2Total: 0 };
    const consRes = pendingCons.length ? await co2SyncConsumptionDocs(pendingCons, { silent: true }) : { ok: 0, dup: 0, co2Total: 0 };
    const hhRes = typeof hhSyncPending === 'function' ? await hhSyncPending(true).catch(() => ({ co2: 0 })) : { co2: 0 };
    const wlRes = typeof wlSyncPending === 'function' ? await wlSyncPending(true).catch(() => ({ co2: 0 })) : { co2: 0 };
    if (pendingConsRev.length) await co2ProcessConsumptionReversals().catch(() => {});
    const parts = [];
    const totalOk = res.ok + consRes.ok + (hhRes.co2 || 0) + (wlRes.co2 || 0);
    const totalCo2 = invRound(res.co2Total + consRes.co2Total, 3);
    if (totalOk) {
      parts.push(`${totalOk} Beleg(e) gebucht${totalCo2 > 0 ? ` (${totalCo2.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} kg CO₂e)` : ''}`);
    }
    if (res.dup + consRes.dup) parts.push(`${res.dup + consRes.dup} bereits im Ledger`);
    co2State.remoteRows = null;
    co2State.msg = parts.join(' · ') || 'Alles aktuell.';
    co2State.msgErr = false;
    if (typeof showToast === 'function' && parts.length) showToast('CO₂-Ledger: ' + parts.join(' · '));
  } catch (e) {
    co2State.msg = e.message || String(e);
    co2State.msgErr = true;
  } finally {
    co2State.busy = false;
    if (typeof sfRenderExport === 'function') sfRenderExport();
    if (document.getElementById('co2SplitModal')) co2RenderSplitModal();
  }
}

// ---------- Lösch-Queue für carbon_ledger ----------
function co2DeleteQueue() {
  const q = co2Cfg().pendingDeletes;
  return Array.isArray(q) ? q : [];
}

function co2DeleteQueueSet(list) {
  const cfg = co2Cfg();
  if (list.length) cfg.pendingDeletes = list; else delete cfg.pendingDeletes;
}

function co2OnPurchaseDeleted(p) {
  try {
    if (!p || !p.co2SyncedAt) return;
    const q = co2DeleteQueue().filter(id => id !== p.id);
    q.push(p.id);
    co2DeleteQueueSet(q);
    if (typeof flSession === 'function' && flSession()) {
      setTimeout(() => co2ProcessDeletes().catch(() => {}), 0);
    }
  } catch (e) { /* Löschen in Amber darf nie an CO2 scheitern */ }
}

async function co2ProcessDeletes() {
  const q = co2DeleteQueue();
  if (!q.length || typeof flSession !== 'function' || !flSession()) return;
  const keep = [];
  for (const pid of q) {
    try {
      await flRest(`carbon_ledger?source_system=eq.amber_inventory&source_ref_id=like.${encodeURIComponent('amber:' + pid + ':%')}`, {
        method: 'DELETE',
        prefer: 'return=minimal'
      });
    } catch (e) {
      keep.push(pid);
    }
  }
  co2DeleteQueueSet(keep);
  saveState();
}

// ---------- Verbrauchsbelege (GI_CONSUMPTION / DIRECT_CONSUMPTION) für carbon_ledger ----------
function co2ConsumptionReversalQueue() {
  const q = co2Cfg().pendingConsumptionReversals;
  return Array.isArray(q) ? q : [];
}

function co2ConsumptionReversalQueueSet(list) {
  const cfg = co2Cfg();
  if (list.length) cfg.pendingConsumptionReversals = list; else delete cfg.pendingConsumptionReversals;
}

function co2BuildRowsForConsumptionDoc(doc) {
  if (!doc || !doc.docId || doc.isReversed || doc.movementType === 'REVERSAL') return { rows: [], totalKg: 0 };
  if (doc.usage === 'HOUSEHOLD_261') return { rows: [], totalKg: 0 };
  if (doc.movementType !== 'GI_CONSUMPTION' && doc.movementType !== 'DIRECT_CONSUMPTION') return { rows: [], totalKg: 0 };

  const date = String(doc.postingDate || '').slice(0, 10) || (typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10));
  const grouped = new Map();

  (doc.items || []).forEach(l => {
    if (!l) return;
    const inv = l.foodId && typeof state !== 'undefined' && state.inventory ? state.inventory[l.foodId] : null;
    if (inv && inv.nonFood) return;
    const name = String(l.foodName || l.foodId || '').trim();
    if (!name) return;
    const actId = co2ClassifyItem({ name, category: (inv && inv.category) || '', unit: l.unit || 'g', consumptionType: 'STOCK' });
    if (!actId || !CO2_ACTIVITIES[actId] || CO2_ACTIVITIES[actId].isFuel) return;

    const absQty = Math.abs(Number(l.quantityGrams) || 0);
    if (!(absQty > 0)) return;
    let grams = absQty;
    const unit = String(l.unit || 'g');
    const isDisc = typeof invIsDiscreteUnit === 'function' ? invIsDiscreteUnit(unit) : (unit === 'Stk' || unit === 'PIECE');
    if (isDisc) {
      let us = Number(l.unitSize) || (inv && Number(inv.unitSize)) || 0;
      if (!(us > 0) && l.materialId && typeof matById === 'function') {
        const m = matById(l.materialId);
        if (m) us = typeof matUnitSize === 'function' ? matUnitSize(m, inv) : (Number(m.unitSize) || 0);
      }
      if (!(us > 0) && typeof invFindMatch === 'function') {
        try { const mInv = invFindMatch(name); if (mInv && Number(mInv.unitSize) > 0) us = Number(mInv.unitSize); } catch (e) {}
      }
      if (!(us > 0)) return;
      grams = absQty * us;
    }

    const act = CO2_ACTIVITIES[actId];
    let effActId = actId;
    let factor = co2FindFactor(effActId, date);
    if (!factor && act.stashFallback) {
      const fb = co2FindFactor(act.stashFallback, date);
      if (fb) { effActId = act.stashFallback; factor = fb; }
    }
    const rawFVal = factor ? co2FactorValue(factor) : (CO2_REPORT_FALLBACK[effActId] || CO2_REPORT_FALLBACK[actId] || 0);
    const uRule = co2UnitRule(factor && factor.unit, 'kg', false);
    const targetUnit = uRule.unit;
    const fVal = rawFVal * uRule.factorScale;
    const qty = grams / co2UnitDivisor(targetUnit);
    if (!(qty > 0) || !(fVal > 0)) return;

    const prev = grouped.get(effActId) || { actId: effActId, act: CO2_ACTIVITIES[effActId] || act, factor, fVal, fromDb: !!factor, targetUnit, qty: 0, names: [] };
    prev.qty += qty;
    prev.names.push(name);
    grouped.set(effActId, prev);
  });

  const costObj = co2DefaultCostObject(false);
  const rows = [];
  let totalKg = 0;
  grouped.forEach(g => {
    const qty = invRound(g.qty, 4);
    const co2e = invRound(qty * g.fVal, 4);
    if (!(qty > 0) || !(co2e > 0)) return;
    totalKg = invRound(totalKg + co2e, 4);
    const uniqNames = [...new Set(g.names)];
    const noteBody = uniqNames.slice(0, 4).join(', ') + (uniqNames.length > 4 ? ' …' : '');
    rows.push({
      booking_date: date,
      sector: co2NormalizeSector((g.factor && g.factor.sector) || (costObj && costObj.default_sector) || g.act.sector, 'nutrition', g.actId),
      cost_object_id: costObj ? costObj.id : null,
      activity_type: g.actId,
      quantity: qty,
      unit: co2NormalizeUnit(g.targetUnit, 'kg', false),
      emission_factor: g.fVal,
      co2e_kg: co2e,
      from_db_factor: g.fromDb,
      is_offset_or_feedin: false,
      status: 'estimated',
      source_system: 'amber_inventory',
      source_ref_id: `amber_cons:${doc.docId}:${g.actId}`,
      notes: `${doc.docId} · ${doc.referenceLabel || 'Verbrauch'}${noteBody ? ' (' + noteBody + ')' : ''}`
    });
  });
  return { rows, totalKg };
}

function co2OnConsumptionDocPosted(doc) {
  if (!doc || !doc.docId) return null;
  const { rows, totalKg } = co2BuildRowsForConsumptionDoc(doc);
  if (!rows.length) return null;
  doc.co2Consumption = {
    totalKg,
    status: 'pending',
    syncedAt: null,
    lines: rows.map(r => ({
      activity_type: r.activity_type,
      quantity: r.quantity,
      unit: r.unit,
      emission_factor: r.emission_factor,
      co2e_kg: r.co2e_kg,
      source_ref_id: r.source_ref_id
    }))
  };
  if (typeof flSession === 'function' && flSession()) {
    setTimeout(() => co2SyncConsumptionDocs([doc], { silent: true }).catch(() => {}), 0);
  }
  return doc.co2Consumption;
}

function co2PendingConsumptionDocs() {
  return (typeof state !== 'undefined' && Array.isArray(state.materialDocuments) ? state.materialDocuments : [])
    .filter(d => d && !d.isReversed && d.co2Consumption && d.co2Consumption.status === 'pending' && !d.co2Consumption.syncedAt);
}

async function co2SyncConsumptionDocs(docs, { silent = false } = {}) {
  const list = (docs || []).filter(d => d && !d.isReversed && d.co2Consumption && d.co2Consumption.status !== 'cancelled' && !d.co2Consumption.syncedAt);
  if (!list.length) return { ok: 0, dup: 0, co2Total: 0 };
  if (typeof flSession !== 'function' || !flSession()) return { ok: 0, dup: 0, co2Total: 0 };

  if (!co2State.factors || !co2State.costObjects) {
    const loaded = await co2LoadMeta(true);
    if (!loaded) { if (!silent) throw new Error(co2State.msg || 'CO₂-Stammdaten nicht verfügbar.'); return { ok: 0, dup: 0, co2Total: 0 }; }
  }
  if (!(co2State.costObjects || []).some(o => o && o.is_active !== false)) return { ok: 0, dup: 0, co2Total: 0 };

  const allRows = [];
  const byDoc = new Map();
  const validByDoc = new Map();
  list.forEach(doc => {
    const { rows } = co2BuildRowsForConsumptionDoc(doc);
    const valid = rows.filter(r => r.cost_object_id && r.from_db_factor);
    if (valid.length) {
      const payload = valid.map(({ emission_factor, from_db_factor, ...dbRow }) => dbRow);
      allRows.push(...payload);
      byDoc.set(doc.docId, payload);
      validByDoc.set(doc.docId, valid);
    }
  });
  if (!allRows.length) return { ok: 0, dup: 0, co2Total: 0 };

  const existingRefs = new Set();
  const refs = allRows.map(r => r.source_ref_id);
  for (let i = 0; i < refs.length; i += 40) {
    const chunk = refs.slice(i, i + 40);
    const inList = chunk.map(r => `"${String(r).replace(/"/g, '')}"`).join(',');
    const found = await flRest(`carbon_ledger?select=source_ref_id&source_system=eq.amber_inventory&source_ref_id=in.(${encodeURIComponent(inList)})`).catch(() => []);
    (found || []).forEach(x => { if (x && x.source_ref_id) existingRefs.add(x.source_ref_id); });
  }

  const toInsert = allRows.filter(r => !existingRefs.has(r.source_ref_id));
  if (toInsert.length) {
    for (let i = 0; i < toInsert.length; i += 50) {
      await flRest('carbon_ledger', { method: 'POST', body: toInsert.slice(i, i + 50), prefer: 'return=minimal' });
    }
  }

  let ok = 0, dup = 0, co2Total = 0;
  const nowIso = new Date().toISOString();
  list.forEach(doc => {
    const rows = byDoc.get(doc.docId);
    if (!rows || !rows.length) return;
    const hadNew = rows.some(r => !existingRefs.has(r.source_ref_id));
    if (hadNew) ok++; else dup++;
    const sum = invRound(rows.reduce((s, r) => s + (Number(r.co2e_kg) || 0), 0), 4);
    co2Total = invRound(co2Total + sum, 4);
    doc.co2Consumption.status = 'synced';
    doc.co2Consumption.syncedAt = nowIso;
    doc.co2Consumption.totalKg = sum;
    const validLines = validByDoc.get(doc.docId);
    if (validLines && validLines.length) {
      doc.co2Consumption.lines = validLines.map(r => ({
        activity_type: r.activity_type,
        quantity: r.quantity,
        unit: r.unit,
        emission_factor: r.emission_factor,
        co2e_kg: r.co2e_kg,
        source_ref_id: r.source_ref_id
      }));
    }
  });
  if (typeof saveState === 'function') saveState();
  return { ok, dup, co2Total };
}

function co2OnConsumptionDocReversed(origDoc, revDoc) {
  try {
    if (!origDoc || !origDoc.co2Consumption) return;
    const c = origDoc.co2Consumption;
    if (c.status === 'cancelled' || c.status === 'reversed') return;
    if (!c.syncedAt && c.status !== 'synced') {
      c.status = 'cancelled';
      c.reversedByDocId = revDoc ? revDoc.docId : null;
      return;
    }
    // Bereits nach Supabase synchronisiert -> Gegen-/Stornobuchung (kein hartes Löschen!)
    c.status = 'reversed';
    c.reversedByDocId = revDoc ? revDoc.docId : null;
    const revDate = (revDoc && revDoc.postingDate) || (typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10));
    const revId = (revDoc && revDoc.docId) || ('REV-' + origDoc.docId);
    const costObj = co2DefaultCostObject(false);
    const q = co2ConsumptionReversalQueue().slice();
    const seen = new Set(q.map(x => x && x.source_ref_id));
    (c.lines || []).forEach(l => {
      const refId = `amber_cons_rev:${revId}:${l.activity_type}`;
      if (seen.has(refId)) return;
      seen.add(refId);
      const act = CO2_ACTIVITIES[l.activity_type] || {};
      const norm = co2NormalizeQtyUnit(l.quantity, l.unit, act.isFuel ? 'liter' : 'kg', !!act.isFuel);
      q.push({
        booking_date: revDate,
        sector: co2NormalizeSector(act.sector, 'nutrition', l.activity_type),
        cost_object_id: costObj ? costObj.id : null,
        activity_type: l.activity_type,
        quantity: invRound(norm.quantity, 4),
        unit: norm.unit,
        co2e_kg: l.co2e_kg,
        is_offset_or_feedin: true,
        status: 'estimated',
        source_system: 'amber_inventory',
        source_ref_id: refId,
        notes: `Storno ${origDoc.docId} (${revId}) · Ref: ${l.source_ref_id}`
      });
    });
    co2ConsumptionReversalQueueSet(q);
    if (typeof flSession === 'function' && flSession()) {
      setTimeout(() => co2ProcessConsumptionReversals().catch(() => {}), 0);
    }
  } catch (e) { /* Storno in Amber darf nie an CO2 scheitern */ }
}

async function co2ProcessConsumptionReversals() {
  const q = co2ConsumptionReversalQueue();
  if (!q.length || typeof flSession !== 'function' || !flSession()) return { ok: 0 };
  if (!co2State.costObjects) await co2LoadMeta(true).catch(() => {});
  const fallbackCo = co2DefaultCostObject(false);
  const prepared = q.map(r => {
    const act = CO2_ACTIVITIES[r.activity_type] || {};
    const norm = co2NormalizeQtyUnit(r.quantity, r.unit, act.isFuel ? 'liter' : 'kg', !!act.isFuel);
    return {
      ...r,
      cost_object_id: r.cost_object_id || (fallbackCo && fallbackCo.id) || null,
      quantity: invRound(norm.quantity, 4),
      unit: norm.unit
    };
  }).filter(r => r.cost_object_id);
  if (!prepared.length) return { ok: 0 };

  const existingRefs = new Set();
  const refs = prepared.map(r => r.source_ref_id);
  for (let i = 0; i < refs.length; i += 40) {
    const chunk = refs.slice(i, i + 40);
    const inList = chunk.map(r => `"${String(r).replace(/"/g, '')}"`).join(',');
    const found = await flRest(`carbon_ledger?select=source_ref_id&source_system=eq.amber_inventory&source_ref_id=in.(${encodeURIComponent(inList)})`).catch(() => []);
    (found || []).forEach(x => { if (x && x.source_ref_id) existingRefs.add(x.source_ref_id); });
  }
  const toInsert = prepared.filter(r => !existingRefs.has(r.source_ref_id));
  if (toInsert.length) {
    for (let i = 0; i < toInsert.length; i += 50) {
      await flRest('carbon_ledger', { method: 'POST', body: toInsert.slice(i, i + 50), prefer: 'return=minimal' });
    }
  }
  const sentSet = new Set(prepared.map(r => r.source_ref_id));
  co2ConsumptionReversalQueueSet(q.filter(r => !sentSet.has(r.source_ref_id)));
  if (typeof saveState === 'function') saveState();
  return { ok: toInsert.length };
}

// ---------- UI-Darstellung für CO2-Belege am Materialbeleg & Log-Eintrag ----------
function co2FmtNum(v, maxFrac = 4) {
  const n = Number(v) || 0;
  return n.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { minimumFractionDigits: 0, maximumFractionDigits: maxFrac });
}

function co2ConsumptionStatusMeta(c, isReversedDoc = false) {
  const st = (c && c.status) || (isReversedDoc ? 'reversed' : 'pending');
  if (st === 'synced') {
    return { label: typeof t === 'function' ? t('co2.stSynced') : 'an Stash übertragen', cls: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' };
  }
  if (st === 'reversed') {
    return { label: typeof t === 'function' ? t('co2.stReversed') : 'CO₂-Storno vorgemerkt/gebucht', cls: 'bg-rose-500/15 border-rose-500/35 text-rose-300' };
  }
  if (st === 'cancelled') {
    return { label: typeof t === 'function' ? t('co2.stCancelled') : 'storniert (lokal)', cls: 'bg-zinc-800 border-zinc-700 text-zinc-400' };
  }
  return { label: typeof t === 'function' ? t('co2.stPending') : 'vorgemerkt (lokal)', cls: 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300' };
}

function co2FindConsumptionDocsForEntry(entry) {
  if (!entry || typeof state === 'undefined' || !Array.isArray(state.materialDocuments)) return [];
  const seen = new Set();
  const out = [];
  const addDoc = d => {
    if (!d || !d.docId || seen.has(d.docId)) return;
    seen.add(d.docId);
    out.push(d);
  };
  if (entry.docId) addDoc(state.materialDocuments.find(d => d && d.docId === entry.docId));
  if (entry.dcDocId) addDoc(state.materialDocuments.find(d => d && d.docId === entry.dcDocId));
  if (entry.id) {
    state.materialDocuments.forEach(d => {
      if (d && !d.isReversed && d.movementType !== 'REVERSAL' && d.referenceId === entry.id) addDoc(d);
    });
  }
  return out;
}

function co2RenderDocBadge(doc) {
  if (!doc) return '';
  if (doc.co2Consumption && Number(doc.co2Consumption.totalKg) > 0) {
    const c = doc.co2Consumption;
    const st = co2ConsumptionStatusMeta(c, doc.isReversed);
    return `<span class="px-1.5 py-0.5 rounded-md border text-[10px] font-medium ${st.cls}" title="CO₂e-Beleg (${st.label})">CO₂e: ${co2FmtNum(c.totalKg)} kg</span>`;
  }
  if (doc.movementType === 'REVERSAL' && doc.reversedDocId && typeof invDocFind === 'function') {
    const orig = invDocFind(doc.reversedDocId);
    if (orig && orig.co2Consumption && Number(orig.co2Consumption.totalKg) > 0) {
      return `<span class="px-1.5 py-0.5 rounded-md border border-rose-500/35 bg-rose-500/10 text-[10px] font-medium text-rose-300">CO₂-Storno: -${co2FmtNum(orig.co2Consumption.totalKg)} kg</span>`;
    }
  }
  return '';
}

function co2RenderDocLinesHtml(c, esc) {
  return (c.lines || []).map(l => {
    const act = CO2_ACTIVITIES[l.activity_type] || {};
    const actLabel = act.label || l.activity_type || 'Lebensmittel';
    const qtyStr = `${co2FmtNum(l.quantity, 4)} ${l.unit || 'kg'}`;
    const facStr = `${co2FmtNum(l.emission_factor, 4)} kg CO₂e/${l.unit || 'kg'}`;
    const co2Str = `${co2FmtNum(l.co2e_kg, 4)} kg CO₂e`;
    const refStr = l.source_ref_id ? ` · Ref: <span class="font-mono text-zinc-400">${esc(l.source_ref_id)}</span>` : '';
    return `
      <div class="rounded-lg bg-zinc-950/70 border border-zinc-800/80 px-2 py-1.5 text-[10px] space-y-0.5">
        <div class="flex items-center justify-between gap-2">
          <span class="font-semibold text-zinc-200 truncate">${esc(actLabel)}</span>
          <span class="font-semibold text-emerald-300 shrink-0">${co2Str}</span>
        </div>
        <div class="text-zinc-400 break-all">Menge: ${qtyStr} · Faktor: ${facStr}${refStr}</div>
      </div>`;
  }).join('');
}

function co2RenderDocSection(doc) {
  if (!doc) return '';
  const esc = typeof invEsc === 'function' ? invEsc : (s => String(s || ''));
  if (doc.movementType === 'REVERSAL' && doc.reversedDocId && typeof invDocFind === 'function') {
    const orig = invDocFind(doc.reversedDocId);
    if (orig && orig.co2Consumption && Number(orig.co2Consumption.totalKg) > 0) {
      return `
        <div class="mt-2 rounded-xl bg-rose-500/10 border border-rose-500/25 p-2 text-[10px] text-rose-200">
          CO₂-Gegenbuchung zu <button type="button" onclick="invDocGoto('${esc(orig.docId)}')" class="underline text-sky-300">${esc(orig.docId)}</button>: -${co2FmtNum(orig.co2Consumption.totalKg)} kg CO₂e
        </div>`;
    }
    return '';
  }
  const c = doc.co2Consumption;
  if (!c || !Array.isArray(c.lines) || !c.lines.length) return '';
  const st = co2ConsumptionStatusMeta(c, doc.isReversed);
  const revHint = c.reversedByDocId ? ` · Storno-Beleg: ${esc(c.reversedByDocId)}` : '';
  return `
    <div class="mt-2 rounded-xl bg-zinc-950/60 border border-zinc-800 p-2 space-y-1.5">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <span class="text-[11px] font-semibold text-zinc-200">CO₂-Beleg (Carbon Ledger)</span>
        <span class="px-1.5 py-0.5 rounded-md border text-[10px] font-medium ${st.cls}">${esc(st.label)}</span>
      </div>
      ${co2RenderDocLinesHtml(c, esc)}
      <div class="flex items-center justify-between text-[10px] text-zinc-400 pt-0.5">
        <span>Summe: <b class="text-emerald-300">${co2FmtNum(c.totalKg, 4)} kg CO₂e</b>${revHint}</span>
        ${c.syncedAt ? `<span>Stash: ${esc(String(c.syncedAt).slice(0, 10))}</span>` : ''}
      </div>
    </div>`;
}

function co2RenderDayEntryCard(entry) {
  if (!entry) return '';
  const esc = typeof invEsc === 'function' ? invEsc : (s => String(s || ''));
  const docs = co2FindConsumptionDocsForEntry(entry).filter(d => d && d.co2Consumption && Array.isArray(d.co2Consumption.lines) && d.co2Consumption.lines.length);
  if (docs.length) {
    const blocks = docs.map(doc => {
      const c = doc.co2Consumption;
      const st = co2ConsumptionStatusMeta(c, doc.isReversed);
      const docBtn = typeof invDocGoto === 'function'
        ? `<button type="button" onclick="closeModal(); invDocGoto('${esc(doc.docId)}')" class="text-[10px] text-sky-300 underline shrink-0">Materialbeleg ${esc(doc.docId)}</button>`
        : `<span class="text-[10px] text-zinc-400 shrink-0">${esc(doc.docId)}</span>`;
      return `
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            ${docBtn}
            <span class="px-1.5 py-0.5 rounded-md border text-[10px] font-medium ${st.cls}">${esc(st.label)}</span>
          </div>
          ${co2RenderDocLinesHtml(c, esc)}
        </div>`;
    }).join('<div class="border-t border-zinc-800 my-1.5"></div>');
    const sumKg = docs.reduce((s, d) => s + (Number(d.co2Consumption.totalKg) || 0), 0);
    return `
      <div class="rounded-2xl bg-zinc-900/70 border border-border p-3 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-zinc-200">CO₂-Beleg</span>
          <span class="text-xs font-bold text-emerald-300">${co2FmtNum(sumKg, 4)} kg CO₂e</span>
        </div>
        ${blocks}
      </div>`;
  }
  if (Number(entry.co2Kg) > 0) {
    return `
      <div class="rounded-2xl bg-zinc-900/70 border border-border p-3 flex items-center justify-between gap-2">
        <span class="text-xs font-semibold text-zinc-200">CO₂e-Schätzung (Rezept)</span>
        <span class="text-xs font-bold text-emerald-300">${co2FmtNum(entry.co2Kg, 4)} kg CO₂e</span>
      </div>`;
  }
  return '';
}

// ---------- UI-Abschnitt im Finanz-Export-Dialog ----------
function co2Section(ex) {
  if (typeof isModuleEnabled === 'function' && !isModuleEnabled('co2')) return '';
  if (typeof flSession !== 'function' || !flSession()) {
    const finOff = typeof isModuleEnabled === 'function' && !isModuleEnabled('finance');
    if (!finOff || typeof flOpenAuthModal !== 'function') return '';
    const isExpired = typeof flState !== 'undefined' && flState.authStatus === 'expired';
    return `<div class="rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2">
      <div class="text-xs font-semibold text-white">${typeof t === 'function' ? t('co2.authTitle') : 'CO₂-Konto (Stash)'}</div>
      <p class="text-[11px] ${isExpired ? 'text-cyan-300' : 'text-zinc-400'}">${isExpired ? (typeof t === 'function' ? t('co2.authExpired') : 'Deine Stash-Sitzung ist abgelaufen. Bitte melde dich erneut an, um CO₂-Daten zu synchronisieren.') : (typeof t === 'function' ? t('co2.authPrompt') : 'Melde dich mit deinem Stash-Konto an, um CO₂-Daten und Emissionsfaktoren zu synchronisieren.')}</p>
      <button type="button" onclick="flOpenAuthModal(${isExpired ? "'expired'" : "''"})" class="w-full py-2 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold">${isExpired ? (typeof t === 'function' ? t('co2.btnRelogin') : 'Erneut anmelden') : (typeof t === 'function' ? t('co2.btnLogin') : 'Bei Stash anmelden')}</button>
    </div>`;
  }
  if (!co2State.factors && !co2State.loading && !co2State.loadFailed) {
    co2State.loading = true;
    setTimeout(() => co2LoadMeta(), 0);
  }

  const allPurchases = state.purchases || [];
  const exIds = new Set((ex && ex.headers ? ex.headers : []).map(h => h.id));
  const scoped = exIds.size ? allPurchases.filter(p => exIds.has(p.id)) : allPurchases;
  const pending = co2PendingPurchases(scoped);
  // Einheitliche Datenquelle wie in der Detailansicht ("Lokal", Scope: Alle Monate)
  const allLocal = co2JournalBuildLocalEntries();
  const syncedCount = allLocal.filter(e => e.synced).length;
  const openCount = allLocal.length - syncedCount;

  const activeObjs = (co2State.costObjects || []).filter(o => o && o.is_active !== false);
  const curObj = co2DefaultCostObject(false);
  const curId = curObj ? String(curObj.id) : '';
  const curFuelObj = co2DefaultCostObject(true);
  const curFuelId = co2Cfg().fuelCostObjectId ? String(co2Cfg().fuelCostObjectId) : (curFuelObj ? String(curFuelObj.id) : '');
  const inp = 'w-full bg-zinc-950 border border-border rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400/60';
  const optHtml = (selId, bDate = '') => co2CostObjectOptionsHtml(selId, bDate);

  let metaHtml = '';
  if (co2State.loadFailed) {
    metaHtml = `<button type="button" onclick="co2State.loadFailed = false; sfRenderExport()" class="text-[11px] text-sky-300 underline text-left">${typeof t === 'function' ? t('co2.btnReloadMeta') : 'CO₂-Stammdaten erneut laden'}</button>`;
  } else if (!co2State.costObjects) {
    metaHtml = `<div class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('co2.loadingMeta') : 'Lade Kostenträger &amp; Emissionsfaktoren …'}</div>`;
  } else {
    const fCount = CO2_ACTIVITY_IDS.filter(id => co2FindFactor(id)).length;
    const customCount = pending.filter(p => p.co2CostObjectId || (p.co2CostObjects && Object.keys(p.co2CostObjects).length)).length;
    const scopedArg = exIds.size ? `['${[...exIds].map(id => invEsc(id)).join("','")}']` : 'null';
    const iaOrders = (co2State.costObjects || []).filter(o => o && o.is_active !== false && co2IsInternalOrder(o));
    const tlIaHtml = iaOrders.length ? `
      <label class="space-y-0.5 text-[10px] block">
        <span class="text-zinc-400 block">${typeof t === 'function' ? t('co2.tlOrder') : 'Timeline Innenauftrag (optional)'}</span>
        <select onchange="co2SetTimelineInternalOrder(this.value)" class="${inp} !px-2 !py-1.5 text-[11px]">
          <option value="" ${!co2Cfg().timelineInternalOrderId ? 'selected' : ''}>${typeof t === 'function' ? t('co2.tlOrderNone') : 'Keiner (Standard-Mobilitäts-KST)'}</option>
          ${iaOrders.map(o => `<option value="${invEsc(o.id)}" ${String(co2Cfg().timelineInternalOrderId || '') === String(o.id) ? 'selected' : ''}>${invEsc(co2CostObjectLabel(o))}</option>`).join('')}
        </select>
      </label>` : '';
    metaHtml = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label class="space-y-0.5 text-[10px]">
          <span class="text-cyan-300 block">${typeof t === 'function' ? t('co2.stdFood') : 'Standard Ernährung'}</span>
          <select onchange="co2SetCostObject(this.value)" class="${inp} !px-2 !py-1.5 text-[11px]">
            ${optHtml(curId)}
          </select>
        </label>
        <label class="space-y-0.5 text-[10px]">
          <span class="text-sky-300 block">${typeof t === 'function' ? t('co2.stdFuel') : 'Standard Tank / Mobilität'}</span>
          <select onchange="co2SetFuelCostObject(this.value)" class="${inp} !px-2 !py-1.5 text-[11px]">
            <option value="" ${!co2Cfg().fuelCostObjectId ? 'selected' : ''}>Auto (${invEsc(curFuelObj ? (curFuelObj.code || curFuelObj.name) : '–')})</option>
            ${optHtml(co2Cfg().fuelCostObjectId || '')}
          </select>
        </label>
      </div>
      ${tlIaHtml}
      <div class="flex flex-wrap items-center justify-between gap-2 text-[10px] text-zinc-500">
        <span>${typeof t === 'function' ? t('co2.factorsActive', { n: fCount, total: CO2_ACTIVITY_IDS.length }) : `${fCount}/${CO2_ACTIVITY_IDS.length} Emissionsfaktoren aktiv`}</span>
        ${pending.length ? `<button type="button" onclick="co2OpenSplitModal(${scopedArg})" class="px-2.5 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-cyan-300 font-semibold inline-flex items-center gap-1">
          ${co2Svg('scale', 'w-3 h-3')}<span>${typeof t === 'function' ? t('co2.btnSplit', { n: pending.length }) : `Kontierung aufteilen (${pending.length})`}${customCount ? ` · ${customCount}` : ''}</span>
        </button>` : ''}
      </div>`;
  }

  const msg = co2State.msg ? `<div class="text-[11px] text-cyan-300">${invEsc(co2State.msg)}</div>` : '';

  return `<div class="rounded-2xl bg-zinc-900/90 border border-cyan-500/30 p-3 space-y-2.5">
    <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-semibold text-white inline-flex items-center gap-1.5">${co2Svg('leaf', 'w-3.5 h-3.5 text-zinc-300')}<span>CO₂-Ledger (Stash)</span></span>
      <span class="text-[10px] text-zinc-400 inline-flex items-center gap-1.5 whitespace-nowrap" title="Alle lokalen CO₂-Belege (Einkäufe, Haushalt, Abfall – Alle Monate)">
        <span class="inline-flex items-center gap-1">${co2Svg('clock', 'w-3 h-3 text-cyan-300')}<span>${typeof t === 'function' ? t('co2.openCount', { n: openCount }) : `${openCount} offen`}</span></span>
        <span class="text-zinc-600">·</span>
        <span class="inline-flex items-center gap-1">${co2Svg('check', 'w-3 h-3 text-emerald-400')}<span>${typeof t === 'function' ? t('co2.bookedCount', { n: syncedCount }) : `${syncedCount} gebucht`}</span></span>
      </span>
    </div>
    ${metaHtml}
    <div class="flex flex-wrap gap-2">
      <button type="button" onclick="co2SyncAllPending()" ${co2State.busy || !co2State.costObjects || !openCount ? 'disabled' : ''}
        class="w-full sm:w-auto sm:flex-1 py-2 px-3 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40">
        ${co2Svg(openCount ? 'upload' : 'check', 'w-3.5 h-3.5')}
        <span>${openCount ? (typeof t === 'function' ? t('co2.btnSendDocs', { n: openCount }) : `${openCount} Beleg(e) ins CO₂-Ledger senden`) : (typeof t === 'function' ? t('co2.btnLedgerCurrent') : 'CO₂-Ledger aktuell')}</span>
      </button>
      ${typeof tmPendingDays === 'function' && tmPendingDays().length ? `<button type="button" onclick="tmSyncButton()" ${co2State.busy || !co2State.costObjects ? 'disabled' : ''}
        class="flex-1 sm:flex-initial px-2.5 py-2 rounded-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40" title="Timeline-Mobilität (UBA) ins CO₂-Ledger senden">
        ${co2Svg('train', 'w-3.5 h-3.5')}<span>${tmPendingDays().length} Tage</span>
      </button>` : ''}
      <label class="flex-1 sm:flex-initial px-2.5 py-2 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer" title="Google Timeline.json importieren (UBA-Emissionen, Rad-Dedup gegen Workouts)">
        ${co2Svg('pin', 'w-3.5 h-3.5')}<span>Timeline</span>
        <input type="file" accept=".json,application/json" class="hidden" onchange="importGoogleTimelineJson(event)" />
      </label>
      <button type="button" onclick="co2OpenJournalModal()"
        class="flex-1 sm:flex-initial px-3 py-2 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-xs font-semibold inline-flex items-center justify-center gap-1">
        ${co2Svg('bookOpen', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('co2.btnJournal') : 'Journal'}</span>
      </button>
      <button type="button" onclick="co2OpenCorrectionModal()"
        class="flex-1 sm:flex-initial px-2.5 py-2 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-border text-cyan-300 text-xs font-semibold inline-flex items-center justify-center gap-1" title="${typeof t === 'function' ? t('co2.btnCorrection') : 'CO₂e-Korrekturlauf mit Vorschau'}">
        ${co2Svg('wrench', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('co2.btnCorrection') : 'Korrekturlauf'}</span>
      </button>
    </div>
    ${msg}
  </div>`;
}

function co2OpenSplitModal(scopedIds = null) {
  co2State.splitScopedIds = Array.isArray(scopedIds) && scopedIds.length ? scopedIds : null;
  co2State.splitQ = '';
  co2RenderSplitModal();
  if (typeof flSession === 'function' && flSession()) {
    co2PullCostObjectsFromStash(false).catch(() => {});
  }
}

async function co2PullCostObjectsFromStash(interactive = true) {
  if (co2State.pullingStash || typeof flSession !== 'function' || !flSession()) return 0;
  const allPurchases = state.purchases || [];
  const scopedSet = Array.isArray(co2State.splitScopedIds) && co2State.splitScopedIds.length ? new Set(co2State.splitScopedIds) : null;
  const scoped = scopedSet ? allPurchases.filter(p => scopedSet.has(p.id)) : allPurchases;
  const pending = co2PendingPurchases(scoped);
  if (!pending.length) return 0;

  const activeIds = new Set((co2State.costObjects || []).filter(o => o && o.is_active !== false).map(o => String(o.id)));
  if (!activeIds.size) return 0;

  co2State.pullingStash = true;
  if (interactive && document.getElementById('co2SplitModal')) co2RenderSplitModal();
  try {
    const docs = await flRest('fin_documents?select=id,raw_hash,status,merchant_id&source=eq.ember_receipt&order=doc_date.desc&limit=1000');
    const byId = new Map();
    const byHash = new Map();
    (docs || []).forEach(d => {
      if (d && d.id) byId.set(String(d.id), d);
      if (d && d.raw_hash) byHash.set(String(d.raw_hash), d);
    });

    const purToDoc = new Map();
    const docIds = [];
    pending.forEach(p => {
      const doc = (p.finDocId && byId.get(String(p.finDocId))) || byHash.get('ember:' + p.id);
      if (doc && doc.id) {
        purToDoc.set(p.id, doc);
        docIds.push(String(doc.id));
        if (!p.finDocId) p.finDocId = String(doc.id);
        if (doc.status && p.finStatus !== doc.status) p.finStatus = doc.status;
      }
    });

    const uniqDocIds = [...new Set(docIds)];
    if (!uniqDocIds.length) {
      if (interactive && typeof showToast === 'function') showToast('Keine passenden Finanzbelege in Stash gefunden');
      return 0;
    }

    const itemsByDoc = new Map();
    for (let i = 0; i < uniqDocIds.length; i += 60) {
      const chunk = uniqDocIds.slice(i, i + 60);
      const rows = await flRest(`fin_document_items?select=document_id,account_id,amount,cost_object_id&document_id=in.(${chunk.join(',')})&cost_object_id=not.is.null`).catch(() => []);
      (rows || []).forEach(r => {
        if (!r || !r.document_id || !r.cost_object_id) return;
        const arr = itemsByDoc.get(String(r.document_id)) || [];
        arr.push(r);
        itemsByDoc.set(String(r.document_id), arr);
      });
    }

    const merchMap = new Map();
    const merchIds = [...new Set([...purToDoc.values()].map(d => d.merchant_id).filter(Boolean).map(String))];
    if (merchIds.length) {
      const mRows = await flRest(`fin_merchants?select=id,default_cost_object_id&default_cost_object_id=not.is.null&id=in.(${merchIds.join(',')})`).catch(() => []);
      (mRows || []).forEach(m => {
        if (m && m.id && m.default_cost_object_id) merchMap.set(String(m.id), String(m.default_cost_object_id));
      });
    }

    let updated = 0;
    pending.forEach(p => {
      const doc = purToDoc.get(p.id);
      if (!doc) return;
      const lines = (itemsByDoc.get(String(doc.id)) || []).slice();
      lines.sort((a, b) => {
        const aIsClearing = String(a.account_id || '') === '1900' ? 1 : 0;
        const bIsClearing = String(b.account_id || '') === '1900' ? 1 : 0;
        if (aIsClearing !== bIsClearing) return aIsClearing - bIsClearing;
        return Math.abs(Number(b.amount) || 0) - Math.abs(Number(a.amount) || 0);
      });
      let coId = lines[0] ? String(lines[0].cost_object_id) : '';
      if (!coId && doc.merchant_id) coId = merchMap.get(String(doc.merchant_id)) || '';
      if (!coId || !activeIds.has(coId)) return;
      if (!interactive && p.co2CostObjectId) return;
      if (String(p.co2CostObjectId || '') !== coId) {
        p.co2CostObjectId = coId;
        updated++;
      }
    });

    if (updated > 0) saveState();
    if (interactive && typeof showToast === 'function') {
      showToast(updated ? `✓ ${updated} Kontierung(en) aus Stash-Belegen übernommen` : 'Alle verknüpften Stash-Kontierungen sind bereits aktuell');
    }
    return updated;
  } catch (e) {
    if (interactive && typeof showToast === 'function') showToast('Stash-Abgleich fehlgeschlagen: ' + (e.message || e));
    return 0;
  } finally {
    co2State.pullingStash = false;
    if (document.getElementById('co2SplitModal')) co2RenderSplitModal();
    if (typeof sfRenderExport === 'function') sfRenderExport();
  }
}

function co2CloseSplitModal() {
  const el = document.getElementById('co2SplitModal');
  if (el) el.remove();
  if (typeof sfRenderExport === 'function') sfRenderExport();
}

function co2RenderSplitModal(keepFocus = false) {
  const prevInp = keepFocus ? document.getElementById('co2SplitSearch') : null;
  const selPos = prevInp ? prevInp.selectionStart : null;

  let overlay = document.getElementById('co2SplitModal');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'co2SplitModal';
    overlay.className = 'fixed inset-0 z-[10060] bg-bg flex flex-col';
    document.body.appendChild(overlay);
  }

  const allPurchases = state.purchases || [];
  const scopedSet = Array.isArray(co2State.splitScopedIds) && co2State.splitScopedIds.length ? new Set(co2State.splitScopedIds) : null;
  const scoped = scopedSet ? allPurchases.filter(p => scopedSet.has(p.id)) : allPurchases;
  const pending = co2PendingPurchases(scoped);
  const q = String(co2State.splitQ || '').trim().toLowerCase();
  const filtered = q ? pending.filter(p => {
    const prev = co2JournalPreviewPurchase(p);
    const actTxt = prev.lines.map(l => CO2_ACTIVITIES[l.actId]?.label || l.actId).join(' ');
    const hay = `${p.date || ''} ${p.store || ''} ${actTxt}`.toLowerCase();
    return hay.includes(q);
  }) : pending;

  const activeObjs = (co2State.costObjects || []).filter(o => o && o.is_active !== false);
  const curObj = co2DefaultCostObject(false);
  const curId = curObj ? String(curObj.id) : '';
  const curFuelObj = co2DefaultCostObject(true);
  const optHtml = (selId, bDate = '') => co2CostObjectOptionsHtml(selId, bDate);
  const totalKg = invRound(pending.reduce((s, p) => s + (co2JournalPreviewPurchase(p).totalKg || 0), 0), 2);
  const inp = 'w-full bg-zinc-950 border border-border rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400/60';

  overlay.innerHTML = `
    <div class="border-b border-border bg-card/95 backdrop-blur px-4 py-3">
      <div class="max-w-3xl mx-auto flex items-center justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-white truncate">${typeof t === 'function' ? t('co2.splitTitle') : '⚖ CO₂-Kontierung aufteilen'}</h3>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('co2.splitSub', { n: pending.length, kg: co2FmtKg(totalKg) }) : `${pending.length} offene Belege · ${co2FmtKg(totalKg)} CO₂e`}</p>
        </div>
        <button type="button" onclick="co2CloseSplitModal()" class="px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-border text-zinc-300 hover:text-white text-xs font-semibold shrink-0">${typeof t === 'function' ? t('co2.btnClose') : '✕ Schließen'}</button>
      </div>
    </div>

    <div class="flex-1 overflow-y-auto px-4 py-3">
      <div class="max-w-3xl mx-auto space-y-3">
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label class="space-y-0.5 text-[10px]">
              <span class="text-cyan-300 block">${typeof t === 'function' ? t('co2.stdFood') : 'Standard Ernährung'}</span>
              <select onchange="co2SetCostObject(this.value)" class="${inp}">
                ${optHtml(curId)}
              </select>
            </label>
            <label class="space-y-0.5 text-[10px]">
              <span class="text-sky-300 block">${typeof t === 'function' ? t('co2.stdFuel') : 'Standard Tank / Mobilität'}</span>
              <select onchange="co2SetFuelCostObject(this.value)" class="${inp}">
                <option value="" ${!co2Cfg().fuelCostObjectId ? 'selected' : ''}>Auto (${invEsc(curFuelObj ? (curFuelObj.code || curFuelObj.name) : '–')})</option>
                ${optHtml(co2Cfg().fuelCostObjectId || '')}
              </select>
            </label>
          </div>
          <div class="flex items-center justify-between gap-2 pt-0.5">
            <span class="text-[10px] text-zinc-400">Kontierung aus Stash-Finanzbelegen (<code>fin_document_items</code>) abgleichen</span>
            <button type="button" onclick="co2PullCostObjectsFromStash(true)" ${co2State.pullingStash || !pending.length ? 'disabled' : ''} class="px-2.5 py-1 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-200 text-[11px] font-semibold shrink-0 disabled:opacity-40">
              ${co2State.pullingStash ? (typeof t === 'function' ? t('co2.loadingStash') : 'Lade Stash …') : (typeof t === 'function' ? t('co2.btnPullStash') : '🔄 Aus Stash-Belegen laden')}
            </button>
          </div>
          ${pending.length > 5 ? `<input id="co2SplitSearch" type="search" value="${invEsc(co2State.splitQ)}" oninput="co2State.splitQ=this.value; co2RenderSplitModal(true)" placeholder="${typeof t === 'function' ? t('co2.splitSearchPh') : 'Belege filtern (Händler, Datum, Aktivität)…'}" class="${inp}" />` : ''}
        </div>

        <div class="space-y-2">
          ${filtered.length ? filtered.map(p => {
            const prev = co2JournalPreviewPurchase(p);
            const defObj = co2DefaultCostObject(prev.hasFuel);
            const defLbl = defObj ? (defObj.code || defObj.name || defObj.id) : 'Standard';
            const busy = co2State.journalBusyId === p.id;
            const actChips = prev.lines.map(l => {
              const act = CO2_ACTIVITIES[l.actId];
              return `<span class="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800">${invEsc(act ? act.short : l.actId)}: ${co2FmtKg(l.co2e)}</span>`;
            }).join('');
            const hasMultiAct = prev.lines.length > 1;
            const actExpanded = co2State.splitActOpenId === p.id;
            const hasActOverrides = p.co2CostObjects && Object.keys(p.co2CostObjects).length > 0;
            const bDate = String(p.date || '').slice(0, 10);
            const matchedOrders = co2MatchingOrders(bDate);
            const ymLbl = bDate.length >= 7 ? `${bDate.slice(5, 7)}/${bDate.slice(0, 4)}` : '';
            const suggestHtml = matchedOrders.length ? `<div class="flex flex-wrap items-center gap-1 text-[10px]">
              <span class="text-cyan-300/90">Vorschlag${ymLbl ? ` (${invEsc(ymLbl)})` : ''}:</span>
              ${matchedOrders.map(o => {
                const isSel = String(p.co2CostObjectId || '') === String(o.id);
                return `<button type="button" onclick="co2SetPurchaseCostObject('${invEsc(p.id)}', '${invEsc(o.id)}', 'split')" class="px-2 py-0.5 rounded-lg border transition ${isSel ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200 font-semibold' : 'bg-zinc-950 border-cyan-500/35 text-cyan-300 hover:bg-cyan-500/15'}">★ ${invEsc(co2CostObjectLabel(o))}</button>`;
              }).join('')}
            </div>` : '';
            return `<div class="rounded-2xl bg-zinc-900/80 border border-border p-3 space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <span class="font-semibold text-white">${invEsc(p.store || (prev.hasFuel ? 'Tankstelle' : 'Kassenbon'))}</span>
                  <span class="text-[11px] text-zinc-400 ml-1.5">${invEsc(bDate)}</span>
                </div>
                <span class="font-bold text-cyan-300 shrink-0">${co2FmtKg(prev.totalKg)}</span>
              </div>
              ${actChips ? `<div class="flex flex-wrap gap-1 text-[10px] text-zinc-400">${actChips}</div>` : ''}
              ${suggestHtml}
              <div class="flex items-center gap-2">
                <select onchange="co2SetPurchaseCostObject('${invEsc(p.id)}', this.value, 'split')" class="flex-1 min-w-0 bg-zinc-950 border border-border rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400/60">
                  <option value="" ${!p.co2CostObjectId ? 'selected' : ''}>Standard (${invEsc(defLbl)})</option>
                  ${optHtml(p.co2CostObjectId || '', bDate)}
                </select>
                ${hasMultiAct ? `<button type="button" onclick="co2State.splitActOpenId = (co2State.splitActOpenId === '${invEsc(p.id)}' ? '' : '${invEsc(p.id)}'); co2RenderSplitModal()" class="px-2.5 py-1.5 rounded-xl border ${hasActOverrides || actExpanded ? 'border-cyan-500/40 text-cyan-300 bg-cyan-500/10' : 'border-border text-zinc-300 hover:text-white'} text-[11px] font-semibold shrink-0" title="Innerhalb des Belegs nach Aktivität aufteilen">Split</button>` : ''}
                <button type="button" onclick="co2SyncSingle('${invEsc(p.id)}', 'split')" ${busy || co2State.busy ? 'disabled' : ''} class="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-[11px] font-semibold shrink-0 disabled:opacity-40" title="Nur diesen Beleg senden">${busy ? '…' : '↑ Senden'}</button>
              </div>
              ${hasMultiAct && actExpanded ? `<div class="pt-2 border-t border-zinc-800 space-y-1.5">
                ${prev.lines.map(l => {
                  const act = CO2_ACTIVITIES[l.actId];
                  const actVal = (p.co2CostObjects && p.co2CostObjects[l.actId]) || '';
                  const purDef = p.co2CostObjectId ? activeObjs.find(o => String(o.id) === String(p.co2CostObjectId)) : co2DefaultCostObject(act?.isFuel);
                  const purDefLbl = purDef ? (purDef.code || purDef.name) : defLbl;
                  return `<div class="flex items-center justify-between gap-2 text-[11px]">
                    <span class="text-zinc-300 truncate">${invEsc(act ? act.label : l.actId)} (${co2FmtKg(l.co2e)})</span>
                    <select onchange="co2SetPurchaseActCostObject('${invEsc(p.id)}', '${invEsc(l.actId)}', this.value, 'split')" class="w-48 bg-zinc-950 border border-border rounded-xl px-2 py-1 text-[11px] text-white">
                      <option value="" ${!actVal ? 'selected' : ''}>Wie Beleg (${invEsc(purDefLbl)})</option>
                      ${optHtml(actVal, bDate)}
                    </select>
                  </div>`;
                }).join('')}
              </div>` : ''}
            </div>`;
          }).join('') : `<div class="rounded-2xl bg-zinc-900/60 border border-border p-6 text-center text-xs text-zinc-400">${pending.length ? (typeof t === 'function' ? t('co2.splitNoMatch') : 'Keine Belege passend zum Filter.') : (typeof t === 'function' ? t('co2.splitAllSynced') : '✓ Alle Belege wurden ins CO₂-Ledger übertragen.')}</div>`}
        </div>
      </div>
    </div>

    <div class="border-t border-border bg-card/95 backdrop-blur px-4 py-3">
      <div class="max-w-3xl mx-auto flex gap-2">
        <button type="button" onclick="co2SyncAllPending()" ${co2State.busy || !co2State.costObjects || !pending.length ? 'disabled' : ''}
          class="flex-1 py-2.5 rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-zinc-950 text-xs font-semibold disabled:opacity-40">
          ${co2State.busy ? (typeof t === 'function' ? t('co2.sendingShort') : 'Sende …') : (pending.length ? (typeof t === 'function' ? t('co2.btnSendDocs', { n: pending.length }) : `${pending.length} Beleg(e) ins CO₂-Ledger senden`) : (typeof t === 'function' ? t('co2.allBooked') : 'Alles gebucht'))}
        </button>
        <button type="button" onclick="co2CloseSplitModal()" class="px-4 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-xs font-semibold">${typeof t === 'function' ? t('co2.btnDone') : 'Fertig'}</button>
      </div>
    </div>`;

  if (keepFocus) {
    const el = document.getElementById('co2SplitSearch');
    if (el) {
      el.focus();
      if (selPos !== null && typeof el.setSelectionRange === 'function') {
        try { el.setSelectionRange(selPos, selPos); } catch (e) {}
      }
    }
  }
}

// ---------- CO₂-Ledger Belegjournal ----------
function co2FmtKg(v) {
  return (Number(v) || 0).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kg';
}

function co2JournalCostObjLabel(costObjectId, isFuel = false) {
  const list = co2State.costObjects || [];
  const found = (costObjectId && list.find(o => String(o.id) === String(costObjectId))) || co2DefaultCostObject(isFuel);
  if (found) return found.code || found.name || String(found.id);
  return costObjectId ? String(costObjectId) : (isFuel ? 'Mobilität' : '1100-ALLTAG');
}

function co2JournalPreviewPurchase(p) {
  const { rows, missingFactors } = co2BuildRowsForPurchase(p);
  const byAct = new Map();
  rows.forEach(r => {
    byAct.set(r.activity_type, {
      actId: r.activity_type,
      qty: r.quantity,
      unit: r.unit,
      co2e: r.co2e_kg,
      status: r.status,
      isEstimateFallback: false
    });
  });

  // Fallback-Vorschau für Aktivitäten ohne geladenen/aktiven Stash-Faktor
  if (missingFactors.length || (!co2State.factors && p && Array.isArray(p.items))) {
    const date = String(p.date || '').slice(0, 10);
    const grouped = new Map();
    (p.items || []).forEach(it => {
      const actId = co2ClassifyItem(it, p.store);
      if (!actId || !CO2_ACTIVITIES[actId] || byAct.has(actId)) return;
      const act = CO2_ACTIVITIES[actId];
      const rawQty = co2ItemRawQty(it, actId);
      if (rawQty <= 0) return;
      const ownShare = act.isFuel ? 1 : (1 - (typeof invGuestPct === 'function' ? invGuestPct(it) : 0) / 100);
      if (ownShare <= 0) return;
      const { val, unit: fUnit, fromDb } = co2ReportFactorVal(actId, date);
      const qty = co2ConvertQty(rawQty * ownShare, it.unit, fUnit, act.isFuel);
      if (qty <= 0) return;
      const prev = grouped.get(actId) || { actId, qty: 0, unit: fUnit, co2e: 0, status: act.isFuel ? 'verified' : 'estimated', isEstimateFallback: !fromDb };
      prev.qty += qty;
      prev.co2e += qty * val;
      grouped.set(actId, prev);
    });
    grouped.forEach((v, k) => {
      v.qty = invRound(v.qty, 3);
      v.co2e = invRound(v.co2e, 3);
      if (v.co2e > 0) byAct.set(k, v);
    });
  }

  const lines = [...byAct.values()];
  const calcTotal = invRound(lines.reduce((s, l) => s + (Number(l.co2e) || 0), 0), 3);
  const totalKg = p.co2SyncedAt && Number(p.co2Kg) > 0 ? Number(p.co2Kg) : calcTotal;
  const hasFuel = lines.some(l => CO2_ACTIVITIES[l.actId]?.isFuel);
  return { lines, totalKg, hasFuel, missingFactors };
}

function co2PurchaseCostObjLabel(p, lines, isFuel = false) {
  const objs = (lines || []).map(l => {
    const act = CO2_ACTIVITIES[l.actId];
    const o = co2EffectiveCostObject(p, l.actId, act ? act.isFuel : isFuel);
    return o ? (o.code || o.name || String(o.id)) : '';
  }).filter(Boolean);
  const uniq = [...new Set(objs)];
  if (uniq.length > 1) return uniq.join(' + ');
  if (uniq.length === 1) return uniq[0];
  return co2JournalCostObjLabel(p && p.co2CostObjectId, isFuel);
}

function co2IsCycleWasteFraction(fraction) {
  const f = String(fraction || '').toLowerCase();
  return f === 'worm' || f === 'organic' || f === 'recycling' || f === 'paper';
}

function co2IsAvoidableWasteEntry(e) {
  if (!e || e.kind !== 'waste') return false;
  if (e.subKind === 'spoilage_551') return true;
  if (co2IsCycleWasteFraction(e.fraction)) return false;
  return e.accountId === '4900';
}

function co2JournalBuildLocalEntries() {
  const entries = [];
  (state.purchases || []).forEach(p => {
    if (!p || p.excludedFromEmber || p.deleted_at) return;
    if (!co2PurchaseHasRelevantItems(p) && !p.co2SyncedAt) return;
    const prev = co2JournalPreviewPurchase(p);
    entries.push({
      kind: 'purchase',
      id: p.id,
      date: String(p.date || '').slice(0, 10),
      title: p.store || (prev.hasFuel ? 'Tankstelle' : 'Kassenbon'),
      synced: !!p.co2SyncedAt,
      syncedAt: p.co2SyncedAt || null,
      isFuel: prev.hasFuel,
      totalKg: prev.totalKg,
      co2CostObjectId: p.co2CostObjectId || '',
      co2CostObjects: p.co2CostObjects || null,
      costObj: co2PurchaseCostObjLabel(p, prev.lines, prev.hasFuel),
      lines: prev.lines,
      missingFactors: prev.missingFactors,
      itemCount: Array.isArray(p.items) ? p.items.length : 0
    });
  });

  (state.householdLogs || []).forEach(l => {
    if (!l || l.isReversed || !(Number(l.co2Kg) > 0)) return;
    entries.push({
      kind: 'household',
      id: l.id,
      date: String(l.date || '').slice(0, 10),
      title: l.label || 'Haushalts-Aktion',
      synced: !!l.co2SyncedAt,
      syncedAt: l.co2SyncedAt || null,
      isFuel: false,
      totalKg: Number(l.co2Kg) || 0,
      costObj: l.costCenter || '1100-ALLTAG',
      lines: [],
      missingFactors: [],
      itemCount: 0
    });
  });

  (state.wasteLogs || []).forEach(l => {
    if (!l || l.isReversed || !(Number(l.co2Kg) > 0 || Number(l.purchaseCo2Kg) > 0)) return;
    entries.push({
      kind: 'waste',
      subKind: l.kind || 'bag',
      fraction: l.fraction || 'residual',
      accountId: l.accountId || '4350',
      weightKg: Number(l.weightKg) || 0,
      purchaseCo2Kg: Number(l.purchaseCo2Kg) || 0,
      valueEur: Number(l.valueEur) || 0,
      id: l.id,
      date: String(l.date || '').slice(0, 10),
      title: l.label || 'Abfall / Entsorgung',
      synced: !!l.co2SyncedAt,
      syncedAt: l.co2SyncedAt || null,
      isFuel: false,
      totalKg: Number(l.co2Kg) || 0,
      costObj: l.costCenter || '1000',
      lines: [],
      missingFactors: [],
      itemCount: 0
    });
  });

  entries.sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
  return entries;
}

async function co2SyncSingleEntry(kind, id, rerender = 'journal') {
  if (co2State.journalBusyId || co2State.batchBusy) return;
  if (kind === 'purchase') return co2SyncSingle(id, rerender);
  if (typeof flSession !== 'function' || !flSession()) {
    if (typeof showToast === 'function') showToast('Bitte zuerst bei Stash anmelden.');
    return;
  }
  co2State.journalBusyId = id;
  delete co2State.batchErrs[id];
  co2RenderJournal();
  try {
    let ok = false;
    if (kind === 'household') {
      const log = (state.householdLogs || []).find(l => l && l.id === id);
      if (!log) throw new Error('Haushalts-Beleg nicht gefunden.');
      if (typeof hhPostCo2Log !== 'function') throw new Error('hhPostCo2Log nicht verfügbar.');
      ok = await hhPostCo2Log(log);
      if (ok) {
        saveState();
        co2State.remoteRows = null;
        if (typeof showToast === 'function') showToast(`Haushalts-Beleg gebucht (${co2FmtKg(log.co2Kg)} CO₂e)`);
      } else {
        throw new Error('Kein Faktor / Kostenträger oder Wert = 0,00 kg.');
      }
    } else if (kind === 'waste') {
      const log = (state.wasteLogs || []).find(l => l && l.id === id);
      if (!log) throw new Error('Abfall-Beleg nicht gefunden.');
      if (typeof wlPostCo2Log !== 'function') throw new Error('wlPostCo2Log nicht verfügbar.');
      if (!(Number(log.co2Kg) > 0)) {
        throw new Error('Kein Emissionsfaktor / Wert = 0,00 kg – nicht übergeleitet.');
      }
      ok = await wlPostCo2Log(log);
      if (ok) {
        saveState();
        co2State.remoteRows = null;
        if (typeof showToast === 'function') showToast(`Abfall-Beleg gebucht (${co2FmtKg(log.co2Kg)} CO₂e)`);
      } else {
        throw new Error('Kostenträger nicht gefunden.');
      }
    }
  } catch (e) {
    const msg = e && e.message ? e.message : String(e);
    co2State.batchErrs[id] = msg;
    if (typeof showToast === 'function') showToast('Überleitung fehlgeschlagen: ' + msg);
  } finally {
    co2State.journalBusyId = '';
    co2RenderJournal();
  }
}

function co2ConfirmBatchTransfer(entryKeys) {
  if (co2State.batchBusy) return;
  if (typeof flSession !== 'function' || !flSession()) {
    if (typeof showToast === 'function') showToast('Bitte zuerst bei Stash anmelden.');
    return;
  }
  const all = co2JournalBuildLocalEntries();
  const keySet = Array.isArray(entryKeys) && entryKeys.length ? new Set(entryKeys) : null;
  const targets = all.filter(e => !e.synced && (!keySet || keySet.has(`${e.kind}:${e.id}`)));
  if (!targets.length) {
    if (typeof showToast === 'function') showToast('Keine offenen Belege zum Überleiten vorhanden.');
    return;
  }
  const totalKg = invRound(targets.reduce((s, e) => s + (Number(e.totalKg) || 0), 0), 2);
  const scopeLabel = co2State.journalMonth
    ? `Monat ${co2State.journalMonth.slice(5)}/${co2State.journalMonth.slice(0, 4)}`
    : 'Alle Monate';
  const zeroCount = targets.filter(e => !(Number(e.totalKg) > 0)).length;
  const detailParts = [
    `Scope: ${scopeLabel} · Die Buchungen werden idempotent in das Stash-Ledger (carbon_ledger) übergeleitet (keine Doppeltbuchung bei erneutem Klick).`
  ];
  if (zeroCount > 0) {
    detailParts.push(`Hinweis: ${zeroCount} Beleg(e) haben 0,00 kg / fehlenden Faktor und werden ggf. übersprungen.`);
  }
  const run = () => co2BatchTransferOpen(targets.map(e => `${e.kind}:${e.id}`));
  if (typeof showConfirmDialog === 'function') {
    showConfirmDialog({
      title: `${targets.length} offene Belege überleiten?`,
      message: `Gesamt: ${co2FmtKg(totalKg)} CO₂e (${targets.length} Einträge)`,
      detail: detailParts.join(' '),
      confirmLabel: 'Jetzt überleiten',
      onConfirm: run
    });
  } else {
    run();
  }
}

async function co2BatchTransferOpen(entryKeys) {
  if (co2State.batchBusy) return;
  if (typeof flSession !== 'function' || !flSession()) {
    if (typeof showToast === 'function') showToast('Bitte zuerst bei Stash anmelden.');
    return;
  }
  const all = co2JournalBuildLocalEntries();
  const keySet = Array.isArray(entryKeys) && entryKeys.length ? new Set(entryKeys) : null;
  const targets = all.filter(e => !e.synced && (!keySet || keySet.has(`${e.kind}:${e.id}`)));
  if (!targets.length) return;

  co2State.batchBusy = true;
  co2State.batchSummary = '';
  co2RenderJournal();

  let okCount = 0;
  let dupCount = 0;
  let skipCount = 0;
  let failCount = 0;
  let totalCo2 = 0;

  try {
    if (!co2State.factors || !co2State.costObjects) {
      await co2LoadMeta(true).catch(() => {});
    }
    if (typeof co2PullCostObjectsFromStash === 'function') {
      await co2PullCostObjectsFromStash(false).catch(() => {});
    }

    for (const e of targets) {
      delete co2State.batchErrs[e.id];
      try {
        if (e.kind === 'purchase') {
          const p = (state.purchases || []).find(x => x && x.id === e.id);
          if (!p) { skipCount++; continue; }
          if (p.co2SyncedAt) { dupCount++; continue; }
          const res = await co2SyncPurchases([p], { silent: true });
          if (res.ok > 0) { okCount++; totalCo2 = invRound(totalCo2 + (Number(res.co2Total) || 0), 3); }
          else if (res.dup > 0) { dupCount++; }
          else {
            skipCount++;
            co2State.batchErrs[e.id] = 'Kein Faktor / Wert = 0,00 kg';
          }
        } else if (e.kind === 'household') {
          const log = (state.householdLogs || []).find(l => l && l.id === e.id);
          if (!log || log.isReversed) { skipCount++; continue; }
          if (log.co2SyncedAt) { dupCount++; continue; }
          if (typeof hhPostCo2Log !== 'function') throw new Error('hhPostCo2Log nicht verfügbar');
          const ok = await hhPostCo2Log(log);
          if (ok) { okCount++; totalCo2 = invRound(totalCo2 + (Number(log.co2Kg) || 0), 3); }
          else {
            skipCount++;
            co2State.batchErrs[e.id] = 'Kostenträger fehlt oder 0,00 kg';
          }
        } else if (e.kind === 'waste') {
          const log = (state.wasteLogs || []).find(l => l && l.id === e.id);
          if (!log || log.isReversed) { skipCount++; continue; }
          if (log.co2SyncedAt) { dupCount++; continue; }
          if (!(Number(log.co2Kg) > 0)) {
            skipCount++;
            co2State.batchErrs[e.id] = 'Kein Emissionsfaktor / 0,00 kg';
            continue;
          }
          if (typeof wlPostCo2Log !== 'function') throw new Error('wlPostCo2Log nicht verfügbar');
          const ok = await wlPostCo2Log(log);
          if (ok) { okCount++; totalCo2 = invRound(totalCo2 + (Number(log.co2Kg) || 0), 3); }
          else {
            skipCount++;
            co2State.batchErrs[e.id] = 'Kostenträger fehlt';
          }
        }
      } catch (err) {
        failCount++;
        co2State.batchErrs[e.id] = (err && err.message) ? err.message : String(err);
      }
    }

    if (okCount > 0 || dupCount > 0) {
      saveState();
      co2State.remoteRows = null;
    }

    const parts = [];
    if (okCount > 0) parts.push(`${okCount} Beleg(e) übergeleitet (${co2FmtKg(totalCo2)} CO₂e)`);
    if (dupCount > 0) parts.push(`${dupCount} bereits gebucht`);
    if (skipCount > 0) parts.push(`${skipCount} übersprungen`);
    if (failCount > 0) parts.push(`${failCount} fehlgeschlagen`);
    co2State.batchSummary = parts.join(' · ') || 'Keine Änderungen.';
    if (typeof showToast === 'function') showToast('CO₂-Ledger: ' + co2State.batchSummary);
  } finally {
    co2State.batchBusy = false;
    co2RenderJournal();
    if (typeof sfRenderExport === 'function' && !document.getElementById('co2JournalSearch')) {
      sfRenderExport();
    }
  }
}

async function co2SyncSingle(purId, rerender = 'journal') {
  const p = (state.purchases || []).find(x => x.id === purId);
  if (!p || co2State.journalBusyId) return;
  co2State.journalBusyId = purId;
  if (rerender === 'export' && typeof sfRenderExport === 'function') sfRenderExport();
  else if (rerender === 'split') co2RenderSplitModal();
  else co2RenderJournal();
  try {
    const res = await co2SyncPurchases([p]);
    if (typeof showToast === 'function') {
      if (res.ok) showToast(`CO₂-Beleg gebucht (${co2FmtKg(res.co2Total)} CO₂e)`);
      else if (res.dup) showToast('Beleg war bereits im CO₂-Ledger');
    }
  } catch (e) {
    if (typeof showToast === 'function') showToast('CO₂-Sync fehlgeschlagen: ' + (e.message || e));
  } finally {
    co2State.journalBusyId = '';
    if (rerender === 'export' && typeof sfRenderExport === 'function') sfRenderExport();
    else if (rerender === 'split') co2RenderSplitModal();
    else co2RenderJournal();
  }
}

function co2DeleteSingleConfirm(purId) {
  const p = (state.purchases || []).find(x => x.id === purId);
  if (!p || !p.co2SyncedAt) return;
  const run = () => co2DeleteSingle(purId);
  if (typeof showConfirmDialog === 'function') {
    showConfirmDialog({
      title: 'Aus CO₂-Ledger entfernen?',
      message: `${p.date || ''} · ${p.store || 'Kassenbon'} (${co2FmtKg(p.co2Kg || 0)})`,
      detail: 'Die Buchung wird in Stash (carbon_ledger) gelöscht. Der Bon bleibt in Amber erhalten und kann jederzeit erneut gesendet werden.',
      confirmLabel: 'Entfernen',
      danger: true,
      onConfirm: run
    });
  } else {
    run();
  }
}

async function co2DeleteSingle(purId) {
  const p = (state.purchases || []).find(x => x.id === purId);
  if (!p || co2State.journalBusyId) return;
  co2State.journalBusyId = purId;
  co2RenderJournal();
  try {
    await flRest(`carbon_ledger?source_system=eq.amber_inventory&source_ref_id=like.${encodeURIComponent('amber:' + purId + ':%')}`, {
      method: 'DELETE',
      prefer: 'return=minimal'
    });
    delete p.co2SyncedAt;
    delete p.co2Kg;
    co2DeleteQueueSet(co2DeleteQueue().filter(id => id !== purId));
    co2State.remoteRows = null;
    saveState();
    if (typeof showToast === 'function') showToast('CO₂-Buchung aus Stash entfernt');
  } catch (e) {
    if (typeof showToast === 'function') showToast('Entfernen fehlgeschlagen: ' + (e.message || e));
  } finally {
    co2State.journalBusyId = '';
    co2RenderJournal();
  }
}

async function co2LoadRemoteJournal() {
  if (typeof flSession !== 'function' || !flSession()) return;
  co2State.remoteLoading = true;
  co2State.remoteErr = '';
  co2RenderJournal();
  try {
    const rows = await flRest('carbon_ledger?select=*&order=booking_date.desc,created_at.desc&limit=150');
    co2State.remoteRows = Array.isArray(rows) ? rows : [];
  } catch (e) {
    co2State.remoteErr = e.message || String(e);
  } finally {
    co2State.remoteLoading = false;
    co2RenderJournal();
  }
}

function co2OpenJournalModal() {
  if (!co2State.factors && !co2State.loading && !co2State.loadFailed && typeof flSession === 'function' && flSession()) {
    co2LoadMeta(true).then(() => co2RenderJournal());
  }
  co2RenderJournal();
}

function co2OpenDashboardModal(monthYm) {
  if (monthYm && /^\d{4}-\d{2}$/.test(monthYm)) co2State.dashboardMonth = monthYm;
  else if (!co2State.dashboardMonth) co2State.dashboardMonth = co2DefaultMonth();
  co2State.journalView = 'dashboard';
  if (typeof flSession === 'function' && flSession()) {
    if (!co2State.factors && !co2State.loading && !co2State.loadFailed) {
      co2LoadMeta(true).then(() => co2RenderJournal());
    }
    co2LoadDashboardData(co2State.dashboardMonth, false);
  }
  co2RenderJournal();
}

function co2RenderJournal(keepSearchFocus = false) {
  const prevInput = keepSearchFocus ? document.getElementById('co2JournalSearch') : null;
  const selPos = prevInput ? prevInput.selectionStart : null;
  const view = co2State.journalView || 'local';
  const isDashboard = view === 'dashboard';
  const isRemote = view === 'remote';
  const tabCls = active => active
    ? 'flex-1 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 text-xs font-semibold'
    : 'flex-1 py-1.5 rounded-xl bg-zinc-900 border border-border text-zinc-400 hover:text-white text-xs';

  const headerHtml = `
    <div class="flex items-start justify-between gap-2">
      <div class="min-w-0">
        <div class="flex items-center gap-1.5">
          <h3 class="text-base font-semibold text-white inline-flex items-center gap-2 min-w-0">${co2Svg('leaf', 'w-4 h-4 text-zinc-300')}<span class="truncate">${typeof t === 'function' ? t('co2.journalTitle') : 'CO₂-Ledger &amp; Dashboard'}</span></h3>
          <button type="button" onclick="co2State.journalInfoOpen=!co2State.journalInfoOpen; co2RenderJournal()" aria-label="Prozesshilfe anzeigen" title="Was bedeuten Offen, Gebucht, 0,00 kg und Konto 4900?"
            class="p-1 rounded-lg transition ${co2State.journalInfoOpen ? 'text-cyan-300 bg-cyan-500/15' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}">
            ${co2Svg('info', 'w-4 h-4')}
          </button>
        </div>
        <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('co2.journalSub') : 'Monatsauswertung, Belegjournal &amp; Stash-Einträge'}</p>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <button type="button" onclick="sfRenderExport()" class="px-2 py-1 rounded-lg bg-zinc-900 border border-border text-[11px] text-zinc-300 hover:text-white inline-flex items-center gap-1">${co2Svg('arrowLeft', 'w-3 h-3')}<span>Export</span></button>
        <button type="button" onclick="closeModal()" aria-label="Schließen" class="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-zinc-800">${co2Svg('x', 'w-4 h-4')}</button>
      </div>
    </div>
    ${co2State.journalInfoOpen ? `
      <div class="rounded-xl bg-zinc-900/95 border border-cyan-500/30 p-3 text-[11px] text-zinc-300 leading-relaxed space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="font-semibold text-cyan-200 inline-flex items-center gap-1.5">${co2Svg('info', 'w-3.5 h-3.5')}<span>So funktioniert das CO₂-Ledger</span></span>
          <button type="button" onclick="co2State.journalInfoOpen=false; co2RenderJournal()" class="text-zinc-500 hover:text-zinc-300">${co2Svg('x', 'w-3.5 h-3.5')}</button>
        </div>
        <p><b class="text-white">Offen / Gebucht:</b> <b class="text-cyan-300">Offen</b> bedeutet, der Beleg liegt nur lokal in Ember. <b class="text-emerald-300">Gebucht</b> bedeutet, er wurde bereits ins Stash-Ledger (<code class="text-zinc-200">carbon_ledger</code>) übergeleitet.</p>
        <p><b class="text-white">Überleitung:</b> Über <b class="text-cyan-200">Alle offenen überleiten</b> werden alle aktuell offenen Einträge (gemäß aktivem Filter) idempotent nach Stash übertragen – doppelte Buchungen werden automatisch verhindert.</p>
        <p><b class="text-white">0,00 kg / „—“:</b> Erscheint, wenn noch kein Emissionsfaktor in <code class="text-zinc-200">emission_factors</code> hinterlegt ist oder der berechnete Wert unter 0,01 kg CO₂e liegt (z. B. Kleinmengen oder Rundung).</p>
        <p><b class="text-white">Konto 4900 &amp; Kreislauf:</b> <code class="text-zinc-200">4900</code> steht in der Finanzbuchung für <i>Inventurdifferenzen &amp; Verderb</i> (vermeidbare Verluste). Kompost- und Kreislaufbuchungen (z. B. Wurmkiste, Papier, Glas) sind davon getrennt als <b class="text-emerald-300">Kreislauf</b> gekennzeichnet.</p>
      </div>` : ''}
    <div class="flex gap-1.5">
      <button type="button" onclick="co2OpenDashboardModal()" class="${tabCls(isDashboard)} inline-flex items-center justify-center gap-1">${co2Svg('chart', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('co2.tabDashboard') : 'Dashboard'}</span></button>
      <button type="button" onclick="co2State.journalView='local'; co2RenderJournal()" class="${tabCls(!isDashboard && !isRemote)}">${typeof t === 'function' ? t('co2.tabLocal') : 'Lokal'}</button>
      <button type="button" onclick="co2State.journalView='remote'; if (!co2State.remoteRows && !co2State.remoteLoading) co2LoadRemoteJournal(); else co2RenderJournal()" class="${tabCls(isRemote)}">${typeof t === 'function' ? t('co2.tabRemote') : 'Stash-Ledger'}</button>
    </div>`;

  let bodyHtml = '';
  if (isDashboard) {
    bodyHtml = co2RenderDashboardBody();
  } else if (isRemote) {
    const q = String(co2State.journalQ || '').trim().toLowerCase();
    const months = [...new Set((co2State.remoteRows || []).map(r => String(r.booking_date || '').slice(0, 7)).filter(Boolean))].sort().reverse();
    const isWasteRow = r => r && (r.category === 'waste_scope_3_5' || /^waste_/.test(String(r.activity_type || '')));
    const isCycleRow = r => isWasteRow(r) && co2IsCycleWasteFraction(r.fraction);
    const is4900Row = r => isWasteRow(r) && !isCycleRow(r) && /4900|Verderb|551/i.test(String(r.notes || ''));
    const rChips = [['all', 'Alle'], ['waste', 'Entsorgung (3.5)'], ['waste_4900', 'Verderb · Kto 4900']];
    const rChipCls = id => (co2State.remoteFilter || 'all') === id
      ? 'px-2.5 py-1 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 text-[11px] font-semibold whitespace-nowrap'
      : 'px-2.5 py-1 rounded-xl bg-zinc-900 border border-border text-zinc-400 hover:text-white text-[11px] whitespace-nowrap';
    const rows = (co2State.remoteRows || []).filter(r => {
      if (co2State.journalMonth && String(r.booking_date || '').slice(0, 7) !== co2State.journalMonth) return false;
      if (co2State.remoteFilter === 'waste' && !isWasteRow(r)) return false;
      if (co2State.remoteFilter === 'waste_4900' && !is4900Row(r)) return false;
      if (q) {
        const hay = `${r.booking_date || ''} ${r.activity_type || ''} ${r.category || ''} ${r.fraction || ''} ${r.notes || ''} ${r.cost_object_id || ''} ${r.source_system || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const sumKg = invRound(rows.reduce((s, r) => s + (r.is_offset_or_feedin ? -1 : 1) * (Number(r.co2e_kg) || 0), 0), 2);
    const amberCount = rows.filter(r => r.source_system === 'amber_inventory').length;

    bodyHtml = `
      <div class="flex gap-2 items-center">
        <select onchange="co2State.journalMonth=this.value; co2RenderJournal()" class="bg-zinc-950 border border-border rounded-xl px-2.5 py-1.5 text-xs text-white">
          <option value="">${typeof t === 'function' ? t('co2.allMonths') : 'Alle Monate'}</option>
          ${months.map(m => `<option value="${m}" ${m === co2State.journalMonth ? 'selected' : ''}>${m.slice(5)}/${m.slice(0, 4)}</option>`).join('')}
        </select>
        <input id="co2JournalSearch" type="search" value="${invEsc(co2State.journalQ)}" oninput="co2State.journalQ=this.value; co2RenderJournal(true)" placeholder="Suchen (Notiz, Aktivität, KST)…"
          class="flex-1 min-w-0 bg-zinc-950 border border-border rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400/60" />
        <button type="button" onclick="co2LoadRemoteJournal()" ${co2State.remoteLoading ? 'disabled' : ''} title="Stash-Ledger neu laden" class="p-2 rounded-xl bg-zinc-900 border border-border text-zinc-200 hover:bg-zinc-800 disabled:opacity-40">${co2Svg('refresh', `w-3.5 h-3.5 ${co2State.remoteLoading ? 'animate-spin' : ''}`)}</button>
      </div>
      <div class="flex flex-wrap gap-1.5">
        ${rChips.map(([id, lbl]) => `<button type="button" onclick="co2State.remoteFilter='${id}'; co2RenderJournal()" class="${rChipCls(id)}">${lbl}</button>`).join('')}
      </div>
      ${co2State.remoteErr ? `<div class="rounded-xl bg-rose-500/10 border border-rose-500/30 p-2.5 text-xs text-rose-300">${invEsc(co2State.remoteErr)}</div>` : ''}
      ${co2State.remoteLoading ? `<div class="text-xs text-zinc-400 text-center py-6">${typeof t === 'function' ? t('co2.loadingRemote') : 'Lade Stash carbon_ledger …'}</div>` : `
        <div class="grid grid-cols-3 gap-2 text-center">
          <div class="rounded-xl bg-zinc-900 border border-border py-1.5 px-2"><div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('co2.kpiEntries') : 'Einträge'}</div><div class="text-xs font-bold text-white">${rows.length}</div></div>
          <div class="rounded-xl bg-zinc-900 border border-border py-1.5 px-2"><div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('co2.kpiTotal') : 'Gesamt CO₂e'}</div><div class="text-xs font-bold text-cyan-300">${co2FmtKg(sumKg)}</div></div>
          <div class="rounded-xl bg-zinc-900 border border-border py-1.5 px-2"><div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('co2.kpiFromAmber') : 'Aus Amber'}</div><div class="text-xs font-bold text-sky-300">${amberCount} / ${rows.length}</div></div>
        </div>
        <div class="space-y-1.5 max-h-[48vh] overflow-y-auto pr-0.5">
          ${rows.length ? rows.map(r => {
            const actLabel = CO2_ACTIVITIES[r.activity_type]?.short || r.activity_type || '–';
            const stCls = r.status === 'verified'
              ? 'border-sky-500/40 text-sky-300'
              : 'border-zinc-700 text-zinc-300';
            const srcBadge = r.source_system === 'amber_inventory'
              ? '<span class="px-1.5 py-0.5 rounded border border-cyan-500/30 text-cyan-300 text-[9px] whitespace-nowrap shrink-0">Amber</span>'
              : r.source_system === 'google_timeline'
                ? '<span class="px-1.5 py-0.5 rounded border border-sky-500/30 text-sky-300 text-[9px] whitespace-nowrap shrink-0">Timeline</span>'
                : r.source_system === 'health_connect'
                  ? '<span class="px-1.5 py-0.5 rounded border border-emerald-500/30 text-emerald-300 text-[9px] whitespace-nowrap shrink-0">Health Connect</span>'
                  : `<span class="px-1.5 py-0.5 rounded border border-zinc-700 text-zinc-400 text-[9px] whitespace-nowrap shrink-0">${invEsc(r.source_system || 'Stash')}</span>`;
            const valFmt = co2FmtKgOrHint(r.co2e_kg);
            return `<div class="rounded-xl bg-zinc-900/75 border border-border p-2.5 text-xs space-y-1">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5 min-w-0">
                  <span class="font-semibold text-white truncate">${invEsc(actLabel)}</span>
                  ${srcBadge}
                  <span class="px-1.5 py-0.5 rounded border text-[9px] whitespace-nowrap shrink-0 ${stCls}">${invEsc(r.status || 'estimated')}</span>
                </div>
                <span class="font-bold shrink-0 whitespace-nowrap ${valFmt.isZero ? 'text-zinc-500' : 'text-cyan-300'}" title="${invEsc(valFmt.title)}">${r.is_offset_or_feedin && !valFmt.isZero ? '−' : ''}${invEsc(valFmt.text)}</span>
              </div>
              <div class="flex items-center justify-between gap-2 text-[10px] text-zinc-400">
                <span>${invEsc(String(r.booking_date || '').slice(0, 10))} · ${Number(r.quantity || 0).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} ${invEsc(r.unit || '')} · KST ${invEsc(r.cost_object_id || '–')}</span>
                <span class="text-zinc-500">${invEsc(r.sector || '')}</span>
              </div>
              ${r.notes ? `<div class="text-[10px] text-zinc-400 truncate">${invEsc(r.notes)}</div>` : ''}
            </div>`;
          }).join('') : `<p class="text-xs text-zinc-500 text-center py-6">${typeof t === 'function' ? t('co2.remoteEmpty') : 'Keine Einträge in carbon_ledger gefunden.'}</p>`}
        </div>`}`;
  } else {
    const all = co2JournalBuildLocalEntries();
    const months = [...new Set(all.map(e => String(e.date || '').slice(0, 7)).filter(Boolean))].sort().reverse();
    const q = String(co2State.journalQ || '').trim().toLowerCase();
    const filtered = all.filter(e => {
      if (co2State.journalMonth && String(e.date || '').slice(0, 7) !== co2State.journalMonth) return false;
      if (co2State.journalFilter === 'synced' && !e.synced) return false;
      if (co2State.journalFilter === 'pending' && e.synced) return false;
      if (co2State.journalFilter === 'fuel' && !e.isFuel) return false;
      if (co2State.journalFilter === 'food' && (e.kind !== 'purchase' || e.isFuel)) return false;
      if (co2State.journalFilter === 'household' && e.kind !== 'household') return false;
      if (co2State.journalFilter === 'waste' && e.kind !== 'waste') return false;
      if (co2State.journalFilter === 'waste_4900' && !co2IsAvoidableWasteEntry(e)) return false;
      if (q) {
        const lineTxt = e.lines.map(l => CO2_ACTIVITIES[l.actId]?.label || l.actId).join(' ');
        const hay = `${e.date} ${e.title} ${e.costObj} ${lineTxt}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const totalKg = invRound(filtered.reduce((s, e) => s + (Number(e.totalKg) || 0), 0), 2);
    const syncedCount = filtered.filter(e => e.synced).length;
    const openEntries = filtered.filter(e => !e.synced);
    const pendingCount = openEntries.length;
    const openKeysArg = JSON.stringify(openEntries.map(e => `${e.kind}:${e.id}`)).replace(/"/g, '&quot;');
    const byAct = {};
    filtered.forEach(e => {
      if (e.kind === 'household') {
        byAct._household = (byAct._household || 0) + (Number(e.totalKg) || 0);
      } else if (e.kind === 'waste') {
        byAct._waste = (byAct._waste || 0) + (Number(e.totalKg) || 0);
      } else {
        e.lines.forEach(l => {
          byAct[l.actId] = (byAct[l.actId] || 0) + (Number(l.co2e) || 0);
        });
      }
    });
    const actSummary = Object.entries(byAct)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k === '_household' ? 'Haushalt' : (k === '_waste' ? 'Entsorgung 3.5' : (CO2_ACTIVITIES[k]?.short || k))}: ${co2FmtKg(v)}`)
      .join(' · ');

    const chips = [
      ['all', 'Alle', ''],
      ['pending', 'Offen', 'Noch nicht ins Stash-Ledger übergeleitet'],
      ['synced', 'Gebucht', 'Ins Stash-Ledger (carbon_ledger) übergeleitet'],
      ['fuel', 'Tank', ''],
      ['food', 'Essen', ''],
      ['household', 'Haushalt', ''],
      ['waste', 'Entsorgung (3.5)', 'Scope 3.5 Abfall- und Kreislaufbuchungen'],
      ['waste_4900', 'Verderb · Kto 4900', 'Vermeidbare Verluste auf Konto 4900 (Inventurdifferenzen & Verderb), ohne Kompost/Kreislauf']
    ];
    const chipCls = id => co2State.journalFilter === id
      ? 'px-2.5 py-1 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 text-[11px] font-semibold whitespace-nowrap'
      : 'px-2.5 py-1 rounded-xl bg-zinc-900 border border-border text-zinc-400 hover:text-white text-[11px] whitespace-nowrap';

    const batchBtnHtml = pendingCount > 0
      ? `<div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-[10px] text-zinc-500">${co2State.journalMonth ? `Filter: ${co2State.journalMonth.slice(5)}/${co2State.journalMonth.slice(0, 4)}` : 'Scope: Alle Monate'}</span>
          <button type="button" onclick="co2ConfirmBatchTransfer(${openKeysArg})" ${co2State.batchBusy || !co2State.costObjects ? 'disabled' : ''}
            title="Alle aktuell offenen Belege im aktiven Filter idempotent ins Stash-Ledger überleiten"
            class="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-40 transition">
            ${co2Svg(co2State.batchBusy ? 'refresh' : 'upload', `w-3.5 h-3.5 ${co2State.batchBusy ? 'animate-spin' : ''}`)}
            <span>${co2State.batchBusy ? (typeof t === 'function' ? t('co2.batchBusy') : 'Überleite …') : (typeof t === 'function' ? t('co2.btnBatchOpen', { n: pendingCount }) : `Alle offenen überleiten (${pendingCount})`)}</span>
          </button>
        </div>`
      : '';

    bodyHtml = `
      <div class="flex gap-2 items-center">
        <select onchange="co2State.journalMonth=this.value; co2RenderJournal()" class="bg-zinc-950 border border-border rounded-xl px-2.5 py-1.5 text-xs text-white">
          <option value="">${typeof t === 'function' ? t('co2.allMonths') : 'Alle Monate'}</option>
          ${months.map(m => `<option value="${m}" ${m === co2State.journalMonth ? 'selected' : ''}>${m.slice(5)}/${m.slice(0, 4)}</option>`).join('')}
        </select>
        <input id="co2JournalSearch" type="search" value="${invEsc(co2State.journalQ)}" oninput="co2State.journalQ=this.value; co2RenderJournal(true)" placeholder="Suchen (Händler, Aktivität, KST)…"
          class="flex-1 min-w-0 bg-zinc-950 border border-border rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400/60" />
      </div>
      <div class="flex flex-wrap gap-1.5">
        ${chips.map(([id, lbl, tip]) => `<button type="button" onclick="co2State.journalFilter='${id}'; co2RenderJournal()" ${tip ? `title="${invEsc(tip)}"` : ''} class="${chipCls(id)}">${lbl}</button>`).join('')}
      </div>
      ${batchBtnHtml}
      ${co2State.batchSummary ? `<div class="rounded-xl bg-zinc-900 border border-cyan-500/30 px-2.5 py-1.5 text-[11px] text-cyan-200 flex items-center justify-between gap-2"><span>${invEsc(co2State.batchSummary)}</span><button type="button" onclick="co2State.batchSummary=''; co2RenderJournal()" class="text-zinc-500 hover:text-white">${co2Svg('x', 'w-3 h-3')}</button></div>` : ''}
      <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5 space-y-1">
        <div class="grid grid-cols-3 gap-2 text-center">
          <div><div class="text-[10px] text-zinc-500">Belege</div><div class="text-xs font-bold text-white">${filtered.length}</div></div>
          <div><div class="text-[10px] text-zinc-500">Gesamt CO₂e</div><div class="text-xs font-bold text-cyan-300">${co2FmtKg(totalKg)}</div></div>
          <div>
            <div class="text-[10px] text-zinc-500">Status</div>
            <div class="text-xs font-bold text-zinc-200 inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
              <span class="inline-flex items-center gap-0.5 text-emerald-300" title="Gebucht">${co2Svg('check', 'w-3 h-3')}<span>${syncedCount}</span></span>
              <span class="text-zinc-600">·</span>
              <span class="inline-flex items-center gap-0.5 text-cyan-300" title="Offen">${co2Svg('clock', 'w-3 h-3')}<span>${pendingCount}</span></span>
            </div>
          </div>
        </div>
        ${actSummary ? `<div class="text-[10px] text-zinc-400 border-t border-zinc-800 pt-1 text-center">${invEsc(actSummary)}</div>` : ''}
      </div>
      <div class="space-y-1.5 max-h-[45vh] overflow-y-auto pr-0.5">
        ${filtered.length ? filtered.map(e => {
          const busy = co2State.journalBusyId === e.id || co2State.batchBusy;
          const rowErr = co2State.batchErrs[e.id] || '';
          const statusBadge = e.synced
            ? `<span title="Ins Stash-Ledger (carbon_ledger) übergeleitet" class="px-1.5 py-0.5 rounded-md border text-[9px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1 border-emerald-500/35 text-emerald-300">${co2Svg('check', 'w-2.5 h-2.5')}<span>Gebucht</span></span>`
            : `<span title="Noch nicht ins Stash-Ledger übergeleitet" class="px-1.5 py-0.5 rounded-md border text-[9px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1 border-cyan-500/35 text-cyan-300">${co2Svg('clock', 'w-2.5 h-2.5')}<span>Offen</span></span>`;
          let kindBadge = '';
          if (e.kind === 'household') {
            kindBadge = '<span class="px-1.5 py-0.5 rounded border border-zinc-700 text-zinc-300 text-[9px] whitespace-nowrap shrink-0">Haushalt</span>';
          } else if (e.kind === 'waste') {
            const isCycle = co2IsCycleWasteFraction(e.fraction) && e.subKind !== 'spoilage_551';
            const isAvoidable = co2IsAvoidableWasteEntry(e);
            kindBadge = `<span class="px-1.5 py-0.5 rounded border border-zinc-700 text-zinc-300 text-[9px] whitespace-nowrap shrink-0">Scope 3.5</span>`
              + (isCycle ? `<span title="Kompost- / Kreislauf-Fraktion (kein vermeidbarer Verlust)" class="px-1.5 py-0.5 rounded border border-emerald-500/35 text-emerald-300 text-[9px] whitespace-nowrap shrink-0 inline-flex items-center gap-0.5">${co2Svg('recycle', 'w-2.5 h-2.5')}<span>Kreislauf</span></span>` : '')
              + (isAvoidable ? `<span title="Konto 4900 – Inventurdifferenzen &amp; Verderb" class="px-1.5 py-0.5 rounded border border-rose-500/35 text-rose-300 text-[9px] whitespace-nowrap shrink-0">Verderb · 4900</span>` : '');
          } else if (e.isFuel) {
            kindBadge = '<span class="px-1.5 py-0.5 rounded border border-sky-500/35 text-sky-300 text-[9px] whitespace-nowrap shrink-0">verified</span>';
          } else {
            kindBadge = '<span class="px-1.5 py-0.5 rounded border border-zinc-700 text-zinc-400 text-[9px] whitespace-nowrap shrink-0">estimated</span>';
          }
          const valFmt = co2FmtKgOrHint(e.totalKg, { missingFactors: e.missingFactors });
          const lineHtml = e.lines.length
            ? `<div class="flex flex-wrap gap-1.5 text-[10px] text-zinc-400">${e.lines.map(l => {
                const act = CO2_ACTIVITIES[l.actId];
                return `<span class="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800">${invEsc(act ? act.short : l.actId)}: ${Number(l.qty).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} ${invEsc(l.unit)} → <b class="text-zinc-200">${co2FmtKg(l.co2e)}</b>${l.isEstimateFallback ? ' (≈)' : ''}</span>`;
              }).join('')}</div>`
            : '';
          const activeObjs = (co2State.costObjects || []).filter(o => o && o.is_active !== false);
          const defObj = co2DefaultCostObject(e.isFuel);
          const defLbl = defObj ? (defObj.code || defObj.name || defObj.id) : 'Standard';
          const kstSelect = e.kind === 'purchase' && !e.synced && activeObjs.length
            ? `<select onchange="co2SetPurchaseCostObject('${invEsc(e.id)}', this.value, 'journal')" class="max-w-[170px] bg-zinc-950 border border-border rounded-lg px-2 py-0.5 text-[10px] text-white focus:outline-none focus:border-cyan-400/60">
                <option value="" ${!e.co2CostObjectId ? 'selected' : ''}>Standard (${invEsc(defLbl)})</option>
                ${co2CostObjectOptionsHtml(e.co2CostObjectId || '', e.date)}
              </select>`
            : '';
          let actionHtml = '';
          if (e.kind === 'purchase') {
            actionHtml = e.synced
              ? `<button type="button" onclick="co2DeleteSingleConfirm('${invEsc(e.id)}')" ${busy ? 'disabled' : ''} class="text-[10px] text-rose-300 hover:text-rose-200 inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-40">${co2Svg('undo', 'w-3 h-3')}<span>${busy ? '…' : 'Entfernen'}</span></button>`
              : `<button type="button" onclick="co2SyncSingleEntry('purchase', '${invEsc(e.id)}')" ${busy || !co2State.costObjects ? 'disabled' : ''} class="text-[10px] text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-40">${co2Svg('upload', 'w-3 h-3')}<span>${busy ? 'Sende…' : 'Jetzt senden'}</span></button>`;
          } else if (!e.synced) {
            actionHtml = `<button type="button" onclick="co2SyncSingleEntry('${invEsc(e.kind)}', '${invEsc(e.id)}')" ${busy || !co2State.costObjects || valFmt.isZero ? 'disabled' : ''} title="${valFmt.isZero ? 'Kein Emissionsfaktor / 0,00 kg – nicht überleitbar' : 'Einzeln ins Stash-Ledger überleiten'}" class="text-[10px] text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-40">${co2Svg('upload', 'w-3 h-3')}<span>${busy ? 'Sende…' : 'Jetzt senden'}</span></button>`;
          }
          return `<div class="rounded-xl bg-zinc-900/75 border ${rowErr ? 'border-rose-500/40' : 'border-border'} p-2.5 text-xs space-y-1.5">
            <div class="flex items-start justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5 min-w-0">
                <span class="font-semibold text-white truncate max-w-full">${invEsc(e.title)}</span>
                ${statusBadge}
                ${kindBadge}
              </div>
              <div class="text-right shrink-0 whitespace-nowrap" title="${invEsc(valFmt.title)}">
                <span class="font-bold ${valFmt.isZero ? 'text-zinc-500' : 'text-cyan-300'}">${invEsc(valFmt.text)}</span>
                ${valFmt.sub ? `<div class="text-[9px] text-zinc-500 leading-tight">${invEsc(valFmt.sub)}</div>` : ''}
              </div>
            </div>
            ${lineHtml}
            ${rowErr ? `<div class="text-[10px] text-rose-300 inline-flex items-center gap-1">${co2Svg('alert', 'w-3 h-3 shrink-0')}<span>${invEsc(rowErr)}</span></div>` : ''}
            <div class="flex items-center justify-between gap-2 text-[10px] text-zinc-500">
              <span>${invEsc(e.date)}${kstSelect ? '' : ` · KST ${invEsc(e.costObj)}`}${e.syncedAt ? ` · Sync ${invEsc(String(e.syncedAt).slice(0, 10))}` : ''}</span>
              <div class="flex items-center gap-2 shrink-0">
                ${kstSelect}
                ${actionHtml}
              </div>
            </div>
          </div>`;
        }).join('') : '<p class="text-xs text-zinc-500 text-center py-6">Keine passenden CO₂-Belege gefunden.</p>'}
      </div>`;
  }

  openModal(`<div class="space-y-3">${headerHtml}${bodyHtml}</div>`);
  if (keepSearchFocus) {
    const inp = document.getElementById('co2JournalSearch');
    if (inp) {
      inp.focus();
      if (selPos !== null && typeof inp.setSelectionRange === 'function') {
        try { inp.setSelectionRange(selPos, selPos); } catch (e) {}
      }
    }
  }
}

// =====================================================================
// CO₂e-Korrekturlauf (Dry-Run / Vorschau + Konsistente Aktualisierung)
// =====================================================================
function co2CorrectionDryRun() {
  const changes = [];
  const counts = { logs: 0, household: 0, purchases: 0 };
  let totalDeltaKg = 0;

  // 1. Tageslogs (Rezepte & invItems inkl. Nonfood + Strom)
  const logsObj = (state && state.logs) || {};
  Object.keys(logsObj).sort().forEach(dateStr => {
    const day = logsObj[dateStr];
    if (!day || !Array.isArray(day.entries)) return;
    day.entries.forEach(entry => {
      if (!entry) return;
      const oldKg = Number(entry.co2Kg) || 0;
      let newRes = null;
      if (entry.recipeId && Array.isArray(state.recipes)) {
        const rec = state.recipes.find(r => r && r.id === entry.recipeId);
        if (rec) {
          const mMatch = String(entry.name || '').match(/(\d+(?:[.,]\d+)?)x\)$/);
          const mult = mMatch ? (parseFloat(mMatch[1].replace(',', '.')) || 1) : 1;
          newRes = co2CalcRecipeTotal(rec, mult, null, dateStr);
        }
      } else if (Array.isArray(entry.invItems) && entry.invItems.length) {
        let fKg = 0, nfKg = 0;
        entry.invItems.forEach(it => {
          const inv = typeof invFindMatch === 'function' ? invFindMatch(it.name) : null;
          if (it.posType === 'N' || (inv && inv.nonFood)) {
            nfKg += co2NonfoodEstimate(it.name, it.unit, it.grams, inv);
          } else {
            const us = Number(it.unitSize) || (inv && Number(inv.unitSize)) || 0;
            const est = co2EstimateGrams(it.name || '', (inv && inv.category) || '', it.unit || 'g', it.grams, dateStr, us);
            if (est) fKg += est.kg;
          }
        });
        newRes = {
          foodKg: Math.round(fKg * 10000) / 10000,
          nonfoodKg: Math.round(nfKg * 10000) / 10000,
          energyKg: 0,
          energyKwh: Number(entry.energyKwh) || 0,
          totalKg: Math.round((fKg + nfKg) * 10000) / 10000
        };
      }
      if (!newRes) return;
      const diff = Math.round((newRes.totalKg - oldKg) * 10000) / 10000;
      const needUpdate = (entry.co2Kg === undefined && newRes.totalKg > 0)
        || Math.abs(diff) >= 0.001
        || (newRes.energyKwh > 0 && Math.abs((Number(entry.energyKwh) || 0) - newRes.energyKwh) >= 0.001);
      if (needUpdate) {
        counts.logs++;
        totalDeltaKg += diff;
        changes.push({
          kind: 'Mahlzeit',
          date: dateStr,
          label: entry.name || 'Eintrag',
          oldKg,
          newKg: newRes.totalKg,
          deltaKg: diff,
          _target: entry,
          _res: newRes
        });
      }
    });
  });

  // 2. Haushaltsvorgänge (Nonfood + Varianten)
  (state.householdLogs || []).forEach(hl => {
    if (!hl || hl.isReversed) return;
    const oldKg = Number(hl.co2Kg) || 0;
    const act = typeof hhAction === 'function' ? hhAction(hl.actionId) : null;
    const variant = act && typeof hhResolveVariant === 'function' ? hhResolveVariant(act, hl.variantId) : null;
    let newKg = variant ? (Number(variant.co2Kg) || 0) : oldKg;
    if (act && Array.isArray(act.bom) && state.inventory) {
      act.bom.forEach(slot => {
        const it = slot.foodId ? state.inventory[slot.foodId] : null;
        if (it) {
          const qty = typeof hhSlotQty === 'function' ? hhSlotQty(slot, variant) : (Number(slot.qty) || 1);
          if (Number(it.co2PerUnitKg) > 0) newKg += qty * Number(it.co2PerUnitKg);
          else if (it.nonFood && typeof co2NonfoodEstimate === 'function') newKg += co2NonfoodEstimate(it.name, it.unit, qty, it);
        }
      });
    }
    newKg = Math.round(newKg * 1000) / 1000;
    const diff = Math.round((newKg - oldKg) * 1000) / 1000;
    if (Math.abs(diff) >= 0.001) {
      counts.household++;
      totalDeltaKg += diff;
      changes.push({
        kind: 'Haushalt',
        date: hl.date || '',
        label: hl.label || hl.actionId,
        oldKg,
        newKg,
        deltaKg: diff,
        _target: hl,
        _newKg: newKg
      });
    }
  });

  // 3. Einkaufsbons (Prüfung auf neue Klassifizierung / veraltete Sync-Werte)
  (state.purchases || []).forEach(p => {
    if (!p || !co2PurchaseHasRelevantItems(p)) return;
    const built = co2BuildRowsForPurchase(p);
    const rows = Array.isArray(built && built.rows) ? built.rows : [];
    const newKg = Math.round(rows.reduce((s, r) => s + (Number(r.co2e_kg) || 0), 0) * 1000) / 1000;
    const oldKg = Number(p.co2LastKg);
    if ((!p.co2SyncedAt && newKg > 0) || (Number.isFinite(oldKg) && newKg > 0 && Math.abs(newKg - oldKg) >= 0.01)) {
      counts.purchases++;
      changes.push({
        kind: 'Kassenbon',
        date: p.date || '',
        label: p.store || p.id,
        oldKg: Number.isFinite(oldKg) ? oldKg : 0,
        newKg,
        deltaKg: Number.isFinite(oldKg) ? Math.round((newKg - oldKg) * 1000) / 1000 : newKg,
        _purchase: p,
        _newKg: newKg
      });
    }
  });

  return { changes, counts, totalDeltaKg: Math.round(totalDeltaKg * 1000) / 1000 };
}

function co2CloseCorrectionModal() {
  const el = document.getElementById('co2-correction-overlay');
  if (el) el.remove();
}

function co2ToggleCorrectionInfo() {
  const box = document.getElementById('co2-corr-info');
  if (box) box.classList.toggle('hidden');
}

function co2FilterCorrectionRows(kind) {
  document.querySelectorAll('#co2-corr-list [data-corr-kind]').forEach(row => {
    row.style.display = (kind === 'ALL' || row.getAttribute('data-corr-kind') === kind) ? '' : 'none';
  });
  document.querySelectorAll('#co2-corr-filters [data-corr-filter]').forEach(btn => {
    const on = btn.getAttribute('data-corr-filter') === kind;
    btn.className = 'px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ' +
      (on ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300' : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white');
  });
}

function co2OpenCorrectionModal() {
  let dry, ef;
  try {
    dry = co2CorrectionDryRun();
    ef = co2ElectricityFactor();
  } catch (e) {
    console.error('CO2e-Korrekturlauf Fehler:', e);
    if (typeof showToast === 'function') showToast('Fehler beim Prüfen der CO₂e-Daten: ' + (e && e.message ? e.message : e));
    return;
  }
  co2CloseCorrectionModal();
  const full = dry.changes.length > 6;
  const overlay = document.createElement('div');
  overlay.id = 'co2-correction-overlay';
  overlay.className = full
    ? 'fixed inset-0 z-[20040] bg-black/80 backdrop-blur-sm flex items-center justify-center p-0 sm:p-3'
    : 'fixed inset-0 z-[20040] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3';
  overlay.onclick = e => { if (e.target === overlay) co2CloseCorrectionModal(); };

  const cardCls = full
    ? 'w-full h-full sm:max-w-5xl sm:h-[94vh] bg-card sm:border sm:border-border sm:rounded-3xl p-4 flex flex-col gap-3 shadow-2xl overflow-hidden'
    : 'w-full max-w-lg max-h-[86vh] bg-card border border-border rounded-3xl p-4 flex flex-col gap-3 shadow-2xl overflow-hidden';

  overlay.innerHTML = `
    <div class="${cardCls}">
      <div class="flex items-start justify-between gap-2 shrink-0">
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h3 class="text-base font-semibold text-white">${typeof t === 'function' ? t('co2.corrTitle') : '🔧 CO₂e-Korrekturlauf (Vorschau / Dry-Run)'}</h3>
            <button type="button" onclick="co2ToggleCorrectionInfo()" title="Erklärung anzeigen" aria-label="Erklärung anzeigen"
              class="px-2 py-0.5 rounded-full bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 text-[11px] font-semibold transition">
              ℹ️ Info
            </button>
          </div>
          <p class="text-[11px] text-zinc-400 mt-0.5">${typeof t === 'function' ? t('co2.corrSub', { n: dry.changes.length, ef: ef.toFixed(2) }) : `Prüft ${dry.changes.length} abweichende Datensätze (inkl. Nonfood &amp; Strom à ${ef.toFixed(2)} kg/kWh).`}</p>
        </div>
        <button type="button" onclick="co2CloseCorrectionModal()" class="text-zinc-400 hover:text-white px-2 py-1 text-sm shrink-0" aria-label="Schließen">✕</button>
      </div>

      <div id="co2-corr-info" class="hidden shrink-0 rounded-2xl bg-sky-950/40 border border-sky-500/30 p-3 text-[11px] text-zinc-200 space-y-1.5">
        <div class="font-semibold text-sky-300">Wie kommen die Änderungen zustande?</div>
        <p class="text-zinc-300 leading-relaxed">
          Der Korrekturlauf prüft alle bisherigen <b>Mahlzeiten &amp; Rezepte</b> (inkl. Verbrauchsmaterialien wie Spülmittel oder Küchenrolle sowie Stromverbrauch beim Kochen), <b>Haushaltsvorgänge</b> und <b>Kassenbons</b> und berechnet ihren CO₂e-Fußabdruck anhand der aktuellen Emissionsfaktoren und Mengenangaben neu.
        </p>
        <div class="font-semibold text-sky-300 pt-1">Was passiert beim Anwenden?</div>
        <ul class="list-disc pl-4 space-y-0.5 text-zinc-300">
          <li><b>Tageslogs &amp; Auswertungen:</b> Die gespeicherten CO₂e- und Stromwerte der betroffenen Tage werden auf den neuesten Stand gebracht, sodass deine Übersichten und Berichte wieder stimmen.</li>
          <li><b>CO₂-Konto (Stash):</b> Falls du verbunden bist, werden geänderte oder noch offene Kassenbons automatisch in dein CO₂-Konto übertragen bzw. dort aktualisiert.</li>
          <li><b>Alles andere bleibt unberührt:</b> Kalorien, Nährwerte, Lagerbestände und deine Finanzbuchungen werden dabei nicht verändert.</li>
        </ul>
      </div>

      <div class="grid grid-cols-3 gap-2 text-center shrink-0">
        <div class="rounded-xl bg-zinc-900 border border-border p-2">
          <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('co2.corrMeals') : 'Mahlzeiten'}</div>
          <div class="text-sm font-bold text-white">${dry.counts.logs}</div>
        </div>
        <div class="rounded-xl bg-zinc-900 border border-border p-2">
          <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('co2.corrHousehold') : 'Haushalt'}</div>
          <div class="text-sm font-bold text-white">${dry.counts.household}</div>
        </div>
        <div class="rounded-xl bg-zinc-900 border border-border p-2">
          <div class="text-[10px] text-zinc-400">${typeof t === 'function' ? t('co2.corrReceipts') : 'Bons (Sync)'}</div>
          <div class="text-sm font-bold text-white">${dry.counts.purchases}</div>
        </div>
      </div>

      ${dry.changes.length ? `
        <div class="flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div class="text-xs text-zinc-300">Gesamt-Delta (${dry.changes.length} Einträge): <b class="text-cyan-300">${dry.totalDeltaKg >= 0 ? '+' : ''}${dry.totalDeltaKg.toFixed(3)} kg CO₂e</b></div>
          <div class="flex items-center gap-2 flex-wrap">
            <div class="flex items-center gap-1">
              <span class="text-[10px] text-zinc-500">Auswahl:</span>
              <button type="button" onclick="co2SelectAllCorrectionRows(true)" class="px-2 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] text-zinc-300">☑ Alle</button>
              <button type="button" onclick="co2SelectAllCorrectionRows(false)" class="px-2 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] text-zinc-300">☐ Keine</button>
            </div>
            ${full ? `<div id="co2-corr-filters" class="flex items-center gap-1 flex-wrap border-l border-zinc-800 pl-2">
              <span class="text-[10px] text-zinc-500">Filter:</span>
              <button type="button" data-corr-filter="ALL" onclick="co2FilterCorrectionRows('ALL')" class="px-2.5 py-1 rounded-lg text-[11px] font-medium border bg-cyan-500/20 border-cyan-500/40 text-cyan-300">Alle Typen</button>
              <button type="button" data-corr-filter="Mahlzeit" onclick="co2FilterCorrectionRows('Mahlzeit')" class="px-2.5 py-1 rounded-lg text-[11px] font-medium border bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white">Mahlzeit</button>
              <button type="button" data-corr-filter="Haushalt" onclick="co2FilterCorrectionRows('Haushalt')" class="px-2.5 py-1 rounded-lg text-[11px] font-medium border bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white">Haushalt</button>
              <button type="button" data-corr-filter="Kassenbon" onclick="co2FilterCorrectionRows('Kassenbon')" class="px-2.5 py-1 rounded-lg text-[11px] font-medium border bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white">Kassenbon</button>
            </div>` : ''}
          </div>
        </div>
        <div id="co2-corr-list" class="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
          ${dry.changes.map((c, idx) => `
            <label data-corr-kind="${invEsc(c.kind)}" class="rounded-xl bg-zinc-900/80 border border-border px-2.5 py-2 text-[11px] flex items-center justify-between gap-2 cursor-pointer hover:bg-zinc-800/70">
              <div class="flex items-center gap-2 min-w-0">
                <input type="checkbox" checked data-corr-idx="${idx}" onchange="co2UpdateCorrectionSelectionCount()" class="accent-cyan-500 shrink-0" />
                <div class="min-w-0">
                  <span class="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[10px] mr-1">${invEsc(c.kind)}</span>
                  <span class="text-white font-medium truncate">${invEsc(c.label)}</span>
                  <span class="text-zinc-500 ml-1">${invEsc(c.date)}</span>
                </div>
              </div>
              <div class="shrink-0 text-right">
                <span class="text-zinc-400">${c.oldKg.toFixed(2)}</span> → <b class="text-cyan-300">${c.newKg.toFixed(2)} kg</b>
              </div>
            </label>`).join('')}
        </div>
        <button id="co2-corr-apply-btn" type="button" onclick="co2ApplyCorrectionRun()"
          class="w-full shrink-0 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-zinc-950 font-semibold text-xs transition">
          ${typeof t === 'function' ? t('co2.corrApply', { n: dry.changes.length }) : `✓ ${dry.changes.length} Änderung(en) anwenden`}${typeof flSession === 'function' && flSession() ? ' (inkl. CO₂-Konto)' : ''}
        </button>
      ` : `<div class="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-300 text-center">${typeof t === 'function' ? t('co2.corrAllCurrent') : '✓ Alle CO₂e-Daten sind bereits aktuell.'}</div>`}
    </div>`;
  document.body.appendChild(overlay);
  co2State.lastCorrectionDry = dry;
}

function co2UpdateCorrectionSelectionCount() {
  const checked = document.querySelectorAll('#co2-corr-list input[data-corr-idx]:checked').length;
  const btn = document.getElementById('co2-corr-apply-btn');
  if (!btn) return;
  btn.disabled = checked === 0;
  const suffix = typeof flSession === 'function' && flSession() ? ' (inkl. CO₂-Konto)' : '';
  btn.textContent = checked > 0 ? `${typeof t === 'function' ? t('co2.corrApply', { n: checked }) : `✓ ${checked} Änderung(en) anwenden`}${suffix}` : (typeof t === 'function' ? t('co2.corrNoneSel') : 'Keine Änderungen ausgewählt');
}

function co2SelectAllCorrectionRows(checked) {
  document.querySelectorAll('#co2-corr-list [data-corr-kind]').forEach(row => {
    if (row.style.display === 'none') return;
    const cb = row.querySelector('input[data-corr-idx]');
    if (cb) cb.checked = !!checked;
  });
  co2UpdateCorrectionSelectionCount();
}

async function co2ApplyCorrectionRun() {
  const dry = co2State.lastCorrectionDry || co2CorrectionDryRun();
  if (!dry.changes.length) { co2CloseCorrectionModal(); return; }
  const boxes = [...document.querySelectorAll('#co2-corr-list input[data-corr-idx]:checked')];
  const selected = boxes.length
    ? boxes.map(cb => dry.changes[Number(cb.getAttribute('data-corr-idx'))]).filter(Boolean)
    : [];
  if (!selected.length) return;
  const purchasesToSync = [];
  selected.forEach(c => {
    if (c.kind === 'Mahlzeit' && c._target && c._res) {
      c._target.co2Kg = c._res.totalKg;
      c._target.co2Breakdown = { food: c._res.foodKg, nonfood: c._res.nonfoodKg, energy: c._res.energyKg };
      if (c._res.energyKwh > 0) c._target.energyKwh = c._res.energyKwh;
    } else if (c.kind === 'Haushalt' && c._target) {
      c._target.co2Kg = c._newKg;
      c._target.co2SyncedAt = null;
    } else if (c.kind === 'Kassenbon' && c._purchase) {
      c._purchase.co2LastKg = c._newKg;
      purchasesToSync.push(c._purchase);
    }
  });
  saveState();
  if (typeof flSession === 'function' && flSession() && purchasesToSync.length) {
    try { await co2SyncPurchases(purchasesToSync, { silent: true }); } catch (e) {}
  }
  co2State.lastCorrectionDry = null;
  co2CloseCorrectionModal();
  render();
  if (typeof showToast === 'function') showToast(`✓ CO₂e-Korrekturlauf: ${selected.length} Datensätze aktualisiert`);
}

// =====================================================================
// BL-05: Monatliches CO₂e-Dashboard & Reporting
// =====================================================================
const CO2_DASH_CATEGORIES = [
  { id: 'MOBILITY',    label: 'Mobilität', icon: 'car',  barCls: 'bg-sky-400',     textCls: 'text-sky-300',     dotCls: 'bg-sky-400' },
  { id: 'FOOD',        label: 'Ernährung', icon: 'leaf', barCls: 'bg-emerald-400', textCls: 'text-emerald-300', dotCls: 'bg-emerald-400' },
  { id: 'CONSUMPTION', label: 'Konsum',    icon: 'home', barCls: 'bg-cyan-400',   textCls: 'text-cyan-300',   dotCls: 'bg-cyan-400' }
];

const CO2_DASH_MONTH_NAMES = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
];

function co2DefaultMonth() {
  if (typeof getTodayStr === 'function') {
    const t = String(getTodayStr() || '');
    if (/^\d{4}-\d{2}/.test(t)) return t.slice(0, 7);
  }
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function co2ShiftMonth(ym, delta) {
  const m = String(ym || co2DefaultMonth()).match(/^(\d{4})-(\d{2})$/);
  if (!m) return co2DefaultMonth();
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1 + Number(delta || 0), 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

function co2FormatMonthDe(ym) {
  const m = String(ym || '').match(/^(\d{4})-(\d{2})$/);
  if (!m) return String(ym || '');
  const idx = Number(m[2]) - 1;
  return `${CO2_DASH_MONTH_NAMES[idx] || m[2]} ${m[1]}`;
}

function co2FmtKgOrTon(v) {
  const n = Number(v) || 0;
  if (Math.abs(n) >= 1000) {
    return (n / 1000).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' t CO₂e';
  }
  return n.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kg CO₂e';
}

function co2DashboardCategory(row) {
  if (!row || typeof row !== 'object') return 'CONSUMPTION';
  const act = String(row.activity_type || '').toLowerCase().trim();
  if (act) {
    if (CO2_ACTIVITIES[act]) return co2NormalizeSector(CO2_ACTIVITIES[act].sector, 'nutrition', act) === 'mobility' ? 'MOBILITY' : 'FOOD';
    if (/^(car_|public_transit|train_|flight|cycling|running|walking|bus|tram|rail|bike|mobility_)/.test(act)) return 'MOBILITY';
    if (/^food_/.test(act)) return 'FOOD';
    if (/^(household_|waste_|electricity|energy_|nonfood_|consumption_)/.test(act)) return 'CONSUMPTION';
  }
  const sec = String(row.sector || '').toUpperCase().trim();
  if (sec === 'MOBILITY' || sec === 'TRANSPORT' || sec === 'TRAVEL') return 'MOBILITY';
  if (sec === 'FOOD' || sec === 'NUTRITION') return 'FOOD';
  if (sec === 'HOUSEHOLD' || sec === 'CONSUMPTION' || sec === 'WASTE' || sec === 'ENERGY' || sec === 'OTHER') return 'CONSUMPTION';
  const cat = String(row.category || '').toLowerCase().trim();
  if (cat === 'waste_scope_3_5') return 'CONSUMPTION';
  return 'CONSUMPTION';
}

function co2FindCostObjById(id, costObjects) {
  if (!id || !Array.isArray(costObjects)) return null;
  const sid = String(id);
  return costObjects.find(o => o && (String(o.id) === sid || String(o.code || '') === sid)) || null;
}

function co2ResolveCostCenterLabel(costObjectId, meta, costObjects, category) {
  const obj = co2FindCostObjById(costObjectId, costObjects);
  if (obj) return co2CostObjectLabel(obj);
  if (meta && typeof meta === 'object') {
    const code = meta.cost_object_code || meta.costCenterCode || '';
    const name = meta.cost_object_name || meta.costCenterName || '';
    if (code && name && code !== name) return `${code} · ${name}`;
    if (code || name) return code || name;
  }
  if (costObjectId) {
    const s = String(costObjectId);
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s)) return `KST (${s.slice(0, 8)}…)`;
    return s;
  }
  return category === 'MOBILITY' ? 'Mobilität (Standard)' : '1100-ALLTAG · Alltag';
}

function co2ResolveInternalOrder(row, costObjects) {
  const meta = (row && row.metadata && typeof row.metadata === 'object') ? row.metadata : {};
  let ioId = (row && row.internal_order_id) ? String(row.internal_order_id) : '';
  let ioObj = ioId ? co2FindCostObjById(ioId, costObjects) : null;

  // Falls kein explizites internal_order_id gesetzt ist, prüfen ob cost_object_id selbst ein Innenauftrag (IA_*) ist
  if (!ioId && row && row.cost_object_id) {
    const coObj = co2FindCostObjById(row.cost_object_id, costObjects);
    if ((coObj && co2IsInternalOrder(coObj)) || /^IA_/i.test(String(row.cost_object_id))) {
      ioId = String(row.cost_object_id);
      ioObj = coObj;
    }
  }
  if (!ioId) return null;

  let label = ioObj ? co2CostObjectLabel(ioObj) : '';
  if (!label) {
    const mCode = meta.internal_order_code || '';
    const mName = meta.internal_order_name || '';
    if (mCode && mName && mCode !== mName) label = `${mCode} · ${mName}`;
    else label = mCode || mName || '';
  }
  if (!label) {
    label = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(ioId) ? `Innenauftrag (${ioId.slice(0, 8)}…)` : ioId;
  }
  return { id: ioId, label };
}

function co2DashMobilityModeLabel(mode, actType) {
  if (typeof TM_MODE_LABEL === 'object' && TM_MODE_LABEL[mode]) return TM_MODE_LABEL[mode];
  const map = {
    car_trip: 'Pkw', car_petrol: 'Benzin (PKW)', car_diesel: 'Diesel (PKW)',
    public_transit: 'ÖPNV', train_long: 'Bahn Fernverkehr', flight: 'Flug',
    cycling: 'Rad', running: 'Laufen', walking: 'Gehen'
  };
  return map[actType] || map[mode] || actType || mode || 'Mobilität';
}

function co2DashCollectNormalizedItems(monthYm, { remoteRows, costObjects, localState }) {
  const items = [];
  const hasRemote = Array.isArray(remoteRows);
  const remoteRefIds = new Set();
  const remoteMobilityDates = new Set();
  const remotePurchaseIds = new Set();
  let remoteCount = 0;
  let localCount = 0;
  let dedupedCyclingCount = 0;
  let dedupedCyclingKm = 0;

  if (hasRemote) {
    remoteRows.forEach(r => {
      if (!r || String(r.booking_date || '').slice(0, 7) !== monthYm) return;
      remoteCount++;
      if (r.source_ref_id) remoteRefIds.add(String(r.source_ref_id));
      const src = String(r.source_system || '');
      const ref = String(r.source_ref_id || '');
      if (src === 'google_timeline' || src === 'health_connect' || ref.startsWith('amber:tl:')) {
        remoteMobilityDates.add(String(r.booking_date).slice(0, 10));
      }
      if (src === 'amber_inventory' && ref.startsWith('amber:') && !ref.startsWith('amber:tl:') && !ref.startsWith('amber:hh:') && !ref.startsWith('amber:waste:')) {
        const parts = ref.split(':');
        if (parts[1]) remotePurchaseIds.add(parts[1]);
      }

      const sign = r.is_offset_or_feedin ? -1 : 1;
      // Zero-Emission-Schutz: applied_factor_kg === 0 darf niemals durch Fallback überschrieben werden
      const rawKg = (r.applied_factor_kg === 0 || Number(r.applied_factor_kg) === 0 && r.applied_factor_kg != null && r.applied_factor_kg !== '')
        ? 0
        : (Number(r.co2e_kg) || 0);
      const kg = sign * rawKg;
      const cat = co2DashboardCategory(r);
      const meta = (r.metadata && typeof r.metadata === 'object') ? r.metadata : {};
      dedupedCyclingCount += Number(meta.deduped_cycling_count) || 0;
      dedupedCyclingKm += Number(meta.deduped_cycling_km) || 0;

      const io = co2ResolveInternalOrder(r, costObjects);
      const kstId = r.cost_object_id ? String(r.cost_object_id) : (cat === 'MOBILITY' ? '__mob_std__' : '__food_std__');
      const kstLabel = co2ResolveCostCenterLabel(r.cost_object_id, meta, costObjects, cat);

      items.push({
        source: 'remote',
        date: String(r.booking_date || '').slice(0, 10),
        category: cat,
        activityType: String(r.activity_type || ''),
        activityLabel: CO2_ACTIVITIES[r.activity_type]?.short || co2DashMobilityModeLabel(meta.uba_mode, r.activity_type),
        kg,
        costCenterId: kstId,
        costCenterLabel: kstLabel,
        internalOrderId: io ? io.id : '__none__',
        internalOrderLabel: io ? io.label : 'Ohne Innenauftrag / Alltag'
      });
    });
  }

  const st = localState || {};
  const cfg = (st.settings && st.settings.co2Ledger) || {};

  // 1) Lokale Kassenbons (nur wenn offline/ohne remoteRows ODER noch nicht nach Stash synchronisiert)
  (st.purchases || []).forEach(p => {
    if (!p || String(p.date || '').slice(0, 7) !== monthYm) return;
    if (hasRemote && (p.co2SyncedAt || remotePurchaseIds.has(String(p.id)))) return;
    if (!co2PurchaseHasRelevantItems(p)) return;
    const prev = co2JournalPreviewPurchase(p);
    prev.lines.forEach(l => {
      const ref = `amber:${p.id}:${l.actId}`;
      if (hasRemote && remoteRefIds.has(ref)) return;
      const act = CO2_ACTIVITIES[l.actId];
      const isFuel = !!(act && act.isFuel);
      const cat = isFuel ? 'MOBILITY' : 'FOOD';
      const costObj = co2EffectiveCostObject(p, l.actId, isFuel);
      const kstId = costObj ? String(costObj.id) : (p.co2CostObjectId || (isFuel ? '__mob_std__' : '__food_std__'));
      const kstLabel = costObj
        ? co2CostObjectLabel(costObj)
        : co2ResolveCostCenterLabel(p.co2CostObjectId, null, costObjects, cat);
      const io = co2ResolveInternalOrder({ cost_object_id: costObj ? costObj.id : p.co2CostObjectId }, costObjects);
      localCount++;
      items.push({
        source: 'local',
        date: String(p.date).slice(0, 10),
        category: cat,
        activityType: l.actId,
        activityLabel: act ? act.short : l.actId,
        kg: Number(l.co2e) || 0,
        costCenterId: kstId,
        costCenterLabel: kstLabel,
        internalOrderId: io ? io.id : '__none__',
        internalOrderLabel: io ? io.label : 'Ohne Innenauftrag / Alltag'
      });
    });
  });

  // 2) Lokale Mobilität (state.mobilityCo2) – streng gegen remote google_timeline/health_connect dedupliziert
  const mobMap = (st.mobilityCo2 && typeof st.mobilityCo2 === 'object') ? st.mobilityCo2 : {};
  Object.keys(mobMap).forEach(date => {
    if (String(date).slice(0, 7) !== monthYm) return;
    if (hasRemote && remoteMobilityDates.has(date)) return;
    const day = mobMap[date];
    if (!day || typeof day !== 'object') return;
    if (hasRemote && day.syncedAt) return;

    const meta = (day.meta && typeof day.meta === 'object') ? day.meta : {};
    dedupedCyclingCount += Number(meta.dedupedCyclingCount) || 0;
    dedupedCyclingKm += Number(meta.dedupedCyclingKm) || 0;

    const mobCostObj = co2DefaultCostObject(true);
    const kstId = mobCostObj ? String(mobCostObj.id) : '__mob_std__';
    const kstLabel = mobCostObj ? co2CostObjectLabel(mobCostObj) : 'Mobilität (Standard)';
    const rawIoId = day.internalOrderId || meta.internalOrderId || cfg.timelineInternalOrderId || '';
    const io = rawIoId ? co2ResolveInternalOrder({ internal_order_id: rawIoId }, costObjects) : null;

    const modes = (day.modes && typeof day.modes === 'object') ? day.modes : {};
    Object.keys(modes).forEach(mode => {
      const ref = `amber:tl:${date}:${mode}`;
      if (hasRemote && remoteRefIds.has(ref)) return;
      const m = modes[mode];
      if (!m || !(Number(m.km) > 0)) return;
      const actType = (typeof TM_ACTIVITY === 'object' && TM_ACTIVITY[mode]) || mode;
      // Zero-Emission-Schutz: appliedFactorKg === 0 (oder factorSource === 'emission_factors' mit g === 0) bleibt exakt 0
      let kg = 0;
      if (m.appliedFactorKg === 0 || (Number(m.appliedFactorKg) === 0 && m.appliedFactorKg != null && m.appliedFactorKg !== '')) {
        kg = 0;
      } else if (m.g != null) {
        kg = (Number(m.g) || 0) / 1000;
      } else if (typeof tmResolveFactor === 'function') {
        const rf = tmResolveFactor(mode, date);
        kg = Number(m.km) * (Number(rf.kgPerKm) || 0);
      }
      localCount++;
      items.push({
        source: 'local',
        date,
        category: 'MOBILITY',
        activityType: actType,
        activityLabel: co2DashMobilityModeLabel(mode, actType),
        kg,
        costCenterId: kstId,
        costCenterLabel: kstLabel,
        internalOrderId: io ? io.id : '__none__',
        internalOrderLabel: io ? io.label : 'Ohne Innenauftrag / Alltag'
      });
    });
  });

  // 3) Lokale Haushalts-Aktionen -> Konsum
  (st.householdLogs || []).forEach(l => {
    if (!l || l.isReversed || String(l.date || '').slice(0, 7) !== monthYm) return;
    if (!(Number(l.co2Kg) > 0)) return;
    if (hasRemote && (l.co2SyncedAt || remoteRefIds.has(`amber:hh:${l.id}`))) return;
    const kstId = l.costCenter ? String(l.costCenter) : '__hh_std__';
    const kstLabel = co2ResolveCostCenterLabel(l.costCenter || '1100-ALLTAG', null, costObjects, 'CONSUMPTION');
    localCount++;
    items.push({
      source: 'local',
      date: String(l.date).slice(0, 10),
      category: 'CONSUMPTION',
      activityType: `household_${l.actionId || 'action'}`,
      activityLabel: l.label || 'Haushalt',
      kg: Number(l.co2Kg) || 0,
      costCenterId: kstId,
      costCenterLabel: kstLabel,
      internalOrderId: '__none__',
      internalOrderLabel: 'Ohne Innenauftrag / Alltag'
    });
  });

  // 4) Lokale Abfall-/Entsorgungsbuchungen -> Konsum
  (st.wasteLogs || []).forEach(l => {
    if (!l || l.isReversed || String(l.date || '').slice(0, 7) !== monthYm) return;
    if (!(Number(l.co2Kg) > 0)) return;
    if (hasRemote && (l.co2SyncedAt || remoteRefIds.has(`amber:waste:${l.id}`))) return;
    const kstId = l.costCenter ? String(l.costCenter) : '1000';
    const kstLabel = co2ResolveCostCenterLabel(l.costCenter || '1000', null, costObjects, 'CONSUMPTION');
    localCount++;
    items.push({
      source: 'local',
      date: String(l.date).slice(0, 10),
      category: 'CONSUMPTION',
      activityType: l.fraction ? `waste_${l.fraction}` : 'waste',
      activityLabel: l.label || 'Entsorgung',
      kg: Number(l.co2Kg) || 0,
      costCenterId: kstId,
      costCenterLabel: kstLabel,
      internalOrderId: '__none__',
      internalOrderLabel: 'Ohne Innenauftrag / Alltag'
    });
  });

  return {
    items,
    mode: hasRemote ? 'remote' : 'offline',
    remoteCount,
    localCount,
    dedupedCyclingCount,
    dedupedCyclingKm: invRound(dedupedCyclingKm, 2)
  };
}

function co2BuildDashboardReport(monthYm, opts = {}) {
  const ym = /^\d{4}-\d{2}$/.test(String(monthYm || '')) ? String(monthYm) : co2DefaultMonth();
  const prevYm = co2ShiftMonth(ym, -1);
  const remoteRows = opts.remoteRows !== undefined ? opts.remoteRows : (co2State.dashboardRows || co2State.remoteRows || null);
  const costObjects = opts.costObjects !== undefined ? opts.costObjects : (co2State.costObjects || []);
  const localState = opts.localState !== undefined ? opts.localState : (typeof state !== 'undefined' ? state : {});

  const cur = co2DashCollectNormalizedItems(ym, { remoteRows, costObjects, localState });
  const prev = co2DashCollectNormalizedItems(prevYm, { remoteRows, costObjects, localState });

  const totalKg = invRound(cur.items.reduce((s, x) => s + (Number(x.kg) || 0), 0), 2);
  const prevTotalKg = invRound(prev.items.reduce((s, x) => s + (Number(x.kg) || 0), 0), 2);
  const deltaKg = invRound(totalKg - prevTotalKg, 2);
  const deltaPct = prevTotalKg > 0 ? invRound((deltaKg / prevTotalKg) * 100, 1) : null;

  const absCatSum = cur.items.reduce((s, x) => s + Math.max(0, Number(x.kg) || 0), 0);
  const categories = CO2_DASH_CATEGORIES.map(meta => {
    const catItems = cur.items.filter(x => x.category === meta.id);
    const kg = invRound(catItems.reduce((s, x) => s + (Number(x.kg) || 0), 0), 2);
    const pct = absCatSum > 0 ? invRound((Math.max(0, kg) / absCatSum) * 100, 1) : 0;
    const byAct = new Map();
    catItems.forEach(x => {
      const k = x.activityLabel || x.activityType || meta.label;
      const e = byAct.get(k) || { label: k, kg: 0, count: 0 };
      e.kg += Number(x.kg) || 0;
      e.count += 1;
      byAct.set(k, e);
    });
    const topActivities = [...byAct.values()]
      .map(a => ({ ...a, kg: invRound(a.kg, 2) }))
      .sort((a, b) => b.kg - a.kg || a.label.localeCompare(b.label));
    return { ...meta, kg, pct, count: catItems.length, topActivities };
  });

  const kstMap = new Map();
  cur.items.forEach(x => {
    const k = x.costCenterId || '__none__';
    const prevK = kstMap.get(k) || { id: k, label: x.costCenterLabel || k, kg: 0, count: 0 };
    prevK.kg += Number(x.kg) || 0;
    prevK.count += 1;
    kstMap.set(k, prevK);
  });
  const costCenters = [...kstMap.values()]
    .map(c => ({
      ...c,
      kg: invRound(c.kg, 2),
      pct: absCatSum > 0 ? invRound((Math.max(0, c.kg) / absCatSum) * 100, 1) : 0
    }))
    .sort((a, b) => b.kg - a.kg || a.label.localeCompare(b.label));

  const ioMap = new Map();
  cur.items.forEach(x => {
    const k = x.internalOrderId || '__none__';
    const isNone = k === '__none__';
    const prevIo = ioMap.get(k) || {
      id: k,
      label: isNone ? 'Ohne Innenauftrag / Alltag' : (x.internalOrderLabel || k),
      kg: 0,
      count: 0,
      isNone
    };
    prevIo.kg += Number(x.kg) || 0;
    prevIo.count += 1;
    ioMap.set(k, prevIo);
  });
  const internalOrders = [...ioMap.values()]
    .map(io => ({
      ...io,
      kg: invRound(io.kg, 2),
      pct: absCatSum > 0 ? invRound((Math.max(0, io.kg) / absCatSum) * 100, 1) : 0
    }))
    .sort((a, b) => (a.isNone ? 1 : 0) - (b.isNone ? 1 : 0) || b.kg - a.kg || a.label.localeCompare(b.label));

  // Verfügbare Monate sammeln
  const monthSet = new Set([ym, co2DefaultMonth()]);
  if (Array.isArray(remoteRows)) {
    remoteRows.forEach(r => { const d = String(r && r.booking_date || '').slice(0, 7); if (/^\d{4}-\d{2}$/.test(d)) monthSet.add(d); });
  }
  (localState.purchases || []).forEach(p => { const d = String(p && p.date || '').slice(0, 7); if (/^\d{4}-\d{2}$/.test(d)) monthSet.add(d); });
  Object.keys(localState.mobilityCo2 || {}).forEach(d => { const m = String(d).slice(0, 7); if (/^\d{4}-\d{2}$/.test(m)) monthSet.add(m); });
  (localState.householdLogs || []).forEach(l => { const d = String(l && l.date || '').slice(0, 7); if (/^\d{4}-\d{2}$/.test(d)) monthSet.add(d); });
  (localState.wasteLogs || []).forEach(l => { const d = String(l && l.date || '').slice(0, 7); if (/^\d{4}-\d{2}$/.test(d)) monthSet.add(d); });

  return {
    month: ym,
    prevMonth: prevYm,
    totalKg,
    prevTotalKg,
    deltaKg,
    deltaPct,
    categories,
    costCenters,
    internalOrders,
    sources: {
      mode: cur.mode,
      remoteCount: cur.remoteCount,
      localCount: cur.localCount,
      prevCount: prev.items.length,
      dedupedCyclingCount: cur.dedupedCyclingCount,
      dedupedCyclingKm: cur.dedupedCyclingKm
    },
    availableMonths: [...monthSet].sort().reverse()
  };
}

async function co2LoadDashboardData(monthYm, force = false) {
  if (typeof flSession !== 'function' || !flSession() || typeof flRest !== 'function') return;
  if (typeof isAppOffline === 'function' ? isAppOffline() : (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
  const ym = /^\d{4}-\d{2}$/.test(String(monthYm || '')) ? String(monthYm) : (co2State.dashboardMonth || co2DefaultMonth());
  const prevYm = co2ShiftMonth(ym, -1);
  const rangeKey = `${prevYm}..${ym}`;
  if (!force && co2State.dashboardRange === rangeKey && Array.isArray(co2State.dashboardRows)) return;

  co2State.dashboardLoading = true;
  co2State.dashboardErr = '';
  if (co2State.journalView === 'dashboard') co2RenderJournal();
  try {
    const q = `carbon_ledger?select=*&booking_date=gte.${prevYm}-01&booking_date=lte.${ym}-31&order=booking_date.desc,created_at.desc&limit=1000`;
    const rows = await flRest(q);
    co2State.dashboardRows = Array.isArray(rows) ? rows : [];
    co2State.dashboardRange = rangeKey;
  } catch (e) {
    co2State.dashboardErr = e.message || String(e);
  } finally {
    co2State.dashboardLoading = false;
    if (co2State.journalView === 'dashboard') co2RenderJournal();
  }
}

function co2DashSelectMonth(ym) {
  if (!/^\d{4}-\d{2}$/.test(String(ym || ''))) return;
  co2State.dashboardMonth = ym;
  co2LoadDashboardData(ym, false);
  co2RenderJournal();
}

function co2RenderDashboardBody() {
  const ym = co2State.dashboardMonth || co2DefaultMonth();
  co2State.dashboardMonth = ym;
  const rep = co2BuildDashboardReport(ym);
  const prevYm = rep.prevMonth;
  const nextYm = co2ShiftMonth(ym, 1);

  const online = typeof flSession === 'function' && !!flSession()
    && !(typeof isAppOffline === 'function' ? isAppOffline() : (typeof navigator !== 'undefined' && navigator.onLine === false));

  let deltaHtml = `<span class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('co2.dashNoPrev') : 'Kein Vormonatswert'}</span>`;
  if (rep.prevTotalKg > 0 || rep.sources.prevCount > 0) {
    const sign = rep.deltaKg > 0 ? '+' : '';
    const pctStr = rep.deltaPct !== null ? ` (${rep.deltaKg > 0 ? '+' : ''}${rep.deltaPct.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 1 })} %)` : '';
    const cls = rep.deltaKg < 0 ? 'text-emerald-300' : (rep.deltaKg > 0 ? 'text-rose-300' : 'text-zinc-300');
    deltaHtml = `<span class="text-[11px] font-semibold ${cls}">${sign}${co2FmtKg(rep.deltaKg)}${pctStr} vs. ${invEsc(co2FormatMonthDe(prevYm))}</span>`;
  }

  const srcBadge = rep.sources.mode === 'remote'
    ? `<span class="px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[10px]">Stash-Ledger (${rep.sources.remoteCount})${rep.sources.localCount ? ` + ${rep.sources.localCount} offen` : ''}</span>`
    : `<span class="px-2 py-0.5 rounded-lg bg-zinc-800 border border-border text-zinc-300 text-[10px]">Lokal / Offline (${rep.sources.localCount})</span>`;

  const stackedBarHtml = rep.totalKg > 0
    ? `<div class="h-3 w-full rounded-full bg-zinc-800 overflow-hidden flex">${rep.categories.map(c => c.pct > 0 ? `<div class="${c.barCls}" style="width:${c.pct}%" title="${invEsc(c.label)}: ${co2FmtKg(c.kg)} (${c.pct}%)"></div>` : '').join('')}</div>`
    : `<div class="h-3 w-full rounded-full bg-zinc-800"></div>`;

  const categoriesHtml = rep.categories.map(c => {
    const acts = c.topActivities.slice(0, 4).map(a =>
      `<span class="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-300">${invEsc(a.label)}: <b class="text-white">${co2FmtKg(a.kg)}</b></span>`
    ).join('');
    return `
      <div class="space-y-1">
        <div class="flex items-center justify-between text-xs">
          <span class="flex items-center gap-1.5 font-medium text-zinc-200"><span class="w-2 h-2 rounded-full ${c.dotCls}"></span>${uiIconToken(c.icon, 'w-3.5 h-3.5 text-zinc-400')}<span>${invEsc(c.label)}</span></span>
          <span class="font-semibold ${c.textCls}">${co2FmtKg(c.kg)} <span class="text-zinc-500 font-normal">(${c.pct.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 1 })} %)</span></span>
        </div>
        <div class="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
          <div class="h-full rounded-full ${c.barCls}" style="width:${Math.min(100, Math.max(0, c.pct))}%"></div>
        </div>
        ${acts ? `<div class="flex flex-wrap gap-1 pt-0.5">${acts}</div>` : ''}
      </div>`;
  }).join('');

  const costCentersHtml = rep.costCenters.length
    ? rep.costCenters.map(k => `
      <div class="space-y-1">
        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="text-zinc-200 truncate">${invEsc(k.label)}</span>
          <span class="font-semibold text-white shrink-0">${co2FmtKg(k.kg)} <span class="text-zinc-500 font-normal">(${k.pct.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 1 })} %)</span></span>
        </div>
        <div class="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
          <div class="h-full rounded-full bg-sky-400/80" style="width:${Math.min(100, Math.max(0, k.pct))}%"></div>
        </div>
      </div>`).join('')
    : `<p class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('co2.dashNoBookings') : 'Keine Buchungen in diesem Monat.'}</p>`;

  const ioHtml = rep.internalOrders.length
    ? rep.internalOrders.map(io => `
      <div class="space-y-1">
        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="truncate inline-flex items-center gap-1 ${io.isNone ? 'text-zinc-400 italic' : 'text-cyan-200 font-medium'}">${io.isNone ? '' : uiIcon('plane', 'w-3 h-3 shrink-0')}<span class="truncate">${invEsc(io.label)}</span></span>
          <span class="font-semibold ${io.isNone ? 'text-zinc-300' : 'text-cyan-300'} shrink-0">${co2FmtKg(io.kg)} <span class="text-zinc-500 font-normal">(${io.pct.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 1 })} %)</span></span>
        </div>
        <div class="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
          <div class="h-full rounded-full ${io.isNone ? 'bg-zinc-500' : 'bg-cyan-400'}" style="width:${Math.min(100, Math.max(0, io.pct))}%"></div>
        </div>
      </div>`).join('')
    : `<p class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('co2.dashNoIo') : 'Keine Innenaufträge oder Alltagsbuchungen.'}</p>`;

  return `
    <div class="flex items-center gap-1.5">
      <button type="button" onclick="co2DashSelectMonth('${prevYm}')" title="Vorheriger Monat" class="px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-zinc-200 hover:bg-zinc-800">‹</button>
      <input type="month" value="${invEsc(ym)}" onchange="co2DashSelectMonth(this.value)" class="flex-1 min-w-0 bg-zinc-950 border border-border rounded-xl px-3 py-1.5 text-xs text-white text-center font-semibold focus:outline-none focus:border-cyan-400/60" />
      <button type="button" onclick="co2DashSelectMonth('${nextYm}')" title="Nächster Monat" class="px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-zinc-200 hover:bg-zinc-800">›</button>
      ${online ? `<button type="button" onclick="co2LoadDashboardData('${ym}', true)" ${co2State.dashboardLoading ? 'disabled' : ''} title="Stash-Daten aktualisieren" class="px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-border text-xs text-zinc-200 hover:bg-zinc-800 disabled:opacity-40">${co2State.dashboardLoading ? '…' : '↻'}</button>` : ''}
    </div>
    ${co2State.dashboardErr ? `<div class="rounded-xl bg-rose-500/10 border border-rose-500/30 p-2 text-[11px] text-rose-300">Stash-Abruf fehlgeschlagen (Offline-Fallback aktiv): ${invEsc(co2State.dashboardErr)}</div>` : ''}
    <div class="rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2">
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="text-[11px] text-zinc-400">${invEsc(co2FormatMonthDe(ym))}</div>
          <div class="text-xl font-bold text-white leading-tight">${co2FmtKgOrTon(rep.totalKg)}</div>
          <div class="mt-0.5">${deltaHtml}</div>
        </div>
        <div class="flex flex-col items-end gap-1">
          ${srcBadge}
          ${rep.sources.dedupedCyclingKm > 0 ? `<span class="text-[10px] text-zinc-400 inline-flex items-center gap-1">${uiIcon('bike', 'w-3 h-3')}<span>${rep.sources.dedupedCyclingKm.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 1 })} km via Workout dedupliziert</span></span>` : ''}
        </div>
      </div>
      ${stackedBarHtml}
    </div>
    <div class="space-y-3 max-h-[46vh] overflow-y-auto pr-0.5">
      <div class="rounded-2xl bg-zinc-900/75 border border-border p-3 space-y-2.5">
        <div class="text-xs font-semibold text-white">${typeof t === 'function' ? t('co2.dashCatsTitle') : 'Kategorien (Mobilität · Ernährung · Konsum)'}</div>
        ${categoriesHtml}
      </div>
      <div class="rounded-2xl bg-zinc-900/75 border border-border p-3 space-y-2">
        <div class="text-xs font-semibold text-white">${typeof t === 'function' ? t('co2.dashKstTitle') : 'Kostenstellen'}</div>
        ${costCentersHtml}
      </div>
      <div class="rounded-2xl bg-zinc-900/75 border border-border p-3 space-y-2">
        <div class="text-xs font-semibold text-white">${typeof t === 'function' ? t('co2.dashIoTitle') : 'Reise-Innenaufträge'}</div>
        ${ioHtml}
      </div>
      ${(typeof isModuleEnabled === 'function' ? isModuleEnabled('places') : true) && typeof openMoreSection === 'function' ? `
      <button type="button" onclick="if (typeof closeModal === 'function') closeModal(); openMoreSection('places')"
        class="w-full rounded-2xl bg-zinc-900/60 hover:bg-zinc-800/80 border border-border px-3 py-2.5 flex items-center justify-between gap-2 text-left transition">
        <span class="text-[11px] text-zinc-300 inline-flex items-center gap-1.5">${uiIcon('compass', 'w-3.5 h-3.5 text-cyan-400')}<span>${typeof t === 'function' ? t('co2.dashPlacesLink') : 'Standorte &amp; Reisen (historische Aufenthalte, read-only)'}</span></span>
        <span class="text-[11px] font-semibold text-cyan-300 shrink-0">${typeof t === 'function' ? t('co2.btnOpen') : 'Öffnen →'}</span>
      </button>` : ''}
    </div>`;
}
