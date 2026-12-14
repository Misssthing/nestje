'use server';

import { isAdmin } from '@/lib/controle';
import { CONFIG, fotoKleinPad } from '@/lib/config';
import { createClient } from '@/lib/supabase/server';
import { adminClient } from '@/lib/wachtlijst/server';

const FOTO = /\.(jpe?g|png|webp)$/i;
const VEILIG_PAD = /^[a-zA-Z0-9/_-]+\.(jpe?g|png|webp)$/i;

async function magHet() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  return isAdmin(auth.user?.email);
}

/** Alle bestanden in de fotobucket (recursief), als volledige paden. */
async function alleBestanden(): Promise<string[]> {
  const opslag = adminClient().storage.from(CONFIG.fotoBucket);
  const bestanden: string[] = [];

  async function map(prefix: string) {
    const submappen: string[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await opslag.list(prefix, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } });
      if (error) throw error;
      for (const item of data ?? []) {
        const pad = prefix ? `${prefix}/${item.name}` : item.name;
        // Mappen hebben geen id; bestanden wel.
        if (item.id === null) submappen.push(pad);
        else bestanden.push(pad);
      }
      if (!data || data.length < 1000) break;
    }
    // Per groep van 10 mappen tegelijk, zodat het snel gaat zonder Supabase te overspoelen.
    for (let i = 0; i < submappen.length; i += 10) {
      await Promise.all(submappen.slice(i, i + 10).map(map));
    }
  }

  await map('');
  return bestanden;
}

/** Foto's waarvan de kleine "-klein"-versie (duimnagel) nog ontbreekt. Alleen voor de beheerder. */
export async function ontbrekendeDuimnagels(): Promise<{ paden?: string[]; fout?: string }> {
  if (!(await magHet())) return { fout: 'Geen toegang.' };
  try {
    const bestanden = await alleBestanden();
    const aanwezig = new Set(bestanden);
    const paden = bestanden.filter(
      (p) => FOTO.test(p) && !/-klein\.[a-z]+$/i.test(p) && !aanwezig.has(fotoKleinPad(p)),
    );
    return { paden };
  } catch {
    return { fout: 'De foto’s konden niet worden opgehaald uit Supabase.' };
  }
}

/** Slaat één duimnagel op naast de grote foto. De duimnagel is al in de browser verkleind. */
export async function slaDuimnagelOp(f: FormData): Promise<{ ok: boolean }> {
  if (!(await magHet())) return { ok: false };
  const pad = String(f.get('pad') ?? '');
  const bestand = f.get('bestand');
  if (!VEILIG_PAD.test(pad) || pad.includes('..') || /-klein\.[a-z]+$/i.test(pad)) return { ok: false };
  if (!(bestand instanceof Blob) || bestand.size === 0 || bestand.size > 900_000) return { ok: false };

  const { error } = await adminClient()
    .storage.from(CONFIG.fotoBucket)
    .upload(fotoKleinPad(pad), bestand, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  // "Bestaat al" telt ook als gelukt: dan heeft iemand anders 'm net gemaakt.
  return { ok: !error || /exist|duplicate/i.test(error.message) };
}
