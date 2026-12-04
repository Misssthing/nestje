'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { nestjeMelding, netjesRas, normaliseerNummer, RASSEN, toonNummer, vraagtStamboom } from '@/lib/nest';
import { createClient } from '@/lib/supabase/browser';

const VERHUISLEEFTIJD_WEKEN = 12;
const MIN_LEEFTIJD_DAGEN = VERHUISLEEFTIJD_WEKEN * 7;
const MAX_LEEFTIJD_DAGEN = 365; // 12 maanden; "kitten" eindigt daar bij Nestje

export default function NieuwHerplaatsing() {
  const router = useRouter();
  const [naam, setNaam] = useState('');
  const [geslacht, setGeslacht] = useState<'kater' | 'poes' | ''>('');
  const [vacht, setVacht] = useState('');
  const [ras, setRas] = useState('');
  const [stamboom, setStamboom] = useState(false);
  const [woonplaats, setWoonplaats] = useState('');
  const [geboortedatum, setGeboortedatum] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [prijs, setPrijs] = useState('');
  const [prijsOverleg, setPrijsOverleg] = useState(false);
  const [verhaal, setVerhaal] = useState('');
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState('');
  const vandaag = new Date().toISOString().slice(0, 10);

  async function maak(e: React.FormEvent) {
    e.preventDefault();
    if (!naam.trim()) return setFout('Vul de naam van de kitten in.');
    if (!geboortedatum) return setFout('Vul de (geschatte) geboortedatum in.');
    const dagenOud = Math.floor((Date.now() - new Date(geboortedatum).getTime()) / 864e5);
    if (dagenOud < MIN_LEEFTIJD_DAGEN)
      return setFout(
        `Herplaatsing is voor een kitten dat al minstens ${VERHUISLEEFTIJD_WEKEN} weken oud is en dus direct kan verhuizen. Is dit kitten jonger, maak dan een gewoon nestje aan.`,
      );
    if (dagenOud > MAX_LEEFTIJD_DAGEN)
      return setFout('Herplaatsing is voor kittens tot 12 maanden oud. Is deze kat ouder, dan kun je Nestje hiervoor helaas niet gebruiken.');
    // Geen blokkade meer op een "echte" rasnaam zonder stamboom (zie NestForm): zonder stamboom is
    // dit gewoon de eigen inschatting van de verkoper, en verschijnt met het label "Zonder stamboom".
    const nummer = whatsapp.trim() ? normaliseerNummer(whatsapp) : null;
    if (whatsapp.trim() && !nummer) return setFout('Dit WhatsApp-nummer klopt niet. Gebruik bijvoorbeeld 06 12345678.');
    const prijsGetal = !prijsOverleg && prijs.trim() ? Number(prijs.replace(',', '.')) : null;
    if (!prijsOverleg && prijs.trim() && (Number.isNaN(prijsGetal) || (prijsGetal ?? 0) < 0))
      return setFout('Vul een geldige prijs in, of kies “In overleg”.');

    setBezig(true);
    setFout('');
    const supabase = createClient();
    const { data: nest, error } = await supabase
      .from('nests')
      .insert({
        moeder_naam: naam.trim(),
        // Mét stamboom de bevestigde rasnaam, zonder stamboom alleen de veilige "Huiskat" (de echte
        // inschatting staat dan in vermoedelijk_ras) — zelfde aanpak als bij een gewoon nestje.
        moeder_ras: stamboom ? netjesRas(ras) : ras.trim() ? 'Huiskat' : null,
        vermoedelijk_ras: stamboom ? null : netjesRas(ras),
        stamboom: ras.trim() ? stamboom : null,
        woonplaats: woonplaats.trim() || null,
        geboortedatum,
        verhuisleeftijd_weken: VERHUISLEEFTIJD_WEKEN,
        soort: 'herplaatsing',
        prijs: prijsGetal,
        prijs_overleg: prijsOverleg,
        herplaatsing_verhaal: verhaal.trim() || null,
        whatsapp_nummer: nummer,
      })
      .select('id')
      .single<{ id: string }>();

    if (error || !nest) {
      setBezig(false);
      setFout(nestjeMelding(error, 'Aanmaken lukte niet. Probeer het opnieuw.'));
      return;
    }

    const { error: kFout } = await supabase.from('kittens').insert({
      nest_id: nest.id,
      naam: naam.trim(),
      geslacht: geslacht || null,
      vacht: vacht.trim() || null,
      volgorde: 0,
    });
    if (kFout) {
      setBezig(false);
      setFout('Het kitten zelf aanmaken lukte niet. Probeer het opnieuw via Gegevens op de volgende pagina.');
    }
    router.push(`/beheer/${nest.id}`);
  }

  return (
    <main className="wrap breed">
      <div className="bar">
        <a className="brand" href="/beheer">← Je nestjes</a>
        <div style={{ display: 'flex', gap: 8 }}>
          <a className="btn ghost klein" href="/hulp">Hulp</a>
          <form action="/auth/uitloggen" method="post">
            <button className="btn ghost klein">Uitloggen</button>
          </form>
        </div>
      </div>
      <section className="hero">
        <h1>Kitten herplaatsen</h1>
        <p>
          Voor een kitten dat (opnieuw) een nieuw thuis zoekt — geen nieuwe worp, dus geen aftelling en geen foto van
          de moeder nodig. Ras en stamboom zijn optioneel; vul je een ras in zonder stamboom aan te vinken, dan is dat
          gewoon je eigen inschatting en verschijnt het met het label "Zonder stamboom". Stamboompapieren en
          gezondheidsgegevens vul je na het aanmaken aan. We bekijken een nieuwe herplaatsing altijd eerst even, net
          als een nieuw nestje.
        </p>
      </section>
      <form className="panel" onSubmit={maak}>
        <div className="row stapel">
          <label className="veld">
            <span>Naam van de kitten</span>
            <input value={naam} onChange={(e) => setNaam(e.target.value)} maxLength={60} required />
          </label>
          <div className="veld">
            <span>Geslacht</span>
            <div className="seg" role="group" aria-label="Geslacht">
              {(['kater', 'poes'] as const).map((g) => (
                <button key={g} type="button" aria-pressed={geslacht === g} onClick={() => setGeslacht(g)}>
                  {g === 'kater' ? 'Kater' : 'Poes'}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="row stapel">
          <label className="veld">
            <span>Ras <small className="opt">optioneel</small></span>
            <input list="rassen-herplaatsing" value={ras} onChange={(e) => setRas(e.target.value)} maxLength={60} placeholder="Bijv. Huiskat" />
            <datalist id="rassen-herplaatsing">
              {RASSEN.map((r) => <option key={r} value={r} />)}
            </datalist>
          </label>
          <label className="veld">
            <span>Vacht <small className="opt">optioneel</small></span>
            <input value={vacht} onChange={(e) => setVacht(e.target.value)} maxLength={60} placeholder="Bijv. zwart/wit" />
          </label>
        </div>
        {vraagtStamboom(ras) && (
          <label className="vink" style={{ marginTop: -4 }}>
            <input type="checkbox" checked={stamboom} onChange={(e) => setStamboom(e.target.checked)} />
            <span>Dit kitten heeft een stamboom (pedigree)</span>
          </label>
        )}
        <label className="veld">
          <span>Geboren op, of ongeveer</span>
          <input type="date" value={geboortedatum} max={vandaag} onChange={(e) => setGeboortedatum(e.target.value)} required />
          <p className="hint">Dit kitten moet al minstens {VERHUISLEEFTIJD_WEKEN} weken oud zijn — het is immers al een keer verhuisd.</p>
        </label>
        <label className="veld">
          <span>Woonplaats</span>
          <input value={woonplaats} onChange={(e) => setWoonplaats(e.target.value)} maxLength={80} />
        </label>
        <label className="veld">
          <span>WhatsApp-nummer</span>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="06 12345678"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            onBlur={() => {
              const n = normaliseerNummer(whatsapp);
              if (n) setWhatsapp(toonNummer(n));
            }}
          />
        </label>
        <div className="veld">
          <span>Prijs</span>
          <div className="row stapel">
            <input
              inputMode="decimal"
              disabled={prijsOverleg}
              value={prijs}
              onChange={(e) => setPrijs(e.target.value)}
              placeholder="In euro's"
            />
            <label className="vink" style={{ marginTop: 0 }}>
              <input type="checkbox" checked={prijsOverleg} onChange={(e) => setPrijsOverleg(e.target.checked)} />
              <span>In overleg</span>
            </label>
          </div>
        </div>
        <label className="veld">
          <span>Waarom zoekt dit kitten een nieuw thuis? <small className="opt">optioneel</small></span>
          <textarea
            value={verhaal}
            onChange={(e) => setVerhaal(e.target.value)}
            maxLength={4000}
            rows={5}
            placeholder="Bijv. “Flip is 8 maanden oud en superlief, maar onze andere kat kan niet met hem overweg. Hij is op zoek naar een rustig huis zonder andere katten.”"
          />
        </label>
        <p className="hint">
          Door een herplaatsing aan te maken, ga je akkoord met de <a href="/huisregels">huisregels</a>.
        </p>
        {fout && <p className="fout">{fout}</p>}
        <button className="btn groen" disabled={bezig}>
          {bezig ? 'Bezig…' : 'Herplaatsing aanmaken'}
        </button>
      </form>
    </main>
  );
}
