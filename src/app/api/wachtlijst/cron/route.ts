import { NextResponse } from 'next/server';
import { ADMIN_EMAIL } from '@/lib/controle';
import { geboorteHerinneringen, geborenMails, nietBegonnenProfielen, onafgemaakteNestjes, rasMails, rasOnderhoud, verlopenAanbiedingen, verwijderdeNestjesOpruimen, volMails, wachtlijstHerinneringen } from '@/lib/wachtlijst/acties';
import { mailAdminControle, stuurMail } from '@/lib/wachtlijst/mail';
import { adminClient } from '@/lib/wachtlijst/server';
import { controleLijsten, dagenGeleden, genegeerdeNaarArchief } from '@/lib/controleLijst';
import { nestTitel } from '@/lib/nest';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Dagelijkse taken van de wachtlijst. Vercel roept deze route elke ochtend aan (zie vercel.json)
 * en stuurt dan automatisch "Authorization: Bearer <CRON_SECRET>" mee.
 */
export async function GET(req: Request) {
  const geheim = process.env.CRON_SECRET;
  if (!geheim || req.headers.get('authorization') !== `Bearer ${geheim}`) {
    return NextResponse.json({ fout: 'Geen toegang' }, { status: 401 });
  }
  const verlopen = await verlopenAanbiedingen();
  const geboren = await geborenMails();
  const vol = await volMails();
  const ras = await rasMails();
  const herinneringen = await rasOnderhoud();
  const verkoperHerinneringen = await wachtlijstHerinneringen();
  // Eerst de rustige geboortemails (marge na de uitgerekende datum), dan pas "onafgemaakt".
  const geboorteHerinnerd = await geboorteHerinneringen();
  const onafgemaakt = await onafgemaakteNestjes();
  const nietBegonnen = await nietBegonnenProfielen();
  const opgeruimd = await verwijderdeNestjesOpruimen();

  // Genegeerde nestjes waar al ARCHIEF_NA_DAGEN niets aan gebeurde: naar het archief.
  const db = adminClient();
  const gearchiveerd = await genegeerdeNaarArchief(db);

  // Overzicht voor de beheerder: alleen wat echt op controle wacht (zelfde telling als de controlepagina,
  // dus zonder genegeerde, gearchiveerde, verwijderde of nog onvolledige nestjes). Niets? Dan geen mail.
  const { wachtend } = await controleLijsten(db);
  const count = wachtend.length;
  if (count) {
    const m = mailAdminControle({
      aantal: count,
      nestjes: wachtend.map((r) => ({
        titel: nestTitel(r),
        plaats: [r.woonplaats, r.provincie].filter(Boolean).join(', '),
        dagen: dagenGeleden(r.ter_controle_op),
      })),
    });
    await stuurMail(ADMIN_EMAIL, m.onderwerp, m.html);
  }
  return NextResponse.json({ verlopen, geboren, vol, ras, herinneringen, verkoperHerinneringen, geboorteHerinnerd, onafgemaakt, nietBegonnen, opgeruimd, controle: count, gearchiveerd });
}
