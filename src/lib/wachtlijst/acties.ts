import { CONFIG, fotoUrl } from '@/lib/config';
import { kittenWeergaveNaam, metWeergaveNamen } from '@/lib/kittennaam';
import { ADMIN_EMAILS } from '@/lib/controle';
import {
  aftelling, datumISONL, GEBOORTE_MARGE_DAGEN, geboorteMarge, herplaatsingNaam, normaliseerNummer, plusDagenISO, prijsRangeNL,
  rasDelen, vandaagISO,
} from '@/lib/nest';
import {
  mailAanbod, mailAanmeldingOntvangen, mailDoorgeschoven, mailGeaccepteerdKoper, mailGeboren, mailNestVol,
  mailNieuwNestRas, mailRasHerinnering, mailReserveringGeannuleerd, mailVerkoperGeboorteLaatste, mailVerkoperGeboorteVraag,
  mailVerkoperNieuweAanmelding, mailVerkoperNietBegonnen, mailVerkoperOnafgemaakteNestje,
  mailVerkoperReactie, mailVerkoperWachtlijstHerinnering, mailVerwijderdVanWachtlijst, stuurMail,
} from './mail';
import { AANBOD_UREN, adminClient, ALLE_RASSEN, type Aanmelding, verkoperEmail } from './server';

type NestRij = {
  id: string; owner_id: string; slug: string; moeder_naam: string; geboortedatum: string;
  verhuisleeftijd_weken: number; afgerond: boolean; verborgen?: boolean | null;
  moeder_ras: string | null; vader_ras: string | null; stamboom: boolean | null;
  wachtlijst_herinnerd_op?: string | null;
  whatsapp_nummer: string | null;
  verwijderd_op?: string | null;
  aangemaakt_op?: string | null;
  geboorte_bevestigd_op?: string | null;
  soort?: string | null;
};
type KittenRij = { id: string; nest_id: string; naam: string; geslacht: 'kater' | 'poes' | null; vacht: string | null; status: string; notitie?: string | null };
export type WachtRij = {
  id: string; nest_id: string; naam: string; email: string | null; woonplaats: string;
  voorkeur_geslacht: 'kater' | 'poes' | 'geen'; voorkeur_vacht: string | null;
  motivatie: string | null; telefoon: string | null; notitie: string | null; handmatig: boolean;
  aangemeld_op: string; status: 'wachtend' | 'aangeboden' | 'geaccepteerd' | 'afgemeld' | 'gesloten';
  kitten_id: string | null; aanbod_verloopt_op: string | null; geweigerd_aantal: number; token: string;
  geboren_mail_op: string | null;
};

const NEST_VELDEN =
  'id, owner_id, slug, moeder_naam, geboortedatum, verhuisleeftijd_weken, afgerond, verborgen, moeder_ras, vader_ras, stamboom, wachtlijst_herinnerd_op, whatsapp_nummer, verwijderd_op, aangemaakt_op, geboorte_bevestigd_op, soort';
const db = () => adminClient();

const kittenOmschrijving = (k: KittenRij) => [k.geslacht ?? '', k.vacht ?? ''].filter(Boolean).join(', ') || k.naam;

/**
 * Het aanbod via de wachtlijst gaat over één kitten (wachtlijst.kitten_id). Verhuist dat kitten alleen samen
 * met andere (gewoon nestje of vondelingen, samen_soort 'alleen'), dan gaat het aanbod over het hele groepje:
 * namen "Tijger en Muis", omschrijving per kitten, en alle ids (voor de notitie). Anders alleen dit kitten.
 */
export async function groepjeVan(kitten: KittenRij): Promise<{ naam: string; omschrijving: string; samen: boolean; ids: string[] }> {
  // Zonder eigen naam ("Kitten 1") heet het kitten in de mails zoals op de nestjespagina: "Zwarte kater".
  const los = { naam: kittenWeergaveNaam(kitten), omschrijving: kittenOmschrijving(kitten), samen: false, ids: [kitten.id] };
  const { data: k } = await db()
    .from('kittens').select('samen_groep, samen_soort').eq('id', kitten.id)
    .maybeSingle<{ samen_groep: string | null; samen_soort: string | null }>();
  if (!k?.samen_groep || k.samen_soort !== 'alleen') return los;
  const { data: groep } = await db()
    .from('kittens').select('id, nest_id, naam, geslacht, vacht, status')
    .eq('nest_id', kitten.nest_id).eq('samen_groep', k.samen_groep).order('volgorde')
    .returns<KittenRij[]>();
  if (!groep || groep.length < 2) return los;
  const groepNamen = metWeergaveNamen(groep);
  return {
    naam: herplaatsingNaam(groepNamen.map((x) => x.naam)),
    omschrijving: groepNamen.map((x) => `${x.naam}: ${kittenOmschrijving(x)}`).join('; '),
    samen: true,
    ids: groep.map((x) => x.id),
  };
}

export async function haalNest(id: string) {
  const { data } = await db().from('nests').select(NEST_VELDEN).eq('id', id).maybeSingle<NestRij>();
  return data;
}

export async function haalNestOpSlug(slug: string) {
  const { data } = await db().from('nests').select(NEST_VELDEN).eq('slug', slug).maybeSingle<NestRij>();
  return data;
}

/** Kun je je nog aanmelden? Verwacht nestje, of geboren met nog kittens vrij of onder optie. */
export async function nestIsOpen(nest: NestRij) {
  if (nest.afgerond || nest.verborgen) return false;
  if (aftelling(nest.geboortedatum, nest.verhuisleeftijd_weken).verwacht) return true;
  const { count } = await db()
    .from('kittens').select('id', { count: 'exact', head: true })
    .eq('nest_id', nest.id).in('status', ['vrij', 'optie']);
  return (count ?? 0) > 0;
}

/**
 * Hoeveel kittens van dit nestje nu vrij zijn (niet onder optie, niet verhuisd). Gebruikt om te bepalen of
 * rechtstreeks WhatsApp-contact sneller is dan de wachtlijst (zie /n/[slug]/wachtlijst).
 */
export async function telVrijeKittens(nestId: string) {
  const { count } = await db()
    .from('kittens').select('id', { count: 'exact', head: true })
    .eq('nest_id', nestId).eq('status', 'vrij');
  return count ?? 0;
}

/**
 * Kittens die alleen samen verhuizen hebben altijd dezelfde status. Gaat er via de wachtlijst één van
 * status `van` naar `naar`, dan gaan de maatjes mee:
 *   - herplaatsing: alle andere kittens van die pagina;
 *   - gewoon nestje of vondelingen: de kittens uit hetzelfde groepje met samen_soort 'alleen'.
 * (Het beheer doet hetzelfde bij een statuswissel met de hand.) Los kitten of 'liefst samen': niets.
 */
