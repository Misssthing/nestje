'use client';

import { useMemo, useState } from 'react';
import { useToast } from '@/components/Toast';
import { CONFIG, fotoUrl, metKlein } from '@/lib/config';
import { katerMap, katerMist, MAX_DEKKATERS, type Dekkater } from '@/lib/dekkaters';
import { verkleinFoto } from '@/lib/foto';
import { nestjeMelding, normaliseerNummer, ORGANISATIES_BEKEND, RASSEN_STAMBOOM, toonNummer } from '@/lib/nest';
import { BEWIJS_BUCKET } from '@/lib/stamboombewijs';
import { createClient } from '@/lib/supabase/browser';
import { MAX_PDF, UITSLAG_BUCKET, verkleinFoto as verkleinBewijs, type TestMetBewijs } from '@/lib/testen';
import TestenLijst from '../TestenLijst';

type Props = { ownerId: string; katers: Dekkater[]; profielSlug: string | null };

export default function DekkatersBeheer({ ownerId, katers: begin, profielSlug }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const toast = useToast();
  const [katers, setKaters] = useState(begin);
  const [open, setOpen] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);

  async function voegToe() {
    setBezig(true);
    const { data, error } = await supabase
      .from('dekkaters')
      .insert({ naam: 'Nieuwe kater', ras: 'Onbekend' })
      .select('*')
      .single<Dekkater>();
    setBezig(false);
    if (error || !data) return toast(nestjeMelding(error, 'Toevoegen lukte niet. Probeer het opnieuw.'));
    setKaters((l) => [...l, data]);
    setOpen(data.id);
  }

  return (
    <div className="dekkaters">
      {katers.length === 0 && <p className="hint">Je hebt nog geen dekkaters toegevoegd.</p>}
      {katers.map((k) => (
        <KaterKaart
          key={k.id}
          kater={k}
          ownerId={ownerId}
          supabase={supabase}
          open={open === k.id}
          onOpen={() => setOpen(open === k.id ? null : k.id)}
          onOpgeslagen={(nieuw) => setKaters((l) => l.map((x) => (x.id === nieuw.id ? nieuw : x)))}
          onVerwijderd={() => setKaters((l) => l.filter((x) => x.id !== k.id))}
          profielSlug={profielSlug}
        />
      ))}
      {katers.length < MAX_DEKKATERS && (
        <div className="actions">
          <button className="btn groen" onClick={voegToe} disabled={bezig}>{bezig ? 'Bezig…' : '+ Dekkater toevoegen'}</button>
        </div>
      )}
    </div>
  );
}

function statusTekst(k: Dekkater) {
  const mist = katerMist(k);
  if (!k.actief) return { tekst: 'Verborgen: staat niet op je catterypagina', klasse: '' };
  if (k.controle_status === 'goedgekeurd') return { tekst: '✓ Goedgekeurd door Nestje, staat op je catterypagina', klasse: 'aan' };
  if (k.controle_status === 'aanpassen') return { tekst: 'Nestje vraagt een aanpassing', klasse: 'let' };
  if (mist.length) return { tekst: `Nog niet compleet: ${mist.join(', ')}`, klasse: 'let' };
  return { tekst: 'Wacht op controle door Nestje', klasse: '' };
}

