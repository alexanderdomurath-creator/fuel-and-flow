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
  return n.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { maximumFractionDigits: 2 });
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
  if (s === 'stk' || s === 'stk.' || s === 'piece' || s === 'pieces' || s === 'pc' || s === 'pcs' || s === 'stück' || s === 'stueck' || s === 'x' || s === '×') return 'Stk';
  return 'g';
}

// Normalisiert eine Einheit für Bon-/Belegzeilen (fin_receipt_lines) ohne stillen 'g'-Fallback.
// Stück-/Multiplikator-Angaben werden zu 'x', echte Gewichte/Volumina bleiben erhalten,
// leere/unbekannte Einheiten ergeben null.
function uwNormalizeReceiptUnit(u) {
  const s = String(u === undefined || u === null ? '' : u).trim().toLowerCase();
  if (!s) return null;
  if (s === 'g' || s === 'kg' || s === 'mg' || s === 'ml' || s === 'l') return s;
  if (s === 'liter') return 'l';
  if (s === 'x' || s === '×' || s === '*' || s === 'stk' || s === 'stk.' || s === 'stück' || s === 'stueck' || s === 'piece' || s === 'pieces' || s === 'pc' || s === 'pcs') return 'x';
  if (s === 'blatt' || s === 'blätter' || s === 'blaetter' || s === 'sheet') return 'Blatt';
  if (s === 'wl') return 'WL';
  if (s === 'tabs' || s === 'tab') return 'Tabs';
  if (s === 'gänge' || s === 'gaenge' || s === 'gang') return 'Gänge';
  if (s === 'pfand') return 'Pfand';
  return null;
}

// Parst Menge und Einheit aus einem Bon-/Artikeltext ohne stillen 'g'-Fallback.
function parseReceiptQuantityAndUnit(text, opts = {}) {
  const raw = String(text || '').trim();
  const optUnit = uwNormalizeReceiptUnit(opts.unit);
  const out = { quantity: null, unit: optUnit, packSize: 0, packUnit: null, isPiece: optUnit === 'x' };
  if (!raw) return out;

  // 1. Multipack: "6 x 0,5 l", "6x500ml", "4 x 125 g"
  const multi = raw.match(/(?:^|\s)(\d{1,3})\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*(kg|mg|g|ml|l|cl|dl)\b/i);
  if (multi) {
    const q = parseInt(multi[1], 10);
    const sz = _ptToNum(multi[2]);
    const uRaw = multi[3].toLowerCase();
    out.quantity = q > 0 ? q : null;
    out.unit = 'x';
    out.packSize = sz > 0 ? sz : 0;
    out.packUnit = uRaw;
    out.isPiece = true;
    return out;
  }

  // 2. Stück-/Multiplikator-Angabe mit Zahl: "3 x", "3x", "3 ×", "3x Apfel", "Apfel 3x", "3 Stk", "3 Stück", "3 pc", "3 pcs"
  const pieceNum = raw.match(/^\s*(\d{1,3})\s*[x×*](?:\s|$)/i)
    || raw.match(/(?:^|\s)(\d{1,3})\s*[x×*](?:\s|$)/i)
    || raw.match(/(?:^|\s)(\d{1,3})\s*(?:stk\.?|stück|stueck|pieces?|pcs?)\b/i);
  if (pieceNum) {
    const q = parseInt(pieceNum[1], 10);
    out.quantity = q > 0 ? q : null;
    out.unit = 'x';
    out.isPiece = true;
    return out;
  }

  // 3. Gewicht / Volumen: "250 g", "0.5 kg", "1 l", "500 ml", "250 mg"
  const measure = raw.match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s*(kg|mg|g|ml|l|liter)\b/i);
  if (measure) {
    const val = _ptToNum(measure[1]);
    const uNorm = uwNormalizeReceiptUnit(measure[2]);
    out.quantity = val > 0 ? val : null;
    out.unit = uNorm;
    out.packSize = val > 0 ? val : 0;
    out.packUnit = uNorm;
    out.isPiece = false;
    return out;
  }

  // 4. Alleinstehendes Stück-Schlüsselwort ohne Zahl: "Stück", "Stk", "pc", "pcs"
  if (/(?:^|\s)(?:stk\.?|stück|stueck|pieces?|pcs?)\b/i.test(raw)) {
    out.unit = 'x';
    out.isPiece = true;
    return out;
  }

  return out;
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

