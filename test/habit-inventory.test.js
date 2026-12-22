const assert = require('assert');
const { createEmberContext } = require('./env');

function makeCtx(extraState = {}) {
  const ctx = createEmberContext(
    ['inventory.js', 'lager.js', 'nonfood.js', 'pharmacy.js', 'habit-inventory.js', 'belege.js', 'materials.js'],
    {
      settings: { inventoryEnabled: true },
      shoppingList: [],
      shoppingHistory: [],
      habitConfig: {
        categories: { alcohol: true, nicotine: true, sport: true, routine: true },
        alcoholAuto: true,
        routineItems: { creatine: true, skincare: true, sertraline: true, shower: true },
        routineLinks: {},
        customHabits: []
      },
      ...extraState
    }
  );
  ctx.escapeHtmlAttr = s => String(s == null ? '' : s);
  ctx.showToast = msg => { ctx._toasts = ctx._toasts || []; ctx._toasts.push(msg); };
  ctx.render = () => {};
  ctx.getTodayStr = () => '2026-12-22';
  ctx.getHabitConfig = () => ctx.state.habitConfig;
  return ctx;
}

// 1. Initiales Seed-/Migration-Mapping für Sertralin (Hausapotheke bevorzugt, kein Überschreiben nach Entfernen)
{
  const ctx = makeCtx({
    inventory: {
      // Gleichnamiges Lebensmittel darf nicht fälschlich als Hausapotheke gematcht werden
      'sertralin-tee': { foodId: 'sertralin-tee', name: 'Sertralin Kräutertee', unit: 'g', currentGrams: 100, minThresholdGrams: 0, lastUpdated: '2026-12-01T10:00:00Z' }
    }
  });
  // Ohne Hausapotheken-Sertralin wird nichts blind auf Lebensmittel verknüpft
  assert.strictEqual(ctx.eval(`hiMigrateSertralineDefault()`), false);
  assert.strictEqual(ctx.eval(`hiGetLink('sertraline')`), null);

  // Sertralin in Hausapotheke anlegen -> automatische Default-Verknüpfung greift
  ctx.eval(`
    phCreateItem({
      type: 'medication',
      storage_location: 'Hausapotheke',
      name: 'Sertralin 50 mg',
      active_ingredient: 'Sertralin',
      dosage_form: 'Tablette',
      strength: '50 mg',
      stock: 8,
      pack_size: 100,
      unit: 'Stk',
      default_dose: 1,
      min_stock: 7
    });
  `);
  const link = ctx.eval(`hiGetLink('sertraline')`);
  assert.ok(link);
  assert.strictEqual(link.itemId, 'sertralin-50-mg');
  assert.strictEqual(link.locationOrCategory, 'Hausapotheke');
  assert.strictEqual(link.quantityPerCheckin, 1);
  assert.strictEqual(link.enabled, true);
  assert.strictEqual(link.lowStockThreshold, 7);
  assert.strictEqual(link.autoSeeded, true);

  // Entfernen setzt disabledByUser -> erneute Migration aktiviert es NICHT gegen den Nutzerwunsch
  ctx.eval(`hiRemoveLink('sertraline')`);
  assert.strictEqual(ctx.eval(`hiMigrateSertralineDefault()`), false);
  const removed = ctx.eval(`hiGetLink('sertraline')`);
  assert.strictEqual(removed.enabled, false);
  assert.strictEqual(removed.disabledByUser, true);
}

