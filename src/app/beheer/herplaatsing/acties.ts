'use server';

import { createClient } from '@/lib/supabase/server';
import { adminClient, isUuid } from '@/lib/wachtlijst/server';

type BronNest = {
  owner_id: string;
  moeder_ras: string | null;
  stamboom: boolean | null;
  stamboom_organisatie: string | null;
  cattery: string | null;
  woonplaats: string | null;
  geboortedatum: string;
  geboortedatum_geschat: boolean;
  whatsapp_nummer: string | null;
  soort: string;
};

type BronKitten = { id: string; nest_id: string; naam: string; geslacht: 'kater' | 'poes'; vacht: string | null };

/**
 * Entry-point A: een al verhuisd kitten uit een gewoon nestje opnieuw herplaatsen. Maakt een los
 * nieuw herplaatsing-nestje aan (met naam/ras/stamboom/woonplaats/whatsapp overgenomen), meteen
 * goedgekeurd (geen controle nodig: het kitten is al eerder bij deze verkoper gecontroleerd) en
 * stuurt door naar het beheerscherm van die nieuwe herplaatsing.
 */
export async function herplaatsKitten(kittenId: string): Promise<{ nestId: string } | { fout: string }> {
  if (!isUuid(kittenId)) return { fout: 'Ongeldig kitten.' };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { fout: 'Je bent niet ingelogd.' };

  // RLS laat alleen je eigen kitten zien.
  const { data: kitten } = await supabase
    .from('kittens')
    .select('id, nest_id, naam, geslacht, vacht')
    .eq('id', kittenId)
    .maybeSingle<BronKitten>();
  if (!kitten) return { fout: 'Kitten niet gevonden.' };

  const { data: bron } = await supabase
    .from('nests')
    .select('owner_id, moeder_ras, stamboom, stamboom_organisatie, cattery, woonplaats, geboortedatum, geboortedatum_geschat, whatsapp_nummer, soort')
    .eq('id', kitten.nest_id)
    .eq('owner_id', user.id)
    .maybeSingle<BronNest>();
  if (!bron) return { fout: 'Nestje niet gevonden.' };
  if (bron.soort === 'herplaatsing') return { fout: 'Dit kitten staat al in een herplaatsing.' };

  const db = adminClient();
  const { data: nest, error } = await db
    .from('nests')
    .insert({
      owner_id: user.id,
      moeder_naam: kitten.naam,
      moeder_ras: bron.moeder_ras,
      stamboom: bron.stamboom,
      stamboom_organisatie: bron.stamboom_organisatie,
      cattery: bron.cattery,
      woonplaats: bron.woonplaats,
      geboortedatum: bron.geboortedatum,
      geboortedatum_geschat: bron.geboortedatum_geschat,
      verhuisleeftijd_weken: 12,
      soort: 'herplaatsing',
      whatsapp_nummer: bron.whatsapp_nummer,
      in_overzicht: true,
      // Service-role insert: de controle-trigger laat onze eigen waarde dan staan in plaats van
      // 'm naar "wacht" te zetten — geen controle nodig, dit kitten is al eerder gecontroleerd.
      controle_status: 'goedgekeurd',
      gecontroleerd_op: new Date().toISOString(),
    })
    .select('id')
    .single<{ id: string }>();
  if (error || !nest) return { fout: 'Aanmaken van de herplaatsing lukte niet. Probeer het opnieuw.' };

  const { error: kFout } = await db.from('kittens').insert({
    nest_id: nest.id,
    naam: kitten.naam,
    geslacht: kitten.geslacht,
    vacht: kitten.vacht,
    volgorde: 0,
  });
  if (kFout) return { fout: 'Het kitten zelf aanmaken lukte niet. Probeer het opnieuw.' };

  return { nestId: nest.id };
}
