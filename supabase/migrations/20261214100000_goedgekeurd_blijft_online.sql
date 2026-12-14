-- Een nestje dat de beheerder heeft goedgekeurd, blijft online en in het overzicht, ook als er later
-- iets onvolledig raakt (bijv. de kittens na de marge van twee weken nog geen prijs of foto hebben).
-- Wijzigt de verkoper de moederfoto, het ras, de stamboom of de soort, dan zet de trigger
-- nestje_controle het nestje terug op 'wacht' en geldt de volledigheidscontrole weer.
-- De overige regels van het overzicht (verhuisd, verborgen, afgerond) blijven gewoon gelden.
CREATE OR REPLACE FUNCTION public.nestje_vrijgegeven(p_nest uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select n.controle_status = 'goedgekeurd'
     or ((n.soort in ('vondeling', 'herplaatsing') or n.moeder_foto is not null)
         and nullif(trim(n.moeder_ras), '') is not null
         and (nestje_kittens_nog_niet_verplicht(n.geboortedatum, n.aangemaakt_op) or nestje_kittens_compleet(n.id)))
  from nests n
  where n.id = p_nest
$function$
;
