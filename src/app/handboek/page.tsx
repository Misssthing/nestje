import type { Metadata } from 'next';
import Link from 'next/link';
import Voet from '@/components/Voet';

export const metadata: Metadata = {
  title: 'Handboek voor verkopers',
  description:
    'Zo werkt Nestje van begin tot eind: inloggen, je nestje in vijf stappen online zetten, delen, de wachtlijst en kittens laten verhuizen.',
};

export default function Handboek() {
  return (
    <main className="wrap tekst">
      <div className="bar">
        <Link href="/kittens" className="brand">Nestje</Link>
      </div>
      <h1>Handboek voor verkopers</h1>
      <p className="lead">
        Alles wat je moet weten om je nestje te plaatsen en kopers te vinden, van inloggen tot het laatste kitten dat
        verhuist. Lees het rustig één keer door. Onderweg helpt Nestje je ook zelf: bij elke stap zie je wat er nog mist.
      </p>

      <nav className="inhoudsopgave" aria-label="Inhoudsopgave">
        <strong>Inhoud</strong>
        <ul>
          <li><a href="#inloggen">1. Inloggen</a></li>
          <li><a href="#vijf-stappen">2. In vijf stappen online</a></li>
          <li><a href="#stap-profiel">3. Stap 1: je naam en je link</a></li>
          <li><a href="#stap-nestje">4. Stap 2: je nestje aanmaken</a></li>
          <li><a href="#stap-compleet">5. Stap 3: je nestje compleet maken</a></li>
          <li><a href="#ras-stamboom">6. Ras, stamboom en testuitslagen</a></li>
          <li><a href="#verwacht">7. Een verwacht nestje en de geboorte</a></li>
          <li><a href="#stap-over-jou">8. Stap 4: over jou</a></li>
          <li><a href="#stap-promoten">9. Stap 5: promoten en delen</a></li>
          <li><a href="#controle">10. Controle en het overzicht</a></li>
          <li><a href="#contact-zoeken">11. Hoe kopers contact zoeken</a></li>
          <li><a href="#wachtlijst">12. De wachtlijst</a></li>
          <li><a href="#status">13. Status bijhouden en verhuizen</a></li>
          <li><a href="#herplaatsing">14. Een kitten of kat herplaatsen</a></li>
          <li><a href="#afronden">15. Nestje afsluiten of verwijderen</a></li>
          <li><a href="#volgend-nestje">16. Je volgende nestje</a></li>
          <li><a href="#dekkaters">17. Dekkaters (alleen gecontroleerde catteries)</a></li>
        </ul>
      </nav>

      <h2 id="inloggen">1. Inloggen</h2>
      <p>
        Nestje werkt zonder wachtwoord. Je vult je e-mailadres in en krijgt een mail met een inloglink. Ben je nieuw? Dan
        maakt die link meteen je account aan, je hoeft je niet apart te registreren. Kom je terug, dan log je op precies
        dezelfde manier in.
      </p>
      <figure className="scherm">
        <img src="/handboek/inloggen.png" alt="Het inlogscherm van Nestje, met een veld voor je e-mailadres" />
        <figcaption>Inloggen gaat altijd met je e-mailadres, nooit met een wachtwoord.</figcaption>
      </figure>
      <p>
        Een inloglink werkt één keer en één uur lang. Werkt hij niet meer, vraag dan een nieuwe aan. Zet Nestje na het
        inloggen op je beginscherm (via het deelicoontje van je browser). Dan open je het voortaan met één tik en blijf je
        ingelogd zolang je dezelfde browser gebruikt. Op de pagina <Link href="/hulp">Hulp</Link> staan de stappen per
        toestel.
      </p>

      <h2 id="vijf-stappen">2. In vijf stappen online</h2>
      <p>
        Bij je allereerste nestje loop je vijf stappen door. Bovenaan het scherm zie je steeds waar je bent:
      </p>
      <ol>
        <li><strong>Naam en link</strong>: je naam en je eigen link op Nestje.</li>
        <li><strong>Nestje</strong>: de moeder, de geboortedatum en het aantal kittens.</li>
        <li><strong>Compleet maken</strong>: foto&apos;s, het ras en de gegevens van elk kitten.</li>
        <li><strong>Over jou</strong>: een foto en een stukje over jezelf.</li>
        <li><strong>Promoten</strong>: je link delen en een story-afbeelding downloaden.</li>
      </ol>
      <p>
        Je hoeft dit niet in één keer te doen. Stop je halverwege, dan ga je de volgende keer gewoon verder waar je was.
        Reken op ongeveer een kwartier als je de foto&apos;s al op je telefoon hebt staan. Bij een volgend nestje zie je
        deze stappen niet meer; zie <a href="#volgend-nestje">Je volgende nestje</a>.
      </p>

      <h2 id="stap-profiel">3. Stap 1: je naam en je link</h2>
      <p>
        Vul je eigen naam in, of de naam van je cattery of opvang. Die naam staat straks op al je nestjespagina&apos;s.
        Nestje maakt er meteen een link van, bijvoorbeeld nestje.kattenverzorging.com/van/cattery-de-spinner. Dat is je
        profielpagina, met al je lopende nestjes bij elkaar. Je kunt de link zelf aanpassen, zolang hij nog vrij is.
      </p>
      <p>
        Die link blijft altijd hetzelfde, ook als je later een nieuw nestje aanmaakt. Handig dus voor je bio op Instagram,
        je WhatsApp-status of je eigen website.
      </p>

      <h2 id="stap-nestje">4. Stap 2: je nestje aanmaken</h2>
      <p>Je vult maar een paar dingen in:</p>
      <ul>
        <li>
          <strong>Eigen poes of vondelingen.</strong> Bij vondelingen is een foto van de moeder niet nodig, en krijgt je
          pagina het label “Vondelingen”.
        </li>
        <li><strong>De naam van de moeder</strong>, of bij vondelingen een naam voor het nestje.</li>
        <li>
          <strong>De geboortedatum.</strong> Zijn de kittens er nog niet? Vul dan de uitgerekende datum in. Lees daarover
          meer bij <a href="#verwacht">Een verwacht nestje en de geboorte</a>.
        </li>
        <li>
          <strong>Het aantal kittens</strong>, je postcode en je huisnummer. Alleen je woonplaats komt op je pagina, nooit
          je straat of huisnummer.
        </li>
      </ul>
      <p>
        Met het aanmaken ga je akkoord met de <Link href="/huisregels">huisregels</Link>, zoals verhuizen op zijn
        vroegst na 13 weken en een echte foto van de moeder.
      </p>

      <h2 id="stap-compleet">5. Stap 3: je nestje compleet maken</h2>
      <p>
        Nu vul je je nestje aan. Bovenaan staat een checklist, <strong>Je nestjespagina compleet maken</strong>, die
        precies laat zien wat er nog mist. Tik op <strong>Naar invullen</strong> en je springt meteen naar de goede plek.
      </p>
      <p>
        <strong>De onderdelen met een sterretje zijn verplicht.</strong> Zodra die klaar zijn, werkt je eigen link en kun je
        hem delen. Dit zijn ze:
      </p>
      <ul>
        <li>
          <strong>Een foto van de moeder</strong>, het liefst samen met haar kittens. Zo zien kopers dat ze er echt bij is.
          Niet nodig bij vondelingen.
        </li>
        <li><strong>Het ras van de kittens.</strong> Is het een gewone huiskat, vul dan “Huiskat” in.</li>
        <li>
          <strong>Foto&apos;s van je kittens.</strong> Minstens één, maar het liefst een paar van elk kitten. Tik bij een
          kitten op het groene vak <strong>Foto&apos;s toevoegen</strong>. Je kiest ze uit je fotorol of maakt ze direct met
          je camera; Nestje verkleint ze vanzelf. De eerste foto is de omslag. Wil je een andere, tik dan op “Omslag” bij die
          foto.
        </li>
        <li>
          <strong>Geslacht, vacht en prijs van elk kitten.</strong> Een eigen naam mag, maar hoeft niet: zonder naam staat
          een kitten op je pagina als bijvoorbeeld “Zwarte kater”. Heb je nog
          geen vaste prijs, vink dan “Prijs in overleg” aan. Voor een kitten dat al gereserveerd of verhuisd is, hoeft de
          prijs niet meer.
        </li>
        <li>
          <strong>In het overzicht van Nestje.</strong> Zet dit aan bij “Gevonden worden op Nestje”. Dan kunnen kopers je
          ook vinden zonder jouw eigen link. Lees daarover meer bij <a href="#controle">Controle en het overzicht</a>.
        </li>
      </ul>
      <p>De andere punten op de checklist zijn niet verplicht, maar maken je pagina wel een stuk sterker:</p>
      <ul>
        <li>
          <strong>Je WhatsApp-nummer</strong>, bij Gegevens. Je nummer staat nergens als tekst op je pagina. Kopers tikken op
          een knop en WhatsApp opent vanzelf bij jou. Laat je het leeg, dan kunnen kopers zich alleen via de wachtlijst
          aanmelden.
        </li>
        <li>
          <strong>Een foto van het hele nestje.</strong> Die komt bovenaan je pagina en in de afbeelding die WhatsApp en
          Facebook laten zien als je je link deelt.
        </li>
        <li>
          <strong>Gezondheid en vertrouwen.</strong> Vink aan wat bij de verhuizing geregeld is, zoals de check bij de
          dierenarts, de entingen, ontworming en de chip. En of kopers eerst mogen komen kijken, of de moeder te zien is en
          of er een koopovereenkomst is. Wat je niet aanvinkt, komt niet op je pagina. Dit geldt voor het hele nestje.
          {' '}Nog geen koopovereenkomst? <a href="/downloads/koopovereenkomst-kitten-nestje.docx" download>Download ons gratis model (Word)</a>{' '}
          of lees eerst <Link href="/koopovereenkomst-kitten">wat erin hoort</Link>.
        </li>
        <li><strong>Stamboomgegevens</strong>, als je kittens een stamboom hebben (zie hieronder).</li>
      </ul>
      <figure className="scherm">
        <img src="/handboek/nestfotos.png" alt="Een nestfoto met de kittens die bij hun moeder drinken" />
        <figcaption>Een nestfoto zegt vaak meer dan duizend woorden. Ook eentje als deze mag.</figcaption>
      </figure>
      <p>
        Klaar? Tik onderaan bij Gegevens op <strong>Opslaan en verder</strong>. Mist er nog iets verplichts, dan zie je
        precies wat, met een knop om er meteen naartoe te gaan. Is alles klaar, dan ga je door naar stap 4.
      </p>
      <p>
        Lukt iets niet met opslaan? Dan staat de reden altijd onderaan bij Gegevens.
      </p>

      <h2 id="ras-stamboom">6. Ras, stamboom en testuitslagen</h2>
      <p>
        Bij het ras typ je gewoon wat je zelf denkt dat het is. Lijken de kittens op twee rassen, vul dan beide in met een
        “/” ertussen, bijvoorbeeld “Maine Coon/Ragdoll”. Weet je het niet, vul dan “Huiskat” in.
      </p>
      <p>Daarna geef je aan of de kittens een stamboom hebben. Op je pagina zien kopers dan één van deze labels:</p>
      <ul>
        <li>
          <strong>Zonder stamboom</strong>: je rasnaam staat erbij, maar kopers zien dat het jouw eigen inschatting is.
        </li>
        <li>
          <strong>Cattery · met stamboom</strong>: als je de organisatie, je catterynaam en de naam van de vader hebt
          ingevuld. Zolang een van die drie mist, sta je er gewoon als “Particulier”.
        </li>
        <li>
          <strong>Cattery gecontroleerd</strong>: als je een bewijs van inschrijving bij je vereniging uploadt en wij dat
          goedkeuren. Dan sta je ook bovenaan bij Catteries. Dit mag je altijd uit jezelf doen; zonder dit label is er niets
          mis met je nestje.
        </li>
      </ul>
      <p>
        Bij <strong>Stamboomgegevens en testen</strong> vul je per ouder de gezondheidstesten in, met de uitslag. Nestje
        stelt de gebruikelijke testen voor het ras al voor. Heb je de uitslag als foto of pdf? Upload hem dan bij de test.
        Wij bekijken hem, en daarna staat er een groen vinkje <strong>Bekeken door Nestje</strong> bij die test op je
        pagina. Klopt er iets niet aan de uitslag, dan krijg je een mail met de reden.
      </p>
      <p>
        Pas je later het ras, de stamboom of de foto van de moeder aan, dan bekijken we je nestje vanzelf opnieuw voor het
        overzicht. Je eigen link blijft gewoon werken.
      </p>

      <h2 id="verwacht">7. Een verwacht nestje en de geboorte</h2>
      <p>
        Je kunt je nestje al plaatsen voordat de kittens geboren zijn. Vul dan de uitgerekende datum in. Je pagina telt af
        tot de geboorte, en kopers kunnen zich alvast op je wachtlijst zetten.
      </p>
      <p>
        Zolang de kittens er nog niet zijn, zijn foto&apos;s, namen, geslacht, vacht en prijs van de kittens nog niet
        verplicht. Je pagina kan dus al online, met alleen de moeder, het ras en de uitgerekende datum.
      </p>
      <p>
        <strong>Na de uitgerekende datum krijg je twee weken de tijd.</strong> Een poes bevalt zelden precies op de dag, en
        de eerste weken met kittens zijn druk genoeg. In die twee weken blijft je pagina gewoon online zoals hij is. Bovenaan
        je nestje zie je dan de vraag hoe het met het nestje gaat, met twee knoppen:
      </p>
      <ul>
        <li>
          <strong>De kittens zijn er.</strong> Pas als je hierop tikt, krijgen mensen op je wachtlijst een mail dat de
          kittens geboren zijn. Nestje stuurt die mail dus nooit uit zichzelf.
        </li>
        <li><strong>Geboortedatum aanpassen</strong>, als het anders liep dan uitgerekend.</li>
      </ul>
      <p>
        Vul daarna, wanneer het jou uitkomt, per kitten de naam, het geslacht, de vacht, de prijs en een foto in. Je krijgt
        een rustige herinnering per mail, en vlak voor het einde van de twee weken nog één. Na die twee weken moet je
        nestje compleet zijn om online te blijven.
      </p>
      <p>
        Duurt het nog even, pas dan de datum aan. Is het anders gelopen dan je hoopte? Dan kun je je nestje onderaan de
        pagina afsluiten of verwijderen.
      </p>

      <h2 id="stap-over-jou">8. Stap 4: over jou</h2>
      <p>
        Kopers vertrouwen een verkoper die ze een beetje kennen. Voeg daarom een foto van jezelf toe en een paar zinnen over
        jou en je katten. Fok je, vertel dan ook sinds wanneer, welke rassen en bij welke vereniging. Je kunt ook links naar
        je website, Facebook of Instagram toevoegen: zo zien kopers dat je echt bestaat. Ben je een dierenopvang, vink dat
        dan aan.
      </p>
      <p>
        Dit vul je één keer in. Het komt op je profielpagina en als blokje “Over de verkoper” bij al je nestjes. Je past het
        later aan via <strong>Over jou en je profielpagina</strong>, onderaan “Je nestjes”.
      </p>
      <figure className="scherm">
        <img src="/handboek/profielpagina.png" alt="Het profiel met naam, foto, je vaste link en een stukje over jou" />
        <figcaption>Dit vul je één keer in. Het geldt voor al je nestjes.</figcaption>
      </figure>

      <h2 id="stap-promoten">9. Stap 5: promoten en delen</h2>
      <p>
        De meeste kopers komen via een link die je zelf deelt. Tik op <strong>Link kopiëren</strong> en plak hem in
        WhatsApp, op Facebook of in een buurtgroep, of gebruik de deelknoppen eronder. In WhatsApp en op Facebook verschijnt
        er automatisch een afbeelding bij, met je nestje erop.
      </p>
      <p>
        Op Marktplaats mag je geen link naar een andere site in je advertentie zetten. Plaats daar een gewone advertentie, en
        stuur de link pas als iemand reageert.
      </p>
      <p>
        Bij <strong>Nestupdate voor je story</strong> download je per kitten een afbeelding met foto, naam en aftelling,
        voor je story op Instagram, Facebook, TikTok of WhatsApp. Er staat geen prijs, “te koop” of telefoonnummer op, zodat
        het een update is en geen advertentie. Zet je link erbij met de linksticker, of in je bio. Je vindt deze afbeeldingen
        later ook bij elk kitten.
      </p>
      <p>
        Bij je nestje zie je ook hoe vaak je pagina is bekeken. Let op: Nestje is een eigen, onafhankelijk platform, niet
        hetzelfde als andere kittensites zoals nestjes.nl.
      </p>

      <h2 id="controle">10. Controle en het overzicht</h2>
      <p>
        Er zijn twee manieren waarop kopers je nestje vinden: via <strong>je eigen link</strong>, en via het
        <strong> overzicht</strong> op nestje.kattenverzorging.com/kittens, dat ook via Google te vinden is.
      </p>
      <ul>
        <li>
          <strong>Je eigen link werkt meteen</strong> zodra de verplichte onderdelen met een sterretje klaar zijn. Daar hoef
          je niet op ons te wachten.
        </li>
        <li>
          <strong>In het overzicht</strong> verschijnt je nestje pas als je het hebt aangezet en wij het hebben bekeken.
          Meestal is dat binnen 24 uur, en je krijgt een mail zodra het zover is. Je telefoonnummer staat ook in het
          overzicht nooit zichtbaar.
        </li>
      </ul>
      <p>Bovenaan je nestje zie je altijd hoe het ervoor staat:</p>
      <ul>
        <li><strong>Nog … stappen tot het overzicht</strong>: er mist nog iets verplichts.</li>
        <li><strong>In controle</strong>: wij bekijken je nestje. Je link werkt al.</li>
        <li>
          <strong>Pas je nestje aan voor het overzicht</strong>: ons viel iets op, en je ziet wat. Pas het aan en tik op
          “Ik heb het aangepast, controleer opnieuw”.
        </li>
        <li><strong>Je nestje staat in het overzicht</strong>: kopers vinden je nu ook via Nestje.</li>
      </ul>

      <h2 id="contact-zoeken">11. Hoe kopers contact zoeken</h2>
      <p>Daar zijn twee wegen voor, en het is goed om het verschil te kennen.</p>
      <p>
        <strong>De knop “Vraag naar …”</strong> bij een kitten opent bij de koper meteen WhatsApp, met jouw nummer al
        ingevuld. Dat gaat helemaal buiten Nestje om, alsof iemand je zomaar appt.
      </p>
      <p>
        <strong>De wachtlijst</strong> is iets anders. De koper vult een klein formulier in en komt op een lijst die alleen jij
        beheert. Daar is geen account voor nodig. Kopers kunnen zich ook op een <strong>raslijst</strong> zetten: dan
        krijgen ze een mail bij elk nieuw nestje met stamboom van hun ras. Meldt zo iemand zich bij jou aan, dan zie je
        “Via de raslijst” bij de naam.
      </p>

      <h2 id="wachtlijst">12. De wachtlijst</h2>
      <p>
        Je wachtlijst staat bij je nestje, onder <strong>Wachtlijst</strong>. Jij kiest zelf wie je een kitten aanbiedt:
      </p>
      <ul>
        <li>
          <strong>Aanbieden</strong>: de koper krijgt een mail en heeft 72 uur om ja of nee te zeggen. Zegt hij ja, dan is
          het kitten voor hem gereserveerd. Zegt hij nee of reageert hij niet, dan staat het kitten weer vrij en kies jij de
          volgende.
        </li>
        <li>
          <strong>Doorschuiven</strong>: heb je nog een ander lopend nestje, dan kun je iemand daarheen verplaatsen. Hij
          houdt zijn plek en krijgt er een mail over.
        </li>
        <li>
          <strong>Zelf iemand toevoegen</strong>: kreeg iemand interesse via WhatsApp, Marktplaats of gewoon mondeling? Voeg
          hem dan toe via “+ Zelf iemand toevoegen”. Zo staat iedereen op dezelfde lijst. Zo iemand kun je direct een kitten
          geven, zonder mail of wachttijd. Hij krijgt nooit mail van Nestje; het contact loopt helemaal via jou.
        </li>
        <li>
          <strong>Aantekening</strong>: bij elke naam kun je iets noteren dat alleen jij ziet, bijvoorbeeld “gebeld op 3
          november, wil liever een kater”.
        </li>
      </ul>
      <figure className="scherm">
        <img src="/handboek/wachtlijst.png" alt="Een wachtlijst-rij met naam, e-mail, voorkeur en een aantekening die alleen de verkoper ziet" />
        <figcaption>Zo ziet een aanmelding op je wachtlijst eruit, met de aantekening erbij.</figcaption>
      </figure>
      <p>
        <strong>Nestje stuurt de mails aan kopers automatisch</strong>: bij de aanmelding, bij een aanbod, bij ja of nee, en
        bij de geboorte zodra jij “De kittens zijn er” hebt aangetikt. Jij krijgt een mail bij een nieuwe aanmelding, als
        een koper ja of nee zegt of niet op tijd reageert, en een herinnering als er een tijdje niets met je wachtlijst is
        gebeurd.
      </p>
      <p>
        Is je nestje vol, of sluit je het af? Dan krijgen de mensen die nog wachten automatisch een mail met een paar andere
        nestjes van hetzelfde ras. Op je lijst staan ze dan grijs als “Gesloten”: je kunt nog terugzien wie er stond, maar ze
        krijgen geen mails meer over dit nestje.
      </p>
      <p>
        <strong>Belangrijk: Nestje stuurt nooit een persoonlijk bericht namens jou, en heeft geen chatfunctie.</strong> De
        mail- en WhatsApp-linkjes bij elke naam openen je eigen mailprogramma of WhatsApp. Beantwoord je de mail die je van
        Nestje krijgt over een nieuwe aanmelding, dan gaat je antwoord rechtstreeks naar die koper.
      </p>

      <h2 id="status">13. Status bijhouden en verhuizen</h2>
      <p>
        Tik bij een kitten op <strong>Vrij</strong>, <strong>Optie</strong>, <strong>Gereserveerd</strong> of
        <strong> Verhuisd</strong>. Kopers zien het meteen op je pagina. Bij “Optie” kunnen anderen nog naar het kitten
        vragen, als reserve. Zodra een kitten niet meer vrij is, verschijnt er een notitieveld dat alleen jij ziet,
        bijvoorbeeld voor de naam van de koper en de ophaaldag.
      </p>
      <p>
        We raden je van harte aan om een kitten te laten chippen en de eerste enting te geven voordat het verhuist. Verplicht
        is het niet. Staan die twee nog niet aangevinkt bij Gezondheid en vertrouwen, dan vraagt Nestje bij “Verhuisd” of het
        wel geregeld is. Zo niet, spreek dan met de koper af wie het regelt, en wanneer.
      </p>
      <figure className="scherm">
        <img src="/handboek/kitten-status.png" alt="Een kittenkaart met de statusknoppen Vrij, Optie, Gereserveerd en Verhuisd" />
        <figcaption>Eén tik op de status, en kopers zien het meteen op je pagina.</figcaption>
      </figure>

      <h2 id="herplaatsing">14. Een kitten of kat herplaatsen</h2>
      <p>
        Komt een kitten toch terug, moet je eigen kat een nieuw thuis vinden, of help je iemand anders daarbij? Dan is dat
        geen nieuw nestje. Gebruik daarvoor <strong>“+ Kitten of kat herplaatsen”</strong> op “Je nestjes”. Dat is een losse
        pagina voor één kitten of kat, zonder aftelling en zonder foto van de moeder. Vul het ras in (of “Huiskat”); een bevestigd ras kan ook
        hier alleen met stamboom. De prijs mag “In overleg” zijn, en er is ruimte voor het verhaal waarom het
        dier een nieuw thuis zoekt.
      </p>
      <p>
        <strong>Begin je op Nestje met een herplaatsing?</strong> Kies dan op het welkomstscherm “Herplaatsing aanmaken”.
        In plaats van de vijf stappen van een nestje loop je drie korte stappen door: <strong>Herplaatsing</strong> (je naam
        en de gegevens van het kitten), <strong>Compleet maken</strong> (foto&apos;s, ras, prijs) en <strong>Delen</strong>
        (je link en een afbeelding voor je story). Je naam komt op de pagina, zodat kopers zien bij wie het kitten woont.
      </p>
      <p>
        Moeten twee kittens samen verhuizen, bijvoorbeeld een broertje en zusje die aan elkaar gehecht zijn? Kies dan bij
        het aanmaken 2, of voeg later het tweede kitten toe met <strong>“+ Kitten dat samen verhuist”</strong>. Ze staan
        dan samen op één pagina, met één prijs voor beide, en kopers zien duidelijk dat ze alleen samen weggaan. Zet je
        er één op “Gereserveerd” of “Verhuisd”, dan gaat de ander vanzelf mee. Zijn ze niet op dezelfde dag geboren?
        Vink dan bij het aanmaken “Ze zijn niet op dezelfde dag geboren” aan; daarna pas je de geboortedatum per kitten aan
        in de kaart van dat kitten. Mogen ze ook los weg? Maak dan liever aparte herplaatsingen.
      </p>
      <figure className="scherm">
        <img src="/handboek/herplaatsing.png" alt="Het formulier “Kitten of kat herplaatsen”, met naam, ras, geboortedatum, prijs en het verhaal" />
        <figcaption>Een herplaatsing maak je via “+ Kitten of kat herplaatsen” op Je nestjes.</figcaption>
      </figure>
      <p>
        Staat een kitten in een van je eigen nestjes al op “Verhuisd” en komt het terug? Dan staat er bij dat kitten een knop
        <strong> “[naam] herplaatsen”</strong>. Daarmee maak je in één tik een herplaatsing, met naam, ras en
        contactgegevens al ingevuld. Je oorspronkelijke nestje blijft gewoon staan zoals het was.
      </p>
      <p>
        <strong>Eerlijk vertellen helpt.</strong> Bij een herplaatsing vragen we per kat of hij of zij kan met andere katten,
        honden en kinderen (“Weet ik niet” mag), om het gedrag en de achtergrond, en eventuele medische bijzonderheden. Ook
        de reden van herplaatsing hoort erbij. Er is geen goede of foute reden: hoe eerlijker, hoe beter de nieuwe plek past.
        Deze onderdelen zijn nodig om in het overzicht te komen. Een kat vanaf een half jaar is gecastreerd of gesteriliseerd
        en gechipt. Gratis herplaatsen kan niet; kies je “In overleg”, vul dan in wat je ongeveer vraagt. Dat bedrag ziet
        alleen Nestje. Meer in de <Link href="/huisregels#herplaatsen">huisregels</Link> en in het artikel{' '}
        <Link href="/kat-herplaatsen">Een kat of kitten herplaatsen</Link>.
      </p>
      <p>
        Herplaatsen kan voor kittens vanaf 13 weken en voor volwassen katten. Vanaf een jaar oud heet het op de pagina
        “kat” in plaats van “kitten”, en staat de leeftijd in maanden of jaren. Weet je de geboortedatum niet precies? Vul
        dan een schatting in.
      </p>

      <h2 id="afronden">15. Nestje afsluiten of verwijderen</h2>
      <p>
        Zijn alle kittens verhuisd? Kies dan onderaan je nestje voor <strong>Nestje afsluiten</strong>. Je pagina blijft
        bestaan en laat zien dat alle kittens een thuis hebben, en je nestje verdwijnt uit het overzicht. Je kunt het altijd
        weer openen.
      </p>
      <p>
        Met <strong>Nestje verwijderen</strong> is je pagina direct weg en werkt de link niet meer. Een week later wissen we
        ook alle foto&apos;s.
        Gebruik dat alleen als je de pagina helemaal niet meer wilt laten bestaan.
      </p>
      <figure className="scherm">
        <img src="/handboek/nestje-afsluiten.png" alt="Het blok “Nestje afsluiten of verwijderen” onderaan een nestje" />
        <figcaption>Onderaan je nestje vind je de knoppen om af te sluiten of te verwijderen.</figcaption>
      </figure>

      <h2 id="volgend-nestje">16. Je volgende nestje</h2>
      <p>
        Tik op “Je nestjes” op <strong>+ Nieuw nestje</strong>. Je naam, je profiel en je link heb je al, dus je begint meteen
        bij het nestje zelf, zonder de vijf stappen. Verder werkt alles hetzelfde: vul de verplichte onderdelen in, en je link
        werkt. Voor het overzicht bekijken we elk nieuw nestje opnieuw.
      </p>
      <p>
        Je hebt maximaal 2 lopende nestjes tegelijk, en maximaal 4 per 12 maanden. Meer daarover staat in de{' '}
        <Link href="/huisregels">huisregels</Link>.
      </p>

      <h2 id="dekkaters">17. Dekkaters (alleen gecontroleerde catteries)</h2>
      <p>
        Heeft Nestje je cattery gecontroleerd? Dan zie je op “Je nestjes” de knop <strong>Dekkaters</strong>. Daar zet je je
        dekkaters op je catterypagina. Ze staan niet als losse advertentie in het overzicht: andere fokkers vinden ze via je
        pagina.
      </p>
      <p>
        Per kater vul je de naam, het ras en een foto in. De stamboomorganisatie, het stamboomnummer en testuitslagen
        (zoals FIV/FeLV of de testen die bij je ras horen) mag je erbij zetten. Een bewijs uploaden is niet verplicht, maar
        alleen met bewijs krijgt iets op je pagina het vinkje: een foto of pdf van de stamboom geeft “Stamboom bekeken
        door Nestje”, een uitslag met bewijs geeft “✓ bekeken” bij die test. Zonder bewijs staat er geen vinkje. Nestje
        bekijkt elke kater; pas daarna staat hij op je pagina. Na het bekijken verwijderen we je bestanden.
      </p>
      <p>
        Je kunt ook je voorwaarden voor een dekking invullen, en een WhatsApp-nummer. Dat nummer staat niet op de pagina:
        fokkers krijgen een knop die WhatsApp opent. Pas je later de naam, het ras, de stamboom, de testen of de foto aan, dan
        kijken we opnieuw. Je kunt maximaal 6 dekkaters plaatsen.
      </p>

      <section className="klaar">
        <h2>Kom je er toch niet uit?</h2>
        <p>Bekijk de losse vragen en antwoorden op de hulppagina, of mail ons.</p>
        <Link className="btn accent" href="/hulp">Naar Hulp</Link>
      </section>

      <Voet />
    </main>
  );
}
