'use client';

import { useEffect, useState } from 'react';
import {
  BINNEN_BUITEN,
  JA_NEE,
  KAN_MET,
  KAN_MET_KINDEREN,
  KAN_MET_VELDEN,
  KARAKTER,
  MAX_KARAKTER,
  NIEUWE_MENSEN,
  PAST_NIET,
  THUIS_NODIG,
  ZINDELIJK,
} from '@/lib/herplaatsing';
import type { Kitten } from '@/lib/types';

type Props = {
  kitten: Kitten;
  onWijzig: (patch: Partial<Kitten>, melding?: string) => void;
  /** Nieuwe herplaatsing: de vragen en het gedrag zijn nodig voor het overzicht (rode ster). */
  verplicht: boolean;
};

type EenKeuze = 'binnen_buiten' | 'met_katten' | 'met_honden' | 'met_kinderen' | 'zindelijk' | 'alleen_thuis' | 'nieuwe_mensen' | 'bang_dierenarts' | 'medicijnen' | 'speciaal_voer';
type Lijst = 'karakter' | 'thuis_nodig' | 'past_niet';

/**
 * Herplaatsing: eerlijke informatie per kat. Verplicht (nieuwe herplaatsingen): andere katten, honden,
 * kinderen en gedrag. Optioneel (herplaatsing dieper, 17 dec 2026): karakter, praktische vragen, wat het
 * nieuwe thuis nodig heeft en wat niet past, medicijnen en speciaal voer. Elk antwoord wordt direct
 * opgeslagen, net als de rest van de kaart. Nog een keer klikken op een gekozen antwoord wist het.
 * De toon is bewust niet-oordelend: eerlijkheid helpt de juiste plek te vinden.
 */
