import { CONFIG } from '@/lib/config';
import { aantalKittens, isDuo, zoektThuis } from '@/lib/nest';
import { rassenOpsomming } from './rassen';

/**
 * Mails versturen via Brevo (dezelfde dienst als de inlogmails).
 * Nodig in Vercel: BREVO_API_KEY. Het afzenderadres moet in Brevo geverifieerd zijn.
 */
const AFZENDER = { name: 'Nestje', email: 'nestje@kattenverzorging.com' };

export async function stuurMail(aan: string, onderwerp: string, html: string, antwoordAan?: string) {
  const sleutel = process.env.BREVO_API_KEY;
  if (!sleutel) {
    console.error('BREVO_API_KEY ontbreekt; mail niet verstuurd:', onderwerp);
    return false;
  }
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': sleutel, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: AFZENDER,
      to: [{ email: aan }],
      subject: onderwerp,
      htmlContent: html,
      ...(antwoordAan ? { replyTo: { email: antwoordAan } } : {}),
    }),
  });
  if (!res.ok) console.error('Brevo-fout', res.status, await res.text().catch(() => ''));
  return res.ok;
}

export function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export const url = (pad: string) => `${CONFIG.siteUrl}${pad}`;

/** Eenvoudige, nette opmaak die in elke mailapp werkt. Alleen veilige (ge-escapete) tekst erin stoppen. */
function opmaak(kop: string, alineas: string[], knop?: { tekst: string; href: string }, voet?: string) {
  const p = alineas.map((a) => `<p style="margin:0 0 14px;line-height:1.5">${a}</p>`).join('');
  const b = knop
    ? `<p style="margin:22px 0"><a href="${knop.href}" style="background:#1F2A24;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:600;display:inline-block">${esc(knop.tekst)}</a></p>`
    : '';
  const v = voet ? `<p style="margin:24px 0 0;font-size:13px;color:#5E6B63;line-height:1.5">${voet}</p>` : '';
  return `<!doctype html><html lang="nl"><body style="margin:0;background:#EEF1EC;padding:24px 12px;font-family:-apple-system,'Segoe UI',Roboto,sans-serif;color:#1F2A24">
<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:28px 24px">
<p style="margin:0 0 18px"><img src="${url('/logo-nestje-mail.png')}" alt="Nestje" width="115" height="32" style="display:block;height:32px;width:auto;border:0" /></p>
<h1 style="font-size:22px;line-height:1.25;margin:0 0 16px">${esc(kop)}</h1>${p}${b}${v}
</div>
<p style="max-width:520px;margin:14px auto 0;font-size:12px;color:#5E6B63;line-height:1.5;text-align:center">
Volg ons op <a href="https://www.instagram.com/nestjespagina/" style="color:#5E6B63">Instagram: @nestjespagina</a><br>
Nestje is onderdeel van <a href="https://www.kattenverzorging.com/" style="color:#5E6B63">kattenverzorging.com</a>
</p></body></html>`;
}

const beheerVoet = (token: string) =>
  `Gegevens wijzigen of afmelden? <a href="${url(`/wachtlijst/${token}`)}" style="color:#1F2A24">Bekijk je aanmelding</a>.`;
const rasVoet = (token: string) =>
  `Gegevens wijzigen of geen mails meer? <a href="${url(`/wachtlijst/ras/${token}`)}" style="color:#1F2A24">Bekijk je aanmelding</a>.`;

// ─── Mails aan kopers: nestlijst ───────────────────────────────

export function mailAanmeldingOntvangen(o: { naam: string; moeder: string; slug: string; token: string; verwacht: boolean; herplaatsing?: boolean }) {
  // Herplaatsing: geen wachtlijst met aanbod, maar een interesseformulier. De verkoper krijgt je gegevens
  // meteen en neemt zelf contact op. (moeder = de naam van de kat zelf, of "Teddy en Cocco".)
  if (o.herplaatsing) {
    return {
      onderwerp: `Je interesse in ${o.moeder} is doorgegeven`,
      html: opmaak(
        `Je interesse is doorgegeven`,
        [
          `Hoi ${esc(o.naam)},`,
          `De verkoper van ${esc(o.moeder)} heeft je gegevens ontvangen en neemt zelf contact met je op. <strong>Dit is nog geen toezegging</strong>: de verkoper spreekt eerst met de mensen die interesse hebben.`,
          'Kom altijd eerst kijken en betaal nooit vooruit aan iemand die je niet hebt ontmoet.',
        ],
        { tekst: `Bekijk ${o.moeder}`, href: url(`/n/${o.slug}`) },
        beheerVoet(o.token),
      ),
    };
  }
  return {
    onderwerp: `Je staat op de wachtlijst voor het nestje van ${o.moeder}`,
    html: opmaak(
      `Je staat op de wachtlijst`,
      [
        `Hoi ${esc(o.naam)},`,
        `Je staat nu op de wachtlijst voor het nestje van ${esc(o.moeder)}. <strong>Dit is nog geen toezegging dat je een kitten krijgt</strong> — de verkoper bekijkt alle aanmeldingen en kiest zelf wie een kitten aangeboden krijgt.`,
        o.verwacht
          ? 'De kittens zijn nog niet geboren. Je krijgt een mail zodra ze er zijn.'
          : 'Kiest de verkoper jou, dan ontvang je een aparte mail met het aanbod. Je hebt dan 72 uur om te reageren.',
      ],
      { tekst: 'Bekijk het nestje', href: url(`/n/${o.slug}`) },
      beheerVoet(o.token),
    ),
  };
}

export function mailGeboren(o: { naam: string; moeder: string; slug: string; token: string; aantal: number }) {
  return {
    onderwerp: `De kittens van ${o.moeder} zijn geboren`,
    html: opmaak(
      `De kittens zijn geboren`,
      [
        `Hoi ${esc(o.naam)},`,
        `Goed nieuws: ${esc(o.moeder)} heeft ${o.aantal === 1 ? '1 kitten' : `${o.aantal} kittens`} gekregen. Je staat nog steeds op de wachtlijst.`,
        'De verkoper laat je weten als er een kitten voor je is. Op de nestjespagina zie je de foto’s en hoe oud ze zijn.',
      ],
      { tekst: 'Bekijk de kittens', href: url(`/n/${o.slug}`) },
      beheerVoet(o.token),
    ),
  };
}

