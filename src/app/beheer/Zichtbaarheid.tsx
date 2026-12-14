'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useState } from 'react';
import { useToast } from '@/components/Toast';
import { metTimeout } from '@/lib/nest';
import type { Nest } from '@/lib/types';

type Props = { nest: Nest; supabase: SupabaseClient; onNest: (patch: Partial<Nest>) => void };

/**
 * Aan of uit in het openbare overzicht. Staat bovenaan het beheer, zodat je het niet hoeft te zoeken.
 * De provincie zelf hoeft niet meer apart gekozen te worden: die vullen we automatisch in zodra de
 * postcode en het huisnummer zijn ingevuld (bij Gegevens).
 */
export default function Zichtbaarheid({ nest, supabase, onNest }: Props) {
  const toast = useToast();
  const [fout, setFout] = useState('');

  async function zetAan(aan: boolean) {
    if (aan === nest.in_overzicht) return;
    if (aan && !nest.provincie) return setFout('Vul eerst je postcode en huisnummer in bij Gegevens, dan kunnen kopers in de buurt je vinden.');
    setFout('');
    let error: { message?: string } | null = null;
    try {
      ({ error } = await metTimeout(supabase.from('nests').update({ in_overzicht: aan }).eq('id', nest.id)));
    } catch (e) {
      error = e instanceof Error ? e : new Error('Opslaan lukte niet.');
    }
    if (error) return setFout('Opslaan lukte niet. Probeer het opnieuw.');
    onNest({ in_overzicht: aan });
    toast(aan ? 'Aangemeld voor het overzicht' : 'Uit het overzicht gehaald');
  }

  return (
    <section className="panel zichtbaar" id="sectie-overzicht" aria-labelledby="zb-kop">
      <h2 id="zb-kop">Gevonden worden op Nestje</h2>
      <p className="hint" style={{ marginTop: -4 }}>
        Zet je nestje in het overzicht op nestje.kattenverzorging.com/kittens. Je nummer staat er niet op. Voordat het verschijnt,
        bekijken we je nestje eerst, meestal binnen 24 uur.
      </p>
      <div className="veld">
        <span>In het overzicht</span>
        <div className="seg" role="group" aria-label="In het overzicht">
          <button type="button" aria-pressed={!nest.in_overzicht} onClick={() => zetAan(false)}>Uit</button>
          <button type="button" aria-pressed={nest.in_overzicht} onClick={() => zetAan(true)}>Aan</button>
        </div>
      </div>
      {fout && <p className="fout" role="alert">{fout}</p>}
    </section>
  );
}
