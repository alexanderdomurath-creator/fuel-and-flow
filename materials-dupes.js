// =====================================================================
// Dublettenprüfung für den Materialstamm (Lager-Tab → Stamm → „Dubletten prüfen“)
// Rein lokal, ohne KI. Wird nach materials.js geladen und nutzt deren Helfer (matById, matSlug, matBackupState …).
//
// Idee: Name → Profil { core, brands, quals }.
//   core   – Kernwörter des Artikels (Singular/Plural, Umlaute, Übersetzung DE/EN vereinheitlicht)
//   brands – erkannte Marken (aus Standardliste + eigener Liste state.settings.matBrands)
//   quals  – Merkmale, die Produkte unterscheiden (Fettstufe „1,5 %“, gekocht/getrocknet, light, vegan …)
// Zwei Rohwaren sind ein Dublettenkandidat, wenn Kern und Merkmale gleich sind und die Marken nicht widersprechen.
// Zwei verschiedene Marken („Haferflocken Kölln“ / „Haferflocken Alnatura“) sind bewusst KEINE Dublette,
// ebenso zwei Artikel mit verschiedener EAN. Vorgeschlagen wird nur – zusammengeführt wird erst nach Bestätigung.
//
// State (nur in state.settings, defensiv gelesen): matBrands[] (eigene Marken), matDupeIgnore[] (Paare „kein Duplikat“).
// =====================================================================

const MD_BRANDS_DEFAULT = [
  'koelln', 'alnatura', 'ja', 'gut guenstig', 'gut und guenstig', 'rewe', 'rewe bio', 'rewe beste wahl', 'edeka', 'edeka bio',
  'dennree', 'dm', 'bio zentrale', 'milka', 'barilla', 'dr oetker', 'mueller', 'danone', 'ehrmann', 'bauer', 'arla',
  'weihenstephan', 'zott', 'landliebe', 'oatly', 'alpro', 'rapunzel', 'seitenbacher', 'kuehne', 'maggi', 'knorr',
  'ferrero', 'esn', 'myprotein', 'foodspring', 'barebells', 'layenberger', 'rinatura', 'nu3', 'milbona', 'lidl', 'aldi', 'k classic'
];

// Wörter ohne Aussage über das Produkt
const MD_NEUTRAL = new Set([
  'roh', 'raw', 'frisch', 'frische', 'fresh', 'bio', 'organic', 'natur', 'naturell', 'classic', 'original', 'xxl', 'packung',
  'stueck', 'stk', 'und', 'and', 'mit', 'with', 'von', 'of', 'the', 'der', 'die', 'das', 'aus', 'fuer', 'for', 'ja'
]);

// Zubereitungsform: macht aus „Reis“ ein anderes Produkt (kcal je 100 g). „roh/raw“ gilt als Standard und ist neutral.
const MD_FORMS = {
  gekocht: 'gekocht', cooked: 'gekocht', gegart: 'gekocht', boiled: 'gekocht',
  gebraten: 'gebraten', fried: 'gebraten', gebacken: 'gebacken', baked: 'gebacken', gerostet: 'gerostet', roasted: 'gerostet',
  getrocknet: 'getrocknet', dried: 'getrocknet', gefroren: 'tk', tiefgekuehlt: 'tk', tk: 'tk', frozen: 'tk',
  gedunstet: 'gedunstet', steamed: 'gedunstet', konserve: 'konserve', canned: 'konserve', eingelegt: 'konserve'
};

// Weitere Merkmale, die zwei Produkte unterscheiden
const MD_QUALS = new Set([
  'light', 'zero', 'protein', 'vegan', 'fettarm', 'mager', 'laktosefrei', 'zuckerfrei', 'vollkorn', 'voll', 'ungezuckert', 'gezuckert',
  'glutenfrei', 'entrahmt', 'lowfat', 'skinless', 'ungesalzen', 'gesalzen'
]);

// Übersetzung / Schreibvarianten auf ein Kernwort (Schlüssel: Kleinschreibung, Umlaute gefaltet, ae→a, oe→o, ue→u)
const MD_SYN = {
  apple: 'apfel', apples: 'apfel', banana: 'banan', bananas: 'banan', tomato: 'tomat', tomatoes: 'tomat',
  potato: 'kartoffel', potatoes: 'kartoffel', kartoffeln: 'kartoffel', egg: 'ei', eggs: 'ei', eier: 'ei', milk: 'milch',
  cheese: 'kase', kaese: 'kase', chicken: 'huhn', hahnchen: 'huhn', haehnchen: 'huhn', huhnchen: 'huhn', beef: 'rind', rindfleisch: 'rind',
  pork: 'schwein', schweinefleisch: 'schwein', rice: 'reis', carrot: 'karott', carrots: 'karott', karotte: 'karott', mohre: 'karott',
  onion: 'zwiebel', onions: 'zwiebel', garlic: 'knoblauch', cucumber: 'gurk', bread: 'brot', flour: 'mehl', sugar: 'zucker',
  salt: 'salz', water: 'wasser', yogurt: 'joghurt', yoghurt: 'joghurt', cream: 'sahne', oil: 'ol', butter: 'butter', pasta: 'nudel',
  noodles: 'nudel', nudeln: 'nudel', spinach: 'spinat', broccoli: 'brokkoli', salmon: 'lachs', tuna: 'thunfisch', orange: 'orang',
  oranges: 'orang', pear: 'birn', pears: 'birn', strawberry: 'erdbeer', strawberries: 'erdbeer', blueberries: 'heidelbeer', peas: 'erbs',
  zucchini: 'zucchini', cucumbers: 'gurk', lemon: 'zitron', lemons: 'zitron', almond: 'mandel', almonds: 'mandel', walnuts: 'walnuss',
  honey: 'honig', oats: 'hafer', oat: 'hafer', lentils: 'linse', beans: 'bohn'
};

function mdFold(t) { return t.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u'); }

function mdStem(t) {
  if (t.length > 5) return t.replace(/(en|er|e|n|s)$/, '');
  if (t.length > 3) return t.replace(/[ens]$/, '');
  return t;
}

function mdCanon(t) {
  const f = mdFold(t);
  // Nuss-/Kernaufstriche: Mus = Mark = Butter = Creme = Paste (z. B. „Erdnussmus“ auf der Packung, „Erdnussmark“ auf dem Bon).
  // Bewusst nur für Nuss-Präfixe – „Tomatenmark“ und „Tomatenmus“ sind verschiedene Produkte.
  const nut = f.match(/^(erdnuss|mandel|cashew|haselnuss|walnuss|pistazien|sesam|sonnenblumenkern|kokos)(mus|mark|butter|creme|paste)$/);
  if (nut) return nut[1] + 'mus';
  return MD_SYN[t] || MD_SYN[f] || MD_SYN[mdStem(f)] || mdStem(f);
}

function mdBrandList() {
  const custom = ((state.settings && state.settings.matBrands) || []).map(b => invNormalizeText(b)).filter(Boolean);
  return [...new Set([...MD_BRANDS_DEFAULT, ...custom])].sort((a, b) => b.length - a.length);
}

// Name → { core: [Kernwörter], brands: [Marken], quals: [Merkmale] }
function mdProfile(name, brands) {
  const quals = new Set();
  const raw = String(name || '').toLowerCase().replace(/(\d+(?:[.,]\d+)?)\s*%/g, (_, n) => { quals.add('%' + n.replace(',', '.')); return ' '; });
  let s = ' ' + invNormalizeText(raw) + ' ';
  const found = [];
  brands.forEach(b => {
    const p = ` ${b} `;
    if (s.includes(p)) { found.push(b); s = s.split(p).join(' '); }
  });
  const core = [];
  s.trim().split(/\s+/).forEach(t => {
    if (t.length < 2 || /^\d+(g|kg|ml|l|er|stk)?$/.test(t) || MD_NEUTRAL.has(t)) return;
    if (MD_FORMS[t]) { quals.add('form:' + MD_FORMS[t]); return; }
    if (MD_QUALS.has(t)) { quals.add(t); return; }
    core.push(mdCanon(t));
  });
  return { core: [...new Set(core)].sort(), brands: [...new Set(found)].sort(), quals: [...quals].sort() };
}

function mdLev1(a, b) { // Abstand ≤ 1?
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, diff = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diff > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return diff + (a.length - i) + (b.length - j) <= 1;
}

function mdSameCore(A, B) {
  if (!A.length || A.length !== B.length) return false;
  const used = new Set();
  return A.every(a => {
    const k = B.findIndex((b, i) => !used.has(i) && (a === b || (a.length >= 6 && b.length >= 6 && mdLev1(a, b))));
    if (k < 0) return false;
    used.add(k);
    return true;
  });
}

function mdPairKey(a, b) { return [a, b].sort().join('|'); }

function mdIgnored() { return new Set((state.settings && state.settings.matDupeIgnore) || []); }

// Wie viel spricht dafür, dass dieser Satz der „Hauptsatz“ bleibt? (Bestand und EAN zählen am meisten)
function mdKeepScore(m) {
  const it = typeof matInvItem === 'function' ? matInvItem(m) : null;
  return (it && Number(it.currentGrams) > 0 ? 4 : it ? 1 : 0) + (m.barcode ? 3 : 0) + (matHasMacros(m) ? 1 : 0)
    + (Number(m.movingAvgPrice) > 0 ? 1 : 0) + ((m.aliases || []).length ? 0.5 : 0);
}

// Alle Dublettenkandidaten unter den Rohwaren: [{ a, b, core, note, keepFirst }]
function mdFindDuplicates() {
  matEnsureState();
  const brands = mdBrandList();
  const ignored = mdIgnored();
  const rows = state.materials
    .filter(m => m && m.materialType === 'RAW' && m.name)
    .map(m => ({ m, p: mdProfile(m.name, brands) }))
    .filter(r => r.p.core.length);
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      const x = rows[i], y = rows[j];
      if (x.p.quals.join(',') !== y.p.quals.join(',')) continue;
      if (!mdSameCore(x.p.core, y.p.core)) continue;
      if (x.p.brands.length && y.p.brands.length && x.p.brands.join(',') !== y.p.brands.join(',')) continue; // verschiedene Marken
      if (x.m.barcode && y.m.barcode && x.m.barcode !== y.m.barcode) continue;                              // verschiedene Produkte
      if (ignored.has(mdPairKey(x.m.id, y.m.id))) continue;
      const sx = mdKeepScore(x.m), sy = mdKeepScore(y.m);
      const first = sx >= sy ? x : y, second = first === x ? y : x;
      out.push({
        a: first.m, b: second.m, core: x.p.core.join(' '),
        note: (!!x.p.brands.length !== !!y.p.brands.length) ? (typeof t === 'function' ? t('md.noteBrandMismatch') : 'Eine Seite nennt eine Marke, die andere nicht.') : ''
      });
    }
  }
  return out.sort((p, q) => p.core.localeCompare(q.core, 'de'));
}

