import type { Metadata } from 'next';
import Link from 'next/link';
import Voet from '@/components/Voet';
import { CONFIG } from '@/lib/config';

export const metadata: Metadata = { title: 'Hulp' };

const VRAGEN: { v: string; a: React.ReactNode }[] = [
  {
    v: 'Waar kan ik inloggen?',
    a: (
      <p>Op <Link href="/login">nestje.kattenverzorging.com/login</Link>. Vul daar je e-mailadres in en je krijgt een mail met een inloglink — een wachtwoord is niet nodig.</p>
    ),
  },
  {
    v: 'Ik krijg geen inlogmail',
    a: (
      <>
        <p>Kijk in je map Ongewenst of Spam, en bij Hotmail of Outlook ook in het tabblad Overige. Je kunt ook in je mailbox zoeken op “Nestje”. De mail komt van {CONFIG.contactEmail} en kan een paar minuten onderweg zijn.</p>
        <p>Staat hij bij Ongewenst? Markeer hem dan als “Geen ongewenste e-mail”, dan komt de volgende mail gewoon in je inbox. Controleer ook of je e-mailadres zonder tikfout is ingevuld.</p>
      </>
    ),
  },
  {
    v: 'De inloglink werkt niet',
    a: (
      <p>Een inloglink werkt één keer en één uur lang. Gebruik in plaats daarvan de code uit dezelfde mail: vul die in op het inlogscherm, direct na “Stuur inloglink”. Werkt ook dat niet, vraag dan een nieuwe mail aan en gebruik alleen die nieuwste.</p>
    ),
  },
  {
    v: 'Inloggen op mijn telefoon',
    a: (
      <>
        <p>Open de mail op je telefoon en tik op de knop. Gebruik je de Gmail-app of een andere mail-app, dan opent de link soms in een ingebouwde browser. Je bent dan alleen dáár ingelogd. Houd de knop in de mail ingedrukt en kies “Openen in Safari” of “Openen in Chrome”, of gebruik de code.</p>
        <p>Handig: zet Nestje daarna op je beginscherm via het deelknopje van je browser. Je blijft ingelogd zolang je dezelfde browser gebruikt.</p>
      </>
    ),
  },
  {
    v: 'Nestje als app-icoon op mijn telefoon',
    a: (
      <>
        <p>Dat kan, zonder dat je iets installeert uit een app store. Nestje opent dan voortaan vanuit een eigen icoontje, zonder adresbalk, rechtstreeks op je beheerscherm.</p>
        <p><strong>iPhone (Safari):</strong> open nestje.kattenverzorging.com in Safari, tik op het deelicoontje (vierkantje met pijltje omhoog) en kies “Zet op beginscherm”. Dit werkt alleen in Safari, niet in Chrome op de iPhone.</p>
        <p><strong>Android (Chrome):</strong> open de site in Chrome, tik rechtsboven op de drie puntjes en kies “App installeren” of “Zet op startscherm”.</p>
        <p><strong>Computer (Chrome):</strong> klik op het install-icoontje rechts in de adresbalk, of via de drie puntjes op “Nestje installeren”.</p>
      </>
    ),
  },
  {
    v: "Foto's toevoegen of wijzigen",
    a: (
      <p>Tik bij een kitten op het vakje met het plusje. Je kunt per kitten 5 foto’s toevoegen en voor het hele nestje 3 nestfoto’s. De eerste foto is de omslag; met de knop “Omslag” zet je een andere foto vooraan. Foto’s worden automatisch verkleind, dus je kunt ze gewoon uit je fotoalbum kiezen.</p>
    ),
  },
  {
    v: 'Kan ik kopers uitleg meegeven voor de eerste dagen?',
    a: (
      <p>Ja. Op <Link href="/eerste-dagen">De eerste dagen met je kitten</Link> staat hoe een kitten rustig went in zijn nieuwe huis. Stuur de link door, of download de PDF en print hem. Achterin staat een lijstje dat de koper bij jou navraagt, zoals het voer, de korrel en de volgende enting. Je kunt het ook alvast zelf invullen.</p>
    ),
  },
  {
    v: 'Een kitten op optie of gereserveerd zetten',
    a: (
      <p>Tik bij het kitten op “Optie”, “Gereserveerd” of “Verhuisd”. Kopers zien dat direct op je pagina. Bij “Optie” staat er “Onder optie” en kunnen anderen nog naar het kitten vragen, bijvoorbeeld als reserve. Bij “Gereserveerd” en “Verhuisd” verdwijnt de knop “Vraag naar …”. Er verschijnt dan ook een notitieveld dat alleen jij ziet, bijvoorbeeld voor de naam van de koper.</p>
    ),
  },
  {
    v: 'Kopers kunnen me niet bereiken',
    a: (
      <p>Controleer of je WhatsApp-nummer is ingevuld bij Gegevens. Zonder nummer verschijnt de knop “Vraag naar …” niet. De knop staat alleen bij kittens die nog vrij zijn.</p>
    ),
  },
  {
    v: 'Waar deel ik mijn link?',
    a: (
      <>
        <p>Tik in je beheer op “Link kopiëren” en plak hem in WhatsApp, op Facebook, in een buurtgroep of waar je maar wilt. In WhatsApp en op Facebook verschijnt automatisch een afbeelding met je nestje.</p>
        <p>Op Marktplaats zijn links naar andere websites in een advertentie niet zomaar toegestaan. Zet daar een gewone advertentie neer en stuur de link pas als iemand reageert.</p>
      </>
    ),
  },
  {
    v: 'Meerdere nestjes beheren',
    a: (
      <p>Na het inloggen zie je al je nestjes onder elkaar. Met “Nieuw nestje” maak je er een bij, elk met een eigen link. Zijn alle kittens verhuisd, kies dan onderaan je nestje voor “Nestje afsluiten”. De pagina blijft bestaan en laat zien dat alle kittens een thuis hebben.</p>
    ),
  },
  {
    v: 'Eén link voor al mijn nestjes',
    a: (
      <p>Heb je vaker een nestje? Zet dan in je overzicht de profielpagina aan. Je krijgt één vaste link met al je lopende nestjes, die je bijvoorbeeld in je Facebook-bio of op je website zet. Afgeronde nestjes verdwijnen er vanzelf van af. De profielpagina is helemaal optioneel en staat standaard uit.</p>
    ),
  },
  {
    v: 'Mijn nestje in het overzicht zetten',
    a: (
      <p>Open je nestje, ga naar “Gegevens”, kies je provincie en zet “Tonen in het overzicht van Nestje” op Aan. Je nestje staat dan op nestje.kattenverzorging.com/kittens zolang er kittens vrij of onder optie zijn. Het overzicht is ook via Google te vinden. Je nummer staat er niet op, en je kunt het op elk moment weer uitzetten.</p>
    ),
  },
  {
    v: 'De kittens zijn er nog niet',
    a: (
      <p>Maak je nestje gewoon al aan en vul bij de geboortedatum de uitgerekende datum in. Je pagina telt dan af tot de geboorte, en kopers kunnen via “Interesse in dit nestje” alvast laten weten dat ze belangstelling hebben. Zijn de kittens geboren, pas dan de datum aan naar de echte geboortedatum en voeg de kittens toe. De link blijft hetzelfde.</p>
    ),
  },
  {
    v: 'Waarom kan ik iets niet opslaan of geen nieuw nestje maken?',
    a: (
      <p>Nestje heeft <Link href="/huisregels">huisregels</Link> om kittens verantwoord te laten verhuizen. Zo verhuizen kittens op zijn vroegst na 13 weken, gebruik je een rasnaam alleen met stamboom, en heb je maximaal 2 lopende nestjes tegelijk. Als iets niet kan, zie je onderaan het blok “Gegevens” een melding met de reden. Kom je er niet uit? Mail ons gerust.</p>
    ),
  },
  {
    v: 'Mijn gegevens aanpassen',
    a: (
      <p>Log in en tik in “Je nestjes” op je nestje. Tik daarna op het blok “Gegevens van je nestje aanpassen” om het open te klappen. Daar wijzig je de moeder, de vader, de geboortedatum, de prijs, je WhatsApp-nummer en meer. Alles wordt vanzelf opgeslagen. Kittens pas je aan in hun eigen kaart, verder naar beneden.</p>
    ),
  },
  {
    v: 'Mijn nestje verwijderen',
    a: (
      <p>Open je nestje en scroll naar het blok “Nestje afsluiten of verwijderen”, onderaan. Zijn al je kittens verhuisd, kies dan liever “Nestje afsluiten”: je pagina blijft bewaard. Met “Nestje verwijderen” is je pagina direct weg. Een week later wissen we ook alle foto’s. Wil je ook je account laten verwijderen, mail ons dan.</p>
    ),
  },
];

export default function Hulp() {
  return (
    <main className="wrap tekst">
      <div className="bar">
        <Link href="/" className="brand">Nestje</Link>
      </div>
      <h1>Hulp</h1>
      <p>
        Antwoorden op de vragen die we het vaakst krijgen. Wil je het hele proces rustig doorlopen, van inloggen tot
        je eerste kitten die verhuist? Bekijk dan het <Link href="/handboek">handboek voor verkopers</Link>.
      </p>

      <div className="lijst" style={{ marginTop: 22 }}>
        {VRAGEN.map(({ v, a }) => (
          <details key={v} className="panel" style={{ margin: 0 }}>
            <summary style={{ fontSize: 18 }}>{v}</summary>
            <div className="hulp-antwoord">{a}</div>
          </details>
        ))}
      </div>

      <section className="klaar">
        <h2>Kom je er niet uit?</h2>
        <p>Stuur een mail met je vraag. Een screenshot helpt ons om snel te zien wat er aan de hand is.</p>
        <a className="btn accent" href={`mailto:${CONFIG.contactEmail}?subject=${encodeURIComponent('Hulp met Nestje')}`}>
          Mail {CONFIG.contactEmail}
        </a>
      </section>

      <Voet />
    </main>
  );
}
