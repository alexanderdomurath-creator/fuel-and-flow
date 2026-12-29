// =====================================================================
// Sport-Addon Phase 3: Diagnostik-Archiv (sport_records) & Finanz-Export
// Wird nach sport-assets.js geladen. Nur aktiv, wenn state.settings.modules.sportReceipts === true.
//
//   state.sportRecords : [{ id, date, type, title, provider, amount, notes, receiptId,
//                           photos: [{ id, name, mime, dataUrl }], createdAt, updatedAt }]
//     Anhänge liegen in `photos` → werden wie Rezeptfotos lokal in IndexedDB ausgelagert (app.js: collectPhotoLists).
//   Finanz-Export: receipt_headers + receipt_splits (JSON/CSV-Download oder Push in die Supabase-Tabellen).
// =====================================================================

const SF_TYPES = {
  LACTATE: 'Laktattest',
  VO2MAX: 'VO₂max',
  PHYSIO: 'Physio',
  CHECKUP: 'Check-up',
  OTHER: 'Sonstiges'
};
function sfTypeLabel(k) {
  const keys = { LACTATE: 'fe.typeLactate', VO2MAX: 'fe.typeVo2max', PHYSIO: 'fe.typePhysio', CHECKUP: 'fe.typeCheckup', OTHER: 'fe.typeOther' };
  const key = keys[k] || 'fe.typeOther';
  return typeof t === 'function' ? t(key) : (SF_TYPES[k] || SF_TYPES.OTHER);
}
const SF_MAX_PDF_BYTES = 1500000;
const SF_BODY_WINDOW_DAYS = 21;

let sfView = { mode: 'list', id: null };
let sfDraftFiles = []; // Anhänge des gerade bearbeiteten Belegs (noch nicht gespeichert)

function sfEnsure() {
  if (!Array.isArray(state.sportRecords)) state.sportRecords = [];
}

function sfDayDiff(a, b) {
  return Math.round((Date.parse(a + 'T12:00:00') - Date.parse(b + 'T12:00:00')) / 86400000);
}

// Nächster FitDays-/Körperdatenpunkt zum Beleg-Datum (Zeitstrahl-Verknüpfung)
function sfBodyAt(dateStr) {
  let best = null;
  (state.weightHistory || []).forEach(w => {
    if (!w || !w.date || !(Number(w.weight) > 0)) return;
    const d = Math.abs(sfDayDiff(w.date, dateStr));
    if (d <= SF_BODY_WINDOW_DAYS && (!best || d < best.d)) best = { d, w };
  });
  return best;
}

function sfBodyLine(dateStr) {
  const b = sfBodyAt(dateStr);
  if (!b) return '';
  const w = b.w;
  const diff = sfDayDiff(w.date, dateStr);
  const when = diff === 0
    ? (typeof t === 'function' ? t('fe.sameDay') : 'am selben Tag')
    : (typeof t === 'function' ? t(diff < 0 ? 'fe.daysBefore' : 'fe.daysAfter', { n: Math.abs(diff) }) : (Math.abs(diff) + ' T ' + (diff < 0 ? 'davor' : 'danach')));
  const parts = [`${Number(w.weight).toFixed(1)} kg`];
  if (Number(w.bodyFat) > 0) parts.push(`${Number(w.bodyFat).toFixed(1)} % KFA`);
  if (Number(w.muscle) > 0) parts.push(typeof t === 'function' ? t('fe.muscle', { v: Number(w.muscle).toFixed(1) }) : `${Number(w.muscle).toFixed(1)} kg Muskel`);
  return `${parts.join(' · ')} <span class="text-zinc-600">(${w.source === 'fitdays' ? 'FitDays' : (typeof t === 'function' ? t('fe.measurement') : 'Messung')}, ${when})</span>`;
}

function sfRecordsFor(purId) {
  return (state.sportRecords || []).filter(r => r.receiptId === purId);
}

function sfGuessType(name) {
  const s = String(name || '').toLowerCase();
  if (/laktat|lactat/.test(s)) return 'LACTATE';
  if (/vo2|vo₂|spiro|leistungsdiag/.test(s)) return 'VO2MAX';
  if (/physio|massage|therapie|osteo/.test(s)) return 'PHYSIO';
  if (/check|vorsorge|arzt|blut|sportmed/.test(s)) return 'CHECKUP';
  return 'OTHER';
}

// Bon-Positionen mit Tag MEDICAL_DIAGNOSTIC → Beleg im Archiv (Anhang kann nachgereicht werden)
function sfCreateRecordsFromReceipt(items, purId, date) {
  sfEnsure();
  let n = 0;
  items.forEach(it => {
    if (it.accountTag !== 'MEDICAL_DIAGNOSTIC') return;
    const now = new Date().toISOString();
    state.sportRecords.push({
      id: 'rec_' + Date.now() + '_' + Math.floor(Math.random() * 100000), date, type: sfGuessType(it.name), title: it.name,
      provider: '', amount: Math.max(0, Number(it.totalPrice) || 0), notes: '', receiptId: purId, photos: [], createdAt: now, updatedAt: now
    });
    n++;
  });
  return n;
}

// Bon gelöscht: Belege ohne Anhang entfernen, übrige vom Bon lösen
function sfOnPurchaseDeleted(purId) {
  if (!Array.isArray(state.sportRecords)) return;
  state.sportRecords = state.sportRecords.filter(r => {
    if (r.receiptId !== purId) return true;
    if ((r.photos || []).length || r.notes) { r.receiptId = ''; r.updatedAt = new Date().toISOString(); return true; }
    if (typeof markDeletedId === 'function') markDeletedId(r.id);
    return false;
  });
}

// ---------- Anhänge ----------
function sfReadAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(fr.error || new Error(typeof t === 'function' ? t('fe.fileUnreadable') : 'Datei nicht lesbar'));
    fr.readAsDataURL(file);
  });
}

async function sfHandleFiles(ev) {
  const files = [...((ev && ev.target && ev.target.files) || [])];
  if (ev && ev.target) ev.target.value = '';
  for (const file of files) {
    try {
      let dataUrl, mime;
      if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        if (file.size > SF_MAX_PDF_BYTES) { showToast(typeof t === 'function' ? t('fe.pdfTooLarge', { name: file.name, kb: Math.round(SF_MAX_PDF_BYTES / 1000) }) : `PDF „${file.name}“ ist zu groß (max. ${Math.round(SF_MAX_PDF_BYTES / 1000)} KB) – bitte als Foto ablegen.`); continue; }
        dataUrl = await sfReadAsDataUrl(file);
        mime = 'application/pdf';
      } else {
        const img = await invCompressReceipt(file); // verkleinert & komprimiert (JPEG)
        mime = img.mimeType;
        dataUrl = `data:${img.mimeType};base64,${img.base64}`;
      }
      sfDraftFiles.push({ id: 'ph_' + Date.now() + '_' + Math.floor(Math.random() * 100000), name: file.name, mime, dataUrl });
    } catch (e) {
      showToast(typeof t === 'function' ? t('fe.fileProcessErr', { name: file.name }) : `„${file.name}“ konnte nicht verarbeitet werden.`);
    }
  }
  sfCaptureForm();
  sfRender();
}

function sfOpenFile(recId, photoId) {
  const rec = (state.sportRecords || []).find(r => r.id === recId);
  const p = rec && (rec.photos || []).find(x => x.id === photoId);
  if (!p || !p.dataUrl) { showToast(typeof t === 'function' ? t('fe.attLoading') : 'Anhang wird noch geladen …'); return; }
  try {
    const [head, b64] = p.dataUrl.split(',');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: p.mime || head.slice(5, head.indexOf(';')) }));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) { showToast(typeof t === 'function' ? t('fe.attOpenErr') : 'Anhang konnte nicht geöffnet werden.'); }
}

// ---------- Karte im Körperdaten-Bereich ----------
function sfRenderRecordsCard() {
  if (typeof isModuleEnabled === 'function' ? !isModuleEnabled('sportDiagnostics') : !saEnabled()) return '';
  sfEnsure();
  const list = [...state.sportRecords].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const rows = list.slice(0, 4).map(r => `
    <button type="button" onclick="sfOpenModal('${invEsc(r.id)}')" class="w-full text-left rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 border border-border p-3 transition">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0 text-xs font-semibold text-white truncate">${invEsc(r.title)}</div>
        <div class="text-[10px] text-zinc-500 shrink-0">${invEsc(r.date)}</div>
      </div>
      <div class="text-[10px] text-sky-300 inline-flex items-center gap-1">${sfTypeLabel(r.type)}${(r.photos || []).length ? ` · ${uiIcon('paperclip', 'w-3 h-3')}<span>${r.photos.length}</span>` : ''}${r.receiptId ? ` · ${uiIcon('receipt', 'w-3 h-3')}` : ''}</div>
      ${sfBodyLine(r.date) ? `<div class="text-[10px] text-zinc-400 mt-0.5">${sfBodyLine(r.date)}</div>` : ''}
    </button>`).join('');
  return `
    <section id="sec-dash-records" class="bg-card border border-sky-500/30 rounded-3xl p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-sm font-semibold text-white inline-flex items-center gap-1.5">${uiIcon('stethoscope', 'w-4 h-4 text-sky-400')}<span>${typeof t === 'function' ? t('fe.cardTitle') : 'Diagnostik &amp; Check-ups'}</span></h2>
        <div class="flex gap-1.5">
          ${list.length > 4 ? `<button type="button" onclick="sfOpenModal()" class="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 border border-border">${typeof t === 'function' ? t('fe.allCount', { n: list.length }) : `Alle (${list.length})`}</button>` : ''}
          <button type="button" onclick="sfOpenForm()" class="px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 text-xs font-semibold">${typeof t === 'function' ? t('fe.addRecord') : '+ Beleg'}</button>
        </div>
      </div>
      ${rows ? `<div class="space-y-2">${rows}</div>` : `<p class="text-xs text-zinc-500">${typeof t === 'function' ? t('fe.cardEmpty') : 'Laktattest, VO₂max, Physio oder Check-up als Foto/PDF ablegen – verknüpft mit deinen Körperdaten.'}</p>`}
    </section>`;
}

// ---------- Modal ----------
function sfOpenModal(focusId) {
  if (!saEnabled()) return;
  sfEnsure();
  sfView = { mode: 'list', id: focusId || null };
  sfRender();
}

function sfOpenForm(id) {
  if (!saEnabled()) return;
  sfEnsure();
  const rec = id ? state.sportRecords.find(r => r.id === id) : null;
  sfDraftFiles = rec ? (rec.photos || []).map(p => ({ ...p })) : [];
  sfView = { mode: 'form', id: id || null, draft: rec ? { ...rec } : { date: getTodayStr(), type: 'LACTATE', title: '', provider: '', amount: '', notes: '', receiptId: '' } };
  sfRender();
}

function sfCaptureForm() {
  if (sfView.mode !== 'form' || !document.getElementById('sfFTitle')) return;
  const g = id => (document.getElementById(id) || {}).value || '';
  sfView.draft = { ...sfView.draft, date: g('sfFDate') || getTodayStr(), type: g('sfFType'), title: g('sfFTitle'), provider: g('sfFProv'), amount: g('sfFAmount'), notes: g('sfFNotes'), receiptId: g('sfFReceipt') };
}

function sfRender() {
  const head = (t, s) => `
    <div class="flex items-start justify-between gap-2">
      <div><h3 class="text-base font-semibold text-white">${t}</h3><p class="text-[11px] text-zinc-400">${s}</p></div>
      <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
    </div>`;
  let body;
  if (sfView.mode === 'form') {
    const d = sfView.draft;
    const inp = saInputCls();
    const _t = typeof t === 'function' ? t : (k, p) => k;
    body = `${head(sfView.id ? _t('fe.editRecordTitle') : _t('fe.newRecordTitle'), _t('fe.formSub'))}
      <div class="space-y-2">
        <div class="grid grid-cols-2 gap-1.5">
          <label class="text-[10px] text-zinc-500">${_t('fe.lblDate')}<input id="sfFDate" type="date" value="${invEsc(d.date)}" class="${inp}"></label>
          <label class="text-[10px] text-zinc-500">${_t('fe.lblType')}<select id="sfFType" class="${inp}">${Object.keys(SF_TYPES).map(k => `<option value="${k}" ${k === d.type ? 'selected' : ''}>${sfTypeLabel(k)}</option>`).join('')}</select></label>
        </div>
        <label class="block text-[10px] text-zinc-500">${_t('fe.lblTitle')}<input id="sfFTitle" type="text" value="${invEsc(d.title)}" placeholder="${invEsc(_t('fe.phTitle'))}" class="${inp}"></label>
        <div class="grid grid-cols-2 gap-1.5">
          <label class="text-[10px] text-zinc-500">${_t('fe.lblProvider')}<input id="sfFProv" type="text" value="${invEsc(d.provider)}" class="${inp}"></label>
          <label class="text-[10px] text-zinc-500">${_t('fe.lblCost')}<input id="sfFAmount" type="text" inputmode="decimal" value="${invEsc(d.amount)}" class="${inp}"></label>
        </div>
        <label class="block text-[10px] text-zinc-500">${_t('fe.lblNotes')}<textarea id="sfFNotes" rows="2" class="${inp}">${invEsc(d.notes)}</textarea></label>
        <label class="block text-[10px] text-zinc-500">${_t('fe.lblLinkedReceipt')}
          <select id="sfFReceipt" class="${inp}"><option value="">${_t('fe.noReceipt')}</option>${saReceiptOptionsHtml(d.receiptId)}</select></label>
        <div class="space-y-1.5">
          <div class="text-[10px] text-zinc-500">${_t('fe.lblAttachments')}</div>
          ${sfDraftFiles.length ? `<div class="flex flex-wrap gap-1.5">${sfDraftFiles.map((p, i) => `
            <span class="px-2 py-1 rounded-lg bg-zinc-800 text-[11px] text-zinc-200 inline-flex items-center gap-1">${p.mime === 'application/pdf' ? uiIcon('file', 'w-3 h-3') : uiIcon('image', 'w-3 h-3')} ${invEsc(p.name || _t('fe.attachment'))}
              <button type="button" onclick="sfCaptureForm(); sfDraftFiles.splice(${i}, 1); sfRender()" class="text-zinc-500 hover:text-rose-300">✕</button></span>`).join('')}</div>` : ''}
          ${typeof emberCaptureRenderBar === 'function' ? emberCaptureRenderBar({
            key: 'sf_diag_attachments',
            allowPdf: true,
            multiple: true,
            compact: true,
            ariaLabel: _t('fe.ariaAddDiag'),
            onFiles: (files, ev) => sfHandleFiles(ev)
          }) : `<label class="inline-flex px-2 py-1 rounded-lg bg-sky-500/15 border border-dashed border-sky-500/40 text-[11px] text-sky-200 cursor-pointer">${_t('fe.addFileBtn')}
            <input type="file" multiple accept="image/*,application/pdf,.pdf" class="hidden" onchange="sfHandleFiles(event)"></label>`}
        </div>
      </div>
      <div class="flex gap-2">
        <button type="button" onclick="sfOpenModal()" class="flex-1 py-2 rounded-2xl bg-zinc-900 border border-border text-zinc-300 text-xs font-semibold">${_t('fe.cancel')}</button>
        <button type="button" onclick="sfSave()" class="flex-1 py-2 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold">${_t('fe.save')}</button>
      </div>`;
  } else {
    const _t = typeof t === 'function' ? t : (k, p) => k;
    const list = [...state.sportRecords].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const rows = list.map(r => {
      const bon = r.receiptId ? saReceiptLinkHtml({ receiptId: r.receiptId }) : '';
      return `
      <div class="relative pl-4 ${r.id === sfView.id ? '' : ''}">
        <span class="absolute left-0 top-2 w-2 h-2 rounded-full ${r.id === sfView.id ? 'bg-sky-300' : 'bg-sky-500/70'}"></span>
        <div class="rounded-2xl border ${r.id === sfView.id ? 'border-sky-400/70' : 'border-border'} bg-zinc-900/90 p-3 space-y-1.5">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0"><div class="text-sm font-semibold text-white truncate">${invEsc(r.title)}</div>
              <div class="text-[10px] text-zinc-500">${invEsc(r.date)} · <span class="text-sky-300">${sfTypeLabel(r.type)}</span>${r.provider ? ' · ' + invEsc(r.provider) : ''}</div></div>
            ${Number(r.amount) > 0 ? `<div class="text-xs font-bold text-white shrink-0">${invEur(r.amount)}</div>` : ''}
          </div>
          ${sfBodyLine(r.date) ? `<div class="text-[11px] text-zinc-300 inline-flex items-center gap-1">${uiIcon('scale', 'w-3.5 h-3.5 text-zinc-400')}<span>${sfBodyLine(r.date)}</span></div>` : `<div class="text-[10px] text-zinc-600">${_t('fe.noBodyData', { d: SF_BODY_WINDOW_DAYS })}</div>`}
          ${r.notes ? `<div class="text-[11px] text-zinc-400 whitespace-pre-line">${invEsc(r.notes)}</div>` : ''}
          ${bon}
          <div class="flex flex-wrap gap-1.5">
            ${(r.photos || []).map(p => `<button type="button" onclick="sfOpenFile('${invEsc(r.id)}', '${invEsc(p.id)}')" class="px-2 py-1 rounded-lg bg-sky-500/15 text-sky-200 text-[11px] inline-flex items-center gap-1">${p.mime === 'application/pdf' ? uiIcon('file', 'w-3 h-3') : uiIcon('image', 'w-3 h-3')}<span>${invEsc(p.name || _t('fe.attachment'))}</span></button>`).join('')}
            <button type="button" onclick="sfOpenForm('${invEsc(r.id)}')" class="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px]">${_t('fe.edit')}</button>
            <button type="button" onclick="sfDelete('${invEsc(r.id)}')" class="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-rose-500/30 text-rose-300 text-[11px]">${_t('fe.delete')}</button>
          </div>
        </div>
      </div>`;
    }).join('');
    body = `${head(_t('fe.cardTitle'), _t('fe.modalSub'))}
      <div class="space-y-2 max-h-[58vh] overflow-y-auto pr-0.5 border-l border-sky-500/30 ml-1">${rows || `<p class="text-xs text-zinc-500 pl-4">${_t('fe.emptyList')}</p>`}</div>
      <button type="button" onclick="sfOpenForm()" class="w-full py-2.5 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 font-semibold text-xs transition">${_t('fe.addRecordLong')}</button>`;
  }
  openModal(`<div class="space-y-3">${body}</div>`);
  if (sfView.mode === 'list' && sfView.id) setTimeout(() => { const el = document.querySelector('.border-sky-400\\/70'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); }, 50);
}