export default function EerlijkeInfo({ kitten, onWijzig, verplicht }: Props) {
  const [gedrag, setGedrag] = useState(kitten.gedrag ?? '');
  const [medisch, setMedisch] = useState(kitten.medisch ?? '');
  const [karakterMelding, setKarakterMelding] = useState('');
  useEffect(() => setGedrag(kitten.gedrag ?? ''), [kitten.gedrag]);
  useEffect(() => setMedisch(kitten.medisch ?? ''), [kitten.medisch]);
  const ster = verplicht ? <span className="verplicht" aria-hidden="true">*</span> : null;
  const naam = kitten.naam;

  /** Eén antwoord kiezen; nog eens klikken op het gekozen antwoord wist het weer. */
  const seg = (veld: EenKeuze, titel: React.ReactNode, opties: [string, string, ...string[]][], aria: string) => (
    <div className="veld" style={{ margin: 0 }}>
      <span>{titel}</span>
      <div className="seg" role="group" aria-label={aria}>
        {opties.map(([w, label]) => (
          <button
            key={w}
            type="button"
            aria-pressed={kitten[veld] === w}
            onClick={() => onWijzig({ [veld]: kitten[veld] === w ? null : w } as Partial<Kitten>, 'Opgeslagen')}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );

  /** Meerdere woorden aanklikken (zelfde knoppen als de vachtkleuren). */
  const chips = (veld: Lijst, titel: React.ReactNode, opties: [string, string][], aria: string, max?: number) => {
    const huidig = kitten[veld] ?? [];
    const wissel = (w: string) => {
      const aan = huidig.includes(w);
      if (!aan && max && huidig.length >= max) {
        setKarakterMelding(`Kies er maximaal ${max}. Klik eerst een ander woord uit.`);
        return;
      }
      setKarakterMelding('');
      // Volgorde van de lijst aanhouden, dan staat het op de pagina altijd hetzelfde.
      const nieuw = opties.map(([k]) => k).filter((k) => (k === w ? !aan : huidig.includes(k)));
      onWijzig({ [veld]: nieuw.length ? nieuw : null } as Partial<Kitten>, 'Opgeslagen');
    };
    return (
      <div className="veld" style={{ margin: 0 }}>
        <span>{titel}</span>
        <div className="gz" role="group" aria-label={aria}>
          {opties.map(([w, label]) => (
            <button key={w} type="button" aria-pressed={huidig.includes(w)} onClick={() => wissel(w)}>
              {label}
            </button>
          ))}
        </div>
        {max && karakterMelding && (
          <p className="hint" role="status" style={{ color: 'var(--opt)' }}>{karakterMelding}</p>
        )}
      </div>
    );
  };

  const opt = <small className="opt">optioneel</small>;

  return (
    <div className="eerlijk">
      <h3 className="gv-sub" style={{ marginTop: 4 }}>Wat past bij {naam}?</h3>
      <p className="hint" style={{ marginTop: -4 }}>
        Er is geen goed of fout antwoord. Hoe eerlijker je bent, hoe beter de nieuwe plek past, en hoe kleiner de kans dat{' '}
        {naam} terug moet.
      </p>

      {chips('karakter', <>Karakter in een paar woorden {opt}</>, KARAKTER, 'Karakter', MAX_KARAKTER)}

      <label className="veld" style={{ margin: 0 }}>
        <span>Hoe is {naam} in huis? {ster}</span>
        <textarea
          value={gedrag}
          maxLength={1000}
          rows={4}
          placeholder="Bijv. “Heeft een paar weken nodig om te wennen, daarna heel aanhankelijk. Ligt graag op schoot, schrikt van harde geluiden en plast soms naast de bak bij stress.”"
          onChange={(e) => setGedrag(e.target.value)}
          onBlur={() => {
            const g = gedrag.trim();
            if (g !== (kitten.gedrag ?? '')) onWijzig({ gedrag: g || null }, 'Opgeslagen');
          }}
        />
        <p className="hint">Karakter en gedrag, ook de minder makkelijke kanten. Waarom {naam} weg moet, vertel je bij Gegevens.</p>
      </label>

      {seg('binnen_buiten', 'Binnen of buiten', BINNEN_BUITEN, 'Binnen of buiten')}

      {KAN_MET_VELDEN.map(([veld, wie]) => (
        <div key={veld}>{seg(veld, <>Kan met {wie} {ster}</>, veld === 'met_kinderen' ? KAN_MET_KINDEREN : KAN_MET, `Kan met ${wie}`)}</div>
      ))}

      <h3 className="gv-sub">Meer over {naam} {opt}</h3>
      <p className="hint" style={{ marginTop: -4 }}>
        Kopers lezen dit als lijstje op de pagina. Weet je iets niet? Sla het dan over.
      </p>
      {seg('zindelijk', 'Zindelijk', ZINDELIJK, 'Zindelijk')}
      {seg('alleen_thuis', 'Kan een dag alleen thuis zijn', KAN_MET, 'Kan alleen thuis zijn')}
      {seg('nieuwe_mensen', 'Bij nieuwe mensen', NIEUWE_MENSEN, 'Bij nieuwe mensen')}
      {seg('bang_dierenarts', 'Bang bij de dierenarts', KAN_MET, 'Bang bij de dierenarts')}

      {chips('thuis_nodig', `Wat ${naam} nodig heeft in het nieuwe thuis`, THUIS_NODIG, 'Wat het nieuwe thuis nodig heeft')}
      {chips('past_niet', `Wat niet bij ${naam} past`, PAST_NIET, 'Wat niet past')}

      <label className="veld" style={{ margin: 0 }}>
        <span>Medische bijzonderheden of dieet {opt}</span>
        <textarea
          value={medisch}
          maxLength={500}
          rows={2}
          placeholder="Bijv. “Nierdieet”, “Allergisch voor kip”, of “Geen”."
          onChange={(e) => setMedisch(e.target.value)}
          onBlur={() => {
            const m = medisch.trim();
            if (m !== (kitten.medisch ?? '')) onWijzig({ medisch: m || null }, 'Medisch opgeslagen');
          }}
        />
      </label>
      <div className="row stapel">
        {seg('medicijnen', 'Gebruikt medicijnen', JA_NEE, 'Gebruikt medicijnen')}
        {seg('speciaal_voer', 'Eet speciaal voer', JA_NEE, 'Eet speciaal voer')}
      </div>
    </div>
  );
}
