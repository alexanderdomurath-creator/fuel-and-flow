// =====================================================================
// Tab „Lager“ (Warenwirtschaft): Bestand, Einkäufe, Verderb, Reporting.
// Wird nach inventory.js geladen und nutzt dessen inv*-Funktionen.
// Nur sichtbar, wenn state.settings.inventoryEnabled aktiv ist.
// =====================================================================

// Minimalistisches Linien-Icon je Lebensmittel (Schlagwort-Zuordnung, offline und ohne Netzwerklast)
const INV_ICON_RULES = [
  ['snow', ['tiefkühl', 'tk ', 'eis ', 'eiscreme', 'pizza', 'pommes', 'congelado', 'helado']],
  ['fish', ['fisch', 'lachs', 'thunfisch', 'garnele', 'forelle', 'hering', 'pescado', 'salmón', 'salmon', 'atún', 'atun', 'gamba', 'merluza', 'bacalao', 'sardina', 'trucha', 'mejillón', 'mejillon']],
  ['meat', ['fleisch', 'hähnchen', 'huhn', 'hack', 'wurst', 'schinken', 'salami', 'speck', 'rind', 'schwein', 'pute', 'tofu', 'tempeh', 'seitan', 'steak', 'carne', 'pollo', 'pavo', 'jamón', 'jamon', 'salchicha', 'chorizo', 'ternera', 'cerdo', 'cordero', 'panceta', 'bacon', 'pechuga', 'lomo', 'filete', 'hamburguesa']],
  ['milk', ['milch', 'joghurt', 'quark', 'käse', 'kaese', 'butter', 'sahne', 'skyr', 'mozzarella', 'margarine', 'becel', 'frischkäse', 'ei ', 'eier', 'leche', 'yogur', 'queso', 'mantequilla', 'nata ', 'requesón', 'requeson', 'huevo', 'kéfir', 'kefir']],
  ['bread', ['brot', 'brötchen', 'toast', 'mehl', 'nudel', 'pasta', 'reis', 'haferflock', 'müsli', 'cornflakes', 'couscous', 'bulgur', 'wrap', 'pan ', 'tostada', 'bollo', 'bocadillo', 'napolitana', 'barra de pan', 'harina', 'arroz', 'avena', 'cereales', 'cuscús', 'cuscus', 'fideos', 'macarrones', 'espagueti']],
  ['cup', ['wasser', 'saft', 'cola', 'bier', 'wein', 'tee', 'kaffee', 'getränk', 'limo', 'schorle', 'drink', 'agua ', 'zumo', 'cerveza', 'vino', 'té ', 'café', 'refresco', 'bebida', 'limonada', 'batido', 'infusi']],
  ['cookie', ['schoko', 'keks', 'chips', 'riegel', 'gummibär', 'kuchen', 'bonbon', 'nuss', 'nüsse', 'cracker', 'waffel', 'chocolate', 'galleta', 'barrita', 'gominola', 'tarta', 'pastel', 'caramelo', 'bombón', 'bombon', 'nuez', 'nueces', 'almendra', 'cacahuete', 'pistacho', 'anacardo', 'turrón', 'turron', 'gofre', 'patatas fritas', 'aperitivo']],
  ['leaf', ['apfel', 'äpfel', 'birne', 'banane', 'obst', 'gemüse', 'salat', 'tomate', 'gurke', 'zitrone', 'orange', 'paprika', 'kartoffel', 'zwiebel', 'karotte', 'möhre', 'spinat', 'brokkoli', 'beere', 'jalape', 'knoblauch', 'pilz', 'avocado', 'lauch', 'kohl', 'zucchini', 'mango', 'traube', 'kräuter', 'petersilie', 'ingwer', 'manzana', 'pera ', 'plátano', 'platano', 'fruta', 'verdura', 'ensalada', 'pepino', 'limón', 'limon', 'naranja', 'pimiento', 'patata', 'cebolla', 'zanahoria', 'espinaca', 'brócoli', 'brocoli', 'fresa', 'arándano', 'arandano', 'ajo ', 'champiñón', 'champinon', 'seta', 'aguacate', 'puerro', 'col ', 'calabacín', 'calabacin', 'uva', 'perejil', 'jengibre', 'cilantro', 'albahaca', 'lechuga', 'melón', 'sandía', 'sandia', 'hierbas']],
  ['pill', ['ibuprofen', 'paracetamol', 'aspirin', 'tablett', 'kapsel', 'nasenspray', 'tropfen', 'salbe', 'medikament', 'medizin', 'vitamin', 'magnesium', 'zink', 'omega', 'kreatin', 'creatin', 'elektrolyt', 'apotheke']],
  ['jar', ['öl', 'essig', 'mayo', 'senf', 'meerrettich', 'sauce', 'soße', 'gewürz', 'konserve', 'honig', 'marmelade', 'ketchup', 'sirup', 'zucker', 'salz', 'brühe', 'getrocknet', 'lenteja', 'garbanzo', 'judía', 'judia', 'alubia', 'aceite', 'vinagre', 'mayonesa', 'mostaza', 'salsa', 'especia', 'conserva', 'miel', 'mermelada', 'kétchup', 'ketchup', 'sirope', 'azúcar', 'azucar', 'sal ', 'caldo', 'legumbre']]
];

function invItemIconName(name) {
  const n = ' ' + String(name || '').toLowerCase() + ' ';
  for (const [icon, words] of INV_ICON_RULES) {
    if (words.some(w => n.includes(w.endsWith(' ') ? ' ' + w : w))) return icon;
  }
  return 'box';
}

function invItemIcon(name, cls = 'w-5 h-5') {
  return uiIcon(invItemIconName(name), cls);
}

// Kreisdiagramm der Makronährstoffe (Anteil an der Energie: Protein/KH je 4 kcal, Fett 9 kcal)
function invDonutHtml(n) {
  const p = (Number(n.p100) || 0) * 4, c = (Number(n.c100) || 0) * 4, f = (Number(n.f100) || 0) * 9;
  const total = p + c + f;
  const segs = [
    { label: typeof t === 'function' ? t('lg.donutProtein') : 'Protein', g: n.p100 || 0, v: p, color: '#34C786' },
    { label: typeof t === 'function' ? t('lg.donutCarbs') : 'Kohlenhydrate', g: n.c100 || 0, v: c, color: '#22d3ee' },
    { label: typeof t === 'function' ? t('lg.donutFat') : 'Fett', g: n.f100 || 0, v: f, color: '#38bdf8' }
  ];
  let off = 0;
  const arcs = total > 0 ? segs.map(s => {
    const pct = (s.v / total) * 100;
    const el = `<circle cx="21" cy="21" r="15.9155" fill="none" stroke="${s.color}" stroke-width="5" stroke-dasharray="${pct.toFixed(2)} ${(100 - pct).toFixed(2)}" stroke-dashoffset="${(25 - off).toFixed(2)}"/>`;
    off += pct;
    return el;
  }).join('') : '';
  const legend = segs.map(s => `
    <div class="flex items-center justify-between gap-2 text-[11px]">
      <span class="inline-flex items-center gap-1.5 text-zinc-300"><span class="w-2 h-2 rounded-full" style="background:${s.color}"></span>${s.label}</span>
      <span class="text-zinc-400"><b class="text-white">${fmtNum(s.g, 1)} g</b>${total > 0 ? ` · ${Math.round((s.v / total) * 100)} %` : ''}</span>
    </div>`).join('');
  return `
    <div class="flex items-center gap-4">
      <div class="relative w-24 h-24 shrink-0">
        <svg viewBox="0 0 42 42" class="w-24 h-24 -rotate-90" aria-hidden="true"><circle cx="21" cy="21" r="15.9155" fill="none" stroke="currentColor" stroke-width="5" class="text-zinc-800"/>${arcs}</svg>
        <div class="absolute inset-0 flex flex-col items-center justify-center"><span class="text-sm font-bold text-white leading-none">${Math.round(n.kcal100 || 0)}</span><span class="text-[9px] text-zinc-500">kcal</span></div>
      </div>
      <div class="flex-1 min-w-0 space-y-1">${legend}</div>
    </div>`;
}

// =====================================================================
// Artikelstamm: Standardportion (Punkt 1) und Gebinde / Stückzahl (Punkt 2)
// Optionale Felder am Lagerartikel (fehlen = bisheriges Verhalten):
//   defaultServingSize (g/ml), servingLabel, trackDiscreteUnits, unitSize (g/ml je Stück), unitLabel
// =====================================================================
function invUnitLabel(it, n) {
  const raw = String(it.unitLabel || 'Stück').trim() || 'Stück';
  const parts = raw.split('/').map(s => s.trim()).filter(Boolean);
  if (parts.length > 1) return n === 1 ? parts[0] : parts[1];
  if (n === 1) return raw;
  return /(e|ung)$/i.test(raw) ? raw + (/e$/i.test(raw) ? 'n' : 'en') : raw;
}

function invItemConversionInfo(it) {
  if (!it) return { factor: 0, massUnit: 'g' };
  const pos = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
  const wG = pos(it.unit_weight_g) || pos(it.grams_per_unit);
  const vMl = pos(it.unit_volume_ml) || pos(it.ml_per_unit);
  const sz = pos(it.unitSize);
  const itU = String(it.unit || 'g').trim().toLowerCase();
  if (itU === 'ml' && (vMl > 0 || sz > 0 || wG > 0)) {
    return { factor: vMl || sz || wG, massUnit: 'ml' };
  }
  if (wG > 0) return { factor: wG, massUnit: 'g' };
  if (vMl > 0) return { factor: vMl, massUnit: 'ml' };
  if (sz > 0) return { factor: sz, massUnit: itU === 'ml' ? 'ml' : 'g' };
  return { factor: 0, massUnit: itU === 'ml' ? 'ml' : 'g' };
}

function invHasUnits(it) {
  const conv = invItemConversionInfo(it);
  return !!(it && it.trackDiscreteUnits && conv.factor > 0);
}

// „0,94 Glas (470 g)“ / „3 Flaschen (1,5 l)“ bei Gebinde-/Stück-Artikeln, „600 g (~5 Stk)“ bei stückbasierten Lebensmitteln, sonst „1,5 l“
function invFmtStock(it) {
  const cur = Number(it && it.currentGrams) || 0;
  const u = (it && it.unit) || 'g';
  const isDisc = typeof invIsDiscreteUnit === 'function' ? invIsDiscreteUnit(u) : (u !== 'g' && u !== 'ml');
  const conv = invItemConversionInfo(it);
  if (isDisc) {
    const dec = (Math.abs(cur) > 0 && Math.abs(cur) < 0.01) ? 3 : 2;
    const qtyDisp = typeof invRound === 'function' ? invRound(cur, dec) : Math.round(cur * 100) / 100;
    const label = (it && it.unitLabel)
      ? invUnitLabel(it, qtyDisp)
      : (typeof invNormUnit === 'function' ? invNormUnit(u) : u);
    const qtyTxt = `${qtyDisp.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: dec })} ${label}`;
    if (conv.factor > 0) {
      const remMass = cur * conv.factor;
      return `${qtyTxt} (${invFmtGrams(remMass, conv.massUnit)})`;
    }
    return qtyTxt;
  }
  const base = invFmtGrams(cur, u);
  if (invHasUnits(it)) {
    const n = Math.round((cur / conv.factor) * 100) / 100; // Anbruch als Dezimalwert (2 Nachkommastellen)
    return `${n.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 })} ${invUnitLabel(it, n)} (${base})`;
  }
  if (typeof uwResolveUnitWeight === 'function' && typeof uwGramsToPieces === 'function' && cur > 0) {
    const res = uwResolveUnitWeight({ invItem: it });
    if (res && res.eligible) {
      const convP = uwGramsToPieces(cur, res.unit_weight_g, { mode: 'stock' });
      if (convP && convP.pieces > 0) {
        const prefix = convP.approx ? '~' : '';
        return `${base} (${prefix}${uwFmtPieces(convP.pieces)} Stk)`;
      }
    }
  }
  return base;
}

// Standardportion aus dem Artikelstamm für einen Namen: { size, unit, label } oder null
function invDefaultServing(name) {
  try {
    if (typeof invEnabled !== 'function' || !invEnabled() || !name) return null;
    const it = invFindMatch(name);
    const size = it ? Number(it.defaultServingSize) : 0;
    return size > 0 ? { size, unit: it.unit === 'ml' ? 'ml' : 'g', label: it.servingLabel || 'Portion', item: it } : null;
  } catch (e) { return null; }
}

// Wendet die zentrale Stückzahl-Heuristik auf einen Artikel an, solange kein manuelles Override vorliegt.
function invApplyAutoPieceTracking(it, { force = false } = {}) {
  if (!it || typeof resolvePieceTracking !== 'function') return false;
  if (it.pieceCountManualOverride === true && !force) return !!it.trackDiscreteUnits;
  const mat = typeof matForInvKey === 'function' ? matForInvKey(it.foodId, it.name, it.unit) : null;
  const cat = typeof invItemCategory === 'function' ? invItemCategory(it) : (it.category || '');
  const evalItem = { ...it, category: cat };
  delete evalItem.trackDiscreteUnits;
  delete evalItem.pieceCountManualOverride;
  const res = resolvePieceTracking({ item: evalItem, material: mat, category: cat });
  if (res.track) {
    it.trackDiscreteUnits = true;
    it.pieceCountAuto = true;
    if (!(Number(it.unit_weight_g || it.unit_volume_ml || it.unitSize) > 0) && res.suggestedUnitSize > 0) {
      it.unitSize = res.suggestedUnitSize;
      it.unit_weight_g = res.suggestedUnitSize;
    }
    if (!it.unitLabel && res.suggestedUnitLabel && res.suggestedUnitLabel !== 'Stück') {
      it.unitLabel = res.suggestedUnitLabel;
    }
  } else {
    delete it.trackDiscreteUnits;
    delete it.pieceCountAuto;
  }
  return res.track;
}

// Stammdaten-Feld setzen (leer / 0 = Feld entfernen)
function invSetMaster(key, field, value) {
  const it = state.inventory[key];
  if (!it) return;
  if (field === 'trackDiscreteUnits') {
    it.pieceCountManualOverride = true;
    delete it.pieceCountAuto;
    it.trackDiscreteUnits = !!value;
  } else if (field === 'trackDiscreteUnitsAuto') {
    delete it.pieceCountManualOverride;
    invApplyAutoPieceTracking(it, { force: true });
  } else if (field === 'unit') {
    it.unit = typeof invNormUnit === 'function' ? invNormUnit(value) : String(value || 'g');
    invApplyAutoPieceTracking(it);
  } else if (field === 'isPieceFood') {
    if (value === false) it.isPieceFood = false;
    else if (value === true) it.isPieceFood = true;
    else delete it.isPieceFood;
    invApplyAutoPieceTracking(it);
  } else if (field === 'unit_weight_g' || field === 'grams_per_unit' || field === 'unitSize') {
    const n = invNum(value, 0);
    if (Number.isFinite(n) && n > 0) {
      const clean = Math.round(n * 100) / 100;
      it.unit_weight_g = clean;
      it.unitSize = clean;
    } else {
      delete it.unit_weight_g;
      delete it.grams_per_unit;
      if (Number(it.unit_volume_ml) > 0) it.unitSize = Number(it.unit_volume_ml);
      else delete it.unitSize;
    }
    invApplyAutoPieceTracking(it);
  } else if (field === 'unit_volume_ml' || field === 'ml_per_unit') {
    const n = invNum(value, 0);
    if (Number.isFinite(n) && n > 0) {
      const clean = Math.round(n * 100) / 100;
      it.unit_volume_ml = clean;
      if (!(Number(it.unit_weight_g) > 0)) it.unitSize = clean;
    } else {
      delete it.unit_volume_ml;
      delete it.ml_per_unit;
      if (Number(it.unit_weight_g) > 0) it.unitSize = Number(it.unit_weight_g);
      else delete it.unitSize;
    }
    invApplyAutoPieceTracking(it);
  } else if (field === 'itemType') {
    if (value === 'CONSUMABLE') it.itemType = 'CONSUMABLE'; else delete it.itemType;
    invApplyAutoPieceTracking(it);
  } else if (field === 'servingLabel' || field === 'unitLabel' || field === 'packWasteFraction' || field === 'prepWasteFraction') {
    const t = String(value || '').trim().slice(0, 30);
    if (t) it[field] = t; else delete it[field];
  } else {
    const n = Math.max(0, invNum(value, 0));
    if (n > 0) it[field] = n; else delete it[field];
    if (field === 'defaultPackSize') invApplyAutoPieceTracking(it);
  }
  const mat = typeof matForInvKey === 'function' ? matForInvKey(it.foodId, it.name, it.unit) : null;
  if (mat && (field === 'itemType' || field === 'defaultPackSize' || field === 'drainedWeight' || field === 'packWasteGrams' || field === 'packWasteFraction' || field === 'prepWastePct' || field === 'prepWasteFraction' || field === 'isPieceFood' || field === 'trackDiscreteUnits' || field === 'trackDiscreteUnitsAuto' || field === 'unit' || field === 'unitLabel')) {
    if (it[field] !== undefined && field !== 'trackDiscreteUnitsAuto') mat[field] = it[field];
    else if (field !== 'trackDiscreteUnitsAuto') delete mat[field];
    if (field === 'unit') mat.baseUnit = it.unit;
    if (it.trackDiscreteUnits) mat.trackDiscreteUnits = true; else delete mat.trackDiscreteUnits;
    if (it.pieceCountManualOverride) mat.pieceCountManualOverride = true; else delete mat.pieceCountManualOverride;
    mat.updatedAt = new Date().toISOString();
  }
  if (mat && (field === 'unit_weight_g' || field === 'grams_per_unit' || field === 'unit_volume_ml' || field === 'ml_per_unit' || field === 'unitSize')) {
    if (Number(it.unit_weight_g) > 0) mat.unit_weight_g = Number(it.unit_weight_g);
    else delete mat.unit_weight_g;
    if (Number(it.unit_volume_ml) > 0) mat.unit_volume_ml = Number(it.unit_volume_ml);
    else delete mat.unit_volume_ml;
    if (Number(it.unitSize) > 0) mat.unitSize = Number(it.unitSize);
    else delete mat.unitSize;
    mat.updatedAt = new Date().toISOString();
  }
  it.lastUpdated = new Date().toISOString();
  saveState();
  render();
}

// Artikelstamm explizit sichern (übernimmt ggf. noch fokussierte Eingabe und bestätigt per Toast)
function invSaveItemMaster(key) {
  const act = document.activeElement;
  if (act && typeof act.blur === 'function' && act.tagName && /^(INPUT|SELECT|TEXTAREA)$/.test(act.tagName)) {
    act.blur();
  }
  const it = state.inventory && state.inventory[key];
  if (it) it.lastUpdated = new Date().toISOString();
  saveState();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('lg.masterSaved') : 'Artikelstamm gesichert');
  render();
}

// =====================================================================
// Lebensmittelkategorien + grafische Bestandsübersicht + validierte CO₂e-Referenzwerte
// Quelle Primär: ifeu (Reinhardt, Gärtner & Wagner, 2020) – Ökologische Fußabdrücke von Lebensmitteln in Deutschland
// Ergänzung: Poore & Nemecek (2018) / OWID, Agribalyse (ADEME/INRAE), CONCITO Big Climate Database
// Kategorie liegt optional am Artikel (it.category / m.category); fehlt sie, wird sie aus materialType/Name abgeleitet.
// =====================================================================
const INV_LEGACY_CATEGORY_MAP = {
  'Milchprodukte': 'Milchprodukte & Eier',
  'Getränke': 'Getränke (alkoholfrei)',
  'Backwaren': 'Backwaren & Backzutaten',
  'Backzutaten': 'Backwaren & Backzutaten',
  'Vorrat': '' // wird gezielt in die neuen Feinkategorien neu aufgelöst
};

