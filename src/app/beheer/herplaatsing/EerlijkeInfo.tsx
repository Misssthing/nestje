'use client';

import { useEffect, useState } from 'react';
import { BINNEN_BUITEN, KAN_MET, KAN_MET_VELDEN } from '@/lib/herplaatsing';
import type { Kitten } from '@/lib/types';

type Props = {
  kitten: Kitten;
  onWijzig: (patch: Partial<Kitten>, melding?: string) => void;
  /** Nieuwe herplaatsing: de vragen en het gedrag zijn nodig voor het overzicht (rode ster). */
  verplicht: boolean;
};

/**
 * Herplaatsing: eerlijke informatie per kat (binnen/buiten, andere dieren en kinderen, gedrag en
 * achtergrond, medisch). Elk antwoord wordt direct opgeslagen, net als de rest van de kaart.
 * De toon is bewust niet-oordelend: eerlijkheid helpt de juiste plek te vinden.
 */
export default function EerlijkeInfo({ kitten, onWijzig, verplicht }: Props) {
  const [gedrag, setGedrag] = useState(kitten.gedrag ?? '');
  const [medisch, setMedisch] = useState(kitten.medisch ?? '');
  useEffect(() => setGedrag(kitten.gedrag ?? ''), [kitten.gedrag]);
  useEffect(() => setMedisch(kitten.medisch ?? ''), [kitten.medisch]);
  const ster = verplicht ? <span className="verplicht" aria-hidden="true">*</span> : null;

  return (
    <div className="eerlijk">
      <h3 className="gv-sub" style={{ marginTop: 4 }}>Wat past bij {kitten.naam}?</h3>
      <p className="hint" style={{ marginTop: -4 }}>
        Er is geen goed of fout antwoord. Hoe eerlijker je bent, hoe beter de nieuwe plek past, en hoe kleiner de kans dat{' '}
        {kitten.naam} terug moet.
      </p>

      <div className="veld" style={{ margin: 0 }}>
        <span>Binnen of buiten</span>
        <div className="seg" role="group" aria-label="Binnen of buiten">
          {BINNEN_BUITEN.map(([w, kort]) => (
            <button key={w} aria-pressed={kitten.binnen_buiten === w} onClick={() => kitten.binnen_buiten !== w && onWijzig({ binnen_buiten: w }, 'Opgeslagen')}>
              {kort}
            </button>
          ))}
        </div>
      </div>

      {KAN_MET_VELDEN.map(([veld, wie]) => (
        <div key={veld} className="veld" style={{ margin: 0 }}>
          <span>Kan met {wie} {ster}</span>
          <div className="seg" role="group" aria-label={`Kan met ${wie}`}>
            {KAN_MET.map(([w, label]) => (
              <button key={w} aria-pressed={kitten[veld] === w} onClick={() => kitten[veld] !== w && onWijzig({ [veld]: w }, 'Opgeslagen')}>
                {label}
              </button>
            ))}
          </div>
        </div>
      ))}

      <label className="veld" style={{ margin: 0 }}>
        <span>Gedrag en achtergrond {ster}</span>
        <textarea
          value={gedrag}
          maxLength={1000}
          rows={4}
          placeholder="Bijv. “Een paar weken nodig om te wennen, daarna heel aanhankelijk. Schrikt van drukke kinderen en plast soms naast de bak bij stress. Kwam als zwerfkat bij ons.”"
          onChange={(e) => setGedrag(e.target.value)}
          onBlur={() => {
            const g = gedrag.trim();
            if (g !== (kitten.gedrag ?? '')) onWijzig({ gedrag: g || null }, 'Gedrag opgeslagen');
          }}
        />
        <p className="hint">Ook de minder makkelijke kanten. Iemand die het vooraf weet, kan er rekening mee houden.</p>
      </label>

      <label className="veld" style={{ margin: 0 }}>
        <span>Medische bijzonderheden of dieet <small className="opt">optioneel</small></span>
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
    </div>
  );
}
