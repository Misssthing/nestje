-- Herplaatsing (18 dec 2026): bij "Wat het nieuwe thuis nodig heeft" naast "Vrij naar buiten" ook
-- "Afgeschermde tuin of balkon" (veel asielen vragen dat), en bij "Kan met kinderen" ook "Vanaf 12 jaar".
-- Alleen de toegestane waarden uitbreiden.
alter table public.kittens drop constraint if exists kittens_thuis_nodig_check;
alter table public.kittens add constraint kittens_thuis_nodig_check CHECK (thuis_nodig IS NULL OR thuis_nodig <@ ARRAY['naar_buiten'::text, 'afgeschermde_tuin'::text, 'enige_kat'::text, 'maatje'::text, 'vaak_thuis'::text, 'ervaring'::text, 'rustig_huis'::text]);
alter table public.kittens drop constraint if exists kittens_met_kinderen_check;
alter table public.kittens add constraint kittens_met_kinderen_check CHECK (met_kinderen IS NULL OR met_kinderen = ANY (ARRAY['ja'::text, 'vanaf12'::text, 'nee'::text, 'onbekend'::text]));
