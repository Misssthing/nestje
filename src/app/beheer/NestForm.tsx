'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MAX_DAGEN_VOORUIT, metTimeout, nestjeMelding, rasDelen, netjesRas, isBuitenland, nummerFout, normaliseerNummer, ORGANISATIES_BEKEND, RASSEN, RASSEN_ALGEMEEN, RASSEN_STAMBOOM, toonNummer,
  vandaagISO, VERBODEN_RAS, vraagtStamboom,
  VERHUIS_MIN_WEKEN,
} from '@/lib/nest';
import RasInput from '@/components/RasInput';
import TestenLijst from './TestenLijst';
import StamboomBewijs from './StamboomBewijs';
import PostcodeVeld, { type AdresWaarde } from '@/components/PostcodeVeld';
import { veiligeLink, type TestMetBewijs } from '@/lib/testen';
import type { Nest } from '@/lib/types';
import { zelfdeCattery, type CatteryBekend } from '@/lib/cattery';
import { CONFIG } from '@/lib/config';

const MAX_VERKOPER_TEKST = 120;

type Props = {
  nest: Nest;
  supabase: SupabaseClient;
  onOpgeslagen: (n: Nest) => void;
  openStandaard: boolean;
  /** Bij het allereerste nestje van een account gaat je link pas open na controle (zie Checklist). */
  eersteNestje: boolean;
  /** Naam uit "Over jou en je profielpagina" (Je nestjes), als die is ingevuld. */
  profielNaam: string | null;
  /** Al bekende catterygegevens; worden ingevuld zodra de verkoper bij Stamboom op Ja tikt. */
  catteryBekend: CatteryBekend;
  /** Onboarding (allereerste nestje): na een geslaagde opslag via de knop wordt dit aangeroepen met het
   *  opgeslagen nestje; Beheer controleert dan alle verplichte onderdelen en gaat door naar de volgende stap. */
  onVerder?: (n: Nest) => void;
  /** Tekst op de knop, bijv. "Opslaan en verder". */
  knopTekst?: string;
};

