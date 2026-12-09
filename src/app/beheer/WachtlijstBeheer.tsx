'use client';

import { useCallback, useEffect, useState } from 'react';
import { herplaatsingNaam, toonNummer } from '@/lib/nest';

type Rij = {
  id: string; naam: string; email: string | null; woonplaats: string;
  voorkeur_geslacht: 'kater' | 'poes' | 'geen'; voorkeur_vacht: string | null;
  motivatie: string | null; telefoon: string | null; notitie: string | null; handmatig: boolean;
  aangemeld_op: string; status: 'wachtend' | 'aangeboden' | 'geaccepteerd' | 'gesloten';
  kitten_id: string | null; aanbod_verloopt_op: string | null; geweigerd_aantal: number; via_ras_id: string | null;
};
type Kitten = {
  id: string; naam: string; geslacht: 'kater' | 'poes' | null; status: string;
  samen_groep: string | null; samen_soort: 'alleen' | 'liefst' | null;
};
type Ander = { id: string; moeder_naam: string };

type Props = { nestId: string };

const STATUS: Record<Rij['status'], [string, string]> = {
  wachtend: ['Wacht', 'vrij'],
  aangeboden: ['Aangeboden', 'optie'],
  geaccepteerd: ['Ja gezegd', 'gereserveerd'],
  gesloten: ['Gesloten', 'verhuisd'],
};

const datum = (iso: string) =>
  new Date(iso).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Amsterdam' });
const tijd = (iso: string) =>
  new Date(iso).toLocaleString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });

