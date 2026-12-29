// =====================================================================
// JSON-Import für die Einkaufsliste:
// Parsing (inkl. Markdown-Code-Fences), Validierung, Duplikat-Merge
// & mobile-first Modal-Overlay (ohne alert()).
// =====================================================================

var SHOPPING_IMPORT_EXAMPLE = {
  title: 'Ostsee Silvester',
  items: [
    { name: 'Risottoreis', amount: 500, unit: 'g', category: 'Abendessen', checked: false },
    { name: 'Hokkaido-Kürbis', amount: 1, unit: 'Stk', category: 'Abendessen', note: 'ca. 500-600 g', checked: false }
  ]
};

const SI_VALID_DEPARTMENTS = ['produce', 'bakery', 'chilled', 'pantry', 'drinks', 'pharmacy', 'household'];

const SI_CATEGORY_MAP = {
  produce: 'produce',
  'obst & gemüse': 'produce',
  'obst & gemuese': 'produce',
  'obst und gemüse': 'produce',
  'obst': 'produce',
  'gemüse': 'produce',
  'gemuese': 'produce',
  bakery: 'bakery',
  backwaren: 'bakery',
  brot: 'bakery',
  chilled: 'chilled',
  'kühlregal & proteine': 'chilled',
  'kuehlregal & proteine': 'chilled',
  kühlregal: 'chilled',
  kuehlregal: 'chilled',
  proteine: 'chilled',
  milchprodukte: 'chilled',
  pantry: 'pantry',
  'vorrat & snacks': 'pantry',
  vorrat: 'pantry',
  snacks: 'pantry',
  trockenwaren: 'pantry',
  drinks: 'drinks',
  getränke: 'drinks',
  getraenke: 'drinks',
  pharmacy: 'pharmacy',
  'apotheke & supplements': 'pharmacy',
  apotheke: 'pharmacy',
  supplements: 'pharmacy',
  household: 'household',
  'haushalt & sonstiges': 'household',
  haushalt: 'household',
  sonstiges: 'household'
};

let siModalState = null;

function siEsc(str) {
  if (typeof escapeHtmlAttr === 'function') return escapeHtmlAttr(str);
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function siStripCodeFences(rawText) {
  let text = String(rawText || '').trim();
  const fenceMatch = text.match(/^```(?:json)?\s*\r?\n?([\s\S]*?)\r?\n?```$/i);
  if (fenceMatch && fenceMatch[1] !== undefined) {
    return fenceMatch[1].trim();
  }
  return text;
}

function siNormalizeAmountAndUnit(rawAmount, rawUnit) {
  const hasAmount = rawAmount !== undefined && rawAmount !== null && rawAmount !== '';
  let amount = 0;
  if (hasAmount) {
    const parsed = Number(rawAmount);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return { ok: false, error: '"amount" muss eine Zahl >= 0 sein.' };
    }
    amount = Math.round(parsed * 1000) / 1000;
  }

  const raw = rawUnit !== undefined && rawUnit !== null ? String(rawUnit).trim() : '';
  if (!raw) {
    return { ok: true, amount, unit: '' };
  }

  const low = raw.toLowerCase().replace(/\.$/, '');
  if (low === 'l' || low === 'liter') {
    return {
      ok: true,
      amount: hasAmount ? Math.round(amount * 1000 * 1000) / 1000 : 0,
      unit: 'ml'
    };
  }
  if (low === 'g' || low === 'gr' || low === 'gramm') return { ok: true, amount, unit: 'g' };
  if (low === 'kg' || low === 'kilo' || low === 'kilogramm') return { ok: true, amount, unit: 'kg' };
  if (low === 'ml' || low === 'milliliter') return { ok: true, amount, unit: 'ml' };
  if (low === 'stk' || low === 'st' || low === 'stueck' || low === 'stück' || low === 'piece' || low === 'pcs') {
    return { ok: true, amount, unit: 'Stk.' };
  }
  if (low === 'pack' || low === 'pkg' || low === 'packung' || low === 'paket') {
    return { ok: true, amount, unit: 'Packung' };
  }

  if (typeof normalizeShoppingUnit === 'function') {
    return { ok: true, amount, unit: normalizeShoppingUnit(raw) };
  }
  return { ok: true, amount, unit: 'g' };
}