async function volgMaatjes(kittenId: string, van: string, naar: string) {
  const { data: k } = await db()
    .from('kittens').select('nest_id, samen_groep, samen_soort').eq('id', kittenId)
    .maybeSingle<{ nest_id: string; samen_groep: string | null; samen_soort: string | null }>();
  if (!k) return;
  const { data: nest } = await db().from('nests').select('soort').eq('id', k.nest_id).maybeSingle<{ soort: string | null }>();
  if (nest?.soort === 'herplaatsing') {
    await db().from('kittens').update({ status: naar }).eq('nest_id', k.nest_id).neq('id', kittenId).eq('status', van);
    return;
  }
  if (!k.samen_groep || k.samen_soort !== 'alleen') return;
  await db()
    .from('kittens').update({ status: naar })
    .eq('nest_id', k.nest_id).eq('samen_groep', k.samen_groep).neq('id', kittenId).eq('status', van);
}

/** Eerste foto van een kitten als volledige link, of null. */
export async function eersteFoto(kittenId: string) {
  const { data } = await db()
    .from('kitten_photos').select('storage_path').eq('kitten_id', kittenId).order('volgorde').limit(1).maybeSingle<{ storage_path: string }>();
  return data ? fotoUrl(data.storage_path) : null;
}

// ─── Koper meldt zich aan voor een nestje ───────────────────────

export async function aanmeldenVoorNest(nest: NestRij, g: Aanmelding, viaRasId?: string, telefoon?: string | null) {
  if (!(await nestIsOpen(nest))) return { fout: 'Dit nestje neemt geen aanmeldingen meer aan. Alle kittens hebben al een plek.' };

  const { data: bestaand } = await db()
    .from('wachtlijst').select('id, token')
    .eq('nest_id', nest.id).eq('email', g.email).in('status', ['wachtend', 'aangeboden', 'geaccepteerd'])
    .maybeSingle<{ id: string; token: string }>();
  if (bestaand) return { token: bestaand.token, alBekend: true };

  const { data, error } = await db()
    .from('wachtlijst').insert({ nest_id: nest.id, ...g, telefoon: telefoon ?? null, via_ras_id: viaRasId ?? null })
    .select('token').single<{ token: string }>();
  if (error || !data) {
    console.error(error);
    return { fout: 'Aanmelden lukte niet. Probeer het over een paar minuten opnieuw.' };
  }

  const verwacht = aftelling(nest.geboortedatum, nest.verhuisleeftijd_weken).verwacht;
  const herplaatsing = nest.soort === 'herplaatsing';
  const m = mailAanmeldingOntvangen({ naam: g.naam, moeder: nest.moeder_naam, slug: nest.slug, token: data.token, verwacht, herplaatsing });
  await stuurMail(g.email, m.onderwerp, m.html);
  const ve = await verkoperEmail(nest.owner_id);
  if (ve) {
    const v = mailVerkoperNieuweAanmelding({
      nestId: nest.id, moeder: nest.moeder_naam, naam: g.naam, woonplaats: g.woonplaats,
      voorkeur_geslacht: g.voorkeur_geslacht, voorkeur_vacht: g.voorkeur_vacht, motivatie: g.motivatie,
      herplaatsing, email: g.email, telefoon: telefoon ?? null,
    });
    await stuurMail(ve, v.onderwerp, v.html, g.email);
  }
  return { token: data.token };
}

// ─── Acties van de verkoper (altijd met controle op eigenaar) ───

async function rijVanEigenaar(rijId: string, ownerId: string) {
  const { data: rij } = await db().from('wachtlijst').select('*').eq('id', rijId).maybeSingle<WachtRij>();
  if (!rij) return null;
  const nest = await haalNest(rij.nest_id);
  if (!nest || nest.owner_id !== ownerId) return null;
  return { rij, nest };
}

/**
 * Verkoper voegt zelf iemand toe die via een ander kanaal (WhatsApp, Marktplaats, mondeling)
 * interesse toonde. Zo iemand heeft nooit zelf iets bij Nestje ingevuld: geen e-mailadres, dus
 * ook nooit automatische mail van Nestje. De verkoper regelt het contact zelf.
 */
export async function toevoegenHandmatig(
  nestId: string,
  ownerId: string,
  g: { naam: string; woonplaats: string; telefoon: string | null; notitie: string | null },
) {
  const nest = await haalNest(nestId);
  if (!nest || nest.owner_id !== ownerId) return { fout: 'Dit nestje hoort niet bij jou.' };
  if (!g.naam.trim()) return { fout: 'Vul een naam in.' };
  const telRuw = g.telefoon?.trim() ?? '';
  const telefoon = telRuw ? normaliseerNummer(telRuw) : null;
  if (telRuw && !telefoon) return { fout: 'Dit telefoonnummer klopt niet. Gebruik bijvoorbeeld 06 12345678.' };

  const { error } = await db().from('wachtlijst').insert({
    nest_id: nest.id,
    naam: g.naam.trim(),
    woonplaats: g.woonplaats.trim(),
    telefoon,
    notitie: g.notitie?.trim() || null,
    email: null,
    voorkeur_geslacht: 'geen',
    handmatig: true,
  });
  if (error) {
    console.error(error);
    return { fout: 'Toevoegen lukte niet. Probeer het opnieuw.' };
  }
  return { ok: true };
}

/**
 * "Ik heb ze al gesproken" (uitbreiding 43): sommige verkopers bellen of appen wachtlijst-mensen
 * gewoon buiten Nestje om, bijvoorbeeld bij een verwacht nestje waar nog geen kitten te geven valt.
 * Nestje weet daar niets van en stuurt na een paar dagen alsnog de "mensen wachten op je
 * reactie"-herinnering. Deze actie zet dezelfde klok die die mail al gebruikt alvast vooruit, zonder
 * verder iets aan de wachtlijst te wijzigen, zodat de herinnering pas weer komt als zich daarna
 * iemand nieuw aanmeldt.
 */
export async function herinneringUitstellen(nestId: string, ownerId: string) {
  const nest = await haalNest(nestId);
  if (!nest || nest.owner_id !== ownerId) return { fout: 'Dit nestje hoort niet bij jou.' };
  const { error } = await db().from('nests').update({ wachtlijst_herinnerd_op: new Date().toISOString() }).eq('id', nest.id);
  if (error) {
    console.error(error);
    return { fout: 'Dat lukte niet. Probeer het opnieuw.' };
  }
  return { ok: true };
}

/**
 * Dagelijks: nestjes die de verkoper zelf meer dan 7 dagen geleden verwijderde, worden nu pas
 * echt gewist (foto's uit de opslag, en de rij zelf — on delete cascade ruimt kittens, wachtlijst
 * en foto-rijen vanzelf mee op). Die week geeft ruimte voor een vergissing: zolang dit niet is
 * langsgekomen, kan de beheerder het nestje nog terugzetten door verwijderd_op weer op null te
 * zetten (handmatig, via Supabase — geen knop in de app, dat is bewust zo gekozen).
 */
