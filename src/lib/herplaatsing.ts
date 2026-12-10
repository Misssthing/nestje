import { dagenOud } from '@/lib/nest';
import type { BinnenBuiten, Kitten, KanMet } from '@/lib/types';

/**
 * Herplaatsing stap 2 (10 dec 2026): eerlijke informatie per kat, verplicht voor het overzicht bij
 * herplaatsingen die vanaf dit moment zijn aangemaakt. Oudere herplaatsingen houden de oude regels.
 */
export const EERLIJK_VERPLICHT_VANAF = '2026-12-10T00:00:00Z';
export const eerlijkVerplicht = (n: { aangemaakt_op?: string | null }) =>
  !n.aangemaakt_op || Date.parse(n.aangemaakt_op) >= Date.parse(EERLIJK_VERPLICHT_VANAF);

/** Vanaf deze leeftijd verwachten we castratie of sterilisatie. */
export const CASTRATIE_VANAF_DAGEN = 183;

/** Boven dit bedrag (prijs of richtbedrag) krijgt een herplaatsing een signaal op de controlepagina. */
export const HERPLAATSING_PRIJS_SIGNAAL = 250;

export const BINNEN_BUITEN: [BinnenBuiten, string, string][] = [
  ['binnen', 'Binnenkat', 'Binnenkat'],
  ['buiten', 'Wil naar buiten', 'Wil naar buiten'],
  ['beide', 'Allebei goed', 'Binnen of buiten, allebei goed'],
];
export const KAN_MET: [KanMet, string][] = [
  ['ja', 'Ja'],
  ['nee', 'Nee'],
  ['onbekend', 'Weet ik niet'],
];
export const KAN_MET_VELDEN = [
  ['met_katten', 'andere katten'],
  ['met_honden', 'honden'],
  ['met_kinderen', 'kinderen'],
] as const;

type EerlijkeVelden = Pick<Kitten, 'met_katten' | 'met_honden' | 'met_kinderen' | 'gedrag'>;
/** Zijn de vragen over andere dieren en kinderen beantwoord en is het gedrag beschreven? */
export const eerlijkCompleet = (k: EerlijkeVelden) =>
  Boolean(k.met_katten && k.met_honden && k.met_kinderen && k.gedrag?.trim());

/** "Kan met andere katten" / "Niet met honden" / "Met kinderen: onbekend" */
export function kanMetTekst(wie: string, w: KanMet | null | undefined) {
  if (!w) return '';
  return w === 'ja' ? `Kan met ${wie}` : w === 'nee' ? `Niet met ${wie}` : `Met ${wie}: onbekend`;
}

/** Is één van de dieren oud genoeg om gecastreerd te zijn? `geboortes` = ISO-datums. */
export const castratieVerwacht = (geboortes: string[]) => geboortes.some((d) => d && dagenOud(d) >= CASTRATIE_VANAF_DAGEN);
