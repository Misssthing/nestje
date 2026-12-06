'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Profiel } from '@/lib/types';
import OnboardingStepper, { ONBOARDING_STAPPEN } from '@/components/OnboardingStepper';
import ProfielBasis from './ProfielBasis';

/**
 * Scherm voor de allereerste keer: nog geen nestje aangemaakt. Stap 1 van het aanmaakproces
 * (profiel → nestje → compleet maken → over jou → promoten, zie OnboardingStepper). Eerst alleen
 * naam en link (ProfielBasis); de rest van het profiel (foto, bio, social links) komt pas bij
 * stap 4, als het nestje al loopt.
 */
export default function EersteKeer({ profiel }: { profiel: Profiel | null }) {
  const [opgeslagen, setOpgeslagen] = useState(profiel);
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
        <p>
          Zo begin je het beste: vul eerst je naam in — die verschijnt straks op al je nestjes. Daarna maak je je
          eerste nestje aan.
        </p>
      </section>

      <OnboardingStepper huidige={1} stappen={stappen} />

      <ProfielBasis profiel={opgeslagen} onOpgeslagen={setOpgeslagen} />

      {opgeslagen && (
        <div className="actions" style={{ marginTop: 22 }}>
          <Link className="btn groen" href="/beheer/nieuw">Volgende: je eerste nestje aanmaken →</Link>
        </div>
      )}

      <p className="hint" style={{ marginTop: 22 }}>
        Liever eerst een kitten herplaatsen in plaats van een heel nestje? <Link href="/beheer/herplaatsing/nieuw">Dat kan ook</Link>,
        buiten deze stappen om.
      </p>
    </main>
  );
}
