'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Laat het filterformulier (ZoekFilters) meteen filteren: bij elke keuze in een menu of vinkje,
 * en kort na het typen in het zoekveld. Zonder JavaScript blijft de knop "Toon" gewoon werken;
 * met JavaScript verbergt de CSS die knop via data-direct op het formulier.
 */
export default function FilterDirect() {
  const ref = useRef<HTMLSpanElement>(null);
  const router = useRouter();

  useEffect(() => {
    const form = ref.current?.closest('form');
    if (!form) return;
    form.dataset.direct = '1';
    let wacht: ReturnType<typeof setTimeout> | undefined;

    const verstuur = () => {
      clearTimeout(wacht);
      const params = new URLSearchParams();
      for (const [k, v] of new FormData(form)) {
        const waarde = String(v).trim();
        if (waarde) params.set(k, waarde);
      }
      const qs = params.toString();
      const doel = form.getAttribute('action') || '/kittens';
      router.push(qs ? `${doel}?${qs}` : doel, { scroll: false });
    };
    const bijWijziging = (e: Event) => {
      // Het zoekveld verstuurt al na het typen (zie bijTypen); "change" bij het verlaten zou dubbel zijn.
      if ((e.target as HTMLInputElement).type === 'search') return;
      verstuur();
    };
    const bijTypen = (e: Event) => {
      if ((e.target as HTMLInputElement).type !== 'search') return;
      clearTimeout(wacht);
      wacht = setTimeout(verstuur, 600);
    };
    const bijVersturen = (e: Event) => {
      e.preventDefault();
      verstuur();
    };

    form.addEventListener('change', bijWijziging);
    form.addEventListener('input', bijTypen);
    form.addEventListener('submit', bijVersturen);
    return () => {
      clearTimeout(wacht);
      form.removeEventListener('change', bijWijziging);
      form.removeEventListener('input', bijTypen);
      form.removeEventListener('submit', bijVersturen);
      delete form.dataset.direct;
    };
  }, [router]);

  return <span ref={ref} hidden />;
}
