import { CONFIG } from '@/lib/config';
import { BEWIJS_BUCKET } from '@/lib/stamboombewijs';
import { UITSLAG_BUCKET } from '@/lib/testen';
import { adminClient, isUuid } from '@/lib/wachtlijst/server';

type Db = ReturnType<typeof adminClient>;

/** Alle bestanden in één map van een bucket, inclusief submappen. */
async function bestandenIn(db: Db, bucket: string, map: string): Promise<string[]> {
  const paden: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.storage.from(bucket).list(map, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } });
    if (error) throw error;
    for (const item of data ?? []) {
      const pad = `${map}/${item.name}`;
      // Mappen hebben geen id; bestanden wel.
      if (item.id === null) paden.push(...(await bestandenIn(db, bucket, pad)));
      else paden.push(pad);
    }
    if (!data || data.length < 1000) return paden;
  }
}

/**
 * Wist alle bestanden van één nestje: foto's (ook de kleine "-klein"-versies), testuitslagen en bewijs van
 * inschrijving. Alles staat in de map met het nest-id, dus er blijft niets achter. Alleen op de server, en
 * alleen voor een nestje dat zelf ook definitief weg moet. Geeft false als er iets niet lukte.
 */
export async function wisNestBestanden(nestId: string): Promise<boolean> {
  if (!isUuid(nestId)) return false; // nooit met een lege map: dat zou de hele bucket zijn
  const db = adminClient();
  try {
    for (const bucket of [CONFIG.fotoBucket, UITSLAG_BUCKET, BEWIJS_BUCKET]) {
      const paden = await bestandenIn(db, bucket, nestId);
      for (let i = 0; i < paden.length; i += 100) {
        const { error } = await db.storage.from(bucket).remove(paden.slice(i, i + 100));
        if (error) throw error;
      }
    }
    return true;
  } catch (e) {
    console.error('Bestanden van nestje wissen mislukt', nestId, e);
    return false;
  }
}
