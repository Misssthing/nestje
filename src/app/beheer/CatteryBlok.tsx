import Link from 'next/link';
import { catteryMist, type CatteryProfiel } from '@/lib/cattery';
import { fotoThumbUrl } from '@/lib/config';
import SlimmeFoto from '@/components/SlimmeFoto';

/**
 * Vast blok bovenaan beheer voor een verkoper met een catteryprofiel (lib/cattery). Rustig (wit) zolang er niets
 * hoeft; alleen oranje tekst als Nestje om een aanpassing vraagt of als het profiel nog niet compleet is.
 */
export default function CatteryBlok({
  c,
  profielSlug,
  magDekkaters,
  viaNestje,
}: {
  c: CatteryProfiel;
  profielSlug: string | null;
  /** Alleen waar als Nestje het bewijs van inschrijving heeft gezien (label "Cattery gecontroleerd"). */
  magDekkaters: boolean;
  /** Staat de cattery al bij Catteries dankzij een goedgekeurd nestje? */
  viaNestje: boolean;
}) {
  const mist = catteryMist(c);
  const naam = /^cattery\b/i.test(c.cattery) ? c.cattery : `Cattery ${c.cattery}`;
  const goed = c.controle_status === 'goedgekeurd';
  const inLijst = goed || (viaNestje && mist.length === 0 && c.controle_status !== 'aanpassen');

  // id="profiel": oude links naar /beheer#profiel (bewerkicoon, checklist) komen zo bij dit blok uit.
  return (
    <section className="panel cattery-blok" id="profiel" aria-label="Je cattery">
      {c.foto ? (
        <SlimmeFoto className="cattery-blok-foto" src={fotoThumbUrl(c.foto)} alt="" loading="eager" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="cattery-blok-foto" src="/cattery-standaard.svg" alt="" />
      )}
      <div className="cattery-blok-tekst">
        <h2>{naam}</h2>
        {goed && magDekkaters ? (
          <span className="chip vrij">✓ Cattery gecontroleerd</span>
        ) : c.controle_status === 'aanpassen' ? (
          <p className="cattery-blok-let">Nestje vraagt een aanpassing{c.controle_reden ? `: ${c.controle_reden}` : '.'}</p>
        ) : inLijst ? (
          <p className="hint">Je staat bij Catteries. {c.bewijs ? 'Nestje bekijkt je bewijs van inschrijving.' : magDekkaters ? '' : 'Wil je ook het label “Cattery gecontroleerd”? Voeg dan een bewijs van inschrijving toe.'}</p>
        ) : mist.length ? (
          <p className="cattery-blok-let">Nog niet compleet: {mist.join(', ')}.</p>
        ) : (
          <p className="hint">Wacht op controle door Nestje. Je krijgt een mail zodra je cattery bij Catteries staat.</p>
        )}
        <div className="cattery-blok-knoppen">
          {inLijst && profielSlug && (
            <a className="btn ghost klein" href={`/van/${profielSlug}`} target="_blank" rel="noopener">Bekijk je catterypagina</a>
          )}
          <Link className={`btn klein ${!goed && (mist.length || c.controle_status === 'aanpassen') ? 'primary' : 'ghost'}`} href="/beheer/cattery">
            {goed ? 'Catterypagina bewerken' : c.controle_status === 'aanpassen' ? 'Aanpassen' : mist.length ? 'Afmaken' : 'Catterypagina bewerken'}
          </Link>
          {magDekkaters && <Link className="btn ghost klein" href="/beheer/dekkaters">Dekkaters</Link>}
        </div>
      </div>
    </section>
  );
}
