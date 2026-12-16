const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createEmberContext } = require('./env');

function loadSearchContext(initialState = {}, opts = {}) {
  const ctx = createEmberContext(['materials.js', 'inventory.js'], {
    snacks: [],
    ...initialState
  });

  const elements = new Map();
  const makeEl = (id, init = {}) => ({
    id,
    value: '',
    innerHTML: '',
    textContent: '',
    classList: {
      _set: new Set(),
      toggle(c, force) { if (force) this._set.add(c); else this._set.delete(c); },
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); }
    },
    focus() {},
    ...init
  });
  elements.set('snack-search-input', makeEl('snack-search-input'));
  elements.set('snack-search-results', makeEl('snack-search-results'));

  ctx.document = {
    addEventListener() {},
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, makeEl(id));
      return elements.get(id);
    }
  };
  ctx._elements = elements;
  ctx._toasts = [];
  ctx._modals = [];
  ctx._recipeLogs = [];
  ctx.AbortController = AbortController;
  ctx.GEMINI_KEY_STORAGE = 'ff_gemini_key';
  ctx.GEMINI_FAST_MODELS_TO_TRY = ['gemini-2.5-flash'];
  ctx.searchResultsCache = [];
  ctx.showToast = (msg) => { ctx._toasts.push(msg); };
  ctx.openModal = (html) => { ctx._modals.push(html); };
  ctx.closeModal = () => {};
  ctx.render = () => {};
  ctx.uiIcon = () => '';
  ctx.escapeHtmlAttr = (s) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  ctx.formatDisplayDate = (d) => d;
  ctx.getPreviousDateStr = (d) => d;
  ctx.confirmPastDayEdit = () => true;
  ctx.isAppOffline = () => Boolean(opts.offline);
  ctx.calcRecipeTotals = (r) => ({ kcal: r._kcal || 450, p: r._p || 25, c: r._c || 50, f: r._f || 12 });
  ctx.openRecipeLogDialog = (id, scale) => { ctx._recipeLogs.push({ id, scale }); };
  ctx.ensureDayLog = (d) => {
    if (!ctx.state.logs[d]) ctx.state.logs[d] = { entries: [] };
    return ctx.state.logs[d];
  };
  ctx.invHook = (log, items, force = false) => {
    if (typeof ctx.matResolveForItems === 'function') ctx.matResolveForItems(items);
    if (typeof ctx.invBookConsumption === 'function' && log && Array.isArray(log.entries) && log.entries.length) {
      return ctx.invBookConsumption(log.entries[log.entries.length - 1], items, force);
    }
    return null;
  };
  ctx.fetch = opts.fetch || (async () => { throw new Error('unexpected fetch'); });

  const appSrc = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const extractRange = (startMarker, endMarker) => {
    const s = appSrc.indexOf(startMarker);
    const e = appSrc.indexOf(endMarker, s);
    assert.ok(s >= 0, `Start marker not found: ${startMarker}`);
    assert.ok(e > s, `End marker not found: ${endMarker}`);
    return appSrc.slice(s, e);
  };

  const slices = [
    extractRange('const liveSearchTimers = {};', 'async function searchFoodsLive('),
    extractRange('function normalizeIngredientLookupText(raw)', 'function collectLocalCatalogCandidates('),
    extractRange('function renderSnackSearchResults(items, isLoadingMore = false)', 'function confirmSnackActionStock(')
  ].join('\n\n');

  vm.runInContext(slices, ctx, { filename: 'app-two-stage-slice.js' });
  return ctx;
}