// ---------- Zusammenführen ----------
function mdRepoint(node, from, to, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 8) return 0;
  let n = 0;
  if (Array.isArray(node)) { node.forEach(x => { n += mdRepoint(x, from, to, depth + 1); }); return n; }
  Object.keys(node).forEach(k => {
    const v = node[k];
    if (k === 'materialId' && v === from) { node[k] = to; n++; }
    else if (v && typeof v === 'object') n += mdRepoint(v, from, to, depth + 1);
  });
  return n;
}

// Prüft, ob drop in keep aufgehen darf. Rückgabe: Fehlertext oder null.
// Bestand auf beiden Seiten ist erlaubt (wird umgebucht); nur verschiedene Einheiten (g/ml) oder (im Auto-Modus) verschiedene EANs blockieren.
function mdMergeBlocker(keep, drop, { allowDifferentEan = false } = {}) {
  if (!keep || !drop || keep.id === drop.id) return typeof t === 'function' ? t('md.errInvalidSelection') : 'Ungültige Auswahl.';
  if (keep.materialType !== 'RAW' || drop.materialType !== 'RAW') return typeof t === 'function' ? t('md.errOnlyRaw') : 'Nur Rohwaren lassen sich zusammenführen.';
  if (!allowDifferentEan && keep.barcode && drop.barcode && keep.barcode !== drop.barcode) return typeof t === 'function' ? t('md.errDiffEan') : 'Beide haben verschiedene EANs – das sind verschiedene Produkte.';
  const dropSlug = matSlug(drop.name);
  const ki = matInvItem(keep);
  let di = matInvItem(drop);
  if (!di && state.inventory) {
    const dropAliasSet = new Set([dropSlug, ...(drop.aliases || [])].filter(Boolean));
    di = Object.values(state.inventory).find(it =>
      it && it.foodId && (!ki || it.foodId !== ki.foodId) && dropAliasSet.has(matSlug(it.name || it.foodId))
    ) || null;
  }
  if (di && ki && di !== ki && Number(di.currentGrams) > 0 && (di.unit === 'ml') !== (ki.unit === 'ml')) {
    return typeof t === 'function' ? t('md.errDiffUnit', { drop: drop.name, du: di.unit === 'ml' ? 'ml' : 'g', keep: keep.name, ku: ki.unit === 'ml' ? 'ml' : 'g' }) : `„${drop.name}“ wird in ${di.unit === 'ml' ? 'ml' : 'g'}, „${keep.name}“ in ${ki.unit === 'ml' ? 'ml' : 'g'} geführt – der Bestand lässt sich nicht umbuchen.`;
  }
  return null;
}

// drop geht in keep auf: Name wird Alias, Verweise (Stückliste, Belege, Log, Einkaufsliste, Bon-Aliase) zeigen auf keep. Backup zuvor (IndexedDB).
async function mdMerge(keepId, dropId, { allowDifferentEan = false, skipBackup = false, skipSave = false } = {}) {
  const keep = matById(keepId), drop = matById(dropId);
  const err = mdMergeBlocker(keep, drop, { allowDifferentEan });
  if (err) return err;
  if (!skipBackup) {
    try { await matBackupState('pre-merge'); } catch (e) { return typeof t === 'function' ? t('md.errNoBackup') : 'Backup nicht möglich – nichts geändert.'; }
  }
  const dropSlug = matSlug(drop.name);
  const ki = matInvItem(keep);
  let di = matInvItem(drop);
  if (!di && state.inventory) {
    const dropAliasSet = new Set([dropSlug, ...(drop.aliases || [])].filter(Boolean));
    di = Object.values(state.inventory).find(it =>
      it && it.foodId && (!ki || it.foodId !== ki.foodId) && dropAliasSet.has(matSlug(it.name || it.foodId))
    ) || null;
  }
  let moved = 0;
  if (di && ki && di !== ki && Number(di.currentGrams) > 0) {
    // Beide haben Bestand: Umbuchung als Inventurbeleg (Abgang am alten, Zugang am behaltenen Artikel zum übertragenen Wert → neuer Ø-Preis).
    const grams = Number(di.currentGrams) || 0;
    const value = Math.max(0, Number(di.totalValue) || 0);
    const res = postMaterialDocument({
      movementType: 'INV_ADJUSTMENT', postingDate: getTodayStr(), referenceId: 'merge_' + dropId,
      referenceLabel: typeof t === 'function' ? t('md.rebookLabel', { drop: drop.name, keep: keep.name }) : `Umbuchung (Harmonisierung): „${drop.name}“ → „${keep.name}“`, save: false,
      items: [
        { foodId: di.foodId, foodName: di.name, unit: di.unit, quantityGrams: -grams },
        { foodId: ki.foodId, foodName: ki.name, unit: ki.unit, quantityGrams: grams, totalValue: value }
      ]
    });
    if (!res.ok) return (res.errors || [])[0] || (typeof t === 'function' ? t('md.errRebookFailed') : 'Umbuchung des Bestands fehlgeschlagen – nichts geändert.');
    moved = grams;
  }
  if (di && !ki) {
    keep.invKey = di.foodId;   // Lagerartikel des anderen übernehmen
    di.name = keep.name;
    di.lastUpdated = new Date().toISOString();
  }
  const keepInvKey = keep.invKey || (ki && ki.foodId) || '';
  if (di && keepInvKey && di.foodId !== keepInvKey) {
    if (state.receiptAliases) {
      Object.keys(state.receiptAliases).forEach(ak => {
        if (state.receiptAliases[ak] && state.receiptAliases[ak].foodId === di.foodId) {
          state.receiptAliases[ak].foodId = keepInvKey;
        }
      });
      const dropAliasKey = typeof invNormalizeText === 'function' ? invNormalizeText(drop.name) : '';
      if (dropAliasKey && !state.receiptAliases[dropAliasKey]) {
        state.receiptAliases[dropAliasKey] = { foodId: keepInvKey, packSizeGrams: 0, consType: 'STOCK' };
      }
    }
    // BUG-01: Alle historischen Bewegungsdaten (Belege, Moves, Verderb, Bons, Daily-Log-Verbräuche) auf keepInvKey umhängen
    (state.materialDocuments || []).forEach(d => {
      if (!d || d.referenceId === 'merge_' + dropId) return;
      (d.items || []).forEach(l => {
        if (l && l.foodId === di.foodId) {
          l.foodId = keepInvKey;
          l.foodName = keep.name;
        }
      });
    });
    (state.invMoves || []).forEach(m => { if (m && m.key === di.foodId) m.key = keepInvKey; });
    (state.invWaste || []).forEach(w => { if (w && w.key === di.foodId) w.key = keepInvKey; });
    (state.purchases || []).forEach(p => {
      (p && p.items || []).forEach(it => {
        if (!it) return;
        if (it.invKey === di.foodId) it.invKey = keepInvKey;
        if (it.directKey === di.foodId) it.directKey = keepInvKey;
      });
    });
    Object.keys(state.logs || {}).forEach(dk => {
      const entries = (state.logs[dk] && state.logs[dk].entries) || [];
      entries.forEach(e => {
        (Array.isArray(e && e.inv) ? e.inv : []).forEach(b => {
          if (b && b.k === di.foodId) b.k = keepInvKey;
        });
      });
    });
    if (state.inventory && !(Number(di.currentGrams) > 0)) {
      delete state.inventory[di.foodId];
      if (typeof markDeletedId === 'function') markDeletedId('inv:' + di.foodId);
    }
  }
  if (state.inventory) {
    Object.keys(state.inventory).forEach(k => {
      if (k === keepInvKey) return;
      const it = state.inventory[k];
      if (it && !(Number(it.currentGrams) > 0) && matSlug(it.name || k) === dropSlug) {
        delete state.inventory[k];
        if (typeof markDeletedId === 'function') markDeletedId('inv:' + k);
      }
    });
  }
  if (!keep.barcode && drop.barcode) keep.barcode = drop.barcode;
  const nowEanIso = new Date().toISOString();
  (state.materialEans || []).forEach(e => {
    if (e && e.materialId === dropId) {
      e.materialId = keepId;
      e.updatedAt = nowEanIso;
    }
  });
  if (drop.barcode && typeof matAddEan === 'function') matAddEan(keepId, drop.barcode);
  if (!keep.brand && drop.brand) keep.brand = drop.brand;
  if (!keep.baseName && drop.baseName) keep.baseName = drop.baseName;
  if (!matHasMacros(keep) && matHasMacros(drop)) keep.macrosPerYield = drop.macrosPerYield;
  if (!(Number(keep.estPricePer100) > 0) && Number(drop.estPricePer100) > 0) {
    keep.estPricePer100 = drop.estPricePer100; keep.estPriceSrc = drop.estPriceSrc; keep.estPriceAt = drop.estPriceAt;
  }
  const keepSlug = matSlug(keep.name);
  keep.aliases = [...new Set([...(keep.aliases || []), ...(drop.aliases || []), matSlug(drop.name)])].filter(a => a !== keepSlug);
  keep.updatedAt = new Date().toISOString();
  state.bomItems.forEach(b => {
    if (b.componentMaterialId === dropId) b.componentMaterialId = keepId;
    if (b.parentMaterialId === dropId) b.parentMaterialId = keepId;
  });
  (state.recipes || []).forEach(rec => {
    (rec && rec.items || []).forEach(it => {
      if (!it) return;
      if (it.materialId === dropId || (di && it.foodId === di.foodId) || (!it.materialId && matSlug(it.name) === dropSlug)) {
        it.materialId = keepId;
        it.name = keep.name;
        if (it.foodId && keepInvKey) it.foodId = keepInvKey;
      }
    });
  });
  [state.logs, state.materialDocuments, state.purchases, state.recipes].forEach(root => mdRepoint(root, dropId, keepId));
  // Einkaufsliste aktualisieren: Verweise auf den alten Namen umbenennen bzw. zusammenfassen
  if (Array.isArray(state.shoppingList)) {
    const dropLow = String(drop.name || '').trim().toLowerCase();
    state.shoppingList.forEach(s => {
      if (s && String(s.name || '').trim().toLowerCase() === dropLow) s.name = keep.name;
    });
  }
  state.materials = state.materials.filter(m => m.id !== dropId);
  markDeletedId(dropId);
  if (!skipSave) saveState();
  return { moved };
}

// Mehrere Quell-Artikel auf einmal in einen Ziel-Artikel (Master) harmonisieren
async function mdHarmonize(keepId, dropIds) {
  const list = [...new Set((dropIds || []).filter(id => id && id !== keepId))];
  if (!keepId || !list.length) return typeof t === 'function' ? t('md.errHarmPick') : 'Bitte Ziel-Artikel und mindestens einen Quell-Artikel auswählen.';
  try { await matBackupState('pre-merge'); } catch (e) { return typeof t === 'function' ? t('md.errNoBackup') : 'Backup nicht möglich – nichts geändert.'; }
  let totalMoved = 0;
  let mergedCount = 0;
  for (const dropId of list) {
    const res = await mdMerge(keepId, dropId, { allowDifferentEan: true, skipBackup: true, skipSave: true });
    if (typeof res === 'string') return res;
    totalMoved += Number(res.moved) || 0;
    mergedCount++;
  }
  saveState();
  return { mergedCount, totalMoved };
}

