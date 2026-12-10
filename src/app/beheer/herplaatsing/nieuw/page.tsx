import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import NieuwHerplaatsing from '../NieuwHerplaatsing';

export const metadata: Metadata = { title: 'Kitten of kat herplaatsen', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function NieuwHerplaatsingPagina() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Nog niets op dit account? Dan is dit de eerste stap van de korte onboarding voor een herplaatsing
  // (Herplaatsing → Compleet maken → Delen, zie HERPLAATSING_STAPPEN).
  const [{ count }, { data: profiel }] = await Promise.all([
    supabase.from('nests').select('id', { count: 'exact', head: true }).is('verwijderd_op', null),
    supabase.from('profielen').select('naam').eq('owner_id', user.id).maybeSingle<{ naam: string }>(),
  ]);

  return <NieuwHerplaatsing eerste={(count ?? 0) === 0} heeftProfiel={Boolean(profiel)} />;
}
