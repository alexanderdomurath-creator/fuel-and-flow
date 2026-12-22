-- =====================================================================
-- Ember: Idempotente Supabase-SQL-Migration für Hausapotheke & Medikamente
-- Erweiterung des bestehenden relationalen Spiegels (public.materials)
-- plus optionales Einnahme-Protokoll (public.medication_logs).
-- 100 % abwärtskompatibel (alle neuen Spalten sind nullable/optional)
-- und RLS-konform über Mandanten-Header x-sync-key.
-- =====================================================================

-- 1. Optionale Hausapotheken-/Medikamenten-Felder an public.materials
alter table public.materials add column if not exists storage_type text;
alter table public.materials add column if not exists storage_location text;
alter table public.materials add column if not exists active_ingredient text;
alter table public.materials add column if not exists dosage_form text;
alter table public.materials add column if not exists strength text;
alter table public.materials add column if not exists expiry_date date;
alter table public.materials add column if not exists opened_at date;
alter table public.materials add column if not exists shelf_life_after_opening_days integer;
alter table public.materials add column if not exists prescription_required boolean;
alter table public.materials add column if not exists pack_size numeric;
alter table public.materials add column if not exists min_stock numeric;
alter table public.materials add column if not exists default_dose numeric;
alter table public.materials add column if not exists leaflet_url text;

-- Hilfsindizes für Filterung nach Lagerort, Wirkstoff und Ablaufdatum
create index if not exists materials_storage_loc_idx
  on public.materials (sync_key, storage_type, storage_location)
  where storage_type is not null;

create index if not exists materials_active_ingredient_idx
  on public.materials (sync_key, lower(active_ingredient))
  where active_ingredient is not null;

create index if not exists materials_expiry_date_idx
  on public.materials (sync_key, expiry_date)
  where expiry_date is not null;

-- 2. Optionales Einnahme-Protokoll (1-Tap „Eingenommen“ im Modus Privat)
create table if not exists public.medication_logs (
  sync_key text not null,
  id text not null,
  material_id uuid,
  food_id text not null,
  name text not null,
  storage_type text not null default 'medication',
  active_ingredient text,
  dosage_form text,
  strength text,
  amount numeric not null,
  unit text not null default 'Stk',
  taken_date date not null,
  taken_at timestamptz not null,
  logging_mode text not null default 'HOME',
  doc_number text,
  is_reversed boolean not null default false,
  reversed_at timestamptz,
  primary key (sync_key, id),
  foreign key (sync_key, material_id) references public.materials (sync_key, id) on delete set null
);

create index if not exists medication_logs_date_idx
  on public.medication_logs (sync_key, taken_date desc);

grant select, insert, update, delete on public.medication_logs to anon, authenticated;
alter table public.medication_logs enable row level security;

drop policy if exists medlog_sync on public.medication_logs;
create policy medlog_sync on public.medication_logs
  using (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'))
  with check (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'));
