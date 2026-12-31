import Link from 'next/link';
import { notFound } from 'next/navigation';
import Aftelling from '@/components/Aftelling';
import { kenmerken, KARAKTER, labelsVan, PAST_NIET, redenLabel, THUIS_NODIG } from '@/lib/herplaatsing';
import Fotostrip from '@/components/Fotostrip';
import KlikbareFoto from '@/components/KlikbareFoto';
import KopieerLink from '@/components/KopieerLink';
import BewerkIcoon from '@/components/BewerkIcoon';
import EigenaarBalk from '@/components/EigenaarBalk';
import Hartknop from '@/components/Hartknop';
import Weergaveteller from '@/components/Weergaveteller';
import Voet from '@/components/Voet';
import { TerugNaarOverzicht } from '@/components/Overzichtgeheugen';
import NestjeZijbalk from '@/components/NestjeZijbalk';
import { CONFIG, fotoUrl, metUtm } from '@/lib/config';
import { aantalDieren, aantalKittens, catteryNaam, dierWoord, isKatHerplaatsing, leeftijdTekst, herplaatsingNaam, samenGroep, samenWoord, zoektThuis, aftelling, dagen, datumNL, maandJaarNL, nestTitel, ouderLabel, verkoperVan, VERKOPER_LABEL, prijsNL, rasDelen, rasPaarVoor, rassenVoorKittens, typeRassen, STATUS_PUBLIEK, STATUSSEN, GOEDE_UITSLAG, TEST_UITLEG } from '@/lib/nest';
import { haalNestje } from './data';
import { rasVan } from '@/lib/kaart';
import { landingVoor } from '@/lib/landing';
import { createPublicClient } from '@/lib/supabase/public';
import GebruikelijkeTesten from '@/components/GebruikelijkeTesten';
import { testRassen } from '@/lib/rastesten';
import { heeftBekekenTest, registerNaam, veiligeLink, type TestMetBewijs } from '@/lib/testen';
import { GEZONDHEID_NEST, toonCastratieAfspraak, vertrouwenHerplaatsing, VERTROUWEN_NEST, type VertrouwenVeld } from '@/lib/vertrouwen';

type Extra = Partial<Record<VertrouwenVeld, boolean>> & {
  cattery_gecontroleerd?: boolean;
  verkoper?: {
    naam: string;
    slug: string;
    foto: string | null;
    intro: string | null;
    sinds_jaar: number | null;
    rassen: string | null;
    vereniging: string | null;
    is_opvang: boolean;
  } | null;
};

/**
 * Vinkjes van het nestje (staan al in `nest` zelf, via de view) plus de gegevens van de
 * verkoper (als die een profielpagina heeft). Geen extra query meer naar openbare_nesten:
 * die data is al opgehaald door haalNestje(), dat scheelde een onnodige round-trip per bezoek.
 */
async function haalExtra(nest: Extra, profielSlug: string | null): Promise<Extra> {
  if (!profielSlug) return nest;
  const db = createPublicClient();
  const [p, x] = await Promise.all([
    db.from('openbare_profielen').select('slug, naam, foto, intro').eq('slug', profielSlug).maybeSingle(),
    db.from('openbare_profiel_extra').select('sinds_jaar, rassen, vereniging, is_opvang').eq('slug', profielSlug).maybeSingle(),
  ]);
  const prof = p.data as { slug: string; naam: string; foto: string | null; intro: string | null } | null;
  const ext = x.data as { sinds_jaar: number | null; rassen: string | null; vereniging: string | null; is_opvang: boolean | null } | null;
  return {
    ...nest,
    verkoper: prof
      ? { ...prof, sinds_jaar: ext?.sinds_jaar ?? null, rassen: ext?.rassen ?? null, vereniging: ext?.vereniging ?? null, is_opvang: ext?.is_opvang ?? false }
      : null,
  };
}
import { RASLIJST_RASSEN } from '@/lib/wachtlijst/rassen';
import AndereNestjes from '@/components/AndereNestjes';
import Artikelen from '@/components/Artikelen';

/**
 * De nestjespagina zelf. Gedeeld door /n/[slug] (openbaar, tijdelijk bewaard voor snelheid en minder
 * rekentijd) en /n/[slug]/voorbeeld (alleen voor de beheerder, altijd vers, ook vóór vrijgave).
 */
