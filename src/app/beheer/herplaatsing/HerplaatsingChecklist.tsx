'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useState } from 'react';
import { castratieVerwacht, eerlijkCompleet, eerlijkVerplicht, redenVerplicht } from '@/lib/herplaatsing';
import { dierWoord, isKatHerplaatsing, samenWoord } from '@/lib/nest';
import type { KittenMetFotos, Nest } from '@/lib/types';
import { GEZONDHEID_NEST } from '@/lib/vertrouwen';

type Props = {
  nest: Nest;
  /** Eén kitten, of een paar die samen verhuizen. */
  kittens: KittenMetFotos[];
  supabase: SupabaseClient;
  onNest: (patch: Partial<Nest>) => void;
};

/** Zelfde datum als in controle.ts en de SQL: vanaf dan zijn naam en vacht verplicht. */
const NAAM_VACHT_VERPLICHT_VANAF = '2026-12-06T15:40:00Z';

type Stap = {
  id: string;
  tekst: string;
  uitleg: string;
  klaar: boolean;
  plek: string;
  /** Nodig om in het openbare overzicht te komen (anders alleen aanbevolen) */
  voorOverzicht: boolean;
  /** Alleen nodig voor het overzicht (Nestje kijkt het na bij de controle); je eigen link werkt ook
   *  zonder. Zo blijft "link werkt" gelijk aan de SQL-functie nestje_vrijgegeven. */
  alleenOverzicht?: boolean;
};

