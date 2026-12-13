// Ausführen: node test/bonscan-pdf.test.js
const assert = require('assert');
const { createEmberContext } = require('./env');

const ctx = createEmberContext(['inventory.js', 'belege.js']);
ctx.btoa = globalThis.btoa;

let lastModalHtml = '';
let lastToast = '';

ctx.eval(`
  state.settings.inventoryEnabled = true;
  state.logs = {};
  state.inventory = {};
  state.receiptAliases = {};
  function getTodayStr() { return '2026-12-13'; }
  function ensureDayLog(d) {
    if (!state.logs[d]) state.logs[d] = { entries: [] };
    return state.logs[d];
  }
  function openModal(html) { globalThis.__lastModalHtml = String(html || ''); }
  function closeModal() {}
  function showToast(msg) { globalThis.__lastToast = String(msg || ''); }
  function render() {}
  function invDocGoto() {}
  function uiIcon() { return ''; }
  function saEnabled() { return false; }
  document.getElementById = () => null;
  function escapeHtmlAttr(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
`);

async function run() {
  // 1. Dateityp- & Größenvalidierung
  assert.strictEqual(ctx.invIsPdfFile({ type: 'application/pdf', name: 'ebon.pdf' }), true);
  assert.strictEqual(ctx.invIsPdfFile({ type: 'application/octet-stream', name: 'REWE_eBon.PDF' }), true);
  assert.strictEqual(ctx.invIsPdfFile({ type: 'image/jpeg', name: 'foto.jpg' }), false);

  assert.throws(
    () => ctx.invValidateReceiptFile({ type: 'text/plain', name: 'notiz.txt', size: 120 }),
    /Nicht unterstütztes Dateiformat/
  );
  assert.throws(
    () => ctx.invValidateReceiptFile({ type: 'application/pdf', name: 'leer.pdf', size: 0 }),
    /leer/
  );
  assert.throws(
    () => ctx.invValidateReceiptFile({ type: 'application/pdf', name: 'riesig.pdf', size: 13 * 1024 * 1024 }),
    /zu groß \(max\. 12 MB\)/
  );

  // 2. PDF-Aufbereitung ohne Canvas / createImageBitmap
  const samplePdfBytes = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n', 'utf8');
  const pdfFile = {
    name: 'lieferando-rechnung.pdf',
    type: 'application/pdf',
    size: samplePdfBytes.length,
    async arrayBuffer() {
      return samplePdfBytes.buffer.slice(samplePdfBytes.byteOffset, samplePdfBytes.byteOffset + samplePdfBytes.byteLength);
    }
  };

  ctx.eval(`
    let __compressCalled = false;
    const __origCompress = invCompressReceipt;
    invCompressReceipt = async function() { __compressCalled = true; throw new Error('Canvas darf bei PDF nicht aufgerufen werden'); };
  `);

  const prepared = await ctx.invPrepareReceiptFile(pdfFile);
  assert.strictEqual(ctx.eval('__compressCalled'), false, 'invCompressReceipt darf für PDFs nicht aufgerufen werden');
  assert.strictEqual(prepared.mimeType, 'application/pdf');
  assert.strictEqual(prepared.isPdf, true);
  assert.strictEqual(prepared.fileName, 'lieferando-rechnung.pdf');
  assert.strictEqual(prepared.base64, samplePdfBytes.toString('base64'));

  // 3. Review-Vorschau ohne <img> bei PDF
  const previewHtml = ctx.invReceiptPreviewHtml({
    ...prepared,
    previewUrl: 'blob:https://example.local/pdf-123'
  });
  assert(previewHtml.includes('PDF'), 'PDF-Badge muss gerendert werden');
  assert(previewHtml.includes('lieferando-rechnung.pdf'), 'Dateiname muss angezeigt werden');
  assert(previewHtml.includes('Öffnen'), 'Öffnen-Link muss bei Blob-URL gerendert werden');
  assert(!/<img\b/i.test(previewHtml), 'PDF-Vorschau darf kein <img>-Tag enthalten');

  // 4. Vollständiges Review-Modal + Speichern für PDF-Bon (inkl. Liefergebühr als NON_FOOD)
  ctx.eval(`
    invLastReceiptImg = {
      mimeType: 'application/pdf',
      isPdf: true,
      fileName: 'lieferando-rechnung.pdf',
      fileSize: 2048,
      base64: '${samplePdfBytes.toString('base64')}',
      previewUrl: 'blob:https://example.local/pdf-123'
    };
    invBuildDraft({
      store: 'Lieferando / Burger House',
      date: '2026-12-13',
      totalAmount: 16.40,
      items: [
        {
          rawName: 'Classic Cheeseburger Menü',
          normalizedName: 'Cheeseburger Menü',
          consumptionType: 'DIRECT_FOOD',
          quantity: 1,
          unit: 'g',
          packSizeGrams: 420,
          totalPrice: 13.90,
          category: 'Sonstiges',
          nutritionEstimate: { estimatedGrams: 420, kcal: 890, protein: 42, carbs: 74, fat: 46, confidence: 'medium' }
        },
        {
          rawName: 'Liefergebühr',
          normalizedName: 'Liefergebühr',
          consumptionType: 'NON_FOOD',
          quantity: 1,
          unit: 'g',
          packSizeGrams: 0,
          totalPrice: 2.50,
          category: 'Sonstiges'
        }
      ]
    });
    invRenderReview();
  `);

  lastModalHtml = ctx.eval('globalThis.__lastModalHtml');
  assert(lastModalHtml.includes('lieferando-rechnung.pdf'), 'Review-Modal muss PDF-Badge anzeigen');
  assert(!/<img\b/i.test(lastModalHtml), 'Review-Modal darf bei PDF kein <img> enthalten');

  ctx.invSaveDraft(true);
  const purchases = ctx.eval('state.purchases');
  assert.strictEqual(purchases.length, 1);
  assert.strictEqual(purchases[0].store, 'Lieferando / Burger House');
  assert.strictEqual(purchases[0].totalAmount, 16.4);
  assert.strictEqual(ctx.eval('invLastReceiptImg'), null, 'Temporäre Beleg-Daten müssen nach Speichern geleert werden');

  // 5. Offline-Prüfung greift auch für PDF-Uploads
  ctx.eval(`
    globalThis.navigator = { onLine: false };
    let __statusHtml = '';
    document.getElementById = (id) => id === 'invScanStatus'
      ? { set innerHTML(v) { __statusHtml = v; }, get innerHTML() { return __statusHtml; } }
      : null;
  `);
  await ctx.invProcessReceiptFile(pdfFile);
  assert(ctx.eval('__statusHtml').includes('Keine Internetverbindung'), 'Offline-Hinweis muss erscheinen');

  // 6. Accept-Attribut im Scan-Modal & KI-Direkt-Scan enthält PDF
  const acceptAttr = ctx.eval('INV_RECEIPT_ACCEPT');
  assert(acceptAttr.includes('application/pdf'));
  assert(acceptAttr.includes('.pdf'));

  console.log('bonscan-pdf: alle Tests ok');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
