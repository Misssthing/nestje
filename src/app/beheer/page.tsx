import { nestjeBijCatteries, type CatteryProfiel } from '@/lib/cattery';
import CatteryBlok from './CatteryBlok';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/controle';
import { controleLijsten } from '@/lib/controleLijst';
import { aantalDieren, aantalKittens, aftelling, dagen, datumNL, isKatHerplaatsing, nestTitel, STATUS_LABEL } from '@/lib/nest';
import { createClient } from '@/lib/supabase/server';
import type { Nest, Profiel, Status } from '@/lib/types';
import { adminClient } from '@/lib/wachtlijst/server';
import AppIcoonTip from '@/components/AppIcoonTip';
import SlimmeFoto from '@/components/SlimmeFoto';
import { fotoThumbUrl } from '@/lib/config';
import EersteKeer from './EersteKeer';
import ProfielPaneel from './ProfielPaneel';

export const metadata: Metadata = { title: 'Je nestjes', robots: { index: false } };
export const dynamic = 'force-dynamic';

type NestRij = Nest & {
  aangemaakt_op: string;
  afgerond: boolean;
  kittens: { status: Status; volgorde: number; kitten_photos: { storage_path: string; volgorde: number }[] }[];
  nest_photos: { storage_path: string; volgorde: number }[];
};

const opVolgorde = <T extends { volgorde: number }>(rijen: T[]) => [...rijen].sort((a, b) => a.volgorde - b.volgorde);

/**
 * Eerste nestfoto (laagste volgorde), voor het duimnageltje in het overzicht. Een herplaatsing heeft meestal
 * geen nestfoto: dan de eerste foto van de kat zelf.
 */
function coverFoto(n: NestRij): string | null {
  const nestfoto = opVolgorde(n.nest_photos)[0]?.storage_path;
  if (nestfoto || n.soort !== 'herplaatsing') return nestfoto ?? null;
  return opVolgorde(n.kittens).flatMap((k) => opVolgorde(k.kitten_photos))[0]?.storage_path ?? null;
}

/** Korte stand voor het overzicht, zodat de verkoper ziet wat er met zijn nestje aan de hand is. */
function overzichtLabel(n: NestRij) {
  if (!n.in_overzicht) return { tekst: 'Niet in het overzicht · aanzetten bij Gegevens', aan: false };
  if (n.controle_status === 'aanpassen') return { tekst: '! Aanpassen nodig voor het overzicht', aan: false };
  if (n.controle_status === 'wacht') return { tekst: 'In controle voor het overzicht', aan: false };
  return { tekst: '✓ In het overzicht', aan: true };
}

/** Aantal geüploade testuitslagen dat nog op de beheerder wacht. */
async function aantalUitslagen() {
  const db = adminClient();
  // Als tekst: van een gewone array maakt supabase-js {[object Object]}, en dat is geen geldige json.
  const wacht = JSON.stringify([{ status: 'wacht' }]);
  const [m, v] = await Promise.all([
    db.from('nests').select('id', { count: 'exact', head: true }).contains('moeder_testen', wacht),
    db.from('nests').select('id', { count: 'exact', head: true }).contains('vader_testen', wacht),
  ]);
  return (m.count ?? 0) + (v.count ?? 0);
}