export default async function NestjesWeergave({ slug, voorbeeld = false }: { slug: string; voorbeeld?: boolean }) {
  const data = await haalNestje(slug);
  if (!data) notFound();

  const { nest, kittens, nestFotos, profiel, inOverzicht } = data;

  // Een nestje is pas "vrijgegeven" als de basis compleet is (SQL-functie nestje_vrijgegeven: moederfoto,
  // ras en, na de geboortemarge, complete kittens). Dat staat los van de controle: goedkeuring gaat alleen
  // over het openbare overzicht. Nestje zelf (de beheerder) mag een onvolledige pagina wél alvast bekijken.
  // Gewone bezoekers en de verkoper zelf zien de placeholder hieronder; de verkoper ook de knop Aanpassen.
  // Alleen via /n/[slug]/voorbeeld (beheerder): dan ook een nog niet vrijgegeven pagina tonen.
  const magVoorbekijken = voorbeeld && !nest.vrijgegeven;
  if (!nest.vrijgegeven && !magVoorbekijken) {
    return (
      <main className="wrap tekst">
        <div className="bar">
          <Link href="/kittens" className="brand">Nestje</Link>
        </div>
        <EigenaarBalk slug={slug} />
        <section className="hero">
          <h1>Deze pagina komt zo online</h1>
          <p>
            De verkoper vult deze pagina nog aan, bijvoorbeeld met foto&apos;s of de gegevens van de kittens. Zodra dat
            klaar is, staat hij hier vanzelf. Kom straks nog eens kijken.
          </p>
        </section>
        <Voet />
      </main>
    );
  }

  const a = aftelling(nest.geboortedatum, nest.verhuisleeftijd_weken);
  const heeftVader = Boolean(
    nest.vader_naam?.trim() || nest.over_vader?.trim() || nest.vader_ras?.trim() || nest.vader_gewicht || nest.vader_foto,
  );
  const testInfo = nest.ouders_test_info?.trim();
  const vondeling = nest.soort === 'vondeling';
  const herplaatsing = nest.soort === 'herplaatsing';
  // Meerdere kittens in één herplaatsing: die verhuizen samen (één prijs voor allemaal).
  const samenHerplaatst = herplaatsing && kittens.length > 1;
  // Kittens die samen verhuizen zijn niet altijd op dezelfde dag geboren: dan per kitten een leeftijd.
  const wekenOud = (k: (typeof kittens)[number]) =>
    aftelling((samenHerplaatst && k.geboortedatum) || nest.geboortedatum, nest.verhuisleeftijd_weken).leeftijdWeken;
  const verschillendeLeeftijd = samenHerplaatst && new Set(kittens.map((k) => k.geboortedatum || nest.geboortedatum)).size > 1;
  const leeftijden = kittens.map(wekenOud);
  // Herplaatsing van een volwassen kat (1 jaar of ouder): "kat" in plaats van "kitten", leeftijd in maanden/jaren.
  const kat = isKatHerplaatsing(nest);
  const dier = dierWoord(kat);
  const geboorteVan = (k: (typeof kittens)[number]) => (samenHerplaatst && k.geboortedatum) || nest.geboortedatum;
  // Jongste en oudste, voor "nu 5 maanden tot 3 jaar oud" bij een duo dat niet even oud is.
  const geboortes = kittens.map(geboorteVan).sort();
  const titel = nestTitel(nest);
  const mTesten: TestMetBewijs[] = nest.moeder_testen ?? [];
  const vTesten: TestMetBewijs[] = nest.vader_testen ?? [];
  const beideGetest = heeftBekekenTest(mTesten) && heeftBekekenTest(vTesten);
  const ietsBekeken = heeftBekekenTest(mTesten) || heeftBekekenTest(vTesten);
  const gestructureerd = mTesten.length + vTesten.length > 0;
  // Gebruikelijke testen: het ras van de ouders, of zonder stamboom de inschatting van de verkoper ("Lijkt op").
  const testRasType = nest.stamboom !== true;
  const testRas = nest.soort !== 'eigen' ? [] : testRasType ? testRassen(nest.vermoedelijk_ras) : testRassen(nest.moeder_ras, nest.vader_ras);
  const stamboomRegel =
    nest.stamboom === true && (nest.stamboom_organisatie || nest.cattery)
      ? `Stamboom${nest.stamboom_organisatie ? ` via ${nest.stamboom_organisatie.replace(/ \(.*\)$/, '')}` : ''}${nest.cattery ? `, cattery ${nest.cattery}` : ''}.`
      : '';
  const ouderTest = gestructureerd
    ? ''
    : nest.ouders_getest === true
      ? `Ouders getest op erfelijke aandoeningen${testInfo ? `: ${testInfo}` : ''}.`
      : nest.ouders_getest === false
        ? 'Ouders niet getest op erfelijke aandoeningen.'
        : '';
  // Gezondheid en vertrouwen per nestje, plus het blokje over de verkoper
  const extra = await haalExtra(nest, profiel?.profiel_slug ?? null);
  const gezondheid = GEZONDHEID_NEST.filter(([v]) => extra?.[v]);
  const vertrouwenVelden = nest.soort === 'herplaatsing' ? vertrouwenHerplaatsing(kat, kittens.length) : VERTROUWEN_NEST;
  const vertrouwen = vertrouwenVelden.filter(([v]) => extra?.[v] && !(v === 'stamboom_papieren' && nest.stamboom !== true) && !(v === 'castratie_afspraak' && !toonCastratieAfspraak(extra)));
  // Zonder stamboom wordt een echte rasnaam hier serverside al teruggebracht tot "Huiskat" (zie
  // nestje_ras_openbaar in de database) — maar dat woord hoort hier niet thuis als de verkoper zelf
  // via "Lijkt op" al een inschatting heeft gegeven: dan laten we het ras hier gewoon weg (de
  // inschatting staat al, duidelijk gelabeld met "Zonder stamboom", verderop bij de kenmerken).
  const heeftInschattingOuders = Boolean(nest.vermoedelijk_ras) && nest.stamboom !== true;
  const moederLabel = ouderLabel(nest.moeder_naam, heeftInschattingOuders ? null : nest.moeder_ras, nest.moeder_gewicht);
  const vaderLabel = ouderLabel(nest.vader_naam, heeftInschattingOuders ? null : nest.vader_ras, nest.vader_gewicht);
  const overMoeder =
    nest.over_moeder?.trim() ||
    `${nest.moeder_naam} is de moeder van dit nestje. Je bent welkom om de kittens en ${nest.moeder_naam} te komen bekijken voordat je beslist.`;
  const telling = STATUSSEN.map((s) => [s, kittens.filter((k) => k.status === s).length] as const).filter(
    ([, n]) => n > 0,
  );
  // Herplaatsing van meerdere kittens die alleen samen verhuizen: één knop voor het hele duo (of trio),
  // en op elke kaart alleen een regel "Verhuist samen met …". Hebben ze allemaal dezelfde status, dan
  // ook bovenaan één label ("Samen vrij") in plaats van "2 vrij", wat als twee losse kansen leest.
  const samenNamen = herplaatsingNaam(kittens.map((k) => k.naam));
  // Gewoon nestje of vondelingen waarvan álle kittens één groepje "alleen samen" vormen: dezelfde weergave
  // als een herplaatsing (één label, één knop onder de kaartjes), maar met de prijs per kitten.
  const heelNestSamen = !herplaatsing && kittens.length > 1 &&
    kittens.every((k) => k.samen_soort === 'alleen' && k.samen_groep && k.samen_groep === kittens[0].samen_groep);
  const alleSamen = samenHerplaatst || heelNestSamen;
  const samenBeschikbaar = alleSamen ? kittens.find((k) => k.status === 'vrij' || k.status === 'optie') : undefined;
  const samenStatus = alleSamen && telling.length === 1 ? telling[0][0] : null;
  const paginaUrl = `${CONFIG.siteUrl}/n/${nest.slug}`;
  const verkoper = verkoperVan(nest);
  // "Opvang" komt van het profiel (uitbreiding 49) en geldt voor alle nestjes van die verkoper,
  // ook Vondelingen/Herplaatsing (waar verkoper zelf altijd null is). Anders dan "Particulier" is
  // dit geen vangnet-label maar echte info, dus die blijft altijd zichtbaar, ook naast een eigen naam.
  const isOpvang = Boolean(extra?.verkoper?.is_opvang);
  const verkoperChipLabel = isOpvang ? 'Opvang' : verkoper ? VERKOPER_LABEL[verkoper] : null;
  // "Particulier" is puur een vangnet-label voor "we weten verder niets specifieks over deze
  // verkoper". Vult iemand zelf een naam in (bijv. een stichtingsnaam), dan vertelt die naam al
  // wie het is en wordt de generieke badge ernaast overbodig en soms zelfs tegenstrijdig (zie
  // Esther/Manos Amigas, nov. 2026). "Fokker" is wél een verdiende, geverifieerde status en blijft
  // altijd gewoon zichtbaar, ook naast een eigen naam.
  const toonVerkoperChip = isOpvang || verkoper === 'fokker' || (verkoper === 'particulier' && !nest.verkoper_naam?.trim());
  const organisatie = nest.stamboom_organisatie?.replace(/ \(.*\)$/, '');
  // Wachtlijst: open zolang het nestje loopt en er nog kittens vrij of onder optie zijn (of ze nog niet geboren zijn).
  const wachtlijstOpen =
    !nest.afgerond && (a.verwacht || kittens.some((k) => k.status === 'vrij' || k.status === 'optie'));
  // Tekst bij de knop hangt af van de situatie: nog niet geboren, kittens vrij, of alles onder optie.
  const vrijeKittens = kittens.filter((k) => k.status === 'vrij').length;
  // Zijn er kittens vrij en heeft de verkoper WhatsApp, dan is de knop bij elk kitten het contact.
  // De interesselijst staat dan als kleine link onder de kittens, voor wie liever niet appt.
  const whatsappPerKitten = !a.verwacht && vrijeKittens > 0 && nest.heeft_whatsapp;
  // Herplaatsing: geen wachtlijst, maar een interesseformulier (de verkoper neemt zelf contact op).
  const interesse = herplaatsing
    ? { knop: 'Ik heb interesse', uitleg: 'Laat je gegevens achter, dan neemt de verkoper contact met je op.' }
    : a.verwacht
    ? { knop: 'Interesse in dit nestje', uitleg: 'Laat je gegevens achter. Je krijgt een mail als de kittens geboren zijn.' }
    : vrijeKittens > 0
      ? {
          knop: 'Ik heb interesse',
          uitleg: `Er ${vrijeKittens === 1 ? 'is nog 1 kitten' : `zijn nog ${vrijeKittens} kittens`} vrij. Laat je gegevens achter, dan kan de verkoper je een kitten aanbieden.`,
        }
      : {
          knop: 'Zet me op de wachtlijst',
          uitleg: 'Alle kittens staan onder optie. Komt er een kitten vrij, dan kan de verkoper het jou aanbieden.',
        };
  // Zonder dubbele: moeder en vader van hetzelfde ras leveren één tag op, niet twee.
  const rassenNest = [
    ...new Map([...rasDelen(nest.moeder_ras), ...rasDelen(nest.vader_ras)].map((r) => [r.toLowerCase(), r])).values(),
  ];
  // Ras per kitten (korthaar/langhaar-paar, bijv. een Brits korthaar in een nest Brits langhaar). Alleen
  // in beeld als minstens één kitten afwijkt van het ras van het nestje; dan staat het bij elk kitten.
  const kittenRas = rasPaarVoor(rassenVoorKittens(nest, true));
  const eigenRassen = kittenRas
    ? [...new Set(kittens.map((k) => k.ras).filter((r): r is string => Boolean(r) && kittenRas.paar.includes(r!)))]
    : [];
  const afwijkendeRassen = kittenRas ? eigenRassen.filter((r) => r !== kittenRas.standaard) : [];
  const rasVanKitten = (k: { ras?: string | null }) =>
    kittenRas && afwijkendeRassen.length ? (k.ras && kittenRas.paar.includes(k.ras) ? k.ras : kittenRas.standaard) : '';
  const rassenTags = [...rassenNest, ...afwijkendeRassen.filter((r) => !rassenNest.some((x) => x.toLowerCase() === r.toLowerCase()))];
  const rasVoorLijst =
    nest.stamboom === true && rassenNest.length === 1 && RASLIJST_RASSEN.includes(rassenNest[0]) ? rassenNest[0] : null;
  const verkoperLabel = isOpvang ? 'Opvang' : verkoper ? VERKOPER_LABEL[verkoper] : vondeling ? 'Vondeling' : 'Verkoper';
  // Voorrang: wat de verkoper zelf als naam invulde bij dit nestje, dan de catterynaam, dan het
  // profiel (als er een openbare profielpagina is), en anders gewoon "Fokker"/"Particulier".
  const zijbalkNaam =
    nest.verkoper_naam || (nest.stamboom === true && nest.cattery ? catteryNaam(nest.cattery) : extra?.verkoper?.naam) || verkoperLabel;
  // De foto komt altijd van het profiel (één foto per account); het welkomstzinnetje hoort juist
  // bij dit ene nestje, dus alleen tonen als de verkoper zelf hier een naam heeft ingevuld.
  const zijbalkFoto = extra?.verkoper?.foto ?? null;
  const zijbalkTekst = nest.verkoper_naam ? nest.verkoper_tekst : null;

  return (
    <main className="wrap breed">
      <Weergaveteller slug={nest.slug} />
      <div className="bar">
        {inOverzicht ? (
          <TerugNaarOverzicht className="brand" />
        ) : (
          <Link href="/" className="brand">
            Nestje
          </Link>
        )}
        <span className="balkrechts">
          <KopieerLink url={paginaUrl} className="btn ghost klein" />
        </span>
      </div>
      <EigenaarBalk slug={nest.slug} />
      {magVoorbekijken && (
        <div
          role="status"
          style={{
            background: '#fff3cd',
            border: '1px solid #e0c268',
            borderRadius: 8,
            padding: '10px 14px',
            margin: '0 0 16px',
            fontSize: 14,
          }}
        >
          👁️ <strong>Voorbeeld voor controle</strong> — deze pagina is nog niet vrijgegeven. Bezoekers zien nu nog
          &quot;Deze pagina komt zo online&quot;.
        </div>
      )}

      <div className="overzicht-grid">
        <aside className="filterbalk alleen-desktop" aria-label="Over deze verkoper">
          <div className="zijbalk-bewerkrij">
            <BewerkIcoon slug={nest.slug} anchor="sectie-gegevens" label="Gegevens aanpassen" />
          </div>
          <NestjeZijbalk
            naam={zijbalkNaam}
            profielSlug={extra?.verkoper?.slug ?? profiel?.profiel_slug ?? null}
            chipTekst={verkoperLabel}
            sindsJaar={extra?.verkoper?.sinds_jaar ?? null}
            vrijeKittens={vrijeKittens}
            totaalKittens={kittens.length}
            paginaUrl={paginaUrl}
            whatsappDeelTekst={herplaatsing ? `Kijk eens, ${zoektThuis(nest.moeder_naam)} op Nestje:` : `Kijk eens naar het nestje van ${nest.moeder_naam} op Nestje:`}
            foto={zijbalkFoto}
            tekst={zijbalkTekst}
            lidSinds={nest.lid_sinds ? maandJaarNL(nest.lid_sinds) : null}
          />
        </aside>
        <div className="overzicht-lijst">

          {nestFotos.length > 0 ? (
            <div className="nestfoto">
              <Fotostrip fotos={nestFotos.map(fotoUrl)} naam={`het nestje van ${nest.moeder_naam}`} vul />
            </div>
          ) : herplaatsing && kittens.some((k) => k.fotos.length > 0) ? (
            // Herplaatsing heeft geen aparte nestfoto's — gebruik daarom bovenaan alvast de eigen foto's
            // van het kitten (of van beide kittens die samen verhuizen), zodat die niet pas helemaal
            // onderin bij de kittenkaart te zien zijn.
            <div className="nestfoto">
              <Fotostrip fotos={kittens.flatMap((k) => k.fotos).map(fotoUrl)} naam={nest.moeder_naam} vul />
            </div>
          ) : null}

          <section className="hero">
            {profiel && (
              <p className="van-profiel">
                Een nestje van <Link href={`/van/${profiel.profiel_slug}`}>{profiel.profiel_naam}</Link>
              </p>
            )}
            {vondeling && <span className="chip optie labelchip">Vondelingen</span>}
            {herplaatsing && <span className="chip optie labelchip">Herplaatsing</span>}
            <h1>{titel}</h1>
            {verkoperChipLabel && toonVerkoperChip && (
              <p className="verkoper-info">
                <span className="chip verkoper">{verkoperChipLabel}</span>
                {verkoper === 'fokker' && nest.cattery && (
                  // Het label ervoor zegt al "Cattery": hier alleen de naam, anders staat het er dubbel.
                  <span>
                    {nest.cattery}
                    {organisatie && organisatie !== 'Anders' ? `, aangesloten bij ${organisatie}` : ''}
                  </span>
                )}
              </p>
            )}
            {a.verwacht ? (
              <p className="hero-feiten">
                De kittens van {nest.moeder_naam} worden verwacht rond {datumNL(a.geboren)}
                {nest.woonplaats ? ` in ${nest.woonplaats}` : ''}.
              </p>
            ) : verschillendeLeeftijd ? (
              <p className="hero-feiten">
                {aantalDieren(kittens.length, kat)}{nest.woonplaats ? ` in ${nest.woonplaats}` : ''}, nu{' '}
                {nest.geboortedatum_geschat ? 'ongeveer ' : ''}
                {Math.max(...leeftijden) < 26
                  ? `${Math.min(...leeftijden)} tot ${Math.max(...leeftijden)} weken`
                  : `${leeftijdTekst(geboortes[geboortes.length - 1])} tot ${leeftijdTekst(geboortes[0])}`}{' '}
                oud.
              </p>
            ) : (
              <p className="hero-feiten">
                {herplaatsing ? aantalDieren(kittens.length, kat) : aantalKittens(kittens.length)}, geboren {nest.geboortedatum_geschat ? 'rond' : 'op'} {datumNL(a.geboren)}
                {nest.geboortedatum_geschat ? ' (geschat)' : ''}
                {nest.woonplaats ? ` in ${nest.woonplaats}` : ''}. {kittens.length === 1 ? (kat ? (kittens[0]?.geslacht === 'poes' ? 'Zij is' : kittens[0]?.geslacht === 'kater' ? 'Hij is' : 'Hij of zij is') : 'Het is') : 'Ze zijn'} nu {nest.geboortedatum_geschat ? 'ongeveer ' : ''}
                {leeftijdTekst(nest.geboortedatum)} oud.
              </p>
            )}
            {(rassenNest.length > 0 || nest.stamboom !== null || (nest.vermoedelijk_ras && nest.stamboom !== true)) && (
              <p className="kenmerken">
                {/* Is er een inschatting ("Lijkt op") zonder stamboom? Dan voegt het generieke Ras-label
                    (Huiskat/Kruising/Europese korthaar) niets toe naast die inschatting en laten we het
                    hier weg — het blijft intern wel gewoon het Ras-veld, alleen niet in beeld. */}
                {!(nest.vermoedelijk_ras && nest.stamboom !== true) && rassenTags.map((r) => {
                  const l = landingVoor('ras', r);
                  return (
                    <span key={r} className="tag">
                      {l ? <Link href={`/kittens/${l.slug}`}>{r}</Link> : r}
                    </span>
                  );
                })}
                {nest.stamboom === true && (
                  <span className="tag stamboom">
                    <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 3l7 3v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
                      <path d="M9 12l2 2 4-4" />
                    </svg>
                    Met stamboom
                  </span>
                )}
                {/* Zonder stamboom maar mét rasinschatting: één label "Brits Korthaar type" (per ras), dat zegt
                    zowel het uiterlijk als dat er geen stamboom is. Alleen zonder inschatting blijft het losse
                    label "Zonder stamboom" staan. */}
                {nest.stamboom !== true && !nest.vermoedelijk_ras && <span className="tag">Zonder stamboom</span>}
                {nest.vermoedelijk_ras && nest.stamboom !== true && (() => {
                  // Eén label: "Bengaal × Europese korthaar type" of "Brits korthaar · Brits langhaar type",
                  // elke rasnaam los klikbaar naar zijn raspagina, "type" één keer aan het eind.
                  const { kruising, extra, metType } = typeRassen(nest.vermoedelijk_ras, afwijkendeRassen);
                  const naam = (r: string) => {
                    const l = landingVoor('ras', r);
                    return l ? <Link key={r} href={`/kittens/${l.slug}`}>{r}</Link> : <span key={r}>{r}</span>;
                  };
                  const groepen = [kruising, ...extra.map((r) => [r])].filter((g) => g.length);
                  return (
                    <span className="tag" title="Uiterlijk van dit ras, zonder bevestigde stamboom">
                      {groepen.map((g, gi) => (
                        <span key={gi}>
                          {gi > 0 && ' · '}
                          {g.map((r, ri) => (
                            <span key={r}>{ri > 0 && ' × '}{naam(r)}</span>
                          ))}
                        </span>
                      ))}
                      {metType && <>&nbsp;type</>}
                    </span>
                  );
                })()}
                {nest.vermoedelijk_ras && nest.stamboom !== true && <span className="zonder-stamboom">zonder stamboom</span>}
              </p>
            )}
            <Aftelling geboortedatum={nest.geboortedatum} weken={nest.verhuisleeftijd_weken} geschat={nest.geboortedatum_geschat} enkelvoud={kittens.length === 1} volwassen={kat} />
            {nest.bijzonderheden?.trim() && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <div className="nest-verhaal">
                  <h2>{herplaatsing ? 'Goed om te weten' : 'Over dit nestje'}</h2>
                  <p>{nest.bijzonderheden.trim()}</p>
                </div>
                <BewerkIcoon slug={nest.slug} anchor="sectie-gegevens" label="Bijzonderheden aanpassen" />
              </div>
            )}
            {samenHerplaatst && (
              <p className="bijzonderheden samen" role="note">
                <strong>{herplaatsingNaam(kittens.map((k) => k.naam))} verhuizen alleen samen.</strong>{' '}
                {nest.prijs_overleg
                  ? 'Prijs in overleg.'
                  : nest.prijs != null
                    ? `${prijsNL(Number(nest.prijs))} voor ${samenWoord(kittens.length)} samen.`
                    : ''}
              </p>
            )}
            {herplaatsing && (nest.herplaatsing_verhaal?.trim() || redenLabel(nest.herplaatsing_reden)) && (
              <div className="nest-verhaal">
                <h2>Het verhaal</h2>
                {redenLabel(nest.herplaatsing_reden) && (
                  <p className="herplaats-reden"><strong>Reden van herplaatsing:</strong> {redenLabel(nest.herplaatsing_reden)}</p>
                )}
                {nest.herplaatsing_verhaal?.trim() && <p>{nest.herplaatsing_verhaal.trim()}</p>}
              </div>
            )}
            {herplaatsing && (
              <p className="hint herplaats-begrip">
                Herplaatsen is een zorgvuldige keuze, in het belang van {kittens.length === 1 ? (kat ? 'de kat' : 'het kitten') : `de ${dierWoord(kat, 2)}`}.
                Niet elke reden is zichtbaar: oordeel niet te snel, en vraag gerust naar het hele verhaal.{' '}
                <Link href="/kat-herplaatsen">Waar let je op?</Link>
              </p>
            )}
            {wachtlijstOpen && !whatsappPerKitten && (
              <div className="interesse">
                <Link className="btn primary" href={`/n/${nest.slug}/wachtlijst`} rel="nofollow">
                  {interesse.knop}
                </Link>
                <p className="hint">
                  {interesse.uitleg}
                  {a.verwacht && nest.heeft_whatsapp && (
                    <>
                      {' '}Liever direct contact?{' '}
                      <a href={`/n/${nest.slug}/interesse`} target="_blank" rel="noopener nofollow">Stuur een WhatsApp</a>.
                    </>
                  )}
                </p>
              </div>
            )}
          </section>

          <div className="alleen-mobiel">
            <NestjeZijbalk
              naam={zijbalkNaam}
              profielSlug={extra?.verkoper?.slug ?? profiel?.profiel_slug ?? null}
              chipTekst={verkoperLabel}
              sindsJaar={extra?.verkoper?.sinds_jaar ?? null}
              vrijeKittens={vrijeKittens}
              totaalKittens={kittens.length}
              paginaUrl={paginaUrl}
              whatsappDeelTekst={herplaatsing ? `Kijk eens, ${zoektThuis(nest.moeder_naam)} op Nestje:` : `Kijk eens naar het nestje van ${nest.moeder_naam} op Nestje:`}
              foto={zijbalkFoto}
              tekst={zijbalkTekst}
              toonChip={false}
              lidSinds={nest.lid_sinds ? maandJaarNL(nest.lid_sinds) : null}
            />
          </div>

          {(nest.afgerond || (!a.verwacht && !wachtlijstOpen && kittens.length > 0)) && (
            <div className="afgerond-melding">
              <p style={{ margin: 0 }}>
                {herplaatsing
                  ? `${kittens.length === 1 ? (kat ? 'Deze kat heeft' : 'Dit kitten heeft') : `Deze ${dierWoord(kat, 2)} hebben`} een nieuw thuis gevonden.`
                  : 'Alle kittens van dit nestje hebben een thuis gevonden.'}
              </p>
              {!vondeling && (
                <p className="hint" style={{ margin: '6px 0 0' }}>
                  <Link href={rasVoorLijst ? `/wachtlijst/ras?ras=${encodeURIComponent(rasVoorLijst)}` : '/kittens'}>
                    {rasVoorLijst ? `Mail me bij een nieuw nestje ${rasVoorLijst}` : 'Bekijk andere nestjes'}
                  </Link>
                </p>
              )}
            </div>
          )}

          {telling.length > 0 && (
            <div className="sum">
              {samenStatus ? (
                <span className={`chip ${samenStatus}`}>Samen {STATUS_PUBLIEK[samenStatus].toLowerCase()}</span>
              ) : telling.map(([s, n]) => (
                <span key={s} className={`chip ${s}`}>
                  {n} {STATUS_PUBLIEK[s].toLowerCase()}
                </span>
              ))}
            </div>
          )}

          <div className="kittens-kop">
            <BewerkIcoon slug={nest.slug} anchor="sectie-kittens" label="Kittens aanpassen" />
          </div>
          {/* Eén of twee kittens: bredere kaarten in plaats van smalle kaartjes met lege ruimte ernaast. Zie .kittens.een/.twee. */}
          <div className={`kittens${kittens.length === 1 ? ' een' : kittens.length === 2 ? ' twee' : ''}`}>
            {kittens.map((k) => {
              // Gewoon nestje of vondelingen: kittens die samen verhuizen (alleen samen = één gezamenlijke vraag).
              const sg = herplaatsing || heelNestSamen ? null : samenGroep(k, kittens);
              const vraagNaam = sg?.soort === 'alleen' ? herplaatsingNaam(sg.groep.map((x) => x.naam)) : k.naam;
              return (
              <article key={k.id} id={`kitten-${k.id}`} className={`kit${k.status === 'verhuisd' ? ' is-verhuisd' : ''}`}>
                <div className="portrait">
                  <Fotostrip fotos={k.fotos.map(fotoUrl)} naam={k.naam} />
                  <span className={`chip ${k.status}`}>{STATUS_PUBLIEK[k.status]}</span>
                  <Hartknop kittenId={k.id} hartjes={k.hartjes} />
                </div>
                <div className="kbody">
                  <h2 className="kname">{k.naam}</h2>
                  {(() => {
                    // Naam gemaakt uit geslacht en vacht ("Zwarte kater")? Dan die twee hier niet nog eens herhalen.
                    const meta = [
                      rasVanKitten(k) ? `${rasVanKitten(k)}${nest.stamboom !== true ? ' type' : ''}` : '',
                      k.naamUitVacht ? '' : [k.geslacht === 'kater' ? 'Kater' : k.geslacht === 'poes' ? 'Poes' : '', k.vacht ?? ''].filter(Boolean).join(', '),
                      verschillendeLeeftijd ? `${nest.geboortedatum_geschat ? 'ca. ' : ''}${leeftijdTekst(geboorteVan(k))}` : '',
                      samenHerplaatst
                        ? ''
                        : herplaatsing && (nest.prijs != null || nest.prijs_overleg)
                          ? nest.prijs_overleg ? 'Prijs in overleg' : prijsNL(Number(nest.prijs))
                          : k.prijs != null
                            ? prijsNL(Number(k.prijs))
                            : k.prijs_overleg || nest.prijs_overleg ? 'Prijs in overleg' : nest.prijs ? prijsNL(Number(nest.prijs)) : '',
                    ].filter(Boolean).join(' · ');
                    return meta ? <p className="kmeta">{meta}</p> : null;
                  })()}
                  {k.omschrijving && <p className="komschrijving">{k.omschrijving}</p>}
                  {herplaatsing && (() => {
                    // Eerlijke informatie per kat (herplaatsing stap 2, dieper sinds 17 dec 2026): karakter,
                    // een kenmerkenlijst ("Wat je moet weten"), wat het nieuwe thuis nodig heeft en wat niet past.
                    const karakter = labelsVan(KARAKTER, k.karakter);
                    const rijen = kenmerken(k);
                    const nodig = labelsVan(THUIS_NODIG, k.thuis_nodig);
                    const niet = labelsVan(PAST_NIET, k.past_niet);
                    if (!karakter.length && !rijen.length && !nodig.length && !niet.length && !k.gedrag?.trim() && !k.medisch?.trim()) return null;
                    return (
                      <div className="kit-eerlijk">
                        {karakter.length > 0 && (
                          <ul className="kit-past" aria-label="Karakter">
                            {karakter.map((t) => <li key={t}>{t}</li>)}
                          </ul>
                        )}
                        {k.gedrag?.trim() && (
                          <p className="komschrijving"><strong>In huis:</strong> {k.gedrag.trim()}</p>
                        )}
                        {rijen.length > 0 && (
                          <details className="kit-kenmerken" open={kittens.length === 1 || rijen.length <= 4}>
                            <summary>Wat je moet weten over {k.naam}</summary>
                            <dl>
                              {rijen.map(([vraag, antwoord]) => (
                                <div key={vraag}>
                                  <dt>{vraag}</dt>
                                  <dd>{antwoord}</dd>
                                </div>
                              ))}
                            </dl>
                          </details>
                        )}
                        {nodig.length > 0 && (
                          <p className="komschrijving"><strong>Het nieuwe thuis heeft nodig:</strong> {nodig.join(', ').toLowerCase().replace(/^./, (c) => c.toUpperCase())}</p>
                        )}
                        {niet.length > 0 && (
                          <p className="komschrijving"><strong>Past niet bij {k.naam}:</strong> {niet.join(', ').toLowerCase().replace(/^./, (c) => c.toUpperCase())}</p>
                        )}
                        {k.medisch?.trim() && (
                          <p className="komschrijving"><strong>Medisch:</strong> {k.medisch.trim()}</p>
                        )}
                      </div>
                    );
                  })()}
                  {sg && k.status !== 'verhuisd' && (
                    <p className="samen-regel">
                      {sg.soort === 'alleen' ? 'Verhuist samen met' : 'Gaat liefst samen met'} {herplaatsingNaam(sg.maatjes.map((x) => x.naam))}
                    </p>
                  )}
                  <div className="cta">
                    {alleSamen ? (
                      <p className="hint" style={{ margin: 0 }}>
                        Verhuist samen met {herplaatsingNaam(kittens.filter((x) => x.id !== k.id).map((x) => x.naam))}
                      </p>
                    ) : (k.status === 'vrij' || k.status === 'optie') && nest.heeft_whatsapp ? (
                      <a
                        className="btn groen"
                        href={`/n/${nest.slug}/vraag/${k.id}`}
                        target="_blank"
                        rel="noopener nofollow"
                      >
                        Vraag naar {vraagNaam}
                      </a>
                    ) : (
                      <span className="btn ghost" aria-disabled="true">
                        {k.status === 'verhuisd' ? 'Al verhuisd' : STATUS_PUBLIEK[k.status]}
                      </span>
                    )}
                  </div>
                </div>
              </article>
              );
            })}
          </div>

          {samenBeschikbaar && nest.heeft_whatsapp && (
            <div className="cta" style={{ marginTop: 14 }}>
              <a
                className="btn groen"
                href={`/n/${nest.slug}/vraag/${samenBeschikbaar.id}`}
                target="_blank"
                rel="noopener nofollow"
              >
                Vraag naar {samenNamen}
              </a>
            </div>
          )}

          {wachtlijstOpen && whatsappPerKitten && (
            <p className="interesse-link">
              Liever niet via WhatsApp?{' '}
              <Link href={`/n/${nest.slug}/wachtlijst`} rel="nofollow">Laat je gegevens achter</Link>, dan neemt de verkoper contact met je op.
            </p>
          )}

          {(gezondheid.length > 0 || vertrouwen.length > 0) && (
            <section className="panel vertrouwen-blok" aria-labelledby="vertrouwen-kop">
              <h2 id="vertrouwen-kop">Gezondheid en vertrouwen</h2>
              <div className="vt-grid">
                {gezondheid.length > 0 && (
                  <div>
                    <h3>Geregeld bij verhuizing</h3>
                    <ul className="vt-lijst">
                      {gezondheid.map(([v, l]) => <li key={v}>{l}</li>)}
                    </ul>
                  </div>
                )}
                {vertrouwen.length > 0 && (
                  <div>
                    <h3>Kennismaken</h3>
                    <ul className="vt-lijst">
                      {vertrouwen.map(([v, l]) => <li key={v}>{l}</li>)}
                    </ul>
                  </div>
                )}
              </div>
              <p className="hint" style={{ marginBottom: 0 }}>Ingevuld door de verkoper. Vraag gerust naar het vaccinatieboekje of de papieren.</p>
            </section>
          )}

          <details className="panel vertrouwen-uitleg">
            <summary>Wat is gecontroleerd?</summary>
            <ul>
              <li><strong>Door Nestje:</strong> voordat een nestje hier verschijnt, bekijkt Nestje de gegevens kort. Dat is geen bezoek aan de verkoper en geen medische keuring van de kat.</li>
              <li><strong>Cattery gecontroleerd:</strong> bij sommige catteries heeft Nestje een bewijs van inschrijving bij de rasvereniging goedgekeurd. Dat zie je dan verderop als label bij de fokker.</li>
              <li><strong>Door de verkoper ingevuld:</strong> gegevens over gezondheid, vaccinaties, chip en afspraken zijn door de verkoper zelf ingevuld. Vraag er gerust naar, bijvoorbeeld naar het dierenpaspoort.</li>
            </ul>
          </details>

          {/* Bij een herplaatsing is er geen moeder: moeder_naam is daar de naam van de kat zelf. */}
          {!herplaatsing && (
          <section className="mother">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {heeftVader ? 'De ouders' : `Over ${nest.moeder_naam}`}
              <BewerkIcoon slug={nest.slug} anchor="sectie-ouders" label="Ouders aanpassen" />
            </h2>
            {beideGetest && <p className="beide-getest">✓ Beide ouders getest · bekeken door Nestje</p>}
            <div className={`ouders${heeftVader ? ' twee' : ''}`}>
              <div className="ouder">
                {nest.moeder_foto && (
                  <KlikbareFoto src={fotoUrl(nest.moeder_foto)} alt={`Foto van moeder ${nest.moeder_naam}`} naam={nest.moeder_naam} />
                )}
                {(heeftVader || moederLabel !== nest.moeder_naam) && <h3>Moeder: {moederLabel}</h3>}
                <p>{overMoeder}</p>
                <Testen testen={mTesten} />
              </div>
              {heeftVader && (
                <div className="ouder">
                  {nest.vader_foto && (
                    <KlikbareFoto
                      src={fotoUrl(nest.vader_foto)}
                      alt={`Foto van de vader${nest.vader_naam ? ` ${nest.vader_naam}` : ''}`}
                      naam={nest.vader_naam || 'de vader'}
                    />
                  )}
                  <h3>Vader{vaderLabel ? `: ${vaderLabel}` : ''}</h3>
                  {nest.over_vader?.trim() && <p>{nest.over_vader.trim()}</p>}
                  <Testen testen={vTesten} />
                </div>
              )}
            </div>
            {!gestructureerd && nest.ouders_getest === true ? (
              // Oude manier: één regel tekst voor beide ouders. Zelfde nette kaart als de nieuwe testen.
              <div className="testkaart">
                <p className="testkaart-kop">Gezondheidstesten ouders</p>
                <ul className="oudertesten">
                  <li>
                    <div className="test-info">
                      <span className="t">{testInfo ? `Getest op: ${testInfo}` : 'Getest op erfelijke aandoeningen'}</span>
                      <span className="u">Uitslagen per ouder zijn niet ingevuld. Vraag de verkoper gerust om de uitslagen.</span>
                    </div>
                    <div className="testlabels">
                      <span className="testlabel">Opgegeven</span>
                    </div>
                  </li>
                </ul>
              </div>
            ) : (
              ouderTest && <p className="ouderfeit">{ouderTest}</p>
            )}
            <GebruikelijkeTesten
              rassen={testRas}
              type={testRasType}
              moeder={mTesten}
              vader={vTesten}
              losseTekst={!gestructureerd && nest.ouders_getest === true}
            />
            {gestructureerd && (
              <>
                <p className="hint testhint">
                  {ietsBekeken
                    ? '“Bekeken door Nestje”: wij hebben de uitslag gezien en hij klopt. “Opgegeven”: ingevuld door de verkoper, vraag gerust om de uitslag.'
                    : '“Opgegeven” betekent: ingevuld door de verkoper. Vraag gerust om de uitslagen.'}
                </p>
                <details className="panel testuitleg">
                  <summary>Wat betekenen deze testen?</summary>
                  <ul>
                    <li>“Negatief”, “Vrij” of “Normaal” betekent: geen tekenen van de aandoening gevonden.</li>
                    <li>“Drager” betekent dat de kat het gen heeft, maar er zelf niet ziek van wordt. Vooral relevant als je zelf ook wilt fokken.</li>
                    <li>De meeste testen zijn van de ouders, niet van de kitten zelf. Ook bij twee schone ouders kan een kitten in zeldzame gevallen toch drager zijn.</li>
                    <li>Een DNA-test is eenmalig geldig, het DNA verandert niet. Een hartecho is een momentopname en moet periodiek herhaald worden.</li>
                  </ul>
                  <p style={{ marginBottom: 0 }}>
                    Meer weten? Lees <Link href="/gezondheidstesten-kittens">gezondheidstesten bij kittens, uitgelegd</Link>.
                  </p>
                </details>
              </>
            )}
          </section>
          )}

          {(stamboomRegel || (extra?.verkoper && (extra.verkoper.intro || extra.verkoper.sinds_jaar || extra.verkoper.rassen))) && (
            <section className="panel verkoper-blok" aria-labelledby="verkoper-kop">
              <p className="vk-kop" id="verkoper-kop">{stamboomRegel ? 'De fokker' : 'Over de verkoper'}</p>
              <h2 className="vk-naam">
                {(() => {
                  const naam = nest.stamboom === true && nest.cattery ? catteryNaam(nest.cattery) : extra?.verkoper?.naam ?? '';
                  return extra?.verkoper ? <Link href={`/van/${extra.verkoper.slug}`}>{naam}</Link> : naam;
                })()}
              </h2>
              {stamboomRegel && (
                <div className="vk-chips">
                  <span className="chip verkoper">Cattery · met stamboom</span>
                  {extra?.cattery_gecontroleerd ? (
                    <span className="chip vrij">Cattery gecontroleerd</span>
                  ) : (
                    <span className="chip vk-opgegeven">Opgegeven door de verkoper</span>
                  )}
                </div>
              )}
              {extra?.verkoper?.intro && <p className="vk-intro">{extra.verkoper.intro}</p>}
              <dl className="vk-feiten">
                {organisatie && organisatie !== 'Anders' && nest.stamboom === true && (
                  <>
                    <dt>Vereniging</dt>
                    <dd>{organisatie}</dd>
                  </>
                )}
                {extra?.verkoper?.sinds_jaar && (
                  <>
                    <dt>Fokt sinds</dt>
                    <dd>{extra.verkoper.sinds_jaar}</dd>
                  </>
                )}
                {extra?.verkoper?.rassen && (
                  <>
                    <dt>Rassen</dt>
                    <dd>{extra.verkoper.rassen}</dd>
                  </>
                )}
              </dl>
              {stamboomRegel && (
                <p className="hint" style={{ margin: '10px 0 0' }}>
                  {herplaatsing
                    ? `Vraag bij je bezoek naar het stamboombewijs van ${kat ? 'deze kat' : 'dit kitten'}.`
                    : 'Vraag bij je bezoek naar de stamboompapieren van beide ouders, en wanneer je de stamboom van je kitten krijgt.'}
                </p>
              )}
            </section>
          )}

          {/* Bij herplaatsingen staat dit in "Zo regel je de overdracht" hieronder. */}
          {!herplaatsing && (
          <section className="panel letop">
            <h2>Waar let je op?</h2>
            <ul>
              <li>Kom altijd eerst kijken{vondeling || herplaatsing ? '' : ', bij de kittens én hun moeder'}.</li>
              <li>Kan dat nog niet? Vraag dan om een video-oproep met de kittens{vondeling || herplaatsing ? '' : ' én de moeder'}, zodat je zeker weet dat het klopt.</li>
              {kat ? (
                <li>Vraag of de kat gechipt, ingeënt en gecastreerd of gesteriliseerd is, en vraag naar het vaccinatieboekje en eventuele medische bijzonderheden.</li>
              ) : (
                <li>Een kitten verhuist op zijn vroegst na 13 weken. Vraag of het gechipt en ingeënt is, en vraag naar het vaccinatieboekje.</li>
              )}
              {!kat && !extra?.gecastreerd && (
                <li>
                  Vraag wat er is afgesproken over castreren of steriliseren. Een kitten kan al vanaf ongeveer vier maanden vruchtbaar zijn.{' '}
                  <Link href="/kitten-castreren-steriliseren">Lees wanneer en waarom</Link>.
                </li>
              )}
              {nest.stamboom === true && !herplaatsing && <li>Vraag naar de stamboompapieren van beide ouders, en wanneer je de stamboom van je kitten krijgt.</li>}
              {nest.stamboom === true && herplaatsing && <li>Vraag naar het stamboombewijs van {kat ? 'deze kat' : 'dit kitten'}.</li>}
              <li>Betaal nooit vooruit aan iemand die je niet hebt ontmoet.</li>
            </ul>
            <p className="hint" style={{ marginBottom: 0 }}>
              {!kat && (
                <>
                  Meer tips: <a href={metUtm(CONFIG.kopenArtikelUrl, 'waar-let-je-op', nest.slug)} target="_blank" rel="noopener">een kitten kopen, hier let je op ↗</a>.{' '}
                </>
              )}
              Lees ook de <Link href="/huisregels">huisregels van Nestje</Link>.
            </p>
          </section>
          )}

          {/* Alleen bij herplaatsingen: bij een nestje staat dit al genoeg onder "Waar let je op?". */}
          {herplaatsing && (
            <section className="panel letop overdracht" aria-labelledby="overdracht-kop">
              <h2 id="overdracht-kop">Zo regel je de overdracht</h2>
              <ul>
                <li>
                  <strong>Eerst kennismaken:</strong> kom altijd eerst kijken, en betaal nooit vooruit aan iemand die je
                  niet hebt ontmoet.
                </li>
                <li>
                  <strong>Papieren mee:</strong> je krijgt het dierenpaspoort of vaccinatieboekje mee
                  {nest.stamboom === true ? ', en het stamboombewijs' : ''}.
                </li>
                <li>
                  <strong>Chip op jouw naam:</strong> zet de chipregistratie op jouw naam bij de databank waar de chip
                  geregistreerd is. Vraag de huidige eigenaar welke dat is.
                </li>
                <li>
                  <strong>Afspraken op papier:</strong> zet de prijs, de gezondheid en wat er gebeurt als het niet lukt in een{' '}
                  <Link href="/koopovereenkomst-kitten">overeenkomst</Link>.
                </li>
                {!kat && !extra?.gecastreerd && (
                  <li>
                    <strong>Op tijd castreren of steriliseren:</strong> een kitten kan al vanaf ongeveer vier maanden vruchtbaar
                    zijn. <Link href="/kitten-castreren-steriliseren">Lees wanneer en waarom</Link>.
                  </li>
                )}
              </ul>
              <p className="hint" style={{ marginBottom: 0 }}>
                Voor daarna: <Link href="/eerste-dagen">de eerste dagen met je {dier}</Link>. Lees ook de{' '}
                <Link href="/huisregels#herplaatsen">huisregels voor herplaatsen</Link>.
              </p>
            </section>
          )}

          <section className="klaar">
            <h2>Klaar voor je {dier}?</h2>
            <p>Van kattenbak tot krabpaal: lees wat je in huis wilt hebben voordat je {dier} komt.</p>
            <a className="btn accent" href={metUtm(CONFIG.starterslijstUrl, 'starterslijst', nest.slug)} target="_blank" rel="noopener">
              Wat heb je nodig voor een {dier}? ↗
            </a>
          </section>

          {/* Andere nestjes alleen als de verkoper zelf in het openbare overzicht staat */}
          {inOverzicht && <AndereNestjes slug={nest.slug} moederRas={nest.moeder_ras} vaderRas={nest.vader_ras} />}
          <Artikelen trefwoorden={rassenNest} plek="nestje-artikelen" slug={nest.slug} />

          <p className="hint" style={{ marginTop: 24, textAlign: 'center' }}>
            <Link href={`/n/${nest.slug}/melden`}>Klopt er iets niet? Meld dit nestje</Link>
          </p>

          <Link className="gemaakt-met" href="/login">
            <span>Ook een nestpagina voor jouw kittens?</span>
            <strong>Gemaakt met Nestje</strong>
          </Link>
        </div>
      </div>

      <Voet />
    </main>
  );
}

