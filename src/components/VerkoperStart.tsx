import Link from 'next/link';
import LoginForm from '@/app/login/LoginForm';
import AlIngelogd from './AlIngelogd';

/**
 * Startpagina voor verkopers: aanmelden of inloggen, plus uitleg over hoe Nestje werkt.
 * Staat op /login (inloggen) en /verkopen (uitleg voor nieuwe verkopers).
 */
export default function VerkoperStart({
  ingelogd = false, fout = false, terugkerend = false, kopersTip = false,
}: { ingelogd?: boolean; fout?: boolean; terugkerend?: boolean; kopersTip?: boolean }) {
  return (
    <main className="wrap breed">
      <div className="bar">
        <Link href="/kittens" className="brand">Nestje</Link>
        <a className="btn ghost klein" href="/hulp">Hulp</a>
      </div>

      <div className="start-grid">
        <section className="start-form" aria-labelledby="start-kop">
          {/* Veel kopers loggen in en doen daarna niets: zij denken dat inloggen nodig is om te reageren. */}
          {kopersTip && !ingelogd && (
            <aside className="koper-tip" aria-labelledby="koper-tip-kop">
              <strong id="koper-tip-kop">Op zoek naar een kitten?</strong>
              <p>
                Daarvoor hoef je niet in te loggen. Kies een nestje en reageer direct via de knop op die pagina: met WhatsApp
                of via de wachtlijst.
              </p>
              <Link className="btn ghost klein" href="/kittens">Bekijk kittens →</Link>
              <p className="hint">Inloggen is alleen voor wie zelf kittens of een kat plaatst.</p>
            </aside>
          )}
          {terugkerend ? (
            <>
              <h1 id="start-kop">Log in bij je nestjes</h1>
              <p className="start-intro">
                Vul hieronder je e-mailadres in. Je krijgt een mail met een inloglink — geen wachtwoord nodig, en je hoeft
                nergens apart een account voor aan te maken.
              </p>
            </>
          ) : (
            <>
              <h1 id="start-kop">Plaats gratis je kittens of kat</h1>
              <p className="start-intro">
                Geen losse advertentie, maar één eigen pagina voor je hele nestje, die je deelt via WhatsApp, Facebook en je
                story. Kopers zien meteen de moeder, welke kittens nog vrij zijn en wanneer ze mogen verhuizen.
              </p>
              <p className="start-sub start-herplaats">
                <strong>Zoek je een nieuw thuis voor je kat of kitten?</strong> Ook dat kan hier.{' '}
                <a href="#herplaatsen">Zo werkt herplaatsen →</a>
              </p>
            </>
          )}
          {ingelogd ? (
            <div className="panel">
              <p style={{ marginTop: 0 }}>Je bent al ingelogd.</p>
              <Link className="btn primary" href="/beheer">Naar je nestjes</Link>
            </div>
          ) : (
            <AlIngelogd>
              <>
              {!terugkerend && (
                <p className="start-sub">
                  <strong>Nieuw of al een account?</strong> Vul je e-mailadres in. Je krijgt een mail met een inloglink, geen
                  wachtwoord nodig.
                </p>
              )}
              {fout && <p className="fout">De inloglink is verlopen of al gebruikt. Vraag hieronder een nieuwe aan.</p>}
              <LoginForm />
              </>
            </AlIngelogd>
          )}
          <p className="hint">
            Liever hulp? Mail je foto&apos;s en de gegevens van je nestje of kat naar{' '}
            <strong>nestje@kattenverzorging.com</strong>, dan zetten wij je pagina klaar.
          </p>
        </section>

        <div className="start-uitleg">
          <section aria-labelledby="zo-werkt-het">
            <h2 id="zo-werkt-het">Zo werkt het</h2>
            <ol className="start-stappen">
              <li>
                <strong>Inloggen met je e-mail</strong>
                <span>Geen wachtwoord: je krijgt een inloglink. Nieuw? Dan maken we meteen je account.</span>
              </li>
              <li>
                <strong>Kiezen wat je plaatst</strong>
                <span>
                  Een nestje kittens, een kitten of kat om te herplaatsen, of je cattery. Daarna vul je je naam en de eerste
                  gegevens in.
                </span>
              </li>
              <li>
                <strong>Compleet maken</strong>
                <span>
                  Een checklist laat zien wat er nog mist, zoals foto&apos;s, het ras en de gegevens van elk kitten. Reken op
                  ongeveer een kwartier, en dat hoeft niet in één keer. Zodra de verplichte onderdelen klaar zijn, werkt je
                  link meteen.
                </span>
              </li>
              <li>
                <strong>Delen, en eventueel in het overzicht</strong>
                <span>
                  Deel je link via WhatsApp, Facebook of je story. Wil je ook in het overzicht van Nestje staan? Dan bekijken
                  we je pagina eerst, meestal binnen 24 uur.
                </span>
              </li>
              <li>
                <strong>Kopers melden zich</strong>
                <span>Via WhatsApp of de wachtlijst. Jij kiest wie je kitten of kat krijgt en zet de status met één tik.</span>
              </li>
            </ol>
          </section>

          {!terugkerend && (
            <section className="panel start-wie" aria-labelledby="wie">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/lisette-over-nestje.jpg" alt="Lisette met een rode kat" width={96} height={128} loading="lazy" />
              <div>
                <h2 id="wie">Wie zit er achter Nestje?</h2>
                <p>Ik ben Lisette. Ik bekijk elk nestje zelf voordat het in het overzicht komt.</p>
                <ul>
                  <li><Link href="/over">Lees meer over Nestje →</Link></li>
                  <li><Link href="/over#fotos">Wat gebeurt er met mijn foto&apos;s en documenten? →</Link></li>
                </ul>
              </div>
            </section>
          )}

          <section className="panel" aria-labelledby="nodig">
            <h2 id="nodig">Wat heb je nodig voor een nestje?</h2>
            <p className="hint" style={{ marginTop: -4 }}>
              Iets meer dan voor een advertentie, en daar is een reden voor: zo ziet een koper meteen de moeder, alle kittens en
              wie jij bent. Dat geeft vertrouwen, en zo vinden je kittens sneller een goed thuis.
            </p>
            <ul className="start-nodig">
              <li>Een foto van de moeder, het liefst met haar kittens (niet nodig bij vondelingen)</li>
              <li>De geboortedatum, of de uitgerekende datum</li>
              <li>Het ras van de kittens (&ldquo;Huiskat&rdquo; of &ldquo;Kruising&rdquo; mag ook)</li>
              <li>
                Foto&apos;s van de kittens, en per kitten een naam, geslacht, vacht en prijs. Zijn ze nog niet geboren? Dan vul
                je dit later aan.
              </li>
              <li>Je postcode: alleen je woonplaats komt op je pagina</li>
              <li>
                Je WhatsApp-nummer of je mailadres, zodat kopers je kunnen bereiken. Liever geen WhatsApp? Dan laten kopers hun
                gegevens achter en krijg jij een mail. Je nummer en mailadres staan nooit als tekst op je pagina.
              </li>
              <li>
                Met stamboom: de organisatie, je catterynaam en de naam van de vader, en de testuitslagen van de ouders (of
                aangeven dat die er nog niet zijn)
              </li>
            </ul>
          </section>

          <section className="panel" aria-labelledby="herplaatsen">
            <h2 id="herplaatsen">Een kitten of kat herplaatsen?</h2>
            <p className="hint" style={{ marginTop: -4 }}>
              Soms is een nieuw thuis de beste keuze. Je maakt dan een pagina voor één kitten of kat, of voor twee die samen
              verhuizen. Een foto van de moeder is niet nodig. Dit wel:
            </p>
            <ul className="start-nodig">
              <li>Een duidelijke foto, de naam en het ras (&ldquo;Huiskat&rdquo; mag ook)</li>
              <li>De geboortedatum, of ongeveer</li>
              <li>Waarom je een nieuw thuis zoekt, en hoe je kat in huis is. Er is geen goede of foute reden.</li>
              <li>Of je kat kan met andere katten, honden en kinderen. &ldquo;Weet ik niet&rdquo; mag ook.</li>
              <li>Vanaf een half jaar: gecastreerd of gesteriliseerd, en gechipt</li>
              <li>Een redelijke vergoeding. Gratis kan niet.</li>
              <li>Je postcode, en je WhatsApp-nummer of mailadres. Alleen je woonplaats komt op je pagina.</li>
            </ul>
            <p style={{ marginTop: 12 }}>
              Kies na het inloggen <strong>Een kitten of kat herplaatsen</strong>.{' '}
              <Link href="/kat-herplaatsen">Lees meer over herplaatsen</Link>.
            </p>
          </section>

          <section aria-labelledby="regels">
            <h2 id="regels">Onze huisregels in het kort</h2>
            <p>
              Kittens verhuizen op zijn vroegst na 13 weken; chippen en enten raden we van harte aan. Op je pagina staat de echte moeder. Zonder
              stamboom mag je best vertellen op welk ras je kitten lijkt — dat krijgt dan het label “Zonder stamboom”. Een
              bevestigd ras kan alleen met stamboom. En we zijn er niet voor broodfok.{' '}
              <Link href="/huisregels">Lees alle huisregels</Link>.
            </p>
          </section>

          <section aria-labelledby="vragen">
            <h2 id="vragen">Veelgestelde vragen</h2>
            <dl className="start-faq">
              <dt>Wat kost het?</dt>
              <dd>
                Op dit moment niets. Ik bouw Nestje zelf en betaal ook de kosten. Uiteindelijk hoop ik dat Nestje zichzelf kan
                terugverdienen, bijvoorbeeld met sponsors of extra mogelijkheden waarvoor je kunt betalen. Komen die er, dan
                laat ik dat vooraf weten en kies je zelf of je ze gebruikt.{' '}
                <Link href="/over">Lees meer over Nestje</Link>.
              </dd>
              <dt>Ziet iedereen mijn telefoonnummer?</dt>
              <dd>Nee. Kopers tikken op een knop en WhatsApp opent; je nummer staat nergens als tekst.</dd>
              <dt>Moet mijn kat een stamboom hebben?</dt>
              <dd>
                Nee. Ook huiskatten en kruisingen zijn welkom. Lijkt je kitten op een bepaald ras, zoals Maine Coon, maar
                heb je geen stamboom? Ook dat kun je invullen: je pagina toont dan die rasnaam met het label &ldquo;Zonder
                stamboom&rdquo;.
              </dd>
              <dt>Kan ik Nestje als app-icoon op mijn telefoon zetten?</dt>
              <dd>
                Ja. Open nestje.kattenverzorging.com en kies in je browser &ldquo;Zet op beginscherm&rdquo; of &ldquo;App
                installeren&rdquo;. Je krijgt dan een icoontje dat rechtstreeks je nestjes opent, zonder adresbalk. Zie{' '}
                <Link href="/hulp">Hulp</Link> voor de stappen per toestel.
              </dd>
            </dl>
            <p className="hint">
              <Link href="/kittens">Bekijk nestjes van anderen in het overzicht</Link> · <a href="/hulp">Alle hulp</a>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
