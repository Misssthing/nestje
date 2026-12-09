'use client';

import { useState } from 'react';
import { useActionState } from 'react';
import type { FormStaat } from './acties';
import { voorstelEmail } from '@/lib/email-typo';
import { NIEUWSBRIEF_VINKTEKST } from '@/lib/nieuwsbrief-tekst';
import { ALLE_RASSEN } from '@/lib/wachtlijst/rassen';

type Waarden = {
  naam?: string; email?: string; woonplaats?: string;
  voorkeur_geslacht?: string; voorkeur_vacht?: string | null;
  motivatie?: string | null; telefoon?: string | null; rassen?: string[];
  alleen_stamboom?: string;
};

type Props = {
  actie: (vorige: FormStaat, data: FormData) => Promise<FormStaat>;
  /** Verborgen velden, zoals de slug van het nestje of het token */
  verborgen?: Record<string, string>;
  knop: string;
  /** Toon de rassenkeuze (raslijst) */
  rassen?: string[];
  waarden?: Waarden;
  /** E-mailadres niet wijzigbaar (bij wijzigen van een bestaande aanmelding) */
  emailVast?: boolean;
  uitleg?: string;
  /** Toon het vinkje voor de nieuwsbrief (alleen bij een nieuwe aanmelding) */
  nieuwsbrief?: boolean;
  /** Toon een optioneel telefoonnummerveld (alleen bij de wachtlijst van één nestje, niet de raslijst) */
  telefoon?: boolean;
  /** Geen voorkeur kater/poes en vacht (herplaatsing: het is al bekend om welke kat(ten) het gaat) */
  zonderVoorkeur?: boolean;
};

