import type { Metadata } from 'next';
import OverzichtPagina from '../kittens/OverzichtPagina';
import { CONFIG } from '@/lib/config';
import { generateMetadata as kittensMetadata } from '../kittens/page';

/**
 * /kittens zonder filters (de meeste bezoekers, ook vanuit advertenties). next.config.ts stuurt die
 * hierheen (rewrite: de adresbalk blijft /kittens), zodat de pagina niet bij elk bezoek opnieuw
 * wordt opgebouwd maar een kwartier bewaard blijft. Met filters blijft /kittens zelf het werk doen.
 */
export const revalidate = 900;

export function generateMetadata(): Promise<Metadata> {
  return kittensMetadata({ searchParams: Promise.resolve({}) });
}

/**
 * Sitenaam voor Google (schema.org WebSite): zo toont Google "Nestje" als naam boven de zoekresultaten,
 * in plaats van alleen het webadres. Hoort op de homepage; die is hier /kittens, want "/" stuurt
 * daarheen door (next.config.ts). Daarom alleen op deze ongefilterde versie.
 */
const SITENAAM = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Nestje',
  alternateName: ['Nestje van kattenverzorging.com', 'Nestje kattenverzorging'],
  url: `${CONFIG.siteUrl}/`,
};

export default async function OverzichtBewaard() {
  const inhoud = await OverzichtPagina({ sp: {} });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITENAAM).replace(/</g, '\\u003c') }} />
      {inhoud}
    </>
  );
}
