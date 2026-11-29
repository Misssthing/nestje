import { NextResponse } from 'next/server';
import { ADMIN_EMAIL } from '@/lib/controle';
import { createClient } from '@/lib/supabase/server';
import { mailAdminBewijs, stuurMail } from '@/lib/wachtlijst/mail';
import { isUuid } from '@/lib/wachtlijst/server';

/** Een verkoper heeft een bewijs van inschrijving geüpload: stuur Nestje een seintje. */
export async function POST(req: Request) {
  const { nestId } = (await req.json().catch(() => ({}))) as { nestId?: string };
  if (!nestId || !isUuid(nestId)) return NextResponse.json({ ok: false }, { status: 400 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  // Het opslaan van het formulier gebeurt vlak na de upload; even wachten zodat het pad erin staat
  await new Promise((r) => setTimeout(r, 2500));
  const { data: nest } = await supabase
    .from('nests')
    .select('slug, moeder_naam, cattery, owner_id, stamboom_bewijs')
    .eq('id', nestId)
    .maybeSingle<{ slug: string; moeder_naam: string; cattery: string | null; owner_id: string; stamboom_bewijs: string | null }>();
  if (!nest || nest.owner_id !== user.id) return NextResponse.json({ ok: false }, { status: 404 });

  if (nest.stamboom_bewijs) {
    const m = mailAdminBewijs({ moeder: nest.moeder_naam, slug: nest.slug, cattery: nest.cattery, verkoper: user.email ?? '' });
    await stuurMail(ADMIN_EMAIL, m.onderwerp, m.html);
  }
  return NextResponse.json({ ok: true });
}
