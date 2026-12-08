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
      ? `Een ras is jarenlang gericht gefokt op bepaalde kenmerken, zoals vacht, bouw en karakter. Een officiële stamboom legt vast van welke ouders en voorouders een kitten afstamt, en bevestigt zo tot welk ras het behoort. Een kitten met stamboom koop je daarom altijd bij een geregistreerde cattery: een fokker die lid is van een kattenvereniging en een eigen, vastgelegde catterynaam heeft. Die fokkers laten de ouderdieren daarnaast vaak testen, bijvoorbeeld met een ${u.test} (${u.omschrijving}).`
      : `Een ras is jarenlang gericht gefokt op bepaalde kenmerken, zoals vacht, bouw en karakter. Een officiële stamboom legt vast van welke ouders en voorouders een kitten afstamt, en bevestigt zo tot welk ras het behoort. Een kitten met stamboom koop je daarom altijd bij een geregistreerde cattery: een fokker die lid is van een kattenvereniging en een eigen, vastgelegde catterynaam heeft. Die fokkers laten de ouderdieren daarnaast vaak testen op erfelijke aandoeningen.`,
    tekst2: `Ook zonder stamboom kan een kitten sterk op een ras lijken, en van zorgvuldig gekozen, gezonde ouders komen. Alleen is de afstamming dan niet vastgelegd. Zeker als de vader onbekend is, blijft het een verrassing hoe het kitten opgroeit.`,
    tekst3: `Daarom maken we op Nestje onderscheid tussen kittens met een stamboom en kittens die op een ras lijken. Zo weet je als toekomstige eigenaar precies wat je kunt verwachten.`,
    tekst4: `Wat voor allebei geldt: op Nestje verhuizen kittens pas vanaf 12 weken. Tot die leeftijd leren ze van hun moeder, broertjes en zusjes hoe ze met mensen en andere dieren omgaan. En een moederpoes mag niet te vaak een nestje krijgen: hooguit 2 keer per jaar en 3 keer per twee jaar. Bij Nestje draait het om transparantie, verantwoord grootbrengen en een fijn thuis voor ieder kitten.`,
    anker: u?.anker ?? '',
  };
}