const INV_CATEGORIES = [
  { id: 'Obst & Gemüse', color: '#10B981', icon: 'leaf', co2KgPerUnit: 0.40, co2Unit: 'kg', co2Source: 'ifeu (Reinhardt et al., 2020)', co2Year: 2020, co2Activity: 'food_veg', words: ['apfel', 'äpfel', 'birne', 'banane', 'obst', 'gemüse', 'salat', 'tomate', 'gurke', 'zitrone', 'orange', 'paprika', 'kartoffel', 'zwiebel', 'karotte', 'möhre', 'spinat', 'brokkoli', 'beere', 'knoblauch', 'pilz', 'champignon', 'avocado', 'lauch', 'kohl', 'zucchini', 'mango', 'traube', 'kräuter', 'petersilie', 'ingwer', 'koriander', 'basilikum', 'erdbeere', 'himbeere', 'heidelbeere', 'kirsche', 'pfirsich', 'ananas', 'melone', 'kiwi', 'radieschen', 'sellerie', 'kürbis', 'rote bete', 'fenchel', 'aubergine', 'schnittlauch', 'dill', 'minze', 'rucola', 'feldsalat', 'frühlingszwiebel', 'mandarine', 'clementine', 'grapefruit', 'limette', 'pflaume', 'nektarine', 'blumenkohl', 'rosenkohl', 'porree', 'kohlrabi', 'rettich', 'manzana', 'pera ', 'plátano', 'platano', 'fruta', 'verdura', 'ensalada', 'pepino', 'limón', 'limon', 'naranja', 'pimiento', 'patata', 'cebolla', 'zanahoria', 'espinaca', 'brócoli', 'brocoli', 'fresa', 'arándano', 'arandano', 'ajo ', 'champiñón', 'champinon', 'seta', 'aguacate', 'puerro', 'col ', 'calabacín', 'calabacin', 'uva', 'perejil', 'jengibre', 'cilantro', 'albahaca', 'lechuga', 'melón', 'sandía', 'sandia', 'hierbas'] },
  { id: 'Pflanzliche Alternativen', color: '#A3E635', icon: 'leaf', co2KgPerUnit: 1.20, co2Unit: 'kg', co2Source: 'ifeu (2020) / Agribalyse / CONCITO', co2Year: 2020, co2Activity: 'food_plant_alt', words: ['tofu', 'räuchertofu', 'tempeh', 'seitan', 'sojaschnetzel', 'schnetzel', 'defined meat', 'redefined meat', 'plant-based', 'plant based', 'beyond', 'impossible', 'garden gourmet', 'like meat', 'like chicken', 'cevapcici vegan', 'vegan', 'vegetarisch', 'veggie', 'haferdrink', 'hafermilch', 'sojadrink', 'sojamilch', 'sojajoghurt', 'mandeldrink', 'mandelmilch', 'reisdrink', 'erbsendrink', 'becel', 'margarine', 'nuss-nougat-creme vegan', 'fleischersatz', 'milchersatz', 'pflanzlich', 'my veggie', 'alpro', 'oatly'] },
  { id: 'Rezepte / Gerichte', color: '#2DD4BF', icon: 'bookOpen', co2KgPerUnit: null, co2Unit: 'kg', co2Source: 'Berechnet aus Zutaten (BOM)', co2Year: 2026, co2Activity: '', isRecipeCategory: true, words: [] },
  { id: 'Konserven & Eingelegtes', color: '#65A30D', icon: 'jar', co2KgPerUnit: 0.90, co2Unit: 'kg', co2Source: 'ifeu (2020) / Agribalyse', co2Year: 2020, co2Activity: 'food_veg', words: ['gedrückte tomaten', 'gehackte tomaten', 'getrocknete tomaten', 'dosentomaten', 'gewürzgurke', 'gewürzgurken', 'essiggurke', 'olive', 'oliven', 'jalape', 'kaper', 'kapern', 'kokosmilch', 'kokoscreme', 'silberzwiebel', 'silberzwiebeln', 'konserve', 'dose', 'mais dose', 'erbsen dose', 'eingelegt', 'conserva', 'aceituna', 'pepinillo'] },
  { id: 'Tiefkühl', color: '#38BDF8', icon: 'snow', co2KgPerUnit: 0.80, co2Unit: 'kg', co2Source: 'Agribalyse / CONCITO (TK-Gemüse/Pommes)', co2Year: 2023, co2Activity: 'food_veg', words: ['tiefkühl', 'tk ', 'tk-', 'gefroren', 'tiefgekühlt', 'beerenmix', 'spinat tk', 'pommes tk', 'congelado', 'frozen'] },
  { id: 'Getränke (alkoholfrei)', color: '#0EA5E9', icon: 'cup', co2KgPerUnit: 0.40, co2Unit: 'l', co2Source: 'ifeu (Reinhardt et al., 2020)', co2Year: 2020, co2Activity: 'food_drinks', words: ['wasser', 'mineralwasser', 'sprudel', 'saft', 'orangensaft', 'apfelsaft', 'cola', 'coca', 'pepsi', 'fanta', 'sprite', 'schorle', 'apfelschorle', 'limo', 'limonade', 'eistee', 'tee', 'grüntee', 'kaffee', 'kaffeebohnen', 'espresso', 'energy', 'kombucha', 'smoothie', 'getränk', 'kakao', 'trinkschokolade', 'agua ', 'zumo', 'té ', 'café', 'refresco', 'bebida', 'limonada', 'infusi'] },
  { id: 'Alkohol & Bier', color: '#6366F1', icon: 'cup', co2KgPerUnit: 0.80, co2Unit: 'l', co2Source: 'ifeu (2020) / Agribalyse / CONCITO', co2Year: 2020, co2Activity: 'food_drinks', words: ['bier', 'pils', 'weizenbier', 'helles', 'kölsch', 'altbier', 'alkoholfrei', '0,0', 'radler', 'wein', 'rotwein', 'weißwein', 'rosé', 'sekt', 'prosecco', 'champagner', 'whisky', 'whiskey', 'cointreau', 'likör', 'gin', 'wodka', 'vodka', 'rum', 'tequila', 'schnaps', 'cognac', 'brandy', 'spritz', 'cerveza', 'vino'] },
  { id: 'Milchprodukte & Eier', color: '#F1F5F9', icon: 'milk', co2KgPerUnit: 2.20, co2Unit: 'kg', co2Source: 'ifeu (Reinhardt et al., 2020)', co2Year: 2020, co2Activity: 'food_dairy', words: ['milch', 'kuhmilch', 'joghurt', 'quark', 'käse', 'kaese', 'butter', 'sahne', 'skyr', 'mozzarella', 'frischkäse', 'ei ', 'eier', 'parmesan', 'hüttenkäse', 'schmand', 'creme fraiche', 'crème fraîche', 'mascarpone', 'ricotta', 'feta', 'gouda', 'emmentaler', 'cheddar', 'camembert', 'halloumi', 'ayran', 'buttermilch', 'molke', 'kefir', 'ghee', 'schlagsahne', 'leche', 'yogur', 'queso', 'mantequilla', 'nata ', 'requesón', 'requeson', 'huevo', 'kéfir'] },
  { id: 'Fleisch & Fisch', color: '#EF4444', icon: 'meat', co2KgPerUnit: 5.50, co2Unit: 'kg', co2Source: 'ifeu (Reinhardt et al., 2020) – Mischwert', co2Year: 2020, co2Activity: 'food_meat_other', words: ['fleisch', 'hähnchen', 'huhn', 'hack', 'hackfleisch', 'rinderhack', 'wurst', 'schinken', 'salami', 'speck', 'bacon', 'rind', 'schwein', 'pute', 'truthahn', 'steak', 'fisch', 'lachs', 'thunfisch', 'garnele', 'gambas', 'forelle', 'hering', 'matjes', 'kabeljau', 'scholle', 'makrele', 'shrimp', 'scampi', 'surimi', 'bratwurst', 'frikadelle', 'filet', 'geflügel', 'sardine', 'leberkäse', 'leberwurst', 'mettwurst', 'kassler', 'entenbrust', 'lamm', 'schnitzel', 'kotelett', 'pescado', 'salmón', 'salmon', 'atún', 'atun', 'merluza', 'bacalao', 'trucha', 'mejillón', 'mejillon', 'carne', 'pollo', 'pavo', 'jamón', 'jamon', 'salchicha', 'chorizo', 'ternera', 'cerdo', 'cordero', 'panceta', 'pechuga', 'lomo', 'filete'] },
  { id: 'Außer-Haus / Fertiggerichte', color: '#F97316', icon: 'utensils', co2KgPerUnit: 2.20, co2Unit: 'kg', co2Source: 'Agribalyse / CONCITO (Fertiggerichte/Gastro)', co2Year: 2023, co2Activity: 'food_convenience', words: ['pizza', 'pommes', 'ramen', 'gambas al ajo', 'aperol spritz', 'coffee to go', 'to go', 'belegtes brötchen', 'belegte brötchen', 'sandwich', 'burger', 'döner', 'doener', 'kebab', 'falafel', 'sushi', 'fertiggericht', 'flammkuchen', 'currywurst', 'hot dog', 'menü', 'tacos', 'burrito', 'bocadillo', 'hamburguesa'] },
  { id: 'Süßes & Snacks', color: '#EC4899', icon: 'cookie', co2KgPerUnit: 2.50, co2Unit: 'kg', co2Source: 'ifeu (2020) / Agribalyse', co2Year: 2020, co2Activity: 'food_convenience', words: ['schoko', 'schokolade', 'twix', 'snickers', 'mars', 'keks', 'kekse', 'chips', 'nachos', 'riegel', 'müsliriegel', 'gummibär', 'kuchen', 'bonbon', 'cracker', 'waffel', 'reiswaffel', 'reiswaffeln', 'eis', 'eiscreme', 'schokosauce', 'nutella', 'praline', 'popcorn', 'lakritz', 'marzipan', 'muffin', 'donut', 'brownie', 'snack', 'salzstange', 'brezelchen', 'chocolate', 'galleta', 'barrita', 'gominola', 'tarta', 'pastel', 'caramelo', 'bombón', 'bombon', 'turrón', 'turron', 'gofre', 'patatas fritas', 'aperitivo', 'helado'] },
  { id: 'Hülsenfrüchte & Trockenvorrat', color: '#FACC15', icon: 'jar', co2KgPerUnit: 1.00, co2Unit: 'kg', co2Source: 'ifeu (Reinhardt et al., 2020)', co2Year: 2020, co2Activity: 'food_grains', words: ['linse', 'linsen', 'kichererbse', 'kichererbsen', 'kidney', 'kidneybohne', 'bohne', 'bohnen', 'reis', 'basmati', 'jasminreis', 'risotto', 'bulgur', 'couscous', 'pasta', 'nudel', 'nudeln', 'spaghetti', 'penne', 'tagliatelle', 'maccaroni', 'fusilli', 'polenta', 'grieß', 'griess', 'haferflocke', 'haferflocken', 'haferkleie', 'müsli', 'muesli', 'granola', 'porridge', 'cornflakes', 'quinoa', 'hirse', 'dinkelreis', 'amaranth', 'lenteja', 'garbanzo', 'judía', 'judia', 'alubia', 'arroz', 'avena', 'cereales', 'cuscús', 'cuscus', 'fideos', 'macarrones', 'espagueti', 'legumbre'] },
  { id: 'Backwaren & Backzutaten', color: '#D97706', icon: 'bread', co2KgPerUnit: 0.75, co2Unit: 'kg', co2Source: 'ifeu (Reinhardt et al., 2020)', co2Year: 2020, co2Activity: 'food_grains', words: ['brot', 'brötchen', 'broetchen', 'franzbrötchen', 'pizzateig', 'toast', 'wrap', 'croissant', 'bagel', 'baguette', 'brezel', 'semmel', 'laugen', 'ciabatta', 'fladenbrot', 'knäcke', 'zwieback', 'tortilla', 'pita', 'brioche', 'hörnchen', 'blätterteig', 'mehl', 'vollkornmehl', 'weizenmehl', 'dinkelmehl', 'roggenmehl', 'backmalz', 'malz', 'natron', 'backpulver', 'hefe', 'trockenhefe', 'stärke', 'speisestärke', 'maisstärke', 'kartoffelstärke', 'zucker', 'rohrzucker', 'puderzucker', 'vanillezucker', 'gelatine', 'agar', 'semmelbrösel', 'paniermehl', 'backkakao', 'pan ', 'tostada', 'bollo', 'barra de pan', 'harina', 'azúcar', 'azucar', 'levadura'] },
  { id: 'Öle, Saucen & Gewürze', color: '#F43F5E', icon: 'jar', co2KgPerUnit: 1.80, co2Unit: 'kg', co2Source: 'ifeu (2020) / Agribalyse', co2Year: 2020, co2Activity: 'food_veg', words: ['öl', 'olivenöl', 'rapsöl', 'sonnenblumenöl', 'sesamöl', 'kokosöl', 'essig', 'balsamico', 'aioli', 'ketchup', 'mayo', 'mayonnaise', 'senf', 'meerrettich', 'sojasauce', 'sojasoße', 'sriracha', 'worcester', 'currypaste', 'curry paste', 'tomatenmark', 'tomatensauce', 'tomatensoße', 'passata', 'brühe', 'gemüsebrühe', 'gewürz', 'salz', 'pfeffer', 'zitronensäure', 'paprikapulver', 'curry', 'kurkuma', 'zimt', 'kreuzkümmel', 'oregano', 'thymian', 'rosmarin', 'pesto', 'sirup', 'sauce', 'soße', 'aceite', 'vinagre', 'mayonesa', 'mostaza', 'salsa', 'especia', 'caldo', 'sal ', 'kétchup'] },
  { id: 'Nüsse, Kerne & Aufstriche', color: '#B45309', icon: 'cookie', co2KgPerUnit: 1.90, co2Unit: 'kg', co2Source: 'ifeu (2020) / Poore & Nemecek (2018)', co2Year: 2020, co2Activity: 'food_veg', words: ['nuss', 'nüsse', 'erdnuss', 'erdnüsse', 'mandel', 'mandeln', 'walnuss', 'haselnuss', 'cashew', 'pistazie', 'pekannuss', 'macadamia', 'kern', 'kerne', 'sonnenblumenkern', 'kürbiskern', 'pinienkern', 'samen', 'leinsamen', 'chiasamen', 'sesam', 'erdnussmus', 'erdnussmark', 'erdnussbutter', 'mandelmus', 'tahini', 'pistaziencreme', 'nussmus', 'rosine', 'rosinen', 'dattel', 'datteln', 'trockenfrüchte', 'aprikose getrocknet', 'cranberry', 'studentenfutter', 'honig', 'marmelade', 'konfitüre', 'aufstrich', 'hummus', 'nuez', 'nueces', 'almendra', 'cacahuete', 'pistacho', 'anacardo', 'miel', 'mermelada'] },
  { id: 'Medikamente / Supplements', color: '#C084FC', icon: 'pill', co2KgPerUnit: 1.50, co2Unit: 'kg', co2Source: 'Schätzwert Supplements / Pharma (getrennt)', co2Year: 2026, co2Activity: '', words: ['impact vegan protein', 'soja protein crispies', 'proteinpulver', 'whey', 'protein crispies', 'proteinshake', 'ibuprofen', 'paracetamol', 'aspirin', 'tablette', 'tabletten', 'kapsel', 'kapseln', 'nasenspray', 'tropfen', 'salbe', 'medikament', 'medizin', 'apotheke', 'vitamin', 'magnesium', 'zink', 'omega', 'kreatin', 'creatin', 'elektrolyt', 'pantoprazol', 'cetirizin', 'loratadin', 'diclofenac', 'bepanthen', 'hustensaft', 'halstabletten', 'schmerztabletten', 'pflaster'] },
  { id: 'Haushalt & Hygiene', color: '#94A3B8', icon: 'box', co2KgPerUnit: 0, co2Unit: 'kg', co2Source: 'Non-Food (getrennt vom Lebensmittel-CO₂)', co2Year: 2026, co2Activity: '', isNonFood: true, words: ['backpapier', 'seife', 'duschgel', 'shampoo', 'zahnpasta', 'zahnbürste', 'deo', 'spülmittel', 'waschmittel', 'weichspüler', 'toilettenpapier', 'küchenrolle', 'putzmittel', 'reiniger', 'handcreme', 'rasier', 'spülmaschinentabs', 'taschentücher', 'müllbeutel', 'wattepad', 'sonnencreme', 'körperlotion', 'schwamm', 'lappen', 'alufolie', 'frischhaltefolie', 'zahnseide'] },
  { id: 'Sonstiges', color: '#475569', icon: 'box', co2KgPerUnit: null, co2Unit: 'kg', co2Source: 'Fallback (nicht zugeordnet)', co2Year: 2026, co2Activity: '', words: [] }
];
// Eigene Kategorien: state.settings.invCategories = [{ id, color }] (id = Anzeigename). Sie werden vor „Sonstiges“
// in INV_CATEGORIES eingehängt (Sonstiges bleibt der Rückfall = letzter Eintrag). Die KI-Bonauswertung kennt nur die festen.
const INV_BUILTIN_CATEGORIES = INV_CATEGORIES.slice();
let invCatSig = '';
function invCustomCategories() {
  const raw = state && state.settings && Array.isArray(state.settings.invCategories) ? state.settings.invCategories : [];
  return raw.filter(c => c && typeof c.id === 'string' && c.id.trim());
}
function invCategoryOverrides() {
  const o = state && state.settings && state.settings.invCategoryOverrides;
  return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
}
function invSyncCategories() {
  const custom = invCustomCategories();
  const ov = invCategoryOverrides();
  const sig = JSON.stringify([custom, ov]);
  if (sig === invCatSig) return;
  invCatSig = sig;
  const withOv = b => {
    const o = ov[b.id] || {};
    return { ...b, label: typeof o.label === 'string' && o.label.trim() ? o.label.trim() : b.id, color: /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : b.color };
  };
  const last = withOv(INV_BUILTIN_CATEGORIES[INV_BUILTIN_CATEGORIES.length - 1]);
  INV_CATEGORIES.length = 0;
  INV_CATEGORIES.push(...INV_BUILTIN_CATEGORIES.slice(0, -1).map(withOv));
  custom.forEach(c => {
    if (INV_CATEGORIES.some(x => x.id === c.id) || c.id === last.id) return;
    INV_CATEGORIES.push({ id: c.id, label: c.id, color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#94a3b8', icon: 'box', co2KgPerUnit: null, co2Unit: 'kg', co2Source: 'Eigene Kategorie', co2Year: 2026, co2Activity: '', words: [], custom: true });
  });
  INV_CATEGORIES.push(last);
}
let invOverviewMetric = 'value'; // 'value' (Lagerwert in €) | 'qty' (Menge in g/ml)
let invOverviewCat = '';         // aktuell aufgeklappte Kategorie
let invOverviewOpen = false;     // Kategorie-Übersicht eingeklappt für schnellen Zugriff auf Bestandsliste

function invCategoryById(id) {
  invSyncCategories();
  const mapped = INV_LEGACY_CATEGORY_MAP[id];
  const lookup = mapped ? mapped : id;
  return INV_CATEGORIES.find(c => c.id === lookup) || INV_CATEGORIES[INV_CATEGORIES.length - 1];
}

function invCategoryCo2Info(id) {
  const c = invCategoryById(id);
  if (!c) return { kg: null, unit: 'kg', source: '', year: null, isNonFood: false, isRecipe: false };
  return {
    kg: (c.co2KgPerUnit === null || c.co2KgPerUnit === undefined) ? null : Number(c.co2KgPerUnit),
    unit: c.co2Unit || 'kg',
    source: c.co2Source || '',
    year: c.co2Year || null,
    isNonFood: !!c.isNonFood,
    isRecipe: !!c.isRecipeCategory
  };
}

// Zusätzliche Suchwörter (abwärtskompatibel für Erweiterungen)
const INV_CAT_EXTRA = {};
INV_BUILTIN_CATEGORIES.forEach(b => { (INV_CAT_EXTRA[b.id] || []).forEach(w => { if (!b.words.includes(w)) b.words.push(w); }); });

// Eindeutige Sonderfälle, die die Wortlogik sonst falsch einordnet (Reihenfolge ist entscheidend!)
const INV_CAT_SPECIAL = [
  // 1. Supplements / Protein-Produkte vor Pflanzliche Alternativen & Milchprodukte
  [/impact\s*vegan\s*protein|soja\s*protein\s*crispies|proteinpulver|whey|kreatin|creatin|vitamin|magnesium|zink|omega|ibuprofen|paracetamol|aspirin|nasenspray|elektrolyt/, 'Medikamente / Supplements'],
  // 2. Non-Food / Haushalt & Hygiene
  [/backpapier|küchenrolle|toilettenpapier|spülmittel|waschmittel|spülmaschinentabs|handseife|duschgel|shampoo|zahnpasta|zahnbürste|putzmittel|reiniger|müllbeutel/, 'Haushalt & Hygiene'],
  // 3. Pflanzliche Alternativen zwingend VOR Fleisch/Milch/Getränke/Süßes
  [/tofu|räuchertofu|tempeh|seitan|defined\s*meat|redefined\s*meat|plant[\s-]*based|vegan\w*\s*(schnetzel|burger|chicken|cevapcici|hack|wurst|käse|nuss-?nougat|aufstrich|creme|joghurt|sahne|butter)|vegetarisch\w*\s*(cevapcici|burger|schnetzel|hack|wurst)|meatless|beyond|impossible|garden\s*gourmet|like\s*(meat|chicken|gyros|döner)|haferdrink|hafermilch|sojadrink|sojamilch|sojajoghurt|mandeldrink|mandelmilch|reisdrink|erbsendrink|becel|my\s*veggie|oatly|alpro/, 'Pflanzliche Alternativen'],
  // 4. Alkohol & Bier (inkl. 0,0 / Radler / Wein / Spirituosen) – Aperol Spritz bleibt bei Außer-Haus
  [/aperol\s*spritz|gambas\s*al\s*ajo|coffee\s*to\s*go|belegte[sr]?\s*brötchen/, 'Außer-Haus / Fertiggerichte'],
  [/\b(bier|pils|weizenbier|radler|wein|rotwein|weißwein|rosé|sekt|prosecco|champagner|whisky|whiskey|cointreau|likör|vodka|wodka|gin|rum|tequila)\b|0[.,]0\s*%|alkoholfrei.*bier/, 'Alkohol & Bier'],
  // 5. Tiefkühl
  [/(^|[^a-zäöüß])(tk|tiefkühl\w*|tiefgekühlt\w*|gefroren\w*|frozen|congelad\w*)([^a-zäöüß]|$)|tiefkühl/, 'Tiefkühl'],
  // 6. Außer-Haus / Fertiggerichte
  [/\b(pizza|pommes|ramen|döner|doener|kebab|burger|sandwich|flammkuchen|currywurst|fertiggericht)\b/, 'Außer-Haus / Fertiggerichte'],
  // 7. Konserven & Eingelegtes (vor Obst & Gemüse, damit Tomaten/Gurken/Oliven sauber landen)
  [/gedrückte\s*tomaten|gehackte\s*tomaten|getrocknete\s*tomaten|dosentomaten|gewürzgurke|essiggurke|silberzwiebel|kokosmilch|kokoscreme|jalape|kaper|oliven\b|konserve/, 'Konserven & Eingelegtes'],
  // 8. Nüsse, Kerne & Aufstriche (vor Süßes & Snacks / Öle)
  [/erdnussbutter|erdnusscreme|erdnussmus|erdnussmark|nussmus|mandelmus|tahini|pistaziencreme|studentenfutter|rosine|trockenfrüchte|peanut butter/, 'Nüsse, Kerne & Aufstriche'],
  // 9. Öle, Saucen & Gewürze
  [/tomatenmark|tomatensauce|tomatensoße|passata|aioli|ketchup|mayo|mayonnaise|senf|sojasauce|sojasoße|sriracha|worcester|curry\s*paste|currypaste|zitronensäure|zitronensaft|limettensaft|olivenöl|rapsöl|sonnenblumenöl|sesamöl|brühe/, 'Öle, Saucen & Gewürze'],
  // 10. Backwaren & Backzutaten
  [/\b(mehl|vollkornmehl|weizenmehl|dinkelmehl|roggenmehl|backmalz|natron|speisestärke|maisstärke|kartoffelstärke|backpulver|puderzucker|rohrzucker|pizzateig|franzbrötchen|blätterteig)\b/, 'Backwaren & Backzutaten'],
  // 12. Süßes & Snacks
  [/nutella|nuss-?nougat|schokocreme|schokoaufstrich|schokosauce|reiswaffel|twix|snickers|kartoffelchips|tortilla ?chips/, 'Süßes & Snacks'],
  // 13. Fleisch & Fisch Sonderfälle
  [/leberk(ä|ae)se|leberwurst|fleischk(ä|ae)se/, 'Fleisch & Fisch'],
  // 14. Getränke (alkoholfrei)
  [/kaffeebohnen|ganze\s*bohnen|espresso|kakao|trinkschokolade|schokomilch|mineralwasser|apfelschorle/, 'Getränke (alkoholfrei)'],
  // 15. Hülsenfrüchte & Trockenvorrat
  [/eier(nudel|teigware)|eiernudeln|kichererbse|kidney-?bohne|haferflocke|polenta|bulgur|couscous|cornflakes/, 'Hülsenfrüchte & Trockenvorrat']
];

// Zerlegt den Namen in Wörter und bewertet jedes Suchwort nach Trefferart. In deutschen Komposita steht das
// Grundwort hinten („Orangensaft“ = Saft, „Erdbeerjoghurt“ = Joghurt): Endtreffer zählen deshalb am meisten.
// Kurze Suchwörter (≤ 3 Zeichen, z. B. „ei“, „öl“, „tee“) greifen nur als ganzes Wort bzw. als Wortende.
const INV_SUFFIX_TAILS = ['', 'n', 's', 'e', 'en', 'er', 'es'];
const INV_SHORT_SUFFIX_OK = ['öl', 'tee']; // „Olivenöl“, „Grüntee“ – aber nicht „Reis“/„Brei“ als Ei/Eis
function invScoreWord(tok, kw) {
  if (tok === kw) return 20 + kw.length;
  if (kw.length > 3 || INV_SHORT_SUFFIX_OK.includes(kw)) {
    for (const t of INV_SUFFIX_TAILS) {
      if (tok.length > kw.length && tok.endsWith(kw + t) && (kw.length > 3 || t === '')) return 10 + kw.length;
    }
  }
  if (kw.length > 3 && tok.startsWith(kw)) return 4 + kw.length;
  if (kw.length > 4 && tok.includes(kw)) return 2 + kw.length;
  return 0;
}

function invGuessCategory(name, opts) {
  invSyncCategories();
  if (opts && opts.materialType === 'RECIPE') return 'Rezepte / Gerichte';
  const low = String(name || '').toLowerCase().replace(/\([^)]*\)/g, ' ');
  for (const [re, cat] of INV_CAT_SPECIAL) {
    if (re.test(low) && INV_CATEGORIES.some(c => c.id === cat)) return cat;
  }
  const toks = low.split(/[^a-zäöüßáéíóúñ]+/).filter(Boolean);
  let best = 'Sonstiges', bestScore = 0;
  for (const c of INV_CATEGORIES) {
    if (c.isRecipeCategory) continue;
    let score = 0;
    for (const w of c.words) {
      const kw = w.trim();
      if (!kw) continue;
      if (kw.includes(' ')) { if (low.includes(kw)) score = Math.max(score, 20 + kw.length); continue; }
      for (const tok of toks) score = Math.max(score, invScoreWord(tok, kw));
    }
    if (score > bestScore) { bestScore = score; best = c.id; }
  }
  return best;
}

function invItemCategory(it) {
  invSyncCategories();
  if (it && it.materialType === 'RECIPE') return 'Rezepte / Gerichte';
  if (it && it.foodId && String(it.foodId).startsWith('rec-')) return 'Rezepte / Gerichte';
  if (it && it.category) {
    // Legacy „Vorrat“ / „Sonstiges“ gezielt neu klassifizieren, damit die Sammelbecken aufgelöst werden
    if (it.category === 'Vorrat' || it.category === 'Sonstiges') {
      const g = invGuessCategory(it.name);
      if (g && g !== 'Sonstiges') return g;
    }
    if (INV_LEGACY_CATEGORY_MAP[it.category]) {
      const mapped = INV_LEGACY_CATEGORY_MAP[it.category];
      if (INV_CATEGORIES.some(c => c.id === mapped)) {
        // Pflanzliche Alternativen auch aus altem „Milchprodukte“ oder „Getränke“ herauslösen
        const g = invGuessCategory(it.name);
        if (g === 'Pflanzliche Alternativen' || g === 'Alkohol & Bier') return g;
        return mapped;
      }
    }
    if (INV_CATEGORIES.some(c => c.id === it.category)) return it.category;
  }
  if (it && typeof phIsPharmacyItem === 'function' && phIsPharmacyItem(it)) return 'Medikamente / Supplements';
  if (it && it.nonFood) return 'Haushalt & Hygiene';
  return invGuessCategory(it && it.name);
}

// ---------- Kategorien verwalten (Standard + eigene + CO₂e-Referenzwert) ----------
const INV_CAT_COLORS = ['#34D399', '#38BDF8', '#4ADE80', '#FBBF24', '#FB7185', '#C084FC', '#22D3EE', '#F472B6', '#A78BFA'];
const INV_CAT_AI_BATCH = 40;
const INV_CAT_AI_HIGH_CONF = 0.85;

let invCatModalTab = 'categories'; // 'categories' | 'uncategorized'
let invCatUncatSearch = '';
let invCatOnlySuggested = false;
let invCatPending = {};            // { [foodId]: { cat: string, confidence: number|null, source: 'ai'|'manual' } }
let invCatSelected = new Set();    // Set<foodId>
let invCatBulkTarget = '';
let invCatAiState = { running: false, done: 0, total: 0, itemsDone: 0, itemsTotal: 0, errors: 0, abort: null };

function invUncategorizedItems() {
  const invList = Object.values((state && state.inventory) || {});
  return invList
    .filter(it => it && (typeof invIsActiveItem !== 'function' || invIsActiveItem(it)) && !it.cat && !it.category)
    .sort((a, b) => String(a.name || a.foodId || '').localeCompare(String(b.name || b.foodId || ''), 'de'));
}

function invResolveValidCategoryId(raw) {
  invSyncCategories();
  const s = String(raw || '').trim();
  if (!s) return '';
  const exact = INV_CATEGORIES.find(c => c.id === s);
  if (exact) return exact.id;
  const low = s.toLowerCase();
  const byId = INV_CATEGORIES.find(c => String(c.id || '').trim().toLowerCase() === low);
  if (byId) return byId.id;
  const byLabel = INV_CATEGORIES.find(c => String(c.label || '').trim().toLowerCase() === low);
  return byLabel ? byLabel.id : '';
}

function invParseAiCategoryResponse(rawText, allowedIdsSet) {
  const cleaned = typeof aiExtractJson === 'function'
    ? aiExtractJson(rawText)
    : String(rawText || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  const arr = Array.isArray(parsed)
    ? parsed
    : (parsed && Array.isArray(parsed.suggestions) ? parsed.suggestions
      : (parsed && Array.isArray(parsed.items) ? parsed.items
        : (parsed && Array.isArray(parsed.results) ? parsed.results : [])));
  const valid = [];
  let dropped = 0;
  for (const row of arr) {
    if (!row || typeof row !== 'object') { dropped++; continue; }
    const id = String(row.article_id ?? row.id ?? '').trim();
    const rawCat = row.suggested_category ?? row.category ?? '';
    const cat = invResolveValidCategoryId(rawCat);
    if (!id || !cat || (allowedIdsSet && !allowedIdsSet.has(id))) { dropped++; continue; }
    const confRaw = Number(row.confidence);
    const confidence = Number.isFinite(confRaw) ? Math.max(0, Math.min(1, confRaw)) : null;
    valid.push({ article_id: id, suggested_category: cat, confidence });
  }
  return { valid, dropped };
}

function invCatVisibleUncategorized(allUncat) {
  const q = String(invCatUncatSearch || '').trim().toLowerCase();
  return allUncat.filter(it => {
    if (invCatOnlySuggested && !invCatPending[it.foodId]) return false;
    if (!q) return true;
    return String(it.name || '').toLowerCase().includes(q) || String(it.foodId || '').toLowerCase().includes(q);
  });
}

function invCatConfBadgeHtml(entry) {
  const _t = (k, p, fb) => typeof t === 'function' ? t(k, p) : fb;
  if (!entry) return '';
  if (entry.source === 'manual') {
    return `<span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 shrink-0">${_t('lg.catConfManual', null, 'Manuell')}</span>`;
  }
  if (entry.confidence === null || entry.confidence === undefined) return '';
  const pct = Math.round(Number(entry.confidence) * 100);
  const tone = entry.confidence >= INV_CAT_AI_HIGH_CONF
    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
    : (entry.confidence >= 0.6
      ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
      : 'bg-rose-500/15 border-rose-500/35 text-rose-300');
  return `<span class="text-[9px] px-1.5 py-0.5 rounded border ${tone} shrink-0 tabular-nums" title="${invEsc(_t('lg.catConfTitle', { pct }, `KI-Konfidenz: ${pct} %`))}">${pct}%</span>`;
}

function invCatCloseModal() {
  if (invCatAiState.running && invCatAiState.abort) {
    try { invCatAiState.abort.abort(); } catch (_) {}
  }
  closeModal();
  render();
}

function invCatSwitchTab(tab) {
  invCatModalTab = tab === 'uncategorized' ? 'uncategorized' : 'categories';
  invOpenCategoryModal();
}

function invCatSetSearch(val) {
  invCatUncatSearch = String(val || '');
  invOpenCategoryModal();
  const el = document.getElementById('invCatUncatSearch');
  if (el) {
    el.focus();
    const len = el.value.length;
    try { el.setSelectionRange(len, len); } catch (_) {}
  }
}

function invCatToggleOnlySuggested(checked) {
  invCatOnlySuggested = !!checked;
  invOpenCategoryModal();
}

function invCatToggleSelect(key, checked) {
  if (checked) invCatSelected.add(key); else invCatSelected.delete(key);
  invOpenCategoryModal();
}

function invCatToggleSelectAllVisible(checked) {
  const vis = invCatVisibleUncategorized(invUncategorizedItems());
  vis.forEach(it => {
    if (checked) invCatSelected.add(it.foodId); else invCatSelected.delete(it.foodId);
  });
  invOpenCategoryModal();
}

function invCatSetPending(key, value) {
  const cat = invResolveValidCategoryId(value);
  if (cat) {
    invCatPending[key] = { cat, confidence: null, source: 'manual' };
    invCatSelected.add(key);
  } else {
    delete invCatPending[key];
    invCatSelected.delete(key);
  }
  invOpenCategoryModal();
}

function invCatSetBulkTarget(val) {
  invCatBulkTarget = String(val || '');
}

function invCatApplyBulkToSelected() {
  const selEl = document.getElementById('invCatBulkSelect');
  const raw = selEl ? selEl.value : invCatBulkTarget;
  const cat = invResolveValidCategoryId(raw);
  if (!cat || !invCatSelected.size) return;
  invCatBulkTarget = cat;
  invCatSelected.forEach(key => {
    if (state.inventory && state.inventory[key]) {
      invCatPending[key] = { cat, confidence: null, source: 'manual' };
    }
  });
  invOpenCategoryModal();
}

function invCatApplyAssignments(pairs) {
  invEnsureState();
  invSyncCategories();
  const now = new Date().toISOString();
  let saved = 0;
  const updatedKeys = new Set();
  for (const p of (pairs || [])) {
    if (!p || !p.key) continue;
    const it = state.inventory && state.inventory[p.key];
    const cat = invResolveValidCategoryId(p.category);
    if (!it || !cat) continue;
    it.category = cat;
    if (typeof invApplyAutoPieceTracking === 'function') invApplyAutoPieceTracking(it);
    it.lastUpdated = now;
    updatedKeys.add(p.key);
    delete invCatPending[p.key];
    invCatSelected.delete(p.key);
    saved++;
  }
  if (!saved) return 0;
  if (Array.isArray(state.materials)) {
    state.materials.forEach(m => {
      if (!m || m.deleted_at || !m.invKey || !updatedKeys.has(m.invKey)) return;
      const inv = state.inventory[m.invKey];
      if (inv && inv.category) {
        m.category = inv.category;
        m.updated_at = now;
      }
    });
  }
  saveState();
  const _t = (k, p, fb) => typeof t === 'function' ? t(k, p) : fb;
  if (typeof showToast === 'function') showToast(_t('lg.catSavedToast', { n: saved }, `${saved} Artikel kategorisiert.`));
  invOpenCategoryModal(_t('lg.catSavedToast', { n: saved }, `${saved} Artikel kategorisiert.`));
  render();
  return saved;
}

function invCatSaveOne(key) {
  const pend = invCatPending[key];
  if (!pend || !pend.cat) return;
  invCatApplyAssignments([{ key, category: pend.cat }]);
}

function invCatSaveSelected() {
  const pairs = [];
  invCatSelected.forEach(key => {
    const pend = invCatPending[key];
    if (pend && pend.cat) pairs.push({ key, category: pend.cat });
  });
  if (!pairs.length) return;
  invCatApplyAssignments(pairs);
}

function invCatApplyHighConfidence() {
  const pairs = [];
  Object.entries(invCatPending).forEach(([key, entry]) => {
    if (entry && entry.source === 'ai' && entry.cat && Number(entry.confidence) >= INV_CAT_AI_HIGH_CONF) {
      pairs.push({ key, category: entry.cat });
    }
  });
  if (!pairs.length) return;
  invCatApplyAssignments(pairs);
}

function invCatCancelAi() {
  if (invCatAiState.abort) {
    try { invCatAiState.abort.abort(); } catch (_) {}
  }
}

async function invCatRunAiSuggestions() {
  const _t = (k, p, fb) => typeof t === 'function' ? t(k, p) : fb;
  if (invCatAiState.running) return;
  invEnsureState();
  invSyncCategories();

  const hasKey = (typeof hasSavedAiKey === 'function' && hasSavedAiKey())
    || (typeof GEMINI_KEY_STORAGE === 'string' && !!(localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim());
  if (!hasKey) {
    invOpenCategoryModal(_t('lg.catAiNoKey', null, 'Kein KI-API-Key hinterlegt. Bitte zuerst in den Einstellungen einen Key konfigurieren.'));
    return;
  }
  if (typeof aiGenerate !== 'function') {
    invOpenCategoryModal(_t('lg.catAiMissingAdapter', null, 'KI-Adapter nicht geladen.'));
    return;
  }

  const allUncat = invUncategorizedItems();
  // Behalte bereits manuell geänderte Einträge unangetastet
  const todo = allUncat.filter(it => !(invCatPending[it.foodId] && invCatPending[it.foodId].source === 'manual'));
  if (!todo.length) {
    invOpenCategoryModal();
    return;
  }

  const catIds = INV_CATEGORIES.map(c => c.id);
  const batches = [];
  for (let i = 0; i < todo.length; i += INV_CAT_AI_BATCH) batches.push(todo.slice(i, i + INV_CAT_AI_BATCH));

  const ctrl = new AbortController();
  invCatAiState = { running: true, done: 0, total: batches.length, itemsDone: 0, itemsTotal: todo.length, errors: 0, abort: ctrl };
  invCatModalTab = 'uncategorized';
  invOpenCategoryModal();

  let added = 0;
  let droppedTotal = 0;
  const sysPrompt = 'Du bist ein präziser Klassifizierungs-Assistent für Lebensmittel- und Haushaltsartikel in einer Vorrats-App. Antworte AUSSCHLIESSLICH mit einem validen JSON-Array ohne Markdown oder Erklärtext.';

  for (let bi = 0; bi < batches.length; bi++) {
    if (ctrl.signal.aborted) break;
    const batch = batches[bi];
    const allowedIds = new Set(batch.map(it => it.foodId));
    const payload = batch.map(it => ({ article_id: it.foodId, name: String(it.name || it.foodId).trim() }));
    const prompt = [
      'Ordne jeden der folgenden Artikel exakt einer Kategorie aus dieser Liste zu:',
      JSON.stringify(catIds),
      '',
      'Regeln:',
      '- Verwende ausschließlich exakte Kategorienamen aus der obigen Liste.',
      '- Gib ein striktes JSON-Array zurück im Format:',
      '  [{"article_id":"...","suggested_category":"...","confidence":0.92}]',
      '- "confidence" ist eine Zahl zwischen 0 und 1.',
      '- Pflanzliche Fleisch-/Milchalternativen (Tofu, Haferdrink, Sojamilch, vegane Produkte) gehören in "Pflanzliche Alternativen".',
      '- Supplements/Medikamente gehören in "Medikamente / Supplements".',
      '- Non-Food (Hygiene, Haushalt) gehört in "Haushalt & Hygiene".',
      '',
      'Artikel:',
      JSON.stringify(payload)
    ].join('\n');

    try {
      const res = await aiGenerate({
        parts: [{ text: prompt }],
        system: sysPrompt,
        jsonMode: true,
        temperature: 0.1,
        maxTokens: 4096,
        timeoutMs: 45000,
        signal: ctrl.signal
      });
      const parsed = invParseAiCategoryResponse(res && res.text, allowedIds);
      parsed.valid.forEach(v => {
        if (invCatPending[v.article_id] && invCatPending[v.article_id].source === 'manual') return;
        invCatPending[v.article_id] = { cat: v.suggested_category, confidence: v.confidence, source: 'ai' };
        added++;
      });
      droppedTotal += parsed.dropped;
    } catch (err) {
      if (ctrl.signal.aborted) break;
      invCatAiState.errors++;
      console.warn('[invCatAi] Batch fehlgeschlagen:', bi + 1, err);
    }
    invCatAiState.done = bi + 1;
    invCatAiState.itemsDone = Math.min(todo.length, invCatAiState.itemsDone + batch.length);
    if (invCatModalTab === 'uncategorized') invOpenCategoryModal();
  }

  const errs = invCatAiState.errors;
  invCatAiState = { running: false, done: 0, total: 0, itemsDone: 0, itemsTotal: 0, errors: 0, abort: null };
  const parts = [];
  if (added > 0 || droppedTotal > 0) {
    const droppedTxt = droppedTotal > 0 ? _t('lg.catAiDropped', { n: droppedTotal }, ` (${droppedTotal} verworfen)`) : '';
    parts.push(_t('lg.catAiDone', { n: added, dropped: droppedTxt }, `${added} Vorschläge erhalten${droppedTxt}.`));
  }
  if (errs > 0) {
    parts.push(_t('lg.catAiBatchErr', { n: errs }, `${errs} Batch(es) fehlgeschlagen – vorhandene Vorschläge bleiben erhalten.`));
  }
  invOpenCategoryModal(parts.join(' '));
}

function invCategoryUsageCounts() {
  invEnsureState();
  invSyncCategories();
  const counts = {};
  INV_CATEGORIES.forEach(c => { counts[c.id] = 0; });
  const countedInv = new Set();
  if (Array.isArray(state.materials)) {
    state.materials.forEach(m => {
      if (!m || m.deleted_at) return;
      if (m.materialType === 'RECIPE') {
        counts['Rezepte / Gerichte'] = (counts['Rezepte / Gerichte'] || 0) + 1;
        if (m.invKey) countedInv.add(m.invKey);
        return;
      }
      const it = m.invKey && state.inventory ? state.inventory[m.invKey] : null;
      if (it && typeof invIsActiveItem === 'function' && !invIsActiveItem(it)) return;
      if (it && it.foodId) countedInv.add(it.foodId);
      const cat = m.category && INV_CATEGORIES.some(c => c.id === m.category) && m.category !== 'Vorrat' && m.category !== 'Sonstiges'
        ? m.category
        : invItemCategory(it || m);
      counts[cat] = (counts[cat] || 0) + 1;
    });
  }
  Object.values(state.inventory || {}).forEach(it => {
    if (!it || countedInv.has(it.foodId)) return;
    if (typeof invIsActiveItem === 'function' && !invIsActiveItem(it)) return;
    const cat = invItemCategory(it);
    counts[cat] = (counts[cat] || 0) + 1;
  });
  return counts;
}

function invOpenCategoryModal(msg, tab) {
  const _t = (k, p, fb) => typeof t === 'function' ? t(k, p) : fb;
  if (tab === 'categories' || tab === 'uncategorized') invCatModalTab = tab;
  invEnsureState();
  invSyncCategories();
  const custom = invCustomCategories();
  const counts = invCategoryUsageCounts();
  const totalActive = Object.values(counts).reduce((s, n) => s + n, 0);
  const uncatAll = invUncategorizedItems();
  const uncatCount = uncatAll.length;
  // Verwaiste Pending-/Auswahl-Einträge aufräumen, falls Artikel inzwischen kategorisiert/gelöscht wurden
  const uncatIds = new Set(uncatAll.map(it => it.foodId));
  Object.keys(invCatPending).forEach(k => { if (!uncatIds.has(k)) delete invCatPending[k]; });
  invCatSelected.forEach(k => { if (!uncatIds.has(k)) invCatSelected.delete(k); });

  const isUncat = invCatModalTab === 'uncategorized';
  const tabsHtml = `
    <div class="flex items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-border">
      <button type="button" onclick="invCatSwitchTab('categories')" class="flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition ${!isUncat ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'}">${_t('lg.catTabCategories', null, 'Kategorien')}</button>
      <button type="button" onclick="invCatSwitchTab('uncategorized')" class="flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition tabular-nums ${isUncat ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/35' : 'text-zinc-400 hover:text-zinc-200'}">${_t('lg.catTabUncat', { n: uncatCount }, `Ohne Kategorie (${uncatCount})`)}</button>
    </div>`;

  let bodyHtml = '';
  if (!isUncat) {
    const co2Badge = c => {
      if (c.isRecipeCategory) return `<span class="text-[9px] px-1.5 py-0.5 rounded bg-teal-500/15 border border-teal-500/30 text-teal-300 shrink-0" title="${invEsc(c.co2Source || '')}">aus Zutaten</span>`;
      if (c.isNonFood) return `<span class="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 border border-border text-zinc-400 shrink-0" title="${invEsc(c.co2Source || '')}">0 kg · NF</span>`;
      if (c.co2KgPerUnit === null || c.co2KgPerUnit === undefined) return '';
      const v = Number(c.co2KgPerUnit).toFixed(1).replace('.', ',');
      const tone = c.co2KgPerUnit >= 4 ? 'bg-rose-500/15 border-rose-500/35 text-rose-300' : (c.co2KgPerUnit >= 1.5 ? 'bg-amber-500/15 border-amber-500/35 text-amber-300' : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300');
      return `<span class="text-[9px] px-1.5 py-0.5 rounded border ${tone} shrink-0 tabular-nums" title="${invEsc(`${c.co2Source || ''}${c.co2Year ? ' (' + c.co2Year + ')' : ''}`)}">${v} kg/${invEsc(c.co2Unit || 'kg')}</span>`;
    };
    const rows = custom.length ? custom.map((c, i) => `
      <div class="flex items-center gap-2">
        <input type="color" value="${/^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#94a3b8'}" onchange="invCatUpdate(${i}, 'color', this.value)" class="w-8 h-8 shrink-0 rounded-lg bg-zinc-900 border border-border p-0.5" aria-label="${_t('lg.catColorAria', null, 'Farbe')}" />
        <input type="text" value="${invEsc(c.id)}" maxlength="30" onchange="invCatUpdate(${i}, 'id', this.value)" class="min-w-0 flex-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-cyan-500" />
        <span class="text-[10px] text-zinc-400 shrink-0 tabular-nums">${_t('lg.catArtAbbr', { n: counts[c.id] || 0 }, `${counts[c.id] || 0} Art.`)}</span>
        <button type="button" onclick="invCatDelete(${i})" class="text-zinc-500 hover:text-rose-400 px-1.5 py-1" aria-label="${_t('lg.catDelAria', null, 'Löschen')}">✕</button>
      </div>`).join('') : `<p class="text-[11px] text-zinc-500">${_t('lg.noCustomCats', null, 'Noch keine eigenen Kategorien.')}</p>`;
    bodyHtml = `
      <div class="space-y-1.5 max-h-[50vh] overflow-y-auto pr-1">
        <p class="text-[10px] uppercase tracking-wide text-zinc-500">${_t('lg.catGroupStd', null, 'Standard (17 + Fallback)')}</p>
        ${INV_CATEGORIES.filter(c => !c.custom).map(c => `
        <div class="flex items-center gap-2 rounded-xl bg-zinc-900/50 border border-white/[0.04] px-1.5 py-1">
          <input type="color" value="${c.color}" onchange="invCatBuiltin('${invEsc(c.id)}', 'color', this.value)" class="w-7 h-7 shrink-0 rounded-lg bg-zinc-900 border border-border p-0.5" aria-label="${_t('lg.catColorAria', null, 'Farbe')}" />
          <input type="text" value="${invEsc(c.label)}" maxlength="32" onchange="invCatBuiltin('${invEsc(c.id)}', 'label', this.value)" class="min-w-0 flex-1 px-2 py-1 rounded-lg bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-cyan-500" />
          ${co2Badge(c)}
          <span class="text-[10px] text-zinc-400 shrink-0 tabular-nums w-12 text-right">${_t('lg.catArtAbbr', { n: counts[c.id] || 0 }, `${counts[c.id] || 0} Art.`)}</span>
          ${invCategoryOverrides()[c.id] ? `<button type="button" onclick="invCatBuiltin('${invEsc(c.id)}', 'reset')" class="text-[10px] text-sky-300 underline px-1 shrink-0">Reset</button>` : ''}
        </div>`).join('')}
        <p class="text-[10px] uppercase tracking-wide text-zinc-500 pt-2">${_t('lg.catGroupCustom', null, 'Eigene')}</p>
        ${rows}
      </div>
      <div class="flex items-center gap-2 pt-1 border-t border-border">
        <input id="invCatNewColor" type="color" value="${INV_CAT_COLORS[custom.length % INV_CAT_COLORS.length]}" class="w-8 h-8 shrink-0 rounded-lg bg-zinc-900 border border-border p-0.5 mt-2" aria-label="${_t('lg.catColorAria', null, 'Farbe')}" />
        <input id="invCatNewName" type="text" maxlength="32" placeholder="${_t('lg.catNewPh', null, 'Neue Kategorie')}" onkeydown="if(event.key==='Enter')invCatAdd()" class="min-w-0 flex-1 mt-2 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-cyan-500" />
        <button type="button" onclick="invCatAdd()" class="mt-2 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-semibold">${_t('lg.btnAdd', null, 'Hinzufügen')}</button>
      </div>`;
  } else {
    const visible = invCatVisibleUncategorized(uncatAll);
    const hasPendingCount = Object.keys(invCatPending).length;
    const highConfCount = Object.values(invCatPending).filter(e => e && e.source === 'ai' && e.cat && Number(e.confidence) >= INV_CAT_AI_HIGH_CONF).length;
    const selectedWithCatCount = Array.from(invCatSelected).filter(k => invCatPending[k] && invCatPending[k].cat).length;
    const allVisSelected = visible.length > 0 && visible.every(it => invCatSelected.has(it.foodId));
    const catOptionsHtml = selectedId => `<option value="">${invEsc(_t('lg.catChooseCat', null, 'Kategorie wählen…'))}</option>` +
      INV_CATEGORIES.map(c => `<option value="${invEsc(c.id)}" ${selectedId === c.id ? 'selected' : ''}>${invEsc(c.label || c.id)}</option>`).join('');

    const progressPct = invCatAiState.itemsTotal > 0 ? Math.round((invCatAiState.itemsDone / invCatAiState.itemsTotal) * 100) : 0;
    const aiBarHtml = invCatAiState.running ? `
      <div class="rounded-xl bg-zinc-900 border border-cyan-500/35 p-2.5 space-y-1.5">
        <div class="flex items-center justify-between gap-2 text-[11px]">
          <span class="text-cyan-300 font-medium">${_t('lg.catAiProgress', { done: invCatAiState.done, total: invCatAiState.total, items: invCatAiState.itemsDone, all: invCatAiState.itemsTotal }, `Batch ${invCatAiState.done}/${invCatAiState.total} · ${invCatAiState.itemsDone}/${invCatAiState.itemsTotal} Artikel…`)}</span>
          <button type="button" onclick="invCatCancelAi()" class="text-[10px] text-rose-300 hover:text-rose-200 underline shrink-0">${_t('lg.catAiCancel', null, 'Abbrechen')}</button>
        </div>
        <div class="h-1.5 rounded-full bg-zinc-800 overflow-hidden"><div class="h-full bg-cyan-400 transition-all" style="width:${progressPct}%"></div></div>
      </div>` : '';

    const listHtml = !uncatCount
      ? `<p class="text-xs text-emerald-300 py-6 text-center">${_t('lg.catUncatEmpty', null, 'Alle aktiven Artikel sind bereits kategorisiert.')}</p>`
      : (!visible.length
        ? `<p class="text-xs text-zinc-400 py-6 text-center">${_t('lg.catUncatNoMatch', null, 'Keine Treffer für den aktuellen Filter.')}</p>`
        : visible.map(it => {
            const k = it.foodId;
            const pend = invCatPending[k];
            const checked = invCatSelected.has(k);
            const escK = invEsc(k);
            return `
            <div class="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 rounded-xl bg-zinc-900/60 border border-white/[0.05] px-2.5 py-2">
              <div class="flex items-center gap-2 min-w-0 flex-1">
                <input type="checkbox" ${checked ? 'checked' : ''} onchange="invCatToggleSelect('${escK}', this.checked)" class="w-4 h-4 shrink-0 rounded accent-cyan-500" />
                <span class="min-w-0 flex-1 text-xs text-white truncate" title="${invEsc(it.name || k)}">${invEsc(it.name || k)}</span>
                ${invCatConfBadgeHtml(pend)}
              </div>
              <div class="flex items-center gap-1.5 pl-6 sm:pl-0 shrink-0">
                <select onchange="invCatSetPending('${escK}', this.value)" class="min-w-0 flex-1 sm:w-44 px-2 py-1 rounded-lg bg-zinc-950 border border-border text-[11px] text-zinc-100 focus:outline-none focus:border-cyan-500">
                  ${catOptionsHtml(pend ? pend.cat : '')}
                </select>
                ${pend && pend.cat ? `<button type="button" onclick="invCatSaveOne('${escK}')" title="${invEsc(_t('lg.catSaveOneAria', null, 'Zuweisung speichern'))}" aria-label="${invEsc(_t('lg.catSaveOneAria', null, 'Zuweisung speichern'))}" class="px-2 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-[11px] font-semibold shrink-0">✓</button>` : ''}
              </div>
            </div>`;
          }).join(''));

    bodyHtml = `
      <div class="flex flex-wrap items-center gap-2">
        <input id="invCatUncatSearch" type="search" value="${invEsc(invCatUncatSearch)}" oninput="invCatSetSearch(this.value)" placeholder="${invEsc(_t('lg.catSearchPh', null, 'Artikel suchen…'))}" class="min-w-0 flex-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-border text-xs text-white focus:outline-none focus:border-cyan-500" />
        <button type="button" onclick="invCatRunAiSuggestions()" ${invCatAiState.running || !uncatCount ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-zinc-950 text-xs font-semibold shrink-0 whitespace-nowrap">${_t('lg.catAiBtn', null, 'KI-Vorschläge generieren')}</button>
      </div>
      ${aiBarHtml}
      ${uncatCount ? `
      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400 px-0.5">
        <label class="inline-flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" ${allVisSelected ? 'checked' : ''} onchange="invCatToggleSelectAllVisible(this.checked)" class="w-3.5 h-3.5 rounded accent-cyan-500" />
          <span>${_t('lg.catSelectAll', null, 'Alle sichtbaren')} (${visible.length})</span>
        </label>
        ${hasPendingCount ? `
        <label class="inline-flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" ${invCatOnlySuggested ? 'checked' : ''} onchange="invCatToggleOnlySuggested(this.checked)" class="w-3.5 h-3.5 rounded accent-cyan-500" />
          <span>${_t('lg.catOnlySuggested', null, 'Nur mit Vorschlag')} (${hasPendingCount})</span>
        </label>` : ''}
      </div>` : ''}
      <div class="space-y-1.5 max-h-[42vh] overflow-y-auto pr-1">${listHtml}</div>
      ${uncatCount ? `
      <div class="space-y-2 pt-2 border-t border-border">
        <div class="flex flex-wrap items-center gap-2">
          <select id="invCatBulkSelect" onchange="invCatSetBulkTarget(this.value)" class="min-w-0 flex-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-border text-[11px] text-zinc-100 focus:outline-none focus:border-cyan-500">
            <option value="">${invEsc(_t('lg.catBulkAssignLabel', null, 'Ausgewählte zuweisen an…'))}</option>
            ${INV_CATEGORIES.map(c => `<option value="${invEsc(c.id)}" ${invCatBulkTarget === c.id ? 'selected' : ''}>${invEsc(c.label || c.id)}</option>`).join('')}
          </select>
          <button type="button" onclick="invCatApplyBulkToSelected()" ${!invCatSelected.size ? 'disabled' : ''} class="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 border border-border text-zinc-100 text-[11px] font-semibold shrink-0">${_t('lg.catBulkApply', null, 'Zuweisen')}</button>
        </div>
        <div class="flex flex-wrap items-center justify-end gap-2">
          ${highConfCount > 0 ? `<button type="button" onclick="invCatApplyHighConfidence()" class="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">${_t('lg.catAiApplyHigh', { n: highConfCount }, `Sichere Vorschläge übernehmen (${highConfCount})`)}</button>` : ''}
          ${selectedWithCatCount > 0 ? `<button type="button" onclick="invCatSaveSelected()" class="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-semibold">${_t('lg.catBulkSave', { n: selectedWithCatCount }, `Ausgewählte speichern (${selectedWithCatCount})`)}</button>` : ''}
        </div>
      </div>` : ''}`;
  }

  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${_t('lg.catTitle', null, 'Artikelkategorien')}</h3>
          <p class="text-[11px] text-zinc-400">${_t('lg.catDesc', null, '17 Standardkategorien (+ Sonstiges) inkl. validierter CO₂e-Referenzwerte (ifeu 2020, Poore &amp; Nemecek 2018, Agribalyse/CONCITO).')}</p>
        </div>
        <button type="button" onclick="invCatCloseModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${msg ? `<p class="text-[11px] text-cyan-300">${invEsc(msg)}</p>` : ''}
      <div class="flex flex-wrap items-center justify-between gap-1 text-[10px] text-zinc-400 px-1">
        <span>${_t('lg.catCountSummary', null, 'Gesamt aktive Artikel (inkl. Rezepte):')} <b class="text-white tabular-nums">${totalActive}</b></span>
        <span>${_t('lg.catCo2UnitLabel', null, 'CO₂e-Einheit:')} <b class="text-zinc-300">kg CO₂e / kg bzw. l</b></span>
      </div>
      ${tabsHtml}
      ${bodyHtml}
    </div>`);
}

// Prüft den Namen; liefert Fehlertext oder ''
function invCatNameError(name, exceptIdx) {
  if (!name) return typeof t === 'function' ? t('lg.catErrEmpty') : 'Bitte einen Namen eingeben.';
  invSyncCategories();
  const low = name.toLowerCase();
  const taken = INV_CATEGORIES.some(c => !c.custom && (c.id.toLowerCase() === low || c.label.toLowerCase() === low))
    || invCustomCategories().some((c, i) => i !== exceptIdx && c.id.toLowerCase() === name.toLowerCase());
  return taken ? (typeof t === 'function' ? t('lg.catErrExists') : 'Diese Kategorie gibt es schon.') : '';
}

function invCatAdd() {
  invEnsureState();
  const name = String((document.getElementById('invCatNewName') || {}).value || '').trim().slice(0, 30);
  const color = (document.getElementById('invCatNewColor') || {}).value || '#94a3b8';
  const err = invCatNameError(name, -1);
  if (err) return invOpenCategoryModal(err);
  state.settings.invCategories = [...invCustomCategories(), { id: name, color }];
  saveState();
  invOpenCategoryModal();
}

function invCatUpdate(i, field, value) {
  invEnsureState();
  const list = invCustomCategories().map(c => ({ ...c }));
  const c = list[i];
  if (!c) return;
  if (field === 'color') {
    c.color = value;
  } else {
    const name = String(value || '').trim().slice(0, 30);
    const err = invCatNameError(name, i);
    if (err) return invOpenCategoryModal(err);
    if (name !== c.id) {
      const old = c.id;
      Object.values(state.inventory).forEach(it => { if (it.category === old) { it.category = name; it.lastUpdated = new Date().toISOString(); } });
      c.id = name;
    }
  }
  state.settings.invCategories = list;
  saveState();
  invOpenCategoryModal();
}

function invCatBuiltin(id, field, value) {
  invEnsureState();
  invSyncCategories();
  const base = INV_BUILTIN_CATEGORIES.find(b => b.id === id);
  if (!base) return;
  const ov = { ...invCategoryOverrides() };
  const cur = { ...(ov[id] || {}) };
  if (field === 'reset') {
    delete ov[id];
  } else if (field === 'color') {
    cur.color = value; ov[id] = cur;
  } else {
    const name = String(value || '').trim().slice(0, 30);
    if (name && name !== id) {
      const low = name.toLowerCase();
      const clash = INV_CATEGORIES.some(c => c.id !== id && (c.label.toLowerCase() === low || (!c.custom && c.id.toLowerCase() === low)));
      if (clash) return invOpenCategoryModal(typeof t === 'function' ? t('lg.catErrExists') : 'Diese Kategorie gibt es schon.');
    }
    if (!name || name === id) delete cur.label; else cur.label = name;
    ov[id] = cur;
  }
  if (ov[id] && !ov[id].label && !ov[id].color) delete ov[id];
  state.settings.invCategoryOverrides = ov;
  saveState();
  invOpenCategoryModal();
}

async function invCatDelete(i) {
  invEnsureState();
  const list = invCustomCategories();
  const c = list[i];
  if (!c) return;
  const n = Object.values(state.inventory).filter(it => it.category === c.id).length;
  if (n && !(await showConfirmDialogAsync({ title: 'Kategorie löschen?', confirmLabel: 'Löschen', message: typeof t === 'function' ? t('lg.catDelConfirm', { id: c.id, n }) : `„${c.id}“ wird von ${n} Artikel(n) verwendet. Diese fallen auf die automatische Zuordnung zurück. Löschen?` }))) return;
  Object.values(state.inventory).forEach(it => { if (it.category === c.id) { delete it.category; it.lastUpdated = new Date().toISOString(); } });
  state.settings.invCategories = list.filter((_, k) => k !== i);
  saveState();
  invOpenCategoryModal();
}

function invSetCategory(key, value) {
  const it = state.inventory[key];
  if (!it) return;
  invSyncCategories();
  if (value && INV_CATEGORIES.some(c => c.id === value)) it.category = value; else delete it.category;
  invApplyAutoPieceTracking(it);
  it.lastUpdated = new Date().toISOString();
  saveState();
  render();
}

// Artikelstamm explizit sichern (übernimmt ggf. noch fokussierte Eingabe und bestätigt per Toast)
function invSaveItemMaster(key) {
  const act = document.activeElement;
  if (act && typeof act.blur === 'function' && act.tagName && /^(INPUT|SELECT|TEXTAREA)$/.test(act.tagName)) {
    act.blur();
  }
  const it = state.inventory && state.inventory[key];
  if (it) it.lastUpdated = new Date().toISOString();
  saveState();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('lg.masterSaved') : 'Artikelstamm gesichert');
  render();
}

// Gruppiert Bestände (> 0) nach Kategorie, absteigend nach gewählter Kennzahl
function invCategoryGroups() {
  invEnsureState();
  const byValue = invOverviewMetric === 'value';
  const map = {};
  Object.values(state.inventory).forEach(it => {
    const qty = Number(it.currentGrams) || 0;
    if (qty <= 0) return;
    const cat = invItemCategory(it);
    const g = map[cat] || (map[cat] = { id: cat, total: 0, qty: 0, value: 0, items: [] });
    const v = Number(it.totalValue) || 0;
    g.qty += qty; g.value += v;
    g.total += byValue ? v : qty;
    g.items.push(it);
  });
  const groups = Object.values(map).filter(g => g.total > 0);
  groups.forEach(g => g.items.sort((a, b) => (byValue ? (b.totalValue || 0) - (a.totalValue || 0) : b.currentGrams - a.currentGrams)));
  return groups.sort((a, b) => b.total - a.total);
}

function invRenderOverview() {
  const byValue = invOverviewMetric === 'value';
  const groups = invCategoryGroups();
  const grand = groups.reduce((s, g) => s + g.total, 0);
  const nItems = groups.reduce((s, g) => s + g.items.length, 0);
  if (!invOverviewOpen) {
    const bar = groups.length && grand > 0
      ? `<div class="mt-2 flex h-1.5 rounded-full overflow-hidden bg-zinc-800 gap-px">${groups.map(g => {
          const c = invCategoryById(g.id);
          const pct = Math.max(1.5, (g.total / grand) * 100);
          return `<span style="width:${pct.toFixed(2)}%;background:${c.color}" title="${invEsc(c.label)}"></span>`;
        }).join('')}</div>`
      : '';
    return `
      <div class="rounded-2xl bg-card border border-border px-3.5 py-2.5">
        <button type="button" onclick="invOverviewOpen=true; render()" aria-expanded="false"
          class="w-full flex items-center justify-between gap-2 text-left">
          <span class="flex items-center gap-2 min-w-0">
            <span class="text-xs font-semibold text-white">${typeof t === 'function' ? t('lg.ovTitle') : 'Bestand nach Kategorie'}</span>
            <span class="text-[11px] text-zinc-400 truncate">${groups.length ? (typeof t === 'function' ? t('lg.ovSummary', { cats: groups.length, items: nItems }) : `${groups.length} Kategorien · ${nItems} Artikel`) : (typeof t === 'function' ? t('lg.ovEmpty') : 'noch leer')}</span>
          </span>
          <span class="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 shrink-0">${typeof t === 'function' ? t('lg.ovDetails') : 'Details'} ${uiIcon('chevron', 'w-3.5 h-3.5')}</span>
        </button>
        ${bar}
      </div>`;
  }
  const metricBtn = (id, label) => `<button type="button" onclick="invOverviewMetric='${id}'; render()" class="px-2.5 py-1 rounded-lg text-[10px] font-semibold transition ${invOverviewMetric === id ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-white'}">${label}</button>`;
  const head = `
    <div class="flex items-center justify-between gap-2">
      <button type="button" onclick="invOverviewOpen=false; render()" aria-expanded="true"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-cyan-300 transition">
        <span>${typeof t === 'function' ? t('lg.ovTitle') : 'Bestand nach Kategorie'}</span>
        <span class="rotate-90 text-zinc-400">${uiIcon('chevron', 'w-3.5 h-3.5')}</span>
      </button>
      <div class="flex items-center gap-1.5">
        <button type="button" onclick="invOpenCategoryModal()" class="px-2.5 py-1 rounded-lg bg-zinc-900 border border-border text-[10px] font-semibold text-zinc-400 hover:text-white transition">${typeof t === 'function' ? t('lg.ovBtnCats') : 'Kategorien'}</button>
        <div class="flex gap-0.5 bg-zinc-900 border border-border rounded-xl p-0.5">${metricBtn('value', typeof t === 'function' ? t('lg.ovMetricVal') : 'Wert')}${metricBtn('qty', typeof t === 'function' ? t('lg.ovMetricQty') : 'Menge')}</div>
      </div>
    </div>`;
  if (!groups.length) {
    return `<div class="rounded-2xl bg-card border border-border p-3 space-y-2">${head}<p class="text-[11px] text-zinc-500 text-center py-3">${byValue && Object.values(state.inventory).some(it => it.currentGrams > 0) ? (typeof t === 'function' ? t('lg.ovNoValued') : 'Keine bewerteten Artikel – wechsle auf „Menge“.') : (typeof t === 'function' ? t('lg.ovNoStock') : 'Noch keine Bestände vorhanden.')}</p></div>`;
  }
  const fmt = v => byValue ? invEur(v) : invFmtGrams(v, 'g');
  let off = 0;
  const arcs = groups.map(g => {
    const pct = (g.total / grand) * 100;
    const c = invCategoryById(g.id);
    const el = `<circle cx="21" cy="21" r="15.9155" fill="none" stroke="${c.color}" stroke-width="5" stroke-dasharray="${pct.toFixed(2)} ${(100 - pct).toFixed(2)}" stroke-dashoffset="${(25 - off).toFixed(2)}"/>`;
    off += pct;
    return el;
  }).join('');
  const donut = `
    <div class="relative w-28 h-28 shrink-0">
      <svg viewBox="0 0 42 42" class="w-28 h-28 -rotate-90" role="img" aria-label="Bestand nach Kategorie"><circle cx="21" cy="21" r="15.9155" fill="none" stroke="currentColor" stroke-width="5" class="text-zinc-800"/>${arcs}</svg>
      <div class="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        <span class="text-[11px] font-bold text-white leading-tight">${fmt(grand)}</span>
        <span class="text-[9px] text-zinc-500">${nItems} Artikel</span>
      </div>
    </div>`;
  const legend = groups.slice(0, 5).map(g => {
    const c = invCategoryById(g.id);
    return `<div class="flex items-center justify-between gap-2 text-[11px]"><span class="inline-flex items-center gap-1.5 text-zinc-300 min-w-0"><span class="w-2 h-2 rounded-full shrink-0" style="background:${c.color}"></span><span class="truncate">${invEsc(c.label)}</span></span><b class="text-white shrink-0">${Math.round((g.total / grand) * 100)} %</b></div>`;
  }).join('') + (groups.length > 5 ? `<div class="text-[10px] text-zinc-600">+ ${groups.length - 5} weitere</div>` : '');
  const max = groups[0].total || 1;
  const rows = groups.map(g => {
    const c = invCategoryById(g.id);
    const open = invOverviewCat === g.id;
    const w = Math.max(3, (g.total / max) * 100);
    const chips = open ? `
      <div class="px-3 pb-2.5 flex flex-wrap gap-1.5">${g.items.map(it => `
        <button type="button" onclick="invOpenItem('${invEsc(it.foodId)}')" class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-900 border border-border text-[10px] text-zinc-300 hover:text-white transition">
          <span class="truncate max-w-[9rem]">${invEsc(it.name)}</span><span class="text-zinc-500">${invFmtStock(it)}</span>
        </button>`).join('')}</div>` : '';
    return `
      <div class="rounded-2xl bg-card border border-border overflow-hidden">
        <button type="button" onclick="invOverviewCat = invOverviewCat === '${invEsc(g.id)}' ? '' : '${invEsc(g.id)}'; render()" class="w-full px-3 py-2.5 text-left" aria-expanded="${open}">
          <span class="flex items-center gap-2">
            <span class="w-7 h-7 shrink-0 rounded-lg flex items-center justify-center" style="background:${c.color}22;color:${c.color}">${uiIcon(c.icon, 'w-4 h-4')}</span>
            <span class="min-w-0 flex-1">
              <span class="flex items-baseline justify-between gap-2"><span class="text-xs font-medium text-white truncate">${invEsc(c.label)}</span><span class="text-[11px] font-bold text-white shrink-0">${fmt(g.total)}</span></span>
              <span class="block text-[10px] text-zinc-500">${g.items.length} Artikel · ${byValue ? invFmtGrams(g.qty, 'g') : invEur(g.value)}</span>
            </span>
          </span>
          <span class="block mt-1.5 h-1.5 rounded-full bg-zinc-800 overflow-hidden"><span class="block h-full rounded-full" style="width:${w.toFixed(1)}%;background:${c.color}"></span></span>
        </button>${chips}
      </div>`;
  }).join('');
  return `
    <div class="space-y-2.5">
      <div class="rounded-2xl bg-card border border-border p-3 space-y-3">
        ${head}
        <div class="flex items-center gap-4">${donut}<div class="flex-1 min-w-0 space-y-1">${legend}</div></div>
      </div>
      <div class="space-y-1.5">${rows}</div>
    </div>`;
}

function invItemAvatar(it, cls) {
  const img = /^https:\/\/images\.openfoodfacts\.org\//.test(String(it.img || '')) ? it.img : '';
  return `<span class="relative ${cls} shrink-0 rounded-2xl bg-zinc-900 border border-border flex items-center justify-center text-zinc-400 overflow-hidden">
    ${invItemIcon(it.name, 'w-6 h-6')}
    ${img ? `<img src="${invEsc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" class="absolute inset-0 w-full h-full object-contain bg-white p-0.5" />` : ''}
  </span>`;
}

function invOpenMonthPurchases() {
  invEnsureState();
  const month = invMonthKey(getTodayStr());
  const hasMonth = state.purchases.some(p => !invIsEatOutPurchase(p) && invMonthKey(p.date) === month);
  invArchiveQ = '';
  invArchiveOpenId = '';
  invArchiveMonth = hasMonth ? month : '';
  invSetTab('archive');
  setTimeout(() => {
    const el = document.getElementById('invArchiveList');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, 40);
}

function invDepositStats() {
  const month = invMonthKey(getTodayStr());
  let total = 0, monthOut = 0, monthIn = 0, count = 0;
  (state.purchases || []).forEach(p => {
    let val = 0, hit = false;
    if (Array.isArray(p.splits) && p.splits.some(s => s.accountTag === 'DEPOSIT')) {
      p.splits.forEach(s => { if (s.accountTag === 'DEPOSIT') { val += Number(s.grossAmount) || 0; hit = true; } });
    } else {
      (p.items || []).forEach(it => { if (it.accountTag === 'DEPOSIT') { val += Number(it.totalPrice) || 0; hit = true; } });
    }
    if (!hit) return;
    count++;
    val = invRound(val, 2);
    total += val;
    if (invMonthKey(p.date) === month) {
      if (val > 0) monthOut += val;
      else if (val < 0) monthIn += Math.abs(val);
    }
  });
  const offset = invRound(Number(state.settings && state.settings.depositOffset) || 0, 2);
  return {
    total: invRound(total, 2),
    offset,
    balance: invRound(total + offset, 2),
    monthOut: invRound(monthOut, 2),
    monthIn: invRound(monthIn, 2),
    count
  };
}

function invOpenDepositOffsetModal() {
  const st = invDepositStats();
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">Pfand-Bestand (1320)</h3>
          <p class="text-[11px] text-zinc-400">Aktueller Leergut-Bestand zu Hause in Euro. Die Differenz zu den erfassten Bons (${invEur(st.total)}) wird als Anfangsbestand/Korrektur gespeichert.</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <label class="block text-xs text-zinc-300">Tatsächlicher Pfand-Bestand (€)
        <input id="invDepositTargetInp" type="text" inputmode="decimal" value="${st.balance.toFixed(2).replace('.', ',')}"
          class="mt-1 w-full px-3 py-2 rounded-xl bg-zinc-950 border border-border text-sm text-white focus:outline-none focus:border-cyan-400" />
      </label>
      <div class="flex gap-2">
        <button type="button" onclick="closeModal()" class="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200">Abbrechen</button>
        <button type="button" onclick="invSaveDepositOffset()" class="flex-1 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-xs font-semibold text-zinc-950">Speichern</button>
      </div>
    </div>`);
}

function invSaveDepositOffset() {
  const el = document.getElementById('invDepositTargetInp');
  const target = invRound(invNum(el ? el.value : 0, 0), 2);
  const st = invDepositStats();
  const off = invRound(target - st.total, 2);
  state.settings = state.settings || {};
  if (Math.abs(off) >= 0.005) state.settings.depositOffset = off;
  else delete state.settings.depositOffset;
  saveState();
  closeModal();
  render();
  if (typeof showToast === 'function') showToast(`✓ Pfand-Bestand auf ${invEur(target)} gesetzt`);
}

function invDepositCardHtml() {
  const st = invDepositStats();
  const waste = invWasteMonthValue();
  const empty = !st.count && Math.abs(st.offset) < 0.005;
  const sub = empty
    ? 'Anfangsbestand setzen'
    : ([
        st.monthOut > 0 ? `+${invEur(st.monthOut)}` : '',
        st.monthIn > 0 ? `−${invEur(st.monthIn)}` : ''
      ].filter(Boolean).join(' / ') || `${st.count} Bon${st.count === 1 ? '' : 's'}`);
  return `
    <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-card border border-cyan-500/25 px-3 py-2">
      <div class="flex items-center gap-2 min-w-0 flex-wrap">
        <span class="text-[10px] uppercase tracking-wide text-cyan-300 font-semibold">Pfand 1320</span>
        <span class="text-sm font-bold text-white">${invEur(st.balance)}</span>
        <span class="text-[11px] text-zinc-400 truncate">${sub}</span>
        ${waste > 0 ? `<button type="button" onclick="invSetTab('waste')" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-[11px] font-medium text-rose-300 hover:bg-rose-500/20 transition">Verderb −${invEur(waste)}</button>` : ''}
      </div>
      <button type="button" onclick="invOpenDepositOffsetModal()" class="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-semibold text-zinc-300 hover:text-white shrink-0 transition">${empty ? 'Setzen' : 'Anpassen'}</button>
    </div>`;
}

function invTabKpiHtml() {
  const k = invComputeKpis();
  const kpi = (label, val, sub = '', onclick = '') => onclick
    ? `<button type="button" onclick="${onclick}" class="text-left w-full rounded-2xl bg-card hover:bg-cardHover border border-border px-3 py-2.5 min-w-0 transition cursor-pointer">
        <div class="text-[10px] uppercase tracking-wide text-zinc-400 font-medium truncate">${label}</div>
        <div class="text-base font-bold text-white truncate mt-0.5">${val}</div>
        ${sub ? `<div class="text-[11px] text-zinc-400 truncate">${sub}</div>` : ''}
      </button>`
    : `<div class="rounded-2xl bg-card border border-border px-3 py-2.5 min-w-0">
        <div class="text-[10px] uppercase tracking-wide text-zinc-400 font-medium truncate">${label}</div>
        <div class="text-base font-bold text-white truncate mt-0.5">${val}</div>
        ${sub ? `<div class="text-[11px] text-zinc-400 truncate">${sub}</div>` : ''}
      </div>`;
  return `
    <div class="space-y-2">
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        ${kpi('Lagerwert', invEur(k.stockValue))}
        ${kpi('Einkäufe (Monat)', invEur(k.spent), '', 'invOpenMonthPurchases()')}
        ${kpi('Verbrauch (Monat)', invEur(k.consumed), k.consumedDirect > 0 ? `Küche ${invEur(k.consumedStock)} · Unt. ${invEur(k.consumedDirect)}` : '')}
        ${kpi('Ø Kosten / Tag', invEur(k.perDay), k.per1000kcal > 0 ? `${invEur(k.per1000kcal)} / 1000 kcal` : '')}
      </div>
      ${invDepositCardHtml()}
    </div>`;
}

function invSetTab(tab) {
  invActionMenuOpen = false;
  const apply = () => {
    if (typeof currentTab !== 'undefined') currentTab = 'inventory';
    if (tab === 'archive') {
      invTab = 'docs';
      if (typeof invDocFilter !== 'undefined') invDocFilter = 'purchases';
    } else if (tab === 'waste') {
      invTab = 'docs';
      if (typeof invDocFilter !== 'undefined') invDocFilter = 'waste';
    } else if (tab === 'materials') {
      invTab = 'stock';
    } else {
      invTab = tab;
    }
    invViewKey = null;
    invItemHistPushed = false;
  };
  if (typeof commitNavTransition === 'function') {
    commitNavTransition(apply);
  } else {
    apply();
    if (typeof persistActiveViewState === 'function') persistActiveViewState('none');
  }
  render();
}

function invRenderWasteList() {
  invEnsureState();
  const list = [...state.invWaste].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  if (!list.length) return `<p class="text-xs text-zinc-500 text-center py-4">${typeof t === 'function' ? t('lg.wasteEmpty') : 'Noch kein Verderb gebucht. Verdorbene Lebensmittel buchst du auf der Artikelseite aus.'}</p>`;
  const active = list.filter(w => w && !w.isReversed);
  const total = active.reduce((s, w) => s + (Number(w.value) || 0), 0);
  const co2Purchase = active.reduce((s, w) => s + (Number(w.co2PurchaseKg) || 0), 0);
  const co2Disposal = active.reduce((s, w) => s + (Number(w.co2DisposalKg) || 0), 0);
  const co2Total = co2Purchase + co2Disposal;
  return `
    <div class="space-y-2">
      <div class="text-xs text-zinc-400">${typeof t === 'function' ? t('lg.wasteTotal') : 'Gesamtverlust (4900):'} <b class="text-rose-300">${invEur(total)}</b> · ${typeof t === 'function' ? t('lg.wasteMonth') : 'Monat:'} <b class="text-rose-300">${invEur(invWasteMonthValue())}</b></div>
      ${co2Total > 0 ? `<div class="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-[11px] text-rose-200">${typeof t === 'function' ? t('lg.wasteCo2Line', { tot: co2Total.toFixed(2), pur: co2Purchase.toFixed(2), disp: co2Disposal.toFixed(2) }) : `Vermeidbare CO₂e-Verluste: <b>${co2Total.toFixed(2)} kg</b> (Einkauf ${co2Purchase.toFixed(2)} kg + Entsorgung Scope 3.5 ${co2Disposal.toFixed(2)} kg)`}</div>` : ''}
      ${list.map(w => {
        const [y, m, d] = String(w.date).split('-');
        const co2Sum = (Number(w.co2PurchaseKg) || 0) + (Number(w.co2DisposalKg) || 0);
        const rev = !!w.isReversed;
        return `
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-3.5 flex items-center justify-between gap-3 ${rev ? 'opacity-55' : ''}">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 min-w-0 flex-wrap">
              <span class="text-sm font-semibold text-white truncate">${invEsc(w.name)}</span>
              ${w.movementCode ? `<span class="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 text-[9px] shrink-0">${invEsc(w.movementCode)}</span>` : ''}
              ${rev ? `<span class="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 text-[9px] shrink-0">${typeof t === 'function' ? t('lg.reversedBadge') : 'Storniert'}</span>` : ''}
            </div>
            <div class="text-xs text-zinc-400 mt-0.5">${d}.${m}.${y} · ${invFmtGrams(w.grams, w.unit)} · ${invEsc(w.reason || '')}${w.note ? ' · ' + invEsc(w.note) : ''}${co2Sum > 0 ? ` · ${co2Sum.toFixed(2)} kg CO₂e` : ''}</div>
          </div>
          <div class="text-right shrink-0 space-y-1">
            <div class="text-sm font-bold ${rev ? 'text-zinc-500 line-through' : 'text-rose-300'}">−${invEur(w.value)}</div>
            ${!rev && typeof invReverseWasteAsk === 'function' && w.id ? `<button type="button" onclick="invReverseWasteAsk('${invEsc(w.id)}')" class="text-[10px] text-rose-300 hover:text-rose-200 underline">${typeof t === 'function' ? t('lg.btnReverse') : '↺ Storno'}</button>` : ''}
          </div>
        </div>`;
      }).join('')}
    </div>`;
}

let invQuickQuery = '';

function invQuickMatches(query) {
  invEnsureState();
  const q = invNormalizeText(query);
  if (!q) return [];
  const toks = q.split(' ').filter(Boolean);
  const matByKey = {};
  if (Array.isArray(state.materials)) {
    state.materials.forEach(m => {
      if (!m || m.materialType !== 'RAW') return;
      if (m.invKey) matByKey[m.invKey] = m;
      if (m.key && !matByKey[m.key]) matByKey[m.key] = m;
    });
  }
  const scored = [];
  Object.values(state.inventory || {}).forEach(it => {
    if (typeof invIsActiveItem === 'function' && !invIsActiveItem(it)) return;
    const cat = invCategoryById(invItemCategory(it));
    const m = matByKey[it.foodId];
    const hay = invNormalizeText([
      it.name,
      cat.label,
      it.foodId,
      m && m.barcode,
      m && Array.isArray(m.aliases) ? m.aliases.join(' ') : ''
    ].filter(Boolean).join(' '));
    if (!toks.every(t => hay.includes(t))) return;
    const normName = invNormalizeText(it.name);
    const tier = normName.startsWith(q) ? 0 : (normName.includes(q) ? 1 : 2);
    const inStock = Number(it.currentGrams) > 0 ? 0 : 1;
    scored.push({ it, cat, tier, inStock });
  });
  scored.sort((a, b) => a.tier - b.tier || a.inStock - b.inStock || String(a.it.name).localeCompare(String(b.it.name), 'de'));
  return scored;
}

function invQuickResultsHtml() {
  const raw = String(invQuickQuery || '').trim();
  if (!raw) return '';
  const matches = invQuickMatches(raw);
  if (!matches.length) {
    return `
      <div class="rounded-2xl bg-card border border-border px-3.5 py-3 text-xs text-zinc-400 flex items-center justify-between gap-2">
        <span>${typeof t === 'function' ? t('lg.quickNotFound', { q: invEsc(raw) }) : `Kein Artikel für „${invEsc(raw)}“ gefunden.`}</span>
        <button type="button" onclick="invQuickClear()" class="text-zinc-300 hover:text-white underline shrink-0">${typeof t === 'function' ? t('lg.btnReset') : 'Zurücksetzen'}</button>
      </div>`;
  }
  const shown = matches.slice(0, 8);
  const rows = shown.map(({ it, cat }) => {
    const key = invEsc(it.foodId);
    const noStock = !(Number(it.currentGrams) > 0);
    const min = Number(it.minThresholdGrams) || 0;
    const low = !noStock && min > 0 && it.currentGrams <= min;
    const u = it.unit === 'ml' ? 'ml' : 'g';
    const kgUnit = u === 'ml' ? 'l' : 'kg';
    const avg100 = Number(it.avgPricePer100g) || 0;
    const stockTxt = noStock ? (typeof t === 'function' ? t('lg.empty') : 'Leer') : invFmtStock(it);
    const stockCls = noStock ? 'text-zinc-500' : (low ? 'text-cyan-300' : 'text-cyan-300');
    return `
      <button type="button" onclick="invQuickJump('${key}')"
        class="w-full flex items-center gap-3 rounded-2xl bg-card hover:bg-cardHover border ${low ? 'border-cyan-500/35' : 'border-border'} px-3.5 py-2.5 text-left transition">
        <span class="w-9 h-9 shrink-0 rounded-xl bg-zinc-900 border border-border flex items-center justify-center ${low ? 'text-cyan-400' : 'text-zinc-300'}">${invItemIcon(it.name, 'w-4 h-4')}</span>
        <span class="min-w-0 flex-1">
          <span class="block text-sm font-semibold text-white break-words leading-snug">${invEsc(it.name)}</span>
          ${avg100 > 0 ? `<span class="block text-[11px] text-zinc-400">Ø ${invEur(avg100 * 10)}/${kgUnit}</span>` : ''}
        </span>
        <span class="shrink-0 flex flex-col items-end gap-0.5 text-right">
          <span class="text-xs font-semibold ${stockCls}">${stockTxt}</span>
          <span class="px-1.5 py-0.5 rounded-md bg-zinc-900 border border-border text-[10px] text-zinc-400">${invEsc(cat.label)}</span>
        </span>
        <span class="text-zinc-500 shrink-0">${uiIcon('chevron', 'w-4 h-4')}</span>
      </button>`;
  }).join('');
  const more = matches.length > shown.length
    ? `<button type="button" onclick="invQuickFilterStock()" class="w-full py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-semibold text-cyan-300 transition">${typeof t === 'function' ? t('lg.quickShowAll', { n: matches.length }) : `Alle ${matches.length} Treffer im Bestand anzeigen`}</button>`
    : '';
  return `${rows}${more}`;
}

function invQuickSearchInput(val) {
  invQuickQuery = String(val || '');
  const box = document.getElementById('invQuickResults');
  if (box) box.innerHTML = invQuickResultsHtml();
  const btn = document.getElementById('invQuickClearBtn');
  if (btn) btn.classList.toggle('hidden', !invQuickQuery.trim());
}

function invQuickClear() {
  invQuickQuery = '';
  const inp = document.getElementById('invQuickSearchInput');
  if (inp) { inp.value = ''; inp.focus(); }
  const box = document.getElementById('invQuickResults');
  if (box) box.innerHTML = '';
  const btn = document.getElementById('invQuickClearBtn');
  if (btn) btn.classList.add('hidden');
}

function invQuickJump(key) {
  invQuickQuery = '';
  invOpenItem(key);
}

function invQuickJumpFirst() {
  const matches = invQuickMatches(invQuickQuery);
  if (matches.length) invQuickJump(matches[0].it.foodId);
}

function invQuickFilterStock() {
  if (typeof matDirQ !== 'undefined') matDirQ = invQuickQuery.trim();
  invStockFilter = invQuickQuery.trim();
  invQuickQuery = '';
  invTab = 'stock';
  if (typeof persistActiveViewState === 'function') persistActiveViewState('none');
  render();
  setTimeout(() => {
    const el = document.getElementById('matDirList') || document.getElementById('invStockList');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 30);
}

let invTabBackStack = [];

function invCloseTabJump() {
  if (typeof goBack === 'function') {
    goBack();
    return;
  }
  const ret = invTabBackStack.pop() || null;
  if (!ret) return;
  if (typeof restoreAppViewSnapshot === 'function') restoreAppViewSnapshot(ret);
  if (typeof persistActiveViewState === 'function') persistActiveViewState('replace');
  render();
  if (typeof restoreAppScrollY === 'function') restoreAppScrollY(ret);
}

let invActionMenuOpen = false;
let invActionMenuBound = false;

function invEnsureActionMenuListeners() {
  if (invActionMenuBound || typeof document === 'undefined') return;
  invActionMenuBound = true;
  document.addEventListener('click', (e) => {
    if (!invActionMenuOpen) return;
    const wrap = document.getElementById('invActionMenuWrap');
    if (wrap && !wrap.contains(e.target)) invCloseActionMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (invActionMenuOpen && e.key === 'Escape') invCloseActionMenu();
  });
}

function invToggleActionMenu(e) {
  if (e && e.stopPropagation) e.stopPropagation();
  invActionMenuOpen = !invActionMenuOpen;
  const menu = document.getElementById('invActionMenu');
  const btn = document.getElementById('invActionMenuBtn');
  if (menu) menu.classList.toggle('hidden', !invActionMenuOpen);
  if (btn) btn.setAttribute('aria-expanded', invActionMenuOpen ? 'true' : 'false');
}

function invCloseActionMenu() {
  if (!invActionMenuOpen) return;
  invActionMenuOpen = false;
  const menu = document.getElementById('invActionMenu');
  const btn = document.getElementById('invActionMenuBtn');
  if (menu) menu.classList.add('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function renderInventoryTab() {
  if (!invEnabled()) return `<p class="text-sm text-zinc-500 text-center py-8">${typeof t === 'function' ? t('lg.invDisabled') : 'Die Warenwirtschaft ist deaktiviert (Profil → Module &amp; Ansicht).'}</p>`;
  invEnsureState();
  invEnsureActionMenuListeners();
  if (invViewKey && state.inventory[invViewKey]) return invRenderItemPage();
  invViewKey = null;
  invActionMenuOpen = false;
  const hasReceipts = typeof isModuleEnabled !== 'function' || isModuleEnabled('receipts');
  const hasReporting = typeof isModuleEnabled !== 'function' || isModuleEnabled('reporting');
  if (invTab === 'archive') {
    invTab = 'docs';
    if (hasReceipts && typeof invDocFilter !== 'undefined') invDocFilter = 'purchases';
  } else if (invTab === 'waste') {
    invTab = 'docs';
    if (typeof invDocFilter !== 'undefined') invDocFilter = 'waste';
  } else if (invTab === 'materials') {
    invTab = 'stock';
  }
  if (invTab === 'assets' || (invTab === 'stats' && !hasReporting)) invTab = 'stock';
  const k = invComputeKpis();
  const tabBtn = (id, label) => `
    <button type="button" onclick="invSetTab('${id}')"
      class="flex-1 whitespace-nowrap px-3 py-2 rounded-xl text-sm font-semibold transition ${invTab === id ? 'bg-cyan-500 text-zinc-950 shadow-sm' : 'text-zinc-400 hover:text-white'}">${label}</button>`;
  let body;
  const maintStats = typeof invMaintStats === 'function' ? invMaintStats() : { totalOpen: 0 };
  if (invTab === 'stats') body = invRenderReport();
  else if (invTab === 'docs') body = invRenderDocs();
  else if (invTab === 'maintenance') body = invRenderMaintenance();
  else if (invTab === 'assets' && typeof saRenderAssetsTab === 'function') body = saRenderAssetsTab();
  else body = typeof matRenderDirectory === 'function' ? matRenderDirectory() : invRenderStock();
  // Im Tab scrollt die ganze Seite – keine verschachtelten Scrollbereiche wie im früheren Modal
  body = body.replace(/max-h-\[\d+vh\] overflow-y-auto( pr-0\.5)?/g, '');
  const actionBtns = [
    ...(hasReceipts ? [['openReceiptScanModal()', 'receipt', typeof t === 'function' ? t('lg.actScanReceipt') : 'Bon scannen']] : []),
    ["openBarcodeModal('stock')", 'barcode', 'Barcode'],
    ['invOpenStockAddForm()', 'plus', typeof t === 'function' ? t('lg.actStockIn') : '+ Zugang'],
    ['invOpenStockOutForm()', 'minus', typeof t === 'function' ? t('lg.actStockOut') : '− Abgang'],
    ...(typeof phOpenAddModal === 'function' ? [["phOpenAddModal({ type: 'medication' })", 'pill', typeof t === 'function' ? t('lg.actAddMed') : '+ Medikament']] : [])
  ];
  return `
    <div class="space-y-2.5">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-2 min-w-0">
          ${(typeof appNavStack !== 'undefined' && appNavStack.length > 1) || invTabBackStack.length ? `<button type="button" onclick="invCloseTabJump()" aria-label="${typeof t === 'function' ? t('lg.back') : 'Zurück'}" class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-medium text-zinc-200 max-w-[120px] truncate shrink-0">← ${invEsc(typeof getPreviousNavLabel === 'function' ? getPreviousNavLabel(typeof t === 'function' ? t('lg.back') : 'Zurück') : ((invTabBackStack[invTabBackStack.length - 1] && invTabBackStack[invTabBackStack.length - 1].label) || (typeof t === 'function' ? t('lg.back') : 'Zurück')))}</button>` : ''}
          <h2 class="text-xl font-bold text-white inline-flex items-center gap-2 shrink-0">${uiIcon('box', 'w-5 h-5 text-cyan-400')}${typeof t === 'function' ? t('lg.title') : 'Lager'}</h2>
        </div>
        <div class="flex items-center gap-2 ml-auto min-w-0">
          <div class="text-xs text-zinc-400 text-right leading-tight min-w-0 truncate">
            <span class="font-semibold text-white">${invEur(k.stockValue)}</span>
            <span class="whitespace-nowrap">${typeof t === 'function' ? t('lg.perDayShort', { val: invEur(k.perDay) }) : `· Ø ${invEur(k.perDay)}/Tag`}</span>
          </div>
          <button type="button" onclick="invSetTab(invTab === 'maintenance' ? 'stock' : 'maintenance')" aria-label="${typeof t === 'function' ? t('lg.maintBtnAria') : 'Wartung &amp; Datenpflege öffnen'}" title="${typeof t === 'function' ? t('lg.maintBtnTitle') : 'Wartung &amp; Datenpflege'}" aria-pressed="${invTab === 'maintenance' ? 'true' : 'false'}"
            class="relative shrink-0 h-9 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition ${invTab === 'maintenance' ? 'bg-cyan-500 border-cyan-400 text-zinc-950 shadow-sm' : 'bg-card hover:bg-cardHover border-border text-zinc-200 hover:text-white'}">
            ${uiIcon('wrench', 'w-4 h-4')}
            <span class="hidden sm:inline">${typeof t === 'function' ? t('lg.tabMaint') : 'Wartung'}</span>
            ${maintStats.totalOpen > 0 ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none tabular-nums ${invTab === 'maintenance' ? 'bg-zinc-950/20 text-zinc-950' : 'bg-amber-500/20 text-amber-300 border border-amber-500/35'}">${maintStats.totalOpen > 99 ? '99+' : maintStats.totalOpen}</span>` : ''}
          </button>
          <div id="invActionMenuWrap" class="relative shrink-0">
            <button id="invActionMenuBtn" type="button" onclick="invToggleActionMenu(event)" aria-label="${typeof t === 'function' ? t('lg.actionsAria') : 'Lager-Aktionen'}" title="${typeof t === 'function' ? t('lg.actionsTitle') : 'Aktionen'}" aria-haspopup="menu" aria-expanded="false"
              class="w-9 h-9 rounded-xl bg-card hover:bg-cardHover border border-border text-zinc-200 hover:text-white inline-flex items-center justify-center transition">
              ${uiIcon('plus', 'w-4 h-4')}
            </button>
            <div id="invActionMenu" role="menu" class="hidden absolute right-0 top-full mt-1.5 w-48 max-w-[calc(100vw-2rem)] z-40 rounded-2xl bg-card border border-border shadow-xl p-1.5 space-y-0.5">
              ${actionBtns.map(([fn, ic, lb]) => `
              <button type="button" role="menuitem" onclick="invCloseActionMenu(); ${fn}" class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-zinc-100 hover:bg-cardHover transition">${uiIcon(ic, 'w-4 h-4 shrink-0 text-cyan-400')}<span class="truncate">${lb}</span></button>`).join('')}
            </div>
          </div>
        </div>
      </div>
      <div class="flex gap-1 bg-zinc-900 border border-border rounded-2xl p-1">
        ${tabBtn('stock', typeof t === 'function' ? t('lg.tabStock') : 'Artikel')}${tabBtn('docs', typeof t === 'function' ? t('lg.tabDocs') : 'Belege')}${hasReporting ? tabBtn('stats', typeof t === 'function' ? t('lg.tabReport') : 'Reporting') : ''}
      </div>
      <div id="invBody">${body}</div>
      <details class="group rounded-2xl bg-card border border-border overflow-hidden">
        <summary class="flex items-center justify-between gap-2 px-3.5 py-2.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden select-none text-xs font-semibold text-zinc-300 hover:text-white">
          <span>${typeof t === 'function' ? t('lg.kpiDepositToggle') : 'Kennzahlen &amp; Pfandkonto (Monat)'}</span>
          <span class="text-zinc-500 transition-transform group-open:rotate-90">${uiIcon('chevron', 'w-3.5 h-3.5')}</span>
        </summary>
        <div class="px-3 pb-3 pt-1 border-t border-border/60">${invTabKpiHtml()}</div>
      </details>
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
let invNutrEditKey = null;
let invNutrDraft = null;

const INV_MOVE_LABELS = {
  in_receipt: ['Bon-Zugang', 'text-cyan-400'],
  in_manual: ['Zugang ohne Bon', 'text-cyan-400'],
  adjust: ['Inventur', 'text-sky-300'],
  revalue: ['Neubewertung', 'text-sky-300'],
  out_waste: ['Verderb', 'text-rose-300'],
  out_shrink: ['Schwund', 'text-sky-300'],
  out_manual: ['Abgang (Verbrauch)', 'text-cyan-300'],
  out_consume: ['Verbrauch', 'text-cyan-300'],
  direct: ['Direktverzehr', 'text-sky-300']
};

let invItemBackStack = [];

function invOpenItemForMaterial(mat) {
  if (!mat) return;
  if (typeof invEnsureState === 'function') invEnsureState();
  let it = typeof matInvItem === 'function' ? matInvItem(mat) : null;
  if (!it) {
    const key = mat.invKey || (typeof matSlug === 'function' ? matSlug(mat.name) : String(mat.id));
    if (!state.inventory) state.inventory = {};
    if (!state.inventory[key]) {
      const unit = typeof invNormUnit === 'function' ? invNormUnit(mat.baseUnit) : (mat.baseUnit === 'ml' ? 'ml' : 'g');
      state.inventory[key] = {
        foodId: key,
        name: String(mat.name || 'Artikel'),
        unit,
        currentGrams: Number(mat.stockQuantity) > 0 ? Number(mat.stockQuantity) : 0,
        totalValue: 0,
        avgPricePer100g: 0,
        minThresholdGrams: 0,
        nonFood: !!mat.nonFood,
        ...(mat.unitLabel ? { unitLabel: mat.unitLabel } : {}),
        ...(Number(mat.unit_weight_g) > 0 ? { unit_weight_g: Number(mat.unit_weight_g) } : {}),
        ...(Number(mat.unit_volume_ml) > 0 ? { unit_volume_ml: Number(mat.unit_volume_ml) } : {}),
        lastUpdated: new Date().toISOString()
      };
    }
    if (!mat.invKey) { mat.invKey = key; mat.updatedAt = new Date().toISOString(); }
    if (typeof saveState === 'function') saveState();
    it = state.inventory[key];
  }
  if (it && it.foodId) invOpenItem(it.foodId);
}

// ---------- Quick-Bestandsbuchung (Zugang + / Abgang -) ----------
const INV_QUICK_QTY_KEY = 'ember_inv_quick_qty_v1';
let invQuickReason = {};

function invQuickLoadMap() {
  try {
    const raw = JSON.parse(localStorage.getItem(INV_QUICK_QTY_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch (_) { return {}; }
}

function invQuickSaveQty(key, qty) {
  try {
    const m = invQuickLoadMap();
    m[key] = qty;
    localStorage.setItem(INV_QUICK_QTY_KEY, JSON.stringify(m));
  } catch (_) {}
}

function invQuickDefaultQty(it, u) {
  const m = invQuickLoadMap();
  if (Number(m[it.foodId]) > 0) return Number(m[it.foodId]);
  if (Number(it.defaultServingSize) > 0) return Number(it.defaultServingSize);
  const isDisc = typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(u);
  if (isDisc) return 1;
  return u === 'ml' ? 250 : 100;
}

function invQuickStepSize(u, cur) {
  const isDisc = typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(u);
  if (isDisc) return 1;
  return cur <= 25 ? 5 : (u === 'ml' ? 50 : 25);
}

function invQuickStep(key, dir) {
  const it = state.inventory && state.inventory[key];
  const inp = document.getElementById('invQuickQtyInput');
  if (!it || !inp) return;
  const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g');
  const isDisc = typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(u);
  const cur = Math.max(0, parseFloat(String(inp.value || '').replace(',', '.')) || 0);
  const step = invQuickStepSize(u, cur);
  const next = Math.max(isDisc ? 1 : 1, Math.round((cur + dir * step) * 100) / 100);
  inp.value = String(next);
}

function invQuickSetReason(key, val) {
  invQuickReason[key] = val;
}

function invQuickReverseDoc(docId, key) {
  if (!docId || typeof invReverseDocument !== 'function') return;
  const res = invReverseDocument(docId, { label: 'Quick-Buchung rückgängig' });
  if (!res || !res.ok) {
    if (typeof showToast === 'function') showToast((res && res.errors && res.errors[0]) || 'Storno nicht möglich.');
    return;
  }
  if (typeof render === 'function') render();
  if (typeof showToast === 'function') showToast('↺ Buchung rückgängig gemacht');
}

function invQuickBook(key, dir) {
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  if (typeof postMaterialDocument !== 'function') {
    if (typeof showToast === 'function') showToast('Buchungs-Engine nicht geladen.');
    return;
  }
  if (typeof invEnabled === 'function' && !invEnabled()) {
    if (typeof showToast === 'function') showToast('Warenwirtschaft ist deaktiviert.');
    return;
  }
  const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g');
  const inp = document.getElementById('invQuickQtyInput');
  const qty = parseFloat(String((inp && inp.value) || '').replace(',', '.'));
  if (!(qty > 0) || !Number.isFinite(qty)) {
    if (typeof showToast === 'function') showToast('Bitte eine gültige Menge > 0 eingeben.');
    return;
  }
  const reasonSel = document.getElementById('invQuickReasonSelect');
  const chosen = (reasonSel && reasonSel.value) || invQuickReason[key] || (dir > 0 ? 'GR_PURCHASE' : 'GI_CONSUMPTION');
  const movementType = chosen === 'INV_ADJUSTMENT'
    ? 'INV_ADJUSTMENT'
    : (dir > 0 ? 'GR_PURCHASE' : 'GI_CONSUMPTION');
  const signedQty = dir > 0 ? qty : -qty;
  const curStock = Math.max(0, Number(it.currentGrams) || 0);
  if (dir < 0 && qty > curStock + 0.0005) {
    if (typeof showToast === 'function') {
      showToast(`Abgang verhindert: nur ${invFmtGrams(curStock, u)} auf Lager.`);
    }
    return;
  }
  const labels = {
    GR_PURCHASE: 'Quick-Zugang',
    GI_CONSUMPTION: 'Quick-Abgang',
    INV_ADJUSTMENT: dir > 0 ? 'Quick-Korrektur (+)' : 'Quick-Korrektur (−)'
  };
  const res = postMaterialDocument({
    movementType,
    postingDate: typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10),
    referenceId: 'quick_' + Date.now(),
    referenceLabel: `${labels[movementType] || 'Quick-Buchung'}: ${it.name}`,
    strictStock: true,
    save: true,
    items: [{
      foodId: it.foodId,
      foodName: it.name,
      unit: u,
      quantityGrams: signedQty
    }]
  });
  if (!res || !res.ok || !res.doc) {
    const errMsg = (res && res.errors && res.errors[0]) || 'Buchung fehlgeschlagen.';
    if (typeof showToast === 'function') showToast(errMsg);
    return;
  }
  invQuickSaveQty(key, qty);
  const newStockTxt = invFmtGrams(Number(it.currentGrams) || 0, u);
  const msg = `${dir > 0 ? '+' : '−'}${invFmtGrams(qty, u)} gebucht · Bestand: ${newStockTxt}`;
  if (typeof render === 'function') render();
  if (typeof showUndoToast === 'function') {
    showUndoToast(msg, 'Rückgängig', () => invQuickReverseDoc(res.doc.docId, key), 6500);
  } else if (typeof showToast === 'function') {
    showToast(msg);
  }
}

function invQuickBarHtml(it, u, key, jsKey) {
  const defQty = invQuickDefaultQty(it, u);
  const curReason = invQuickReason[it.foodId] || '';
  const stockTxt = typeof invFmtStock === 'function' ? invFmtStock(it) : invFmtGrams(it.currentGrams || 0, u);
  return `
    <section class="rounded-2xl bg-card border border-cyan-500/30 p-3.5 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <div class="text-xs font-semibold text-white">Schnellbuchung · Bestand: <span class="text-cyan-300">${stockTxt}</span></div>
        <button type="button" onclick="openBarcodeModal('material_jump')" class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-semibold text-cyan-300 inline-flex items-center gap-1 shrink-0 transition">
          ${uiIcon('barcode', 'w-3.5 h-3.5')}<span>Nächster Scan</span>
        </button>
      </div>
      <div class="flex items-center gap-1.5">
        <button type="button" onclick="invQuickStep('${jsKey}', -1)" aria-label="Menge verringern" class="w-10 h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-sm font-bold text-zinc-200 shrink-0 transition">−</button>
        <div class="flex-1 flex items-center gap-1 bg-zinc-950 border border-border focus-within:border-cyan-500 rounded-xl px-3 h-10 min-w-0">
          <input id="invQuickQtyInput" type="number" inputmode="decimal" min="0.01" step="any" value="${invEsc(String(defQty))}"
            class="w-full bg-transparent text-sm font-bold text-white text-center focus:outline-none min-w-0" />
          <span class="text-xs font-semibold text-zinc-400 shrink-0">${invEsc(u)}</span>
        </div>
        <button type="button" onclick="invQuickStep('${jsKey}', 1)" aria-label="Menge erhöhen" class="w-10 h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-sm font-bold text-zinc-200 shrink-0 transition">+</button>
        <select id="invQuickReasonSelect" onchange="invQuickSetReason('${jsKey}', this.value)" aria-label="Buchungsgrund"
          class="h-10 bg-zinc-950 border border-border rounded-xl px-2 text-[11px] text-zinc-200 focus:outline-none focus:border-cyan-500 shrink-0">
          <option value="" ${curReason === '' ? 'selected' : ''}>Standard</option>
          <option value="GR_PURCHASE" ${curReason === 'GR_PURCHASE' ? 'selected' : ''}>Einkauf</option>
          <option value="GI_CONSUMPTION" ${curReason === 'GI_CONSUMPTION' ? 'selected' : ''}>Verbrauch</option>
          <option value="INV_ADJUSTMENT" ${curReason === 'INV_ADJUSTMENT' ? 'selected' : ''}>Korrektur</option>
        </select>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="invQuickBook('${jsKey}', 1)" class="py-2.5 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/45 text-emerald-200 text-xs font-bold transition">+ Zugang</button>
        <button type="button" onclick="invQuickBook('${jsKey}', -1)" class="py-2.5 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 text-xs font-bold transition">− Abgang</button>
      </div>
    </section>`;
}

function invOpenItem(key, returnView = null) {
  if (!state.inventory || !state.inventory[key]) return;
  const apply = () => {
    if (typeof currentTab !== 'undefined') currentTab = 'inventory';
    invViewKey = key;
    invMovesShowAll = false;
    invNutrResults = [];
    invNutrEditKey = null;
    invNutrDraft = null;
  };
  if (typeof commitNavTransition === 'function') {
    commitNavTransition(apply);
  } else {
    apply();
  }
  render();
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo({ top: 0 });
  const it = state.inventory[key];
  if (!it.nutr && !it.nonFood && !(typeof phIsMedication === 'function' && phIsMedication(it))) invNutrSearch(key, true);
}

function invCloseItem(fromPop = false) {
  if (typeof goBack === 'function') {
    goBack(fromPop);
    return;
  }
  const had = invItemHistPushed;
  const ret = invItemBackStack.pop() || null;
  invViewKey = null;
  invItemHistPushed = false;
  invNutrEditKey = null;
  invNutrDraft = null;
  if (ret && typeof restoreAppViewSnapshot === 'function') {
    restoreAppViewSnapshot(ret);
  }
  if (typeof persistActiveViewState === 'function') persistActiveViewState(!fromPop && had ? 'none' : 'replace');
  render();
  if (typeof restoreAppScrollY === 'function') restoreAppScrollY(ret);
}

// Alle Bewegungen eines Artikels aus Bons, Journal, Verderb und Verbrauchsbuchungen (mit Vorzeichen)
function invMovementsFor(key) {
  invEnsureState();
  const out = [];
  state.purchases.forEach(p => (p.items || []).forEach(it => {
    if (it.invKey === key && Number(it.grams) > 0) out.push({ date: p.date, ts: p.createdAt || p.date, type: 'in_receipt', grams: Number(it.grams), value: Number(it.totalPrice) || 0, note: p.store || '' });
  }));
  state.purchases.forEach(p => (p.items || []).forEach(it => {
    if (it.directKey === key) out.push({ date: p.date, ts: p.createdAt || p.date, type: 'direct', grams: 0, value: -(Number(it.totalPrice) || 0), note: p.store || '' });
  }));
  state.invMoves.forEach(m => { if (m.key === key) out.push({ date: m.date, ts: m.ts || m.date, type: m.type, grams: Number(m.grams) || 0, value: Number(m.value) || 0, note: m.note || '' }); });
  state.invWaste.forEach(w => { if (w && !w.isReversed && w.key === key) out.push({ date: w.date, ts: w.createdAt || w.date, type: w.reason === 'Schwund' ? 'out_shrink' : 'out_waste', grams: -(Number(w.grams) || 0), value: -(Number(w.value) || 0), note: w.note || (w.reason === 'Schwund' ? '' : (w.reason || '')) }); });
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
  const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g');
  const isDisc = typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(u);
  const kgUnit = isDisc ? u : (u === 'ml' ? 'l' : 'kg');
  const moves = invMovementsFor(it.foodId);
  const noStock = !(Number(it.currentGrams) > 0);
  const minVal = typeof phMinStock === 'function' ? phMinStock(it) : (Number(it.minThresholdGrams) || 0);
  const isMedItem = typeof phIsMedication === 'function' && phIsMedication(it);
  const isPharmItem = typeof phIsPharmacyItem === 'function' && phIsPharmacyItem(it);
  const low = (minVal > 0 ? (isPharmItem ? it.currentGrams < minVal : it.currentGrams <= minVal) : it.currentGrams <= 0);
  const est = invIsEstimated(it);
  const key = invEsc(it.foodId);
  const mat = typeof matForInvKey === 'function' ? matForInvKey(it.foodId, it.name, u) : null;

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
    sparkHtml = `<svg viewBox="0 0 200 40" class="w-full h-10" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="#22d3ee" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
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
      <div class="h-14 flex items-end justify-center"><div class="w-full max-w-[1.6rem] rounded-t bg-cyan-400/80" style="height:${Math.max(2, (byMonth[m] / maxM) * 100)}%"></div></div>
      <div class="text-[9px] text-zinc-500 mt-0.5">${mLabels[Number(m.slice(5)) - 1]}</div>
      <div class="text-[9px] text-zinc-400">${byMonth[m] > 0 ? invFmtGrams(byMonth[m], u) : '–'}</div>
    </div>`).join('');

  // Nährwerte (Lese- vs. Editiermodus)
  const jsKey = typeof invEscJsArg === 'function' ? invEscJsArg(it.foodId) : key;
  const nutrCardHtml = invNutrRenderCard(it, mat, u, key, jsKey);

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
    <div class="rounded-2xl bg-card border border-border p-3.5 min-w-0">
      <div class="text-[11px] uppercase tracking-wide text-zinc-400 font-medium">${label}</div>
      <div class="text-base font-bold text-white truncate mt-0.5">${val}</div>
      ${sub ? `<div class="text-xs text-zinc-400 mt-0.5">${sub}</div>` : ''}
    </div>`;
  const card = (title, inner) => `
    <section class="rounded-2xl bg-card border border-border p-4 space-y-2.5">
      <div class="text-sm font-semibold text-white">${title}</div>
      ${inner}
    </section>`;

  const statusBanner = it.is_deleted
    ? `<div class="rounded-2xl bg-rose-500/10 border border-rose-500/35 p-3 flex flex-wrap items-center justify-between gap-2">
        <div class="text-xs text-rose-200">
          <b>${typeof t === 'function' ? t('lg.inTrash') : 'Im Papierkorb'}</b>${it.deleted_at && typeof invFormatDeletedAt === 'function' ? (typeof t === 'function' ? t('lg.deletedOn', { dt: invEsc(invFormatDeletedAt(it.deleted_at)) }) : ` · gelöscht am ${invEsc(invFormatDeletedAt(it.deleted_at))}`) : ''}
        </div>
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="invRestoreItem('${jsKey}')" class="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-xs font-semibold transition">${typeof t === 'function' ? t('lg.btnRestore') : 'Wiederherstellen'}</button>
          <button type="button" onclick="invPurgeItem('${jsKey}')" class="px-2.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-xs font-semibold transition">${typeof t === 'function' ? t('lg.btnPurge') : 'Endgültig löschen'}</button>
        </div>
      </div>`
    : (it.archived
      ? `<div class="rounded-2xl bg-cyan-500/10 border border-cyan-500/35 p-3 flex flex-wrap items-center justify-between gap-2">
          <div class="text-xs text-cyan-200"><b>${typeof t === 'function' ? t('lg.archived') : 'Archiviert'}</b>${typeof t === 'function' ? t('lg.archivedHint') : ' · in der regulären Vorratsliste ausgeblendet'}</div>
          <div class="flex items-center gap-1.5">
            <button type="button" onclick="invRestoreItem('${jsKey}')" class="px-2.5 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-semibold transition">${typeof t === 'function' ? t('lg.btnRestore') : 'Wiederherstellen'}</button>
            <button type="button" onclick="invSoftDeleteItem('${jsKey}')" class="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-rose-500/20 border border-border text-zinc-300 hover:text-rose-300 text-xs font-semibold transition">${typeof t === 'function' ? t('lg.btnToTrash') : 'In den Papierkorb'}</button>
          </div>
        </div>`
      : '');

  return `
    <div class="space-y-3.5">
      ${statusBanner}
      <div class="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onclick="invCloseItem()" aria-label="Zurück"
          class="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-medium text-zinc-200 shrink-0">← ${invEsc(typeof getPreviousNavLabel === 'function' ? getPreviousNavLabel('Lager') : ((invItemBackStack.length && invItemBackStack[invItemBackStack.length - 1].label) || 'Lager'))}</button>
        <div class="flex flex-wrap items-center justify-end gap-1.5">
          <button type="button" onclick="invSaveItemMaster('${key}')" class="px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-xs font-semibold text-zinc-950 shrink-0">${typeof t === 'function' ? t('lg.btnSave') : '✓ Sichern'}</button>
          ${mat && typeof matEanOpen === 'function' ? `<button type="button" onclick="matEanOpen('${invEsc(mat.id)}')" title="Name, Barcode, Einheit, Kategorie &amp; Nährwerte bearbeiten" class="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 shrink-0">✎ Bearbeiten</button>` : ''}
          ${mat && mat.materialType === 'RAW' && !it.nonFood && !isMedItem && typeof mtrOpen === 'function' ? `<button type="button" onclick="mtrOpen('${invEsc(mat.id)}')" title="In Rezept mit Zutaten umwandeln" class="px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-xs font-semibold text-cyan-300 shrink-0">${typeof t === 'function' ? t('lg.btnAsRecipe') : '↳ Als Rezept'}</button>` : ''}
          ${mat && mat.materialType === 'RAW' && typeof mdOpenHarmonize === 'function' ? `<button type="button" onclick="mdOpenHarmonize('${invEsc(mat.id)}')" title="Mit anderem Stammsatz zusammenführen" class="px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-xs font-semibold text-cyan-300 shrink-0">${typeof t === 'function' ? t('lg.btnHarmonize') : '⇄ Harmonisieren'}</button>` : ''}
        </div>
      </div>
      <div class="flex items-center gap-3.5">
        ${invItemAvatar(it, 'w-16 h-16')}
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-lg font-semibold text-white leading-tight">${invEsc(it.name)}</h2>
            ${typeof matFormatArticleNo === 'function' ? (() => {
              const artNo = matFormatArticleNo(mat || it);
              return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-zinc-900 border border-border text-[11px] font-mono text-cyan-300" title="Artikelnummer (schreibgeschützt)">
                <span>${invEsc(artNo)}</span>
                ${artNo !== '–' && typeof matCopyArticleNo === 'function' ? `<button type="button" onclick="matCopyArticleNo('${invEsc(artNo)}')" title="Artikelnummer kopieren" class="text-zinc-400 hover:text-cyan-300 leading-none">⧉</button>` : ''}
              </span>`;
            })() : ''}
          </div>
          <div class="text-xs text-zinc-400 mt-1">${noStock ? (typeof t === 'function' ? t('lg.notStocked') : 'Wird derzeit nicht gelagert') : `${isPharmItem && typeof phFmtQty === 'function' ? phFmtQty(it.currentGrams, it.unit) : invFmtStock(it)} ${typeof t === 'function' ? t('lg.inStockSuffix') : 'auf Lager'}`}${mat && mat.barcode ? ` · EAN ${invEsc(mat.barcode)}` : ''}</div>
          <div class="text-[10px] text-zinc-500 mt-0.5">Zuletzt geändert: ${typeof matFormatUpdatedAt === 'function' ? invEsc(matFormatUpdatedAt((mat && mat.updatedAt) || it.lastUpdated)) : '–'}</div>
          ${isPharmItem && typeof phRowSublineHtml === 'function' && phRowSublineHtml(it) ? `<div class="text-[11px] text-violet-300 mt-0.5">${phRowSublineHtml(it)}</div>` : ''}
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2 text-xs">
        ${isPharmItem && typeof phRowBadgesHtml === 'function' ? phRowBadgesHtml(it) : ''}
        ${noStock ? `<span class="px-2.5 py-1 rounded-full bg-zinc-800 border border-border text-zinc-300">${typeof t === 'function' ? t('lg.noStockBadge') : 'Kein Lagerbestand'}</span>` : ''}
        ${low && !isPharmItem ? `<span class="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 font-medium">${typeof t === 'function' ? t('lg.lowStockBadge') : 'niedriger Bestand'}</span>` : ''}
        ${est ? `<span class="px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-500/35 text-sky-300">${typeof t === 'function' ? t('lg.estPriceBadge') : 'Preis geschätzt – wird beim nächsten Bon korrigiert'}</span>` : ''}
        ${!(Number(it.totalValue) > 0) && it.currentGrams > 0 && !isMedItem ? `<span class="px-2.5 py-1 rounded-full bg-zinc-800 border border-border text-zinc-300">${typeof t === 'function' ? t('lg.unvaluedBadge') : 'unbewertet'}</span>` : ''}
        ${typeof matEanOpen === 'function' ? (mat && mat.barcode
          ? `<button type="button" onclick="invOpenItemEan('${key}')" title="EAN bearbeiten" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 font-mono">EAN ${invEsc(mat.barcode)} <span class="text-zinc-400 font-sans">✎</span></button>`
          : `<button type="button" onclick="invOpenItemEan('${key}')" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-semibold">${typeof t === 'function' ? t('lg.btnAddEan') : '+ EAN hinzufügen'}</button>`) : ''}
      </div>
      ${typeof phItemQuickBarHtml === 'function' ? phItemQuickBarHtml(it) : ''}
      ${invQuickBarHtml(it, u, key, jsKey)}
      ${nutrCardHtml}
      ${typeof matPriceRenderDetailCard === 'function' && mat ? matPriceRenderDetailCard(mat, it) : ''}
      <div class="grid grid-cols-2 gap-2.5">
        ${kpi(typeof t === 'function' ? t('lg.kpiStock') : 'Bestand', invFmtStock(it), typeof t === 'function' ? t('lg.kpiMinSub', { val: invFmtGrams(it.minThresholdGrams || 0, u) }) : `Mindestbestand ${invFmtGrams(it.minThresholdGrams || 0, u)}`)}
        ${kpi(typeof t === 'function' ? t('lg.kpiValue') : 'Lagerwert', invEur(it.totalValue), isDisc ? `Ø ${invEur((it.avgPricePer100g || 0) / 100)} / ${u}` : `Ø ${invEur((it.avgPricePer100g || 0) * 10)} / ${kgUnit} (${invEur(it.avgPricePer100g || 0)}/100 ${u})`)}
        ${kpi(typeof t === 'function' ? t('lg.kpiCons30') : 'Verbrauch (30 Tage)', g30 > 0 ? invFmtGrams(g30, u) : '–', g30 > 0 ? invEur(v30) : (typeof t === 'function' ? t('lg.noBookings') : 'keine Buchungen'))}
        ${kpi(typeof t === 'function' ? t('lg.kpiReach') : 'Reichweite', reach !== null ? (typeof t === 'function' ? t('lg.daysN', { n: reach }) : `${reach} Tage`) : '–', perDay > 0 ? `Ø ${invFmtGrams(perDay, u)} / Tag` : (typeof t === 'function' ? t('lg.noConsYet') : 'noch kein Verbrauch'))}
      </div>

      ${(() => {
        const openIc = typeof invCountFindOpen === 'function' ? invCountFindOpen(it.foodId) : null;
        const cols = it.currentGrams > 0 ? 'grid-cols-3' : 'grid-cols-2';
        return `
      <div class="grid ${cols} gap-2">
        ${typeof invCountStart === 'function' ? `<button type="button" onclick="invCountStart('${jsKey}')" class="inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl ${openIc ? 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-500/40 text-cyan-300' : 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-500/35 text-sky-300'} border text-xs font-semibold transition">${uiIcon('check', 'w-4 h-4')}${openIc ? (typeof t === 'function' ? t('lg.btnResumeCount') : 'Inventur fortsetzen') : (typeof t === 'function' ? t('lg.btnStartCount') : 'Inventur starten')}</button>` : ''}
        ${it.currentGrams > 0 ? `<button type="button" onclick="invOpenWasteModal('${key}')" class="inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-medium">${uiIcon('alert', 'w-4 h-4')}${typeof t === 'function' ? t('lg.btnBookWaste') : 'Verderb buchen'}</button>` : ''}
        <button type="button" onclick="invItemToShoppingList('${key}')" class="inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-medium">${uiIcon('cart', 'w-4 h-4')}${typeof t === 'function' ? t('lg.btnToShop') : 'Auf Einkaufsliste'}</button>
      </div>`;
      })()}

      ${(() => {
        if (typeof invAdjGetDraft !== 'function' || typeof invAdjEvaluate !== 'function') return '';
        const d = invAdjGetDraft(it.foodId, it);
        const ev = invAdjEvaluate(it, d.targetRaw);
        const canSubmit = ev.mode === 'waste' || ev.mode === 'increase';
        const canZero = (Number(it.currentGrams) || 0) > 0;
        const wasteHist = typeof invItemWasteHistory === 'function' ? invItemWasteHistory(it.foodId).slice(0, 5) : [];
        let previewCls = 'text-zinc-500';
        let previewText = typeof t === 'function' ? t('lg.adjHintDefault', { u, cur: invFmtGrams(ev.cur, u) }) : `Neuen Zielbestand in ${u} eingeben (z. B. 0 für Vollverderb oder kleiner/größer als ${invFmtGrams(ev.cur, u)}).`;
        let btnCls = 'bg-zinc-900 border-border text-zinc-400';
        let btnText = typeof t === 'function' ? t('lg.adjSubmitDefault') : 'Korrektur buchen';
        if (ev.negative) {
          previewCls = 'text-rose-400';
          previewText = typeof t === 'function' ? t('lg.adjErrNeg') : 'Der Zielbestand darf nicht negativ sein (≥ 0).';
        } else if (!ev.empty && !ev.valid) {
          previewCls = 'text-rose-400';
          previewText = typeof t === 'function' ? t('lg.adjErrInvalid') : 'Bitte eine gültige Zahl ≥ 0 eingeben.';
        } else if (ev.mode === 'unchanged') {
          previewCls = 'text-zinc-400';
          previewText = typeof t === 'function' ? t('lg.adjUnchanged', { cur: invFmtGrams(ev.cur, u) }) : `Keine Änderung (Zielbestand entspricht Ist-Bestand ${invFmtGrams(ev.cur, u)}).`;
        } else if (ev.mode === 'waste') {
          previewCls = 'text-rose-300';
          previewText = typeof t === 'function' ? t('lg.adjPrevWaste', { qty: invFmtGrams(Math.abs(ev.delta), u), val: invEur(invWasteValue(it, Math.abs(ev.delta))) }) : `Abgang ${invFmtGrams(Math.abs(ev.delta), u)} → Verderbbuchung (551 · Verlust ca. ${invEur(invWasteValue(it, Math.abs(ev.delta)))})`;
          btnCls = 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-500/45 text-rose-200';
          btnText = typeof t === 'function' ? t('lg.adjBtnWaste', { qty: invFmtGrams(Math.abs(ev.delta), u) }) : `Korrektur / Verderb (−${invFmtGrams(Math.abs(ev.delta), u)})`;
        } else if (ev.mode === 'increase') {
          previewCls = 'text-emerald-300';
          previewText = typeof t === 'function' ? t('lg.adjPrevInc', { qty: invFmtGrams(ev.delta, u) }) : `Zugang +${invFmtGrams(ev.delta, u)} → Inventur-/Korrekturzugang (kein Verderb)`;
          btnCls = 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-500/45 text-emerald-200';
          btnText = typeof t === 'function' ? t('lg.adjBtnInc', { qty: invFmtGrams(ev.delta, u) }) : `Bestand erhöhen (+${invFmtGrams(ev.delta, u)})`;
        }
        return card(typeof t === 'function' ? t('lg.adjTitle') : 'Bestandskorrektur &amp; Zusatzfunktionen', `
          <div class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('lg.adjCur') : 'Aktueller Ist-Bestand:'} <b class="text-white">${invFmtGrams(ev.cur, u)}</b></div>
          <div class="grid grid-cols-2 gap-1.5">
            <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('lg.adjTargetLbl', { u }) : `Neuer Zielbestand (${u})`}
              <input id="invAdjTarget" type="text" inputmode="decimal" value="${invEsc(d.targetRaw)}" placeholder="${Math.round(ev.cur)}"
                oninput="invAdjSetDraft('${jsKey}', 'targetRaw', this.value)"
                onkeydown="if(event.key==='Enter'){event.preventDefault();invConfirmStockAdjustment('${jsKey}', 'input');}"
                class="mt-0.5 w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
            </label>
            <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('lg.adjNoteLbl') : 'Notiz / Grund (optional)'}
              <input id="invAdjNote" type="text" value="${invEsc(d.note)}" placeholder="${typeof t === 'function' ? t('lg.adjNotePh') : 'z. B. Schimmel, Reste…'}"
                oninput="invAdjSetDraft('${jsKey}', 'note', this.value)"
                class="mt-0.5 w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
            </label>
          </div>
          <div id="invAdjWasteOpts" class="${ev.mode === 'waste' ? '' : 'hidden'} grid grid-cols-2 gap-1.5">
            <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('lg.adjReasonLbl') : 'Verderb-Grund'}
              <select onchange="invAdjSetDraft('${jsKey}', 'reason', this.value)" class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500">
                ${['Verdorben', 'Abgelaufen', 'Zu viel gekocht', 'Schwund', 'Sonstiges'].map(r => `<option ${d.reason === r ? 'selected' : ''}>${r}</option>`).join('')}
              </select>
            </label>
            <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('lg.adjFracLbl') : 'Entsorgungsweg (Scope 3.5)'}
              <select data-icon-select onchange="invAdjSetDraft('${jsKey}', 'fraction', this.value)" class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500">
                <option value="worm" data-icon="wasteWorm" data-icon-color="#D98A8C" ${d.fraction === 'worm' ? 'selected' : ''}>${typeof t === 'function' ? t('lg.adjWorm') : 'Wurmkiste'}</option>
                <option value="residual" data-icon="wasteResidual" data-icon-color="#CBD5E1" ${d.fraction !== 'worm' ? 'selected' : ''}>${typeof t === 'function' ? t('lg.adjResidual') : 'Restmüll'}</option>
              </select>
            </label>
          </div>
          <div id="invAdjPreview" class="text-[11px] ${previewCls}">${invEsc(previewText)}</div>
          <div class="flex flex-wrap gap-2">
            <button id="invAdjSubmitBtn" type="button" ${canSubmit ? '' : 'disabled'} onclick="invConfirmStockAdjustment('${jsKey}', 'input')"
              class="flex-1 py-2 px-3 rounded-xl border text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed ${btnCls}">${invEsc(btnText)}</button>
            <button type="button" ${canZero ? '' : 'disabled'} onclick="invConfirmStockAdjustment('${jsKey}', 'zero')"
              class="py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed">${typeof t === 'function' ? t('lg.adjZeroBtn') : 'Bestand auf 0 (Verderb)'}</button>
          </div>
          ${wasteHist.length ? `
          <div class="pt-2 border-t border-zinc-800/80 space-y-1.5">
            <div class="text-[10px] uppercase tracking-wide text-zinc-400 font-semibold">${typeof t === 'function' ? t('lg.adjWasteHist') : 'Verderbbuchungen dieses Artikels'}</div>
            ${wasteHist.map(w => {
              const rev = !!w.isReversed;
              return `
              <div class="flex items-center justify-between gap-2 text-[11px] rounded-xl bg-zinc-950/70 border border-zinc-800/90 px-2.5 py-1.5 ${rev ? 'opacity-55' : ''}">
                <div class="min-w-0 truncate">
                  <span class="text-zinc-200 font-medium">${invEsc(w.date || '')}</span>
                  <span class="text-zinc-400"> · −${invFmtGrams(w.grams, w.unit || u)} · ${invEsc(w.reason || 'Verderb')}${w.note ? ' (' + invEsc(w.note) + ')' : ''}</span>
                  ${rev ? `<span class="ml-1 px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 text-[9px]">${typeof t === 'function' ? t('lg.reversedBadge') : 'Storniert'}</span>` : ''}
                </div>
                ${!rev ? `<button type="button" onclick="invReverseWasteAsk('${invEsc(w.id)}')" class="text-[10px] text-rose-300 hover:text-rose-200 underline shrink-0">${typeof t === 'function' ? t('lg.btnReverse') : '↺ Storno'}</button>` : '<span class="text-[10px] text-zinc-500 shrink-0">—</span>'}
              </div>`;
            }).join('')}
          </div>` : ''}
        `);
      })()}

      ${card(typeof t === 'function' ? t('lg.careTitle') : 'Pflege', `
        <div class="grid grid-cols-2 gap-1.5">
          <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('lg.careActual', { u }) : `Ist-Bestand (${u}) – Inventur`}
            <input type="text" inputmode="decimal" value="${invIsDiscreteUnit(u) ? invRound(it.currentGrams, 2) : Math.round(it.currentGrams)}" onchange="invSetStock('${key}', this.value)"
              class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
          </label>
          <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('lg.careMin', { u }) : `Mindestbestand (${u})`}
            <input type="text" inputmode="decimal" value="${invIsDiscreteUnit(u) ? invRound(it.minThresholdGrams || 0, 2) : Math.round(it.minThresholdGrams || 0)}" onchange="invSetMin('${key}', this.value)"
              class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
          </label>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('lg.careServing', { u }) : `Standardportion (${u})`}
            <input type="text" inputmode="decimal" value="${it.defaultServingSize || ''}" placeholder="z. B. 80" onchange="invSetMaster('${key}', 'defaultServingSize', this.value)"
              class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
          </label>
          <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('lg.careLabel') : 'Bezeichnung'}
            <input type="text" value="${invEsc(it.servingLabel || '')}" placeholder="${typeof t === 'function' ? t('lg.careLabelPh') : 'Portion, Scheibe …'}" onchange="invSetMaster('${key}', 'servingLabel', this.value)"
              class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
          </label>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('lg.carePackGross', { u }) : `Gebinde brutto (${u})`}
            <input type="text" inputmode="decimal" value="${it.defaultPackSize || ''}" placeholder="z. B. 400" onchange="invSetMaster('${key}', 'defaultPackSize', this.value)"
              class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
          </label>
          <label class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('lg.careDrained', { u }) : `Abtropfgewicht netto (${u})`}
            <input type="text" inputmode="decimal" value="${it.drainedWeight || ''}" placeholder="z. B. 255" onchange="invSetMaster('${key}', 'drainedWeight', this.value)"
              class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
          </label>
        </div>
        <label class="flex items-center gap-2 text-[11px] text-zinc-400">
          <input type="checkbox" class="accent-cyan-500" ${it.itemType === 'CONSUMABLE' ? 'checked' : ''} onchange="invSetMaster('${key}', 'itemType', this.checked ? 'CONSUMABLE' : 'FOOD')"> ${typeof t === 'function' ? t('lg.careConsumable') : 'Hilfsstoff / Verbrauchsmaterial im Rezept (0 kcal, wird beim Kochen abgebucht)'}
        </label>
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <label class="flex items-center gap-2 text-[11px] text-zinc-400 cursor-pointer">
            <input type="checkbox" class="accent-cyan-500" ${it.trackDiscreteUnits ? 'checked' : ''} onchange="invSetMaster('${key}', 'trackDiscreteUnits', this.checked)">
            <span>${typeof t === 'function' ? t('lg.careTrackPieces') : 'Stückzahl mitführen (z. B. Glas, Flasche, Obst)'}</span>
          </label>
          ${it.trackDiscreteUnits && !it.pieceCountManualOverride
            ? `<span class="px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px]">${typeof t === 'function' ? t('lg.careAutoActive') : 'Automatisch aktiv'}</span>`
            : (it.pieceCountManualOverride
              ? `<span class="inline-flex items-center gap-1.5 text-[10px] text-zinc-500"><span>${typeof t === 'function' ? t('lg.careManual') : 'Manuell'}</span><button type="button" onclick="invSetMaster('${key}', 'trackDiscreteUnitsAuto', true)" class="text-sky-300 hover:text-sky-200 underline">Auto</button></span>`
              : '')}
        </div>
        <label class="block text-[10px] text-zinc-500">${typeof t === 'function' ? t('lg.careUnit') : 'Lagereinheit'}
          <select onchange="invSetMaster('${key}', 'unit', this.value)" class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500">
            ${['g', 'ml', 'Stk', 'Tropfen', 'Hub', 'Blatt', 'WL', 'Tabs', 'Gänge'].map(un => `<option value="${un}" ${u === un ? 'selected' : ''}>${un}</option>`).join('')}
          </select>
        </label>
        ${(() => {
          const uwRes = typeof uwResolveUnitWeight === 'function' ? uwResolveUnitWeight({ invItem: it }) : null;
          const catHit = typeof uwFindDefault === 'function' ? uwFindDefault(it.name, it.unit) : null;
          const isDiscU = invIsDiscreteUnit(u);
          const showPieceFields = isDiscU || it.trackDiscreteUnits || (uwRes && uwRes.eligible) || Number(it.unit_weight_g || it.unit_volume_ml || it.unitSize) > 0;
          if (!showPieceFields && it.isPieceFood !== false) return '';
          const lbl = invEsc(it.unitLabel || (isDiscU ? u : 'Stk'));
          const valW = Number(it.unit_weight_g || (u !== 'ml' && !it.unit_volume_ml ? it.unitSize : 0)) || '';
          const valV = Number(it.unit_volume_ml || (u === 'ml' ? it.unitSize : 0)) || '';
          const phW = catHit ? `Standard: ${catHit.unit_weight_g}` : 'z. B. 500';
          const showVol = isDiscU || u === 'ml' || Number(it.unit_volume_ml) > 0;
          return `
        <div class="rounded-xl bg-zinc-950/60 border border-zinc-800/80 p-2.5 space-y-2">
          <div class="text-[10px] text-zinc-400">Umrechnungsfaktor für Rezepte in g/ml (z. B. 1 Glas = 500 g)</div>
          <div class="grid grid-cols-2 gap-1.5">
            <label class="text-[10px] text-zinc-500">Gewicht je ${lbl} (g)${catHit && !valW ? ` · <span class="text-emerald-400">Auto ${catHit.unit_weight_g} g</span>` : ''}
              <input type="text" inputmode="decimal" value="${valW}" placeholder="${phW}" onchange="invSetMaster('${key}', 'unit_weight_g', this.value)"
                class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
            </label>
            <label class="text-[10px] text-zinc-500">Gebinde-/Stück-Bezeichnung
              <input type="text" value="${invEsc(it.unitLabel || '')}" placeholder="Glas, Flasche, Stück …" onchange="invSetMaster('${key}', 'unitLabel', this.value)"
                class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
            </label>
          </div>
          ${showVol ? `
          <label class="block text-[10px] text-zinc-500">Volumen je ${lbl} (ml, optional — für Flüssigkeiten in Rezepten)
            <input type="text" inputmode="decimal" value="${valV}" placeholder="z. B. 750" onchange="invSetMaster('${key}', 'unit_volume_ml', this.value)"
              class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
          </label>` : ''}
        </div>
        ${catHit ? `<label class="flex items-center gap-2 text-[10px] text-zinc-500">
          <input type="checkbox" class="accent-cyan-500" ${it.isPieceFood === false ? 'checked' : ''} onchange="invSetMaster('${key}', 'isPieceFood', this.checked ? false : null)"> Keine automatische Stück-Umrechnung (rein grammbasiert)
        </label>` : ''}`;
        })()}
        <label class="block text-[10px] text-zinc-500"><span class="flex items-center justify-between">Kategorie<button type="button" onclick="invOpenCategoryModal()" class="text-sky-300 underline">verwalten</button></span>
          <select onchange="invSetCategory('${key}', this.value)" class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500">
            ${(invSyncCategories(), INV_CATEGORIES).map(c => `<option value="${invEsc(c.id)}" ${invItemCategory(it) === c.id ? 'selected' : ''}>${invEsc(c.label)}</option>`).join('')}
          </select>
        </label>
        <div class="pt-2 border-t border-zinc-800/80 space-y-1.5">
          <div class="text-[10px] uppercase tracking-wide text-zinc-400 font-semibold">Abfall &amp; Verpackung (optional · wird vom Müllbeutel abgezogen)</div>
          <div class="grid grid-cols-2 gap-1.5">
            <label class="text-[10px] text-zinc-500">Verpackung (g je ${(Number(it.defaultPackSize) || Number(it.unitSize)) > 0 ? `${Number(it.defaultPackSize) || Number(it.unitSize)} ${u}` : ((u === 'g' || u === 'ml') ? `100 ${u}` : `1 ${u}`)})
              <input type="text" inputmode="decimal" value="${it.packWasteGrams || ''}" placeholder="z. B. 10" onchange="invSetMaster('${key}', 'packWasteGrams', this.value)"
                class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
            </label>
            <label class="text-[10px] text-zinc-500">Verpackungs-Fraktion
              <select data-icon-select onchange="invSetMaster('${key}', 'packWasteFraction', this.value)" class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500">
                <option value="recycling" data-icon="wasteRecycling" data-icon-color="#6BB896" ${(it.packWasteFraction || 'recycling') === 'recycling' ? 'selected' : ''}>Gelber Sack / Glas</option>
                <option value="paper" data-icon="wastePaper" data-icon-color="#CBD5E1" ${it.packWasteFraction === 'paper' ? 'selected' : ''}>Altpapier</option>
                <option value="residual" data-icon="wasteResidual" data-icon-color="#CBD5E1" ${it.packWasteFraction === 'residual' ? 'selected' : ''}>Restmüll</option>
                <option value="worm" data-icon="wasteWorm" data-icon-color="#D98A8C" ${it.packWasteFraction === 'worm' ? 'selected' : ''}>Wurmkiste</option>
              </select>
            </label>
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <label class="text-[10px] text-zinc-500">Zubereitungsabfall (% vom Verbrauch)
              <input type="text" inputmode="decimal" value="${it.prepWastePct || ''}" placeholder="z. B. 200 (Kaffeesatz)" onchange="invSetMaster('${key}', 'prepWastePct', this.value)"
                class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500" />
            </label>
            <label class="text-[10px] text-zinc-500">Abfall-Fraktion
              <select data-icon-select onchange="invSetMaster('${key}', 'prepWasteFraction', this.value)" class="mt-0.5 w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500">
                <option value="residual" data-icon="wasteResidual" data-icon-color="#CBD5E1" ${(it.prepWasteFraction || 'residual') === 'residual' ? 'selected' : ''}>Restmüll</option>
                <option value="worm" data-icon="wasteWorm" data-icon-color="#D98A8C" ${it.prepWasteFraction === 'worm' ? 'selected' : ''}>Wurmkiste</option>
                <option value="recycling" data-icon="wasteRecycling" data-icon-color="#6BB896" ${it.prepWasteFraction === 'recycling' ? 'selected' : ''}>Gelber Sack / Glas</option>
                <option value="paper" data-icon="wastePaper" data-icon-color="#CBD5E1" ${it.prepWasteFraction === 'paper' ? 'selected' : ''}>Altpapier</option>
              </select>
            </label>
          </div>
        </div>
        <div class="pt-2 border-t border-zinc-800/80 flex flex-wrap items-center gap-3">
          ${it.is_deleted
            ? `<button type="button" onclick="invRestoreItem('${jsKey}')" class="text-xs text-emerald-300 hover:text-emerald-200 underline">Wiederherstellen</button>
               <button type="button" onclick="invPurgeItem('${jsKey}')" class="text-xs text-rose-400 hover:text-rose-300 underline">Endgültig löschen</button>`
            : (it.archived
              ? `<button type="button" onclick="invRestoreItem('${jsKey}')" class="text-xs text-cyan-300 hover:text-cyan-200 underline">Wiederherstellen</button>
                 <button type="button" onclick="invSoftDeleteItem('${jsKey}')" class="text-xs text-zinc-500 hover:text-rose-400 underline">In den Papierkorb</button>`
              : `<button type="button" onclick="invArchiveItem('${jsKey}')" class="text-xs text-zinc-400 hover:text-cyan-300 underline">Archivieren</button>
                 <button type="button" onclick="invSoftDeleteItem('${jsKey}')" class="text-xs text-zinc-500 hover:text-rose-400 underline">In den Papierkorb</button>`)}
        </div>`)}

      ${typeof phItemDetailCardHtml === 'function' ? phItemDetailCardHtml(it, card) : ''}

      ${typeof nfItemCardHtml === 'function' ? nfItemCardHtml(it, card) : ''}

      ${card('Preisverlauf', prices.length ? `
        ${sparkHtml}
        <div class="text-[11px] text-zinc-400">Zuletzt <b class="text-white">${invEur(lastP.p)} / ${kgUnit}</b> (${invEsc(lastP.store || 'Bon')}, ${lastP.date}) · min ${invEur(Math.min(...prices.map(x => x.p)))} · max ${invEur(Math.max(...prices.map(x => x.p)))}</div>`
        : '<p class="text-[11px] text-zinc-500">Noch kein Bon-Preis – der Wert ist ' + (est ? 'geschätzt.' : 'manuell erfasst.') + '</p>')}

      ${card('Verbrauch je Monat', `<div class="flex gap-1">${monthBars}</div>`)}

      ${typeof invCountItemCardHtml === 'function' ? invCountItemCardHtml(it) : ''}

      ${typeof invItemDocsCardHtml === 'function' ? invItemDocsCardHtml(it) : ''}

      ${card(`Bewegungen (${moves.length})`, moves.length ? `
        <div>${moveRows}</div>
        ${moves.length > 12 ? `<button type="button" onclick="invMovesShowAll = !invMovesShowAll; render()" class="text-[11px] text-sky-300 underline">${invMovesShowAll ? 'Weniger anzeigen' : `Alle ${moves.length} anzeigen`}</button>` : ''}`
        : '<p class="text-[11px] text-zinc-500">Noch keine Bewegungen. Frühere manuelle Zugänge und Inventuren wurden nicht protokolliert.</p>')}
    </div>`;
}

function invOpenItemEan(key, opts) {
  const it = (state.inventory || {})[key];
  if (!it || typeof matForInvKey !== 'function' || typeof matEanOpen !== 'function') return;
  const m = matForInvKey(key, it.name, typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g'));
  if (m) matEanOpen(m.id, opts);
}

// Nährwert-Parsing mit sauberer Trennung zwischen leer (null), expliziter 0 und ungültig (NaN)
function invNutrOptNum(v, decimals = 1) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') {
    if (!Number.isFinite(v) || v < 0) return NaN;
    return decimals === 0 ? Math.round(v) : Math.round(v * 10) / 10;
  }
  const s = String(v).trim().replace(',', '.');
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return NaN;
  return decimals === 0 ? Math.round(n) : Math.round(n * 10) / 10;
}

function invNutrReadFields(n) {
  const safe = (v, dec) => {
    const p = invNutrOptNum(v, dec);
    return Number.isFinite(p) ? p : null;
  };
  const kcal100 = safe(n && n.kcal100, 0);
  const p100 = safe(n && n.p100, 1);
  const c100 = safe(n && n.c100, 1);
  const f100 = safe(n && n.f100, 1);
  const hasAny = kcal100 !== null || p100 !== null || c100 !== null || f100 !== null;
  return { kcal100, p100, c100, f100, hasAny };
}

function invNutrFmtVal(v, unitSuffix = '', decimals = 1) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '–';
  const numStr = decimals === 0 ? Math.round(v).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE')) : fmtNum(v, decimals);
  return unitSuffix ? `${numStr} ${unitSuffix}` : numStr;
}

function invNutrInputVal(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '';
  return String(v).replace('.', ',');
}

function invNutrStartEdit(key) {
  const it = state.inventory && state.inventory[key];
  if (!it || it.nonFood) return;
  const fields = invNutrReadFields(it.nutr || null);
  invNutrEditKey = key;
  invNutrDraft = {
    kcal100: invNutrInputVal(fields.kcal100),
    p100: invNutrInputVal(fields.p100),
    c100: invNutrInputVal(fields.c100),
    f100: invNutrInputVal(fields.f100),
    src: (it.nutr && it.nutr.src) || '',
    image: null
  };
  render();
}

function invNutrCancelEdit() {
  invNutrEditKey = null;
  invNutrDraft = null;
  render();
}

function invNutrDraftField(field, value) {
  if (!invNutrDraft) return;
  invNutrDraft[field] = String(value == null ? '' : value);
  if (!invNutrDraft.src || invNutrDraft.src.indexOf('Datenbank') === 0 || invNutrDraft.src.indexOf('Open Food Facts') === 0) {
    // Bei manueller Änderung Quelle zurücksetzen, sofern Nutzer einen Tippwert anpasst
    invNutrDraft.src = 'manuell';
  }
  const errEl = document.getElementById('invNutrEditError');
  if (errEl) { errEl.textContent = ''; errEl.classList.add('hidden'); }
}

function invNutrSaveEdit(key) {
  const it = state.inventory && state.inventory[key];
  if (!it) return;
  const getVal = (id, field) => {
    const el = document.getElementById(id);
    if (el) return el.value;
    return invNutrDraft ? invNutrDraft[field] : '';
  };
  const kcal = invNutrOptNum(getVal('invNutrEditKcal', 'kcal100'), 0);
  const p = invNutrOptNum(getVal('invNutrEditP', 'p100'), 1);
  const c = invNutrOptNum(getVal('invNutrEditC', 'c100'), 1);
  const f = invNutrOptNum(getVal('invNutrEditF', 'f100'), 1);
  if (Number.isNaN(kcal) || Number.isNaN(p) || Number.isNaN(c) || Number.isNaN(f)) {
    const errEl = document.getElementById('invNutrEditError');
    if (errEl) {
      errEl.textContent = typeof t === 'function' ? t('lg.nutrInvalidNum') : 'Bitte nur gültige positive Zahlen (z. B. 0 oder 12,5) eingeben oder Feld leer lassen.';
      errEl.classList.remove('hidden');
    }
    return;
  }

  const allEmpty = kcal === null && p === null && c === null && f === null;
  const oldNutr = { kcal100: 0, p100: 0, c100: 0, f100: 0, ...(it.nutr || {}) };
  const m = typeof matForInvKey === 'function'
    ? matForInvKey(key, it.name, typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g'))
    : null;

  if (allEmpty) {
    delete it.nutr;
    it.lastUpdated = new Date().toISOString();
    if (m && m.materialType === 'RAW') {
      delete m.macrosPerYield;
      delete m.macrosEst;
      delete m.nutrSrc;
      m.updatedAt = it.lastUpdated;
      if (typeof matSyncRecipes === 'function') { try { matSyncRecipes(); } catch (e) {} }
    }
    invNutrEditKey = null;
    invNutrDraft = null;
    saveState();
    render();
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('lg.nutrCleared') : 'Nährwerte geleert');
    return;
  }

  let finalKcal = kcal;
  if (finalKcal === null && ((p || 0) > 0 || (c || 0) > 0 || (f || 0) > 0)) {
    finalKcal = Math.round((p || 0) * 4 + (c || 0) * 4 + (f || 0) * 9);
  }
  const src = (invNutrDraft && invNutrDraft.src) ? invNutrDraft.src : 'manuell';
  const pickedImg = invNutrDraft && invNutrDraft.image ? invNutrDraft.image : null;
  const nextNutr = { kcal100: finalKcal, p100: p, c100: c, f100: f, src, auto: false };

  const finishCommit = () => {
    invNutrEditKey = null;
    invNutrDraft = null;
  };

  if (m && m.materialType === 'RAW' && typeof matPrepareNutritionUpdate === 'function') {
    matPrepareNutritionUpdate(m, oldNutr, {
      kcal100: finalKcal ?? 0,
      p100: p ?? 0,
      c100: c ?? 0,
      f100: f ?? 0
    }, src, {
      onBeforeCommit: () => {
        it.nutr = nextNutr;
        if (pickedImg) it.img = pickedImg;
        it.lastUpdated = new Date().toISOString();
      },
      onAfterCommit: info => {
        it.nutr = nextNutr;
        finishCommit();
        render();
        if (typeof showToast === 'function') {
          showToast(info && (info.updatedLogs > 0 || info.updatedRecipes > 0 || info.skippedNested > 0)
            ? matBuildRetroToast(it.name, info)
            : (typeof t === 'function' ? t('lg.nutrSaved') : '✓ Nährwerte gespeichert'));
        }
      },
      onCancel: () => {
        render();
      }
    });
    return;
  }

  it.nutr = nextNutr;
  if (pickedImg) it.img = pickedImg;
  it.lastUpdated = new Date().toISOString();
  if (m && m.materialType === 'RAW' && typeof matApplyNutrition === 'function') {
    matApplyNutrition(m, { kcal100: finalKcal, p100: p, c100: c, f100: f }, src);
  }
  finishCommit();
  saveState();
  render();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('lg.nutrSaved') : '✓ Nährwerte gespeichert');
}

function invNutrRenderCard(it, mat, u, key, jsKey) {
  if (!it || it.nonFood || (typeof phIsMedication === 'function' && phIsMedication(it, mat))) return '';
  const isEditing = invNutrEditKey === it.foodId && invNutrDraft;
  const n = it.nutr || null;

  if (isEditing) {
    const d = invNutrDraft;
    const editInput = (id, field, label, val) => `
      <label class="text-[10px] text-zinc-400">${label}
        <input id="${id}" type="text" inputmode="decimal" value="${invEsc(val)}" placeholder="–"
          oninput="invNutrDraftField('${field}', this.value)"
          class="mt-0.5 w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-border text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-cyan-500" />
      </label>`;
    return `
      <section class="rounded-2xl bg-card border border-cyan-500/40 p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-sm font-semibold text-white">${typeof t === 'function' ? t('lg.nutrEditTitle') : 'Nährwerte bearbeiten'}</div>
            <div class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('lg.nutrEditSub', { u: invEsc(u) }) : `Angaben je 100 ${invEsc(u)} · leere Felder bleiben ungepflegt (–)`}</div>
          </div>
          <span class="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/35 text-[10px] font-semibold text-cyan-300">${typeof t === 'function' ? t('lg.nutrEditBadge') : 'Editiermodus'}</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          ${editInput('invNutrEditKcal', 'kcal100', 'kcal', d.kcal100)}
          ${editInput('invNutrEditP', 'p100', `${typeof t === 'function' ? t('lg.donutProtein') : 'Protein'} (g)`, d.p100)}
          ${editInput('invNutrEditC', 'c100', `${typeof t === 'function' ? t('lg.donutCarbs') : 'Kohlenhydrate'} (g)`, d.c100)}
          ${editInput('invNutrEditF', 'f100', `${typeof t === 'function' ? t('lg.donutFat') : 'Fett'} (g)`, d.f100)}
        </div>
        <div id="invNutrEditError" class="hidden text-[11px] text-rose-300"></div>
        <div class="space-y-2 pt-1 border-t border-zinc-800/80">
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" onclick="invNutrSearch('${jsKey}', false)" class="px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-[11px] font-semibold text-sky-200 transition">${typeof t === 'function' ? t('lg.nutrBtnSearch') : 'Nährwerte suchen'}</button>
            ${mat && mat.materialType === 'RAW' && typeof matEanOpen === 'function' ? `<button type="button" onclick="invOpenItemEan('${jsKey}', { editNutr: true })" class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-semibold text-cyan-300 transition">${typeof t === 'function' ? t('lg.nutrBtnBarcode') : 'Per Barcode / Foto'}</button>` : ''}
          </div>
          <div id="invNutrBox" class="flex flex-wrap gap-1.5">${invNutrChipsHtml()}</div>
        </div>
        <div class="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-zinc-800/80">
          <button type="button" onclick="invNutrCancelEdit()" class="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-medium text-zinc-300 transition">${typeof t === 'function' ? t('lg.btnCancel') : 'Abbrechen'}</button>
          <button type="button" onclick="invNutrSaveEdit('${jsKey}')" class="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-xs font-semibold text-zinc-950 transition">${typeof t === 'function' ? t('lg.btnSaveShort') : '✓ Speichern'}</button>
        </div>
      </section>`;
  }

  // Lesemodus (reine Kennzahlen-Ansicht ohne Formular-Inputs)
  const fields = invNutrReadFields(n);
  const stockFactor = (Number(it.currentGrams) || 0) / 100;
  const nutrStock = fields.kcal100 !== null && Number(it.currentGrams) > 0
    ? `Im Bestand: <b class="text-white">${Math.round(fields.kcal100 * stockFactor).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} kcal</b> · Protein ${fmtNum((fields.p100 || 0) * stockFactor, 0)} g · KH ${fmtNum((fields.c100 || 0) * stockFactor, 0)} g · Fett ${fmtNum((fields.f100 || 0) * stockFactor, 0)} g`
    : '';
  const statusBadge = !fields.hasAny
    ? `<span class="px-2 py-0.5 rounded-full bg-zinc-800 border border-border text-[10px] text-zinc-400">${typeof t === 'function' ? t('lg.nutrNotMaintained') : 'Nicht gepflegt'}</span>`
    : (n && n.est
      ? `<span class="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/35 text-[10px] text-sky-300">${typeof t === 'function' ? t('lg.nutrEstBadge') : '≈ Geschätzt'}</span>`
      : (n && n.auto
        ? `<span class="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/35 text-[10px] text-cyan-300">${typeof t === 'function' ? t('lg.nutrAutoBadge') : 'Automatisch'}</span>`
        : ''));
  const readTile = (label, valStr, accent = 'text-white') => `
    <div class="rounded-xl bg-zinc-950/70 border border-zinc-800/80 px-2.5 py-2 min-w-0">
      <div class="text-[10px] uppercase tracking-wide text-zinc-500 truncate">${label}</div>
      <div class="text-sm font-bold ${accent} mt-0.5 truncate">${valStr}</div>
    </div>`;

  const hasPositiveMacroOrKcal = (fields.kcal100 || 0) > 0 || (fields.p100 || 0) > 0 || (fields.c100 || 0) > 0 || (fields.f100 || 0) > 0;
  const srcText = fields.hasAny
    ? (n && n.src
      ? `Quelle: ${invEsc(n.src)}${n.est ? ' (≈ Näherung – wird beim Scan eines ähnlichen Artikels aktualisiert)' : n.auto ? ' (automatisch – bitte prüfen)' : ''}`
      : (typeof t === 'function' ? t('lg.nutrSrcManual') : 'Manuell gepflegt'))
    : (typeof t === 'function' ? t('lg.nutrSrcEmpty') : 'Noch keine Nährwerte hinterlegt. Über „Bearbeiten“ manuell eintragen, online suchen oder per Barcode/Foto übernehmen.');

  return `
    <section class="rounded-2xl bg-card border border-border p-4 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2 min-w-0">
          <span class="text-sm font-semibold text-white">${typeof t === 'function' ? t('lg.nutrReadTitle', { u: invEsc(u) }) : `Nährwerte je 100 ${invEsc(u)}`}</span>
          ${statusBadge}
        </div>
        <button type="button" onclick="invNutrStartEdit('${jsKey}')" class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 shrink-0 transition">${typeof t === 'function' ? t('lg.nutrBtnEdit') : '✎ Bearbeiten'}</button>
      </div>
      ${hasPositiveMacroOrKcal ? invDonutHtml({ kcal100: fields.kcal100 ?? 0, p100: fields.p100 ?? 0, c100: fields.c100 ?? 0, f100: fields.f100 ?? 0 }) : ''}
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        ${readTile(typeof t === 'function' ? t('lg.nutrCalories') : 'Kalorien', fields.kcal100 !== null ? invNutrFmtVal(fields.kcal100, 'kcal', 0) : '–', fields.kcal100 !== null ? 'text-white' : 'text-zinc-500')}
        ${readTile(typeof t === 'function' ? t('lg.donutProtein') : 'Protein', fields.p100 !== null ? invNutrFmtVal(fields.p100, 'g', 1) : '–', fields.p100 !== null ? 'text-sky-300' : 'text-zinc-500')}
        ${readTile(typeof t === 'function' ? t('lg.donutCarbs') : 'Kohlenhydrate', fields.c100 !== null ? invNutrFmtVal(fields.c100, 'g', 1) : '–', fields.c100 !== null ? 'text-cyan-300' : 'text-zinc-500')}
        ${readTile(typeof t === 'function' ? t('lg.donutFat') : 'Fett', fields.f100 !== null ? invNutrFmtVal(fields.f100, 'g', 1) : '–', fields.f100 !== null ? 'text-rose-300' : 'text-zinc-500')}
      </div>
      ${nutrStock ? `<div class="text-[11px] text-zinc-400">${nutrStock}</div>` : ''}
      <div class="text-[11px] text-zinc-500">${srcText}</div>
    </section>`;
}

function invNutrChipsHtml() {
  return invNutrResults.map((r, i) => `<button type="button" onclick="invNutrPick(${i})" class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] text-zinc-200 max-w-full truncate">${invEsc(r.name)} · ${r.kcal100} kcal</button>`).join('');
}

function invNutrSet(key, field, value) {
  const it = state.inventory[key];
  if (!it) return;
  const v = Math.max(0, invNum(value, 0));
  const oldNutr = { kcal100: 0, p100: 0, c100: 0, f100: 0, ...(it.nutr || {}) };
  const nextNutr = { ...oldNutr, [field]: v, src: 'manuell', auto: false };
  delete nextNutr.est; delete nextNutr.estScore; // manuell gepflegte Werte sind keine Näherung mehr und werden nie überschrieben
  const m = typeof matForInvKey === 'function'
    ? matForInvKey(key, it.name, typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g'))
    : null;
  if (m && m.materialType === 'RAW' && typeof matPrepareNutritionUpdate === 'function') {
    matPrepareNutritionUpdate(m, oldNutr, nextNutr, 'manuell', {
      onBeforeCommit: () => {
        it.nutr = nextNutr;
        it.lastUpdated = new Date().toISOString();
      },
      onAfterCommit: info => {
        render();
        if (typeof showToast === 'function' && info && (info.updatedLogs > 0 || info.updatedRecipes > 0 || info.skippedNested > 0)) {
          showToast(matBuildRetroToast(it.name, info));
        }
      },
      onCancel: () => render()
    });
    return;
  }
  it.nutr = nextNutr;
  it.lastUpdated = new Date().toISOString();
  if (m && m.materialType === 'RAW' && typeof matApplyNutrition === 'function') matApplyNutrition(m, it.nutr, 'manuell');
  saveState();
  render();
}

// Artikelstamm explizit sichern (übernimmt ggf. noch fokussierte Eingabe und bestätigt per Toast)
function invSaveItemMaster(key) {
  const act = document.activeElement;
  if (act && typeof act.blur === 'function' && act.tagName && /^(INPUT|SELECT|TEXTAREA)$/.test(act.tagName)) {
    act.blur();
  }
  const it = state.inventory && state.inventory[key];
  if (it) it.lastUpdated = new Date().toISOString();
  saveState();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('lg.masterSaved') : 'Artikelstamm gesichert');
  render();
}

function invNutrPick(i) {
  const r = invNutrResults[i];
  const it = invViewKey && state.inventory[invViewKey];
  if (!r || !it) return;
  const src = `${r.source || 'Datenbank'}: ${r.name}`;
  if (invNutrEditKey === it.foodId && invNutrDraft) {
    invNutrDraft.kcal100 = invNutrInputVal(invNutrOptNum(r.kcal100, 0));
    invNutrDraft.p100 = invNutrInputVal(invNutrOptNum(r.p100, 1));
    invNutrDraft.c100 = invNutrInputVal(invNutrOptNum(r.c100, 1));
    invNutrDraft.f100 = invNutrInputVal(invNutrOptNum(r.f100, 1));
    invNutrDraft.src = src;
    if (r.image) invNutrDraft.image = r.image;
    render();
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('lg.nutrDraftLoaded') : 'Werte in Entwurf übernommen – mit „Speichern“ sichern');
    return;
  }
  const oldNutr = { kcal100: 0, p100: 0, c100: 0, f100: 0, ...(it.nutr || {}) };
  const nextNutr = { kcal100: r.kcal100, p100: r.p100, c100: r.c100, f100: r.f100, src, auto: false };
  const m = typeof matForInvKey === 'function'
    ? matForInvKey(invViewKey, it.name, typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g'))
    : null;
  if (m && m.materialType === 'RAW' && typeof matPrepareNutritionUpdate === 'function') {
    matPrepareNutritionUpdate(m, oldNutr, nextNutr, src, {
      onBeforeCommit: () => {
        it.nutr = nextNutr;
        if (r.image) it.img = r.image;
        it.lastUpdated = new Date().toISOString();
      },
      onAfterCommit: info => {
        render();
        if (typeof showToast === 'function' && info && (info.updatedLogs > 0 || info.updatedRecipes > 0 || info.skippedNested > 0)) {
          showToast(matBuildRetroToast(it.name, info));
        }
      },
      onCancel: () => render()
    });
    return;
  }
  it.nutr = nextNutr;
  if (r.image) it.img = r.image;
  it.lastUpdated = new Date().toISOString();
  if (m && m.materialType === 'RAW' && typeof matApplyNutrition === 'function') matApplyNutrition(m, it.nutr, src);
  saveState();
  render();
}

// Nährwerte aus lokalen Daten, Open Food Facts und USDA suchen (auto = Top-Treffer direkt eintragen)
async function invNutrSearch(key, auto) {
  const it = state.inventory[key];
  if (!it) return;
  const box = document.getElementById('invNutrBox');
  if (box) box.innerHTML = `<span class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('lg.nutrSearching') : 'Suche …'}</span>`;
  let results = [];
  try {
    const clean = String(it.name).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\b\d{8,14}\b/g, '').trim();
    results = (await searchFoodsLive(clean || it.name)) || [];
    if (!results.length && clean !== it.name) results = (await searchFoodsLive(it.name)) || [];
  } catch (e) { results = []; }
  invNutrResults = results.slice(0, 6);
  if (auto && invNutrResults.length && (!it.nutr || it.nutr.est)) {
    const r = invNutrResults[0];
    invSetEstNutr(it, r, `${r.source || 'Datenbank'} (Schätzung): ${r.name}`, Math.min(0.55, Math.max(0.3, invScoreNames(it.name, r.name))));
    if (r.image && !it.img) it.img = r.image;
    saveState();
  }
  if (!invNutrResults.length && !it.nonFood && (!it.nutr || !auto) && typeof invAiNutritionBatch === 'function') {
    const lsKey = typeof GEMINI_KEY_STORAGE === 'string' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key';
    if ((localStorage.getItem(lsKey) || '').trim()) {
      if (box) box.innerHTML = `<span class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('lg.nutrAiEst') : 'KI-Schätzung …'}</span>`;
      try {
        const est = await invAiNutritionBatch([it.name]);
        if (est[it.name] && invSetEstNutr(it, est[it.name], 'KI-Schätzung (Gemini)', 0.45)) {
          saveState();
          if (invViewKey === key && currentTab === 'inventory') { render(); return; }
        }
      } catch (e) {}
    }
  }
  if (invViewKey === key && currentTab === 'inventory') {
    render();
    if (!invNutrResults.length) { const b = document.getElementById('invNutrBox'); if (b) b.innerHTML = `<span class="text-[11px] text-zinc-500">${typeof t === 'function' ? t('lg.nutrNoHits') : 'Keine Treffer – Werte bitte manuell eintragen.'}</span>`; }
  }
}

function invItemToShoppingList(key) {
  const it = state.inventory[key];
  if (!it) return;
  const u = typeof invNormUnit === 'function' ? invNormUnit(it.unit) : (it.unit === 'ml' ? 'ml' : 'g');
  const isDisc = typeof invIsDiscreteUnit === 'function' && invIsDiscreteUnit(u);
  const min = Number(it.minThresholdGrams) || 0;
  const grams = Math.max(1, Math.round(min > 0 ? min * 2 - Math.max(0, it.currentGrams) : (isDisc ? 1 : 500)));
  if (typeof mergeIngredientsIntoShoppingList === 'function') mergeIngredientsIntoShoppingList([{ name: it.name, grams, ...(isDisc ? { unit: u === 'Stk' ? 'Stk.' : u } : {}) }], 'Lager: Nachkauf');
  showToast(typeof t === 'function' ? t('lg.shopAdded', { name: it.name }) : `${it.name} auf die Einkaufsliste gesetzt`);
}

// =====================================================================
// Reporting: Zu-/Abgänge im Zeitverlauf (Menge & Wert), Bestandswert-Verlauf,
// kritische Bestände, Kostentreiber, Verderb und Ladenhüter.
// Alles wird beim Öffnen in einem Durchlauf aus den vorhandenen Daten berechnet.
// =====================================================================
let invRepGran = 'week';   // 'week' (12 Wochen) | 'month' (12 Monate)
let invRepMode = 'value';  // 'value' (Euro) | 'qty' (kg/l)
let invRepView = 'use';    // 'use' (Verbrauch) | 'stock' (Bestand) | 'flow' (Zu-/Abgänge) | 'recipes' (Rezepte)

function invRepSetView(v) {
  const next = ['use', 'stock', 'flow', 'recipes'].includes(v) ? v : 'use';
  if (typeof commitNavTransition === 'function') {
    commitNavTransition(() => {
      if (typeof currentTab !== 'undefined') currentTab = 'inventory';
      invTab = 'stats';
      invRepView = next;
    });
  } else {
    invRepView = next;
    if (typeof persistActiveViewState === 'function') persistActiveViewState('none');
  }
  render();
}

function invRepSet(field, v) {
  if (field === 'gran') invRepGran = v === 'month' ? 'month' : 'week';
  else invRepMode = v === 'qty' ? 'qty' : 'value';
  render();
}

// Alle Bewegungen aller Artikel (vorzeichenbehaftet; Wert = Änderung des Lagerwerts)
function invAllMoves() {
  invEnsureState();
  const out = [];
  state.purchases.forEach(p => (p.items || []).forEach(it => {
    if (it.invKey && Number(it.grams) > 0) out.push({ key: it.invKey, date: p.date, type: 'in_receipt', grams: Number(it.grams), value: Number(it.totalPrice) || 0 });
  }));
  state.invMoves.forEach(m => out.push({ key: m.key, date: m.date, type: m.type, grams: Number(m.grams) || 0, value: Number(m.value) || 0 }));
  state.invWaste.forEach(w => { if (w && !w.isReversed) out.push({ key: w.key, date: w.date, type: w.reason === 'Schwund' ? 'out_shrink' : 'out_waste', grams: -(Number(w.grams) || 0), value: -(Number(w.value) || 0) }); });
  Object.keys(state.logs || {}).forEach(dk => {
    const entries = (state.logs[dk] && state.logs[dk].entries) || [];
    entries.forEach(e => (Array.isArray(e.inv) ? e.inv : []).forEach(b => {
      out.push({ key: b.k, date: dk, type: 'out_consume', grams: -(Number(b.g) || 0), value: -(Number(b.v) || 0) });
    }));
  });
  return out;
}

function invRepWeekStart(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return formatDateStr(d);
}

function invRepBuckets(gran) {
  const list = [];
  const now = new Date();
  if (gran === 'month') {
    for (let i = 11; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const k = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      list.push({ key: k, label: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][dt.getMonth()] });
    }
  } else {
    const cur = new Date(invRepWeekStart(getTodayStr()) + 'T12:00:00');
    for (let i = 11; i >= 0; i--) {
      const dt = new Date(cur);
      dt.setDate(dt.getDate() - i * 7);
      list.push({ key: formatDateStr(dt), label: `${String(dt.getDate()).padStart(2, '0')}.${String(dt.getMonth() + 1).padStart(2, '0')}.` });
    }
  }
  return list;
}

function invRepBucketKey(dateStr, gran) {
  return gran === 'month' ? invMonthKey(dateStr) : invRepWeekStart(dateStr);
}

function invRepFmt(v, mode) {
  return mode === 'qty' ? `${fmtNum(Math.abs(v) / 1000, 1)} kg/l` : invEur(Math.abs(v));
}

function invRenderReport() {
  invEnsureState();
  const gran = invRepGran, mode = invRepMode;
  const moves = invAllMoves();
  const buckets = invRepBuckets(gran);
  const idx = {};
  buckets.forEach((b, i) => { idx[b.key] = i; b.inn = 0; b.out = 0; b.waste = 0; b.delta = 0; });
  const val = m => (mode === 'qty' ? m.grams : m.value);
  const tot = { inn: 0, out: 0, waste: 0, adjust: 0, revalue: 0 };
  const lastConsume = {};
  const periodStart = buckets[0].key;
  const costByKey = {}, wasteByKey = {};
  let after = 0; // Summe aller Änderungen nach dem jeweiligen Bucket (für die Rückrechnung des Bestandswerts)
  moves.forEach(m => {
    if (m.type === 'out_consume' && (!lastConsume[m.key] || m.date > lastConsume[m.key])) lastConsume[m.key] = m.date;
    const bk = invRepBucketKey(m.date, gran);
    const i = idx[bk];
    if (i === undefined) return;
    const v = val(m);
    buckets[i].delta += v;
    if (m.type === 'in_receipt' || m.type === 'in_manual') { buckets[i].inn += v; tot.inn += v; }
    else if (m.type === 'out_consume' || m.type === 'out_manual') { buckets[i].out -= v; tot.out -= v; costByKey[m.key] = (costByKey[m.key] || 0) - m.value; }
    else if (m.type === 'out_waste' || m.type === 'out_shrink') { buckets[i].waste -= v; tot.waste -= v; wasteByKey[m.key] = (wasteByKey[m.key] || 0) - m.value; }
    else if (m.type === 'adjust') tot.adjust += v;
    else if (m.type === 'revalue') tot.revalue += v;
  });

  // Bestandsverlauf rückwärts aus dem aktuellen Stand rekonstruieren
  const items = Object.values(state.inventory);
  const nowTotal = items.reduce((s, it) => s + (mode === 'qty' ? Number(it.currentGrams) || 0 : Number(it.totalValue) || 0), 0);
  const levels = new Array(buckets.length);
  let run = nowTotal;
  for (let i = buckets.length - 1; i >= 0; i--) {
    levels[i] = Math.max(0, run);
    run -= buckets[i].delta;
  }

  // Diagramme
  const maxBar = Math.max(1e-9, ...buckets.map(b => Math.max(b.inn, b.out, b.waste)));
  const bars = buckets.map(b => `
    <div class="flex-1 min-w-0 text-center">
      <div class="h-32 sm:h-40 flex items-end justify-center gap-0.5 sm:gap-1">
        <div class="w-1/3 rounded-t bg-sky-400/80" style="height:${Math.max(b.inn > 0 ? 3 : 0, (b.inn / maxBar) * 100)}%" title="Zugang ${invRepFmt(b.inn, mode)}"></div>
        <div class="w-1/3 rounded-t bg-cyan-400/80" style="height:${Math.max(b.out > 0 ? 3 : 0, (b.out / maxBar) * 100)}%" title="Verbrauch ${invRepFmt(b.out, mode)}"></div>
        <div class="w-1/3 rounded-t bg-rose-400/80" style="height:${Math.max(b.waste > 0 ? 3 : 0, (b.waste / maxBar) * 100)}%" title="Verderb ${invRepFmt(b.waste, mode)}"></div>
      </div>
      <div class="text-[10px] sm:text-xs text-slate-400 mt-1 truncate">${b.label}</div>
    </div>`).join('');
  const lo = Math.min(...levels), hi = Math.max(...levels);
  const span = hi - lo || 1;
  const pts = levels.map((v, i) => `${(i / (levels.length - 1)) * 196 + 2},${36 - ((v - lo) / span) * 30}`).join(' ');
  const levelSvg = `<svg viewBox="0 0 200 40" class="w-full h-24 sm:h-28" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;

  // Kritische Bestände (unter Mindestbestand oder Reichweite <= 7 Tage)
  const since30 = invDaysAgoStr(30);
  const cons30 = {};
  moves.forEach(m => { if (m.type === 'out_consume' && m.date >= since30) cons30[m.key] = (cons30[m.key] || 0) - m.grams; });
  const critical = [];
  items.forEach(it => {
    const below = Number(it.minThresholdGrams) > 0 && it.currentGrams <= it.minThresholdGrams;
    const perDay = (cons30[it.foodId] || 0) / 30;
    const reach = perDay > 0 ? it.currentGrams / perDay : null;
    if (below) critical.push({ it, why: it.currentGrams <= 0 ? (typeof t === 'function' ? t('lg.empty').toLowerCase() : 'leer') : (typeof t === 'function' ? t('lg.repBelowMin') : 'unter Mindestbestand'), rank: 0 });
    else if (reach !== null && reach <= 7) critical.push({ it, why: typeof t === 'function' ? t('lg.repReachDays', { n: Math.max(0, Math.round(reach)) }) : `reicht noch ~${Math.max(0, Math.round(reach))} Tage`, rank: reach });
  });
  critical.sort((a, b) => a.rank - b.rank);

  // Ladenhüter: Bestand mit Wert, seit 30 Tagen nichts verbraucht
  const idle = items
    .filter(it => it.currentGrams > 0 && Number(it.totalValue) > 0 && !(lastConsume[it.foodId] && lastConsume[it.foodId] >= since30))
    .sort((a, b) => b.totalValue - a.totalValue).slice(0, 6);

  const nameOf = k => (state.inventory[k] && state.inventory[k].name) || k;
  const linkRow = (k, right, sub = '') => `
    <button type="button" onclick="invOpenItem('${invEsc(k)}')" class="w-full flex items-center justify-between gap-3 py-3 border-t border-white/[0.06] hover:bg-white/[0.03] px-1 -mx-1 rounded-lg text-left transition-colors">
      <span class="min-w-0 flex-1"><span class="block text-[15px] sm:text-sm font-medium text-zinc-100 leading-snug break-words line-clamp-2 lg:truncate">${invEsc(nameOf(k))}</span>${sub ? `<span class="block text-xs text-slate-400 mt-0.5">${sub}</span>` : ''}</span>
      <span class="text-sm font-semibold tabular-nums text-white shrink-0">${right}</span>
    </button>`;
  const topWaste = Object.entries(wasteByKey).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const card = (title, inner, hint = '') => `
    <section class="rounded-xl bg-card border border-border p-4 w-full space-y-3">
      <div class="flex items-baseline justify-between gap-2"><div class="text-sm font-semibold text-white">${title}</div>${hint ? `<div class="text-xs text-slate-400 shrink-0">${hint}</div>` : ''}</div>
      ${inner}
    </section>`;
  const seg = (field, cur, id, label) => `<button type="button" onclick="invRepSet('${field}', '${id}')" class="flex-1 min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold transition ${cur === id ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'}">${label}</button>`;
  const consumeAndWaste = tot.out + tot.waste;
  const wasteRate = consumeAndWaste > 0 ? Math.round((tot.waste / consumeAndWaste) * 100) : 0;
  const unvalued = items.filter(it => it.currentGrams > 0 && !(Number(it.totalValue) > 0)).length;
  const estimated = items.filter(it => invIsEstimated(it)).length;
  const perLabel = gran === 'month' ? (typeof t === 'function' ? t('lg.rep12Months') : 'letzte 12 Monate') : (typeof t === 'function' ? t('lg.rep12Weeks') : 'letzte 12 Wochen');

  // ---- Eine Reporting-Seite, vier Ansichten: Verbrauch · Bestand · Zu-/Abgänge · Rezepte ----
  const mr = typeof matRepSections === 'function' ? matRepSections(card, periodStart, perLabel) : null;
  const view = ['use', 'stock', 'flow', 'recipes'].includes(invRepView) ? invRepView : 'use';
  const viewBtn = (id, label, sub) => `<button type="button" onclick="invRepSetView('${id}')" class="shrink-0 flex-1 min-w-[88px] min-h-[42px] px-3 py-2 rounded-lg text-center transition ${view === id ? 'bg-cyan-500 text-zinc-950' : 'text-zinc-400 hover:text-white'}"><span class="block text-xs font-semibold whitespace-nowrap">${label}</span><span class="block text-[10px] whitespace-nowrap ${view === id ? 'text-zinc-800' : 'text-slate-400'}">${sub}</span></button>`;
  const unvaluedNote = (unvalued || estimated) ? `<p class="text-xs text-slate-400">${unvalued ? `${unvalued} Artikel unbewertet` : ''}${unvalued && estimated ? ' · ' : ''}${estimated ? `${estimated} Artikel mit geschätztem Preis (werden beim nächsten Bon korrigiert)` : ''}.</p>` : '';

  const cardFlow = card(typeof t === 'function' ? t('lg.repFlowTitle') : 'Zugänge vs. Abgänge', `
        <div class="flex gap-1">${bars}</div>
        <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300 tabular-nums"><span><span class="text-sky-400">■</span> ${typeof t === 'function' ? t('lg.repIn') : 'Zugang'} ${invRepFmt(tot.inn, mode)}</span><span><span class="text-cyan-400">■</span> ${typeof t === 'function' ? t('lg.repOut') : 'Verbrauch'} ${invRepFmt(tot.out, mode)}</span><span><span class="text-rose-400">■</span> ${typeof t === 'function' ? t('lg.repWaste') : 'Verderb'} ${invRepFmt(tot.waste, mode)}</span></div>
        <div class="text-xs text-slate-400 tabular-nums">Inventur-Korrekturen ${tot.adjust >= 0 ? '+' : '−'}${invRepFmt(tot.adjust, mode)}${mode === 'value' ? ` · Neubewertungen ${tot.revalue >= 0 ? '+' : '−'}${invRepFmt(tot.revalue, mode)}` : ''} · Verderbquote ${wasteRate} %`, perLabel);
  const cardWaste = card(typeof t === 'function' ? t('lg.repWasteTitle') : 'Verderb nach Artikel', topWaste.length ? topWaste.map(([k, v]) => linkRow(k, '−' + invEur(v))).join('') : `<p class="text-xs text-slate-400">${typeof t === 'function' ? t('lg.repNoWaste') : 'Kein Verderb im Zeitraum.'}</p>`, perLabel);
  const cardLevel = card(mode === 'qty' ? (typeof t === 'function' ? t('lg.repLevelQty') : 'Bestandsmenge im Verlauf') : (typeof t === 'function' ? t('lg.repLevelVal') : 'Lagerwert im Verlauf'), `
        ${levelSvg}
        <div class="text-xs sm:text-sm text-slate-300 tabular-nums">Aktuell <b class="text-white">${invRepFmt(nowTotal, mode)}</b> · Spanne ${invRepFmt(lo, mode)} – ${invRepFmt(hi, mode)}</div>
        <div class="text-xs text-slate-400">Aus den gebuchten Bewegungen rückgerechnet. Frühere manuelle Zugänge und Inventuren fehlen im Journal.</div>`, perLabel);
  const cardCritical = card(typeof t === 'function' ? t('lg.repCritTitle') : 'Kritische Bestände', critical.length ? `
        ${critical.slice(0, 8).map(c => linkRow(c.it.foodId, invFmtGrams(c.it.currentGrams, c.it.unit), c.why)).join('')}
        <button type="button" onclick="invLowStockToShoppingList()" class="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 font-semibold text-xs transition">${uiIcon('cart', 'w-4 h-4')}${typeof t === 'function' ? t('lg.repRestockBtn') : 'Nachkauf auf die Einkaufsliste'}</button>`
        : `<p class="text-xs text-slate-400">${typeof t === 'function' ? t('lg.repCritOk') : 'Alles im grünen Bereich. Für Warnungen bei den Artikeln einen Mindestbestand setzen.'}</p>`);
  const cardIdle = card(typeof t === 'function' ? t('lg.repIdleTitle') : 'Ladenhüter', idle.length ? idle.map(it => linkRow(it.foodId, invEur(it.totalValue), lastConsume[it.foodId] ? `zuletzt verbraucht ${lastConsume[it.foodId].split('-').reverse().join('.')}` : (typeof t === 'function' ? t('lg.repNeverUsed') : 'nie verbraucht'))).join('') : `<p class="text-xs text-slate-400">${typeof t === 'function' ? t('lg.repIdleOk') : 'Kein gebundenes Kapital ohne Verbrauch.'}</p>`, typeof t === 'function' ? t('lg.repIdleSub') : 'seit 30 Tagen unbewegt');

  const rorCard = typeof rorRenderCard === 'function' ? rorRenderCard() : '';
  const kpiStrip = `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
      <div class="rounded-xl bg-card border border-border p-4">
        <div class="text-xs text-slate-400">Aktueller Lagerwert</div>
        <div class="text-2xl font-bold tabular-nums text-white mt-1">${invRepFmt(nowTotal, mode)}</div>
        <div class="text-xs text-slate-400 mt-1">${items.filter(it => Number(it.currentGrams) > 0).length} Artikel auf Lager</div>
      </div>
      <div class="rounded-xl bg-card border border-border p-4">
        <div class="text-xs text-slate-400">Zugänge (${perLabel})</div>
        <div class="text-2xl font-bold tabular-nums text-sky-300 mt-1">${invRepFmt(tot.inn, mode)}</div>
        <div class="text-xs text-slate-400 mt-1">${mode === 'value' ? 'Einkäufe & Zugänge' : 'Menge gesamt'}</div>
      </div>
      <div class="rounded-xl bg-card border border-border p-4">
        <div class="text-xs text-slate-400">Verbrauch (${perLabel})</div>
        <div class="text-2xl font-bold tabular-nums text-cyan-300 mt-1">${invRepFmt(tot.out, mode)}</div>
        <div class="text-xs text-slate-400 mt-1">Verderbquote ${wasteRate} %</div>
      </div>
      <div class="rounded-xl bg-card border border-border p-4">
        <div class="text-xs text-slate-400">Kritische Bestände</div>
        <div class="text-2xl font-bold tabular-nums ${critical.length ? 'text-amber-300' : 'text-emerald-300'} mt-1">${critical.length}</div>
        <div class="text-xs text-slate-400 mt-1">${idle.length} Ladenhüter (&gt; 30 Tage)</div>
      </div>
    </div>`;

  let body;
  if (view === 'use') {
    body = mr
      ? `${mr.period}
         ${rorCard}
         <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
           <div class="lg:col-span-8 min-w-0">${mr.daily}</div>
           <div class="lg:col-span-4 min-w-0 space-y-4 lg:space-y-5">${mr.co2 || ''}${mr.top}</div>
         </div>
         <p class="text-xs text-slate-400">Aus den Materialbelegen (feste Ist-Werte zum Buchungszeitpunkt). Stornierte Belege und Vorkochen zählen nicht als Verbrauch.</p>`
      : `${rorCard}<p class="text-xs text-slate-400">${typeof t === 'function' ? t('lg.repUnloaded') : 'Materialstamm nicht geladen.'}</p>`;
  } else if (view === 'recipes') {
    body = `<div class="space-y-4">${rorCard}${mr ? mr.recipes : ''}</div>`;
  } else if (view === 'stock') {
    body = `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        <div class="lg:col-span-12 min-w-0">${cardLevel}</div>
        <div class="lg:col-span-6 min-w-0">${mr ? mr.stock : ''}</div>
        <div class="lg:col-span-6 min-w-0 space-y-4 lg:space-y-5">${cardCritical}${cardIdle}</div>
      </div>${unvaluedNote}`;
  } else {
    body = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="flex gap-1 bg-zinc-900 border border-border rounded-xl p-1">${seg('gran', gran, 'week', typeof t === 'function' ? t('lg.repWeeks') : 'Wochen')}${seg('gran', gran, 'month', typeof t === 'function' ? t('lg.repMonths') : 'Monate')}</div>
        <div class="flex gap-1 bg-zinc-900 border border-border rounded-xl p-1">${seg('mode', mode, 'value', typeof t === 'function' ? t('lg.repValEur') : 'Wert €')}${seg('mode', mode, 'qty', typeof t === 'function' ? t('lg.repQty') : 'Menge')}</div>
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        <div class="lg:col-span-12 min-w-0">${cardFlow}</div>
        <div class="lg:col-span-8 min-w-0">${mr ? mr.balance : ''}</div>
        <div class="lg:col-span-4 min-w-0">${cardWaste}</div>
      </div>`;
  }

  return `
    <div class="space-y-4">
      <div class="flex items-center gap-1.5 bg-zinc-900 border border-border rounded-xl p-1 overflow-x-auto no-scrollbar flex-nowrap">
        ${viewBtn('use', typeof t === 'function' ? t('lg.repTabUse') : 'Verbrauch', typeof t === 'function' ? t('lg.repTabUseSub') : 'Tag · Zutaten')}${viewBtn('stock', typeof t === 'function' ? t('lg.repTabStock') : 'Bestand', typeof t === 'function' ? t('lg.repTabStockSub') : 'Wert · Warnungen')}${viewBtn('flow', typeof t === 'function' ? t('lg.repTabFlow') : 'Zu/Abgang', typeof t === 'function' ? t('lg.repTabFlowSub') : 'Verlauf · Saldo')}${viewBtn('recipes', typeof t === 'function' ? t('lg.repTabRecipes') : 'Rezepte', typeof t === 'function' ? t('lg.repTabRecipesSub') : 'Kosten')}
      </div>
      ${kpiStrip}
      ${body}
    </div>`;
}


// =====================================================================
// Zentrale Wartungs- & Datenpflege-Ansicht (2-Tap-Einstieg)
// Bündelt alle Stamm-, Qualitäts-, Bereinigungs- und Massenpflege-Tools
// an einem Ort mit kompakten Status-Badges.
// =====================================================================
function invOpenMaintenance() {
  if (typeof invEnabled === 'function' && !invEnabled()) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('lg.invDisabled') : 'Die Warenwirtschaft ist deaktiviert.');
    return;
  }
  if (typeof closeModal === 'function') { try { closeModal(); } catch (_) {} }
  invSetTab('maintenance');
}