export function mailAanbod(o: {
  naam: string; moeder: string; kitten: string; omschrijving: string; token: string; verlooptOp: Date;
  slug: string; kittenId: string; foto: string | null;
  /** Kittens die alleen samen verhuizen: `kitten` is dan "Tijger en Muis" en ze worden samen aangeboden. */
  samen?: boolean;
}) {
  const tot = o.verlooptOp.toLocaleString('nl-NL', {
    weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam',
  });
  const kittenLink = url(`/n/${o.slug}#kitten-${o.kittenId}`);
  const foto = o.foto
    ? `<a href="${kittenLink}"><img src="${o.foto}" alt="${esc(o.kitten)}" width="472" style="display:block;width:100%;max-width:472px;height:auto;border-radius:14px;margin:0 0 6px" /></a>`
    : '';
  return {
    onderwerp: o.samen ? `Er zijn kittens voor je: ${o.kitten}` : `Er is een kitten voor je: ${o.kitten}`,
    html: opmaak(
      o.samen ? `Er zijn kittens voor je` : `Er is een kitten voor je`,
      [
        `Hoi ${esc(o.naam)},`,
        o.samen
          ? `De verkoper van het nestje van ${esc(o.moeder)} biedt je <strong>${esc(o.kitten)}</strong> samen aan (${esc(o.omschrijving)}). Ze verhuizen alleen samen.`
          : `De verkoper van het nestje van ${esc(o.moeder)} biedt je <strong>${esc(o.kitten)}</strong> aan (${esc(o.omschrijving)}).`,
        ...(foto ? [foto] : []),
        `<a href="${kittenLink}" style="color:#1F2A24;font-weight:600">Bekijk ${esc(o.kitten)} en de rest van het nestje →</a>`,
        o.samen
          ? `Laat vóór <strong>${esc(tot)}</strong> weten of je ze wilt. Daarna kan de verkoper ze aan iemand anders aanbieden.`
          : `Laat vóór <strong>${esc(tot)}</strong> weten of je dit kitten wilt. Daarna kan de verkoper het aan iemand anders aanbieden.`,
        'Zeg je nee, dan blijf je gewoon op de wachtlijst staan.',
      ],
      { tekst: 'Ja of nee zeggen', href: url(`/wachtlijst/${o.token}`) },
      'Kom altijd eerst kijken bij het kitten en de moeder, en betaal nooit vooruit aan iemand die je niet hebt ontmoet.',
    ),
  };
}

export function mailGeaccepteerdKoper(o: { naam: string; moeder: string; kitten: string; slug: string; verkoperEmail: string | null; samen?: boolean }) {
  const kop = `${o.kitten} ${o.samen ? 'zijn' : 'is'} voor je gereserveerd`;
  return {
    onderwerp: kop,
    html: opmaak(
      kop,
      [
        `Hoi ${esc(o.naam)},`,
        `Je hebt ja gezegd tegen ${esc(o.kitten)} uit het nestje van ${esc(o.moeder)}. De verkoper heeft hier ook een mail over gekregen en neemt contact met je op om kennis te maken en eventuele vragen te beantwoorden.`,
        o.verkoperEmail
          ? `Wil je zelf alvast contact? Beantwoord deze mail, dan komt je bericht bij de verkoper.`
          : '',
        `Alvast voorbereiden? Lees <a href="${url('/eerste-dagen')}" style="color:#1F2A24;font-weight:600">hoe je een kitten de eerste dagen rustig laat wennen</a>.`,
      ].filter(Boolean),
      { tekst: 'Bekijk het nestje', href: url(`/n/${o.slug}`) },
      'Kom altijd eerst kijken bij het kitten en de moeder, en betaal nooit vooruit aan iemand die je niet hebt ontmoet.',
    ),
  };
}

export function mailReserveringGeannuleerd(o: {
  naam: string; moeder: string; kitten: string; slug: string; token: string; terugOpLijst: boolean;
}) {
  return {
    onderwerp: `Reservering van ${o.kitten} gaat niet door`,
    html: opmaak(
      `De reservering gaat niet door`,
      [
        `Hoi ${esc(o.naam)},`,
        `De verkoper van het nestje van ${esc(o.moeder)} heeft de reservering van ${esc(o.kitten)} geannuleerd.`,
        o.terugOpLijst
          ? 'Je staat weer op de wachtlijst, met je oorspronkelijke aanmelddatum. Komt er een kitten voor je vrij, dan krijg je een mail.'
          : 'Je staat niet meer op de wachtlijst van dit nestje. In het overzicht vind je andere nestjes met kittens die nog vrij zijn.',
      ],
      o.terugOpLijst
        ? { tekst: 'Bekijk het nestje', href: url(`/n/${o.slug}`) }
        : { tekst: 'Bekijk andere nestjes', href: url('/kittens') },
      o.terugOpLijst ? beheerVoet(o.token) : 'Vragen hierover? Neem contact op met de verkoper.',
    ),
  };
}

export function mailDoorgeschoven(o: { naam: string; vanMoeder: string; naarMoeder: string; naarSlug: string; token: string }) {
  return {
    onderwerp: `Je staat nu op de wachtlijst voor het nestje van ${o.naarMoeder}`,
    html: opmaak(
      `Je bent doorgeschoven`,
      [
        `Hoi ${esc(o.naam)},`,
        `De verkoper heeft je aanmelding voor het nestje van ${esc(o.vanMoeder)} overgezet naar het nestje van ${esc(o.naarMoeder)}. Je houdt je oorspronkelijke aanmelddatum.`,
      ],
      { tekst: 'Bekijk het nieuwe nestje', href: url(`/n/${o.naarSlug}`) },
      beheerVoet(o.token),
    ),
  };
}

export function mailNestVol(o: {
  naam: string; moeder: string; ras: string | null;
  alternatieven: { slug: string; moeder: string; regel: string }[];
  herplaatsing?: boolean;
}) {
  if (o.herplaatsing) {
    const hebben = isDuo(o.moeder) ? 'hebben' : 'heeft';
    return {
      onderwerp: `${o.moeder} ${hebben} een nieuw thuis`,
      html: opmaak(
        `${o.moeder} ${hebben} een nieuw thuis`,
        [
          `Hoi ${esc(o.naam)},`,
          `${esc(o.moeder)} ${hebben} een nieuw thuis gevonden. Jammer dat het deze keer niet gelukt is, en bedankt voor je interesse.`,
          'In het overzicht vind je andere kittens en katten die nog een thuis zoeken.',
        ],
        { tekst: 'Bekijk het overzicht', href: url('/kittens') },
      ),
    };
  }
  const lijst = o.alternatieven.length
    ? `<ul style="margin:0 0 14px;padding-left:20px;line-height:1.6">${o.alternatieven
        .map((a) => `<li><a href="${url(`/n/${a.slug}`)}" style="color:#1F2A24">Het nestje van ${esc(a.moeder)}</a>, ${esc(a.regel)}</li>`)
        .join('')}</ul>`
    : '';
  return {
    onderwerp: `Het nestje van ${o.moeder} is vol`,
    html: opmaak(
      `Dit nestje is vol`,
      [
        `Hoi ${esc(o.naam)},`,
        `Alle kittens uit het nestje van ${esc(o.moeder)} hebben een plek. Jammer dat het deze keer niet gelukt is. Je aanmelding voor dit nestje is daarmee gesloten.`,
        lijst ? `Deze nestjes${o.ras ? ` met ${esc(o.ras)}` : ''} hebben nog kittens vrij:${lijst}` : '',
        o.ras
          ? `Wil je een mail als er een nieuw nestje ${esc(o.ras)} bij komt? Zet je dan op de raslijst.`
          : 'In het overzicht vind je andere nestjes met kittens die nog vrij zijn.',
      ].filter(Boolean),
      o.ras
        ? { tekst: `Zet me op de raslijst ${o.ras}`, href: url(`/wachtlijst/ras?ras=${encodeURIComponent(o.ras)}`) }
        : { tekst: 'Bekijk andere nestjes', href: url('/kittens') },
    ),
  };
}

