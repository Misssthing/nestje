'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/controle';
import { wisNestBestanden } from '@/lib/opruimen';
import { createClient } from '@/lib/supabase/server';
import { adminClient, isUuid } from '@/lib/wachtlijst/server';

/**
 * Na een ingreep van de beheerder meteen de openbare pagina's verversen, in plaats van te wachten tot
 * de cache verloopt (nestjespagina's een uur, het kittenoverzicht en de ras-/provinciepagina's een kwartier).
 */
function ververs() {
  revalidatePath('/n/[slug]', 'page');
  revalidatePath('/kittens-cache');
  revalidatePath('/kittens-cache/[pagina]', 'page');
}

/**
 * Handmatig de openbare pagina van één nestje meteen laten verversen. Nodig na een directe aanpassing
 * in Supabase zelf (bijv. de SQL Editor of Table Editor) — die loopt niet via het beheerscherm of de
 * controlepagina, dus geen van de automatische ververs-aanroepen gaat dan vanzelf af. Alleen voor de
 * beheerder.
 */
export async function verversPagina(f: FormData) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!isAdmin(auth.user?.email)) redirect('/beheer');

  const q = String(f.get('q') ?? '');
  ververs();
  redirect(`/beheer/zoeken?q=${encodeURIComponent(q)}&ververst=1`);
}

/** Verwijdert een willekeurig nestje (ook van een andere verkoper). Alleen voor de beheerder. */
export async function verwijderNestje(f: FormData) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!isAdmin(auth.user?.email)) redirect('/beheer');

  const id = String(f.get('id') ?? '');
  const q = String(f.get('q') ?? '');
  if (isUuid(id)) {
    // Eerst de bestanden uit de opslag; on delete cascade ruimt daarna kittens, foto-rijen en wachtlijst op.
    await wisNestBestanden(id);
    await adminClient().from('nests').delete().eq('id', id);
    ververs();
  }
  redirect(`/beheer/zoeken?q=${encodeURIComponent(q)}&verwijderd=1`);
}

/**
 * Nestje verbergen of weer online zetten. Verbergen zet de hele pagina offline (ook de eigen link),
 * niet alleen uit het overzicht — voor gevallen zoals verdachte of AI-gegenereerde foto's.
 * Omkeerbaar: hetzelfde knopje zet 'm later weer online. Alleen voor de beheerder.
 */
export async function wisselVerborgen(f: FormData) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!isAdmin(auth.user?.email)) redirect('/beheer');

  const id = String(f.get('id') ?? '');
  const q = String(f.get('q') ?? '');
  const verborgen = f.get('verborgen') === '1';
  if (isUuid(id)) {
    await adminClient().from('nests').update({ verborgen }).eq('id', id);
    ververs();
  }
  redirect(`/beheer/zoeken?q=${encodeURIComponent(q)}&${verborgen ? 'verborgen=1' : 'teruggezet=1'}`);
}

/**
 * Handmatige uitzondering: laat een nestje toch in het openbare overzicht verschijnen, ook al
 * mist er nog een kittenfoto (bijvoorbeeld net geboren, alleen een moederfoto). Omkeerbaar.
 * Alleen voor de beheerder.
 */
export async function wisselKittenfotoNegeren(f: FormData) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!isAdmin(auth.user?.email)) redirect('/beheer');

  const id = String(f.get('id') ?? '');
  const q = String(f.get('q') ?? '');
  const kittenfotoNegeren = f.get('kittenfoto_negeren') === '1';
  if (isUuid(id)) {
    await adminClient().from('nests').update({ kittenfoto_negeren: kittenfotoNegeren }).eq('id', id);
    ververs();
  }
  redirect(`/beheer/zoeken?q=${encodeURIComponent(q)}&${kittenfotoNegeren ? 'negeer-aan=1' : 'negeer-uit=1'}`);
}

/**
 * Handmatige uitzondering: laat een nestje toch in het openbare overzicht verschijnen, ook al mist er
 * nog een prijs bij een kitten. Zelfde patroon als wisselKittenfotoNegeren hierboven. Omkeerbaar.
 * Alleen voor de beheerder.
 */
export async function wisselPrijsNegeren(f: FormData) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!isAdmin(auth.user?.email)) redirect('/beheer');

  const id = String(f.get('id') ?? '');
  const q = String(f.get('q') ?? '');
  const prijsNegeren = f.get('prijs_negeren') === '1';
  if (isUuid(id)) {
    await adminClient().from('nests').update({ prijs_negeren: prijsNegeren }).eq('id', id);
    ververs();
  }
  redirect(`/beheer/zoeken?q=${encodeURIComponent(q)}&${prijsNegeren ? 'prijs-negeer-aan=1' : 'prijs-negeer-uit=1'}`);
}

/** Hoeveel nestjes er tegelijk uitgelicht mogen zijn: bij meer is het niet bijzonder meer. */
const MAX_UITGELICHT = 2;
const UITLICHT_DAGEN = 7;

/**
 * Nestje een week uitlichten: het staat dan bovenaan het overzicht (en de ras- en provinciepagina's waar
 * het bij hoort) in een eigen blok "Uitgelicht". Na 7 dagen zakt het vanzelf terug. Hooguit
 * MAX_UITGELICHT tegelijk. Met aan=0 stopt het uitlichten meteen. Alleen voor de beheerder.
 */
export async function wisselUitgelicht(f: FormData) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!isAdmin(auth.user?.email)) redirect('/beheer');

  const id = String(f.get('id') ?? '');
  const q = String(f.get('q') ?? '');
  const aan = f.get('aan') === '1';
  const terug = `/beheer/zoeken?q=${encodeURIComponent(q)}`;
  if (!isUuid(id)) redirect(terug);
  const db = adminClient();

  if (!aan) {
    await db.from('nests').update({ uitgelicht_tot: null }).eq('id', id);
    ververs();
    redirect(`${terug}&uitgelicht-uit=1`);
  }

  const { count } = await db
    .from('nests')
    .select('id', { count: 'exact', head: true })
    .gt('uitgelicht_tot', new Date().toISOString())
    .neq('id', id);
  if ((count ?? 0) >= MAX_UITGELICHT) redirect(`${terug}&uitgelicht-vol=1`);

  const tot = new Date(Date.now() + UITLICHT_DAGEN * 24 * 60 * 60 * 1000).toISOString();
  const { data: nest } = await db.from('nests').update({ uitgelicht_tot: tot }).eq('id', id).select('slug').single();
  ververs();

  // Staat het nestje nu niet in het overzicht (niet goedgekeurd, alleen als link, afgerond)?
  // Dan telt het wel mee voor de 2, maar ziet niemand het. Even melden.
  const { data: zichtbaar } = nest
    ? await db.from('openbare_overzicht').select('slug').eq('slug', nest.slug).maybeSingle()
    : { data: null };
  redirect(`${terug}&uitgelicht-aan=1${zichtbaar ? '' : '&uitgelicht-onzichtbaar=1'}`);
}