// ---------- Oberfläche ----------
function mdButtonHtml() {
  return `
    <div class="grid grid-cols-2 gap-2">
      <button type="button" onclick="mdOpen()" class="w-full py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5">${uiIcon('search')}<span>${typeof t === 'function' ? t('md.btnCheckDupes') : 'Dubletten prüfen'}</span></button>
      <button type="button" onclick="mdOpenHarmonize()" class="w-full py-2.5 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5">${uiIcon('link')}<span>${typeof t === 'function' ? t('md.btnHarmonize') : 'Artikel harmonisieren'}</span></button>
    </div>`;
}

function mdSideHtml(m) {
  const it = matInvItem(m);
  const stock = it ? Number(it.currentGrams) || 0 : 0;
  const x = m.macrosPerYield || {};
  return `<div class="min-w-0 flex items-center justify-between gap-2">
    <div class="min-w-0 flex-1">
      <div class="text-xs font-semibold text-white truncate">${invEsc(m.name)}</div>
      <div class="text-[10px] text-zinc-500 truncate">${m.barcode ? 'EAN ' + invEsc(m.barcode) : (typeof t === 'function' ? t('md.noEan') : 'keine EAN')} · ${stock > 0 ? invFmtGrams(stock, matUnitLabel(m.baseUnit)) : (typeof t === 'function' ? t('md.noStock') : 'kein Bestand')}${matHasMacros(m) ? ` · ${Math.round(x.kcal)} kcal/${m.yieldQuantity}` : ` · ${typeof t === 'function' ? t('md.noMacros') : 'keine Nährwerte'}`}</div>
    </div>
    ${typeof matEanOpen === 'function' ? `<button type="button" onclick="matEanOpen('${invEsc(m.id)}')" title="Stammsatz bearbeiten" class="shrink-0 px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-300 text-[10px] font-semibold">✎</button>` : ''}
  </div>`;
}

function mdOpen(msg = '') {
  const pairs = mdFindDuplicates();
  const custom = ((state.settings && state.settings.matBrands) || []).join(', ');
  const cards = pairs.map(p => {
    const k = invEsc(p.a.id), l = invEsc(p.b.id);
    return `<div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5 space-y-2">
      <div class="text-[10px] text-zinc-500">${typeof t === 'function' ? t('md.sharedCore') : 'Gemeinsamer Kern:'} <span class="text-zinc-300">${invEsc(p.core)}</span>${p.note ? ' · ' + invEsc(p.note) : ''}</div>
      ${mdSideHtml(p.a)}${mdSideHtml(p.b)}
      <div class="flex flex-wrap gap-1.5">
        <button type="button" onclick="mdDoMerge('${k}','${l}')" class="flex-1 min-w-[40%] py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-[11px] font-semibold">${typeof t === 'function' ? t('md.btnKeep', { name: invEsc(p.a.name.slice(0, 18)) }) : `„${invEsc(p.a.name.slice(0, 18))}“ behalten`}</button>
        <button type="button" onclick="mdDoMerge('${l}','${k}')" class="flex-1 min-w-[40%] py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold">${typeof t === 'function' ? t('md.btnKeep', { name: invEsc(p.b.name.slice(0, 18)) }) : `„${invEsc(p.b.name.slice(0, 18))}“ behalten`}</button>
        <button type="button" onclick="mdIgnore('${k}','${l}')" class="w-full py-1.5 rounded-xl bg-zinc-900 border border-border text-zinc-400 text-[11px] font-semibold">${typeof t === 'function' ? t('md.btnNotDupe') : 'Kein Duplikat'}</button>
      </div>
    </div>`;
  }).join('');
  openModal(`
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${typeof t === 'function' ? t('md.btnCheckDupes') : 'Dubletten prüfen'}</h3>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('md.dupesDesc') : 'Gleiche Ware unter verschiedenem Namen (Singular/Plural, Deutsch/Englisch). Verschiedene Marken oder EANs gelten nie als Duplikat. Beim Zusammenführen wird zuvor ein Backup angelegt, der andere Name bleibt als Alias erhalten. Hat auch der andere Artikel Bestand, wird er per Inventurbeleg auf den behaltenen umgebucht.'}</p>
        </div>
        <button type="button" onclick="mdClose()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${msg ? `<div class="text-[11px] text-cyan-300">${invEsc(msg)}</div>` : ''}
      <div class="text-[11px] text-zinc-400">${pairs.length ? (pairs.length === 1 ? (typeof t === 'function' ? t('md.cand1') : '1 Kandidat') : (typeof t === 'function' ? t('md.candN', { n: pairs.length }) : `${pairs.length} Kandidaten`)) : (typeof t === 'function' ? t('md.noDupes') : 'Keine Dubletten gefunden.')}</div>
      <div class="space-y-2 max-h-[55vh] overflow-y-auto">${cards}</div>
      <label class="block text-[11px] text-zinc-400">${typeof t === 'function' ? t('md.brandsLabel') : 'Eigene Marken (kommagetrennt, werden nie zusammengeführt)'}
        <input id="mdBrandInput" type="text" value="${invEsc(custom)}" placeholder="${typeof t === 'function' ? t('md.brandsPh') : 'z. B. Seitenbacher, Bauer'}"
          class="mt-1 w-full bg-zinc-900 border border-border rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-500" />
      </label>
      <button type="button" onclick="mdSaveBrands()" class="w-full py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-[11px] font-semibold">${typeof t === 'function' ? t('md.btnSaveBrands') : 'Marken speichern &amp; neu prüfen'}</button>
    </div>`);
}

// Zurück ins Verzeichnis oder auf die geöffnete Artikelseite
function mdClose() {
  if (mdHarmState) {
    if (mdHarmState.aiAbortCtrl) {
      try { mdHarmState.aiAbortCtrl.abort(); } catch (e) {}
      mdHarmState.aiAbortCtrl = null;
    }
    mdHarmState.aiLoading = false;
  }
  closeModal();
  if (typeof invViewKey !== 'undefined' && invViewKey && state.inventory && state.inventory[invViewKey]) {
    render();
    return;
  }
  if (typeof openInventoryModal === 'function') openInventoryModal('materials');
}

async function mdDoMerge(keepId, dropId) {
  const keep = matById(keepId), drop = matById(dropId);
  const res = await mdMerge(keepId, dropId);
  if (typeof res === 'string') { mdOpen(res); return; }
  mdOpen();
  if (typeof showToast === 'function') showToast(`${typeof t === 'function' ? t('md.toastMerged', { drop: drop ? drop.name : '', keep: keep ? keep.name : '' }) : `✓ „${drop ? drop.name : ''}“ in „${keep ? keep.name : ''}“ zusammengeführt`}${res.moved ? (typeof t === 'function' ? t('md.toastMovedSuffix', { g: Math.round(res.moved) }) : ` · ${Math.round(res.moved)} g Bestand umgebucht`) : ''}`);
}

function mdIgnore(a, b) {
  state.settings = state.settings || {};
  state.settings.matDupeIgnore = [...new Set([...(state.settings.matDupeIgnore || []), mdPairKey(a, b)])];
  saveState();
  mdOpen();
}

function mdSaveBrands() {
  const v = String((document.getElementById('mdBrandInput') || {}).value || '');
  state.settings = state.settings || {};
  state.settings.matBrands = v.split(',').map(s => s.trim()).filter(Boolean);
  saveState();
  mdOpen();
}

// ---------- Manuelle Artikel-Harmonisierung (Vorschläge + Freiauswahl + KI) ----------
const MD_HARM_AI_SCHEMA = {
  type: 'object',
  properties: {
    matches: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          index: { type: 'integer' },
          reason: { type: 'string' },
          keepCandidate: { type: 'boolean' }
        },
        required: ['index', 'reason', 'keepCandidate']
      }
    }
  },
  required: ['matches']
};

const MD_HARM_AI_BATCH_SIZE = 50;
const MD_HARM_AI_CONCURRENCY = 2;
const MD_HARM_AI_TIMEOUT_MS = 10000;

let mdHarmState = {
  mode: 'groups', sourceId: '', keepId: '', dropIds: [], groupIds: [], filter: '',
  fromItem: false, showAllKeep: false, showAllDrops: false,
  aiLoading: false, aiError: '', aiDone: false, aiCancelled: false, aiSummary: '',
  aiProgress: null, aiSimilar: [], aiAbortCtrl: null, userTouched: false
};

function mdHarmApiKey() {
  const keyName = typeof GEMINI_KEY_STORAGE === 'string' ? GEMINI_KEY_STORAGE : 'fuel_and_flow_gemini_key';
  return (localStorage.getItem(keyName) || '').trim();
}

function mdHarmCombinedSimilar(sourceId) {
  if (!sourceId) return [];
  const local = mdFindSimilar(sourceId);
  const ai = (mdHarmState && mdHarmState.sourceId === sourceId && Array.isArray(mdHarmState.aiSimilar))
    ? mdHarmState.aiSimilar : [];
  if (!ai.length) return local;
  const byId = new Map();
  local.forEach(x => byId.set(x.m.id, { ...x }));
  ai.forEach((x, idx) => {
    const prev = byId.get(x.m.id);
    if (prev) {
      prev.aiReason = x.reason || '';
      prev.keepCandidate = x.keepCandidate;
    } else {
      byId.set(x.m.id, { m: x.m, shared: [], score: 100 - idx, aiReason: x.reason || '', keepCandidate: x.keepCandidate });
    }
  });
  return [...byId.values()];
}

const mdHarmAiCache = new Map();

function mdHarmHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function mdHarmChunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

function mdHarmIs429(err) {
  const msg = String((err && err.message) || err || '');
  return /\b429\b|rate.?limit|quota|resource.?exhausted|too many requests/i.test(msg);
}

