import Link from 'next/link';
import type { Profiel } from '@/lib/types';
import ProfielPaneel from './ProfielPaneel';

/**
 * Scherm voor de allereerste keer: nog geen nestje aangemaakt. In plaats van meteen het
 * nestje-aanmaak-formulier te tonen, wijzen we eerst op het profiel — dat verschijnt straks op al
 * je nestjes — en pas daaronder de knop om je eerste nestje aan te maken.
 */
export default function EersteKeer({ profiel }: { profiel: Profiel | null }) {
  return (
    <main className="wrap breed">
      <div className="bar">
        <span className="brand">Nestje</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <a className="btn ghost klein" href="/hulp">Hulp</a>
          <form action="/auth/uitloggen" method="post">
            <button className="btn ghost klein">Uitloggen</button>
          </form>
        </div>
      </div>

      <section className="hero">
        <h1>Welkom bij Nestje!</h1>
        <p>
          Zo begin je het beste: vul eerst hieronder je profiel in — je naam of cattery verschijnt straks op al je
          nestjes. Maak daarna je eerste nestje aan.
        </p>
      </section>

      <ProfielPaneel profiel={profiel} eersteKeer />

      <div className="actions" style={{ marginTop: 22 }}>
        <Link className="btn primary" href="/beheer/nieuw">+ Je eerste nestje aanmaken</Link>
      </div>
    </main>
  );
}
