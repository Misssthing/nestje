import Link from 'next/link';
import Voet from '@/components/Voet';
import ZoekFilters, { SOORTEN } from '@/components/ZoekFilters';
import { CONFIG, metUtm } from '@/lib/config';
import { aftelling, PROVINCIES, RASSEN_ALGEMEEN, rasDelen, rassenBijFilter } from '@/lib/nest';
import { naarKaart } from '@/lib/kaart';
import NestKaart from '@/components/NestKaart';
import QuizKaart, { QUIZ_NA, quizActief } from '@/components/QuizKaart';
import Artikelen from '@/components/Artikelen';
import { createPublicClient } from '@/lib/supabase/public';
import type { OverzichtNest } from '@/lib/types';
import { RASLIJST_RASSEN } from '@/lib/wachtlijst/rassen';
import { RAS_ARTIKEL_URL, rasUitleg } from '@/lib/rasuitleg';
import { Fragment, Suspense } from 'react';
import { OnthoudOverzicht } from '@/components/Overzichtgeheugen';
import { LANDINGS, POPULAIRE_RASSEN, landingVoor, type Landing } from '@/lib/landing';
import { ALGEMENE_VRAGEN, rasTekstVoor } from '@/lib/rasteksten';


export type Zoek = {
  q?: string;
  ras?: string;
  provincie?: string;
  soort?: string;
  vrij?: string;
  binnen4?: string;
  geslacht?: string;
  verwacht?: string;
};


/** Rassen waaronder een nestje in de hoofdlijst (met stamboom) valt: de ouders, plus de eigen rassen
 *  van kittens (korthaar/langhaar-paar) als het nestje een stamboom heeft. */
function rassenMetStamboom(n: OverzichtNest) {
  return [...rasDelen(n.moeder_ras), ...rasDelen(n.vader_ras), ...(n.stamboom === true ? n.kitten_rassen ?? [] : [])];
}

