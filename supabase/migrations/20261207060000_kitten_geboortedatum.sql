-- Herplaatsing met meerdere kittens: niet altijd op dezelfde dag geboren.
-- Eigen geboortedatum per kitten; leeg = de geboortedatum van de herplaatsing (nests.geboortedatum),
-- die bij meerdere kittens het oudste kitten volgt.
alter table public.kittens add column if not exists geboortedatum date;

-- Openbare view: kolom achteraan toevoegen (create or replace mag alleen kolommen achteraan bijzetten).
create or replace view public.openbare_kittens with (security_invoker=false) as
 SELECT id,
    nest_id,
    naam,
    geslacht,
    vacht,
    status,
    volgorde,
    omschrijving,
    gechipt,
    enting1,
    enting2,
    ontwormd,
    ontvlooid,
    dierenarts,
    hartjes,
    prijs,
    prijs_overleg,
    geboortedatum
   FROM kittens;
