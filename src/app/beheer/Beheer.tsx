'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import Aftelling from '@/components/Aftelling';
import DeelKnoppen from '@/components/DeelKnoppen';
import FotoBeheer from '@/components/FotoBeheer';
import KopieerLink from '@/components/KopieerLink';
import OuderFoto from '@/components/OuderFoto';
import { useToast } from '@/components/Toast';
import { CONFIG, metKlein } from '@/lib/config';
import { stamboomCompleet, stamboomMist, stappen, type Stap } from '@/lib/controle';
import { aantalKittens, datumISONL, geboorteMarge, herplaatsingNaam, metTimeout, rasPaarVoor, rassenVoorKittens, samenGroep, STATUS_LABEL } from '@/lib/nest';
import { createClient } from '@/lib/supabase/browser';
import { vernieuwPagina } from '@/lib/vernieuw';
import type { Foto, Kitten, KittenMetFotos, Nest, NestFoto, Profiel, SamenSoort } from '@/lib/types';
import OnboardingStepper, { inVolgendProces, ONBOARDING_STAPPEN, VOLGEND_STAPPEN } from '@/components/OnboardingStepper';
import Checklist, { ganaar } from './Checklist';
import GezondheidPaneel from './GezondheidPaneel';
import Zichtbaarheid from './Zichtbaarheid';
import { magVerhuizen } from '@/lib/vertrouwen';
import { herplaatsKitten } from './herplaatsing/acties';
import KittenKaart from './KittenKaart';
import NestForm from './NestForm';
import type { CatteryBekend } from '@/lib/cattery';

const sorteer = (k: KittenMetFotos[]) =>
  [...k]
    .sort((a, b) => a.volgorde - b.volgorde)
    .map((x) => ({ ...x, kitten_photos: [...x.kitten_photos].sort((a, b) => a.volgorde - b.volgorde) }));