export default function NestForm({ nest, supabase, onOpgeslagen, openStandaard, eersteNestje, profielNaam, catteryBekend, onVerder, knopTekst }: Props) {
  // Alleen bij het laden bepalen of het blok open begint. Daarna regelt de bezoeker het zelf: anders
  // klapt het dicht zodra openStandaard tijdens het invullen verandert (bijv. woonplaats of ras ingevuld).
  const [beginOpen] = useState(openStandaard);
  // Een nestje dat al op 12 weken stond (van vóór 30 dec 2026) mag zo blijven staan.
  const [minWeken] = useState(Math.min(VERHUIS_MIN_WEKEN, nest.verhuisleeftijd_weken));
  const [v, setV] = useState({
    moeder_naam: nest.moeder_naam,
    geboortedatum: nest.geboortedatum,
    verhuisleeftijd_weken: String(nest.verhuisleeftijd_weken),
    whatsapp: toonNummer(nest.whatsapp_nummer, isBuitenland(nest)),
    over_moeder: nest.over_moeder ?? '',
    vader_naam: nest.vader_naam ?? '',
    // Nog geen eigen naam voor dit nestje ingevuld? Vul 'm dan alvast met de profielnaam, zodat die
    // nooit per ongeluk anders geschreven wordt (zie Esther/Manos Amigas, nov. 2026). De verkoper kan
    // dit altijd nog overschrijven voor dit ene nestje.
    verkoper_naam: nest.verkoper_naam ?? profielNaam ?? '',
    // Eén ras-veld voor de hele worp. Mét stamboom is dit de bevestigde rasnaam (uit moeder_ras);
    // zonder stamboom is dit de eigen inschatting (uit vermoedelijk_ras, of anders moeder_ras als
    // die ooit al iets anders dan "Huiskat" bevatte).
    ras: nest.stamboom === true ? (nest.moeder_ras ?? '') : (nest.vermoedelijk_ras || nest.moeder_ras || ''),
    ouders_test_info: nest.ouders_test_info ?? '',
    moeder_gewicht: nest.moeder_gewicht != null ? String(nest.moeder_gewicht).replace('.', ',') : '',
    vader_gewicht: nest.vader_gewicht != null ? String(nest.vader_gewicht).replace('.', ',') : '',
    over_vader: nest.over_vader ?? '',
    stamboom_organisatie: nest.stamboom_organisatie ?? '',
    cattery: nest.cattery ?? '',
    bijzonderheden: nest.bijzonderheden ?? '',
    verkoper_tekst: nest.verkoper_tekst ?? '',
  });
  const [adres, setAdres] = useState<AdresWaarde>({
    postcode: nest.postcode ?? '',
    huisnummer: nest.huisnummer ?? '',
    woonplaats: nest.woonplaats ?? '',
    provincie: nest.provincie ?? '',
    lat: nest.lat ?? null,
    lng: nest.lng ?? null,
  });
  const [stamboom, setStamboom] = useState<boolean | null>(nest.stamboom);
  // Organisatie-select toont een bekende naam of "Anders"; bij "Anders" vult de verkoper de naam
  // zelf in (die naam zelf is wat uiteindelijk wordt opgeslagen in v.stamboom_organisatie).
  const [organisatieKeuze, setOrganisatieKeuze] = useState<string>(() => {
    const huidig = nest.stamboom_organisatie ?? '';
    if (!huidig) return '';
    return ORGANISATIES_BEKEND.includes(huidig) ? huidig : 'Anders';
  });
  const [stamboomBewijs, setStamboomBewijs] = useState<string>(nest.stamboom_bewijs ?? '');
  const [stamboomBewijsReden] = useState<string>(nest.stamboom_bewijs_reden ?? '');
  const [getest] = useState<boolean | null>(nest.ouders_getest);
  const [geschat, setGeschat] = useState<boolean>(nest.geboortedatum_geschat ?? false);
  const [soort, setSoort] = useState<'eigen' | 'vondeling'>(nest.soort === 'vondeling' ? 'vondeling' : 'eigen');
  const [mTesten, setMTesten] = useState<TestMetBewijs[]>(nest.moeder_testen ?? []);
  const [vTesten, setVTesten] = useState<TestMetBewijs[]>(nest.vader_testen ?? []);
  const [moederGeenTesten, setMoederGeenTesten] = useState(Boolean(nest.moeder_geen_testen));
  const [vaderGeenTesten, setVaderGeenTesten] = useState(Boolean(nest.vader_geen_testen));
  const [aandacht, setAandacht] = useState<string[]>([]);
  const [fout, setFout] = useState('');
  const [status, setStatus] = useState<'opgeslagen' | 'wijzigingen' | 'bezig' | 'fout'>('opgeslagen');
  const zet = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setV((s) => ({ ...s, [k]: e.target.value }));

  // Altijd de nieuwste invoer bij de hand, ook in timers en bij het verlaten van de pagina.
  const laatste = useRef({ v, adres, stamboom, stamboomBewijs, stamboomBewijsReden, getest, geschat, soort, mTesten, vTesten, moederGeenTesten, vaderGeenTesten });
  laatste.current = { v, adres, stamboom, stamboomBewijs, stamboomBewijsReden, getest, geschat, soort, mTesten, vTesten, moederGeenTesten, vaderGeenTesten };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openstaand = useRef(false);
  const bezig = useRef(false);
  const eersteKeer = useRef(true);
  // Via refs, zodat een opgeslagen nestje niet opnieuw een opslag in gang zet.
  const nestRef = useRef(nest);
  nestRef.current = nest;
  const onOpgeslagenRef = useRef(onOpgeslagen);
  onOpgeslagenRef.current = onOpgeslagen;

  const opslaan = useCallback(async (streng = false) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!openstaand.current) return;
    if (bezig.current) return; // na de lopende opslag volgt vanzelf een nieuwe ronde

    const { v, adres, stamboomBewijs, stamboomBewijsReden, getest, geschat, soort, mTesten, vTesten, moederGeenTesten, vaderGeenTesten } = laatste.current;
    // Vondelingen hebben geen bekende afstamming, dus ook geen stamboom.
    const stamboom = soort === 'vondeling' ? null : laatste.current.stamboom;
    const stop = (melding: string) => {
      setFout(melding);
      setStatus('fout');
    };
    if (!v.moeder_naam.trim())
      return stop(soort === 'vondeling' ? 'Vul een naam voor het nestje in.' : 'Vul de naam van de moeder in.');
    if (!v.geboortedatum) return stop('Vul de geboortedatum van de kittens in.');
    const uiterlijk = new Date(Date.now() + MAX_DAGEN_VOORUIT * 864e5).toISOString().slice(0, 10);
    if (v.geboortedatum > uiterlijk) return stop(`De uitgerekende datum mag maximaal ${MAX_DAGEN_VOORUIT} dagen vooruit liggen.`);
    const nummerMelding = nummerFout(v.whatsapp, isBuitenland(adres));
    if (nummerMelding) return stop(nummerMelding);
    const nummer = normaliseerNummer(v.whatsapp);
    const weken = Number(v.verhuisleeftijd_weken);
    if (!Number.isInteger(weken) || weken < minWeken || weken > 26) return stop(`Kittens verhuizen volgens de huisregels op zijn vroegst na ${VERHUIS_MIN_WEKEN} weken. Kies tussen ${VERHUIS_MIN_WEKEN} en 26 weken. Onder het veld lees je waarom.`);
    const kg = (t: string) => (t.trim() ? Number(t.replace(',', '.')) : null);
    const mg = kg(v.moeder_gewicht);
    const vg = kg(v.vader_gewicht);
    if ([mg, vg].some((g) => g != null && (Number.isNaN(g) || g < 0.5 || g > 20)))
      return stop('Vul het gewicht in kilo’s in, bijvoorbeeld 5,2.');

    if (VERBODEN_RAS.test(v.ras))
      return stop('Met dit ras mag in Nederland niet worden gefokt. Naaktkatten en katten met vouworen kunnen daarom niet op Nestje.');
    const rasDelenV = rasDelen(v.ras);
    // Tussentijds (autosave) mag het ras nog leeg zijn: dan slaan we de rest gewoon op en laten we de
    // ras-kolommen ongemoeid. Pas bij de knop Opslaan (streng) is het ras verplicht.
    const rasLeeg = !rasDelenV.length;
    if (rasLeeg && streng) return stop('Vul het ras van de kittens in (bijv. “Huiskat” als je het niet weet).');
    if (rasDelenV.length > 2)
      return stop('Kies bij “Ras van de kitten(s)” maximaal twee rassen, bijvoorbeeld “Maine Coon/Ragdoll”.');
    // Mét stamboom mag je best twee échte rassen combineren (zoals Brits korthaar/Brits langhaar —
    // zelfde ras, andere vachtlengte), maar niet een erkend ras combineren met een categorie die juist
    // zonder stamboom bedoeld is (Huiskat/Kruising/Europese korthaar): dat is geen bevestigbare afstamming.
    if (stamboom === true && rasDelenV.length > 1) {
      const nietStamboomCategorie = rasDelenV.find((r) => RASSEN_ALGEMEEN.some((x) => x.toLowerCase() === r.toLowerCase()));
      if (nietStamboomCategorie)
        return stop(
          `“${nietStamboomCategorie}” is geen rasnaam maar een categorie zonder stamboom. Combineer dit niet met een ras — twijfel je over het ras? Zet Stamboom dan op Nee.`,
        );
    }
    const onbekend = rasDelenV.find((r) => !RASSEN.some((x) => x.toLowerCase() === r.toLowerCase()));
    if (onbekend)
      return stop(
        `“${onbekend}” staat niet in onze lijst met rassen. Kies een ras uit de lijst. Een vachtkleur (zoals black tabby) vul je bij de kittens in, bij Vacht.`,
      );
    // Geen blokkade meer op een "echte" rasnaam zonder stamboom: dat is precies waarvoor dit veld
    // zonder stamboom bedoeld is (de vroegere "Kittens lijken op"). Het ras verschijnt dan gewoon
    // met het label "Zonder stamboom" — pas mét stamboom telt het als bevestigd ras.
    // Registerlink, uitslag en de controle door Nestje blijven bewaard (de database bewaakt wie wat mag zetten)
    const schoon = (t: TestMetBewijs[]) =>
      t.filter((x) => x.test.trim()).map((x) => {
        const { link, ...rest } = x;
        const goed = veiligeLink(link);
        return { ...rest, test: x.test.trim(), ...(goed ? { link: goed } : {}) };
      });
    const mT = schoon(mTesten);
    const vT = schoon(vTesten);

    const patch = {
      moeder_naam: v.moeder_naam.trim(),
      postcode: adres.postcode.trim() || null,
      huisnummer: adres.huisnummer.trim() || null,
      woonplaats: adres.woonplaats.trim() || null,
      provincie: adres.provincie.trim() || null,
      lat: adres.lat,
      lng: adres.lng,
      geboortedatum: v.geboortedatum,
      // Geboortedatum aangepast naar vandaag of eerder: dat geldt als bevestiging dat de kittens er zijn
      // (dan krijgen kopers op de wachtlijst de mail "De kittens zijn geboren", zie geborenMails).
      ...(v.geboortedatum !== nestRef.current.geboortedatum && v.geboortedatum <= vandaagISO() && !nestRef.current.geboorte_bevestigd_op
        ? { geboorte_bevestigd_op: new Date().toISOString() }
        : {}),
      verhuisleeftijd_weken: weken,
      whatsapp_nummer: nummer,
      verkoper_naam: v.verkoper_naam.trim() || null,
      verkoper_tekst: v.verkoper_tekst.trim().slice(0, MAX_VERKOPER_TEKST) || null,
      // Bij een vondeling is er geen individuele moeder om over te vertellen of te wegen — dat
      // staat al bij "Over dit nestje" hierboven — dus die twee velden worden niet getoond en ook
      // niet opgeslagen, ook niet als ze nog een waarde hadden van vóór het omzetten naar vondeling.
      over_moeder: soort === 'vondeling' ? null : v.over_moeder.trim() || null,
      // Bij een vondeling is de vader net zo onbekend als de moeder, dus ook dit hele blok wordt
      // niet getoond en niet opgeslagen.
      vader_naam: soort === 'vondeling' ? null : v.vader_naam.trim() || null,
      // Eén ras-veld in het formulier, maar twee kolommen in de database (ongewijzigd, zie
      // nestje_ras_openbaar/rasVan): mét stamboom staat het bevestigde ras bij moeder én vader
      // (meestal toch hetzelfde dier qua ras); zonder stamboom is het de eigen inschatting.
      ...(rasLeeg
        ? {}
        : {
            moeder_ras: stamboom === true ? netjesRas(v.ras) : 'Huiskat',
            vader_ras: stamboom === true ? netjesRas(v.ras) : null,
            vermoedelijk_ras: stamboom === true ? null : netjesRas(v.ras),
          }),
      stamboom,
      moeder_gewicht: soort === 'vondeling' ? null : mg,
      vader_gewicht: soort === 'vondeling' ? null : vg,
      ouders_getest: mT.length + vT.length > 0 ? true : getest,
      ouders_test_info: getest ? v.ouders_test_info.trim() || null : null,
      over_vader: soort === 'vondeling' ? null : v.over_vader.trim() || null,
      geboortedatum_geschat: geschat,
      soort,
      stamboom_organisatie: stamboom ? v.stamboom_organisatie || null : null,
      cattery: stamboom ? v.cattery.trim() || null : null,
      stamboom_bewijs: stamboom ? stamboomBewijs || null : null,
      stamboom_bewijs_reden: stamboom ? (stamboomBewijs ? null : stamboomBewijsReden || null) : null,
      moeder_testen: mT,
      vader_testen: vT,
      moeder_geen_testen: mT.length === 0 ? moederGeenTesten : false,
      vader_geen_testen: vT.length === 0 ? vaderGeenTesten : false,
      bijzonderheden: v.bijzonderheden.trim() || null,
    };

    openstaand.current = false;
    bezig.current = true;
    setStatus('bezig');
    let error: { message?: string } | null = null;
    try {
      ({ error } = await metTimeout(supabase.from('nests').update(patch).eq('id', nestRef.current.id)));
    } catch (e) {
      error = e instanceof Error ? e : new Error('Opslaan lukte niet.');
    }
    bezig.current = false;
    if (error) {
      openstaand.current = true;
      return stop(nestjeMelding(error, 'Opslaan lukte niet. Controleer je internetverbinding en probeer het opnieuw.'));
    }
    setFout('');
    const punten: string[] = [];
    if (stamboom === true) {
      const mist = [
        !patch.stamboom_organisatie && 'rasvereniging',
        !patch.cattery && 'catterynaam',
        !patch.vader_naam && 'naam van de vader',
      ].filter(Boolean);
      if (mist.length)
        punten.push(`Vul ook ${mist.join(', ')} in. Dat is verplicht bij een stamboom: pas als het compleet is, bekijkt Nestje je nestje voor het overzicht en tonen we de rasnaam en het label “met stamboom”.`);
    }
    if (nestRef.current.in_overzicht && soort !== 'vondeling' && !nestRef.current.moeder_foto)
      punten.push('Je nestje verschijnt pas in het overzicht als er een foto van de moeder op staat.');
    setAandacht(punten);
    const opgeslagen: Nest = { ...nestRef.current, ...patch };
    onOpgeslagenRef.current(opgeslagen);
    if (openstaand.current) {
      // Tijdens het opslaan is er alweer iets gewijzigd
      setStatus('wijzigingen');
      timer.current = setTimeout(opslaan, 400);
    } else {
      setStatus('opgeslagen');
    }
    return opgeslagen;
  }, [supabase]);

  // Elke wijziging wordt kort na het typen vanzelf opgeslagen.
  useEffect(() => {
    if (eersteKeer.current) {
      eersteKeer.current = false;
      return;
    }
    openstaand.current = true;
    setStatus('wijzigingen');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(opslaan, 900);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, adres, stamboom, stamboomBewijs, getest, geschat, soort, mTesten, vTesten, moederGeenTesten, vaderGeenTesten]);

  // Wie de pagina verlaat of de app wegklikt, verliest niets.
  useEffect(() => {
    const bijVerlaten = () => {
      if (openstaand.current) void opslaan();
    };
    const bijVerbergen = () => {
      if (document.visibilityState === 'hidden') bijVerlaten();
    };
    window.addEventListener('pagehide', bijVerlaten);
    document.addEventListener('visibilitychange', bijVerbergen);
    return () => {
      window.removeEventListener('pagehide', bijVerlaten);
      document.removeEventListener('visibilitychange', bijVerbergen);
      bijVerlaten();
    };
  }, [opslaan]);

  /** “bkh” wordt na het typen “Brits korthaar”, zodat de verkoper ziet wat er wordt opgeslagen. */
  function netjesRasVeld() {
    setV((s) => {
      const netjes = netjesRas(s.ras) ?? '';
      return netjes === s.ras ? s : { ...s, ras: netjes };
    });
  }

  function netjesNummer() {
    const buitenland = isBuitenland(adres);
    const nummer = nummerFout(v.whatsapp, buitenland) ? null : normaliseerNummer(v.whatsapp);
    if (nummer) setV((s) => ({ ...s, whatsapp: toonNummer(nummer, buitenland) }));
  }

  /** Stamboom op Ja: vul vereniging en catterynaam in als we die al kennen. Wat er al staat, blijft staan. */
  function kiesStamboom(keuze: boolean | null) {
    setStamboom(keuze);
    if (keuze !== true) return;
    const { cattery, stamboom_organisatie: organisatie } = catteryBekend;
    if (!organisatieKeuze && organisatie) setOrganisatieKeuze(ORGANISATIES_BEKEND.includes(organisatie) ? organisatie : 'Anders');
    setV((s) => ({
      ...s,
      stamboom_organisatie: s.stamboom_organisatie || (organisatieKeuze ? '' : organisatie),
      cattery: s.cattery.trim() ? s.cattery : cattery,
    }));
  }

  // Is deze cattery al door Nestje gecontroleerd? Dan is een nieuw bewijs niet nodig.
  const alGecontroleerd = zelfdeCattery(v.cattery, catteryBekend.gecontroleerd);
  const andereNaam = Boolean(catteryBekend.gecontroleerd && v.cattery.trim() && !alGecontroleerd);
  const overgenomen =
    Boolean(catteryBekend.cattery && catteryBekend.stamboom_organisatie) &&
    zelfdeCattery(v.cattery, catteryBekend.cattery) &&
    v.stamboom_organisatie === catteryBekend.stamboom_organisatie;

  const labelCompleet = Boolean(v.stamboom_organisatie && v.cattery.trim() && v.vader_naam.trim());

  // Eerste stamboomras in het rasveld (bijv. "German rex"), voor de melding bij Stamboom.
  const stamboomRas = rasDelen(v.ras)
    .map((r) => RASSEN_STAMBOOM.find((x) => x.toLowerCase() === r.toLowerCase()))
    .find(Boolean);

  return (
    <details className="panel gegevens" open={beginOpen}>
      <summary className="aanpassen">
        <span aria-hidden="true">✎</span> Gegevens van je nestje
        <small>De moeder, geboorte, contact en prijs, de vader en de stamboom</small>
      </summary>
      <p className="hint" style={{ marginTop: 0, marginBottom: 12 }}>Vul de gegevens in en klik onderaan op Opslaan.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          // Alles wordt tussentijds al vanzelf opgeslagen, dus "openstaand" is vaak al false en zou de knop
          // niets laten doen. Daarom: wacht een lopende opslag af en sla dan altijd (opnieuw) op, zodat de
          // controles hierboven draaien en de knop zichtbaar iets doet.
          for (let i = 0; bezig.current && i < 40; i++) await new Promise((r) => setTimeout(r, 150));
          openstaand.current = true;
          const opgeslagen = await opslaan(true);
          if (opgeslagen && onVerder) onVerder(opgeslagen);
        }}
        onBlur={() => void opslaan()}
      >
        <fieldset className="formblok">
          <legend>Soort nestje</legend>
          <div className="seg" role="group" aria-label="Soort nestje">
            <button type="button" aria-pressed={soort === 'eigen'} onClick={() => setSoort('eigen')}>Eigen poes</button>
            <button type="button" aria-pressed={soort === 'vondeling'} onClick={() => setSoort('vondeling')}>Vondelingen</button>
          </div>
          {soort === 'vondeling' && (
            <p className="hint">Een foto van de moeder is dan niet nodig, en je pagina krijgt het label “Vondelingen”.</p>
          )}
        </fieldset>

        <fieldset className="formblok">
          <legend>Ras</legend>
          <label className="veld">
            <span>Ras van de kitten(s) <span className="verplicht" aria-hidden="true">*</span></span>
            <RasInput
              rassen={RASSEN}
              value={v.ras}
              onChange={zet('ras')}
              onBlur={netjesRasVeld}
              maxLength={60}
              placeholder="Bijv. Maine Coon, of Huiskat"
              required
            />
          </label>
          <p className="hint" style={{ marginTop: -4, marginBottom: 0 }}>
            Gewoon intypen wat je zelf denkt dat het is — dit geldt voor de kittens als geheel. Lijken ze op twee
            rassen? Vul dan beide in met een “/” ertussen, bijvoorbeeld “Maine Coon/Ragdoll”. Weet je het niet, of is
            het gewoon een huis-, tuin- en keukenkatje? Vul dan “Huiskat” in.
            {soort === 'eigen' && ' Hieronder geef je aan of je dit met een stamboom kunt bevestigen.'}
          </p>
        </fieldset>

        {soort === 'eigen' && (
          <fieldset className="formblok">
            <legend>Stamboom</legend>
            <JaNee label="Hebben de kittens een stamboom?" waarde={stamboom} onChange={kiesStamboom} />
            {/* Een ras met stamboom gekozen maar deze vraag nog niet beantwoord: dan wordt het opgeslagen als
                Huiskat (zie patch hierboven). Dat verraste verkopers (20 dec 2026), dus vooraf melden.
                Bij Nee bewust geen melding: dat schrikt verkopers zonder stamboom af (23 dec 2026). */}
            {stamboomRas && stamboom == null && (
              <p className="hint" style={{ color: 'var(--opt)', fontWeight: 600 }}>
                {`${stamboomRas} telt pas als ras als je hier Ja kiest. Zolang je niets kiest, staat je nestje als Huiskat op Nestje.`}
              </p>
            )}
            {stamboom === true && (
              <p className="hint">
                {overgenomen
                  ? 'Je rasvereniging en catterynaam zijn al voor je ingevuld. Vul hieronder nog wel de naam van de vader in (verplicht). Dan tonen we'
                  : 'Vul dan hieronder ook de rasvereniging, catterynaam en naam van de vader in (verplicht). Dan tonen we'}{' '}
                “{v.ras.trim() || 'Maine Coon'}” als bevestigd ras en kan Nestje je nestje bekijken voor het overzicht.
              </p>
            )}
          </fieldset>
        )}

        <fieldset className="formblok">
          <legend>Over dit nestje <small className="opt">optioneel</small></legend>
          <label className="veld">
            <span>Vertel iets over dit nestje, of iets wat kopers moeten weten maar niet in de andere velden past</span>
            <textarea
              value={v.bijzonderheden}
              onChange={zet('bijzonderheden')}
              rows={5}
              placeholder="Bijv. “Wat een vrolijk, nieuwsgierig stel! Ze klimmen overal op en spinnen zodra je ze oppakt.” of “Kittens verhuizen gecastreerd, daarom een week later dan de teller aangeeft.”"
            />
          </label>
          <p className="hint" style={{ marginBottom: 0 }}>
            Komt opvallend bovenaan je nestjespagina te staan, direct onder de titel en de aftelling. Ruimte voor
            een enthousiast woordje over de kittens, of voor iets wat kopers echt moeten weten. Laat leeg als je
            niets wilt toevoegen.
          </p>
        </fieldset>

        <fieldset className="formblok">
          <legend>{soort === 'vondeling' ? 'De vondelingen' : 'De moeder'}</legend>
          <div className="row stapel">
            <label className="veld">
              <span>Naam <span className="verplicht" aria-hidden="true">*</span></span>
              <input value={v.moeder_naam} onChange={zet('moeder_naam')} maxLength={60} required />
              {soort === 'vondeling' && (
                <p className="hint">
                  Er is geen moeder bekend — geef het nestje een eigen, onderscheidende naam, bijv. de straat of plek
                  waar ze gevonden zijn (“Vondelingen Kerkstraat”). Zo lopen nestjes niet door elkaar bij meerdere
                  vondelingen.
                </p>
              )}
            </label>
          </div>
          {soort !== 'vondeling' && (
            <>
              <label className="veld">
                <span>Gewicht in kg <small className="opt">optioneel</small></span>
                <input inputMode="decimal" value={v.moeder_gewicht} onChange={zet('moeder_gewicht')} placeholder="Bijv. 5,2" />
              </label>
              <label className="veld">
                <span>Over de moeder <small className="opt">optioneel</small></span>
                <textarea value={v.over_moeder} onChange={zet('over_moeder')} maxLength={2000} placeholder="Karakter, gezondheid, hoe de kittens opgroeien…" />
              </label>
            </>
          )}
        </fieldset>

        {soort !== 'vondeling' && (
          <fieldset className="formblok">
            <legend>De vader {!vraagtStamboom(v.ras) && stamboom !== true && <small className="opt">optioneel</small>}</legend>
            <div className="row stapel">
              <label className="veld">
                <span>Naam{stamboom === true && <> <span className="verplicht" aria-hidden="true">*</span></>}</span>
                <input id="veld-vader" value={v.vader_naam} onChange={zet('vader_naam')} maxLength={60} />
              </label>
            </div>
            <label className="veld">
              <span>Gewicht in kg</span>
              <input inputMode="decimal" value={v.vader_gewicht} onChange={zet('vader_gewicht')} placeholder="Bijv. 7,5" />
            </label>
            <label className="veld">
              <span>Over de vader</span>
              <textarea value={v.over_vader} onChange={zet('over_vader')} maxLength={1000} placeholder="Karakter, uiterlijk, hoe groot hij is…" />
              <p className="hint">
                {stamboom === true
                  ? 'Alleen de naam is verplicht, omdat je kittens een stamboom hebben. De rest mag je leeg laten.'
                  : 'Is de vader onbekend? Laat dit blok leeg, dan staat er niets over hem op je pagina.'}
              </p>
            </label>
          </fieldset>
        )}

        <fieldset className="formblok">
          <legend>Geboorte en verhuizen</legend>
          <div className="row stapel">
            <label className="veld">
              <span>Kittens geboren op, of uitgerekende datum <span className="verplicht" aria-hidden="true">*</span></span>
              <input type="date" value={v.geboortedatum} onChange={zet('geboortedatum')} required />
            </label>
            <label className="veld">
              <span>Mag verhuizen na (weken)</span>
              <input type="number" inputMode="numeric" min={minWeken} max={26} value={v.verhuisleeftijd_weken} onChange={zet('verhuisleeftijd_weken')} />
            </label>
          </div>
          <label className="vink" style={{ marginTop: -4, marginBottom: 10 }}>
            <input type="checkbox" checked={geschat} onChange={(e) => setGeschat(e.target.checked)} />
            <span>De geboortedatum is een schatting</span>
          </label>
          <details className="waarom">
            <summary>Waarom minstens 13 weken?</summary>
            <p>
              De eerste maanden zijn voor een kitten heel belangrijk. Bij zijn moeder en nestgenootjes leert hij spelen zonder
              te bijten, hoe hij met andere katten omgaat en hoe hij zichzelf verzorgt. Ook krijgen ze rond 9 en 12 weken hun eerste
              twee entingen. Met 13 weken is het kitten dus beter beschermd als het naar een nieuw huis gaat.
            </p>
            <p>
              Daarom hanteren ook verenigingen als WCF minimaal 12 weken, en FIFe zelfs 14. De wet staat 7 weken toe, maar op
              Nestje kiezen we voor wat het beste is voor het kitten.
            </p>
          </details>
        </fieldset>

        <fieldset className="formblok">
          <legend>Contact en adres</legend>
          <label className="veld">
            <span>WhatsApp-nummer</span>
            <input type="tel" inputMode="tel" autoComplete="tel" placeholder="06 12345678" value={v.whatsapp} onChange={zet('whatsapp')} onBlur={netjesNummer} />
          </label>
          <p className="hint" style={{ marginTop: -4 }}>
            De prijs per kitten vul je hieronder bij elk kitten apart in.
          </p>
          <PostcodeVeld waarde={adres} onChange={setAdres} />
          <label className="veld">
            <span>Jouw naam <small className="opt">optioneel</small></span>
            <input value={v.verkoper_naam} onChange={zet('verkoper_naam')} maxLength={40} placeholder="Bijv. Lisette" />
            <p className="hint">
              Dan zien kopers op deze nestjespagina bijvoorbeeld “Lisette” in plaats van alleen “Particulier”. In het overzicht met
              alle nestjes blijft gewoon “Cattery” of “Particulier” staan.
            </p>
          </label>
          {v.verkoper_naam.trim() && (
            <label className="veld">
              <span>Kort welkomstzinnetje <small className="opt">optioneel</small></span>
              <textarea
                value={v.verkoper_tekst}
                maxLength={MAX_VERKOPER_TEKST}
                placeholder="Bijv. Al jaren gek op Maine Coons. Kom gerust een kijkje nemen!"
                onChange={zet('verkoper_tekst')}
              />
              <p className="hint teller">{v.verkoper_tekst.length}/{MAX_VERKOPER_TEKST}</p>
              <p className="hint">
                Een foto van jezelf zet je bij “Over jou en je profielpagina” op “Je nestjes” — die verschijnt dan automatisch
                bij al je nestjes.
              </p>
            </label>
          )}
          <p className="hint" style={{ marginTop: -4, marginBottom: 0 }}>
            Je nummer staat nergens als tekst op de pagina. Kopers tikken op “Vraag naar …” en komen dan in WhatsApp bij jou uit.
            Laat je dit leeg, dan kunnen geïnteresseerden zich alleen aanmelden via de aanmeldlijst.
          </p>
        </fieldset>

        {soort === 'eigen' && (
          <fieldset className="formblok">
            <legend>Stamboomgegevens en testen</legend>
            {stamboom === true && (
              <div className="stamboomblok">
                <div className="labelcheck" role="status">
                  <strong>
                    {labelCompleet ? '✓ Je nestje krijgt het label “Cattery · met stamboom”' : 'Bij een stamboom zijn deze drie verplicht:'}
                  </strong>
                  <ul>
                    <li className={v.stamboom_organisatie ? 'ok' : ''}>Rasvereniging</li>
                    <li className={v.cattery.trim() ? 'ok' : ''}>Catterynaam</li>
                    <li className={v.vader_naam.trim() ? 'ok' : ''}>Naam van de vader (bij “De vader”)</li>
                  </ul>
                  {!labelCompleet && (
                    <p>Zonder deze drie komt je nestje niet in het overzicht en kan Nestje het nog niet bekijken. Je eigen link werkt wel, maar zonder stamboomlabel.</p>
                  )}
                  {!alGecontroleerd && (
                    <p className="labelcheck-extra">
                      Het label “Cattery gecontroleerd” (plus een plek bovenaan bij Catteries) krijg je door een bewijs
                      van inschrijving te uploaden dat wij goedkeuren. Dat mag je altijd uit jezelf doen, hieronder — je
                      hoeft niet te wachten tot wij erom vragen. Zonder dit label is er niets mis met je nestje; het
                      betekent alleen dat we nog geen bewijs van je hebben gezien.
                    </p>
                  )}
                </div>
                <div className="row stapel">
                  <label className="veld">
                    <span>Rasvereniging <span className="verplicht" aria-hidden="true">*</span></span>
                    <select
                      id="veld-rasvereniging"
                      value={organisatieKeuze}
                      onChange={(e) => {
                        const keuze = e.target.value;
                        setOrganisatieKeuze(keuze);
                        // Bij een bekende organisatie is de keuze meteen de opgeslagen waarde; bij
                        // "Anders" (of nog niets gekozen) wacht het op de naam uit het tekstveld.
                        setV((s) => ({ ...s, stamboom_organisatie: keuze === 'Anders' || keuze === '' ? '' : keuze }));
                      }}
                    >
                      <option value="">Kies…</option>
                      {ORGANISATIES_BEKEND.map((o) => <option key={o} value={o}>{o}</option>)}
                      <option value="Anders">Anders</option>
                    </select>
                    {organisatieKeuze === 'Anders' && (
                      <input
                        value={v.stamboom_organisatie}
                        onChange={zet('stamboom_organisatie')}
                        placeholder="Naam van de vereniging"
                        maxLength={80}
                        style={{ marginTop: 6 }}
                      />
                    )}
                  </label>
                  <label className="veld">
                    <span>Catterynaam <span className="verplicht" aria-hidden="true">*</span></span>
                    <input id="veld-cattery" value={v.cattery} onChange={zet('cattery')} maxLength={80} />
                    {andereNaam && (
                      <p className="hint">
                        Nestje heeft “{catteryBekend.gecontroleerd}” gecontroleerd. Schrijf je de naam anders, dan krijgt dit
                        nestje het label “Cattery gecontroleerd” niet.
                      </p>
                    )}
                  </label>
                </div>
                {alGecontroleerd && !stamboomBewijs ? (
                  <p className="teststand bekeken">✓ Je cattery is al gecontroleerd door Nestje. Een nieuw bewijs is niet nodig.</p>
                ) : (
                  <StamboomBewijs
                    nestId={nest.id}
                    pad={stamboomBewijs}
                    reden={stamboomBewijsReden}
                    onChange={setStamboomBewijs}
                    supabase={supabase}
                  />
                )}
              </div>
            )}
            <TestenLijst
              titel={`Testen moeder${vraagtStamboom(v.ras) ? '' : ' (optioneel)'}`}
              ras={v.ras}
              testen={mTesten}
              onChange={setMTesten}
              verplicht={vraagtStamboom(v.ras)}
              geenTesten={moederGeenTesten}
              onGeenTestenChange={setMoederGeenTesten}
              supabase={supabase}
              nestId={nest.id}
              ouder="moeder"
            />
            {(v.vader_naam.trim() || stamboom === true) && (
              <TestenLijst
                titel={`Testen vader${vraagtStamboom(v.ras) ? '' : ' (optioneel)'}`}
                ras={v.ras}
                testen={vTesten}
                onChange={setVTesten}
                verplicht={vraagtStamboom(v.ras)}
                geenTesten={vaderGeenTesten}
                onGeenTestenChange={setVaderGeenTesten}
                supabase={supabase}
                nestId={nest.id}
                ouder="vader"
              />
            )}
            {mTesten.length + vTesten.length === 0 && getest && v.ouders_test_info && (
              <p className="hint">Eerder ingevuld: getest op {v.ouders_test_info}. Zet de testen hierboven per ouder met de uitslag. Voeg je ook een foto of pdf van de uitslag toe, dan krijg je het groene vinkje “Bekeken door Nestje”.</p>
            )}
          </fieldset>
        )}

        <button type="submit" className="btn primary" disabled={status === 'bezig'} style={{ marginTop: 14 }}>
          {status === 'bezig' ? 'Bezig…' : knopTekst ?? 'Opslaan'}
        </button>
        <p className={`opslagstatus${status === 'fout' ? ' fout' : ''}`} role="status" aria-live="polite">
          {status === 'fout'
            ? fout
            : status === 'bezig'
              ? 'Opslaan…'
              : status === 'wijzigingen'
                ? 'Wijzigingen worden opgeslagen…'
                : '✓ Alles is opgeslagen'}
        </p>
        {aandacht.length > 0 && status !== 'fout' && (
          <ul className="aandacht">
            {aandacht.map((a) => <li key={a}>{a}</li>)}
          </ul>
        )}
      </form>
    </details>
  );
}

function JaNee({ label, waarde, onChange }: { label: string; waarde: boolean | null; onChange: (w: boolean | null) => void }) {
  const opties: [boolean | null, string][] = [[true, 'Ja'], [false, 'Nee'], [null, 'Nog niet gekozen']];
  return (
    <div className="veld">
      <span>{label}</span>
      <div className="seg" role="group" aria-label={label}>
        {opties.map(([w, t]) => (
          <button type="button" key={t} aria-pressed={waarde === w} onClick={() => onChange(w)}>
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}
