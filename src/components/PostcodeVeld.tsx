'use client';

import { useEffect, useRef, useState } from 'react';
import { metTimeout, PROVINCIES } from '@/lib/nest';
import { haalAdresOp } from '@/app/beheer/postcode-actions';
import type { AdresFout, AdresResultaat } from '@/lib/postcode';

export type AdresWaarde = {
  postcode: string;
  huisnummer: string;
  woonplaats: string;
  provincie: string;
  lat: number | null;
  lng: number | null;
};

const sleutel = (w: AdresWaarde) => `${w.postcode}|${w.huisnummer}`.replace(/\s+/g, '').toUpperCase();

/** Zoekt het adres op; geeft altijd een antwoord, ook als de verbinding wegvalt of te traag is. */
async function zoek(w: AdresWaarde): Promise<AdresResultaat | AdresFout> {
  try {
    return await metTimeout(haalAdresOp(w.postcode, w.huisnummer), 8000);
  } catch {
    return { fout: 'Adres opzoeken lukte niet. Vul je woonplaats en provincie hieronder zelf in.' };
  }
}

/**
 * Voor vlak vóór het opslaan: wie na het huisnummer meteen op de knop klikt, is het opzoeken te snel af.
 * Dan zoeken we hier alsnog, anders komt het nestje zonder woonplaats en provincie in de database.
 * Lukt dat niet, dan gaat het opslaan gewoon door met wat er staat.
 */
export async function metWoonplaats(w: AdresWaarde): Promise<AdresWaarde> {
  if (w.woonplaats.trim() || !w.postcode.trim() || !w.huisnummer.trim()) return w;
  const res = await zoek(w);
  return 'fout' in res ? w : { ...w, ...res };
}

/**
 * Postcode + huisnummer, met een knop "Adres ophalen" die via PDOK (gratis, officieel, geen account
 * nodig) automatisch de woonplaats, provincie en coördinaten invult. Alleen de woonplaats komt ooit
 * openbaar op de pagina te staan; postcode, huisnummer en coördinaten zijn alleen voor Nestje zelf
 * (zoeken op afstand, binnenkort). Klopt het gevonden adres niet, dan kan het handmatig aangepast.
 */
export default function PostcodeVeld({ waarde, onChange }: { waarde: AdresWaarde; onChange: (w: AdresWaarde) => void }) {
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState('');
  const [uitleg, setUitleg] = useState('');
  const [handmatig, setHandmatig] = useState(false);
  const laatste = useRef(waarde);
  useEffect(() => {
    laatste.current = waarde;
  });

  async function ophalen() {
    setFout('');
    setUitleg('');
    // Nog maar één van de twee ingevuld: de verkoper is gewoon bezig, dus geen foutmelding.
    if (!waarde.postcode.trim() || !waarde.huisnummer.trim()) return;
    // Er staat al een woonplaats bij dit adres (gevonden of zelf ingevuld): niet overschrijven.
    if (waarde.woonplaats.trim()) return;
    setBezig(true);
    const res = await zoek(waarde);
    // Intussen iets anders ingetypt? Dan hoort dit antwoord bij een oud adres.
    if (sleutel(laatste.current) !== sleutel(waarde)) {
      setBezig(false);
      return;
    }
    setBezig(false);
    if ('fout' in res) {
      if (res.buitenland) setUitleg(res.fout);
      else setFout(res.fout);
      setHandmatig(true);
      return;
    }
    setFout('');
    // Geen (bekende) provincie gevonden: dan de velden tonen, zodat de verkoper die zelf kiest.
    setHandmatig(!res.provincie);
    onChange({ ...laatste.current, woonplaats: res.woonplaats, provincie: res.provincie, lat: res.lat, lng: res.lng });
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
      {uitleg && <p className="hint" role="status" style={{ fontWeight: 600 }}>{uitleg}</p>}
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
            <span>Provincie of land</span>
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
