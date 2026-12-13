import { fotoThumbUrl } from '@/lib/config';
import { aantalDieren, aantalKittens, aftelling, isKatHerplaatsing, dagen, nestTitel, prijsRangeNL, rasDelen, VERKOPER_LABEL, typeTekst } from '@/lib/nest';
import type { OverzichtNest } from '@/lib/types';
import { vachtLabels } from '@/lib/vachtkleur';
import type { NestKaartData } from '@/components/NestKaart';

/** Rassen van een nestje, zonder dubbele: "Brits korthaar × Brits langhaar" */
export function rasVan(n: Pick<OverzichtNest, 'moeder_ras' | 'vader_ras'>) {
  const delen = [...new Map([...rasDelen(n.moeder_ras), ...rasDelen(n.vader_ras)].map((r) => [r.toLowerCase(), r])).values()];
  return delen.length ? delen.join(' × ') : null;
}

/** "♂ 1 ♀ 3": bij vrije kittens alleen de vrije, anders alle kittens. Leeg als geen geslacht bekend is. */
export function geslachtTekst(n: Pick<OverzichtNest, 'vrij' | 'vrij_katers' | 'vrij_poezen' | 'katers' | 'poezen'>) {
  const k = n.vrij > 0 ? n.vrij_katers ?? 0 : n.katers ?? 0;
  const p = n.vrij > 0 ? n.vrij_poezen ?? 0 : n.poezen ?? 0;
  return k + p > 0 ? `♂ ${k} ♀ ${p}` : '';
}

/** Van een rij uit het openbare overzicht naar de gegevens voor een fotokaart. */
export function naarKaart(n: OverzichtNest): NestKaartData {
  const a = aftelling(n.geboortedatum, n.verhuisleeftijd_weken);
  // Kittens van het andere ras uit een korthaar/langhaar-paar komen erbij: "Brits langhaar · Brits korthaar"
  const ouderRassen = [...rasDelen(n.moeder_ras), ...rasDelen(n.vader_ras)].map((r) => r.toLowerCase());
  const extraRassen = n.stamboom === true ? (n.kitten_rassen ?? []).filter((r) => !ouderRassen.includes(r.toLowerCase())) : [];
  const ras = [rasVan(n), ...extraRassen].filter(Boolean).join(' · ') || null;
  const inschattingTekst = typeTekst(n.vermoedelijk_ras, n.stamboom === true ? [] : n.kitten_rassen ?? []);
  // Is er een inschatting ("Lijkt op") zonder stamboom? Dan voegt het generieke Ras-woord
  // (Huiskat/Kruising/Europese korthaar) niets toe naast die inschatting en laten we het hier weg.
  const heeftInschatting = Boolean(n.vermoedelijk_ras) && n.stamboom !== true;
  // Duimnagels op kaartjes, niet de grote 1600px-foto's — scheelt flink wat dataverkeer op een overzicht met veel kaarten.
  const fotos = (n.fotos?.length ? n.fotos : n.foto ? [n.foto] : []).map(fotoThumbUrl);

  let label: string;
  let labelSoort: NestKaartData['labelSoort'] = 'vrij';
  if (n.verhuisd) {
    label = n.alle_verhuisd ? 'Verhuisd' : 'Gereserveerd';
    labelSoort = 'rustig';
  } else if (a.verwacht) {
    label = `Verwacht over ${dagen(a.dagenTotGeboorte)}`;
    labelSoort = 'optie';
  } else if (n.vrij > 0) {
    const g = geslachtTekst(n);
    label = `${n.vrij} vrij${g ? ` (${g})` : ''} · ${a.wekenTeGaan > 0 ? `nog ${a.wekenTeGaan} wk` : 'mag verhuizen'}`;
  } else {
    label = `${n.optie} onder optie`;
    labelSoort = 'optie';
  }

  return {
    slug: n.slug,
    titel: nestTitel(n),
    label,
    labelSoort,
    regels: [
      [
        a.verwacht ? 'Verwacht nestje' : n.soort === 'herplaatsing' ? aantalDieren(n.kittens, isKatHerplaatsing(n)) : aantalKittens(n.kittens),
        !a.verwacht && n.vrij === 0 ? geslachtTekst(n) : '',
        heeftInschatting ? '' : ras,
      ].filter(Boolean).join(' · '),
      [n.woonplaats, n.provincie].filter(Boolean).join(', '),
      // Zonder stamboom met rasinschatting: "Brits Korthaar type · zonder stamboom", op één regel.
      heeftInschatting ? `${inschattingTekst} · zonder stamboom` : '',
      // Wel tonen bij een expliciet ingevuld "nee" (stamboom === false) zonder raseinschatting —
      // bijv. bij een herplaatsing of vondeling waarvan de verkoper gewoon "geen stamboom" aangeeft.
      !heeftInschatting && n.stamboom === false ? 'Zonder stamboom' : '',
    ],
    prijs: n.verhuisd ? null : n.prijs_overleg ? 'In overleg' : prijsRangeNL(n.prijs_van, n.prijs_tot),
    // Op het kaartje altijd het generieke label (Particulier/Fokker/Opvang), nooit de eigen
    // ingevulde naam ("Jouw naam") — die staat al op de nestjespagina zelf.
    verkoper: n.is_opvang ? 'Opvang' : n.verkoper ? VERKOPER_LABEL[n.verkoper] : null,
    vondeling: n.soort === 'vondeling',
    herplaatsing: n.soort === 'herplaatsing',
    stamboom: n.stamboom,
    catteryGecontroleerd: n.verkoper === 'fokker' && n.cattery_gecontroleerd === true,
    fotos,
    verhuisd: n.verhuisd === true,
    // Kleuren van de kittens als labels: alleen aangeklikte (herkende) kleuren, nooit vrije tekst.
    kleuren: vachtLabels(n.kitten_vachten),
    // Herplaatsing van meer kittens: die verhuizen altijd samen. Anders: kittens die alleen samen gaan.
    samen: n.verhuisd || a.verwacht
      ? null
      : n.soort === 'herplaatsing'
        ? n.kittens > 1 && n.vrij > 0 ? 'Verhuizen samen' : null
        : (n.samen_vrij ?? 0) >= 2 ? `${n.samen_vrij} verhuizen samen` : null,
  };
}
