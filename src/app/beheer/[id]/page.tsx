import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { KittenMetFotos, Nest, NestFoto, Profiel } from '@/lib/types';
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

  // Een herplaatsing is geen worp: eigen, lichtere beheerpagina, met maar één kitten en geen wachtlijst.
  if (nest.soort === 'herplaatsing') {
    const [{ data: kittens }, { count: andereNestjesH }] = await Promise.all([
      supabase.from('kittens').select('*, kitten_photos(*)').eq('nest_id', nest.id).order('volgorde').returns<KittenMetFotos[]>(),
      supabase.from('nests').select('id', { count: 'exact', head: true }).eq('owner_id', user.id).neq('id', nest.id),
    ]);
    const kitten = kittens?.[0];
    if (!kitten) notFound();
    return <HerplaatsingBeheer nest={nest} kitten={kitten} email={user.email ?? ''} eersteNestje={(andereNestjesH ?? 0) === 0} />;
  }

  const [{ data: nestFotos }, { data: kittens }, { data: profiel }, { count: andereNestjes }] = await Promise.all([
    supabase.from('nest_photos').select('*').eq('nest_id', nest.id).order('volgorde').returns<NestFoto[]>(),
    supabase.from('kittens').select('*, kitten_photos(*)').eq('nest_id', nest.id).order('volgorde').returns<KittenMetFotos[]>(),
    supabase.from('profielen').select('*').eq('owner_id', user.id).maybeSingle<Profiel>(),
    // Bij het allereerste nestje van een account gaat de link pas open na controle (zie Checklist).
    supabase.from('nests').select('id', { count: 'exact', head: true }).eq('owner_id', user.id).neq('id', nest.id),
  ]);
  const eersteNestje = (andereNestjes ?? 0) === 0;

  return (
    <>
      <Beheer nest={nest} nestFotos={nestFotos ?? []} kittens={kittens ?? []} email={user.email ?? ''} profiel={profiel ?? null} eersteNestje={eersteNestje} />
      {/* Wachtlijst onder het beheer van het nestje (uitbreiding 19) */}
      <div className="wrap breed" style={{ paddingTop: 0, marginTop: -40 }}>
        <WachtlijstBeheer nestId={nest.id} />
      </div>
    </>
  );
}
