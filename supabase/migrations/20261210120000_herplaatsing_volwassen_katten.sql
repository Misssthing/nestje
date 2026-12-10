-- Herplaatsing ook voor volwassen katten (10 dec 2026): de bovengrens van 12 maanden vervalt.
-- Alleen een vangnet van 25 jaar blijft, tegen een verkeerd ingetikt jaartal. Zelfde als HERPLAATSING_MAX_JAAR in src/lib/nest.ts.

CREATE OR REPLACE FUNCTION public.nestje_herplaatsing_leeftijd()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  verkoper boolean := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') in ('authenticated', 'anon');
  gewijzigd boolean := tg_op = 'INSERT' or new.geboortedatum is distinct from old.geboortedatum;
begin
  -- Sinds 10 dec 2026 mogen volwassen katten ook. De grens van 25 jaar vangt alleen een verkeerd ingetikt jaartal af.
  if verkoper and gewijzigd and new.soort = 'herplaatsing' and new.geboortedatum < (current_date - interval '25 years')::date then
    raise exception 'NESTJE: Klopt de geboortedatum? Dat is meer dan 25 jaar geleden.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$function$
;
