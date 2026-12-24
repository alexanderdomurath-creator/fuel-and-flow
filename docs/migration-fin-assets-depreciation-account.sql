-- =====================================================================
-- Ember / Stash: Idempotente Supabase-SQL-Migration für fin_assets
-- Ergänzt die fehlende Spalte depreciation_account (z. B. '4800'
-- Abschreibungen für owned-Assets) und lädt den PostgREST-Schema-Cache
-- neu, damit der Anlagen-Sync aus ember fehlerfrei durchläuft.
-- 100 % abwärtskompatibel: bestehende Datensätze erhalten NULL.
-- =====================================================================

alter table public.fin_assets
  add column if not exists depreciation_account text;

-- Optionale Rückfällung für bestehende Eigentums-Anlagen (kommentiert lassen,
-- falls depreciation_account bewusst erst beim nächsten Sync gesetzt wird):
-- update public.fin_assets
-- set depreciation_account = '4800'
-- where depreciation_account is null
--   and coalesce(ownership_type, 'owned') = 'owned'
--   and asset_account is not null;

-- PostgREST Schema-Cache sofort neu laden
notify pgrst, 'reload schema';
