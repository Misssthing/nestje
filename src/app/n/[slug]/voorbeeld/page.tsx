import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isAdmin } from '@/lib/controle';
import { createClient } from '@/lib/supabase/server';
import NestjesWeergave from '../Weergave';

export const metadata: Metadata = { title: 'Voorbeeld voor controle', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** Altijd verse versie van een nestjespagina, alleen voor de beheerder: ook vóór vrijgave te bekijken. */
export default async function Voorbeeld({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!isAdmin(auth.user?.email)) notFound();
  return <NestjesWeergave slug={slug} voorbeeld />;
}
