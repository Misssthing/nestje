import type { Metadata } from 'next';
import Link from 'next/link';
import Voet from '@/components/Voet';
import { fotoThumbUrl } from '@/lib/config';
import SlimmeFoto from '@/components/SlimmeFoto';
import { catteryNaam, PROVINCIES, rasDelen } from '@/lib/nest';
import { createPublicClient } from '@/lib/supabase/public';

export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ zoek?: string; ras?: string; provincie?: string; gecontroleerd?: string; dekkater?: string }> };

type Cattery = {
  slug: string | null; link: string; profiel: boolean; naam: string | null; intro: string | null; sinds_jaar: number | null; rassen_tekst: string | null;
  vereniging: string | null; cattery: string; organisatie: string | null; provincie: string | null; woonplaats: string | null;
  rassen: string[] | null; foto: string | null; lopend: number; lid_sinds: string | null; gecontroleerd: boolean;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { zoek, ras, provincie, gecontroleerd, dekkater } = await searchParams;
  return {
    title: 'Catteries met stamboom',
    description:
      'Catteries op Nestje: fokkers met stamboom, aangesloten bij een vereniging. Bekijk hun nestjes en lees wie ze zijn.',
    alternates: { canonical: '/catteries' },
    robots: zoek || ras || provincie || gecontroleerd || dekkater ? { index: false, follow: true } : { index: true, follow: true },
    // Plaatje bij het delen van de link (WhatsApp, Facebook).
    openGraph: {
      title: 'Catteries met stamboom | Nestje · kattenverzorging.com',
      description: 'Catteries op Nestje: fokkers met stamboom, aangesloten bij een vereniging. Bekijk hun nestjes en lees wie ze zijn.',
      type: 'website', locale: 'nl_NL', siteName: 'Nestje van kattenverzorging.com', url: '/catteries',
      images: [{ url: '/catteries-header.jpg', width: 1600, height: 900, alt: 'Catteries op Nestje' }],
    },
  };
}

const organisatieKort = (o: string | null) => (o && o !== 'Anders' ? o.replace(/ \(.*\)$/, '') : null);

