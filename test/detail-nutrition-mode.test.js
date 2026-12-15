// Ausführen: node --test test/detail-nutrition-mode.test.js
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext(['inventory.js', 'lager.js', 'materials.js']);

// Minimale UI-Stubs für lager.js / materials.js
ctx.uiIcon = (name) => `[${name}]`;
ctx.fmtNum = (v, d = 1) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return '0';
  return d === 0 ? String(Math.round(n)) : n.toFixed(d).replace('.', ',');
};
ctx.saveState = () => {};
ctx.render = () => {};
ctx.showToast = () => {};
ctx.closeModal = () => {};
ctx.openModal = () => {};
ctx.invEsc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
ctx.invEscJsArg = s => String(s == null ? '' : s).replace(/'/g, "\\'");

// DOM-Stub für getElementById
const fakeElements = {};
ctx.document = {
  activeElement: null,
  getElementById: (id) => fakeElements[id] || null
};

// 1. Leere vs. explizite 0-Werte vs. ungültige Eingaben
assert.strictEqual(ctx.invNutrOptNum('', 1), null);
assert.strictEqual(ctx.invNutrOptNum(null, 1), null);
assert.strictEqual(ctx.invNutrOptNum(undefined, 1), null);
assert.strictEqual(ctx.invNutrOptNum('0', 0), 0);
assert.strictEqual(ctx.invNutrOptNum('0,0', 1), 0);
assert.strictEqual(ctx.invNutrOptNum('12,5', 1), 12.5);
assert.strictEqual(ctx.invNutrOptNum('12.5', 1), 12.5);
assert.ok(Number.isNaN(ctx.invNutrOptNum('abc', 1)));
assert.ok(Number.isNaN(ctx.invNutrOptNum('-3', 1)));

// 2. invNutrReadFields: komplett leer vs. explizite 0 vs. Teilwerte
const emptyFields = ctx.invNutrReadFields(null);
assert.strictEqual(emptyFields.hasAny, false);
assert.strictEqual(emptyFields.kcal100, null);

const zeroFields = ctx.invNutrReadFields({ kcal100: 0, p100: 0, c100: 0, f100: 0 });
assert.strictEqual(zeroFields.hasAny, true);
assert.strictEqual(zeroFields.kcal100, 0);
assert.strictEqual(zeroFields.p100, 0);

const partialFields = ctx.invNutrReadFields({ kcal100: 250, p100: null, c100: null, f100: null });
assert.strictEqual(partialFields.hasAny, true);
assert.strictEqual(partialFields.kcal100, 250);
assert.strictEqual(partialFields.p100, null);

// 3. Artikel-Detailseite: Lesemodus oben platziert, ohne Inputs; Editiermodus getrennt
ctx.state.inventory['wasser'] = {
  foodId: 'wasser',
  name: 'Mineralwasser Still',
  unit: 'ml',
  currentGrams: 1000,
  minThresholdGrams: 500,
  totalValue: 1.5,
  avgPricePer100g: 0.15,
  nutr: { kcal100: 0, p100: 0, c100: 0, f100: 0, src: 'manuell', auto: false }
};
ctx.formatDateStr = d => d.toISOString().slice(0, 10);
ctx.window = { history: null, location: { href: '' }, scrollTo: () => {} };
ctx.invOpenItem('wasser');
const pageHtml = ctx.invRenderItemPage();
const nutrPos = pageHtml.indexOf('Nährwerte je 100 ml');
const bestandPos = pageHtml.indexOf('Lagerwert');
assert.ok(nutrPos > 0 && bestandPos > nutrPos, 'Nährwerte müssen vor Bestand/Lager stehen');

const readCard = ctx.invNutrRenderCard(ctx.state.inventory['wasser'], null, 'ml', 'wasser', 'wasser');
assert.ok(!readCard.includes('<input'), 'Lesemodus darf keine <input>-Felder enthalten');
assert.ok(readCard.includes('0 kcal'), 'Explizite 0 kcal müssen als 0 kcal angezeigt werden');
assert.ok(readCard.includes('0,0 g'), 'Explizite 0 g müssen als 0,0 g angezeigt werden');

// Leer-Zustand im Lesemodus: zeigt '–' und Hinweis statt 0/NaN/undefined
ctx.state.inventory['ohne'] = { foodId: 'ohne', name: 'Testartikel ohne Nährwerte', unit: 'g', currentGrams: 100 };
const emptyCard = ctx.invNutrRenderCard(ctx.state.inventory['ohne'], null, 'g', 'ohne', 'ohne');
assert.ok(!emptyCard.includes('<input'));
assert.ok(emptyCard.includes('Nicht gepflegt'));
assert.ok(!emptyCard.includes('NaN') && !emptyCard.includes('undefined'));

// 4. Moduswechsel: Lesen -> Bearbeiten -> Abbrechen (keine State-Verunreinigung)
ctx.invNutrStartEdit('wasser');
const editCard = ctx.invNutrRenderCard(ctx.state.inventory['wasser'], null, 'ml', 'wasser', 'wasser');
assert.ok(editCard.includes('id="invNutrEditKcal"'));
assert.ok(editCard.includes('Editiermodus'));
ctx.invNutrDraftField('kcal100', '999');
ctx.invNutrCancelEdit();
assert.strictEqual(ctx.state.inventory['wasser'].nutr.kcal100, 0, 'Abbrechen darf State nicht verändern');
const afterCancelCard = ctx.invNutrRenderCard(ctx.state.inventory['wasser'], null, 'ml', 'wasser', 'wasser');
assert.ok(!afterCancelCard.includes('id="invNutrEditKcal"'));

// 5. Speichern mit Teilwerten (kcal=120, Rest leer) und Komma-Werten, sowie Leeren aller Felder
ctx.invNutrStartEdit('ohne');
ctx.invNutrDraftField('kcal100', '120');
ctx.invNutrDraftField('p100', '');
ctx.invNutrDraftField('c100', '15,5');
ctx.invNutrDraftField('f100', '0');
ctx.invNutrSaveEdit('ohne');
assert.strictEqual(ctx.state.inventory['ohne'].nutr.kcal100, 120);
assert.strictEqual(ctx.state.inventory['ohne'].nutr.p100, null);
assert.strictEqual(ctx.state.inventory['ohne'].nutr.c100, 15.5);
assert.strictEqual(ctx.state.inventory['ohne'].nutr.f100, 0);

// Ungültige Eingabe blockiert Speichern
ctx.invNutrStartEdit('ohne');
ctx.invNutrDraftField('kcal100', 'ungueltig');
ctx.invNutrSaveEdit('ohne');
assert.strictEqual(ctx.state.inventory['ohne'].nutr.kcal100, 120, 'Ungültige Eingabe darf nicht speichern');

// Alle Felder leer -> entfernt it.nutr sauber
ctx.invNutrDraftField('kcal100', '');
ctx.invNutrDraftField('p100', '');
ctx.invNutrDraftField('c100', '');
ctx.invNutrDraftField('f100', '');
ctx.invNutrSaveEdit('ohne');
assert.strictEqual(ctx.state.inventory['ohne'].nutr, undefined);

// 6. Materialstamm-Modal (materials.js): matParseOptNum & matNutrRenderSection
assert.strictEqual(ctx.matParseOptNum('', 1), null);
assert.strictEqual(ctx.matParseOptNum('0', 0), 0);
assert.strictEqual(ctx.matParseOptNum('4,2', 1), 4.2);

const matHost = { innerHTML: '' };
fakeElements['matNutrSection'] = matHost;
const m = ctx.resolveOrCreateMaterial({ name: 'Zero Drink', unit: 'ml' });
m.macrosPerYield = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
ctx.matEanOpen(m.id);
assert.ok(!matHost.innerHTML.includes('id="matKcalInput"'), 'Material-Modal startet im Lesemodus');
assert.ok(matHost.innerHTML.includes('0 g') || matHost.innerHTML.includes('>0<'), 'Explizite 0-Werte bleiben sichtbar');

ctx.matNutrStartEdit();
assert.ok(matHost.innerHTML.includes('id="matKcalInput"'), 'Editiermodus zeigt Inputs');
ctx.matNutrMarkManual('kcal100', '55');
ctx.matNutrCancelEdit();
assert.ok(!matHost.innerHTML.includes('id="matKcalInput"'), 'Abbrechen kehrt in Lesemodus zurück');
assert.strictEqual(m.macrosPerYield.kcal, 0, 'Abbrechen ändert Material nicht');

console.log('detail-nutrition-mode: alle Tests ok');
