import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import KopieerLink from '@/components/KopieerLink';
import ProfielBewerkIcoon from '@/components/ProfielBewerkIcoon';
import SocialIcoon from '@/components/SocialIcoon';
import Voet from '@/components/Voet';
import { CONFIG, fotoUrl, metUtm } from '@/lib/config';
import { katerLeeftijd, type OpenbareDekkater } from '@/lib/dekkaters';
import { aantalKittens, aftelling, catteryNaam, dagen, GOEDE_UITSLAG, rasDelen } from '@/lib/nest';
import { landingVoor } from '@/lib/landing';
import { createPublicClient } from '@/lib/supabase/public';
import { RASLIJST_RASSEN } from '@/lib/wachtlijst/rassen';
import type { ProfielNest } from '@/lib/types';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

const haalProfiel = cache(async (slug: string) => {
  if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(slug)) return null;
  const supabase = createPublicClient();
  const { data: profiel } = await supabase
    .from('openbare_profielen')
    .select('slug, naam, foto, intro, website, facebook, instagram')
    .eq('slug', slug)
    .maybeSingle<{
      slug: string;
      naam: string;
      foto: string | null;
      intro: string | null;
      website: string | null;
      facebook: string | null;
      instagram: string | null;
    }>();
  if (!profiel) return null;

  const { data: extra } = await supabase
    .from('openbare_profiel_extra')
    .select('sinds_jaar, rassen, vereniging')
    .eq('slug', slug)
    .maybeSingle<{ sinds_jaar: number | null; rassen: string | null; vereniging: string | null }>();

  const { data: nesten } = await supabase
    .from('openbare_profiel_nesten')
    .select('*')
    .eq('profiel_slug', slug)
    .eq('afgerond', false)
    .order('geboortedatum', { ascending: false })
    .returns<ProfielNest[]>();

  // Cattery: uit de nestjes van deze verkoper (ook afgeronde) met complete stamboomgegevens
  const { data: alle } = await supabase.from('openbare_profiel_nesten').select('slug').eq('profiel_slug', slug);
  const slugs = (alle ?? []).map((n: { slug: string }) => n.slug);
  const { data: stamboomNesten } = slugs.length
    ? await supabase
        .from('openbare_nesten')
        .select('cattery, stamboom_organisatie, moeder_ras, vader_ras, stamboom, geboortedatum')
        .in('slug', slugs)
        .eq('stamboom', true)
        .order('geboortedatum', { ascending: false })
    : { data: [] };
  const rijen = (stamboomNesten ?? []) as {
    cattery: string | null; stamboom_organisatie: string | null; moeder_ras: string | null; vader_ras: string | null;
  }[];
  // Staat deze verkoper bij Catteries? Bij een cattery zonder nestje (goedgekeurd catteryprofiel, zie lib/cattery)
  // komen naam, vereniging en rassen alleen hiervandaan.
  const { data: cc } = await supabase
    .from('openbare_catteries')
    .select('gecontroleerd, cattery, organisatie, rassen, foto, woonplaats, provincie')
    .eq('slug', slug)
    .maybeSingle<{
      gecontroleerd: boolean; cattery: string; organisatie: string | null; rassen: string[] | null;
      foto: string | null; woonplaats: string | null; provincie: string | null;
    }>();
  const cattery = rijen.length
    ? {
        naam: rijen[0].cattery,
        organisatie: rijen[0].stamboom_organisatie?.replace(/ \(.*\)$/, '') ?? null,
        rassen: [...new Set(rijen.flatMap((r) => [...rasDelen(r.moeder_ras), ...rasDelen(r.vader_ras)]))],
      }
    : cc
      ? {
          naam: cc.cattery.replace(/^cattery\s+/i, ''),
          organisatie: cc.organisatie?.replace(/ \(.*\)$/, '') ?? null,
          rassen: [...new Set((cc.rassen ?? []).flatMap((r) => rasDelen(r)))],
        }
      : null;
  // Dekkaters: alleen goedgekeurde, van een gecontroleerde cattery (dat regelt de view zelf).
  const { data: katers } = await supabase
    .from('openbare_dekkaters')
    .select('*')
    .eq('profiel_slug', slug)
    .order('aangemaakt_op')
    .returns<OpenbareDekkater[]>();
  return {
    profiel,
    extra,
    cattery: cattery
      ? {
          ...cattery,
          gecontroleerd: Boolean(cc?.gecontroleerd),
          foto: cc?.foto ?? null,
          plaats: [cc?.woonplaats, cc?.provincie].filter(Boolean).join(', '),
        }
      : null,
    nesten: nesten ?? [],
    katers: katers ?? [],
  };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await haalProfiel(slug);
  if (!data) return { title: 'Pagina niet gevonden', robots: { index: false } };
  // Catteries (fokkers met stamboom) staan in de sitemap en mogen gevonden worden op hun naam.
  // Profielen van hobbyverkopers blijven buiten Google.
  const { cattery } = data;
  const rassen = cattery?.rassen.length ? cattery.rassen.join(', ') : '';
  const titel = cattery
    ? `${data.profiel.naam}${rassen ? ` · ${rassen} kittens` : ''}`
    : `Nestjes van ${data.profiel.naam}`;
  const aantal = data.nesten.length
    ? `${data.nesten.length} ${data.nesten.length === 1 ? 'nestje' : 'nestjes'} kittens. Bekijk wie er nog vrij is.`
    : 'Op dit moment geen nestjes.';
  const beschrijving = cattery
    ? `${rassen ? `${rassen} kittens met stamboom van ${data.profiel.naam}. ` : ''}${aantal}`
    : aantal;
  return {
    title: titel,
    description: beschrijving,
    alternates: { canonical: `/van/${slug}` },
    robots: cattery ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title: titel, description: beschrijving, type: 'website', locale: 'nl_NL', siteName: 'Nestje van kattenverzorging.com', url: `/van/${slug}` },
  };
}

