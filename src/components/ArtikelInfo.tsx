import Link from 'next/link';
import { CONFIG } from '@/lib/config';
import { AUTEURS, type Auteur } from '@/lib/auteurs';
import { KENNISCENTRUM_ARTIKELEN, type KennisArtikel } from '@/lib/kenniscentrum';

type Props = {
  /** De href van het huidige artikel, zoals in src/lib/kenniscentrum.ts */
  huidige: string;
};

const MAANDEN = [
  'januari', 'februari', 'maart', 'april', 'mei', 'juni',
  'juli', 'augustus', 'september', 'oktober', 'november', 'december',
];

/** "2026-11-19" → "19 november 2026" (zonder tijdzone-gedoe) */
export function datumNL(iso: string): string {
  const [j, m, d] = iso.split('-').map(Number);
  return `${d} ${MAANDEN[m - 1]} ${j}`;
}

export function vindArtikel(href: string): { artikel: KennisArtikel; auteur: Auteur; nakijker?: Auteur } | null {
  const artikel = KENNISCENTRUM_ARTIKELEN.find((a) => a.href === href);
  if (!artikel) return null;
  const auteur = AUTEURS[artikel.auteur];
  if (!auteur) return null;
  const nakijker = artikel.nagekekenDoor ? AUTEURS[artikel.nagekekenDoor] : undefined;
  return { artikel, auteur, nakijker };
}

function persoon(a: Auteur) {
  return {
    '@type': 'Person',
    name: a.naam,
    url: `${CONFIG.siteUrl}${a.pagina}`,
    image: `${CONFIG.siteUrl}${a.foto}`,
    jobTitle: a.rol,
    ...(a.sameAs.length ? { sameAs: a.sameAs } : {}),
  };
}

/**
 * Regel onder de kop van een kenniscentrum-artikel: foto, "Door Lisette", datum (uitbreiding auteurs).
 * Zet ook de gestructureerde gegevens (schema.org Article met auteur en datums) in de pagina,
 * zodat Google de schrijver en de datum aan het artikel koppelt.
 */
export default function ArtikelInfo({ huidige }: Props) {
  const gevonden = vindArtikel(huidige);
  if (!gevonden) return null;
  const { artikel, auteur, nakijker } = gevonden;
  const isBijgewerkt = artikel.bijgewerkt !== artikel.gepubliceerd;

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: artikel.titel,
    description: artikel.intro,
    image: `${CONFIG.siteUrl}${artikel.afbeelding}`,
    datePublished: artikel.gepubliceerd,
    dateModified: artikel.bijgewerkt,
    inLanguage: 'nl-NL',
    mainEntityOfPage: `${CONFIG.siteUrl}${artikel.href}`,
    author: persoon(auteur),
    ...(nakijker ? { reviewedBy: persoon(nakijker) } : {}),
    publisher: {
      '@type': 'Organization',
      name: CONFIG.appNaam,
      url: CONFIG.siteUrl,
      logo: `${CONFIG.siteUrl}/logo-nestje.png`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
      />
      <div className="artikel-info">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={auteur.foto} alt="" width={40} height={40} />
        <span>
          Door <Link href={auteur.pagina} rel="author">{auteur.naam}</Link>
          {nakijker && (
            <>
              {' '}· nagekeken door <Link href={nakijker.pagina}>{nakijker.naam}</Link>
            </>
          )}
          <br />
          <span className="artikel-info-datum">
            {isBijgewerkt ? 'Bijgewerkt op ' : 'Gepubliceerd op '}
            <time dateTime={artikel.bijgewerkt}>{datumNL(artikel.bijgewerkt)}</time>
          </span>
        </span>
      </div>
    </>
  );
}
