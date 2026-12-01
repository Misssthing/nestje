import Link from 'next/link';
import AccountKnop from '@/components/AccountKnop';
import Voet from '@/components/Voet';
import ZoekFilters, { SOORTEN } from '@/components/ZoekFilters';
import { CONFIG, metUtm } from '@/lib/config';
import { aftelling, PROVINCIES, rasDelen } from '@/lib/nest';
import { naarKaart } from '@/lib/kaart';
import NestKaart from '@/components/NestKaart';
import Artikelen from '@/components/Artikelen';
import { createPublicClient } from '@/lib/supabase/public';
import type { OverzichtNest } from '@/lib/types';
import { RASLIJST_RASSEN } from '@/lib/wachtlijst/rassen';
import { RAS_ARTIKEL_URL, rasUitleg } from '@/lib/rasuitleg';
import { Suspense } from 'react';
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
  let query = supabase.from('openbare_overzicht').select('*').order('aangemaakt_op', { ascending: false }).limit(200);
  if (provincie) query = query.eq('provincie', provincie);
  if (soort === 'stamboom') query = query.eq('stamboom', true);
  // Een nestje met een "Lijkt op"-inschatting (bijv. "Lijkt op Brits korthaar") hoort hier niet bij: dat
  // is geen huiskat, alleen een onbevestigd ras. Zo'n nestje vind je bij het vrij zoeken en bij "Type:
  // {ras}" op de raspagina zelf, maar telt niet mee bij dit snelfilter.
  if (soort === 'huiskat') query = query.eq('soort', 'eigen').or('stamboom.is.null,stamboom.eq.false').is('vermoedelijk_ras', null);
  if (soort === 'vondeling') query = query.eq('soort', 'vondeling');
  if (soort === 'herplaatsing') query = query.eq('soort', 'herplaatsing');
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
      query = query.or(
        `moeder_naam.ilike.*${w}*,woonplaats.ilike.*${w}*,moeder_ras.ilike.*${w}*,vader_ras.ilike.*${w}*,vermoedelijk_ras.ilike.*${w}*`,
      );
    }
  }
  if (ras) {
    // Grove voorfilter in de database, vóór de limit van 200: anders valt een ouder nestje buiten de laatste 200
    // en wordt het hieronder nooit meer bekeken, ook al past het ras perfect. Hieronder volgt nog de exacte match.
    const rasVeilig = ras.replace(/[%,()*:]/g, ' ').trim().slice(0, 60);
    query = query.or(`moeder_ras.ilike.*${rasVeilig}*,vader_ras.ilike.*${rasVeilig}*`);
  }
  if (alleenVrij) query = query.gt('vrij', 0);
  // Kater of poes: alleen nestjes met een vrije kater of poes
  if (geslacht === 'kater') query = query.gt('vrij_katers', 0);
  if (geslacht === 'poes') query = query.gt('vrij_poezen', 0);
  const { data } = await query.returns<OverzichtNest[]>();
  const rasGezocht = ras.toLowerCase();
  const nesten = (data ?? []).filter((n) => {
    // Ras: zelfde logica als de telling in het filter (afkortingen netjes, een kruising telt bij beide rassen).
    if (rasGezocht && ![...rasDelen(n.moeder_ras), ...rasDelen(n.vader_ras)].some((r) => r.toLowerCase() === rasGezocht))
      return false;
    if (!binnenVier && !alleenVerwacht) return true;
    const a = aftelling(n.geboortedatum, n.verhuisleeftijd_weken);
    if (alleenVerwacht && !a.verwacht) return false;
    if (binnenVier && !(!a.verwacht && a.wekenTeGaan <= 4)) return false;
    return true;
  });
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
      .ilike('vermoedelijk_ras', `*${rasVeilig}*`)
      .or('stamboom.is.null,stamboom.eq.false');
    if (provincie) lijktOpQuery = lijktOpQuery.eq('provincie', provincie);
    const { data: lijktOpData } = await lijktOpQuery.returns<OverzichtNest[]>();
    const nestenSlugs = new Set(nesten.map((n) => n.slug));
    lijktOpNesten = (lijktOpData ?? []).filter(
      (n) => !nestenSlugs.has(n.slug) && rasDelen(n.vermoedelijk_ras).some((r) => r.toLowerCase() === rasGezocht),
    );
  }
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
      <div className="bar">
        <span className="brand" aria-hidden="true" />
        <AccountKnop metNieuw />
      </div>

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
          <h1>{landing?.kop ?? 'Kittens te koop'}</h1>
          <p>
            {landing?.intro ??
              'Kittens te koop bij verantwoorde verkopers: raskatten met stamboom, pas verhuizen na 12 weken, gechipt — en de mogelijkheid voor kopers om eerst iets over zichzelf te vertellen. Zo vindt elke kitten zijn juiste toekomstige personeel.'}
          </p>
          <p className="kop-hero-klein">
            <a href={metUtm(CONFIG.kopenArtikelUrl, 'overzicht')} target="_blank" rel="noopener">Waar let je op bij het kopen? ↗</a>
            {' '}· <Link href="/kitten-reserveren">Nog niet geboren? Zo reserveer je veilig</Link>
            {' '}· <Link href="/huisregels">Meer over verantwoord kittens verkopen</Link>
          </p>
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
            <p className="aantal">{nesten.length === 1 ? '1 nestje' : `${nesten.length} nestjes`}</p>
          </div>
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
      {nesten.length ? (
        <div className="kaart-grid">
          {nesten.map((n) => (
            <NestKaart key={n.slug} n={naarKaart(n)} />
          ))}
        </div>
      ) : (
        <p className="hint">
          {filtersActief
            ? 'Geen nestjes gevonden met deze keuze. Probeer een ander filter, of wis de filters.'
            : 'Er staan nog geen nestjes in het overzicht. Kijk binnenkort nog eens.'}
        </p>
      )}

      {/* Zelfde uitleg nog een keer, maar dan onder de nestjeslijst: op mobiel staat 'm daar al (zie de
          media query hieronder die 'm op volgorde 3 zet), dit stuk laat 'm op desktop ook daar zien. */}
      {uitleg && (
        <details className="ras-uitleg ras-uitleg-onder">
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

      {ras && lijktOpNesten.length > 0 && (
        <section className="ras-lijkt-op" aria-label={`Lijkt op ${ras}`}>
          <span className="chip lijkt-op">Zonder stamboom</span>
          <p>De kittens hieronder worden aangeboden als {ras}, maar hebben geen officiële stamboom.</p>
          <div className="kaart-grid">
            {lijktOpNesten.map((n) => (
              <NestKaart key={n.slug} n={naarKaart(n)} />
            ))}
          </div>
        </section>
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
        <h2>Heb je zelf een nestje?</h2>
        <p className="hint" style={{ marginTop: -4, marginBottom: 12 }}>
          Maak gratis een pagina met al je kittens en kies of je nestje hier verschijnt.
        </p>
        <div className="actions">
          <Link className="btn primary" href="/login">Maak je nestjespagina</Link>
          <a className="btn ghost" href={metUtm(CONFIG.starterslijstUrl, 'overzicht')} target="_blank" rel="noopener">Wat heb je nodig voor een kitten? ↗</a>
        </div>
      </section>

        </div>
      </div>

      <Voet />
    </main>
  );
}
