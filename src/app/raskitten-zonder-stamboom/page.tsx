import type { Metadata } from 'next';
import Link from 'next/link';
import ArtikelInfo from '@/components/ArtikelInfo';
import LeesOok from '@/components/LeesOok';
import OverDeSchrijver from '@/components/OverDeSchrijver';
import Voet from '@/components/Voet';

export const metadata: Metadata = {
  title: 'Raskitten zonder stamboom: waar moet je op letten?',
  description:
    '"De ouders hebben een stamboom, de kittens niet." Je ziet het vaak op Marktplaats en social media. Wat betekent dat, waarom wringt het, en welke vragen stel je de verkoper?',
  alternates: { canonical: '/raskitten-zonder-stamboom' },
};

export default function RaskittenZonderStamboom() {
  return (
    <main className="wrap tekst">
      <div className="bar">
        <Link href="/kittens" className="brand">Nestje</Link>
      </div>
      <nav className="kruimel" aria-label="Kruimelpad">
        <Link href="/kenniscentrum">Kenniscentrum</Link> <span aria-hidden="true">›</span> <span>Raskitten zonder stamboom</span>
      </nav>

      <h1>Raskitten zonder stamboom: waar moet je op letten?</h1>
      <ArtikelInfo huidige="/raskitten-zonder-stamboom" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="artikel-hero" src="/kenniscentrum/raskitten-zonder-stamboom.jpg" alt="" />
      <p className="lead">
        &ldquo;Vader en moeder hebben een stamboom, de kittens krijgen er geen.&rdquo; Op Marktplaats en social media zie
        je het vaak, meestal met een uitleg die redelijk klinkt. Toch is het een van de signalen waar je als koper beter
        even bij stil kunt staan.
      </p>

      <h2>Wat een stamboom wél is</h2>
      <p>
        Een stamboom is meer dan een papiertje met namen. Een fokker die bij een rasvereniging is aangesloten, laat het
        hele nestje daar registreren. De vereniging geeft dan voor elk kitten een stamboom af, als bewijs dat dit kitten
        echt van deze ouders is.
      </p>
      <p>
        Daar horen meestal ook regels bij, die per vereniging verschillen: bijvoorbeeld hoe oud een poes moet zijn voor
        een nestje, hoeveel nestjes ze mag krijgen, en soms welke gezondheidstesten de ouders moeten hebben. Een nestje
        mét stamboom is dus een nestje dat de vereniging kent.
      </p>
      <p>
        Klopt het dat een stamboom zelf niets zegt over de gezondheid van één kitten? Ja. Maar wat er omheen zit, zegt
        wel iets over hoe er gefokt wordt. Lees ook{' '}
        <Link href="/gezondheidstesten-kittens">gezondheidstesten bij kittens, uitgelegd</Link>.
      </p>

      <h2>&ldquo;Ouders met stamboom, kittens zonder&rdquo;: de gebruikelijke uitleg</h2>
      <p>De verklaringen die je dan leest of hoort, lijken vaak op elkaar:</p>
      <ul>
        <li>&ldquo;We willen niet dat er met onze kittens gefokt wordt.&rdquo;</li>
        <li>&ldquo;Een stamboom zegt niets over gezondheid.&rdquo;</li>
        <li>&ldquo;U kunt de stambomen van de ouders gewoon inzien.&rdquo;</li>
        <li>&ldquo;Zonder stamboom is het kitten goedkoper.&rdquo;</li>
      </ul>

      <h2>Waarom dat wringt</h2>
      <ul>
        <li>
          <strong>&ldquo;Niet voor de fok&rdquo; kan gewoon mét stamboom.</strong> De meeste verenigingen kunnen een
          stamboom afgeven met een fokbeperking erop. De stamboom weglaten is dus niet nodig om fokken te voorkomen. Meer
          daarover in <Link href="/niet-voor-de-fok">kitten niet voor de fok? Dit betekent het</Link>.
        </li>
        <li>
          <strong>De stambomen van de ouders bewijzen niets over deze kittens.</strong> Ze laten zien dat de ouders
          raskatten zijn, niet dat dit nestje van hen is. Zonder eigen stamboom kun jij later ook niet aantonen waar je
          kitten vandaan komt.
        </li>
        <li>
          <strong>De vereniging weet niet dat dit nestje bestaat.</strong> Wordt een nestje niet geregistreerd, dan ziet
          niemand hoe vaak de poes een nestje krijgt of hoe oud ze is. Bij veel verenigingen moet een aangesloten fokker
          elk nestje laten registreren; kittens zonder stamboom kunnen er dus op wijzen dat er buiten die regels om wordt
          gefokt.
        </li>
        <li>
          <strong>Het risico op broodfok.</strong> Zonder registratie en zonder regels kan een poes zo vaak een nestje
          krijgen als de verkoper wil. Dan draait het al snel om de opbrengst in plaats van om het welzijn van de poes, de
          kittens en het ras. Dat heet broodfok. Twee of meer nestjes tegelijk van één kater, steeds opnieuw kittens
          &ldquo;zonder stamboom&rdquo;, en ouders die je niet te zien krijgt, zijn signalen om alert op te zijn.
        </li>
        <li>
          <strong>Je betaalt vaak (bijna) de prijs van een raskitten.</strong> Zonder stamboom is het ras officieel niet
          vastgelegd. Dan hoort de prijs daar ook bij.
        </li>
      </ul>
      <p>
        Dat betekent niet dat elke verkoper met deze uitleg iets verkeerds doet. Wel dat het slim is om door te vragen.
      </p>

      <h2>Vragen die je de verkoper kunt stellen</h2>
      <ul>
        <li>Bij welke vereniging ben je aangesloten, en onder welke catterynaam? Die kun je zelf bij de vereniging navragen.</li>
        <li>Waarom geen stamboom met &ldquo;niet voor de fok&rdquo; erop?</li>
        <li>Hoeveel nestjes heeft deze poes al gehad, en hoe oud is ze?</li>
        <li>Zijn er nu meer nestjes tegelijk, en hoeveel nestjes per jaar heb je ongeveer?</li>
        <li>Welke gezondheidstesten hebben de ouders, en mag je de uitslagen zien?</li>
        <li>Mag je de moeder (en de kittens) bij de verkoper thuis zien?</li>
        <li>Krijg je een koopovereenkomst? Zie <Link href="/koopovereenkomst-kitten">een koopovereenkomst voor je kitten</Link>.</li>
      </ul>
      <p>
        Krijg je ontwijkende antwoorden, of wordt er gevraagd om snel een aanbetaling te doen? Neem dan rustig de tijd, of
        kijk verder.
      </p>

      <h2>Is een kitten zonder stamboom dan minder?</h2>
      <p>
        Nee. Een huiskat, een kruising of een kitten zonder papieren kan net zo lief, gezond en bijzonder zijn. Het gaat
        er alleen om dat het eerlijk wordt gebracht: dat je weet wat je koopt, en niet betaalt voor iets wat niet is
        vastgelegd.
      </p>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Zo doet Nestje het</h2>
        <p>
          Op Nestje wordt een ras alleen als bevestigd getoond als de kittens zelf een stamboom hebben. Heeft een kitten
          geen stamboom maar lijkt het op een ras, dan staat de rasnaam erbij met het label &ldquo;Zonder stamboom&rdquo;,
          zodat je ziet dat het om een inschatting van de verkoper gaat.
        </p>
        <p style={{ marginBottom: 0 }}>
          Elk nestje wordt bekeken voordat het online komt. Zie je bij een cattery &ldquo;Cattery gecontroleerd&rdquo;,
          dan heeft Nestje een bewijs van inschrijving bij de vereniging gezien. Meer in de{' '}
          <Link href="/huisregels">huisregels</Link>.
        </p>
      </div>

      <section className="klaar">
        <h2>Op zoek naar een kitten?</h2>
        <p>Bekijk alle nestjes die nu op Nestje staan.</p>
        <Link className="btn accent" href="/kittens">Bekijk kittens →</Link>
      </section>

      <OverDeSchrijver huidige="/raskitten-zonder-stamboom" />

      <LeesOok huidige="/raskitten-zonder-stamboom" />

      <Voet />
    </main>
  );
}
