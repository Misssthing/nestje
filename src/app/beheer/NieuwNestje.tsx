'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CONFIG } from '@/lib/config';
import { aanmaakFout, GEEN_ANTWOORD, MAX_DAGEN_VOORUIT, metTimeout, toonNummer } from '@/lib/nest';
import { createClient } from '@/lib/supabase/browser';
import OnboardingStepper, { ONBOARDING_STAPPEN, VOLGEND_STAPPEN } from '@/components/OnboardingStepper';
import PostcodeVeld, { metWoonplaats, type AdresWaarde } from '@/components/PostcodeVeld';
import { maakSlug } from '@/lib/profielSlug';

type Props = {
  eerste?: boolean;
  profielNaam?: string | null;
  /** Nummer uit het catteryprofiel of het vorige nestje; komt meteen op het nieuwe nestje. */
  whatsapp?: string | null;
};

export default function NieuwNestje({ eerste = false, profielNaam = null, whatsapp = null }: Props) {
  const router = useRouter();
  const [moeder, setMoeder] = useState('');
  const [geboren, setGeboren] = useState('');
  const [adres, setAdres] = useState<AdresWaarde>({ postcode: '', huisnummer: '', woonplaats: '', provincie: '', lat: null, lng: null });
  const [aantal, setAantal] = useState(4);
  const [soort, setSoort] = useState<'eigen' | 'vondeling'>('eigen');
  // Val-terug voor wie hier komt zonder al een profiel te hebben (bijv. eerst een kitten
  // herplaatst, of deze pagina rechtstreeks geopend): dan staat er nog geen naam, en moet die
  // hier alsnog gevraagd worden — anders is er nergens meer een plek om 'm in te vullen.
  const [naamInvoer, setNaamInvoer] = useState('');
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState('');
  const uiterlijk = new Date(Date.now() + MAX_DAGEN_VOORUIT * 864e5).toISOString().slice(0, 10);

  async function maak(e: React.FormEvent) {
    e.preventDefault();
    const eigenNaam = profielNaam?.trim() || naamInvoer.trim();
    if (!profielNaam && !naamInvoer.trim()) return setFout('Vul je naam in.');
    setBezig(true);
    setFout('');
    const supabase = createClient();
    try {
      const plek = await metWoonplaats(adres);
      if (!profielNaam && naamInvoer.trim()) {
        // Best-effort: ook meteen het profiel aanmaken, zodat "Over jou" (stap 4) al een naam en link
        // heeft. "slug" moet uniek zijn in de hele database (zie profielen-tabel) — zonder staartje zou
        // dit bij een naam die (verschoond tot webadres) al door iemand anders gebruikt wordt, stil
        // mislukken: geen foutmelding, en gewoon geen profiel/link voor deze verkoper. Daarom hier altijd
        // een kort willekeurig staartje, zodat een botsing vrijwel nooit voorkomt. Lukt het alsnog niet
        // (extreem zeldzaam), dan gaat het aanmaken van het nestje hieronder gewoon door — de verkoper
        // kan de naam en link altijd nog navullen bij "Over jou", inclusief een nettere eigen link.
        const basisSlug = `${maakSlug(naamInvoer) || 'verkoper'}-${Math.random().toString(36).slice(2, 7)}`;
        await metTimeout(
          supabase.from('profielen').upsert({ slug: basisSlug, naam: naamInvoer.trim() }, { onConflict: 'owner_id' }),
        );
      }
      const { data: nest, error } = await metTimeout(supabase
        .from('nests')
        .insert({
          moeder_naam: moeder.trim(),
          geboortedatum: geboren,
          verkoper_naam: eigenNaam || null,
          whatsapp_nummer: whatsapp,
          postcode: plek.postcode.trim() || null,
          huisnummer: plek.huisnummer.trim() || null,
          woonplaats: plek.woonplaats.trim() || null,
          provincie: plek.provincie.trim() || null,
          lat: plek.lat,
          lng: plek.lng,
          verhuisleeftijd_weken: CONFIG.standaardVerhuisleeftijd,
          soort,
          // Standaard alvast "Huiskat" invullen (bij een gewoon nestje): zonder dit blijft het Ras-veld
          // op de lege "Kies…" staan als een verkoper het nooit expliciet aanklikt (er is geen
          // "Opslaan"-knop die dat afdwingt), en zonder ras verschijnt een nestje niet in het overzicht.
          moeder_ras: soort === 'eigen' ? 'Huiskat' : null,
        })
        .select('id')
        .single<{ id: string }>());

      if (error || !nest) {
        setBezig(false);
        setFout(aanmaakFout(error));
        return;
      }

      if (aantal > 0) {
        await supabase.from('kittens').insert(
          Array.from({ length: aantal }, (_, i) => ({
            nest_id: nest.id,
            naam: `Kitten ${i + 1}`,
            volgorde: i,
          })),
        );
      }
      router.push(`/beheer/${nest.id}`);
    } catch {
      setBezig(false);
      setFout(GEEN_ANTWOORD);
    }
  }

  return (
    <main className="wrap breed">
      <div className="bar">
        {eerste ? <span className="brand">Nestje</span> : <a className="brand" href="/beheer">← Je nestjes</a>}
        <div style={{ display: 'flex', gap: 8 }}>
          <a className="btn ghost klein" href="/hulp">Hulp</a>
          <form action="/auth/uitloggen" method="post">
            <button className="btn ghost klein">Uitloggen</button>
          </form>
        </div>
      </div>
      {eerste && (
        <OnboardingStepper
          huidige={2}
          stappen={[
            { label: ONBOARDING_STAPPEN[0], href: '/beheer' },
            { label: ONBOARDING_STAPPEN[1], href: null },
            { label: ONBOARDING_STAPPEN[2], href: null },
            { label: ONBOARDING_STAPPEN[3], href: null },
            { label: ONBOARDING_STAPPEN[4], href: null },
          ]}
        />
      )}
      {!eerste && (
        <OnboardingStepper huidige={1} stappen={VOLGEND_STAPPEN.map((label) => ({ label, href: null }))} />
      )}

      <section className="hero">
        <h1>{eerste ? 'Je nestje aanmaken' : 'Nieuw nestje'}</h1>
        <p>
          Begin met een paar gegevens. Daarna maak je je nestjespagina compleet met foto&apos;s, een omschrijving van je
          nestje en gezondheidsgegevens. Zijn de verplichte stappen klaar, dan kun je je eigen link delen. Hebben wij je
          nestje bekeken, dan komt het ook in het overzicht op Nestje.
        </p>
      </section>
      <form className="panel" onSubmit={maak}>
        {!profielNaam && (
          <label className="veld">
            <span>Jouw naam <span className="verplicht" aria-hidden="true">*</span></span>
            <input value={naamInvoer} onChange={(e) => setNaamInvoer(e.target.value)} maxLength={80} required />
            <p className="hint">Komt op al je nestjespagina's te staan. Volgende keer hoeven we dit niet meer te vragen.</p>
          </label>
        )}
        <div className="veld">
          <span>Soort nestje</span>
          <div className="seg" role="group" aria-label="Soort nestje">
            <button type="button" aria-pressed={soort === 'eigen'} onClick={() => setSoort('eigen')}>Eigen poes</button>
            <button type="button" aria-pressed={soort === 'vondeling'} onClick={() => setSoort('vondeling')}>Vondelingen</button>
          </div>
        </div>
        <label className="veld">
          <span>{soort === 'vondeling' ? 'Naam voor het nestje' : 'Naam van de moeder'} <span className="verplicht" aria-hidden="true">*</span></span>
          <input value={moeder} onChange={(e) => setMoeder(e.target.value)} maxLength={60} required />
          {soort === 'vondeling' && (
            <p className="hint">Bijvoorbeeld “de vondelingetjes”. Je pagina heet dan “Het nestje van de vondelingetjes”.</p>
          )}
        </label>
        <div className="row stapel">
          <label className="veld">
            <span>Kittens geboren op, of uitgerekende datum <span className="verplicht" aria-hidden="true">*</span></span>
            <input type="date" value={geboren} max={uiterlijk} onChange={(e) => setGeboren(e.target.value)} required />
            <p className="hint">Zijn de kittens er nog niet? Vul de uitgerekende datum in, dan telt je pagina af tot de geboorte.</p>
          </label>
          <label className="veld">
            <span>Aantal kittens</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={12}
              value={aantal}
              onChange={(e) => setAantal(Math.max(0, Math.min(12, Number(e.target.value) || 0)))}
            />
          </label>
        </div>
        <PostcodeVeld waarde={adres} onChange={setAdres} />
        {whatsapp && (
          <p className="hint">Je WhatsApp-nummer ({toonNummer(whatsapp)}) nemen we over. Aanpassen kan straks bij de gegevens van je nestje.</p>
        )}
        <p className="afspraak-noot">
          <span aria-hidden="true">✓</span>
          <span>
            Op Nestje verhuizen kittens vanaf 12 weken, met duidelijke afspraken tussen jou en de koper. Zo weet iedereen
            waar hij aan toe is. Meer in de <a href="/huisregels">huisregels</a>.
          </span>
        </p>
        {fout && <p className="fout">{fout}</p>}
        <button className="btn groen" disabled={bezig}>
          {bezig ? 'Bezig…' : 'Nestje aanmaken'}
        </button>
      </form>
    </main>
  );
}