export async function verwijderdeNestjesOpruimen() {
  const drempel = new Date(Date.now() - 7 * 864e5).toISOString();
  const d = db();
  const { data: nesten } = await d
    .from('nests')
    .select('id, moeder_foto, vader_foto, stamboom_bewijs, moeder_testen, vader_testen')
    .not('verwijderd_op', 'is', null)
    .lt('verwijderd_op', drempel);

  let n = 0;
  for (const nest of nesten ?? []) {
    const [{ data: nestFotos }, { data: kittens }] = await Promise.all([
      d.from('nest_photos').select('storage_path').eq('nest_id', nest.id),
      d.from('kittens').select('id').eq('nest_id', nest.id),
    ]);
    const kittenIds = (kittens ?? []).map((k) => k.id);
    const { data: kittenFotos } = kittenIds.length
      ? await d.from('kitten_photos').select('storage_path').in('kitten_id', kittenIds)
      : { data: [] as { storage_path: string }[] };

    const paden = [
      ...[nest.moeder_foto, nest.vader_foto].filter((p): p is string => Boolean(p)),
      ...(nestFotos ?? []).map((f) => f.storage_path),
      ...(kittenFotos ?? []).map((f) => f.storage_path),
    ];
    if (paden.length) await d.storage.from(CONFIG.fotoBucket).remove(paden);

    const uitslagen = [...(nest.moeder_testen ?? []), ...(nest.vader_testen ?? [])]
      .map((t: { bewijs?: string | null }) => t?.bewijs)
      .filter((p): p is string => Boolean(p));
    if (uitslagen.length) await d.storage.from('testuitslagen').remove(uitslagen);
    if (nest.stamboom_bewijs) await d.storage.from('stamboombewijs').remove([nest.stamboom_bewijs]);

    const { error } = await d.from('nests').delete().eq('id', nest.id);
    if (!error) n++;
  }
  return n;
}

export async function aanbieden(rijId: string, kittenId: string, ownerId: string) {
  const r = await rijVanEigenaar(rijId, ownerId);
  if (!r) return { fout: 'Deze aanmelding hoort niet bij jouw nestjes.' };
  if (r.rij.status !== 'wachtend') return { fout: 'Je kunt alleen iemand een kitten aanbieden die nog wacht.' };

  // Kitten van vrij naar optie, alleen als het echt nog vrij is en bij dit nestje hoort.
  const { data: kitten } = await db()
    .from('kittens').update({ status: 'optie' })
    .eq('id', kittenId).eq('nest_id', r.nest.id).eq('status', 'vrij')
    .select('id, nest_id, naam, geslacht, vacht, status').maybeSingle<KittenRij>();
  if (!kitten) return { fout: 'Dit kitten is niet meer vrij. Ververs de pagina.' };
  await volgMaatjes(kitten.id, 'vrij', 'optie');

  const verlooptOp = new Date(Date.now() + AANBOD_UREN * 3600e3);
  const { error } = await db()
    .from('wachtlijst').update({ status: 'aangeboden', kitten_id: kitten.id, aanbod_verloopt_op: verlooptOp.toISOString() })
    .eq('id', r.rij.id).eq('status', 'wachtend');
  if (error) {
    await db().from('kittens').update({ status: 'vrij' }).eq('id', kitten.id).eq('status', 'optie');
    await volgMaatjes(kitten.id, 'optie', 'vrij');
    return { fout: 'Aanbieden lukte niet. Probeer het opnieuw.' };
  }
  if (r.rij.email) {
    const g = await groepjeVan(kitten);
    const m = mailAanbod({
      naam: r.rij.naam, moeder: r.nest.moeder_naam, kitten: g.naam,
      omschrijving: g.omschrijving, token: r.rij.token, verlooptOp,
      slug: r.nest.slug, kittenId: kitten.id, foto: await eersteFoto(kitten.id), samen: g.samen,
    });
    await stuurMail(r.rij.email, m.onderwerp, m.html);
  }
  return { ok: true };
}

/**
 * Alleen voor zelf toegevoegde (handmatig) aanmeldingen: de verkoper regelt het contact al zelf,
 * dus geen 72-uur-aanbod-met-mail, maar direct een kitten aan haar/hem geven.
 */
export async function reserverenHandmatig(rijId: string, kittenId: string, ownerId: string) {
  const r = await rijVanEigenaar(rijId, ownerId);
  if (!r) return { fout: 'Deze aanmelding hoort niet bij jouw nestjes.' };
  if (!r.rij.handmatig) return { fout: 'Deze actie is alleen voor zelf toegevoegde aanmeldingen.' };
  if (r.rij.status !== 'wachtend') return { fout: 'Je kunt alleen iemand een kitten geven die nog wacht.' };

  const { data: kitten } = await db()
    .from('kittens').update({ status: 'gereserveerd' })
    .eq('id', kittenId).eq('nest_id', r.nest.id).eq('status', 'vrij')
    .select('id, naam').maybeSingle<{ id: string; naam: string }>();
  if (!kitten) return { fout: 'Dit kitten is niet meer vrij. Ververs de pagina.' };
  await volgMaatjes(kitten.id, 'vrij', 'gereserveerd');

  const { error } = await db()
    .from('wachtlijst').update({ status: 'geaccepteerd', kitten_id: kitten.id, aanbod_verloopt_op: null })
    .eq('id', r.rij.id).eq('status', 'wachtend');
  if (error) {
    await db().from('kittens').update({ status: 'vrij' }).eq('id', kitten.id).eq('status', 'gereserveerd');
    await volgMaatjes(kitten.id, 'gereserveerd', 'vrij');
    return { fout: 'Reserveren lukte niet. Probeer het opnieuw.' };
  }
  return { ok: true };
}

/** Aanbod terug naar de wachtlijst: bij weigeren, verlopen of intrekken. Kitten weer vrij als het nog onder optie stond. */
async function aanbodTerug(rij: WachtRij, meetellen: boolean) {
  await db()
    .from('wachtlijst')
    .update({
      status: 'wachtend', kitten_id: null, aanbod_verloopt_op: null,
      ...(meetellen ? { geweigerd_aantal: rij.geweigerd_aantal + 1 } : {}),
    })
    .eq('id', rij.id).eq('status', 'aangeboden');
  if (rij.kitten_id) {
    await db().from('kittens').update({ status: 'vrij' }).eq('id', rij.kitten_id).eq('status', 'optie');
    await volgMaatjes(rij.kitten_id, 'optie', 'vrij');
  }
}

export async function intrekken(rijId: string, ownerId: string) {
  const r = await rijVanEigenaar(rijId, ownerId);
  if (!r) return { fout: 'Deze aanmelding hoort niet bij jouw nestjes.' };
  if (r.rij.status !== 'aangeboden') return { fout: 'Er staat geen aanbod open.' };
  await aanbodTerug(r.rij, false);
  return { ok: true };
}

