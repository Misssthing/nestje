import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { landingVoor, SOORT_TABBLADEN } from '@/lib/landing';
import OverzichtPagina, { type Zoek } from './OverzichtPagina';

export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<Zoek> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q, ras, provincie, soort, vrij, binnen4, geslacht, verwacht } = await searchParams;
  const gefilterd = Boolean(q || ras || provincie || soort || vrij || binnen4 || geslacht || verwacht);
  // Alleen een ras of alleen een provincie gekozen? Dan is de vaste pagina daarvoor de echte versie voor Google.
  const vast =
    ras && !provincie && !q && !soort && !vrij && !binnen4 && !geslacht && !verwacht
      ? landingVoor('ras', ras)
      : provincie && !ras && !q && !soort && !vrij && !binnen4 && !geslacht && !verwacht
        ? landingVoor('provincie', provincie)
        : null;
  // Alleen het tabblad Herplaatsing of Vondelingen? Dat is een eigen rubriek: altijd in Google.
  const tabblad =
    soort && (SOORT_TABBLADEN as readonly string[]).includes(soort) && !q && !ras && !provincie && !vrij && !binnen4 && !geslacht && !verwacht
      ? soort
      : null;
  if (tabblad) {
    const titel = tabblad === 'herplaatsing' ? 'Kat of kitten herplaatsen: zoekt een nieuw thuis' : 'Vondelingen: kittens en katten zoeken een thuis';
    const beschrijving =
      tabblad === 'herplaatsing'
        ? 'Kittens en katten die om een andere reden een nieuw thuis zoeken, in Nederland en België. Vaak al gewend aan een huishouden.'
        : 'Gevonden kittens en katten die een nieuw thuis zoeken, in Nederland en België.';
    return {
      title: titel,
      description: beschrijving,
      alternates: { canonical: `/kittens?soort=${tabblad}` },
      robots: { index: true, follow: true },
      openGraph: { title: `${titel} | Nestje · kattenverzorging.com`, description: beschrijving, type: 'website', locale: 'nl_NL', siteName: 'Nestje van kattenverzorging.com', url: `/kittens?soort=${tabblad}`,
        images: [{ url: '/kittens-header.jpg', width: 1600, height: 900, alt: 'Twee slapende kittens' }] },
    };
  }
  return {
    title: 'Kittens te koop',
    description:
      'Bekijk nestjes kittens van hobbyverkopers en fokkers in Nederland en België. Zie meteen welke kittens nog vrij zijn en wanneer ze mogen verhuizen.',
    alternates: { canonical: vast ? `/kittens/${vast.slug}` : '/kittens' },
    // Gefilterde varianten niet apart in Google; de hoofdpagina wel.
    robots: gefilterd ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: { title: 'Kittens te koop | Nestje · kattenverzorging.com', type: 'website', locale: 'nl_NL', siteName: 'Nestje van kattenverzorging.com', url: '/kittens',
      // Plaatje bij het delen van de link (WhatsApp, Facebook).
      images: [{ url: '/kittens-header.jpg', width: 1600, height: 900, alt: 'Twee slapende kittens' }] },
  };
}


export default async function Overzicht({ searchParams }: Props) {
  const sp = await searchParams;
  // Alleen een ras of alleen een provincie gekozen? Dan naar de vaste pagina, bijv. /kittens/brits-korthaar
  const leeg = (v?: string) => !v || !v.trim();
  const rest = leeg(sp.q) && leeg(sp.soort) && leeg(sp.vrij) && leeg(sp.binnen4) && leeg(sp.geslacht) && leeg(sp.verwacht);
  if (rest && !leeg(sp.ras) && leeg(sp.provincie)) {
    const l = landingVoor('ras', sp.ras!.trim());
    if (l) redirect(`/kittens/${l.slug}`);
  }
  if (rest && !leeg(sp.provincie) && leeg(sp.ras)) {
    const l = landingVoor('provincie', sp.provincie!.trim());
    if (l) redirect(`/kittens/${l.slug}`);
  }
  return OverzichtPagina({ sp });
}
