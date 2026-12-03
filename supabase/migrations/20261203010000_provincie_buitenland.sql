-- Nestje, uitbreiding 47: "Spanje" en "Overig buitenland" toevoegen aan de toegestane waarden
-- voor nests.provincie. Een buitenlandse opvang/herplaatsing (bijv. Esther/Manos Amigas) kon
-- tot nu toe geen geldige "provincie" kiezen en dus "In het overzicht" niet aanzetten.
-- Uitvoeren in Supabase -> SQL Editor: alles plakken en één keer op Run drukken.

alter table public.nests drop constraint if exists nests_provincie_check;
alter table public.nests add constraint nests_provincie_check check (
  provincie is null or provincie in (
    'Drenthe', 'Flevoland', 'Friesland', 'Gelderland', 'Groningen', 'Limburg',
    'Noord-Brabant', 'Noord-Holland', 'Overijssel', 'Utrecht', 'Zeeland', 'Zuid-Holland', 'België',
    'Spanje', 'Overig buitenland'
  )
);
