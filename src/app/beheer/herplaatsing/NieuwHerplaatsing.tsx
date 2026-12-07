'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { herplaatsingNaam, nestjeMelding, netjesRas, normaliseerNummer, RASSEN, toonNummer, vraagtStamboom } from '@/lib/nest';
import { createClient } from '@/lib/supabase/browser';
import RasInput from '@/components/RasInput';

const VERHUISLEEFTIJD_WEKEN = 12;
const MIN_LEEFTIJD_DAGEN = VERHUISLEEFTIJD_WEKEN * 7;
const MAX_LEEFTIJD_DAGEN = 365; // 12 maanden; "kitten" eindigt daar bij Nestje

export default function NieuwHerplaatsing() {
  const router = useRouter();
  // Twee kittens die samen moeten verhuizen (bijv. een broertje en zusje): één herplaatsing, één prijs.
  const [samen, setSamen] = useState(false);
  const [naam, setNaam] = useState('');
  const [geslacht, setGeslacht] = useState<'kater' | 'poes' | ''>('');
  const [vacht, setVacht] = useState('');
  const [naam2, setNaam2] = useState('');
  const [geslacht2, setGeslacht2] = useState<'kater' | 'poes' | ''>('');
  const [vacht2, setVacht2] = useState('');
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
    if (!naam.trim()) return setFout(samen ? 'Vul de naam van het eerste kitten in.' : 'Vul de naam van de kitten in.');
    if (!vacht.trim()) return setFout(samen ? 'Vul de vacht van het eerste kitten in.' : 'Vul de vacht van de kitten in, bijvoorbeeld zwart/wit.');
    if (samen && !naam2.trim()) return setFout('Vul de naam van het tweede kitten in.');
    if (samen && !vacht2.trim()) return setFout('Vul de vacht van het tweede kitten in.');
    if (!ras.trim()) return setFout('Vul het ras in. Is het een gewone huiskat, vul dan “Huiskat” in.');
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
        moeder_naam: samen ? herplaatsingNaam([naam, naam2]) : naam.trim(),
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

    const kittens = [{ nest_id: nest.id, naam: naam.trim(), geslacht: geslacht || null, vacht: vacht.trim() || null, volgorde: 0 }];
    if (samen) kittens.push({ nest_id: nest.id, naam: naam2.trim(), geslacht: geslacht2 || null, vacht: vacht2.trim() || null, volgorde: 1 });
    const { error: kFout } = await supabase.from('kittens').insert(kittens);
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
          Voor een kitten dat (opnieuw) een nieuw thuis zoekt, of twee kittens die samen moeten verhuizen. Geen nieuwe
          worp, dus geen aftelling en geen foto van de moeder nodig. Vul je een ras in zonder stamboom, dan is dat je
          eigen inschatting en verschijnt het met het label “Zonder stamboom”. Foto&apos;s en gezondheidsgegevens vul je
          na het aanmaken aan. Voordat de herplaatsing in het overzicht komt, bekijken we hem eerst even.
        </p>
      </section>
      <form className="panel" onSubmit={maak}>
        <div className="veld">
          <span>Hoeveel kittens?</span>
          <div className="seg" role="group" aria-label="Hoeveel kittens">
            <button type="button" aria-pressed={!samen} onClick={() => setSamen(false)}>Eén kitten</button>
            <button type="button" aria-pressed={samen} onClick={() => setSamen(true)}>Twee, die samen verhuizen</button>
          </div>
          {samen && (
            <p className="hint">
              Bijvoorbeeld een broertje en zusje die aan elkaar gehecht zijn. Ze komen samen op één pagina, met één prijs voor
              beide. Mogen ze ook los weg? Maak dan liever twee aparte herplaatsingen.
            </p>
          )}
        </div>
        <KittenVelden
          kop={samen ? 'Eerste kitten' : null}
          naam={naam} setNaam={setNaam}
          geslacht={geslacht} setGeslacht={setGeslacht}
          vacht={vacht} setVacht={setVacht}
        />
        {samen && (
          <KittenVelden
            kop="Tweede kitten"
            naam={naam2} setNaam={setNaam2}
            geslacht={geslacht2} setGeslacht={setGeslacht2}
            vacht={vacht2} setVacht={setVacht2}
          />
        )}
        <label className="veld">
          <span>Ras <span className="verplicht" aria-hidden="true">*</span></span>
          <RasInput
            rassen={RASSEN}
            value={ras}
            onChange={(e) => setRas(e.target.value)}
            maxLength={60}
            placeholder="Bijv. Maine Coon, of Huiskat"
            required
          />
          <p className="hint">Is het een gewone huis-, tuin- en keukenkat, of weet je het niet? Vul dan “Huiskat” in.</p>
        </label>
        {vraagtStamboom(ras) && (
          <label className="vink" style={{ marginTop: -4 }}>
            <input type="checkbox" checked={stamboom} onChange={(e) => setStamboom(e.target.checked)} />
            <span>{samen ? 'Deze kittens hebben een stamboom (pedigree)' : 'Dit kitten heeft een stamboom (pedigree)'}</span>
          </label>
        )}
        <label className="veld">
          <span>Geboren op, of ongeveer</span>
          <input type="date" value={geboortedatum} max={vandaag} onChange={(e) => setGeboortedatum(e.target.value)} required />
          <p className="hint">
            {samen ? 'De kittens moeten' : 'Het kitten moet'} al minstens {VERHUISLEEFTIJD_WEKEN} weken oud zijn, en hooguit 12 maanden.
          </p>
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
          <span>{samen ? 'Prijs voor beide samen' : 'Prijs'}</span>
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
          <span>{samen ? 'Waarom zoeken deze kittens' : 'Waarom zoekt dit kitten'} een nieuw thuis? <small className="opt">optioneel</small></span>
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

function KittenVelden({
  kop, naam, setNaam, geslacht, setGeslacht, vacht, setVacht,
}: {
  kop: string | null;
  naam: string;
  setNaam: (v: string) => void;
  geslacht: 'kater' | 'poes' | '';
  setGeslacht: (v: 'kater' | 'poes') => void;
  vacht: string;
  setVacht: (v: string) => void;
}) {
  return (
    <>
      {kop && <h3 className="gv-sub">{kop}</h3>}
      <div className="row stapel">
        <label className="veld">
          <span>Naam <span className="verplicht" aria-hidden="true">*</span></span>
          <input value={naam} onChange={(e) => setNaam(e.target.value)} maxLength={40} required />
        </label>
        <div className="veld">
          <span>Geslacht</span>
          <div className="seg" role="group" aria-label={`Geslacht${kop ? ` ${kop.toLowerCase()}` : ''}`}>
            {(['kater', 'poes'] as const).map((g) => (
              <button key={g} type="button" aria-pressed={geslacht === g} onClick={() => setGeslacht(g)}>
                {g === 'kater' ? 'Kater' : 'Poes'}
              </button>
            ))}
          </div>
        </div>
      </div>
      <label className="veld">
        <span>Vacht <span className="verplicht" aria-hidden="true">*</span></span>
        <input value={vacht} onChange={(e) => setVacht(e.target.value)} maxLength={60} placeholder="Bijv. zwart/wit" required />
      </label>
    </>
  );
}
