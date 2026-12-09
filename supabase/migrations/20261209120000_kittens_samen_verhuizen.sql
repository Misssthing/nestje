-- Kittens die samen verhuizen, bij een gewoon nestje of vondelingen (9 dec).
--
--   kittens.samen_groep: kittens met dezelfde waarde vormen een groepje (zelfde nestje). Leeg = los.
--   kittens.samen_soort: 'alleen' = ze gaan echt niet los (één vraag, statussen bewegen mee),
--                        'liefst' = alleen een regel "Gaat liefst samen met …"; los te reserveren.
--   Beide leeg, of beide ingevuld.
--
-- Een herplaatsing gebruikt dit niet: daar verhuizen alle kittens van de pagina altijd samen.
-- openbare_kittens krijgt de twee kolommen achteraan, zodat de nestpagina ze kan tonen.

alter table public.kittens add column if not exists samen_groep uuid;
alter table public.kittens add column if not exists samen_soort text;
alter table public.kittens drop constraint if exists kittens_samen_soort_check;
alter table public.kittens add constraint kittens_samen_soort_check
  CHECK (samen_soort IS NULL OR samen_soort = ANY (ARRAY['alleen'::text, 'liefst'::text]));
alter table public.kittens drop constraint if exists kittens_samen_compleet_check;
alter table public.kittens add constraint kittens_samen_compleet_check
  CHECK ((samen_groep IS NULL) = (samen_soort IS NULL));
create index if not exists kittens_samen_groep_idx on public.kittens (samen_groep) where samen_groep is not null;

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
    k.samen_soort
   FROM kittens k
     JOIN nests n ON n.id = k.nest_id;

grant select on public.openbare_kittens to anon, authenticated;
