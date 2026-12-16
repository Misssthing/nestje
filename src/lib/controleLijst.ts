import type { SupabaseClient } from '@supabase/supabase-js';
import { ARCHIEF_NA_DAGEN, gearchiveerdActief, genegeerdActief, klaarVoorControle, wachtOpStamboom } from '@/lib/controle';

/** De velden die nodig zijn om te bepalen in welke controlelijst een nestje hoort. */
export type ControleBasis = {
  id: string; owner_id: string; slug: string; moeder_naam: string; woonplaats: string | null; provincie: string | null;
  soort: string; moeder_foto: string | null; in_overzicht: boolean; controle_status: string;
  ter_controle_op: string | null; gecontroleerd_op: string | null;
  aanpassen_genegeerd_op: string | null; controle_gearchiveerd_op: string | null;
  stamboom: boolean | null; stamboom_organisatie: string | null; cattery: string | null; vader_naam: string | null;
};

/**
 * Alle nestjes die op de controlepagina horen, verdeeld over de lijsten. Eén plek voor deze regels,
 * zodat de controlepagina, het blokje op het beheerscherm en de ochtendmail altijd hetzelfde tellen.
 *
 * Normaal alleen nestjes die voor het overzicht kiezen. Een nestje dat alleen een deelbare link is
 * hoeft normaal geen controle, behalve als het het allereerste nestje van die verkoper is: dat bekijken
 * we één keer. De link zelf werkt los daarvan al zodra het nestje compleet is (nestje_vrijgegeven).
 */
export async function controleLijsten<T extends ControleBasis>(db: SupabaseClient) {
  const { data } = await db
    .from('nests')
    .select('*')
    .eq('afgerond', false)
    .is('verwijderd_op', null)
    .in('controle_status', ['wacht', 'aanpassen'])
    .order('ter_controle_op', { ascending: true })
    .returns<T[]>();
  const kandidaten = data ?? [];

  const linkEigenaren = [...new Set(kandidaten.filter((r) => !r.in_overzicht).map((r) => r.owner_id))];
  const eersteNestjeEigenaren = new Set(
    (
      await Promise.all(
        linkEigenaren.map(async (owner_id) => {
          const { count } = await db.from('nests').select('id', { count: 'exact', head: true }).eq('owner_id', owner_id);
          return count === 1 ? owner_id : null;
        }),
      )
    ).filter((x): x is string => Boolean(x)),
  );
  const rijen = kandidaten.filter((r) => (r.in_overzicht || eersteNestjeEigenaren.has(r.owner_id)) && klaarVoorControle(r));

  const archief = rijen
    .filter((r) => gearchiveerdActief(r))
    .sort((a, b) => (b.controle_gearchiveerd_op ?? '').localeCompare(a.controle_gearchiveerd_op ?? ''));
  const actief = rijen.filter((r) => !gearchiveerdActief(r));
  // Stamboom op Ja maar nog niet compleet: eerst de verkoper (checklist met ster), dan pas Nestje.
  // Staat apart, telt niet mee in het aantal op het beheerscherm en niet in de ochtendmail.
  const wachtOpVerkoper = actief.filter((r) => r.controle_status === 'wacht' && !genegeerdActief(r) && wachtOpStamboom(r));
  const wachtend = actief.filter((r) => r.controle_status === 'wacht' && !genegeerdActief(r) && !wachtOpStamboom(r));
  const afgekeurd = actief
    .filter((r) => r.controle_status === 'aanpassen' && !genegeerdActief(r))
    .sort((a, b) => (a.gecontroleerd_op ?? '').localeCompare(b.gecontroleerd_op ?? ''));
  // Wie het langst niets heeft aangepast bovenaan: dat zijn de eerste kandidaten voor het archief.
  const genegeerd = actief
    .filter((r) => genegeerdActief(r))
    .sort((a, b) => laatsteWijziging(a).localeCompare(laatsteWijziging(b)));

  return { wachtend, wachtOpVerkoper, afgekeurd, genegeerd, archief };
}

/** Laatste moment dat de verkoper iets aanpaste dat opnieuw controle nodig had (of het aanmaken). */
export const laatsteWijziging = (r: Pick<ControleBasis, 'ter_controle_op'> & { aangemaakt_op?: string }) =>
  r.ter_controle_op ?? r.aangemaakt_op ?? '';

/** Hele dagen tussen een tijdstip en nu (nooit negatief). */
export const dagenGeleden = (iso: string | null | undefined) =>
  iso ? Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 864e5)) : 0;

/**
 * Dagelijks (cron): nestjes die al ARCHIEF_NA_DAGEN dagen "voorlopig genegeerd" zijn zonder dat de
 * verkoper iets aanpaste, gaan vanzelf naar het archief. Geeft het aantal terug.
 */
export async function genegeerdeNaarArchief(db: SupabaseClient) {
  const { genegeerd } = await controleLijsten(db);
  const grens = Date.now() - ARCHIEF_NA_DAGEN * 864e5;
  const ids = genegeerd
    .filter((r) => r.aanpassen_genegeerd_op && new Date(r.aanpassen_genegeerd_op).getTime() <= grens)
    .map((r) => r.id);
  if (!ids.length) return 0;
  await db.from('nests').update({ controle_gearchiveerd_op: new Date().toISOString() }).in('id', ids);
  return ids.length;
}
