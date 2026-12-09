'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { normaliseerNummer } from '@/lib/nest';
import { aanmeldenVoorNest, haalNestOpSlug, reageerOpAanbod, type WachtRij } from '@/lib/wachtlijst/acties';
import { mailRasBevestigen, stuurMail } from '@/lib/wachtlijst/mail';
import { ALLE_RASSEN, adminClient, isBot, isUuid, leesAanmelding, rassenOpsomming, RASLIJST_RASSEN } from '@/lib/wachtlijst/server';
import { bevestigNieuwsbriefVoorEmail, nieuwsbriefAanvragen } from '@/lib/nieuwsbrief';

export type FormStaat = {
  fout?: string;
  klaar?: string;
  waarden?: Record<string, string>;
};

const zonderEmail = (g: {
  naam: string; woonplaats: string; voorkeur_geslacht: string; voorkeur_vacht: string | null; motivatie: string;
}) => ({
  naam: g.naam, woonplaats: g.woonplaats, voorkeur_geslacht: g.voorkeur_geslacht, voorkeur_vacht: g.voorkeur_vacht,
  motivatie: g.motivatie,
});

const terug = (f: FormData, fout: string): FormStaat => ({
  fout,
  waarden: {
    ...Object.fromEntries(
      ['naam', 'email', 'woonplaats', 'voorkeur_geslacht', 'voorkeur_vacht', 'motivatie', 'telefoon', 'nieuwsbrief', 'alleen_stamboom']
        .map((k) => [k, String(f.get(k) ?? '')]),
    ),
    rassen: f.getAll('rassen').map(String).join(','),
  },
});

/** Telefoonnummer uit het formulier: optioneel, maar als het is ingevuld moet het wel kloppen. */
function leesTelefoon(f: FormData): { telefoon?: string | null; fout?: string } {
  const ruw = String(f.get('telefoon') ?? '').trim();
  if (!ruw) return { telefoon: null };
  const telefoon = normaliseerNummer(ruw);
  if (!telefoon) return { fout: 'Dit telefoonnummer klopt niet. Gebruik bijvoorbeeld 06 12345678.' };
  return { telefoon };
}

// ─── Nestlijst ──────────────────────────────────────────────────

export async function meldAanVoorNest(_: FormStaat, f: FormData): Promise<FormStaat> {
  if (isBot(f)) return { klaar: 'Bedankt voor je aanmelding.' };
  const { gegevens, fout } = leesAanmelding(f);
  if (!gegevens) return terug(f, fout!);
  const { telefoon, fout: telefoonFout } = leesTelefoon(f);
  if (telefoonFout) return terug(f, telefoonFout);
  const nest = await haalNestOpSlug(String(f.get('slug') ?? ''));
  if (!nest) return terug(f, 'Dit nestje bestaat niet meer.');
  const r = await aanmeldenVoorNest(nest, gegevens, undefined, telefoon);
  if (r.fout) return terug(f, r.fout);
  // Nieuwsbrief: alleen met het vinkje aan. De koper krijgt een aparte mail om dit te bevestigen.
  if (f.get('nieuwsbrief') === 'ja') {
    await nieuwsbriefAanvragen({ email: gegevens.email, naam: gegevens.naam, bron: 'nestlijst' }, { stuurBevestiging: true });
  }
  if (r.alBekend)
    return {
      klaar:
        nest.soort === 'herplaatsing'
          ? `Je had je interesse in ${nest.moeder_naam} al doorgegeven. Kijk in je mail voor de link naar je aanmelding.`
          : `Je stond al op de wachtlijst voor het nestje van ${nest.moeder_naam}. Kijk in je mail voor de link naar je aanmelding.`,
    };
  redirect(`/wachtlijst/${r.token}?nieuw=1`);
}