export default function AanmeldFormulier({ actie, verborgen = {}, knop, rassen, waarden = {}, emailVast, uitleg, nieuwsbrief, telefoon, zonderVoorkeur }: Props) {
  const [staat, verstuur, bezig] = useActionState(actie, {});
  const foutRassen = staat.waarden?.rassen !== undefined
    ? staat.waarden.rassen.split(',').filter(Boolean)
    : undefined;
  const w = { ...waarden, ...(staat.waarden ?? {}), rassen: foutRassen ?? waarden.rassen };
  const [alleRassen, setAlleRassen] = useState((w.rassen ?? []).includes(ALLE_RASSEN));
  const [email, setEmail] = useState(w.email ?? '');
  const [emailSuggestie, setEmailSuggestie] = useState<string | null>(null);

  if (staat.klaar) {
    return (
      <div className="panel wl-klaar" role="status">
        <p style={{ margin: 0 }}>{staat.klaar}</p>
      </div>
    );
  }

  return (
    <form action={verstuur} className="wl-form" noValidate>
      {Object.entries(verborgen).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {/* Spamval: mensen zien dit veld niet */}
      <label className="wl-val" aria-hidden="true">
        Laat leeg <input name="website" tabIndex={-1} autoComplete="off" />
      </label>

      {rassen && (
        <fieldset className="veld wl-rassen">
          <legend>Ras(sen)</legend>
          <label className="wl-ras-alle">
            <input
              type="checkbox" name="rassen" value={ALLE_RASSEN}
              checked={alleRassen} onChange={(e) => setAlleRassen(e.target.checked)}
            />
            <span>{ALLE_RASSEN} (geen voorkeur, mail bij elk nieuw nestje)</span>
          </label>
          <div className="wl-rassen-lijst">
            {rassen.map((r) => (
              <label key={r} className="wl-ras-keuze">
                <input
                  type="checkbox" name="rassen" value={r}
                  defaultChecked={(w.rassen ?? []).includes(r)} disabled={alleRassen}
                />
                <span>{r}</span>
              </label>
            ))}
          </div>
          <p className="hint">Je kunt meerdere rassen aanvinken. Later terugkomen om er nog een toe te voegen mag ook.</p>
          <label className="wl-ras-alle">
            <input
              type="checkbox" name="alleen_stamboom" value="ja"
              defaultChecked={staat.waarden?.alleen_stamboom === undefined ? true : staat.waarden.alleen_stamboom === 'ja'}
            />
            <span>Alleen met stamboom <small className="opt">vink uit voor ook kittens zonder stamboom (het ras is dan een inschatting van de verkoper, niet bevestigd)</small></span>
          </label>
        </fieldset>
      )}

      <div className="row stapel">
        <label className="veld">
          <span>Je naam</span>
          <input id="wl-naam" name="naam" defaultValue={w.naam ?? ''} maxLength={80} autoComplete="name" required />
        </label>
        <label className="veld">
          <span>Woonplaats</span>
          <input id="wl-woonplaats" name="woonplaats" defaultValue={w.woonplaats ?? ''} maxLength={80} autoComplete="address-level2" required />
        </label>
      </div>

      <label className="veld">
        <span>E-mailadres</span>
        <input
          id="wl-email" name="email" type="email" inputMode="email" autoComplete="email"
          value={email} maxLength={200} required readOnly={emailVast}
          onChange={(e) => {
            setEmail(e.target.value);
            setEmailSuggestie(null);
          }}
          onBlur={() => setEmailSuggestie(voorstelEmail(email))}
        />
        {emailVast && <p className="hint">Ander e-mailadres? Meld je af en meld je opnieuw aan.</p>}
        {emailSuggestie && (
          <p className="hint">
            Bedoel je{' '}
            <button
              type="button"
              className="linkknop"
              onClick={() => {
                setEmail(emailSuggestie);
                setEmailSuggestie(null);
              }}
            >
              {emailSuggestie}
            </button>
            ?
          </p>
        )}
      </label>

      {telefoon && (
        <label className="veld">
          <span>Telefoonnummer <small className="opt">optioneel</small></span>
          <input
            id="wl-telefoon" name="telefoon" type="tel" inputMode="tel" autoComplete="tel"
            defaultValue={w.telefoon ?? ''} maxLength={30} placeholder="06 12345678"
          />
          <p className="hint">Zodat de verkoper je ook via WhatsApp kan bereiken, naast e-mail.</p>
        </label>
      )}

      {!zonderVoorkeur && (<>
      <fieldset className="veld wl-voorkeur">
        <legend>Voorkeur</legend>
        <div className="seg" role="radiogroup" aria-label="Voorkeur kater of poes">
          {[['geen', 'Geen voorkeur'], ['kater', 'Kater'], ['poes', 'Poes']].map(([v, l]) => (
            <label key={v} className="wl-keuze">
              <input type="radio" name="voorkeur_geslacht" value={v} defaultChecked={(w.voorkeur_geslacht ?? 'geen') === v} />
              <span>{l}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="veld">
        <span>Vacht of kleur (optioneel)</span>
        <input id="wl-vacht" name="voorkeur_vacht" defaultValue={w.voorkeur_vacht ?? ''} maxLength={80} placeholder="Bijv. rood, cyperse of maakt niet uit" />
      </label>
      </>)}

      <label className="veld">
        <span>Iets over jezelf <small className="opt">optioneel</small></span>
        <textarea
          id="wl-motivatie" name="motivatie" rows={4} maxLength={1000} defaultValue={w.motivatie ?? ''}
          placeholder="Bijvoorbeeld: hoe je woont, hoeveel tijd er thuis is, en of de kat naar buiten mag."
        />
      </label>

      {nieuwsbrief && (
        <label className="vink wl-nieuwsbrief">
          {/* Staat bewust standaard uit: toestemming moet de koper zelf geven */}
          <input type="checkbox" name="nieuwsbrief" value="ja" defaultChecked={staat.waarden?.nieuwsbrief === 'ja'} />
          <span>{NIEUWSBRIEF_VINKTEKST}</span>
        </label>
      )}

      {uitleg && <p className="hint">{uitleg}</p>}
      {staat.fout && <p className="fout" role="alert">{staat.fout}</p>}

      <button className="btn primary" type="submit" disabled={bezig}>
        {bezig ? 'Bezig…' : knop}
      </button>
    </form>
  );
}