function sfSave() {
  sfCaptureForm();
  const d = sfView.draft;
  if (!String(d.title).trim()) { showToast(typeof t === 'function' ? t('fe.errTitleRequired') : 'Bitte einen Titel eingeben.'); return; }
  sfEnsure();
  const now = new Date().toISOString();
  const fields = {
    date: d.date, type: SF_TYPES[d.type] ? d.type : 'OTHER', title: String(d.title).trim(), provider: String(d.provider).trim(),
    amount: Math.max(0, saNum(d.amount)), notes: String(d.notes).trim(), receiptId: d.receiptId || '', photos: sfDraftFiles.map(p => ({ ...p })), updatedAt: now
  };
  const rec = sfView.id ? state.sportRecords.find(r => r.id === sfView.id) : null;
  if (rec) Object.assign(rec, fields);
  else state.sportRecords.push({ id: 'rec_' + Date.now() + '_' + Math.floor(Math.random() * 100000), createdAt: now, ...fields });
  sfDraftFiles = [];
  saveState();
  render();
  sfOpenModal();
}

function sfDelete(id) {
  const r = (state.sportRecords || []).find(x => x.id === id);
  if (!r) return;
  showConfirmDialog({
    title: typeof t === 'function' ? t('fe.delTitle') : 'Beleg löschen?', message: r.title, detail: typeof t === 'function' ? t('fe.delDetail') : 'Der Beleg und seine Anhänge werden dauerhaft entfernt.', confirmLabel: typeof t === 'function' ? t('fe.delete') : 'Löschen', danger: true,
    onConfirm: () => {
      state.sportRecords = state.sportRecords.filter(x => x.id !== id);
      if (typeof markDeletedId === 'function') markDeletedId(id);
      saveState(); render(); sfOpenModal();
    }
  });
}

// =====================================================================
// Finanz-Export (receipt_headers + receipt_splits)
// =====================================================================
let sfExportMonth = '';
let sfExportLegacy = true;
let sfExportStatus = 'unbooked'; // 'all' | 'unbooked'
let sfExportHideZero = true;
let sfExportTab = 'receipts'; // 'receipts' | 'co2' | 'assets_dms' | 'export'
const sfExpandedReceiptIds = new Set();
const sfDmsThumbCache = new Map(); // receiptId -> { url, mimeType, fileName, isPdf, error, loading, revoke }
let sfLightboxKeyHandler = null;

function sfSafePreviewUrl(raw) {
  const v = String(raw || '').trim();
  if (!v) return '';
  if (/^data:image\/(png|jpe?g|webp|gif|bmp|avif|heic|heif);base64,/i.test(v)) return v;
  if (/^blob:/i.test(v)) return v;
  if (/^https?:\/\//i.test(v)) return v;
  return '';
}

function sfSafeExternalUrl(raw) {
  const v = String(raw || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  return '';
}

function sfGetReceiptPreviewInfo(p) {
  if (!p || typeof p !== 'object') return { kind: 'none', url: '', isPdf: false, fileName: '', dmsRef: null };
  const directCandidates = [p.photoDataUrl, p.imageUrl, p.scanUrl, p.previewUrl, p.receiptImageUrl];
  for (const c of directCandidates) {
    const safe = sfSafePreviewUrl(c);
    if (safe) {
      return {
        kind: 'url',
        url: safe,
        isPdf: /\.pdf(\?|$)/i.test(safe),
        fileName: String(p.fileName || p.store || (typeof t === 'function' ? t('fe.receipt') : 'Beleg')),
        dmsRef: null
      };
    }
  }
  const rawDms = p.dmsRef || (p.header && p.header.dmsRef) || null;
  if (rawDms) {
    const ref = typeof dmsNormalizeRef === 'function' ? dmsNormalizeRef(rawDms) : (rawDms && (rawDms.path || rawDms.url) ? rawDms : null);
    if (ref) {
      const isPdf = ref.mimeType === 'application/pdf' || /\.pdf$/i.test(String(ref.fileName || ref.path || ''));
      const directDmsUrl = ref.url ? sfSafePreviewUrl(ref.url) : '';
      return {
        kind: 'dms',
        url: directDmsUrl,
        isPdf,
        fileName: String(ref.fileName || (p.store ? `${p.store}` : (typeof t === 'function' ? t('fe.originalReceipt') : 'Originalbeleg'))),
        dmsRef: ref
      };
    }
  }
  return { kind: 'none', url: '', isPdf: false, fileName: '', dmsRef: null };
}

function sfReceiptDocIds(p) {
  if (!p || typeof p !== 'object') return [];
  return [...new Set([...(p.docId ? [p.docId] : []), ...(Array.isArray(p.materialDocIds) ? p.materialDocIds : [])].filter(Boolean))];
}

function sfStashExternalDocUrl(p) {
  if (!p || !p.finDocId) return '';
  const cfgBase = state && state.settings && state.settings.financeLink && state.settings.financeLink.stashUrl;
  const base = sfSafeExternalUrl(cfgBase);
  if (!base) return '';
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}doc=${encodeURIComponent(String(p.finDocId))}`;
}

function sfCopyText(text, label = (typeof t === 'function' ? t('fe.copied') : 'Kopiert')) {
  const val = String(text || '');
  if (!val) return;
  const done = () => { if (typeof showToast === 'function') showToast(`${label}: ${val}`); };
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(val).then(done).catch(() => done());
  } else {
    try {
      const ta = document.createElement('textarea');
      ta.value = val;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    } catch (e) {}
    done();
  }
}

function sfCloseReceiptLightbox() {
  const el = document.getElementById('sfReceiptLightbox');
  if (el) el.remove();
  if (sfLightboxKeyHandler && typeof document !== 'undefined') {
    document.removeEventListener('keydown', sfLightboxKeyHandler);
    sfLightboxKeyHandler = null;
  }
}

function sfRenderLightboxShell(title, innerHtml, footerHtml = '') {
  if (typeof document === 'undefined') return;
  sfCloseReceiptLightbox();
  const overlay = document.createElement('div');
  overlay.id = 'sfReceiptLightbox';
  overlay.className = 'fixed inset-0 z-[120] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', title || (typeof t === 'function' ? t('fe.previewTitle') : 'Belegvorschau'));
  overlay.addEventListener('click', ev => {
    if (ev.target === overlay) sfCloseReceiptLightbox();
  });
  overlay.innerHTML = `
    <div class="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-zinc-950 border border-zinc-700/80 shadow-2xl overflow-hidden">
      <div class="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800 bg-zinc-900/95">
        <div class="text-sm font-semibold text-white truncate">${invEsc(title || (typeof t === 'function' ? t('fe.previewTitle') : 'Belegvorschau'))}</div>
        <button type="button" onclick="event.stopPropagation(); sfCloseReceiptLightbox()" aria-label="${invEsc(typeof t === 'function' ? t('fe.closeLightbox') : 'Großansicht schließen')}" class="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-semibold shrink-0">✕</button>
      </div>
      <div id="sfLightboxBody" class="flex-1 min-h-0 overflow-auto p-3 flex items-center justify-center bg-zinc-950">
        ${innerHtml}
      </div>
      ${footerHtml ? `<div id="sfLightboxFooter" class="shrink-0 px-4 py-2.5 border-t border-zinc-800 bg-zinc-900/95 flex flex-wrap items-center justify-end gap-2">${footerHtml}</div>` : ''}
    </div>`;
  document.body.appendChild(overlay);
  sfLightboxKeyHandler = ev => {
    if (ev && ev.key === 'Escape') sfCloseReceiptLightbox();
  };
  document.addEventListener('keydown', sfLightboxKeyHandler);
}

async function sfOpenReceiptLightbox(purId) {
  const p = (state.purchases || []).find(x => x && x.id === purId);
  if (!p) return;
  const info = sfGetReceiptPreviewInfo(p);
  const _t = typeof t === 'function' ? t : (k) => k;
  const title = `${p.date || ''} · ${p.store || (p.header && p.header.merchant) || _t('fe.receipt')}`.replace(/^\s*·\s*/, '');
  if (info.kind === 'none') {
    if (typeof showToast === 'function') showToast(_t('fe.noPreview'));
    return;
  }
  if (info.kind === 'url') {
    const safeUrl = sfSafePreviewUrl(info.url);
    if (!safeUrl) return;
    if (info.isPdf) {
      sfRenderLightboxShell(
        title,
        `<iframe src="${invEsc(safeUrl)}" class="w-full h-[68vh] rounded-xl bg-zinc-900" title="${invEsc(title)}"></iframe>`,
        `<a href="${invEsc(safeUrl)}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-xs font-semibold">${_t('fe.openNewTab')}</a>`
      );
    } else {
      sfRenderLightboxShell(
        title,
        `<img src="${invEsc(safeUrl)}" alt="${invEsc(title)}" class="max-w-full max-h-[75vh] object-contain rounded-xl" />`
      );
    }
    return;
  }
  // DMS-Referenz
  if (info.isPdf && typeof dmsOpenPreview === 'function') {
    dmsOpenPreview(info.dmsRef, title);
    return;
  }
  const cached = sfDmsThumbCache.get(purId);
  if (cached && cached.url) {
    const safeCached = sfSafePreviewUrl(cached.url);
    if (safeCached) {
      sfRenderLightboxShell(
        title,
        `<img src="${invEsc(safeCached)}" alt="${invEsc(info.fileName)}" class="max-w-full max-h-[75vh] object-contain rounded-xl" />`,
        `<a href="${invEsc(safeCached)}" download="${invEsc(info.fileName)}" class="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-semibold">${_t('fe.download')}</a>`
      );
      return;
    }
  }
  sfRenderLightboxShell(title, `<div class="py-10 text-xs text-zinc-400">${_t('fe.dmsLoading')}</div>`);
  try {
    if (typeof dmsFetchBlobUrl !== 'function') throw new Error(_t('fe.dmsUnavailable'));
    const loaded = await dmsFetchBlobUrl(info.dmsRef);
    const safeUrl = sfSafePreviewUrl(loaded && loaded.blobUrl);
    if (!safeUrl) throw new Error(_t('fe.invalidPreviewUrl'));
    sfDmsThumbCache.set(purId, { url: safeUrl, mimeType: loaded.mimeType, fileName: loaded.fileName || info.fileName, isPdf: false, error: '', loading: false, revoke: loaded.revoke });
    const body = document.getElementById('sfLightboxBody');
    if (body) {
      body.innerHTML = `<img src="${invEsc(safeUrl)}" alt="${invEsc(loaded.fileName || info.fileName)}" class="max-w-full max-h-[75vh] object-contain rounded-xl" />`;
    }
  } catch (e) {
    const body = document.getElementById('sfLightboxBody');
    if (body) {
      body.innerHTML = `<div class="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300">${invEsc((e && e.message) || _t('fe.loadErr'))}</div>`;
    }
  }
}

async function sfLoadInlineDmsPreview(purId) {
  const p = (state.purchases || []).find(x => x && x.id === purId);
  if (!p) return;
  const info = sfGetReceiptPreviewInfo(p);
  if (info.kind !== 'dms' || info.isPdf) return;
  const prev = sfDmsThumbCache.get(purId);
  if (prev && (prev.url || prev.loading || prev.error)) return;
  if (typeof dmsFetchBlobUrl !== 'function') return;
  sfDmsThumbCache.set(purId, { url: '', mimeType: '', fileName: info.fileName, isPdf: false, error: '', loading: true, revoke: null });
  try {
    const loaded = await dmsFetchBlobUrl(info.dmsRef);
    const safeUrl = sfSafePreviewUrl(loaded && loaded.blobUrl);
    if (!safeUrl) throw new Error('Ungültige Vorschau-URL.');
    sfDmsThumbCache.set(purId, { url: safeUrl, mimeType: loaded.mimeType, fileName: loaded.fileName || info.fileName, isPdf: false, error: '', loading: false, revoke: loaded.revoke });
  } catch (e) {
    sfDmsThumbCache.set(purId, { url: '', mimeType: '', fileName: info.fileName, isPdf: false, error: String((e && e.message) || 'Vorschau nicht ladbar'), loading: false, revoke: null });
  }
  const slot = document.querySelector(`[data-sf-preview-slot="${typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(purId) : purId.replace(/"/g, '')}"]`);
  if (slot) slot.innerHTML = sfRenderReceiptPreviewBox(p, info);
}

function sfRenderReceiptPreviewBox(p, infoInput) {
  const _t = typeof t === 'function' ? t : (k) => k;
  const info = infoInput || sfGetReceiptPreviewInfo(p);
  const purId = p ? String(p.id || '') : '';
  const hasAttach = typeof dmsPickAndAttach === 'function';
  const docIds = sfReceiptDocIds(p);
  if (info.kind === 'none') {
    return `<div class="rounded-xl bg-zinc-950/70 border border-dashed border-zinc-700/80 p-3 flex flex-col items-center justify-center text-center gap-1.5 min-h-[108px]">
      <div class="text-zinc-500">${typeof uiIcon === 'function' ? uiIcon('file', 'w-5 h-5') : '📄'}</div>
      <div class="text-[10px] text-zinc-400">${_t('fe.noScan')}</div>
      ${hasAttach ? `<button type="button" data-receipt-id="${invEsc(purId)}" data-date="${invEsc(p && p.date || '')}" data-doc-ids="${invEsc(JSON.stringify(docIds))}" onclick="event.stopPropagation(); sfAttachFromPreview(this)" class="mt-0.5 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[10px] font-semibold text-sky-300 transition">${_t('fe.attachReceipt')}</button>` : ''}
    </div>`;
  }
  if (info.kind === 'url') {
    const safeUrl = sfSafePreviewUrl(info.url);
    if (info.isPdf) {
      return `<button type="button" data-receipt-id="${invEsc(purId)}" onclick="event.stopPropagation(); sfOpenReceiptLightbox(this.dataset.receiptId)" class="w-full rounded-xl bg-zinc-950/80 hover:bg-zinc-900 border border-zinc-700/80 p-3 flex flex-col items-center justify-center gap-1.5 min-h-[108px] transition cursor-pointer">
        <span class="px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/35 text-rose-300 text-[10px] font-bold">PDF</span>
        <span class="text-[10px] text-zinc-200 truncate max-w-full">${invEsc(info.fileName)}</span>
        <span class="text-[9px] text-sky-300">${_t('fe.clickZoom')}</span>
      </button>`;
    }
    return `<button type="button" data-receipt-id="${invEsc(purId)}" onclick="event.stopPropagation(); sfOpenReceiptLightbox(this.dataset.receiptId)" class="group relative w-full rounded-xl bg-zinc-950 border border-zinc-700/80 overflow-hidden block cursor-pointer hover:border-sky-400/60 transition" aria-label="${invEsc(_t('fe.zoomAria'))}">
      <img src="${invEsc(safeUrl)}" alt="${invEsc(info.fileName)}" loading="lazy" class="w-full h-28 object-cover object-top" />
      <span class="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/75 text-[9px] text-zinc-100 font-medium">${_t('fe.zoom')}</span>
    </button>`;
  }
  // DMS
  if (info.isPdf) {
    return `<button type="button" data-receipt-id="${invEsc(purId)}" onclick="event.stopPropagation(); sfOpenReceiptLightbox(this.dataset.receiptId)" class="w-full rounded-xl bg-zinc-950/80 hover:bg-zinc-900 border border-sky-500/35 p-3 flex flex-col items-center justify-center gap-1.5 min-h-[108px] transition cursor-pointer">
      <span class="px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/35 text-rose-300 text-[10px] font-bold">DMS · PDF</span>
      <span class="text-[10px] text-zinc-200 truncate max-w-full">${invEsc(info.fileName)}</span>
      <span class="text-[9px] text-sky-300">${_t('fe.openOrig')}</span>
    </button>`;
  }
  const cached = sfDmsThumbCache.get(purId);
  if (cached && cached.url) {
    const safeCached = sfSafePreviewUrl(cached.url);
    return `<button type="button" data-receipt-id="${invEsc(purId)}" onclick="event.stopPropagation(); sfOpenReceiptLightbox(this.dataset.receiptId)" class="group relative w-full rounded-xl bg-zinc-950 border border-zinc-700/80 overflow-hidden block cursor-pointer hover:border-sky-400/60 transition" aria-label="${invEsc(_t('fe.dmsZoomAria'))}">
      <img src="${invEsc(safeCached)}" alt="${invEsc(info.fileName)}" class="w-full h-28 object-cover object-top" />
      <span class="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/75 text-[9px] text-zinc-100 font-medium">${_t('fe.dmsZoom')}</span>
    </button>`;
  }
  if (cached && cached.error) {
    return `<button type="button" data-receipt-id="${invEsc(purId)}" onclick="event.stopPropagation(); sfOpenReceiptLightbox(this.dataset.receiptId)" class="w-full rounded-xl bg-zinc-950/80 hover:bg-zinc-900 border border-zinc-700/80 p-3 flex flex-col items-center justify-center gap-1 min-h-[108px] transition cursor-pointer">
      <span class="text-[10px] text-zinc-300 font-medium">${_t('fe.dmsLinked')}</span>
      <span class="text-[9px] text-zinc-500 truncate max-w-full">${invEsc(info.fileName)}</span>
      <span class="text-[9px] text-sky-300">${_t('fe.openLightbox')}</span>
    </button>`;
  }
  return `<button type="button" data-receipt-id="${invEsc(purId)}" onclick="event.stopPropagation(); sfOpenReceiptLightbox(this.dataset.receiptId)" class="w-full rounded-xl bg-zinc-950/80 hover:bg-zinc-900 border border-sky-500/30 p-3 flex flex-col items-center justify-center gap-1 min-h-[108px] transition cursor-pointer">
    <span class="text-[10px] text-sky-300 font-medium">${_t('fe.dmsPreviewLoading')}</span>
    <span class="text-[9px] text-zinc-500 truncate max-w-full">${invEsc(info.fileName)}</span>
  </button>`;
}

function sfAttachFromPreview(btn) {
  if (!btn || typeof dmsPickAndAttach !== 'function') return;
  const purchaseId = btn.dataset.receiptId || '';
  const dateStr = btn.dataset.date || '';
  let docIds = [];
  try { docIds = JSON.parse(btn.dataset.docIds || '[]'); } catch (e) { docIds = []; }
  dmsPickAndAttach({ purchaseId, docIds, dateStr });
}

function sfJumpToStash(purId) {
  const p = (state.purchases || []).find(x => x && x.id === purId);
  if (!p) return;
  const extUrl = sfStashExternalDocUrl(p);
  if (extUrl) {
    window.open(extUrl, '_blank', 'noopener,noreferrer');
    return;
  }
  if (p.finDocId) {
    sfCopyText(p.finDocId, typeof t === 'function' ? t('fe.stashIdCopied') : 'Stash-Beleg-ID kopiert');
    if (typeof sfOpenAlloc === 'function') sfOpenAlloc(purId);
    return;
  }
  sfHandoverToStash(purId);
}

