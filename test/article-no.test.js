// Ausführen: node test/article-no.test.js
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext(['materials.js', 'materials-sync.js']);

// 1. Sequenz startet rein numerisch ab 10001 (ohne Präfix)
const m1 = ctx.resolveOrCreateMaterial({ name: 'Haferflocken', unit: 'g' });
const m2 = ctx.resolveOrCreateMaterial({ name: 'Milch', unit: 'ml' });
assert.strictEqual(m1.articleNo, 10001);
assert.strictEqual(m2.articleNo, 10002);
assert.strictEqual(ctx.matFormatArticleNo(m1), '10001');
assert.strictEqual(ctx.matFormatArticleNo(null), '–');
assert.strictEqual(ctx.matFormatArticleNo({}), '–');

// 2. Backfill für Alt-Objekte & Kollisionsauflösung
ctx.state.materials.push({
  id: ctx.matUuid('material:legacy'),
  key: 'legacy',
  name: 'Legacy Artikel',
  materialType: 'RAW',
  baseUnit: 'g',
  yieldQuantity: 100,
  createdAt: '2025-01-01T00:00:00.000Z'
});
ctx.matEnsureArticleNos(ctx.state);
const legacy = ctx.state.materials.find(x => x.key === 'legacy');
assert.strictEqual(legacy.articleNo, 10003);

// Kollision erzwingen: 10001 doppelt -> jüngeres bekommt neue freie Nummer
legacy.articleNo = 10001;
ctx.matEnsureArticleNos(ctx.state);
const nos = ctx.state.materials.map(x => x.articleNo);
assert.strictEqual(new Set(nos).size, nos.length, 'Alle articleNo müssen eindeutig sein');

// 3. Barcode-Duplikatprüfung (hart) & leere Barcodes erlaubt
ctx.matAddEan(m1.id, '4008400401621');
const owner = ctx.matFindBarcodeOwner('4008400401621', m2.id);
assert.ok(owner && owner.id === m1.id);
assert.strictEqual(ctx.matFindBarcodeOwner('4008400401621', m1.id), null, 'Eigener Artikel darf eigenen Barcode behalten');
assert.strictEqual(ctx.matFindBarcodeOwner('', m2.id), null, 'Leerer Barcode ist erlaubt');
assert.strictEqual(ctx.matFindBarcodeOwner(null, m2.id), null, 'Null Barcode ist erlaubt');
const clashRes = ctx.matAddEan(m2.id, '4008400401621');
assert.strictEqual(clashRes.ok, false);
assert.ok(clashRes.reason.includes(String(m1.articleNo)), 'Fehlermeldung enthält articleNo des Besitzers');

// 4. Artikelnamen-Duplikatprüfung (case-insensitive & getrimmt)
const dups = ctx.matFindNameDuplicates('  haferflocken  ', m2.id);
assert.strictEqual(dups.length, 1);
assert.strictEqual(dups[0].id, m1.id);
assert.strictEqual(ctx.matFindNameDuplicates('Haferflocken', m1.id).length, 0);

// 5. Umbenennen hält id, articleNo, Alias & verknüpften Lagerartikel konsistent
ctx.state.inventory['haferflocken'] = { foodId: 'haferflocken', name: 'Haferflocken', unit: 'g', currentGrams: 500 };
m1.invKey = 'haferflocken';
const oldNo = m1.articleNo;
const oldId = m1.id;
const err = ctx.matRename(m1, 'Haferflocken Bio', { allowDuplicate: false });
assert.strictEqual(err, null);
assert.strictEqual(m1.id, oldId);
assert.strictEqual(m1.articleNo, oldNo);
assert.strictEqual(m1.name, 'Haferflocken Bio');
assert.strictEqual(ctx.state.inventory['haferflocken'].name, 'Haferflocken Bio');
assert.ok(m1.aliases.includes('haferflocken'));
assert.ok(m1.updatedAt);

// 6. updated_at Formatierung
assert.strictEqual(ctx.matFormatUpdatedAt(null), '–');
assert.strictEqual(ctx.matFormatUpdatedAt('invalid-date'), '–');
assert.ok(/\d{2}\.\d{2}\.\d{4}/.test(ctx.matFormatUpdatedAt('2026-12-28T12:30:00.000Z')));

// 7. Numerische Sortierung (inkl. Alt-Objekt ohne articleNo am Ende) & exakter Suchtreffer zuerst
const a = { m: { name: 'Alpha', articleNo: 10010 }, it: null };
const b = { m: { name: 'Beta', articleNo: 10002 }, it: null };
const c = { m: { name: 'Gamma', articleNo: null }, it: null };
ctx.matDirSetSort('article_asc');
const asc = [a, b, c].sort((x, y) => ctx.matDirCompareRows(x, y, ''));
assert.deepStrictEqual(asc.map(x => x.m.name), ['Beta', 'Alpha', 'Gamma']);
ctx.matDirSetSort('article_desc');
const desc = [a, b, c].sort((x, y) => ctx.matDirCompareRows(x, y, ''));
assert.deepStrictEqual(desc.map(x => x.m.name), ['Alpha', 'Beta', 'Gamma']);
// Exakter Treffer auf 10010 muss trotz article_asc zuerst stehen
ctx.matDirSetSort('article_asc');
const exact = [b, a, c].sort((x, y) => ctx.matDirCompareRows(x, y, '10010'));
assert.strictEqual(exact[0].m.name, 'Alpha');

// 8. Relationaler Spiegel überträgt article_no & updated_at
const rows = ctx.matMirrorBuildRows();
const mirrorM1 = rows.materials.find(r => r.id === m1.id);
assert.ok(mirrorM1);
assert.strictEqual(mirrorM1.article_no, m1.articleNo);
assert.strictEqual(mirrorM1.updated_at, m1.updatedAt);

console.log('article-no: alle Tests ok');