export function mailVerwijderdVanWachtlijst(o: { naam: string; moeder: string; herplaatsing?: boolean }) {
  if (o.herplaatsing) {
    return {
      onderwerp: `Een update over ${o.moeder}`,
      html: opmaak(
        `Even een update voor je`,
        [
          `Hoi ${esc(o.naam)},`,
          `Bedankt voor je interesse in ${esc(o.moeder)}! De verkoper heeft je aanmelding afgesloten, jammer genoeg kon het dit keer niet rond komen.`,
          'In het overzicht vind je andere kittens en katten die nog een thuis zoeken.',
        ],
        { tekst: 'Bekijk het overzicht', href: url('/kittens') },
      ),
    };
  }
  return {
    onderwerp: `Een update over de wachtlijst van het nestje van ${o.moeder}`,
    html: opmaak(
      `Even een update voor je`,
      [
        `Hoi ${esc(o.naam)},`,
        `Eerst nog bedankt voor je interesse in het nestje van ${esc(o.moeder)}!`,
        `De verkoper heeft de wachtlijst inmiddels gesloten. Dat betekent dat je er niet meer op staat, jammer genoeg kon het dit keer niet rond komen.`,
        'Gelukkig komen er regelmatig nieuwe nestjes bij. In het overzicht vind je andere kittens die nog op zoek zijn naar een thuis.',
      ],
      { tekst: 'Bekijk andere nestjes', href: url('/kittens') },
    ),
  };
}

// ─── Mails aan kopers: raslijst ────────────────────────────────

export function mailRasBevestigen(o: { naam: string; rassen: string[]; token: string; nieuwsbrief?: boolean; zonderStamboom?: boolean }) {
  const ras = rassenOpsomming(o.rassen);
  const metOfZonder = o.zonderStamboom ? 'mét of zonder stamboom' : 'mét stamboom';
  return {
    onderwerp: `Bevestig je aanmelding voor de raslijst ${ras}`,
    html: opmaak(
      `Bevestig je e-mailadres`,
      [
        `Hoi ${esc(o.naam)},`,
        `Je wilt een mail krijgen zodra er een nieuw nestje ${esc(ras)} ${metOfZonder} op Nestje verschijnt. Bevestig eerst dat dit jouw e-mailadres is.`,
        ...(o.nieuwsbrief ? ['Je hebt ook aangegeven dat je de Nestje-nieuwsbrief wilt ontvangen. Met dezelfde knop bevestig je die aanmelding.'] : []),
      ],
      { tekst: 'Bevestig mijn aanmelding', href: url(`/wachtlijst/ras/${o.token}`) },
      'Heb je je niet aangemeld? Dan kun je deze mail negeren. Zonder bevestiging sturen we je niets meer.',
    ),
  };
}

export function mailNieuwNestRas(o: {
  naam: string; ras: string; token: string; moeder: string; slug: string;
  woonplaats: string | null; verwacht: boolean; vrij: number; wekenTeGaan: number;
  /** Dit nestje heeft geen stamboom; het ras is een inschatting van de verkoper, geen bevestigd ras. */
  zonderStamboom?: boolean;
}) {
  const link = `<a href="${url(`/n/${o.slug}`)}" style="color:#1F2A24">het nestje van ${esc(o.moeder)}</a>`;
  const vindZin = o.woonplaats ? `Je vindt ${link} in ${esc(o.woonplaats)}.` : `Bekijk ${link}.`;
  const kittensZin = o.verwacht
    ? 'Het nestje wordt nog verwacht.'
    : `Er ${o.vrij === 1 ? 'is' : 'zijn'} nog ${aantalKittens(o.vrij)} beschikbaar${
        o.wekenTeGaan > 0 ? ` en ze mogen over ongeveer ${o.wekenTeGaan} ${o.wekenTeGaan === 1 ? 'week' : 'weken'} verhuizen.` : ' en ze mogen verhuizen.'
      }`;
  return {
    onderwerp: `Nieuw nestje ${o.ras}${o.zonderStamboom ? ' (zonder stamboom)' : ''}: het nestje van ${o.moeder}`,
    html: opmaak(
      `Nieuw nestje ${o.ras}`,
      [
        `Hoi ${esc(o.naam)},`,
        o.zonderStamboom
          ? `Er is een nieuw nestje aangemeld op Nestje! Het gaat om een nestje ${esc(o.ras)}, aangeboden zonder stamboom.`
          : `Er is een nieuw nestje ${esc(o.ras)} met stamboom aangemeld op Nestje!`,
        `${vindZin} ${kittensZin}`,
        'Heb je interesse in dit nestje? Meld je dan direct aan — met één klik geef je je gegevens door aan de verkoper.',
      ],
      { tekst: 'Meld me aan voor dit nestje', href: url(`/wachtlijst/ras/${o.token}/nestje/${o.slug}`) },
      rasVoet(o.token),
    ),
  };
}

export function mailRasHerinnering(o: { naam: string; rassen: string[]; token: string; tot: Date }) {
  const ras = rassenOpsomming(o.rassen);
  return {
    onderwerp: `Wil je op de raslijst ${ras} blijven?`,
    html: opmaak(
      `Wil je op de raslijst blijven?`,
      [
        `Hoi ${esc(o.naam)},`,
        `Je staat bijna een jaar op de raslijst ${esc(ras)}. Op ${esc(o.tot.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' }))} verloopt je aanmelding en verwijderen we je gegevens.`,
        'Wil je blijven? Klik op de knop, dan verlengen we je aanmelding met een jaar.',
      ],
      { tekst: 'Ik wil blijven', href: url(`/wachtlijst/ras/${o.token}`) },
    ),
  };
}

// ─── Mails aan verkopers ──────────────────────────────────────