export async function doorschuiven(rijId: string, naarNestId: string, ownerId: string) {
  const r = await rijVanEigenaar(rijId, ownerId);
  if (!r) return { fout: 'Deze aanmelding hoort niet bij jouw nestjes.' };
  if (r.rij.status !== 'wachtend') return { fout: 'Je kunt alleen iemand doorschuiven die nog wacht.' };
  const naar = await haalNest(naarNestId);
  if (!naar || naar.owner_id !== ownerId || naar.id === r.nest.id) return { fout: 'Kies een ander nestje van jezelf.' };
  if (!(await nestIsOpen(naar))) return { fout: 'Dat nestje neemt geen aanmeldingen meer aan.' };

  if (r.rij.email) {
    const { count } = await db()
      .from('wachtlijst').select('id', { count: 'exact', head: true })
      .eq('nest_id', naar.id).eq('email', r.rij.email).in('status', ['wachtend', 'aangeboden', 'geaccepteerd']);
    if (count) return { fout: `${r.rij.naam} staat al op de wachtlijst van dat nestje.` };
  }

  // nest_id verandert, aangemeld_op blijft: de plek gaat mee.
  const { error } = await db()
    .from('wachtlijst').update({ nest_id: naar.id, geboren_mail_op: null }).eq('id', r.rij.id).eq('status', 'wachtend');
  if (error) return { fout: 'Doorschuiven lukte niet. Probeer het opnieuw.' };
  if (r.rij.email) {
    const m = mailDoorgeschoven({
      naam: r.rij.naam, vanMoeder: r.nest.moeder_naam, naarMoeder: naar.moeder_naam, naarSlug: naar.slug, token: r.rij.token,
    });
    await stuurMail(r.rij.email, m.onderwerp, m.html);
  }
  return { ok: true };
}

/** Verkoper schrijft of wijzigt zijn eigen aantekening bij iemand op de wachtlijst. Alleen voor de verkoper zichtbaar. */
export async function notitieWijzigen(rijId: string, ownerId: string, notitie: string | null) {
  const r = await rijVanEigenaar(rijId, ownerId);
  if (!r) return { fout: 'Deze aanmelding hoort niet bij jouw nestjes.' };
  await db().from('wachtlijst').update({ notitie: notitie?.trim() || null }).eq('id', r.rij.id);
  return { ok: true };
}

export async function verwijderen(rijId: string, ownerId: string) {
  const r = await rijVanEigenaar(rijId, ownerId);
  if (!r) return { fout: 'Deze aanmelding hoort niet bij jouw nestjes.' };
  if (r.rij.status === 'aangeboden') await aanbodTerug(r.rij, false);
  await db().from('wachtlijst').update({ status: 'afgemeld', gesloten_op: new Date().toISOString() }).eq('id', r.rij.id);
  if (r.rij.email) {
    const m = mailVerwijderdVanWachtlijst({ naam: r.rij.naam, moeder: r.nest.moeder_naam, herplaatsing: r.nest.soort === 'herplaatsing' });
    await stuurMail(r.rij.email, m.onderwerp, m.html);
  }
  return { ok: true };
}

/**
 * Reservering gaat niet door. Het kitten gaat terug naar Vrij (als het op Gereserveerd stond)
 * en de koper komt terug op de wachtlijst met zijn oude plek, of gaat van de lijst af.
 */
export async function reserveringAnnuleren(rijId: string, ownerId: string, terugOpLijst: boolean) {
  const r = await rijVanEigenaar(rijId, ownerId);
  if (!r) return { fout: 'Deze aanmelding hoort niet bij jouw nestjes.' };
  if (r.rij.status !== 'geaccepteerd') return { fout: 'Er is geen reservering om te annuleren.' };

  let kittenNaam = 'het kitten';
  if (r.rij.kitten_id) {
    const { data: k } = await db()
      .from('kittens').select('id, nest_id, naam, geslacht, vacht, status').eq('id', r.rij.kitten_id).maybeSingle<KittenRij>();
    if (k) kittenNaam = (await groepjeVan(k)).naam;
    await db().from('kittens').update({ status: 'vrij' }).eq('id', r.rij.kitten_id).eq('status', 'gereserveerd');
    await volgMaatjes(r.rij.kitten_id, 'gereserveerd', 'vrij');
  }
  await db()
    .from('wachtlijst')
    .update(
      terugOpLijst
        ? { status: 'wachtend', kitten_id: null, aanbod_verloopt_op: null }
        : { status: 'afgemeld', gesloten_op: new Date().toISOString() },
    )
    .eq('id', r.rij.id);

  if (r.rij.email) {
    const m = mailReserveringGeannuleerd({
      naam: r.rij.naam, moeder: r.nest.moeder_naam, kitten: kittenNaam, slug: r.nest.slug, token: r.rij.token, terugOpLijst,
    });
    await stuurMail(r.rij.email, m.onderwerp, m.html);
  }
  return { ok: true };
}

// ─── Reactie van de koper op een aanbod ─────────────────────────

export async function reageerOpAanbod(token: string, ja: boolean) {
  const { data: rij } = await db().from('wachtlijst').select('*').eq('token', token).maybeSingle<WachtRij>();
  if (!rij || rij.status !== 'aangeboden' || !rij.kitten_id) return { fout: 'Dit aanbod staat niet meer open.' };
  const nest = await haalNest(rij.nest_id);
  const { data: kitten } = await db()
    .from('kittens').select('id, nest_id, naam, geslacht, vacht, status, notitie').eq('id', rij.kitten_id).maybeSingle<KittenRij>();
  if (!nest || !kitten) return { fout: 'Dit aanbod staat niet meer open.' };

  if (rij.aanbod_verloopt_op && new Date(rij.aanbod_verloopt_op) < new Date()) {
    await verlopenAfhandelen(rij, nest, kitten);
    return { fout: 'De 72 uur om te reageren zijn voorbij. Je staat nog wel op de wachtlijst.' };
  }

  const ve = await verkoperEmail(nest.owner_id);
  const g = await groepjeVan(kitten);
  if (ja) {
    const { data: gelukt } = await db()
      .from('kittens').update({ status: 'gereserveerd' }).eq('id', kitten.id).eq('status', 'optie').select('id').maybeSingle();
    if (gelukt) await volgMaatjes(kitten.id, 'optie', 'gereserveerd');
    if (!gelukt) {
      await aanbodTerug(rij, false);
      return { fout: 'De verkoper heeft dit kitten intussen anders ingedeeld. Je staat nog wel op de wachtlijst.' };
    }
    await db().from('wachtlijst').update({ status: 'geaccepteerd', aanbod_verloopt_op: null }).eq('id', rij.id);
    // Notitie (alleen voor de verkoper zichtbaar) vullen met de gegevens van de koper, maar alleen als er nog niets in stond.
    // Bij een groepje dat alleen samen verhuist: bij elk kitten van het groepje (dat nog geen notitie had).
    const notitie = `Via wachtlijst: ${rij.naam}, ${rij.woonplaats}, ${rij.email}`;
    await db().from('kittens').update({ notitie }).in('id', g.ids).is('notitie', null);
    if (rij.email) {
      const mk = mailGeaccepteerdKoper({ naam: rij.naam, moeder: nest.moeder_naam, kitten: g.naam, slug: nest.slug, verkoperEmail: ve, samen: g.samen });
      await stuurMail(rij.email, mk.onderwerp, mk.html, ve ?? undefined);
    }
    if (ve) {
      const mv = mailVerkoperReactie({ nestId: nest.id, moeder: nest.moeder_naam, naam: rij.naam, kitten: g.naam, soort: 'ja', samen: g.samen });
      await stuurMail(ve, mv.onderwerp, mv.html, rij.email ?? undefined);
    }
    return { ok: true, kitten: g.naam };
  }

  await aanbodTerug(rij, true);
  if (ve) {
    const mv = mailVerkoperReactie({ nestId: nest.id, moeder: nest.moeder_naam, naam: rij.naam, kitten: g.naam, soort: 'nee', samen: g.samen });
    await stuurMail(ve, mv.onderwerp, mv.html);
  }
  return { ok: true, kitten: g.naam };
}

