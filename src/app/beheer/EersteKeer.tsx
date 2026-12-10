'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  const router = useRouter();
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
          Op Nestje plaats je geen losse advertentie, maar maak je één eigen pagina voor je nestje: met de moeder, alle
          kittens en wie jij bent. Daarom vragen we iets meer dan bij een advertentie. Zo zien kopers dat het klopt, en
          vinden je kittens sneller een goed thuis. Begin met je naam: die verschijnt straks op al je nestjes.
        </p>
      </section>

      <OnboardingStepper huidige={1} stappen={stappen} />

      {/* Opslaan = meteen door naar stap 2 (geen aparte "Volgende"-knop meer). */}
      <ProfielBasis
        profiel={opgeslagen}
        onOpgeslagen={(p) => {
          setOpgeslagen(p);
          router.push('/beheer/nieuw');
        }}
      />

      {/* Bewust een rustig kaartje (wit, dunne rand, ghost-knop): duidelijk zichtbaar als alternatief,
          maar minder nadrukkelijk dan de groene hoofdknop voor een nestje. */}
      <aside className="herplaats-optie" aria-labelledby="herplaats-optie-kop">
        <div>
          <h2 id="herplaats-optie-kop">Geen nestje, maar een kitten of kat herplaatsen?</h2>
          <p>
            Moet een kitten of volwassen kat een nieuw thuis vinden? Of een paar die samen moeten verhuizen, tot 4?
            Maak dan een herplaatsing. Die gaat sneller: in drie korte stappen staat je pagina online en kun je hem delen.
          </p>
        </div>
        <Link className="btn ghost" href="/beheer/herplaatsing/nieuw">Herplaatsing aanmaken →</Link>
      </aside>

      {/* Cattery zonder nestje: alvast een catteryprofiel, zodat de cattery na controle bij Catteries staat. */}
      <aside className="herplaats-optie" aria-labelledby="cattery-optie-kop">
        <div>
          <h2 id="cattery-optie-kop">Wel een cattery, maar nu geen nestje?</h2>
          <p>
            Zet je cattery alvast op Nestje. Na een korte controle van je inschrijving bij je vereniging sta je bij
            Catteries, zodat kopers je al kunnen vinden voordat er kittens zijn.
          </p>
        </div>
        <Link className="btn ghost" href="/beheer/cattery">Catteryprofiel maken →</Link>
      </aside>
    </main>
  );
}