function invMaintJumpToFilter(filterId) {
  if (typeof matDirFilter !== 'undefined') matDirFilter = filterId || 'all';
  invSetTab('stock');
}

function invMaintOpenOverview() {
  invOverviewOpen = true;
  if (typeof invOpenCategoryModal === 'function' && !Object.keys(state.inventory || {}).length) {
    invOpenCategoryModal();
    return;
  }
  const body = document.getElementById('invMaintOverviewHost');
  if (body) {
    body.classList.toggle('hidden');
    if (!body.classList.contains('hidden')) body.innerHTML = invRenderOverview();
    return;
  }
  invSetTab('stock');
}

function invMaintCountMissingArticleNos() {
  if (!state || !Array.isArray(state.materials)) return 0;
  const norm = typeof matNormalizeArticleNo === 'function' ? matNormalizeArticleNo : (v => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; });
  const used = new Set();
  let missing = 0;
  state.materials.forEach(m => {
    if (!m || m._awaitingServerArticleNo || (m._syncStatus === 'pending' && m.articleNo === null)) return;
    const n = norm(m.articleNo ?? m.article_no);
    if (n === null || used.has(n)) missing++;
    else used.add(n);
  });
  return missing;
}

function invMaintCountOrphans() {
  if (!state || !state.inventory || typeof state.inventory !== 'object') return 0;
  const slugFn = typeof matSlug === 'function' ? matSlug : (s => String(s || '').toLowerCase());
  const usedKeys = new Set();
  const mergedSlugs = new Set();
  (state.materials || []).forEach(m => {
    if (!m) return;
    if (m.invKey) usedKeys.add(m.invKey);
    if (m.materialType === 'RAW' && m.name) {
      usedKeys.add(slugFn(m.name));
      (m.aliases || []).forEach(a => { if (a) mergedSlugs.add(a); });
    }
  });
  let count = 0;
  Object.keys(state.inventory).forEach(k => {
    if (usedKeys.has(k)) return;
    const it = state.inventory[k];
    if (!it || Number(it.currentGrams) > 0) return;
    if (!mergedSlugs.has(slugFn(it.name || k))) return;
    count++;
  });
  return count;
}

