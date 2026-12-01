import { RASSEN_ALGEMEEN } from '@/lib/nest';

/** Het artikel op kattenverzorging.com over raskitten kopen. Verandert de link, pas hem dan alleen hier aan. */
export const RAS_ARTIKEL_URL = 'https://www.kattenverzorging.com/raskitten-kopen-waarom-een-stamboom/';

type Uitleg = { anker: string; test: string; omschrijving: string };

/** Per ras: het anker in het testschema van het artikel, en de gezondheidstest waarop de ouders worden gecontroleerd. Kleine letters. */
const PER_RAS: Record<string, Uitleg> = {
  'maine coon': { anker: 'maine-coon', test: 'HCM-test', omschrijving: 'een onderzoek naar een hartziekte die vaak voorkomt bij dit ras' },
  'brits korthaar': { anker: 'brits-korthaar', test: 'PKD-test', omschrijving: 'een onderzoek naar een erfelijke nierziekte' },
  'brits langhaar': { anker: 'brits-korthaar', test: 'PKD-test', omschrijving: 'een onderzoek naar een erfelijke nierziekte' },
  perzisch: { anker: 'pers-exotic', test: 'PKD-test', omschrijving: 'een onderzoek naar een erfelijke nierziekte die bij dit ras vaak voorkomt' },
  exotic: { anker: 'pers-exotic', test: 'PKD-test', omschrijving: 'een onderzoek naar een erfelijke nierziekte die bij dit ras vaak voorkomt' },
  ragdoll: { anker: 'ragdoll', test: 'HCM-test', omschrijving: 'een onderzoek naar een hartziekte die bij dit ras hoort' },
  'noorse boskat': { anker: 'noorse-boskat', test: 'GSD IV- en PK-def-test', omschrijving: 'een onderzoek naar een stofwisselingsziekte en een bloedziekte' },
  bengaal: { anker: 'bengaal', test: 'PRA-b-test', omschrijving: 'een onderzoek naar een oogziekte die blindheid geeft' },
  'siberische kat': { anker: 'siberische-kat', test: 'HCM-test', omschrijving: 'een onderzoek naar een hartziekte' },
};

/** Uitleg bij een gekozen ras, of null voor Huiskat, Kruising en Europese korthaar. */
export function rasUitleg(ras: string) {
  const l = ras.trim().toLowerCase();
  if (!l || RASSEN_ALGEMEEN.some((r) => r.toLowerCase() === l)) return null;
  const u = PER_RAS[l];
  return {
    tekst1: u
      ? `Een officiële stamboom geeft inzicht in de afstamming van een kitten en bevestigt tot welk ras het behoort. Daarnaast kunnen fokkers informatie delen over gezondheidsonderzoeken van de ouderdieren, zoals een ${u.test} (${u.omschrijving}).`
      : `Een officiële stamboom geeft inzicht in de afstamming van een kitten en bevestigt tot welk ras het behoort. Daarnaast kunnen fokkers informatie delen over gezondheidsonderzoeken van de ouderdieren.`,
    tekst2: `Ook zonder stamboom kunnen kittens qua uiterlijk en karakter sterk op een bepaald ras lijken. En ook deze kittens kunnen afkomstig zijn van ouderdieren die zorgvuldig zijn geselecteerd en gezondheidsonderzoeken hebben gehad.`,
    tekst3: `Het verschil zit vooral in de officieel vastgelegde afstamming. Daarom maken we op Nestje onderscheid tussen kittens met een stamboom en kittens die qua uiterlijk op een bepaald ras lijken. Zo weet je als toekomstige eigenaar precies wat je kunt verwachten.`,
    tekst4: `Bij Nestje draait het om transparantie, verantwoord grootbrengen en een fijn thuis voor ieder kitten.`,
    anker: u?.anker ?? '',
  };
}
