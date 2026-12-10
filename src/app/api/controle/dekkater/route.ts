import { NextResponse } from 'next/server';
import { ADMIN_EMAIL } from '@/lib/controle';
import { katerMist, type Dekkater } from '@/lib/dekkaters';
import { createClient } from '@/lib/supabase/server';
import { mailAdminDekkater, stuurMail } from '@/lib/wachtlijst/mail';
import { isUuid } from '@/lib/wachtlijst/server';

/** Een dekkater is compleet opgeslagen en wacht op controle: stuur Nestje een seintje. */
export async function POST(req: Request) {
  const { id } = (await req.json().catch(() => ({}))) as { id?: string };
  if (!id || !isUuid(id)) return NextResponse.json({ ok: false }, { status: 400 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  // RLS: alleen de eigen dekkater is te lezen.
  const { data: k } = await supabase.from('dekkaters').select('*').eq('id', id).maybeSingle<Dekkater>();
  if (!k || k.controle_status !== 'wacht' || !k.actief || katerMist(k).length) return NextResponse.json({ ok: false }, { status: 404 });

  const m = mailAdminDekkater({ naam: k.naam, ras: k.ras, verkoper: user.email ?? '' });
  await stuurMail(ADMIN_EMAIL, m.onderwerp, m.html);
  return NextResponse.json({ ok: true });
}
