-- ============================================================================
-- Ember Migration: 3-Ebenen-Architektur (Global / Hybrid / Privat)
-- Datei: supabase/migrations/20261229_three_tier_architecture.sql
-- Datum: 2026-12-29
-- Idempotent: mehrfach ausführbar ohne Datenverlust oder Überschreiben
--             bestehender privater / globaler Datensätze.
--
-- Ziel:
--   Ebene 1 – Global (is_global = true AND user_id IS NULL):
--     * item_categories, standard emission_factors, verifizierte EAN/GTIN-Artikel
--       in public.materials & public.material_eans.
--     * Reguläre Nutzer (anon / authenticated): ausschließlich SELECT.
--     * Änderungen an globalen Zeilen nur via service_role oder Admin-RPC.
--
--   Ebene 2 – Hybrid (user_id = auth.uid() + optional global_article_id FK):
--     * user_article_settings (Extension analog SAP MARC/MBEW zu MARA):
--       Alias-Name, Standard-Portionsgröße, letzter Kaufpreis, bevorzugter Laden,
--       Mindestbestand, persönliche Kategorie-Zuordnung, Notizen.
--     * Private / unveröffentlichte Artikel in public.materials (+ optional is_public).
--     * public.recipes (standardmäßig privat, optional is_public für Freigaben/Forks).
--     * public.bom_items (Rezept-Stücklisten).
--
--   Ebene 3 – Strikt nutzerspezifisch (user_id = auth.uid()):
--     * material_documents, material_document_items, fuel_sync, receipt_headers,
--       receipt_splits, daily_health_metrics, timeline_visits, waste_ledger,
--       carbon_ledger, user_settings.
--
-- WICHTIG (Abwärtskompatibilität):
--   * Bestehende Datensätze mit sync_key und noch leerem user_id werden NICHT
--     fälschlich als global freigegeben! Nur explizit markierte Zeilen
--     (is_global = true AND user_id IS NULL) sind öffentlich lesbar.
--   * Alte sync_key-Header-Policies bleiben nur optional über Legacy-Fallback
--     erhalten, solange ein Nutzer noch nicht per Supabase Auth migriert ist –
--     niemals jedoch für fremde globale Schreibzugriffe.
-- ============================================================================

begin;

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 0) Hilfsfunktion: Admin-/Service-Role-Prüfung (für globale Stammdaten)
-- ----------------------------------------------------------------------------
create or replace function public.ember_is_global_admin()
returns boolean
language sql
stable
as $$
  select coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role'
      or coalesce(auth.jwt() ->> 'role', '') = 'service_role'
      or coalesce((auth.jwt() -> 'app_metadata' ->> 'is_global_admin')::boolean, false) = true;
$$;

-- ----------------------------------------------------------------------------
-- 1) EBENE 1: Globale Referenztabellen (item_categories, emission_factors)
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'item_categories') then
    alter table public.item_categories enable row level security;
    drop policy if exists item_categories_select_all on public.item_categories;
    create policy item_categories_select_all on public.item_categories
      for select using (true);
    drop policy if exists item_categories_admin_write on public.item_categories;
    create policy item_categories_admin_write on public.item_categories
      for all using (public.ember_is_global_admin())
      with check (public.ember_is_global_admin());
    grant select on public.item_categories to anon, authenticated;
  end if;
end $$;

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'emission_factors') then
    alter table public.emission_factors add column if not exists user_id uuid;
    alter table public.emission_factors add column if not exists is_global boolean not null default true;
    alter table public.emission_factors enable row level security;
    drop policy if exists emission_factors_select_tier on public.emission_factors;
    create policy emission_factors_select_tier on public.emission_factors
      for select using (
        (user_id is null and is_global = true)
        or user_id = auth.uid()
        or public.ember_is_global_admin()
      );
    drop policy if exists emission_factors_write_tier on public.emission_factors;
    create policy emission_factors_write_tier on public.emission_factors
      for insert with check (user_id = auth.uid() or public.ember_is_global_admin());
    drop policy if exists emission_factors_update_tier on public.emission_factors;
    create policy emission_factors_update_tier on public.emission_factors
      for update using (user_id = auth.uid() or public.ember_is_global_admin())
      with check (user_id = auth.uid() or public.ember_is_global_admin());
    drop policy if exists emission_factors_delete_tier on public.emission_factors;
    create policy emission_factors_delete_tier on public.emission_factors
      for delete using (user_id = auth.uid() or public.ember_is_global_admin());
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 2) EBENE 1 + 2: public.materials (globale Katalog-Artikel + private Artikel)
-- ----------------------------------------------------------------------------
alter table public.materials add column if not exists user_id uuid;
alter table public.materials add column if not exists is_global boolean not null default false;
alter table public.materials add column if not exists global_article_id uuid;
alter table public.materials add column if not exists is_public boolean not null default false;
alter table public.materials add column if not exists verification_status text not null default 'private';
alter table public.materials add column if not exists brand text;
alter table public.materials add column if not exists image_url text;

