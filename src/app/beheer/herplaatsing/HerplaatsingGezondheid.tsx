'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useToast } from '@/components/Toast';
import type { Nest } from '@/lib/types';
import { GEZONDHEID_NEST, type VertrouwenVeld } from '@/lib/vertrouwen';

type Props = { nest: Nest; supabase: SupabaseClient; onNest: (patch: Partial<Nest>) => void };

/**
 * Gezondheid voor een herplaatsing: dezelfde vinkjes als bij een gewoon nestje (GezondheidPaneel),
 * maar zonder "Vertrouwen en kennismaken" — die gaat over de ouders en het nestje, en dat is er bij
 * een herplaatsing niet. Elk vinkje wordt direct opgeslagen, net als bij een gewoon nestje.
 */
export default function HerplaatsingGezondheid({ nest, supabase, onNest }: Props) {
  const toast = useToast();

  async function zet(patch: Partial<Nest>, melding: string) {
    const vorig = Object.fromEntries(Object.keys(patch).map((k) => [k, nest[k as keyof Nest]])) as Partial<Nest>;
    onNest(patch);
    const { error } = await supabase.from('nests').update(patch).eq('id', nest.id);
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

  return (
    <section className="panel" id="sectie-gezondheid" aria-labelledby="gv-kop">
      <h2 id="gv-kop">Gezondheid</h2>
      <p className="hint" style={{ marginTop: -4 }}>
        Vink alleen aan wat klopt; wat je niet aanvinkt, komt niet op de pagina.
      </p>

      <div className="veld">
        <span>Wat betekenen de gezondheidsvinkjes?</span>
        <div className="seg" role="group" aria-label="Wat betekenen de gezondheidsvinkjes?">
          <button
            type="button"
            aria-pressed={!nest.gezondheid_bij_verhuizing}
            onClick={() => nest.gezondheid_bij_verhuizing && zet({ gezondheid_bij_verhuizing: false }, 'Gezondheid: al gedaan')}
          >
            Al gedaan
          </button>
          <button
            type="button"
            aria-pressed={nest.gezondheid_bij_verhuizing}
            onClick={() => !nest.gezondheid_bij_verhuizing && zet({ gezondheid_bij_verhuizing: true }, 'Gezondheid: bij verhuizing')}
          >
            Geregeld bij verhuizing
          </button>
        </div>
      </div>

      <div className="gv-lijst">{GEZONDHEID_NEST.map(([v, l]) => vink(v, l))}</div>
      <details className="waarom">
        <summary>Waarom gechipt en ingeënt?</summary>
        <p>
          Met een chip vindt een kat die wegloopt of zoekraakt veel makkelijker zijn weg terug naar huis. Entingen
          beschermen tegen kattenziekte en niesziekte.
        </p>
      </details>
    </section>
  );
}
