-- Controle-archief: genegeerde nestjes waar de verkoper niets meer mee doet, uit de controlepagina.
-- Telt alleen zolang de verkoper niets heeft aangepast (zelfde regel als aanpassen_genegeerd_op:
-- een nieuwere ter_controle_op haalt het nestje vanzelf weer terug in de lijst).
alter table public.nests add column if not exists controle_gearchiveerd_op timestamptz;
