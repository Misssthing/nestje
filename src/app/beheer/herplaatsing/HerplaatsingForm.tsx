'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { eerlijkVerplicht, HERPLAATSING_REDENEN, redenVerplicht } from '@/lib/herplaatsing';
import { HERPLAATSING_MAX_JAAR, isKatHerplaatsing, samenWoord, nestjeMelding, netjesRas, isBuitenland, nummerFout, normaliseerNummer, ORGANISATIES_BEKEND, RASSEN, toonNummer, vraagtStamboom } from '@/lib/nest';
import type { Nest } from '@/lib/types';
import PostcodeVeld, { type AdresWaarde } from '@/components/PostcodeVeld';
import RasInput from '@/components/RasInput';
import StamboomBewijs from '../StamboomBewijs';

type Props = {
  nest: Nest;
  supabase: SupabaseClient;
  onOpgeslagen: (n: Nest) => void;
  openStandaard: boolean;
  /** Aantal kittens; meer dan één verhuizen samen en de prijs geldt dan voor allemaal samen. */
  aantal?: number;
};
// Meerdere kittens: de geboortedatum staat dan per kitten (bij de kittens zelf), want kittens die samen
// verhuizen zijn niet altijd op dezelfde dag geboren. nests.geboortedatum volgt dan het oudste kitten
// (zie HerplaatsingBeheer) en wordt hier niet opgeslagen.

