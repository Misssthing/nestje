'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '@/components/Toast';
import { CONFIG, fotoUrl, metKlein } from '@/lib/config';
import { verkleinFoto } from '@/lib/foto';
import { catteryMap, catteryMist, catteryStatus, MAX_CATTERY_RASSEN, zelfdeCattery, type CatteryProfiel, type CatteryUitNestje } from '@/lib/cattery';
import { nestjeMelding, isBuitenland, nummerFout, normaliseerNummer, ORGANISATIES_BEKEND, PROVINCIES, RASSEN_STAMBOOM, toonNummer } from '@/lib/nest';
import { BEWIJS_BUCKET } from '@/lib/stamboombewijs';
import { createClient } from '@/lib/supabase/browser';
import { MAX_PDF, verkleinFoto as verkleinBewijs } from '@/lib/testen';
import type { Profiel } from '@/lib/types';
import ProfielBasis from '../ProfielBasis';
import ProfielPaneel from '../ProfielPaneel';

type Props = { ownerId: string; profiel: Profiel | null; cattery: CatteryProfiel | null; uitNestje: CatteryUitNestje };

/**
 * Catteryprofiel zonder nestje. Eerst naam en link van het profiel (als die er nog niet is), dan de catterygegevens.
 * Een bewijs van inschrijving is optioneel: voor het label, of als Nestje erom vraagt. Na controle door Nestje staat de cattery bij Catteries.
 */
export default function CatteryForm({ ownerId, profiel: beginProfiel, cattery: begin, uitNestje }: Props) {
  const [profiel, setProfiel] = useState(beginProfiel);
  if (!profiel) {
    return (
      <>
        <p className="hint" style={{ marginTop: 0 }}>
          Kies eerst je naam en je link. Je catterypagina komt straks op dat adres te staan.
        </p>
        <ProfielBasis profiel={null} beginNaam={uitNestje.voorstel?.cattery} onOpgeslagen={setProfiel} />
      </>
    );
  }
  return <Gegevens ownerId={ownerId} profiel={profiel} begin={begin} uitNestje={uitNestje} />;
}

