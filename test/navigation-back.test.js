const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function extractBlock(src, startMarker, endMarker) {
  const start = src.indexOf(startMarker);
  assert.notEqual(start, -1, `Startmarker nicht gefunden: ${startMarker}`);
  const end = src.indexOf(endMarker, start);
  assert.notEqual(end, -1, `Endmarker nicht gefunden: ${endMarker}`);
  return src.slice(start, end);
}

function createNavHarness() {
  const appSrc = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const lagerSrc = fs.readFileSync(path.join(__dirname, '..', 'lager.js'), 'utf8');
  const sportSrc = fs.readFileSync(path.join(__dirname, '..', 'sport.js'), 'utf8');

  const navCore = extractBlock(appSrc, '// ---------- NAVIGATION & UI STATE ----------', 'function setHeatmapMetric(metric)');
  const foodSegBlock = extractBlock(appSrc, 'function getActiveFoodSegments()', 'function renderFoodTab()');
  const moreBlock = extractBlock(appSrc, 'let moreSection = \'overview\';', 'function getBottomBarTabs()');
  const dashHomeBlock = extractBlock(appSrc, 'function openDashboardHome()', 'function moveNavTab(');
  const recipeNavBlock = extractBlock(appSrc, 'let recipeDetailBackStack = [];', 'function addSingleRecipeToShoppingList(');
  const recipeEditBlock = extractBlock(appSrc, 'function startNewRecipe()', 'function setBuilderSlotTarget(');

  const lagerTabBlock = extractBlock(lagerSrc, 'function invSetTab(tab)', 'function invRenderWasteList()');
  const lagerItemBlock = extractBlock(lagerSrc, 'let invViewKey = null;', 'function invMovementsFor(key)');
  const lagerRepBlock = extractBlock(lagerSrc, 'function invRepSetView(v)', 'function invRepSet(field, v)');

  const sportSegBlock = extractBlock(sportSrc, "let sportSegment = 'training';", 'const ICON_EDIT');
  const sportPlacesBlock = extractBlock(sportSrc, 'function setSportMobilityTab(val)', 'function toggleSportMobilityHideHome()');
  const sportExBlock = extractBlock(sportSrc, 'let exerciseDetailBackStack = [];', 'function setExercisePrimaryMuscle(');

  const historyStack = [{ state: { ffNavDepth: 0 }, url: '#dashboard' }];
  let historyIdx = 0;
  let renderCalls = 0;
  let modalOpen = false;
  let shoppingOverlayOpen = false;
  let headerMenuClosed = false;
  let confirmClosed = false;

  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Array,
    Object,
    Number,
    String,
    Boolean,
    encodeURIComponent,
    decodeURIComponent,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: (fn) => fn(),
    appLang: 'de',
    foodSegment: 'log',
    viewingRecipeId: null,
    recipeDetailScale: 1,
    recipeCostSplitScale: null,
    recipeDetailHistoryPushed: false,
    builderSlotTargetIdx: null,
    invTab: 'stock',
    invDocFilter: 'all',
    invRepView: 'use',
    sportMobilityTab: 'dashboard',
    sportMobilityBackState: null,
    sportPlacesHistoryPushed: false,
    sportPlacesQuery: '',
    sportPlacesDate: '',
    sportDraft: null,
    sportLiveOpen: false,
    sportPickerState: null,
    shoppingQtyDraft: null,
    shoppingListHistoryPushed: false,
    fioriActiveAnchorId: '',
    state: {
      selectedDate: '2026-12-17',
      recipes: [{ id: 'rec_1', name: 'Porridge', items: [] }],
      inventory: {
        hafer: { foodId: 'hafer', name: 'Haferflocken', currentGrams: 500, nutr: { kcal: 370 } }
      }
    },
    getTodayStr: () => '2026-12-17',
    isModuleEnabled: () => true,
    invEnsureState: () => {},
    invNutrSearch: () => {},
    canonicalizeExercise: (raw) => ({ name: String(raw || '').trim() }),
    normalizePieceRecipeItem: () => {},
    buildRecipeDraftFromTemplate: (found) => JSON.parse(JSON.stringify(found)),
    showToast: () => {},
    render: () => { renderCalls += 1; },
    closeModal: () => { modalOpen = false; },
    closeConfirmDialog: () => { confirmClosed = true; },
    closeHeaderMenu: () => { headerMenuClosed = true; },
    closeShoppingListModal: () => { shoppingOverlayOpen = false; },
    getActiveFoodSegments: () => [{ key: 'log', label: 'Protokoll' }, { key: 'recipes', label: 'Rezepte' }, { key: 'stock', label: 'Vorrat' }],
    localStorage: {
      _d: {},
      getItem(k) { return this._d[k] || null; },
      setItem(k, v) { this._d[k] = String(v); }
    },
    sessionStorage: {
      _d: {},
      getItem(k) { return this._d[k] || null; },
      setItem(k, v) { this._d[k] = String(v); }
    },
    document: {
      getElementById(id) {
        if (id === 'shoppingFullscreenOverlay') return shoppingOverlayOpen ? { remove() { shoppingOverlayOpen = false; } } : null;
        if (id === 'modal-backdrop') return { classList: { contains: () => !modalOpen } };
        if (id === 'confirmDialog') return null;
        return null;
      }
    },
    window: {
      scrollY: 0,
      location: { href: 'http://localhost/#dashboard', hash: '#dashboard' },
      scrollTo: () => {},
      history: {
        get state() { return historyStack[historyIdx] ? historyStack[historyIdx].state : null; },
        pushState(st, _t, url) {
          historyStack.splice(historyIdx + 1);
          historyStack.push({ state: st, url });
          historyIdx = historyStack.length - 1;
        },
        replaceState(st, _t, url) {
          historyStack[historyIdx] = { state: st, url };
        },
        back() {
          if (historyIdx > 0) {
            historyIdx -= 1;
            const ev = { state: historyStack[historyIdx].state };
            sandbox.handleAppPopState(ev);
          }
        }
      }
    }
  };

  const ctx = vm.createContext(sandbox);
  for (const chunk of [
    navCore, foodSegBlock, moreBlock, dashHomeBlock, recipeNavBlock, recipeEditBlock,
    lagerTabBlock, lagerItemBlock, lagerRepBlock,
    sportSegBlock, sportPlacesBlock, sportExBlock
  ]) {
    vm.runInContext(chunk, ctx);
  }
  vm.runInContext('refreshInitialNavSnapshot();', ctx);

  return {
    ctx,
    eval: (e) => vm.runInContext(e, ctx),
    setModalOpen: (v) => { modalOpen = v; },
    isModalOpen: () => modalOpen,
    setShoppingOverlayOpen: (v) => { shoppingOverlayOpen = v; },
    isShoppingOverlayOpen: () => shoppingOverlayOpen,
    getHistoryIdx: () => historyIdx,
    getHistoryLen: () => historyStack.length,
    getRenderCalls: () => renderCalls
  };
}

