import type { Metadata } from 'next';
import Link from 'next/link';
import ArtikelInfo from '@/components/ArtikelInfo';
import LeesOok from '@/components/LeesOok';
import OverDeSchrijver from '@/components/OverDeSchrijver';
import Voet from '@/components/Voet';

export const metadata: Metadata = {
  title: 'Koopovereenkomst voor een kitten: tips en voorbeelden',
  description:
    'Wat zet je in een koopovereenkomst voor een kitten? Lees wat erin hoort, met voorbeeldzinnen voor gezondheid, aanbetaling, niet voor de fok en terugplaatsing.',
  alternates: { canonical: '/koopovereenkomst-kitten' },
};

/** Een voorbeeldzin uit een koopovereenkomst, opgemaakt als citaat. */
function Voorbeeld({ children }: { children: React.ReactNode }) {
  return (
    <blockquote className="voorbeeldzin">
      <span className="voorbeeldzin-label">Voorbeeld</span>
      {children}
    </blockquote>
  );
}

const MODEL = '/downloads/koopovereenkomst-kitten-nestje.docx';

/** Opvallend blok met de downloadknop voor het Word-model. */
function Download() {
  return (
    <div className="download-blok">
      <div>
        <strong>Gratis model koopovereenkomst</strong>
        <span>Word-bestand met alle onderdelen uit dit artikel, invulvelden en keuzevakjes. Pas het aan naar jouw afspraken.</span>
      </div>
      <a className="btn primary" href={MODEL} download>Download (Word)</a>
    </div>
  );
}

