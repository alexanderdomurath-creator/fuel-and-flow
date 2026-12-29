-- ============================================================================
-- Ember Migration: Item-Kategorien (18 + Fallback) & validierte CO2e-Referenzwerte
-- Datum: 2026-12-29
-- Idempotent: mehrfach ausführbar ohne Datenverlust oder Überschreiben manueller Overrides.
--
-- Primärquelle:
--   ifeu (Reinhardt, Gärtner & Wagner, 2020): „Ökologische Fußabdrücke von Lebensmitteln
--   und Gerichten in Deutschland“ (Heidelberg, im Auftrag des Umweltbundesamtes).
-- Ergänzende Quellen:
--   - Poore & Nemecek (2018) / Our World in Data (globaler Lieferketten-Durchschnitt)
--   - Agribalyse (ADEME/INRAE) & CONCITO Big Climate Database (verarbeitete / pflanzliche
--     Alternativen, Tiefkühlprodukte, Außer-Haus-Gerichte)
--
-- WICHTIG:
--   - Vorhandene Dubletten (z. B. 4x Olivenöl, 4x Sojamilch, 4x Gouda) werden NICHT gelöscht,
--     sondern einheitlich derselben Kategorie & CO2e-Referenz zugeordnet.
--   - Manuell gepflegte Einzelwerte (co2_override = true) bleiben unangetastet.
-- ============================================================================

begin;

-- 1) Spalten an public.materials idempotent ergänzen
alter table public.materials add column if not exists category text;
alter table public.materials add column if not exists co2_kg_per_unit numeric;
alter table public.materials add column if not exists co2_unit text;
alter table public.materials add column if not exists co2_source text;
alter table public.materials add column if not exists co2_year integer;
alter table public.materials add column if not exists co2_override boolean not null default false;

create index if not exists materials_category_idx on public.materials (sync_key, category) where deleted_at is null;

-- 2) Referenz-Tabelle public.item_categories (17 Kategorien + Fallback Sonstiges)
create table if not exists public.item_categories (
  id text primary key,
  sort_order integer not null default 100,
  color text not null,
  co2_kg_per_unit numeric,
  co2_unit text not null default 'kg',
  co2_source text,
  co2_year integer,
  is_non_food boolean not null default false,
  is_recipe_category boolean not null default false,
  updated_at timestamptz not null default now()
);

grant select on public.item_categories to anon, authenticated;

-- Alte Einzelkategorien Backwaren / Backzutaten zusammenführen
delete from public.item_categories where id in ('Backwaren', 'Backzutaten');