function sfHandoverToStash(purId) {
  const id = String(purId || '').trim();
  if (!id) return;
  const p = (state.purchases || []).find(x => x && x.id === id);
  if (!p) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('fe.receiptNotFound') : 'Beleg wurde nicht gefunden.');
    return;
  }
  if (typeof flSession === 'function' && !flSession() && typeof flOpenAuthModal === 'function') {
    flOpenAuthModal('');
    return;
  }
  if (typeof flPostSingle === 'function') {
    return flPostSingle(id);
  }
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('fe.flUnavailable') : 'Stash-Anbindung (finance-link.js) ist nicht verfügbar.');
}

function sfOpenReceiptDetail(purId) {
  const p = (state.purchases || []).find(x => x && x.id === purId);
  if (!p) return;
  const docIds = sfReceiptDocIds(p);
  if (docIds.length && typeof invDocGoto === 'function') {
    if (typeof closeModal === 'function') closeModal();
    invDocGoto(docIds[0]);
    return;
  }
  if (typeof sfOpenAlloc === 'function') sfOpenAlloc(purId);
}

function sfRenderReceiptDetailsHtml(h, pur, st) {
  const _t = typeof t === 'function' ? t : (k) => k;
  const purId = String(h.id || '');
  const info = sfGetReceiptPreviewInfo(pur);
  const finDocId = pur && pur.finDocId ? String(pur.finDocId) : '';
  const hasStashRef = Boolean(finDocId);
  const docIds = sfReceiptDocIds(pur);
  const extUrl = sfStashExternalDocUrl(pur);
  const isHandoverBusy = Boolean(typeof flState !== 'undefined' && flState.handoverBusyIds && typeof flState.handoverBusyIds.has === 'function' && flState.handoverBusyIds.has(purId));
  const handoverErr = (typeof flState !== 'undefined' && flState.handoverErrors && flState.handoverErrors[purId]) ? String(flState.handoverErrors[purId]) : '';
  return `
    <div class="border-t border-zinc-800/80 bg-zinc-950/60 px-3 py-3 space-y-2.5 text-[11px]">
      <div class="grid grid-cols-1 sm:grid-cols-[148px_minmax(0,1fr)] gap-3 items-start">
        <div data-sf-preview-slot="${invEsc(purId)}">
          ${sfRenderReceiptPreviewBox(pur, info)}
        </div>
        <div class="min-w-0 space-y-2">
          <div class="grid grid-cols-2 gap-1.5 text-[10px]">
            <div class="rounded-lg bg-zinc-900/90 border border-zinc-800/80 px-2 py-1.5 min-w-0">
              <div class="text-zinc-500">${_t('fe.merchant')}</div>
              <div class="text-zinc-200 font-medium truncate" title="${invEsc(h.merchant || 'Bon')}">${invEsc(h.merchant || 'Bon')}</div>
            </div>
            <div class="rounded-lg bg-zinc-900/90 border border-zinc-800/80 px-2 py-1.5 min-w-0">
              <div class="text-zinc-500">${_t('fe.dateAmount')}</div>
              <div class="text-zinc-100 font-semibold tabular-nums truncate">${invEsc(h.date || '–')} · ${invEur(h.totalAmount)}</div>
            </div>
            <div class="rounded-lg bg-zinc-900/90 border border-zinc-800/80 px-2 py-1.5 min-w-0">
              <div class="text-zinc-500">${_t('fe.receiptIdLbl')}</div>
              <div class="flex items-center gap-1 min-w-0">
                <span class="font-mono text-zinc-200 truncate" title="${invEsc(purId)}">${invEsc(purId)}</span>
                <button type="button" data-copy="${invEsc(purId)}" onclick="event.stopPropagation(); sfCopyText(this.dataset.copy, '${invEsc(_t('fe.idCopied'))}')" title="${invEsc(_t('fe.copyIdTitle'))}" class="text-zinc-400 hover:text-sky-300 shrink-0">⧉</button>
              </div>
            </div>
            <div class="rounded-lg bg-zinc-900/90 border border-zinc-800/80 px-2 py-1.5 min-w-0">
              <div class="text-zinc-500">${_t('fe.stashRef')}</div>
              ${hasStashRef
                ? `<div class="flex items-center gap-1 min-w-0">
                    <span class="font-mono text-emerald-300 truncate" title="${invEsc(finDocId)}">${invEsc(finDocId)}</span>
                    <button type="button" data-copy="${invEsc(finDocId)}" onclick="event.stopPropagation(); sfCopyText(this.dataset.copy, '${invEsc(_t('fe.stashIdCopied'))}')" title="${invEsc(_t('fe.copyStashRef'))}" class="text-zinc-400 hover:text-emerald-300 shrink-0">⧉</button>
                  </div>`
                : `<span class="text-zinc-500">${_t('fe.notLinked')}</span>`}
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 text-[10px]">
            ${st ? `<button type="button" data-status="${invEsc(st.status)}" onclick="event.stopPropagation(); if (typeof flShowStatusHelp === 'function') flShowStatusHelp(this.dataset.status)" class="px-1.5 py-0.5 rounded-md border font-semibold ${st.cls} hover:brightness-110 transition cursor-pointer">${invEsc(st.label)}</button>` : `<span class="px-1.5 py-0.5 rounded-md bg-zinc-800/80 border border-zinc-700/70 text-zinc-400">${_t('fe.localEmber')}</span>`}
            <span class="px-1.5 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-400 tabular-nums">${h.splitCount || 0} Split${h.splitCount === 1 ? '' : 's'}</span>
            ${pur && pur.finPostedAt ? `<span class="px-1.5 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-500 truncate">${_t('fe.bookedOn', { d: invEsc(String(pur.finPostedAt).slice(0, 10)) })}</span>` : ''}
          </div>
          ${handoverErr ? `<div role="alert" class="rounded-lg bg-rose-500/15 border border-rose-500/35 px-2.5 py-1.5 text-[10px] text-rose-200 leading-snug">⚠ ${invEsc(handoverErr)}</div>` : ''}
          <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
            ${hasStashRef
              ? `<button type="button" data-receipt-id="${invEsc(purId)}" onclick="event.stopPropagation(); sfJumpToStash(this.dataset.receiptId)" class="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-[10px] font-semibold shrink-0 transition" title="${invEsc(extUrl ? _t('fe.openInStashTabTitle') : _t('fe.openInStashCopyTitle'))}">${_t('fe.openInStash')}</button>`
              : (pur && pur.finSkipped
                ? `<button type="button" data-receipt-id="${invEsc(purId)}" onclick="event.stopPropagation(); sfRestoreToQueue(this.dataset.receiptId)" class="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[10px] font-semibold shrink-0 transition">${_t('fe.restoreQueue')}</button>`
                : `<button type="button" data-receipt-id="${invEsc(purId)}" ${isHandoverBusy ? 'disabled aria-busy="true"' : ''} onclick="event.stopPropagation(); sfHandoverToStash(this.dataset.receiptId)" class="px-2.5 py-1 rounded-lg bg-sky-400 hover:bg-sky-300 text-zinc-950 text-[10px] font-semibold shrink-0 transition disabled:opacity-50 disabled:cursor-wait">${isHandoverBusy ? _t('fe.handoverBusy') : _t('fe.handoverBtn')}</button>
                   <button type="button" data-receipt-id="${invEsc(purId)}" ${isHandoverBusy ? 'disabled' : ''} onclick="event.stopPropagation(); sfConfirmDiscardFromQueue(this.dataset.receiptId)" class="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-[10px] font-semibold shrink-0 transition disabled:opacity-40" title="${invEsc(_t('fe.discardQueueTitle'))}">${_t('fe.discardQueue')}</button>`)}
            ${docIds.length || hasStashRef
              ? `<button type="button" data-receipt-id="${invEsc(purId)}" onclick="event.stopPropagation(); sfOpenReceiptDetail(this.dataset.receiptId)" class="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700/70 text-zinc-200 text-[10px] font-semibold shrink-0 transition">${_t('fe.openDetail')}</button>`
              : ''}
            ${info.kind !== 'none'
              ? `<button type="button" data-receipt-id="${invEsc(purId)}" onclick="event.stopPropagation(); sfOpenReceiptLightbox(this.dataset.receiptId)" class="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700/70 text-zinc-300 hover:text-white text-[10px] font-semibold shrink-0 transition">${_t('fe.enlargePreview')}</button>`
              : ''}
          </div>
        </div>
      </div>
    </div>`;
}

