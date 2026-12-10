-- Herplaatsing stap 2 (10 dec 2026): eerlijke informatie per kat, en een richtbedrag bij "prijs in overleg".
--   kittens: binnen_buiten, met_katten/met_honden/met_kinderen (ja, nee of onbekend), gedrag en medisch.
--            Openbaar via openbare_kittens (achteraan toegevoegd).
--   nests.richtprijs: wat de verkoper ongeveer vraagt als de prijs "in overleg" is. Alleen voor de eigenaar
--            en Nestje (controlesignaal boven € 250); staat bewust in geen enkele openbare view.

alter table public.kittens
  add column if not exists binnen_buiten text,
  add column if not exists met_katten text,
  add column if not exists met_honden text,
  add column if not exists met_kinderen text,
  add column if not exists gedrag text,
  add column if not exists medisch text;

alter table public.kittens drop constraint if exists kittens_binnen_buiten_check;
alter table public.kittens add constraint kittens_binnen_buiten_check CHECK (binnen_buiten IS NULL OR binnen_buiten = ANY (ARRAY['binnen'::text, 'buiten'::text, 'beide'::text]));
alter table public.kittens drop constraint if exists kittens_met_katten_check;
alter table public.kittens add constraint kittens_met_katten_check CHECK (met_katten IS NULL OR met_katten = ANY (ARRAY['ja'::text, 'nee'::text, 'onbekend'::text]));
alter table public.kittens drop constraint if exists kittens_met_honden_check;
alter table public.kittens add constraint kittens_met_honden_check CHECK (met_honden IS NULL OR met_honden = ANY (ARRAY['ja'::text, 'nee'::text, 'onbekend'::text]));
alter table public.kittens drop constraint if exists kittens_met_kinderen_check;
alter table public.kittens add constraint kittens_met_kinderen_check CHECK (met_kinderen IS NULL OR met_kinderen = ANY (ARRAY['ja'::text, 'nee'::text, 'onbekend'::text]));
alter table public.kittens drop constraint if exists kittens_gedrag_check;
alter table public.kittens add constraint kittens_gedrag_check CHECK (char_length(gedrag) <= 1000);
alter table public.kittens drop constraint if exists kittens_medisch_check;
alter table public.kittens add constraint kittens_medisch_check CHECK (char_length(medisch) <= 500);

alter table public.nests add column if not exists richtprijs numeric(8,2);
alter table public.nests drop constraint if exists nests_richtprijs_check;
alter table public.nests add constraint nests_richtprijs_check CHECK (richtprijs IS NULL OR richtprijs >= (0)::numeric);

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
    k.medisch
   FROM kittens k
     JOIN nests n ON n.id = k.nest_id;