function mdHarmSleep(ms, signal) {
  return new Promise((resolve) => {
    if (signal && signal.aborted) { resolve(); return; }
    const t = setTimeout(() => {
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(t);
      resolve();
    }
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
  });
}

function mdHarmAiStatusHtml() {
  if (!mdHarmState || !mdHarmState.fromItem || !mdHarmState.sourceId) return '';
  const srcEsc = invEsc(mdHarmState.sourceId);
  if (mdHarmState.aiLoading) {
    const p = mdHarmState.aiProgress || { doneItems: 0, totalItems: 0, doneBatches: 0, totalBatches: 0, currentLabel: '' };
    const total = Math.max(0, Number(p.totalItems) || 0);
    const done = Math.min(total, Math.max(0, Number(p.doneItems) || 0));
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const batchInfo = p.totalBatches > 1 ? ` · Batch ${Math.min(p.doneBatches + 1, p.totalBatches)}/${p.totalBatches}` : '';
    return `
      <div class="rounded-xl bg-cyan-500/10 border border-cyan-500/35 px-3 py-2.5 text-xs text-cyan-200 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="inline-block w-2 h-2 rounded-full bg-cyan-400 animate-ping shrink-0"></span>
            <span class="truncate">${typeof t === 'function' ? t('md.aiChecking', { done, total, pct, batch: batchInfo }) : `KI prüft Artikel: <b>${done} / ${total}</b> (${pct}%)${batchInfo}`}</span>
          </div>
          <button type="button" onclick="mdHarmAiCancel()" class="shrink-0 px-2 py-0.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 border border-cyan-500/35 text-cyan-300 font-semibold">${typeof t === 'function' ? t('md.btnCancel') : 'Abbrechen'}</button>
        </div>
        <div class="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
          <div class="h-full bg-cyan-400 transition-all duration-200" style="width: ${pct}%"></div>
        </div>
      </div>`;
  }
  if (mdHarmState.aiError) {
    return `
      <div class="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3 py-2 text-xs text-rose-200 flex items-center justify-between gap-2">
        <span class="min-w-0 break-words">${invEsc(mdHarmState.aiError)}</span>
        <button type="button" onclick="mdHarmAiSuggest('${srcEsc}', true)" class="shrink-0 underline font-semibold">${typeof t === 'function' ? t('md.btnRetry') : 'Erneut'}</button>
      </div>`;
  }
  if (mdHarmState.aiCancelled) {
    const p = mdHarmState.aiProgress || {};
    const partial = Array.isArray(mdHarmState.aiSimilar) ? mdHarmState.aiSimilar.length : 0;
    const progressTxt = p.totalItems ? ` (${p.doneItems || 0} / ${p.totalItems} geprüft)` : '';
    const matchTxt = partial ? ` · ${partial} Treffer behalten` : '';
    return `
      <div class="flex items-center justify-between gap-2 text-[11px] rounded-xl bg-zinc-900/80 border border-border px-3 py-2">
        <span class="text-zinc-300">${typeof t === 'function' ? t('md.aiCancelled', { prog: progressTxt, match: matchTxt }) : `KI-Suche abgebrochen${progressTxt}${matchTxt}.`}</span>
        <button type="button" onclick="mdHarmAiSuggest('${srcEsc}', true)" class="shrink-0 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 font-semibold">${typeof t === 'function' ? t('md.btnRetrySpark') : '✨ Erneut'}</button>
      </div>`;
  }
  const summaryText = mdHarmState.aiDone
    ? (mdHarmState.aiSummary || (mdHarmState.aiSimilar.length ? (mdHarmState.aiSimilar.length === 1 ? (typeof t === 'function' ? t('md.aiFoundOne') : '✨ KI hat 1 passenden Artikel gefunden') : (typeof t === 'function' ? t('md.aiFoundMany', { n: mdHarmState.aiSimilar.length }) : `✨ KI hat ${mdHarmState.aiSimilar.length} passende Artikel gefunden`)) : (typeof t === 'function' ? t('md.aiNone') : 'KI hat keine weiteren passenden Artikel gefunden.')))
    : (typeof t === 'function' ? t('md.aiPromptHint') : 'Sprach- oder Synonym-Treffer nicht dabei?');
  return `
    <div class="flex items-center justify-between gap-2 text-[11px]">
      <span class="text-zinc-400 min-w-0">${invEsc(summaryText)}</span>
      <button type="button" onclick="mdHarmAiSuggest('${srcEsc}', true)" class="shrink-0 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 font-semibold">✨ ${mdHarmState.aiDone ? (typeof t === 'function' ? t('md.btnAiRepeat') : 'KI-Suche wiederholen') : (typeof t === 'function' ? t('md.btnAiSearch') : 'Mit KI suchen')}</button>
    </div>`;
}

function mdHarmUpdateAiStatusUi() {
  const el = typeof document !== 'undefined' ? document.getElementById('mdHarmAiStatus') : null;
  if (el) {
    el.innerHTML = mdHarmAiStatusHtml();
    return true;
  }
  return false;
}

function mdHarmApplyAiMatches(src, aiMatches) {
  mdHarmState.aiSimilar = aiMatches;
  mdHarmState.aiLoading = false;
  mdHarmState.aiDone = true;
  mdHarmState.aiCancelled = false;
  mdHarmState.aiAbortCtrl = null;
  if (aiMatches.length && !mdHarmState.userTouched) {
    if (mdHarmState.sourceAsKeep) {
      mdHarmState.keepId = src.id;
      mdHarmState.dropIds = [aiMatches[0].m.id];
      mdHarmState.showAllDrops = false;
    } else {
      mdHarmState.keepId = aiMatches[0].m.id;
      mdHarmState.dropIds = [src.id];
      mdHarmState.showAllKeep = false;
      mdHarmState.showAllDrops = false;
    }
  }
  mdHarmRender();
}

async function mdHarmAiSuggest(sourceId, forceRefresh = false) {
  const src = matById(sourceId);
  if (!src || src.materialType !== 'RAW' || !mdHarmState || mdHarmState.sourceId !== sourceId) return;
  if (mdHarmState.aiLoading && !forceRefresh) return;

  const apiKey = mdHarmApiKey();
  if (!apiKey) {
    mdHarmState.aiLoading = false;
    mdHarmState.aiError = typeof t === 'function' ? t('md.errNoKey') : 'Bitte zuerst einen Gemini API-Key in den Einstellungen hinterlegen.';
    if (!mdHarmUpdateAiStatusUi()) mdHarmRender();
    return;
  }
  if (typeof invCallGemini !== 'function') {
    mdHarmState.aiLoading = false;
    mdHarmState.aiError = typeof t === 'function' ? t('md.errNoAiMod') : 'KI-Modul nicht verfügbar.';
    if (!mdHarmUpdateAiStatusUi()) mdHarmRender();
    return;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    mdHarmState.aiLoading = false;
    mdHarmState.aiError = typeof t === 'function' ? t('md.errOffline') : 'Keine Internetverbindung – KI-Suche nicht möglich.';
    if (!mdHarmUpdateAiStatusUi()) mdHarmRender();
    return;
  }

  const ignored = mdIgnored();
  const srcNonFood = Boolean(src.nonFood);
  const seenCandIds = new Set();
  const candidates = (state.materials || [])
    .filter(m => m && m.materialType === 'RAW' && m.name && m.id !== sourceId)
    .filter(m => {
      if (seenCandIds.has(m.id)) return false;
      if (Boolean(m.nonFood) !== srcNonFood || ignored.has(mdPairKey(sourceId, m.id)) || mdHarmUnitConflict(src, m) || mdHarmMacroConflict(src, m)) return false;
      seenCandIds.add(m.id);
      return true;
    });

  if (!candidates.length) {
    mdHarmState.aiLoading = false;
    mdHarmState.aiDone = true;
    mdHarmState.aiCancelled = false;
    mdHarmState.aiError = '';
    mdHarmState.aiSimilar = [];
    mdHarmState.aiProgress = null;
    mdHarmState.aiSummary = typeof t === 'function' ? t('md.errNoCandidates') : 'Keine weiteren prüfbaren Rohwaren im Stamm vorhanden.';
    mdHarmRender();
    return;
  }

  const candSig = mdHarmHash(candidates.map(m => `${m.id}:${m.name}`).join('|'));
  const cacheKey = `${sourceId}|${src.name}|${candSig}`;
  if (!forceRefresh && mdHarmAiCache.has(cacheKey)) {
    const cached = mdHarmAiCache.get(cacheKey).filter(x => matById(x.m.id));
    mdHarmState.aiError = '';
    mdHarmState.aiSummary = cached.length
      ? (cached.length === 1 ? (typeof t === 'function' ? t('md.aiCacheHit1') : '✨ 1 passenden Artikel aus Cache geladen') : (typeof t === 'function' ? t('md.aiCacheHitN', { n: cached.length }) : `✨ ${cached.length} passende Artikel aus Cache geladen`))
      : (typeof t === 'function' ? t('md.aiCacheNone') : 'Keine passenden Artikel gefunden (Cache).');
    mdHarmApplyAiMatches(src, cached);
    return;
  }

  if (mdHarmState.aiAbortCtrl) {
    try { mdHarmState.aiAbortCtrl.abort(); } catch (e) {}
  }
  const ctrl = new AbortController();
  mdHarmState.aiAbortCtrl = ctrl;
  mdHarmState.aiLoading = true;
  mdHarmState.aiError = '';
  mdHarmState.aiCancelled = false;
  mdHarmState.aiDone = false;
  mdHarmState.aiSummary = '';

  const batches = mdHarmChunk(candidates, MD_HARM_AI_BATCH_SIZE);
  const progress = {
    doneItems: 0,
    totalItems: candidates.length,
    doneBatches: 0,
    totalBatches: batches.length,
    failedBatches: 0,
    currentLabel: ''
  };
  mdHarmState.aiProgress = progress;
  if (!mdHarmUpdateAiStatusUi()) mdHarmRender();

  const seenMatchIds = new Set();
  const collectedMatches = [];
  let firstError = '';
  let nextBatchIdx = 0;

  const callBatch = async (batch) => {
    const candLines = batch.map((m, i) => `${i}:${m.name}`).join('\n');
    const prompt = [
      `Finde bis zu 5 Kandidaten, die dasselbe Produkt wie "${src.name}" sind (inkl. EN↔DE, Synonyme, Singular/Plural, Marke vs. Basisartikel; keine verschiedenen Produkte wie Apfel vs. Apfelsaft).`,
      'Kandidaten:',
      candLines,
      'JSON: matches=[{index: Zahl, reason: "max 4 Wörter DE", keepCandidate: true wenn Kandidat besserer Mastername sonst false}].'
    ].join('\n');

    const runOnce = () => {
      let guardTimer;
      const timeoutGuard = new Promise((_, reject) => {
        guardTimer = setTimeout(() => reject(new Error(typeof t === 'function' ? t('md.errAiTimeout') : 'Zeitüberschreitung bei KI-Antwort.')), MD_HARM_AI_TIMEOUT_MS + 2500);
      });
      return Promise.race([
        invCallGemini(apiKey, [{ text: prompt }], MD_HARM_AI_SCHEMA, ctrl.signal, {
          temperature: 0,
          maxOutputTokens: 768,
          timeoutMs: MD_HARM_AI_TIMEOUT_MS
        }),
        timeoutGuard
      ]).finally(() => clearTimeout(guardTimer));
    };

    try {
      return await runOnce();
    } catch (err) {
      if (ctrl.signal.aborted || (err && err.message === '__cancelled__')) throw err;
      if (mdHarmIs429(err)) {
        await mdHarmSleep(1200, ctrl.signal);
        if (ctrl.signal.aborted) throw new Error('__cancelled__');
        return await runOnce();
      }
      throw err;
    }
  };

  const worker = async () => {
    while (nextBatchIdx < batches.length) {
      if (ctrl.signal.aborted || !mdHarmState || mdHarmState.aiAbortCtrl !== ctrl) return;
      const idx = nextBatchIdx++;
      const batch = batches[idx];
      try {
        const res = await callBatch(batch);
        if (ctrl.signal.aborted || !mdHarmState || mdHarmState.aiAbortCtrl !== ctrl) return;
        const rows = Array.isArray(res && res.matches) ? res.matches : [];
        rows.forEach(x => {
          if (!x || typeof x !== 'object') return;
          const mIdx = Number(x.index);
          if (!Number.isInteger(mIdx) || mIdx < 0 || mIdx >= batch.length) return;
          const cand = batch[mIdx];
          if (!cand || seenMatchIds.has(cand.id)) return;
          seenMatchIds.add(cand.id);
          collectedMatches.push({
            m: cand,
            reason: String(x.reason || (typeof t === 'function' ? t('md.aiHitDefault') : 'KI-Treffer')).trim(),
            keepCandidate: Boolean(x.keepCandidate)
          });
        });
      } catch (err) {
        if (ctrl.signal.aborted || (err && err.message === '__cancelled__')) return;
        progress.failedBatches++;
        if (!firstError) firstError = (err && err.message) ? err.message : (typeof t === 'function' ? t('md.errAiReq') : 'KI-Anfrage fehlgeschlagen.');
      } finally {
        if (!ctrl.signal.aborted && mdHarmState && mdHarmState.aiAbortCtrl === ctrl) {
          progress.doneItems = Math.min(progress.totalItems, progress.doneItems + batch.length);
          progress.doneBatches++;
          mdHarmUpdateAiStatusUi();
        }
      }
    }
  };

  try {
    const workerCount = Math.min(MD_HARM_AI_CONCURRENCY, batches.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    if (!mdHarmState || mdHarmState.aiAbortCtrl !== ctrl) return;

    if (ctrl.signal.aborted) {
      if (collectedMatches.length) mdHarmState.aiSimilar = collectedMatches;
      mdHarmState.aiCancelled = true;
      mdHarmState.aiLoading = false;
      mdHarmState.aiAbortCtrl = null;
      mdHarmRender();
      return;
    }

    if (progress.failedBatches >= batches.length) {
      mdHarmState.aiLoading = false;
      mdHarmState.aiAbortCtrl = null;
      mdHarmState.aiError = firstError || (typeof t === 'function' ? t('md.errAiSearch') : 'KI-Suche fehlgeschlagen.');
      mdHarmRender();
      return;
    }

    if (progress.failedBatches === 0) {
      mdHarmAiCache.set(cacheKey, collectedMatches);
      mdHarmState.aiSummary = collectedMatches.length
        ? (typeof t === 'function' ? t('md.aiDoneFound', { n: collectedMatches.length, total: candidates.length }) : `✨ KI hat ${collectedMatches.length} passende Artikel gefunden (${candidates.length} / ${candidates.length} geprüft)`)
        : (typeof t === 'function' ? t('md.aiDoneNone', { total: candidates.length }) : `KI hat keine weiteren passenden Artikel gefunden (${candidates.length} / ${candidates.length} geprüft).`);
    } else {
      mdHarmState.aiSummary = typeof t === 'function' ? t('md.aiPartial', { hits: collectedMatches.length, failed: progress.failedBatches, batches: batches.length, err: firstError || 'Error' }) : `⚠️ ${collectedMatches.length} Treffer · ${progress.failedBatches} von ${batches.length} Batches fehlgeschlagen (${firstError || 'Fehler'})`;
    }
    mdHarmApplyAiMatches(src, collectedMatches);
  } catch (err) {
    if (!mdHarmState || mdHarmState.aiAbortCtrl !== ctrl) return;
    if (ctrl.signal.aborted || (err && err.message === '__cancelled__')) {
      if (collectedMatches.length) mdHarmState.aiSimilar = collectedMatches;
      mdHarmState.aiCancelled = true;
      mdHarmState.aiLoading = false;
      mdHarmState.aiAbortCtrl = null;
      mdHarmRender();
      return;
    }
    mdHarmState.aiLoading = false;
    mdHarmState.aiAbortCtrl = null;
    mdHarmState.aiError = (err && err.message) ? err.message : (typeof t === 'function' ? t('md.errAiSearch') : 'KI-Suche fehlgeschlagen.');
    mdHarmRender();
  } finally {
    if (mdHarmState && mdHarmState.aiAbortCtrl === ctrl) {
      mdHarmState.aiLoading = false;
      mdHarmState.aiAbortCtrl = null;
    }
  }
}

function mdHarmAiCancel() {
  if (!mdHarmState) return;
  mdHarmState.aiCancelled = true;
  mdHarmState.aiLoading = false;
  if (mdHarmState.aiAbortCtrl) {
    try { mdHarmState.aiAbortCtrl.abort(); } catch (e) {}
    mdHarmState.aiAbortCtrl = null;
  }
  if (!mdHarmUpdateAiStatusUi()) mdHarmRender();
}

function mdHarmTokens(m, brands) {
  const p = mdProfile(m.name, brands);
  const list = p.core.length ? p.core : invNormalizeText(m.name).split(/\s+/).filter(t => t.length >= 3 && !MD_NEUTRAL.has(t));
  return [...new Set(list.filter(t => t.length >= 4))];
}

// Zeichen-Trigramm-Ähnlichkeit (Dice) für neue Wörter ohne feste Synonym-Liste
function mdTrigramDice(a, b) {
  if (a === b) return 1;
  if (a.length < 6 || b.length < 6) return 0;
  const tris = s => {
    const set = new Set();
    for (let i = 0; i <= s.length - 3; i++) set.add(s.slice(i, i + 3));
    return set;
  };
  const A = tris(a), B = tris(b);
  let inter = 0;
  A.forEach(t => { if (B.has(t)) inter++; });
  return (2 * inter) / (A.size + B.size);
}

function mdHarmTokensMatch(a, b) {
  return a === b || (a.length >= 6 && b.length >= 6 && (mdLev1(a, b) || mdTrigramDice(a, b) >= 0.72));
}

function mdHarmUnitConflict(a, b) {
  const ai = matInvItem(a), bi = matInvItem(b);
  return !!(ai && bi && ai !== bi && Number(ai.currentGrams) > 0 && Number(bi.currentGrams) > 0 && (ai.unit === 'ml') !== (bi.unit === 'ml'));
}

// Komposita automatisch anhand des eigenen Stamm-Vokabulars zerlegen (z. B. „Kidneybohnen“ → „kidney“ + „bohn“)
function mdHarmExpandCompounds(rows) {
  const vocab = new Set();
  rows.forEach(r => r.toks.forEach(t => { if (t.length >= 4) vocab.add(t); }));
  const parts = [...vocab];
  rows.forEach(r => {
    const expanded = [];
    r.toks.forEach(t => {
      if (t.length < 8) { expanded.push(t); return; }
      let split = null;
      for (let i = 0; i < parts.length && !split; i++) {
        const p1 = parts[i];
        if (p1 === t || p1.length < 4 || p1.length > t.length - 4 || !t.startsWith(p1)) continue;
        const rest = t.slice(p1.length);
        for (const fuge of ['', 's', 'n', 'en']) {
          if (fuge && !rest.startsWith(fuge)) continue;
          const tail = rest.slice(fuge.length);
          if (tail.length >= 4 && vocab.has(tail)) { split = [p1, tail]; break; }
        }
      }
      if (split) expanded.push(...split);
      else expanded.push(t);
    });
    r.toks = [...new Set(expanded)];
  });
}

// Dynamische Wortspezifität (IDF) aus dem gesamten Stamm: häufige Wörter wie „Bohnen“, „Milch“, „Creme“
// erhalten automatisch ein niedriges Gewicht, seltene/spezifische Wörter (z. B. „Kidney“, „Matcha“) ein hohes.
function mdHarmBuildStats(rows) {
  const df = new Map();
  rows.forEach(r => {
    new Set(r.toks).forEach(t => df.set(t, (df.get(t) || 0) + 1));
  });
  const docCount = Math.max(1, rows.length);
  const idf = t => {
    const f = df.get(t) || 1;
    return Math.log((docCount + 1) / (f + 0.5)) + 0.5;
  };
  return { df, docCount, idf };
}

// Nährwert-Plausibilität: verhindert Matches zwischen völlig verschiedenen Produktwelten (wenn Makros gepflegt sind)
function mdHarmMacroConflict(mA, mB) {
  const kA = Number(mA && mA.macrosPerYield && mA.macrosPerYield.kcal) || 0;
  const kB = Number(mB && mB.macrosPerYield && mB.macrosPerYield.kcal) || 0;
  if (kA <= 0 || kB <= 0) return false;
  const yA = Number(mA.yieldQuantity) || 100;
  const yB = Number(mB.yieldQuantity) || 100;
  const cA = (kA / yA) * 100, cB = (kB / yB) * 100;
  if (Math.min(cA, cB) < 20) return Math.abs(cA - cB) > 180;
  return Math.max(cA, cB) / Math.min(cA, cB) > 3.8;
}

// Gewichteter Ähnlichkeits-Score zweier Token-Listen (0 = kein sinnvolles Paar)
function mdHarmPairScore(toksA, toksB, stats) {
  if (!toksA.length || !toksB.length) return 0;
  const usedB = new Set();
  const matches = [];
  toksA.forEach(tA => {
    const idx = toksB.findIndex((tB, i) => !usedB.has(i) && mdHarmTokensMatch(tA, tB));
    if (idx >= 0) {
      usedB.add(idx);
      matches.push([tA, toksB[idx]]);
    }
  });
  if (!matches.length) return 0;
  const sumA = toksA.reduce((s, t) => s + stats.idf(t), 0) || 1;
  const sumB = toksB.reduce((s, t) => s + stats.idf(t), 0) || 1;
  const sharedIdf = matches.reduce((s, [a, b]) => s + Math.min(stats.idf(a), stats.idf(b)), 0);
  const wJaccard = sharedIdf / Math.max(0.01, sumA + sumB - sharedIdf);
  const wMinOverlap = sharedIdf / Math.min(sumA, sumB);
  if (matches.length === 1) {
    const [a, b] = matches[0];
    const bothSingle = toksA.length === 1 && toksB.length === 1;
    const maxDf = Math.max(stats.df.get(a) || 1, stats.df.get(b) || 1);
    const tooCommon = !bothSingle && maxDf >= Math.max(3, Math.ceil(stats.docCount * 0.04));
    if (tooCommon || wMinOverlap < 0.5 || wJaccard < 0.42) return 0;
  } else {
    if (wJaccard < 0.34 && wMinOverlap < 0.62) return 0;
  }
  return sharedIdf * 1.5 + wJaccard * 5 + wMinOverlap * 2;
}

// Ähnliche Rohwaren zu einem bestimmten Artikel (für die Ziel-Auswahl beim Start vom Artikel)
function mdFindSimilar(sourceId) {
  if (typeof matEnsureState === 'function') matEnsureState();
  const src = matById(sourceId);
  if (!src || src.materialType !== 'RAW') return [];
  const brands = mdBrandList();
  const rows = (state.materials || [])
    .filter(m => m && m.materialType === 'RAW' && m.name)
    .map(m => ({ m, toks: mdHarmTokens(m, brands) }));
  mdHarmExpandCompounds(rows);
  const stats = mdHarmBuildStats(rows);
  const srcRow = rows.find(r => r.m.id === sourceId);
  if (!srcRow || !srcRow.toks.length) return [];
  const ignored = mdIgnored();
  const out = [];
  rows.forEach(r => {
    const m = r.m;
    if (m.id === sourceId || ignored.has(mdPairKey(sourceId, m.id)) || mdHarmUnitConflict(src, m) || mdHarmMacroConflict(src, m)) return;
    const shared = r.toks.filter(t => srcRow.toks.some(st => mdHarmTokensMatch(st, t)));
    if (!shared.length) return;
    const pairScore = mdHarmPairScore(srcRow.toks, r.toks, stats);
    if (pairScore <= 0 && shared.length < 2) return;
    const union = new Set([...srcRow.toks, ...r.toks]).size || 1;
    const score = (pairScore || (shared.length / union) * 6) + mdKeepScore(m) * 0.25;
    out.push({ m, shared, score });
  });
  return out.sort((a, b) => b.score - a.score || String(a.m.name || '').localeCompare(String(b.m.name || ''), 'de'));
}

// Gruppen begrifflich ähnlicher Rohwaren (für globale Harmonisierungsvorschläge, ohne transitive Ketten)
function mdFindHarmonizeGroups() {
  if (typeof matEnsureState === 'function') matEnsureState();
  const brands = mdBrandList();
  const rows = (state.materials || [])
    .filter(m => m && m.materialType === 'RAW' && m.name)
    .map(m => ({ m, toks: mdHarmTokens(m, brands) }))
    .filter(r => r.toks.length);
  mdHarmExpandCompounds(rows);
  const stats = mdHarmBuildStats(rows);

  const ignored = mdIgnored();
  const pairs = [];
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      if (ignored.has(mdPairKey(rows[i].m.id, rows[j].m.id)) || mdHarmUnitConflict(rows[i].m, rows[j].m) || mdHarmMacroConflict(rows[i].m, rows[j].m)) continue;
      const score = mdHarmPairScore(rows[i].toks, rows[j].toks, stats);
      if (score > 0) pairs.push({ i, j, score });
    }
  }
  pairs.sort((a, b) => b.score - a.score);

  const assigned = new Set();
  const groups = [];
  const adj = new Map();
  pairs.forEach(p => {
    if (!adj.has(p.i)) adj.set(p.i, []);
    if (!adj.has(p.j)) adj.set(p.j, []);
    adj.get(p.i).push(p.j);
    adj.get(p.j).push(p.i);
  });

  pairs.forEach(({ i, j }) => {
    if (assigned.has(i) || assigned.has(j)) return;
    const anchor = mdKeepScore(rows[j].m) > mdKeepScore(rows[i].m) ? j : i;
    const cluster = [anchor];
    assigned.add(anchor);
    const neighbors = (adj.get(anchor) || []).filter(n => !assigned.has(n));
    neighbors.forEach(n => {
      if (cluster.some(c => ignored.has(mdPairKey(rows[c].m.id, rows[n].m.id)))) return;
      const compatCount = cluster.filter(c => !mdHarmUnitConflict(rows[c].m, rows[n].m) && !mdHarmMacroConflict(rows[c].m, rows[n].m) && mdHarmPairScore(rows[c].toks, rows[n].toks, stats) > 0).length;
      if (compatCount >= Math.ceil(cluster.length / 2)) {
        cluster.push(n);
        assigned.add(n);
      }
    });
    if (cluster.length < 2) { assigned.delete(anchor); return; }
    const members = cluster.map(idx => rows[idx].m).sort((a, b) => mdKeepScore(b) - mdKeepScore(a) || String(a.name || '').localeCompare(String(b.name || ''), 'de'));
    groups.push({ members, keep: members[0], drops: members.slice(1) });
  });
  return groups.sort((a, b) => b.members.length - a.members.length || String(a.keep.name || '').localeCompare(String(b.keep.name || ''), 'de'));
}

