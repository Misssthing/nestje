import { NextResponse, type NextRequest } from 'next/server';
import { createPublicClient } from '@/lib/supabase/public';
import { herplaatsingNaam, samenGroep } from '@/lib/nest';
import { haalNestje } from '../../../data';

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Stuurt door naar WhatsApp. Het nummer staat zo nooit in de HTML van de pagina.
 * Verplaatst hierheen vanaf /vraag/[kittenId]/route.ts (uitbreiding 39): die plek is nu een
 * pagina met een kort "vertel iets over jezelf"-formuliertje, dat via GET hierheen doorstuurt.
 * Een eventuele toelichting komt mee in de querystring en wordt aan het WhatsApp-bericht geplakt.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; kittenId: string }> },
) {
  const { slug, kittenId } = await params;
  const terug = new URL(`/n/${slug}`, request.url);

  if (!/^[a-z0-9-]{4,40}$/.test(slug) || !UUID.test(kittenId)) {
    return NextResponse.redirect(terug);
  }

  const { data } = await createPublicClient()
    .rpc('whatsapp_gegevens', { p_slug: slug, p_kitten: kittenId })
    .maybeSingle<{ nummer: string; moeder_naam: string; kitten_naam: string }>();

  if (!data?.nummer) return NextResponse.redirect(terug);

  const toelichting = request.nextUrl.searchParams.get('toelichting')?.trim().slice(0, 300) ?? '';
  // Herplaatsing: er is geen nestje en geen moeder. Bij meerdere kittens vraag je naar allemaal samen.
  const nestje = await haalNestje(slug);
  const herplaatsing = nestje?.nest.soort === 'herplaatsing';
  const samen = herplaatsing && nestje.kittens.length > 1;
  const namen = samen ? herplaatsingNaam(nestje.kittens.map((k) => k.naam)) : nestje?.kittens.find((k) => k.id === kittenId)?.naam ?? data.kitten_naam;
  // Gewoon nestje of vondelingen: verhuist dit kitten alleen samen met andere, dan vraag je naar het groepje.
  const kitten = nestje?.kittens.find((k) => k.id === kittenId);
  const sg = !herplaatsing && nestje && kitten ? samenGroep(kitten, nestje.kittens) : null;
  const groepNamen = sg?.soort === 'alleen' ? herplaatsingNaam(sg.groep.map((k) => k.naam)) : null;
  const basis = herplaatsing
    ? samen
      ? `Hoi! Ik zag op Nestje dat ${namen} samen een nieuw thuis zoeken. Zijn ze nog beschikbaar?`
      : `Hoi! Ik zag op Nestje dat ${namen} een nieuw thuis zoekt. Is ${namen} nog beschikbaar?`
    : groepNamen
      ? `Hoi! Ik zag het nestje van ${data.moeder_naam} op Nestje. ${groepNamen} verhuizen samen: zijn ze nog beschikbaar?`
      : `Hoi! Ik zag het nestje van ${data.moeder_naam} op Nestje. Is ${kitten?.naam ?? data.kitten_naam} nog beschikbaar?`;
  const tekst = toelichting ? `${basis} ${toelichting}` : basis;
  const res = NextResponse.redirect(`https://wa.me/${data.nummer}?text=${encodeURIComponent(tekst)}`, 302);
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
