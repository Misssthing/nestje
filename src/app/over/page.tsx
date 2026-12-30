import type { Metadata } from 'next';
import Link from 'next/link';
import OpenBijAnker from '@/components/OpenBijAnker';
import Voet from '@/components/Voet';
import { CONFIG } from '@/lib/config';
import { AUTEURS } from '@/lib/auteurs';

export const metadata: Metadata = {
  title: 'Over Nestje',
  description:
    'Waarom Nestje bestaat, wie erachter zit, en antwoord op de vragen die kopers en verkopers ons het vaakst stellen.',
};

const VRAGEN: { v: string; a: React.ReactNode; id?: string }[] = [
  {
    v: 'Is Nestje hetzelfde als andere sites, zoals nestjes.nl?',
    a: (
      <p>
        Nee. Nestje is een eigen, onafhankelijk platform, los van andere kittensites. Waar een marktplaats je kitten
        tussen honderden advertenties zet, krijg je bij Nestje één eigen, deelbare pagina per nestje. Twijfel je of je
        op de juiste site zit? Check dan of de link begint met <strong>nestje.kattenverzorging.com</strong>.
      </p>
    ),
  },
  {
    v: 'Moet ik fokker zijn om op Nestje te staan?',
    a: (
      <p>
        Nee. Alle nestjes zijn welkom, zolang het verantwoord gebeurt: een fokker met stamboom, maar ook iemand die een
        keer een nestje heeft van de eigen poes. Een rasnaam gebruik je dan alleen als er ook echt een stamboom bij
        hoort — zie de <Link href="/huisregels">huisregels</Link>.
      </p>
    ),
  },
  {
    v: 'Waarom moet ik 13 weken wachten voor ik mijn kitten kan ophalen?',
    a: (
      <>
        <p>
          In die eerste maanden leert een kitten bij zijn moeder en nestgenootjes spelen zonder te bijten en omgaan met
          andere katten. Kittens die te vroeg weggaan, hebben vaker last van angst of gedragsproblemen. Daarom hanteren
          we op Nestje 13 weken als ondergrens.
        </p>
        <p>
          Dat voelt soms lang, zeker als je er al naar uitkijkt. Maar een verkoper die zich hieraan houdt, doet dat voor
          een gezonde, sociale kitten — en dat is precies wat je wilt. Lees meer in de <Link href="/huisregels">huisregels</Link>.
        </p>
      </>
    ),
  },
  {
    v: 'Hoe weet ik dat ik met een betrouwbare verkoper te maken heb?',
    a: (
      <p>
        Elk nestje op Nestje volgt dezelfde <Link href="/huisregels">huisregels</Link>: een rasnaam staat er alleen bij
        als bevestigd met een echte stamboom (anders zie je het label &ldquo;Zonder stamboom&rdquo;), de moeder staat op
        de pagina, en kittens verhuizen pas als ze er klaar voor zijn. Heeft een
        cattery meerdere nestjes, dan vind je 'm ook terug in het <Link href="/catteries">overzicht van catteries</Link>.
        Twijfel je toch, vraag dan gerust naar de stamboompapieren en kom eerst kijken bij de kittens en hun moeder.
      </p>
    ),
  },
  {
    v: 'Wat als er later iets mis blijkt met mijn kitten?',
    a: (
      <p>
        Dan weet je precies waar je moet zijn: bij dezelfde verkoper die je de kitten heeft verkocht. Diens
        nestjespagina (en, bij een cattery, de profielpagina) blijft gewoon bestaan, dus je kunt altijd terugvinden met
        wie je te maken had. Geen kat in de zak.
      </p>
    ),
  },
  {
    v: 'Hoe controleert Nestje een nestje voordat het in het overzicht staat?',
    a: (
      <p>
        We bekijken elk nieuw nestje met de hand voordat het in het <Link href="/kittens">overzicht</Link> verschijnt,
        en checken onder andere of de huisregels zijn gevolgd. Een cattery kan daarnaast zelf een bewijs van
        inschrijving bij de rasvereniging uploaden; keuren wij dat goed, dan zie je dat terug als het label "Cattery
        gecontroleerd". Zonder dit label is er niets mis met het nestje — het betekent alleen dat we nog geen bewijs
        hebben gezien.
      </p>
    ),
  },
  {
    id: 'fotos', // hiernaar linkt het blokje op /verkopen
    v: 'Wat gebeurt er met mijn foto’s en documenten?',
    a: (
      <>
        <p>
          <strong>Documenten uploaden hoeft niet.</strong> Een bewijs van inschrijving of een testuitslag is optioneel; soms
          vragen we erom als we iets niet goed kunnen controleren. Upload je een document, dan komt het nooit op je pagina:
          alleen jij en Nestje kunnen het bekijken. Na goedkeuring verwijderen we het bestand. Op je pagina staat dan alleen
          dat we het hebben gezien.
        </p>
        <p>
          <strong>Wat bezoekers wel zien,</strong> is wat je zelf op je pagina zet: de foto&rsquo;s, de gegevens van de ouders
          en, als je die invult, de testuitslagen. Bij een nestje met stamboom horen daar ook de rasvereniging, de catterynaam
          en de naam van de vader bij. Een stamboomnummer vragen we bij een nestje niet.
        </p>
        <p>
          <strong>Foto&rsquo;s op een openbare pagina kan iemand kopiëren.</strong> Dat is op Nestje niet anders dan op Facebook
          of je eigen website, en helemaal voorkomen kunnen we het niet. Wel halen we bij het uploaden verborgen gegevens uit je
          foto, zoals de plek waar hij is gemaakt. Zie je jouw foto&rsquo;s bij een ander nestje op Nestje? Mail ons, dan kijken
          we ernaar.
        </p>
        <p>
          <strong>Verwijder je je nestje,</strong> dan is de pagina meteen offline. Ongeveer een week later wissen we ook de
          foto&rsquo;s en documenten. Meer lees je in de <Link href="/privacy">privacyverklaring</Link>.
        </p>
      </>
    ),
  },
  {
    v: 'Ik heb als fokker geen eigen website. Kan ik toch één vaste link delen?',
    a: (
      <p>
        Ja. Zet in je overzicht de profielpagina aan en je krijgt één vaste link met al je lopende nestjes, je
        catterynaam en een korte intro — bijvoorbeeld voor je Facebook-bio. Afgeronde nestjes verdwijnen er vanzelf
        weer van af.
      </p>
    ),
  },
  {
    v: 'Wat kost Nestje?',
    a: (
      <p>
        Op dit moment niets. Ik bouw Nestje zelf en betaal ook de kosten. Uiteindelijk hoop ik dat Nestje zichzelf kan
        terugverdienen, bijvoorbeeld met sponsors of extra mogelijkheden waarvoor je kunt betalen. Komen die er, dan laat ik
        dat vooraf weten en kies je zelf of je ze gebruikt.
      </p>
    ),
  },
];

