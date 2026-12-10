import type { Metadata } from 'next';
import Link from 'next/link';
import Voet from '@/components/Voet';
import { CONFIG, metUtm } from '@/lib/config';
import { KENNISCENTRUM_ARTIKELEN } from '@/lib/kenniscentrum';

export const metadata: Metadata = {
  title: 'Kopen en verkopen: kenniscentrum',
  description: 'Alles over het kopen en verkopen van een kitten: reserveren, de koopovereenkomst, gezondheidstesten, niet voor de fok en herplaatsen.',
  alternates: { canonical: '/kenniscentrum' },
};

export default function Kenniscentrum() {
  return (
    <main className="wrap tekst breed">
      <div className="bar">
        <Link href="/kittens" className="brand">Nestje</Link>
      </div>

      <h1>Kopen en verkopen</h1>
      <p>
        Alles wat je als koper of verkoper wilt weten over het kopen en verkopen van een kitten, in gewone taal uitgelegd.
      </p>

      <div className="artikel-grid" style={{ marginTop: 20, marginBottom: 32 }}>
        {KENNISCENTRUM_ARTIKELEN.map((a) => (
          <Link key={a.href} href={a.href} className="artikel">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.afbeelding} alt="" loading="lazy" />
            <span className="artikel-tekst">
              <strong>{a.titel}</strong>
              <span className="artikel-intro">{a.intro}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="panel" style={{ marginBottom: 32 }}>
        <h2 style={{ marginTop: 0 }}>Meer over katten en kittens</h2>
        <p>
          Over verzorging, voeding, opvoeding en het wennen in huis schrijven we uitgebreid op Kattenverzorging.com.
        </p>
        <a className="btn ghost" href={metUtm(CONFIG.moederSiteUrl, 'kenniscentrum')} target="_blank" rel="noopener">
          Naar Kattenverzorging.com ↗
        </a>
      </div>

      <Voet />
    </main>
  );
}
