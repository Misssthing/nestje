import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { fotoUrl } from '@/lib/config';
import { isAdmin, stamboomCompleet } from '@/lib/controle';
import { aftelling, dagen, datumNL, maandJaarNL, nestTitel, rasDelen, RASSEN, rasTekst, vraagtStamboom } from '@/lib/nest';
import { registerNaam, UITSLAG_BUCKET, veiligeLink, type TestMetBewijs } from '@/lib/testen';
import { BEWIJS_BUCKET } from '@/lib/stamboombewijs';
import { createClient } from '@/lib/supabase/server';
import { adminClient, verkoperEmail } from '@/lib/wachtlijst/server';
import { beoordeelUitslag, keurAf, keurAfBewijs, keurGoed, keurGoedBewijs, zetAanpassenGenegeerd, zetCattery, zetZelfGemaild } from './acties';
import RedenVeld from './RedenVeld';

export const metadata: Metadata = { title: 'Controle', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Rij = {
  id: string; owner_id: string; slug: string; moeder_naam: string; verkoper_naam: string | null; woonplaats: string | null; provincie: string | null;
  geboortedatum: string; verhuisleeftijd_weken: number; moeder_foto: string | null; soort: string;
  moeder_ras: string | null; vader_ras: string | null; vader_naam: string | null; stamboom: boolean | null;
  stamboom_organisatie: string | null; cattery: string | null;
  whatsapp_nummer: string | null; moeder_foto_hash: string | null;
  bijzonderheden: string | null; over_moeder: string | null;
  controle_status: string; controle_reden: string | null; ter_controle_op: string | null;
  aangemaakt_op: string; prijs: number | null; in_overzicht: boolean;
  zelf_gemaild_op: string | null; gecontroleerd_op: string | null; aanpassen_genegeerd_op: string | null;
};

const SNELLE_REDENEN = [
  'Voeg een foto toe van de echte moeder, het liefst samen met haar kittens.',
  'Een rasnaam mag alleen met stamboom. Vul de stamboomgegevens in, of kies Huiskat of Kruising.',
  'De kittens verhuizen te vroeg. Volgens de huisregels is dat op zijn vroegst na 12 weken.',
  'Deze moeder heeft volgens onze gegevens te veel nestjes in korte tijd (huisregel: max. 2 per 12 maanden).',
  'We konden je cattery niet terugvinden. Upload bij "Stamboomgegevens en testen" een bewijs dat je dit jaar nog lid bent van de rasvereniging (bijv. contributiebewijs of ledenpas), dan bekijken we het.',
];

/** Snelle zoeklinks om een catterynaam na te kijken. */
function zoekLinks(cattery: string, organisatie: string | null) {
  const q = encodeURIComponent(`"${cattery}"`);
  const links: [string, string][] = [
    ['Google', `https://www.google.com/search?q=${q}+cattery`],
    ['Facebook', `https://www.facebook.com/search/top?q=${encodeURIComponent(cattery)}`],
  ];
  const o = (organisatie ?? '').toLowerCase();
  if (o.includes('tica')) links.push(['TICA', `https://www.google.com/search?q=${q}+site%3Atica.org`]);
  if (o.includes('fife') || o.includes('felikat') || o.includes('mundikat')) {
    links.push(['FIFe-register', 'https://fifeweb.org/cats/cattery-names/']);
    if (o.includes('mundikat')) {
      links.push(['Mundikat', `https://www.google.com/search?q=${q}+mundikat`]);
    } else {
      links.push(['Felikat', `https://www.google.com/search?q=${q}+felikat`]);
    }
  }
  if (o.includes('wcf')) links.push(['WCF', `https://www.google.com/search?q=${q}+WCF+cattery`]);
  links.push(['PawPeds', `https://www.google.com/search?q=${q}+site%3Apawpeds.com`]);
  return links;
}

export default async function Controle() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  if (!isAdmin(user.email)) {
    return (
      <main className="wrap breed">
        <div className="bar">
          <Link href="/beheer" className="brand">← Je nestjes</Link>
        </div>
        <section className="hero">
          <h1>Geen toegang tot de controle</h1>
          <p>
            Je bent ingelogd als <strong>{user.email}</strong>. Alleen het beheerdersadres kan nestjes controleren.
            Log uit en log opnieuw in met dat adres.
          </p>
        </section>
        <form action="/auth/uitloggen" method="post">
          <button className="btn primary klein">Uitloggen</button>
        </form>
      </main>
    );
  }

  const db = adminClient();
  const { data } = await db
    .from('nests')
    .select('*')
    .eq('afgerond', false)
    .is('verwijderd_op', null)
    .in('controle_status', ['wacht', 'aanpassen'])
    .order('ter_controle_op', { ascending: true })
    .returns<Rij[]>();
  const kandidaten = data ?? [];

  // Normaal gesproken alleen nestjes die voor het overzicht kiezen. Een nestje dat alleen een
  // deelbare link is (niet in het overzicht) hoeft normaal geen controle — behalve als het het
  // allereerste nestje van die verkoper is: dan staat de pagina zelf pas online na goedkeuring.
  const linkEigenaren = [...new Set(kandidaten.filter((r) => !r.in_overzicht).map((r) => r.owner_id))];
  const eersteNestjeEigenaren = new Set(
    (
      await Promise.all(
        linkEigenaren.map(async (owner_id) => {
          const { count } = await db.from('nests').select('id', { count: 'exact', head: true }).eq('owner_id', owner_id);
          return count === 1 ? owner_id : null;
        }),
      )
    ).filter((x): x is string => Boolean(x)),
  );
  // Een net aangemaakt, nog kaal nestje (zonder moederfoto, geen vondeling) heeft nog niets om te
  // controleren — dat hoeft hier dus nog niet te verschijnen. Zodra de verkoper een moederfoto
  // toevoegt (of het is een vondeling), springt het vanzelf in deze lijst, net als bij de rest van
  // de regels hierboven.
  const klaarGenoeg = (r: Rij) => r.soort === 'vondeling' || Boolean(r.moeder_foto);
  const rijen = kandidaten.filter((r) => (r.in_overzicht || eersteNestjeEigenaren.has(r.owner_id)) && klaarGenoeg(r));
  // Een "voorlopig negeren" telt alleen nog als de verkoper er sindsdien niets aan heeft veranderd
  // (anders was het nestje vanzelf al opnieuw "wacht op controle" geworden, met een nieuwere
  // ter_controle_op) — zo kom je nooit per ongeluk iets kwijt dat net weer in beweging is gekomen.
  const genegeerdActief = (r: Rij) =>
    r.aanpassen_genegeerd_op != null && (!r.ter_controle_op || r.aanpassen_genegeerd_op >= r.ter_controle_op);
  // Oudste eerst, zodat je ziet welke verkopers het langst niets hebben laten horen. Nestjes die je
  // bewust "voorlopig negeert" staan apart, zodat je hoofdlijsten niet dichtslibben met nestjes waar
  // toch niets meer aan gaat gebeuren.
  const wachtend = rijen.filter((r) => r.controle_status === 'wacht' && !genegeerdActief(r));
  const afgekeurd = rijen
    .filter((r) => r.controle_status === 'aanpassen' && !genegeerdActief(r))
    .sort((a, b) => (a.gecontroleerd_op ?? '').localeCompare(b.gecontroleerd_op ?? ''));
  const genegeerd = rijen
    .filter((r) => genegeerdActief(r))
    .sort((a, b) => (a.aanpassen_genegeerd_op ?? '').localeCompare(b.aanpassen_genegeerd_op ?? ''));

  // Extra informatie per nestje: e-mail verkoper, aantal nestjes in 12 maanden, aantal kittens, en of
  // het WhatsApp-nummer of een foto (moeder of kitten) ook bij een ander nestje voorkomt. Dat laatste
  // verving het oude chipnummer: een foto of nummer is nooit per ongeluk gelijk, en een chipnummer kon
  // iedereen toch gewoon verzinnen.
  const jaarGeleden = new Date(Date.now() - 365 * 864e5).toISOString();
  const extra = await Promise.all(
    rijen.map(async (r) => {
      const [{ count: nestjes }, { data: eigenKittens }, email] = await Promise.all([
        db.from('nests').select('id', { count: 'exact', head: true }).eq('owner_id', r.owner_id).gte('aangemaakt_op', jaarGeleden),
        db.from('kittens').select('id').eq('nest_id', r.id),
        verkoperEmail(r.owner_id),
      ]);
      const kittenIds = (eigenKittens ?? []).map((k) => k.id);

      let hashes: string[] = [];
      if (kittenIds.length) {
        const { data: eigenFotos } = await db.from('kitten_photos').select('hash').in('kitten_id', kittenIds).not('hash', 'is', null);
        hashes = (eigenFotos ?? []).map((f) => f.hash as string);
      }
      if (r.moeder_foto_hash) hashes.push(r.moeder_foto_hash);
      hashes = [...new Set(hashes)];

      let fotoNestjes = 0;
      if (hashes.length) {
        const andereNestIds = new Set<string>();
        const { data: gelijkeKittenFotos } = await db.from('kitten_photos').select('kitten_id').in('hash', hashes);
        const vreemdeKittenIds = [...new Set((gelijkeKittenFotos ?? []).map((p) => p.kitten_id))].filter((id) => !kittenIds.includes(id));
        if (vreemdeKittenIds.length) {
          const { data: vreemdeKittens } = await db.from('kittens').select('nest_id').in('id', vreemdeKittenIds);
          (vreemdeKittens ?? []).forEach((k) => andereNestIds.add(k.nest_id));
        }
        const { data: gelijkeMoederFotos } = await db.from('nests').select('id').in('moeder_foto_hash', hashes).neq('id', r.id);
        (gelijkeMoederFotos ?? []).forEach((n) => andereNestIds.add(n.id));
        andereNestIds.delete(r.id);
        fotoNestjes = andereNestIds.size;
      }

      const { count: whatsappNestjes } = r.whatsapp_nummer
        ? await db.from('nests').select('id', { count: 'exact', head: true }).eq('whatsapp_nummer', r.whatsapp_nummer).neq('owner_id', r.owner_id)
        : { count: null };

      return { id: r.id, nestjes: nestjes ?? 0, kittens: kittenIds.length, fotoNestjes, whatsappNestjes, email };
    }),
  );
  const info = (id: string) => extra.find((e) => e.id === id)!;

  const { data: gc } = await db.from('catteries_gecontroleerd').select('owner_id, cattery');
  const gecontroleerd = (r: Rij) =>
    Boolean(r.cattery && (gc ?? []).some((g) => g.owner_id === r.owner_id && g.cattery.trim().toLowerCase() === r.cattery!.trim().toLowerCase()));

  // Testuitslagen die wachten op controle (los van controle_status: dit kan ook bij een nestje dat al in het overzicht staat).
  const { data: testNesten } = await db
    .from('nests')
    .select('id, slug, moeder_naam, moeder_testen, vader_testen')
    .eq('afgerond', false)
    .returns<{ id: string; slug: string; moeder_naam: string; moeder_testen: TestMetBewijs[] | null; vader_testen: TestMetBewijs[] | null }[]>();
  type Wachtend = { nestId: string; slug: string; moederNaam: string; ouder: 'moeder' | 'vader'; t: TestMetBewijs; url: string | null };
  const ruw: Omit<Wachtend, 'url'>[] = [];
  for (const n of testNesten ?? []) {
    for (const [ouder, lijst] of [['moeder', n.moeder_testen], ['vader', n.vader_testen]] as const) {
      for (const t of lijst ?? []) {
        if (t.status === 'wacht' && t.bewijs) ruw.push({ nestId: n.id, slug: n.slug, moederNaam: n.moeder_naam, ouder, t });
      }
    }
  }
  const uitslagen: Wachtend[] = await Promise.all(
    ruw.map(async (p) => {
      const { data } = await db.storage.from(UITSLAG_BUCKET).createSignedUrl(p.t.bewijs!, 3600);
      return { ...p, url: data?.signedUrl ?? null };
    }),
  );

  // Bewijzen van inschrijving die wachten op controle
  const { data: bewijsNesten } = await db
    .from('nests')
    .select('id, slug, moeder_naam, cattery, stamboom_bewijs')
    .eq('afgerond', false)
    .not('stamboom_bewijs', 'is', null)
    .returns<{ id: string; slug: string; moeder_naam: string; cattery: string | null; stamboom_bewijs: string }[]>();
  type WachtendBewijs = { nestId: string; slug: string; moederNaam: string; cattery: string | null; pad: string; url: string | null };
  const bewijzen: WachtendBewijs[] = await Promise.all(
    (bewijsNesten ?? []).map(async (n) => {
      const { data } = await db.storage.from(BEWIJS_BUCKET).createSignedUrl(n.stamboom_bewijs, 3600);
      return { nestId: n.id, slug: n.slug, moederNaam: n.moeder_naam, cattery: n.cattery, pad: n.stamboom_bewijs, url: data?.signedUrl ?? null };
    }),
  );

  return (
    <main className="wrap breed">
      <div className="bar">
        <Link href="/beheer" className="brand">← Je nestjes</Link>
      </div>
      <section className="hero">
        <h1>Controle</h1>
        <p>
          Nestjes die in het overzicht willen, plus het allereerste nestje van elk account (die pagina staat pas online na
          goedkeuring). Keur goed of vraag om een aanpassing; de verkoper krijgt in beide gevallen een mail.
        </p>
      </section>

      <h2 className="kop2">Wacht op controle ({wachtend.length})</h2>
      {wachtend.length === 0 && <p className="hint">Er wacht niets. Mooi zo.</p>}
      <div className="lijst">
        {wachtend.map((r) => (
          <Kaart key={r.id} r={r} i={info(r.id)} gc={gecontroleerd(r)} />
        ))}
      </div>

      {afgekeurd.length > 0 && (
        <details className="panel" style={{ marginTop: 28 }} open>
          <summary className="aanpassen">Wacht op aanpassing door verkoper ({afgekeurd.length})</summary>
          <div className="lijst" style={{ marginTop: 12 }}>
            {afgekeurd.map((r) => (
              <Kaart key={r.id} r={r} i={info(r.id)} gc={gecontroleerd(r)} />
            ))}
          </div>
        </details>
      )}

      {genegeerd.length > 0 && (
        <details className="panel" style={{ marginTop: 16 }}>
          <summary className="aanpassen">Voorlopig genegeerd ({genegeerd.length})</summary>
          <p className="hint" style={{ margin: '8px 0' }}>
            Jij hebt besloten hier voorlopig niet meer achteraan te gaan. Verandert er iets aan het nestje (de
            verkoper past het aan), dan springt het vanzelf terug naar "Wacht op controle" of "Wacht op aanpassing".
          </p>
          <div className="lijst" style={{ marginTop: 12 }}>
            {genegeerd.map((r) => (
              <Kaart key={r.id} r={r} i={info(r.id)} gc={gecontroleerd(r)} />
            ))}
          </div>
        </details>
      )}

      <h2 id="stamboombewijs" className="kop2" style={{ marginTop: 28 }}>Bewijs van inschrijving ({bewijzen.length})</h2>
      {bewijzen.length === 0 && <p className="hint">Niets om te bekijken.</p>}
      <div className="lijst">
        {bewijzen.map((b) => (
          <BewijsKaart key={`${b.nestId}-${b.pad}`} b={b} />
        ))}
      </div>

      <h2 id="testuitslagen" className="kop2" style={{ marginTop: 28 }}>Testuitslagen ({uitslagen.length})</h2>
      {uitslagen.length === 0 && <p className="hint">Niets om te bekijken.</p>}
      <div className="lijst">
        {uitslagen.map((u) => (
          <UitslagKaart key={`${u.nestId}-${u.ouder}-${u.t.test}-${u.t.bewijs}`} u={u} />
        ))}
      </div>
    </main>
  );
}

