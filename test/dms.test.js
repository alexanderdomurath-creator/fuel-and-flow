// Node-Test für BL-07: DMS-Referenz-Serialisierung, Storage-Pfad, Transfer nach Stash & Offline-Fallback
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dms = require('../dms.js');

// 1. Referenz-Serialisierung & localStorage-Schutz (keine Binärdaten / Base64)
{
  const raw = {
    docId: 'pur_123',
    provider: 'supabase',
    bucket: 'dms-receipts',
    path: 'user-abc/2026/12/pur_123.pdf',
    fileName: 'rewe-bon.pdf',
    mimeType: 'application/pdf',
    size: 48210,
    uploadedAt: '2026-12-13T10:00:00.000Z',
    base64: 'JVBERi0xLjQK...',
    dataUrl: 'data:application/pdf;base64,JVBERi0xLjQK...',
    previewUrl: 'blob:http://localhost/123',
    blob: { size: 48210 }
  };
  const norm = dms.dmsNormalizeRef(raw);
  assert.strictEqual(norm.docId, 'pur_123');
  assert.strictEqual(norm.provider, 'supabase');
  assert.strictEqual(norm.bucket, 'dms-receipts');
  assert.strictEqual(norm.path, 'user-abc/2026/12/pur_123.pdf');
  assert.strictEqual(norm.fileName, 'rewe-bon.pdf');
  assert.strictEqual(norm.mimeType, 'application/pdf');
  assert.strictEqual(norm.size, 48210);
  assert.strictEqual('base64' in norm, false, 'base64 darf nicht in dmsRef landen');
  assert.strictEqual('dataUrl' in norm, false, 'dataUrl darf nicht in dmsRef landen');
  assert.strictEqual('previewUrl' in norm, false, 'previewUrl darf nicht in dmsRef landen');
  assert.strictEqual('blob' in norm, false, 'blob darf nicht in dmsRef landen');
  assert.strictEqual(dms.dmsIsValidRef(norm), true);

  // Ungültige Referenzen ablehnen
  assert.strictEqual(dms.dmsNormalizeRef(null), null);
  assert.strictEqual(dms.dmsNormalizeRef({ docId: 'x' }), null);
}

// 2. RLS-Pfadkonvention (<uid>/<yyyy>/<mm>/<docKey>.<ext>) & JWT-Sub
{
  const payload = Buffer.from(JSON.stringify({ sub: '11111111-2222-3333-4444-555555555555' })).toString('base64url');
  const fakeJwt = `eyJhbGciOiJIUzI1NiJ9.${payload}.sig`;
  const sub = dms.dmsDecodeJwtSub(fakeJwt);
  assert.strictEqual(sub, '11111111-2222-3333-4444-555555555555');

  const pPdf = dms.dmsBuildStoragePath({
    uid: sub,
    docKey: 'pur_42',
    dateStr: '2026-12-13',
    mimeType: 'application/pdf',
    fileName: 'rechnung.pdf'
  });
  assert.strictEqual(pPdf, '11111111-2222-3333-4444-555555555555/2026/12/pur_42.pdf');

  const pJpg = dms.dmsBuildStoragePath({
    uid: sub,
    docKey: 'pur_43',
    dateStr: '2026-05-02',
    mimeType: 'image/jpeg',
    fileName: 'bon.jpg'
  });
  assert.strictEqual(pJpg, '11111111-2222-3333-4444-555555555555/2026/05/pur_43.jpg');

  assert.throws(() => dms.dmsBuildStoragePath({ uid: '', docKey: 'x', dateStr: '2026-12-13', mimeType: 'image/jpeg' }));
}

// 3. Transfer-Weitergabe ember -> Stash (flBuildDmsPatch in finance-link.js)
{
  const flCode = fs.readFileSync(path.join(__dirname, '..', 'finance-link.js'), 'utf8');
  const sandbox = {
    console,
    state: { settings: {} },
    dmsNormalizeRef: dms.dmsNormalizeRef,
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} }
  };
  vm.createContext(sandbox);
  vm.runInContext(flCode, sandbox);

  const patch = sandbox.flBuildDmsPatch({
    id: 'pur_99',
    dmsRef: {
      docId: 'pur_99',
      provider: 'supabase',
      bucket: 'dms-receipts',
      path: 'uid-1/2026/12/pur_99.pdf',
      fileName: 'kassenbon.pdf',
      mimeType: 'application/pdf',
      size: 12000,
      base64: 'SHOULD_BE_STRIPPED'
    }
  });
  assert.ok(patch && patch.dms_ref, 'flBuildDmsPatch muss dms_ref liefern');
  assert.strictEqual(patch.dms_ref.path, 'uid-1/2026/12/pur_99.pdf');
  assert.strictEqual('base64' in patch.dms_ref, false);
  assert.strictEqual(sandbox.flBuildDmsPatch({ id: 'pur_100' }), null);
}

// 4. Offline-Fallback: speichert Metadaten in dmsPendingQueue & Binärdaten in IndexedDB (nie im State)
async function runOfflineTest() {
  const idbStored = new Map();
  const fakeReq = (exec) => {
    const req = { result: null, error: null, onupgradeneeded: null, onsuccess: null, onerror: null };
    setImmediate(() => exec(req));
    return req;
  };
  const fakeDb = {
    objectStoreNames: { contains: () => true },
    close: () => {},
    transaction: () => {
      const tx = {
        oncomplete: null,
        onerror: null,
        objectStore: () => ({
          put: (rec) => { idbStored.set(rec.id, rec); setImmediate(() => tx.oncomplete && tx.oncomplete()); },
          get: (id) => fakeReq(r => { r.result = idbStored.get(id) || null; r.onsuccess && r.onsuccess(); }),
          delete: (id) => { idbStored.delete(id); setImmediate(() => tx.oncomplete && tx.oncomplete()); }
        })
      };
      return tx;
    }
  };

  const sandbox = {
    console,
    Buffer,
    Blob,
    navigator: { onLine: false },
    state: { settings: {}, purchases: [{ id: 'pur_off_1', date: '2026-12-13' }], materialDocuments: [] },
    saveState: () => {},
    showToast: () => {},
    indexedDB: {
      open: () => fakeReq(r => { r.result = fakeDb; r.onsuccess && r.onsuccess(); })
    }
  };
  sandbox.window = sandbox;
  const dmsCode = fs.readFileSync(path.join(__dirname, '..', 'dms.js'), 'utf8');
  vm.createContext(sandbox);
  vm.runInContext(dmsCode, sandbox);

  const res = await sandbox.dmsArchiveReceipt({
    purchaseId: 'pur_off_1',
    docIds: ['MB-20261213-0001'],
    docKey: 'pur_off_1',
    dateStr: '2026-12-13',
    receipt: { base64: 'AQID', mimeType: 'application/pdf', fileName: 'offline.pdf', fileSize: 3 }
  });

  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.queued, true);
  assert.strictEqual(sandbox.state.settings.dmsPendingQueue.length, 1);
  assert.strictEqual(sandbox.state.settings.dmsPendingQueue[0].purchaseId, 'pur_off_1');
  assert.strictEqual('base64' in sandbox.state.settings.dmsPendingQueue[0], false, 'Keine Binärdaten im localStorage-State');
  assert.strictEqual(idbStored.size, 1, 'Binärdaten müssen in IndexedDB gepuffert werden');
  console.log('ember dms: alle Tests ok');
}

runOfflineTest().catch(err => {
  console.error(err);
  process.exit(1);
});
