'use server';

import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/controle';
import { createClient } from '@/lib/supabase/server';
import { mailAanpassen, mailBewijsKloptNiet, mailCatteryAanpassen, mailCatteryGoedgekeurd, mailDekkaterAanpassen, mailDekkaterGoedgekeurd, mailGoedgekeurd, mailUitslagKloptNiet, stuurMail } from '@/lib/wachtlijst/mail';
import { katerMap, type Dekkater } from '@/lib/dekkaters';
import { catteryMap, type CatteryProfiel } from '@/lib/cattery';
import { UITSLAG_BUCKET } from '@/lib/testen';
import { BEWIJS_BUCKET } from '@/lib/stamboombewijs';
import { adminClient, isUuid, verkoperEmail } from '@/lib/wachtlijst/server';

async function magControleren() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return isAdmin(data.user?.email);
}

export async function keurGoed(f: FormData) {
  const id = String(f.get('id') ?? '');
  if (!isUuid(id) || !(await magControleren())) return;
  const db = adminClient();
  // Was dit nestje al eerder goedgekeurd? Dan staat er een controledatum zonder reden: na "Aanpassing
  // vragen" blijft de reden staan tot de volgende goedkeuring. Opnieuw goedkeuren na een wijziging door
  // de verkoper (ras, vader, foto moeder e.d. zetten het terug op "wacht") stuurt dan geen tweede
  // "goedgekeurd"-mail: voor de verkoper verandert er niets merkbaars (21 dec 2026).
  const { data: vooraf } = await db
    .from('nests')
    .select('controle_status, controle_reden, gecontroleerd_op')
    .eq('id', id)
    .maybeSingle<{ controle_status: string; controle_reden: string | null; gecontroleerd_op: string | null }>();
  const alEerderGoedgekeurd = Boolean(
    vooraf && (vooraf.controle_status === 'goedgekeurd' || (vooraf.gecontroleerd_op && !vooraf.controle_reden)),
  );
  const { data: nest } = await db
    .from('nests')
    .update({ controle_status: 'goedgekeurd', controle_reden: null, gecontroleerd_op: new Date().toISOString() })
    .eq('id', id)
    .select('id, slug, moeder_naam, owner_id, soort, in_overzicht')
    .single<{ id: string; slug: string; moeder_naam: string; owner_id: string; soort: string; in_overzicht: boolean }>();
  if (nest && !alEerderGoedgekeurd) {
    const aan = await verkoperEmail(nest.owner_id);
    if (aan) {
      const { count } = await db
        .from('nests').select('id', { count: 'exact', head: true }).eq('owner_id', nest.owner_id).neq('id', nest.id);
      // Staat de pagina (link) nu al echt online, dezelfde check als de views? Anders mag de mail niet
      // beweren dat het nestje al in het overzicht staat, ook al heeft de verkoper dat wel aanstaan.
      const { data: vrijgegeven, error: fout } = await db.rpc('nestje_vrijgegeven', { p_nest: nest.id });
      const m = mailGoedgekeurd({
        moeder: nest.moeder_naam, slug: nest.slug, nestId: nest.id,
        herplaatsing: nest.soort === 'herplaatsing', eersteNestje: (count ?? 0) === 0,
        inOverzicht: nest.in_overzicht,
        vrijgegeven: fout ? undefined : (vrijgegeven as boolean | null) ?? undefined,
      });
      await stuurMail(aan, m.onderwerp, m.html);
    }
  }
  revalidatePath('/beheer/controle');
  revalidatePath('/n/[slug]', 'page'); // openbare nestjespagina's tonen deze controle; die worden een uur bewaard
}

export async function keurAf(f: FormData) {
  const id = String(f.get('id') ?? '');
  const reden = String(f.get('reden') ?? '').trim().slice(0, 1000);
  if (!isUuid(id) || !reden || !(await magControleren())) return;
  const db = adminClient();
  const { data: nest } = await db
    .from('nests')
    .update({ controle_status: 'aanpassen', controle_reden: reden, gecontroleerd_op: new Date().toISOString() })
    .eq('id', id)
    .select('id, moeder_naam, owner_id')
    .single<{ id: string; moeder_naam: string; owner_id: string }>();
  if (nest) {
    const aan = await verkoperEmail(nest.owner_id);
    if (aan) {
      const m = mailAanpassen({ moeder: nest.moeder_naam, nestId: nest.id, reden });
      await stuurMail(aan, m.onderwerp, m.html, 'nestje@kattenverzorging.com');
    }
  }
  revalidatePath('/beheer/controle');
  revalidatePath('/n/[slug]', 'page'); // openbare nestjespagina's tonen deze controle; die worden een uur bewaard
}