async function invMaintFixArticleNos() {
  const missing = invMaintCountMissingArticleNos();
  if (!missing) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('lg.maintArtNoOk') : 'Alle Artikelnummern sind vollständig.');
    return;
  }
  const ok = typeof showConfirmDialogAsync === 'function'
    ? await showConfirmDialogAsync({
        title: typeof t === 'function' ? t('lg.maintArtNoConfirmTitle') : 'Fehlende Artikelnummern zuweisen?',
        message: typeof t === 'function' ? t('lg.maintArtNoConfirmMsg', { n: missing }) : `Für ${missing} Materialien ohne gültige article_no werden neue, eindeutige Nummern vergeben. Bestehende Nummern bleiben unverändert.`,
        confirmLabel: typeof t === 'function' ? t('lg.maintArtNoFix') : 'Jetzt zuweisen'
      })
    : true;
  if (!ok) return;
  if (typeof matEnsureArticleNos === 'function') matEnsureArticleNos(state);
  if (typeof saveState === 'function') saveState();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('lg.maintArtNoDone', { n: missing }) : `${missing} Artikelnummern zugewiesen.`);
  render();
}

async function invMaintCleanupOrphans() {
  const n = invMaintCountOrphans();
  if (!n) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('lg.maintOrphansOk') : 'Keine verwaisten Reste vorhanden.');
    return;
  }
  const ok = typeof showConfirmDialogAsync === 'function'
    ? await showConfirmDialogAsync({
        title: typeof t === 'function' ? t('lg.maintOrphansConfirmTitle') : 'Verwaiste Lagerreste bereinigen?',
        message: typeof t === 'function' ? t('lg.maintOrphansConfirmMsg', { n }) : `${n} leere, verwaiste Alt-Einträge (0 Bestand, bereits zusammengeführt) werden entfernt.`,
        confirmLabel: typeof t === 'function' ? t('lg.btnReset') : 'Bereinigen'
      })
    : true;
  if (!ok) return;
  if (typeof matCleanupOrphanInv === 'function') matCleanupOrphanInv(state);
  if (typeof saveState === 'function') saveState();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('lg.maintOrphansDone', { n }) : `${n} verwaiste Einträge bereinigt.`);
  render();
}

