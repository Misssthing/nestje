'use server';

import { zoekAdres, type AdresFout, type AdresResultaat } from '@/lib/postcode';

/** Server action achter de "Adres ophalen"-knop bij postcode + huisnummer (NestForm, NieuwNestje). */
export async function haalAdresOp(postcode: string, huisnummer: string): Promise<AdresResultaat | AdresFout> {
  return zoekAdres(postcode, huisnummer);
}
