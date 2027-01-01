import { rasDelen, RASSEN_STAMBOOM, type OuderTest } from '@/lib/nest';

/**
 * Welke gezondheidstesten de FIFe per ras noemt (31 dec 2026). Alleen wat in de FIFe-lijst staat, niets
 * eigens: zo haalt Nestje een bron aan in plaats van zelf een medisch oordeel te geven.
 * Bronnen (versie 30-09-2025): "Genetic diseases and tests" (DNA, per ras) en "Health examinations"
 * (hartonderzoek, aanbevolen voor alle fokkatten van elk ras).
 */
export const FIFE_TESTEN_URL = 'https://fifeweb.org/wp-content/uploads/2025/02/HWC-Genetic-tests.pdf';

type Test = {
  /** Korte naam op de knop voor verkopers, zoals op de uitslag */
  naam: string;
  /** Naam in gewone woorden, voor kopers */
  gewoon: string;
  /** Afkorting die kopers in advertenties en op uitslagen zien */
  kort: string;
  /** Eén zin: wat laat deze test zien? */
  uitleg: string;
  /** Herkent de test in wat verkopers zelf typen, zoals "PKD dna" of "Pkd/Cin echo" */
  past: (t: string) => boolean;
};

// Alleen "PRA" zonder soort telt bij elk van de drie oogtesten mee: dan niet ten onrechte "niet ingevuld" zeggen.
const losPra = (t: string) => /\bpra\b/.test(t) && !/rdac|\b(b|pd)[- ]?pra|pra[- ]?(b|pd)\b/.test(t);
const dna = (t: string) => /dna|\bgen\b|genetisch|mybpc/.test(t);

const T = {
  // Een nierecho ("PKD + echo") is geen hartecho; alleen "HCM" kan de echo of de DNA-test zijn.
  echo: { naam: 'Hartecho (HCM)', gewoon: 'Echo van het hart', kort: 'HCM',
    uitleg: 'Laat zien of het hart er nu gezond uitziet.',
    past: (t) => (/hcm|hart|cardio/.test(t) && (!dna(t) || /echo/.test(t))) || /^echo$/.test(t) },
  hcm: { naam: 'HCM DNA', gewoon: 'DNA-test voor het hart', kort: 'HCM',
    uitleg: 'Laat zien of de kat aanleg heeft voor een erfelijke hartziekte.',
    past: (t) => /hcm|mybpc/.test(t) && (dna(t) || !/echo/.test(t)) },
  // Ook een nierecho telt mee, daarom niet "DNA-test".
  pkd: { naam: 'PKD', gewoon: 'Test voor de nieren', kort: 'PKD',
    uitleg: 'Laat zien of de kat cysten in de nieren heeft, of de aanleg daarvoor.',
    past: (t) => /pkd|polycyst|cystenier/.test(t) },
  pk: { naam: 'PK-deficiëntie', gewoon: 'DNA-test voor het bloed', kort: 'PK-deficiëntie',
    uitleg: 'Laat zien of de kat aanleg heeft voor erfelijke bloedarmoede.',
    past: (t) => /\bpk\b|\bpk[- ]?def|pklr|pyruva/.test(t) },
  rdac: { naam: 'rdAc-PRA', gewoon: 'DNA-test voor de ogen', kort: 'rdAc-PRA',
    uitleg: 'Laat zien of de kat aanleg heeft voor een erfelijke oogziekte waardoor een kat blind kan worden.',
    past: (t) => /rdac|cep290/.test(t) || losPra(t) },
  bpra: { naam: 'b-PRA', gewoon: 'DNA-test voor de ogen', kort: 'b-PRA',
    uitleg: 'Laat zien of de kat aanleg heeft voor een erfelijke oogziekte waardoor een kat blind kan worden.',
    past: (t) => /\bb[- ]?pra|pra[- ]?b\b|kif3b/.test(t) || losPra(t) },
  pdpra: { naam: 'pd-PRA', gewoon: 'DNA-test voor de ogen', kort: 'pd-PRA',
    uitleg: 'Laat zien of de kat aanleg heeft voor een erfelijke oogziekte waardoor een kat blind kan worden.',
    past: (t) => /\bpd[- ]?pra|pra[- ]?pd\b|aipl1/.test(t) || losPra(t) },
  sma: { naam: 'SMA', gewoon: 'DNA-test voor de spieren', kort: 'SMA',
    uitleg: 'Laat zien of de kat aanleg heeft voor een erfelijke spierziekte.',
    past: (t) => /\bsma\b|lix1/.test(t) },
  gsd: { naam: 'GSD IV', gewoon: 'DNA-test voor de stofwisseling', kort: 'GSD IV',
    uitleg: 'Laat zien of de kat aanleg heeft voor een erfelijke stofwisselingsziekte.',
    past: (t) => /\bgsd|gbe1|glycogeen/.test(t) },
  gm1: { naam: 'GM1', gewoon: 'DNA-test voor het zenuwstelsel', kort: 'GM1',
    uitleg: 'Laat zien of de kat aanleg heeft voor een erfelijke ziekte van de hersenen en zenuwen.',
    past: (t) => /\bgm[- ]?1|glb1|gangliosid|\bgm\b/.test(t) },
  gm2: { naam: 'GM2', gewoon: 'DNA-test voor het zenuwstelsel', kort: 'GM2',
    uitleg: 'Laat zien of de kat aanleg heeft voor een erfelijke ziekte van de hersenen en zenuwen.',
    past: (t) => /\bgm[- ]?2|gm1\D+2\b|hexb|gangliosid|\bgm\b/.test(t) },
  cms: { naam: 'CMS', gewoon: 'DNA-test voor de spieren', kort: 'CMS',
    uitleg: 'Laat zien of de kat aanleg heeft voor erfelijke spierzwakte.',
    past: (t) => /\bcms\b|colq|myasthen/.test(t) },
  alps: { naam: 'ALPS', gewoon: 'DNA-test voor de afweer', kort: 'ALPS',
    uitleg: 'Laat zien of de kat aanleg heeft voor een erfelijke ziekte van het afweersysteem.',
    past: (t) => /\balps\b|faslg|lymfoprolif|lymphoprolif/.test(t) },
  hypo: { naam: 'Hypokaliëmie', gewoon: 'DNA-test voor de spieren', kort: 'hypokaliëmie',
    uitleg: 'Laat zien of de kat aanleg heeft voor spierzwakte door te weinig kalium.',
    past: (t) => /hypok|wnk4/.test(t) },
  hoofd: { naam: 'Burmese hoofdafwijking', gewoon: 'DNA-test voor de schedel', kort: 'Burmese hoofdafwijking',
    uitleg: 'Laat zien of de kat aanleg heeft voor een erfelijke afwijking van de schedel.',
    past: (t) => /hoofd|head|\bbhd\b|alx1/.test(t) },
} satisfies Record<string, Test>;
type Sleutel = keyof typeof T;