function mdOpenHarmonize(preselectedDropId = '', preselectedKeepId = '') {
  if (typeof matEnsureState === 'function') matEnsureState();
  if (mdHarmState && mdHarmState.aiAbortCtrl) {
    try { mdHarmState.aiAbortCtrl.abort(); } catch (e) {}
  }
  const raws = (state.materials || []).filter(m => m && m.materialType === 'RAW')
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'de'));
  if (preselectedDropId) {
    const similar = mdFindSimilar(preselectedDropId);
    const defaultKeep = preselectedKeepId || (similar[0] && similar[0].m.id) || '';
    mdHarmState = {
      mode: 'manual',
      sourceId: preselectedDropId,
      keepId: defaultKeep,
      dropIds: defaultKeep === preselectedDropId ? [] : [preselectedDropId],
      groupIds: [],
      filter: '',
      fromItem: true,
      sourceAsKeep: false,
      showAllKeep: !similar.length,
      showAllDrops: false,
      aiLoading: false,
      aiError: '',
      aiDone: false,
      aiCancelled: false,
      aiSummary: '',
      aiProgress: null,
      aiSimilar: [],
      aiAbortCtrl: null,
      userTouched: false
    };
    mdHarmRender();
    if (!similar.length && mdHarmApiKey() && typeof invCallGemini === 'function') {
      mdHarmAiSuggest(preselectedDropId);
    }
    return;
  } else {
    const groups = mdFindHarmonizeGroups();
    const defaultKeep = preselectedKeepId || (raws[0] && raws[0].id) || '';
    mdHarmState = {
      mode: groups.length ? 'groups' : 'manual',
      sourceId: '',
      keepId: defaultKeep,
      dropIds: [],
      groupIds: [],
      filter: '',
      fromItem: false,
      sourceAsKeep: false,
      showAllKeep: true,
      showAllDrops: true,
      aiLoading: false,
      aiError: '',
      aiDone: false,
      aiCancelled: false,
      aiSummary: '',
      aiProgress: null,
      aiSimilar: [],
      aiAbortCtrl: null,
      userTouched: false
    };
  }
  mdHarmRender();
}

