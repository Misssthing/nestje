import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Voet from '@/components/Voet';
import { catteryNaam } from '@/lib/nest';
import { createPublicClient } from '@/lib/supabase/public';
import BerichtFormulier from './BerichtFormulier';

type Props = { params: Promise<{ slug: string }> };

async function haalCattery(slug: string) {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return null;
  const { data } = await createPublicClient()
    .from('openbare_catteries')
    .select('cattery, rassen')
    .eq('slug', slug)
    .maybeSingle<{ cattery: string; rassen: string[] | null }>();
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await haalCattery((await params).slug);
  return { title: c ? `Bericht aan ${catteryNaam(c.cattery)}` : 'Bericht', robots: { index: false, follow: false } };
}

/** "Stuur een bericht": contact met een cattery via Nestje, zonder dat het e-mailadres van de cattery in beeld komt. */
export default async function BerichtPagina({ params }: Props) {
  const { slug } = await params;
  const c = await haalCattery(slug);
  if (!c) notFound();
  const titel = catteryNaam(c.cattery);

  return (
    <main className="wrap">
      <div className="bar">
        <Link href={`/van/${slug}`} className="brand">← {titel}</Link>
      </div>
      <section className="hero">
        <h1>Stuur {titel} een bericht</h1>
        <p>Nestje mailt je bericht door. De cattery antwoordt rechtstreeks op jouw e-mailadres.</p>
      </section>
      <BerichtFormulier slug={slug} titel={titel} rassen={c.rassen ?? []} />
      <Voet />
    </main>
  );
}
