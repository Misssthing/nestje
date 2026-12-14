'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useState } from 'react';
import { useToast } from '@/components/Toast';
import { CONFIG, fotoKleinPad, fotoUrl } from '@/lib/config';
import { hashBestand, verkleinFoto } from '@/lib/foto';
import type { Nest } from '@/lib/types';

type Props = {
  supabase: SupabaseClient;
  nest: Nest;
  kolom: 'moeder_foto' | 'vader_foto';
  label: string;
  onWijzig: (patch: Partial<Nest>) => void;
};

/** Eén foto voor de moeder of de vader, opgeslagen als <nest_id>/ouders/<uuid>.jpg */
export default function OuderFoto({ supabase, nest, kolom, label, onWijzig }: Props) {
  const toast = useToast();
  const [bezig, setBezig] = useState(false);
  const huidig = nest[kolom];

  async function upload(bestanden: FileList | null) {
    const bestand = bestanden?.[0];
    if (!bestand) return;
    setBezig(true);
    try {
      const [blob, kleinBlob, hash] = await Promise.all([
        verkleinFoto(bestand),
        verkleinFoto(bestand, CONFIG.maxFotoKleinPx),
        hashBestand(bestand),
      ]);
      const pad = `${nest.id}/ouders/${crypto.randomUUID()}.jpg`;
      const { error: upErr } = await supabase.storage
        .from(CONFIG.fotoBucket)
        .upload(pad, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
      if (upErr) throw upErr;
      // Kleine duimnagel ernaast (voor kaartjes en het catterie-overzicht). Mislukt die, dan valt
      // SlimmeFoto vanzelf terug op de grote foto, dus geen reden om de upload af te breken.
      await supabase.storage
        .from(CONFIG.fotoBucket)
        .upload(fotoKleinPad(pad), kleinBlob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
      // Alleen de moederfoto krijgt een hash (voor de "dezelfde foto elders?"-check op de
      // controlepagina): de vaderfoto staat nooit op de openbare pagina en speelt daar geen rol in.
      const patch = kolom === 'moeder_foto' ? { [kolom]: pad, moeder_foto_hash: hash } : { [kolom]: pad };
      const { error } = await supabase.from('nests').update(patch).eq('id', nest.id);
      if (error) {
        await supabase.storage.from(CONFIG.fotoBucket).remove([pad, fotoKleinPad(pad)]);
        throw error;
      }
      if (huidig) await supabase.storage.from(CONFIG.fotoBucket).remove([huidig, fotoKleinPad(huidig)]);
      onWijzig(patch as Partial<Nest>);
      toast('Foto opgeslagen');
    } catch {
      toast('Uploaden lukte niet');
    } finally {
      setBezig(false);
    }
  }

  async function verwijder() {
    if (!huidig) return;
    const patch = kolom === 'moeder_foto' ? { [kolom]: null, moeder_foto_hash: null } : { [kolom]: null };
    const { error } = await supabase.from('nests').update(patch).eq('id', nest.id);
    if (error) return toast('Verwijderen lukte niet');
    await supabase.storage.from(CONFIG.fotoBucket).remove([huidig, fotoKleinPad(huidig)]);
    onWijzig(patch as Partial<Nest>);
  }

  return (
    <div className="vak">
      <span>{label}</span>
      {bezig ? (
        <div className="thumb bezig">Bezig…</div>
      ) : huidig ? (
        <div className="thumb">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fotoUrl(huidig)} alt={label} />
          <button className="x" onClick={verwijder} aria-label={`${label} verwijderen`}>×</button>
        </div>
      ) : (
        <label className="thumb toevoegen" aria-label={`${label} toevoegen`}>
          +
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              upload(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      )}
    </div>
  );
}
