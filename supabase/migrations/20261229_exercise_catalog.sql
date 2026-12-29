-- ============================================================================
-- Ember Migration: Globaler Krafttraining-Übungskatalog (Ebene 1 + 2)
-- Datei: supabase/migrations/20261229_exercise_catalog.sql
-- Datum: 2026-12-29
-- Idempotent: mehrfach ausführbar ohne Datenverlust.
--
-- Enthält:
--   - Alle 113 bestehenden Standardübungen + 133 Aliase aus sport.js
--   - Ergänzende klassische Grund-/Isolationsübungen & DE/EN-Aliase
--     (Kniebeugen/Squats, Bankdrücken/Bench Press, Kreuzheben/Deadlift,
--      Sumo-Kreuzheben, Ausfallschritte, Beinstrecker, Beinbeuger, Seitheben,
--      Face Pulls, Langhantel-/Kurzhantel-/Hammer-Curls, Trizepsdrücken, etc.)
--   - Insgesamt 124 globale Übungen (user_id IS NULL, is_global = true).
--
-- RLS:
--   - Ebene 1 (Global): für alle lesbar (SELECT), nur Admin/service_role schreibbar.
--   - Ebene 2 (Privat): eigene Übungen (user_id = auth.uid(), is_global = false).
--   - Ebene 3 (Workouts/Sätze/Gewichte/PRs) bleibt strikt privat in state.workouts.
-- ============================================================================

begin;

create or replace function public.ember_is_global_admin()
returns boolean
language sql
stable
as $$
  select coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role'
      or coalesce(auth.jwt() ->> 'role', '') = 'service_role'
      or coalesce((auth.jwt() -> 'app_metadata' ->> 'is_global_admin')::boolean, false) = true;
$$;

create table if not exists public.exercise_catalog (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  is_global boolean not null default false,
  name text not null check (length(btrim(name)) > 0),
  category text not null check (category in ('Back', 'Chest', 'Legs', 'Shoulders', 'Triceps', 'Biceps', 'Abs', 'Other')),
  equipment_type text,
  is_timed boolean not null default false,
  aliases text[] not null default '{}'::text[],
  instructions text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exercise_catalog_global_user_null_chk
    check (not (is_global = true and user_id is not null))
);

create unique index if not exists exercise_catalog_global_name_uidx
  on public.exercise_catalog (lower(btrim(name)))
  where user_id is null and is_global = true;

create unique index if not exists exercise_catalog_user_name_uidx
  on public.exercise_catalog (user_id, lower(btrim(name)))
  where user_id is not null and is_global = false;

create index if not exists exercise_catalog_category_idx
  on public.exercise_catalog (category, is_global)
  where is_active = true;

alter table public.exercise_catalog enable row level security;

drop policy if exists exercise_catalog_select_tier on public.exercise_catalog;
drop policy if exists exercise_catalog_insert_tier on public.exercise_catalog;
drop policy if exists exercise_catalog_update_tier on public.exercise_catalog;
drop policy if exists exercise_catalog_delete_tier on public.exercise_catalog;

create policy exercise_catalog_select_tier
  on public.exercise_catalog for select
  using (
    (user_id is null and is_global = true)
    or user_id = auth.uid()
    or public.ember_is_global_admin()
  );

create policy exercise_catalog_insert_tier
  on public.exercise_catalog for insert
  with check (
    (is_global = false and user_id = auth.uid())
    or public.ember_is_global_admin()
  );

create policy exercise_catalog_update_tier
  on public.exercise_catalog for update
  using (
    (is_global = false and user_id = auth.uid())
    or public.ember_is_global_admin()
  )
  with check (
    (is_global = false and user_id = auth.uid())
    or public.ember_is_global_admin()
  );

create policy exercise_catalog_delete_tier
  on public.exercise_catalog for delete
  using (
    (is_global = false and user_id = auth.uid())
    or public.ember_is_global_admin()
  );

grant select on public.exercise_catalog to anon, authenticated;
grant insert, update, delete on public.exercise_catalog to authenticated;

