-- Kittennaam niet meer verplicht (besluit 15 dec 2026).
-- Verkopers vonden een eigen naam per kitten lastig. Een kitten met de standaardnaam "Kitten 1" telt nu ook
-- als compleet; de vachtkleur blijft verplicht. Op de nestjespagina, in het WhatsApp-bericht en in de
-- wachtlijstmails tonen we zo'n kitten als vachtkleur plus geslacht ("Zwarte kater", zie src/lib/kittennaam.ts).
-- Nestjes die alleen door de naam buiten het overzicht vielen, verschijnen daarna vanzelf.

CREATE OR REPLACE FUNCTION public.nestje_kittens_compleet(p_nest uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from kittens k where k.nest_id = n.id)
     and (n.kittenfoto_negeren
          or exists (select 1 from kitten_photos kp join kittens k on k.id = kp.kitten_id where k.nest_id = n.id))
     and not exists (
           select 1 from kittens k
           where k.nest_id = n.id
             and (
                  (k.prijs is null and not k.prijs_overleg and n.prijs is null and not n.prijs_overleg
                   and k.status in ('vrij', 'optie') and not n.prijs_negeren)
               -- Vacht verplicht voor nestjes van na 6 dec; een eigen naam niet meer (15 dec 2026).
               or (n.aangemaakt_op >= '2026-12-06 15:40:00+00'::timestamptz
                   and nullif(trim(k.vacht), '') is null)
               or (k.geslacht is null and n.soort <> 'herplaatsing')
             ))
  from nests n
  where n.id = p_nest
$function$
;