async function verlopenAfhandelen(rij: WachtRij, nest: NestRij, kitten: KittenRij | null) {
  await aanbodTerug(rij, true);
  const ve = await verkoperEmail(nest.owner_id);
  if (ve) {
    const g = kitten ? await groepjeVan(kitten) : null;
    const mv = mailVerkoperReactie({ nestId: nest.id, moeder: nest.moeder_naam, naam: rij.naam, kitten: g?.naam ?? 'het kitten', soort: 'verlopen', samen: g?.samen });
    await stuurMail(ve, mv.onderwerp, mv.html);
  }
}

/** Alle verlopen aanbiedingen afhandelen; eventueel alleen voor de nestjes van één verkoper. */
export async function verlopenAanbiedingen(nestIds?: string[]) {
  let q = db().from('wachtlijst').select('*').eq('status', 'aangeboden').lt('aanbod_verloopt_op', new Date().toISOString());
  if (nestIds) q = q.in('nest_id', nestIds);
  const { data } = await q.returns<WachtRij[]>();
  for (const rij of data ?? []) {
    const nest = await haalNest(rij.nest_id);
    if (!nest) continue;
    const { data: kitten } = rij.kitten_id
      ? await db().from('kittens').select('id, nest_id, naam, geslacht, vacht, status').eq('id', rij.kitten_id).maybeSingle<KittenRij>()
      : { data: null };
    await verlopenAfhandelen(rij, nest, kitten);
  }
  return data?.length ?? 0;
}

// ─── Dagelijkse taken (cron) ────────────────────────────────────

/**
 * Zijn de kittens echt geboren? Een uitgerekende datum die voorbij is zegt dat nog niet: een poes
 * bevalt zelden op de dag. Pas als de verkoper het bevestigt telt het:
 *   - met de knop "De kittens zijn er" in beheer, of door de geboortedatum aan te passen naar vandaag
 *     of eerder (beide zetten geboorte_bevestigd_op);
 *   - of doordat er al een kittenfoto is (dan zijn ze er duidelijk).
 * Een ingevuld geslacht telt níet: verkopers vullen dat soms alvast in vóór de geboorte (10 dec 2026:
 * zo ging bij Miyah de geboortemail te vroeg uit).
 * Een nestje dat niet als verwacht nestje begon (aangemaakt op of na de geboortedatum) is altijd geboren.
 */
function geboorteBevestigd(nest: NestRij, kittens: { kitten_photos: { id: string }[] }[]) {
  if (nest.geboorte_bevestigd_op) return true;
  if (!nest.aangemaakt_op || vandaagISO(new Date(nest.aangemaakt_op)) >= nest.geboortedatum) return true;
  return kittens.some((k) => k.kitten_photos.length > 0);
}

/**
 * "De kittens zijn geboren" voor wie zich vóór de geboorte aanmeldde. Wacht tot de geboorte is
 * bevestigd (zie geboorteBevestigd); tot dan blijft de aanmelding ongemarkeerd, zodat de mail
 * alsnog komt zodra de verkoper het laat weten.
 */
export async function geborenMails() {
  const vandaag = vandaagISO();
  const { data } = await db()
    .from('wachtlijst').select('*').eq('status', 'wachtend').is('geboren_mail_op', null).returns<WachtRij[]>();
  let n = 0;
  const nesten = new Map<string, { nest: NestRij | null; aantal: number; bevestigd: boolean }>();
  for (const rij of data ?? []) {
    if (!nesten.has(rij.nest_id)) {
      const nest = await haalNest(rij.nest_id);
      const { data: ks } = await db()
        .from('kittens').select('kitten_photos(id)').eq('nest_id', rij.nest_id)
        .returns<{ kitten_photos: { id: string }[] }[]>();
      const kittens = ks ?? [];
      nesten.set(rij.nest_id, { nest, aantal: kittens.length, bevestigd: nest ? geboorteBevestigd(nest, kittens) : false });
    }
    const { nest, aantal, bevestigd } = nesten.get(rij.nest_id)!;
    if (!nest || nest.geboortedatum > vandaag || aantal === 0 || !bevestigd) continue;
    // Alleen wie zich vóór de geboortedatum aanmeldde; anderen markeren we zonder mail.
    if (rij.aangemeld_op.slice(0, 10) < nest.geboortedatum && rij.email) {
      const m = mailGeboren({ naam: rij.naam, moeder: nest.moeder_naam, slug: nest.slug, token: rij.token, aantal });
      await stuurMail(rij.email, m.onderwerp, m.html);
      n++;
    }
    await db().from('wachtlijst').update({ geboren_mail_op: new Date().toISOString() }).eq('id', rij.id);
  }
  return n;
}

function regelVoor(n: { geboortedatum: string; verhuisleeftijd_weken: number; woonplaats?: string | null; vrij?: number; prijs_van?: number | null; prijs_tot?: number | null }) {
  const a = aftelling(n.geboortedatum, n.verhuisleeftijd_weken);
  const delen = [
    n.woonplaats,
    a.verwacht ? 'verwacht nestje' : `${n.vrij ?? 0} vrij`,
    a.verwacht ? '' : a.wekenTeGaan > 0 ? `verhuizen over ${a.wekenTeGaan} wk` : 'mogen verhuizen',
    prijsRangeNL(n.prijs_van, n.prijs_tot) ?? '',
  ];
  return delen.filter(Boolean).join(' · ');
}

const rassenVan = (n: { moeder_ras: string | null; vader_ras: string | null }) =>
  [...new Set([...rasDelen(n.moeder_ras), ...rasDelen(n.vader_ras)].map((r) => r.toLowerCase()))];

type OverzichtRij = {
  slug: string; moeder_naam: string; woonplaats: string | null; moeder_ras: string | null; vader_ras: string | null;
  stamboom: boolean | null; geboortedatum: string; verhuisleeftijd_weken: number; prijs_van: number | null; prijs_tot: number | null; vrij: number;
  vermoedelijk_ras?: string | null;
};