function sfToggleReceiptExpand(purId) {
  const id = String(purId || '');
  if (!id) return;
  const willOpen = !sfExpandedReceiptIds.has(id);
  if (willOpen) sfExpandedReceiptIds.add(id);
  else sfExpandedReceiptIds.delete(id);
  const escSel = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : id.replace(/"/g, '');
  const panel = document.querySelector(`[data-sf-panel="${escSel}"]`);
  const trigger = document.querySelector(`[data-sf-toggle="${escSel}"]`);
  const chevron = document.querySelector(`[data-sf-chevron="${escSel}"]`);
  if (panel) panel.classList.toggle('hidden', !willOpen);
  if (trigger) trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  if (chevron) chevron.textContent = willOpen ? '▾' : '▸';
  if (willOpen) sfLoadInlineDmsPreview(id);
}

function sfReceiptExpandKeydown(ev, purId) {
  if (!ev) return;
  if (ev.key === 'Enter' || ev.key === ' ') {
    ev.preventDefault();
    sfToggleReceiptExpand(purId);
  }
}

function sfAllocEmptyState() {
  return { id: null, lines: [], copyNote: false, prevLines: null, suggestions: {}, aiLoading: false, showReceiptItems: false, openItemPickerIdx: null };
}
function sfCloneAllocLine(l) {
  return { ...l, lineItemIndices: Array.isArray(l && l.lineItemIndices) ? [...l.lineItemIndices] : [] };
}
function sfGetReceiptLineItems(p) {
  const items = Array.isArray(p && p.items) ? p.items : [];
  return items.map((it, idx) => {
    const name = String((it && (it.name || it.rawName)) || (typeof t === 'function' ? t('fe.itemN', { n: idx + 1 }) : `Artikel ${idx + 1}`)).trim();
    const rawName = String((it && it.rawName) || '').trim();
    const quantity = Number(it && it.quantity) > 0 ? Number(it.quantity) : 1;
    const unit = String((it && (it.unitLabel || it.unit)) || '').trim();
    const packSizeGrams = Number(it && it.packSizeGrams) || 0;
    const totalPrice = invRound(Number(it && (it.totalPrice ?? it.price)) || 0, 2);
    const accountTag = it ? sfTagFromItem(it) : 'OTHER';
    const isDeposit = !(p && p.isAwayOrGastro) && !(it && it.depositSuppressed) && (accountTag === 'DEPOSIT' || /\bpfand\b|leergut/i.test(`${name} ${rawName}`));
    return {
      idx,
      name,
      rawName,
      quantity,
      unit,
      packSizeGrams,
      totalPrice,
      accountTag,
      category: String((it && it.category) || '').trim(),
      taxRate: it ? (it.taxRate ?? null) : null,
      isDeposit
    };
  });
}
function sfAllocLineItemsFor(line, receiptItems) {
  const indices = Array.isArray(line && line.lineItemIndices) ? line.lineItemIndices : [];
  return indices.map(i => receiptItems[i]).filter(Boolean);
}
function sfAllocBuildItemsNote(line, receiptItems) {
  const items = sfAllocLineItemsFor(line, receiptItems);
  if (!items.length) return '';
  const names = [];
  let len = 0;
  for (let i = 0; i < items.length; i++) {
    const n = items[i].name;
    if (!n) continue;
    const nextLen = len + (names.length ? 2 : 0) + n.length;
    if (names.length > 0 && nextLen > 85) {
      names.push(typeof t === 'function' ? t('fe.plusMore', { n: items.length - i }) : `+${items.length - i} weitere`);
      break;
    }
    names.push(n);
    len = nextLen;
  }
  return names.join(', ');
}
function sfAllocTagBadgeLabel(it) {
  const _t = typeof t === 'function' ? t : (k) => k;
  if (it.isDeposit || it.accountTag === 'DEPOSIT') return _t('fe.tagDeposit');
  const map = {
    FOOD_STOCK: _t('fe.tagStock'),
    DIRECT_FOOD: _t('fe.tagDirect'),
    SUPPLEMENT_STOCK: _t('fe.tagSupp'),
    FUEL: _t('fe.tagFuel'),
    SPORT_GEAR: _t('fe.tagGear'),
    SPORT_EVENT: _t('fe.tagEvent'),
    MEDICAL_DIAGNOSTIC: _t('fe.tagMed'),
    GUEST: _t('fe.tagGuest')
  };
  return map[it.accountTag] || it.category || _t('fe.tagOther');
}
let sfAllocEdit = sfAllocEmptyState();

function sfSetExportTab(tab) {
  sfExportTab = tab || 'receipts';
  sfRenderExport();
}

function sfCurrentMonthStr() {
  if (typeof getTodayStr === 'function') return String(getTodayStr()).slice(0, 7);
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function sfTagFromItem(it) {
  if (it.consumptionType === 'DIRECT_FOOD' && (!it.accountTag || it.accountTag === 'FOOD_STOCK')) return 'DIRECT_FOOD';
  if (it.accountTag) return it.accountTag;
  return it.consumptionType === 'NON_FOOD' ? 'OTHER' : 'FOOD_STOCK';
}

// Ältere Bons ohne Header/Splits: aus den Positionen ableiten (Steuersatz unbekannt)
function sfDerive(p) {
  const buckets = {};
  (p.items || []).forEach(it => {
    const gross = Number(it.totalPrice) || 0;
    const guest = typeof invGuestPct === 'function' ? invRound(gross * invGuestPct(it) / 100, 2) : 0; // Dritten-Anteil → eigene Kategorie
    const t = sfTagFromItem(it);
    buckets[t] = invRound((buckets[t] || 0) + gross - guest, 2);
    if (guest) buckets.GUEST = invRound((buckets.GUEST || 0) + guest, 2);
  });
  const sum = Object.values(buckets).reduce((s, v) => s + v, 0);
  const tip = Math.max(0, invRound(Number(p.tip_amount ?? p.tipAmount) || 0, 2));
  const total = invRound(Number(p.totalAmount) || 0, 2);
  const rest = invRound(total - tip - sum, 2);
  if (Math.abs(rest) >= 0.005) buckets.OTHER = invRound((buckets.OTHER || 0) + rest, 2);
  const splits = Object.keys(buckets).filter(t => Math.abs(buckets[t]) >= 0.005).map(t => ({
    accountTag: t,
    grossAmount: buckets[t],
    netAmount: buckets[t],
    taxRate: null,
    ...(t === 'DIRECT_FOOD' ? { costObjectId: null, needsCostAssignment: true } : {})
  }));
  if (tip > 0) {
    splits.push({
      accountTag: 'DIRECT_FOOD',
      accountId: '4510',
      description: 'Trinkgeld',
      grossAmount: tip,
      netAmount: tip,
      taxRate: null,
      isTip: true,
      costObjectId: null,
      needsCostAssignment: true
    });
  }
  return {
    header: { id: p.id, merchant: p.store, date: p.date, totalAmount: total, ...(tip > 0 ? { tip_amount: tip } : {}), currency: 'EUR', imageRef: '' },
    splits
  };
}

const SF_EMBER_TAGS = new Set([
  'FOOD_STOCK', 'DIRECT_FOOD', 'SUPPLEMENT_STOCK',
  'SPORT_GEAR', 'SPORT_EVENT', 'MEDICAL_DIAGNOSTIC', 'FUEL', 'DEPOSIT'
]);

function sfNormMerchant(name) {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

const SF_NON_EMBER_MERCHANT_DEFAULTS = [
  'db fernverkehr',
  'deutsche bahn',
  'flixbus',
  'flixtrain',
  'lufthansa',
  'eurowings',
  'ryanair',
  'easyjet',
  'booking.com',
  'airbnb',
  'stadtmobil',
  'sixt',
  'hertz'
];

function sfIsMerchantGuardrailEnabled() {
  return !(typeof state !== 'undefined' && state && state.settings && state.settings.merchantGuardrailEnabled === false);
}

function sfGetBlockedMerchantPatterns() {
  const custom = (typeof state !== 'undefined' && state && state.settings && Array.isArray(state.settings.emberMerchantBlocklist))
    ? state.settings.emberMerchantBlocklist
    : null;
  const list = custom && custom.length ? custom : SF_NON_EMBER_MERCHANT_DEFAULTS;
  return list.map(s => sfNormMerchant(s)).filter(Boolean);
}

function sfIsBlockedNonEmberMerchant(merchant) {
  if (!sfIsMerchantGuardrailEnabled()) return false;
  const norm = sfNormMerchant(merchant);
  if (!norm) return false;
  return sfGetBlockedMerchantPatterns().some(pat => norm.includes(pat));
}

function sfIsPurchaseExcluded(p) {
  return !!(p && (p.excludedFromEmber === true || p.deleted_at));
}

// Nur Belege mit Ursprung in ember, die für die Überleitung nach Stash vorgesehen sind
function sfIsEmberStashEligible(p) {
  if (!p || !p.id) return false;
  if (sfIsPurchaseExcluded(p)) return false;
  const merchant = (p.header && p.header.merchant) || p.store || '';
  if (!p.emberForceInclude && sfIsBlockedNonEmberMerchant(merchant)) return false;
  const src = String(p.source || p.origin || '').trim();
  if (src && !/^ember/i.test(src)) return false;
  if (Array.isArray(p.materialDocIds) && p.materialDocIds.length > 0) return true;
  if (p.docId) return true;
  if ((state.sportAssets || []).some(a => a && a.receiptId === p.id)) return true;
  if (sfRecordsFor(p.id).length > 0) return true;
  const items = Array.isArray(p.items) ? p.items : [];
  if (items.some(it => it && (
    it.consumptionType === 'STOCK' ||
    it.consumptionType === 'DIRECT_FOOD' ||
    it.isFood === true ||
    !!it.invKey ||
    !!it.directKey ||
    SF_EMBER_TAGS.has(it.accountTag)
  ))) return true;
  const splits = Array.isArray(p.splits) ? p.splits : [];
  if (splits.some(s => s && SF_EMBER_TAGS.has(s.accountTag))) return true;
  return false;
}

function sfPurchaseDupKey(p) {
  const date = String(p && p.date || '').slice(0, 10);
  const merchant = sfNormMerchant((p && p.header && p.header.merchant) || (p && p.store));
  const cents = Math.round((Number(p && p.totalAmount) || 0) * 100);
  if (!date || cents <= 0) return '';
  return `${date}|${merchant}|${cents}`;
}

function sfPurchaseRank(p) {
  let score = 0;
  if (p.finDocId) score += 1000;
  if (p.finSkipped) score += 500;
  if (Array.isArray(p.finAllocations) && p.finAllocations.length) score += 100;
  if (p.header) score += 50;
  if (Array.isArray(p.materialDocIds) && p.materialDocIds.length) score += 20;
  score += Math.min(15, (p.items || []).length);
  return score;
}

function sfBuildExport(month, includeLegacy) {
  const headers = [], splits = [];
  const resolveAcc = tag => (typeof flAccountFor === 'function' ? flAccountFor(tag) : '') || '';
  const resolveCo = tag => (typeof flCostObjectFor === 'function' ? flCostObjectFor(tag) : '') || '';
  const candidates = [...(state.purchases || [])]
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .filter(p => {
      if (month && String(p.date).slice(0, 7) !== month) return false;
      if (!sfIsEmberStashEligible(p)) return false;
      if (!p.header && !includeLegacy && !(p.items || []).some(it => it && it.consumptionType === 'DIRECT_FOOD')) return false;
      return true;
    });
  // Dubletten (gleiches Datum + Händler + Betrag) auf den besten Datensatz reduzieren
  const deduped = [];
  const byDupKey = new Map();
  candidates.forEach(p => {
    const k = sfPurchaseDupKey(p);
    if (!k) { deduped.push(p); return; }
    const prevIdx = byDupKey.get(k);
    if (prevIdx === undefined) {
      byDupKey.set(k, deduped.length);
      deduped.push(p);
    } else if (sfPurchaseRank(p) > sfPurchaseRank(deduped[prevIdx])) {
      deduped[prevIdx] = p;
    }
  });
  deduped.forEach(p => {
    const src = p.header ? { header: p.header, splits: p.splits || [] } : sfDerive(p);
    const hasCustom = Array.isArray(p.finAllocations) && p.finAllocations.length > 0;
    const activeSplits = hasCustom ? p.finAllocations : src.splits;
    headers.push({
      ...src.header,
      tip_amount: Math.max(0, invRound(Number(p.tip_amount ?? p.tipAmount ?? (src.header && src.header.tip_amount)) || 0, 2)),
      linkedAssetIds: (state.sportAssets || []).filter(a => a.receiptId === p.id).map(a => a.id),
      linkedRecordIds: sfRecordsFor(p.id).map(r => r.id),
      tagged: !!p.header,
      hasCustomAlloc: hasCustom,
      splitCount: activeSplits.length
    });
    activeSplits.forEach((s, i) => {
      const tag = s.accountTag || 'OTHER';
      const gross = invRound(Number(s.grossAmount) || 0, 2);
      const rate = s.taxRate === undefined || s.taxRate === '' ? null : s.taxRate;
      const net = s.netAmount !== undefined && s.netAmount !== null ? invRound(Number(s.netAmount) || 0, 2) : (rate === null ? gross : invRound(gross / (1 + Number(rate) / 100), 2));
      splits.push({
        id: `${p.id}:${i}`,
        receiptId: p.id,
        accountTag: tag,
        accountId: s.accountId || resolveAcc(tag),
        costObjectId: s.costObjectId !== undefined ? (s.costObjectId || '') : resolveCo(tag),
        grossAmount: gross,
        netAmount: net,
        taxRate: rate,
        description: s.description || '',
        ...(Array.isArray(s.lineItemIndices) && s.lineItemIndices.length ? { lineItemIndices: [...s.lineItemIndices] } : {}),
        ...(s.needsCostAssignment || (tag === 'DIRECT_FOOD' && !s.costObjectId) ? { needsCostAssignment: true } : {})
      });
    });
  });
  return { headers, splits };
}

function sfCsv(rows, cols) {
  const q = v => { const s = v === null || v === undefined ? '' : (Array.isArray(v) ? v.join('|') : String(v)); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return [cols.join(','), ...rows.map(r => cols.map(c => q(r[c])).join(','))].join('\r\n');
}

function sfDownload(name, text, mime) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function sfExportDo(kind) {
  const ex = sfBuildExport(sfExportMonth, sfExportLegacy);
  if (!ex.headers.length) { showToast('Keine Bons im gewählten Zeitraum.'); return; }
  const tag = sfExportMonth || 'alle';
  if (kind === 'json') sfDownload(`ember-belege-${tag}.json`, JSON.stringify({ exportedAt: new Date().toISOString(), receipt_headers: ex.headers, receipt_splits: ex.splits }, null, 2), 'application/json');
  else if (kind === 'headers') sfDownload(`receipt_headers-${tag}.csv`, sfCsv(ex.headers, ['id', 'merchant', 'date', 'totalAmount', 'tip_amount', 'currency', 'imageRef', 'linkedAssetIds', 'linkedRecordIds']), 'text/csv');
  else sfDownload(`receipt_splits-${tag}.csv`, sfCsv(ex.splits, ['id', 'receiptId', 'accountTag', 'accountId', 'costObjectId', 'grossAmount', 'netAmount', 'taxRate', 'description']), 'text/csv');
}

const SF_SQL = `-- Tabellen für die Finanz-App (Schema-Vorschlag, RLS-Policy an fuel_sync anpassen)
create table if not exists public.receipt_headers (
  sync_key text not null, id text not null,
  merchant text, receipt_date date, total_amount numeric(10,2), tip_amount numeric(10,2) default 0, currency text default 'EUR', image_ref text,
  linked_asset_ids jsonb, linked_record_ids jsonb, updated_at timestamptz default now(),
  primary key (sync_key, id));
create table if not exists public.receipt_splits (
  sync_key text not null, id text not null, receipt_id text not null,
  account_tag text, gross_amount numeric(10,2), net_amount numeric(10,2), tax_rate numeric(5,2),
  primary key (sync_key, id));
alter table public.receipt_headers enable row level security;
alter table public.receipt_splits enable row level security;
create policy rh_sync on public.receipt_headers
  using (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'))
  with check (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'));
create policy rs_sync on public.receipt_splits
  using (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'))
  with check (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'));
-- Bankabbuchung matchen (Betrag + Datum ±3 Tage), Beispiel:
-- select h.*, (select json_agg(s) from receipt_splits s where s.sync_key = h.sync_key and s.receipt_id = h.id) as splits
--   from receipt_headers h where h.total_amount = :betrag and h.receipt_date between :datum::date - 3 and :datum::date + 3;`;

function sfCopySql() {
  const done = () => showToast(typeof t === 'function' ? t('fe.sqlCopied') : 'SQL-Schema kopiert');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(SF_SQL).then(done, () => sfDownload('finance-schema.sql', SF_SQL, 'text/plain'));
  else sfDownload('finance-schema.sql', SF_SQL, 'text/plain');
}

function sfPushConfirm() {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const ex = sfBuildExport(sfExportMonth, sfExportLegacy);
  if (!ex.headers.length) { showToast(_t('fe.noReceiptsPeriod')); return; }
  const cfg = typeof getSyncConfig === 'function' ? getSyncConfig() : null;
  if (!cfg || !cfg.syncKey) { showToast(_t('fe.noSyncKey')); return; }
  showConfirmDialog({
    title: _t('fe.pushTitle'),
    message: _t('fe.pushMsg', { h: ex.headers.length, s: ex.splits.length }),
    detail: _t('fe.pushDetail'),
    confirmLabel: _t('fe.send'),
    onConfirm: () => sfPush(ex, cfg)
  });
}

async function sfPush(ex, cfg) {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const base = cfg.url.replace(/\/$/, '') + '/rest/v1/';
  const post = async (table, rows) => {
    const res = await fetch(`${base}${table}?on_conflict=sync_key,id`, {
      method: 'POST',
      headers: buildSyncHeaders(cfg, { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify(rows)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(res.status === 404 ? _t('fe.missingTable', { t: table }) : (err.message || `HTTP ${res.status}`));
    }
  };
  try {
    showToast(_t('fe.sending'));
    await post('receipt_headers', ex.headers.map(h => ({ sync_key: cfg.syncKey, id: h.id, merchant: h.merchant, receipt_date: h.date, total_amount: h.totalAmount, currency: h.currency, image_ref: h.imageRef || '', linked_asset_ids: h.linkedAssetIds, linked_record_ids: h.linkedRecordIds, updated_at: new Date().toISOString() })));
    await post('receipt_splits', ex.splits.map(s => ({ sync_key: cfg.syncKey, id: s.id, receipt_id: s.receiptId, account_tag: s.accountTag, gross_amount: s.grossAmount, net_amount: s.netAmount, tax_rate: s.taxRate })));
    showToast(_t('fe.sentCount', { n: ex.headers.length }));
  } catch (e) {
    showToast(_t('fe.sendErr', { err: e && e.message ? e.message : 'Fehler' }));
  }
}

function sfOpenExportModal() {
  const finOn = typeof isModuleEnabled === 'function' ? (isModuleEnabled('finance') || isModuleEnabled('co2')) : false;
  if (!finOn && !saEnabled()) return;
  const curMonth = sfCurrentMonthStr();
  sfExportMonth = curMonth;
  sfExportStatus = 'unbooked';
  sfExportHideZero = true;
  sfExportTab = 'receipts';
  sfAllocEdit = sfAllocEmptyState();
  // Konsistenz mit Kachel-Badge: Falls der aktuelle Monat keine offenen/unvollständigen Bons hat,
  // aber andere Monate noch Aufmerksamkeit brauchen, automatisch „Alle Monate“ vorauswählen.
  if (typeof flSummarizeExportStatus === 'function') {
    const curSum = flSummarizeExportStatus(sfBuildExport(curMonth, sfExportLegacy));
    if (curSum.openAttention === 0) {
      const allSum = flSummarizeExportStatus(sfBuildExport('', sfExportLegacy));
      if (allSum.openAttention > 0) {
        sfExportMonth = '';
        if (allSum.pendingBooking === 0 && allSum.incompleteSplits > 0) sfExportStatus = 'all';
      }
    }
  }
  if (typeof flSession === 'function' && flSession() && typeof flSyncStatus === 'function' && typeof flState !== 'undefined' && !flState.statusLoaded && !flState.syncingStatus) {
    setTimeout(() => flSyncStatus(true).catch(() => {}), 0);
  }
  sfRenderExport();
}

function sfBuildLockedLines(p) {
  const snap = (p && p.finStashSnapshot && Array.isArray(p.finStashSnapshot.items)) ? p.finStashSnapshot.items : null;
  if (snap && snap.length) {
    return snap.map(it => ({
      accountTag: 'OTHER',
      accountId: String(it.account_id || it.accountId || ''),
      costObjectId: String(it.cost_object_id || it.costObjectId || ''),
      grossAmount: invRound(Number(it.amount) || 0, 2),
      taxRate: null,
      description: String(it.description || '').trim(),
      lineItemIndices: [],
      _fromStashSnapshot: true
    }));
  }
  if (Array.isArray(p.finAllocations) && p.finAllocations.length) {
    const receiptItems = sfGetReceiptLineItems(p);
    return p.finAllocations.map(l => ({
      ...l,
      lineItemIndices: Array.isArray(l.lineItemIndices)
        ? [...new Set(l.lineItemIndices.map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < receiptItems.length))]
        : []
    }));
  }
  const src = p.header ? (p.splits || []) : sfDerive(p).splits;
  return (src.length ? src : [{ accountTag: 'OTHER', grossAmount: invRound(Number(p.totalAmount) || 0, 2), taxRate: null }]).map(s => {
    const tag = s.accountTag || 'OTHER';
    return {
      accountTag: tag,
      accountId: s.accountId || (typeof flAccountFor === 'function' ? flAccountFor(tag) : ''),
      costObjectId: s.costObjectId !== undefined ? (s.costObjectId || '') : (typeof flCostObjectFor === 'function' ? flCostObjectFor(tag) : ''),
      grossAmount: invRound(Number(s.grossAmount) || 0, 2),
      taxRate: s.taxRate ?? null,
      description: String(s.description || '').trim(),
      lineItemIndices: []
    };
  });
}

function sfRefreshAllocIfOpen() {
  if (!sfAllocEdit || !sfAllocEdit.id) return;
  const p = (state.purchases || []).find(x => x && x.id === sfAllocEdit.id);
  if (!p || !p.finDocId) return;
  sfAllocEdit.lines = sfBuildLockedLines(p);
  if (typeof sfRenderExport === 'function') sfRenderExport();
}

function sfOpenAlloc(id) {
  const p = (state.purchases || []).find(x => x && x.id === id);
  if (!p) return;
  const receiptItems = sfGetReceiptLineItems(p);
  if (p.finDocId) {
    sfAllocEdit = {
      ...sfAllocEmptyState(),
      id,
      lines: sfBuildLockedLines(p)
    };
    sfRenderExport();
    return;
  }
  if (Array.isArray(p.finAllocations) && p.finAllocations.length) {
    sfAllocEdit = {
      ...sfAllocEmptyState(),
      id,
      lines: p.finAllocations.map(l => ({
        ...l,
        lineItemIndices: Array.isArray(l.lineItemIndices)
          ? [...new Set(l.lineItemIndices.map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < receiptItems.length))]
          : []
      }))
    };
  } else {
    const src = p.header ? (p.splits || []) : sfDerive(p).splits;
    const lines = (src.length ? src : [{ accountTag: 'OTHER', grossAmount: invRound(Number(p.totalAmount) || 0, 2), taxRate: null }]).map(s => {
      const tag = s.accountTag || 'OTHER';
      return {
        accountTag: tag,
        accountId: s.accountId || (typeof flAccountFor === 'function' ? flAccountFor(tag) : ''),
        costObjectId: typeof flCostObjectFor === 'function' ? flCostObjectFor(tag) : '',
        grossAmount: invRound(Number(s.grossAmount) || 0, 2),
        taxRate: s.taxRate ?? null,
        description: s.description || '',
        lineItemIndices: []
      };
    });
    if (receiptItems.length) {
      receiptItems.forEach(it => {
        const matchLine = lines.find(l => l.accountTag === it.accountTag) || (lines.length === 1 && lines[0].accountTag === 'OTHER' ? lines[0] : null);
        if (matchLine) matchLine.lineItemIndices.push(it.idx);
      });
    }
    sfAllocEdit = { ...sfAllocEmptyState(), id, lines };
    sfAllocRunPrefilter(p);
  }
  sfRenderExport();
}

function sfAllocUpdateSum(totalAmount) {
  const sum = invRound((sfAllocEdit.lines || []).reduce((s, l) => s + (Number(l.grossAmount) || 0), 0), 2);
  const diff = invRound(totalAmount - sum, 2);
  const el = document.getElementById('sfAllocSumInfo');
  const saveBtn = document.getElementById('sfAllocSaveBtn');
  if (el) {
    const ok = Math.abs(diff) < 0.01;
    el.className = `text-[11px] font-semibold ${ok ? 'text-cyan-300' : 'text-cyan-300'}`;
    el.textContent = ok
      ? (typeof t === 'function' ? t('fe.sumOk', { s: invEur(sum) }) : `Summe: ${invEur(sum)} ✓`)
      : (typeof t === 'function' ? t('fe.sumDiff', { s: invEur(sum), sgn: diff > 0 ? '+' : '', d: invEur(diff) }) : `Summe: ${invEur(sum)} · Differenz: ${diff > 0 ? '+' : ''}${invEur(diff)}`);
  }
  if (saveBtn) saveBtn.disabled = Math.abs(diff) >= 0.01;
}

function sfAllocSet(idx, field, val, totalAmount) {
  const line = sfAllocEdit.lines && sfAllocEdit.lines[idx];
  if (!line) return;
  if (field === 'grossAmount') {
    line.grossAmount = Number(val) || 0;
    if (totalAmount !== undefined) sfAllocUpdateSum(totalAmount);
    return;
  }
  if (field === 'description') {
    line.description = String(val || '');
    delete line._autoNote;
    return;
  }
  if (field === 'accountId') {
    delete line._autoApply;
  }
  line[field] = val;
}

function sfAllocOpenCoPicker(idx) {
  const line = sfAllocEdit.lines && sfAllocEdit.lines[idx];
  if (!line || typeof flOpenCoPicker !== 'function') return;
  flOpenCoPicker({
    mode: 'split',
    splitIdx: idx,
    tag: line.accountTag || 'OTHER',
    currentId: line.costObjectId || '',
    currentAccountId: line.accountId || '',
    showAccountSelect: true,
    title: typeof t === 'function' ? t('fe.allocPosTitle', { n: idx + 1 }) : `Kontierung Position ${idx + 1}`,
    onSelect: ({ costObjectId, accountId }) => {
      line.costObjectId = costObjectId || '';
      if (accountId) {
        delete line._autoApply;
        line.accountId = accountId;
      }
    }
  });
}

function sfAllocAddLine(totalAmount) {
  const sum = invRound((sfAllocEdit.lines || []).reduce((s, l) => s + (Number(l.grossAmount) || 0), 0), 2);
  const rest = invRound(totalAmount - sum, 2);
  sfAllocEdit.lines.push({
    accountTag: 'OTHER',
    accountId: typeof flAccountFor === 'function' ? flAccountFor('OTHER') : '',
    costObjectId: typeof flCostObjectFor === 'function' ? flCostObjectFor('OTHER') : '',
    grossAmount: Math.abs(rest) >= 0.01 ? rest : 0,
    taxRate: null,
    description: '',
    lineItemIndices: []
  });
  sfRenderExport();
}

function sfAllocRemoveLine(idx) {
  if (!sfAllocEdit.lines || sfAllocEdit.lines.length <= 1) return;
  sfAllocEdit.lines.splice(idx, 1);
  if (sfAllocEdit.openItemPickerIdx === idx) sfAllocEdit.openItemPickerIdx = null;
  else if (typeof sfAllocEdit.openItemPickerIdx === 'number' && sfAllocEdit.openItemPickerIdx > idx) sfAllocEdit.openItemPickerIdx--;
  if (sfAllocEdit.suggestions) {
    const nextSug = {};
    Object.keys(sfAllocEdit.suggestions).forEach(k => {
      const n = Number(k);
      if (n < idx) nextSug[n] = sfAllocEdit.suggestions[k];
      else if (n > idx) nextSug[n - 1] = sfAllocEdit.suggestions[k];
    });
    sfAllocEdit.suggestions = nextSug;
  }
  sfRenderExport();
}

function sfAllocFillRest(idx, totalAmount) {
  const lines = sfAllocEdit.lines || [];
  if (!lines[idx]) return;
  const others = invRound(lines.reduce((s, l, i) => i === idx ? s : s + (Number(l.grossAmount) || 0), 0), 2);
  lines[idx].grossAmount = invRound(totalAmount - others, 2);
  sfRenderExport();
}

function sfAllocToggleReceiptItems() {
  sfAllocEdit.showReceiptItems = !sfAllocEdit.showReceiptItems;
  sfRenderExport();
}

function sfAllocToggleItemPicker(idx) {
  sfAllocEdit.openItemPickerIdx = sfAllocEdit.openItemPickerIdx === idx ? null : idx;
  sfRenderExport();
}

function sfAllocToggleLineItem(splitIdx, itemIdx, checked) {
  const lines = sfAllocEdit.lines || [];
  const line = lines[splitIdx];
  if (!line) return;
  const p = (state.purchases || []).find(x => x && x.id === sfAllocEdit.id);
  const receiptItems = sfGetReceiptLineItems(p);
  if (!Array.isArray(line.lineItemIndices)) line.lineItemIndices = [];
  if (checked) {
    lines.forEach((other, oIdx) => {
      if (oIdx !== splitIdx && Array.isArray(other.lineItemIndices)) {
        other.lineItemIndices = other.lineItemIndices.filter(i => i !== itemIdx);
      }
    });
    if (!line.lineItemIndices.includes(itemIdx)) {
      line.lineItemIndices = [...line.lineItemIndices, itemIdx].sort((a, b) => a - b);
    }
  } else {
    line.lineItemIndices = line.lineItemIndices.filter(i => i !== itemIdx);
  }
  if (sfAllocEdit.copyNote && (!String(line.description || '').trim() || line._autoNote)) {
    const note = sfAllocBuildItemsNote(line, receiptItems);
    line.description = note;
    if (note) line._autoNote = true;
    else delete line._autoNote;
  }
  sfRenderExport();
}

function sfAllocUseItemsAmount(splitIdx) {
  const line = sfAllocEdit.lines && sfAllocEdit.lines[splitIdx];
  const p = (state.purchases || []).find(x => x && x.id === sfAllocEdit.id);
  if (!line || !p) return;
  const receiptItems = sfGetReceiptLineItems(p);
  const items = sfAllocLineItemsFor(line, receiptItems);
  if (!items.length) return;
  line.grossAmount = invRound(items.reduce((s, it) => s + (Number(it.totalPrice) || 0), 0), 2);
  sfRenderExport();
}

function sfAllocApplyItemsNote(splitIdx) {
  const line = sfAllocEdit.lines && sfAllocEdit.lines[splitIdx];
  const p = (state.purchases || []).find(x => x && x.id === sfAllocEdit.id);
  if (!line || !p) return;
  const note = sfAllocBuildItemsNote(line, sfGetReceiptLineItems(p));
  if (!note) return;
  line.description = note;
  line._autoNote = true;
  sfRenderExport();
}

function sfAllocToggleCopyNote(checked) {
  sfAllocEdit.copyNote = !!checked;
  if (sfAllocEdit.copyNote && sfAllocEdit.id) {
    const p = (state.purchases || []).find(x => x && x.id === sfAllocEdit.id);
    const receiptItems = sfGetReceiptLineItems(p);
    let updated = false;
    (sfAllocEdit.lines || []).forEach(line => {
      if (!String(line.description || '').trim()) {
        const note = sfAllocBuildItemsNote(line, receiptItems);
        if (note) {
          line.description = note;
          line._autoNote = true;
          updated = true;
        }
      }
    });
    if (updated) sfRenderExport();
  }
}

function sfAllocApplyToAll(sourceIdx, mode = 'all') {
  const lines = sfAllocEdit.lines || [];
  const src = lines[sourceIdx];
  if (!src || lines.length < 2) return;
  if (!src.accountId) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('fe.selectAccFirst') : 'Bitte zuerst ein Konto für diese Position wählen.');
    return;
  }
  if (typeof flValidateKontierung === 'function') {
    const chk = flValidateKontierung({ accountId: src.accountId, costObjectId: src.costObjectId });
    if (!chk.ok) {
      if (typeof showToast === 'function') showToast(chk.errors[0]);
      return;
    }
  }
  const snapshot = lines.map(sfCloneAllocLine);
  let changed = 0;
  lines.forEach((line, idx) => {
    if (idx === sourceIdx) return;
    if (mode === 'empty' && line.accountId) return;
    line.accountId = String(src.accountId || '');
    line.costObjectId = String(src.costObjectId || '');
    delete line._autoApply;
    if (sfAllocEdit.copyNote) {
      line.description = String(src.description || '');
    }
    changed++;
  });
  if (!changed) {
    if (typeof showToast === 'function') {
      showToast(mode === 'empty'
        ? (typeof t === 'function' ? t('fe.noEmptyPos') : 'Keine leeren Positionen vorhanden.')
        : (typeof t === 'function' ? t('fe.noOtherChanged') : 'Keine weiteren Positionen geändert.'));
    }
    return;
  }
  sfAllocEdit.prevLines = snapshot;
  sfRenderExport();
  if (typeof showToast === 'function') {
    const _t = typeof t === 'function' ? t : (k, p) => k;
    const noteHint = sfAllocEdit.copyNote ? _t('fe.noteHint') : '';
    showToast(_t('fe.appliedToOthers', { note: noteHint, n: changed, w: changed === 1 ? _t('fe.posSg') : _t('fe.posPl') }));
  }
}

function sfAllocUndoBulk() {
  if (!Array.isArray(sfAllocEdit.prevLines)) return;
  sfAllocEdit.lines = sfAllocEdit.prevLines.map(sfCloneAllocLine);
  sfAllocEdit.prevLines = null;
  sfRenderExport();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('fe.bulkUndone') : '↺ Übernahme rückgängig gemacht');
}

const SF_FORBIDDEN_SUMMARY_ACCOUNTS = new Set(['1000', '1100', '1300', '1400', '1500', '1900', '2000', '2100', '4300', '4400', '4500', '4600', '4700']);

function sfAllocNormText(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9äöüß]+/g, ' ').trim();
}

