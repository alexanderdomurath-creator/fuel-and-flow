// =====================================================================
// Unified Media & Document Capture Helper (ember)
// Einheitliche Erfassung über Kamera, Galerie und Dokumenten-/Datei-Upload
// mit Validierung (MIME/Größe), SHA-256-Hash/Upload-Lock gegen Doppelauslösung,
// deterministischen Storage-Metadaten und konsistenten Dark-Theme-UI-Bausteinen.
// =====================================================================
(function (root) {
  'use strict';

  const DEFAULT_BUCKET = (typeof window !== 'undefined' && window.EMBER_STORAGE_BUCKET_NAME)
    ? String(window.EMBER_STORAGE_BUCKET_NAME)
    : ((typeof DMS_BUCKET === 'string' && DMS_BUCKET) ? DMS_BUCKET : 'dms-receipts');

  const EMBER_CAPTURE_ACCEPT = {
    camera: 'image/*',
    gallery: 'image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif',
    docImage: 'image/jpeg,image/png,image/webp,image/heic,image/heif,image/gif,image/bmp,image/tiff,.jpg,.jpeg,.png,.webp,.heic,.heif,.gif,.bmp,.tiff',
    docWithPdf: 'image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif,application/pdf,.pdf',
    pdf: 'application/pdf,.pdf'
  };

  const DEFAULT_MAX_IMAGE_BYTES = 25 * 1024 * 1024; // 25 MB
  const DEFAULT_MAX_PDF_BYTES = 12 * 1024 * 1024;   // 12 MB
  const DEDUP_WINDOW_MS = 2500;

  const _activeLocks = new Set();
  const _recentHashes = new Map();
  const _registry = new Map();
  let _seq = 0;

  function _esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function _toast(msg) {
    if (typeof showToast === 'function') showToast(msg);
  }

  function _isOnline() {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  }

  function _isMobileUa() {
    if (typeof navigator === 'undefined') return false;
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  }

  function _icon(name, cls) {
    if (typeof uiIcon === 'function') return uiIcon(name, cls || 'w-4 h-4');
    const c = cls || 'w-4 h-4';
    if (name === 'camera') {
      return `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z"/><circle cx="12" cy="13" r="3"/></svg>`;
    }
    if (name === 'image') {
      return `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`;
    }
    return `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/></svg>`;
  }

  function emberCaptureGetBucket() {
    try {
      if (typeof state !== 'undefined' && state && state.settings && state.settings.dms && state.settings.dms.bucket) {
        return String(state.settings.dms.bucket).trim() || DEFAULT_BUCKET;
      }
      if (typeof window !== 'undefined' && window.EMBER_STORAGE_BUCKET_NAME) {
        return String(window.EMBER_STORAGE_BUCKET_NAME).trim() || DEFAULT_BUCKET;
      }
      if (typeof DMS_BUCKET === 'string' && DMS_BUCKET) return DMS_BUCKET;
    } catch (e) {}
    return DEFAULT_BUCKET;
  }

  function emberCaptureInferMime(file) {
    if (!file) return '';
    const raw = String(file.type || '').trim().toLowerCase();
    if (raw) return raw;
    const name = String(file.name || '').trim().toLowerCase();
    if (/\.pdf$/.test(name)) return 'application/pdf';
    if (/\.(jpg|jpeg)$/.test(name)) return 'image/jpeg';
    if (/\.png$/.test(name)) return 'image/png';
    if (/\.webp$/.test(name)) return 'image/webp';
    if (/\.heic$/.test(name)) return 'image/heic';
    if (/\.heif$/.test(name)) return 'image/heif';
    if (/\.gif$/.test(name)) return 'image/gif';
    if (/\.bmp$/.test(name)) return 'image/bmp';
    if (/\.(tif|tiff)$/.test(name)) return 'image/tiff';
    return '';
  }

  function emberCaptureFormatBytes(bytes) {
    const b = Math.max(0, Number(bytes) || 0);
    if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(1).replace('.', ',') + ' MB';
    return Math.max(1, Math.round(b / 1024)) + ' KB';
  }

  function emberCaptureValidateFile(file, opts) {
    const o = opts || {};
    const allowPdf = o.allowPdf !== false;
    const maxImageBytes = Number(o.maxImageBytes) > 0 ? Number(o.maxImageBytes) : DEFAULT_MAX_IMAGE_BYTES;
    const maxPdfBytes = Number(o.maxPdfBytes) > 0 ? Number(o.maxPdfBytes) : DEFAULT_MAX_PDF_BYTES;

    if (!file) {
      return { ok: false, error: typeof t === 'function' ? t('mc2.noFile') : 'Keine Datei ausgewählt.' };
    }
    const size = Math.max(0, Number(file.size) || 0);
    if (size === 0) {
      return { ok: false, error: typeof t === 'function' ? t('mc2.emptyFile') : 'Die ausgewählte Datei ist leer (0 Byte).' };
    }

    const mimeType = emberCaptureInferMime(file);
    const name = String(file.name || (mimeType === 'application/pdf' ? 'dokument.pdf' : 'foto.jpg'));
    const isPdf = mimeType === 'application/pdf' || /\.pdf$/i.test(name);
    const isImage = mimeType.startsWith('image/') || /\.(jpg|jpeg|png|webp|heic|heif|gif|bmp|tiff|tif)$/i.test(name);

    if (isPdf && !allowPdf) {
      return { ok: false, isPdf: true, mimeType, fileName: name, size, error: typeof t === 'function' ? t('mc2.onlyImages') : 'Hier werden nur Bilddateien unterstützt (JPG, PNG, WebP, HEIC) – keine PDFs.' };
    }
    if (!isPdf && !isImage) {
      return {
        ok: false,
        isPdf: false,
        mimeType,
        fileName: name,
        size,
        error: allowPdf
          ? (typeof t === 'function' ? t('mc2.badFmtPdf') : 'Nicht unterstütztes Dateiformat. Bitte Bild (JPG, PNG, WebP, HEIC) oder PDF wählen.')
          : (typeof t === 'function' ? t('mc2.badFmtImg') : 'Nicht unterstütztes Dateiformat. Bitte ein Bild (JPG, PNG, WebP, HEIC) wählen.')
      };
    }

    const limit = isPdf ? maxPdfBytes : maxImageBytes;
    if (size > limit) {
      return {
        ok: false,
        isPdf,
        mimeType: mimeType || (isPdf ? 'application/pdf' : 'image/jpeg'),
        fileName: name,
        size,
        error: typeof t === 'function' ? t('mc2.tooLarge', { kind: isPdf ? 'PDF' : 'Bild', size: emberCaptureFormatBytes(size), limit: emberCaptureFormatBytes(limit) }) : `${isPdf ? 'PDF' : 'Bild'} ist zu groß (${emberCaptureFormatBytes(size)}). Maximal ${emberCaptureFormatBytes(limit)} erlaubt.`
      };
    }

    return {
      ok: true,
      isPdf,
      mimeType: mimeType || (isPdf ? 'application/pdf' : 'image/jpeg'),
      fileName: name,
      size,
      error: ''
    };
  }

  async function emberCaptureComputeHash(fileOrBlob) {
    if (!fileOrBlob) return '';
    try {
      if (typeof crypto !== 'undefined' && crypto.subtle && typeof fileOrBlob.arrayBuffer === 'function') {
        const buf = await fileOrBlob.arrayBuffer();
        const dig = await crypto.subtle.digest('SHA-256', buf);
        return Array.from(new Uint8Array(dig)).map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) {}
    // Fallback für Kontexte ohne SubtleCrypto (z. B. unsicherer lokaler HTTP-Testserver)
    try {
      const tag = `${fileOrBlob.name || ''}|${fileOrBlob.size || 0}|${fileOrBlob.lastModified || 0}|${fileOrBlob.type || ''}`;
      let h = 2166136261;
      for (let i = 0; i < tag.length; i++) {
        h ^= tag.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return 'fb_' + (h >>> 0).toString(16).padStart(8, '0');
    } catch (e) {
      return '';
    }
  }

  function emberCaptureAcquireLock(lockKey) {
    const key = String(lockKey || 'default');
    if (_activeLocks.has(key)) return false;
    _activeLocks.add(key);
    return true;
  }

  function emberCaptureReleaseLock(lockKey) {
    _activeLocks.delete(String(lockKey || 'default'));
  }

  function emberCaptureCheckAndMarkRecentHash(scopeKey, hash) {
    if (!hash) return false;
    const now = Date.now();
    // Veraltete Einträge aufräumen
    for (const [k, ts] of _recentHashes.entries()) {
      if (now - ts > DEDUP_WINDOW_MS) _recentHashes.delete(k);
    }
    const composite = `${String(scopeKey || 'default')}::${hash}`;
    const lastTs = _recentHashes.get(composite);
    if (lastTs && (now - lastTs) < DEDUP_WINDOW_MS) return true;
    _recentHashes.set(composite, now);
    return false;
  }

  function emberCaptureClearRecentHash(scopeKey) {
    const prefix = `${String(scopeKey || 'default')}::`;
    for (const k of Array.from(_recentHashes.keys())) {
      if (k.startsWith(prefix)) _recentHashes.delete(k);
    }
  }

  function emberCaptureNormalizeError(err) {
    if (!_isOnline()) {
      return typeof t === 'function' ? t('mc2.offlinePaused') : 'Offline – Upload pausiert. Datei kann lokal vorgemerkt bzw. später erneut hochgeladen werden.';
    }
    const raw = String((err && (err.message || err.error || err)) || '').trim();
    const lower = raw.toLowerCase();
    const status = Number((err && err.status) || 0) || (raw.match(/\b(401|403|404|413|500|502|503)\b/) ? Number(RegExp.$1) : 0);
    if (status === 401 || lower.includes('jwt expired') || lower.includes('invalid jwt') || lower.includes('unauthorized')) {
      return typeof t === 'function' ? t('mc2.err401') : 'Sitzung abgelaufen (HTTP 401). Bitte im Finanz-Export (Stash-Link) erneut anmelden.';
    }
    if (status === 403 || lower.includes('row-level security') || lower.includes('forbidden') || lower.includes('access denied')) {
      return typeof t === 'function' ? t('mc2.err403') : 'Zugriff verweigert (HTTP 403). Bitte Storage-Policy / Berechtigung im privaten Bucket prüfen.';
    }
    if (status === 413 || lower.includes('payload too large') || lower.includes('exceeded the maximum allowed size')) {
      return typeof t === 'function' ? t('mc2.err413') : 'Datei überschreitet das Server-Limit (HTTP 413). Bitte kleinere Datei wählen.';
    }
    if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed')) {
      return typeof t === 'function' ? t('mc2.errNet') : 'Netzwerkfehler beim Hochladen – bitte Verbindung prüfen und erneut versuchen.';
    }
    return raw || (typeof t === 'function' ? t('mc2.errUnknown') : 'Unbekannter Fehler beim Verarbeiten der Datei.');
  }

  function emberCaptureBuildMeta(params) {
    const p = params || {};
    const bucket = String(p.storage_bucket || p.bucket || emberCaptureGetBucket());
    const path = String(p.storage_path || p.path || '');
    const mime = String(p.mime_type || p.mimeType || 'application/octet-stream');
    const hash = String(p.file_hash || p.contentHash || '');
    const docId = String(p.document_id || p.docId || '');
    return {
      storage_bucket: bucket,
      storage_path: path,
      mime_type: mime,
      file_hash: hash,
      document_id: docId,
      file_name: String(p.file_name || p.fileName || '').slice(0, 180),
      size: Math.max(0, Math.round(Number(p.size) || 0)),
      captured_at: String(p.captured_at || new Date().toISOString())
    };
  }

  function emberCapturePreviewHtml(params) {
    const p = params || {};
    const url = String(p.dataUrl || p.url || p.blobUrl || '');
    const mime = String(p.mimeType || p.mime || '').toLowerCase();
    const name = String(p.fileName || p.name || (mime === 'application/pdf' ? 'Dokument.pdf' : 'Foto'));
    const isPdf = mime === 'application/pdf' || /\.pdf$/i.test(name);
    const sizeText = p.size ? emberCaptureFormatBytes(p.size) : '';
    if (isPdf) {
      return `<div class="flex items-center justify-between gap-2 rounded-xl bg-zinc-900/90 border border-border px-3 py-2.5 min-w-0">
        <div class="flex items-center gap-2 min-w-0">
          <span class="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/35 text-[10px] font-bold shrink-0">PDF</span>
          <span class="text-xs text-zinc-200 truncate">${_esc(name)}</span>
          ${sizeText ? `<span class="text-[10px] text-zinc-500 shrink-0">${_esc(sizeText)}</span>` : ''}
        </div>
        ${url ? `<a href="${_esc(url)}" target="_blank" rel="noopener" class="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-cyan-300 shrink-0">${typeof t === 'function' ? t('mc2.open') : 'Öffnen'}</a>` : ''}
      </div>`;
    }
    if (!url) return '';
    return `<div class="rounded-xl bg-zinc-950 border border-border p-1.5 flex items-center justify-center overflow-hidden">
      <img src="${_esc(url)}" alt="${_esc(name)}" class="max-h-44 max-w-full rounded-lg object-contain" />
    </div>`;
  }

  // ---------- Live-Kamera-Modal (Desktop/Fallback mit getUserMedia) ----------
  let _camStream = null;
  let _camFacing = 'environment';
  let _camCallback = null;
  let _camFallbackFn = null;

  function _stopCamStream() {
    if (_camStream) {
      try { _camStream.getTracks().forEach(t => t.stop()); } catch (e) {}
      _camStream = null;
    }
  }

  function emberCaptureCloseCamera() {
    _stopCamStream();
    _camCallback = null;
    _camFallbackFn = null;
    const el = document.getElementById('emberCaptureCamOverlay');
    if (el) el.remove();
  }

  async function _startCamStream() {
    const video = document.getElementById('emberCaptureCamVideo');
    const status = document.getElementById('emberCaptureCamStatus');
    if (!video) return false;
    _stopCamStream();
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: _camFacing }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      });
      _camStream = stream;
      video.srcObject = stream;
      await video.play().catch(() => {});
      if (status) status.textContent = typeof t === 'function' ? t('mc2.camReady') : 'Bereit zum Auslösen';
      return true;
    } catch (e) {
      if (status) status.textContent = typeof t === 'function' ? t('mc2.camUnavailable') : 'Kamera nicht verfügbar – nutze den Datei-Fallback.';
      return false;
    }
  }

  function emberCaptureSnapCamera() {
    const video = document.getElementById('emberCaptureCamVideo');
    if (!video || !_camStream || !video.videoWidth) {
      _toast(typeof t === 'function' ? t('mc2.camNotReady') : 'Kamera noch nicht bereit.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(blob => {
      if (!blob) { _toast(typeof t === 'function' ? t('mc2.photoFailed') : 'Foto konnte nicht erstellt werden.'); return; }
      const file = new File([blob], `kamera_${Date.now()}.jpg`, { type: 'image/jpeg', lastModified: Date.now() });
      const cb = _camCallback;
      emberCaptureCloseCamera();
      if (typeof cb === 'function') cb([file]);
    }, 'image/jpeg', 0.9);
  }

  async function emberCaptureFlipCamera() {
    _camFacing = _camFacing === 'environment' ? 'user' : 'environment';
    await _startCamStream();
  }

  function emberCaptureFallbackCamera() {
    const fb = _camFallbackFn;
    emberCaptureCloseCamera();
    if (typeof fb === 'function') fb();
  }

  async function emberCaptureOpenLiveCamera(onFiles, onFallback) {
    if (typeof document === 'undefined' || !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      if (typeof onFallback === 'function') onFallback();
      return;
    }
    emberCaptureCloseCamera();
    _camCallback = onFiles;
    _camFallbackFn = onFallback;
    const overlay = document.createElement('div');
    overlay.id = 'emberCaptureCamOverlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Kamera-Aufnahme');
    overlay.className = 'fixed inset-0 z-[80] bg-black/90 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4';
    overlay.innerHTML = `
      <div class="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-card border border-border p-4 space-y-3 shadow-2xl">
        <div class="flex items-center justify-between gap-2">
          <div class="text-sm font-semibold text-white inline-flex items-center gap-2">${_icon('camera', 'w-4 h-4 text-cyan-400')}<span>Kamera-Aufnahme</span></div>
          <button type="button" onclick="emberCaptureCloseCamera()" aria-label="${typeof t === 'function' ? t('mc2.camCloseAria') : 'Kamera schließen'}" class="min-w-[44px] min-h-[44px] rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 flex items-center justify-center">✕</button>
        </div>
        <div class="relative rounded-2xl overflow-hidden bg-black border border-border aspect-[4/3] flex items-center justify-center">
          <video id="emberCaptureCamVideo" autoplay muted playsinline class="w-full h-full object-cover"></video>
          <div id="emberCaptureCamStatus" class="absolute bottom-2 left-1/2 -translate-x-1/2 max-w-[90%] truncate text-[11px] text-zinc-100 bg-black/65 px-3 py-1 rounded-full">${typeof t === 'function' ? t('mc2.camStarting') : 'Kamera wird gestartet…'}</div>
        </div>
        <div class="grid grid-cols-3 gap-2">
          <button type="button" onclick="emberCaptureFlipCamera()" class="min-h-[44px] rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 px-2">↻ Drehen</button>
          <button type="button" onclick="emberCaptureSnapCamera()" class="min-h-[44px] rounded-xl bg-cyan-400 hover:bg-cyan-300 text-zinc-950 text-xs font-bold px-2">${typeof t === 'function' ? t('mc2.snap') : '● Auslösen'}</button>
          <button type="button" onclick="emberCaptureFallbackCamera()" class="min-h-[44px] rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-300 px-2">System-Dialog</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const ok = await _startCamStream();
    if (!ok) {
      // Automatischer Fallback auf natives Input mit capture="environment"
      emberCaptureFallbackCamera();
    }
  }

  // ---------- Datei-Verarbeitung mit Validierung, Hash & Upload-Lock ----------
  async function _dispatchFiles(input, rawFiles, opts) {
    const o = opts || {};
    const files = Array.isArray(rawFiles) ? rawFiles : Array.from(rawFiles || []);
    if (!files.length) return;

    const lockKey = o.lockKey || o.id || 'capture';
    if (!emberCaptureAcquireLock(lockKey)) {
      _toast(typeof t === 'function' ? t('mc2.waitPrev') : 'Bitte kurz warten – vorherige Datei wird noch verarbeitet.');
      return;
    }

    try {
      const validFiles = [];
      const errors = [];
      for (const file of files) {
        const v = emberCaptureValidateFile(file, {
          allowPdf: o.allowPdf !== false,
          maxImageBytes: o.maxImageBytes,
          maxPdfBytes: o.maxPdfBytes
        });
        if (!v.ok) {
          errors.push(v.error);
          continue;
        }
        const hash = await emberCaptureComputeHash(file);
        if (hash && emberCaptureCheckAndMarkRecentHash(lockKey, hash)) {
          errors.push(typeof t === 'function' ? t('mc2.dupIgnored', { name: v.fileName }) : `„${v.fileName}“ wurde gerade eben bereits übergeben (Duplikat ignoriert).`);
          continue;
        }
        try { file._emberFileHash = hash; } catch (e) {}
        validFiles.push(file);
      }

      if (errors.length) {
        _toast(errors[0]);
      }
      if (!validFiles.length) return;

      // Synthetisches Event erzeugen, das mit bestehenden onchange(event)- und onchange(input)-Handlern kompatibel ist
      const fakeInput = {
        files: validFiles,
        value: '',
        id: input ? input.id : '',
        getAttribute: (k) => (input && typeof input.getAttribute === 'function') ? input.getAttribute(k) : null
      };
      const fakeEvent = { target: fakeInput, currentTarget: fakeInput, preventDefault() {}, stopPropagation() {} };

      if (typeof o.onFiles === 'function') {
        await o.onFiles(validFiles, fakeEvent);
      } else if (typeof o.handler === 'function') {
        if (o.passInput) await o.handler(fakeInput);
        else await o.handler(fakeEvent);
      }
    } catch (e) {
      _toast(emberCaptureNormalizeError(e));
    } finally {
      if (input) { try { input.value = ''; } catch (e) {} }
      emberCaptureReleaseLock(lockKey);
    }
  }

  function _createHiddenInput({ accept, capture, multiple, onSelected }) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.className = 'hidden';
    if (accept) inp.accept = accept;
    if (capture) inp.setAttribute('capture', capture);
    if (multiple) inp.multiple = true;
    inp.style.display = 'none';
    inp.onchange = () => {
      const files = inp.files ? Array.from(inp.files) : [];
      onSelected(inp, files);
      setTimeout(() => { try { inp.remove(); } catch (e) {} }, 1000);
    };
    document.body.appendChild(inp);
    return inp;
  }

  function emberCaptureTriggerRegistered(regId, source) {
    const cfg = _registry.get(regId);
    if (!cfg) return;
    emberCapturePickSource(source, cfg);
  }

  function emberCapturePickSource(source, opts) {
    if (typeof document === 'undefined') return;
    const o = opts || {};
    const allowPdf = o.allowPdf !== false;
    const multiple = Boolean(o.multiple);

    const openNativeCamera = () => {
      const inp = _createHiddenInput({
        accept: EMBER_CAPTURE_ACCEPT.camera,
        capture: 'environment',
        multiple: false,
        onSelected: (el, files) => _dispatchFiles(el, files, o)
      });
      inp.click();
    };

    if (source === 'camera') {
      // Auf Mobile: direkt System-Kamera (capture="environment"), da zuverlässiger in PWA.
      // Auf Desktop: Live-Webcam-Modal mit automatischem Fallback auf System-Dateidialog.
      if (!_isMobileUa() && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
        emberCaptureOpenLiveCamera(
          (files) => _dispatchFiles(null, files, o),
          openNativeCamera
        );
      } else {
        openNativeCamera();
      }
      return;
    }

    if (source === 'gallery') {
      const inp = _createHiddenInput({
        accept: EMBER_CAPTURE_ACCEPT.gallery,
        capture: '',
        multiple,
        onSelected: (el, files) => _dispatchFiles(el, files, o)
      });
      inp.click();
      return;
    }

    // source === 'doc' (Dokumenten-/Datei-Upload ohne capture-Attribut)
    const inp = _createHiddenInput({
      accept: allowPdf ? EMBER_CAPTURE_ACCEPT.docWithPdf : EMBER_CAPTURE_ACCEPT.docImage,
      capture: '',
      multiple,
      onSelected: (el, files) => _dispatchFiles(el, files, o)
    });
    inp.click();
  }

  // Inline-Handler sicher registrieren (keine unsicheren String-evals nötig)
  function _registerConfig(opts) {
    const o = opts || {};
    const key = String(o.key || o.id || (`cap_${++_seq}`));
    _registry.set(key, {
      ...o,
      lockKey: o.lockKey || key
    });
    return key;
  }

  function emberCaptureRenderBar(opts) {
    const o = opts || {};
    const key = _registerConfig(o);
    const allowPdf = o.allowPdf !== false;
    const compact = Boolean(o.compact);
    const disabled = Boolean(o.disabled);
    const cls = o.className ? String(o.className) : '';
    const ariaLabel = String(o.ariaLabel || (allowPdf ? (typeof t === 'function' ? t('mc2.srcAriaPdf') : 'Quelle für Bild oder Dokument wählen') : (typeof t === 'function' ? t('mc2.srcAriaImg') : 'Quelle für Bild wählen')));

    const btnBase = compact
      ? 'min-h-[44px] flex-1 min-w-0 inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-semibold text-zinc-200 transition cursor-pointer'
      : 'min-h-[44px] flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-dashed border-zinc-600 text-xs font-semibold text-zinc-100 transition cursor-pointer';

    const docLabel = allowPdf ? 'PDF / Datei' : 'Datei';
    const camLabel = compact ? 'Kamera' : (o.cameraLabel || 'Kamera');
    const galLabel = compact ? 'Galerie' : (o.galleryLabel || 'Galerie');
    const disAttr = disabled ? 'disabled aria-disabled="true"' : '';
    const disCls = disabled ? ' opacity-50 pointer-events-none' : '';
    const safeKey = _esc(key);

    return `<div role="group" aria-label="${_esc(ariaLabel)}" class="grid grid-cols-3 gap-1.5 min-w-0 ${cls}${disCls}">
      <button type="button" ${disAttr} onclick="emberCaptureTriggerRegistered('${safeKey}', 'camera')" aria-label="${typeof t === 'function' ? t('mc2.ariaCamera') : 'Mit Kamera aufnehmen'}" class="${btnBase}">
        ${_icon('camera', 'w-4 h-4 text-cyan-400 shrink-0')}<span class="truncate">${_esc(camLabel)}</span>
      </button>
      <button type="button" ${disAttr} onclick="emberCaptureTriggerRegistered('${safeKey}', 'gallery')" aria-label="${typeof t === 'function' ? t('mc2.ariaGallery') : 'Aus Galerie auswählen'}" class="${btnBase}">
        ${_icon('image', 'w-4 h-4 text-zinc-300 shrink-0')}<span class="truncate">${_esc(galLabel)}</span>
      </button>
      <button type="button" ${disAttr} onclick="emberCaptureTriggerRegistered('${safeKey}', 'doc')" aria-label="${allowPdf ? (typeof t === 'function' ? t('mc2.ariaDocPdf') : 'PDF oder Bilddatei hochladen') : (typeof t === 'function' ? t('mc2.ariaDocImg') : 'Bilddatei hochladen')}" class="${btnBase}">
        ${_icon('file', 'w-4 h-4 text-sky-300 shrink-0')}<span class="truncate">${_esc(docLabel)}</span>
      </button>
    </div>`;
  }

  // ---------- Modales Auswahl-Sheet (für Buttons ohne Inline-Leiste, z. B. dmsPickAndAttach) ----------
  let _sheetOpts = null;
  function emberCaptureCloseSheet() {
    _sheetOpts = null;
    const el = document.getElementById('emberCaptureSheetOverlay');
    if (el) el.remove();
  }

  function emberCaptureSheetPick(source) {
    const o = _sheetOpts;
    emberCaptureCloseSheet();
    if (o) emberCapturePickSource(source, o);
  }

  function emberCaptureOpenSheet(opts) {
    if (typeof document === 'undefined') return;
    emberCaptureCloseSheet();
    const o = opts || {};
    _sheetOpts = o;
    const allowPdf = o.allowPdf !== false;
    const title = String(o.title || (allowPdf ? (typeof t === 'function' ? t('mc2.titlePdf') : 'Beleg erfassen') : (typeof t === 'function' ? t('mc2.titleImg') : 'Bild auswählen')));
    const subtitle = String(o.subtitle || (allowPdf ? (typeof t === 'function' ? t('mc2.subPdf') : 'Kamera, Galerie oder PDF-/Dokumenten-Upload') : (typeof t === 'function' ? t('mc2.subImg') : 'Kamera, Galerie oder Bilddatei wählen')));

    const overlay = document.createElement('div');
    overlay.id = 'emberCaptureSheetOverlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', title);
    overlay.className = 'fixed inset-0 z-[75] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4';
    overlay.onclick = (e) => { if (e.target === overlay) emberCaptureCloseSheet(); };
    overlay.innerHTML = `
      <div class="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-card border-t sm:border border-border p-4 space-y-3 shadow-2xl" style="padding-bottom: calc(1rem + env(safe-area-inset-bottom, 0px));">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <h3 class="text-sm font-semibold text-white">${_esc(title)}</h3>
            <p class="text-[11px] text-zinc-400 mt-0.5">${_esc(subtitle)}</p>
          </div>
          <button type="button" onclick="emberCaptureCloseSheet()" aria-label="${typeof t === 'function' ? t('mc2.closeAria') : 'Schließen'}" class="min-w-[44px] min-h-[44px] rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 flex items-center justify-center">✕</button>
        </div>
        <div class="space-y-2">
          <button type="button" onclick="emberCaptureSheetPick('camera')" class="w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border flex items-center gap-3 text-left transition">
            <span class="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 flex items-center justify-center shrink-0">${_icon('camera', 'w-4 h-4')}</span>
            <span class="min-w-0">
              <span class="block text-xs font-semibold text-white">Kamera</span>
              <span class="block text-[10.5px] text-zinc-400">Direkt aufnehmen (Foto/Scan)</span>
            </span>
          </button>
          <button type="button" onclick="emberCaptureSheetPick('gallery')" class="w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border flex items-center gap-3 text-left transition">
            <span class="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 flex items-center justify-center shrink-0">${_icon('image', 'w-4 h-4')}</span>
            <span class="min-w-0">
              <span class="block text-xs font-semibold text-white">Galerie</span>
              <span class="block text-[10.5px] text-zinc-400">${typeof t === 'function' ? t('mc2.gallerySub') : 'Vorhandenes Foto aus der Mediathek'}</span>
            </span>
          </button>
          <button type="button" onclick="emberCaptureSheetPick('doc')" class="w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border flex items-center gap-3 text-left transition">
            <span class="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/35 text-sky-300 flex items-center justify-center shrink-0">${_icon('file', 'w-4 h-4')}</span>
            <span class="min-w-0">
              <span class="block text-xs font-semibold text-white">${allowPdf ? (typeof t === 'function' ? t('mc2.uploadPdf') : 'Dokumenten-Upload (PDF / Scan)') : (typeof t === 'function' ? t('mc2.uploadImg') : 'Datei auswählen')}</span>
              <span class="block text-[10.5px] text-zinc-400">${allowPdf ? (typeof t === 'function' ? t('mc2.uploadSubPdf') : 'PDF, JPG, PNG, WebP oder HEIC') : (typeof t === 'function' ? t('mc2.uploadSubImg') : 'JPG, PNG, WebP oder HEIC')}</span>
            </span>
          </button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
  }

  const api = {
    EMBER_CAPTURE_ACCEPT,
    emberCaptureGetBucket,
    emberCaptureInferMime,
    emberCaptureFormatBytes,
    emberCaptureValidateFile,
    emberCaptureComputeHash,
    emberCaptureAcquireLock,
    emberCaptureReleaseLock,
    emberCaptureCheckAndMarkRecentHash,
    emberCaptureClearRecentHash,
    emberCaptureNormalizeError,
    emberCaptureBuildMeta,
    emberCapturePreviewHtml,
    emberCaptureRenderBar,
    emberCaptureTriggerRegistered,
    emberCapturePickSource,
    emberCaptureOpenSheet,
    emberCaptureCloseSheet,
    emberCaptureSheetPick,
    emberCaptureOpenLiveCamera,
    emberCaptureCloseCamera,
    emberCaptureSnapCamera,
    emberCaptureFlipCamera,
    emberCaptureFallbackCamera
  };

  if (typeof window !== 'undefined') {
    Object.assign(window, api);
    window.EmberCapture = api;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
