// Ausführen: node test/materials-ean-create.test.js (synthetische Beispieldaten)
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext(['materials.js', 'materials-ean.js', 'materials-sync.js']);

// 1. 1:n material_eans-Mapping & Backfill aus m.barcode
const m1 = ctx.resolveOrCreateMaterial({
  name: 'Haferflocken Kölln',
  barcode: '4000540002409',
  unit: 'g',
  per100: { kcal100: 372, p100: 13.5, c100: 58.7, f100: 7.0 }
});
assert.ok(m1);
assert.strictEqual(ctx.state.materialEans.length, 1);
assert.strictEqual(ctx.state.materialEans[0].materialId, m1.id);
assert.strictEqual(ctx.state.materialEans[0].ean, '4000540002409');

// Zweite EAN für denselben Artikel (1:n) – z. B. Aktionspackung (EAN-8)
const add2 = ctx.matAddEan(m1.id, '96385074'); // gültige EAN-8
assert.strictEqual(add2.ok, true);
assert.deepStrictEqual([...ctx.matEansOf(m1.id)], ['4000540002409', '96385074']);
assert.strictEqual(ctx.matByBarcode('4000540002409').id, m1.id);
assert.strictEqual(ctx.matByBarcode('96385074').id, m1.id);
// UPC-A (12) ↔ EAN-13 mit führender Null
const mUpc = ctx.resolveOrCreateMaterial({ name: 'Test UPC', barcode: '012345678905', unit: 'g' });
assert.strictEqual(ctx.matByBarcode('0012345678905').id, mUpc.id);

// Gleiche EAN darf nicht einem zweiten Artikel zugeordnet werden
const m2 = ctx.resolveOrCreateMaterial({ name: 'Dinkelflocken', unit: 'g' });
const conflict = ctx.matAddEan(m2.id, '96385074');
assert.strictEqual(conflict.ok, false);
assert.strictEqual(conflict.existing.id, m1.id);

// Entfernen der Primär-EAN rückt die verbleibende EAN nach m.barcode nach
assert.strictEqual(ctx.matRemoveEan(m1.id, '4000540002409'), true);
assert.strictEqual(m1.barcode, '96385074');
assert.deepStrictEqual([...ctx.matEansOf(m1.id)], ['96385074']);

// 2. Packungsgrößen-Normalisierung & Open Food Facts API v2 Mapping
assert.deepStrictEqual({ ...ctx.matNormalizePackSize({ product_quantity: 1.5, product_quantity_unit: 'l' }, 'g') }, { packSize: 1500, unit: 'ml' });
assert.deepStrictEqual({ ...ctx.matNormalizePackSize({ product_quantity: 0.5, product_quantity_unit: 'kg' }, 'g') }, { packSize: 500, unit: 'g' });
assert.deepStrictEqual({ ...ctx.matNormalizePackSize({ quantity: '33 cl' }, 'g') }, { packSize: 330, unit: 'ml' });

const offHit = {
  src: { kind: 'food', label: 'Open Food Facts' },
  code: '4008400404127',
  product: {
    code: '4008400404127',
    product_name_de: 'Haselnuss-Creme',
    brands: 'Nutella, Ferrero',
    product_quantity: '0.45',
    product_quantity_unit: 'kg',
    nutriments: {
      'energy-kj_100g': 2252, // nur kJ hinterlegt -> ~538 kcal
      proteins_100g: 6.3,
      carbohydrates_100g: 57.5,
      fat_100g: 30.9
    }
  }
};
const draftOk = ctx.matBuildDraftFromBarcodeHits({ hits: [offHit], networkOk: true }, '4008400404127');
assert.strictEqual(draftOk.notFound, false);
assert.strictEqual(draftOk.incomplete, false);
assert.strictEqual(draftOk.name, 'Haselnuss-Creme');
assert.strictEqual(draftOk.brand, 'Nutella');
assert.strictEqual(draftOk.unit, 'g');
assert.strictEqual(draftOk.packSize, 450);
assert.strictEqual(draftOk.kcal100, 538);
assert.strictEqual(draftOk.p100, 6.3);

// Unvollständiger OFF-Treffer (ohne Nährwerte -> Fallback-Hinweis)
const incompleteHit = {
  src: { kind: 'food', label: 'Open Food Facts' },
  code: '4000000000006',
  product: { product_name: 'Bio Apfelsaft', brands: 'Alnatura', quantity: '1 l', nutriments: {} }
};
const draftInc = ctx.matBuildDraftFromBarcodeHits({ hits: [incompleteHit], networkOk: true }, '4000000000006');
assert.strictEqual(draftInc.incomplete, true);
assert.strictEqual(draftInc.hasNutrition, false);
assert.strictEqual(draftInc.unit, 'ml');
assert.strictEqual(draftInc.packSize, 1000);

// Nicht gefunden / Netzwerkfehler -> leerer Entwurf für OCR/manuelle Eingabe
const draftMiss = ctx.matBuildDraftFromBarcodeHits({ hits: [], networkOk: false }, '4000000000006');
assert.strictEqual(draftMiss.notFound, true);
assert.strictEqual(draftMiss.networkOk, false);
assert.strictEqual(draftMiss.incomplete, true);

// 3. Neuanlage speichern (Formular-Simulation) & Relational-Spiegel prüfen
const fields = {
  matNewEan: '4008400404127',
  matNewName: 'Haselnuss-Creme Nutella',
  matNewBrand: 'Nutella',
  matNewBaseName: 'Haselnuss-Creme',
  matNewKind: 'food',
  matNewUnit: 'g',
  matNewPack: '450',
  matNewKcal: '538',
  matNewP: '6,3',
  matNewC: '57,5',
  matNewF: '30,9'
};
ctx.document.getElementById = id => (id in fields ? { value: fields[id], textContent: '' } : null);
const created = ctx.matNewFromEanSave();
assert.ok(created && ctx.matIsUuid(created.id));
assert.strictEqual(created.brand, 'Nutella');
assert.strictEqual(created.unitSize, 450);
assert.strictEqual(created.macrosPerYield.kcal, 538);
assert.strictEqual(ctx.matByBarcode('4008400404127').id, created.id);

// Relationaler Spiegel enthält material_eans
const mirrorRows = ctx.matMirrorBuildRows();
assert.ok(mirrorRows.material_eans.some(r => r.material_id === created.id && r.ean === '4008400404127'));

console.log('materials-ean-create: alle Tests ok');
