import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { fotoUrl } from '@/lib/config';
import { ARCHIEF_NA_DAGEN, genegeerdActief, isAdmin, stamboomCompleet } from '@/lib/controle';
import { controleLijsten, dagenGeleden, laatsteWijziging } from '@/lib/controleLijst';
import { castratieVerwacht, eerlijkCompleet, eerlijkVerplicht, HERPLAATSING_PRIJS_SIGNAAL, redenVerplicht } from '@/lib/herplaatsing';
import { aftelling, dagen, datumNL, maandJaarNL, nestTitel, rasDelen, RASSEN, rasTekst, VERHUIS_MIN_WEKEN, vraagtStamboom } from '@/lib/nest';
import { registerNaam, UITSLAG_BUCKET, veiligeLink, type TestMetBewijs } from '@/lib/testen';
import { BEWIJS_BUCKET } from '@/lib/stamboombewijs';
import { createClient } from '@/lib/supabase/server';
import { adminClient, verkoperEmail } from '@/lib/wachtlijst/server';
import { beoordeelUitslag, keurAf, keurAfBewijs, keurAfCattery, keurAfKater, keurGoed, keurGoedBewijs, keurGoedCattery, keurGoedKater, zetAanpassenGenegeerd, zetArchief, zetCattery, zetZelfGemaild } from './acties';
import RedenVeld from './RedenVeld';
import type { Kitten } from '@/lib/types';
import { katerMist, type Dekkater } from '@/lib/dekkaters';
import { catteryMist, type CatteryProfiel } from '@/lib/cattery';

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
  prijs_overleg: boolean; richtprijs: number | null; herplaatsing_verhaal: string | null; herplaatsing_reden?: string | null;
  gecastreerd: boolean; gechipt: boolean;
  zelf_gemaild_op: string | null; gecontroleerd_op: string | null; aanpassen_genegeerd_op: string | null;
  controle_gearchiveerd_op: string | null;
};

