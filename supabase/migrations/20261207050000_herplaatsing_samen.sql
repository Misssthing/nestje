-- Herplaatsing van twee kittens die samen verhuizen (7 december 2026).
--
-- 1. Een herplaatsing heeft één prijs bij Gegevens (nests.prijs / nests.prijs_overleg), ook voor twee
--    kittens samen. De pagina en het overzicht gebruikten die al als terugval (coalesce(k.prijs, n.prijs)),
--    maar nestje_kittens_compleet keek alleen naar de prijs per kitten. Daardoor werkte de link van
--    een herplaatsing met alleen een prijs bij Gegevens niet. Nu telt de nestjesprijs ook mee.
-- 2. De paginanaam van twee kittens samen is "Flip en Floor": de grens van moeder_naam gaat van 60
--    naar 90 tekens (twee kittennamen van maximaal 40, plus " en ").
--
-- controle.ts en HerplaatsingChecklist.tsx spiegelen deze regel voor de live checklist: pas die mee aan.

create or replace function public.nestje_kittens_compleet(p_nest uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from kittens k where k.nest_id = n.id)
     and (n.kittenfoto_negeren
          or exists (select 1 from kitten_photos kp join kittens k on k.id = kp.kitten_id where k.nest_id = n.id))
     and not exists (
           select 1 from kittens k
           where k.nest_id = n.id
             and (
                  -- prijs: alleen bij kittens die nog te koop zijn; een prijs bij het nestje zelf telt ook
                  (k.prijs is null and not k.prijs_overleg and n.prijs is null and not n.prijs_overleg
                   and k.status in ('vrij', 'optie') and not n.prijs_negeren)
                  -- eigen naam en vacht: alleen voor nestjes van na de invoering (oudere zijn vrijgesteld)
               or (n.aangemaakt_op >= '2026-12-06 15:40:00+00'::timestamptz
                   and (k.naam ~* '^kitten [0-9]+$' or nullif(trim(k.vacht), '') is null))
                  -- geslacht: niet verplicht bij een herplaatsing
               or (k.geslacht is null and n.soort <> 'herplaatsing')
             ))
  from nests n
  where n.id = p_nest
$$;

alter table public.nests drop constraint if exists nests_moeder_naam_check;
alter table public.nests add constraint nests_moeder_naam_check
  check (char_length(moeder_naam) >= 1 and char_length(moeder_naam) <= 90);