function siResolveDepartment(categoryStr) {
  const clean = String(categoryStr || '').trim();
  if (!clean) return '';
  const mapped = SI_CATEGORY_MAP[clean.toLowerCase()];
  if (mapped && SI_VALID_DEPARTMENTS.includes(mapped)) return mapped;
  return '';
}

function parseAndValidateShoppingListJson(rawText) {
  const stripped = siStripCodeFences(rawText);
  if (!stripped) {
    return { ok: false, error: 'Bitte ein Einkaufslisten-JSON einfügen.' };
  }

  let parsed;
  try {
    parsed = JSON.parse(stripped);
  } catch (e) {
    return {
      ok: false,
      error: `Ungültiges JSON: ${e && e.message ? e.message : 'Syntaxfehler'}`
    };
  }

  let title = '';
  let rawItems = null;

  if (Array.isArray(parsed)) {
    rawItems = parsed;
  } else if (parsed && typeof parsed === 'object') {
    if (parsed.title !== undefined && parsed.title !== null) {
      if (typeof parsed.title !== 'string') {
        return { ok: false, error: 'Optionales Feld "title" muss ein String sein.' };
      }
      title = parsed.title.trim();
    }
    if (!Array.isArray(parsed.items)) {
      return { ok: false, error: 'Ungültiges Schema: Feld "items" muss eine Liste (Array) sein.' };
    }
    rawItems = parsed.items;
  } else {
    return { ok: false, error: 'Ungültiges Schema: Root-Element muss ein Objekt mit "items" oder ein Array sein.' };
  }

  if (!rawItems.length) {
    return { ok: false, error: 'Die Einkaufsliste enthält keine Einträge.' };
  }

  const errors = [];
  const items = [];

  rawItems.forEach((raw, idx) => {
    const pos = idx + 1;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      errors.push(`Eintrag #${pos}: Muss ein Objekt sein.`);
      return;
    }

    const nameCandidate = typeof raw.name === 'string' && raw.name.trim()
      ? raw.name.trim()
      : (typeof raw.item === 'string' ? raw.item.trim() : '');
    if (!nameCandidate) {
      errors.push(`Eintrag #${pos}: Pflichtfeld "name" (oder Alias "item") fehlt oder ist leer.`);
      return;
    }

    if (raw.unit !== undefined && raw.unit !== null && typeof raw.unit !== 'string') {
      errors.push(`Eintrag #${pos} (${nameCandidate}): Optionales Feld "unit" muss ein String sein.`);
      return;
    }

    const amtUnit = siNormalizeAmountAndUnit(raw.amount, raw.unit);
    if (!amtUnit.ok) {
      errors.push(`Eintrag #${pos} (${nameCandidate}): ${amtUnit.error}`);
      return;
    }

    if (raw.category !== undefined && raw.category !== null && typeof raw.category !== 'string') {
      errors.push(`Eintrag #${pos} (${nameCandidate}): Optionales Feld "category" muss ein String sein.`);
      return;
    }
    const category = typeof raw.category === 'string' ? raw.category.trim() : '';

    if (raw.note !== undefined && raw.note !== null && typeof raw.note !== 'string') {
      errors.push(`Eintrag #${pos} (${nameCandidate}): Optionales Feld "note" muss ein String sein.`);
      return;
    }
    const note = typeof raw.note === 'string' ? raw.note.trim() : '';

    let checked = false;
    if (raw.checked !== undefined) {
      if (typeof raw.checked !== 'boolean') {
        errors.push(`Eintrag #${pos} (${nameCandidate}): Optionales Feld "checked" muss ein Boolean (true/false) sein.`);
        return;
      }
      checked = raw.checked;
    }

    const department = siResolveDepartment(category);

    items.push({
      name: nameCandidate,
      amount: amtUnit.amount,
      unit: amtUnit.unit || 'g',
      hasExplicitUnit: Boolean(amtUnit.unit),
      category,
      department,
      note,
      checked
    });
  });

  if (errors.length > 0) {
    return { ok: false, error: errors.join(' ') };
  }

  return {
    ok: true,
    title,
    items
  };
}