export default function WachtlijstBeheer({ nestId }: Props) {
  const [rijen, setRijen] = useState<Rij[]>([]);
  const [kittens, setKittens] = useState<Kitten[]>([]);
  const [anderen, setAnderen] = useState<Ander[]>([]);
  const [laden, setLaden] = useState(true);
  const [bezig, setBezig] = useState<string | null>(null);
  const [fout, setFout] = useState('');
  const [melding, setMelding] = useState('');
  const [keuze, setKeuze] = useState<Record<string, string>>({});
  const [doorKeuze, setDoorKeuze] = useState<Record<string, string>>({});
  const [notitieWaarden, setNotitieWaarden] = useState<Record<string, string>>({});
  const [weg, setWeg] = useState<string | null>(null);
  const [annuleer, setAnnuleer] = useState<string | null>(null);
  const [toevoegenOpen, setToevoegenOpen] = useState(false);
  const [bezigToevoegen, setBezigToevoegen] = useState(false);
  const [naamNieuw, setNaamNieuw] = useState('');
  const [woonplaatsNieuw, setWoonplaatsNieuw] = useState('');
  const [telefoonNieuw, setTelefoonNieuw] = useState('');
  const [notitieNieuw, setNotitieNieuw] = useState('');
  // Via de link in een mail (#wachtlijst): blok openklappen en ernaartoe scrollen zodra het geladen is.
  const [viaLink, setViaLink] = useState(false);
  useEffect(() => {
    if (window.location.hash === '#wachtlijst') setViaLink(true);
  }, []);
  useEffect(() => {
    if (viaLink && !laden) document.getElementById('wachtlijst')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [viaLink, laden]);

  const ophalen = useCallback(async () => {
    const res = await fetch(`/api/wachtlijst/beheer?nest=${nestId}`, { cache: 'no-store' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setFout(data.fout ?? 'De wachtlijst laden lukte niet.');
    else {
      setRijen(data.rijen);
      setKittens(data.kittens);
      setAnderen(data.anderen);
      // Alleen nieuwe rijen toevoegen: een aantekening die iemand nog aan het typen is niet overschrijven.
      setNotitieWaarden((huidig) => {
        const nieuw = { ...huidig };
        for (const rij of (data.rijen ?? []) as Rij[]) if (!(rij.id in nieuw)) nieuw[rij.id] = rij.notitie ?? '';
        return nieuw;
      });
    }
    setLaden(false);
  }, [nestId]);

  useEffect(() => {
    ophalen();
    try {
      const m = sessionStorage.getItem('wl-melding');
      if (m) {
        setMelding(m);
        sessionStorage.removeItem('wl-melding');
      }
    } catch {}
  }, [ophalen]);

  async function doe(rij: Rij, actie: string, extra: Record<string, string> = {}, gelukt = '') {
    setBezig(rij.id);
    setFout('');
    setMelding('');
    const res = await fetch('/api/wachtlijst/beheer', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actie, rijId: rij.id, ...extra }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setFout(data.fout ?? 'Dat lukte niet. Probeer het opnieuw.');
    else if (actie === 'aanbieden' || actie === 'reserveren_handmatig' || actie === 'intrekken' || actie === 'annuleren') {
      // De kittenkaarten bovenaan moeten de nieuwe status (Optie of Vrij) laten zien: pagina opnieuw laden.
      sessionStorage.setItem('wl-melding', gelukt);
      window.location.hash = 'wachtlijst';
      window.location.reload();
      return;
    } else setMelding(gelukt);
    setWeg(null);
    setAnnuleer(null);
    await ophalen();
    setBezig(null);
  }

  async function bewaarNotitie(rij: Rij) {
    const n = (notitieWaarden[rij.id] ?? '').trim();
    if (n === (rij.notitie ?? '')) return;
    const res = await fetch('/api/wachtlijst/beheer', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actie: 'notitie_wijzigen', rijId: rij.id, notitie: n }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setFout(data.fout ?? 'Aantekening opslaan lukte niet.');
      return;
    }
    setRijen((s) => s.map((r) => (r.id === rij.id ? { ...r, notitie: n || null } : r)));
  }

  async function voegToe(e: React.FormEvent) {
    e.preventDefault();
    if (!naamNieuw.trim()) {
      setFout('Vul een naam in.');
      return;
    }
    setBezigToevoegen(true);
    setFout('');
    setMelding('');
    const res = await fetch('/api/wachtlijst/beheer', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        actie: 'toevoegen', nestId, naam: naamNieuw, woonplaats: woonplaatsNieuw, telefoon: telefoonNieuw, notitie: notitieNieuw,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setFout(data.fout ?? 'Toevoegen lukte niet. Probeer het opnieuw.');
    else {
      setMelding(`${naamNieuw} staat op de wachtlijst.`);
      setNaamNieuw('');
      setWoonplaatsNieuw('');
      setTelefoonNieuw('');
      setNotitieNieuw('');
      setToevoegenOpen(false);
      await ophalen();
    }
    setBezigToevoegen(false);
  }

  // Kittens die alleen samen verhuizen: één keuze voor het hele groepje (het aanbod gaat via het eerste
  // kitten; de anderen gaan vanzelf mee). Liefst samen of los: gewoon per kitten.
  const groepje = (k: Kitten) =>
    k.samen_groep && k.samen_soort === 'alleen' ? kittens.filter((x) => x.samen_groep === k.samen_groep) : [k];
  const vrij = kittens.filter((k) => k.status === 'vrij' && groepje(k).filter((x) => x.status === 'vrij')[0]?.id === k.id);
  const kittenNaam = (id: string | null) => {
    const k = kittens.find((x) => x.id === id);
    return k ? herplaatsingNaam(groepje(k).map((x) => x.naam)) : 'een kitten';
  };
  const isGroepje = (id: string | null | undefined) => {
    const k = kittens.find((x) => x.id === id);
    return Boolean(k && groepje(k).length > 1);
  };
  const keuzeLabel = (k: Kitten) => {
    const g = groepje(k);
    if (g.length === 1) return `${k.naam}${k.geslacht ? ` (${k.geslacht})` : ''}`;
    const geslachten = g.map((x) => x.geslacht).filter(Boolean).join(' + ');
    return `${herplaatsingNaam(g.map((x) => x.naam))} samen${geslachten ? ` (${geslachten})` : ''}`;
  };
  /** Past de keuze bij de voorkeur kater/poes? Zo niet: een korte waarschuwing (geen blokkade). */
  const voorkeurWaarschuwing = (r: Rij, kittenId: string | undefined) => {
    const k = kittens.find((x) => x.id === kittenId);
    if (!k || r.voorkeur_geslacht === 'geen') return null;
    const anders = groepje(k).filter((x) => x.geslacht && x.geslacht !== r.voorkeur_geslacht);
    if (!anders.length) return null;
    const wie = herplaatsingNaam(anders.map((x) => x.naam));
    const g = groepje(k);
    return g.length > 1
      ? `Let op: ${r.naam} zocht een ${r.voorkeur_geslacht}. ${herplaatsingNaam(g.map((x) => x.naam))} verhuizen samen, en ${wie} ${anders.length === 1 ? `is een ${anders[0].geslacht}` : `zijn ${anders[0].geslacht === 'kater' ? 'katers' : 'poezen'}`}.`
      : `Let op: ${r.naam} zocht een ${r.voorkeur_geslacht}, en ${wie} is een ${anders[0].geslacht}.`;
  };
  const actief = rijen.filter((r) => r.status !== 'gesloten');
  const wachtend = rijen.filter((r) => r.status === 'wachtend').length;

  return (
    <details id="wachtlijst" className="panel wl-beheer" open={viaLink || wachtend > 0 || rijen.some((r) => r.status === 'aangeboden')}>
      <summary className="aanpassen">
        Wachtlijst {laden ? '' : `(${actief.length})`}
      </summary>
      <p className="hint" style={{ marginTop: 0 }}>
        Kopers melden zich aan via de knop op je nestjespagina. Jij kiest wie een kitten krijgt aangeboden. De koper heeft
        dan 72 uur om ja of nee te zeggen en krijgt alle mails automatisch. Kreeg iemand interesse via een ander kanaal,
        zoals WhatsApp, Marktplaats of gewoon mondeling? Voeg diegene dan hieronder zelf toe, dan staat iedereen op
        dezelfde lijst.
        De mail- en WhatsApp-linkjes bij elke naam openen steeds je eigen mailprogramma of WhatsApp: Nestje zelf stuurt
        daar niets, dat doe jij zelf.
      </p>

      {fout && <p className="fout" role="alert">{fout}</p>}
      {melding && <p className="toast-melding" role="status">{melding}</p>}

      {toevoegenOpen ? (
        <form className="wl-toevoegen" onSubmit={voegToe}>
          <div className="row stapel">
            <label className="veld">
              <span>Naam</span>
              <input value={naamNieuw} onChange={(e) => setNaamNieuw(e.target.value)} maxLength={60} required />
            </label>
            <label className="veld">
              <span>Woonplaats</span>
              <input value={woonplaatsNieuw} onChange={(e) => setWoonplaatsNieuw(e.target.value)} maxLength={80} />
            </label>
          </div>
          <div className="row stapel">
            <label className="veld">
              <span>Telefoonnummer (optioneel)</span>
              <input value={telefoonNieuw} onChange={(e) => setTelefoonNieuw(e.target.value)} maxLength={30} />
            </label>
            <label className="veld">
              <span>Aantekening (optioneel, alleen voor jou)</span>
              <input value={notitieNieuw} onChange={(e) => setNotitieNieuw(e.target.value)} maxLength={500} />
            </label>
          </div>
          <p className="hint">
            Deze persoon krijgt geen mail van Nestje: jij regelt het contact zelf en reserveert later rechtstreeks een
            kitten voor hem of haar.
          </p>
          <div className="actions">
            <button className="btn primary klein" disabled={bezigToevoegen}>
              {bezigToevoegen ? 'Bezig…' : 'Toevoegen'}
            </button>
            <button type="button" className="btn ghost klein" onClick={() => setToevoegenOpen(false)}>Annuleren</button>
          </div>
        </form>
      ) : (
        <button className="linkknop" onClick={() => setToevoegenOpen(true)}>+ Zelf iemand toevoegen</button>
      )}

      {laden && <p className="hint">Laden…</p>}
      {!laden && rijen.length === 0 && <p className="hint">Nog niemand op de wachtlijst.</p>}

      <ol className="wl-lijst">
        {rijen.map((r, i) => {
          const [label, kleur] = STATUS[r.status];
          const voorkeur = [r.voorkeur_geslacht === 'geen' ? '' : r.voorkeur_geslacht, r.voorkeur_vacht].filter(Boolean).join(', ');
          return (
            <li key={r.id} className={`wl-rij${r.status === 'gesloten' ? ' is-gesloten' : ''}`}>
              <div className="wl-kop">
                <span className="wl-plek" aria-label={`Plek ${i + 1}`}>{i + 1}</span>
                <div className="wl-wie">
                  <strong>{r.naam}</strong>
                  <span>{r.woonplaats} · aangemeld {datum(r.aangemeld_op)}</span>
                </div>
                {r.handmatig && <span className="chip verkoper">Zelf toegevoegd</span>}
                <span className={`chip ${kleur}`}>{label}</span>
              </div>

              <div className="wl-info">
                {r.email && <a href={`mailto:${r.email}`}>{r.email}</a>}
                {r.telefoon && (
                  <a
                    className="wl-whatsapp"
                    href={`https://wa.me/${r.telefoon}?text=${encodeURIComponent(`Hoi ${r.naam.split(' ')[0]}, `)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp · {toonNummer(r.telefoon)}
                  </a>
                )}
                {voorkeur && <span>Voorkeur: {voorkeur}</span>}
                {r.via_ras_id && <span>Via de raslijst</span>}
                {r.geweigerd_aantal > 0 && <span>{r.geweigerd_aantal}× nee gezegd</span>}
              </div>
              {r.motivatie && <p className="wl-motivatie">{r.motivatie}</p>}
              <label className="veld notitie" style={{ margin: 0 }}>
                <span>Aantekening, alleen jij ziet dit</span>
                <textarea
                  value={notitieWaarden[r.id] ?? ''}
                  maxLength={500}
                  rows={2}
                  placeholder="Bijv. gebeld op 3 nov, wil liever wachten op een kater"
                  onChange={(e) => setNotitieWaarden((s) => ({ ...s, [r.id]: e.target.value }))}
                  onBlur={() => bewaarNotitie(r)}
                />
              </label>

              {r.status === 'aangeboden' && (
                <div className="wl-acties">
                  <span>
                    {kittenNaam(r.kitten_id)} aangeboden, reactie uiterlijk {r.aanbod_verloopt_op ? tijd(r.aanbod_verloopt_op) : ''}
                  </span>
                  <button className="btn ghost klein" disabled={bezig === r.id} onClick={() => doe(r, 'intrekken', {}, 'Aanbod ingetrokken.')}>
                    Aanbod intrekken
                  </button>
                </div>
              )}

              {r.status === 'geaccepteerd' && (
                <div className="wl-acties">
                  <span>{kittenNaam(r.kitten_id)} is voor {r.naam} gereserveerd.</span>
                  {kittens.find((k) => k.id === r.kitten_id)?.status === 'vrij' && (
                    <span className="fout" style={{ margin: 0 }}>
                      Let op: {kittenNaam(r.kitten_id)} staat weer op vrij. Gaat de koop niet door? Annuleer dan hieronder de reservering.
                    </span>
                  )}
                  {annuleer === r.id ? (
                    <span className="wl-groep wl-annuleer">
                      <span>Gaat de koop niet door? {kittenNaam(r.kitten_id)} gaat dan terug naar vrij en {r.naam} krijgt een mail.</span>
                      <button
                        className="btn ghost klein"
                        disabled={bezig === r.id}
                        onClick={() => doe(r, 'annuleren', { terug: 'ja' }, `${r.naam} staat weer op de wachtlijst.`)}
                      >
                        Terug op de wachtlijst
                      </button>
                      <button
                        className="btn ghost klein"
                        disabled={bezig === r.id}
                        onClick={() => doe(r, 'annuleren', { terug: 'nee' }, `${r.naam} staat niet meer op je wachtlijst.`)}
                      >
                        Van de lijst halen
                      </button>
                      <button className="linkknop" onClick={() => setAnnuleer(null)}>Toch niet</button>
                    </span>
                  ) : (
                    <button className="linkknop" onClick={() => setAnnuleer(r.id)}>Reservering annuleren</button>
                  )}
                </div>
              )}

              {r.status === 'wachtend' && (
                <div className="wl-acties">
                  {vrij.length > 0 ? (
                    <span className="wl-groep">
                      <label className="sr-only" htmlFor={`wl-k-${r.id}`}>Kitten voor {r.naam}</label>
                      <select
                        id={`wl-k-${r.id}`}
                        value={keuze[r.id] ?? ''}
                        onChange={(e) => setKeuze((s) => ({ ...s, [r.id]: e.target.value }))}
                      >
                        <option value="">Kies een kitten</option>
                        {vrij.map((k) => (
                          <option key={k.id} value={k.id}>{keuzeLabel(k)}</option>
                        ))}
                      </select>
                      {r.handmatig ? (
                        <button
                          className="btn primary klein"
                          disabled={!keuze[r.id] || bezig === r.id}
                          onClick={() => doe(r, 'reserveren_handmatig', { kittenId: keuze[r.id] }, `${r.naam} heeft ${kittenNaam(keuze[r.id])} gekregen.`)}
                        >
                          {isGroepje(keuze[r.id]) ? 'Geef deze kittens' : 'Geef dit kitten'}
                        </button>
                      ) : (
                        <button
                          className="btn primary klein"
                          disabled={!keuze[r.id] || bezig === r.id}
                          onClick={() => doe(r, 'aanbieden', { kittenId: keuze[r.id] }, `${r.naam} krijgt een mail met het aanbod.`)}
                        >
                          Bied aan
                        </button>
                      )}
                    </span>
                  ) : (
                    <span className="hint">Geen kittens vrij om {r.handmatig ? 'te geven' : 'aan te bieden'}.</span>
                  )}
                  {vrij.length > 0 && (
                    <p className="hint" style={{ margin: 0 }}>
                      {r.handmatig
                        ? 'Wordt meteen gereserveerd, geen mail of wachttijd — voor als je het al buiten Nestje hebt geregeld.'
                        : `Stuurt een mail; ${r.naam} heeft dan 72 uur om zelf te reageren.`}
                    </p>
                  )}
                  {vrij.length > 0 && isGroepje(keuze[r.id]) && (
                    <p className="hint" style={{ margin: 0 }}>
                      {kittenNaam(keuze[r.id] ?? null)} verhuizen alleen samen: {r.handmatig ? 'ze worden' : 'je biedt ze'} samen {r.handmatig ? 'gereserveerd' : 'aan, in één mail'}.
                    </p>
                  )}
                  {vrij.length > 0 && voorkeurWaarschuwing(r, keuze[r.id]) && (
                    <p className="hint" style={{ margin: 0, color: 'var(--opt)' }}>{voorkeurWaarschuwing(r, keuze[r.id])}</p>
                  )}

                  {anderen.length > 0 && (
                    <span className="wl-groep">
                      <label className="sr-only" htmlFor={`wl-n-${r.id}`}>Doorschuiven naar</label>
                      <select
                        id={`wl-n-${r.id}`}
                        value={doorKeuze[r.id] ?? ''}
                        onChange={(e) => setDoorKeuze((s) => ({ ...s, [r.id]: e.target.value }))}
                      >
                        <option value="">Doorschuiven naar…</option>
                        {anderen.map((n) => (
                          <option key={n.id} value={n.id}>Nestje van {n.moeder_naam}</option>
                        ))}
                      </select>
                      <button
                        className="btn ghost klein"
                        disabled={!doorKeuze[r.id] || bezig === r.id}
                        onClick={() => doe(r, 'doorschuiven', { naarNestId: doorKeuze[r.id] }, `${r.naam} is doorgeschoven en krijgt een mail.`)}
                      >
                        Doorschuiven
                      </button>
                    </span>
                  )}
                  {anderen.length > 0 && (
                    <p className="hint" style={{ margin: 0 }}>
                      Verplaatst {r.naam} naar dat andere nestje (met behoud van zijn plek) en stuurt daar een mailtje over.
                    </p>
                  )}

                  {weg === r.id ? (
                    <span className="wl-groep">
                      <span>
                        {r.naam} van de lijst halen?{r.handmatig ? '' : ` ${r.naam} krijgt hier automatisch een mail van.`}
                      </span>
                      <button className="btn ghost klein" disabled={bezig === r.id} onClick={() => doe(r, 'verwijderen', {}, `${r.naam} staat niet meer op je wachtlijst.`)}>
                        Ja, verwijderen
                      </button>
                      <button className="btn ghost klein" onClick={() => setWeg(null)}>Nee</button>
                    </span>
                  ) : (
                    <button className="linkknop" onClick={() => setWeg(r.id)}>Verwijderen</button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {anderen.length === 0 && wachtend > 0 && (
        <p className="hint">
          Doorschuiven kan naar een ander nestje van jou dat nog loopt. Is dit nestje vol of rond je het af, dan krijgen
          wachtenden automatisch een mail met andere nestjes van hetzelfde ras.
        </p>
      )}
    </details>
  );
}
