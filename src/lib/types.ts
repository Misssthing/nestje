import type { TestMetBewijs } from '@/lib/testen';
export type Status = 'vrij' | 'optie' | 'gereserveerd' | 'verhuisd';
export type Geslacht = 'kater' | 'poes';

export interface Nest {
  id: string;
  slug: string;
  moeder_naam: string;
  woonplaats: string | null;
  /** Postcode en huisnummer, alleen voor Nestje zelf (adres opzoeken en straks zoeken op afstand). Nooit openbaar. */
  postcode?: string | null;
  huisnummer?: string | null;
  lat?: number | null;
  lng?: number | null;
  geboortedatum: string; // yyyy-mm-dd
  verhuisleeftijd_weken: number;
  prijs: number | null;
  whatsapp_nummer: string | null;
  over_moeder: string | null;
  vader_naam: string | null;
  over_vader: string | null;
  moeder_ras: string | null;
  vader_ras: string | null;
  /** Optioneel: lijkt op een raskitten maar zonder stamboom. Getoond als “[Ras]-type”. Alleen zonder stamboom. */
  vermoedelijk_ras: string | null;
  stamboom: boolean | null;
  ouders_getest: boolean | null;
  ouders_test_info: string | null;
  moeder_gewicht: number | null;
  vader_gewicht: number | null;
  moeder_foto: string | null;
  vader_foto: string | null;
  /** Vingerafdruk (hash) van de moederfoto, om te zien of dezelfde foto ook bij een ander nestje
   *  staat (controlepagina, uitbreiding 41). Nooit getoond, alleen voor Nestje zelf. */
  moeder_foto_hash?: string | null;
  /** Wanneer de verkoper dit nestje zelf verwijderde (uitbreiding 44). Direct overal offline, maar
   *  pas na 7 dagen echt gewist (foto's incluis) door de dagelijkse cron — tot die tijd kan de
   *  beheerder het nog handmatig terugzetten door dit weer op null te zetten. */
  verwijderd_op?: string | null;
  afgerond: boolean;
  gezondheid_bij_verhuizing: boolean;
  in_overzicht: boolean;
  /** Wanneer het nestje is aangemaakt (voor de marge na de uitgerekende datum, zie geboorteMarge) */
  aangemaakt_op?: string;
  /** Wanneer de verkoper liet weten dat de kittens er zijn (knop in beheer, of geboortedatum aangepast naar
   *  vandaag of eerder). Pas dan krijgen kopers op de wachtlijst de mail "De kittens zijn geboren". */
  geboorte_bevestigd_op?: string | null;
  /** Door Nestje gezet bij de controle: kittenfoto respectievelijk prijs niet eisen (zie nestje_kittens_compleet). */
  kittenfoto_negeren?: boolean;
  prijs_negeren?: boolean;
  provincie: string | null;
  geboortedatum_geschat: boolean;
  soort: 'eigen' | 'vondeling' | 'herplaatsing';
  stamboom_organisatie: string | null;
  cattery: string | null;
  /** Herplaatsing (uitbreiding 40): prijs mag "in overleg" zijn, en ruimte voor het verhaal waarom
   *  dit kitten een nieuw thuis zoekt. Alleen van toepassing als soort = 'herplaatsing'. */
  prijs_overleg: boolean;
  herplaatsing_verhaal: string | null;
  /** Herplaatsing: reden als keuze (sleutel uit HERPLAATSING_REDENEN), naast het verhaal. */
  herplaatsing_reden?: string | null;
  /** Herplaatsing met "prijs in overleg": wat de verkoper ongeveer vraagt. Alleen voor de eigenaar en Nestje. */
  richtprijs?: number | null;
  /** Voornaam van de verkoper, alleen getoond op de eigen nestjespagina (nooit op de overzichtskaart) */
  verkoper_naam: string | null;
  /** Kort welkomstzinnetje van de verkoper zelf, getoond onder de chip in het infoblokje */
  verkoper_tekst: string | null;
  /** Vrije tekst voor wat niet in de standaardvinkjes past, opvallend getoond bovenaan de nestjespagina (uitbreiding 38) */
  bijzonderheden?: string | null;
  /** Pad van het geüploade bewijs van inschrijving, alleen gevraagd bij twijfel (alleen zichtbaar voor Nestje) */
  stamboom_bewijs?: string | null;
  /** Reden waarom Nestje een eerder bewijs afkeurde (alleen zichtbaar voor de verkoper) */
  stamboom_bewijs_reden?: string | null;
  moeder_chip?: string | null;
  moeder_testen: TestMetBewijs[];
  vader_testen: TestMetBewijs[];
  /** Expliciet aangevinkt: "nog geen testen gedaan" (uitbreiding 36) */
  moeder_geen_testen?: boolean | null;
  vader_geen_testen?: boolean | null;
  /** Gezondheid en vertrouwen, per nestje (uitbreiding 28) */
  dierenarts?: boolean;
  enting1?: boolean;
  enting2?: boolean;
  ontwormd?: boolean;
  ontvlooid?: boolean;
  gechipt?: boolean;
  paspoort?: boolean;
  gecastreerd?: boolean;
  stamboom_papieren?: boolean;
  koopovereenkomst?: boolean;
  gesocialiseerd?: boolean;
  ouders_te_zien?: boolean;
  bezoek_mogelijk?: boolean;
  niet_voor_fok?: boolean;
  /** Afspraak over castreren of steriliseren staat in de koopovereenkomst (29 dec 2026) */
  castratie_afspraak?: boolean;
  /** Controle voor het openbare overzicht (uitbreiding 26) */
  controle_status?: 'wacht' | 'goedgekeurd' | 'aanpassen';
  controle_reden?: string | null;
  gecontroleerd_op?: string | null;
  /** Aantal keer dat de openbare pagina is bekeken. Alleen zichtbaar voor de verkoper (uitbreiding 34). */
  weergaven?: number;
}

