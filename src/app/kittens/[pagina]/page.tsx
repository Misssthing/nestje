import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { vindLanding } from '@/lib/landing';
import OverzichtPagina, { type Zoek } from '../OverzichtPagina';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ pagina: string }>; searchParams: Promise<Zoek> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { pagina } = await params;
  const l = vindLanding(pagina);
  if (!l) return { title: 'Pagina niet gevonden', robots: { index: false } };
  return {
    title: l.titel,
    description: l.beschrijving,
    alternates: { canonical: `/kittens/${l.slug}` },
    // Altijd in Google, ook als er nu even geen nestjes zijn: de pagina zelf blijft bestaan.
    robots: { index: true, follow: true },
    openGraph: { title: `${l.titel} | Nestje · kattenverzorging.com`, description: l.beschrijving, type: 'website', locale: 'nl_NL', siteName: 'Nestje van kattenverzorging.com', url: `/kittens/${l.slug}`, images: [{ url: '/kittens-header.jpg', width: 1600, height: 900, alt: 'Twee slapende kittens' }] },
  };
}

export default async function VastePagina({ params, searchParams }: Props) {
  const { pagina } = await params;
  const l = vindLanding(pagina);
  if (!l) notFound();
  const sp = await searchParams;
  return OverzichtPagina({ sp: { ...sp, [l.soort]: l.naam }, landing: l });
}