export default function Beheer({
  nest: beginNest,
  nestFotos: beginNestFotos,
  kittens: beginKittens,
  email,
  profiel = null,
  eersteNestje,
  catteryBekend,
}: {
  /** Al bekende catterygegevens van deze verkoper, om bij een stamboom vooraf in te vullen. */
  catteryBekend: CatteryBekend;
  nest: Nest;
  nestFotos: NestFoto[];
  kittens: KittenMetFotos[];
  email: string;
  profiel?: Profiel | null;
  eersteNestje: boolean;
}) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const toast = useToast();
  const [nest, setNest] = useState(beginNest);
  const [kittens, setKittens] = useState(() => sorteer(beginKittens));
  const [nestFotos, setNestFotos] = useState(beginNestFotos);
  const [herplaatsenBezig, setHerplaatsenBezig] = useState<string | null>(null);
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
  }, [nest, kittens, nestFotos]);

  // Kom je hier binnen via een bewerk-icoontje op de openbare pagina (#sectie-...)? Open dan
  // eventueel ingeklapte details en scroll er direct naartoe, net als de Checklist dat doet.
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash.startsWith('sectie-')) return;
    const el = document.getElementById(hash);
    if (!el) return;
    const details = el.matches('details') ? (el as HTMLDetailsElement) : el.querySelector('details');
    if (details) details.open = true;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  async function werkKittenBij(id: string, patch: Partial<Kitten>, melding?: string) {
    const vorig = kittens;
    // Kittens die alleen samen verhuizen hebben altijd dezelfde status: reserveer je er één, dan ook de rest.
    const kitten = kittens.find((k) => k.id === id);
    const g = patch.status && kitten ? samenGroep(kitten, kittens) : null;
    const groep = g?.soort === 'alleen' ? g.groep : null;
    const ids = groep ? groep.map((k) => k.id) : [id];
    setKittens((ks) => ks.map((k) => (ids.includes(k.id) ? { ...k, ...patch } : k)));
    let error: { message?: string } | null = null;
    try {
      ({ error } = await metTimeout(supabase.from('kittens').update(patch).in('id', ids)));
    } catch (e) {
      error = e instanceof Error ? e : new Error('Opslaan lukte niet.');
    }
    if (error) {
      setKittens(vorig);
      toast('Opslaan lukte niet');
    } else if (groep && patch.status) toast(`${herplaatsingNaam(groep.map((k) => k.naam))}: ${STATUS_LABEL[patch.status].toLowerCase()}`);
    else if (melding) toast(melding);
  }

  /** "Verhuist samen met": groepjes opslaan (alle wijzigingen in één keer terug als er iets misgaat). */
  async function bewaarSamen(wijzigingen: { id: string; samen_groep: string | null; samen_soort: SamenSoort | null }[], melding: string) {
    const vorig = kittens;
    setKittens((ks) =>
      ks.map((k) => {
        const w = wijzigingen.find((x) => x.id === k.id);
        return w ? { ...k, samen_groep: w.samen_groep, samen_soort: w.samen_soort } : k;
      }),
    );
    let mislukt = false;
    try {
      const resultaten = await metTimeout(
        Promise.all(
          wijzigingen.map((w) => supabase.from('kittens').update({ samen_groep: w.samen_groep, samen_soort: w.samen_soort }).eq('id', w.id)),
        ),
      );
      mislukt = resultaten.some((r) => r.error);
    } catch {
      mislukt = true;
    }
    if (mislukt) {
      setKittens(vorig);
      toast('Opslaan lukte niet');
    } else toast(melding);
  }

  const groepVan = (k: KittenMetFotos) => (k.samen_groep ? kittens.filter((x) => x.samen_groep === k.samen_groep) : [k]);
  const zelfdeStatus = (lijst: KittenMetFotos[]) => new Set(lijst.map((k) => k.status)).size <= 1;

  function koppel(a: KittenMetFotos, andereId: string, aan: boolean) {
    const b = kittens.find((k) => k.id === andereId);
    if (!b) return;
    if (aan) {
      // Twee groepjes (of losse kittens) worden één groepje; de soort van dit kitten gaat voor.
      const leden = [...new Map([...groepVan(a), ...groepVan(b)].map((k) => [k.id, k])).values()];
      const soort: SamenSoort = a.samen_soort ?? b.samen_soort ?? 'alleen';
      const namen = herplaatsingNaam(leden.map((k) => k.naam));
      if (soort === 'alleen' && !zelfdeStatus(leden))
        return toast(`${namen} hebben nu een verschillende status. Zet ze eerst op dezelfde status, of kies daarna “Liefst samen”.`);
      const groep = a.samen_groep ?? b.samen_groep ?? crypto.randomUUID();
      void bewaarSamen(leden.map((k) => ({ id: k.id, samen_groep: groep, samen_soort: soort })), `${namen} verhuizen samen`);
    } else {
      // b gaat uit het groepje; blijft er daarna maar één over, dan is dat ook weer los.
      const rest = groepVan(a).filter((k) => k.id !== b.id);
      const wijzigingen: { id: string; samen_groep: string | null; samen_soort: SamenSoort | null }[] = [
        { id: b.id, samen_groep: null, samen_soort: null },
      ];
      if (rest.length === 1) wijzigingen.push({ id: rest[0].id, samen_groep: null, samen_soort: null });
      void bewaarSamen(wijzigingen, `${b.naam} verhuist niet meer samen met ${a.naam}`);
    }
  }

  function kiesSamenSoort(a: KittenMetFotos, soort: SamenSoort) {
    const leden = groepVan(a);
    const namen = herplaatsingNaam(leden.map((k) => k.naam));
    if (soort === 'alleen' && !zelfdeStatus(leden))
      return toast(`${namen} hebben nu een verschillende status. Zet ze eerst op dezelfde status.`);
    void bewaarSamen(
      leden.map((k) => ({ id: k.id, samen_groep: a.samen_groep ?? null, samen_soort: soort })),
      soort === 'alleen' ? `${namen}: alleen samen` : `${namen}: liefst samen`,
    );
  }

  function zetFotos(id: string, fn: (f: Foto[]) => Foto[]) {
    setKittens((ks) => ks.map((k) => (k.id === id ? { ...k, kitten_photos: fn(k.kitten_photos) } : k)));
  }

  async function voegToe() {
    const volgorde = kittens.length ? Math.max(...kittens.map((k) => k.volgorde)) + 1 : 0;
    const { data, error } = await supabase
      .from('kittens')
      .insert({ nest_id: nest.id, naam: `Kitten ${kittens.length + 1}`, volgorde })
      .select('*, kitten_photos(*)')
      .single<KittenMetFotos>();
    if (error || !data) return toast('Toevoegen lukte niet');
    setKittens((ks) => [...ks, data]);
    toast('Kitten toegevoegd');
  }

  async function verwijder(k: KittenMetFotos) {
    if (!confirm(`${k.naam} verwijderen, inclusief foto's?`)) return;
    const paden = k.kitten_photos.map((f) => f.storage_path);
    if (paden.length) await supabase.storage.from(CONFIG.fotoBucket).remove(metKlein(paden));
    const { error } = await supabase.from('kittens').delete().eq('id', k.id);
    if (error) return toast('Verwijderen lukte niet');
    // Zat het in een groepje van twee? Dan is het andere kitten nu weer los.
    const rest = k.samen_groep ? kittens.filter((x) => x.samen_groep === k.samen_groep && x.id !== k.id) : [];
    if (rest.length === 1) await supabase.from('kittens').update({ samen_groep: null, samen_soort: null }).eq('id', rest[0].id);
    setKittens((ks) =>
      ks.filter((x) => x.id !== k.id).map((x) => (rest.length === 1 && x.id === rest[0].id ? { ...x, samen_groep: null, samen_soort: null } : x)),
    );
    toast(`${k.naam} verwijderd`);
  }

  async function herplaats(k: KittenMetFotos) {
    if (!confirm(`Van ${k.naam} een nieuwe, losse herplaatsing-pagina maken? Dit nestje blijft gewoon staan zoals het is.`))
      return;
    setHerplaatsenBezig(k.id);
    const resultaat = await herplaatsKitten(k.id);
    if ('fout' in resultaat) {
      setHerplaatsenBezig(null);
      return toast(resultaat.fout);
    }
    router.push(`/beheer/${resultaat.nestId}`);
  }

  async function verplaats(index: number, richting: -1 | 1) {
    const doel = index + richting;
    if (doel < 0 || doel >= kittens.length) return;
    const nieuw = [...kittens];
    [nieuw[index], nieuw[doel]] = [nieuw[doel], nieuw[index]];
    const hernummerd = nieuw.map((k, i) => ({ ...k, volgorde: i }));
    setKittens(hernummerd);
    const gewijzigd = hernummerd.filter((k, i) => i === index || i === doel);
    const resultaten = await Promise.all(
      gewijzigd.map((k) => supabase.from('kittens').update({ volgorde: k.volgorde }).eq('id', k.id)),
    );
    if (resultaten.some((r) => r.error)) toast('Volgorde opslaan lukte niet');
  }

  async function verwijderNestje() {
    if (!confirm('Je hele nestje verwijderen? De pagina en alle foto\'s zijn daarna weg.')) return;
    // Niet meteen echt wissen: dit zet het nestje op "verwijderd", waardoor de pagina en het
    // overzicht het direct niet meer tonen. Pas een week later ruimt Nestje het definitief op
    // (zie de dagelijkse cron) — zo kan een vergissing zoals deze nog hersteld worden.
    const { error } = await supabase.from('nests').update({ verwijderd_op: new Date().toISOString() }).eq('id', nest.id);
    if (error) return toast('Verwijderen lukte niet');
    router.push('/beheer');
    router.refresh();
  }

  async function wisselAfgerond() {
    const afgerond = !nest.afgerond;
    if (afgerond) {
      const nogOpen = kittens.filter((k) => k.status === 'vrij' || k.status === 'optie');
      const vraag = nogOpen.length
        ? `Let op: ${nogOpen.length === 1 ? 'kitten' : 'deze kittens staan'} nog op “vrij” of “onder optie”: ${nogOpen
            .map((k) => k.naam)
            .join(', ')}. Als je toch afsluit, toont je pagina dat alle kittens een thuis hebben, ook al klopt dat nog niet. Toch afsluiten?`
        : 'Nestje afsluiten? Je pagina blijft bestaan en toont dat alle kittens een thuis hebben.';
      if (!confirm(vraag)) return;
    }
    let error: { message?: string } | null = null;
    try {
      ({ error } = await metTimeout(supabase.from('nests').update({ afgerond }).eq('id', nest.id)));
    } catch (e) {
      error = e instanceof Error ? e : new Error('Opslaan lukte niet.');
    }
    if (error) return toast('Opslaan lukte niet');
    setNest((n) => ({ ...n, afgerond }));
    toast(afgerond ? 'Nestje afgesloten' : 'Nestje weer geopend');
  }

  /** "De kittens zijn er": pas daarna krijgen kopers op de wachtlijst de mail dat ze geboren zijn. */
  async function bevestigGeboorte() {
    const geboorte_bevestigd_op = new Date().toISOString();
    let error: { message?: string } | null = null;
    try {
      ({ error } = await metTimeout(supabase.from('nests').update({ geboorte_bevestigd_op }).eq('id', nest.id)));
    } catch (e) {
      error = e instanceof Error ? e : new Error('Opslaan lukte niet.');
    }
    if (error) return toast('Opslaan lukte niet');
    setNest((n) => ({ ...n, geboorte_bevestigd_op }));
    toast('Opgeslagen');
  }

  /** Na het opslaan kan de controle-status in de database zijn veranderd (bijv. ras of moederfoto gewijzigd). */
  async function verversControle() {
    const { data } = await supabase.from('nests').select('controle_status, controle_reden').eq('id', nest.id).single<Partial<Nest>>();
    if (data) setNest((n) => ({ ...n, ...data }));
    if (data?.controle_status === 'wacht') meldControle();
  }

  /** Staat het nestje klaar voor controle, dan krijgt de beheerder direct een mail (de server stuurt er maar één). */
  function meldControle() {
    fetch('/api/controle/melden', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ nestId: nest.id }),
    }).catch(() => {});
  }
  useEffect(() => {
    if (beginNest.controle_status === 'wacht') meldControle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const vrij = kittens.filter((k) => k.status === 'vrij').length;
  const nogNietGeplaatst = kittens.filter((k) => k.status === 'vrij' || k.status === 'optie');

  // Onboarding-stepper: alleen bij het allereerste (nog lopende) nestje van een account.
  const stap3Klaar = !stappen(nest, kittens, nestFotos, profiel).some((s) => s.voorOverzicht && !s.klaar);
  const stap4Klaar = Boolean(profiel?.over_jou_ingevuld);
  const goedgekeurd = nest.controle_status === 'goedgekeurd';
  const stepperHuidige = goedgekeurd ? 5 : stap4Klaar ? 5 : stap3Klaar ? 4 : 3;
  const toonStepper = eersteNestje && !nest.afgerond;
  // Afsluiten/verwijderen: niet tijdens het eerste invullen, wel zodra Nestje het nestje een keer heeft
  // bekeken. Anders kan iemand met maar één nestje het nooit afsluiten of verwijderen (31 dec 2026).
  const toonAfronden = !toonStepper || goedgekeurd || Boolean(nest.gecontroleerd_op);
  // Tweede of later nestje, nog vers: kortere stappenbalk (Nestje → Compleet maken → Promoten), met
  // "Opslaan en verder" naar Promoten. De rest van de pagina blijft zoals bij een lopend nestje.
  const volgendProces = !eersteNestje && inVolgendProces(nest);
  const inProces = toonStepper || volgendProces;
  // Nog niet geboren (uitgerekende datum), of nog binnen twee weken daarna: naam, geslacht, vacht en
  // prijs zijn dan nog niet verplicht (zie geboorteMarge).
  const marge = geboorteMarge(nest);
  const kittensVerwacht = marge.nogNietVerplicht;
  // Melding tijdens de marge: rustig en neutraal (geen "gefeliciteerd": we weten niet hoe het is gegaan).
  const toonMargeMelding =
    marge.inMarge &&
    !nest.afgerond &&
    stappen(nest, kittens, nestFotos, profiel).some((s) => (s.id === 'namen' || s.id === 'kittenfotos') && !s.klaar);
  // Werkt de link nu al? Zo niet (bijv. nog geen moederfoto), dan niet beloven dat de pagina "online blijft".
  // Goedgekeurd door Nestje? Dan blijft de pagina online, ook als er iets ontbreekt (zie nestje_vrijgegeven).
  const linkWerktNu = goedgekeurd || !stappen(nest, kittens, nestFotos, profiel).some((s) => s.voorLink && !s.klaar);
  const margeOnline = linkWerktNu
    ? ` Geen haast: tot ${datumISONL(marge.tot)} blijft je pagina gewoon online zoals hij nu is.`
    : ` Je pagina staat nog niet online: maak eerst de stappen met een ster hieronder af, zoals de moederfoto. De kittens hebben tot ${datumISONL(marge.tot)} de tijd.`;

  // "Opslaan en verder" (onboarding): na het opslaan van de gegevens controleren we alle verplichte
  // onderdelen (dezelfde als voor je eigen link, plus de stamboomgegevens: zie nodigVoorVerder). Mist er iets, dan een
  // waarschuwing met "Naar invullen"; anders door naar "Over jou" (of, als dat al klaar is, Promoten).
  // Via refs, omdat een kitten-veld net vóór de klik (bij blur) nog kan zijn bijgewerkt.
  const kittensRef = useRef(kittens);
  kittensRef.current = kittens;
  const nestFotosRef = useRef(nestFotos);
  nestFotosRef.current = nestFotos;
  const [verderGeprobeerd, setVerderGeprobeerd] = useState(0);
  // De stamboomgegevens zijn niet nodig voor de link, maar wel verplicht voor het overzicht. Wie doorging
  // zonder bijv. de naam van de vader, dacht klaar te zijn (23 dec 2026). Niet bij vondelingen (die hebben
  // deze velden niet) en niet bij een al goedgekeurd nestje.
  const nodigVoorVerder = (n: Nest) => (s: Stap) =>
    !s.klaar && (s.voorLink || (s.id === 'stamboom' && n.soort === 'eigen' && n.controle_status !== 'goedgekeurd'));
  const mistVoorVerder = stappen(nest, kittens, nestFotos, profiel).filter(nodigVoorVerder(nest));
  const stamboomLeeg = stamboomMist(nest);
  function naarStamboomveld() {
    const veld = document.getElementById(stamboomLeeg[0]?.veld ?? '');
    if (!veld) return ganaar('gegevens');
    const blok = veld.closest('details');
    if (blok) blok.open = true;
    veld.scrollIntoView({ behavior: 'smooth', block: 'center' });
    veld.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (verderGeprobeerd) document.getElementById('verder-mist')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [verderGeprobeerd]);

  function verderNaOpslaan(opgeslagen: Nest) {
    const mist = stappen(opgeslagen, kittensRef.current, nestFotosRef.current, profiel).filter(nodigVoorVerder(opgeslagen));
    if (mist.length) {
      setVerderGeprobeerd((x) => x + 1);
      return;
    }
    router.push(!eersteNestje || profiel?.over_jou_ingevuld ? `/beheer/${opgeslagen.id}/promoten` : '/beheer/profiel');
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

      {toonStepper && (
        <OnboardingStepper
          huidige={stepperHuidige}
          stappen={[
            { label: ONBOARDING_STAPPEN[0], href: '/beheer' },
            { label: ONBOARDING_STAPPEN[1], href: '/beheer' },
            { label: ONBOARDING_STAPPEN[2], href: `/beheer/${nest.id}` },
            { label: ONBOARDING_STAPPEN[3], href: stap3Klaar ? '/beheer/profiel' : null },
            { label: ONBOARDING_STAPPEN[4], href: goedgekeurd || stap4Klaar ? `/beheer/${nest.id}/promoten` : null },
          ]}
        />
      )}
      {volgendProces && (
        <OnboardingStepper
          huidige={2}
          stappen={[
            { label: VOLGEND_STAPPEN[0], href: null },
            { label: VOLGEND_STAPPEN[1], href: `/beheer/${nest.id}` },
            { label: VOLGEND_STAPPEN[2], href: goedgekeurd || stap3Klaar ? `/beheer/${nest.id}/promoten` : null },
          ]}
        />
      )}

      <section className="hero">
        <h1>Het nestje van {nest.moeder_naam}</h1>
        <p>
          {aantalKittens(kittens.length)}, {vrij} {STATUS_LABEL.vrij.toLowerCase()}.
        </p>
        <Aftelling geboortedatum={nest.geboortedatum} weken={nest.verhuisleeftijd_weken} enkelvoud={kittens.length === 1} />
      </section>

      {/* Tijdens het onboardingproces van het allereerste nestje staat dit blok (link kopiëren, delen)
          pas op de promotiepagina (stap 5, na goedkeuring) — hier zou het nog niets om te delen hebben.
          Bij een volgend nestje (zolang de stappenbalk staat) net zo: delen zit dan in de stap Promoten.
          Daarna alleen als de link al werkt: geen kopieer- of deelknop voor een pagina die nog niet online is. */}
      {!inProces && !linkWerktNu && (
        <section className="linkkaart" aria-label="Je openbare pagina">
          <span className="hint" style={{ margin: 0 }}>Je pagina voor kopers</span>
          <p style={{ margin: '6px 0 0' }}>
            Je link werkt zodra de stappen met een ster hieronder klaar zijn. Daarna kun je hem hier kopiëren en delen.
          </p>
        </section>
      )}
      {!inProces && linkWerktNu && (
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
          <DeelKnoppen url={url} deelTekst={`Kijk eens naar het nestje van ${nest.moeder_naam} op Nestje:`} kopieren={false} />
          <p className="hint" style={{ margin: '10px 0 0' }}>
            👁 {nest.weergaven ? `${nest.weergaven} keer bekeken` : 'Nog niet bekeken'}
          </p>
        </section>
      )}

      {toonMargeMelding && (
        <section className="panel" aria-labelledby="marge-kop">
          {nest.geboorte_bevestigd_op ? (
            <div className="cl-stand wacht">
              <strong id="marge-kop">Vul de kittens aan wanneer het jou uitkomt</strong>
              <p>
                Vul per kitten de naam, het geslacht, de vacht en een foto in.{margeOnline}
              </p>
              <div className="actions" style={{ marginTop: 10 }}>
                <button type="button" className="btn ghost klein" onClick={() => ganaar('kittens')}>Naar de kittens</button>
              </div>
            </div>
          ) : (
            <div className="cl-stand wacht">
              <strong id="marge-kop">Hoe staat het met het nestje van {nest.moeder_naam}?</strong>
              <p>
                De uitgerekende datum was {datumISONL(nest.geboortedatum)}. Zijn de kittens er? Laat het dan hieronder weten:
                mensen op je wachtlijst krijgen pas daarna bericht. Pas eventueel de geboortedatum aan, en vul per kitten de naam,
                het geslacht, de vacht en een foto in.{margeOnline}
              </p>
              <p>
                Duurt het nog even, of is het anders gelopen dan je hoopte? Pas dan de datum aan, of sluit je nestje af of
                verwijder het onderaan deze pagina.
              </p>
              <div className="actions" style={{ marginTop: 10 }}>
                <button type="button" className="btn primary klein" onClick={bevestigGeboorte}>De kittens zijn er</button>
                <button type="button" className="btn ghost klein" onClick={() => ganaar('gegevens')}>Geboortedatum aanpassen</button>
              </div>
            </div>
          )}
        </section>
      )}

      <Checklist
        nest={nest}
        kittens={kittens}
        nestFotos={nestFotos}
        supabase={supabase}
        profiel={profiel}
        eersteNestje={eersteNestje}
        onNest={(patch) => {
          setNest((n) => ({ ...n, ...patch }));
          if (patch.controle_status === 'wacht') meldControle();
        }}
      />

      <Zichtbaarheid
        nest={nest}
        supabase={supabase}
        onNest={(patch) => {
          setNest((n) => ({ ...n, ...patch }));
          verversControle();
        }}
      />

      <section className="panel" id="sectie-nestfotos" aria-label="Nestfoto's">
        <h2>Nestfoto&apos;s</h2>
        <p className="hint" style={{ marginTop: -4, marginBottom: 10 }}>
          Komen bovenaan je pagina en in de deelafbeelding. Bijvoorbeeld het hele nestje samen{nest.soort === 'vondeling' ? '.' : ', of de moeder met haar kittens.'}
        </p>
        <FotoBeheer
          supabase={supabase}
          fotos={nestFotos}
          max={CONFIG.maxNestFotos}
          tabel="nest_photos"
          ouder={{ kolom: 'nest_id', id: nest.id }}
          map={`${nest.id}/nest`}
          naam={`het nestje van ${nest.moeder_naam}`}
          onFotos={setNestFotos}
        />
      </section>

      {nest.soort !== 'vondeling' && (
        <section className="panel" id="sectie-ouders" aria-label="Foto's van de ouders">
          <h2>Foto&apos;s van de ouders</h2>
          <p className="hint" style={{ marginTop: -4, marginBottom: 10 }}>
            Komen in het blok “De ouders” op je pagina. Bij de moeder het liefst een foto van haar samen met haar kittens: zo zien
            kopers dat ze er echt bij is.
          </p>
          <div className="ouderfoto">
            <OuderFoto supabase={supabase} nest={nest} kolom="moeder_foto" label={`Moeder (${nest.moeder_naam})`} onWijzig={(p) => { setNest((n) => ({ ...n, ...p })); verversControle(); }} />
            <OuderFoto supabase={supabase} nest={nest} kolom="vader_foto" label={nest.vader_naam ? `Vader (${nest.vader_naam})` : 'Vader'} onWijzig={(p) => setNest((n) => ({ ...n, ...p }))} />
          </div>
        </section>
      )}

      <h2 className="kop2" id="sectie-kittens">Kittens</h2>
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
            onVerwijder={() => verwijder(k)}
            onVerplaats={(r) => verplaats(i, r)}
            magVerhuizen={magVerhuizen(nest)}
            onHerplaatsen={nest.soort !== 'herplaatsing' ? () => herplaats(k) : undefined}
            herplaatsenBezig={herplaatsenBezig === k.id}
            rasKeuze={kittens.length > 1 ? rasPaarVoor(rassenVoorKittens(nest, nest.stamboom === true && stamboomCompleet(nest))) : null}
            toonStory={!toonStepper}
            verwacht={kittensVerwacht}
            samen={
              nest.soort !== 'herplaatsing' && kittens.length > 1
                ? {
                    anderen: kittens.filter((x) => x.id !== k.id).map((x) => ({ id: x.id, naam: x.naam })),
                    gekoppeld: k.samen_groep ? kittens.filter((x) => x.id !== k.id && x.samen_groep === k.samen_groep).map((x) => x.id) : [],
                    soort: k.samen_soort ?? null,
                    onKoppel: (andereId, aan) => koppel(k, andereId, aan),
                    onSoort: (s) => kiesSamenSoort(k, s),
                  }
                : undefined
            }
          />
        ))}
      </div>
      <div className="actions">
        <button className="btn ghost" onClick={voegToe}>
          Kitten toevoegen
        </button>
      </div>

      <GezondheidPaneel nest={nest} supabase={supabase} onNest={(patch) => setNest((n) => ({ ...n, ...patch }))} />

      <div id="sectie-gegevens">
        <NestForm
          nest={nest}
          supabase={supabase}
          onOpgeslagen={(n) => { setNest(n); verversControle(); }}
          openStandaard={inProces || !nest.whatsapp_nummer}
          eersteNestje={eersteNestje}
          profielNaam={profiel?.naam ?? null}
          catteryBekend={catteryBekend}
          onVerder={inProces ? verderNaOpslaan : undefined}
          knopTekst={inProces ? 'Opslaan en verder' : undefined}
        />
      </div>

      {inProces && verderGeprobeerd > 0 && mistVoorVerder.length > 0 && (
        <section className="panel" id="verder-mist" role="alert" aria-labelledby="verder-mist-kop">
          <div className="cl-stand actie">
            <strong id="verder-mist-kop">Nog niet alles is ingevuld</strong>
            <p>Vul eerst deze verplichte onderdelen in. Klik daarna opnieuw op “Opslaan en verder”.</p>
          </div>
          <ol className="cl-lijst" style={{ marginTop: 12 }}>
            {mistVoorVerder.map((s) => (
              <li key={s.id}>
                <span className="cl-vink" aria-hidden="true" />
                <div>
                  <strong>
                    {s.tekst}
                    <span className="cl-ster"> *</span>
                  </strong>
                  <span className="cl-uitleg">
                    {s.id === 'stamboom'
                      ? `Vul nog in: ${stamboomLeeg.map((m) => m.naam).join(', ')}. Dat is verplicht bij een stamboom; daarna kan Nestje je nestje bekijken.`
                      : s.uitleg}
                  </span>
                </div>
                <button type="button" className="linkknop" onClick={() => (s.id === 'stamboom' ? naarStamboomveld() : ganaar(s.plek))}>
                  Naar invullen
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Afsluiten/verwijderen past niet in het eerste invullen van het allereerste nestje: zie toonAfronden. */}
      {toonAfronden && (
        <section className="panel" aria-labelledby="afronden-kop">
          <h2 id="afronden-kop">Nestje afsluiten of verwijderen</h2>
          {/* Het grijze blok onderaan het overzicht: alleen met kittens erin en niet afgesloten (openbare_overzicht_alles). */}
          {!nest.afgerond && kittens.length > 0 && (
            <p>
              <strong>Zijn alle kittens verkocht?</strong> Zet ze op “Verhuisd”. Je nestje blijft dan nog een tijdje grijs in
              het overzicht staan, zodat bezoekers zien dat ze een thuis hebben gevonden. Je hoeft niets te verwijderen.
            </p>
          )}

          <div className="afrondblok">
            <h3>{nest.afgerond ? 'Dit nestje is afgesloten' : 'Nestje afsluiten'}</h3>
            <p className="hint">
              {nest.afgerond
                ? 'Je pagina laat zien dat alle kittens een thuis hebben. Je kunt het nestje altijd weer openen.'
                : 'Wil je het nestje niet meer in het overzicht? Sluit het dan af. Je pagina blijft bestaan en laat zien dat alle kittens een thuis hebben gevonden.'}
            </p>
            {!nest.afgerond && nogNietGeplaatst.length > 0 && (
              <p className="hint" style={{ color: '#b3421f' }}>
                Let op: {nogNietGeplaatst.map((k) => k.naam).join(', ')} staat nog op “vrij” of “onder optie”.
              </p>
            )}
            <button className="btn ghost" onClick={wisselAfgerond}>
              {nest.afgerond
                ? 'Nestje weer openen'
                : nogNietGeplaatst.length > 0
                  ? 'Toch afsluiten'
                  : 'Nestje afsluiten'}
            </button>
          </div>

          <div className="afrondblok">
            <h3>Nestje helemaal verwijderen</h3>
            <p className="hint">
              Je pagina en alle foto’s zijn daarna direct weg, en de link werkt niet meer. Dit kun je niet ongedaan maken.
            </p>
            <button className="btn danger" onClick={verwijderNestje}>
              Nestje verwijderen
            </button>
          </div>

          <p className="hint" style={{ marginBottom: 0 }}>Ingelogd als {email}</p>
        </section>
      )}
      {!toonAfronden && <p className="hint" style={{ marginBottom: 0 }}>Ingelogd als {email}</p>}
    </main>
  );
}