/** Rechtstreeks naar de wachtlijst van dit nestje in het beheer (klapt vanzelf open). */
const beheerLink = (nestId: string) => url(`/beheer/${nestId}#wachtlijst`);

export function mailVerkoperWachtlijstHerinnering(o: {
  nestId: string; moeder: string; aantal: number; oudsteDagen: number;
}) {
  return {
    onderwerp: `${o.aantal === 1 ? 'Iemand wacht' : `${o.aantal} mensen wachten`} op een reactie voor het nestje van ${o.moeder}`,
    html: opmaak(
      'Mensen wachten op je reactie',
      [
        `${o.aantal === 1 ? 'Er staat iemand' : `Er staan ${o.aantal} mensen`} op de wachtlijst voor het nestje van ${esc(o.moeder)}, en de oudste aanmelding is al ${o.oudsteDagen} dagen geleden.`,
        'Heb je deze mensen al gesproken, bijvoorbeeld gebeld of geappt? Dan hoef je niets te doen. Nog geen contact gehad? Kijk dan even bij de wachtlijst in je beheer — daar vind je alle geïnteresseerden voor dit nestje, en kun je iemand een kitten aanbieden of zelf een mailtje of appje sturen om te laten weten hoe het ervoor staat.',
      ],
      { tekst: 'Naar de wachtlijst', href: url(`/beheer/${o.nestId}`) },
    ),
  };
}

export function mailVerkoperOnafgemaakteNestje(o: { nestId: string; moeder: string }) {
  return {
    onderwerp: `Je bent er bijna! Maak de pagina van ${o.moeder} af`,
    html: opmaak(
      'Je bent er bijna',
      [
        `Je begon een nestjespagina voor ${esc(o.moeder)}, maar die staat nog niet in het overzicht — er ontbreken nog kittens of foto's.`,
        'Vul de rest rustig aan, in je eigen tempo — dat hoeft niet in één keer. Heb je hulp nodig, of lukt het niet meer? Laat het gerust weten via nestje@kattenverzorging.com.',
      ],
      { tekst: 'Nestje afmaken', href: url(`/beheer/${o.nestId}`) },
    ),
  };
}

export function mailVerkoperNietBegonnen(o: { naam: string }) {
  return {
    onderwerp: 'Je bent begonnen op Nestje: wat wil je erop zetten?',
    html: opmaak(
      `Hoi ${o.naam}`,
      [
        'Je hebt je naam en je eigen link op Nestje opgeslagen, maar er staat nog niets op je pagina. Misschien kwam er iets tussen, of wist je niet goed welke kant je op moest. Geen probleem: je gaat verder waar je was.',
        'Kies wat je op Nestje wilt zetten:<br>🐱 <strong>Een nestje kittens</strong>: één pagina met de moeder en alle kittens.<br>🏠 <strong>Een kitten of kat herplaatsen</strong>: snel online in drie stappen.<br>⭐ <strong>Je cattery, nog zonder nestje</strong>: kopers vinden je al bij Catteries.',
        'Lukt iets niet, of heb je een vraag? Beantwoord gerust deze mail.',
      ],
      { tekst: 'Verder op Nestje', href: url('/beheer') },
    ),
  };
}

/**
 * Herinneringen rond de uitgerekende datum (zie geboorteHerinneringen). Bewust neutraal: geen
 * "gefeliciteerd", want we weten niet of de bevalling goed is gegaan — en geen haast.
 */
export function mailVerkoperGeboorteVraag(o: { nestId: string; moeder: string; uitgerekend: string; tot: string; online: boolean }) {
  return {
    onderwerp: `Hoe staat het met het nestje van ${o.moeder}?`,
    html: opmaak(
      `Hoe staat het met ${o.moeder}?`,
      [
        `${esc(o.moeder)} was uitgerekend rond ${esc(o.uitgerekend)}. De eerste dagen met een nestje zijn druk, dus dit heeft geen haast.`,
        'Zijn de kittens er? Klik dan in je beheer op “De kittens zijn er”: mensen op je wachtlijst krijgen pas daarna bericht. Vul daarna, wanneer het jou uitkomt, per kitten de naam, het geslacht, de vacht en een foto in.',
        o.online
          ? `Tot ${esc(o.tot)} blijft je pagina gewoon online zoals hij nu is. Daarna zijn die gegevens nodig om in het overzicht te blijven en je link te laten werken.`
          : `Let op: je pagina staat nog niet online, want er ontbreekt nog iets, zoals de foto van de moeder. In je beheer zie je wat er nog nodig is (de stappen met een ster). Vul je dat aan, dan werkt je link meteen. De kittengegevens hebben tot ${esc(o.tot)} de tijd.`,
        'Duurt het nog even, of is het anders gelopen dan je hoopte? Dan kun je de datum aanpassen, of je nestje afsluiten of verwijderen in je beheer. Vragen? Mail gerust naar nestje@kattenverzorging.com.',
      ],
      { tekst: 'Naar je nestje', href: url(`/beheer/${o.nestId}`) },
    ),
  };
}

export function mailVerkoperGeboorteLaatste(o: { nestId: string; moeder: string; tot: string; dagenOver: number; online: boolean }) {
  const termijn = o.dagenOver <= 0 ? 'vandaag' : o.dagenOver === 1 ? 'morgen' : `over ${o.dagenOver} dagen`;
  return {
    onderwerp: o.online
      ? `Vul de kittens van ${o.moeder} aan, dan blijft je pagina online`
      : `Vul het nestje van ${o.moeder} aan, dan komt je pagina online`,
    html: opmaak(
      o.online ? 'Nog even de kittens aanvullen' : 'Je pagina staat nog niet online',
      [
        o.online
          ? `Je pagina van het nestje van ${esc(o.moeder)} staat online tot en met ${esc(o.tot)} (${termijn}). Daarna verdwijnt hij uit het overzicht, en werkt je link pas weer als de kittens zijn ingevuld.`
          : `Je pagina van het nestje van ${esc(o.moeder)} staat nog niet online: er ontbreekt nog iets, zoals de foto van de moeder. In je beheer zie je wat er nog nodig is (de stappen met een ster). Na ${esc(o.tot)} (${termijn}) zijn daarnaast de kittens nodig.`,
        'Wat er voor de kittens nodig is: per kitten een naam, het geslacht, de vacht en een foto, en een prijs (of “prijs in overleg”) voor kittens die nog vrij zijn.',
        'Duurt het langer, of is het anders gelopen? Pas dan de geboortedatum aan, of sluit je nestje af of verwijder het in je beheer. Vragen? Mail gerust naar nestje@kattenverzorging.com.',
      ],
      { tekst: 'Kittens aanvullen', href: url(`/beheer/${o.nestId}`) },
    ),
  };
}

