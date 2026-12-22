-- =====================================================================
-- Ember: Idempotente Supabase-SQL-Migration für Habit-zu-Lager Audit-Log
-- Protokolliert jede Bestandsänderung aus Habits (Check-in, Uncheck/Storno,
-- manueller Ausgleich) unveränderlich und idempotent je (sync_key, idempotency_key).
-- 100 % abwärtskompatibel und RLS-konform über Mandanten-Header x-sync-key.
-- =====================================================================

create table if not exists public.habit_inventory_audit (
  sync_key text not null,
  id text not null,
  habit_id text not null,
  habit_name text,
  entry_date date not null,
  item_id text not null,
  item_name text,
  location_or_category text,
  delta_qty numeric not null,
  requested_qty numeric,
  stock_after numeric,
  unit text not null default 'Stk',
  reason text not null check (reason in ('checkin', 'uncheck', 'adjust')),
  source text not null default 'habit',
  doc_id text,
  reversed_audit_id text,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  primary key (sync_key, id)
);

-- Strikte serverseitige Idempotenz gegen Reloads, Offline-Queue-Replays & Multi-Device-Sync
create unique index if not exists habit_inventory_audit_idempotency_idx
  on public.habit_inventory_audit (sync_key, idempotency_key);

-- Schnelle Abfragen für Historie je Datum, Habit oder Lager-/Hausapotheken-Artikel
create index if not exists habit_inventory_audit_date_idx
  on public.habit_inventory_audit (sync_key, entry_date desc, created_at desc);

create index if not exists habit_inventory_audit_item_idx
  on public.habit_inventory_audit (sync_key, item_id, created_at desc);

create index if not exists habit_inventory_audit_habit_idx
  on public.habit_inventory_audit (sync_key, habit_id, entry_date desc);

grant select, insert, update, delete on public.habit_inventory_audit to anon, authenticated;
alter table public.habit_inventory_audit enable row level security;

drop policy if exists habit_inv_audit_sync on public.habit_inventory_audit;
create policy habit_inv_audit_sync on public.habit_inventory_audit
  using (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'))
  with check (sync_key = (current_setting('request.headers', true)::json ->> 'x-sync-key'));