export default async function Overzicht() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data } = await supabase
    .from('nests')
    .select('*, kittens(status, volgorde, kitten_photos(storage_path, volgorde)), nest_photos(storage_path, volgorde)')
    .is('verwijderd_op', null)
    .order('afgerond')
    .order('aangemaakt_op', { ascending: false })
    .returns<NestRij[]>();
  const nesten = data ?? [];
  // Gecontroleerde cattery? Dan kan deze verkoper ook dekkaters op de catterypagina zetten.
  const { data: magDekkaters } = await supabase.rpc('nestje_mag_dekkaters');
  const { data: profiel } = await supabase
    .from('profielen')
    .select('owner_id, slug, naam, foto, intro, zichtbaar, over_jou_ingevuld, website, facebook, instagram, sinds_jaar, rassen, vereniging')
    .maybeSingle<Profiel>();

  // Alleen voor de beheerder: hoeveel nestjes wachten op controle. Zelfde regels als de controlepagina
  // (controleLijsten) — anders klopt dit aantal niet met wat daar te zien is, en
  // lijkt het of er nestjes zoekraken terwijl ze alleen nog geen moederfoto hebben of bewust genegeerd zijn.
  const admin = isAdmin(user.email);
  let teControleren = 0;
  if (admin) {
    teControleren = (await controleLijsten(adminClient())).wachtend.length;
  }
  const uitslagen = admin ? await aantalUitslagen() : 0;
  const { count: nieuwsbriefAantal } = admin
    ? await adminClient()
        .from('nieuwsbrief').select('id', { count: 'exact', head: true })
        .not('bevestigd_op', 'is', null).is('afgemeld_op', null)
    : { count: 0 };

  // Catteryprofiel zonder nestje (zie lib/cattery): dan wél het gewone beheer, met de cattery erin.
  const { data: catteryProfiel } = await supabase.from('cattery_profielen').select('*').maybeSingle<CatteryProfiel>();

  const viaNestje = nesten.some(nestjeBijCatteries);
  // Wel een nestje met stamboom, nog geen catteryprofiel: dan wijzen we de weg (het formulier is al ingevuld).
  const nodigCatteryUit =
    !catteryProfiel && nesten.some((n) => n.soort === 'eigen' && n.stamboom === true && n.cattery?.trim() && n.stamboom_organisatie?.trim());

  // Alleen een herplaatsing: dat kan een particulier zijn, maar ook een cattery. Dan één rustige regel als vraag.
  const vraagCattery = !catteryProfiel && !nodigCatteryUit && nesten.some((n) => n.soort === 'herplaatsing');

  if (!nesten.length && !admin && !catteryProfiel) return <EersteKeer profiel={profiel ?? null} />;

  return (
    <main className="wrap breed">
      <div className="bar">
        <span className="brand">Nestje</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link className="btn ghost klein" href="/kittens">Alle kittens</Link>
          <a className="btn ghost klein" href="/handboek">Handboek</a>
          <a className="btn ghost klein" href="/hulp">Hulp</a>
          <form action="/auth/uitloggen" method="post">
            <button className="btn ghost klein">Uitloggen</button>
          </form>
        </div>
      </div>

      {admin && (
        <Link href="/beheer/controle" className="ctl-melding">
          <strong>Controle</strong>
          <span>
            {teControleren || uitslagen
              ? `${[
                  teControleren ? `${teControleren} ${teControleren === 1 ? 'nestje' : 'nestjes'}` : '',
                  uitslagen ? `${uitslagen} ${uitslagen === 1 ? 'testuitslag' : 'testuitslagen'}` : '',
                ].filter(Boolean).join(' en ')} te bekijken →`
              : 'Niets te controleren →'}
          </span>
        </Link>
      )}

      {admin && (
        <Link href="/beheer/nieuwsbrief" className="ctl-melding">
          <strong>Nieuwsbrief</strong>
          <span>
            {nieuwsbriefAantal
              ? `${nieuwsbriefAantal} ${nieuwsbriefAantal === 1 ? 'aanmelding' : 'aanmeldingen'} →`
              : 'Nog geen aanmeldingen →'}
          </span>
        </Link>
      )}

      {admin && (
        <Link href="/beheer/zoeken" className="ctl-melding">
          <strong>Nestjes zoeken</strong>
          <span>Zoek een nestje van wie dan ook op naam of link →</span>
        </Link>
      )}

      <section className="hero">
        <h1>{catteryProfiel ? 'Je cattery en nestjes' : 'Je nestjes'}</h1>
      </section>

      <AppIcoonTip />

      {catteryProfiel && (
        <>
          <CatteryBlok c={catteryProfiel} profielSlug={profiel?.zichtbaar ? profiel.slug : null} magDekkaters={magDekkaters === true} viaNestje={viaNestje} />
          <h2 className="kop2" style={{ marginTop: 26 }}>Nestjes</h2>
        </>
      )}

      {nesten.length === 0 && (
        <p className="hint" style={{ marginTop: catteryProfiel ? 4 : 22 }}>
          Je hebt nog geen nestjes. Zodra er kittens zijn of verwacht worden, maak je hieronder een nestje aan.
        </p>
      )}

      <div className="lijst" style={{ marginTop: 22 }}>
        {nesten.map((n) => {
          const a = aftelling(n.geboortedatum, n.verhuisleeftijd_weken);
          const vrij = n.kittens.filter((k) => k.status === 'vrij').length;
          const label = overzichtLabel(n);
          const foto = coverFoto(n);
          const herplaatsing = n.soort === 'herplaatsing';
          // Dieren in één herplaatsing verhuizen samen en hebben dus dezelfde status.
          const status: Status = opVolgorde(n.kittens)[0]?.status ?? 'vrij';
          return (
            <Link key={n.id} href={`/beheer/${n.id}`} className={`nestkaart${n.afgerond ? ' is-afgerond' : ''}`}>
              <div className="nestkaart-info">
                {foto ? (
                  <SlimmeFoto className="nestkaart-foto" src={fotoThumbUrl(foto)} alt="" />
                ) : (
                  <div className="nestkaart-foto placeholder" aria-hidden="true">{n.moeder_naam.charAt(0).toUpperCase()}</div>
                )}
                <div>
                  <strong>{nestTitel(n)}</strong>
                  <span>
                    {herplaatsing
                      ? // Met jaartal: een herplaatste kat kan jaren oud zijn.
                        `${aantalDieren(n.kittens.length, isKatHerplaatsing(n))}, geboren ${datumNL(a.geboren)} ${n.geboortedatum.slice(0, 4)}`
                      : a.verwacht
                      ? `Verwacht rond ${datumNL(a.geboren)}`
                      : `${aantalKittens(n.kittens.length)}, geboren ${datumNL(a.geboren)}${n.afgerond ? '' : `, ${vrij} vrij`}`}
                  </span>
                  {!n.afgerond && (
                    <span className={`overzichtlabel${label.aan ? ' aan' : ''}`}>{label.tekst}</span>
                  )}
                  <span>👁 {n.weergaven ? `${n.weergaven} keer bekeken` : 'Nog niet bekeken'}</span>
                  <span className="aanpassen-label" aria-hidden="true">✎ Aanpassen ›</span>
                </div>
              </div>
              <span className={`chip ${n.afgerond ? 'verhuisd' : herplaatsing ? status : 'vrij'}`}>
                {n.afgerond
                  ? 'Afgerond'
                  : herplaatsing
                  ? STATUS_LABEL[status]
                  : a.verwacht
                    ? `Over ${dagen(a.dagenTotGeboorte)}`
                    : a.wekenTeGaan > 0
                      ? `Nog ${a.wekenTeGaan} wk`
                      : 'Mag verhuizen'}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="actions">
        <Link className="btn groen" href="/beheer/nieuw">+ Nieuw nestje</Link>
        <Link className="btn ghost" href="/beheer/herplaatsing/nieuw">+ Kitten of kat herplaatsen</Link>
      </div>

      {nodigCatteryUit && (
        <section className="panel cattery-blok" style={{ marginTop: 22 }} aria-label="Maak je catterypagina">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="cattery-blok-foto" src="/cattery-standaard.svg" alt="" />
          <div className="cattery-blok-tekst">
            <h2>Maak je catterypagina</h2>
            <p className="hint">
              Dan kunnen kopers je ook tussen je nestjes door vinden bij Catteries. Je gegevens nemen we over van je nestje:
              nakijken, opslaan en klaar.
            </p>
            <div className="cattery-blok-knoppen">
              <Link className="btn klein primary" href="/beheer/cattery">Catterypagina maken</Link>
            </div>
          </div>
        </section>
      )}

      {vraagCattery && (
        <Link href="/beheer/cattery" className="ctl-melding rustig" style={{ marginTop: 22 }}>
          <strong>Heb je een cattery?</strong>
          <span>Maak je eigen catterypagina →</span>
        </Link>
      )}

      {/* Met een catteryprofiel staat de knop Dekkaters al in het catteryblok bovenaan. */}
      {magDekkaters === true && !catteryProfiel && (
        <Link href="/beheer/dekkaters" className="ctl-melding" style={{ marginTop: 22 }}>
          <strong>Dekkaters</strong>
          <span>Je cattery is gecontroleerd: zet je dekkaters op je catterypagina →</span>
        </Link>
      )}

      {/* Met een catteryprofiel staat "Over jou" op de pagina Je cattery (/beheer/cattery), samen met de catterygegevens. */}
      {!catteryProfiel && (
        <div style={{ marginTop: 22 }}>
          <ProfielPaneel profiel={profiel ?? null} catteryLink />
        </div>
      )}
    </main>
  );
}
