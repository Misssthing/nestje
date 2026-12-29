-- ═══════════════════════════════════════════════════════════════════════════════════════════════
-- Nestje — actueel databaseschema (stand 7 december 2026)
--
-- Dit is DE bron voor de structuur van de database. Gemaakt met supabase/schema-export-query.sql in
-- de Supabase SQL Editor (export als CSV, omgezet naar dit bestand). Alleen structuur, geen gegevens.
--
-- Wie een view of functie wijzigt, begint vanuit de definitie hieronder — niet vanuit een oude migratie
-- in supabase/migrations/ (die zijn niet compleet; zie supabase/README.md).
--
-- Niet in deze export: grants/rechten (Supabase-standaard), cron-jobs, auth-instellingen en de
-- instellingen van buckets (maximale bestandsgrootte, toegestane bestandstypen).
-- Bedoeld als naslag en basis; niet blind in één keer afspelen op een bestaande database.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════


-- ─── Extensies ───────────────────────────────────────────────────────────────────────

create extension if not exists pg_stat_statements with schema extensions;

create extension if not exists pg_trgm with schema public;

create extension if not exists pgcrypto with schema extensions;

create extension if not exists supabase_vault with schema vault;

create extension if not exists "uuid-ossp" with schema extensions;


-- ─── Tabellen (kolommen, constraints, RLS aan/uit) ───────────────────────────────────

create table public.catteries_gecontroleerd (
  owner_id uuid not null,
  cattery text not null,
  gecontroleerd_op timestamp with time zone default now() not null,
  notitie text
);
alter table public.catteries_gecontroleerd add constraint catteries_gecontroleerd_pkey PRIMARY KEY (owner_id);
alter table public.catteries_gecontroleerd enable row level security;

create table public.contact_kliks (
  id bigint generated always as identity not null,
  nest_id uuid not null,
  kitten_id uuid,
  op timestamp with time zone default now() not null
);
alter table public.contact_kliks add constraint contact_kliks_pkey PRIMARY KEY (id);
alter table public.contact_kliks enable row level security;

create table public.kitten_photos (
  id uuid default gen_random_uuid() not null,
  kitten_id uuid not null,
  storage_path text not null,
  volgorde integer default 0 not null,
  hash text
);
alter table public.kitten_photos add constraint kitten_photos_storage_path_key UNIQUE (storage_path);
alter table public.kitten_photos add constraint kitten_photos_pkey PRIMARY KEY (id);
alter table public.kitten_photos enable row level security;

create table public.kittens (
  id uuid default gen_random_uuid() not null,
  nest_id uuid not null,
  naam text not null,
  geslacht text,
  vacht text,
  status text default 'vrij'::text not null,
  volgorde integer default 0 not null,
  omschrijving text,
  notitie text,
  gechipt boolean default false not null,
  enting1 boolean default false not null,
  enting2 boolean default false not null,
  ontwormd boolean default false not null,
  ontvlooid boolean default false not null,
  dierenarts boolean default false not null,
  hartjes integer default 0 not null,
  prijs numeric(8,2),
  prijs_overleg boolean default false not null,
  geboortedatum date,
  ras text,
  samen_groep uuid,
  samen_soort text,
  binnen_buiten text,
  met_katten text,
  met_honden text,
  met_kinderen text,
  gedrag text,
  medisch text,
  karakter text[],
  zindelijk text,
  alleen_thuis text,
  nieuwe_mensen text,
  bang_dierenarts text,
  medicijnen text,
  speciaal_voer text,
  thuis_nodig text[],
  past_niet text[]
);
alter table public.kittens add constraint kittens_pkey PRIMARY KEY (id);
alter table public.kittens add constraint kittens_samen_soort_check CHECK (samen_soort IS NULL OR samen_soort = ANY (ARRAY['alleen'::text, 'liefst'::text]));
alter table public.kittens add constraint kittens_samen_compleet_check CHECK ((samen_groep IS NULL) = (samen_soort IS NULL));
alter table public.kittens add constraint kittens_binnen_buiten_check CHECK (binnen_buiten IS NULL OR binnen_buiten = ANY (ARRAY['binnen'::text, 'buiten'::text, 'beide'::text]));
alter table public.kittens add constraint kittens_met_katten_check CHECK (met_katten IS NULL OR met_katten = ANY (ARRAY['ja'::text, 'nee'::text, 'onbekend'::text]));
alter table public.kittens add constraint kittens_met_honden_check CHECK (met_honden IS NULL OR met_honden = ANY (ARRAY['ja'::text, 'nee'::text, 'onbekend'::text]));
alter table public.kittens add constraint kittens_met_kinderen_check CHECK (met_kinderen IS NULL OR met_kinderen = ANY (ARRAY['ja'::text, 'vanaf12'::text, 'nee'::text, 'onbekend'::text]));
alter table public.kittens add constraint kittens_gedrag_check CHECK (char_length(gedrag) <= 1000);
alter table public.kittens add constraint kittens_medisch_check CHECK (char_length(medisch) <= 500);
alter table public.kittens add constraint kittens_karakter_check CHECK (karakter IS NULL OR (cardinality(karakter) <= 4 AND karakter <@ ARRAY['aanhankelijk'::text, 'speels'::text, 'rustig'::text, 'nieuwsgierig'::text, 'verlegen'::text, 'zelfstandig'::text, 'kletskous'::text, 'actief'::text, 'eigenwijs'::text, 'knuffelaar'::text]));
alter table public.kittens add constraint kittens_zindelijk_check CHECK (zindelijk IS NULL OR zindelijk = ANY (ARRAY['ja'::text, 'meestal'::text, 'nee'::text]));
alter table public.kittens add constraint kittens_alleen_thuis_check CHECK (alleen_thuis IS NULL OR alleen_thuis = ANY (ARRAY['ja'::text, 'nee'::text, 'onbekend'::text]));
alter table public.kittens add constraint kittens_nieuwe_mensen_check CHECK (nieuwe_mensen IS NULL OR nieuwe_mensen = ANY (ARRAY['nieuwsgierig'::text, 'afwachtend'::text, 'verstopt'::text]));
alter table public.kittens add constraint kittens_bang_dierenarts_check CHECK (bang_dierenarts IS NULL OR bang_dierenarts = ANY (ARRAY['ja'::text, 'nee'::text, 'onbekend'::text]));
alter table public.kittens add constraint kittens_medicijnen_check CHECK (medicijnen IS NULL OR medicijnen = ANY (ARRAY['ja'::text, 'nee'::text]));
alter table public.kittens add constraint kittens_speciaal_voer_check CHECK (speciaal_voer IS NULL OR speciaal_voer = ANY (ARRAY['ja'::text, 'nee'::text]));
alter table public.kittens add constraint kittens_thuis_nodig_check CHECK (thuis_nodig IS NULL OR thuis_nodig <@ ARRAY['naar_buiten'::text, 'afgeschermde_tuin'::text, 'enige_kat'::text, 'maatje'::text, 'vaak_thuis'::text, 'ervaring'::text, 'rustig_huis'::text]);
alter table public.kittens add constraint kittens_past_niet_check CHECK (past_niet IS NULL OR past_niet <@ ARRAY['jonge_kinderen'::text, 'drukke_weg'::text, 'hele_dag_alleen'::text, 'druk_huis'::text, 'geen_buitenruimte'::text]);
alter table public.kittens add constraint kittens_geslacht_check CHECK ((geslacht = ANY (ARRAY['kater'::text, 'poes'::text])));
alter table public.kittens add constraint kittens_ras_check CHECK ((ras IS NULL OR ras = ANY (ARRAY['Brits korthaar'::text, 'Brits langhaar'::text, 'Exotic'::text, 'Perzisch'::text, 'Oosterse korthaar'::text, 'Oosterse langhaar'::text, 'Siamees'::text, 'Balinees'::text, 'Abessijn'::text, 'Somali'::text, 'Burmilla'::text, 'Tiffanie'::text, 'Russisch blauw'::text, 'Nebelung'::text])));
alter table public.kittens add constraint kittens_naam_check CHECK (((char_length(naam) >= 1) AND (char_length(naam) <= 40)));
alter table public.kittens add constraint kittens_notitie_check CHECK ((char_length(notitie) <= 500));
alter table public.kittens add constraint kittens_omschrijving_check CHECK ((char_length(omschrijving) <= 300));
alter table public.kittens add constraint kittens_prijs_check CHECK (((prijs IS NULL) OR (prijs >= (0)::numeric)));
alter table public.kittens add constraint kittens_status_check CHECK ((status = ANY (ARRAY['vrij'::text, 'optie'::text, 'gereserveerd'::text, 'verhuisd'::text])));
alter table public.kittens add constraint kittens_vacht_check CHECK ((char_length(vacht) <= 60));
alter table public.kittens enable row level security;

create table public.meldingen (
  id bigint generated always as identity not null,
  nest_id uuid not null,
  reden text not null,
  op timestamp with time zone default now() not null
);
alter table public.meldingen add constraint meldingen_pkey PRIMARY KEY (id);
alter table public.meldingen add constraint meldingen_reden_check CHECK (((char_length(reden) >= 3) AND (char_length(reden) <= 500)));
alter table public.meldingen enable row level security;

create table public.nest_photos (
  id uuid default gen_random_uuid() not null,
  nest_id uuid not null,
  storage_path text not null,
  volgorde integer default 0 not null,
  hash text
);
alter table public.nest_photos add constraint nest_photos_storage_path_key UNIQUE (storage_path);
alter table public.nest_photos add constraint nest_photos_pkey PRIMARY KEY (id);
alter table public.nest_photos enable row level security;