/** Spring naar een onderdeel van deze pagina. */
function ganaar(plek: string) {
  const el = document.getElementById(plek);
  if (!el) return;
  const details = el.matches('details') ? (el as HTMLDetailsElement) : el.querySelector('details');
  if (details) details.open = true;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** De stappen van de checklist; ook gebruikt door de onboarding (HerplaatsingBeheer) om te weten of de link al werkt. */
export function herplaatsingStappen(nest: Nest, kittens: KittenMetFotos[]): Stap[] {
  const samen = kittens.length > 1;
  const kat = isKatHerplaatsing(nest);
  const naamVachtVerplicht = !nest.aangemaakt_op || Date.parse(nest.aangemaakt_op) >= Date.parse(NAAM_VACHT_VERPLICHT_VANAF);
  // Nieuwe herplaatsingen (stap 2, zie lib/herplaatsing): geen gratis katten, en bij "in overleg" een
  // richtbedrag dat alleen Nestje ziet. Eerlijke informatie, reden en castratie zijn nodig voor het overzicht.
  const nieuw = eerlijkVerplicht(nest);
  const prijsNest = nest.prijs != null || Boolean(nest.prijs_overleg);
  const wie = samen ? 'ze' : kittens[0]?.naam ?? 'het dier';

  const lijst: Stap[] = [
    {
      id: 'ras',
      tekst: 'Ras',
      uitleg: 'Vul bij Gegevens het ras in, of “Huiskat” als het een gewone huiskat is.',
      klaar: Boolean(nest.moeder_ras?.trim()),
      plek: 'sectie-gegevens',
      voorOverzicht: true,
    },
    {
      id: 'foto',
      tekst: samen ? `Foto’s van de ${dierWoord(kat, 2)}` : `Foto van ${kittens[0]?.naam ?? (kat ? 'de kat' : 'het kitten')}`,
      uitleg: samen
        ? `Minstens één foto, het liefst van ${kat ? 'elke kat' : 'elk kitten'}, en ook eentje van ze samen.`
        : 'Minstens één foto. Zonder foto werkt je link nog niet.',
      klaar: Boolean(nest.kittenfoto_negeren) || kittens.some((k) => k.kitten_photos.length > 0),
      plek: 'sectie-kitten',
      voorOverzicht: true,
    },
  ];
  if (naamVachtVerplicht) {
    lijst.push({
      id: 'namen',
      tekst: samen ? `Kleur van ${samenWoord(kittens.length)} ${dierWoord(kat, 2)}` : 'Kleur',
      uitleg: 'Klik de kleur van de vacht aan. Een eigen naam mag, maar hoeft niet: zonder naam tonen we bijv. “Zwarte kater”.',
      klaar: kittens.every((k) => Boolean(k.vacht?.trim())),
      plek: 'sectie-kitten',
      voorOverzicht: true,
    });
  }
  lijst.push({
    id: 'prijs',
    tekst: samen ? `Prijs voor ${samenWoord(kittens.length)} samen` : 'Prijs',
    uitleg: nieuw
      ? 'Vul bij Gegevens een vergoeding in (gratis kan niet), of vink “In overleg” aan.'
      : 'Vul bij Gegevens een prijs in, of vink “In overleg” aan.',
    klaar:
      prijsNest ||
      Boolean(nest.prijs_negeren) ||
      kittens.every((k) => k.prijs != null || Boolean(k.prijs_overleg) || !['vrij', 'optie'].includes(k.status)),
    plek: 'sectie-gegevens',
    voorOverzicht: true,
  });
  if (nieuw && nest.prijs_overleg) {
    lijst.push({
      id: 'richtprijs',
      tekst: 'Wat je ongeveer vraagt',
      uitleg: 'Je prijs is “in overleg”. Vul bij Gegevens in wat je ongeveer vraagt; alleen Nestje ziet dat bedrag.',
      klaar: nest.richtprijs != null,
      plek: 'sectie-gegevens',
      voorOverzicht: true,
      alleenOverzicht: true,
    });
  }
  if (nieuw) {
    lijst.push({
      id: 'reden',
      tekst: `Waarom ${wie} een nieuw thuis ${samen ? 'zoeken' : 'zoekt'}`,
      // Vanaf 18 dec 2026 ook de reden als keuze; oudere herplaatsingen alleen het verhaal.
      uitleg: redenVerplicht(nest)
        ? 'Kies bij Gegevens een reden en vertel eerlijk het verhaal. Er is geen goede of foute reden.'
        : 'Vertel bij Gegevens eerlijk waarom. Er is geen goede of foute reden.',
      klaar: Boolean(nest.herplaatsing_verhaal?.trim()) && (!redenVerplicht(nest) || Boolean(nest.herplaatsing_reden)),
      plek: 'sectie-gegevens',
      voorOverzicht: true,
      alleenOverzicht: true,
    });
    lijst.push({
      id: 'eerlijk',
      tekst: samen ? 'Wat past bij ze' : `Wat past bij ${wie}`,
      uitleg: 'Vul per kat in of hij of zij kan met andere katten, honden en kinderen, en vertel hoe hij of zij in huis is.',
      klaar: kittens.every(eerlijkCompleet),
      plek: 'sectie-kitten',
      voorOverzicht: true,
      alleenOverzicht: true,
    });
    if (castratieVerwacht(kittens.map((k) => k.geboortedatum || nest.geboortedatum))) {
      lijst.push({
        id: 'castratie',
        tekst: 'Gecastreerd of gesteriliseerd, en gechipt',
        uitleg:
          'Een kat vanaf een half jaar verhuist via Nestje gecastreerd of gesteriliseerd, en gechipt. Kan castreren om medische redenen niet? Schrijf dat bij Medisch, dan kijken wij mee.',
        klaar: Boolean(nest.gecastreerd && nest.gechipt),
        plek: 'sectie-gezondheid',
        voorOverzicht: true,
        alleenOverzicht: true,
      });
    }
  }
  if (nest.stamboom === true) {
    lijst.push({
      id: 'stamboom',
      tekst: 'Stamboomgegevens',
      uitleg: 'Organisatie, catterynaam en de naam van de vader. Niet nodig om “Stamboom: Ja” te tonen, maar geeft Nestje iets om te controleren.',
      klaar: Boolean(nest.stamboom_organisatie && nest.cattery?.trim() && nest.vader_naam?.trim()),
      plek: 'sectie-gegevens',
      voorOverzicht: false,
    });
  }
  lijst.push({
    id: 'gezondheid',
    tekst: 'Gezondheid',
    uitleg: 'Vink aan wat geregeld is, zoals chip en entingen.',
    klaar: GEZONDHEID_NEST.some(([v]) => Boolean(nest[v])),
    plek: 'sectie-gezondheid',
    voorOverzicht: false,
  });
  lijst.push({
    id: 'overzicht',
    tekst: 'In het overzicht van Nestje',
    uitleg: nest.in_overzicht
      ? 'Vul bij Gegevens je postcode en huisnummer in, dan kunnen kopers in de buurt je vinden.'
      : nest.provincie
        ? 'Zet bij “Gevonden worden op Nestje” het overzicht aan.'
        : 'Vul bij Gegevens je postcode en huisnummer in, en zet daarna bij “Gevonden worden op Nestje” het overzicht aan.',
    klaar: Boolean(nest.in_overzicht && nest.provincie),
    plek: 'sectie-overzicht',
    voorOverzicht: true,
  });

  return lijst;
}

/** Zelfde regel als bij een gewoon nestje: de link werkt zodra de stappen met een ster klaar zijn
 *  (behalve "In het overzicht" zelf), los van de controle door Nestje. */
export const linkWerktMet = (lijst: Stap[]) =>
  !lijst.some((s) => s.voorOverzicht && !s.alleenOverzicht && s.id !== 'overzicht' && !s.klaar);

/**
 * Lichte versie van de gewone Checklist (zie ../Checklist.tsx), toegespitst op een herplaatsing: geen
 * moederfoto nodig. De stappen met een ster volgen de SQL-functies nestje_vrijgegeven en
 * nestje_kittens_compleet: ras, een kittenfoto, per kitten naam en vacht (nieuwe herplaatsingen) en
 * een prijs of "in overleg". Geslacht is bij een herplaatsing niet verplicht. Je eigen link werkt
 * zodra die klaar zijn; de controle door Nestje gaat alleen over het overzicht.
 */
export default function HerplaatsingChecklist({ nest, kittens, supabase, onNest }: Props) {
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState('');
  const lijst = herplaatsingStappen(nest, kittens);

  const linkWerkt = linkWerktMet(lijst);

  const klaar = lijst.filter((s) => s.klaar).length;
  const alles = klaar === lijst.length;
  const missendVoorOverzicht = lijst.filter((s) => s.voorOverzicht && !s.klaar);

  async function opnieuw() {
    setBezig(true);
    setFout('');
    const { error } = await supabase.from('nests').update({ controle_status: 'wacht' }).eq('id', nest.id);
    setBezig(false);
    if (error) setFout('Opnieuw indienen lukte niet. Probeer het opnieuw.');
    else onNest({ controle_status: 'wacht' });
  }

  let stand: { soort: 'ok' | 'wacht' | 'actie' | 'info'; kop: string; tekst: string; knopPlek?: string };
  if (nest.afgerond) {
    stand = {
      soort: 'info',
      kop: 'Deze herplaatsing is afgerond',
      tekst: 'Je pagina blijft bestaan. De herplaatsing staat niet meer in het overzicht.',
    };
  } else if (nest.controle_status === 'aanpassen') {
    stand = {
      soort: 'actie',
      kop: 'Pas je herplaatsing aan voor het overzicht',
      tekst: nest.controle_reden?.trim() || 'Bij de controle viel ons iets op. Kijk je gegevens na.',
    };
  } else if (missendVoorOverzicht.length) {
    stand = {
      soort: 'info',
      kop: `Nog ${missendVoorOverzicht.length === 1 ? '1 stap' : `${missendVoorOverzicht.length} stappen`} tot het overzicht`,
      tekst: linkWerkt
        ? 'Je link werkt al en je kunt hem delen. Wil je ook in het overzicht, maak dan de stappen met een ster af.'
        : 'Je link werkt nog niet. Maak eerst de stappen met een ster af, dan kun je hem delen.',
      knopPlek: missendVoorOverzicht[0].plek,
    };
  } else if (nest.controle_status === 'wacht') {
    stand = {
      soort: 'wacht',
      kop: 'In controle',
      tekst: linkWerkt
        ? 'We bekijken deze herplaatsing voordat hij in het overzicht komt, meestal binnen 24 uur. Je krijgt een mail. Je link werkt al.'
        : 'We bekijken deze herplaatsing voordat hij in het overzicht komt, meestal binnen 24 uur. Je link werkt pas als de stappen met een ster klaar zijn.',
    };
  } else {
    stand = { soort: 'ok', kop: 'Staat in het overzicht', tekst: 'Kopers vinden deze herplaatsing nu ook via Nestje.' };
  }

  return (
    <section className="panel checklist" aria-labelledby="hcl-kop">
      <div className={`cl-stand ${stand.soort}`} role={stand.soort === 'actie' ? 'alert' : undefined}>
        <strong>{stand.kop}</strong>
        <p>{stand.tekst}</p>
        {stand.knopPlek && (
          <button className="btn primary klein" style={{ marginTop: 10 }} onClick={() => ganaar(stand.knopPlek!)}>
            Nu instellen
          </button>
        )}
        {stand.soort === 'actie' && (
          <>
            <p className="hint" style={{ margin: '6px 0 0' }}>
              Iets aangepast? Dan gaat deze herplaatsing vanzelf opnieuw in controle.
            </p>
            <button className="btn primary klein" style={{ marginTop: 10 }} disabled={bezig} onClick={opnieuw}>
              {bezig ? 'Bezig…' : 'Ik heb het aangepast, controleer opnieuw'}
            </button>
            {fout && <p className="fout">{fout}</p>}
          </>
        )}
      </div>

      <details open={!alles}>
        <summary className="cl-kop" id="hcl-kop">
          <span>Deze herplaatsing compleet maken</span>
          <span className="cl-teller">{klaar} van {lijst.length}</span>
        </summary>
        <div className="cl-balk" aria-hidden="true">
          <span style={{ width: `${(klaar / lijst.length) * 100}%` }} />
        </div>
        <ol className="cl-lijst">
          {lijst.map((s) => (
            <li key={s.id} className={s.klaar ? 'cl-klaar' : ''}>
              <span className="cl-vink" aria-hidden="true">{s.klaar ? '✓' : ''}</span>
              <div>
                <strong>
                  {s.tekst}
                  {s.voorOverzicht && <span className="cl-ster" title="Nodig voor het overzicht"> *</span>}
                </strong>
                {!s.klaar && <span className="cl-uitleg">{s.uitleg}</span>}
              </div>
              {!s.klaar && (
                <button className="linkknop" onClick={() => ganaar(s.plek)}>
                  Naar invullen
                </button>
              )}
              <span className="sr-only">{s.klaar ? 'Klaar' : 'Nog te doen'}</span>
            </li>
          ))}
        </ol>
        <p className="hint" style={{ marginBottom: 0 }}>* Nodig om in het overzicht van Nestje te komen.</p>
      </details>
    </section>
  );
}