function sfAllocTokens(s) {
  return sfAllocNormText(s).split(/\s+/).filter(w => w.length >= 3);
}

function sfAllocIsValidAccount(accId, validAccMap) {
  const id = String(accId || '').trim();
  if (!id || SF_FORBIDDEN_SUMMARY_ACCOUNTS.has(id)) return false;
  if (validAccMap && validAccMap.size && !validAccMap.has(id)) return false;
  if (typeof flValidateKontierung === 'function') {
    const chk = flValidateKontierung({ accountId: id });
    if (!chk.ok) return false;
  }
  return true;
}

function sfAllocResolveCoId(rawCo, validCoMap, costObjs) {
  const v = String(rawCo || '').trim();
  if (!v) return '';
  if (validCoMap.has(v)) return v;
  const byCode = (costObjs || []).find(o => String(o.code || '').toLowerCase() === v.toLowerCase());
  return byCode && validCoMap.has(String(byCode.id)) ? String(byCode.id) : '';
}

async function sfAllocCollectHistory(currentPurchase, validAccMap, validCoMap) {
  const entries = [];
  const curId = currentPurchase?.id;
  const curMerchant = sfAllocNormText((currentPurchase?.header && currentPurchase.header.merchant) || currentPurchase?.store || '');

  (state.purchases || []).forEach(hp => {
    if (!hp || hp.id === curId || sfIsPurchaseExcluded(hp)) return;
    const merchant = String((hp.header && hp.header.merchant) || hp.store || '').trim();
    const mNorm = sfAllocNormText(merchant);
    const sameMerchant = Boolean(curMerchant && mNorm && (mNorm === curMerchant || mNorm.includes(curMerchant) || curMerchant.includes(mNorm)));
    if (Array.isArray(hp.finAllocations) && hp.finAllocations.length) {
      hp.finAllocations.forEach(a => {
        if (!sfAllocIsValidAccount(a.accountId, validAccMap)) return;
        entries.push({
          merchant,
          date: hp.date || '',
          accountId: String(a.accountId),
          costObjectId: validCoMap.has(String(a.costObjectId || '')) ? String(a.costObjectId) : '',
          amount: Number(a.grossAmount) || 0,
          note: String(a.description || '').trim(),
          tag: a.accountTag || '',
          sameMerchant,
          weight: sameMerchant ? 4 : 1
        });
      });
    }
  });

  if (typeof flSession === 'function' && flSession() && typeof flRest === 'function') {
    try {
      const docs = await flRest('fin_documents?select=id,doc_date,total_amount,status,fin_merchants(name),fin_document_items(account_id,cost_object_id,amount,description)&status=neq.reversed&order=doc_date.desc&limit=120');
      if (Array.isArray(docs)) {
        docs.forEach(d => {
          const merchant = String(d.fin_merchants?.name || '').trim();
          const mNorm = sfAllocNormText(merchant);
          const sameMerchant = Boolean(curMerchant && mNorm && (mNorm === curMerchant || mNorm.includes(curMerchant) || curMerchant.includes(mNorm)));
          (d.fin_document_items || []).forEach(it => {
            const accId = String(it.account_id || '');
            if (!sfAllocIsValidAccount(accId, validAccMap)) return;
            entries.push({
              merchant,
              date: d.doc_date || '',
              accountId: accId,
              costObjectId: validCoMap.has(String(it.cost_object_id || '')) ? String(it.cost_object_id) : '',
              amount: Math.abs(Number(it.amount) || 0),
              note: String(it.description || '').trim(),
              tag: '',
              sameMerchant,
              weight: sameMerchant ? 4 : 1
            });
          });
        });
      }
    } catch (e) {
      // Optionaler Stash-Verlauf: bei Offline/Timeout still auf lokalen Verlauf zurückfallen
    }
  }

  return entries
    .sort((a, b) => (b.weight - a.weight) || String(b.date).localeCompare(String(a.date)))
    .slice(0, 40);
}

function sfAllocCollectLocalHistory(currentPurchase, validAccMap) {
  const entries = [];
  const curId = currentPurchase?.id;
  const curMerchant = sfAllocNormText((currentPurchase?.header && currentPurchase.header.merchant) || currentPurchase?.store || '');

  (state.purchases || []).forEach(hp => {
    if (!hp || hp.id === curId || sfIsPurchaseExcluded(hp)) return;
    const merchant = String((hp.header && hp.header.merchant) || hp.store || '').trim();
    const mNorm = sfAllocNormText(merchant);
    const sameMerchant = Boolean(curMerchant && mNorm && (mNorm === curMerchant || mNorm.includes(curMerchant) || curMerchant.includes(mNorm)));
    if (Array.isArray(hp.finAllocations) && hp.finAllocations.length) {
      hp.finAllocations.forEach(a => {
        if (!sfAllocIsValidAccount(a.accountId, validAccMap)) return;
        entries.push({
          merchant,
          date: hp.date || '',
          accountId: String(a.accountId),
          amount: Number(a.grossAmount) || 0,
          note: String(a.description || '').trim(),
          tag: a.accountTag || '',
          sameMerchant,
          weight: sameMerchant ? 4 : 1
        });
      });
    }
  });
  return entries;
}

function sfAllocEvaluateHistoryForLine(p, line, history, validAccMap, receiptItems) {
  const itemsList = Array.isArray(receiptItems) ? receiptItems : sfGetReceiptLineItems(p);
  const assignedItems = sfAllocLineItemsFor(line, itemsList);
  const assignedText = assignedItems.map(it => `${it.name} ${it.rawName}`).join(' ');
  const noteLow = sfAllocNormText(`${line.description || ''} ${assignedText}`);
  const isDeposit = !(p && p.isAwayOrGastro) && !line.depositSuppressed && (line.accountTag === 'DEPOSIT' || assignedItems.some(it => it.isDeposit) || /\bpfand\b|leergut/.test(noteLow));
  if (isDeposit && sfAllocIsValidAccount('1320', validAccMap)) {
    const acc = validAccMap.get('1320');
    const _t = typeof t === 'function' ? t : (k, p) => k;
    return {
      autoApply: true,
      accountId: '1320',
      reason: _t('fe.depositRule', { name: acc ? acc.name : _t('fe.depositCredit') }),
      source: _t('fe.srcRule')
    };
  }

  const lineTokens = new Set(sfAllocTokens(`${line.description || ''} ${assignedText} ${line.accountTag || ''}`));
  const relevant = history.filter(h => {
    if (!sfAllocIsValidAccount(h.accountId, validAccMap)) return false;
    if (h.sameMerchant) return true;
    const hTokens = sfAllocTokens(`${h.note || ''} ${h.merchant || ''}`);
    return hTokens.some(t => lineTokens.has(t));
  });

  const merchantMatches = relevant.filter(h => h.sameMerchant);
  const pool = merchantMatches.length ? merchantMatches : relevant;
  const totalRelevantCount = pool.length;
  if (totalRelevantCount === 0) return null;

  const counts = new Map();
  pool.forEach(h => {
    counts.set(h.accountId, (counts.get(h.accountId) || 0) + 1);
  });

  let topAccountId = '';
  let topCount = 0;
  counts.forEach((cnt, accId) => {
    if (cnt > topCount) {
      topCount = cnt;
      topAccountId = accId;
    }
  });

  if (!topAccountId || !sfAllocIsValidAccount(topAccountId, validAccMap)) return null;
  const share = topCount / totalRelevantCount;
  const pct = Math.round(share * 100);
  const acc = validAccMap.get(topAccountId);
  const accLabel = `${topAccountId}${acc ? ' ' + acc.name : ''}`;
  const isUnambiguous = topCount >= 2 && share >= 0.80;

  return {
    autoApply: isUnambiguous,
    accountId: topAccountId,
    reason: isUnambiguous
      ? `${pct} % · ${topCount}/${totalRelevantCount} (${p?.store || 'Historie'}) → ${accLabel}`
      : (topCount < 2 ? `${topCount}× Treffer (Chip)` : `${pct} % · ${topCount}/${totalRelevantCount}`),
    source: 'Historie'
  };
}

function sfAllocRunPrefilter(p) {
  if (!p || p.finDocId) return;
  const accounts = typeof flAllAllocatableAccounts === 'function' ? flAllAllocatableAccounts() : [];
  const validAccMap = new Map(accounts.filter(a => !SF_FORBIDDEN_SUMMARY_ACCOUNTS.has(String(a.id))).map(a => [String(a.id), a]));
  if (!validAccMap.size) return;

  const history = sfAllocCollectLocalHistory(p, validAccMap);
  const receiptItems = sfGetReceiptLineItems(p);
  const lines = sfAllocEdit.lines || [];
  lines.forEach((line, idx) => {
    if (!line || line.accountId || line._autoApplyLocked) return;
    const res = sfAllocEvaluateHistoryForLine(p, line, history, validAccMap, receiptItems);
    if (!res) return;
    if (res.autoApply) {
      line._autoApply = {
        previousAccount: String(line.accountId || ''),
        autoAppliedAccount: res.accountId,
        sourceReason: res.reason
      };
      line.accountId = res.accountId;
    } else {
      sfAllocEdit.suggestions[idx] = {
        accountId: res.accountId,
        reason: res.reason,
        source: res.source
      };
    }
  });
}

function sfAllocUndoAutoApply(idx) {
  const line = sfAllocEdit.lines && sfAllocEdit.lines[idx];
  if (!line || !line._autoApply) return;
  line.accountId = String(line._autoApply.previousAccount || '');
  delete line._autoApply;
  line._autoApplyLocked = true;
  sfRenderExport();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('fe.autoUndone', { n: idx + 1 }) : `↺ Auto-Kontierung für Position ${idx + 1} zurückgenommen`);
}

function sfAllocMatchHistory(p, lines, history, validAccMap, receiptItems) {
  const itemsList = Array.isArray(receiptItems) ? receiptItems : sfGetReceiptLineItems(p);
  const out = {};
  lines.forEach((line, idx) => {
    if (!line || line.accountId || line._autoApply) return;
    const res = sfAllocEvaluateHistoryForLine(p, line, history, validAccMap, itemsList);
    if (!res) return;
    out[idx] = {
      accountId: res.accountId,
      reason: res.reason,
      source: res.source
    };
  });
  return out;
}

