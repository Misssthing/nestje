'use client';

import { useActionState, useState } from 'react';
import { voorstelEmail } from '@/lib/email-typo';
import { stuurCatteryBericht, type BerichtStaat } from './acties';

export default function BerichtFormulier({ slug, titel, rassen }: { slug: string; titel: string; rassen: string[] }) {
  const [staat, verstuur, bezig] = useActionState<BerichtStaat, FormData>(stuurCatteryBericht, {});
  const w = staat.waarden ?? {};
  const [email, setEmail] = useState(w.email ?? '');
  const [suggestie, setSuggestie] = useState<string | null>(null);

  if (staat.klaar) {
    return (
      <div className="panel wl-klaar" role="status">
        <p style={{ margin: 0 }}>{staat.klaar}</p>
        <p style={{ margin: '12px 0 0' }}>
          <a href={`/van/${slug}`}>← Terug naar {titel}</a>
        </p>
      </div>
    );
  }

  return (
    <form action={verstuur} className="panel wl-form" noValidate>
      <input type="hidden" name="slug" value={slug} />
      {/* Spamval: mensen zien dit veld niet */}
      <label className="wl-val" aria-hidden="true">
        Laat leeg <input name="website" tabIndex={-1} autoComplete="off" />
      </label>

      <div className="row stapel">
        <label className="veld">
          <span>Je naam</span>
          <input name="naam" defaultValue={w.naam ?? ''} maxLength={80} autoComplete="name" required />
        </label>
        <label className="veld">
          <span>Je e-mailadres</span>
          <input
            name="email" type="email" inputMode="email" autoComplete="email" maxLength={200} required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setSuggestie(null);
            }}
            onBlur={() => setSuggestie(voorstelEmail(email))}
          />
          {suggestie && (
            <p className="hint">
              Bedoel je{' '}
              <button type="button" className="linkknop" onClick={() => { setEmail(suggestie); setSuggestie(null); }}>
                {suggestie}
              </button>
              ?
            </p>
          )}
        </label>
      </div>

      {rassen.length > 1 && (
        <label className="veld">
          <span>Over welk ras gaat je vraag? <small className="opt">optioneel</small></span>
          <select name="ras" defaultValue={w.ras ?? ''}>
            <option value="">Maakt niet uit</option>
            {rassen.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
      )}
      {rassen.length === 1 && <input type="hidden" name="ras" value={rassen[0]} />}

      <label className="veld">
        <span>Je bericht</span>
        <textarea
          name="bericht" rows={6} maxLength={2000} required defaultValue={w.bericht ?? ''}
          placeholder="Bijvoorbeeld: wanneer verwacht je een volgend nestje, en hoe kom ik op de wachtlijst?"
        />
      </label>

      {staat.fout && <p className="fout" role="alert">{staat.fout}</p>}
      <button className="btn primary" disabled={bezig}>{bezig ? 'Bezig met versturen…' : 'Verstuur bericht'}</button>
      <p className="hint" style={{ marginTop: 10 }}>
        Nestje stuurt je bericht door naar de cattery. Het antwoord komt rechtstreeks in je eigen mailbox. We bewaren je
        bericht niet.
      </p>
    </form>
  );
}