test('Stufe 1: Stammsatz, Rezept & Historie werden priorisiert gefunden und lösen keinen externen Call aus', async () => {
  let fetchCalled = 0;
  const ctx = loadSearchContext({
    materials: [
      { id: 'mat-1', key: 'haferflocken-koelln', name: 'Haferflocken Kölln', materialType: 'RAW', baseUnit: 'g', yieldQuantity: 100, macrosPerYield: { kcal: 370, protein: 13.5, carbs: 58.7, fat: 7 } }
    ],
    recipes: [
      { id: 'rec-1', name: 'Hafer-Porridge', favorite: true, items: [{ name: 'Haferflocken Kölln', grams: 60 }] }
    ],
    logs: {
      '2026-12-05': {
        entries: [
          { id: 'e1', name: 'Hafermilch Barista (200ml)', kcal: 120, p: 2, c: 13, f: 6 }
        ]
      },
      '2026-12-04': {
        entries: [
          { id: 'e2', name: 'Hafermilch Barista (200ml)', kcal: 120, p: 2, c: 13, f: 6 }
        ]
      }
    }
  }, {
    fetch: async () => { fetchCalled++; throw new Error('Should not fetch'); }
  });

  const hits = ctx.getLocalFoodMatches('hafer');
  assert.equal(hits.length, 3);
  const sources = hits.map(h => h.source);
  assert.ok(sources.includes('Stammsatz'));
  assert.ok(sources.includes('Rezept'));
  assert.ok(sources.includes('Historie'));

  ctx._elements.get('snack-search-input').value = 'hafer';
  await ctx.runSnackSearch(true);
  assert.equal(fetchCalled, 0);
  const html = ctx._elements.get('snack-search-results').innerHTML;
  assert.ok(html.includes('Stammsatz'));
  assert.ok(html.includes('Rezept'));
  assert.ok(html.includes('Historie'));
  assert.ok(html.includes('Erweitert nach „hafer“ suchen'));
});

test('Stufe 2: Unbekanntes Produkt (Hanuta) fragt OFF zuerst ab und ergänzt Gemini bei < 3 vollständigen Treffern', async () => {
  const calls = [];
  const ctx = loadSearchContext({}, {
    fetch: async (url) => {
      calls.push(url);
      if (url.includes('openfoodfacts.org')) {
        return {
          ok: true,
          json: async () => ({
            products: [
              {
                code: '4008400401126',
                product_name_de: 'Hanuta',
                brands: 'Ferrero',
                serving_size: '22 g',
                nutriments: { 'energy-kcal_100g': 542, proteins_100g: 7.6, carbohydrates_100g: 54, fat_100g: 31.9 }
              }
            ]
          })
        };
      }
      if (url.includes('generativelanguage.googleapis.com')) {
        return {
          ok: true,
          json: async () => ({
            candidates: [{
              content: {
                parts: [{
                  text: JSON.stringify({
                    items: [
                      { name: 'Hanuta', brand: 'Ferrero', kcalPer100g: 542, proteinPer100g: 7.6, carbsPer100g: 54, fatPer100g: 31.9, servingSizeG: 22, servingLabel: '1 Schnitte' },
                      { name: 'Hanuta Minis', brand: 'Ferrero', kcalPer100g: 542, proteinPer100g: 7.6, carbsPer100g: 54, fatPer100g: 31.9, servingSizeG: 10.5, servingLabel: '1 Mini' }
                    ]
                  })
                }]
              }
            }]
          })
        };
      }
      throw new Error('Unexpected URL: ' + url);
    }
  });

  ctx.localStorage.setItem('ff_gemini_key', 'test-key-123');
  ctx._elements.get('snack-search-input').value = 'Hanuta';
  await ctx.runSnackSearch(true);

  assert.equal(calls.length, 2);
  assert.ok(calls[0].includes('openfoodfacts.org'));
  assert.ok(calls[1].includes('generativelanguage.googleapis.com'));

  // OFF zuerst, Duplikat "Hanuta (Ferrero)" von Gemini dedupliziert, "Hanuta Minis (Ferrero)" ergänzt
  assert.equal(ctx.searchResultsCache.length, 2);
  assert.equal(ctx.searchResultsCache[0].source, 'Open Food Facts');
  assert.equal(ctx.searchResultsCache[1].source, 'KI-Schätzung (Gemini)');

  const html = ctx._elements.get('snack-search-results').innerHTML;
  assert.ok(html.includes('+ Stammsatz'));
  assert.ok(html.includes('KI-Schätzung (Gemini)'));
});

