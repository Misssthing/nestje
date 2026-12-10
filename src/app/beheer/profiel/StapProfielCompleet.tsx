'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Profiel } from '@/lib/types';
import ProfielPaneel from '../ProfielPaneel';

/**
 * Stap 4 van het aanmaakproces: "Over jou compleet maken" (foto, bio, fokkerinfo, social links).
 * Na opslaan met de profielpagina aan gaat iemand direct door naar stap 5, de promotiepagina. Daar
 * staat ook de stand van de controle ("In controle" / "staat in het overzicht").
 */
export default function StapProfielCompleet({
  profiel,
  nestId,
  catteryProfiel = false,
}: {
  profiel: Profiel | null;
  /** Het (enige) nestje van dit account, als dat er al is. */
  nestId: string | null;
  /** Niet meer gebruikt (de promotiepagina toont zelf de stand van de controle); blijft voor compatibiliteit. */
  goedgekeurd?: boolean;
  /** Heeft deze verkoper een catteryprofiel? Dan vraagt "Over jou" de rassen niet nog eens. */
  catteryProfiel?: boolean;
}) {
  const router = useRouter();
  const [huidig, setHuidig] = useState(profiel);

  return (
    <>
      <ProfielPaneel
        profiel={huidig}
        // Dit is de stap zelf: het paneel staat dus altijd uitgeklapt, ook als er nog geen profiel is.
        eersteKeer
        catteryProfiel={catteryProfiel}
        onOpgeslagen={(p) => {
          setHuidig(p);
          if (p.over_jou_ingevuld && nestId) router.push(`/beheer/${nestId}/promoten`);
        }}
      />
      {huidig?.over_jou_ingevuld && nestId && (
        <div className="actions" style={{ marginTop: 22 }}>
          <Link className="btn groen" href={`/beheer/${nestId}/promoten`}>
            Volgende: je pagina promoten →
          </Link>
        </div>
      )}
    </>
  );
}
