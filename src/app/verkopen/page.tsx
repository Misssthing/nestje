import type { Metadata } from 'next';
import VerkoperStart from '@/components/VerkoperStart';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Kittens plaatsen? Gratis op Nestje',
  description:
    'Plaats je kittens gratis op Nestje: één eigen pagina voor je hele nestje, met de moeder, alle kittens en wie jij bent. Deel hem via WhatsApp, Facebook en je story. Zonder wachtwoord.',
  alternates: { canonical: '/verkopen' },
};

export default async function Verkopen() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return <VerkoperStart ingelogd={Boolean(user)} />;
}