function mdHarmPickGroup(keepId, dropCsv) {
  const drops = String(dropCsv || '').split(',').filter(Boolean).filter(id => id !== keepId);
  mdHarmState.mode = 'manual';
  mdHarmState.keepId = keepId || '';
  mdHarmState.dropIds = drops;
  mdHarmState.groupIds = [keepId, ...drops].filter(Boolean);
  mdHarmState.filter = '';
  mdHarmState.showAllKeep = false;
  mdHarmState.showAllDrops = false;
  mdHarmRender();
}

function mdHarmSetMode(mode) {
  mdHarmState.mode = mode === 'groups' ? 'groups' : 'manual';
  if (mdHarmState.mode === 'manual') {
    mdHarmState.groupIds = [];
    mdHarmState.dropIds = [];
    mdHarmState.filter = '';
    mdHarmState.showAllKeep = true;
    mdHarmState.showAllDrops = true;
  }
  mdHarmRender();
}

function mdHarmFlipDirection() {
  if (!mdHarmState || !mdHarmState.fromItem || !mdHarmState.sourceId) return;
  const srcId = mdHarmState.sourceId;
  const similar = mdHarmCombinedSimilar(srcId);
  mdHarmState.userTouched = true;
  mdHarmState.sourceAsKeep = !mdHarmState.sourceAsKeep;
  if (mdHarmState.sourceAsKeep) {
    const prevKeep = mdHarmState.keepId && mdHarmState.keepId !== srcId ? mdHarmState.keepId : '';
    const firstSim = similar[0] ? similar[0].m.id : '';
    const dropTarget = prevKeep || firstSim;
    mdHarmState.keepId = srcId;
    mdHarmState.dropIds = dropTarget ? [dropTarget] : [];
    mdHarmState.showAllDrops = !similar.length;
  } else {
    const prevDrop = mdHarmState.dropIds.find(id => id && id !== srcId) || '';
    const firstSim = similar[0] ? similar[0].m.id : '';
    mdHarmState.keepId = prevDrop || firstSim || '';
    mdHarmState.dropIds = [srcId];
    mdHarmState.showAllKeep = !similar.length;
    mdHarmState.showAllDrops = false;
  }
  mdHarmRender();
}

function mdHarmToggleAllKeep() {
  mdHarmState.userTouched = true;
  mdHarmState.showAllKeep = !mdHarmState.showAllKeep;
  mdHarmRender();
}

function mdHarmToggleAllDrops() {
  mdHarmState.userTouched = true;
  mdHarmState.showAllDrops = !mdHarmState.showAllDrops;
  mdHarmRender();
}

function mdHarmSetKeep(id) {
  mdHarmState.userTouched = true;
  mdHarmState.keepId = id || '';
  mdHarmState.dropIds = mdHarmState.dropIds.filter(x => x !== mdHarmState.keepId);
  mdHarmRender();
}

function mdHarmToggleDrop(id) {
  if (!id || id === mdHarmState.keepId) return;
  mdHarmState.userTouched = true;
  if (mdHarmState.dropIds.includes(id)) mdHarmState.dropIds = mdHarmState.dropIds.filter(x => x !== id);
  else mdHarmState.dropIds = [...mdHarmState.dropIds, id];
  mdHarmRender();
}

function mdHarmFilter(val) {
  mdHarmState.filter = String(val || '');
  const listEl = document.getElementById('mdHarmDropList');
  if (listEl) listEl.innerHTML = mdHarmDropRowsHtml();
}

function mdHarmIgnorePairs(pairs) {
  if (!pairs.length) return;
  state.settings = state.settings || {};
  state.settings.matDupeIgnore = [...new Set([...(state.settings.matDupeIgnore || []), ...pairs])];
  saveState();
}

function mdHarmIgnoreGroup(idsCsv) {
  const ids = String(idsCsv || '').split(',').filter(Boolean);
  const pairs = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) pairs.push(mdPairKey(ids[i], ids[j]));
  }
  mdHarmIgnorePairs(pairs);
  mdHarmState.mode = 'groups';
  mdHarmState.groupIds = [];
  mdHarmState.dropIds = [];
  mdHarmRender(typeof t === 'function' ? t('md.msgGroupIgnored') : '✓ Gruppe als unterschiedliche Stammsätze markiert');
}

function mdHarmIgnoreOne(keepId, dropId) {
  if (!keepId || !dropId || keepId === dropId) return;
  mdHarmIgnorePairs([mdPairKey(keepId, dropId)]);
  mdHarmState.dropIds = mdHarmState.dropIds.filter(id => id !== dropId);
  mdHarmState.groupIds = mdHarmState.groupIds.filter(id => id !== dropId);
  mdHarmRender(typeof t === 'function' ? t('md.msgOneIgnored') : '✓ Artikel als eigenständigen Stammsatz getrennt');
}

function mdHarmResetIgnored() {
  if (!state.settings || !(state.settings.matDupeIgnore || []).length) return;
  state.settings.matDupeIgnore = [];
  saveState();
  mdHarmRender(typeof t === 'function' ? t('md.msgIgnoredReset') : '✓ Alle Trennungen zurückgesetzt');
}