create table public.nests (
  id uuid default gen_random_uuid() not null,
  owner_id uuid default auth.uid() not null,
  slug text default nieuwe_slug() not null,
  moeder_naam text not null,
  woonplaats text,
  geboortedatum date not null,
  verhuisleeftijd_weken integer default 13 not null,
  prijs numeric(8,2),
  whatsapp_nummer text,
  over_moeder text,
  aangemaakt_op timestamp with time zone default now() not null,
  vader_naam text,
  over_vader text,
  moeder_ras text,
  vader_ras text,
  stamboom boolean,
  ouders_getest boolean,
  ouders_test_info text,
  moeder_gewicht numeric(4,1),
  vader_gewicht numeric(4,1),
  moeder_foto text,
  vader_foto text,
  afgerond boolean default false not null,
  gezondheid_bij_verhuizing boolean default false not null,
  in_overzicht boolean default true not null,
  provincie text,
  verborgen boolean default false not null,
  geboortedatum_geschat boolean default false not null,
  soort text default 'eigen'::text not null,
  stamboom_organisatie text,
  cattery text,
  moeder_chip text,
  moeder_testen jsonb default '[]'::jsonb not null,
  vader_testen jsonb default '[]'::jsonb not null,
  ras_mail_op timestamp with time zone,
  vol_mail_op timestamp with time zone,
  controle_status text default 'wacht'::text not null,
  controle_reden text,
  gecontroleerd_op timestamp with time zone,
  ter_controle_op timestamp with time zone default now(),
  controle_gemeld_op timestamp with time zone,
  dierenarts boolean default false not null,
  enting1 boolean default false not null,
  enting2 boolean default false not null,
  ontwormd boolean default false not null,
  ontvlooid boolean default false not null,
  gechipt boolean default false not null,
  paspoort boolean default false not null,
  stamboom_papieren boolean default false not null,
  koopovereenkomst boolean default false not null,
  gesocialiseerd boolean default false not null,
  ouders_te_zien boolean default false not null,
  bezoek_mogelijk boolean default false not null,
  wachtlijst_herinnerd_op timestamp with time zone,
  onafgemaakt_herinnerd_op timestamp with time zone,
  weergaven integer default 0 not null,
  moeder_geen_testen boolean,
  vader_geen_testen boolean,
  gecastreerd boolean default false not null,
  bijzonderheden text,
  verkoper_naam text,
  verkoper_foto text,
  verkoper_tekst text,
  vermoedelijk_ras text,
  niet_voor_fok boolean,
  castratie_afspraak boolean default false not null,
  stamboom_bewijs text,
  stamboom_bewijs_reden text,
  zelf_gemaild_op timestamp with time zone,
  aanpassen_genegeerd_op timestamp with time zone,
  controle_gearchiveerd_op timestamp with time zone,
  prijs_overleg boolean default false not null,
  herplaatsing_verhaal text,
  moeder_foto_hash text,
  verwijderd_op timestamp with time zone,
  kittenfoto_negeren boolean default false not null,
  postcode text,
  huisnummer text,
  lat double precision,
  lng double precision,
  prijs_negeren boolean default false not null,
  geboorte_mail_voor date,
  geboorte_laatste_mail_voor date,
  geboorte_bevestigd_op timestamp with time zone,
  richtprijs numeric(8,2),
  herplaatsing_reden text,
  uitgelicht_tot timestamp with time zone,
  nieuw_gemeld_op timestamp with time zone
);
alter table public.nests add constraint nests_slug_key UNIQUE (slug);
alter table public.nests add constraint nests_pkey PRIMARY KEY (id);
alter table public.nests add constraint nests_controle_status_check CHECK ((controle_status = ANY (ARRAY['wacht'::text, 'goedgekeurd'::text, 'aanpassen'::text])));
alter table public.nests add constraint nests_moeder_gewicht_check CHECK (((moeder_gewicht >= 0.5) AND (moeder_gewicht <= (20)::numeric)));
alter table public.nests add constraint nests_moeder_naam_check CHECK (((char_length(moeder_naam) >= 1) AND (char_length(moeder_naam) <= 90)));
alter table public.nests add constraint nests_moeder_ras_check CHECK ((char_length(moeder_ras) <= 60));
alter table public.nests add constraint nests_ouders_test_info_check CHECK ((char_length(ouders_test_info) <= 120));
alter table public.nests add constraint nests_over_moeder_check CHECK ((char_length(over_moeder) <= 2000));
alter table public.nests add constraint nests_over_vader_check CHECK ((char_length(over_vader) <= 1000));
alter table public.nests add constraint nests_prijs_check CHECK ((prijs >= (0)::numeric));
alter table public.nests add constraint nests_richtprijs_check CHECK (richtprijs IS NULL OR richtprijs >= (0)::numeric);
alter table public.nests add constraint nests_herplaatsing_reden_check CHECK (herplaatsing_reden IS NULL OR herplaatsing_reden = ANY (ARRAY['allergie'::text, 'verhuizing'::text, 'gezin'::text, 'gezondheid'::text, 'overleden'::text, 'tijd'::text, 'andere_dieren'::text, 'gedrag'::text, 'opgevangen'::text, 'anders'::text]));
alter table public.nests add constraint nests_provincie_check CHECK (((provincie IS NULL) OR (provincie = ANY (ARRAY['Drenthe'::text, 'Flevoland'::text, 'Friesland'::text, 'Gelderland'::text, 'Groningen'::text, 'Limburg'::text, 'Noord-Brabant'::text, 'Noord-Holland'::text, 'Overijssel'::text, 'Utrecht'::text, 'Zeeland'::text, 'Zuid-Holland'::text, 'België'::text, 'Spanje'::text, 'Overig buitenland'::text]))));
alter table public.nests add constraint nests_slug_check CHECK ((slug ~ '^[a-z0-9-]{4,40}$'::text));
alter table public.nests add constraint nests_soort_check CHECK ((soort = ANY (ARRAY['eigen'::text, 'vondeling'::text, 'herplaatsing'::text])));
alter table public.nests add constraint nests_vader_gewicht_check CHECK (((vader_gewicht >= 0.5) AND (vader_gewicht <= (20)::numeric)));
alter table public.nests add constraint nests_vader_naam_check CHECK ((char_length(vader_naam) <= 60));
alter table public.nests add constraint nests_vader_ras_check CHECK ((char_length(vader_ras) <= 60));
alter table public.nests add constraint nests_verhuisleeftijd_weken_check CHECK (((verhuisleeftijd_weken >= 12) AND (verhuisleeftijd_weken <= 26)));
alter table public.nests add constraint nests_whatsapp_nummer_check CHECK ((whatsapp_nummer ~ '^[1-9][0-9]{7,14}$'::text));
alter table public.nests add constraint nests_woonplaats_check CHECK ((char_length(woonplaats) <= 80));
alter table public.nests enable row level security;

create table public.nieuwsbrief (
  id uuid default gen_random_uuid() not null,
  email text not null,
  naam text,
  bron text not null,
  toestemming_tekst text not null,
  aangevraagd_op timestamp with time zone default now() not null,
  bevestigd_op timestamp with time zone,
  afgemeld_op timestamp with time zone,
  in_brevo_op timestamp with time zone,
  token uuid default gen_random_uuid() not null
);
alter table public.nieuwsbrief add constraint nieuwsbrief_token_key UNIQUE (token);
alter table public.nieuwsbrief add constraint nieuwsbrief_pkey PRIMARY KEY (id);
alter table public.nieuwsbrief add constraint nieuwsbrief_bron_check CHECK ((bron = ANY (ARRAY['nestlijst'::text, 'raslijst'::text])));
alter table public.nieuwsbrief add constraint nieuwsbrief_email_check CHECK (((char_length(email) >= 5) AND (char_length(email) <= 200)));
alter table public.nieuwsbrief add constraint nieuwsbrief_naam_check CHECK ((char_length(naam) <= 80));
alter table public.nieuwsbrief enable row level security;

create table public.profielen (
  owner_id uuid default auth.uid() not null,
  slug text not null,
  naam text not null,
  intro text,
  zichtbaar boolean default true not null,
  aangemaakt_op timestamp with time zone default now() not null,
  website text,
  facebook text,
  instagram text,
  sinds_jaar integer,
  rassen text,
  vereniging text,
  foto text,
  is_opvang boolean default false not null,
  over_jou_ingevuld boolean default false not null
);
alter table public.profielen add constraint profielen_slug_key UNIQUE (slug);
alter table public.profielen add constraint profielen_pkey PRIMARY KEY (owner_id);
alter table public.profielen add constraint profielen_facebook_check CHECK (((facebook IS NULL) OR ((facebook ~* '^https://(www\.|m\.|web\.)?(facebook|fb)\.com/[^\s]+$'::text) AND (char_length(facebook) <= 200))));
alter table public.profielen add constraint profielen_instagram_check CHECK (((instagram IS NULL) OR ((instagram ~* '^https://(www\.)?instagram\.com/[^\s]+$'::text) AND (char_length(instagram) <= 200))));
alter table public.profielen add constraint profielen_intro_check CHECK (((intro IS NULL) OR (char_length(intro) <= 500)));
alter table public.profielen add constraint profielen_naam_check CHECK (((char_length(naam) >= 1) AND (char_length(naam) <= 80)));
alter table public.profielen add constraint profielen_slug_check CHECK ((slug ~ '^[a-z0-9][a-z0-9-]{2,39}$'::text));
alter table public.profielen add constraint profielen_website_check CHECK (((website IS NULL) OR ((website ~* '^https?://[^\s]+\.[^\s]+$'::text) AND (char_length(website) <= 200))));
alter table public.profielen enable row level security;

create table public.ruime_accounts (
  owner_id uuid not null,
  reden text,
  sinds timestamp with time zone default now() not null
);
alter table public.ruime_accounts add constraint ruime_accounts_pkey PRIMARY KEY (owner_id);
alter table public.ruime_accounts enable row level security;

create table public.wachtlijst (
  id uuid default gen_random_uuid() not null,
  nest_id uuid not null,
  naam text not null,
  email text,
  woonplaats text not null,
  voorkeur_geslacht text default 'geen'::text not null,
  voorkeur_vacht text,
  motivatie text,
  aangemeld_op timestamp with time zone default now() not null,
  status text default 'wachtend'::text not null,
  kitten_id uuid,
  aanbod_verloopt_op timestamp with time zone,
  geweigerd_aantal integer default 0 not null,
  token uuid default gen_random_uuid() not null,
  via_ras_id uuid,
  geboren_mail_op timestamp with time zone,
  gesloten_op timestamp with time zone,
  aangemaakt_op timestamp with time zone default now() not null,
  telefoon text,
  notitie text,
  handmatig boolean default false not null
);
alter table public.wachtlijst add constraint wachtlijst_token_key UNIQUE (token);
alter table public.wachtlijst add constraint wachtlijst_pkey PRIMARY KEY (id);
alter table public.wachtlijst add constraint wachtlijst_email_check CHECK (((char_length(email) >= 5) AND (char_length(email) <= 200)));
alter table public.wachtlijst add constraint wachtlijst_motivatie_check CHECK ((char_length(motivatie) <= 1000));
alter table public.wachtlijst add constraint wachtlijst_naam_check CHECK (((char_length(naam) >= 1) AND (char_length(naam) <= 80)));
alter table public.wachtlijst add constraint wachtlijst_notitie_check CHECK ((char_length(notitie) <= 500));
alter table public.wachtlijst add constraint wachtlijst_status_check CHECK ((status = ANY (ARRAY['wachtend'::text, 'aangeboden'::text, 'geaccepteerd'::text, 'afgemeld'::text, 'gesloten'::text])));
alter table public.wachtlijst add constraint wachtlijst_telefoon_check CHECK ((char_length(telefoon) <= 30));
alter table public.wachtlijst add constraint wachtlijst_voorkeur_geslacht_check CHECK ((voorkeur_geslacht = ANY (ARRAY['kater'::text, 'poes'::text, 'geen'::text])));
alter table public.wachtlijst add constraint wachtlijst_voorkeur_vacht_check CHECK ((char_length(voorkeur_vacht) <= 80));
alter table public.wachtlijst add constraint wachtlijst_woonplaats_check CHECK (((char_length(woonplaats) >= 1) AND (char_length(woonplaats) <= 80)));
alter table public.wachtlijst enable row level security;

