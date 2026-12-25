-- 25 dec 2026: ontbrekende kolom voor de adminmails (/api/controle/melden).
-- De code las nests.nieuw_gemeld_op, maar de kolom bestond niet: de hele query mislukte en er ging geen mail uit.
-- Bestaande nestjes krijgen meteen een datum (via de tijdelijke standaardwaarde, dus zonder triggers),
-- zodat er niet alsnog een infomail komt voor elk oud nestje met alleen een link.

alter table public.nests add column if not exists nieuw_gemeld_op timestamp with time zone default now();
alter table public.nests alter column nieuw_gemeld_op drop default;

notify pgrst, 'reload schema';
