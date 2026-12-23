import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { nestjeBijCatteries, zelfdeCattery, MAX_CATTERY_RASSEN, type CatteryProfiel, type CatteryUitNestje } from '@/lib/cattery';
import { rasDelen, RASSEN_STAMBOOM } from '@/lib/nest';
import { createClient } from '@/lib/supabase/server';
import type { Nest, Profiel } from '@/lib/types';
import { adminClient } from '@/lib/wachtlijst/server';
import CatteryForm from './CatteryForm';

export const metadata: Metadata = { title: 'Je cattery', robots: { index: false } };
export const dynamic = 'force-dynamic';

type StamboomNest = Pick<
  Nest,
  'moeder_naam' | 'cattery' | 'stamboom_organisatie' | 'woonplaats' | 'provincie' | 'whatsapp_nummer' | 'moeder_ras' | 'vader_ras' | 'vader_naam' | 'soort' | 'stamboom' | 'controle_status'
> & { verborgen: boolean | null };

/** Alles wat we al weten uit de nestjes, zodat de verkoper het niet nog eens hoeft in te vullen. */
function uitNestjes(nesten: StamboomNest[], naam: string | null): CatteryUitNestje {
  const n = nesten[0];
  const zelfde = n ? nesten.filter((x) => zelfdeCattery(x.cattery ?? '', n.cattery ?? '')) : [];
  const alleRassen = zelfde.flatMap((x) => [...rasDelen(x.moeder_ras), ...rasDelen(x.vader_ras)]);
  const rassen = RASSEN_STAMBOOM.filter((r) => alleRassen.some((x) => x.toLowerCase() === r.toLowerCase())).slice(0, MAX_CATTERY_RASSEN);
  return {
    voorstel: n
      ? {
          moeder: n.moeder_naam,
          cattery: n.cattery ?? '',
          stamboom_organisatie: n.stamboom_organisatie ?? '',
          woonplaats: n.woonplaats ?? '',
          provincie: n.provincie ?? '',
          whatsapp_nummer: n.whatsapp_nummer ?? null,
          rassen,
        }
      : null,
    gecontroleerd: naam
      ? {
          cattery: naam,
          organisaties: nesten
            .filter((x) => x.controle_status === 'goedgekeurd' && zelfdeCattery(x.cattery ?? '', naam))
            .map((x) => x.stamboom_organisatie ?? '')
            .filter(Boolean),
        }
      : null,
    viaNestje: nesten.some(nestjeBijCatteries),
  };
}

/** Catteryprofiel (zie lib/cattery), met of zonder nestje. */
export default async function CatteryPagina() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const [{ data: profiel }, { data: cattery }, { data: nesten }, { data: gecontroleerd }] = await Promise.all([
    supabase.from('profielen').select('*').eq('owner_id', user.id).maybeSingle<Profiel>(),
    supabase.from('cattery_profielen').select('*').maybeSingle<CatteryProfiel>(),
    supabase
      .from('nests')
      .select('moeder_naam, cattery, stamboom_organisatie, woonplaats, provincie, whatsapp_nummer, moeder_ras, vader_ras, vader_naam, soort, stamboom, controle_status, verborgen')
      .eq('owner_id', user.id).eq('soort', 'eigen').is('stamboom', true).is('verwijderd_op', null).not('cattery', 'is', null)
      .order('aangemaakt_op', { ascending: false })
      .returns<StamboomNest[]>(),
    // Alleen de server mag deze tabel lezen; we halen alleen de regel van de ingelogde verkoper zelf op.
    adminClient().from('catteries_gecontroleerd').select('cattery').eq('owner_id', user.id).maybeSingle<{ cattery: string }>(),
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
        <h1>Je cattery</h1>
        <p>
          Alles over je cattery op één plek. In deel 1 staan de gegevens die Nestje controleert; daarna staat je cattery bij
          Catteries met het label “Cattery gecontroleerd”. In deel 2 maak je je catterypagina persoonlijk: dat pas je
          altijd zelf aan.
        </p>
      </section>

      <CatteryForm ownerId={user.id} profiel={profiel ?? null} cattery={cattery ?? null} uitNestje={uitNestjes(nesten ?? [], gecontroleerd?.cattery ?? null)} />
    </main>
  );
}