insert into public.item_categories (id, sort_order, color, co2_kg_per_unit, co2_unit, co2_source, co2_year, is_non_food, is_recipe_category)
values
  ('Obst & Gemüse',                 10, '#10B981',  0.40, 'kg', 'ifeu (Reinhardt et al., 2020)',                 2020, false, false),
  ('Pflanzliche Alternativen',      20, '#A3E635',  1.20, 'kg', 'ifeu (2020) / Agribalyse / CONCITO',            2020, false, false),
  ('Rezepte / Gerichte',            30, '#2DD4BF',  null, 'kg', 'Berechnet aus Zutaten (BOM)',                   2026, false, true),
  ('Konserven & Eingelegtes',       40, '#65A30D',  0.90, 'kg', 'ifeu (2020) / Agribalyse',                      2020, false, false),
  ('Tiefkühl',                      50, '#38BDF8',  0.80, 'kg', 'Agribalyse / CONCITO (TK-Gemüse/Pommes)',       2023, false, false),
  ('Getränke (alkoholfrei)',        60, '#0EA5E9',  0.40, 'l',  'ifeu (Reinhardt et al., 2020)',                 2020, false, false),
  ('Alkohol & Bier',                70, '#6366F1',  0.80, 'l',  'ifeu (2020) / Agribalyse / CONCITO',            2020, false, false),
  ('Milchprodukte & Eier',          80, '#F1F5F9',  2.20, 'kg', 'ifeu (Reinhardt et al., 2020)',                 2020, false, false),
  ('Fleisch & Fisch',               90, '#EF4444',  5.50, 'kg', 'ifeu (Reinhardt et al., 2020) – Mischwert',     2020, false, false),
  ('Außer-Haus / Fertiggerichte',  100, '#F97316',  2.20, 'kg', 'Agribalyse / CONCITO (Fertiggerichte/Gastro)',  2023, false, false),
  ('Süßes & Snacks',               110, '#EC4899',  2.50, 'kg', 'ifeu (2020) / Agribalyse',                      2020, false, false),
  ('Hülsenfrüchte & Trockenvorrat',120, '#FACC15',  1.00, 'kg', 'ifeu (Reinhardt et al., 2020)',                 2020, false, false),
  ('Backwaren & Backzutaten',      130, '#D97706',  0.75, 'kg', 'ifeu (Reinhardt et al., 2020)',                 2020, false, false),
  ('Öle, Saucen & Gewürze',        140, '#F43F5E',  1.80, 'kg', 'ifeu (2020) / Agribalyse',                      2020, false, false),
  ('Nüsse, Kerne & Aufstriche',    150, '#B45309',  1.90, 'kg', 'ifeu (2020) / Poore & Nemecek (2018)',          2020, false, false),
  ('Medikamente / Supplements',    160, '#C084FC',  1.50, 'kg', 'Schätzwert Supplements / Pharma (getrennt)',    2026, false, false),
  ('Haushalt & Hygiene',           170, '#94A3B8',  0.00, 'kg', 'Non-Food (getrennt vom Lebensmittel-CO2)',      2026, true,  false),
  ('Sonstiges',                    999, '#475569',  null, 'kg', 'Fallback (noch nicht zugeordnet)',              2026, false, false)
on conflict (id) do update set
  sort_order         = excluded.sort_order,
  color              = excluded.color,
  co2_kg_per_unit    = excluded.co2_kg_per_unit,
  co2_unit           = excluded.co2_unit,
  co2_source         = excluded.co2_source,
  co2_year           = excluded.co2_year,
  is_non_food        = excluded.is_non_food,
  is_recipe_category = excluded.is_recipe_category,
  updated_at         = now();

-- 3) Bekannten Datenfehler korrigieren: 10114 Weizen-Vollkornmehl (Aurora) ml -> g
update public.materials
set base_unit = 'g',
    updated_at = now()
where article_no = 10114
  and lower(coalesce(name, '')) like '%vollkornmehl%'
  and base_unit = 'ml'
  and deleted_at is null;

-- 4) Alle Rezepte (material_type = 'RECIPE') sauber in "Rezepte / Gerichte" trennen
update public.materials
set category        = 'Rezepte / Gerichte',
    co2_kg_per_unit = null,
    co2_unit        = 'kg',
    co2_source      = 'Berechnet aus Zutaten (Stückliste)',
    co2_year        = 2026,
    updated_at      = now()
where material_type = 'RECIPE'
  and deleted_at is null
  and co2_override = false;

