/**
 * Vachtkleur van een kitten: aanklikken in plaats van vrij typen.
 *
 * De keuze wordt als gewone tekst in kittens.vacht bewaard ("rood cypers met wit"), zodat alles wat de
 * vacht al toont (nestjespagina, story, wachtlijstmails) zonder aanpassing blijft werken. Omdat er alleen
 * vaste woorden in kunnen, kan er geen "raszuiver" of iets dergelijks meer in de vacht komen.
 * Oude, vrij getypte vachten blijven staan tot de verkoper een kleur aanklikt.
 */

export type VachtKleur = {
  id: string;
  /** Knoptekst in het beheer */
  label: string;
  /** Woord in de opgeslagen zin */
  woord: string;
  /** Volgorde in de zin: kleur (1), zilver/goud (2), tekening (3), "met wit" (4) */
  plek: 1 | 2 | 3 | 4;
  /** Alleen onder "Meer kleuren" */
  meer?: boolean;
  /** Bijzonder: krijgt voorrang als label op de nestkaart */
  bijzonder?: boolean;
  /** Andere schrijfwijzen in oude, vrij getypte vachten (kleine letters) */
  ook?: string[];
};

export const VACHTKLEUREN: VachtKleur[] = [
  { id: 'zwart', label: 'Zwart', woord: 'zwart', plek: 1, ook: ['black'] },
  { id: 'bruin', label: 'Bruin', woord: 'bruin', plek: 1, ook: ['bruine', 'brown'] },
  { id: 'blauw', label: 'Grijs/blauw', woord: 'blauw', plek: 1, ook: ['grijs', 'blue'] },
  { id: 'rood', label: 'Rood', woord: 'rood', plek: 1, ook: ['oranje', 'red'] },
  { id: 'creme', label: 'Creme', woord: 'creme', plek: 1, ook: ['crème', 'cream'] },
  { id: 'wit', label: 'Wit', woord: 'wit', plek: 1, ook: ['white'] },
  { id: 'cypers', label: 'Cypers', woord: 'cypers', plek: 3, ook: ['cyperse', 'cyper', 'gestreept', 'tabby', 'mackerel'] },
  { id: 'schildpad', label: 'Schildpad', woord: 'schildpad', plek: 3, ook: ['tortie', 'tortoiseshell'] },
  { id: 'lapjes', label: 'Lapjes', woord: 'lapjes', plek: 3, ook: ['lapjeskat', 'calico', 'driekleur'] },
  { id: 'metwit', label: 'Met wit', woord: 'met wit', plek: 4, ook: ['bicolour', 'bicolor'] },
  { id: 'chocolade', label: 'Chocolade', woord: 'chocolade', plek: 1, meer: true, bijzonder: true, ook: ['choco', 'chocolate'] },
  { id: 'lilac', label: 'Lilac', woord: 'lilac', plek: 1, meer: true, bijzonder: true, ook: ['lila'] },
  { id: 'cinnamon', label: 'Cinnamon', woord: 'cinnamon', plek: 1, meer: true, bijzonder: true, ook: ['kaneel'] },
  // Seal is colourpoint, tenzij er mink, sepia of solid bij staat: vachtZin zet het woord er vanzelf bij (zie metSealPoint).
  { id: 'seal', label: 'Seal', woord: 'seal', plek: 1, meer: true, bijzonder: true },
  { id: 'colourpoint', label: 'Colourpoint', woord: 'colourpoint', plek: 3, meer: true, bijzonder: true, ook: ['colorpoint', 'point'] },
  // Mink, sepia en solid (o.a. Cherubim en Tonkinees) komen in plaats van colourpoint, nooit ernaast.
  { id: 'mink', label: 'Mink', woord: 'mink', plek: 3, meer: true, bijzonder: true },
  { id: 'sepia', label: 'Sepia', woord: 'sepia', plek: 3, meer: true, bijzonder: true },
  { id: 'solid', label: 'Solid', woord: 'solid', plek: 3, meer: true },
  { id: 'zilver', label: 'Zilver', woord: 'zilver', plek: 2, meer: true, bijzonder: true, ook: ['silver'] },
  { id: 'goud', label: 'Goud', woord: 'goud', plek: 2, meer: true, bijzonder: true, ook: ['golden', 'gold'] },
  { id: 'smoke', label: 'Smoke', woord: 'smoke', plek: 2, meer: true, bijzonder: true },
  { id: 'gevlekt', label: 'Gevlekt', woord: 'gevlekt', plek: 3, meer: true, ook: ['spotted'] },
  { id: 'gemarmerd', label: 'Gemarmerd', woord: 'gemarmerd', plek: 3, meer: true, ook: ['classic', 'blotched', 'marmer'] },
];

/** Zoveel kleuren mag je per kitten aanklikken: genoeg voor "rood cypers met wit". */
export const MAX_VACHTKLEUREN = 3;

const PER_ID = new Map(VACHTKLEUREN.map((k) => [k.id, k]));

/** Deze komen in plaats van colourpoint: een kat is het een of het ander. */
const GEEN_POINT = ['mink', 'sepia', 'solid'];
const heeftGeenPoint = (ids: string[]) => ids.some((id) => GEEN_POINT.includes(id));

