import Link from 'next/link';
import { vindArtikel } from '@/components/ArtikelInfo';

type Props = {
  /** De href van het huidige artikel, zoals in src/lib/kenniscentrum.ts */
  huidige: string;
};

/** Blok "Over de schrijver" onderaan een kenniscentrum-artikel (uitbreiding auteurs). */
export default function OverDeSchrijver({ huidige }: Props) {
  const gevonden = vindArtikel(huidige);
  if (!gevonden) return null;
  const { auteur } = gevonden;

  return (
    <section className="schrijver panel" aria-labelledby="schrijver-kop">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={auteur.foto} alt={auteur.naam} width={72} height={72} loading="lazy" />
      <div>
        <h2 id="schrijver-kop">Over de schrijver</h2>
        <p className="schrijver-naam">
          <strong>{auteur.naam}</strong> · {auteur.rol}
        </p>
        <p>{auteur.bio}</p>
        <Link href={auteur.pagina} rel="author">
          Meer over {auteur.naam} en Nestje →
        </Link>
      </div>
    </section>
  );
}