-- Constraint für verification_status idempotent ergänzen
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'materials_verification_status_chk'
      and conrelid = 'public.materials'::regclass
  ) then
    alter table public.materials
      add constraint materials_verification_status_chk
      check (verification_status in ('private', 'unverified', 'verified', 'deprecated'));
  end if;
end $$;

-- Konsistenz: Ein globaler Artikel darf niemals einem einzelnen user_id gehören
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'materials_global_user_null_chk'
      and conrelid = 'public.materials'::regclass
  ) then
    alter table public.materials
      add constraint materials_global_user_null_chk
      check (not (is_global = true and user_id is not null));
  end if;
end $$;

-- Globale Eindeutigkeit: (user_id IS NULL AND is_global = true) -> Barcode eindeutig!
create unique index if not exists materials_global_barcode_uidx
  on public.materials (btrim(barcode))
  where user_id is null
    and is_global = true
    and barcode is not null
    and btrim(barcode) <> ''
    and deleted_at is null;

-- Eindeutige UUID für globale Artikel (ermöglicht sauberen FK aus user_article_settings)
create unique index if not exists materials_global_id_uidx
  on public.materials (id)
  where user_id is null and is_global = true;

-- Hilfsindizes für Leseperformance
create index if not exists materials_user_id_idx
  on public.materials (user_id)
  where deleted_at is null;

create index if not exists materials_global_lookup_idx
  on public.materials (is_global, verification_status)
  where deleted_at is null and is_global = true;

-- Optionaler Self-Link auf global_article_id (nur bei passendem sync_key='__global__' oder trigger-prüfend)
create index if not exists materials_global_article_fk_idx
  on public.materials (global_article_id)
  where global_article_id is not null;

-- RLS für public.materials (3-Ebenen-Trennung)
alter table public.materials enable row level security;
drop policy if exists mat_sync on public.materials;
drop policy if exists materials_select_tier on public.materials;
drop policy if exists materials_insert_tier on public.materials;
drop policy if exists materials_update_tier on public.materials;
drop policy if exists materials_delete_tier on public.materials;

