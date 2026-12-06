import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { CONFIG } from '@/lib/config';
import type { Nest } from '@/lib/types';
import DeelKnoppen from '@/components/DeelKnoppen';
import KopieerLink from '@/components/KopieerLink';
import OnboardingStepper, { ONBOARDING_STAPPEN } from '@/components/OnboardingStepper';

export const metadata: Metadata = { title: 'Je pagina promoten', robots: { index: false } };
export const dynamic = 'force-dynamic';

/**
 * Stap 5 van het aanmaakproces, alleen te zien zodra het allereerste nestje is goedgekeurd. Daarvóór
 * (of bij een later nestje) stuurt deze pagina terug naar het gewone beheer — delen kan daar altijd
 * al, via dezelfde DeelKnoppen.
 */
export default async function PromotenPagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: nest } = await supabase.from('nests').select('*').eq('id', id).maybeSingle<Nest>();
  if (!nest || nest.verwijderd_op) notFound();
  if (nest.controle_status !== 'goedgekeurd' || nest.soort === 'herplaatsing') redirect(`/beheer/${id}`);

  const url = `${CONFIG.siteUrl}/n/${nest.slug}`;

  return (
    <main className="wrap breed">
      <div className="bar">
        <a className="brand" href="/beheer">← Je nestjes</a>
        <div style={{ display: 'flex', gap: 8 }}>
          <a className="btn ghost klein" href="/hulp">Hulp</a>
          <form action="/auth/uitloggen" method="post">
            <button className="btn ghost klein">Uitloggen</button>
          </form>
        </div>
      </div>

      <OnboardingStepper
        huidige={5}
        stappen={[
          { label: ONBOARDING_STAPPEN[0], href: '/beheer' },
          { label: ONBOARDING_STAPPEN[1], href: '/beheer' },
          { label: ONBOARDING_STAPPEN[2], href: `/beheer/${nest.id}` },
          { label: ONBOARDING_STAPPEN[3], href: '/beheer/profiel' },
          { label: ONBOARDING_STAPPEN[4], href: `/beheer/${nest.id}/promoten` },
        ]}
      />

      <section className="hero">
        <h1>Je nestje staat in het overzicht!</h1>
        <p>
          We hebben het nestje van {nest.moeder_naam} bekeken en goedgekeurd — kopers kunnen je nu ook zonder jouw
          link vinden op Nestje. De meeste kopers komen alsnog via een link die jij zelf deelt, dus dat loont om nu
          te doen.
        </p>
      </section>

      <section className="linkkaart" aria-label="Je openbare pagina">
        <span className="hint" style={{ margin: 0 }}>Je pagina voor kopers</span>
        <code>{url.replace(/^https?:\/\//, '')}</code>
        <div className="actions">
          <KopieerLink url={url} className="btn primary" />
          <a className="btn ghost" href={`/n/${nest.slug}`} target="_blank" rel="noopener">
            Bekijk pagina
          </a>
        </div>
        <p className="hint" style={{ margin: '14px 0 8px' }}>Deel 'm meteen via</p>
        <DeelKnoppen url={url} deelTekst={`Kijk eens naar het nestje van ${nest.moeder_naam} op Nestje:`} kopieren={false} />
      </section>

      <div className="actions" style={{ marginTop: 22 }}>
        <Link className="btn groen" href={`/beheer/${nest.id}`}>Naar je nestje beheren →</Link>
      </div>
    </main>
  );
}
