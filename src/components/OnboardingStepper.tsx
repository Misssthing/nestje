/**
 * Bolletjes-balk voor het aanmaakproces van een allereerste nestje (profiel → nestje aanmaken →
 * nestje compleet maken → profiel compleet maken → promoten). Alleen te zien bij het allereerste
 * nestje van een account; daarna is iemand al "ingewerkt" en komt deze balk niet meer terug.
 */
export type OnboardingStap = {
  label: string;
  /** null = nog niet bereikt, dus niet aanklikbaar. */
  href: string | null;
};

export const ONBOARDING_STAPPEN = ['Profiel', 'Nestje', 'Compleet maken', 'Over jou', 'Promoten'];

export default function OnboardingStepper({ huidige, stappen }: { huidige: number; stappen: OnboardingStap[] }) {
  return (
    <>
      {/* Volledige bolletjesbalk: vanaf een iets breder scherm (zie .stepper in globals.css). De
          verbindingslijn is nu één doorlopende lijn achter de bolletjes (via CSS-variabelen hieronder),
          in plaats van een los lijntje per stap — dat laatste viel soms lelijk uit elkaar op bredere
          schermen. */}
      <ol
        className="stepper"
        style={{ '--stepper-n': stappen.length, '--stepper-voortgang': (huidige - 1) / (stappen.length - 1) } as React.CSSProperties}
        aria-label={`Stap ${huidige} van ${stappen.length}`}
      >
        {stappen.map((s, i) => {
          const nr = i + 1;
          const status = nr === huidige ? 'huidig' : nr < huidige ? 'klaar' : 'toekomst';
          const inhoud = (
            <>
              <span className="stepper-bol" aria-hidden="true">{status === 'klaar' ? '✓' : nr}</span>
              <span className="stepper-label">{s.label}</span>
            </>
          );
          return (
            <li key={s.label} className={`stepper-stap ${status}`}>
              {s.href ? (
                <a href={s.href}>{inhoud}</a>
              ) : (
                <span aria-current={status === 'huidig' ? 'step' : undefined}>{inhoud}</span>
              )}
            </li>
          );
        })}
      </ol>
      {/* Compacte versie op een smal (telefoon)scherm: vijf bolletjes met tekst erbij passen daar niet
          netjes. Zie .stepper-compact in globals.css. */}
      <div className="stepper-compact" role="group" aria-label={`Stap ${huidige} van ${stappen.length}`}>
        <div className="stepper-compact-balk" aria-hidden="true">
          <span style={{ width: `${((huidige - 1) / (stappen.length - 1)) * 100}%` }} />
        </div>
        <p className="stepper-compact-tekst">
          Stap {huidige} van {stappen.length}: <strong>{stappen[huidige - 1]?.label}</strong>
        </p>
      </div>
    </>
  );
}
