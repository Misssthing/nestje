export type Auteur = {
  /** Korte sleutel, gebruikt in src/lib/kenniscentrum.ts */
  id: string;
  naam: string;
  /** Eén regel onder de naam, bijvoorbeeld "Oprichter van Nestje" */
  rol: string;
  /** Korte, eerlijke bio voor het blok "Over de schrijver" onderaan elk artikel */
  bio: string;
  /** Foto in /public */
  foto: string;
  /** Pagina over deze persoon op Nestje (auteurspagina) */
  pagina: string;
  /**
   * Profielen elders (LinkedIn, Instagram, ...). Google gebruikt deze om de persoon te herkennen.
   * Alleen echte, openbare profielen invullen. Leeg laten mag.
   */
  sameAs: string[];
};

/**
 * Schrijvers van de kenniscentrum-artikelen (uitbreiding auteurs). Een nieuwe schrijver of
 * nakijker (bijvoorbeeld een fokker of dierenarts) toevoegen: één blok hieronder, en de id
 * gebruiken in src/lib/kenniscentrum.ts.
 */
export const AUTEURS: Record<string, Auteur> = {
  lisette: {
    id: 'lisette',
    naam: 'Lisette',
    rol: 'Oprichter van Nestje',
    bio: 'Lisette is de oprichter van Nestje, het platform voor eerlijk en verantwoord kittens verkopen. Ze controleert elk nieuw nestje met de hand voordat het online komt.',
    foto: '/lisette-over-nestje.jpg',
    pagina: '/over',
    sameAs: [],
  },
};
