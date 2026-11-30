import type { Metadata } from 'next';
import NieuwHerplaatsing from '../NieuwHerplaatsing';

export const metadata: Metadata = { title: 'Kitten herplaatsen', robots: { index: false } };

export default function NieuwHerplaatsingPagina() {
  return <NieuwHerplaatsing />;
}
