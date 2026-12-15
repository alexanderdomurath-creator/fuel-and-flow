// =====================================================================
// Stückgewichts-Stammdaten & Umrechnung (Gewicht <-> Stückzahl)
// DOM-frei, abwärtskompatibel zu unitSize / trackDiscreteUnits.
// =====================================================================

const UNIT_WEIGHT_CATALOG = {
  version: '1.0.0',
  unit: 'g',
  notes: 'Durchschnittliche Stückgewichte (essbarer Anteil bzw. handelsübliches Verkaufsgewicht) für deutsche Supermarkt- und Discounter-Sortimente. Beeren, Kirschen, Trauben, Nüsse sowie Mehl/Flocken sind bewusst ausgeschlossen (rein grammbasiert).',
  categories: {
    obst: {
      apfel: { unit_weight_g: 150, aliases: ['äpfel', 'elstar', 'braeburn', 'pink lady', 'jonagold', 'gala', 'granny smith'], round_step: 0.5 },
      aprikose: { unit_weight_g: 45, aliases: ['aprikosen', 'marille'], round_step: 1 },
      avocado: { unit_weight_g: 180, aliases: ['avocados', 'hass avocado'], round_step: 0.25 },
      banane: { unit_weight_g: 120, aliases: ['bananen', 'bio-banane'], round_step: 0.5 },
      birne: { unit_weight_g: 160, aliases: ['birnen', 'abate fetel', 'conference', 'williams christ'], round_step: 0.5 },
      clementine: { unit_weight_g: 65, aliases: ['clementinen', 'mandarine', 'mandarinen', 'satsuma'], round_step: 1 },
      grapefruit: { unit_weight_g: 300, aliases: ['grapefruits', 'pampelmuse'], round_step: 0.5 },
      granatapfel: { unit_weight_g: 280, aliases: ['granatäpfel'], round_step: 0.5 },
      kaki: { unit_weight_g: 160, aliases: ['kakis', 'sharon', 'persimone'], round_step: 0.5 },
      kiwi: { unit_weight_g: 75, aliases: ['kiwis', 'kiwi gold'], round_step: 0.5 },
      limette: { unit_weight_g: 60, aliases: ['limetten'], round_step: 0.5 },
      mango: { unit_weight_g: 350, aliases: ['mangos', 'flugmango'], round_step: 0.25 },
      nektarine: { unit_weight_g: 130, aliases: ['nektarinen'], round_step: 0.5 },
      orange: { unit_weight_g: 180, aliases: ['orangen', 'saftorange', 'blutorange'], round_step: 0.5 },
      pfirsich: { unit_weight_g: 140, aliases: ['pfirsiche', 'plattpfirsich', 'weinbergpfirsich'], round_step: 0.5 },
      pflaume: { unit_weight_g: 45, aliases: ['pflaumen', 'zwetschge', 'zwetschgen'], round_step: 1 },
      zitrone: { unit_weight_g: 100, aliases: ['zitronen', 'bio-zitrone'], round_step: 0.5 }
    },
    gemuese: {
      aubergine: { unit_weight_g: 300, aliases: ['auberginen'], round_step: 0.5 },
      blumenkohl: { unit_weight_g: 800, aliases: ['blumenkohlkopf'], round_step: 0.25 },
      brokkoli: { unit_weight_g: 450, aliases: ['broccoli'], round_step: 0.25 },
      champignon: { unit_weight_g: 20, aliases: ['champignons', 'pilz', 'pilze'], round_step: 1 },
      chilischote: { unit_weight_g: 12, aliases: ['chili', 'peperoni'], round_step: 0.5 },
      fenchel: { unit_weight_g: 250, aliases: ['fenchelknolle'], round_step: 0.5 },
      fruehlingszwiebel: { unit_weight_g: 25, aliases: ['frühlingszwiebeln', 'lauchzwiebel', 'lauchzwiebeln'], round_step: 1 },
      gurke: { unit_weight_g: 400, aliases: ['salatgurke', 'schlangengurke', 'gurken'], round_step: 0.25 },
      minigurke: { unit_weight_g: 90, aliases: ['minigurken', 'snackgurke'], round_step: 0.5 },
      karotte: { unit_weight_g: 80, aliases: ['karotten', 'möhre', 'möhren', 'wurzel'], round_step: 0.5 },
      kartoffel: { unit_weight_g: 100, aliases: ['kartoffeln', 'festkochend', 'vorwiegend festkochend', 'mehligkochend'], round_step: 0.5 },
      knoblauchzehe: { unit_weight_g: 4, aliases: ['knoblauch', 'zehe knoblauch'], round_step: 1 },
      kohlrabi: { unit_weight_g: 250, aliases: ['kohlrabis'], round_step: 0.5 },
      lauch: { unit_weight_g: 220, aliases: ['porree', 'stange lauch'], round_step: 0.5 },
      mais: { unit_weight_g: 250, aliases: ['maiskolben', 'zuckermais'], round_step: 0.5 },
      paprika: { unit_weight_g: 160, aliases: ['gemüsepaprika', 'rote paprika', 'gelbe paprika', 'grüne paprika', 'spitzpaprika'], round_step: 0.5 },
      radieschen: { unit_weight_g: 12, aliases: ['radieschen einzeln'], round_step: 1 },
      rote_bete: { unit_weight_g: 150, aliases: ['rote beete', 'rote-bete-knolle'], round_step: 0.5 },
      schalotte: { unit_weight_g: 30, aliases: ['schalotten'], round_step: 0.5 },
      sellerie_stange: { unit_weight_g: 50, aliases: ['staudensellerie', 'stangensellerie'], round_step: 0.5 },
      suesskartoffel: { unit_weight_g: 280, aliases: ['süßkartoffel', 'süßkartoffeln'], round_step: 0.5 },
      tomate: { unit_weight_g: 110, aliases: ['tomaten', 'rispentomate', 'rispentomaten', 'strauchtomate'], round_step: 0.5 },
      fleisch_tomate: { unit_weight_g: 220, aliases: ['fleischtomate', 'ochsenherztomate'], round_step: 0.5 },
      cocktailtomate: { unit_weight_g: 15, aliases: ['cocktailtomaten', 'cherrytomate', 'cherrytomaten', 'kirschtomate'], round_step: 1 },
      zucchini: { unit_weight_g: 220, aliases: ['zucchinis'], round_step: 0.5 },
      zwiebel: { unit_weight_g: 80, aliases: ['zwiebeln', 'speisezwiebel', 'gemüsezwiebel', 'rote zwiebel'], round_step: 0.5 }
    },
    backwaren: {
      bagel: { unit_weight_g: 85, aliases: ['bagels', 'sesambagel'], round_step: 0.5 },
      baguette: { unit_weight_g: 250, aliases: ['steinofenbaguette', 'weizenbaguette'], round_step: 0.25 },
      baguettebroetchen: { unit_weight_g: 75, aliases: ['baguettebrötchen', 'aufbackbrötchen'], round_step: 1 },
      brezel: { unit_weight_g: 85, aliases: ['laugenbrezel', 'brezeln', 'butterbrezel'], round_step: 1 },
      broetchen_weizen: { unit_weight_g: 60, aliases: ['brötchen', 'weizenbrötchen', 'schrippe', 'semmel', 'kaiserbrötchen'], round_step: 1 },
      broetchen_koerner: { unit_weight_g: 75, aliases: ['körnerbrötchen', 'mehrkornbrötchen', 'weltmeisterbrötchen', 'kürbiskernbrötchen', 'roggenbrötchen'], round_step: 1 },
      ciabatta_broetchen: { unit_weight_g: 80, aliases: ['ciabattabrötchen', 'ciabatta-brötchen'], round_step: 1 },
      croissant: { unit_weight_g: 60, aliases: ['buttercroissant', 'croissants', 'schokocroissant'], round_step: 1 },
      fladenbrot: { unit_weight_g: 450, aliases: ['türkisches fladenbrot', 'pide'], round_step: 0.25 },
      laugenstange: { unit_weight_g: 85, aliases: ['laugenstangen', 'laugengebäck'], round_step: 1 },
      laugenbroetchen: { unit_weight_g: 75, aliases: ['laugenbrötchen', 'kastanie'], round_step: 1 },
      pita: { unit_weight_g: 65, aliases: ['pitabrot', 'fladenbrottasche'], round_step: 1 },
      scheibe_brot: { unit_weight_g: 50, aliases: ['brotscheibe', 'sauerteigbrot scheibe', 'mischbrot scheibe', 'vollkornbrot scheibe'], round_step: 0.5 },
      toastbrot_scheibe: { unit_weight_g: 25, aliases: ['toast', 'toastscheibe', 'buttertoast'], round_step: 1 },
      sandwich_toast_scheibe: { unit_weight_g: 38, aliases: ['sandwichtoast', 'american sandwich'], round_step: 1 },
      tortilla_wrap: { unit_weight_g: 62, aliases: ['wrap', 'wraps', 'weizentortilla', 'tortilla'], round_step: 1 }
    },
    sonstige_stueckartikel: {
      ei_m: { unit_weight_g: 58, aliases: ['ei', 'eier', 'hühnerei', 'bio-ei', 'freilandei'], round_step: 1 },
      ei_l: { unit_weight_g: 68, aliases: ['ei l', 'großes ei'], round_step: 1 },
      mozzarella_kugel: { unit_weight_g: 125, aliases: ['mozzarella', 'büffelmozzarella'], round_step: 0.5 },
      tofublock: { unit_weight_g: 200, aliases: ['tofu', 'räuchertofu', 'naturtofu'], round_step: 0.5 }
    }
  }
};