create table public.wachtlijst_ras (
  id uuid default gen_random_uuid() not null,
  naam text not null,
  email text not null,
  woonplaats text not null,
  voorkeur_geslacht text default 'geen'::text not null,
  voorkeur_vacht text,
  motivatie text,
  token uuid default gen_random_uuid() not null,
  bevestigd_op timestamp with time zone,
  geldig_tot timestamp with time zone default (now() + '1 year'::interval) not null,
  herinnerd_op timestamp with time zone,
  aangemaakt_op timestamp with time zone default now() not null,
  rassen text[] not null,
  zonder_stamboom boolean default false not null
);
alter table public.wachtlijst_ras add constraint wachtlijst_ras_token_key UNIQUE (token);
alter table public.wachtlijst_ras add constraint wachtlijst_ras_pkey PRIMARY KEY (id);
alter table public.wachtlijst_ras add constraint wachtlijst_ras_email_check CHECK (((char_length(email) >= 5) AND (char_length(email) <= 200)));
alter table public.wachtlijst_ras add constraint wachtlijst_ras_motivatie_check CHECK ((char_length(motivatie) <= 1000));
alter table public.wachtlijst_ras add constraint wachtlijst_ras_naam_check CHECK (((char_length(naam) >= 1) AND (char_length(naam) <= 80)));
alter table public.wachtlijst_ras add constraint wachtlijst_ras_rassen_check CHECK (((array_length(rassen, 1) >= 1) AND (array_length(rassen, 1) <= 15)));
alter table public.wachtlijst_ras add constraint wachtlijst_ras_voorkeur_geslacht_check CHECK ((voorkeur_geslacht = ANY (ARRAY['kater'::text, 'poes'::text, 'geen'::text])));
alter table public.wachtlijst_ras add constraint wachtlijst_ras_voorkeur_vacht_check CHECK ((char_length(voorkeur_vacht) <= 80));
alter table public.wachtlijst_ras add constraint wachtlijst_ras_woonplaats_check CHECK (((char_length(woonplaats) >= 1) AND (char_length(woonplaats) <= 80)));
alter table public.wachtlijst_ras enable row level security;


-- ─── Indexen ─────────────────────────────────────────────────────────────────────────

CREATE INDEX contact_kliks_nest_idx ON public.contact_kliks USING btree (nest_id);

CREATE INDEX kitten_photos_hash_idx ON public.kitten_photos USING btree (hash) WHERE (hash IS NOT NULL);

CREATE INDEX kitten_photos_kitten_idx ON public.kitten_photos USING btree (kitten_id, volgorde);

CREATE INDEX kittens_nest_idx ON public.kittens USING btree (nest_id, volgorde);

CREATE INDEX kittens_samen_groep_idx ON public.kittens USING btree (samen_groep) WHERE (samen_groep IS NOT NULL);

CREATE INDEX nest_photos_hash_idx ON public.nest_photos USING btree (hash) WHERE (hash IS NOT NULL);

CREATE INDEX nest_photos_nest_idx ON public.nest_photos USING btree (nest_id, volgorde);

CREATE INDEX nests_moeder_foto_hash_idx ON public.nests USING btree (moeder_foto_hash) WHERE (moeder_foto_hash IS NOT NULL);

CREATE INDEX nests_owner_idx ON public.nests USING btree (owner_id, aangemaakt_op DESC);

CREATE UNIQUE INDEX nieuwsbrief_uniek_email ON public.nieuwsbrief USING btree (lower(email));

CREATE UNIQUE INDEX wachtlijst_een_aanbod_per_kitten ON public.wachtlijst USING btree (kitten_id) WHERE (status = 'aangeboden'::text);

CREATE INDEX wachtlijst_nest ON public.wachtlijst USING btree (nest_id, status, aangemeld_op);

CREATE UNIQUE INDEX wachtlijst_ras_email_uniek ON public.wachtlijst_ras USING btree (lower(email));

CREATE UNIQUE INDEX wachtlijst_uniek_email ON public.wachtlijst USING btree (nest_id, lower(email)) WHERE (status = ANY (ARRAY['wachtend'::text, 'aangeboden'::text, 'geaccepteerd'::text]));


-- ─── Foreign keys ────────────────────────────────────────────────────────────────────

alter table public.contact_kliks add constraint contact_kliks_kitten_id_fkey FOREIGN KEY (kitten_id) REFERENCES kittens(id) ON DELETE SET NULL;

alter table public.contact_kliks add constraint contact_kliks_nest_id_fkey FOREIGN KEY (nest_id) REFERENCES nests(id) ON DELETE CASCADE;

alter table public.kitten_photos add constraint kitten_photos_kitten_id_fkey FOREIGN KEY (kitten_id) REFERENCES kittens(id) ON DELETE CASCADE;

alter table public.kittens add constraint kittens_nest_id_fkey FOREIGN KEY (nest_id) REFERENCES nests(id) ON DELETE CASCADE;

alter table public.meldingen add constraint meldingen_nest_id_fkey FOREIGN KEY (nest_id) REFERENCES nests(id) ON DELETE CASCADE;

alter table public.nest_photos add constraint nest_photos_nest_id_fkey FOREIGN KEY (nest_id) REFERENCES nests(id) ON DELETE CASCADE;

alter table public.nests add constraint nests_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.profielen add constraint profielen_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.ruime_accounts add constraint ruime_accounts_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.wachtlijst add constraint wachtlijst_kitten_id_fkey FOREIGN KEY (kitten_id) REFERENCES kittens(id) ON DELETE SET NULL;

alter table public.wachtlijst add constraint wachtlijst_nest_id_fkey FOREIGN KEY (nest_id) REFERENCES nests(id) ON DELETE CASCADE;


-- ─── Functies ────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.check_max_fotos()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if (select count(*) from public.kitten_photos where kitten_id = new.kitten_id) >= 5 then
    raise exception 'Maximaal 5 foto''s per kitten';
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.check_max_nestfotos()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if (select count(*) from public.nest_photos where nest_id = new.nest_id) >= 3 then
    raise exception 'Maximaal 3 nestfoto''s';
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.is_nest_owner(p_nest uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.nests
    where id = p_nest and owner_id = (select auth.uid())
  );
$function$
;

