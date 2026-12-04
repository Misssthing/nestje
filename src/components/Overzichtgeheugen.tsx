'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

const SLEUTEL = 'nestje-overzicht';

/** Onthoudt het laatst bekeken overzicht (met filters), zodat je vanaf een nestje terug kunt. */
export function OnthoudOverzicht() {
  const pad = usePathname();
  const zoek = useSearchParams();
  useEffect(() => {
    try {
      const q = zoek.toString();
      sessionStorage.setItem(SLEUTEL, q ? `${pad}?${q}` : pad);
    } catch {
      // Geen opslag beschikbaar: dan gaat de terugknop gewoon naar alle kittens
    }
  }, [pad, zoek]);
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