/**
 * Puur een geheugensteuntje voor jou: zet (of haalt weg) dat jij deze verkoper hier zelf al over
 * gemaild hebt (buiten "Aanpassing vragen" om). Stuurt zelf geen mail en heeft geen effect op de
 * controle — alleen zodat je in de lijst kunt zien welke je al hebt gehad.
 */
export async function zetZelfGemaild(f: FormData) {
  const id = String(f.get('id') ?? '');
  const aan = f.get('aan') === '1';
  if (!isUuid(id) || !(await magControleren())) return;
  const db = adminClient();
  await db.from('nests').update({ zelf_gemaild_op: aan ? new Date().toISOString() : null }).eq('id', id);
  revalidatePath('/beheer/controle');
}

/**
 * Een nestje dat al lang op "aanpassen" staat en waar de verkoper niets meer aan doet: haalt het
 * uit je hoofdlijst (zodat die niet dichtslibt) zonder iets aan de controle zelf te veranderen.
 * Past de verkoper toch nog iets aan, dan springt het nestje vanzelf terug naar "wacht" en verdwijnt
 * dit vanzelf weer.
 */
export async function zetAanpassenGenegeerd(f: FormData) {
  const id = String(f.get('id') ?? '');
  const aan = f.get('aan') === '1';
  if (!isUuid(id) || !(await magControleren())) return;
  const db = adminClient();
  // Terugzetten haalt het nestje ook uit het archief.
  await db
    .from('nests')
    .update(aan ? { aanpassen_genegeerd_op: new Date().toISOString() } : { aanpassen_genegeerd_op: null, controle_gearchiveerd_op: null })
    .eq('id', id);
  revalidatePath('/beheer/controle');
}

/**
 * Genegeerd nestje naar het archief (of terug in de lijst). Het archief telt nergens meer mee, ook
 * niet in de ochtendmail. Past de verkoper iets aan, dan telt het archief vanzelf niet meer
 * (zie gearchiveerdActief). Terug in de lijst = ook niet meer genegeerd.
 */
export async function zetArchief(f: FormData) {
  const id = String(f.get('id') ?? '');
  const aan = f.get('aan') === '1';
  if (!isUuid(id) || !(await magControleren())) return;
  const nu = new Date().toISOString();
  await adminClient()
    .from('nests')
    .update(aan ? { controle_gearchiveerd_op: nu } : { controle_gearchiveerd_op: null, aanpassen_genegeerd_op: null })
    .eq('id', id);
  revalidatePath('/beheer/controle');
}

/** Cattery nagekeken (of weer intrekken). Geldt voor deze verkoper met deze catterynaam. */
export async function zetCattery(f: FormData) {
  const owner = String(f.get('owner_id') ?? '');
  const cattery = String(f.get('cattery') ?? '').trim();
  const aan = f.get('aan') === '1';
  if (!isUuid(owner) || !cattery || !(await magControleren())) return;
  const db = adminClient();
  if (aan) {
    await db.from('catteries_gecontroleerd').upsert({ owner_id: owner, cattery, gecontroleerd_op: new Date().toISOString() });
  } else {
    await db.from('catteries_gecontroleerd').delete().eq('owner_id', owner);
  }
  revalidatePath('/beheer/controle');
  revalidatePath('/n/[slug]', 'page'); // openbare nestjespagina's tonen deze controle; die worden een uur bewaard
}

