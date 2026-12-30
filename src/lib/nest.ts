import type { Status } from './types';

const WEEK = 7 * 24 * 60 * 60 * 1000;

/**
 * Als de verbinding wegvalt (vooral op mobiel) kan een opslag anders eindeloos op "Bezig…" blijven
 * staan, zonder foutmelding en zonder dat de knop weer te gebruiken is. Hiermee stopt zo'n opslag
 * vanzelf na `ms` met een gewone fout, zodat de verkoper het opnieuw kan proberen.
 */
export function metTimeout<T>(belofte: PromiseLike<T>, ms = 15000): Promise<T> {
  return Promise.race([
    Promise.resolve(belofte),
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Geen reactie van de server.')), ms)),
  ]);
}

export function aftelling(geboortedatum: string, weken: number, nu = new Date()) {
  const geboren = new Date(`${geboortedatum}T12:00:00`);
  const verhuis = new Date(geboren);
  verhuis.setDate(verhuis.getDate() + weken * 7);
  const leeftijdWeken = Math.max(0, Math.floor((nu.getTime() - geboren.getTime()) / WEEK));
  const wekenTeGaan = Math.max(0, Math.ceil((verhuis.getTime() - nu.getTime()) / WEEK));
  const totaal = verhuis.getTime() - geboren.getTime();
  const voortgang = Math.min(100, Math.max(0, ((nu.getTime() - geboren.getTime()) / totaal) * 100));
  // Ligt de geboortedatum in de toekomst, dan is het een verwacht nestje (uitgerekende datum).
  const vandaag = vandaagISO(nu);
  const dagenTotGeboorte = Math.max(
    0,
    Math.round((Date.parse(`${geboortedatum}T00:00:00Z`) - Date.parse(`${vandaag}T00:00:00Z`)) / (24 * 60 * 60 * 1000)),
  );
  const verwacht = dagenTotGeboorte > 0;
  return { geboren, verhuis, leeftijdWeken, wekenTeGaan, voortgang, verwacht, dagenTotGeboorte };
}

/** Vandaag als JJJJ-MM-DD in Nederlandse tijd */
export function vandaagISO(nu = new Date()) {
  return nu.toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
}

/**
 * Marge na de uitgerekende datum. Een poes bevalt zelden precies op de dag, en de eerste weken met
 * kittens zijn druk. Daarom zijn naam, geslacht, vacht, prijs en kittenfoto's niet alleen vóór de
 * (uitgerekende) geboortedatum niet verplicht, maar ook nog GEBOORTE_MARGE_DAGEN daarna — mits het
 * nestje vóór die datum is aangemaakt (dus echt als verwacht nestje begon). Zelfde regel als de
 * SQL-functie nestje_kittens_nog_niet_verplicht (migratie 20261207010000).
 */
export const GEBOORTE_MARGE_DAGEN = 14;

/** JJJJ-MM-DD plus (of min) een aantal dagen */
export function plusDagenISO(iso: string, n: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 7 december (uit JJJJ-MM-DD) */
export const datumISONL = (iso: string) => datumNL(new Date(`${iso}T12:00:00Z`));

export function geboorteMarge(nest: { geboortedatum: string; aangemaakt_op?: string | null }, nu = new Date()) {
  const vandaag = vandaagISO(nu);
  const tot = plusDagenISO(nest.geboortedatum, GEBOORTE_MARGE_DAGEN);
  const verwacht = nest.geboortedatum > vandaag;
  const begonAlsVerwacht = Boolean(nest.aangemaakt_op) && vandaagISO(new Date(nest.aangemaakt_op!)) < nest.geboortedatum;
  const inMarge = !verwacht && begonAlsVerwacht && vandaag <= tot;
  const dagenOver = Math.round((Date.parse(`${tot}T00:00:00Z`) - Date.parse(`${vandaag}T00:00:00Z`)) / 864e5);
  return { verwacht, inMarge, nogNietVerplicht: verwacht || inMarge, tot, dagenOver };
}

/** Hoe ver vooruit een uitgerekende datum mag liggen */
export const MAX_DAGEN_VOORUIT = 100;

export const dagen = (n: number) => `${n} ${n === 1 ? 'dag' : 'dagen'}`;

export const datumNL = (d: Date) =>
  d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' });

export const prijsNL = (p: number) =>
  new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: p % 1 ? 2 : 0,
  }).format(p);

/** Een eigen prijs is alleen verplicht voor kittens die nog te koop zijn (vrij of in optie); voor een
 *  gereserveerd of verhuisd kitten doet de prijs er voor kopers niet meer toe. Zelfde regel als in de
 *  SQL-views openbare_overzicht en openbare_nesten. */
export const prijsVerplicht = (status: string) => status === 'vrij' || status === 'optie';

