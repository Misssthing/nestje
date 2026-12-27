import { metUtm } from '@/lib/config';

/** De nieuwjaarsquiz op quiz.kattenverzorging.com. Na QUIZ_TOT verdwijnt de kaart vanzelf uit het overzicht. */
export const QUIZ_URL = 'https://quiz.kattenverzorging.com/';
const QUIZ_FOTO = 'https://quiz.kattenverzorging.com/rassen/winter/ragdoll.jpg';
const QUIZ_TOT = new Date('2027-01-07T00:00:00+01:00');

/** Na hoeveel nestkaarten de quizkaart komt (in het eerste blok). */
export const QUIZ_NA = 3;

export function quizActief(nu = new Date()) {
  return nu < QUIZ_TOT;
}

/** Kaart in de stijl van een nestkaart die naar de nieuwjaarsquiz linkt. */
export default function QuizKaart() {
  const href = metUtm(QUIZ_URL, 'nieuwjaarsquiz', 'overzicht-kaart');
  return (
    <article className="nkaart quizkaart">
      <a href={href} className="nkaart-media" target="_blank" rel="noopener" tabIndex={-1} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="quizkaart-foto" src={QUIZ_FOTO} alt="" loading="lazy" />
        <span className="nkaart-badge quizkaart-badge">Nieuwjaarsquiz</span>
      </a>
      <a href={href} className="nkaart-tekst" target="_blank" rel="noopener">
        <span className="nkaart-label quizkaart-label">1 minuut · 7 vragen</span>
        <strong className="nkaart-titel">Welk ras zoekt jou als personeel?</strong>
        <span className="nkaart-regel">Ontdek welk ras bij je past voordat je op een wachtlijst gaat staan. Met het handboek van jouw ras als pdf.</span>
        <span className="quizkaart-knop">Doe de quiz ↗</span>
      </a>
    </article>
  );
}