// Verarbeitete Produkte / Schüttgut / Flüssigkeiten nicht versehentlich über Teilwörter als Stückartikel matchen
const UW_EXCLUDE_PATTERN = /\b(saft|nektar|mus|mark|pueree|püree|sauce|sosse|soße|suppe|pulver|mehl|flocken|oel|öl|essig|likoer|likör|sirup|marmelade|konfituere|konfitüre|gelee|chips|salat|joghurt|quark|milch|drink|tee|gewuerz|gewürz|extrakt|paste|ketchup|aufstrich|creme|eis|sorbet|kompott|nektar|schorle|smoothie|konzentrat|flakes|granulat|stuecke|stücke|wuerfel|würfel|gerieben|scheibenkäse|haferflocken|reis|nudeln|pasta|zucker|salz)\b/i;

function _uwNorm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const _UW_INDEX = (() => {
  const list = [];
  const cats = UNIT_WEIGHT_CATALOG.categories || {};
  for (const [category, entries] of Object.entries(cats)) {
    for (const [key, def] of Object.entries(entries)) {
      const terms = [_uwNorm(key.replace(/_/g, ' ')), ...(def.aliases || []).map(_uwNorm)]
        .filter(Boolean);
      const uniqueTerms = Array.from(new Set(terms));
      list.push({
        key,
        category,
        unit_weight_g: Number(def.unit_weight_g) || 0,
        round_step: Number(def.round_step) || 1,
        terms: uniqueTerms
      });
    }
  }
  return list;
})();

