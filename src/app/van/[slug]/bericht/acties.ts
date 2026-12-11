'use server';

import { createHash } from 'node:crypto';
import { catteryNaam } from '@/lib/nest';
import { createPublicClient } from '@/lib/supabase/public';
import { mailCatteryBericht, stuurMail } from '@/lib/wachtlijst/mail';
import { adminClient, isBot, verkoperEmail } from '@/lib/wachtlijst/server';

export type BerichtStaat = { fout?: string; klaar?: string; waarden?: Record<string, string> };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Maximum per dag: per afzender (alle catteries samen) en per cattery (alle afzenders samen). */
const MAX_PER_AFZENDER = 3;
const MAX_PER_CATTERY = 20;

/**
 * Bericht van een koper aan een cattery. Nestje mailt het naar het inlogadres van de cattery, met de koper als
 * antwoordadres. Het e-mailadres van de cattery komt zo nooit in de pagina. De inhoud wordt niet bewaard;
 * alleen een telling (cattery_berichten) tegen spam.
 */
export async function stuurCatteryBericht(_: BerichtStaat, f: FormData): Promise<BerichtStaat> {
  const t = (k: string, max: number) => String(f.get(k) ?? '').trim().slice(0, max);
  const slug = t('slug', 40);
  const naam = t('naam', 80);
  const email = t('email', 200).toLowerCase();
  const ras = t('ras', 60) || null;
  const bericht = t('bericht', 2000);
  const waarden = { naam, email, ras: ras ?? '', bericht };

  // Spamval ingevuld: doe alsof het gelukt is, maar verstuur niets.
  if (isBot(f)) return { klaar: 'Je bericht is verstuurd.' };
  if (!naam) return { fout: 'Vul je naam in.', waarden };
  if (!EMAIL.test(email)) return { fout: 'Vul een geldig e-mailadres in, bijvoorbeeld naam@voorbeeld.nl. Daar krijg je antwoord op.', waarden };
  if (bericht.length < 10) return { fout: 'Schrijf een iets langer bericht, zodat de cattery weet waar je vraag over gaat.', waarden };
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return { fout: 'Deze cattery bestaat niet (meer).', waarden };

  // Alleen catteries die openbaar bij Catteries staan.
  const { data: cattery } = await createPublicClient()
    .from('openbare_catteries')
    .select('cattery, rassen')
    .eq('slug', slug)
    .maybeSingle<{ cattery: string; rassen: string[] | null }>();
  if (!cattery) return { fout: 'Deze cattery bestaat niet (meer).', waarden };
  const rasGeldig = ras && (cattery.rassen ?? []).includes(ras) ? ras : null;

  try {
    const db = adminClient();
    const { data: p } = await db.from('profielen').select('owner_id').eq('slug', slug).eq('zichtbaar', true).maybeSingle<{ owner_id: string }>();
    if (!p) return { fout: 'Deze cattery bestaat niet (meer).', waarden };

    const afzender = createHash('sha256').update(email).digest('hex');
    const sinds = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const [{ count: vanAfzender }, { count: naarCattery }] = await Promise.all([
      db.from('cattery_berichten').select('id', { count: 'exact', head: true }).eq('afzender_hash', afzender).gte('aangemaakt_op', sinds),
      db.from('cattery_berichten').select('id', { count: 'exact', head: true }).eq('owner_id', p.owner_id).gte('aangemaakt_op', sinds),
    ]);
    if ((vanAfzender ?? 0) >= MAX_PER_AFZENDER)
      return { fout: 'Je hebt vandaag al een paar berichten verstuurd via Nestje. Probeer het morgen opnieuw.', waarden };
    if ((naarCattery ?? 0) >= MAX_PER_CATTERY)
      return { fout: 'Deze cattery heeft vandaag al veel berichten gekregen. Probeer het morgen opnieuw.', waarden };

    const aan = await verkoperEmail(p.owner_id);
    if (!aan) return { fout: 'Versturen lukte niet. Probeer het later opnieuw.', waarden };
    const m = mailCatteryBericht({ cattery: catteryNaam(cattery.cattery), naam, email, ras: rasGeldig, bericht });
    const gelukt = await stuurMail(aan, m.onderwerp, m.html, email);
    if (!gelukt) return { fout: 'Versturen lukte niet. Probeer het later opnieuw.', waarden };

    await db.from('cattery_berichten').insert({ owner_id: p.owner_id, afzender_hash: afzender });
  } catch (e) {
    console.error('Bericht aan cattery mislukt', e);
    return { fout: 'Versturen lukte niet. Probeer het later opnieuw.', waarden };
  }

  return {
    klaar: `Je bericht is verstuurd naar ${catteryNaam(cattery.cattery)}. Je krijgt antwoord op ${email}. Kijk ook even in je spammap.`,
  };
}