-- 5) RAW-Artikel deterministisch den 18 neuen Kategorien zuordnen
--    Reihenfolge verhindert Fehltreffer (z. B. Tofu/Defined Meat/Haferdrink/Sojamilch
--    landen zwingend in "Pflanzliche Alternativen", nie in Fleisch/Milchprodukte).
with classified as (
  select
    sync_key,
    id,
    case
      -- Bekannte Einzel-IDs aus der Aufgabenstellung
      when article_no = 10114 then 'Backwaren & Backzutaten'
      when article_no = 10137 then 'Getränke (alkoholfrei)'
      when article_no = 10140 then 'Obst & Gemüse'
      when article_no in (10143, 10146) then 'Fleisch & Fisch'
      when article_no = 10182 then 'Hülsenfrüchte & Trockenvorrat'

      -- 18: Medikamente / Supplements
      when lower(name) ~ '(impact\s*vegan\s*protein|soja\s*protein\s*crispies|proteinpulver|whey|protein\s*crispies|kreatin|creatin|vitamin|magnesium|zink|omega|elektrolyt|ibuprofen|paracetamol|aspirin|nasenspray|tablette|kapsel|salbe|apotheke|medikament)'
        then 'Medikamente / Supplements'

      -- 17: Haushalt & Hygiene (Non-Food)
      when lower(name) ~ '(backpapier|waschmittel|spülmittel|spülmaschinentabs|küchenrolle|toilettenpapier|seife|duschgel|shampoo|zahnpasta|zahnbürste|putzmittel|reiniger|müllbeutel|alufolie|frischhaltefolie|schwamm|taschentücher|wattepad|sonnencreme|körperlotion|handcreme|rasier|weichspüler|salzfässer|deo\y)'
        then 'Haushalt & Hygiene'

      -- 5: Pflanzliche Alternativen (VOR Fleisch/Milch/Getränke/Süßes!)
      when lower(name) ~ '(tofu|räuchertofu|tempeh|seitan|defined\s*meat|redefined\s*meat|plant[\s-]*based|vegan\w*\s*(schnetzel|burger|chicken|cevapcici|hack|wurst|käse|nuss-?nougat|aufstrich|creme|joghurt|sahne|butter)|vegetarisch\w*\s*(cevapcici|burger|schnetzel|hack|wurst)|meatless|beyond|impossible|garden\s*gourmet|like\s*(meat|chicken|gyros|döner)|haferdrink|hafermilch|sojadrink|soja\s*drink|sojamilch|sojamil|soy\s*milk|soja\s*natur|sojajoghurt|mandeldrink|mandelmilch|reisdrink|erbsendrink|becel|margarine|my\s*veggie|alpro|oatly|fleischersatz|milchersatz)'
        then 'Pflanzliche Alternativen'

      -- 15: Außer-Haus / Fertiggerichte (inkl. Aperol Spritz, Gambas al Ajo, Coffee to go, belegte Brötchen)
      when lower(name) ~ '(aperol\s*spritz|gambas\s*al\s*ajo|coffee\s*to\s*go|to\s*go\y|belegte[sr]?\s*brötchen|brötchen\s+mit\s+|lachsfilet\s+mit\s+|portobello\s+mit\s+|sauer-scharfe\s+suppe|banana\s+split|rahmwirsing|ramen\y|\ypizza\y|\ypommes\y|döner|doener|kebab|burger\y|sandwich|flammkuchen|currywurst|hot\s*dog|fertiggericht|tacos|burrito|sushi)'
           and lower(name) !~ 'pizzateig'
           and lower(name) !~ '(^|[^a-zäöüß])(tk|tiefkühl)'
        then 'Außer-Haus / Fertiggerichte'

      -- 13: Alkohol & Bier (inkl. 0,0, Radler, Hell, Lagerbier, Ale, Wein, Whisky, Cointreau)
      when lower(name) ~ '(\ybier\y|lagerbier|pils|weizenbier|bayreuther\s*hell|\yhelles\y|\yale\y|kilkenny|krombacher\s*alkoholfrei|5,0\s*original|kölsch|altbier|radler|\ywein\y|rotwein|weißwein|rosé|sekt|prosecco|champagner|whisky|whiskey|cointreau|likör|vodka|wodka|\ygin\y|\yrum\y|tequila|schnaps|0[.,]0\s*%|alkoholfrei.*bier)'
        then 'Alkohol & Bier'

      -- 2: Tiefkühl
      when lower(name) ~ '(^|[^a-zäöüß])(tk|tiefkühl\w*|tiefgekühlt\w*|gefroren\w*|frozen)([^a-zäöüß]|$)|fruchtmischung|früchte\s*mischung|junge\s*erbsen|vanilleeis'
        then 'Tiefkühl'

      -- 10: Konserven & Eingelegtes
      when lower(name) ~ '(gedrückte\s*tomaten|gehackte\s*tomaten|getrocknete\s*tomaten|dosentomaten|gewürzgurke|essiggurke|silberzwiebel|kokosmilch|kokoscreme|jalape|kaper|\yoliven?\y|palmitos|konserve|eingelegt)'
        then 'Konserven & Eingelegtes'

      -- 11: Nüsse, Kerne & Aufstriche (vor Gewürze, damit Muskatnuss separat bleibt!)
      when lower(name) ~ '(erdnussmus|erdnussmark|erdnussbutter|nussmus|mandelmus|tahini|pistaziencreme|studentenfutter|nut-?mix|nusskernmischung|rosine|dattel|trockenfrüchte|chiasamen|leinsamen|sesam\y|sonnenblumenkern|kürbiskern|pinienkern|walnuss|haselnuss|cashew|pistazie|pekannuss|macadamia|mandel|erdnuss|erdnüsse|\ynuss\y|nüsse|honig|marmelade|konfitüre|hummus)'
        then 'Nüsse, Kerne & Aufstriche'

      -- 9: Öle, Saucen & Gewürze
      when lower(name) ~ '(olivenöl|olivenoel|pflanzenöl|bratöl|rapsöl|sonnenblumenöl|sesamöl|kokosöl|\yöl\y|essig|balsamico|aioli|ketchup|mayo|mayonnaise|senf|meerrettich|sojasauce|sojasoße|sriracha|worcester|curry\s*paste|currypaste|harissa|muskatnuss|lorbeerblätter|tomatenmark|tomatensauce|tomatensoße|passata|brühe|gewürz|\ysalz\y|meersalz|pfeffer|zitronensäure|zitronensaft|limettensaft|paprikapulver|curry|kurkuma|zimt|kreuzkümmel|oregano|thymian|rosmarin|pesto|sauce|soße|sirup)'
        then 'Öle, Saucen & Gewürze'

      -- 13: Backwaren & Backzutaten
      when lower(name) ~ '(mehl|vollkornmehl|weizenmehl|dinkelmehl|roggenmehl|backmalz|natron|backpulver|hefe|trockenhefe|speisestärke|maisstärke|kartoffelstärke|cornstarch|stärke\y|zucker|rohrzucker|puderzucker|vanillezucker|gelatine|agar|semmelbrösel|paniermehl|backkakao|franzbrötchen|pizzateig|blätterteig|brötchen|broetchen|\ybrot\y|toast|wrap|croissant|bagel|baguette|brezel|semmel|laugen|ciabatta|fladenbrot|knäcke|zwieback|tortilla|pita|brioche|hörnchen)'
        then 'Backwaren & Backzutaten'

      -- 6: Hülsenfrüchte & Trockenvorrat
      when lower(name) ~ '(linse|kichererbse|kidney|bohne|edamame|kritharaki|naturreis|\yreis\y|basmati|jasminreis|risotto|bulgur|couscous|pasta|nudel|spaghetti|penne|tagliatelle|fusilli|maccaroni|polenta|grieß|griess|haferflocke|haferkleie|müsli|muesli|granola|porridge|cornflakes|quinoa|hirse|amaranth)'
        then 'Hülsenfrüchte & Trockenvorrat'

      -- 14: Süßes & Snacks
      when lower(name) ~ '(schoko|schokolade|twix|snickers|mars|reiswaffel|keks|chips|nachos|riegel|gummibär|kuchen|bonbon|cracker|waffel|\yeis\y|eiscreme|helado|schokosauce|nutella|praline|popcorn|lakritz|marzipan|muffin|donut|brownie|snack)'
        then 'Süßes & Snacks'

      -- 4: Fleisch & Fisch
      when lower(name) ~ '(fleisch|hähnchen|huhn|chicken|hack|wurst|schinken|salami|speck|bacon|rind|schwein|pute|truthahn|steak|fisch|lachs|thunfisch|garnele|gambas|forelle|hering|matjes|kabeljau|scholle|makrele|shrimp|scampi|surimi|bratwurst|frikadelle|filet|geflügel|sardine|leberkäse|leberwurst|lamm|schnitzel|kotelett)'
        then 'Fleisch & Fisch'

      -- 3: Milchprodukte & Eier
      when lower(name) ~ '(milch|joghurt|quark|käse|kaese|butter|sahne|skyr|mozzarella|frischkäse|rührei|\yeier\y|\yei\y|parmesan|parmigiano|hüttenkäse|schmand|creme fraiche|crème fraîche|mascarpone|ricotta|feta|gouda|emmentaler|cheddar|camembert|halloumi|ayran|buttermilch|molke|kefir|ghee)'
        then 'Milchprodukte & Eier'

      -- 12: Getränke (alkoholfrei)
      when lower(name) ~ '(wasser|mineralwasser|sprudel|saft|cola|coca|pepsi|fanta|sprite|schorle|limo|lemonade|limonade|sparkler|eistee|\ytee\y|grüntee|kaffee|espresso|energy|kombucha|smoothie|getränk|kakao|trinkschokolade)'
        then 'Getränke (alkoholfrei)'

      -- 1: Obst & Gemüse
      when lower(name) ~ '(apfel|äpfel|birne|banane|obst|gemüse|salat|tomate|gurke|zitrone|orange|paprika|kartoffel|zwiebel|karotte|möhre|spinat|brokkoli|beere|knoblauch|pilz|champignon|avocado|lauch|kohl|zucchini|mango|traube|kräuter|petersilie|ingwer|koriander|basilikum|erdbeere|himbeere|heidelbeere|kirsche|pfirsich|ananas|melone|kiwi|radieschen|sellerie|kürbis|rote bete|fenchel|aubergine|schnittlauch|dill|minze|rucola|feldsalat|mandarine|clementine|grapefruit|limette|pflaume|nektarine|blumenkohl|rosenkohl|porree|kohlrabi)'
        then 'Obst & Gemüse'

      -- Fallback
      else 'Sonstiges'
    end as new_category
  from public.materials
  where material_type = 'RAW'
    and deleted_at is null
)
update public.materials m
set category   = c.new_category,
    updated_at = now()
