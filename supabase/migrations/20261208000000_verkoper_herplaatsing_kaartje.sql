-- Nestje: op het kaartje in het overzicht kreeg een Herplaatsing nooit een verkoper-label
-- (Particulier/Fokker), terwijl de losse nestjespagina dat wel al liet zien. Oorzaak: deze view
-- zette "verkoper" op null voor zowel Vondelingen als Herplaatsing, terwijl de TypeScript-logica op
-- de nestjespagina zelf (verkoperVan in src/lib/nest.ts) alleen Vondelingen uitsluit. Dit herstelt
-- alleen dat ene verschil; verder identiek aan de vorige view-definitie.
-- Uitvoeren in Supabase -> SQL Editor: alles plakken en één keer op Run drukken.

drop view if exists public.openbare_overzicht;
create view public.openbare_overzicht with (security_invoker = false) as
  select n.slug, n.moeder_naam, n.woonplaats, n.provincie,
         public.nestje_ras_openbaar(n.moeder_ras, n.stamboom, (n.stamboom is true and public.nestje_stamboom_compleet(n.soort, n.stamboom_organisatie, n.cattery, n.vader_naam))) as moeder_ras,
         public.nestje_ras_openbaar(n.vader_ras, n.stamboom, (n.stamboom is true and public.nestje_stamboom_compleet(n.soort, n.stamboom_organisatie, n.cattery, n.vader_naam))) as vader_ras,
         n.vermoedelijk_ras,
         case when n.stamboom is true and not public.nestje_stamboom_compleet(n.soort, n.stamboom_organisatie, n.cattery, n.vader_naam) then null else n.stamboom end as stamboom,
         n.geboortedatum, n.verhuisleeftijd_weken,
         (select min(coalesce(k.prijs, n.prijs)) from public.kittens k where k.nest_id = n.id) as prijs_van,
         (select max(coalesce(k.prijs, n.prijs)) from public.kittens k where k.nest_id = n.id) as prijs_tot,
         n.prijs_overleg, n.aangemaakt_op,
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
           when n.soort = 'vondeling' then null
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
    )
    and (
      n.geboortedatum > current_date
      or not exists (
        select 1 from public.kittens k
        where k.nest_id = n.id
          and (
            (k.prijs is null and not n.prijs_negeren)
            or (
              n.aangemaakt_op >= '2026-12-06T16:40:00+01:00'::timestamptz
              and (k.naam ~* '^kitten [0-9]+$' or nullif(trim(k.vacht), '') is null)
            )
          )
      )
    );

grant select on public.openbare_overzicht to anon, authenticated;
