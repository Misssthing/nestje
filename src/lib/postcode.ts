/**
 * Adres opzoeken bij postcode + huisnummer, via de gratis, officiële adrescheck van de overheid
 * (PDOK Locatieserver, Kadaster/BZK — geen account of API-sleutel nodig). Alleen server-side gebruikt
 * (server action), nooit rechtstreeks vanuit de browser: zie src/app/beheer/postcode-actions.ts.
 */

import { lijktBuitenlandsePostcode, PROVINCIES } from '@/lib/nest';

export type AdresResultaat = { woonplaats: string; provincie: string; lat: number | null; lng: number | null };

/** `buitenland`: geen fout, maar uitleg. De verkoper kiest dan zelf woonplaats en land. */
export type AdresFout = { fout: string; buitenland?: boolean };

const PDOK_URL = 'https://api.pdok.nl/bzk/locatieserver/search/v3_1/free';

/** "1012 JS" / "1012js" → "1012JS". Ongeldig → null. */
export function normaliseerPostcode(invoer: string): string | null {
  const p = invoer.replace(/\s+/g, '').toUpperCase();
  return /^[1-9]\d{3}[A-Z]{2}$/.test(p) ? p : null;
}

/**
 * PDOK schrijft "Fryslân", Nestje en de database kennen alleen "Friesland" (nests_provincie_check).
 * Zonder deze vertaling weigert de database elk nestje met een Fries adres. Onbekende provincie → leeg.
 */
export function netteProvincie(naam: string | undefined): string {
  const p = /^frysl[aâ]n$/i.test(naam?.normalize('NFC').trim() ?? '') ? 'Friesland' : (naam?.trim() ?? '');
  return (PROVINCIES as readonly string[]).includes(p) ? p : '';
}

type PdokDoc = {
  woonplaatsnaam?: string;
  provincienaam?: string;
  gemeentenaam?: string;
  centroide_ll?: string; // "POINT(4.899 52.372)" (lon lat)
};

/** Haalt woonplaats, provincie en coördinaten op bij een postcode + huisnummer. */
export async function zoekAdres(postcode: string, huisnummer: string): Promise<AdresResultaat | AdresFout> {
  const schoon = normaliseerPostcode(postcode);
  const nr = huisnummer.trim().match(/^\d+/)?.[0];
  if (!schoon && lijktBuitenlandsePostcode(postcode)) {
    const uitleg = 'Woon je buiten Nederland? Vul hieronder je woonplaats in en kies je land.';
    // Vier cijfers kan ook een Nederlandse postcode zijn waar de letters nog bij moeten.
    const vier = /^\d{4}$/.test(postcode.replace(/\s+/g, ''));
    return { fout: vier ? `${uitleg} Woon je in Nederland? Zet dan de twee letters achter je postcode, bijvoorbeeld 1012 JS.` : uitleg, buitenland: true };
  }
  if (!schoon) return { fout: 'Dit lijkt geen geldige postcode (bijv. 1012 JS).' };
  if (!nr) return { fout: 'Vul een huisnummer in.' };

  const url = `${PDOK_URL}?q=${encodeURIComponent(`${schoon} ${nr}`)}&fq=type:adres&rows=1`;
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(6000) });
  } catch {
    return { fout: 'Adres opzoeken lukte niet (geen verbinding). Probeer het zo nog eens, of vul je woonplaats handmatig in.' };
  }
  if (!res.ok) return { fout: 'Adres opzoeken lukte niet. Probeer het zo nog eens, of vul je woonplaats handmatig in.' };

  let data: { response?: { docs?: PdokDoc[] } };
  try {
    data = await res.json();
  } catch {
    return { fout: 'Adres opzoeken lukte niet. Probeer het zo nog eens, of vul je woonplaats handmatig in.' };
  }
  const doc = data.response?.docs?.[0];
  if (!doc?.woonplaatsnaam) return { fout: 'Geen adres gevonden bij deze postcode en dit huisnummer. Controleer ze, of vul je woonplaats handmatig in.' };

  const punt = doc.centroide_ll?.match(/POINT\(([\d.-]+)\s+([\d.-]+)\)/);
  return {
    woonplaats: doc.woonplaatsnaam,
    provincie: netteProvincie(doc.provincienaam),
    lat: punt ? Number(punt[2]) : null,
    lng: punt ? Number(punt[1]) : null,
  };
}