const SNELLE_REDENEN = [
  'Voeg een foto toe van de echte moeder, het liefst samen met haar kittens.',
  'Een rasnaam mag alleen met stamboom. Vul de stamboomgegevens in, of kies Huiskat of Kruising.',
  'De kittens verhuizen te vroeg. Volgens de huisregels is dat op zijn vroegst na 13 weken.',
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
  if (o.includes('nlkv')) links.push(['NLKV', `https://www.google.com/search?q=${q}+NLKV`]);
  if (o.includes('nrkv')) links.push(['NRKV', `https://www.google.com/search?q=${q}+NRKV`]);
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
  const { wachtend, wachtOpVerkoper, afgekeurd, genegeerd, archief } = await controleLijsten<Rij>(db);
  const rijen = [...wachtend, ...afgekeurd, ...genegeerd];

  // Extra informatie per nestje: e-mail verkoper, aantal nestjes in 12 maanden, aantal kittens, en of
  // het WhatsApp-nummer of een foto (moeder of kitten) ook bij een ander nestje voorkomt. Dat laatste
  // verving het oude chipnummer: een foto of nummer is nooit per ongeluk gelijk, en een chipnummer kon
  // iedereen toch gewoon verzinnen.
  const jaarGeleden = new Date(Date.now() - 365 * 864e5).toISOString();
  const extra = await Promise.all(
    rijen.map(async (r) => {
      const [{ count: nestjes }, { data: eigenKittens }, email, { count: volwassenHerplaatsingen }, { data: kittensCompleetData }] = await Promise.all([
        db.from('nests').select('id', { count: 'exact', head: true }).eq('owner_id', r.owner_id).gte('aangemaakt_op', jaarGeleden),
        db.from('kittens').select('id, geboortedatum, met_katten, met_honden, met_kinderen, gedrag').eq('nest_id', r.id),
        verkoperEmail(r.owner_id),
        // Herplaatsingen van volwassen katten (1 jaar of ouder bij het aanmaken, ongeveer) door deze verkoper
        // in de afgelopen 12 maanden: veel daarvan kan wijzen op een fokker die oude fokdieren kwijt wil.
        r.soort === 'herplaatsing'
          ? db.from('nests').select('id', { count: 'exact', head: true }).eq('owner_id', r.owner_id).eq('soort', 'herplaatsing')
              .gte('aangemaakt_op', jaarGeleden).lte('geboortedatum', new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10))
          : Promise.resolve({ count: 0 }),
        // Zelfde check als de views (SQL-functie nestje_kittens_compleet): staan er bij de kittens zelf nog
        // dingen open (vacht, prijs)? Dan verschijnt het nestje niet in het overzicht, ook niet
        // na goedkeuren — dat zegt dit kaartje er verderop bij ("Na goedkeuren in het overzicht als: ...").
        db.rpc('nestje_kittens_compleet', { p_nest: r.id }),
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

      type EK = Pick<Kitten, 'met_katten' | 'met_honden' | 'met_kinderen' | 'gedrag'> & { geboortedatum: string | null };
      const ks = (eigenKittens ?? []) as EK[];
      return {
        id: r.id, nestjes: nestjes ?? 0, kittens: kittenIds.length, fotoNestjes, whatsappNestjes, email,
        volwassenHerplaatsingen: volwassenHerplaatsingen ?? 0,
        eerlijkMist: ks.length > 0 && !ks.every(eerlijkCompleet),
        castratieVerwacht: castratieVerwacht(ks.map((k) => k.geboortedatum || r.geboortedatum)),
        kittensCompleet: kittensCompleetData === true,
      };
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

  // Dekkaters die compleet zijn en op controle wachten (alleen van gecontroleerde catteries).
  const { data: katerRijen } = await db
    .from('dekkaters')
    .select('*')
    .eq('controle_status', 'wacht')
    .eq('actief', true)
    .order('gewijzigd_op')
    .returns<Dekkater[]>();
  const katers = await Promise.all(
    (katerRijen ?? [])
      .filter((k) => katerMist(k).length === 0)
      .map(async (k) => {
        const teken = async (bucket: string, pad: string) => (await db.storage.from(bucket).createSignedUrl(pad, 3600)).data?.signedUrl ?? null;
        const cattery = (gc ?? []).find((g) => g.owner_id === k.owner_id)?.cattery ?? null;
        return {
          k,
          cattery,
          email: await verkoperEmail(k.owner_id),
          stamboom: k.stamboom_bewijs ? await teken(BEWIJS_BUCKET, k.stamboom_bewijs) : null,
          testen: await Promise.all(
            (k.testen ?? []).map(async (t) => ({ t, url: t.bewijs ? await teken(UITSLAG_BUCKET, t.bewijs) : null })),
          ),
        };
      }),
  );

  // Catteryprofielen die compleet zijn en op controle wachten, of waar later een bewijs bij is gekomen (zie lib/cattery).
  const { data: catteryRijen } = await db
    .from('cattery_profielen')
    .select('*')
    .or('controle_status.eq.wacht,and(controle_status.eq.goedgekeurd,bewijs.not.is.null)')
    .order('gewijzigd_op')
    .returns<CatteryProfiel[]>();
  const catteryProfielen = await Promise.all(
    (catteryRijen ?? [])
      .filter((c) => catteryMist(c).length === 0)
      .map(async (c) => {
        const { data: p } = await db
          .from('profielen').select('slug, naam').eq('owner_id', c.owner_id).maybeSingle<{ slug: string; naam: string }>();
        return {
          c,
          eerder: (gc ?? []).find((g) => g.owner_id === c.owner_id)?.cattery ?? null,
          profiel: p ?? null,
          email: await verkoperEmail(c.owner_id),
          url: c.bewijs ? (await db.storage.from(BEWIJS_BUCKET).createSignedUrl(c.bewijs, 3600)).data?.signedUrl ?? null : null,
        };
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

      {wachtOpVerkoper.length > 0 && (
        <details className="panel" style={{ marginTop: 28 }}>
          <summary>Wacht op stamboomgegevens van de verkoper ({wachtOpVerkoper.length})</summary>
          <p className="hint" style={{ margin: '8px 0' }}>
            Stamboom op Ja, maar rasvereniging, catterynaam of naam van de vader ontbreekt nog. De verkoper ziet dit in de
            checklist als verplichte stap; jij hoeft niets te doen of te mailen. Zodra het compleet is, komt het nestje
            vanzelf in "Wacht op controle" en krijg je een mail.
          </p>
          <ul className="archief-lijst">
            {wachtOpVerkoper.map((r) => (
              <li key={r.id}>
                <span>
                  <a href={`/n/${r.slug}/voorbeeld`} target="_blank" rel="noopener">{nestTitel(r)}</a>
                  {r.woonplaats ? ` · ${r.woonplaats}` : ''}
                  <span className="hint">
                    {' '}· mist{' '}
                    {[!r.stamboom_organisatie?.trim() && 'rasvereniging', !r.cattery?.trim() && 'catterynaam', !r.vader_naam?.trim() && 'naam vader']
                      .filter(Boolean)
                      .join(', ')}{' '}
                    · {dagen(dagenGeleden(laatsteWijziging(r)))} geleden aangepast
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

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
            Jij hebt besloten hier voorlopig niet meer achteraan te gaan. Wie het langst niets heeft aangepast staat
            bovenaan. Na {ARCHIEF_NA_DAGEN} dagen zonder aanpassing gaat een nestje vanzelf naar het archief. Past de
            verkoper iets aan, dan springt het vanzelf terug naar "Wacht op controle".
          </p>
          <div className="lijst" style={{ marginTop: 12 }}>
            {genegeerd.map((r) => (
              <Kaart key={r.id} r={r} i={info(r.id)} gc={gecontroleerd(r)} />
            ))}
          </div>
        </details>
      )}

      {archief.length > 0 && (
        <details className="panel" style={{ marginTop: 16 }}>
          <summary>Archief ({archief.length})</summary>
          <p className="hint" style={{ margin: '8px 0' }}>
            Nestjes waar de verkoper niets meer mee doet. Ze tellen nergens meer mee en je krijgt er geen mail over.
            Past de verkoper toch iets aan, dan komen ze vanzelf terug in "Wacht op controle".
          </p>
          <ul className="archief-lijst">
            {archief.map((r) => (
              <li key={r.id}>
                <span>
                  <a href={`/n/${r.slug}/voorbeeld`} target="_blank" rel="noopener">{nestTitel(r)}</a>
                  {r.woonplaats ? ` · ${r.woonplaats}` : ''}
                  <span className="hint"> · in archief sinds {datumNL(new Date(r.controle_gearchiveerd_op!))} · verkoper al {dagen(dagenGeleden(laatsteWijziging(r)))} niets aangepast</span>
                </span>
                <form action={zetArchief}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="aan" value="0" />
                  <button className="btn ghost klein" type="submit">Terug in de lijst</button>
                </form>
              </li>
            ))}
          </ul>
        </details>
      )}

      <h2 id="stamboombewijs" className="kop2" style={{ marginTop: 28 }}>Bewijs van inschrijving ({bewijzen.length})</h2>
      {bewijzen.length === 0 && <p className="hint">Niets om te bekijken.</p>}
      <div className="lijst">
        {bewijzen.map((b) => (
          <BewijsKaart key={`${b.nestId}-${b.pad}`} b={b} />
        ))}
      </div>

      <h2 id="catteryprofielen" className="kop2" style={{ marginTop: 28 }}>Catteryprofielen ({catteryProfielen.length})</h2>
      {catteryProfielen.length === 0 && <p className="hint">Niets om te bekijken.</p>}
      <div className="lijst">
        {catteryProfielen.map((x) => (
          <CatteryKaart key={x.c.owner_id} x={x} />
        ))}
      </div>

      <h2 id="dekkaters" className="kop2" style={{ marginTop: 28 }}>Dekkaters ({katers.length})</h2>
      {katers.length === 0 && <p className="hint">Niets om te bekijken.</p>}
      <div className="lijst">
        {katers.map((x) => (
          <KaterKaart key={x.k.id} x={x} />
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
        <a className="btn ghost klein" href={`/n/${b.slug}/voorbeeld`} target="_blank" rel="noopener">Bekijk nestjespagina</a>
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
        <a className="btn ghost klein" href={`/n/${u.slug}/voorbeeld`} target="_blank" rel="noopener">Bekijk nestjespagina</a>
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
  r: Rij;
  i: {
    nestjes: number; kittens: number; fotoNestjes: number; whatsappNestjes: number | null; email: string | null;
    volwassenHerplaatsingen: number; eerlijkMist: boolean; castratieVerwacht: boolean; kittensCompleet: boolean;
  };
  gc: boolean;
}) {
  const a = aftelling(r.geboortedatum, r.verhuisleeftijd_weken);
  const ras = rasTekst(r.moeder_ras, r.vader_ras) || 'Geen ras ingevuld';
  const genegeerdNu = genegeerdActief(r);
  const archiefOver = ARCHIEF_NA_DAGEN - dagenGeleden(r.aanpassen_genegeerd_op);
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
        ? `Cattery · met stamboom${gc ? ' · gecontroleerd' : ' (opgegeven door verkoper)'}`
        : `Particulier, zonder stamboomlabel${rasZonderStamboom ? (r.stamboom ? ', zonder rasnaam' : ', ras getoond als Huiskat') : ''}`;
  const signalen = [
    !r.in_overzicht ? 'Verkoper koos niet voor het overzicht — staat hier omdat dit het eerste nestje van dit account is. De link werkt al zodra het nestje compleet is; goedkeuren verandert daar niets aan' : '',
    rasZonderStamboom
      ? `Rasnaam zonder volledige stamboom: kopers zien ${r.stamboom ? 'geen ras' : '“Huiskat”'} tot de stamboomgegevens compleet zijn`
      : '',
    onbekendRas.length ? `Onbekend ras ingevuld: ${onbekendRas.join(', ')} (misschien een vachtkleur?)` : '',
    r.soort !== 'vondeling' && !r.moeder_foto ? 'Geen foto van de moeder' : '',
    r.soort === 'eigen' && !r.moeder_ras?.trim()
      ? 'Geen ras ingevuld (alleen “Kittens lijken op” telt niet) — dit nestje verschijnt hierdoor niet in het overzicht'
      : '',
    r.soort !== 'herplaatsing' && r.verhuisleeftijd_weken < VERHUIS_MIN_WEKEN ? `Verhuisleeftijd ${r.verhuisleeftijd_weken} weken` : '',
    i.nestjes > 4 ? `${i.nestjes} nestjes in 12 maanden bij deze verkoper` : '',
    i.fotoNestjes > 0 ? `Dezelfde foto (moeder of kitten) staat ook bij ${i.fotoNestjes} ander${i.fotoNestjes === 1 ? '' : 'e'} nestje${i.fotoNestjes === 1 ? '' : 's'}` : '',
    i.whatsappNestjes ? `Dit WhatsApp-nummer staat ook bij ${i.whatsappNestjes} ander${i.whatsappNestjes === 1 ? '' : 'e'} account${i.whatsappNestjes === 1 ? '' : 's'}` : '',
    r.stamboom && !compleet ? 'Stamboom op Ja, maar organisatie, catterynaam of naam vader ontbreekt' : '',
    ...(r.soort === 'herplaatsing' ? herplaatsingSignalen(r, i) : []),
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
        {r.in_overzicht ? (
          <>Na goedkeuren in het overzicht als: <strong>{label}</strong></>
        ) : (
          // Overzicht staat uit: goedkeuren zet het nestje niet in het overzicht. Zet de verkoper het
          // later aan, dan hoeft het niet opnieuw langs de controle en verschijnt het meteen met dit label.
          <>Na goedkeuren: <strong>niet in het overzicht</strong> (de verkoper heeft dat uit staan). Zet ze het later aan, dan verschijnt het meteen als: <strong>{label}</strong></>
        )}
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
      {genegeerdNu && r.aanpassen_genegeerd_op && (
        <p className="hint">
          Genegeerd sinds {datumNL(new Date(r.aanpassen_genegeerd_op))} · verkoper al {dagen(dagenGeleden(laatsteWijziging(r)))} niets aangepast
          {' '}· gaat {archiefOver > 0 ? `over ${dagen(archiefOver)}` : 'morgen'} vanzelf naar het archief
        </p>
      )}
      <div className="actions" style={{ margin: '6px 0' }}>
        <form action={zetAanpassenGenegeerd}>
          <input type="hidden" name="id" value={r.id} />
          <input type="hidden" name="aan" value={genegeerdNu ? '0' : '1'} />
          <button className="btn ghost klein" type="submit">
            {genegeerdNu ? 'Zet terug in de lijst' : 'Voorlopig negeren (dit komt er toch niet meer)'}
          </button>
        </form>
        {genegeerdNu && (
          <form action={zetArchief}>
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="aan" value="1" />
            <button className="btn ghost klein" type="submit">Naar archief</button>
          </form>
        )}
      </div>

      {i.kittens > 0 && !i.kittensCompleet && (
        <p className="ctl-signalen" style={{ margin: '6px 0 0' }}>
          Let op: de kittens zijn nog niet compleet. Goedkeuren bevestigt alleen de ras/stamboom-claim —
          dit nestje komt pas in het overzicht zodra de verkoper zelf naam, vacht en prijs per kitten invult.
        </p>
      )}
      <div className="actions">
        <a className="btn ghost klein" href={`/n/${r.slug}/voorbeeld`} target="_blank" rel="noopener">Bekijk pagina</a>
        <form action={keurGoed}>
          <input type="hidden" name="id" value={r.id} />
          <button className="btn primary klein" type="submit">
            {i.kittens > 0 && !i.kittensCompleet ? 'Goedkeuren (kittens nog niet compleet)' : 'Goedkeuren'}
          </button>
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


/**
 * Herplaatsing (stap 2, 10 dec 2026): signalen voor Nestje. Geen blokkade, wel iets om even naar te
 * kijken. Prijs of richtbedrag boven HERPLAATSING_PRIJS_SIGNAAL, een kat vanaf een half jaar die niet
 * gecastreerd of gechipt is, veel volwassen katten bij één verkoper, en ontbrekende eerlijke informatie.
 */
function herplaatsingSignalen(
  r: Rij,
  i: { volwassenHerplaatsingen: number; eerlijkMist: boolean; castratieVerwacht: boolean },
): string[] {
  const nieuw = eerlijkVerplicht(r);
  const bedrag = r.prijs_overleg ? r.richtprijs : r.prijs;
  return [
    bedrag != null && Number(bedrag) > HERPLAATSING_PRIJS_SIGNAAL
      ? `💶 ${r.prijs_overleg ? 'Richtbedrag (prijs in overleg)' : 'Prijs'} € ${Number(bedrag)}: boven € ${HERPLAATSING_PRIJS_SIGNAAL}. Lees het verhaal: herplaatsing of verkoop?`
      : '',
    nieuw && r.prijs_overleg && r.richtprijs == null ? 'Prijs in overleg, maar geen richtbedrag ingevuld' : '',
    i.castratieVerwacht && !r.gecastreerd ? '⚠️ Kat vanaf een half jaar, niet gecastreerd of gesteriliseerd (mogelijk een fokdier). Staat er een medische reden bij?' : '',
    i.castratieVerwacht && !r.gechipt ? 'Kat vanaf een half jaar, niet gechipt' : '',
    i.volwassenHerplaatsingen > 3 ? `${i.volwassenHerplaatsingen} herplaatsingen van volwassen katten in 12 maanden bij deze verkoper` : '',
    nieuw && !r.herplaatsing_verhaal?.trim() ? 'Geen verhaal bij de herplaatsing ingevuld' : '',
    redenVerplicht(r) && !r.herplaatsing_reden ? 'Geen reden van herplaatsing gekozen' : '',
    nieuw && i.eerlijkMist ? 'Niet alles ingevuld bij “Wat past bij …” (andere katten, honden, kinderen, hoe in huis)' : '',
  ].filter(Boolean);
}

function Bestand({ url, pad, alt }: { url: string | null; pad: string; alt: string }) {
  if (!url) return <p className="hint">Bestand kon niet worden geladen.</p>;
  return pad.toLowerCase().endsWith('.pdf') ? (
    <a className="chipknop" href={url} target="_blank" rel="noopener noreferrer">Bekijk pdf ↗</a>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} className="ctl-uitslag-foto" />
  );
}

function KaterKaart({
  x,
}: {
  x: {
    k: Dekkater;
    cattery: string | null;
    email: string | null;
    stamboom: string | null;
    testen: { t: TestMetBewijs; url: string | null }[];
  };
}) {
  const { k } = x;
  return (
    <article className="panel ctl-kaart">
      <div className="ctl-kop">
        {k.foto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fotoUrl(k.foto)} alt="" className="ctl-foto" />
        )}
        <div>
          <h3>Dekkater {k.naam} · {k.ras}</h3>
          <p className="hint">
            {x.cattery ? `Cattery ${x.cattery} (gecontroleerd)` : 'Cattery gecontroleerd'}
            {x.email ? ` · ${x.email}` : ''}
          </p>
          <p className="hint">
            Stamboom: {[k.stamboom_organisatie, k.stamboomnummer ? `nr. ${k.stamboomnummer}` : ''].filter(Boolean).join(' · ') || 'niet ingevuld'}
            {k.geboortedatum ? ` · geboren ${datumNL(new Date(k.geboortedatum))}` : ''}
          </p>
        </div>
      </div>

      <h4 style={{ margin: '10px 0 6px' }}>Stamboom</h4>
      {k.stamboom_bewijs ? (
        <div className="ctl-uitslag"><Bestand url={x.stamboom} pad={k.stamboom_bewijs} alt={`Stamboom ${k.naam}`} /></div>
      ) : k.stamboom_bekeken_op ? (
        <p className="hint">✓ Al eerder bekeken.</p>
      ) : (
        <p className="hint">Geen bewijs. Mag (sinds 15 dec): op de pagina staat dan geen vinkje bij de stamboom.</p>
      )}

      <h4 style={{ margin: '10px 0 6px' }}>Testuitslagen</h4>
      {x.testen.length === 0 && <p className="hint">Geen testuitslagen ingevuld.</p>}
      <ul className="ctl-katertesten">
        {x.testen.map(({ t, url }, i) => (
          <li key={`${t.test}-${i}`}>
            <strong>{t.test}</strong>: {t.uitslag}{t.datum ? ` (${t.datum})` : ''}
            {t.status === 'bekeken' ? ' · ✓ al bekeken' : t.bewijs ? '' : ' · geen bewijs (geen vinkje)'}
            {t.bewijs && <div className="ctl-uitslag"><Bestand url={url} pad={t.bewijs} alt={`${t.test} ${k.naam}`} /></div>}
          </li>
        ))}
      </ul>

      {(k.omschrijving || k.voorwaarden) && (
        <p className="hint" style={{ whiteSpace: 'pre-line' }}>
          {[k.omschrijving, k.voorwaarden ? `Voorwaarden: ${k.voorwaarden}` : ''].filter(Boolean).join('\n\n')}
        </p>
      )}

      <div className="actions">
        <form action={keurGoedKater}>
          <input type="hidden" name="id" value={k.id} />
          <button className="btn primary klein" type="submit">✓ Klopt, op de catterypagina</button>
        </form>
      </div>
      <details className="ctl-afkeur">
        <summary>Klopt niet</summary>
        <form action={keurAfKater}>
          <input type="hidden" name="id" value={k.id} />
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

function CatteryKaart({
  x,
}: {
  x: { c: CatteryProfiel; eerder: string | null; profiel: { slug: string; naam: string } | null; email: string | null; url: string | null };
}) {
  const { c } = x;
  return (
    <article className="panel ctl-kaart">
      <h3>Cattery {c.cattery}</h3>
      <p className="hint">
        {x.profiel ? `${x.profiel.naam} · /van/${x.profiel.slug}` : 'Nog geen profiel'}
        {x.email ? ` · ${x.email}` : ''}
      </p>
      <p className="hint">
        {[c.stamboom_organisatie, [c.woonplaats, c.provincie].filter(Boolean).join(', '), c.rassen.join(', ')].filter(Boolean).join(' · ')}
      </p>

      <h4 style={{ margin: '10px 0 6px' }}>Bewijs van inschrijving</h4>
      {c.bewijs ? (
        <div className="ctl-uitslag"><Bestand url={x.url} pad={c.bewijs} alt={`Bewijs cattery ${c.cattery}`} /></div>
      ) : (
        <p className="hint">Niet geüpload (optioneel). Twijfel je? Vraag er dan om via “Aanpassing of bewijs vragen”.</p>
      )}
      {x.eerder && <p className="hint">✓ Bewijs al eerder gezien, als cattery “{x.eerder}”. Bij goedkeuren blijft het label staan.</p>}
      <p className="hint">
        {zoekLinks(c.cattery, c.stamboom_organisatie).map(([t, u], i) => (
          <span key={t}>{i > 0 && ' · '}<a href={u} target="_blank" rel="noopener noreferrer">{t}</a></span>
        ))}
      </p>
      <p className="hint">
        {c.bewijs
          ? 'Klopt de catterynaam op het bewijs, en staat de cattery bij deze vereniging ingeschreven? Dan krijgt de cattery ook het label “Cattery gecontroleerd”.'
          : x.eerder
            ? 'Is dit nog dezelfde cattery?'
            : 'Zonder bewijs komt de cattery wel bij Catteries, maar zonder het label “Cattery gecontroleerd”.'}
      </p>

      <div className="actions">
        <form action={keurGoedCattery}>
          <input type="hidden" name="owner_id" value={c.owner_id} />
          <button className="btn primary klein" type="submit">{c.controle_status === 'goedgekeurd' ? '✓ Bewijs klopt, geef het label' : '✓ Klopt, zet bij Catteries'}</button>
        </form>
      </div>
      <details className="ctl-afkeur">
        <summary>{c.controle_status === 'goedgekeurd' ? 'Bewijs klopt niet' : 'Aanpassing of bewijs vragen'}</summary>
        <form action={keurAfCattery}>
          <input type="hidden" name="owner_id" value={c.owner_id} />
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
