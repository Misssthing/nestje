import type { Metadata } from 'next';
import Link from 'next/link';
import ArtikelInfo from '@/components/ArtikelInfo';
import LeesOok from '@/components/LeesOok';
import OverDeSchrijver from '@/components/OverDeSchrijver';
import Voet from '@/components/Voet';

export const metadata: Metadata = {
  title: 'Kitten castreren of steriliseren: wanneer en waarom?',
  description:
    'Een kitten kan al vanaf ongeveer vier maanden vruchtbaar zijn. Lees wanneer je je kat laat castreren of steriliseren, wat het oplevert, hoe de ingreep gaat en wat het ongeveer kost.',
  alternates: { canonical: '/kitten-castreren-steriliseren' },
};

export default function KittenCastrerenSteriliseren() {
  return (
    <main className="wrap tekst">
      <div className="bar">
        <Link href="/kittens" className="brand">Nestje</Link>
      </div>
      <nav className="kruimel" aria-label="Kruimelpad">
        <Link href="/kenniscentrum">Kenniscentrum</Link> <span aria-hidden="true">›</span> <span>Castreren en steriliseren</span>
      </nav>

      <h1>Je kitten laten castreren of steriliseren: wanneer en waarom?</h1>
      <ArtikelInfo huidige="/kitten-castreren-steriliseren" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="artikel-hero" src="/kenniscentrum/castreren-steriliseren.jpg" alt="" />
      <p className="lead">
        Een kitten kan al vanaf ongeveer vier maanden vruchtbaar zijn, terwijl het er nog uitziet als een kleintje. Ga je
        niet fokken, laat je kat dan op tijd helpen. Zo voorkom je een ongepland nestje, en het is vaak ook beter voor je
        kat zelf.
      </p>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>In het kort</h2>
        <ul style={{ marginBottom: 0 }}>
          <li>Bespreek castratie of sterilisatie al bij het eerste bezoek aan de dierenarts.</li>
          <li>Tussen vier en zes maanden is een gebruikelijke leeftijd. Je dierenarts kiest met jou het juiste moment.</li>
          <li>Houd je kitten binnen tot het geholpen is.</li>
          <li>Een broer en zus kunnen samen een nestje krijgen. Laat ze dus allebei op tijd helpen.</li>
        </ul>
      </div>

      <h2>Castreren of steriliseren: wat is het verschil?</h2>
      <p>
        De meeste mensen zeggen &ldquo;castreren&rdquo; bij een kater en &ldquo;steriliseren&rdquo; bij een poes. Officieel
        betekenen de woorden iets anders:
      </p>
      <ul>
        <li><strong>Castreren:</strong> de dierenarts haalt de teelballen of de eierstokken weg. Daardoor stoppen ook de geslachtshormonen.</li>
        <li><strong>Steriliseren:</strong> alleen de zaadleiders of eileiders worden onderbroken. De hormonen blijven.</li>
      </ul>
      <p>
        In de praktijk worden bijna alle katten gecastreerd, ook poezen. Vraag je de dierenarts om je poes te steriliseren,
        dan bedoelen jullie dus meestal hetzelfde.
      </p>

      <h2>Waarom laat je je kat helpen?</h2>
      <ul>
        <li>
          <strong>Geen ongepland nestje.</strong> Een poes kan tot drie nestjes per jaar krijgen. Voor al die kittens moet
          een goed thuis gevonden worden, terwijl er al veel katten op een plek wachten.
        </li>
        <li>
          <strong>Minder onrust.</strong> Een poes die niet geholpen is, wordt in het seizoen steeds opnieuw krols, vaak om
          de paar weken. Ze miauwt dan hard en wil naar buiten.
        </li>
        <li>
          <strong>Minder zwerven, vechten en sproeien.</strong> Een kater die niet geholpen is, gaat ver van huis op zoek
          naar een poes. Zo loopt hij meer kans op een aanrijding, op bijtwonden en op ziektes zoals kattenaids (FIV).
        </li>
        <li>
          <strong>Gezonder voor een poes.</strong> Ze krijgt geen nestje op te jonge leeftijd, en de kans op een
          baarmoederontsteking wordt veel kleiner. Gebeurt het voor zes maanden, dan daalt ook de kans op melkkliertumoren.
        </li>
      </ul>

      <h2>Wanneer is het juiste moment?</h2>
      <p>
        De beroepsvereniging van dierenartsen (KNMvD) noemt castratie tussen vier en zes maanden veilig, als de dierenarts
        rekening houdt met het dier. International Cat Care raadt ongeveer vier maanden aan, dus voordat een kat vruchtbaar
        wordt. Sommige dierenartsen wachten liever iets langer. Vraag daarom op tijd wat jouw praktijk adviseert, dan hoef je
        niet te haasten.
      </p>
      <p>
        Heb je een groot ras, zoals een Maine Coon? Overleg dan extra goed over het moment. Een groot ras groeit langer door,
        maar kan intussen wel al vruchtbaar zijn.
      </p>
      <p>
        Is je kitten nog niet geholpen, houd het dan binnen. Heb je ook een andere kat van het andere geslacht die niet
        geholpen is, houd ze dan apart. Dat geldt ook voor een broer en zus uit hetzelfde nest.
      </p>

      <h2>Zo gaat de ingreep</h2>
      <ul>
        <li><strong>Vooraf:</strong> de praktijk vertelt je of en hoe lang je kat nuchter moet blijven. Houd je daar precies aan, want bij kittens is dat vaak korter dan bij een volwassen kat.</li>
        <li><strong>De operatie:</strong> die gebeurt onder narcose. Bij een kater is het een heel klein wondje. Bij een poes maakt de dierenarts een sneetje in de buik of de flank.</li>
        <li><strong>Weer thuis:</strong> meestal mag je kat dezelfde dag mee naar huis. Veel katten zijn de volgende dag alweer actief, maar houd je kat binnen en rustig zolang de dierenarts dat adviseert.</li>
        <li><strong>De wond:</strong> kijk er elke dag naar en laat je kat er niet aan likken.</li>
      </ul>
      <p>
        Is de wond rood of dik, likt je kat er steeds aan, eet hij niet of blijft hij opvallend stil? Bel dan de dierenarts.
      </p>
      <p>
        Een geholpen kat komt sneller aan. Vraag de dierenarts welk voer en hoeveel daarbij past, en weeg je kat af en toe.
      </p>

      <h2>Wat kost het?</h2>
      <p>
        Reken in Nederland op ongeveer &euro;&nbsp;75 tot &euro;&nbsp;140 voor een kater en &euro;&nbsp;160 tot
        &euro;&nbsp;240 voor een poes (indicatie 2026). Dierenartsen bepalen hun eigen prijs. Vraag dus vooraf wat het kost,
        en of pijnstilling, een kraag en de nacontrole erbij horen. Een verzekering vergoedt het vaak niet, of alleen met een
        aanvulling.
      </p>
      <p>
        Is dat bedrag lastig voor je? Vraag je dierenarts, gemeente of een dierenorganisatie in de buurt of er hulp of een
        actie is.
      </p>

      <h2>Wat je vaak hoort, en wat klopt</h2>
      <ul>
        <li>
          <strong>&ldquo;Een poes moet eerst één nestje krijgen.&rdquo;</strong> Dat is niet nodig. Voor haar gezondheid is
          het juist gunstig om haar vóór de eerste krolsheid te laten helpen.
        </li>
        <li>
          <strong>&ldquo;Een broer en zus doen dat niet.&rdquo;</strong> Jawel. Katten houden geen rekening met familie.
        </li>
        <li>
          <strong>&ldquo;Mijn kat blijft binnen, dus het hoeft niet.&rdquo;</strong> Een binnenkat wordt ook krols of kan
          gaan sproeien, en één keer ontsnappen is genoeg voor een nestje.
        </li>
        <li>
          <strong>&ldquo;Bij een kater maakt het niet uit.&rdquo;</strong> Eén kater kan veel poezen drachtig maken. Jij
          ziet die nestjes alleen niet.
        </li>
      </ul>

      <h2>Koop of verkoop je een kitten?</h2>
      <p>
        <strong>Als koper</strong> vraag je of het kitten al geholpen is. Zo niet, spreek dan af wie het regelt en wanneer.
        Veel fokkers verkopen een kitten met de afspraak dat er niet mee gefokt wordt. Lees wat{' '}
        <Link href="/niet-voor-de-fok">niet voor de fok</Link> betekent.
      </p>
      <p>
        <strong>Als verkoper</strong> bespreek je het bij het kennismaken en zet je het in de{' '}
        <Link href="/koopovereenkomst-kitten">koopovereenkomst</Link>, met een leeftijd erbij. Stuur gerust de link van deze
        pagina mee.
      </p>
      <p>
        <strong>Wil je wel fokken?</strong> Dat vraagt kennis, gezonde en geteste ouderdieren en een goed plan. Begin dan bij
        een rasvereniging, en lees over <Link href="/gezondheidstesten-kittens">gezondheidstesten</Link>.
      </p>

      <h2>Is het verplicht?</h2>
      <p>
        In Nederland niet. In Vlaanderen wel: daar moet een kat geholpen zijn voordat hij vijf maanden oud is, en ook altijd
        als hij wordt verkocht of weggegeven. Voor fokkatten van erkende kwekers geldt een uitzondering. Woon je ergens anders
        in het buitenland, kijk dan wat daar de regels zijn.
      </p>

      <p className="hint">
        Dit artikel is algemene informatie en vervangt geen advies van je dierenarts. Bronnen:{' '}
        <a href="https://www.knmvd.nl/app/uploads/2009/07/KNMvD-Standpunt-Neutralisatie-van-kittens.pdf" target="_blank" rel="noopener">KNMvD, standpunt neutralisatie van kittens ↗</a>,{' '}
        <a href="https://icatcare.org/advice/neutering-your-cat" target="_blank" rel="noopener">International Cat Care ↗</a> en{' '}
        <a href="https://www.vlaanderen.be/natuur-milieu-en-klimaat/dieren/huisdieren-en-landbouwhuisdieren/verplichte-sterilisatie-van-katten" target="_blank" rel="noopener">Vlaamse overheid ↗</a>.
      </p>

      <section className="klaar">
        <h2>Krijg je binnenkort een kitten?</h2>
        <p>Lees hoe je kitten de eerste dagen rustig went in huis.</p>
        <Link className="btn accent" href="/eerste-dagen">De eerste dagen met je kitten →</Link>
      </section>

      <OverDeSchrijver huidige="/kitten-castreren-steriliseren" />

      <LeesOok huidige="/kitten-castreren-steriliseren" />

      <Voet />
    </main>
  );
}