// Sucht ein Standard-Stückgewicht in der Referenztabelle anhand des Namens
function uwFindDefault(name, unit = 'g') {
  const u = String(unit || 'g').trim().toLowerCase();
  if (u && u !== 'g' && u !== 'stk' && u !== 'stk.' && u !== 'piece' && u !== 'stück' && u !== 'stueck') {
    return null;
  }
  const norm = _uwNorm(name);
  if (!norm) return null;
  if (UW_EXCLUDE_PATTERN.test(norm)) return null;

  // 1. Exakter Treffer auf Key oder Alias
  for (const entry of _UW_INDEX) {
    if (entry.terms.includes(norm)) {
      return { key: entry.key, category: entry.category, unit_weight_g: entry.unit_weight_g, round_step: entry.round_step };
    }
  }

  // 2. Spezifischster Wort-/Phrasentreffer (längster Begriff gewinnt: z. B. "cherrytomaten" vor "tomate", "körnerbrötchen" vor "brötchen")
  const tokens = norm.split(' ').filter(Boolean);
  let best = null;
  let bestLen = 0;

  for (const entry of _UW_INDEX) {
    for (const term of entry.terms) {
      if (term.length < 2) continue;
      const paddedNorm = ` ${norm} `;
      const paddedTerm = ` ${term} `;
      let matched = paddedNorm.includes(paddedTerm);
      if (!matched && term.length >= 4) {
        // Komposita oder Plural-Varianten im Token (z. B. "rispentomaten", "bioapfel")
        matched = tokens.some(tok => tok === term || (tok.length > term.length && tok.endsWith(term)) || (tok.length > term.length + 1 && tok.endsWith(term + 'n')) || (tok.length > term.length + 1 && tok.endsWith(term + 'en')));
      }
      if (matched && term.length > bestLen) {
        best = entry;
        bestLen = term.length;
      }
    }
  }

  return best ? { key: best.key, category: best.category, unit_weight_g: best.unit_weight_g, round_step: best.round_step } : null;
}

// Prüft, ob eine Einheit für stückbasierte Umrechnung geeignet ist
function uwIsMassOrPieceUnit(unit) {
  const u = String(unit || 'g').trim().toLowerCase();
  return !u || u === 'g' || u === 'stk' || u === 'stk.' || u === 'piece' || u === 'stück' || u === 'stueck';
}

