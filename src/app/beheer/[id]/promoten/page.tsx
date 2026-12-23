import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { CONFIG } from '@/lib/config';
import type { Kitten, Nest } from '@/lib/types';
import DeelKnoppen from '@/components/DeelKnoppen';
import KopieerLink from '@/components/KopieerLink';
import OnboardingStepper, { HERPLAATSING_STAPPEN, inVolgendProces, ONBOARDING_STAPPEN, VOLGEND_STAPPEN } from '@/components/OnboardingStepper';
import { herplaatsingNaam, zoektThuis } from '@/lib/nest';

export const metadata: Metadata = { title: 'Je pagina promoten', robots: { index: false } };
export const dynamic = 'force-dynamic';

/**
 * Stap 5 van het aanmaakproces (bij een herplaatsing stap 3, "Delen"): je link delen en een nestupdate voor je story maken. Bereikbaar
 * zodra je eigen nestjespagina werkt (openbare_nesten.vrijgegeven) — dus ook al vóór goedkeuring;
 * de stand van de controle ("In controle" / "staat in het overzicht") staat hier dan ook bij.
 * Werkt de link nog niet, dan terug naar het gewone beheer.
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
  const herplaatsing = nest.soort === 'herplaatsing';

  const [{ data: openbaar }, { data: kittens }, { data: nesten }, { data: cattery, error: catteryFout }] = await Promise.all([
    supabase.from('openbare_nesten').select('vrijgegeven').eq('slug', nest.slug).maybeSingle<{ vrijgegeven: boolean }>(),
    supabase
      .from('kittens')
      .select('id, naam, status')
      .eq('nest_id', id)
      .order('volgorde')
      .returns<Pick<Kitten, 'id' | 'naam' | 'status'>[]>(),
    supabase.from('nests').select('id').is('verwijderd_op', null).returns<{ id: string }[]>(),
    supabase.from('cattery_profielen').select('owner_id').eq('owner_id', user.id).maybeSingle<{ owner_id: string }>(),
  ]);
  if (!openbaar?.vrijgegeven) redirect(`/beheer/${id}`);

  const goedgekeurd = nest.controle_status === 'goedgekeurd';
  const eersteNestje = (nesten ?? []).length === 1;
  const url = `${CONFIG.siteUrl}/n/${nest.slug}`;
  const storyKittens = (kittens ?? []).filter((k) => k.status !== 'verhuisd');
  // Teksten die verschillen tussen een nestje en een herplaatsing.
  const wat = herplaatsing ? 'je herplaatsing' : 'je nestje';
  const Wat = herplaatsing ? 'Je herplaatsing' : 'Je nestje';
  const paginaVan = herplaatsing ? `De pagina van ${nest.moeder_naam}` : `De pagina van het nestje van ${nest.moeder_naam}`;
  const deelTekst = herplaatsing
    ? `Kijk eens, ${zoektThuis(nest.moeder_naam)} op Nestje:`
    : `Kijk eens naar het nestje van ${nest.moeder_naam} op Nestje:`;

  const stand = goedgekeurd
    ? { soort: 'ok', kop: `${Wat} staat in het overzicht`, tekst: 'Kopers vinden je nu ook via Nestje.' }
    : nest.controle_status === 'aanpassen'
      ? {
          soort: 'actie',
          kop: `Pas ${wat} aan voor het overzicht`,
          tekst: nest.controle_reden?.trim() || `Bij de controle viel ons iets op. Kijk je gegevens na bij ${wat}.`,
        }
      : {
          soort: 'wacht',
          kop: 'In controle',
          tekst: `We bekijken ${wat} voordat ${herplaatsing ? 'hij' : 'het'} in het overzicht komt, meestal binnen 24 uur. Je krijgt een mail. Je link werkt al.`,
        };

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

      {herplaatsing && (eersteNestje || inVolgendProces(nest)) && (
        <OnboardingStepper
          huidige={3}
          stappen={[
            { label: HERPLAATSING_STAPPEN[0], href: null },
            { label: HERPLAATSING_STAPPEN[1], href: `/beheer/${nest.id}` },
            { label: HERPLAATSING_STAPPEN[2], href: `/beheer/${nest.id}/promoten` },
          ]}
        />
      )}
      {eersteNestje && !herplaatsing && (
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
      )}

      {!eersteNestje && !herplaatsing && inVolgendProces(nest) && (
        <OnboardingStepper
          huidige={3}
          stappen={[
            { label: VOLGEND_STAPPEN[0], href: null },
            { label: VOLGEND_STAPPEN[1], href: `/beheer/${nest.id}` },
            { label: VOLGEND_STAPPEN[2], href: `/beheer/${nest.id}/promoten` },
          ]}
        />
      )}

      <section className="hero">
        <h1>{goedgekeurd ? `${Wat} staat in het overzicht!` : 'Je pagina is klaar om te delen'}</h1>
        <p>
          {goedgekeurd
            ? `We hebben ${herplaatsing ? `de pagina van ${nest.moeder_naam}` : `het nestje van ${nest.moeder_naam}`} bekeken en goedgekeurd — kopers kunnen je nu ook zonder jouw link vinden op Nestje. De meeste kopers komen alsnog via een link die jij zelf deelt, dus dat loont om nu te doen.`
            : `${paginaVan} werkt al. De meeste kopers komen via een link die jij zelf deelt, dus je kunt nu al beginnen met delen.`}
        </p>
        {herplaatsing && (
          <p className="hint">
            Tip: deel je link in Facebookgroepen voor kattenliefhebbers in je regio, in je WhatsApp-status en met vrienden en
            familie. Hoe vaker hij gedeeld wordt, hoe sneller {herplaatsingNaam((kittens ?? []).map((k) => k.naam)) || nest.moeder_naam}{' '}
            een goed thuis {(kittens ?? []).length > 1 ? 'vinden' : 'vindt'}.
          </p>
        )}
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
        {!nest.whatsapp_nummer && (
          <p className="fout">Vul je WhatsApp-nummer in bij Gegevens, anders kunnen kopers je niet bereiken.</p>
        )}
        <p className="hint" style={{ margin: '14px 0 8px' }}>Ook delen via</p>
        <DeelKnoppen url={url} deelTekst={deelTekst} kopieren={false} />
        <p className="hint" style={{ margin: '10px 0 0' }}>
          👁 {nest.weergaven ? `${nest.weergaven} keer bekeken` : 'Nog niet bekeken'}
        </p>
      </section>

      <section className="panel" aria-label="Stand van de controle">
        <div className={`cl-stand ${stand.soort}`} role={stand.soort === 'actie' ? 'alert' : undefined}>
          <strong>{stand.kop}</strong>
          <p>{stand.tekst}</p>
          {stand.soort === 'actie' && (
            <Link className="btn primary klein" style={{ marginTop: 10 }} href={`/beheer/${nest.id}`}>
              Naar je nestje
            </Link>
          )}
        </div>
      </section>

      {/* Een cattery die via een herplaatsing binnenkomt, zag nergens dat een catterypagina kan (23 dec 2026).
          Als vraag, want veel herplaatsers zijn particulier. De catterynaam van de herplaatsing nemen we bewust
          niet over: de kat kan bij een andere fokker geboren zijn. */}
      {herplaatsing && !cattery && !catteryFout && (
        <section className="panel" aria-labelledby="cattery-kop">
          <h2 id="cattery-kop">Heb je een cattery?</h2>
          <p className="hint" style={{ marginTop: -4 }}>
            Maak gratis je eigen catterypagina op Nestje, ook als je nu geen nestje hebt. Nadat we hem hebben bekeken, sta je
            bij Catteries en vinden mensen je ook tussen je nestjes door.
          </p>
          <Link className="btn ghost klein" style={{ marginTop: 10 }} href="/beheer/cattery">Maak je catterypagina</Link>
        </section>
      )}

      {storyKittens.length > 0 && (
        <section className="panel" aria-labelledby="story-kop">
          <h2 id="story-kop">{herplaatsing ? 'Afbeelding voor je story' : 'Nestupdate voor je story'}</h2>
          <p className="hint" style={{ marginTop: -4 }}>
            Een afbeelding met foto{herplaatsing ? ' en naam' : ', naam en aftelling'}, voor je story op Instagram, Facebook, TikTok of WhatsApp. Zonder prijs,
            “te koop” of telefoonnummer, zodat het een update is en geen advertentie. Zet je link erbij met de linksticker in je
            story, of in je bio.
          </p>
          <ul className="storylijst">
            {storyKittens.map((k) => (
              <li key={k.id}>
                <strong>{k.naam}</strong>
                <div className="storyrij">
                  <a className="btn ghost klein" href={`/n/${nest.slug}/story/${k.id}?download=1`} download>
                    Story-afbeelding downloaden
                  </a>
                  <a className="storylink" href={`/n/${nest.slug}/story/${k.id}`} target="_blank" rel="noopener">
                    Bekijken
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="actions" style={{ marginTop: 22 }}>
        <Link className="btn groen" href={`/beheer/${nest.id}`}>{herplaatsing ? 'Naar je herplaatsing →' : 'Naar je nestje beheren →'}</Link>
      </div>
    </main>
  );
}