with seed(name, category, equipment_type, is_timed, aliases) as (
  values
    ('Klimmzüge', 'Back', 'bodyweight', false, array['klimmzug', 'pull up', 'pull ups', 'pull-up', 'pull-ups', 'pullup', 'pullups']::text[]),
    ('Klimmzüge (Ringe)', 'Back', 'rings', false, array['klimmzüge ringe']::text[]),
    ('Klimmzüge (Neutralgriff)', 'Back', 'bodyweight', false, array['klimmzug (neutralgriff)']::text[]),
    ('Klimmzüge (Untergriff)', 'Back', 'bodyweight', false, array['chin up', 'chin ups', 'chin-up', 'chin-ups']::text[]),
    ('Klimmzüge (Kommando)', 'Back', 'bodyweight', false, array['klimmzug kommando']::text[]),
    ('Klimmzüge (False Grip)', 'Back', 'bodyweight', false, array['klimmzug false grip']::text[]),
    ('Klimmzüge (Explosiv)', 'Back', 'bodyweight', false, array['klimmzug explosiv']::text[]),
    ('Muscle-ups', 'Back', 'bodyweight', false, array['muscle ups']::text[]),
    ('Ring Muscle-ups', 'Back', 'rings', false, array['muscle ups rings', 'ring muscle up']::text[]),
    ('Kurzhantel-Rudern', 'Back', 'dumbbell', false, array['dumbbell row', 'dumbbell rows', 'rows dumbbell']::text[]),
    ('Langhantel-Rudern', 'Back', 'barbell', false, array['barbell row', 'rows barbell', 'rudern (langhantel)']::text[]),
    ('Ring-Rudern', 'Back', 'bodyweight', false, array['rudern ringe']::text[]),
    ('Archer Rows', 'Back', 'bodyweight', false, '{}'::text[]),
    ('Rudern', 'Back', 'bodyweight', false, array['rudern frei']::text[]),
    ('Rudern (Maschine)', 'Back', 'machine', false, array['iso lateral dy row', 'iso lateral high row', 'rows machine']::text[]),
    ('Rudern (Kabel)', 'Back', 'cable', false, '{}'::text[]),
    ('Rudern (Bauchlage)', 'Back', 'bodyweight', false, array['rudern (auf dem bauch)']::text[]),
    ('Rudern (Unterstützt)', 'Back', 'bodyweight', false, array['rows assisted']::text[]),
    ('Latzug', 'Back', 'cable', false, array['iso lateral front lat pull down', 'lat pulldown', 'latzug divergierend', 'latzug maschine', 'pulldowns']::text[]),
    ('Kreuzheben', 'Back', 'barbell', false, array['conventional deadlift', 'deadlift', 'deadlifts']::text[]),
    ('Kreuzheben (Trap Bar)', 'Back', 'trap_bar', false, array['deadlifts cage bar']::text[]),
    ('Hyperextensions', 'Back', 'bodyweight', false, array['back extension', 'rückenstrecker']::text[]),
    ('Back Leg Extensions', 'Back', 'bodyweight', false, array['back leg extensions']::text[]),
    ('Reverse Butterfly', 'Back', 'bodyweight', false, array['reverse butterfly']::text[]),
    ('Überzüge (Pullover)', 'Back', 'bodyweight', false, array['pull over']::text[]),
    ('Power Cleans', 'Back', 'bodyweight', false, array['power cleans']::text[]),
    ('Bankdrücken', 'Chest', 'barbell', false, array['barbell bench press', 'bench', 'bench press', 'flat bench press']::text[]),
    ('Kurzhantel-Bankdrücken', 'Chest', 'dumbbell', false, array['dumbbell bench press', 'dumbbell press']::text[]),
    ('Schrägbankdrücken', 'Chest', 'barbell', false, array['bench press schräg', 'incline bench press']::text[]),
    ('Schrägbankdrücken (Maschine)', 'Chest', 'machine', false, array['bankdrücken schräg maschine', 'lateral incline press']::text[]),
    ('Brustpresse', 'Chest', 'bodyweight', false, array['iso lateral horizontal bench press']::text[]),
    ('Liegestütze', 'Chest', 'bodyweight', false, '{}'::text[]),
    ('Liegestütze (Eng)', 'Chest', 'bodyweight', false, array['pushups narrow']::text[]),
    ('Liegestütze (Einarmig)', 'Chest', 'bodyweight', false, array['one armed pushup', 'push up one armed']::text[]),
    ('Liegestütze (Explosiv)', 'Chest', 'bodyweight', false, array['power push ups']::text[]),
    ('Ring-Liegestütze', 'Chest', 'bodyweight', false, array['ring push ups']::text[]),
    ('Ring-Liegestütze + Rollout', 'Chest', 'bodyweight', false, array['ring pushups rollouts']::text[]),
    ('Star Push-ups', 'Chest', 'bodyweight', false, array['star push up']::text[]),
    ('Cable Crossovers', 'Chest', 'bodyweight', false, '{}'::text[]),
    ('Kurzhantel-Fliegende', 'Chest', 'dumbbell', false, array['dumbbell flies']::text[]),
    ('Butterfly (Maschine)', 'Chest', 'machine', false, array['butterfly', 'butterfly kombi machine', 'chest fly machine', 'fliegende maschine', 'pec deck']::text[]),
    ('Ring-Fliegende', 'Chest', 'bodyweight', false, array['ring flies']::text[]),
    ('Kniebeugen', 'Legs', 'barbell', false, array['back squat', 'barbell squat', 'kniebeuge', 'squat', 'squats']::text[]),
    ('Frontkniebeugen', 'Legs', 'barbell', false, array['front squat']::text[]),
    ('Frontkniebeugen (Kettlebell)', 'Legs', 'kettlebell', false, array['front squat kettle bells']::text[]),
    ('Goblet Squats', 'Legs', 'bodyweight', false, array['goblin squats']::text[]),
    ('Pistol Squats', 'Legs', 'bodyweight', false, array['pistol squats', 'single leg squat']::text[]),
    ('Bulgarian Split Squats', 'Legs', 'bodyweight', false, array['bulgarian split squats']::text[]),
    ('Hackenschmidt-Kniebeuge', 'Legs', 'bodyweight', false, array['hackenschmitt']::text[]),
    ('Beinpresse', 'Legs', 'machine', false, array['beinpresse 45 grad', 'leg press']::text[]),
    ('Rumänisches Kreuzheben', 'Legs', 'barbell', false, array['rdl', 'romanian deadlift', 'rumänisches kreuzheben']::text[]),
    ('Einbeiniges Kreuzheben', 'Legs', 'bodyweight', false, array['deadlift single legged']::text[]),
    ('Einbeiniges Kreuzheben (Sprung)', 'Legs', 'bodyweight', false, array['one legged dead lift with jump']::text[]),
    ('Beinbeuger', 'Legs', 'bodyweight', false, array['beinbeuge sitzend', 'hamstring curl', 'leg curl', 'leg curls']::text[]),
    ('Nordic Curls', 'Legs', 'bodyweight', false, array['nordic curls']::text[]),
    ('Beinstrecker', 'Legs', 'bodyweight', false, array['leg extension', 'leg extensions', 'quad extension']::text[]),
    ('Hip Thrusts', 'Legs', 'barbell', false, array['hip thrust', 'hip thrusts']::text[]),
    ('Hip Thrusts (Einbeinig)', 'Legs', 'bodyweight', false, array['single leg hip raise']::text[]),
    ('Ausfallschritte', 'Legs', 'bodyweight', false, array['lunge', 'lunges', 'walking lunges']::text[]),
    ('Wadenheben', 'Legs', 'bodyweight', false, array['calf raise', 'calf raises']::text[]),
    ('Wandsitz Wadenheben', 'Legs', 'bodyweight', false, array['wall seat heel lifts']::text[]),
    ('Box Jumps', 'Legs', 'bodyweight', false, array['box jump over']::text[]),
    ('Seilspringen (Single Under)', 'Legs', 'rings', false, array['single under']::text[]),
    ('Kurzhantel-Schulterdrücken', 'Shoulders', 'dumbbell', false, array['cf dum bell press', 'shoulder dumbbell press', 'shoulder press']::text[]),
    ('Langhantel-Schulterdrücken', 'Shoulders', 'barbell', false, array['military press', 'ohp', 'overhead press', 'overhead press bar bell', 'schulterdrücken']::text[]),
    ('Schulterdrücken (Sitzend)', 'Shoulders', 'bodyweight', false, array['overhead press seated']::text[]),
    ('Schulterdrücken (Maschine)', 'Shoulders', 'machine', false, array['overhead press machine']::text[]),
    ('Pike Push-ups', 'Shoulders', 'bodyweight', false, array['pike push ups', 'pike push ups (zirkel)']::text[]),
    ('Pike Push-ups (Ringe)', 'Shoulders', 'rings', false, array['pike push ups rings']::text[]),
    ('Seitheben', 'Shoulders', 'bodyweight', false, array['lateral raise', 'lateral raises', 'side raise']::text[]),
    ('Vorgebeugtes Seitheben', 'Shoulders', 'bodyweight', false, array['horizontal abduction dumbbell']::text[]),
    ('Face Pulls', 'Shoulders', 'bodyweight', false, array['face pull', 'face pulls', 'facepulls']::text[]),
    ('Außenrotation (Sitzend)', 'Shoulders', 'bodyweight', false, array['seated external rotation']::text[]),
    ('Planche (Tuck)', 'Shoulders', 'bodyweight', false, array['planche tuck']::text[]),
    ('Seated Dips (Einarmig)', 'Shoulders', 'bodyweight', false, array['seated dip one armed']::text[]),
    ('Shoulder Walk (Einarmig)', 'Shoulders', 'bodyweight', false, array['shoulder walk one armed']::text[]),
    ('Dips', 'Triceps', 'bodyweight', false, array['dips']::text[]),
    ('Ring Dips', 'Triceps', 'rings', false, '{}'::text[]),
    ('Bank-Dips', 'Triceps', 'bodyweight', false, array['dips benched']::text[]),
    ('L-Sit Dips', 'Triceps', 'bodyweight', false, array['l-sit dips']::text[]),
    ('Pseudo Planche Push-ups (PPPU)', 'Triceps', 'bodyweight', false, array['pppu']::text[]),
    ('Trizeps-Drücken (Kabel)', 'Triceps', 'cable', false, array['triceps pull downs', 'trizeps-drücken']::text[]),
    ('Trizeps-Strecken', 'Triceps', 'bodyweight', false, array['triceps extensions']::text[]),
    ('Bizeps 21s', 'Biceps', 'bodyweight', false, array['21s']::text[]),
    ('Scott-Curls', 'Biceps', 'bodyweight', false, array['scott curls']::text[]),
    ('Kurzhantel-Curls', 'Biceps', 'dumbbell', false, array['biceps curl', 'bizeps-curls', 'bizepscurls', 'dumbbell bicep curl', 'dumbbell curl', 'dumbbell curls']::text[]),
    ('Kabel-Curls', 'Biceps', 'cable', false, array['cable curls']::text[]),
    ('Ring-Curls', 'Biceps', 'bodyweight', false, array['ring curls']::text[]),
    ('Ring Rollouts', 'Abs', 'rings', false, array['ring roll outs']::text[]),
    ('Hollow Body Hold', 'Abs', 'bodyweight', true, array['hollow body hold']::text[]),
    ('Beinheben', 'Abs', 'bodyweight', false, array['leg raises']::text[]),
    ('Ring Pallof Press', 'Abs', 'rings', false, array['ring pallof press']::text[]),
    ('Pallof Press', 'Abs', 'bodyweight', false, array['pallof press']::text[]),
    ('Back Lever (Tuck)', 'Abs', 'bodyweight', true, array['back lever tuck']::text[]),
    ('Front Lever (Adv. Tuck)', 'Abs', 'bodyweight', true, array['front lever adv tuck']::text[]),
    ('Windshield Wiper (Stange)', 'Abs', 'bodyweight', false, array['windshield wiper bar']::text[]),
    ('Windshield Wiper (Angewinkelt)', 'Abs', 'bodyweight', false, array['hanging bent knee wiper']::text[]),
    ('Dragon Flags', 'Abs', 'bodyweight', false, array['dragon flags']::text[]),
    ('Plank', 'Abs', 'bodyweight', true, array['plank elbow']::text[]),
    ('Side Plank', 'Abs', 'bodyweight', true, array['plank side']::text[]),
    ('Plank Hip Taps', 'Abs', 'bodyweight', false, array['plank hip taps']::text[]),
    ('Plank Push-Outs', 'Abs', 'bodyweight', false, array['plank push outs alternating']::text[]),
    ('Toes to Bar', 'Abs', 'bodyweight', false, array['toes to bar']::text[]),
    ('Reverse Crunches', 'Abs', 'bodyweight', false, array['reverse crunch']::text[]),
    ('Schräge Crunches', 'Abs', 'bodyweight', false, array['abdominal oblique crunch']::text[]),
    ('Ring L-Sit', 'Abs', 'rings', true, array['ring l sit']::text[]),
    ('Straight Arm Frog Stand', 'Abs', 'bodyweight', true, '{}'::text[]),
    ('Radfahrer', 'Abs', 'bodyweight', false, '{}'::text[]),
    ('Bergsteiger', 'Abs', 'bodyweight', false, '{}'::text[]),
    ('Bauchbeugen', 'Abs', 'bodyweight', false, '{}'::text[]),
    ('Leg Pulls', 'Abs', 'bodyweight', false, '{}'::text[]),
    ('Scissors (Kurzhantel)', 'Abs', 'dumbbell', false, array['scissors dumbbell']::text[]),
    ('Hollow Ball Throws', 'Abs', 'bodyweight', false, array['hollow ball throws']::text[]),
    ('Sumo-Kreuzheben', 'Legs', 'barbell', false, array['sumo deadlift', 'sumo kreuzheben']::text[]),
    ('Wadenheben (Sitzend)', 'Legs', 'machine', false, array['seated calf raise', 'sitzendes wadenheben']::text[]),
    ('Good Mornings', 'Legs', 'barbell', false, array['good morning']::text[]),
    ('Kurzhantel-Schrägbankdrücken', 'Chest', 'dumbbell', false, array['incline db press', 'incline dumbbell bench press']::text[]),
    ('Langhantel-Curls', 'Biceps', 'barbell', false, array['barbell curl', 'barbell curls', 'bizepscurls langhantel']::text[]),
    ('Hammer Curls', 'Biceps', 'dumbbell', false, array['hammer curl', 'hammercurls']::text[]),
    ('Trizepsdrücken (Kabel)', 'Triceps', 'cable', false, array['cable pushdown', 'tricep pushdown', 'triceps pushdown', 'trizeps pushdown']::text[]),
    ('Crunches', 'Abs', 'bodyweight', false, array['crunch', 'sit ups', 'sit-ups', 'situps']::text[]),
    ('Russian Twists', 'Abs', 'bodyweight', false, array['russian twist']::text[]),
    ('Kabelzug-Crunches', 'Abs', 'cable', false, array['cable crunch', 'cable crunches']::text[]),
    ('T-Bar Rudern', 'Back', 'barbell', false, array['t bar row', 't-bar row', 'tbar row']::text[])
)
insert into public.exercise_catalog (user_id, is_global, name, category, equipment_type, is_timed, aliases, is_active)
select null, true, s.name, s.category, s.equipment_type, s.is_timed, s.aliases, true
from seed s
on conflict (lower(btrim(name))) where (user_id is null and is_global = true) do update set
  category       = excluded.category,
  equipment_type = excluded.equipment_type,
  is_timed       = excluded.is_timed,
  aliases        = excluded.aliases,
  updated_at     = now();

commit;

notify pgrst, 'reload schema';

-- Verification-Queries (nach dem Ausführen im Supabase SQL-Editor prüfen)
select count(*) as total_global_exercises
from public.exercise_catalog
where is_global = true and user_id is null;

select name, category, equipment_type, is_global, aliases
from public.exercise_catalog
where is_global = true
  and name in ('Kniebeugen', 'Bankdrücken', 'Kreuzheben', 'Langhantel-Schulterdrücken', 'Sumo-Kreuzheben', 'Seitheben')
order by name;
