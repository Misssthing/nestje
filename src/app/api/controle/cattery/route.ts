import { NextResponse } from 'next/server';
import { catteryMist, type CatteryProfiel } from '@/lib/cattery';
import { ADMIN_EMAIL } from '@/lib/controle';
import { createClient } from '@/lib/supabase/server';
import { mailAdminCattery, stuurMail } from '@/lib/wachtlijst/mail';

/** Een catteryprofiel is compleet en wacht op controle, of er is een bewijs bijgekomen: stuur Nestje een seintje. */
export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  // RLS: alleen het eigen catteryprofiel is te lezen.
  const { data: c } = await supabase.from('cattery_profielen').select('*').maybeSingle<CatteryProfiel>();
  const teBekijken = c?.controle_status === 'wacht' || (c?.controle_status === 'goedgekeurd' && Boolean(c.bewijs));
  if (!c || !teBekijken || catteryMist(c).length) return NextResponse.json({ ok: false }, { status: 404 });

  const m = mailAdminCattery({ cattery: c.cattery, verkoper: user.email ?? '', metBewijs: Boolean(c.bewijs) });
  await stuurMail(ADMIN_EMAIL, m.onderwerp, m.html);
  return NextResponse.json({ ok: true });
}