/** Nestje vol of afgerond: wachtenden krijgen één mail met alternatieven, daarna sluit de lijst. */
export async function volMails() {
  const { data: wachtend } = await db().from('wachtlijst').select('nest_id').eq('status', 'wachtend');
  const nestIds = [...new Set((wachtend ?? []).map((r) => r.nest_id as string))];
  let n = 0;
  for (const id of nestIds) {
    const nest = await haalNest(id);
    if (!nest) continue;
    if (!nest.afgerond && (await nestIsOpen(nest))) continue;

    const rassen = nest.stamboom ? rassenVan(nest) : [];
    const ras = rassen.length === 1 ? rasDelen(nest.moeder_ras || nest.vader_ras)[0] ?? null : null;
    const { data: overzicht } = await db()
      .from('openbare_overzicht').select('slug, moeder_naam, woonplaats, moeder_ras, vader_ras, stamboom, geboortedatum, verhuisleeftijd_weken, prijs_van, prijs_tot, vrij')
      .neq('slug', nest.slug).gt('vrij', 0).limit(200).returns<OverzichtRij[]>();
    const alternatieven = (overzicht ?? [])
      .filter((o) => (rassen.length ? o.stamboom && rassenVan(o).some((r) => rassen.includes(r)) : true))
      .slice(0, 3)
      .map((o) => ({ slug: o.slug, moeder: o.moeder_naam, regel: regelVoor(o) }));

    const { data: rijen } = await db().from('wachtlijst').select('*').eq('nest_id', id).eq('status', 'wachtend').returns<WachtRij[]>();
    for (const rij of rijen ?? []) {
      if (rij.email) {
        const m = mailNestVol({ naam: rij.naam, moeder: nest.moeder_naam, ras, alternatieven, herplaatsing: nest.soort === 'herplaatsing' });
        await stuurMail(rij.email, m.onderwerp, m.html);
      }
      await db().from('wachtlijst').update({ status: 'gesloten', gesloten_op: new Date().toISOString() }).eq('id', rij.id);
      n++;
    }
    await db().from('nests').update({ vol_mail_op: new Date().toISOString() }).eq('id', id);
  }
  return n;
}

/** Na hoeveel dagen zonder reactie de verkoper een herinnering krijgt over wachtende kopers. */
const WACHTLIJST_HERINNERING_NA_DAGEN = 5;
const ONAFGEMAAKT_HERINNERING_NA_UUR = 24;

/**
 * Nestjes waar de verkoper mee is begonnen maar halverwege is gestopt: nog geen kitten toegevoegd,
 * of kittens zonder foto's. 24 uur na aanmaken krijgt de verkoper daar één keer een vriendelijke
 * herinnering over (nooit vaker). Nestjes die nog moeten geboren worden slaan we over: daar kunnen
 * nog helemaal geen kittens of foto's zijn, dus "onafgemaakt" is dan geen eerlijke conclusie. We
 * markeren die ook niet als herinnerd, zodat ze na de geboorte alsnog in aanmerking komen.
 */
export async function onafgemaakteNestjes() {
  const drempel = new Date(Date.now() - ONAFGEMAAKT_HERINNERING_NA_UUR * 36e5).toISOString();
  const { data: kandidaten } = await db()
    .from('nests')
    .select('id, owner_id, slug, moeder_naam, geboortedatum, aangemaakt_op')
    .lt('aangemaakt_op', drempel)
    .eq('afgerond', false)
    .is('onafgemaakt_herinnerd_op', null)
    // Een (ook zacht) verwijderd nestje is geen "halverwege gestopt" nestje meer — die moet hier niet
    // meer uitkomen, hoe onvolledig hij ook nog was op het moment van verwijderen.
    .is('verwijderd_op', null)
    .returns<{ id: string; owner_id: string; slug: string; moeder_naam: string; geboortedatum: string; aangemaakt_op: string }[]>();

  let n = 0;
  for (const nest of kandidaten ?? []) {
    // Nog niet geboren, of nog in de marge van twee weken daarna: dan gaan de rustigere mails van
    // geboorteHerinneringen voor (die zetten ook onafgemaakt_herinnerd_op, zodat deze niet dubbel komt).
    if (geboorteMarge(nest).nogNietVerplicht) continue;

    const { data: kittens } = await db()
      .from('kittens').select('id, kitten_photos(id)').eq('nest_id', nest.id)
      .returns<{ id: string; kitten_photos: { id: string }[] }[]>();
    const rij = kittens ?? [];
    const compleetGenoeg = rij.length > 0 && rij.every((k) => k.kitten_photos.length > 0);
    if (compleetGenoeg) continue; // verder dan "halverwege gestopt"; geen herinnering en niet markeren

    const ve = await verkoperEmail(nest.owner_id);
    if (ve) {
      const m = mailVerkoperOnafgemaakteNestje({ nestId: nest.id, moeder: nest.moeder_naam });
      await stuurMail(ve, m.onderwerp, m.html);
      n++;
    }
    await db().from('nests').update({ onafgemaakt_herinnerd_op: new Date().toISOString() }).eq('id', nest.id);
  }
  return n;
}

/**
 * Wie bij de eerste stap alleen een naam en link opsloeg (profiel), maar daarna niets aanmaakte: geen nestje
 * (ook geen herplaatsing, ook geen verwijderd nestje), geen catteryprofiel en geen dekkater. Tussen 24 uur en
 * 7 dagen na het opslaan komt één keer een vriendelijke mail; daarna nooit meer. De bovengrens van 7 dagen
 * zorgt dat oudere, al lang stille profielen niet ineens allemaal een mail krijgen.
 */
const NIET_BEGONNEN_NA_UUR = 24;
const NIET_BEGONNEN_TOT_DAGEN = 7;

export async function nietBegonnenProfielen() {
  const nu = Date.now();
  const { data: kandidaten } = await db()
    .from('profielen')
    .select('owner_id, naam')
    .lt('aangemaakt_op', new Date(nu - NIET_BEGONNEN_NA_UUR * 36e5).toISOString())
    .gt('aangemaakt_op', new Date(nu - NIET_BEGONNEN_TOT_DAGEN * 864e5).toISOString())
    .is('start_herinnerd_op', null)
    .returns<{ owner_id: string; naam: string }[]>();

  let n = 0;
  for (const p of kandidaten ?? []) {
    const [{ count: nesten }, { count: catteries }, { count: katers }] = await Promise.all([
      db().from('nests').select('id', { count: 'exact', head: true }).eq('owner_id', p.owner_id),
      db().from('cattery_profielen').select('owner_id', { count: 'exact', head: true }).eq('owner_id', p.owner_id),
      db().from('dekkaters').select('id', { count: 'exact', head: true }).eq('owner_id', p.owner_id),
    ]);
    if ((nesten ?? 0) + (catteries ?? 0) + (katers ?? 0) > 0) {
      // Wel begonnen: niet mailen, en markeren zodat we hier niet elke dag opnieuw naar kijken.
      await db().from('profielen').update({ start_herinnerd_op: new Date().toISOString() }).eq('owner_id', p.owner_id);
      continue;
    }
    const ve = await verkoperEmail(p.owner_id);
    if (ve && !ADMIN_EMAILS.includes(ve.toLowerCase())) {
      const m = mailVerkoperNietBegonnen({ naam: p.naam });
      await stuurMail(ve, m.onderwerp, m.html);
      n++;
    }
    await db().from('profielen').update({ start_herinnerd_op: new Date().toISOString() }).eq('owner_id', p.owner_id);
  }
  return n;
}

