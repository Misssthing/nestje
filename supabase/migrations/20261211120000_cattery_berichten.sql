-- "Stuur een bericht" op de catterypagina (11 dec 2026).
-- Een koper vult naam, e-mailadres en een bericht in; Nestje mailt dat naar het e-mailadres van de cattery,
-- met het adres van de koper als antwoordadres. Deze tabel houdt alleen bij hoeveel berichten er zijn
-- verstuurd (tegen spam): per afzender en per cattery een maximum per dag. De inhoud van het bericht wordt
-- niet bewaard, en van de afzender alleen een hash van het e-mailadres.
-- Alleen de server (service-sleutel) leest en schrijft hierin: RLS aan, zonder regels voor anon/authenticated.

create table if not exists public.cattery_berichten (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  afzender_hash text not null,
  aangemaakt_op timestamp with time zone not null default now()
);

create index if not exists cattery_berichten_owner_idx on public.cattery_berichten (owner_id, aangemaakt_op desc);
create index if not exists cattery_berichten_afzender_idx on public.cattery_berichten (afzender_hash, aangemaakt_op desc);

alter table public.cattery_berichten enable row level security;