CREATE OR REPLACE FUNCTION public.meld_nestje(p_slug text, p_reden text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_nest uuid;
begin
  select id into v_nest from public.nests where slug = p_slug;
  if v_nest is null or char_length(coalesce(trim(p_reden), '')) < 3 then
    return false;
  end if;
  insert into public.meldingen (nest_id, reden) values (v_nest, left(trim(p_reden), 500));
  return true;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_controle()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  verkoper boolean := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') in ('authenticated', 'anon');
begin
  if not verkoper then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.controle_status := 'wacht';
    new.controle_reden := null;
    new.gecontroleerd_op := null;
    new.ter_controle_op := now();
    new.controle_gemeld_op := null;
    return new;
  end if;

  new.controle_gemeld_op := old.controle_gemeld_op;

  if old.controle_status = 'aanpassen' and new.controle_status = 'wacht' then
    new.controle_reden := old.controle_reden;
    new.gecontroleerd_op := old.gecontroleerd_op;
    new.ter_controle_op := now();
    return new;
  end if;

  new.controle_status := old.controle_status;
  new.controle_reden := old.controle_reden;
  new.gecontroleerd_op := old.gecontroleerd_op;
  new.ter_controle_op := old.ter_controle_op;

  if (new.moeder_ras, new.vader_ras, new.stamboom, new.moeder_foto, new.soort,
      new.stamboom_organisatie, new.cattery, new.vader_naam)
     is distinct from
     (old.moeder_ras, old.vader_ras, old.stamboom, old.moeder_foto, old.soort,
      old.stamboom_organisatie, old.cattery, old.vader_naam)
  then
    new.controle_status := 'wacht';
    new.ter_controle_op := now();
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_uitgelicht_beschermd()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  -- Alleen Nestje (service role) zet uitgelicht_tot; een verkoper kan het niet zelf aanpassen.
  if coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') in ('authenticated', 'anon') then
    new.uitgelicht_tot := case when tg_op = 'INSERT' then null else old.uitgelicht_tot end;
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_controleer_aantal()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_lopend int;
  v_jaar   int;
begin
  if new.soort = 'herplaatsing' then
    return new;
  end if;
  if exists (select 1 from public.ruime_accounts r where r.owner_id = new.owner_id) then
    return new;
  end if;

  select count(*) into v_lopend from public.nests n
   where n.owner_id = new.owner_id and not n.afgerond and n.soort <> 'herplaatsing';
  if v_lopend >= 2 then
    raise exception 'NESTJE: Je hebt al 2 lopende nestjes. Rond er eerst één af voordat je een nieuw nestje maakt.'
      using errcode = 'P0001';
  end if;

  select count(*) into v_jaar from public.nests n
   where n.owner_id = new.owner_id and n.aangemaakt_op > now() - interval '12 months' and n.soort <> 'herplaatsing';
  if v_jaar >= 4 then
    raise exception 'NESTJE: Je hebt de afgelopen 12 maanden al 4 nestjes gemaakt. Dat is het maximum op Nestje.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_controleer_poes()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_12 int;
  v_24 int;
begin
  if new.soort in ('vondeling', 'herplaatsing') then
    return new;
  end if;
  if exists (select 1 from public.ruime_accounts r where r.owner_id = new.owner_id) then
    return new;
  end if;

  select
    count(*) filter (where abs(n.geboortedatum - new.geboortedatum) < 365),
    count(*) filter (where abs(n.geboortedatum - new.geboortedatum) < 730)
    into v_12, v_24
  from public.nests n
  where n.owner_id = new.owner_id
    and n.id <> new.id
    and n.soort not in ('vondeling', 'herplaatsing')
    and (
      (new.moeder_chip is not null and n.moeder_chip is not null
         and replace(n.moeder_chip, ' ', '') = replace(new.moeder_chip, ' ', ''))
      or lower(trim(n.moeder_naam)) = lower(trim(new.moeder_naam))
    );

  if v_12 >= 2 then
    raise exception 'NESTJE: Deze poes heeft binnen 12 maanden al 2 nestjes. Volgens de huisregels kan er geen derde bij.'
      using errcode = 'P0001';
  end if;
  if v_24 >= 3 then
    raise exception 'NESTJE: Deze poes heeft binnen 24 maanden al 3 nestjes. Volgens de huisregels kan er geen vierde bij.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_controleer_ras()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if lower(coalesce(new.moeder_ras, '') || ' ' || coalesce(new.vader_ras, ''))
       ~ '(sphynx|naakt|fold|levkoy|bambino|donskoy|peterbald|\mdwelf\M|\melf\M)' then
    raise exception 'NESTJE: Met dit ras mag in Nederland niet worden gefokt. Naaktkatten en katten met vouworen kunnen daarom niet op Nestje.';
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_herplaatsing_leeftijd()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  verkoper boolean := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') in ('authenticated', 'anon');
  gewijzigd boolean := tg_op = 'INSERT' or new.geboortedatum is distinct from old.geboortedatum;
begin
  -- Sinds 10 dec 2026 mogen volwassen katten ook. De grens van 25 jaar vangt alleen een verkeerd ingetikt jaartal af.
  if verkoper and gewijzigd and new.soort = 'herplaatsing' and new.geboortedatum < (current_date - interval '25 years')::date then
    raise exception 'NESTJE: Klopt de geboortedatum? Dat is meer dan 25 jaar geleden.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_kittens_compleet(p_nest uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from kittens k where k.nest_id = n.id)
     and (n.kittenfoto_negeren
          or exists (select 1 from kitten_photos kp join kittens k on k.id = kp.kitten_id where k.nest_id = n.id))
     and not exists (
           select 1 from kittens k
           where k.nest_id = n.id
             and (
                  (k.prijs is null and not k.prijs_overleg and n.prijs is null and not n.prijs_overleg
                   and k.status in ('vrij', 'optie') and not n.prijs_negeren)
               -- Vacht verplicht voor nestjes van na 6 dec; een eigen naam niet meer (15 dec 2026).
               or (n.aangemaakt_op >= '2026-12-06 15:40:00+00'::timestamptz
                   and nullif(trim(k.vacht), '') is null)
               or (k.geslacht is null and n.soort <> 'herplaatsing')
             ))
  from nests n
  where n.id = p_nest
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_kittens_nog_niet_verplicht(geboortedatum date, aangemaakt_op timestamp with time zone)
 RETURNS boolean
 LANGUAGE sql
 STABLE
AS $function$
  select geboortedatum > current_date
      or ((aangemaakt_op at time zone 'Europe/Amsterdam')::date < geboortedatum
          and current_date <= geboortedatum + 14)
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_ras_netjes(p_ras text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  aliassen constant jsonb := '{
    "bkh": "Brits korthaar", "britse korthaar": "Brits korthaar", "british shorthair": "Brits korthaar", "brits kort haar": "Brits korthaar",
    "blh": "Brits langhaar", "britse langhaar": "Brits langhaar", "british longhair": "Brits langhaar", "brits lang haar": "Brits langhaar",
    "mc": "Maine Coon", "mco": "Maine Coon", "mainecoon": "Maine Coon", "main coon": "Maine Coon", "maine coone": "Maine Coon",
    "nbk": "Noorse boskat", "nfo": "Noorse boskat", "noorse bos kat": "Noorse boskat", "norwegian forest cat": "Noorse boskat",
    "ekh": "Europese korthaar", "eur": "Europese korthaar", "europees korthaar": "Europese korthaar",
    "pers": "Perzisch", "perzer": "Perzisch", "perser": "Perzisch", "perzische kat": "Perzisch",
    "sib": "Siberische kat", "siberian": "Siberische kat", "siberische boskat": "Siberische kat", "siberiër": "Siberische kat",
    "ragdol": "Ragdoll", "bengal": "Bengaal", "bengaalse": "Bengaal", "birmaan": "Heilige Birmaan", "sacred birman": "Heilige Birmaan",
    "huis kat": "Huiskat", "gewone huiskat": "Huiskat", "russisch blauwe": "Russisch blauw", "okh": "Oosterse korthaar"
  }'::jsonb;
  rassen constant text[] := array[
    'Huiskat', 'Kruising', 'Europese korthaar', 'Brits korthaar', 'Brits langhaar', 'Maine Coon', 'Ragdoll',
    'Noorse boskat', 'Siberische kat', 'Bengaal', 'Perzisch', 'Exotic', 'Siamees', 'Oosterse korthaar',
    'Abessijn', 'Somali', 'Heilige Birmaan', 'Russisch blauw', 'Devon rex', 'Burmees',
    'Savannah', 'Cornish rex', 'Selkirk rex', 'Ocicat', 'Turkse angora', 'Turkse van', 'Neva Masquerade',
    'Tonkinees', 'Balinees', 'Oosterse langhaar', 'Chartreux', 'Korat', 'Egyptische mau', 'Burmilla',
    'Ragamuffin', 'Amerikaanse korthaar', 'Singapura', 'LaPerm'
  ];
  deel   text;
  netjes text;
  delen  text[] := '{}';
begin
  if p_ras is null or btrim(p_ras) = '' then
    return null;
  end if;
  foreach deel in array regexp_split_to_array(p_ras, '\s+(x|×|en)\s+|\s*[×/+&]\s*', 'i') loop
    deel := regexp_replace(btrim(deel), '\s+', ' ', 'g');
    continue when deel = '';
    netjes := coalesce(
      aliassen ->> lower(deel),
      (select r from unnest(rassen) as r where lower(r) = lower(deel) limit 1),
      deel
    );
    if not exists (select 1 from unnest(delen) as d where lower(d) = lower(netjes)) then
      delen := delen || netjes;
    end if;
  end loop;
  if cardinality(delen) = 0 then
    return null;
  end if;
  return left(array_to_string(delen, ' × '), 60);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_ras_openbaar(ras text, stamboom boolean, compleet boolean)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case
    when ras is null or compleet or public.nestje_ras_vrij(ras) then ras
    when stamboom is true then null
    else 'Huiskat'
  end;
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_ras_regel()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  verkoper boolean := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') in ('authenticated', 'anon');
begin
  if verkoper and new.stamboom is not true
     and not (public.nestje_ras_vrij(new.moeder_ras) and public.nestje_ras_vrij(new.vader_ras)) then
    raise exception 'NESTJE: Een rasnaam mag alleen met stamboom. Kies “Huiskat”, “Kruising” of “Europese korthaar”, of zet Stamboom op Ja.';
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_ras_vrij(ras text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select not exists (
    select 1 from unnest(regexp_split_to_array(coalesce(ras, ''), '\s*×\s*')) d
    where nullif(trim(d), '') is not null
      and lower(trim(d)) not in ('huiskat', 'kruising', 'europese korthaar')
  );
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_rasnaam_netjes()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  new.moeder_ras := public.nestje_ras_netjes(new.moeder_ras);
  new.vader_ras  := public.nestje_ras_netjes(new.vader_ras);
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_stamboom_compleet(soort text, organisatie text, cattery text, vader_naam text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select soort = 'herplaatsing'
    or (nullif(trim(organisatie), '') is not null and nullif(trim(cattery), '') is not null and nullif(trim(vader_naam), '') is not null);
$function$
;

CREATE OR REPLACE FUNCTION public.nestje_vrijgegeven(p_nest uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select n.controle_status = 'goedgekeurd'
     or ((n.soort in ('vondeling', 'herplaatsing') or n.moeder_foto is not null)
         and nullif(trim(n.moeder_ras), '') is not null
         and (nestje_kittens_nog_niet_verplicht(n.geboortedatum, n.aangemaakt_op) or nestje_kittens_compleet(n.id)))
  from nests n
  where n.id = p_nest
$function$
;

CREATE OR REPLACE FUNCTION public.nieuwe_slug()
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  alfabet constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  s text;
begin
  loop
    s := '';
    for i in 1..6 loop
      s := s || substr(alfabet, 1 + floor(random() * length(alfabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.nests where slug = s);
  end loop;
  return s;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.tel_nest_weergave(p_nest_id uuid)
 RETURNS void
 LANGUAGE sql
AS $function$
  update public.nests set weergaven = weergaven + 1 where id = p_nest_id;
$function$
;

CREATE OR REPLACE FUNCTION public.whatsapp_gegevens(p_slug text, p_kitten uuid)
 RETURNS TABLE(nummer text, moeder_naam text, kitten_naam text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_nest uuid;
begin
  select n.id, n.whatsapp_nummer, n.moeder_naam, k.naam
    into v_nest, nummer, moeder_naam, kitten_naam
  from public.nests n
  join public.kittens k on k.nest_id = n.id
  where n.slug = p_slug
    and k.id = p_kitten
    and k.status in ('vrij', 'optie')
    and n.whatsapp_nummer is not null;

  if v_nest is null then
    return;
  end if;

  insert into public.contact_kliks (nest_id, kitten_id) values (v_nest, p_kitten);
  return next;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.whatsapp_interesse(p_slug text)
 RETURNS TABLE(nummer text, moeder_naam text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_nest uuid;
begin
  select n.id, n.whatsapp_nummer, n.moeder_naam
    into v_nest, nummer, moeder_naam
  from public.nests n
  where n.slug = p_slug
    and n.geboortedatum > current_date
    and not n.afgerond
    and n.whatsapp_nummer is not null;

  if v_nest is null then
    return;
  end if;

  insert into public.contact_kliks (nest_id, kitten_id) values (v_nest, null);
  return next;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.wijzig_kitten_hartjes(p_kitten_id uuid, p_delta integer)
 RETURNS integer
 LANGUAGE sql
AS $function$
  update public.kittens
  set hartjes = greatest(0, hartjes + p_delta)
  where id = p_kitten_id
  returning hartjes;
$function$
;


-- ─── Views (in volgorde van aanmaken) ────────────────────────────────────────────────

create or replace view public.openbare_kittens with (security_invoker = false) as
 SELECT k.id,
    k.nest_id,
    k.naam,
    k.geslacht,
    k.vacht,
    k.status,
    k.volgorde,
    k.omschrijving,
    k.gechipt,
    k.enting1,
    k.enting2,
    k.ontwormd,
    k.ontvlooid,
    k.dierenarts,
    k.hartjes,
    k.prijs,
    k.prijs_overleg,
    k.geboortedatum,
        CASE
            WHEN k.ras IS NOT NULL AND (
                 (n.stamboom IS TRUE AND nestje_stamboom_compleet(n.soort, n.stamboom_organisatie, n.cattery, n.vader_naam))
              OR (n.stamboom IS NOT TRUE AND NULLIF(TRIM(BOTH FROM n.vermoedelijk_ras), ''::text) IS NOT NULL))
            THEN k.ras
            ELSE NULL::text
        END AS ras,
    k.samen_groep,
    k.samen_soort,
    k.binnen_buiten,
    k.met_katten,
    k.met_honden,
    k.met_kinderen,
    k.gedrag,
    k.medisch,
    k.karakter,
    k.zindelijk,
    k.alleen_thuis,
    k.nieuwe_mensen,
    k.bang_dierenarts,
    k.medicijnen,
    k.speciaal_voer,
    k.thuis_nodig,
    k.past_niet
   FROM kittens k
     JOIN nests n ON n.id = k.nest_id;

create or replace view public.openbare_fotos with (security_invoker=false) as
 SELECT id,
    kitten_id,
    storage_path,
    volgorde
   FROM kitten_photos;

create or replace view public.openbare_nestfotos with (security_invoker=false) as
 SELECT id,
    nest_id,
    storage_path,
    volgorde
   FROM nest_photos;

create or replace view public.openbare_profiel_nesten with (security_invoker=false) as
 SELECT p.slug AS profiel_slug,
    p.naam AS profiel_naam,
    n.slug,
    n.moeder_naam,
    n.woonplaats,
    n.geboortedatum,
    n.verhuisleeftijd_weken,
    n.afgerond,
    n.aangemaakt_op,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE (k.nest_id = n.id)))::integer AS kittens,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE ((k.nest_id = n.id) AND (k.status = 'vrij'::text))))::integer AS vrij,
    COALESCE(( SELECT f.storage_path
           FROM nest_photos f
          WHERE (f.nest_id = n.id)
          ORDER BY f.volgorde
         LIMIT 1), ( SELECT kp.storage_path
           FROM (kitten_photos kp
             JOIN kittens k ON ((k.id = kp.kitten_id)))
          WHERE (k.nest_id = n.id)
          ORDER BY k.volgorde, kp.volgorde
         LIMIT 1)) AS foto
   FROM (profielen p
     JOIN nests n ON ((n.owner_id = p.owner_id)))
  WHERE (p.zichtbaar AND (n.verwijderd_op IS NULL) AND (n.controle_status = 'goedgekeurd'::text));

create or replace view public.openbare_profiel_extra with (security_invoker=false) as
 SELECT slug,
    sinds_jaar,
    rassen,
    vereniging,
    is_opvang
   FROM profielen p
  WHERE zichtbaar;

create or replace view public.openbare_profielen with (security_invoker=false) as
 SELECT slug,
    naam,
    foto,
    intro,
    website,
    facebook,
    instagram
   FROM profielen
  WHERE zichtbaar;

-- Catteryprofiel zonder nestje (10 dec 2026).
-- Een cattery die (nog) geen nestje heeft, kan alvast een catteryprofiel maken: catterynaam, vereniging,
-- woonplaats, provincie, rassen en een bewijs van inschrijving. Pas nadat Nestje het bewijs heeft bekeken
-- (controle_status = 'goedgekeurd') verschijnt de cattery op /catteries. Bij goedkeuring komt de cattery ook in
-- catteries_gecontroleerd (zelfde betekenis als een goedgekeurd bewijs bij een nestje), zodat hij ook dekkaters
-- kan plaatsen.
--   - Heeft de verkoper een goedgekeurd nestje met stamboom, dan gaan de gegevens van dat nestje voor (zoals nu)
--     en telt het catteryprofiel niet mee in openbare_catteries.
--   - De verkoper kan de status zelf nooit op "goedgekeurd" zetten (trigger).
--   - Het bewijs staat afgeschermd in de bucket stamboombewijs, in de map cattery/<owner_id>/.

create table if not exists public.cattery_profielen (
  owner_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  cattery text not null,
  stamboom_organisatie text,
  provincie text,
  woonplaats text,
  rassen text[] not null default '{}'::text[],
  bewijs text,
  controle_status text not null default 'wacht',
  controle_reden text,
  gecontroleerd_op timestamp with time zone,
  aangemaakt_op timestamp with time zone not null default now(),
  gewijzigd_op timestamp with time zone not null default now(),
  foto text
);

alter table public.cattery_profielen drop constraint if exists cattery_profielen_cattery_check;
alter table public.cattery_profielen add constraint cattery_profielen_cattery_check CHECK (char_length(cattery) between 1 and 80);
alter table public.cattery_profielen drop constraint if exists cattery_profielen_organisatie_check;
alter table public.cattery_profielen add constraint cattery_profielen_organisatie_check CHECK (stamboom_organisatie IS NULL OR char_length(stamboom_organisatie) <= 80);
alter table public.cattery_profielen drop constraint if exists cattery_profielen_provincie_check;
alter table public.cattery_profielen add constraint cattery_profielen_provincie_check CHECK (provincie IS NULL OR char_length(provincie) <= 40);
alter table public.cattery_profielen drop constraint if exists cattery_profielen_woonplaats_check;
alter table public.cattery_profielen add constraint cattery_profielen_woonplaats_check CHECK (woonplaats IS NULL OR char_length(woonplaats) <= 80);
alter table public.cattery_profielen drop constraint if exists cattery_profielen_rassen_check;
alter table public.cattery_profielen add constraint cattery_profielen_rassen_check CHECK (cardinality(rassen) <= 6);
alter table public.cattery_profielen drop constraint if exists cattery_profielen_status_check;
alter table public.cattery_profielen add constraint cattery_profielen_status_check CHECK (controle_status = ANY (ARRAY['wacht'::text, 'goedgekeurd'::text, 'aanpassen'::text]));

alter table public.cattery_profielen enable row level security;
drop policy if exists "eigenaar beheert catteryprofiel" on public.cattery_profielen;
create policy "eigenaar beheert catteryprofiel" on public.cattery_profielen
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Regels als een verkoper opslaat: zelf nooit "goedgekeurd". Verandert de catterynaam, de vereniging of het
-- bewijs, dan kijkt Nestje opnieuw (en staat de cattery zolang niet in de lijst).
create or replace function public.nestje_cattery_profiel()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  verkoper boolean := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') in ('authenticated', 'anon');
  map text;
begin
  new.gewijzigd_op := now();
  if not verkoper then
    return new;
  end if;

  new.cattery := trim(new.cattery);
  if tg_op = 'INSERT' then
    new.controle_status := 'wacht';
    new.controle_reden := null;
    new.gecontroleerd_op := null;
  else
    new.owner_id := old.owner_id;
    new.controle_status := old.controle_status;
    new.controle_reden := old.controle_reden;
    new.gecontroleerd_op := old.gecontroleerd_op;
    if (lower(new.cattery), new.stamboom_organisatie) is distinct from (lower(old.cattery), old.stamboom_organisatie)
       or (old.controle_status <> 'goedgekeurd' and new.bewijs is not null and new.bewijs is distinct from old.bewijs) then
      new.controle_status := 'wacht';
      new.controle_reden := null;
    end if;
  end if;

  -- Bewijs en foto alleen uit de eigen map.
  map := 'cattery/' || new.owner_id::text || '/';
  if new.bewijs is not null and left(new.bewijs, length(map)) <> map then new.bewijs := null; end if;
  if new.foto is not null and left(new.foto, length(map)) <> map then new.foto := null; end if;

  -- Al een goedgekeurd nestje met deze naam en vereniging? Dan meteen goed. Ligt er een bewijs, dan kijkt Nestje zelf.
  if new.controle_status = 'wacht'
     and new.bewijs is null
     and nullif(trim(new.woonplaats), '') is not null
     and nullif(trim(new.provincie), '') is not null
     and cardinality(new.rassen) > 0
     and exists (
       select 1 from public.nests n
       where n.owner_id = new.owner_id
         and n.soort = 'eigen'
         and n.stamboom is true
         and n.controle_status = 'goedgekeurd'
         and lower(trim(n.cattery)) = lower(new.cattery)
         and lower(trim(n.stamboom_organisatie)) = lower(trim(new.stamboom_organisatie))
     ) then
    new.controle_status := 'goedgekeurd';
    new.gecontroleerd_op := now();
  end if;
  return new;
end;
$$;

drop trigger if exists nestje_cattery_profiel on public.cattery_profielen;
create trigger nestje_cattery_profiel
  before insert or update on public.cattery_profielen
  for each row execute function public.nestje_cattery_profiel();

-- Opslag: bewijs van inschrijving (afgeschermd), map cattery/<owner_id>/.
drop policy if exists "eigenaar uploadt catterybewijs" on storage.objects;
create policy "eigenaar uploadt catterybewijs" on storage.objects for insert to authenticated
  with check (bucket_id = 'stamboombewijs' and (storage.foldername(name))[1] = 'cattery' and (storage.foldername(name))[2] = (select auth.uid())::text);
drop policy if exists "eigenaar leest catterybewijs" on storage.objects;
create policy "eigenaar leest catterybewijs" on storage.objects for select to authenticated
  using (bucket_id = 'stamboombewijs' and (storage.foldername(name))[1] = 'cattery' and (storage.foldername(name))[2] = (select auth.uid())::text);
drop policy if exists "eigenaar verwijdert catterybewijs" on storage.objects;
create policy "eigenaar verwijdert catterybewijs" on storage.objects for delete to authenticated
  using (bucket_id = 'stamboombewijs' and (storage.foldername(name))[1] = 'cattery' and (storage.foldername(name))[2] = (select auth.uid())::text);

-- Opslag: foto in de openbare fotobucket, map cattery/<owner_id>/.
drop policy if exists "eigenaar uploadt catteryfoto" on storage.objects;
create policy "eigenaar uploadt catteryfoto" on storage.objects for insert to authenticated
  with check (bucket_id = 'kitten-fotos' and (storage.foldername(name))[1] = 'cattery' and (storage.foldername(name))[2] = (select auth.uid())::text);
drop policy if exists "eigenaar verwijdert catteryfoto" on storage.objects;
create policy "eigenaar verwijdert catteryfoto" on storage.objects for delete to authenticated
  using (bucket_id = 'kitten-fotos' and (storage.foldername(name))[1] = 'cattery' and (storage.foldername(name))[2] = (select auth.uid())::text);
drop policy if exists "eigenaar leest catteryfoto" on storage.objects;
create policy "eigenaar leest catteryfoto" on storage.objects for select to authenticated
  using (bucket_id = 'kitten-fotos' and (storage.foldername(name))[1] = 'cattery' and (storage.foldername(name))[2] = (select auth.uid())::text);

create or replace view public.openbare_catteries with (security_invoker=false) as
 WITH compleet AS (
         SELECT n.id,
            n.slug AS nest_slug,
            n.owner_id,
            n.cattery,
            n.stamboom_organisatie,
            n.provincie,
            n.woonplaats,
            n.moeder_ras,
            n.vader_ras,
            n.moeder_foto,
            row_number() OVER (PARTITION BY n.owner_id ORDER BY (n.in_overzicht AND (NOT n.afgerond)) DESC, n.geboortedatum DESC) AS rn
           FROM (nests n
             LEFT JOIN profielen p_1 ON ((p_1.owner_id = n.owner_id)))
          WHERE ((n.stamboom IS TRUE) AND (NULLIF(TRIM(BOTH FROM n.stamboom_organisatie), ''::text) IS NOT NULL) AND (NULLIF(TRIM(BOTH FROM n.cattery), ''::text) IS NOT NULL) AND (NULLIF(TRIM(BOTH FROM n.vader_naam), ''::text) IS NOT NULL) AND (n.controle_status = 'goedgekeurd'::text) AND (NOT n.verborgen) AND (COALESCE(p_1.zichtbaar, false) OR (n.in_overzicht AND (NOT n.afgerond))))
        )
 SELECT
        CASE
            WHEN COALESCE(p.zichtbaar, false) THEN p.slug
            ELSE NULL::text
        END AS slug,
        CASE
            WHEN COALESCE(p.zichtbaar, false) THEN ('/van/'::text || p.slug)
            ELSE ('/n/'::text || c.nest_slug)
        END AS link,
    COALESCE(p.zichtbaar, false) AS profiel,
        CASE
            WHEN p.zichtbaar THEN p.naam
            ELSE NULL::text
        END AS naam,
        CASE
            WHEN p.zichtbaar THEN p.intro
            ELSE NULL::text
        END AS intro,
        CASE
            WHEN p.zichtbaar THEN p.sinds_jaar
            ELSE NULL::integer
        END AS sinds_jaar,
        CASE
            WHEN p.zichtbaar THEN p.rassen
            ELSE NULL::text
        END AS rassen_tekst,
        CASE
            WHEN p.zichtbaar THEN p.vereniging
            ELSE NULL::text
        END AS vereniging,
    c.cattery,
    c.stamboom_organisatie AS organisatie,
    c.provincie,
    c.woonplaats,
    ( SELECT array_agg(DISTINCT q.r) AS array_agg
           FROM ( SELECT x.moeder_ras AS r
                   FROM compleet x
                  WHERE (x.owner_id = c.owner_id)
                UNION
                 SELECT x.vader_ras
                   FROM compleet x
                  WHERE (x.owner_id = c.owner_id)) q
          WHERE (q.r IS NOT NULL)) AS rassen,
    COALESCE(( SELECT f.storage_path
           FROM nest_photos f
          WHERE (f.nest_id = c.id)
          ORDER BY f.volgorde
         LIMIT 1), c.moeder_foto) AS foto,
    (( SELECT count(*) AS count
           FROM nests y
          WHERE ((y.owner_id = c.owner_id) AND (NOT y.afgerond) AND y.in_overzicht AND (y.controle_status = 'goedgekeurd'::text))))::integer AS lopend,
    ( SELECT min(z.aangemaakt_op) AS min
           FROM nests z
          WHERE (z.owner_id = c.owner_id)) AS lid_sinds,
    (EXISTS ( SELECT 1
           FROM catteries_gecontroleerd g
          WHERE ((g.owner_id = c.owner_id) AND (lower(TRIM(BOTH FROM g.cattery)) = lower(TRIM(BOTH FROM c.cattery)))))) AS gecontroleerd
   FROM (compleet c
     LEFT JOIN profielen p ON ((p.owner_id = c.owner_id)))
  WHERE (c.rn = 1)
UNION ALL
 SELECT p.slug,
    ('/van/'::text || p.slug) AS link,
    true AS profiel,
    p.naam,
    p.intro,
    p.sinds_jaar,
    p.rassen AS rassen_tekst,
    p.vereniging,
    cp.cattery,
    cp.stamboom_organisatie AS organisatie,
    cp.provincie,
    cp.woonplaats,
    cp.rassen,
    COALESCE(cp.foto, p.foto) AS foto,
    0 AS lopend,
    cp.aangemaakt_op AS lid_sinds,
    (EXISTS ( SELECT 1
           FROM catteries_gecontroleerd g
          WHERE (g.owner_id = cp.owner_id))) AS gecontroleerd
   FROM (cattery_profielen cp
     JOIN profielen p ON (((p.owner_id = cp.owner_id) AND p.zichtbaar)))
  WHERE ((cp.controle_status = 'goedgekeurd'::text) AND (NOT (EXISTS ( SELECT 1
           FROM nests n
          WHERE ((n.owner_id = cp.owner_id) AND (n.stamboom IS TRUE) AND (NULLIF(TRIM(BOTH FROM n.stamboom_organisatie), ''::text) IS NOT NULL) AND (NULLIF(TRIM(BOTH FROM n.cattery), ''::text) IS NOT NULL) AND (NULLIF(TRIM(BOTH FROM n.vader_naam), ''::text) IS NOT NULL) AND (n.controle_status = 'goedgekeurd'::text) AND (NOT n.verborgen))))));

create or replace view public.openbare_overzicht_alles with (security_invoker = false) as
 SELECT slug,
    moeder_naam,
    woonplaats,
    provincie,
    nestje_ras_openbaar(moeder_ras, stamboom, stamboom IS TRUE AND nestje_stamboom_compleet(soort, stamboom_organisatie, cattery, vader_naam)) AS moeder_ras,
    nestje_ras_openbaar(vader_ras, stamboom, stamboom IS TRUE AND nestje_stamboom_compleet(soort, stamboom_organisatie, cattery, vader_naam)) AS vader_ras,
    vermoedelijk_ras,
        CASE
            WHEN stamboom IS TRUE AND NOT nestje_stamboom_compleet(soort, stamboom_organisatie, cattery, vader_naam) THEN NULL::boolean
            ELSE stamboom
        END AS stamboom,
    geboortedatum,
    verhuisleeftijd_weken,
    ( SELECT min(COALESCE(k.prijs, n.prijs)) AS min
           FROM kittens k
          WHERE k.nest_id = n.id) AS prijs_van,
    ( SELECT max(COALESCE(k.prijs, n.prijs)) AS max
           FROM kittens k
          WHERE k.nest_id = n.id) AS prijs_tot,
    prijs_overleg OR (NOT (EXISTS ( SELECT 1
           FROM kittens k
          WHERE k.nest_id = n.id AND COALESCE(k.prijs, n.prijs) IS NOT NULL)) AND (EXISTS ( SELECT 1
           FROM kittens k
          WHERE k.nest_id = n.id AND k.prijs_overleg))) AS prijs_overleg,
    aangemaakt_op,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id))::integer AS kittens,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.status = 'vrij'::text))::integer AS vrij,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.status = 'optie'::text))::integer AS optie,
    COALESCE(( SELECT f.storage_path
           FROM nest_photos f
          WHERE f.nest_id = n.id
          ORDER BY f.volgorde
         LIMIT 1), ( SELECT kp.storage_path
           FROM kitten_photos kp
             JOIN kittens k ON k.id = kp.kitten_id
          WHERE k.nest_id = n.id
          ORDER BY k.volgorde, kp.volgorde
         LIMIT 1), moeder_foto) AS foto,
    soort,
        CASE
            WHEN soort = 'vondeling'::text THEN NULL::text
            WHEN stamboom IS TRUE AND NULLIF(TRIM(BOTH FROM stamboom_organisatie), ''::text) IS NOT NULL AND NULLIF(TRIM(BOTH FROM cattery), ''::text) IS NOT NULL AND NULLIF(TRIM(BOTH FROM vader_naam), ''::text) IS NOT NULL THEN 'fokker'::text
            ELSE 'particulier'::text
        END AS verkoper,
    verkoper_naam,
    ( SELECT p.is_opvang
           FROM profielen p
          WHERE p.owner_id = n.owner_id AND p.zichtbaar) AS is_opvang,
    ( SELECT min(x.aangemaakt_op) AS min
           FROM nests x
          WHERE x.owner_id = n.owner_id AND x.verwijderd_op IS NULL) AS lid_sinds,
    ARRAY( SELECT x.pad
           FROM ( SELECT f.storage_path AS pad,
                    0 AS groep,
                    f.volgorde AS o1,
                    0 AS o2
                   FROM nest_photos f
                  WHERE f.nest_id = n.id
                UNION ALL
                 SELECT kf.pad,
                    kf.groep,
                    kf.o1,
                    kf.o2
                   FROM ( SELECT DISTINCT ON (k.id) kp.storage_path AS pad,
                            1 AS groep,
                            k.volgorde AS o1,
                            kp.volgorde AS o2
                           FROM kitten_photos kp
                             JOIN kittens k ON k.id = kp.kitten_id
                          WHERE k.nest_id = n.id
                          ORDER BY k.id, kp.volgorde) kf) x
          ORDER BY x.groep, x.o1, x.o2
         LIMIT 6) AS fotos,
    (EXISTS ( SELECT 1
           FROM catteries_gecontroleerd g
          WHERE g.owner_id = n.owner_id AND lower(TRIM(BOTH FROM g.cattery)) = lower(TRIM(BOTH FROM n.cattery)))) AS cattery_gecontroleerd,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.status = 'vrij'::text AND k.geslacht = 'kater'::text))::integer AS vrij_katers,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.status = 'vrij'::text AND k.geslacht = 'poes'::text))::integer AS vrij_poezen,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.geslacht = 'kater'::text))::integer AS katers,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.geslacht = 'poes'::text))::integer AS poezen,
    NOT (nestje_kittens_nog_niet_verplicht(geboortedatum, aangemaakt_op) OR (EXISTS ( SELECT 1
           FROM kittens k
          WHERE k.nest_id = n.id AND (k.status = ANY (ARRAY['vrij'::text, 'optie'::text]))))) AS verhuisd,
    NOT (EXISTS ( SELECT 1
           FROM kittens k
          WHERE k.nest_id = n.id AND k.status <> 'verhuisd'::text)) AS alle_verhuisd,
    ARRAY( SELECT DISTINCT ok.ras
           FROM openbare_kittens ok
          WHERE ok.nest_id = n.id AND ok.ras IS NOT NULL
          ORDER BY ok.ras) AS kitten_rassen,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.status = 'vrij'::text AND k.samen_soort = 'alleen'::text
            AND (EXISTS ( SELECT 1
                   FROM kittens m
                  WHERE m.nest_id = n.id AND m.samen_groep = k.samen_groep AND m.id <> k.id))))::integer AS samen_vrij,
    ARRAY( SELECT k.vacht
           FROM kittens k
          WHERE k.nest_id = n.id AND NULLIF(TRIM(BOTH FROM k.vacht), ''::text) IS NOT NULL
          ORDER BY k.volgorde) AS kitten_vachten,
    COALESCE(uitgelicht_tot > now(), false) AS uitgelicht
   FROM nests n
  WHERE in_overzicht AND verwijderd_op IS NULL AND controle_status = 'goedgekeurd'::text AND NOT verborgen AND NOT afgerond
    AND nestje_vrijgegeven(id)
    AND (nestje_kittens_nog_niet_verplicht(geboortedatum, aangemaakt_op)
      OR (EXISTS ( SELECT 1
           FROM kittens k
          WHERE k.nest_id = n.id AND (k.status = ANY (ARRAY['vrij'::text, 'optie'::text]))))
      OR (geboortedatum >= CURRENT_DATE - 183 AND (EXISTS ( SELECT 1
           FROM kittens k
          WHERE k.nest_id = n.id))));


