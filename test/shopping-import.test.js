const test = require('node:test');
const assert = require('node:assert/strict');
const { createEmberContext } = require('./env');

test('shopping-import: Referenz-Payload, Array-Root & Markdown-Code-Fences', () => {
  const ctx = createEmberContext(['shopping-import.js']);

  // Referenz-Payload
  const refPayload = JSON.stringify({
    title: 'Ostsee Silvester',
    items: [
      { name: 'Risottoreis', amount: 500, unit: 'g', category: 'Abendessen', checked: false },
      { name: 'Hokkaido-Kürbis', amount: 1, unit: 'Stk', category: 'Abendessen', note: 'ca. 500-600 g', checked: false }
    ]
  });
  const resObj = ctx.parseAndValidateShoppingListJson(refPayload);
  assert.equal(resObj.ok, true);
  assert.equal(resObj.title, 'Ostsee Silvester');
  assert.equal(resObj.items.length, 2);
  assert.equal(resObj.items[0].name, 'Risottoreis');
  assert.equal(resObj.items[0].amount, 500);
  assert.equal(resObj.items[0].unit, 'g');
  assert.equal(resObj.items[0].category, 'Abendessen');
  assert.equal(resObj.items[0].department, '');
  assert.equal(resObj.items[1].unit, 'Stk.');
  assert.equal(resObj.items[1].note, 'ca. 500-600 g');

  // Markdown-Code-Fences + Array-Root + Alias "item" + Liter-Umrechnung + Abteilungs-Mapping
  const fenced = '```json\n' + JSON.stringify([
    { item: 'Hafermilch', amount: 1, unit: 'l', category: 'Getränke' },
    { name: 'Äpfel', amount: 4, unit: 'Stück', category: 'produce', checked: true }
  ]) + '\n```';
  const resArr = ctx.parseAndValidateShoppingListJson(fenced);
  assert.equal(resArr.ok, true);
  assert.equal(resArr.title, '');
  assert.equal(resArr.items.length, 2);
  assert.equal(resArr.items[0].name, 'Hafermilch');
  assert.equal(resArr.items[0].amount, 1000);
  assert.equal(resArr.items[0].unit, 'ml');
  assert.equal(resArr.items[0].department, 'drinks');
  assert.equal(resArr.items[0].checked, false);
  assert.equal(resArr.items[1].unit, 'Stk.');
  assert.equal(resArr.items[1].department, 'produce');
  assert.equal(resArr.items[1].checked, true);
});

test('shopping-import: Validierungsfehler sauber inline gemeldet', () => {
  const ctx = createEmberContext(['shopping-import.js']);

  assert.equal(ctx.parseAndValidateShoppingListJson('   ').ok, false);
  assert.match(ctx.parseAndValidateShoppingListJson('{broken').error, /Ungültiges JSON/);
  assert.equal(ctx.parseAndValidateShoppingListJson('{}').ok, false);
  assert.equal(ctx.parseAndValidateShoppingListJson('[]').ok, false);
  assert.equal(ctx.parseAndValidateShoppingListJson(JSON.stringify([{ name: '  ' }])).ok, false);
  assert.equal(ctx.parseAndValidateShoppingListJson(JSON.stringify([{ name: 'Salz', amount: -5 }])).ok, false);
  assert.equal(ctx.parseAndValidateShoppingListJson(JSON.stringify([{ name: 'Salz', checked: 'ja' }])).ok, false);
  assert.equal(ctx.parseAndValidateShoppingListJson(JSON.stringify({ title: 123, items: [{ name: 'Salz' }] })).ok, false);
});

test('shopping-import: siApplyParsedImport behält Bestand & führt offene Duplikate zusammen', () => {
  const ctx = createEmberContext(['shopping-import.js'], {
    shoppingList: [
      { id: 's1', name: 'Risottoreis', grams: 250, unit: 'g', packCount: 1, checked: false, source: 'Manuell' }
    ]
  });

  const parsed = ctx.parseAndValidateShoppingListJson(JSON.stringify({
    title: 'Ostsee Silvester',
    items: [
      { name: 'Risottoreis', amount: 500, unit: 'g', category: 'Abendessen', note: 'Arborio' },
      { name: 'Hokkaido-Kürbis', amount: 1, unit: 'Stk', category: 'Obst & Gemüse', note: 'ca. 500-600 g' }
    ]
  }));
  const stats = ctx.siApplyParsedImport(parsed);
  assert.equal(stats.merged, 1);
  assert.equal(stats.added, 1);
  assert.equal(ctx.state.shoppingList.length, 2);

  const reis = ctx.state.shoppingList.find(it => it.name === 'Risottoreis');
  assert.equal(reis.grams, 750);
  assert.equal(reis.note, 'Arborio');

  const kuerbis = ctx.state.shoppingList.find(it => it.name === 'Hokkaido-Kürbis');
  assert.equal(kuerbis.unit, 'Stk.');
  assert.equal(kuerbis.grams, 1);
  assert.equal(kuerbis.department, 'produce');
  assert.equal(kuerbis.note, 'ca. 500-600 g');
  assert.equal(kuerbis.source, 'Ostsee Silvester');
});
