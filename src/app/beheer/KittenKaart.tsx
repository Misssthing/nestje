'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { isStandaardNaam, kittenWeergaveNaam } from '@/lib/kittennaam';
import { useEffect, useState } from 'react';
import FotoBeheer from '@/components/FotoBeheer';
import EerlijkeInfo from './herplaatsing/EerlijkeInfo';
import { CONFIG } from '@/lib/config';
import { prijsVerplicht, STATUS_LABEL, STATUSSEN } from '@/lib/nest';
import type { Foto, Kitten, KittenMetFotos, SamenSoort } from '@/lib/types';

import { MAX_VACHTKLEUREN, VACHTKLEUREN, vachtKnoppen, vachtZin } from '@/lib/vachtkleur';

type Props = {
  kitten: KittenMetFotos;
  nestId: string;
  nestSlug: string;
  supabase: SupabaseClient;
  eerste: boolean;
  laatste: boolean;
  onWijzig: (patch: Partial<Kitten>, melding?: string) => void;
  onFotos: (fn: (f: Foto[]) => Foto[]) => void;
  onVerwijder: () => void;
  onVerplaats: (richting: -1 | 1) => void;
  /** Gechipt en 1e enting aangevinkt bij Gezondheid en vertrouwen (aanbevolen, niet verplicht): anders een vriendelijke vraag bij Verhuisd */
  magVerhuizen: boolean;
  /** Alleen in een gewoon nestje (niet al een herplaatsing zelf): maak van dit al verhuisde kitten
   *  een nieuwe, losse herplaatsing-pagina. Weggelaten → de knop verschijnt niet. */
  onHerplaatsen?: () => void;
  herplaatsenBezig?: boolean;
  /** Blok "Nestupdate voor je story" tonen. Tijdens de onboarding van het allereerste nestje staat het
   *  pas op de promotiepagina (stap 5), daarom dan false. */
  toonStory?: boolean;
  /** Verwacht nestje (geboortedatum ligt nog in de toekomst): naam, geslacht, vacht en prijs zijn dan
   *  nog niet bekend en dus (nog) niet verplicht — geen rode sterretjes en geen "Kitten 1"-uitleg. */
  verwacht?: boolean;
  /** Bij een herplaatsing staat de prijs bij Gegevens (één prijs, ook voor twee kittens samen), en is
   *  het geslacht niet verplicht. */
  herplaatsing?: boolean;
  /** Herplaatsing van een volwassen kat (zie isKatHerplaatsing): "kat" in plaats van "kitten" in de teksten. */
  kat?: boolean;
  /** Herplaatsing met meerdere kittens: eigen geboortedatum per kitten (die van het kitten zelf, of
   *  anders die van de herplaatsing). Weggelaten → geen datumveld in de kaart. */
  geboortedatum?: string;
  /** Geeft false terug als de datum niet klopt (melding gaat via de toast); dan zet de kaart hem terug. */
  onGeboortedatum?: (iso: string) => Promise<boolean>;
  /** Nestje van een ras met korthaar- en langhaarvariant (zie rasPaarVoor): kies per kitten welke.
   *  Weggelaten → geen keuze in de kaart. */
  rasKeuze?: { paar: readonly [string, string]; standaard: string } | null;
  /** "Verhuist samen met": koppel dit kitten aan andere kittens uit hetzelfde nestje (gewoon nestje of
   *  vondelingen, vanaf 2 kittens). Weggelaten → geen keuze in de kaart. */
  /** Herplaatsing: eerlijke informatie per kat (binnen/buiten, andere dieren, kinderen, gedrag, medisch).
   *  verplicht = nodig voor het overzicht (nieuwe herplaatsingen). Weggelaten → geen blok. */
  eerlijk?: { verplicht: boolean };
  samen?: {
    anderen: { id: string; naam: string }[];
    gekoppeld: string[];
    soort: SamenSoort | null;
    onKoppel: (andereId: string, aan: boolean) => void;
    onSoort: (soort: SamenSoort) => void;
  };
};

