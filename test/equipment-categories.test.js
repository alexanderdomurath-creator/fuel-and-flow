const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { createEmberContext } = require('./env');

function run() {
  const ctx = createEmberContext(['assets.js', 'finance-link.js'], {
    sportAssets: [
      {
        id: 'ast_bike_1',
        name: 'Bulls Grinder 1',
        category: 'Bike',
        ownershipType: 'owned',
        isActive: true,
        status: 'ACTIVE',
        unitType: 'km',
        purchaseDate: '2025-05-01',
        purchasePrice: 1500,
        initialUnits: 1200,
        currentUnits: 1200
      },
      {
        id: 'ast_vw_1',
        name: 'VW Up',
        category: 'Other',
        ownershipType: 'shared',
        isActive: true,
        status: 'ACTIVE',
        unitType: 'km',
        purchaseDate: '2026-02-01',
        monthlyFlatFee: 45,
        initialUnits: 0,
        currentUnits: 0
      }
    ],
    sportDocuments: [],
    settings: { modules: { sportReceipts: true, sportEquipment: true, finance: true } }
  });
  ctx.uiIcon = () => '';
  ctx.render = () => {};
  ctx.showToast = () => {};

  // 1. Offline-Fallback / Standard-Seed
  ctx.saEnsureCategories();
  const initialNames = ctx.saActiveCategories().map(c => c.name);
  for (const def of ['Running', 'Surf', 'Gym', 'Bike', 'Tech', 'Home', 'Furniture', 'Other']) {
    assert(initialNames.includes(def), `Standard-Kategorie fehlt: ${def}`);
  }
  assert.strictEqual(ctx.state.sportAssets[0].category, 'Bike', 'Bestehendes Asset behält Bike');

  // 2. Validierung: leer & case-insensitives Duplikat
  const emptyRes = ctx.saAddCategory('   ');
  assert.strictEqual(emptyRes.ok, false);
  const dupRes = ctx.saAddCategory('bike');
  assert.strictEqual(dupRes.ok, false);

  // 3. Neue Kategorie 'Car' anlegen & im Dropdown anzeigen
  const addCar = ctx.saAddCategory('Car');
  assert.strictEqual(addCar.ok, true);
  assert.strictEqual(addCar.category.slug, 'car');
  assert.strictEqual(ctx.saAddCategory('car').ok, false, 'case-insensitives Duplikat Car/car muss geblockt werden');
  assert.strictEqual(ctx.saUnitTypeFor('Car'), 'km');

  const optsWithCar = ctx.saCategoryOptionsHtml('Car');
  assert(optsWithCar.includes('value="Car" selected'), 'Car muss sofort im Dropdown wählbar sein');

  // VW Up auf Car umstellen
  const vw = ctx.saAssetFind('ast_vw_1');
  vw.category = ctx.saResolveCategoryName('Car');
  assert.strictEqual(vw.category, 'Car');
  assert.strictEqual(ctx.saCategoryUsageCount('Car'), 1);

  // 4. Hartes Löschen einer genutzten Kategorie ist verboten
  const delUsed = ctx.saDeleteCategory(addCar.category.id);
  assert.strictEqual(delUsed.ok, false);

  // 5. Deaktivieren: für neue Assets ausgeblendet, beim Bearbeiten eines betroffenen Assets weiter sichtbar
  ctx.saToggleCategoryActive(addCar.category.id);
  assert(!ctx.saActiveCategories().some(c => c.name === 'Car'));
  const optsNew = ctx.saCategoryOptionsHtml('Running');
  assert(!optsNew.includes('value="Car"'), 'Deaktivierte Kategorie darf für neue Assets nicht erscheinen');
  const optsEdit = ctx.saCategoryOptionsHtml('Car');
  assert(optsEdit.includes('value="Car" selected'), 'Deaktivierte Kategorie muss beim Bearbeiten erhaltbar bleiben');
  assert(optsEdit.includes('(inaktiv)'));

  // Wieder aktivieren
  ctx.saToggleCategoryActive(addCar.category.id);
  assert(ctx.saActiveCategories().some(c => c.name === 'Car'));

  // 6. Umbenennen synchronisiert bestehende Assets
  const ren = ctx.saRenameCategory(addCar.category.id, 'PKW');
  assert.strictEqual(ren.ok, true);
  assert.strictEqual(ren.updatedAssets, 1);
  assert.strictEqual(vw.category, 'PKW');

  // 7. Ungenutzte Kategorie lässt sich löschen
  const addTemp = ctx.saAddCategory('TempTest');
  assert.strictEqual(addTemp.ok, true);
  const delTemp = ctx.saDeleteCategory(addTemp.category.id);
  assert.strictEqual(delTemp.ok, true);
  assert(!ctx.saAllCategories().some(c => c.name === 'TempTest'));

  // 8. SQL-Migrationsdatei prüfen
  const sqlPath = path.join(__dirname, '..', 'docs', 'migration-equipment-categories.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  assert(sql.includes('create table if not exists public.equipment_categories'));
  assert(sql.includes('equipment_categories_user_name_idx'));
  assert(sql.includes("'Running'") && sql.includes("'Bike'") && sql.includes("'Car'") && sql.includes("'Other'"));
  assert(sql.includes('on conflict (user_id, lower(btrim(name))) do nothing'));
  assert(sql.includes('add column if not exists category_id uuid'));

  console.log('✓ equipment-categories.test.js erfolgreich');
}

run();
