import { NextResponse, type NextRequest } from 'next/server';
import { catteryNaam } from '@/lib/nest';
import { createPublicClient } from '@/lib/supabase/public';

/** Vraag aan een cattery: stuurt door naar WhatsApp, zonder het nummer in de pagina te zetten. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const geldig = /^[a-z0-9-]{3,40}$/.test(slug);
  const terug = new URL(geldig ? `/van/${slug}` : '/catteries', request.url);
  if (!geldig) return NextResponse.redirect(terug);

  const { data } = await createPublicClient()
    .rpc('whatsapp_cattery', { p_slug: slug })
    .maybeSingle<{ nummer: string | null; naam: string | null }>();
  if (!data?.nummer) return NextResponse.redirect(terug);

  const wie = data.naam ? catteryNaam(data.naam) : 'je cattery';
  const tekst = `Hoi! Ik zag ${wie} op Nestje en wil graag meer weten over je kittens.`;
  const res = NextResponse.redirect(`https://wa.me/${data.nummer}?text=${encodeURIComponent(tekst)}`, 302);
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
