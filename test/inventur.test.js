// Ausführen: node test/inventur.test.js
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext(['inventory.js', 'lager.js', 'belege.js', 'materials.js', 'finance-link.js', 'waste-ledger.js', 'inventur.js']);

ctx.eval(`
  state.settings.inventoryEnabled = true;
  state.inventory = {
    hafer: {
      foodId: 'hafer',
      name: 'Haferflocken Kölln',
      unit: 'g',
      currentGrams: 500,
      totalValue: 2.50,
      avgPricePer100g: 0.50,
      category: 'Getreide'
    },
    olivenoel: {
      foodId: 'olivenoel',
      name: 'Olivenöl Bio',
      unit: 'ml',
      currentGrams: 0,
      totalValue: 0,
      avgPricePer100g: 0
    }
  };
  document = { getElementById: function() { return null; } };
  function render() {}
  function showToast() {}
  function closeModal() {}
  function escapeHtmlAttr(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  var lastModalHtml = '';
  function openModal(html) { lastModalHtml = html; }
  function uiIcon(name) { return '<svg data-icon="' + name + '"></svg>'; }
  var stashCalls = [];
  function flSession() { return { access_token: 'tok', email: 'test@example.com' }; }
  async function flRest(path, opts) {
    stashCalls.push({ path, opts });
    if (path === 'rpc/fin_post_document') return 'fin-doc-123';
    if (path === 'rpc/fin_reverse_document') return true;
    return [];
  }
`);

// 1. Decimal parsing & validation
assert.strictEqual(ctx.invCountParseDecimal('250,5').valid, true);
assert.strictEqual(ctx.invCountParseDecimal('250,5').value, 250.5);
assert.strictEqual(ctx.invCountParseDecimal('-5').valid, false);
assert.strictEqual(ctx.invCountParseDecimal('').valid, false);
assert.strictEqual(ctx.invCountParseDecimal('abc').valid, false);

// 2. Start Inventur & Idempotenz (kein Duplikat bei offenem Vorgang)
const c1 = ctx.invCountStart('hafer');
assert.ok(c1);
assert.match(c1.docNo, /^INV-\d{8}-0001$/);
assert.strictEqual(c1.status, 'open');
assert.strictEqual(c1.sollGrams, 500);

const c1Again = ctx.invCountStart('hafer');
assert.strictEqual(c1Again.id, c1.id);
assert.strictEqual(c1Again.docNo, c1.docNo);
assert.strictEqual(ctx.state.inventoryCounts.length, 1);

// 3. Echtzeit-Berechnung & Minderbestand buchen (Ist = 350 g, Soll = 500 g -> Diff = -150 g, -0.75 EUR)
const prevMinus = ctx.invCountCalcPreview(c1, 350);
assert.strictEqual(prevMinus.diff, -150);
assert.strictEqual(prevMinus.diffValue, -0.75);

ctx.eval(`
  document.getElementById = function(id) {
    if (id === 'invCountIstInput') return { value: '350' };
    if (id === 'invCountNoteInput') return { value: 'Restpackung gewogen' };
    return null;
  };
`);
ctx.invCountCommit(c1.id);

assert.strictEqual(c1.status, 'posted');
assert.strictEqual(c1.istGrams, 350);
assert.strictEqual(c1.diffGrams, -150);
assert.strictEqual(c1.diffValue, -0.75);
assert.strictEqual(ctx.state.inventory.hafer.currentGrams, 350);
assert.strictEqual(ctx.state.inventory.hafer.totalValue, 1.75);
assert.ok(c1.materialDocId);
const mb1 = ctx.invDocFind(c1.materialDocId);
assert.strictEqual(mb1.movementType, 'INV_ADJUSTMENT');
assert.strictEqual(mb1.referenceId, c1.docNo);
assert.strictEqual(mb1.items[0].quantityGrams, -150);

// Doppelbuchungsschutz: erneutes Commit auf bereits gebuchten Vorgang darf nichts ändern
ctx.invCountCommit(c1.id);
assert.strictEqual(ctx.state.inventory.hafer.currentGrams, 350);
assert.strictEqual(ctx.state.materialDocuments.length, 1);

