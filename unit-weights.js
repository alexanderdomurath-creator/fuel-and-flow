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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    UNIT_WEIGHT_CATALOG,
    UW_DISCRETE_UNITS,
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
    uwFormatWithPieces
  };
}