from classified c
where m.sync_key = c.sync_key
  and m.id = c.id
  and m.category is distinct from c.new_category;

-- 6) Kategorie-Standard-CO2e-Werte setzen (nur ohne manuelles co2_override)
update public.materials m
set co2_kg_per_unit = ic.co2_kg_per_unit,
    co2_unit        = ic.co2_unit,
    co2_source      = ic.co2_source,
    co2_year        = ic.co2_year,
    updated_at      = now()
from public.item_categories ic
where m.category = ic.id
  and m.material_type = 'RAW'
  and m.deleted_at is null
  and m.co2_override = false;

-- 7) Validierte Einzelartikel-Referenzwerte für starke Ausreißer (nur ohne co2_override)
with ref_defs (ref_key, co2_kg_per_unit, co2_unit, co2_source, co2_year) as (
  values
    ('coffee',         5.60::numeric, 'kg'::text, 'ifeu (Reinhardt et al., 2020) – Importware geröstet'::text, 2020),
    ('avocado',        0.60::numeric, 'kg'::text, 'ifeu (Reinhardt et al., 2020) – Durchschnitt DE'::text,     2020),
    ('salmon',         6.30::numeric, 'kg'::text, 'ifeu (Reinhardt et al., 2020) – Lachs/Fisch'::text,         2020),
    ('rice',           3.10::numeric, 'kg'::text, 'ifeu (Reinhardt et al., 2020) – inkl. Methan Reisanbau'::text, 2020),
    ('oat_drink',      0.30::numeric, 'l'::text,  'ifeu (Reinhardt et al., 2020)'::text,                       2020),
    ('soy_drink',      0.98::numeric, 'l'::text,  'Poore & Nemecek (2018) / OWID'::text,                       2018),
    ('tofu',           1.00::numeric, 'kg'::text, 'ifeu (Reinhardt et al., 2020)'::text,                       2020),
    ('plant_meat',     2.00::numeric, 'kg'::text, 'Agribalyse / CONCITO Big Climate Database'::text,           2023),
    ('dark_choc',     10.50::numeric, 'kg'::text, 'Agribalyse / Poore & Nemecek (2018)'::text,                 2018),
    ('milk_choc',      4.10::numeric, 'kg'::text, 'ifeu (Reinhardt et al., 2020) – Vollmilchschokolade'::text, 2020),
    ('cheese',         5.70::numeric, 'kg'::text, 'ifeu (Reinhardt et al., 2020) – Schnitt-/Hartkäse'::text,   2020),
    ('butter',         9.00::numeric, 'kg'::text, 'ifeu (Reinhardt et al., 2020)'::text,                       2020),
    ('beef',          13.60::numeric, 'kg'::text, 'ifeu (Reinhardt et al., 2020) – konventionell DE'::text,    2020),
    ('shrimp',        12.00::numeric, 'kg'::text, 'Poore & Nemecek (2018) / OWID'::text,                       2018),
    ('beer',           0.50::numeric, 'l'::text,  'ifeu (Reinhardt et al., 2020)'::text,                       2020),
    ('wine',           1.30::numeric, 'l'::text,  'ifeu (2020) / Agribalyse'::text,                            2020),
    ('water',          0.15::numeric, 'l'::text,  'ifeu (Reinhardt et al., 2020)'::text,                       2020),
    ('fries',          0.75::numeric, 'kg'::text, 'Agribalyse / CONCITO'::text,                                2023),
    ('pizza',          3.20::numeric, 'kg'::text, 'Agribalyse (ADEME/INRAE)'::text,                            2023),
    ('olive_oil',      3.00::numeric, 'l'::text,  'Agribalyse / CONCITO'::text,                                2023)
),
item_refs as (
  select
    sync_key,
    id,
    case
      -- Kaffeebohnen (u. a. 10137)
      when article_no = 10137 or lower(name) ~ '(kaffee|espresso|arabica|robusta)'
        then 'coffee'
      -- Avocado (u. a. 10140)
      when article_no = 10140 or lower(name) ~ 'avocado'
        then 'avocado'
      -- Lachs / Räucherlachs (u. a. 10143, 10146, 10172)
      when article_no in (10143, 10146) or (lower(name) ~ 'lachs' and category = 'Fleisch & Fisch')
        then 'salmon'
      -- Reis (u. a. 10182, Naturreis) – nicht Reiswaffeln / Reisdrink
      when article_no = 10182 or (lower(name) ~ '(\yreis\y|naturreis|basmati|jasminreis|risotto)' and lower(name) !~ '(reiswaffel|reisdrink)')
        then 'rice'
      -- Haferdrink / Oatly
      when lower(name) ~ '(haferdrink|hafermilch|oatly)'
        then 'oat_drink'
      -- Sojadrink / Sojamilch / Sojamil / Soja Natur / Sojajoghurt
      when lower(name) ~ '(sojadrink|soja\s*drink|sojamilch|sojamil|soy\s*milk|soja\s*natur|sojajoghurt)'
        then 'soy_drink'
      -- Tofu / Räuchertofu / My Veggie Tofu
      when lower(name) ~ '(tofu|räuchertofu)'
        then 'tofu'
      -- Verarbeitete Fleischalternativen (Defined Meat, plant-based Burger/Schnetzel/Cevapcici)
      when lower(name) ~ '(defined\s*meat|redefined\s*meat|plant[\s-]*based|vegan\w*\s*(schnetzel|burger|chicken|cevapcici|hack)|vegetarisch\w*\s*(cevapcici|burger|schnetzel)|beyond|impossible|garden\s*gourmet)'
        then 'plant_meat'
      -- Dunkle Schokolade vs. Vollmilchschokolade
      when lower(name) ~ '(dunkle\s*schokolade|zartbitter)'
        then 'dark_choc'
      when lower(name) ~ '(schokolade|vollmilchschokolade|twix|snickers|nutella|schokocreme|schokosauce)'
        then 'milk_choc'
      -- Käse (Schnitt-/Hartkäse) – nicht pflanzlich / Frischkäse
      when lower(name) ~ '(käse|kaese|gouda|cheddar|parmesan|parmigiano|emmental|feta|mozzarella|camembert|halloumi)' and category = 'Milchprodukte & Eier'
        then 'cheese'
      -- Butter / Ghee
      when lower(name) ~ '(\ybutter\y|\yghee\y)' and lower(name) !~ 'erdnussbutter' and category = 'Milchprodukte & Eier'
        then 'butter'
      -- Rindfleisch
      when lower(name) ~ '(\yrind\w*|beef|steak|rinderhack)' and category = 'Fleisch & Fisch'
        then 'beef'
      -- Gambas / Garnelen
      when lower(name) ~ '(gambas|garnele|shrimp|scampi)'
        then 'shrimp'
      -- Bier / Radler / Hell / Lagerbier / Ale
      when lower(name) ~ '(\ybier\y|lagerbier|pils|weizenbier|bayreuther\s*hell|\yhelles\y|\yale\y|kilkenny|krombacher\s*alkoholfrei|5,0\s*original|radler|kölsch)'
        then 'beer'
      -- Wein / Prosecco / Aperol Spritz
      when lower(name) ~ '(\ywein\y|rotwein|weißwein|rosé|sekt|prosecco|aperol\s*spritz)'
        then 'wine'
      -- Mineralwasser
      when lower(name) ~ '(mineralwasser|sprudel|\ywasser\y)' and category = 'Getränke (alkoholfrei)'
        then 'water'
      -- Pommes (TK / Außer-Haus)
      when lower(name) ~ '(pommes|fries|fritten)'
        then 'fries'
      -- Pizza (nicht Pizzateig)
      when lower(name) ~ '\ypizza\y' and lower(name) !~ 'pizzateig'
        then 'pizza'
      -- Olivenöl / Olivenoel
      when lower(name) ~ '(olivenöl|olivenoel)'
        then 'olive_oil'
      else null
    end as ref_key
  from public.materials
  where material_type = 'RAW'
    and deleted_at is null
    and co2_override = false
    and category <> 'Haushalt & Hygiene'
)
update public.materials m
set co2_kg_per_unit = d.co2_kg_per_unit,
    co2_unit        = d.co2_unit,
    co2_source      = d.co2_source,
    co2_year        = d.co2_year,
    updated_at      = now()
