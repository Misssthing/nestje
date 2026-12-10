import { NextResponse, type NextRequest } from 'next/server';
import { createPublicClient } from '@/lib/supabase/public';

/** Dekaanvraag: stuurt door naar WhatsApp, zonder het nummer in de pagina te zetten. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const terug = new URL(`/van/${/^[a-z0-9-]{3,40}$/.test(slug) ? slug : ''}#dekkaters`, request.url);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.redirect(terug);

  const { data } = await createPublicClient()
    .rpc('whatsapp_dekkater', { p_id: id })
    .maybeSingle<{ nummer: string; naam: string }>();
  if (!data?.nummer) return NextResponse.redirect(terug);

  const tekst = `Hoi! Ik zag ${data.naam} op Nestje. Ik heb een poes met stamboom en wil graag meer weten over een dekking.`;
  const res = NextResponse.redirect(`https://wa.me/${data.nummer}?text=${encodeURIComponent(tekst)}`, 302);
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
