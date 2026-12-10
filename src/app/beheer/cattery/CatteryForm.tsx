'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useToast } from '@/components/Toast';
import { catteryMap, catteryMist, catteryStatus, MAX_CATTERY_RASSEN, type CatteryProfiel } from '@/lib/cattery';
import { nestjeMelding, ORGANISATIES_BEKEND, PROVINCIES, RASSEN_STAMBOOM } from '@/lib/nest';
import { BEWIJS_BUCKET } from '@/lib/stamboombewijs';
import { createClient } from '@/lib/supabase/browser';
import { MAX_PDF, verkleinFoto as verkleinBewijs } from '@/lib/testen';
import type { Profiel } from '@/lib/types';
import ProfielBasis from '../ProfielBasis';

type Props = { ownerId: string; profiel: Profiel | null; cattery: CatteryProfiel | null };

/**
 * Catteryprofiel zonder nestje. Eerst naam en link van het profiel (als die er nog niet is), dan de catterygegevens
 * en een bewijs van inschrijving. Na controle door Nestje staat de cattery bij Catteries.
 */
export default function CatteryForm({ ownerId, profiel: beginProfiel, cattery: begin }: Props) {
  const [profiel, setProfiel] = useState(beginProfiel);
  if (!profiel) {
    return (
      <>
        <p className="hint" style={{ marginTop: 0 }}>
          Kies eerst je naam en je link. Je catterypagina komt straks op dat adres te staan.
        </p>
        <ProfielBasis profiel={null} onOpgeslagen={setProfiel} />
      </>
    );
  }
  return <Gegevens ownerId={ownerId} profiel={profiel} begin={begin} />;
}