function invMaintStats() {
  const _safeLen = (fn) => { try { const r = fn(); return Array.isArray(r) ? r.length : (Number(r) || 0); } catch (_) { return 0; } };
  const invList = Object.values((state && state.inventory) || {});
  const activeInv = invList.filter(it => it && (typeof invIsActiveItem !== 'function' || invIsActiveItem(it)));
  let catsCount = 0;
  try {
    if (typeof invSyncCategories === 'function') invSyncCategories();
    if (typeof INV_CATEGORIES !== 'undefined' && Array.isArray(INV_CATEGORIES)) catsCount = INV_CATEGORIES.length;
  } catch (_) {}
  const noCat = activeInv.filter(it => !it.cat && !it.category).length;
  const missingArtNo = invMaintCountMissingArticleNos();
  const orphans = invMaintCountOrphans();
  const unvalued = typeof invUnvaluedItems === 'function' ? _safeLen(() => invUnvaluedItems()) : 0;
  const priceUnvalued = typeof matPriceListUnvalued === 'function' ? _safeLen(() => matPriceListUnvalued()) : unvalued;
  const priceMissingApprox = typeof matPriceMissing === 'function' ? _safeLen(() => matPriceMissing(true)) : 0;
  const missingEan = typeof matEanMissing === 'function' ? _safeLen(() => matEanMissing()) : 0;
  const missingNutr = typeof matNutrMissing === 'function' ? _safeLen(() => matNutrMissing()) : 0;
  const dupes = typeof mdFindDuplicates === 'function' ? _safeLen(() => mdFindDuplicates()) : 0;
  const recipeGaps = typeof mcFindGaps === 'function' ? _safeLen(() => mcFindGaps()) : 0;
  let phStats = { meds: 0, supps: 0, expired: 0, soon: 0, reorder: 0, alerts: 0 };
  try {
    if (typeof phPharmacyStats === 'function') {
      const p = phPharmacyStats();
      if (p && typeof p === 'object') phStats = p;
    }
  } catch (_) {}
  const lowStock = activeInv.filter(it => Number(it.minThresholdGrams) > 0 && Number(it.currentGrams) <= Number(it.minThresholdGrams)).length;
  const archived = invList.filter(it => it && it.archived === true && it.is_deleted !== true).length;
  const trash = invList.filter(it => it && it.is_deleted === true).length;
  const schemaV = Number(state && state.schemaVersion) || 1;
  const schemaPending = typeof MAT_SCHEMA_VERSION !== 'undefined' && schemaV < MAT_SCHEMA_VERSION;
  const matCount = Array.isArray(state && state.materials) ? state.materials.length : 0;
  const totalOpen = missingArtNo + orphans + dupes + recipeGaps + missingEan + missingNutr + unvalued + phStats.alerts + (schemaPending ? 1 : 0);
  return {
    catsCount, noCat, missingArtNo, orphans, unvalued, priceUnvalued, priceMissingApprox,
    missingEan, missingNutr, dupes, recipeGaps, phStats, lowStock, archived, trash,
    schemaV, schemaPending, matCount, totalOpen
  };
}

