-- Herinnering voor wie op Nestje begon maar niets aanmaakte (11 dec 2026).
-- Iemand die bij de eerste stap alleen een naam en link opsloeg (profiel), maar daarna geen nestje, herplaatsing
-- of catteryprofiel maakte, krijgt na 24 uur één keer een vriendelijke mail. Deze kolom onthoudt dat die mail
-- verstuurd is, zodat hij nooit vaker komt. Alleen de dagelijkse taak (service-sleutel) zet hem.

alter table public.profielen add column if not exists start_herinnerd_op timestamp with time zone;
