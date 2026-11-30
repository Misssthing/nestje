'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { nestjeMelding, normaliseerNummer, RASSEN, toonNummer, vraagtStamboom } from '@/lib/nest';
import type { Nest } from '@/lib/types';

type Props = {
  nest: Nest;
  supabase: SupabaseClient;
  onOpgeslagen: (n: Nest) => void;
  openStandaard: boolean;
};

/** Lichte versie van NestForm, voor een herplaatsing: geen moeder/vader, stamboom of testen. */
export default function HerplaatsingForm({ nest, supabase, onOpgeslagen, openStandaard }: Props) {
  const [v, setV] = useState({
    woonplaats: nest.woonplaats ?? '',
    geboortedatum: nest.geboortedatum,
    moeder_ras: nest.moeder_ras ?? '',
    whatsapp: toonNummer(nest.whatsapp_nummer),
    prijs: nest.prijs != null ? String(nest.prijs) : '',
    herplaatsing_verhaal: nest.herplaatsing_verhaal ?? '',
  });
  const [geschat, setGeschat] = useState(nest.geboortedatum_geschat ?? false);
  const [stamboom, setStamboom] = useState(nest.stamboom ?? false);
  const [prijsOverleg, setPrijsOverleg] = useState(Boolean(nest.prijs_overleg));
  const [fout, setFout] = useState('');
  const [status, setStatus] = useState<'opgeslagen' | 'wijzigingen' | 'bezig' | 'fout'>('opgeslagen');
  const zet = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setV((s) => ({ ...s, [k]: e.target.value }));

  const laatste = useRef({ v, geschat, stamboom, prijsOverleg });
  laatste.current = { v, geschat, stamboom, prijsOverleg };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openstaand = useRef(false);
  const bezig = useRef(false);
  const eersteKeer = useRef(true);
  const nestRef = useRef(nest);
  nestRef.current = nest;
  const onOpgeslagenRef = useRef(onOpgeslagen);
  onOpgeslagenRef.current = onOpgeslagen;

  const opslaan = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!openstaand.current) return;
    if (bezig.current) return;

    const { v, geschat, stamboom, prijsOverleg } = laatste.current;
    const stop = (melding: string) => {
      setFout(melding);
      setStatus('fout');
    };
    if (!v.geboortedatum) return stop('Vul de (geschatte) geboortedatum in.');
    // Alleen checken als de geboortedatum zelf nu verandert: zo blijft een via "Dit kitten
    // herplaatsen" aangemaakte, oudere herplaatsing gewoon aan te passen op andere velden.
    if (v.geboortedatum !== nestRef.current.geboortedatum) {
      const dagenOud = Math.floor((Date.now() - new Date(v.geboortedatum).getTime()) / 864e5);
      if (dagenOud > 365)
        return stop('Herplaatsing is voor kittens tot 12 maanden oud. Is deze kat ouder, dan kun je Nestje hiervoor helaas niet gebruiken.');
    }
    if (vraagtStamboom(v.moeder_ras) && !stamboom)
      return stop('Een rasnaam zoals dit gebruik je alleen met stamboom. Kies “Huiskat” of “Kruising”, of zet Stamboom aan.');
    const nummer = v.whatsapp.trim() ? normaliseerNummer(v.whatsapp) : null;
    if (v.whatsapp.trim() && !nummer) return stop('Dit WhatsApp-nummer klopt niet. Gebruik bijvoorbeeld 06 12345678.');
    const prijs = !prijsOverleg && v.prijs.trim() ? Number(v.prijs.replace(',', '.')) : null;
    if (!prijsOverleg && v.prijs.trim() && (Number.isNaN(prijs) || (prijs ?? 0) < 0))
      return stop('Vul een geldige prijs in, of kies “In overleg”.');

    const patch = {
      woonplaats: v.woonplaats.trim() || null,
      geboortedatum: v.geboortedatum,
      geboortedatum_geschat: geschat,
      moeder_ras: v.moeder_ras.trim() || null,
      stamboom: v.moeder_ras.trim() ? stamboom : null,
      whatsapp_nummer: nummer,
      prijs,
      prijs_overleg: prijsOverleg,
      herplaatsing_verhaal: v.herplaatsing_verhaal.trim() || null,
    };

    openstaand.current = false;
    bezig.current = true;
    setStatus('bezig');
    const { error } = await supabase.from('nests').update(patch).eq('id', nestRef.current.id);
    bezig.current = false;
    if (error) {
      openstaand.current = true;
      return stop(nestjeMelding(error, 'Opslaan lukte niet. Controleer je internetverbinding en probeer het opnieuw.'));
    }
    setFout('');
    onOpgeslagenRef.current({ ...nestRef.current, ...patch });
    if (openstaand.current) {
      setStatus('wijzigingen');
      timer.current = setTimeout(opslaan, 400);
    } else {
      setStatus('opgeslagen');
    }
  }, [supabase]);

  useEffect(() => {
    if (eersteKeer.current) {
      eersteKeer.current = false;
      return;
    }
    openstaand.current = true;
    setStatus('wijzigingen');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(opslaan, 900);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, geschat, stamboom, prijsOverleg]);

  useEffect(() => {
    const bijVerlaten = () => {
      if (openstaand.current) void opslaan();
    };
    const bijVerbergen = () => {
      if (document.visibilityState === 'hidden') bijVerlaten();
    };
    window.addEventListener('pagehide', bijVerlaten);
    document.addEventListener('visibilitychange', bijVerbergen);
    return () => {
      window.removeEventListener('pagehide', bijVerlaten);
      document.removeEventListener('visibilitychange', bijVerbergen);
      bijVerlaten();
    };
  }, [opslaan]);

  function netjesNummer() {
    const nummer = normaliseerNummer(v.whatsapp);
    if (nummer) setV((s) => ({ ...s, whatsapp: toonNummer(nummer) }));
  }

  return (
    <details className="panel gegevens" open={openStandaard}>
      <summary className="aanpassen">
        <span aria-hidden="true">✎</span> Gegevens van deze herplaatsing
        <small>Woonplaats, geboorte, ras, contact, prijs en het verhaal</small>
      </summary>
      <p className="hint" style={{ marginTop: 0, marginBottom: 12 }}>Wijzigingen worden vanzelf opgeslagen.</p>
      <form onSubmit={(e) => { e.preventDefault(); void opslaan(); }} onBlur={() => void opslaan()}>
        <datalist id="rassen-herplaatsing-form">
          {RASSEN.map((r) => <option key={r} value={r} />)}
        </datalist>
        <div className="row stapel">
          <label className="veld">
            <span>Geboren op, of ongeveer</span>
            <input type="date" value={v.geboortedatum} onChange={zet('geboortedatum')} required />
          </label>
          <label className="veld">
            <span>Ras <small className="opt">optioneel</small></span>
            <input list="rassen-herplaatsing-form" value={v.moeder_ras} onChange={zet('moeder_ras')} maxLength={60} />
          </label>
        </div>
        {vraagtStamboom(v.moeder_ras) && (
          <label className="vink" style={{ marginTop: -4, marginBottom: 10 }}>
            <input type="checkbox" checked={stamboom} onChange={(e) => setStamboom(e.target.checked)} />
            <span>Dit kitten heeft een stamboom (pedigree)</span>
          </label>
        )}
        <label className="vink" style={{ marginTop: -4, marginBottom: 10 }}>
          <input type="checkbox" checked={geschat} onChange={(e) => setGeschat(e.target.checked)} />
          <span>De geboortedatum is een schatting</span>
        </label>
        <label className="veld">
          <span>Woonplaats</span>
          <input value={v.woonplaats} onChange={zet('woonplaats')} maxLength={80} />
        </label>
        <div className="row stapel">
          <label className="veld">
            <span>WhatsApp-nummer</span>
            <input type="tel" inputMode="tel" autoComplete="tel" placeholder="06 12345678" value={v.whatsapp} onChange={zet('whatsapp')} onBlur={netjesNummer} />
          </label>
          <div className="veld">
            <span>Prijs</span>
            <div className="row stapel">
              <input inputMode="decimal" disabled={prijsOverleg} value={v.prijs} onChange={zet('prijs')} placeholder="In euro's" />
              <label className="vink" style={{ marginTop: 0 }}>
                <input type="checkbox" checked={prijsOverleg} onChange={(e) => setPrijsOverleg(e.target.checked)} />
                <span>In overleg</span>
              </label>
            </div>
          </div>
        </div>
        <label className="veld">
          <span>Waarom zoekt dit kitten een nieuw thuis? <small className="opt">optioneel</small></span>
          <textarea value={v.herplaatsing_verhaal} onChange={zet('herplaatsing_verhaal')} maxLength={2000} rows={5} />
        </label>
        <p className={`opslagstatus${status === 'fout' ? ' fout' : ''}`} role="status" aria-live="polite">
          {status === 'fout'
            ? fout
            : status === 'bezig'
              ? 'Opslaan…'
              : status === 'wijzigingen'
                ? 'Wijzigingen worden opgeslagen…'
                : '✓ Alles is opgeslagen'}
        </p>
      </form>
    </details>
  );
}
