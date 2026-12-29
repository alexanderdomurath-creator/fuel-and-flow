-- ============================================================================
-- Ember Migration: equipment_categories auf 3-Ebenen-Modell (Ebene 1 + 2)
-- Datei: supabase/migrations/20261229_equipment_categories_tiers.sql
-- Datum: 2026-12-29
-- Idempotent: mehrfach ausführbar ohne Datenverlust.
--
-- Ziel:
--   - Ebene 1 (Global): Standard-Kategorien (Running, Surf, Gym, Bike, Tech,
--     Home, Furniture, Car, Other) liegen EINMALIG mit
--     user_id IS NULL AND is_global = true vor (statt 9 Dubletten je User).
--   - Ebene 2 (Privat/User): Nutzer können eigene Kategorien mit
--     user_id = auth.uid() AND is_global = false anlegen/umbenennen/löschen.
--   - Globale Kategorien sind für reguläre Nutzer strikt Read-Only.
--   - Bestehende benutzerspezifische Zeilen bleiben 100 % erhalten!
-- ============================================================================

begin;

-- Hilfsfunktion sicherstellen
create or replace function public.ember_is_global_admin()
returns boolean
language sql
stable
as $$
  select coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role'
      or coalesce(auth.jwt() ->> 'role', '') = 'service_role'
      or coalesce((auth.jwt() -> 'app_metadata' ->> 'is_global_admin')::boolean, false) = true;
$$;

-- 1) Tabelle sicherstellen & für globale Zeilen öffnen
create table if not exists public.equipment_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  is_global boolean not null default false,
  name text not null check (length(btrim(name)) > 0),
  slug text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.equipment_categories alter column user_id drop not null;
alter table public.equipment_categories alter column user_id set default null;
alter table public.equipment_categories add column if not exists is_global boolean not null default false;

-- Konsistenz: globale Kategorie darf keinem einzelnen user_id gehören
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'equipment_categories_global_user_null_chk'
      and conrelid = 'public.equipment_categories'::regclass
  ) then
    alter table public.equipment_categories
      add constraint equipment_categories_global_user_null_chk
      check (not (is_global = true and user_id is not null));
  end if;
end $$;

-- 2) Eindeutige Indizes getrennt für Ebene 1 (global) & Ebene 2 (je User)
create unique index if not exists equipment_categories_global_name_uidx
  on public.equipment_categories (lower(btrim(name)))
  where user_id is null and is_global = true;

create unique index if not exists equipment_categories_user_name_idx
  on public.equipment_categories (user_id, lower(btrim(name)))
  where user_id is not null and is_global = false;

-- 3) RLS: Ebene 1 Read-Only für alle, Ebene 2 nur Eigentümer
alter table public.equipment_categories enable row level security;

drop policy if exists "equipment_categories_select_own" on public.equipment_categories;
drop policy if exists "equipment_categories_insert_own" on public.equipment_categories;
drop policy if exists "equipment_categories_update_own" on public.equipment_categories;
drop policy if exists "equipment_categories_delete_own" on public.equipment_categories;
drop policy if exists equipment_categories_select_tier on public.equipment_categories;
drop policy if exists equipment_categories_insert_tier on public.equipment_categories;
drop policy if exists equipment_categories_update_tier on public.equipment_categories;
drop policy if exists equipment_categories_delete_tier on public.equipment_categories;

create policy equipment_categories_select_tier
  on public.equipment_categories for select
  using (
    (user_id is null and is_global = true)
    or user_id = auth.uid()
    or public.ember_is_global_admin()
  );

create policy equipment_categories_insert_tier
  on public.equipment_categories for insert
  with check (
    (is_global = false and user_id = auth.uid())
    or public.ember_is_global_admin()
  );

create policy equipment_categories_update_tier
  on public.equipment_categories for update
  using (
    (is_global = false and user_id = auth.uid())
    or public.ember_is_global_admin()
  )
  with check (
    (is_global = false and user_id = auth.uid())
    or public.ember_is_global_admin()
  );

create policy equipment_categories_delete_tier
  on public.equipment_categories for delete
  using (
    (is_global = false and user_id = auth.uid())
    or public.ember_is_global_admin()
  );

grant select on public.equipment_categories to anon, authenticated;
grant insert, update, delete on public.equipment_categories to authenticated;

-- 4) Idempotenter globaler Seed (genau 1x global statt pro User)
with seed(name, slug, sort_order) as (
  values
    ('Running',   'running',   10),
    ('Surf',      'surf',      20),
    ('Gym',       'gym',       30),
    ('Bike',      'bike',      40),
    ('Tech',      'tech',      50),
    ('Home',      'home',      60),
    ('Furniture', 'furniture', 70),
    ('Car',       'car',       80),
    ('Other',     'other',     90)
)
insert into public.equipment_categories (user_id, is_global, name, slug, sort_order, is_active)
select null, true, s.name, s.slug, s.sort_order, true
from seed s
where not exists (
  select 1 from public.equipment_categories ec
  where ec.user_id is null
    and ec.is_global = true
    and lower(btrim(ec.name)) = lower(btrim(s.name))
);

commit;

notify pgrst, 'reload schema';

-- Verification-Query: sollte 9 globale Kategorien mit is_global = true liefern
select name, slug, sort_order, is_global, user_id
from public.equipment_categories
where is_global = true
order by sort_order, name;
