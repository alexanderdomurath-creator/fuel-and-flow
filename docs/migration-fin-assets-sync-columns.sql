-- =====================================================================
-- Ember / Stash: Vollständige idempotente Supabase-SQL-Migration für
-- public.fin_assets (Abgleich mit flBuildAssetSyncRow in finance-link.js)
--
-- Behebt fehlende Spalten im PostgREST-Schema-Cache (u. a. 'status',
-- 'depreciation_account', ggf. weitere Basis-Spalten aus dem Anlagen-Sync)
-- in einem einzigen Lauf. 100 % abwärtskompatibel & idempotent:
-- bestehende Spalten werden nicht verändert.
-- =====================================================================

alter table public.fin_assets
  add column if not exists name text,
  add column if not exists category text,
  add column if not exists ownership_type text not null default 'owned',
  add column if not exists default_cost_center text,
  add column if not exists default_expense_account text,
  add column if not exists asset_account text,
  add column if not exists depreciation_account text,
  add column if not exists monthly_depreciation numeric(10,2),
  add column if not exists monthly_flat_fee numeric(10,2),
  add column if not exists purchase_date date,
  add column if not exists purchase_price numeric(10,2) not null default 0,
  add column if not exists residual_value numeric(10,2) not null default 0,
  add column if not exists useful_life_months integer,
  add column if not exists status text not null default 'ACTIVE',
  add column if not exists is_active boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

-- Optional: status für bereits inaktive Datensätze einmalig konsistent setzen
update public.fin_assets
set status = case when coalesce(is_active, true) then 'ACTIVE' else 'RETIRED' end
where status is null
   or (coalesce(is_active, true) = false and status = 'ACTIVE');

-- Eindeutiger Index für Upsert aus ember (on_conflict=user_id,id)
create unique index if not exists fin_assets_user_id_id_uidx
  on public.fin_assets (user_id, id);

-- PostgREST Schema-Cache sofort neu laden
notify pgrst, 'reload schema';