function Gegevens({ ownerId, profiel, begin, uitNestje }: { ownerId: string; profiel: Profiel; begin: CatteryProfiel | null; uitNestje: CatteryUitNestje }) {
  // Nog geen catteryprofiel? Dan alles alvast invullen vanuit het nieuwste nestje met stamboom.
  const voorstel = begin ? null : uitNestje.voorstel;
  const supabase = useMemo(() => createClient(), []);
  const toast = useToast();
  const [opgeslagen, setOpgeslagen] = useState(begin);
  const [v, setV] = useState({
    cattery: begin?.cattery ?? voorstel?.cattery ?? '',
    stamboom_organisatie: begin?.stamboom_organisatie ?? voorstel?.stamboom_organisatie ?? '',
    woonplaats: begin?.woonplaats ?? voorstel?.woonplaats ?? '',
    provincie: begin?.provincie ?? voorstel?.provincie ?? '',
    whatsapp: toonNummer(begin ? begin.whatsapp_nummer : voorstel?.whatsapp_nummer ?? null, isBuitenland({ provincie: begin?.provincie ?? voorstel?.provincie })),
  });
  const [rassen, setRassen] = useState<string[]>(begin?.rassen ?? voorstel?.rassen ?? []);
  const [nieuwRas, setNieuwRas] = useState('');
  const [bewijs, setBewijs] = useState(begin?.bewijs ?? null);
  const [foto, setFoto] = useState(begin?.foto ?? null);
  const [bezig, setBezig] = useState<'' | 'opslaan' | 'bewijs' | 'foto'>('');
  const [fout, setFout] = useState('');
  /** Net opgeslagen: dan staat onder de knop wat er is gebeurd en wat er eventueel nog nodig is. */
  const [netOpgeslagen, setNetOpgeslagen] = useState(false);
  const bevestigingRef = useRef<HTMLDivElement>(null);
  // Valt de bevestiging buiten beeld (telefoon), schuif hem dan in beeld.
  useEffect(() => {
    if (netOpgeslagen) bevestigingRef.current?.scrollIntoView({ block: 'nearest' });
  }, [netOpgeslagen]);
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

  // De kaartfoto slaan we meteen op (net als de profielfoto); Nestje hoeft hem niet opnieuw te bekijken.
  async function uploadFoto(bestand: File | undefined) {
    if (!bestand || !opgeslagen) return;
    if (!bestand.type.startsWith('image/')) return toast('Kies een foto.');
    setBezig('foto');
    try {
      const blob = await verkleinFoto(bestand);
      const pad = `${catteryMap(ownerId)}/${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage
        .from(CONFIG.fotoBucket)
        .upload(pad, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
      if (error) throw error;
      await zetFoto(pad);
    } catch {
      toast('Uploaden lukte niet. Probeer het opnieuw.');
    } finally {
      setBezig('');
    }
  }

  async function zetFoto(pad: string | null) {
    const oud = foto;
    const { error } = await supabase.from('cattery_profielen').update({ foto: pad }).eq('owner_id', ownerId);
    if (error) {
      if (pad) void supabase.storage.from(CONFIG.fotoBucket).remove([pad]);
      throw error;
    }
    setFoto(pad);
    setOpgeslagen((o) => (o ? { ...o, foto: pad } : o));
    if (oud && oud !== pad) void supabase.storage.from(CONFIG.fotoBucket).remove(metKlein([oud]));
    toast(pad ? 'Foto opgeslagen' : 'Foto weggehaald');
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
    const nummerMelding = nummerFout(v.whatsapp, isBuitenland(v));
    if (nummerMelding) return setFout(nummerMelding);
    const nummer = normaliseerNummer(v.whatsapp);
    setFout('');
    setNetOpgeslagen(false);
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
          whatsapp_nummer: nummer,
        },
        { onConflict: 'owner_id' },
      )
      .select('*')
      .single<CatteryProfiel>();
    setBezig('');
    if (error || !data) return setFout(nestjeMelding(error, 'Opslaan lukte niet. Probeer het opnieuw.'));
    // Wordt het profiel nu pas compleet (of moet Nestje opnieuw kijken)? Dan één seintje naar Nestje.
    const wachtteAl = opgeslagen?.controle_status === 'wacht' && catteryMist(opgeslagen).length === 0;
    const teBekijken = data.controle_status === 'wacht' && !wachtteAl;
    const nieuwBewijs = Boolean(data.bewijs && data.bewijs !== opgeslagen?.bewijs);
    if ((teBekijken || nieuwBewijs) && data.controle_status !== 'aanpassen' && catteryMist(data).length === 0) {
      fetch('/api/controle/cattery', { method: 'POST' }).catch(() => {});
    }
    // De catterypagina hoort zichtbaar te zijn; anders valt de cattery uit de lijst zodra het nestje is afgerond.
    if (!profiel.zichtbaar) {
      const { error: nietZichtbaar } = await supabase.from('profielen').update({ zichtbaar: true }).eq('owner_id', ownerId);
      if (nietZichtbaar) setFout('Je gegevens zijn opgeslagen, maar je catterypagina staat nog niet aan. Tik nog eens op “Cattery opslaan”.');
    }
    setOpgeslagen(data);
    setBewijs(data.bewijs);
    setNetOpgeslagen(true);
    toast('Opgeslagen');
  }

  // Heeft Nestje het bewijs van deze cattery al gezien? Dan heeft de cattery het label al.
  const alGecontroleerd = zelfdeCattery(v.cattery, uitNestje.gecontroleerd ?? '');
  const geenBewijsNodig = alGecontroleerd && !bewijs && opgeslagen?.controle_status !== 'aanpassen';
  const nogNodig = opgeslagen ? catteryMist(opgeslagen) : [];
  const inLijst = opgeslagen?.controle_status === 'goedgekeurd' || uitNestje.viaNestje;
  const bevestiging = !netOpgeslagen || !opgeslagen
    ? null
    : opgeslagen.controle_status === 'aanpassen'
      ? { let: true, kop: 'Opgeslagen, maar Nestje wacht nog op een aanpassing', tekst: opgeslagen.controle_reden || 'Kijk bovenaan wat er nog nodig is.' }
      : nogNodig.length > 0
        ? { let: true, kop: 'Opgeslagen, maar nog niet compleet', tekst: `Nog nodig: ${nogNodig.join(', ')}. Vul dit in en sla opnieuw op.${inLijst ? '' : ' Daarna gaat je cattery in controle.'}` }
        : inLijst
          ? { let: false, kop: '✓ Opgeslagen: je cattery staat bij Catteries', tekst: opgeslagen.bewijs ? 'Je bewijs van inschrijving staat in controle. Je krijgt een mail zodra Nestje het heeft bekeken.' : 'Je hoeft verder niets te doen.' }
          : { let: false, kop: '✓ Opgeslagen: je cattery staat in controle', tekst: 'Nestje bekijkt je gegevens. Je krijgt een mail zodra je cattery bij Catteries staat, of als we nog iets van je nodig hebben. Je hoeft nu niets te doen.' };
  const status = opgeslagen ? catteryStatus(opgeslagen, uitNestje.viaNestje) : null;

  const kaartfoto = (
    <div className="vak kaartfoto">
      <span>Foto voor je kaart bij Catteries</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="cattery-foto" src={foto ? fotoUrl(foto) : '/cattery-standaard.svg'} alt="" />
      {opgeslagen ? (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <label className={`btn ghost klein uploadknop${bezig === 'foto' ? ' bezig' : ''}`} style={{ position: 'relative' }}>
            {bezig === 'foto' ? 'Bezig…' : foto ? 'Andere foto' : 'Foto kiezen'}
            <input
              type="file"
              accept="image/*"
              disabled={bezig === 'foto'}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
              onChange={(e) => {
                void uploadFoto(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          {foto && (
            <button type="button" className="btn ghost klein" disabled={bezig === 'foto'} onClick={() => void zetFoto(null).catch(() => toast('Weghalen lukte niet.'))}>
              Weghalen
            </button>
          )}
        </div>
      ) : (
        <small className="hint">Sla eerst deel 1 op.</small>
      )}
      <small className="hint">Geen foto? Dan zetten we er een neutrale afbeelding van Nestje neer.</small>
    </div>
  );

  return (
    <>
      <form className="panel cattery-form" onSubmit={opslaan} onChange={() => setNetOpgeslagen(false)} aria-labelledby="cattery-kop">
        <h2 id="cattery-kop" style={{ marginTop: 0 }}>1. Je cattery</h2>
        <p className="hint" style={{ marginTop: -4 }}>
          {voorstel && !opgeslagen
            ? `We hebben alvast overgenomen wat je bij het nestje van ${voorstel.moeder} hebt ingevuld. Klopt alles? Dan hoef je alleen op “Cattery opslaan” te tikken.`
            : geenBewijsNodig
              ? 'Nestje heeft je cattery al gecontroleerd.'
              : uitNestje.viaNestje
                ? 'Je cattery staat al bij Catteries dankzij je nestje.'
                : 'Deze gegevens bekijkt Nestje voordat je cattery bij Catteries komt.'}
        </p>
        {status && (
          <p className={`overzichtlabel ${status.klasse}`} style={{ marginBottom: 12 }}>{status.tekst}</p>
        )}
        {opgeslagen?.controle_status === 'aanpassen' && opgeslagen.controle_reden && (
          <p className="teststand afgekeurd">Nestje: {opgeslagen.controle_reden}</p>
        )}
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
            <span>Provincie of land <span className="verplicht" aria-hidden="true">*</span></span>
            <select value={v.provincie} onChange={zet('provincie')}>
              <option value="">Kies…</option>
              {PROVINCIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
        </div>

        <label className="veld">
          <span>WhatsApp-nummer voor vragen <small className="opt">optioneel</small></span>
          <input type="tel" inputMode="tel" value={v.whatsapp} onChange={zet('whatsapp')} placeholder="06 12345678" />
          <p className="hint">
            Kopers krijgen op je catterypagina een knop die WhatsApp opent; het nummer zelf staat niet op de pagina. Leeg
            gelaten? Dan gebruikt de knop het nummer van je nieuwste nestje, als je dat hebt.
          </p>
        </label>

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

        {geenBewijsNodig ? (
          <p className="teststand bekeken" style={{ marginBottom: 12 }}>✓ Je cattery is al gecontroleerd door Nestje. Een nieuw bewijs is niet nodig.</p>
        ) : (
          <div className="veld">
            <span>Bewijs van inschrijving {opgeslagen?.controle_status !== 'aanpassen' && <small className="opt">optioneel</small>}</span>
            <p className="hint" style={{ marginTop: 0 }}>
              Dit hoeft alleen als Nestje erom vraagt, of als je het label “Cattery gecontroleerd” wilt en dekkaters wilt
              plaatsen. Een foto of pdf waarop je catterynaam en je vereniging staan, bijvoorbeeld de registratie van je catterynaam of
              je lidmaatschap. Alleen Nestje ziet dit bestand. Na het bekijken verwijderen we het.
            </p>
            <label className={`btn ghost klein uploadknop${bezig === 'bewijs' ? ' bezig' : ''}`} style={{ position: 'relative', display: 'inline-block' }}>
              {bezig === 'bewijs' ? 'Bezig…' : bewijs ? 'Ander bewijs uploaden' : 'Bewijs uploaden'}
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
            {bewijs && <p className="teststand wacht">Bewijs geüpload</p>}
          </div>
        )}

        {fout && <p className="fout" role="alert">{fout}</p>}
        <div className="actions">
          <button type="submit" className="btn primary" disabled={bezig !== ''}>{bezig === 'opslaan' ? 'Bezig…' : 'Cattery opslaan'}</button>
        </div>
        {bevestiging && !fout && (
          <div ref={bevestigingRef} className={`cattery-bevestiging${bevestiging.let ? ' let' : ''}`} role="status">
            <strong>{bevestiging.kop}</strong>
            <p>{bevestiging.tekst}</p>
            <div className="cattery-bevestiging-knoppen">
              {inLijst && <a className="btn ghost klein" href={`/van/${profiel.slug}`} target="_blank" rel="noopener">Bekijk je catterypagina</a>}
              {!bevestiging.let && <a className="btn ghost klein" href="/beheer">Naar je nestjes</a>}
            </div>
          </div>
        )}
        <p className="hint">
          {uitNestje.viaNestje
            ? 'Pas je de catterynaam of de vereniging aan? Doe dat dan ook bij je nestje.'
            : 'Pas je de catterynaam of de vereniging aan, dan kijkt Nestje opnieuw. Tot die tijd staat je cattery niet bij Catteries.'}
        </p>
      </form>

      <div style={{ marginTop: 16 }}>
        <ProfielPaneel profiel={profiel} catteryProfiel ingebed naFoto={uitNestje.viaNestje && !foto ? undefined : kaartfoto} />
      </div>

      <p className="hint" style={{ marginTop: 16 }}>
        Toch kittens of een nestje op komst? <a href="/beheer/nieuw">Maak een nestje aan</a>.
      </p>
    </>
  );
}
