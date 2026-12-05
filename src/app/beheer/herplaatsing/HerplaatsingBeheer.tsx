'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import DeelKnoppen from '@/components/DeelKnoppen';
import KopieerLink from '@/components/KopieerLink';
import { useToast } from '@/components/Toast';
import { CONFIG } from '@/lib/config';
import { STATUS_LABEL } from '@/lib/nest';
import { createClient } from '@/lib/supabase/browser';
import type { Foto, Kitten, KittenMetFotos, Nest } from '@/lib/types';
import KittenKaart from '../KittenKaart';
import Zichtbaarheid from '../Zichtbaarheid';
import HerplaatsingChecklist from './HerplaatsingChecklist';
import HerplaatsingForm from './HerplaatsingForm';
import HerplaatsingGezondheid from './HerplaatsingGezondheid';

export default function HerplaatsingBeheer({
  nest: beginNest,
  kitten: beginKitten,
  email,
  eersteNestje,
}: {
  nest: Nest;
  kitten: KittenMetFotos;
  email: string;
  eersteNestje: boolean;
}) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const toast = useToast();
  const [nest, setNest] = useState(beginNest);
  const [kitten, setKitten] = useState(beginKitten);
  const [origin, setOrigin] = useState(CONFIG.siteUrl);
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}/n/${nest.slug}`;

  async function werkKittenBij(patch: Partial<Kitten>, melding?: string) {
    const vorig = kitten;
    setKitten((k) => ({ ...k, ...patch }));
    const { error } = await supabase.from('kittens').update(patch).eq('id', kitten.id);
    if (error) {
      setKitten(vorig);
      toast('Opslaan lukte niet');
      return;
    }
    // De naam van de kitten is ook de titel van de pagina ("Het nestje van" → moeder_naam), dus die
    // houden we automatisch gelijk — geen apart naamveld om uit de pas te laten lopen.
    if (patch.naam && patch.naam !== nest.moeder_naam) {
      const { error: nFout } = await supabase.from('nests').update({ moeder_naam: patch.naam }).eq('id', nest.id);
      if (!nFout) setNest((n) => ({ ...n, moeder_naam: patch.naam as string }));
    }
    if (melding) toast(melding);
  }

  function zetFotos(fn: (f: Foto[]) => Foto[]) {
    setKitten((k) => ({ ...k, kitten_photos: fn(k.kitten_photos) }));
  }

  async function verwijderHerplaatsing() {
    if (!confirm(`De herplaatsing van ${kitten.naam} verwijderen, inclusief foto's? Dat kan niet ongedaan worden.`)) return;
    const paden = kitten.kitten_photos.map((f) => f.storage_path);
    if (paden.length) await supabase.storage.from(CONFIG.fotoBucket).remove(paden);
    const { error } = await supabase.from('nests').delete().eq('id', nest.id);
    if (error) return toast('Verwijderen lukte niet');
    router.push('/beheer');
    router.refresh();
  }

  return (
    <main className="wrap breed">
      <div className="bar">
        <a className="brand" href="/beheer">← Je nestjes</a>
        <div style={{ display: 'flex', gap: 8 }}>
          <a className="btn ghost klein" href="/hulp">Hulp</a>
          <form action="/auth/uitloggen" method="post">
            <button className="btn ghost klein">Uitloggen</button>
          </form>
        </div>
      </div>

      <section className="hero">
        <span className="chip optie labelchip">Herplaatsing</span>
        <h1>{nest.moeder_naam} zoekt een nieuw thuis</h1>
        <p>{STATUS_LABEL[kitten.status]}</p>
      </section>

      <section className="linkkaart" aria-label="Je openbare pagina">
        <span className="hint" style={{ margin: 0 }}>Je pagina voor kopers</span>
        <code>{url.replace(/^https?:\/\//, '')}</code>
        <div className="actions">
          <KopieerLink url={url} className="btn primary" />
          <a className="btn ghost" href={`/n/${nest.slug}`} target="_blank" rel="noopener">
            Bekijk pagina
          </a>
        </div>
        {!nest.whatsapp_nummer && (
          <p className="fout">Vul je WhatsApp-nummer in bij Gegevens, anders kunnen kopers je niet bereiken.</p>
        )}
        <p className="hint" style={{ margin: '14px 0 8px' }}>Ook delen via</p>
        <DeelKnoppen url={url} deelTekst={`Kijk eens, ${nest.moeder_naam} zoekt een nieuw thuis op Nestje:`} kopieren={false} />
        <p className="hint" style={{ margin: '10px 0 0' }}>
          👁 {nest.weergaven ? `${nest.weergaven} keer bekeken` : 'Nog niet bekeken'}
        </p>
      </section>

      <HerplaatsingChecklist
        nest={nest}
        kitten={kitten}
        supabase={supabase}
        onNest={(patch) => setNest((n) => ({ ...n, ...patch }))}
        eersteNestje={eersteNestje}
      />

      <HerplaatsingForm nest={nest} supabase={supabase} onOpgeslagen={setNest} openStandaard={!nest.woonplaats} />

      <Zichtbaarheid nest={nest} supabase={supabase} onNest={(patch) => setNest((n) => ({ ...n, ...patch }))} />

      <HerplaatsingGezondheid nest={nest} supabase={supabase} onNest={(patch) => setNest((n) => ({ ...n, ...patch }))} />

      <h2 className="kop2" id="sectie-kitten">Kitten</h2>
      <div className="lijst">
        <KittenKaart
          kitten={kitten}
          nestId={nest.id}
          nestSlug={nest.slug}
          supabase={supabase}
          eerste
          laatste
          onWijzig={(patch, melding) => werkKittenBij(patch, melding)}
          onFotos={zetFotos}
          onVerwijder={verwijderHerplaatsing}
          onVerplaats={() => {}}
          magVerhuizen
        />
      </div>
      <p className="hint" style={{ marginTop: -4 }}>
        “Kitten verwijderen” hierboven verwijdert de hele herplaatsing (er is maar één kitten per herplaatsing).
      </p>
      <p className="hint" style={{ marginBottom: 0 }}>Ingelogd als {email}</p>
    </main>
  );
}
