import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { vindLanding } from '@/lib/landing';
import OverzichtPagina from '../../kittens/OverzichtPagina';
import { generateMetadata as landingMetadata } from '../../kittens/[pagina]/page';

/**
 * Vaste ras- en regiopagina's (/kittens/brits-korthaar, /kittens/utrecht) zonder extra filters: via een
 * rewrite in next.config.ts komen die hier, en worden ze een paar minuten bewaard. Zie ../page.tsx.
 */
export const revalidate = 120;

// Niets vooraf bouwen: elke vaste pagina wordt bij het eerste bezoek gemaakt en daarna bewaard (ISR).
// Een lege lijst hier is nodig, anders behandelt Next.js de route als "elke keer opnieuw".
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ pagina: string }> };

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return landingMetadata({ params, searchParams: Promise.resolve({}) });
}

export default async function VastePaginaBewaard({ params }: Props) {
  const { pagina } = await params;
  const l = vindLanding(pagina);
  if (!l) notFound();
  return OverzichtPagina({ sp: { [l.soort]: l.naam }, landing: l });
}