function siApplyParsedImport(parsedResult) {
  if (!parsedResult || !parsedResult.ok || !Array.isArray(parsedResult.items)) {
    return { added: 0, merged: 0, total: 0 };
  }

  const list = typeof ensureShoppingList === 'function'
    ? ensureShoppingList()
    : (Array.isArray(state.shoppingList) ? state.shoppingList : (state.shoppingList = []));

  const now = Date.now();
  const baseSource = parsedResult.title || 'JSON-Import';
  let added = 0;
  let merged = 0;

  parsedResult.items.forEach((entry, idx) => {
    const normName = entry.name.trim().toLowerCase();
    const targetUnit = typeof normalizeShoppingUnit === 'function'
      ? normalizeShoppingUnit(entry.unit)
      : (entry.unit || 'g');
    const sourceLabel = entry.category && !entry.department
      ? (parsedResult.title ? `${parsedResult.title} · ${entry.category}` : entry.category)
      : baseSource;

    // Bestehende offene Position mit identischem normalisiertem Namen zusammenführen
    const existingOpen = list.find(it =>
      it && !it.checked && String(it.name || '').trim().toLowerCase() === normName
    );

    if (existingOpen && !entry.checked) {
      const exUnit = typeof getShoppingItemUnit === 'function'
        ? getShoppingItemUnit(existingOpen)
        : (typeof normalizeShoppingUnit === 'function' ? normalizeShoppingUnit(existingOpen.unit) : (existingOpen.unit || 'g'));

      if (entry.amount > 0 && exUnit === targetUnit) {
        existingOpen.grams = Math.round(((Number(existingOpen.grams) || 0) + entry.amount) * 1000) / 1000;
      } else if (entry.amount > 0 && !(Number(existingOpen.grams) > 0)) {
        existingOpen.grams = entry.amount;
        if (entry.hasExplicitUnit) existingOpen.unit = targetUnit;
      } else {
        const curPack = typeof getShoppingPackCount === 'function'
          ? getShoppingPackCount(existingOpen)
          : Math.max(1, Number(existingOpen.packCount) || 1);
        existingOpen.packCount = curPack + 1;
      }

      if (entry.note) {
        if (!existingOpen.note) {
          existingOpen.note = entry.note;
        } else if (!existingOpen.note.includes(entry.note)) {
          existingOpen.note = `${existingOpen.note}; ${entry.note}`;
        }
      }
      if (entry.department && !existingOpen.department) {
        existingOpen.department = entry.department;
      }

      if (typeof recordShoppingHistoryItem === 'function') {
        recordShoppingHistoryItem(existingOpen, true);
      }
      merged++;
      return;
    }

    const hist = typeof getShoppingHistoryMeta === 'function' ? getShoppingHistoryMeta(entry.name) : null;
    const finalUnit = entry.hasExplicitUnit
      ? targetUnit
      : (hist && typeof normalizeShoppingUnit === 'function' ? normalizeShoppingUnit(hist.unit) : targetUnit);

    const newItem = {
      id: 'shop_' + (now + idx) + '_' + Math.floor(Math.random() * 1000),
      name: entry.name,
      grams: entry.amount > 0 ? entry.amount : 0,
      unit: finalUnit,
      packCount: 1,
      checked: Boolean(entry.checked),
      source: sourceLabel
    };

    if (entry.department) {
      newItem.department = entry.department;
    } else if (hist && hist.department && SI_VALID_DEPARTMENTS.includes(hist.department)) {
      newItem.department = hist.department;
    }
    if (entry.note) {
      newItem.note = entry.note;
    }

    list.push(newItem);
    if (typeof recordShoppingHistoryItem === 'function') {
      recordShoppingHistoryItem(newItem, true);
    }
    added++;
  });

  if (added > 0 || merged > 0) {
    if (typeof saveState === 'function') saveState();
    if (typeof render === 'function') render();
  }

  return { added, merged, total: added + merged };
}

// ---------- UI / Modal (liegt über dem Fullscreen-Einkaufslisten-Overlay) ----------

function openShoppingJsonImportModal() {
  siModalState = {
    rawJson: '',
    error: ''
  };
  renderShoppingJsonImportModal();
  const ta = document.getElementById('si-json-input');
  if (ta) ta.focus();
}

