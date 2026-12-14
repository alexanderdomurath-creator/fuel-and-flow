const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createEmberContext } = require('./env');

function loadLookupSandbox(initialState = {}, extraGlobals = {}) {
  const ctx = createEmberContext(['materials.js', 'inventory.js'], initialState);
  const appCode = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const startMarker = '// ---------- ZENTRALER ZUTATEN-LOOKUP & ARTIKELSTAMM-ÜBERNAHME ----------';
  const endMarker = '// ---------- HELPERS ----------';
  const sIdx = appCode.indexOf(startMarker);
  const eIdx = appCode.indexOf(endMarker, sIdx);
  assert.ok(sIdx !== -1 && eIdx !== -1, 'Lookup-Block in app.js nicht gefunden');

  ctx.suggestDefaultGrams = (name) => (/öl|oil/i.test(name) ? 5 : 100);
  ctx.escapeHtmlAttr = (s) => String(s || '');
  ctx.AbortController = globalThis.AbortController;
  Object.assign(ctx, extraGlobals);

  vm.runInContext(appCode.slice(sIdx, eIdx), ctx, { filename: 'app-lookup-slice.js' });
  return ctx;
}

test('Lokaler Artikelstamm hat Vorrang vor Extern und KI-Schätzung', async () => {
  const ctx = loadLookupSandbox({
    materials: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        key: 'haehnchenbrust-filet',
        invKey: 'haehnchenbrust-filet',
        name: 'Hähnchenbrustfilet',
        materialType: 'RAW',
        baseUnit: 'g',
        yieldQuantity: 100,
        macrosPerYield: { kcal: 110, protein: 23, carbs: 0, fat: 1.5 },
        aliases: ['haehnchenbrust']
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        key: 'spuelmittel',
        name: 'Spülmittel',
        materialType: 'RAW',
        baseUnit: 'ml',
        yieldQuantity: 100,
        nonFood: true,
        macrosPerYield: { kcal: 0, protein: 0, carbs: 0, fat: 0 }
      }
    ],
    inventory: {
      'haehnchenbrust-filet': {
        foodId: 'haehnchenbrust-filet',
        name: 'Hähnchenbrustfilet',
        unit: 'g',
        currentGrams: 400,
        defaultServingSize: 150,
        nutr: { kcal100: 110, p100: 23, c100: 0, f100: 1.5 }
      }
    }
  });

  const local = ctx.collectLocalCatalogCandidates('200g Hähnchenbrust');
  assert.equal(local.length, 1);
  assert.equal(local[0].name, 'Hähnchenbrustfilet');
  assert.equal(local[0].sourceType, 'local');

  const catalogCtx = await ctx.buildAiIngredientCatalogContext('200g Hähnchenbrust', { skipExternal: true });
  assert.match(catalogCtx.promptBlock, /\[LOKAL \| id=11111111-1111-4111-8111-111111111111/);

  // KI schätzt abweichende Werte → deterministische Nachauflösung erzwingt lokale Stammwerte
  const resolved = ctx.resolveAiIngredientAgainstCatalog({
    name: '200g Hähnchenbrust',
    grams: 200,
    kcal: 350,
    p: 40,
    c: 2,
    f: 10
  }, catalogCtx, 'portion');

  assert.equal(resolved.sourceType, 'local');
  assert.equal(resolved.name, 'Hähnchenbrustfilet');
  assert.equal(resolved.kcal, 220);
  assert.equal(resolved.p, 46);
  assert.equal(resolved.adoptedToCatalog, true);
});

test('Externer Katalog greift nur ohne starken lokalen Treffer und fällt offline sauber zurück', async () => {
  let extCalls = 0;
  const ctxOnline = loadLookupSandbox({
    materials: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        key: 'haferflocken',
        name: 'Haferflocken',
        materialType: 'RAW',
        baseUnit: 'g',
        yieldQuantity: 100,
        macrosPerYield: { kcal: 370, protein: 13.5, carbs: 58.7, fat: 7 }
      }
    ]
  }, {
    navigator: { onLine: true },
    searchFoodsLive: async (term) => {
      extCalls++;
      if (/edamame/i.test(term)) {
        return [{
          name: 'Edamame geschält',
          source: 'Open Food Facts',
          kcal100: 122,
          p100: 11.9,
          c100: 8.9,
          f100: 5.2
        }];
      }
      return [];
    }
  });

  // 1. Starker lokaler Treffer → kein externer Call nötig
  await ctxOnline.buildAiIngredientCatalogContext('80g Haferflocken');
  assert.equal(extCalls, 0);

  // 2. Kein lokaler Treffer → externer Katalog liefert Kandidat
  const extCtx = await ctxOnline.buildAiIngredientCatalogContext('100g Edamame');
  assert.equal(extCalls, 1);
  assert.equal(extCtx.externalCandidates.length, 1);
  assert.match(extCtx.promptBlock, /\[EXTERN \| Quelle=Open Food Facts \| Edamame geschält/);

  const extResolved = ctxOnline.resolveAiIngredientAgainstCatalog({
    name: 'Edamame geschält',
    grams: 150,
    kcal100: 999,
    p100: 1,
    c100: 1,
    f100: 1
  }, extCtx, 'per100');
  assert.equal(extResolved.sourceType, 'external');
  assert.equal(extResolved.kcal100, 122);

  // 3. Offline → sauberer Fallback ohne Fehler
  const ctxOffline = loadLookupSandbox({}, {
    navigator: { onLine: false },
    searchFoodsLive: async () => { throw new Error('Should not be called offline'); }
  });
  const offCtx = await ctxOffline.buildAiIngredientCatalogContext('100g Quinoa');
  assert.equal(offCtx.externalCandidates.length, 0);
});

