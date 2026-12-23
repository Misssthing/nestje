import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Dekkater } from '@/lib/dekkaters';
import { createClient } from '@/lib/supabase/server';
import DekkatersBeheer from './DekkatersBeheer';

export const metadata: Metadata = { title: 'Dekkaters', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Dekkaters beheren. Alleen voor catteries die Nestje heeft gecontroleerd (zie lib/dekkaters). */
export default async function DekkatersPagina() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const [{ data: mag }, { data: katers }, { data: profiel }] = await Promise.all([
    supabase.rpc('nestje_mag_dekkaters'),
    supabase.from('dekkaters').select('*').order('aangemaakt_op').returns<Dekkater[]>(),
    supabase.from('profielen').select('slug, zichtbaar').maybeSingle<{ slug: string; zichtbaar: boolean }>(),
  ]);

  return (
    <main className="wrap breed">
      <div className="bar">
        <a className="brand" href="/beheer">← Je nestjes</a>
        <div style={{ display: 'flex', gap: 8 }}>
          <a className="btn ghost klein" href="/handboek#dekkaters">Handboek</a>
          <a className="btn ghost klein" href="/hulp">Hulp</a>
        </div>
      </div>

      <section className="hero">
        <h1>Dekkaters</h1>
        <p>
          Je dekkaters staan op je catterypagina, niet als losse advertentie in het overzicht. Een dekkater verschijnt
          nadat Nestje hem heeft goedgekeurd. Upload je een bewijs van de stamboom of van een testuitslag, dan staat daar
          &ldquo;✓ bekeken door Nestje&rdquo; bij. Zo weten andere fokkers wat Nestje echt heeft gezien.
        </p>
      </section>

      {!mag ? (
        <div className="panel">
          <h2 style={{ marginTop: 0 }}>Alleen voor gecontroleerde catteries</h2>
          <p style={{ marginBottom: 0 }}>
            Dekkaters kun je plaatsen zodra Nestje je cattery heeft gecontroleerd. Dat gebeurt bij een nestje met
            stamboom (upload daar bij Stamboom een bewijs van inschrijving bij je rasvereniging) of via je{' '}
            <Link href="/beheer/cattery">catteryprofiel</Link>, ook met een bewijs van inschrijving. Vragen? Mail naar{' '}
            <strong>nestje@kattenverzorging.com</strong>.
          </p>
        </div>
      ) : (
        <>
          {profiel && !profiel.zichtbaar && (
            <p className="fout">
              Je profielpagina staat uit. Zet hem aan bij <Link href="/beheer/profiel">Over jou</Link>, anders kan niemand je
              dekkaters zien.
            </p>
          )}
          <DekkatersBeheer ownerId={user.id} katers={katers ?? []} profielSlug={profiel?.zichtbaar ? profiel.slug : null} />
        </>
      )}
    </main>
  );
}