/** Bewijs van inschrijving goedgekeurd: de cattery telt vanaf nu als gecontroleerd. Bestand gaat weg. */
export async function keurGoedBewijs(f: FormData) {
  const id = String(f.get('id') ?? '');
  const pad = String(f.get('pad') ?? '');
  if (!isUuid(id) || !pad.startsWith(`${id}/`) || !(await magControleren())) return;
  const db = adminClient();
  const { data: nest } = await db
    .from('nests')
    .select('id, owner_id, cattery, stamboom_bewijs')
    .eq('id', id)
    .single<{ id: string; owner_id: string; cattery: string | null; stamboom_bewijs: string | null }>();
  if (!nest || nest.stamboom_bewijs !== pad) return;
  if (nest.cattery?.trim()) {
    await db.from('catteries_gecontroleerd').upsert({ owner_id: nest.owner_id, cattery: nest.cattery, gecontroleerd_op: new Date().toISOString() });
  }
  await db.from('nests').update({ stamboom_bewijs: null, stamboom_bewijs_reden: null }).eq('id', id);
  await db.storage.from(BEWIJS_BUCKET).remove([pad]);
  revalidatePath('/beheer/controle');
  revalidatePath('/n/[slug]', 'page'); // openbare nestjespagina's tonen deze controle; die worden een uur bewaard
}

/** Bewijs van inschrijving afgekeurd: de verkoper krijgt de reden en kan opnieuw uploaden. Bestand gaat weg. */
export async function keurAfBewijs(f: FormData) {
  const id = String(f.get('id') ?? '');
  const pad = String(f.get('pad') ?? '');
  const reden = String(f.get('reden') ?? '').trim().slice(0, 500);
  if (!isUuid(id) || !pad.startsWith(`${id}/`) || !(await magControleren())) return;
  const db = adminClient();
  const { data: nest } = await db
    .from('nests')
    .select('id, moeder_naam, owner_id, stamboom_bewijs')
    .eq('id', id)
    .single<{ id: string; moeder_naam: string; owner_id: string; stamboom_bewijs: string | null }>();
  if (!nest || nest.stamboom_bewijs !== pad) return;
  await db.from('nests').update({ stamboom_bewijs: null, stamboom_bewijs_reden: reden || null }).eq('id', id);
  await db.storage.from(BEWIJS_BUCKET).remove([pad]);
  const aan = await verkoperEmail(nest.owner_id);
  if (aan) {
    const m = mailBewijsKloptNiet({ moeder: nest.moeder_naam, nestId: nest.id, reden });
    await stuurMail(aan, m.onderwerp, m.html, 'nestje@kattenverzorging.com');
  }
  revalidatePath('/beheer/controle');
  revalidatePath('/n/[slug]', 'page'); // openbare nestjespagina's tonen deze controle; die worden een uur bewaard
}

type Test = { test: string; bewijs?: string; status?: string; bekeken_op?: string; beoordeeld?: string };

/** Testuitslag bekeken: klopt of klopt niet. Daarna wordt het bestand meteen verwijderd. */
export async function beoordeelUitslag(f: FormData) {
  const id = String(f.get('id') ?? '');
  const ouder = f.get('ouder') === 'vader' ? 'vader' : 'moeder';
  const pad = String(f.get('pad') ?? '');
  const klopt = f.get('oordeel') === 'klopt';
  const reden = String(f.get('reden') ?? '').trim().slice(0, 500);
  if (!isUuid(id) || !pad.startsWith(`${id}/`) || !(await magControleren())) return;
  const db = adminClient();
  const kolom = ouder === 'vader' ? 'vader_testen' : 'moeder_testen';
  const { data: nest } = await db
    .from('nests')
    .select(`id, moeder_naam, owner_id, ${kolom}`)
    .eq('id', id)
    .single<{ id: string; moeder_naam: string; owner_id: string } & Record<string, Test[] | null>>();
  if (!nest) return;
  const testen = (nest[kolom] ?? []) as Test[];
  const doel = testen.find((t) => t.bewijs === pad);
  if (doel) {
    const nieuw = testen.map((t) => {
      if (t !== doel) return t;
      const { bewijs, ...rest } = t;
      return { ...rest, status: klopt ? 'bekeken' : 'afgekeurd', bekeken_op: new Date().toISOString().slice(0, 10), beoordeeld: bewijs };
    });
    await db.from('nests').update({ [kolom]: nieuw }).eq('id', id);
    if (!klopt) {
      const aan = await verkoperEmail(nest.owner_id);
      if (aan) {
        const m = mailUitslagKloptNiet({ moeder: nest.moeder_naam, nestId: nest.id, test: doel.test, ouder, reden });
        await stuurMail(aan, m.onderwerp, m.html, 'nestje@kattenverzorging.com');
      }
    }
  }
  await db.storage.from('testuitslagen').remove([pad]);
  revalidatePath('/beheer/controle');
  revalidatePath('/n/[slug]', 'page'); // openbare nestjespagina's tonen deze controle; die worden een uur bewaard
}