/** Zoveel dagen vóór het einde van de marge komt de laatste herinnering. */
const GEBOORTE_LAATSTE_HERINNERING_DAGEN = 3;

type MargeNest = {
  id: string; owner_id: string; moeder_naam: string; geboortedatum: string; aangemaakt_op: string;
  geboorte_mail_voor: string | null; geboorte_laatste_mail_voor: string | null;
};

/**
 * Verwachte nestjes na de uitgerekende datum (marge van GEBOORTE_MARGE_DAGEN, zie geboorteMarge).
 * Zolang de kittens nog niet zijn aangevuld, krijgt de verkoper:
 *   1. de dag na de uitgerekende datum: een rustige vraag hoe het staat (geen "gefeliciteerd": we
 *      weten niet hoe het is gegaan), met de datum tot wanneer de pagina online blijft;
 *   2. GEBOORTE_LAATSTE_HERINNERING_DAGEN dagen vóór het einde van de marge: een laatste herinnering.
 * Per geboortedatum hooguit één keer elk. Schuift de verkoper de datum later op (nog niet bevallen),
 * dan kan het opnieuw; zet hij de echte (eerdere) geboortedatum, dan komt de vraag niet nog eens.
 * "Aangevuld" = SQL-functie nestje_kittens_compleet, dezelfde regel als de views.
 */
export async function geboorteHerinneringen() {
  const vandaag = vandaagISO();
  const { data } = await db()
    .from('nests')
    .select('id, owner_id, moeder_naam, geboortedatum, aangemaakt_op, geboorte_mail_voor, geboorte_laatste_mail_voor')
    .lt('geboortedatum', vandaag)
    .gte('geboortedatum', plusDagenISO(vandaag, -GEBOORTE_MARGE_DAGEN))
    .eq('afgerond', false)
    .is('verwijderd_op', null)
    .neq('soort', 'herplaatsing')
    .returns<MargeNest[]>();

  let n = 0;
  for (const nest of data ?? []) {
    const marge = geboorteMarge(nest);
    if (!marge.inMarge) continue;
    const laatste = marge.dagenOver <= GEBOORTE_LAATSTE_HERINNERING_DAGEN;
    // Al gemaild voor deze (of een latere) geboortedatum? Dan niet nog eens.
    const alVoor = laatste ? nest.geboorte_laatste_mail_voor : nest.geboorte_mail_voor;
    if (alVoor && alVoor >= nest.geboortedatum) continue;

    // Dezelfde regel als de views (SQL-functie nestje_kittens_compleet), dus geen eigen kopie hier.
    const { data: compleet, error } = await db().rpc('nestje_kittens_compleet', { p_nest: nest.id });
    if (error || compleet !== false) continue; // bij twijfel geen mail

    // Staat de pagina nu al online (werkt de link)? Dezelfde SQL-functie als de views. Mist er nog
    // iets als de moederfoto, dan mag de mail niet zeggen dat de pagina "gewoon online blijft".
    const { data: vrijgegeven, error: fout } = await db().rpc('nestje_vrijgegeven', { p_nest: nest.id });
    const online = !fout && vrijgegeven === true;

    const ve = await verkoperEmail(nest.owner_id);
    if (ve) {
      const m = laatste
        ? mailVerkoperGeboorteLaatste({ nestId: nest.id, moeder: nest.moeder_naam, tot: datumISONL(marge.tot), dagenOver: marge.dagenOver, online })
        : mailVerkoperGeboorteVraag({
            nestId: nest.id, moeder: nest.moeder_naam, uitgerekend: datumISONL(nest.geboortedatum), tot: datumISONL(marge.tot), online,
          });
      await stuurMail(ve, m.onderwerp, m.html);
      n++;
    }
    await db()
      .from('nests')
      .update({
        geboorte_mail_voor: nest.geboortedatum,
        ...(laatste ? { geboorte_laatste_mail_voor: nest.geboortedatum } : {}),
        // De "Je bent er bijna"-mail van onafgemaakteNestjes zou hierna dubbel zijn.
        onafgemaakt_herinnerd_op: new Date().toISOString(),
      })
      .eq('id', nest.id);
  }
  return n;
}

/**
 * Herinnert een verkoper als er al een tijdje kopers op de wachtlijst van een nestje staan
 * zonder dat er een aanbod is gedaan. Eén mail per nestje; daarna pas weer een als zich ná die mail
 * iemand nieuw aanmeldt en die ook WACHTLIJST_HERINNERING_NA_DAGEN dagen wacht (besluit 27 dec 2026).
 * Wie de verkoper zelf toevoegt telt daarbij niet als nieuw: die heeft hij al gesproken.
 *
 * Vóór de geboorte kan de verkoper sowieso nog geen kitten aanbieden (die zijn er nog niet), dus de
 * 5-dagen-drempel telt pas vanaf de geboortedatum, niet vanaf de (soms veel eerdere) aanmelddatum. Een
 * nestje dat nog moet bevallen slaat deze herinnering dus helemaal over.
 */
export async function wachtlijstHerinneringen() {
  const nu = Date.now();
  const { data: wachtend } = await db()
    .from('wachtlijst').select('nest_id, aangemeld_op, handmatig').eq('status', 'wachtend');
  const per = new Map<string, { op: string; handmatig: boolean }[]>();
  for (const r of wachtend ?? []) {
    const lijst = per.get(r.nest_id);
    const aanmelding = { op: r.aangemeld_op as string, handmatig: Boolean(r.handmatig) };
    if (lijst) lijst.push(aanmelding);
    else per.set(r.nest_id, [aanmelding]);
  }
  let n = 0;
  for (const [nestId, aanmeldingen] of per) {
    const nest = await haalNest(nestId);
    // Een verwijderd nestje (ook een zachte, nog terug te zetten verwijdering) mag geen mail meer krijgen.
    if (!nest || nest.afgerond || nest.verwijderd_op) continue;
    // Herplaatsing: geen wachtlijst om af te werken. De verkoper kreeg bij elke aanmelding al alle
    // gegevens per mail en neemt zelf contact op, dus hier geen herinnering.
    if (nest.soort === 'herplaatsing') continue;
    if (new Date(nest.geboortedatum).getTime() > nu) continue; // nog niet geboren: nog niets aan te bieden
    const geboorteMs = new Date(nest.geboortedatum).getTime();
    const oudsteVan = (lijst: typeof aanmeldingen) =>
      Math.min(...lijst.map((x) => Math.max(new Date(x.op).getTime(), geboorteMs)));
    // Al eens herinnerd: alleen wie zich daarna zelf aanmeldde telt nog mee.
    const herinnerdMs = nest.wachtlijst_herinnerd_op ? new Date(nest.wachtlijst_herinnerd_op).getTime() : null;
    const nieuw = herinnerdMs === null
      ? aanmeldingen
      : aanmeldingen.filter((x) => !x.handmatig && new Date(x.op).getTime() > herinnerdMs);
    if (!nieuw.length || nu - oudsteVan(nieuw) < WACHTLIJST_HERINNERING_NA_DAGEN * 864e5) continue;
    const ve = await verkoperEmail(nest.owner_id);
    if (!ve) continue;
    const oudsteDagen = Math.max(1, Math.round((nu - oudsteVan(aanmeldingen)) / 864e5));
    const m = mailVerkoperWachtlijstHerinnering({ nestId: nest.id, moeder: nest.moeder_naam, aantal: aanmeldingen.length, oudsteDagen });
    // Niet verstuurd? Dan niet afvinken, want er komt geen tweede: morgen opnieuw proberen.
    if (!(await stuurMail(ve, m.onderwerp, m.html))) continue;
    n++;
    await db().from('nests').update({ wachtlijst_herinnerd_op: new Date(nu).toISOString() }).eq('id', nest.id);
  }
  return n;
}

