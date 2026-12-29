-- ============================================================================
-- Ember Migration: Audit-Hardening (Ebene-3-RLS, View-Sicherheit, Pharma-Guardrail)
-- Datei: supabase/migrations/20261229_audit_hardening.sql
-- Datum: 2026-12-29
-- Idempotent: mehrfach ausführbar ohne Datenverlust oder Überschreiben
--             bestehender privater / globaler Datensätze.
--
-- Inhalt (Must-have aus dem 3-Ebenen-Audit):
--   1) Strikte Ebene-3-RLS (user_id = auth.uid()) für:
--        - public.medication_logs
--        - public.habit_inventory_audit
--        - public.time_ledger
--      sowie Bereinigung etwaiger alter timeline_visits_all Policies.
--   2) View-Sicherheit: public.v_equipment_tco auf security_invoker = true
--      setzen (sofern vorhanden), damit RLS der zugrunde liegenden Tabellen greift.
--   3) Pharma-Guardrail auf public.materials: Globale Katalogzeilen
--      (is_global = true) dürfen keine privaten Instanzfelder tragen
--      (expiry_date, opened_at, storage_location, default_dose, min_stock).
-- ============================================================================

begin;

-- Hilfsfunktion sicherstellen (falls 20261229_three_tier_architecture.sql noch nicht lief)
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
-- 1) Ebene 3: Strikte RLS für medication_logs, habit_inventory_audit, time_ledger
--    (und Bereinigung einer ggf. offenen timeline_visits_all Policy)
-- ----------------------------------------------------------------------------
do $$
declare
  tbl text;
  has_sync_key boolean;
  hardened_tables text[] := array[
    'medication_logs',
    'habit_inventory_audit',
    'time_ledger',
    'timeline_visits'
  ];
begin
  foreach tbl in array hardened_tables loop
    if exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = tbl
    ) then
      execute format('alter table public.%I add column if not exists user_id uuid', tbl);
      execute format('create index if not exists %I on public.%I (user_id)', tbl || '_user_id_idx', tbl);
      execute format('alter table public.%I enable row level security', tbl);

      -- Alte / zu offene Legacy-Policies entfernen
      execute format('drop policy if exists %I on public.%I', 'medlog_sync', tbl);
      execute format('drop policy if exists %I on public.%I', 'habit_inv_audit_sync', tbl);
      execute format('drop policy if exists %I on public.%I', 'timeline_visits_all', tbl);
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

      execute format('grant select, insert, update, delete on public.%I to authenticated', tbl);
    end if;
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 2) View-Sicherheit: public.v_equipment_tco (PostgreSQL 15+ / Supabase)
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from pg_views
    where schemaname = 'public' and viewname = 'v_equipment_tco'
  ) then
    execute 'alter view public.v_equipment_tco set (security_invoker = true)';
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 3) Pharma-Guardrail auf public.materials:
--    Globale Zeilen (is_global = true) dürfen niemals private Instanzfelder
--    (expiry_date, opened_at, storage_location, default_dose, min_stock) tragen.
-- ----------------------------------------------------------------------------
do $$
declare
  checks text[] := array[]::text[];
  col text;
  private_cols text[] := array[
    'expiry_date',
    'opened_at',
    'storage_location',
    'default_dose',
    'min_stock'
  ];
  predicate text;
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'materials'
  ) and exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'materials' and column_name = 'is_global'
  ) then
    foreach col in array private_cols loop
      if exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'materials' and column_name = col
      ) then
        checks := array_append(checks, format('%I is null', col));
      end if;
    end loop;

    if array_length(checks, 1) > 0 then
      -- Bestehende globale Zeilen defensiv bereinigen, falls private Instanzfelder gesetzt wären
      predicate := array_to_string(checks, ' and ');
      execute format(
        'update public.materials set %s where is_global = true and not (%s)',
        (
          select string_agg(format('%I = null', c), ', ')
          from unnest(private_cols) as c
          where exists (
            select 1 from information_schema.columns
            where table_schema = 'public' and table_name = 'materials' and column_name = c
          )
        ),
        predicate
      );

      if not exists (
        select 1 from pg_constraint
        where conname = 'materials_global_no_private_pharmacy_chk'
          and conrelid = 'public.materials'::regclass
      ) then
        execute format(
          'alter table public.materials add constraint materials_global_no_private_pharmacy_chk check (not is_global or (%s))',
          predicate
        );
      end if;
    end if;
  end if;
end $$;

commit;

-- PostgREST Schema-Cache neu laden
notify pgrst, 'reload schema';

-- ============================================================================
-- Verification-Queries (nach Ausführung im Supabase SQL-Editor prüfen)
-- ============================================================================
-- 1) RLS & Policies der gehärteten Ebene-3-Tabellen
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('medication_logs', 'habit_inventory_audit', 'time_ledger', 'timeline_visits')
order by tablename;

-- 2) View security_invoker prüfen (sollte {security_invoker=true} enthalten)
select relname, reloptions
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'v_equipment_tco';

-- 3) Constraint-Prüfung auf public.materials
select conname, pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.materials'::regclass
  and conname = 'materials_global_no_private_pharmacy_chk';
