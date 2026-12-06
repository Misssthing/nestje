/**
 * Gedeelde logica voor het "Je link op Nestje"-veld van een profiel (zie ProfielPaneel en
 * ProfielBasis — dezelfde regels gelden in beide formulieren, dus hier op één plek).
 */

/** Webadressen van platforms die je niet als eigen Nestje-link kunt gebruiken. */
const PLATFORMS = /(^|\.)(facebook|fb|instagram|tiktok|whatsapp|wa|youtube|google|marktplaats|kittentekoop|nestjes)\.[a-z]{2,}/i;
const PLATFORMNAAM: Record<string, string> = { fb: 'Facebook', wa: 'WhatsApp' };

/** Namen die gereserveerd zijn voor Nestje of die verwarring geven. */
export const GERESERVEERD = new Set([
  'facebook', 'fb', 'instagram', 'insta', 'tiktok', 'whatsapp', 'youtube', 'google', 'marktplaats',
  'nestje', 'nestjes', 'kattenverzorging', 'admin', 'beheer', 'login', 'kittens', 'huisregels', 'hulp',
  'privacy', 'voorwaarden', 'www', 'http', 'https',
]);

/** Herkent een geplakte link naar Facebook, Instagram en dergelijke. Geeft de naam van het platform terug. */
export function platformLink(t: string) {
  const tekst = t.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0];
  const m = tekst.match(PLATFORMS);
  if (!m) return null;
  return PLATFORMNAAM[m[2]] ?? m[2].charAt(0).toUpperCase() + m[2].slice(1);
}

export function maakSlug(t: string, tijdensTypen = false) {
  let tekst = tijdensTypen ? t.toLowerCase().trimStart() : t.trim().toLowerCase();
  if (/^https?:\/\/|^www\.|\.[a-z]{2,}(\/|$)/.test(tekst)) {
    tekst = tekst.replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0].replace(/\.[a-z]{2,}$/, '');
  }
  const slug = tekst
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, '-en-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 40);
  // Tijdens het typen mag een streepje aan het eind blijven staan, anders kun je geen woorden scheiden.
  return tijdensTypen ? slug : slug.replace(/-+$/, '');
}
