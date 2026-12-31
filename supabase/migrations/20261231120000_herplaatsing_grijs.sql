-- 31 dec 2026: een herplaatsing die gereserveerd of verhuisd is, blijft grijs onderaan het overzicht tot
-- 183 dagen na het plaatsen, hoe oud de kat ook is. Eerst telde alleen de geboortedatum, waardoor een
-- volwassen kat meteen verdween. Verder is de view gelijk aan die van 20 dec (20261220120000).

create or replace view public.openbare_overzicht_alles with (security_invoker = false) as
 SELECT slug,
    moeder_naam,
    woonplaats,
    provincie,
    nestje_ras_openbaar(moeder_ras, stamboom, stamboom IS TRUE AND nestje_stamboom_compleet(soort, stamboom_organisatie, cattery, vader_naam)) AS moeder_ras,
    nestje_ras_openbaar(vader_ras, stamboom, stamboom IS TRUE AND nestje_stamboom_compleet(soort, stamboom_organisatie, cattery, vader_naam)) AS vader_ras,
    vermoedelijk_ras,
        CASE
            WHEN stamboom IS TRUE AND NOT nestje_stamboom_compleet(soort, stamboom_organisatie, cattery, vader_naam) THEN NULL::boolean
            ELSE stamboom
        END AS stamboom,
    geboortedatum,
    verhuisleeftijd_weken,
    ( SELECT min(COALESCE(k.prijs, n.prijs)) AS min
           FROM kittens k
          WHERE k.nest_id = n.id) AS prijs_van,
    ( SELECT max(COALESCE(k.prijs, n.prijs)) AS max
           FROM kittens k
          WHERE k.nest_id = n.id) AS prijs_tot,
    prijs_overleg OR (NOT (EXISTS ( SELECT 1
           FROM kittens k
          WHERE k.nest_id = n.id AND COALESCE(k.prijs, n.prijs) IS NOT NULL)) AND (EXISTS ( SELECT 1
           FROM kittens k
          WHERE k.nest_id = n.id AND k.prijs_overleg))) AS prijs_overleg,
    aangemaakt_op,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id))::integer AS kittens,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.status = 'vrij'::text))::integer AS vrij,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.status = 'optie'::text))::integer AS optie,
    COALESCE(( SELECT f.storage_path
           FROM nest_photos f
          WHERE f.nest_id = n.id
          ORDER BY f.volgorde
         LIMIT 1), ( SELECT kp.storage_path
           FROM kitten_photos kp
             JOIN kittens k ON k.id = kp.kitten_id
          WHERE k.nest_id = n.id
          ORDER BY k.volgorde, kp.volgorde
         LIMIT 1), moeder_foto) AS foto,
    soort,
        CASE
            WHEN soort = 'vondeling'::text THEN NULL::text
            WHEN stamboom IS TRUE AND NULLIF(TRIM(BOTH FROM stamboom_organisatie), ''::text) IS NOT NULL AND NULLIF(TRIM(BOTH FROM cattery), ''::text) IS NOT NULL AND NULLIF(TRIM(BOTH FROM vader_naam), ''::text) IS NOT NULL THEN 'fokker'::text
            ELSE 'particulier'::text
        END AS verkoper,
    verkoper_naam,
    ( SELECT p.is_opvang
           FROM profielen p
          WHERE p.owner_id = n.owner_id AND p.zichtbaar) AS is_opvang,
    ( SELECT min(x.aangemaakt_op) AS min
           FROM nests x
          WHERE x.owner_id = n.owner_id AND x.verwijderd_op IS NULL) AS lid_sinds,
    ARRAY( SELECT x.pad
           FROM ( SELECT f.storage_path AS pad,
                    0 AS groep,
                    f.volgorde AS o1,
                    0 AS o2
                   FROM nest_photos f
                  WHERE f.nest_id = n.id
                UNION ALL
                 SELECT kf.pad,
                    kf.groep,
                    kf.o1,
                    kf.o2
                   FROM ( SELECT DISTINCT ON (k.id) kp.storage_path AS pad,
                            1 AS groep,
                            k.volgorde AS o1,
                            kp.volgorde AS o2
                           FROM kitten_photos kp
                             JOIN kittens k ON k.id = kp.kitten_id
                          WHERE k.nest_id = n.id
                          ORDER BY k.id, kp.volgorde) kf) x
          ORDER BY x.groep, x.o1, x.o2
         LIMIT 6) AS fotos,
    (EXISTS ( SELECT 1
           FROM catteries_gecontroleerd g
          WHERE g.owner_id = n.owner_id AND lower(TRIM(BOTH FROM g.cattery)) = lower(TRIM(BOTH FROM n.cattery)))) AS cattery_gecontroleerd,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.status = 'vrij'::text AND k.geslacht = 'kater'::text))::integer AS vrij_katers,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.status = 'vrij'::text AND k.geslacht = 'poes'::text))::integer AS vrij_poezen,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.geslacht = 'kater'::text))::integer AS katers,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.geslacht = 'poes'::text))::integer AS poezen,
    NOT (nestje_kittens_nog_niet_verplicht(geboortedatum, aangemaakt_op) OR (EXISTS ( SELECT 1
           FROM kittens k
          WHERE k.nest_id = n.id AND (k.status = ANY (ARRAY['vrij'::text, 'optie'::text]))))) AS verhuisd,
    NOT (EXISTS ( SELECT 1
           FROM kittens k
          WHERE k.nest_id = n.id AND k.status <> 'verhuisd'::text)) AS alle_verhuisd,
    ARRAY( SELECT DISTINCT ok.ras
           FROM openbare_kittens ok
          WHERE ok.nest_id = n.id AND ok.ras IS NOT NULL
          ORDER BY ok.ras) AS kitten_rassen,
    (( SELECT count(*) AS count
           FROM kittens k
          WHERE k.nest_id = n.id AND k.status = 'vrij'::text AND k.samen_soort = 'alleen'::text
            AND (EXISTS ( SELECT 1
                   FROM kittens m
                  WHERE m.nest_id = n.id AND m.samen_groep = k.samen_groep AND m.id <> k.id))))::integer AS samen_vrij,
    ARRAY( SELECT k.vacht
           FROM kittens k
          WHERE k.nest_id = n.id AND NULLIF(TRIM(BOTH FROM k.vacht), ''::text) IS NOT NULL
          ORDER BY k.volgorde) AS kitten_vachten,
    COALESCE(uitgelicht_tot > now(), false) AS uitgelicht
   FROM nests n
  WHERE in_overzicht AND verwijderd_op IS NULL AND controle_status = 'goedgekeurd'::text AND NOT verborgen AND NOT afgerond
    AND nestje_vrijgegeven(id)
    AND (nestje_kittens_nog_niet_verplicht(geboortedatum, aangemaakt_op)
      OR (EXISTS ( SELECT 1
           FROM kittens k
          WHERE k.nest_id = n.id AND (k.status = ANY (ARRAY['vrij'::text, 'optie'::text]))))
      OR ((geboortedatum >= CURRENT_DATE - 183
           OR (soort = 'herplaatsing'::text AND aangemaakt_op >= CURRENT_DATE - 183)) AND (EXISTS ( SELECT 1
           FROM kittens k
          WHERE k.nest_id = n.id))));
