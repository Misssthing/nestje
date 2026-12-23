/**
 * Catteryprofiel zonder nestje (10 dec 2026). Een cattery zonder (goedgekeurd) nestje met stamboom kan alvast een
 * catteryprofiel maken. Pas na controle door Nestje staat de cattery op /catteries.
 * Zie supabase/migrations/20261210180000_cattery_zonder_nestje.sql.
 */

export const MAX_CATTERY_RASSEN = 6;

/** Map in de bucket stamboombewijs voor het bewijs van inschrijving van deze verkoper. */
export const catteryMap = (ownerId: string) => `cattery/${ownerId}`;

export type CatteryProfiel = {
  owner_id: string;
  cattery: string;
  stamboom_organisatie: string | null;
  provincie: string | null;
  woonplaats: string | null;
  rassen: string[];
  bewijs: string | null;
  /** Foto voor de catterykaart (openbare fotobucket, map cattery/<owner_id>/). */
  foto: string | null;
  /** Voor de WhatsApp-knop op de catterypagina; staat nooit in de pagina zelf (zie whatsapp_cattery). */
  whatsapp_nummer: string | null;
  controle_status: 'wacht' | 'goedgekeurd' | 'aanpassen';
  controle_reden: string | null;
  gecontroleerd_op: string | null;
  aangemaakt_op: string;
};

/**
 * Wat we al van de cattery van deze verkoper weten, om bij een (nieuw) nestje met stamboom vooraf in te vullen
 * (23 dec 2026). Komt uit het catteryprofiel, of anders uit het laatste nestje met stamboom.
 */
export type CatteryBekend = {
  cattery: string;
  stamboom_organisatie: string;
  /** Catterynaam die Nestje heeft gecontroleerd, leeg als dat nog niet is gebeurd. */
  gecontroleerd: string;
};

/** Zelfde vergelijking als in de database: hoofdletters en spaties eromheen tellen niet mee. */
export const zelfdeCattery = (a: string, b: string) => Boolean(a.trim()) && a.trim().toLowerCase() === b.trim().toLowerCase();

/** Wat het catteryformulier al weet uit de nestjes met stamboom van deze verkoper (23 dec 2026). */
export type CatteryUitNestje = {
  /** Vooraf in te vullen gegevens; null als er geen nestje met stamboom is. */
  voorstel: {
    moeder: string;
    cattery: string;
    stamboom_organisatie: string;
    woonplaats: string;
    provincie: string;
    whatsapp_nummer: string | null;
    rassen: string[];
  } | null;
  /** Catterynaam waarvan Nestje het bewijs van inschrijving al heeft gezien (label "Cattery gecontroleerd"). */
  gecontroleerd: string | null;
  /** Staat de cattery al bij Catteries dankzij een goedgekeurd nestje? */
  viaNestje: boolean;
};

type StamboomNest = {
  soort?: string | null; stamboom?: boolean | null; cattery?: string | null; stamboom_organisatie?: string | null;
  vader_naam?: string | null; controle_status?: string | null; verborgen?: boolean | null;
};

/** Zelfde eisen als de view openbare_catteries. */
export const nestjeBijCatteries = (n: StamboomNest) =>
  n.soort === 'eigen' && n.stamboom === true && n.controle_status === 'goedgekeurd' && !n.verborgen &&
  Boolean(n.cattery?.trim() && n.stamboom_organisatie?.trim() && n.vader_naam?.trim());

/**
 * Wat er nog mist voordat Nestje het catteryprofiel kan bekijken. Leeg = compleet. Een bewijs van inschrijving hoort
 * hier bewust niet bij (besluit 23 dec 2026): net als bij een nestje alleen nodig als Nestje erom vraagt, of voor
 * het label "Cattery gecontroleerd".
 */
export function catteryMist(c: Pick<CatteryProfiel, 'cattery' | 'stamboom_organisatie' | 'provincie' | 'woonplaats' | 'rassen'>) {
  return [
    !c.cattery.trim() ? 'catterynaam' : '',
    !c.stamboom_organisatie?.trim() ? 'vereniging' : '',
    !c.woonplaats?.trim() ? 'woonplaats' : '',
    !c.provincie ? 'provincie' : '',
    c.rassen.length === 0 ? 'minstens één ras' : '',
  ].filter(Boolean);
}

/** Korte status voor de verkoper (beheer). */
export function catteryStatus(c: CatteryProfiel, viaNestje = false) {
  const mist = catteryMist(c);
  if (c.controle_status === 'goedgekeurd') return { tekst: '✓ Staat bij Catteries', klasse: 'aan' };
  if (c.controle_status === 'aanpassen') return { tekst: 'Nestje vraagt een aanpassing', klasse: 'let' };
  if (mist.length) return { tekst: `Nog niet compleet: ${mist.join(', ')}`, klasse: 'let' };
  // Met een goedgekeurd nestje staat de cattery al in de lijst.
  if (viaNestje) return { tekst: '✓ Staat bij Catteries via je nestje', klasse: 'aan' };
  return { tekst: 'In controle bij Nestje. Je krijgt een mail zodra we hebben gekeken.', klasse: '' };
}