function closeShoppingJsonImportModal() {
  siModalState = null;
  const el = document.getElementById('shoppingJsonImportOverlay');
  if (el) el.remove();
}

function siLoadExampleJson() {
  if (!siModalState) return;
  siModalState.rawJson = JSON.stringify(SHOPPING_IMPORT_EXAMPLE, null, 2);
  siModalState.error = '';
  renderShoppingJsonImportModal();
}

function siSubmitImport() {
  if (!siModalState) return;
  const ta = document.getElementById('si-json-input');
  if (ta) siModalState.rawJson = ta.value;

  const res = parseAndValidateShoppingListJson(siModalState.rawJson);
  if (!res.ok) {
    siModalState.error = res.error;
    renderShoppingJsonImportModal();
    return;
  }

  const stats = siApplyParsedImport(res);
  closeShoppingJsonImportModal();
  if (typeof openShoppingListModal === 'function' && document.getElementById('shoppingFullscreenOverlay')) {
    openShoppingListModal();
  }

  if (typeof showToast === 'function') {
    const titlePrefix = res.title ? `„${res.title}“: ` : '';
    if (stats.merged > 0 && stats.added > 0) {
      showToast(`✓ ${titlePrefix}${stats.added} hinzugefügt, ${stats.merged} zusammengeführt`);
    } else if (stats.merged > 0) {
      showToast(`✓ ${titlePrefix}${stats.merged} bestehende(r) Eintrag zusammengeführt`);
    } else {
      showToast(`✓ ${titlePrefix}${stats.added} ${stats.added === 1 ? 'Artikel' : 'Artikel'} importiert`);
    }
  }
}

function renderShoppingJsonImportModal() {
  let el = document.getElementById('shoppingJsonImportOverlay');
  if (!siModalState) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'shoppingJsonImportOverlay';
    document.body.appendChild(el);
  }

  const placeholder = JSON.stringify(SHOPPING_IMPORT_EXAMPLE, null, 2);

  el.innerHTML = `
    <div class="fixed inset-0 z-[75] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
      onclick="if(event.target===this) closeShoppingJsonImportModal()">
      <div class="w-full max-w-lg rounded-3xl bg-card border border-border p-4 sm:p-5 space-y-3.5 shadow-2xl max-h-[90dvh] overflow-y-auto">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <h4 class="text-base font-semibold text-white">JSON importieren</h4>
            <p class="text-[11px] text-zinc-400">Einkaufsliste als Objekt (<code>title</code>, <code>items</code>) oder Array einfügen. Bestehende Einträge bleiben erhalten.</p>
          </div>
          <button type="button" onclick="closeShoppingJsonImportModal()" aria-label="Schließen"
            class="w-8 h-8 flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-400 hover:text-white shrink-0 transition">✕</button>
        </div>

        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <label for="si-json-input" class="text-xs font-medium text-zinc-300">Einkaufslisten-JSON</label>
            <button type="button" onclick="siLoadExampleJson()"
              class="px-2.5 py-1 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-[11px] font-medium text-cyan-300 transition">
              Beispiel laden
            </button>
          </div>
          <textarea id="si-json-input" rows="8" placeholder="${siEsc(placeholder)}"
            oninput="if(siModalState){ siModalState.rawJson = this.value; }"
            class="w-full px-3 py-2.5 rounded-2xl bg-zinc-950 border border-border text-xs font-mono text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-cyan-500">${siEsc(siModalState.rawJson)}</textarea>
        </div>

        ${siModalState.error ? `
          <div role="alert" class="rounded-2xl bg-rose-500/15 border border-rose-500/40 px-3 py-2.5 text-xs text-rose-200 leading-snug">
            ${siEsc(siModalState.error)}
          </div>
        ` : ''}

        <div class="flex items-center justify-end gap-2 pt-1">
          <button type="button" onclick="closeShoppingJsonImportModal()"
            class="px-4 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 font-semibold text-xs transition">
            Abbrechen
          </button>
          <button type="button" onclick="siSubmitImport()"
            class="flex-1 sm:flex-none px-4 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs transition">
            Prüfen &amp; Importieren
          </button>
        </div>
      </div>
    </div>
  `;
}