function mdHarmDropRowsHtml() {
  const keep = matById(mdHarmState.keepId);
  const keepUnit = keep ? (matUnitLabel(keep.baseUnit) === 'ml' ? 'ml' : 'g') : '';
  const q = typeof invNormalizeText === 'function' ? invNormalizeText(mdHarmState.filter) : mdHarmState.filter.toLowerCase();
  const simIds = (!mdHarmState.showAllDrops && !q)
    ? (mdHarmState.fromItem && mdHarmState.sourceId
        ? (mdHarmState.sourceAsKeep
            ? new Set(mdHarmCombinedSimilar(mdHarmState.sourceId).map(x => x.m.id))
            : new Set([mdHarmState.sourceId]))
        : (mdHarmState.groupIds.length ? new Set(mdHarmState.groupIds) : null))
    : null;
  const raws = (state.materials || []).filter(m => m && m.materialType === 'RAW' && m.id !== mdHarmState.keepId)
    .filter(m => !simIds || simIds.has(m.id))
    .filter(m => !q || (typeof invNormalizeText === 'function' ? invNormalizeText(m.name) : m.name.toLowerCase()).includes(q))
    .sort((a, b) => {
      const ca = mdHarmState.dropIds.includes(a.id) ? 0 : 1;
      const cb = mdHarmState.dropIds.includes(b.id) ? 0 : 1;
      return ca - cb || String(a.name || '').localeCompare(String(b.name || ''), 'de');
    });
  if (!raws.length) return `<p class="text-xs text-zinc-500 text-center py-4">${typeof t === 'function' ? t('md.noMatchingSources') : 'Keine passenden Quell-Artikel gefunden.'}</p>`;
  return raws.map(m => {
    const it = matInvItem(m);
    const stock = it ? Number(it.currentGrams) || 0 : 0;
    const avg = it ? Number(it.avgPricePer100g) || 0 : 0;
    const u = matUnitLabel(m.baseUnit) === 'ml' ? 'ml' : 'g';
    const unitMismatch = keep && stock > 0 && u !== keepUnit;
    const eanDiff = keep && keep.barcode && m.barcode && keep.barcode !== m.barcode;
    const checked = mdHarmState.dropIds.includes(m.id);
    return `
      <label class="flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 cursor-pointer transition ${
        unitMismatch ? 'opacity-45 cursor-not-allowed bg-zinc-900/50 border-border' : (checked ? 'bg-cyan-500/15 border-cyan-500/45' : 'bg-zinc-900/80 border-border hover:border-zinc-700')
      }">
        <input type="checkbox" ${checked ? 'checked' : ''} ${unitMismatch ? 'disabled' : ''} onchange="mdHarmToggleDrop('${invEsc(m.id)}')"
          class="w-4 h-4 shrink-0 accent-cyan-500" />
        <div class="min-w-0 flex-1">
          <div class="text-sm font-medium text-white truncate">${invEsc(m.name)}</div>
          <div class="text-xs text-zinc-400">
            ${stock > 0 ? invFmtGrams(stock, u) : (typeof t === 'function' ? t('md.noStock') : 'kein Bestand')}${avg > 0 ? ` · Ø ${invEur(avg * 10)}/${u === 'ml' ? 'l' : 'kg'}` : ''}${m.barcode ? ` · EAN ${invEsc(m.barcode)}` : ''}
            ${unitMismatch ? ` · <span class="text-rose-400">${typeof t === 'function' ? t('md.diffUnit') : 'andere Einheit'}</span>` : (eanDiff ? ` · <span class="text-cyan-300">${typeof t === 'function' ? t('md.diffEan') : 'andere EAN'}</span>` : '')}
          </div>
        </div>
        ${keep && !unitMismatch ? `<button type="button" onclick="event.preventDefault(); event.stopPropagation(); mdHarmIgnoreOne('${invEsc(keep.id)}','${invEsc(m.id)}')" title="${typeof t === 'function' ? t('md.btnSeparateTitle') : 'Als unterschiedlichen Stammsatz trennen'}"
          class="shrink-0 px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-border text-[10px] font-semibold text-zinc-300">${typeof t === 'function' ? t('md.btnSeparate') : 'Trennen'}</button>` : ''}
      </label>`;
  }).join('');
}