export function mailVerkoperNieuweAanmelding(o: {
  nestId: string; moeder: string; naam: string; woonplaats: string;
  voorkeur_geslacht: string; voorkeur_vacht: string | null; motivatie: string | null;
  herplaatsing?: boolean; email?: string; telefoon?: string | null;
}) {
  // Herplaatsing: geen wachtlijst om iemand een kitten aan te bieden. De verkoper krijgt hier alles om
  // zelf contact op te nemen; in het beheer staat dezelfde lijst onder "Wie heeft interesse".
  if (o.herplaatsing) {
    const contact = [
      o.email ? `E-mail: <a href="mailto:${esc(o.email)}" style="color:#1F2A24">${esc(o.email)}</a>` : '',
      o.telefoon ? `Telefoon: ${esc(o.telefoon)}` : '',
    ].filter(Boolean).join('<br>');
    return {
      onderwerp: `${o.naam} heeft interesse in ${o.moeder}`,
      html: opmaak(
        `Iemand heeft interesse in ${o.moeder}`,
        [
          `${esc(o.naam)} uit ${esc(o.woonplaats)} heeft interesse in ${esc(o.moeder)}.`,
          contact,
          o.motivatie ? `<strong>Over ${esc(o.naam)}:</strong><br>${esc(o.motivatie).replace(/\n/g, '<br>')}` : '',
          `Neem zelf contact op met ${esc(o.naam)}. Beantwoord deze mail om direct terug te mailen.`,
        ].filter(Boolean),
        { tekst: 'Bekijk wie interesse heeft', href: url(`/beheer/${o.nestId}#interesse`) },
      ),
    };
  }
  const voorkeur = [o.voorkeur_geslacht === 'geen' ? '' : o.voorkeur_geslacht, o.voorkeur_vacht ?? ''].filter(Boolean).join(', ');
  return {
    onderwerp: `Nieuwe aanmelding voor het nestje van ${o.moeder}`,
    html: opmaak(
      `Nieuwe aanmelding op je wachtlijst`,
      [
        `${esc(o.naam)} uit ${esc(o.woonplaats)} heeft zich aangemeld voor het nestje van ${esc(o.moeder)}.`,
        voorkeur ? `<strong>Voorkeur:</strong> ${esc(voorkeur)}` : '',
        o.motivatie ? `<strong>Over ${esc(o.naam)}:</strong><br>${esc(o.motivatie).replace(/\n/g, '<br>')}` : '',
        `Heeft ${esc(o.naam)} je interesse? Ga naar je wachtlijst om een kitten aan te bieden.`,
      ].filter(Boolean),
      { tekst: 'Bekijk je wachtlijst', href: beheerLink(o.nestId) },
      `Wil je eerst wat vragen stellen? Beantwoord deze mail om ${esc(o.naam)} direct te mailen.`,
    ),
  };
}

export function mailVerkoperReactie(o: { nestId: string; moeder: string; naam: string; kitten: string; soort: 'ja' | 'nee' | 'verlopen'; samen?: boolean }) {
  const staat = o.samen ? 'staan' : 'staat';
  const kop = {
    ja: `${o.naam} zegt ja tegen ${o.kitten}`,
    nee: `${o.naam} zegt nee tegen ${o.kitten}`,
    verlopen: `Aanbod voor ${o.kitten} is verlopen`,
  }[o.soort];
  const tekst = {
    ja: `${esc(o.kitten)} ${staat} nu op gereserveerd. Neem contact op met ${esc(o.naam)} om een bezoek af te spreken. Beantwoord deze mail om ${esc(o.naam)} direct te mailen.`,
    nee: `${esc(o.kitten)} ${staat} weer op vrij. ${esc(o.naam)} blijft op je wachtlijst staan. Je kunt ${o.samen ? 'ze' : 'het kitten'} aan iemand anders aanbieden.`,
    verlopen: `${esc(o.naam)} heeft binnen 72 uur niet gereageerd. ${esc(o.kitten)} ${staat} weer op vrij en ${esc(o.naam)} blijft op je wachtlijst staan.`,
  }[o.soort];
  return {
    onderwerp: kop,
    html: opmaak(kop, [tekst, `Nestje van ${esc(o.moeder)}.`], { tekst: 'Naar je wachtlijst', href: beheerLink(o.nestId) }),
  };
}

// ─── Controle voor het overzicht (uitbreiding 26) ─────────────

