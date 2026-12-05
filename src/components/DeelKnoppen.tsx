import KopieerLink from './KopieerLink';
import SocialIcoon from './SocialIcoon';

type Props = {
  url: string;
  /** Tekst voor het WhatsApp-bericht en de X-post (de link zelf wordt erachter geplakt). */
  deelTekst: string;
  /** Standaard aan. Zet uit als er al een eigen "Link kopiëren"-knop naast staat. */
  kopieren?: boolean;
  className?: string;
};

/** WhatsApp, Facebook en X delen, elk met hun eigen herkenbare kleur, plus optioneel "Link kopiëren". */
export default function DeelKnoppen({ url, deelTekst, kopieren = true, className }: Props) {
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${deelTekst} ${url}`)}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  const xUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(deelTekst)}`;

  return (
    <div className={`deelknoppen${className ? ` ${className}` : ''}`}>
      <a className="btn whatsapp klein" href={whatsappUrl} target="_blank" rel="noopener">
        <SocialIcoon soort="whatsapp" maat={16} />
        <span>WhatsApp</span>
      </a>
      <a className="btn facebook klein" href={facebookUrl} target="_blank" rel="noopener">
        <SocialIcoon soort="facebook" maat={16} />
        <span>Facebook</span>
      </a>
      <a className="btn xx klein" href={xUrl} target="_blank" rel="noopener">
        <SocialIcoon soort="x" maat={14} />
        <span>X</span>
      </a>
      {kopieren && <KopieerLink url={url} className="btn ghost klein" />}
    </div>
  );
}
