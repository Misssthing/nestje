import Link from 'next/link';
import type { OuderTest } from '@/lib/nest';
import { FIFE_TESTEN_URL, gebruikelijkeTesten, testStand, type TestStand } from '@/lib/rastesten';

const NOOT: Record<TestStand, string> = {
  beide: '',
  moeder: ' · alleen bij de moeder ingevuld',
  vader: ' · alleen bij de vader ingevuld',
  pakket: ' · misschien in het DNA-pakket, vraag ernaar',
  niet: ' · niet ingevuld',
};

/**
 * Laat kopers zien welke testen bij dit ras gebruikelijk zijn en welke de verkoper heeft ingevuld.
 * Bewust neutraal (geen rood, geen kruisje): "niet ingevuld" is niet hetzelfde als "niet getest".
 */
export default function GebruikelijkeTesten({
  rassen, type, moeder, vader, losseTekst,
}: {
  rassen: string[];
  /** Zonder stamboom: het ras is een inschatting van de verkoper. */
  type: boolean;
  moeder: OuderTest[];
  vader: OuderTest[];
  /** Testen staan als één regel tekst ingevuld: die kunnen we niet per test lezen, dus geen stand tonen. */
  losseTekst: boolean;
}) {
  const testen = gebruikelijkeTesten(rassen);
  if (!testen.length) return null;
  const standen = testen.map((t) => testStand(t.sleutel, moeder, vader));
  const een = testen.length === 1;
  const compleet = !losseTekst && standen.every((s) => s === 'beide');
  return (
    <div className="testkaart ras-testen">
      <p className="testkaart-kop">Gebruikelijke {een ? 'test' : 'testen'} bij {type ? 'dit type' : rassen.length > 1 ? 'deze rassen' : rassen[0] === 'Perzisch' ? 'de Perzische kat' : `de ${rassen[0]}`}</p>
      <div className="ras-testen-inhoud">
        <p>
          {type && `Volgens de verkoper lijken deze kittens op: ${rassen.join(' en ')}. Ook zonder stamboom kunnen dezelfde aandoeningen voorkomen. `}
          De internationale kattenvereniging <a href={FIFE_TESTEN_URL} target="_blank" rel="noopener noreferrer">FIFe</a> raadt{' '}
          {een ? 'deze test' : 'deze testen'} aan voor de vader en de moeder:
        </p>
        <ul>
          {testen.map((t, i) => {
            const goed = !losseTekst && standen[i] === 'beide';
            return (
              <li key={t.sleutel}>
                <span className={goed ? 'ok' : undefined} aria-hidden="true">{losseTekst ? '•' : goed ? '✓' : '○'}</span>
                <span>
                  <strong className={goed ? 'ok' : undefined}>{t.gewoon}</strong> ({t.kort}
                  {t.verplicht && ', bij de FIFe verplicht voor fokkatten'})
                  {losseTekst ? '' : goed ? <span className="sr-only"> · ingevuld bij beide ouders</span> : NOOT[standen[i]]}
                  <span className="wat">{t.uitleg}</span>
                </span>
              </li>
            );
          })}
        </ul>
        {losseTekst ? (
          <p>Vraag de verkoper: “Welke testen zijn gedaan, en mag ik de uitslagen zien?”</p>
        ) : (
          !compleet && <p>Niet ingevuld betekent niet altijd niet getest. Vraag de verkoper: “Zijn de ouders getest, en mag ik de uitslagen zien?”</p>
        )}
        <p className="meer"><Link href="/gezondheidstesten-kittens">Lees meer over gezondheidstesten →</Link></p>
      </div>
    </div>
  );
}
