import type { Metadata } from 'next';
import Link from 'next/link';
import ArtikelInfo from '@/components/ArtikelInfo';
import LeesOok from '@/components/LeesOok';
import OverDeSchrijver from '@/components/OverDeSchrijver';
import Voet from '@/components/Voet';
import { HERPLAATSING_PRIJS_SIGNAAL } from '@/lib/herplaatsing';

export const metadata: Metadata = {
  title: 'Een kat of kitten herplaatsen: zorgvuldig en eerlijk',
  description:
    'Moet je je kat of kitten herplaatsen, of wil je een herplaatste kat een nieuw thuis geven? Zo pak je het zorgvuldig aan: eerlijk over gedrag en gezondheid, een redelijke vergoeding en rustig wennen.',
  alternates: { canonical: '/kat-herplaatsen' },
};

export default function KatHerplaatsen() {
  return (
    <main className="wrap tekst">
      <div className="bar">
        <Link href="/kittens" className="brand">Nestje</Link>
      </div>
      <nav className="kruimel" aria-label="Kruimelpad">
        <Link href="/kenniscentrum">Kenniscentrum</Link> <span aria-hidden="true">›</span> <span>Een kat herplaatsen</span>
      </nav>

      <h1>Een kat of kitten herplaatsen: zorgvuldig en eerlijk</h1>
      <ArtikelInfo huidige="/kat-herplaatsen" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="artikel-hero" src="/kenniscentrum/kat-herplaatsen.jpg" alt="" />
      <p className="lead">
        Soms past het gewoon niet meer. Door een allergie, een verhuizing, een nieuwe baby, of een kat die niet met je andere
        kat overweg kan. Een kat herplaatsen is dan geen falen, maar kan juist de beste keuze zijn, als je het zorgvuldig
        doet.
      </p>

      <h2>Eerst: is herplaatsen echt de enige weg?</h2>
      <p>
        Soms is er een oplossing die je nog niet geprobeerd hebt. Plast je kat ineens naast de bak? Laat dan eerst de
        dierenarts kijken: vaak zit er een blaasontsteking of stress achter. Bij ruzie tussen katten kan een gedragsdeskundige
        helpen, net als meer krabpalen, bakken en rustplekken. Is het een allergie, overleg dan met je huisarts wat er kan.
        Heb je het geprobeerd en gaat het echt niet? Dan is een goede nieuwe plek zoeken heel verantwoordelijk.
      </p>

      <h2>Voor wie herplaatst</h2>
      <h3>Wees eerlijk, ook over de minder makkelijke kanten</h3>
      <p>
        Hoe eerlijker je bent, hoe beter de nieuwe plek past, en hoe kleiner de kans dat je kat na een paar weken weer terug
        moet. Vertel dus:
      </p>
      <ul>
        <li><strong>Waarom</strong> je kat een nieuw thuis zoekt. Er is geen goede of foute reden.</li>
        <li><strong>Het karakter en gedrag</strong>: aanhankelijk of op zichzelf, rustig of druk, schrikachtig, en wat hem stress geeft.</li>
        <li><strong>Met wie hij kan</strong>: andere katten, honden, kinderen. Weet je het niet, zeg dat dan ook.</li>
        <li><strong>Binnen of buiten</strong>: is hij gewend om naar buiten te gaan, of is het een echte binnenkat?</li>
        <li><strong>Gezondheid</strong>: vaccinaties, ziektes, medicijnen of een speciaal dieet.</li>
      </ul>
      <p>
        Een kat met een medisch probleem of een lastig karakter kan ook een fijne plek vinden, bij iemand die er bewust voor
        kiest. Verzwijg je het, dan loopt het vaak mis.
      </p>

      <h3>Neem de tijd voor de juiste plek</h3>
      <p>
        Kies niet de eerste die reageert, maar degene die past. Vraag hoe iemand woont, of er andere dieren of kinderen zijn,
        hoeveel ze thuis zijn, en of ze eerder katten hadden. Laat mensen eerst kennismaken voordat je een afspraak maakt.
      </p>

      <h3>Een redelijke vergoeding, geen verkoop</h3>
      <p>
        Vraag een kleine vergoeding, ook als het je vooral om een goed thuis gaat. Wie iets betaalt, heeft er meestal beter
        over nagedacht, en zo voorkom je dat je kat bij iemand terechtkomt die hem met slechte bedoelingen gratis ophaalt.
        Houd het wel redelijk: herplaatsen is geen verkoop. Op Nestje kan gratis niet, en bij bedragen boven
        € {HERPLAATSING_PRIJS_SIGNAAL} kijken we even mee.
      </p>

      <h3>Gecastreerd of gesteriliseerd, en gechipt</h3>
      <p>
        Een kat vanaf een half jaar verhuist het beste gecastreerd of gesteriliseerd. Zo komt er geen ongepland nestje bij, en
        is je kat rustiger. Zorg ook dat hij gechipt is, en zet de chipregistratie over op de nieuwe eigenaar bij de databank
        waar de chip geregistreerd staat.
      </p>

      <h3>Bij de overdracht</h3>
      <ul>
        <li>Geef het vaccinatieboekje en eventuele papieren van de dierenarts mee.</li>
        <li>Geef wat vertrouwde spullen mee: een dekentje, speeltje of krabpaal, en een paar dagen van het voer dat hij gewend is.</li>
        <li>Schrijf op wat je weet: voer, gewoontes, favoriete plekjes, en waar hij van schrikt.</li>
        <li>Spreek af wat er gebeurt als het toch niet lukt, bijvoorbeeld dat de kat dan bij jou terug kan komen.</li>
      </ul>

      <h2>Voor wie een herplaatste kat een thuis geeft</h2>
      <h3>Oordeel niet te snel</h3>
      <p>
        Achter een herplaatsing zit bijna altijd een verhaal, en vaak een moeilijke keuze. Niet elke reden is van buitenaf
        zichtbaar. Vraag er gerust naar, open en zonder oordeel: hoe meer je weet, hoe beter je kunt inschatten of de kat bij
        jou past.
      </p>

      <h3>Vragen die helpen</h3>
      <ul>
        <li>Hoe gedraagt hij zich met bezoek, kinderen of andere dieren?</li>
        <li>Is hij binnen gewend, of gaat hij naar buiten?</li>
        <li>Wat eet hij, en is hij gezond? Wanneer was hij voor het laatst bij de dierenarts?</li>
        <li>Is hij gecastreerd of gesteriliseerd, gevaccineerd en gechipt?</li>
        <li>Wat vindt hij fijn, en waar schrikt hij van?</li>
      </ul>

      <h3>Geef hem tijd om te wennen</h3>
      <p>
        Een volwassen kat heeft vaak meer tijd nodig om te wennen dan een kitten: soms een paar dagen, soms een paar weken.
        Begin met één rustige kamer met eten, water, een kattenbak en een schuilplek, en laat hem zelf het tempo bepalen.
        Verstoppen en weinig eten in de eerste dagen is heel normaal. Hoe je een kat rustig laat wennen, lees je in{' '}
        <Link href="/eerste-dagen">de eerste dagen met je kitten</Link>; dat werkt bij een volwassen kat net zo.
      </p>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Zo werkt herplaatsen op Nestje</h2>
        <p>
          Op Nestje vul je bij een herplaatsing per kat in wat past: binnen of buiten, en of hij kan met andere katten, honden
          en kinderen. Ook het gedrag, de achtergrond en de reden horen erbij. Kopers zien dat meteen op de pagina. Voordat
          een herplaatsing in het overzicht komt, kijken wij hem eerst na. Meer in de{' '}
          <Link href="/huisregels#herplaatsen">huisregels</Link>.
        </p>
        <p style={{ marginBottom: 0 }}>
          <Link className="btn ghost" href="/beheer/herplaatsing/nieuw">Kitten of kat herplaatsen</Link>
        </p>
      </div>

      <section className="klaar">
        <h2>Een herplaatste kat een thuis geven?</h2>
        <p>Bekijk alle kittens en katten die nu een nieuw thuis zoeken.</p>
        <Link className="btn accent" href="/kittens?soort=herplaatsing">Bekijk herplaatsingen →</Link>
      </section>

      <OverDeSchrijver huidige="/kat-herplaatsen" />

      <LeesOok huidige="/kat-herplaatsen" />

      <Voet />
    </main>
  );
}
