-- Herstel van de migratie van vanochtend (20261214100000_goedgekeurd_blijft_online.sql).
--
-- Die migratie liet "goedgekeurd" op zich al genoeg zijn om een nestje vrij te geven, met als doel: een
-- nestje dat al eerder compleet was en is goedgekeurd, moet online blijven ook als het daarna weer
-- onvolledig raakt (bijv. kittens die na de marge van twee weken nog geen prijs/foto hebben).
--
-- Averechts effect: een net goedgekeurd nestje dat nog NOOIT compleet is geweest (bijv. kittens die
-- nog "Kitten 1" heten) werd daardoor óók meteen vrijgegeven, puur omdat de beheerder de ras/stamboom-
-- claim had goedgekeurd — terwijl goedkeuren daar niets over zegt.
--
-- Nieuwe regel: niet "goedgekeurd", maar "ooit écht compleet geweest" maakt het blijvend. Dat onthouden
-- we in nests.ooit_compleet, die vanzelf op true gaat zodra het nestje voor het eerst compleet genoeg is
-- (trigger op nests én op kittens, want een wijziging aan een kitten maakt het nestje pas compleet).
--
-- Eenmalig: nestjes die vóór vandaag al zijn goedgekeurd, blijven gewoon online (ooit_compleet alvast op
-- true) — dat zijn de "oude, eerder complete" nestjes waar de migratie van vanochtend voor bedoeld was.
-- Een nestje dat pas vandaag voor het eerst is goedgekeurd terwijl het nog nooit compleet was (zoals
-- Adora, met kittens die nog "Kitten 1" heten), valt hier dus niet onder en komt pas online zodra de
-- verkoper de kittens echt invult — zonder dat daar iets voor gemaild of gemeld wordt.

alter table public.nests add column if not exists ooit_compleet boolean not null default false;

-- Dezelfde "is dit nestje nu compleet genoeg om te tonen"-check die vrijgegeven vroeger deed, los van
-- controle_status (de eigen link werkt altijd, ook tijdens controle).
create or replace function public.nestje_compleet_nu(p_nest uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (n.soort in ('vondeling', 'herplaatsing') or n.moeder_foto is not null)
     and nullif(trim(n.moeder_ras), '') is not null
     and (nestje_kittens_nog_niet_verplicht(n.geboortedatum, n.aangemaakt_op) or nestje_kittens_compleet(n.id))
  from nests n
  where n.id = p_nest
$$;

create or replace function public.nestje_vrijgegeven(p_nest uuid)
 returns boolean
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select n.ooit_compleet or nestje_compleet_nu(p_nest)
  from nests n
  where n.id = p_nest
$function$;

-- Eenmalige backfill: alles wat vóór vandaag al was goedgekeurd, blijft online zoals bedoeld.
update public.nests
set ooit_compleet = true
where controle_status = 'goedgekeurd'
  and gecontroleerd_op is not null
  and gecontroleerd_op < date_trunc('day', now());

-- Vanaf nu bijhouden: zodra een nestje voor het eerst compleet wordt, onthouden (nest zelf wijzigt, of
-- een van de kittens).
create or replace function public.nestje_zet_ooit_compleet(p_nest uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.nestje_compleet_nu(p_nest) then
    update public.nests set ooit_compleet = true where id = p_nest and not ooit_compleet;
  end if;
end;
$$;

create or replace function public.nestje_nest_na_wijziging()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not new.ooit_compleet and public.nestje_compleet_nu(new.id) then
    new.ooit_compleet := true;
  end if;
  return new;
end;
$$;

drop trigger if exists nestje_nest_ooit_compleet on public.nests;
create trigger nestje_nest_ooit_compleet
  before insert or update on public.nests
  for each row execute function public.nestje_nest_na_wijziging();

create or replace function public.nestje_kittens_na_wijziging()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nest uuid := coalesce(new.nest_id, old.nest_id);
begin
  perform public.nestje_zet_ooit_compleet(v_nest);
  return coalesce(new, old);
end;
$$;

drop trigger if exists nestje_kittens_ooit_compleet on public.kittens;
create trigger nestje_kittens_ooit_compleet
  after insert or update or delete on public.kittens
  for each row execute function public.nestje_kittens_na_wijziging();
