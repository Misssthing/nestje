import type { Metadata } from 'next';
import { aantalDieren, aantalKittens, aftelling, dagen, datumNL, isKatHerplaatsing, nestTitel, rasDelen } from '@/lib/nest';
import { CONFIG } from '@/lib/config';
import { landingVoor } from '@/lib/landing';
import { rasVan } from '@/lib/kaart';
import { haalNestje } from './data';
import NestjesWeergave from './Weergave';

// Niet meer bij elk bezoek opnieuw opbouwen: de pagina wordt maximaal een uur bewaard. Past de
// verkoper iets aan in het beheer, dan wordt hij meteen ververst (zie /api/n/[slug]/vernieuw).
export const revalidate = 3600;

// Niets vooraf bouwen: elke nestjespagina wordt bij het eerste bezoek gemaakt en daarna bewaard (ISR).
// Een lege lijst hier is nodig, anders behandelt Next.js de route als "elke keer opnieuw".
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await haalNestje(slug);
  if (!data) return { title: 'Nestje niet gevonden', robots: { index: false } };

  const { nest, kittens } = data;
  if (!nest.vrijgegeven) return { title: 'Deze pagina komt zo online', robots: { index: false, follow: false } };
  const vrij = kittens.filter((k) => k.status === 'vrij').length;
  const a = aftelling(nest.geboortedatum, nest.verhuisleeftijd_weken);
  const titel = nestTitel(nest);
  // Voor Google: waar mensen op zoeken, zoals "Brits korthaar kittens te koop in Zeist". Is er een
  // "Kittens lijken op"-inschatting zonder stamboom, dan telt die inschatting, niet de generieke
  // categorie (Huiskat/Kruising/Europese korthaar) bij moeder/vader — anders zou de titel bijvoorbeeld
  // "Huiskat kittens te koop" zeggen terwijl de verkoper zelf "Savannah" als inschatting heeft ingevuld.
  const heeftInschatting = Boolean(nest.vermoedelijk_ras) && nest.stamboom !== true;
  const rasNaam = heeftInschatting ? nest.vermoedelijk_ras : rasVan(nest);
  const plaats = nest.woonplaats ? ` in ${nest.woonplaats}` : '';
  const zoekTitel =
    nest.soort === 'herplaatsing'
      ? `Herplaatsing${plaats} · ${titel}`
      : nest.soort === 'vondeling'
        ? `Kittens zoeken een thuis${plaats} · ${titel}`
        : `${rasNaam ? `${rasNaam} kittens` : 'Kittens'} te koop${plaats} · ${titel}`;
  const beschrijving = a.verwacht
    ? `De kittens worden verwacht rond ${datumNL(a.geboren)}${nest.woonplaats ? ` in ${nest.woonplaats}` : ''}. ` +
      `Nog ${dagen(a.dagenTotGeboorte)} te gaan.`
    : `${nest.soort === 'herplaatsing' ? aantalDieren(kittens.length, isKatHerplaatsing(nest)) : aantalKittens(kittens.length)}${rasNaam ? ` (${rasNaam})` : ''}${nest.woonplaats ? ` in ${nest.woonplaats}` : ''}, ` +
      `${vrij} nog vrij. ` +
      (a.wekenTeGaan > 0
        ? `Over ${a.wekenTeGaan} ${a.wekenTeGaan === 1 ? 'week' : 'weken'} mogen ze verhuizen.`
        : 'Ze mogen nu verhuizen.');

  return {
    title: zoekTitel,
    description: beschrijving,
    // Alleen in Google als de verkoper zelf koos voor het openbare overzicht (en het nestje nog loopt).
    robots: data.inOverzicht ? { index: true, follow: true } : { index: false, follow: true },
    alternates: { canonical: `/n/${nest.slug}` },
    openGraph: {
      title: titel,
      description: beschrijving,
      type: 'website',
      locale: 'nl_NL',
      siteName: 'Nestje van kattenverzorging.com',
      url: `/n/${nest.slug}`,
    },
    twitter: { card: 'summary_large_image', title: titel, description: beschrijving },
  };
}

/**
 * Kruimelpad voor Google: "Kittens › Maine Coon › dit nestje". Google toont dat als nette regel boven de
 * titel in de zoekresultaten. De middelste stap is de vaste raspagina (alleen met stamboom, want die
 * pagina toont alleen stamboomnestjes), anders de vaste provinciepagina. Alleen voor nestjes die in
 * Google mogen staan.
 */
async function kruimelpad(slug: string) {
  const data = await haalNestje(slug);
  if (!data || !data.nest.vrijgegeven || !data.inOverzicht) return null;
  const { nest } = data;
  const siteUrl = CONFIG.siteUrl;
  const midden =
    nest.soort === 'eigen'
      ? (nest.stamboom === true
          ? [...rasDelen(nest.moeder_ras), ...rasDelen(nest.vader_ras)].map((r) => landingVoor('ras', r)).find(Boolean)
          : null) ?? (nest.provincie ? landingVoor('provincie', nest.provincie) : null)
      : null;
  const stappen = [
    { name: 'Kittens', item: `${siteUrl}/kittens` },
    ...(midden ? [{ name: midden.naam, item: `${siteUrl}/kittens/${midden.slug}` }] : []),
    { name: nestTitel(nest), item: `${siteUrl}/n/${nest.slug}` },
  ];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: stappen.map((s, i) => ({ '@type': 'ListItem', position: i + 1, ...s })),
  };
}

export default async function NestjesPagina({ params }: Props) {
  const { slug } = await params;
  const pad = await kruimelpad(slug);
  return (
    <>
      {pad && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(pad).replace(/</g, '\\u003c') }} />}
      <NestjesWeergave slug={slug} />
    </>
  );
}
