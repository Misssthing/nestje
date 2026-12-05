'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useLayoutEffect, useState } from 'react';

const SLEUTEL = 'nestje-overzicht';
const SCROLL_SLEUTEL = 'nestje-overzicht-scroll';

/**
 * Onthoudt het laatst bekeken overzicht (met filters) én hoe ver je daarin gescrold had, zodat je
 * vanaf een nestje terug kunt naar precies je kaarten — niet weer bovenaan bij de hero/kop.
 */
export function OnthoudOverzicht() {
  const pad = usePathname();
  const zoek = useSearchParams();
  const q = zoek.toString();
  const href = q ? `${pad}?${q}` : pad;

  // Vóór het eerste scherm: als dit precies het overzicht is waar je eerder was, spring meteen naar
  // die scrollpositie. Dit moet vóór de verf gebeuren (useLayoutEffect), anders flitst de hero/kop nog
  // even in beeld voordat er teruggescrold wordt. We zetten ook de browser zelf op "manual", anders
  // probeert die er met zijn eigen (tragere) scrollherstel overheen te schrijven.
  useLayoutEffect(() => {
    try {
      if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
      const opgeslagen = JSON.parse(sessionStorage.getItem(SCROLL_SLEUTEL) || 'null');
      if (opgeslagen && opgeslagen.href === href && typeof opgeslagen.y === 'number') {
        window.scrollTo(0, opgeslagen.y);
      }
    } catch {
      // Geen opslag beschikbaar: dan begin je gewoon bovenaan
    }
  }, [href]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SLEUTEL, href);
    } catch {
      // Geen opslag beschikbaar: dan gaat de terugknop gewoon naar alle kittens
    }
    const onthoudScroll = () => {
      try {
        sessionStorage.setItem(SCROLL_SLEUTEL, JSON.stringify({ href, y: window.scrollY }));
      } catch {
        // Geen opslag beschikbaar: dan begin je bij terugkeer gewoon bovenaan
      }
    };
    window.addEventListener('scroll', onthoudScroll, { passive: true });
    return () => window.removeEventListener('scroll', onthoudScroll);
  }, [href]);
  return null;
}

/** "← Terug naar Brits korthaar": terug naar het overzicht zoals de koper het had gefilterd. */
export function TerugNaarOverzicht({ className }: { className?: string }) {
  const router = useRouter();
  const [doel, setDoel] = useState({ href: '/kittens', tekst: '← Alle kittens' });
  // Alleen als deze pagina écht vanaf het overzicht is geopend (de browser onthoudt dat zelf via
  // document.referrer) kunnen we met de "echte" terug-navigatie werken, en dan scrolt de browser
  // vanzelf terug naar waar je in de kaarten was — in plaats van weer bovenaan te beginnen.
  const [kanTerugNaviguren, setKanTerugNaviguren] = useState(false);
  useEffect(() => {
    try {
      const href = sessionStorage.getItem(SLEUTEL);
      if (!href || !href.startsWith('/kittens')) return;
      const params = new URLSearchParams(href.split('?')[1] ?? '');
      const ras = params.get('ras');
      const geslacht = params.get('geslacht');
      const provincie = params.get('provincie');
      let tekst = '← Alle kittens';
      if (ras) tekst = `← Terug naar ${ras}`;
      else if (geslacht === 'kater') tekst = '← Terug naar de katers';
      else if (geslacht === 'poes') tekst = '← Terug naar de poezen';
      else if (provincie) tekst = `← Terug naar ${provincie}`;
      else if ([...params.keys()].length) tekst = '← Terug naar je zoekresultaten';
      setDoel({ href, tekst });
      const verwijzer = document.referrer ? new URL(document.referrer).pathname : '';
      setKanTerugNaviguren(verwijzer.startsWith('/kittens'));
    } catch {
      // Geen opslag beschikbaar: standaardlink blijft staan
    }
  }, []);
  if (kanTerugNaviguren) {
    return (
      <a href={doel.href} className={className} onClick={(e) => { e.preventDefault(); router.back(); }}>
        {doel.tekst}
      </a>
    );
  }
  return (
    <Link href={doel.href} className={className}>
      {doel.tekst}
    </Link>
  );
}
