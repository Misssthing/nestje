import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import type { CatteryBekend } from '@/lib/cattery';
import { createClient } from '@/lib/supabase/server';
import type { KittenMetFotos, Nest, NestFoto, Profiel } from '@/lib/types';
import { adminClient } from '@/lib/wachtlijst/server';
import Beheer from '../Beheer';
import WachtlijstBeheer from '../WachtlijstBeheer';
import HerplaatsingBeheer from '../herplaatsing/HerplaatsingBeheer';

export const metadata: Metadata = { title: 'Je nestje beheren', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function NestBeheer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // RLS zorgt dat je alleen je eigen nestjes vindt
  const { data: nest } = await supabase.from('nests').select('*').eq('id', id).maybeSingle<Nest>();
  // Zelf verwijderd: doet alsof het niet meer bestaat, ook voor de eigenaar zelf (een oude link of
  // bladwijzer mag 'm niet weer tevoorschijn toveren).
  if (!nest || nest.verwijderd_op) notFound();

  // Een herplaatsing is geen worp: eigen, lichtere beheerpagina, met één kitten (of twee die samen
  // verhuizen) en geen wachtlijst.
  if (nest.soort === 'herplaatsing') {
    const { data: kittens } = await supabase
      .from('kittens').select('*, kitten_photos(*)').eq('nest_id', nest.id).order('volgorde').returns<KittenMetFotos[]>();
    if (!kittens?.length) notFound();
    const gesorteerd = kittens.map((k) => ({ ...k, kitten_photos: [...k.kitten_photos].sort((x, y) => x.volgorde - y.volgorde) }));
    // Enige (niet verwijderde) pagina op dit account? Dan zit iemand nog in de korte onboarding
    // (Herplaatsing → Compleet maken → Delen).
    const { count: andere } = await supabase
      .from('nests').select('id', { count: 'exact', head: true }).is('verwijderd_op', null).neq('id', nest.id);
    return (
      <HerplaatsingBeheer
        nest={nest}
        kittens={gesorteerd}
        email={user.email ?? ''}
        eerste={(andere ?? 0) === 0 && !nest.afgerond}
      />
    );
  }

  const [{ data: nestFotos }, { data: kittens }, { data: profiel }, { count: andereNestjes }, { data: catteryProfiel }, { data: vorigStamboom }, { data: gecontroleerd }] = await Promise.all([
    supabase.from('nest_photos').select('*').eq('nest_id', nest.id).order('volgorde').returns<NestFoto[]>(),
    supabase.from('kittens').select('*, kitten_photos(*)').eq('nest_id', nest.id).order('volgorde').returns<KittenMetFotos[]>(),
    supabase.from('profielen').select('*').eq('owner_id', user.id).maybeSingle<Profiel>(),
    // Bij het allereerste nestje van een account gaat de link pas open na controle (zie Checklist).
    supabase.from('nests').select('id', { count: 'exact', head: true }).eq('owner_id', user.id).neq('id', nest.id),
    // Al bekende catterygegevens, zodat een cattery die niet bij elk nestje opnieuw hoeft in te vullen.
    supabase.from('cattery_profielen').select('cattery, stamboom_organisatie').eq('owner_id', user.id)
      .maybeSingle<{ cattery: string; stamboom_organisatie: string | null }>(),
    supabase.from('nests').select('cattery, stamboom_organisatie').eq('owner_id', user.id).neq('id', nest.id)
      .eq('soort', 'eigen').is('verwijderd_op', null).is('stamboom', true).not('cattery', 'is', null).not('stamboom_organisatie', 'is', null)
      .order('aangemaakt_op', { ascending: false }).limit(1)
      .maybeSingle<{ cattery: string; stamboom_organisatie: string }>(),
    // Alleen de server mag deze tabel lezen; we halen alleen de regel van de ingelogde verkoper zelf op.
    adminClient().from('catteries_gecontroleerd').select('cattery').eq('owner_id', user.id).maybeSingle<{ cattery: string }>(),
  ]);
  const catteryBekend: CatteryBekend = {
    cattery: catteryProfiel?.cattery || vorigStamboom?.cattery || gecontroleerd?.cattery || '',
    stamboom_organisatie: catteryProfiel?.stamboom_organisatie || vorigStamboom?.stamboom_organisatie || '',
    gecontroleerd: gecontroleerd?.cattery ?? '',
  };
  const eersteNestje = (andereNestjes ?? 0) === 0;

  return (
    <>
      <Beheer nest={nest} nestFotos={nestFotos ?? []} kittens={kittens ?? []} email={user.email ?? ''} profiel={profiel ?? null} eersteNestje={eersteNestje} catteryBekend={catteryBekend} />
      {/* Wachtlijst onder het beheer van het nestje (uitbreiding 19) */}
      <div className="wrap breed" style={{ paddingTop: 0, marginTop: -40 }}>
        <WachtlijstBeheer nestId={nest.id} />
      </div>
    </>
  );
}