// Löst das effektive Stückgewicht (unit_weight_g / unitSize) samt Quelle und Rundungsstufe auf.
// Priorität: item -> material -> invItem -> Standard-Referenztabelle
function uwResolveUnitWeight({ item = null, material = null, invItem = null, name = '', unit = '' } = {}) {
  const effUnit = unit || (item && item.unit) || (invItem && invItem.unit) || (material && material.unit) || 'g';
  const effName = String(name || (item && item.name) || (invItem && invItem.name) || (material && material.name) || '').trim();

  // Explizit als Non-Food oder Nicht-Stückartikel markiert -> keine Zwangsumrechnung
  if ((item && (item.isPieceFood === false || item.nonFood === true)) ||
      (material && (material.isPieceFood === false || material.nonFood === true)) ||
      (invItem && (invItem.isPieceFood === false || invItem.nonFood === true))) {
    return { eligible: false, unit_weight_g: 0, round_step: 1, source: 'disabled', catalogKey: null };
  }

  const catalogHit = uwFindDefault(effName, effUnit);

  const itemW = Number((item && (item.unit_weight_g || item.unitSize)) || 0);
  if (itemW > 0 && uwIsMassOrPieceUnit(effUnit)) {
    return {
      eligible: true,
      unit_weight_g: itemW,
      round_step: Number(item && item.round_step) || (catalogHit ? catalogHit.round_step : 0.5),
      source: 'item',
      catalogKey: catalogHit ? catalogHit.key : null
    };
  }

  const matW = Number((material && (material.unit_weight_g || material.unitSize)) || 0);
  if (matW > 0 && uwIsMassOrPieceUnit(effUnit)) {
    return {
      eligible: true,
      unit_weight_g: matW,
      round_step: Number(material && material.round_step) || (catalogHit ? catalogHit.round_step : 0.5),
      source: 'material',
      catalogKey: catalogHit ? catalogHit.key : null
    };
  }

  const invW = Number((invItem && (invItem.unit_weight_g || invItem.unitSize)) || 0);
  if (invW > 0 && (uwIsMassOrPieceUnit(effUnit) || invItem.trackDiscreteUnits)) {
    return {
      eligible: true,
      unit_weight_g: invW,
      round_step: Number(invItem && invItem.round_step) || (catalogHit ? catalogHit.round_step : 1),
      source: 'inventory',
      catalogKey: catalogHit ? catalogHit.key : null
    };
  }

  if (catalogHit && catalogHit.unit_weight_g > 0 && uwIsMassOrPieceUnit(effUnit)) {
    return {
      eligible: true,
      unit_weight_g: catalogHit.unit_weight_g,
      round_step: catalogHit.round_step,
      source: 'catalog',
      catalogKey: catalogHit.key
    };
  }

  return { eligible: false, unit_weight_g: 0, round_step: 1, source: 'none', catalogKey: null };
}

function uwIsPieceEligible(opts) {
  return uwResolveUnitWeight(opts).eligible;
}

// Rechnet Gramm in Stückzahl um.
// mode: 'recipe' (nutzt round_step wie 0.5 / 0.25) | 'stock' (ganze Stücke)
function uwGramsToPieces(grams, unitWeightG, opts = {}) {
  const g = Number(grams);
  const w = Number(unitWeightG);
  if (!Number.isFinite(g) || g <= 0 || !Number.isFinite(w) || w <= 0) return null;

  const exact = g / w;
  const mode = opts.mode === 'stock' ? 'stock' : 'recipe';
  const step = mode === 'stock' ? 1 : (Number(opts.roundStep || opts.round_step) > 0 ? Number(opts.roundStep || opts.round_step) : 0.5);

  let pieces = Math.round(exact / step) * step;
  pieces = Math.round(pieces * 100) / 100;
  if (pieces <= 0 && exact > 0) pieces = step;

  return {
    pieces,
    exactPieces: Math.round(exact * 100) / 100,
    unit_weight_g: w,
    approx: Math.abs(exact - pieces) >= 0.02
  };
}

// Rechnet Stückzahl in Gramm um (Basis für Nährwerte, BOM und Durchschnittspreise)
function uwPiecesToGrams(pieces, unitWeightG) {
  const p = Number(pieces);
  const w = Number(unitWeightG);
  if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(w) || w <= 0) return 0;
  return Math.round(p * w * 10) / 10;
}

function uwFmtPieces(pieces) {
  const n = Number(pieces);
  if (!Number.isFinite(n) || n <= 0) return '0';
  return n.toLocaleString('de-DE', { maximumFractionDigits: 2 });
}

// Formatiert z. B. "600 g (~5 Stk)" oder "360 g (3 Stk)"
function uwFormatWithPieces(grams, resolvedOrWeight, opts = {}) {
  const g = Number(grams) || 0;
  const gLabel = `${Math.round(g * 10) / 10} g`.replace('.', ',');
  const w = typeof resolvedOrWeight === 'number'
    ? resolvedOrWeight
    : (resolvedOrWeight && resolvedOrWeight.eligible ? resolvedOrWeight.unit_weight_g : 0);
  const step = typeof resolvedOrWeight === 'object' && resolvedOrWeight ? resolvedOrWeight.round_step : opts.roundStep;
  const conv = uwGramsToPieces(g, w, { ...opts, roundStep: step });
  if (!conv) return gLabel;
  const prefix = conv.approx ? '~' : '';
  return `${gLabel} (${prefix}${uwFmtPieces(conv.pieces)} Stk)`;
}

const UW_DISCRETE_UNITS = ['Stk', 'Blatt', 'WL', 'Tabs', 'Gänge'];

function uwNormalizeUnit(u) {
  const s = String(u || '').trim().toLowerCase();
  if (s === 'ml' || s === 'l' || s === 'liter') return 'ml';
  if (s === 'blatt' || s === 'blätter' || s === 'blaetter' || s === 'sheet') return 'Blatt';
  if (s === 'wl') return 'WL';
  if (s === 'tabs' || s === 'tab') return 'Tabs';
  if (s === 'gänge' || s === 'gaenge' || s === 'gang') return 'Gänge';
  if (s === 'stk' || s === 'stk.' || s === 'piece' || s === 'stück' || s === 'stueck') return 'Stk';
  return 'g';
}