function mdHarmRender(msg = '') {
  const groups = !mdHarmState.fromItem ? mdFindHarmonizeGroups() : [];
  if (mdHarmState.mode === 'groups') {
    const cards = groups.map(g => {
      const dropIds = g.drops.map(d => d.id).join(',');
      const allIds = g.members.map(m => m.id).join(',');
      const chips = g.members.map((m, idx) => {
        const it = matInvItem(m);
        const st = it && it.currentGrams > 0 ? ` · ${invFmtGrams(it.currentGrams, matUnitLabel(m.baseUnit))}` : '';
        return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] border ${idx === 0 ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-200 font-semibold' : 'bg-zinc-900 border-border text-zinc-300'}">${idx === 0 ? 'Master: ' : ''}${invEsc(m.name)}${st}</span>`;
      }).join('');
      return `
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-3 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <div class="text-xs font-semibold text-white min-w-0 truncate">„${invEsc(g.keep.name)}“ <span class="text-zinc-400 font-normal">${typeof t === 'function' ? t('md.similarCount', { n: g.members.length }) : `(${g.members.length} ähnliche Artikel)`}</span></div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" onclick="mdHarmIgnoreGroup('${invEsc(allIds)}')" title="${typeof t === 'function' ? t('md.btnSeparateGroupTitle') : 'Alle Artikel dieser Gruppe als unterschiedlich markieren'}"
                class="px-2 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-300 text-[11px] font-semibold">✕ ${typeof t === 'function' ? t('md.btnSeparate') : 'Trennen'}</button>
              <button type="button" onclick="mdHarmPickGroup('${invEsc(g.keep.id)}','${invEsc(dropIds)}')"
                class="px-2.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-[11px] font-semibold">${typeof t === 'function' ? t('md.btnPickArrow') : 'Auswählen →'}</button>
            </div>
          </div>
          <div class="flex flex-wrap gap-1.5">${chips}</div>
        </div>`;
    }).join('');
    const ignoredCount = ((state.settings && state.settings.matDupeIgnore) || []).length;

    openModal(`
      <div class="space-y-3.5">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h3 class="text-base font-semibold text-white inline-flex items-center gap-2">${uiIcon('link', 'w-4 h-4 text-cyan-400')}<span>${typeof t === 'function' ? t('md.btnHarmonize') : 'Artikel harmonisieren'}</span></h3>
            <p class="text-xs text-zinc-400 mt-0.5">${typeof t === 'function' ? t('md.harmGroupsDesc') : 'Artikel mit ähnlichen Begriffen, die mehrfach im Stamm vorkommen. Wähle eine Gruppe aus oder markiere sie als unterschiedlich.'}</p>
          </div>
          <button type="button" onclick="mdClose()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
        </div>
        ${msg ? `<div class="rounded-xl ${msg.startsWith('✓') ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300' : 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300'} border px-3 py-2 text-xs">${invEsc(msg)}</div>` : ''}
        <div class="text-xs font-semibold ${groups.length ? 'text-cyan-300' : 'text-zinc-400'}">${groups.length ? (groups.length === 1 ? (typeof t === 'function' ? t('md.sugg1') : '✨ 1 Harmonisierungsvorschlag gefunden') : (typeof t === 'function' ? t('md.suggN', { n: groups.length }) : `✨ ${groups.length} Harmonisierungsvorschläge gefunden`)) : (typeof t === 'function' ? t('md.noSuggs') : 'Keine weiteren Harmonisierungsvorschläge gefunden.')}</div>
        ${groups.length ? `<div class="space-y-2 max-h-[52vh] overflow-y-auto pr-0.5">${cards}</div>` : ''}
        <button type="button" onclick="mdHarmSetMode('manual')"
          class="w-full py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-200 text-xs font-semibold">
          ${typeof t === 'function' ? t('md.btnFreeSelectAll') : 'Freie Auswahl (alle Artikel anzeigen)'}
        </button>
        ${ignoredCount ? `<div class="text-center"><button type="button" onclick="mdHarmResetIgnored()" class="text-[11px] text-zinc-500 hover:text-zinc-300 underline">${ignoredCount === 1 ? (typeof t === 'function' ? t('md.btnResetIgnored1') : '1 getrennte Paarung zurücksetzen') : (typeof t === 'function' ? t('md.btnResetIgnoredN', { n: ignoredCount }) : `${ignoredCount} getrennte Paarungen zurücksetzen`)}</button></div>` : ''}
      </div>`);
    return;
  }

  const raws = (state.materials || []).filter(m => m && m.materialType === 'RAW')
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'de'));
  const keep = matById(mdHarmState.keepId);
  const ki = keep ? matInvItem(keep) : null;
  const keepUnit = keep ? (matUnitLabel(keep.baseUnit) === 'ml' ? 'ml' : 'g') : 'g';
  const primaryDropId = mdHarmState.fromItem ? (mdHarmState.sourceId || mdHarmState.dropIds[0] || '') : '';
  const similar = primaryDropId ? mdHarmCombinedSimilar(primaryDropId) : [];
  const simReasonById = new Map(similar.map(x => [x.m.id, x.aiReason || '']));
  const groupKeepList = (!mdHarmState.fromItem && mdHarmState.groupIds.length)
    ? mdHarmState.groupIds.map(id => matById(id)).filter(Boolean)
    : [];
  const keepList = groupKeepList.length ? groupKeepList : similar.slice(0, 8).map(x => x.m);
  const hasScopedDrops = Boolean((mdHarmState.fromItem && mdHarmState.sourceId) || mdHarmState.groupIds.length);
  const aiStatusHtml = mdHarmState.fromItem && mdHarmState.sourceId
    ? `<div id="mdHarmAiStatus">${mdHarmAiStatusHtml()}</div>`
    : '';

  // Live-Vorschau für konsolidierten Bestand & neuen Ø-Preis
  let sumG = ki ? Math.max(0, Number(ki.currentGrams) || 0) : 0;
  let sumV = ki ? Math.max(0, Number(ki.totalValue) || 0) : 0;
  mdHarmState.dropIds.forEach(did => {
    const dm = matById(did);
    const di = dm ? matInvItem(dm) : null;
    if (di && di !== ki) {
      sumG += Math.max(0, Number(di.currentGrams) || 0);
      sumV += Math.max(0, Number(di.totalValue) || 0);
    }
  });
  const newAvg100 = sumG > 0 ? (sumV / sumG) * 100 : (ki ? Number(ki.avgPricePer100g) || 0 : 0);

  const srcItem = mdHarmState.fromItem && mdHarmState.sourceId ? matById(mdHarmState.sourceId) : null;
  const directionBarHtml = srcItem ? `
    <div class="rounded-xl bg-zinc-900/90 border border-border px-3 py-2 flex items-center justify-between gap-2 text-xs">
      <div class="min-w-0 truncate text-zinc-300">
        ${mdHarmState.sourceAsKeep
          ? (typeof t === 'function' ? t('md.dirTarget', { name: invEsc(srcItem.name) }) : `Ziel (Master): <b class="text-cyan-300">${invEsc(srcItem.name)}</b>`)
          : (typeof t === 'function' ? t('md.dirSource', { name: invEsc(srcItem.name) }) : `Quelle: <b class="text-cyan-300">${invEsc(srcItem.name)}</b> → Ziel suchen`)}
      </div>
      <button type="button" onclick="mdHarmFlipDirection()"
        class="shrink-0 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-border text-[11px] font-semibold text-zinc-200">
        ⇅ ${mdHarmState.sourceAsKeep ? (typeof t === 'function' ? t('md.btnUseAsSource') : 'Als Quelle nutzen') : (typeof t === 'function' ? t('md.btnUseAsTarget') : 'Als Ziel nutzen')}
      </button>
    </div>` : '';

  const keepSuggestionsHtml = (mdHarmState.fromItem && mdHarmState.sourceAsKeep && srcItem) ? `
    <div class="space-y-1">
      <span class="text-xs font-semibold text-cyan-300">${typeof t === 'function' ? t('md.step1Self') : '1. Ziel-Artikel (Ausgangsartikel wird Master)'}</span>
      <div class="rounded-2xl border bg-cyan-500/15 border-cyan-500/45 px-3 py-2 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-xs font-semibold text-white truncate">${invEsc(srcItem.name)}</div>
          <div class="text-[10px] text-zinc-400">${(() => { const it = matInvItem(srcItem); return it && it.currentGrams > 0 ? invFmtGrams(it.currentGrams, matUnitLabel(srcItem.baseUnit)) : (typeof t === 'function' ? t('md.noStock') : 'kein Bestand'); })()}${srcItem.barcode ? ` · EAN ${invEsc(srcItem.barcode)}` : ''}</div>
        </div>
        <span class="text-xs font-semibold shrink-0 text-cyan-300">${typeof t === 'function' ? t('md.badgeTarget') : '✓ Ziel'}</span>
      </div>
    </div>` : (keepList.length && !mdHarmState.showAllKeep) ? `
    <div class="space-y-1.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-semibold text-cyan-300">${groupKeepList.length ? (typeof t === 'function' ? t('md.step1Group') : '✨ 1. Ziel-Artikel aus Gruppe (Master behalten)') : (typeof t === 'function' ? t('md.step1Similar') : '✨ 1. Vorgeschlagene Ziel-Artikel (ähnlicher Begriff)')}</span>
        <button type="button" onclick="mdHarmToggleAllKeep()" class="text-[11px] text-sky-300 underline">${typeof t === 'function' ? t('md.btnFreeSelect') : 'Freie Auswahl'}</button>
      </div>
      <div class="space-y-1.5 max-h-[26vh] overflow-y-auto pr-0.5">
        ${keepList.map(m => {
          const it = matInvItem(m);
          const st = it && it.currentGrams > 0 ? invFmtGrams(it.currentGrams, matUnitLabel(m.baseUnit)) : (typeof t === 'function' ? t('md.noStock') : 'kein Bestand');
          const reason = simReasonById.get(m.id);
          const sel = m.id === mdHarmState.keepId;
          return `<button type="button" onclick="mdHarmSetKeep('${invEsc(m.id)}')"
            class="w-full text-left rounded-2xl border px-3 py-2 flex items-center justify-between gap-2 transition ${sel ? 'bg-cyan-500/15 border-cyan-500/45' : 'bg-zinc-900/80 border-border hover:border-zinc-700'}">
            <div class="min-w-0">
              <div class="text-xs font-semibold text-white truncate">${invEsc(m.name)}</div>
              <div class="text-[10px] text-zinc-400">${st}${m.barcode ? ` · EAN ${invEsc(m.barcode)}` : ''}${reason ? ` · <span class="text-cyan-300">✨ ${invEsc(reason)}</span>` : ''}</div>
            </div>
            <span class="text-xs font-semibold shrink-0 ${sel ? 'text-cyan-300' : 'text-zinc-500'}">${sel ? (typeof t === 'function' ? t('md.badgeTarget') : '✓ Ziel') : (typeof t === 'function' ? t('md.btnPick') : 'Wählen')}</span>
          </button>`;
        }).join('')}
      </div>
    </div>` : `
    <label class="block space-y-1">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-semibold text-zinc-300">${typeof t === 'function' ? t('md.step1Manual') : '1. Ziel-Artikel (Master behalten)'}</span>
        ${keepList.length ? `<button type="button" onclick="mdHarmToggleAllKeep()" class="text-[11px] text-cyan-300 underline">${typeof t === 'function' ? t('md.btnOnlySuggs') : '✨ Nur Vorschläge'}</button>` : ''}
      </div>
      ${mdHarmState.fromItem && !similar.length && !mdHarmState.aiLoading ? `<div class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('md.noSimFallback') : 'Keine ähnlichen Artikel gefunden – freie Auswahl:'}</div>` : ''}
      ${!mdHarmState.fromItem && !groups.length ? `<div class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('md.noGroupFallback') : 'Keine ähnlichen Begriffsgruppen gefunden – freie Auswahl:'}</div>` : ''}
      <select onchange="mdHarmSetKeep(this.value)" class="w-full rounded-2xl bg-zinc-900 border border-border px-3 py-2.5 text-sm text-white">
        ${!mdHarmState.keepId ? `<option value="" selected>${typeof t === 'function' ? t('md.optPickTarget') : '— Ziel-Artikel wählen —'}</option>` : ''}
        ${raws.map(m => {
          const it = matInvItem(m);
          const st = it && it.currentGrams > 0 ? ` (${invFmtGrams(it.currentGrams, matUnitLabel(m.baseUnit))})` : '';
          return `<option value="${invEsc(m.id)}" ${m.id === mdHarmState.keepId ? 'selected' : ''}>${invEsc(m.name)}${st}</option>`;
        }).join('')}
      </select>
    </label>`;

  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white inline-flex items-center gap-2">${uiIcon('link', 'w-4 h-4 text-cyan-400')}<span>${typeof t === 'function' ? t('md.btnHarmonize') : 'Artikel harmonisieren'}</span></h3>
          <p class="text-xs text-zinc-400 mt-0.5">${typeof t === 'function' ? t('md.harmManualDesc') : 'Führe doppelte oder ähnlich benannte Artikel auf einen Master-Artikel zusammen. Bestände, MAP, Belege, Rezepte, Bon-Aliase &amp; Einkaufsliste werden umgebucht.'}</p>
        </div>
        <button type="button" onclick="mdClose()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      ${groups.length && !mdHarmState.fromItem ? `<button type="button" onclick="mdHarmSetMode('groups')" class="text-xs text-cyan-300 underline">${typeof t === 'function' ? t('md.btnBackToSuggs', { n: groups.length }) : `← Zurück zu den Vorschlägen (${groups.length})`}</button>` : ''}
      ${msg ? `<div class="rounded-xl bg-cyan-500/15 border border-cyan-500/35 px-3 py-2 text-xs text-cyan-300">${invEsc(msg)}</div>` : ''}
      ${aiStatusHtml}
      ${directionBarHtml}
      ${keepSuggestionsHtml}
      <div class="space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-zinc-300">${hasScopedDrops && !mdHarmState.showAllDrops ? (typeof t === 'function' ? t('md.step2Match') : '✨ 2. Passende Quell-Artikel') : (typeof t === 'function' ? t('md.step2All') : '2. Quell-Artikel wählen (werden zusammengeführt)')}</span>
          <div class="flex items-center gap-2.5">
            ${hasScopedDrops ? `<button type="button" onclick="mdHarmToggleAllDrops()" class="text-[11px] text-sky-300 underline">${mdHarmState.showAllDrops ? (typeof t === 'function' ? t('md.btnOnlyGroup') : 'Nur Gruppe / Vorschläge') : (typeof t === 'function' ? t('md.btnAllItems') : 'Alle Artikel')}</button>` : ''}
            <span class="text-xs text-cyan-400 font-semibold">${typeof t === 'function' ? t('md.selectedCount', { n: mdHarmState.dropIds.length }) : `${mdHarmState.dropIds.length} gewählt`}</span>
          </div>
        </div>
        <input type="text" value="${invEsc(mdHarmState.filter)}" oninput="mdHarmFilter(this.value)" placeholder="${typeof t === 'function' ? t('md.filterPh') : 'Quell-Artikel filtern …'}"
          class="w-full rounded-2xl bg-zinc-900 border border-border px-3.5 py-2 text-sm text-white placeholder-zinc-500" />
        <div id="mdHarmDropList" class="space-y-1.5 max-h-[30vh] overflow-y-auto pr-0.5">${mdHarmDropRowsHtml()}</div>
      </div>
      ${keep && mdHarmState.dropIds.length > 0 ? `
        <div class="rounded-2xl bg-cyan-500/10 border border-cyan-500/35 p-3 space-y-1 text-xs">
          <div class="font-semibold text-cyan-300">${typeof t === 'function' ? t('md.resultIn', { name: invEsc(keep.name) }) : `Ergebnis in „${invEsc(keep.name)}“:`}</div>
          <div class="text-zinc-200">${typeof t === 'function' ? t('md.resultSummary', { stock: invFmtGrams(sumG, keepUnit), val: invEur(sumV), avg: invEur(newAvg100 * 10), unit: keepUnit === 'ml' ? 'l' : 'kg' }) : `Bestand: <b>${invFmtGrams(sumG, keepUnit)}</b> · Wert: <b>${invEur(sumV)}</b> · Neuer MAP: <b>Ø ${invEur(newAvg100 * 10)}/${keepUnit === 'ml' ? 'l' : 'kg'}</b>`}</div>
        </div>
      ` : ''}
      <button type="button" onclick="mdHarmExecute()" ${!keep || !mdHarmState.dropIds.length ? 'disabled' : ''}
        class="w-full py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-950 font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition">
        ${uiIcon('link', 'w-4 h-4')}<span>${typeof t === 'function' ? t('md.btnMergeExec', { n: mdHarmState.dropIds.length }) : `${mdHarmState.dropIds.length} Artikel in Master zusammenführen`}</span>
      </button>
    </div>`);
}

async function mdHarmExecute() {
  const keep = matById(mdHarmState.keepId);
  const res = await mdHarmonize(mdHarmState.keepId, mdHarmState.dropIds);
  if (typeof res === 'string') { mdHarmRender(res); return; }
  const toastMsg = `${typeof t === 'function' ? t('md.toastHarmonized', { n: res.mergedCount, name: keep ? keep.name : '' }) : `✓ ${res.mergedCount} Artikel in „${keep ? keep.name : ''}“ harmonisiert`}${res.totalMoved ? (typeof t === 'function' ? t('md.toastMovedShort', { g: Math.round(res.totalMoved) }) : ` · ${Math.round(res.totalMoved)} g umgebucht`) : ''}`;
  if (!mdHarmState.fromItem) {
    mdHarmState.mode = 'groups';
    mdHarmState.groupIds = [];
    mdHarmState.dropIds = [];
    mdHarmState.filter = '';
    mdHarmState.showAllKeep = true;
    mdHarmState.showAllDrops = true;
    mdHarmRender(toastMsg);
    if (typeof showToast === 'function') showToast(toastMsg);
    return;
  }
  if (typeof invViewKey !== 'undefined' && invViewKey && keep && keep.invKey && state.inventory && state.inventory[keep.invKey]) {
    invViewKey = keep.invKey;
  }
  mdClose();
  if (typeof showToast === 'function') showToast(toastMsg);
}