function KaterKaart({
  kater, ownerId, supabase, open, onOpen, onOpgeslagen, onVerwijderd, profielSlug,
}: {
  kater: Dekkater;
  ownerId: string;
  supabase: ReturnType<typeof createClient>;
  open: boolean;
  onOpen: () => void;
  onOpgeslagen: (k: Dekkater) => void;
  onVerwijderd: () => void;
  profielSlug: string | null;
}) {
  const toast = useToast();
  const [v, setV] = useState({
    naam: kater.naam === 'Nieuwe kater' ? '' : kater.naam,
    ras: kater.ras === 'Onbekend' ? '' : kater.ras,
    kleur: kater.kleur ?? '',
    geboortedatum: kater.geboortedatum ?? '',
    stamboom_organisatie: kater.stamboom_organisatie ?? '',
    stamboomnummer: kater.stamboomnummer ?? '',
    omschrijving: kater.omschrijving ?? '',
    voorwaarden: kater.voorwaarden ?? '',
    whatsapp: toonNummer(kater.whatsapp_nummer),
  });
  const [foto, setFoto] = useState(kater.foto);
  const [bewijs, setBewijs] = useState(kater.stamboom_bewijs);
  const [testen, setTesten] = useState<TestMetBewijs[]>(kater.testen ?? []);
  const [actief, setActief] = useState(kater.actief);
  const [bezig, setBezig] = useState<'' | 'opslaan' | 'foto' | 'bewijs'>('');
  const [fout, setFout] = useState('');
  const zet = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setV((s) => ({ ...s, [k]: e.target.value }));
  const status = statusTekst(kater);
  const map = katerMap(ownerId);

  async function opslaan(extra: Partial<Dekkater> = {}) {
    if (!v.naam.trim()) return setFout('Vul de naam van de kater in.');
    if (!v.ras.trim()) return setFout('Vul het ras in.');
    const nummer = v.whatsapp.trim() ? normaliseerNummer(v.whatsapp) : null;
    if (v.whatsapp.trim() && !nummer) return setFout('Dit WhatsApp-nummer klopt niet. Gebruik bijvoorbeeld 06 12345678.');
    setFout('');
    setBezig('opslaan');
    const patch = {
      naam: v.naam.trim(),
      ras: v.ras.trim(),
      kleur: v.kleur.trim() || null,
      geboortedatum: v.geboortedatum || null,
      foto,
      stamboom_organisatie: v.stamboom_organisatie.trim() || null,
      stamboomnummer: v.stamboomnummer.trim() || null,
      stamboom_bewijs: bewijs,
      testen: testen.filter((t) => t.test.trim()),
      omschrijving: v.omschrijving.trim() || null,
      voorwaarden: v.voorwaarden.trim() || null,
      whatsapp_nummer: nummer,
      actief,
      ...extra,
    };
    const { data, error } = await supabase.from('dekkaters').update(patch).eq('id', kater.id).select('*').single<Dekkater>();
    setBezig('');
    if (error || !data) return setFout(nestjeMelding(error, 'Opslaan lukte niet. Probeer het opnieuw.'));
    onOpgeslagen(data);
    setTesten(data.testen ?? []);
    setBewijs(data.stamboom_bewijs);
    setFoto(data.foto);
    toast('Opgeslagen');
    // Wordt hij nu pas compleet (of moet Nestje opnieuw kijken)? Dan één seintje naar Nestje, niet bij elke opslag.
    const wachtteAl = kater.controle_status === 'wacht' && kater.actief && katerMist(kater).length === 0;
    if (!wachtteAl && data.controle_status === 'wacht' && data.actief && katerMist(data).length === 0) {
      fetch('/api/controle/dekkater', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: data.id }),
      }).catch(() => {});
    }
  }

  async function uploadFoto(bestand: File | undefined) {
    if (!bestand) return;
    setBezig('foto');
    try {
      const blob = await verkleinFoto(bestand);
      const pad = `${map}/${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage
        .from(CONFIG.fotoBucket)
        .upload(pad, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
      if (error) throw error;
      if (foto) await supabase.storage.from(CONFIG.fotoBucket).remove(metKlein([foto]));
      setFoto(pad);
      toast('Foto klaar. Vergeet niet op te slaan.');
    } catch {
      toast('Uploaden lukte niet. Probeer het opnieuw.');
    } finally {
      setBezig('');
    }
  }

  async function uploadBewijs(bestand: File | undefined) {
    if (!bestand) return;
    const isPdf = bestand.type === 'application/pdf';
    if (!isPdf && !bestand.type.startsWith('image/')) return toast('Alleen een foto of pdf.');
    if (isPdf && bestand.size > MAX_PDF) return toast('Dit bestand is te groot. Maximaal 5 MB.');
    setBezig('bewijs');
    try {
      const blob = isPdf ? bestand : await verkleinBewijs(bestand);
      const pad = `${map}/stamboom-${crypto.randomUUID()}.${isPdf ? 'pdf' : 'jpg'}`;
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

  async function verwijder() {
    if (!window.confirm(`${kater.naam} verwijderen? Dit kun je niet ongedaan maken.`)) return;
    const { error } = await supabase.from('dekkaters').delete().eq('id', kater.id);
    if (error) return toast('Verwijderen lukte niet.');
    if (kater.foto) await supabase.storage.from(CONFIG.fotoBucket).remove(metKlein([kater.foto]));
    if (kater.stamboom_bewijs) await supabase.storage.from(BEWIJS_BUCKET).remove([kater.stamboom_bewijs]);
    const uitslagen = (kater.testen ?? []).map((t) => t.bewijs).filter((p): p is string => Boolean(p));
    if (uitslagen.length) await supabase.storage.from(UITSLAG_BUCKET).remove(uitslagen);
    onVerwijderd();
    toast('Verwijderd');
  }

  return (
    <article className="panel kater">
      <button type="button" className="kater-kop" onClick={onOpen} aria-expanded={open}>
        {kater.foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fotoUrl(kater.foto)} alt="" />
        ) : (
          <span className="kater-geenfoto" aria-hidden="true">🐈</span>
        )}
        <span className="kater-titel">
          <strong>{kater.naam === 'Nieuwe kater' ? 'Nieuwe dekkater' : kater.naam}</strong>
          <span className={`overzichtlabel ${status.klasse}`}>{status.tekst}</span>
        </span>
        <span aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>

      {kater.controle_status === 'aanpassen' && kater.controle_reden && (
        <p className="teststand afgekeurd">Nestje: {kater.controle_reden}</p>
      )}

      {open && (
        <form
          className="kater-form"
          onSubmit={(e) => {
            e.preventDefault();
            void opslaan();
          }}
        >
          <div className="row stapel">
            <label className="veld">
              <span>Naam <span className="verplicht" aria-hidden="true">*</span></span>
              <input value={v.naam} onChange={zet('naam')} maxLength={60} />
            </label>
            <label className="veld">
              <span>Ras <span className="verplicht" aria-hidden="true">*</span></span>
              <input value={v.ras} onChange={zet('ras')} maxLength={60} list="kater-rassen" />
            </label>
          </div>
          <datalist id="kater-rassen">
            {RASSEN_STAMBOOM.map((r) => <option key={r} value={r} />)}
          </datalist>
          <div className="row stapel">
            <label className="veld">
              <span>Kleur <small className="opt">optioneel</small></span>
              <input value={v.kleur} onChange={zet('kleur')} maxLength={80} placeholder="Bijv. blauw, seal point" />
            </label>
            <label className="veld">
              <span>Geboortedatum <small className="opt">optioneel</small></span>
              <input type="date" value={v.geboortedatum} onChange={zet('geboortedatum')} />
            </label>
          </div>

          <div className="veld">
            <span>Foto <span className="verplicht" aria-hidden="true">*</span></span>
            <div className="row" style={{ alignItems: 'center', gap: 12 }}>
              {foto && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="kater-foto" src={fotoUrl(foto)} alt="" />
              )}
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
            </div>
          </div>

          <fieldset className="kater-groep">
            <legend>Stamboom</legend>
            <div className="row stapel">
              <label className="veld">
                <span>Stamboomorganisatie <small className="opt">optioneel</small></span>
                <input value={v.stamboom_organisatie} onChange={zet('stamboom_organisatie')} maxLength={80} list="kater-organisaties" />
              </label>
              <label className="veld">
                <span>Stamboomnummer <small className="opt">optioneel</small></span>
                <input value={v.stamboomnummer} onChange={zet('stamboomnummer')} maxLength={60} />
              </label>
            </div>
            <datalist id="kater-organisaties">
              {ORGANISATIES_BEKEND.map((o) => <option key={o} value={o} />)}
            </datalist>
            <div className="veld">
              <span>Bewijs: foto of pdf van de stamboom <small className="opt">optioneel</small></span>
              <label className={`btn ghost klein uploadknop${bezig === 'bewijs' ? ' bezig' : ''}`} style={{ position: 'relative', display: 'inline-block' }}>
                {bezig === 'bewijs' ? 'Bezig…' : bewijs || kater.stamboom_bekeken_op ? 'Ander bewijs uploaden' : 'Bewijs uploaden'}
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
                <p className="teststand wacht">Wacht op controle door Nestje</p>
              ) : kater.stamboom_bekeken_op ? (
                <p className="teststand bekeken">✓ Bekeken door Nestje</p>
              ) : (
                <p className="hint">
                  Met een bewijs krijgt de stamboom op je pagina het vinkje &ldquo;✓ bekeken door Nestje&rdquo;. Zonder bewijs
                  staat er geen vinkje. Alleen Nestje ziet dit bestand; na het bekijken verwijderen we het.
                </p>
              )}
            </div>
          </fieldset>

          <fieldset className="kater-groep">
            <legend>Gezondheid</legend>
            <TestenLijst
              titel="Testuitslagen (optioneel)"
              ras={v.ras}
              testen={testen}
              onChange={setTesten}
              supabase={supabase}
              map={map}
              onGeupload={() => toast('Uitslag klaar. Vergeet niet op te slaan.')}
            />
            <p className="hint">Alleen een test met bewijs krijgt op je pagina het vinkje &ldquo;✓ bekeken&rdquo;.</p>
          </fieldset>

          <label className="veld">
            <span>Over {v.naam.trim() || 'de kater'} <small className="opt">optioneel</small></span>
            <textarea value={v.omschrijving} onChange={zet('omschrijving')} maxLength={1000} rows={3} placeholder="Karakter, eerdere nestjes, titels…" />
          </label>
          <label className="veld">
            <span>Voorwaarden voor een dekking <small className="opt">optioneel</small></span>
            <textarea
              value={v.voorwaarden}
              onChange={zet('voorwaarden')}
              maxLength={1000}
              rows={3}
              placeholder="Bijv. alleen poezen met stamboom, een negatieve FIV/FeLV-test en een contract."
            />
          </label>
          <label className="veld">
            <span>WhatsApp-nummer voor dekaanvragen <small className="opt">optioneel</small></span>
            <input type="tel" inputMode="tel" value={v.whatsapp} onChange={zet('whatsapp')} placeholder="06 12345678" />
            <p className="hint">Het nummer staat niet op de pagina: fokkers krijgen een knop die WhatsApp opent.</p>
          </label>
          <label className="vink">
            <input type="checkbox" checked={actief} onChange={(e) => setActief(e.target.checked)} />
            <span>Tonen op mijn catterypagina (na controle door Nestje)</span>
          </label>

          {fout && <p className="fout" role="alert">{fout}</p>}
          <div className="actions">
            <button type="submit" className="btn primary" disabled={bezig !== ''}>{bezig === 'opslaan' ? 'Bezig…' : 'Opslaan'}</button>
            {profielSlug && kater.controle_status === 'goedgekeurd' && (
              <a className="btn ghost" href={`/van/${profielSlug}#dekkaters`} target="_blank" rel="noopener">Bekijk op je pagina</a>
            )}
            <button type="button" className="btn ghost" onClick={verwijder}>Verwijderen</button>
          </div>
          <p className="hint">
            Pas je naam, ras, stamboom, testen of foto aan, dan kijkt Nestje opnieuw. Tot die tijd staat de kater niet op
            je pagina.
          </p>
        </form>
      )}
    </article>
  );
}