/** DNA-testen per ras. "!" = bij de FIFe verplicht voor fokkatten, anders aanbevolen. Kleine letters. */
const PER_RAS: Record<string, (Sleutel | `${Sleutel}!`)[]> = {
  abessijn: ['pk', 'rdac'],
  somali: ['pk', 'rdac'],
  balinees: ['rdac!', 'gm1'],
  siamees: ['rdac!', 'gm1'],
  'oosterse korthaar': ['rdac!', 'gm1'],
  'oosterse langhaar': ['rdac!', 'gm1'],
  bengaal: ['bpra', 'pk'],
  bombay: ['hoofd!'],
  'brits korthaar': ['pkd', 'alps'],
  'brits langhaar': ['pkd', 'alps'],
  burmees: ['gm2!', 'hoofd', 'hypo'],
  burmilla: ['hypo'],
  'devon rex': ['cms!'],
  exotic: ['pkd', 'pdpra'],
  perzisch: ['pkd', 'pdpra'],
  korat: ['gm1!', 'gm2!'],
  laperm: ['pk'],
  'maine coon': ['hcm', 'sma'],
  'noorse boskat': ['gsd!'],
  ragdoll: ['hcm'],
  'selkirk rex': ['pkd'],
  singapura: ['hypo', 'pk'],
};

const BEKEND = new Set(RASSEN_STAMBOOM.map((r) => r.toLowerCase()));

/** De echte rassen in deze velden (geen huiskat, kruising of zelfbedachte naam), zonder dubbele. */
export function testRassen(...velden: (string | null | undefined)[]): string[] {
  return [...new Set(velden.flatMap(rasDelen))].filter((r) => BEKEND.has(r.toLowerCase()));
}

/** Gebruikelijke testen voor deze rassen samen: altijd de hartecho, daarna de DNA-testen. */
export function gebruikelijkeTesten(rassen: string[]): (Omit<Test, 'past'> & { sleutel: Sleutel; verplicht: boolean })[] {
  if (!rassen.length) return [];
  const uit = new Map<Sleutel, boolean>([['echo', false]]);
  for (const r of rassen) {
    for (const code of PER_RAS[r.toLowerCase()] ?? []) {
      const s = code.replace('!', '') as Sleutel;
      uit.set(s, uit.get(s) || code.endsWith('!'));
    }
  }
  return [...uit].map(([sleutel, verplicht]) => {
    const { naam, gewoon, kort, uitleg } = T[sleutel];
    return { sleutel, naam, gewoon, kort, uitleg, verplicht };
  });
}

/** Een heel DNA-pakket: dan weten we niet welke testen erin zitten. */
const isPakket = (t: string) => /pakket|panel|alle dna|dna[- ]?profiel|^dna([- ]?test(en)?)?$/.test(t);

export type TestStand = 'beide' | 'moeder' | 'vader' | 'pakket' | 'niet';

/** Wat er van één gebruikelijke test is ingevuld. */
export function testStand(sleutel: Sleutel, moeder: OuderTest[], vader: OuderTest[]): TestStand {
  const namen = (l: OuderTest[]) => l.map((t) => t.test.trim().toLowerCase());
  const m = namen(moeder);
  const v = namen(vader);
  const inM = m.some(T[sleutel].past);
  const inV = v.some(T[sleutel].past);
  if (inM && inV) return 'beide';
  if (sleutel !== 'echo' && [...m, ...v].some(isPakket)) return 'pakket';
  return inM ? 'moeder' : inV ? 'vader' : 'niet';
}

/**
 * Alleen een knop voor de verkoper, niet in het blokje voor kopers: fokkers van deze rassen testen vaak ook
 * op PKD, maar de FIFe noemt die test daar niet (besluit 1 jan 2027).
 */
const EXTRA_KNOPPEN: Record<string, string[]> = {
  'maine coon': [T.pkd.naam],
  ragdoll: [T.pkd.naam],
};

/** Knoppen in het formulier van de verkoper: eerst de gebruikelijke testen, dan wat fokkers vaak nog meer testen. */
export function testSuggesties(ras: string): string[] {
  const rassen = testRassen(ras);
  if (!rassen.length) return [T.echo.naam, 'FIV/FeLV'];
  const extra = rassen.flatMap((r) => EXTRA_KNOPPEN[r.toLowerCase()] ?? []);
  return [...new Set([...gebruikelijkeTesten(rassen).map((t) => t.naam), ...extra, 'FIV/FeLV', 'Bloedgroep'])];
}