test('Mehrstufiges Vor- und Zurückspringen über Tabs, Sub-Views und Detail-Screens', () => {
  const h = createNavHarness();

  // Start: Heute (dashboard / overview)
  assert.equal(h.eval('canGoBack()'), false);
  assert.equal(h.eval('appNavStack.length'), 1);

  // 1. Heute -> Tagesbilanz
  h.eval("openDashboardSection('bilanz')");
  assert.equal(h.eval('currentTab'), 'dashboard');
  assert.equal(h.eval('dashboardSection'), 'bilanz');
  assert.equal(h.eval("getPreviousNavLabel()"), 'Heute');
  assert.equal(h.eval('canGoBack()'), true);

  // 2. Tagesbilanz -> Rezept-Detail
  h.eval("openRecipeDetail('rec_1')");
  assert.equal(h.eval('currentTab'), 'food');
  assert.equal(h.eval('viewingRecipeId'), 'rec_1');
  assert.equal(h.eval("getPreviousNavLabel()"), 'Tagesbilanz');

  // 3. Rezept-Detail -> Rezept-Editor
  h.eval("editRecipeById('rec_1')");
  assert.equal(h.eval('Boolean(editingRecipe)'), true);
  assert.equal(h.eval("getPreviousNavLabel()"), 'Rezept');
  assert.equal(h.eval('appNavStack.length'), 4);

  // Zurück 1: Rezept-Editor -> Rezept-Detail
  h.eval('goBack()');
  assert.equal(h.eval('Boolean(editingRecipe)'), false);
  assert.equal(h.eval('viewingRecipeId'), 'rec_1');
  assert.equal(h.eval('appNavStack.length'), 3);

  // Zurück 2: Rezept-Detail -> Tagesbilanz
  h.eval('goBack()');
  assert.equal(h.eval('viewingRecipeId'), null);
  assert.equal(h.eval('currentTab'), 'dashboard');
  assert.equal(h.eval('dashboardSection'), 'bilanz');
  assert.equal(h.eval('appNavStack.length'), 2);

  // Zurück 3: Tagesbilanz -> Heute (overview)
  h.eval('goBack()');
  assert.equal(h.eval('currentTab'), 'dashboard');
  assert.equal(h.eval('dashboardSection'), 'overview');
  assert.equal(h.eval('appNavStack.length'), 1);
  assert.equal(h.eval('canGoBack()'), false);
});

