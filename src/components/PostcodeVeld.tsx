'use client';

import { useState } from 'react';
import { PROVINCIES } from '@/lib/nest';
import { haalAdresOp } from '@/app/beheer/postcode-actions';

export type AdresWaarde = {
  postcode: string;
  huisnummer: string;
  woonplaats: string;
  provincie: string;
  lat: number | null;
  lng: number | null;
};

/**
 * Postcode + huisnummer, met een knop "Adres ophalen" die via PDOK (gratis, officieel, geen account
 * nodig) automatisch de woonplaats, provincie en coördinaten invult. Alleen de woonplaats komt ooit
 * openbaar op de pagina te staan; postcode, huisnummer en coördinaten zijn alleen voor Nestje zelf
 * (zoeken op afstand, binnenkort). Klopt het gevonden adres niet, dan kan het handmatig aangepast.
 */
export default function PostcodeVeld({ waarde, onChange }: { waarde: AdresWaarde; onChange: (w: AdresWaarde) => void }) {
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState('');
  const [handmatig, setHandmatig] = useState(false);

  async function ophalen() {
    setFout('');
    if (!waarde.postcode.trim() || !waarde.huisnummer.trim()) {
      setFout('Vul eerst postcode en huisnummer in.');
      return;
    }
    setBezig(true);
    const res = await haalAdresOp(waarde.postcode, waarde.huisnummer);
    setBezig(false);
    if ('fout' in res) {
      setFout(res.fout);
      setHandmatig(true);
      return;
    }
    setFout('');
    onChange({ ...waarde, woonplaats: res.woonplaats, provincie: res.provincie, lat: res.lat, lng: res.lng });
  }

  return (
    <div className="postcodeveld">
      <div className="row stapel">
        <label className="veld" style={{ maxWidth: 160 }}>
          <span>Postcode <span className="verplicht" aria-hidden="true">*</span></span>
          <input
            value={waarde.postcode}
            onChange={(e) => onChange({ ...waarde, postcode: e.target.value, woonplaats: '', provincie: '' })}
            onBlur={ophalen}
            placeholder="1012 JS"
            maxLength={7}
            required
          />
        </label>
        <label className="veld" style={{ maxWidth: 120 }}>
          <span>Huisnummer <span className="verplicht" aria-hidden="true">*</span></span>
          <input
            value={waarde.huisnummer}
            onChange={(e) => onChange({ ...waarde, huisnummer: e.target.value, woonplaats: '', provincie: '' })}
            onBlur={ophalen}
            inputMode="numeric"
            placeholder="10"
            maxLength={8}
            required
          />
        </label>
      </div>
      <p className="hint" style={{ marginTop: -4 }}>
        Alleen je woonplaats komt op je pagina te staan, nooit je straat of huisnummer. Zo kunnen kopers straks ook op
        afstand zoeken.
      </p>
      {bezig && <p className="hint">Adres opzoeken…</p>}
      {fout && <p className="fout">{fout}</p>}
      {waarde.woonplaats && !handmatig && (
        <p className="hint" style={{ fontWeight: 600 }}>
          Gevonden: {waarde.woonplaats}
          {waarde.provincie ? `, ${waarde.provincie}` : ''}.{' '}
          <button type="button" className="linkknop" onClick={() => setHandmatig(true)}>Klopt dit niet?</button>
        </p>
      )}
      {handmatig && (
        <div className="row stapel">
          <label className="veld">
            <span>Woonplaats</span>
            <input value={waarde.woonplaats} onChange={(e) => onChange({ ...waarde, woonplaats: e.target.value })} maxLength={80} />
          </label>
          <label className="veld">
            <span>Provincie</span>
            <select value={waarde.provincie} onChange={(e) => onChange({ ...waarde, provincie: e.target.value })}>
              <option value="">Kies…</option>
              {PROVINCIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
        </div>
      )}
    </div>
  );
}