from item_refs r
join ref_defs d on d.ref_key = r.ref_key
where m.sync_key = r.sync_key
  and m.id = r.id;

commit;

-- ============================================================================
-- Verification-Queries (nach dem Ausführen im Supabase SQL-Editor prüfen)
-- ============================================================================

-- A) Verteilung aller aktiven Artikel nach Kategorie (Summe muss 234 ergeben)
select
  coalesce(category, '(NULL)') as category,
  material_type,
  count(*) as anzahl,
  round(avg(co2_kg_per_unit)::numeric, 2) as avg_co2_kg_per_unit
from public.materials
where deleted_at is null
group by 1, 2
order by 2, 3 desc, 1;

-- B) Verbleibende Artikel in "Sonstiges" prüfen (sollte 0 oder minimal sein)
select article_no, name, material_type, base_unit, category
from public.materials
where deleted_at is null
  and coalesce(category, 'Sonstiges') = 'Sonstiges'
order by article_no;

-- C) Stichprobe: Pflanzliche Alternativen vs. Ausreißer vs. korrigiertes Mehl 10114
select article_no, name, base_unit, category, co2_kg_per_unit, co2_unit, co2_source, co2_year
from public.materials
where deleted_at is null
  and (
    article_no in (10114, 10137, 10140, 10143, 10146, 10182)
    or lower(name) ~ '(tofu|defined\s*meat|haferdrink|sojamilch|schokolade|gouda|lachs)'
  )
order by category, article_no;
