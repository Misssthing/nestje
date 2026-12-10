import { aftelling, datumNL } from '@/lib/nest';

export default function Aftelling({
  geboortedatum,
  weken,
  geschat = false,
  enkelvoud = false,
  volwassen = false,
}: {
  geboortedatum: string;
  weken: number;
  geschat?: boolean;
  enkelvoud?: boolean;
  /** Herplaatsing van een volwassen kat: geen "Verhuizen vanaf" (dat is dan jaren geleden). */
  volwassen?: boolean;
}) {
  const a = aftelling(geboortedatum, weken);

  if (a.verwacht) {
    return (
      <>
        <div className="countdown">
          <div className="big">{a.dagenTotGeboorte}</div>
          <div className="txt">{a.dagenTotGeboorte === 1 ? 'dag' : 'dagen'} tot de kittens komen</div>
        </div>
        <div className="track" aria-hidden="true">
          <span style={{ width: '0%' }} />
        </div>
        <div className="trackmeta">
          <span>Verwacht rond {datumNL(a.geboren)}</span>
          <span>Verhuizen vanaf {datumNL(a.verhuis)}</span>
        </div>
      </>
    );
  }

  return (
    <>
      <div className={`countdown${a.wekenTeGaan > 0 ? '' : ' voltooid'}`}>
        {a.wekenTeGaan > 0 ? (
          <>
            <div className="big">{a.wekenTeGaan}</div>
            <div className="txt">
              {a.wekenTeGaan === 1 ? 'week' : 'weken'} tot {enkelvoud ? 'het mag' : 'ze mogen'} verhuizen
            </div>
          </>
        ) : (
          <div className="txt">✓ {enkelvoud ? 'Kan' : 'Kunnen'} direct verhuizen</div>
        )}
      </div>
      {a.wekenTeGaan > 0 && (
        <div className="track" aria-hidden="true">
          <span style={{ width: `${a.voortgang}%` }} />
        </div>
      )}
      <div className="trackmeta">
        <span>{geschat ? `Geboren rond ${datumNL(a.geboren)}` : `Geboren ${datumNL(a.geboren)}`}</span>
        {!volwassen && <span>Verhuizen vanaf {datumNL(a.verhuis)}</span>}
      </div>
    </>
  );
}
