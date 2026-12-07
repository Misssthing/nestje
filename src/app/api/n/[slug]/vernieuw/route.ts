import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * De openbare nestjespagina wordt maximaal een minuut bewaard (zie /n/[slug]/page.tsx). Past de
 * verkoper in het beheer iets aan, dan roept de browser dit aan, zodat kopers de wijziging meteen
 * zien. Dit markeert de pagina alleen als verouderd; opnieuw opbouwen gebeurt pas bij het volgende
 * bezoek, dus het kost zelf bijna niets. Alleen voor je eigen nestjes (RLS).
 */
export async function POST(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{4,40}$/.test(slug)) return NextResponse.json({ ok: false }, { status: 400 });
  const supabase = await createClient();
  const { data: nest } = await supabase.from('nests').select('id').eq('slug', slug).maybeSingle();
  if (!nest) return NextResponse.json({ ok: false }, { status: 404 });
  revalidatePath(`/n/${slug}`);
  return NextResponse.json({ ok: true });
}