function Gegevens({ ownerId, profiel, begin }: { ownerId: string; profiel: Profiel; begin: CatteryProfiel | null }) {
  const supabase = useMemo(() => createClient(), []);
  const toast = useToast();
  const [opgeslagen, setOpgeslagen] = useState(begin);
  const [v, setV] = useState({
    cattery: begin?.cattery ?? '',
    stamboom_organisatie: begin?.stamboom_organisatie ?? '',
    woonplaats: begin?.woonplaats ?? '',
    provincie: begin?.provincie ?? '',
  });
  const [rassen, setRassen] = useState<string[]>(begin?.rassen ?? []);
  const [nieuwRas, setNieuwRas] = useState('');
  const [bewijs, setBewijs] = useState(begin?.bewijs ?? null);
  const [bezig, setBezig] = useState<'' | 'opslaan' | 'bewijs'>('');
  const [fout, setFout] = useState('');
  const zet = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setV((s) => ({ ...s, [k]: e.target.value }));

  function voegRasToe() {
    const r = nieuwRas.trim();
    if (!r) return;
    if (rassen.some((x) => x.toLowerCase() === r.toLowerCase())) return setNieuwRas('');
    if (rassen.length >= MAX_CATTERY_RASSEN) return toast(`Maximaal ${MAX_CATTERY_RASSEN} rassen.`);
    setRassen((l) => [...l, r.slice(0, 60)]);
    setNieuwRas('');
  }

  async function uploadBewijs(bestand: File | undefined) {
    if (!bestand) return;
    const isPdf = bestand.type === 'application/pdf';
    if (!isPdf && !bestand.type.startsWith('image/')) return toast('Alleen een foto of pdf.');
    if (isPdf && bestand.size > MAX_PDF) return toast('Dit bestand is te groot. Maximaal 5 MB.');
    setBezig('bewijs');
    try {
      const blob = isPdf ? bestand : await verkleinBewijs(bestand);
      const pad = `${catteryMap(ownerId)}/bewijs-${crypto.randomUUID()}.${isPdf ? 'pdf' : 'jpg'}`;
      const { error } = await supabase.storage
        .from(BEWIJS_BUCKET)
        .upload(pad, blob, { contentType: isPdf ? 'application/pdf' : 'image/jpeg', upsert: false });
      if (error) throw error;
      setBewijs(pad);
      toast('Bewijs klaar. Vergeet niet op te slaan.');
    } catch {
      toast('Uploaden lukte niet. Probeer het opnieuw.');
    } finally {
      setBezig('');
    }
  }

  async function opslaan(e: React.FormEvent) {
    e.preventDefault();
    if (!v.cattery.trim()) return setFout('Vul de naam van je cattery in.');
    setFout('');
    setBezig('opslaan');
    const { data, error } = await supabase
      .from('cattery_profielen')
      .upsert(
        {
          owner_id: ownerId,
          cattery: v.cattery.trim(),
          stamboom_organisatie: v.stamboom_organisatie.trim() || null,
          woonplaats: v.woonplaats.trim() || null,
          provincie: v.provincie || null,
          rassen,
          bewijs,
        },
        { onConflict: 'owner_id' },
      )
      .select('*')
      .single<CatteryProfiel>();
    setBezig('');
    if (error || !data) return setFout(nestjeMelding(error, 'Opslaan lukte niet. Probeer het opnieuw.'));
    // Wordt het profiel nu pas compleet (of moet Nestje opnieuw kijken)? Dan één seintje naar Nestje.
    const wachtteAl = opgeslagen?.controle_status === 'wacht' && catteryMist(opgeslagen).length === 0;
    if (!wachtteAl && data.controle_status === 'wacht' && catteryMist(data).length === 0) {
      fetch('/api/controle/cattery', { method: 'POST' }).catch(() => {});
    }
    setOpgeslagen(data);
    setBewijs(data.bewijs);
    toast('Opgeslagen');
  }

  const status = opgeslagen ? catteryStatus(opgeslagen) : null;

  return (
    <>
      {status && (
        <p className={`overzichtlabel ${status.klasse}`} style={{ marginBottom: 12 }}>{status.tekst}</p>
      )}
      {opgeslagen?.controle_status === 'aanpassen' && opgeslagen.controle_reden && (
        <p className="teststand afgekeurd">Nestje: {opgeslagen.controle_reden}</p>
      )}

      <form className="panel cattery-form" onSubmit={opslaan}>
        <div className="row stapel">
          <label className="veld">
            <span>Naam van je cattery <span className="verplicht" aria-hidden="true">*</span></span>
            <input value={v.cattery} onChange={zet('cattery')} maxLength={80} placeholder="Bijv. Mistinguett" />
          </label>
          <label className="veld">
            <span>Vereniging of stamboomorganisatie <span className="verplicht" aria-hidden="true">*</span></span>
            <input value={v.stamboom_organisatie} onChange={zet('stamboom_organisatie')} maxLength={80} list="cattery-organisaties" />
          </label>
        </div>
        <datalist id="cattery-organisaties">
          {ORGANISATIES_BEKEND.map((o) => <option key={o} value={o} />)}
        </datalist>

        <div className="row stapel">
          <label className="veld">
            <span>Woonplaats <span className="verplicht" aria-hidden="true">*</span></span>
            <input value={v.woonplaats} onChange={zet('woonplaats')} maxLength={80} />
          </label>
          <label className="veld">
            <span>Provincie <span className="verplicht" aria-hidden="true">*</span></span>
            <select value={v.provincie} onChange={zet('provincie')}>
              <option value="">Kies…</option>
              {PROVINCIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
        </div>

        <div className="veld">
          <span>Rassen die je fokt <span className="verplicht" aria-hidden="true">*</span></span>
          {rassen.length > 0 && (
            <div className="cattery-rassen">
              {rassen.map((r) => (
                <button key={r} type="button" className="chipknop" onClick={() => setRassen((l) => l.filter((x) => x !== r))} aria-label={`${r} weghalen`}>
                  {r} ×
                </button>
              ))}
            </div>
          )}
          {rassen.length < MAX_CATTERY_RASSEN && (
            <div className="row" style={{ gap: 8, alignItems: 'center' }}>
              <input
                value={nieuwRas}
                onChange={(e) => setNieuwRas(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    voegRasToe();
                  }
                }}
                list="cattery-rassenlijst"
                maxLength={60}
                placeholder="Bijv. Maine Coon"
                style={{ flex: 1 }}
              />
              <button type="button" className="btn ghost klein" onClick={voegRasToe}>Toevoegen</button>
            </div>
          )}
          <datalist id="cattery-rassenlijst">
            {RASSEN_STAMBOOM.map((r) => <option key={r} value={r} />)}
          </datalist>
        </div>

        <div className="veld">
          <span>Bewijs van inschrijving <span className="verplicht" aria-hidden="true">*</span></span>
          <p className="hint" style={{ marginTop: 0 }}>
            Een foto of pdf waarop je catterynaam en je vereniging staan, bijvoorbeeld de registratie van je catterynaam of
            je lidmaatschap. Alleen Nestje ziet dit bestand. Na het bekijken verwijderen we het.
          </p>
          <label className={`btn ghost klein uploadknop${bezig === 'bewijs' ? ' bezig' : ''}`} style={{ position: 'relative', display: 'inline-block' }}>
            {bezig === 'bewijs' ? 'Bezig…' : bewijs || opgeslagen?.controle_status === 'goedgekeurd' ? 'Ander bewijs uploaden' : 'Bewijs uploaden'}
            <input
              type="file"
              accept="image/*,application/pdf"
              disabled={bezig === 'bewijs'}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
              onChange={(e) => {
                void uploadBewijs(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          {bewijs ? (
            <p className="teststand wacht">Bewijs geüpload</p>
          ) : opgeslagen?.controle_status === 'goedgekeurd' ? (
            <p className="teststand bekeken">✓ Bekeken door Nestje</p>
          ) : null}
        </div>

        {fout && <p className="fout" role="alert">{fout}</p>}
        <div className="actions">
          <button type="submit" className="btn primary" disabled={bezig !== ''}>{bezig === 'opslaan' ? 'Bezig…' : 'Opslaan'}</button>
          {opgeslagen?.controle_status === 'goedgekeurd' && profiel.zichtbaar && (
            <a className="btn ghost" href={`/van/${profiel.slug}`} target="_blank" rel="noopener">Bekijk je catterypagina</a>
          )}
        </div>
        <p className="hint">
          Pas je de catterynaam of de vereniging aan, dan kijkt Nestje opnieuw. Tot die tijd staat je cattery niet bij
          Catteries.
        </p>
      </form>

      <section className="panel" style={{ marginTop: 16 }}>
        <h2 style={{ marginTop: 0 }}>Maak je pagina compleet</h2>
        <p className="hint" style={{ marginTop: -4 }}>
          Een foto en een paar zinnen over jezelf maken je catterypagina een stuk persoonlijker. Kopers zien dan meteen
          wie je bent.
        </p>
        {!profiel.zichtbaar && (
          <p className="fout">Je profielpagina staat uit. Zet hem aan, anders kan niemand je cattery zien.</p>
        )}
        <div className="actions">
          <Link className="btn ghost" href="/beheer/profiel">Over jou aanvullen</Link>
          <Link className="btn ghost" href="/beheer/nieuw">Toch een nestje aanmaken</Link>
        </div>
      </section>
    </>
  );
}
