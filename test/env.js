const fs = require('fs');
const path = require('path');
const vm = require('vm');

function createEmberContext(files = [], initialState = {}) {
  const state = {
    materials: [],
    bomItems: [],
    recipes: [],
    inventory: {},
    materialDocuments: [],
    purchases: [],
    logs: {},
    settings: {},
    ...initialState
  };

  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Set,
    Map,
    Array,
    Object,
    Number,
    String,
    Boolean,
    Error,
    RegExp,
    Promise,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    encodeURIComponent,
    decodeURIComponent,
    TextEncoder,
    TextDecoder,
    crypto: globalThis.crypto,
    setTimeout,
    clearTimeout,
    document: { addEventListener() {} },
    localStorage: {
      _data: {},
      getItem(k) { return Object.prototype.hasOwnProperty.call(this._data, k) ? this._data[k] : null; },
      setItem(k, v) { this._data[k] = String(v); },
      removeItem(k) { delete this._data[k]; }
    },
    state,
    saveState() {},
    getTodayStr() { return '2026-12-06'; },
    invEnabled() { return true; },
    invRound(v, d = 2) {
      const f = Math.pow(10, d);
      return Math.round((Number(v) + Number.EPSILON) * f) / f;
    },
    invEsc(s) { return String(s == null ? '' : s); },
    invEur(v) { return Number(v || 0).toFixed(2).replace('.', ',') + ' €'; },
    invNormalizeText(s) {
      return String(s || '')
        .toLowerCase()
        .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
    },
    invSlug(s) {
      return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    },
    invFindByName(name) {
      const q = sandbox.invNormalizeText(name);
      return Object.values(state.inventory || {}).find(it => it && sandbox.invNormalizeText(it.name) === q) || null;
    },
    invOwnPricePer100() { return null; },
    invGetItemCategory() { return ''; },
    invGuestPct(it) { return Math.max(0, Math.min(100, Number(it && it.guestPct) || 0)); },
    nfIsNonFoodDoc(d) {
      const items = (d && d.items) || [];
      return items.length > 0 && items.every(it => {
        const inv = it && it.foodId && state.inventory ? state.inventory[it.foodId] : null;
        return !!(inv && inv.nonFood);
      });
    },
    saEnabled() { return true; },
    SA_TAGS: {
      FOOD_STOCK: { label: 'Lebensmittel Lager' },
      DIRECT_FOOD: { label: 'Direktverzehr' },
      SUPPLEMENT_STOCK: { label: 'Supplements' },
      FUEL: { label: 'Kraftstoff' },
      OTHER: { label: 'Sonstiges' }
    }
  };

  const ctx = vm.createContext(sandbox);
  for (const file of files) {
    const full = path.join(__dirname, '..', file);
    const code = fs.readFileSync(full, 'utf8');
    vm.runInContext(code, ctx, { filename: file });
  }
  ctx.eval = expr => vm.runInContext(expr, ctx);
  return ctx;
}

module.exports = { createEmberContext };
