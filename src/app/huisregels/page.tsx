import type { Metadata } from 'next';
import Link from 'next/link';
import Voet from '@/components/Voet';

export const metadata: Metadata = {
  title: 'Huisregels',
  description: 'De huisregels van Nestje: zo zorgen we samen dat kittens verantwoord verhuizen.',
};

export default function Huisregels() {
  return (
    <main className="wrap tekst">
      <div className="bar">
        <Link href="/kittens" className="brand">Nestje</Link>
      </div>
      <h1>Huisregels</h1>
      <p>
          Iedereen die verantwoord een nestje kittens laat verhuizen, is welkom op Nestje. Of je nu fokker bent met stamboom,
        of een keer een nestje hebt van je eigen poes. Voor broodfok is geen plek. Deze regels gelden voor elk nestje.
      </p>

        <h2>1. Gezond op weg</h2>
        <p>
          We raden je van harte aan om je kittens te laten chippen en minstens hun eerste enting te geven voordat ze verhuizen.
          Verplicht is het niet. Waarom raden we het aan? Met een chip vindt een kitten dat zoekraakt zijn weg terug naar huis,
          en de eerste enting beschermt tegen kattenziekte en niesziekte, die voor jonge kittens heel gevaarlijk zijn.
        </p>
        <p>
          Wat je regelt, vink je aan bij “Gezondheid en vertrouwen”. Kopers zien dat op je pagina, en het geeft ze vertrouwen.
          Is iets nog niet geregeld als een kitten verhuist? Spreek dan met de koper af wie het regelt, en wanneer.
        </p>
        <p>
          We vragen je ook om castreren of steriliseren met de koper te bespreken. Een kitten kan al vanaf ongeveer vier maanden
          vruchtbaar zijn. Spreek af wie het regelt en wanneer, en zet het in de{' '}
          <Link href="/koopovereenkomst-kitten">koopovereenkomst</Link>. Vink het daarna aan bij
          “Gezondheid en vertrouwen”, dan zien kopers het ook. Gaat een kitten naar een fokker om mee te fokken, leg dat
          dan ook vast. Lees meer over <Link href="/kitten-castreren-steriliseren">castreren en steriliseren</Link>.
        </p>

        <h2>2. Niet te jong</h2>
        <p>
          Kittens verhuizen op zijn vroegst als ze 13 weken oud zijn. Valt je nestje onder een vereniging met een strengere regel,
          zoals 14 weken bij FIFe, dan volg je die. Waarom? In die eerste maanden leert een kitten bij zijn moeder en
          nestgenootjes spelen zonder te bijten en omgaan met andere katten. Kittens die te vroeg weggaan, hebben vaker last van
          angst of gedragsproblemen. Bovendien kunnen ze met 13 weken hun eerste twee entingen al hebben gehad.
        </p>

        <h2>3. De moeder in beeld</h2>
        <p>
          Op je nestjespagina staat een foto van de moeder, en dat is ook echt de moeder van dit nestje. Het liefst een foto van
          haar samen met haar kittens. Zonder foto van de moeder verschijnt je nestje niet in het overzicht. Bij een
          vondelingennestje, waarvan de moeder onbekend is, maken we een uitzondering. Die nestjes krijgen het label “Vondelingen”.
        </p>
        <p>
          Alle foto's op je nestjespagina zijn echte, onbewerkte foto's van je eigen kittens en hun moeder. AI-gegenereerde foto's
          zijn niet toegestaan. Waarom? Een koper moet precies kunnen zien hoe de kittens en hun moeder er nu echt uitzien.
        </p>
        <p>
          Heb je raskittens met stamboom? Zet er dan ook een foto van de vader bij als je die hebt — dat geeft kopers een
          completer beeld. Woont de dekkater bij een andere fokker, dan snappen we dat dit niet altijd lukt; verplicht is het
          daarom niet.
        </p>

        <h2>4. Een rasnaam en de rol van een stamboom</h2>
        <p>
          Een bevestigd ras, zoals Maine Coon of Brits Korthaar, hoort bij kittens waarvan de afstamming met een officiële
          stamboom is vastgelegd. Vul dan bij je nestje ook de stamboomorganisatie, je catterynaam en de naam van de vader in.
        </p>
        <p>
          Heeft je kitten geen stamboom, maar lijkt het qua uiterlijk of karakter sterk op een bepaald ras? Vul dan gewoon dat ras
          in bij “Ras van de kitten(s)”, en geef aan dat er geen stamboom is. Je pagina toont de rasnaam dan met het label
          “Zonder stamboom”, zodat kopers zien dat het jouw eigen inschatting is. Lijkt het op twee rassen, vul dan beide in, en
          is het een gewone huiskat, vul dan “Huiskat” in.
        </p>
        <p>
          Een kitten zonder stamboom kan natuurlijk net zo lief, mooi en bijzonder zijn. Wel is het belangrijk om eerlijk te
          zijn over wat officieel is vastgelegd. Termen als ‘raszuiver’, ‘rasecht’ en ‘volbloed’ zijn daarom voorbehouden aan
          kittens met een stamboom.
        </p>
        <p>Zo krijgt ieder kitten een eerlijke presentatie en weten toekomstige baasjes precies wat ze mogen verwachten.</p>
        <p>
          Elk nestje krijgt een label. “Cattery · met stamboom” is voor nestjes met stamboom van een cattery die is aangesloten
          bij een stamboomorganisatie; kopers zien dan je catterynaam en de organisatie. Alle andere nestjes krijgen het label
          “Particulier”. Beide labels zijn gelijkwaardig: ze laten alleen zien met wie je te maken hebt. Upload je een bewijs van
          inschrijving bij je rasvereniging en keuren wij dat goed, dan krijg je er het label “Cattery gecontroleerd” bij. Klopt de catterynaam of
          de organisatie niet, dan kan dat leiden tot verwijdering uit het overzicht. Twijfelt Nestje, dan kunnen we vragen om een
          bewijs van inschrijving bij je rasvereniging.
        </p>

        <h2>5. Niet te vaak</h2>
        <p>
          Je hebt maximaal 2 lopende nestjes tegelijk, en maximaal 4 nestjes per 12 maanden. Een poes heeft maximaal 2 nestjes
          per 12 maanden en 3 per 24 maanden, zoals ook verenigingen voorschrijven. Vang je vaker vondelingen op, of ben je een
          opvang? Neem dan contact op, dan kijken we samen wat er kan.
        </p>

        <h2>6. Verboden rassen</h2>
        <p>
          In Nederland mag niet worden gefokt met naaktkatten, katten met vouworen zoals de Scottish Fold, en katten met een te
          korte snuit. Zulke nestjes kunnen niet op Nestje.
        </p>

        <h2 id="herplaatsen">7. Herplaatsen: eerlijk en zorgvuldig</h2>
        <p>
          Een kitten of kat herplaatsen is soms de beste keuze, om veel verschillende redenen. Niet elke reden is van buiten
          zichtbaar, en we oordelen er niet over. Wel vragen we dit:
        </p>
        <ul>
          <li>Je herplaatst in het belang van de kat, en neemt de tijd om een passende, stabiele plek te vinden.</li>
          <li>
            Je bent eerlijk over de reden, het gedrag, de achtergrond en de gezondheid, ook over de minder makkelijke kanten.
            Verzwijg je bewust een bekend probleem, dan kan de pagina offline gaan.
          </li>
          <li>Je plaatst alleen een kat waar je zelf voor zorgt, als eigenaar of als opvang.</li>
          <li>
            Je vraagt een redelijke vergoeding, geen verkoopprijs. Gratis kan niet. Bij hogere bedragen kijken we even mee.
          </li>
          <li>
            Een kat vanaf een half jaar is gecastreerd of gesteriliseerd, en gechipt. Kan castreren om medische redenen niet,
            vermeld dat dan. Fokpoezen en dekkaters die nog niet geholpen zijn, horen hier niet thuis.
          </li>
          <li>Een kat die je via Nestje kreeg, bied je niet kort daarna opnieuw aan, tenzij het echt niet gaat. Vertel dat dan eerlijk.</li>
        </ul>

        <h2 id="dekkaters">8. Dekkaters</h2>
        <p>
          Dekkaters staan alleen op de catterypagina van een cattery die Nestje heeft gecontroleerd, nooit als losse
          advertentie. Een dekkater heeft een stamboom en dekt alleen poezen met stamboom. Nestje bekijkt elke dekkater
          voordat hij op de pagina komt. Een bewijs van de stamboom of van testuitslagen is niet verplicht: alleen bij wat
          Nestje met bewijs heeft bekeken, staat &ldquo;✓ bekeken door Nestje&rdquo;. Dekkaters zonder stamboom, of aanbod aan
          particulieren die &ldquo;een keer een nestje&rdquo; willen, horen niet op Nestje.
        </p>

        <h2>9. Eerlijk en samen opletten</h2>
        <p>
          Wat je over je kittens en hun ouders invult, klopt. Zie je een nestje dat niet aan deze regels voldoet, meld het dan via
          de link onderaan de nestjespagina. We bekijken elke melding. Houdt iemand zich niet aan de regels, dan halen we het
          nestje uit het overzicht en kunnen we het account afsluiten.
        </p>

      <Voet />
    </main>
  );
}
