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
  gewijzigd_op timestamp with time zone not null default now()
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
       or (new.bewijs is not null and new.bewijs is distinct from old.bewijs) then
      new.controle_status := 'wacht';
      new.controle_reden := null;
    end if;
  end if;

  -- Bewijs alleen uit de eigen map.
  map := 'cattery/' || new.owner_id::text || '/';
  if new.bewijs is not null and left(new.bewijs, length(map)) <> map then new.bewijs := null; end if;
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

-- Catterylijst: zoals hiervoor (uit goedgekeurde nestjes met stamboom), plus goedgekeurde catteryprofielen van
-- verkopers die zo'n nestje (nog) niet hebben. Kolommen en volgorde ongewijzigd.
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
    p.foto,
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
