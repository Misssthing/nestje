'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/browser';

/**
 * Toont het inlogformulier (children), of "Je bent al ingelogd" als de browser al een sessie heeft.
 * In de browser gecontroleerd, zodat /verkopen een vaste pagina kan zijn die niet bij elk bezoek op de
 * server wordt opgebouwd (scheelt rekentijd; die pagina krijgt het verkeer van de advertenties).
 *
 * Let op: getUser() en niet getSession(). getSession() leest alleen het cookie en zegt ook "ingelogd" bij
 * een verlopen sessie; de server (middleware) stuurt /beheer dan terug naar /login, en zo zat je in een
 * lus zonder inlogformulier. Is de sessie niet meer geldig, dan ruimen we het oude cookie hier op.
 */
export default function AlIngelogd({ children }: { children: React.ReactNode }) {
  const [ingelogd, setIngelogd] = useState(false);
  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getUser().then(async ({ data, error }) => {
      if (data.user && !error) return setIngelogd(true);
      const { data: sessie } = await supabase.auth.getSession();
      if (sessie.session) await supabase.auth.signOut({ scope: 'local' });
    });
  }, []);
  if (!ingelogd) return <>{children}</>;
  return (
    <div className="panel">
      <p style={{ marginTop: 0 }}>Je bent al ingelogd.</p>
      <Link className="btn primary" href="/beheer">Naar je nestjes</Link>
    </div>
  );
}
