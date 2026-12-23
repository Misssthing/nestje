-- Bewijs van inschrijving bij een catteryprofiel is optioneel (besluit 23 dec 2026).
-- 1. Uploadt een goedgekeurde cattery later een bewijs, dan blijft hij gewoon bij Catteries staan.
-- 2. Is een nestje met dezelfde catterynaam en vereniging al goedgekeurd, dan is het profiel ook meteen goed.
-- Het label "Cattery gecontroleerd" komt er nog steeds alleen na een bekeken bewijs. Mag vaker worden uitgevoerd.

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