function invMaintCardHtml({ icon, title, desc, badge, badgeTone = 'muted', onclick, disabled = false, rightLabel = '' }) {
  const toneCls = {
    warn: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
    danger: 'bg-rose-500/15 border-rose-500/35 text-rose-300',
    ok: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
    info: 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300',
    muted: 'bg-zinc-900 border-border text-zinc-400'
  }[badgeTone] || 'bg-zinc-900 border-border text-zinc-400';
  return `
    <button type="button" onclick="${onclick}" ${disabled ? 'disabled' : ''}
      class="w-full text-left rounded-2xl bg-card hover:bg-cardHover disabled:opacity-50 border border-border p-3.5 flex items-center gap-3 transition">
      <span class="w-9 h-9 shrink-0 rounded-xl bg-zinc-900 border border-border flex items-center justify-center text-cyan-400">${uiIcon(icon, 'w-4 h-4')}</span>
      <span class="min-w-0 flex-1">
        <span class="flex items-center gap-2 flex-wrap">
          <span class="text-sm font-semibold text-white leading-tight">${title}</span>
          ${badge ? `<span class="px-1.5 py-0.5 rounded-md border text-[10px] font-semibold leading-none whitespace-nowrap ${toneCls}">${badge}</span>` : ''}
        </span>
        <span class="block text-[11px] text-zinc-400 leading-snug mt-0.5">${desc}</span>
      </span>
      <span class="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400">
        ${rightLabel ? `<span class="hidden sm:inline">${rightLabel}</span>` : ''}
        ${uiIcon('chevron', 'w-4 h-4')}
      </span>
    </button>`;
}

function invRenderMaintenance() {
  const s = invMaintStats();
  const _t = (k, p, fb) => typeof t === 'function' ? t(k, p) : fb;
  const section = (title, items) => {
    const html = items.filter(Boolean).join('');
    if (!html) return '';
    return `
      <section class="space-y-2">
        <h3 class="text-[11px] font-bold uppercase tracking-wider text-zinc-400 px-1">${title}</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${html}</div>
      </section>`;
  };

  const masterCards = [
    invMaintCardHtml({
      icon: 'folder',
      title: _t('lg.maintCats', null, 'Kategorien verwalten'),
      desc: _t('lg.maintCatsDesc', null, 'Eigene &amp; eingebaute Kategorien, Farben und Symbole pflegen.'),
      badge: s.noCat > 0 ? _t('lg.maintNoCatsMissing', { n: s.noCat }, `${s.noCat} ohne Kategorie`) : _t('lg.maintCatsBadge', { n: s.catsCount }, `${s.catsCount} Kat.`),
      badgeTone: s.noCat > 0 ? 'info' : 'muted',
      onclick: 'invOpenCategoryModal()'
    }),
    invMaintCardHtml({
      icon: 'box',
      title: _t('lg.maintOverview', null, 'Bestand nach Kategorie'),
      desc: _t('lg.maintOverviewDesc', null, 'Verteilung nach Wert oder Menge als Übersicht öffnen.'),
      badge: s.catsCount ? _t('lg.maintCatsBadge', { n: s.catsCount }, `${s.catsCount} Kat.`) : '',
      badgeTone: 'muted',
      onclick: 'invMaintOpenOverview()'
    }),
    typeof matStartEanCreate === 'function' ? invMaintCardHtml({
      icon: 'camera',
      title: _t('lg.maintEanCreate', null, 'Artikel per EAN anlegen'),
      desc: _t('lg.maintEanCreateDesc', null, 'Neuen Stammsatz direkt über Barcode oder Suche erfassen.'),
      onclick: 'matStartEanCreate()'
    }) : '',
    invMaintCardHtml({
      icon: 'tag',
      title: _t('lg.maintArtNo', null, 'Artikelnummern (article_no)'),
      desc: _t('lg.maintArtNoDesc', null, 'Fehlende oder kollidierende Nummern deterministisch vergeben.'),
      badge: s.missingArtNo > 0 ? _t('lg.maintArtNoMiss', { n: s.missingArtNo }, `${s.missingArtNo} fehlen`) : _t('lg.maintArtNoOk', null, 'Vollständig'),
      badgeTone: s.missingArtNo > 0 ? 'warn' : 'ok',
      rightLabel: s.missingArtNo > 0 ? _t('lg.maintArtNoFix', null, 'Jetzt zuweisen') : '',
      onclick: 'invMaintFixArticleNos()'
    })
  ];

  const qualityCards = [
    typeof mdOpen === 'function' ? invMaintCardHtml({
      icon: 'search',
      title: _t('lg.maintDupes', null, 'Dubletten prüfen'),
      desc: _t('lg.maintDupesDesc', null, 'Ähnliche Rohwaren lokal vergleichen und sauber zusammenführen.'),
      badge: s.dupes > 0 ? _t('lg.maintBadgePairs', { n: s.dupes }, `${s.dupes} Paare`) : _t('lg.maintDone', null, 'OK'),
      badgeTone: s.dupes > 0 ? 'warn' : 'ok',
      onclick: 'mdOpen()'
    }) : '',
    typeof mdOpenHarmonize === 'function' ? invMaintCardHtml({
      icon: 'link',
      title: _t('lg.maintHarmonize', null, 'Artikel harmonisieren'),
      desc: _t('lg.maintHarmonizeDesc', null, 'Zwei Artikel gezielt zusammenlegen (Verlauf &amp; Alias bleiben erhalten).'),
      onclick: 'mdOpenHarmonize()'
    }) : '',
    typeof mcOpen === 'function' ? invMaintCardHtml({
      icon: 'receipt',
      title: _t('lg.maintRecipeCheck', null, 'Rezept-Stammsätze prüfen'),
      desc: _t('lg.maintRecipeCheckDesc', null, 'Fehlende Rohwaren-Stammsätze oder Lagerartikel für Rezepte finden.'),
      badge: s.recipeGaps > 0 ? _t('lg.maintBadgeGaps', { n: s.recipeGaps }, `${s.recipeGaps} Lücken`) : _t('lg.maintDone', null, 'OK'),
      badgeTone: s.recipeGaps > 0 ? 'warn' : 'ok',
      onclick: 'mcOpen()'
    }) : '',
    typeof matEanOpenBatch === 'function' ? invMaintCardHtml({
      icon: 'barcode',
      title: _t('lg.maintEanBatch', null, 'Fehlende Barcodes (EAN) suchen'),
      desc: _t('lg.maintEanBatchDesc', null, 'Produkte ohne EAN in Stapelverarbeitung abgleichen.'),
      badge: s.missingEan > 0 ? _t('lg.maintBadgeMissing', { n: s.missingEan }, `${s.missingEan} fehlen`) : _t('lg.maintDone', null, 'OK'),
      badgeTone: s.missingEan > 0 ? 'info' : 'ok',
      onclick: 'matEanOpenBatch()'
    }) : '',
    typeof matNutrFillRun === 'function' ? invMaintCardHtml({
      icon: 'sparkles',
      title: _t('lg.maintNutrFill', null, 'Fehlende Nährwerte per KI ergänzen'),
      desc: _t('lg.maintNutrFillDesc', null, 'Lebensmittel ohne Makros automatisch vervollständigen.'),
      badge: s.missingNutr > 0 ? _t('lg.maintBadgeMissing', { n: s.missingNutr }, `${s.missingNutr} fehlen`) : _t('lg.maintDone', null, 'OK'),
      badgeTone: s.missingNutr > 0 ? 'info' : 'ok',
      disabled: typeof matNutrBusy !== 'undefined' && !!matNutrBusy,
      onclick: 'matNutrFillRun(false)'
    }) : '',
    s.phStats.meds > 0 || s.phStats.alerts > 0 ? invMaintCardHtml({
      icon: 'pill',
      title: _t('lg.maintPharm', null, 'Hausapotheke &amp; Ablaufdaten'),
      desc: _t('lg.maintPharmDesc', null, 'Abgelaufene, bald ablaufende oder nachzubestellende Medikamente.'),
      badge: s.phStats.alerts > 0 ? _t('lg.maintPharmAlert', { n: s.phStats.alerts }, `${s.phStats.alerts} Hinweise`) : _t('lg.maintPharmOk', null, 'Keine Warnungen'),
      badgeTone: s.phStats.expired > 0 ? 'danger' : (s.phStats.alerts > 0 ? 'warn' : 'ok'),
      onclick: "invMaintJumpToFilter('pharmacy')"
    }) : ''
  ];

  const cleanupCards = [
    typeof matPriceBatchOpen === 'function' ? invMaintCardHtml({
      icon: 'euro',
      title: _t('lg.maintPriceBatch', null, 'KI-Preisermittlung &amp; Plausibilität'),
      desc: _t('lg.maintPriceBatchDesc', null, 'Unbewertete oder auffällige Preise im Stapel prüfen und setzen.'),
      badge: s.priceUnvalued > 0 ? _t('lg.maintBadgeOpen', { n: s.priceUnvalued }, `${s.priceUnvalued} offen`) : _t('lg.maintDone', null, 'OK'),
      badgeTone: s.priceUnvalued > 0 ? 'info' : 'ok',
      onclick: 'matPriceBatchOpen()'
    }) : '',
    typeof matPriceFillRun === 'function' && s.priceMissingApprox > 0 ? invMaintCardHtml({
      icon: 'euro',
      title: _t('lg.maintPriceApprox', null, 'Schnelle Näherungspreise'),
      desc: _t('lg.maintPriceApproxDesc', null, 'Schätzpreise (≈) für Rezepte ohne echten Bon-Preis ergänzen.'),
      badge: s.priceMissingApprox > 0 ? _t('lg.maintBadgeMissing', { n: s.priceMissingApprox }, `${s.priceMissingApprox} fehlen`) : _t('lg.maintDone', null, 'OK'),
      badgeTone: 'muted',
      disabled: typeof matPriceBusy !== 'undefined' && !!matPriceBusy,
      onclick: 'matPriceFillRun(true)'
    }) : '',
    typeof invOpenBackfill === 'function' && s.unvalued > 0 ? invMaintCardHtml({
      icon: 'euro',
      title: _t('lg.maintBackfill', null, 'Unbewertete Artikel bewerten'),
      desc: _t('lg.maintBackfillDesc', null, 'Fehlende Bestandswerte nachträglich erfassen.'),
      badge: _t('lg.maintBadgeOpen', { n: s.unvalued }, `${s.unvalued} offen`),
      badgeTone: 'warn',
      onclick: 'invOpenBackfill()'
    }) : '',
    typeof invLowStockToShoppingList === 'function' ? invMaintCardHtml({
      icon: 'cart',
      title: _t('lg.maintLowShop', null, 'Niedrigen Bestand auf Einkaufsliste'),
      desc: _t('lg.maintLowShopDesc', null, 'Alle Artikel unter Mindestbestand auf die Einkaufsliste setzen.'),
      badge: s.lowStock > 0 ? _t('lg.maintBadgeLow', { n: s.lowStock }, `${s.lowStock} niedrig`) : _t('lg.maintDone', null, 'OK'),
      badgeTone: s.lowStock > 0 ? 'warn' : 'muted',
      onclick: 'invLowStockToShoppingList()'
    }) : '',
    invMaintCardHtml({
      icon: 'check',
      title: _t('lg.maintOrphans', null, 'Verwaiste Lagerreste bereinigen'),
      desc: _t('lg.maintOrphansDesc', null, 'Leere Alt-Einträge ohne Bestand nach Zusammenführungen entfernen.'),
      badge: s.orphans > 0 ? _t('lg.maintBadgeOpen', { n: s.orphans }, `${s.orphans} offen`) : _t('lg.maintOrphansOk', null, 'Keine Reste'),
      badgeTone: s.orphans > 0 ? 'warn' : 'ok',
      onclick: 'invMaintCleanupOrphans()'
    }),
    invMaintCardHtml({
      icon: 'folder',
      title: _t('lg.maintArchive', null, 'Archiv'),
      desc: _t('lg.maintArchiveDesc', null, 'Archivierte Artikel ansehen oder wiederherstellen.'),
      badge: s.archived > 0 ? String(s.archived) : '0',
      badgeTone: 'muted',
      onclick: "invMaintJumpToFilter('archived')"
    }),
    invMaintCardHtml({
      icon: 'trash',
      title: _t('lg.maintTrash', null, 'Papierkorb'),
      desc: _t('lg.maintTrashDesc', null, 'Gelöschte Artikel wiederherstellen oder endgültig löschen.'),
      badge: s.trash > 0 ? String(s.trash) : '0',
      badgeTone: s.trash > 0 ? 'danger' : 'muted',
      onclick: "invMaintJumpToFilter('trash')"
    })
  ];

  const statusFooter = `
    <div class="rounded-2xl bg-card border ${s.schemaPending ? 'border-amber-500/40' : 'border-border'} p-3.5 flex flex-wrap items-center justify-between gap-2.5">
      <div class="min-w-0">
        <div class="text-xs font-semibold text-white">${_t('lg.maintStatus', null, 'Materialstamm-Status &amp; Backup')}</div>
        <div class="text-[11px] ${s.schemaPending ? 'text-amber-300' : 'text-zinc-400'}">${_t('lg.maintStatusDesc', { v: s.schemaV, n: s.matCount }, `Schema v${s.schemaV} · ${s.matCount} Materialien`)}</div>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        ${s.schemaPending && typeof matUiMigrate === 'function' ? `<button type="button" onclick="matUiMigrate()" class="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-[11px] font-semibold transition">${_t('lg.maintMigrateBtn', null, 'Migrieren')}</button>` : ''}
        ${typeof matDownloadBackup === 'function' ? `<button type="button" onclick="matDownloadBackup()" class="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-[11px] font-semibold inline-flex items-center gap-1.5 transition">${uiIcon('download', 'w-3.5 h-3.5')}<span>${_t('lg.maintBackupBtn', null, 'Backup')}</span></button>` : ''}
      </div>
    </div>`;

  return `
    <div class="space-y-4">
      <div class="rounded-2xl bg-card border border-border p-3.5 flex items-center justify-between gap-3 flex-wrap">
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h3 class="text-base font-bold text-white">${_t('lg.maintTitle', null, 'Wartung &amp; Datenpflege')}</h3>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${s.totalOpen > 0 ? 'bg-amber-500/15 border-amber-500/35 text-amber-300' : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'}">
              ${s.totalOpen > 0 ? _t('lg.maintOpenCount', { n: s.totalOpen }, `${s.totalOpen} offen`) : _t('lg.maintAllGood', null, 'Alles sauber')}
            </span>
          </div>
          <p class="text-xs text-zinc-400 mt-0.5">${_t('lg.maintSubtitle', null, 'Stammdaten, Datenqualität und Bereinigung an einem Ort.')}</p>
        </div>
        <button type="button" onclick="invSetTab('stock')" class="shrink-0 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 hover:text-white transition">${_t('lg.maintBackToStock', null, 'Zur Artikelliste')}</button>
      </div>
      <div id="invMaintOverviewHost" class="hidden"></div>
      ${section(_t('lg.maintSecMaster', null, 'Stammdaten &amp; Strukturen'), masterCards)}
      ${section(_t('lg.maintSecQuality', null, 'Datenqualität &amp; Dubletten'), qualityCards)}
      ${section(_t('lg.maintSecCleanup', null, 'Massenpflege &amp; Bereinigung'), cleanupCards)}
      ${statusFooter}
    </div>`;
}

// ---------- Dynamische Spaltenauswahl (ALV-Layout) für Pantry -> Items & Docs ----------
const PANTRY_COL_STORAGE_KEYS = {
  items: 'fuel_and_flow_pantry_cols_items_v1',
  docs: 'fuel_and_flow_pantry_cols_docs_v1'
};
const PANTRY_COL_WIDTH_STORAGE_KEYS = {
  items: 'fuel_and_flow_pantry_col_widths_items_v1',
  docs: 'fuel_and_flow_pantry_col_widths_docs_v1'
};
const _pantryColLiveWidths = { items: {}, docs: {} };
let _pantryColMeasureCanvas = null;
let _pantryColSuppressClickUntil = 0;

const _pcDash = () => '<span class="text-slate-500">—</span>';

