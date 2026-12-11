export type KennisArtikel = {
  titel: string;
  intro: string;
  href: string;
  afbeelding: string;
};

/**
 * Eén centrale lijst met kenniscentrum-artikelen (uitbreiding 38). Wordt gebruikt op /kenniscentrum
 * zelf én in het "Lees ook"-blok onderaan elk artikel. Een nieuw artikel toevoegen: één regel hier,
 * en zet op de nieuwe pagina zelf <LeesOok huidige="/nieuw-artikel" />.
 */
export const KENNISCENTRUM_ARTIKELEN: KennisArtikel[] = [
  {
    titel: 'Een kitten reserveren voor hij geboren is',
    intro: 'Waar je op moet letten, welke vragen je stelt, en hoe je een serieuze fokker herkent.',
    href: '/kitten-reserveren',
    afbeelding: '/kenniscentrum/kitten-reserveren.jpg',
  },
  {
    titel: 'Een koopovereenkomst voor je kitten',
    intro: 'Wat hoort erin? Met voorbeeldzinnen voor aanbetaling, gezondheid, niet voor de fok en terugplaatsing.',
    href: '/koopovereenkomst-kitten',
    afbeelding: '/kenniscentrum/koopovereenkomst.jpg',
  },
  {
    titel: 'Gezondheidstesten bij kittens, uitgelegd',
    intro: 'DNA-test of hartecho? Wat betekent "Drager"? En is een getest ouderdier een garantie voor de kitten zelf?',
    href: '/gezondheidstesten-kittens',
    afbeelding: '/kenniscentrum/gezondheidstesten.jpg',
  },
  {
    titel: 'Kitten niet voor de fok? Dit betekent het',
    intro: 'Waarom "niet voor de fok" niets te maken heeft met wel of geen stamboom, en wat het voor jou betekent.',
    href: '/niet-voor-de-fok',
    afbeelding: '/kenniscentrum/niet-voor-de-fok.jpg',
  },
  {
    titel: 'Raskitten zonder stamboom: waar moet je op letten?',
    intro: '"Ouders met stamboom, kittens zonder": wat het betekent, waarom het wringt en welke vragen je de verkoper stelt.',
    href: '/raskitten-zonder-stamboom',
    afbeelding: '/kenniscentrum/raskitten-zonder-stamboom.jpg',
  },
  {
    titel: 'De eerste dagen met je kitten',
    intro: 'Zo laat je een kitten rustig wennen in huis: de wenkamer, andere huisdieren, eten en de dierenarts.',
    href: '/eerste-dagen',
    afbeelding: '/kenniscentrum/eerste-dagen.jpg',
  },
  {
    titel: 'Een kat of kitten herplaatsen',
    intro: 'Zorgvuldig en eerlijk: wat je vertelt, een redelijke vergoeding, en hoe een herplaatste kat rustig went.',
    href: '/kat-herplaatsen',
    afbeelding: '/kenniscentrum/kat-herplaatsen.jpg',
  },
];