// Gestructureerde gegevens: deze pagina is de auteurspagina van Lisette (uitbreiding auteurs).
const lisette = AUTEURS.lisette;
const PERSOON = {
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  mainEntity: {
    '@type': 'Person',
    name: lisette.naam,
    jobTitle: lisette.rol,
    description: lisette.bio,
    image: `${CONFIG.siteUrl}${lisette.foto}`,
    url: `${CONFIG.siteUrl}${lisette.pagina}`,
    worksFor: { '@type': 'Organization', name: CONFIG.appNaam, url: CONFIG.siteUrl },
    ...(lisette.sameAs.length ? { sameAs: lisette.sameAs } : {}),
  },
};

export default function Over() {
  return (
    <main className="wrap tekst">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSOON).replace(/</g, '\\u003c') }} />
      <div className="bar">
        <Link href="/kittens" className="brand">Nestje</Link>
      </div>

      <h1>Over Nestje</h1>

      <div style={{ textAlign: 'center', margin: '4px 0 24px' }}>
        <img
          src="/lisette-over-nestje.jpg"
          alt="Lisette, van Nestje"
          width={700}
          height={932}
          style={{ width: 140, height: 'auto', borderRadius: 16, display: 'inline-block' }}
        />
      </div>

      <p>
        Ik ben Lisette, kattenliefhebber, websitebouwer en de maker van Nestje en{' '}
        <a href={CONFIG.moederSiteUrl}>kattenverzorging.com</a>.
      </p>
      <p>
        Nestje is eigenlijk ontstaan uit een combinatie van twee dingen: mijn liefde voor katten en mijn hobby om
        websites te bouwen. Ik vind het ontzettend leuk om ideeën uit te werken en daar iets bruikbaars van te maken.
        Maar bij Nestje zat er ook een stukje ergernis achter.
      </p>
      <p>
        Op Marktplaats en social media zie je regelmatig kittens die als &lsquo;raskat&rsquo; worden aangeboden, terwijl
        ze geen stamboom hebben. Ook worden kittens soms veel te jong bij hun moeder weggehaald. Als koper weet je niet
        altijd goed met wie je te maken hebt: een serieuze fokker, iemand die af en toe een nestje heeft of een verkoper
        die vooral snel geld wil verdienen.
      </p>
      <p>Dat wilde ik anders.</p>
      <p>
        Tegelijkertijd hoorde ik van verkopers zelf dat ze tegen andere problemen aanliepen. Tientallen berichtjes via
        WhatsApp, Marktplaats en Instagram, vaak met dezelfde vragen over foto&rsquo;s, prijzen, beschikbaarheid en
        informatie over de kittens. Daarom ontstond ook het praktische idee achter Nestje: één overzichtelijke pagina per
        nestje, met alle foto&rsquo;s en informatie op één plek. Een link die je eenvoudig kunt delen, zodat niet alles
        verspreid staat over verschillende platforms en gesprekken.
      </p>
      <p>Maar Nestje is voor mij meer dan alleen een handig overzicht.</p>
      <p>
        Ik wil bijdragen aan meer transparantie en bewustwording rondom het kopen én aanbieden van kittens. Een kitten
        uitzoeken is tenslotte meer dan alleen verliefd worden op een leuk pluizenbolletje.
      </p>
      <p>
        Een rasnaam hoort wat mij betreft alleen bij een kitten als er een stamboom is die dat bevestigt. Is die er niet,
        dan wordt dat duidelijk vermeld als &lsquo;Zonder stamboom&rsquo;. Ook vind ik het belangrijk dat kittens niet te
        vroeg verhuizen. Op Nestje hanteren we daarom als uitgangspunt dat kittens meestal vanaf 13 weken verhuizen.
      </p>
      <p>
        Daarnaast wil ik kopers bewuster maken van zaken waar ze misschien niet direct bij stilstaan. Wat betekent een
        stamboom eigenlijk? Welke gezondheidstesten zijn bij ouderdieren belangrijk? Zijn de kittens gechipt en
        gevaccineerd? En hoe zit het met castratie en andere verantwoordelijkheden rondom het fokken en grootbrengen van
        een nestje?
      </p>
      <p>
        Maar die bewustwording is niet alleen voor kopers bedoeld. Ook voor verkopers zouden zaken als gezondheid, goede
        verzorging, vaccineren, chippen en verantwoord fokken vanzelfsprekend moeten zijn. Het maakt daarbij niet uit of
        je een grote cattery hebt of als hobby af en toe een nestje fokt. De verantwoordelijkheid voor de dieren blijft
        hetzelfde.
      </p>
      <p>
        <strong>Niet ieder nestje wordt automatisch geplaatst.</strong> Ik bekijk iedere aanmelding vooraf en kijk
        daarbij of het nestje past binnen de uitgangspunten en <Link href="/huisregels">huisregels</Link> van Nestje.
        Eerlijkheid, transparantie en het welzijn van de kittens staan daarbij voorop.
      </p>
      <p>
        Dat betekent overigens niet dat je een erkende fokker met stamboom moet zijn om welkom te zijn. Ook iemand die
        eenmalig een nestje heeft met de eigen poes kan bij Nestje terecht. Zolang je eerlijk bent over wat je kittens
        wel en niet zijn en je je aan de huisregels houdt, is er ruimte voor verschillende soorten nestjes en verkopers.
      </p>

      <h2 style={{ marginTop: 36 }}>Wie zit er achter Nestje?</h2>
      <p>
        Zelf ben ik vooral een techneut en websitebouwer, geen fokker. Alles wat ik leer over gezonde nestjes,
        verantwoord fokken, huisregels en wat er in de praktijk wel en niet werkt, komt mede voort uit gesprekken met
        fokkers en catteries die Nestje gebruiken, meedenken en meetesten.
      </p>
      <p>
        Nestje zit nog volop in de test- en ontwikkelfase. Ik ben dus ook nog zoekende naar wat goed werkt en wat beter
        kan. Juist daarom vind ik de ervaringen en ideeën van fokkers en verkopers waardevol. Het platform moet niet
        alleen voor mij werken, maar vooral ook voor de mensen die er gebruik van maken.
      </p>
      <p>
        Op dit moment is het plaatsen van nestjes gratis. Ik bouw, onderhoud en ontwikkel het platform zelf en draag ook
        de kosten. Uiteindelijk hoop ik natuurlijk dat Nestje zichzelf kan terugverdienen. Denk bijvoorbeeld aan
        sponsors, extra bezoekers voor kattenverzorging.com of misschien betaalde aanvullende mogelijkheden voor
        verkopers. Ik heb er dus ook zelf belang bij dat Nestje groeit. Daar wil ik open over zijn.
      </p>
      <p>
        Voor 2027 hoop ik dat Nestje verder groeit, dat steeds meer verantwoorde nestjes en catteries zich aansluiten en
        dat het platform een plek wordt waar kopers en verkopers elkaar op een eerlijke en transparante manier kunnen
        vinden.
      </p>
      <p>
        Geen plek om zo snel mogelijk een kitten te verkopen, maar een plek om bewust een kitten te kiezen en een goed
        thuis te vinden.
      </p>
      <p>
        <strong>Heb je ideeën, opmerkingen of suggesties?</strong> Of ben je fokker of verkoper en wil je meedenken over
        de verdere ontwikkeling van Nestje?{' '}
        <a href={`mailto:${CONFIG.contactEmail}?subject=${encodeURIComponent('Idee voor Nestje')}`}>Ik hoor het graag.</a>{' '}
        Het platform is nog in ontwikkeling en goede ideeën zijn altijd welkom.
      </p>

      <h2 style={{ marginTop: 36 }}>Veelgestelde vragen</h2>
      <div className="lijst" style={{ marginTop: 16 }}>
        {VRAGEN.map(({ v, a, id }) => (
          <details key={v} id={id} className="panel" style={{ margin: 0, scrollMarginTop: 80 }}>
            <summary style={{ fontSize: 18 }}>{v}</summary>
            <div className="hulp-antwoord">{a}</div>
          </details>
        ))}
      </div>

      <section className="klaar">
        <h2>Nog een vraag?</h2>
        <p>Staat je vraag er niet bij? Bekijk de <Link href="/hulp">hulp</Link>-pagina, of mail ons.</p>
        <a className="btn accent" href={`mailto:${CONFIG.contactEmail}?subject=${encodeURIComponent('Vraag over Nestje')}`}>
          Mail {CONFIG.contactEmail}
        </a>
      </section>

      <OpenBijAnker />
      <Voet />
    </main>
  );
}