function _pcEsc(v) {
  return typeof invEsc === 'function' ? invEsc(String(v)) : String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function _pcFmtText(v, opts) {
  if (v === null || v === undefined) return _pcDash();
  const s = String(v).trim();
  if (!s) return _pcDash();
  const cls = (opts && opts.mono) ? 'font-mono text-xs text-slate-300' : 'text-xs text-slate-300';
  return `<span class="${cls} truncate" title="${_pcEsc(s)}">${_pcEsc(s)}</span>`;
}

function _pcFmtBool(v) {
  if (v === null || v === undefined) return _pcDash();
  return v
    ? '<span class="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-semibold text-emerald-300">Ja</span>'
    : '<span class="text-xs text-slate-500">Nein</span>';
}

function _pcFmtNum(v, suffix = '', dec = 2) {
  if (v === null || v === undefined || v === '') return _pcDash();
  const n = Number(v);
  if (!Number.isFinite(n)) return _pcDash();
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
  const txt = n.toLocaleString(loc, { maximumFractionDigits: dec });
  return `<span class="tabular-nums text-xs text-slate-300">${_pcEsc(txt)}${suffix ? ` ${_pcEsc(suffix)}` : ''}</span>`;
}

function _pcFmtDate(v) {
  if (v === null || v === undefined || v === '') return _pcDash();
  const s = String(v).trim();
  if (!s) return _pcDash();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `<span class="tabular-nums text-xs text-slate-300">${m[3]}.${m[2]}.${m[1]}</span>`;
  const dt = new Date(s);
  if (!Number.isNaN(dt.getTime())) {
    const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
    return `<span class="tabular-nums text-xs text-slate-300">${dt.toLocaleDateString(loc)}</span>`;
  }
  return _pcFmtText(s);
}

function _pcFmtDateTime(v) {
  if (v === null || v === undefined || v === '') return _pcDash();
  const dt = new Date(v);
  if (Number.isNaN(dt.getTime())) return _pcFmtDate(v);
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
  const txt = dt.toLocaleString(loc, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  return `<span class="tabular-nums text-xs text-slate-400">${_pcEsc(txt)}</span>`;
}

function _pcFmtAliases(v) {
  if (!v) return _pcDash();
  let arr = v;
  if (typeof v === 'string') {
    const trimmed = v.trim();
    if (!trimmed) return _pcDash();
    try { arr = JSON.parse(trimmed); } catch (e) { arr = [trimmed]; }
  }
  if (!Array.isArray(arr)) return _pcFmtText(arr);
  const clean = arr.map(x => String(x == null ? '' : x).trim()).filter(Boolean);
  if (!clean.length) return _pcDash();
  const joined = clean.join(', ');
  return `<span class="text-xs text-slate-300 truncate" title="${_pcEsc(joined)}">${_pcEsc(joined)}</span>`;
}

function _pcPick(obj, ...keys) {
  if (!obj) return undefined;
  for (let i = 0; i < keys.length; i++) {
    const v = obj[keys[i]];
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return undefined;
}

function pantryItemTotalValue(m, it, fallbackTotalVal = 0) {
  const invTotal = it ? Number(it.totalValue) : NaN;
  if (Number.isFinite(invTotal) && invTotal > 0) return invTotal;
  if (!m) return Number(fallbackTotalVal) || 0;
  const sq = Number(_pcPick(m, 'stockQuantity', 'stock_quantity'));
  const map = Number(_pcPick(m, 'movingAvgPrice', 'moving_avg_price'));
  const yieldQ = Number(_pcPick(m, 'yieldQuantity', 'yield_quantity')) || 100;
  if (Number.isFinite(sq) && Number.isFinite(map) && sq > 0 && map > 0 && yieldQ > 0) {
    return (sq / yieldQ) * map;
  }
  return Number(fallbackTotalVal) || 0;
}

const PANTRY_COLUMN_DEFS = {
  items: [
    // --- Standard (defaultVisible: true) ---
    {
      key: 'name',
      label: 'Artikel / Material',
      group: 'Standard',
      defaultVisible: true,
      locked: true,
      align: 'left',
      minWidth: 240,
      gridTrack: 'minmax(240px,1fr)',
      render: ({ m, isRec, isPharm, phBadges }) => `
        <div class="min-w-0 flex items-center gap-2 whitespace-nowrap">
          ${isRec ? `<span class="shrink-0 px-1.5 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[10px] font-semibold">${typeof t === 'function' ? t('mat.badgeRecipe') : 'Rezept'}</span>` : ''}
          <span class="text-sm font-medium text-white truncate" title="${_pcEsc(m.name || '')}">${_pcEsc(m.name || '—')}</span>
          ${typeof matSyncBadgeHtml === 'function' ? matSyncBadgeHtml(m) : ''}
          ${isPharm && phBadges ? `<span class="inline-flex items-center gap-1 shrink-0">${phBadges}</span>` : ''}
        </div>`
    },
    {
      key: 'category',
      label: 'Kategorie',
      group: 'Standard',
      defaultVisible: true,
      locked: false,
      align: 'left',
      minWidth: 140,
      gridTrack: '140px',
      render: ({ catLabel }) => catLabel && catLabel !== '–'
        ? `<span class="text-xs text-slate-400 truncate" title="${_pcEsc(catLabel)}">${_pcEsc(catLabel)}</span>`
        : _pcDash()
    },
    {
      key: 'stock_quantity',
      label: 'Bestand',
      group: 'Standard',
      defaultVisible: true,
      locked: false,
      align: 'right',
      minWidth: 150,
      gridTrack: '150px',
      render: ({ stock, stockText, low }) => `<span class="text-sm tabular-nums whitespace-nowrap ${stock > 0 ? (low ? 'text-cyan-300 font-semibold' : 'text-zinc-200') : 'text-slate-500'}">${_pcEsc(stockText)}</span>`
    },
    {
      key: 'moving_avg_price',
      label: 'Ø-Preis',
      group: 'Standard',
      defaultVisible: true,
      locked: false,
      align: 'right',
      minWidth: 120,
      gridTrack: '120px',
      render: ({ isRec, priceColHtml }) => isRec ? _pcDash() : `<span class="text-sm whitespace-nowrap">${priceColHtml}</span>`
    },
    {
      key: '_total_value',
      label: 'Gesamtwert',
      group: 'Standard',
      defaultVisible: true,
      locked: false,
      align: 'right',
      minWidth: 120,
      gridTrack: '120px',
      render: ({ isRec, m, it, totalValNum, phQuickBtn, deskTotalCol }) => {
        if (phQuickBtn) return phQuickBtn;
        if (isRec) return deskTotalCol || _pcDash();
        const computed = pantryItemTotalValue(m, it, totalValNum);
        if (computed > 0) {
          return `<span class="text-sm tabular-nums font-semibold text-white whitespace-nowrap">${invEur(computed)}</span>`;
        }
        return _pcDash();
      }
    },

    // --- Identifikation & Stamm ---
    {
      key: 'article_no',
      label: 'Art.-Nr.',
      group: 'Identifikation & Stamm',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 105,
      render: ({ m }) => {
        const v = _pcPick(m, 'articleNo', 'article_no');
        return v !== undefined ? _pcFmtText(v, { mono: true }) : _pcDash();
      }
    },
    {
      key: 'brand',
      label: 'Marke',
      group: 'Identifikation & Stamm',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 130,
      render: ({ m, it }) => _pcFmtText(_pcPick(m, 'brand') ?? _pcPick(it, 'brand'))
    },
    {
      key: 'material_type',
      label: 'Materialart',
      group: 'Identifikation & Stamm',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 110,
      render: ({ m }) => {
        const v = _pcPick(m, 'materialType', 'material_type');
        if (!v) return _pcDash();
        const isRec = String(v).toUpperCase() === 'RECIPE';
        return `<span class="px-1.5 py-0.5 rounded border text-[10px] font-semibold ${isRec ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300' : 'bg-zinc-800/80 border-border text-zinc-300'}">${_pcEsc(String(v).toUpperCase())}</span>`;
      }
    },
    {
      key: 'barcode',
      label: 'Barcode / EAN',
      group: 'Identifikation & Stamm',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 140,
      render: ({ m, it }) => _pcFmtText(_pcPick(m, 'barcode') ?? _pcPick(it, 'barcode', 'ean'), { mono: true })
    },
    {
      key: 'key',
      label: 'Key',
      group: 'Identifikation & Stamm',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 150,
      render: ({ m }) => _pcFmtText(_pcPick(m, 'key'), { mono: true })
    },
    {
      key: 'inv_key',
      label: 'Lager-Key',
      group: 'Identifikation & Stamm',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 150,
      render: ({ m, it }) => _pcFmtText(_pcPick(m, 'invKey', 'inv_key') ?? _pcPick(it, 'foodId'), { mono: true })
    },
    {
      key: 'recipe_id',
      label: 'Rezept-ID',
      group: 'Identifikation & Stamm',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 140,
      render: ({ m }) => _pcFmtText(_pcPick(m, 'recipeId', 'recipe_id'), { mono: true })
    },
    {
      key: 'aliases',
      label: 'Aliase',
      group: 'Identifikation & Stamm',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 180,
      render: ({ m }) => _pcFmtAliases(_pcPick(m, 'aliases'))
    },

    // --- Einheiten & Lager ---
    {
      key: 'base_unit',
      label: 'Basiseinheit',
      group: 'Einheiten & Lager',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 100,
      render: ({ m, it }) => _pcFmtText(_pcPick(m, 'baseUnit', 'base_unit') ?? _pcPick(it, 'unit'))
    },
    {
      key: 'unit_label',
      label: 'Einheitslabel',
      group: 'Einheiten & Lager',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 115,
      render: ({ m, it }) => _pcFmtText(_pcPick(m, 'unitLabel', 'unit_label') ?? _pcPick(it, 'unitLabel', 'unit_label'))
    },
    {
      key: 'unit_weight_g',
      label: 'Stückgewicht',
      group: 'Einheiten & Lager',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 115,
      render: ({ m, it }) => _pcFmtNum(_pcPick(m, 'unit_weight_g', 'unitWeightG') ?? _pcPick(it, 'unit_weight_g', 'unitWeightG'), 'g', 1)
    },
    {
      key: 'unit_volume_ml',
      label: 'Stückvolumen',
      group: 'Einheiten & Lager',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 115,
      render: ({ m, it }) => _pcFmtNum(_pcPick(m, 'unit_volume_ml', 'unitVolumeMl') ?? _pcPick(it, 'unit_volume_ml', 'unitVolumeMl'), 'ml', 1)
    },
    {
      key: 'pack_size',
      label: 'Packungsgröße',
      group: 'Einheiten & Lager',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 120,
      render: ({ m, it }) => _pcFmtNum(_pcPick(m, 'packSize', 'pack_size') ?? _pcPick(it, 'packSize', 'pack_size'), '', 2)
    },
    {
      key: 'min_stock',
      label: 'Mindestbestand',
      group: 'Einheiten & Lager',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 125,
      render: ({ m, it, unit }) => {
        const v = _pcPick(m, 'minStock', 'min_stock') ?? _pcPick(it, 'minThresholdGrams', 'minStock', 'min_stock');
        if (v === undefined || v === null || !(Number(v) > 0)) return _pcDash();
        return _pcFmtNum(v, unit || '', 2);
      }
    },
    {
      key: 'storage_type',
      label: 'Lagertyp',
      group: 'Einheiten & Lager',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 120,
      render: ({ m, it }) => _pcFmtText(_pcPick(m, 'storageType', 'storage_type') ?? _pcPick(it, 'storageType', 'storage_type'))
    },
    {
      key: 'storage_location',
      label: 'Lagerort',
      group: 'Einheiten & Lager',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 130,
      render: ({ m, it }) => _pcFmtText(_pcPick(m, 'storageLocation', 'storage_location') ?? _pcPick(it, 'storageLocation', 'storage_location'))
    },

    // --- Haltbarkeit & Pharma/Supplements ---
    {
      key: 'expiry_date',
      label: 'MHD / Verfall',
      group: 'Haltbarkeit & Pharma/Supplements',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 115,
      render: ({ m, it }) => _pcFmtDate(_pcPick(m, 'expiryDate', 'expiry_date') ?? _pcPick(it, 'expiryDate', 'expiry_date'))
    },
    {
      key: 'opened_at',
      label: 'Angebrochen am',
      group: 'Haltbarkeit & Pharma/Supplements',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 125,
      render: ({ m, it }) => _pcFmtDate(_pcPick(m, 'openedAt', 'opened_at') ?? _pcPick(it, 'openedAt', 'opened_at'))
    },
    {
      key: 'shelf_life_after_opening_days',
      label: 'Haltbar n. Anbr.',
      group: 'Haltbarkeit & Pharma/Supplements',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 130,
      render: ({ m, it }) => _pcFmtNum(_pcPick(m, 'shelfLifeAfterOpeningDays', 'shelf_life_after_opening_days') ?? _pcPick(it, 'shelfLifeAfterOpeningDays', 'shelf_life_after_opening_days'), 'T.', 0)
    },
    {
      key: 'active_ingredient',
      label: 'Wirkstoff',
      group: 'Haltbarkeit & Pharma/Supplements',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 150,
      render: ({ m, it }) => _pcFmtText(_pcPick(m, 'activeIngredient', 'active_ingredient') ?? _pcPick(it, 'activeIngredient', 'active_ingredient'))
    },
    {
      key: 'dosage_form',
      label: 'Darreichungsform',
      group: 'Haltbarkeit & Pharma/Supplements',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 135,
      render: ({ m, it }) => _pcFmtText(_pcPick(m, 'dosageForm', 'dosage_form') ?? _pcPick(it, 'dosageForm', 'dosage_form'))
    },
    {
      key: 'strength',
      label: 'Stärke',
      group: 'Haltbarkeit & Pharma/Supplements',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 105,
      render: ({ m, it }) => _pcFmtText(_pcPick(m, 'strength') ?? _pcPick(it, 'strength'))
    },
    {
      key: 'default_dose',
      label: 'Standarddosis',
      group: 'Haltbarkeit & Pharma/Supplements',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 115,
      render: ({ m, it }) => _pcFmtNum(_pcPick(m, 'defaultDose', 'default_dose') ?? _pcPick(it, 'defaultDose', 'default_dose'), '', 2)
    },
    {
      key: 'prescription_required',
      label: 'Rezeptpflichtig',
      group: 'Haltbarkeit & Pharma/Supplements',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 120,
      render: ({ m, it }) => {
        const v = _pcPick(m, 'prescriptionRequired', 'prescription_required') ?? _pcPick(it, 'prescriptionRequired', 'prescription_required');
        return v === undefined ? _pcDash() : _pcFmtBool(!!v);
      }
    },

    // --- Nährwerte ---
    {
      key: 'yield_quantity',
      label: 'Bezugsmenge',
      group: 'Nährwerte',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 115,
      render: ({ m, unit }) => _pcFmtNum(_pcPick(m, 'yieldQuantity', 'yield_quantity'), unit || '', 1)
    },
    {
      key: 'kcal_per_yield',
      label: 'kcal',
      group: 'Nährwerte',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 95,
      render: ({ m, x }) => _pcFmtNum(_pcPick(m, 'kcal_per_yield') ?? (x ? x.kcal : undefined), 'kcal', 0)
    },
    {
      key: 'protein_per_yield',
      label: 'Protein',
      group: 'Nährwerte',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 95,
      render: ({ m, x }) => _pcFmtNum(_pcPick(m, 'protein_per_yield') ?? (x ? x.protein : undefined), 'g', 1)
    },
    {
      key: 'carbs_per_yield',
      label: 'Kohlenhydrate',
      group: 'Nährwerte',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 115,
      render: ({ m, x }) => _pcFmtNum(_pcPick(m, 'carbs_per_yield') ?? (x ? x.carbs : undefined), 'g', 1)
    },
    {
      key: 'fat_per_yield',
      label: 'Fett',
      group: 'Nährwerte',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 95,
      render: ({ m, x }) => _pcFmtNum(_pcPick(m, 'fat_per_yield') ?? (x ? x.fat : undefined), 'g', 1)
    },

    // --- CO₂e & Nachhaltigkeit ---
    {
      key: 'co2_kg_per_unit',
      label: 'CO₂e (kg/E)',
      group: 'CO₂e & Nachhaltigkeit',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 110,
      render: ({ m }) => _pcFmtNum(_pcPick(m, 'co2KgPerUnit', 'co2_kg_per_unit'), 'kg', 3)
    },
    {
      key: 'co2_unit',
      label: 'CO₂e-Einheit',
      group: 'CO₂e & Nachhaltigkeit',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 105,
      render: ({ m }) => _pcFmtText(_pcPick(m, 'co2Unit', 'co2_unit'))
    },
    {
      key: 'co2_source',
      label: 'CO₂e-Quelle',
      group: 'CO₂e & Nachhaltigkeit',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 145,
      render: ({ m }) => _pcFmtText(_pcPick(m, 'co2Source', 'co2_source'))
    },
    {
      key: 'co2_year',
      label: 'CO₂e-Jahr',
      group: 'CO₂e & Nachhaltigkeit',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 95,
      render: ({ m }) => _pcFmtNum(_pcPick(m, 'co2Year', 'co2_year'), '', 0)
    },
    {
      key: 'co2_override',
      label: 'CO₂e manuell',
      group: 'CO₂e & Nachhaltigkeit',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 110,
      render: ({ m }) => {
        const v = _pcPick(m, 'co2Override', 'co2_override');
        return v === undefined ? _pcDash() : _pcFmtBool(!!v);
      }
    },

    // --- Status & Metadaten ---
    {
      key: 'verification_status',
      label: 'Prüfstatus',
      group: 'Status & Metadaten',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 120,
      render: ({ m }) => _pcFmtText(_pcPick(m, 'verificationStatus', 'verification_status'))
    },
    {
      key: 'is_global',
      label: 'Global',
      group: 'Status & Metadaten',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 85,
      render: ({ m }) => {
        const v = _pcPick(m, 'isGlobal', 'is_global');
        return v === undefined ? _pcDash() : _pcFmtBool(!!v);
      }
    },
    {
      key: 'is_public',
      label: 'Öffentlich',
      group: 'Status & Metadaten',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 95,
      render: ({ m }) => {
        const v = _pcPick(m, 'isPublic', 'is_public');
        return v === undefined ? _pcDash() : _pcFmtBool(!!v);
      }
    },
    {
      key: 'created_at',
      label: 'Erstellt am',
      group: 'Status & Metadaten',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 135,
      render: ({ m }) => _pcFmtDateTime(_pcPick(m, 'createdAt', 'created_at'))
    },
    {
      key: 'updated_at',
      label: 'Geändert am',
      group: 'Status & Metadaten',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 135,
      render: ({ m }) => _pcFmtDateTime(_pcPick(m, 'updatedAt', 'updated_at'))
    },
    {
      key: 'deleted_at',
      label: 'Gelöscht am',
      group: 'Status & Metadaten',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 135,
      render: ({ m }) => _pcFmtDateTime(_pcPick(m, 'deletedAt', 'deleted_at'))
    }
  ],

  docs: [
    // --- Standard (defaultVisible: true) ---
    {
      key: 'posting_date',
      label: 'Datum',
      group: 'Standard',
      defaultVisible: true,
      locked: true,
      align: 'left',
      minWidth: 110,
      gridTrack: '110px',
      render: ({ d }) => {
        const val = _pcPick(d, 'postingDate', 'posting_date');
        return val ? `<span class="text-sm tabular-nums text-slate-400 whitespace-nowrap">${typeof invDocFmtDate === 'function' ? invDocFmtDate(val) : _pcFmtDate(val)}</span>` : _pcDash();
      }
    },
    {
      key: 'movement_type',
      label: 'Belegart',
      group: 'Standard',
      defaultVisible: true,
      locked: false,
      align: 'left',
      minWidth: 135,
      gridTrack: '135px',
      render: ({ d }) => {
        const mt = _pcPick(d, 'movementType', 'movement_type');
        return mt && typeof invDocBadge === 'function' ? `<span class="inline-flex items-center whitespace-nowrap">${invDocBadge(mt)}</span>` : _pcFmtText(mt);
      }
    },
    {
      key: 'reference_label',
      label: 'Belegtext / Material',
      group: 'Standard',
      defaultVisible: true,
      locked: true,
      align: 'left',
      minWidth: 220,
      gridTrack: 'minmax(220px,1fr)',
      render: ({ d }) => {
        const lbl = _pcPick(d, 'referenceLabel', 'reference_label');
        const isRev = !!_pcPick(d, 'isReversed', 'is_reversed');
        return lbl
          ? `<span class="text-sm font-medium truncate ${isRev ? 'line-through text-zinc-400' : 'text-white'}" title="${_pcEsc(lbl)}">${_pcEsc(lbl)}</span>`
          : _pcDash();
      }
    },
    {
      key: '_pos_count',
      label: 'Pos.',
      group: 'Standard',
      defaultVisible: true,
      locked: false,
      align: 'right',
      minWidth: 72,
      gridTrack: '72px',
      render: ({ itemCount }) => `<span class="text-sm tabular-nums text-slate-400">${itemCount}</span>`
    },
    {
      key: 'snapshot_cost',
      label: 'Betrag',
      group: 'Standard',
      defaultVisible: true,
      locked: false,
      align: 'right',
      minWidth: 120,
      gridTrack: '120px',
      render: ({ d, sum }) => {
        const sc = _pcPick(d, 'snapshotCost', 'snapshot_cost');
        const val = sc !== undefined ? Number(sc) : Number(sum);
        if (!Number.isFinite(val)) return _pcDash();
        return `<span class="text-sm font-semibold tabular-nums text-cyan-300 whitespace-nowrap">${typeof invSignedEur === 'function' ? invSignedEur(sum !== undefined ? sum : val) : invEur(val)}</span>`;
      }
    },

    // --- Belegkopf & Referenz ---
    {
      key: 'doc_number',
      label: 'Belegnummer',
      group: 'Belegkopf & Referenz',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 145,
      render: ({ d }) => _pcFmtText(_pcPick(d, 'docId', 'doc_number'), { mono: true })
    },
    {
      key: 'posted_at',
      label: 'Gebucht am',
      group: 'Belegkopf & Referenz',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 135,
      render: ({ d }) => _pcFmtDateTime(_pcPick(d, 'timestamp', 'posted_at'))
    },
    {
      key: 'reference_id',
      label: 'Referenz-ID',
      group: 'Belegkopf & Referenz',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 150,
      render: ({ d }) => _pcFmtText(_pcPick(d, 'referenceId', 'reference_id'), { mono: true })
    },
    {
      key: 'usage',
      label: 'Verwendung',
      group: 'Belegkopf & Referenz',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 135,
      render: ({ d }) => _pcFmtText(_pcPick(d, 'usage'))
    },
    {
      key: 'valuation',
      label: 'Bewertung',
      group: 'Belegkopf & Referenz',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 120,
      render: ({ d }) => _pcFmtText(_pcPick(d, 'valuation'))
    },

    // --- Status & Storno ---
    {
      key: 'is_reversed',
      label: 'Storniert',
      group: 'Status & Storno',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 95,
      render: ({ d }) => {
        const isRev = !!_pcPick(d, 'isReversed', 'is_reversed');
        return isRev
          ? '<span class="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/35 text-[10px] font-semibold text-rose-300">Ja</span>'
          : '<span class="text-xs text-slate-500">Nein</span>';
      }
    },
    {
      key: 'reversed_doc_number',
      label: 'Storno-Beleg',
      group: 'Status & Storno',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 145,
      render: ({ d }) => _pcFmtText(_pcPick(d, 'reversedDocId', 'reversed_doc_number'), { mono: true })
    },
    {
      key: 'is_opening',
      label: 'Anfangsbestand',
      group: 'Status & Storno',
      defaultVisible: false,
      locked: false,
      align: 'left',
      minWidth: 125,
      render: ({ d }) => _pcFmtBool(!!_pcPick(d, 'opening', 'is_opening'))
    },

    // --- Nährwert-Snapshots ---
    {
      key: 'snapshot_kcal',
      label: 'kcal',
      group: 'Nährwert-Snapshots',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 95,
      render: ({ d }) => {
        const sm = d && d.snapshotMacros;
        return _pcFmtNum(_pcPick(d, 'snapshot_kcal') ?? (sm ? sm.kcal : undefined), 'kcal', 0);
      }
    },
    {
      key: 'snapshot_protein',
      label: 'Protein',
      group: 'Nährwert-Snapshots',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 95,
      render: ({ d }) => {
        const sm = d && d.snapshotMacros;
        return _pcFmtNum(_pcPick(d, 'snapshot_protein') ?? (sm ? sm.protein : undefined), 'g', 1);
      }
    },
    {
      key: 'snapshot_carbs',
      label: 'Kohlenhydrate',
      group: 'Nährwert-Snapshots',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 115,
      render: ({ d }) => {
        const sm = d && d.snapshotMacros;
        return _pcFmtNum(_pcPick(d, 'snapshot_carbs') ?? (sm ? sm.carbs : undefined), 'g', 1);
      }
    },
    {
      key: 'snapshot_fat',
      label: 'Fett',
      group: 'Nährwert-Snapshots',
      defaultVisible: false,
      locked: false,
      align: 'right',
      minWidth: 95,
      render: ({ d }) => {
        const sm = d && d.snapshotMacros;
        return _pcFmtNum(_pcPick(d, 'snapshot_fat') ?? (sm ? sm.fat : undefined), 'g', 1);
      }
    }
  ]
};

let _pantryColOpenView = null;
let _pantryColListenersBound = false;

function pantryColDefaults(view) {
  const defs = PANTRY_COLUMN_DEFS[view] || [];
  const map = {};
  defs.forEach(c => { map[c.key] = !!(c.locked || c.defaultVisible); });
  return map;
}

function pantryColLoad(view) {
  const defs = PANTRY_COLUMN_DEFS[view] || [];
  const validKeys = new Set(defs.map(c => c.key));
  const out = pantryColDefaults(view);
  const storageKey = PANTRY_COL_STORAGE_KEYS[view];
  if (!storageKey || typeof localStorage === 'undefined') return out;
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return out;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const chosen = new Set(parsed.filter(k => validKeys.has(k)));
      defs.forEach(c => { out[c.key] = !!(c.locked || chosen.has(c.key)); });
      return out;
    }
    if (parsed && typeof parsed === 'object') {
      defs.forEach(c => {
        if (c.locked) { out[c.key] = true; return; }
        if (Object.prototype.hasOwnProperty.call(parsed, c.key) && typeof parsed[c.key] === 'boolean') {
          out[c.key] = parsed[c.key];
        }
      });
    }
  } catch (e) {}
  return out;
}

function pantryColSave(view, map) {
  const storageKey = PANTRY_COL_STORAGE_KEYS[view];
  if (!storageKey || typeof localStorage === 'undefined') return;
  const defs = PANTRY_COLUMN_DEFS[view] || [];
  const clean = {};
  defs.forEach(c => { clean[c.key] = !!(c.locked || (map && map[c.key])); });
  try { localStorage.setItem(storageKey, JSON.stringify(clean)); } catch (e) {}
}

function pantryColVisible(view) {
  const defs = PANTRY_COLUMN_DEFS[view] || [];
  const map = pantryColLoad(view);
  return defs.filter(c => c.locked || map[c.key]);
}

function pantryColIsCustomized(view) {
  const defs = PANTRY_COLUMN_DEFS[view] || [];
  const map = pantryColLoad(view);
  return defs.some(c => !c.locked && Boolean(map[c.key]) !== Boolean(c.defaultVisible));
}

function pantryColResizeMinWidth(def) {
  if (!def) return 68;
  if (def.resizeMinWidth) return def.resizeMinWidth;
  if (def.key === 'name' || def.key === 'text') return 120;
  return 68;
}

function pantryColWidthLoad(view) {
  const out = {};
  const storageKey = PANTRY_COL_WIDTH_STORAGE_KEYS[view];
  if (!storageKey || typeof localStorage === 'undefined') return out;
  const defs = PANTRY_COLUMN_DEFS[view] || [];
  const defMap = new Map(defs.map(c => [c.key, c]));
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return out;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      Object.keys(parsed).forEach(k => {
        const def = defMap.get(k);
        const v = Number(parsed[k]);
        if (def && Number.isFinite(v) && v > 0) {
          out[k] = Math.max(pantryColResizeMinWidth(def), Math.round(v));
        }
      });
    }
  } catch (e) {}
  return out;
}

function pantryColWidthSave(view, map) {
  const storageKey = PANTRY_COL_WIDTH_STORAGE_KEYS[view];
  if (!storageKey || typeof localStorage === 'undefined') return;
  try {
    const clean = {};
    Object.keys(map || {}).forEach(k => {
      const v = Number(map[k]);
      if (Number.isFinite(v) && v > 0) clean[k] = Math.round(v);
    });
    if (Object.keys(clean).length) localStorage.setItem(storageKey, JSON.stringify(clean));
    else localStorage.removeItem(storageKey);
  } catch (e) {}
}

function pantryColMeasureText(text, font) {
  if (!text) return 0;
  if (typeof document === 'undefined') return text.length * 7.5;
  if (!_pantryColMeasureCanvas) {
    _pantryColMeasureCanvas = document.createElement('canvas');
  }
  const ctx = _pantryColMeasureCanvas.getContext('2d');
  if (!ctx) return text.length * 7.5;
  ctx.font = font || '400 14px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif';
  return ctx.measureText(text).width;
}

function pantryColMeasureCellWidth(cell, baseFont) {
  if (!cell) return 0;
  // Badges/Icons/Text unabhängig von aktueller Spaltenbreite per Canvas messen
  let total = 0;
  const kids = [];
  const walk = el => {
    for (let i = 0; i < el.childNodes.length; i++) {
      const n = el.childNodes[i];
      if (n.nodeType === 3) {
        const txt = (n.nodeValue || '').replace(/\s+/g, ' ').trim();
        if (txt) {
          const pCs = (el && typeof getComputedStyle === 'function') ? getComputedStyle(el) : null;
          const font = pCs ? `${pCs.fontWeight} ${pCs.fontSize} ${pCs.fontFamily}` : baseFont;
          total += pantryColMeasureText(txt, font);
        }
      } else if (n.nodeType === 1) {
        const tag = n.tagName.toLowerCase();
        if (tag === 'svg') {
          total += (parseFloat(n.getAttribute('width')) || 16) + 6;
        } else {
          const cs = typeof getComputedStyle === 'function' ? getComputedStyle(n) : null;
          if (cs && cs.display === 'none') continue;
          if (cs) {
            total += (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
            total += (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0);
            total += (parseFloat(cs.marginLeft) || 0) + (parseFloat(cs.marginRight) || 0);
          }
          walk(n);
          kids.push(n);
        }
      }
    }
  };
  walk(cell);
  // Flex-Gaps (z. B. gap-2 bei Name + Badge)
  if (cell.firstElementChild) {
    const inner = cell.firstElementChild;
    const cs = typeof getComputedStyle === 'function' ? getComputedStyle(inner) : null;
    if (cs && (cs.display === 'flex' || cs.display === 'inline-flex')) {
      const gap = parseFloat(cs.columnGap || cs.gap) || 0;
      const count = inner.children.length;
      if (count > 1 && gap > 0) total += (count - 1) * gap;
    }
  }
  return total;
}

function pantryColMeasureAutofit(view, rootEl, onlyKey) {
  const cols = pantryColVisible(view);
  const result = {};
  if (!cols.length) return result;
  const fallbackFont = '400 14px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif';
  const hdr = rootEl ? rootEl.querySelector(`.pantry-col-header[data-pantry-view="${view}"]`) : null;
  const hdrCells = hdr ? hdr.querySelectorAll('.pantry-col-th') : [];
  const rows = rootEl ? rootEl.querySelectorAll(`.pantry-col-row[data-pantry-view="${view}"]`) : [];
  const hdrSampleCs = (hdrCells.length && typeof getComputedStyle === 'function') ? getComputedStyle(hdrCells[0]) : null;
  const hdrFont = hdrSampleCs ? `${hdrSampleCs.fontWeight} ${hdrSampleCs.fontSize} ${hdrSampleCs.fontFamily}` : '600 12px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif';
  const letterTrack = 0.6; // tracking-wider (~0.05em bei 12px)

  cols.forEach((c, idx) => {
    if (onlyKey && c.key !== onlyKey) return;
    const minW = pantryColResizeMinWidth(c);
    const labelText = String(c.label || '').toUpperCase();
    let maxW = pantryColMeasureText(labelText, hdrFont) + (labelText.length * letterTrack) + 6;
    for (let r = 0; r < rows.length; r++) {
      const cell = rows[r].children[idx];
      if (!cell) continue;
      const cw = pantryColMeasureCellWidth(cell, fallbackFont);
      if (cw > maxW) maxW = cw;
    }
    // Sicherheitspuffer, damit nichts abgeschnitten oder umgebrochen wird
    result[c.key] = Math.max(minW, Math.ceil(maxW + 10));
  });
  return result;
}

function pantryColGridTemplate(view, widthMap) {
  const cols = pantryColVisible(view);
  const wMap = widthMap || _pantryColLiveWidths[view] || {};
  const tracks = cols.map(c => {
    const w = Number(wMap[c.key]);
    if (Number.isFinite(w) && w > 0) return `${Math.round(w)}px`;
    return `${c.minWidth || 120}px`;
  });
  tracks.push('28px'); // Chevron-Spalte rechts
  return tracks.join(' ');
}

function pantryColGridMinWidth(view, widthMap) {
  const cols = pantryColVisible(view);
  const wMap = widthMap || _pantryColLiveWidths[view] || {};
  const gapPx = 16; // gap-4
  const padPx = 32; // px-4
  const sum = cols.reduce((acc, c) => {
    const w = Number(wMap[c.key]);
    return acc + (Number.isFinite(w) && w > 0 ? Math.round(w) : (c.minWidth || 120));
  }, 0) + 28;
  return sum + (cols.length * gapPx) + padPx;
}

function pantryColApplyCssVars(view, rootEl, widthMap) {
  if (!rootEl) return;
  const tpl = pantryColGridTemplate(view, widthMap);
  const minW = pantryColGridMinWidth(view, widthMap);
  rootEl.style.setProperty('--pantry-grid-tpl', tpl);
  rootEl.style.setProperty('--pantry-grid-minw', `${minW}px`);
}

function pantryColSyncLayout(view) {
  if (typeof document === 'undefined') return;
  const rootEl = document.getElementById(`pantryTable_${view}`);
  if (!rootEl) return;
  const saved = pantryColWidthLoad(view);
  const cols = pantryColVisible(view);
  const effective = {};
  const missing = [];
  cols.forEach(c => {
    if (Number.isFinite(saved[c.key]) && saved[c.key] > 0) {
      effective[c.key] = saved[c.key];
    } else {
      missing.push(c.key);
    }
  });
  if (missing.length) {
    const auto = pantryColMeasureAutofit(view, rootEl);
    missing.forEach(k => {
      if (Number.isFinite(auto[k]) && auto[k] > 0) effective[k] = auto[k];
    });
  }
  _pantryColLiveWidths[view] = effective;
  pantryColApplyCssVars(view, rootEl, effective);
}

function pantryColStartResize(view, key, ev) {
  if (!ev || (ev.button !== undefined && ev.button !== 0)) return;
  ev.preventDefault();
  ev.stopPropagation();
  const rootEl = document.getElementById(`pantryTable_${view}`);
  const handle = ev.currentTarget;
  const th = handle ? handle.closest('.pantry-col-th') : null;
  if (!rootEl || !th) return;
  const def = (PANTRY_COLUMN_DEFS[view] || []).find(c => c.key === key);
  const minW = pantryColResizeMinWidth(def);
  const startX = ev.clientX;
  const startW = Math.round(th.getBoundingClientRect().width) || (_pantryColLiveWidths[view] && _pantryColLiveWidths[view][key]) || minW;

  // Stelle sicher, dass alle sichtbaren Spalten beim ersten Drag feste px-Breiten haben
  if (!_pantryColLiveWidths[view] || !Object.keys(_pantryColLiveWidths[view]).length) {
    pantryColSyncLayout(view);
  }
  const live = Object.assign({}, _pantryColLiveWidths[view] || {});
  live[key] = startW;
  _pantryColLiveWidths[view] = live;

  document.body.classList.add('pantry-col-resizing');
  if (handle) handle.classList.add('is-dragging');
  try { if (handle && handle.setPointerCapture && ev.pointerId !== undefined) handle.setPointerCapture(ev.pointerId); } catch (e) {}

  let moved = false;
  const onMove = moveEv => {
    const dx = moveEv.clientX - startX;
    if (Math.abs(dx) > 1) moved = true;
    const nextW = Math.max(minW, Math.round(startW + dx));
    live[key] = nextW;
    pantryColApplyCssVars(view, rootEl, live);
  };
  const onEnd = () => {
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onEnd);
    document.removeEventListener('pointercancel', onEnd);
    document.body.classList.remove('pantry-col-resizing');
    if (handle) handle.classList.remove('is-dragging');
    try { if (handle && handle.releasePointerCapture && ev.pointerId !== undefined) handle.releasePointerCapture(ev.pointerId); } catch (e) {}
    if (moved) {
      _pantryColSuppressClickUntil = Date.now() + 180;
      const saved = pantryColWidthLoad(view);
      saved[key] = live[key];
      pantryColWidthSave(view, saved);
    }
  };
  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', onEnd);
  document.addEventListener('pointercancel', onEnd);
}

function pantryColResetWidth(view, key, ev) {
  if (ev) {
    ev.preventDefault();
    ev.stopPropagation();
  }
  _pantryColSuppressClickUntil = Date.now() + 180;
  const saved = pantryColWidthLoad(view);
  delete saved[key];
  pantryColWidthSave(view, saved);
  const rootEl = document.getElementById(`pantryTable_${view}`);
  if (!rootEl) return;
  const auto = pantryColMeasureAutofit(view, rootEl, key);
  const live = Object.assign({}, _pantryColLiveWidths[view] || {});
  if (Number.isFinite(auto[key]) && auto[key] > 0) {
    live[key] = auto[key];
  } else {
    delete live[key];
  }
  _pantryColLiveWidths[view] = live;
  pantryColApplyCssVars(view, rootEl, live);
}

function pantryColExtraMobileHtml(view, row) {
  const extraCols = pantryColVisible(view).filter(c => !c.defaultVisible);
  if (!extraCols.length) return '';
  const items = extraCols.map(c => {
    const val = c.render(row);
    return `<div class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-zinc-800/70 border border-white/[0.06] whitespace-nowrap"><span class="text-[10px] uppercase tracking-wide text-slate-500">${_pcEsc(c.label)}:</span>${val}</div>`;
  }).join('');
  return `<div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">${items}</div>`;
}

function pantryColHeaderHtml(view) {
  const cols = pantryColVisible(view);
  return `
    <div data-pantry-view="${view}" class="pantry-col-header hidden lg:grid gap-4 items-center text-xs uppercase tracking-wider text-slate-400 border-b border-white/10 py-2.5 px-4 bg-white/[0.02] select-none">
      ${cols.map(c => `
        <div class="pantry-col-th ${c.align === 'right' ? 'text-right' : 'text-left'}" data-col-key="${_pcEsc(c.key)}">
          <span class="pantry-col-th-label" title="${_pcEsc(c.label)}">${_pcEsc(c.label)}</span>
          <span class="pantry-col-resize-handle" role="separator" aria-orientation="vertical" aria-label="Spaltenbreite anpassen: ${_pcEsc(c.label)}" title="Ziehen zum Anpassen · Doppelklick für Autofit"
            onpointerdown="pantryColStartResize('${view}','${_pcEsc(c.key)}',event)"
            ondblclick="pantryColResetWidth('${view}','${_pcEsc(c.key)}',event)"
            onclick="event.preventDefault();event.stopPropagation();"></span>
        </div>`).join('')}
      <div></div>
    </div>`;
}

function pantryColDesktopRowHtml(view, row) {
  const cols = pantryColVisible(view);
  return `
    <div data-pantry-view="${view}" class="pantry-col-row hidden lg:grid gap-4 items-center px-4 py-3 hover:bg-white/[0.04] transition-colors">
      ${cols.map(c => `<div class="pantry-col-cell ${c.align === 'right' ? 'text-right flex justify-end items-center' : 'text-left flex items-center'}">${c.render(row)}</div>`).join('')}
      <div class="flex justify-end text-slate-500 transition-transform duration-150 group-open:rotate-90">${typeof uiIcon === 'function' ? uiIcon('chevron', 'w-4 h-4') : '›'}</div>
    </div>`;
}

function pantryColSyncBtn(view) {
  if (typeof document === 'undefined') return;
  const btn = document.getElementById(`pantryColBtn_${view}`);
  if (!btn) return;
  const custom = pantryColIsCustomized(view);
  btn.className = `shrink-0 min-h-[38px] min-w-[38px] px-2 py-1.5 rounded-xl border text-xs font-semibold flex items-center justify-center relative transition ${custom ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25' : 'bg-card border-border text-zinc-300 hover:text-white hover:bg-cardHover'}`;
  const dot = btn.querySelector('.pantry-col-dot');
  if (dot) dot.classList.toggle('hidden', !custom);
}

function pantryColRefreshView(view) {
  pantryColSyncBtn(view);
  if (view === 'items' && typeof matDirRefresh === 'function') matDirRefresh();
  if (view === 'docs' && typeof invDocRefresh === 'function') invDocRefresh();
}

function pantryColToggle(view, key, checked) {
  const defs = PANTRY_COLUMN_DEFS[view] || [];
  const def = defs.find(c => c.key === key);
  if (!def || def.locked) return;
  const map = pantryColLoad(view);
  map[key] = !!checked;
  pantryColSave(view, map);
  pantryColRefreshView(view);
}

