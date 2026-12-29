'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useToast } from '@/components/Toast';
import { isKatHerplaatsing } from '@/lib/nest';
import type { Nest } from '@/lib/types';
import { GEZONDHEID_NEST, vertrouwenHerplaatsing, toonCastratieAfspraak, type VertrouwenVeld } from '@/lib/vertrouwen';

type Props = { nest: Nest; supabase: SupabaseClient; onNest: (patch: Partial<Nest>) => void; aantal: number };

/**
 * Gezondheid en kennismaken voor een herplaatsing: dezelfde vinkjes als bij een gewoon nestje
 * (GezondheidPaneel), maar "Kennismaken" gebruikt vertrouwenHerplaatsing voor passende tekst (geen
 * "moeder", maar het kitten zelf) en laat "Stamboompapieren gaan mee" alleen zien als Stamboom aan
 * staat. Elk vinkje wordt direct opgeslagen, net als bij een gewoon nestje.
 */
export default function HerplaatsingGezondheid({ nest, supabase, onNest, aantal }: Props) {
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

  const kennismaken = vertrouwenHerplaatsing(isKatHerplaatsing(nest), aantal).filter(([v]) => {
    if (v === 'stamboom_papieren') return nest.stamboom === true;
    if (v === 'castratie_afspraak') return toonCastratieAfspraak(nest);
    return true;
  });

  return (
    <section className="panel" id="sectie-gezondheid" aria-labelledby="gv-kop">
      <h2 id="gv-kop">Gezondheid</h2>
      <p className="hint" style={{ marginTop: -4 }}>
        Vink alleen aan wat klopt; wat je niet aanvinkt, komt niet op de pagina.
      </p>

      <div className="gv-lijst">{GEZONDHEID_NEST.map(([v, l]) => vink(v, l))}</div>
      {!nest.gecastreerd && !isKatHerplaatsing(nest) && (
        <p className="hint" style={{ marginTop: 10 }}>
          Nog niet gecastreerd of gesteriliseerd? Bespreek met de nieuwe eigenaar wanneer het gebeurt, en zet het in de
          overeenkomst.{' '}
          <a href="/kitten-castreren-steriliseren" target="_blank" rel="noopener">Uitleg om door te sturen ↗</a>
        </p>
      )}
      <details className="waarom">
        <summary>Waarom gechipt en ingeënt?</summary>
        <p>
          Met een chip vindt een kat die wegloopt of zoekraakt veel makkelijker zijn weg terug naar huis. Entingen
          beschermen tegen kattenziekte en niesziekte.
        </p>
      </details>

      <h3 className="gv-sub">Kennismaken</h3>
      <div className="gv-lijst">{kennismaken.map(([v, l]) => vink(v, l))}</div>
    </section>
  );
}
