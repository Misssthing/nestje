-- Dekkaters (10 dec 2026): alleen voor catteries die Nestje zelf heeft gecontroleerd (catteries_gecontroleerd).
-- Een dekkater staat nooit als losse advertentie in het overzicht, alleen op de catterypagina (/van/<slug>),
-- en pas nadat Nestje de stamboom en de testuitslagen heeft bekeken (controle_status = 'goedgekeurd').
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
    d.aangemaakt_op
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
