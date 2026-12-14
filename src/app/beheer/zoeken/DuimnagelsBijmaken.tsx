'use client';

import { useState } from 'react';
import { CONFIG, fotoUrl } from '@/lib/config';
import { verkleinFoto } from '@/lib/foto';
import { ontbrekendeDuimnagels, slaDuimnagelOp } from './duimnagels';

/**
 * Maakt eenmalig de kleine "-klein"-versies (duimnagels) aan voor foto's die zijn geüpload voordat
 * Nestje die automatisch maakte. Het verkleinen gebeurt hier in de browser, het opslaan op de server.
 * Veilig om vaker te draaien: foto's die al een duimnagel hebben worden overgeslagen.
 */
export default function DuimnagelsBijmaken() {
  const [status, setStatus] = useState<'rust' | 'zoeken' | 'bezig' | 'klaar'>('rust');
  const [totaal, setTotaal] = useState(0);
  const [gedaan, setGedaan] = useState(0);
  const [mislukt, setMislukt] = useState(0);
  const [fout, setFout] = useState('');

  async function start() {
    setFout('');
    setGedaan(0);
    setMislukt(0);
    setStatus('zoeken');
    const { paden, fout: f } = await ontbrekendeDuimnagels();
    if (!paden) {
      setFout(f ?? 'Er ging iets mis.');
      setStatus('rust');
      return;
    }
    setTotaal(paden.length);
    setStatus('bezig');

    for (const pad of paden) {
      try {
        const r = await fetch(fotoUrl(pad));
        if (!r.ok) throw new Error();
        const blob = await r.blob();
        const klein = await verkleinFoto(new File([blob], 'foto.jpg', { type: blob.type || 'image/jpeg' }), CONFIG.maxFotoKleinPx);
        const data = new FormData();
        data.set('pad', pad);
        data.set('bestand', klein, 'klein.jpg');
        const { ok } = await slaDuimnagelOp(data);
        if (!ok) throw new Error();
      } catch {
        setMislukt((m) => m + 1);
      }
      setGedaan((g) => g + 1);
    }
    setStatus('klaar');
  }

  return (
    <section className="vak" style={{ marginTop: 32 }}>
      <h2>Duimnagels bijmaken</h2>
      <p className="hint">
        Oudere foto’s hebben nog geen kleine versie. Daardoor laden kaartjes trager en staan er warnings in de
        Supabase-logs. Deze knop maakt de ontbrekende kleine versies in één keer aan. Laat dit tabblad open tot het
        klaar is. Je kunt de knop gerust vaker gebruiken.
      </p>
      {status === 'rust' && (
        <button type="button" className="btn primary" onClick={start}>
          Duimnagels bijmaken
        </button>
      )}
      {status === 'zoeken' && <p className="hint">Foto’s zoeken…</p>}
      {status === 'bezig' && (
        <p className="hint">
          Bezig: {gedaan} van {totaal}
          {mislukt ? ` (${mislukt} mislukt)` : ''}
        </p>
      )}
      {status === 'klaar' && (
        <p className="hint" style={{ color: 'var(--free)' }}>
          {totaal === 0
            ? 'Alle foto’s hebben al een duimnagel.'
            : `Klaar: ${totaal - mislukt} duimnagels gemaakt${mislukt ? `, ${mislukt} mislukt (klik nog eens om die opnieuw te proberen)` : ''}.`}
        </p>
      )}
      {status === 'klaar' && mislukt > 0 && (
        <button type="button" className="btn ghost" onClick={start}>
          Opnieuw proberen
        </button>
      )}
      {fout && <p className="hint" style={{ color: 'var(--danger)' }}>{fout}</p>}
    </section>
  );
}
