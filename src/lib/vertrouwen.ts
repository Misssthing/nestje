import { dierWoord } from '@/lib/nest';
import type { Nest } from '@/lib/types';

export type VertrouwenVeld =
  | 'dierenarts' | 'enting1' | 'enting2' | 'ontwormd' | 'ontvlooid' | 'gechipt' | 'paspoort' | 'gecastreerd'
  | 'stamboom_papieren' | 'koopovereenkomst' | 'gesocialiseerd' | 'ouders_te_zien' | 'bezoek_mogelijk' | 'niet_voor_fok'
  | 'castratie_afspraak';

/** Gezondheid: hangt af van "al gedaan" of "bij verhuizing" */
export const GEZONDHEID_NEST: [VertrouwenVeld, string][] = [
  ['dierenarts', 'Gezondheidscheck bij de dierenarts'],
  ['enting1', '1e enting'],
  ['enting2', '2e enting'],
  ['ontwormd', 'Ontwormd'],
  ['ontvlooid', 'Ontvlooid'],
  ['gechipt', 'Gechipt'],
  ['paspoort', 'Europees dierenpaspoort'],
  ['gecastreerd', 'Gecastreerd of gesteriliseerd'],
];

/** Vertrouwen en kennismaken */
export const VERTROUWEN_NEST: [VertrouwenVeld, string][] = [
  ['ouders_te_zien', 'De moeder is te zien'],
  ['bezoek_mogelijk', 'Je kunt eerst komen kijken of videobellen'],
  ['gesocialiseerd', 'Opgegroeid in huis, gewend aan mensen'],
  ['koopovereenkomst', 'Met koopovereenkomst'],
  ['castratie_afspraak', 'Afspraak over castreren of steriliseren in de koopovereenkomst'],
  ['stamboom_papieren', 'Stamboompapieren gaan mee'],
  ['niet_voor_fok', 'Niet bestemd voor de fok'],
];

/**
 * Zelfde velden als VERTROUWEN_NEST, maar met een tekst die past bij een herplaatsing: er is geen
 * nestje met een moeder, maar een kitten of volwassen kat die al los van het geboortenestje woont.
 */
export const vertrouwenHerplaatsing = (kat: boolean, aantal = 1): [VertrouwenVeld, string][] => [
  ['ouders_te_zien', aantal > 1 ? `Je ziet bij wie de ${dierWoord(kat, aantal)} nu wonen` : `Je ziet bij wie ${kat ? 'de kat' : 'het kitten'} nu woont`],
  ['bezoek_mogelijk', 'Je kunt eerst komen kijken of videobellen'],
  ['gesocialiseerd', 'Opgegroeid in huis, gewend aan mensen'],
  ['koopovereenkomst', 'Met koopovereenkomst'],
  ['castratie_afspraak', 'Afspraak over castreren of steriliseren in de koopovereenkomst'],
  ['stamboom_papieren', 'Stamboompapieren gaan mee'],
  ['niet_voor_fok', 'Niet bestemd voor de fok'],
];

export const ALLE_VELDEN = [...GEZONDHEID_NEST, ...VERTROUWEN_NEST].map(([v]) => v);

/** De afspraak over castreren is overbodig als de kittens al gecastreerd of gesteriliseerd verhuizen. */
export const toonCastratieAfspraak = (n: { gecastreerd?: boolean }) => !n.gecastreerd;

/** Gechipt en minstens de 1e enting aangevinkt? Aanbevolen, niet verplicht: zonder krijgt de verkoper bij Verhuisd alleen een vriendelijke vraag. */
export const magVerhuizen = (n: Pick<Nest, 'gechipt' | 'enting1'>) => Boolean(n.gechipt && n.enting1);
