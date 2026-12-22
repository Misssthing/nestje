import { vachtKnoppen, vachtZin } from '@/lib/vachtkleur';

/**
 * Een eigen naam per kitten is sinds 15 dec 2026 niet meer verplicht. Een kitten dat nog de standaardnaam
 * "Kitten 1" heeft, tonen we op openbare plekken (nestjespagina, WhatsApp-bericht, wachtlijstmails) als
 * vachtkleur plus geslacht: "Zwarte kater", "Rood cyperse poes met wit". In het beheer blijft "Kitten 1"
 * staan, zodat de verkoper weet welk kitten het is.
 */

export const isStandaardNaam = (naam: string) => /^kitten \d+$/i.test(naam.trim());

/** Bijvoeglijk naamwoord voor een de-woord (kater, poes). Zilver en goud worden altijd "zilveren", "gouden". */
const VERBOGEN_DE: Record<string, string> = {
  zwart: 'zwarte',
  bruin: 'bruine',
  blauw: 'blauwe',
  rood: 'rode',
  wit: 'witte',
  cypers: 'cyperse',
  gevlekt: 'gevlekte',
  gemarmerd: 'gemarmerde',
  zilver: 'zilveren',
  goud: 'gouden',
};
const VERBOGEN_HET: Record<string, string> = { zilver: 'zilveren', goud: 'gouden' };
const SAMENGESTELD = new Set(['schildpad', 'lapjes']);

const hoofdletter = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

type KittenVoorNaam = { naam: string; geslacht?: 'kater' | 'poes' | null; vacht?: string | null };

/** Naam om te tonen: de eigen naam, of anders een omschrijving uit vacht en geslacht. */
export function kittenWeergaveNaam(k: KittenVoorNaam): string {
  if (!isStandaardNaam(k.naam)) return k.naam;
  const vacht = (k.vacht ?? '').trim();
  if (!vacht) return k.naam;
  const zelfst = k.geslacht ?? 'kitten';
  const { ids, herkend } = vachtKnoppen(vacht);
  // Oude, vrij getypte vacht die we niet kennen: niet ombouwen, gewoon erachter zetten.
  if (!herkend || ids.length === 0) return `${hoofdletter(zelfst)}, ${vacht.toLowerCase()}`;
  const zin = vachtZin(ids);
  const metWit = zin === 'met wit' || zin.endsWith(' met wit');
  const woorden = (metWit ? zin.slice(0, -'met wit'.length) : zin).split(' ').filter(Boolean);
  if (woorden.length === 0) return hoofdletter(`${zelfst} met wit`);
  const tabel = k.geslacht ? VERBOGEN_DE : VERBOGEN_HET;
  const laatste = woorden.length - 1;
  // "Schildpadpoes", "lapjeskater": aan elkaar, zoals je het zegt.
  const aanElkaar = SAMENGESTELD.has(woorden[laatste]);
  if (!aanElkaar) woorden[laatste] = tabel[woorden[laatste]] ?? woorden[laatste];
  const kern = aanElkaar ? `${woorden.join(' ')}${zelfst}` : `${woorden.join(' ')} ${zelfst}`;
  return hoofdletter(`${kern}${metWit ? ' met wit' : ''}`);
}

/**
 * Voor een heel nestje: zelfde omschrijving bij twee kittens ("Zwarte kater" twee keer)? Dan een
 * nummer erachter, op volgorde: "Zwarte kater 1", "Zwarte kater 2".
 */
export function metWeergaveNamen<T extends KittenVoorNaam>(kittens: T[]): (T & { naamUitVacht?: boolean })[] {
  const namen = kittens.map((k) => kittenWeergaveNaam(k));
  const aantal = new Map<string, number>();
  namen.forEach((n, i) => {
    if (n !== kittens[i].naam) aantal.set(n, (aantal.get(n) ?? 0) + 1);
  });
  const teller = new Map<string, number>();
  return kittens.map((k, i) => {
    const n = namen[i];
    if (n === k.naam) return k;
    if ((aantal.get(n) ?? 0) < 2) return { ...k, naam: n, naamUitVacht: true };
    const nr = (teller.get(n) ?? 0) + 1;
    teller.set(n, nr);
    return { ...k, naam: `${n} ${nr}`, naamUitVacht: true };
  });
}
