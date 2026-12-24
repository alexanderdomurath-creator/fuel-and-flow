-- =====================================================================
-- Ember / Stash: Idempotente Supabase-SQL-Migration für Equipment-Stamm
-- Erweitert public.fin_assets um Eigentums-/Nutzungstyp, Standard-KSt,
-- Standard-Aufwandskonto, Anlagenkonto, monatliche AfA / Pauschale und
-- Aktiv-Status.
-- 100 % abwärtskompatibel: bestehende Datensätze erhalten automatisch
-- ownership_type = 'owned' und is_active = true.
-- =====================================================================

-- 1. Eigentums-/Nutzungstyp (owned | shared | leased | rental)
alter table public.fin_assets
  add column if not exists ownership_type text not null default 'owned'
  check (ownership_type in ('owned', 'shared', 'leased', 'rental'));

-- 2. Standard-Kostenstelle (z. B. '1200' Mobilität)
alter table public.fin_assets
  add column if not exists default_cost_center text;

-- 3. Standard-Aufwandskonto (z. B. '4410' Auto oder '4800' Abschreibungen)
alter table public.fin_assets
  add column if not exists default_expense_account text;

-- 4. Anlagenkonto (z. B. '1410' Fahrräder & Fahrzeuge; nur für 'owned')
alter table public.fin_assets
  add column if not exists asset_account text;

-- 5. Monatliche Abschreibung (AfA, z. B. 24.00; nur für 'owned')
alter table public.fin_assets
  add column if not exists monthly_depreciation numeric(10,2);

-- 6. Monatliche Pauschale (z. B. 45.00; für 'shared' / 'leased')
alter table public.fin_assets
  add column if not exists monthly_flat_fee numeric(10,2);

-- 7. Aktiv-Status
alter table public.fin_assets
  add column if not exists is_active boolean not null default true;

-- Hilfsindex für aktive Geräte je Eigentums-/Nutzungstyp
create index if not exists fin_assets_ownership_active_idx
  on public.fin_assets (user_id, ownership_type, is_active);