/** Het overzicht. Wordt ook gebruikt door de vaste pagina's per ras en per provincie (/kittens/maine-coon). */
export default async function OverzichtPagina({ sp, landing }: { sp: Zoek; landing?: Landing }) {
  const { ras: rasParam, provincie: provParam, soort: soortParam } = sp;
  const zoekterm = (sp.q ?? '').replace(/[%,()*:]/g, ' ').trim().slice(0, 40);
  const alleenVrij = sp.vrij === '1';
  const binnenVier = sp.binnen4 === '1';
  const alleenVerwacht = sp.verwacht === '1';
  const geslacht = sp.geslacht === 'kater' || sp.geslacht === 'poes' ? sp.geslacht : '';
  const soort = soortParam && soortParam in SOORTEN ? soortParam : '';
  const ras = rasParam && rasParam.length <= 60 ? rasParam : '';
  const provincie = provParam && (PROVINCIES as readonly string[]).includes(provParam) ? provParam : '';

  const supabase = createPublicClient();
  // Dezelfde zoekfilters voor de gewone lijst én voor de verhuisde nestjes eronder.
  function zoek(tabel: 'openbare_overzicht' | 'openbare_overzicht_alles', aantal: number) {
    let q = supabase.from(tabel).select('*').order('aangemaakt_op', { ascending: false }).limit(aantal);
    if (provincie) q = q.eq('provincie', provincie);
    if (soort === 'stamboom') q = q.eq('stamboom', true);
    // Alle eigen nestjes zonder stamboom: huiskatten/kruisingen én kittens met een "Lijkt op"-inschatting
    // samen. Breder dan het "huiskat"-filter hieronder, dat de "Lijkt op"-kittens juist uitsluit.
    if (soort === 'zonderstamboom') q = q.eq('soort', 'eigen').or('stamboom.is.null,stamboom.eq.false');
    // Een nestje met een "Lijkt op"-inschatting (bijv. "Lijkt op Brits korthaar") hoort hier niet bij: dat
    // is geen huiskat, alleen een onbevestigd ras. Zo'n nestje vind je bij het vrij zoeken en bij "Type:
    // {ras}" op de raspagina zelf, maar telt niet mee bij dit snelfilter.
    if (soort === 'huiskat') q = q.eq('soort', 'eigen').or('stamboom.is.null,stamboom.eq.false').is('vermoedelijk_ras', null);
    if (soort === 'vondeling') q = q.eq('soort', 'vondeling');
    if (soort === 'herplaatsing') q = q.eq('soort', 'herplaatsing');
    if (zoekterm) {
      // Mensen typen vaak woorden als "kittens" of "te koop" erbij, die in geen enkel veld letterlijk voorkomen.
      // Die woorden negeren we, en van de rest moet elk woord ergens staan (niet per se allemaal in hetzelfde veld).
      const genegeerd = new Set([
        'kitten', 'kittens', 'kat', 'katten', 'poes', 'poezen', 'kater', 'katers', 'raskat', 'raskatten',
        'te', 'koop', 'kopen', 'verkoop', 'verkopen', 'verkocht', 'nestje', 'nestjes', 'van', 'de', 'het', 'een',
      ]);
      const woorden = zoekterm.toLowerCase().split(/\s+/).filter((w) => w.length >= 2 && !genegeerd.has(w));
      for (const w of woorden.length ? woorden : [zoekterm]) {
        // vermoedelijk_ras telt hier bewust wel mee (vrij zoekwoord), maar niet bij het exacte ras-filter
        // hieronder of de vaste raspagina's — die beloven expliciet "alleen met stamboom".
        q = q.or(
          `moeder_naam.ilike.*${w}*,woonplaats.ilike.*${w}*,moeder_ras.ilike.*${w}*,vader_ras.ilike.*${w}*,vermoedelijk_ras.ilike.*${w}*`,
        );
      }
    }
    if (ras) {
      // Grove voorfilter in de database, vóór de limit van 200: anders valt een ouder nestje buiten de laatste 200
      // en wordt het hieronder nooit meer bekeken, ook al past het ras perfect. Hieronder volgt nog de exacte match.
      // Ook nestjes met een kitten van dit ras (korthaar/langhaar-paar, zie kittens.ras), en verwante rassen
      // (bij "Siberische kat" ook Neva Masquerade, zie RAS_OOK_BIJ).
      const voorwaarden = [ras, ...rassenBijFilter(ras).slice(1)].flatMap((r) => {
        const rasVeilig = r.replace(/[%,()*:"]/g, ' ').trim().slice(0, 60);
        return [`moeder_ras.ilike.*${rasVeilig}*`, `vader_ras.ilike.*${rasVeilig}*`, `kitten_rassen.cs.{"${rasVeilig}"}`];
      });
      q = q.or(voorwaarden.join(','));
    }
    if (alleenVrij) q = q.gt('vrij', 0);
    // Kater of poes: alleen nestjes met een vrije kater of poes
    if (geslacht === 'kater') q = q.gt('vrij_katers', 0);
    if (geslacht === 'poes') q = q.gt('vrij_poezen', 0);
    return q;
  }
  // Nestjes waarvan alle kittens gereserveerd of verhuisd zijn: grijs onderaan, zodat het overzicht gevuld blijft.
  // Niet bij filters die over beschikbaarheid gaan (alleen vrij, kater/poes, binnen 4 weken, verwacht).
  const verhuisdTonen = !alleenVrij && !geslacht && !binnenVier && !alleenVerwacht;
  const [{ data }, { data: verhuisdData }] = await Promise.all([
    zoek('openbare_overzicht', 200).returns<OverzichtNest[]>(),
    verhuisdTonen
      ? zoek('openbare_overzicht_alles', 12).eq('verhuisd', true).returns<OverzichtNest[]>()
      : Promise.resolve({ data: [] as OverzichtNest[] }),
  ]);
  const rasGezocht = ras.toLowerCase();
  // Het gekozen ras plus verwante rassen die ook meetellen (Siberische kat → ook Neva Masquerade).
  const rasPast = (r: string) => rassenBijFilter(ras).includes(r.toLowerCase());
  const nesten = (data ?? []).filter((n) => {
    // Ras: zelfde logica als de telling in het filter (afkortingen netjes, een kruising telt bij beide rassen).
    if (rasGezocht && !rassenMetStamboom(n).some(rasPast)) return false;
    if (!binnenVier && !alleenVerwacht) return true;
    const a = aftelling(n.geboortedatum, n.verhuisleeftijd_weken);
    if (alleenVerwacht && !a.verwacht) return false;
    if (binnenVier && !(!a.verwacht && a.wekenTeGaan <= 4)) return false;
    return true;
  });
  // Indeling op verhuismoment: de eerste vraag van een koper is meestal "wanneer kan er een mee naar huis?".
  // Binnen elk blok eerst nestjes met stamboom, daarna op plaatsingsdatum (nieuwste eerst, al zo uit de database).
  // Nestjes zonder vrije kittens (alles onder optie) gaan naar het grijze blok onderaan, vóór de verhuisde.
  const stamboomEerst = (lijst: OverzichtNest[]) =>
    lijst
      .map((n, i) => ({ n, i }))
      .sort((a, b) => Number(b.n.stamboom === true) - Number(a.n.stamboom === true) || a.i - b.i)
      .map(({ n }) => n);
  const tijdBlokken: { sleutel: string; kop: string; uitleg: string; nesten: OverzichtNest[] }[] = [
    { sleutel: 'nu', kop: 'Mag nu verhuizen', uitleg: 'Deze kittens zijn oud genoeg en kunnen meteen naar hun nieuwe thuis.', nesten: [] },
    { sleutel: 'binnenkort', kop: 'Binnenkort, binnen 4 weken', uitleg: 'Nog even geduld: binnen een maand mogen ze verhuizen.', nesten: [] },
    { sleutel: 'later', kop: 'Later beschikbaar', uitleg: 'Nog jong of nog niet geboren. Fijn als je vooruit wilt plannen of eerst wilt kennismaken.', nesten: [] },
  ];
  const onderOptie: OverzichtNest[] = [];
  for (const n of nesten) {
    const a = aftelling(n.geboortedatum, n.verhuisleeftijd_weken);
    if (a.verwacht) tijdBlokken[2].nesten.push(n);
    else if (n.vrij <= 0) onderOptie.push(n);
    else if (a.wekenTeGaan === 0) tijdBlokken[0].nesten.push(n);
    else if (a.wekenTeGaan <= 4) tijdBlokken[1].nesten.push(n);
    else tijdBlokken[2].nesten.push(n);
  }
  // Uitgelicht (een week, via /beheer/zoeken, hooguit 2): eigen blok bovenaan, en niet nog eens in hun
  // gewone blok. Alleen als ze bij de gekozen filters horen en er nog iets te krijgen is (niet onder optie).
  const uitgelicht = nesten.filter((n) => n.uitgelicht && !onderOptie.includes(n)).slice(0, 2);
  for (const b of tijdBlokken) b.nesten = stamboomEerst(b.nesten.filter((n) => !uitgelicht.includes(n)));
  // Bij een gekozen ras (raspagina of rasfilter): geen indeling op verhuismoment, maar één lijst op
  // volgorde van plaatsing, nieuwste eerst (zo komt het al uit de database). Onder optie, "zonder
  // stamboom" en verhuisd blijven apart onderaan.
  const blokken = ras
    ? [{
        sleutel: 'alle',
        kop: 'Beschikbaar',
        uitleg: 'Nieuwste nestjes eerst. Op elke kaart zie je wanneer de kittens mogen verhuizen.',
        nesten: nesten.filter((n) => !onderOptie.includes(n) && !uitgelicht.includes(n)),
      }]
    : tijdBlokken;
  const beschikbaar = uitgelicht.length + tijdBlokken.reduce((som, b) => som + b.nesten.length, 0);
  const verhuisdNesten = (verhuisdData ?? []).filter(
    (n) => !rasGezocht || rassenMetStamboom(n).some(rasPast),
  );
  // Los blok onder de stamboom-lijst: nestjes zonder stamboom waarvan de verkoper zelf denkt dat de
  // kitten op dit ras lijkt ("Lijkt op"). Blijft apart van de hoofdlijst/het rasfilter hierboven, dat
  // alleen bevestigde rassen met stamboom toont — zie de uitleg daarboven ("alleen met stamboom").
  let lijktOpNesten: OverzichtNest[] = [];
  if (ras) {
    const rasVeilig = ras.replace(/[%,()*:]/g, ' ').trim().slice(0, 60);
    let lijktOpQuery = supabase
      .from('openbare_overzicht')
      .select('*')
      .order('aangemaakt_op', { ascending: false })
      .limit(60)
      .or(`vermoedelijk_ras.ilike.*${rasVeilig}*,kitten_rassen.cs.{"${rasVeilig}"}`)
      .or('stamboom.is.null,stamboom.eq.false');
    if (provincie) lijktOpQuery = lijktOpQuery.eq('provincie', provincie);
    const { data: lijktOpData } = await lijktOpQuery.returns<OverzichtNest[]>();
    const nestenSlugs = new Set(nesten.map((n) => n.slug));
    lijktOpNesten = (lijktOpData ?? []).filter(
      (n) =>
        !nestenSlugs.has(n.slug) &&
        [...rasDelen(n.vermoedelijk_ras), ...(n.kitten_rassen ?? [])].some((r) => r.toLowerCase() === rasGezocht),
    );
  }
  // Eigen kop voor de tabbladen Herplaatsing en Vondelingen in de bovenbalk (/kittens?soort=…).
  const soortKop =
    !landing && soort === 'herplaatsing'
      ? { kop: 'Herplaatsing', intro: 'Kittens en katten die om een andere reden een nieuw thuis zoeken. Vaak al gewend aan een huishouden, en ze zoeken een plek waar ze kunnen blijven.' }
      : !landing && soort === 'vondeling'
        ? { kop: 'Vondelingen', intro: 'Kittens die gevonden zijn en via een opvang of particulier een thuis zoeken. Er is meestal niets bekend over de ouders.' }
        : null;
  const filtersActief = Boolean(zoekterm || ras || provincie || soort || alleenVrij || binnenVier || alleenVerwacht || geslacht);
  const uitleg = ras ? rasUitleg(ras) : null;
  const artikel = metUtm(RAS_ARTIKEL_URL, 'ras-uitleg');
  const artikelLink = uitleg?.anker ? `${artikel}#${uitleg.anker}` : artikel;

  // Tekst over het ras: op de vaste raspagina én als je via het filter op een ras zoekt (met nog andere filters erbij)
  const rasTekst = landing?.soort === 'ras' ? rasTekstVoor(landing.naam) : ras ? rasTekstVoor(ras) : null;
  const siteUrl = CONFIG.siteUrl;
  const structuur = landing
    ? [
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Kittens', item: `${siteUrl}/kittens` },
            { '@type': 'ListItem', position: 2, name: landing.naam, item: `${siteUrl}/kittens/${landing.slug}` },
          ],
        },
        ...(rasTekst
          ? [
              {
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: [...rasTekst.vragen, ...ALGEMENE_VRAGEN].map((q) => ({
                  '@type': 'Question',
                  name: q.v,
                  acceptedAnswer: { '@type': 'Answer', text: q.a },
                })),
              },
            ]
          : []),
      ]
    : null;

  return (
    <main className={`wrap breed${landing ? ' is-landing' : ''}`}>
      <Suspense fallback={null}>
        <OnthoudOverzicht />
      </Suspense>

      {landing && (
        <nav className="kruimel" aria-label="Kruimelpad">
          <Link href="/kittens">Kittens</Link> <span aria-hidden="true">›</span> <span>{landing.naam}</span>
        </nav>
      )}
      <section className="kop-hero">
        <picture>
          <source media="(max-width: 700px)" srcSet="/kittens-header-800.jpg" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/kittens-header.jpg" alt="" fetchPriority="high" />
        </picture>
        <div className="kop-hero-tekst">
          {/* Bewust warmer dan de titel voor Google ("Kittens te koop", zie page.tsx): besluit 23 dec 2026. */}
          <h1>{landing?.kop ?? soortKop?.kop ?? 'Kittens die een thuis zoeken'}</h1>
          <p>
            {landing?.intro ?? soortKop?.intro ??
              'Kittens te koop bij verantwoordelijke fokkers en aanbieders. Met aandacht voor gezondheid, verzorging en een goede start. Kittens verhuizen vanaf 13 weken en toekomstige personeelsleden krijgen de ruimte om eerst iets over zichzelf te vertellen. Zo vinden kittens een fijn mandje.'}
          </p>
          {!landing && soort === 'herplaatsing' ? (
            // Rubriek Herplaatsing: wijs naar het kennisartikel en naar zelf een kat herplaatsen.
            <p className="kop-hero-klein">
              <Link href="/kat-herplaatsen">Herplaatsen of een herplaatste kat adopteren: waar let je op?</Link>
              {' '}· <Link href="/beheer/herplaatsing/nieuw">Zelf een kat of kitten herplaatsen</Link>
              {' '}· <Link href="/huisregels#herplaatsen">Huisregels voor herplaatsen</Link>
            </p>
          ) : (
            <p className="kop-hero-klein">
              <a href={metUtm(CONFIG.kopenArtikelUrl, 'overzicht')} target="_blank" rel="noopener">Waar let je op bij het kopen? ↗</a>
              {' '}· <Link href="/kitten-reserveren">Nog niet geboren? Zo reserveer je veilig</Link>
              {' '}· <Link href="/huisregels">Meer over verantwoord kittens verkopen</Link>
            </p>
          )}
        </div>
      </section>

      <section className="vertrouwen-balk" aria-label="Zo werkt Nestje">
        <div className="vertrouwen-item">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l7 3v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          <div>
            <strong>Gecontroleerd aanbod</strong>
            <span>Elk nestje in dit overzicht is bekeken voordat het hier verschijnt</span>
          </div>
        </div>
        <div className="vertrouwen-item">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8l-4 3v-3z" />
            <path d="M8 9h8M8 12.5h5" />
          </svg>
          <div>
            <strong>Duidelijke nestinformatie</strong>
            <span>Ras, leeftijd, gezondheid en beschikbaarheid in één overzicht</span>
          </div>
        </div>
        <div className="vertrouwen-item">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 5h18v11H7l-4 4V5z" />
          </svg>
          <div>
            <strong>Direct contact</strong>
            <span>Stuur rechtstreeks een WhatsApp naar de verkoper, zonder tussenpersoon</span>
          </div>
        </div>
      </section>

      <div className="overzicht-grid">
        <aside className="filterbalk" aria-label="Zoeken en filteren">
          <ZoekFilters
            zoekterm={zoekterm}
            ras={ras}
            provincie={provincie}
            soort={soort}
            alleenVrij={alleenVrij}
            binnenVier={binnenVier}
            alleenVerwacht={alleenVerwacht}
            geslacht={geslacht}
          />
        </aside>

        <div className="overzicht-lijst">
          <div className="overzicht-kop">
            <p className="aantal">
              {nesten.length === 1 ? '1 nestje' : `${nesten.length} nestjes`}
              {lijktOpNesten.length > 0 && (
                <> met stamboom · {lijktOpNesten.length === 1 ? '1 zonder stamboom' : `${lijktOpNesten.length} zonder stamboom`}</>
              )}
            </p>
            <Link href="/catteries" className="zoek-catteries">Bekijk alle catteries →</Link>
          </div>
      {nesten.length || verhuisdNesten.length ? (
        <>
          {!beschikbaar && !lijktOpNesten.length && (
            <p className="hint">
              {filtersActief
                ? 'Op dit moment geen beschikbare kittens met deze keuze. Hieronder nestjes die onder optie staan, al verhuisd of gereserveerd zijn.'
                : 'Op dit moment zijn er geen kittens beschikbaar. Hieronder nestjes die onder optie staan, al verhuisd of gereserveerd zijn.'}
            </p>
          )}
          {uitgelicht.length > 0 && (
            <section className="tijd-blok tijd-uitgelicht" aria-labelledby="tijd-uitgelicht-kop">
              <div className="tijd-kop">
                <h2 id="tijd-uitgelicht-kop"><span className="uitgelicht-ster" aria-hidden="true">★</span> Uitgelicht</h2>
                <p>Deze week extra in de aandacht.</p>
              </div>
              <div className="kaart-grid">
                {uitgelicht.map((n) => (
                  <NestKaart key={n.slug} n={naarKaart(n)} />
                ))}
              </div>
            </section>
          )}
          {blokken
            .filter((b) => b.nesten.length > 0)
            .map((b, bi) => {
              // Kerstquiz als kaart tussen de nestjes: één keer, in het eerste blok, na QUIZ_NA kaarten
              // (of aan het eind als het blok kleiner is).
              const quizNa = bi === 0 && quizActief() ? Math.min(QUIZ_NA, b.nesten.length) : -1;
              return (
                <section key={b.sleutel} className={`tijd-blok tijd-${b.sleutel}`} aria-labelledby={`tijd-${b.sleutel}-kop`}>
                  <div className="tijd-kop">
                    <h2 id={`tijd-${b.sleutel}-kop`}>
                      {b.kop} <span className="tijd-aantal">{b.nesten.length}</span>
                    </h2>
                    <p>{b.uitleg}</p>
                  </div>
                  <div className="kaart-grid">
                    {b.nesten.map((n, i) => (
                      <Fragment key={n.slug}>
                        {i === quizNa && <QuizKaart />}
                        <NestKaart n={naarKaart(n)} />
                      </Fragment>
                    ))}
                    {quizNa === b.nesten.length && <QuizKaart />}
                  </div>
                </section>
              );
            })}
        </>
      ) : lijktOpNesten.length ? null : (
        // Geen "geen nestjes gevonden"-melding als er wél iets gevonden is, maar dan alleen in het
        // aparte "zonder stamboom"-blok hieronder (lijktOpNesten) — anders lijkt het net of er niks is.
        <p className="hint">
          {filtersActief
            ? 'Geen nestjes gevonden met deze keuze. Probeer een ander filter, of wis de filters.'
            : 'Er staan nog geen nestjes in het overzicht. Kijk binnenkort nog eens.'}
        </p>
      )}

      {ras && lijktOpNesten.length > 0 && (
        <section className="ras-lijkt-op tijd-blok" aria-label={`${ras} zonder stamboom`}>
          <div className="tijd-kop">
            {RASSEN_ALGEMEEN.some((r) => r.toLowerCase() === ras.toLowerCase()) ? (
              <>
                <h2>Zonder stamboom</h2>
                <p>Deze kittens worden aangeboden als {ras.toLowerCase()}, zonder bevestigde stamboom.</p>
              </>
            ) : (
              <>
                <h2>{ras} type</h2>
                <p>Deze kittens hebben geen bevestigde stamboom.</p>
              </>
            )}
          </div>
          <div className="kaart-grid">
            {lijktOpNesten.map((n) => (
              <NestKaart key={n.slug} n={naarKaart(n)} />
            ))}
          </div>
        </section>
      )}

      {/* Verhuisde en gereserveerde nestjes altijd als laatste: eerst wat er nog te krijgen is
          (met stamboom, daarna het "type"-blok zonder stamboom), dan pas wat al weg is. */}
      {onderOptie.length + verhuisdNesten.length > 0 && (
        <section className="verhuisd-blok" aria-label="Onder optie of al verhuisd">
          {(beschikbaar > 0 || (ras && lijktOpNesten.length > 0)) && (
            <div className="tijd-kop">
              <h2>Onder optie of al verhuisd</h2>
            </div>
          )}
          <div className="kaart-grid">
            {[...stamboomEerst(onderOptie), ...verhuisdNesten].map((n) => (
              <NestKaart key={n.slug} n={naarKaart(n)} />
            ))}
          </div>
        </section>
      )}

      {uitleg && (
        <details className="ras-uitleg">
          <summary>Waarom maken we onderscheid tussen kittens met en zonder stamboom?</summary>
          <div className="ras-uitleg-inhoud">
            <p>{uitleg.tekst1}</p>
            <p>{uitleg.tekst2}</p>
            <p>{uitleg.tekst3}</p>
            <p>{uitleg.tekst4}</p>
            <div className="ras-uitleg-knoppen">
              <a className="btn primary klein" href={artikelLink} target="_blank" rel="noopener">Lees waarom dit belangrijk is ↗</a>
              <Link className="btn ghost klein" href={provincie ? `/kittens?provincie=${encodeURIComponent(provincie)}` : '/kittens'}>
                {provincie ? `Bekijk alle kittens in ${provincie}` : 'Bekijk alle kittens'}
              </Link>
            </div>
          </div>
        </details>
      )}

      <section className="panel wl-raspaneel" style={{ marginTop: 26 }}>
        <h2>Niet gevonden wat je zoekt?</h2>
        <p className="hint" style={{ marginTop: -4, marginBottom: 12 }}>
          Krijg een mail zodra er een nieuw nestje met stamboom van jouw ras bij komt. Met één klik zet je je dan op de wachtlijst.
        </p>
        <Link
          className="btn primary"
          href={ras && RASLIJST_RASSEN.includes(ras) ? `/wachtlijst/ras?ras=${encodeURIComponent(ras)}` : '/wachtlijst/ras'}
        >
          {ras && RASLIJST_RASSEN.includes(ras) ? `Mail me bij een nieuw nestje ${ras}` : 'Mail me bij een nieuw nestje'}
        </Link>
      </section>


      {rasTekst && (
        <section className="rastekst" aria-labelledby="rastekst-kop">
          <h2 id="rastekst-kop">{rasTekst.kop}</h2>
          {rasTekst.over.map((p) => <p key={p}>{p}</p>)}
          <h3>{rasTekst.prijsKop}</h3>
          <p>{rasTekst.prijs}</p>
          <h3>{rasTekst.vragenKop}</h3>
          <dl className="rastekst-vragen">
            {rasTekst.vragen.map((q) => (
              <div key={q.v}><dt>{q.v}</dt><dd>{q.a}</dd></div>
            ))}
          </dl>
          <h3>Veelgestelde vragen</h3>
          <dl className="rastekst-vragen">
            {ALGEMENE_VRAGEN.map((q) => (
              <div key={q.v}><dt>{q.v}</dt><dd>{q.a}</dd></div>
            ))}
          </dl>
        </section>
      )}
      {landing && (
        <script
          type="application/ld+json"
          // Voor Google: kruimelpad en veelgestelde vragen
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuur).replace(/</g, '\\u003c') }}
        />
      )}

      <section className="zoeklinks" aria-labelledby="zoeklinks-kop">
        <h2 id="zoeklinks-kop">Kittens zoeken per ras of provincie</h2>
        <h3>Per ras</h3>
        <div className="zoeklinks-rij">
          {POPULAIRE_RASSEN.map((r) => landingVoor('ras', r)).filter((l): l is Landing => Boolean(l)).map((l) => (
            <Link key={l.slug} href={`/kittens/${l.slug}`} className="chipknop">{l.naam}</Link>
          ))}
        </div>
        <h3>Per provincie</h3>
        <div className="zoeklinks-rij">
          {LANDINGS.filter((l) => l.soort === 'provincie').map((l) => (
            <Link key={l.slug} href={`/kittens/${l.slug}`} className="chipknop">{l.naam}</Link>
          ))}
        </div>
      </section>

      <Artikelen titel="Over katten en kittens" plek="overzicht-artikelen" />



      <section className="panel" style={{ marginTop: 16 }}>
        <h2>Heb je zelf kittens?</h2>
        <p className="hint" style={{ marginTop: -4, marginBottom: 12 }}>
          Plaats ze gratis op Nestje. Geen losse advertentie, maar één eigen pagina voor je hele nestje, en jij kiest of het
          hier verschijnt.
        </p>
        <div className="actions">
          <Link className="btn primary" href="/verkopen">Plaats gratis je kittens</Link>
          <a className="btn ghost" href={metUtm(CONFIG.starterslijstUrl, 'overzicht')} target="_blank" rel="noopener">Wat heb je nodig voor een kitten? ↗</a>
        </div>
      </section>

        </div>
      </div>

      <Voet />
    </main>
  );
}