create or replace view public.openbare_overzicht with (security_invoker = false) as
 SELECT slug, moeder_naam, woonplaats, provincie, moeder_ras, vader_ras, vermoedelijk_ras, stamboom,
    geboortedatum, verhuisleeftijd_weken, prijs_van, prijs_tot, prijs_overleg, aangemaakt_op,
    kittens, vrij, optie, foto, soort, verkoper, verkoper_naam, is_opvang, lid_sinds, fotos,
    cattery_gecontroleerd, vrij_katers, vrij_poezen, katers, poezen, kitten_rassen, samen_vrij, kitten_vachten,
    uitgelicht
   FROM openbare_overzicht_alles
  WHERE NOT verhuisd;

create or replace view public.openbare_nesten with (security_invoker=false) as
 SELECT id,
    slug,
    moeder_naam,
    woonplaats,
    geboortedatum,
    verhuisleeftijd_weken,
    prijs,
    prijs_overleg,
    herplaatsing_verhaal,
    over_moeder,
    (whatsapp_nummer IS NOT NULL) AS heeft_whatsapp,
    vader_naam,
    over_vader,
    nestje_ras_openbaar(moeder_ras, stamboom, ((stamboom IS TRUE) AND nestje_stamboom_compleet(soort, stamboom_organisatie, cattery, vader_naam))) AS moeder_ras,
    nestje_ras_openbaar(vader_ras, stamboom, ((stamboom IS TRUE) AND nestje_stamboom_compleet(soort, stamboom_organisatie, cattery, vader_naam))) AS vader_ras,
    vermoedelijk_ras,
        CASE
            WHEN ((stamboom IS TRUE) AND (NOT nestje_stamboom_compleet(soort, stamboom_organisatie, cattery, vader_naam))) THEN NULL::boolean
            ELSE stamboom
        END AS stamboom,
    ouders_getest,
    ouders_test_info,
    moeder_gewicht,
    vader_gewicht,
    moeder_foto,
    vader_foto,
    afgerond,
    gezondheid_bij_verhuizing,
    geboortedatum_geschat,
    soort,
    stamboom_organisatie,
    cattery,
    moeder_testen,
    vader_testen,
    ( SELECT min(x.aangemaakt_op) AS min
           FROM nests x
          WHERE ((x.owner_id = n.owner_id) AND (x.verwijderd_op IS NULL))) AS lid_sinds,
    dierenarts,
    enting1,
    enting2,
    ontwormd,
    ontvlooid,
    gechipt,
    paspoort,
    stamboom_papieren,
    koopovereenkomst,
    gesocialiseerd,
    ouders_te_zien,
    bezoek_mogelijk,
    gecastreerd,
    (EXISTS ( SELECT 1
           FROM catteries_gecontroleerd g
          WHERE ((g.owner_id = n.owner_id) AND (lower(TRIM(BOTH FROM g.cattery)) = lower(TRIM(BOTH FROM n.cattery)))))) AS cattery_gecontroleerd,
    bijzonderheden,
    verkoper_naam,
    niet_voor_fok,
    nestje_vrijgegeven(id) AS vrijgegeven,
    verkoper_tekst,
    herplaatsing_reden,
    castratie_afspraak
   FROM nests n
  WHERE (verwijderd_op IS NULL);


