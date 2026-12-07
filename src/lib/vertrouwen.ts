import type { Nest } from '@/lib/types';

export type VertrouwenVeld =
  | 'dierenarts' | 'enting1' | 'enting2' | 'ontwormd' | 'ontvlooid' | 'gechipt' | 'paspoort' | 'gecastreerd'
  | 'stamboom_papieren' | 'koopovereenkomst' | 'gesocialiseerd' | 'ouders_te_zien' | 'bezoek_mogelijk' | 'niet_voor_fok';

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
  ['stamboom_papieren', 'Stamboompapieren gaan mee'],
  ['niet_voor_fok', 'Niet bestemd voor de fok'],
];

/**
 * Zelfde velden als VERTROUWEN_NEST, maar met een tekst die past bij een herplaatsing: er is geen
 * nestje met een moeder, maar één kitten dat al los van zijn geboortenestje woont.
 */
export const VERTROUWEN_HERPLAATSING: [VertrouwenVeld, string][] = [
  ['ouders_te_zien', 'Je ziet bij wie het kitten nu woont'],
  ['bezoek_mogelijk', 'Je kunt eerst komen kijken of videobellen'],
  ['gesocialiseerd', 'Opgegroeid in huis, gewend aan mensen'],
  ['koopovereenkomst', 'Met koopovereenkomst'],
  ['stamboom_papieren', 'Stamboompapieren gaan mee'],
  ['niet_voor_fok', 'Niet bestemd voor de fok'],
];

export const ALLE_VELDEN = [...GEZONDHEID_NEST, ...VERTROUWEN_NEST].map(([v]) => v);

/** Gechipt en minstens de 1e enting aangevinkt? Aanbevolen, niet verplicht: zonder krijgt de verkoper bij Verhuisd alleen een vriendelijke vraag. */
export const magVerhuizen = (n: Pick<Nest, 'gechipt' | 'enting1'>) => Boolean(n.gechipt && n.enting1);
