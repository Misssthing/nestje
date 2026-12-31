'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import DeelKnoppen from '@/components/DeelKnoppen';
import KopieerLink from '@/components/KopieerLink';
import { useToast } from '@/components/Toast';
import { CONFIG, metKlein } from '@/lib/config';
import { dierWoord, herplaatsingLeeftijdFout, herplaatsingNaam, isKatHerplaatsing, MAX_SAMEN, rasPaarVoor, rassenVoorKittens, samenWoord, STATUS_LABEL, vroegsteDatum, zoektThuis } from '@/lib/nest';
import { stamboomCompleet } from '@/lib/controle';
import { eerlijkVerplicht } from '@/lib/herplaatsing';
import { createClient } from '@/lib/supabase/browser';
import { vernieuwPagina } from '@/lib/vernieuw';
import type { Foto, Kitten, KittenMetFotos, Nest } from '@/lib/types';
import KittenKaart from '../KittenKaart';
import Zichtbaarheid from '../Zichtbaarheid';
import OnboardingStepper, { HERPLAATSING_STAPPEN, inVolgendProces } from '@/components/OnboardingStepper';
import HerplaatsingChecklist, { herplaatsingStappen, linkWerktMet } from './HerplaatsingChecklist';
import HerplaatsingForm from './HerplaatsingForm';
import HerplaatsingGezondheid from './HerplaatsingGezondheid';
import InteresseLijst from './InteresseLijst';

