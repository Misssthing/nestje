'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useState } from 'react';
import type { KittenMetFotos, Nest } from '@/lib/types';

type Props = {
  nest: Nest;
  kitten: KittenMetFotos;
  supabase: SupabaseClient;
  onNest: (patch: Partial<Nest>) => void;
  eersteNestje: boolean;
};

/** Spring naar een onderdeel van deze pagina. */
function ganaar(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Lichte versie van de gewone Checklist (zie ../Checklist.tsx), toegespitst op een herplaatsing:
 * die heeft geen moederfoto, ras of stamboomgegevens nodig om in het overzicht te komen — alleen
 * een foto van het kitten zelf, en "In het overzicht" met een provincie.
 */
export default function HerplaatsingChecklist({ nest, kitten, supabase, onNest, eersteNestje }: Props) {
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState('');

  // Net als bij een gewoon nestje: je allereerste nestje gaat pas open na controle. Een herplaatsing
  // heeft geen moederfoto nodig (zie de database: soort "herplaatsing" telt daarin altijd mee), dus
  // anders dan bij een gewoon nestje is er geen extra eis naast de controle zelf.
  const linkWerkt = !eersteNestje || nest.controle_status === 'goedgekeurd';

  const missend: { id: string; tekst: string; plek: string }[] = [];
  if (kitten.kitten_photos.length === 0) {
    missend.push({ id: 'foto', tekst: `Foto van ${kitten.naam}`, plek: 'sectie-kitten' });
  }
  if (!(nest.in_overzicht && nest.provincie)) {
    missend.push({ id: 'overzicht', tekst: 'In het overzicht aan, met je provincie', plek: 'sectie-overzicht' });
  }

  async function opnieuw() {
    setBezig(true);
    setFout('');
    const { error } = await supabase.from('nests').update({ controle_status: 'wacht' }).eq('id', nest.id);
    setBezig(false);
    if (error) setFout('Opnieuw indienen lukte niet. Probeer het opnieuw.');
    else onNest({ controle_status: 'wacht' });
  }

  let stand: { soort: 'ok' | 'wacht' | 'actie' | 'info'; kop: string; tekst: string };
  if (nest.afgerond) {
    stand = {
      soort: 'info',
      kop: 'Deze herplaatsing is afgerond',
      tekst: 'Je pagina blijft bestaan. De herplaatsing staat niet meer in het overzicht.',
    };
  } else if (nest.controle_status === 'aanpassen') {
    stand = {
      soort: 'actie',
      kop: 'Pas je herplaatsing aan voor het overzicht',
      tekst: nest.controle_reden?.trim() || 'Bij de controle viel ons iets op. Kijk je gegevens na.',
    };
  } else if (missend.length) {
    stand = {
      soort: 'info',
      kop: `Nog ${missend.length === 1 ? '1 stap' : `${missend.length} stappen`} tot het overzicht`,
      tekst: linkWerkt
        ? 'Je link werkt al en je kunt hem delen. Voor het overzicht ontbreekt nog het volgende:'
        : 'Je link werkt nog niet: dit is je eerste nestje, en zo’n nestje bekijkt Nestje eerst (dat duurt meestal niet lang). Voor het overzicht ontbreekt ook nog:',
    };
  } else if (nest.controle_status === 'wacht') {
    stand = {
      soort: 'wacht',
      kop: 'In controle',
      tekst: linkWerkt
        ? 'We bekijken deze herplaatsing voordat hij in het overzicht komt, meestal binnen 24 uur. Je krijgt een mail. Je link werkt al.'
        : 'We bekijken je allereerste nestje eerst, voordat je link opengaat (meestal binnen 24 uur). Je krijgt een mail zodra dat zover is.',
    };
  } else {
    stand = { soort: 'ok', kop: 'Staat in het overzicht', tekst: 'Kopers vinden deze herplaatsing nu ook via Nestje.' };
  }

  return (
    <section className="panel checklist" aria-label="Status van je herplaatsing">
      <div className={`cl-stand ${stand.soort}`} role={stand.soort === 'actie' ? 'alert' : undefined}>
        <strong>{stand.kop}</strong>
        <p>{stand.tekst}</p>
        {stand.soort === 'actie' && (
          <>
            <p className="hint" style={{ margin: '6px 0 0' }}>
              Iets aangepast? Dan gaat deze herplaatsing vanzelf opnieuw in controle.
            </p>
            <button className="btn primary klein" style={{ marginTop: 10 }} disabled={bezig} onClick={opnieuw}>
              {bezig ? 'Bezig…' : 'Ik heb het aangepast, controleer opnieuw'}
            </button>
            {fout && <p className="fout">{fout}</p>}
          </>
        )}
        {missend.length > 0 && (stand.soort === 'info') && (
          <ul className="cl-lijst" style={{ marginTop: 10 }}>
            {missend.map((m) => (
              <li key={m.id}>
                <span className="cl-vink" aria-hidden="true" />
                <div>
                  <strong>{m.tekst}</strong>
                </div>
                <button className="linkknop" onClick={() => ganaar(m.plek)}>
                  Naar instellen
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
