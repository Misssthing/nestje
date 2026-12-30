import type { Metadata } from 'next';
import Link from 'next/link';
import Voet from '@/components/Voet';
import { CONFIG } from '@/lib/config';
import { ClarityKeuze } from '@/components/Clarity';

export const metadata: Metadata = { title: 'Privacyverklaring' };

const { bedrijf } = CONFIG;
const Mail = () => <a href={`mailto:${CONFIG.contactEmail}`}>{CONFIG.contactEmail}</a>;

export default function Privacy() {
  return (
    <main className="wrap tekst">
      <div className="bar"><Link href="/" className="brand">Nestje</Link></div>
      <h1>Privacyverklaring</h1>
      <p className="hint">Laatst bijgewerkt: {CONFIG.juridischBijgewerkt}</p>

      <h2>Wie zijn wij</h2>
      <p>
        Nestje is een dienst van {bedrijf.naam}, gevestigd in {bedrijf.plaats}, ingeschreven bij de Kamer van Koophandel
        onder nummer {bedrijf.kvk}. {bedrijf.naam} is ook de uitgever van kattenverzorging.com. Wij zijn
        verwerkingsverantwoordelijke voor de persoonsgegevens die via Nestje worden verwerkt. Vragen over privacy stuur je naar <Mail />.
      </p>

      <h2>Welke gegevens we verwerken</h2>
      <p><strong>Van verkopers:</strong></p>
      <ul>
        <li>Je e-mailadres, om je te laten inloggen met een inloglink of code.</li>
        <li>Wat je zelf over je nestje invult: woonplaats, geboortedatum van de kittens, prijs, en over de ouders naam, ras, gewicht, foto, beschrijving, stamboom en of ze getest zijn.</li>
        <li>Wat je over de kittens invult: namen, geslacht, vacht, karakter, status, gezondheidsgegevens (zoals chip en entingen) en foto’s.</li>
        <li>Je WhatsApp-nummer, zodat kopers contact met je kunnen opnemen.</li>
        <li>Een technische vingerafdruk van elke geüploade foto, en van je WhatsApp-nummer. Die zijn niet openbaar en alleen
          zichtbaar voor de beheerder van Nestje. We gebruiken ze uitsluitend om te zien of dezelfde foto of hetzelfde
          nummer ook bij een ander nestje voorkomt, zoals de huisregels voorschrijven. We delen ze met niemand.</li>
        <li>Een bewijs van inschrijving bij de rasvereniging, of de uitslag van een gezondheidstest, als je die uploadt. Behalve jijzelf
          kan alleen de beheerder van Nestje het bestand bekijken. Na goedkeuring verwijderen we het.</li>
        <li>Notities die je bij een kitten maakt, bijvoorbeeld voor wie het gereserveerd is. Die zijn alleen voor jou zichtbaar. Noteer over kopers niet meer dan je nodig hebt; je bent zelf verantwoordelijk voor wat je over anderen vastlegt.</li>
        <li>Technische gegevens die nodig zijn om de dienst te laten werken en te beveiligen, zoals IP-adres en tijdstip van inloggen, in de logbestanden van onze dienstverleners.</li>
      </ul>
      <p>
        <strong>Het overzicht van nestjes:</strong> alleen als je bij een nestje kiest voor “Tonen in het overzicht”, verschijnt
        het op nestje.kattenverzorging.com/kittens, met de naam van de moeder, je woonplaats, provincie, ras, prijs en een foto.
        Het overzicht en je nestjespagina zijn dan ook via zoekmachines te vinden. Je telefoonnummer en e-mailadres staan er nooit op. Je zet het op elk
        moment weer uit. Meldt een bezoeker een nestje, dan bewaren we die melding om haar te kunnen beoordelen.
      </p>
      <p>
        <strong>Van bezoekers van een nestjespagina:</strong> wij verzamelen geen persoonsgegevens. We tellen anoniem hoeveel
        bezoekers een pagina heeft en hoe vaak er op “Vraag naar …” wordt getikt, zonder cookies en zonder dat je als bezoeker
        herkenbaar wordt opgeslagen. Geef je toestemming via de balk onderaan het scherm, dan kijken we ook mee met Microsoft
        Clarity (zie hieronder). Onze dienstverleners houden korte tijd technische logbestanden bij, zoals het IP-adres, voor de
        beveiliging. Tik je op “Vraag naar …”, dan open je WhatsApp en vallen je gegevens onder de voorwaarden en het privacybeleid
        van WhatsApp.
      </p>

      <p>
        <strong>Van kopers op een wachtlijst:</strong> je naam, e-mailadres, woonplaats, je voorkeur en wat je over jezelf
        invult. Meld je je aan voor de wachtlijst van een nestje, dan ziet die verkoper deze gegevens. Op de raslijst ziet geen
        verkoper je gegevens, totdat je je zelf voor een nestje aanmeldt. We gebruiken je e-mailadres om je mails over de
        wachtlijst te sturen. In elke mail staat een link om je gegevens te wijzigen of je af te melden.
      </p>
      <p>
        <strong>Nieuwsbrief:</strong> alleen als je bij je aanmelding het vinkje voor de nieuwsbrief aanzet en dat daarna
        bevestigt via de mail die je van ons krijgt, sturen we je de Nestje-nieuwsbrief met tips over kittens. We bewaren
        daarvoor je e-mailadres, je naam, wanneer en met welke tekst je toestemming gaf, en wanneer je bevestigde. Je wachtlijst
        en de nieuwsbrief staan los van elkaar: je kunt het ene hebben zonder het andere. Afmelden kan altijd, via de link
        onderaan elke nieuwsbrief. Daarna bewaren we alleen je e-mailadres en de datum van afmelden, zodat we je niet opnieuw mailen.
      </p>

      <h2>Wat openbaar is</h2>
      <p>
        Alles wat je op je nestjespagina zet, is te zien voor iedereen die de link heeft: woonplaats, geboortedatum, prijs, de
        gegevens en foto’s van de ouders, de kittens met hun kenmerken en gezondheidsgegevens, en de nestfoto’s. Je e-mailadres en
        je notities zijn nooit zichtbaar. Je WhatsApp-nummer staat niet als tekst op de pagina, maar wie op “Vraag naar …” tikt,
        ziet je nummer in WhatsApp; dat is nodig om contact te kunnen opnemen. Zet daarom geen adres, achternaam of herkenbare
        details van je huis in teksten of op foto’s als je dat niet wilt delen.
      </p>
      <p>Nestjespagina’s worden alleen aangeboden aan zoekmachines als je zelf kiest voor “Tonen in het overzicht”. Anders zijn ze alleen te vinden voor wie de link heeft.</p>

      <h2>Waarom we dit doen</h2>
      <p>
        We verwerken je gegevens om de dienst te leveren die je zelf aanvraagt (uitvoering van de overeenkomst, artikel 6 lid 1
        sub b AVG) en om de dienst veilig en werkend te houden (gerechtvaardigd belang, artikel 6 lid 1 sub f AVG). Voor de
        nieuwsbrief vragen we je toestemming (artikel 6 lid 1 sub a AVG). Die kun je op elk moment intrekken.
      </p>

      <h2>Met wie we gegevens delen</h2>
      <ul>
        <li>
          <strong>Supabase</strong>, voor de database, het inloggen en de opslag van foto’s. De gegevens staan op servers in Londen
          (Verenigd Koninkrijk). De Europese Commissie heeft vastgesteld dat persoonsgegevens in het Verenigd Koninkrijk passend
          worden beschermd. Supabase is een Amerikaans bedrijf; voor eventuele doorgifte naar de Verenigde Staten gelden het
          EU-VS Data Privacy Framework en/of standaardcontractbepalingen.
        </li>
        <li>
          <strong>Vercel</strong>, voor de hosting van de website en de anonieme bezoekersstatistieken (Vercel Web Analytics,
          zonder cookies). Vercel kan gegevens verwerken in de Verenigde Staten; doorgifte
          gebeurt op basis van het EU-VS Data Privacy Framework en/of standaardcontractbepalingen.
        </li>
        <li>
          <strong>Microsoft</strong>, alleen als je toestemming geeft, voor Microsoft Clarity (zie “Statistieken met Clarity”).
          Microsoft kan gegevens verwerken in de Verenigde Staten; doorgifte gebeurt op basis van het EU-VS Data Privacy
          Framework en/of standaardcontractbepalingen.
        </li>
        <li><strong>Brevo</strong>, een Frans bedrijf, voor het versturen van de inlogmails, de wachtlijstmails en de nieuwsbrief, vanuit de Europese Unie.</li>
      </ul>
      <p>Met deze partijen gelden verwerkersafspraken. We verkopen je gegevens niet en gebruiken ze niet voor advertenties.</p>

      <h2>Cookies</h2>
      <p>
        Nestje gebruikt functionele cookies die nodig zijn om je ingelogd te houden. Er zijn geen advertentiecookies. De
        gewone bezoekersstatistieken werken zonder cookies. Alleen als je toestemming geeft voor Microsoft Clarity, plaatst
        Clarity twee cookies (_clck, één jaar, en _clsk, één dag). Je keuze zelf bewaren we in je browser (localStorage), niet
        in een cookie. Links naar kattenverzorging.com bevatten een kenmerk in het webadres (UTM-tag), zodat
        kattenverzorging.com kan zien dat je via Nestje kwam.
      </p>

      <h2 id="statistieken">Statistieken met Clarity</h2>
      <p>
        Met je toestemming gebruiken we Microsoft Clarity om te zien hoe bezoekers de site gebruiken: waar je klikt, hoe ver je
        scrolt en waar iets niet goed werkt. Clarity maakt daarvoor opnames van je bezoek en heatmaps. Wat je in formulieren
        typt, wordt niet opgenomen, en inlog- en beheerpagina’s worden nooit opgenomen. We gebruiken dit alleen om Nestje te
        verbeteren, niet voor advertenties. Opnames worden na 30 dagen gewist, heatmaps na 13 maanden. Je kunt je keuze altijd
        wijzigen:
      </p>
      <ClarityKeuze />

      <h2>Hoe lang we gegevens bewaren</h2>
      <p>
        Je gegevens blijven bewaard zolang je nestje en account bestaan. Verwijder je je nestje, dan halen we de pagina
        direct offline. De gegevens, foto’s en eventuele documenten wissen we ongeveer een week later, zodat een vergissing nog
        hersteld kan worden. Je account (e-mailadres) verwijderen we op verzoek. Na verwijdering kunnen gegevens nog korte tijd in
        back-ups of logbestanden van onze dienstverleners staan, waarna ze automatisch worden gewist.
      </p>

      <h2>Je rechten</h2>
      <p>
        Je hebt recht op inzage, correctie, verwijdering, beperking, overdraagbaarheid en bezwaar. Stuur een mail naar <Mail />; we
        reageren binnen een maand. Ben je niet tevreden over hoe we met je gegevens omgaan, dan kun je een klacht indienen bij de
        Autoriteit Persoonsgegevens.
      </p>

      <h2>Beveiliging</h2>
      <p>
        Verbindingen zijn versleuteld (https). Alleen jij kunt je nestje wijzigen; dat wordt in de database zelf afgedwongen.
        Inloggen gaat zonder wachtwoord, via een eenmalige link of code.
      </p>

      <h2>Wijzigingen</h2>
      <p>We kunnen deze verklaring aanpassen. De datum bovenaan laat zien wanneer dat voor het laatst gebeurde.</p>
      <Voet />
    </main>
  );
}
