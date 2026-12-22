'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { HERPLAATSING_REDENEN } from '@/lib/herplaatsing';
import { HERPLAATSING_MIN_WEKEN, herplaatsingLeeftijdFout, herplaatsingNaam, MAX_SAMEN, vroegsteDatum, nestjeMelding, samenWoord, netjesRas, normaliseerNummer, RASSEN, toonNummer, vraagtStamboom } from '@/lib/nest';
import { createClient } from '@/lib/supabase/browser';
import PostcodeVeld, { type AdresWaarde } from '@/components/PostcodeVeld';
import RasInput from '@/components/RasInput';
import OnboardingStepper, { HERPLAATSING_STAPPEN } from '@/components/OnboardingStepper';
import { GERESERVEERD, maakSlug } from '@/lib/profielSlug';

const VERHUISLEEFTIJD_WEKEN = HERPLAATSING_MIN_WEKEN;

/**
 * Profiel met alleen een naam, voor wie Nestje begint met een herplaatsing: die naam staat dan op de
 * pagina, zodat kopers zien bij wie het kitten woont. De link (slug) maken we zelf uit de naam; bij een
 * nestje kies je die in stap 1, maar voor één herplaatsing is dat een overbodige vraag.
 */
async function maakProfiel(supabase: ReturnType<typeof createClient>, naam: string) {
  const basis = maakSlug(naam).slice(0, 34);
  const bruikbaar = /^[a-z0-9][a-z0-9-]{2,39}$/.test(basis) && !GERESERVEERD.has(basis);
  for (let poging = 0; poging < 4; poging++) {
    const extra = Math.random().toString(36).slice(2, 6);
    const slug = bruikbaar && poging === 0 ? basis : `${basis || 'thuis'}-${extra}`.replace(/^-+/, '');
    const { error } = await supabase.from('profielen').upsert({ slug, naam, zichtbaar: true }, { onConflict: 'owner_id' });
    if (!error) return true;
    if (error.code !== '23505') return false; // alleen bij een bezette link opnieuw proberen
  }
  return false;
}

