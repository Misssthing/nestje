import { datumISONL, geboorteMarge, prijsVerplicht } from '@/lib/nest';
import type { KittenMetFotos, Nest, NestFoto, Profiel } from '@/lib/types';
import { ALLE_VELDEN } from '@/lib/vertrouwen';

/**
 * Wie mag nestjes controleren voor het overzicht. Standaard nestje@kattenverzorging.com.
 * In Vercel aan te passen met ADMIN_EMAIL, ook met meerdere adressen: "nestje@kattenverzorging.com, jij@gmail.com".
 * Meldingen gaan naar het eerste adres.
 */
export const ADMIN_EMAILS = (process.env.ADMIN_EMAIL ?? 'nestje@kattenverzorging.com')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
export const ADMIN_EMAIL = ADMIN_EMAILS[0];
export const isAdmin = (email?: string | null) => Boolean(email) && ADMIN_EMAILS.includes(email!.toLowerCase());

/**
 * Zelfde regel als de SQL-functie nestje_stamboom_compleet (zie migratie 20261130020000): bij een
 * herplaatsing is "Stamboom: Ja" op zich al genoeg om de rasnaam te tonen (geen cattery of vader).
 * Bij een gewoon nestje zijn organisatie, catterynaam en naam van de vader ook nodig voor het label
 * "Cattery · met stamboom". Gebruikt op de controlepagina, zodat die hetzelfde oordeelt als de database.
 */
export function stamboomCompleet(nest: { soort: string; stamboom_organisatie: string | null; cattery: string | null; vader_naam: string | null }): boolean {
  if (nest.soort === 'herplaatsing') return true;
  return Boolean(nest.stamboom_organisatie && nest.cattery?.trim() && nest.vader_naam?.trim());
}

/**
 * Stamboom op Ja, maar rasvereniging, catterynaam of naam van de vader ontbreekt nog. Dan ligt de bal
 * bij de verkoper (de checklist toont het als verplichte stap met ster), niet bij Nestje: zo'n nestje
 * staat niet in "Wacht op controle" en geeft geen mail aan de beheerder. Vult de verkoper het aan, dan
 * zet de trigger nestje_controle het vanzelf opnieuw op "wacht" met een nieuwe ter_controle_op, en
 * verschijnt het alsnog in de lijst (met mail).
 */
export const wachtOpStamboom = (r: { soort: string; stamboom: boolean | null; stamboom_organisatie: string | null; cattery: string | null; vader_naam: string | null }) =>
  r.stamboom === true && !stamboomCompleet(r);

/** Welke van de drie verplichte stamboomvelden zijn nog leeg? `veld` is het id van het invoerveld in NestForm. */
export function stamboomMist(n: { stamboom_organisatie: string | null; cattery: string | null; vader_naam: string | null }): { naam: string; veld: string }[] {
  return [
    ...(n.stamboom_organisatie ? [] : [{ naam: 'je rasvereniging', veld: 'veld-rasvereniging' }]),
    ...(n.cattery?.trim() ? [] : [{ naam: 'je catterynaam', veld: 'veld-cattery' }]),
    ...(n.vader_naam?.trim() ? [] : [{ naam: 'de naam van de vader', veld: 'veld-vader' }]),
  ];
}

/**
 * Een net aangemaakt, nog kaal nestje (zonder moederfoto, geen vondeling) heeft nog niets om te
 * controleren en hoeft dus nog niet in de controlelijst te verschijnen. Gebruikt zowel op de
 * controlepagina zelf als voor het aantal in het "Controle"-blokje op het beheerscherm, zodat die twee
 * altijd hetzelfde tellen.
 */
export const klaarVoorControle = (r: { soort: string; moeder_foto: string | null }) =>
  r.soort === 'vondeling' || r.soort === 'herplaatsing' || Boolean(r.moeder_foto);

/**
 * Een "voorlopig negeren" telt alleen nog als de verkoper er sindsdien niets aan heeft veranderd
 * (anders was het nestje vanzelf al opnieuw "wacht op controle" geworden, met een nieuwere
 * ter_controle_op). Zelfde reden als hierboven: één plek voor deze regel, zodat de telling op het
 * beheerscherm nooit uit de pas loopt met wat er echt op de controlepagina staat.
 */
export const genegeerdActief = (r: { aanpassen_genegeerd_op: string | null; ter_controle_op: string | null }) =>
  r.aanpassen_genegeerd_op != null && (!r.ter_controle_op || r.aanpassen_genegeerd_op >= r.ter_controle_op);

/**
 * In het controle-archief: genegeerd en daarna (met de hand, of vanzelf na ARCHIEF_NA_DAGEN) opgeborgen.
 * Zelfde regel als genegeerdActief: past de verkoper iets aan, dan telt het archief niet meer.
 */