export async function wijzigNestAanmelding(_: FormStaat, f: FormData): Promise<FormStaat> {
  const token = String(f.get('token') ?? '');
  if (!isUuid(token)) return { fout: 'Deze link klopt niet.' };
  const { gegevens, fout } = leesAanmelding(f);
  if (!gegevens) return terug(f, fout!);
  const { telefoon, fout: telefoonFout } = leesTelefoon(f);
  if (telefoonFout) return terug(f, telefoonFout);
  const rest = zonderEmail(gegevens); // e-mail blijft gelijk
  const { error } = await adminClient()
    .from('wachtlijst').update({ ...rest, telefoon }).eq('token', token).in('status', ['wachtend', 'aangeboden', 'geaccepteerd']);
  if (error) return terug(f, 'Opslaan lukte niet. Probeer het opnieuw.');
  return { klaar: 'Je gegevens zijn opgeslagen.' };
}

export async function afmeldenNest(f: FormData) {
  const token = String(f.get('token') ?? '');
  if (!isUuid(token)) return;
  const db = adminClient();
  const { data: rij } = await db.from('wachtlijst').select('*').eq('token', token).maybeSingle<WachtRij>();
  if (rij && ['wachtend', 'aangeboden'].includes(rij.status)) {
    if (rij.status === 'aangeboden') await reageerOpAanbod(token, false);
    await db.from('wachtlijst').update({ status: 'afgemeld', gesloten_op: new Date().toISOString() }).eq('id', rij.id);
  }
  revalidatePath(`/wachtlijst/${token}`);
  redirect(`/wachtlijst/${token}`);
}

export async function reageer(f: FormData) {
  const token = String(f.get('token') ?? '');
  if (!isUuid(token)) return;
  const ja = f.get('antwoord') === 'ja';
  const r = await reageerOpAanbod(token, ja);
  const melding = r.fout ? `fout=${encodeURIComponent(r.fout)}` : `antwoord=${ja ? 'ja' : 'nee'}`;
  redirect(`/wachtlijst/${token}?${melding}`);
}

// ─── Raslijst ───────────────────────────────────────────────────

export async function meldAanVoorRas(_: FormStaat, f: FormData): Promise<FormStaat> {
  const klaar = 'Bijna klaar. We hebben je een mail gestuurd. Klik op de knop in die mail om je aanmelding te bevestigen.';
  if (isBot(f)) return { klaar };
  const gekozen = f.getAll('rassen').map(String);
  const rassen = gekozen.includes(ALLE_RASSEN)
    ? [ALLE_RASSEN]
    : gekozen.filter((r) => RASLIJST_RASSEN.includes(r));
  if (rassen.length === 0) return terug(f, 'Kies minstens één ras, of "Alle rassen".');
  const { gegevens, fout } = leesAanmelding(f);
  if (!gegevens) return terug(f, fout!);
  // Uitbreiding 45: vinkje "Alleen met stamboom" — standaard aan, uitvinken betekent ook zonder stamboom.
  const zonderStamboom = f.get('alleen_stamboom') !== 'ja';

  const db = adminClient();
  const { data: bestaand } = await db
    .from('wachtlijst_ras').select('id, token, rassen, bevestigd_op, zonder_stamboom').eq('email', gegevens.email)
    .maybeSingle<{ id: string; token: string; rassen: string[]; bevestigd_op: string | null; zonder_stamboom: boolean }>();
  const wilNieuwsbrief = f.get('nieuwsbrief') === 'ja';
  if (bestaand?.bevestigd_op) {
    // E-mailadres staat al op de raslijst: rassen samenvoegen in plaats van opnieuw bevestigen.
    const samen = Array.from(new Set([...bestaand.rassen, ...rassen]));
    const zonderStamboomSamen = bestaand.zonder_stamboom || zonderStamboom;
    await db.from('wachtlijst_ras').update({ ...gegevens, rassen: samen, zonder_stamboom: zonderStamboomSamen }).eq('id', bestaand.id);
    if (wilNieuwsbrief) {
      await nieuwsbriefAanvragen({ email: gegevens.email, naam: gegevens.naam, bron: 'raslijst' }, { stuurBevestiging: true });
    }
    return { klaar: `Je staat al op de raslijst voor ${rassenOpsomming(samen)}. Je krijgt een mail zodra er een nieuw nestje bij komt.` };
  }
  let token = bestaand?.token;
  if (bestaand) {
    await db.from('wachtlijst_ras').update({ ...gegevens, rassen, zonder_stamboom: zonderStamboom }).eq('id', bestaand.id);
  } else {
    const { data, error } = await db
      .from('wachtlijst_ras').insert({ rassen, zonder_stamboom: zonderStamboom, ...gegevens }).select('token').single<{ token: string }>();
    if (error || !data) return terug(f, 'Aanmelden lukte niet. Probeer het over een paar minuten opnieuw.');
    token = data.token;
  }
  // Nieuwsbrief wordt meebevestigd zodra de koper de raslijst bevestigt: één mail, één klik.
  if (wilNieuwsbrief) {
    await nieuwsbriefAanvragen({ email: gegevens.email, naam: gegevens.naam, bron: 'raslijst' }, { stuurBevestiging: false });
  }
  const m = mailRasBevestigen({ naam: gegevens.naam, rassen, token: token!, nieuwsbrief: wilNieuwsbrief, zonderStamboom });
  await stuurMail(gegevens.email, m.onderwerp, m.html);
  return { klaar };
}

