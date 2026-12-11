-- WhatsApp-knop op de catterypagina (11 dec 2026).
-- Kopers konden een cattery vanaf /van/<slug> niet bereiken (alleen via een nestje of sociale links).
--   - Een catteryprofiel kan nu een eigen WhatsApp-nummer hebben (optioneel).
--   - Zonder eigen nummer gebruikt de knop het nummer van het nieuwste goedgekeurde nestje van die verkoper.
--   - Het nummer komt nooit in de pagina: contact loopt via de functie whatsapp_cattery (zelfde aanpak als
--     whatsapp_dekkater). Alleen voor catteries die openbaar in openbare_catteries staan.

alter table public.cattery_profielen add column if not exists whatsapp_nummer text;
alter table public.cattery_profielen drop constraint if exists cattery_profielen_whatsapp_check;
alter table public.cattery_profielen add constraint cattery_profielen_whatsapp_check
  CHECK (whatsapp_nummer IS NULL OR whatsapp_nummer ~ '^[1-9][0-9]{7,14}$');

create or replace function public.whatsapp_cattery(p_slug text)
returns table(nummer text, naam text)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
           (select cp.whatsapp_nummer from public.cattery_profielen cp where cp.owner_id = p.owner_id),
           (select n.whatsapp_nummer
              from public.nests n
             where n.owner_id = p.owner_id
               and n.whatsapp_nummer is not null
               and n.controle_status = 'goedgekeurd'
               and n.verwijderd_op is null
               and not n.verborgen
             order by (n.in_overzicht and not n.afgerond) desc, n.geboortedatum desc
             limit 1)
         ) as nummer,
         (select oc.cattery from public.openbare_catteries oc where oc.slug = p.slug limit 1) as naam
    from public.profielen p
   where p.slug = p_slug
     and p.zichtbaar
     and exists (select 1 from public.openbare_catteries oc where oc.slug = p.slug);
$$;

revoke execute on function public.whatsapp_cattery(text) from public;
grant execute on function public.whatsapp_cattery(text) to anon, authenticated;