-- ─── Triggers ────────────────────────────────────────────────────────────────────────

CREATE TRIGGER kitten_photos_max BEFORE INSERT ON public.kitten_photos FOR EACH ROW EXECUTE FUNCTION check_max_fotos();

CREATE TRIGGER nest_photos_max BEFORE INSERT ON public.nest_photos FOR EACH ROW EXECUTE FUNCTION check_max_nestfotos();

CREATE TRIGGER nestje_aantal BEFORE INSERT ON public.nests FOR EACH ROW EXECUTE FUNCTION nestje_controleer_aantal();

CREATE TRIGGER nestje_controle BEFORE INSERT OR UPDATE ON public.nests FOR EACH ROW EXECUTE FUNCTION nestje_controle();

CREATE TRIGGER nestje_uitgelicht BEFORE INSERT OR UPDATE ON public.nests FOR EACH ROW EXECUTE FUNCTION nestje_uitgelicht_beschermd();

CREATE TRIGGER nestje_herplaatsing_leeftijd BEFORE INSERT OR UPDATE OF geboortedatum, soort ON public.nests FOR EACH ROW EXECUTE FUNCTION nestje_herplaatsing_leeftijd();

CREATE TRIGGER nestje_poes BEFORE INSERT OR UPDATE OF moeder_naam, moeder_chip, geboortedatum, soort ON public.nests FOR EACH ROW EXECUTE FUNCTION nestje_controleer_poes();