/** "€850" of, bij verschillende prijzen per kitten, "€850 – €950". Geen van beide ingevuld → null. */
export function prijsRangeNL(van: number | null | undefined, tot: number | null | undefined): string | null {
  if (van == null && tot == null) return null;
  if (van == null || tot == null || van === tot) return prijsNL(Number(van ?? tot));
  return `${prijsNL(Number(van))} – ${prijsNL(Number(tot))}`;
}

export const STATUS_LABEL: Record<Status, string> = {
  vrij: 'Vrij',
  optie: 'Optie',
  gereserveerd: 'Gereserveerd',
  verhuisd: 'Verhuisd',
};

export const STATUSSEN: Status[] = ['vrij', 'optie', 'gereserveerd', 'verhuisd'];

/** Labels zoals kopers ze zien op de openbare pagina */
export const STATUS_PUBLIEK: Record<Status, string> = {
  vrij: 'Vrij',
  optie: 'Onder optie',
  gereserveerd: 'Gereserveerd',
  verhuisd: 'Verhuisd',
};

/** 06-12345678, +31 6 1234 5678, 0031... → 31612345678. Ongeldig → null. */
export function normaliseerNummer(invoer: string): string | null {
  // "+49 (0)151 …": de nul tussen haakjes hoort niet bij het nummer als de landcode er al staat.
  const metLandcode = heeftLandcode(invoer);
  let n = (metLandcode ? invoer.replace(/\(0\)/, '') : invoer).replace(/\D/g, '');
  if (n.startsWith('00')) n = n.slice(2);
  else if (n.startsWith('0')) n = `31${n.slice(1)}`;
  return /^[1-9]\d{7,14}$/.test(n) ? n : null;
}

/** Bij een buitenlands adres laten we de landcode altijd staan, ook bij een Nederlands nummer (+31…). */
export function toonNummer(n: string | null, buitenland = false) {
  if (!n) return '';
  return n.startsWith('31') && !buitenland ? `0${n.slice(2)}` : `+${n}`;
}