export type OpenbaarNest = Omit<Nest, 'whatsapp_nummer' | 'stamboom_bewijs' | 'stamboom_bewijs_reden' | 'moeder_chip' | 'moeder_foto_hash' | 'verwijderd_op'> & {
  heeft_whatsapp: boolean;
  /** Datum van het eerste nestje van deze verkoper op Nestje (“Lid sinds”) */
  lid_sinds?: string | null;
  /** Cattery nagekeken door Nestje, zelf opgezocht of via een goedgekeurd bewijs (uitbreiding 32) */
  cattery_gecontroleerd?: boolean;
  /** Of de pagina al openbaar getoond mag worden (berekende kolom op de view). Bij het allereerste
   *  nestje van een verkoper pas true na goedkeuring; bij elk volgend nestje altijd true. */
  vrijgegeven: boolean;
};

/** Gemeenschappelijke vorm van kitten- en nestfoto's */
export interface FotoRij {
  id: string;
  storage_path: string;
  volgorde: number;
  /** Vingerafdruk (hash) van het geüploade bestand, om dezelfde foto bij een ander nestje te herkennen
   *  (controlepagina, uitbreiding 41). Alleen gezet bij foto's die vanaf die uitbreiding zijn geüpload. */
  hash?: string | null;
}

export interface Foto extends FotoRij {
  kitten_id: string;
}

export interface NestFoto extends FotoRij {
  nest_id: string;
}

