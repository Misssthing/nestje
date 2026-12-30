// Vaste instellingen van Nestje. Pas hier aan, niet verspreid door de code.
export const CONFIG = {
  appNaam: 'Nestje',
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
  starterslijstUrl: 'https://www.kattenverzorging.com/wat-heb-je-nodig-voor-een-kitten/',
  moederSiteUrl: 'https://www.kattenverzorging.com/',
  contactEmail: 'nestje@kattenverzorging.com', // hulpvragen, privacy en voorwaarden
  bedrijf: {
    naam: 'MissThing',
    plaats: 'Capelle aan den IJssel',
    kvk: '68878214',
    btw: 'NL001636039B31',
  },
  promoUrl: 'https://www.kattenverzorging.com/nestje/',
  kopenArtikelUrl: 'https://www.kattenverzorging.com/kitten-kopen-waar-op-letten/',
  wennenArtikelUrl: 'https://www.kattenverzorging.com/kat-laten-wennen-in-huis/',
  optieArtikelUrl: 'https://www.kattenverzorging.com/interesselijst-optie-of-gereserveerd/',
  kennisbankUrl: 'https://www.kattenverzorging.com/kennisbank/',
  juridischBijgewerkt: '30 december 2026',
  fotoBucket: 'kitten-fotos',
  maxFotosPerKitten: 5,
  maxNestFotos: 3,
  maxOmschrijving: 1000,
  maxFotoPx: 1600,
  maxFotoKleinPx: 480,
  fotoKwaliteit: 0.85,
  standaardVerhuisleeftijd: 13,
} as const;

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/** Plakt UTM-tags aan links naar kattenverzorging.com, zodat ze herkenbaar zijn in je statistieken. */
export function metUtm(url: string, campagne: string, inhoud?: string) {
  const u = new URL(url);
  u.searchParams.set('utm_source', 'nestje');
  u.searchParams.set('utm_medium', 'referral');
  u.searchParams.set('utm_campaign', campagne);
  if (inhoud) u.searchParams.set('utm_content', inhoud);
  return u.toString();
}

export function fotoUrl(pad: string) {
  return `${SUPABASE_URL}/storage/v1/object/public/${CONFIG.fotoBucket}/${pad}`;
}

/** Pad van de kleine duimnagel-versie naast het pad van de grote foto (zelfde naam, "-klein" erbij). */
export function fotoKleinPad(pad: string) {
  return pad.replace(/(\.[a-zA-Z0-9]+)$/, '-klein$1');
}

/** Foto's plus hun kleine versies: gebruik dit bij het verwijderen, anders blijft de kleine versie online staan. */
export const metKlein = (paden: string[]) => paden.flatMap((p) => [p, fotoKleinPad(p)]);

/**
 * URL van de kleine duimnagel-versie van een foto (zie CONFIG.maxFotoKleinPx), voor gebruik op
 * kaartjes en overzichten. Bestaat die duimnagel niet (oudere foto, van vóór deze functie), dan
 * vangt SlimmeFoto dat automatisch op door terug te vallen op fotoUrl(pad).
 */
export function fotoThumbUrl(pad: string) {
  return fotoUrl(fotoKleinPad(pad));
}