function BewijsKaart({ b }: { b: { nestId: string; slug: string; moederNaam: string; cattery: string | null; pad: string; url: string | null } }) {
  const isPdf = b.pad.toLowerCase().endsWith('.pdf');
  return (
    <article className="panel ctl-kaart">
      <div className="ctl-kop">
        <div>
          <h3>Bewijs van inschrijving · het nestje van {b.moederNaam}</h3>
          {b.cattery && <p className="ctl-uitslag-wat hint">Cattery {b.cattery}</p>}
        </div>
      </div>

      <div className="ctl-uitslag">
        {b.url ? (
          isPdf ? (
            <a className="chipknop" href={b.url} target="_blank" rel="noopener noreferrer">Bekijk pdf ↗</a>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.url} alt={`Bewijs van inschrijving ${b.moederNaam}`} className="ctl-uitslag-foto" />
          )
        ) : (
          <p className="hint">Bestand kon niet worden geladen.</p>
        )}
      </div>

      <div className="actions">
        <a className="btn ghost klein" href={`/n/${b.slug}`} target="_blank" rel="noopener">Bekijk nestjespagina</a>
        <form action={keurGoedBewijs}>
          <input type="hidden" name="id" value={b.nestId} />
          <input type="hidden" name="pad" value={b.pad} />
          <button className="btn primary klein" type="submit">✓ Cattery gecontroleerd</button>
        </form>
      </div>

      <details className="ctl-afkeur">
        <summary>Klopt niet</summary>
        <form action={keurAfBewijs}>
          <input type="hidden" name="id" value={b.nestId} />
          <input type="hidden" name="pad" value={b.pad} />
          <label className="veld">
            <span>Reden <small className="opt">gaat mee naar de verkoper</small></span>
            <textarea name="reden" rows={2} maxLength={500} />
          </label>
          <button className="btn ghost klein" type="submit">Verstuur naar verkoper</button>
        </form>
      </details>
    </article>
  );
}