// 2. Check-in, Idempotenz, Low-Stock-Trigger bei Sertralin, Uncheck-Rückbuchung & Re-Check-in
{
  const ctx = makeCtx();
  ctx.eval(`
    phCreateItem({
      type: 'medication',
      storage_location: 'Hausapotheke',
      name: 'Sertralin 50 mg',
      active_ingredient: 'Sertralin',
      dosage_form: 'Tablette',
      strength: '50 mg',
      stock: 8,
      pack_size: 100,
      unit: 'Stk',
      default_dose: 1,
      min_stock: 7
    });
    state.logs['2026-12-22'] = { entries: [], routines: { sertraline: true }, customHabits: {} };
    globalThis._c1 = hiSyncHabit('sertraline', '2026-12-22');
  `);
  const c1 = ctx._c1;
  assert.strictEqual(c1.ok, true);
  assert.strictEqual(c1.action, 'checkin');
  assert.strictEqual(ctx.state.inventory['sertralin-50-mg'].currentGrams, 7);
  assert.strictEqual(c1.audit.reason, 'checkin');
  assert.strictEqual(c1.audit.delta_qty, -1);
  assert.strictEqual(c1.audit.idempotency_key, 'habit:sertraline:2026-12-22:sertralin-50-mg:checkin');
  // Low-Stock ausgelöst (7 <= Threshold 7) + Reichweite 7 Tage + Einkaufsliste!
  assert.strictEqual(c1.lowStock.isLow, true);
  assert.strictEqual(c1.lowStock.daysLeft, 7);
  assert.strictEqual(c1.addedShop, true);
  assert.ok(ctx._toasts.some(t => t.includes('wird knapp') && t.includes('7 Tage')));

  // Habit-Card-Badge zeigt Low-Stock + Reichweite
  const badgeHtml = ctx.eval(`hiHabitCardBadgeHtml('sertraline')`);
  assert.ok(badgeHtml.includes('7 Stk.') && badgeHtml.includes('~7 T.'));

  // Idempotenz bei Reload / erneutem Aufruf im selben Zustand -> KEIN Doppelabzug!
  const c1Again = ctx.eval(`hiSyncHabit('sertraline', '2026-12-22')`);
  assert.strictEqual(c1Again.action, 'already_booked');
  assert.strictEqual(ctx.state.inventory['sertralin-50-mg'].currentGrams, 7);
  assert.strictEqual(ctx.state.habitInventoryAudit.length, 1);

  // Uncheck -> Bestand sauber von 7 auf 8 zurückgebucht + unveränderliche uncheck-Gegenbuchung
  ctx.eval(`
    state.logs['2026-12-22'].routines.sertraline = false;
    globalThis._u1 = hiSyncHabit('sertraline', '2026-12-22');
  `);
  assert.strictEqual(ctx._u1.ok, true);
  assert.strictEqual(ctx._u1.action, 'uncheck');
  assert.strictEqual(ctx.state.inventory['sertralin-50-mg'].currentGrams, 8);
  assert.strictEqual(ctx.state.habitInventoryAudit.length, 2);
  assert.strictEqual(ctx.state.habitInventoryAudit[0].reason, 'uncheck');
  assert.strictEqual(ctx.state.habitInventoryAudit[0].delta_qty, 1);
  assert.strictEqual(ctx.state.habitInventoryAudit[0].idempotency_key, 'habit:sertraline:2026-12-22:sertralin-50-mg:checkin:uncheck');

  // Erneuter Uncheck -> No-Op
  const u1Again = ctx.eval(`hiSyncHabit('sertraline', '2026-12-22')`);
  assert.strictEqual(u1Again.action, 'noop');
  assert.strictEqual(ctx.state.inventory['sertralin-50-mg'].currentGrams, 8);

  // Re-Check-in am selben Tag -> neue eindeutige idempotency_key (:2), Bestand auf 7
  ctx.eval(`
    state.logs['2026-12-22'].routines.sertraline = true;
    globalThis._c2 = hiSyncHabit('sertraline', '2026-12-22');
  `);
  assert.strictEqual(ctx._c2.action, 'checkin');
  assert.strictEqual(ctx._c2.audit.idempotency_key, 'habit:sertraline:2026-12-22:sertralin-50-mg:checkin:2');
  assert.strictEqual(ctx.state.inventory['sertralin-50-mg'].currentGrams, 7);
  assert.strictEqual(ctx.state.habitInventoryAudit.length, 3);
}

