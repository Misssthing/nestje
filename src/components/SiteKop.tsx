import Link from 'next/link';
import { Suspense } from 'react';
import { KopAccount, KopTabs } from './SiteKopDelen';

/**
 * Bovenbalk op elke pagina (uitbreiding 35, vernieuwd dec. 2026): logo, tabbladen naar de onderdelen van
 * Nestje, en rechts "Plaats je nestje" + "Inloggen" (of "Mijn nestjes" als je bent ingelogd).
 * Desktop: alles op één regel. Mobiel: de tabbladen als tweede, veegbare regel.
 * Instagram en "onderdeel van kattenverzorging.com" staan sindsdien in de voet.
 */
export default function SiteKop() {
  return (
    <header className="sitekop">
      <div className="sitekop-binnen">
        <Link href="/kittens" className="sitekop-logo" aria-label="Nestje, naar alle kittens">
          <picture>
            <source srcSet="/logo-nestje-donker.png" media="(prefers-color-scheme: dark)" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-nestje.png" alt="Nestje" width={115} height={32} />
          </picture>
        </Link>
        {/* useSearchParams (voor Herplaatsing/Vondelingen) vraagt om Suspense; zonder actief tabblad als terugval. */}
        <Suspense fallback={<KopTabs vast />}>
          <KopTabs />
        </Suspense>
        <KopAccount />
      </div>
    </header>
  );
}