export const gearchiveerdActief = (r: { controle_gearchiveerd_op?: string | null; ter_controle_op: string | null }) =>
  r.controle_gearchiveerd_op != null && (!r.ter_controle_op || r.controle_gearchiveerd_op >= r.ter_controle_op);

/** Na zoveel dagen "voorlopig negeren" zonder aanpassing gaat een nestje vanzelf naar het archief. */
export const ARCHIEF_NA_DAGEN = 30;

/** Waar de checklist naartoe springt in het beheer */
export type Plek = 'nestfotos' | 'ouders' | 'kittens' | 'gegevens' | 'gezondheid' | 'overzicht' | 'profiel';

export type Stap = {
  id: string;
  tekst: string;
  uitleg: string;
  klaar: boolean;
  plek: Plek;
  /** Nodig om in het openbare overzicht te komen (anders alleen aanbevolen) */
  voorOverzicht: boolean;
  /** Nodig om je eigen nestjespagina/link te laten werken (los van goedkeuring — die gaat alleen over
   *  het overzicht, zie linkWerkt in Checklist.tsx en de kolom "vrijgegeven" in de database). */
  voorLink: boolean;
};

/** Vanaf dit moment is de vacht verplicht; oudere nestjes zijn vrijgesteld (zelfde als in SQL). Een eigen naam
 * is sinds 15 dec 2026 niet meer verplicht (zie lib/kittennaam). */
const NAAM_VACHT_VERPLICHT_VANAF = '2026-12-06T15:40:00Z';

/**
 * De stappen voor een compleet nestje, met wat al klaar is.
 *
 * LET OP: de stappen met voorOverzicht zijn een spiegel van de SQL-functies nestje_vrijgegeven en
 * nestje_kittens_compleet (migratie 20261207040000), die openbare_nesten en openbare_overzicht
 * gebruiken. Die functies zijn de echte regel; deze kopie is er alleen voor de live checklist in
 * beheer. Verander je hier iets aan de eisen, pas dan die functies mee aan (en andersom).
 */