export default function HerplaatsingBeheer({
  nest: beginNest,
  kittens: beginKittens,
  email,
  eerste = false,
}: {
  nest: Nest;
  /** Eén kitten, of een paar die samen verhuizen. */
  kittens: KittenMetFotos[];
  email: string;
  /** Eerste en enige pagina op dit account: stap 2 van de korte onboarding (zie HERPLAATSING_STAPPEN). */
  eerste?: boolean;
}) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const toast = useToast();
  const [nest, setNest] = useState(beginNest);
  const [kittens, setKittens] = useState(beginKittens);
  const [origin, setOrigin] = useState(CONFIG.siteUrl);
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}/n/${nest.slug}`;

  // Iets aangepast? Dan de openbare pagina meteen laten verversen (die wordt anders tot een minuut bewaard).
  const eersteRender = useRef(true);
  useEffect(() => {
    if (eersteRender.current) {
      eersteRender.current = false;
      return;
    }
    vernieuwPagina(nest.slug);
  }, [nest, kittens]);
  const samen = kittens.length > 1;
  const stappen = herplaatsingStappen(nest, kittens);
  const linkWerkt = linkWerktMet(stappen);
  const nogTeDoen = stappen.filter((s) => s.voorOverzicht && !s.alleenOverzicht && s.id !== 'overzicht' && !s.klaar);
  const naarDelen = `/beheer/${nest.id}/promoten`;
  // Stappenbalk en de knop "Verder: je pagina delen": bij de eerste herplaatsing van een account, en
  // (sinds 17 dec 2026) ook bij een volgende, zolang die vers is (zie inVolgendProces).
  const kat = isKatHerplaatsing(nest);
  const inProces = eerste || inVolgendProces(nest);
  const linkOnline = linkWerkt || nest.controle_status === 'goedgekeurd';

  /** De titel van de pagina ("Flip" of "Flip en Floor") volgt de namen van de kittens. */
  async function werkNaamBij(lijst: KittenMetFotos[]) {
    const naam = herplaatsingNaam(lijst.map((k) => k.naam)).slice(0, 90);
    if (!naam || naam === nest.moeder_naam) return;
    const { error } = await supabase.from('nests').update({ moeder_naam: naam }).eq('id', nest.id);
    if (!error) setNest((n) => ({ ...n, moeder_naam: naam }));
  }

  async function werkKittenBij(id: string, patch: Partial<Kitten>, melding?: string) {
    const vorig = kittens;
    // Kittens die samen verhuizen hebben altijd dezelfde status: reserveer je er één, dan ook de anderen.
    const ids = patch.status && samen ? kittens.map((k) => k.id) : [id];
    const nieuw = kittens.map((k) => (ids.includes(k.id) ? { ...k, ...patch } : k));
    setKittens(nieuw);
    const { error } = await supabase.from('kittens').update(patch).in('id', ids);
    if (error) {
      setKittens(vorig);
      toast('Opslaan lukte niet');
      return;
    }
    if (patch.naam) await werkNaamBij(nieuw);
    if (melding) toast(patch.status && samen ? `${herplaatsingNaam(nieuw.map((k) => k.naam))}: ${STATUS_LABEL[patch.status].toLowerCase()}` : melding);
  }

  /** Geboortedatum van een kitten: die van het kitten zelf, of anders die van de herplaatsing. */
  const geborenOp = (k: Kitten) => k.geboortedatum || nest.geboortedatum;

  /**
   * De herplaatsing zelf (nests.geboortedatum) volgt het oudste kitten: daarop rekenen het overzicht en
   * de leeftijdsgrens. Is er nog maar één kitten, dan staat de datum weer gewoon bij Gegevens.
   */
  async function werkNestDatumBij(lijst: Kitten[]) {
    const datum = vroegsteDatum(lijst.map(geborenOp));
    if (!datum || datum === nest.geboortedatum) return true;
    const { error } = await supabase.from('nests').update({ geboortedatum: datum }).eq('id', nest.id);
    if (error) return false;
    setNest((n) => ({ ...n, geboortedatum: datum }));
    return true;
  }

  async function zetGeboortedatum(k: KittenMetFotos, datum: string) {
    const fout = herplaatsingLeeftijdFout(datum, k.naam);
    if (fout) {
      toast(fout);
      return false;
    }
    // Kittens zonder eigen datum volgen de herplaatsing. Die datum kan zo verschuiven, dus geef ze eerst
    // vast hun huidige datum mee; anders schuiven ze ongemerkt mee met een ander kitten.
    const zonder = kittens.filter((x) => x.id !== k.id && !x.geboortedatum).map((x) => x.id);
    if (zonder.length) {
      const { error } = await supabase.from('kittens').update({ geboortedatum: nest.geboortedatum }).in('id', zonder);
      if (error) {
        toast('Opslaan lukte niet');
        return false;
      }
    }
    const { error } = await supabase.from('kittens').update({ geboortedatum: datum }).eq('id', k.id);
    if (error) {
      toast('Opslaan lukte niet');
      return false;
    }
    const nieuw = kittens.map((x) =>
      x.id === k.id ? { ...x, geboortedatum: datum } : zonder.includes(x.id) ? { ...x, geboortedatum: nest.geboortedatum } : x,
    );
    setKittens(nieuw);
    if (!(await werkNestDatumBij(nieuw))) {
      toast('Opslaan lukte niet');
      return false;
    }
    toast('Geboortedatum opgeslagen');
    return true;
  }

  function zetFotos(id: string, fn: (f: Foto[]) => Foto[]) {
    setKittens((ks) => ks.map((k) => (k.id === id ? { ...k, kitten_photos: fn(k.kitten_photos) } : k)));
  }

  async function voegToe() {
    const eerste = kittens[0];
    const volgorde = kittens.length ? Math.max(...kittens.map((k) => k.volgorde)) + 1 : 0;
    const { data, error } = await supabase
      .from('kittens')
      .insert({ nest_id: nest.id, naam: `Kitten ${kittens.length + 1}`, volgorde, status: eerste?.status ?? 'vrij' })
      .select('*, kitten_photos(*)')
      .single<KittenMetFotos>();
    if (error || !data) return toast('Toevoegen lukte niet');
    setKittens((ks) => [...ks, data]);
    toast(`${kat ? 'Kat' : 'Kitten'} toegevoegd. Vul de naam, kleur en foto’s in.`);
  }

  async function verwijderKitten(k: KittenMetFotos) {
    if (!samen) return verwijderHerplaatsing();
    if (!confirm(`${k.naam} uit deze herplaatsing halen, inclusief foto's?`)) return;
    const paden = k.kitten_photos.map((f) => f.storage_path);
    if (paden.length) await supabase.storage.from(CONFIG.fotoBucket).remove(metKlein(paden));
    const { error } = await supabase.from('kittens').delete().eq('id', k.id);
    if (error) return toast('Verwijderen lukte niet');
    let rest = kittens.filter((x) => x.id !== k.id);
    // Was dit het oudste kitten, dan schuift de datum van de herplaatsing op naar het volgende. Blijft er
    // één kitten over, dan staat zijn datum voortaan weer gewoon bij Gegevens (op de herplaatsing zelf).
    // Eerst de datum bijwerken en dan pas de lijst: Gegevens wordt bij één kitten opnieuw opgebouwd en
    // moet dan meteen de goede datum laten zien.
    if (rest.every((x) => x.geboortedatum)) await werkNestDatumBij(rest);
    if (rest.length === 1 && rest[0].geboortedatum) {
      const { error: dFout } = await supabase.from('kittens').update({ geboortedatum: null }).eq('id', rest[0].id);
      if (!dFout) rest = [{ ...rest[0], geboortedatum: null }];
    }
    setKittens(rest);
    await werkNaamBij(rest);
    toast(`${k.naam} verwijderd`);
  }

  async function verwijderHerplaatsing() {
    if (!confirm(`De herplaatsing van ${nest.moeder_naam} verwijderen, inclusief foto's? Dat kan niet ongedaan worden.`)) return;
    const paden = kittens.flatMap((k) => k.kitten_photos.map((f) => f.storage_path));
    if (paden.length) await supabase.storage.from(CONFIG.fotoBucket).remove(metKlein(paden));
    const { error } = await supabase.from('nests').delete().eq('id', nest.id);
    if (error) return toast('Verwijderen lukte niet');
    router.push('/beheer');
    router.refresh();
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

      {inProces && (
        <OnboardingStepper
          huidige={2}
          stappen={[
            { label: HERPLAATSING_STAPPEN[0], href: null },
            { label: HERPLAATSING_STAPPEN[1], href: null },
            { label: HERPLAATSING_STAPPEN[2], href: linkWerkt ? naarDelen : null },
          ]}
        />
      )}

      <section className="hero">
        <span className="chip optie labelchip">Herplaatsing</span>
        <h1>{zoektThuis(nest.moeder_naam)}</h1>
        <p>{kittens[0] ? STATUS_LABEL[kittens[0].status] : ''}{samen ? ' · verhuizen samen' : ''}</p>
      </section>

      {/* Tijdens de onboarding staat het delen in een eigen stap (Delen), net als bij een eerste nestje.
          Ook bij een volgende herplaatsing zolang de stappenbalk staat. Daarna alleen als de link al werkt (of Nestje hem heeft goedgekeurd, zie nestje_vrijgegeven). */}
      {!inProces && !linkOnline && (
        <section className="linkkaart" aria-label="Je openbare pagina">
          <span className="hint" style={{ margin: 0 }}>Je pagina voor kopers</span>
          <p style={{ margin: '6px 0 0' }}>
            Je link werkt zodra de stappen met een ster hieronder klaar zijn. Daarna kun je hem hier kopiëren en delen.
          </p>
        </section>
      )}
      {!inProces && linkOnline && (
      <section className="linkkaart" aria-label="Je openbare pagina">
        <span className="hint" style={{ margin: 0 }}>Je pagina voor kopers</span>
        <code>{url.replace(/^https?:\/\//, '')}</code>
        <div className="actions">
          <KopieerLink url={url} className="btn primary" />
          <a className="btn ghost" href={`/n/${nest.slug}`} target="_blank" rel="noopener">
            Bekijk pagina
          </a>
        </div>
        {!nest.whatsapp_nummer && (
          <p className="fout">Vul je WhatsApp-nummer in bij Gegevens, anders kunnen kopers je niet bereiken.</p>
        )}
        <p className="hint" style={{ margin: '14px 0 8px' }}>Ook delen via</p>
        <DeelKnoppen url={url} deelTekst={`Kijk eens, ${zoektThuis(nest.moeder_naam)} op Nestje:`} kopieren={false} />
        <p className="hint" style={{ margin: '10px 0 0' }}>
          👁 {nest.weergaven ? `${nest.weergaven} keer bekeken` : 'Nog niet bekeken'}
        </p>
      </section>
      )}
      {inProces && (
        <p className="hint" style={{ marginTop: 0 }}>
          Vul hieronder alles in. Zijn de onderdelen met een ster klaar, dan werkt je pagina en ga je onderaan verder naar
          Delen.
        </p>
      )}

      <HerplaatsingChecklist
        nest={nest}
        kittens={kittens}
        supabase={supabase}
        onNest={(patch) => setNest((n) => ({ ...n, ...patch }))}
      />

      <HerplaatsingForm
        // Opnieuw opbouwen als het aantal van één naar meer gaat (of terug): het datumveld verhuist dan.
        key={samen ? 'samen' : 'los'}
        nest={nest}
        supabase={supabase}
        onOpgeslagen={setNest}
        openStandaard={!nest.woonplaats || !nest.moeder_ras}
        aantal={kittens.length}
      />

      <Zichtbaarheid nest={nest} supabase={supabase} onNest={(patch) => setNest((n) => ({ ...n, ...patch }))} />

      <HerplaatsingGezondheid aantal={kittens.length} nest={nest} supabase={supabase} onNest={(patch) => setNest((n) => ({ ...n, ...patch }))} />

      <h2 className="kop2" id="sectie-kitten">{(() => { const w = dierWoord(kat, kittens.length); return w.charAt(0).toUpperCase() + w.slice(1); })()}</h2>
      {samen && (
        <p className="hint" style={{ marginTop: -4 }}>
          Deze {dierWoord(kat, 2)} verhuizen samen. Zet je er één op Optie, Gereserveerd of Verhuisd, dan {kittens.length > 2 ? 'gaan de anderen' : 'gaat de ander'} vanzelf mee. De
          prijs voor {samenWoord(kittens.length)} samen staat bij Gegevens.
        </p>
      )}
      <div className="lijst">
        {kittens.map((k, i) => (
          <KittenKaart
            key={k.id}
            kitten={k}
            nestId={nest.id}
            nestSlug={nest.slug}
            supabase={supabase}
            eerste={i === 0}
            laatste={i === kittens.length - 1}
            onWijzig={(patch, melding) => werkKittenBij(k.id, patch, melding)}
            onFotos={(fn) => zetFotos(k.id, fn)}
            onVerwijder={() => verwijderKitten(k)}
            onVerplaats={() => {}}
            magVerhuizen
            herplaatsing
            kat={kat}
            toonStory={!inProces}
            eerlijk={{ verplicht: eerlijkVerplicht(nest) }}
            rasKeuze={kittens.length > 1 ? rasPaarVoor(rassenVoorKittens(nest, nest.stamboom === true && stamboomCompleet(nest))) : null}
            {...(samen ? { geboortedatum: geborenOp(k), onGeboortedatum: (d: string) => zetGeboortedatum(k, d) } : {})}
          />
        ))}
      </div>
      {/* Grijs onderaan het overzicht: alleen na goedkeuring en als de herplaatsing blijft bestaan (openbare_overzicht_alles). */}
      {nest.controle_status === 'goedgekeurd' && nest.in_overzicht && (
        <p>
          <strong>{samen ? 'Hebben ze een nieuw thuis?' : `Heeft ${kittens[0]?.naam ?? nest.moeder_naam} een nieuw thuis?`}</strong> Zet de
          status op “Verhuisd”. De pagina blijft dan nog een tijdje grijs in het overzicht staan. Je hoeft niets te verwijderen.
        </p>
      )}
      {kittens.length < MAX_SAMEN && (
        <div className="actions">
          <button className="btn ghost" onClick={voegToe}>{kat ? '+ Kat die samen verhuist' : '+ Kitten dat samen verhuist'}</button>
        </div>
      )}
      <p className="hint" style={{ marginTop: samen ? -4 : 8 }}>
        {samen
          ? `“${kat ? 'Kat' : 'Kitten'} verwijderen” haalt alleen ${kat ? 'die kat' : 'dat kitten'} uit deze herplaatsing.`
          : `Moet ${kat ? 'deze kat' : 'dit kitten'} samen met ${kat ? 'een andere kat' : 'een ander kitten'} verhuizen, bijvoorbeeld een broertje of zusje? Voeg ${kat ? 'die' : 'dat'} dan hierboven toe. Mogen ze ook los weg, maak dan liever aparte herplaatsingen. “${kat ? 'Kat' : 'Kitten'} verwijderen” verwijdert de hele herplaatsing.`}
      </p>
      {inProces && (
        <section className="panel" aria-label="Verder naar delen" style={{ marginTop: 22 }}>
          {linkWerkt ? (
            <>
              <p style={{ marginTop: 0 }}>
                <strong>Je pagina werkt!</strong> Nu het belangrijkste: je link delen, want daar komen de meeste kopers vandaan.
              </p>
              <a className="btn groen" href={naarDelen}>Verder: je pagina delen →</a>
            </>
          ) : (
            <>
              <p style={{ marginTop: 0 }}>
                <strong>Nog even invullen:</strong> {nogTeDoen.map((s) => s.tekst.charAt(0).toLowerCase() + s.tekst.slice(1)).join(', ')}. Daarna werkt je
                pagina en ga je verder naar Delen.
              </p>
              <button className="btn groen" disabled>Verder: je pagina delen →</button>
            </>
          )}
        </section>
      )}
      <InteresseLijst nestId={nest.id} naam={nest.moeder_naam} />
      <p className="hint" style={{ marginBottom: 0 }}>Ingelogd als {email}</p>
    </main>
  );
}
