import Link from 'next/link';
import { PROVINCIES, RASSEN, RASSEN_ALGEMEEN, rasDelen, rassenBijFilter } from '@/lib/nest';
import { createPublicClient } from '@/lib/supabase/public';
import FilterDirect from '@/components/FilterDirect';

export const SOORTEN: Record<string, string> = {
  stamboom: 'Met stamboom',
  zonderstamboom: 'Zonder stamboom',
  huiskat: 'Huiskat en kruising',
  vondeling: 'Vondelingen',
  herplaatsing: 'Herplaatsing',
};

type Props = {
  zoekterm?: string;
  ras?: string;
  provincie?: string;
  soort?: string;
  alleenVrij?: boolean;
  binnenVier?: boolean;
  alleenVerwacht?: boolean;
  geslacht?: string;
};

/** Zoek- en filterformulier voor het overzicht. Verstuurt altijd naar /kittens; met JavaScript
 *  meteen bij elke keuze (FilterDirect), zonder JavaScript via de knop "Toon". */
export default async function ZoekFilters({
  zoekterm = '',
  ras = '',
  provincie = '',
  soort = '',
  alleenVrij = false,
  binnenVier = false,
  alleenVerwacht = false,
  geslacht = '',
}: Props) {
  const supabase = createPublicClient();
  // Rassen voor het filter: de vaste lijst, aangevuld met wat verkopers zelf hebben ingetypt.
  const { data: rasRijenRuw } = await supabase
    .from('openbare_overzicht')
    .select('moeder_ras, vader_ras, vermoedelijk_ras, stamboom, kitten_rassen')
    .returns<{ moeder_ras: string | null; vader_ras: string | null; vermoedelijk_ras: string | null; stamboom: boolean | null; kitten_rassen: string[] | null }[]>();
  // Een nestje met een "Lijkt op"-inschatting telt hier nergens mee: zonder stamboom komt
  // moeder_ras/vader_ras hier toch alleen als "Huiskat"/"Kruising"/"Europese korthaar" binnen (zie
  // nestje_ras_openbaar), en dat zou een onbevestigd ras ten onrechte als huiskat laten meetellen. Zo'n
  // nestje vind je bij het vrij zoeken en bij "Type: {ras}" op de raspagina zelf.
  const rasRijen = (rasRijenRuw ?? []).filter((r) => !(r.vermoedelijk_ras && r.stamboom !== true));
  // Elk veld wordt eerst netjes gemaakt (“BKH” → “Brits korthaar”, “BKH x BLH” → twee rassen),
  // zodat afkortingen en kruisingen geen dubbele of losse opties in de lijst geven.
  const rassenPerNest = rasRijen.map(
    // Met stamboom tellen ook de eigen rassen van kittens mee (korthaar/langhaar-paar, zie kittens.ras).
    (rij) =>
      new Set(
        [...rasDelen(rij.moeder_ras), ...rasDelen(rij.vader_ras), ...(rij.stamboom === true ? rij.kitten_rassen ?? [] : [])].map((r) =>
          r.toLowerCase(),
        ),
      ),
  );
  const bekend = new Set(RASSEN.map((r) => r.toLowerCase()));
  const extra = new Map<string, string>();
  for (const rij of rasRijen) {
    for (const t of [...rasDelen(rij.moeder_ras), ...rasDelen(rij.vader_ras)]) {
      if (!bekend.has(t.toLowerCase()) && !extra.has(t.toLowerCase())) extra.set(t.toLowerCase(), t);
    }
  }
  const rassenFilter = [...RASSEN, ...[...extra.values()].sort((a, b) => a.localeCompare(b, 'nl'))];

  // Hoeveel nestjes er per ras in het overzicht staan. Een kruising telt mee bij beide rassen.
  const aantalPerRas = new Map<string, number>();
  for (const r of rassenFilter) {
    // Verwante rassen tellen mee, net als in het overzicht (Siberische kat → ook Neva Masquerade).
    const zoek = rassenBijFilter(r);
    aantalPerRas.set(r, rassenPerNest.filter((set) => zoek.some((z) => set.has(z))).length);
  }
  const metNestjes = rassenFilter.filter((r) => (aantalPerRas.get(r) ?? 0) > 0);
  const zonderNestjes = rassenFilter.filter((r) => (aantalPerRas.get(r) ?? 0) === 0);
  const algemeen = new Set(RASSEN_ALGEMEEN.map((r) => r.toLowerCase()));
  const zonderStamboom = zonderNestjes.filter((r) => algemeen.has(r.toLowerCase()));
  const andereRassen = zonderNestjes.filter((r) => !algemeen.has(r.toLowerCase()));

  const filtersActief = Boolean(zoekterm || ras || provincie || soort || alleenVrij || binnenVier || alleenVerwacht || geslacht);

  return (
    <form className="zoekfilters" method="get" action="/kittens">
      <FilterDirect />
      <h2>Zoeken</h2>
      <label className="veld breedveld">
        <span className="sr-only">Zoekwoord</span>
        <input type="search" name="q" defaultValue={zoekterm} placeholder="Naam, ras of woonplaats" maxLength={40} />
      </label>
      <label className="veld">
        <span>Ras</span>
        <select name="ras" defaultValue={ras}>
          <option value="">Alle rassen</option>
          {metNestjes.length > 0 && (
            <optgroup label="Nu beschikbaar">
              {metNestjes.map((r) => (
                <option key={r} value={r}>{`${r} (${aantalPerRas.get(r)})`}</option>
              ))}
            </optgroup>
          )}
          {zonderStamboom.length > 0 && (
            <optgroup label="Zonder stamboom">
              {zonderStamboom.map((r) => <option key={r} value={r}>{r}</option>)}
            </optgroup>
          )}
          <optgroup label="Rassen met stamboom">
            {andereRassen.map((r) => <option key={r} value={r}>{r}</option>)}
          </optgroup>
        </select>
      </label>
      <label className="veld">
        <span>Kater of poes</span>
        <select name="geslacht" defaultValue={geslacht}>
          <option value="">Maakt niet uit</option>
          <option value="kater">♂ Kater (nog vrij)</option>
          <option value="poes">♀ Poes (nog vrij)</option>
        </select>
      </label>
      <label className="veld">
        <span>Provincie</span>
        <select name="provincie" defaultValue={provincie}>
          <option value="">Heel Nederland en België</option>
          {PROVINCIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </label>
      <label className="veld">
        <span>Soort</span>
        <select name="soort" defaultValue={soort}>
          <option value="">Alle nestjes</option>
          {Object.entries(SOORTEN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="vink breedveld">
        <input type="checkbox" name="vrij" value="1" defaultChecked={alleenVrij} />
        <span>Alleen met kittens die nog vrij zijn</span>
      </label>
      <label className="vink breedveld">
        <input type="checkbox" name="binnen4" value="1" defaultChecked={binnenVier} />
        <span>Verhuist binnen 4 weken</span>
      </label>
      <label className="vink breedveld">
        <input type="checkbox" name="verwacht" value="1" defaultChecked={alleenVerwacht} />
        <span>Nog verwacht (nog niet geboren)</span>
      </label>
      <div className="filterknoppen breedveld">
        <button className="btn primary filter-toon">Toon</button>
        {filtersActief && <Link href="/kittens" className="wisfilters">Wis filters</Link>}
      </div>
    </form>
  );
}