function uwIsDiscreteUnit(u) {
  return UW_DISCRETE_UNITS.includes(uwNormalizeUnit(u));
}

// Prüft, ob ein Artikel explizit als Stückware geführt wird (diskrete Einheit, trackDiscreteUnits oder isPieceFood === true)
function uwIsPieceGood({ item = null, material = null, invItem = null, unit = '' } = {}) {
  const candidates = [
    unit,
    item && item.unit,
    invItem && invItem.unit,
    material && (material.baseUnit || material.unit)
  ];
  if (candidates.some(u => u && uwIsDiscreteUnit(u))) return true;
  if ((invItem && invItem.trackDiscreteUnits === true) ||
      (material && material.trackDiscreteUnits === true) ||
      (item && item.trackDiscreteUnits === true)) return true;
  if ((item && item.isPieceFood === true) ||
      (material && material.isPieceFood === true) ||
      (invItem && invItem.isPieceFood === true)) return true;
  return false;
}

// Ermittelt die maßgebliche Stück-Einheit eines Stückware-Artikels (z. B. 'Stk', 'Blatt', 'Tabs')
function uwPieceUnit({ item = null, material = null, invItem = null, unit = '' } = {}) {
  const candidates = [
    invItem && invItem.unit,
    material && (material.baseUnit || material.unit),
    item && item.unit,
    unit
  ];
  for (const c of candidates) {
    if (c && uwIsDiscreteUnit(c)) return uwNormalizeUnit(c);
  }
  return 'Stk';
}

// Zulässige Eingabeeinheiten für Rezept und Verzehr (Stückware wird auf [pieceUnit] gesperrt)
function uwAllowedUnits({ item = null, material = null, invItem = null, unit = '', baseUnits = ['g', 'ml', 'Stk'] } = {}) {
  if (uwIsPieceGood({ item, material, invItem, unit })) {
    return [uwPieceUnit({ item, material, invItem, unit })];
  }
  return Array.isArray(baseUnits) && baseUnits.length ? baseUnits.slice() : ['g', 'ml', 'Stk'];
}

// Löst Stückware-Status und Stückgewicht strikt auf (ohne stilles 0-Ergebnis zu maskieren)
function uwResolvePieceWeight({ item = null, material = null, invItem = null, name = '', unit = '' } = {}) {
  const pieceGood = uwIsPieceGood({ item, material, invItem, unit });
  const pieceUnit = uwPieceUnit({ item, material, invItem, unit });
  const explicitDisabled = (item && item.isPieceFood === false) ||
    (material && material.isPieceFood === false) ||
    (invItem && invItem.isPieceFood === false);
  const direct = [
    item && (item.unit_weight_g || item.unitSize),
    invItem && (invItem.unit_weight_g || invItem.unitSize),
    material && (material.unit_weight_g || material.unitSize)
  ].map(Number).find(v => Number.isFinite(v) && v > 0) || 0;
  let unitWeightG = direct;
  if (!(unitWeightG > 0) && !explicitDisabled) {
    const effName = String(name || (item && item.name) || (invItem && invItem.name) || (material && material.name) || '').trim();
    const cat = uwFindDefault(effName, pieceGood ? 'g' : (unit || 'g'));
    if (cat && Number(cat.unit_weight_g) > 0) unitWeightG = Number(cat.unit_weight_g);
  }
  return {
    isPieceGood: pieceGood,
    pieceUnit,
    unitWeightG: Number.isFinite(unitWeightG) && unitWeightG > 0 ? unitWeightG : 0,
    hasValidWeight: Number.isFinite(unitWeightG) && unitWeightG > 0
  };
}