/** Colourpoint weglaten als het vanzelf bij seal hoort (telt dan voor één kleur) of als mink, sepia of solid gekozen is. */
const zonderDubbelePoint = (ids: string[]) =>
  ids.includes('seal') || heeftGeenPoint(ids) ? ids.filter((id) => id !== 'colourpoint') : ids;

/** De ids zoals je ze ziet (knoppen, labels): bij seal ook colourpoint, behalve bij mink, sepia of solid. */
export const metSealPoint = (ids: string[]) =>
  ids.includes('seal') && !ids.includes('colourpoint') && !heeftGeenPoint(ids) ? [...ids, 'colourpoint'] : ids;

/**
 * Eén knop aan of uit klikken. Colourpoint, mink, sepia en solid vervangen elkaar. Colourpoint uitzetten bij
 * seal zet ook seal uit: seal zonder mink, sepia of solid is altijd colourpoint.
 */
export function wisselVachtKleur(ids: string[], id: string): string[] {
  if (ids.includes(id)) return ids.filter((x) => x !== id);
  if (id === 'colourpoint' && metSealPoint(ids).includes('colourpoint')) return ids.filter((x) => x !== 'seal');
  if (id === 'colourpoint' || GEEN_POINT.includes(id)) {
    const rest = ids.filter((x) => x !== 'colourpoint' && !GEEN_POINT.includes(x));
    return zonderDubbelePoint([...rest, id]);
  }
  return zonderDubbelePoint([...ids, id]);
}

/** Van gekozen knoppen naar de zin die in kittens.vacht komt: ["metwit","rood","cypers"] → "rood cypers met wit". */
export function vachtZin(ids: string[]): string {
  const kleuren = metSealPoint(ids).map((id) => PER_ID.get(id)).filter((k): k is VachtKleur => Boolean(k));
  // Helemaal wit én "met wit" zegt hetzelfde: dan alleen "wit".
  const zonderDubbel = kleuren.some((k) => k.id === 'wit') ? kleuren.filter((k) => k.id !== 'metwit') : kleuren;
  return zonderDubbel
    .map((k, i) => ({ k, i }))
    .sort((a, b) => a.k.plek - b.k.plek || a.i - b.i)
    .map(({ k }) => k.woord)
    .join(' ');
}

const zoekKleur = (w: string) => VACHTKLEUREN.find((x) => x.woord === w || x.id === w || x.ook?.includes(w));

/** "sealpoint", "bluepoint", "tabbypoint" → ["seal", "point"] enz. Andere woorden blijven zoals ze zijn. */
function splitsPoint(w: string): string[] {
  const kleur = w.match(/^(.+)point$/)?.[1];
  return kleur && !zoekKleur(w) && zoekKleur(kleur) ? [kleur, 'point'] : [w];
}

/**
 * Van een opgeslagen vacht terug naar knoppen. Werkt ook voor oude, vrij getypte vachten zoals "zwart/wit"
 * of "Cyperse met wit". `herkend` is false als er woorden in staan die niet bij een knop horen; die tekst
 * tonen we dan als oude omschrijving.
 */
export function vachtKnoppen(vacht?: string | null): { ids: string[]; herkend: boolean } {
  const tekst = (vacht ?? '').toLowerCase().trim();
  if (!tekst) return { ids: [], herkend: true };
  const woorden = tekst.split(/[\s/,&+\-]+|\ben\b/).map((w) => w.trim()).filter(Boolean).flatMap(splitsPoint);
  const gevonden: string[] = [];
  let herkend = true;
  let vorigeMet = false;
  for (const w of woorden) {
    if (w === 'met') { vorigeMet = true; continue; }
    const k = zoekKleur(w);
    if (!k) { herkend = false; vorigeMet = false; continue; }
    // "wit" na een andere kleur ("zwart/wit", "rood met wit") is "met wit", niet een witte kat.
    const id = k.id === 'wit' && (vorigeMet || gevonden.length > 0) ? 'metwit' : k.id;
    if (!gevonden.includes(id)) gevonden.push(id);
    vorigeMet = false;
  }
  const ids = zonderDubbelePoint(gevonden);
  return { ids: ids.slice(0, MAX_VACHTKLEUREN), herkend: herkend && ids.length <= MAX_VACHTKLEUREN };
}

/**
 * Labels voor de nestkaart: de kleuren van alle kittens samen, maximaal drie. Bijzondere kleuren
 * (lilac, colourpoint, zilver…) gaan voor. Alleen herkende kleuren, dus nooit vrij getypte tekst.
 */
export function vachtLabels(vachten: (string | null)[] | null | undefined, max = 3): string[] {
  const telling = new Map<string, number>();
  for (const v of vachten ?? []) {
    for (const id of metSealPoint(vachtKnoppen(v).ids)) telling.set(id, (telling.get(id) ?? 0) + 1);
  }
  return [...telling.entries()]
    .map(([id, n]) => ({ k: PER_ID.get(id)!, n }))
    // "Met wit" alleen is geen kleur om op te vallen; die laten we op de kaart weg.
    .filter(({ k }) => k.id !== 'metwit')
    .sort((a, b) => Number(Boolean(b.k.bijzonder)) - Number(Boolean(a.k.bijzonder)) || b.n - a.n)
    .slice(0, max)
    .map(({ k }) => k.label === 'Grijs/blauw' ? 'Blauw' : k.label);
}
