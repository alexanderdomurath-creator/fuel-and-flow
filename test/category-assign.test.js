const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { createEmberContext } = require('./env');

function setupCtx(initialState) {
  let saveCount = 0;
  let modalHtml = '';
  let lastToast = '';
  let renderCount = 0;
  const ctx = createEmberContext(['lager.js'], initialState);
  ctx.invEnsureState = () => {
    ctx.state.inventory = ctx.state.inventory || {};
    ctx.state.materials = ctx.state.materials || [];
    ctx.state.settings = ctx.state.settings || {};
  };
  ctx.invIsActiveItem = (it) => !!(it && it.is_deleted !== true && it.archived !== true && (it.status === undefined || it.status === 'active'));
  ctx.saveState = () => { saveCount++; };
  ctx.render = () => { renderCount++; };
  ctx.openModal = (html) => { modalHtml = String(html || ''); };
  ctx.closeModal = () => { modalHtml = ''; };
  ctx.showToast = (m) => { lastToast = String(m || ''); };
  ctx.invApplyAutoPieceTracking = () => {};
  ctx.AbortController = globalThis.AbortController;
  ctx.getSaveCount = () => saveCount;
  ctx.getModalHtml = () => modalHtml;
  ctx.getLastToast = () => lastToast;
  ctx.getRenderCount = () => renderCount;
  return ctx;
}

test('invUncategorizedItems matches invMaintStats().noCat and ignores archived/deleted items', () => {
  const ctx = setupCtx({
    inventory: {
      a: { foodId: 'a', name: 'Apfel' },
      b: { foodId: 'b', name: 'Haferdrink', category: 'Pflanzliche Alternativen' },
      c: { foodId: 'c', name: 'Tofu Natur' },
      d: { foodId: 'd', name: 'Alt', archived: true },
      e: { foodId: 'e', name: 'Gelöscht', is_deleted: true }
    }
  });
  const uncat = vm.runInContext('invUncategorizedItems()', ctx);
  const stats = vm.runInContext('invMaintStats()', ctx);
  assert.equal(uncat.length, 2);
  assert.equal(stats.noCat, 2);
  assert.deepEqual(uncat.map(i => i.foodId), ['a', 'c']);
});

test('invParseAiCategoryResponse discards hallucinated categories and unknown ids and clamps confidence', () => {
  const ctx = setupCtx({
    inventory: {
      a: { foodId: 'a', name: 'Apfel' },
      b: { foodId: 'b', name: 'Haferdrink' }
    }
  });
  ctx.rawJson = '```json\n' + JSON.stringify([
    { article_id: 'a', suggested_category: 'obst & gemüse', confidence: 1.4 },
    { article_id: 'b', suggested_category: 'Fantasie-Kategorie', confidence: 0.99 },
    { article_id: 'unknown', suggested_category: 'Obst & Gemüse', confidence: 0.9 },
    { article_id: 'a', suggested_category: 'Tiefkühl', confidence: -0.2 }
  ]) + '\n```';
  const res = vm.runInContext(`invParseAiCategoryResponse(rawJson, new Set(['a', 'b']))`, ctx);
  assert.equal(res.valid.length, 2);
  assert.equal(res.dropped, 2);
  assert.equal(res.valid[0].suggested_category, 'Obst & Gemüse');
  assert.equal(res.valid[0].confidence, 1);
  assert.equal(res.valid[1].confidence, 0);
});

test('invCatApplyAssignments performs single bulk saveState and syncs materials', () => {
  const ctx = setupCtx({
    inventory: {
      a: { foodId: 'a', name: 'Apfel' },
      b: { foodId: 'b', name: 'Tofu' },
      c: { foodId: 'c', name: 'Offen' }
    },
    materials: [
      { id: 'm1', invKey: 'a', name: 'Apfel', category: null },
      { id: 'm2', invKey: 'b', name: 'Tofu', category: null }
    ]
  });
  const saved = vm.runInContext(`
    invCatPending = {
      a: { cat: 'Obst & Gemüse', confidence: 0.95, source: 'ai' },
      b: { cat: 'Pflanzliche Alternativen', confidence: 0.70, source: 'ai' },
      c: { cat: 'NichtExistent', confidence: 0.99, source: 'ai' }
    };
    invCatApplyHighConfidence();
  `, ctx);
  assert.equal(saved, undefined); // returns via inner call; verify state directly
  assert.equal(ctx.state.inventory.a.category, 'Obst & Gemüse');
  assert.equal(ctx.state.materials[0].category, 'Obst & Gemüse');
  assert.equal(ctx.state.inventory.b.category, undefined); // 0.70 < 0.85
  assert.equal(ctx.state.inventory.c.category, undefined); // invalid category discarded
  assert.equal(ctx.getSaveCount(), 1);
  const stats = vm.runInContext('invMaintStats()', ctx);
  assert.equal(stats.noCat, 2);
});

test('invOpenCategoryModal renders both tabs and matches live uncategorized count', () => {
  const ctx = setupCtx({
    inventory: {
      a: { foodId: 'a', name: 'Apfel' },
      b: { foodId: 'b', name: 'Birne' }
    }
  });
  vm.runInContext(`invOpenCategoryModal(null, 'categories')`, ctx);
  const htmlCat = ctx.getModalHtml();
  assert.match(htmlCat, /Kategorien/);
  assert.match(htmlCat, /Ohne Kategorie \(2\)/);

  vm.runInContext(`invOpenCategoryModal(null, 'uncategorized')`, ctx);
  const htmlUncat = ctx.getModalHtml();
  assert.match(htmlUncat, /KI-Vorschläge generieren/);
  assert.match(htmlUncat, /Apfel/);
  assert.match(htmlUncat, /Birne/);
});

test('invCatRunAiSuggestions handles batch errors without losing earlier suggestions', async () => {
  const ctx = setupCtx({
    inventory: Object.fromEntries(Array.from({ length: 45 }, (_, i) => [`id_${i}`, { foodId: `id_${i}`, name: `Artikel ${i}` }]))
  });
  let callIdx = 0;
  ctx.hasSavedAiKey = () => true;
  ctx.aiGenerate = async () => {
    callIdx++;
    if (callIdx === 2) throw new Error('Rate limit 429');
    return {
      text: JSON.stringify([
        { article_id: 'id_0', suggested_category: 'Obst & Gemüse', confidence: 0.91 },
        { article_id: 'id_1', suggested_category: 'Halluziniert', confidence: 0.95 }
      ])
    };
  };
  await vm.runInContext('invCatRunAiSuggestions()', ctx);
  const pending = vm.runInContext('invCatPending', ctx);
  assert.equal(callIdx, 2);
  assert.equal(pending.id_0.cat, 'Obst & Gemüse');
  assert.equal(pending.id_0.confidence, 0.91);
  assert.equal(pending.id_1, undefined);
  assert.match(ctx.getModalHtml(), /1 Batch\(es\) fehlgeschlagen/);
});