// =====================================================================
// Zentrale Sinnhaftigkeits-Heuristik für „Stückzahl mitführen“
// Wird von Artikelstamm (lager.js), Erfassung/Bon-Parser (inventory.js),
// Materialstamm (materials.js) und Stash-Sync (finance-link.js) gemeinsam genutzt.
// =====================================================================
const PIECE_TRACKING_RULES = {
  discreteUnits: ['stk', 'stk.', 'stück', 'stueck', 'piece', 'pieces', 'blatt', 'blätter', 'blaetter', 'sheet', 'wl', 'tabs', 'tab', 'gänge', 'gaenge', 'gang', 'flasche', 'flaschen', 'fl', 'dose', 'dosen', 'packung', 'packungen', 'pck', 'pkg', 'beutel', 'glas', 'gläser', 'glaeser', 'becher', 'kapsel', 'kapseln', 'tablette', 'tabletten', 'portion', 'portionen', 'riegel', 'rolle', 'rollen', 'tube', 'tuben', 'kartusche', 'kartuschen', 'paar', 'set'],
  positiveCategories: ['Haushalt & Hygiene', 'Getränke', 'Backwaren'],
  packagedCategories: ['Tiefkühl', 'Süßes & Snacks', 'Milchprodukte'],
  positiveAccountTags: ['DEPOSIT', 'SPORT_GEAR', 'SUPPLEMENT_STOCK'],
  assetAccountPattern: /^14[1-9]\d$/,
  discountOrFeePattern: /\b(rabatt|gutschein|coupon|nachlass|skonto|bonuspunkt|bonuspunkte|payback|treuepunkt|treuepunkte|pauschale|verbrauchspauschale|liefergebuehr|liefergebühr|versandkosten|trinkgeld|servicegebuehr|servicegebühr|sammelposition|mindermengenzuschlag)\b/i,
  looseBulkPattern: /\b(lose|unverpackt|schuettware|schüttware|abgewogen|waage|literware|tankstelle|zapfsaeule|zapfsäule|offen)\b/i,
  fuelPattern: /\b(benzin|diesel|super\s*e5|super\s*e10|kraftstoff|sprit|e5|e10|adblue)\b/i,
  containerKeywords: [
    { re: /(?:flasche|flaschen)\b|\b(?:fl\.?|pet|einweg|mehrweg)\b/i, label: 'Flasche' },
    { re: /(?:dose|dosen)\b|\bcan\b/i, label: 'Dose' },
    { re: /(?:packung|packungen|beutel|karton|kiste|kasten|tetrapak)\b|\b(?:pck\.?|pkg\.?|pack|tuete|tüte|tray|tetra)\b/i, label: 'Packung' },
    { re: /\b(?:glas|glaeser|gläser)\b/i, label: 'Glas' },
    { re: /(?:becher)\b/i, label: 'Becher' },
    { re: /(?:kapsel|kapseln|tablette|tabletten)\b|\b(?:tab|tabs|cap|caps|softgel|pille|pillen)\b/i, label: 'Kapsel' },
    { re: /(?:riegel)\b|\bbar\b/i, label: 'Riegel' },
    { re: /(?:rolle|rollen)\b/i, label: 'Rolle' },
    { re: /(?:tube|tuben)\b|\b(?:tiegel|spender|spray|flakon)\b/i, label: 'Stück' },
    { re: /(?:kartusche|kartuschen|patrone|patronen|batterie|batterien|gluehbirne|glühbirne|ersatzteil|laufschuh|laufschuhe)\b|\b(?:akku|lampe|filter|schlauch|reifen|kette|schuh)\b/i, label: 'Stück' },
    { re: /(?:portion|portionen|ampulle|ampullen)\b|\b(?:sachet|stick|sticks)\b/i, label: 'Portion' }
  ]
};

function _ptToNum(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const s = String(v === undefined || v === null ? '' : v).trim().replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

// Erkennt Doppelangaben und Stückzahlen aus Artikel-/Bon-Texten:
// z. B. "6 x 0,5 l" -> { quantity: 6, unitSize: 500, unit: 'ml', unitLabel: 'Flasche' }
//       "500 g Packung" -> { quantity: 1, unitSize: 500, unit: 'g', unitLabel: 'Packung' }
//       "3x Proteinriegel" -> { quantity: 3, unitSize: 0, unit: '', unitLabel: 'Riegel' }
function parsePieceQuantityAndSize(text, opts = {}) {
  const raw = String(text || '').trim();
  const out = { quantity: null, unitSize: 0, unit: '', unitLabel: '', hasMultipack: false };
  if (!raw) return out;

  // 1. Multipack: "6 x 0,5 l", "6x500ml", "4 x 125 g"
  const multi = raw.match(/(?:^|\s)(\d{1,3})\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|cl|dl)\b/i);
  if (multi) {
    const q = parseInt(multi[1], 10);
    let sz = _ptToNum(multi[2]);
    const uRaw = multi[3].toLowerCase();
    let u = 'g';
    if (uRaw === 'kg') { sz = Math.round(sz * 1000 * 10) / 10; u = 'g'; }
    else if (uRaw === 'l') { sz = Math.round(sz * 1000 * 10) / 10; u = 'ml'; }
    else if (uRaw === 'dl') { sz = Math.round(sz * 100 * 10) / 10; u = 'ml'; }
    else if (uRaw === 'cl') { sz = Math.round(sz * 10 * 10) / 10; u = 'ml'; }
    else if (uRaw === 'ml') { u = 'ml'; }
    if (q > 0) out.quantity = q;
    if (sz > 0) out.unitSize = sz;
    out.unit = u;
    out.hasMultipack = true;
  } else {
    // 2. Führende oder nachgestellte Stückzahl: "3x Apfel", "3 x Cola", "Apfel 3x"
    const lead = raw.match(/^\s*(\d{1,3})\s*[x×*]\s+\S/i) || raw.match(/(?:^|\s)(\d{1,3})\s*[x×*](?:\s|$)/i);
    if (lead) {
      const q = parseInt(lead[1], 10);
      if (q > 0) out.quantity = q;
    }
    // 3. Einzelgebinde mit Größe: "500 g Packung", "1,5 l Flasche", "250 ml"
    const single = raw.match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b/i);
    if (single) {
      let sz = _ptToNum(single[1]);
      const uRaw = single[2].toLowerCase();
      let u = 'g';
      if (uRaw === 'kg') { sz = Math.round(sz * 1000 * 10) / 10; u = 'g'; }
      else if (uRaw === 'l') { sz = Math.round(sz * 1000 * 10) / 10; u = 'ml'; }
      else if (uRaw === 'ml') { u = 'ml'; }
      if (sz > 0) out.unitSize = sz;
      out.unit = u;
      if (out.quantity === null) out.quantity = 1;
    }
  }

  for (const kw of PIECE_TRACKING_RULES.containerKeywords) {
    if (kw.re.test(raw)) {
      out.unitLabel = kw.label;
      break;
    }
  }
  if (!out.unitLabel && out.hasMultipack && (out.unit === 'ml' || opts.unit === 'ml')) {
    out.unitLabel = 'Flasche';
  }
  return out;
}

