import { dagenOud } from '@/lib/nest';
import type { BinnenBuiten, Kitten, KanMet, KanMetKinderen } from '@/lib/types';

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
/** Bij kinderen ook "Vanaf 12 jaar" (18 dec 2026). */
export const KAN_MET_KINDEREN: [KanMetKinderen, string][] = [
  ['ja', 'Ja'],
  ['vanaf12', 'Vanaf 12 jaar'],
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
export function kanMetTekst(wie: string, w: KanMetKinderen | null | undefined) {
  if (!w) return '';
  if (w === 'vanaf12') return `Met ${wie} vanaf 12 jaar`;
  return w === 'ja' ? `Kan met ${wie}` : w === 'nee' ? `Niet met ${wie}` : `Met ${wie}: onbekend`;
}

/** Is één van de dieren oud genoeg om gecastreerd te zijn? `geboortes` = ISO-datums. */
export const castratieVerwacht = (geboortes: string[]) => geboortes.some((d) => d && dagenOud(d) >= CASTRATIE_VANAF_DAGEN);

/**
 * Herplaatsing dieper (17 dec 2026). De sleutels staan ook in de CHECK-constraints van de SQL
 * (migratie 20261217120000): wijzig ze daar mee.
 */

/** Vanaf deze datum is de reden (als keuze) nodig voor het overzicht. Oudere herplaatsingen houden het verhaal als reden. */
export const REDEN_VERPLICHT_VANAF = '2026-12-18T00:00:00Z';
export const redenVerplicht = (n: { aangemaakt_op?: string | null }) =>
  !n.aangemaakt_op || Date.parse(n.aangemaakt_op) >= Date.parse(REDEN_VERPLICHT_VANAF);

export const HERPLAATSING_REDENEN: [string, string][] = [
  ['allergie', 'Allergie'],
  ['verhuizing', 'Verhuizing'],
  ['gezin', 'Veranderde gezinssituatie (baby, scheiding)'],
  ['gezondheid', 'Ziekte of opname van de eigenaar'],
  ['overleden', 'Eigenaar overleden'],
  ['tijd', 'Te weinig tijd (werk, studie)'],
  ['andere_dieren', 'Gaat niet samen met andere dieren in huis'],
  ['gedrag', 'Gedrag past niet in deze situatie'],
  ['opgevangen', 'Opgevangen, zoekt een vast thuis'],
  ['anders', 'Anders'],
];
export const redenLabel = (r: string | null | undefined) => HERPLAATSING_REDENEN.find(([w]) => w === r)?.[1] ?? '';

export const MAX_KARAKTER = 4;
export const KARAKTER: [string, string][] = [
  ['aanhankelijk', 'Aanhankelijk'],
  ['knuffelaar', 'Knuffelaar'],
  ['speels', 'Speels'],
  ['actief', 'Actief'],
  ['rustig', 'Rustig'],
  ['nieuwsgierig', 'Nieuwsgierig'],
  ['verlegen', 'Verlegen'],
  ['zelfstandig', 'Zelfstandig'],
  ['eigenwijs', 'Eigenwijs'],
  ['kletskous', 'Kletskous'],
];

/** [waarde, knop in beheer, tekst op de pagina] */
export const ZINDELIJK: [string, string, string][] = [
  ['ja', 'Altijd', 'Altijd'],
  ['meestal', 'Meestal', 'Meestal, bij stress niet altijd'],
  ['nee', 'Nee', 'Nee'],
];
export const NIEUWE_MENSEN: [string, string, string][] = [
  ['nieuwsgierig', 'Komt kijken', 'Komt meteen kijken'],
  ['afwachtend', 'Afwachtend', 'Afwachtend, heeft even tijd nodig'],
  ['verstopt', 'Verstopt zich', 'Verstopt zich eerst'],
];
export const JA_NEE: [string, string][] = [
  ['ja', 'Ja'],
  ['nee', 'Nee'],
];

export const THUIS_NODIG: [string, string][] = [
  ['naar_buiten', 'Vrij naar buiten'],
  ['afgeschermde_tuin', 'Afgeschermde tuin of balkon'],
  ['enige_kat', 'Enige kat in huis'],
  ['maatje', 'Een andere kat als maatje'],
  ['vaak_thuis', 'Vaak iemand thuis'],
  ['ervaring', 'Baasje met kattenervaring'],
  ['rustig_huis', 'Rustig huishouden'],
];
export const PAST_NIET: [string, string][] = [
  ['jonge_kinderen', 'Jonge kinderen'],
  ['druk_huis', 'Druk huishouden'],
  ['hele_dag_alleen', 'Hele dagen alleen'],
  ['drukke_weg', 'Woning aan een drukke weg'],
  ['geen_buitenruimte', 'Woning zonder tuin of balkon'],
];

export const labelsVan = (lijst: [string, string][], waarden: string[] | null | undefined) =>
  (waarden ?? []).map((w) => lijst.find(([k]) => k === w)?.[1]).filter((l): l is string => Boolean(l));

type KenmerkVelden = Pick<
  Kitten,
  'binnen_buiten' | 'met_katten' | 'met_honden' | 'met_kinderen' | 'zindelijk' | 'alleen_thuis' | 'nieuwe_mensen' | 'bang_dierenarts' | 'medicijnen' | 'speciaal_voer'
>;
const kanMetKort = (w: KanMet | null | undefined) => (w === 'ja' ? 'Ja' : w === 'nee' ? 'Nee' : w === 'onbekend' ? 'Weet de eigenaar niet' : '');
const derde = (lijst: [string, string, string][], w: string | null | undefined) => lijst.find(([k]) => k === w)?.[2] ?? '';

/** De kenmerkenlijst voor de nestjespagina: [vraag, antwoord]. Niet ingevulde vragen vallen weg. */
export function kenmerken(k: KenmerkVelden): [string, string][] {
  const rijen: [string, string][] = [
    ['Binnen of buiten', BINNEN_BUITEN.find(([w]) => w === k.binnen_buiten)?.[2] ?? ''],
    ['Met andere katten', kanMetKort(k.met_katten)],
    ['Met honden', kanMetKort(k.met_honden)],
    ['Met kinderen', k.met_kinderen === 'vanaf12' ? 'Vanaf 12 jaar' : kanMetKort(k.met_kinderen)],
    ['Zindelijk', derde(ZINDELIJK, k.zindelijk)],
    ['Kan alleen thuis zijn', kanMetKort(k.alleen_thuis)],
    ['Bij nieuwe mensen', derde(NIEUWE_MENSEN, k.nieuwe_mensen)],
    ['Bang bij de dierenarts', kanMetKort(k.bang_dierenarts)],
    ['Gebruikt medicijnen', k.medicijnen === 'ja' ? 'Ja' : k.medicijnen === 'nee' ? 'Nee' : ''],
    ['Speciaal voer', k.speciaal_voer === 'ja' ? 'Ja' : k.speciaal_voer === 'nee' ? 'Nee' : ''],
  ];
  return rijen.filter(([, a]) => a);
}