function _uwPosNum(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Löst den positiven Umrechnungsfaktor (g oder ml je Stück/Gebinde) sicher ohne Div-by-Zero auf.
// Berücksichtigt unit_weight_g / grams_per_unit / unit_volume_ml / ml_per_unit / unitSize.
function uwGetConversionFactor({ item = null, material = null, invItem = null, unit = '' } = {}) {
  const wantU = String(unit || '').trim().toLowerCase();
  const sources = [
    { obj: item, name: 'item' },
    { obj: invItem, name: 'inventory' },
    { obj: material, name: 'material' }
  ];

  const pickWeight = (o) => o ? (_uwPosNum(o.unit_weight_g) || _uwPosNum(o.grams_per_unit)) : 0;
  const pickVolume = (o) => o ? (_uwPosNum(o.unit_volume_ml) || _uwPosNum(o.ml_per_unit)) : 0;
  const pickSize = (o) => o ? _uwPosNum(o.unitSize) : 0;

  if (wantU === 'ml' || wantU === 'l') {
    for (const s of sources) {
      const v = pickVolume(s.obj);
      if (v > 0) return { factor: v, massUnit: 'ml', source: s.name };
    }
    for (const s of sources) {
      const w = pickWeight(s.obj) || pickSize(s.obj);
      if (w > 0) return { factor: w, massUnit: 'ml', source: s.name };
    }
    return { factor: 0, massUnit: 'ml', source: 'none' };
  }

  for (const s of sources) {
    const w = pickWeight(s.obj);
    if (w > 0) return { factor: w, massUnit: 'g', source: s.name };
  }
  for (const s of sources) {
    const v = pickVolume(s.obj);
    if (v > 0) return { factor: v, massUnit: 'ml', source: s.name };
  }
  for (const s of sources) {
    const sz = pickSize(s.obj);
    if (sz > 0) {
      const u = String((s.obj && (s.obj.unit || s.obj.baseUnit)) || '').trim().toLowerCase();
      return { factor: sz, massUnit: u === 'ml' ? 'ml' : 'g', source: s.name };
    }
  }
  return { factor: 0, massUnit: 'g', source: 'none' };
}

// Zulässige Eingabeeinheiten für Rezept und Verzehr (duale Einheiten: Stück/Gebinde UND g/ml wählbar)
function uwAllowedUnits({ item = null, material = null, invItem = null, unit = '', baseUnits = ['g', 'ml', 'Stk'] } = {}) {
  const base = Array.isArray(baseUnits) && baseUnits.length ? baseUnits.slice() : ['g', 'ml', 'Stk'];
  if (uwIsPieceGood({ item, material, invItem, unit })) {
    const pieceU = uwPieceUnit({ item, material, invItem, unit });
    const out = [pieceU];
    for (const u of ['g', 'ml']) {
      if (!out.includes(u)) out.push(u);
    }
    for (const u of base) {
      if (!out.includes(u)) out.push(u);
    }
    return out;
  }
  return base;
}

// Löst Stückware-Status und Stückgewicht/-volumen strikt auf (ohne stilles 0-Ergebnis zu maskieren)
function uwResolvePieceWeight({ item = null, material = null, invItem = null, name = '', unit = '' } = {}) {
  const pieceGood = uwIsPieceGood({ item, material, invItem, unit });
  const pieceUnit = uwPieceUnit({ item, material, invItem, unit });
  const explicitDisabled = (item && item.isPieceFood === false) ||
    (material && material.isPieceFood === false) ||
    (invItem && invItem.isPieceFood === false);
  const conv = uwGetConversionFactor({ item, material, invItem, unit });
  const volConv = uwGetConversionFactor({ item, material, invItem, unit: 'ml' });
  let unitWeightG = conv.factor;
  const unitVolumeMl = [
    item && (item.unit_volume_ml || item.ml_per_unit),
    invItem && (invItem.unit_volume_ml || invItem.ml_per_unit),
    material && (material.unit_volume_ml || material.ml_per_unit)
  ].map(_uwPosNum).find(v => v > 0) || 0;
  if (!(unitWeightG > 0) && !explicitDisabled) {
    const effName = String(name || (item && item.name) || (invItem && invItem.name) || (material && material.name) || '').trim();
    const cat = uwFindDefault(effName, pieceGood ? 'g' : (unit || 'g'));
    if (cat && Number(cat.unit_weight_g) > 0) unitWeightG = Number(cat.unit_weight_g);
  }
  const hasValid = (Number.isFinite(unitWeightG) && unitWeightG > 0) || unitVolumeMl > 0;
  return {
    isPieceGood: pieceGood,
    pieceUnit,
    unitWeightG: Number.isFinite(unitWeightG) && unitWeightG > 0 ? unitWeightG : 0,
    unitVolumeMl,
    massUnit: conv.factor > 0 ? conv.massUnit : (unitVolumeMl > 0 ? 'ml' : (volConv.factor > 0 ? 'ml' : 'g')),
    hasValidWeight: hasValid
  };
}

// =====================================================================
// Zentrale Sinnhaftigkeits-Heuristik für „Stückzahl mitführen“
// Wird von Artikelstamm (lager.js), Erfassung/Bon-Parser (inventory.js),
// Materialstamm (materials.js) und Stash-Sync (finance-link.js) gemeinsam genutzt.
// =====================================================================
const PIECE_TRACKING_RULES = {
  discreteUnits: ['x', '×', 'pc', 'pcs', 'stk', 'stk.', 'stück', 'stueck', 'piece', 'pieces', 'blatt', 'blätter', 'blaetter', 'sheet', 'wl', 'tabs', 'tab', 'gänge', 'gaenge', 'gang', 'flasche', 'flaschen', 'fl', 'dose', 'dosen', 'packung', 'packungen', 'pck', 'pkg', 'beutel', 'glas', 'gläser', 'glaeser', 'becher', 'kapsel', 'kapseln', 'tablette', 'tabletten', 'portion', 'portionen', 'riegel', 'rolle', 'rollen', 'tube', 'tuben', 'kartusche', 'kartuschen', 'paar', 'set'],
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
  const multi = raw.match(/(?:^|\s)(\d{1,3})\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*(kg|mg|g|ml|l|cl|dl)\b/i);
  if (multi) {
    const q = parseInt(multi[1], 10);
    let sz = _ptToNum(multi[2]);
    const uRaw = multi[3].toLowerCase();
    let u = 'g';
    if (uRaw === 'kg') { sz = Math.round(sz * 1000 * 10) / 10; u = 'g'; }
    else if (uRaw === 'mg') { sz = Math.round((sz / 1000) * 10000) / 10000; u = 'g'; }
    else if (uRaw === 'l') { sz = Math.round(sz * 1000 * 10) / 10; u = 'ml'; }
    else if (uRaw === 'dl') { sz = Math.round(sz * 100 * 10) / 10; u = 'ml'; }
    else if (uRaw === 'cl') { sz = Math.round(sz * 10 * 10) / 10; u = 'ml'; }
    else if (uRaw === 'ml') { u = 'ml'; }
    if (q > 0) out.quantity = q;
    if (sz > 0) out.unitSize = sz;
    out.unit = u;
    out.hasMultipack = true;
  } else {
    // 2. Führende oder nachgestellte Stückzahl: "3x Apfel", "3 x Cola", "Apfel 3x", "3 Stk", "3 pcs"
    const lead = raw.match(/^\s*(\d{1,3})\s*[x×*]\s+\S/i)
      || raw.match(/(?:^|\s)(\d{1,3})\s*[x×*](?:\s|$)/i)
      || raw.match(/(?:^|\s)(\d{1,3})\s*(?:stk\.?|stück|stueck|pieces?|pcs?)\b/i);
    const hasPieceToken = !!lead || /(?:^|\s)(?:stk\.?|stück|stueck|pieces?|pcs?)\b/i.test(raw);
    if (lead) {
      const q = parseInt(lead[1], 10);
      if (q > 0) out.quantity = q;
    }
    // 3. Einzelgebinde mit Größe: "500 g Packung", "1,5 l Flasche", "250 ml"
    const single = raw.match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s*(kg|mg|g|ml|l)\b/i);
    if (single) {
      let sz = _ptToNum(single[1]);
      const uRaw = single[2].toLowerCase();
      let u = 'g';
      if (uRaw === 'kg') { sz = Math.round(sz * 1000 * 10) / 10; u = 'g'; }
      else if (uRaw === 'mg') { sz = Math.round((sz / 1000) * 10000) / 10000; u = 'g'; }
      else if (uRaw === 'l') { sz = Math.round(sz * 1000 * 10) / 10; u = 'ml'; }
      else if (uRaw === 'ml') { u = 'ml'; }
      if (sz > 0) out.unitSize = sz;
      out.unit = u;
      if (out.quantity === null) out.quantity = 1;
    } else if (hasPieceToken) {
      out.unit = 'x';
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
  if (rawU && !/^(g|kg|mg|ml|l|x|×|stk|stk\.|stück|stueck|piece|pieces|pc|pcs)$/i.test(rawU)) {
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

// =====================================================================
// Artikelstamm-Auflösung (inkl. Plural/Singular, Akzente, Markenreste),
// Herkunfts-Metadaten, KI-Cache & KI-Fallback mit Dirty-State-Schutz
// =====================================================================
const UW_AI_CACHE_STORAGE = 'fuel_and_flow_unit_ai_cache_v1';
const UW_AI_CACHE_MAX = 200;
const _uwAiInflight = new Map();
const _uwAiCooldown = new Map();

const UW_BRAND_NOISE_RE = /\b(rewe\s*bio|rewe\s*beste\s*wahl|edeka\s*bio|edeka|gut\s*&\s*guenstig|gut\s*und\s*guenstig|ja!|k-classic|alnatura|demeter|naturland|enerbio|bio\s*zentrale|dm\s*bio|rossmann|aldi|lidl|kaufland|penny|netto|bio|frisch|frische|frischer|frisches|deutsche|deutsches|spanische|spanisches|italienische|italienisches|niederlaendische|kl\.?\s*i+|klasse\s*[12i]+|lose|unverpackt|im\s*netz|netz|beutel|packung|schale|kiste|bund)\b/gi;

function _uwNormStrict(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function _uwStemDeToken(tok) {
  let t = String(tok || '').trim();
  if (t.length < 4) return t;
  if (t.endsWith('nen') && t.length > 5) return t.slice(0, -1); // zitronen -> zitrone? Wait: zitrone + n
  if (t.endsWith('en') && t.length > 5) return t.slice(0, -2);
  if (t.endsWith('er') && t.length > 5 && t === 'eier') return 'ei';
  if (t.endsWith('n') && t.length > 4) return t.slice(0, -1);
  if (t.endsWith('e') && t.length > 4) return t.slice(0, -1);
  if (t.endsWith('s') && t.length > 4) return t.slice(0, -1);
  return t;
}

function _uwNormRelaxed(s) {
  const pre = String(s || '')
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\b\d+(?:[.,]\d+)?\s*(kg|g|ml|l|stk|stueck|stück)\b/gi, ' ')
    .replace(UW_BRAND_NOISE_RE, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (!pre) return '';
  return pre.split(' ').filter(Boolean).map(_uwStemDeToken).join(' ');
}

function _uwMaterialDisplayNorm(name) {
  return _uwNormStrict(
    String(name || '')
      .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  );
}

// Sucht einen passenden Artikel im Materialstamm / Lagerbestand.
// Unterscheidet exakt (id, barcode, normalisierter Name/Alias) vs. unsicher (Singular/Plural/Markenbereinigung).
function uwFindMasterRecord(item, ctx = {}) {
  const it = item && typeof item === 'object' ? item : { name: String(item || '') };
  const materials = Array.isArray(ctx.materials)
    ? ctx.materials
    : (typeof state !== 'undefined' && Array.isArray(state.materials) ? state.materials : []);
  const inventory = ctx.inventory && typeof ctx.inventory === 'object'
    ? ctx.inventory
    : (typeof state !== 'undefined' && state.inventory && typeof state.inventory === 'object' ? state.inventory : {});

  const rawMats = materials.filter(m => m && m.materialType === 'RAW');
  const invList = Object.values(inventory).filter(Boolean);

  // 1. Exakte ID-Verknüpfung
  if (it.materialId) {
    const mById = (typeof ctx.matById === 'function' ? ctx.matById(it.materialId) : null)
      || rawMats.find(m => m.id === it.materialId)
      || null;
    if (mById) {
      const invM = (mById.invKey && inventory[mById.invKey]) || invList.find(x => x.foodId === mById.invKey || x.materialId === mById.id) || null;
      return { material: mById, invItem: invM, matchType: 'id', confidence: 'exact' };
    }
  }
  if (it.invKey && inventory[it.invKey]) {
    const invM = inventory[it.invKey];
    const mLinked = rawMats.find(m => m.invKey === it.invKey || m.id === invM.materialId) || null;
    return { material: mLinked, invItem: invM, matchType: 'id', confidence: 'exact' };
  }

  // 2. Exakter Barcode / EAN
  const ean = String(it.barcode || it.ean || '').trim();
  if (ean) {
    const mByEan = (typeof ctx.matByBarcode === 'function' ? ctx.matByBarcode(ean) : null)
      || rawMats.find(m => m.barcode === ean || (Array.isArray(m.eans) && m.eans.includes(ean)))
      || null;
    const invByEan = invList.find(x => x.barcode === ean || x.ean === ean) || null;
    if (mByEan || invByEan) {
      return { material: mByEan, invItem: invByEan, matchType: 'barcode', confidence: 'exact' };
    }
  }

  const cleanName = String(it.name || '').trim();
  if (!cleanName) return { material: null, invItem: null, matchType: 'none', confidence: 'none' };

  const strictTarget = _uwMaterialDisplayNorm(cleanName);
  const slugTarget = typeof ctx.matSlug === 'function'
    ? ctx.matSlug(cleanName)
    : (typeof matSlug === 'function' ? matSlug(cleanName) : strictTarget.replace(/\s+/g, '-'));

  // 3. Exakter normalisierter Name / Alias
  let matExact = rawMats.find(m => {
    if (_uwMaterialDisplayNorm(m.name) === strictTarget) return true;
    if (m.baseName && _uwMaterialDisplayNorm(m.baseName) === strictTarget) return true;
    const aliases = Array.isArray(m.aliases) ? m.aliases : [];
    return aliases.some(a => a === slugTarget || _uwMaterialDisplayNorm(a) === strictTarget);
  }) || null;

  let invExact = invList.find(x => _uwMaterialDisplayNorm(x.name) === strictTarget) || null;
  if (!invExact && matExact && matExact.invKey && inventory[matExact.invKey]) {
    invExact = inventory[matExact.invKey];
  }
  if (matExact || invExact) {
    return { material: matExact, invItem: invExact, matchType: 'name_exact', confidence: 'exact' };
  }

  // 4. Relaxed Match (Plural/Singular, Akzente, Markenreste) -> als Vorschlag markieren!
  const relaxedTarget = _uwNormRelaxed(cleanName);
  if (relaxedTarget && relaxedTarget.length >= 3) {
    const matRelaxed = rawMats.find(m => {
      const mNorm = _uwNormRelaxed(m.name);
      if (mNorm && mNorm === relaxedTarget) return true;
      if (m.baseName && _uwNormRelaxed(m.baseName) === relaxedTarget) return true;
      return Array.isArray(m.aliases) && m.aliases.some(a => _uwNormRelaxed(a) === relaxedTarget);
    }) || null;
    const invRelaxed = invList.find(x => _uwNormRelaxed(x.name) === relaxedTarget) || null;
    if (matRelaxed || invRelaxed) {
      return {
        material: matRelaxed,
        invItem: invRelaxed || (matRelaxed && matRelaxed.invKey ? inventory[matRelaxed.invKey] : null),
        matchType: 'name_relaxed',
        confidence: 'uncertain'
      };
    }
  }

  return { material: null, invItem: null, matchType: 'none', confidence: 'none' };
}

function _uwAiCacheKey(name, unit) {
  const n = _uwMaterialDisplayNorm(name);
  const u = uwNormalizeUnit(unit || 'Stk');
  return n ? `${n}|${u}` : '';
}

function _uwReadAiCache(storage = null) {
  const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!st) return {};
  try {
    const raw = st.getItem(UW_AI_CACHE_STORAGE);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function _uwWriteAiCache(cache, storage = null) {
  const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!st) return;
  try {
    const entries = Object.entries(cache || {});
    if (entries.length > UW_AI_CACHE_MAX) {
      entries.sort((a, b) => (Number(a[1]?.ts) || 0) - (Number(b[1]?.ts) || 0));
      const trimmed = Object.fromEntries(entries.slice(entries.length - UW_AI_CACHE_MAX));
      st.setItem(UW_AI_CACHE_STORAGE, JSON.stringify(trimmed));
      return;
    }
    st.setItem(UW_AI_CACHE_STORAGE, JSON.stringify(cache));
  } catch (e) {}
}

function uwGetAiCacheEntry(name, unit = 'Stk', storage = null) {
  const key = _uwAiCacheKey(name, unit);
  if (!key) return null;
  const cache = _uwReadAiCache(storage);
  const hit = cache[key];
  if (!hit || typeof hit !== 'object') return null;
  return hit;
}

function uwSetAiCacheEntry(name, unit, entry, storage = null) {
  const key = _uwAiCacheKey(name, unit);
  if (!key || !entry) return;
  const cache = _uwReadAiCache(storage);
  cache[key] = {
    unit: uwNormalizeUnit(entry.unit || unit || 'g'),
    unitWeightG: Number(entry.unitWeightG) > 0 ? Math.round(Number(entry.unitWeightG) * 10) / 10 : 0,
    densityGPerMl: Number(entry.densityGPerMl) > 0 ? Math.round(Number(entry.densityGPerMl) * 100) / 100 : 1,
    confidence: ['high', 'medium', 'low'].includes(entry.confidence) ? entry.confidence : 'medium',
    reason: String(entry.reason || '').slice(0, 120),
    ts: Date.now()
  };
  _uwWriteAiCache(cache, storage);
}

// Löst Einheit, erlaubte Einheiten, Stückgewicht & Herkunfts-Metadaten für eine Position auf.
// Priorität: 1) Manuell/Dirty -> 2) Artikelstamm (exakt) -> 3) Artikelstamm (Vorschlag) -> 4) Referenzkatalog -> 5) KI-Cache -> 6) Default
function uwResolveItemUnitMeta(item, ctx = {}) {
  const it = item && typeof item === 'object' ? item : { name: String(item || '') };
  const curMeta = it.unitMeta && typeof it.unitMeta === 'object' ? it.unitMeta : {};
  const itemUnit = it.unit ? uwNormalizeUnit(it.unit) : '';
  const itemWeight = uwGetConversionFactor({ item: it, unit: itemUnit || 'g' }).factor;

  const master = uwFindMasterRecord(it, ctx);
  const mat = master.material;
  const inv = master.invItem;

  const matUnitRaw = (mat && (mat.baseUnit || mat.unit)) || (inv && inv.unit) || '';
  const matUnit = matUnitRaw && !['PIECE', 'PORTION'].includes(String(matUnitRaw)) ? uwNormalizeUnit(matUnitRaw) : '';
  const matWeight = uwGetConversionFactor({ material: mat, invItem: inv, unit: itemUnit || matUnit || 'g' }).factor;
  const matDensity = Number((mat && mat.density) || (inv && inv.density) || 1) || 1;

  const pieceInfo = uwResolvePieceWeight({ item: it, material: mat, invItem: inv, name: it.name, unit: itemUnit || matUnit || '' });
  const allowedUnits = uwAllowedUnits({
    item: it,
    material: mat,
    invItem: inv,
    unit: itemUnit || matUnit || '',
    baseUnits: ctx.baseUnits || ['g', 'ml', 'Stk']
  });

  // 1. Explizit manuelle Eingabe (Dirty-State oder Altbestand mit gesetztem Gewicht ohne unitMeta)
  if (curMeta.source === 'manual' || curMeta.dirtyWeight || (itemWeight > 0 && !curMeta.source)) {
    return {
      unit: itemUnit || matUnit || (pieceInfo.isPieceGood ? pieceInfo.pieceUnit : 'g'),
      allowedUnits,
      unitWeightG: itemWeight > 0 ? itemWeight : (matWeight > 0 ? matWeight : pieceInfo.unitWeightG),
      densityGPerMl: matDensity,
      source: 'manual',
      sourceLabel: 'Manuell',
      confidence: 'high',
      reason: 'Vom Nutzer gesetzt',
      needsAi: false,
      isPieceGood: pieceInfo.isPieceGood,
      matchedMaterialId: master.confidence === 'exact' && mat ? mat.id : null,
      matchedMaterialName: mat ? mat.name : (inv ? inv.name : null),
      matchConfidence: master.confidence
    };
  }

  // 2. Artikelstamm (exakt oder unsicherer Vorschlag)
  if ((mat || inv) && (matWeight > 0 || matUnit)) {
    const isExact = master.confidence === 'exact';
    const catHit = uwFindDefault(it.name, itemUnit || matUnit || 'g');
    const effWeight = matWeight > 0 ? matWeight : (catHit ? catHit.unit_weight_g : 0);
    return {
      unit: itemUnit || (pieceInfo.isPieceGood ? pieceInfo.pieceUnit : (matUnit || 'g')),
      allowedUnits,
      unitWeightG: effWeight,
      densityGPerMl: matDensity,
      source: isExact ? 'material' : 'material_suggested',
      sourceLabel: isExact ? 'Artikelstamm' : 'Artikelstamm (Vorschlag)',
      confidence: isExact ? 'high' : 'low',
      reason: isExact
        ? `Aus Artikelstamm${mat ? `: ${mat.name}` : ''}`
        : `Ähnlicher Artikel: ${mat ? mat.name : inv.name}`,
      needsAi: effWeight <= 0 && (itemUnit === 'Stk' || pieceInfo.isPieceGood),
      isPieceGood: pieceInfo.isPieceGood,
      matchedMaterialId: isExact && mat ? mat.id : null,
      matchedMaterialName: mat ? mat.name : (inv ? inv.name : null),
      matchConfidence: master.confidence
    };
  }

  // 3. Lokale Standard-Referenztabelle (UNIT_WEIGHT_CATALOG)
  const catHit = uwFindDefault(it.name, itemUnit || 'g');
  if (catHit && catHit.unit_weight_g > 0) {
    return {
      unit: itemUnit || (pieceInfo.isPieceGood ? pieceInfo.pieceUnit : 'g'),
      allowedUnits,
      unitWeightG: catHit.unit_weight_g,
      densityGPerMl: 1,
      source: 'catalog',
      sourceLabel: 'Referenz',
      confidence: 'high',
      reason: `Standardgewicht (${catHit.key.replace(/_/g, ' ')})`,
      needsAi: false,
      isPieceGood: pieceInfo.isPieceGood,
      matchedMaterialId: null,
      matchedMaterialName: null,
      matchConfidence: 'none'
    };
  }

  // 4. KI-Cache
  const cacheHit = uwGetAiCacheEntry(it.name, itemUnit || 'Stk', ctx.storage)
    || uwGetAiCacheEntry(it.name, 'g', ctx.storage);
  if (cacheHit && (cacheHit.unitWeightG > 0 || cacheHit.unit)) {
    return {
      unit: itemUnit || cacheHit.unit || 'g',
      allowedUnits,
      unitWeightG: cacheHit.unitWeightG || 0,
      densityGPerMl: cacheHit.densityGPerMl || 1,
      source: 'ai',
      sourceLabel: 'KI-Schätzung',
      confidence: cacheHit.confidence || 'medium',
      reason: cacheHit.reason || 'KI-Schätzung aus Cache',
      needsAi: false,
      isPieceGood: pieceInfo.isPieceGood,
      matchedMaterialId: null,
      matchedMaterialName: null,
      matchConfidence: 'none'
    };
  }

  // 5. Fallback / KI erforderlich
  return {
    unit: itemUnit || 'g',
    allowedUnits,
    unitWeightG: itemWeight,
    densityGPerMl: 1,
    source: 'default',
    sourceLabel: 'Standard',
    confidence: 'low',
    reason: 'Kein Stückgewicht hinterlegt',
    needsAi: true,
    isPieceGood: pieceInfo.isPieceGood,
    matchedMaterialId: null,
    matchedMaterialName: null,
    matchConfidence: 'none'
  };
}

// Wendet aufgelöste Metadaten unter striktem Dirty-State-Schutz auf ein Item an
function uwApplyResolvedMetaToItem(item, resolved, opts = {}) {
  if (!item || typeof item !== 'object' || !resolved) return item;
  const meta = (item.unitMeta && typeof item.unitMeta === 'object') ? { ...item.unitMeta } : {};
  const dirtyUnit = Boolean(meta.dirtyUnit);
  const dirtyWeight = Boolean(meta.dirtyWeight);

  if (!dirtyUnit && resolved.unit && (opts.overwriteUnit || !item.unit)) {
    item.unit = resolved.unit;
  }
  if (!dirtyWeight && resolved.unitWeightG > 0 && (opts.overwriteWeight || !(Number(item.unitSize || item.unit_weight_g) > 0))) {
    item.unitSize = resolved.unitWeightG;
    item.unit_weight_g = resolved.unitWeightG;
  }
  if (!item.materialId && resolved.matchedMaterialId && resolved.matchConfidence === 'exact') {
    item.materialId = resolved.matchedMaterialId;
  }
  item.unitMeta = {
    ...meta,
    source: dirtyWeight || dirtyUnit ? 'manual' : resolved.source,
    sourceLabel: dirtyWeight || dirtyUnit ? 'Manuell' : resolved.sourceLabel,
    confidence: resolved.confidence || 'medium',
    reason: resolved.reason || '',
    matchedMaterialName: resolved.matchedMaterialName || null,
    matchConfidence: resolved.matchConfidence || 'none',
    aiStatus: opts.aiStatus || meta.aiStatus || ''
  };
  return item;
}

// Gekapselter KI-Fallback für Mengeneinheit & Stückgewicht mit Cache, In-Flight-Deduplizierung & Offline-Schutz
async function uwEstimateUnitWeightWithAI({
  name,
  unit = 'Stk',
  posType = 'L',
  forceRefresh = false,
  fetchImpl = null,
  apiKey = null,
  online = null,
  storage = null
} = {}) {
  const cleanName = String(name || '').trim();
  if (!cleanName || posType !== 'L') {
    return { ok: false, error: 'Nicht anwendbar' };
  }
  const normUnit = uwNormalizeUnit(unit || 'Stk');
  const cacheKey = _uwAiCacheKey(cleanName, normUnit);

  if (!forceRefresh) {
    const cached = uwGetAiCacheEntry(cleanName, normUnit, storage);
    if (cached && cached.unitWeightG > 0) {
      return { ok: true, cached: true, ...cached };
    }
    const failTs = _uwAiCooldown.get(cacheKey);
    if (failTs && Date.now() - failTs < 60000) {
      return { ok: false, cooldown: true, error: 'KI-Schätzung kürzlich fehlgeschlagen' };
    }
  }

  const isOnline = online !== null
    ? Boolean(online)
    : (typeof navigator === 'undefined' || navigator.onLine !== false);
  if (!isOnline) {
    return { ok: false, offline: true, error: 'Offline – Standardwerte aktiv' };
  }

  const key = apiKey !== null
    ? String(apiKey || '').trim()
    : (typeof localStorage !== 'undefined' ? (localStorage.getItem('fuel_and_flow_gemini_key') || '').trim() : '');
  if (!key) {
    return { ok: false, noKey: true, error: 'Kein Gemini-Key hinterlegt' };
  }

  if (!forceRefresh && _uwAiInflight.has(cacheKey)) {
    return _uwAiInflight.get(cacheKey);
  }

  const doFetch = fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!doFetch) {
    return { ok: false, error: 'Fetch nicht verfügbar' };
  }

  const promise = (async () => {
    const models = (typeof GEMINI_FAST_MODELS_TO_TRY !== 'undefined' && Array.isArray(GEMINI_FAST_MODELS_TO_TRY))
      ? GEMINI_FAST_MODELS_TO_TRY
      : ['gemini-2.5-flash', 'gemini-2.0-flash'];
    const body = JSON.stringify({
      contents: [{
        role: 'user',
        parts: [{
          text: `Schätze für das Lebensmittel "${cleanName}" (angeforderte Einheit: "${normUnit}") das typische Stück- bzw. Einheitsgewicht in Gramm für ein Ernährungstagebuch/Rezept in Deutschland. Gib die plausibelste Standard-Einheit ("g", "ml" oder "Stk"), das geschätzte Gewicht pro 1 Stück/Einheit in Gramm (unitWeightG, 0 wenn reines Schüttgut/Flüssigkeit ohne Stückgewicht), optional Dichte g/ml (densityGPerMl, Standard 1), Konfidenz ("high", "medium", "low") und eine kurze deutsche Begründung zurück.`
        }]
      }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            unit: { type: 'STRING' },
            unitWeightG: { type: 'NUMBER' },
            densityGPerMl: { type: 'NUMBER' },
            confidence: { type: 'STRING' },
            reason: { type: 'STRING' }
          },
          required: ['unit', 'unitWeightG', 'confidence', 'reason']
        }
      }
    });

    for (const model of models) {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const tid = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, 12000) : null;
      try {
        const res = await doFetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
            ...(ctrl ? { signal: ctrl.signal } : {})
          }
        );
        if (tid) clearTimeout(tid);
        if (!res || !res.ok) {
          if (res && ![404, 429, 500, 502, 503, 504].includes(res.status)) break;
          continue;
        }
        const data = await res.json();
        const text = typeof extractGeminiJsonText === 'function'
          ? extractGeminiJsonText(data)
          : (data?.candidates?.[0]?.content?.parts?.[0]?.text || '');
        const cleanJson = String(text || '').replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
        const parsed = JSON.parse(cleanJson);
        const estWeight = Number(parsed.unitWeightG) > 0 ? Math.round(Number(parsed.unitWeightG) * 10) / 10 : 0;
        const estUnit = uwNormalizeUnit(parsed.unit || normUnit);
        const out = {
          unit: estUnit,
          unitWeightG: estWeight,
          densityGPerMl: Number(parsed.densityGPerMl) > 0 ? Number(parsed.densityGPerMl) : 1,
          confidence: ['high', 'medium', 'low'].includes(parsed.confidence) ? parsed.confidence : 'medium',
          reason: String(parsed.reason || 'KI-Schätzung').trim().slice(0, 120)
        };
        uwSetAiCacheEntry(cleanName, normUnit, out, storage);
        _uwAiCooldown.delete(cacheKey);
        return { ok: true, cached: false, ...out };
      } catch (err) {
        if (tid) clearTimeout(tid);
      }
    }
    _uwAiCooldown.set(cacheKey, Date.now());
    return { ok: false, error: 'KI-Schätzung fehlgeschlagen' };
  })();

  _uwAiInflight.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    _uwAiInflight.delete(cacheKey);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    UNIT_WEIGHT_CATALOG,
    UW_DISCRETE_UNITS,
    PIECE_TRACKING_RULES,
    uwFindDefault,
    uwNormalizeUnit,
    uwNormalizeReceiptUnit,
    uwIsDiscreteUnit,
    uwIsPieceGood,
    uwPieceUnit,
    uwGetConversionFactor,
    uwAllowedUnits,
    uwResolvePieceWeight,
    uwResolveUnitWeight,
    uwIsPieceEligible,
    uwGramsToPieces,
    uwPiecesToGrams,
    uwFmtPieces,
    uwFormatWithPieces,
    parsePieceQuantityAndSize,
    parseReceiptQuantityAndUnit,
    resolvePieceTracking,
    shouldTrackPieceCount,
    uwFindMasterRecord,
    uwResolveItemUnitMeta,
    uwApplyResolvedMetaToItem,
    uwGetAiCacheEntry,
    uwSetAiCacheEntry,
    uwEstimateUnitWeightWithAI
  };
}