const heeftLandcode = (invoer: string) => /^\s*\(?\s*(\+|00)/.test(invoer);

/** Keuzes bij "Provincie of land" die niet in Nederland liggen. */
const BUITENLAND = ['België', 'Duitsland', 'Spanje', 'Overig buitenland'];

/** "47533", "B-2000", "D-47533": cijfers zonder Nederlandse letters erachter. */
export const lijktBuitenlandsePostcode = (postcode: string) =>
  /^([A-Z]{1,2}-?)?\d{4,5}$/i.test(postcode.replace(/\s+/g, ''));

/** Het gekozen land telt; is er nog niets gekozen, dan kijken we naar de postcode. */
export function isBuitenland(adres: { provincie?: string | null; postcode?: string | null }) {
  if (adres.provincie) return BUITENLAND.includes(adres.provincie);
  return lijktBuitenlandsePostcode(adres.postcode ?? '');
}

/**
 * Een nummer als 0151… maken we Nederlands (+31), en dat klopt niet voor iemand in Duitsland of België.
 * Daarom vragen we bij een buitenlands adres om de landcode. Geeft de melding, of null als het goed is.
 */
export function nummerFout(invoer: string, buitenland = false): string | null {
  if (!invoer.trim()) return null;
  if (buitenland && !heeftLandcode(invoer))
    return 'Je woont buiten Nederland. Zet daarom de landcode voor je WhatsApp-nummer, bijvoorbeeld +49 151 23456789 (Duitsland) of +32 470 123456 (België). Is het een Nederlands nummer? Begin dan met +31.';
  if (!normaliseerNummer(invoer)) return 'Dit WhatsApp-nummer klopt niet. Gebruik bijvoorbeeld 06 12345678.';
  return null;
}

export function aantalKittens(n: number) {
  return `${n} ${n === 1 ? 'kitten' : 'kittens'}`;
}

export const PROVINCIES = [
  'Drenthe', 'Flevoland', 'Friesland', 'Gelderland', 'Groningen', 'Limburg',
  'Noord-Brabant', 'Noord-Holland', 'Overijssel', 'Utrecht', 'Zeeland', 'Zuid-Holland', 'België',
  'Duitsland', 'Spanje', 'Overig buitenland',
] as const;

/** Zonder stamboom: deze drie mag iedereen kiezen. */
export const RASSEN_ALGEMEEN = ['Huiskat', 'Kruising', 'Europese korthaar'];

/** Rassen met stamboom, op alfabet. Naaktkatten en katten met vouworen staan er bewust niet in (fokverbod). */
export const RASSEN_STAMBOOM = [
  'Abessijn', 'American Curl', 'Amerikaanse korthaar', 'Asian', 'Australian Mist', 'Balinees', 'Bengaal', 'Bombay',
  'Brits korthaar', 'Brits langhaar', 'Burmees', 'Burmilla', 'Chartreux', 'Cherubim', 'Cornish rex', 'Devon rex',
  'Egyptische mau', 'Exotic', 'German rex', 'Havana', 'Heilige Birmaan', 'Japanse bobtail', 'Khao Manee', 'Korat',
  'Kurilen bobtail', 'LaPerm', 'Maine Coon', 'Nebelung', 'Neva Masquerade', 'Noorse boskat', 'Ocicat',
  'Oosterse korthaar', 'Oosterse langhaar', 'Perzisch', 'Ragamuffin', 'Ragdoll', 'Russisch blauw', 'Savannah',
  'Selkirk rex', 'Seychellois', 'Siamees', 'Siberische kat', 'Singapura', 'Snowshoe', 'Sokoke', 'Somali', 'Thai',
  'Tiffanie', 'Tonkinees', 'Toyger', 'Turkse angora', 'Turkse van',
];

export const RASSEN = [...RASSEN_ALGEMEEN, ...RASSEN_STAMBOOM];

/** Afkortingen en andere schrijfwijzen die verkopers vaak intypen, met de nette rasnaam. Kleine letters. */
export const RAS_ALIASSEN: Record<string, string> = {
  bkh: 'Brits korthaar', 'britse korthaar': 'Brits korthaar', 'british shorthair': 'Brits korthaar', 'brits kort haar': 'Brits korthaar',
  blh: 'Brits langhaar', 'britse langhaar': 'Brits langhaar', 'british longhair': 'Brits langhaar', 'brits lang haar': 'Brits langhaar',
  mc: 'Maine Coon', mco: 'Maine Coon', mainecoon: 'Maine Coon', 'main coon': 'Maine Coon', 'maine coone': 'Maine Coon',
  nbk: 'Noorse boskat', nfo: 'Noorse boskat', 'noorse bos kat': 'Noorse boskat', 'norwegian forest cat': 'Noorse boskat',
  ekh: 'Europese korthaar', eur: 'Europese korthaar', 'europees korthaar': 'Europese korthaar',
  pers: 'Perzisch', perzer: 'Perzisch', perser: 'Perzisch', 'perzische kat': 'Perzisch',
  sib: 'Siberische kat', siberian: 'Siberische kat', 'siberische boskat': 'Siberische kat', siberiër: 'Siberische kat',
  ragdol: 'Ragdoll', bengal: 'Bengaal', bengaalse: 'Bengaal', birmaan: 'Heilige Birmaan', 'sacred birman': 'Heilige Birmaan',
  aziatische: 'Asian', 'aziatische korthaar': 'Asian', 'havana brown': 'Havana', 'japanese bobtail': 'Japanse bobtail',
  'kurilian bobtail': 'Kurilen bobtail', 'khao manee': 'Khao Manee', siamese: 'Siamees', abyssinian: 'Abessijn',
  'russian blue': 'Russisch blauw', 'turkish angora': 'Turkse angora', 'turkish van': 'Turkse van', burmese: 'Burmees',
  'egyptian mau': 'Egyptische mau', 'american shorthair': 'Amerikaanse korthaar', 'neva masquarade': 'Neva Masquerade',
  // Neva Masquerade wordt vaak samen met "Siberische" getypt. Het blijft Neva Masquerade; via RAS_OOK_BIJ
  // verschijnt het nestje toch ook bij het filter "Siberische kat".
  neva: 'Neva Masquerade', nem: 'Neva Masquerade', 'neva masq': 'Neva Masquerade', 'neva maskerade': 'Neva Masquerade',
  'siberische neva masquerade': 'Neva Masquerade', 'siberische neva masquarade': 'Neva Masquerade', 'siberische neva': 'Neva Masquerade',
  'siberian neva masquerade': 'Neva Masquerade', 'siberische kat neva masquerade': 'Neva Masquerade',
  'siberische kat (neva masquerade)': 'Neva Masquerade', 'siberische boskat neva masquerade': 'Neva Masquerade',
  'neva masquerade siberische kat': 'Neva Masquerade', 'neva masquerade (siberische kat)': 'Neva Masquerade',
  'huis kat': 'Huiskat', 'gewone huiskat': 'Huiskat', 'russisch blauwe': 'Russisch blauw', okh: 'Oosterse korthaar',
  'duitse rex': 'German rex', 'deutsch rex': 'German rex', 'german rex kat': 'German rex',
  // Cherubim is verwant aan de Ragdoll en wordt vaak samen met die naam getypt. Via RAS_OOK_BIJ staat het
  // nestje toch ook bij het filter "Ragdoll".
  cherubims: 'Cherubim', cherubin: 'Cherubim', 'cherubim kat': 'Cherubim', 'cherubim cat': 'Cherubim',
  'cherubim ragdoll': 'Cherubim', 'ragdoll cherubim': 'Cherubim', 'ragdoll (cherubim)': 'Cherubim', 'cherubim (ragdoll)': 'Cherubim',
  'amerikaanse curl': 'American Curl', americancurl: 'American Curl', 'american curl shorthair': 'American Curl', 'american curl longhair': 'American Curl',
};

/** Rassen die bij het rasfilter van een verwant ras ook meetellen. Neva Masquerade is bij FIFe een eigen ras,
 *  maar bij TICA/WCF een Siberische kat colourpoint: een koper die op "Siberische kat" zoekt, ziet ze dus ook.
 *  Andersom niet: wie op "Neva Masquerade" zoekt, wil alleen de colourpoints. Hetzelfde geldt voor
 *  Cherubim bij de Ragdoll. Sleutels in kleine letters. */
export const RAS_OOK_BIJ: Record<string, string[]> = {
  'siberische kat': ['Neva Masquerade'],
  ragdoll: ['Cherubim'],
};

/** Alle rassen (kleine letters) die bij het filter op dit ras horen: het ras zelf plus de verwante rassen. */
export function rassenBijFilter(ras: string): string[] {
  const l = ras.trim().toLowerCase();
  return [l, ...(RAS_OOK_BIJ[l] ?? []).map((r) => r.toLowerCase())];
}

/** Scheidingstekens tussen twee rassen in één veld, zoals “BKH x BLH” of “Ragdoll/Maine Coon”. */
export const RAS_SCHEIDING = /\s+(?:x|×|en)\s+|\s*[×/+&]\s*/i;

/** Eén rasnaam netjes: “bkh” → “Brits korthaar”, “maine coon” → “Maine Coon”. Onbekend blijft zoals getypt. */
function eenRasNetjes(deel: string) {
  const t = deel.trim().replace(/\s+/g, ' ');
  if (!t) return '';
  const l = t.toLowerCase();
  return RAS_ALIASSEN[l] ?? RASSEN.find((r) => r.toLowerCase() === l) ?? t;
}

/** De losse, nette rassen in één veld: “BKH x BLH” → [“Brits korthaar”, “Brits langhaar”]. */
export function rasDelen(waarde?: string | null): string[] {
  const delen = (waarde ?? '').split(RAS_SCHEIDING).map(eenRasNetjes).filter(Boolean);
  return [...new Map(delen.map((d) => [d.toLowerCase(), d])).values()];
}

/**
 * Rassen met een korthaar- en een langhaarvariant die in één nest kunnen voorkomen. Bij zo'n nestje
 * kiest de verkoper per kitten welk van de twee het is (kolom kittens.ras). Zelfde lijst als de
 * check op kittens.ras in de database (migratie 20261208020000).
 */
export const RAS_PAREN: readonly (readonly [string, string])[] = [
  ['Brits korthaar', 'Brits langhaar'],
  ['Exotic', 'Perzisch'],
  ['Oosterse korthaar', 'Oosterse langhaar'],
  ['Siamees', 'Balinees'],
  ['Abessijn', 'Somali'],
  ['Burmilla', 'Tiffanie'],
  ['Russisch blauw', 'Nebelung'],
];

/**
 * Het rassenpaar voor een nestje, of null als het nestje geen ras met zo'n variant heeft.
 * `rassen` = de rassen die bij het nestje getoond mogen worden: met (complete) stamboom die van de
 * ouders, zonder stamboom alleen de "Lijkt op"-inschatting. `standaard` = het ras van het nestje zelf
 * (geldt voor een kitten zonder eigen keuze).
 */
export function rasPaarVoor(rassen: string[]): { paar: readonly [string, string]; standaard: string } | null {
  const l = rassen.map((r) => r.toLowerCase());
  for (const paar of RAS_PAREN) {
    const standaard = rassen.find((r, i) => paar.some((p) => p.toLowerCase() === l[i]));
    if (standaard) return { paar, standaard: paar.find((p) => p.toLowerCase() === standaard.toLowerCase())! };
  }
  return null;
}

/** De rassen waarop het ras-per-kitten zich baseert (zie rasPaarVoor). `compleet` = stamboom compleet. */
export function rassenVoorKittens(
  n: { stamboom: boolean | null; moeder_ras: string | null; vader_ras: string | null; vermoedelijk_ras?: string | null },
  compleet: boolean,
): string[] {
  if (n.stamboom === true) return compleet ? [...rasDelen(n.moeder_ras), ...rasDelen(n.vader_ras)] : [];
  return rasDelen(n.vermoedelijk_ras);
}

/** Het hele veld netjes, met “ × ” tussen twee rassen. Leeg → null. Zo slaan we het op. */
export function netjesRas(waarde?: string | null): string | null {
  const delen = rasDelen(waarde);
  return delen.length ? delen.join(' × ').slice(0, 60) : null;
}

/** Deze mag je zonder stamboom gebruiken; elke andere rasnaam alleen met stamboom. */
export const RASSEN_ZONDER_STAMBOOM = ['huiskat', 'kruising', 'europese korthaar', 'eur', 'ekh'];

export function vraagtStamboom(ras: string) {
  return rasDelen(ras).some((r) => !RASSEN_ZONDER_STAMBOOM.includes(r.toLowerCase()));
}

/** Fokverbod in Nederland: naaktkatten en katten met vouworen (ook de rechteorige varianten die het gen dragen). */
export const VERBODEN_RAS = /(sphynx|naakt|fold|straight|levkoy|bambino|donskoy|peterbald|\bdwelf\b|\belf\b)/i;

export const ORGANISATIES_BEKEND = ['Felikat (FIFe)', 'Mundikat (FIFe)', 'WCF', 'TICA', 'NLKV', 'NRKV'];
export const ORGANISATIES = [...ORGANISATIES_BEKEND, 'Anders'];

/** Gebruikelijke testen per ras, als suggestie. De verkoper kiest zelf wat er gedaan is. */
export const TESTEN_ALGEMEEN = ['FIV/FeLV', 'Hartecho (HCM)'];
export const TESTEN_PER_RAS: Record<string, string[]> = {
  'brits korthaar': ['PKD', 'pd-PRA', 'Bloedgroep'],
  'brits langhaar': ['PKD', 'pd-PRA', 'Bloedgroep'],
  'maine coon': ['HCM DNA', 'SMA', 'PK-deficiëntie', 'Bloedgroep'],
  'noorse boskat': ['PK-deficiëntie', 'GSD IV', 'Bloedgroep'],
  ragdoll: ['HCM DNA', 'PKD', 'pd-PRA', 'Bloedgroep'],
  bengaal: ['rdAc-PRA', 'b-PRA', 'PK-deficiëntie', 'Bloedgroep'],
  perzisch: ['PKD', 'pd-PRA', 'Bloedgroep'],
  exotic: ['PKD', 'pd-PRA', 'Bloedgroep'],
  'siberische kat': ['PK-deficiëntie', 'PKD', 'Bloedgroep'],
  abessijn: ['PK-deficiëntie', 'rdAc-PRA', 'PKD'],
  somali: ['PK-deficiëntie', 'rdAc-PRA', 'PKD'],
};
export function testSuggesties(ras: string) {
  return [...TESTEN_ALGEMEEN, ...(TESTEN_PER_RAS[ras.trim().toLowerCase()] ?? [])];
}

export const UITSLAGEN = ['Negatief', 'Vrij', 'Normaal', 'Drager', 'Anders'] as const;
export const GOEDE_UITSLAG = ['Negatief', 'Vrij', 'Normaal'];

/** Uitleg in gewone taal, voor kopers. */
export const TEST_UITLEG: Record<string, string> = {
  'FIV/FeLV': 'besmettelijke virussen (kattenaids en leukose)',
  'Hartecho (HCM)': 'hartaandoening, onderzocht met een echo door een cardioloog',
  'HCM DNA': 'erfelijke hartaandoening, DNA-test',
  PKD: 'erfelijke nieraandoening met cysten',
  'pd-PRA': 'erfelijke oogaandoening die tot blindheid kan leiden',
  'rdAc-PRA': 'erfelijke oogaandoening die tot blindheid kan leiden',
  'b-PRA': 'erfelijke oogaandoening bij Bengalen',
  SMA: 'erfelijke spieraandoening',
  'PK-deficiëntie': 'erfelijke vorm van bloedarmoede',
  'GSD IV': 'erfelijke stofwisselingsziekte',
  Bloedgroep: 'belangrijk om problemen bij pasgeboren kittens te voorkomen',
};

/** Maakt van wat iemand intypt een nette link, of geeft een foutmelding. */
export function schoonLink(
  invoer: string,
  soort: 'website' | 'facebook' | 'instagram',
): { url: string | null; fout?: string } {
  let t = invoer.trim();
  if (!t) return { url: null };
  if (soort === 'instagram' && /^@?[a-z0-9._]{2,30}$/i.test(t)) t = `https://www.instagram.com/${t.replace(/^@/, '')}`;
  if (!/^https?:\/\//i.test(t)) t = `https://${t}`;
  let u: URL;
  try {
    u = new URL(t);
  } catch {
    return { url: null, fout: 'Dit lijkt geen geldige link.' };
  }
  const host = u.hostname.toLowerCase();
  if (soort === 'facebook' && !/^(www\.|m\.|web\.)?(facebook|fb)\.com$/.test(host))
    return { url: null, fout: 'Vul een link naar je Facebook-pagina in, bijvoorbeeld facebook.com/jouwcattery.' };
  if (soort === 'instagram' && !/^(www\.)?instagram\.com$/.test(host))
    return { url: null, fout: 'Vul je Instagram-naam in, of een link als instagram.com/jouwcattery.' };
  if (soort === 'website' && !host.includes('.')) return { url: null, fout: 'Dit lijkt geen geldige website.' };
  if (soort !== 'website' && (u.pathname === '/' || u.pathname === ''))
    return { url: null, fout: 'Vul de link naar je eigen pagina in, niet alleen de hoofdpagina.' };
  if (soort !== 'website') u.protocol = 'https:';
  return { url: u.toString().slice(0, 200) };
}

/** Eén test van een ouder */
export type OuderTest = { test: string; uitslag: string; datum: string };

/** Haalt de nette melding uit een fout van de database ("NESTJE: …"). */
export function nestjeMelding(fout: { message?: string } | null | undefined, standaard: string) {
  const m = fout?.message ?? '';
  const i = m.indexOf('NESTJE:');
  return i >= 0 ? m.slice(i + 7).trim() : standaard;
}

/** Foutmelding bij het aanmaken van een nestje of herplaatsing. De code erachter helpt als iemand ons mailt. */
export const aanmaakFout = (fout: { message?: string; code?: string } | null | undefined) =>
  nestjeMelding(
    fout,
    `Aanmaken lukte niet. Probeer het opnieuw. Blijft het misgaan? Mail nestje@kattenverzorging.com, dan helpen we je.${fout?.code ? ` (code ${fout.code})` : ''}`,
  );

/** Geen (of een te laat) antwoord: het nestje kan dan toch aangemaakt zijn, dus eerst laten kijken. */
export const GEEN_ANTWOORD =
  'We kregen geen antwoord, misschien viel je verbinding even weg. Kijk eerst bij “Mijn nestjes” of het er al staat, en probeer het anders opnieuw.';

/**
 * Een herplaatsing van twee kittens die samen verhuizen heet "Flip en Floor" (zie
 * herplaatsingNaam): dan is het meervoud, "zoeken".
 */
export const isDuo = (naam: string) => / (en|&) /.test(naam.trim());

/** "Flip zoekt een nieuw thuis" of "Flip en Floor zoeken een nieuw thuis". */
export const zoektThuis = (naam: string) => `${naam} ${isDuo(naam) ? 'zoeken' : 'zoekt'} een nieuw thuis`;

/** Zoveel dieren kunnen samen in één herplaatsing (22 dec 2026: van 4 naar 2). Oudere herplaatsingen met 3 of 4 blijven werken. */
export const MAX_SAMEN = 2;

/**
 * De naam van een herplaatsing: de naam van het kitten, "Flip en Floor", of "Flip, Floor en Fien" bij
 * kittens die samen verhuizen. Past dat niet in de 90 tekens van moeder_naam, dan "Flip en 2 anderen".
 */
export const herplaatsingNaam = (namen: string[]) => {
  const n = namen.map((x) => x.trim()).filter(Boolean);
  if (n.length <= 1) return n[0] ?? '';
  const vol = `${n.slice(0, -1).join(', ')} en ${n[n.length - 1]}`;
  return vol.length <= 90 ? vol : `${n[0]} en ${n.length - 1} anderen`;
};

/**
 * Kittens die samen verhuizen (gewoon nestje of vondelingen): de andere kittens uit hetzelfde groepje,
 * in de volgorde van de lijst, en of ze alleen samen of liefst samen gaan. Los kitten → null.
 */
export function samenGroep<K extends { id: string; samen_groep?: string | null; samen_soort?: 'alleen' | 'liefst' | null }>(
  kitten: K,
  alle: K[],
): { maatjes: K[]; groep: K[]; soort: 'alleen' | 'liefst' } | null {
  if (!kitten.samen_groep) return null;
  const groep = alle.filter((k) => k.samen_groep === kitten.samen_groep);
  const maatjes = groep.filter((k) => k.id !== kitten.id);
  if (!maatjes.length) return null;
  return { maatjes, groep, soort: kitten.samen_soort === 'liefst' ? 'liefst' : 'alleen' };
}

/**
 * Huisregel 2: kittens verhuizen op zijn vroegst na zoveel weken (sinds 30 dec 2026, was 12). De
 * database accepteert nog 12, zodat bestaande nestjes met 12 weken gewoon opgeslagen kunnen worden.
 */
export const VERHUIS_MIN_WEKEN = 13;

/** Herplaatsing: een kitten moet minstens zo oud zijn (dan kan het direct verhuizen)… */
export const HERPLAATSING_MIN_WEKEN = VERHUIS_MIN_WEKEN;
/**
 * …en volwassen katten mogen ook (sinds 10 dec 2026). De bovengrens is alleen een vangnet tegen een
 * verkeerd ingetikt jaartal. Zelfde grens als de SQL-trigger nestje_herplaatsing_leeftijd.
 */
export const HERPLAATSING_MAX_JAAR = 25;
/** Vanaf deze leeftijd heet een herplaatst dier "kat" in plaats van "kitten". */
export const VOLWASSEN_DAGEN = 365;

/** Leeftijd in hele dagen op een (ISO-)geboortedatum. */
export const dagenOud = (iso: string, nu = Date.now()) => Math.floor((nu - new Date(iso).getTime()) / 864e5);

/** Foutmelding als een herplaatst dier te jong is (of een onmogelijke leeftijd heeft), anders null. `wie` bijv. "Flip" of "dit kitten". */
export function herplaatsingLeeftijdFout(iso: string, wie = 'dit kitten'): string | null {
  const d = dagenOud(iso);
  if (d < HERPLAATSING_MIN_WEKEN * 7)
    return `Herplaatsing is voor kittens die al minstens ${HERPLAATSING_MIN_WEKEN} weken oud zijn en dus direct kunnen verhuizen. Is ${wie} jonger, maak dan een gewoon nestje aan.`;
  if (d > HERPLAATSING_MAX_JAAR * 365.25)
    return `Klopt de geboortedatum van ${wie}? Dat is meer dan ${HERPLAATSING_MAX_JAAR} jaar geleden.`;
  return null;
}

/**
 * Is dit een herplaatsing van een volwassen kat (1 jaar of ouder)? Dan zeggen we "kat" in plaats van
 * "kitten". geboortedatum is bij een herplaatsing die van de oudste: is één van een duo volwassen, dan
 * heten ze samen "katten" (een kitten is ook een kat).
 */
export const isKatHerplaatsing = (n: { soort?: string | null; geboortedatum: string }) =>
  n.soort === 'herplaatsing' && dagenOud(n.geboortedatum) >= VOLWASSEN_DAGEN;

/** "kitten"/"kittens" of "kat"/"katten" */
export const dierWoord = (kat: boolean, aantal = 1) => (kat ? (aantal === 1 ? 'kat' : 'katten') : aantal === 1 ? 'kitten' : 'kittens');

/** "1 kitten", "2 kittens", of bij volwassen katten "1 kat", "2 katten" */
export const aantalDieren = (n: number, kat: boolean) => `${n} ${dierWoord(kat, n)}`;

/**
 * Leesbare leeftijd: tot een half jaar in weken ("10 weken"), tot 2 jaar in maanden ("15 maanden"),
 * daarna in jaren ("3 jaar"). Zonder "oud" erachter.
 */
export function leeftijdTekst(iso: string, nu = new Date()) {
  const geboren = new Date(`${iso}T12:00:00`);
  const weken = Math.max(0, Math.floor((nu.getTime() - geboren.getTime()) / WEEK));
  if (weken < 26) return `${weken} ${weken === 1 ? 'week' : 'weken'}`;
  let maanden = (nu.getFullYear() - geboren.getFullYear()) * 12 + nu.getMonth() - geboren.getMonth();
  if (nu.getDate() < geboren.getDate()) maanden--;
  if (maanden < 24) return `${maanden} maanden`;
  return `${Math.floor(maanden / 12)} jaar`;
}

/** De oudste (vroegste) van een paar ISO-datums: de geboortedatum van een herplaatsing met meerdere kittens. */
export const vroegsteDatum = (datums: string[]) => [...datums].filter(Boolean).sort()[0] ?? '';

/** "beide", "alle drie", "alle vier": voor "€300 voor beide samen". */
export const samenWoord = (aantal: number) => (aantal <= 2 ? 'beide' : `alle ${['', '', 'twee', 'drie', 'vier'][aantal] ?? aantal}`);

/**
 * Titel van de pagina: "Het nestje van X" voor een gewoon nestje, maar een herplaatsing is geen
 * worp — daar is "naam" de naam van de kitten zelf (of van beide kittens), dus die krijgt een eigen titel.
 */
export function nestTitel(n: { soort?: string | null; moeder_naam: string }) {
  return n.soort === 'herplaatsing' ? zoektThuis(n.moeder_naam) : `Het nestje van ${n.moeder_naam}`;
}

/** "Ras: Maine Coon" of "Moeder Maine Coon, vader Ragdoll". Leeg als niets is ingevuld. */
export function rasTekst(moeder?: string | null, vader?: string | null) {
  const m = moeder?.trim();
  const v = vader?.trim();
  if (m && v && m.toLowerCase() !== v.toLowerCase()) return `Moeder ${m}, vader ${v}`;
  if (m || v) return `Ras: ${m || v}`;
  return '';
}

export type GezondheidVeld = 'gechipt' | 'enting1' | 'enting2' | 'ontwormd' | 'ontvlooid' | 'dierenarts';

export const GEZONDHEID: [GezondheidVeld, string][] = [
  ['gechipt', 'Gechipt'],
  ['enting1', '1e enting'],
  ['enting2', '2e enting'],
  ['ontwormd', 'Ontwormd'],
  ['ontvlooid', 'Ontvlooid'],
  ['dierenarts', 'Gezondheidscheck dierenarts'],
];

/** 5.2 → "5,2 kg" */
export const kiloNL = (kg: number) =>
  `${new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 }).format(Number(kg))} kg`;

/** "Milou (Maine Coon, 5,2 kg)" */
export function ouderLabel(naam: string | null | undefined, ras?: string | null, gewicht?: number | null) {
  const extra = [ras?.trim(), gewicht ? kiloNL(gewicht) : ''].filter(Boolean).join(', ');
  const n = naam?.trim() || '';
  if (n && extra) return `${n} (${extra})`;
  return n || extra;
}

export type Verkoper = 'fokker' | 'particulier';

/**
 * Fokker of particulier, afgeleid van wat de verkoper invult: een nestje met stamboom, catterynaam,
 * stamboomorganisatie en de naam van de vader is van een fokker (zelfde regel als het overzicht). Vondelingen krijgen geen van beide (die hebben hun eigen label).
 */
export function verkoperVan(n: {
  soort?: string | null;
  stamboom?: boolean | null;
  cattery?: string | null;
  stamboom_organisatie?: string | null;
  vader_naam?: string | null;
}): Verkoper | null {
  if (n.soort === 'vondeling') return null;
  if (n.stamboom === true && n.cattery?.trim() && n.stamboom_organisatie?.trim() && n.vader_naam?.trim()) return 'fokker';
  if (n.stamboom === true) return null;
  return 'particulier';
}

/**
 * Catterynaam met "Cattery" ervoor, maar niet dubbel: "Mistinguett" wordt "Cattery Mistinguett", terwijl
 * "Cattery Mistinguett" en "Jomisa's cattery" blijven zoals ze zijn.
 */
export const catteryNaam = (c: string) => (/\bcattery\b/i.test(c) ? c.trim() : `Cattery ${c.trim()}`);

export const VERKOPER_LABEL: Record<Verkoper, string> = { fokker: 'Cattery', particulier: 'Particulier' };

/** “2026-11-03T…” → “november 2026” */
export function maandJaarNL(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric', timeZone: 'Europe/Amsterdam' });
}

/**
 * Rassen voor het "type"-label zonder stamboom, in volgorde en zonder dubbele. `kruising` = de rassen
 * die de verkoper als inschatting gaf (bij twee: een mix, getoond met ×), `extra` = afwijkende rassen
 * per kitten uit een korthaar/langhaar-paar (getoond met ·). "type" komt er één keer achter.
 */
export function typeRassen(vermoedelijk: string | null | undefined, kittenRassen: string[] = []) {
  const uniek = (l: string[]) => [...new Map(l.map((r) => [r.toLowerCase(), r])).values()];
  const kruising = uniek(rasDelen(vermoedelijk));
  const extra = uniek(kittenRassen).filter((r) => !kruising.some((k) => k.toLowerCase() === r.toLowerCase()));
  // "type" alleen als het om echte rassen gaat. Zit er een huiskat, kruising of Europese korthaar
  // tussen, dan is het een mix en zegt "type" niets: "Bengaal × Europese korthaar", zonder "type".
  const algemeen = (r: string) => RASSEN_ALGEMEEN.some((a) => a.toLowerCase() === r.toLowerCase());
  const metType = [...kruising, ...extra].length > 0 && ![...kruising, ...extra].some(algemeen);
  return { kruising, extra, metType };
}

/** "Brits korthaar type", "Brits korthaar · Brits langhaar type", "Bengaal × Europese korthaar" (mix, geen "type") */
export function typeTekst(vermoedelijk: string | null | undefined, kittenRassen: string[] = []) {
  const { kruising, extra, metType } = typeRassen(vermoedelijk, kittenRassen);
  const delen = [kruising.join(' × '), ...extra].filter(Boolean);
  return delen.length ? `${delen.join(' · ')}${metType ? ' type' : ''}` : '';
}