async function sfAllocSuggestWithAi(id) {
  const p = (state.purchases || []).find(x => x && x.id === id);
  if (!p || sfAllocEdit.id !== id || sfAllocEdit.aiLoading) return;
  const accounts = typeof flAllAllocatableAccounts === 'function' ? flAllAllocatableAccounts() : [];
  const validAccMap = new Map(accounts.filter(a => !SF_FORBIDDEN_SUMMARY_ACCOUNTS.has(String(a.id))).map(a => [String(a.id), a]));

  if (!validAccMap.size) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('fe.loginForAccounts') : 'Bitte zuerst bei Stash anmelden, um Konten zu laden.');
    return;
  }

  const lines = sfAllocEdit.lines || [];
  const openPositions = lines
    .map((l, idx) => ({ l, idx }))
    .filter(({ l }) => l && !l.accountId && !l._autoApply);

  if (!openPositions.length) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('fe.allAllocated') : 'Alle Positionen sind bereits kontiert.');
    return;
  }

  sfAllocEdit.aiLoading = true;
  sfRenderExport();

  try {
    const history = await sfAllocCollectHistory(p, validAccMap, new Map());
    if (sfAllocEdit.id !== id) return;

    const receiptItems = sfGetReceiptLineItems(p);
    const fallbackSuggestions = sfAllocMatchHistory(p, lines, history, validAccMap, receiptItems);
    const apiKey = typeof GEMINI_KEY_STORAGE !== 'undefined' ? (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim() : '';

    if (!apiKey || typeof invCallGemini !== 'function') {
      sfAllocEdit.suggestions = { ...(sfAllocEdit.suggestions || {}), ...fallbackSuggestions };
      const cnt = Object.keys(fallbackSuggestions).length;
      if (typeof showToast === 'function') {
        const _t = typeof t === 'function' ? t : (k, p) => k;
        showToast(cnt
          ? _t('fe.noGeminiHist', { n: cnt, w: cnt === 1 ? _t('fe.sugSg') : _t('fe.sugPl') })
          : _t('fe.noGeminiNoHist'));
      }
      return;
    }

    const promptPayload = {
      receipt: {
        date: p.date || '',
        merchant: (p.header && p.header.merchant) || p.store || 'Bon',
        totalAmount: invRound(Number(p.totalAmount) || 0, 2),
        itemsHint: receiptItems.slice(0, 30).map(it => ({
          idx: it.idx,
          name: it.name,
          price: it.totalPrice,
          accountTag: it.accountTag,
          isDeposit: it.isDeposit
        }))
      },
      positions: openPositions.map(({ l, idx }) => ({
        idx,
        grossAmount: Number(l.grossAmount) || 0,
        accountTag: l.accountTag || '',
        description: l.description || '',
        assignedItems: sfAllocLineItemsFor(l, receiptItems).map(it => ({
          name: it.name,
          price: it.totalPrice,
          isDeposit: it.isDeposit
        }))
      })),
      allowedAccounts: [...validAccMap.values()].map(a => ({ id: String(a.id), name: a.name })),
      recentHistory: history.slice(0, 20).map(h => ({
        merchant: h.merchant,
        date: h.date,
        accountId: h.accountId,
        amount: h.amount,
        note: h.note
      }))
    };

    const schema = {
      type: 'object',
      properties: {
        suggestions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              idx: { type: 'integer' },
              accountId: { type: 'string' },
              reason: { type: 'string' },
              source: { type: 'string' },
              description: { type: 'string' }
            },
            required: ['idx', 'accountId', 'reason', 'source']
          }
        }
      },
      required: ['suggestions']
    };

    const prompt = [
      'Du bist Buchhaltungsassistent für Stash (Doppelte Buchführung, SKR-nah).',
      'Schlage für jede offene Position in "positions" ausschließlich ein passendes bebuchbares Sachkonto aus "allowedAccounts" vor.',
      'Regeln:',
      '1. Verwende AUSSCHLIESSLICH Konto-IDs aus "allowedAccounts". Niemals Sammelkonten (1000, 1100, 1300, 1400, 1500, 1900, 2000, 2100, 4300, 4400, 4500, 4600, 4700).',
      '2. Pfand/Einlagen über Konto 1320 (falls in allowedAccounts vorhanden).',
      '3. Kostenstellen und Innenaufträge werden manuell gepflegt und dürfen nicht vorgeschlagen werden.',
      '4. Bevorzuge konsistente Treffer aus "recentHistory" (gleicher Händler/ähnlicher Text/Betrag) und setze dann source="Historie", sonst source="KI".',
      '5. Halte "reason" kurz auf Deutsch (max. 65 Zeichen, z. B. "Ähnliche Buchung: Chuan Garden → 4510 Essen").',
      '6. Nutze "assignedItems" / "itemsHint" als Grundlage und gib optional "description" als kurzen Verwendungszweck (Artikelstichworte, max. 70 Zeichen) zurück.',
      JSON.stringify(promptPayload)
    ].join('\n');

    const res = await invCallGemini(apiKey, [{ text: prompt }], schema, null, { temperature: 0.1, timeoutMs: 20000 });
    if (sfAllocEdit.id !== id) return;

    const openIdxSet = new Set(openPositions.map(x => x.idx));
    const validated = { ...(sfAllocEdit.suggestions || {}), ...fallbackSuggestions };
    let rejectedCount = 0;
    (Array.isArray(res?.suggestions) ? res.suggestions : []).forEach(item => {
      const idx = Number(item?.idx);
      if (!Number.isInteger(idx) || !openIdxSet.has(idx)) return;
      const accId = String(item.accountId || '').trim();
      if (!sfAllocIsValidAccount(accId, validAccMap)) {
        rejectedCount++;
        return;
      }
      validated[idx] = {
        accountId: accId,
        reason: String(item.reason || '').trim().slice(0, 90) || `Vorschlag → ${accId}`,
        source: item.source === 'Historie' ? 'Historie' : 'KI',
        ...(item.description ? { description: String(item.description).trim().slice(0, 90) } : {})
      };
    });

    sfAllocEdit.suggestions = validated;
    const count = openPositions.filter(({ idx }) => Boolean(validated[idx])).length;
    if (typeof showToast === 'function') {
      const _t = typeof t === 'function' ? t : (k, p) => k;
      if (rejectedCount && !count) showToast(_t('fe.aiInvalidAccs'));
      else if (count) showToast(_t('fe.aiLoaded', { n: count, w: count === 1 ? _t('fe.sugSg') : _t('fe.sugPl') }));
      else showToast(_t('fe.aiNone'));
    }
  } catch (err) {
    if (sfAllocEdit.id !== id) return;
    const fallbackSuggestions = sfAllocMatchHistory(p, sfAllocEdit.lines || [], await sfAllocCollectHistory(p, validAccMap, new Map()).catch(() => []), validAccMap);
    sfAllocEdit.suggestions = { ...(sfAllocEdit.suggestions || {}), ...fallbackSuggestions };
    const cnt = Object.keys(fallbackSuggestions).length;
    if (typeof showToast === 'function') {
      const _t = typeof t === 'function' ? t : (k, p) => k;
      showToast(cnt
        ? _t('fe.aiErrHist', { n: cnt, w: cnt === 1 ? _t('fe.sugSg') : _t('fe.sugPl') })
        : _t('fe.aiErr', { err: err?.message || 'Error' }));
    }
  } finally {
    if (sfAllocEdit.id === id) sfAllocEdit.aiLoading = false;
    sfRenderExport();
  }
}

function sfAllocApplySuggestion(idx) {
  const line = sfAllocEdit.lines && sfAllocEdit.lines[idx];
  const sug = sfAllocEdit.suggestions && sfAllocEdit.suggestions[idx];
  if (!line || !sug) return;
  sfAllocEdit.prevLines = sfAllocEdit.lines.map(sfCloneAllocLine);
  line.accountId = String(sug.accountId || '');
  if (sug.description && !String(line.description || '').trim()) {
    line.description = sug.description;
  }
  delete line._autoApply;
  delete sfAllocEdit.suggestions[idx];
  sfRenderExport();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('fe.sugApplied', { n: idx + 1 }) : `✓ Sachkonto für Position ${idx + 1} übernommen`);
}

function sfAllocApplyAllSuggestions() {
  const lines = sfAllocEdit.lines || [];
  const sugs = sfAllocEdit.suggestions || {};
  const snapshot = lines.map(sfCloneAllocLine);
  let applied = 0;
  lines.forEach((line, idx) => {
    const sug = sugs[idx];
    if (!sug || line.accountId) return;
    line.accountId = String(sug.accountId || '');
    if (sug.description && !String(line.description || '').trim()) {
      line.description = sug.description;
    }
    delete line._autoApply;
    delete sugs[idx];
    applied++;
  });
  if (!applied) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('fe.noOpenForSug') : 'Keine offenen Positionen für Vorschläge vorhanden.');
    return;
  }
  sfAllocEdit.prevLines = snapshot;
  sfRenderExport();
  if (typeof showToast === 'function') {
    const _t = typeof t === 'function' ? t : (k, p) => k;
    showToast(_t('fe.allSugApplied', { n: applied, w: applied === 1 ? _t('fe.posSg') : _t('fe.posPl') }));
  }
}

function sfAllocSave(id, totalAmount) {
  const p = (state.purchases || []).find(x => x && x.id === id);
  if (!p) return;
  const lines = (sfAllocEdit.lines || []).filter(l => Math.abs(Number(l.grossAmount) || 0) >= 0.005);
  const sum = invRound(lines.reduce((s, l) => s + (Number(l.grossAmount) || 0), 0), 2);
  if (Math.abs(totalAmount - sum) >= 0.01) {
    showToast(typeof t === 'function' ? t('fe.sumMustMatch', { s: invEur(sum), t: invEur(totalAmount) }) : `Summe (${invEur(sum)}) muss dem Bonbetrag (${invEur(totalAmount)}) entsprechen.`);
    return;
  }
  if (typeof flValidateKontierung === 'function') {
    for (const l of lines) {
      const chk = flValidateKontierung({ accountId: l.accountId, costObjectId: l.costObjectId });
      if (!chk.ok) {
        showToast(chk.errors[0]);
        return;
      }
    }
  }
  p.finAllocations = lines.map(l => {
    const gross = invRound(Number(l.grossAmount) || 0, 2);
    const rate = l.taxRate === undefined || l.taxRate === null || l.taxRate === '' ? null : Number(l.taxRate);
    const itemIndices = Array.isArray(l.lineItemIndices)
      ? [...new Set(l.lineItemIndices.map(Number).filter(n => Number.isInteger(n) && n >= 0))]
      : [];
    return {
      accountTag: l.accountTag || 'OTHER',
      accountId: String(l.accountId || ''),
      costObjectId: String(l.costObjectId || ''),
      grossAmount: gross,
      netAmount: rate === null ? gross : invRound(gross / (1 + rate / 100), 2),
      taxRate: rate,
      description: String(l.description || '').trim(),
      ...(itemIndices.length ? { lineItemIndices: itemIndices } : {})
    };
  });
  saveState();
  sfAllocEdit = sfAllocEmptyState();
  sfRenderExport();
}

function sfAllocReset(id) {
  const p = (state.purchases || []).find(x => x && x.id === id);
  if (p) { delete p.finAllocations; saveState(); }
  sfAllocEdit = sfAllocEmptyState();
  sfRenderExport();
}

function sfAllocCancel() {
  sfAllocEdit = sfAllocEmptyState();
  sfRenderExport();
}

function sfRemovePurchase(id, mode = 'exclude') {
  const p = (state.purchases || []).find(x => x && x.id === id);
  if (!p) return;
  const docIds = [...new Set([...(p.docId ? [p.docId] : []), ...(Array.isArray(p.materialDocIds) ? p.materialDocIds : [])])];
  if (typeof invDocFind === 'function' && typeof invReverseDocument === 'function') {
    docIds.map(invDocFind).filter(Boolean).forEach(dc => {
      if (!dc.isReversed) invReverseDocument(dc.docId, { save: false, label: typeof t === 'function' ? t('fe.revLabel', { id: dc.docId, store: p.store || '', date: p.date || '' }) : `Storno ${dc.docId}: Bon entfernt (${p.store || ''} ${p.date || ''})` });
    });
  }
  Object.keys(state.logs || {}).forEach(dk => {
    const lg = state.logs[dk];
    if (!lg || !Array.isArray(lg.entries)) return;
    const rem = lg.entries.filter(e => e && e.purchaseId === id);
    if (rem.length && typeof markDeletedId === 'function') rem.forEach(e => markDeletedId(e.id));
    lg.entries = lg.entries.filter(e => !(e && e.purchaseId === id));
  });
  if (typeof saOnPurchaseDeleted === 'function') saOnPurchaseDeleted(id);

  if (mode === 'delete') {
    state.purchases = (state.purchases || []).filter(x => x && x.id !== id);
    if (typeof flOnPurchaseDeleted === 'function') flOnPurchaseDeleted(p);
    if (typeof co2OnPurchaseDeleted === 'function') co2OnPurchaseDeleted(p);
    if (typeof markDeletedId === 'function') markDeletedId(id);
  } else {
    const nowIso = new Date().toISOString();
    p.excludedFromEmber = true;
    p.excludedAt = nowIso;
    p.deleted_at = nowIso;
    p.updatedAt = nowIso;
    if (typeof co2OnPurchaseDeleted === 'function') co2OnPurchaseDeleted(p);
  }
  if (sfAllocEdit && sfAllocEdit.id === id) sfAllocEdit = sfAllocEmptyState();
  saveState();
  if (typeof render === 'function') render();
  sfRenderExport();
  if (typeof showToast === 'function') {
    const _t = typeof t === 'function' ? t : (k) => k;
    showToast(mode === 'delete' ? _t('fe.receiptDeleted') : _t('fe.receiptExcluded'));
  }
}

function sfConfirmRemovePurchase(id) {
  const _t = typeof t === 'function' ? t : (k) => k;
  const p = (state.purchases || []).find(x => x && x.id === id);
  if (!p) return;
  const merchant = (p.header && p.header.merchant) || p.store || 'Bon';
  const info = `${p.date || ''} · ${merchant} · ${invEur(p.totalAmount)}`;
  const stashNote = p.finDocId ? _t('fe.rmStashNote') : _t('fe.rmLocalNote');
  showConfirmDialog({
    title: _t('fe.rmTitle'),
    message: info,
    detail: _t('fe.rmDetail') + stashNote,
    altLabel: _t('fe.excludeBtn'),
    confirmLabel: _t('fe.deleteFullBtn'),
    cancelLabel: _t('fe.cancel'),
    danger: true,
    onAlt: () => sfRemovePurchase(id, 'exclude'),
    onConfirm: () => sfRemovePurchase(id, 'delete')
  });
}

function sfDiscardFromQueue(id) {
  const _t = typeof t === 'function' ? t : (k) => k;
  const p = (state.purchases || []).find(x => x && x.id === id);
  if (!p) return false;
  if (p.finDocId && p.finStatus !== 'reversed') {
    if (typeof showToast === 'function') showToast(_t('fe.cantDiscardBooked'));
    return false;
  }
  const nowIso = new Date().toISOString();
  p.finSkipped = true;
  p.finSkippedAt = nowIso;
  p.updatedAt = nowIso;
  if (sfAllocEdit && sfAllocEdit.id === id) sfAllocEdit = sfAllocEmptyState();
  saveState();
  sfRenderExport();
  if (typeof showToast === 'function') showToast(_t('fe.removedQueue'));
  return true;
}

function sfRestoreToQueue(id) {
  const p = (state.purchases || []).find(x => x && x.id === id);
  if (!p) return false;
  p.finSkipped = false;
  delete p.finSkippedAt;
  p.updatedAt = new Date().toISOString();
  saveState();
  sfRenderExport();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('fe.restoredQueue') : '✓ Wieder in Stash-Sync-Queue eingereiht');
  return true;
}

function sfConfirmDiscardFromQueue(id) {
  const _t = typeof t === 'function' ? t : (k) => k;
  const p = (state.purchases || []).find(x => x && x.id === id);
  if (!p) return;
  if (p.finDocId && p.finStatus !== 'reversed') {
    if (typeof showToast === 'function') showToast(_t('fe.cantDiscardBooked'));
    return;
  }
  const merchant = (p.header && p.header.merchant) || p.store || 'Bon';
  const info = `${p.date || ''} · ${merchant} · ${invEur(p.totalAmount)}`;
  showConfirmDialog({
    title: _t('fe.discardTitle'),
    message: info,
    detail: _t('fe.discardDetail'),
    confirmLabel: _t('fe.discardBtn'),
    cancelLabel: _t('fe.cancel'),
    danger: true,
    onConfirm: () => sfDiscardFromQueue(id)
  });
}

function sfToggleMerchantGuardrail(enabled) {
  if (!state.settings) state.settings = {};
  state.settings.merchantGuardrailEnabled = !!enabled;
  saveState();
  sfRenderExport();
}

function sfSaveMerchantBlocklist(raw) {
  if (!state.settings) state.settings = {};
  const list = String(raw || '').split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);
  if (list.length) state.settings.emberMerchantBlocklist = list;
  else delete state.settings.emberMerchantBlocklist;
  saveState();
  sfRenderExport();
  if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('fe.guardrailSaved') : '✓ Händler-Guardrail gespeichert');
}