test('Strukturierte Übernahme KI-geschätzter Zutaten in Artikelstamm inkl. Dubletten- & Validierungsschutz', () => {
  const ctx = loadLookupSandbox();

  // Ungültiger Eintrag ohne Nährwerte
  const bad = ctx.adoptIngredientToCatalog({ name: '   ', grams: 100, kcal: 0, p: 0, c: 0, f: 0 });
  assert.equal(bad.ok, false);

  // Gültige KI-Zutat mit Mengenzusatz im Namen → Trennung Stamm-Name vs. Portionsgröße
  const aiItem = ctx.resolveAiIngredientAgainstCatalog({
    name: '2 Stk. Dinkelbrötchen (120g)',
    grams: 120,
    kcal: 300,
    p: 10.8,
    c: 57.6,
    f: 2.4
  }, null, 'portion');

  assert.equal(aiItem.sourceType, 'ai');
  assert.equal(aiItem.kcal100, 250);

  const res1 = ctx.adoptIngredientToCatalog(aiItem);
  assert.equal(res1.ok, true);
  assert.equal(res1.alreadyExists, false);
  assert.equal(res1.draft.name, 'Dinkelbrötchen');
  assert.equal(res1.draft.defaultServingSize, 120);
  assert.equal(ctx.state.materials.length, 1);
  assert.equal(ctx.state.materials[0].name, 'Dinkelbrötchen');
  assert.equal(ctx.state.materials[0].macrosPerYield.kcal, 250);
  assert.ok(ctx.state.inventory[res1.invKey]);
  assert.equal(ctx.state.inventory[res1.invKey].currentGrams, 0);
  assert.equal(aiItem.sourceType, 'local');
  assert.equal(aiItem.adoptedToCatalog, true);

  // Zweite Übernahme desselben Artikels (auch leicht anders geschrieben) erzeugt kein Duplikat
  const dupItem = {
    name: 'Dinkelbrötchen',
    grams: 60,
    kcal100: 250,
    p100: 9,
    c100: 48,
    f100: 2,
    sourceType: 'ai'
  };
  const res2 = ctx.adoptIngredientToCatalog(dupItem);
  assert.equal(res2.ok, true);
  assert.equal(res2.alreadyExists, true);
  assert.equal(ctx.state.materials.length, 1);
});

test('Mehrteilige Phrasen ("Apfel mit Erdnussmus") und Umlaut-/Plural-Stämme treffen lokale Bestandsartikel', async () => {
  const ctx = loadLookupSandbox({
    materials: [
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        key: 'bio-aepfel',
        invKey: 'bio-aepfel',
        name: 'Bio-Äpfel',
        materialType: 'RAW',
        baseUnit: 'g',
        yieldQuantity: 100,
        macrosPerYield: { kcal: 54, protein: 0.3, carbs: 12.1, fat: 0.2 }
      },
      {
        id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        key: 'koro-erdnussmus',
        invKey: 'koro-erdnussmus',
        name: 'KoRo Erdnussmus',
        materialType: 'RAW',
        baseUnit: 'g',
        yieldQuantity: 100,
        macrosPerYield: { kcal: 615, protein: 26, carbs: 10, fat: 50 }
      }
    ],
    inventory: {
      'bio-aepfel': {
        foodId: 'bio-aepfel',
        name: 'Bio-Äpfel',
        unit: 'g',
        currentGrams: 600,
        nutr: { kcal100: 54, p100: 0.3, c100: 12.1, f100: 0.2 }
      },
      'koro-erdnussmus': {
        foodId: 'koro-erdnussmus',
        name: 'KoRo Erdnussmus',
        unit: 'g',
        currentGrams: 350,
        nutr: { kcal100: 615, p100: 26, c100: 10, f100: 50 }
      }
    }
  });

  const terms = Array.from(ctx.extractIngredientSearchTerms('Apfel mit Erdnussmus', 4));
  assert.deepEqual(terms, ['Apfel', 'Erdnussmus']);

  const catalogCtx = await ctx.buildAiIngredientCatalogContext('Apfel mit Erdnussmus', { skipExternal: true });
  assert.equal(catalogCtx.localCandidates.length, 2);

  const r1 = ctx.resolveAiIngredientAgainstCatalog({ name: 'Apfel', grams: 150, kcal: 78, p: 0.4, c: 14.4, f: 0.2 }, catalogCtx, 'portion');
  const r2 = ctx.resolveAiIngredientAgainstCatalog({ name: 'Erdnussmus', grams: 30, kcal: 188, p: 8.5, c: 3.6, f: 16 }, catalogCtx, 'portion');

  assert.equal(r1.sourceType, 'local');
  assert.equal(r1.name, 'Bio-Äpfel');
  assert.equal(r1.kcal, 81);

  assert.equal(r2.sourceType, 'local');
  assert.equal(r2.name, 'KoRo Erdnussmus');
  assert.equal(r2.kcal, 185);
});