/**
 * Dekkater goedkeuren. Bewijzen zijn optioneel (15 dec 2026): alleen tests en een stamboom met bewijs krijgen
 * "Bekeken door Nestje", en alle geüploade bestanden worden verwijderd (net als bij nestjes).
 */
export async function keurGoedKater(f: FormData) {
  const id = String(f.get('id') ?? '');
  if (!isUuid(id) || !(await magControleren())) return;
  const db = adminClient();
  const { data: k } = await db.from('dekkaters').select('*').eq('id', id).single<Dekkater>();
  if (!k) return;
  const map = `${katerMap(k.owner_id)}/`;
  const vandaag = new Date().toISOString().slice(0, 10);
  const weg: string[] = [];
  const testen = (k.testen ?? []).map((t) => {
    if (!t.bewijs || !t.bewijs.startsWith(map)) return t;
    weg.push(t.bewijs);
    const { bewijs, ...rest } = t;
    return { ...rest, status: 'bekeken' as const, bekeken_op: vandaag, beoordeeld: bewijs };
  });
  const stamboomBewijs = k.stamboom_bewijs?.startsWith(map) ? k.stamboom_bewijs : null;
  await db
    .from('dekkaters')
    .update({
      testen,
      stamboom_bewijs: null,
      stamboom_bekeken_op: stamboomBewijs ? new Date().toISOString() : k.stamboom_bekeken_op,
      controle_status: 'goedgekeurd',
      controle_reden: null,
      gecontroleerd_op: new Date().toISOString(),
    })
    .eq('id', id);
  if (weg.length) await db.storage.from(UITSLAG_BUCKET).remove(weg);
  if (stamboomBewijs) await db.storage.from(BEWIJS_BUCKET).remove([stamboomBewijs]);
  const aan = await verkoperEmail(k.owner_id);
  if (aan) {
    const { data: p } = await db.from('profielen').select('slug, zichtbaar').eq('owner_id', k.owner_id).maybeSingle<{ slug: string; zichtbaar: boolean }>();
    const m = mailDekkaterGoedgekeurd({
      naam: k.naam,
      slug: p?.zichtbaar ? p.slug : null,
      vinkje: Boolean(stamboomBewijs || k.stamboom_bekeken_op) || testen.some((t) => t.status === 'bekeken'),
      verwijderd: Boolean(stamboomBewijs) || weg.length > 0,
    });
    await stuurMail(aan, m.onderwerp, m.html, 'nestje@kattenverzorging.com');
  }
  revalidatePath('/beheer/controle');
  revalidatePath('/n/[slug]', 'page'); // openbare nestjespagina's tonen deze controle; die worden een uur bewaard
}

/** Dekkater nog niet goed: reden naar de verkoper. De bestanden blijven staan tot hij iets nieuws uploadt. */
export async function keurAfKater(f: FormData) {
  const id = String(f.get('id') ?? '');
  const reden = String(f.get('reden') ?? '').trim().slice(0, 500);
  if (!isUuid(id) || !(await magControleren())) return;
  const db = adminClient();
  const { data: k } = await db
    .from('dekkaters')
    .update({ controle_status: 'aanpassen', controle_reden: reden || null })
    .eq('id', id)
    .select('naam, owner_id')
    .single<{ naam: string; owner_id: string }>();
  if (k) {
    const aan = await verkoperEmail(k.owner_id);
    if (aan) {
      const m = mailDekkaterAanpassen({ naam: k.naam, reden });
      await stuurMail(aan, m.onderwerp, m.html, 'nestje@kattenverzorging.com');
    }
  }
  revalidatePath('/beheer/controle');
  revalidatePath('/n/[slug]', 'page'); // openbare nestjespagina's tonen deze controle; die worden een uur bewaard
}

