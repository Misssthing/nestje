-- Nestje, uitbreiding 49 (vervolg): "Opvang"-label, eenmalig in te stellen op het profiel.
-- Een dierenopvang/stichting (zoals Esther/Manos Amigas) krijgt zo op al haar nestjes "Opvang" te
-- zien in plaats van "Fokker"/"Particulier" -- ook bij Vondelingen en Herplaatsing, waar het
-- generieke Fokker/Particulier-label sowieso nooit verschijnt.
-- Uitvoeren in Supabase -> SQL Editor: alles plakken en één keer op Run drukken.

alter table public.profielen
  add column if not exists is_opvang boolean not null default false;

-- 1. Blokje "Over de verkoper" op de nestjespagina zelf.
create or replace view public.openbare_profiel_extra with (security_invoker = false) as
  select p.slug, p.sinds_jaar, p.rassen, p.vereniging, p.is_opvang
  from public.profielen p
  where p.zichtbaar;
grant select on public.openbare_profiel_extra to anon, authenticated;

-- 2. Kaartjes in het overzicht (/kittens): is_opvang erbij, via owner_id gekoppeld aan het profiel.
drop view if exists public.openbare_overzicht;
create view public.openbare_overzicht with (security_invoker = false) as
  select n.slug, n.moeder_naam, n.woonplaats, n.provincie,
         public.nestje_ras_openbaar(n.moeder_ras, n.stamboom, (n.stamboom is true and public.nestje_stamboom_compleet(n.soort, n.stamboom_organisatie, n.cattery, n.vader_naam))) as moeder_ras,
         public.nestje_ras_openbaar(n.vader_ras, n.stamboom, (n.stamboom is true and public.nestje_stamboom_compleet(n.soort, n.stamboom_organisatie, n.cattery, n.vader_naam))) as vader_ras,
         n.vermoedelijk_ras,
         case when n.stamboom is true and not public.nestje_stamboom_compleet(n.soort, n.stamboom_organisatie, n.cattery, n.vader_naam) then null else n.stamboom end as stamboom,
         n.geboortedatum, n.verhuisleeftijd_weken, n.prijs, n.prijs_overleg, n.aangemaakt_op,
         (select count(*) from public.kittens k where k.nest_id = n.id)::int as kittens,
         (select count(*) from public.kittens k where k.nest_id = n.id and k.status = 'vrij')::int as vrij,
         (select count(*) from public.kittens k where k.nest_id = n.id and k.status = 'optie')::int as optie,
         coalesce(
           (select f.storage_path from public.nest_photos f where f.nest_id = n.id order by f.volgorde limit 1),
           (select kp.storage_path from public.kitten_photos kp
              join public.kittens k on k.id = kp.kitten_id
             where k.nest_id = n.id order by k.volgorde, kp.volgorde limit 1),
           n.moeder_foto
         ) as foto,
         n.soort,
         case
           when n.soort in ('vondeling', 'herplaatsing') then null
           when n.stamboom is true and nullif(trim(n.stamboom_organisatie), '') is not null
                and nullif(trim(n.cattery), '') is not null and nullif(trim(n.vader_naam), '') is not null then 'fokker'
           else 'particulier'
         end as verkoper,
         n.verkoper_naam,
         (select p.is_opvang from public.profielen p where p.owner_id = n.owner_id and p.zichtbaar) as is_opvang,
         (select min(x.aangemaakt_op) from public.nests x where x.owner_id = n.owner_id and x.verwijderd_op is null) as lid_sinds,
         array(
           select x.pad from (
             select f.storage_path as pad, 0 as groep, f.volgorde as o1, 0 as o2
               from public.nest_photos f where f.nest_id = n.id
             union all
             select kf.pad, kf.groep, kf.o1, kf.o2 from (
               select distinct on (k.id) kp.storage_path as pad, 1 as groep, k.volgorde as o1, kp.volgorde as o2
                 from public.kitten_photos kp
                 join public.kittens k on k.id = kp.kitten_id
                where k.nest_id = n.id
                order by k.id, kp.volgorde
             ) kf
           ) x
           order by x.groep, x.o1, x.o2
           limit 6
         ) as fotos,
         (exists (select 1 from public.catteries_gecontroleerd g where g.owner_id = n.owner_id and lower(trim(g.cattery)) = lower(trim(n.cattery)))) as cattery_gecontroleerd
  from public.nests n
  where n.in_overzicht
    and n.verwijderd_op is null
    and n.controle_status = 'goedgekeurd'
    and not n.verborgen
    and not n.afgerond
    and (n.soort in ('vondeling', 'herplaatsing') or n.moeder_foto is not null)
    and (n.soort in ('vondeling', 'herplaatsing') or nullif(trim(n.moeder_ras), '') is not null)
    and (
      n.geboortedatum > current_date
      or exists (select 1 from public.kittens k where k.nest_id = n.id and k.status in ('vrij', 'optie'))
    )
    and (
      n.geboortedatum > current_date
      or n.kittenfoto_negeren
      or exists (
        select 1 from public.kitten_photos kp
        join public.kittens k on k.id = kp.kitten_id
        where k.nest_id = n.id
      )
    );

grant select on public.openbare_overzicht to anon, authenticated;
