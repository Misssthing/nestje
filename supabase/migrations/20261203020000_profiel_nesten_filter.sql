-- Nestje, uitbreiding 48: profielpagina toonde ook verwijderde en nog niet goedgekeurde nestjes.
-- "openbare_profiel_nesten" had sinds het begin geen where-voorwaarde op het nestje zelf (alleen op
-- het profiel), dus een verwijderd nestje (verwijderd_op gezet) of een nestje dat nog in controle
-- staat bleef gewoon op de profielpagina staan. Nu net als overal elders: alleen verwijderd_op is
-- null en controle_status = 'goedgekeurd'. "Afgerond" blijft wel gewoon getoond (dat is een bewuste
-- status, geen verborgen/verwijderd nestje).
-- Uitvoeren in Supabase -> SQL Editor: alles plakken en één keer op Run drukken.

create or replace view public.openbare_profiel_nesten with (security_invoker = false) as
  select p.slug  as profiel_slug,
         p.naam  as profiel_naam,
         n.slug, n.moeder_naam, n.woonplaats, n.geboortedatum,
         n.verhuisleeftijd_weken, n.afgerond, n.aangemaakt_op,
         (select count(*) from public.kittens k where k.nest_id = n.id)::int as kittens,
         (select count(*) from public.kittens k where k.nest_id = n.id and k.status = 'vrij')::int as vrij,
         coalesce(
           (select f.storage_path from public.nest_photos f where f.nest_id = n.id order by f.volgorde limit 1),
           (select kp.storage_path from public.kitten_photos kp
              join public.kittens k on k.id = kp.kitten_id
             where k.nest_id = n.id order by k.volgorde, kp.volgorde limit 1)
         ) as foto
  from public.profielen p
  join public.nests n on n.owner_id = p.owner_id
  where p.zichtbaar
    and n.verwijderd_op is null
    and n.controle_status = 'goedgekeurd';

grant select on public.openbare_profiel_nesten to anon, authenticated;
