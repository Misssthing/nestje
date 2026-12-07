'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/browser';

/**
 * Toont het inlogformulier (children), of "Je bent al ingelogd" als de browser al een sessie heeft.
 * In de browser gecontroleerd, zodat /verkopen een vaste pagina kan zijn die niet bij elk bezoek op de
 * server wordt opgebouwd (scheelt rekentijd; die pagina krijgt het verkeer van de advertenties).
 */
export default function AlIngelogd({ children }: { children: React.ReactNode }) {
  const [ingelogd, setIngelogd] = useState(false);
  useEffect(() => {
    void createClient()
      .auth.getSession()
      .then(({ data }) => setIngelogd(Boolean(data.session)));
  }, []);
  if (!ingelogd) return <>{children}</>;
  return (
    <div className="panel">
      <p style={{ marginTop: 0 }}>Je bent al ingelogd.</p>
      <Link className="btn primary" href="/beheer">Naar je nestjes</Link>
    </div>
  );
}
