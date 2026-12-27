'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/browser';

type Tab = { id: string; label: string; href: string };

const TABS: Tab[] = [
  { id: 'kittens', label: 'Kittens', href: '/kittens' },
  { id: 'herplaatsing', label: 'Herplaatsing', href: '/kittens?soort=herplaatsing' },
  { id: 'vondeling', label: 'Vondelingen', href: '/kittens?soort=vondeling' },
  { id: 'catteries', label: 'Catteries', href: '/catteries' },
  { id: 'kennis', label: 'Kenniscentrum', href: '/kenniscentrum' },
];

/** Artikelen die bij het kenniscentrum horen: daar staat dat tabblad aan. */
const KENNIS = ['/kenniscentrum', '/kat-herplaatsen', '/eerste-dagen', '/gezondheidstesten-kittens', '/kitten-castreren-steriliseren', '/kitten-reserveren', '/koopovereenkomst-kitten', '/niet-voor-de-fok', '/raskitten-zonder-stamboom', '/handboek'];

function actiefTab(pad: string, soort: string | null): string | null {
  if (pad === '/kittens' || pad.startsWith('/kittens/')) {
    if (soort === 'herplaatsing') return 'herplaatsing';
    if (soort === 'vondeling') return 'vondeling';
    return 'kittens';
  }
  if (pad.startsWith('/catteries') || pad.startsWith('/van/')) return 'catteries';
  if (KENNIS.some((k) => pad === k || pad.startsWith(`${k}/`))) return 'kennis';
  return null;
}

function Tabs({ actief }: { actief: string | null }) {
  // Op mobiel is de rij veegbaar: schuif hem zo dat het actieve tabblad in beeld staat (alleen horizontaal).
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = ref.current;
    const a = nav?.querySelector<HTMLElement>('a.actief');
    if (!nav || !a || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = Math.max(0, a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2);
  }, [actief]);
  return (
    <nav ref={ref} className="sitekop-tabs" aria-label="Onderdelen van Nestje">
      {TABS.map((t) => (
        <Link key={t.id} href={t.href} className={t.id === actief ? 'actief' : undefined} aria-current={t.id === actief ? 'page' : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

function TabsMetPad() {
  const pad = usePathname() ?? '';
  const sp = useSearchParams();
  return <Tabs actief={actiefTab(pad, sp?.get('soort') ?? null)} />;
}

/** Tabbladen; met `vast` zonder actief tabblad (terugval tijdens Suspense). */
export function KopTabs({ vast = false }: { vast?: boolean }) {
  return vast ? <Tabs actief={null} /> : <TabsMetPad />;
}

/** Rechts in de kop: "Plaats je nestje" + "Inloggen", of "Mijn nestjes" als je al bent ingelogd. */
export function KopAccount() {
  const supabase = useMemo(() => createClient(), []);
  const [ingelogd, setIngelogd] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setIngelogd(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_e, sessie) => setIngelogd(Boolean(sessie)));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  return (
    <div className="sitekop-acties">
      {ingelogd ? (
        <Link href="/beheer" className="btn groen klein">Mijn nestjes</Link>
      ) : (
        <>
          <Link href="/verkopen" className="btn groen klein sitekop-plaats">
            <span aria-hidden="true">+</span> Plaats je nestje
          </Link>
          <Link href="/login?terug=1" className="btn ghost klein sitekop-login" aria-label="Inloggen">
            {/* Op smalle telefoons alleen het poppetje, zodat "van kattenverzorging.com" bij het logo past. */}
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
            </svg>
            <span className="sitekop-login-tekst">Inloggen</span>
          </Link>
        </>
      )}
    </div>
  );
}