function Testen({ testen }: { testen: TestMetBewijs[] }) {
  if (!testen.length) return null;
  return (
    <div className="testkaart">
      <p className="testkaart-kop">Gezondheidstesten</p>
      <ul className="oudertesten">
        {testen.map((t) => {
          const goed = GOEDE_UITSLAG.includes(t.uitslag);
          const uitleg = TEST_UITLEG[t.test];
          const link = veiligeLink(t.link);
          const bekeken = t.status === 'bekeken';
          const datum = t.datum
            ? new Date(`${t.datum}T12:00:00`).toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' })
            : '';
          return (
            <li key={`${t.test}-${t.datum}`}>
              <div className="test-info">
                <span className="t">
                  {t.test} <span className={`uitslag${goed ? ' goed' : ''}`}>{t.uitslag.toLowerCase()}</span>
                </span>
                {(uitleg || datum) && <span className="u">{[uitleg, datum && `getest ${datum}`].filter(Boolean).join(' · ')}</span>}
              </div>
              <div className="testlabels">
                <span className={`testlabel${bekeken ? ' bekeken' : ''}`}>{bekeken ? '✓ Bekeken door Nestje' : 'Opgegeven'}</span>
                {link && (
                  <a className="testlabel link" href={link} target="_blank" rel="noopener noreferrer nofollow">
                    Bekijk in {registerNaam(link)} ↗
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
