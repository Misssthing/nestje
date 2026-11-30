'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useState } from 'react';
import type { KittenMetFotos, Nest } from '@/lib/types';
import { GEZONDHEID_NEST } from '@/lib/vertrouwen';

type Props = {
  nest: Nest;
  kitten: KittenMetFotos;
  supabase: SupabaseClient;
  onNest: (patch: Partial<Nest>) => void;
  eersteNestje: boolean;
};

type Stap = {
  id: string;
  tekst: string;
  uitleg: string;
  klaar: boolean;
  plek: string;
  /** Nodig om in het openbare overzicht te komen (anders alleen aanbevolen) */
  voorOverzicht: boolean;
};

/** Spring naar een onderdeel van deze pagina. */
function ganaar(plek: string) {
  const el = document.getElementById(plek);
  if (!el) return;
  const details = el.matches('details') ? (el as HTMLDetailsElement) : el.querySelector('details');
  if (details) details.open = true;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Lichte versie van de gewone Checklist (zie ../Checklist.tsx), toegespitst op een herplaatsing: die
 * heeft geen moederfoto of ras nodig om in het overzicht te komen — alleen een foto van het kitten
 * zelf, en "In het overzicht" met een provincie. Stamboomgegevens en gezondheid zijn niet nodig voor
 * het overzicht (zie nestje_stamboom_compleet: "Stamboom: Ja" is bij herplaatsing al genoeg), maar
 * staan er wel aanbevolen bij, zodat een verkoper ziet dat ze er nog zijn om in te vullen.
 */
export default function HerplaatsingChecklist({ nest, kitten, supabase, onNest, eersteNestje }: Props) {
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState('');

  // Net als bij een gewoon nestje: je allereerste nestje gaat pas open na controle. Een herplaatsing
  // heeft geen moederfoto nodig (zie de database: soort "herplaatsing" telt daarin altijd mee), dus
  // anders dan bij een gewoon nestje is er geen extra eis naast de controle zelf.
  const linkWerkt = !eersteNestje || nest.controle_status === 'goedgekeurd';

  const lijst: Stap[] = [
    {
      id: 'foto',
      tekst: `Foto van ${kitten.naam}`,
      uitleg: 'Minstens één foto. Zonder dit komt de herplaatsing niet in het overzicht.',
      klaar: kitten.kitten_photos.length > 0,
      plek: 'sectie-kitten',
      voorOverzicht: true,
    },
  ];
  if (nest.stamboom === true) {
    lijst.push({
      id: 'stamboom',
      tekst: 'Stamboomgegevens',
      uitleg: 'Organisatie, catterynaam en de naam van de vader. Niet nodig om “Stamboom: Ja” te tonen, maar geeft Nestje iets om te controleren.',
      klaar: Boolean(nest.stamboom_organisatie && nest.cattery?.trim() && nest.vader_naam?.trim()),
      plek: 'sectie-gegevens',
      voorOverzicht: false,
    });
  }
  lijst.push({
    id: 'gezondheid',
    tekst: 'Gezondheid',
    uitleg: 'Vink aan wat geregeld is, zoals chip en entingen.',
    klaar: GEZONDHEID_NEST.some(([v]) => Boolean(nest[v])),
    plek: 'sectie-gezondheid',
    voorOverzicht: false,
  });
  lijst.push({
    id: 'overzicht',
    tekst: 'In het overzicht van Nestje',
    uitleg: nest.in_overzicht
      ? 'Kies bij “Gevonden worden op Nestje” ook je provincie, dan kunnen kopers in de buurt je vinden.'
      : 'Zet bij “Gevonden worden op Nestje” het overzicht aan en kies je provincie.',
    klaar: Boolean(nest.in_overzicht && nest.provincie),
    plek: 'sectie-overzicht',
    voorOverzicht: true,
  });

  const klaar = lijst.filter((s) => s.klaar).length;
  const alles = klaar === lijst.length;
  const missendVoorOverzicht = lijst.filter((s) => s.voorOverzicht && !s.klaar);

  async function opnieuw() {
    setBezig(true);
    setFout('');
    const { error } = await supabase.from('nests').update({ controle_status: 'wacht' }).eq('id', nest.id);
    setBezig(false);
    if (error) setFout('Opnieuw indienen lukte niet. Probeer het opnieuw.');
    else onNest({ controle_status: 'wacht' });
  }

  let stand: { soort: 'ok' | 'wacht' | 'actie' | 'info'; kop: string; tekst: string; knopPlek?: string };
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
  } else if (missendVoorOverzicht.length) {
    stand = {
      soort: 'info',
      kop: `Nog ${missendVoorOverzicht.length === 1 ? '1 stap' : `${missendVoorOverzicht.length} stappen`} tot het overzicht`,
      tekst: linkWerkt
        ? 'Je link werkt al en je kunt hem delen. Wil je ook in het overzicht, maak dan de stappen met een ster af.'
        : 'Je link werkt nog niet: dit is je eerste nestje, en zo’n nestje bekijkt Nestje eerst (dat duurt meestal niet lang). Maak ook de stappen met een ster af.',
      knopPlek: missendVoorOverzicht[0].plek,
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
    <section className="panel checklist" aria-labelledby="hcl-kop">
      <div className={`cl-stand ${stand.soort}`} role={stand.soort === 'actie' ? 'alert' : undefined}>
        <strong>{stand.kop}</strong>
        <p>{stand.tekst}</p>
        {stand.knopPlek && (
          <button className="btn primary klein" style={{ marginTop: 10 }} onClick={() => ganaar(stand.knopPlek!)}>
            Nu instellen
          </button>
        )}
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
      </div>

      <details open={!alles}>
        <summary className="cl-kop" id="hcl-kop">
          <span>Deze herplaatsing compleet maken</span>
          <span className="cl-teller">{klaar} van {lijst.length}</span>
        </summary>
        <div className="cl-balk" aria-hidden="true">
          <span style={{ width: `${(klaar / lijst.length) * 100}%` }} />
        </div>
        <ol className="cl-lijst">
          {lijst.map((s) => (
            <li key={s.id} className={s.klaar ? 'cl-klaar' : ''}>
              <span className="cl-vink" aria-hidden="true">{s.klaar ? '✓' : ''}</span>
              <div>
                <strong>
                  {s.tekst}
                  {s.voorOverzicht && <span className="cl-ster" title="Nodig voor het overzicht"> *</span>}
                </strong>
                {!s.klaar && <span className="cl-uitleg">{s.uitleg}</span>}
              </div>
              {!s.klaar && (
                <button className="linkknop" onClick={() => ganaar(s.plek)}>
                  Naar invullen
                </button>
              )}
              <span className="sr-only">{s.klaar ? 'Klaar' : 'Nog te doen'}</span>
            </li>
          ))}
        </ol>
        <p className="hint" style={{ marginBottom: 0 }}>* Nodig om in het overzicht van Nestje te komen.</p>
      </details>
    </section>
  );
}
