// Ausführen: node test/tip-amount.test.js
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext([
  'inventory.js',
  'belege.js',
  'assets.js',
  'finance-export.js',
  'finance-link.js',
  'waste-ledger.js'
]);

ctx.eval(`
  state.settings.inventoryEnabled = true;
  state.settings.modules = { sportReceipts: true, finance: true };
  state.logs = {};
  state.inventory = {};
  state.purchases = [];
  flState.accounts = [
    { id: '1400', name: 'Lebensmittel-Vorrat', account_class: 'asset' },
    { id: '4510', name: 'Essen', account_class: 'expense' },
    { id: '1320', name: 'Pfandguthaben', account_class: 'asset' },
    { id: '1900', name: 'Verrechnung ember', account_class: 'clearing' }
  ];
  flState.costObjects = [
    { id: 'co-alltag', code: '1100-ALLTAG', name: 'Alltag', type: 'COST_CENTER', is_active: true }
  ];
  function getTodayStr() { return '2026-12-26'; }
  function ensureDayLog(d) {
    if (!state.logs[d]) state.logs[d] = { entries: [] };
    return state.logs[d];
  }
  function closeModal() {}
  function openModal() {}
  function showToast() {}
  function render() {}
  function invDocGoto() {}
  function invArchiveRefresh() {}
  function sfRenderExport() {}
`);

// 1. Restaurant-Bon mit Artikelsumme 93,90 €
ctx.invBuildDraft({
  store: 'Osteria da Marco',
  date: '2026-12-26',
  totalAmount: 93.90,
  isAwayOrGastro: true,
  items: [
    {
      rawName: 'PIZZA & PASTA',
      normalizedName: 'Pizza & Pasta',
      consumptionType: 'DIRECT_FOOD',
      quantity: 1,
      unit: 'g',
      packSizeGrams: 700,
      totalPrice: 68.40,
      category: 'Vorrat',
      nutritionEstimate: { estimatedGrams: 700, kcal: 1250, protein: 45, carbs: 140, fat: 52, confidence: 'medium' }
    },
    {
      rawName: 'GETRAENKE',
      normalizedName: 'Getränke',
      consumptionType: 'DIRECT_FOOD',
      quantity: 1,
      unit: 'ml',
      packSizeGrams: 600,
      totalPrice: 25.50,
      category: 'Getränke',
      nutritionEstimate: { estimatedGrams: 600, kcal: 240, protein: 0, carbs: 30, fat: 0, confidence: 'medium' }
    }
  ]
});

// Komma-Eingabe Trinkgeld: "6,10"
ctx.invDraftSetTip('6,10');
assert.strictEqual(ctx.eval('invDraft.tip_amount'), 6.1, 'Trinkgeld 6,10 € korrekt geparst');
assert.strictEqual(ctx.eval('invDraftGrandTotal()'), 100, 'Zahlbetrag = 93,90 + 6,10 = 100,00 €');

// Punkt-Eingabe Trinkgeld: "6.10"
ctx.invDraftSetTip('6.10');
assert.strictEqual(ctx.eval('invDraft.tip_amount'), 6.1, 'Trinkgeld 6.10 € korrekt geparst');

// Negative Eingabe wird auf 0 begrenzt
ctx.invDraftSetTip('-5,00');
assert.strictEqual(ctx.eval('invDraft.tip_amount'), 0, 'Negatives Trinkgeld wird auf 0 begrenzt');

// Zahlbetrag "100,00" setzt Trinkgeld automatisch auf 6,10
ctx.invDraftSetPaidTotal('100,00');
assert.strictEqual(ctx.eval('invDraft.tip_amount'), 6.1, 'Zahlbetrag 100,00 € → Trinkgeld 6,10 €');

// Speichern & prüfen
ctx.invSaveDraft(true);
const p = ctx.eval('state.purchases[0]');
assert.strictEqual(p.tip_amount, 6.1, 'purchase.tip_amount = 6.10');
assert.strictEqual(p.totalAmount, 100, 'purchase.totalAmount = 100.00');
assert.strictEqual(p.foodAmount, 93.9, 'foodAmount bleibt 93.90 (ohne Trinkgeld)');
assert.strictEqual(p.splitTotals.directFood, 93.9, 'splitTotals.directFood = 93.90');
assert.strictEqual(p.splitTotals.nonFood, 0, 'Trinkgeld landet nicht in nonFood');
assert.strictEqual(p.splitTotals.tipAmount, 6.1, 'splitTotals.tipAmount = 6.10');
assert.strictEqual(p.splitTotals.totalAmount, 100, 'splitTotals.totalAmount = 100.00');

