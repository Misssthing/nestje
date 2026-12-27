import type { MetadataRoute } from 'next';
import { CONFIG } from '@/lib/config';
import { LANDINGS, SOORT_TABBLADEN } from '@/lib/landing';
import { createPublicClient } from '@/lib/supabase/public';

export const dynamic = 'force-dynamic';

/** Lijst van alle openbare pagina's voor Google: /sitemap.xml */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (pad: string) => `${CONFIG.siteUrl}${pad}`;
  const db = createPublicClient();
  const [{ data: nesten }, { data: catteries }] = await Promise.all([
    db.from('openbare_overzicht').select('slug, aangemaakt_op').limit(1000),
    db.from('openbare_catteries').select('link, profiel'),
  ]);
  const lijst = nesten ?? [];

  return [
    { url: url('/kittens'), changeFrequency: 'daily', priority: 1 },
    { url: url('/over'), changeFrequency: 'monthly', priority: 0.6 },
    { url: url('/catteries'), changeFrequency: 'weekly', priority: 0.7 },
    { url: url('/gezondheidstesten-kittens'), changeFrequency: 'monthly', priority: 0.6 },
    { url: url('/kitten-castreren-steriliseren'), changeFrequency: 'monthly', priority: 0.6 },
    { url: url('/kitten-reserveren'), changeFrequency: 'monthly', priority: 0.6 },
    { url: url('/koopovereenkomst-kitten'), changeFrequency: 'monthly', priority: 0.6 },
    { url: url('/niet-voor-de-fok'), changeFrequency: 'monthly', priority: 0.6 },
    { url: url('/raskitten-zonder-stamboom'), changeFrequency: 'monthly', priority: 0.6 },
    { url: url('/kat-herplaatsen'), changeFrequency: 'monthly', priority: 0.6 },
    { url: url('/kenniscentrum'), changeFrequency: 'monthly', priority: 0.6 },
    // Alle vaste pagina's en tabbladen staan altijd op index, dus ook altijd in de sitemap.
    ...SOORT_TABBLADEN.map((s) => ({ url: url(`/kittens?soort=${s}`), changeFrequency: 'daily' as const, priority: 0.7 })),
    ...LANDINGS.map((l) => ({ url: url(`/kittens/${l.slug}`), changeFrequency: 'daily' as const, priority: 0.8 })),
    ...lijst.map((n) => ({ url: url(`/n/${n.slug}`), lastModified: n.aangemaakt_op, changeFrequency: 'daily' as const, priority: 0.6 })),
    ...(catteries ?? []).filter((c) => c.profiel).map((c) => ({ url: url(c.link), changeFrequency: 'weekly' as const, priority: 0.5 })),
  ];
}