/** Lichte versie van NestForm, voor een herplaatsing: geen moeder/vader, stamboom of testen. */
export default function HerplaatsingForm({ nest, supabase, onOpgeslagen, openStandaard, aantal = 1 }: Props) {
  // Alleen bij het laden bepalen of het blok open begint. Daarna regelt de bezoeker het zelf: anders
  // klapt het dicht zodra openStandaard tijdens het invullen verandert (bijv. woonplaats of ras ingevuld).
  const [beginOpen] = useState(openStandaard);
  // Stamboomgegevens zijn bij een herplaatsing optioneel: ingeklapt, behalve als er al iets ingevuld is.
  const [stamboomOpen] = useState(Boolean(nest.stamboom_organisatie || nest.cattery || nest.vader_naam || nest.stamboom_bewijs));
  const samen = aantal > 1;
  const kat = isKatHerplaatsing(nest);
  const [v, setV] = useState({
    geboortedatum: nest.geboortedatum,
    // Eén ras-veld, net als bij een gewoon nestje (NestForm): mét stamboom de bevestigde rasnaam
    // (moeder_ras), zonder stamboom de eigen inschatting (vermoedelijk_ras).
    ras: nest.stamboom === true ? (nest.moeder_ras ?? '') : (nest.vermoedelijk_ras || nest.moeder_ras || ''),
    whatsapp: toonNummer(nest.whatsapp_nummer, isBuitenland(nest)),
    prijs: nest.prijs != null ? String(nest.prijs) : '',
    richtprijs: nest.richtprijs != null ? String(nest.richtprijs) : '',
    herplaatsing_verhaal: nest.herplaatsing_verhaal ?? '',
    herplaatsing_reden: nest.herplaatsing_reden ?? '',
    stamboom_organisatie: nest.stamboom_organisatie ?? '',
    cattery: nest.cattery ?? '',
    vader_naam: nest.vader_naam ?? '',
  });
  // Postcode + huisnummer, net als bij een gewoon nestje (NestForm): daarmee vullen we woonplaats en
  // provincie in, en zonder provincie kan een herplaatsing niet in het overzicht.
  const [adres, setAdres] = useState<AdresWaarde>({
    postcode: nest.postcode ?? '',
    huisnummer: nest.huisnummer ?? '',
    woonplaats: nest.woonplaats ?? '',
    provincie: nest.provincie ?? '',
    lat: nest.lat ?? null,
    lng: nest.lng ?? null,
  });
  const [geschat, setGeschat] = useState(nest.geboortedatum_geschat ?? false);
  const [stamboom, setStamboom] = useState(nest.stamboom ?? false);
  // Organisatie-select toont een bekende naam of "Anders"; bij "Anders" vult de verkoper de naam
  // zelf in (zie NestForm, dezelfde aanpak).
  const [organisatieKeuze, setOrganisatieKeuze] = useState<string>(() => {
    const huidig = nest.stamboom_organisatie ?? '';
    if (!huidig) return '';
    return ORGANISATIES_BEKEND.includes(huidig) ? huidig : 'Anders';
  });
  const [stamboomBewijs, setStamboomBewijs] = useState<string>(nest.stamboom_bewijs ?? '');
  const [stamboomBewijsReden] = useState<string>(nest.stamboom_bewijs_reden ?? '');
  const [prijsOverleg, setPrijsOverleg] = useState(Boolean(nest.prijs_overleg));
  const [fout, setFout] = useState('');
  const [status, setStatus] = useState<'opgeslagen' | 'wijzigingen' | 'bezig' | 'fout'>('opgeslagen');
  const zet = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setV((s) => ({ ...s, [k]: e.target.value }));

  const laatste = useRef({ v, adres, geschat, stamboom, prijsOverleg, stamboomBewijs, stamboomBewijsReden });
  laatste.current = { v, adres, geschat, stamboom, prijsOverleg, stamboomBewijs, stamboomBewijsReden };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openstaand = useRef(false);
  const bezig = useRef(false);
  const eersteKeer = useRef(true);
  const nestRef = useRef(nest);
  nestRef.current = nest;
  const samenRef = useRef(samen);
  samenRef.current = samen;
  const onOpgeslagenRef = useRef(onOpgeslagen);
  onOpgeslagenRef.current = onOpgeslagen;

  const opslaan = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!openstaand.current) return;
    if (bezig.current) return;

    const { v, adres, geschat, stamboom, prijsOverleg, stamboomBewijs, stamboomBewijsReden } = laatste.current;
    const stop = (melding: string) => {
      setFout(melding);
      setStatus('fout');
    };
    const samen = samenRef.current;
    if (!samen && !v.geboortedatum) return stop('Vul de (geschatte) geboortedatum in.');
    if (!v.ras.trim()) return stop('Vul het ras in. Is het een gewone huiskat, vul dan “Huiskat” in.');
    // Alleen checken als de geboortedatum zelf nu verandert: zo blijft een via "Dit kitten
    // herplaatsen" aangemaakte, oudere herplaatsing gewoon aan te passen op andere velden.
    if (!samen && v.geboortedatum !== nestRef.current.geboortedatum) {
      const dagenOud = Math.floor((Date.now() - new Date(v.geboortedatum).getTime()) / 864e5);
      if (dagenOud > HERPLAATSING_MAX_JAAR * 365.25)
        return stop(`Klopt de geboortedatum? Dat is meer dan ${HERPLAATSING_MAX_JAAR} jaar geleden.`);
    }
    // Geen blokkade meer op een "echte" rasnaam zonder stamboom (zie NestForm): zonder stamboom is
    // dit gewoon de eigen inschatting van de verkoper, en verschijnt met het label "Zonder stamboom".
    const nummerMelding = nummerFout(v.whatsapp, isBuitenland(adres));
    if (nummerMelding) return stop(nummerMelding);
    const nummer = normaliseerNummer(v.whatsapp);
    const prijs = !prijsOverleg && v.prijs.trim() ? Number(v.prijs.replace(',', '.')) : null;
    if (!prijsOverleg && v.prijs.trim() && (Number.isNaN(prijs) || (prijs ?? 0) < 0))
      return stop('Vul een geldige prijs in, of kies “In overleg”.');
    // Nieuwe herplaatsingen (stap 2): geen gratis katten. Een kleine vergoeding voorkomt impulsaankopen
    // en mensen die katten gratis ophalen met slechte bedoelingen.
    const nieuweRegels = eerlijkVerplicht(nestRef.current);
    if (nieuweRegels && !prijsOverleg && prijs === 0)
      return stop('Gratis herplaatsen kan niet op Nestje. Vraag een kleine vergoeding, of kies “In overleg”.');
    // Bij "in overleg": een richtbedrag dat alleen Nestje ziet (voor het controlesignaal boven € 250).
    const richtprijs = prijsOverleg && v.richtprijs.trim() ? Number(v.richtprijs.replace(',', '.')) : null;
    if (prijsOverleg && v.richtprijs.trim() && (Number.isNaN(richtprijs) || (richtprijs ?? 0) < 0))
      return stop('Vul bij “Wat vraag je ongeveer?” een geldig bedrag in.');

    const patch = {
      postcode: adres.postcode.trim() || null,
      huisnummer: adres.huisnummer.trim() || null,
      woonplaats: adres.woonplaats.trim() || null,
      provincie: adres.provincie.trim() || null,
      lat: adres.lat,
      lng: adres.lng,
      ...(samen ? {} : { geboortedatum: v.geboortedatum }),
      geboortedatum_geschat: geschat,
      // Mét stamboom de bevestigde rasnaam, zonder stamboom alleen de veilige "Huiskat" (de echte
      // inschatting staat dan in vermoedelijk_ras) — zelfde aanpak als bij een gewoon nestje.
      moeder_ras: stamboom === true ? netjesRas(v.ras) : v.ras.trim() ? 'Huiskat' : null,
      vermoedelijk_ras: stamboom === true ? null : netjesRas(v.ras),
      stamboom: v.ras.trim() ? stamboom : null,
      whatsapp_nummer: nummer,
      prijs,
      prijs_overleg: prijsOverleg,
      richtprijs,
      herplaatsing_verhaal: v.herplaatsing_verhaal.trim() || null,
      herplaatsing_reden: v.herplaatsing_reden || null,
      // Optioneel bewijs van stamboom: alleen van toepassing als Stamboom op Ja staat. Anders dan bij
      // een gewoon nestje is dit niet nodig voor het rasnaam-label (zie nestje_stamboom_compleet) —
      // het is puur voor wie de papieren heeft en wil dat Nestje ze kan controleren.
      stamboom_organisatie: stamboom ? v.stamboom_organisatie || null : null,
      cattery: stamboom ? v.cattery.trim() || null : null,
      vader_naam: stamboom ? v.vader_naam.trim() || null : null,
      stamboom_bewijs: stamboom ? stamboomBewijs || null : null,
      stamboom_bewijs_reden: stamboom ? (stamboomBewijs ? null : stamboomBewijsReden || null) : null,
    };

    openstaand.current = false;
    bezig.current = true;
    setStatus('bezig');
    const { error } = await supabase.from('nests').update(patch).eq('id', nestRef.current.id);
    bezig.current = false;
    if (error) {
      openstaand.current = true;
      return stop(nestjeMelding(error, 'Opslaan lukte niet. Controleer je internetverbinding en probeer het opnieuw.'));
    }
    setFout('');
    onOpgeslagenRef.current({ ...nestRef.current, ...patch });
    if (openstaand.current) {
      setStatus('wijzigingen');
      timer.current = setTimeout(opslaan, 400);
    } else {
      setStatus('opgeslagen');
    }
  }, [supabase]);

  useEffect(() => {
    if (eersteKeer.current) {
      eersteKeer.current = false;
      return;
    }
    openstaand.current = true;
    setStatus('wijzigingen');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(opslaan, 900);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, adres, geschat, stamboom, prijsOverleg, stamboomBewijs]);

  useEffect(() => {
    const bijVerlaten = () => {
      if (openstaand.current) void opslaan();
    };
    const bijVerbergen = () => {
      if (document.visibilityState === 'hidden') bijVerlaten();
    };
    window.addEventListener('pagehide', bijVerlaten);
    document.addEventListener('visibilitychange', bijVerbergen);
    return () => {
      window.removeEventListener('pagehide', bijVerlaten);
      document.removeEventListener('visibilitychange', bijVerbergen);
      bijVerlaten();
    };
  }, [opslaan]);

  function netjesNummer() {
    const buitenland = isBuitenland(adres);
    const nummer = nummerFout(v.whatsapp, buitenland) ? null : normaliseerNummer(v.whatsapp);
    if (nummer) setV((s) => ({ ...s, whatsapp: toonNummer(nummer, buitenland) }));
  }

  return (
    <details className="panel gegevens" id="sectie-gegevens" open={beginOpen}>
      <summary className="aanpassen">
        <span aria-hidden="true">✎</span> Gegevens van deze herplaatsing
        <small>Woonplaats, geboorte, ras, contact, prijs en het verhaal</small>
      </summary>
      <p className="hint" style={{ marginTop: 0, marginBottom: 12 }}>Vul de gegevens in en klik onderaan op Opslaan.</p>
      <form onSubmit={(e) => { e.preventDefault(); void opslaan(); }} onBlur={() => void opslaan()}>
        <div className="row stapel">
          {samen ? (
            <div className="veld">
              <span>Geboren op, of ongeveer</span>
              <p className="hint" style={{ margin: 0 }}>Vul je per {kat ? 'kat' : 'kitten'} in, onder {kat ? 'Katten' : 'Kittens'}.</p>
            </div>
          ) : (
            <label className="veld">
              <span>Geboren op, of ongeveer</span>
              <input type="date" value={v.geboortedatum} onChange={zet('geboortedatum')} required />
            </label>
          )}
          <label className="veld">
            <span>Ras <span className="verplicht" aria-hidden="true">*</span></span>
            <RasInput rassen={RASSEN} value={v.ras} onChange={zet('ras')} maxLength={60} placeholder="Bijv. Maine Coon, of Huiskat" required />
          </label>
        </div>
        {vraagtStamboom(v.ras) && (
          <label className="vink" style={{ marginTop: -4, marginBottom: 10 }}>
            <input type="checkbox" checked={stamboom} onChange={(e) => setStamboom(e.target.checked)} />
            <span>{samen ? 'Ze hebben een stamboom (pedigree)' : 'Heeft een stamboom (pedigree)'}</span>
          </label>
        )}
        {stamboom && (
          <details className="stamboom-inklap" open={stamboomOpen}>
            <summary>
              Heb je de stamboompapieren? <small className="opt">optioneel</small>
            </summary>
          <div className="stamboomblok">
            <p className="hint" style={{ marginTop: 0 }}>
              Niet nodig: “Stamboom: Ja” staat al op je pagina. Vul je de vereniging, cattery en vader in, of upload je een
              bewijs van inschrijving, dan kan Nestje het controleren.
            </p>
            <div className="row stapel">
              <label className="veld">
                <span>Organisatie <small className="opt">optioneel</small></span>
                <select
                  value={organisatieKeuze}
                  onChange={(e) => {
                    const keuze = e.target.value;
                    setOrganisatieKeuze(keuze);
                    setV((s) => ({ ...s, stamboom_organisatie: keuze === 'Anders' || keuze === '' ? '' : keuze }));
                  }}
                >
                  <option value="">Kies…</option>
                  {ORGANISATIES_BEKEND.map((o) => <option key={o} value={o}>{o}</option>)}
                  <option value="Anders">Anders</option>
                </select>
                {organisatieKeuze === 'Anders' && (
                  <input
                    value={v.stamboom_organisatie}
                    onChange={zet('stamboom_organisatie')}
                    placeholder="Naam van de vereniging"
                    maxLength={80}
                    style={{ marginTop: 6 }}
                  />
                )}
              </label>
              <label className="veld">
                <span>Catterynaam <small className="opt">optioneel</small></span>
                <input value={v.cattery} onChange={zet('cattery')} maxLength={80} />
              </label>
            </div>
            <label className="veld">
              <span>Naam van de vader <small className="opt">optioneel</small></span>
              <input value={v.vader_naam} onChange={zet('vader_naam')} maxLength={60} />
            </label>
            <StamboomBewijs
              nestId={nest.id}
              pad={stamboomBewijs}
              reden={stamboomBewijsReden}
              onChange={setStamboomBewijs}
              supabase={supabase}
            />
          </div>
          </details>
        )}
        <label className="vink" style={{ marginTop: -4, marginBottom: 10 }}>
          <input type="checkbox" checked={geschat} onChange={(e) => setGeschat(e.target.checked)} />
          <span>{samen ? 'De geboortedata zijn een schatting' : 'De geboortedatum is een schatting'}</span>
        </label>
        <PostcodeVeld waarde={adres} onChange={setAdres} />
        <div className="row stapel">
          <label className="veld">
            <span>WhatsApp-nummer</span>
            <input type="tel" inputMode="tel" autoComplete="tel" placeholder="06 12345678" value={v.whatsapp} onChange={zet('whatsapp')} onBlur={netjesNummer} />
          </label>
          <div className="veld">
            <span>{samen ? `Prijs voor ${samenWoord(aantal)} samen` : 'Prijs'} <span className="verplicht" aria-hidden="true">*</span></span>
            <div className="row stapel">
              <input inputMode="decimal" disabled={prijsOverleg} value={v.prijs} onChange={zet('prijs')} placeholder="In euro's" />
              <label className="vink" style={{ marginTop: 0 }}>
                <input type="checkbox" checked={prijsOverleg} onChange={(e) => setPrijsOverleg(e.target.checked)} />
                <span>In overleg</span>
              </label>
            </div>
            {!prijsOverleg && eerlijkVerplicht(nest) && (
              <p className="hint">Een redelijke vergoeding, geen verkoop. Gratis kan niet.</p>
            )}
          </div>
        </div>
        {prijsOverleg && (
          <label className="veld">
            <span>
              Wat vraag je ongeveer?{' '}
              {eerlijkVerplicht(nest) ? <span className="verplicht" aria-hidden="true">*</span> : <small className="opt">optioneel</small>}
            </span>
            <input inputMode="decimal" value={v.richtprijs} onChange={zet('richtprijs')} placeholder="In euro's" style={{ maxWidth: 200 }} />
            <p className="hint">Alleen Nestje ziet dit bedrag, kopers zien “Prijs in overleg”. Zo kunnen we zien of het om een redelijke vergoeding gaat.</p>
          </label>
        )}
        <label className="veld">
          <span>
            {samen ? 'Waarom zoeken ze' : 'Waarom zoekt hij of zij'} een nieuw thuis?{' '}
            {redenVerplicht(nest) ? <span className="verplicht" aria-hidden="true">*</span> : <small className="opt">optioneel</small>}
          </span>
          <select value={v.herplaatsing_reden} onChange={zet('herplaatsing_reden')} style={{ maxWidth: 420 }}>
            <option value="">Kies een reden</option>
            {HERPLAATSING_REDENEN.map(([w, label]) => (
              <option key={w} value={w}>{label}</option>
            ))}
          </select>
        </label>
        <label className="veld">
          <span>
            Vertel er iets meer over{' '}
            {eerlijkVerplicht(nest) ? <span className="verplicht" aria-hidden="true">*</span> : <small className="opt">optioneel</small>}
          </span>
          <textarea value={v.herplaatsing_verhaal} onChange={zet('herplaatsing_verhaal')} maxLength={4000} rows={5} />
          <p className="hint">
            Hoe is het zo gekomen? Er is geen goede of foute reden. Hoe eerlijker je het vertelt, hoe beter de nieuwe plek
            past. Kopers zien de gekozen reden met dit verhaal eronder.
          </p>
        </label>
        <button type="submit" className="btn primary" disabled={status === 'bezig'} style={{ marginTop: 14 }}>
          {status === 'bezig' ? 'Bezig…' : 'Opslaan'}
        </button>
        <p className={`opslagstatus${status === 'fout' ? ' fout' : ''}`} role="status" aria-live="polite">
          {status === 'fout'
            ? fout
            : status === 'bezig'
              ? 'Opslaan…'
              : status === 'wijzigingen'
                ? 'Wijzigingen worden opgeslagen…'
                : '✓ Alles is opgeslagen'}
        </p>
      </form>
    </details>
  );
}