/**
 * Catteryprofiel goedkeuren: de cattery staat vanaf nu bij Catteries. Het label "Cattery gecontroleerd" (en dekkaters)
 * komt er alleen bij als er een bewijs van inschrijving is bekeken, nu of eerder. Het bestand gaat weg.
 */
export async function keurGoedCattery(f: FormData) {
  const owner = String(f.get('owner_id') ?? '');
  if (!isUuid(owner) || !(await magControleren())) return;
  const db = adminClient();
  const { data: c } = await db.from('cattery_profielen').select('*').eq('owner_id', owner).single<CatteryProfiel>();
  if (!c) return;
  const nu = new Date().toISOString();
  const bewijs = c.bewijs?.startsWith(`${catteryMap(owner)}/`) ? c.bewijs : null;
  await db
    .from('cattery_profielen')
    .update({ controle_status: 'goedgekeurd', controle_reden: null, gecontroleerd_op: nu, bewijs: null })
    .eq('owner_id', owner);
  const { data: eerder } = await db.from('catteries_gecontroleerd').select('owner_id').eq('owner_id', owner).maybeSingle<{ owner_id: string }>();
  const label = Boolean(bewijs || eerder);
  if (label) await db.from('catteries_gecontroleerd').upsert({ owner_id: owner, cattery: c.cattery, gecontroleerd_op: nu });
  if (bewijs) await db.storage.from(BEWIJS_BUCKET).remove([bewijs]);
  const aan = await verkoperEmail(owner);
  if (aan) {
    const { data: p } = await db.from('profielen').select('slug, zichtbaar').eq('owner_id', owner).maybeSingle<{ slug: string; zichtbaar: boolean }>();
    const m = mailCatteryGoedgekeurd({ cattery: c.cattery, slug: p?.zichtbaar ? p.slug : null, label, metBewijs: Boolean(bewijs) });
    await stuurMail(aan, m.onderwerp, m.html, 'nestje@kattenverzorging.com');
  }
  revalidatePath('/beheer/controle');
  revalidatePath('/n/[slug]', 'page'); // openbare nestjespagina's tonen deze controle; die worden een uur bewaard
  revalidatePath('/catteries');
}

/**
 * Catteryprofiel nog niet goed: reden naar de verkoper. Het bestand blijft staan tot hij iets nieuws uploadt. Stond de
 * cattery al bij Catteries en ging het alleen om het bewijs, dan blijft hij staan (zonder label) en gaat het bestand weg.
 */
export async function keurAfCattery(f: FormData) {
  const owner = String(f.get('owner_id') ?? '');
  const reden = String(f.get('reden') ?? '').trim().slice(0, 500);
  if (!isUuid(owner) || !(await magControleren())) return;
  const db = adminClient();
  const { data: nu } = await db.from('cattery_profielen').select('controle_status, bewijs').eq('owner_id', owner)
    .single<{ controle_status: string; bewijs: string | null }>();
  if (!nu) return;
  const blijftStaan = nu.controle_status === 'goedgekeurd';
  const { data: c } = await db
    .from('cattery_profielen')
    .update(blijftStaan ? { bewijs: null } : { controle_status: 'aanpassen', controle_reden: reden || null })
    .eq('owner_id', owner)
    .select('cattery')
    .single<{ cattery: string }>();
  if (c) {
    if (blijftStaan && nu.bewijs?.startsWith(`${catteryMap(owner)}/`)) await db.storage.from(BEWIJS_BUCKET).remove([nu.bewijs]);
    const aan = await verkoperEmail(owner);
    if (aan) {
      const m = mailCatteryAanpassen({ cattery: c.cattery, reden, blijftStaan });
      await stuurMail(aan, m.onderwerp, m.html, 'nestje@kattenverzorging.com');
    }
  }
  revalidatePath('/beheer/controle');
  revalidatePath('/n/[slug]', 'page'); // openbare nestjespagina's tonen deze controle; die worden een uur bewaard
}
