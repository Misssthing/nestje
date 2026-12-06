import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import NieuwNestje from '../NieuwNestje';

export const metadata: Metadata = { title: 'Nieuw nestje', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function NieuwPagina() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Allereerste nestje van dit account? Dan hoort hier de onboarding-stepper bij (stap 2).
  const { count } = await supabase
    .from('nests').select('id', { count: 'exact', head: true }).is('verwijderd_op', null);
  const eerste = (count ?? 0) === 0;

  return <NieuwNestje eerste={eerste} />;
}