/**
 * Nieuwe nestjes met stamboom in het overzicht: mail naar bevestigde aanmeldingen op de raslijst van
 * dat ras. Daarnaast (uitbreiding 45): nestjes zonder stamboom waarvan de verkoper zelf het ras
 * inschat ("Lijkt op"/"Type: {ras}") gaan ook mee, maar dan alleen naar wie dat expliciet heeft
 * aangevinkt (zonder_stamboom) — wie dat vinkje niet heeft gezet, krijgt zoals altijd alleen mail bij
 * bevestigde stamboom.
 */
export async function rasMails() {
  const { data: nieuw } = await db()
    .from('nests').select('id, slug, stamboom, vermoedelijk_ras')
    .is('ras_mail_op', null).or('stamboom.eq.true,vermoedelijk_ras.not.is.null');
  let n = 0;
  for (const { id, slug, stamboom } of nieuw ?? []) {
    // Alleen als het nestje echt in het openbare overzicht staat (dan voldoet het aan de huisregels).
    const { data: o } = await db()
      .from('openbare_overzicht').select('slug, moeder_naam, woonplaats, moeder_ras, vader_ras, stamboom, vermoedelijk_ras, geboortedatum, verhuisleeftijd_weken, prijs_van, prijs_tot, vrij')
      .eq('slug', slug).maybeSingle<OverzichtRij>();
    const metStamboom = stamboom === true && o?.stamboom === true; // label "met stamboom" alleen met organisatie, cattery en vader
    if (!o || (!metStamboom && !o.vermoedelijk_ras)) continue;
    const rassen = metStamboom ? rassenVan(o) : rasDelen(o.vermoedelijk_ras).map((r) => r.toLowerCase());
    const { data: lijst } = await db()
      .from('wachtlijst_ras').select('id, rassen, naam, email, token, zonder_stamboom')
      .not('bevestigd_op', 'is', null).gt('geldig_tot', new Date().toISOString());
    const a = aftelling(o.geboortedatum, o.verhuisleeftijd_weken);
    const gehad = new Set<string>();
    for (const r of lijst ?? []) {
      if (!metStamboom && !r.zonder_stamboom) continue; // dit vinkje staat uit: alleen bevestigde stamboom
      const zijnRassen = (r.rassen as string[]).map((x) => x.toLowerCase());
      const matcht = zijnRassen.includes(ALLE_RASSEN.toLowerCase()) || zijnRassen.some((x) => rassen.includes(x));
      if (!matcht) continue;
      const sleutel = String(r.email).toLowerCase();
      if (gehad.has(sleutel)) continue; // iemand op twee raslijsten krijgt één mail
      const rasDelenAlle = metStamboom
        ? [...new Map([...rasDelen(o.moeder_ras), ...rasDelen(o.vader_ras)].map((x) => [x.toLowerCase(), x])).values()]
        : [...new Map(rasDelen(o.vermoedelijk_ras).map((x) => [x.toLowerCase(), x])).values()];
      const weergaveRas = rasDelenAlle.join(' × ') || 'raskat';
      gehad.add(sleutel);
      const m = mailNieuwNestRas({
        naam: r.naam, ras: weergaveRas, token: r.token, moeder: o.moeder_naam, slug: o.slug,
        woonplaats: o.woonplaats, verwacht: a.verwacht, vrij: o.vrij, wekenTeGaan: a.wekenTeGaan,
        zonderStamboom: !metStamboom,
      });
      await stuurMail(r.email, m.onderwerp, m.html);
      n++;
    }
    await db().from('nests').update({ ras_mail_op: new Date().toISOString() }).eq('id', id);
  }
  return n;
}

/** Raslijst: herinnering een maand voor het verlopen, en opruimen wat verlopen of nooit bevestigd is. */
export async function rasOnderhoud() {
  const nu = new Date();
  const overMaand = new Date(nu.getTime() + 30 * 864e5).toISOString();
  const { data: bijna } = await db()
    .from('wachtlijst_ras').select('id, rassen, naam, email, token, geldig_tot')
    .not('bevestigd_op', 'is', null).is('herinnerd_op', null).lt('geldig_tot', overMaand);
  for (const r of bijna ?? []) {
    const m = mailRasHerinnering({ naam: r.naam, rassen: r.rassen as string[], token: r.token, tot: new Date(r.geldig_tot) });
    await stuurMail(r.email, m.onderwerp, m.html);
    await db().from('wachtlijst_ras').update({ herinnerd_op: nu.toISOString() }).eq('id', r.id);
  }
  await db().from('wachtlijst_ras').delete().lt('geldig_tot', nu.toISOString());
  await db().from('wachtlijst_ras').delete().is('bevestigd_op', null).lt('aangemaakt_op', new Date(nu.getTime() - 7 * 864e5).toISOString());
  // Aanmeldingen bij afgeronde nestjes sluiten (ook wie ja zei), en alles wat 3 maanden gesloten is verwijderen (AVG).
  const { data: open } = await db().from('wachtlijst').select('id, nest_id').is('gesloten_op', null);
  const afgerond = new Map<string, boolean>();
  for (const r of open ?? []) {
    if (!afgerond.has(r.nest_id)) afgerond.set(r.nest_id, Boolean((await haalNest(r.nest_id))?.afgerond));
    if (afgerond.get(r.nest_id)) await db().from('wachtlijst').update({ gesloten_op: nu.toISOString() }).eq('id', r.id);
  }
  await db().from('wachtlijst').delete().not('gesloten_op', 'is', null).lt('gesloten_op', new Date(nu.getTime() - 92 * 864e5).toISOString());
  return bijna?.length ?? 0;
}

