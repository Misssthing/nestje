'use client';

import { verwijderNestje, wisselKittenfotoNegeren, wisselPrijsNegeren, wisselVerborgen } from './acties';

/** Losse formuliertjes met bevestiging: dit werkt op een nestje van wie dan ook, direct. */
export default function VerwijderKnop({
  id,
  q,
  moederNaam,
  verborgen,
  kittenfotoNegeren,
  prijsNegeren,
}: {
  id: string;
  q: string;
  moederNaam: string;
  verborgen: boolean;
  kittenfotoNegeren: boolean;
  prijsNegeren: boolean;
}) {
  return (
    <>
      <form
        action={wisselKittenfotoNegeren}
        onSubmit={(e) => {
          const vraag = kittenfotoNegeren
            ? `Niet meer negeren: het nestje van ${moederNaam} weer uit het overzicht halen zodra er geen kittenfoto is?`
            : `Het nestje van ${moederNaam} toch in het overzicht tonen, ook zonder kittenfoto?`;
          if (!confirm(vraag)) e.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="q" value={q} />
        <input type="hidden" name="kittenfoto_negeren" value={kittenfotoNegeren ? '0' : '1'} />
        <button className="btn ghost klein" type="submit">
          {kittenfotoNegeren ? 'Kittenfoto weer verplichten' : 'Toon ook zonder kittenfoto'}
        </button>
      </form>
      <form
        action={wisselPrijsNegeren}
        onSubmit={(e) => {
          const vraag = prijsNegeren
            ? `Niet meer negeren: het nestje van ${moederNaam} weer uit het overzicht halen zodra een kitten geen prijs heeft?`
            : `Het nestje van ${moederNaam} toch in het overzicht tonen, ook als niet elk kitten een prijs heeft?`;
          if (!confirm(vraag)) e.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="q" value={q} />
        <input type="hidden" name="prijs_negeren" value={prijsNegeren ? '0' : '1'} />
        <button className="btn ghost klein" type="submit">
          {prijsNegeren ? 'Prijs weer verplichten' : 'Toon ook zonder prijs'}
        </button>
      </form>
      <form
        action={wisselVerborgen}
        onSubmit={(e) => {
          const vraag = verborgen
            ? `Het nestje van ${moederNaam} weer online zetten?`
            : `Het nestje van ${moederNaam} verbergen? De pagina gaat dan helemaal offline (ook de eigen link), tot je 'm weer online zet.`;
          if (!confirm(vraag)) e.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="q" value={q} />
        <input type="hidden" name="verborgen" value={verborgen ? '0' : '1'} />
        <button className="btn ghost klein" type="submit">{verborgen ? 'Weer online zetten' : 'Verbergen'}</button>
      </form>
      <form
        action={verwijderNestje}
        onSubmit={(e) => {
          if (!confirm(`Het nestje van ${moederNaam} helemaal verwijderen? Dat kan niet ongedaan worden.`)) e.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="q" value={q} />
        <button className="btn danger klein" type="submit">Verwijderen</button>
      </form>
    </>
  );
}
