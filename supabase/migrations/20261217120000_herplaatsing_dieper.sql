-- Herplaatsing dieper (17 dec 2026): reden van herplaatsing als keuze (per herplaatsing) en per kat
-- karakter, praktische vragen en wat het nieuwe thuis nodig heeft of wat niet past. Alles optioneel in
-- de database; de app maakt de reden verplicht voor het overzicht bij herplaatsingen vanaf 18 dec 2026.
-- Bestaande herplaatsingen blijven zoals ze zijn.

alter table public.nests add column if not exists herplaatsing_reden text;
alter table public.nests drop constraint if exists nests_herplaatsing_reden_check;
alter table public.nests add constraint nests_herplaatsing_reden_check CHECK (herplaatsing_reden IS NULL OR herplaatsing_reden = ANY (ARRAY['allergie'::text, 'verhuizing'::text, 'gezin'::text, 'gezondheid'::text, 'overleden'::text, 'tijd'::text, 'andere_dieren'::text, 'gedrag'::text, 'opgevangen'::text, 'anders'::text]));

alter table public.kittens add column if not exists karakter text[];
alter table public.kittens add column if not exists zindelijk text;
alter table public.kittens add column if not exists alleen_thuis text;
alter table public.kittens add column if not exists nieuwe_mensen text;
alter table public.kittens add column if not exists bang_dierenarts text;
alter table public.kittens add column if not exists medicijnen text;
alter table public.kittens add column if not exists speciaal_voer text;
alter table public.kittens add column if not exists thuis_nodig text[];
alter table public.kittens add column if not exists past_niet text[];

alter table public.kittens drop constraint if exists kittens_karakter_check;
alter table public.kittens add constraint kittens_karakter_check CHECK (karakter IS NULL OR (cardinality(karakter) <= 4 AND karakter <@ ARRAY['aanhankelijk'::text, 'speels'::text, 'rustig'::text, 'nieuwsgierig'::text, 'verlegen'::text, 'zelfstandig'::text, 'kletskous'::text, 'actief'::text, 'eigenwijs'::text, 'knuffelaar'::text]));
alter table public.kittens drop constraint if exists kittens_zindelijk_check;
alter table public.kittens add constraint kittens_zindelijk_check CHECK (zindelijk IS NULL OR zindelijk = ANY (ARRAY['ja'::text, 'meestal'::text, 'nee'::text]));
alter table public.kittens drop constraint if exists kittens_alleen_thuis_check;
alter table public.kittens add constraint kittens_alleen_thuis_check CHECK (alleen_thuis IS NULL OR alleen_thuis = ANY (ARRAY['ja'::text, 'nee'::text, 'onbekend'::text]));
alter table public.kittens drop constraint if exists kittens_nieuwe_mensen_check;
alter table public.kittens add constraint kittens_nieuwe_mensen_check CHECK (nieuwe_mensen IS NULL OR nieuwe_mensen = ANY (ARRAY['nieuwsgierig'::text, 'afwachtend'::text, 'verstopt'::text]));
alter table public.kittens drop constraint if exists kittens_bang_dierenarts_check;
alter table public.kittens add constraint kittens_bang_dierenarts_check CHECK (bang_dierenarts IS NULL OR bang_dierenarts = ANY (ARRAY['ja'::text, 'nee'::text, 'onbekend'::text]));
alter table public.kittens drop constraint if exists kittens_medicijnen_check;
alter table public.kittens add constraint kittens_medicijnen_check CHECK (medicijnen IS NULL OR medicijnen = ANY (ARRAY['ja'::text, 'nee'::text]));
alter table public.kittens drop constraint if exists kittens_speciaal_voer_check;
alter table public.kittens add constraint kittens_speciaal_voer_check CHECK (speciaal_voer IS NULL OR speciaal_voer = ANY (ARRAY['ja'::text, 'nee'::text]));
alter table public.kittens drop constraint if exists kittens_thuis_nodig_check;
alter table public.kittens add constraint kittens_thuis_nodig_check CHECK (thuis_nodig IS NULL OR thuis_nodig <@ ARRAY['naar_buiten'::text, 'enige_kat'::text, 'maatje'::text, 'vaak_thuis'::text, 'ervaring'::text, 'rustig_huis'::text]);
alter table public.kittens drop constraint if exists kittens_past_niet_check;
alter table public.kittens add constraint kittens_past_niet_check CHECK (past_niet IS NULL OR past_niet <@ ARRAY['jonge_kinderen'::text, 'drukke_weg'::text, 'hele_dag_alleen'::text, 'druk_huis'::text, 'geen_buitenruimte'::text]);

-- Openbare views: de nieuwe kolommen achteraan toevoegen (create or replace mag alleen kolommen toevoegen aan het eind).
create or replace view public.openbare_kittens with (security_invoker = false) as
 SELECT k.id,
    k.nest_id,
    k.naam,
    k.geslacht,
    k.vacht,
    k.status,
    k.volgorde,
    k.omschrijving,
    k.gechipt,
    k.enting1,
    k.enting2,
    k.ontwormd,
    k.ontvlooid,
    k.dierenarts,
    k.hartjes,
    k.prijs,
    k.prijs_overleg,
    k.geboortedatum,
        CASE
            WHEN k.ras IS NOT NULL AND (
                 (n.stamboom IS TRUE AND nestje_stamboom_compleet(n.soort, n.stamboom_organisatie, n.cattery, n.vader_naam))
              OR (n.stamboom IS NOT TRUE AND NULLIF(TRIM(BOTH FROM n.vermoedelijk_ras), ''::text) IS NOT NULL))
            THEN k.ras
            ELSE NULL::text
        END AS ras,
    k.samen_groep,
    k.samen_soort,
    k.binnen_buiten,
    k.met_katten,
    k.met_honden,
    k.met_kinderen,
    k.gedrag,
    k.medisch,
    k.karakter,
    k.zindelijk,
    k.alleen_thuis,
    k.nieuwe_mensen,
    k.bang_dierenarts,
    k.medicijnen,
    k.speciaal_voer,
    k.thuis_nodig,
    k.past_niet
   FROM kittens k
     JOIN nests n ON n.id = k.nest_id;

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
    herplaatsing_reden
   FROM nests n
  WHERE (verwijderd_op IS NULL);