export interface Kitten {
  id: string;
  nest_id: string;
  naam: string;
  /** Leeg (null) bij een nieuw kitten tot de verkoper kiest — verplicht voor het overzicht. */
  geslacht: Geslacht | null;
  vacht: string | null;
  status: Status;
  volgorde: number;
  omschrijving: string | null;
  /** Prijs voor dit kitten. Verplicht voor elk kitten (uitbreiding 50; voorheen optioneel met de
   *  nestjesprijs als terugval — die algemene nestjesprijs wordt niet meer gevraagd). */
  prijs: number | null;
  /** "Prijs in overleg" voor dit kitten: telt als ingevulde prijs (prijs zelf blijft dan leeg). */
  prijs_overleg?: boolean;
  /** Alleen voor de verkoper, nooit in de openbare views */
  notitie: string | null;
  gechipt: boolean;
  enting1: boolean;
  enting2: boolean;
  ontwormd: boolean;
  ontvlooid: boolean;
  dierenarts: boolean;
  /** Aantal hartjes van bezoekers, openbaar zichtbaar (uitbreiding 34). */
  hartjes: number;
  /** Eigen geboortedatum, alleen bij kittens die samen herplaatst worden en niet op dezelfde dag
   *  geboren zijn. Leeg (null) = de geboortedatum van de herplaatsing zelf. */
  geboortedatum?: string | null;
  /** Eigen ras bij een nestje met een korthaar/langhaar-paar (zie RAS_PAREN), bijv. een Brits korthaar
   *  in een nest Brits langhaar. Leeg (null) = het ras van het nestje. */
  ras?: string | null;
  /** Kittens met dezelfde waarde verhuizen samen (gewoon nestje of vondelingen; niet bij herplaatsing,
   *  daar gaan alle kittens altijd samen). Leeg = los. */
  samen_groep?: string | null;
  /** 'alleen' = alleen samen (één vraag, statussen bewegen mee); 'liefst' = alleen een regel op de kaart. */
  samen_soort?: SamenSoort | null;
  /** Herplaatsing (stap 2, 10 dec 2026): eerlijke informatie per kat. Leeg = niet ingevuld. */
  binnen_buiten?: BinnenBuiten | null;
  met_katten?: KanMet | null;
  met_honden?: KanMet | null;
  met_kinderen?: KanMetKinderen | null;
  /** Gedrag en achtergrond, ook de minder makkelijke kanten */
  gedrag?: string | null;
  /** Medische bijzonderheden of dieet */
  medisch?: string | null;
  /** Herplaatsing dieper (17 dec 2026), alles optioneel. Sleutels: zie lib/herplaatsing. */
  karakter?: string[] | null;
  zindelijk?: Zindelijk | null;
  alleen_thuis?: KanMet | null;
  nieuwe_mensen?: NieuweMensen | null;
  bang_dierenarts?: KanMet | null;
  medicijnen?: JaNee | null;
  speciaal_voer?: JaNee | null;
  /** Wat het nieuwe thuis nodig heeft, en wat niet bij deze kat past */
  thuis_nodig?: string[] | null;
  past_niet?: string[] | null;
}

export type SamenSoort = 'alleen' | 'liefst';
export type BinnenBuiten = 'binnen' | 'buiten' | 'beide';
export type KanMet = 'ja' | 'nee' | 'onbekend';
/** Kinderen: ook 'vanaf12' (alleen kinderen vanaf 12 jaar, zoals veel asielen het zeggen). */
export type KanMetKinderen = KanMet | 'vanaf12';
export type Zindelijk = 'ja' | 'meestal' | 'nee';
export type NieuweMensen = 'nieuwsgierig' | 'afwachtend' | 'verstopt';
export type JaNee = 'ja' | 'nee';

export type KittenMetFotos = Kitten & { kitten_photos: Foto[] };

