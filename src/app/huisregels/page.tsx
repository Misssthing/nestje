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
          Kittens zijn gechipt en hebben minstens hun eerste enting gehad voordat ze verhuizen. In Nestje kun je een kitten pas
          op “Verhuisd” zetten als dat is aangevinkt. Waarom? Met een chip vindt een kitten dat zoekraakt zijn weg terug naar
          huis, en de eerste enting beschermt tegen ziektes die voor jonge kittens heel gevaarlijk zijn.
        </p>

        <h2>2. Niet te jong</h2>
        <p>
          Kittens verhuizen op zijn vroegst als ze 12 weken oud zijn. Valt je nestje onder een vereniging met een strengere regel,
          zoals 14 weken bij FIFe, dan volg je die. Waarom? Tussen 8 en 12 weken leert een kitten bij zijn moeder en
          nestgenootjes spelen zonder te bijten en omgaan met andere katten. Kittens die te vroeg weggaan, hebben vaker last van
          angst of gedragsproblemen. Bovendien hebben ze met 12 weken hun eerste twee entingen gehad.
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
          Een rasnaam zoals Maine Coon of Brits Korthaar hoort bij kittens waarvan de afstamming met een officiële stamboom is
          vastgelegd. Bij het aanmelden van je nestje kun je dan ook de stamboomorganisatie en je catterynaam vermelden.
        </p>
        <p>
          Heeft je kitten geen stamboom, maar vind je dat het qua uiterlijk of karakter sterk op een bepaald ras lijkt? Dan kun
          je dit aangeven bij ‘Kittens lijken op’ wanneer je je nestje aanmeldt. Zo krijgen ook deze kittens een eigen plek op de
          website, duidelijk onderscheiden van kittens met een bevestigde stamboom.
        </p>
        <p>
          Een kitten zonder stamboom kan natuurlijk net zo lief, mooi en bijzonder zijn. Wel is het belangrijk om eerlijk te
          zijn over wat officieel is vastgelegd. Termen als ‘raszuiver’, ‘rasecht’ en ‘volbloed’ zijn daarom voorbehouden aan
          kittens met een stamboom.
        </p>
        <p>Zo krijgt ieder kitten een eerlijke presentatie en weten toekomstige baasjes precies wat ze mogen verwachten.</p>
        <p>
          Elk nestje krijgt een label. “Fokker” is voor nestjes met stamboom van een cattery die is aangesloten bij een
          stamboomorganisatie; kopers zien dan je catterynaam en de organisatie. Alle andere nestjes krijgen het label
          “Particulier”. Beide labels zijn gelijkwaardig: ze laten alleen zien met wie je te maken hebt. Klopt de catterynaam of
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

        <h2>7. Eerlijk en samen opletten</h2>
        <p>
          Wat je over je kittens en hun ouders invult, klopt. Zie je een nestje dat niet aan deze regels voldoet, meld het dan via
          de link onderaan de nestjespagina. We bekijken elke melding. Houdt iemand zich niet aan de regels, dan halen we het
          nestje uit het overzicht en kunnen we het account afsluiten.
        </p>

      <Voet />
    </main>
  );
}