function pantryColReset(view) {
  const defaults = pantryColDefaults(view);
  pantryColSave(view, defaults);
  pantryColWidthSave(view, {});
  _pantryColLiveWidths[view] = {};
  const pop = typeof document !== 'undefined' ? document.getElementById(`pantryColMenu_${view}`) : null;
  if (pop) {
    pop.querySelectorAll('input[type="checkbox"][data-col-key]').forEach(cb => {
      const k = cb.getAttribute('data-col-key');
      cb.checked = !!defaults[k];
    });
  }
  pantryColRefreshView(view);
}

function pantryColCloseAllMenus() {
  if (!_pantryColOpenView) return;
  ['items', 'docs'].forEach(v => {
    const menu = document.getElementById(`pantryColMenu_${v}`);
    const btn = document.getElementById(`pantryColBtn_${v}`);
    if (menu) menu.classList.add('hidden');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  });
  _pantryColOpenView = null;
}

function pantryColEnsureListeners() {
  if (_pantryColListenersBound || typeof document === 'undefined') return;
  _pantryColListenersBound = true;
  document.addEventListener('click', ev => {
    if (!_pantryColOpenView) return;
    const wrap = document.getElementById(`pantryColWrap_${_pantryColOpenView}`);
    if (wrap && wrap.contains(ev.target)) return;
    pantryColCloseAllMenus();
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && _pantryColOpenView) pantryColCloseAllMenus();
  });
}

function pantryColToggleMenu(view, ev) {
  if (ev) { ev.preventDefault(); ev.stopPropagation(); }
  pantryColEnsureListeners();
  if (typeof pantryFilterCloseAllMenus === 'function') pantryFilterCloseAllMenus();
  const menu = document.getElementById(`pantryColMenu_${view}`);
  const btn = document.getElementById(`pantryColBtn_${view}`);
  if (!menu) return;
  const wasOpen = _pantryColOpenView === view && !menu.classList.contains('hidden');
  pantryColCloseAllMenus();
  if (wasOpen) return;
  // Synchronisiere Checkboxen vor dem Öffnen mit aktuellem localStorage-Stand
  const map = pantryColLoad(view);
  menu.querySelectorAll('input[type="checkbox"][data-col-key]').forEach(cb => {
    const k = cb.getAttribute('data-col-key');
    cb.checked = !!map[k];
  });
  menu.classList.remove('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'true');
  _pantryColOpenView = view;
}

function pantryColPickerHtml(view) {
  const defs = PANTRY_COLUMN_DEFS[view] || [];
  const map = pantryColLoad(view);
  const custom = pantryColIsCustomized(view);
  const isOpen = _pantryColOpenView === view;
  const groups = [];
  const byGroup = new Map();
  defs.forEach(c => {
    const g = c.group || 'Weitere';
    if (!byGroup.has(g)) { byGroup.set(g, []); groups.push(g); }
    byGroup.get(g).push(c);
  });
  const body = groups.map(g => {
    const items = byGroup.get(g).map(c => {
      const checked = !!(c.locked || map[c.key]);
      return `
        <label class="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs transition ${c.locked ? 'opacity-70 cursor-not-allowed' : 'hover:bg-white/[0.06] cursor-pointer'}">
          <span class="flex items-center gap-2 min-w-0">
            <input type="checkbox" data-col-key="${_pcEsc(c.key)}" ${checked ? 'checked' : ''} ${c.locked ? 'disabled' : ''}
              onchange="pantryColToggle('${view}','${_pcEsc(c.key)}', this.checked)"
              class="w-3.5 h-3.5 rounded border-zinc-600 bg-zinc-900 accent-cyan-500 shrink-0" />
            <span class="text-zinc-200 truncate">${_pcEsc(c.label)}</span>
          </span>
          ${c.locked ? '<span class="shrink-0 px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[9px] uppercase tracking-wider text-zinc-400">Fix</span>' : ''}
        </label>`;
    }).join('');
    return `
      <div class="space-y-0.5">
        <div class="px-2 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">${_pcEsc(g)}</div>
        ${items}
      </div>`;
  }).join('');
  return `
    <div id="pantryColWrap_${view}" class="hidden md:block relative shrink-0">
      <button id="pantryColBtn_${view}" type="button" onclick="pantryColToggleMenu('${view}', event)"
        title="Spalten anpassen (ALV-Layout)" aria-label="Spalten anpassen" aria-haspopup="dialog" aria-expanded="${isOpen ? 'true' : 'false'}"
        class="shrink-0 min-h-[38px] min-w-[38px] px-2 py-1.5 rounded-xl border text-xs font-semibold flex items-center justify-center relative transition ${custom ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25' : 'bg-card border-border text-zinc-300 hover:text-white hover:bg-cardHover'}">
        ${typeof uiIcon === 'function' ? uiIcon('gear', 'w-4 h-4') : '⚙'}
        <span class="pantry-col-dot ${custom ? '' : 'hidden '}absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-400"></span>
      </button>
      <div id="pantryColMenu_${view}" role="dialog" aria-label="Spaltenauswahl"
        class="${isOpen ? '' : 'hidden '}absolute right-0 top-full mt-1.5 z-50 w-72 sm:w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-zinc-900 border border-border shadow-2xl overflow-hidden">
        <div class="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-white/10 bg-white/[0.02]">
          <div class="text-xs font-semibold text-white">Spalten anpassen</div>
          <button type="button" onclick="pantryColCloseAllMenus()" aria-label="Schließen" class="w-6 h-6 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white text-xs flex items-center justify-center transition">✕</button>
        </div>
        <div class="max-h-[60vh] overflow-y-auto px-2 pb-2 space-y-1">${body}</div>
        <div class="px-3 py-2.5 border-t border-white/10 bg-white/[0.02] flex items-center justify-between gap-2">
          <button type="button" onclick="pantryColReset('${view}')" class="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-semibold text-zinc-200 hover:text-white transition">Standard zurücksetzen</button>
          <button type="button" onclick="pantryColCloseAllMenus()" class="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-xs font-semibold text-cyan-300 transition">Fertig</button>
        </div>
      </div>
    </div>`;
}

// ---------- Desktop-Analyse-Toolbar: Dynamisches Filtern & Gruppieren ----------
const PANTRY_EMPTY_VAL = '__EMPTY__';
const PANTRY_GROUP_STORAGE_KEYS = {
  items: 'fuel_and_flow_pantry_group_items_v1',
  docs: 'fuel_and_flow_pantry_group_docs_v1'
};
const PANTRY_FILTER_STORAGE_KEYS = {
  items: 'fuel_and_flow_pantry_filters_items_v1',
  docs: 'fuel_and_flow_pantry_filters_docs_v1'
};

let _pantryFilterOpenView = null;
let _pantryFilterListenersBound = false;
const _pantryCollapsedGroups = { items: new Set(), docs: new Set() };

function _pantryNormDimVal(v) {
  if (v === null || v === undefined) return PANTRY_EMPTY_VAL;
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  const s = String(v).trim();
  return s ? s : PANTRY_EMPTY_VAL;
}

function _pantryDimLabel(val, type) {
  if (val === PANTRY_EMPTY_VAL) return '(leer)';
  if (type === 'bool') return val === 'true' ? 'Ja' : 'Nein';
  return val;
}

function _pantryItemCategoryLabel(m, it) {
  if (!m) return PANTRY_EMPTY_VAL;
  if (m.materialType === 'RECIPE') return 'Rezept';
  const isMed = typeof phIsMedication === 'function' && phIsMedication(it, m);
  if (isMed) return 'Hausapotheke';
  const catInfo = it && typeof invItemCategory === 'function' && typeof invCategoryById === 'function'
    ? invCategoryById(invItemCategory(it))
    : null;
  if (catInfo && catInfo.label) return catInfo.label;
  const raw = _pcPick(m, 'category');
  if (raw) return String(raw);
  if (m.nonFood) return 'Non-Food';
  return PANTRY_EMPTY_VAL;
}

function _pantryItemMhdStatus(it) {
  if (!it || typeof phExpiryStatus !== 'function') {
    const exp = it && (it.expiryDate || it.expiry_date);
    if (!exp) return 'Kein MHD';
    const d = new Date(exp);
    if (Number.isNaN(d.getTime())) return 'Kein MHD';
    const diffDays = Math.ceil((d.getTime() - Date.now()) / 86400000);
    if (diffDays < 0) return 'Abgelaufen';
    if (diffDays <= 30) return 'Läuft bald ab (≤30 T.)';
    return 'OK';
  }
  const st = phExpiryStatus(it);
  if (!st || st.status === 'none') return 'Kein MHD';
  if (st.status === 'expired') return 'Abgelaufen';
  if (st.status === 'soon' || st.status === 'warn') return 'Läuft bald ab';
  return 'OK';
}

const PANTRY_GROUP_DEFS = {
  items: [
    { key: 'none', label: 'Keine Gruppierung' },
    { key: 'category', label: 'Kategorie', get: ({ m, it }) => _pantryItemCategoryLabel(m, it) },
    { key: 'material_type', label: 'Materialart', get: ({ m }) => _pantryNormDimVal(_pcPick(m, 'materialType', 'material_type')) },
    { key: 'brand', label: 'Marke', get: ({ m, it }) => _pantryNormDimVal(_pcPick(m, 'brand') ?? _pcPick(it, 'brand')) },
    { key: 'storage_type', label: 'Lagerart', get: ({ m, it }) => _pantryNormDimVal(_pcPick(m, 'storageType', 'storage_type') ?? _pcPick(it, 'storageType', 'storage_type')) },
    { key: 'storage_location', label: 'Lagerort', get: ({ m, it }) => _pantryNormDimVal(_pcPick(m, 'storageLocation', 'storage_location') ?? _pcPick(it, 'storageLocation', 'storage_location')) },
    { key: 'base_unit', label: 'Basiseinheit', get: ({ m, it }) => _pantryNormDimVal(_pcPick(m, 'baseUnit', 'base_unit') ?? _pcPick(it, 'unit')) },
    { key: 'verification_status', label: 'Status', get: ({ m }) => _pantryNormDimVal(_pcPick(m, 'verificationStatus', 'verification_status')) },
    { key: 'co2_source', label: 'CO₂e-Quelle', get: ({ m }) => _pantryNormDimVal(_pcPick(m, 'co2Source', 'co2_source')) },
    { key: 'mhd_status', label: 'MHD-Status', get: ({ it }) => _pantryItemMhdStatus(it) }
  ],
  docs: [
    { key: 'none', label: 'Keine Gruppierung' },
    { key: 'movement_type', label: 'Belegart', get: d => _pantryNormDimVal(_pcPick(d, 'movementType', 'movement_type')) },
    { key: 'posting_date', label: 'Datum', get: d => _pantryNormDimVal(_pcPick(d, 'postingDate', 'posting_date')) },
    {
      key: 'month',
      label: 'Monat',
      get: d => {
        const pd = String(_pcPick(d, 'postingDate', 'posting_date') || '');
        const m = pd.match(/^(\d{4})-(\d{2})/);
        return m ? `${m[1]}-${m[2]}` : PANTRY_EMPTY_VAL;
      }
    },
    { key: 'usage', label: 'Verwendungszweck', get: d => _pantryNormDimVal(_pcPick(d, 'usage')) },
    { key: 'valuation', label: 'Bewertung', get: d => _pantryNormDimVal(_pcPick(d, 'valuation')) },
    { key: 'is_reversed', label: 'Storniert', get: d => _pcPick(d, 'isReversed', 'is_reversed') ? 'true' : 'false', type: 'bool' }
  ]
};

const PANTRY_FILTER_DEFS = {
  items: {
    dims: [
      { key: 'material_type', label: 'Materialart', get: ({ m }) => _pantryNormDimVal(_pcPick(m, 'materialType', 'material_type')) },
      { key: 'category', label: 'Kategorie', get: ({ m, it }) => _pantryItemCategoryLabel(m, it) },
      { key: 'brand', label: 'Marke', get: ({ m, it }) => _pantryNormDimVal(_pcPick(m, 'brand') ?? _pcPick(it, 'brand')) },
      { key: 'storage_type', label: 'Lagerart', get: ({ m, it }) => _pantryNormDimVal(_pcPick(m, 'storageType', 'storage_type') ?? _pcPick(it, 'storageType', 'storage_type')) },
      { key: 'storage_location', label: 'Lagerort', get: ({ m, it }) => _pantryNormDimVal(_pcPick(m, 'storageLocation', 'storage_location') ?? _pcPick(it, 'storageLocation', 'storage_location')) },
      { key: 'base_unit', label: 'Basiseinheit', get: ({ m, it }) => _pantryNormDimVal(_pcPick(m, 'baseUnit', 'base_unit') ?? _pcPick(it, 'unit')) },
      { key: 'verification_status', label: 'Prüfstatus', get: ({ m }) => _pantryNormDimVal(_pcPick(m, 'verificationStatus', 'verification_status')) },
      { key: 'co2_source', label: 'CO₂e-Quelle', get: ({ m }) => _pantryNormDimVal(_pcPick(m, 'co2Source', 'co2_source')) },
      { key: 'co2_year', label: 'CO₂e-Jahr', get: ({ m }) => _pantryNormDimVal(_pcPick(m, 'co2Year', 'co2_year')) },
      { key: 'prescription_required', label: 'Rezeptpflichtig', type: 'bool', get: ({ m, it }) => { const v = _pcPick(m, 'prescriptionRequired', 'prescription_required') ?? _pcPick(it, 'prescriptionRequired', 'prescription_required'); return v === undefined ? PANTRY_EMPTY_VAL : (v ? 'true' : 'false'); } },
      { key: 'is_global', label: 'Global', type: 'bool', get: ({ m }) => { const v = _pcPick(m, 'isGlobal', 'is_global'); return v === undefined ? PANTRY_EMPTY_VAL : (v ? 'true' : 'false'); } },
      { key: 'is_public', label: 'Öffentlich', type: 'bool', get: ({ m }) => { const v = _pcPick(m, 'isPublic', 'is_public'); return v === undefined ? PANTRY_EMPTY_VAL : (v ? 'true' : 'false'); } }
    ],
    toggles: [
      { key: 'in_stock', label: 'Mit Bestand' },
      { key: 'low_stock', label: 'Niedriger Bestand' },
      { key: 'no_price', label: 'Ohne Preis' },
      { key: 'no_nutr', label: 'Ohne Nährwerte' },
      { key: 'no_barcode', label: 'Ohne Barcode' },
      { key: 'archive', label: 'Archiv' },
      { key: 'trash', label: 'Papierkorb' }
    ]
  },
  docs: {
    dims: [
      { key: 'movement_type', label: 'Belegart', get: d => _pantryNormDimVal(_pcPick(d, 'movementType', 'movement_type')) },
      { key: 'valuation', label: 'Bewertung', get: d => _pantryNormDimVal(_pcPick(d, 'valuation')) },
      { key: 'usage', label: 'Verwendungszweck', get: d => _pantryNormDimVal(_pcPick(d, 'usage')) },
      { key: 'is_reversed', label: 'Storniert', type: 'bool', get: d => _pcPick(d, 'isReversed', 'is_reversed') ? 'true' : 'false' },
      { key: 'is_opening', label: 'Anfangsbestand', type: 'bool', get: d => _pcPick(d, 'opening', 'is_opening') ? 'true' : 'false' }
    ],
    toggles: [],
    hasDateRange: true
  }
};

function pantryGroupLoad(view) {
  const defs = PANTRY_GROUP_DEFS[view] || [];
  const valid = new Set(defs.map(d => d.key));
  const key = PANTRY_GROUP_STORAGE_KEYS[view];
  if (!key || typeof localStorage === 'undefined') return 'none';
  try {
    const val = localStorage.getItem(key);
    if (val && valid.has(val)) return val;
  } catch (e) {}
  return 'none';
}

function pantryGroupSave(view, val) {
  const defs = PANTRY_GROUP_DEFS[view] || [];
  const safe = defs.some(d => d.key === val) ? val : 'none';
  const key = PANTRY_GROUP_STORAGE_KEYS[view];
  if (key && typeof localStorage !== 'undefined') {
    try { localStorage.setItem(key, safe); } catch (e) {}
  }
  _pantryCollapsedGroups[view].clear();
  return safe;
}

function pantryGroupSet(view, val) {
  pantryGroupSave(view, val);
  if (view === 'items' && typeof matDirRefresh === 'function') matDirRefresh();
  if (view === 'docs' && typeof invDocRefresh === 'function') invDocRefresh();
  const btnWrap = typeof document !== 'undefined' ? document.getElementById(`pantryGroupToggleAll_${view}`) : null;
  if (btnWrap) btnWrap.classList.toggle('hidden', val === 'none');
}

function pantryGroupToggle(view, groupKey) {
  const set = _pantryCollapsedGroups[view];
  if (!set) return;
  if (set.has(groupKey)) set.delete(groupKey);
  else set.add(groupKey);
  if (view === 'items' && typeof matDirRefresh === 'function') matDirRefresh();
  if (view === 'docs' && typeof invDocRefresh === 'function') invDocRefresh();
}

function pantryGroupToggleAll(view, groupKeys) {
  const set = _pantryCollapsedGroups[view];
  if (!set) return;
  let allKeys = Array.isArray(groupKeys) ? groupKeys : [];
  if (!allKeys.length && typeof document !== 'undefined') {
    allKeys = Array.from(document.querySelectorAll(`[data-pantry-group-view="${view}"]`)).map(el => el.getAttribute('data-pantry-group-key')).filter(Boolean);
  }
  const allCollapsed = allKeys.length > 0 && allKeys.every(k => set.has(k));
  set.clear();
  if (!allCollapsed) allKeys.forEach(k => set.add(k));
  if (view === 'items' && typeof matDirRefresh === 'function') matDirRefresh();
  if (view === 'docs' && typeof invDocRefresh === 'function') invDocRefresh();
}

function pantryGroupSelectHtml(view) {
  const defs = PANTRY_GROUP_DEFS[view] || [];
  const active = pantryGroupLoad(view);
  return `
    <div class="hidden md:flex items-center gap-1 shrink-0">
      <select id="pantryGroupSelect_${view}" onchange="pantryGroupSet('${view}', this.value)" aria-label="Gruppieren nach" title="Gruppieren nach"
        class="min-h-[38px] max-w-[140px] bg-card border ${active !== 'none' ? 'border-cyan-500/40 text-cyan-300' : 'border-border text-zinc-300'} rounded-xl px-2 py-1.5 text-xs font-medium outline-none focus:border-cyan-500">
        ${defs.map(d => `<option value="${_pcEsc(d.key)}" ${active === d.key ? 'selected' : ''}>${_pcEsc(d.key === 'none' ? 'Gruppieren: Keine' : `Gruppe: ${d.label}`)}</option>`).join('')}
      </select>
      <button id="pantryGroupToggleAll_${view}" type="button" onclick="pantryGroupToggleAll('${view}')" title="Alle Gruppen ein-/ausklappen" aria-label="Alle Gruppen ein-/ausklappen"
        class="${active === 'none' ? 'hidden ' : ''}shrink-0 min-h-[38px] min-w-[32px] px-1.5 rounded-xl bg-card hover:bg-cardHover border border-border text-zinc-300 hover:text-white text-xs font-semibold flex items-center justify-center transition">⇅</button>
    </div>`;
}

function pantryGroupHeaderHtml(view, groupKey, label, count, subtotalHtml, isCollapsed) {
  const gEsc = _pcEsc(groupKey).replace(/'/g, '&#39;');
  return `
    <button type="button" data-pantry-group-view="${view}" data-pantry-group-key="${_pcEsc(groupKey)}" onclick="pantryGroupToggle('${view}', '${gEsc}')"
      class="w-full flex items-center justify-between gap-3 px-4 py-2 bg-zinc-800/80 hover:bg-zinc-800 border-y border-white/[0.08] text-left transition sticky left-0">
      <span class="flex items-center gap-2 min-w-0">
        <span class="text-slate-400 transition-transform duration-150 ${isCollapsed ? '' : 'rotate-90'}">${typeof uiIcon === 'function' ? uiIcon('chevron', 'w-3.5 h-3.5') : '›'}</span>
        <span class="text-xs font-semibold text-white truncate">${_pcEsc(label)}</span>
        <span class="px-1.5 py-0.5 rounded-md bg-zinc-900/90 border border-white/10 text-[10px] font-semibold tabular-nums text-zinc-300">${count}</span>
      </span>
      <span class="text-xs font-semibold tabular-nums text-cyan-300 whitespace-nowrap shrink-0">${subtotalHtml}</span>
    </button>`;
}

function pantryFilterEmpty(view) {
  return { dims: {}, toggles: {}, dateFrom: '', dateTo: '' };
}

function pantryFilterLoad(view) {
  const def = PANTRY_FILTER_DEFS[view];
  const empty = pantryFilterEmpty(view);
  if (!def) return empty;
  const validDims = new Set((def.dims || []).map(d => d.key));
  const validToggles = new Set((def.toggles || []).map(t => t.key));
  const key = PANTRY_FILTER_STORAGE_KEYS[view];
  if (!key || typeof localStorage === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return empty;
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return empty;
    if (p.dims && typeof p.dims === 'object') {
      Object.keys(p.dims).forEach(dk => {
        if (!validDims.has(dk)) return;
        const arr = Array.isArray(p.dims[dk]) ? p.dims[dk].map(x => String(x)).filter(Boolean) : [];
        if (arr.length) empty.dims[dk] = arr;
      });
    }
    if (p.toggles && typeof p.toggles === 'object') {
      Object.keys(p.toggles).forEach(tk => {
        if (validToggles.has(tk) && p.toggles[tk] === true) empty.toggles[tk] = true;
      });
    }
    if (def.hasDateRange) {
      if (typeof p.dateFrom === 'string') empty.dateFrom = p.dateFrom;
      if (typeof p.dateTo === 'string') empty.dateTo = p.dateTo;
    }
  } catch (e) {}
  return empty;
}

function pantryFilterSave(view, stateObj) {
  const key = PANTRY_FILTER_STORAGE_KEYS[view];
  if (!key || typeof localStorage === 'undefined') return;
  try { localStorage.setItem(key, JSON.stringify(stateObj)); } catch (e) {}
}

function pantryFilterActiveCount(view) {
  const f = pantryFilterLoad(view);
  let n = 0;
  Object.keys(f.dims || {}).forEach(k => { if (Array.isArray(f.dims[k]) && f.dims[k].length) n++; });
  Object.keys(f.toggles || {}).forEach(k => { if (f.toggles[k]) n++; });
  if (f.dateFrom) n++;
  if (f.dateTo) n++;
  return n;
}

function pantryFilterToggleDimVal(view, dimKey, val, checked) {
  const f = pantryFilterLoad(view);
  const cur = new Set(Array.isArray(f.dims[dimKey]) ? f.dims[dimKey] : []);
  if (checked) cur.add(val);
  else cur.delete(val);
  if (cur.size) f.dims[dimKey] = Array.from(cur);
  else delete f.dims[dimKey];
  pantryFilterSave(view, f);
  pantryFilterAfterChange(view);
}

function pantryFilterSetToggle(view, toggleKey, checked) {
  const f = pantryFilterLoad(view);
  if (checked) f.toggles[toggleKey] = true;
  else delete f.toggles[toggleKey];
  pantryFilterSave(view, f);
  pantryFilterAfterChange(view);
}

function pantryFilterSetDate(view, bound, val) {
  const f = pantryFilterLoad(view);
  if (bound === 'from') f.dateFrom = String(val || '');
  if (bound === 'to') f.dateTo = String(val || '');
  pantryFilterSave(view, f);
  pantryFilterAfterChange(view);
}

function pantryFilterClearDim(view, dimKey) {
  const f = pantryFilterLoad(view);
  delete f.dims[dimKey];
  pantryFilterSave(view, f);
  pantryFilterAfterChange(view);
}

function pantryFilterReset(view) {
  pantryFilterSave(view, pantryFilterEmpty(view));
  pantryFilterAfterChange(view, true);
}

function pantryFilterAfterChange(view, refreshMenu) {
  if (view === 'items' && typeof matDirRefresh === 'function') matDirRefresh();
  if (view === 'docs' && typeof invDocRefresh === 'function') invDocRefresh();
  pantryFilterSyncUi(view, refreshMenu);
}

function pantryFilterMatchesItem(entry, f) {
  if (!f) return true;
  const def = PANTRY_FILTER_DEFS.items;
  const dims = f.dims || {};
  for (const dk of Object.keys(dims)) {
    const allowed = dims[dk];
    if (!Array.isArray(allowed) || !allowed.length) continue;
    const dDef = def.dims.find(x => x.key === dk);
    if (!dDef) continue;
    const val = dDef.get(entry);
    if (!allowed.includes(val)) return false;
  }
  const tog = f.toggles || {};
  const { m, it } = entry;
  const isRec = m && m.materialType === 'RECIPE';
  if (tog.archive && !(it && it.archived === true && it.is_deleted !== true)) return false;
  if (tog.trash && !(it && it.is_deleted === true)) return false;
  if (!tog.archive && !tog.trash) {
    if (it && typeof invIsActiveItem === 'function' && !invIsActiveItem(it)) return false;
  }
  if (tog.in_stock && !(isRec ? Number(m.stockQuantity) > 0 : (it && Number(it.currentGrams) > 0))) return false;
  if (tog.low_stock) {
    const isPharm = !isRec && it && typeof phIsPharmacyItem === 'function' && phIsPharmacyItem(it, m);
    const min = it ? (typeof phMinStock === 'function' ? phMinStock(it) : (Number(it.minThresholdGrams) || 0)) : 0;
    const stock = it ? Number(it.currentGrams) || 0 : 0;
    const isLow = !isRec && it && (isPharm ? (typeof phNeedsReorder === 'function' && phNeedsReorder(it)) : (min > 0 ? stock <= min : stock <= 0));
    if (!isLow) return false;
  }
  if (tog.no_price && typeof matHasPrice === 'function' && matHasPrice(m, it)) return false;
  if (tog.no_nutr && (isRec || (m && m.nonFood) || (typeof matHasMacros === 'function' && matHasMacros(m)))) return false;
  if (tog.no_barcode && (isRec || (m && m.id && typeof matEansOf === 'function' && matEansOf(m.id).length > 0))) return false;
  return true;
}

function pantryFilterMatchesDoc(d, f) {
  if (!f) return true;
  const def = PANTRY_FILTER_DEFS.docs;
  const dims = f.dims || {};
  for (const dk of Object.keys(dims)) {
    const allowed = dims[dk];
    if (!Array.isArray(allowed) || !allowed.length) continue;
    const dDef = def.dims.find(x => x.key === dk);
    if (!dDef) continue;
    const val = dDef.get(d);
    if (!allowed.includes(val)) return false;
  }
  const pd = String(_pcPick(d, 'postingDate', 'posting_date') || '');
  if (f.dateFrom && (!pd || pd < f.dateFrom)) return false;
  if (f.dateTo && (!pd || pd > f.dateTo)) return false;
  return true;
}

function pantryFilterDataset(view) {
  if (view === 'items') {
    const mats = Array.isArray(state.materials) ? state.materials : [];
    return mats.map(m => ({ m, it: typeof matInvItem === 'function' ? matInvItem(m) : null }));
  }
  if (view === 'docs') {
    return typeof invDocs === 'function' ? invDocs() : (Array.isArray(state.materialDocuments) ? state.materialDocuments : []);
  }
  return [];
}

function pantryFilterBuildBodyHtml(view) {
  const def = PANTRY_FILTER_DEFS[view];
  if (!def) return '';
  const f = pantryFilterLoad(view);
  const rows = pantryFilterDataset(view);
  let html = '';
  if (def.toggles && def.toggles.length) {
    html += `<div class="space-y-1 pb-2 border-b border-white/[0.06]">
      <div class="px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Schnellfilter</div>
      <div class="flex flex-wrap gap-1.5">
        ${def.toggles.map(tg => {
          const on = !!(f.toggles && f.toggles[tg.key]);
          return `<button type="button" onclick="pantryFilterSetToggle('${view}','${tg.key}', ${!on})"
            class="px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${on ? 'bg-cyan-500 text-zinc-950 border-cyan-500' : 'bg-zinc-800/80 border-border text-zinc-300 hover:text-white'}">${_pcEsc(tg.label)}</button>`;
        }).join('')}
      </div>
    </div>`;
  }
  if (def.hasDateRange) {
    html += `<div class="space-y-1.5 pb-2 border-b border-white/[0.06]">
      <div class="px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Zeitraum (Buchungsdatum)</div>
      <div class="grid grid-cols-2 gap-2">
        <input type="date" value="${_pcEsc(f.dateFrom || '')}" onchange="pantryFilterSetDate('${view}','from', this.value)" aria-label="Datum von"
          class="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-border text-xs text-zinc-200 outline-none focus:border-cyan-500" />
        <input type="date" value="${_pcEsc(f.dateTo || '')}" onchange="pantryFilterSetDate('${view}','to', this.value)" aria-label="Datum bis"
          class="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-border text-xs text-zinc-200 outline-none focus:border-cyan-500" />
      </div>
    </div>`;
  }
  html += (def.dims || []).map(dim => {
    const counts = new Map();
    rows.forEach(r => {
      const v = dim.get(r);
      counts.set(v, (counts.get(v) || 0) + 1);
    });
    const selected = new Set(Array.isArray(f.dims[dim.key]) ? f.dims[dim.key] : []);
    selected.forEach(v => { if (!counts.has(v)) counts.set(v, 0); });
    if (!counts.size) return '';
    const entries = Array.from(counts.entries()).sort((a, b) => {
      if (a[0] === PANTRY_EMPTY_VAL) return 1;
      if (b[0] === PANTRY_EMPTY_VAL) return -1;
      return b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'de');
    });
    return `
      <details class="group/f border-b border-white/[0.06] last:border-b-0 py-1"${selected.size ? ' open' : ''}>
        <summary class="cursor-pointer list-none [&::-webkit-details-marker]:hidden flex items-center justify-between gap-2 px-1 py-1.5 text-xs font-semibold text-zinc-200 hover:text-white">
          <span class="flex items-center gap-1.5">
            <span>${_pcEsc(dim.label)}</span>
            ${selected.size ? `<span class="px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-bold">${selected.size}</span>` : ''}
          </span>
          <span class="text-slate-500 text-[10px] transition-transform group-open/f:rotate-90">›</span>
        </summary>
        <div class="max-h-40 overflow-y-auto pl-1 pr-1 pb-1.5 space-y-0.5">
          ${entries.map(([val, cnt]) => {
            const on = selected.has(val);
            const lbl = _pantryDimLabel(val, dim.type);
            const vEsc = _pcEsc(val).replace(/'/g, '&#39;');
            return `<label class="flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-xs cursor-pointer hover:bg-white/[0.06] transition">
              <span class="flex items-center gap-2 min-w-0">
                <input type="checkbox" ${on ? 'checked' : ''} onchange="pantryFilterToggleDimVal('${view}','${dim.key}','${vEsc}', this.checked)"
                  class="w-3.5 h-3.5 rounded border-zinc-600 bg-zinc-900 accent-cyan-500 shrink-0" />
                <span class="truncate ${val === PANTRY_EMPTY_VAL ? 'text-slate-400 italic' : 'text-zinc-200'}">${_pcEsc(lbl)}</span>
              </span>
              <span class="text-[10px] tabular-nums text-slate-500 shrink-0">${cnt}</span>
            </label>`;
          }).join('')}
        </div>
      </details>`;
  }).join('');
  return html;
}

function pantryActiveFilterTagsHtml(view) {
  const def = PANTRY_FILTER_DEFS[view];
  if (!def) return '';
  const f = pantryFilterLoad(view);
  const tags = [];
  Object.keys(f.dims || {}).forEach(dk => {
    const arr = f.dims[dk];
    if (!Array.isArray(arr) || !arr.length) return;
    const dDef = (def.dims || []).find(x => x.key === dk);
    const dimLbl = dDef ? dDef.label : dk;
    const valLbl = arr.map(v => _pantryDimLabel(v, dDef && dDef.type)).join(', ');
    tags.push(`<span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-[11px] text-cyan-200">
      <span class="text-cyan-400/80">${_pcEsc(dimLbl)}:</span>
      <span class="font-medium max-w-[160px] truncate">${_pcEsc(valLbl)}</span>
      <button type="button" onclick="pantryFilterClearDim('${view}','${dk}')" aria-label="${_pcEsc(dimLbl)} entfernen" class="ml-0.5 text-cyan-300/80 hover:text-white">×</button>
    </span>`);
  });
  Object.keys(f.toggles || {}).forEach(tk => {
    if (!f.toggles[tk]) return;
    const tDef = (def.toggles || []).find(x => x.key === tk);
    tags.push(`<span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-[11px] text-cyan-200">
      <span class="font-medium">${_pcEsc(tDef ? tDef.label : tk)}</span>
      <button type="button" onclick="pantryFilterSetToggle('${view}','${tk}', false)" aria-label="Entfernen" class="ml-0.5 text-cyan-300/80 hover:text-white">×</button>
    </span>`);
  });
  if (f.dateFrom) {
    tags.push(`<span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-[11px] text-cyan-200">
      <span>Ab ${_pcEsc(f.dateFrom)}</span>
      <button type="button" onclick="pantryFilterSetDate('${view}','from','')" aria-label="Entfernen" class="ml-0.5 text-cyan-300/80 hover:text-white">×</button>
    </span>`);
  }
  if (f.dateTo) {
    tags.push(`<span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-[11px] text-cyan-200">
      <span>Bis ${_pcEsc(f.dateTo)}</span>
      <button type="button" onclick="pantryFilterSetDate('${view}','to','')" aria-label="Entfernen" class="ml-0.5 text-cyan-300/80 hover:text-white">×</button>
    </span>`);
  }
  if (!tags.length) return '';
  return `<div class="hidden md:flex items-center gap-1.5 flex-wrap pt-0.5">${tags.join('')}<button type="button" onclick="pantryFilterReset('${view}')" class="px-2 py-1 rounded-lg text-[11px] font-semibold text-zinc-400 hover:text-white underline">Alle zurücksetzen</button></div>`;
}

function pantryFilterSyncUi(view, rebuildBody) {
  if (typeof document === 'undefined') return;
  const cnt = pantryFilterActiveCount(view);
  const btn = document.getElementById(`pantryFilterBtn_${view}`);
  if (btn) {
    btn.className = `shrink-0 min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition ${cnt > 0 ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25' : 'bg-card border-border text-zinc-300 hover:text-white hover:bg-cardHover'}`;
    const lbl = btn.querySelector('.pantry-filter-lbl');
    if (lbl) lbl.textContent = cnt > 0 ? `Filter (${cnt})` : 'Filter';
  }
  const tagsEl = document.getElementById(`pantryFilterTags_${view}`);
  if (tagsEl) tagsEl.innerHTML = pantryActiveFilterTagsHtml(view);
  if (rebuildBody) {
    const bodyEl = document.getElementById(`pantryFilterBody_${view}`);
    if (bodyEl) bodyEl.innerHTML = pantryFilterBuildBodyHtml(view);
  }
}

function pantryFilterCloseAllMenus() {
  if (!_pantryFilterOpenView) return;
  ['items', 'docs'].forEach(v => {
    const menu = document.getElementById(`pantryFilterMenu_${v}`);
    const btn = document.getElementById(`pantryFilterBtn_${v}`);
    if (menu) menu.classList.add('hidden');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  });
  _pantryFilterOpenView = null;
}

function pantryFilterEnsureListeners() {
  if (_pantryFilterListenersBound || typeof document === 'undefined') return;
  _pantryFilterListenersBound = true;
  document.addEventListener('click', ev => {
    if (!_pantryFilterOpenView) return;
    const wrap = document.getElementById(`pantryFilterWrap_${_pantryFilterOpenView}`);
    if (wrap && wrap.contains(ev.target)) return;
    pantryFilterCloseAllMenus();
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && _pantryFilterOpenView) pantryFilterCloseAllMenus();
  });
}

function pantryFilterToggleMenu(view, ev) {
  if (ev) { ev.preventDefault(); ev.stopPropagation(); }
  pantryFilterEnsureListeners();
  if (typeof pantryColCloseAllMenus === 'function') pantryColCloseAllMenus();
  const menu = document.getElementById(`pantryFilterMenu_${view}`);
  const btn = document.getElementById(`pantryFilterBtn_${view}`);
  if (!menu) return;
  const wasOpen = _pantryFilterOpenView === view && !menu.classList.contains('hidden');
  pantryFilterCloseAllMenus();
  if (wasOpen) return;
  const bodyEl = document.getElementById(`pantryFilterBody_${view}`);
  if (bodyEl) bodyEl.innerHTML = pantryFilterBuildBodyHtml(view);
  menu.classList.remove('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'true');
  _pantryFilterOpenView = view;
}

function pantryFilterPickerHtml(view) {
  const cnt = pantryFilterActiveCount(view);
  const isOpen = _pantryFilterOpenView === view;
  return `
    <div id="pantryFilterWrap_${view}" class="hidden md:block relative shrink-0">
      <button id="pantryFilterBtn_${view}" type="button" onclick="pantryFilterToggleMenu('${view}', event)"
        title="Nach Dimensionen filtern" aria-label="Filter öffnen" aria-haspopup="dialog" aria-expanded="${isOpen ? 'true' : 'false'}"
        class="shrink-0 min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition ${cnt > 0 ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25' : 'bg-card border-border text-zinc-300 hover:text-white hover:bg-cardHover'}">
        <span class="pantry-filter-lbl">${cnt > 0 ? `Filter (${cnt})` : 'Filter'}</span>
      </button>
      <div id="pantryFilterMenu_${view}" role="dialog" aria-label="Filter"
        class="${isOpen ? '' : 'hidden '}absolute right-0 top-full mt-1.5 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-zinc-900 border border-border shadow-2xl overflow-hidden">
        <div class="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-white/10 bg-white/[0.02]">
          <div class="text-xs font-semibold text-white">Filter (UND-verknüpft)</div>
          <button type="button" onclick="pantryFilterCloseAllMenus()" aria-label="Schließen" class="w-6 h-6 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white text-xs flex items-center justify-center transition">✕</button>
        </div>
        <div id="pantryFilterBody_${view}" class="max-h-[60vh] overflow-y-auto px-3 py-2 space-y-2">${isOpen ? pantryFilterBuildBodyHtml(view) : ''}</div>
        <div class="px-3 py-2.5 border-t border-white/10 bg-white/[0.02] flex items-center justify-between gap-2">
          <button type="button" onclick="pantryFilterReset('${view}')" class="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-semibold text-zinc-200 hover:text-white transition">Alle zurücksetzen</button>
          <button type="button" onclick="pantryFilterCloseAllMenus()" class="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-xs font-semibold text-cyan-300 transition">Fertig</button>
        </div>
      </div>
    </div>`;
}

// Wiederherstellung nach Reload: Lager-Reiter und Artikelseite (Route wurde in app.js gelesen)
if (typeof window !== 'undefined') {
  if (window.__pendingInvTab) { invTab = window.__pendingInvTab; delete window.__pendingInvTab; }
  if (window.__pendingInvRepView) { invRepView = window.__pendingInvRepView; delete window.__pendingInvRepView; }
  if (window.__pendingInvItemKey) {
    invViewKey = window.__pendingInvItemKey;
    delete window.__pendingInvItemKey;
  }
  if (typeof refreshInitialNavSnapshot === 'function') refreshInitialNavSnapshot();
  if (typeof currentTab !== 'undefined' && currentTab === 'inventory' && typeof render === 'function') render();
}