export default async function Catteries({ searchParams }: Props) {
  const sp = await searchParams;
  const zoekterm = (sp.zoek ?? '').trim().slice(0, 60);
  const provincie = sp.provincie && (PROVINCIES as readonly string[]).includes(sp.provincie) ? sp.provincie : '';
  const rasGekozen = (sp.ras ?? '').slice(0, 60);
  const alleenGecontroleerd = sp.gecontroleerd === '1';
  const alleenDekkater = sp.dekkater === '1';

  const db = createPublicClient();
  const [{ data }, { data: katerRijen }] = await Promise.all([
    db
      .from('openbare_catteries')
      .select('*')
      .order('gecontroleerd', { ascending: false })
      .order('lopend', { ascending: false })
      .order('cattery')
      .returns<Cattery[]>(),
    // Goedgekeurde dekkaters van gecontroleerde catteries (de view regelt dat). Ze staan niet los in een
    // overzicht: hier alleen als label bij de cattery, met een link naar de catterypagina.
    db.from('openbare_dekkaters').select('profiel_slug, naam, ras').returns<{ profiel_slug: string; naam: string; ras: string }[]>(),
  ]);
  const katersPer = new Map<string, { naam: string; ras: string }[]>();
  for (const k of katerRijen ?? []) katersPer.set(k.profiel_slug, [...(katersPer.get(k.profiel_slug) ?? []), k]);
  const alle = (data ?? []).map((c) => {
    const katers = c.slug ? katersPer.get(c.slug) ?? [] : [];
    return {
      ...c,
      katers,
      // Ook het ras van een dekkater telt mee, zodat je op ras kunt zoeken naar een kater.
      rassenNetjes: [...new Set([...(c.rassen ?? []).flatMap((r) => rasDelen(r)), ...katers.map((k) => k.ras)])],
    };
  });
  const rassenKeuze = [...new Set(alle.flatMap((c) => c.rassenNetjes))].sort((a, b) => a.localeCompare(b, 'nl'));
  const zoekLower = zoekterm.toLowerCase();
  const lijst = alle.filter(
    (c) =>
      (!alleenGecontroleerd || c.gecontroleerd) &&
      (!alleenDekkater || c.katers.length > 0) &&
      (!provincie || c.provincie === provincie) &&
      (!rasGekozen ||
        (alleenDekkater
          ? c.katers.some((k) => k.ras.toLowerCase() === rasGekozen.toLowerCase())
          : c.rassenNetjes.some((r) => r.toLowerCase() === rasGekozen.toLowerCase()))) &&
      (!zoekLower ||
        catteryNaam(c.cattery).toLowerCase().includes(zoekLower) ||
        c.cattery.toLowerCase().includes(zoekLower) ||
        (c.naam ?? '').toLowerCase().includes(zoekLower) ||
        (c.woonplaats ?? '').toLowerCase().includes(zoekLower)),
  );

  return (
    <main className="wrap breed">
      {/* Fotokop: links de tekst, rechts de kittens. De foto heeft een witte achtergrond en loopt
          naadloos over in de witte kaart (ook in donkere modus blijft de kaart wit, anders valt de foto op). */}
      <section className="cat-hero">
        <div className="cat-hero-tekst">
          <h1>Catteries</h1>
          <p>Fokkers met stamboom, aangesloten bij een rasvereniging. Bekijk hun rassen, hun nestjes en waar ze wonen.</p>
        </div>
        <picture>
          <source media="(max-width: 700px)" srcSet="/catteries-header-800.jpg" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/catteries-header.jpg" alt="Vier Britse korthaar kittens op een rij" width={1600} height={900} fetchPriority="high" />
        </picture>
      </section>

      <section className="vertrouwen-balk" aria-label="Zo werkt het bij catteries">
        <div className="vertrouwen-item">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l7 3v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          <div>
            <strong>Cattery gecontroleerd</strong>
            <span>Nestje heeft het bewijs van inschrijving bij de rasvereniging gezien. Zonder dit label staat wat de fokker zelf opgaf.</span>
          </div>
        </div>
        <div className="vertrouwen-item">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3h9l3 3v15H6z" />
            <path d="M9 10h6M9 14h6M9 18h4" />
          </svg>
          <div>
            <strong>Stamboom en testen</strong>
            <span>Per nestje zie je de ouders, de stamboom en de gezondheidstesten</span>
          </div>
        </div>
        <div className="vertrouwen-item">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 11l9-7 9 7" />
            <path d="M5 10v10h14V10" />
            <path d="M10 20v-6h4v6" />
          </svg>
          <div>
            <strong>Kom altijd eerst kijken</strong>
            <span>Bij de kittens én hun moeder, en vraag naar de stamboompapieren</span>
          </div>
        </div>
      </section>

      <div className="cat-kop">
        <form className="cat-filters panel" method="get" action="/catteries">
          <label className="veld">
            <span>Naam of woonplaats</span>
            <input type="text" name="zoek" defaultValue={zoekterm} placeholder="Bijv. Mistinguett of Capelle" maxLength={60} />
          </label>
          <label className="veld">
            <span>Ras</span>
            <select name="ras" defaultValue={rasGekozen}>
              <option value="">Alle rassen</option>
              {rassenKeuze.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <label className="veld">
            <span>Provincie</span>
            <select name="provincie" defaultValue={provincie}>
              <option value="">Heel Nederland en België</option>
              {PROVINCIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <button className="btn primary klein" type="submit">Toon</button>
          {/* Vinkjes op een eigen rij onder de velden: zo blijven de velden en de knop op één lijn. */}
          <div className="cat-vinken">
            <label className="vink cat-vink">
              <input type="checkbox" name="gecontroleerd" value="1" defaultChecked={alleenGecontroleerd} />
              <span>Alleen cattery gecontroleerd</span>
            </label>
            <label className="vink cat-vink">
              <input type="checkbox" name="dekkater" value="1" defaultChecked={alleenDekkater} />
              <span>Met dekkater</span>
            </label>
          </div>
        </form>
      </div>

      <p className="aantal">{lijst.length === 1 ? '1 cattery' : `${lijst.length} catteries`}</p>

      {lijst.length ? (
        <div className="cat-grid">
          {lijst.map((c) => {
            const org = organisatieKort(c.organisatie ?? c.vereniging);
            const rassen = c.rassen_tekst?.trim() || c.rassenNetjes.join(', ');
            return (
              <Link key={c.link} href={alleenDekkater && c.katers.length ? `${c.link}#dekkaters` : c.link} className="ckaart">
                {c.foto ? (
                  <SlimmeFoto src={fotoThumbUrl(c.foto)} alt={`Een kat van ${catteryNaam(c.cattery)}`} loading="lazy" />
                ) : (
                  // Geen foto (bijv. een cattery zonder nestje): neutrale afbeelding van Nestje, geen ras.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src="/cattery-standaard.svg" alt="" loading="lazy" />
                )}
                <span className="ckaart-tekst">
                  <span className="nkaart-label vrij">{c.lopend > 0 ? `${c.lopend} ${c.lopend === 1 ? 'nestje' : 'nestjes'} nu` : 'Geen nestje op dit moment'}</span>
                  <strong>{catteryNaam(c.cattery)}</strong>
                  {rassen && <span>{rassen}</span>}
                  <span>
                    {[c.woonplaats, c.provincie].filter(Boolean).join(', ')}
                    {c.sinds_jaar ? ` · fokt sinds ${c.sinds_jaar}` : ''}
                  </span>
                  <span className="ckaart-chips">
                    {c.gecontroleerd && <span className="chip vrij">Cattery gecontroleerd</span>}
                    {c.katers.length > 0 && (
                      <span className="chip">
                        {c.katers.length === 1 ? `Dekkater: ${c.katers[0].naam}` : `${c.katers.length} dekkaters`}
                      </span>
                    )}
                    {org && <span className="chip verkoper">{org}</span>}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="hint">Geen catteries gevonden met deze keuze. Probeer een andere naam, ras of provincie.</p>
      )}

      <section className="panel" style={{ marginTop: 28 }}>
        <h2>Ben je zelf fokker?</h2>
        <p className="hint" style={{ marginTop: -4, marginBottom: 12 }}>
          Plaats gratis je kittens op Nestje. Met volledige stamboomgegevens kom je vanzelf op deze lijst. Met een profielpagina vertel je kopers ook wie je bent.
        </p>
        <Link className="btn primary" href="/verkopen">Plaats gratis je kittens</Link>
      </section>

      <Voet />
    </main>
  );
}
