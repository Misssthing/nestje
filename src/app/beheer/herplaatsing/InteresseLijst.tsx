'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * "Wie heeft interesse" bij een herplaatsing. Geen wachtlijst met aanbieden en 72 uur reactietijd
 * (dat is voor nestjes), maar een eenvoudig lijstje: wie het interesseformulier invulde, met alles om
 * zelf contact op te nemen. Dezelfde gegevens krijgt de verkoper ook bij elke aanmelding per mail.
 * Leest uit dezelfde tabel en API als de wachtlijst van een nestje (/api/wachtlijst/beheer).
 */
type Rij = {
  id: string; naam: string; email: string | null; woonplaats: string; telefoon: string | null;
  motivatie: string | null; handmatig: boolean; aangemeld_op: string; status: string;
};

const datum = (iso: string) =>
  new Date(iso).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Amsterdam' });

/** Nummer voor een WhatsApp-link: 06… wordt 316…, +31… wordt 31…. */
const waNummer = (t: string) => {
  const d = t.replace(/[^\d+]/g, '');
  if (d.startsWith('+')) return d.slice(1);
  if (d.startsWith('00')) return d.slice(2);
  if (d.startsWith('0')) return `31${d.slice(1)}`;
  return d;
};

export default function InteresseLijst({ nestId, naam }: { nestId: string; naam: string }) {
  const [rijen, setRijen] = useState<Rij[]>([]);
  const [laden, setLaden] = useState(true);
  const [fout, setFout] = useState('');
  const [weg, setWeg] = useState<string | null>(null);
  const [bezig, setBezig] = useState<string | null>(null);

  const ophalen = useCallback(async () => {
    const res = await fetch(`/api/wachtlijst/beheer?nest=${nestId}`, { cache: 'no-store' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setFout(data.fout ?? 'Het lijstje laden lukte niet.');
    else setRijen(((data.rijen ?? []) as Rij[]).filter((r) => ['wachtend', 'aangeboden', 'geaccepteerd'].includes(r.status)));
    setLaden(false);
  }, [nestId]);

  useEffect(() => {
    ophalen();
  }, [ophalen]);

  // Via de link in de mail (#interesse): ernaartoe scrollen zodra het lijstje er staat.
  useEffect(() => {
    if (!laden && window.location.hash === '#interesse') {
      document.getElementById('interesse')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [laden]);

  async function verwijder(r: Rij) {
    setBezig(r.id);
    setFout('');
    const res = await fetch('/api/wachtlijst/beheer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actie: 'verwijderen', rijId: r.id }),
    });
    const data = await res.json().catch(() => ({}));
    setBezig(null);
    setWeg(null);
    if (!res.ok || data.fout) setFout(data.fout ?? 'Verwijderen lukte niet. Probeer het opnieuw.');
    else setRijen((lijst) => lijst.filter((x) => x.id !== r.id));
  }

  return (
    <section className="panel" id="interesse" aria-labelledby="interesse-kop" style={{ marginTop: 22 }}>
      <h2 id="interesse-kop" style={{ marginTop: 0 }}>Wie heeft interesse{rijen.length ? ` (${rijen.length})` : ''}</h2>
      <p className="hint" style={{ marginTop: 0 }}>
        Mensen die op de pagina van {naam} het interesseformulier invulden. Je krijgt bij elke aanmelding ook een mail. Neem zelf contact
        op; is {naam} verhuisd, zet de status dan op Verhuisd.
      </p>
      {fout && <p className="fout" role="alert">{fout}</p>}
      {laden ? (
        <p className="hint">Laden…</p>
      ) : rijen.length === 0 ? (
        <p className="hint" style={{ marginBottom: 0 }}>Nog niemand. Zodra iemand het formulier invult, zie je het hier.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
          {rijen.map((r) => (
            <li key={r.id} style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
              <p style={{ margin: 0 }}>
                <strong>{r.naam}</strong>, {r.woonplaats} <span className="hint">· {datum(r.aangemeld_op)}</span>
              </p>
              <p style={{ margin: '4px 0 0' }}>
                {r.email && <a href={`mailto:${r.email}`}>{r.email}</a>}
                {r.email && r.telefoon && ' · '}
                {r.telefoon && (
                  <>
                    <a href={`tel:${r.telefoon}`}>{r.telefoon}</a>{' '}
                    (<a href={`https://wa.me/${waNummer(r.telefoon)}`} target="_blank" rel="noopener">WhatsApp</a>)
                  </>
                )}
              </p>
              {r.motivatie && <p style={{ margin: '6px 0 0', whiteSpace: 'pre-line' }}>{r.motivatie}</p>}
              <p style={{ margin: '6px 0 0' }}>
                {weg === r.id ? (
                  <span className="hint">
                    {r.email ? `${r.naam} krijgt een korte mail dat het niet doorgaat. ` : ''}Zeker weten?{' '}
                    <button className="linkknop" disabled={bezig === r.id} onClick={() => verwijder(r)}>Ja, verwijderen</button>{' '}
                    <button className="linkknop" onClick={() => setWeg(null)}>Toch niet</button>
                  </span>
                ) : (
                  <button className="linkknop" onClick={() => setWeg(r.id)}>Verwijderen</button>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