test('Stufe 2: Bei >= 3 vollständigen OFF-Treffern wird Gemini nicht automatisch aufgerufen', async () => {
  const calls = [];
  const ctx = loadSearchContext({}, {
    fetch: async (url) => {
      calls.push(url);
      return {
        ok: true,
        json: async () => ({
          products: [
            { code: '1', product_name_de: 'Skyr Natur', brands: 'Arla', nutriments: { 'energy-kcal_100g': 62, proteins_100g: 11, carbohydrates_100g: 4, fat_100g: 0.2 } },
            { code: '2', product_name_de: 'Skyr Vanille', brands: 'Milbona', nutriments: { 'energy-kcal_100g': 85, proteins_100g: 9, carbohydrates_100g: 11, fat_100g: 0.2 } },
            { code: '3', product_name_de: 'Skyr Erdbeere', brands: 'Ja!', nutriments: { 'energy-kcal_100g': 80, proteins_100g: 8.5, carbohydrates_100g: 10, fat_100g: 0.2 } }
          ]
        })
      };
    }
  });

  ctx.localStorage.setItem('ff_gemini_key', 'test-key-123');
  ctx._elements.get('snack-search-input').value = 'Skyr';
  await ctx.runSnackSearch(true);

  assert.equal(calls.length, 1);
  assert.ok(calls[0].includes('openfoodfacts.org'));
  const html = ctx._elements.get('snack-search-results').innerHTML;
  assert.ok(html.includes('Auch per KI schätzen'));
});

test('+ Stammsatz legt RAW-Material an und öffnet Log-Maske ohne Sofort-Log; Ad-hoc-Log bläht Stamm nicht auf', () => {
  const ctx = loadSearchContext();
  ctx.searchResultsCache = [
    {
      name: 'Hanuta (Ferrero)',
      brand: 'Ferrero',
      ean: '4008400401126',
      source: 'Open Food Facts',
      isExternal: true,
      unit: 'g',
      defaultGrams: 22,
      servingSizeG: 22,
      servingLabel: '1 Schnitte',
      kcal100: 542,
      p100: 7.6,
      c100: 54,
      f100: 31.9
    },
    {
      name: 'Einmal-Snack (Gemini)',
      source: 'KI-Schätzung (Gemini)',
      isExternal: true,
      isGemini: true,
      unit: 'g',
      defaultGrams: 50,
      kcal100: 400,
      p100: 5,
      c100: 50,
      f100: 18
    }
  ];

  // 1) + Stammsatz auf Hanuta
  ctx.adoptSearchFoodAsMaster(0);
  assert.equal(ctx.state.materials.length, 1);
  assert.equal(ctx.state.materials[0].materialType, 'RAW');
  assert.equal(ctx.state.materials[0].name, 'Hanuta (Ferrero)');
  assert.equal(ctx._modals.length, 1); // Log-Maske geöffnet
  assert.equal(Object.keys(ctx.state.logs).length, 0); // NICHT automatisch geloggt!

  // 2) Ad-hoc Log auf Einmal-Snack ohne + Stammsatz
  ctx.openSnackSearchActionModal(1);
  ctx._elements.get('ssa-grams').value = '50';
  ctx._elements.get('ssa-unit').value = 'g';
  ctx.confirmSnackActionLog('today');
  assert.equal(ctx.state.materials.length, 1); // weiterhin nur Hanuta, kein Bloat!
  assert.equal(ctx.state.logs['2026-12-06'].entries.length, 1);
  assert.equal(ctx.state.logs['2026-12-06'].entries[0].kcal, 200);
});

test('Offline/Fehler-Fall zeigt manuellen Erfassungs-Fallback ohne Absturz', async () => {
  const ctx = loadSearchContext({}, {
    offline: true,
    fetch: async () => { throw new Error('Network offline'); }
  });
  ctx.localStorage.setItem('ff_gemini_key', 'test-key-123');
  ctx._elements.get('snack-search-input').value = 'UnbekanntesProdukt';
  await ctx.runSnackSearch(true);

  const html = ctx._elements.get('snack-search-results').innerHTML;
  assert.ok(html.includes('Manuell erfassen'));
  assert.ok(html.includes('Offline oder externe Suche nicht erreichbar'));
});