export default function NieuwHerplaatsing({ eerste = false, heeftProfiel = true }: { eerste?: boolean; heeftProfiel?: boolean }) {
  const router = useRouter();
  const [verkoperNaam, setVerkoperNaam] = useState('');
  // Meerdere kittens die samen moeten verhuizen (bijv. broertjes en zusjes): één herplaatsing, één prijs.
  const [kittens, setKittens] = useState<KittenInvoer[]>([leegKitten()]);
  const samen = kittens.length > 1;
  const wijzigKitten = (i: number, deel: Partial<KittenInvoer>) =>
    setKittens((ks) => ks.map((k, j) => (j === i ? { ...k, ...deel } : k)));
  const zetAantal = (n: number) =>
    setKittens((ks) => (n <= ks.length ? ks.slice(0, n) : [...ks, ...Array.from({ length: n - ks.length }, leegKitten)]));
  const [ras, setRas] = useState('');
  const [stamboom, setStamboom] = useState(false);
  const [adres, setAdres] = useState<AdresWaarde>({ postcode: '', huisnummer: '', woonplaats: '', provincie: '', lat: null, lng: null });
  const [geboortedatum, setGeboortedatum] = useState('');
  // Kittens die samen verhuizen zijn niet altijd broertjes en zusjes uit één worp: dan per kitten een datum.
  const [verschillend, setVerschillend] = useState(false);
  const perKitten = samen && verschillend;
  const [whatsapp, setWhatsapp] = useState('');
  const [prijs, setPrijs] = useState('');
  const [prijsOverleg, setPrijsOverleg] = useState(false);
  const [richtprijs, setRichtprijs] = useState('');
  const [verhaal, setVerhaal] = useState('');
  const [reden, setReden] = useState('');
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState('');
  const vandaag = new Date().toISOString().slice(0, 10);

  async function maak(e: React.FormEvent) {
    e.preventDefault();
    for (const [i, k] of kittens.entries()) {
      const welk = samen ? `het ${RANG[i]} kitten` : 'de kitten';
      if (!k.naam.trim()) return setFout(`Vul de naam van ${welk} in.`);
      if (!k.vacht.trim()) return setFout(`Vul de vacht van ${welk} in, bijvoorbeeld zwart/wit.`);
    }
    if (!heeftProfiel && !verkoperNaam.trim())
      return setFout('Vul je naam in, of de naam van je cattery of opvang. Die zien kopers op je pagina.');
    if (!ras.trim()) return setFout('Vul het ras in. Is het een gewone huiskat, vul dan “Huiskat” in.');
    if (perKitten) {
      for (const k of kittens) {
        if (!k.geboortedatum) return setFout(`Vul de (geschatte) geboortedatum van ${k.naam.trim()} in.`);
        const leeftijdFout = herplaatsingLeeftijdFout(k.geboortedatum, k.naam.trim());
        if (leeftijdFout) return setFout(leeftijdFout);
      }
    } else {
      if (!geboortedatum) return setFout('Vul de (geschatte) geboortedatum in.');
      const leeftijdFout = herplaatsingLeeftijdFout(geboortedatum, samen ? 'een van de kittens' : 'dit kitten');
      if (leeftijdFout) return setFout(leeftijdFout);
    }
    // Geen blokkade meer op een "echte" rasnaam zonder stamboom (zie NestForm): zonder stamboom is
    // dit gewoon de eigen inschatting van de verkoper, en verschijnt met het label "Zonder stamboom".
    const nummer = whatsapp.trim() ? normaliseerNummer(whatsapp) : null;
    if (whatsapp.trim() && !nummer) return setFout('Dit WhatsApp-nummer klopt niet. Gebruik bijvoorbeeld 06 12345678.');
    const prijsGetal = !prijsOverleg && prijs.trim() ? Number(prijs.replace(',', '.')) : null;
    if (!prijsOverleg && prijs.trim() && (Number.isNaN(prijsGetal) || (prijsGetal ?? 0) < 0))
      return setFout('Vul een geldige prijs in, of kies “In overleg”.');
    if (!prijsOverleg && prijsGetal === 0)
      return setFout('Gratis herplaatsen kan niet op Nestje. Vraag een kleine vergoeding, of kies “In overleg”.');
    const richtGetal = prijsOverleg && richtprijs.trim() ? Number(richtprijs.replace(',', '.')) : null;
    if (prijsOverleg && richtprijs.trim() && (Number.isNaN(richtGetal) || (richtGetal ?? 0) < 0))
      return setFout('Vul bij “Wat vraag je ongeveer?” een geldig bedrag in.');

    setBezig(true);
    setFout('');
    const supabase = createClient();
    if (!heeftProfiel && !(await maakProfiel(supabase, verkoperNaam.trim()))) {
      setBezig(false);
      setFout('Je naam opslaan lukte niet. Probeer het opnieuw.');
      return;
    }
    const { data: nest, error } = await supabase
      .from('nests')
      .insert({
        moeder_naam: herplaatsingNaam(kittens.map((k) => k.naam)),
        // Mét stamboom de bevestigde rasnaam, zonder stamboom alleen de veilige "Huiskat" (de echte
        // inschatting staat dan in vermoedelijk_ras) — zelfde aanpak als bij een gewoon nestje.
        moeder_ras: stamboom ? netjesRas(ras) : ras.trim() ? 'Huiskat' : null,
        vermoedelijk_ras: stamboom ? null : netjesRas(ras),
        stamboom: ras.trim() ? stamboom : null,
        postcode: adres.postcode.trim() || null,
        huisnummer: adres.huisnummer.trim() || null,
        woonplaats: adres.woonplaats.trim() || null,
        provincie: adres.provincie.trim() || null,
        lat: adres.lat,
        lng: adres.lng,
        // Verschillende geboortedata: de herplaatsing zelf krijgt die van het oudste kitten.
        geboortedatum: perKitten ? vroegsteDatum(kittens.map((k) => k.geboortedatum)) : geboortedatum,
        verhuisleeftijd_weken: VERHUISLEEFTIJD_WEKEN,
        soort: 'herplaatsing',
        prijs: prijsGetal,
        prijs_overleg: prijsOverleg,
        richtprijs: richtGetal,
        herplaatsing_verhaal: verhaal.trim() || null,
        herplaatsing_reden: reden || null,
        whatsapp_nummer: nummer,
      })
      .select('id')
      .single<{ id: string }>();

    if (error || !nest) {
      setBezig(false);
      setFout(nestjeMelding(error, 'Aanmaken lukte niet. Probeer het opnieuw.'));
      return;
    }

    const { error: kFout } = await supabase.from('kittens').insert(
      kittens.map((k, i) => ({
        nest_id: nest.id,
        naam: k.naam.trim(),
        geslacht: k.geslacht || null,
        vacht: k.vacht.trim() || null,
        volgorde: i,
        geboortedatum: perKitten ? k.geboortedatum : null,
      })),
    );
    if (kFout) {
      setBezig(false);
      setFout('Het kitten zelf aanmaken lukte niet. Probeer het opnieuw via Gegevens op de volgende pagina.');
    }
    router.push(`/beheer/${nest.id}`);
  }

  return (
    <main className="wrap breed">
      <div className="bar">
        <a className="brand" href="/beheer">{eerste ? '← Terug' : '← Je nestjes'}</a>
        <div style={{ display: 'flex', gap: 8 }}>
          <a className="btn ghost klein" href="/hulp">Hulp</a>
          <form action="/auth/uitloggen" method="post">
            <button className="btn ghost klein">Uitloggen</button>
          </form>
        </div>
      </div>
      {/* Altijd, ook bij een volgende herplaatsing (17 dec 2026), net als NieuwNestje met VOLGEND_STAPPEN. */}
      <OnboardingStepper
        huidige={1}
        stappen={HERPLAATSING_STAPPEN.map((label) => ({ label, href: null }))}
      />
      <section className="hero">
        <h1>Kitten of kat herplaatsen</h1>
        <p>
          Voor een kitten of volwassen kat die (opnieuw) een nieuw thuis zoekt, of een paar die samen moeten verhuizen. Geen nieuwe
          worp, dus geen aftelling en geen foto van de moeder nodig. Vul je een ras in zonder stamboom, dan is dat je
          eigen inschatting en verschijnt het met het label “Zonder stamboom”. Foto&apos;s en gezondheidsgegevens vul je
          na het aanmaken aan. Voordat de herplaatsing in het overzicht komt, bekijken we hem eerst even.
        </p>
      </section>
      <form className="panel" onSubmit={maak}>
        {!heeftProfiel && (
          <label className="veld">
            <span>Jouw naam, of de naam van je cattery of opvang <span className="verplicht" aria-hidden="true">*</span></span>
            <input
              value={verkoperNaam}
              onChange={(e) => setVerkoperNaam(e.target.value)}
              maxLength={80}
              placeholder="Bijvoorbeeld Sanne, of Stichting Kattenthuis"
              autoComplete="given-name"
              required
            />
            <p className="hint">Komt op je pagina te staan, zodat kopers zien bij wie het kitten of de kat woont. Je voornaam is genoeg.</p>
          </label>
        )}
        <div className="veld">
          <span>Hoeveel kittens of katten?</span>
          <div className="seg" role="group" aria-label="Hoeveel kittens of katten">
            {Array.from({ length: MAX_SAMEN }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" aria-pressed={kittens.length === n} onClick={() => zetAantal(n)}>
                {n === 1 ? 'Eén' : n}
              </button>
            ))}
          </div>
          {!samen && <p className="hint">Moeten er een paar kittens of katten samen verhuizen? Kies dan hoeveel.</p>}
          {samen && (
            <p className="hint">
              Ze verhuizen samen, bijvoorbeeld broertjes en zusjes of twee katten die aan elkaar gehecht zijn. Ze komen op één pagina,
              met één prijs voor {samenWoord(kittens.length)}. Mogen ze ook los weg? Maak dan liever aparte herplaatsingen.
            </p>
          )}
        </div>
        {kittens.map((k, i) => (
          <KittenVelden
            key={i}
            kop={samen ? `${RANG[i].charAt(0).toUpperCase()}${RANG[i].slice(1)} kitten of kat` : null}
            naam={k.naam} setNaam={(v) => wijzigKitten(i, { naam: v })}
            geslacht={k.geslacht} setGeslacht={(v) => wijzigKitten(i, { geslacht: v })}
            vacht={k.vacht} setVacht={(v) => wijzigKitten(i, { vacht: v })}
          />
        ))}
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
            <span>{samen ? 'Ze hebben een stamboom (pedigree)' : 'Heeft een stamboom (pedigree)'}</span>
          </label>
        )}
        {perKitten ? (
          <div className="veld">
            <span>Geboren op, of ongeveer</span>
            {kittens.map((k, i) => (
              <label key={i} className="row" style={{ alignItems: 'center', gap: 10, marginTop: i ? 6 : 0 }}>
                <span style={{ minWidth: 90 }}>{k.naam.trim() || `${RANG[i].charAt(0).toUpperCase()}${RANG[i].slice(1)} kitten`}</span>
                <input
                  type="date"
                  value={k.geboortedatum}
                  max={vandaag}
                  onChange={(e) => wijzigKitten(i, { geboortedatum: e.target.value })}
                  required
                />
              </label>
            ))}
          </div>
        ) : (
          <label className="veld">
            <span>Geboren op, of ongeveer</span>
            <input type="date" value={geboortedatum} max={vandaag} onChange={(e) => setGeboortedatum(e.target.value)} required />
          </label>
        )}
        {samen && (
          <label className="vink" style={{ marginTop: -4 }}>
            <input
              type="checkbox"
              checked={verschillend}
              onChange={(e) => {
                const aan = e.target.checked;
                setVerschillend(aan);
                // Al een datum ingevuld? Die alvast bij elk kitten zetten, dan hoef je alleen de afwijkende aan te passen.
                if (aan && geboortedatum) setKittens((ks) => ks.map((k) => ({ ...k, geboortedatum: k.geboortedatum || geboortedatum })));
                if (!aan && !geboortedatum) setGeboortedatum(vroegsteDatum(kittens.map((k) => k.geboortedatum)));
              }}
            />
            <span>Ze zijn niet op dezelfde dag geboren</span>
          </label>
        )}
        <p className="hint" style={{ marginTop: samen ? 0 : -6 }}>
          {samen ? 'Elk kitten moet' : 'Een kitten moet'} al minstens {VERHUISLEEFTIJD_WEKEN} weken oud zijn. Volwassen katten kunnen ook. Weet je de geboortedatum niet precies? Een schatting is goed.
        </p>
        <PostcodeVeld waarde={adres} onChange={setAdres} />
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
          <span>{samen ? `Prijs voor ${samenWoord(kittens.length)} samen` : 'Prijs'}</span>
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
          {!prijsOverleg && <p className="hint">Een redelijke vergoeding, geen verkoop. Gratis kan niet.</p>}
        </div>
        {prijsOverleg && (
          <label className="veld">
            <span>Wat vraag je ongeveer?</span>
            <input inputMode="decimal" value={richtprijs} onChange={(e) => setRichtprijs(e.target.value)} placeholder="In euro's" style={{ maxWidth: 200 }} />
            <p className="hint">Alleen Nestje ziet dit bedrag, kopers zien “Prijs in overleg”. Zo kunnen we zien of het om een redelijke vergoeding gaat.</p>
          </label>
        )}
        <label className="veld">
          <span>{samen ? 'Waarom zoeken ze' : 'Waarom zoekt hij of zij'} een nieuw thuis?</span>
          <select value={reden} onChange={(e) => setReden(e.target.value)} style={{ maxWidth: 420 }}>
            <option value="">Kies een reden</option>
            {HERPLAATSING_REDENEN.map(([w, label]) => (
              <option key={w} value={w}>{label}</option>
            ))}
          </select>
        </label>
        <label className="veld">
          <span>Vertel er iets meer over</span>
          <textarea
            value={verhaal}
            onChange={(e) => setVerhaal(e.target.value)}
            maxLength={4000}
            rows={5}
            placeholder="Bijv. “Flip is 8 maanden oud en superlief, maar onze andere kat kan niet met hem overweg. Hij is op zoek naar een rustig huis zonder andere katten.”"
          />
          <p className="hint">
            Er is geen goede of foute reden. Hoe eerlijker je het vertelt, hoe beter de nieuwe plek past. Mag je ook later
            invullen, maar het is nodig voor het overzicht.
          </p>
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

type KittenInvoer = { naam: string; geslacht: 'kater' | 'poes' | ''; vacht: string; geboortedatum: string };
const leegKitten = (): KittenInvoer => ({ naam: '', geslacht: '', vacht: '', geboortedatum: '' });
const RANG = ['eerste', 'tweede', 'derde', 'vierde'];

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
