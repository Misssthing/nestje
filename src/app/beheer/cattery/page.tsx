import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import type { CatteryProfiel } from '@/lib/cattery';
import { createClient } from '@/lib/supabase/server';
import type { Profiel } from '@/lib/types';
import CatteryForm from './CatteryForm';

export const metadata: Metadata = { title: 'Catteryprofiel', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Catteryprofiel zonder nestje (zie lib/cattery). */
export default async function CatteryPagina() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const [{ data: profiel }, { data: cattery }] = await Promise.all([
    supabase.from('profielen').select('*').eq('owner_id', user.id).maybeSingle<Profiel>(),
    supabase.from('cattery_profielen').select('*').maybeSingle<CatteryProfiel>(),
  ]);

  return (
    <main className="wrap breed">
      <div className="bar">
        <a className="brand" href="/beheer">← Nestje</a>
        <div style={{ display: 'flex', gap: 8 }}>
          <a className="btn ghost klein" href="/hulp">Hulp</a>
          <form action="/auth/uitloggen" method="post">
            <button className="btn ghost klein">Uitloggen</button>
          </form>
        </div>
      </div>

      <section className="hero">
        <h1>Je cattery op Nestje</h1>
        <p>
          Nog geen nestje? Zet je cattery alvast bij Catteries, zodat kopers je kunnen vinden voordat er kittens zijn.
          Nestje bekijkt eerst je bewijs van inschrijving bij je vereniging. Daarna staat je cattery in de lijst, met het
          label “Cattery gecontroleerd”, en kun je ook je dekkaters plaatsen.
        </p>
      </section>

      <CatteryForm ownerId={user.id} profiel={profiel ?? null} cattery={cattery ?? null} />
    </main>
  );
}