// 3. Generisches Custom-Habit mit Dezimalmenge (0,5) + Edge Cases (fehlender Artikel, leerer Bestand, Teilbestand)
{
  const ctx = makeCtx({
    habitConfig: {
      categories: { alcohol: true, nicotine: true, sport: true, routine: true },
      alcoholAuto: true,
      routineItems: { creatine: true, skincare: true, sertraline: true, shower: true },
      routineLinks: {},
      customHabits: [
        { id: 'ch_vitd', name: 'Vitamin D3', icon: 'pill', type: 'positive', enabled: true, showInQuickCheck: true }
      ]
    }
  });
  ctx.eval(`
    phCreateItem({ type: 'supplement', name: 'Vitamin D3 Tropfen', unit: 'Tropfen', stock: 1, min_stock: 5 });
    hiSetLink('ch_vitd', { itemId: 'vitamin-d3-tropfen', quantityPerCheckin: 1.5, enabled: true, lowStockThreshold: 5 });
    state.logs['2026-12-22'] = { entries: [], routines: {}, customHabits: { ch_vitd: true } };
    globalThis._part = hiSyncHabit('ch_vitd', '2026-12-22');
  `);
  // Teilbestand (1 verfügbar, 1,5 angefordert) -> bucht 1 ab, fällt auf 0 (nicht negativ!), meldet shortfall
  assert.strictEqual(ctx._part.ok, true);
  assert.strictEqual(ctx._part.shortfall, 0.5);
  assert.strictEqual(ctx.state.inventory['vitamin-d3-tropfen'].currentGrams, 0);

  // Leerer Bestand am Folgetag -> kein Absturz, gezielter Hinweis
  ctx.eval(`
    state.logs['2026-12-23'] = { entries: [], routines: {}, customHabits: { ch_vitd: true } };
    globalThis._empty = hiSyncHabit('ch_vitd', '2026-12-23');
  `);
  assert.strictEqual(ctx._empty.ok, false);
  assert.strictEqual(ctx._empty.action, 'empty_stock');
  assert.strictEqual(ctx.state.inventory['vitamin-d3-tropfen'].currentGrams, 0);

  // Fehlender Artikel -> kein Absturz, gezielter Hinweis
  ctx.eval(`
    hiSetLink('ch_vitd', { itemId: 'nicht-vorhanden', locationOrCategory: 'Hausapotheke', quantityPerCheckin: 1, enabled: true });
    state.logs['2026-12-24'] = { entries: [], routines: {}, customHabits: { ch_vitd: true } };
    globalThis._missing = hiSyncHabit('ch_vitd', '2026-12-24');
  `);
  assert.strictEqual(ctx._missing.ok, false);
  assert.strictEqual(ctx._missing.action, 'missing_item');
}

// 4. Supabase Audit-Log Sync: Missing-Table-Fallback (Queue bleibt erhalten) + späterer erfolgreicher idempotenter Push
(async () => {
  const ctx = makeCtx();
  ctx.getSyncConfig = () => ({ url: 'https://example.supabase.co', anonKey: 'anon-123', syncKey: 'sync-abc' });
  ctx.isAppOffline = () => false;
  ctx.eval(`
    phCreateItem({ type: 'medication', storage_location: 'Hausapotheke', name: 'Sertralin', unit: 'Stk', stock: 20, min_stock: 7 });
    state.logs['2026-12-22'] = { entries: [], routines: { sertraline: true }, customHabits: {} };
    hiSyncHabit('sertraline', '2026-12-22');
  `);
  assert.strictEqual(ctx.eval(`hiUnsyncedAuditEntries().length`), 1);

  // Fall A: Tabelle fehlt (404 / PGRST205) -> sauberer Fallback, Eintrag bleibt in Queue
  ctx.fetchSyncWithTimeout = async () => ({
    ok: false,
    status: 404,
    json: async () => ({ code: 'PGRST205', message: 'table not found' })
  });
  const failRes = await ctx.eval(`hiSyncAuditToSupabase({ silent: true })`);
  assert.strictEqual(failRes.ok, false);
  assert.strictEqual(failRes.reason, 'missing_table');
  assert.strictEqual(ctx.eval(`hiUnsyncedAuditEntries().length`), 1);

  // Fall B: Tabelle angelegt -> Replay pusht mit on_conflict=sync_key,idempotency_key und markiert synced_at
  let capturedUrl = '';
  let capturedBody = null;
  ctx.fetchSyncWithTimeout = async (url, opts) => {
    capturedUrl = url;
    capturedBody = JSON.parse(opts.body);
    return { ok: true, status: 201, json: async () => ({}) };
  };
  const okRes = await ctx.eval(`hiSyncAuditToSupabase({ silent: true })`);
  assert.strictEqual(okRes.ok, true);
  assert.strictEqual(okRes.pushed, 1);
  assert.ok(capturedUrl.includes('habit_inventory_audit?on_conflict=sync_key,idempotency_key'));
  assert.strictEqual(capturedBody[0].sync_key, 'sync-abc');
  assert.strictEqual(capturedBody[0].reason, 'checkin');
  assert.strictEqual(capturedBody[0].source, 'habit');
  assert.strictEqual(ctx.eval(`hiUnsyncedAuditEntries().length`), 0);

  console.log('habit-inventory: alle Tests ok');
})().catch(err => {
  console.error(err);
  process.exit(1);
});
