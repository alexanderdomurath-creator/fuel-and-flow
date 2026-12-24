-- =====================================================================
-- Ember / Stash: Idempotente Supabase-SQL-Migration für Equipment-Kategorien
-- Legt die Stammdatentabelle public.equipment_categories an, damit Kategorien
-- wie 'Car' jederzeit ohne Code-Änderung gepflegt werden können.
-- 100 % abwärtskompatibel: die bestehende Text-Spalte fin_assets.category
-- bleibt unverändert bestehen; optional wird category_id (FK ON DELETE SET NULL)
-- ergänzt.
-- =====================================================================

-- 1. Stammdatentabelle public.equipment_categories
create table if not exists public.equipment_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  slug text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Keine Duplikate pro Nutzer (case-insensitive, z. B. 'car' vs. 'Car')
create unique index if not exists equipment_categories_user_name_idx
  on public.equipment_categories (user_id, lower(btrim(name)));

create index if not exists equipment_categories_user_sort_idx
  on public.equipment_categories (user_id, is_active, sort_order, name);

-- 2. Row Level Security (analog zu public.fin_assets)
alter table public.equipment_categories enable row level security;

drop policy if exists "equipment_categories_select_own" on public.equipment_categories;
create policy "equipment_categories_select_own"
  on public.equipment_categories for select
  using (auth.uid() = user_id);

drop policy if exists "equipment_categories_insert_own" on public.equipment_categories;
create policy "equipment_categories_insert_own"
  on public.equipment_categories for insert
  with check (auth.uid() = user_id);

drop policy if exists "equipment_categories_update_own" on public.equipment_categories;
create policy "equipment_categories_update_own"
  on public.equipment_categories for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "equipment_categories_delete_own" on public.equipment_categories;
create policy "equipment_categories_delete_own"
  on public.equipment_categories for delete
  using (auth.uid() = user_id);

-- 3. Optionaler, abwärtskompatibler FK an public.fin_assets
--    Die bestehende Text-Spalte fin_assets.category bleibt unverändert erhalten.
alter table public.fin_assets
  add column if not exists category_id uuid
  references public.equipment_categories(id) on delete set null;

-- 4. Idempotenter Seed der Standard-Kategorien (+ Car) für alle bekannten Nutzer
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
),
target_users as (
  select distinct user_id from public.fin_assets where user_id is not null
  union
  select auth.uid() as user_id where auth.uid() is not null
)
insert into public.equipment_categories (user_id, name, slug, sort_order, is_active)
select u.user_id, s.name, s.slug, s.sort_order, true
from target_users u
cross join seed s
on conflict (user_id, lower(btrim(name))) do nothing;

-- 5. Optional: Bestehende category_id-Verweise an fin_assets nachziehen
update public.fin_assets fa
set category_id = ec.id
from public.equipment_categories ec
where fa.user_id = ec.user_id
  and fa.category_id is null
  and lower(btrim(coalesce(fa.category, ''))) = lower(btrim(ec.name));