export default function KoopovereenkomstKitten() {
  return (
    <main className="wrap tekst">
      <div className="bar">
        <Link href="/kittens" className="brand">Nestje</Link>
      </div>
      <nav className="kruimel" aria-label="Kruimelpad">
        <Link href="/kenniscentrum">Kenniscentrum</Link> <span aria-hidden="true">›</span> <span>Koopovereenkomst</span>
      </nav>

      <h1>Een koopovereenkomst voor je kitten</h1>
      <ArtikelInfo huidige="/koopovereenkomst-kitten" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="artikel-hero" src="/kenniscentrum/koopovereenkomst.jpg" alt="" />
      <p className="lead">
        Een kitten koop je niet zomaar. Een koopovereenkomst legt vast wat koper en verkoper met elkaar afspreken: over
        gezondheid, papieren, betaling en wat er gebeurt als het toch niet lukt. Dat voorkomt misverstanden, en het laat
        zien dat beide kanten het serieus nemen. In dit artikel lees je wat erin hoort, met voorbeeldzinnen die je kunt
        gebruiken. Of download meteen ons gratis model.
      </p>

      <Download />

      <h2>Waarom een koopovereenkomst?</h2>
      <ul>
        <li><strong>Duidelijkheid.</strong> Wat mondeling is afgesproken, vergeet je na een paar maanden. Op papier niet.</li>
        <li><strong>Bescherming voor de koper.</strong> Je weet wat je mag verwachten: welke entingen, welke papieren, welke garantie.</li>
        <li><strong>Bescherming voor de verkoper.</strong> Je legt vast wat je hebt meegegeven en welke afspraken er gelden, zoals niet fokken.</li>
        <li><strong>Bescherming voor de kitten.</strong> Een goede overeenkomst regelt ook wat er gebeurt als de kitten later niet kan blijven.</li>
      </ul>
      <p>
        Een serieuze fokker werkt bijna altijd met een koopovereenkomst. Ook als je als hobbyverkoper één nestje hebt,
        is het slim om de belangrijkste afspraken op te schrijven.
      </p>

      <h2>Wat hoort er in ieder geval in?</h2>

      <h3>1. Wie, wat en wanneer</h3>
      <p>
        Namen, adressen en telefoonnummers van koper en verkoper. Daarnaast een beschrijving van de kitten: naam, geslacht,
        geboortedatum, kleur, ras en het chipnummer. Vermeld ook de datum waarop de kitten verhuist.
      </p>
      <Voorbeeld>
        Verkoper verkoopt aan koper de kitten &ldquo;Mila&rdquo;, poes, geboren op 3 maart, kleur blue, ras Brits korthaar,
        chipnummer 528 140 000 123 456. De kitten verhuist op of na 2 juni, wanneer zij minimaal 12 weken oud is.
      </Voorbeeld>

      <h3>2. Prijs, aanbetaling en betaling</h3>
      <p>
        Spreek af wat de kitten kost, of er een aanbetaling is, en wat er met die aanbetaling gebeurt als de koop niet
        doorgaat. Juist hier ontstaan de meeste ruzies.
      </p>
      <Voorbeeld>
        De koopprijs bedraagt € 950. Bij reservering betaalt koper een aanbetaling van € 200. Het resterende bedrag van
        € 750 betaalt koper contant of per bank bij het ophalen van de kitten.
      </Voorbeeld>
      <Voorbeeld>
        Ziet koper af van de koop, dan blijft de aanbetaling bij de verkoper. Kan de verkoper de kitten niet leveren, bijvoorbeeld
        door ziekte of overlijden, dan krijgt koper de aanbetaling volledig terug.
      </Voorbeeld>

      <h3>3. Gezondheid bij verhuizing</h3>
      <p>
        Schrijf op in welke staat de kitten verhuist: ontwormd, ingeënt, gechipt en gecontroleerd door een dierenarts.
        Noem ook de gezondheidstesten van de ouderdieren, als die er zijn. Meer daarover lees je in{' '}
        <Link href="/gezondheidstesten-kittens">gezondheidstesten bij kittens, uitgelegd</Link>.
      </p>
      <Voorbeeld>
        De kitten is bij verhuizing twee keer ingeënt (kattenziekte en niesziekte), meerdere keren ontwormd, gechipt en
        geregistreerd, en op 28 mei door een dierenarts gezond bevonden. De moeder is PKD-negatief (DNA) en de vader
        heeft een goede hartecho (HCM) van januari dit jaar.
      </Voorbeeld>

      <h3>4. Wat er meegaat</h3>
      <p>
        Een lijstje voorkomt discussie achteraf: wat krijgt de koper mee bij het ophalen?
      </p>
      <Voorbeeld>
        Bij de kitten horen: het Europees dierenpaspoort, de stamboom (wordt nagestuurd zodra de vereniging die afgeeft),
        een gezondheidsverklaring van de dierenarts en een startpakket met voer voor één week.
      </Voorbeeld>

      <h3>5. Garantie en gebreken</h3>
      <p>
        Wat gebeurt er als de kitten kort na de verhuizing ziek blijkt, of later een erfelijke aandoening krijgt? Spreek
        af binnen welke termijn de koper moet melden, wie de dierenarts kiest en wat de oplossing is: terugbetaling,
        een deel van de dierenartskosten, of een andere kitten.
      </p>
      <Voorbeeld>
        Blijkt binnen 14 dagen na verhuizing dat de kitten een ziekte had die al aanwezig was bij verhuizing, dan meldt
        koper dit direct aan verkoper, met een verklaring van een dierenarts. Partijen overleggen dan over een passende
        oplossing, zoals vergoeding van de dierenartskosten tot maximaal de koopprijs.
      </Voorbeeld>
      <p>
        Let op: een overeenkomst kan de wettelijke rechten van een koper niet zomaar wegnemen. Koop je van een fokker die
        als bedrijf verkoopt, dan geldt het consumentenrecht en heb je als koper extra bescherming bij gebreken die snel na
        aankoop aan het licht komen. Bij een koop tussen twee particulieren is die bescherming kleiner, en zijn goede
        afspraken op papier nog belangrijker.
      </p>

      <h3>6. Niet voor de fok</h3>
      <p>
        Veel fokkers verkopen kittens als huisdier, niet voor de fok. Leg dat vast, en spreek af of er gecastreerd of
        gesteriliseerd moet worden. Waarom dat zo is, lees je in{' '}
        <Link href="/niet-voor-de-fok">kitten niet voor de fok? Dit betekent het</Link>.
      </p>
      <Voorbeeld>
        De kitten wordt verkocht als huisdier en niet voor de fok. Koper laat de kitten uiterlijk op de leeftijd van 6
        maanden steriliseren en stuurt verkoper hiervan een bewijs van de dierenarts. Pas daarna wordt de stamboom
        overgeschreven op naam van koper.
      </Voorbeeld>

      <h3>7. Als de kitten niet kan blijven</h3>
      <p>
        Het leven loopt soms anders: een allergie, een verhuizing, een scheiding. Een goede fokker wil weten waar zijn
        kittens terechtkomen, ook jaren later. Spreek daarom af dat de verkoper eerst wordt benaderd.
      </p>
      <Voorbeeld>
        Kan koper op enig moment niet meer voor de kat zorgen, dan neemt koper eerst contact op met verkoper. Verkoper
        helpt bij het vinden van een nieuw thuis of neemt de kat zelf terug. Koper verkoopt of geeft de kat niet door aan
        een asiel of dierenwinkel zonder dit eerst met verkoper te overleggen.
      </Voorbeeld>

      <h3>8. Verzorging en huisvesting</h3>
      <p>
        Sommige fokkers vragen de koper om een paar basisafspraken: de kat binnen houden of alleen een beveiligde tuin,
        jaarlijks naar de dierenarts, geen declawing. Houd het redelijk en uitvoerbaar.
      </p>
      <Voorbeeld>
        Koper zorgt voor jaarlijkse controle en vaccinatie door een dierenarts, en laat de kat niet vrij buiten lopen
        zolang zij niet gesteriliseerd is.
      </Voorbeeld>

      <h3>9. Handtekeningen</h3>
      <p>
        Beide partijen tekenen, en elk krijgt een eigen exemplaar. Een digitale handtekening of een getekende scan per mail
        werkt ook. Bewaar de overeenkomst samen met het dierenpaspoort.
      </p>

      <h2>Checklist voor kopers</h2>
      <ul className="tekenen">
        <li>Staat het chipnummer erin, en klopt het met het paspoort?</li>
        <li>Is duidelijk wat er met de aanbetaling gebeurt als de koop niet doorgaat?</li>
        <li>Staat erin welke entingen en gezondheidstesten er zijn gedaan?</li>
        <li>Is er een afspraak voor als de kitten kort na verhuizing ziek blijkt?</li>
        <li>Snap je elke afspraak, en is die voor jou haalbaar?</li>
      </ul>

      <Download />

      <h2>Rode vlaggen</h2>
      <ul className="vlaggen">
        <li>Er is helemaal geen overeenkomst, en de verkoper wil ook niets op papier zetten.</li>
        <li>De verkoper sluit elke aansprakelijkheid uit, ook voor ziektes die er al bij verhuizing waren.</li>
        <li>Je moet het volledige bedrag betalen voordat je de kitten hebt gezien.</li>
        <li>Boetes die buiten alle verhouding zijn, zoals duizenden euro&apos;s als je een keer te laat bent bij de dierenarts.</li>
        <li>De kitten mag al verhuizen voordat hij 12 weken oud is.</li>
      </ul>

      <h2>Tips voor verkopers</h2>
      <ul>
        <li>Stuur de overeenkomst vooraf toe, zodat de koper rustig kan lezen en vragen kan stellen.</li>
        <li>Schrijf in gewone taal. Een overeenkomst die niemand snapt, voorkomt geen ruzie.</li>
        <li>Spreek alleen dingen af die je ook echt wilt controleren of nakomen.</li>
        <li>Gebruik voor elk nestje hetzelfde model, en vul per kitten de gegevens in.</li>
        <li>Vermeld op je Nestje-pagina dat je met een koopovereenkomst werkt. Kopers zien dat graag.</li>
      </ul>

      <p className="klein-grijs">
        Dit artikel geeft algemene tips en is geen juridisch advies. Twijfel je over een bepaalde afspraak, of gaat het om
        een hoog bedrag? Vraag dan advies aan een jurist, of kijk bij je rasvereniging: veel verenigingen hebben een
        modelovereenkomst voor hun leden.
      </p>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Zo doet Nestje dat</h2>
        <p>
          Verkopers op Nestje kunnen op hun pagina aangeven dat ze met een koopovereenkomst werken. Je ziet dat als
          kenmerk bij het nestje, samen met andere afspraken zoals bezoek bij de moeder en het verhuizen vanaf 12 weken.
          Onze <Link href="/huisregels">huisregels</Link> leggen uit wat we verder van verkopers verwachten.
        </p>
      </div>

      <section className="klaar">
        <h2>Op zoek naar een kitten?</h2>
        <p>Bekijk alle nestjes die nu op Nestje staan.</p>
        <Link className="btn accent" href="/kittens">Naar het kittenoverzicht</Link>
      </section>

      <OverDeSchrijver huidige="/koopovereenkomst-kitten" />

      <LeesOok huidige="/koopovereenkomst-kitten" />

      <Voet />
    </main>
  );
}