export default async function ProfielPagina({ params }: Props) {
  const { slug } = await params;
  const data = await haalProfiel(slug);
  if (!data) notFound();
  const { profiel, extra, cattery, nesten, katers } = data;
  const feiten = [
    extra?.sinds_jaar ? `Fokt sinds ${extra.sinds_jaar}` : '',
    extra?.rassen ?? '',
    extra?.vereniging && extra.vereniging !== 'Anders' ? `Aangesloten bij ${extra.vereniging.replace(/ \(.*\)$/, '')}` : '',
  ].filter(Boolean);

  const heeftLinks = Boolean(profiel.website || profiel.facebook || profiel.instagram);
  const links = (
          <div className="profiel-links">
              {profiel.facebook && (
                <a
                  href={profiel.facebook}
                  target="_blank"
                  rel="nofollow ugc noopener noreferrer"
                  aria-label={`Facebook-pagina van ${profiel.naam} (opent in een nieuw tabblad)`}
                >
                  <SocialIcoon soort="facebook" />
                  <span>Facebook</span>
                </a>
              )}
              {profiel.instagram && (
                <a
                  href={profiel.instagram}
                  target="_blank"
                  rel="nofollow ugc noopener noreferrer"
                  aria-label={`Instagram van ${profiel.naam} (opent in een nieuw tabblad)`}
                >
                  <SocialIcoon soort="instagram" />
                  <span>Instagram</span>
                </a>
              )}
              {profiel.website && (
                <a
                  href={profiel.website}
                  target="_blank"
                  rel="nofollow ugc noopener noreferrer"
                  aria-label={`Website van ${profiel.naam} (opent in een nieuw tabblad)`}
                >
                  <SocialIcoon soort="website" />
                  <span>Website</span>
                </a>
              )}
            </div>
  );

  if (cattery) {
    // Alleen kijken óf er een nummer is; het nummer zelf komt nooit in de pagina (de knop gaat via /van/<slug>/whatsapp).
    const { data: wa } = await createPublicClient()
      .rpc('whatsapp_cattery', { p_slug: profiel.slug })
      .maybeSingle<{ nummer: string | null }>();
    return (
      <CatteryPagina
        profiel={profiel}
        cattery={cattery}
        nesten={nesten}
        katers={katers}
        sinds={extra?.sinds_jaar ?? null}
        links={heeftLinks ? links : null}
        whatsapp={Boolean(wa?.nummer)}
      />
    );
  }

  return (
    <main className="wrap">
      <div className="bar">
        {/* Catteries hebben hun eigen opbouw (CatteryPagina); hier is "Kittens" het overzicht waar deze verkoper in voorkomt. */}
        <Link href="/kittens" className="brand">← Kittens</Link>
        <KopieerLink url={`${CONFIG.siteUrl}/van/${profiel.slug}`} className="btn ghost klein" />
      </div>

      <section className="hero">
        <div className="profiel-kop">
          {profiel.foto && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="profiel-foto" src={fotoUrl(profiel.foto)} alt="" />
          )}
          <h1>{profiel.naam}</h1>
          <ProfielBewerkIcoon slug={profiel.slug} />
        </div>
        {feiten.length > 0 && <p className="profiel-feiten">{feiten.join(' · ')}</p>}
        {profiel.intro && <p className="profiel-intro">{profiel.intro}</p>}
        {heeftLinks && (
          <div className="profiel-links-blok">
            <p className="profiel-links-kop">Meer van {profiel.naam}</p>
            {links}
          </div>
        )}
      </section>

      {nesten.length ? (
        <div className="lijst" style={{ marginTop: 18 }}>
          {nesten.map((n) => {
            const a = aftelling(n.geboortedatum, n.verhuisleeftijd_weken);
            return (
              <Link key={n.slug} href={`/n/${n.slug}`} className="pnest">
                {n.foto ? (
                  <img className="pnest-foto" src={fotoUrl(n.foto)} alt={`Het nestje van ${n.moeder_naam}`} loading="lazy" />
                ) : (
                  <span className="pnest-foto" aria-hidden="true" />
                )}
                <div>
                  <strong>Het nestje van {n.moeder_naam}</strong>
                  <span>
                    {a.verwacht ? 'Verwacht nestje' : aantalKittens(n.kittens)}
                    {n.woonplaats ? ` in ${n.woonplaats}` : ''}
                  </span>
                  {a.verwacht ? (
                    <span className="chip optie">Verwacht over {dagen(a.dagenTotGeboorte)}</span>
                  ) : (
                    <span className={`chip ${n.vrij > 0 ? 'vrij' : 'gereserveerd'}`}>
                      {n.vrij > 0 ? `${n.vrij} vrij` : 'Geen kittens vrij'}
                      {a.wekenTeGaan > 0 ? ` · nog ${a.wekenTeGaan} wk` : ' · mag verhuizen'}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="hint" style={{ marginTop: 18 }}>Er zijn op dit moment geen nestjes. Kijk later nog eens.</p>
      )}

      <Dekkaters katers={katers} slug={profiel.slug} />

      <Link className="gemaakt-met" href="/login">
        <span>Ook een nestpagina voor jouw kittens?</span>
        <strong>Gemaakt met Nestje</strong>
      </Link>

      <Voet />
    </main>
  );
}

function Dekkaters({ katers, slug }: { katers: OpenbareDekkater[]; slug: string }) {
  if (!katers.length) return null;
  return (
        <section id="dekkaters" className="dekkaters-sectie" aria-labelledby="dekkaters-kop">
          <h2 id="dekkaters-kop" className="kop2">Dekkaters</h2>
          <p className="hint">
            Alleen voor fokkers met een poes met stamboom. Waar &ldquo;✓ bekeken&rdquo; staat, heeft Nestje het bewijs
            gezien.
          </p>
          <div className="lijst">
            {katers.map((k) => (
              <article key={k.id} className="panel dekkater">
                {k.foto && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="dekkater-foto" src={fotoUrl(k.foto)} alt={`${k.naam}, ${k.ras}`} loading="lazy" />
                )}
                <div className="dekkater-tekst">
                  <h3>{k.naam}</h3>
                  <p className="kmeta">
                    {[k.ras, k.kleur, katerLeeftijd(k.geboortedatum)].filter(Boolean).join(' · ')}
                  </p>
                  <p className="dekkater-chips">
                    {k.stamboom_bekeken && <span className="chip vrij">✓ Stamboom bekeken door Nestje</span>}
                    {k.stamboom_organisatie && <span className="chip">{k.stamboom_organisatie.replace(/ \(.*\)$/, '')}</span>}
                  </p>
                  {k.testen.length > 0 && (
                    <ul className="dekkater-testen">
                      {k.testen.map((t, i) => (
                        <li key={`${t.test}-${i}`}>
                          <strong>{t.test}</strong>: {t.uitslag}
                          {t.datum ? ` (${t.datum.slice(0, 4)})` : ''}
                          {t.bekeken && <span className={`teststand ${GOEDE_UITSLAG.includes(t.uitslag) ? 'bekeken' : ''}`}> ✓ bekeken</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                  {k.omschrijving && <p className="komschrijving">{k.omschrijving}</p>}
                  {k.voorwaarden && (
                    <p className="komschrijving"><strong>Voorwaarden:</strong> {k.voorwaarden}</p>
                  )}
                  {k.whatsapp ? (
                    <a className="btn primary klein" href={`/van/${slug}/dekkater/${k.id}`} rel="nofollow">
                      Vraag naar {k.naam} via WhatsApp
                    </a>
                  ) : (
                    <p className="hint">Interesse? Neem contact op via de links hierboven.</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
  );
}

type Cattery = NonNullable<Awaited<ReturnType<typeof haalProfiel>>>['cattery'] & {};
type ProfielData = NonNullable<Awaited<ReturnType<typeof haalProfiel>>>['profiel'];

/**
 * Pagina van een cattery (fokker met stamboom): eerst beeld en de kern, dan het verhaal, dan wat er nu is.
 * Hobbyverkopers zonder stamboom houden de eenvoudige opbouw hierboven.
 */
function CatteryPagina({
  profiel,
  cattery,
  nesten,
  katers,
  sinds,
  links,
  whatsapp,
}: {
  profiel: ProfielData;
  cattery: Cattery;
  nesten: ProfielNest[];
  katers: OpenbareDekkater[];
  sinds: number | null;
  links: React.ReactNode;
  /** Is er een WhatsApp-nummer (eigen catterynummer of dat van het nieuwste nestje)? */
  whatsapp: boolean;
}) {
  const titel = cattery.naam ? catteryNaam(cattery.naam) : profiel.naam;
  // Heet het profiel anders dan de cattery (bijv. de naam van de fokker zelf)? Dan tonen we die eronder.
  const door = cattery.naam && !profiel.naam.toLowerCase().includes(cattery.naam.toLowerCase()) ? profiel.naam : null;
  const banner = cattery.foto ? fotoUrl(cattery.foto) : nesten.find((n) => n.foto)?.foto ? fotoUrl(nesten.find((n) => n.foto)!.foto!) : '/cattery-standaard.svg';
  const organisatie = cattery.organisatie && cattery.organisatie !== 'Anders' ? cattery.organisatie : null;
  // Eén regel met de feiten als lopende tekst, geen losse labels: zo blijven de knoppen de enige "knoppen" in de kop.
  const kern = [cattery.plaats, sinds ? `fokt sinds ${sinds}` : '', 'met stamboom', organisatie ? `lid van ${organisatie}` : '']
    .filter(Boolean)
    .join(' · ');
  const wachtRassen = cattery.rassen.filter((r) => RASLIJST_RASSEN.includes(r)).slice(0, 3);

  return (
    <main className="wrap">
      <div className="bar">
        <Link href="/catteries" className="brand">← Catteries</Link>
        <KopieerLink url={`${CONFIG.siteUrl}/van/${profiel.slug}`} className="btn ghost klein" />
      </div>

      <section className="ckop">
        <div className="ckop-banner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={banner} alt="" />
        </div>
        <div className="ckop-body">
          {profiel.foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="ckop-logo" src={fotoUrl(profiel.foto)} alt={`Logo van ${titel}`} />
          ) : (
            <span className="ckop-logo leeg" aria-hidden="true">{(cattery.naam ?? profiel.naam).charAt(0).toUpperCase()}</span>
          )}
          <div className="ckop-naam">
            <h1>{titel}</h1>
            <ProfielBewerkIcoon slug={profiel.slug} />
          </div>
          {door && <p className="ckop-door">door {door}</p>}
          {kern && <p className="ckop-kern">{kern.charAt(0).toUpperCase() + kern.slice(1)}</p>}
          {cattery.rassen.length > 0 && (
            <p className="ckop-rassen">
              {/* Klik op een ras: alle beschikbare nestjes van dat ras op Nestje (vaste raspagina als die er is). */}
              Fokt{' '}
              {cattery.rassen.map((r, i) => {
                const l = landingVoor('ras', r);
                const tussen = i === 0 ? '' : i === cattery.rassen.length - 1 ? ' en ' : ', ';
                return (
                  <span key={r}>
                    {tussen}
                    <Link className="ckop-ras" href={l ? `/kittens/${l.slug}` : `/kittens?ras=${encodeURIComponent(r)}`} title={`Alle nestjes ${r} op Nestje`}>
                      {r}
                    </Link>
                  </span>
                );
              })}
            </p>
          )}
          {cattery.gecontroleerd && (
            <p className="ckop-labels">
              <span className="chip vrij">✓ Cattery gecontroleerd</span>
            </p>
          )}
          {/* Contact bovenaan: zonder deze knop kon een koper de cattery alleen via een nestje bereiken. */}
          {/* Altijd een manier om contact op te nemen: een bericht via Nestje werkt ook zonder WhatsApp-nummer. */}
          <div className="ckop-contact">
            <div className="ckop-knoppen">
              {whatsapp && (
                <a className="btn primary klein" href={`/van/${profiel.slug}/whatsapp`} rel="nofollow" aria-label={`Stuur ${titel} een WhatsApp`}>
                  Stuur een WhatsApp
                </a>
              )}
              <Link className={`btn ${whatsapp ? 'ghost' : 'primary'} klein`} href={`/van/${profiel.slug}/bericht`} rel="nofollow" aria-label={`Stuur ${titel} een bericht`}>
                Stuur een bericht
              </Link>
            </div>
            {/* Website en sociale links in dezelfde rij, kleiner dan de contactknoppen. */}
            {links}
          </div>
        </div>
      </section>

      {profiel.intro && (
        <section className="cover" aria-labelledby="over-kop">
          <h2 id="over-kop" className="kop2">Over ons</h2>
          <p className="cover-tekst">{profiel.intro}</p>
        </section>
      )}

      {nesten.length ? (
        <section aria-labelledby="nu-kop">
          <h2 id="nu-kop" className="kop2">Nu beschikbaar</h2>
          <div className="cnesten">
            {nesten.map((n) => {
              const a = aftelling(n.geboortedatum, n.verhuisleeftijd_weken);
              return (
                <Link key={n.slug} href={`/n/${n.slug}`} className="cnest">
                  {n.foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={fotoUrl(n.foto)} alt={`Het nestje van ${n.moeder_naam}`} loading="lazy" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src="/cattery-standaard.svg" alt="" loading="lazy" />
                  )}
                  <div className="cnest-tekst">
                    <strong>Het nestje van {n.moeder_naam}</strong>
                    <span>
                      {a.verwacht ? 'Verwacht nestje' : aantalKittens(n.kittens)}
                      {n.woonplaats ? ` in ${n.woonplaats}` : ''}
                    </span>
                    {a.verwacht ? (
                      <span className="chip optie">Verwacht over {dagen(a.dagenTotGeboorte)}</span>
                    ) : (
                      <span className={`chip ${n.vrij > 0 ? 'vrij' : 'gereserveerd'}`}>
                        {n.vrij > 0 ? `${n.vrij} vrij` : 'Geen kittens vrij'}
                        {a.wekenTeGaan > 0 ? ` · nog ${a.wekenTeGaan} wk` : ' · mag verhuizen'}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : (
        <section aria-labelledby="nu-kop">
          <h2 id="nu-kop" className="kop2">Nu beschikbaar</h2>
          <div className="panel">
            <p style={{ marginTop: 0 }}>Er zijn op dit moment geen kittens bij {titel}.</p>
            {wachtRassen.length > 0 && (
              <>
                <p className="hint" style={{ marginTop: -4, marginBottom: 12 }}>
                  Krijg een mail zodra er op Nestje een nieuw nestje met stamboom bij komt van{' '}
                  {wachtRassen.length === 1 ? 'dit ras' : 'een van deze rassen'}.
                </p>
                <div className="actions">
                  {wachtRassen.map((r) => (
                    <Link key={r} className="btn ghost" href={`/wachtlijst/ras?ras=${encodeURIComponent(r)}`}>
                      Mail me bij een nieuw nestje {r}
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      <Dekkaters katers={katers} slug={profiel.slug} />

      <section className="cvertrouwen" aria-labelledby="vertrouwen-kop">
        <h2 id="vertrouwen-kop">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/nestje-icoon.png" alt="" width={28} height={28} /> Gecontroleerd door Nestje
        </h2>
        <ul>
          {/* Alleen beweren wat Nestje echt nakijkt: het bewijs van inschrijving bij de vereniging, en
              elk nestje vóór plaatsing. De stamboomgegevens zelf worden niet bij een stamboekhouder gecontroleerd. */}
          {cattery.gecontroleerd && (
            <li>Bewijs van inschrijving{organisatie ? ` bij ${organisatie}` : ' bij de vereniging'} bekeken</li>
          )}
          <li>Elk nestje wordt bekeken voordat het online komt</li>
        </ul>
        <Link href="/huisregels">Zo werkt de controle van Nestje →</Link>
      </section>

      <Link className="gemaakt-met" href="/login">
        <span>Ook een catterypagina op Nestje?</span>
        <strong>Gemaakt met Nestje</strong>
      </Link>

      <Voet />
    </main>
  );
}