CREATE TRIGGER nestje_ras BEFORE INSERT OR UPDATE OF moeder_ras, vader_ras ON public.nests FOR EACH ROW EXECUTE FUNCTION nestje_controleer_ras();

CREATE TRIGGER nestje_ras_regel BEFORE INSERT OR UPDATE OF moeder_ras, vader_ras, stamboom ON public.nests FOR EACH ROW EXECUTE FUNCTION nestje_ras_regel();

CREATE TRIGGER nestje_rasnaam_netjes BEFORE INSERT OR UPDATE OF moeder_ras, vader_ras ON public.nests FOR EACH ROW EXECUTE FUNCTION nestje_rasnaam_netjes();


-- ─── RLS-policies (public en storage) ────────────────────────────────────────────────

create policy "eigenaar beheert fotos" on public.kitten_photos as permissive for all to authenticated using ((EXISTS ( SELECT 1
   FROM kittens k
  WHERE ((k.id = kitten_photos.kitten_id) AND is_nest_owner(k.nest_id))))) with check ((EXISTS ( SELECT 1
   FROM kittens k
  WHERE ((k.id = kitten_photos.kitten_id) AND is_nest_owner(k.nest_id)))));

create policy "eigenaar beheert kittens" on public.kittens as permissive for all to authenticated using (is_nest_owner(nest_id)) with check (is_nest_owner(nest_id));

create policy "eigenaar beheert nestfotos" on public.nest_photos as permissive for all to authenticated using (is_nest_owner(nest_id)) with check (is_nest_owner(nest_id));

create policy "eigenaar beheert nest" on public.nests as permissive for all to authenticated using ((owner_id = ( SELECT auth.uid() AS uid))) with check ((owner_id = ( SELECT auth.uid() AS uid)));

create policy "eigenaar beheert profiel" on public.profielen as permissive for all to authenticated using ((owner_id = ( SELECT auth.uid() AS uid))) with check ((owner_id = ( SELECT auth.uid() AS uid)));

create policy "eigenaar leest wachtlijst" on public.wachtlijst as permissive for select to authenticated using ((EXISTS ( SELECT 1
   FROM nests n
  WHERE ((n.id = wachtlijst.nest_id) AND (n.owner_id = auth.uid())))));

create policy "eigenaar leest eigen fotomap" on storage.objects as permissive for select to authenticated using (((bucket_id = 'kitten-fotos'::text) AND (EXISTS ( SELECT 1
   FROM nests n
  WHERE (((n.id)::text = (storage.foldername(objects.name))[1]) AND (n.owner_id = ( SELECT auth.uid() AS uid)))))));

create policy "eigenaar leest eigen profielfoto" on storage.objects as permissive for select to authenticated using (((bucket_id = 'kitten-fotos'::text) AND ((storage.foldername(name))[1] = 'profiel'::text) AND ((storage.foldername(name))[2] = (( SELECT auth.uid() AS uid))::text)));

create policy "eigenaar uploadt eigen profielfoto" on storage.objects as permissive for insert to authenticated with check (((bucket_id = 'kitten-fotos'::text) AND ((storage.foldername(name))[1] = 'profiel'::text) AND ((storage.foldername(name))[2] = (( SELECT auth.uid() AS uid))::text)));

create policy "eigenaar uploadt in eigen fotomap" on storage.objects as permissive for insert to authenticated with check (((bucket_id = 'kitten-fotos'::text) AND (EXISTS ( SELECT 1
   FROM nests n
  WHERE (((n.id)::text = (storage.foldername(objects.name))[1]) AND (n.owner_id = ( SELECT auth.uid() AS uid)))))));

create policy "eigenaar verwijdert eigen profielfoto" on storage.objects as permissive for delete to authenticated using (((bucket_id = 'kitten-fotos'::text) AND ((storage.foldername(name))[1] = 'profiel'::text) AND ((storage.foldername(name))[2] = (( SELECT auth.uid() AS uid))::text)));

create policy "eigenaar verwijdert uit eigen fotomap" on storage.objects as permissive for delete to authenticated using (((bucket_id = 'kitten-fotos'::text) AND (EXISTS ( SELECT 1
   FROM nests n
  WHERE (((n.id)::text = (storage.foldername(objects.name))[1]) AND (n.owner_id = ( SELECT auth.uid() AS uid)))))));

create policy "eigenaar wijzigt eigen fotomap" on storage.objects as permissive for update to authenticated using (((bucket_id = 'kitten-fotos'::text) AND (EXISTS ( SELECT 1
   FROM nests n
  WHERE (((n.id)::text = (storage.foldername(objects.name))[1]) AND (n.owner_id = ( SELECT auth.uid() AS uid)))))));

create policy "eigenaar wijzigt eigen profielfoto" on storage.objects as permissive for update to authenticated using (((bucket_id = 'kitten-fotos'::text) AND ((storage.foldername(name))[1] = 'profiel'::text) AND ((storage.foldername(name))[2] = (( SELECT auth.uid() AS uid))::text)));

create policy "stamboombewijs bekijken door eigenaar" on storage.objects as permissive for select to authenticated using (((bucket_id = 'stamboombewijs'::text) AND (EXISTS ( SELECT 1
   FROM nests n
  WHERE (((n.id)::text = (storage.foldername(objects.name))[1]) AND (n.owner_id = auth.uid()))))));

create policy "stamboombewijs uploaden door eigenaar" on storage.objects as permissive for insert to authenticated with check (((bucket_id = 'stamboombewijs'::text) AND (EXISTS ( SELECT 1
   FROM nests n
  WHERE (((n.id)::text = (storage.foldername(objects.name))[1]) AND (n.owner_id = auth.uid()))))));

create policy "stamboombewijs verwijderen door eigenaar" on storage.objects as permissive for delete to authenticated using (((bucket_id = 'stamboombewijs'::text) AND (EXISTS ( SELECT 1
   FROM nests n
  WHERE (((n.id)::text = (storage.foldername(objects.name))[1]) AND (n.owner_id = auth.uid()))))));


-- ─── Storage-buckets ─────────────────────────────────────────────────────────────────

insert into storage.buckets (id, name, public) values ('kitten-fotos', 'kitten-fotos', t) on conflict (id) do nothing;

insert into storage.buckets (id, name, public) values ('stamboombewijs', 'stamboombewijs', f) on conflict (id) do nothing;


-- ═══════════════════════════════════════════════════════════════════════════════════════════════
-- Toegevoegd na de export (7 december 2026): migratie 20261114000000_testuitslagen.sql, die nooit was
-- uitgevoerd en op 7 december alsnog is gedraaid. Bucket "testuitslagen" met policies, en de trigger
-- die voorkomt dat een verkoper zelf "Bekeken door Nestje" zet. Bij een volgende export komt dit
-- vanzelf in de secties hierboven terecht.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════

-- ─── 1. Afgeschermde opslag voor uitslagen (max 5 MB, foto of pdf) ───
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('testuitslagen', 'testuitslagen', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- Alleen de eigenaar van het nestje mag uploaden, bekijken en verwijderen (map = id van het nestje).
drop policy if exists "testuitslag uploaden door eigenaar" on storage.objects;
create policy "testuitslag uploaden door eigenaar" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'testuitslagen'
    and exists (select 1 from public.nests n where n.id::text = (storage.foldername(name))[1] and n.owner_id = auth.uid())
  );

drop policy if exists "testuitslag bekijken door eigenaar" on storage.objects;
create policy "testuitslag bekijken door eigenaar" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'testuitslagen'
    and exists (select 1 from public.nests n where n.id::text = (storage.foldername(name))[1] and n.owner_id = auth.uid())
  );

drop policy if exists "testuitslag verwijderen door eigenaar" on storage.objects;
create policy "testuitslag verwijderen door eigenaar" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'testuitslagen'
    and exists (select 1 from public.nests n where n.id::text = (storage.foldername(name))[1] and n.owner_id = auth.uid())
  );

-- ─── 2. Verkopers kunnen "bekeken" niet zelf zetten ───
-- Per test bewaren we: test, uitslag, datum, link, bewijs (pad), status (wacht/bekeken/afgekeurd), bekeken_op,
-- en beoordeeld (het pad van het bestand dat jij al hebt bekeken en dat daarna is verwijderd).
-- Regels als een verkoper opslaat:
--   - zelfde test, uitslag en datum als eerder → status, bekeken_op en bewijs blijven zoals ze waren,
--     tenzij hij echt een nieuw bestand uploadt → dan "wacht";
--   - nieuwe of gewijzigde test → met bestand "wacht", zonder bestand geen status.
create or replace function public.nestje_testen_schoon(nieuw jsonb, oud jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  e jsonb;
  o jsonb;
  nieuwbestand boolean;
  uit jsonb := '[]'::jsonb;
begin
  if nieuw is null or jsonb_typeof(nieuw) <> 'array' then
    return nieuw;
  end if;
  for e in select * from jsonb_array_elements(nieuw) loop
    o := null;
    select x into o
      from jsonb_array_elements(coalesce(oud, '[]'::jsonb)) x
     where x->>'test' is not distinct from e->>'test'
       and x->>'uitslag' is not distinct from e->>'uitslag'
       and x->>'datum' is not distinct from e->>'datum'
     limit 1;
    nieuwbestand := nullif(e->>'bewijs', '') is not null
      and (o is null or ((e->>'bewijs') is distinct from (o->>'bewijs') and (e->>'bewijs') is distinct from (o->>'beoordeeld')));
    e := (((e - 'status') - 'bekeken_op') - 'beoordeeld');
    if nieuwbestand then
      e := e || jsonb_build_object('status', 'wacht');
    elsif o is not null then
      e := (e - 'bewijs')
        || jsonb_strip_nulls(jsonb_build_object('bewijs', o->'bewijs', 'status', o->'status',
                                                'bekeken_op', o->'bekeken_op', 'beoordeeld', o->'beoordeeld'));
    else
      e := e - 'bewijs';
    end if;
    uit := uit || jsonb_build_array(e);
  end loop;
  return uit;
end;
$$;

create or replace function public.nestje_testen()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  verkoper boolean := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') in ('authenticated', 'anon');
begin
  if not verkoper then
    return new;
  end if;
  new.moeder_testen := public.nestje_testen_schoon(new.moeder_testen, case when tg_op = 'UPDATE' then old.moeder_testen else null end);
  new.vader_testen  := public.nestje_testen_schoon(new.vader_testen,  case when tg_op = 'UPDATE' then old.vader_testen  else null end);
  return new;
end;
$$;

drop trigger if exists nestje_testen on public.nests;
create trigger nestje_testen
  before insert or update of moeder_testen, vader_testen on public.nests
  for each row execute function public.nestje_testen();


-- ═══════════════════════════════════════════════════════════════════════════════════════════════
-- Toegevoegd 10 december 2026: migratie 20261210160000_dekkaters.sql (dekkaters op de catterypagina).
-- ═══════════════════════════════════════════════════════════════════════════════════════════════

-- Dekkaters (10 dec 2026): alleen voor catteries die Nestje zelf heeft gecontroleerd (catteries_gecontroleerd).
-- Een dekkater staat nooit als losse advertentie in het overzicht, alleen op de catterypagina (/van/<slug>),
-- en pas nadat Nestje hem heeft goedgekeurd (controle_status = 'goedgekeurd'). Sinds 15 dec 2026 zijn de bewijzen
-- optioneel (migratie 20261215120000): "bekeken" staat alleen bij wat Nestje met bewijs heeft gezien.
--   - Bewijzen (stamboom, testuitslagen) staan afgeschermd in de bestaande buckets, in de map kater/<owner_id>/.
--   - De foto staat in de openbare fotobucket, ook in kater/<owner_id>/.
--   - Het WhatsApp-nummer komt nooit in de pagina: contact loopt via de functie whatsapp_dekkater.

create table if not exists public.dekkaters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  naam text not null,
  ras text not null,
  kleur text,
  geboortedatum date,
  foto text,
  stamboom_organisatie text,
  stamboomnummer text,
  stamboom_bewijs text,
  stamboom_bekeken_op timestamp with time zone,
  testen jsonb not null default '[]'::jsonb,
  omschrijving text,
  voorwaarden text,
  whatsapp_nummer text,
  actief boolean not null default true,
  controle_status text not null default 'wacht',
  controle_reden text,
  gecontroleerd_op timestamp with time zone,
  aangemaakt_op timestamp with time zone not null default now(),
  gewijzigd_op timestamp with time zone not null default now()
);

