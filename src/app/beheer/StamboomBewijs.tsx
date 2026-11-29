'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useState } from 'react';
import { useToast } from '@/components/Toast';
import { MAX_PDF, verkleinFoto } from '@/lib/testen';
import { BEWIJS_BUCKET } from '@/lib/stamboombewijs';

type Props = {
  nestId: string;
  /** Pad van het geüploade bestand, leeg als er niets (meer) klaarstaat. */
  pad: string;
  /** Reden van afkeuring door Nestje, leeg als er niets af te keuren viel. */
  reden: string;
  onChange: (pad: string) => void;
  supabase: SupabaseClient;
};

/**
 * Optioneel bewijs van inschrijving bij de rasvereniging: alleen gevraagd als Nestje bij een
 * cattery twijfelt. Werkt net als het bewijs bij testuitslagen: uploaden, dan bekijkt Nestje het
 * en verdwijnt het bestand weer. Keur je het goed, dan telt de cattery als gecontroleerd.
 */
export default function StamboomBewijs({ nestId, pad, reden, onChange, supabase }: Props) {
  const toast = useToast();
  const [bezig, setBezig] = useState(false);

  async function upload(bestand: File | undefined) {
    if (!bestand) return;
    const isPdf = bestand.type === 'application/pdf';
    if (!isPdf && !bestand.type.startsWith('image/')) return toast('Alleen een foto of pdf.');
    if (isPdf && bestand.size > MAX_PDF) return toast('Dit bestand is te groot. Maximaal 5 MB.');

    setBezig(true);
    try {
      const blob = isPdf ? bestand : await verkleinFoto(bestand);
      const nieuwPad = `${nestId}/${crypto.randomUUID()}.${isPdf ? 'pdf' : 'jpg'}`;
      const { error } = await supabase.storage
        .from(BEWIJS_BUCKET)
        .upload(nieuwPad, blob, { contentType: isPdf ? 'application/pdf' : 'image/jpeg', upsert: false });
      if (error) throw error;
      onChange(nieuwPad);
      toast('Bewijs geüpload. We laten het je weten zodra het is bekeken.');
      fetch('/api/controle/bewijs', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nestId }),
      }).catch(() => {});
    } catch {
      toast('Uploaden lukte niet. Probeer het opnieuw.');
    } finally {
      setBezig(false);
    }
  }

  return (
    <div className="veld">
      <span>Bewijs van inschrijving <small className="opt">optioneel</small></span>
      <label className={`btn ghost klein uploadknop${bezig ? ' bezig' : ''}`} style={{ position: 'relative', display: 'inline-block' }}>
        {bezig ? 'Bezig…' : pad ? 'Ander bewijs uploaden' : 'Bewijs uploaden'}
        <input
          type="file"
          accept="image/*,application/pdf"
          disabled={bezig}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
          onChange={(e) => {
            void upload(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>
      {pad && <p className="teststand wacht">Wacht op controle door Nestje</p>}
      {!pad && reden && <p className="teststand afgekeurd">Niet voldoende: {reden} Upload hierboven een nieuw bewijs.</p>}
      {!pad && !reden && (
        <p className="hint">
          Wil je het label “Cattery gecontroleerd” op je nestje (en een plek bovenaan bij Catteries)? Upload dan hier
          het liefst een bewijs dat je dit jaar nog lid bent van de rasvereniging (bijvoorbeeld een contributiebewijs
          of ledenpas) — dat zegt meer dan alleen een catterynaam-certificaat, want die naam blijft vaak geregistreerd
          staan ook als het lidmaatschap al is gestopt. Mag ook een foto of pdf van de stamboom van de moeder zijn. Je
          hoeft hier niet op te wachten tot wij erom vragen — uploaden mag altijd.
        </p>
      )}
    </div>
  );
}