/** Bevestigen en verlengen: knop op de pagina (niet de link zelf), zodat virusscanners in mailprogramma's niets per ongeluk bevestigen. */
export async function bevestigOfVerlengRas(f: FormData) {
  const token = String(f.get('token') ?? '');
  if (!isUuid(token)) return;
  const nu = new Date();
  const { data: rij } = await adminClient()
    .from('wachtlijst_ras')
    .update({ bevestigd_op: nu.toISOString(), geldig_tot: new Date(nu.getTime() + 365 * 864e5).toISOString(), herinnerd_op: null })
    .eq('token', token)
    .select('email')
    .maybeSingle<{ email: string }>();
  // Had de koper bij aanmelden ook de nieuwsbrief aangevinkt? Dan is die nu ook bevestigd.
  if (rij?.email) await bevestigNieuwsbriefVoorEmail(rij.email);
  redirect(`/wachtlijst/ras/${token}?bevestigd=1`);
}

export async function wijzigRasAanmelding(_: FormStaat, f: FormData): Promise<FormStaat> {
  const token = String(f.get('token') ?? '');
  if (!isUuid(token)) return { fout: 'Deze link klopt niet.' };
  const { gegevens, fout } = leesAanmelding(f);
  if (!gegevens) return terug(f, fout!);
  const rest = zonderEmail(gegevens);
  const { error } = await adminClient().from('wachtlijst_ras').update(rest).eq('token', token);
  if (error) return terug(f, 'Opslaan lukte niet. Probeer het opnieuw.');
  return { klaar: 'Je gegevens zijn opgeslagen.' };
}

export async function afmeldenRas(f: FormData) {
  const token = String(f.get('token') ?? '');
  if (!isUuid(token)) return;
  await adminClient().from('wachtlijst_ras').delete().eq('token', token);
  redirect('/wachtlijst/afgemeld');
}

/** Vanuit de raslijst-mail: met je opgeslagen gegevens op de wachtlijst van één nestje. */
export async function meldAanViaRas(f: FormData) {
  const token = String(f.get('token') ?? '');
  const slug = String(f.get('slug') ?? '');
  if (!isUuid(token)) return;
  const { data: r } = await adminClient()
    .from('wachtlijst_ras').select('*').eq('token', token).not('bevestigd_op', 'is', null).maybeSingle();
  const nest = await haalNestOpSlug(slug);
  if (!r || !nest) redirect(`/wachtlijst/ras/${token}`);
  const uitkomst = await aanmeldenVoorNest(
    nest,
    {
      naam: r.naam, email: r.email, woonplaats: r.woonplaats, voorkeur_geslacht: r.voorkeur_geslacht,
      voorkeur_vacht: r.voorkeur_vacht, motivatie: r.motivatie,
    },
    r.id,
  );
  if (uitkomst.fout) redirect(`/wachtlijst/ras/${token}/nestje/${slug}?fout=${encodeURIComponent(uitkomst.fout)}`);
  redirect(`/wachtlijst/${uitkomst.token}?nieuw=1`);
}
