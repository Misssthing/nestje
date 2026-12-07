import type { Metadata } from 'next';
import OverzichtPagina from '../kittens/OverzichtPagina';
import { generateMetadata as kittensMetadata } from '../kittens/page';

/**
 * /kittens zonder filters (de meeste bezoekers, ook vanuit advertenties). next.config.ts stuurt die
 * hierheen (rewrite: de adresbalk blijft /kittens), zodat de pagina niet bij elk bezoek opnieuw
 * wordt opgebouwd maar een paar minuten bewaard blijft. Met filters blijft /kittens zelf het werk doen.
 */
export const revalidate = 120;

export function generateMetadata(): Promise<Metadata> {
  return kittensMetadata({ searchParams: Promise.resolve({}) });
}

export default function OverzichtBewaard() {
  return OverzichtPagina({ sp: {} });
}
