'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Profiel } from '@/lib/types';
import ProfielPaneel from '../ProfielPaneel';

/**
 * Stap 4 van het aanmaakproces: "Over jou compleet maken" (foto, bio, fokkerinfo, social links).
 * Daarna, als je profielpagina aan staat, kun je verder — naar je nestje (als dat nog in controle is)
 * of naar de promotiepagina (als het al is goedgekeurd).
 */
export default function StapProfielCompleet({
  profiel,
  nestId,
  goedgekeurd,
}: {
  profiel: Profiel | null;
  /** Het (enige) nestje van dit account, als dat er al is. */
  nestId: string | null;
  goedgekeurd: boolean;
}) {
  const [huidig, setHuidig] = useState(profiel);

  return (
    <>
      <ProfielPaneel profiel={huidig} onOpgeslagen={setHuidig} />
      {huidig?.zichtbaar && nestId && (
        <div className="actions" style={{ marginTop: 22 }}>
          <Link className="btn groen" href={goedgekeurd ? `/beheer/${nestId}/promoten` : `/beheer/${nestId}`}>
            {goedgekeurd ? 'Volgende: je pagina promoten →' : 'Terug naar je nestje →'}
          </Link>
        </div>
      )}
    </>
  );
}