function _ptIsDiscreteRawUnit(u) {
  const s = String(u || '').trim().toLowerCase();
  if (!s) return false;
  return PIECE_TRACKING_RULES.discreteUnits.includes(s) || uwIsDiscreteUnit(u);
}

function _ptInferUnitLabel(name, rawUnit, category, accountTag) {
  if (accountTag === 'DEPOSIT') return 'Pfand';
  const rawU = String(rawUnit || '').trim();
  if (rawU && !/^(g|kg|ml|l|stk|stk\.|stück|stueck|piece|pieces)$/i.test(rawU)) {
    return rawU;
  }
  for (const kw of PIECE_TRACKING_RULES.containerKeywords) {
    if (kw.re.test(name)) return kw.label;
  }
  if (category === 'Getränke') return 'Flasche';
  return 'Stück';
}

// Zentrale Bewertung, ob „Stückzahl mitführen“ fachlich und technisch sinnvoll ist.
function resolvePieceTracking(itemOrContext) {
  const ctx = (itemOrContext && typeof itemOrContext === 'object') ? itemOrContext : {};
  const item = ctx.item || ctx;
  const invItem = ctx.invItem || null;
  const material = ctx.material || null;

  const manualOverride = Boolean(
    ctx.pieceCountManualOverride === true ||
    item.pieceCountManualOverride === true ||
    (invItem && invItem.pieceCountManualOverride === true) ||
    (material && material.pieceCountManualOverride === true)
  );
  const explicitTrack =
    (typeof item.trackDiscreteUnits === 'boolean' ? item.trackDiscreteUnits : null) ??
    (invItem && typeof invItem.trackDiscreteUnits === 'boolean' ? invItem.trackDiscreteUnits : null) ??
    (material && typeof material.trackDiscreteUnits === 'boolean' ? material.trackDiscreteUnits : null);

  const name = String(ctx.name || item.name || item.rawName || (invItem && invItem.name) || (material && material.name) || '').trim();
  const rawName = String(ctx.rawName || item.rawName || name).trim();
  const rawUnit = String(ctx.unit || item.unit || (invItem && invItem.unit) || (material && (material.baseUnit || material.unit)) || '').trim();
  const normUnit = rawUnit ? uwNormalizeUnit(rawUnit) : 'g';
  const category = String(ctx.category || item.category || (invItem && invItem.category) || '').trim();
  const accountTag = String(ctx.accountTag || item.accountTag || '').trim().toUpperCase();
  const accountId = String(ctx.accountId || item.accountId || item.assetAccount || '').trim();
  const consumptionType = String(ctx.consumptionType || item.consumptionType || '').trim().toUpperCase();
  const isNonFood = Boolean(ctx.nonFood || item.nonFood || (invItem && invItem.nonFood) || (material && material.nonFood));
  const isSupplement = Boolean(ctx.supplement || item.supplement || (invItem && invItem.supplement) || accountTag === 'SUPPLEMENT_STOCK');
  const quantity = _ptToNum(ctx.quantity !== undefined ? ctx.quantity : item.quantity);
  const packSize = _ptToNum(ctx.packSizeGrams !== undefined ? ctx.packSizeGrams : (item.packSizeGrams ?? item.defaultPackSize ?? (invItem && invItem.defaultPackSize)));
  const unitSize = _ptToNum(ctx.unitSize !== undefined ? ctx.unitSize : (item.unit_weight_g || item.unitSize || (invItem && (invItem.unit_weight_g || invItem.unitSize)) || (material && (material.unit_weight_g || material.unitSize))));
  const parsed = parsePieceQuantityAndSize(`${rawName} ${name}`, { unit: normUnit });
  const suggestedUnitSize = unitSize > 0 ? unitSize : (parsed.unitSize > 0 ? parsed.unitSize : (packSize > 0 ? packSize : 0));
  const derivedQuantity = quantity > 0 ? quantity : parsed.quantity;
  const suggestedUnitLabel = String(
    item.unitLabel || (invItem && invItem.unitLabel) || parsed.unitLabel || _ptInferUnitLabel(`${rawName} ${name}`, rawUnit, category, accountTag)
  ).trim() || 'Stück';

  if (manualOverride && explicitTrack !== null) {
    return {
      track: explicitTrack,
      manualOverride: true,
      reason: 'manual_override',
      suggestedUnitLabel,
      suggestedUnitSize,
      derivedQuantity,
      unit: rawUnit || normUnit
    };
  }

  // 1. Explizite Ausschlüsse (Rabatte, Gutscheine, Pauschalen, Kraftstoff, lose Schüttware)
  const combinedText = `${rawName} ${name}`.trim();
  if (PIECE_TRACKING_RULES.discountOrFeePattern.test(combinedText)) {
    return { track: false, manualOverride: false, reason: 'discount_or_fee', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }
  if (accountTag === 'FUEL' || PIECE_TRACKING_RULES.fuelPattern.test(combinedText)) {
    return { track: false, manualOverride: false, reason: 'fuel_liquid', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }
  if (PIECE_TRACKING_RULES.looseBulkPattern.test(combinedText) && !_ptIsDiscreteRawUnit(rawUnit)) {
    return { track: false, manualOverride: false, reason: 'bulk_or_loose', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }
  if (item.isPieceFood === false || (invItem && invItem.isPieceFood === false) || (material && material.isPieceFood === false)) {
    return { track: false, manualOverride: false, reason: 'piece_disabled', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }

  // 2. Positive Kriterien
  if (_ptIsDiscreteRawUnit(rawUnit)) {
    return { track: true, manualOverride: false, reason: 'discrete_unit', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }
  if (PIECE_TRACKING_RULES.positiveAccountTags.includes(accountTag) || PIECE_TRACKING_RULES.assetAccountPattern.test(accountId)) {
    return { track: true, manualOverride: false, reason: accountTag === 'DEPOSIT' ? 'deposit' : 'account_or_asset', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }
  if (isSupplement) {
    return { track: true, manualOverride: false, reason: 'supplement', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }
  if (derivedQuantity !== null && derivedQuantity > 1) {
    return { track: true, manualOverride: false, reason: 'quantity_gt_1', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }
  if (parsed.hasMultipack || parsed.unitLabel) {
    return { track: true, manualOverride: false, reason: 'container_or_multipack', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }
  if (consumptionType === 'DIRECT_FOOD') {
    // Reine Außer-Haus-/Verbrauchspauschale (1x ohne Gebinde/Stückeinheit) -> false
    return { track: false, manualOverride: false, reason: 'direct_consumption_flat', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }
  if (isNonFood || category === 'Haushalt & Hygiene') {
    return { track: true, manualOverride: false, reason: 'household_or_nonfood', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }
  if (category === 'Getränke' && (normUnit === 'ml' || suggestedUnitSize > 0) && String(rawUnit).toLowerCase() !== 'l') {
    return { track: true, manualOverride: false, reason: 'beverage_container', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }
  if (unitSize > 0 || (invItem && Number(invItem.defaultPackSize) > 0) || (item && Number(item.defaultPackSize) > 0)) {
    return { track: true, manualOverride: false, reason: 'has_unit_or_pack_size', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }
  const catHit = uwFindDefault(name, normUnit);
  if (catHit && catHit.unit_weight_g > 0) {
    return { track: true, manualOverride: false, reason: 'piece_catalog', suggestedUnitLabel, suggestedUnitSize: catHit.unit_weight_g, derivedQuantity, unit: rawUnit || normUnit };
  }
  if (PIECE_TRACKING_RULES.packagedCategories.includes(category) && packSize > 0) {
    return { track: true, manualOverride: false, reason: 'packaged_category', suggestedUnitLabel, suggestedUnitSize, derivedQuantity, unit: rawUnit || normUnit };
  }

  return {
    track: false,
    manualOverride: false,
    reason: 'weight_or_bulk_default',
    suggestedUnitLabel,
    suggestedUnitSize,
    derivedQuantity,
    unit: rawUnit || normUnit
  };
}

function shouldTrackPieceCount(itemOrContext) {
  return resolvePieceTracking(itemOrContext).track;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    UNIT_WEIGHT_CATALOG,
    UW_DISCRETE_UNITS,
    PIECE_TRACKING_RULES,
    uwFindDefault,
    uwNormalizeUnit,
    uwIsDiscreteUnit,
    uwIsPieceGood,
    uwPieceUnit,
    uwAllowedUnits,
    uwResolvePieceWeight,
    uwResolveUnitWeight,
    uwIsPieceEligible,
    uwGramsToPieces,
    uwPiecesToGrams,
    uwFmtPieces,
    uwFormatWithPieces,
    parsePieceQuantityAndSize,
    resolvePieceTracking,
    shouldTrackPieceCount
  };
}