export function mailGoedgekeurd(o: {
  moeder: string; slug: string; nestId: string; herplaatsing?: boolean; eersteNestje?: boolean;
  inOverzicht?: boolean;
  /**
   * Staat de pagina (link) nu al online, dezelfde check als de views (SQL-functie nestje_vrijgegeven)?
   * Heeft de verkoper het overzicht wel aanstaan maar is het nestje nog niet compleet (bijv. kittens
   * die nog "Kitten 1" heten), dan mag deze mail niet beweren dat het al in het overzicht staat.
   */
  vrijgegeven?: boolean;
}) {
  const titel = o.herplaatsing ? zoektThuis(o.moeder) : `Het nestje van ${o.moeder}`;
  // Overzicht uit (alleen een deelbare link)? Dan niet beweren dat het in het overzicht staat.
  if (o.inOverzicht === false) {
    return {
      onderwerp: `${titel} is goedgekeurd`,
      html: opmaak(
        o.herplaatsing ? 'Je herplaatsing is goedgekeurd' : 'Je nestje is goedgekeurd',
        [
          `We hebben ${o.herplaatsing ? `de pagina van ${esc(o.moeder)}` : `het nestje van ${esc(o.moeder)}`} bekeken en goedgekeurd. Je hebt het overzicht op Nestje nu uit staan, dus kopers vinden ${o.herplaatsing ? 'de pagina' : 'het'} alleen via jouw eigen link.`,
          'Wil je ook gevonden worden door kopers die op Nestje zoeken? Zet bovenaan je beheer het overzicht aan. Dan verschijnt je pagina meteen, zonder nieuwe controle.',
          'Tip: maak je pagina zo compleet mogelijk, dat geeft kopers het meeste vertrouwen. Vul bijvoorbeeld de testuitslagen van de ouders in, en vink bij “Gezondheid en vertrouwen” aan wat je al geregeld hebt.',
        ],
        { tekst: 'Naar je beheer', href: url(`/beheer/${o.nestId}`) },
        `Je pagina bekijken? <a href="${url(`/n/${o.slug}`)}" style="color:#1F2A24">Open je link</a>.`,
      ),
    };
  }
  // Overzicht wel aan, maar nog niet compleet genoeg om echt te tonen (bijv. kittens nog zonder
  // eigen naam)? Dan verschijnt het vanzelf zodra dat is ingevuld — niet beweren dat het al zover is.
  if (o.vrijgegeven === false) {
    return {
      onderwerp: `${titel} is goedgekeurd`,
      html: opmaak(
        o.herplaatsing ? 'Je herplaatsing is goedgekeurd' : 'Je nestje is goedgekeurd',
        [
          `We hebben ${o.herplaatsing ? `de pagina van ${esc(o.moeder)}` : `het nestje van ${esc(o.moeder)}`} bekeken en goedgekeurd.`,
          'Je pagina staat nog niet in het overzicht: vul bij de kittens de vacht en (tenzij "in overleg") een prijs in, dan verschijnt je pagina vanzelf in het overzicht op Nestje — zonder nieuwe controle.',
          'Je eigen link werkt intussen al gewoon, dus je kunt hem al delen.',
        ],
        { tekst: 'Naar je beheer', href: url(`/beheer/${o.nestId}`) },
        `Je pagina bekijken? <a href="${url(`/n/${o.slug}`)}" style="color:#1F2A24">Open je link</a>.`,
      ),
    };
  }
  // Bij het allereerste nestje (en geen herplaatsing) is er een speciale promotiepagina (stap 5 van
  // het aanmaakproces): deelknoppen, in een scherm dat ook uitlegt waarom delen loont.
  const promoten = o.eersteNestje && !o.herplaatsing;
  return {
    onderwerp: `${titel} staat in het overzicht`,
    html: opmaak(
      o.herplaatsing ? 'Je herplaatsing staat in het overzicht' : 'Je nestje staat in het overzicht',
      [
        `We hebben ${o.herplaatsing ? `de pagina van ${esc(o.moeder)}` : `het nestje van ${esc(o.moeder)}`} bekeken. ${o.herplaatsing ? 'De pagina staat' : 'Het staat'} nu in het overzicht op Nestje, zodat kopers ${o.herplaatsing ? 'deze ook' : 'het ook'} zonder jouw link kunnen vinden.`,
        promoten
          ? 'Tip: maak je pagina zo compleet mogelijk, dat geeft kopers het meeste vertrouwen. Vul bijvoorbeeld de testuitslagen van de ouders zo volledig mogelijk in, en vink bij “Gezondheid en vertrouwen” aan wat je al geregeld hebt.'
          : 'Tip: maak je pagina zo compleet mogelijk, dat geeft kopers het meeste vertrouwen. Vul bijvoorbeeld de testuitslagen van de ouders zo volledig mogelijk in, vink bij “Gezondheid en vertrouwen” aan wat je al geregeld hebt, en vertel bij “Over jou” in een paar zinnen wie je bent.',
        'Deel je link ook zelf, bijvoorbeeld in je WhatsApp-status, of stuur hem naar vrienden en familie die hem verder kunnen delen. Daar komen de meeste kopers vandaan.',
      ],
      promoten
        ? { tekst: 'Je pagina promoten', href: url(`/beheer/${o.nestId}/promoten`) }
        : { tekst: 'Bekijk je pagina', href: url(`/n/${o.slug}`) },
      `Iets aanpassen? <a href="${url(`/beheer/${o.nestId}`)}" style="color:#1F2A24">Ga naar je beheer</a>.`,
    ),
  };
}

export function mailAanpassen(o: { moeder: string; nestId: string; reden: string }) {
  return {
    onderwerp: `Pas het nestje van ${o.moeder} aan voor het overzicht`,
    html: opmaak(
      'Nog even aanpassen',
      [
        `We hebben het nestje van ${esc(o.moeder)} bekeken. Voordat het in het overzicht kan, vragen we je dit aan te passen:`,
        `<span style="display:block;background:#FBE9CF;border-radius:12px;padding:12px 14px">${esc(o.reden).replace(/\n/g, '<br>')}</span>`,
        'Je eigen link blijft gewoon werken. Klik na het aanpassen in je beheer op “Controleer opnieuw”.',
      ],
      { tekst: 'Naar je beheer', href: url(`/beheer/${o.nestId}`) },
      'Vragen? Beantwoord deze mail.',
    ),
  };
}

export function mailAdminControle(o: { aantal: number; nestjes?: { titel: string; plaats: string; dagen: number }[] }) {
  const lijst = (o.nestjes ?? [])
    .map(
      (n) =>
        `<li style="margin:0 0 6px">${esc(n.titel)}${n.plaats ? ` · ${esc(n.plaats)}` : ''} <span style="color:#5E6B63">(${n.dagen === 0 ? 'vandaag' : n.dagen === 1 ? 'sinds gisteren' : `al ${n.dagen} dagen`})</span></li>`,
    )
    .join('');
  return {
    onderwerp: `${o.aantal} ${o.aantal === 1 ? 'nestje wacht' : 'nestjes wachten'} op controle`,
    html: opmaak(
      'Nestjes wachten op controle',
      [
        `Er ${o.aantal === 1 ? 'wacht 1 nestje' : `wachten ${o.aantal} nestjes`} op je controle voor het overzicht.`,
        ...(lijst ? [`<ul style="margin:0;padding-left:18px">${lijst}</ul>`] : []),
      ],
      { tekst: 'Naar de controle', href: url('/beheer/controle') },
    ),
  };
}

export function mailAdminNieuwNestje(o: {
  moeder: string; slug: string; plaats: string; ras: string; vondeling: boolean;
  foto: string | null; verkoper: string; opnieuw: boolean; eersteNestje?: boolean;
}) {
  const foto = o.foto
    ? `<img src="${o.foto}" alt="" width="240" style="display:block;width:240px;max-width:100%;height:auto;border-radius:12px" />`
    : '<em>Geen foto van de moeder</em>';
  return {
    onderwerp: `${o.opnieuw ? 'Opnieuw ter controle' : 'Nieuw ter controle'}: het nestje van ${o.moeder}`,
    html: opmaak(
      o.opnieuw ? 'Opnieuw ter controle' : 'Nieuw nestje ter controle',
      [
        `<strong>Het nestje van ${esc(o.moeder)}</strong>${o.vondeling ? ' (vondelingen)' : ''}<br>${esc(o.ras)}<br>${esc(o.plaats)}<br>Verkoper: ${esc(o.verkoper)}`,
        o.eersteNestje
          ? '<strong>Eerste nestje van deze verkoper.</strong> De pagina staat nog niet live (ook niet via een gedeelde link) totdat je deze hier goedkeurt.'
          : '',
        foto,
        `<a href="${url(`/n/${o.slug}`)}" style="color:#1F2A24;font-weight:600">Bekijk de pagina →</a>`,
      ].filter(Boolean),
      { tekst: 'Naar de controle', href: url('/beheer/controle') },
    ),
  };
}

