import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Profiel } from '@/lib/types';
import OnboardingStepper, { ONBOARDING_STAPPEN } from '@/components/OnboardingStepper';
import StapProfielCompleet from './StapProfielCompleet';

export const metadata: Metadata = { title: 'Over jou', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function ProfielPagina() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const [{ data: profiel }, { data: nesten }, { data: catteryProfiel }] = await Promise.all([
    supabase.from('profielen').select('*').eq('owner_id', user.id).maybeSingle<Profiel>(),
    supabase.from('nests').select('id, controle_status').is('verwijderd_op', null)
      .returns<{ id: string; controle_status: string }[]>(),
    supabase.from('cattery_profielen').select('owner_id').maybeSingle<{ owner_id: string }>(),
  ]);

  // De bolletjes-balk (stap 4) hoort alleen bij het aanmaakproces van het allereerste nestje: heeft
  // dit account er al meer, dan is dat allang achter de rug en is dit gewoon de profielpagina.
  const eersteNestje = (nesten ?? []).length === 1 ? nesten![0] : null;

  return (
    <main className="wrap breed">
      <div className="bar">
        <a className="brand" href="/beheer">← Je nestjes</a>
        <div style={{ display: 'flex', gap: 8 }}>
          <a className="btn ghost klein" href="/hulp">Hulp</a>
          <form action="/auth/uitloggen" method="post">
            <button className="btn ghost klein">Uitloggen</button>
          </form>
        </div>
      </div>

      {eersteNestje && (
        <OnboardingStepper
          huidige={4}
          stappen={[
            { label: ONBOARDING_STAPPEN[0], href: '/beheer' },
            { label: ONBOARDING_STAPPEN[1], href: '/beheer' },
            { label: ONBOARDING_STAPPEN[2], href: `/beheer/${eersteNestje.id}` },
            { label: ONBOARDING_STAPPEN[3], href: '/beheer/profiel' },
            {
              label: ONBOARDING_STAPPEN[4],
              // De promotiepagina werkt ook al vóór goedkeuring (je link werkt dan al); die pagina stuurt zelf
              // terug naar het nestje als de link nog niet werkt.
              href: profiel?.over_jou_ingevuld ? `/beheer/${eersteNestje.id}/promoten` : null,
            },
          ]}
        />
      )}

      <section className="hero">
        <h1>Over jou</h1>
        <p>
          Kopers vertrouwen een verkoper die ze een beetje kennen. Vul hier je profielfoto, een paar zinnen over jou,
          en je social links aan.
        </p>
      </section>

      <StapProfielCompleet
        profiel={profiel ?? null}
        nestId={eersteNestje?.id ?? null}
        goedgekeurd={eersteNestje?.controle_status === 'goedgekeurd'}
        catteryProfiel={Boolean(catteryProfiel)}
      />
    </main>
  );
}
