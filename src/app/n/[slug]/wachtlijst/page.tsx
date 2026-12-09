import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Voet from '@/components/Voet';
import { aftelling, datumNL, isDuo } from '@/lib/nest';
import { haalNestOpSlug, nestIsOpen, telVrijeKittens } from '@/lib/wachtlijst/acties';
import AanmeldFormulier from '@/app/wachtlijst/AanmeldFormulier';
import { meldAanVoorNest } from '@/app/wachtlijst/acties';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Interesse in dit nestje', robots: { index: false, follow: false } };

type Props = { params: Promise<{ slug: string }> };

export default async function WachtlijstNest({ params }: Props) {
  const { slug } = await params;
  const nest = await haalNestOpSlug(slug);
  if (!nest || nest.verborgen) notFound();
  const open = await nestIsOpen(nest);
  const a = aftelling(nest.geboortedatum, nest.verhuisleeftijd_weken);
  // Zijn er al kittens vrij (niet alleen onder optie) en heeft de verkoper WhatsApp, dan is rechtstreeks
  // contact sneller dan de wachtlijst — net als op de nestjespagina zelf. We blokkeren de wachtlijst niet
  // (iemand kan hier bewust voor kiezen), maar wijzen wel eerst op de snellere weg.
  const vrijeKittens = open && !a.verwacht ? await telVrijeKittens(nest.id) : 0;
  const whatsappBeter = vrijeKittens > 0 && Boolean(nest.whatsapp_nummer);
  // Herplaatsing: geen wachtlijst met aanbod, maar een eenvoudig interesseformulier. De verkoper krijgt
  // je gegevens meteen per mail en neemt zelf contact op. moeder_naam is hier de naam van de kat(ten).
  if (nest.soort === 'herplaatsing') {
    const naam = nest.moeder_naam;
    return (
      <main className="wrap">
        <div className="bar">
          <Link href={`/n/${nest.slug}`} className="brand">← {naam}</Link>
        </div>
        <section className="hero">
          <h1>Interesse in {naam}</h1>
          <p>Laat je gegevens achter. De verkoper krijgt ze meteen en neemt zelf contact met je op.</p>
        </section>
        {open ? (
          <>
            {nest.whatsapp_nummer && (
              <p className="hint" style={{ marginTop: 0 }}>
                Liever direct contact? <Link href={`/n/${nest.slug}`}>Stuur de verkoper een WhatsApp</Link> via de pagina.
              </p>
            )}
            <ul className="wl-uitleg">
              <li>De verkoper krijgt je naam, e-mailadres, woonplaats en wat je hieronder over jezelf vertelt.</li>
              <li>Dit is nog geen toezegging: de verkoper spreekt eerst met de mensen die interesse hebben.</li>
              <li>In de bevestigingsmail staat een link om je gegevens te wijzigen of je af te melden.</li>
            </ul>
            <AanmeldFormulier
              actie={meldAanVoorNest}
              verborgen={{ slug: nest.slug }}
              knop="Verstuur"
              nieuwsbrief
              telefoon
              zonderVoorkeur
              uitleg="De verkoper ziet je naam, e-mailadres, woonplaats en wat je hierboven invult, maar niet of je de nieuwsbrief wilt. Lees ook onze privacyverklaring."
            />
            <p className="hint">
              <Link href="/privacy">Privacyverklaring</Link> · <Link href="/huisregels">Huisregels</Link>
            </p>
          </>
        ) : (
          <div className="panel">
            <p style={{ marginTop: 0 }}>{naam} {isDuo(naam) ? 'hebben' : 'heeft'} al een nieuw thuis gevonden.</p>
            <div className="actions">
              <Link className="btn primary" href="/kittens">Bekijk het overzicht</Link>
            </div>
          </div>
        )}
        <Voet />
      </main>
    );
  }

  return (
    <main className="wrap">
      <div className="bar">
        <Link href={`/n/${nest.slug}`} className="brand">← Het nestje van {nest.moeder_naam}</Link>
      </div>
      <section className="hero">
        <h1>Interesse in het nestje van {nest.moeder_naam}</h1>
        <p>
          {a.verwacht
            ? `De kittens van ${nest.moeder_naam} worden verwacht rond ${datumNL(a.geboren)}. Meld je nu al aan; je krijgt een mail zodra ze geboren zijn.`
            : 'Laat je gegevens achter. De verkoper ziet je aanmelding en kiest zelf wie een kitten krijgt aangeboden.'}
        </p>
      </section>

      {open ? (
        <>
          {whatsappBeter && (
            <div className="panel" style={{ marginBottom: 20 }}>
              <p style={{ marginTop: 0 }}>
                Er {vrijeKittens === 1 ? 'is nog 1 kitten' : `zijn nog ${vrijeKittens} kittens`} vrij bij dit nestje.
                Dat gaat meestal sneller via WhatsApp dan via de wachtlijst hieronder.
              </p>
              <Link className="btn primary" href={`/n/${nest.slug}`}>Bekijk de vrije kittens</Link>
            </div>
          )}
          <ul className="wl-uitleg">
            <li>De verkoper kiest zelf wie een kitten krijgt aangeboden; dat kan dus even duren.</li>
            <li>Krijg je een kitten aangeboden, dan krijg je een mail en heb je 72 uur om ja of nee te zeggen.</li>
            <li>Zeg je nee, dan blijf je gewoon op de wachtlijst staan.</li>
            <li>In elke mail staat een link om je gegevens te wijzigen of je af te melden.</li>
          </ul>
          <AanmeldFormulier
            actie={meldAanVoorNest}
            verborgen={{ slug: nest.slug }}
            knop="Aanmelden"
            nieuwsbrief
            telefoon
            uitleg="De verkoper ziet je naam, e-mailadres, woonplaats en wat je hierboven invult, maar niet of je de nieuwsbrief wilt. Lees ook onze privacyverklaring."
          />
          <p className="hint">
            <Link href="/privacy">Privacyverklaring</Link> · <Link href="/huisregels">Huisregels</Link>
          </p>
        </>
      ) : (
        <div className="panel">
          <p style={{ marginTop: 0 }}>Alle kittens uit dit nestje hebben al een plek, dus aanmelden kan niet meer.</p>
          <div className="actions">
            <Link className="btn primary" href="/kittens">Bekijk andere nestjes</Link>
            <Link className="btn ghost" href="/wachtlijst/ras">Mail me bij nieuwe nestjes</Link>
          </div>
        </div>
      )}
      <Voet />
    </main>
  );
}
