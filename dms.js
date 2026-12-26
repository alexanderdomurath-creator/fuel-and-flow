// =====================================================================
// DMS-Client-Adapter (BL-07 – Shared: ember & Stash)
// Archiviert Originalbelege (Fotos & PDFs) in Supabase Storage (Bucket 'dms-receipts')
// oder einem konfigurierbaren externen DMS-Endpunkt.
// Im localStorage-State landen ausschließlich kompakte, serialisierbare dmsRef-Metadaten,
// niemals rohe Base64-PDFs oder Bilddaten. Offline-Uploads werden in IndexedDB gepuffert.
// =====================================================================
(function (root) {
  const DMS_BUCKET = 'dms-receipts';
  const DMS_QUEUE_DB = 'fuel_and_flow_dms_queue';
  const DMS_QUEUE_STORE = 'files';

  function dmsEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function dmsConfig() {
    const s = typeof state !== 'undefined' && state && state.settings && state.settings.dms;
    const d = (s && typeof s === 'object' && !Array.isArray(s)) ? s : {};
    return {
      provider: d.provider === 'custom' ? 'custom' : 'supabase',
      bucket: String(d.bucket || (typeof window !== 'undefined' && window.EMBER_STORAGE_BUCKET_NAME) || DMS_BUCKET).trim() || DMS_BUCKET,
      endpoint: String(d.endpoint || '').trim(),
      token: String(d.token || '').trim(),
      autoArchive: d.autoArchive !== false
    };
  }

  function dmsGetBucket() {
    return dmsConfig().bucket || DMS_BUCKET;
  }

  function dmsSetConfig(patch) {
    if (typeof state === 'undefined' || !state) return;
    if (!state.settings || typeof state.settings !== 'object') state.settings = {};
    const cur = dmsConfig();
    state.settings.dms = { ...cur, ...(patch || {}) };
    if (typeof saveState === 'function') saveState();
  }

  function dmsExtForMime(mimeType, fileName) {
    const m = String(mimeType || '').toLowerCase();
    if (m === 'application/pdf') return 'pdf';
    if (m === 'image/png') return 'png';
    if (m === 'image/webp') return 'webp';
    if (m === 'image/heic' || m === 'image/heif') return 'heic';
    if (m === 'image/jpeg' || m === 'image/jpg') return 'jpg';
    const fn = String(fileName || '').toLowerCase();
    const match = fn.match(/\.([a-z0-9]{2,5})$/);
    return match ? match[1] : 'bin';
  }

  function dmsDecodeJwtSub(token) {
    try {
      const parts = String(token || '').split('.');
      if (parts.length < 2) return '';
      const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const pad = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
      const json = typeof atob === 'function'
        ? atob(pad)
        : Buffer.from(pad, 'base64').toString('utf8');
      const payload = JSON.parse(json);
      return payload && payload.sub ? String(payload.sub) : '';
    } catch (e) {
      return '';
    }
  }

  function dmsBuildStoragePath({ uid, docKey, dateStr, mimeType, fileName }) {
    const safeUid = String(uid || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeUid) throw new Error(typeof t === 'function' ? t('dms.noAuthUid') : 'Kein authentifizierter Nutzer für DMS-Pfad.');
    const dt = String(dateStr || '').match(/^(\d{4})-(\d{2})/);
    const now = new Date();
    const yyyy = dt ? dt[1] : String(now.getFullYear());
    const mm = dt ? dt[2] : String(now.getMonth() + 1).padStart(2, '0');
    const safeKey = String(docKey || ('dms_' + Date.now())).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    const ext = dmsExtForMime(mimeType, fileName);
    return `${safeUid}/${yyyy}/${mm}/${safeKey}.${ext}`;
  }

  // Strikt auf kompakte, serialisierbare Metadaten begrenzen (niemals base64/blob/dataUrl speichern)
  function dmsNormalizeRef(ref) {
    if (!ref || typeof ref !== 'object') return null;
    const provider = ref.provider === 'custom' ? 'custom' : 'supabase';
    const path = String(ref.path || ref.storage_path || '').trim();
    const url = ref.url ? String(ref.url).trim() : '';
    const docId = String(ref.docId || ref.document_id || path || url || '').trim();
    if (!docId || (!path && !url)) return null;
    const bucket = provider === 'supabase' ? String(ref.bucket || ref.storage_bucket || dmsGetBucket()) : '';
    const mimeType = String(ref.mimeType || ref.mime_type || 'application/octet-stream');
    const contentHash = String(ref.contentHash || ref.file_hash || '').slice(0, 80);
    const out = {
      docId,
      provider,
      bucket,
      ...(path ? { path } : {}),
      ...(url ? { url } : {}),
      fileName: String(ref.fileName || ref.file_name || (docId + '.' + dmsExtForMime(mimeType, ref.fileName))).slice(0, 180),
      mimeType,
      size: Math.max(0, Math.round(Number(ref.size) || 0)),
      ...(contentHash ? { contentHash } : {}),
      // Deterministische kanonische Storage-Referenzen (abwärtskompatibel zu dmsRef)
      document_id: docId,
      ...(bucket ? { storage_bucket: bucket } : {}),
      ...(path ? { storage_path: path } : {}),
      mime_type: mimeType,
      ...(contentHash ? { file_hash: contentHash } : {}),
      uploadedAt: String(ref.uploadedAt || new Date().toISOString())
    };
    return out;
  }

  async function dmsComputeHash(blob) {
    try {
      if (typeof crypto !== 'undefined' && crypto.subtle && blob && typeof blob.arrayBuffer === 'function') {
        const buf = await blob.arrayBuffer();
        const dig = await crypto.subtle.digest('SHA-256', buf);
        return Array.from(new Uint8Array(dig)).map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) {}
    return '';
  }

  function dmsIsValidRef(ref) {
    return Boolean(dmsNormalizeRef(ref));
  }

  function dmsBase64ToBlob(base64, mimeType) {
    const clean = String(base64 || '').replace(/^data:[^;]+;base64,/, '');
    if (typeof atob === 'function') {
      const bin = atob(clean);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Blob([bytes], { type: mimeType || 'application/octet-stream' });
    }
    const buf = Buffer.from(clean, 'base64');
    return new Blob([buf], { type: mimeType || 'application/octet-stream' });
  }

  function dmsIsOnline() {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  }

  function dmsCanUpload() {
    if (!dmsIsOnline()) return false;
    const cfg = dmsConfig();
    if (cfg.provider === 'custom') return Boolean(cfg.endpoint);
    return typeof flSession === 'function' && Boolean(flSession()) && typeof flCfg === 'function' && Boolean(flCfg().url);
  }

  async function dmsUploadDocument({ base64, mimeType, fileName, size, docKey, dateStr, existingRef = null }) {
    if (!base64) throw new Error(typeof t === 'function' ? t('dms.noDocData') : 'Keine Dokumentdaten zum Hochladen vorhanden.');
    if (!dmsIsOnline()) throw new Error(typeof t === 'function' ? t('dms.offlineUpload') : 'Offline – DMS-Upload nicht möglich.');
    const cfg = dmsConfig();
    const docId = String(docKey || ('dms_' + Date.now() + '_' + Math.floor(Math.random() * 1000)));
    const safeMime = String(mimeType || 'application/octet-stream');
    const safeName = String(fileName || (`beleg.${dmsExtForMime(safeMime)}`));
    const blob = dmsBase64ToBlob(base64, safeMime);
    const byteSize = Math.max(0, Number(size) || blob.size || 0);
    const contentHash = await dmsComputeHash(blob);

    // Idempotenz: Identischer Beleg-Hash + vorhandener Storage-Pfad -> keinen doppelten Upload ausführen
    const normExisting = dmsNormalizeRef(existingRef);
    if (normExisting && contentHash && normExisting.contentHash === contentHash && (normExisting.path || normExisting.url)) {
      return normExisting;
    }

    if (cfg.provider === 'custom') {
      if (!cfg.endpoint) throw new Error(typeof t === 'function' ? t('dms.noExtEndpoint') : 'Kein externer DMS-Endpunkt konfiguriert.');
      const targetUrl = cfg.endpoint.replace(/\/$/, '') + '/' + encodeURIComponent(safeName);
      const headers = { 'Content-Type': safeMime };
      if (cfg.token) headers.Authorization = `Bearer ${cfg.token}`;
      const res = await fetch(targetUrl, { method: 'PUT', headers, body: blob });
      if (!res.ok) throw new Error(`DMS-Upload fehlgeschlagen (HTTP ${res.status})`);
      let remoteUrl = targetUrl;
      let remoteId = docId;
      try {
        const j = await res.json();
        if (j && j.url) remoteUrl = String(j.url);
        if (j && j.docId) remoteId = String(j.docId);
      } catch (e) {}
      return dmsNormalizeRef({
        docId: remoteId,
        provider: 'custom',
        url: remoteUrl,
        fileName: safeName,
        mimeType: safeMime,
        size: byteSize,
        ...(contentHash ? { contentHash } : {}),
        uploadedAt: new Date().toISOString()
      });
    }

    if (typeof flToken !== 'function' || typeof flCfg !== 'function') {
      throw new Error(typeof t === 'function' ? t('dms.noFinAuth') : 'Finance-Link-Auth nicht verfügbar.');
    }
    const token = await flToken();
    const supa = flCfg();
    if (!supa.url || !supa.anonKey) throw new Error('Supabase-Konfiguration fehlt.');
    const uid = dmsDecodeJwtSub(token);
    if (!uid) throw new Error(typeof t === 'function' ? t('dms.noUidInToken') : 'Nutzer-ID im Auth-Token nicht gefunden.');
    const bucket = dmsGetBucket();
    const path = dmsBuildStoragePath({ uid, docKey: docId, dateStr, mimeType: safeMime, fileName: safeName });
    const encodedPath = path.split('/').map(encodeURIComponent).join('/');
    const res = await fetch(`${supa.url}/storage/v1/object/${bucket}/${encodedPath}`, {
      method: 'POST',
      headers: {
        apikey: supa.anonKey,
        Authorization: `Bearer ${token}`,
        'Content-Type': safeMime,
        'x-upsert': 'true'
      },
      body: blob
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const rawErr = (errJson && (errJson.message || errJson.error)) || `DMS-Upload fehlgeschlagen (HTTP ${res.status})`;
      const normErr = typeof emberCaptureNormalizeError === 'function'
        ? emberCaptureNormalizeError({ status: res.status, message: rawErr })
        : rawErr;
      throw new Error(normErr);
    }
    return dmsNormalizeRef({
      docId,
      provider: 'supabase',
      bucket,
      path,
      fileName: safeName,
      mimeType: safeMime,
      size: byteSize,
      ...(contentHash ? { contentHash } : {}),
      uploadedAt: new Date().toISOString()
    });
  }

  async function dmsFetchBlobUrl(dmsRef) {
    const ref = dmsNormalizeRef(dmsRef);
    if (!ref) throw new Error(typeof t === 'function' ? t('dms.invalidRef') : 'Ungültige DMS-Dokumentreferenz.');
    if (!dmsIsOnline()) throw new Error(typeof t === 'function' ? t('dms.offlineFetch') : 'Offline – Originalbeleg kann nicht abgerufen werden.');

    let res;
    if (ref.provider === 'custom' && ref.url) {
      const cfg = dmsConfig();
      const headers = {};
      if (cfg.token) headers.Authorization = `Bearer ${cfg.token}`;
      res = await fetch(ref.url, { headers });
    } else {
      if (typeof flToken !== 'function' || typeof flCfg !== 'function') {
        throw new Error(typeof t === 'function' ? t('dms.loginRequired') : 'Bitte zuerst im Finanz-Export (Stash-Link) anmelden, um DMS-Belege abzurufen.');
      }
      const token = await flToken();
      const supa = flCfg();
      const bucket = ref.bucket || DMS_BUCKET;
      const encodedPath = String(ref.path || '').split('/').map(encodeURIComponent).join('/');
      res = await fetch(`${supa.url}/storage/v1/object/authenticated/${bucket}/${encodedPath}`, {
        headers: { apikey: supa.anonKey, Authorization: `Bearer ${token}` }
      });
    }
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const rawErr = (errJson && (errJson.message || errJson.error)) || `Abruf fehlgeschlagen (HTTP ${res.status})`;
      const normErr = typeof emberCaptureNormalizeError === 'function'
        ? emberCaptureNormalizeError({ status: res.status, message: rawErr })
        : rawErr;
      throw new Error(normErr);
    }
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    return {
      blobUrl,
      mimeType: ref.mimeType || blob.type || 'application/octet-stream',
      fileName: ref.fileName || 'Originalbeleg',
      revoke: () => { try { URL.revokeObjectURL(blobUrl); } catch (e) {} }
    };
  }

  let _dmsPdfJsPromise = null;
  function dmsEnsurePdfJs() {
    if (typeof window !== 'undefined' && window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (_dmsPdfJsPromise) return _dmsPdfJsPromise;
    _dmsPdfJsPromise = new Promise((resolve, reject) => {
      if (typeof document === 'undefined') return reject(new Error(typeof t === 'function' ? t('dms.noDom') : 'Kein DOM verfügbar'));
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
      s.async = true;
      s.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
          resolve(window.pdfjsLib);
        } else {
          _dmsPdfJsPromise = null;
          reject(new Error(typeof t === 'function' ? t('dms.pdfInitFail') : 'PDF.js konnte nicht initialisiert werden'));
        }
      };
      s.onerror = () => { _dmsPdfJsPromise = null; reject(new Error(typeof t === 'function' ? t('dms.pdfLoadFail') : 'PDF.js konnte nicht geladen werden')); };
      document.head.appendChild(s);
    });
    return _dmsPdfJsPromise;
  }

  async function dmsRenderPdfPreview(blobUrl, fileName) {
    const box = document.getElementById('dmsPdfViewer');
    if (!box) return;
    try {
      const pdfjs = await dmsEnsurePdfJs();
      const pdf = await pdfjs.getDocument({ url: blobUrl }).promise;
      if (!document.getElementById('dmsPdfViewer')) return; // Modal inzwischen geschlossen
      box.innerHTML = '';
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.max(260, (box.clientWidth || 320) - 12);
      for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p);
        const vp0 = page.getViewport({ scale: 1 });
        const scale = targetW / vp0.width;
        const vp = page.getViewport({ scale: scale * dpr });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(vp.width);
        canvas.height = Math.round(vp.height);
        canvas.style.width = '100%';
        canvas.style.height = 'auto';
        canvas.className = 'rounded-lg bg-white shadow';
        box.appendChild(canvas);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      }
    } catch (e) {
      if (!document.getElementById('dmsPdfViewer')) return;
      const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || '');
      if (isAndroid) {
        box.innerHTML = `<div class="py-8 px-4 text-center space-y-2">
          <div class="inline-flex px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold">PDF</div>
          <div class="text-xs text-zinc-200 font-medium break-all">${dmsEsc(fileName || 'Originalbeleg.pdf')}</div>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('dms.pdfNoPreview') : 'Inline-Vorschau nicht verfügbar. Tippe unten auf <b>Herunterladen</b>, um das PDF direkt anzuzeigen.'}</p>
        </div>`;
      } else {
        box.innerHTML = `<iframe src="${dmsEsc(blobUrl)}" class="w-full h-[63vh] rounded-lg bg-zinc-950" title="${dmsEsc(fileName)}"></iframe>`;
      }
    }
  }

  let _dmsActiveRevoke = null;
  function dmsClosePreview() {
    if (_dmsActiveRevoke) { _dmsActiveRevoke(); _dmsActiveRevoke = null; }
    if (typeof closeModal === 'function') closeModal();
  }

  async function dmsOpenPreview(dmsRef, title) {
    const ref = dmsNormalizeRef(dmsRef);
    if (!ref) { if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('dms.noLinkedDoc') : 'Kein DMS-Beleg verknüpft.'); return; }
    if (typeof openModal !== 'function') return;
    if (_dmsActiveRevoke) { _dmsActiveRevoke(); _dmsActiveRevoke = null; }
    openModal(`
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <h3 class="text-sm font-semibold text-white truncate">${dmsEsc(title || ref.fileName || 'Originalbeleg')}</h3>
            <p class="text-[11px] text-zinc-400 truncate">${dmsEsc(ref.fileName)} · ${ref.size ? Math.max(1, Math.round(ref.size / 1024)) + ' KB' : ''}</p>
          </div>
          <button type="button" onclick="dmsClosePreview()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
        </div>
        <div class="py-8 text-center text-xs text-zinc-400">${typeof t === 'function' ? t('dms.loadingDoc') : 'Originalbeleg wird aus dem DMS geladen…'}</div>
      </div>
    `);
    try {
      const loaded = await dmsFetchBlobUrl(ref);
      _dmsActiveRevoke = loaded.revoke;
      const isPdf = loaded.mimeType === 'application/pdf' || /\.pdf$/i.test(loaded.fileName);
      const bodyHtml = isPdf
        ? `<div id="dmsPdfViewer" class="max-h-[65vh] overflow-y-auto rounded-xl bg-zinc-950 border border-border p-1.5 space-y-2"><div class="py-8 text-center text-xs text-zinc-400">${typeof t === 'function' ? t('dms.renderingPdf') : 'PDF-Vorschau wird gerendert…'}</div></div>`
        : `<div class="max-h-[65vh] overflow-auto rounded-xl bg-zinc-950 border border-border p-1 flex justify-center"><img src="${dmsEsc(loaded.blobUrl)}" alt="${dmsEsc(loaded.fileName)}" class="max-w-full max-h-[62vh] object-contain rounded-lg" /></div>`;
      openModal(`
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0">
              <h3 class="text-sm font-semibold text-white truncate">${dmsEsc(title || loaded.fileName)}</h3>
              <p class="text-[11px] text-zinc-400 truncate">${dmsEsc(loaded.fileName)} · ${ref.size ? Math.max(1, Math.round(ref.size / 1024)) + ' KB' : ''}</p>
            </div>
            <button type="button" onclick="dmsClosePreview()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
          </div>
          ${bodyHtml}
          <div class="flex gap-2">
            <a href="${dmsEsc(loaded.blobUrl)}" target="_blank" rel="noopener" class="flex-1 text-center py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-sky-300 inline-flex items-center justify-center gap-1">${uiIcon('external', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('dms.openNewTab') : 'In neuem Tab öffnen'}</span></a>
            <a href="${dmsEsc(loaded.blobUrl)}" download="${dmsEsc(loaded.fileName)}" class="flex-1 text-center py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-xs font-semibold text-zinc-950">Herunterladen</a>
          </div>
        </div>
      `);
      if (isPdf) dmsRenderPdfPreview(loaded.blobUrl, loaded.fileName);
    } catch (e) {
      openModal(`
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-white">Originalbeleg</h3>
            <button type="button" onclick="dmsClosePreview()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
          </div>
          <div class="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300">${dmsEsc(e.message || (typeof t === 'function' ? t('dms.loadErr') : 'Beleg konnte nicht geladen werden.'))}</div>
        </div>
      `);
    }
  }

  // ---------- Offline-Queue in IndexedDB ----------
  function dmsOpenQueueDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error(typeof t === 'function' ? t('dms.idbUnavail') : 'IndexedDB nicht verfügbar'));
      const req = indexedDB.open(DMS_QUEUE_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DMS_QUEUE_STORE)) db.createObjectStore(DMS_QUEUE_STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error(typeof t === 'function' ? t('dms.idbErr') : 'IndexedDB Fehler'));
    });
  }

  async function dmsIdbPut(record) {
    const db = await dmsOpenQueueDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DMS_QUEUE_STORE, 'readwrite');
      tx.objectStore(DMS_QUEUE_STORE).put(record);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }

  async function dmsIdbGet(id) {
    const db = await dmsOpenQueueDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DMS_QUEUE_STORE, 'readonly');
      const req = tx.objectStore(DMS_QUEUE_STORE).get(id);
      req.onsuccess = () => { db.close(); resolve(req.result || null); };
      req.onerror = () => { db.close(); reject(req.error); };
    });
  }

  async function dmsIdbDelete(id) {
    const db = await dmsOpenQueueDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DMS_QUEUE_STORE, 'readwrite');
      tx.objectStore(DMS_QUEUE_STORE).delete(id);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }

  function dmsPendingQueue() {
    if (typeof state === 'undefined' || !state) return [];
    if (!state.settings || typeof state.settings !== 'object') state.settings = {};
    if (!Array.isArray(state.settings.dmsPendingQueue)) state.settings.dmsPendingQueue = [];
    return state.settings.dmsPendingQueue;
  }

  function dmsAttachRefToTargets(dmsRef, { purchaseId = '', docIds = [] } = {}) {
    const ref = dmsNormalizeRef(dmsRef);
    if (!ref || typeof state === 'undefined' || !state) return false;
    let changed = false;
    if (purchaseId && Array.isArray(state.purchases)) {
      const p = state.purchases.find(x => x && x.id === purchaseId);
      if (p) { p.dmsRef = ref; changed = true; }
    }
    const idSet = new Set(Array.isArray(docIds) ? docIds.filter(Boolean) : []);
    if (idSet.size && Array.isArray(state.materialDocuments)) {
      state.materialDocuments.forEach(d => {
        if (d && idSet.has(d.docId)) { d.dmsRef = ref; changed = true; }
      });
    }
    if (changed && typeof saveState === 'function') saveState();
    return changed;
  }

  async function dmsEnqueueOffline({ purchaseId = '', docIds = [], docKey, dateStr, base64, mimeType, fileName, size, error = '' }) {
    const id = 'dmsq_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    await dmsIdbPut({ id, base64, mimeType });
    const q = dmsPendingQueue();
    q.push({
      id,
      purchaseId: purchaseId || '',
      docIds: Array.isArray(docIds) ? docIds.filter(Boolean) : [],
      docKey: String(docKey || id),
      dateStr: String(dateStr || ''),
      fileName: String(fileName || 'beleg'),
      mimeType: String(mimeType || 'application/octet-stream'),
      size: Math.max(0, Number(size) || 0),
      createdAt: new Date().toISOString(),
      lastError: String(error || '')
    });
    if (typeof saveState === 'function') saveState();
    return id;
  }

  function dmsIsQueuedForPurchase(purchaseId) {
    return Boolean(purchaseId && dmsPendingQueue().some(q => q && q.purchaseId === purchaseId));
  }

  function dmsIsQueuedForDoc(docId) {
    return Boolean(docId && dmsPendingQueue().some(q => q && Array.isArray(q.docIds) && q.docIds.includes(docId)));
  }

  async function dmsFlushQueue({ silent = false } = {}) {
    const q = dmsPendingQueue();
    if (!q.length) return { ok: 0, fail: 0, remaining: 0 };
    if (!dmsCanUpload()) {
      if (!silent && typeof showToast === 'function') showToast(typeof t === 'function' ? t('dms.notReady') : 'DMS-Upload nicht bereit (offline oder nicht in Stash/Finance-Link angemeldet).');
      return { ok: 0, fail: 0, remaining: q.length };
    }
    let ok = 0;
    let fail = 0;
    let otherDevice = 0;
    const remaining = [];
    for (const entry of [...q]) {
      try {
        const rec = await dmsIdbGet(entry.id);
        if (!rec || !rec.base64) {
          // Binärdaten liegen lokal auf einem anderen Gerät (IndexedDB ist geräte-lokal) -> Eintrag NICHT löschen!
          otherDevice++;
          remaining.push(entry);
          continue;
        }
        const ref = await dmsUploadDocument({
          base64: rec.base64,
          mimeType: entry.mimeType,
          fileName: entry.fileName,
          size: entry.size,
          docKey: entry.docKey,
          dateStr: entry.dateStr
        });
        dmsAttachRefToTargets(ref, { purchaseId: entry.purchaseId, docIds: entry.docIds });
        if (entry.purchaseId && typeof flSyncDmsRef === 'function' && typeof flSession === 'function' && flSession()) {
          const p = (state.purchases || []).find(x => x && x.id === entry.purchaseId);
          if (p && p.finDocId) await flSyncDmsRef(p).catch(() => {});
        }
        await dmsIdbDelete(entry.id).catch(() => {});
        ok++;
      } catch (e) {
        fail++;
        remaining.push({ ...entry, lastError: e && e.message ? e.message : String(e) });
      }
    }
    if (typeof state !== 'undefined' && state && state.settings) {
      state.settings.dmsPendingQueue = remaining;
      if (typeof saveState === 'function') saveState();
    }
    if (!silent && typeof showToast === 'function') {
      if (ok > 0) showToast(typeof t === 'function' ? t('dms.uploadedToast', { ok, fail: fail ? t('dms.failSuffix', { fail }) : '', other: otherDevice ? t('dms.otherSuffix', { other: otherDevice }) : '' }) : `✓ ${ok} vorgemerkte(r) Beleg(e) ins DMS hochgeladen${fail ? ` · ${fail} offen` : ''}${otherDevice ? ` · ${otherDevice} auf anderem Gerät` : ''}`);
      else if (fail > 0) {
        const err = remaining.find(r => r.lastError)?.lastError;
        showToast(`DMS-Upload fehlgeschlagen (${fail} offen)${err ? ': ' + err : ''}`);
      } else if (otherDevice > 0) {
        showToast(typeof t === 'function' ? t('dms.otherDeviceToast', { count: otherDevice }) : `⏳ ${otherDevice} Beleg(e) liegen lokal auf einem anderen Gerät – bitte dort hochladen.`);
      }
    }
    if (ok > 0 && typeof render === 'function') render();
    return { ok, fail, otherDevice, remaining: remaining.length };
  }

  async function dmsArchiveReceipt({ purchaseId = '', docIds = [], docKey, dateStr, receipt }) {
    if (!receipt || !receipt.base64) return { ok: false, queued: false };
    const existingPur = purchaseId && typeof state !== 'undefined' && state && Array.isArray(state.purchases)
      ? state.purchases.find(x => x && x.id === purchaseId)
      : null;
    const meta = {
      purchaseId,
      docIds,
      docKey: docKey || purchaseId || (docIds[0] || ('dms_' + Date.now())),
      dateStr: dateStr || '',
      base64: receipt.base64,
      mimeType: receipt.mimeType || 'image/jpeg',
      fileName: receipt.fileName || (receipt.isPdf ? 'beleg.pdf' : 'beleg.jpg'),
      size: receipt.fileSize || Math.round((receipt.base64.length * 3) / 4),
      existingRef: (existingPur && existingPur.dmsRef) || null
    };
    if (!dmsCanUpload()) {
      try {
        await dmsEnqueueOffline({ ...meta, error: dmsIsOnline() ? (typeof t === 'function' ? t('dms.notLoggedIn') : 'Nicht angemeldet') : 'Offline' });
        if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('dms.queuedToast') : '⏳ Originalbeleg lokal vorgemerkt (DMS-Upload bei Verbindung)');
        return { ok: false, queued: true };
      } catch (e) {
        if (typeof showToast === 'function') showToast(`DMS-Vormerkung fehlgeschlagen: ${e.message || e}`);
        return { ok: false, queued: false };
      }
    }
    try {
      const ref = await dmsUploadDocument(meta);
      dmsAttachRefToTargets(ref, { purchaseId, docIds });
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('dms.archivedToast') : '📄 Originalbeleg im DMS archiviert');
      if (typeof render === 'function') render();
      return { ok: true, queued: false, dmsRef: ref };
    } catch (e) {
      try {
        await dmsEnqueueOffline({ ...meta, error: e && e.message ? e.message : String(e) });
        if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('dms.failedQueuedToast') : '⏳ DMS-Upload fehlgeschlagen – Beleg lokal vorgemerkt');
        return { ok: false, queued: true };
      } catch (qErr) {
        if (typeof showToast === 'function') showToast(`DMS-Upload fehlgeschlagen: ${e.message || e}`);
        return { ok: false, queued: false };
      }
    }
  }

  function dmsPickAndAttach({ purchaseId = '', docIds = [], dateStr = '' } = {}) {
    if (typeof document === 'undefined') return;
    const handleFiles = async (files) => {
      const file = files && files[0];
      if (!file) return;
      try {
        if (typeof invPrepareReceiptFile !== 'function') throw new Error(typeof t === 'function' ? t('dms.prepUnavail') : 'Beleg-Aufbereitung nicht verfügbar.');
        const prepared = await invPrepareReceiptFile(file);
        await dmsArchiveReceipt({
          purchaseId,
          docIds,
          docKey: purchaseId || docIds[0] || ('dms_' + Date.now()),
          dateStr,
          receipt: prepared
        });
        if (purchaseId && typeof flSyncDmsRef === 'function' && typeof flSession === 'function' && flSession()) {
          const p = (state.purchases || []).find(x => x && x.id === purchaseId);
          if (p && p.finDocId) await flSyncDmsRef(p).catch(() => {});
        }
        if (typeof invArchiveRefresh === 'function') invArchiveRefresh();
        if (typeof invDocRefresh === 'function') invDocRefresh();
      } catch (e) {
        const msg = typeof emberCaptureNormalizeError === 'function' ? emberCaptureNormalizeError(e) : (e.message || e);
        if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('dms.attachErr', { msg }) : `Beleg konnte nicht angehängt werden: ${msg}`);
      }
    };
    if (typeof emberCaptureOpenSheet === 'function') {
      emberCaptureOpenSheet({
        title: typeof t === 'function' ? t('dms.attachTitle') : 'Originalbeleg anhängen',
        subtitle: typeof t === 'function' ? t('dms.attachSub') : 'Kamera, Galerie oder PDF-Dokument wählen',
        allowPdf: true,
        multiple: false,
        lockKey: `dms_attach_${purchaseId || (docIds && docIds[0]) || 'new'}`,
        onFiles: handleFiles
      });
      return;
    }
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*,application/pdf,.pdf';
    inp.onchange = async () => {
      await handleFiles(inp.files ? Array.from(inp.files) : []);
    };
    inp.click();
  }

  const api = {
    DMS_BUCKET,
    dmsGetBucket,
    dmsConfig,
    dmsSetConfig,
    dmsExtForMime,
    dmsDecodeJwtSub,
    dmsBuildStoragePath,
    dmsNormalizeRef,
    dmsIsValidRef,
    dmsBase64ToBlob,
    dmsCanUpload,
    dmsUploadDocument,
    dmsFetchBlobUrl,
    dmsOpenPreview,
    dmsClosePreview,
    dmsPendingQueue,
    dmsAttachRefToTargets,
    dmsEnqueueOffline,
    dmsIsQueuedForPurchase,
    dmsIsQueuedForDoc,
    dmsFlushQueue,
    dmsArchiveReceipt,
    dmsPickAndAttach
  };

  if (typeof window !== 'undefined') {
    Object.assign(window, api);
    window.addEventListener('online', () => {
      if (dmsCanUpload() && dmsPendingQueue().length) dmsFlushQueue({ silent: true }).catch(() => {});
    });
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
