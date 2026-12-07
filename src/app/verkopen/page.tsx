import type { Metadata } from 'next';
import VerkoperStart from '@/components/VerkoperStart';

export const metadata: Metadata = {
  title: 'Kittens plaatsen? Gratis op Nestje',
  description:
    'Plaats je kittens gratis op Nestje: één eigen pagina voor je hele nestje, met de moeder, alle kittens en wie jij bent. Deel hem via WhatsApp, Facebook en je story. Zonder wachtwoord.',
  alternates: { canonical: '/verkopen' },
};

// Vaste pagina (geen werk op de server per bezoek): of je al bent ingelogd, kijkt de browser zelf (AlIngelogd).
export const dynamic = 'force-static';

export default function Verkopen() {
  return <VerkoperStart />;
}
