'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CONFIG } from '@/lib/config';
import type { Profiel } from '@/lib/types';
import OnboardingStepper, { ONBOARDING_STAPPEN } from '@/components/OnboardingStepper';
import ProfielBasis from './ProfielBasis';

/**
 * Scherm voor de allereerste keer: nog geen nestje aangemaakt. Eerst een keuze (nestje, herplaatsing
 * of cattery zonder nestje); bij een nestje volgt stap 1 van het aanmaakproces
 * (profiel → nestje → compleet maken → over jou → promoten, zie OnboardingStepper). Eerst alleen
 * naam en link (ProfielBasis); de rest van het profiel (foto, bio, social links) komt pas bij
 * stap 4, als het nestje al loopt.
 */
export default function EersteKeer({ profiel }: { profiel: Profiel | null }) {
  const router = useRouter();
  const [opgeslagen, setOpgeslagen] = useState(profiel);
  // Wie al een naam heeft opgeslagen, heeft eerder voor een nestje gekozen: die hoeft niet opnieuw te kiezen.
  const [keuze, setKeuze] = useState<'nest' | null>(profiel ? 'nest' : null);
  const stappen = [
    { label: ONBOARDING_STAPPEN[0], href: null },
    { label: ONBOARDING_STAPPEN[1], href: opgeslagen ? '/beheer/nieuw' : null },
    { label: ONBOARDING_STAPPEN[2], href: null },
    { label: ONBOARDING_STAPPEN[3], href: null },
    { label: ONBOARDING_STAPPEN[4], href: null },
  ];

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
        {!keuze && <p>Wat wil je op Nestje zetten?</p>}
      </section>

      {/* Eerst kiezen, dan pas invullen: anders begint iemand die één kat wil herplaatsen aan de
          vijf stappen voor een nestje, en ziet die de kortere route pas onderaan. */}
      {!keuze ? (
        <div className="start-keuzes">
          <button type="button" className="start-keuze hoofd" onClick={() => setKeuze('nest')}>
            <span className="start-keuze-tekst">
              <strong>Een nestje kittens</strong>
              <span>Eén eigen pagina met de moeder, alle kittens en wie jij bent. In 5 stappen online.</span>
            </span>
            <span className="start-keuze-pijl" aria-hidden="true">→</span>
          </button>
          <Link className="start-keuze" href="/beheer/herplaatsing/nieuw">
            <span className="start-keuze-tekst">
              <strong>Een kitten of kat herplaatsen</strong>
              <span>Eén kitten of kat, of twee die samen verhuizen. Snel online in 3 stappen.</span>
            </span>
            <span className="start-keuze-pijl" aria-hidden="true">→</span>
          </Link>
          <Link className="start-keuze" href="/beheer/cattery">
            <span className="start-keuze-tekst">
              <strong>Mijn cattery, nog zonder nestje</strong>
              <span>Kopers vinden je bij Catteries, al voordat er kittens zijn. We controleren eerst je inschrijving.</span>
            </span>
            <span className="start-keuze-pijl" aria-hidden="true">→</span>
          </Link>
        </div>
      ) : (
        <>
          <p className="start-gekozen">
            <span>🐱 <strong>Een nestje kittens</strong></span>
            <button type="button" className="linkknop" onClick={() => setKeuze(null)}>Andere keuze</button>
          </p>

          <OnboardingStepper huidige={1} stappen={stappen} />

          {/* Opslaan = meteen door naar stap 2 (geen aparte "Volgende"-knop meer). */}
          <ProfielBasis
            profiel={opgeslagen}
            onOpgeslagen={(p) => {
              setOpgeslagen(p);
              router.push('/beheer/nieuw');
            }}
          />
        </>
      )}

      {/* Veel nieuwe accounts stopten op dit scherm (25 dec 2026): dan liever samen dan niet. Staat ook op de inlogpagina. */}
      <p className="hint" style={{ marginTop: 18 }}>
        Kom je er niet uit? Mail je foto&apos;s, de naam van de moeder en de geboortedatum naar{' '}
        <a href={`mailto:${CONFIG.contactEmail}?subject=${encodeURIComponent('Hulp bij mijn nestje')}`}>
          <strong>{CONFIG.contactEmail}</strong>
        </a>
        , dan zetten wij je pagina klaar.
      </p>
    </main>
  );
}