-- SELECT:
--   * Globale Katalogzeilen (user_id IS NULL AND is_global = true)
--   * Eigene Zeilen (user_id = auth.uid())
--   * Explizit veröffentlichte private Zeilen (is_public = true AND deleted_at IS NULL)
--   * Legacy-Kompatibilität: noch nicht auth-migrierte Zeilen (user_id IS NULL AND is_global = false)
--     NUR mit passendem x-sync-key Header (kein Cross-Tenant-Leak!)
create policy materials_select_tier on public.materials
  for select using (
    (user_id is null and is_global = true)
    or user_id = auth.uid()
    or (is_public = true and deleted_at is null)
    or (
      user_id is null
      and is_global = false
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  );

-- INSERT: nur eigene Zeilen (is_global = false, user_id = auth.uid()) oder Admin
create policy materials_insert_tier on public.materials
  for insert with check (
    (
      is_global = false
      and user_id = auth.uid()
    )
    or (
      is_global = false
      and user_id is null
      and auth.uid() is null
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  );

-- UPDATE: globale Zeilen dürfen durch reguläre Nutzer NIEMALS verändert werden
create policy materials_update_tier on public.materials
  for update using (
    (is_global = false and user_id = auth.uid())
    or (
      is_global = false
      and user_id is null
      and auth.uid() is null
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  )
  with check (
    (is_global = false and user_id = auth.uid())
    or (
      is_global = false
      and user_id is null
      and auth.uid() is null
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  );

-- DELETE: globale Zeilen geschützt
create policy materials_delete_tier on public.materials
  for delete using (
    (is_global = false and user_id = auth.uid())
    or (
      is_global = false
      and user_id is null
      and auth.uid() is null
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  );

-- ----------------------------------------------------------------------------
-- 3) EBENE 1 + 2: public.material_eans (1:n Barcodes)
--    Falls die Tabelle noch nicht existiert, wird sie idempotent angelegt.
-- ----------------------------------------------------------------------------
create table if not exists public.material_eans (
  sync_key text not null,
  id uuid not null,
  material_id uuid not null,
  ean text not null,
  user_id uuid,
  is_global boolean not null default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  primary key (sync_key, id),
  foreign key (sync_key, material_id) references public.materials (sync_key, id) on delete cascade
);

alter table public.material_eans add column if not exists user_id uuid;
alter table public.material_eans add column if not exists is_global boolean not null default false;

create unique index if not exists material_eans_ean_idx
  on public.material_eans (sync_key, ean);

create unique index if not exists material_eans_global_ean_uidx
  on public.material_eans (btrim(ean))
  where user_id is null and is_global = true and ean is not null and btrim(ean) <> '';

grant select on public.material_eans to anon;
grant select, insert, update, delete on public.material_eans to authenticated;

alter table public.material_eans enable row level security;
drop policy if exists mean_sync on public.material_eans;
drop policy if exists material_eans_select_tier on public.material_eans;
drop policy if exists material_eans_insert_tier on public.material_eans;
drop policy if exists material_eans_update_tier on public.material_eans;
drop policy if exists material_eans_delete_tier on public.material_eans;

create policy material_eans_select_tier on public.material_eans
  for select using (
    (user_id is null and is_global = true)
    or user_id = auth.uid()
    or (
      user_id is null
      and is_global = false
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  );

create policy material_eans_insert_tier on public.material_eans
  for insert with check (
    (is_global = false and user_id = auth.uid())
    or (
      is_global = false and user_id is null and auth.uid() is null
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  );

create policy material_eans_update_tier on public.material_eans
  for update using (
    (is_global = false and user_id = auth.uid())
    or (
      is_global = false and user_id is null and auth.uid() is null
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  )
  with check (
    (is_global = false and user_id = auth.uid())
    or (
      is_global = false and user_id is null and auth.uid() is null
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  );

create policy material_eans_delete_tier on public.material_eans
  for delete using (
    (is_global = false and user_id = auth.uid())
    or (
      is_global = false and user_id is null and auth.uid() is null
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  );

-- ----------------------------------------------------------------------------
-- 4) EBENE 2: public.user_article_settings (MARC/MBEW zu globalem MARA)
-- ----------------------------------------------------------------------------
create table if not exists public.user_article_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  sync_key text,
  global_article_id uuid not null,
  alias_name text,
  default_portion_g numeric,
  last_purchase_price numeric,
  preferred_store text,
  min_stock numeric,
  personal_category text,
  custom_unit_label text,
  custom_unit_weight_g numeric,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_article_settings_user_global_uidx unique (user_id, global_article_id)
);

create index if not exists user_article_settings_user_idx
  on public.user_article_settings (user_id);

create index if not exists user_article_settings_global_idx
  on public.user_article_settings (global_article_id);

create or replace function public.set_materials_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_article_settings_updated_at on public.user_article_settings;
create trigger trg_user_article_settings_updated_at
  before update on public.user_article_settings
  for each row execute function public.set_materials_updated_at();

grant select, insert, update, delete on public.user_article_settings to authenticated;
alter table public.user_article_settings enable row level security;

drop policy if exists user_article_settings_owner_all on public.user_article_settings;
create policy user_article_settings_owner_all on public.user_article_settings
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 5) EBENE 2: public.recipes (standardmäßig privat, optional is_public)
-- ----------------------------------------------------------------------------
create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  sync_key text,
  recipe_key text,
  global_article_id uuid,
  name text not null,
  description text,
  servings numeric not null default 1,
  prep_minutes numeric,
  items jsonb not null default '[]'::jsonb,
  is_public boolean not null default false,
  forked_from_id uuid references public.recipes (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists recipes_user_idx on public.recipes (user_id) where deleted_at is null;
create index if not exists recipes_public_idx on public.recipes (is_public) where is_public = true and deleted_at is null;

grant select on public.recipes to anon;
grant select, insert, update, delete on public.recipes to authenticated;
alter table public.recipes enable row level security;

drop policy if exists recipes_select_tier on public.recipes;
create policy recipes_select_tier on public.recipes
  for select using (
    user_id = auth.uid()
    or (is_public = true and deleted_at is null)
  );

drop policy if exists recipes_insert_owner on public.recipes;
create policy recipes_insert_owner on public.recipes
  for insert with check (user_id = auth.uid());

drop policy if exists recipes_update_owner on public.recipes;
create policy recipes_update_owner on public.recipes
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists recipes_delete_owner on public.recipes;
create policy recipes_delete_owner on public.recipes
  for delete using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 6) EBENE 2: public.bom_items (Hybrid)
-- ----------------------------------------------------------------------------
alter table public.bom_items add column if not exists user_id uuid;
alter table public.bom_items add column if not exists is_global boolean not null default false;

alter table public.bom_items enable row level security;
drop policy if exists bom_sync on public.bom_items;
drop policy if exists bom_items_select_tier on public.bom_items;
drop policy if exists bom_items_write_tier on public.bom_items;
drop policy if exists bom_items_update_tier on public.bom_items;
drop policy if exists bom_items_delete_tier on public.bom_items;

create policy bom_items_select_tier on public.bom_items
  for select using (
    (user_id is null and is_global = true)
    or user_id = auth.uid()
    or (
      user_id is null and is_global = false
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  );

create policy bom_items_write_tier on public.bom_items
  for insert with check (
    (is_global = false and user_id = auth.uid())
    or (
      is_global = false and user_id is null and auth.uid() is null
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  );

create policy bom_items_update_tier on public.bom_items
  for update using (
    (is_global = false and user_id = auth.uid())
    or (
      is_global = false and user_id is null and auth.uid() is null
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  )
  with check (
    (is_global = false and user_id = auth.uid())
    or (
      is_global = false and user_id is null and auth.uid() is null
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  );

create policy bom_items_delete_tier on public.bom_items
  for delete using (
    (is_global = false and user_id = auth.uid())
    or (
      is_global = false and user_id is null and auth.uid() is null
      and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
    )
    or public.ember_is_global_admin()
  );

-- ----------------------------------------------------------------------------
-- 7) EBENE 3: Strikt nutzerspezifische Tabellen (user_id = auth.uid())
--    Alle Tabellen werden idempotent abgesichert; bestehende Zeilen ohne
--    user_id bleiben nur über expliziten Legacy-Header zugreifbar.
-- ----------------------------------------------------------------------------
do $$
declare
  tbl text;
  has_sync_key boolean;
  strict_tables text[] := array[
    'material_documents',
    'material_document_items',
    'fuel_sync',
    'receipt_headers',
    'receipt_splits',
    'daily_health_metrics',
    'timeline_visits',
    'waste_ledger',
    'carbon_ledger'
  ];
begin
  foreach tbl in array strict_tables loop
    if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = tbl) then
      execute format('alter table public.%I add column if not exists user_id uuid', tbl);
      execute format('create index if not exists %I on public.%I (user_id)', tbl || '_user_id_idx', tbl);
      execute format('alter table public.%I enable row level security', tbl);
      execute format('drop policy if exists %I on public.%I', tbl || '_owner_strict', tbl);
      select exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = tbl and column_name = 'sync_key'
      ) into has_sync_key;
      if has_sync_key then
        execute format($p$
          create policy %I on public.%I
            for all
            using (
              user_id = auth.uid()
              or (
                user_id is null
                and auth.uid() is null
                and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
              )
              or public.ember_is_global_admin()
            )
            with check (
              user_id = auth.uid()
              or (
                user_id is null
                and auth.uid() is null
                and sync_key = (nullif(current_setting('request.headers', true), '')::json ->> 'x-sync-key')
              )
              or public.ember_is_global_admin()
            )
        $p$, tbl || '_owner_strict', tbl);
      else
        execute format($p$
          create policy %I on public.%I
            for all
            using (
              user_id = auth.uid()
              or public.ember_is_global_admin()
            )
            with check (
              user_id = auth.uid()
              or public.ember_is_global_admin()
            )
        $p$, tbl || '_owner_strict', tbl);
      end if;
    end if;
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 8) Kontrollierte RPC für unbekannte Barcode-Scans (nie globales Überschreiben!)
--    Legt einen neuen globalen Kandidaten mit verification_status = 'unverified'
--    an, falls die EAN global noch NICHT existiert. Existiert sie bereits,
--    wird der bestehende globale Eintrag unverändert zurückgegeben.
-- ----------------------------------------------------------------------------
create or replace function public.propose_global_article(
  p_barcode text,
  p_name text,
  p_brand text default null,
  p_base_unit text default 'g',
  p_kcal_100 numeric default null,
  p_protein_100 numeric default null,
  p_carbs_100 numeric default null,
  p_fat_100 numeric default null,
  p_category text default null,
  p_image_url text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ean text := regexp_replace(coalesce(p_barcode, ''), '\D', '', 'g');
  v_name text := btrim(coalesce(p_name, ''));
  v_existing public.materials%rowtype;
  v_new_id uuid := gen_random_uuid();
begin
  if auth.uid() is null then
    raise exception 'Authentication required to propose a global article' using errcode = '42501';
  end if;
  if length(v_ean) < 8 or length(v_ean) > 14 then
    raise exception 'Invalid EAN/GTIN barcode' using errcode = '22023';
  end if;
  if v_name = '' then
    raise exception 'Article name must not be empty' using errcode = '22023';
  end if;

  -- Existiert der Barcode bereits global? -> NIEMALS überschreiben!
  select * into v_existing
  from public.materials
  where user_id is null
    and is_global = true
    and btrim(barcode) = v_ean
    and deleted_at is null
  limit 1;

  if found then
    return jsonb_build_object(
      'status', 'exists',
      'id', v_existing.id,
      'name', v_existing.name,
      'verification_status', v_existing.verification_status
    );
  end if;

  insert into public.materials (
    sync_key, id, user_id, is_global, is_public, verification_status,
    name, brand, barcode, material_type, base_unit, yield_quantity,
    kcal_per_yield, protein_per_yield, carbs_per_yield, fat_per_yield,
    category, image_url, created_at, updated_at
  )
  values (
    '__global__', v_new_id, null, true, true, 'unverified',
    v_name, nullif(btrim(coalesce(p_brand, '')), ''), v_ean, 'RAW',
    case when p_base_unit = 'ml' then 'ml' else 'g' end, 100,
    p_kcal_100, p_protein_100, p_carbs_100, p_fat_100,
    nullif(btrim(coalesce(p_category, '')), ''), nullif(btrim(coalesce(p_image_url, '')), ''),
    now(), now()
  )
  on conflict (btrim(barcode))
    where user_id is null and is_global = true and barcode is not null and btrim(barcode) <> '' and deleted_at is null
  do nothing;

  select * into v_existing
  from public.materials
  where user_id is null
    and is_global = true
    and btrim(barcode) = v_ean
    and deleted_at is null
  limit 1;

  return jsonb_build_object(
    'status', case when v_existing.id = v_new_id then 'created_unverified' else 'exists' end,
    'id', v_existing.id,
    'name', v_existing.name,
    'verification_status', v_existing.verification_status
  );
end;
$$;

revoke all on function public.propose_global_article(text, text, text, text, numeric, numeric, numeric, numeric, text, text) from public;
grant execute on function public.propose_global_article(text, text, text, text, numeric, numeric, numeric, numeric, text, text) to authenticated;

commit;

-- ============================================================================
-- Verification-Queries (nach dem Ausführen im Supabase SQL-Editor prüfen)
-- ============================================================================
-- 1) Globale Barcode-Eindeutigkeit prüfen (sollte 0 Zeilen liefern)
select btrim(barcode) as ean, count(*)
from public.materials
where user_id is null and is_global = true and barcode is not null and deleted_at is null
group by 1
having count(*) > 1;

-- 2) RLS-Status aller relevanten Tabellen prüfen
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in (
    'item_categories', 'emission_factors', 'materials', 'material_eans',
    'user_article_settings', 'recipes', 'bom_items',
    'material_documents', 'material_document_items', 'fuel_sync',
    'receipt_headers', 'receipt_splits', 'daily_health_metrics',
    'timeline_visits', 'waste_ledger', 'carbon_ledger'
  )
order by tablename;