test('Kein Hardcoded-Zurückziel: Sprung von Mehr -> Körperdaten kehrt zu Mehr zurück', () => {
  const h = createNavHarness();

  h.eval("openMoreHome()");
  assert.equal(h.eval('currentTab'), 'more');

  h.eval("openDashboardSection('koerper')");
  assert.equal(h.eval('currentTab'), 'dashboard');
  assert.equal(h.eval('dashboardSection'), 'koerper');
  assert.equal(h.eval("getPreviousNavLabel()"), 'Mehr');

  // Zurück springt zu Mehr, nicht zu Heute/overview!
  h.eval('goBack()');
  assert.equal(h.eval('currentTab'), 'more');
  assert.equal(h.eval('moreSection'), 'overview');

  // Und von Mehr weiter zurück zu Heute
  h.eval('goBack()');
  assert.equal(h.eval('currentTab'), 'dashboard');
  assert.equal(h.eval('dashboardSection'), 'overview');
});

test('Lager- & Sport-Sub-Views bleiben im Verlauf und lassen sich mehrstufig zurücknavigieren', () => {
  const h = createNavHarness();

  h.eval("switchTab('inventory')");
  h.eval("invSetTab('stats')");
  h.eval("invRepSetView('recipes')");
  h.eval("invOpenItem('hafer')");
  assert.equal(h.eval('invViewKey'), 'hafer');
  assert.equal(h.eval("getPreviousNavLabel()"), 'Reporting');

  h.eval("openExerciseDetail('Kniebeuge')");
  assert.equal(h.eval('currentTab'), 'sport');
  assert.equal(h.eval('viewingExerciseName'), 'Kniebeuge');
  assert.equal(h.eval("getPreviousNavLabel()"), 'Artikel');

  // Zurück -> Artikel
  h.eval('goBack()');
  assert.equal(h.eval('viewingExerciseName'), null);
  assert.equal(h.eval('currentTab'), 'inventory');
  assert.equal(h.eval('invViewKey'), 'hafer');

  // Zurück -> Reporting (recipes)
  h.eval('goBack()');
  assert.equal(h.eval('invViewKey'), null);
  assert.equal(h.eval('invTab'), 'stats');
  assert.equal(h.eval('invRepView'), 'recipes');

  // Zurück -> Reporting (use)
  h.eval('goBack()');
  assert.equal(h.eval('invRepView'), 'use');

  // Zurück -> Lager (stock)
  h.eval('goBack()');
  assert.equal(h.eval('invTab'), 'stock');
});

test('Dubletten- und Zyklusschutz: identische Screen-Wechsel blähen Stack nicht auf', () => {
  const h = createNavHarness();

  h.eval("switchTab('food')");
  h.eval("switchTab('food')");
  h.eval("setFoodSegment('recipes')");
  h.eval("setFoodSegment('recipes')");
  assert.equal(h.eval('appNavStack.length'), 3); // dashboard -> food(log) -> food(recipes)
});

test('Reload / Leerer Stack: deterministischer Fallback auf Heute-Screen', () => {
  const h = createNavHarness();

  // Simuliere Direkteinstieg/Reload auf einem Detail-Screen mit Stack-Länge 1
  h.eval("currentTab = 'food'; viewingRecipeId = 'rec_1'; appNavStack = [captureAppViewSnapshot()];");
  assert.equal(h.eval('canGoBack()'), true);

  h.eval('goBack()');
  assert.equal(h.eval('viewingRecipeId'), null);
  assert.equal(h.eval('currentTab'), 'dashboard');
  assert.equal(h.eval('dashboardSection'), 'overview');
  assert.equal(h.eval('appNavStack.length'), 1);
  assert.equal(h.eval('canGoBack()'), false);
});

test('Browser popstate schließt Overlays/Modals und navigiert sauber ohne Doppel-Pop', () => {
  const h = createNavHarness();

  h.eval("switchTab('food')");
  h.eval("openRecipeDetail('rec_1')");
  assert.equal(h.eval('appNavStack.length'), 3);

  // Einkaufslisten-Overlay offen -> popstate schließt nur das Overlay
  h.setShoppingOverlayOpen(true);
  h.eval('handleAppPopState({ state: window.history.state })');
  assert.equal(h.isShoppingOverlayOpen(), false);
  assert.equal(h.eval('viewingRecipeId'), 'rec_1');
  assert.equal(h.eval('appNavStack.length'), 3);

  // Browser-Back -> popstate geht genau 1 Schritt zurück (Rezept -> Food)
  h.eval('window.history.back()');
  assert.equal(h.eval('viewingRecipeId'), null);
  assert.equal(h.eval('currentTab'), 'food');
  assert.equal(h.eval('appNavStack.length'), 2);
});