function sfRenderAllocEditor(p) {
  const total = invRound(Number(p.totalAmount) || 0, 2);
  const accounts = typeof flAllAllocatableAccounts === 'function' ? flAllAllocatableAccounts() : [];
  const costObjs = typeof flActiveCostObjects === 'function' ? flActiveCostObjects() : [];
  const loggedIn = typeof flSession === 'function' && !!flSession();
  const lines = sfAllocEdit.lines || [];
  const sum = invRound(lines.reduce((s, l) => s + (Number(l.grossAmount) || 0), 0), 2);
  const diff = invRound(total - sum, 2);
  const ok = Math.abs(diff) < 0.01;
  const inp = 'w-full bg-zinc-950 border border-border rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400/60';
  const coLabel = o => (typeof flCostObjectLabel === 'function' ? flCostObjectLabel(o) : (o.code || o.name || o.id));
  const locked = !!p.finDocId;
  const stEval = typeof flEvaluatePurchaseStatus === 'function' ? flEvaluatePurchaseStatus(p) : null;
  const receiptItems = sfGetReceiptLineItems(p);
  const itemOwnerMap = new Map();
  lines.forEach((l, sIdx) => {
    (Array.isArray(l && l.lineItemIndices) ? l.lineItemIndices : []).forEach(itIdx => {
      if (!itemOwnerMap.has(itIdx)) itemOwnerMap.set(itIdx, sIdx);
    });
  });
  const assignedCount = itemOwnerMap.size;
  const hasSnapshot = Boolean(stEval && stEval.hasStashSnapshot);
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const lockedIncompleteBanner = (locked && stEval && !stEval.splitsComplete)
    ? `<div class="rounded-xl bg-cyan-500/15 border border-cyan-500/35 px-2.5 py-2 text-[11px] text-cyan-200 space-y-1">
        <div class="font-semibold">${_t('fe.incompleteHdr')}</div>
        <div>${invEsc(stEval.incompleteReasons.join(' · ') || _t('fe.incompleteFallback'))}</div>
        ${loggedIn && typeof flSyncStatus === 'function' ? `<button type="button" onclick="flSyncStatus()" ${typeof flState !== 'undefined' && flState.syncingStatus ? 'disabled' : ''} class="text-[10px] text-sky-300 hover:text-sky-200 underline disabled:opacity-40">${typeof flState !== 'undefined' && flState.syncingStatus ? _t('fe.checking') : _t('fe.syncNowStash')}</button>` : ''}
      </div>`
    : '';
  const lockedSnapshotHint = (locked && loggedIn && !hasSnapshot && typeof flSyncStatus === 'function')
    ? `<div class="rounded-xl bg-zinc-950/70 border border-zinc-800 px-2.5 py-1.5 text-[10px] text-zinc-400 flex items-center justify-between gap-2">
        <span>${_t('fe.localStandHint')}</span>
        <button type="button" onclick="flSyncStatus()" ${typeof flState !== 'undefined' && flState.syncingStatus ? 'disabled' : ''} class="text-sky-300 hover:text-sky-200 underline shrink-0 disabled:opacity-40">${typeof flState !== 'undefined' && flState.syncingStatus ? _t('fe.checking') : _t('fe.syncStatus')}</button>
      </div>`
    : '';
  return `<div class="rounded-2xl bg-zinc-900/95 border border-sky-500/40 p-3 space-y-2.5">
    <div class="flex items-start justify-between gap-2">
      <div class="min-w-0">
        <div class="text-xs font-semibold text-white truncate">${_t('fe.allocTitle', { d: invEsc(p.date), s: invEsc(p.store || 'Bon') })}</div>
        <div class="text-[11px] text-zinc-400">${_t('fe.receiptTotal')} <span class="text-white font-semibold">${invEur(total)}</span>${locked ? ` · <span class="text-cyan-300">${_t('fe.lockedReadOnly')}</span>${stEval && stEval.label ? ` · <span class="text-zinc-300">${invEsc(stEval.label)}</span>` : ''}` : ''}</div>
      </div>
      <button type="button" onclick="sfAllocCancel()" class="text-[11px] text-zinc-400 hover:text-white shrink-0 px-2 py-1">${_t('fe.back')}</button>
    </div>
    ${lockedIncompleteBanner}
    ${lockedSnapshotHint}
    ${!loggedIn ? `<div class="text-[11px] text-cyan-300 bg-zinc-950/70 border border-cyan-500/30 rounded-xl p-2">${_t('fe.loginForCo')}</div>` : ''}
    ${receiptItems.length ? `<div class="rounded-xl bg-zinc-950/70 border border-zinc-800/90 overflow-hidden">
      <button type="button" onclick="sfAllocToggleReceiptItems()" class="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] text-zinc-300 hover:bg-zinc-900/80 transition">
        <span class="font-medium truncate">${_t('fe.receiptItemsHdr', { n: receiptItems.length, a: assignedCount })}</span>
        <span class="text-zinc-400 shrink-0">${sfAllocEdit.showReceiptItems ? '▴' : '▾'}</span>
      </button>
      ${sfAllocEdit.showReceiptItems ? `<div class="border-t border-zinc-800/80 max-h-36 overflow-y-auto divide-y divide-zinc-800/50 px-2.5 py-1">
        ${receiptItems.map(it => {
          const owner = itemOwnerMap.get(it.idx);
          const qtyTxt = it.quantity > 1 ? `${it.quantity}× ` : '';
          return `<div class="flex items-center justify-between gap-2 py-1 text-[10px]">
            <div class="flex items-center gap-1.5 min-w-0 flex-1">
              <span class="text-zinc-200 truncate" title="${invEsc(qtyTxt + it.name)}">${invEsc(qtyTxt + it.name)}</span>
              <span class="shrink-0 px-1 rounded ${it.isDeposit ? 'bg-cyan-500/20 text-cyan-300' : 'bg-zinc-800 text-zinc-400'}">${invEsc(sfAllocTagBadgeLabel(it))}</span>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              ${owner !== undefined ? `<span class="text-[9px] px-1 rounded bg-sky-500/20 text-sky-300 font-semibold">Pos. ${owner + 1}</span>` : `<span class="text-[9px] text-zinc-500">${_t('fe.open')}</span>`}
              <span class="font-mono ${it.totalPrice < 0 ? 'text-emerald-300' : 'text-zinc-200'}">${invEur(it.totalPrice)}</span>
            </div>
          </div>`;
        }).join('')}
      </div>` : ''}
    </div>` : ''}
    ${!locked ? `<div class="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-zinc-400">
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" onclick="sfAllocSuggestWithAi('${invEsc(p.id)}')" ${sfAllocEdit.aiLoading ? 'disabled' : ''} class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sky-500/40 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 font-semibold disabled:opacity-50 transition">
          ${sfAllocEdit.aiLoading ? `<span class="inline-block w-3 h-3 border-2 border-sky-300 border-t-transparent rounded-full animate-spin"></span><span>${_t('fe.aiChecking')}</span>` : `<span>${_t('fe.aiLoad')}</span>`}
        </button>
        ${lines.some((l, i) => !l.accountId && sfAllocEdit.suggestions && sfAllocEdit.suggestions[i]) ? `<button type="button" onclick="sfAllocApplyAllSuggestions()" class="px-2 py-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-semibold transition">${_t('fe.applyAllOpen')}</button>` : ''}
      </div>
      <div class="flex flex-wrap items-center gap-2">
        ${lines.length > 1 || receiptItems.length > 0 ? `<label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
          <input type="checkbox" ${sfAllocEdit.copyNote ? 'checked' : ''} onchange="sfAllocToggleCopyNote(this.checked)" class="accent-sky-400 rounded">
          <span>${_t('fe.copyNoteLbl')}</span>
        </label>` : ''}
        ${Array.isArray(sfAllocEdit.prevLines) ? `<button type="button" onclick="sfAllocUndoBulk()" class="text-[11px] text-sky-300 hover:text-sky-200 underline">${_t('fe.undoBulk')}</button>` : ''}
      </div>
    </div>` : ''}
    <div class="space-y-2 max-h-[34vh] overflow-y-auto pr-0.5">
      ${lines.map((l, idx) => {
        const kCheck = typeof flValidateKontierung === 'function'
          ? flValidateKontierung({ accountId: l.accountId, costObjectId: l.costObjectId })
          : { ok: true, errors: [], warnings: [] };
        const hasSourceAcc = Boolean(l.accountId);
        const hasEmptyTarget = lines.some((other, oIdx) => oIdx !== idx && !other.accountId);
        const sug = !locked && sfAllocEdit.suggestions ? sfAllocEdit.suggestions[idx] : null;
        const sugDiffers = sug && String(sug.accountId || '') !== String(l.accountId || '');
        const sugAcc = sugDiffers ? accounts.find(a => String(a.id) === String(sug.accountId)) : null;
        const autoUndo = !locked ? l._autoApply : null;
        const assignedItems = sfAllocLineItemsFor(l, receiptItems);
        const assignedSum = invRound(assignedItems.reduce((s, it) => s + (Number(it.totalPrice) || 0), 0), 2);
        const pickerOpen = !locked && sfAllocEdit.openItemPickerIdx === idx;
        const coControl = typeof flCoPickerButtonHtml === 'function'
          ? flCoPickerButtonHtml({ selectedId: l.costObjectId, disabled: locked, onclick: `sfAllocOpenCoPicker(${idx})` })
          : (costObjs.length ? `<select ${locked ? 'disabled' : ''} onchange="sfAllocSet(${idx}, 'costObjectId', this.value)" class="${inp}">
            <option value="">${_t('fe.noObject')}</option>
            ${costObjs.map(o => `<option value="${invEsc(o.id)}" ${String(o.id) === String(l.costObjectId || '') ? 'selected' : ''}>${invEsc(coLabel(o))}</option>`).join('')}
          </select>` : '');
        return `<div class="rounded-xl bg-zinc-950/80 border ${kCheck.ok ? 'border-zinc-800' : 'border-rose-500/50'} p-2 space-y-1.5">
        <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="text-[10px] font-semibold text-zinc-400">Position ${idx + 1}</span>
            ${autoUndo ? `<button type="button" onclick="sfAllocUndoAutoApply(${idx})" title="${invEsc(autoUndo.sourceReason || _t('fe.undoAutoTitle'))}" class="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-semibold transition">Undo ${invEsc(autoUndo.autoAppliedAccount)} ×</button>` : ''}
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${!locked && receiptItems.length ? `<button type="button" onclick="sfAllocToggleItemPicker(${idx})" class="text-[10px] px-1.5 py-0.5 rounded border ${pickerOpen ? 'border-sky-400 bg-sky-500/20 text-sky-200' : 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-300'} transition">Items (${assignedItems.length})</button>` : ''}
            ${!locked && lines.length > 1 ? `<button type="button" ${hasSourceAcc ? '' : 'disabled'} onclick="sfAllocApplyToAll(${idx}, 'all')" title="${hasSourceAcc ? _t('fe.applyAllTitle') : _t('fe.pickAccFirstTitle')}" class="text-[10px] px-1.5 py-0.5 rounded border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-sky-300 hover:text-sky-200 disabled:opacity-40 disabled:cursor-not-allowed transition">${_t('fe.applyAll')}</button>` : ''}
            ${!locked && lines.length > 1 && hasEmptyTarget ? `<button type="button" ${hasSourceAcc ? '' : 'disabled'} onclick="sfAllocApplyToAll(${idx}, 'empty')" title="${hasSourceAcc ? _t('fe.applyEmptyTitle') : _t('fe.pickAccFirstTitle')}" class="text-[10px] px-1.5 py-0.5 rounded border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition">${_t('fe.applyEmpty')}</button>` : ''}
            ${!locked && !ok ? `<button type="button" onclick="sfAllocFillRest(${idx}, ${total})" class="text-[10px] text-sky-300 hover:text-sky-200 underline">${_t('fe.fillRest')}</button>` : ''}
            ${!locked && lines.length > 1 ? `<button type="button" onclick="sfAllocRemoveLine(${idx})" class="text-[11px] text-zinc-500 hover:text-rose-300">✕</button>` : ''}
          </div>
        </div>
        <div class="grid ${costObjs.length || loggedIn ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5">
          <select ${locked ? 'disabled' : ''} onchange="sfAllocSet(${idx}, 'accountId', this.value); sfRenderExport()" class="${inp}">
            <option value="">${_t('fe.selectAccount')}</option>
            ${l.accountId && !accounts.some(a => String(a.id) === String(l.accountId)) ? `<option value="${invEsc(l.accountId)}" selected>${invEsc(l.accountId)}</option>` : ''}
            ${accounts.map(a => `<option value="${invEsc(a.id)}" ${String(a.id) === String(l.accountId || '') ? 'selected' : ''}>${invEsc(a.id)} ${invEsc(a.name)}</option>`).join('')}
          </select>
          ${costObjs.length || loggedIn ? coControl : ''}
        </div>
        ${!kCheck.ok ? `<div class="text-[10px] text-rose-300">${invEsc(kCheck.errors.join(' '))}</div>` : ''}
        ${kCheck.warnings.length ? `<div class="text-[10px] text-cyan-300">${invEsc(kCheck.warnings.join(' '))}</div>` : ''}
        <div class="grid grid-cols-3 gap-1.5">
          <input type="number" step="0.01" ${locked ? 'disabled' : ''} value="${Number(l.grossAmount || 0).toFixed(2)}" oninput="sfAllocSet(${idx}, 'grossAmount', this.value, ${total})" class="${inp}" placeholder="${invEsc(_t('fe.phAmount'))}">
          <input type="text" ${locked ? 'disabled' : ''} value="${invEsc(l.description || '')}" oninput="sfAllocSet(${idx}, 'description', this.value)" class="${inp} col-span-2" placeholder="${invEsc(_t('fe.phPurpose'))}">
        </div>
        ${assignedItems.length ? `<div class="flex flex-wrap items-center gap-1 pt-0.5">
          ${assignedItems.map(it => `<span class="inline-flex items-center gap-1 max-w-[180px] px-1.5 py-0.5 rounded-md bg-zinc-900 border ${it.isDeposit ? 'border-cyan-500/40 text-cyan-200' : 'border-zinc-700/80 text-zinc-300'} text-[10px]" title="${invEsc(it.name)} · ${invEur(it.totalPrice)}"><span class="truncate">${invEsc(it.name)}</span><span class="font-mono shrink-0 ${it.totalPrice < 0 ? 'text-emerald-300' : 'text-zinc-400'}">${invEur(it.totalPrice)}</span>${!locked ? `<button type="button" onclick="sfAllocToggleLineItem(${idx}, ${it.idx}, false)" class="text-zinc-500 hover:text-rose-300 shrink-0">×</button>` : ''}</span>`).join('')}
          ${!locked && Math.abs(assignedSum - (Number(l.grossAmount) || 0)) >= 0.01 ? `<button type="button" onclick="sfAllocUseItemsAmount(${idx})" class="text-[10px] text-sky-300 hover:text-sky-200 underline ml-1">${_t('fe.amountEq', { v: invEur(assignedSum) })}</button>` : ''}
          ${!locked && !String(l.description || '').trim() ? `<button type="button" onclick="sfAllocApplyItemsNote(${idx})" class="text-[10px] text-zinc-400 hover:text-sky-300 underline ml-1">${_t('fe.toNote')}</button>` : ''}
        </div>` : ''}
        ${pickerOpen ? `<div class="rounded-lg bg-zinc-900/95 border border-sky-500/35 p-2 space-y-1 max-h-36 overflow-y-auto">
          <div class="flex items-center justify-between text-[10px] text-zinc-400 pb-0.5">
            <span>${_t('fe.assignItems')}</span>
            <button type="button" onclick="sfAllocToggleItemPicker(${idx})" class="text-sky-300 hover:text-sky-200">${_t('fe.done')}</button>
          </div>
          ${receiptItems.map(it => {
            const isChecked = (l.lineItemIndices || []).includes(it.idx);
            const otherOwner = !isChecked ? itemOwnerMap.get(it.idx) : undefined;
            return `<label class="flex items-center justify-between gap-2 py-0.5 px-1 rounded hover:bg-zinc-800/70 cursor-pointer text-[10px]">
              <span class="flex items-center gap-1.5 min-w-0 flex-1">
                <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="sfAllocToggleLineItem(${idx}, ${it.idx}, this.checked)" class="accent-sky-400 rounded shrink-0">
                <span class="truncate ${isChecked ? 'text-white font-medium' : 'text-zinc-300'}" title="${invEsc(it.name)}">${invEsc(it.name)}</span>
                ${otherOwner !== undefined ? `<span class="shrink-0 text-[9px] text-zinc-500">(Pos. ${otherOwner + 1})</span>` : ''}
              </span>
              <span class="font-mono shrink-0 ${it.totalPrice < 0 ? 'text-emerald-300' : 'text-zinc-300'}">${invEur(it.totalPrice)}</span>
            </label>`;
          }).join('')}
        </div>` : ''}
        ${sugDiffers ? `<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border ${sug.source === 'Historie' ? 'border-emerald-500/35 bg-emerald-950/25' : 'border-sky-500/35 bg-sky-950/25'} px-2 py-1.5 text-[10px]">
          <div class="min-w-0 flex-1 space-y-0.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="px-1.5 py-0.5 rounded font-semibold ${sug.source === 'Historie' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-sky-500/20 text-sky-300'}">${invEsc(sug.source || 'KI')}</span>
              <span class="text-white font-semibold truncate">${invEsc(sug.accountId)}${sugAcc ? ' ' + invEsc(sugAcc.name) : ''}</span>
            </div>
            ${sug.reason ? `<div class="text-zinc-400 truncate" title="${invEsc(sug.reason)}">${invEsc(sug.reason)}</div>` : ''}
          </div>
          <button type="button" onclick="sfAllocApplySuggestion(${idx})" class="shrink-0 px-2 py-1 rounded-md bg-sky-400 hover:bg-sky-300 text-zinc-950 font-semibold transition">${_t('fe.apply')}</button>
        </div>` : ''}
      </div>`;
      }).join('')}
    </div>
    <div class="flex items-center justify-between gap-2 pt-1">
      <div id="sfAllocSumInfo" class="text-[11px] font-semibold ${ok ? 'text-cyan-300' : 'text-cyan-300'}">${ok ? _t('fe.sumOk', { s: invEur(sum) }) : _t('fe.sumDiff', { s: invEur(sum), sgn: diff > 0 ? '+' : '', d: invEur(diff) })}</div>
      ${!locked ? `<button type="button" onclick="sfAllocAddLine(${total})" class="text-[11px] text-sky-300 hover:text-sky-200 font-semibold">${_t('fe.addSplit')}</button>` : ''}
    </div>
    ${!locked ? `<div class="flex flex-wrap gap-2">
      ${p.finAllocations && p.finAllocations.length ? `<button type="button" onclick="sfAllocReset('${invEsc(p.id)}')" class="px-3 py-2 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold">${_t('fe.reset')}</button>` : ''}
      ${p.finSkipped
        ? `<button type="button" onclick="sfRestoreToQueue('${invEsc(p.id)}')" class="px-3 py-2 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">${_t('fe.requeue')}</button>`
        : `<button type="button" onclick="sfConfirmDiscardFromQueue('${invEsc(p.id)}')" class="px-3 py-2 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-semibold" title="${invEsc(_t('fe.discardTitleShort'))}">${_t('fe.discardBtn')}</button>`}
      <button type="button" onclick="sfAllocCancel()" class="px-3 py-2 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold">${_t('fe.cancel')}</button>
      <button id="sfAllocSaveBtn" type="button" onclick="sfAllocSave('${invEsc(p.id)}', ${total})" ${ok ? '' : 'disabled'} class="flex-1 min-w-[140px] py-2 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold disabled:opacity-40">${_t('fe.saveAlloc')}</button>
    </div>` : ''}
  </div>`;
}

function sfResetExportFilters() {
  sfExportMonth = '';
  sfExportStatus = 'all';
  sfExportHideZero = false;
  sfAllocEdit = sfAllocEmptyState();
  sfRenderExport();
}