// Keine Nährwert-Wirkung durch Trinkgeld
const logEntries = ctx.eval('state.logs["2026-12-26"].entries');
const totalKcal = logEntries.reduce((s, e) => s + (Number(e.kcal) || 0), 0);
assert.strictEqual(totalKcal, 1490, 'Kalorien = 1250 + 240 = 1490 kcal (Trinkgeld = 0 kcal)');

// Trinkgeld darf nicht als Bestandsartikel im Inventar landen
const invNames = ctx.eval('Object.values(state.inventory).map(x => String(x.name || "").toLowerCase())');
assert.strictEqual(invNames.some(n => n.includes('trinkgeld')), false, 'Trinkgeld ist kein Inventarartikel');

// Stash-Übergabe prüfen: Kopfbetrag -100,00 €, Summe Positionen 100,00 €, Differenz 0,00 €
const ex = ctx.sfBuildExport('', true);
const header = ex.headers.find(h => h.id === p.id);
const splits = ex.splits.filter(s => s.receiptId === p.id);
assert.strictEqual(header.totalAmount, 100, 'Export-Header totalAmount = 100.00');
assert.strictEqual(header.tip_amount, 6.1, 'Export-Header tip_amount = 6.10');
const tipSplit = splits.find(s => s.description === 'Trinkgeld');
assert.ok(tipSplit, 'Eigene Position "Trinkgeld" vorhanden');
assert.strictEqual(tipSplit.accountId, '4510', 'Trinkgeld auf Konto 4510 – Essen');
assert.strictEqual(tipSplit.grossAmount, 6.1, 'Trinkgeld-Split = 6.10 €');

const stashItems = ctx.flBuildItems(header, splits, 'ember:' + p.id + ':v1');
const clearingLine = stashItems.find(it => it.account_id === '1900');
const debitSum = stashItems.filter(it => it.account_id !== '1900').reduce((s, it) => s + it.amount, 0);
const totalBalance = stashItems.reduce((s, it) => s + it.amount, 0);
assert.strictEqual(clearingLine.amount, -100, 'Stash Clearing (1900) = -100.00 €');
assert.strictEqual(Math.round(debitSum * 100) / 100, 100, 'Summe Soll-Positionen = 100.00 €');
assert.strictEqual(Math.round(totalBalance * 100) / 100, 0, 'Differenz = 0.00 €');

const stashTipLine = stashItems.find(it => /Trinkgeld/.test(it.description || ''));
assert.ok(stashTipLine, 'Stash-Sollposition für Trinkgeld vorhanden');
assert.strictEqual(stashTipLine.account_id, '4510', 'Stash-Trinkgeld auf 4510');
assert.strictEqual(stashTipLine.amount, 6.1, 'Stash-Trinkgeld = 6.10 €');

// Abwärtskompatibilität: Altbeleg ohne tip_amount
const legacyDerived = ctx.sfDerive({
  id: 'legacy_1',
  store: 'Bäcker',
  date: '2026-12-01',
  totalAmount: 10.00,
  items: [{ consumptionType: 'DIRECT_FOOD', totalPrice: 10.00 }]
});
assert.strictEqual(legacyDerived.header.totalAmount, 10, 'Legacy-Beleg ohne tip_amount funktioniert');
assert.strictEqual(legacyDerived.splits.length, 1, 'Kein Trinkgeld-Split bei Altbeleg');
assert.strictEqual(ctx.invPurchaseTip({ id: 'legacy_1' }), 0, 'invPurchaseTip fallback = 0');

// Floating-Point-Test (z. B. 0,10 + 0,20)
const fpSplit = ctx.invSplitTotals([{ consumptionType: 'DIRECT_FOOD', totalPrice: 0.10 }], 0.10, '0,20');
assert.strictEqual(fpSplit.totalAmount, 0.3, 'Kein Floating-Point-Fehler bei 0.10 + 0.20');

console.log('✓ Alle tip_amount-Tests bestanden!');
