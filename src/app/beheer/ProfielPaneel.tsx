'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import KopieerLink from '@/components/KopieerLink';
import { useToast } from '@/components/Toast';
import { CONFIG } from '@/lib/config';
import { metTimeout, schoonLink } from '@/lib/nest';
import SocialIcoon from '@/components/SocialIcoon';
import ProfielFoto from '@/components/ProfielFoto';
import { createClient } from '@/lib/supabase/browser';
import type { Profiel } from '@/lib/types';
import { GERESERVEERD, maakSlug, platformLink } from '@/lib/profielSlug';

const MAX_INTRO = 500;

export default function ProfielPaneel({
  profiel,
  eersteKeer = false,
  onOpgeslagen,
  catteryProfiel = false,
  catteryLink = false,
  ingebed = false,
  naFoto,
}: {
  profiel: Profiel | null;
  eersteKeer?: boolean;
  /** Heeft deze verkoper een catteryprofiel (lib/cattery)? Dan staan de rassen daar al en vragen we ze hier niet nog eens. */
  catteryProfiel?: boolean;
  /** Op "Je nestjes": wijs de weg naar /beheer/cattery. Niet tijdens het aanmaakproces, daar leidt het af. */
  catteryLink?: boolean;
  /** Voor de onboarding-stap "Over jou compleet maken": zo weet die pagina wanneer opslaan is gelukt. */
  onOpgeslagen?: (p: Profiel) => void;
  /** Als tweede deel op de pagina "Je cattery" (/beheer/cattery): geen inklapbaar paneel, eigen kop. */
  ingebed?: boolean;
  /** Extra veld direct onder de profielfoto, bijv. de foto voor de catterykaart. */
  naFoto?: ReactNode;
}) {
  const supabase = useMemo(() => createClient(), []);
  const toast = useToast();
  const [opgeslagen, setOpgeslagen] = useState<Profiel | null>(profiel);
  const [naam, setNaam] = useState(profiel?.naam ?? '');
  const [slug, setSlug] = useState(profiel?.slug ?? '');
  const [slugAangepast, setSlugAangepast] = useState(Boolean(profiel));
  const [intro, setIntro] = useState(profiel?.intro ?? '');
  const [website, setWebsite] = useState(profiel?.website ?? '');
  const [facebook, setFacebook] = useState(profiel?.facebook ?? '');
  const [instagram, setInstagram] = useState(profiel?.instagram ?? '');
  const [sinds, setSinds] = useState(profiel?.sinds_jaar ? String(profiel.sinds_jaar) : '');
  const [rassen, setRassen] = useState(profiel?.rassen ?? '');
  const [isOpvang, setIsOpvang] = useState(profiel?.is_opvang ?? false);
  // Bij de allereerste keer (nog geen nestje) staat dit paneel standaard open, zodat iemand niet eerst
  // "Over jou en je profielpagina" hoeft open te klikken om te zien wat er wordt gevraagd.
  const [open, setOpen] = useState(eersteKeer || Boolean(profiel?.over_jou_ingevuld));
  // Via de checklist (#profiel): openklappen en ernaartoe scrollen
  useEffect(() => {
    if (window.location.hash === '#profiel') {
      setOpen(true);
      setTimeout(() => document.getElementById('profiel')?.scrollIntoView({ behavior: 'smooth' }), 50);
    }
  }, []);
  const [fout, setFout] = useState('');
  const [slugFout, setSlugFout] = useState('');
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

    const w = schoonLink(website, 'website');
    if (w.fout) return setFout(`Website: ${w.fout}`);
    const f = schoonLink(facebook, 'facebook');
    if (f.fout) return setFout(`Facebook: ${f.fout}`);
    const i = schoonLink(instagram, 'instagram');
    if (i.fout) return setFout(`Instagram: ${i.fout}`);
    setWebsite(w.url ?? '');
    setFacebook(f.url ?? '');
    setInstagram(i.url ?? '');

    const jaar = sinds.trim() ? Number(sinds) : null;
    if (jaar != null && (!Number.isInteger(jaar) || jaar < 1950 || jaar > new Date().getFullYear()))
      return setFout('Vul bij “Fokt sinds” een jaartal in, bijvoorbeeld 2018.');

    setBezig(true);
    let data: Profiel | null = null;
    let error: { code?: string; message?: string } | null = null;
    try {
      ({ data, error } = await metTimeout(
        supabase
          .from('profielen')
          .upsert(
            {
              slug: schoon,
              naam: naam.trim(),
              intro: intro.trim() || null,
              // De profielpagina staat altijd aan (geen keuze Aan/Uit meer).
              zichtbaar: true,
              // Stap 4 van de onboarding ("Over jou") is hiermee klaar.
              over_jou_ingevuld: true,
              website: w.url,
              facebook: f.url,
              instagram: i.url,
              sinds_jaar: jaar,
              // Bij een catteryprofiel komen de rassen uit dat profiel (een oude tekst hier zou die anders overschrijven).
              rassen: catteryProfiel ? null : rassen.trim() || null,
              is_opvang: isOpvang,
            },
            { onConflict: 'owner_id' },
          )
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
    setOpgeslagen(data);
    onOpgeslagen?.(data);
    toast('Profiel opgeslagen');
  }

  const url = opgeslagen ? `${CONFIG.siteUrl}/van/${opgeslagen.slug}` : '';

  const inhoud = (
    <>

      {opgeslagen?.zichtbaar && (
        <div className="profiel-link">
          <a href={url} target="_blank" rel="noopener">{url.replace(/^https?:\/\//, '')}</a>
          <KopieerLink url={url} className="btn ghost klein" />
        </div>
      )}

      <form onSubmit={bewaar}>
        <label className="veld">
          <span>Naam</span>
          <input
            value={naam}
            maxLength={80}
            placeholder="Bijvoorbeeld Cattery De Spinner"
            onChange={(e) => {
              setNaam(e.target.value);
              if (!slugAangepast) setSlug(maakSlug(e.target.value));
            }}
          />
        </label>
        <div className={naFoto ? 'twee-fotos' : undefined}>
        {opgeslagen && (
          <ProfielFoto
            supabase={supabase}
            ownerId={opgeslagen.owner_id}
            foto={opgeslagen.foto}
            onWijzig={(foto) => setOpgeslagen((o) => (o ? { ...o, foto } : o))}
            label={ingebed ? 'Logo of foto van jou' : undefined}
          />
        )}
        {naFoto}
        </div>
        {!opgeslagen && (
          <p className="hint" style={{ marginTop: -8 }}>
            Sla eerst je naam op, dan kun je hier ook een foto van jezelf of je logo toevoegen.
          </p>
        )}
        <label className="veld">
          <span>Je link op Nestje</span>
          <input
            value={slug}
            maxLength={40}
            inputMode="url"
            autoCapitalize="none"
            onChange={(e) => {
              setSlugAangepast(true);
              const platform = platformLink(e.target.value);
              if (platform) {
                setSlugFout(
                  `Dit is een link naar ${platform}. Vul hier de naam in die je in je Nestje-link wilt, bijvoorbeeld je catterynaam. Je ${platform}-link zet je hieronder bij “Je links”.`,
                );
                return;
              }
              setSlugFout('');
              setSlug(maakSlug(e.target.value, true));
            }}
          />
          <p className="hint">
            Wordt: nestje.kattenverzorging.com/van/{slug || 'jouw-naam'}. Dit is niet het adres van je eigen website.
          </p>
          {slugFout && <p className="fout" role="alert">{slugFout}</p>}
        </label>
        <label className="veld">
          <span>Over jou <span className="hint">(optioneel)</span></span>
          <textarea
            value={intro}
            maxLength={MAX_INTRO}
            placeholder="Een paar zinnen over jou, je katten of je opvang."
            onChange={(e) => setIntro(e.target.value)}
          />
          <p className="hint teller">{intro.length}/{MAX_INTRO}</p>
        </label>
        {/* Een cattery is geen opvang: die keuze tonen we daar niet. */}
        {!catteryProfiel && (
          <>
            <label className="vink">
              <input type="checkbox" checked={isOpvang} onChange={(e) => setIsOpvang(e.target.checked)} />
              <span>Dit is een dierenopvang</span>
            </label>
            <p className="hint">
              Dan tonen we “Opvang” bij al je nestjes, in plaats van “Cattery” of “Particulier” — ook bij Vondelingen en Herplaatsing.
            </p>
          </>
        )}
        <div className="paneelkop">
          <h3>{catteryProfiel ? 'Over je cattery' : 'Fokker of cattery'} <small className="opt">optioneel</small></h3>
          {catteryProfiel ? null : (
            <p className="hint">
              Fok je met stamboom? Je catterynaam en vereniging vul je in bij de stamboomgegevens van je nestje. Zijn die compleet en is
              je nestje goedgekeurd, dan krijg je het label “Cattery · met stamboom” en sta je op de pagina{' '}
              <a href="/catteries">Catteries</a>.{' '}
              {catteryLink && (
                <>
                  Nu geen nestje?{' '}
                  <a href="/beheer/cattery" target="_blank" rel="noopener">Maak dan alvast je catterypagina</a>.{' '}
                </>
              )}
              Hieronder vertel je kopers nog iets meer over jezelf.
            </p>
          )}
        </div>
        <label className="veld">
          <span>Fokt sinds (jaar)</span>
          <input inputMode="numeric" value={sinds} onChange={(e) => setSinds(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="Bijv. 2018" />
        </label>
        {!catteryProfiel && (
          <label className="veld">
            <span>Rassen</span>
            <input value={rassen} onChange={(e) => setRassen(e.target.value)} maxLength={120} placeholder="Bijv. Maine Coon, Noorse boskat" />
          </label>
        )}
        <div className="paneelkop">
          <h3>Je links <small className="opt">optioneel</small></h3>
          <p className="hint">Kopers zien deze als knoppen op je profielpagina. Zo zien ze dat je echt bestaat.</p>
        </div>
        <label className="veld">
          <span className="metlogo"><SocialIcoon soort="website" maat={16} /> Website</span>
          <input value={website} onChange={(e) => setWebsite(e.target.value)} inputMode="url" autoCapitalize="none" placeholder="jouwcattery.nl" maxLength={200} />
        </label>
        <div className="row stapel">
          <label className="veld">
            <span className="metlogo"><SocialIcoon soort="facebook" maat={16} /> Facebook-pagina</span>
            <input value={facebook} onChange={(e) => setFacebook(e.target.value)} inputMode="url" autoCapitalize="none" placeholder="facebook.com/jouwcattery" maxLength={200} />
          </label>
          <label className="veld">
            <span className="metlogo"><SocialIcoon soort="instagram" maat={16} /> Instagram</span>
            <input value={instagram} onChange={(e) => setInstagram(e.target.value)} autoCapitalize="none" placeholder="@jouwcattery" maxLength={200} />
          </label>
        </div>
        <p className="hint" style={{ marginTop: -4 }}>
          Tip: zet op je eigen website ook een link naar je profiel op Nestje.
        </p>
        {fout && <p className="fout" role="alert">{fout}</p>}
        <div className="actions">
          <button className="btn groen" disabled={bezig}>{bezig ? 'Bezig…' : 'Opslaan'}</button>
        </div>
      </form>
    </>
  );

  if (ingebed) {
    return (
      <section className="panel" id="catterypagina" aria-labelledby="catterypagina-kop">
        <h2 id="catterypagina-kop" style={{ marginTop: 0 }}>2. Je catterypagina</h2>
        <p className="hint" style={{ marginTop: -4, marginBottom: 12 }}>
          Wat kopers op je pagina zien. Dit pas je vrij aan; Nestje hoeft het niet opnieuw te bekijken.
        </p>
        {inhoud}
      </section>
    );
  }

  return (
    <details className="panel" id="profiel" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary className="aanpassen">
        <span aria-hidden="true">✎</span> Over jou en je profielpagina
        <small>Wie je bent, je cattery, je links</small>
      </summary>
      <p className="hint" style={{ marginTop: 0, marginBottom: 12 }}>
        Kopers vertrouwen een verkoper die ze een beetje kennen. Wat je hier invult, komt op je profielpagina en als blokje
        “Over de verkoper” bij je nestjes. Je profielpagina is ook één vaste link met al je lopende nestjes.
      </p>
      {inhoud}
    </details>
  );
}
