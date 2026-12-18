const assert = require('assert');
const { createEmberContext } = require('./env');
const uw = require('../unit-weights.js');

// 1) Stück-Angaben: "3 x", "3x", "3 ×", "3 Stk", "Stück", "pc", "pcs" -> "x" (nicht "g")
{
  for (const txt of ['3 x', '3x', '3 ×', '3x Brezel', '3 x Apfel', '3 Stk', '3 Stück', '3 pc', '3 pcs']) {
    const res = uw.parseReceiptQuantityAndUnit(txt);
    assert.strictEqual(res.unit, 'x', `Erwartet unit='x' für "${txt}", erhalten: ${res.unit}`);
    assert.strictEqual(res.quantity, 3, `Erwartet quantity=3 für "${txt}", erhalten: ${res.quantity}`);
    assert.strictEqual(res.isPiece, true);
  }
  for (const txt of ['Stück', 'Stk', 'pc', 'pcs']) {
    const res = uw.parseReceiptQuantityAndUnit(txt);
    assert.strictEqual(res.unit, 'x', `Erwartet unit='x' für "${txt}", erhalten: ${res.unit}`);
    assert.strictEqual(res.isPiece, true);
  }
  assert.strictEqual(uw.uwNormalizeReceiptUnit('x'), 'x');
  assert.strictEqual(uw.uwNormalizeReceiptUnit('×'), 'x');
  assert.strictEqual(uw.uwNormalizeReceiptUnit('Stk'), 'x');
  assert.strictEqual(uw.uwNormalizeReceiptUnit('Stück'), 'x');
  assert.strictEqual(uw.uwNormalizeReceiptUnit('pc'), 'x');
  assert.strictEqual(uw.uwNormalizeReceiptUnit('pcs'), 'x');
  assert.strictEqual(uw.uwNormalizeUnit('pc'), 'Stk');
  assert.strictEqual(uw.uwNormalizeUnit('pcs'), 'Stk');
  assert.strictEqual(uw.uwNormalizeUnit('x'), 'Stk');
}

// 2) Echte Gewichte: "250 g", "0.5 kg", "250 mg" bleiben erhalten
{
  const g = uw.parseReceiptQuantityAndUnit('250 g');
  assert.strictEqual(g.quantity, 250);
  assert.strictEqual(g.unit, 'g');
  assert.strictEqual(g.isPiece, false);

  const kg = uw.parseReceiptQuantityAndUnit('0.5 kg');
  assert.strictEqual(kg.quantity, 0.5);
  assert.strictEqual(kg.unit, 'kg');
  assert.strictEqual(kg.isPiece, false);

  const mg = uw.parseReceiptQuantityAndUnit('250 mg');
  assert.strictEqual(mg.quantity, 250);
  assert.strictEqual(mg.unit, 'mg');
  assert.strictEqual(mg.isPiece, false);
}

// 3) Echte Volumina: "1 l", "500 ml" bleiben erhalten
{
  const l = uw.parseReceiptQuantityAndUnit('1 l');
  assert.strictEqual(l.quantity, 1);
  assert.strictEqual(l.unit, 'l');
  assert.strictEqual(l.isPiece, false);

  const ml = uw.parseReceiptQuantityAndUnit('500 ml');
  assert.strictEqual(ml.quantity, 500);
  assert.strictEqual(ml.unit, 'ml');
  assert.strictEqual(ml.isPiece, false);
}

// 4) Leere/unbekannte Einheit ohne stillen "g"-Fallback
{
  assert.strictEqual(uw.uwNormalizeReceiptUnit(''), null);
  assert.strictEqual(uw.uwNormalizeReceiptUnit(null), null);
  assert.strictEqual(uw.uwNormalizeReceiptUnit(undefined), null);
  assert.strictEqual(uw.uwNormalizeReceiptUnit('unbekannt'), null);

  for (const txt of ['', 'Apfel', '2 foo', 'unbekannt']) {
    const res = uw.parseReceiptQuantityAndUnit(txt);
    assert.strictEqual(res.unit, null, `Kein "g"-Fallback für "${txt}", erhalten: ${res.unit}`);
  }
}

// 5) End-to-End: invBuildDraft -> flBuildLineRows (fin_receipt_lines)
{
  const ctx = createEmberContext([
    'unit-weights.js',
    'materials.js',
    'belege.js',
    'assets.js',
    'lager.js',
    'inventory.js',
    'finance-link.js'
  ], {
    settings: { inventoryEnabled: true }
  });
  ctx.eval(`
    function getTodayStr() { return '2026-12-18'; }
    function closeModal() {}
    function openModal() {}
    function showToast() {}
    function render() {}
    function invDocGoto() {}
  `);

  ctx.invBuildDraft({
    store: 'REWE',
    date: '2026-12-18',
    totalAmount: 15.0,
    items: [
      { rawName: '3 x Brezel', normalizedName: 'Brezel', consumptionType: 'STOCK', quantity: 3, unit: 'x', packSizeGrams: 0, totalPrice: 3.0, category: 'Backwaren' },
      { rawName: '250 g Käse', normalizedName: 'Käse', consumptionType: 'STOCK', quantity: 1, unit: 'g', packSizeGrams: 250, totalPrice: 2.5, category: 'Milchprodukte' },
      { rawName: '0.5 kg Hackfleisch', normalizedName: 'Hackfleisch', consumptionType: 'STOCK', quantity: 1, unit: 'kg', packSizeGrams: 0.5, totalPrice: 4.5, category: 'Fleisch & Fisch' },
      { rawName: '1 l Milch', normalizedName: 'Milch', consumptionType: 'STOCK', quantity: 1, unit: 'l', packSizeGrams: 1, totalPrice: 1.2, category: 'Getränke' },
      { rawName: '500 ml Saft', normalizedName: 'Saft', consumptionType: 'STOCK', quantity: 1, unit: 'ml', packSizeGrams: 500, totalPrice: 1.8, category: 'Getränke' },
      { rawName: 'Sonderposten', normalizedName: 'Sonderposten', consumptionType: 'DIRECT_FOOD', quantity: 1, unit: '', packSizeGrams: 0, totalPrice: 2.0, category: 'Sonstiges' }
    ]
  });

  const draft = ctx.eval('invDraft');
  const rows = ctx.flBuildLineRows('11111111-1111-4111-8111-111111111111', { items: draft.items });

  assert.strictEqual(rows[0].quantity, 3);
  assert.strictEqual(rows[0].unit, 'x', 'Stückposition darf nicht als g geschrieben werden');
  assert.strictEqual(draft.items[0].unit, 'Stk', 'Lagerartikel-Einheit für Stückware ist Stk statt g');

  assert.strictEqual(rows[1].unit, 'g');
  assert.strictEqual(rows[2].unit, 'kg');
  assert.strictEqual(rows[2].quantity, 0.5);
  assert.strictEqual(rows[3].unit, 'l');
  assert.strictEqual(rows[4].unit, 'ml');
  assert.strictEqual(rows[5].unit, null, 'Leere/unbekannte Einheit darf keinen g-Fallback in fin_receipt_lines bekommen');
  assert.strictEqual(rows[5].quantity, null);
}

console.log('receipt-units: alle Tests ok');
