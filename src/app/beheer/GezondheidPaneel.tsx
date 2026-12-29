'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useToast } from '@/components/Toast';
import { metTimeout } from '@/lib/nest';
import type { Nest } from '@/lib/types';
import { GEZONDHEID_NEST, VERTROUWEN_NEST, toonCastratieAfspraak, type VertrouwenVeld } from '@/lib/vertrouwen';

type Props = { nest: Nest; supabase: SupabaseClient; onNest: (patch: Partial<Nest>) => void };

/** Gezondheid en vertrouwen voor het hele nestje. Elk vinkje wordt direct opgeslagen. */
export default function GezondheidPaneel({ nest, supabase, onNest }: Props) {
  const toast = useToast();

  async function zet(patch: Partial<Nest>, melding: string) {
    const vorig = Object.fromEntries(Object.keys(patch).map((k) => [k, nest[k as keyof Nest]])) as Partial<Nest>;
    onNest(patch);
    let error: { message?: string } | null = null;
    try {
      ({ error } = await metTimeout(supabase.from('nests').update(patch).eq('id', nest.id)));
    } catch (e) {
      error = e instanceof Error ? e : new Error('Opslaan lukte niet.');
    }
    if (error) {
      onNest(vorig);
      toast('Opslaan lukte niet');
    } else toast(melding);
  }

  const vink = (veld: VertrouwenVeld, label: string) => {
    const aan = Boolean(nest[veld]);
    return (
      <label key={veld} className={`gv-vink${aan ? ' aan' : ''}`}>
        <input type="checkbox" checked={aan} onChange={() => zet({ [veld]: !aan } as Partial<Nest>, `${label}: ${aan ? 'uit' : 'aan'}`)} />
        <span>{label}</span>
      </label>
    );
  };

  const vertrouwen = VERTROUWEN_NEST.filter(([v]) => {
    if (v === 'stamboom_papieren') return nest.stamboom === true;
    if (v === 'castratie_afspraak') return toonCastratieAfspraak(nest);
    if (v === 'ouders_te_zien') return nest.soort !== 'vondeling';
    return true;
  });

  return (
    <section className="panel" id="sectie-gezondheid" aria-labelledby="gv-kop">
      <h2 id="gv-kop">Gezondheid en vertrouwen</h2>
      <p className="hint" style={{ marginTop: -4 }}>
        Vink aan wat geregeld is bij verhuizing. Geldt voor het hele nestje. Wat je niet aanvinkt, komt niet op je pagina.
        Kopers kunnen hier straks op zoeken.
      </p>

      <h3 className="gv-sub">Gezondheid</h3>
      <div className="gv-lijst">{GEZONDHEID_NEST.map(([v, l]) => vink(v, l))}</div>
      {!nest.gecastreerd && (
        <p className="hint" style={{ marginTop: 10 }}>
          Verhuizen de kittens niet gecastreerd of gesteriliseerd? Bespreek met de koper wanneer het gebeurt, en zet het in de
          koopovereenkomst. Vink het daarna hieronder aan, dan zien kopers het ook.{' '}
          <a href="/kitten-castreren-steriliseren" target="_blank" rel="noopener">Uitleg om door te sturen ↗</a>
        </p>
      )}
      <details className="waarom">
        <summary>Waarom gechipt en ingeënt voordat een kitten verhuist?</summary>
        <p>
          Met een chip vindt een kitten dat wegloopt of zoekraakt veel makkelijker zijn weg terug naar huis. De eerste enting
          beschermt tegen kattenziekte en niesziekte, die voor jonge kittens heel gevaarlijk zijn. Verplicht is het niet, maar we raden
          het van harte aan. En kopers zien het graag op je pagina.
        </p>
      </details>

      <h3 className="gv-sub">Vertrouwen en kennismaken</h3>
      <div className="gv-lijst">{vertrouwen.map(([v, l]) => vink(v, l))}</div>
    </section>
  );
}
