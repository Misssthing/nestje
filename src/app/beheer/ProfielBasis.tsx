'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/browser';
import { metTimeout } from '@/lib/nest';
import type { Profiel } from '@/lib/types';
import { GERESERVEERD, maakSlug, platformLink } from '@/lib/profielSlug';

/**
 * Stap 1 van het aanmaakproces: alleen naam en link. De rest van het profiel (foto, "Over jou",
 * fokkerinfo, social links) komt pas bij stap 4 ("Over jou compleet maken"), via ProfielPaneel.
 * De profielpagina staat meteen aan (zichtbaar); of stap 4 klaar is, staat daar los van in
 * over_jou_ingevuld.
 */
export default function ProfielBasis({
  profiel, beginNaam = '', onOpgeslagen,
}: {
  profiel: Profiel | null;
  /** Voorstel voor de naam als er nog geen profiel is, bijv. de catterynaam uit een nestje. */
  beginNaam?: string;
  onOpgeslagen: (p: Profiel) => void;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [naam, setNaam] = useState(profiel?.naam ?? beginNaam);
  const [slug, setSlug] = useState(profiel?.slug ?? maakSlug(beginNaam));
  const [slugAangepast, setSlugAangepast] = useState(Boolean(profiel));
  const [slugFout, setSlugFout] = useState('');
  const [fout, setFout] = useState('');
  const [bezig, setBezig] = useState(false);

  async function bewaar(e: React.FormEvent) {
    e.preventDefault();
    setFout('');
    if (!naam.trim()) return setFout('Vul een naam in, bijvoorbeeld je eigen naam of die van je cattery of opvang.');
    const schoon = maakSlug(slug);
    setSlug(schoon);
    if (GERESERVEERD.has(schoon))
      return setFout(`“${schoon}” kun je niet als je link op Nestje gebruiken. Kies je eigen naam, bijvoorbeeld je catterynaam.`);
    if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(schoon))
      return setFout('Het webadres moet minstens 3 tekens zijn, met alleen kleine letters, cijfers en streepjes.');

    setBezig(true);
    let data: Profiel | null = null;
    let error: { code?: string; message?: string } | null = null;
    try {
      ({ data, error } = await metTimeout(
        supabase
          .from('profielen')
          .upsert({ slug: schoon, naam: naam.trim(), zichtbaar: true }, { onConflict: 'owner_id' })
          .select('owner_id, slug, naam, foto, intro, zichtbaar, over_jou_ingevuld, website, facebook, instagram, sinds_jaar, rassen, vereniging, is_opvang')
          .single<Profiel>(),
      ));
    } catch (e) {
      error = e instanceof Error ? e : new Error('Opslaan lukte niet.');
    }
    setBezig(false);
    if (error || !data) {
      if (error?.code === '23505') return setFout('Dit webadres is al in gebruik. Kies een ander.');
      return setFout('Opslaan lukte niet. Probeer het nog eens.');
    }
    onOpgeslagen(data);
  }

  return (
    <form className="panel" onSubmit={bewaar}>
      <label className="veld">
        <span>Jouw naam, of je cattery- of opvangnaam</span>
        <input
          value={naam}
          maxLength={80}
          placeholder="Bijvoorbeeld Cattery De Spinner"
          onChange={(e) => {
            setNaam(e.target.value);
            if (!slugAangepast) setSlug(maakSlug(e.target.value));
          }}
          autoFocus
        />
        <p className="hint">Komt straks op al je nestjespagina's te staan, en op je eigen profielpagina.</p>
      </label>
      <label className="veld">
        <span>Je link op Nestje</span>
        {/* Het vaste begin staat er zichtbaar voor, zodat het veld niet als een leeg, uitgeschakeld vak oogt. */}
        <span className="link-veld">
          <span className="link-veld-begin" aria-hidden="true">nestje…/van/</span>
          <input
            value={slug}
            maxLength={40}
            inputMode="url"
            autoCapitalize="none"
            placeholder="cattery-de-spinner"
            aria-label="Je link op Nestje"
            onChange={(e) => {
              setSlugAangepast(true);
              const platform = platformLink(e.target.value);
              if (platform) {
                setSlugFout(
                  `Dit is een link naar ${platform}. Vul hier de naam in die je in je Nestje-link wilt, bijvoorbeeld je catterynaam.`,
                );
                return;
              }
              setSlugFout('');
              setSlug(maakSlug(e.target.value, true));
            }}
          />
        </span>
        <p className="hint">
          {slugAangepast ? 'Wordt' : 'Vult zich vanzelf in met je naam. Aanpassen mag. Wordt'}: nestje.kattenverzorging.com/van/{slug || 'jouw-naam'}
        </p>
        {slugFout && <p className="fout" role="alert">{slugFout}</p>}
      </label>
      {fout && <p className="fout" role="alert">{fout}</p>}
      <div className="actions">
        <button className="btn groen" disabled={bezig}>{bezig ? 'Bezig…' : 'Opslaan en verder'}</button>
      </div>
    </form>
  );
}