function sfRenderExport() {
  const curMonth = sfCurrentMonthStr();
  const activePurchases = (state.purchases || []).filter(p => p && !sfIsPurchaseExcluded(p));
  const months = [...new Set([curMonth, ...activePurchases.map(p => String(p.date || '').slice(0, 7)).filter(Boolean)])].sort().reverse();
  const ex = sfBuildExport(sfExportMonth, sfExportLegacy);
  const guardrailHiddenCount = activePurchases.filter(p => {
    if (sfExportMonth && String(p.date || '').slice(0, 7) !== sfExportMonth) return false;
    const m = (p.header && p.header.merchant) || p.store || '';
    return !p.emberForceInclude && sfIsBlockedNonEmberMerchant(m);
  }).length;
  const byPurId = new Map(activePurchases.map(p => [p.id, p]));
  const isZeroAmt = amt => Math.abs(Number(amt) || 0) < 0.005;

  const nonZeroHeaders = sfExportHideZero ? ex.headers.filter(h => !isZeroAmt(h.totalAmount)) : ex.headers;
  const zeroHiddenCount = sfExportHideZero ? (ex.headers.length - nonZeroHeaders.length) : 0;
  const allMonthSum = typeof flSummarizeExportStatus === 'function' ? flSummarizeExportStatus(sfBuildExport('', sfExportLegacy)) : null;
  const curExportSum = typeof flSummarizeExportStatus === 'function' ? flSummarizeExportStatus(ex) : null;
  const otherMonthOpenCount = (sfExportMonth && allMonthSum && curExportSum) ? Math.max(0, allMonthSum.openAttention - curExportSum.openAttention) : 0;

  const visibleHeaders = nonZeroHeaders.filter(h => {
    if (sfExportStatus === 'unbooked') {
      const pur = byPurId.get(h.id);
      if (typeof flEvaluatePurchaseStatus === 'function') {
        const st = flEvaluatePurchaseStatus(pur, h);
        return st.isPendingBooking || st.isResyncNeeded;
      }
      if (typeof flIsPurchasePending === 'function') return flIsPurchasePending(pur, h);
      return !!pur && !pur.finDocId && !pur.finSkipped && Number(h.totalAmount) > 0;
    }
    return true;
  });
  const visibleIds = new Set(visibleHeaders.map(h => h.id));
  const visibleSplits = ex.splits.filter(s => visibleIds.has(s.receiptId));

  const byTag = {};
  visibleSplits.forEach(s => { byTag[s.accountTag] = invRound((byTag[s.accountTag] || 0) + (Number(s.grossAmount) || 0), 2); });
  const total = visibleHeaders.reduce((s, h) => s + (Number(h.totalAmount) || 0), 0);

  const coreBuckets = ['FOOD_STOCK', 'DIRECT_FOOD', 'OTHER', 'GUEST', 'DEPOSIT'];
  const extraBuckets = Object.keys(byTag).filter(t => !coreBuckets.includes(t) && Math.abs(byTag[t]) >= 0.005);
  const summaryTags = [...coreBuckets, ...extraBuckets];

  const editPur = sfAllocEdit.id ? byPurId.get(sfAllocEdit.id) : null;
  const btn = 'py-2.5 px-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-white text-center';
  const segBase = 'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer';
  const segOn = `${segBase} bg-sky-400 text-zinc-950`;
  const segOff = `${segBase} text-zinc-400 hover:text-white`;

  const _t = typeof t === 'function' ? t : (k, p) => k;
  const tabs = [
    { id: 'receipts', label: _t('fe.tabReceipts') },
    { id: 'co2', label: _t('fe.tabCo2') },
    { id: 'assets_dms', label: _t('fe.tabAssetsDms') },
    { id: 'export', label: _t('fe.tabExport') }
  ];
  const activeTab = tabs.some(t => t.id === sfExportTab) ? sfExportTab : 'receipts';
  const tabCls = id => id === activeTab
    ? 'px-3 py-2 rounded-xl text-xs font-semibold bg-sky-400 text-zinc-950 text-center transition cursor-pointer truncate'
    : 'px-3 py-2 rounded-xl text-xs font-medium bg-zinc-900/90 hover:bg-zinc-800 border border-border text-zinc-300 hover:text-white text-center transition cursor-pointer truncate';

  const tabBarHtml = `<div role="tablist" aria-label="${invEsc(_t('fe.ariaTabs'))}" class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
    ${tabs.map(t => `<button type="button" role="tab" aria-selected="${t.id === activeTab ? 'true' : 'false'}" onclick="sfSetExportTab('${t.id}')" class="${tabCls(t.id)}">${t.label}</button>`).join('')}
  </div>`;

  const filterBarHtml = `<div class="rounded-2xl bg-zinc-900/70 border border-border p-3 space-y-2">
    <div class="flex flex-wrap items-center gap-2">
      <select aria-label="${invEsc(_t('fe.ariaPeriod'))}" onchange="sfExportMonth = this.value; sfAllocEdit = { id: null, lines: [] }; sfRenderExport()" class="${saInputCls()} flex-1 min-w-[140px] !py-1.5 text-xs">
        <option value="">${_t('fe.allMonths')}</option>
        ${months.map(m => `<option value="${m}" ${m === sfExportMonth ? 'selected' : ''}>${m.slice(5)}/${m.slice(0, 4)}</option>`).join('')}
      </select>
      <div class="inline-flex items-center rounded-xl bg-zinc-950 border border-border p-0.5 shrink-0">
        <button type="button" onclick="sfExportStatus = 'all'; sfAllocEdit = { id: null, lines: [] }; sfRenderExport()" class="${sfExportStatus === 'all' ? segOn : segOff}">${_t('fe.filterAll')}${curExportSum ? ` (${nonZeroHeaders.length})` : ''}</button>
        <button type="button" onclick="sfExportStatus = 'unbooked'; sfAllocEdit = { id: null, lines: [] }; sfRenderExport()" class="${sfExportStatus === 'unbooked' ? segOn : segOff}">${_t('fe.filterUnbooked')}${curExportSum ? ` (${curExportSum.pendingBooking})` : ''}</button>
      </div>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-zinc-300">
      <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
        <input type="checkbox" ${sfExportHideZero ? 'checked' : ''} onchange="sfExportHideZero = this.checked; sfAllocEdit = { id: null, lines: [] }; sfRenderExport()" class="accent-sky-400">
        <span>${_t('fe.hideZero')}${zeroHiddenCount ? ` (${zeroHiddenCount})` : ''}</span>
      </label>
      <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
        <input type="checkbox" ${sfExportLegacy ? 'checked' : ''} onchange="sfExportLegacy = this.checked; sfAllocEdit = { id: null, lines: [] }; sfRenderExport()" class="accent-sky-400">
        <span>${_t('fe.legacyReceipts')}</span>
      </label>
    </div>
  </div>`;

  const summaryCardHtml = `<div class="rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2.5">
    <div class="flex items-baseline justify-between gap-2">
      <div class="text-xs text-zinc-400 min-w-0">
        <span class="font-semibold text-zinc-200">${visibleHeaders.length}</span> ${_t('fe.receipts')} · <span class="font-semibold text-zinc-200">${visibleSplits.length}</span> Splits${zeroHiddenCount ? ` <span class="text-[10px] text-zinc-500">${_t('fe.zeroHidden', { n: zeroHiddenCount })}</span>` : ''}${guardrailHiddenCount ? ` <span class="text-[10px] text-sky-400/90">${_t('fe.extHidden', { n: guardrailHiddenCount, sfx: guardrailHiddenCount === 1 ? '' : (typeof getLang === 'function' && getLang() === 'en' ? 's' : 'e') })}</span>` : ''}${otherMonthOpenCount ? ` <button type="button" onclick="sfExportMonth=''; sfRenderExport()" class="text-[10px] text-cyan-300 hover:underline">${_t('fe.openOtherMonths', { n: otherMonthOpenCount })}</button>` : ''}
      </div>
      <div class="text-base font-bold text-white tabular-nums shrink-0">${invEur(total)}</div>
    </div>
    <div class="border-t border-zinc-800/80 pt-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
      ${summaryTags.map(t => {
        const val = byTag[t] || 0;
        const meta = SA_TAGS[t] || SA_TAGS.OTHER;
        const hasVal = Math.abs(val) >= 0.005;
        return `<div class="rounded-xl bg-zinc-950/70 border border-zinc-800/80 px-2.5 py-1.5 flex items-center justify-between gap-2 min-w-0">
          <span class="text-[11px] truncate ${hasVal ? 'text-sky-300 font-medium' : 'text-zinc-500'}">${invEsc(meta.label)}</span>
          <span class="text-[11px] tabular-nums shrink-0 ${hasVal ? 'text-zinc-100 font-semibold' : 'text-zinc-600'}">${invEur(val)}</span>
        </div>`;
      }).join('')}
    </div>
  </div>`;

  const receiptsListHtml = editPur ? sfRenderAllocEditor(editPur) : `<div class="rounded-2xl bg-zinc-900/60 border border-border divide-y divide-zinc-800/80 overflow-hidden">
    ${visibleHeaders.length ? visibleHeaders.map(h => {
      const pur = byPurId.get(h.id);
      const st = typeof flPurchaseStatusInfo === 'function' ? flPurchaseStatusInfo(pur) : null;
      const isExpanded = sfExpandedReceiptIds.has(h.id);
      const hasStashRef = Boolean(pur && pur.finDocId);
      if (isExpanded) setTimeout(() => sfLoadInlineDmsPreview(h.id), 0);
      return `<div class="transition ${isExpanded ? 'bg-zinc-900/75' : ''}">
        <div class="flex items-center justify-between gap-2 px-3 py-2.5 text-[11px] hover:bg-zinc-900/90 transition">
          <div role="button" tabindex="0" aria-expanded="${isExpanded ? 'true' : 'false'}" data-sf-toggle="${invEsc(h.id)}" data-receipt-id="${invEsc(h.id)}" onclick="sfToggleReceiptExpand(this.dataset.receiptId)" onkeydown="sfReceiptExpandKeydown(event, this.dataset.receiptId)" class="min-w-0 flex-1 space-y-0.5 cursor-pointer select-none focus:outline-none focus-visible:ring-1 focus-visible:ring-sky-400/70 rounded-lg">
            <div class="flex items-center gap-1.5 min-w-0">
              <span data-sf-chevron="${invEsc(h.id)}" class="text-zinc-500 text-[10px] shrink-0 w-3 text-center">${isExpanded ? '▾' : '▸'}</span>
              <span class="truncate text-zinc-200 font-medium">${invEsc(h.date)} · ${invEsc(h.merchant || 'Bon')}${h.tagged ? '' : ` <span class="text-zinc-500 font-normal">${_t('fe.noTags')}</span>`}</span>
            </div>
            <div class="flex flex-wrap items-center gap-1 pl-4">
              ${st ? `<button type="button" data-status="${invEsc(st.status)}" onclick="event.stopPropagation(); if (typeof flShowStatusHelp === 'function') flShowStatusHelp(this.dataset.status)" title="${invEsc(_t('fe.statusInfoTitle'))}" class="px-1.5 py-0.5 rounded-md border text-[9px] font-semibold ${st.cls} hover:brightness-110 transition cursor-pointer">${invEsc(st.label)}</button>` : ''}
              ${st && st.bookedInStash && !st.splitsComplete ? `<button type="button" onclick="event.stopPropagation(); if (typeof flShowStatusHelp === 'function') flShowStatusHelp('incomplete')" title="${invEsc((st.incompleteReasons || []).join(' · ') || _t('fe.incompleteBadge'))}" class="px-1.5 py-0.5 rounded-md border text-[9px] font-semibold bg-cyan-500/15 text-cyan-300 border-cyan-500/35 hover:brightness-110 transition cursor-pointer">${_t('fe.incompleteBadge')}</button>` : ''}
              ${h.hasCustomAlloc ? `<span class="px-1.5 py-0.5 rounded-md bg-sky-500/15 text-sky-300 text-[9px] font-semibold">${h.splitCount} Splits</span>` : ''}
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <span class="text-white font-semibold tabular-nums">${invEur(h.totalAmount)}</span>
            ${hasStashRef ? `<button type="button" data-receipt-id="${invEsc(h.id)}" onclick="event.stopPropagation(); sfJumpToStash(this.dataset.receiptId)" class="px-1.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 text-[10px] font-semibold shrink-0" title="${invEsc(_t('fe.openStashTitle'))}" aria-label="${invEsc(_t('fe.openStashTitle'))}">↗</button>` : ''}
            <button type="button" data-receipt-id="${invEsc(h.id)}" onclick="event.stopPropagation(); sfOpenAlloc(this.dataset.receiptId)" class="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700/70 text-sky-300 text-[10px] font-semibold shrink-0" title="${invEsc(_t('fe.splitTitle'))}">${hasStashRef ? _t('fe.view') : _t('fe.split')}</button>
            <button type="button" data-receipt-id="${invEsc(h.id)}" onclick="event.stopPropagation(); sfConfirmRemovePurchase(this.dataset.receiptId)" class="px-2 py-1 rounded-lg bg-zinc-800/80 hover:bg-rose-500/20 border border-zinc-700/70 hover:border-rose-500/40 text-zinc-400 hover:text-rose-300 text-[10px] font-semibold shrink-0" title="${invEsc(_t('fe.removeTitle'))}" aria-label="${invEsc(_t('fe.removeAria'))}">✕</button>
          </div>
        </div>
        <div data-sf-panel="${invEsc(h.id)}" class="${isExpanded ? '' : 'hidden'}">
          ${sfRenderReceiptDetailsHtml(h, pur, st)}
        </div>
      </div>`;
    }).join('') : `<div class="p-4 text-center space-y-2">
      <p class="text-xs text-zinc-400">${_t('fe.emptyFilter')}</p>
      <button type="button" onclick="sfResetExportFilters()" class="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-[11px] text-sky-300 font-semibold">${_t('fe.resetFilters')}</button>
    </div>`}
  </div>`;

  const bookingHtmlRaw = typeof flRenderBookingSection === 'function'
    ? flRenderBookingSection(ex)
    : (typeof flSection === 'function' ? flSection(ex) : '');
  const bookingHtml = bookingHtmlRaw ? `<div id="sfBookingAnchor">${bookingHtmlRaw}</div>` : '';

  const co2Enabled = typeof isModuleEnabled !== 'function' || isModuleEnabled('co2');
  const co2TabHtml = !co2Enabled
    ? `<div class="rounded-2xl bg-zinc-900/90 border border-border p-4 text-xs text-zinc-400">${_t('fe.co2Disabled')}</div>`
    : `${typeof co2Section === 'function' ? co2Section(ex) : ''}
      ${typeof co2OpenCorrectionModal === 'function' ? `
      <button type="button" onclick="co2OpenCorrectionModal()" class="w-full py-2.5 px-3 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5">
        ${uiIcon('wrench', 'w-3.5 h-3.5')}<span>${_t('fe.co2CorrBtn')}</span>
      </button>` : ''}`;

  const assetsDmsTabHtml = typeof flRenderAssetsDmsSection === 'function'
    ? flRenderAssetsDmsSection()
    : `<div class="rounded-2xl bg-zinc-900/90 border border-border p-4 text-xs text-zinc-400">${_t('fe.assetsDmsMissing')}</div>`;

  const exportTabHtml = `<div class="rounded-2xl bg-zinc-900/90 border border-border p-3.5 space-y-3">
    <div>
      <div class="text-xs font-semibold text-white">${_t('fe.rawExportTitle')}</div>
      <p class="text-[11px] text-zinc-400 mt-0.5">${_t('fe.rawExportScope', { h: ex.headers.length, s: ex.splits.length, p: sfExportMonth ? `${sfExportMonth.slice(5)}/${sfExportMonth.slice(0, 4)}` : _t('fe.allMonths') })}</p>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
      <button type="button" onclick="sfExportDo('json')" class="${btn}">JSON</button>
      <button type="button" onclick="sfExportDo('headers')" class="${btn}">Header CSV</button>
      <button type="button" onclick="sfExportDo('splits')" class="${btn}">Splits CSV</button>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-zinc-800/80">
      <button type="button" onclick="sfCopySql()" class="${btn}">${_t('fe.copySql')}</button>
      <button type="button" onclick="sfPushConfirm()" class="py-2.5 px-3 rounded-2xl bg-sky-400/20 hover:bg-sky-400/30 border border-sky-400/40 text-sky-200 text-xs font-semibold text-center">${_t('fe.pushSupabase')}</button>
    </div>
  </div>
  <div class="rounded-2xl bg-zinc-900/90 border border-border p-3.5 space-y-2.5">
    <div class="flex items-center justify-between gap-2">
      <div>
        <div class="text-xs font-semibold text-white">${_t('fe.guardrailTitle')}</div>
        <p class="text-[11px] text-zinc-400 mt-0.5">${_t('fe.guardrailSub')}</p>
      </div>
      <label class="inline-flex items-center gap-1.5 text-xs text-zinc-200 cursor-pointer shrink-0">
        <input type="checkbox" ${sfIsMerchantGuardrailEnabled() ? 'checked' : ''} onchange="sfToggleMerchantGuardrail(this.checked)" class="accent-sky-400">
        <span>${_t('fe.active')}</span>
      </label>
    </div>
    <div class="space-y-1.5">
      <textarea id="sfGuardrailList" rows="2" placeholder="${invEsc(_t('fe.guardrailPh'))}" class="w-full bg-zinc-950 border border-border rounded-xl px-2.5 py-1.5 text-[11px] text-zinc-200 focus:outline-none focus:border-sky-400/60">${invEsc(sfGetBlockedMerchantPatterns().join(', '))}</textarea>
      <div class="flex items-center justify-between gap-2">
        <span class="text-[10px] text-zinc-500">${_t('fe.guardrailHint')}</span>
        <button type="button" onclick="sfSaveMerchantBlocklist(document.getElementById('sfGuardrailList').value)" class="px-3 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-[11px] text-sky-300 font-semibold shrink-0">${_t('fe.saveList')}</button>
      </div>
    </div>
  </div>`;

  let bodyHtml = '';
  if (activeTab === 'receipts') {
    bodyHtml = `${filterBarHtml}${summaryCardHtml}${receiptsListHtml}${bookingHtml}`;
  } else if (activeTab === 'co2') {
    bodyHtml = co2TabHtml;
  } else if (activeTab === 'assets_dms') {
    bodyHtml = assetsDmsTabHtml;
  } else {
    bodyHtml = exportTabHtml;
  }

  const flFooter = typeof flFooterHtml === 'function' ? flFooterHtml(ex) : '';
  const defaultCloseFooter = `<div class="flex items-center justify-end gap-2">
    <button type="button" onclick="closeModal()" class="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold">${_t('fe.close')}</button>
  </div>`;
  const receiptsFallbackFooter = `<div class="flex items-center gap-2">
    <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold shrink-0">${_t('fe.close')}</button>
    <button type="button" onclick="sfPushConfirm()" class="flex-1 min-w-0 py-2.5 px-3 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-semibold text-center leading-tight">${_t('fe.pushSupabase')}</button>
  </div>`;
  const activeFooterHtml = activeTab === 'receipts'
    ? (flFooter || receiptsFallbackFooter)
    : defaultCloseFooter;

  const prevScrollEl = typeof document !== 'undefined' ? document.getElementById('sfExportScrollBody') : null;
  const prevScrollTab = prevScrollEl ? (prevScrollEl.dataset.sfTab || '') : '';
  const prevScrollTop = (prevScrollEl && prevScrollTab === activeTab) ? prevScrollEl.scrollTop : 0;

  openModal(`
    <div class="flex flex-col h-full min-h-0 overflow-hidden">
      <!-- Fixierter Header -->
      <div class="shrink-0 px-4 sm:px-6 pt-4 pb-3 border-b border-border bg-card space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <h3 class="text-base font-semibold text-white">${_t('fe.modalTitle')}</h3>
            <p class="text-[11px] text-zinc-400 truncate">${_t('fe.modalHeaderSub')}</p>
          </div>
          <button type="button" onclick="closeModal()" aria-label="${invEsc(_t('fe.close'))}" class="text-zinc-400 hover:text-white px-2.5 py-1 shrink-0 rounded-lg hover:bg-zinc-800/70">✕</button>
        </div>
        ${tabBarHtml}
      </div>

      <!-- Eigenständig scrollbarer Body -->
      <div id="sfExportScrollBody" data-sf-tab="${invEsc(activeTab)}" class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 sm:px-6 py-3.5 space-y-3">
        ${bodyHtml}
      </div>

      <!-- Fixierter Footer -->
      <div class="shrink-0 px-4 sm:px-6 py-3 border-t border-border bg-card/95 backdrop-blur">
        ${activeFooterHtml}
      </div>
    </div>`, { fullscreen: true });

  if (prevScrollTop > 0 && typeof document !== 'undefined') {
    const nextScrollEl = document.getElementById('sfExportScrollBody');
    if (nextScrollEl) nextScrollEl.scrollTop = prevScrollTop;
  }
}
