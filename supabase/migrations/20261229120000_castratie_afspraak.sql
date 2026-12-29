-- 29 dec 2026: vinkje "Afspraak over castreren of steriliseren in de koopovereenkomst".
-- Staat bij bestaande nestjes uit; de verkoper vinkt het zelf aan. Veilig om vaker te draaien.

alter table public.nests add column if not exists castratie_afspraak boolean not null default false;

-- Openbare view: zelfde als voorheen, met de nieuwe kolom achteraan.
create or replace view public.openbare_nesten with (security_invoker=false) as
 SELECT id,
    slug,
    moeder_naam,
    woonplaats,
    geboortedatum,
    verhuisleeftijd_weken,
    prijs,
    prijs_overleg,
    herplaatsing_verhaal,
    over_moeder,
    (whatsapp_nummer IS NOT NULL) AS heeft_whatsapp,
    vader_naam,
    over_vader,
    nestje_ras_openbaar(moeder_ras, stamboom, ((stamboom IS TRUE) AND nestje_stamboom_compleet(soort, stamboom_organisatie, cattery, vader_naam))) AS moeder_ras,
    nestje_ras_openbaar(vader_ras, stamboom, ((stamboom IS TRUE) AND nestje_stamboom_compleet(soort, stamboom_organisatie, cattery, vader_naam))) AS vader_ras,
    vermoedelijk_ras,
        CASE
            WHEN ((stamboom IS TRUE) AND (NOT nestje_stamboom_compleet(soort, stamboom_organisatie, cattery, vader_naam))) THEN NULL::boolean
            ELSE stamboom
        END AS stamboom,
    ouders_getest,
    ouders_test_info,
    moeder_gewicht,
    vader_gewicht,
    moeder_foto,
    vader_foto,
    afgerond,
    gezondheid_bij_verhuizing,
    geboortedatum_geschat,
    soort,
    stamboom_organisatie,
    cattery,
    moeder_testen,
    vader_testen,
    ( SELECT min(x.aangemaakt_op) AS min
           FROM nests x
          WHERE ((x.owner_id = n.owner_id) AND (x.verwijderd_op IS NULL))) AS lid_sinds,
    dierenarts,
    enting1,
    enting2,
    ontwormd,
    ontvlooid,
    gechipt,
    paspoort,
    stamboom_papieren,
    koopovereenkomst,
    gesocialiseerd,
    ouders_te_zien,
    bezoek_mogelijk,
    gecastreerd,
    (EXISTS ( SELECT 1
           FROM catteries_gecontroleerd g
          WHERE ((g.owner_id = n.owner_id) AND (lower(TRIM(BOTH FROM g.cattery)) = lower(TRIM(BOTH FROM n.cattery)))))) AS cattery_gecontroleerd,
    bijzonderheden,
    verkoper_naam,
    niet_voor_fok,
    nestje_vrijgegeven(id) AS vrijgegeven,
    verkoper_tekst,
    herplaatsing_reden,
    castratie_afspraak
   FROM nests n
  WHERE (verwijderd_op IS NULL);

notify pgrst, 'reload schema';
