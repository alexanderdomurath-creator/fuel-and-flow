-- =====================================================================
-- Ember: Idempotente Supabase-SQL-Migration für Artikelnummern (article_no),
-- updated_at-Trigger und partiellen UNIQUE-Index auf Barcode/EAN.
-- Mandantentrennung über sync_key (bzw. optional user_id bei Multi-User-RLS).
-- 100 % abwärtskompatibel & mehrfach ausführbar.
-- =====================================================================

-- 1. Sequenz für fortlaufende, rein numerische Artikelnummern (ab 10001, ohne Präfix)
create sequence if not exists public.materials_article_no_seq
  as bigint
  start with 10001
  increment by 1
  no minvalue
  no maxvalue
  cache 1;

-- 2. Spalte article_no auf public.materials ergänzen (technische UUID-id bleibt unverändert)
alter table public.materials
  add column if not exists article_no bigint;

alter table public.materials
  alter column article_no set default nextval('public.materials_article_no_seq');

-- Bestehende Artikel ohne article_no deterministisch einmalig durchnummerieren
with numbered as (
  select sync_key, id,
         nextval('public.materials_article_no_seq') as next_no
  from (
    select sync_key, id
    from public.materials
    where article_no is null
    order by coalesce(created_at, '1970-01-01'::timestamptz) asc, id asc
  ) s
)
update public.materials m
set article_no = n.next_no
from numbered n
where m.sync_key = n.sync_key
  and m.id = n.id
  and m.article_no is null;

-- Sequenz auf aktuellen Maximalwert synchronisieren (>= 10000)
select setval(
  'public.materials_article_no_seq',
  greatest(coalesce((select max(article_no) from public.materials), 10000), 10000),
  true
);

-- NOT NULL setzen und Eindeutigkeit je Mandant (sync_key) absichern
-- (Bei globaler/Single-Tenant-Nutzung optional zusätzlich UNIQUE (article_no) setzen;
--  bei Multi-User mit user_id statt sync_key entsprechend (user_id, article_no).)
alter table public.materials
  alter column article_no set not null;

create unique index if not exists materials_article_no_unique_idx
  on public.materials (sync_key, article_no);

-- 3. updated_at-Spalte, Default und BEFORE UPDATE-Trigger sicherstellen
alter table public.materials
  add column if not exists updated_at timestamptz default now();

alter table public.materials
  alter column updated_at set default now();

update public.materials
set updated_at = coalesce(updated_at, created_at, now())
where updated_at is null;

create or replace function public.set_materials_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_materials_updated_at on public.materials;
create trigger trg_materials_updated_at
  before update on public.materials
  for each row
  execute function public.set_materials_updated_at();

-- 4. Duplikat-Prüfung & partieller UNIQUE-Index für befüllte Barcodes/EANs
-- Leere Barcodes (NULL oder '') bleiben beliebig oft erlaubt.
--
-- Manuelle Vorab-Prüfung auf bestehende Barcode-Duplikate:
--   select sync_key, btrim(barcode) as norm_barcode,
--          count(*) as cnt,
--          array_agg(article_no || ' - ' || name order by article_no) as artikel
--   from public.materials
--   where barcode is not null and btrim(barcode) <> '' and deleted_at is null
--   group by sync_key, btrim(barcode)
--   having count(*) > 1;
--
-- Hinweis zur Bereinigung falls Duplikate gemeldet werden:
--   Entweder die doppelten Artikel zusammenführen (Dublettenprüfung in der App)
--   oder den falschen Barcode bei einem der Einträge auf NULL setzen,
--   und danach diese Migration erneut ausführen.
do $$
declare
  dup_count integer;
begin
  select count(*) into dup_count
  from (
    select 1
    from public.materials
    where barcode is not null
      and btrim(barcode) <> ''
      and deleted_at is null
    group by sync_key, btrim(barcode)
    having count(*) > 1
  ) d;

  if dup_count > 0 then
    raise exception
      'Es existieren noch % doppelte Barcode-/EAN-Gruppen in public.materials. Bitte zuerst mit der SELECT-Abfrage im Migrationsskript prüfen und bereinigen.',
      dup_count;
  end if;
end $$;

create unique index if not exists materials_barcode_unique_idx
  on public.materials (sync_key, btrim(barcode))
  where barcode is not null and btrim(barcode) <> '' and deleted_at is null;

-- Hinweis: Bestehende RLS-Policies (mat_sync / user_id-Policies) bleiben unverändert aktiv.
-- Hinweis: Sequenz-Nutzung für anon/authenticated freigeben.
grant usage, select on sequence public.materials_article_no_seq to anon, authenticated;