// 4. Null-Differenz (Ist === Soll = 350 g) -> kein neuer Materialbeleg, aber Inventur bestätigt
const c2 = ctx.invCountStart('hafer');
assert.notStrictEqual(c2.id, c1.id);
assert.match(c2.docNo, /^INV-\d{8}-0002$/);
assert.strictEqual(c2.sollGrams, 350);

ctx.eval(`
  document.getElementById = function(id) {
    if (id === 'invCountIstInput') return { value: '350' };
    if (id === 'invCountNoteInput') return { value: '' };
    return null;
  };
`);
ctx.invCountCommit(c2.id);
assert.strictEqual(c2.status, 'posted');
assert.strictEqual(c2.diffGrams, 0);
assert.strictEqual(c2.diffValue, 0);
assert.strictEqual(c2.materialDocId, null);
assert.strictEqual(ctx.state.materialDocuments.length, 1);

// 5. Mehrbestand auf Artikel mit Sollbestand 0 und manuellem Preisansatz
const c3 = ctx.invCountStart('olivenoel');
assert.strictEqual(c3.sollGrams, 0);
assert.match(c3.docNo, /^INV-\d{8}-0003$/);
ctx.eval(`
  document.getElementById = function(id) {
    if (id === 'invCountIstInput') return { value: '250' };
    if (id === 'invCountManualPrice') return { value: '1,20' };
    if (id === 'invCountNoteInput') return { value: 'Ungeöffnete Flasche gefunden' };
    return null;
  };
`);
ctx.invCountCommit(c3.id);
assert.strictEqual(c3.status, 'posted');
assert.strictEqual(c3.diffGrams, 250);
assert.strictEqual(c3.diffValue, 3);
assert.strictEqual(ctx.state.inventory.olivenoel.currentGrams, 250);
assert.strictEqual(ctx.state.inventory.olivenoel.totalValue, 3);
assert.strictEqual(ctx.state.inventory.olivenoel.avgPricePer100g, 1.2);

// 6. Abbruch einer offenen Inventur lässt Bestand unberührt
const c4 = ctx.invCountStart('hafer');
assert.strictEqual(c4.status, 'open');
ctx.invCountCancel(c4.id);
assert.strictEqual(c4.status, 'cancelled');
assert.strictEqual(ctx.state.inventory.hafer.currentGrams, 350);

// 7. Stash-Buchung prüfen (async flush): niemals Sammelkonto 1400, sondern 1410 & 4900
(async () => {
  await new Promise(r => setTimeout(r, 20));
  const calls = ctx.stashCalls.filter(x => x.path === 'rpc/fin_post_document');
  assert.ok(calls.length >= 2);
  const minusCall = calls.find(x => x.opts.body.p_raw_hash === 'ember_inv:' + c1.docNo);
  assert.ok(minusCall);
  assert.strictEqual(minusCall.opts.body.p_items[0].account_id, '4900');
  assert.strictEqual(minusCall.opts.body.p_items[0].amount, 0.75);
  assert.strictEqual(minusCall.opts.body.p_items[1].account_id, '1410');
  assert.strictEqual(minusCall.opts.body.p_items[1].amount, -0.75);

  const plusCall = calls.find(x => x.opts.body.p_raw_hash === 'ember_inv:' + c3.docNo);
  assert.ok(plusCall);
  assert.strictEqual(plusCall.opts.body.p_items[0].account_id, '1410');
  assert.strictEqual(plusCall.opts.body.p_items[0].amount, 3);
  assert.strictEqual(plusCall.opts.body.p_items[1].account_id, '4900');
  assert.strictEqual(plusCall.opts.body.p_items[1].amount, -3);

  // 8. Storno des Materialbelegs storniert auch den Inventurvorgang
  const revRes = ctx.invReverseDocument(c1.materialDocId);
  assert.strictEqual(revRes.ok, true);
  assert.strictEqual(c1.status, 'reversed');
  assert.strictEqual(ctx.state.inventory.hafer.currentGrams, 500);

  console.log('inventur: alle Tests ok');
})().catch(e => { console.error(e); process.exit(1); });
