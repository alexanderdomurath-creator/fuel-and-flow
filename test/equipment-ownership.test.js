const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createEmberContext } = require('./env');

function run() {
  const ctx = createEmberContext(['assets.js', 'finance-link.js'], {
    sportAssets: [],
    sportDocuments: [],
    settings: { modules: { sportReceipts: true, sportEquipment: true, finance: true } }
  });
  ctx.uiIcon = () => '';
  ctx.render = () => {};
  ctx.showToast = () => {};

  // 1. Referenzfall Fahrrad (owned, 1410, 4800, 1200, 24.00)
  const bike = ctx.saAssetCreate({
    name: 'Fahrrad',
    category: 'Bike',
    unitType: 'km',
    ownershipType: 'owned',
    assetAccount: '1410',
    defaultExpenseAccount: '4800',
    defaultCostCenter: '1200',
    purchaseDate: '2026-01-15',
    purchasePrice: 1200,
    monthlyDepreciation: 24.00,
    isActive: true
  });

  assert.strictEqual(bike.ownershipType, 'owned');
  assert.strictEqual(bike.assetAccount, '1410');
  assert.strictEqual(bike.defaultExpenseAccount, '4800');
  assert.strictEqual(bike.defaultCostCenter, '1200');
  assert.strictEqual(bike.monthlyDepreciation, 24);
  assert.strictEqual(bike.monthlyFlatFee, undefined);
  assert.strictEqual(bike.isActive, true);
  assert.strictEqual(bike.status, 'ACTIVE');
  assert.strictEqual(ctx.saMonthlyDepreciation(bike), 24);
  assert.strictEqual(ctx.saMonthlyFlatFee(bike), 0);

  const bikeRow = ctx.flBuildAssetSyncRow(bike);
  assert.strictEqual(bikeRow.ownership_type, 'owned');
  assert.strictEqual(bikeRow.asset_account, '1410');
  assert.strictEqual(bikeRow.default_expense_account, '4800');
  assert.strictEqual(bikeRow.default_cost_center, '1200');
  assert.strictEqual(bikeRow.monthly_depreciation, 24);
  assert.strictEqual(bikeRow.monthly_flat_fee, null);
  assert.strictEqual(bikeRow.is_active, true);

  const bikeFallbackHtml = ctx.saTcoCardHtml(bike);
  assert(bikeFallbackHtml.includes('Eigentum / AfA'));
  assert(bikeFallbackHtml.includes('24,00 €'));
  assert(bikeFallbackHtml.includes('Stammwerte (Fallback)'));

  // 2. Referenzfall VW Up (shared, 4410, 1200, 45.00) – keine Bilanzvermischung
  const car = ctx.saAssetCreate({
    name: 'VW Up',
    category: 'Other',
    unitType: 'km',
    ownershipType: 'shared',
    assetAccount: '1410', // muss verworfen werden
    monthlyDepreciation: 99, // muss verworfen werden
    defaultExpenseAccount: '4410',
    defaultCostCenter: '1200',
    purchaseDate: '2026-02-01',
    monthlyFlatFee: 45.00,
    isActive: true
  });

  assert.strictEqual(car.ownershipType, 'shared');
  assert.strictEqual(car.assetAccount, undefined, 'shared darf kein assetAccount speichern');
  assert.strictEqual(car.monthlyDepreciation, undefined, 'shared darf keine monthlyDepreciation speichern');
  assert.strictEqual(car.defaultExpenseAccount, '4410');
  assert.strictEqual(car.defaultCostCenter, '1200');
  assert.strictEqual(car.monthlyFlatFee, 45);
  assert.strictEqual(car.isActive, true);
  assert.strictEqual(ctx.saMonthlyDepreciation(car), 0);
  assert.strictEqual(ctx.saMonthlyFlatFee(car), 45);

  const carRow = ctx.flBuildAssetSyncRow(car);
  assert.strictEqual(carRow.ownership_type, 'shared');
  assert.strictEqual(carRow.asset_account, null);
  assert.strictEqual(carRow.depreciation_account, null);
  assert.strictEqual(carRow.monthly_depreciation, null);
  assert.strictEqual(carRow.monthly_flat_fee, 45);
  assert.strictEqual(carRow.default_expense_account, '4410');
  assert.strictEqual(carRow.default_cost_center, '1200');
  assert.strictEqual(carRow.is_active, true);

  const carFallbackHtml = ctx.saTcoCardHtml(car);
  assert(carFallbackHtml.includes('Geteilt / Pauschale'));
  assert(carFallbackHtml.includes('45,00 €'));
  assert(carFallbackHtml.includes('Aufwand 4410'));
  assert(carFallbackHtml.includes('KSt 1200'));

  // 3. v_equipment_tco-Werte werden angezeigt, wenn vorhanden
  vm.runInContext(`saTcoCache.byId[${JSON.stringify(bike.id)}] = { id: ${JSON.stringify(bike.id)}, total_tco: 288.00, avg_monthly_tco: 24.00 };`, ctx);
  vm.runInContext(`saTcoCache.byId[${JSON.stringify(car.id)}] = { id: ${JSON.stringify(car.id)}, total_tco: 540.00, avg_monthly_tco: 90.00 };`, ctx);
  const bikeViewHtml = ctx.saTcoCardHtml(bike);
  assert(bikeViewHtml.includes('v_equipment_tco'));
  assert(bikeViewHtml.includes('288,00 €'));
  const carViewHtml = ctx.saTcoCardHtml(car);
  assert(carViewHtml.includes('v_equipment_tco'));
  assert(carViewHtml.includes('540,00 €'));
  assert(carViewHtml.includes('90,00 €'));

  // 4. Abwärtskompatibilität für Legacy-Assets ohne neue Felder
  const legacy = { id: 'ast_legacy', name: 'Altes Rad', category: 'Bike', unitType: 'km', status: 'ACTIVE', purchasePrice: 600, usefulLifeMonths: 60 };
  assert.strictEqual(ctx.saOwnershipType(legacy), 'owned');
  assert.strictEqual(ctx.saIsActiveAsset(legacy), true);
  assert.strictEqual(ctx.saMonthlyDepreciation(legacy), 10);

  // 5. rental hat keine AfA- und keine Pauschalen-Pflicht
  const rental = ctx.saAssetCreate({ name: 'Mietwagen', ownershipType: 'rental', monthlyFlatFee: 100, monthlyDepreciation: 50, assetAccount: '1410' });
  assert.strictEqual(rental.assetAccount, undefined);
  assert.strictEqual(rental.monthlyDepreciation, undefined);
  assert.strictEqual(rental.monthlyFlatFee, undefined);

  // 6. Sync-Auswahl enthält sowohl Fahrrad als auch VW Up
  const syncList = ctx.flDepreciableAssets();
  assert(syncList.some(a => a.id === bike.id));
  assert(syncList.some(a => a.id === car.id));

  // 7. SQL-Migrationsdatei prüfen
  const sqlPath = path.join(__dirname, '..', 'docs', 'migration-equipment-ownership.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  for (const col of [
    'ownership_type',
    'default_cost_center',
    'default_expense_account',
    'asset_account',
    'monthly_depreciation',
    'monthly_flat_fee',
    'is_active'
  ]) {
    assert(sql.includes(`add column if not exists ${col}`), `SQL fehlt Spalte ${col}`);
  }
  assert(sql.includes('alter table public.fin_assets'));

  console.log('✓ equipment-ownership.test.js erfolgreich');
}

run();
