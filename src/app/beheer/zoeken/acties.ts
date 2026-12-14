'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/controle';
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
    // on delete cascade ruimt kittens, foto's en wachtlijst-aanmeldingen van dit nestje vanzelf mee op.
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