/**
 * Een nestje dat de verkoper alleen als deelbare link maakt (niet in het overzicht) komt nooit in de
 * echte controle: de pagina staat meteen online, er is dus niets om goed te keuren. Deze mail is puur
 * ter info, één keer per nestje, zodat je kunt ingrijpen bij iets verdachts (vreemde prijs, oplichting).
 */
export function mailAdminNieuwNestjeLink(o: {
  moeder: string; slug: string; plaats: string; ras: string; vondeling: boolean; foto: string | null; verkoper: string;
}) {
  const foto = o.foto
    ? `<img src="${o.foto}" alt="" width="240" style="display:block;width:240px;max-width:100%;height:auto;border-radius:12px" />`
    : '<em>Geen foto van de moeder</em>';
  return {
    onderwerp: `Nieuw (alleen als link): het nestje van ${o.moeder}`,
    html: opmaak(
      'Nieuw nestje, alleen als deelbare link',
      [
        `Deze verkoper heeft niet gekozen voor het openbare overzicht, dus dit nestje gaat niet door de controle. De pagina staat al online. Puur ter info:`,
        `<strong>Het nestje van ${esc(o.moeder)}</strong>${o.vondeling ? ' (vondelingen)' : ''}<br>${esc(o.ras)}<br>${esc(o.plaats)}<br>Verkoper: ${esc(o.verkoper)}`,
        foto,
        `<a href="${url(`/n/${o.slug}`)}" style="color:#1F2A24;font-weight:600">Bekijk de pagina →</a>`,
      ],
    ),
  };
}

export function mailAdminUitslag(o: { moeder: string; slug: string; aantal: number; verkoper: string }) {
  return {
    onderwerp: `Testuitslag om te bekijken: het nestje van ${o.moeder}`,
    html: opmaak(
      'Nieuwe testuitslag',
      [
        `Bij <strong>het nestje van ${esc(o.moeder)}</strong> ${o.aantal === 1 ? 'wacht 1 testuitslag' : `wachten ${o.aantal} testuitslagen`} op je controle.<br>Verkoper: ${esc(o.verkoper)}`,
        `<a href="${url(`/n/${o.slug}`)}" style="color:#1F2A24;font-weight:600">Bekijk de pagina →</a>`,
      ],
      { tekst: 'Naar de controle', href: url('/beheer/controle#testuitslagen') },
    ),
  };
}

export function mailUitslagKloptNiet(o: { moeder: string; nestId: string; test: string; ouder: string; reden: string }) {
  return {
    onderwerp: `Over de testuitslag ${o.test} (${o.ouder})`,
    html: opmaak(
      'De uitslag klopte niet helemaal',
      [
        `We hebben de uitslag van <strong>${esc(o.test)}</strong> van de ${esc(o.ouder)} bij het nestje van ${esc(o.moeder)} bekeken. Hij klopte niet met wat je had ingevuld.`,
        o.reden
          ? `<span style="display:block;background:#FBE9CF;border-radius:12px;padding:12px 14px">${esc(o.reden).replace(/\n/g, '<br>')}</span>`
          : '',
        'Het bestand hebben we verwijderd. Pas de test aan of voeg een andere uitslag toe, dan kijken we opnieuw.',
      ].filter(Boolean),
      { tekst: 'Naar je beheer', href: url(`/beheer/${o.nestId}`) },
      'Vragen? Beantwoord deze mail.',
    ),
  };
}

export function mailAdminBewijs(o: { moeder: string; slug: string; cattery: string | null; verkoper: string }) {
  return {
    onderwerp: `Bewijs van inschrijving om te bekijken: het nestje van ${o.moeder}`,
    html: opmaak(
      'Nieuw bewijs van inschrijving',
      [
        `Bij <strong>het nestje van ${esc(o.moeder)}</strong>${o.cattery ? ` (cattery ${esc(o.cattery)})` : ''} staat een bewijs van inschrijving klaar om te bekijken.<br>Verkoper: ${esc(o.verkoper)}`,
        `<a href="${url(`/n/${o.slug}`)}" style="color:#1F2A24;font-weight:600">Bekijk de pagina →</a>`,
      ],
      { tekst: 'Naar de controle', href: url('/beheer/controle#stamboombewijs') },
    ),
  };
}

export function mailBewijsKloptNiet(o: { moeder: string; nestId: string; reden: string }) {
  return {
    onderwerp: `Over het bewijs van inschrijving (${o.moeder})`,
    html: opmaak(
      'Het bewijs was nog niet voldoende',
      [
        `We hebben het bewijs van inschrijving bij het nestje van ${esc(o.moeder)} bekeken. Het was nog niet voldoende.`,
        o.reden
          ? `<span style="display:block;background:#FBE9CF;border-radius:12px;padding:12px 14px">${esc(o.reden).replace(/\n/g, '<br>')}</span>`
          : '',
        'Het bestand hebben we verwijderd. Upload een ander bewijs, dan kijken we opnieuw.',
      ].filter(Boolean),
      { tekst: 'Naar je beheer', href: url(`/beheer/${o.nestId}`) },
      'Vragen? Beantwoord deze mail.',
    ),
  };
}

// ─── Nieuwsbrief ───────────────────────────────────────────────

export function mailNieuwsbriefBevestigen(o: { naam: string | null; token: string }) {
  return {
    onderwerp: 'Bevestig je aanmelding voor de Nestje-nieuwsbrief',
    html: opmaak(
      'Wil je de nieuwsbrief ontvangen?',
      [
        o.naam ? `Hoi ${esc(o.naam)},` : 'Hoi,',
        'Je hebt aangegeven dat je de nieuwsbrief van Nestje wilt ontvangen, met tips om je kitten een goede start te geven. Bevestig dat even met de knop hieronder.',
      ],
      { tekst: 'Ja, stuur mij de nieuwsbrief', href: url(`/nieuwsbrief/${o.token}`) },
      'Heb je dit niet aangevraagd? Dan kun je deze mail negeren. Zonder bevestiging sturen we je geen nieuwsbrief.',
    ),
  };
}

// ─── Dekkaters (alleen voor gecontroleerde catteries) ───────────────────────

export function mailAdminDekkater(o: { naam: string; ras: string; verkoper: string }) {
  return {
    onderwerp: `Dekkater om te bekijken: ${o.naam}`,
    html: opmaak(
      'Nieuwe dekkater om te bekijken',
      [
        `<strong>${esc(o.naam)}</strong> (${esc(o.ras)}) is compleet en wacht op controle.<br>Verkoper: ${esc(o.verkoper)}`,
      ],
      { tekst: 'Naar de controle', href: url('/beheer/controle#dekkaters') },
    ),
  };
}