/** Optionele profielpagina van een verkoper of opvang */
export interface Profiel {
  owner_id: string;
  slug: string;
  naam: string;
  /** Eigen foto van de verkoper, opgeslagen als profiel/<owner_id>/<uuid>.jpg; verschijnt op de
   *  profielpagina en (zodra die aan staat) automatisch bij elk nestje in het zijbalkje. */
  foto: string | null;
  intro: string | null;
  /** Profielpagina tonen. Staat sinds 7 december altijd aan (geen keuze meer). */
  zichtbaar: boolean;
  /** "Over jou" (stap 4 van de onboarding) is opgeslagen. Los van zichtbaar, zodat de profielpagina al
   *  vanaf stap 1 aan kan staan. */
  over_jou_ingevuld?: boolean;
  website: string | null;
  facebook: string | null;
  instagram: string | null;
  /** Extra voor fokkers (uitbreiding 28) */
  sinds_jaar?: number | null;
  rassen?: string | null;
  vereniging?: string | null;
  /** Dierenopvang/stichting (uitbreiding 49): toont "Opvang" i.p.v. "Fokker"/"Particulier", op alle nestjes van dit profiel. */
  is_opvang?: boolean;
}

/** Nestje zoals het op een openbare profielpagina verschijnt */
export interface ProfielNest {
  profiel_slug: string;
  profiel_naam: string;
  slug: string;
  moeder_naam: string;
  woonplaats: string | null;
  geboortedatum: string;
  verhuisleeftijd_weken: number;
  afgerond: boolean;
  kittens: number;
  vrij: number;
  foto: string | null;
}

/** Nestje zoals het in het openbare overzicht staat */
export interface OverzichtNest {
  slug: string;
  moeder_naam: string;
  woonplaats: string | null;
  provincie: string | null;
  moeder_ras: string | null;
  vader_ras: string | null;
  /** Optioneel: lijkt op een raskitten maar zonder stamboom. Getoond als “[Ras]-type”. */
  vermoedelijk_ras?: string | null;
  stamboom: boolean | null;
  geboortedatum: string;
  verhuisleeftijd_weken: number;
  /** Prijsrange over de kittens van dit nestje (goedkoopste t/m duurste); gelijk als er maar één prijs is. */
  prijs_van: number | null;
  prijs_tot: number | null;
  kittens: number;
  vrij: number;
  optie: number;
  foto: string | null;
  soort?: 'eigen' | 'vondeling' | 'herplaatsing';
  /** 'fokker', 'particulier' of null (vondelingen) */
  verkoper?: 'fokker' | 'particulier' | null;
  /** "Jouw naam" van de verkoper, bijv. een stichtingsnaam. Gaat voor op het generieke Fokker/Particulier-label. */
  verkoper_naam?: string | null;
  /** Vanaf het profiel (uitbreiding 49): toont "Opvang" i.p.v. "Fokker"/"Particulier". */
  is_opvang?: boolean | null;
  /** Herplaatsing (uitbreiding 40): prijs mag "in overleg" zijn. */
  prijs_overleg?: boolean;
  lid_sinds?: string | null;
  /** Nestfoto's en de eerste foto van elk kitten, maximaal 6 (om doorheen te swipen) */
  fotos?: string[] | null;
  cattery_gecontroleerd?: boolean;
  /** Aantal vrije katers en poezen, en alle katers en poezen (kittens zonder geslacht tellen niet mee) */
  vrij_katers?: number;
  vrij_poezen?: number;
  katers?: number;
  poezen?: number;
  /** Eigen rassen van kittens (korthaar/langhaar-paar), bijv. ["Brits korthaar"] in een nest Brits langhaar */
  kitten_rassen?: string[] | null;
  /** Vacht van elk kitten (kittens.vacht), voor de kleurlabels op de nestkaart (zie lib/vachtkleur) */
  kitten_vachten?: (string | null)[] | null;
  /** Vrije kittens die alleen samen verhuizen (gewoon nestje of vondelingen), voor "2 verhuizen samen" */
  samen_vrij?: number;
  /** Alleen uit openbare_overzicht_alles: alle kittens gereserveerd of verhuisd (grijs in het overzicht) */
  verhuisd?: boolean;
  /** Elk kitten staat echt op "verhuisd" (anders zijn er nog gereserveerde bij) */
  alle_verhuisd?: boolean;
  /** Een week uitgelicht door Nestje (nests.uitgelicht_tot in de toekomst): eigen blok bovenaan het overzicht */
  uitgelicht?: boolean;
}