function UitslagKaart({ u }: {
  u: { nestId: string; slug: string; moederNaam: string; ouder: 'moeder' | 'vader'; t: TestMetBewijs; url: string | null };
}) {
  const link = veiligeLink(u.t.link);
  const isPdf = (u.t.bewijs ?? '').toLowerCase().endsWith('.pdf');
  return (
    <article className="panel ctl-kaart">
      <div className="ctl-kop">
        <div>
          <h3>{u.t.test} · {u.ouder} van het nestje van {u.moederNaam}</h3>
          <p className="ctl-uitslag-wat hint">
            Uitslag: {u.t.uitslag}{u.t.datum ? ` · ${datumNL(new Date(u.t.datum))}` : ''}
            {link && (
              <>
                {' · '}
                <a href={link} target="_blank" rel="noopener noreferrer">Bekijk in {registerNaam(link)} ↗</a>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="ctl-uitslag">
        {u.url ? (
          isPdf ? (
            <a className="chipknop" href={u.url} target="_blank" rel="noopener noreferrer">Bekijk pdf ↗</a>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={u.url} alt={`Bewijs ${u.t.test}`} className="ctl-uitslag-foto" />
          )
        ) : (
          <p className="hint">Bestand kon niet worden geladen.</p>
        )}
      </div>

      <div className="actions">
        <a className="btn ghost klein" href={`/n/${u.slug}`} target="_blank" rel="noopener">Bekijk nestjespagina</a>
        <form action={beoordeelUitslag}>
          <input type="hidden" name="id" value={u.nestId} />
          <input type="hidden" name="ouder" value={u.ouder} />
          <input type="hidden" name="pad" value={u.t.bewijs} />
          <input type="hidden" name="oordeel" value="klopt" />
          <button className="btn primary klein" type="submit">✓ Klopt</button>
        </form>
      </div>

      <details className="ctl-afkeur">
        <summary>Klopt niet</summary>
        <form action={beoordeelUitslag}>
          <input type="hidden" name="id" value={u.nestId} />
          <input type="hidden" name="ouder" value={u.ouder} />
          <input type="hidden" name="pad" value={u.t.bewijs} />
          <input type="hidden" name="oordeel" value="klopt_niet" />
          <label className="veld">
            <span>Reden <small className="opt">optioneel, gaat mee naar de verkoper</small></span>
            <textarea name="reden" rows={2} maxLength={500} />
          </label>
          <button className="btn ghost klein" type="submit">Verstuur naar verkoper</button>
        </form>
      </details>
    </article>
  );
}

function Kaart({ r, i, gc }: {
  r: Rij; i: { nestjes: number; kittens: number; fotoNestjes: number; whatsappNestjes: number | null; email: string | null }; gc: boolean;
}) {
  const a = aftelling(r.geboortedatum, r.verhuisleeftijd_weken);
  const ras = rasTekst(r.moeder_ras, r.vader_ras) || 'Geen ras ingevuld';
  const compleet = Boolean(r.stamboom && stamboomCompleet(r));
  const rasDelenAlle = [...rasDelen(r.moeder_ras), ...rasDelen(r.vader_ras)];
  const onbekendRas = rasDelenAlle.filter((x) => !RASSEN.some((y) => y.toLowerCase() === x.toLowerCase()));
  const rasZonderStamboom = !compleet && (vraagtStamboom(r.moeder_ras ?? '') || vraagtStamboom(r.vader_ras ?? ''));
  // Zonder (complete) stamboom mag een verkoper geen raszuiverheid claimen — ook niet in de vrije tekst.
  const RAS_CLAIM_WOORDEN = /raszuiver|rasecht|rasgehalte|volbloed|100\s*%\s*ras|zuiver\s*ras|puur\s*ras|purebred/i;
  const rasClaimTekst = !compleet && RAS_CLAIM_WOORDEN.test(`${r.bijzonderheden ?? ''} ${r.over_moeder ?? ''}`);
  const label = r.soort === 'vondeling'
    ? 'Vondelingen'
    : r.soort === 'herplaatsing'
      ? (compleet ? 'Herplaatsing · met stamboom' : 'Herplaatsing, zonder stamboomlabel')
      : compleet
        ? `Fokker · met stamboom${gc ? ' · cattery gecontroleerd' : ' (opgegeven door verkoper)'}`
        : `Particulier, zonder stamboomlabel${rasZonderStamboom ? (r.stamboom ? ', zonder rasnaam' : ', ras getoond als Huiskat') : ''}`;
  const signalen = [
    !r.in_overzicht ? 'Verkoper koos niet voor het overzicht — staat hier omdat dit het eerste nestje van dit account is (de pagina zelf wacht op goedkeuring)' : '',
    rasZonderStamboom
      ? `Rasnaam zonder volledige stamboom: kopers zien ${r.stamboom ? 'geen ras' : '“Huiskat”'} tot de stamboomgegevens compleet zijn`
      : '',
    onbekendRas.length ? `Onbekend ras ingevuld: ${onbekendRas.join(', ')} (misschien een vachtkleur?)` : '',
    r.soort !== 'vondeling' && !r.moeder_foto ? 'Geen foto van de moeder' : '',
    r.soort === 'eigen' && !r.moeder_ras?.trim()
      ? 'Geen ras ingevuld (alleen “Kittens lijken op” telt niet) — dit nestje verschijnt hierdoor niet in het overzicht'
      : '',
    r.verhuisleeftijd_weken < 12 ? `Verhuisleeftijd ${r.verhuisleeftijd_weken} weken` : '',
    i.nestjes > 4 ? `${i.nestjes} nestjes in 12 maanden bij deze verkoper` : '',
    i.fotoNestjes > 0 ? `Dezelfde foto (moeder of kitten) staat ook bij ${i.fotoNestjes} ander${i.fotoNestjes === 1 ? '' : 'e'} nestje${i.fotoNestjes === 1 ? '' : 's'}` : '',
    i.whatsappNestjes ? `Dit WhatsApp-nummer staat ook bij ${i.whatsappNestjes} ander${i.whatsappNestjes === 1 ? '' : 'e'} account${i.whatsappNestjes === 1 ? '' : 's'}` : '',
    r.stamboom && !compleet ? 'Stamboom op Ja, maar organisatie, catterynaam of naam vader ontbreekt' : '',
    rasClaimTekst ? '⚠️ Noemt mogelijk raszuiverheid in de vrije tekst, terwijl er geen (complete) stamboom is — check de tekst bij Bijzonderheden/Over de moeder' : '',
  ].filter(Boolean);

  // Een "al zelf gemaild"-vinkje telt alleen nog als de verkoper sindsdien niets heeft aangepast.
  // Paste de verkoper het nestje daarna weer aan (ter_controle_op is dan opnieuw gezet), dan is dit
  // een nieuwe ronde en moet je het vinkje opnieuw zetten — zo mis je dat niet.
  const nogSteedsGemaild =
    r.zelf_gemaild_op != null && (!r.ter_controle_op || r.zelf_gemaild_op >= r.ter_controle_op);
  const verlopenGemaild = r.zelf_gemaild_op != null && !nogSteedsGemaild;

  return (
    <article className="panel ctl-kaart">
      <div className="ctl-kop">
        {r.moeder_foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fotoUrl(r.moeder_foto)} alt={`Moeder ${r.moeder_naam}`} className="ctl-foto" />
        ) : (
          <span className="ctl-foto leeg">Geen moederfoto</span>
        )}
        <div>
          <h3>{nestTitel(r)}</h3>
          <p className="hint" style={{ margin: 0 }}>
            {r.soort === 'vondeling' ? 'Vondelingen · ' : ''}
            {r.soort === 'herplaatsing' ? 'Herplaatsing · ' : ''}
            {ras}
            {r.stamboom ? ' · met stamboom' : ''} · {i.kittens} kittens ·{' '}
            {a.verwacht ? `verwacht ${datumNL(a.geboren)}` : `geboren ${datumNL(a.geboren)}`} · {[r.woonplaats, r.provincie].filter(Boolean).join(', ')}
          </p>
          <p className="hint" style={{ margin: '4px 0 0' }}>
            {r.verkoper_naam ? `${r.verkoper_naam} · ` : ''}{i.email ?? 'onbekend'} · {i.nestjes} {i.nestjes === 1 ? 'nestje' : 'nestjes'} in 12 maanden
          </p>
        </div>
      </div>

      {r.stamboom && (
        <dl className="wl-gegevens ctl-stamboom">
          <dt>Organisatie</dt><dd>{r.stamboom_organisatie ?? '–'}</dd>
          <dt>Cattery</dt><dd>{r.cattery ?? '–'}</dd>
          <dt>Vader</dt><dd>{r.vader_naam ?? '–'}</dd>
        </dl>
      )}

      {r.stamboom && r.cattery?.trim() && (
        <div className="ctl-cattery">
          <div>
            <strong>Cattery {r.cattery}</strong>
            <span>{gc ? '✓ Gecontroleerd (via bewijs). Dit label geldt ook voor volgende nestjes.' : 'Nog geen bewijs goedgekeurd.'}</span>
          </div>
          {!gc && (
            <>
              <div className="ctl-zoek">
                {zoekLinks(r.cattery, r.stamboom_organisatie).map(([t, u]) => (
                  <a key={t} href={u} target="_blank" rel="noopener noreferrer" className="chipknop">{t} ↗</a>
                ))}
              </div>
              <span className="hint">
                Dit zijn alleen zoeklinks om je te helpen besluiten — het label “Cattery gecontroleerd” geef je niet
                hiermee. Twijfel je? Vraag via “Aanpassing vragen” om een bewijs van inschrijving; keur je dat bewijs
                verderop goed bij “Bewijs van inschrijving”, dan krijgt de cattery het label vanzelf.
              </span>
            </>
          )}
          {gc && (
            <form action={zetCattery}>
              <input type="hidden" name="owner_id" value={r.owner_id} />
              <input type="hidden" name="cattery" value={r.cattery} />
              <input type="hidden" name="aan" value="0" />
              <button className="btn ghost klein" type="submit">Label intrekken</button>
            </form>
          )}
        </div>
      )}

      <p className="ctl-label">
        Na goedkeuren in het overzicht als: <strong>{label}</strong>
      </p>

      {verlopenGemaild && (
        <p className="hint" style={{ margin: '6px 0 0' }}>
          Je mailde hierover op {datumNL(new Date(r.zelf_gemaild_op!))}, maar de verkoper heeft het nestje daarna weer
          aangepast — dit is dus een nieuwe ronde.
        </p>
      )}
      <form action={zetZelfGemaild} style={{ margin: '6px 0' }}>
        <input type="hidden" name="id" value={r.id} />
        <input type="hidden" name="aan" value={nogSteedsGemaild ? '0' : '1'} />
        <button className="btn ghost klein" type="submit">
          {nogSteedsGemaild
            ? `✓ Al zelf gemaild (${datumNL(new Date(r.zelf_gemaild_op!))}) — zet uit`
            : 'Heb ik hier zelf al over gemaild?'}
        </button>
      </form>

      {signalen.length > 0 && (
        <ul className="ctl-signalen">
          {signalen.map((s) => <li key={s}>{s}</li>)}
        </ul>
      )}
      {r.controle_status === 'aanpassen' && r.controle_reden && (
        <p className="hint">Gevraagd: {r.controle_reden}</p>
      )}
      {(() => {
        const sinds = r.controle_status === 'aanpassen' ? r.gecontroleerd_op : r.ter_controle_op;
        if (!sinds) return null;
        const d = Math.max(0, Math.round((Date.now() - new Date(sinds).getTime()) / 864e5));
        return (
          <p className="hint">
            Al {dagen(d)} {r.controle_status === 'aanpassen' ? 'in afwachting van de verkoper' : 'in deze lijst'}.
          </p>
        );
      })()}
      <form action={zetAanpassenGenegeerd} style={{ margin: '6px 0' }}>
        <input type="hidden" name="id" value={r.id} />
        <input type="hidden" name="aan" value={r.aanpassen_genegeerd_op ? '0' : '1'} />
        <button className="btn ghost klein" type="submit">
          {r.aanpassen_genegeerd_op ? 'Zet terug in de lijst' : 'Voorlopig negeren (dit komt er toch niet meer)'}
        </button>
      </form>

      <div className="actions">
        <a className="btn ghost klein" href={`/n/${r.slug}`} target="_blank" rel="noopener">Bekijk pagina</a>
        <form action={keurGoed}>
          <input type="hidden" name="id" value={r.id} />
          <button className="btn primary klein" type="submit">Goedkeuren</button>
        </form>
      </div>

      <details className="ctl-afkeur">
        <summary>Aanpassing vragen</summary>
        <form action={keurAf}>
          <input type="hidden" name="id" value={r.id} />
          <RedenVeld id={r.id} redenen={SNELLE_REDENEN} />
          <button className="btn ghost klein" type="submit">Verstuur naar verkoper</button>
        </form>
      </details>
    </article>
  );
}

