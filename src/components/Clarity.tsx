'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import './clarity.css';

/**
 * Microsoft Clarity (heatmaps en sessie-opnames), alleen na toestemming van de bezoeker.
 * Het project-ID staat in de omgevingsvariabele NEXT_PUBLIC_CLARITY_ID (Vercel). Zonder die variabele
 * gebeurt er niets: geen balk, geen script. Inlog- en beheerpagina's worden nooit opgenomen.
 * De keuze staat in localStorage van de bezoeker, niet in een cookie.
 */
const ID = process.env.NEXT_PUBLIC_CLARITY_ID;
const SLEUTEL = 'nestje-clarity';
const EVENT = 'nestje-clarity-keuze';
const UITGESLOTEN = /^\/(auth|login|beheer)(\/|$)/;

type Keuze = 'ja' | 'nee';
type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[][] };

declare global {
  interface Window {
    clarity?: ClarityFn;
  }
}

function leesKeuze(): Keuze | null {
  try {
    const v = localStorage.getItem(SLEUTEL);
    return v === 'ja' || v === 'nee' ? v : null;
  } catch {
    return null;
  }
}

function bewaarKeuze(k: Keuze) {
  try {
    localStorage.setItem(SLEUTEL, k);
  } catch {
    /* privémodus zonder opslag: keuze geldt dan alleen voor deze pagina */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: k }));
}

let geladen = false;

function laadClarity() {
  if (geladen || !ID) return;
  geladen = true;
  if (!window.clarity) {
    const f: ClarityFn = (...args: unknown[]) => {
      (f.q = f.q || []).push(args);
    };
    window.clarity = f;
  }
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.clarity.ms/tag/' + encodeURIComponent(ID);
  document.head.appendChild(s);
  // Toestemming doorgeven (verplicht voor bezoekers uit de EU): wel statistiek, geen advertenties.
  window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
}

/** In de layout: laadt Clarity na toestemming en toont anders een kleine balk onderaan. */
export default function Clarity() {
  const pad = usePathname() ?? '/';
  const [keuze, setKeuze] = useState<Keuze | null | undefined>(undefined);
  const uitgesloten = UITGESLOTEN.test(pad);

  useEffect(() => {
    setKeuze(leesKeuze());
    const bij = (e: Event) => setKeuze((e as CustomEvent<Keuze>).detail);
    window.addEventListener(EVENT, bij);
    return () => window.removeEventListener(EVENT, bij);
  }, []);

  useEffect(() => {
    if (!ID) return;
    if (uitgesloten) {
      // Opname liep al (doorgeklikt naar inloggen of beheer): pagina opnieuw laden, dan stopt Clarity.
      if (geladen) window.location.reload();
      return;
    }
    if (keuze === 'ja') laadClarity();
  }, [keuze, uitgesloten]);

  if (!ID || uitgesloten || keuze !== null) return null;

  return (
    <div className="clarity-balk" role="region" aria-label="Toestemming statistieken">
      <p>
        Wij gebruiken functionele cookies voor een goed werkende website en Microsoft Clarity om het bezoekersgedrag te
        analyseren en de site te verbeteren. <Link href="/privacy#statistieken">Meer uitleg</Link>
      </p>
      <div className="clarity-knoppen">
        <button type="button" className="btn ghost" onClick={() => bewaarKeuze('nee')}>Liever niet</button>
        <button type="button" className="btn primary" onClick={() => bewaarKeuze('ja')}>Akkoord</button>
      </div>
    </div>
  );
}

/** Op de privacypagina: huidige keuze tonen en wijzigen. */
export function ClarityKeuze() {
  const [keuze, setKeuze] = useState<Keuze | null | undefined>(undefined);

  useEffect(() => {
    setKeuze(leesKeuze());
    const bij = (e: Event) => setKeuze((e as CustomEvent<Keuze>).detail);
    window.addEventListener(EVENT, bij);
    return () => window.removeEventListener(EVENT, bij);
  }, []);

  if (!ID || keuze === undefined) return null;

  function intrekken() {
    bewaarKeuze('nee');
    // Laat Clarity zijn cookies wissen, en laad de pagina opnieuw zodat de opname stopt.
    window.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
    window.location.reload();
  }

  return (
    <p className="clarity-keuze">
      {keuze === 'ja' ? (
        <>
          Je hebt toestemming gegeven.{' '}
          <button type="button" className="btn ghost" onClick={intrekken}>Toestemming intrekken</button>
        </>
      ) : (
        <>
          {keuze === 'nee' ? 'Je hebt geen toestemming gegeven.' : 'Je hebt nog geen keuze gemaakt.'}{' '}
          <button type="button" className="btn ghost" onClick={() => bewaarKeuze('ja')}>Toch toestaan</button>
        </>
      )}
    </p>
  );
}
