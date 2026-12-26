// =====================================================================
// Rezept-Prüfung: Zutaten bestehender Rezepte ohne Stammsatz (rein lokal, ohne KI)
// Zwei Stufen je Zutat (Zuordnung wie resolveOrCreateMaterial: EAN → Name → Alias, kein Fuzzy-Match):
//  - "Kein Stammsatz":  es gibt keinen RAW-Stammsatz im Materialstamm
//  - "Kein Artikel":    Stammsatz da, aber (bei aktiver Warenwirtschaft) kein Lagerartikel dazu
// "Anlegen" nutzt dieselben Funktionen wie Schnellerfassung/Rezept-Sync und überschreibt nichts.
// =====================================================================

function mcFindRaw(it) {
  const raw = (state.materials || []).filter(x => x.materialType === 'RAW');
  const slug = matSlug(it.name);
  const ean = it.ean ? String(it.ean).trim() : '';
  return (ean && raw.find(x => x.barcode === ean))
    || raw.find(x => matSlug(x.name) === slug)
    || raw.find(x => (x.aliases || []).includes(slug))
    || null;
}

// → [{ slug, name, status: 'nomat'|'noitem', recipes: [Rezeptname], item }] (je Zutat einmal, über alle Rezepte zusammengefasst)
function mcFindGaps() {
  matEnsureState();
  const needItem = typeof invEnabled === 'function' && invEnabled();
  const byKey = new Map();
  (state.recipes || []).forEach(rec => {
    (rec && rec.items || []).forEach(it => {
      if (!it || !String(it.name || '').trim()) return;
      const m = mcFindRaw(it);
      let status = null;
      if (!m) status = 'nomat';
      else if (needItem && !matInvItem(m)) status = 'noitem';
      if (!status) return;
      const k = matSlug(it.name);
      let g = byKey.get(k);
      if (!g) { g = { slug: k, name: String(it.name).trim(), status, recipes: [], item: it }; byKey.set(k, g); }
      if (!matHasMacros(m || {}) && !(Number(g.item.kcal100) > 0) && Number(it.kcal100) > 0) g.item = it; // Eintrag mit Nährwerten bevorzugen
      const rn = rec.name || (typeof t === 'function' ? t('mc.defaultRecipe') : 'Rezept');
      if (!g.recipes.includes(rn)) g.recipes.push(rn);
    });
  });
  return [...byKey.values()].sort((a, b) => (a.status === b.status ? 0 : a.status === 'nomat' ? -1 : 1) || a.name.localeCompare(b.name, 'de'));
}

// Legt Stammsatz (und bei aktiver Warenwirtschaft den Lagerartikel) an. Rückgabe: true, wenn etwas entstand.
function mcCreate(gap) {
  const it = gap.item || { name: gap.name };
  const per = Number(it.kcal100) > 0 ? it : null;
  const unit = it.unit === 'ml' ? 'ml' : 'g';
  const before = (state.materials || []).length;
  const m = resolveOrCreateMaterial({ name: gap.name, barcode: it.ean, unit, per100: per });
  let created = (state.materials || []).length > before;
  if (m && typeof invEnabled === 'function' && invEnabled() && typeof invEnsureDirectItem === 'function' && !matInvItem(m)) {
    try {
      const n0 = Object.keys(state.inventory || {}).length;
      const k = invEnsureDirectItem({ name: gap.name, unit, grams: 100, kcal: it.kcal100, p: it.p100, c: it.c100, f: it.f100 });
      if (k && !m.invKey) { m.invKey = k; m.updatedAt = new Date().toISOString(); }
      created = created || Object.keys(state.inventory || {}).length > n0;
    } catch (e) { console.warn('Rezept-Prüfung: Artikel nicht angelegt', e); }
  }
  return created;
}

// ---------- Oberfläche ----------
function mcButtonHtml() {
  return `<button type="button" onclick="mcOpen()" class="w-full py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5">${uiIcon('receipt', 'w-3.5 h-3.5')}<span>${invEsc(typeof t === 'function' ? t('mc.btnCheck') : 'Rezepte auf fehlende Stammsätze prüfen')}</span></button>`;
}

function mcOpen(msg = '') {
  const gaps = mcFindGaps();
  const noMat = gaps.filter(g => g.status === 'nomat').length;
  const cards = gaps.map(g => `
    <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5 flex items-center gap-2">
      <div class="min-w-0 flex-1">
        <div class="text-xs font-semibold text-white truncate">${invEsc(g.name)}</div>
        <div class="text-[10px] ${g.status === 'nomat' ? 'text-rose-300' : 'text-cyan-300'}">${invEsc(g.status === 'nomat' ? (typeof t === 'function' ? t('mc.statusNoMat') : 'Kein Stammsatz') : (typeof t === 'function' ? t('mc.statusNoItem') : 'Stammsatz ohne Lagerartikel'))}${Number(g.item.kcal100) > 0 ? '' : invEsc(typeof t === 'function' ? t('mc.noMacros') : ' · keine Nährwerte im Rezept')}</div>
        <div class="text-[10px] text-zinc-500 truncate">in: ${invEsc(g.recipes.join(', '))}</div>
      </div>
      <button type="button" onclick="mcDoCreate('${invEsc(g.slug)}')" class="shrink-0 px-2.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-[11px] font-semibold">${invEsc(typeof t === 'function' ? t('mc.createBtn') : 'Anlegen')}</button>
    </div>`).join('');
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${invEsc(typeof t === 'function' ? t('mc.title') : 'Rezepte prüfen')}</h3>
          <p class="text-[11px] text-zinc-400">${invEsc(typeof t === 'function' ? t('mc.desc') : 'Zutaten bestehender Rezepte, zu denen es keinen Stammsatz im Materialstamm gibt – bzw. bei aktiver Warenwirtschaft keinen Lagerartikel. Zuordnung über EAN, Name oder Alias. „Anlegen“ überschreibt nichts und verändert keinen Bestand.')}</p>
        </div>
        <button type="button" onclick="mcClose()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${msg ? `<div class="text-[11px] text-cyan-300">${invEsc(msg)}</div>` : ''}
      <div class="text-[11px] text-zinc-400">${invEsc(gaps.length ? (typeof t === 'function' ? t('mc.countAffected', { count: gaps.length, noMat }) : `${gaps.length} Zutat${gaps.length === 1 ? '' : 'en'} betroffen (${noMat} ohne Stammsatz)`) : (typeof t === 'function' ? t('mc.allOk') : 'Alle Rezept-Zutaten haben einen Stammsatz.'))}</div>
      <div class="space-y-1.5 max-h-[55vh] overflow-y-auto">${cards}</div>
      ${gaps.length > 1 ? `<button type="button" onclick="mcDoCreateAll()" class="w-full py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-[11px] font-semibold">${invEsc(typeof t === 'function' ? t('mc.createAllBtn', { count: gaps.length }) : `Alle ${gaps.length} anlegen`)}</button>` : ''}
    </div>`);
}

function mcClose() {
  closeModal();
  if (typeof openInventoryModal === 'function') openInventoryModal('materials');
}

function mcDoCreate(slug) {
  const g = mcFindGaps().find(x => x.slug === slug);
  if (g) { mcCreate(g); saveState(); }
  mcOpen(g ? `✓ „${g.name}“ angelegt` : '');
}

function mcDoCreateAll() {
  const gaps = mcFindGaps();
  let n = 0;
  gaps.forEach(g => { if (mcCreate(g)) n++; });
  saveState();
  mcOpen(`✓ ${n} Stammsatz/Artikel angelegt`);
}
