/**
 * Bolletjes-balk voor het aanmaakproces van een allereerste nestje (naam en link → nestje aanmaken →
 * nestje compleet maken → profiel compleet maken → promoten). Alleen te zien bij het allereerste
 * nestje van een account. Een volgend nestje krijgt een kortere balk (VOLGEND_STAPPEN).
 */
export type OnboardingStap = {
  label: string;
  /** null = nog niet bereikt, dus niet aanklikbaar. */
  href: string | null;
};

export const ONBOARDING_STAPPEN = ['Naam en link', 'Nestje', 'Compleet maken', 'Over jou', 'Promoten'];

/** Lichtere versie voor een nieuw account dat begint met een herplaatsing: geen profiellink en geen
 *  "Over jou" (één kitten herplaatsen is meestal eenmalig), wel compleet maken en delen. */
export const HERPLAATSING_STAPPEN = ['Herplaatsing', 'Compleet maken', 'Delen'];

/** Voor een tweede (of later) nestje: dezelfde stappen, maar zonder "Naam en link" en "Over jou",
 *  want die zijn bij het eerste nestje al gedaan. */
export const VOLGEND_STAPPEN = ['Nestje', 'Compleet maken', 'Promoten'];

/** Een volgend nestje toont de stappen zolang het nog vers is (twee weken na aanmaken) en niet
 *  afgesloten: daarna is het gewoon een lopend nestje en zou de balk alleen in de weg zitten.
 *  Geldt sinds 17 dec 2026 ook voor een volgende herplaatsing (met HERPLAATSING_STAPPEN). */
export const VOLGEND_DAGEN = 14;
export function inVolgendProces(nest: { afgerond: boolean; soort?: string | null; aangemaakt_op?: string | null }, nu = Date.now()) {
  if (nest.afgerond || !nest.aangemaakt_op) return false;
  return nu - new Date(nest.aangemaakt_op).getTime() < VOLGEND_DAGEN * 864e5;
}

export default function OnboardingStepper({ huidige, stappen }: { huidige: number; stappen: OnboardingStap[] }) {
  return (
    <>
      {/* Volledige bolletjesbalk: vanaf een iets breder scherm (zie .stepper in globals.css). */}
      <ol className="stepper" aria-label={`Stap ${huidige} van ${stappen.length}`}>
        {stappen.map((s, i) => {
          const nr = i + 1;
          const status = nr === huidige ? 'huidig' : nr < huidige ? 'klaar' : 'toekomst';
          const inhoud = (
            <>
              <span className="stepper-bol" aria-hidden="true">{status === 'klaar' ? '✓' : nr}</span>
              <span className="stepper-label">{s.label}</span>
            </>
          );
          // Eigen klassenamen (stap-klaar e.d.): een kale "klaar" botst met de bestaande .klaar-klasse in globals.css.
          return (
            <li key={s.label} className={`stepper-stap stap-${status}`}>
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