alter table public.dekkaters drop constraint if exists dekkaters_naam_check;
alter table public.dekkaters add constraint dekkaters_naam_check CHECK (char_length(naam) between 1 and 60);
alter table public.dekkaters drop constraint if exists dekkaters_ras_check;
alter table public.dekkaters add constraint dekkaters_ras_check CHECK (char_length(ras) between 1 and 60);
alter table public.dekkaters drop constraint if exists dekkaters_kleur_check;
alter table public.dekkaters add constraint dekkaters_kleur_check CHECK (kleur IS NULL OR char_length(kleur) <= 80);
alter table public.dekkaters drop constraint if exists dekkaters_organisatie_check;
alter table public.dekkaters add constraint dekkaters_organisatie_check CHECK (stamboom_organisatie IS NULL OR char_length(stamboom_organisatie) <= 80);
alter table public.dekkaters drop constraint if exists dekkaters_stamboomnummer_check;
alter table public.dekkaters add constraint dekkaters_stamboomnummer_check CHECK (stamboomnummer IS NULL OR char_length(stamboomnummer) <= 60);
alter table public.dekkaters drop constraint if exists dekkaters_omschrijving_check;
alter table public.dekkaters add constraint dekkaters_omschrijving_check CHECK (omschrijving IS NULL OR char_length(omschrijving) <= 1000);
alter table public.dekkaters drop constraint if exists dekkaters_voorwaarden_check;
alter table public.dekkaters add constraint dekkaters_voorwaarden_check CHECK (voorwaarden IS NULL OR char_length(voorwaarden) <= 1000);
alter table public.dekkaters drop constraint if exists dekkaters_whatsapp_check;
alter table public.dekkaters add constraint dekkaters_whatsapp_check CHECK (whatsapp_nummer IS NULL OR whatsapp_nummer ~ '^[1-9][0-9]{7,14}$');
alter table public.dekkaters drop constraint if exists dekkaters_status_check;
alter table public.dekkaters add constraint dekkaters_status_check CHECK (controle_status = ANY (ARRAY['wacht'::text, 'goedgekeurd'::text, 'aanpassen'::text]));
alter table public.dekkaters drop constraint if exists dekkaters_testen_check;
alter table public.dekkaters add constraint dekkaters_testen_check CHECK (jsonb_typeof(testen) = 'array');

create index if not exists dekkaters_owner_idx on public.dekkaters (owner_id);

alter table public.dekkaters enable row level security;
drop policy if exists "eigenaar beheert dekkater" on public.dekkaters;
create policy "eigenaar beheert dekkater" on public.dekkaters
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Mag deze ingelogde verkoper dekkaters plaatsen? Alleen als Nestje de cattery heeft gecontroleerd.
create or replace function public.nestje_mag_dekkaters()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.catteries_gecontroleerd g where g.owner_id = auth.uid());
$$;

-- Regels als een verkoper opslaat: alleen bij een gecontroleerde cattery, maximaal 6, en zelf kan hij nooit
-- "goedgekeurd" of "bekeken" zetten. Verandert er iets aan naam, ras, stamboom, testen of foto, dan moet
-- Nestje opnieuw kijken (en staat de kater zolang niet op de catterypagina).
create or replace function public.nestje_dekkater()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  verkoper boolean := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') in ('authenticated', 'anon');
  map text;
begin
  new.gewijzigd_op := now();
  if not verkoper then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if not exists (select 1 from public.catteries_gecontroleerd g where g.owner_id = new.owner_id) then
      raise exception 'NESTJE: Dekkaters kunnen alleen bij een cattery die Nestje heeft gecontroleerd.' using errcode = 'P0001';
    end if;
    if (select count(*) from public.dekkaters d where d.owner_id = new.owner_id) >= 6 then
      raise exception 'NESTJE: Je kunt maximaal 6 dekkaters toevoegen.' using errcode = 'P0001';
    end if;
    new.testen := public.nestje_testen_schoon(new.testen, null);
    new.controle_status := 'wacht';
    new.controle_reden := null;
    new.gecontroleerd_op := null;
    new.stamboom_bekeken_op := null;
  else
    new.owner_id := old.owner_id;
    new.testen := public.nestje_testen_schoon(new.testen, old.testen);
    new.controle_status := old.controle_status;
    new.controle_reden := old.controle_reden;
    new.gecontroleerd_op := old.gecontroleerd_op;
    new.stamboom_bekeken_op := old.stamboom_bekeken_op;
    if new.stamboom_bewijs is not null and new.stamboom_bewijs is distinct from old.stamboom_bewijs then
      new.stamboom_bekeken_op := null;
    end if;
    -- Andere stamboomgegevens: het oude "bekeken" geldt niet meer (15 dec 2026).
    if (new.stamboom_organisatie, new.stamboomnummer) is distinct from (old.stamboom_organisatie, old.stamboomnummer) then
      new.stamboom_bekeken_op := null;
    end if;
    if (new.naam, new.ras, new.stamboom_organisatie, new.stamboomnummer, new.stamboom_bewijs, new.testen, new.foto)
       is distinct from (old.naam, old.ras, old.stamboom_organisatie, old.stamboomnummer, old.stamboom_bewijs, old.testen, old.foto) then
      new.controle_status := 'wacht';
      new.controle_reden := null;
    end if;
  end if;

  -- Bestanden alleen uit de eigen map.
  map := 'kater/' || new.owner_id::text || '/';
  if new.foto is not null and left(new.foto, length(map)) <> map then new.foto := null; end if;
  if new.stamboom_bewijs is not null and left(new.stamboom_bewijs, length(map)) <> map then new.stamboom_bewijs := null; end if;
  return new;
end;
$$;

drop trigger if exists nestje_dekkater on public.dekkaters;
create trigger nestje_dekkater
  before insert or update on public.dekkaters
  for each row execute function public.nestje_dekkater();

-- Openbaar: alleen goedgekeurde, actieve dekkaters van een gecontroleerde cattery met een zichtbaar profiel.
-- Zonder bewijspaden en zonder nummer.
create or replace view public.openbare_dekkaters with (security_invoker = false) as
 SELECT d.id,
    p.slug AS profiel_slug,
    d.naam,
    d.ras,
    d.kleur,
    d.geboortedatum,
    d.foto,
    d.stamboom_organisatie,
    d.omschrijving,
    d.voorwaarden,
    d.whatsapp_nummer IS NOT NULL AS whatsapp,
    COALESCE(( SELECT jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                'test', t.e ->> 'test',
                'uitslag', t.e ->> 'uitslag',
                'datum', t.e ->> 'datum',
                'link', t.e ->> 'link',
                'bekeken', (t.e ->> 'status') = 'bekeken')))
           FROM jsonb_array_elements(d.testen) t(e)), '[]'::jsonb) AS testen,
    d.aangemaakt_op,
    d.stamboom_bekeken_op IS NOT NULL AS stamboom_bekeken
   FROM dekkaters d
     JOIN profielen p ON p.owner_id = d.owner_id AND p.zichtbaar
  WHERE d.actief
    AND d.controle_status = 'goedgekeurd'
    AND EXISTS ( SELECT 1 FROM catteries_gecontroleerd g WHERE g.owner_id = d.owner_id);

-- Contact via WhatsApp zonder het nummer in de pagina te zetten (zelfde aanpak als whatsapp_interesse).
create or replace function public.whatsapp_dekkater(p_id uuid)
returns table(nummer text, naam text)
language sql
stable
security definer
set search_path = ''
as $$
  select d.whatsapp_nummer, d.naam
    from public.dekkaters d
   where d.id = p_id
     and d.actief
     and d.controle_status = 'goedgekeurd'
     and d.whatsapp_nummer is not null
     and exists (select 1 from public.catteries_gecontroleerd g where g.owner_id = d.owner_id);
$$;

-- Opslag: foto (openbare fotobucket), bewijs van stamboom en testuitslagen (afgeschermd), map kater/<owner_id>/.
drop policy if exists "eigenaar uploadt katerfoto" on storage.objects;
create policy "eigenaar uploadt katerfoto" on storage.objects for insert to authenticated
  with check (bucket_id = 'kitten-fotos' and (storage.foldername(name))[1] = 'kater' and (storage.foldername(name))[2] = (select auth.uid())::text);
drop policy if exists "eigenaar verwijdert katerfoto" on storage.objects;
create policy "eigenaar verwijdert katerfoto" on storage.objects for delete to authenticated
  using (bucket_id = 'kitten-fotos' and (storage.foldername(name))[1] = 'kater' and (storage.foldername(name))[2] = (select auth.uid())::text);
drop policy if exists "eigenaar leest katerfoto" on storage.objects;
create policy "eigenaar leest katerfoto" on storage.objects for select to authenticated
  using (bucket_id = 'kitten-fotos' and (storage.foldername(name))[1] = 'kater' and (storage.foldername(name))[2] = (select auth.uid())::text);

drop policy if exists "eigenaar uploadt katerbewijs" on storage.objects;
create policy "eigenaar uploadt katerbewijs" on storage.objects for insert to authenticated
  with check (bucket_id in ('stamboombewijs', 'testuitslagen') and (storage.foldername(name))[1] = 'kater' and (storage.foldername(name))[2] = (select auth.uid())::text);
drop policy if exists "eigenaar leest katerbewijs" on storage.objects;
create policy "eigenaar leest katerbewijs" on storage.objects for select to authenticated
  using (bucket_id in ('stamboombewijs', 'testuitslagen') and (storage.foldername(name))[1] = 'kater' and (storage.foldername(name))[2] = (select auth.uid())::text);
drop policy if exists "eigenaar verwijdert katerbewijs" on storage.objects;
create policy "eigenaar verwijdert katerbewijs" on storage.objects for delete to authenticated
  using (bucket_id in ('stamboombewijs', 'testuitslagen') and (storage.foldername(name))[1] = 'kater' and (storage.foldername(name))[2] = (select auth.uid())::text);
