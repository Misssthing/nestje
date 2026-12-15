import type { TestMetBewijs } from '@/lib/testen';

/**
 * Dekkaters (10 dec 2026). Alleen voor catteries die Nestje zelf heeft gecontroleerd, en alleen op de
 * catterypagina (/van/<slug>), nooit als losse advertentie in het overzicht.
 * Sinds 15 dec 2026 zijn de bewijzen (stamboom, testuitslagen) optioneel. "✓ bekeken door Nestje" staat alleen bij
 * wat Nestje echt met bewijs heeft bekeken. Zie supabase/migrations/20261210160000_dekkaters.sql en
 * 20261215120000_dekkater_bewijs_optioneel.sql.
 */

export const MAX_DEKKATERS = 6;

/** Map in de buckets voor foto's en bewijzen van deze verkoper. */
export const katerMap = (ownerId: string) => `kater/${ownerId}`;

export type Dekkater = {
  id: string;
  owner_id: string;
  naam: string;
  ras: string;
  kleur: string | null;
  geboortedatum: string | null;
  foto: string | null;
  stamboom_organisatie: string | null;
  stamboomnummer: string | null;
  stamboom_bewijs: string | null;
  stamboom_bekeken_op: string | null;
  testen: TestMetBewijs[];
  omschrijving: string | null;
  voorwaarden: string | null;
  whatsapp_nummer: string | null;
  actief: boolean;
  controle_status: 'wacht' | 'goedgekeurd' | 'aanpassen';
  controle_reden: string | null;
  gecontroleerd_op: string | null;
  aangemaakt_op: string;
};

/** Zoals de openbare view hem geeft: zonder bewijzen en zonder nummer. */
export type OpenbareDekkater = {
  id: string;
  profiel_slug: string;
  naam: string;
  ras: string;
  kleur: string | null;
  geboortedatum: string | null;
  foto: string | null;
  stamboom_organisatie: string | null;
  /** Heeft Nestje een bewijs van de stamboom bekeken? */
  stamboom_bekeken: boolean;
  omschrijving: string | null;
  voorwaarden: string | null;
  whatsapp: boolean;
  testen: { test: string; uitslag: string; datum?: string; link?: string; bekeken?: boolean }[];
};

/**
 * Wat er nog mist voordat Nestje een dekkater kan bekijken. Leeg = compleet.
 * Stamboomgegevens, testuitslagen en bewijzen zijn optioneel (besluit 15 dec 2026).
 */
export function katerMist(k: Pick<Dekkater, 'naam' | 'ras' | 'foto'>) {
  return [
    !k.naam.trim() ? 'naam' : '',
    !k.ras.trim() ? 'ras' : '',
    !k.foto ? 'foto' : '',
  ].filter(Boolean);
}

/** Leeftijd in jaren, voor op de kaart ("4 jaar"). */
export function katerLeeftijd(geboortedatum: string | null) {
  if (!geboortedatum) return '';
  const jaren = Math.floor((Date.now() - new Date(geboortedatum).getTime()) / (365.25 * 864e5));
  return jaren >= 1 ? `${jaren} jaar` : 'jonger dan 1 jaar';
}