export function stappen(nest: Nest, kittens: KittenMetFotos[], nestFotos: NestFoto[], profiel?: Profiel | null): Stap[] {
  const vondeling = nest.soort === 'vondeling';
  const naamVachtVerplicht = !nest.aangemaakt_op || Date.parse(nest.aangemaakt_op) >= Date.parse(NAAM_VACHT_VERPLICHT_VANAF);
  // Nog geen geboortedatum gehad? Dan zijn er vanzelfsprekend nog geen kittenfoto's — dat mag dan
  // nog geen eis zijn om in het overzicht te komen. Na de uitgerekende datum geldt nog een marge van
  // twee weken (zie geboorteMarge): bevallen gaat zelden op de dag, en de eerste weken zijn druk.
  const marge = geboorteMarge(nest);
  const verwacht = marge.nogNietVerplicht;
  const margeUitleg = `Nog niet verplicht: je hebt tot ${datumISONL(marge.tot)} de tijd om dit aan te vullen, wanneer het jou uitkomt.`;
  const lijst: Omit<Stap, 'voorLink'>[] = [];

  if (!vondeling) {
    lijst.push({
      id: 'moederfoto',
      tekst: 'Foto van de moeder',
      uitleg: 'Het liefst samen met haar kittens. Zonder deze foto komt je nestje niet in het overzicht.',
      klaar: Boolean(nest.moeder_foto),
      plek: 'ouders',
      voorOverzicht: true,
    });
  }
  lijst.push({
    id: 'ras',
    tekst: 'Ras van de kitten(s)',
    uitleg: 'Kies een rasnaam, of “Huiskat” als het een gewone huiskat is (ook bij een vondeling).',
    klaar: Boolean(nest.moeder_ras?.trim()),
    plek: 'gegevens',
    voorOverzicht: true,
  });
  lijst.push({
    id: 'whatsapp',
    tekst: 'Je WhatsApp-nummer',
    uitleg: 'Zo kunnen kopers je bereiken. Je nummer staat nooit als tekst op je pagina.',
    klaar: Boolean(nest.whatsapp_nummer),
    plek: 'gegevens',
    voorOverzicht: false,
  });
  lijst.push({
    id: 'kittenfotos',
    tekst: "Foto's van je kittens",
    uitleg: marge.verwacht
      ? 'Kan nog niet: de kittens zijn nog niet geboren. Zodra ze er zijn, heeft Nestje hier wel een foto van nodig.'
      : marge.inMarge
        ? margeUitleg
        : kittens.length
        ? 'Minstens één kittenfoto, en het liefst van elk kitten een. Zonder kittenfoto komt je nestje niet in het overzicht.'
        : 'Voeg eerst je kittens toe.',
    // Spiegel van nestje_kittens_compleet (SQL): minstens één kittenfoto, tenzij Nestje dit negeert.
    klaar: kittens.length > 0 && (Boolean(nest.kittenfoto_negeren) || kittens.some((k) => k.kitten_photos.length > 0)),
    plek: 'kittens',
    voorOverzicht: !verwacht,
  });
  lijst.push({
    id: 'namen',
    tekst: 'Kleur en prijs van elk kitten',
    uitleg: marge.verwacht
      ? 'Kan nog niet: de kittens zijn nog niet geboren.'
      : marge.inMarge
        ? margeUitleg
        : 'Geslacht, vacht en een eigen prijs of “prijs in overleg” (de prijs alleen bij kittens die vrij of in optie zijn). Zonder dit komt je nestje niet in het overzicht.',
    // Spiegel van nestje_kittens_compleet (SQL). Prijs is alleen verplicht zolang een kitten nog te koop is
    // (vrij/optie); vacht alleen bij nestjes van na de invoering (naam niet meer, 15 dec); geslacht niet bij een herplaatsing.
    klaar:
      kittens.length > 0 &&
      kittens.every(
        (k) =>
          (!naamVachtVerplicht || Boolean(k.vacht?.trim())) &&
          (nest.soort === 'herplaatsing' || Boolean(k.geslacht)) &&
          (k.prijs != null || Boolean(k.prijs_overleg) || nest.prijs != null || Boolean(nest.prijs_overleg) || !prijsVerplicht(k.status) || Boolean(nest.prijs_negeren)),
      ),
    plek: 'kittens',
    voorOverzicht: !verwacht,
  });
  lijst.push({
    id: 'nestfoto',
    tekst: 'Een foto van het hele nestje',
    uitleg: 'Komt bovenaan je pagina en in de afbeelding die WhatsApp en Facebook laten zien.',
    klaar: nestFotos.length > 0,
    plek: 'nestfotos',
    voorOverzicht: false,
  });
  if (nest.stamboom === true) {
    // Sinds 16 dec 2026 verplicht voor het overzicht (ster): zo ziet de verkoper meteen wat er nog
    // ontbreekt, en komt het nestje pas in de controlelijst van Nestje als dit compleet is (zie
    // wachtOpStamboom en controleLijsten). De eigen link hangt er niet van af (zie voorLink hieronder).
    lijst.push({
      id: 'stamboom',
      tekst: 'Stamboomgegevens',
      uitleg: 'Rasvereniging, catterynaam en de naam van de vader. Zonder deze drie komt je nestje niet in het overzicht en kan Nestje het nog niet bekijken. Vul in hetzelfde scherm ook de testuitslagen van de ouders in; een bewijs van inschrijving uploaden hoeft alleen als Nestje daarom vraagt.',
      klaar: stamboomCompleet(nest),
      plek: 'gegevens',
      voorOverzicht: nest.soort !== 'herplaatsing',
    });
  }
  lijst.push({
    id: 'gezondheid',
    tekst: 'Gezondheid en vertrouwen',
    uitleg: 'Vink aan wat geregeld is, zoals chip en entingen, en of kopers eerst mogen komen kijken.',
    klaar: ALLE_VELDEN.some((v) => Boolean(nest[v])),
    plek: 'gezondheid',
    voorOverzicht: false,
  });
  {
    // Ook bij vondelingen heeft de verkoper een profiel (zie "Over jou en je profielpagina" op Je
    // nestjes); alleen het fokker-label hierbij geldt uiteraard niet, want een vondeling heeft geen
    // stamboom.
    const fokker = nest.soort !== 'vondeling' && nest.stamboom === true;
    lijst.push({
      id: 'profiel',
      tekst: fokker ? 'Vertel wie je bent als fokker' : 'Vertel wie je bent',
      uitleg: fokker
        ? 'Je cattery, sinds wanneer je fokt, welke rassen en bij welke vereniging. Komt op je profielpagina en bij je nestjes.'
        : 'Een paar zinnen over jou en je katten. Kopers vertrouwen een verkoper die ze een beetje kennen.',
      klaar: Boolean(profiel?.intro?.trim()),
      plek: 'profiel',
      voorOverzicht: false,
    });
  }
  lijst.push({
    id: 'overzicht',
    tekst: 'In het overzicht van Nestje',
    uitleg: 'Zet bij “Gevonden worden op Nestje” het overzicht aan, dan kunnen kopers je ook zonder jouw eigen link vinden.',
    klaar: Boolean(nest.in_overzicht),
    plek: 'overzicht',
    voorOverzicht: true,
  });
  // Elke stap die nodig is voor het overzicht is ook nodig voor de eigen link — behalve deze laatste
  // stap zelf ("In het overzicht van Nestje" aanzetten): dat gaat alleen over de vermelding, niet over
  // of je pagina al bestaat. Ook de stamboomgegevens niet: zonder die drie staat je pagina er gewoon,
  // alleen zonder het label "met stamboom" (de SQL-functie nestje_vrijgegeven kijkt er ook niet naar).
  return lijst.map((s) => ({ ...s, voorLink: s.voorOverzicht && s.id !== 'overzicht' && s.id !== 'stamboom' }));
}
