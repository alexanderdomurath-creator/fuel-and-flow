const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const appSrc = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

// Extract the past-day helper block directly from app.js so tests verify the real implementation
const startMarker = '// Zurückliegende Tage: Food-Änderungen nur nach Rückfrage';
const endMarker = 'function getPastDateStr(daysAgo)';
const startIdx = appSrc.indexOf(startMarker);
const endIdx = appSrc.indexOf(endMarker);
assert(startIdx !== -1 && endIdx !== -1 && endIdx > startIdx, 'past-day helper block not found in app.js');
const helperCode = appSrc.slice(startIdx, endIdx);

function makeHarness(initialSelectedDate = '2026-12-12', todayStr = '2026-12-13') {
  let lastDialog = null;
  const sandbox = {
    state: { selectedDate: initialSelectedDate },
    document: { createElement() { return {}; } },
    getTodayStr: () => todayStr,
    formatDisplayDate: (d) => (d === todayStr ? 'Heute' : d === '2026-12-12' ? 'Gestern' : d),
    showConfirmDialog: (opts) => { lastDialog = opts; },
    confirm: () => { throw new Error('window.confirm should not be called when showConfirmDialog is available'); }
  };
  vm.runInNewContext(helperCode, sandbox);
  return {
    sandbox,
    getLastDialog: () => lastDialog,
    clearDialog: () => { lastDialog = null; }
  };
}

// 1. Heute aktiv -> kein Dialog, Guard gibt true zurück und onProceed wird nicht doppelt/rekursiv aufgerufen
{
  const h = makeHarness('2026-12-13', '2026-12-13');
  let saved = 0;
  function save() {
    if (!h.sandbox.confirmPastDayEdit('2026-12-13', () => save(), {
      onSwitchToday: () => { throw new Error('should not switch when already today'); }
    })) return;
    saved += 1;
  }
  save();
  assert.strictEqual(saved, 1);
  assert.strictEqual(h.getLastDialog(), null);
}

// 2. Gestern aktiv -> Dialog mit Ein-Klick-Option "Auf Heute wechseln & speichern"
{
  const h = makeHarness('2026-12-12', '2026-12-13');
  let proceededDate = null;
  let switchedDate = null;
  const ok = h.sandbox.confirmPastDayEdit('2026-12-12', (d) => { proceededDate = d; }, {
    onSwitchToday: (today) => { switchedDate = today; }
  });
  assert.strictEqual(ok, false);
  assert.strictEqual(proceededDate, null);
  const dlg = h.getLastDialog();
  assert(dlg, 'expected showConfirmDialog to be called');
  assert.strictEqual(dlg.title, 'Vergangener Tag (Gestern)');
  assert.strictEqual(dlg.confirmLabel, 'Auf Gestern belassen');
  assert.strictEqual(dlg.altLabel, 'Auf Heute wechseln & speichern');

  // Ein-Klick-Wechsel auf Heute
  dlg.onAlt();
  assert.strictEqual(h.sandbox.state.selectedDate, '2026-12-13');
  assert.strictEqual(switchedDate, '2026-12-13');
  assert.strictEqual(proceededDate, null);
}

// 3. "Auf Gestern belassen" entsperrt nur diesen Tag; switchSelectedDateToToday setzt zurück
{
  const h = makeHarness('2026-12-12', '2026-12-13');
  let count = 0;
  h.sandbox.confirmPastDayEdit('2026-12-12', () => { count += 1; }, {
    onSwitchToday: () => {}
  });
  const dlg = h.getLastDialog();
  assert(dlg);
  dlg.onConfirm();
  assert.strictEqual(count, 1);
  assert.strictEqual(h.sandbox.state.selectedDate, '2026-12-12');

  // Zweite Änderung am selben entsperrten Tag -> kein erneuter Dialog, Guard gibt direkt true zurück
  h.clearDialog();
  let secondSaved = 0;
  function saveSecond() {
    if (!h.sandbox.confirmPastDayEdit('2026-12-12', () => saveSecond(), {
      onSwitchToday: () => {}
    })) return;
    secondSaved += 1;
  }
  saveSecond();
  assert.strictEqual(secondSaved, 1);
  assert.strictEqual(h.getLastDialog(), null);

  // Wechsel auf Heute setzt Entsperrung zurück
  h.sandbox.switchSelectedDateToToday();
  assert.strictEqual(h.sandbox.state.selectedDate, '2026-12-13');
  const ok3 = h.sandbox.confirmPastDayEdit('2026-12-12', () => { count += 1; }, {
    onSwitchToday: () => {}
  });
  assert.strictEqual(ok3, false);
  assert(h.getLastDialog(), 'expected dialog again after switching to today');
}

console.log('past-day-switch: alle Tests ok');