/** vinkje: er staat iets met "Bekeken door Nestje" op de kaart; verwijderd: we hebben nu bestanden weggegooid. */
export function mailDekkaterGoedgekeurd(o: { naam: string; slug: string | null; vinkje: boolean; verwijderd: boolean }) {
  return {
    onderwerp: `${o.naam} staat op je catterypagina`,
    html: opmaak(
      'Je dekkater is goedgekeurd',
      [
        o.vinkje
          ? `We hebben <strong>${esc(o.naam)}</strong> bekeken. Hij staat nu op je catterypagina. Bij wat je met bewijs had geüpload, staat het vinkje “Bekeken door Nestje”.`
          : `We hebben <strong>${esc(o.naam)}</strong> bekeken. Hij staat nu op je catterypagina.`,
        o.verwijderd ? 'De bestanden die je had geüpload, hebben we verwijderd.' : '',
        o.vinkje
          ? ''
          : 'Wil je bij de stamboom of een testuitslag het vinkje “Bekeken door Nestje”? Upload dan een bewijs bij je dekkater, dan kijken we het na.',
      ].filter(Boolean),
      o.slug ? { tekst: 'Bekijk je pagina', href: url(`/van/${o.slug}#dekkaters`) } : { tekst: 'Naar je dekkaters', href: url('/beheer/dekkaters') },
      'Vragen? Beantwoord deze mail.',
    ),
  };
}

export function mailDekkaterAanpassen(o: { naam: string; reden: string }) {
  return {
    onderwerp: `Over je dekkater ${o.naam}`,
    html: opmaak(
      'Nog even iets aanpassen',
      [
        `We hebben <strong>${esc(o.naam)}</strong> bekeken, maar er klopt nog iets niet. Daarom staat hij nog niet op je catterypagina.`,
        o.reden
          ? `<span style="display:block;background:#FBE9CF;border-radius:12px;padding:12px 14px">${esc(o.reden).replace(/\n/g, '<br>')}</span>`
          : '',
        'Pas het aan en sla op, dan kijken we opnieuw.',
      ].filter(Boolean),
      { tekst: 'Naar je dekkaters', href: url('/beheer/dekkaters') },
      'Vragen? Beantwoord deze mail.',
    ),
  };
}

export function mailAdminCattery(o: { cattery: string; verkoper: string; metBewijs: boolean }) {
  return {
    onderwerp: `Catteryprofiel om te bekijken: ${o.cattery}`,
    html: opmaak(
      'Catteryprofiel om te bekijken',
      [
        `<strong>${esc(o.cattery)}</strong> ${o.metBewijs ? 'heeft een catteryprofiel met een bewijs van inschrijving.' : 'heeft een catteryprofiel ingevuld, zonder bewijs van inschrijving. Twijfel je? Vraag er dan om via de controlepagina.'}<br>Verkoper: ${esc(o.verkoper)}`,
      ],
      { tekst: 'Naar de controle', href: url('/beheer/controle#catteryprofielen') },
    ),
  };
}

export function mailCatteryGoedgekeurd(o: { cattery: string; slug: string | null; label: boolean; metBewijs: boolean }) {
  return {
    onderwerp: `${o.cattery} staat bij Catteries op Nestje`,
    html: opmaak(
      o.label ? 'Je cattery is gecontroleerd' : 'Je cattery staat op Nestje',
      [
        `We hebben ${o.metBewijs ? 'het bewijs van inschrijving' : 'de gegevens'} van <strong>${esc(o.cattery)}</strong> bekeken. Je cattery staat nu bij Catteries op Nestje${o.label ? ', met het label “Cattery gecontroleerd”' : ''}.`,
        `${o.metBewijs ? 'Het bestand dat je had geüpload, hebben we verwijderd. ' : ''}${
          o.label
            ? 'Je kunt nu ook je dekkaters op je catterypagina zetten.'
            : 'Wil je ook het label “Cattery gecontroleerd” en dekkaters plaatsen? Upload dan een bewijs van inschrijving bij je catterygegevens. Dit hoeft niet.'
        } Heb je een nestje? Dan maak je dat gewoon aan via Je nestjes.`,
      ],
      o.slug ? { tekst: 'Bekijk je catterypagina', href: url(`/van/${o.slug}`) } : { tekst: 'Naar je catteryprofiel', href: url('/beheer/cattery') },
      'Vragen? Beantwoord deze mail.',
    ),
  };
}

export function mailCatteryAanpassen(o: { cattery: string; reden: string; blijftStaan: boolean }) {
  return {
    onderwerp: `Over je catteryprofiel ${o.cattery}`,
    html: opmaak(
      'Nog even iets aanpassen',
      [
        o.blijftStaan
          ? `We hebben het bewijs van inschrijving van <strong>${esc(o.cattery)}</strong> bekeken, maar het was nog niet voldoende voor het label “Cattery gecontroleerd”. Je cattery blijft gewoon bij Catteries staan.`
          : `We hebben het catteryprofiel van <strong>${esc(o.cattery)}</strong> bekeken en hebben nog iets van je nodig. Tot die tijd staat je catteryprofiel nog niet bij Catteries.`,
        o.reden
          ? `<span style="display:block;background:#FBE9CF;border-radius:12px;padding:12px 14px">${esc(o.reden).replace(/\n/g, '<br>')}</span>`
          : '',
        o.blijftStaan ? 'Wil je het label toch? Upload dan een ander bewijs en sla op.' : 'Pas het aan en sla op, dan kijken we opnieuw.',
      ].filter(Boolean),
      { tekst: 'Naar je catteryprofiel', href: url('/beheer/cattery') },
      'Vragen? Beantwoord deze mail.',
    ),
  };
}

// ─── Bericht van een koper aan een cattery (catterypagina) ─────

export function mailCatteryBericht(o: { cattery: string; naam: string; email: string; ras: string | null; bericht: string }) {
  const tekst = esc(o.bericht).replace(/\r?\n/g, '<br>');
  return {
    onderwerp: `Vraag via Nestje van ${o.naam}`,
    html: opmaak(
      `Een vraag voor ${o.cattery}`,
      [
        `<strong>${esc(o.naam)}</strong> (${esc(o.email)}) stuurde je een bericht via je catterypagina op Nestje${o.ras ? `, over de <strong>${esc(o.ras)}</strong>` : ''}:`,
        `<span style="display:block;background:#EEF1EC;border-radius:12px;padding:14px 16px">${tekst}</span>`,
        `Antwoorden? Druk op “Beantwoorden”: je antwoord gaat dan rechtstreeks naar ${esc(o.naam)}.`,
      ],
      undefined,
      'Let op: met je antwoord ziet de koper jouw e-mailadres. Nestje heeft je adres niet gedeeld. Krijg je ongewenste berichten? Beantwoord dan deze mail niet en laat het ons weten via nestje@kattenverzorging.com.',
    ),
  };
}
