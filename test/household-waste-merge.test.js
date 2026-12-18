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

function createMergeHarness({ hhSum = null, wlSum = null, hhHtml = '<div id="hh-body">HH</div>', wlHtml = '<div id="wl-body">WL</div>' } = {}) {
  const appSrc = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const hhSrc = fs.readFileSync(path.join(__dirname, '..', 'household.js'), 'utf8');
  const wlSrc = fs.readFileSync(path.join(__dirname, '..', 'waste-ledger.js'), 'utf8');

  const moreBlock = extractBlock(appSrc, 'let moreSection = \'overview\';', 'function getBottomBarTabs()');
  const hhModalBlock = extractBlock(hhSrc, 'function hhRefreshQuickModalIfOpen()', 'function hhDashboardTileSummary()');
  const wlModalBlock = extractBlock(wlSrc, 'function wlRefreshQuickModalIfOpen()', 'function wlDashboardTileSummary()');

  let lastModalHtml = '';
  const ctx = {
    state: {
      selectedDate: '2026-12-18',
      logs: {},
      recipes: [],
      purchases: [],
      sportAssets: [],
      sportRecords: [],
      settings: { modules: { inventory: true, co2: true } }
    },
    moreSection: 'overview',
    NAV_TAB_DEFS: { habits: { icon: '' }, food: { icon: '' } },
    isModuleEnabled: () => false,
    uiIcon: (name, cls = '') => `<svg data-icon="${name}" class="${cls}"></svg>`,
    escapeHtmlAttr: (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    hhDashboardTileSummary: () => hhSum,
    wlDashboardTileSummary: () => wlSum,
    hhRenderQuickBar: () => hhHtml,
    wlRenderQuickBar: () => wlHtml,
    openModal: (html) => { lastModalHtml = html; },
    getLastModalHtml: () => lastModalHtml,
    document: { getElementById: () => null }
  };

  vm.createContext(ctx);
  vm.runInContext(moreBlock, ctx);
  vm.runInContext(hhModalBlock, ctx);
  vm.runInContext(wlModalBlock, ctx);
  return ctx;
}

test('buildHouseholdWasteSummary verbindet beide Teil-Summaries sauber ohne leere Trennzeichen', () => {
  const ctx = createMergeHarness();
  const full = ctx.buildHouseholdWasteSummary(
    { count: 2, co2Kg: 0.4, lowCount: 0, lastLabel: 'Wäsche 40 °C' },
    { count: 3, weightKg: 5.7, co2Kg: 1.3, lastLabel: 'Altpapier (Manuell · 1 kg)' }
  );
  assert.equal(full, '2× Monat · Wäsche 40 °C · 5,7 kg · 1,3 kg CO₂e · Altpapier (Manuell · 1 kg)');

  const onlyHh = ctx.buildHouseholdWasteSummary(
    { count: 1, co2Kg: 0.2, lowCount: 0, lastLabel: '' },
    null
  );
  assert.equal(onlyHh, '1× Monat · 0,2 kg CO₂e');

  const onlyWl = ctx.buildHouseholdWasteSummary(
    null,
    { count: 0, weightKg: 0, co2Kg: 0, lastLabel: '' }
  );
  assert.equal(onlyWl, '0 kg · 0 kg CO₂e · Monat');

  const empty = ctx.buildHouseholdWasteSummary(null, null);
  assert.equal(empty, '');
});

test('renderMoreTab rendert genau einen kombinierten Eintrag Haushalt & Abfall', () => {
  const ctx = createMergeHarness({
    hhSum: { count: 2, co2Kg: 0.4, lowCount: 1, lastLabel: 'Wäsche 40 °C' },
    wlSum: { count: 3, weightKg: 5.7, co2Kg: 1.3, lastLabel: 'Altpapier (Manuell · 1 kg)' }
  });

  const html = ctx.renderMoreTab();
  assert.ok(html.includes('Haushalt &amp; Abfall'));
  assert.ok(html.includes('hhWlOpenQuickModal()'));
  assert.ok(html.includes('2× Monat · Wäsche 40 °C · 5,7 kg · 1,3 kg CO₂e · Altpapier (Manuell · 1 kg)'));
  assert.ok(html.includes('1 niedrig'));
  assert.ok(html.includes('data-icon="sparkles"'));
  assert.ok(html.includes('data-icon="trash"'));
  assert.equal(html.includes('hhOpenQuickModal()'), false);
  assert.equal(html.includes('wlOpenQuickModal()'), false);
});

test('hhWlOpenQuickModal wechselt zwischen Haushalt und Müll & Abfall und stützt Legacy-Aufrufe', () => {
  const ctx = createMergeHarness({
    hhSum: { count: 2, co2Kg: 0.4, lowCount: 1, lastLabel: 'Wäsche 40 °C' },
    wlSum: { count: 3, weightKg: 5.7, co2Kg: 1.3, lastLabel: 'Altpapier (Manuell · 1 kg)' },
    hhHtml: '<div data-panel="hh">Haushalt-Aktionen</div>',
    wlHtml: '<div data-panel="wl">Müll-Aktionen</div>'
  });

  ctx.hhWlOpenQuickModal();
  let modal = ctx.getLastModalHtml();
  assert.ok(modal.includes('id="hhwl-quick-modal"'));
  assert.ok(modal.includes('Haushalt &amp; Abfall'));
  assert.ok(modal.includes("hhWlOpenQuickModal('household')"));
  assert.ok(modal.includes("hhWlOpenQuickModal('waste')"));
  assert.ok(modal.includes('data-panel="hh"'));
  assert.equal(modal.includes('data-panel="wl"'), false);

  ctx.hhWlOpenQuickModal('waste');
  modal = ctx.getLastModalHtml();
  assert.ok(modal.includes('data-panel="wl"'));
  assert.equal(modal.includes('data-panel="hh"'), false);

  // Legacy-Einstiegspunkte bleiben kompatibel
  ctx.hhOpenQuickModal();
  assert.ok(ctx.getLastModalHtml().includes('data-panel="hh"'));
  ctx.wlOpenQuickModal();
  assert.ok(ctx.getLastModalHtml().includes('data-panel="wl"'));
});

test('renderMoreTab blendet Eintrag aus, wenn beide Bereiche deaktiviert sind', () => {
  const ctx = createMergeHarness({ hhSum: null, wlSum: null });
  const html = ctx.renderMoreTab();
  assert.equal(html.includes('Haushalt &amp; Abfall'), false);
});