export default function KittenKaart({
  kitten, nestId, nestSlug, supabase, eerste, laatste, onWijzig, onFotos, onVerwijder, onVerplaats, magVerhuizen,
  onHerplaatsen, herplaatsenBezig, toonStory = true, verwacht = false, herplaatsing = false, kat = false,
  geboortedatum, onGeboortedatum, rasKeuze, samen, eerlijk,
}: Props) {
  const [geboren, setGeboren] = useState(geboortedatum ?? '');
  useEffect(() => setGeboren(geboortedatum ?? ''), [geboortedatum]);
  const [naam, setNaam] = useState(kitten.naam);
  // Vacht: aanklikken in plaats van typen (zie lib/vachtkleur). "Meer kleuren" staat open als er al zo'n kleur gekozen is.
  const vachtStart = vachtKnoppen(kitten.vacht);
  const [meerKleuren, setMeerKleuren] = useState(() =>
    vachtStart.ids.some((id) => VACHTKLEUREN.find((k) => k.id === id)?.meer),
  );
  const [vachtMelding, setVachtMelding] = useState('');
  const [prijs, setPrijs] = useState(kitten.prijs != null ? String(kitten.prijs) : '');
  const [omschrijving, setOmschrijving] = useState(kitten.omschrijving ?? '');
  const [notitie, setNotitie] = useState(kitten.notitie ?? '');
  const toonNotitie = kitten.status !== 'vrij' || Boolean(kitten.notitie);
  useEffect(() => setNaam(kitten.naam), [kitten.naam]);

  function bewaarNaam() {
    const n = naam.trim();
    if (!n) return setNaam(kitten.naam);
    if (n !== kitten.naam) onWijzig({ naam: n }, 'Naam opgeslagen');
  }

  function wisselKleur(id: string) {
    // Een oude, vrij getypte vacht die we niet helemaal herkennen, telt bij de eerste klik niet mee:
    // dan begin je opnieuw met alleen de aangeklikte kleur.
    const huidig = vachtStart.herkend ? vachtStart.ids : [];
    const aan = huidig.includes(id);
    if (!aan && huidig.length >= MAX_VACHTKLEUREN) {
      setVachtMelding(`Kies er maximaal ${MAX_VACHTKLEUREN}. Klik eerst een andere kleur uit.`);
      return;
    }
    setVachtMelding('');
    const nieuw = aan ? huidig.filter((x) => x !== id) : [...huidig, id];
    onWijzig({ vacht: vachtZin(nieuw) || null }, 'Kleur opgeslagen');
  }

  function bewaarPrijs() {
    const p = prijs.trim() ? Number(prijs.trim().replace(',', '.')) : null;
    if (prijs.trim() && (Number.isNaN(p) || (p as number) < 0)) {
      setPrijs(kitten.prijs != null ? String(kitten.prijs) : '');
      return;
    }
    if (p !== kitten.prijs) onWijzig({ prijs: p }, 'Prijs opgeslagen');
  }

  function bewaarOmschrijving() {
    const o = omschrijving.trim();
    if (o !== (kitten.omschrijving ?? '')) onWijzig({ omschrijving: o || null }, 'Omschrijving opgeslagen');
  }

  function bewaarNotitie() {
    const n = notitie.trim();
    if (n !== (kitten.notitie ?? '')) onWijzig({ notitie: n || null }, 'Notitie opgeslagen');
  }

  return (
    <article className="bkit">
      <label className="bkit-naamlabel" htmlFor={`naam-${kitten.id}`}>
        Naam <small className="opt">optioneel</small>
      </label>
      <div className="bkit-kop">
        <div className="bkit-naamveld">
          <input
            id={`naam-${kitten.id}`}
            value={naam}
            maxLength={40}
            required
            onChange={(e) => setNaam(e.target.value)}
            onBlur={bewaarNaam}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          />
          <span className="bkit-potlood" aria-hidden="true">✎</span>
        </div>
        <button className="icoonknop" onClick={() => onVerplaats(-1)} disabled={eerste} aria-label={`${kitten.naam} omhoog`}>↑</button>
        <button className="icoonknop" onClick={() => onVerplaats(1)} disabled={laatste} aria-label={`${kitten.naam} omlaag`}>↓</button>
      </div>
      {!verwacht && isStandaardNaam(naam) && (
        <p className="hint" style={{ marginTop: -8 }}>
          {kittenWeergaveNaam({ naam, geslacht: kitten.geslacht, vacht: kitten.vacht }) !== naam
            ? <>Geen eigen naam? Dan staat {kat ? 'deze kat' : 'dit kitten'} op je pagina als “{kittenWeergaveNaam({ naam, geslacht: kitten.geslacht, vacht: kitten.vacht })}”.</>
            : <>Een eigen naam hoeft niet. Kies hieronder een vachtkleur, dan staat {kat ? 'deze kat' : 'dit kitten'} op je pagina als bijv. “Zwarte kater”.</>}
        </p>
      )}

      <div className="seg status" role="group" aria-label={`Status van ${kitten.naam}`}>
        {STATUSSEN.map((s) => (
          <button
            key={s}
            data-s={s}
            aria-pressed={kitten.status === s}
            onClick={() => {
              if (kitten.status === s) return;
              // Geen harde blokkade meer: in de praktijk is chip/1e enting op het moment van verhuizen
              // vaak nog niet rond (bijv. pas bij de dierenarts op de ophaaldag). Wel een duidelijke
              // waarschuwing, met de nadruk op dat de verkoper dit met de koper moet afspreken/bespreken.
              if (
                s === 'verhuisd' &&
                !magVerhuizen &&
                !confirm(
                  `Bij “Gezondheid en vertrouwen” staan gechipt en 1e enting nog niet aangevinkt.\n\nIs dat wel geregeld? Vink het dan aan, dan zien kopers het ook. Nog niet geregeld? Spreek dan met de koper af wie het regelt, en wanneer (bijvoorbeeld bij de dierenarts na de ophaaldag).\n\n${kitten.naam} op Verhuisd zetten?`,
                )
              ) {
                return;
              }
              onWijzig({ status: s }, `${kitten.naam}: ${STATUS_LABEL[s].toLowerCase()}`);
            }}
          >
            {STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      {toonNotitie && (
        <label className="veld notitie" style={{ margin: 0 }}>
          <span>Notitie, alleen jij ziet dit</span>
          <textarea
            value={notitie}
            maxLength={500}
            rows={2}
            placeholder="Bijv. gereserveerd voor Sanne, aanbetaling ontvangen, ophalen 12 december"
            onChange={(e) => setNotitie(e.target.value)}
            onBlur={bewaarNotitie}
          />
        </label>
      )}

      <div className="veld kittenfotos" style={{ margin: 0 }}>
        <span>Foto&apos;s van {kitten.naam}</span>
        {!verwacht && kitten.kitten_photos.length === 0 && (
          <p className="hint" style={{ margin: '-2px 0 8px' }}>
            Kopers kijken als eerste naar de foto&apos;s. Voeg er een paar toe, uit je fotorol of direct met je camera.
          </p>
        )}
        <FotoBeheer
          supabase={supabase}
          fotos={kitten.kitten_photos}
          max={CONFIG.maxFotosPerKitten}
          tabel="kitten_photos"
          ouder={{ kolom: 'kitten_id', id: kitten.id }}
          map={`${nestId}/${kitten.id}`}
          naam={kitten.naam}
          onFotos={onFotos}
        />
      </div>

      <div className="row">
        <div className="veld" style={{ margin: 0 }}>
          <span>Geslacht {!verwacht && !herplaatsing && <span className="verplicht" aria-hidden="true">*</span>}</span>
          <div className="seg" role="group" aria-label="Geslacht">
            {(['kater', 'poes'] as const).map((g) => (
              <button key={g} aria-pressed={kitten.geslacht === g} onClick={() => kitten.geslacht !== g && onWijzig({ geslacht: g })}>
                {g === 'kater' ? 'Kater' : 'Poes'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="veld" style={{ margin: 0 }}>
        <span>Kleur {!verwacht && <span className="verplicht" aria-hidden="true">*</span>}</span>
        {kitten.vacht && !vachtStart.herkend && (
          <p className="hint" style={{ margin: '0 0 6px' }}>
            Nu staat er: “{kitten.vacht}”. Klik hieronder de kleuren aan, dan vervangen we dat.
          </p>
        )}
        <div className="gz" role="group" aria-label="Kleur van de vacht">
          {VACHTKLEUREN.filter((k) => !k.meer || meerKleuren).map((k) => (
            <button key={k.id} type="button" aria-pressed={vachtStart.herkend && vachtStart.ids.includes(k.id)} onClick={() => wisselKleur(k.id)}>
              {k.label}
            </button>
          ))}
          {!meerKleuren && (
            <button type="button" onClick={() => setMeerKleuren(true)} style={{ borderStyle: 'dashed' }}>
              + Meer kleuren
            </button>
          )}
        </div>
        {vachtMelding ? (
          <p className="hint" role="status" style={{ color: 'var(--opt)' }}>{vachtMelding}</p>
        ) : (
          <p className="hint">
            {vachtStart.herkend && kitten.vacht ? `Op de pagina: ${kitten.vacht}. ` : ''}Maximaal {MAX_VACHTKLEUREN}, bijvoorbeeld rood + cypers + met wit.
          </p>
        )}
      </div>

      {rasKeuze && (() => {
        // Een oude keuze die niet meer bij het ras van het nestje past, telt niet: dan geldt het nestras.
        const gekozen = kitten.ras && rasKeuze.paar.includes(kitten.ras) ? kitten.ras : rasKeuze.standaard;
        return (
          <div className="veld" style={{ margin: 0 }}>
            <span>Ras</span>
            <div className="seg" role="group" aria-label="Ras">
              {rasKeuze.paar.map((r) => (
                <button
                  key={r}
                  aria-pressed={gekozen === r}
                  onClick={() => gekozen !== r && onWijzig({ ras: r === rasKeuze.standaard ? null : r }, 'Ras opgeslagen')}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {onGeboortedatum && (
        <label className="veld" style={{ margin: 0 }}>
          <span>Geboren op, of ongeveer <span className="verplicht" aria-hidden="true">*</span></span>
          <input
            type="date"
            value={geboren}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setGeboren(e.target.value)}
            onBlur={() => {
              if (!geboren) return setGeboren(geboortedatum ?? '');
              if (geboren !== geboortedatum)
                void onGeboortedatum(geboren).then((ok) => { if (!ok) setGeboren(geboortedatum ?? ''); });
            }}
          />
        </label>
      )}

      {!herplaatsing && (
      <div className="veld" style={{ margin: 0 }}>
        <span id={`prijslabel-${kitten.id}`}>
          Prijs (€) {!verwacht && prijsVerplicht(kitten.status) && <span className="verplicht" aria-hidden="true">*</span>}
        </span>
        {!kitten.prijs_overleg && (
          <input
            aria-labelledby={`prijslabel-${kitten.id}`}
            inputMode="decimal"
            value={prijs}
            placeholder="Bijv. 850"
            onChange={(e) => setPrijs(e.target.value)}
            onBlur={bewaarPrijs}
          />
        )}
        <label className="vink">
          <input
            type="checkbox"
            checked={Boolean(kitten.prijs_overleg)}
            onChange={(e) => {
              const overleg = e.target.checked;
              // In overleg → een eventueel ingevulde prijs vervalt; kopers zien dan "Prijs in overleg".
              if (overleg) setPrijs('');
              onWijzig(overleg ? { prijs_overleg: true, prijs: null } : { prijs_overleg: false }, overleg ? 'Prijs: in overleg' : 'Vul een prijs in');
            }}
          />
          <span>Prijs in overleg (nog geen vaste prijs)</span>
        </label>
      </div>
      )}

      {/* Bij een herplaatsing staat het karakter in "Wat past bij …" (karakterwoorden + "Hoe is … in
          huis?"). Het oude tekstvak blijft alleen zichtbaar als er al iets in staat, zodat het aan te passen of te legen is. */}
      {(!herplaatsing || Boolean(kitten.omschrijving?.trim())) && (
      <label className="veld" style={{ margin: 0 }}>
        <span>{herplaatsing ? 'Karakter (oud veld, leeg maken mag)' : 'Karakter'}</span>
        <textarea
          value={omschrijving}
          maxLength={CONFIG.maxOmschrijving}
          rows={3}
          placeholder="Bijv. speels, altijd als eerste bij de voerbak en valt graag in slaap op schoot."
          onChange={(e) => setOmschrijving(e.target.value)}
          onBlur={bewaarOmschrijving}
        />
        <p className="hint teller">{omschrijving.length}/{CONFIG.maxOmschrijving}</p>
      </label>
      )}

      {herplaatsing && eerlijk && <EerlijkeInfo kitten={kitten} onWijzig={onWijzig} verplicht={eerlijk.verplicht} />}

      {samen && samen.anderen.length > 0 && (
        <div className="veld samen-veld" style={{ margin: 0 }}>
          <span>Verhuist samen met <small className="opt">optioneel</small></span>
          <div className="samen-keuze">
            {samen.anderen.map((a) => (
              <label key={a.id} className="vink" style={{ margin: 0 }}>
                <input
                  type="checkbox"
                  checked={samen.gekoppeld.includes(a.id)}
                  onChange={(e) => samen.onKoppel(a.id, e.target.checked)}
                />
                <span>{a.naam}</span>
              </label>
            ))}
          </div>
          {samen.gekoppeld.length > 0 && (
            <>
              <div className="seg" role="group" aria-label="Hoe verhuizen ze samen">
                <button aria-pressed={samen.soort !== 'liefst'} onClick={() => samen.soort === 'liefst' && samen.onSoort('alleen')}>
                  Alleen samen
                </button>
                <button aria-pressed={samen.soort === 'liefst'} onClick={() => samen.soort !== 'liefst' && samen.onSoort('liefst')}>
                  Liefst samen
                </button>
              </div>
              <p className="hint" style={{ margin: 0 }}>
                {samen.soort === 'liefst'
                  ? 'Kopers zien dat ze liefst samen gaan, maar je kunt ze los reserveren.'
                  : 'Kopers vragen naar ze samen, en ze hebben altijd dezelfde status: reserveer je er één, dan ook de ander.'}
              </p>
            </>
          )}
        </div>
      )}

      {toonStory && kitten.status !== 'verhuisd' && (
        <div className="veld" style={{ margin: 0 }}>
          <span>Nestupdate voor je story</span>
          <div className="storyrij">
            <a className="btn ghost klein" href={`/n/${nestSlug}/story/${kitten.id}?download=1`} download>
              Story-afbeelding downloaden
            </a>
            <a className="storylink" href={`/n/${nestSlug}/story/${kitten.id}`} target="_blank" rel="noopener">
              Bekijken
            </a>
          </div>
          <p className="hint">
            Een afbeelding met foto, naam en aftelling, voor je story op Instagram, Facebook, TikTok of WhatsApp. Zonder prijs,
            “te koop” of telefoonnummer, zodat het een update is en geen advertentie. Zet je link erbij met de linksticker in je
            story, of in je bio.
          </p>
        </div>
      )}
      {kitten.status === 'verhuisd' && onHerplaatsen && (
        <div className="veld" style={{ margin: 0 }}>
          <button className="btn ghost klein" onClick={onHerplaatsen} disabled={herplaatsenBezig}>
            {herplaatsenBezig ? 'Bezig…' : `${kitten.naam} herplaatsen`}
          </button>
          <p className="hint">
            Komt {kitten.naam} toch weer bij jou terug? Maak er een losse herplaatsing-pagina van — meteen zichtbaar, zonder
            controle, met naam, ras en contactgegevens al ingevuld.
          </p>
        </div>
      )}
      <button className="btn danger klein" style={{ alignSelf: 'flex-start' }} onClick={onVerwijder}>
        {kat ? 'Kat' : 'Kitten'} verwijderen
      </button>
    </article>
  );
}
